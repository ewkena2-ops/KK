/* A ray tracer for our 3D, in code only (WebGL2). PT.scene(dump) -> triangles, tree, materials, lamps; PT.start(gl, scene, view) -> step(), show() */
(function () {
  "use strict";
  var bin = function (s, T) { if (typeof s !== "string") { return new T(s.buffer, s.byteOffset, s.length).slice(); } var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) { u[i] = b.charCodeAt(i); } return new T(u.buffer); };
  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }, dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }, cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var len = function (a) { return Math.sqrt(dot(a, a)); }, norm = function (a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, add = function (a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; };
  function ray(S, ox, oy, oz, dx, dy, dz, far) {                             // the nearest thing on the line, or far
    var N = S.nodes, T = S.tri, ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9), ax = Math.abs(dx), ay = Math.abs(dy), az = Math.abs(dz), a = ax > ay ? (ax > az ? 0 : 2) : (ay > az ? 1 : 2), n = ((a === 0 ? dx : a === 1 ? dy : dz) < 0 ? a * 2 + 1 : a * 2) * S.nn, e = n + S.nn, best = far; ray.m = -1; ray.i = -1;
    while (n < e) {
      var o = n * 8, t1 = (N[o] - ox) * ix, t2 = (N[o + 4] - ox) * ix, lo = t1 < t2 ? t1 : t2, hi = t1 < t2 ? t2 : t1; t1 = (N[o + 1] - oy) * iy; t2 = (N[o + 5] - oy) * iy; lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2)); t1 = (N[o + 2] - oz) * iz; t2 = (N[o + 6] - oz) * iz; lo = Math.max(lo, Math.min(t1, t2)); hi = Math.min(hi, Math.max(t1, t2));
      if (hi < 0 || lo > hi || lo > best) { n = N[o + 3]; continue; } var c = N[o + 7]; if (c > 0) { n++; continue; }
      c = -c; var i = Math.floor(c / 8), k = i + c % 8;
      for (; i < k; i++) {
        var q = i * 12, e1 = T[q + 4], e2 = T[q + 5], e3 = T[q + 6], f1 = T[q + 8], f2 = T[q + 9], f3 = T[q + 10], hx = dy * f3 - dz * f2, hy = dz * f1 - dx * f3, hz = dx * f2 - dy * f1, d = e1 * hx + e2 * hy + e3 * hz; if (d < 1e-10 && d > -1e-10) { continue; } d = 1 / d;
        var sx = ox - T[q], sy = oy - T[q + 1], sz = oz - T[q + 2], u = (sx * hx + sy * hy + sz * hz) * d; if (u < 0 || u > 1) { continue; } var wx = sy * e3 - sz * e2, wy = sz * e1 - sx * e3, wz = sx * e2 - sy * e1, v = (dx * wx + dy * wy + dz * wz) * d; if (v < 0 || u + v > 1) { continue; } var t = (f1 * wx + f2 * wy + f3 * wz) * d; if (t > 1e-4 && t < best) { best = t; ray.m = T[q + 3]; ray.i = i; }
      }
      n = N[o + 3];
    }
    return best;
  }
  function kind(m, size) {
    if (m.k) { return m.k; }
    var t = m.type, c = m.color || [1, 1, 1], k = m.map ? m.map[0] : null, s = k ? size[k] : 1;
    if (t === "MeshBasicMaterial") { if (k) { return s === 256 ? (size[k + "h"] !== 256 ? "tv" : c[0] > 1.5 ? "sky" : "veil") : "fake"; } return c[0] > 2 ? "lamp" : c[0] === 1 ? "led" : "rim"; }
    if (c[0] === 1 && c[1] < 0.4 && c[2] < 0.1) { return "led"; }
    if (m.op !== undefined && m.op < 0.9) { return "glass"; }
    var sl = m.ud.slot || ""; if (s > 1 && (sl === "B" || /^KKSW/.test(sl))) { return "wood"; } if (s > 1 && (sl === "A" || /^KKSM/.test(sl))) { return "stone"; }
    var r = Math.round(m.rough * 100);
    return r === 16 ? "top" : r === 24 ? "floor" : r === 96 ? "rug" : (r === 92 || r === 95) && s === 256 ? "wall" : r === 58 && s === 512 ? "leaf" : r === 34 ? "ware" : m.metal >= 0.5 ? "metal" : r === 74 ? "body" : "plain";
  }
  var LOOK = { wood: [0.40, 0.00035], stone: [0.34, 0.0002], floor: [0.15, 0], top: [0.10, 0], wall: [0.9, 0], rug: [0.95, 0.0012], leaf: [0.38, 0], ware: [0.16, 0], body: [0.42, 0] };
  var CODE = { glow: 3, glass: 1, tv: 2, sky: 2, veil: 2, led: 3, lamp: 3, rim: 3 };
  function scene(D, imgs, OPT) {
    OPT = OPT || {};
    var size = {}, layer = {}, layers = []; Object.keys(imgs).forEach(function (k) { size[k] = imgs[k].width; size[k + "h"] = imgs[k].height; });
    var mats = [], K = D.mats.map(function (m) { return kind(m, size); });
    D.mats.forEach(function (m, i) {
      var kd = K[i], c = (m.color || [1, 1, 1]).slice(), L = -1, lk = LOOK[kd] || [m.rough || 1, m.relief || 0], em = [0, 0, 0];
      if (m.map && size[m.map[0]] > 1) { if (layer[m.map[0]] === undefined) { layer[m.map[0]] = layers.length; layers.push(imgs[m.map[0]]); } L = layer[m.map[0]]; }
      if (kd === "sky") { em = [7, 7, 7]; } if (kd === "tv") { em = [1.7, 1.7, 1.7]; } if (kd === "veil") { em = [3.2, 3.2, 3.2]; } if (kd === "led") { em = [7.6, 5.6, 3.5]; } if (kd === "lamp") { em = [7, 6, 4.8]; } if (kd === "rim") { em = [0.5, 0.5, 0.5]; } if (kd === "glow") { em = m.em; } if (m.glow) { em = m.glow; }
      mats.push(Math.min(1, c[0]), Math.min(1, c[1]), Math.min(1, c[2]), Math.max(0.05, lk[0]), m.metal || 0, CODE[kd] || 0, L, lk[1], em[0], em[1], em[2], { wood: 1, wall: 2, rug: 3, floor: 4, lamp: 5, tv: 7 }[kd] || (m.cloth ? 6 : 0));
    });
    var flipped = 0, DRS = [], TP = [];                                               // TP: which piece every triangle belongs to
    var much = {}, part = D.mats.map(function (m, i) { var sl = m.ud.slot; if (typeof sl !== "string" || m.op < 0.9) { return null; } if (K[i] === "wood" || K[i] === "stone") { return sl; } if (sl && m.map && size[m.map[0]] > 1) { return sl; } return K[i] === "plain" && Math.min.apply(null, m.color) > 0.12 && !(m.map && size[m.map[0]] > 1) && m.rough < 0.12 && !m.metal ? "#" + m.color.map(function (c) { return Math.round(c * 50); }).join() : null; });
    var tri = [], att = [], cen = [], n = 0, COS = Math.cos(38 * Math.PI / 180), leds = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], CH = [], CU = [], CELL = OPT.cell || 0.085;
    var strips = []; D.meshes.forEach(function (me) { if (K[me.m] !== "led" || !me.v || me.raw) { return; } var P = bin(me.p, Float32Array), nv = P.length / 3; for (var i = 0; i + 23 < nv || i === 0; i += 24) { var b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (var j = i; j < Math.min(nv, i + 24); j++) { for (var z = 0; z < 3; z++) { b[z] = Math.min(b[z], P[j * 3 + z] / 1000); b[z + 3] = Math.max(b[z + 3], P[j * 3 + z] / 1000); } } strips.push(b); } });
    D.meshes.forEach(function (me) {
      var kd = K[me.m]; if (kd === "fake" || !me.v) { return; }
      var P = me.raw ? me.P.slice() : bin(me.p, Float32Array), UV = me.raw ? me.U : me.uv ? bin(me.uv, Float32Array) : null, C = me.raw ? me.C : me.c ? bin(me.c, Float32Array) : null, nv = P.length / 3, I = me.raw ? me.I : me.i ? bin(me.i, Uint32Array) : null, nt = Math.floor((I ? I.length : nv) / 3), map = D.mats[me.m].map, X = map ? map[1] : null, i, k;
      for (i = 0; i < P.length; i++) { P[i] /= 1000; }
      var V = function (j) { return [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]]; }, id = new Int32Array(nv), seen = new Map(), up = [];
      for (i = 0; i < nv; i++) { var key = Math.round(P[i * 3] * 2e4) + "," + Math.round(P[i * 3 + 1] * 2e4) + "," + Math.round(P[i * 3 + 2] * 2e4), g = seen.get(key); if (g === undefined) { g = up.length; up.push(g); seen.set(key, g); } id[i] = g; }
      var root = function (a) { while (up[a] !== a) { up[a] = up[up[a]]; a = up[a]; } return a; };
      var F = [], FN = [], at = {}, ed = new Map();
      for (i = 0; i < nt; i++) {
        var a = I ? I[i * 3] : i * 3, b = I ? I[i * 3 + 1] : i * 3 + 1, c = I ? I[i * 3 + 2] : i * 3 + 2, va = V(a), nn = cross(sub(V(b), va), sub(V(c), va)); if (len(nn) < 1e-10) { continue; }
        var f = F.length; F.push([a, b, c]); FN.push(nn); up[root(id[a])] = root(id[b]); up[root(id[b])] = root(id[c]);
        [a, b, c].forEach(function (q) { (at[id[q]] || (at[id[q]] = [])).push(f); });
        [[a, b], [b, c], [c, a]].forEach(function (e) { var p = id[e[0]], q = id[e[1]], kk = p < q ? p * 1e6 + q : q * 1e6 + p; if (!ed.has(kk)) { ed.set(kk, []); } ed.get(kk).push(f); });
      }
      var round = kd !== "leaf" && kd !== "ware" && kd !== "prop" && kd !== "wall" && kd !== "floor" && !CODE[kd], box = {};
      var hand = part[me.m] && part[me.m][0] === "#";                          // painted doors have no picture: the grain of a new board stands upright on them
      var own = new Int32Array(F.length).fill(-1), cube = {};
      if (kd !== "ware" && kd !== "leaf" && kd !== "prop" && !CODE[kd] && F.length < 4000) {
        var grp = new Map(); F.forEach(function (T, f) { var fn = norm(FN[f]), k2 = root(id[T[0]]) + "|" + fn.map(function (q) { return Math.round(q * 50); }).join() + "|" + Math.round(dot(fn, V(T[0])) * 500); if (!grp.has(k2)) { grp.set(k2, []); } grp.get(k2).push(f); });
        var vol = {}; F.forEach(function (T, f) { var r = root(id[T[0]]), a = V(T[0]); if (!vol[r]) { vol[r] = { o: a, v: 0, r: 0 }; } vol[r].v += dot(sub(a, vol[r].o), FN[f]); T.forEach(function (q) { vol[r].r = Math.max(vol[r].r, len(sub(V(q), vol[r].o))); }); }); var thing = typeof D.mats[me.m].ud.slot !== "string" && kd === "plain";
        var rim = {}, pu = F.map(function (T, f) { return f; }), pr = function (a) { while (pu[a] !== a) { a = pu[a] = pu[pu[a]]; } return a; }; F.forEach(function (T, f) { for (var e = 0; e < 3; e++) { var a = id[T[e]], b = id[T[(e + 1) % 3]], ke = a < b ? a + "_" + b : b + "_" + a; (rim[ke] || (rim[ke] = [])).push([f, a < b]); } }); Object.keys(rim).forEach(function (ke) { var q = rim[ke]; if (q.length === 2 && q[0][1] !== q[1][1]) { pu[pr(q[0][0])] = pr(q[1][0]); } }); var meN = D.meshes.indexOf(me);
        grp.forEach(function (L) {
          var fn = norm(FN[L[0]]), best = null, bl2 = 0; L.forEach(function (f) { [[0, 1], [1, 2], [2, 0]].forEach(function (e) { var v = sub(V(F[f][e[1]]), V(F[f][e[0]])), l = len(v), ax = Math.max(Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2])) / (l || 1); l *= ax > 0.9999 ? 3 : 1; if (l > bl2) { bl2 = l; best = norm(v); } }); });
          if (!best) { return; } var t = best, b = cross(fn, t), o = V(F[L[0]][0]), a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
          L.forEach(function (f) { F[f].forEach(function (q) { var d = sub(V(q), o), x = dot(d, t), y = dot(d, b); a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }); });
          var vo = vol[root(id[F[L[0]][0]])], small = thing && vo.r < 0.6; if (small && Math.min(a1 - a0, b1 - b0) < 0.035) { return; }                                     // a small facet of a thing: it takes the light of the thing's six sides
          var turned = small && vo.v < -1e-9; if (turned) { flipped++; }
          var c = { g: small || kd === "wall" || kd === "floor" ? null : meN + ":" + pr(L[0]), n: turned ? [-fn[0], -fn[1], -fn[2]] : fn, t: t, b: b, o: add(add(o, t, a0), b, b0), w: a1 - a0, h: b1 - b0 }; var ce = CELL * ({ top: 0.42, wood: 0.67, stone: 0.67, floor: 0.67, rug: 0.6 }[kd] || 1); if (kd === "body" && Math.min(c.w, c.h) < 0.03 && dot(c.n, D.rooms[0].F.concat(0)) > 0.9) { ce = 0.025; } if (kd !== "wall" && kd !== "floor" && c.w * c.h < 1.6 && Math.min(c.w, c.h) > 0.1) { var cm = add(add(c.o, c.t, c.w / 2), c.b, c.h / 2), ex = [0, 1, 2].map(function (z) { return (Math.abs(c.t[z]) * c.w + Math.abs(c.b[z]) * c.h) / 2; }); if (strips.some(function (b) { return [0, 1, 2].every(function (z) { return cm[z] - ex[z] < b[z + 3] + 0.1 && cm[z] + ex[z] > b[z] - 0.1; }); })) { ce = Math.min(ce, 0.03); } } c.nx = Math.max(1, Math.min(168, Math.ceil(c.w / ce))); c.ny = Math.max(1, Math.min(168, Math.ceil(c.h / ce))); L.forEach(function (f) { own[f] = CH.length; }); c.dr = me.dr || 0; CH.push(c);
        });
      }
      F.forEach(function (T, f) {
        var fn = norm(FN[f]), va = kd === "body" ? add(V(T[0]), norm(FN[f]), 0.0003) : V(T[0]), e1 = sub(V(T[1]), va), e2 = sub(V(T[2]), va), isl = root(id[T[0]]), rnd = Math.abs(Math.sin(isl * 12.9898 + me.m * 78.233 + va[0] * 3.1) * 43758.5453) % 1, uv = [], NN = [], CC = [];
        for (k = 0; k < 3; k++) {
          var q = T[k], u = UV ? UV[q * 2] : 0, v = UV ? UV[q * 2 + 1] : 0, u2 = u, v2 = v; if (X) { u2 = X[0] * u + X[3] * v + X[6]; v2 = X[1] * u + X[4] * v + X[7]; }
          if (hand && own[f] >= 0) { var hc = CH[own[f]], hp = V(q); if (Math.abs(hc.n[2]) < 0.5) { u2 = hp[2] / 0.6; v2 = dot(hp, cross(hc.n, [0, 0, 1])) / 0.6; } else { u2 = dot(hp, hc.w >= hc.h ? hc.t : hc.b) / 0.6; v2 = dot(hp, hc.w >= hc.h ? hc.b : hc.t) / 0.6; } u2 += rnd; v2 += rnd * 7.31 % 1; }
          if (kd === "wood" || kd === "stone") { u2 += rnd; v2 += rnd * 7.31 % 1; } uv.push([u2, 1 - v2]);
          var s = [0, 0, 0]; at[id[q]].forEach(function (g) { var gn = norm(FN[g]); if (g === f || dot(gn, fn) > COS) { s = add(s, FN[g], 1); } }); NN.push(norm(s));
          CC.push(C && (kd === "ware" || kd === "leaf" || kd === "plain" || kd === "prop") ? [Math.min(1, C[q * 3]), Math.min(1, C[q * 3 + 1]), Math.min(1, C[q * 3 + 2])] : [1, 1, 1]);
        }
        var ar = Math.abs((uv[1][0] - uv[0][0]) * (uv[2][1] - uv[0][1]) - (uv[2][0] - uv[0][0]) * (uv[1][1] - uv[0][1])), dens = Math.sqrt(ar / len(FN[f]));
        DRS.push(me.dr || 0); TP.push(own[f] >= 0 && CH[own[f]].g ? CH[own[f]].g : ""); tri.push(va[0], va[1], va[2], me.m, e1[0], e1[1], e1[2], dens, e2[0], e2[1], e2[2], CODE[kd] || 0);
        for (k = 0; k < 3; k++) { att.push(NN[k][0], NN[k][1], NN[k][2], uv[k][0]); } for (k = 0; k < 3; k++) { att.push(CC[k][0], CC[k][1], CC[k][2], uv[k][1]); }
        [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(function (e) {
          var p = id[T[e[0]]], q = id[T[e[1]]], L = ed.get(p < q ? p * 1e6 + q : q * 1e6 + p), en = null;
          if (round) { L.forEach(function (g) { if (g === f || en) { return; } var gn = norm(FN[g]); if (dot(gn, fn) > COS || dot(gn, fn) < -0.9) { return; } var o = F[g].filter(function (w) { return id[w] !== p && id[w] !== q; })[0]; if (o !== undefined && dot(sub(V(o), va), fn) < 0) { en = norm(add(gn, fn, 1)); } }); }
          att.push(en ? en[0] : 0, en ? en[1] : 0, en ? en[2] : 0, en ? 1 : 0);
        });
        var ch = own[f] >= 0 ? CH[own[f]] : null, lu = [0, 0, 0, 0, 0, 0]; if (ch) { T.forEach(function (q, k3) { var d = sub(V(q), ch.o); lu[k3 * 2] = ch.w > 1e-6 ? dot(d, ch.t) / ch.w : 0.5; lu[k3 * 2 + 1] = ch.h > 1e-6 ? dot(d, ch.b) / ch.h : 0.5; }); }
        var cu = 0; if (!ch && !CODE[kd]) { if (cube[isl] === undefined) { cube[isl] = CU.length; CU.push([1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); CU[CU.length - 1].dr = me.dr || 0; } cu = cube[isl] + 1; var cb0 = CU[cu - 1]; T.forEach(function (q) { var p3 = V(q); for (var z = 0; z < 3; z++) { cb0[z] = Math.min(cb0[z], p3[z]); cb0[z + 3] = Math.max(cb0[z + 3], p3[z]); } }); }
        att.push(lu[0], lu[1], lu[2], lu[3], lu[4], lu[5], ch ? own[f] : -1, cu);
        cen.push(va[0] + (e1[0] + e2[0]) / 3, va[1] + (e1[1] + e2[1]) / 3, va[2] + (e1[2] + e2[2]) / 3);
        if (kd === "led") { var B = box[isl] || (box[isl] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]); T.forEach(function (w) { var p2 = V(w); for (var z = 0; z < 3; z++) { B[0][z] = Math.min(B[0][z], p2[z]); B[1][z] = Math.max(B[1][z], p2[z]); } }); }
        if (typeof D.mats[me.m].ud.slot === "string") { T.forEach(function (w) { var p2 = V(w); for (var z = 0; z < 3; z++) { lo[z] = Math.min(lo[z], p2[z]); hi[z] = Math.max(hi[z], p2[z]); } }); }
        n++; if (part[me.m]) { much[part[me.m]] = (much[part[me.m]] || 0) + len(FN[f]) / 2; }
      });
      Object.keys(box).forEach(function (q) { leds.push(box[q]); });
    });
    leds.forEach(function (b) {                                             // how much air a strip has: the middle one of what it meets, in m
      var d = sub(b[1], b[0]), z = d[0] > d[1] ? (d[0] > d[2] ? 0 : 2) : (d[1] > d[2] ? 1 : 2), p = (z + 1) % 3, q = (z + 2) % 3, near = [], hit = [], i, j;
      for (i = 0; i < n; i++) { var o = i * 12, out = tri[o + 11] ? true : false; for (j = 0; j < 3 && !out; j++) { var A = tri[o + j], B = A + tri[o + 4 + j], C = A + tri[o + 8 + j]; if (Math.min(A, B, C) > b[1][j] + 1 || Math.max(A, B, C) < b[0][j] - 1) { out = true; } } if (!out) { near.push(o); } }
      for (var k = 0; k < 3; k++) { for (j = 0; j < 12; j++) { var c = [0, 0, 0], r = [0, 0, 0], an = (j + 0.5) / 12 * 6.2831853, best = 1; c[z] = b[0][z] + d[z] * (0.25 + k * 0.25); c[p] = (b[0][p] + b[1][p]) / 2; c[q] = (b[0][q] + b[1][q]) / 2; r[p] = Math.cos(an); r[q] = Math.sin(an); var rx = r[0], ry = r[1], rz = r[2];
        for (i = 0; i < near.length; i++) { var o2 = near[i], ax = tri[o2 + 4], ay = tri[o2 + 5], az = tri[o2 + 6], bx = tri[o2 + 8], by = tri[o2 + 9], bz = tri[o2 + 10], hx = ry * bz - rz * by, hy = rz * bx - rx * bz, hz = rx * by - ry * bx, a = ax * hx + ay * hy + az * hz; if (a < 1e-9 && a > -1e-9) { continue; } a = 1 / a; var sx = c[0] - tri[o2], sy = c[1] - tri[o2 + 1], sz = c[2] - tri[o2 + 2], u = (sx * hx + sy * hy + sz * hz) * a; if (u < 0 || u > 1) { continue; } var wx = sy * az - sz * ay, wy = sz * ax - sx * az, wz = sx * ay - sy * ax, v = (rx * wx + ry * wy + rz * wz) * a; if (v < 0 || u + v > 1) { continue; } var t = (bx * wx + by * wy + bz * wz) * a; if (t > 0.03 && t < best) { best = t; } } if (best > 0.031) { hit.push(best); } } }
      hit.sort(function (x, y) { return x - y; }); b[2] = Math.max(0.12, Math.min(1, Math.pow((hit.length ? hit[hit.length >> 1] : 1) / 0.55, 1.35)));
    });
    var ord = new Uint32Array(n), nodes = [], i; for (i = 0; i < n; i++) { ord[i] = i; }
    var bl = new Float32Array(n * 6); for (i = 0; i < n; i++) { for (var z = 0; z < 3; z++) { var A = tri[i * 12 + z], B = A + tri[i * 12 + 4 + z], C = A + tri[i * 12 + 8 + z]; bl[i * 6 + z] = Math.min(A, B, C) - 1e-5; bl[i * 6 + 3 + z] = Math.max(A, B, C) + 1e-5; } }
    var area = function (b) { var x = b[3] - b[0], y = b[4] - b[1], q = b[5] - b[2]; return x < 0 ? 0 : x * y + y * q + q * x; }, none = function () { return [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; }, grow = function (b, o, a) { for (var z = 0; z < 3; z++) { if (a[o + z] < b[z]) { b[z] = a[o + z]; } if (a[o + 3 + z] > b[3 + z]) { b[3 + z] = a[o + 3 + z]; } } };
    (function make(s, e) {
      var me = nodes.length, b = none(), cb = none(), j, z; nodes.push(null); for (j = s; j < e; j++) { grow(b, ord[j] * 6, bl); for (z = 0; z < 3; z++) { var cc = cen[ord[j] * 3 + z]; if (cc < cb[z]) { cb[z] = cc; } if (cc > cb[z + 3]) { cb[z + 3] = cc; } } }
      var best = [1e30, -1, 0], cnt = e - s, NB = 16;
      if (cnt > 2) {
        for (z = 0; z < 3; z++) {
          var w = cb[z + 3] - cb[z]; if (w < 1e-6) { continue; } var bb = [], bc = []; for (j = 0; j < NB; j++) { bb.push(none()); bc.push(0); }
          for (j = s; j < e; j++) { var q = Math.min(NB - 1, Math.floor((cen[ord[j] * 3 + z] - cb[z]) / w * NB)); grow(bb[q], ord[j] * 6, bl); bc[q]++; }
          var R = [], rb = none(), rc = 0; for (j = NB - 1; j > 0; j--) { grow(rb, 0, bb[j]); rc += bc[j]; R[j] = area(rb) * rc; } var lb = none(), lc = 0;
          for (j = 0; j < NB - 1; j++) { grow(lb, 0, bb[j]); lc += bc[j]; if (lc && lc < cnt) { var cost = area(lb) * lc + R[j + 1]; if (cost < best[0]) { best = [cost, z, cb[z] + w * (j + 1) / NB]; } } }
        }
      }
      if (best[1] < 0 || (cnt <= 4 && best[0] >= area(b) * cnt)) { if (cnt > 6) { var h = (s + e) >> 1; make(s, h); var r0 = nodes.length; make(h, e); nodes[me] = [b[0], b[1], b[2], r0, b[3], b[4], b[5], 1]; return; } nodes[me] = [b[0], b[1], b[2], s, b[3], b[4], b[5], -cnt]; return; }
      var m = s; for (j = s; j < e; j++) { if (cen[ord[j] * 3 + best[1]] < best[2]) { var t = ord[j]; ord[j] = ord[m]; ord[m] = t; m++; } } if (m === s || m === e) { m = (s + e) >> 1; }
      make(s, m); var r = nodes.length; make(m, e); nodes[me] = [b[0], b[1], b[2], r, b[3], b[4], b[5], 1];
    })(0, n);
    var AW = 512, sx = 0, sy = 0, sh = 0; CH.map(function (c, k3) { return k3; }).sort(function (a, b) { return CH[b].ny - CH[a].ny; }).forEach(function (k3) { var c = CH[k3]; if (sx + c.nx > AW) { sx = 0; sy += sh; sh = 0; } c.x = sx; c.y = sy; sx += c.nx; sh = Math.max(sh, c.ny); });
    var CY = Math.max(1, sy + sh), AH = CY + Math.ceil(CU.length * 6 / AW), LP = new Float32Array(AW * AH * 4), LQ = new Float32Array(AW * AH * 4), used = 0;
    CH.forEach(function (c) { for (var y = 0; y < c.ny; y++) { for (var x = 0; x < c.nx; x++) { var p = add(add(add(c.o, c.t, c.w * (x + 0.5) / c.nx), c.b, c.h * (y + 0.5) / c.ny), c.n, 1.2e-3), q = ((c.y + y) * AW + c.x + x) * 4; LP[q] = p[0]; LP[q + 1] = p[1]; LP[q + 2] = p[2]; LP[q + 3] = 1; LQ[q] = c.n[0]; LQ[q + 1] = c.n[1]; LQ[q + 2] = c.n[2]; used++; } } });
    CU.forEach(function (b, k) { for (var j = 0; j < 6; j++) { var q = (CY * AW + k * 6 + j) * 4, z = j >> 1, sg = j & 1 ? -1 : 1; for (var y = 0; y < 3; y++) { LP[q + y] = (b[y] + b[y + 3]) / 2 + (y === z ? sg * ((b[y + 3] - b[y]) / 2 + 0.004) : 0); LQ[q + y] = y === z ? sg : 0; } LP[q + 3] = 1; used++; } });
    var T2 = new Float32Array(n * 12), A2 = new Float32Array(n * 44), NN = nodes.length, sizes = (function () { var z = new Int32Array(NN); for (var j = NN - 1; j >= 0; j--) { z[j] = nodes[j][7] < 0 ? 1 : 1 + z[j + 1] + z[nodes[j][3]]; } return z; })(), N2 = new Float32Array(NN * 48);
    for (i = 0; i < n; i++) { var o = ord[i], z2; for (z2 = 0; z2 < 12; z2++) { T2[i * 12 + z2] = tri[o * 12 + z2]; } for (z2 = 0; z2 < 44; z2++) { A2[i * 44 + z2] = att[o * 44 + z2]; } var ci = att[o * 44 + 42]; if (ci >= 0) { var cq = CH[ci]; for (z2 = 0; z2 < 3; z2++) { A2[i * 44 + 36 + z2 * 2] = cq.x + 0.5 + Math.min(1, Math.max(0, att[o * 44 + 36 + z2 * 2])) * (cq.nx - 1); A2[i * 44 + 37 + z2 * 2] = cq.y + 0.5 + Math.min(1, Math.max(0, att[o * 44 + 37 + z2 * 2])) * (cq.ny - 1); } } }
    var order = function () {
    for (var i = 0; i < 6; i++) {
      var base = i * NN, w0 = base, ax = i >> 1, neg = i & 1, st = [0], end = [base + NN];
      (function walk(j, miss) {
        var q = nodes[j], me = w0++, o2 = me * 8; N2[o2] = q[0]; N2[o2 + 1] = q[1]; N2[o2 + 2] = q[2]; N2[o2 + 3] = miss; N2[o2 + 4] = q[4]; N2[o2 + 5] = q[5]; N2[o2 + 6] = q[6];
        if (q[7] < 0) { N2[o2 + 7] = -(q[3] * 8 + (-q[7])); return; }
        N2[o2 + 7] = 1; var l = j + 1, r = q[3], cl = nodes[l][ax] + nodes[l][4 + ax], cr = nodes[r][ax] + nodes[r][4 + ax], first = (cl <= cr) !== !!neg ? l : r, second = first === l ? r : l, m2 = w0 + sizes[first]; walk(first, m2); walk(second, miss);
      })(0, base + NN);
    }
    }; order();
    var moved = 0, vote = {}, W0 = { tri: T2, nodes: N2, nn: NN };
    CH.forEach(function (c) {
      if (!c.g) { return; } function self(sg) { var hit = [], r3 = [[0.5, 0.5], [0.2, 0.25], [0.8, 0.75], [0.25, 0.8], [0.75, 0.2]]; for (var k5 = 0; k5 < 5; k5++) { var p5 = add(add(add(c.o, c.t, c.w * r3[k5][0]), c.b, c.h * r3[k5][1]), c.n, sg * 1.2e-3), d5 = ray(W0, p5[0], p5[1], p5[2], c.n[0] * sg, c.n[1] * sg, c.n[2] * sg, 3); hit.push(ray.i >= 0 && TP[ord[ray.i]] === c.g ? d5 : 9); } return hit.sort(function (x, y) { return x - y; })[2]; }
      var f1 = self(1), f2 = self(-1), v5 = vote[c.g] || (vote[c.g] = [0, 0]), ar = c.w * c.h; c.dbg = [f1, f2]; if (f1 < f2) { v5[1] += ar; } else if (f2 < f1) { v5[0] += ar; }
    });
    CH.forEach(function (c) {
      var v5 = c.g ? vote[c.g] : null; if (!v5 || !(v5[1] > v5[0])) { return; }
      flipped++; c.n = [-c.n[0], -c.n[1], -c.n[2]]; for (var y5 = 0; y5 < c.ny; y5++) { for (var x5 = 0; x5 < c.nx; x5++) { var q5 = ((c.y + y5) * AW + c.x + x5) * 4; for (var z5 = 0; z5 < 3; z5++) { LP[q5 + z5] += c.n[z5] * 2.4e-3; LQ[q5 + z5] = c.n[z5]; } } }
    });
    var rm = D.rooms[0], c0 = [rm.U[0] * rm.u0 + rm.F[0] * rm.v0, rm.U[1] * rm.u0 + rm.F[1] * rm.v0, 0], c1 = [rm.U[0] * rm.u1 + rm.F[0] * rm.v1, rm.U[1] * rm.u1 + rm.F[1] * rm.v1, rm.h], in0 = c0.map(function (q, z) { return Math.min(q, c1[z]) / 1000 + 0.002; }), in1 = c0.map(function (q, z) { return Math.max(q, c1[z]) / 1000 - 0.002; });
    CU.forEach(function (b6, k6) { for (var j6 = 0; j6 < 6; j6++) { var q6 = (CY * AW + k6 * 6 + j6) * 4, z6 = j6 >> 1, sg6 = j6 & 1 ? -1 : 1, a6 = (z6 + 1) % 3, c6 = (z6 + 2) % 3, h6 = [(b6[3] - b6[0]) / 2, (b6[4] - b6[1]) / 2, (b6[5] - b6[2]) / 2], best6 = -1, at6 = null;
      if (Math.max(h6[0], h6[1], h6[2]) < 0.03) { continue; }
      var air = function (p) { var sum = 0; for (var e6 = 0; e6 < 3; e6++) { if (p[e6] < in0[e6] || p[e6] > in1[e6]) { return -1; } } for (var d6 = 0; d6 < 5; d6++) { var d = [0, 0, 0]; d[z6] = sg6 * (d6 ? 0.6 : 1); if (d6) { d[d6 < 3 ? a6 : c6] = d6 & 1 ? 0.8 : -0.8; } var t = ray(W0, p[0], p[1], p[2], d[0], d[1], d[2], 0.8), m = ray.i; if (m < 0) { sum += 1; continue; } var o = m * 12, n = cross([T2[o + 4], T2[o + 5], T2[o + 6]], [T2[o + 8], T2[o + 9], T2[o + 10]]); sum += n[0] * d[0] + n[1] * d[1] + n[2] * d[2] > 0 ? 0 : t / 0.8; } return sum; };
      var p0 = [LP[q6], LP[q6 + 1], LP[q6 + 2]], s0 = air(p0); if (s0 > 2.2) { continue; } best6 = s0 + 0.4;
      [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].forEach(function (g) { var p = p0.slice(); p[a6] += g[0] * h6[a6]; p[c6] += g[1] * h6[c6]; var v = air(p); if (v > best6) { best6 = v; at6 = p; } });
      if (at6) { LP[q6] = at6[0]; LP[q6 + 1] = at6[1]; LP[q6 + 2] = at6[2]; moved++; } } });
    var r = D.rooms[0], U = r.U, F0 = r.F, at3 = function (u, v, h) { return [(U[0] * u + F0[0] * v) / 1000, (U[1] * u + F0[1] * v) / 1000, h / 1000]; }, k0 = at3(r.u0, r.v0, 0), k1 = at3(r.u1, r.v1, r.h), rlo = k0.map(function (q, z) { return Math.min(q, k1[z]) + 0.004; }), rhi = k0.map(function (q, z) { return Math.max(q, k1[z]) - 0.004; }), win = [], sun = null;
    r.win.forEach(function (w) {
      var am = (w.a0 + w.a1) / 2, bm = (w.b0 + w.b1) / 2, s = w.side, c = s === 0 ? at3(r.u0, am, bm) : s === 1 ? at3(r.u1, am, bm) : s === 2 ? at3(am, r.v0, bm) : at3(am, r.v1, bm), m = s < 2 ? at3((r.u0 + r.u1) / 2, am, bm) : at3(am, (r.v0 + r.v1) / 2, bm), nn = norm(sub(m, c)), x = norm(cross([0, 0, 1], nn)), e = w.e || (w.sun ? (OPT.sky || 17) : r.win.some(function (o) { return o.sun && o.side === s; }) ? (OPT.sky || 17) * 0.8 : (OPT.veil || 4.5));   // every window shows the open sky: beside the sunny one nearly as much, across the room less
      win.push({ c: add(c, nn, 0.03 - (w.rec || 0) / 1000), x: x.map(function (q) { return q * (w.a1 - w.a0) / 2000; }), y: [0, 0, (w.b1 - w.b0) / 2000], n: nn, e: w.sun ? (w.n ? [e * 0.955, e * 0.98, e] : [e * 0.86, e * 0.93, e]) : [e, e * 0.97, e * 0.93] });
      if (w.sun) { sun = { w: win.length - 1, d: norm(sub(w.side > 1 ? [-nn[0] * 0.75 + U[0], -nn[1] * 0.75 + U[1], 0] : [-nn[0], -nn[1], 0], [-F0[0] * (OPT.sy || 0.62), -F0[1] * (OPT.sy || 0.62), -(OPT.sz || 0.36)])), e: [0.97, 0.88, 0.74].map(function (q) { return q * (OPT.sun || 13); }) }; }
    });
    var spots = (r.spots || []).slice(0, 14).map(function (q) { return at3(q[0], q[1], r.h - 14); });
    var doors = (D.doors || []).map(function (q) { return { u: q.u, n: q.n, p: q.p ? q.p.map(function (x) { return x / 1000; }) : null, a: q.a, g: q.g, d: q.d ? q.d.map(function (x) { return x / 1000; }) : null, t: [], c: [], at: 0 }; }), doorOf = null;
    if (doors.length) {
      doorOf = new Int16Array(n); for (i = 0; i < n; i++) { var dq = DRS[ord[i]]; doorOf[i] = dq; if (dq) { doors[dq - 1].t.push(i); } }
      CH.forEach(function (c) { if (c.dr) { for (var y = 0; y < c.ny; y++) { for (var x = 0; x < c.nx; x++) { doors[c.dr - 1].c.push((c.y + y) * AW + c.x + x); } } } }); CU.forEach(function (b, k) { if (b.dr) { for (var j = 0; j < 6; j++) { doors[b.dr - 1].c.push(CY * AW + k * 6 + j); } } });
      doors.forEach(function (d) {                                          // its outline seen from the front, and its copy at rest
        var h = [-d.n[1], d.n[0], 0], b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; d.h = h; d.t.forEach(function (i) { for (var k = 0; k < 3; k++) { var o = i * 12, p = [0, 1, 2].map(function (z) { return T2[o + z] + (k ? T2[o + k * 4 + z] : 0); }), q = [dot(p, h), p[2], dot(p, d.n)]; for (var z = 0; z < 3; z++) { b[z] = Math.min(b[z], q[z]); b[z + 3] = Math.max(b[z + 3], q[z]); } } }); d.b = b;
        d.t0 = new Float32Array(d.t.length * 9); d.a0 = new Float32Array(d.t.length * 18); d.t.forEach(function (i, k) { for (var z = 0; z < 9; z++) { d.t0[k * 9 + z] = T2[i * 12 + (z / 3 | 0) * 4 + z % 3]; } for (z = 0; z < 18; z++) { d.a0[k * 18 + z] = A2[i * 44 + (z < 9 ? 0 : 24) + ((z % 9) / 3 | 0) * 4 + z % 3]; } });
      });
    }
    var pose = function (k, p) {
      var d = doors[k], R = null, m = [0, 0, 0]; d.at = p; if (d.a) { var c = Math.cos(d.g * p), s = Math.sin(d.g * p), a = d.a, v = 1 - c; R = [c + a[0] * a[0] * v, a[0] * a[1] * v - a[2] * s, a[0] * a[2] * v + a[1] * s, a[1] * a[0] * v + a[2] * s, c + a[1] * a[1] * v, a[1] * a[2] * v - a[0] * s, a[2] * a[0] * v - a[1] * s, a[2] * a[1] * v + a[0] * s, c + a[2] * a[2] * v]; } else { m = d.d.map(function (x) { return x * p; }); }
      var turn = d.turn = function (x, y, z, at, o, i) { if (!R) { o[i] = x + (at ? m[0] : 0); o[i + 1] = y + (at ? m[1] : 0); o[i + 2] = z + (at ? m[2] : 0); return; } var q = at ? d.p : [0, 0, 0]; x -= q[0]; y -= q[1]; z -= q[2]; o[i] = R[0] * x + R[1] * y + R[2] * z + q[0]; o[i + 1] = R[3] * x + R[4] * y + R[5] * z + q[1]; o[i + 2] = R[6] * x + R[7] * y + R[8] * z + q[2]; };
      for (var j = 0; j < d.t.length; j++) { var o = d.t[j] * 12, q = j * 9, A = d.t[j] * 44, w = j * 18, e; turn(d.t0[q], d.t0[q + 1], d.t0[q + 2], 1, T2, o); turn(d.t0[q + 3], d.t0[q + 4], d.t0[q + 5], 0, T2, o + 4); turn(d.t0[q + 6], d.t0[q + 7], d.t0[q + 8], 0, T2, o + 8); if (R) { for (e = 0; e < 3; e++) { turn(d.a0[w + e * 3], d.a0[w + e * 3 + 1], d.a0[w + e * 3 + 2], 0, A2, A + e * 4); turn(d.a0[w + 9 + e * 3], d.a0[w + 10 + e * 3], d.a0[w + 11 + e * 3], 0, A2, A + 24 + e * 4); } } }
    }, refit = function () {
      for (var j = NN - 1; j >= 0; j--) { var q = nodes[j], z, k; if (q[7] < 0) { var a = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (k = q[3]; k < q[3] - q[7]; k++) { for (z = 0; z < 3; z++) { var A = T2[k * 12 + z], B = A + T2[k * 12 + 4 + z], C = A + T2[k * 12 + 8 + z]; a[z] = Math.min(a[z], A, B, C); a[z + 3] = Math.max(a[z + 3], A, B, C); } } for (z = 0; z < 3; z++) { q[z] = a[z] - 1e-5; q[z + 4] = a[z + 3] + 1e-5; } } else { var l = nodes[j + 1], r = nodes[q[3]]; for (z = 0; z < 3; z++) { q[z] = Math.min(l[z], r[z]); q[z + 4] = Math.max(l[z + 4], r[z + 4]); } } } order();
    };
    return { doors: doors, doorOf: doorOf, pose: pose, refit: refit, CHD: CH, VOTE: vote, flipped: flipped, moved: moved, cy: CY, spots: spots, bulbs: (D.bulbs || []).slice(0, 8).map(function (q) { return [q[0] / 1000, q[1] / 1000, q[2] / 1000, q[3], (q[4] || 0) / 1000]; }), rlo: rlo, rhi: rhi, AW: AW, AH: AH, LP: LP, LQ: LQ, used: used, charts: CH.length, n: n, tri: T2, att: A2, nodes: N2, nn: nodes.length, mats: new Float32Array(mats), layers: layers, win: win, sun: sun, leds: leds, part: part, area: much, lo: lo, hi: hi, F: F0, room: r };
  }
  var VS = "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0,1);}";
  var FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
