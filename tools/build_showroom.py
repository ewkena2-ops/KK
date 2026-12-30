# The home page's showroom (rooms/room-<key>.json, rooms/colours.json): four rooms of real Klever catalogue cabinets, built
# by the plugin (tools/rooms_live.rb), lit like a proforma's live 3D (tools/light_rooms.py), by day and in the evening.
# The light is kept apart from the boards' colours, so a visitor changes a colour and the light stays (js/rooms-live.js).
#   python tools/build_showroom.py               all four
#   python tools/build_showroom.py kitchen tv    only these
#   python tools/build_showroom.py kinds         only rooms/kinds.json: every catalogue cabinet, for the planner (/plan/)
import base64, io, json, os, subprocess, sys, tempfile, time
import light_rooms as L

SITE = L.SITE
LIGHT = os.path.join(os.path.dirname(SITE), 'kk-light')
SPECS = os.path.join(os.path.dirname(SITE), 'Sales catalogue', 'range_specs.json')
RUBY = r'C:\Ruby32-x64\bin\ruby.exe'
OUT = os.path.join(SITE, 'rooms')
# the colours a room opens in: A = fronts (or the open closet's boards), B = the accent
FIRST = {'kitchen': ['KKSM-06', 'KKSW-01'], 'wardrobe': ['KKSM-03', 'KKSW-02'], 'closet': ['KKSW-01', 'KKUV-14'], 'tv': ['KKSW-07', 'KKSW-04']}
DIM = {'closet': 0.4}        # (a small room with its lamps close by is bright soon enough)


def colours():
    t = L.read(os.path.join(SITE, 'js', 'rooms-data.js'))
    d = json.JSONDecoder().raw_decode(t[t.index('{'):])[0]['colours']
    b = json.loads(L.read(os.path.join(L.SHARED, '..', '..', 'assets', 'boards', 'boards.json')))
    # [code, colour, finish, has a picture, its size in mm, the way its grain runs]
    return [c[:4] + [(b.get(c[0]) or {}).get('mm') or 600, (b.get(c[0]) or {}).get('grain') or 'x'] for c in d]


def tile(c):
    if c[3]:
        raw = open(os.path.join(SITE, 'img', 'tex', c[0] + '.jpg'), 'rb').read()
    else:
        from PIL import Image
        f = io.BytesIO()
        Image.new('RGB', (16, 16), c[1]).save(f, 'JPEG', quality=95)
        raw = f.getvalue()
    return {'u': 'data:image/jpeg;base64,' + base64.b64encode(raw).decode(), 'mm': 600, 'g': 'x'}


def kinds(real):
    # the planner's cabinets by their key; one the catalogue has no design of keeps the sales sheet's own boards
    t = L.read(os.path.join(SITE, 'js', 'kinds-data.js'))
    d = json.JSONDecoder().raw_decode(t[t.index('{'):])[0]
    role = {'F': 'drawer', 'back': 'back', 'drawer': 'drawer_box', 'belt': 'gola', 'handle': 'handle', 'glass': 'door', 'leg': 'leg', 'steel': 'leg', 'oven': 'appliance'}
    out, plain = {}, []
    for k in d['kinds']:
        if k['name'] in real:
            out[k['key']] = real[k['name']]
            continue
        plain.append(k['name'])
        out[k['key']] = [p[:6] + [{'F': '#cccccc', 'C': '#cccccc'}.get(d['mats'][p[6]], '#3c3c40' if role.get(d['mats'][p[6]]) in ('leg', 'gola') else '#efeeea'),
                                  role.get(d['mats'][p[6]], 'carcass'), '', '', 0, {'F': 'A', 'C': 'B'}.get(d['mats'][p[6]], ''), '', 'Part %d' % i, 'matt', '', -1]
                         for i, p in enumerate(k['parts'])]
    assert not [k for k in out if not out[k]], 'a cabinet without boards'
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False)
    L.put(os.path.join(OUT, 'kinds.json'), s)
    print('kinds.json', len(out), 'cabinets', len(s) // 1024, 'KB; from the sales sheet:', plain)


def main(only):
    os.makedirs(OUT, exist_ok=True)
    cols = colours()
    by = {c[0]: c for c in cols}
    with tempfile.TemporaryDirectory(prefix='kk_showroom_') as tmp:
        f = os.path.join(tmp, 'rooms.json')
        subprocess.run([RUBY, os.path.join(SITE, 'tools', 'rooms_live.rb'), LIGHT, SPECS, f, f + '.kinds'], check=True)
        rooms = json.loads(L.read(f))
        kinds(json.loads(L.read(f + '.kinds')))
        # the engine as it is, but for the evening
        for n in ('three.min.js', 'story3d.js', 'story_room.js'):
            s = L.read(os.path.join(L.SHARED, n)).replace('\r\n', '\n')
            if n == 'story_room.js':
                for a, b in L.EVE:
                    assert s.count(a) == 1, ('the engine has changed here', a)
                    s = s.replace(a, b)
            L.put(os.path.join(tmp, n), s)
        scans = json.loads(L.read(os.path.join(L.SHARED, 'story_scan.json')))
        for r in rooms:
            key = r.pop('key')
            if only and key not in only:
                continue
            t = time.time()
            r['tiles'] = {'A': tile(by[FIRST[key][0]]), 'B': tile(by[FIRST[key][1]])}
            L.put(os.path.join(tmp, 'three.min.js'), 'window.KK_EVE=%s;\n' % DIM.get(key, 0.55) + L.read(os.path.join(L.SHARED, 'three.min.js')))
            room, pics, said = L.light(r, tmp, scans, [{'id': 'hero', 'kind': 'persp', 'w': 1200, 'h': 800}])
            if not room:
                print(key, 'NOT LIT:', str(said)[:300])
                continue
            r['tiles'] = {}              # the page paints the two colours itself
            s = json.dumps(dict(r, room3=room), separators=(',', ':'))
            L.put(os.path.join(OUT, 'room-%s.json' % key), s)
            if 'hero' in pics:
                open(os.path.join(OUT, 'room-%s.jpg' % key), 'wb').write(pics['hero'])
            print('%-9s lit in %3.0f s  %4d KB  evening %s  %s' % (key, time.time() - t, len(s) // 1024, 'yes' if room.get('eve') else 'NO', said))
    # the things that dress the rooms: one file with the real jobs' (work/scan.json)
    used = set()
    for d in ('work', 'rooms'):
        for n in os.listdir(os.path.join(SITE, d)):
            if n.endswith('.json') and n not in ('scan.json', 'jobs.json', 'colours.json', 'kinds.json'):
                used |= set((json.loads(L.read(os.path.join(SITE, d, n))).get('room3') or {}).get('scan') or [])
    L.put(os.path.join(SITE, 'work', 'scan.json'), json.dumps({k: v for k, v in scans.items() if k in used}, separators=(',', ':')))
    L.put(os.path.join(OUT, 'colours.json'), json.dumps({'first': FIRST, 'colours': cols}, separators=(',', ':')))
    print('colours', len(cols), '| scans', sorted(used))


if __name__ == '__main__':
    main(sys.argv[1:])
