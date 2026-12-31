(function () {
  "use strict";
  function from(a) {
    var S = a.scene, T = THREE, mats = [], mi = {}, im = {}, ti = {}, nt = 0, out = []; S.updateMatrixWorld(true);
    function pic(t) {
      if (!t || !t.image || !t.image.width) { return null; } var I = t.image, k = I.src || t.uuid;
      if (ti[k] === undefined) {
        var c = document.createElement("canvas"); c.width = I.width; c.height = I.height; var x = c.getContext("2d");
        if (I.data) { var d = x.createImageData(I.width, I.height), D = I.data, n = I.width * I.height, ch = Math.round(D.length / n), f = D instanceof Float32Array || D instanceof Uint16Array; for (var z = 0; z < n; z++) { for (var y = 0; y < 3; y++) { var q = D[z * ch + Math.min(y, ch - 1)]; d.data[z * 4 + y] = f ? Math.min(255, q * 255) : q; } d.data[z * 4 + 3] = 255; } x.putImageData(d, 0, 0); } else { x.drawImage(I, 0, 0); }
        ti[k] = "t" + nt++; im[ti[k]] = c;
      }
      if (t.matrixAutoUpdate) { t.updateMatrix(); } return [ti[k], t.matrix.elements.slice()];
    }
    var doors = [], dk = {}, units = {}, un = 0, gs = {};
    function door(o) {
      var md = o.userData && o.userData.md, piv = o.parent && o.parent.parent, g = piv && piv.parent; if (!md || !g || md.pair || md.foldOf !== undefined || md.inside || !(md.rot || md.dist)) { return 0; } if (dk[piv.uuid] !== undefined) { return dk[piv.uuid]; }
      var U = units[g.uuid] || (units[g.uuid] = { i: un++, s: null }); if (md.kind === "sl" || md.kind === "sr") { U.s = U.s || md.kind; if (md.kind !== U.s) { return (dk[piv.uuid] = 0); } }
      var e = g.matrixWorld.elements, L = function (v) { return [e[0] * v[0] + e[4] * v[1] + e[8] * v[2], e[1] * v[0] + e[5] * v[1] + e[9] * v[2], e[2] * v[0] + e[6] * v[1] + e[10] * v[2]]; }, r = function (v, k) { return v.map(function (q) { return Math.round(q * k) / k; }); }, unit = function (v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, p = new T.Vector3().setFromMatrixPosition(piv.matrixWorld), q = { u: U.i, n: r(unit(L(md.n)), 1e5) };
      if (md.rot) { q.p = r([p.x, p.y, p.z], 20); q.a = r(unit(L(md.axis)), 1e6); q.g = Math.round(md.sign * md.ang * (g.matrixWorld.determinant() < 0 ? -1 : 1) * Math.PI / 180 * 1e4) / 1e4; } else { q.d = r(L([md.dir[0] * md.dist, md.dir[1] * md.dist, md.dir[2] * md.dist]), 20); }
      doors.push(q); return (dk[piv.uuid] = doors.length);
    }
    S.traverse(function (o) {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) { return; }
      var vis = true, q, m = Array.isArray(o.material) ? o.material[0] : o.material; for (q = o; q; q = q.parent) { if (!q.visible) { vis = false; } }
      if (mi[m.uuid] === undefined) { var u = m.userData || {}, ud = {}; Object.keys(u).forEach(function (k) { if (typeof u[k] !== "object" && typeof u[k] !== "function") { ud[k] = u[k]; } }); mi[m.uuid] = mats.length; mats.push({ type: m.type, name: m.name, color: m.color ? m.color.toArray() : null, rough: m.roughness, metal: m.metalness, op: m.opacity, tr: !!m.transparent, map: pic(m.map), alpha: m.alphaTest, em: m.emissive ? m.emissive.toArray() : null, ud: ud, side: m.side }); }
      if (!vis) { out.push({ m: mi[m.uuid], v: false }); return; }
      var g = o.geometry, P = g.attributes.position, U = g.attributes.uv, C = g.attributes.color, V = new T.Vector3(), n = P.count, e = { m: mi[m.uuid], v: true, p: new Float32Array(n * 3) }, dn = door(o), r = Math.round;
      if (dn) { e.dr = dn; } for (q = o; q.parent && q.parent !== S; q = q.parent) { } e.g = q.uuid; if (q.isGroup && typeof (m.userData || {}).slot === "string") { gs[q.uuid] = 1; }
      if (U) { e.uv = new Float32Array(n * 2); } if (C) { e.c = new Float32Array(n * 3); }
      for (var i = 0; i < n; i++) { V.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); e.p[i * 3] = r(V.x * 20) / 20; e.p[i * 3 + 1] = r(V.y * 20) / 20; e.p[i * 3 + 2] = r(V.z * 20) / 20; if (U) { e.uv[i * 2] = r(U.getX(i) * 8192) / 8192; e.uv[i * 2 + 1] = r(U.getY(i) * 8192) / 8192; } if (C) { e.c[i * 3] = r(C.getX(i) * 8192) / 8192; e.c[i * 3 + 1] = r(C.getY(i) * 8192) / 8192; e.c[i * 3 + 2] = r(C.getZ(i) * 8192) / 8192; } }
      if (g.index) { e.i = new Uint32Array(g.index.array); } out.push(e);
    });
    out.forEach(function (e) { if (e.g && gs[e.g]) { e.un = 1; } });
    var plan = a.rplan.rooms.slice(), marks = plan.map(function (r) { var U = r.U, F = r.F, X = [], Y = []; [r.u0, r.u1].forEach(function (u) { [r.v0, r.v1].forEach(function (v) { X.push(U[0] * u + F[0] * v); Y.push(U[1] * u + F[1] * v); }); }); var b = [Math.min.apply(null, X) - 60, Math.min.apply(null, Y) - 60, Math.max.apply(null, X) + 60, Math.max.apply(null, Y) + 60], n = 0; out.forEach(function (m) { if (!m.v || typeof mats[m.m].ud.slot !== "string") { return; } for (var i = 0; i < m.p.length; i += 9) { if (m.p[i] > b[0] && m.p[i] < b[2] && m.p[i + 1] > b[1] && m.p[i + 1] < b[3]) { n++; } } }); return n; });
    plan = plan.map(function (r, i) { return [marks[i], r]; }).sort(function (x, y) { return y[0] - x[0]; }).map(function (q) { return q[1]; });
    var c = a.camera; c.updateMatrixWorld(true);
    return { D: { meshes: out, mats: mats, doors: doors, cam: { m: c.matrixWorld.elements.slice(), fov: c.fov, aspect: c.aspect }, rooms: JSON.parse(JSON.stringify(plan.map(function (r) { var q = {}; Object.keys(r).forEach(function (k) { if (typeof r[k] === "number" || /^(win|doors|U|F|spots|o)$/.test(k)) { q[k] = r[k]; } }); return q; }))) }, im: im };
  }
  function clean(R) {
    var ms = R.D.meshes, mats = R.D.mats, gone = 0, box = ms.map(function (m) { if (!m.v) { return null; } var b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (var i = 0; i < m.p.length; i++) { b[i % 3] = Math.min(b[i % 3], m.p[i]); b[i % 3 + 3] = Math.max(b[i % 3 + 3], m.p[i]); } return b; });
    ms.forEach(function (m, k) {
      var a = mats[m.m], b = box[k]; if (!b || a.type === "MeshBasicMaterial" || a.map || !a.color || a.color[0] + a.color[1] + a.color[2] < 2.99 || m.p.length > 36 * 3) { return; } var d = [0, 1, 2].map(function (z) { return b[z + 3] - b[z]; }), ax = d.indexOf(Math.min.apply(null, d)); if (d[ax] > 8 || ax === 2) { return; } var u = ax ? 0 : 1, hit = 0;
      [b[ax], b[ax + 3]].forEach(function (pl) { ms.forEach(function (o, j) { var c = box[j]; if (hit || j === k || !c || o.m === m.m || c[ax] > pl + 0.2 || c[ax + 3] < pl - 0.2 || c[u] > b[u + 3] || c[u + 3] < b[u] || c[2] > b[5] || c[5] < b[2]) { return; } var P = o.p, I = o.i, n = I ? I.length : P.length / 3;
        for (var t = 0; t + 2 < n && !hit; t += 3) { var q = [0, 1, 2].map(function (e) { return (I ? I[t + e] : t + e) * 3; }); if (q.some(function (e) { return Math.abs(P[e + ax] - pl) > 0.2; })) { continue; } var cu = (P[q[0] + u] + P[q[1] + u] + P[q[2] + u]) / 3, cz = (P[q[0] + 2] + P[q[1] + 2] + P[q[2] + 2]) / 3; if (cu > b[u] && cu < b[u + 3] && cz > b[2] && cz < b[5]) { hit = 1; } } }); });
      if (hit) { m.v = false; box[k] = null; gone++; }
    }); return gone;
  }
  function ground(R, stands) {
    var r = R.D.rooms[0], U = r.U, F = r.F, lo = 1e9, hi = -1e9, mine = []; R.D.meshes.forEach(function (m) {
      if (!m.v || !m.un || R.D.mats[m.m].type === "MeshBasicMaterial") { return; } var a = 1e9, b = -1e9, c = [0, 0], n = m.p.length / 3; for (var i = 0; i < m.p.length; i += 3) { a = Math.min(a, m.p[i + 2]); b = Math.max(b, m.p[i + 2]); c[0] += m.p[i] / n; c[1] += m.p[i + 1] / n; }
      var u = c[0] * U[0] + c[1] * U[1], v = c[0] * F[0] + c[1] * F[1]; if (u < r.u0 - 60 || u > r.u1 + 60 || v < r.v0 - 60 || v > r.v1 + 60) { return; } mine.push(m); lo = Math.min(lo, a); hi = Math.max(hi, b); });
    if (!mine.length || lo < 5 || lo > 700 || !(stands || hi - lo > 1900)) { return 0; } var dr = {}; mine.forEach(function (m) { for (var i = 2; i < m.p.length; i += 3) { m.p[i] -= lo; } if (m.dr) { dr[m.dr] = 1; } });
    R.D.doors.forEach(function (d, i) { if (dr[i + 1] && d.p) { d.p[2] -= lo; } }); return Math.round(lo);
  }
  function which(a) {
    var n = a.rplan.rooms.map(function () { return 0; }), V = new THREE.Vector3(); a.scene.updateMatrixWorld(true);
    a.scene.traverse(function (o) { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) { return; } var m = Array.isArray(o.material) ? o.material[0] : o.material; if (typeof (m.userData || {}).slot !== "string") { return; } for (var q = o; q; q = q.parent) { if (!q.visible) { return; } } if (!o.geometry.boundingSphere) { o.geometry.computeBoundingSphere(); } V.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
      a.rplan.rooms.forEach(function (r, i) { var X = [], Y = []; [r.u0, r.u1].forEach(function (u) { [r.v0, r.v1].forEach(function (v) { X.push(r.U[0] * u + r.F[0] * v); Y.push(r.U[1] * u + r.F[1] * v); }); }); if (V.x > Math.min.apply(null, X) - 60 && V.x < Math.max.apply(null, X) + 60 && V.y > Math.min.apply(null, Y) - 60 && V.y < Math.max.apply(null, Y) + 60) { n[i]++; } }); });
    var b = 0; n.forEach(function (c, i) { if (c > n[b]) { b = i; } }); return { room: b, boards: n[b], all: n };
  }
  async function pack(R) {
    var D = R.D, used = {}, parts = [], at = 0, head = { rooms: D.rooms, cam: D.cam, mats: D.mats, meshes: [], pics: [] }; ["views", "names", "kind", "hint", "side", "doors"].forEach(function (k) { if (D[k]) { head[k] = D[k]; } });
    function add(u8) { parts.push(u8); at += u8.length; var pad = (4 - u8.length % 4) % 4; if (pad) { parts.push(new Uint8Array(pad)); at += pad; } }
    D.meshes.forEach(function (m) { var e = { m: m.m, v: m.v, b: [] }; if (m.dr) { e.dr = m.dr; } if (m.v) { if (D.mats[m.m].map) { used[D.mats[m.m].map[0]] = 1; } ["p", "uv", "c", "i"].forEach(function (k) { if (m[k]) { e.b.push([k, at, m[k].length]); add(new Uint8Array(m[k].buffer, m[k].byteOffset, m[k].byteLength)); } }); } head.meshes.push(e); });
    for (var k of Object.keys(R.im)) { var c = R.im[k]; if (!used[k]) { c = document.createElement("canvas"); c.width = c.height = 1; } var b = await new Promise(function (f) { c.toBlob(f, "image/webp", 0.88); }), u = new Uint8Array(await b.arrayBuffer()); head.pics.push([k, at, u.length]); add(u); }
    var t = new TextEncoder().encode(JSON.stringify(head)), l = t.length + (4 - t.length % 4) % 4, h = new Uint8Array(4 + l).fill(32); new DataView(h.buffer).setUint32(0, l, true); h.set(t, 4);
    return new Uint8Array(await new Response(new Blob([h].concat(parts)).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  }
  window.DIRECT = { from: from, pack: pack, which: which, ground: ground, clean: clean };
})();
