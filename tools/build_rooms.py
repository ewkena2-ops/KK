# Builds js/rooms-data.js for kleverkuche.com: FOUR rooms made of REAL Klever catalogue cabinets
# (Sales catalogue/range_named_geoms.json, every board named, mm): a kitchen, a wardrobe wall, a walk-in closet
# and a TV wall. Doors (hinge side) and drawers (front + its box parts) are marked so they open; glass doors
# become an alu frame + a bronze pane; rails, clothes, folded stacks, shoes, LED strips and the TV are extras.
# Axes stay the catalogue's: x across, y from the front face INTO the wall, z up.
# Colour slots: 'A' and 'B' are the two colours a visitor picks (fronts / accent); everything else is fixed.
#   python tools/build_rooms.py
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
SRC = r'C:\Users\ewkena\Desktop\klever\Klever Kuche\Sales catalogue\range_named_geoms.json'
TEX = r'C:\Users\ewkena\Desktop\klever\Klever Kuche\Sales catalogue\finishes\textures.json'
OUT = os.path.join(SITE, 'js', 'rooms-data.js')
R = json.load(open(SRC, encoding='utf-8'))
SKIP = ('Push Catch', 'Wall Bracket')


def rnd(s):
    x = math.sin(s * 127.1 + 311.7) * 43758.5453
    return x - math.floor(x)


class Room:
    def __init__(self, key, name):
        self.key, self.name = key, name
        self.parts, self.doors, self.drawers, self.cabs = [], [], [], []
        self.door_geo, self.drawer_geo = [], []

    def add(self, cab_name, ox, oy, oz, slot, rot=0, fill=True, hang=False, label=None):
        """Place a catalogue cabinet. rot 0 = facing the viewer; 90 = on the LEFT wall facing +x; -90 = right wall."""
        g = R[cab_name]['geom']
        ci = len(self.cabs)
        self.cabs.append(label or cab_name)
        boxes = []
        for b in g:
            x0, y0, z0, x1, y1, z1, role, col, nm = b[:9]
            if any(nm.startswith(s) for s in SKIP):
                continue
            if hang and (nm.startswith('Leg') or nm.startswith('Toe')):
                continue
            boxes.append([x0, y0, z0, x1, y1, z1, role, nm])
        for b in boxes:   # a built-in appliance stays 2 mm inside the cabinet's outer faces
            if b[7] in ('Microwave', 'Oven'):
                b[0] += 2; b[3] -= 2; b[4] -= 2
        local = []
        if fill:
            local = fill_inside(boxes, ci)
        T = transform(ox, oy, oz, rot, g)
        if rot:
            # turned cabinets carry no moving parts: everything static, fronts in their slot
            for b in boxes:
                x0, y0, z0, x1, y1, z1, role, nm = b
                self.parts.append(T([x0, y0, z0, x1, y1, z1]) + [mat_of(role, nm, slot), ci, 0, -1])
            for p in local:
                self.parts.append(T(p[:6]) + [p[6], ci, 0, -1])
            return
        cx0 = min(b[0] for b in boxes); cx1 = max(b[3] for b in boxes)
        door_boxes = [b for b in boxes if b[7].startswith('Door') and b[6] in 'fg']
        drawer_fronts = [b for b in boxes if b[7].startswith('Drawer ') and b[6] == 'f' and 'Box' not in b[7]]
        dmap = {}
        for b in door_boxes:
            mid = (b[0] + b[3]) / 2
            n_side = len([d for d in door_boxes if abs(d[2] - b[2]) < 5])
            left = (mid < (cx0 + cx1) / 2) if n_side > 1 else True
            self.doors.append([(b[0] if left else b[3]) + ox, -1 if left else 1, ci, b[4] + oy])
            self.door_geo.append((b[0] + ox, b[3] + ox, b[2] + oz, b[5] + oz, left))
            dmap[id(b)] = len(self.doors) - 1
        for b in drawer_fronts:
            depth = max(bb[4] for bb in boxes)
            self.drawers.append([ci, round(0.75 * min(450, depth - 100))])
            self.drawer_geo.append((b[0] + ox, b[3] + ox, b[2] + oz, b[5] + oz))
            dmap[id(b)] = len(self.drawers) - 1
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
                    self.parts.append(T(bx) + ['frame', ci, mov, mid_])
                self.parts.append(T([x0 + f, y0 + 7, z0 + f, x1 - f, y1 - 8, z1 - f]) + ['glass', ci, mov, mid_])
                continue
            self.parts.append(T([x0, y0, z0, x1, y1, z1]) + [mat_of(role, nm, slot), ci, mov, mid_])
        for p in local:
            self.parts.append(T(p[:6]) + [p[6], ci, 0, -1])

    def extra(self, box, mat):
        self.parts.append([round(v) for v in box] + [mat, -1, 0, -1])

    def finish(self):
        # a door hinged right beside a drawer unit: its blockers = those drawers (same height band, next to the hinge)
        for i, (dx0, dx1, dz0, dz1, left) in enumerate(self.door_geo):
            hx = dx0 if left else dx1
            self.doors[i].append([k for k, (rx0, rx1, rz0, rz1) in enumerate(self.drawer_geo)
                                  if min(dz1, rz1) - max(dz0, rz0) > 20 and
                                  ((left and -60 <= hx - rx1 <= 8) or (not left and -8 <= rx0 - hx <= 60))])
        xs = [p[0] for p in self.parts] + [p[3] for p in self.parts]
        ys = [p[1] for p in self.parts] + [p[4] for p in self.parts]
        zs = [p[2] for p in self.parts] + [p[5] for p in self.parts]
        parts = [[round(v) for v in p[:6]] + p[6:] for p in self.parts]
        return {'key': self.key, 'name': self.name, 'cabs': self.cabs, 'parts': parts, 'doors': self.doors,
                'drawers': self.drawers, 'box': [min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)]}


