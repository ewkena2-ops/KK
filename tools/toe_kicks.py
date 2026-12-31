# Puts back the toe kick of the saved rooms (work/job-<n>.json). An order saved before Klever 1.1590.0 does not carry a
# MERGED toe kick -- the one long board in front of a row's legs -- so its cabinets stood on bare legs in the 3D (owner,
# 2026-12-31: "why is the toe kick not visible"). The plugin sends it now; for the rooms saved before, it is laid here
# where the plugin lays it: 18 mm, flush with the box front, floor to box, along the row, in the colour of the doors.
#   python tools/toe_kicks.py           every room, then: python tools/light_rooms.py
import collections, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'work')
T = 18.0
FRONT = ('door', 'front', 'drawer_front', 'drawer_face')


def to_world(m, x, y, z):
    return tuple(m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k] for k in range(3))


def rows_of(insts, i):
    it = insts[i]
    return it.get('p') or insts[it['s']]['p']


def look(r):
    return (r[6], r[11], r[14] if len(r) > 14 else '')


def fronts(rows):
    return collections.Counter(look(r) for r in rows if r[7] in FRONT and not r[8])


def runs_of(rows):
    """A box on bare legs -> its front lines on the floor [(axis, a, b, at, top)], local mm; None when it needs none."""
    if not any(r[7] == 'leg' for r in rows) or any('Toe' in str(r[13]) for r in rows):
        return None
    bottom = [r for r in rows if r[7] == 'carcass' and 'Bottom' in str(r[13])]
    body = [r for r in rows if r[7] in ('carcass', 'shelf')]
    if not body:
        return None
    top = min(r[2] for r in body)
    if not 30 <= top <= 250:
        return None
    x0, x1, y0 = min(r[0] for r in body), max(r[3] for r in body), min(r[1] for r in body)
    if len(bottom) == 2 and all('Corner' in str(r[13]) for r in bottom):          # an L corner: both its arms
        a, b = sorted(bottom, key=lambda r: r[0])
        cx, cy = b[0], a[1]
        return [('x', x0, cx + T, cy, top), ('y', y0, cy, cx, top)]
    # a filler that hangs beside the box is walked past; a panel that stands on the floor ends the board
    side = [r for r in rows if r[7] == 'filler' and top - 5 <= r[2] <= top + 25 and r[5] - r[2] > 200 and r[3] - r[0] < 250]
    return [('x', min([x0] + [r[0] for r in side]), max([x1] + [r[3] for r in side]), y0, top)]


def add_toes(live):
    insts = live['insts']
    n0 = len(insts)
    runs, joined = [], []
    # (a room that carries such boards already -- laid here before, or sent by the plugin -- is left alone)
    has = {it['o'] for it in insts if isinstance(it.get('o'), int) and any('Toe' in str(r[13]) for r in it['p'])}
    for i in range(n0):
        if has:
            break
        rows = rows_of(insts, i)
        for ax, a, b, at, top in runs_of(rows) or []:
            runs.append({'i': [i], 'ax': ax, 'a': a, 'b': b, 'at': at, 'top': top, 'm': insts[i]['m'], 'f': fronts(rows)})
    runs.sort(key=lambda r: (r['ax'], to_world(r['m'], r['a'], r['at'], 0) if r['ax'] == 'x' else (r['i'][0],)))
    # one long board per row: boxes that touch, face the same way and stand on one line
    left = runs[:]
    while left:
        r = left.pop(0)
        again = r['ax'] == 'x'
        while again:
            again = False
            for q in left:
                if q['ax'] != 'x' or abs(q['top'] - r['top']) > 1 or any(abs(q['m'][k] - r['m'][k]) > 1e-3 for k in range(12)):
                    continue
                # q's ends in r's own measure
                m = r['m']
                d = [q['m'][12 + k] - m[12 + k] for k in range(3)]
                dx, dy, dz = (sum(d[k] * m[4 * c + k] for k in range(3)) for c in range(3))
                if abs(dy + q['at'] - r['at']) > 3 or abs(dz) > 3:
                    continue
                a, b = q['a'] + dx, q['b'] + dx
                if min(abs(a - r['b']), abs(b - r['a'])) > 3:
                    continue
                r.update(a=min(a, r['a']), b=max(b, r['b']), i=r['i'] + q['i'], f=r['f'] + q['f'])
                left.remove(q)
                again = True
                break
        joined.append(r)
    old = collections.Counter(look(r) for i in range(n0) for r in rows_of(insts, i) if 'Toe' in str(r[13]))
    every = sum((fronts(rows_of(insts, i)) for i in range(n0)), collections.Counter())
    for r in joined:
        hexa, tile, fin = (r['f'] or old or every or collections.Counter([('#d9d4ca', '', 'matt')])).most_common(1)[0][0]
        box = [r['a'], r['at'], 0.0, r['b'], r['at'] + T, r['top']] if r['ax'] == 'x' else [r['at'], r['a'], 0.0, r['at'] + T, r['b'], r['top']]
        k = len(insts)
        insts.append({'m': r['m'], 'p': [[round(v, 1) for v in box] + [hexa, 'carcass', '', '', 0.0, tile, r['ax'], 'Toe Run Board', fin, '', -1]],
                      'n': insts[r['i'][0]].get('n', 0), 'o': r['i'][0]})
        for key in ('lines',):
            for l in live.get(key) or []:
                if any(i in l for i in r['i']):
                    l.append(k)
        if isinstance(live.get('rooms'), list) and len(live['rooms']) == k and all(isinstance(v, int) for v in live['rooms']):
            live['rooms'].append(live['rooms'][r['i'][0]])
        if isinstance(live.get('order'), list):
            live['order'].append(k)
    return joined


if __name__ == '__main__':
    for f in sorted(os.listdir(WORK)):
        if not (f.startswith('job-') and f.endswith('.json')):
            continue
        p = os.path.join(WORK, f)
        live = json.load(open(p, encoding='utf-8'))
        got = add_toes(live)
        print(f, '%d boards under %d boxes' % (len(got), len({i for r in got for i in r['i']})), [(r['i'], round(r['b'] - r['a']), r['f'].most_common(1)[0][0][0] if r['f'] else '-') for r in got])
        if got:
            open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(live, separators=(',', ':')))