uniform sampler2D tN,tT,tA,tM; uniform sampler2DArray tX; uniform vec3 eye,rt,up,fw; uniform vec2 res,tanv; uniform float shift; uniform int frame;
uniform vec3 Wc[3],Wx[3],Wy[3],Wn[3],We[3]; uniform int nW,sunW,nG; uniform vec3 sunD,sunE; uniform vec4 Ga[24],Gb[24]; uniform float ledK; uniform vec3 skyK,lampK;uniform sampler2D tP,tQ,tL,tZ;uniform int bake,useL,nodeN;uniform int sunOff;uniform vec2 lens;uniform vec3 Rlo,Rhi,outK;
layout(location=0) out vec4 o0;
#ifdef GUIDE
layout(location=1) out vec4 o1;
#endif
const float PI=3.14159265;
uint sd; float rnd(){sd=sd*747796405u+2891336453u;uint w=((sd>>((sd>>28u)+4u))^sd)*277803737u;w=(w>>22u)^w;return float(w>>8u)*(1./16777216.);}
uint hs(uint x){x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}
vec3 oView(vec3 d){return vec3(atan(d.y,d.x)*.4774648,.625-d.z/max(length(d.xy),.05)*.4775,0);}
vec3 outside(vec3 p,vec3 d,float lod){vec2 a=oView(d).xy,b=oView(p+d*8.-(Rlo+Rhi)*.5).xy;a.y=clamp(a.y,.003,.997);b.y=clamp(b.y,.003,.997);vec3 c=vec3(0);
  for(int i=0;i<2;i++){float k=i==0?outK.y:outK.z;if(k<=0.)continue;vec3 f=textureLod(tX,vec3(a,outK.x+float(i)*2.),lod).rgb;vec4 n=textureLod(tX,vec3(b,outK.x+float(i)*2.+1.),lod);vec3 q=mix(f,n.rgb,n.a);if(i==0)q=mix(vec3(dot(q,vec3(.2126,.7152,.0722))),q,.60)*vec3(1.03,1.,.985);c+=k*q;}return c;}