def transform(ox, oy, oz, rot, g):
    """rot 0: world = local + origin. rot 90 (LEFT wall, front facing +x): the cabinet's back sits at x = ox and its
    width runs along y from oy towards the viewer. rot -90 (RIGHT wall, front facing -x): back at x = ox."""
    D = max(b[4] for b in g)
    W = max(b[3] for b in g)

    def T(b):
        x0, y0, z0, x1, y1, z1 = b
        if rot == 0:
            return [x0 + ox, y0 + oy, z0 + oz, x1 + ox, y1 + oy, z1 + oz]
        if rot == 90:    # local front (y=0) -> world x = ox + D; local x -> world y = oy - x (towards the viewer)
            return [ox + D - y1, oy - x1, z0 + oz, ox + D - y0, oy - x0, z1 + oz]
        # rot == -90: local front -> world x = ox - D; local x -> world y = oy - (W - x)
        return [ox - D + y0, oy - (W - x0), z0 + oz, ox - D + y1, oy - (W - x1), z1 + oz]
    return T


def mat_of(role, nm, slot):
    if role == 'c':
        if nm.startswith('Back'):
            return 'back'
        if 'Drawer Box' in nm or 'Spoon' in nm or nm.startswith('Inner Drawer Box'):
            return 'drawer'
        return 'A' if slot == 'carcassA' else 'body'
    if role == 'b':
        return 'belt'
    if role == 'f':
        return {'carcassA': 'B'}.get(slot, slot)
    if role == 'h':
        return 'handle'
    if nm.startswith('Oven'):
        return 'oven'
    if nm.startswith('Leg'):
        return 'leg'
    return 'steel'


PAL = ['cloth0', 'cloth1', 'cloth2', 'cloth3', 'cloth4', 'cloth5', 'cloth6', 'cloth7']


