# Builds js/kinds-data.js for the "Plan your room" page: every cabinet kind the office prices for the sales phones
# (same keys as the Worker's sales sheet), with its REAL parts in its own frame, doors and drawers marked so they
# open, and the board colours offered. NO PRICES: the estimate is made on the Worker (see /v1/site/estimate-lead).
#   python tools/build_kinds.py <sales_sheet.json>
# The sheet comes from the office (Worker KV `sales:sheet`, read with wrangler); it is never copied into this repo.
# Part names come from Sales catalogue/range_named_geoms.json (the sheet's own geometry has none); a kind missing
# there keeps the sheet's geometry, every part fixed.
# Local frame (the catalogue's): x across the cabinet, y from the front face INTO the wall, z up from the floor.
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
RANGE = r'C:\Users\ewkena\Desktop\klever\Klever Kuche\Sales catalogue\range_named_geoms.json'
TEX = r'C:\Users\ewkena\Desktop\klever\Klever Kuche\Sales catalogue\finishes\textures.json'
OUT = os.path.join(SITE, 'js', 'kinds-data.js')
MATS = ['F', 'C', 'back', 'drawer', 'belt', 'handle', 'frame', 'glass', 'leg', 'steel', 'oven']
MI = {m: i for i, m in enumerate(MATS)}
SKIP = ('Push Catch', 'Wall Bracket')
KEEP = ('key', 'name', 'family', 'size', 'group', 'type', 'w', 'h', 'd', 'toe', 'corner', 'ret', 'alu', 'doors',
        'drawers', 'inner', 'shelves', 'bay', 'dpos')


def mat_of(role, nm):
    if role == 'c':
        if nm.startswith('Back'):
            return 'back'
        if 'Drawer Box' in nm or 'Spoon' in nm:
            return 'drawer'
        return 'C'
    if role == 'b':
        return 'belt'
    if role == 'f':
        return 'F'
    if role == 'h':
        return 'handle'
    if nm.startswith('Oven') or nm.startswith('Microwave'):
        return 'oven'
    if nm.startswith('Leg'):
        return 'leg'
    return 'steel'


def named(geom):
    """parts + doors + drawers in the kind's own frame, from NAMED boxes (range_named_geoms)."""
    boxes = []
    for b in geom:
        x0, y0, z0, x1, y1, z1, role, col, nm = b[:9]
        if any(nm.startswith(s) for s in SKIP):
            continue
        boxes.append([x0, y0, z0, x1, y1, z1, role, nm])
    for b in boxes:   # a built-in appliance stays 2 mm inside the cabinet's outer faces (no flicker)
        if b[7] in ('Microwave', 'Oven'):
            b[0] += 2; b[3] -= 2; b[4] -= 2
    # AN L CORNER'S BOARDS ARE L-SHAPED: the catalogue gives each as its outer box, a full square whose front quarter
    # would stand out through the doors into the room. Its open corner is x < ix, y < iy (the two end panels' fronts);
    # a board over it becomes its two arms.
    ends = {b[7]: b for b in boxes if b[7] in ('Corner End Left', 'Corner End Right')}
    ix = iy = None
    if len(ends) == 2:
        ix, iy = ends['Corner End Right'][0], ends['Corner End Left'][1]
        for b in [b for b in boxes if b[6] not in 'fgh' and b[0] < ix and b[1] < iy and b[3] > ix and b[4] > iy]:
            boxes.insert(boxes.index(b) + 1, [ix, b[1], b[2], b[3], iy, b[5], b[6], b[7]])
            b[1] = iy
    cx0 = min(b[0] for b in boxes); cx1 = max(b[3] for b in boxes)
    depth = max(b[4] for b in boxes)
    door_boxes = [b for b in boxes if b[7].startswith('Door') and b[6] in 'fg']
    drawer_fronts = [b for b in boxes if b[7].startswith('Drawer ') and b[6] == 'f' and 'Box' not in b[7]]
    doors, drawers, dmap, parts = [], [], {}, []
    for b in door_boxes:
        if ix is not None and abs(b[3] - ix) < 2 and b[4] - b[1] > b[3] - b[0]:
            # an L corner's second door faces across (along y): it hangs on its outer end (y0) and swings out over the
            # open corner, to 50 degrees so it clears the first door opened beside it. [2] = y + 18: the engine puts
            # every hinge line 18 mm in front of [2]
            doors.append([round(b[0]), 0.6, round(b[1]) + 18, round(b[2]), round(b[5])])
            dmap[id(b)] = len(doors) - 1
            continue
        mid = (b[0] + b[3]) / 2
        n_side = len([d for d in door_boxes if abs(d[2] - b[2]) < 5])
        left = (mid < (cx0 + cx1) / 2) if n_side > 1 else True
        doors.append([round(b[0] if left else b[3]), -1 if left else 1, round(b[4]), round(b[2]), round(b[5])])
        dmap[id(b)] = len(doors) - 1
    for b in drawer_fronts:
        drawers.append([round(0.75 * min(450, depth - 100)), round(b[0]), round(b[3]), round(b[2]), round(b[5])])
        dmap[id(b)] = len(drawers) - 1
    for b in boxes:
        x0, y0, z0, x1, y1, z1, role, nm = b
        mov, mid_ = 0, -1
        if id(b) in dmap:
            mov = 1 if b in door_boxes else 2
            mid_ = dmap[id(b)]
        elif role == 'h':   # a handle rides on the door (or drawer) it overlaps most
            best, bo, bm = -1, 0, 0
            for d in door_boxes + drawer_fronts:
                o = max(0, min(x1, d[3]) - max(x0, d[0])) * max(0, min(z1, d[5]) - max(z0, d[2]) + 30)
                if o > bo:
                    best, bo, bm = dmap[id(d)], o, (1 if d in door_boxes else 2)
            if best >= 0:
                mov, mid_ = bm, best
        elif ('Drawer Box' in nm or nm.startswith('Spoon Drawer')) and 'Inner' not in nm:
            for d in drawer_fronts:
                if d[2] - 60 <= z0 and z1 <= d[5] + 60:
                    mov, mid_ = 2, dmap[id(d)]
                    break
        if role == 'g':   # alu glass door: 20 mm black frame + bronze pane, all on the door's hinge
            f = 20
            for bx in ([x0, y0, z0, x0 + f, y1, z1], [x1 - f, y0, z0, x1, y1, z1],
                       [x0 + f, y0, z0, x1 - f, y1, z0 + f], [x0 + f, y0, z1 - f, x1 - f, y1, z1]):
                parts.append([round(v) for v in bx] + [MI['frame'], mov, mid_])
            parts.append([round(v) for v in [x0 + f, y0 + 7, z0 + f, x1 - f, y1 - 8, z1 - f]] + [MI['glass'], mov, mid_])
            continue
        parts.append([round(v) for v in (x0, y0, z0, x1, y1, z1)] + [MI[mat_of(role, nm)], mov, mid_])
    return parts, doors, drawers