vec4 F(sampler2D t,int i){return texelFetch(t,ivec2(i&2047,i>>11),0);}
bool shoot(vec3 o,vec3 d,float tm,bool any,out int hi,out vec3 hb){
  float t=tm;hi=-1;hb=vec3(0,0,tm);vec3 iv=1./(d+vec3(equal(d,vec3(0)))*1e-9),ad=abs(d);int ax=ad.x>ad.y?(ad.x>ad.z?0:2):(ad.y>ad.z?1:2),n=(d[ax]<0.?ax*2+1:ax*2)*nodeN,e=n+nodeN;
  for(int it=0;it<2600;it++){                                              // no stack: every box knows where to go on when it is missed; six orders, one for each way of looking
    if(n>=e)break;vec4 A=F(tN,n*2),B=F(tN,n*2+1);vec3 p=(A.xyz-o)*iv,q=(B.xyz-o)*iv,mn=min(p,q),mx=max(p,q);
    if(max(max(mn.x,mn.y),max(mn.z,0.))>min(min(mx.x,mx.y),min(mx.z,t))){n=int(A.w);continue;}
    int c=int(B.w);if(c<0){int f=(-c)>>3,k=(-c)&7;for(int i=f;i<f+k;i++){vec4 a=F(tT,i*3),e1=F(tT,i*3+1),e2=F(tT,i*3+2);
        vec3 h=cross(d,e2.xyz);float de=dot(e1.xyz,h),q1=1./de;vec3 s=o-a.xyz;float u=dot(s,h)*q1;vec3 w=cross(s,e1.xyz);float v=dot(d,w)*q1,r=dot(e2.xyz,w)*q1;
        if(abs(de)>1e-12&&u>=0.&&v>=0.&&u+v<=1.&&r>1e-5&&r<t&&!(any&&e2.w>.5)){t=r;hi=i;hb=vec3(u,v,r);if(any)n=e;}}}
    n++;}
  return hi>=0;}