def fill_inside(boxes, seed):
    """Clothes on rails, folded stacks and shoes in the open spaces of a wardrobe / closet unit (local mm)."""
    out = []
    ends = [b for b in boxes if b[6] == 'c' and ('End' in b[7] or 'Inner Side' in b[7]) and (b[5] - b[2]) > 300]
    if not ends:
        return out
    x_in0 = min(b[3] for b in ends if b[0] < 100)
    x_in1 = max(b[0] for b in ends if b[0] > 100) if any(b[0] > 100 for b in ends) else None
    if x_in1 is None or x_in1 - x_in0 < 250:
        return out
    depth = max(b[4] for b in boxes if b[6] == 'c')
    if depth < 380:   # base / TV depth: nothing inside
        return out
    # horizontal boards: shelves, tops, bottoms and the top of inner drawer blocks
    hz = []
    for b in boxes:
        nm = b[7]
        if b[6] != 'c':
            continue
        if (b[5] - b[2]) <= 20 and (b[3] - b[0]) > 300 and (b[4] - b[1]) > 250 and \
                any(k in nm for k in ('Shelf', 'Top', 'Bottom')) and 'Rail' not in nm and 'Back' not in nm:
            hz.append((b[2], b[5]))
    tops = [b for b in boxes if 'Inner Drawer Top Shelf' in b[7]]
    for t in tops:
        hz.append((t[2], t[5]))
    hz = sorted(set(hz))
    gaps = [(hz[i][1], hz[i + 1][0]) for i in range(len(hz) - 1)]
    # ONE hanging zone: the tallest space if it is long-hanging (>= 900), else the top space if it is >= 560
    hang = None
    tall = [g for g in gaps if g[1] - g[0] >= 900]
    if tall:
        hang = max(tall, key=lambda g: g[1] - g[0])
    elif gaps and gaps[-1][1] - gaps[-1][0] >= 560:
        hang = gaps[-1]
    w_in = x_in1 - x_in0
    for i, (lo, hi) in enumerate(gaps):
        gap = hi - lo
        k = seed * 31 + i * 7
        if (lo, hi) == hang:   # rail 55 below the board above; garments side-on, as they hang
            rz = hi - 55
            out.append([x_in0 + 8, depth / 2 - 8, rz - 8, x_in1 - 8, depth / 2 + 8, rz + 8, 'rail'])
            x = x_in0 + 40
            j = 0
            while True:
                t = 34 + rnd(k + j) * 34
                if x + t > x_in1 - 40:
                    break
                long_ = gap >= 900 and rnd(k + j * 19) < 0.45
                L = (min(gap - 150, 1100) * (0.82 + 0.18 * rnd(k + j * 5))) if long_ else min(gap - 140, 760) * (0.78 + 0.22 * rnd(k + j * 5))
                d = 450 + rnd(k + j * 11) * 70
                out.append([x, depth / 2 - d / 2, rz - L, x + t, depth / 2 + d / 2, rz - 30, PAL[int(rnd(k + j * 13) * 8)]])
                x += t + 6 + rnd(k + j * 23) * 26
                j += 1
        elif gap >= 160 and lo < 330:   # the lowest space: pairs of shoes
            n = int((w_in - 40) / 150)
            for j in range(n):
                x = x_in0 + 30 + j * 150
                for side in (0, 1):
                    out.append([x + side * 62, 120, lo, x + side * 62 + 54, 390, lo + 90, 'shoe'])
        elif gap >= 160:   # folded stacks, two or three per space
            n = max(1, int(w_in / 300))
            sw = (w_in - 40) / n
            for j in range(n):
                x = x_in0 + 20 + j * sw + 18
                h = 0
                layers = max(2, min(5, int((gap - 80) / 52)) - int(rnd(k + j) * 2))
                for q in range(layers):
                    th = 44 + rnd(k + j * 5 + q) * 14
                    inset = rnd(k + j * 7 + q) * 12
                    out.append([x + inset, 150 + inset, lo + h, x + sw - 36 - inset, 480 - inset, lo + h + th,
                                PAL[int(rnd(k + j * 17 + q * 3) * 8)]])
                    h += th + 1
    return out


rooms = []

# 1. KITCHEN: the profile's real 4.4 m kitchen (6 floor + 4 wall units)
TALL_TOP = 2200
WALL_Z = TALL_TOP - 720
WALL_Y = 550 - 320
k = Room('kitchen', 'Kitchen')
for name, x, y, z, slot in [
        ('Tall Larder 3-Door 600', 0, 0, 0, 'B'), ('Tall Oven Tower 600', 600, 0, 0, 'B'),
        ('Base Drawers x3 600', 1200, 0, 0, 'A'), ('Base Sink 900', 1800, 0, 0, 'A'),
        ('Base 2-Door 800', 2700, 0, 0, 'A'), ('Base Drawers x3 Cutlery 900', 3500, 0, 0, 'A'),
        ('Wall 1-Door 600 alu glass', 1200, WALL_Y, WALL_Z, 'B'), ('Wall 2-Door 900 alu glass', 1800, WALL_Y, WALL_Z, 'B'),
        ('Wall 2-Door 800', 2700, WALL_Y, WALL_Z, 'B'), ('Wall 2-Door 900', 3500, WALL_Y, WALL_Z, 'B')]:
    k.add(name, x, y, z, slot, fill=False)
for b, m in [([1200, -22, 850, 4400, 600, 890], 'stone'), ([1960, 45, 889, 2640, 470, 892], 'sink'),
             ([2285, 470, 890, 2315, 500, 1190], 'steel'), ([2285, 330, 1160, 2315, 500, 1190], 'steel'),
             ([3620, 70, 889, 4280, 520, 893], 'cooktop')]:
    k.extra(b, m)
for x0, x1, glass in [(1200, 1800, 1), (1800, 2700, 1), (2700, 3500, 0), (3500, 4400, 0)]:
    k.extra([x0 + 25, WALL_Y + 20, WALL_Z - 6, x1 - 25, WALL_Y + 38, WALL_Z - 1], 'led')
    if glass:
        k.extra([x0 + 30, WALL_Y + 298, WALL_Z + 30, x1 - 30, WALL_Y + 300, WALL_Z + 690], 'glow')
rooms.append(k.finish())