def unnamed(geom):
    """the sheet's own geometry (no names): every part fixed, glass as glass."""
    parts = []
    for b in geom:
        x0, y0, z0, x1, y1, z1, role = b[:7]
        m = {'c': 'C', 'f': 'F', 'b': 'belt', 'h': 'handle', 'g': 'glass'}.get(role, 'steel')
        parts.append([round(v) for v in (x0, y0, z0, x1, y1, z1)] + [MI[m], 0, -1])
    return parts, [], []


def main(sheet_path):
    S = json.load(open(sheet_path, encoding='utf-8'))
    R = json.load(open(RANGE, encoding='utf-8'))
    T = json.load(open(TEX, encoding='utf-8'))
    kinds = []
    for k in S['kinds']:
        row = {x: k.get(x) for x in KEEP}
        if k['name'] in R:
            p, d, r = named(R[k['name']]['geom'])
        else:
            p, d, r = unnamed(k.get('geom') or [])
        row['parts'], row['dr'], row['dw'] = p, d, r
        row['std'] = [k['band']['h0'], k['band']['d0']] if k.get('band') else None
        kinds.append(row)
    # the colours offered: codes the office prices (sheet) with their cleaned colour / photo tile (finishes)
    colours = []
    for c in S['codes']:
        code = c['code']
        t = T.get(code)
        kind = (t or {}).get('kind') or 'plain'
        fam = code.split('-')[0]
        finish = ('wood' if kind == 'wood' else 'stone' if kind == 'stone' else 'linen' if kind == 'linen' else
                  'gloss' if fam in ('KKUV', 'KKSUV') else 'matt' if fam in ('KKSM', 'KKSW') else 'mdf')
        hexv = t['colour'] if t else ('#202022' if code == 'KKMDF-08' else c.get('hex') or '#888888')
        colours.append([code, hexv, finish, 1 if t and t.get('file') else 0])
    data = {'ver': S.get('ver'), 'mats': MATS, 'kinds': kinds, 'colours': colours}
    js = ('/* kleverkuche.com "Plan your room": the cabinet kinds the office prices (keys as the sales sheet), real parts in\n'
          '   their own frame, doors and drawers marked, the board colours offered. NO prices. Built by tools/build_kinds.py */\n'
          'window.KK_KINDS=' + json.dumps(data, separators=(',', ':')) + ';\n')
    open(OUT, 'w', encoding='utf-8', newline='\n').write(js)
    assert '"front"' not in js and '"base":' not in js and '"body"' not in js, 'a price key leaked into the public file'
    print('kinds', len(kinds), 'named', sum(1 for k in S['kinds'] if k['name'] in R), 'colours', len(colours),
          'file', len(js) // 1024, 'KB, sheet ver', S.get('ver'))


if __name__ == '__main__':
    main(sys.argv[1])