void basis(vec3 n,out vec3 t,out vec3 b){float s=n.z>=0.?1.:-1.,a=-1./(s+n.z),c=n.x*n.y*a;t=vec3(1.+s*n.x*n.x*a,s*c,-s*n.x);b=vec3(c,s+n.y*n.y*a,-n.y);}
vec3 spec(vec3 n,vec3 v,vec3 l,float al,vec3 f0){vec3 h=normalize(v+l);float nh=max(dot(n,h),0.),nv=max(dot(n,v),1e-3),nl=max(dot(n,l),1e-3),a2=al*al,d=nh*nh*(a2-1.)+1.;float D=a2/(PI*d*d),k=.5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));return (f0+(1.-f0)*pow(1.-max(dot(v,h),0.),5.))*D*k;}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tZ,(i+f+.5)*(1./256.),0.).r;}
void main(){
  uvec2 px=uvec2(gl_FragCoord.xy);uint pid=hs(px.x+px.y*8192u);sd=hs(pid^hs(uint(frame)*2654435769u));float ff=float(frame);
  vec2 cp=vec2(float(pid&65535u),float(pid>>16u))/65536.;uint p2=hs(pid+77u);vec2 cq=vec2(float(p2&65535u),float(p2>>16u))/65536.;
  vec2 j=fract(cq+ff*vec2(.5545497,.3080158));j=vec2(j.x<.5?sqrt(2.*j.x)-1.:1.-sqrt(2.-2.*j.x),j.y<.5?sqrt(2.*j.y)-1.:1.-sqrt(2.-2.*j.y))*.75;
  vec2 q=((gl_FragCoord.xy+j)/res*2.-1.)*tanv;q.y+=shift;vec3 o=eye,d=fw+rt*q.x+up*q.y;if(lens.x>0.){vec2 lr=vec2(rnd(),rnd());float la=lr.x*6.2831853;vec3 of=(rt*cos(la)+up*sin(la))*sqrt(lr.y)*lens.x;vec3 fp=eye+d*lens.y;o=eye+of;d=fp-o;}d=normalize(d);
  if(bake==0&&(any(lessThan(o,Rlo))||any(greaterThan(o,Rhi)))){vec3 iv=1./(d+vec3(equal(d,vec3(0)))*1e-9),ta=(Rlo-o)*iv,tb=(Rhi-o)*iv,mn=min(ta,tb),mx=max(ta,tb);float t0=max(mn.x,max(mn.y,mn.z)),t1=min(mx.x,min(mx.y,mx.z));if(t1<=max(t0,0.)){
#ifdef GUIDE
o0=vec4(1);o1=vec4(0,0,1,50);
#else
o0=vec4(vec3(.62,.58,.52)*1.1,.4);
#endif
return;}o+=d*max(t0,0.);}
  vec3 L=vec3(0),T=vec3(1),al0=vec3(1),n0=vec3(0),S=vec3(0),ng=vec3(0,0,1),n=ng,ns=ng,col=vec3(1),vv=ng,po=o,f0=vec3(0),al=vec3(1),fr=vec3(0);float z0=0.,ro=1.,me=0.,alp=1.,cone=2.*tanv.y/res.y,dist=0.,l0=0.;bool sp=true,first=true,rough=true,bk=bake>0,gw=false;vec3 Lw=vec3(0);int solid=0,ph=0;
#ifndef GUIDE
  if(bk){ivec2 tc=ivec2(gl_FragCoord.xy);vec4 g=texelFetch(tP,tc,0);if(g.w<.5){o0=vec4(0);return;}po=g.xyz;ng=n=ns=vv=texelFetch(tQ,tc,0).xyz;d=-n;ph=1;}
#endif
  for(int it=0;it<34;it++){
    vec3 so=o,ld=d,Li=vec3(0);float far=1e3;bool go=true;
#ifndef GUIDE
    if(ph>0){so=po;go=false;
      if(ph==1){if(sunW>=0&&!(sunOff>0&&solid==0)){vec2 r=vec2(rnd(),rnd());vec3 a,bb;basis(sunD,a,bb);float an=r.x*6.2831853,ra=.0105*sqrt(r.y);ld=normalize(sunD+a*cos(an)*ra+bb*sin(an)*ra);float dn=dot(ld,-Wn[sunW]);far=dot(Wc[sunW]-po,-Wn[sunW])/dn;vec3 g=po+ld*far-Wc[sunW];go=dn>0.&&far>0.&&abs(dot(g,Wx[sunW]))<=dot(Wx[sunW],Wx[sunW])&&abs(dot(g,Wy[sunW]))<=dot(Wy[sunW],Wy[sunW]);Li=sunE;far+=.4;}}
      else if(ph==2){int i=0;float pr=1.;if(nW>1){float ws[3],su=0.;for(int k=0;k<3;k++){ws[k]=0.;if(k<nW){vec3 q=Wc[k]-po;float A=4.*length(Wx[k])*length(Wy[k]);ws[k]=We[k].g*A*(.15+max(0.,-dot(normalize(q),Wn[k])))/(dot(q,q)+A*.3)+1e-5;su+=ws[k];}}float z=rnd()*su;if(z>ws[0]){i=1;if(nW>2&&z>ws[0]+ws[1])i=2;}pr=ws[i]/su;}vec2 r=solid==0?fract(cp+ff*vec2(.7548776662,.5698402910)):vec2(rnd(),rnd());vec3 g=Wc[i]+Wx[i]*(2.*r.x-1.)+Wy[i]*(2.*r.y-1.)-po;float d2=dot(g,g);far=sqrt(d2);ld=g/far;float cl=-dot(ld,Wn[i]);go=cl>0.;Li=We[i]*cl*4.*length(Wx[i])*length(Wy[i])/((d2+.06)*pr);far-=.01;}
      else if(nG>0){float ws=0.,pw=0.;int pi=0;for(int i=0;i<24;i++){if(i>=nG)break;vec3 c=Ga[i].xyz;float hl=Ga[i].w;if(hl>9.)hl=.07;if(hl>0.)c+=Gb[i].xyz*clamp(dot(po-c,Gb[i].xyz),-hl,hl);vec3 g=c-po;float d2=dot(g,g)+.0004,w=Gb[i].w/d2*(max(dot(n,g)/sqrt(d2),0.)+.04);if(hl<0.)w*=smoothstep(.5,.85,-dot(g,Gb[i].xyz)/sqrt(d2))+.004;ws+=w;if(rnd()*ws<w){pi=i;pw=w;}}
        if(pw>0.){vec4 A=Ga[pi],B=Gb[pi];float sh=0.;if(A.w>9.){sh=A.w-10.;A.w=.07;}vec3 g;if(A.w>0.){g=A.xyz+B.xyz*(2.*rnd()-1.)*A.w-po;if(bk&&A.w<.08){float an=rnd()*6.2831853,ra=.12*sqrt(rnd());g.xy+=ra*vec2(cos(an),sin(an));}}else{float an=rnd()*6.2831853,ra=.032*sqrt(rnd());g=A.xyz+vec3(cos(an)*ra,sin(an)*ra,0)-po;}float d2=max(dot(g,g),2.5e-4);far=sqrt(d2);ld=g/far;if(A.w>0.&&A.w<.08)d2+=.05;Li=(A.w>0.?vec3(.9,.66,.42):vec3(.96,.75,.53)*smoothstep(.55,.9,-dot(ld,B.xyz)))*B.w*ws/(d2*pw);far-=A.w>0.?.012+sh:.03;go=far>0.;}}
      go=go&&dot(n,ld)>0.&&dot(ng,ld)>0.;}
#endif
    int h=-1;vec3 hb=vec3(0);bool hit=go&&shoot(so,ld,far,ph>0,h,hb);
#ifndef GUIDE
    if(ph>0){
      if(go&&!hit){vec3 br=al*(1.-fr)/PI;if(rough||ph!=2)br+=min(spec(n,vv,ld,max(alp,ph==1?.02:alp),f0),vec3(40.));S+=Li*dot(n,ld)*br;}
      if(ph<3){ph++;continue;}
      ph=0;vec3 add=T*S;S=vec3(0);if(solid>0){float q2=max(add.r,max(add.g,add.b));add*=min(1.,5./max(q2,1e-4));}L+=add;if(solid>=5)break;
    float ps=me>.5?1.:bk&&solid==0?0.:clamp(max(fr.r,max(fr.g,fr.b))*(solid==0?2.2:1.),.06,.9);
    if(rnd()<ps){vec3 a,bb;basis(n,a,bb);vec3 V=vec3(dot(vv,a),dot(vv,bb),dot(vv,n)),Vh=normalize(vec3(alp*V.xy,V.z));vec2 r=vec2(rnd(),rnd());float ph=6.2831853*r.x,z=(1.-r.y)*(1.+Vh.z)-Vh.z,si=sqrt(clamp(1.-z*z,0.,1.));vec3 H=vec3(si*cos(ph),si*sin(ph),z)+Vh;H=normalize(vec3(alp*H.xy,max(1e-6,H.z)));vec3 l=reflect(-V,H);if(l.z<=0.)break;vec3 fh=f0+(1.-f0)*pow(1.-clamp(dot(V,H),0.,1.),5.);float a2=alp*alp;T*=fh/ps*2.*l.z/(l.z+sqrt(a2+(1.-a2)*l.z*l.z));d=normalize(a*l.x+bb*l.y+n*l.z);if(dot(d,ng)<=0.)break;sp=!rough;}
    else{vec3 a,bb;basis(n,a,bb);vec2 r=solid==0?fract(cq.yx+ff*vec2(.8191725134,.6710436067)):vec2(rnd(),rnd());float ph=6.2831853*r.x,si=sqrt(r.y);d=normalize(a*si*cos(ph)+bb*si*sin(ph)+n*sqrt(1.-r.y));if(dot(d,ng)<=0.)break;T*=al*(1.-fr)/(1.-ps);sp=false;}
    o=po;solid++;
    if(solid>2){float k=min(.95,max(T.r,max(T.g,T.b)));if(rnd()>k)break;T/=k;}
      continue;}
#endif
    if(!hit){L+=T*vec3(.5,.55,.6);break;}
    vec4 t0=F(tT,h*3),t1=F(tT,h*3+1),t2=F(tT,h*3+2);int m=int(t0.w);vec4 M0=F(tM,m*3),M1=F(tM,m*3+1),M2=F(tM,m*3+2);float u=hb.x,v=hb.y,w=1.-u-v;dist+=hb.z;
    vec4 a0=F(tA,h*11),a1=F(tA,h*11+1),a2=F(tA,h*11+2),c0=F(tA,h*11+3),c1=F(tA,h*11+4),c2=F(tA,h*11+5);vec2 uv=vec2(a0.w,c0.w)*w+vec2(a1.w,c1.w)*u+vec2(a2.w,c2.w)*v;
    vec3 p=o+d*hb.z;vec3 cr=cross(t1.xyz,t2.xyz);ng=normalize(cr);n=normalize(a0.xyz*w+a1.xyz*u+a2.xyz*v);bool back=dot(ng,d)>0.;if(back){ng=-ng;n=-n;}ns=n;
    if(M1.y>2.5){if(sp)L+=T*M2.rgb*(M2.w>4.5?lampK:vec3(1));if(first){n0=n;z0=dist;}break;}
    float lod=max(0.,log2(1024.*t1.w*dist*cone/max(.15,-dot(ng,d))))-.4+(solid>0?2.:0.);
    if(M1.y>1.5){if(M2.w>6.5||outK.x<0.){if(sp)L+=T*M2.rgb*(M2.w>6.5?vec3(1):skyK)*textureLod(tX,vec3(uv,M1.z),lod).rgb;if(first){n0=n;z0=dist;}break;}
      if(!sp){if(first){n0=n;z0=dist;}break;}
      L+=T*outside(p,d,max(0.,log2(489.*cone)));if(!gw){gw=true;Lw=L;}T*=.09+.91*pow(1.-clamp(-dot(ng,d),0.,1.),5.);if(first){n0=ng;z0=dist;first=false;}if(max(T.r,max(T.g,T.b))<.004)break;d=reflect(d,ng);o=p+ng*2e-4;continue;}
    
    if(M1.y>.5){float f=.04+.96*pow(1.-clamp(abs(dot(ng,d)),0.,1.),5.);if(rnd()<f){d=reflect(d,ng);o=p+ng*2e-4;if(first){al0=vec3(1);n0=ng;z0=dist;first=false;}}else{T*=vec3(.955,.97,.972);o=p+d*2e-4;}continue;}
    col=M0.rgb*(c0.rgb*w+c1.rgb*u+c2.rgb*v);ro=M0.w;me=M1.x;
#ifndef GUIDE
    if(sp&&M2.r>0.)L+=T*M2.rgb*(c0.rgb*w+c1.rgb*u+c2.rgb*v)*max(lampK-.35,0.);
#endif

    if(M1.z>=0.){vec3 tx=textureLod(tX,vec3(uv,M1.z),lod).rgb;
      if(M2.w>.5&&M2.w<1.5){vec3 lo=(textureLod(tX,vec3(uv,M1.z),6.).rgb+textureLod(tX,vec3(uv+vec2(.031,.017),M1.z),6.).rgb+textureLod(tX,vec3(uv+vec2(-.027,.029),M1.z),6.).rgb)/3.,av=textureLod(tX,vec3(uv,M1.z),10.).rgb;tx*=mix(vec3(1),av/max(lo,vec3(.02)),.86);
        float wv=vn(uv*vec2(1.3,5.))*2.2,g1=vn(vec2(uv.x*2.1,uv.y*26.+wv)),g2=vn(vec2(uv.x*5.,uv.y*95.+wv*2.)),g3=vn(uv*vec2(.8,2.3)+7.);tx*=(1.+(g1-.5)*.26+(g2-.5)*.17*exp2(-max(lod-2.,0.))+(g3-.5)*.12);ro*=1.12-.28*g1;}
      if(M2.w>2.5&&M2.w<3.5&&solid==0)tx*=.80+.40*vn(p.xy*420.)*exp2(-max(dist*cone*200.,0.));
      if(M2.w>3.5&&solid==0)ro=mix(.10,.21,vn(p.xy*3.1)*.6+vn(p.xy*9.7)*.4);
      if(M2.w>1.5&&M2.w<2.5&&solid==0){vec2 wq=abs(ng.x)>.5?p.yz:abs(ng.y)>.5?p.xz:p.xy;float e=.004,k0=vn(wq*70.)+.5*vn(wq*160.);vec3 ta,tb;basis(ng,ta,tb);n=normalize(n-.012*(ta*(vn((wq+vec2(e,0))*70.)+.5*vn((wq+vec2(e,0))*160.)-k0)+tb*(vn((wq+vec2(0,e))*70.)+.5*vn((wq+vec2(0,e))*160.)-k0))/.3);}
      col*=tx;
      if(M1.w>0.&&solid==0){vec2 d1=vec2(a1.w,c1.w)-vec2(a0.w,c0.w),d2=vec2(a2.w,c2.w)-vec2(a0.w,c0.w);float de=d1.x*d2.y-d2.x*d1.y;if(abs(de)>1e-9){vec3 pu=(t1.xyz*d2.y-t2.xyz*d1.y)/de,pv=(t2.xyz*d1.x-t1.xyz*d2.x)/de;float e=exp2(max(lod,0.))/1024.,h0=sqrt(lum(tx)),hu=sqrt(lum(textureLod(tX,vec3(uv+vec2(e,0),M1.z),lod).rgb)),hv=sqrt(lum(textureLod(tX,vec3(uv+vec2(0,e),M1.z),lod).rgb));
        n=normalize(n-M1.w*((hu-h0)/e*pu/dot(pu,pu)+(hv-h0)/e*pv/dot(pv,pv)));ro=clamp(ro*(1.25-.5*h0),.05,1.);}}}
    if(solid==0&&!back){float A2=length(cr);const float R=.0022;vec3 el=vec3(v*A2/length(t1.xyz),w*A2/length(t2.xyz-t1.xyz),u*A2/length(t2.xyz));      // the edge of a board is a little round and catches the light
      for(int k=0;k<3;k++){if(el[k]<R){vec4 en=F(tA,h*11+6+k);if(en.w>.5){float g=1.-el[k]/R;n=normalize(mix(n,en.xyz,g));}}}}
    vec4 k0=F(tA,h*11+9),k1=F(tA,h*11+10);
    if(useL>0&&solid>0&&k1.z>=0.&&me<.5){vec2 lc=k0.xy*w+k0.zw*u+k1.xy*v;vec4 e=texelFetch(tL,ivec2(floor(lc+vec2(rnd(),rnd())*.998-.499)),0);if(e.a>0.){vec3 z=T*col*e.rgb;float q3=max(z.r,max(z.g,z.b));L+=z*min(1.,6./max(q3,1e-4));break;}}
    if(dot(n,d)>-.02)n=normalize(n+ng*(.03+dot(n,d)));float cv=max(-dot(n,d),1e-3);
    alp=max(ro*ro,.0025);f0=mix(vec3(.042),col,me);al=col*(1.-me);fr=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-cv,5.);
    if(first){al0=mix(max(al,vec3(.03)),vec3(.9),me);n0=ns;z0=dist;first=false;}
#ifdef GUIDE
    break;
#endif
    vv=-d;po=p+ng*2e-4;rough=ro>.2;ph=1;
  }
  if(gw)L=Lw+min(L-Lw,vec3(outK.y>0.?.35:.17));
  if(!(L.r>=0.&&L.g>=0.&&L.b>=0.&&L.r+L.g+L.b<1e5))L=vec3(0);l0=lum(L/max(al0,vec3(.03)));
#ifdef GUIDE
  o0=vec4(al0,1);o1=vec4(n0,z0);
#else
  o0=vec4(L,bk?1.:l0*l0);
#endif
}`;
  var QV = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D tT,tA,tM;uniform vec3 eye,rt,up,fw;uniform vec2 tanv;uniform float shift,glass,mir;
centroid out vec3 vp,vn0,vc;centroid out vec2 vuv,vl;flat out ivec3 vk;flat out vec3 vg;vec4 F(sampler2D t,int i){return texelFetch(t,ivec2(i&2047,i>>11),0);}
void main(){int h=gl_VertexID/3,k=gl_VertexID-h*3;vec4 a=F(tT,h*3),e1=F(tT,h*3+1),e2=F(tT,h*3+2);float g=F(tM,int(a.w)*3+1).y;bool gl=g>.5&&g<1.5;if(gl!=(glass>.5)){gl_Position=vec4(2,2,2,1);return;}
  vp=a.xyz+(k==1?e1.xyz:k==2?e2.xyz:vec3(0));vec4 n=F(tA,h*11+k),c=F(tA,h*11+3+k),k0=F(tA,h*11+9),k1=F(tA,h*11+10);vn0=n.xyz;vuv=vec2(n.w,c.w);vc=c.rgb;vl=k==0?k0.xy:k==1?k0.zw:k1.xy;vk=ivec3(int(a.w),int(k1.z),int(k1.w));vg=normalize(cross(e1.xyz,e2.xyz));
  vec3 r=vp-eye;r.z*=mir;float z=dot(r,fw);gl_Position=vec4(dot(r,rt)/tanv.x,(dot(r,up)-shift*z)/tanv.y,z*1.002-.06,z);}`;
  var SV = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D tT;uniform vec3 sC,sX,sY,sN,sD;vec4 F(sampler2D t,int i){return texelFetch(t,ivec2(i&2047,i>>11),0);}
void main(){int h=gl_VertexID/3,k=gl_VertexID-h*3;vec4 a=F(tT,h*3),e1=F(tT,h*3+1),e2=F(tT,h*3+2);if(e2.w>.5){gl_Position=vec4(2,2,2,1);return;}vec3 p=a.xyz+(k==1?e1.xyz:k==2?e2.xyz:vec3(0));float t=dot(p-sC,sN)/dot(sD,-sN);vec3 g=p+sD*t-sC;gl_Position=vec4(dot(g,sX)/dot(sX,sX),dot(g,sY)/dot(sY,sY),(t+.4)/8.-1.,1);}`, SF = `#version 300 es
precision highp float;void main(){}`;
  var SUN = `uniform highp sampler2DShadow tD;uniform highp sampler2D tE;uniform vec3 sC,sX,sY,sN,sD,sunC;uniform float sunR;
