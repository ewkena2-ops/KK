/* kleverkuche.com -- "Walk through a Klever home": a live 3D showroom of FOUR rooms made of real Klever catalogue
   cabinets (window.KK_ROOMS, every board in mm, built by tools/build_rooms.py). The visitor switches room (each one
   assembles itself board by board), paints the fronts and the accent in any of Klever's real board colours (code,
   cleaned colour, photo tile at its real size), drags to turn, taps a door or a drawer to open it, switches to evening.
   three.js r128: hex colours are LINEAR there, so every colour goes through lin(). */
(function () {
  'use strict';
  window.KKROOMS = { init: init };
  var TR = window.T || function (s) { return s; };   // T is three.js inside init()
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function outCubic(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function rnd(s) { var x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function floorTex(T) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 1024; var g = c.getContext('2d');
    for (var r = 0; r < 8; r++) for (var k = -1; k < 5; k++) {
      var w = 256, x = k * w + (r % 2 ? 128 : 0) + rnd(r) * 40, v = 146 + rnd(r * 7 + k) * 16;
      g.fillStyle = 'rgb(' + Math.round(v + 14) + ',' + Math.round(v - 6) + ',' + Math.round(v - 36) + ')'; g.fillRect(x, r * 128, w - 2, 126);
      for (var i = 0; i < 14; i++) { g.strokeStyle = 'rgba(90,60,30,' + (0.05 + rnd(i + r * 3 + k) * 0.08) + ')'; g.beginPath(); var yy = r * 128 + rnd(i * 5 + r + k) * 126; g.moveTo(x, yy); g.lineTo(x + w, yy + (rnd(i + k) - 0.5) * 6); g.stroke(); }
    }
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(20, 20); t.anisotropy = 8; return t;
  }
  function stoneTex(T, base, vein) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 256; var g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 1024, 256);
    for (var i = 0; i < 24; i++) {
      g.strokeStyle = 'rgba(' + vein + ',' + (0.08 + rnd(i) * 0.2) + ')'; g.lineWidth = 0.6 + rnd(i + 1) * 1.6; g.beginPath();
      var x = rnd(i + 2) * 1024, y = rnd(i + 4) * 256; g.moveTo(x, y);
      for (var k = 0; k < 8; k++) { x += 30 + rnd(i * 9 + k) * 90; y += (rnd(i * 7 + k) - 0.5) * 70; g.lineTo(x, y); } g.stroke();
    }
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  function screenTex(T) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 576; var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 1024, 576); gr.addColorStop(0, '#1d1712'); gr.addColorStop(0.55, '#3a2a1a'); gr.addColorStop(1, '#0f0c0a');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 576);
    var rg = g.createRadialGradient(700, 200, 20, 700, 200, 520); rg.addColorStop(0, 'rgba(230,190,120,.55)'); rg.addColorStop(1, 'rgba(230,190,120,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 1024, 576);
    g.fillStyle = '#e6c67f'; g.font = '600 64px Georgia, serif'; g.textAlign = 'center'; g.fillText('Klever Küche', 512, 300);
    g.fillStyle = 'rgba(243,236,223,.7)'; g.font = '500 22px Arial, sans-serif'; g.fillText('DESIGNED TO MEASURE · BUILT TO LAST', 512, 350);
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  function studioEnv(r, T) {
    try {
      var pm = new T.PMREMGenerator(r), s = new T.Scene(), room = new T.SphereGeometry(20, 32, 16), pa = room.attributes.position, cols = [];
      for (var i = 0; i < pa.count; i++) { var v = 0.22 + 0.14 * (pa.getY(i) / 20); cols.push(v, v * 0.985, v * 0.95); }
      room.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
      s.add(new T.Mesh(room, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
      [[[0, 1, 0.3], 14, 10, 1.3], [[-1, 0.5, 1], 10, 8, 1.5], [[1, 0.3, 0.6], 8, 10, 0.7]].forEach(function (b) {
        var m = new T.Mesh(new T.PlaneGeometry(b[1], b[2]), new T.MeshBasicMaterial({ side: T.DoubleSide })); m.material.color.setRGB(b[3], b[3] * 0.97, b[3] * 0.92);
        m.position.set(b[0][0], b[0][1], b[0][2]).normalize().multiplyScalar(15); m.lookAt(0, 0, 0); s.add(m);
      });
      var env = pm.fromScene(s, 0.04).texture; pm.dispose(); return env;
    } catch (e) { return null; }
  }

  // a box whose UVs are in METRES, the longer side of every face along u: a photo tile then repeats at its real
  // size (texture.repeat = 1 / tile metres) and a wood grain runs along the length of each board
  function boardGeo(T, W, H, D) {
    var g = new T.BoxGeometry(W, H, D), uv = g.attributes.uv;
    var dims = [[D, H], [D, H], [W, D], [W, D], [W, H], [W, H]];
    for (var f = 0; f < 6; f++) for (var k = 0; k < 4; k++) {
      var i = f * 4 + k, u = uv.getX(i), v = uv.getY(i), du = dims[f][0], dv = dims[f][1];
      if (dv > du) uv.setXY(i, v * dv, u * du); else uv.setXY(i, u * du, v * dv);
    }
    uv.needsUpdate = true; return g;
  }

  var FINISH = { matt: [0.66, 0, 0.3], mdf: [0.72, 0, 0.25], wood: [0.55, 0.1, 0.32], linen: [0.62, 0, 0.28], gloss: [0.22, 0.85, 0.55], stone: [0.28, 0.6, 0.5] };
  var FINISH_NAME = { matt: 'Super Matt', mdf: 'MDF', wood: 'Wood-look', linen: 'Linen-look', gloss: 'High gloss UV', stone: 'Stone-look' };
  var DEFAULTS = { kitchen: ['KKSM-06', 'KKSW-01'], wardrobe: ['KKSM-03', 'KKSW-02'], closet: ['KKSW-01', 'KKUV-14'], tv: ['KKSW-07', 'KKSW-04'] };
  var CLOTH = ['#2b3a55', '#efece6', '#c9b79c', '#7d7f82', '#1d1d20', '#5d6b4c', '#a5573e', '#46627f'];

  function init(root, opts) {
    opts = opts || {};
    var D = window.KK_ROOMS || { rooms: [], colours: opts.colours || [] }, T = window.THREE; if (!root || !T) return null;
    var canvas = root.querySelector('.r-canvas'), r;
    try { r = new T.WebGLRenderer({ canvas: canvas, antialias: true }); if (!r.getContext()) return null; } catch (e) { return null; }
    var small = Math.min(innerWidth, innerHeight) < 700;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.NoToneMapping;   // no tone curve: a board shows its own colour
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    var S = 0.001, AY = new T.Vector3(0, 1, 0), ID = new T.Quaternion();
    function lin(c) { return new T.Color(c).convertSRGBToLinear(); }
    var scene = new T.Scene(), BG = [new T.Color('#e9e2d5'), new T.Color('#120f0c')], FOG = [lin('#e9e2d5'), lin('#120f0c')];
    scene.background = BG[0].clone(); scene.fog = new T.Fog(FOG[0].getHex(), 14, 40);
    var env = studioEnv(r, T); if (env) scene.environment = env;
    var cam = new T.PerspectiveCamera(32, 1, 0.05, 80);
    var LIT = { hemi: 0.5, key: 0.78, fill: 0.24 };   // calibrated: a front facing the camera ~ its board colour
    var hemi = new T.HemisphereLight(0xfff6ea, 0x6a5e52, LIT.hemi); scene.add(hemi);
    var key = new T.DirectionalLight(0xfff0dc, LIT.key); key.position.set(-3, 8, 7); key.castShadow = true; key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    var sc = key.shadow.camera; sc.near = 1; sc.far = 30; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015; scene.add(key); scene.add(key.target);
    var fill = new T.DirectionalLight(0xdfe8ff, LIT.fill); fill.position.set(6, 3, 6); scene.add(fill);

    function mat(c, rough, metal, extra) { var m = new T.MeshStandardMaterial({ color: lin(c), roughness: rough, metalness: metal || 0, envMapIntensity: 0.7 }); if (extra) Object.keys(extra).forEach(function (k) { m[k] = extra[k]; }); m._env0 = m.envMapIntensity; return m; }
    function slotMat() { var m = new T.MeshPhysicalMaterial({ color: lin('#888888'), roughness: 0.6, metalness: 0, clearcoat: 0, clearcoatRoughness: 0.12, envMapIntensity: 0.55 }); m._env0 = 0.55; return m; }
    var M = { A: slotMat(), B: slotMat(), body: mat('#f1ede5', 0.62), back: mat('#ddd6ca', 0.72), drawer: mat('#e8e1d6', 0.6), belt: mat('#1d1d1f', 0.5, 0.2),
      frame: mat('#141416', 0.32, 0.8), glass: mat('#a27a44', 0.06, 0.2, { transparent: true, opacity: 0.28, depthWrite: false }), handle: mat('#1c1c1e', 0.32, 0.75), leg: mat('#2a2a2c', 0.5, 0.4),
      oven: mat('#0d0e10', 0.18, 0.35), steel: mat('#c2c5c9', 0.22, 0.95), rail: mat('#c9ccd0', 0.2, 0.95), stone: mat('#ffffff', 0.3, 0, { map: stoneTex(T, '#ece7de', '150,140,128') }),
      sink: mat('#2c2d30', 0.28, 0.7), cooktop: mat('#070709', 0.12, 0.25), shoe: mat('#2a1f18', 0.45, 0.05), panel: mat('#1b1a19', 0.8),
      glasstop: mat('#2a2622', 0.05, 0.3, { transparent: true, opacity: 0.55 }), tv: mat('#050506', 0.16, 0.3),
      led: new T.MeshBasicMaterial({ color: lin('#4a443c') }), glow: new T.MeshBasicMaterial({ color: lin('#ffd9a0'), transparent: true, opacity: 0 }) };
    M.tv.emissiveMap = screenTex(T); M.tv.emissive = new T.Color(0x000000); M.tv.emissiveIntensity = 1;
    CLOTH.forEach(function (c, i) { M['cloth' + i] = mat(c, 0.92, 0, { envMapIntensity: 0.25 }); });
    M.led.toneMapped = false; M.glow.toneMapped = false;
    M.F = M.A; M.C = M.B;   // a planned room's fronts and body are the two colours the visitor picks
    var floor = new T.Mesh(new T.PlaneGeometry(60, 60), mat('#ffffff', 0.72, 0, { map: floorTex(T), envMapIntensity: 0.35 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    var wallM = mat('#e2dacb', 0.95, 0, { envMapIntensity: 0.2 });
    var UNIT = new T.BoxGeometry(1, 1, 1);
    var COL = {}; (opts.colours || D.colours).forEach(function (c) { COL[c[0]] = { code: c[0], hex: c[1], finish: c[2], tile: c[3] }; });
    var texCache = {}, texLoader = new T.TextureLoader();

    // ---- rooms: built on first visit; one visible at a time
    var RD = {}; D.rooms.forEach(function (x) { RD[x.key] = x; });
    var R = {}, cur = null, st = { night: 0, nightT: 0, yaw: -0.32, pitch: 0.14, touched: false, vis: false, t0: performance.now(), cols: {} };
    function build(rd) {
      var g = new T.Group(), parts = [], meshes = [], picks = [], lamps = [], cabBox = {}, b = rd.box;
      var cx = (b[0] + b[1]) / 2 * S;
      rd.parts.forEach(function (p, idx) {
        var W = Math.max((p[3] - p[0]) * S, 0.0008), H = Math.max((p[5] - p[2]) * S, 0.0008), Dp = Math.max((p[4] - p[1]) * S, 0.0008);
        var slot = p[6] === 'A' || p[6] === 'B' || p[6] === 'F' || p[6] === 'C', m;
        if (slot) m = new T.Mesh(boardGeo(T, W, H, Dp), M[p[6]]);
        else { m = new T.Mesh(UNIT, M[p[6]] || M.body); m.scale.set(W, H, Dp); }
        var soft = p[6] === 'glass' || p[6] === 'led' || p[6] === 'glow' || p[6] === 'glasstop'; m.castShadow = !soft; m.receiveShadow = !soft;
        var home = new T.Vector3((p[0] + p[3]) / 2 * S, (p[2] + p[5]) / 2 * S, -(p[1] + p[4]) / 2 * S);
        var isFront = slot && p[8] > 0 || p[6] === 'frame' || p[6] === 'glass' || p[6] === 'handle';
        var keep = rd.keepSigs && cab >= 0 && rd.keepSigs[rd.cabs[cab].sig];
        var cab = p[7], order = cab >= 0 ? cab : rd.cabs.length;
        var o = { m: m, mat: p[6], cab: cab, mov: p[8], movId: p[9], home: home,
          delay: keep ? -9 : (rd.keepSigs ? 0.05 : order * 0.11) + (home.y) * 0.12 + rnd(idx) * 0.22 + (isFront ? 0.45 : 0) + (cab < 0 ? 0.3 : 0) };
        m.userData.o = o; g.add(m); parts.push(o); if (o.mov) meshes.push(m); if (cab >= 0) picks.push(m);
        if (p[6] === 'led') { var L = new T.PointLight(0xffc27a, 0, 2.8, 2); L.position.copy(home).add(new T.Vector3(0, -0.12, 0.25)); g.add(L); lamps.push(L); }
      });
      if (rd.wallSegs) {   // a planned room: one wall behind each run, facing into the room (unseen from outside)
        rd.wallSegs.forEach(function (w) {
          var pl = new T.Mesh(new T.PlaneGeometry(w.len * S + (w.nz ? 1.2 : 0.02), 6), wallM);
          pl.position.set((w.x0 + w.x1) / 2 * S, 3, (w.z0 + w.z1) / 2 * S); pl.rotation.y = Math.atan2(w.nx, w.nz); pl.receiveShadow = true; g.add(pl);
        });
      } else {
        var wz = -(b[3] + 2) * S, ww = (b[1] - b[0]) * S + 6;
        var wall = new T.Mesh(new T.PlaneGeometry(ww, 8), wallM); wall.position.set(cx, 4, wz); wall.receiveShadow = true; g.add(wall);
      }
      var doors = rd.doors.map(function (d) { return Array.isArray(d) ? { hx: d[0] * S, sign: d[1], hz: -d[3] * S + 0.018, v: 0, t: 0, blk: d[4] || [] }
                                                              : { hx: d.hx * S, sign: d.sign, hz: d.hz * S, v: 0, t: 0, blk: d.blk || [] }; });
      var drawers = rd.drawers.map(function (d) { return Array.isArray(d) ? { slide: d[1] * S, nx: 0, nz: 1, v: 0, t: 0 } : { slide: d.slide * S, nx: d.nx, nz: d.nz, v: 0, t: 0 }; });
      var w = (b[1] - b[0]) * S, h = (b[5] - b[4]) * S, front = -b[2] * S;
      g.visible = false; scene.add(g);
      return { d: rd, g: g, parts: parts, meshes: meshes, picks: picks, lamps: lamps, doors: doors, drawers: drawers, cx: cx, w: w, h: h, front: front,
        maxDelay: parts.reduce(function (a, o) { return Math.max(a, o.delay); }, 0), born: 0, gone: 0 };
    }
    function frameRoom(rm) {   // shadow camera around the room
      var hw = rm.w / 2 + 1.2;
      sc.left = -hw; sc.right = hw; sc.top = rm.h + 1.2; sc.bottom = -1.5 - rm.front; sc.updateProjectionMatrix();
      key.position.set(rm.cx - 3, 8, 7); key.target.position.set(rm.cx, 0, -0.3 + rm.front * 0.3);
    }

    // ---- colours
    function texFor(code) {
      if (texCache[code]) return texCache[code];
      var t = texLoader.load((opts.base || '') + 'img/tex/' + code + '.jpg', function () { t.needsUpdate = true; });
      t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
      var mm = COL[code].finish === 'wood' ? 0.7 : 0.6; t.repeat.set(1 / mm, 1 / mm);
      texCache[code] = t; return t;
    }
    function paint(slot, code) {
      var c = COL[code]; if (!c) return; var m = M[slot], f = FINISH[c.finish] || FINISH.matt;
      if (c.tile) { m.map = texFor(code); m.color.setRGB(0.92, 0.92, 0.92); } else { m.map = null; m.color.copy(lin(c.hex)); }
      m.roughness = f[0]; m.clearcoat = f[1]; m._env0 = f[2]; m.needsUpdate = true;
    }
    function setColour(slot, code) {
      if (!cur || !COL[code]) return; st.cols[cur.d.key] = st.cols[cur.d.key] || (DEFAULTS[cur.d.key] || opts.defaults || ['KKSM-06', 'KKMDF-000']).slice();
      st.cols[cur.d.key][slot === 'A' ? 0 : 1] = code; paint(slot, code); cur.rip = 0; emit();
    }
    function emit() { if (opts.onChange) opts.onChange(api.current()); }

    // ---- switching rooms: the old one sinks away, the new one assembles board by board
    function show(k, instant) {
      var rd = RD[k]; if (!rd) return;
      if (cur && cur.d.key === k) return;
      var old = cur; if (old) old.gone = performance.now();
      cur = R[k] || (R[k] = build(rd)); cur.g.visible = true; cur.gone = 0; cur.born = instant ? -1e9 : performance.now() + (old ? 380 : 0);
      cur.doors.forEach(function (d) { d.t = d.v = 0; }); cur.drawers.forEach(function (d) { d.t = d.v = 0; });
      var cs = st.cols[k] || (st.cols[k] = (DEFAULTS[k] || opts.defaults || ['KKSM-06', 'KKMDF-000']).slice()); paint('A', cs[0]); paint('B', cs[1]);
      frameRoom(cur); st.touched = false; st.yaw = k === 'closet' ? -0.22 : -0.32; st.pitch = k === 'closet' ? 0.2 : 0.14;
      Array.prototype.forEach.call(root.querySelectorAll('[data-room]'), function (b) { b.classList.toggle('on', b.dataset.room === k); });
      var ob = root.querySelector('#rOpen'); if (ob) { ob.classList.remove('on'); ob.textContent = TR('Open all'); }
      emit();
    }
    function openAll(v) {
      if (!cur) return; cur.doors.forEach(function (d) { d.t = (v && d.blk.length) ? 0 : v; }); cur.drawers.forEach(function (d) { d.t = v; });
      var b = root.querySelector('#rOpen'); if (b) { b.classList.toggle('on', !!v); b.textContent = TR(v ? 'Close all' : 'Open all'); }
    }
    function setNight(v) { st.nightT = v; var b = root.querySelector('#rNight'); if (b) { b.classList.toggle('on', !!v); b.textContent = TR(v ? 'Daylight' : 'Evening'); } }

    var V = new T.Vector3(), q = new T.Quaternion(), tgt = new T.Vector3(), camT = new T.Vector3(), camP = new T.Vector3(), camInit = false;
    function frame(now) {
      var dt = Math.min(0.12, Math.max(0.001, (now - (st.last || now)) / 1000)); st.last = now;
      var kn = 1 - Math.exp(-dt * 3.2), kd = 1 - Math.exp(-dt * 5.5), kc = 1 - Math.exp(-dt * 2.6);
      var n = st.night += (st.nightT - st.night) * kn; if (Math.abs(st.nightT - n) < 0.002) n = st.night = st.nightT;
      Object.keys(R).forEach(function (k) {
        var rm = R[k]; if (!rm.g.visible) return;
        if (rm.gone) {   // leaving: sink and hide
          var a = clamp((now - rm.gone) / 380, 0, 1);
          if (a >= 1) { rm.g.visible = false; return; }
          rm.g.position.y = -0.6 * a * a; rm.g.scale.setScalar(1 - 0.08 * a); return;
        }
        rm.g.position.y = 0; rm.g.scale.setScalar(1);
        rm.doors.forEach(function (d) { d.v += (d.t - d.v) * kd; }); rm.drawers.forEach(function (d) { d.v += (d.t - d.v) * kd; });
        if (rm.rip !== undefined && rm.rip < 2) rm.rip += dt * 1.25;
        var age = (now - rm.born) / 1000;
        rm.parts.forEach(function (o) {
          var m = o.m, p = o.home, x = p.x, y = p.y, z = p.z;
          var a = outCubic((age - o.delay) / 0.75);
          if (a < 1) { if (a <= 0) { m.visible = false; return; } m.visible = true; y += (1 - a) * 0.9; z += (1 - a) * 0.5; }
          else m.visible = true;
          if (o.mat === 'A' || o.mat === 'B' || o.mat === 'frame' || o.mat === 'glass') { if (rm.rip !== undefined && rm.rip < 1.6) z += Math.sin(Math.PI * clamp((rm.rip - ((p.x - rm.cx + rm.w / 2) / Math.max(rm.w, 1)) * 0.55) / 0.4, 0, 1)) * 0.045; }
          if (o.mov === 1) {
            var d = rm.doors[o.movId], an = d.v * 1.45 * d.sign;
            if (Math.abs(an) > 0.001) { q.setFromAxisAngle(AY, an); V.set(p.x - d.hx, 0, p.z - d.hz).applyQuaternion(q); m.position.set(x + (d.hx + V.x - p.x), y, z + (d.hz + V.z - p.z)); m.quaternion.copy(q); return; }
          } else if (o.mov === 2) { var dw = rm.drawers[o.movId]; x += dw.v * dw.slide * dw.nx; z += dw.v * dw.slide * dw.nz; }
          m.position.set(x, y, z); m.quaternion.copy(ID);
        });
        rm.lamps.forEach(function (L) { L.intensity = 3 * n; });
      });
      scene.background.copy(BG[0]).lerp(BG[1], n); scene.fog.color.copy(FOG[0]).lerp(FOG[1], n);
      hemi.intensity = LIT.hemi * (1 - 0.84 * n); key.intensity = LIT.key * (1 - 0.9 * n); fill.intensity = LIT.fill * (1 - 0.85 * n);
      Object.keys(M).forEach(function (k) { var m = M[k]; if (m._env0 !== undefined) m.envMapIntensity = m._env0 * (1 - 0.75 * n); });
      M.led.color.copy(lin('#4a443c')).lerp(lin('#ffd08c').multiplyScalar(2.2), n); M.glow.opacity = 0.55 * n;
      M.tv.emissive.setRGB(n * 0.9, n * 0.9, n * 0.9);
      if (cur) {   // frame the room for this screen: its width and height must both fit
        var asp = cam.aspect, vf = Math.tan(cam.fov * Math.PI / 360), side = asp > 1.25;
        var needW = (asp < 1 ? cur.w * 0.9 : cur.w + 0.9) / 2 / (vf * asp), needH = (cur.h + 0.5) / 2 / vf;   // a phone may lose the room's outer edges: drag to see them
        var dist = Math.max(needW, needH) * (side ? 1.06 : 1.0) + cur.front * 0.55 + 1.2;
        var yaw = st.yaw + (st.touched ? 0 : Math.sin((now - st.t0) / 2600) * 0.12);
        tgt.set(cur.cx - (side ? cur.w * 0.1 : 0), cur.h * 0.46, -0.25 + cur.front * 0.35);
        V.set(tgt.x + Math.sin(yaw) * Math.cos(st.pitch) * dist, tgt.y + Math.sin(st.pitch) * dist, tgt.z + Math.cos(yaw) * Math.cos(st.pitch) * dist);
        if (!camInit) { camT.copy(tgt); camP.copy(V); camInit = true; } else { camT.lerp(tgt, kc); camP.lerp(V, kc); }
        cam.position.copy(camP); cam.lookAt(camT);
        scene.fog.near = dist * 1.8; scene.fog.far = dist * 4.6;
      }
      r.render(scene, cam);
    }
    function size() { var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 42 : 32; cam.updateProjectionMatrix(); }
    // A STILL ROOM IS NOT REDRAWN 60 TIMES A SECOND (phones, batteries): every frame while anything moves (a door,
    // a drawer, the room assembling, the light changing, the camera gliding, a finger on it), else one in three.
    var tick = 0;
    function busy(now) {
      if (down || Math.abs(st.nightT - st.night) > 0.002) return true;
      var rm = cur; if (!rm) return false;
      if ((now - rm.born) / 1000 < rm.maxDelay + 1) return true;
      if (rm.rip !== undefined && rm.rip < 2) return true;
      for (var i = 0; i < rm.doors.length; i++) if (Math.abs(rm.doors[i].t - rm.doors[i].v) > 0.002) return true;
      for (var j = 0; j < rm.drawers.length; j++) if (Math.abs(rm.drawers[j].t - rm.drawers[j].v) > 0.002) return true;
      return st.touched && camP.distanceTo(V) > 0.004;   // the idle sway alone is drawn at a third of the frames
    }
    function loop(now) { requestAnimationFrame(loop); if (!st.vis || st.hold) return; tick++; if (busy(now) || tick % 3 === 0) frame(now); }

    // drag = turn, a tap on a door / drawer = open or close it
    var down = null, ray = new T.Raycaster(), ndc = new T.Vector2();
    canvas.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
    canvas.addEventListener('pointermove', function (e) {
      if (!down) return; var dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.lx = e.clientX; down.ly = e.clientY; down.moved += Math.abs(dx) + Math.abs(dy);
      if (down.moved > 6) { var lim = cur && cur.d.plan ? 1.3 : 1.05; st.touched = true; st.yaw = clamp(st.yaw - dx * 0.006, -lim, lim); st.pitch = clamp(st.pitch + dy * 0.004, 0.04, 0.6); }
    });
    function up(e) {
      if (!down) return; var tap = down.moved <= 6; down = null; if (!tap || !cur) return;
      var b = canvas.getBoundingClientRect(); ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ndc, cam);
      var hit = ray.intersectObjects(cur.d.plan ? cur.picks : cur.meshes, false)[0];
      if (!hit) { if (opts.onPick) opts.onPick(-1); return; }
      var o = hit.object.userData.o; st.touched = true;
      if (opts.onPick) opts.onPick(o.cab);
      // a door beside a drawer unit and those drawers are never open together: opening one closes the other
      if (o.mov === 1) { var dd = cur.doors[o.movId]; dd.t = dd.t ? 0 : 1; if (dd.t) dd.blk.forEach(function (k) { cur.drawers[k].t = 0; }); }
      else if (o.mov === 2) { var rr = cur.drawers[o.movId]; rr.t = rr.t ? 0 : 1; if (rr.t) cur.doors.forEach(function (x) { if (x.blk.indexOf(o.movId) >= 0) x.t = 0; }); }
    }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', function () { down = null; });
    function on(sel, fn) { Array.prototype.forEach.call(root.querySelectorAll(sel), function (b) { b.addEventListener('click', function () { fn(b); }); }); }
    on('[data-room]', function (b) { show(b.dataset.room); });
    on('#rNight', function () { setNight(st.nightT ? 0 : 1); }); on('#rOpen', function () { openAll(cur && cur.doors.concat(cur.drawers).some(function (d) { return d.t; }) ? 0 : 1); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      var was = st.vis; st.vis = es[0].isIntersecting; if (st.vis) { size(); if (!was && cur && !cur.seen) { cur.seen = true; cur.born = performance.now(); } }
    }, { rootMargin: '80px' }).observe(canvas); else st.vis = true;
    addEventListener('resize', size);

    // A PLANNED ROOM (the plan page): built from the visitor's answers, rebuilt on every change. Cabinets that were
    // already there stay put; only new ones drop in. The camera keeps its angle while the same room is edited.
    function dispose(rm) {
      scene.remove(rm.g);
      rm.g.traverse(function (o) { if (o.geometry && o.geometry !== UNIT) o.geometry.dispose(); });
    }
    function load(rd) {
      var old = R[rd.key], same = cur && cur.d.key === rd.key;
      if (old) {
        rd.keepSigs = {}; old.d.cabs.forEach(function (c) { if (c.sig) rd.keepSigs[c.sig] = 1; });
        dispose(old); delete R[rd.key];
      }
      RD[rd.key] = rd;
      if (same) {
        var keepView = { yaw: st.yaw, pitch: st.pitch, touched: st.touched };
        cur = null; show(rd.key); cur.born = performance.now(); cur.seen = true;
        st.yaw = keepView.yaw; st.pitch = keepView.pitch; st.touched = keepView.touched;
      } else { show(rd.key); if (cur) { cur.born = performance.now(); cur.seen = st.vis; } }
    }
    // the cabinet the visitor picked: a gold frame round all its parts
    var selBox = null;
    function select(ci) {
      if (selBox) { scene.remove(selBox); selBox.geometry.dispose(); selBox = null; }
      if (!cur || ci < 0) return;
      var bb = new T.Box3();
      cur.parts.forEach(function (o) { if (o.cab === ci && o.m.visible) { o.m.updateMatrixWorld(); bb.expandByObject(o.m); } });
      if (bb.isEmpty()) return;
      bb.expandByScalar(0.012);
      selBox = new T.Box3Helper(bb, new T.Color(0xc9a24a)); selBox.material.depthTest = false; selBox.renderOrder = 9; scene.add(selBox);
    }
    var api = {
      select: select,
      hold: function (v) { st.hold = !!v; },          // the lit room stands in front of it: nothing to draw
      show: show, load: load, setColour: setColour, night: setNight, openAll: openAll, state: st, finishName: FINISH_NAME, colours: COL,
      current: function () { if (!cur) return null; var cs = st.cols[cur.d.key]; return { room: cur.d.key, roomName: cur.d.name, A: cs[0], B: cs[1] }; },
      room: function () { return cur; },
      // test hook: where a part's centre is on the screen (CSS px), so a test can read its colour from a screenshot
      project: function (i) { var o = cur.parts[i], v = o.m.getWorldPosition(new T.Vector3()).project(cam), b = canvas.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; }
    };
    show(opts.room || 'kitchen', true); if (cur) cur.seen = false;
    size(); requestAnimationFrame(loop);
    return api;
  }
})();
