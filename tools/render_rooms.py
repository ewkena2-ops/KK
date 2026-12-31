# Puts finished rooms of the live render into the site: render/r/<room>/{room,day,eve}.bin + home.jpg, and render/rooms.json,
# the list the page (render/index.html) and /work/ read.
#   python tools/render_rooms.py <folder with job-<n>-<k>/ folders> <folder with kitchen/ wardrobe/ closet/ tv/, the home page's>
# A room is made on the workshop's PC: today's 3D of the job opened, taken over into the render's own form, its light
# learned by day and by evening. Nothing in it but boards, light and a neutral name.
import gzip, hashlib, json, os, re, shutil, struct, sys
from PIL import Image

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(SITE, 'render', 'r')
NAME = {'kitchen': 'Kitchen', 'bed': 'Bedroom', 'closet': 'Walk-in closet', 'sofa': 'Living room', '': 'Room'}
NEAR = ['Whole room', 'From the other side', 'Closer']


def head(p):
    b = gzip.open(p).read()
    return json.loads(b[4:4 + struct.unpack('<I', b[:4])[0]])


SHOW = {'kitchen': 'Kitchen', 'wardrobe': 'Wardrobe', 'closet': 'Walk-in closet', 'tv': 'TV wall'}


def main(src, show):
    jobs = {j['n']: j for j in json.load(open(os.path.join(SITE, 'work', 'jobs.json'), encoding='utf-8'))}
    rooms = []
    todo = [(src, d, d) for d in sorted(os.listdir(src)) if re.fullmatch(r'job-(\d+)-(\d+)', d)] + [(show, k, 'room-' + k) for k in SHOW]
    for src, d, key in todo:
        if not os.path.exists(os.path.join(src, d, 'eve.bin')):
            continue
        n, D, to = int(key.split('-')[1]) if key.startswith('job-') else 0, head(os.path.join(src, d, 'room.bin')), os.path.join(OUT, key)
        os.makedirs(to, exist_ok=True)
        hx = hashlib.sha1()
        for f in ('room.bin', 'day.bin', 'eve.bin'):
            shutil.copy(os.path.join(src, d, f), to)
            hx.update(open(os.path.join(src, d, f), 'rb').read())
        pic = os.path.join(src, d, 'home_ai0.png')
        if os.path.exists(pic):
            Image.open(pic).convert('RGB').save(os.path.join(to, 'home.jpg'), quality=86, progressive=True)
        elif os.path.exists(os.path.join(src, d, 'home.jpg')):
            shutil.copy(os.path.join(src, d, 'home.jpg'), to)
        card = os.path.join(src, d, 'card_ai0.png')
        if os.path.exists(card):
            Image.open(card).convert('RGB').save(os.path.join(SITE, 'work', 'job-%d.jpg' % n), quality=88, progressive=True)
        kind = D.get('hint') or D.get('kind') or ''
        names = (D.get('names') or [])[:3]
        v = [[(names + NEAR[len(names):])[i]] + [round(x, 3) for x in (q + [0])[:8]] for i, q in enumerate(D['views'][:3])]
        v = [[q[0][:1].upper() + q[0][1:]] + q[1:] for q in v]
        side = D.get('side')
        if isinstance(side, dict) and side.get('v'):
            v.append([side.get('name') or 'The room'] + [round(x, 3) for x in (side['v'] + [0])[:8]] + [1])
        if not n:
            rooms.append({'k': key, 'g': 'show', 'n': SHOW[d], 'who': SHOW[d], 'kind': kind, 'free': 0, 'h': hx.hexdigest()[:10], 'was': {'A': 'KKSM-06', 'B': 'KKSW-01'}, 'v': v})
            continue
        rooms.append({'k': key, 'g': 'job-%d' % n, 'n': NAME.get(kind, 'Room'), 'who': jobs[n]['cap'], 'kind': kind, 'free': 1, 'h': hx.hexdigest()[:10], 'v': v})
    for g in {r['g'] for r in rooms}:
        mine = [r for r in rooms if r['g'] == g]
        for nm in {r['n'] for r in mine}:
            same = [r for r in mine if r['n'] == nm]
            for i, r in enumerate(same):
                if len(same) > 1:
                    r['n'] = '%s %d' % (nm, i + 1)
    json.dump({'brand': 'Klever Kuche', 'title': 'Real Klever rooms', 'base': 'r/', 'rooms': rooms},
              open(os.path.join(SITE, 'render', 'rooms.json'), 'w', encoding='utf-8', newline='\n'), separators=(',', ':'))
    p = os.path.join(SITE, 'work', 'jobs.json')
    out = list(jobs.values())
    for j in out:
        j['render'] = sum(1 for r in rooms if r['g'] == 'job-%d' % j['n'])
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(out, ensure_ascii=False, indent=1))
    print([(r['k'], r['n'], len(r['v'])) for r in rooms])


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