float sunAt(vec3 p,vec3 ng,float cs,float rot){float dn=dot(sD,-sN),nl=dot(ng,sD);if(cs<=0.||nl<=.004)return 0.;p+=ng*.0025;float T=dot(p-sC,sN)/dn;if(T<=0.)return 0.;vec3 g=p+sD*T-sC;float lx=length(sX),ly=length(sY);vec3 x=sX/lx,y=sY/ly;vec2 c=vec2(dot(g,x),dot(g,y)),h=vec2(lx,ly);float R=max(sunR,.0105*T);if(any(greaterThan(abs(c),h+R)))return 0.;
  vec2 sl=clamp(vec2(dot(ng,x),dot(ng,y))/max(nl,.05),-9.,9.);float z=(T+.4)/16.-.00012,s=0.,m=0.,ca=cos(rot),sa=sin(rot);mat2 M=mat2(ca,sa,-sa,ca);
  for(int i=0;i<9;i++){float f=float(i)+.5,an=f*2.39996323;vec2 o=M*vec2(cos(an),sin(an))*sqrt(f/9.)*R,q=(c+o)/h;if(any(greaterThan(abs(q),vec2(1))))continue;float w=textureLod(tE,q*.5+.5,0.).r;if(w<z+dot(o,sl)/16.-.0002){s+=w;m++;}}
  float D=m>0.?(z-s/m)*16.:0.,r=max(sunR,clamp(.0105*D,.0012,R)),v=0.;vec2 e=max(vec2(.0105*T),vec2(sunR)),k=smoothstep(-e,e,h-abs(c));if(m==0.)return cs*k.x*k.y;
  for(int i=0;i<20;i++){float f=float(i)+.5,an=f*2.39996323;vec2 o=M*vec2(cos(an),sin(an))*sqrt(f/20.)*r,q=clamp((c+o)/h,-.9995,.9995);v+=textureLod(tD,vec3(q*.5+.5,z+dot(o,sl)/16.),0.);}
  return cs*k.x*k.y*v/20.;}
