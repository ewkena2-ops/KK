/* Klever Kuche story3d.js -- the proforma's live 3D (KleverKuche/dialogs/shared), copied by tools/light_rooms.py. */

(function () {
  "use strict";
  var THREE = window.THREE, D = window.KK_STORY3D;
  function finish(out) {
    var pre = document.createElement("pre");
    pre.id = "kkstory";
    var tag = "KKSTO" + "RY";
    pre.textContent = tag + "[" + JSON.stringify(out || {}).replace(/</g, "\\u003c")
      .replace(/>/g, "\\u003e").replace(/&/g, "\\u0026") + "]" + tag;
    document.body.appendChild(pre);
    document.documentElement.setAttribute("data-story3d", "done");
  }
  if (!THREE) { if (D) { finish({ _err: "no three or no data" }); } return; }
  if (D && (!D.insts || !D.views)) { finish({ _err: "no three or no data" }); return; }
  var BACKDROP = 0xe9e6e0;
  var LP = { hemi: 0.22, key: 0.9, fill: 0.26, rim: 0.16, env: 0.55, gloss: 1.5, wall: 238,
             kf: 0.6, ks: 0.8, ku: 1.0, contact: 0.45, edge: 0.1, seam: 0.4,
             room: 1, tiles: 1,
             ao: 1, aoR: 380,
             bkAmb: 0.94, bkKey: 0.1, bkRim: 0.05,
             bk2Amb: 0.4, bk2Key: 0.95, bk2Fill: 0.26, bk2Floor: 0.9,
             glossR: 0.09, glossEnv: 1.15, woodBump: 3.5 };
  Object.keys((D && D.light) || {}).forEach(function (k) { LP[k] = D.light[k]; });
  var SURF = {
    gloss: [0.14, 0], matt: [0.74, 0], wood: [0.6, 0], stone: [0.4, 0], linen: [0.8, 0],
    carcass: [0.66, 0], back: [0.8, 0], drawer_box: [0.7, 0],
    leg: [0.45, 0.25], catch: [0.55, 0.1], gola: [0.34, 0.85], gola_profile: [0.4, 0.8],
    handle: [0.28, 0.9], rail: [0.22, 1.0], rack: [0.3, 0.9], bracket: [0.35, 0.9],
    hinge: [0.42, 0.35], appliance: [0.3, 0.55], mirror: [0.03, 1.0], track: [0.3, 0.9]
  };
  var REAL = 0, EXPO = 1, REVEAL = 0.8, APART = 0;
  function acesGrey(x) {
    x = x * EXPO / 0.6;
    var a = (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.4329510) + 0.238081);
    return Math.min(1, Math.max(0, a));
  }
  function untone(c) {
    if (!REAL) { return c; }
    var out = c.clone(), l = c.clone().convertSRGBToLinear();
    ["r", "g", "b"].forEach(function (k) {
      var lo = 0, hi = 6;
      for (var i = 0; i < 26; i++) { var mid = (lo + hi) / 2; if (acesGrey(mid) < l[k]) { lo = mid; } else { hi = mid; } }
      l[k] = (lo + hi) / 2;
    });
    return out.copy(l).convertLinearToSRGB();
  }
  var FRONT = { door: 1, drawer: 1 };
  var METAL_ROLE = { handle: 1, gola_profile: 1, rail: 1, rack: 1, bracket: 1, hinge: 1, leg: 1, catch: 1 };
  function lin(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }
  function studioEnvironment(rdr) {
    var pm = null, env = null, trash = [];
    try {
      pm = new THREE.PMREMGenerator(rdr);
      var s = new THREE.Scene();
      var room = new THREE.SphereGeometry(20, 32, 16);
      room.rotateX(Math.PI / 2);
      var pa = room.attributes.position, cols = [];
      for (var i = 0; i < pa.count; i++) {
        var t = pa.getZ(i) / 20, v = 0.20 + 0.12 * t;
        cols.push(v * 1.0, v * 0.985, v * 0.96);
      }
      room.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      var roomMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
      s.add(new THREE.Mesh(room, roomMat));
      trash.push(room, roomMat);
      var box = function (dir, w, h, k, tint) {
        var g = new THREE.PlaneGeometry(w, h), m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
        m.color.setRGB(k * tint[0], k * tint[1], k * tint[2]);
        var p = new THREE.Mesh(g, m);
        p.position.set(dir[0], dir[1], dir[2]).normalize().multiplyScalar(16);
        p.lookAt(0, 0, 0);
        s.add(p);
        trash.push(g, m);
      };
      box([0, 0, 1], 18, 18, 0.30, [1, 1, 1]);
      box([0.1, -1, 0.2], 12, 10, 1.1, [1, 0.98, 0.95]);
      box([-0.5, -1, 1.5], 11, 8, 2.2, [1, 0.96, 0.9]);
      box([0.85, -0.45, 0.25], 8, 10, 0.9, [0.9, 0.95, 1]);
      box([0.35, 1.0, 0.45], 16, 3, 1.0, [0.92, 0.96, 1]);
      env = pm.fromScene(s, 0.035).texture;
    } catch (e) { env = null; }
    trash.forEach(function (o) { try { o.dispose(); } catch (e2) { /* ignore */ } });
    if (pm) { try { pm.dispose(); } catch (e3) { /* ignore */ } }
    return env;
  }
  function roomTextures(size) {
    var rnd = (function (seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; })(7);
    var N = size || 1024, fc = document.createElement("canvas");
    fc.width = fc.height = N;
    var g = fc.getContext("2d"), pw = N / 8;
    for (var i = 0; i < 8; i++) {
      var y = -Math.floor(rnd() * N);
      while (y < N) {
        var len = Math.floor(N * (0.75 + rnd() * 0.9)), t = 0.955 + rnd() * 0.07;
        g.fillStyle = "rgb(" + Math.round(183 * t) + "," + Math.round(160 * t) + "," + Math.round(128 * t) + ")";
        g.fillRect(i * pw, y, pw, len);
        for (var k = 0; k < 26; k++) {
          g.fillStyle = "rgba(90,66,40," + (0.015 + rnd() * 0.03) + ")";
          g.fillRect(i * pw + rnd() * pw, y, 1 + rnd() * 1.5, len);
        }
        g.fillStyle = "rgba(60,44,28,0.28)";
        g.fillRect(i * pw, y, pw, 2);
        y += len;
      }
      g.fillStyle = "rgba(60,44,28,0.30)";
      g.fillRect(i * pw, 0, 2, N);
    }
    var floorMM = 1600;
    if (LP.tiles) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      var tn = 4, tp = N / tn;
      for (var ti = 0; ti < tn; ti++) {
        for (var tj = 0; tj < tn; tj++) {
          var tt = 0.975 + rnd() * 0.04;
          g.fillStyle = "rgb(" + Math.round(226 * tt) + "," + Math.round(222 * tt) + "," + Math.round(214 * tt) + ")";
          g.fillRect(ti * tp, tj * tp, tp, tp);
          for (var sp = 0; sp < 260; sp++) {
            g.fillStyle = "rgba(150,146,138," + (0.03 + rnd() * 0.05) + ")";
            g.fillRect(ti * tp + rnd() * tp, tj * tp + rnd() * tp, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
          }
        }
      }
      g.fillStyle = "rgba(176,172,164,1)";
      for (var tk = 0; tk <= tn; tk++) { g.fillRect(tk * tp - 1, 0, 2, N); g.fillRect(0, tk * tp - 1, N, 2); }
      floorMM = 2400;
    }
    var floor = new THREE.CanvasTexture(fc);
    floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
    floor.encoding = THREE.sRGBEncoding;
    var M = 256, wc = document.createElement("canvas");
    wc.width = wc.height = M;
    var wg = wc.getContext("2d"), im = wg.createImageData(M, M);
    for (var p = 0; p < M * M; p++) {
      var v = LP.wall + (rnd() - 0.5) * 7;
      im.data[p * 4] = v; im.data[p * 4 + 1] = v - 2; im.data[p * 4 + 2] = v - 6; im.data[p * 4 + 3] = 255;
    }
    wg.putImageData(im, 0, 0);
    var wall = new THREE.CanvasTexture(wc);
    wall.wrapS = wall.wrapT = THREE.RepeatWrapping;
    wall.encoding = THREE.sRGBEncoding;
    var sc = document.createElement("canvas");
    sc.width = 4; sc.height = 256;
    var sg = sc.getContext("2d"), grd = sg.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, "rgba(40,32,24,0.30)");
    grd.addColorStop(0.35, "rgba(40,32,24,0.10)");
    grd.addColorStop(1, "rgba(40,32,24,0)");
    sg.fillStyle = grd;
    sg.fillRect(0, 0, 4, 256);
    var shade = new THREE.CanvasTexture(sc);
    var cc = document.createElement("canvas");
    cc.width = cc.height = 128;
    var cg = cc.getContext("2d");
    cg.filter = "blur(10px)";
    cg.fillStyle = "rgba(30,22,14,1)";
    cg.fillRect(22, 22, 84, 84);
    var contact = new THREE.CanvasTexture(cc);
    return { floor: floor, floorMM: floorMM, wall: wall, shade: shade, contact: contact };
  }
  var TEX = {};          // tile id -> THREE.Texture (loaded once)
  var MAT = {};          // material key -> material
  function unpack(r) {
    return { x0: r[0], y0: r[1], z0: r[2], x1: r[3], y1: r[4], z1: r[5], c: r[6] || "#d9cfb8",
             r: r[7] || "carcass", g: r[8] || "", alu: r[9] || "", fw: r[10] || 0, t: r[11] || "",
             ga: r[12] || "", n: r[13] || "", f: r[14] || "",
             o: r[15] || "", mv: typeof r[16] === "number" ? r[16] : -1,
             cf: r[17] || "", fm: Array.isArray(r[18]) && r[18].length === 8 ? r[18] : null,
             s: typeof r[19] === "string" ? r[19] : "", at: Array.isArray(r[20]) ? r[20] : null };
  }
  var SHAPES = {}, SHAPE_T = {};
  function shapesOf(D) { SHAPES = (D && D.shapes) || {}; SHAPE_T = {}; }
  function shapeTris(id) {
    if (SHAPE_T[id] !== undefined) { return SHAPE_T[id]; }
    var out = null;
    try {
      var q = String(id.indexOf(";") > 0 ? id : (SHAPES[id] || "")).split(";");
      if (q.length === 3) {
        var step = parseFloat(q[0]), P = words(q[1]), X = words(q[2]);
        out = new Float32Array(X.length * 3);
        for (var i = 0; i < X.length; i++) { for (var k = 0; k < 3; k++) { out[i * 3 + k] = P[X[i] * 3 + k] * step; } }
        if (!out.length) { out = null; }
      }
    } catch (e) { out = null; }
    return (SHAPE_T[id] = out);
  }
  function words(s) {
    var b = atob(s), a = new Uint16Array(b.length >> 1);
    for (var i = 0; i < a.length; i++) { a[i] = b.charCodeAt(i * 2) | (b.charCodeAt(i * 2 + 1) << 8); }
    return a;
  }
  function shapeBox(b, rim) {
    var T = b.s && b.s !== "-" && b.at ? shapeTris(b.s) : null;
    if (!T) { return null; }
    var o = Object.create(b), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (var i = 0; i < T.length; i++) { var k = i % 3, v = T[i] + b.at[k]; if (v < lo[k]) { lo[k] = v; } if (v > hi[k]) { hi[k] = v; } }
    o.x0 = lo[0] + rim; o.y0 = lo[1]; o.z0 = lo[2] + rim; o.x1 = hi[0] - rim; o.y1 = hi[1]; o.z1 = hi[2] - rim;
    return o;
  }
  function shapeGeometry(b, rim) {
    var T = shapeTris(b.s);
    var n = T.length / 3, pos = new Float32Array(T.length), fn = new Float32Array(T.length), i, k, c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2];
    var lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
    for (i = 0; i < n; i++) {
      for (k = 0; k < 3; k++) {
        var v = T[i * 3 + k] + b.at[k];
        if (rim && k !== 1) { v = Math.min(hi[k], Math.max(lo[k], v)); }
        pos[i * 3 + k] = v - c[k];
      }
    }
    for (i = 0; i < n; i += 3) {
      var o = i * 3, ax = pos[o + 3] - pos[o], ay = pos[o + 4] - pos[o + 1], az = pos[o + 5] - pos[o + 2], bx = pos[o + 6] - pos[o], by = pos[o + 7] - pos[o + 1], bz = pos[o + 8] - pos[o + 2];
      var x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.sqrt(x * x + y * y + z * z) || 1;
      for (k = 0; k < 3; k++) { fn[o + k * 3] = x / l; fn[o + k * 3 + 1] = y / l; fn[o + k * 3 + 2] = z / l; }
    }
    var nor = fn;
    if (n > 60) {                                    // (a board with a cut has few faces and none of them round)
      var at = {}, key = function (j) { return Math.round(pos[j * 3] * 10) + "," + Math.round(pos[j * 3 + 1] * 10) + "," + Math.round(pos[j * 3 + 2] * 10); };
      for (i = 0; i < n; i++) { k = key(i); (at[k] || (at[k] = [])).push(i); }
      nor = new Float32Array(fn.length);
      Object.keys(at).forEach(function (q) {
        var L = at[q];
        L.forEach(function (j) {
          var sx = 0, sy = 0, sz = 0;
          L.forEach(function (m) {
            if (fn[j * 3] * fn[m * 3] + fn[j * 3 + 1] * fn[m * 3 + 1] + fn[j * 3 + 2] * fn[m * 3 + 2] > 0.766) { sx += fn[m * 3]; sy += fn[m * 3 + 1]; sz += fn[m * 3 + 2]; }
          });
          var l2 = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
          nor[j * 3] = sx / l2; nor[j * 3 + 1] = sy / l2; nor[j * 3 + 2] = sz / l2;
        });
      });
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    return g;
  }
  function addShape(bk, b, tile, rim, more, edges) {
    b = shapeBox(b, rim || 0);
    if (!b) { return false; }
    var g = shapeGeometry(b, rim);
    if (tile) { boardUV(g, b, tile); }
    var p = g.attributes.position, nn = g.attributes.normal, u = g.attributes.uv, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2, i;
    var board = !METAL_ROLE[b.r], h = [(b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2];
    if (edges && board) { var eg = new THREE.EdgesGeometry(g, 35), ep = eg.attributes.position; for (i = 0; i < ep.count; i++) { edges.push(ep.getX(i) + cx, ep.getY(i) + cy, ep.getZ(i) + cz); } eg.dispose(); }
    for (i = 0; i < p.count; i++) {
      bk.pos.push(p.getX(i) + cx, p.getY(i) + cy, p.getZ(i) + cz);
      bk.nor.push(nn.getX(i), nn.getY(i), nn.getZ(i));
      bk.uv.push(u.getX(i), u.getY(i));
      if (REAL) { if (board) { bk.kq.push(p.getX(i), p.getY(i), p.getZ(i)); bk.kh.push(h[0], h[1], h[2]); } else { bk.kq.push(0, 0, 0); bk.kh.push(0, 0, 0); } }
      bk.idx.push(bk.n + i);
    }
    bk.it.push(["g", bk.n, p.count, board ? (more && more.length ? more : [[[b.x0, b.y0, b.z0], [b.x1, b.y1, b.z1]]]) : []]);
    bk.n += p.count;
    g.dispose();
    return true;
  }
  function fills(bs, i) {
    var out = [], j = i;
    do { out.push([[bs[j].x0, bs[j].y0, bs[j].z0], [bs[j].x1, bs[j].y1, bs[j].z1]]); j++; } while (bs[j] && bs[j].s === "-");
    return out;
  }
  function surfaceOf(b) {
    if (METAL_ROLE[b.r]) { return SURF[b.r] || SURF.handle; }
    if (/Mirror/.test(b.n)) { return SURF.mirror; }
    if (b.f && SURF[b.f]) { return SURF[b.f]; }
    if (b.r === "appliance") { return SURF.appliance; }
    if (b.r === "back") { return SURF.back; }
    if (b.r === "drawer_box") { return SURF.drawer_box; }
    return SURF.carcass;
  }
  function matKey(b) {
    var tiled = b.t && TEX[b.t] && !b.g;
    return [tiled ? "" : b.c, b.r === "led" ? "led" : (METAL_ROLE[b.r] ? b.r : ""), b.g, tiled ? b.t : "", b.f,
            /Mirror/.test(b.n) ? 1 : 0, b.r === "appliance" ? 1 : 0].join("|");
  }
  function boardMaterial(b) {
    var key = matKey(b);
    if (MAT[key]) { return MAT[key]; }
    var s = surfaceOf(b);
    var o = { color: lin(b.c), roughness: s[0], metalness: s[1], envMapIntensity: LP.env,
              polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
    var tile = b.t && TEX[b.t];
    if (tile && !b.g) { o.map = tile; o.color = new THREE.Color(0xffffff); }
    if (b.f === "gloss") { o.envMapIntensity = LP.gloss; if (REAL && !b.g) { o.roughness = LP.glossR; } }
    if (REAL && tile && !b.g && b.f === "wood" && LP.woodBump > 0) { o.bumpMap = tile; o.bumpScale = LP.woodBump; }
    if (b.g) {
      var brown = b.g === "brown" || b.g === "bronze";
      o.color = lin(brown ? "#5c3e26" : "#cfe2e6");
      o.transparent = true;
      o.opacity = brown ? 0.6 : 0.3;
      o.roughness = 0.04; o.metalness = 0; o.envMapIntensity = 1.8;
      o.depthWrite = false;
    }
    if (/^(hinge|leg|catch|rail)$/.test(b.r)) { o.side = THREE.DoubleSide; }
    if (b.r === "led") {
      o.emissive = lin(b.c || "#ffc27a"); o.emissiveIntensity = 1.0; o.roughness = 1; o.metalness = 0;
    }
    var m = new THREE.MeshStandardMaterial(o);
    m.userData = { glass: !!b.g, glow: b.r === "led", gloss: b.f === "gloss" && !b.g, fin: b.g || METAL_ROLE[b.r] ? "" : b.f, slot: b.g ? "" : b.t || "" };
    return (MAT[key] = m);
  }
  function plainMaterial(key, hex, s) {
    return MAT[key] || (MAT[key] = new THREE.MeshStandardMaterial({ color: lin(hex), roughness: s[0], metalness: s[1] }));
  }
  function boardUV(geo, b, tile) {
    var pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    var mm = tile.mm || 600, mv = tile.mh || mm, gu = tile.g !== "y";
    var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2;
    var span = { x: b.x1 - b.x0, y: b.y1 - b.y0, z: b.z1 - b.z0 };
    var ga = b.ga;
    if (ga !== "x" && ga !== "y" && ga !== "z") {
      ga = span.x >= span.y && span.x >= span.z ? "x" : (span.y >= span.z ? "y" : "z");
    }
    for (var i = 0; i < pos.count; i++) {
      var p = { x: pos.getX(i) + cx, y: pos.getY(i) + cy, z: pos.getZ(i) + cz };
      var nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
      var a1, a2;                                    // the face's two axes
      if (nx > 0.5) { a1 = "y"; a2 = "z"; } else if (ny > 0.5) { a1 = "x"; a2 = "z"; } else { a1 = "x"; a2 = "y"; }
      var along = (ga === a1) ? a1 : (ga === a2 ? a2 : (span[a1] >= span[a2] ? a1 : a2));
      var across = along === a1 ? a2 : a1;
      if (gu) { uv.setXY(i, p[along] / mm, p[across] / mv); } else { uv.setXY(i, p[across] / mm, p[along] / mv); }
    }
  }
  function Bucket(mat) { this.mat = mat; this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.n = 0; this.kq = []; this.kh = []; this.it = []; }
  function aluBars(b) {
    var lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1], s = [0, 1, 2].map(function (i) { return hi[i] - lo[i]; });
    var t = s[0] < s[1] && s[0] < s[2] ? 0 : (s[2] < s[1] && s[2] < s[0] ? 2 : 1), up = t === 2 ? 1 : 2, ac = 3 - t - up;
    var fw = Math.min(Math.max(b.fw || 20, 8), s[ac] / 2, s[up] / 2);
    return [[ac, 0], [ac, 1], [up, 1], [up, 0]].map(function (q) {
      var z = s.slice(), c = [0, 1, 2].map(function (i) { return (lo[i] + hi[i]) / 2; });
      z[t] += 1; z[q[0]] = fw; c[q[0]] = q[1] ? hi[q[0]] - fw / 2 : lo[q[0]] + fw / 2;
      if (q[0] === up) { z[ac] = s[ac] - 2 * fw; }
      return z.concat(c);
    });
  }
  function addBox(bk, sx, sy, sz, cx, cy, cz, b, tile) {
    var geo = SUBDIV > 0 ? new THREE.BoxGeometry(sx, sy, sz, segs(sx), segs(sy), segs(sz)) : new THREE.BoxGeometry(sx, sy, sz);
    if (SUBDIV > 0 && GATHER > 0) { gatherGrid(geo, sx, sy, sz); }
    if (tile) { boardUV(geo, b, tile); }
    var p = geo.attributes.position, nn = geo.attributes.normal, u = geo.attributes.uv, ix = geo.index;
    for (var i = 0; i < p.count; i++) {
      bk.pos.push(p.getX(i) + cx, p.getY(i) + cy, p.getZ(i) + cz);
      bk.nor.push(nn.getX(i), nn.getY(i), nn.getZ(i));
      bk.uv.push(u.getX(i), u.getY(i));
      if (REAL) { bk.kq.push(p.getX(i), p.getY(i), p.getZ(i)); if (bk.mat.userData.run) { bk.kh.push(1e4, sy / 2, sz / 2); } else { bk.kh.push(sx / 2, sy / 2, sz / 2); } }
    }
    for (var j = 0; j < ix.count; j++) { bk.idx.push(ix.getX(j) + bk.n); }
    bk.it.push(["b", bk.n, p.count]);
    bk.n += p.count;
    geo.dispose();
  }
  function addEdges(arr, x0, y0, z0, x1, y1, z1) {
    var X = [x0, x1], Y = [y0, y1], Z = [z0, z1], a, b2;
    for (a = 0; a < 2; a++) { for (b2 = 0; b2 < 2; b2++) {
      arr.push(x0, Y[a], Z[b2], x1, Y[a], Z[b2]);
      arr.push(X[a], y0, Z[b2], X[a], y1, Z[b2]);
      arr.push(X[a], Y[b2], z0, X[a], Y[b2], z1);
    } }
  }
  function bucketGeo(bk) {
    var g = new THREE.BufferGeometry();
    g.userData = { it: bk.it };                       // its pieces, one by one (story_room.js)
    g.setAttribute("position", new THREE.Float32BufferAttribute(bk.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(bk.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(bk.uv, 2));
    if (REAL && bk.kq.length === bk.pos.length) {
      g.setAttribute("kq", new THREE.Float32BufferAttribute(bk.kq, 3));
      g.setAttribute("kh", new THREE.Float32BufferAttribute(bk.kh, 3));
    }
    g.setIndex(bk.n > 65535 ? new THREE.Uint32BufferAttribute(bk.idx, 1) : new THREE.Uint16BufferAttribute(bk.idx, 1));
    return g;
  }
  function bucketMesh(bk) {
    var m = new THREE.Mesh(bucketGeo(bk), bk.mat);
    var ud = bk.mat.userData || {};
    m.castShadow = !ud.glass && !ud.glow;
    m.receiveShadow = !ud.glass;
    if (ud.glass) { m.renderOrder = 2; }
    return m;
  }
  var KNOB_RINGS = [[6, 0, 0], [7, 20, 0], [27.6, 20, 0], [29.3, 20.4, 0], [30, 21.6, 0], [30, 23.4, 0],
                    [29.3, 24.6, 0], [27.8, 25, 0], [8.6, 26, 0], [8, 27.5, 0]];
  var OVAL_RINGS = [[5, 0], [0, 13.2], [0.5, 14], [2.5, 14], [2.5, 13]];
  function pointKind(b) {
    if (b.r !== "handle") { return ""; }
    if (b.n === "Fluted knob") { return "knob"; }
    if (b.n === "Oval pull") { return "oval"; }
    return "";
  }
  function pointFacing(b, bc) {
    var sx = b.x1 - b.x0, sy = b.y1 - b.y0;
    if (sx < sy - 0.5) { return (b.x0 + b.x1) / 2 >= bc[0] ? "x+" : "x-"; }
    return "y-";
  }
  function loftRings(rings) {
    var pos = [];
    function tri(a, b, c) { pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); }
    function cap(r, out) {
      var c = [0, 0, 0], n = r.length, i;
      r.forEach(function (p) { c[0] += p[0] / n; c[1] += p[1] / n; c[2] += p[2] / n; });
      for (i = 0; i < n; i++) {
        var j = (i + 1) % n;
        if (out) { tri(c, r[j], r[i]); } else { tri(c, r[i], r[j]); }
      }
    }
    cap(rings[0], false);
    for (var k = 0; k + 1 < rings.length; k++) {
      var A = rings[k], B = rings[k + 1], n = A.length;
      for (var i = 0; i < n; i++) {
        var j = (i + 1) % n;
        tri(A[i], B[j], A[j]);
        tri(A[i], B[i], B[j]);
      }
    }
    cap(rings[rings.length - 1], true);
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }
  function pointGeometry(b, kind, hf) {
    var w = b.x1 - b.x0, d = b.y1 - b.y0, h = b.z1 - b.z0;
    var side = hf.charAt(0) === "x";
    var across = side ? d : w, proud = side ? w : d;
    var rings = [], i, geo;
    if (kind === "oval") {
      var L = Math.max(across, h), W = Math.min(across, h), half = (L - W) / 2, sy = proud / 14;
      OVAL_RINGS.forEach(function (o) {
        var r = W / 2 - o[0], pts = [], a;
        for (i = 0; i <= 10; i++) { a = -Math.PI / 2 + Math.PI * i / 10; pts.push([half + r * Math.cos(a), o[1] * sy, r * Math.sin(a)]); }
        for (i = 0; i <= 10; i++) { a = Math.PI / 2 + Math.PI * i / 10; pts.push([-half + r * Math.cos(a), o[1] * sy, r * Math.sin(a)]); }
        rings.push(pts);
      });
      geo = loftRings(rings);
      if (h > across) { geo.rotateY(Math.PI / 2); }
    } else {
      var sk = across / 60, sh = proud / 27.5, n = 32;
      KNOB_RINGS.forEach(function (rg) {
        var pts = [];
        for (i = 0; i < n; i++) {
          var a = 2 * Math.PI * i / n, groove = i % 2 === 1;
          var r = rg[0] - (rg[2] === 1 && groove ? 0.8 : 0);
          var y = rg[1] - (rg[2] === 2 && groove ? (rg[0] > 20 ? 0.6 : 0.35) : 0);
          pts.push([r * sk * Math.cos(a), y * sh, r * sk * Math.sin(a)]);
        }
        rings.push(pts);
      });
      geo = loftRings(rings);
    }
    geo.translate(0, -proud / 2, 0);
    if (hf === "x+") { geo.rotateZ(-Math.PI / 2); }
    else if (hf === "x-") { geo.rotateZ(Math.PI / 2); }
    else { geo.rotateX(Math.PI); }
    return geo;
  }
  function addGeo(bk, geo, cx, cy, cz) {
    var p = geo.attributes.position, nn = geo.attributes.normal;
    for (var i = 0; i < p.count; i++) {
      bk.pos.push(p.getX(i) + cx, p.getY(i) + cy, p.getZ(i) + cz);
      bk.nor.push(nn.getX(i), nn.getY(i), nn.getZ(i));
      bk.uv.push(0, 0);
      if (REAL) { bk.kq.push(0, 0, 0); bk.kh.push(0, 0, 0); }      // a turned piece: no board edges
      bk.idx.push(bk.n + i);
    }
    bk.it.push(["g", bk.n, p.count]);
    bk.n += p.count;
    geo.dispose();
  }
  function bodyCentre(bs) {
    var lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    bs.forEach(function (b) {
      if (METAL_ROLE[b.r] || b.r === "led" || b.r === "own") { return; }
      lo = [Math.min(lo[0], b.x0), Math.min(lo[1], b.y0), Math.min(lo[2], b.z0)];
      hi = [Math.max(hi[0], b.x1), Math.max(hi[1], b.y1), Math.max(hi[2], b.z1)];
    });
    return isFinite(lo[0]) ? [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2] : [0, 0, 0];
  }
  function applianceLook(get, b) {
    var W = b.x1 - b.x0, H = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, fy = b.y0;
    var glassM = get("ag", "#17191c", [0.06, 0]), dark = get("ad", "#2b2d32", [0.35, 0.4]), bright = get("ab", "#e1e4e8", [0.25, 1.0]);
    function add(w, h, d, x, z, y, bk) { addBox(bk, w, d, h, cx + x, y, cz + z, null, null); }
    if (b.n === "Oven") {
      var strip = Math.min(85, H * 0.17);
      add(W - 40, strip - 16, 6, 0, H / 2 - strip / 2 - 6, fy - 3, dark);
      [-0.3, -0.18, 0.3].forEach(function (f) { add(34, 34, 16, W * f, H / 2 - strip / 2 - 6, fy - 10, bright); });
      var doorH = H - strip - 30;
      add(W - 60, doorH, 8, 0, -H / 2 + 15 + doorH / 2, fy - 4, glassM);
      add(W - 180, 20, 22, 0, -H / 2 + 15 + doorH - 40, fy - 30, bright);
    } else if (b.n === "Microwave") {
      add(W * 0.62, H - 70, 8, -W / 2 + 35 + W * 0.31, 0, fy - 4, glassM);
      add(W * 0.24, H - 70, 8, W / 2 - 35 - W * 0.12, 0, fy - 4, dark);
      [0.26, 0.1, -0.06, -0.22].forEach(function (f) { add(W * 0.13, 26, 14, W / 2 - 35 - W * 0.12, H * f, fy - 10, bright); });
    }
  }
  var USED = {};
  function scanUse(n) { USED[n] = 1; }
  function scanTex(n) { var t = TEX["@" + n]; if (t) { USED[n] = 1; } return t || null; }
  function stoneMaterial(warm) {
    var shot = scanTex(warm ? "stonew" : "stone"), key = (warm ? "#stone-w" : "#stone") + (shot ? "-s" : "");
    if (MAT[key]) { return MAT[key]; }
    if (shot) {
      MAT[key] = new THREE.MeshStandardMaterial({ map: shot, roughness: 0.16, metalness: 0, envMapIntensity: LP.gloss });
      MAT[key].userData = { run: 2, mm: [2100, 2100] };
      return MAT[key];
    }
    var W = 1152, H = 432, cv = document.createElement("canvas"), sd = warm ? 4242 : 977;
    cv.width = W; cv.height = H;
    var g = cv.getContext("2d"), im = g.createImageData(W, H), d = im.data, LAT = new Float32Array(4096);
    for (var q = 0; q < 4096; q++) { sd = (sd * 16807) % 2147483647; LAT[q] = (sd - 1) / 2147483646; }
    var noise = function (x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      var a = LAT[(xi & 63) + ((yi & 63) << 6)], b = LAT[((xi + 1) & 63) + ((yi & 63) << 6)], c = LAT[(xi & 63) + (((yi + 1) & 63) << 6)], e = LAT[((xi + 1) & 63) + (((yi + 1) & 63) << 6)];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy;
    };
    var fbm = function (x, y, n) { var s = 0, k = 0.5; for (var o = 0; o < n; o++) { s += k * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; k *= 0.5; } return s; };
    var base = warm ? [236, 228, 214] : [237, 236, 233], grey = warm ? [176, 152, 122] : [134, 136, 141], gold = warm ? [190, 158, 116] : [184, 164, 134];
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var u = (x * 0.82 + y * 0.57) / 150, v = (-x * 0.57 + y * 0.82) / 78;
        var wx = fbm(u * 0.8 + 3.1, v * 0.8, 3), wy = fbm(u * 0.8 + 40.7, v * 0.8 + 12.5, 3);
        var f = fbm(u * 0.55 + wx * 1.9, v * 0.75 + wy * 1.9, 4), f2 = fbm(u * 1.7 + wy * 2.4 + 21, v * 1.5 + wx * 2.4 + 5, 2);
        var a = Math.abs(f - 0.47), a2 = Math.abs(f2 - 0.44), cloud = Math.max(0, 1 - a / 0.075), line = Math.max(0, 1 - a / 0.0085), thin = Math.max(0, 1 - a2 / 0.006);
        var on = 0.35 + 0.65 * noise(u * 0.9 + 9, v * 0.9 + 30), k1 = cloud * cloud * 0.34 * on + line * 0.42 * on, k2 = thin * 0.26 * on;
        var sh = (fbm(u * 2.2, v * 2.2, 2) - 0.38) * 13, o = (y * W + x) * 4, gm = Math.min(1, wx * 1.15);
        for (var c = 0; c < 3; c++) {
          var vc = grey[c] + (gold[c] - grey[c]) * gm * 0.75;
          d[o + c] = Math.max(0, Math.min(255, (base[c] + sh) * (1 - k1 - k2) + vc * (k1 + k2)));
        }
        d[o + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    var t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;            // the next slab is book-matched to this one
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    var m = MAT[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.13, metalness: 0, envMapIntensity: LP.gloss });
    m.userData = { run: 2, mm: [STONE_MM, STONE_H] };
    return m;
  }
  var STONE_MM = 3300, STONE_H = STONE_MM * 432 / 1152;
  function layStone(bk, M, t, mm) {
    var v = new THREE.Vector3(), n = new THREE.Vector3(), it = bk.it[bk.it.length - 1];
    for (var i = it[1]; i < it[1] + it[2]; i++) {
      v.set(bk.pos[i * 3], bk.pos[i * 3 + 1], bk.pos[i * 3 + 2]).applyMatrix4(M);
      n.set(bk.nor[i * 3], bk.nor[i * 3 + 1], bk.nor[i * 3 + 2]).transformDirection(M);
      var flat = Math.abs(n.z) > 0.5, s = v.x * t[0] + v.y * t[1], back = v.x * -t[1] + v.y * t[0];
      if (!flat && Math.abs(n.x * t[0] + n.y * t[1]) > 0.5) { s = back; }
      bk.uv[i * 2] = s / mm[0]; bk.uv[i * 2 + 1] = flat ? back / mm[1] + 0.31 : (v.z - 640) / mm[1];
    }
  }
  function glowMaterial(key, hex, k) {
    if (MAT["#" + key]) { return MAT["#" + key]; }
    var m = new THREE.MeshStandardMaterial({ color: lin("#fff6ea"), emissive: lin(hex), emissiveIntensity: k,
      roughness: 0.9, metalness: 0, side: THREE.BackSide });
    m.userData = { glow: true };
    return (MAT["#" + key] = m);
  }
  function cornerTopArms(ctops, lo, hi) {
    var DOOR = 18, SNAP = 40;
    var arms = ctops.map(function (q) {
      return [q[0] - lo[0] < SNAP ? lo[0] : Math.max(lo[0], q[0] - DOOR),
              q[1] - lo[1] < SNAP ? lo[1] : Math.max(lo[1], q[1] - DOOR),
              hi[0] - q[2] < SNAP ? hi[0] : Math.min(hi[0], q[2] + DOOR),
              hi[1] - q[3] < SNAP ? hi[1] : Math.min(hi[1], q[3] + DOOR)];
    });
    arms.sort(function (a, b) { return (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]); });
    var first = arms[0];
    return arms.map(function (q, n) {
      var r = q.slice();
      if (n > 0) {
        var ox = Math.min(r[2], first[2]) - Math.max(r[0], first[0]);
        var oy = Math.min(r[3], first[3]) - Math.max(r[1], first[1]);
        if (ox > 0 && oy > 0) {
          if (oy <= ox) { if (r[1] < first[1]) { r[3] = first[1]; } else { r[1] = first[3]; } }
          else if (r[0] < first[0]) { r[2] = first[0]; } else { r[0] = first[2]; }
        }
      }
      return r;
    });
  }
  function stoodOn(c, cabs) {
    var on = 0;
    cabs.forEach(function (u) {
      if (!u || u === c || Math.abs(u.wl[2] - c.wh[2]) > 20) { return; }
      var ix = Math.min(u.wh[0], c.wh[0]) - Math.max(u.wl[0], c.wl[0]), iy = Math.min(u.wh[1], c.wh[1]) - Math.max(u.wl[1], c.wl[1]);
      if (ix > 0 && iy > 0) { on += ix * iy; }
    });
    return on > 0.85 * (c.wh[0] - c.wl[0]) * (c.wh[1] - c.wl[1]);
  }
  function runsOn(kinds) {
    var out = [0, 0];
    (kinds || []).forEach(function (k) { var m = /^t([lr])(\d+)$/.exec(String(k)); if (m) { out[m[1] === "l" ? 0 : 1] = Number(m[2]); } });
    return out;
  }
  function rowsOf(D, i) {
    var it = D.insts[i];
    if (!it) { return []; }
    return it.p || (D.insts[it.s] && D.insts[it.s].p) || [];
  }
  function roomExtras(D) {
    var out = [];
    if (!D || !D.insts || !LP.room) { return out; }
    var cabs = [], tops = [], topOf = {}, v = new THREE.Vector3();
    D.insts.forEach(function (it, i) {
      var rows = rowsOf(D, i);
      var M = new THREE.Matrix4().fromArray(it.m);
      var lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], hasTop = false, housing = {};
      var kinds = Array.isArray(it.k) ? it.k : [], sig = kinds.indexOf("sink") >= 0 || kinds.indexOf("hob") >= 0;
      var ctops = [];
      rows.forEach(function (r) {
        var b = unpack(r);
        if (b.x1 - b.x0 < 0.5 || b.y1 - b.y0 < 0.5 || b.z1 - b.z0 < 0.5) { return; }
        if (/^Corner Top\b/.test(b.n)) { ctops.push([b.x0, b.y0, b.x1, b.y1]); }
        if (b.r === "worktop") {
          hasTop = true;
          sig = true;
          if (!topOf[i]) { topOf[i] = b; }
          var a = new THREE.Vector3(b.x0, b.y0, b.z0).applyMatrix4(M), z = new THREE.Vector3(b.x1, b.y1, b.z1).applyMatrix4(M);
          tops.push([Math.min(a.x, z.x), Math.min(a.y, z.y), Math.min(a.z, z.z), Math.max(a.x, z.x), Math.max(a.y, z.y), Math.max(a.z, z.z)]);
        }
        if (b.r === "appliance" || /^(Sink|Hob)\b/.test(b.n)) { sig = true; }
        if (b.n === "Housing End Left" || b.n === "Housing End Right" || b.n === "Housing Front Rail") { housing[b.n] = b; }
        if (METAL_ROLE[b.r] || b.r === "led" || b.r === "own") { return; }
        lo = [Math.min(lo[0], b.x0), Math.min(lo[1], b.y0), Math.min(lo[2], b.z0)];
        hi = [Math.max(hi[0], b.x1), Math.max(hi[1], b.y1), Math.max(hi[2], b.z1)];
      });
      if (housing["Housing End Left"] && housing["Housing End Right"]) { sig = true; }
      if (!isFinite(lo[0])) { cabs[i] = null; return; }
      var wl = [Infinity, Infinity, Infinity], wh = [-Infinity, -Infinity, -Infinity];
      [lo[0], hi[0]].forEach(function (x) { [lo[1], hi[1]].forEach(function (y) { [lo[2], hi[2]].forEach(function (z) {
        v.set(x, y, z).applyMatrix4(M);
        wl = [Math.min(wl[0], v.x), Math.min(wl[1], v.y), Math.min(wl[2], v.z)];
        wh = [Math.max(wh[0], v.x), Math.max(wh[1], v.y), Math.max(wh[2], v.z)];
      }); }); });
      var e = M.elements, fx = -e[4], fy = -e[5], fl = Math.sqrt(fx * fx + fy * fy) || 1;
      var low = wl[2] < 220 && wh[2] > 600 && wh[2] < 1000;
      cabs[i] = { i: i, M: M, inv: new THREE.Matrix4().copy(M).invert(), lo: lo, hi: hi, wl: wl, wh: wh, ctops: ctops,
                  front: [fx / fl, fy / fl], w: hi[0] - lo[0], hasTop: hasTop, kinds: kinds, housing: housing,
                  low: low, base: low && hi[1] - lo[1] > 400,
                  upper: wl[2] > 1100 && wh[2] - wl[2] < 1300, zoff: e[14], sig: sig };
    });
    var room = cabs.map(function (c, i) { return i; });
    var find = function (i) { while (room[i] !== i) { room[i] = room[room[i]]; i = room[i]; } return i; };
    cabs.forEach(function (a, i) {
      if (!a) { return; }
      for (var j = i + 1; j < cabs.length; j++) {
        var b = cabs[j];
        if (!b) { continue; }
        var gap = Math.max(a.wl[0] - b.wh[0], b.wl[0] - a.wh[0], a.wl[1] - b.wh[1], b.wl[1] - a.wh[1]);
        if (gap < 600) { room[find(i)] = find(j); }
      }
    });
    var kroom = {};
    var linesK = Array.isArray(D.line_show) ? D.line_show : (D.lines && D.lines.length ? D.lines : null), seenK = {};
    if (!linesK) {
      linesK = [];
      (D.views || []).forEach(function (v) { var lm = /^line(\d+)$/.exec(String(v.id || "")); if (lm) { linesK[+lm[1]] = v.show || []; } });
    }
    try {
      if (linesK.length) {
        recognize({ insts: D.insts, lines: linesK.map(function (l) { return l || []; }), names: [] }).forEach(function (r, li) {
          if (r && r.kind === "kitchen") { (linesK[li] || []).forEach(function (j) { seenK[j] = 1; }); }
        });
      }
    } catch (x) { seenK = {}; }
    cabs.forEach(function (c, i) { if (c && (c.sig || seenK[i])) { kroom[find(i)] = true; } });
    var anyKitchen = false;
    cabs.forEach(function (c, i) { if (c) { c.room = find(i); c.kitchen = !!kroom[c.room]; anyKitchen = anyKitchen || c.kitchen; } });
    if (!anyKitchen) { return out; }
    var bucketsOf = function (i) {
      return out[i] || (out[i] = { buckets: {}, edges: [] });
    };
    var put = function (i, mat, fn) {
      var x = bucketsOf(i), k = mat.uuid;
      var bk = x.buckets[k] || (x.buckets[k] = new Bucket(mat));
      fn(bk);
    };
    var box = function (i, mat, x0, y0, z0, x1, y1, z1, look, tile, edge) {
      if (x1 - x0 < 0.5 || y1 - y0 < 0.5 || z1 - z0 < 0.5) { return; }
      put(i, mat, function (bk) {
        var b = look && mat.userData.run === undefined ? Object.assign({}, look, { x0: x0, y0: y0, z0: z0, x1: x1, y1: y1, z1: z1 }) : null;
        addBox(bk, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, b, b ? tile || null : null);
        if (mat.userData.run) { var cf = cabs[i].front; layStone(bk, cabs[i].M, [-cf[1], cf[0]], mat.userData.mm); }
      });
      if (edge) { addEdges(bucketsOf(i).edges, x0, y0, z0, x1, y1, z1); }
    };
    var shape = function (i, mat, geo) {
      var g = geo.index ? geo.toNonIndexed() : geo;
      if (g !== geo) { geo.dispose(); }
      put(i, mat, function (bk) { addGeo(bk, g, 0, 0, 0); });
    };
    var steel = plainMaterial("x-steel", "#c9ccd0", [0.32, 0.55]);
    var chrome = plainMaterial("x-chrome", "#eceded", [0.08, 1.0]);
    var hobGlass = plainMaterial("x-hobglass", "#0b0b0c", [0.06, 0.1]);
    var iron = plainMaterial("x-iron", "#2a2a2b", [0.55, 0.5]);
    var tint = [0, 0, 0, 0], warmK = false;
    D.insts.forEach(function (it, i) {
      if (!cabs[i] || !cabs[i].kitchen) { return; }
      rowsOf(D, i).forEach(function (r) {
        var b = unpack(r);
        if (!FRONT[b.r] || b.g) { return; }
        var c = new THREE.Color(b.c), a = (b.x1 - b.x0) * (b.z1 - b.z0);
        tint[0] += c.r * a; tint[1] += c.g * a; tint[2] += c.b * a; tint[3] += a;
      });
    });
    if (tint[3] > 0) { warmK = (tint[0] - tint[2]) / tint[3] > 0.09; }
    var stone = stoneMaterial(warmK);
    var roomTop = {}, topMat, topTile, look;
    cabs.forEach(function (c, i) { if (c && topOf[i] && !roomTop[c.room]) { roomTop[c.room] = Object.assign({}, topOf[i]); } });
    var wearTop = function (c) {
      look = roomTop[c.room] || null;
      topMat = look ? boardMaterial(look) : stone;
      topTile = look && topMat.map ? (D.tiles || {})[look.t] : null;
    };
    cabs.forEach(function (c) {
      if (!c || !c.kitchen) { return; }
      wearTop(c);
      var i = c.i, lo = c.lo, hi = c.hi;
      var sink = c.kinds.indexOf("sink") >= 0, hob = c.kinds.indexOf("hob") >= 0;
      if (hob && D._cook && D._cook.length) { hob = false; }
      var under = null;
      if (c.base || c.low) {
        tops.forEach(function (t) {
          var ix = Math.min(t[3], c.wh[0]) - Math.max(t[0], c.wl[0]), iy = Math.min(t[4], c.wh[1]) - Math.max(t[1], c.wl[1]);
          if (ix > 0 && iy > 0 && ix * iy > 0.3 * (c.wh[0] - c.wl[0]) * (c.wh[1] - c.wl[1]) && Math.abs(t[2] - c.wh[2]) < 80) { under = t; }
        });
      }
      var top = null;                         // the top's upper face, cabinet mm
      if (under) {
        top = under[5] - c.zoff;
      } else if (c.base && !c.hasTop && !stoodOn(c, cabs)) {
        var T = 38, z0 = hi[2], z1 = hi[2] + T;
        if (sink) {
          var sw = Math.min(780, hi[0] - lo[0] - 160), sd = 440, scx = (lo[0] + hi[0]) / 2, scy = (lo[1] + hi[1]) / 2 - 20;
          var h0 = scx - sw / 2, h1 = scx + sw / 2, g0 = scy - sd / 2, g1 = scy + sd / 2;
          box(i, topMat, lo[0], lo[1], z0, h0, hi[1], z1, look, topTile, false);
          box(i, topMat, h1, lo[1], z0, hi[0], hi[1], z1, look, topTile, false);
          box(i, topMat, h0, lo[1], z0, h1, g0, z1, look, topTile, false);
          box(i, topMat, h0, g1, z0, h1, hi[1], z1, look, topTile, false);
          addEdges(bucketsOf(i).edges, lo[0], lo[1], z0, hi[0], hi[1], z1);
          var dp = 190, th = 1.5;
          box(i, steel, h0, g0, z1 - dp, h1, g1, z1 - dp + th);
          box(i, steel, h0, g0, z1 - dp, h0 + th, g1, z1);
          box(i, steel, h1 - th, g0, z1 - dp, h1, g1, z1);
          box(i, steel, h0, g0, z1 - dp, h1, g0 + th, z1);
          box(i, steel, h0, g1 - th, z1 - dp, h1, g1, z1);
          var dr = new THREE.CylinderGeometry(36, 36, 3, 24);
          dr.rotateX(Math.PI / 2);
          dr.translate(scx, scy + 60, z1 - dp + 3);
          shape(i, chrome, dr);
          top = z1;
          sink = { cx: scx, back: g1 };
        } else if (c.ctops.length > 1) {
          cornerTopArms(c.ctops, lo, hi).forEach(function (r) {
            box(i, topMat, r[0], r[1], z0, r[2], r[3], z1, look, topTile, true);
          });
          top = z1;
        } else {
          box(i, topMat, lo[0], lo[1], z0, hi[0], hi[1], z1, look, topTile, true);
          top = z1;
        }
        var on = runsOn(c.kinds);
        if (on[0]) { box(i, topMat, lo[0] - on[0], lo[1], z0, lo[0], hi[1], z1, look, topTile, true); }
        if (on[1]) { box(i, topMat, hi[0], lo[1], z0, hi[0] + on[1], hi[1], z1, look, topTile, true); }
      }
      if (top === null) { return; }
      c.top = top + c.zoff;
      (D._tops || (D._tops = {}))[c.i] = top;
      if (sink === true) {
        var dw = Math.min(780, hi[0] - lo[0] - 160), dd = 470, dcx = (lo[0] + hi[0]) / 2, dcy = (lo[1] + hi[1]) / 2 - 20;
        box(i, steel, dcx - dw / 2, dcy - dd / 2, top, dcx + dw / 2, dcy + dd / 2, top + 2);
        box(i, plainMaterial("x-bowl", "#8d9095", [0.4, 0.9]), dcx - dw / 2 + 22, dcy - dd / 2 + 22, top + 2,
            dcx + dw / 2 - 22, dcy + dd / 2 - 22, top + 2.6);
        sink = { cx: dcx, back: dcy + dd / 2 };
      }
      if (sink && sink.cx !== undefined) {
        var bx = sink.cx, by = sink.back + 55;
        var curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx, by, top), new THREE.Vector3(bx, by, top + 260), new THREE.Vector3(bx, by - 30, top + 345),
          new THREE.Vector3(bx, by - 120, top + 360), new THREE.Vector3(bx, by - 205, top + 320),
          new THREE.Vector3(bx, by - 215, top + 270)]);
        shape(i, chrome, new THREE.TubeGeometry(curve, 32, 13, 12, false));
        var foot = new THREE.CylinderGeometry(26, 28, 40, 20);
        foot.rotateX(Math.PI / 2);
        foot.translate(bx, by, top + 20);
        shape(i, chrome, foot);
        var lever = new THREE.CylinderGeometry(6, 6, 90, 10);
        lever.rotateZ(Math.PI / 2);
        lever.translate(bx + 55, by, top + 150);
        shape(i, chrome, lever);
      }
      if (hob) {
        var hw = 590, hd = 510, hx = (lo[0] + hi[0]) / 2, hy = (lo[1] + hi[1]) / 2 - 10;
        box(i, hobGlass, hx - hw / 2, hy - hd / 2, top, hx + hw / 2, hy + hd / 2, top + 6);
        [[-145, -120, 50], [145, -120, 38], [-145, 120, 38], [145, 120, 60]].forEach(function (q) {
          var bn = new THREE.CylinderGeometry(q[2], q[2] + 6, 14, 24);
          bn.rotateX(Math.PI / 2);
          bn.translate(hx + q[0], hy + q[1], top + 13);
          shape(i, iron, bn);
        });
        [-1, 1].forEach(function (sg) {
          var gx = hx + sg * 145, gz = top + 22;
          box(i, iron, gx - 135, hy - 240, gz, gx + 135, hy - 231, gz + 9);
          box(i, iron, gx - 135, hy + 231, gz, gx + 135, hy + 240, gz + 9);
          box(i, iron, gx - 135, hy - 4.5, gz, gx + 135, hy + 4.5, gz + 9);
          box(i, iron, gx - 135, hy - 240, gz, gx - 126, hy + 240, gz + 9);
          box(i, iron, gx + 126, hy - 240, gz, gx + 135, hy + 240, gz + 9);
          box(i, iron, gx - 4.5, hy - 240, gz, gx + 4.5, hy + 240, gz + 9);
        });
        for (var kn = 0; kn < 4; kn++) {
          var knob = new THREE.CylinderGeometry(17, 17, 18, 18);
          knob.rotateX(Math.PI / 2);
          knob.translate(hx - 90 + kn * 60, hy - hd / 2 + 30, top + 15);
          shape(i, steel, knob);
        }
      }
    });
    var exBoxes = (D.extras || []).map(function (ex) {
      var b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      (ex && ex.t || []).forEach(function (g) {
        var a = g[1] || [];
        for (var k = 0; k + 2 < a.length; k += 3) { for (var q = 0; q < 3; q++) { b[q] = Math.min(b[q], a[k + q]); b[q + 3] = Math.max(b[q + 3], a[k + q]); } }
      });
      return b;
    });
    cabs.forEach(function (c) {
      if (!c || !c.kitchen) { return; }
      var L = c.housing["Housing End Left"], R = c.housing["Housing End Right"], rail = c.housing["Housing Front Rail"];
      if (!L || !R) { return; }
      if (exBoxes.some(function (b) {
        return b[0] < c.wh[0] - 60 && b[3] > c.wl[0] + 60 && b[1] < c.wh[1] - 60 && b[4] > c.wl[1] + 60 && b[2] < c.wh[2] - 60 && b[5] > c.wl[2] + 60;
      })) { return; }
      var x0 = L.x1 + 4, x1 = R.x0 - 4, z0 = 25, z1 = (rail ? rail.z0 : 1800) - 25, y0 = Math.min(L.y0, R.y0) - 12, y1 = y0 + 642;
      if (x1 - x0 < 300 || z1 - z0 < 600) { return; }
      var body = plainMaterial("x-fridge", "#d6d9dc", [0.34, 0.35]), hm = plainMaterial("x-fridgeh", "#9da1a6", [0.25, 1.0]);
      var split = z0 + (z1 - z0) * 0.36;
      box(c.i, body, x0, y0 + 40, z0, x1, y1, z1, null, null, true);
      box(c.i, body, x0, y0, z0, x1, y0 + 38, split - 3, null, null, true);
      box(c.i, body, x0, y0, split + 3, x1, y0 + 38, z1, null, null, true);
      box(c.i, hm, x1 - 56, y0 - 30, split + 40, x1 - 34, y0, split + 420);
      box(c.i, hm, x1 - 56, y0 - 30, split - 300, x1 - 34, y0, split - 40);
    });
    cabs.forEach(function (c) {
      if (!c || !c.kitchen || c.top === undefined) { return; }
      var f = c.front, t = [-f[1], f[0]];
      var corners = [[c.wl[0], c.wl[1]], [c.wh[0], c.wl[1]], [c.wl[0], c.wh[1]], [c.wh[0], c.wh[1]]];
      var back = Math.min.apply(null, corners.map(function (p) { return p[0] * f[0] + p[1] * f[1]; }));
      var span = corners.map(function (p) { return p[0] * t[0] + p[1] * t[1]; });
      var s0 = Math.min.apply(null, span), s1 = Math.max.apply(null, span), zTop = null;
      cabs.forEach(function (u) {
        if (!u || !u.upper || u.room !== c.room || u.front[0] * f[0] + u.front[1] * f[1] < 0.95) { return; }
        var uc = [[u.wl[0], u.wl[1]], [u.wh[0], u.wl[1]], [u.wl[0], u.wh[1]], [u.wh[0], u.wh[1]]];
        var ub = Math.min.apply(null, uc.map(function (p) { return p[0] * f[0] + p[1] * f[1]; }));
        if (Math.abs(ub - back) > 150) { return; }
        var us = uc.map(function (p) { return p[0] * t[0] + p[1] * t[1]; });
        if (Math.min(s1, Math.max.apply(null, us)) - Math.max(s0, Math.min.apply(null, us)) < 50) { return; }
        zTop = zTop === null ? u.wl[2] : Math.min(zTop, u.wl[2]);
      });
      var thick = 6, gaps = [];
      if (D._rl && D._rl.cab[c.i]) {
        var rc = D._rl.cab[c.i], rr = D._rl.rooms[D._rl.of[c.i]];
        var wallAt = rr && (Math.abs(rc.fl[1]) > 0.95 ? (rc.fl[1] > 0 ? rc.lo[1] - rr.v0 : rr.on[3] > 1 ? rr.v1 - rc.hi[1] : 1e9) : (rc.fl[0] > 0.95 ? rc.lo[0] - rr.u0 : (rc.fl[0] < -0.95 ? rr.u1 - rc.hi[0] : 1e9)));
        if (wallAt < 90) { thick = Math.max(6, wallAt - 1); }
        if (wallAt < 90 && rr.own) {
          var sd = Math.abs(rc.fl[1]) > 0.95 ? (rc.fl[1] > 0 ? 2 : 3) : (rc.fl[0] > 0 ? 0 : 1), at4 = [rr.u0, rr.u1, rr.v0, rr.v1][sd];
          rr.win.concat(rr.doors.map(function (q) { return { side: q.side, a0: q.a0 - 55, a1: q.a1 + 55, b0: 0, b1: q.h + 55 }; })).forEach(function (q) {
            if (q.side !== sd) { return; }
            var xs = [q.a0, q.a1].map(function (a) { var u = sd < 2 ? at4 : a, v = sd < 2 ? a : at4; return new THREE.Vector3(rr.U[0] * u + rr.F[0] * v, rr.U[1] * u + rr.F[1] * v, 0).applyMatrix4(c.inv).x; });
            gaps.push([Math.round(Math.min(xs[0], xs[1])), q.b0 - c.zoff, Math.round(Math.max(xs[0], xs[1])), q.b1 - c.zoff]);
          });
          gaps.sort(function (a, b) { return a[0] - b[0]; });
        }
        if (zTop === null && wallAt < 90 && c.base) {
          cabs.forEach(function (u) { if (u && u.upper && u.room === c.room && u.wl[2] - c.top > 300 && u.wl[2] - c.top < 900) { zTop = zTop === null ? u.wl[2] : Math.min(zTop, u.wl[2]); } });
          if (zTop === null) { zTop = c.top + 100; }
        }
      }
      if (zTop === null || zTop - c.top < 90) { return; }
      var ex = [0, 0], mid = new THREE.Vector3();
      [-1, 1].forEach(function (sg, si) {
        mid.set(sg < 0 ? c.lo[0] - 40 : c.hi[0] + 40, (c.lo[1] + c.hi[1]) / 2, c.top - c.zoff - 60).applyMatrix4(c.M);
        cabs.forEach(function (b) {
          if (!b || b === c || b.top === undefined || b.room !== c.room || Math.abs(b.front[0] * f[0] + b.front[1] * f[1]) > 0.2) { return; }
          if (mid.x < b.wl[0] || mid.x > b.wh[0] || mid.y < b.wl[1] || mid.y > b.wh[1]) { return; }
          var far = new THREE.Vector3(b.front[0] > 0.5 ? b.wl[0] : (b.front[0] < -0.5 ? b.wh[0] : mid.x), b.front[1] > 0.5 ? b.wl[1] : (b.front[1] < -0.5 ? b.wh[1] : mid.y), mid.z);
          var d = far.distanceTo(mid) + 40;
          if (d < 1000) { ex[si] = Math.max(ex[si], d); }
        });
      });
      var on = runsOn(c.kinds);
      var sx = c.lo[0] - Math.max(ex[0], on[0]), sx1 = c.hi[0] + Math.max(ex[1], on[1]), sz = c.top - c.zoff, sz1 = zTop - c.zoff;
      gaps.forEach(function (q) {
        var a = Math.max(q[0], sx), b = Math.min(q[2], sx1);
        if (b - a < 1 || q[1] > sz1 - 1 || q[3] < sz + 1) { return; }
        if (a - sx > 1) { box(c.i, stone, sx, c.hi[1], sz, a, c.hi[1] + thick, sz1); }
        if (q[1] - sz > 1) { box(c.i, stone, a, c.hi[1], sz, b, c.hi[1] + thick, q[1]); }
        if (sz1 - q[3] > 1) { box(c.i, stone, a, c.hi[1], q[3], b, c.hi[1] + thick, sz1); }
        sx = b;
      });
      if (sx1 - sx > 1) { box(c.i, stone, sx, c.hi[1], sz, sx1, c.hi[1] + thick, sz1); }
      (D._cook || []).forEach(function (q) {
        mid.set(q.at[0], q.at[1], 0).applyMatrix4(c.inv);
        if (Math.abs(mid.x - q.gap / 2 - c.hi[0]) > 40 || mid.y < c.lo[1] - 200 || mid.y > c.hi[1] + 700) { return; }
        box(c.i, stone, c.hi[0], c.hi[1], c.top - c.zoff - 60, c.hi[0] + q.gap, c.hi[1] + thick, q.zt - c.zoff);
      });
    });
    Object.keys(kroom).forEach(function (rk) {
      var mine = cabs.filter(function (c) { return c && String(c.room) === rk; });
      var FX = 0, FY = 0;
      mine.forEach(function (c) { FX += c.front[0] * c.w; FY += c.front[1] * c.w; });
      var fl2 = Math.sqrt(FX * FX + FY * FY);
      if (fl2 < 1e-3) { return; }
      FX /= fl2; FY /= fl2;
      var isl = mine.filter(function (c) { return c.low && c.front[0] * FX + c.front[1] * FY < -0.9; });
      if (isl.length) {
        var ib = [Math.min.apply(null, isl.map(function (c) { return c.wl[0]; })), Math.min.apply(null, isl.map(function (c) { return c.wl[1]; })),
                  Math.max.apply(null, isl.map(function (c) { return c.wh[0]; })), Math.max.apply(null, isl.map(function (c) { return c.wh[1]; }))];
        tops.forEach(function (t) {
          if (t[3] > ib[0] && t[0] < ib[2] && t[4] > ib[1] && t[1] < ib[3]) {
            ib = [Math.min(ib[0], t[0]), Math.min(ib[1], t[1]), Math.max(ib[2], t[3]), Math.max(ib[3], t[4])];
          }
        });
        var itop = Math.max.apply(null, isl.map(function (c) { return c.top !== undefined ? c.top : c.wh[2]; }));
        var alongX = ib[2] - ib[0] >= ib[3] - ib[1], len = alongX ? ib[2] - ib[0] : ib[3] - ib[1];
        var n = len > 2600 ? 3 : 2, owner = isl[0], bottom = itop + 880, ceil = Math.max(2700, bottom + 600);
        var shadeM = plainMaterial("x-shade", "#161718", [0.62, 0.15]);
        var cordM = plainMaterial("x-cord", "#111111", [0.6, 0]);
        var innerM = glowMaterial("x-shadein", "#ffd2a0", 0.8);
        var bulbM = MAT["#x-bulb"] || (MAT["#x-bulb"] = new THREE.MeshStandardMaterial({ color: 0xffffff,
          emissive: lin("#ffe2bd"), emissiveIntensity: 1.2, roughness: 1 }));
        bulbM.userData = { glow: true };
        for (var k = 0; k < n; k++) {
          var tt = (k + 0.5) / n;
          var wx = alongX ? ib[0] + tt * len : (ib[0] + ib[2]) / 2, wy = alongX ? (ib[1] + ib[3]) / 2 : ib[1] + tt * len;
          var outer = [], inner = [];
          for (var a = 12; a >= 0; a--) {
            var an = a / 12 * Math.PI / 2;
            outer.push(new THREE.Vector2(12 + 140 * Math.sin(an), 175 * Math.cos(an)));
            inner.push(new THREE.Vector2(10 + 134 * Math.sin(an), 170 * Math.cos(an)));
          }
          var parts = [[new THREE.LatheGeometry(outer, 32), shadeM], [new THREE.LatheGeometry(inner, 32), innerM]];
          var cord = new THREE.CylinderGeometry(3, 3, ceil - bottom - 175, 6);
          cord.rotateX(Math.PI / 2);
          cord.translate(0, 0, (ceil - bottom - 175) / 2 + 175);
          parts.push([cord, cordM]);
          var rose = new THREE.CylinderGeometry(45, 45, 20, 20);
          rose.rotateX(Math.PI / 2);
          rose.translate(0, 0, ceil - bottom - 10);
          parts.push([rose, shadeM]);
          var bulb = new THREE.SphereGeometry(30, 16, 10);
          bulb.translate(0, 0, 60);
          parts.push([bulb, bulbM]);
          var toLocal = new THREE.Matrix4().makeTranslation(wx, wy, bottom).premultiply(owner.inv);
          parts.forEach(function (pp) {
            var g = pp[0];
            if (pp[0] instanceof THREE.LatheGeometry) { g.rotateX(Math.PI / 2); }
            g.applyMatrix4(toLocal);
            shape(owner.i, pp[1], g);
          });
        }
      }
    });
    return out;
  }
  var rdr, scene, tex, edgeMat, contactMat = null, groups = [], local = [], wallMeshes = [], floorShades = [];
  function buildScene() {
    var cv = document.createElement("canvas");
    cv.width = 16; cv.height = 16;
    rdr = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
    rdr.setPixelRatio(1);
    rdr.outputEncoding = THREE.sRGBEncoding;
    rdr.toneMapping = THREE.NoToneMapping;
    rdr.shadowMap.enabled = true;
    rdr.shadowMap.type = THREE.PCFSoftShadowMap;
    rdr.setClearColor(BACKDROP, 1);
    scene = new THREE.Scene();
    scene.environment = studioEnvironment(rdr);
    tex = roomTextures();
    edgeMat = new THREE.LineBasicMaterial({ color: 0x16181d, transparent: true, opacity: LP.edge });
    var seamMat = new THREE.LineBasicMaterial({ color: 0x0c0d10, transparent: true, opacity: LP.seam });
    shapesOf(D);
    var XTRA = roomExtras(D);
    D.insts.forEach(function (it, idx) {
      var buckets = {}, lines = [], seams = [];
      var lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      var get = function (key, hex, s) {
        return buckets["#" + key] || (buckets["#" + key] = new Bucket(plainMaterial(key, hex, s)));
      };
      var bodyC = bodyCentre((it.p || []).map(unpack));
      var B = (it.p || []).map(unpack), own = false;
      B.forEach(function (b, bi) {
        if (b.s === "-") { if (own) { return; } } else { own = false; }
        var sx = b.x1 - b.x0, sy = b.y1 - b.y0, sz = b.z1 - b.z0;
        if (sx < 0.5 || sy < 0.5 || sz < 0.5) { return; }
        var front = FRONT[b.r] && !b.g;
        if (front && sx > 40 && sz > 40) {             // the reveal between two fronts
          b.x0 += 0.8; b.x1 -= 0.8; b.z0 += 0.8; b.z1 -= 0.8; sx -= 1.6; sz -= 1.6;
        }
        lo = [Math.min(lo[0], b.x0), Math.min(lo[1], b.y0), Math.min(lo[2], b.z0)];
        hi = [Math.max(hi[0], b.x1), Math.max(hi[1], b.y1), Math.max(hi[2], b.z1)];
        var mat = boardMaterial(b), key = matKey(b);
        var bk = buckets[key] || (buckets[key] = new Bucket(mat));
        var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2;
        if (b.s && b.s !== "-" && (own = addShape(bk, b, mat.map ? D.tiles[b.t] : null, front && sx > 40 && sz > 40 ? 0.8 : 0, fills(B, bi), front ? seams : lines))) { return; }
        var pk = pointKind(b);
        if (pk) { addGeo(bk, pointGeometry(b, pk, pointFacing(b, bodyC)), cx, cy, cz); }
        else { addBox(bk, sx, sy, sz, cx, cy, cz, b, mat.map ? D.tiles[b.t] : null); }
        if (b.r === "appliance") { applianceLook(get, b); }
        if (b.g && b.alu && /^Door/.test(b.n)) {
          var fr = get("alu|" + b.alu, b.alu, [0.32, 0.8]);
          aluBars(b).forEach(function (q) { addBox(fr, q[0], q[1], q[2], q[3], q[4], q[5], null, null); });
        }
        if (!b.g && b.r !== "led" && !pk) { addEdges(front ? seams : lines, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1); }
      });
      var grp = new THREE.Group();
      grp.matrixAutoUpdate = false;
      grp.matrix.fromArray(it.m);
      Object.keys(buckets).forEach(function (k) { if (buckets[k].n) { grp.add(bucketMesh(buckets[k])); } });
      if (XTRA[idx]) {
        Object.keys(XTRA[idx].buckets).forEach(function (k) {
          var xb = XTRA[idx].buckets[k];
          if (xb.n) { grp.add(bucketMesh(xb)); }
        });
        if (XTRA[idx].edges.length) { lines.push.apply(lines, XTRA[idx].edges); }
      }
      [[lines, edgeMat], [seams, seamMat]].forEach(function (pair) {
        if (!pair[0].length) { return; }
        var lg = new THREE.BufferGeometry();
        lg.setAttribute("position", new THREE.Float32BufferAttribute(pair[0], 3));
        grp.add(new THREE.LineSegments(lg, pair[1]));
      });
      grp.updateMatrixWorld(true);
      if (isFinite(lo[0]) && LP.contact > 0) {
        var foot = new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]).applyMatrix4(grp.matrix);
        if (foot.z < 160) {
          var cw = hi[0] - lo[0], cd = hi[1] - lo[1];
          var pad = Math.min(cw, cd) * 0.18 + 60;
          var ct = new THREE.Mesh(new THREE.PlaneGeometry((cw + 2 * pad) / 0.66, (cd + 2 * pad) / 0.66),
            contactMat || (contactMat = new THREE.MeshBasicMaterial({ map: tex.contact, transparent: true,
              opacity: LP.contact, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
          ct.position.set((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2] + 0.4 - foot.z);
          ct.renderOrder = 1;
          grp.add(ct);
          grp.updateMatrixWorld(true);
        }
      }
      scene.add(grp);
      groups[idx] = grp;
      local[idx] = isFinite(lo[0]) ? [lo, hi] : null;
    });
    (D.walls || []).forEach(function (w, i) {
      var x0 = w[0], y0 = w[1], x1 = w[2], y1 = w[3], top = w[4], nx = w[5], ny = w[6];
      var len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
      if (len < 10) { return; }
      var T = 120;                                   // the wall's own thickness, behind the back
      var wmap = tex.wall.clone();
      wmap.needsUpdate = true;
      wmap.repeat.set(len / 1000, top / 1000);
      var mesh = new THREE.Mesh(new THREE.BoxGeometry(len, T, top),
        new THREE.MeshStandardMaterial({ map: wmap, roughness: 0.95, metalness: 0 }));
      var ang = Math.atan2(-nx, ny);                 // local x along the wall, local y along its normal
      mesh.rotation.z = ang;
      mesh.position.set((x0 + x1) / 2 - nx * (T / 2 + 1), (y0 + y1) / 2 - ny * (T / 2 + 1), top / 2);
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      mesh.userData.n = [nx, ny, x0, y0];
      scene.add(mesh);
      wallMeshes[i] = mesh;
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(len, 350),
        new THREE.MeshBasicMaterial({ map: tex.shade, transparent: true, depthWrite: false }));
      sh.rotation.z = ang + Math.PI;
      sh.position.set((x0 + x1) / 2 + nx * 175, (y0 + y1) / 2 + ny * 175, 0.6);
      scene.add(sh);
      floorShades[i] = sh;
    });
    var bb = new THREE.Box3();
    groups.forEach(function (g) { if (g) { bb.expandByObject(g); } });
    var c = bb.getCenter(new THREE.Vector3()), sz3 = bb.getSize(new THREE.Vector3());
    var span = Math.max(sz3.x, sz3.y) + 60000;
    var fmap = tex.floor.clone();
    fmap.needsUpdate = true;
    fmap.repeat.set(span / tex.floorMM, span / tex.floorMM);
    fmap.anisotropy = rdr.capabilities.getMaxAnisotropy();
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(span, span),
      new THREE.MeshStandardMaterial({ map: fmap, roughness: LP.tiles ? 0.3 : 0.55, metalness: 0 }));
    floor.position.set(c.x, c.y, -0.5);
    floor.receiveShadow = true;
    scene.add(floor);
  }
  function viewPoints(show) {
    var pts = [];
    show.forEach(function (i) {
      var g = groups[i], lb = local[i];
      if (!g || !lb) { return; }
      [0, 1].forEach(function (a) { [0, 1].forEach(function (b) { [0, 1].forEach(function (c) {
        pts.push(new THREE.Vector3(lb[a][0], lb[b][1], lb[c][2]).applyMatrix4(g.matrixWorld));
      }); }); });
    });
    return pts;
  }
  function fitPersp(cam, pts, dir, fill) {
    var c = new THREE.Vector3();
    pts.forEach(function (p) { c.add(p); });
    c.multiplyScalar(1 / pts.length);
    var dist = 6000;
    for (var it = 0; it < 14; it++) {
      cam.position.copy(c).addScaledVector(dir, dist);
      cam.lookAt(c);
      cam.updateMatrixWorld(true);
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, behind = false;
      pts.forEach(function (p) {
        var q = p.clone().applyMatrix4(cam.matrixWorldInverse);
        if (q.z > -cam.near) { behind = true; return; }
        var pr = p.clone().project(cam);
        x0 = Math.min(x0, pr.x); x1 = Math.max(x1, pr.x); y0 = Math.min(y0, pr.y); y1 = Math.max(y1, pr.y);
      });
      if (behind) { dist *= 1.6; continue; }
      var hh = dist * Math.tan(cam.fov * Math.PI / 360), hw = hh * cam.aspect;
      var right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
      var up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      c.addScaledVector(right, (x0 + x1) / 2 * hw).addScaledVector(up, (y0 + y1) / 2 * hh);
      dist *= Math.max(Math.max((x1 - x0) / 2, (y1 - y0) / 2) / (fill || 0.86), 0.2);
    }
    cam.position.copy(c).addScaledVector(dir, dist);
    cam.lookAt(c);
    cam.updateMatrixWorld(true);
    return c;
  }
  var L = null;
  function lightRig(sc, size) {
    var r = { hemi: new THREE.HemisphereLight(0xeef2f8, 0x4a4238, LP.hemi),
              key: new THREE.DirectionalLight(0xfff8f0, LP.key),
              fill: new THREE.DirectionalLight(0xe4ecff, LP.fill),
              rim: new THREE.DirectionalLight(0xaebfd6, LP.rim) };
    r.hemi.position.set(0, 0, 1);
    r.key.castShadow = true;
    r.key.shadow.mapSize.set(size, size);
    r.key.shadow.bias = -0.0004;
    [r.hemi, r.key, r.key.target, r.fill, r.fill.target, r.rim, r.rim.target].forEach(function (o) { sc.add(o); });
    return r;
  }
  function light(pts, camPos, target, high) {
    if (!L) { L = lightRig(scene, D.shadow || 2048); }
    placeLights(L, pts, camPos, target, high);
  }
  function placeLights(L, pts, camPos, target, high) {
    var bb = new THREE.Box3().setFromPoints(pts);
    var ctr = bb.getCenter(new THREE.Vector3());
    var r = Math.max(bb.getSize(new THREE.Vector3()).length() / 2, 400);
    var f = new THREE.Vector3().subVectors(camPos, target);
    f.z = 0;
    if (f.lengthSq() < 1) { f.set(0, -1, 0); }
    f.normalize();
    var side = new THREE.Vector3(-f.y, f.x, 0);        // the camera's left, on the floor
    var keyDir = f.clone().multiplyScalar(LP.kf).addScaledVector(side, LP.ks).add(new THREE.Vector3(0, 0, high ? LP.ku * 3.5 : LP.ku)).normalize();
    L.key.position.copy(ctr).addScaledVector(keyDir, r * 4);
    L.key.target.position.copy(ctr);
    var sc = L.key.shadow.camera, s = r * 1.3;
    sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s;
    sc.near = r * 1.5; sc.far = r * 8;
    sc.updateProjectionMatrix();
    L.key.shadow.normalBias = Math.max(1.5, r * 0.0025);
    var fillDir = f.clone().multiplyScalar(0.85).addScaledVector(side, -0.65).add(new THREE.Vector3(0, 0, 0.3)).normalize();
    L.fill.position.copy(ctr).addScaledVector(fillDir, r * 4);
    L.fill.target.position.copy(ctr);
    var rimDir = f.clone().multiplyScalar(-1).addScaledVector(side, -0.35).add(new THREE.Vector3(0, 0, 0.45)).normalize();
    L.rim.position.copy(ctr).addScaledVector(rimDir, r * 4);
    L.rim.target.position.copy(ctr);
  }
  function renderView(v) {
    var show = v.show || [];
    var on = {};
    show.forEach(function (i) { on[i] = 1; });
    groups.forEach(function (g, i) { if (g) { g.visible = !!on[i]; } });
    var pts = viewPoints(show);
    if (!pts.length) { return null; }
    var W = v.w || 1100, H = v.h || 760, ss = v.ss || D.ss || 1;
    rdr.setSize(Math.round(W * ss), Math.round(H * ss), false);
    var cam, target;
    if (v.kind === "top") {
      var up = new THREE.Vector3(v.up[0], v.up[1], 0).normalize();
      var right = new THREE.Vector3(up.y, -up.x, 0);
      var c0 = new THREE.Vector3(), zmax = 0;
      pts.forEach(function (p) { c0.add(p); zmax = Math.max(zmax, p.z); });
      c0.multiplyScalar(1 / pts.length);
      var u0 = 1e9, u1 = -1e9, r0 = 1e9, r1 = -1e9;
      pts.forEach(function (p) {
        var dx = p.x - c0.x, dy = p.y - c0.y;
        var a = dx * up.x + dy * up.y, b = dx * right.x + dy * right.y;
        u0 = Math.min(u0, a); u1 = Math.max(u1, a); r0 = Math.min(r0, b); r1 = Math.max(r1, b);
      });
      var hh = Math.max((u1 - u0) / 2 * 1.14, (r1 - r0) / 2 * 1.14 * H / W, 300), hw = hh * W / H;
      cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, 10, 80000);
      target = new THREE.Vector3(c0.x + up.x * (u0 + u1) / 2 + right.x * (r0 + r1) / 2,
                                 c0.y + up.y * (u0 + u1) / 2 + right.y * (r0 + r1) / 2, 0);
      cam.up.copy(up);
      cam.position.set(target.x, target.y, zmax + 20000);
      cam.lookAt(target);
      cam.updateProjectionMatrix();
      scene.fog = null;
      light(pts, new THREE.Vector3(target.x - up.x * 3000, target.y - up.y * 3000, 4000), target, true);
    } else {
      cam = new THREE.PerspectiveCamera(v.fov || 35, W / H, 20, 400000);
      cam.up.set(0, 0, 1);
      var dir = new THREE.Vector3(v.dir[0], v.dir[1], v.dir[2]).normalize();
      target = fitPersp(cam, pts, dir, v.fill || 0.86);
      var dist = cam.position.distanceTo(target);
      scene.fog = new THREE.Fog(BACKDROP, dist * 1.8, dist * 6);
      light(pts, cam.position, target);
    }
    var wallOn = {};
    (v.walls || []).forEach(function (i) { wallOn[i] = 1; });
    wallMeshes.forEach(function (m, i) {
      if (!m) { return; }
      var n = m.userData.n, vis = !!wallOn[i];
      if (vis && v.kind !== "top") {
        vis = (cam.position.x - n[2]) * n[0] + (cam.position.y - n[3]) * n[1] > 0;
      }
      m.visible = vis;
      if (floorShades[i]) { floorShades[i].visible = vis; }
    });
    rdr.render(scene, cam);
    var out = document.createElement("canvas");
    out.width = W; out.height = H;
    var og = out.getContext("2d");
    og.imageSmoothingEnabled = true;
    og.imageSmoothingQuality = "high";
    og.drawImage(rdr.domElement, 0, 0, W, H);
    var vg = og.createRadialGradient(W / 2, H * 0.46, H * 0.32, W / 2, H * 0.5, H * 0.98);
    vg.addColorStop(0, "rgba(24,18,12,0)");
    vg.addColorStop(1, "rgba(24,18,12,0.16)");
    og.fillStyle = vg;
    og.fillRect(0, 0, W, H);
    return out.toDataURL("image/jpeg", v.q || 0.8);
  }
  function run() {
    var out = {}, t0 = performance.now();
    try { buildScene(); } catch (e) { finish({ _err: "scene: " + e }); return; }
    out._build = Math.round(performance.now() - t0);
    if (D.live && window.KKRoom) { roomRun(out, t0, function (ok) { pictures(out, t0, ok); }); } else { pictures(out, t0, false); }
  }
  function softGL(gl) {
    try {
      var e = gl.getExtension("WEBGL_debug_renderer_info");
      return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
    } catch (x) { return false; }
  }
  function roomRun(out, t0, done) {
    var over = false, end = function (why) { if (over) { return; } over = true; if (why) { out._room = String(why).slice(0, 300); delete out._room3; } done(!why); };
    try {
      window.KKStory3D.live({ data: D.live, reduced: true, roomBake: 1 }, function (api, err) {
        if (!api || !api.room) { end(err || "no room"); return; }
        try {
          var soft = softGL(rdr.getContext());
          api.canvas.addEventListener("webglcontextlost", function () { end("graphics lost"); });
          if (soft) { api.room.rm.mirror = false; }
          var k3 = Object.assign({}, D.roomK || {}), few = (navigator.hardwareConcurrency || 4) <= 4, left = +D.bakeRoom > 0 ? +D.bakeRoom - 60000 - D.views.length * 135000 : 0, q3 = left && left < 450000 ? 0.78 : 0.86;
          if (left) { k3.cap = Math.max(160000, left + (q3 < 0.8 ? D.views.length * 25000 : 0)); }
          if (few && !k3.nTexel) { k3.nTexel = 20; k3.nPatch = 44; }
          api.room.bake(k3, function (pay, info) {
            if (!pay || pay._err) { end(pay && pay._err || "no light"); return; }
            api.room.light(pay, function (ok, why) {
              if (!ok) { end("light: " + why); return; }
              try {
                D.views.forEach(function (v) {
                  if (v.kind === "top") { return; }
                  var k = /^line(\d+)$/.exec(v.id), t2 = performance.now();
                  if (!k && v.id !== "hero") { return; }
                  api.view(k ? +k[1] : -1, true);
                  var url = api.room.shot(v.w || 1100, v.h || 760, "image/jpeg", q3, soft ? 3 : 0);
                  if (url && url.length > 2000) { out[v.id] = url; out["_t_" + v.id] = Math.round(performance.now() - t2); }
                });
                try {
                  var top = D.views.filter(function (v) { return v.kind === "top"; })[0];
                  if (top) { var up = api.room.above(top.w || 1200, soft ? 3 : 0); if (up && up.url.length > 2000) { out[top.id] = up.url; out._rooms = up.rooms; } }
                } catch (e4) { out["_e_plan"] = String(e4).slice(0, 200); }
                pay.scan = api.room.used();
                out._room3 = pay; info.soft = soft ? 1 : 0; out._rinfo = info;
                end(null);
              } catch (e3) { end(e3); }
            });
          });
        } catch (e2) { end(e2); }
      });
    } catch (e1) { end(e1); }
  }
  function pictures(out, t0, lit) {
    var i = 0;
    (function next() {
      if (i >= D.views.length) {
        out._ms = Math.round(performance.now() - t0);
        try { rdr.dispose(); rdr.forceContextLoss(); } catch (e) { /* freed either way */ }
        if (D.bake_want && !lit) {
          var fitV = 0;
          if (+D.bakeRoom > 0) {
            var pics = 0;
            Object.keys(out).forEach(function (k) { if (typeof out[k] === "string") { pics += out[k].length; } });
            fitV = Math.floor((+D.bakeRoom - pics) / 1.37);
            if (fitV < (BK.maxVerts || 420000)) { D.bakeK = D.bakeK || {}; D.bakeK.maxVerts = fitV; }
          }
          out._bake = D.bakeRoom === undefined || fitV >= 40000 ? bakeLight(D) : { _err: "no room on the page", _room: fitV };
        }
        finish(out);
        return;
      }
      var v = D.views[i++];
      if (out[v.id]) { setTimeout(next, 0); return; }
      try {
        var t1 = performance.now();
        var url = renderView(v);
        if (url && url.length > 2000) { out[v.id] = url; out["_t_" + v.id] = Math.round(performance.now() - t1); }
      } catch (e) {
        out["_e_" + v.id] = String(e);
      }
      setTimeout(next, 0);
    })();
  }
  var SUBDIV = 0, SUBMAX = 24;
  function segs(s) { return SUBDIV > 0 ? Math.max(1, Math.min(SUBMAX, Math.round(s / SUBDIV))) : 1; }
  var GATHER = 0.5;
  function gatherGrid(geo, sx, sy, sz) {
    var pa = geo.attributes.position, h = [sx / 2, sy / 2, sz / 2], n = [segs(sx), segs(sy), segs(sz)];
    for (var i = 0; i < pa.count; i++) {
      for (var a = 0; a < 3; a++) {
        if (n[a] < 3 || h[a] <= 0) { continue; }
        var c = a === 0 ? pa.getX(i) : (a === 1 ? pa.getY(i) : pa.getZ(i));
        var u = (c + h[a]) / (2 * h[a]);
        if (u <= 0.0001 || u >= 0.9999) { continue; }
        var w = (u - GATHER * Math.sin(2 * Math.PI * u) / (2 * Math.PI)) * 2 * h[a] - h[a];
        if (a === 0) { pa.setX(i, w); } else if (a === 1) { pa.setY(i, w); } else { pa.setZ(i, w); }
      }
    }
  }
  var BK = { sky: 0.9, key: 4.6, floor: 0.62, max: 1.6, rays: 1.2e7, ms: 26000, grid: 100, maxVerts: 420000,
             nSky: 64, nKey: 6, fcell: 50, fpad: 1400, nFloor: 40, keyLive: 1,
             gpuFloor: 256, gpuTri: 128, gpuMax: 1024, gpuShare1: 0.08, gpuShare2: 0.12, gpuB2: 1,
             gpuFix: null };
  function bakeList(def, xt) {
    var out = [];
    if (def) { def.geos.forEach(function (g) { out.push({ geo: g.geo, mat: g.mat, mv: g.mv, hex: g.hex }); }); }
    if (xt) {
      Object.keys(xt.buckets).forEach(function (k) {
        var xb = xt.buckets[k];
        if (xb.n) { out.push({ bk: xb, mat: xb.mat, mv: -1, hex: null }); }
      });
    }
    return out;
  }
  function geoOf(item) { return item.geo || (item.geo = item.bk._geo || (item.bk._geo = bucketGeo(item.bk))); }
  function albedoOf(mat, hex) {
    var c = mat.map && hex ? lin(hex) : (mat.color || new THREE.Color(0.6, 0.6, 0.6));
    var a = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    if (mat.metalness > 0.5) { a *= 0.35; }
    return Math.min(0.92, Math.max(0.02, a));
  }
  function TriSet() { this.v = []; this.f = []; this.a = []; this.n = 0; }
  TriSet.prototype.add = function (ax, ay, az, bx, by, bz, cx, cy, cz, flag, alb) {
    this.v.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    this.f.push(flag);
    this.a.push(alb);
    this.n++;
  };
  function buildBVH(ts) {
    var n = ts.n, V = new Float32Array(ts.v), F = new Uint8Array(ts.f), cen = new Float32Array(n * 3);
    var lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), order = new Uint32Array(n), i, k;
    for (i = 0; i < n; i++) {
      order[i] = i;
      for (k = 0; k < 3; k++) {
        var a = V[i * 9 + k], b = V[i * 9 + 3 + k], c = V[i * 9 + 6 + k];
        lo[i * 3 + k] = Math.min(a, b, c); hi[i * 3 + k] = Math.max(a, b, c);
        cen[i * 3 + k] = (a + b + c) / 3;
      }
    }
    var nodes = [];   // [lox, loy, loz, hix, hiy, hiz, left|start, right|count, leaf]
    function make(s, e) {
      var bl = [Infinity, Infinity, Infinity], bh = [-Infinity, -Infinity, -Infinity], cl = [Infinity, Infinity, Infinity], ch = [-Infinity, -Infinity, -Infinity];
      for (var j = s; j < e; j++) {
        var t = order[j];
        for (var q = 0; q < 3; q++) {
          bl[q] = Math.min(bl[q], lo[t * 3 + q]); bh[q] = Math.max(bh[q], hi[t * 3 + q]);
          cl[q] = Math.min(cl[q], cen[t * 3 + q]); ch[q] = Math.max(ch[q], cen[t * 3 + q]);
        }
      }
      var id = nodes.length;
      nodes.push(null);
      if (e - s <= 4) { nodes[id] = [bl[0], bl[1], bl[2], bh[0], bh[1], bh[2], s, e - s, 1]; return id; }
      var ax = 0;
      if (ch[1] - cl[1] > ch[ax] - cl[ax]) { ax = 1; }
      if (ch[2] - cl[2] > ch[ax] - cl[ax]) { ax = 2; }
      var mid = (cl[ax] + ch[ax]) / 2, m = s;
      for (var j2 = s; j2 < e; j2++) {
        var t2 = order[j2];
        if (cen[t2 * 3 + ax] < mid) { var tmp = order[m]; order[m] = t2; order[j2] = tmp; m++; }
      }
      if (m === s || m === e) { m = (s + e) >> 1; }
      var L = make(s, m), R = make(m, e);
      nodes[id] = [bl[0], bl[1], bl[2], bh[0], bh[1], bh[2], L, R, 0];
      return id;
    }
    make(0, n);
    var N = new Float32Array(nodes.length * 6), C = new Int32Array(nodes.length * 3);
    nodes.forEach(function (nd, j) {
      for (var q = 0; q < 6; q++) { N[j * 6 + q] = nd[q]; }
      C[j * 3] = nd[6]; C[j * 3 + 1] = nd[7]; C[j * 3 + 2] = nd[8];
    });
    return { V: V, F: F, A: new Float32Array(ts.a), R: new Float32Array(n), order: order, N: N, C: C, n: n,
             stack: new Int32Array(128) };
  }
  var HIT = { t: 0, tri: -1 };
  function trace(B, ox, oy, oz, dx, dy, dz, tmax, skip, any) {
    var ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, N = B.N, C = B.C, V = B.V, F = B.F, st = B.stack, sp = 0;
    var best = tmax, hit = -1;
    st[sp++] = 0;
    while (sp > 0) {
      var nd = st[--sp], b = nd * 6;
      var t1 = (N[b] - ox) * ix, t2 = (N[b + 3] - ox) * ix;
      var tn = t1 < t2 ? t1 : t2, tf = t1 < t2 ? t2 : t1;
      t1 = (N[b + 1] - oy) * iy; t2 = (N[b + 4] - oy) * iy;
      tn = Math.max(tn, t1 < t2 ? t1 : t2); tf = Math.min(tf, t1 < t2 ? t2 : t1);
      t1 = (N[b + 2] - oz) * iz; t2 = (N[b + 5] - oz) * iz;
      tn = Math.max(tn, t1 < t2 ? t1 : t2); tf = Math.min(tf, t1 < t2 ? t2 : t1);
      if (tf < tn || tf < 0 || tn > best) { continue; }
      var c = nd * 3;
      if (C[c + 2]) {
        for (var j = C[c], e = C[c] + C[c + 1]; j < e; j++) {
          var tr = B.order[j];
          if (F[tr] & skip) { continue; }
          var v = tr * 9;
          var e1x = V[v + 3] - V[v], e1y = V[v + 4] - V[v + 1], e1z = V[v + 5] - V[v + 2];
          var e2x = V[v + 6] - V[v], e2y = V[v + 7] - V[v + 1], e2z = V[v + 8] - V[v + 2];
          var px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
          var det = e1x * px + e1y * py + e1z * pz;
          if (det > -1e-9 && det < 1e-9) { continue; }
          var inv = 1 / det, sx = ox - V[v], sy = oy - V[v + 1], sz = oz - V[v + 2];
          var u = (sx * px + sy * py + sz * pz) * inv;
          if (u < 0 || u > 1) { continue; }
          var qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
          var w = (dx * qx + dy * qy + dz * qz) * inv;
          if (w < 0 || u + w > 1) { continue; }
          var t = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (t > 0.05 && t < best) {
            best = t; hit = tr;
            if (any) { HIT.t = t; HIT.tri = tr; return tr; }
          }
        }
      } else {
        st[sp++] = C[c]; st[sp++] = C[c + 1];
      }
    }
    HIT.t = best; HIT.tri = hit;
    return hit;
  }
  function hemi(nS) {
    var out = [], g = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < nS; i++) {
      var r = Math.sqrt((i + 0.5) / nS), ph = i * g;
      out.push([r * Math.cos(ph), r * Math.sin(ph), Math.sqrt(Math.max(0, 1 - r * r))]);
    }
    return out;
  }
  function frameOf(nx, ny, nz) {
    var tx, ty, tz;
    if (Math.abs(nz) < 0.9) { tx = -ny; ty = nx; tz = 0; } else { tx = 0; ty = -nz; tz = ny; }
    var l = Math.sqrt(tx * tx + ty * ty + tz * tz);
    tx /= l; ty /= l; tz /= l;
    return [tx, ty, tz, ny * tz - nz * ty, nz * tx - nx * tz, nx * ty - ny * tx];
  }
  var GPU_FS = [
    "#version 300 es",
    "precision highp float; precision highp int; precision highp sampler2D;",
    "uniform sampler2D uPos, uNrm, uNode, uTri, uFloor;",
    "uniform int uW, uCount, uS0, uS1, uN, uBounce;",
    "uniform float uSky, uFlo;",
    "uniform vec4 uFG; uniform ivec2 uFGs;",
    "out vec4 outC;",
    "int HITJ;",
    "ivec2 at(int i) { int y = i / uW; return ivec2(i - y * uW, y); }",
    "float floorAt(vec2 p) {",
    "  int i = int(floor((p.x - uFG.x) / uFG.z)), j = int(floor((p.y - uFG.y) / uFG.z));",
    "  if (i < 0 || j < 0 || i >= uFGs.x || j >= uFGs.y) { return uFG.w; }",
    "  return texelFetch(uFloor, ivec2(i, j), 0).r;",
    "}",
    "bool trace(vec3 o, vec3 d, int skip, bool anyHit) {",
    "  vec3 dd = vec3(abs(d.x) < 1e-9 ? 1e-9 : d.x, abs(d.y) < 1e-9 ? 1e-9 : d.y, abs(d.z) < 1e-9 ? 1e-9 : d.z);",
    "  vec3 inv = vec3(1.0) / dd;",
    "  float best = 1e30; HITJ = -1;",
    "  int st[64]; int sp = 1; st[0] = 0;",
    "  for (int guard = 0; guard < 200000; guard++) {",
    "    if (sp <= 0) { break; }",
    "    sp--; int nd = st[sp];",
    "    vec4 A = texelFetch(uNode, at(nd * 2), 0), B = texelFetch(uNode, at(nd * 2 + 1), 0);",
    "    vec3 t1 = (A.xyz - o) * inv, t2 = (B.xyz - o) * inv;",
    "    vec3 mn = min(t1, t2), mx = max(t1, t2);",
    "    float tn = max(max(mn.x, mn.y), mn.z), tf = min(min(mx.x, mx.y), mx.z);",
    "    if (tf < tn || tf < 0.0 || tn > best) { continue; }",
    "    if (B.w < 0.0) {",
    "      int s0 = int(A.w + 0.5), c = int(-B.w + 0.5);",
    "      for (int k = 0; k < 4; k++) {",
    "        if (k >= c) { break; }",
    "        int j = s0 + k;",
    "        vec4 T0 = texelFetch(uTri, at(j * 3), 0);",
    "        if ((int(T0.w + 0.5) & skip) != 0) { continue; }",
    "        vec3 e1 = texelFetch(uTri, at(j * 3 + 1), 0).xyz, e2 = texelFetch(uTri, at(j * 3 + 2), 0).xyz;",
    "        vec3 pv = cross(d, e2); float det = dot(e1, pv);",
    "        if (abs(det) < 1e-9) { continue; }",
    "        float iv = 1.0 / det; vec3 sv = o - T0.xyz;",
    "        float u = dot(sv, pv) * iv;",
    "        if (u < 0.0 || u > 1.0) { continue; }",
    "        vec3 qv = cross(sv, e1); float w = dot(d, qv) * iv;",
    "        if (w < 0.0 || u + w > 1.0) { continue; }",
    "        float t = dot(e2, qv) * iv;",
    "        if (t > 0.05 && t < best) { best = t; HITJ = j; if (anyHit) { return true; } }",
    "      }",
    "    } else if (sp < 62) {",
    "      st[sp] = int(A.w + 0.5); st[sp + 1] = int(B.w + 0.5); sp += 2;",
    "    }",
    "  }",
    "  return HITJ >= 0;",
    "}",
    "void main() {",
    "  int id = int(gl_FragCoord.y) * uW + int(gl_FragCoord.x);",
    "  if (id >= uCount) { outC = vec4(0.0); return; }",
    "  vec4 P = texelFetch(uPos, at(id), 0); vec3 n = texelFetch(uNrm, at(id), 0).xyz;",
    "  int skip = int(P.w + 0.5);",
    "  vec3 t = abs(n.z) < 0.9 ? vec3(-n.y, n.x, 0.0) : vec3(0.0, -n.z, n.y);",
    "  t = normalize(t);",
    "  vec3 b = vec3(n.y * t.z - n.z * t.y, n.z * t.x - n.x * t.z, n.x * t.y - n.y * t.x);",
    "  vec3 o = P.xyz + n * 0.6;",
    "  float sum = 0.0, g = 3.14159265358979 * (3.0 - sqrt(5.0));",
    "  for (int s = uS0; s < uS1; s++) {",
    "    float r = sqrt((float(s) + 0.5) / float(uN)), ph = mod(float(s) * g, 6.28318530717959);",
    "    vec3 h = vec3(r * cos(ph), r * sin(ph), sqrt(max(0.0, 1.0 - r * r)));",
    "    vec3 d = t * h.x + b * h.y + n * h.z;",
    "    if (trace(o, d, skip, uBounce == 0)) {",
    "      if (uBounce == 1) { sum += texelFetch(uTri, at(HITJ * 3 + 1), 0).w; }",
    "    } else if (d.z >= 0.0) {",
    "      sum += uSky * (0.65 + 0.35 * d.z);",
    "    } else if (o.z > 0.0) {",
    "      float tt = -o.z / d.z;",
    "      sum += uFlo * floorAt(o.xy + d.xy * tt) / 3.14159265358979;",
    "    }",
    "  }",
    "  outC = vec4(sum, 0.0, 0.0, 1.0);",
    "}"].join("\n");
  var GPU_VS = "#version 300 es\nvoid main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }";
  function gpuBaker(B) {
    var W = 2048, info = { renderer: "", draws: 0, ms: 0 };
    try {
      var cv = document.createElement("canvas");
      cv.width = cv.height = 1;
      var gl = cv.getContext("webgl2", { antialias: false, depth: false, stencil: false, alpha: true,
                                         powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
      if (!gl) { return { err: "no webgl2" }; }
      var dbg = gl.getExtension("WEBGL_debug_renderer_info");
      info.renderer = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      if (/swiftshader|software|llvmpipe|basic render/i.test(info.renderer)) { return { err: "software gl", renderer: info.renderer }; }
      if (!gl.getExtension("EXT_color_buffer_float")) { return { err: "no float target", renderer: info.renderer }; }
      var blend = !!gl.getExtension("EXT_float_blend");
      var maxT = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
      if (maxT < W) { W = maxT; }
      function sh(type, src) {
        var s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error("compile: " + gl.getShaderInfoLog(s)); }
        return s;
      }
      var prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, GPU_VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, GPU_FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { throw new Error("link: " + gl.getProgramInfoLog(prog)); }
      gl.useProgram(prog);
      var U = {};
      ["uPos", "uNrm", "uNode", "uTri", "uFloor", "uW", "uCount", "uS0", "uS1", "uN", "uBounce", "uSky", "uFlo", "uFG", "uFGs"]
        .forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
      var vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      function ftex(unit, data, texels) {
        var h = Math.max(1, Math.ceil(texels / W)), buf = new Float32Array(W * h * 4);
        buf.set(data.subarray(0, Math.min(data.length, buf.length)));
        var t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, W, h, 0, gl.RGBA, gl.FLOAT, buf);
        return t;
      }
      if (Math.ceil(B.n * 3 / W) > maxT) { return { err: "too many triangles for one texture", renderer: info.renderer }; }
      var nn = B.N.length / 6, nd = new Float32Array(nn * 8);
      for (var i = 0; i < nn; i++) {
        nd[i * 8] = B.N[i * 6]; nd[i * 8 + 1] = B.N[i * 6 + 1]; nd[i * 8 + 2] = B.N[i * 6 + 2]; nd[i * 8 + 3] = B.C[i * 3];
        nd[i * 8 + 4] = B.N[i * 6 + 3]; nd[i * 8 + 5] = B.N[i * 6 + 4]; nd[i * 8 + 6] = B.N[i * 6 + 5];
        nd[i * 8 + 7] = B.C[i * 3 + 2] ? -B.C[i * 3 + 1] : B.C[i * 3 + 1];
      }
      ftex(2, nd, nn * 2);
      var triT = null;
      function triTex() {
        var tv = new Float32Array(B.n * 12), V = B.V;
        for (var j = 0; j < B.n; j++) {
          var t = B.order[j], v = t * 9, o = j * 12;
          tv[o] = V[v]; tv[o + 1] = V[v + 1]; tv[o + 2] = V[v + 2]; tv[o + 3] = B.F[t];
          tv[o + 4] = V[v + 3] - V[v]; tv[o + 5] = V[v + 4] - V[v + 1]; tv[o + 6] = V[v + 5] - V[v + 2]; tv[o + 7] = B.R[t];
          tv[o + 8] = V[v + 6] - V[v]; tv[o + 9] = V[v + 7] - V[v + 1]; tv[o + 10] = V[v + 8] - V[v + 2]; tv[o + 11] = 0;
        }
        if (triT) { gl.deleteTexture(triT); }
        triT = ftex(3, tv, B.n * 3);
      }
      triTex();
      var floorT = null;
      function floorTex(FG, floorE) {
        if (floorT) { gl.deleteTexture(floorT); }
        floorT = gl.createTexture();
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, floorT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        if (FG && floorE && FG.w <= maxT && FG.h <= maxT) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, FG.w, FG.h, 0, gl.RED, gl.FLOAT, floorE);
          gl.uniform4f(U.uFG, FG.x0, FG.y0, FG.c, FG.open);
          gl.uniform2i(U.uFGs, FG.w, FG.h);
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 1, 1, 0, gl.RED, gl.FLOAT, new Float32Array(1));
          gl.uniform4f(U.uFG, 0, 0, 1, FG ? FG.open : 0);
          gl.uniform2i(U.uFGs, 0, 0);
        }
      }
      floorTex(null, null);
      gl.uniform1i(U.uPos, 0); gl.uniform1i(U.uNrm, 1); gl.uniform1i(U.uNode, 2); gl.uniform1i(U.uTri, 3); gl.uniform1i(U.uFloor, 4);
      gl.uniform1i(U.uW, W);
      gl.uniform1f(U.uSky, BK.sky); gl.uniform1f(U.uFlo, BK.floor);
      gl.disable(gl.DEPTH_TEST);
      var px1 = new Float32Array(4), fbo = gl.createFramebuffer(), lost = false;
      function sync() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px1); if (gl.isContextLost()) { lost = true; } }
      function setup(pts, count) {
        var p4 = new Float32Array(count * 4), n4 = new Float32Array(count * 4);
        for (var k = 0; k < count; k++) {
          p4[k * 4] = pts[k * 8]; p4[k * 4 + 1] = pts[k * 8 + 1]; p4[k * 4 + 2] = pts[k * 8 + 2]; p4[k * 4 + 3] = pts[k * 8 + 3];
          n4[k * 4] = pts[k * 8 + 4]; n4[k * 4 + 1] = pts[k * 8 + 5]; n4[k * 4 + 2] = pts[k * 8 + 6];
        }
        var rows = Math.max(1, Math.ceil(count / W));
        if (rows > maxT) { throw new Error("too many points"); }
        var tP = ftex(0, p4, count), tN = ftex(1, n4, count);
        var out = gl.createTexture();
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D, out);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, W, rows, 0, gl.RGBA, gl.FLOAT, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { throw new Error("float target refused"); }
        gl.viewport(0, 0, W, rows);
        gl.uniform1i(U.uCount, count);
        return { rows: rows, free: function () { gl.deleteTexture(tP); gl.deleteTexture(tN); gl.deleteTexture(out); } };
      }
      function draw(r0, r1, s0, s1, n, bounce) {
        gl.uniform1i(U.uS0, s0); gl.uniform1i(U.uS1, s1); gl.uniform1i(U.uN, n); gl.uniform1i(U.uBounce, bounce ? 1 : 0);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, r0, W, r1 - r0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.SCISSOR_TEST);
        info.draws++;
      }
      function rateOf(count, bounce, rows) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        draw(0, 1, 0, 1, 1, bounce);
        sync();
        var r1 = Math.min(rows, 2), s1 = 2, rate = 0, spent = 0;
        for (var k = 0; k < 12; k++) {
          var t0 = performance.now();
          draw(0, r1, 0, s1, Math.max(s1, 64), bounce);
          sync();
          var dt = performance.now() - t0;
          spent += dt;
          rate = Math.min(r1 * W, count) * s1 / Math.max(0.25, dt);
          if (dt >= 20 || spent > 400) { break; }
          if (s1 < 32) { s1 *= 2; } else if (r1 < rows) { r1 = Math.min(rows, r1 * 2); } else { break; }
        }
        gl.clear(gl.COLOR_BUFFER_BIT);
        return rate;
      }
      return {
        info: info,
        floor: floorTex,
        tris: triTex,
        light: function (pts, count, want, bounce, ms) {
          var t0 = performance.now(), S = setup(pts, count), acc = null;
          try {
            var rate = rateOf(count, bounce, S.rows), n = want;
            if (typeof want !== "number") {
              n = Math.min(want.max, Math.floor(rate * ms * 0.8 / Math.max(1, count)));
              if (n < want.min) { return { E: null, n: 0, short: 1, rate: rate }; }
            }
            acc = blend ? null : new Float32Array(W * S.rows * 4);
            var aim = rate * 45;   // rays a draw: ~45 ms of this card's work
            var spd = Math.max(1, Math.min(n, Math.floor(aim / Math.max(1, Math.min(count, S.rows * W)))));
            var rpd = spd > 1 ? S.rows : Math.max(1, Math.min(S.rows, Math.floor(aim / W)));
            gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
            if (blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
            var tmp = blend ? null : new Float32Array(W * S.rows * 4);
            for (var s0 = 0; s0 < n; s0 += spd) {
              for (var r0 = 0; r0 < S.rows; r0 += rpd) {
                var r1 = Math.min(S.rows, r0 + rpd);
                if (!blend) { gl.clear(gl.COLOR_BUFFER_BIT); }
                draw(r0, r1, s0, Math.min(n, s0 + spd), n, bounce);
                if (!blend) {
                  gl.readPixels(0, 0, W, S.rows, gl.RGBA, gl.FLOAT, tmp);
                  for (var q = r0 * W * 4; q < r1 * W * 4; q += 4) { acc[q] += tmp[q]; }
                } else {
                  sync();
                }
                if (lost) { throw new Error("context lost"); }
                if (performance.now() - t0 > ms) { return null; }
              }
            }
            gl.disable(gl.BLEND);
            var res = acc;
            if (!res) { res = new Float32Array(W * S.rows * 4); gl.readPixels(0, 0, W, S.rows, gl.RGBA, gl.FLOAT, res); }
            if (lost || gl.isContextLost()) { throw new Error("context lost"); }
            var E = new Float32Array(count);
            for (var k = 0; k < count; k++) { E[k] = Math.PI * res[k * 4] / n; }
            info.ms += Math.round(performance.now() - t0);
            return { E: E, n: n, rate: rate };
          } finally { gl.disable(gl.BLEND); S.free(); }
        },
        done: function () {
          try { var lx = gl.getExtension("WEBGL_lose_context"); if (lx) { lx.loseContext(); } } catch (e) { /* gone either way */ }
        }
      };
    } catch (e) {
      return { err: String(e && e.message || e), renderer: info.renderer };
    }
  }
  function bakeLight(D) {
    var t0 = performance.now();
    Object.keys((D && D.bakeK) || {}).forEach(function (k) { BK[k] = D.bakeK[k]; });
    try {
      var tiles = D.tiles || {}, insts = D.insts || [];
      SUBDIV = 0;
      var defs0 = {}, X0 = roomExtras(D);
      var ts = new TriSet(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      var M = new THREE.Matrix4(), v3 = new THREE.Vector3();
      insts.forEach(function (it, i) {
        var src = it.p ? i : it.s;
        if (defs0[src] === undefined) { defs0[src] = rowsOf(D, src).length ? liveDef(rowsOf(D, src), tiles) : null; }
        M.fromArray(it.m);
        bakeList(defs0[src], X0[i]).forEach(function (item) {
          var ud = item.mat.userData || {}, flag = (item.mv >= 0 ? 1 : 0) | (ud.glass || ud.glow ? 2 : 0);
          var alb = albedoOf(item.mat, item.hex), g = geoOf(item), p = g.attributes.position, ix = g.index;
          var cnt = ix ? ix.count : p.count, w = [];
          for (var j = 0; j < cnt; j++) {
            var a = ix ? ix.getX(j) : j;
            v3.set(p.getX(a), p.getY(a), p.getZ(a)).applyMatrix4(M);
            w.push(v3.x, v3.y, v3.z);
            if (!(flag & 2)) {
              lo = [Math.min(lo[0], v3.x), Math.min(lo[1], v3.y), Math.min(lo[2], v3.z)];
              hi = [Math.max(hi[0], v3.x), Math.max(hi[1], v3.y), Math.max(hi[2], v3.z)];
            }
            if (w.length === 9) { ts.add(w[0], w[1], w[2], w[3], w[4], w[5], w[6], w[7], w[8], flag, alb); w = []; }
          }
        });
      });
      if (!ts.n || !isFinite(lo[0])) { return { _err: "nothing to bake" }; }
      var B = buildBVH(ts);
      var G = BK.grid, defsR, XR, lists, count;
      for (;;) {
        SUBDIV = G;
        defsR = {}; XR = roomExtras(D); lists = []; count = 0;
        insts.forEach(function (it, i) {
          var src = it.p ? i : it.s;
          if (defsR[src] === undefined) { defsR[src] = rowsOf(D, src).length ? liveDef(rowsOf(D, src), tiles) : null; }
          var l = bakeList(defsR[src], XR[i]);
          l.def = defsR[src];
          lists[i] = l;
          l.forEach(function (item) { count += geoOf(item).attributes.position.count; });
        });
        SUBDIV = 0;
        if (count <= BK.maxVerts || G >= 400) { break; }
        G = Math.round(G * Math.sqrt(count / BK.maxVerts) + 10);
      }
      var hv = null;
      (D.views || []).forEach(function (v) { if (v.id === "hero") { hv = v; } });
      var dir = hv && hv.dir ? hv.dir : [0.45, -0.78, 0.43];
      var fx = dir[0], fy = dir[1], fl = Math.sqrt(fx * fx + fy * fy) || 1;
      fx /= fl; fy /= fl;
      var kx = fx * LP.kf - fy * LP.ks, ky = fy * LP.kf + fx * LP.ks, kz = LP.ku, kl = Math.sqrt(kx * kx + ky * ky + kz * kz);
      kx /= kl; ky /= kl; kz /= kl;
      var ctr = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
      var rad = Math.max(400, Math.sqrt(Math.pow(hi[0] - lo[0], 2) + Math.pow(hi[1] - lo[1], 2) + Math.pow(hi[2] - lo[2], 2)) / 2);
      var lamp = [], kf = frameOf(kx, ky, kz), side = rad * 1.6, kn = BK.keyLive ? 0 : Math.max(1, Math.round(Math.sqrt(BK.nKey)));
      for (var a = 0; a < kn; a++) {
        for (var b = 0; b < kn; b++) {
          var u = ((a + 0.5) / kn - 0.5) * side, w2 = ((b + 0.5) / kn - 0.5) * side;
          lamp.push([ctr[0] + kx * rad * 4 + kf[0] * u + kf[3] * w2, ctr[1] + ky * rad * 4 + kf[1] * u + kf[4] * w2,
                     ctr[2] + kz * rad * 4 + kf[2] * u + kf[5] * w2]);
        }
      }
      var HF = hemi(16), HFL = hemi(BK.nFloor || 16), H = null, nS = 0;
      var GP = null, GI = null;
      if (D.gpuBake && !lamp.length) {
        GP = gpuBaker(B);
        if (GP.err) { GI = { err: GP.err, renderer: GP.renderer || "" }; GP = null; } else { GI = { renderer: GP.info.renderer }; }
      }
      function gpuOff(why) {
        GI.err = why;
        try { GP.done(); } catch (e) { /* gone either way */ }
        GP = null;
      }
      var floorE = null, FG = null;
      function floorAt(x, y) {
        if (!FG) { return 0; }
        var i = Math.floor((x - FG.x0) / FG.c), j = Math.floor((y - FG.y0) / FG.c);
        if (i < 0 || j < 0 || i >= FG.w || j >= FG.h) { return FG.open; }
        return floorE[j * FG.w + i];
      }
      function light(px, py, pz, nx, ny, nz, skip, pat, bounce) {
        var ox = px + nx * 0.6, oy = py + ny * 0.6, oz = pz + nz * 0.6, f = frameOf(nx, ny, nz), sum = 0;
        for (var s = 0; s < pat.length; s++) {
          var h = pat[s];
          var dx = f[0] * h[0] + f[3] * h[1] + nx * h[2], dy = f[1] * h[0] + f[4] * h[1] + ny * h[2], dz = f[2] * h[0] + f[5] * h[1] + nz * h[2];
          var tr = trace(B, ox, oy, oz, dx, dy, dz, 1e9, skip, !bounce);
          if (tr >= 0) {
            if (bounce) { sum += B.R[tr]; }
          } else if (dz >= 0) {
            sum += BK.sky * (0.65 + 0.35 * dz);
          } else if (oz > 0) {
            var t = -oz / dz;
            sum += BK.floor * floorAt(ox + dx * t, oy + dy * t) / Math.PI;
          }
        }
        var E = Math.PI * sum / pat.length, k = 0;
        for (var q = 0; q < lamp.length; q++) {
          var lx = lamp[q][0] - ox, ly = lamp[q][1] - oy, lz = lamp[q][2] - oz, ll = Math.sqrt(lx * lx + ly * ly + lz * lz);
          lx /= ll; ly /= ll; lz /= ll;
          var c = nx * lx + ny * ly + nz * lz;
          if (c <= 0) { continue; }
          if (trace(B, ox, oy, oz, lx, ly, lz, ll, skip, true) < 0) { k += c; }
        }
        return lamp.length ? E + BK.key * k / lamp.length : E;
      }
      var c0 = BK.fcell, pad = BK.fpad;
      FG = { x0: lo[0] - pad, y0: lo[1] - pad, c: c0, w: Math.ceil((hi[0] - lo[0] + 2 * pad) / c0), h: Math.ceil((hi[1] - lo[1] + 2 * pad) / c0), open: 0 };
      if (FG.w * FG.h > 90000) { FG.c = c0 = Math.ceil(Math.sqrt((hi[0] - lo[0] + 2 * pad) * (hi[1] - lo[1] + 2 * pad) / 90000)); FG.w = Math.ceil((hi[0] - lo[0] + 2 * pad) / c0); FG.h = Math.ceil((hi[1] - lo[1] + 2 * pad) / c0); }
      var keyUp = 0;
      lamp.forEach(function (l) {
        var lx = l[0] - ctr[0], ly = l[1] - ctr[1], lz = l[2] - 0, ll = Math.sqrt(lx * lx + ly * ly + lz * lz);
        keyUp += Math.max(0, lz / ll);
      });
      FG.open = Math.PI * BK.sky * (0.65 + 0.35 * (2 / 3)) + (lamp.length ? BK.key * keyUp / lamp.length : 0);
      floorE = new Float32Array(FG.w * FG.h);
      var fGPU = false;
      if (GP) {
        try {
          var fc = FG.w * FG.h, fp = new Float32Array(fc * 8);
          for (var gj = 0; gj < FG.h; gj++) {
            for (var gi = 0; gi < FG.w; gi++) {
              var gk = (gj * FG.w + gi) * 8;
              fp[gk] = FG.x0 + (gi + 0.5) * c0; fp[gk + 1] = FG.y0 + (gj + 0.5) * c0; fp[gk + 2] = 0.3; fp[gk + 3] = 2; fp[gk + 6] = 1;
            }
          }
          var g1 = GP.light(fp, fc, BK.gpuFix ? BK.gpuFix[0] : { min: (BK.nFloor || 16) + 1, max: BK.gpuFloor }, false, BK.ms * BK.gpuShare1);
          if (g1 && g1.E) { floorE.set(g1.E); fGPU = true; GI.n1 = g1.n; GI.rate = Math.round(g1.rate); }
          else if (g1 && g1.short) { gpuOff("fewer floor rays than the CPU in its time (" + Math.round(g1.rate) + " rays/ms)"); }
          else { gpuOff("floor pass over time"); }
        } catch (e) { gpuOff("floor: " + (e && e.message || e)); }
      }
      if (!fGPU) {
        for (var fj = 0; fj < FG.h; fj++) {
          for (var fi = 0; fi < FG.w; fi++) {
            floorE[fj * FG.w + fi] = light(FG.x0 + (fi + 0.5) * c0, FG.y0 + (fj + 0.5) * c0, 0.3, 0, 0, 1, 2, HFL, false);
          }
        }
      }
      if (BK.keyLive) {
        var fs = new Float32Array(floorE.length);
        for (var sj = 0; sj < FG.h; sj++) {
          for (var si = 0; si < FG.w; si++) {
            var sum3 = 0, n3c = 0;
            for (var dj = -1; dj <= 1; dj++) {
              for (var di = -1; di <= 1; di++) {
                var ui = si + di, uj = sj + dj;
                if (ui >= 0 && uj >= 0 && ui < FG.w && uj < FG.h) { sum3 += floorE[uj * FG.w + ui]; n3c++; }
              }
            }
            fs[sj * FG.w + si] = sum3 / n3c;
          }
        }
        floorE = fs;
      }
      var V = B.V, A = B.A, rGPU = false;
      if (GP) {
        try {
          GP.floor(FG, floorE);
          var tp = new Float32Array(B.n * 8), tok = new Uint8Array(B.n);
          for (var gt = 0; gt < B.n; gt++) {
            if (B.F[gt] & 2) { continue; }
            var gv = gt * 9;
            var ax1 = V[gv + 3] - V[gv], ay1 = V[gv + 4] - V[gv + 1], az1 = V[gv + 5] - V[gv + 2];
            var bx1 = V[gv + 6] - V[gv], by1 = V[gv + 7] - V[gv + 1], bz1 = V[gv + 8] - V[gv + 2];
            var cx1 = ay1 * bz1 - az1 * by1, cy1 = az1 * bx1 - ax1 * bz1, cz1 = ax1 * by1 - ay1 * bx1, cl1 = Math.sqrt(cx1 * cx1 + cy1 * cy1 + cz1 * cz1);
            if (cl1 < 1e-9) { continue; }
            var go = gt * 8;
            tp[go] = (V[gv] + V[gv + 3] + V[gv + 6]) / 3; tp[go + 1] = (V[gv + 1] + V[gv + 4] + V[gv + 7]) / 3;
            tp[go + 2] = (V[gv + 2] + V[gv + 5] + V[gv + 8]) / 3; tp[go + 3] = 2;
            tp[go + 4] = cx1 / cl1; tp[go + 5] = cy1 / cl1; tp[go + 6] = cz1 / cl1;
            tok[gt] = 1;
          }
          var g2 = GP.light(tp, B.n, BK.gpuFix ? BK.gpuFix[1] : { min: HF.length + 1, max: BK.gpuTri }, false, BK.ms * BK.gpuShare2);
          if (g2 && g2.E) {
            for (var rt = 0; rt < B.n; rt++) { B.R[rt] = tok[rt] ? A[rt] * g2.E[rt] / Math.PI : 0; }
            rGPU = true; GI.n2 = g2.n;
            if (BK.gpuB2) {
              GP.tris();
              var g2b = GP.light(tp, B.n, g2.n, true, BK.ms * BK.gpuShare2);
              if (g2b && g2b.E) {
                for (var rb = 0; rb < B.n; rb++) { B.R[rb] = tok[rb] ? A[rb] * g2b.E[rb] / Math.PI : 0; }
                GI.b2 = 1;
              }
            }
            GP.tris();
          } else if (g2 && g2.short) { gpuOff("fewer board rays than the CPU in its time (" + Math.round(g2.rate) + " rays/ms)"); }
          else { gpuOff("board pass over time"); }
        } catch (e) { gpuOff("boards: " + (e && e.message || e)); }
      }
      for (var t = 0; t < B.n && !rGPU; t++) {
        if (B.F[t] & 2) { B.R[t] = 0; continue; }
        var vb = t * 9;
        var e1x = V[vb + 3] - V[vb], e1y = V[vb + 4] - V[vb + 1], e1z = V[vb + 5] - V[vb + 2];
        var e2x = V[vb + 6] - V[vb], e2y = V[vb + 7] - V[vb + 1], e2z = V[vb + 8] - V[vb + 2];
        var nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x, nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (nl < 1e-9) { B.R[t] = 0; continue; }
        B.R[t] = A[t] * light((V[vb] + V[vb + 3] + V[vb + 6]) / 3, (V[vb + 1] + V[vb + 4] + V[vb + 7]) / 3, (V[vb + 2] + V[vb + 5] + V[vb + 8]) / 3,
                              nx / nl, ny / nl, nz / nl, 2, HF, false) / Math.PI;
      }
      var trial = 0, tT = performance.now(), stepT = Math.max(1, Math.floor(B.n / 400));
      for (var tt = 0; tt < B.n; tt += stepT) {
        if (B.F[tt] & 2) { continue; }
        var tv = tt * 9;
        var a1 = V[tv + 3] - V[tv], a2 = V[tv + 4] - V[tv + 1], a3 = V[tv + 5] - V[tv + 2];
        var b1 = V[tv + 6] - V[tv], b2 = V[tv + 7] - V[tv + 1], b3 = V[tv + 8] - V[tv + 2];
        var qx2 = a2 * b3 - a3 * b2, qy2 = a3 * b1 - a1 * b3, qz2 = a1 * b2 - a2 * b1, ql = Math.sqrt(qx2 * qx2 + qy2 * qy2 + qz2 * qz2);
        if (ql < 1e-9) { continue; }
        light((V[tv] + V[tv + 3] + V[tv + 6]) / 3, (V[tv + 1] + V[tv + 4] + V[tv + 7]) / 3, (V[tv + 2] + V[tv + 5] + V[tv + 8]) / 3,
              qx2 / ql, qy2 / ql, qz2 / ql, 3, HF, true);
        trial += HF.length;
      }
      var tPre = performance.now(), rate = trial / Math.max(1, tPre - tT);
      var left = t0 + BK.ms - tPre;
      nS = Math.floor(Math.min(BK.rays / Math.max(1, count), left * 0.85 * rate / Math.max(1, count)) - lamp.length);
      nS = Math.max(8, Math.min(BK.nSky, nS));
      H = hemi(nS);
      function refOf(Hp) {
        var sum = 0;
        Hp.forEach(function (h) {
          var f = frameOf(fx, fy, 0), dx = f[0] * h[0] + f[3] * h[1] + fx * h[2], dz = f[2] * h[0] + f[5] * h[1];
          sum += dz >= 0 ? BK.sky * (0.65 + 0.35 * dz) : BK.floor * FG.open / Math.PI;
        });
        var k = 0;
        lamp.forEach(function (l) {
          var lx = l[0] - ctr[0], ly = l[1] - ctr[1], lz = l[2] - ctr[2], ll = Math.sqrt(lx * lx + ly * ly + lz * lz);
          k += Math.max(0, (fx * lx + fy * ly) / ll);
        });
        return Math.PI * sum / Hp.length + (lamp.length ? BK.key * k / lamp.length : 0);
      }
      var ref = refOf(H);
      var outI = [], outN = [], nrm = new THREE.Matrix3(), p3 = new THREE.Vector3(), n3 = new THREE.Vector3(), deadline = t0 + BK.ms;
      function seat(md, Mo, No) {
        var skip = 3;
        if (md) {
          var outF = md.n && n3.x * md.n[0] + n3.y * md.n[1] + n3.z * md.n[2] > 0.5;
          if (outF && md.lo && md.hi) {
            var fa = md.ax === 0 ? p3.x : (md.ax === 1 ? p3.y : p3.z);
            var fp = md.s > 0 ? md.hi[md.ax] : md.lo[md.ax];
            if ((fa - fp) * md.s < -1.5) { outF = false; }
          }
          if ((outF && !md.inside) || !Mo) { skip = 2; } else { p3.applyMatrix4(Mo); n3.applyMatrix3(No); }
        }
        return skip;
      }
      var E3 = null, ref3 = ref;
      if (GP) {
        try {
          var P3 = new Float32Array(count * 8), kc = 0;
          for (var gi3 = 0; gi3 < insts.length; gi3++) {
            var lst = lists[gi3] || [];
            if (!lst.length) { continue; }
            M.fromArray(insts[gi3].m);
            nrm.getNormalMatrix(M);
            var gdef = lst.def;
            lst.forEach(function (item) {
              var ud = item.mat.userData || {}, g = item.geo, pp = g.attributes.position, nn = g.attributes.normal;
              var flat = ud.glass || ud.glow, md = item.mv >= 0 && gdef ? gdef.movers[item.mv] : null;
              var Mo = md ? openMatrix(md) : null, No = Mo ? new THREE.Matrix3().getNormalMatrix(Mo) : null;
              for (var vi = 0; vi < pp.count; vi++, kc++) {
                var ko = kc * 8;
                if (flat) { P3[ko + 3] = 2; P3[ko + 6] = 1; continue; }
                p3.set(pp.getX(vi), pp.getY(vi), pp.getZ(vi));
                n3.set(nn.getX(vi), nn.getY(vi), nn.getZ(vi));
                var sk = seat(md, Mo, No);
                p3.applyMatrix4(M);
                n3.applyMatrix3(nrm).normalize();
                P3[ko] = p3.x; P3[ko + 1] = p3.y; P3[ko + 2] = p3.z; P3[ko + 3] = sk;
                P3[ko + 4] = n3.x; P3[ko + 5] = n3.y; P3[ko + 6] = n3.z;
              }
            });
          }
          if (kc !== count) { throw new Error("points " + kc + " of " + count); }
          var g3 = GP.light(P3, count, BK.gpuFix ? BK.gpuFix[2] : { min: nS + 1, max: BK.gpuMax }, true, (deadline - performance.now()) * 0.7);
          if (g3 && g3.E) { E3 = g3.E; GI.n3 = g3.n; ref3 = refOf(hemi(g3.n)); }
          else if (g3 && g3.short) { gpuOff("fewer point rays than the CPU in its time (" + Math.round(g3.rate) + " rays/ms)"); }
          else { gpuOff("point pass over time"); }
        } catch (e) { gpuOff("points: " + (e && e.message || e)); }
        if (GP) { GP.done(); GI.ms = GP.info.ms; GI.draws = GP.info.draws; }
        if (!E3) {
          nS = Math.max(8, Math.min(nS, Math.floor((deadline - performance.now()) * 0.85 * rate / Math.max(1, count))));
          H = hemi(nS);
          ref = ref3 = refOf(H);
        }
      }
      for (var ii = 0, k3 = 0; ii < insts.length; ii++) {
        var it2 = insts[ii], l2 = lists[ii] || [], total = 0;
        l2.forEach(function (item) { total += item.geo.attributes.position.count; });
        outN.push(total);
        if (!total) { outI.push(null); continue; }
        if (!E3 && performance.now() > deadline) { return { _err: "out of time", _ms: Math.round(performance.now() - t0), _gpu: GI }; }
        M.fromArray(it2.m);
        nrm.getNormalMatrix(M);
        var bytes = new Uint8Array(total), o = 0, def2 = l2.def;
        l2.forEach(function (item) {
          var ud = item.mat.userData || {}, g = item.geo, pp = g.attributes.position, nn = g.attributes.normal;
          var flat = ud.glass || ud.glow, md = item.mv >= 0 && def2 ? def2.movers[item.mv] : null;
          var Mo = md ? openMatrix(md) : null, No = Mo ? new THREE.Matrix3().getNormalMatrix(Mo) : null;
          for (var vi = 0; vi < pp.count; vi++, o++, k3++) {
            if (flat) { bytes[o] = Math.round(255 / BK.max); continue; }
            var E;
            if (E3) {
              E = E3[k3] / ref3;
            } else {
              p3.set(pp.getX(vi), pp.getY(vi), pp.getZ(vi));
              n3.set(nn.getX(vi), nn.getY(vi), nn.getZ(vi));
              var skip = seat(md, Mo, No);
              p3.applyMatrix4(M);
              n3.applyMatrix3(nrm).normalize();
              E = light(p3.x, p3.y, p3.z, n3.x, n3.y, n3.z, skip, H, true) / ref;
            }
            bytes[o] = Math.max(0, Math.min(255, Math.round(E / BK.max * 255)));
          }
        });
        outI.push(b64(bytes));
      }
      var fb = new Uint8Array(FG.w * FG.h);
      for (var q = 0; q < fb.length; q++) { fb[q] = Math.max(0, Math.min(255, Math.round(floorE[q] / FG.open * 255))); }
      return { v: lamp.length ? 1 : 2, g: G, max: BK.max, n: outN, i: outI,
               f: { x0: Math.round(FG.x0), y0: Math.round(FG.y0), c: FG.c, w: FG.w, h: FG.h, d: b64(fb) },
               _ms: Math.round(performance.now() - t0), _pre: Math.round(tPre - t0), _verts: count, _tris: B.n,
               _rays: E3 ? GI.n3 : nS + lamp.length, _gpu: GI };
    } catch (e) {
      SUBDIV = 0;
      return { _err: "bake: " + e, _ms: Math.round(performance.now() - t0) };
    }
  }
  function openMatrix(md) {
    if (md.pair || md.foldOf !== undefined) { return null; }
    var piv = md.pivot || [0, 0, 0], m = new THREE.Matrix4();
    if (md.rot && md.axis) {
      m.makeTranslation(piv[0], piv[1], piv[2])
        .multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(md.axis[0], md.axis[1], md.axis[2]).normalize(),
                                                     md.sign * md.ang * Math.PI / 180))
        .multiply(new THREE.Matrix4().makeTranslation(-piv[0], -piv[1], -piv[2]));
      return m;
    }
    if (md.dir && md.dist) { return m.makeTranslation(md.dir[0] * md.dist, md.dir[1] * md.dist, md.dir[2] * md.dist); }
    return null;
  }
  function b64(bytes) {
    var s = "", CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH) { s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH)); }
    return btoa(s);
  }
  function unb64(s) {
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) { out[i] = bin.charCodeAt(i); }
    return out;
  }
  function readBake(D) {
    var bk = D && D.bake;
    if (!bk || (bk.v !== 1 && bk.v !== 2) || !bk.g || !Array.isArray(bk.n) || !Array.isArray(bk.i)) { return null; }
    try {
      var arrs = bk.i.map(function (s) { return s ? unb64(s) : null; });
      var floor = null;
      if (bk.f && bk.f.d) { floor = { x0: bk.f.x0, y0: bk.f.y0, c: bk.f.c, w: bk.f.w, h: bk.f.h, d: unb64(bk.f.d) }; }
      return { g: bk.g, max: bk.max || BK.max, n: bk.n, a: arrs, floor: floor, liveKey: bk.v === 2 };
    } catch (e) { return null; }
  }
  function withLight(geo, bytes, off, max) {
    var g = new THREE.BufferGeometry(), n = geo.attributes.position.count, c = new Float32Array(n * 3);
    Object.keys(geo.attributes).forEach(function (k) { g.setAttribute(k, geo.attributes[k]); });
    if (geo.index) { g.setIndex(geo.index); }
    for (var i = 0; i < n; i++) {
      var f = bytes ? bytes[off + i] / 255 * max : 1;
      c[i * 3] = f; c[i * 3 + 1] = f; c[i * 3 + 2] = f;
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    return g;
  }
  var LIVE = { fov: 35, dimTo: 1, swing: 84, flap: 76, drop: 80, rise: 650, come: 280 };
  var REST_ASPECT = 1.4;
  function instPts(D) {
    var out = [], cache = {};
    (D.insts || []).forEach(function (it, i) {
      var src = it.p ? i : it.s;
      if (cache[src] === undefined) {
        var rows = D.insts[src] && D.insts[src].p, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
        (rows || []).forEach(function (r) {
          if (r[3] - r[0] < 0.5 || r[4] - r[1] < 0.5 || r[5] - r[2] < 0.5) { return; }
          for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], r[k]); hi[k] = Math.max(hi[k], r[k + 3]); }
        });
        cache[src] = isFinite(lo[0]) ? [lo, hi] : null;
      }
      var lh = cache[src];
      if (!lh) { out[i] = null; return; }
      var m = new THREE.Matrix4().fromArray(it.m), pts = [];
      [0, 1].forEach(function (a) { [0, 1].forEach(function (b) { [0, 1].forEach(function (c) {
        pts.push(new THREE.Vector3(lh[a][0], lh[b][1], lh[c][2]).applyMatrix4(m));
      }); }); });
      out[i] = pts;
    });
    return out;
  }
  function restCamera(D, viewId, aspect) {
    var id = viewId || "hero", v = null, list = null;
    (D.views || []).forEach(function (x) { if (x.id === id) { v = x; } });
    if (/^line\d+$/.test(id)) {
      list = D.lines && D.lines[+id.slice(4)];
      if (!list || !list.length) { list = null; }
      if (!v) { (D.views || []).forEach(function (x) { if (x.id === "hero") { v = x; } }); }
    }
    var per = instPts(D), pts = [];
    (list || per.map(function (p, i) { return i; })).forEach(function (j) { if (per[j]) { pts.push.apply(pts, per[j]); } });
    if (!pts.length) { per.forEach(function (p) { if (p) { pts.push.apply(pts, p); } }); }
    if (!pts.length) { return null; }
    var dir = v && v.dir ? v.dir : [0.45, -0.78, 0.43];
    var tmp = new THREE.PerspectiveCamera(LIVE.fov, REST_ASPECT, 20, 400000);
    tmp.up.set(0, 0, 1);
    var d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
    var c = fitPersp(tmp, pts, d, list ? 0.8 : 0.88);
    return { pos: [tmp.position.x, tmp.position.y, tmp.position.z], target: [c.x, c.y, c.z], up: [0, 0, 1],
             fov: LIVE.fov, aspect: aspect || REST_ASPECT };
  }
  function easeIO(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function dimmable(m, dim, clay) {
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uDim = dim;
      sh.uniforms.uClay = clay;
      sh.fragmentShader = "uniform float uDim;\nuniform vec3 uClay;\n" + sh.fragmentShader.replace(
        "gl_FragColor = vec4( outgoingLight, diffuseColor.a );",
        "gl_FragColor = vec4( mix( outgoingLight, uClay, uDim * 0.6 ), diffuseColor.a );");
      if (REAL) {
        sh.vertexShader = "attribute vec3 kq;\nattribute vec3 kh;\nvarying vec3 vKq;\nvarying vec3 vKh;\n" +
          sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vKq = kq; vKh = kh;");
        sh.fragmentShader = "varying vec3 vKq;\nvarying vec3 vKh;\nuniform mat3 normalMatrix;\n" +
          sh.fragmentShader.replace("#include <normal_fragment_maps>", [
            "#include <normal_fragment_maps>",
            "  if ( vKh.x + vKh.y + vKh.z > 0.01 ) {",
            "    vec3 kd = vKh - abs( vKq );",
            "    float kpx = max( length( fwidth( vKq ) ), 0.0001 );",
            "    float krr = max( 2.4, kpx * 1.25 );",
            "    vec3 kw = 1.0 - smoothstep( vec3( 0.0 ), vec3( krr ), kd );",
            "    vec3 kan = abs( normalize( cross( dFdx( vKq ), dFdy( vKq ) ) ) );",
            "    kw *= 1.0 - step( 0.5, kan );",
            "    float kfar = mix( 0.9, 0.42, clamp( ( kpx - 1.5 ) / 9.0, 0.0, 1.0 ) );",
            "    normal = normalize( normal + normalMatrix * ( sign( vKq ) * kw ) * kfar );",
            "  }"
          ].join("\n"));
      }
    };
    if (REAL) { m.extensions = { derivatives: true }; }
    m.customProgramCacheKey = function () { return REAL ? "kkdimR" : "kkdim"; };
  }
  function moverOf(b, bc) {
    var lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
    var sz = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
    var ax = sz[0] <= sz[1] && sz[0] <= sz[2] ? 0 : (sz[1] <= sz[2] ? 1 : 2);
    var c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
    return { kind: b.o, ax: ax, s: c[ax] >= bc[ax] ? 1 : -1, lo: lo, hi: hi, c: c, sz: sz, rlo: Infinity, rhi: -Infinity,
             cf: b.cf || "", fm: b.fm || null };
  }
  function pairMovers(movers) {
    var ck = null, lk = null;
    Object.keys(movers).forEach(function (k) {
      if (movers[k].cf === "C" && movers[k].fm) { ck = k; }
      if (movers[k].cf === "L") { lk = k; }
    });
    if (ck === null || lk === null) { return; }
    var c = movers[ck], l = movers[lk], f = c.fm;
    c.pair = { fold: f[2], swing: f[5], shift: [f[6], f[7]], leaf: lk };
    c.pivot = [f[3], f[4], c.c[2]];
    c.rot = true;
    l.foldOf = ck;
    l.pivot = [f[0], f[1], l.c[2]];
    l.rot = true;
  }
  function finishMover(m, blo, bhi) {
    var n = [0, 0, 0], k = m.kind, piv = m.c.slice(), wa = m.ax === 0 ? 1 : 0;
    n[m.ax] = m.s;
    m.n = n;
    piv[m.ax] = m.s > 0 ? m.hi[m.ax] : m.lo[m.ax];          // on the outer face
    if (m.ax === 2) { k = "dw"; }                            // a front lying flat: out it comes
    if (k === "dl" || k === "dr") {
      var right = [-n[1], n[0], 0];                          // the viewer's right, facing it
      piv[wa] = ((k === "dl") === (right[wa] > 0)) ? m.lo[wa] : m.hi[wa];
      m.axis = [0, 0, 1];
      m.ang = LIVE.swing;
    } else if (k === "dt" || k === "db") {
      piv[2] = k === "dt" ? m.hi[2] : m.lo[2];
      m.axis = [0, 0, 0];
      m.axis[wa] = 1;
      m.ang = k === "dt" ? LIVE.flap : LIVE.drop;
    }
    if (m.axis) {
      var d = [m.c[0] - piv[0], m.c[1] - piv[1], m.c[2] - piv[2]], a = m.axis;
      var t = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]];
      m.sign = t[0] * n[0] + t[1] * n[1] + t[2] * n[2] >= 0 ? 1 : -1;  // the free edge comes out, never in
      m.rot = true;
    } else if (k === "sl" || k === "sr") {
      m.dir = [0, 0, 0];
      m.dir[wa] = k === "sl" ? -1 : 1;
      m.dist = m.sz[wa] * 0.92;
    } else {
      var depth = Math.max(bhi[m.ax] - blo[m.ax], 100), run = isFinite(m.rlo) ? m.rhi - m.rlo : 0;
      m.dir = n.slice();
      m.dist = clamp(run > 60 ? run * 0.9 : depth * 0.55, 60, depth * 0.95);
    }
    m.pivot = piv;
    m.inside = m.kind === "iw";
  }
  function liveDef(rows, tiles) {
    var bs = [];
    (rows || []).forEach(function (r) {
      var b = unpack(r);
      if (b.x1 - b.x0 >= 0.5 && b.y1 - b.y0 >= 0.5 && b.z1 - b.z0 >= 0.5) { bs.push(b); }
    });
    if (!bs.length) { return null; }
    var lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    var blo = lo.slice(), bhi = hi.slice();
    bs.forEach(function (b) {
      var a = [b.x0, b.y0, b.z0], z = [b.x1, b.y1, b.z1];
      for (var k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], a[k]); hi[k] = Math.max(hi[k], z[k]);
        if (b.mv < 0 && !METAL_ROLE[b.r] && b.r !== "led" && b.r !== "own") { blo[k] = Math.min(blo[k], a[k]); bhi[k] = Math.max(bhi[k], z[k]); }
      }
    });
    if (!isFinite(blo[0])) { blo = lo.slice(); bhi = hi.slice(); }
    var bc = [(blo[0] + bhi[0]) / 2, (blo[1] + bhi[1]) / 2, (blo[2] + bhi[2]) / 2];
    var movers = {};
    bs.forEach(function (b) { if (b.o && b.mv >= 0) { movers[b.mv] = moverOf(b, bc); } });
    bs.forEach(function (b) {
      var m = b.mv >= 0 && !b.o ? movers[b.mv] : null;
      if (!m || b.r === "handle") { return; }
      var a = [b.x0, b.y0, b.z0][m.ax], z = [b.x1, b.y1, b.z1][m.ax];
      m.rlo = Math.min(m.rlo, a); m.rhi = Math.max(m.rhi, z);
    });
    Object.keys(movers).forEach(function (k) { finishMover(movers[k], blo, bhi); });
    pairMovers(movers);
    var buckets = {}, lines = {}, seams = {};
    var own = false;
    bs.forEach(function (b, bi) {
      if (b.s === "-") { if (own) { return; } }      // a piece of the shaped board before it (drawn itself if that could not be read)
      else { own = false; }
      var mv = movers[b.mv] ? b.mv : -1;
      var sx = b.x1 - b.x0, sy = b.y1 - b.y0, sz = b.z1 - b.z0;
      var front = FRONT[b.r] && !b.g;
      if (front && sx > 40 && sz > 40) {             // the reveal between two fronts
        b.x0 += REVEAL; b.x1 -= REVEAL; b.z0 += REVEAL; b.z1 -= REVEAL; sx -= 2 * REVEAL; sz -= 2 * REVEAL;
      }
      var get = function (key, hex, s) {
        var k2 = mv + "#" + key;
        if (!buckets[k2]) { buckets[k2] = new Bucket(plainMaterial(key, hex, s)); buckets[k2].mv = mv; buckets[k2].hex = hex; buckets[k2].fr = APART && mv >= 0 ? 1 : 0; }
        return buckets[k2];
      };
      var fr = APART && (FRONT[b.r] || b.r === "handle") ? 1 : 0;
      var mat = boardMaterial(b), key = mv + "|" + (fr ? "F|" : "") + matKey(b);
      if (!buckets[key]) { buckets[key] = new Bucket(mat); buckets[key].mv = mv; buckets[key].hex = b.c; buckets[key].fr = fr; }
      var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2;
      if (b.s && b.s !== "-") { own = addShape(buckets[key], b, mat.map ? tiles[b.t] : null, front && sx > 40 && sz > 40 ? REVEAL : 0, fills(bs, bi), front ? (seams[mv] || (seams[mv] = [])) : (lines[mv] || (lines[mv] = []))); if (own) { return; } }
      var pk = pointKind(b);
      if (pk) { addGeo(buckets[key], pointGeometry(b, pk, pointFacing(b, bc)), cx, cy, cz); }
      else { addBox(buckets[key], sx, sy, sz, cx, cy, cz, b, mat.map ? tiles[b.t] : null); }
      if (b.r === "appliance") { applianceLook(get, b); }
      if (b.g && b.alu && /^Door/.test(b.n)) {
        var fr = get("alu|" + b.alu, b.alu, [0.32, 0.8]);
        aluBars(b).forEach(function (q) { addBox(fr, q[0], q[1], q[2], q[3], q[4], q[5], null, null); });
      }
      if (!b.g && b.r !== "led" && !pk) {
        var arr = front ? (seams[mv] || (seams[mv] = [])) : (lines[mv] || (lines[mv] = []));
        addEdges(arr, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1);
      }
    });
    var def = { geos: [], lineGeos: [], movers: movers, lo: lo, hi: hi, blo: blo, bhi: bhi };
    Object.keys(buckets).forEach(function (k) {
      var bk = buckets[k];
      if (bk.n) { def.geos.push({ mv: bk.mv, geo: bucketGeo(bk), mat: bk.mat, hex: bk.hex, fr: bk.fr }); }
    });
    [[lines, false], [seams, true]].forEach(function (pair) {
      Object.keys(pair[0]).forEach(function (k) {
        var lg = new THREE.BufferGeometry();
        lg.setAttribute("position", new THREE.Float32BufferAttribute(pair[0][k], 3));
        def.lineGeos.push({ mv: +k, geo: lg, seam: pair[1] });
      });
    });
    return def;
  }
  function kkFridge(w, d, h) {
    var acc = { s: [], d: [], c: [], b: [] };
    var box = function (k, x, y, z, sx, sy, sz) {
      if (sx <= 0 || sy <= 0 || sz <= 0) { return; }
      var g = new THREE.BoxGeometry(sx, sy, sz);
      g.translate(x + sx / 2, y + sy / 2, z + sz / 2);
      acc[k].push(g);
    };
    var DT = 58, toe = 70, gap = 5, fz = Math.round((h - toe) * 0.33), top = h - 6, dw = (w - gap) / 2;
    box("d", 0, DT, 0, w, 4, h);                                       // dark behind the seams
    box("b", 0, DT + 4, 0, w, d - DT - 4, h);                          // the body, light grey: a black one read as a hole from behind
    box("d", 0, DT - 4, 0, w, 4, toe);                                 // the toe grille
    box("s", 0, 0, toe + gap, w, DT, fz - gap);                        // the freezer drawer
    box("s", 0, 0, toe + fz + gap, dw, DT, top - toe - fz - gap);      // the two doors
    box("s", dw + gap, 0, toe + fz + gap, dw, DT, top - toe - fz - gap);
    box("d", 18, 4, top, 70, 60, 14);                                  // the hinge caps
    box("d", w - 88, 4, top, 70, 60, 14);
    var bar = function (x, z0, z1) {                                   // a long pull on two standoffs
      var g = new THREE.CylinderGeometry(10, 10, z1 - z0, 14);
      g.rotateX(Math.PI / 2);
      g.translate(x, -48, (z0 + z1) / 2);
      acc.c.push(g);
      box("c", x - 7, -42, z0 + 40, 14, 42, 16);
      box("c", x - 7, -42, z1 - 56, 14, 42, 16);
    };
    var hz0 = toe + fz + gap + 110, hz1 = top - 130;
    if (hz1 - hz0 > 200) { bar(dw - 46, hz0, hz1); bar(dw + gap + 46, hz0, hz1); }
    var hb = new THREE.CylinderGeometry(10, 10, w * 0.62, 14);
    hb.rotateZ(Math.PI / 2);
    hb.translate(w / 2, -48, toe + fz - 70);
    acc.c.push(hb);
    box("c", w * 0.25, -42, toe + fz - 78, 16, 42, 16);
    box("c", w * 0.75 - 16, -42, toe + fz - 78, 16, 42, 16);
    var mats = { s: plainMaterial("x-fsteel", "#c9cdd2", [0.3, 0.86]), d: plainMaterial("x-fdark", "#2a2c30", [0.6, 0.2]), b: plainMaterial("x-fbody", "#b4b8bd", [0.55, 0.3]),
                 c: plainMaterial("x-fpull", "#eceef1", [0.18, 1.0]) };
    var grp = new THREE.Group();
    Object.keys(acc).forEach(function (k) {
      var pos = [], nor = [], its = [];
      acc[k].forEach(function (g0) {
        var g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal;
        its.push(["g", pos.length / 3, p.count]);
        for (var i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
        if (g !== g0) { g.dispose(); }
        g0.dispose();
      });
      if (!pos.length) { return; }
      var bg = new THREE.BufferGeometry();
      bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      bg.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      bg.userData = { it: its };
      var m = new THREE.Mesh(bg, mats[k]);
      m.castShadow = true;
      m.receiveShadow = true;
      grp.add(m);
    });
    return grp;
  }
  function recognize(D) {
    var mul = function (m, x, y, z) {
      return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
    };
    var HARD = { own: 1, handle: 1, hinge: 1, leg: 1, bracket: 1, catch: 1, gola: 1, gola_profile: 1, led: 1, drill: 1, slide: 1, shelf_pin: 1, rack: 1, track: 1 };
    var feats = (D.insts || []).map(function (it, i) {
      var rows = it.p || (D.insts[it.s] && D.insts[it.s].p) || [];
      var f = { i: i, boards: 0, doors: 0, glass: 0, drawers: 0, rails: 0, shelves: 0, open: 0, worktop: 0, appl: 0,
                kinds: Array.isArray(it.k) ? it.k : [] };
      var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      rows.forEach(function (r) {
        if (r[3] - r[0] < 0.5 || r[4] - r[1] < 0.5 || r[5] - r[2] < 0.5) { return; }
        var role = r[7] || "carcass", name = String(r[13] || "");
        if (role === "rail") { if (/^Wardrobe Rail/.test(name)) { f.rails++; } return; }
        if (HARD[role] || role === "drawer_box") { return; }
        f.boards++;
        for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], r[k]); hi[k] = Math.max(hi[k], r[k + 3]); }
        if (role === "door") { if (r[8]) { f.glass++; } else { f.doors++; } }
        else if (role === "drawer") { f.drawers++; }
        else if (role === "shelf") { f.shelves++; }
        else if (role === "worktop") { f.worktop++; }
        else if (role === "appliance") { f.appl++; }
        if (/^Open End/.test(name)) { f.open++; }
      });
      if (!f.boards) { return null; }
      var wl = [1e9, 1e9, 1e9], wh = [-1e9, -1e9, -1e9];
      [lo[0], hi[0]].forEach(function (x) { [lo[1], hi[1]].forEach(function (y) { [lo[2], hi[2]].forEach(function (z) {
        var p = mul(it.m, x, y, z);
        for (var k = 0; k < 3; k++) { wl[k] = Math.min(wl[k], p[k]); wh[k] = Math.max(wh[k], p[k]); }
      }); }); });
      f.w = hi[0] - lo[0]; f.d = hi[1] - lo[1]; f.h = hi[2] - lo[2];
      f.z0 = wl[2]; f.top = wh[2]; f.wl = wl; f.wh = wh;
      f.panel = f.boards <= 2;                        // a loose board: an end panel, a filler, a wall panel
      return f;
    });
    var HINT = [[/\btv\b|television/, "tv"], [/kitchen|pantry/, "kitchen"], [/shoe/, "shoe"],
                [/wardrobe|closet|cupboard|dresser\b/, "wardrobe"], [/vanit|basin/, "vanity"], [/dressing table|make.?up/, "dressing"], [/dressing room/, "wardrobe"],
                [/book|librar|shelf|shelv|display/, "library"]];
    var hintOf = function (name) {
      var s = String(name || "").toLowerCase();
      for (var k = 0; k < HINT.length; k++) { if (HINT[k][0].test(s)) { return HINT[k][1]; } }
      return "";
    };
    function lineKind(fs, name) {
      var box = fs.filter(function (f) { return !f.panel; }), hint = hintOf(name);
      if (!box.length) { return { kind: "plain", why: "loose boards only", sure: 1, hint: hint }; }
      var sum = function (fn) { var t = 0; box.forEach(function (f) { t += fn(f); }); return t; };
      var W = sum(function (f) { return f.w; });
      var share = function (test) { return sum(function (f) { return test(f) ? f.w : 0; }) / W; };
      var floorBox = function (f) { return f.z0 < 220; };
      var wet = box.some(function (f) { return f.kinds.length || f.worktop || f.appl; });
      var counter = share(function (f) { return floorBox(f) && f.top > 780 && f.top < 1000 && f.d > 470; });
      var hung = share(function (f) { return f.z0 > 1250 && f.h < 1300 && f.d < 480; });
      if (wet) { return { kind: "kitchen", why: "a sink, a hob, an oven or a worktop", sure: 1, hint: hint }; }
      var rails = sum(function (f) { return f.rails; });
      if (rails) { return { kind: "wardrobe", why: rails + " coat rail" + (rails > 1 ? "s" : ""), sure: 1, hint: hint }; }
      if (counter > 0.2 && hung > 0.15) { return { kind: "kitchen", why: "a counter-high run with a row hung over it", sure: 0.8, hint: hint }; }
      var deepCounter = share(function (f) { return floorBox(f) && f.top > 780 && f.top < 1000 && f.d >= 520; });
      if (deepCounter >= 0.3) { return { kind: "kitchen", why: "a counter-high run 52 cm deep or more", sure: 0.65, hint: hint }; }
      var tallDeep = share(function (f) { return floorBox(f) && f.top > 1750 && f.d > 470 && !f.open; });
      var overTall = share(function (f) { return f.z0 > 1750 && f.d > 470; });      // the top boxes over them
      if (tallDeep + overTall > 0.7 && tallDeep > 0.3) {
        return { kind: "wardrobe", why: "tall, deep and closed, to the ceiling", sure: 0.75, hint: hint };
      }
      var shallowTall = share(function (f) { return floorBox(f) && f.top > 900 && f.d < 400 && f.shelves >= 3 && f.doors > 0; });
      if (shallowTall > 0.6) { return { kind: "shoe", why: "shallow, shelf on shelf, behind doors", sure: hint === "shoe" ? 0.9 : 0.55, hint: hint }; }
      var openTall = share(function (f) { return f.open > 0 && f.top > 1400; });
      var openAny = share(function (f) { return f.open > 0; });
      var band = box.filter(function (f) { return f.h < 300 && f.z0 > 450 && f.top < 960 && f.d < 520; });
      if (band.length && band.length === box.length && W >= 800 && W <= 2100) {
        return { kind: "dressing", why: "a slim drawer band hung at table height", sure: 0.65, hint: hint };
      }
      var low = box.filter(function (f) { return f.top < 780 && f.h < 620 && f.d < 520 && !f.rails; });
      var lowW = 0, lx0 = 1e9, lx1 = -1e9, ly0 = 1e9, ly1 = -1e9;
      low.forEach(function (f) { lowW += f.w; lx0 = Math.min(lx0, f.wl[0]); lx1 = Math.max(lx1, f.wh[0]); ly0 = Math.min(ly0, f.wl[1]); ly1 = Math.max(ly1, f.wh[1]); });
      var run = low.length ? Math.max(lx1 - lx0, ly1 - ly0) : 0;
      var over = low.length ? box.filter(function (f) {            // boxes above the low run's middle third
        if (low.indexOf(f) >= 0 || f.z0 < 700) { return false; }
        var alongX = lx1 - lx0 >= ly1 - ly0, a0 = alongX ? lx0 : ly0, a1 = alongX ? lx1 : ly1, m0 = a0 + (a1 - a0) / 3, m1 = a1 - (a1 - a0) / 3;
        var b0 = alongX ? f.wl[0] : f.wl[1], b1 = alongX ? f.wh[0] : f.wh[1];
        return b1 > m0 + 50 && b0 < m1 - 50;
      }).length : 0;
      var slim = low.every(function (f) { return f.h < 280; }) && low.some(function (f) { return f.z0 > 500; });
      var hang = low.length && low.every(function (f) { return f.z0 > 230; });
      if (run >= 1150 && lowW / W > 0.45 && !over) {
        if (slim && run < 1900) { return { kind: "dressing", why: "a slim drawer band hung at table height", sure: 0.6, hint: hint }; }
        if (hang && run < 1450 && low.every(function (f) { return f.d > 380; })) {
          return { kind: "vanity", why: "a short deep unit hung off the floor", sure: 0.55, hint: hint };
        }
        return { kind: "tv", why: "a long low shallow body with free wall over its middle", sure: lowW / W > 0.7 ? 0.8 : 0.6, hint: hint,
                 low: low.map(function (f) { return f.i; }) };
      }
      if (hang && low.length === box.length && run < 1450) {
        return { kind: slim ? "dressing" : "vanity", why: "one small unit hung off the floor", sure: 0.5, hint: hint };
      }
      if (openTall > 0.35 || openAny > 0.6) { return { kind: "library", why: "open shelving", sure: 0.7, hint: hint }; }
      var glassy = share(function (f) { return f.glass > 0 && f.shelves > 0; });
      if (glassy > 0.5) { return { kind: "library", why: "shelves behind glass: a display", sure: 0.6, hint: hint }; }
      return { kind: "plain", why: "nothing it could only be", sure: 0.3, hint: hint };
    }
    var lines = D.lines && D.lines.length ? D.lines : [(D.insts || []).map(function (x, i) { return i; })];
    return lines.map(function (list, li) {
      var fs = (list || []).map(function (i) { return feats[i]; }).filter(Boolean);
      var r = lineKind(fs, (D.names || [])[li]);
      if (r.hint && r.hint !== r.kind && r.sure < 0.7) {
        var ok = { tv: !fs.some(function (f) { return f.rails; }), wardrobe: true, library: fs.some(function (f) { return f.open; }),
                   shoe: true, vanity: true, dressing: true, kitchen: true }[r.hint];
        if (ok) { r = { kind: r.hint, why: "its name, and the boards allow it (they said: " + r.why + ")", sure: 0.6, hint: r.hint, looked: r.kind }; }
      }
      return r;
    });
  }
  function atelier(D, S, ents, walls, R) {
    var A = D.atelier || {}, seed = 20261110;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var pick = function (a) { return a[Math.min(a.length - 1, Math.floor(rnd() * a.length))]; };
    var AXX = new THREE.Vector3(1, 0, 0), AXY = new THREE.Vector3(0, 1, 0), AXZ = new THREE.Vector3(0, 0, 1);
    function turn(axis, ang, px, py, pz) {
      return new THREE.Matrix4().makeTranslation(px, py, pz)
        .multiply(new THREE.Matrix4().makeRotationAxis(axis, ang))
        .multiply(new THREE.Matrix4().makeTranslation(-px, -py, -pz));
    }
    function bright(hex) { var c = new THREE.Color(hex); return (c.r + c.g + c.b) / 3; }
    function Merge() { this.pos = []; this.nor = []; this.col = []; this.n = 0; this.it = []; }
    Merge.prototype.add = function (geo, mat, hex) {
      var g = geo.index ? geo.toNonIndexed() : geo;
      if (mat) { g.applyMatrix4(mat); }
      var p = g.attributes.position, nn = g.attributes.normal, vc = g.attributes.color, c = lin(hex || "#ffffff");
      for (var i = 0; i < p.count; i++) {
        this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
        this.nor.push(nn.getX(i), nn.getY(i), nn.getZ(i));
        if (vc) { this.col.push(vc.getX(i), vc.getY(i), vc.getZ(i)); } else { this.col.push(c.r, c.g, c.b); }
      }
      this.it.push(["g", this.n, p.count]);
      this.n += p.count;
      BUDGET -= p.count / 36;
      if (g !== geo) { g.dispose(); }
      geo.dispose();
    };
    var BUDGET = (D.insts || []).length > 90 ? 1400 : 2800;
    var hung = 0;                                   // garments on the rails (the page's atelier() tells it)
    var RAIL_BUDGET = BUDGET;
    Merge.prototype.box = function (x0, y0, z0, sx, sy, sz, hex, rot) {
      if (sx <= 0 || sy <= 0 || sz <= 0) { return; }
      var m = new THREE.Matrix4().makeTranslation(x0 + sx / 2, y0 + sy / 2, z0 + sz / 2);
      if (rot) { m.premultiply(rot); }
      this.add(new THREE.BoxGeometry(sx, sy, sz), m, hex);
    };
    Merge.prototype.lathe = function (rings, x, y, z, k, hex, seg) {
      var pts = rings.map(function (r) { return new THREE.Vector2(r[0] * k, r[1] * k); });
      var g = new THREE.LatheGeometry(pts, seg || 24);
      g.rotateX(Math.PI / 2);
      this.add(g, new THREE.Matrix4().makeTranslation(x, y, z), hex);
    };
    Merge.prototype.mesh = function (mat) {
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
      g.userData = { it: this.it };
      return new THREE.Mesh(g, mat);
    };
    function Glow() { this.pos = []; this.uv = []; this.col = []; this.n = 0; }
    Glow.prototype.quad = function (a, b, c, d, k) {     // uv (0,0) (1,0) (1,1) (0,1)
      var P = [a, b, c, a, c, d], U = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
      for (var i = 0; i < 6; i++) {
        this.pos.push(P[i][0], P[i][1], P[i][2]);
        this.uv.push(U[i][0], U[i][1]);
        this.col.push(k, k, k);
      }
      this.n += 6;
    };
    Glow.prototype.mesh = function (mat) {
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
      g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
      return new THREE.Mesh(g, mat);
    };
    function cellsOf(rows) {
      var bs = [], fronts = [];
      rows.forEach(function (r) {
        var b = unpack(r);
        if (b.x1 - b.x0 < 0.5 || b.y1 - b.y0 < 0.5 || b.z1 - b.z0 < 0.5) { return; }
        if (b.r === "door" || b.r === "drawer") { fronts.push(b); return; }
        if (b.r === "carcass" || b.r === "back" || b.r === "shelf") { bs.push(b); }
      });
      if (bs.length < 4) { return []; }
      var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      bs.forEach(function (b) {
        lo = [Math.min(lo[0], b.x0), Math.min(lo[1], b.y0), Math.min(lo[2], b.z0)];
        hi = [Math.max(hi[0], b.x1), Math.max(hi[1], b.y1), Math.max(hi[2], b.z1)];
      });
      if (hi[1] - lo[1] < 200) { return []; }
      var ym = lo[1] + (hi[1] - lo[1]) * 0.45;
      var solid = bs.filter(function (b) { return b.y0 <= ym && b.y1 >= ym; });
      var backs = bs.filter(function (b) { return b.r === "back" && b.y1 - b.y0 <= 40; });
      if (!backs.length) { return []; }
      var yb = Math.min.apply(null, backs.map(function (b) { return b.y0; }));
      var cuts = function (a, z) {
        var v = [];
        solid.forEach(function (b) { v.push(b[a], b[z]); });
        v.sort(function (p, q) { return p - q; });
        return v.filter(function (x, i) { return !i || x - v[i - 1] > 0.5; });
      };
      var xs = cuts("x0", "x1"), zs = cuts("z0", "z1"), nx = xs.length - 1, nz = zs.length - 1;
      if (nx < 1 || nz < 1) { return []; }
      var full = [], seen = [], out = [];
      for (var k = 0; k < nz; k++) {
        for (var i = 0; i < nx; i++) {
          var cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[k] + zs[k + 1]) / 2;
          full[k * nx + i] = solid.some(function (b) { return b.x0 <= cx && cx <= b.x1 && b.z0 <= cz && cz <= b.z1; });
        }
      }
      for (var s = 0; s < nx * nz; s++) {
        if (full[s] || seen[s]) { continue; }
        var q = [s], box = [1e9, -1e9, 1e9, -1e9], area = 0, open = false;
        seen[s] = true;
        while (q.length) {
          var c = q.pop(), ci = c % nx, ck = (c - ci) / nx;
          if (ci === 0 || ci === nx - 1 || ck === 0 || ck === nz - 1) { open = true; }
          box = [Math.min(box[0], xs[ci]), Math.max(box[1], xs[ci + 1]), Math.min(box[2], zs[ck]), Math.max(box[3], zs[ck + 1])];
          area += (xs[ci + 1] - xs[ci]) * (zs[ck + 1] - zs[ck]);
          [[ci - 1, ck], [ci + 1, ck], [ci, ck - 1], [ci, ck + 1]].forEach(function (nb) {
            if (nb[0] < 0 || nb[0] >= nx || nb[1] < 0 || nb[1] >= nz) { return; }
            var t = nb[1] * nx + nb[0];
            if (!full[t] && !seen[t]) { seen[t] = true; q.push(t); }
          });
        }
        var w = box[1] - box[0], h = box[3] - box[2];
        if (open || w < 180 || h < 110 || area < w * h * 0.97) { continue; }
        var door = 0, drw = 0, glass = false;
        fronts.forEach(function (f) {
          var ox = Math.min(f.x1, box[1]) - Math.max(f.x0, box[0]), oz = Math.min(f.z1, box[3]) - Math.max(f.z0, box[2]);
          if (ox <= 0 || oz <= 0) { return; }
          if (f.r === "drawer") { drw += ox * oz; } else { door += ox * oz; glass = glass || !!f.g; }
        });
        if (drw > 0.3 * w * h) { continue; }
        out.push({ x0: box[0], x1: box[1], z0: box[2], z1: box[3], y0: lo[1], y1: yb, closed: door > 0.5 * w * h, glass: glass });
      }
      out.sort(function (a, b) { return Math.abs(a.z0 - b.z0) > 1 ? b.z0 - a.z0 : a.x0 - b.x0; });
      return out;
    }
    var PAL = ["#19191b", "#252528", "#38393c", "#55565a", "#ebe6dc", "#e2dac9", "#d2c7b2", "#a2937f", "#7d7468"];
    var ACC = ["#b68a4f", "#3f4d5a", "#7a4a34", "#8d9084"];
    var PAGES = "#efe8d9";
    function book(M, x, ys, z, t, d, h, hex, rot) {
      M.box(x, ys, z, t, 2.6, h, hex, rot);                          // the spine, to the room
      M.box(x, ys, z, 1.8, d, h, hex, rot);                          // the two boards
      M.box(x + t - 1.8, ys, z, 1.8, d, h, hex, rot);
      M.box(x + 1.8, ys + 2.6, z + 1.5, t - 3.6, d - 4.6, h - 3.5, PAGES, rot);
      if (t > 21 && rnd() < 0.7) {                                   // its label
        var lz = z + h * (0.6 + rnd() * 0.16), lh = h * (0.05 + rnd() * 0.07);
        M.box(x + 2.5, ys - 0.5, lz, t - 5, 0.6, lh, bright(hex) > 0.45 ? "#2b2b2e" : "#e7e1d3", rot);
      }
    }
    function standing(M, c, xa, xb, cap) {
      var dir = xb > xa ? 1 : -1, x = xa, n = 0, room = c.z1 - c.z0 - 34;
      var hb = Math.min(room, 235 + rnd() * 75), ys = c.y0 + 62 + rnd() * 30, last = null;
      while (n < (cap || 99)) {
        var t = 19 + rnd() * 30, h = hb * (0.8 + rnd() * 0.2), d = 150 + rnd() * 55;
        if ((x + dir * t - xb) * dir > 0) { break; }
        var hex = rnd() < 0.13 ? pick(ACC) : pick(PAL);
        last = { x: dir > 0 ? x : x - t, ys: ys + rnd() * 9, t: t, d: d, h: h, hex: hex };
        book(M, last.x, last.ys, c.z0, t, d, h, hex, null);
        x += dir * (t + 1.3);
        n++;
      }
      if (n > 2 && rnd() < 0.62) {
        var t2 = 20 + rnd() * 18, h2 = hb * (0.74 + rnd() * 0.14), an = 0.13 + rnd() * 0.08, gap = h2 * Math.sin(an) * 0.96;
        if ((x + dir * (gap + t2 + 6) - xb) * dir <= 0) {
          var bx = dir > 0 ? x + gap : x - gap - t2, px = dir > 0 ? bx : bx + t2;
          book(M, bx, ys + 4, c.z0, t2, 165, h2, pick(PAL), turn(AXY, dir > 0 ? -an : an, px, 0, c.z0));
          x += dir * (gap + t2 + 4);
        }
      }
      return x;
    }
    function pile(M, c, xc, n) {
      var z = c.z0, yc = c.y0 + (c.y1 - c.y0) * 0.44;
      for (var i = 0; i < n; i++) {
        var w = 265 - i * 16 + rnd() * 26, d = 188 - i * 6 + rnd() * 14, t = 24 + rnd() * 20;
        if (z + t > c.z1 - 40) { break; }
        var rot = turn(AXZ, (rnd() - 0.5) * 0.2, xc, yc, 0), hex = rnd() < 0.2 ? pick(ACC) : pick(PAL);
        var x0 = xc - w / 2, y0 = yc - d / 2;
        M.box(x0, y0, z, w, d, 1.8, hex, rot);
        M.box(x0, y0, z + t - 1.8, w, d, 1.8, hex, rot);
        M.box(x0, y0, z, w, 2.6, t, hex, rot);
        M.box(x0 + 1.5, y0 + 2.6, z + 1.8, w - 3.5, d - 4.6, t - 3.6, PAGES, rot);
        z += t;
      }
      return z;
    }
    var VASES = {
      bottle: [[0, 0], [36, 0], [52, 26], [60, 84], [50, 140], [24, 178], [17, 226], [23, 240], [19, 240], [14, 226], [0, 180]],
      urn: [[0, 0], [30, 0], [60, 44], [72, 104], [60, 160], [36, 186], [42, 204], [37, 204], [30, 186], [0, 150]],
      tall: [[0, 0], [40, 0], [46, 120], [50, 250], [46, 252], [42, 122], [0, 14]],
      bowl: [[0, 0], [44, 0], [92, 42], [104, 72], [99, 74], [84, 46], [0, 12]],
      pot: [[0, 0], [52, 0], [70, 60], [66, 112], [50, 132], [56, 142], [50, 142], [44, 132], [0, 100]]
    };
    var CLAY = ["#f1ede4", "#d9d2c4", "#b9ad9b", "#2a2a2c", "#c4884f", "#8f9a8f"];
    function vase(MG, c, xc, kind) {
      var rings = VASES[kind], top = rings.reduce(function (m, r) { return Math.max(m, r[1]); }, 0);
      var k = Math.min(1.15, (c.z1 - c.z0 - 46) / top) * (0.86 + rnd() * 0.14);
      MG.lathe(rings, xc, c.y0 + (c.y1 - c.y0) * (0.42 + rnd() * 0.1), c.z0, k, pick(CLAY));
    }
    function ring(M, MG, c, xc) {
      var yc = c.y0 + (c.y1 - c.y0) * 0.45, R0 = Math.min(78, (c.z1 - c.z0 - 80) / 2), r0 = R0 * 0.14;
      M.box(xc - 52, yc - 30, c.z0, 104, 60, 16, "#1d1d1f", null);
      var g = new THREE.TorusGeometry(R0, r0, 12, 36);
      g.rotateX(Math.PI / 2);
      MG.add(g, new THREE.Matrix4().makeTranslation(xc, yc, c.z0 + 16 + R0 + r0 - 2), pick(["#a9743f", "#2a2a2c", "#c9b48f"]));
    }
    function beads(MG, M, c, xc) {
      var yc = c.y0 + (c.y1 - c.y0) * 0.45, z = c.z0, hex = pick(["#b98d57", "#d8cdb9", "#8a6a48"]);
      M.box(xc - 34, yc - 34, z, 68, 68, 12, "#262628", null);
      z += 12;
      [46, 36, 27].forEach(function (r) {
        if (z + 2 * r > c.z1 - 30) { return; }
        MG.add(new THREE.SphereGeometry(r, 22, 14), new THREE.Matrix4().makeTranslation(xc, yc, z + r - 2), hex);
        z += 2 * r - 5;
      });
    }
    function frame(M, c, xc) {
      var w = 190 + rnd() * 50, h = Math.min(c.z1 - c.z0 - 46, w * 1.3), an = -0.12, yb = c.y1 - 46;
      var rot = turn(AXX, an, 0, yb, c.z0), x0 = xc - w / 2;
      M.box(x0, yb - 14, c.z0, w, 14, h, "#1f1f21", rot);
      M.box(x0 + 13, yb - 15, c.z0 + 13, w - 26, 2, h - 26, "#ebe5d8", rot);
      var iw = w - 70, ih = h - 70, ix = x0 + 35, iz = c.z0 + 35;
      M.box(ix, yb - 16, iz, iw, 2, ih * 0.5, pick(["#39485a", "#2e2e31", "#8a7a66"]), rot);
      M.box(ix + iw * 0.25, yb - 16.6, iz + ih * 0.5, iw * 0.5, 2, ih * 0.36, pick(["#b98d52", "#a2937f", "#c9c0ae"]), rot);
    }
    var DECK = ["vase", "pile", "beads", "frame", "vase", "ring", "pile", "pot", "vase", "beads", "frame", "pile", "urn", "ring"];
    var di = Math.floor(rnd() * DECK.length);
    function thing(M, MG, c, xc, w) {
      var h = c.z1 - c.z0;
      for (var tries = 0; tries < DECK.length; tries++) {
        var kind = DECK[di++ % DECK.length];
        if (kind === "ring" && (w <= 230 || h < 260)) { continue; }
        if (kind === "pile" && w <= 300) { continue; }
        if (kind === "frame" && (w <= 260 || h <= 300)) { continue; }
        if (kind === "vase") { vase(MG, c, xc, pick(["bottle", "tall", "urn"])); }
        else if (kind === "pot" || kind === "urn") { vase(MG, c, xc, kind); }
        else if (kind === "ring") { ring(M, MG, c, xc); }
        else if (kind === "beads") { beads(MG, M, c, xc); }
        else if (kind === "frame") { frame(M, c, xc); }
        else {
          var top = pile(M, c, xc, 2 + Math.floor(rnd() * 2));
          if (rnd() < 0.6 && top + 120 < c.z1) { MG.lathe(VASES.bowl, xc, c.y0 + (c.y1 - c.y0) * 0.44, top, 0.62, pick(CLAY)); }
        }
        return;
      }
      vase(MG, c, xc, "pot");
    }
    function dress(M, MG, c) {
      var pad = 26, xa = c.x0 + pad, xb = c.x1 - pad, w = xb - xa, flip = rnd() < 0.5;
      if (w < 150) { return; }
      if (c.z1 - c.z0 < 200) {
        if (w > 300) { pile(M, c, xa + w * (0.3 + rnd() * 0.4), 2 + Math.floor(rnd() * 2)); }
        return;
      }
      if (w < 330) {
        if (rnd() < 0.45) { standing(M, c, flip ? xb : xa, flip ? xa + w * 0.25 : xb - w * 0.25, 5); }
        else { thing(M, MG, c, (xa + xb) / 2, w); }
        return;
      }
      var r = rnd();
      if (w < 720) {
        if (r < 0.14) { thing(M, MG, c, xa + w * (0.35 + rnd() * 0.3), w); return; }
        var share = 0.42 + rnd() * 0.16, end = standing(M, c, flip ? xb : xa, flip ? xb - w * share : xa + w * share);
        var free0 = flip ? xa : end + 40, free1 = flip ? end - 40 : xb;
        if (free1 - free0 > 170) { thing(M, MG, c, (free0 + free1) / 2, free1 - free0); }
        return;
      }
      var sh = 0.3 + rnd() * 0.12, e1 = standing(M, c, flip ? xb : xa, flip ? xb - w * sh : xa + w * sh);
      var m0 = flip ? xa + w * 0.3 : e1 + 60, m1 = flip ? e1 - 60 : xb - w * 0.3;
      thing(M, MG, c, (m0 + m1) / 2, m1 - m0);
      if (rnd() < 0.7) {
        if (rnd() < 0.5) { standing(M, c, flip ? xa : xb, flip ? xa + w * 0.2 : xb - w * 0.2, 6); }
        else { thing(M, MG, c, flip ? xa + w * 0.14 : xb - w * 0.14, w * 0.26); }
      }
    }
    var CLOTH = ["#f1eee8", "#e4ddd0", "#c9b79c", "#2f3a4d", "#56606b", "#1f2023", "#8b6f52", "#7d8a72", "#c9a3a0", "#6f86a3", "#b7b2aa"];
    var BOXES = ["#d8cfc0", "#b9ad9b", "#8f8577", "#e9e4da"];
    var SUIT = ["#1f2023", "#2f3a4d", "#3d3f44", "#56493c", "#4a4f45", "#6b6e73"];
    function garment(w, t, len, hex, kind) {
      var L = 9, Mn = 12, pos = [], col = [], idx = [], c = lin(hex), slope = kind === "jacket" ? 0.2 : 0.3;
      var k1 = 4 + Math.floor(rnd() * 3), p1 = rnd() * 6.28, p2 = rnd() * 6.28;
      var flare = kind === "dress" ? 0.2 : (kind === "jacket" ? 0.02 : 0.07), i, j;
      for (i = 0; i <= L; i++) {
        var q = i / L, a = w / 2 * (1 - 0.05 * Math.sin(Math.PI * q)) * (1 + flare * q), bb = t / 2 * (0.7 + 0.5 * q);
        for (j = 0; j < Mn; j++) {
          var th = 2 * Math.PI * j / Mn, fold = Math.sin(k1 * th + p1 + q * 1.3) * q;
          var u = a * Math.cos(th) * (1 + 0.03 * fold), v = bb * Math.sin(th) * (1 + 0.42 * fold) + 5 * q * Math.sin(2 * th + p2);
          pos.push(u, v, -len * q - Math.abs(u) * slope * (1 - q) * (1 - q));
          var sh = 0.8 + 0.2 * (0.5 + 0.5 * fold) - 0.08 * q;
          col.push(c.r * sh, c.g * sh, c.b * sh);
        }
      }
      for (i = 0; i < L; i++) {
        for (j = 0; j < Mn; j++) {
          var a0 = i * Mn + j, a1 = i * Mn + (j + 1) % Mn;
          idx.push(a0, a0 + Mn, a1, a1, a0 + Mn, a1 + Mn);
        }
      }
      var top = pos.length / 3;                               // the shoulders, closed over the hanger
      pos.push(0, 0, 9);
      col.push(c.r * 0.9, c.g * 0.9, c.b * 0.9);
      for (j = 0; j < Mn; j++) { idx.push(top, j, (j + 1) % Mn); }
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    function railRoom(bs, b) {
      var alongX = (b.x1 - b.x0) >= (b.y1 - b.y0);
      var A0 = alongX ? "x0" : "y0", A1 = alongX ? "x1" : "y1", C0 = alongX ? "y0" : "x0", C1 = alongX ? "y1" : "x1";
      var a0 = b[A0], a1 = b[A1], pc = (b[C0] + b[C1]) / 2, zr = b.z0, floor = -1e9, low = 1e9, neg = 1e9, pos = 1e9;
      bs.forEach(function (q) {
        low = Math.min(low, q.z0);
        var ov = Math.min(q[A1], a1) - Math.max(q[A0], a0);
        if (ov <= 30) { return; }
        var under = q[C0] < pc + 40 && q[C1] > pc - 40;
        if (under) { if (q.z1 <= zr - 60 && ov > (a1 - a0) * 0.3) { floor = Math.max(floor, q.z1); } return; }
        if (q.z1 > zr - 600 && q.z0 < zr - 40) {
          if (q[C1] <= pc) { neg = Math.min(neg, pc - q[C1]); } else if (q[C0] >= pc) { pos = Math.min(pos, q[C0] - pc); }
        }
      });
      if (floor < -1e8) { floor = Math.max(low, zr - 1300); }
      return { alongX: alongX, a0: a0, a1: a1, pc: pc, zr: zr, floor: floor, half: Math.min(neg, pos) };
    }
    function clothes(M, b, bs, lim) {
      var rr = railRoom(bs, b), alongX = rr.alongX, a0 = Math.max(rr.a0, lim ? lim.a0 : -1e9), a1 = Math.min(rr.a1, lim ? lim.a1 : 1e9);
      var pc = rr.pc, zr = rr.zr;
      var room = zr - rr.floor - 70, deep = Math.min(560, 2 * rr.half - 30) + 60;
      if (a1 - a0 < 200 || room < 380 || deep < 320) { return; }
      var pos = a0 + 26 + rnd() * 20, end = a1 - 70 - (a1 - a0) * (0.04 + rnd() * 0.16);
      var next = function () { var r = rnd(); return r < 0.2 && room > 1150 ? "dress" : (r < 0.5 ? "jacket" : "shirt"); };
      var kind = next(), wood = pick(["#b98d57", "#2a2a2c", "#d8cdb9"]);
      while (pos < end && BUDGET > 0) {
        var t = kind === "jacket" ? 82 + rnd() * 28 : (kind === "dress" ? 60 + rnd() * 22 : 52 + rnd() * 22);
        var w = Math.min(deep - 60, kind === "jacket" ? 440 + rnd() * 40 : 400 + rnd() * 50);
        var len = Math.min(room, kind === "dress" ? 1050 + rnd() * 220 : (kind === "jacket" ? 740 + rnd() * 80 : 660 + rnd() * 110));
        var m = new THREE.Matrix4();
        if (alongX) { m.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1)); }
        m.setPosition(alongX ? pos + t / 2 : pc, alongX ? pc : pos + t / 2, zr - 34);
        M.add(garment(w, t, len, kind === "jacket" ? pick(SUIT) : pick(CLOTH), kind), m, null);
        hung++;
        var mid = pos + t / 2;
        if (alongX) {
          M.box(mid - 3.5, pc - w * 0.42, zr - 36, 7, w * 0.84, 9, wood, null);
          M.box(mid - 1.5, pc - 1.5, zr - 28, 3, 3, 28 + (b.z1 - b.z0), "#b9bcc0", null);
        } else {
          M.box(pc - w * 0.42, mid - 3.5, zr - 36, w * 0.84, 7, 9, wood, null);
          M.box(pc - 1.5, mid - 1.5, zr - 28, 3, 3, 28 + (b.z1 - b.z0), "#b9bcc0", null);
        }
        pos += t * 0.8 + 5 + rnd() * 10;
        if (rnd() < 0.2) { kind = next(); pos += 18; }
      }
    }
    function folded(M, c) {
      var w = c.x1 - c.x0, h = c.z1 - c.z0, d = c.y1 - c.y0;
      if (w < 250 || h < 130 || d < 300) { return; }
      var n = Math.max(1, Math.min(4, Math.floor((w - 30) / 300))), gap = (w - n * 270) / (n + 1);
      for (var i = 0; i < n && BUDGET > 0; i++) {
        if (rnd() < 0.18) { continue; }
        var x = c.x0 + gap + i * (270 + gap), z = c.z0;
        if (h > 300 && rnd() < 0.22) { M.box(x, c.y0 + 45, z, 270, Math.min(320, d - 70), Math.min(250, h - 60), pick(BOXES), null); continue; }
        var cnt = 2 + Math.floor(rnd() * 5);
        for (var j = 0; j < cnt; j++) {
          var t = 26 + rnd() * 18;
          if (z + t > c.z1 - 30) { break; }
          var ww = 246 + rnd() * 22, dd = Math.min(d - 70, 300 + rnd() * 40);
          var fy = c.y0 + 50 + rnd() * 14, fx = x + (270 - ww) / 2, fhex = pick(CLOTH), fr = (t - 2.5) / 2;
          M.box(fx, fy, z, ww, dd, t - 2.5, fhex, null);
          var roll = new THREE.CylinderGeometry(fr, fr, ww, 8);
          roll.rotateZ(Math.PI / 2);
          M.add(roll, new THREE.Matrix4().makeTranslation(fx + ww / 2, fy, z + fr), fhex);
          z += t;
        }
      }
    }
    var LEATHER = ["#1f1f21", "#5b3d28", "#8a6a48", "#e9e5dc", "#2f3a4d", "#7a2f2a"];
    function shoes(M, c) {
      var w = c.x1 - c.x0, h = c.z1 - c.z0, d = c.y1 - c.y0;
      if (w < 230 || h < 110 || d < 250) { return; }
      var n = Math.floor((w - 20) / 235), gap = (w - n * 205) / (n + 1), y = c.y0 + Math.max(20, (d - 275) * 0.4);
      for (var i = 0; i < n && BUDGET > 0; i++) {
        if (rnd() < 0.15) { continue; }
        var x = c.x0 + gap + i * (205 + gap), hex = pick(LEATHER), tall = Math.min(h - 30, rnd() < 0.2 ? 150 : 88);
        [0, 108].forEach(function (dx) {
          M.box(x + dx, y, c.z0, 92, 270, 46, hex, null);                // the sole and the toe
          M.box(x + dx + 4, y + 120, c.z0 + 46, 84, 146, tall - 46, hex, null);   // the quarter, to the heel
        });
      }
    }
    var CHINA = ["#f4f2ec", "#e9e6de", "#dfe5e3", "#cfd6d2"];
    function crockery(M, MG, c) {
      var w = c.x1 - c.x0, h = c.z1 - c.z0, d = c.y1 - c.y0, yc = c.y0 + d * 0.5, x = c.x0 + 30;
      if (w < 240 || h < 150 || d < 220) { return; }
      while (x + 150 < c.x1 - 20 && BUDGET > 0) {
        var r = rnd(), white = pick(CHINA);
        if (r < 0.36) {                                             // a stack of plates
          var n = 4 + Math.floor(rnd() * 8), R0 = Math.min(128, d / 2 - 30), rings = [[0, 0]];
          var sh = Math.min(n * 9, h - 40);
          rings.push([R0 * 0.55, 0], [R0, 7], [R0, sh * 0.5], [R0 - 3, sh * 0.5 + 1], [R0, sh * 0.5 + 2], [R0, sh], [R0 * 0.6, sh - 5], [0, sh - 5]);
          MG.lathe(rings, x + R0, yc, c.z0, 1, white, 14);
          x += 2 * R0 + 26;
        } else if (r < 0.6) {                                       // bowls, nested
          var nb = 2 + Math.floor(rnd() * 3);
          for (var b2 = 0; b2 < nb && b2 * 22 + 80 < h - 30; b2++) { MG.lathe(VASES.bowl, x + 80, yc, c.z0 + b2 * 22, 0.74, white, 12); }
          x += 186;
        } else if (r < 0.86) {                                      // a row of glasses, two deep
          var cols = Math.min(4, Math.floor((c.x1 - 20 - x) / 78));
          for (var g2 = 0; g2 < cols; g2++) {
            [yc - 45, yc + 50].forEach(function (yy) {
              MG.lathe([[0, 0], [26, 0], [33, 104], [30.5, 104], [24, 6], [0, 6]], x + 39 + g2 * 78, yy, c.z0, Math.min(1, (h - 40) / 104), "#dfe9ea", 8);
            });
          }
          x += cols * 78 + 24;
        } else {                                                    // mugs
          var cm = Math.min(3, Math.floor((c.x1 - 20 - x) / 100)), mh = pick(["#f1ede4", "#2a2a2c", "#c4884f", "#8f9a8f"]);
          for (var m2 = 0; m2 < cm; m2++) { MG.lathe([[0, 0], [38, 0], [41, 92], [37, 92], [34, 6], [0, 6]], x + 50 + m2 * 100, yc - 20, c.z0, Math.min(1, (h - 40) / 92), mh, 10); }
          x += cm * 100 + 24;
        }
      }
    }
    function pots(MG, c) {
      var w = c.x1 - c.x0, h = c.z1 - c.z0, d = c.y1 - c.y0;
      if (w < 300 || h < 200 || d < 300 || BUDGET <= 0) { return; }
      var k = Math.min(1.5, (h - 50) / 142, (d - 80) / 150);
      MG.lathe(VASES.pot, c.x0 + w * (0.3 + rnd() * 0.1), c.y0 + d * 0.5, c.z0, k, pick(["#3a3b3e", "#8d9094", "#b9bcc0"]), 14);
      if (w > 620) { MG.lathe(VASES.bowl, c.x0 + w * 0.72, c.y0 + d * 0.5, c.z0, 1.25, pick(["#3a3b3e", "#b9bcc0"]), 14); }
    }
    var COUNTER = ["kettle", "fruit", "boards", "jars", "", "fruit", "jars", "boards", "", "kettle"], ci = Math.floor(rnd() * COUNTER.length);
    function counterThing(M, MG, x0, x1, yf, yb, z) {
      var kind = COUNTER[ci++ % COUNTER.length], xc = (x0 + x1) / 2 + (rnd() - 0.5) * (x1 - x0) * 0.3, y = yf + (yb - yf) * 0.56;
      if (!kind || x1 - x0 < 420 || BUDGET <= 0) { return; }
      if (kind === "kettle") {
        var steel = pick(["#b9bcc0", "#2a2a2c", "#e9e4d8"]);
        MG.lathe([[0, 0], [86, 0], [92, 40], [84, 150], [62, 182], [22, 190], [14, 204], [0, 206]], xc, y, z, 1, steel);
        MG.box(xc + 70, y - 14, z + 110, 62, 28, 22, steel, turn(AXY, -0.5, xc + 70, y, z + 121));
        var hd = new THREE.TorusGeometry(58, 9, 8, 20, Math.PI);
        hd.rotateX(Math.PI / 2);
        hd.rotateZ(Math.PI);
        MG.add(hd, new THREE.Matrix4().makeTranslation(xc - 78, y, z + 108).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)), "#1d1d1f");
      } else if (kind === "fruit") {
        MG.lathe(VASES.bowl, xc, y, z, 1.35, pick(["#f1ede4", "#b9ad9b", "#3a3b3e"]));
        [[0, 0, 58], [48, 20, 60], [-44, 26, 60], [10, -46, 62], [-8, 6, 104], [38, -30, 98]].forEach(function (q, k2) {
          MG.add(new THREE.SphereGeometry(33 + (k2 % 3) * 3, 16, 10), new THREE.Matrix4().makeTranslation(xc + q[0], y + q[1], z + q[2]),
                 ["#e28a2e", "#e9b53a", "#c9432e", "#8fae45", "#e28a2e", "#c9432e"][k2]);
        });
      } else if (kind === "boards") {
        M.box(xc - 190, y - 130, z, 380, 260, 18, "#b98d57", turn(AXZ, (rnd() - 0.5) * 0.3, xc, y, 0));
        M.box(xc - 150, y - 100, z + 18, 300, 200, 16, "#8a6a48", turn(AXZ, 0.25 + (rnd() - 0.5) * 0.3, xc, y, 0));
      } else {
        [[-120, 56, 200], [0, 50, 160], [108, 46, 120]].forEach(function (q) {
          MG.lathe([[0, 0], [q[1], 0], [q[1], q[2]], [q[1] * 0.8, q[2] + 6], [0, q[2] + 6]], xc + q[0], y, z, 1, "#e9e4d8");
          M.box(xc + q[0] - q[1] * 0.84, y - q[1] * 0.84, z + q[2] + 6, q[1] * 1.68, q[1] * 1.68, 16, "#8a6a48", null);
        });
      }
    }
    function screenTexture() {
      var cv = document.createElement("canvas");
      cv.width = 256; cv.height = 144;
      var g = cv.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 144);
      gr.addColorStop(0, "#16223c"); gr.addColorStop(0.5, "#7a4a6e"); gr.addColorStop(0.78, "#e8935a"); gr.addColorStop(1, "#f4c27a");
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 144);
      g.fillStyle = "rgba(255,236,200,0.9)";
      g.beginPath(); g.arc(176, 104, 13, 0, 6.3); g.fill();
      [["#2b2440", 96, 0.9], ["#1a1730", 112, 1.6], ["#0e0d1c", 126, 2.6]].forEach(function (hl) {
        g.fillStyle = hl[0];
        g.beginPath(); g.moveTo(0, 144);
        for (var x = 0; x <= 256; x += 8) { g.lineTo(x, hl[1] - 10 * Math.abs(Math.sin(x * 0.045 * hl[2] + hl[1])) - 5 * Math.sin(x * 0.11 + hl[2])); }
        g.lineTo(256, 144); g.closePath(); g.fill();
      });
      var t = new THREE.CanvasTexture(cv);
      t.encoding = THREE.sRGBEncoding;
      return t;
    }
    function television(idx) {                         // idx: the low boxes of one TV line
      var own = ents[idx[0]];
      if (!own) { return; }
      var inv = new THREE.Matrix4().copy(own.grp.matrix).invert(), v = new THREE.Vector3();
      var x0 = 1e9, x1 = -1e9, yb = -1e9, yf = 1e9, top = -1e9;
      idx.forEach(function (j) {
        var e2 = ents[j];
        if (!e2) { return; }
        e2.pts.forEach(function (p) {
          v.copy(p).applyMatrix4(inv);
          x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); yb = Math.max(yb, v.y); yf = Math.min(yf, v.y); top = Math.max(top, v.z);
        });
      });
      var run = x1 - x0, zoff = own.grp.matrix.elements[14];
      if (run < 900) { return; }
      var w = Math.max(900, Math.min(1750, run * 0.5)), h = w * 9 / 16, xc = (x0 + x1) / 2;
      var zc = Math.max(1150 - zoff, top + 330 + h / 2), T = new Merge(), TG = new Merge();
      T.box(xc - w / 2, yb - 46, zc - h / 2, w, 40, h, "#0c0c0e", null);
      T.box(xc - 400, yb - 190, top, 800, 86, 62, "#1b1b1d", null);                    // the sound bar
      var edge = { x0: x0 + 40, x1: x0 + Math.min(420, run * 0.24), y0: yf + 30, y1: yb - 20, z0: top, z1: top + 420 };
      thing(T, TG, edge, (edge.x0 + edge.x1) / 2, edge.x1 - edge.x0);
      var e3 = { x0: x1 - Math.min(420, run * 0.24), x1: x1 - 40, y0: yf + 30, y1: yb - 20, z0: top, z1: top + 420 };
      thing(T, TG, e3, (e3.x0 + e3.x1) / 2, e3.x1 - e3.x0);
      var pg = new THREE.PlaneGeometry(w - 18, h - 18);
      pg.rotateX(Math.PI / 2);
      var scr = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: screenTexture(), fog: false }));
      scr.position.set(xc, yb - 46.6, zc);
      var objs = [scr];
      [[T, matte], [TG, glaze]].forEach(function (pair) {
        if (!pair[0].n) { return; }
        var m = pair[0].mesh(pair[1]);
        m.castShadow = true; m.receiveShadow = true;
        objs.push(m);
      });
      objs.forEach(function (o) { own.grp.add(o); });
      own.sty = (own.sty || []).concat(objs);
      screens.push(scr.material);
    }
    var matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, envMapIntensity: 0.35 });
    var glaze = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0, envMapIntensity: 0.9 });
    var gc = document.createElement("canvas");
    gc.width = 64; gc.height = 128;
    var gg = gc.getContext("2d"), img = gg.createImageData(64, 128);
    for (var py = 0; py < 128; py++) {
      for (var px = 0; px < 64; px++) {
        var v = 1 - py / 127, u = px / 63;
        var side = Math.min(1, Math.min(u, 1 - u) / 0.09), k = Math.pow(v, 2.3) * (0.35 + 0.65 * side * side * (3 - 2 * side));
        var o = (py * 64 + px) * 4, lum = Math.round(255 * Math.min(1, k));
        img.data[o] = lum; img.data[o + 1] = lum; img.data[o + 2] = lum; img.data[o + 3] = 255;
      }
    }
    gg.putImageData(img, 0, 0);
    var gtex = new THREE.CanvasTexture(gc);
    gtex.minFilter = THREE.LinearFilter;
    gtex.generateMipmaps = false;
    var sc2 = document.createElement("canvas");
    sc2.width = 128; sc2.height = 128;
    var sg2 = sc2.getContext("2d"), si = sg2.createImageData(128, 128);
    for (var qy = 0; qy < 128; qy++) {
      for (var qx = 0; qx < 128; qx++) {
        var sv = 1 - qy / 127, su = qx / 127, se = Math.min(1, Math.min(su, 1 - su) / 0.34);
        var sk = Math.pow(sv, 1.7) * se * se * (3 - 2 * se), so = (qy * 128 + qx) * 4, sl = Math.round(255 * sk);
        si.data[so] = sl; si.data[so + 1] = sl; si.data[so + 2] = sl; si.data[so + 3] = 255;
      }
    }
    sg2.putImageData(si, 0, 0);
    var stex = new THREE.CanvasTexture(sc2);
    stex.minFilter = THREE.LinearFilter;
    stex.generateMipmaps = false;
    var WARM = lin("#ffc98a");
    var poolM = new THREE.MeshBasicMaterial({ map: gtex, vertexColors: true, color: WARM.clone(), transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    var spillM = new THREE.MeshBasicMaterial({ map: stex, vertexColors: true, color: WARM.clone(), transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    var lineM = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    var hc = document.createElement("canvas");
    hc.width = 8; hc.height = 64;
    var hg = hc.getContext("2d"), hgr = hg.createLinearGradient(0, 0, 0, 64);
    hgr.addColorStop(0, "#ffffff"); hgr.addColorStop(0.12, "#9a9a9a"); hgr.addColorStop(0.45, "#2a2a2a"); hgr.addColorStop(1, "#000000");
    hg.fillStyle = hgr;
    hg.fillRect(0, 0, 8, 64);
    var haloM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(hc), vertexColors: true, color: WARM.clone(), transparent: true,
      opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    var OFF = lin("#bdb9b1"), ON = lin("#fff4e2"), screens = [];
    var seen = recognize(D), kindOf = {}, lines = D.lines && D.lines.length ? D.lines : [(D.insts || []).map(function (x, i) { return i; })];
    lines.forEach(function (list, li) { (list || []).forEach(function (i) { if (kindOf[i] === undefined) { kindOf[i] = (seen[li] || {}).kind || "plain"; } }); });
    var cellN = 0, pieces = 0, tops = D._tops || {};
    (D.insts || []).forEach(function (it, i) {
      var e = ents[i], kind = kindOf[i] || "plain";
      if (!e) { return; }
      var rows = rowsOf(D, i), zoff = it.m[14] || 0;
      var ell = rows.some(function (r) { return /^Corner (Back [AB]|Top|Bottom|Shelf)/.test(String(r[13] || "")); });
      var cells = ell ? [] : cellsOf(rows);
      var M = new Merge(), MG = new Merge(), G = new Glow(), GF = new Glow(), HL = new Glow(), LN = new Merge();
      var fx0 = 1e9, fx1 = -1e9, fy = 0, zf = -zoff + 2, lit = 0;
      cells.forEach(function (c) {
        if (c.closed) {
          if (A.dress === 0) { return; }                                  // (a fitter opens a door to see boards)
          if (BUDGET <= 0 && !c.glass) { return; }
          if (kind === "wardrobe") { if (c.z0 + zoff < 260 && c.z1 - c.z0 < 420) { shoes(M, c); } else if (c.z1 - c.z0 < 620) { folded(M, c); } }
          else if (kind === "shoe") { shoes(M, c); }
          else if (kind === "kitchen") { if (zoff + c.z0 > 1150 || c.glass) { crockery(M, MG, c); } else { pots(MG, c); } }
          else if (c.glass && A.dress !== 0) { dress(M, MG, c); }
          return;
        }
        if (A.led !== 0) {
          cellN++; lit++;
          var yb = c.y1, ys = yb - 64, e0 = 0.8;
          LN.box(c.x0 + 10, ys, c.z1 - 5, c.x1 - c.x0 - 20, 9, 5, "#ffffff", null);
          if (REAL) { HL.quad([c.x0 + 4, ys - 3, c.z1 - 62], [c.x1 - 4, ys - 3, c.z1 - 62], [c.x1 - 4, ys - 3, c.z1 + 1], [c.x0 + 4, ys - 3, c.z1 + 1], 1.0); }
          G.quad([c.x0, yb - e0, c.z0], [c.x1, yb - e0, c.z0], [c.x1, yb - e0, c.z1], [c.x0, yb - e0, c.z1], 1.0);
          var up = Math.min(240, yb - c.y0 - 20), dn = Math.min(330, yb - c.y0 - 10);
          G.quad([c.x0, yb - up, c.z1 - e0], [c.x1, yb - up, c.z1 - e0], [c.x1, yb, c.z1 - e0], [c.x0, yb, c.z1 - e0], 0.85);
          G.quad([c.x0, yb - dn, c.z0 + e0], [c.x1, yb - dn, c.z0 + e0], [c.x1, yb, c.z0 + e0], [c.x0, yb, c.z0 + e0],
                 0.42 * Math.min(1, 380 / (c.z1 - c.z0)));
          fx0 = Math.min(fx0, c.x0); fx1 = Math.max(fx1, c.x1); fy = c.y0;
        }
        if (A.dress === 0) { return; }
        if (kind === "wardrobe") { folded(M, c); }
        else if (kind === "shoe") { shoes(M, c); }
        else if (kind === "kitchen") { if (rnd() < 0.5) { crockery(M, MG, c); } else { thing(M, MG, c, (c.x0 + c.x1) / 2, c.x1 - c.x0); } }
        else if (kind === "tv") { if (rnd() < 0.6) { thing(M, MG, c, (c.x0 + c.x1) / 2, c.x1 - c.x0 - 52); } }
        else { dress(M, MG, c); }
      });
      if (kind === "wardrobe" && A.dress !== 0) {
        var solid = rows.map(unpack).filter(function (q) {
          return q.x1 - q.x0 > 0.5 && q.y1 - q.y0 > 0.5 && q.z1 - q.z0 > 0.5 && /^(carcass|back|shelf|door|drawer|drawer_box|end_panel|filler)$/.test(q.r);
        });
        var rails = rows.map(unpack).filter(function (q) { return q.r === "rail" && /^Wardrobe Rail/.test(q.n) && q.x1 - q.x0 > 0.5 && q.y1 - q.y0 > 0.5; });
        var info = rails.map(function (q) {
          var ax = (q.x1 - q.x0) >= (q.y1 - q.y0);
          return { ax: ax, a0: ax ? q.x0 : q.y0, a1: ax ? q.x1 : q.y1, pc: ax ? (q.y0 + q.y1) / 2 : (q.x0 + q.x1) / 2, z: q.z0 };
        });
        info.forEach(function (P, pi) {
          info.forEach(function (Q, qi) {
            if (pi === qi || P.ax === Q.ax || Math.abs(P.z - Q.z) > 900 || P.pc < Q.a0 - 260 || P.pc > Q.a1 + 260) { return; }
            var dEnd = Math.min(Math.abs(P.a1 - Q.pc), Math.abs(P.a0 - Q.pc)), dQ = Math.min(Math.abs(Q.a1 - P.pc), Math.abs(Q.a0 - P.pc));
            if (dEnd > 320 || dEnd > dQ) { return; }
            if (Math.abs(P.a1 - Q.pc) < Math.abs(P.a0 - Q.pc)) { P.a1 = Math.min(P.a1, Q.pc - 265); } else { P.a0 = Math.max(P.a0, Q.pc + 265); }
          });
        });
        rails.forEach(function (q, k) {
          if (RAIL_BUDGET <= 0) { return; }
          var rest = BUDGET;                        // clothes() and M.add spend BUDGET: lend it the rails' share
          BUDGET = RAIL_BUDGET;
          clothes(M, q, solid, info[k]);
          RAIL_BUDGET = BUDGET;
          BUDGET = rest;
        });
      }
      if (kind === "kitchen" && A.dress !== 0 && tops[i] !== undefined && !(Array.isArray(it.k) && it.k.length)) {
        var bs = rows.map(unpack).filter(function (b) { return b.r === "carcass" || b.r === "back"; });
        if (bs.length) {
          var bx0 = Math.min.apply(null, bs.map(function (b) { return b.x0; })), bx1 = Math.max.apply(null, bs.map(function (b) { return b.x1; }));
          var by0 = Math.min.apply(null, bs.map(function (b) { return b.y0; })), by1 = Math.max.apply(null, bs.map(function (b) { return b.y1; }));
          counterThing(M, MG, bx0, bx1, by0, by1, tops[i]);
        }
      }
      var objs = [];
      [[M, matte], [MG, glaze]].forEach(function (pair) {
        if (!pair[0].n) { return; }
        var mesh = pair[0].mesh(pair[1]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        e.grp.add(mesh);
        objs.push(mesh);
        pieces += pair[0].n;
      });
      if (lit) {
        GF.quad([fx0 - 500, fy - 1700, zf], [fx1 + 500, fy - 1700, zf], [fx1 + 500, fy + 20, zf], [fx0 - 500, fy + 20, zf], 1.0);
        var ln = LN.mesh(lineM), gl = G.mesh(poolM), gf = GF.mesh(spillM), glows = [ln, gl, gf];
        if (HL.n) { var hm = HL.mesh(haloM); hm.renderOrder = 4; glows.push(hm); }
        glows.forEach(function (o) { o.castShadow = false; o.receiveShadow = false; o.layers.set(1); e.grp.add(o); objs.push(o); });
        gl.renderOrder = 3;
        gf.renderOrder = 2;
      }
      if (objs.length) { e.sty = (e.sty || []).concat(objs); }
    });
    var fridges = 0;
    if (A.dress !== 0) {
      var boxOf = function (pts) {
        var b = new THREE.Box3();
        pts.forEach(function (p) { b.expandByPoint(p); });
        return b;
      };
      var wb = [], xb = [];
      (D.insts || []).forEach(function (it, i) { wb[i] = ents[i] ? boxOf(ents[i].pts) : null; });
      (D.extras || []).forEach(function (ex) {
        var b = new THREE.Box3();
        (ex && ex.t || []).forEach(function (g) { var a = g[1] || []; for (var k = 0; k + 2 < a.length; k += 3) { b.expandByPoint(new THREE.Vector3(a[k], a[k + 1], a[k + 2])); } });
        if (!b.isEmpty()) { xb.push(b); }
      });
      (D.insts || []).forEach(function (it, i) {
        var b = wb[i], e = ents[i];
        if (!b || !e || kindOf[i] !== "kitchen" || b.min.z < 1650 || b.min.z > 2300) { return; }
        var bs = rowsOf(D, i).map(unpack).filter(function (q) { return q.r === "carcass" || q.r === "back"; });
        if (bs.length < 4) { return; }
        var lx0 = Math.min.apply(null, bs.map(function (q) { return q.x0; })), lx1 = Math.max.apply(null, bs.map(function (q) { return q.x1; }));
        var ly0 = Math.min.apply(null, bs.map(function (q) { return q.y0; })), ly1 = Math.max.apply(null, bs.map(function (q) { return q.y1; }));
        var w = lx1 - lx0, d = ly1 - ly0, zoff = it.m[14] || 0, zfloor = -zoff;
        if (w < 550 || w > 1100 || d < 480) { return; }
        var gap = new THREE.Box3(new THREE.Vector3(b.min.x + 40, b.min.y + 40, 60), new THREE.Vector3(b.max.x - 40, b.max.y - 40, b.min.z - 40));
        var taken = wb.some(function (o, j) { return j !== i && o && o.intersectsBox(gap); }) || xb.some(function (o) { return o.intersectsBox(gap); });
        if (taken) { return; }
        var fw = Math.min(w - 50, 910), fd = Math.min(d + 20, 680), fh = Math.min(b.min.z - 50, 1880), fx = (lx0 + lx1) / 2 - fw / 2, fy = ly1 - fd - 20;
        var fm = kkFridge(fw, fd, fh);
        fm.position.set(fx, fy, zfloor);
        e.grp.add(fm);
        e.sty = (e.sty || []).concat([fm]);
        fridges++;
      });
    }
    if (A.dress !== 0) {
      seen.forEach(function (r) { if (r && r.kind === "tv" && r.low && r.low.length) { try { television(r.low); } catch (x) { /* the unit without it */ } } });
    }
    function reliefTexture() {
      var W = 512, H = 720, cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      var g = cv.getContext("2d"), s2 = 4711;
      var r2 = function () { s2 = (s2 * 16807) % 2147483647; return (s2 - 1) / 2147483646; };
      var BG = [228, 220, 205], LIT = [248, 244, 234], SHADE = [176, 163, 142], MID = [208, 198, 180];
      var mix = function (a, b2, t) {
        return "rgb(" + Math.round(a[0] + (b2[0] - a[0]) * t) + "," + Math.round(a[1] + (b2[1] - a[1]) * t) + "," + Math.round(a[2] + (b2[2] - a[2]) * t) + ")";
      };
      var tri = function (p, q, r, fill) {
        g.fillStyle = fill;
        g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.lineTo(r[0], r[1]); g.closePath(); g.fill();
      };
      var line = function (p, q, st, w) { g.strokeStyle = st; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); };
      g.fillStyle = mix(BG, BG, 0);
      g.fillRect(0, 0, W, H);
      [[0.74, 0.50, 4, 0.5], [0.87, 0.44, 5, 0.78], [1.02, 0.34, 6, 1.0]].forEach(function (R2, ri) {
        var base = H * R2[0], n = R2[2], tone = R2[3], step = W / n, peaks = [];
        for (var i = -1; i <= n; i++) {
          peaks.push({ x: (i + 0.5 + (r2() - 0.5) * 0.5) * step + (ri % 2 ? step * 0.3 : 0), h: H * R2[1] * (0.52 + 0.48 * r2()), w: step * (0.72 + 0.5 * r2()) });
        }
        peaks.sort(function (p, q) { return p.h - q.h; });
        peaks.forEach(function (pk) {
          var ap = [pk.x, base - pk.h], lf = [pk.x - pk.w, base], rf = [pk.x + pk.w * 0.92, base], mf = [pk.x + pk.w * (r2() - 0.5) * 0.3, base];
          tri(ap, lf, mf, mix(BG, LIT, tone));
          tri(ap, mf, rf, mix(BG, SHADE, tone));
          var la = [ap[0] + (lf[0] - ap[0]) * 0.46, ap[1] + (lf[1] - ap[1]) * 0.46];
          var lb = [pk.x - pk.w * 0.22, base - pk.h * 0.16], lc = [ap[0] + (mf[0] - ap[0]) * 0.66, ap[1] + (mf[1] - ap[1]) * 0.66];
          tri(la, lb, lc, mix(BG, MID, tone));
          var ra = [ap[0] + (rf[0] - ap[0]) * 0.4, ap[1] + (rf[1] - ap[1]) * 0.4];
          var rb = [pk.x + pk.w * 0.36, base - pk.h * 0.12], rc = [ap[0] + (mf[0] - ap[0]) * 0.55, ap[1] + (mf[1] - ap[1]) * 0.55];
          tri(ra, rb, rc, mix(BG, [150, 137, 118], tone));
          line(ap, mf, "rgba(255,253,246," + (0.75 * tone) + ")", 2.2);
          line(ap, lf, "rgba(120,106,88," + (0.28 * tone) + ")", 1.2);
          line(ap, rf, "rgba(98,86,70," + (0.4 * tone) + ")", 1.4);
          line(la, lb, "rgba(255,253,246," + (0.5 * tone) + ")", 1.3);
        });
        var hz = g.createLinearGradient(0, base - H * 0.16, 0, base);
        hz.addColorStop(0, "rgba(228,220,205,0)");
        hz.addColorStop(1, "rgba(228,220,205," + (ri < 2 ? 0.55 : 0) + ")");
        g.fillStyle = hz;
        g.fillRect(0, base - H * 0.16, W, H * 0.16);
      });
      for (var n2 = 0; n2 < 7000; n2++) {
        g.fillStyle = "rgba(" + (r2() < 0.5 ? "255,250,240," : "110,96,78,") + (0.025 + r2() * 0.045) + ")";
        g.fillRect(r2() * W, r2() * H, 1 + r2() * 2, 1 + r2() * 2);
      }
      var t = new THREE.CanvasTexture(cv);
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = 4;
      return t;
    }
    if (A.art !== 0 && cellN) {
      var best = null;
      (D.insts || []).forEach(function (it, i) {
        var rows = rowsOf(D, i).map(unpack).filter(function (b) { return b.x1 - b.x0 > 0.5 && b.y1 - b.y0 > 0.5 && b.z1 - b.z0 > 0.5; });
        if (rows.length !== 1 || !ents[i]) { return; }
        var b = rows[0], w = b.x1 - b.x0, h = b.z1 - b.z0, wy = it.m[13];
        if (b.y1 - b.y0 > 40 || w < 700 || h < 1600 || Math.abs(it.m[0] - 1) > 0.01) { return; }
        if (!best || wy < best.wy - 1 || (Math.abs(wy - best.wy) <= 1 && w > best.w)) { best = { i: i, b: b, w: w, h: h, wy: wy }; }
      });
      if (best) {
        var pb = best.b, aw = Math.min(680, best.w * 0.64), ah = aw * 1.38, fw = 20, fd = 34;
        var ax = (pb.x0 + pb.x1) / 2 - aw / 2, az = pb.z0 + best.h * 0.6 - ah / 2, fy = pb.y0;
        var F = new Merge(), fhex = "#f4f1ea";
        F.box(ax, fy - fd, az, aw, fd, fw, fhex, null);
        F.box(ax, fy - fd, az + ah - fw, aw, fd, fw, fhex, null);
        F.box(ax, fy - fd, az + fw, fw, fd, ah - 2 * fw, fhex, null);
        F.box(ax + aw - fw, fy - fd, az + fw, fw, fd, ah - 2 * fw, fhex, null);
        var fm = F.mesh(matte);
        fm.castShadow = true; fm.receiveShadow = true;
        var rt = reliefTexture();
        var pg = new THREE.PlaneGeometry(aw - 2 * fw, ah - 2 * fw);
        pg.rotateX(Math.PI / 2);
        var art = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: rt, bumpMap: rt, bumpScale: 9, roughness: 0.92, metalness: 0,
          envMapIntensity: 0.25 }));
        art.position.set(ax + aw / 2, fy - fd + 9, az + ah / 2);
        art.receiveShadow = true;
        var be = ents[best.i];
        be.grp.add(fm); be.grp.add(art);
        be.sty = (be.sty || []).concat([fm, art]);
      }
    }
    var room = A.room, wallM = null;
    if (room && room.x1 - room.x0 > 500) {
      var wc = document.createElement("canvas");
      wc.width = 256; wc.height = 256;
      var wg = wc.getContext("2d"), wi = wg.createImageData(256, 256), s3 = 11;
      var r3 = function () { s3 = (s3 * 16807) % 2147483647; return (s3 - 1) / 2147483646; };
      for (var wy2 = 0; wy2 < 256; wy2++) {
        for (var wx = 0; wx < 256; wx++) {
          var uu = wx / 255, vv = 1 - wy2 / 255;
          var sh = 1 - 0.2 * Math.exp(-uu / 0.07) - 0.1 * Math.exp(-vv / 0.05), nz2 = (r3() - 0.5) * 5;
          var al = uu < 0.55 ? 1 : Math.max(0, 1 - (uu - 0.55) / 0.45);
          var oo = (wy2 * 256 + wx) * 4;
          wi.data[oo] = (226 + nz2) * sh; wi.data[oo + 1] = (220 + nz2) * sh; wi.data[oo + 2] = (210 + nz2) * sh;
          wi.data[oo + 3] = Math.round(255 * al * al * (3 - 2 * al));
        }
      }
      wg.putImageData(wi, 0, 0);
      var wtex = new THREE.CanvasTexture(wc);
      wtex.encoding = THREE.sRGBEncoding;
      wallM = new THREE.MeshBasicMaterial({ map: wtex, transparent: true, side: THREE.DoubleSide });
      [[room.x0, 1], [room.x1, -1]].forEach(function (sd) {
        var x = sd[0], nx = sd[1], y0 = room.y || 0, d = room.d || 3000, h = room.h || 2600;
        var g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute([x, y0, 0, x, y0 - d, 0, x, y0 - d, h, x, y0, 0, x, y0 - d, h, x, y0, h], 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute([nx, 0, 0, nx, 0, 0, nx, 0, 0, nx, 0, 0, nx, 0, 0, nx, 0, 0], 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
        var mesh = new THREE.Mesh(g, wallM);
        mesh.receiveShadow = true;
        mesh.castShadow = false;
        mesh.renderOrder = 1;
        mesh.layers.set(1);
        S.add(mesh);
        walls.push({ m: mesh, s: new THREE.Object3D(), n: [nx, 0, x, y0] });
      });
    }
    var k = 0, to = 0, nk = 0, DAY = +A.day || 0.7;
    function show() {
      poolM.opacity = (DAY + (1 - DAY) * nk) * k * (+A.pool || (REAL ? 0.62 : 1));
      spillM.opacity = 0.34 * nk * k;
      haloM.opacity = (0.5 + 0.4 * nk) * k;
      lineM.color.copy(OFF).lerp(ON, k);
      if (wallM) { wallM.color.setScalar(1 - 0.66 * nk); }
    }
    show();
    return {
      cells: cellN, verts: pieces, fridges: fridges, hung: hung, seen: seen.map(function (r) { return r.kind; }),
      lights: function (on, now) { to = on ? 1 : 0; if (now) { k = to; show(); } },
      night: function (v) { nk = v; show(); },
      step: function (dt) {
        if (k === to) { return false; }
        if (Math.abs(to - k) < 0.004) { k = to; } else { k += (to - k) * (1 - Math.exp(-dt / 420)); }
        show();
        return true;
      },
      level: function () { return k; }
    };
  }
  function mark(n) { try { performance.mark("l3b-" + n); } catch (e) { /* no timeline */ } }
  function buildLive(D, opt) {
    var G = opt.guest || null, reduced = !!opt.reduced || !!G, M0 = G ? (D.insts || []).map(function (it) { return it.m; }) : null;
    APART = D.apart ? 1 : 0;
    shapesOf(D);
    mark("in");
    var canvas = document.createElement("canvas");
    canvas.className = "l3c";
    var R = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance" }); R.debug.checkShaderErrors = false;
    var coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), slow = [], settled = dpr <= 1.25;
    R.setPixelRatio(dpr);
    R.outputEncoding = THREE.sRGBEncoding;
    R.toneMapping = THREE.NoToneMapping;
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.shadowMap.autoUpdate = false;
    var bg = new THREE.Color(opt.bg || "#f7f5f0");
    R.setClearColor(bg, 1);
    var S = new THREE.Scene();
    mark("gl");
    S.environment = opt.noEnv ? null : studioEnvironment(R);
    mark("env");
    S.fog = new THREE.Fog(bg, 8000, 30000);
    var SHOW = !!D.atelier, AMB = null, EYE = null;
    var KR = SHOW && window.KKRoom && (D.room3 || opt.roomBake) && !opt.noRoom ? window.KKRoom(THREE, { rowsOf: rowsOf, unpack: unpack, METAL: METAL_ROLE, openMatrix: openMatrix }) : null;
    var RM = null, RP = KR ? KR.layOut(D) : null; if (RP && !RP.rooms.length) { KR = RP = null; }
    var COOK = KR ? (D._cook = KR.cookers(D, RP)) : (D._cook = null), HOME = 0, FOV_V = KR ? KR.K.fov : LIVE.fov;
    REVEAL = KR ? 1.4 : 0.8;                         // the fronts' joint: 2.8 mm, dark, as the shop leaves it
    REAL = SHOW && D.atelier.real !== 0 ? 1 : 0;
    if (REAL) {
      EXPO = +D.atelier.exposure || 0.98;
      R.toneMapping = THREE.ACESFilmicToneMapping;
      R.toneMappingExposure = EXPO;
      S.fog.color.copy(untone(bg));
      LP.edge = 0.03; LP.seam = 0.26;
      LP.bk2Amb = 0.27; LP.bk2Key = 1.08; LP.bk2Fill = 0.14; LP.bk2Floor = 1.0;
    }
    var OAK = SHOW && D.atelier.floor !== "tiles";
    if (OAK) { LP.tiles = 0; }
    if (SHOW) { if (D.atelier.light) { Object.keys(D.atelier.light).forEach(function (k) { LP[k] = D.atelier.light[k]; }); } }
    var tx = roomTextures(512);
    if (OAK) {
      try {
        var fcx = tx.floor.image.getContext("2d");
        fcx.fillStyle = D.atelier.wash || (REAL ? "rgba(224,214,199,0.26)" : "rgba(224,214,199,0.5)");
        fcx.fillRect(0, 0, tx.floor.image.width, tx.floor.image.height);
        tx.floor.needsUpdate = true;
      } catch (x) { /* the planks as they are */ }
    }
    mark("tex");
    var CLAY = { value: lin("#ece8e1") };
    var edgeM = new THREE.LineBasicMaterial({ color: 0x16181d, transparent: true, opacity: LP.edge });
    var seamM = new THREE.LineBasicMaterial({ color: 0x0c0d10, transparent: true, opacity: LP.seam });
    var contactM = null;
    var defs = {}, ents = [], all = [], allPts = [];
    var BAKE = KR ? null : readBake(D), XTRA = null;
    if (BAKE) {
      SUBDIV = BAKE.g;
      try {
        XTRA = roomExtras(D);
        var okBake = true;
        (D.insts || []).forEach(function (it, i) {
          var src = it.p ? i : it.s;
          if (defs[src] === undefined) { defs[src] = D.insts[src] && D.insts[src].p ? liveDef(D.insts[src].p, D.tiles || {}) : null; }
          var n = 0;
          bakeList(defs[src], XTRA[i]).forEach(function (item) { n += geoOf(item).attributes.position.count; });
          var a = BAKE.a[i];
          if (n !== (BAKE.n[i] || 0) || (n && (!a || a.length !== n))) { okBake = false; }
        });
        if (!okBake) { BAKE = null; }
      } catch (x) { BAKE = null; }
      SUBDIV = 0;
      if (!BAKE) { defs = {}; XTRA = null; }
    }
    if (!XTRA) { XTRA = roomExtras(D); }
    if (BAKE || KR) { LP.ao = 0; }
    var REST = D.restPhoto && D.restPhoto.src && (!D.restPhoto.id || D.restPhoto.id === "hero") ? D.restPhoto : null;
    var photo = null, photoReady = false, photoOn = false;
    if (REST) {
      photo = document.createElement("img");
      photo.className = "l3photo";
      photo.alt = "";
      photo.setAttribute("aria-hidden", "true");
      photo.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;" +
        "pointer-events:none;opacity:0;transition:opacity 500ms ease;z-index:1;filter:none;transform:none;will-change:auto;";
      photo.onload = function () { photoReady = true; kick(); };
      photo.src = REST.src;
    }
    var vign = document.createElement("div");
    vign.className = "l3vign";
    vign.setAttribute("aria-hidden", "true");
    vign.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2;" +
      "background:radial-gradient(ellipse 75% 70% at 50% 46%, rgba(24,18,12,0) 55%, rgba(24,18,12,0.13) 100%);";
    (D.insts || []).forEach(function (it, i) {
      var src = it.p ? i : it.s;
      if (defs[src] === undefined) { defs[src] = D.insts[src] && D.insts[src].p ? liveDef(D.insts[src].p, D.tiles || {}) : null; }
      var def = defs[src];
      if (!def) { ents[i] = null; return; }
      var e = { i: i, dim: { value: 0 }, dimTo: 0, bmats: [], fmats: [], blines: [], flines: [], movers: [],
                bf: 1, ff: 1, contact: null, meshes: [], openU: { value: 1 } };
      var anim = new THREE.Group(), grp = new THREE.Group();
      grp.matrixAutoUpdate = false;
      grp.matrix.fromArray(it.m);
      anim.add(grp);
      var mats = {}, boff = 0, bytes = BAKE ? BAKE.a[i] : null;
      var lit = function (geo) {
        if (!BAKE) { return geo; }
        var g2 = withLight(geo, bytes, boff, BAKE.max);
        boff += geo.attributes.position.count;
        return g2;
      };
      var matFor = function (base, front) {
        var k = base.uuid + (front ? "f" : "b");
        if (mats[k]) { return mats[k]; }
        var m = base.clone();
        if (BAKE) { m.vertexColors = true; }
        m.userData = { op0: base.opacity, tr0: base.transparent, slot: (base.userData || {}).slot || "" };
        dimmable(m, e.dim, CLAY);
        (front ? e.fmats : e.bmats).push(m);
        return (mats[k] = m);
      };
      var holders = {}, made = {};
      Object.keys(def.movers).forEach(function (k) {
        var md = def.movers[k], piv = new THREE.Group(), inner = new THREE.Group();
        piv.position.set(md.pivot[0], md.pivot[1], md.pivot[2]);
        inner.position.set(-md.pivot[0], -md.pivot[1], -md.pivot[2]);
        piv.add(inner);
        grp.add(piv);
        holders[k] = inner;
        made[k] = { def: md, piv: piv, inner: inner, p: 0, off: 0, anim: null, e: e,
                    wc: new THREE.Vector3(md.c[0], md.c[1], md.c[2]).applyMatrix4(grp.matrix) };
        if (md.foldOf === undefined) { e.movers.push(made[k]); }
      });
      Object.keys(made).forEach(function (k) {
        var mv = made[k], cm = made[mv.def.foldOf];
        if (mv.def.foldOf !== undefined && cm) { cm.inner.add(mv.piv); cm.sub = mv; }
      });
      def.geos.forEach(function (g) {
        var front = g.mv >= 0, ud = g.mat.userData || {};
        var mesh = new THREE.Mesh(lit(g.geo), matFor(g.mat, front));
        mesh.userData.md = front && def.movers[g.mv] ? def.movers[g.mv] : null;
        mesh.castShadow = !ud.glass && !ud.glow;
        e.meshes.push([mesh, mesh.castShadow]);
        if (g.fr) { (e.fr || (e.fr = [])).push(mesh); }
        mesh.receiveShadow = !ud.glass;
        if (ud.glass) { mesh.renderOrder = 2; }
        (front && holders[g.mv] ? holders[g.mv] : grp).add(mesh);
      });
      def.lineGeos.forEach(function (g) {
        if (KR) { return; }                            // a photograph has no drawn lines
        var front = g.mv >= 0, lm = (g.seam ? seamM : edgeM).clone();
        lm.userData = { op0: lm.opacity };
        (front ? e.flines : e.blines).push(lm);
        (front && holders[g.mv] ? holders[g.mv] : grp).add(new THREE.LineSegments(g.geo, lm));
      });
      var xt = XTRA[i];
      if (xt) {
        Object.keys(xt.buckets).forEach(function (k) {
          var xb = xt.buckets[k];
          if (!xb.n) { return; }
          var ud = xb.mat.userData || {};
          var xm = new THREE.Mesh(lit(xb._geo || bucketGeo(xb)), matFor(xb.mat, false));
          xm.castShadow = !ud.glow && !ud.noShadow;
          xm.receiveShadow = !ud.glow;
          e.meshes.push([xm, xm.castShadow]);
          grp.add(xm);
        });
        if (xt.edges.length && !KR) {
          var xg = new THREE.BufferGeometry();
          xg.setAttribute("position", new THREE.Float32BufferAttribute(xt.edges, 3));
          var xl = edgeM.clone();
          xl.userData = { op0: xl.opacity };
          e.blines.push(xl);
          grp.add(new THREE.LineSegments(xg, xl));
        }
      }
      grp.updateMatrixWorld(true);
      var lo = def.lo, hi = def.hi;
      if (LP.contact > 0 && !BAKE && !KR) {
        var foot = new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]).applyMatrix4(grp.matrix);
        if (foot.z < 160) {
          var cw = hi[0] - lo[0], cd = hi[1] - lo[1], pad = Math.min(cw, cd) * 0.18 + 60;
          contactM = contactM || new THREE.MeshBasicMaterial({ map: tx.contact, transparent: true, opacity: LP.contact,
            depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
          var cm = contactM.clone();
          var ct = new THREE.Mesh(new THREE.PlaneGeometry((cw + 2 * pad) / 0.66, (cd + 2 * pad) / 0.66), cm);
          ct.position.set((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2] + 0.4 - foot.z);
          ct.renderOrder = 1;
          grp.add(ct);
          e.contact = cm;
        }
      }
      e.pts = [];
      [0, 1].forEach(function (a) { [0, 1].forEach(function (b) { [0, 1].forEach(function (c) {
        e.pts.push(new THREE.Vector3([lo, hi][a][0], [lo, hi][b][1], [lo, hi][c][2]).applyMatrix4(grp.matrix));
      }); }); });
      e.anim = anim;
      e.grp = grp;
      S.add(anim);
      ents[i] = e;
      all.push(i);
      allPts.push.apply(allPts, e.pts);
    });
    if (!all.length) { throw new Error("nothing to draw"); }
    mark("boxes");
    S.traverse(function (o) {
      var m = o.material, ud = (m && m.userData) || {};
      var glow = m && m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.01;
      if (o.isLineSegments || (o.isMesh && (ud.glass || ud.glow || ud.tr0 === true || glow || m.map === tx.contact || m.map === tx.shade))) {
        o.layers.set(1);
      }
    });
    var walls = [];
    (KR ? [] : D.walls || []).forEach(function (w) {
      var x0 = w[0], y0 = w[1], x1 = w[2], y1 = w[3], top = w[4], nx = w[5], ny = w[6];
      var len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
      if (len < 10) { return; }
      var T = 120, wmap = tx.wall.clone();
      wmap.needsUpdate = true;
      wmap.repeat.set(len / 1000, top / 1000);
      var mesh = new THREE.Mesh(new THREE.BoxGeometry(len, T, top),
        new THREE.MeshStandardMaterial({ map: wmap, roughness: 0.95, metalness: 0 }));
      var ang = Math.atan2(-nx, ny);
      mesh.rotation.z = ang;
      mesh.position.set((x0 + x1) / 2 - nx * (T / 2 + 1), (y0 + y1) / 2 - ny * (T / 2 + 1), top / 2);
      mesh.receiveShadow = true;
      S.add(mesh);
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(len, 350),
        new THREE.MeshBasicMaterial({ map: tx.shade, transparent: true, depthWrite: false }));
      sh.rotation.z = ang + Math.PI;
      sh.position.set((x0 + x1) / 2 + nx * 175, (y0 + y1) / 2 + ny * 175, 0.6);
      S.add(sh);
      walls.push({ m: mesh, s: sh, n: [nx, ny, x0, y0] });
    });
    var ROOMS = D.rooms && D.rooms.length === (D.insts || []).length ? D.rooms : null, XO = [], FOV = null;
    var bb = new THREE.Box3().setFromPoints(allPts);
    var bc = bb.getCenter(new THREE.Vector3()), bsz = bb.getSize(new THREE.Vector3());
    var span = Math.max(bsz.x, bsz.y) + 60000, fmap = tx.floor.clone();
    fmap.needsUpdate = true;
    fmap.repeat.set(span / tx.floorMM, span / tx.floorMM);
    fmap.anisotropy = Math.min(4, R.capabilities.getMaxAnisotropy());
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(span, span),
      new THREE.MeshStandardMaterial({ map: fmap, roughness: LP.tiles ? 0.3 : 0.55, metalness: 0 }));
    floor.position.set(bc.x, bc.y, -0.5);
    floor.receiveShadow = true;
    if (!KR) { S.add(floor); }
    if (BAKE && BAKE.floor) {
      var fd = BAKE.floor, rgba = new Uint8Array(fd.w * fd.h * 4);
      for (var fk = 0; fk < fd.w * fd.h; fk++) {
        rgba[fk * 4] = rgba[fk * 4 + 1] = rgba[fk * 4 + 2] = fd.d[fk]; rgba[fk * 4 + 3] = 255;
      }
      var ftx = new THREE.DataTexture(rgba, fd.w, fd.h, THREE.RGBAFormat);
      ftx.magFilter = THREE.LinearFilter;
      ftx.minFilter = THREE.LinearFilter;
      ftx.needsUpdate = true;
      var fov = new THREE.Mesh(new THREE.PlaneGeometry(fd.w * fd.c, fd.h * fd.c),
        new THREE.MeshBasicMaterial({ map: ftx, transparent: true, blending: THREE.MultiplyBlending,
                                      premultipliedAlpha: true, depthWrite: false }));
      fov.position.set(fd.x0 + fd.w * fd.c / 2, fd.y0 + fd.h * fd.c / 2, 0.2);
      fov.renderOrder = 1;
      S.add(fov);
      FOV = { m: fov, t: ftx, d: fd };
    }
    var extraN = 0;
    D._xb = null;
    (D.extras || []).forEach(function (ex) {
      (ex && ex.t || []).forEach(function (grp, gi) {
        var at = String(grp[0] || "#b9b4aa").split("@"), a = grp[1] || [], op = at[1] ? Math.max(0.1, Math.min(0.95, +at[1] || 0.4)) : 1;
        if (a.length < 9 || a.length % 9) { return; }
        if (ex.t.length === 1 && a.length === 108) {
          var fb = new THREE.Box3(), fv = new THREE.Vector3(), near = null, nd = 1e12;
          for (var fk = 0; fk < 108; fk += 3) { fb.expandByPoint(fv.set(a[fk], a[fk + 1], a[fk + 2])); }
          var fc = fb.getCenter(new THREE.Vector3());
          all.forEach(function (j) {
            var cc = new THREE.Box3().setFromPoints(ents[j].pts).getCenter(new THREE.Vector3()), dd = cc.distanceToSquared(fc);
            if (dd < nd) { nd = dd; near = ents[j]; }
          });
          if (near && fb.max.z - fb.min.z >= 1400 && fb.max.z - fb.min.z <= 2150) {
            var inv = new THREE.Matrix4().copy(near.grp.matrix).invert(), lb = new THREE.Box3();
            [fb.min.x, fb.max.x].forEach(function (x) { [fb.min.y, fb.max.y].forEach(function (y) { [fb.min.z, fb.max.z].forEach(function (z) {
              lb.expandByPoint(fv.set(x, y, z).applyMatrix4(inv));
            }); }); });
            var lw = lb.max.x - lb.min.x, ld = lb.max.y - lb.min.y;
            if (lw >= 480 && lw <= 1150 && ld >= 480 && ld <= 950) {
              var fg = kkFridge(lw, ld, lb.max.z - lb.min.z), hold = new THREE.Group();
              fg.position.set(lb.min.x, lb.min.y, lb.min.z);
              hold.matrixAutoUpdate = false;
              hold.matrix.copy(near.grp.matrix);
              hold.add(fg);
              S.add(hold);
              XO.push([ex.r, hold, ex._k]);
              hold.updateMatrixWorld(true);
              extraN += 12;
              return;
            }
          }
        }
        var sq = KR && op >= 1 ? KR.squared(a) : null;
        if (sq) {
          var big = sq.some(function (b) { return b[5] - b[2] > 1900 || (b[2] > 1900 && Math.max(b[3] - b[0], b[4] - b[1]) > 900); });
          var bare = big && (at[0] === "#b9b4aa" || !grp[0]);
          var bm = new THREE.MeshStandardMaterial({ color: lin(bare ? KR.K.wall : (/^#[0-9a-f]{6}$/i.test(at[0]) ? at[0] : "#b9b4aa")), roughness: bare ? 0.9 : 0.62, metalness: 0, envMapIntensity: LP.env * 0.6 });
          sq.forEach(function (b) {
            var bg2 = new THREE.BoxGeometry(b[3] - b[0], b[4] - b[1], b[5] - b[2]);
            bg2.translate((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
            bg2.userData = { it: [["b", 0, 24]] };
            var bx = new THREE.Mesh(bg2, bm);
            bx.userData.whole = big;
            S.add(bx);
            XO.push([ex.r, bx, ex._k]);
          });
          (D._xb || (D._xb = [])).push.apply(D._xb, sq);
          extraN += sq.length * 12;
          return;
        }
        var xg = new THREE.BufferGeometry();
        xg.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
        xg.computeVertexNormals();
        var xmat = new THREE.MeshStandardMaterial({ color: lin(/^#[0-9a-f]{6}$/i.test(at[0]) ? at[0] : "#b9b4aa"), roughness: op < 1 ? 0.08 : 0.62,
          metalness: 0, side: THREE.DoubleSide, envMapIntensity: op < 1 ? 1.4 : LP.env * 0.6, transparent: op < 1, opacity: op, depthWrite: op >= 1 });
        var xm = new THREE.Mesh(xg, xmat);
        xm.castShadow = op >= 1;
        xm.receiveShadow = op >= 1;
        if (op < 1) { xm.renderOrder = 2; xm.layers.set(1); }
        S.add(xm);
        XO.push([ex.r, xm, ex._k]);
        extraN += a.length / 9;
      });
    });
    var STY = null, THINGS = [], WALK = null;                    // THINGS: what stands in the room beside the cabinets; WALK: he stands in it himself
    if (SHOW) {
      try { STY = atelier(D, S, ents, walls, R); STY.lights(true, true); }
      catch (x) { STY = null; if (window.console) { window.console.warn("atelier", x); } }
    }
    if (KR) { roomStands(); }
    function roomStands() {
      S.environment = null;
      S.fog = null;
      R.toneMapping = THREE.NoToneMapping;
      var list = [], worn = {}, seenM = {}, kOf = function (i) { return RP.of[i] >= 0 ? RP.of[i] : 0; };
      KR.dress({ D: D, P: RP, S: S, tex: scanTex, use: scanUse }).forEach(function (x) { XO.push([undefined, x[0], x[1]]); });
      THINGS = S.children.filter(function (o) { return !o.isLight && !ents.some(function (e) { return e && e.anim === o; }); });
      RM = KR.stand({ D: D, P: RP, S: S, R: R, bg: bg, coarse: coarse, list: list, tex: scanTex, solo: !!G, kick: function () { if (G && G.kick) { G.kick(); } }, before: function (stand) {
        var take = function (mesh, k, fix, e) {
          var m = mesh.material, ud = m.userData || {}, glass = ud.glass || (m.transparent && m.opacity < 0.95 && !ud.op0) || (ud.op0 && ud.op0 < 0.95);
          if (!m.isMeshStandardMaterial || ud.glow) { return; }
          mesh.castShadow = mesh.receiveShadow = false;
          if (seenM[m.uuid] === undefined) {
            if (ud.op0 !== undefined) { seenM[m.uuid] = m; stand.wear(m, k, glass ? (m.color.r > m.color.b * 1.3 ? "brown" : "clear") : 0, e && e.openU); }
            else { seenM[m.uuid] = null; }
          }
          if (!seenM[m.uuid]) {                         // a material the rooms share: each room's own copy
            var ck = m.uuid + "|" + (e ? "e" + e.i : k);
            if (!worn[ck]) { worn[ck] = m.clone(); worn[ck].userData = Object.assign({}, ud); stand.wear(worn[ck], k, glass ? "clear" : 0, e && e.openU); }
            mesh.material = worn[ck];
          }
          if (glass) { return; }
          mesh.updateMatrixWorld(true);
          var c = m.map ? (opt.roomBake ? KR.meanOf(m.map) : [0.5, 0.5, 0.5]) : m.color.toArray(), col = mesh.geometry.attributes.color;
          if (m.map) { c = c.map(function (x, q) { return x * m.color.toArray()[q]; }); }
          if (col && opt.roomBake) { var s3 = [0, 0, 0]; for (var q = 0; q < col.count; q += 3) { s3[0] += col.getX(q); s3[1] += col.getY(q); s3[2] += col.getZ(q); } c = s3.map(function (x) { return x / Math.ceil(col.count / 3); }); }
          list.push({ mesh: mesh, room: k, md: mesh.userData.md || null, alb: c.map(function (x) { return Math.min(0.86, x) * (1 - 0.35 * m.metalness); }), fix: fix, solid: !(m.metalness > 0.7 && fix), occ: mesh.userData.occ || null, deco: !!fix, own: e ? e.i : -1, world: mesh.matrixWorld.clone() });
        };
        all.forEach(function (j) {
          var e = ents[j], own = {};
          e.meshes.forEach(function (m) { own[m[0].uuid] = 1; });
          e.anim.updateMatrixWorld(true);
          e.grp.traverse(function (o) { if (o.isMesh) { take(o, kOf(j), own[o.uuid] ? 0 : 2, e); } });
        });
        XO.forEach(function (x) { x[1].traverse(function (o) { if (o.isMesh) { take(o, x[2] || 0, o.userData.whole ? 0 : (o.userData.fix || 4), null); } }); });
      } });
      HOME = 0;
      var best = -1;
      RP.rooms.forEach(function (r, k) { var w = r.insts.length; if (w > best) { best = w; HOME = k; } });
      vign.style.display = "none";
    }
    var cam = new THREE.PerspectiveCamera(FOV_V, 1.4, 20, 400000);
    cam.up.set(0, 0, 1);
    var cur = { t: new THREE.Vector3(), az: -1.2, el: 0.45, r: 6000 }, base = null, glide = null;
    var focus = -1, zoomF = 1, zoomTo = 1, touched = false, W = 0, H = 0;
    function viewById(id) {
      var v = null;
      (D.views || []).forEach(function (x) { if (x.id === id) { v = x; } });
      return v;
    }
    function lineOf(i) { return i >= 0 && D.lines && D.lines[i] && D.lines[i].length ? D.lines[i] : null; }
    function useRest() { return !!REST && cam.aspect >= 1.0 && cam.aspect <= (+REST.aspect || REST_ASPECT) + 0.01; }
    function viewState(i) {
      if (RM) { RM.mind = lineOf(i) || null; return RM.viewFor(lineOf(i) ? lineOf(i) : RP.rooms[HOME].insts, !lineOf(i), ents, cam.aspect, viewById("hero"), fitPersp); }
      if (i < 0 && !lineOf(i) && useRest()) {
        var rc = restCamera(D, "hero");
        if (rc) {
          var rt = new THREE.Vector3(rc.target[0], rc.target[1], rc.target[2]);
          var rd = new THREE.Vector3(rc.pos[0], rc.pos[1], rc.pos[2]).sub(rt), rr = rd.length();
          return { t: rt, az: Math.atan2(rd.y, rd.x), el: Math.asin(clamp(rd.z / rr, -1, 1)), r: rr };
        }
      }
      var list = lineOf(i), v = (list && viewById("line" + i)) || viewById("hero");
      var dir = v && v.dir ? v.dir : [0.45, -0.78, 0.43];
      var pts = [];
      (list || all).forEach(function (j) { if (ents[j]) { pts.push.apply(pts, ents[j].pts); } });
      if (!pts.length) { pts = allPts; }
      var tmp = new THREE.PerspectiveCamera(LIVE.fov, cam.aspect, 20, 400000);
      tmp.up.set(0, 0, 1);
      var d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
      var c = fitPersp(tmp, pts, d, list ? 0.8 : 0.88);
      return { t: c.clone(), az: Math.atan2(d.y, d.x), el: Math.asin(clamp(d.z, -1, 1)), r: tmp.position.distanceTo(c) };
    }
    function copyState(a, b) {
      a.t = (a.t || new THREE.Vector3()).copy(b.t); a.az = b.az; a.el = b.el; a.r = b.r;
      return a;
    }
    function angDiff(a) { while (a > Math.PI) { a -= 2 * Math.PI; } while (a < -Math.PI) { a += 2 * Math.PI; } return a; }
    function glideTo(st, ms, ease) {
      if (reduced || !ms) { copyState(cur, st); glide = null; kick(); return; }
      glide = { a: copyState({}, cur), b: st, t: 0, ms: ms, ease: ease || easeIO };
      kick();
    }
    function place() {
      if (WALK && WALK.on) { WALK.seat(cam); cam.updateMatrixWorld(true); return; }
      if (G) { G.seat(cam); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); return; }
      var r = cur.r * zoomF, ce = Math.cos(cur.el);
      cam.position.set(cur.t.x + r * ce * Math.cos(cur.az), cur.t.y + r * ce * Math.sin(cur.az), cur.t.z + r * Math.sin(cur.el));
      cam.lookAt(cur.t);
      cam.near = Math.max(20, r * 0.015);
      cam.far = r * 40;
      cam.updateProjectionMatrix();
      if (RM) { return; }
      if (EYE) {
        var back = (1 - Math.cos(angDiff(cur.az - (base ? base.az : cur.az)))) / 2;
        EYE.intensity = 0.75 * back;
        EYE.position.copy(cam.position); EYE.position.z = Math.max(EYE.position.z, cur.t.z + r * 0.35);
        EYE.target.position.copy(cur.t); EYE.target.updateMatrixWorld();
      }
      S.fog.near = r * 1.8;
      S.fog.far = r * 6;
      walls.forEach(function (w) {
        var n = w.n, vis = (cam.position.x - n[2]) * n[0] + (cam.position.y - n[3]) * n[1] > 0;
        w.m.visible = vis;
        w.s.visible = vis;
      });
    }
    var L = lightRig(S, coarse ? 1024 : 2048);
    if (SHOW) { L.key.color.set(D.atelier.key || "#ffefdc"); }
    if (BAKE && BAKE.liveKey) {
      L.hemi.intensity = 0;
      L.fill.intensity = LP.bk2Fill;
      L.rim.intensity = LP.bkRim;
      L.key.intensity = LP.bk2Key;
      AMB = new THREE.AmbientLight(0xffffff, LP.bk2Amb);
      S.add(AMB);
      floor.material.color.setScalar(LP.bk2Floor);
    } else if (BAKE) {
      L.hemi.intensity = 0;
      L.fill.intensity = 0;
      L.rim.intensity = LP.bkRim;
      L.key.intensity = LP.bkKey;
      L.key.castShadow = false;
      S.add(new THREE.AmbientLight(0xffffff, LP.bkAmb));
      R.shadowMap.enabled = false;
    }
    if (KR) { [L.hemi, L.key, L.fill, L.rim].forEach(function (x) { x.visible = false; }); R.shadowMap.enabled = false; }
    if (!KR) { EYE = new THREE.DirectionalLight(0xfffaf2, 0); S.add(EYE); S.add(EYE.target); }
    var SUNM = null, SUN0 = +(D.atelier && D.atelier.sunK) || 0.55;
    if (REAL) {
      L.hemi.color.set(0xf4f6fb);
      L.hemi.groundColor.set(D.atelier.floor === "tiles" ? 0xcfc8bb : 0xc49a66);
      L.hemi.intensity = 0.2;
      if (D.atelier.sunDecal === 1) {
        var sb = new THREE.Box3().setFromPoints(allPts), sc3 = sb.getCenter(new THREE.Vector3()), ss = sb.getSize(new THREE.Vector3());
        var sv = viewState(-1), sf = new THREE.Vector3(Math.cos(sv.az), Math.sin(sv.az), 0), sside = new THREE.Vector3(-sf.y, sf.x, 0);
        var sdir = sf.clone().multiplyScalar(LP.kf).addScaledVector(sside, LP.ks).normalize();     // from the furniture toward the lamp, on the floor
        var W0 = Math.min(1700, Math.max(900, Math.max(ss.x, ss.y) * 0.34)), H0 = W0 * 1.25, sk = 0.9;
        var org = sc3.clone().addScaledVector(sf, Math.max(ss.x, ss.y) * 0.16 + Math.min(ss.x, ss.y) * 0.5 + 420).addScaledVector(sside, -W0 * 0.2);
        var across = new THREE.Vector3(-sdir.y, sdir.x, 0), pos = [], uv = [];
        for (var pi = 0; pi < 2; pi++) {
          for (var pj = 0; pj < 3; pj++) {
            var u0 = pi * 0.5 + 0.02, u1 = pi * 0.5 + 0.48, v0 = pj / 3 + 0.015, v1 = (pj + 1) / 3 - 0.015;
            var P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(function (q) {
              return org.clone().addScaledVector(across, (q[0] - 0.5) * W0).addScaledVector(sdir, q[1] * H0 * sk);
            });
            [0, 1, 2, 0, 2, 3].forEach(function (k) { pos.push(P[k].x, P[k].y, 0.9); });
            [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]].forEach(function (q) { uv.push(q[0], q[1]); });
          }
        }
        var sg = new THREE.BufferGeometry();
        sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        sg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        var scv = document.createElement("canvas");
        scv.width = scv.height = 64;
        var sx2 = scv.getContext("2d"), sgr = sx2.createRadialGradient(32, 26, 4, 32, 30, 44);
        sgr.addColorStop(0, "#ffffff"); sgr.addColorStop(0.7, "#b9b9b9"); sgr.addColorStop(1, "#5a5a5a");
        sx2.fillStyle = sgr;
        sx2.fillRect(0, 0, 64, 64);
        SUNM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(scv), color: lin("#ffd7a0"), transparent: true, opacity: SUN0,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true });
        var sun = new THREE.Mesh(sg, SUNM);
        sun.renderOrder = 2;
        sun.layers.set(1);
        S.add(sun);
      }
    }
    var SUN = null, MIR = null;
    if (REAL && D.atelier.sun !== 0 && !KR) {
      var sl = new THREE.SpotLight(D.atelier.sunC || "#ffdfb4", +D.atelier.sunK || 2.3, 0, 0.3, 0.3, 0);
      sl.castShadow = true;
      sl.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
      sl.shadow.bias = -0.0004;
      sl.shadow.normalBias = 2;
      var fr = new THREE.Shape();
      fr.moveTo(-5, -5); fr.lineTo(5, -5); fr.lineTo(5, 5); fr.lineTo(-5, 5); fr.closePath();
      for (var wi = 0; wi < 2; wi++) {
        for (var wj = 0; wj < 3; wj++) {
          var hx0 = -0.5 + wi * 0.5 + 0.022, hx1 = hx0 + 0.456, hy0 = -0.5 + wj / 3 + 0.016, hy1 = hy0 + 1 / 3 - 0.032;
          var hole = new THREE.Path();
          hole.moveTo(hx0, hy0); hole.lineTo(hx0, hy1); hole.lineTo(hx1, hy1); hole.lineTo(hx1, hy0); hole.closePath();
          fr.holes.push(hole);
        }
      }
      var gobo = new THREE.Mesh(new THREE.ShapeGeometry(fr), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
      gobo.castShadow = true;
      gobo.frustumCulled = false;
      gobo.up.set(0, 0, 1);
      S.add(sl); S.add(sl.target); S.add(gobo);
      SUN = { l: sl, g: gobo, k0: sl.intensity };
    }
    var ROOMENV = null;
    function studioShell(rad, at) {
      var g = new THREE.Group(), sph = new THREE.SphereGeometry(rad, 32, 16);
      sph.rotateX(Math.PI / 2);
      var pa = sph.attributes.position, cols = [];
      for (var i = 0; i < pa.count; i++) {
        var t = pa.getZ(i) / rad, v = 0.20 + 0.12 * t;
        cols.push(v * 1.0, v * 0.985, v * 0.96);
      }
      sph.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      g.add(new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
      var u = rad / 20;
      [[[0, 0, 1], 18, 18, 0.30, [1, 1, 1]], [[0.1, -1, 0.2], 12, 10, 1.1, [1, 0.98, 0.95]],
       [[-0.5, -1, 1.5], 11, 8, 2.2, [1, 0.96, 0.9]], [[0.85, -0.45, 0.25], 8, 10, 0.9, [0.9, 0.95, 1]],
       [[0.35, 1.0, 0.45], 16, 3, 1.0, [0.92, 0.96, 1]]].forEach(function (q) {
        var m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false });
        m.color.setRGB(q[3] * q[4][0], q[3] * q[4][1], q[3] * q[4][2]);
        var pl = new THREE.Mesh(new THREE.PlaneGeometry(q[1] * u, q[2] * u), m);
        pl.position.set(q[0][0], q[0][1], q[0][2]).normalize().multiplyScalar(16 * u);
        pl.lookAt(0, 0, 0);
        g.add(pl);
      });
      g.position.copy(at);
      return g;
    }
    function captureRoom() {
      if (RM) { ROOMENV = -1; RP.rooms.forEach(function (r, k) { if (k === HOME) { RM.reflect(k); } }); return; }
      if (!REAL || lite || ROOMENV) { return; }
      var gm = Object.keys(MAT).map(function (k) { return MAT[k]; })
        .filter(function (m) { return m && m.userData && (m.userData.gloss || m.userData.glass); });
      if (!gm.length || !allPts.length) { ROOMENV = -1; return; }
      var shell = null, fog = S.fog, crt = null, pm = null;
      try {
        var bb3 = new THREE.Box3().setFromPoints(allPts), c3 = bb3.getCenter(new THREE.Vector3()), z3 = bb3.getSize(new THREE.Vector3());
        var st = viewState(-1), toward = new THREE.Vector3(Math.cos(st.az), Math.sin(st.az), 0);
        var at = c3.clone().addScaledVector(toward, Math.min(st.r * 0.35, Math.max(z3.x, z3.y) * 0.5 + 900));
        at.z = Math.min(1500, bb3.min.z + z3.z * 0.6 + 200);
        shell = studioShell(Math.max(9000, z3.length() * 2.5), at);
        S.add(shell);
        S.fog = null;
        crt = new THREE.WebGLCubeRenderTarget(coarse ? 128 : 256, { format: THREE.RGBAFormat, generateMipmaps: true,
          minFilter: THREE.LinearMipmapLinearFilter });
        var cc = new THREE.CubeCamera(30, 400000, crt);
        cc.position.copy(at);
        cc.update(R, S);
        pm = new THREE.PMREMGenerator(R);
        ROOMENV = pm.fromCubemap(crt.texture).texture;
        gm.forEach(function (m) { m.envMap = ROOMENV; m.envMapIntensity = m.userData.glass ? 1.6 : LP.glossEnv; m.needsUpdate = true; });
      } catch (e) { ROOMENV = -1; }
      S.fog = fog;
      if (shell) {
        S.remove(shell);
        shell.traverse(function (o) { if (o.geometry) { o.geometry.dispose(); } if (o.material) { o.material.dispose(); } });
      }
      if (crt) { crt.dispose(); }
      if (pm) { pm.dispose(); }
    }
    function seatSun() {
      if (!SUN) { return; }
      var bb2 = new THREE.Box3().setFromPoints(allPts), c2 = bb2.getCenter(new THREE.Vector3()), z2 = bb2.getSize(new THREE.Vector3());
      var r2 = Math.max(z2.length() / 2, 400);
      var kd = new THREE.Vector3().subVectors(L.key.position, L.key.target.position).normalize();
      var flat = new THREE.Vector3(kd.x, kd.y, 0).normalize();
      var sd = new THREE.Vector3(kd.x, kd.y, kd.z * (+D.atelier.sunLow || 0.62)).normalize();
      var aim = new THREE.Vector3(c2.x, c2.y, bb2.min.z + z2.z * 0.3).addScaledVector(flat, r2 * (+D.atelier.sunOut || 0.3));
      var far = r2 * 5, pw = Math.min(2800, Math.max(1300, r2 * (+D.atelier.sunW || 0.8))), ph = pw * 1.4, g = far * 0.25;
      SUN.l.position.copy(aim).addScaledVector(sd, far);
      SUN.l.target.position.copy(aim);
      SUN.l.angle = Math.atan(ph * 0.82 / far);
      SUN.l.shadow.camera.near = g * 0.5;
      SUN.l.shadow.camera.far = far * 2;
      SUN.l.shadow.camera.updateProjectionMatrix();
      SUN.g.position.copy(SUN.l.position).addScaledVector(sd, -g);
      SUN.g.lookAt(SUN.l.position);
      SUN.g.scale.set(pw * g / far, ph * g / far, 1);
      SUN.g.updateMatrixWorld(true);
      SUN.l.target.updateMatrixWorld(true);
    }
    if (REAL && D.atelier.mirror !== 0) {
      var mrt = new THREE.WebGLRenderTarget(8, 8, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat });
      mrt.texture.encoding = THREE.sRGBEncoding;
      MIR = { rt: mrt, cam: new THREE.PerspectiveCamera(), tm: new THREE.Matrix4(), px: new THREE.Vector2(1, 1), w: 0, h: 0,
              k: { value: +D.atelier.mirror || 0.24 } };
      floor.material.onBeforeCompile = function (sh) {
        sh.uniforms.uMir = { value: mrt.texture };
        sh.uniforms.uMirM = { value: MIR.tm };
        sh.uniforms.uMirK = MIR.k;
        sh.uniforms.uMirPx = { value: MIR.px };
        sh.vertexShader = "uniform mat4 uMirM;\nvarying vec4 vMir;\n" + sh.vertexShader.replace("#include <project_vertex>",
          "#include <project_vertex>\n  vMir = uMirM * modelMatrix * vec4( transformed, 1.0 );");
        sh.fragmentShader = "uniform sampler2D uMir;\nuniform float uMirK;\nuniform vec2 uMirPx;\nvarying vec4 vMir;\n" +
          sh.fragmentShader.replace("#include <dithering_fragment>", [
            "#include <dithering_fragment>",
            "  vec2 muv = vMir.xy / vMir.w;",
            "  vec3 mc = texture2D( uMir, muv ).rgb * 0.28 + ( texture2D( uMir, muv + uMirPx * vec2( 2.2, 0.6 ) ).rgb + texture2D( uMir, muv - uMirPx * vec2( 2.2, 0.6 ) ).rgb",
            "    + texture2D( uMir, muv + uMirPx * vec2( -0.6, 2.2 ) ).rgb + texture2D( uMir, muv - uMirPx * vec2( -0.6, 2.2 ) ).rgb ) * 0.18;",
            "  float mfr = pow( 1.0 - abs( dot( normalize( vViewPosition ), normal ) ), 2.2 );",
            "  gl_FragColor.rgb = mix( gl_FragColor.rgb, mc, uMirK * ( 0.3 + 0.7 * mfr ) );"
          ].join("\n"));
      };
      floor.material.customProgramCacheKey = function () { return "kkmir"; };
    }
    var MSZ = new THREE.Vector2();
    function mirrorPass() {
      R.getDrawingBufferSize(MSZ);
      var mw = Math.max(64, Math.round(MSZ.x * 0.42)), mh = Math.max(64, Math.round(MSZ.y * 0.42)), mc = MIR.cam;
      if (mw !== MIR.w || mh !== MIR.h) { MIR.rt.setSize(mw, mh); MIR.w = mw; MIR.h = mh; MIR.px.set(1 / mw, 1 / mh); }
      mc.position.set(cam.position.x, cam.position.y, -cam.position.z);
      mc.up.set(0, 0, -1);
      mc.lookAt(cur.t.x, cur.t.y, -cur.t.z);
      mc.fov = cam.fov; mc.aspect = cam.aspect; mc.near = cam.near; mc.far = cam.far;
      mc.updateProjectionMatrix();
      mc.updateMatrixWorld(true);
      mc.layers.enableAll();
      MIR.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
      var hid = [floor];
      S.children.forEach(function (o) { if (o !== floor && o.isMesh && o.geometry && o.geometry.type === "PlaneGeometry" && Math.abs(o.position.z) < 2) { hid.push(o); } });
      hid.forEach(function (o) { o.userData.v0 = o.visible; o.visible = false; });
      R.setRenderTarget(MIR.rt);
      R.clear();
      R.render(S, mc);
      R.setRenderTarget(null);
      hid.forEach(function (o) { o.visible = o.userData.v0; });
    }
    var MOOD = { k: 0, to: 0, day: null, bg: new THREE.Color(), moon: new THREE.Color(0xb4c2e4),
                 dark: new THREE.Color(0x211e1b), warm: null };
    function moodPaint() {
      if (!STY) { return; }
      if (RM) { RM.eve(MOOD.k); STY.night(MOOD.k); return; }
      if (!MOOD.day) {
        MOOD.day = { amb: AMB ? AMB.intensity : 0, hemi: L.hemi.intensity, key: L.key.intensity, fill: L.fill.intensity,
                     keyC: L.key.color.clone(), floor: floor.material.color.clone() };
        MOOD.warm = new THREE.AmbientLight(0xffb36b, 0);
        S.add(MOOD.warm);
      }
      var k = MOOD.k, d = MOOD.day;
      if (AMB) { AMB.intensity = d.amb * (1 - 0.7 * k); }
      L.hemi.intensity = d.hemi * (1 - 0.7 * k);
      L.key.intensity = d.key * (1 - 0.84 * k);
      L.fill.intensity = d.fill * (1 - 0.55 * k);
      L.key.color.copy(d.keyC).lerp(MOOD.moon, k);
      MOOD.warm.intensity = 0.2 * k;
      floor.material.color.copy(d.floor).multiplyScalar(1 - 0.5 * k);
      MOOD.bg.copy(bg).lerp(MOOD.dark, k);
      R.setClearColor(MOOD.bg, 1);
      S.fog.color.copy(untone(MOOD.bg));
      vign.style.opacity = String(1 + 1.6 * k);
      if (SUNM) { SUNM.opacity = SUN0 * (1 - k); }
      if (SUN && !SUN.off) { SUN.l.intensity = SUN.k0 * (1 - k); }
      if (MIR && !MIR.off) { MIR.k.value = (+D.atelier.mirror || 0.24) * (1 + 0.5 * k); }
      STY.night(k);
    }
    function moodStep(dt) {
      if (!STY || MOOD.k === MOOD.to) { return false; }
      if (Math.abs(MOOD.to - MOOD.k) < 0.004) { MOOD.k = MOOD.to; } else { MOOD.k += (MOOD.to - MOOD.k) * (1 - Math.exp(-dt / 380)); }
      moodPaint();
      return true;
    }
    function seatLights(i) {
      var st = viewState(-1), r = st.r, ce = Math.cos(st.el);
      var pos = new THREE.Vector3(st.t.x + r * ce * Math.cos(st.az), st.t.y + r * ce * Math.sin(st.az), st.t.z + r * Math.sin(st.el));
      var list = lineOf(i), pts = [];
      if (list) { list.forEach(function (j) { if (ents[j]) { pts.push.apply(pts, ents[j].pts); } }); }
      if (RM) { return; }
      placeLights(L, pts.length ? pts : allPts, pos, st.t, false);
      seatSun();
    }
    function paint(e) {
      var d = RM ? 0 : e.dim.value, h = 1 - (e.gone || 0), g = (1 - 0.83 * d) * h, k = (1 - 0.7 * d) * h;
      [[e.bmats, e.bf], [e.fmats, e.ff]].forEach(function (pair) {
        var a = pair[1] * g;
        pair[0].forEach(function (m) {
          m.opacity = m.userData.op0 * a;
          m.transparent = a < 0.999 || m.userData.tr0;
        });
      });
      e.blines.forEach(function (m) { m.opacity = m.userData.op0 * e.bf * k; });
      e.flines.forEach(function (m) { m.opacity = m.userData.op0 * e.ff * k; });
      if (e.contact) { e.contact.opacity = LP.contact * e.bf * (1 - 0.9 * d) * h; }
      if (e.sty) { var son = d < 0.3 && e.bf > 0.98 && h > 0.5; e.sty.forEach(function (o) { o.visible = son; }); }
      if (e.grp) { e.grp.visible = h > 0.004; }
    }
    function fade(e, front, a) {
      if ((front ? e.ff : e.bf) === a) { return; }
      if (front) { e.ff = a; } else { e.bf = a; }
      paint(e);
    }
    var Q = new THREE.Quaternion(), AX = new THREE.Vector3();
    function applyMover(mv) {
      var m = mv.def, piv = mv.piv;
      if (RM && mv.e) { var most = 0; mv.e.movers.forEach(function (x) { most = Math.max(most, x.p); }); mv.e.openU.value = Math.min(1, most * 1.6); }
      piv.position.set(m.pivot[0], m.pivot[1], m.pivot[2]);
      if (m.pair) {
        var p1 = clamp(mv.p * 2, 0, 1), p2 = clamp(mv.p * 2 - 1, 0, 1);
        piv.position.x += m.pair.shift[0] * p2;
        piv.position.y += m.pair.shift[1] * p2;
        Q.setFromAxisAngle(AX.set(0, 0, 1), m.pair.swing * Math.PI / 180 * p2);
        piv.quaternion.copy(Q);
        if (mv.sub) {
          var sd = mv.sub.def;
          mv.sub.piv.position.set(sd.pivot[0], sd.pivot[1], sd.pivot[2]);
          Q.setFromAxisAngle(AX.set(0, 0, 1), m.pair.fold * Math.PI / 180 * p1);
          mv.sub.piv.quaternion.copy(Q);
        }
      } else if (m.rot) {
        Q.setFromAxisAngle(AX.set(m.axis[0], m.axis[1], m.axis[2]), m.sign * m.ang * Math.PI / 180 * mv.p);
        piv.quaternion.copy(Q);
      } else if (mv.p) {
        piv.position.x += m.dir[0] * m.dist * mv.p;
        piv.position.y += m.dir[1] * m.dist * mv.p;
        piv.position.z += m.dir[2] * m.dist * mv.p;
      }
      if (mv.off) {
        piv.position.x += m.n[0] * mv.off;
        piv.position.y += m.n[1] * mv.off;
        piv.position.z += m.n[2] * mv.off;
      }
    }
    var intro = null, total = +D.total || 0;
    function weights(order) {
      var line = {}, count = {}, w = {}, sum = 0;
      (D.lines || []).forEach(function (l, li) { (l || []).forEach(function (j) { if (line[j] === undefined) { line[j] = li; } }); });
      order.forEach(function (j) { if (line[j] !== undefined) { count[line[j]] = (count[line[j]] || 0) + 1; } });
      order.forEach(function (j) {
        var li = line[j];
        w[j] = li !== undefined ? (+(D.amounts || [])[li] || 0) / count[li] : 0;
        sum += w[j];
      });
      order.forEach(function (j) { w[j] = sum > 0 ? w[j] / sum * total : total / order.length; });
      return w;
    }
    var tour = null;
    function stepTour(dt, raw) {
      var q = tour;
      if (touched || focus >= 0 || !onScreen) { endTour(!touched); return false; }
      if (q.calm < 2 && (q.wait += raw) < 2500) { q.calm = raw < 60 ? q.calm + 1 : 0; return true; }
      if (moving.length) { q.t = 0; return true; }
      q.t += dt;
      if (q.k === 0 && q.t > 1100) { q.k = 1; q.t = 0; setOpen(true); } else if (q.k === 1 && q.t > 1700) { q.k = 2; q.t = 0; setOpen(false); } else if (q.k === 2) { tour = null; return false; }
      return true;
    }
    function endTour(shut) {
      if (!tour) { return; }
      tour = null;
      if (shut && opened) { setOpen(false); }
    }
    function startIntro() {
      if (RM) {
        endIntro();
        if (!reduced && all.some(function (j) { return ents[j].movers.length; })) { tour = { k: 0, t: 0, calm: 0, wait: 0 }; kick(); }
        return;
      }
      var order = (D.order || all).filter(function (j) { return ents[j]; });
      all.forEach(function (j) { if (order.indexOf(j) < 0) { order.push(j); } });
      if (reduced || !order.length) { endIntro(); return; }
      if (STY) { STY.lights(false, true); }
      var N = order.length, st = clamp(2600 / N, 40, 170), dur = 760, st2 = clamp(1500 / N, 25, 110), dur2 = 620;
      var cEnd = (N - 1) * st + dur, w = weights(order);
      var plan = order.map(function (j, k) {
        var e = ents[j];
        e.anim.visible = false;
        fade(e, false, 0);
        fade(e, true, 0);
        e.movers.forEach(function (mv) { mv.inner.visible = false; mv.p = 0; mv.anim = null; });
        return { e: e, t0: k * st, t1: cEnd - 180 + k * st2, w: w[e.i], landed: 0 };
      });
      intro = { plan: plan, t: 0, calm: 0, end: plan[N - 1].t1 + dur2, dur: dur, dur2: dur2, target: 0, shown: 0 };
      var to = viewState(focus), from = copyState({}, to);
      from.az -= 0.32; from.el = clamp(from.el + 0.16, 0.05, 1.3); from.r *= 1.3;
      copyState(cur, from);
      base = to;
      glideTo(to, intro.end + 400, easeIO);
      if (opt.onTick) { opt.onTick(0, false); }
      kick();
    }
    function stepIntro(dt, raw) {
      var it = intro;
      if (it.calm < 2) { it.calm = raw < 40 ? it.calm + 1 : 0; return true; }
      it.t += dt;
      var t = it.t;
      it.plan.forEach(function (pl) {
        var e = pl.e, u = clamp((t - pl.t0) / it.dur, 0, 1);
        e.anim.visible = t >= pl.t0;
        e.anim.position.z = LIVE.rise * (1 - easeOut(u));
        fade(e, false, clamp(u / 0.5, 0, 1));
        if (u >= 1 && !(pl.landed & 1)) { pl.landed |= 1; it.target += pl.w * (e.movers.length ? 0.75 : 1); }
        if (e.movers.length) {
          var v = clamp((t - pl.t1) / it.dur2, 0, 1);
          e.movers.forEach(function (mv) {
            mv.inner.visible = t >= pl.t1;
            mv.off = LIVE.come * (1 - easeOut(v));
            applyMover(mv);
          });
          fade(e, true, clamp(v / 0.55, 0, 1));
          if (v >= 1 && !(pl.landed & 2)) { pl.landed |= 2; it.target += pl.w * 0.25; }
        }
      });
      it.shown += (it.target - it.shown) * (1 - Math.exp(-dt / 110));
      if (opt.onTick) { opt.onTick(Math.min(it.shown, total), false); }
      shadowsDirty = true;
      if (t >= it.end) { endIntro(); }
      return true;
    }
    function endIntro() {
      all.forEach(function (j) {
        var e = ents[j];
        e.anim.visible = true;
        e.anim.position.z = 0;
        fade(e, false, 1);
        fade(e, true, 1);
        e.movers.forEach(function (mv) { mv.inner.visible = true; mv.off = 0; applyMover(mv); });
      });
      if (STY) { STY.lights(true, reduced); }
      var was = !!intro;
      intro = null;
      shadowsDirty = true;
      if (REAL && !ROOMENV) { setTimeout(function () { if (!dead) { captureRoom(); kick(); } }, 60); }
      if (opt.onTick) { opt.onTick(total, true); }
      if (was && glide) { glide.ms = Math.min(glide.ms, glide.t + 500); }
      if (opt.onIntro) { opt.onIntro(); }
      kick();
    }
    var opened = false, moving = [];
    function entOf(hit) {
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
      var e = ents[j], sk = null, t = 0;
      if (!e || !e.movers.length) { return; }
      var l = e.movers.filter(function (mv) { var k = mv.def.kind; if (k === "sl" || k === "sr") { sk = sk || k; return k === sk; } return true; });
      var to = l.some(function (mv) { return (mv.anim ? mv.anim.to : mv.p) > 0.5; }) ? 0 : 1, inn = l.filter(function (mv) { return mv.def.inside; }), out = l.filter(function (mv) { return !mv.def.inside; });
      (to ? [out, inn] : [inn, out]).forEach(function (q) {
        q.forEach(function (mv) {
          mv.anim = { from: mv.p, to: to, delay: t, dur: mv.def.pair ? 1800 : (mv.def.rot ? 1050 : 820), t: 0 };
          if (reduced) { mv.p = to; mv.anim = null; applyMover(mv); } else if (moving.indexOf(mv) < 0) { moving.push(mv); }
        });
        if (q.length) { t += to ? 700 : 520; }
      });
      opened = all.some(function (i) { return ents[i].movers.some(function (mv) { return (mv.anim ? mv.anim.to : mv.p) > 0.5; }); });
      shadowsDirty = true; kick();
      if (opt.onOpen) { opt.onOpen(opened); }
    }
    function setOpen(want) {
      want = !!want;
      if (want === opened) { return opened; }
      opened = want;
      if (intro) { endIntro(); }
      cam.updateMatrixWorld(true);
      var right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
      var one = [], two = [];
      all.forEach(function (j) {
        var e = ents[j], sk = null;
        e.movers.forEach(function (mv) {
          var k = mv.def.kind;
          if (k === "sl" || k === "sr") { sk = sk || k; if (k !== sk) { return; } }   // one leaf of a pair slides
          mv.wx = mv.wc.dot(right);
          (mv.def.inside ? two : one).push(mv);
        });
      });
      var by = function (a, b) { return a.wx - b.wx; };
      one.sort(by);
      two.sort(by);
      var seq = want ? [one, two] : [two, one], t = 0;
      seq.forEach(function (list, si) {
        var st = clamp(900 / Math.max(list.length, 1), 12, 45);
        list.forEach(function (mv, k) {
          mv.anim = { from: mv.p, to: want ? 1 : 0, delay: t + k * st, dur: mv.def.pair ? 1800 : (mv.def.rot ? 1050 : 820), t: 0 };
          if (reduced) { mv.p = mv.anim.to; mv.anim = null; applyMover(mv); } else if (moving.indexOf(mv) < 0) { moving.push(mv); }
        });
        if (list.length && si === 0) { t += (list.length - 1) * st + (want ? 700 : 520); }
      });
      zoomTo = want ? 1.1 : 1;
      if (reduced) { zoomF = zoomTo; }
      shadowsDirty = true;
      kick();
      if (opt.onOpen) { opt.onOpen(opened); }
      return opened;
    }
    function stepMovers(dt) {
      moving = moving.filter(function (mv) {
        var a = mv.anim;
        if (!a) { return false; }
        a.t += dt;
        var u = clamp((a.t - a.delay) / a.dur, 0, 1);
        mv.p = a.from + (a.to - a.from) * (mv.def.rot ? easeIO(u) : easeIO(u));
        applyMover(mv);
        if (u >= 1) { mv.anim = null; return false; }
        return true;
      });
      if (moving.length) { shadowsDirty = true; }
      return moving.length > 0;
    }
    function setView(i, instant) {
      focus = lineOf(i) ? i : -1;
      if (intro && focus >= 0) { endIntro(); }
      seatLights(focus);
      var on = {};
      (lineOf(focus) || all).forEach(function (j) { on[j] = 1; });
      var here = null;
      if (ROOMS && focus >= 0) { here = {}; lineOf(focus).forEach(function (j) { here[ROOMS[j]] = 1; }); }
      if (RM) {
        here = {};
        if (focus >= 0) { lineOf(focus).forEach(function (j) { here[RP.of[j]] = 1; }); } else { here[HOME] = 1; }
        RM.show(here);
        Object.keys(here).forEach(function (k) { RM.reflect(+k); });
      }
      all.forEach(function (j) {
        var e = ents[j];
        e.dimTo = RM || focus < 0 || on[j] ? 0 : LIVE.dimTo;
        e.goneTo = here && (RM ? !here[RP.of[j]] : !on[j] && !here[ROOMS[j]]) ? 1 : 0;
        e.meshes.forEach(function (m) { m[0].castShadow = m[1] && !e.dimTo; });
        if (instant || reduced) { e.dim.value = e.dimTo; e.gone = e.goneTo; paint(e); }
      });
      XO.forEach(function (x) { if (RM) { x[1].visible = !!here[x[2] || 0]; return; } x[1].visible = !(here && x[0] !== undefined && x[0] !== null && !here[x[0]]); });
      if (FOV && ROOMS) {
        var fq = FOV.d, fw = fq.w * fq.c, fh = fq.h * fq.c, f0 = [fq.x0, fq.y0, fq.x0 + fw, fq.y0 + fh];
        if (here) {
          var fb = [Infinity, Infinity, -Infinity, -Infinity];
          all.forEach(function (j) {
            if (!here[ROOMS[j]]) { return; }
            ents[j].pts.forEach(function (p) {
              fb[0] = Math.min(fb[0], p.x); fb[1] = Math.min(fb[1], p.y); fb[2] = Math.max(fb[2], p.x); fb[3] = Math.max(fb[3], p.y);
            });
          });
          f0 = [Math.max(f0[0], fb[0] - 700), Math.max(f0[1], fb[1] - 700), Math.min(f0[2], fb[2] + 700), Math.min(f0[3], fb[3] + 700)];
        }
        FOV.m.scale.set((f0[2] - f0[0]) / fw, (f0[3] - f0[1]) / fh, 1);
        FOV.m.position.set((f0[0] + f0[2]) / 2, (f0[1] + f0[3]) / 2, 0.2);
        FOV.t.repeat.set((f0[2] - f0[0]) / fw, (f0[3] - f0[1]) / fh);
        FOV.t.offset.set((f0[0] - fq.x0) / fw, (f0[1] - fq.y0) / fh);
      }
      shadowsDirty = true;
      base = viewState(focus);
      touched = false; leave = null; held = false;
      if (opt.onBack) { opt.onBack(); }
      zoomF = zoomTo;
      if (WALK && WALK.on) { touched = true; glide = null; copyState(cur, base); WALK.part(lineOf(focus)); kick(); return; }
      if (intro) { glideTo(base, Math.max(intro.end - intro.t, 300)); }
      else { glideTo(base, instant ? 0 : 1250); }
    }
    function stepDims(dt) {
      var busy = false, k = 1 - Math.exp(-dt / 170);
      all.forEach(function (j) {
        var e = ents[j], d = e.dimTo - e.dim.value, q = (e.goneTo || 0) - (e.gone || 0);
        if (Math.abs(d) < 0.002 && Math.abs(q) < 0.002) {
          if (d || q) { e.dim.value = e.dimTo; e.gone = e.goneTo || 0; paint(e); }
          return;
        }
        e.dim.value += d * k;
        e.gone = (e.gone || 0) + q * k;
        paint(e);
        busy = true;
      });
      return busy;
    }
    var raf = 0, onScreen = true, lastT = 0, chain = false, ft = [], wt = [], shadowsDirty = true, dead = false;
    var sway = { on: false, t0: 0 };
    function kick() { if (RM) { RM.fresh(); } more(); }
    function more() { if (G) { if (!dead) { G.kick(); } return; } if (!raf && onScreen && !dead) { raf = window.requestAnimationFrame(frame); } }
    function step(now) {
      var raw = lastT ? now - lastT : 16, dt = Math.min(raw, 48), busy = false;
      if (intro) { busy = stepIntro(dt, raw) || busy; }
      if (tour) { busy = stepTour(dt, raw) || busy; }
      if (holding()) { busy = true; }
      if (WALK && WALK.on && WALK.step(dt)) { busy = true; }
      if (spin) {
        cur.az += spin.az * dt; cur.el += spin.el * dt; limits();
        var ks = Math.exp(-dt / 170); spin.az *= ks; spin.el *= ks;
        if (Math.abs(spin.az) + Math.abs(spin.el) < 0.00002) { spin = null; }
        busy = true;
      }
      if (leave && leave.k < 1 && base && base.out) { RM.walkOut(cur, base, leave, dt); limits(); busy = true; }
      if (moving.length) { busy = stepMovers(dt) || busy; }
      if (glide && !(intro && intro.calm < 2)) {
        glide.t += dt;
        var u = clamp(glide.t / glide.ms, 0, 1), e = glide.ease(u), a = glide.a, b = glide.b;
        cur.t.lerpVectors(a.t, b.t, e);
        cur.r = Math.exp(Math.log(a.r) + (Math.log(b.r) - Math.log(a.r)) * e);
        cur.az = a.az + angDiff(b.az - a.az) * e;
        cur.el = a.el + (b.el - a.el) * e;
        if (u >= 1) { glide = null; sway.t0 = now; }
        busy = true;
      } else if (sway.on && !touched && !intro && base) {
        if (!sway.t0) { sway.t0 = now; }
        var s = (now - sway.t0) / 1000;
        cur.az = base.az + 0.12 * Math.sin(s * 2 * Math.PI / 16) * Math.min(1, s / 3);
        busy = true;
      }
      if (Math.abs(zoomTo - zoomF) > 0.0005) { zoomF += (zoomTo - zoomF) * (1 - Math.exp(-dt / 260)); busy = true; } else { zoomF = zoomTo; }
      busy = stepDims(dt) || busy;
      if (STY && STY.step(dt)) { busy = true; }
      if (moodStep(dt)) { busy = true; }
      return busy;
    }
    var odd = false;
    function draw(moving) {
      place();
      if (RM) { if (RM.render(cam, !aoBusy)) { more(); } return; }
      odd = !odd;
      if (shadowsDirty && (!moving || odd)) { R.shadowMap.needsUpdate = true; shadowsDirty = false; }
      if (MIR && !MIR.off) { mirrorPass(); }
      R.render(S, cam);
      if (AO) { drawAO(); }
    }
    var AO = null, aoMix = 0, aoMove = true;
    function aoInit() {
      if (!LP.ao) { return null; }
      var gl2 = R.capabilities.isWebGL2;
      if (!gl2 && !R.extensions.get("WEBGL_depth_texture")) { return null; }
      var mk = function (lin) {
        return new THREE.WebGLRenderTarget(4, 4, { minFilter: lin ? THREE.LinearFilter : THREE.NearestFilter,
          magFilter: lin ? THREE.LinearFilter : THREE.NearestFilter, depthBuffer: false, stencilBuffer: false });
      };
      var depth = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
        depthBuffer: true, stencilBuffer: false });
      depth.depthTexture = new THREE.DepthTexture(4, 4);
      depth.depthTexture.type = THREE.UnsignedIntType;
      var quadVS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
      var posAt = "vec3 posAt(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }";
      var aoM = new THREE.ShaderMaterial({
        uniforms: { tDepth: { value: depth.depthTexture }, uInvProj: { value: new THREE.Matrix4() }, uP11: { value: 1 },
                    uRes: { value: new THREE.Vector2(4, 4) }, uR: { value: LP.aoR }, uK: { value: LP.ao },
                    uFar: { value: 1e9 } },
        vertexShader: quadVS,
        fragmentShader: [
          "uniform sampler2D tDepth; uniform mat4 uInvProj; uniform float uP11; uniform vec2 uRes; uniform float uR; uniform float uK; uniform float uFar;",
          "varying vec2 vUv;", posAt,
          "void main(){",
          "  float d = texture2D(tDepth, vUv).x;",
          "  if (d >= 0.9999) { gl_FragColor = vec4(1.0); return; }",
          "  vec2 px = 1.0 / uRes; vec3 P = posAt(vUv);",
          "  vec3 a = posAt(vUv + vec2(px.x, 0.0)), b = posAt(vUv - vec2(px.x, 0.0));",
          "  vec3 c = posAt(vUv + vec2(0.0, px.y)), e = posAt(vUv - vec2(0.0, px.y));",
          "  vec3 dx = abs(a.z - P.z) < abs(P.z - b.z) ? a - P : P - b;",
          "  vec3 dy = abs(c.z - P.z) < abs(P.z - e.z) ? c - P : P - e;",
          "  vec3 N = normalize(cross(dx, dy)); if (N.z < 0.0) { N = -N; }",
          "  float rpx = min(uR * uP11 * 0.5 * uRes.y / max(-P.z, 1.0), 48.0);",
          "  if (rpx < 1.0) { gl_FragColor = vec4(1.0); return; }",
          "  float ang = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;",
          "  float occ = 0.0;",
          "  for (int i = 0; i < 12; i++) {",
          "    float f = (float(i) + 0.5) / 12.0; float t = ang + f * 18.85;",
          "    vec3 Q = posAt(vUv + vec2(cos(t), sin(t)) * f * rpx * px);",
          "    vec3 v = Q - P; float vv = dot(v, v); float vl = sqrt(vv) + 0.01;",
          "    float fall = clamp(1.0 - vv / (uR * uR), 0.0, 1.0);",
          "    occ += fall * max(dot(v, N) / vl - 0.22, 0.0);",
          "  }",
          "  float o = clamp(1.0 - uK * occ / 12.0 * 3.2, 0.0, 1.0);",
          "  o = mix(1.0, o, clamp((uFar + P.z) / (uFar * 0.25), 0.0, 1.0));",
          "  gl_FragColor = vec4(o, o, o, 1.0);",
          "}"].join("\n"),
        depthTest: false, depthWrite: false
      });
      var blurM = new THREE.ShaderMaterial({
        uniforms: { tAO: { value: null }, tDepth: { value: depth.depthTexture }, uRes: { value: new THREE.Vector2(4, 4) } },
        vertexShader: quadVS,
        fragmentShader: [
          "uniform sampler2D tAO; uniform sampler2D tDepth; uniform vec2 uRes; varying vec2 vUv;",
          "void main(){",
          "  vec2 px = 1.0 / uRes; float d0 = texture2D(tDepth, vUv).x; float s = 0.0; float w = 0.0;",
          "  for (int x = -2; x <= 2; x++) { for (int y = -2; y <= 2; y++) {",
          "    vec2 uv = vUv + vec2(float(x), float(y)) * px;",
          "    float k = 1.0 - clamp(abs(texture2D(tDepth, uv).x - d0) * 400.0, 0.0, 1.0);",
          "    s += texture2D(tAO, uv).r * k; w += k;",
          "  } }",
          "  float o = w > 0.0 ? s / w : 1.0; gl_FragColor = vec4(o, o, o, 1.0);",
          "}"].join("\n"),
        depthTest: false, depthWrite: false
      });
      var outM = new THREE.ShaderMaterial({
        uniforms: { tAO: { value: null }, uMix: { value: 0 } },
        vertexShader: quadVS,
        fragmentShader: "uniform sampler2D tAO; uniform float uMix; varying vec2 vUv; void main(){ float o = mix(1.0, texture2D(tAO, vUv).r, uMix); gl_FragColor = vec4(o, o, o, 1.0); }",
        depthTest: false, depthWrite: false, transparent: true,
        blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
        blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor
      });
      var quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), aoM);
      quad.frustumCulled = false;
      var qs = new THREE.Scene();
      qs.add(quad);
      var qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      var solid = new THREE.MeshBasicMaterial({ colorWrite: false });
      return { depth: depth, ao: mk(true), blur: mk(true), aoM: aoM, blurM: blurM, outM: outM, quad: quad, qs: qs, qc: qc,
               solid: solid, w: 0, h: 0 };
    }
    function aoSize() {
      if (!AO) { return; }
      var v = R.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(4, Math.round(v.x / 2)), h = Math.max(4, Math.round(v.y / 2));
      if (w === AO.w && h === AO.h) { return; }
      AO.w = w; AO.h = h;
      AO.depth.setSize(w, h); AO.ao.setSize(w, h); AO.blur.setSize(w, h);
      AO.aoM.uniforms.uRes.value.set(w, h);
      AO.blurM.uniforms.uRes.value.set(w, h);
    }
    function solidNow() {
      if (intro) { return false; }
      for (var q = 0; q < all.length; q++) {
        var e = ents[all[q]];
        if (e.goneTo && e.gone > 0.998) { continue; }      // a room that stepped out is no ghost
        if (e.dim.value > 0.002 || e.dimTo > 0 || e.bf < 0.999 || e.ff < 0.999) { return false; }
      }
      return true;
    }
    var aoBusy = false;
    function drawAO() {
      var want = LP.ao && solidNow() && (aoMove || !aoBusy) ? 1 : 0;
      aoMix += (want - aoMix) * 0.25;
      if (Math.abs(want - aoMix) < 0.02) { aoMix = want; }
      if (aoMix < 0.01) { return; }
      aoSize();
      var ac = R.autoClear;
      cam.layers.set(0);
      S.overrideMaterial = AO.solid;
      R.setRenderTarget(AO.depth);
      R.clear(true, true, false);
      R.render(S, cam);
      S.overrideMaterial = null;
      cam.layers.enableAll();
      AO.aoM.uniforms.uInvProj.value.copy(cam.projectionMatrixInverse);
      AO.aoM.uniforms.uP11.value = cam.projectionMatrix.elements[5];
      AO.aoM.uniforms.uFar.value = cur.r * zoomF * 1.3;
      AO.quad.material = AO.aoM;
      R.setRenderTarget(AO.ao);
      R.render(AO.qs, AO.qc);
      AO.blurM.uniforms.tAO.value = AO.ao.texture;
      AO.quad.material = AO.blurM;
      R.setRenderTarget(AO.blur);
      R.render(AO.qs, AO.qc);
      AO.outM.uniforms.tAO.value = AO.blur.texture;
      AO.outM.uniforms.uMix.value = aoMix;
      AO.quad.material = AO.outM;
      R.setRenderTarget(null);
      R.autoClear = false;
      R.render(AO.qs, AO.qc);
      R.autoClear = ac;
      if (aoMix > 0 && aoMix < 1) { kick(); }
    }
    var lite = false, realOk = 0, xs = [], xt = 0, slowT = 0;
    function goLite() {
      if (lite) { return; }
      lite = true;
      if (RM) { RM.mirror = false; }
      if (MIR) { MIR.off = true; MIR.k.value = 0; }
      if (SUN) { SUN.off = true; SUN.l.intensity = 0; SUN.l.castShadow = false; SUN.l.visible = false; }
      shadowsDirty = true;
      kick();
    }
    function judgeReal(dt) {
      if (lite || intro || realOk >= 3 || !(RM || (MIR && !MIR.off) || (SUN && !SUN.off))) { return; }
      xs.push(dt); xt += dt;
      if (xs.length < 40 && !(xs.length >= 12 && xt > 1200)) { return; }
      var mx = xs.slice().sort(function (x, y) { return x - y; })[xs.length >> 1];
      xs = []; xt = 0;
      if (mx > 22.5) { goLite(); } else { realOk++; }
    }
    function adapt(dt) {
      if (settled) { return; }
      slow.push(dt); slowT += dt;
      if (slow.length < 40 && !(slow.length >= 12 && slowT > 1200)) { return; }
      var med = slow.slice().sort(function (x, y) { return x - y; })[slow.length >> 1];
      slow = []; slowT = 0;
      if (med > 22.5) {
        dpr = Math.max(1.25, dpr * 0.75);
        R.setPixelRatio(dpr);                                // three resizes the drawing buffer
      }
      settled = med <= 22.5 || dpr <= 1.25;
      if (settled && med > 22.5 && AO) { aoMove = false; }
    }
    function frame(now) {
      raf = 0;
      if (dead) { return; }
      if (chain && lastT) {
        var dt = now - lastT;
        if (dt > 0 && dt < 1000) { ft.push(dt); if (ft.length > 4000) { ft.shift(); } judgeReal(dt); if (dt < 200) { adapt(dt); } }
        if (dt > 50 && longs.length < 40) { longs.push([Math.round(now), Math.round(dt), intro ? "intro" : (moving.length ? "open" : (glide ? "glide" : "other"))]); }
      }
      var w0 = performance.now(), busy = step(now);
      lastT = now;
      aoBusy = busy;
      draw(busy && (!!intro || moving.length > 0));
      if (shadowsDirty && !busy) { busy = true; }
      wt.push(performance.now() - w0);
      if (wt.length > 4000) { wt.shift(); }
      chain = busy;
      if (busy) { kick(); } else { lastT = 0; }
      photoTick(busy);
    }
    function photoTick(busy) {
      if (!photo) { return; }
      var want = !(WALK && WALK.on) && !busy && photoReady && useRest() && focus < 0 && !intro && !glide && !touched && !opened &&
                 !moving.length && Math.abs(zoomF - 1) < 0.002 && solidNow();
      if (want === photoOn) { return; }
      photoOn = want;
      photo.style.transition = want ? "opacity 500ms ease" : "opacity 160ms ease";
      photo.style.opacity = want ? "1" : "0";
    }
    var leave = null, held = false;
    var ptrs = {}, pinch = null, tail = null, spin = null, pace = null, handAt = -1e9, lastTap = 0, lastXY = null, NEAREST = 300;
    function npt() { return Object.keys(ptrs).length; }
    function holding() { return performance.now() - handAt < (npt() ? 420 : 170); }
    function two() {
      var k = Object.keys(ptrs), a = ptrs[k[0]], b = ptrs[k[1]];
      return { d: Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    function took() {
      if (!touched) { touched = true; if (opt.onUser) { opt.onUser(); } }
      glide = null;
      spin = null;
      sway.on = false;
    }
    var ray = null;
    function castAt(x, y) {
      var rc = canvas.getBoundingClientRect(), list = [];
      S.traverseVisible(function (o) { if (o.isMesh && o.geometry && o.geometry.attributes.position && o.layers.test(cam.layers)) { list.push(o); } });
      ray = ray || new THREE.Raycaster();
      ray.layers.enableAll();
      ray.setFromCamera(new THREE.Vector2((x - rc.left) / rc.width * 2 - 1, -((y - rc.top) / rc.height) * 2 + 1), cam);
      return ray.intersectObjects(list, false)[0] || null;
    }
    function grip(x, y) {
      held = true;
      cur.r *= zoomF; zoomF = zoomTo = 1;
      place(); cam.updateMatrixWorld(true);
      var rc = canvas.getBoundingClientRect(), mx = rc.left + rc.width / 2, my = rc.top + rc.height / 2, hit = null;
      try { hit = castAt(x, y) || castAt(mx, my); } catch (e) { hit = null; }
      if (hit) {
        var d = cam.getWorldDirection(new THREE.Vector3()), z = hit.point.clone().sub(cam.position).dot(d);
        if (z > 60 && z < cur.r * 6) { cur.t.copy(cam.position).addScaledVector(d, z); cur.r = z; }
      }
      return { x: mx, y: my };
    }
    var roomBox = null, MARK = null;
    function shift(x, y, z) {
      if (!roomBox && allPts && allPts.length) { roomBox = new THREE.Box3().setFromPoints(allPts).expandByScalar(800); }
      [["x", x], ["y", y], ["z", z]].forEach(function (q) {
        var was = cur.t[q[0]], to = was + q[1];
        cur.t[q[0]] = roomBox && ((to < roomBox.min[q[0]] && to < was) || (to > roomBox.max[q[0]] && to > was)) ? was : to;
      });
    }
    function zoom(k, mid, a, b) {
      var r0 = cur.r, tan = Math.tan(cam.fov * Math.PI / 360) * 2 / Math.max(H, 1), most = base ? Math.max(base.r * 2.6, base.out ? base.out.r * 1.6 : 0) : r0 * 4;
      cur.r = clamp(r0 * k, Math.min(NEAREST, r0), Math.max(most, r0));
      var e = cam.matrixWorld.elements, u0 = r0 * tan, u1 = cur.r * tan, sx = (a.x - mid.x) * u0 - (b.x - mid.x) * u1, sy = (b.y - mid.y) * u1 - (a.y - mid.y) * u0;
      shift(e[0] * sx + e[4] * sy, e[1] * sx + e[5] * sy, e[2] * sx + e[6] * sy);
    }
    function limits() {
      cur.el = clamp(cur.el, 0.04, 1.53);
      if (base) { cur.az = base.az + angDiff(cur.az - base.az); }
      if (RM && base && base.out && !leave && !held && (Math.abs(cur.az - base.az) > 0.2 || Math.abs(cur.el - base.el) > 0.2)) {
        leave = { k: 0 };
        if (reduced) { RM.walkOut(cur, base, leave, 1e6); }
      }
    }
    function slide(dx, dy) {
      held = true;
      var k = 2 * cur.r * zoomF * Math.tan(cam.fov * Math.PI / 360) / Math.max(H, 1), e = cam.matrixWorld.elements;
      shift(-(e[0] * dx - e[4] * dy) * k, -(e[1] * dx - e[5] * dy) * k, -(e[2] * dx - e[6] * dy) * k);
    }
    canvas.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
    ["touchstart", "touchmove"].forEach(function (n) { canvas.addEventListener(n, function (ev) { if (ev.touches.length > 1 && ev.cancelable) { ev.preventDefault(); } }, { passive: false }); });
    canvas.addEventListener("pointerdown", function (ev) {
      if (photoOn) { photoTick(true); }
      ptrs[ev.pointerId] = { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, t0: ev.timeStamp, moved: false };
      spin = null; pace = null; tail = null; pinch = null;
      if (WALK && WALK.on) { WALK.hold(); if (npt() === 2) { pinch = two(); } return; }
      if (npt() === 2) { took(); endTour(false); if (intro) { endIntro(); } pinch = two(); pinch.mid = grip(pinch.x, pinch.y); }
    });
    canvas.addEventListener("pointermove", function (ev) {
      var p = ptrs[ev.pointerId];
      if (!p) { return; }
      var dx = ev.clientX - p.x, dy = ev.clientY - p.y;
      p.x = ev.clientX;
      p.y = ev.clientY;
      if (!p.moved && npt() < 2 && Math.abs(p.x - p.x0) + Math.abs(p.y - p.y0) < 6) { return; }
      if (!p.moved) {
        p.moved = true;
        try { canvas.setPointerCapture(ev.pointerId); } catch (x) { /* not ours to hold */ }
      }
      if (WALK && WALK.on) {                                 // inside: a finger turns the head, two come nearer
        if (npt() === 2 && pinch) { var w2 = two(); WALK.turn(w2.x - pinch.x, w2.y - pinch.y); if (pinch.d > 10 && w2.d > 10) { WALK.zoom(w2.d / pinch.d); } pinch = w2; pace = null; }
        else if (npt() === 1 && !(tail && Math.abs(ev.clientX - tail.x) + Math.abs(ev.clientY - tail.y) < 20)) {
          tail = null; WALK.turn(dx, dy);
          var tw = performance.now(), qw = pace ? Math.max(tw - pace.t, 1) : 16;
          pace = { t: tw, az: (pace ? pace.az * 0.5 : 0) + 0.5 * dx / qw, el: (pace ? pace.el * 0.5 : 0) + 0.5 * dy / qw };
        }
        handAt = performance.now(); WALK.hush(); kick();
        return;
      }
      if (npt() === 2 && pinch) {
        took();
        var n = two();
        zoom(n.d > 10 && pinch.d > 10 ? pinch.d / n.d : 1, pinch.mid, pinch, n);
        n.mid = pinch.mid;
        pinch = n;
      } else if (npt() === 1 && ((ev.buttons & 2) || ev.shiftKey)) {
        took();
        slide(dx, dy);
      } else if (npt() === 1) {
        if (tail) { if (Math.abs(ev.clientX - tail.x) + Math.abs(ev.clientY - tail.y) < 20) { return; } tail = null; }
        took();
        cur.az -= dx * 0.0085;
        cur.el += dy * 0.006;
        var t = performance.now(), q = pace ? Math.max(t - pace.t, 1) : 16;
        pace = { t: t, az: (pace ? pace.az * 0.5 : 0) - 0.5 * dx * 0.0085 / q, el: (pace ? pace.el * 0.5 : 0) + 0.5 * dy * 0.006 / q };
      }
      handAt = performance.now();
      limits();
      kick();
    });
    function up(ev) {
      var p = ptrs[ev.pointerId];
      delete ptrs[ev.pointerId];
      if (pinch && npt() === 1) { var k1 = ptrs[Object.keys(ptrs)[0]]; tail = { x: k1.x, y: k1.y }; k1.moved = true; pace = null; }
      pinch = npt() === 2 ? two() : null;
      if (WALK && WALK.on) {
        if (!npt()) { tail = null; }
        if (p && !p.moved && !npt() && ev.type !== "pointercancel" && ev.timeStamp - p.t0 <= 450) { place(); cam.updateMatrixWorld(true); WALK.tap(castAt(p.x, p.y)); }
        else if (p && p.moved && !npt() && pace && performance.now() - pace.t < 60) { WALK.fling(clamp(pace.az, -2.4, 2.4), clamp(pace.el, -1.2, 1.2)); }
        pace = null; kick();
        return;
      }
      if (pinch) { pinch.mid = grip(pinch.x, pinch.y); }
      if (!npt()) { tail = null; }
      kick();
      if (!p || ev.type === "pointercancel") { pace = null; return; }
      if (p.moved) {
        if (!npt() && pace && !reduced && performance.now() - pace.t < 60) { spin = { az: clamp(pace.az, -0.003, 0.003), el: clamp(pace.el, -0.0015, 0.0015) }; }
        pace = null;
        return;
      }
      if (ev.timeStamp - p.t0 > 350) { return; }
      if (intro) { endIntro(); return; }                     // a tap skips the build
      var now = ev.timeStamp;
      if (now - lastTap < 330 && lastXY && Math.abs(lastXY[0] - p.x) + Math.abs(lastXY[1] - p.y) < 40) {
        lastTap = 0;
        back();                                              // double tap: the story's view again
        return;
      }
      lastTap = now;
      lastXY = [p.x, p.y];
      if (opt.leaf) { place(); cam.updateMatrixWorld(true); var hit = castAt(p.x, p.y); openLeaf(hit); if (opt.onTap) { opt.onTap(entOf(hit)); } }
    }
    function back() {
      if (WALK && WALK.on) { WALK.part(lineOf(focus)); return; }
      touched = false; spin = null; leave = null; held = false;
      zoomTo = opened ? 1.1 : 1;
      if (base) { glideTo(base, 900); }
      if (opt.onBack) { opt.onBack(); }
    }
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    var wheeled = null;
    canvas.addEventListener("wheel", function (ev) {
      if (!ev.ctrlKey && !(opt.wheel && opt.wheel())) { return; }     // a plain wheel scrolls the page (unless the 3D has the whole screen)
      ev.preventDefault();
      if (WALK && WALK.on) { WALK.zoom(Math.exp(-clamp(ev.deltaY, -60, 60) * 0.004)); handAt = performance.now(); kick(); return; }
      took();
      var at = { x: ev.clientX, y: ev.clientY }, t = performance.now();
      if (!wheeled || t - handAt > 300) { wheeled = grip(at.x, at.y); }
      zoom(Math.exp(clamp(ev.deltaY, -60, 60) * (ev.ctrlKey ? 0.01 : 0.004)), wheeled, at, at);
      handAt = t;
      limits();
      kick();
    }, { passive: false });
    canvas.addEventListener("webglcontextlost", function (ev) {
      ev.preventDefault();
      dead = true;
      if (opt.onLost) { opt.onLost(); }
    });
    function size() {
      var w = Math.round(canvas.clientWidth), h = Math.round(canvas.clientHeight);
      if (w < 8 || h < 8) { return false; }
      if (w === W && h === H) { return true; }
      W = w;
      H = h;
      R.setSize(w, h, false);
      cam.aspect = w / h;
      if (RM) { cam.fov = KR.fovAt(cam.aspect); }
      cam.updateProjectionMatrix();
      placeOverlays();
      var nb = viewState(focus);
      if (glide) { glide.b = nb; } else if (!touched && base) { copyState(cur, nb); }
      base = nb;
      if (WALK) { WALK.fit(); }
      kick();
      return true;
    }
    function placeOverlays() {
      [photo, vign].forEach(function (el) {
        if (!el || el.parentNode !== canvas.parentNode) { return; }
        el.style.left = canvas.offsetLeft + "px";
        el.style.top = canvas.offsetTop + "px";
        el.style.width = canvas.clientWidth + "px";
        el.style.height = canvas.clientHeight + "px";
      });
    }
    if (window.ResizeObserver) { new window.ResizeObserver(function () { size(); }).observe(canvas); }
    var longs = [];
    window.addEventListener("resize", function () { size(); });
    all.forEach(function (j) { ents[j].movers.forEach(applyMover); });
    seatLights();
    base = viewState(-1);
    copyState(cur, base);
    if (RM && !G && window.KKWalk) {
      WALK = window.KKWalk(THREE, { P: RP, D: D, S: S, cam: cam, home: HOME, reduced: reduced, unpack: unpack, rows: function (i) { return rowsOf(D, i); }, others: function () { return THINGS; },
        host: function () { return canvas.parentNode; }, high: function () { return H; }, kick: kick, open: openOne,
        owner: function (o) { for (var p = o; p; p = p.parent) { for (var i = 0; i < ents.length; i++) { if (ents[i] && ents[i].anim === p) { return i; } } } return -1; } });
      window.addEventListener("keydown", function (ev) { if (WALK.on && !dead && !ev.ctrlKey && !ev.altKey && !ev.metaKey && WALK.key(ev.key)) { ev.preventDefault(); } });
    }
    function goIn(on) {
      if (!WALK || dead) { return false; }
      if (on && !WALK.on) {
        if (intro) { endIntro(); }
        endTour(true); took(); leave = null;
        if (!WALK.start(lineOf(focus))) { return false; }
        RM.within = true; WALK.walls = RM.walls; RM.walls = true;       // (the walls a client took off stand again while he is in there)
      } else if (!on && WALK.on) {
        WALK.stop(); RM.within = false; RM.walls = WALK.walls;
        cam.fov = KR.fovAt(cam.aspect); cam.updateProjectionMatrix();
        setView(focus, true);
      }
      kick();
      return WALK.on;
    }
    var api = {
      canvas: canvas,
      attach: function (slot, bgHex) {
        if (canvas.parentNode !== slot) { slot.appendChild(canvas); }
        try { if (window.getComputedStyle(slot).position === "static") { slot.style.position = "relative"; } } catch (x) { /* as it is */ }
        [vign, photo].forEach(function (el) { if (el && el.parentNode !== slot) { slot.appendChild(el); } });
        placeOverlays();
        if (bgHex) { bg.set(bgHex); R.setClearColor(bg, 1); if (S.fog) { S.fog.color.copy(untone(bg)); } }
        if (STY && MOOD.day) { moodPaint(); }
        size();
        kick();
      },
      view: setView,
      focus: function () { return focus; },
      intro: startIntro,
      skip: function () { if (intro) { endIntro(); } endTour(true); },
      building: function () { return !!intro; },
      touring: function () { return !!tour; },
      open: function (want) { tour = null; return setOpen(want); },
      back: back,
      isOpen: function () { return opened; },
      walk: WALK ? function (on) { return on === undefined ? WALK.on : goIn(!!on); } : null,
      walker: WALK,
      opens: (function () {
        var c = { doors: 0, drawers: 0 };
        all.forEach(function (j) { ents[j].movers.forEach(function (mv) { if (mv.def.rot || /^s/.test(mv.def.kind)) { c.doors += mv.sub ? 2 : 1; } else { c.drawers++; } }); });
        return c;
      })(),
      sway: function (on) { sway.on = !!on && !reduced && !useRest(); sway.t0 = 0; kick(); },
      photo: function () { return { on: photoOn, ready: photoReady, rest: useRest() }; },
      baked: function () {
        return BAKE ? { on: true, g: BAKE.g, pts: BAKE.n.reduce(function (a, b) { return a + b; }, 0), liveKey: !!BAKE.liveKey,
                        shadow: !!(R.shadowMap.enabled && L.key.castShadow) } : { on: false };
      },
      room: RM ? { rm: RM, plan: RP, home: HOME, K: KR.K,
        light: function (pay, cb) { RM.light(pay || D.room3, function (ok, why) { if (ok) { setView(focus, true); captureRoom(); warm(); kick(); } cb(ok, why); }); },
        bake: RM.bake,
        used: function () { return Object.keys(USED); },
        metered: function () { return RM.metered || null; },
        above: function (w, most) {
          var ks = [], two = document.createElement("canvas"), gap = 14, lids = [];
          RP.rooms.forEach(function (r, k) { if ((D.lines || []).some(function (l) { return (l || []).some(function (j) { return RP.of[j] === k; }); })) { ks.push(k); } });
          if (!ks.length) { return null; }
          var cols = ks.length > 2 ? (ks.length > 8 ? 3 : 2) : 1, cw = Math.floor((w - gap * (cols - 1)) / cols), ch = Math.round(cw * (cols > 1 ? 0.86 : (ks.length > 1 ? 0.6 : 0.72))), rows = Math.ceil(ks.length / cols), g = two.getContext("2d");
          two.width = w; two.height = rows * ch + (rows - 1) * gap;
          g.fillStyle = "#ffffff"; g.fillRect(0, 0, two.width, two.height);
          var lidM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.61, 0.585) }), v = new THREE.Vector3(), was = [touched, focus];
          touched = true; glide = null; sway.on = false; zoomF = zoomTo = 1; RM.snap = true;
          all.forEach(function (j) {
            var c = RP.cab[j]; if (!c || c.wh[2] + (RP.shift[RP.of[j]] || [0, 0, 0])[2] < 1420) { return; }
            var r = RP.rooms[RP.of[j]], ge = new THREE.PlaneGeometry(c.hi[0] - c.lo[0], c.hi[1] - c.lo[1]), m = new THREE.Mesh(ge, lidM), cx = (c.lo[0] + c.hi[0]) / 2, cy = (c.lo[1] + c.hi[1]) / 2;
            m.matrixAutoUpdate = false; m.matrix.set(r.U[0], r.F[0], 0, 0, r.U[1], r.F[1], 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
            m.matrix.multiply(new THREE.Matrix4().makeTranslation(cx, cy, c.hi[2] + 3)); m.updateMatrixWorld(true); m.userData.k = RP.of[j]; S.add(m); lids.push(m);
          });
          ks.forEach(function (k, n) {
            var set = {}, r = RP.rooms[k], pts = [], az = Math.atan2(r.F[1], r.F[0]), el = 0.95, d = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el));
            set[k] = 1; RM.show(set); RM.reflect(k);
            all.forEach(function (j) { var e = ents[j]; e.dim.value = e.dimTo = 0; e.gone = e.goneTo = RP.of[j] === k ? 0 : 1; paint(e); if (RP.of[j] === k) { pts.push.apply(pts, e.pts); } });
            XO.forEach(function (x) { x[1].visible = (x[2] || 0) === k; });
            lids.forEach(function (m) { m.visible = m.userData.k === k; });
            pts = pts.concat(pts.filter(function (p) { return p.z < 400; }).map(function (p) { return new THREE.Vector3(p.x + r.F[0] * 700, p.y + r.F[1] * 700, 0); }));
            var tmp = new THREE.PerspectiveCamera(30, cw / ch, 20, 400000); tmp.up.set(0, 0, 1);
            var t = fitPersp(tmp, pts, d, 0.86);
            cur.t.copy(t); cur.az = az; cur.el = el; cur.r = tmp.position.distanceTo(t);
            api.room.shot(cw, ch, "image/jpeg", 0.5, most || 0, 30);
            var ox = (n % cols) * (cw + gap), oy = Math.floor(n / cols) * (ch + gap);
            g.drawImage(canvas, ox, oy, cw, ch);
            var R0 = Math.round(cols > 1 ? w / 46 : w / 44), put = [];
            (D.lines || []).forEach(function (l, i) {
              var b = new THREE.Box3(); (l || []).forEach(function (j) { if (RP.of[j] === k) { ents[j].pts.forEach(function (p) { b.expandByPoint(p); }); } });
              if (b.isEmpty() || D.lines.length < 2) { return; }
              b.getCenter(v); v.z = b.max.z; v.project(cam);
              var x = ox + (v.x + 1) / 2 * cw, y = oy + (1 - v.y) / 2 * ch;
              for (var q = 0; q < 12 && put.some(function (o) { return Math.hypot(o[0] - x, o[1] - y) < R0 * 2.2; }); q++) { y += R0 * 0.8; }
              x = clamp(x, ox + R0 + 6, ox + cw - R0 - 6); y = clamp(y, oy + R0 + 6, oy + ch - R0 - 6); put.push([x, y]);
              g.beginPath(); g.arc(x, y, R0, 0, 6.2832); g.fillStyle = "rgba(22,24,28,0.92)"; g.fill(); g.lineWidth = Math.max(2, R0 / 9); g.strokeStyle = "#ffffff"; g.stroke();
              g.fillStyle = "#ffffff"; g.font = "600 " + Math.round(R0 * 1.12) + "px 'Segoe UI',system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(i + 1), x, y + R0 * 0.06);
            });
          });
          lids.forEach(function (m) { S.remove(m); m.geometry.dispose(); });
          touched = was[0]; setView(was[1], true); W = H = 0;
          return { url: two.toDataURL("image/jpeg", 0.8), rooms: ks.length };
        },
        shot: function (w, h, type, q, most, fov) {
          R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = fov || KR.fovAt(cam.aspect); W = H = 0;
          if (!touched) { base = viewState(focus); copyState(cur, base); glide = null; zoomF = zoomTo; }
          place(); RM.fresh(); RM.snap = true;
          for (var i = 0; i < (most || 40); i++) { if (!RM.render(cam, true)) { break; } }
          return canvas.toDataURL(type || "image/png", q || 0.9);
        } } : null,
      walls: function (on) {
        if (!RM) { return null; }
        if (on !== undefined && RM.walls !== !!on) { RM.walls = !!on; kick(); }
        return RM.walls;
      },
      pose: function (t, az, el, r) { took(); cur.t.set(t[0], t[1], t[2]); cur.az = az; cur.el = el; cur.r = r; kick(); },
      camState: function () { place(); return { p: cam.position.toArray(), t: cur.t.toArray(), fov: cam.fov, aspect: cam.aspect, zoom: zoomF, r: cur.r }; },
      aoOn: function (on) { LP.ao = on ? (LP.ao || 1) : 0; if (AO) { AO.aoM.uniforms.uK.value = LP.ao; } aoMix = on ? 1 : 0; kick(); },
      visible: function (on) {
        onScreen = !!on;
        if (!onScreen && intro) { endIntro(); }
        if (!onScreen) { endTour(true); }
        if (onScreen) { kick(); }
      },
      stats: function (reset) {
        var a = ft.slice().sort(function (x, y) { return x - y; }), n = a.length, s = 0;
        var b = wt.slice().sort(function (x, y) { return x - y; }), m = b.length, sb = 0;
        a.forEach(function (x) { s += x; });
        b.forEach(function (x) { sb += x; });
        var out = { frames: n, avg: n ? +(s / n).toFixed(2) : 0, p50: n ? +a[Math.floor(n * 0.5)].toFixed(2) : 0,
                    p95: n ? +a[Math.min(n - 1, Math.floor(n * 0.95))].toFixed(2) : 0, max: n ? +a[n - 1].toFixed(2) : 0,
                    over33: a.filter(function (x) { return x > 33.4; }).length,
                    work: m ? +(sb / m).toFixed(2) : 0, workP95: m ? +b[Math.min(m - 1, Math.floor(m * 0.95))].toFixed(2) : 0,
                    calls: R.info.render.calls, tris: R.info.render.triangles, px: [R.domElement.width, R.domElement.height] };
        out.longs = longs.slice();
        out.programs = (R.info.programs || []).length;
        out.dpr = dpr;
        if (reset) { ft = []; wt = []; longs = []; }
        return out;
      },
      real: function (goLiteNow) { if (goLiteNow) { goLite(); } return { real: REAL, lite: lite, mirror: !!(MIR && !MIR.off), sun: !!(SUN && !SUN.off), expo: EXPO, dpr: dpr, roomEnv: ROOMENV ? (ROOMENV === -1 ? "none" : "on") : "wait" }; },
      atelier: function () { return STY ? { cells: STY.cells, verts: STY.verts, seen: STY.seen, fridges: STY.fridges, hung: STY.hung, level: STY.level(), night: MOOD.k, extras: extraN } : null; },
      mood: function (night, now) {
        if (!STY) { return false; }
        if (night !== undefined) { MOOD.to = night ? 1 : 0; if (now || reduced) { MOOD.k = MOOD.to; moodPaint(); } kick(); }
        return MOOD.to === 1;
      },
      look: function (slot, tex, rough) {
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
      scene: S, camera: cam, rplan: RP,
      kick: kick
    };
    if (G && RM) {
      var WHO = {}, gOff = {}, gFr = true, gRoom = HOME, gBare = false;
      var gLight = function (e) {
        var most = 0;
        e.movers.forEach(function (x) { most = Math.max(most, x.p); });
        e.openU.value = gBare ? 3 : (gFr ? Math.min(1, most * 1.6) : 2);
      };
      (D.insts || []).forEach(function (it, i) { var w = it.r !== undefined ? "r" + it.r : String(it.n); if (ents[i]) { (WHO[w] = WHO[w] || []).push(i); } });
      var gSeen = function (e) { e.gone = e.goneTo = gOff[e.i] || (RP.of[e.i] >= 0 ? RP.of[e.i] : 0) !== gRoom ? 1 : 0; paint(e); };
      api.guest = {
        canvas: canvas, rooms: RP.rooms.length, home: HOME, fov: KR.fovAt,
        who: function (n) { return (WHO[n] || []).map(function (i) { var a = D.insts[i].m, b = M0[i]; return { m: b, by: [a[12] - b[12], a[13] - b[13], a[14] - b[14]], room: Math.max(0, RP.of[i]) }; }); },
        room: function (k) {
          if (k === gRoom && api.guest.shown) { return; }
          gRoom = k; api.guest.shown = 1;
          var set = {}; set[k] = 1;
          RM.show(set); RM.reflect(k);
          all.forEach(function (j) { gSeen(ents[j]); });
          XO.forEach(function (x) { x[1].visible = (x[2] || 0) === k; });
        },
        off: function (map, bare) {
          if (RM.solo) { bare = false; }                         // (each side has a light of its own: nobody needs one that is only not black)
          if (gBare !== !!bare) { gBare = !!bare; RM.bare(gBare); all.forEach(function (j) { gLight(ents[j]); }); }
          all.forEach(function (j) { gOff[j] = 0; }); Object.keys(WHO).forEach(function (n) { if (map[n]) { WHO[n].forEach(function (i) { gOff[i] = 1; }); } }); all.forEach(function (j) { gSeen(ents[j]); });
          if (RM.solo) { RM.gone(Object.assign({}, gOff), gRoom); }
        },
        away: function (n, v) { (WHO[n] || []).forEach(function (i) { ents[i].anim.position.set(v ? v[0] : 0, v ? v[1] : 0, v ? v[2] : 0); }); },
        fronts: function (on) {
          if (on === gFr) { return; }
          gFr = on;
          all.forEach(function (j) { var e = ents[j]; (e.fr || []).forEach(function (m) { if (!m.geometry.index || m.geometry.index.count) { m.visible = on; } }); gLight(e); });
        },
        doors: function (p, only) {
          all.forEach(function (j) {
            var e = ents[j], to = !only || only[D.insts[j].n] ? p : 0, sk = null;
            if (!e.movers.length || e.gp === to) { return; }
            e.gp = to;
            e.movers.forEach(function (mv) {
              var k = mv.def.kind, u;
              if (k === "sl" || k === "sr") { sk = sk || k; if (k !== sk) { return; } }
              u = mv.def.inside ? clamp((to - 0.5) / 0.5, 0, 1) : clamp(to / 0.75, 0, 1);
              mv.p = u * u * (3 - 2 * u);
            });
            e.movers.forEach(applyMover);
            gLight(e);
          });
        },
        view: function (ns, aspect) {
          var list = []; (ns || []).forEach(function (n) { list.push.apply(list, WHO[n] || []); });
          RM.mind = list.length ? list : null;
          return RM.viewFor(list.length ? list : RP.rooms[gRoom].insts, !list.length, ents, aspect, viewById("hero"), fitPersp);
        },
        walkOut: RM.walkOut,
        walls: function (on) { if (on !== undefined) { RM.walls = !!on; RM.fresh(); } return RM.walls; },
        fresh: RM.fresh, size: size, lite: goLite, gave: function () { return RM.gave || 0; },
        frame: function (now, moving) {
          var raw = lastT ? now - lastT : 0;
          if (chain && raw > 0 && raw < 1000) { ft.push(raw); if (ft.length > 4000) { ft.shift(); } judgeReal(raw); if (raw < 200) { adapt(raw); } }
          var busy = step(now) || !!moving;
          if (RM.melt(raw || 16)) { busy = true; }
          lastT = busy ? now : 0; aoBusy = busy; chain = busy;
          place();
          var on = RM.render(cam, !busy);
          return busy ? 2 : (on ? 1 : 0);
        },
        still: function () { place(); RM.melt(null); RM.fresh(); RM.snap = true; for (var i = 0; i < 12; i++) { if (!RM.render(cam, true)) { break; } } RM.snap = false; return canvas; },
        end: function () { dead = true; try { R.dispose(); R.forceContextLoss(); } catch (x) { /* gone */ } if (canvas.parentNode) { canvas.parentNode.removeChild(canvas); } }
      };
    }
    try { AO = aoInit(); } catch (x) { AO = null; }
    cam.layers.enableAll();
    mark("room");
    if (!RM) { try { R.compile(S, cam); } catch (x) { /* compiled on first draw instead */ } }
    function warm() {
      try {
        if (RM) { RM.ready(cam); }
        draw();
        all.forEach(function (j) { fade(ents[j], false, 0.5); fade(ents[j], true, 0.5); });
        shadowsDirty = true;
        draw();
        all.forEach(function (j) { fade(ents[j], false, 1); fade(ents[j], true, 1); });
        shadowsDirty = true;
      } catch (x) { /* drawn later */ }
      mark("compiled");
    }
    if (!RM) { warm(); }
    return api;
  }
  function KKRoomOn(opt) { return !!window.KKRoom && !opt.noRoom && !opt.roomBake; }
  window.KKStory3D = {
    restCamera: restCamera,
    live: function (opt, done) {
      var D = opt.data || {};
      var ids = Object.keys(D.tiles || {}), pics = {}, left;
      ids.forEach(function (id) { pics[id] = D.tiles[id].u; });
      Object.keys(D.scan || {}).forEach(function (n) { if (typeof D.scan[n] === "string" && !opt.noRoom && (D.room3 || opt.roomBake)) { pics["@" + n] = D.scan[n]; } });
      ids = Object.keys(pics); left = ids.length;
      var go = function () {
        var api = null, err = null;
        try { api = buildLive(D, opt); } catch (e) { err = e; }
        if (api && api.room && !opt.roomBake) {
          api.room.light(null, function (ok, why) {
            if (ok) { done(api, null); return; }
            if (window.console) { window.console.warn("room3", why); }
            if (opt.guest) { if (api.guest) { api.guest.end(); } done(null, why); return; }     // the other engine has a look of its own
            opt.noRoom = true; api = null;
            try { api = buildLive(D, opt); } catch (e2) { err = e2; }
            done(api, err);
          });
          return;
        }
        if (!api && KKRoomOn(opt) && !opt.guest) { opt.noRoom = true; try { api = buildLive(D, opt); err = null; } catch (e3) { err = e3; } }
        done(api, err);
      };
      if (!left) { setTimeout(go, 0); return; }
      ids.forEach(function (id) {
        var img = new Image();
        var one = function () { if (--left === 0) { go(); } };
        img.onload = function () {
          var t = new THREE.Texture(img);
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.encoding = THREE.sRGBEncoding;
          t.anisotropy = 4;
          t.needsUpdate = true;
          TEX[id] = t;
          one();
        };
        img.onerror = one;
        img.src = pics[id];
      });
    }
  };
  if (!D) { return; }
  var ids = Object.keys(D.tiles || {}), left = ids.length;
  if (!left) { run(); return; }
  ids.forEach(function (id) {
    var img = new Image();
    var done = function () { if (--left === 0) { run(); } };
    img.onload = function () {
      var t = new THREE.Texture(img);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = 8;
      t.needsUpdate = true;
      TEX[id] = t;
      done();
    };
    img.onerror = done;
    img.src = D.tiles[id].u;
  });
})();
