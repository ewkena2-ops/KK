# Lights the website's rooms the way the plugin lights a proforma's live 3D: a closed room with walls, floor and lamps,
# its light worked out once on this PC (story_room.js, in a hidden Edge) and kept as one small picture in the room's file.
#   python tools/light_rooms.py                 every room of /work/ (work/job-<n>.json)
#   python tools/light_rooms.py 2 5             only these
#   python tools/light_rooms.py --shared <dialogs/shared of the plugin>
# The engine (js/story3d.js, js/story_room.js, js/story_walk.js, work/scan.json) is copied from the plugin on every run:
# the light and the code that lays it on must be of one build, or the page falls back to the plain look.
# A room lit before is lit again from its own file; its boards are never changed.
import base64, json, os, re, shutil, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
SHARED = os.path.join(os.path.dirname(SITE), 'kk-light', 'KleverKuche_plugin', 'KleverKuche', 'dialogs', 'shared')
EDGE = [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe']
ENGINE = ['story3d.js', 'story_room.js', 'story_walk.js']
HEAD = '/* Klever Kuche %s -- the proforma\'s live 3D (KleverKuche/dialogs/shared), copied by tools/light_rooms.py. */\n'


def read(p):
    return open(p, encoding='utf-8').read()


def put(p, s):
    open(p, 'w', encoding='utf-8', newline='\n').write(s)


def page(live, shared, scans, shots):
    data = {'insts': [], 'tiles': {}, 'walls': [], 'views': shots, 'live': dict(live, scan=scans)}
    js = json.dumps(data, separators=(',', ':')).replace('</', '<\\/')
    return ('<!doctype html><html><head><meta charset="utf-8"><title>light</title></head><body>'
            '<script>%s</script><script>window.KK_STORY3D=%s;</script><script>%s</script><script>%s</script></body></html>'
            % (read(os.path.join(shared, 'three.min.js')), js, read(os.path.join(shared, 'story_room.js')), read(os.path.join(shared, 'story3d.js'))))


def light(live, shared, scans, shots=(), wait=600):
    """=> (room3, {view id: jpeg bytes}, what the page said)"""
    edge = next(p for p in EDGE if os.path.exists(p))
    with tempfile.TemporaryDirectory(prefix='kk_site_light_', ignore_cleanup_errors=True) as tmp:
        f = os.path.join(tmp, 'light.html')
        put(f, page(live, shared, scans, list(shots)))
        r = subprocess.run([edge, '--headless', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
                            '--user-data-dir=' + os.path.join(tmp, 'p'), '--virtual-time-budget=60000', '--enable-unsafe-swiftshader',
                            '--disable-gpu-watchdog', '--dump-dom', 'file:///' + f.replace('\\', '/')],
                           capture_output=True, timeout=wait, creationflags=getattr(subprocess, 'BELOW_NORMAL_PRIORITY_CLASS', 0))
    raw = re.findall(r'KKSTORY\[(\{.*?\})\]KKSTORY', r.stdout.decode('utf-8', 'replace'), re.S)
    h = json.loads(raw[-1]) if raw else {}
    b = h.get('_room3')
    ok = isinstance(b, dict) and b.get('v') == 2 and str(b.get('day', '')).startswith('data:image/') and b.get('tint') and b.get('k')
    pics = {k: base64.b64decode(v.split(',', 1)[1]) for k, v in h.items() if isinstance(v, str) and v.startswith('data:image/jpeg')}
    return ({k: v for k, v in b.items() if not k.startswith('_')} if ok else None), pics, h.get('_room') or h.get('_err') or h.get('_rinfo') or 'nothing came back'


def atelier_of(live):
    # what the room is dressed with (StoryRender.atelier_of): an order from before the dressing has no word of it
    rows = [r for it in live.get('insts', []) for r in it.get('p') or [] if isinstance(r, list)]
    lit = any(str(r[13]).startswith('Open End') for r in rows if len(r) > 13)
    out = {'art': 1 if lit else 0}
    if lit:
        out['led'] = 1
    if any(r[7] == 'worktop' for r in rows) or any(it.get('k') for it in live.get('insts', [])):
        out['floor'] = 'tiles'
    return out


def bare(js):
    # the workshop's own notes stay in the workshop: lines that are only a comment do not travel to the public site
    return re.sub(r'\n{2,}', '\n', re.sub(r'(?m)^[ \t]*//.*$', '', js.replace('\r\n', '\n')))


# WHAT THE HOME PAGE'S SHOWROOM ASKS OF THE ENGINE AND A PROFORMA DOES NOT (js/rooms-live.js): a tap opens the one door
# or drawer it lands on (opt.leaf), and a board's colour changes while the room stands there (api.look). Written into the
# site's own copy; when the plugin's code has moved on under one of these lines the build stops here.
OURS = [
    ('fin: b.g || METAL_ROLE[b.r] ? "" : b.f };', 'fin: b.g || METAL_ROLE[b.r] ? "" : b.f, slot: b.g ? "" : b.t || "" };'),
    ('m.userData = { op0: base.opacity, tr0: base.transparent };', 'm.userData = { op0: base.opacity, tr0: base.transparent, slot: (base.userData || {}).slot || "" };'),
    ('      lastXY = [p.x, p.y];\n', """      lastXY = [p.x, p.y];
      if (opt.leaf) { place(); cam.updateMatrixWorld(true); var hit = castAt(p.x, p.y); openLeaf(hit); if (opt.onTap) { opt.onTap(entOf(hit)); } }
"""),
    # /plan/ lights its room in the visitor's own browser (js/plan-live.js): no studio light for it, a tap says which cabinet,
    # a cabinet picked wears a gold frame, and the camera stays where it was when the room is made again
    ('    S.environment = studioEnvironment(R);\n', '    S.environment = opt.noEnv ? null : studioEnvironment(R);\n'),
    ('    function openOne(j) {\n', """    function entOf(hit) {
      for (var o = hit && hit.object; o; o = o.parent) { for (var i = 0; i < ents.length; i++) { if (ents[i] && (ents[i].anim === o || ents[i].grp === o)) { return i; } } }
      return -1;
    }
    function openLeaf(hit) {
      var go = function (mv, to, wait) { mv.anim = { from: mv.p, to: to, delay: wait, dur: mv.def.pair ? 1800 : (mv.def.rot ? 1050 : 820), t: 0 };
        if (reduced) { mv.p = to; mv.anim = null; applyMover(mv); } else if (moving.indexOf(mv) < 0) { moving.push(mv); } };
      var on = function (mv) { return (mv.anim ? mv.anim.to : mv.p) > 0.5; };
      for (var o = hit && hit.object; o; o = o.parent) {
        for (var i = 0; i < ents.length; i++) {
          var l = ents[i] ? ents[i].movers : [];
          for (var k = 0; k < l.length; k++) {
            if (l[k].piv !== o) { continue; }
            var to = on(l[k]) ? 0 : 1, wait = 0;
            if (!to && !l[k].def.inside) { l.forEach(function (x) { if (x.def.inside && on(x)) { go(x, 0, 0); wait = 520; } }); }
            go(l[k], to, wait);
            opened = all.some(function (q) { return ents[q].movers.some(on); });
            shadowsDirty = true; kick();
            if (opt.onOpen) { opt.onOpen(opened); }
            return;
          }
        }
      }
    }
    function openOne(j) {
"""),
    ('      kick: kick\n    };\n', """      look: function (slot, tex, rough) {
        var seen = [];
        S.traverse(function (x) { (Array.isArray(x.material) ? x.material : [x.material]).forEach(function (m) { if (m && m.userData && m.userData.slot === slot && seen.indexOf(m) < 0) { seen.push(m); } }); });
        seen.forEach(function (m) { m.map = tex; m.roughness = rough; });
        if (RM) { RM.fresh(); }
        captureRoom(); shadowsDirty = true; kick();
        return seen.length;
      },
      mark: function (i) {
        if (MARK) { S.remove(MARK); MARK.geometry.dispose(); MARK.material.dispose(); MARK = null; }
        if (ents[i]) {
          MARK = new THREE.Box3Helper(new THREE.Box3().setFromObject(ents[i].grp).expandByScalar(8), new THREE.Color(0.93, 0.62, 0.16));
          MARK.material.depthTest = false; MARK.renderOrder = 9; S.add(MARK);
        }
        kick();
      },
      stay: function (v) {
        if (!v) { return { t: cur.t.clone(), az: cur.az, el: cur.el, r: cur.r * zoomF, touched: touched }; }
        cur.t.copy(v.t); cur.az = v.az; cur.el = v.el; cur.r = v.r; zoomF = zoomTo = 1; glide = null; touched = true; sway.on = false; kick();
      },
      kick: kick
    };
"""),
    ('    var roomBox = null;\n', '    var roomBox = null, MARK = null;\n'),
]

# ...and the evening's light is the lamps' own: warm (only the showroom's rooms have an evening)
WARM = [('* lightMapIntensity * uEve; }', '* lightMapIntensity * vec3( 1.12, 0.88, 0.6 ) * uEve; }')]
# in the evening the small ceiling lights burn: the engine works them out for a walk-in only, the site for every room it
# lights itself (tools/build_showroom.py here, /plan/ in the visitor's browser), and darker than the day
EVE = [('lamp: (r.lamps || []).map(', 'lamp: ((r.lamps || []).length ? r.lamps : r.spots || []).map('),
       ('if (S.lamp.length) {\n          var lw = R.white', 'if (S.lamp.length && (R.r.lamps || []).length) {\n          var lw = R.white'),
       ('x = expo[k][sunny ? 0 : 1] / Math.PI', 'x = expo[k][sunny ? 0 : 1] / Math.PI * (sunny ? (window.KK_DAY || 1) : (window.KK_EVE || 0.55))')]
# ...and while a visitor's browser works a light out, the page stays free for the finger (the helpers do it all, unless there
# are none), and a light nobody waits for any more can be stopped
FREE = [('          ch.port2.postMessage(0);\n        },', '          if (!ws.length) { ch.port2.postMessage(0); }\n        },'),
        ('got(j, me[op].apply(null, jobs[j])); };\n', 'got(j, me[op].apply(null, jobs[j])); if (!ws.length) { ch.port2.postMessage(0); } };\n'),
        ('      var t0 = Date.now(), info = { workers: cr.n', '      opt.crew = cr;\n      var t0 = Date.now(), info = { workers: cr.n')]


def engine(shared):
    for f in ENGINE:
        s = bare(read(os.path.join(shared, f)))
        for a, b in OURS if f == 'story3d.js' else WARM + EVE + FREE if f == 'story_room.js' else []:
            assert s.count(a) == 1, (f + ' of the plugin has changed here', s.count(a), a)
            s = s.replace(a, b)
        put(os.path.join(SITE, 'js', f), HEAD % f + s)


def main(args):
    shared = args[args.index('--shared') + 1] if '--shared' in args else SHARED
    only = [int(a) for a in args if a.isdigit()]
    scans = json.loads(read(os.path.join(shared, 'story_scan.json')))
    engine(shared)
    jobs = json.loads(read(os.path.join(SITE, 'work', 'jobs.json')))
    used = set()
    for j in jobs:
        path = os.path.join(SITE, 'work', j['file'])
        live = json.loads(read(path))
        if only and j['n'] not in only:
            used |= set((live.get('room3') or {}).get('scan') or [])
            continue
        for k in ('bake', 'room3', 'scan'):
            live.pop(k, None)
        live['atelier'] = live.get('atelier') or atelier_of(live)
        t = time.time()
        shot = 'hero' if j['best'] < 0 else 'line%d' % j['best']
        room, pics, said = light(live, shared, scans, [{'id': shot, 'kind': 'persp', 'w': 1200, 'h': 900}])
        if not room:
            print('job-%d  NOT LIT: %s' % (j['n'], str(said)[:200]))
            continue
        used |= set(room.get('scan') or [])
        s = json.dumps(dict(live, room3=room), separators=(',', ':'))
        put(path, s)
        if shot in pics:
            open(os.path.join(SITE, 'work', 'job-%d.jpg' % j['n']), 'wb').write(pics[shot])
        j['kb'] = len(s) // 1024
        print('job-%d  %-46s lit in %3.0f s  %4d KB  %s' % (j['n'], j['cap'][:46], time.time() - t, len(s) // 1024, said))
    put(os.path.join(SITE, 'work', 'jobs.json'), json.dumps(jobs, ensure_ascii=False, indent=1))
    put(os.path.join(SITE, 'work', 'scan.json'), json.dumps({k: v for k, v in scans.items() if k in used}, separators=(',', ':')))
    print('scans', sorted(used))


if __name__ == '__main__':
    main(sys.argv[1:])