`;
  var QF = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;uniform sampler2D tM,tL,tZ;uniform sampler2DArray tX;uniform vec3 eye,Rlo,Rhi,skyK,lampK,room;uniform vec3 Wc[3],Wx[3],Wy[3],Wn[3],We[3];uniform int nW,cy;uniform float glass,mir;uniform sampler2D tR;uniform vec2 px;uniform samplerCube tK;uniform vec3 P0;uniform float cube,ks;uniform vec3 outK;
centroid in vec3 vp,vn0,vc;centroid in vec2 vuv,vl;flat in ivec3 vk;flat in vec3 vg;out vec4 o;
${SUN}float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tZ,(i+f+.5)*(1./256.),0.).r;}
vec3 oView(vec3 d){return vec3(atan(d.y,d.x)*.4774648,.625-d.z/max(length(d.xy),.05)*.4775,0);}
vec3 outside(vec3 p,vec3 d,float lod){vec2 a=oView(d).xy,b=oView(p+d*8.-(Rlo+Rhi)*.5).xy;a.y=clamp(a.y,.003,.997);b.y=clamp(b.y,.003,.997);vec3 c=vec3(0);
  for(int i=0;i<2;i++){float k=i==0?outK.y:outK.z;if(k<=0.)continue;vec3 f=textureLod(tX,vec3(a,outK.x+float(i)*2.),lod).rgb;vec4 n=textureLod(tX,vec3(b,outK.x+float(i)*2.+1.),lod);vec3 q=mix(f,n.rgb,n.a);if(i==0)q=mix(vec3(dot(q,vec3(.2126,.7152,.0722))),q,.60)*vec3(1.03,1.,.985);c+=k*q;}return c;}
vec4 C(int i,int j){return texelFetch(tL,ivec2(i,j),0);}
vec3 far(vec3 p,vec3 d,float ro){vec3 L=room*mix(.22,1.15,smoothstep(-.55,.5,d.z))*(1.-.35*smoothstep(.25,.0,abs(d.z-.12)));for(int i=0;i<nW;i++){float dn=-dot(d,Wn[i]);if(dn<=0.)continue;float t=dot(p-Wc[i],Wn[i])/dn;vec3 g=p+d*t-Wc[i];float ax=length(Wx[i]),ay=length(Wy[i]),e=.03+ro*t*1.1;vec2 q=vec2(abs(dot(g,Wx[i]))/ax-ax,abs(dot(g,Wy[i]))/ay-ay);float k=smoothstep(e,-e,q.x)*smoothstep(e,-e,q.y);L=mix(L,We[i]*.32,k);}return L;}
#define AL (mir<0.?vp.z:cube>.5?length(vp-eye):0.)
vec3 all_(vec3 p,vec3 d,float al){vec3 e=(step(0.,d)*2.-1.)*max(abs(d),vec3(1e-4)),t3=max((Rlo-p)/e,(Rhi-p)/e);float tb=max(.02,min(t3.x,min(t3.y,t3.z))),t=tb,lod=max(0.,log2(al*ks));
  if(al<.1){float a=.04;for(int i=1;i<=12;i++){float f=float(i)/12.,b=.04+(tb-.04)*f*sqrt(f);vec3 q=p+d*b-P0;float g=length(q)-textureLod(tK,q,1.).a;if(g>.03+.02*b){float x=a,y=b;for(int k=0;k<4;k++){float m=(x+y)*.5;vec3 h=p+d*m-P0;if(length(h)-textureLod(tK,h,1.).a>.02)y=m;else x=m;}t=y;break;}a=b;}}
  return min(textureLod(tK,p+d*t-P0,lod).rgb,vec3(14));}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){if(mir<0.&&vp.z<.004)discard;int mi=vk.x*3;vec4 M0=texelFetch(tM,ivec2(mi&2047,mi>>11),0),M1=texelFetch(tM,ivec2((mi+1)&2047,(mi+1)>>11),0),M2=texelFetch(tM,ivec2((mi+2)&2047,(mi+2)>>11),0);vec3 d=normalize(vp-eye),ng=vg,n=normalize(vn0);if(dot(ng,d)>0.){ng=-ng;n=-n;}
  if(glass>.5){float f=.04+.96*pow(1.-abs(dot(ng,d)),5.);o=vec4((ks>0.?all_(vp,reflect(d,ng),.0005):far(vp,reflect(d,ng),.02))*f,(1.-f)*.93);return;}
  if(M1.y>2.5){o=vec4(M2.rgb*(M2.w>4.5?lampK:vec3(1)),AL);return;}
  vec3 tx=M1.z>=0.?texture(tX,vec3(vuv,M1.z)).rgb:vec3(1);if(M1.y>1.5){if(M2.w>6.5||outK.x<0.){o=vec4(M2.rgb*(M2.w>6.5?vec3(1):skyK)*tx,AL);return;}vec3 c=outside(vp,d,max(0.,log2(489.*length(fwidth(d)))));if(cube<.5)c+=(.09+.91*pow(1.-abs(dot(ng,d)),5.))*min(ks>0.?all_(vp,reflect(d,ng),.045):far(vp,reflect(d,ng),.02),vec3(outK.y>0.?3.5:1.8));o=vec4(c,AL);return;}
  vec3 col=M0.rgb*vc;float ro=M0.w,me=M1.x;
  if(M2.w>.5&&M2.w<1.5){vec3 lo=(textureLod(tX,vec3(vuv,M1.z),6.).rgb+textureLod(tX,vec3(vuv+vec2(.031,.017),M1.z),6.).rgb+textureLod(tX,vec3(vuv+vec2(-.027,.029),M1.z),6.).rgb)/3.,av=textureLod(tX,vec3(vuv,M1.z),10.).rgb;tx*=mix(vec3(1),av/max(lo,vec3(.02)),.86);float wv=vn(vuv*vec2(1.3,5.))*2.2,g1=vn(vec2(vuv.x*2.1,vuv.y*26.+wv)),g3=vn(vuv*vec2(.8,2.3)+7.);tx*=1.+(g1-.5)*.26+(g3-.5)*.12;}
  col*=tx;vec3 e=room;if(vk.y>=0){vec2 q=vl-.5,b=floor(q),f=q-b;ivec2 i=ivec2(b);vec4 z=mix(mix(C(i.x,i.y),C(i.x+1,i.y),f.x),mix(C(i.x,i.y+1),C(i.x+1,i.y+1),f.x),f.y);e=z.rgb/max(z.a,1e-3);}
  else if(vk.z>0){int b=(vk.z-1)*6;vec3 w=n*n;e=vec3(0);for(int a=0;a<3;a++){int i=b+a*2+(n[a]<0.?1:0);e+=w[a]*C(i&511,cy+(i>>9)).rgb;}if(M2.w>5.5){vec3 s=vec3(0);for(int a=0;a<6;a++)s+=C((b+a)&511,cy+((b+a)>>9)).rgb/6.;e=mix(e,s,.7);}}
  if(sunC.r>0.){float rot=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*2.4;e+=sunC*sunAt(vp,ng,dot(n,sD),rot);if(M2.w>5.5&&M2.w<6.5&&dot(ng,sD)<0.)e+=sunC*.2*sunAt(vp,-ng,-dot(n,sD),rot);}
  float cv=max(-dot(n,d),1e-3);vec3 f0=mix(vec3(.042),col,me),fr=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-cv,5.);float on=max(0.,1.-ro*1.6);vec3 rf;
  if(ks>0.&&(me>.5||ro<.8)){vec4 r=ro*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a4=min(r.x*r.x,exp2(-9.28*cv))*r.x+r.y;fr=f0*(-1.04*a4+r.z)+(1.04*a4+r.w);on=1.;rf=all_(vp,reflect(d,n),ro*ro)*mix(1.,clamp(1.25*lum(e)/max(lum(textureLod(tK,n,20.).rgb),1e-4),0.,1.),smoothstep(.02,.25,ro));}
  else rf=far(vp,reflect(d,n),ro*ro);
  if(M2.w>3.5&&M2.w<4.5&&mir>0.&&px.x>0.&&vp.z<.02){float r1=mix(.10,.21,vn(vp.xy*3.1)*.6+vn(vp.xy*9.7)*.4);vec2 uv=gl_FragCoord.xy*px;float hgt=min(textureLod(tR,uv,2.5).a,textureLod(tR,uv+vec2(0,-px.y*14.),3.).a),l0=length(vp-eye),sp=clamp(r1*r1*2.6*hgt/max(l0+hgt,.1)/length(px)*.9,1.,90.),lo=max(0.,log2(sp)-1.6);vec3 c=vec3(0);float w=0.,rt=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2831853;for(int i=0;i<10;i++){float f=float(i)+.5,an=f*2.39996323+rt;vec2 q=vec2(cos(an),sin(an)*1.9)*sqrt(f/10.)*sp*px;vec4 g=textureLod(tR,uv+q,lo);g.rgb=min(g.rgb,vec3(9.));c+=g.rgb;w++;}rf=c/w;fr=f0+(max(vec3(1.-r1),f0)-f0)*pow(1.-cv,5.);o=vec4(col*e+fr*rf,0);return;}
  o=vec4(col*(1.-me)*e+fr*rf*(me>.5?1.:on)+M2.rgb*vc*max(lampK-.35,0.),AL);}`;
  var SA = `#version 300 es
precision highp float;precision highp int;uniform sampler2D tC,tP,tQ;out vec4 o;
${SUN}void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(tC,i,0),p=texelFetch(tP,i,0);vec3 n=texelFetch(tQ,i,0).xyz;o=c;if(p.w>.5)o.rgb+=sunC*sunAt(p.xyz,n,dot(n,sD),0.);}`;
  var FG = FS.replace("#version 300 es", "#version 300 es\n#define GUIDE");
  var AT = `#version 300 es
precision highp float;uniform sampler2D tC,tA,tG;uniform int st;uniform float inv,ig,pass0,k;out vec4 o;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),sz=textureSize(tC,0);vec4 c=texelFetch(tC,p,0);vec4 g=texelFetch(tG,p,0)*ig;
  if(pass0>.5){vec4 a=vec4(texelFetch(tA,p,0).rgb*ig,c.a*inv);vec3 r=c.rgb*inv/max(a.rgb,vec3(.03));float l=lum(r),m1=0.,m2=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;ivec2 q=clamp(p+ivec2(x,y),ivec2(0),sz-1);float e=lum(texelFetch(tC,q,0).rgb*inv/max(texelFetch(tA,q,0).rgb*ig,vec3(.03)));if(e>m1){m2=m1;m1=e;}else m2=max(m2,e);}if(l>m2){r*=m2/max(l,1e-4);l=m2;}o=vec4(r,max(0.,a.a-l*l)*inv);return;}
  float l=lum(c.rgb),var=0.,vw=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.);var+=w*texelFetch(tC,clamp(p+ivec2(x,y),ivec2(0),sz-1),0).a;vw+=w;}float s=k*sqrt(var/vw)+1e-4;
  vec3 n=normalize(g.xyz+1e-6);vec3 a0=texelFetch(tA,p,0).rgb*ig;vec4 S=vec4(0);float W=0.;const float K[3]=float[3](.375,.25,.0625);
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 q=p+ivec2(x,y)*st;if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,sz)))continue;vec4 d=texelFetch(tC,q,0),h=texelFetch(tG,q,0)*ig;
    float w=K[abs(x)]*K[abs(y)]*pow(max(0.,dot(n,normalize(h.xyz+1e-6))),90.)*exp(-abs(g.w-h.w)/(.012*g.w*float(st)*.5+.004))*exp(-abs(lum(d.rgb)-l)/s);S+=vec4(d.rgb*w,d.a*w*w);W+=w;}
  o=W>1e-6?vec4(S.rgb/W,S.a/(W*W)):c;}`;
  var SH = `#version 300 es
precision highp float;uniform sampler2D tC,tA;uniform float inv,ig,ex,raw;uniform sampler2D tB;uniform vec3 wb;out vec4 o;
vec3 tone(vec3 c){float x=min(c.r,min(c.g,c.b)),f=x<.02?x-25.*x*x:.01;c-=f;float p=max(c.r,max(c.g,c.b)),s=.48;if(p<s)return c;float d=1.-s,q=1.-d*d/(p+d-s);c*=q/p;return mix(c,vec3(q),1.-1./(.16*(p-q)+1.));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(tC,p,0).rgb;if(raw>.5)c*=inv;else c*=max(texelFetch(tA,p,0).rgb*ig,vec3(.03));
  vec2 uv=gl_FragCoord.xy/vec2(textureSize(tC,0));vec3 gl=vec3(0);float gw=0.;for(int i=1;i<6;i++){float f=float(i),w=1./f;gl+=textureLod(tB,uv,f+.5).rgb*w;gw+=w;}c=(c*ex+gl/gw*.55)*wb;vec2 vq=uv-.5;c*=1.-.42*dot(vq,vq);c=tone(max(c,0.));c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(.41667))-.055,step(.0031308,c));float l=max(.004,dot(c,vec3(.2126,.7152,.0722)));c=min(c*(mix(l,l*l*(3.-2.*l),.38)/l),vec3(1));o=vec4(c,1);}`;
  function warm(gl, done, see) {                                            // see: only for looking, the light is already known
    var FS1 = see ? FS.replace("uniform int bake,useL,nodeN;", "const int bake=0;uniform int useL,nodeN;") : FS;
    var ext = gl.getExtension("KHR_parallel_shader_compile"), p = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS1]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(p, s); }); gl.linkProgram(p);
    (function wait() { if (ext && !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)) { setTimeout(wait, 60); return; } done(p); })();
  }
  function middle(S) { var b = null, m = -1, lo = S.rlo, hi = S.rhi, z = Math.min(1.25, hi[2] * 0.5); for (var i = 1; i < 10; i++) { for (var j = 1; j < 10; j++) { var x = lo[0] + (hi[0] - lo[0]) * i / 10, y = lo[1] + (hi[1] - lo[1]) * j / 10, f = 9; for (var k = 0; k < 12; k++) { f = Math.min(f, ray(S, x, y, z, Math.cos(k * 0.5236), Math.sin(k * 0.5236), 0, 9)); } if (f > m) { m = f; b = [x, y, z]; } } } return b; }
  function start(cv, S, V, made) {
    var KT = null, kids = 0, gl = cv.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }); if (!gl || !gl.getExtension("EXT_color_buffer_float")) { throw new Error("no float targets"); } var fb = gl.getExtension("EXT_float_blend"); gl.getExtension("OES_texture_float_linear");
    var W = cv.width, H = cv.height, fmt = gl.RGBA16F; if (fb) { var t9 = gl.createTexture(), f9 = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t9); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 4, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f9); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t9, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) { fmt = gl.RGBA32F; } }
    var prog = function (fs, vs) { var C = gl.kk || (gl.kk = {}); if (C[fs]) { return C[fs]; } var p = fs === FS && made ? made : gl.createProgram(); if (p !== made) { [[gl.VERTEX_SHADER, vs || VS], [gl.FRAGMENT_SHADER, fs]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); gl.attachShader(p, s); }); gl.linkProgram(p); } if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { throw new Error("shader: " + gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(function (s) { return gl.getShaderInfoLog(s); }).join(" ")); } var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i).name; u[a.replace("[0]", "")] = gl.getUniformLocation(p, a); } C[fs] = { p: p, u: u }; return C[fs]; };
    var data = function (a, w) { w = w || 2048; var t = gl.createTexture(), n = a.length / 4, h = Math.ceil(n / w), b = new Float32Array(w * h * 4); b.set(a); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, b); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
    var target = function (n, W, H) { var f = gl.createFramebuffer(), t = []; gl.bindFramebuffer(gl.FRAMEBUFFER, f); for (var i = 0; i < n; i++) { var x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0); t.push(x); } gl.drawBuffers(t.map(function (_, i) { return gl.COLOR_ATTACHMENT0 + i; })); return { f: f, t: t }; };
    var tn = data(S.nodes), tt = data(S.tri), ta = data(S.att), tm = data(S.mats), tp = data(S.LP, S.AW), tq = data(S.LQ, S.AW), tz = (function () { var t = gl.createTexture(), b = new Uint8Array(65536 * 4), x = 1234567; for (var i = 0; i < b.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; b[i] = x & 255; } gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; })(), tx = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.SRGB8_ALPHA8, 1024, 1024, S.layers.length + 7);
    S.layers.forEach(function (im, i) { var c = document.createElement("canvas"); c.width = c.height = 1024; var x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, 1024, 1024); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 1024, 1024, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); });
    var OUT = window.OUTSIDE && window.OUTSIDE.made; if (OUT) { OUT.forEach(function (c, i) { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, S.layers.length + 3 + i, 1024, 1024, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); }); } var meter = 0; var outK = function (t) { return OUT ? [S.layers.length + 3, (meter ? 2.3 : window.PT.outD || 6) * Math.pow(1 - t, 1.6), 1.7 * Math.pow(t, 0.8)] : [-1, 0, 0]; };
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
    var t0 = performance.now(), P = V.later && !(gl.kk && gl.kk[FS]) ? null : prog(FS), PA = prog(AT), PS = prog(SH), PQ = null, QT = null, PN = prog(`#version 300 es
precision highp float;uniform sampler2D tC;out vec4 o;void main(){vec4 c=texelFetch(tC,ivec2(gl_FragCoord.xy),0);o=c.a>0.?vec4(c.rgb/c.a,1):vec4(0);}`), store = [target(1, S.AW, S.AH), target(1, S.AW, S.AH)], PB = prog(`#version 300 es
precision highp float;uniform sampler2D tC,tA;uniform float ig,ex,raw;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*2.;vec3 s=vec3(0);for(int y=0;y<2;y++)for(int x=0;x<2;x++){ivec2 p=min(ivec2(u)+ivec2(x,y),textureSize(tC,0)-1);vec3 c=texelFetch(tC,p,0).rgb*(raw>.5?vec3(1):max(texelFetch(tA,p,0).rgb*ig,vec3(.03)))*ex;s+=min(max(c-1.05,0.),vec3(6))*.25;}o=vec4(s,1);}`), BL, acc, gui, q0, q1, NG = 16, G = null, la = target(1, S.AW, S.AH), lb = target(1, S.AW, S.AH), lit = 0, litN = 0, PSU = null, PSA = null, SM = null, n = 0, rows = 32, api, ex = V.ex || 0; gl.bindVertexArray(gl.createVertexArray());
    var alloc = function () { [acc, gui, q0, q1, BL].forEach(function (x) { if (x) { gl.deleteFramebuffer(x.f); [].concat(x.t).forEach(function (t) { gl.deleteTexture(t); }); } }); BL = (function () { var t = gl.createTexture(), f = gl.createFramebuffer(), w = W >> 1, h = H >> 1; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA16F, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t: t, f: f, w: w, h: h }; })(); acc = target(1, W, H); gui = target(2, W, H); q0 = target(1, W, H); q1 = target(1, W, H); }; alloc();
    var rowsUp = function (t, a, per, list) { var w = 2048, mark = {}, L; list.forEach(function (i) { var r0 = Math.floor(i * per / w), r1 = Math.floor((i * per + per - 1) / w); mark[r0] = mark[r1] = 1; }); L = Object.keys(mark).map(Number).sort(function (x, y) { return x - y; }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); for (var k = 0; k < L.length;) { var e = k; while (e + 1 < L.length && L[e + 1] <= L[e] + 2) { e++; } var y0 = L[k], n0 = L[e] - y0 + 1, b = a.subarray(y0 * w * 4, Math.min(a.length, (y0 + n0) * w * 4)); if (b.length < n0 * w * 4) { var c = new Float32Array(n0 * w * 4); c.set(b); b = c; } gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y0, w, n0, gl.RGBA, gl.FLOAT, b); k = e + 1; } };
    var sunSet = function (p, soft) { var w = S.win[S.sun.w], a = p.u, z = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS) > 14 ? 12 : 8; gl.uniform3fv(a.sC, w.c); gl.uniform3fv(a.sX, w.x); gl.uniform3fv(a.sY, w.y); gl.uniform3fv(a.sN, w.n); gl.uniform3fv(a.sD, S.sun.d); if (!a.tD) { return; } gl.uniform1f(a.sunR, soft); gl.activeTexture(gl.TEXTURE0 + z); gl.bindTexture(gl.TEXTURE_2D, SM.t); gl.bindSampler(z, SM.a); gl.uniform1i(a.tD, z); gl.activeTexture(gl.TEXTURE0 + z + 1); gl.bindTexture(gl.TEXTURE_2D, SM.t); gl.bindSampler(z + 1, SM.b); gl.uniform1i(a.tE, z + 1); };
    var sunMap = function () {
      if ((SM && !SM.old) || !S.sun) { return; } if (SM) { var o9 = SM; SM = null; gl.deleteTexture(o9.t); gl.deleteFramebuffer(o9.f); gl.deleteSampler(o9.a); gl.deleteSampler(o9.b); } var N = 2048, t = gl.createTexture(), f = gl.createFramebuffer(), smp = function (cmp) { var s = gl.createSampler(), k = cmp ? gl.LINEAR : gl.NEAREST; gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, k); gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, k); gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (cmp) { gl.samplerParameteri(s, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(s, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); } return s; };
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT32F, N, N); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]);
      SM = { t: t, f: f, a: smp(true), b: smp(false) }; PSU = PSU || prog(SF, SV); gl.useProgram(PSU.p); bind(PSU, [["tT", tt]]); sunSet(PSU); gl.viewport(0, 0, N, N); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, S.n * 3); gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    var withSun = function (src, dst, t) { api.lv = (api.lv || 0) + 1; litN = src.t[0]; lit = litN; if (!S.sun || t >= 1) { return; } sunMap(); PSA = PSA || prog(SA); gl.useProgram(PSA.p); bind(PSA, [["tC", src.t[0]], ["tP", tp], ["tQ", tq]]); sunSet(PSA, 0.028); gl.uniform3fv(PSA.u.sunC, S.sun.e.map(function (q) { return q * (1 - t) / Math.PI; })); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, S.AW, S.AH); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); lit = dst.t[0]; };
    var bind = function (p, l) { l.forEach(function (q, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(q[2] || gl.TEXTURE_2D, q[1]); gl.uniform1i(p.u[q[0]], i); }); }, flat = function (k) { return new Float32Array([].concat.apply([], S.win.map(function (w) { return w[k]; }))); };
    var u, px = new Float32Array(4), wide = function (v) { [P, G].forEach(function (p) { var u = p.u; gl.useProgram(p.p); gl.uniform3fv(u.eye, v.eye); gl.uniform3fv(u.rt, v.rt); gl.uniform3fv(u.up, v.up); gl.uniform3fv(u.fw, v.fw); gl.uniform2f(u.tanv, v.tan, v.tan * H / W); gl.uniform1f(u.shift, v.shift || 0); gl.uniform2f(u.lens, v.lens || 0, v.focus || 4); gl.uniform2f(u.res, W, H); }); }, wipe = function () { gl.clearColor(0, 0, 0, 0); [acc, gui].forEach(function (x) { gl.bindFramebuffer(gl.FRAMEBUFFER, x.f); gl.clear(gl.COLOR_BUFFER_BIT); }); n = 0; api.y = 0; };
    var init = function () { u = P.u; if (!G) { G = prog(FG); } wide(V); gl.useProgram(G.p); gl.uniform3fv(G.u.Rlo, S.rlo); gl.uniform3fv(G.u.Rhi, S.rhi); gl.uniform1i(G.u.nodeN, S.nn); gl.useProgram(P.p);
    [["Wc", "c"], ["Wx", "x"], ["Wy", "y"], ["Wn", "n"], ["We", "e"]].forEach(function (q) { gl.uniform3fv(u[q[0]], flat(q[1])); }); gl.uniform3fv(u.Rlo, S.rlo); gl.uniform3fv(u.Rhi, S.rhi); gl.uniform3fv(u.outK, outK(api.md ? api.md.t : 0)); gl.uniform1i(u.nW, S.win.length); gl.uniform1i(u.nodeN, S.nn); gl.uniform1i(u.sunW, S.sun ? S.sun.w : -1); if (S.sun) { gl.uniform3fv(u.sunD, S.sun.d); gl.uniform3fv(u.sunE, S.sun.e); } gl.uniform1i(u.bake, 0); gl.uniform1i(u.useL, lit ? 1 : 0); };
    var mix = function (a, b, t) { return a.map(function (q, i) { return q * (1 - t) + b[i] * t; }); }, ga = [], g0 = [], g1 = [], nl;
    var big = S.leds.slice().sort(function (a, b) { return len(sub(b[1], b[0])) - len(sub(a[1], a[0])); }), nS = Math.min(14, S.spots.length); big.slice(0, 24 - Math.min(nS, 8) - S.bulbs.length).forEach(function (b) { var d0 = sub(b[1], b[0]), z = d0[0] > d0[1] ? (d0[0] > d0[2] ? 0 : 2) : (d0[1] > d0[2] ? 1 : 2), d = [0, 0, 0]; d[z] = 1; ga.push((b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, (b[0][2] + b[1][2]) / 2, d0[z] / 2); g0.push(d[0], d[1], d[2], d0[z] * b[2] * (V.led === undefined ? 0.42 : V.led)); g1.push(d[0], d[1], d[2], d0[z] * b[2] * (V.ledE || 1)); }); nl = ga.length / 4; S.bulbs.forEach(function (p) { ga.push(p[0], p[1], p[2], p[4] ? 10 + p[4] : 0.035); g0.push(0, 0, 1, 0); g1.push(0, 0, 1, p[3]); });
    S.spots.slice(0, 24 - ga.length / 4).forEach(function (p) { ga.push(p[0], p[1], p[2], -1); g0.push(0, 0, -1, 0); g1.push(0, 0, -1, V.spotE || 4.5); });
    var DAY = { We: [].concat.apply([], S.win.map(function (w) { return w.e; })), sun: S.sun ? S.sun.e : [0, 0, 0], sky: [1, 1, 1], lamp: [0.35, 0.35, 0.35], room: [1.0, 0.94, 0.86] }, EVE = { We: [].concat.apply([], S.win.map(function (w, i) { return S.sun && i === S.sun.w ? mix(w.e, [0.20, 0.30, 0.52], 0.85) : mix(w.e.map(function (q) { return Math.min(q, 3); }), [0.05, 0.07, 0.11], 0.85); })), sun: [0, 0, 0], sky: [0.026, 0.040, 0.076], lamp: [1.9, 1.55, 1.1], room: [0.55, 0.45, 0.33] };
    var mood = function (t) {                                               // 0 = day, 1 = evening
      var m = { t: t }; Object.keys(DAY).forEach(function (k) { m[k] = mix(DAY[k], EVE[k], t); }); api.md = m; if (!P) { return; }
      gl.useProgram(P.p); gl.uniform1i(u.nG, t > 0 ? ga.length / 4 : nl); if (ga.length) { gl.uniform4fv(u.Ga, new Float32Array(ga)); gl.uniform4fv(u.Gb, new Float32Array(mix(g0, g1, t))); } gl.uniform3fv(u.We, m.We); if (S.sun) { gl.uniform3fv(u.sunE, m.sun); } gl.uniform3fv(u.skyK, m.sky); gl.uniform3fv(u.outK, outK(t)); gl.uniform3fv(u.lampK, m.lamp);
    };
    var SRC = [["tN", tn], ["tT", tt], ["tA", ta], ["tM", tm], ["tX", tx, gl.TEXTURE_2D_ARRAY], ["tP", tp], ["tQ", tq], null, ["tZ", tz]], strip = function (y, r) {
      [G, P].forEach(function (p, i) { if (!i && n >= NG) { return; } gl.useProgram(p.p); SRC[7] = ["tL", lit || lb.t[0]]; bind(p, SRC.filter(function (q) { return p.u[q[0]]; })); gl.uniform1i(p.u.frame, n); gl.bindFramebuffer(gl.FRAMEBUFFER, i ? acc.f : gui.f); gl.scissor(0, y, W, r); gl.drawArrays(gl.TRIANGLES, 0, 3); });
      gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, y, 1, 1, gl.RGBA, gl.FLOAT, px);
    }, open = function () { gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.SCISSOR_TEST); }, shut = function () { gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); };
    api = { free: function () { [tn, tt, ta, tm, tp, tq, tz, tx].forEach(function (t) { gl.deleteTexture(t); }); [acc, gui, q0, q1, BL, la, lb, store[0], store[1]].forEach(function (x) { gl.deleteFramebuffer(x.f); [].concat(x.t).forEach(function (t) { gl.deleteTexture(t); }); }); if (QT) { QT.free(); } if (KT) { gl.deleteTexture(KT.t); gl.deleteRenderbuffer(KT.d); gl.deleteFramebuffer(KT.f); } if (SM) { gl.deleteTexture(SM.t); gl.deleteFramebuffer(SM.f); gl.deleteSampler(SM.a); gl.deleteSampler(SM.b); for (var z = 0; z < 16; z++) { gl.bindSampler(z, null); } } },
      mood: mood, traces: function () { return !!P; }, use: function (p) { made = p; P = prog(FS); init(); mood(api.md.t); },
      size: function (w, h) { if (w === W && h === H) { return; } W = cv.width = w; H = cv.height = h; alloc(); rows = 32; if (QT) { QT.free(); QT = null; } if (P) { gl.useProgram(P.p); gl.uniform2f(u.res, W, H); wide(V); } wipe(); },
 expo: function (x) { ex = x; },
      boards: function () { return Object.keys(S.area).filter(function (k) { return S.area[k] > 0.4; }).sort(function (a, b) { return S.area[b] - S.area[a]; }); },
      paint: function (key, im, kd) {                                       // another board on the same doors. im: a picture or a colour "#rrggbb"; kd: wood, stone, matt, gloss, mdf, linen. no im = as it was
        api.pn = (api.pn || 0) + 1;
        var M = S.mats, L = -1, my = api.dyed || (api.dyed = { n: 0, at: {}, old: M.slice() }), q = { wood: [0.40, 0.00035], stone: [0.34, 0.0002], linen: [0.6, 0.0003], matt: [0.5, 0], mdf: [0.55, 0], gloss: [0.07, 0] }[kd] || [0.45, 0];
        if (im) { L = my.at[key]; if (L === undefined) { if (my.n >= 3) { return false; } L = my.at[key] = S.layers.length + my.n++; }
          var c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = 1024; x.imageSmoothingQuality = "high"; if (typeof im === "string") { x.fillStyle = im; x.fillRect(0, 0, 1024, 1024); } else { x.drawImage(im, 0, 0, 1024, 1024); }
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, L, 1024, 1024, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
        S.part.forEach(function (p, i) { if (p !== key) { return; } var o = i * 12, z; for (z = 0; z < 12; z++) { M[o + z] = my.old[o + z]; } if (im) { M[o] = M[o + 1] = M[o + 2] = 1; M[o + 3] = q[0]; M[o + 4] = 0; M[o + 6] = L; M[o + 7] = q[1]; M[o + 11] = kd === "wood" ? 1 : 0; } });
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tm); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, Math.min(2048, M.length / 4), 1, gl.RGBA, gl.FLOAT, M, 0); wipe(); return true;
      },
      see: function (v, x, goal, lo, hi) {                                  // a photographer's meter: the exposure that puts the middle of this picture where it should be
        for (var r = 0; r < 3; r++) { ex = x; meter = 1; api.quick(v); meter = 0; var b = new Uint8Array(W * H * 4), h = new Uint32Array(256), i, k = 0, m = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b); for (i = 0; i < b.length; i += 28) { h[(b[i] * 54 + b[i + 1] * 183 + b[i + 2] * 19) >> 8]++; k++; } for (i = 0; i < 256 && m < k * 0.5; i++) { m += h[i]; } var i9 = i; for (; i9 < 256 && m < k * 0.9; i9++) { m += h[i9]; }
          var L = Math.pow(Math.max(8, i) / 255, 2.2), G = Math.pow(goal / 255, 2.2), y = Math.max(lo, Math.min(hi, x * Math.min(Math.pow(G / L, 0.6), Math.pow(Math.pow((goal + 57) / 255, 2.2) / Math.pow(Math.max(8, i9) / 255, 2.2), 0.9)))); if (Math.abs(y / x - 1) < 0.02) { x = y; break; } x = y; }
        ex = x; return x;
      }, gl: gl, compile: performance.now() - t0, n: function () { return n; }, rows: function () { return rows; },
      learnStart: function (r) { api.L = { r: r, k: 0, i: 0, y: 0, fr: 0, rows: 8, fresh: true, all: r.reduce(function (a, b) { return a + b; }, 0) }; },
      learnTick: function (budget) {                                        // the same, in slices; gives 0..1, 1 = learned
        var L = api.L; if (!L) { return 1; } var t = performance.now(), on = function () { gl.useProgram(P.p); gl.uniform1i(u.bake, 1); gl.uniform2f(u.res, S.AW, S.AH); gl.uniform1i(u.useL, L.k ? 1 : 0); gl.uniform1i(u.sunOff, L.k === L.r.length - 1 ? 1 : 0); gl.bindFramebuffer(gl.FRAMEBUFFER, la.f); gl.viewport(0, 0, S.AW, S.AH); bind(P, [["tN", tn], ["tT", tt], ["tA", ta], ["tM", tm], ["tX", tx, gl.TEXTURE_2D_ARRAY], ["tP", tp], ["tQ", tq], ["tL", lit || lb.t[0]], ["tZ", tz]]); if (L.fresh) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); L.fresh = false; } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.SCISSOR_TEST); };
        on();
        while (performance.now() - t < budget) {
          var a = performance.now(); gl.uniform1i(u.frame, L.fr); gl.scissor(0, L.y, S.AW, L.rows); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); L.y += L.rows; var ms = performance.now() - a;
          if (ms > budget && L.rows > 2) { L.rows >>= 1; } else if (ms < budget / 4 && L.rows < S.AH) { L.rows *= 2; }
          if (L.y >= S.AH) { L.y = 0; L.i++; L.fr++; if (L.i >= L.r[L.k]) { gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); var out = store[L.k % 2]; gl.bindFramebuffer(gl.FRAMEBUFFER, out.f); gl.useProgram(PN.p); bind(PN, [["tC", la.t[0]]]); gl.drawArrays(gl.TRIANGLES, 0, 3); lit = out.t[0]; L.k++; L.i = 0; L.fresh = true; if (L.k >= L.r.length) { withSun(out, store[L.k % 2], api.md ? api.md.t : 0); gl.useProgram(P.p); gl.uniform1i(u.bake, 0); gl.uniform1i(u.useL, 1); gl.uniform2f(u.res, W, H); api.L = null; return 1; } on(); } }
        }
        gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); return Math.min(0.99, (L.fr + L.y / S.AH) / L.all);
      },
      learn: function (rounds) {                                            // how much light lies on every face; each round lets it bounce once more
        gl.useProgram(P.p); gl.uniform1i(u.bake, 1); gl.uniform2f(u.res, S.AW, S.AH); gl.viewport(0, 0, S.AW, S.AH); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); var fr = 0, src = lb, dst = la;
        rounds.forEach(function (c, k) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(P.p); gl.enable(gl.BLEND); gl.uniform1i(u.useL, k ? 1 : 0); gl.uniform1i(u.sunOff, k === rounds.length - 1 ? 1 : 0); bind(P, [["tN", tn], ["tT", tt], ["tA", ta], ["tM", tm], ["tX", tx, gl.TEXTURE_2D_ARRAY], ["tP", tp], ["tQ", tq], ["tL", lit || lb.t[0]], ["tZ", tz]]);
          for (var i = 0; i < c; i++) { gl.uniform1i(u.frame, fr++); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); }
          gl.disable(gl.BLEND); var out = store[k % 2]; gl.bindFramebuffer(gl.FRAMEBUFFER, out.f); gl.useProgram(PN.p); bind(PN, [["tC", dst.t[0]]]); gl.drawArrays(gl.TRIANGLES, 0, 3); lit = out.t[0]; if (k === rounds.length - 1) { withSun(out, store[1 - k % 2], api.md ? api.md.t : 0); }
        });
        gl.disable(gl.BLEND); gl.useProgram(P.p); gl.uniform1i(u.bake, 0); gl.uniform1i(u.useL, 1); gl.uniform2f(u.res, W, H);
      },
      cam: function (v) { V = Object.assign({}, V, v); if (P) { gl.useProgram(P.p); wide(v); } wipe(); if (!V.ex) { ex = 0; } },
      y: 0,
      all: function () { return KT; },
      doors: function (list, rest) {
        if (list && list.length) { var tr = []; list.forEach(function (q) { S.pose(q[0], q[1]); tr = tr.concat(S.doors[q[0]].t); }); rowsUp(tt, S.tri, 3, tr); rowsUp(ta, S.att, 11, tr); if (SM) { SM.old = 1; } api.pn = (api.pn || 0) + 1; if (api.inner) { api.inner(rest); } }
        if (rest) { S.refit(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tn); var h = Math.ceil(S.nodes.length / 8192), b = new Float32Array(8192 * h); b.set(S.nodes); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2048, h, gl.RGBA, gl.FLOAT, b);
          var a = new Float32Array(S.LP), c = new Float32Array(S.LQ); S.doors.forEach(function (d) { if (!d.at) { return; } d.c.forEach(function (k) { d.turn(S.LP[k * 4], S.LP[k * 4 + 1], S.LP[k * 4 + 2], 1, a, k * 4); d.turn(S.LQ[k * 4], S.LQ[k * 4 + 1], S.LQ[k * 4 + 2], 0, c, k * 4); }); }); [[tp, a], [tq, c]].forEach(function (q) { gl.bindTexture(gl.TEXTURE_2D, q[0]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S.AW, S.AH, gl.RGBA, gl.FLOAT, q[1]); }); if (litN && api.l0) { withSun(store[0], store[1], api.md ? api.md.t : 0); } wipe(); }
      },
      quick: function (v) {                                                 // one whole picture at once, for turning
        if (!PQ) { PQ = prog(QF, QV); gl.useProgram(PQ.p); [["Wc", "c"], ["Wx", "x"], ["Wy", "y"], ["Wn", "n"]].forEach(function (q) { if (PQ.u[q[0]]) { gl.uniform3fv(PQ.u[q[0]], flat(q[1])); } }); gl.uniform1i(PQ.u.nW, S.win.length); gl.uniform1i(PQ.u.cy, S.cy); }
        if (!QT) {
          var RB = [], ms = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), rb = function (f) { var r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, f, W, H); RB.push(r); return r; }, a = gl.createFramebuffer(), t = gl.createTexture(), b = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, a); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb(gl.RGBA16F)); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb(gl.DEPTH_COMPONENT24));
          gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); var L0 = [], L1 = []; for (var i = 0; i < S.n; i++) { (S.mats[S.tri[i * 12 + 3] * 12 + 5] === 1 ? L1 : L0).push(i * 3, i * 3 + 1, i * 3 + 2); } var eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(L0.concat(L1)), gl.STATIC_DRAW); QT = { a: a, b: b, t: t, e: eb, no: L0.length, ng: L1.length, free: function () { RB.forEach(function (r) { gl.deleteRenderbuffer(r); }); if (QT.m) { gl.deleteTexture(QT.m.t); gl.deleteRenderbuffer(QT.m.d); gl.deleteFramebuffer(QT.m.f); } gl.deleteFramebuffer(a); gl.deleteFramebuffer(b); gl.deleteTexture(t); gl.deleteBuffer(eb); } };
        }
        var U = PQ.u; gl.useProgram(PQ.p); bind(PQ, [["tT", tt], ["tA", ta], ["tM", tm], ["tL", litN || lit || lb.t[0]], ["tZ", tz], ["tX", tx, gl.TEXTURE_2D_ARRAY]]); var sk = S.sun && litN && api.md.t < 1 ? 1 : 0; if (S.sun) { sunMap(); gl.useProgram(PQ.p); sunSet(PQ, 0); } gl.uniform3fv(U.sunC, sk ? api.md.sun.map(function (q) { return q / Math.PI; }) : [0, 0, 0]); gl.uniform3fv(U.eye, v.eye); gl.uniform3fv(U.rt, v.rt); gl.uniform3fv(U.up, v.up); gl.uniform3fv(U.fw, v.fw); gl.uniform2f(U.tanv, v.tan, v.tan * H / W); gl.uniform1f(U.shift, v.shift || 0);
        gl.uniform3fv(U.We, api.md.We); gl.uniform3fv(U.skyK, api.md.sky); gl.uniform3fv(U.outK, outK(api.md.t)); gl.uniform3fv(U.Rlo, S.rlo); gl.uniform3fv(U.Rhi, S.rhi); gl.uniform3fv(U.lampK, api.md.lamp); gl.uniform3fv(U.room, api.md.room);
        gl.uniform1i(U.tK, 7); gl.uniform1f(U.cube, 0); gl.uniform1i(U.tR, 6); var lk = litN || lit || lb.t[0], ky = (lk.kid || (lk.kid = ++kids)) + "_" + (api.lv || 0) + "_" + api.md.t + "_" + (api.pn || 0), nw = performance.now();
        if (api.round === false) { gl.uniform1f(U.ks, 0); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); }
        else {
          if (!KT) { var cz = W * H > 5e5 ? 512 : 256; KT = { z: cz, t: gl.createTexture(), d: gl.createRenderbuffer(), f: gl.createFramebuffer(), p: S.P0 || (S.P0 = middle(S)), k: "", at: -1e9 }; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_CUBE_MAP, KT.t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.log2(cz) + 1, gl.RGBA16F, cz, cz); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.bindRenderbuffer(gl.RENDERBUFFER, KT.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, cz, cz); gl.bindFramebuffer(gl.FRAMEBUFFER, KT.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, KT.d); }
          if (KT.k !== ky && (nw - KT.at > 300 || !KT.k)) {
            KT.k = ky; KT.at = nw; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, lb.t[0]); gl.uniform1f(U.ks, 0); gl.uniform1f(U.cube, 1); gl.uniform1f(U.mir, 1); gl.uniform1f(U.glass, 0); gl.uniform2f(U.px, 0, 0); gl.uniform3fv(U.eye, KT.p); gl.uniform2f(U.tanv, 1, 1); gl.uniform1f(U.shift, 0);
            gl.bindFramebuffer(gl.FRAMEBUFFER, KT.f); gl.viewport(0, 0, KT.z, KT.z); gl.clearColor(0.6, 0.57, 0.52, 4); gl.enable(gl.DEPTH_TEST); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, QT.e);
            [[[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [-1, 0, 0], [0, -1, 0]]].forEach(function (c, i) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, KT.t, 0); gl.uniform3fv(U.fw, c[0]); gl.uniform3fv(U.rt, c[1]); gl.uniform3fv(U.up, c[2]); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, QT.no, gl.UNSIGNED_INT, 0); });
            gl.disable(gl.DEPTH_TEST); gl.uniform1f(U.cube, 0); gl.uniform3fv(U.eye, v.eye); gl.uniform3fv(U.rt, v.rt); gl.uniform3fv(U.up, v.up); gl.uniform3fv(U.fw, v.fw); gl.uniform2f(U.tanv, v.tan, v.tan * H / W); gl.uniform1f(U.shift, v.shift || 0); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_CUBE_MAP, KT.t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
          }
          gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_CUBE_MAP, KT.t); gl.uniform3fv(U.P0, KT.p); gl.uniform3fv(U.Rlo, S.rlo); gl.uniform3fv(U.Rhi, S.rhi); gl.uniform1f(U.ks, 1.5 * KT.z / 1.5708);
        }
        if (api.shine !== false) {
          var mw = W >> 1, mh = H >> 1, e2 = [v.eye[0], v.eye[1], -v.eye[2]];
          if (!QT.m) { var mt = gl.createTexture(), md = gl.createRenderbuffer(), mf = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mt); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(mw, mh))) + 1, gl.RGBA16F, mw, mh); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindRenderbuffer(gl.RENDERBUFFER, md); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, mw, mh); gl.bindFramebuffer(gl.FRAMEBUFFER, mf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mt, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, md); QT.m = { t: mt, d: md, f: mf }; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tt); }
          gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, lb.t[0]); gl.uniform1i(U.tR, 6); gl.uniform1f(U.mir, -1); gl.uniform2f(U.px, 0, 0); gl.uniform3fv(U.eye, e2); gl.uniform1f(U.glass, 0);
          gl.bindFramebuffer(gl.FRAMEBUFFER, QT.m.f); gl.viewport(0, 0, mw, mh); gl.clearColor(0.6, 0.57, 0.52, 3); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, QT.e); gl.drawElements(gl.TRIANGLES, QT.no, gl.UNSIGNED_INT, 0); gl.disable(gl.DEPTH_TEST);
          gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, QT.m.t); gl.generateMipmap(gl.TEXTURE_2D); gl.uniform2f(U.px, 1 / W, 1 / H); gl.uniform3fv(U.eye, v.eye);
        } else { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, lb.t[0]); gl.uniform1i(U.tR, 6); gl.uniform2f(U.px, 0, 0); }
        gl.uniform1f(U.mir, 1);
        gl.bindFramebuffer(gl.FRAMEBUFFER, QT.a); gl.viewport(0, 0, W, H); gl.clearColor(0.6, 0.57, 0.52, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.uniform1f(U.glass, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, QT.e); gl.drawElements(gl.TRIANGLES, QT.no, gl.UNSIGNED_INT, 0); gl.uniform1f(U.glass, 1); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.drawElements(gl.TRIANGLES, QT.ng, gl.UNSIGNED_INT, QT.no * 4); gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, QT.a); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, QT.b); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); api.finish(QT.t, 2);
      },
      light: function (soft) {                                                  // the learned light as half floats, to be kept with the page
        var b = new Float32Array(S.AW * S.AH * 4), h = new Uint16Array(S.AW * S.AH * 3), f = gl.createFramebuffer(), F = new Float32Array(1), U = new Uint32Array(F.buffer); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, litN || lit, 0); gl.readPixels(0, 0, S.AW, S.AH, gl.RGBA, gl.FLOAT, b); gl.deleteFramebuffer(f);
        if (soft !== 0) { var W1 = S.AW, N1 = S.cy * W1, LP = S.LP, LQ = S.LQ, a = b, sg = soft || 0.06; [1, 2, 4, 1].forEach(function (st, r) { var c = new Float32Array(a); for (var i = 0; i < N1; i++) { var q = i * 4; if (!(LP[q + 3] > 0)) { continue; } var l = a[q] + a[q + 1] + a[q + 2], cut = 1 / (sg * l + 1e-5), s0 = a[q] * 4, s1 = a[q + 1] * 4, s2 = a[q + 2] * 4, k = 4, x0 = i % W1, far = 0.02 + 0.03 * st * st;
          for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { if (!x && !y) { continue; } var x1 = x0 + x * st, j = i + y * st * W1 + x * st; if (x1 < 0 || x1 >= W1 || j < 0 || j >= N1) { continue; } var e = j * 4; if (!(LP[e + 3] > 0) || LQ[q] * LQ[e] + LQ[q + 1] * LQ[e + 1] + LQ[q + 2] * LQ[e + 2] < 0.999) { continue; } var dx = LP[e] - LP[q], dy = LP[e + 1] - LP[q + 1], dz = LP[e + 2] - LP[q + 2]; if (dx * dx + dy * dy + dz * dz > far || Math.abs(dx * LQ[q] + dy * LQ[q + 1] + dz * LQ[q + 2]) > 1e-3) { continue; }
            var df = (a[e] + a[e + 1] + a[e + 2] - l) * cut, w = (x && y ? 1 : 2) * Math.exp(-df * df); s0 += a[e] * w; s1 += a[e + 1] * w; s2 += a[e + 2] * w; k += w; } } c[q] = s0 / k; c[q + 1] = s1 / k; c[q + 2] = s2 / k; } a = c; }); b = a; }
        for (var i = 0, j = 0; i < b.length; i++) { if (i % 4 === 3) { continue; } F[0] = Math.min(60000, Math.max(0, b[i])); var x = U[0], e = (x >>> 23) - 112; h[j++] = e <= 0 ? 0 : Math.min(31743, (e << 10) | ((x >>> 13) & 1023)); } return h;
      },
      inside: function (h) {                                                // which cells lie inside, and behind which doors (up to three, by distance)
        var N = S.AW * S.AH, k = h.subarray(N * 3), L = [], LP = S.LP; if (!S.doors.length || k.length < N) { return null; }
        for (var i = 0; i < N; i++) { if (k[i] < 3 || !(LP[i * 4 + 3] > 0)) { continue; } var p = [LP[i * 4], LP[i * 4 + 1], LP[i * 4 + 2]], c = []; S.doors.forEach(function (d, z) { var b = d.b, deep = b[5] - (p[0] * d.n[0] + p[1] * d.n[1] + p[2] * d.n[2]); if (deep < -0.01 || deep > 0.8) { return; } var x = p[0] * d.h[0] + p[1] * d.h[1] + p[2] * d.h[2], far = Math.hypot(Math.max(0, b[0] - x, x - b[3]), Math.max(0, b[1] - p[2], p[2] - b[4])); if (far < 0.7) { c.push([far, z, d.u]); } }); if (!c.length) { continue; } c.sort(function (x, y) { return x[0] - y[0]; }); if (c[0][0] > 0.09) { continue; } c = c.filter(function (q) { return q[2] === c[0][2]; }).slice(0, 3); L.push([i, k[i] / 255, c.map(function (q) { return [q[1], Math.max(0.12, 1 - q[0] * 1.6)]; })]); }
        return L;
      },
      lightSet: function (h, g, t) {                                        // the same light put back: nothing to learn. g, t: a second light and how much of it
        var N = S.AW * S.AH, W1 = S.AW, dec = function (h) { if (h.f) { return h.f; } var b = new Float32Array(N * 4), c = new Float32Array(N * 4), i, z, LP = S.LP, LQ = S.LQ; for (i = 0; i < N; i++) { for (z = 0; z < 3; z++) { var x = h[i * 3 + z], e = x >> 10; b[i * 4 + z] = e ? Math.pow(2, e - 15) * (1 + (x & 1023) / 1024) : 0; } b[i * 4 + 3] = LP[i * 4 + 3] > 0 ? 1 : 0; }
          c.set(b); for (i = 0; i < S.cy * W1; i++) { if (!b[i * 4 + 3]) { continue; } var l = b[i * 4 + 1], s = [0, 0, 0], k = 0, m = 0; for (var y = -1; y <= 1; y++) { for (var x2 = -1; x2 <= 1; x2++) { var j = i + y * W1 + x2; if (j === i || j < 0 || j >= S.cy * W1 || !b[j * 4 + 3]) { continue; } var q = i * 4, r = j * 4, dx = LP[r] - LP[q], dy = LP[r + 1] - LP[q + 1], dz = LP[r + 2] - LP[q + 2]; if (Math.abs(dx * LQ[q] + dy * LQ[q + 1] + dz * LQ[q + 2]) > 1e-3 || dx * dx + dy * dy + dz * dz > 0.06 || LQ[q] * LQ[r] + LQ[q + 1] * LQ[r + 1] + LQ[q + 2] * LQ[r + 2] < 0.99) { continue; } m = Math.max(m, b[r + 1]); if (b[r + 1] > l * 4 + 1e-4) { s[0] += b[r]; s[1] += b[r + 1]; s[2] += b[r + 2]; k++; } } } if (k && l < m * 0.22) { c[i * 4] = s[0] / k; c[i * 4 + 1] = s[1] / k; c[i * 4 + 2] = s[2] / k; } }
          var K0 = S.cy * W1, nk = 0, cu = [], j2; for (i = K0; i + 5 < N && LP[i * 4 + 3] > 0; i += 6, nk++) { var mx = 0; for (j2 = 0; j2 < 6; j2++) { mx = Math.max(mx, c[(i + j2) * 4 + 1]); } cu.push([(LP[i * 4] + LP[(i + 1) * 4]) / 2, (LP[i * 4 + 1] + LP[(i + 1) * 4 + 1]) / 2, (LP[i * 4 + 2] + LP[(i + 1) * 4 + 2]) / 2, mx, i]); }
          cu.forEach(function (q) { var near = null, d0 = 0.16, top = 0; cu.forEach(function (o) { if (o === q || o[3] < q[3] * 3 + 0.02) { return; } var d = Math.abs(o[0] - q[0]) + Math.abs(o[1] - q[1]) + Math.abs(o[2] - q[2]); if (d < d0) { d0 = d; near = o; } }); if (near) { for (var z2 = 0; z2 < 24; z2++) { if (z2 % 4 !== 3) { c[q[4] * 4 + z2] = b[near[4] * 4 + z2] * 0.85; } } } });
          cu.forEach(function (q) { var i6 = q[4], me6 = [0, 0, 0], j6, z6; for (j6 = 0; j6 < 6; j6++) { for (z6 = 0; z6 < 3; z6++) { me6[z6] += c[(i6 + j6) * 4 + z6] / 6; } } for (j6 = 0; j6 < 6; j6++) { if (c[(i6 + j6) * 4 + 1] < me6[1] * 0.3) { for (z6 = 0; z6 < 3; z6++) { c[(i6 + j6) * 4 + z6] = me6[z6] * 0.3; } } } });
          h.f = c; return c; }, a = dec(h), b = a; if (g && t > 0) { var d = dec(g); if (t >= 1) { b = d; } else { b = new Float32Array(N * 4); for (var i = 0; i < b.length; i++) { b[i] = a[i] * (1 - t) + d[i] * t; } } }
        if (h.length >= N * 4 && S.doors.length) {
          var In = h.inn || (h.inn = api.inside(h)), base = b, out = new Float32Array(b); api.l0 = 1;
          api.inner = function (rest) { for (var i = 0; i < In.length; i++) { var q = In[i], f = 0; for (var z = 0; z < q[2].length; z++) { var p = S.doors[q[2][z][0]].at; f = Math.max(f, q[2][z][1] * (1 - (1 - p) * (1 - p))); } f = 1 - q[1] * (1 - (0.03 + 0.97 * f)); var o = q[0] * 4; out[o] = base[o] * f; out[o + 1] = base[o + 1] * f; out[o + 2] = base[o + 2] * f; } gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, store[0].t[0]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S.AW, S.AH, gl.RGBA, gl.FLOAT, out); };
          api.inner(); b = out;
        } else { api.inner = null; api.l0 = 1; }
        gl.bindTexture(gl.TEXTURE_2D, store[0].t[0]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S.AW, S.AH, gl.RGBA, gl.FLOAT, b); withSun(store[0], store[1], g ? t || 0 : api.md ? api.md.t : 0); api.L = null; if (P) { gl.useProgram(P.p); gl.uniform1i(u.bake, 0); gl.uniform1i(u.useL, 1); gl.uniform2f(u.res, W, H); }
      },
      tick: function (budget) {                                             // true when one more ray path for every dot is ready
        open(); var t = performance.now(), done = false; while (!done && performance.now() - t < budget) { var a = performance.now(); strip(api.y, rows); api.y += rows; var ms = performance.now() - a; if (api.y >= H) { api.y = 0; n++; done = true; } else if (ms > budget && rows > 8) { rows >>= 1; } else if (ms < budget / 4 && rows < H && api.y % (rows * 2) === 0) { rows *= 2; } }
        shut(); return done;
      },
      step: function () { open(); for (var y = 0; y < H; y += rows) { strip(y, rows); } shut(); n++; },
      pull: function () {                                                   // colour, own colour of the thing, its direction: top row first
        var out = {}, N = W * H, ig = 1 / Math.min(n, NG); [["color", acc.f, 0, 1 / n], ["albedo", gui.f, 0, ig], ["normal", gui.f, 1, ig]].forEach(function (k) { var inv = k[3], nm = k[0] === "normal", b = new Float32Array(N * 4), c = new Float32Array(N * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, k[1]); gl.readBuffer(gl.COLOR_ATTACHMENT0 + k[2]); gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, b); gl.readBuffer(gl.COLOR_ATTACHMENT0);
          for (var y = 0; y < H; y++) { var o = (H - 1 - y) * W * 4, i = y * W * 4, e = i + W * 4; for (; i < e; i += 4, o += 4) { if (nm) { var x0 = b[i], y0 = b[i + 1], z0 = b[i + 2], l = Math.sqrt(x0 * x0 + y0 * y0 + z0 * z0) || 1; c[o] = x0 / l * 0.5 + 0.5; c[o + 1] = y0 / l * 0.5 + 0.5; c[o + 2] = z0 / l * 0.5 + 0.5; } else { c[o] = b[i] * inv; c[o + 1] = b[i + 1] * inv; c[o + 2] = b[i + 2] * inv; } c[o + 3] = 1; } }
          out[k[0]] = { data: c, width: W, height: H }; });
        return out;
      },
      put: function (img, alb) {                                            // cleaned colour -> the same finish as always
        var N = W * H, b = new Float32Array(N * 4), a = alb.data, c = img.data; for (var y = 0; y < H; y++) { var i = (H - 1 - y) * W * 4, o = y * W * 4, e = i + W * 4; for (; i < e; i += 4, o += 4) { b[o] = c[i] / Math.max(a[i], 0.03); b[o + 1] = c[i + 1] / Math.max(a[i + 1], 0.03); b[o + 2] = c[i + 2] / Math.max(a[i + 2], 0.03); b[o + 3] = 1; } }
        gl.bindTexture(gl.TEXTURE_2D, q0.t[0]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.FLOAT, b); api.finish(q0.t[0], false);
      },
      show: function (raw) {
        var inv = 1 / n, ig = 1 / Math.min(n, NG), a = q0, b = q1, t; gl.viewport(0, 0, W, H); gl.useProgram(PA.p); gl.uniform1f(PA.u.inv, inv); gl.uniform1f(PA.u.ig, ig); gl.uniform1f(PA.u.k, V.k || (n < 16 ? 9 : n < 40 ? 6 : n < 80 ? 4 : 3));
        gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); bind(PA, [["tC", acc.t[0]], ["tA", gui.t[0]], ["tG", gui.t[1]]]); gl.uniform1f(PA.u.pass0, 1); gl.uniform1i(PA.u.st, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.uniform1f(PA.u.pass0, 0);
        for (var i = 0; i < 5; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); bind(PA, [["tC", a.t[0]], ["tA", gui.t[0]], ["tG", gui.t[1]]]); gl.uniform1i(PA.u.st, 1 << i); gl.drawArrays(gl.TRIANGLES, 0, 3); t = a; a = b; b = t; }
        if (!ex) { gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f); gl.readBuffer(gl.COLOR_ATTACHMENT0); var B = new Float32Array(W * H * 4), l = []; gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, B); for (i = 0; i < W * H; i += 37) { l.push((B[i * 4] * 0.2126 + B[i * 4 + 1] * 0.7152 + B[i * 4 + 2] * 0.0722) * inv); } l.sort(function (p, q) { return p - q; }); api.meter = [l[l.length >> 1], l[Math.floor(l.length * 0.9)]]; ex = 0.74 / l[Math.floor(l.length * 0.88)]; api.ex = ex; }
        api.finish(raw ? acc.t[0] : a.t[0], raw, a.t[0]);
      },
      finish: function (tex, raw, soft) {
        var inv = raw === 2 ? 1 : 1 / n, ig = 1 / Math.max(1, Math.min(n, NG));
        gl.bindFramebuffer(gl.FRAMEBUFFER, BL.f); gl.viewport(0, 0, BL.w, BL.h); gl.useProgram(PB.p); bind(PB, [["tC", soft || tex], ["tA", gui.t[0]]]); gl.uniform1f(PB.u.ig, ig); gl.uniform1f(PB.u.ex, ex); gl.uniform1f(PB.u.raw, raw === 2 ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, BL.t); gl.generateMipmap(gl.TEXTURE_2D);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(PS.p); bind(PS, [["tC", tex], ["tA", gui.t[0]], ["tB", BL.t]]); gl.uniform1f(PS.u.inv, inv); gl.uniform1f(PS.u.ig, ig); gl.uniform1f(PS.u.ex, ex); var wt = api.md ? api.md.t : 0, wa = V.wb || [0.95, 1, 1.03]; gl.uniform3f(PS.u.wb, 1 + (wa[0] - 1) * wt, 1, 1 + (wa[2] - 1) * wt); gl.uniform1f(PS.u.raw, raw ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      } };
    if (P) { init(); } mood(V.eve || 0); wipe();
    return api;
  }
  function view(S, o) {                                                     // a photographer's view: level, straight lines
    var F = S.F, mid = [(S.lo[0] + S.hi[0]) / 2, (S.lo[1] + S.hi[1]) / 2], wall = F[1] < 0 ? S.hi[1] : S.lo[1], eye = [mid[0] + (o.dx === undefined ? 0.55 : o.dx), wall + F[1] * (o.dist || 4.05), o.z || 1.28], fw = norm([mid[0] + (o.tx === undefined ? 0.12 : o.tx) - eye[0], mid[1] - eye[1], 0]), rt = norm(cross(fw, [0, 0, 1]));
    return { eye: eye, fw: fw, rt: rt, up: [0, 0, 1], tan: 18 / (o.lens || 25), shift: o.shift === undefined ? -0.03 : o.shift };
  }
  function lift(D) {
    var n = 0, B = D.meshes.map(function (m) { if (!m.v || !m.p) { return null; } var P = m.p, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (var i = 0; i < P.length; i++) { var q = i % 3; if (P[i] < b[q]) { b[q] = P[i]; } if (P[i] > b[q + 3]) { b[q + 3] = P[i]; } } return b; });
    D.meshes.forEach(function (m, k) {
      var b = B[k]; if (!b || (m.i ? m.i.length : m.p.length / 3) > 3000) { return; }
      for (var a = 0; a < 3; a++) {
        var u = (a + 1) % 3, w = (a + 2) % 3, at = b[a], way = 0; if (b[a + 3] - at > 0.02 || b[u + 3] - b[u] < 8 || b[w + 3] - b[w] < 8 || (a === 2 && at < 5)) { continue; }
        for (var j = 0; j < B.length && !way; j++) {
          var c = B[j], o = D.meshes[j]; if (j === k || !c || c[a] > at + 0.03 || c[a + 3] < at - 0.03 || c[u] > b[u + 3] - 1 || c[u + 3] < b[u] + 1 || c[w] > b[w + 3] - 1 || c[w + 3] < b[w] + 1) { continue; } var mid = (c[a] + c[a + 3]) / 2; if (Math.abs(mid - at) < 0.05) { continue; }
          var P = o.p, I = o.i, N = I ? I.length : P.length / 3; for (var t = 0; t + 2 < N; t += 3) { var x = (I ? I[t] : t) * 3, y = (I ? I[t + 1] : t + 1) * 3, z = (I ? I[t + 2] : t + 2) * 3; if (Math.abs(P[x + a] - at) > 0.03 || Math.abs(P[y + a] - at) > 0.03 || Math.abs(P[z + a] - at) > 0.03) { continue; } if (Math.min(P[x + u], P[y + u], P[z + u]) > b[u + 3] - 1 || Math.max(P[x + u], P[y + u], P[z + u]) < b[u] + 1 || Math.min(P[x + w], P[y + w], P[z + w]) > b[w + 3] - 1 || Math.max(P[x + w], P[y + w], P[z + w]) < b[w] + 1) { continue; } way = at > mid ? 1 : -1; break; }
        }
        if (way) { m.p = new Float32Array(m.p); for (var i = a; i < m.p.length; i += 3) { m.p[i] += way * 0.6; } n++; break; }
      }
    }); return n;
  }
  function room(buf) {
    var l = new DataView(buf).getUint32(0, true), D = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, l))), at = 4 + l, im = {};
    D.meshes.forEach(function (m) { m.b.forEach(function (q) { m[q[0]] = new (q[0] === "i" ? Uint32Array : Float32Array)(buf, at + q[1], q[2]); }); });
    PT.lifted = lift(D);
    return Promise.all(D.pics.map(function (q) { var i = new Image(), u = URL.createObjectURL(new Blob([new Uint8Array(buf, at + q[1], q[2])], { type: "image/webp" })); i.src = u; return i.decode().then(function () { im[q[0]] = i; URL.revokeObjectURL(u); }); }).concat(window.OUTSIDE ? [window.OUTSIDE.ready] : [])).then(function () { return { D: D, im: im }; });
  }
  function fetchz(u) { return fetch(u).then(function (r) { if (!r.ok) { throw new Error(u + " " + r.status); } return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }); }
  function fronts(S) { var f = new Uint8Array(S.AW * S.AH); (S.doors || []).forEach(function (d) { d.c.forEach(function (i) { if (S.LQ[i * 4] * d.n[0] + S.LQ[i * 4 + 1] * d.n[1] + S.LQ[i * 4 + 2] * d.n[2] > -0.5) { f[i] = 1; } }); }); return f; }
  function join(S, a, b) {
    var N = S.AW * S.AH, o = new Uint16Array(N * 4), v = function (x) { var e = x >> 10; return e ? Math.pow(2, e - 15) * (1 + (x & 1023) / 1024) : 0; }, n = 0, fr = fronts(S); o.set(a);
    for (var i = 0; i < N; i++) { if (!(S.LP[i * 4 + 3] > 0) || fr[i]) { continue; } var x = v(a[i * 3 + 1]), y = v(b[i * 3 + 1]); if (y < 1e-4) { continue; } var r = Math.max(0, Math.min(1, (0.5 - x / y) / 0.3)); r = r * r * (3 - 2 * r); if (r <= 0.01) { continue; } o[N * 3 + i] = Math.round(r * 255); n++; if (r > 0.5) { o[i * 3] = b[i * 3]; o[i * 3 + 1] = b[i * 3 + 1]; o[i * 3 + 2] = b[i * 3 + 2]; } }
    join.n = n; return o;
  }
  window.PT = { join: join, fronts: fronts, kind: kind, ray: ray, warm: warm, scene: scene, start: start, view: view, room: room, fetchz: fetchz };
})();