# 2. WARDROBE WALL: inner drawers | aluminium glass, lit, clothes inside | outer drawers; top boxes to 2.7 m
w = Room('wardrobe', 'Wardrobe')
w.add('Wardrobe Tall 2-Door 2-Inner 1000', 0, 0, 0, 'A')
w.add('Wardrobe Tall 2-Door 1000 alu glass', 1000, 0, 0, 'A')
w.add('Wardrobe Tall 2-Door 3-Drawer 1000', 2000, 0, 0, 'A')
for x in (0, 1000, 2000):
    w.add('Wardrobe Top Box 1000', x, 0, 2100, 'B', fill=False)
w.extra([1030, 520, 1900, 1970, 522, 2070], 'glow')
w.extra([1030, 520, 800, 1970, 522, 1400], 'glow')
w.extra([1030, 30, 2066, 1970, 60, 2080], 'led')
rooms.append(w.finish())

# 3. WALK-IN CLOSET: a U of open units (body in the chosen colour), a glass unit in the middle, a drawer island
c = Room('closet', 'Walk-in closet')
x = 0
for name in ['Wardrobe Open Shelves 500', 'Wardrobe Open Hanging 900', 'Wardrobe Tall 2-Door 900 alu glass',
             'Wardrobe Open Hanging 900', 'Wardrobe Open Shelves 500']:
    c.add(name, x, 0, 0, 'carcassA')
    x += int(max(b[3] for b in R[name]['geom']))
CW = x
c.add('Wardrobe Open Hanging 800', 0, -20, 0, 'carcassA', rot=90)
c.add('Wardrobe Open Hanging 800', CW, -20, 0, 'carcassA', rot=-90)
ix = CW / 2 - 900
c.add('Base Drawers x3 900', ix, -1600, 0, 'B', fill=False)
c.add('Base Drawers x3 900', ix + 900, -1600, 0, 'B', fill=False)
c.extra([ix - 20, -1622, 850, ix + 1820, -1030, 870], 'glasstop')
for x0 in (500, 2300):
    c.extra([x0 + 40, 520, 2070, x0 + 860, 535, 2078], 'led')
c.extra([1430, 520, 1500, 2270, 522, 2070], 'glow')
rooms.append(c.finish())

# 4. TV WALL: louver panel (board strips on a dark backing), TV, wall-hung TV units with LED below, floating shelf
t = Room('tv', 'TV wall')
LW, LH, X0 = 3300, 2700, -300
t.extra([X0, 412, 0, X0 + LW, 418, LH], 'panel')
n = int(LW / 45)
for i in range(n):
    sx = X0 + 8 + i * 45
    t.extra([sx, 394, 0, sx + 30, 412, LH], 'B')
units = [('TV Drawer Unit 900', 0), ('TV Door Unit 900', 900), ('TV Drawer Unit 900', 1800)]
for name, ux in units:
    t.add(name, ux, -6, 300, 'A', fill=False, hang=True)
t.extra([1350 - 730, 360, 1180, 1350 + 730, 392, 2010], 'tv')
t.extra([40, 360, 285, 2660, 380, 292], 'led')
t.extra([-260, 360, 2600, X0 + LW - 40, 380, 2606], 'led')
rooms.append(t.finish())

# real Klever board colours: every priced code with a photo (finishes/textures.json) + KKMDF-08 (black MDF, 12-04)
TX = json.load(open(TEX, encoding='utf-8'))
colours = []
for code, v in TX.items():
    kind = v.get('kind') or ('plain' if v.get('plain') else 'plain')
    fam = code.split('-')[0]
    finish = ('wood' if kind == 'wood' else 'stone' if kind == 'stone' else 'linen' if kind == 'linen' else
              'gloss' if fam in ('KKUV', 'KKSUV') else 'matt' if fam in ('KKSM', 'KKSW') else 'mdf')
    colours.append([code, v['colour'], finish, 1 if v.get('file') else 0])
if not any(c[0] == 'KKMDF-08' for c in colours):
    colours.append(['KKMDF-08', '#202022', 'mdf', 0])

data = {'rooms': rooms, 'colours': colours}
js = '/* kleverkuche.com: four rooms of real Klever catalogue cabinets (mm) + the real board colours, built by tools/build_rooms.py */\n' + \
     'window.KK_ROOMS=' + json.dumps(data, separators=(',', ':')) + ';\n'
open(OUT, 'w', encoding='utf-8', newline='\n').write(js)
for r in rooms:
    print(f"{r['key']:9s} cabs {len(r['cabs']):2d} parts {len(r['parts']):4d} doors {len(r['doors']):2d} drawers {len(r['drawers']):2d} "
          f"box x {r['box'][0]}..{r['box'][1]} y {r['box'][2]}..{r['box'][3]} z {r['box'][4]}..{r['box'][5]}  "
          f"blocked {[i for i, d in enumerate(r['doors']) if d[4]]}")
print('colours', len(colours), 'file', len(js) // 1024, 'KB')
