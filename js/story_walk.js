/* Klever Kuche story_walk.js -- the proforma's live 3D (KleverKuche/dialogs/shared), copied by tools/light_rooms.py. */

(function () {
  "use strict";
  var STEP = 150, EYE = 1560, TAU = 2 * Math.PI;
  function ground(r, solids) {
    var far = function (x, y) {                                  // how far the nearest thing is
      var d = Math.min(x - r.u0, r.u1 - x, y - r.v0, r.v1 - y);
      for (var i = 0; i < solids.length && d > 0; i++) {
        var b = solids[i], a = Math.max(b[0] - x, 0, x - b[2]), c = Math.max(b[1] - y, 0, y - b[3]);
        if (a < d && c < d) { d = Math.min(d, Math.sqrt(a * a + c * c)); }
      }
      return d;
    };
    var nx = Math.floor((r.u1 - r.u0) / STEP), ny = Math.floor((r.v1 - r.v0) / STEP), all = [], i, j;
    for (j = 0; j <= ny; j++) { for (i = 0; i <= nx; i++) { var x = r.u0 + i * STEP + 40, y = r.v0 + j * STEP + 40; all.push({ i: i, j: j, x: x, y: y, f: far(x, y) }); } }
    var tight = [300, 200, 110];                                 // a narrow way in is still a way in
    for (var q = 0; q < tight.length; q++) {
      var cells = largest(tight[q]);
      if (cells.length > 2) { return make(cells, tight[q] * 0.85); }
    }
    return null;
    function near(c, on) {
      var l = [];
      for (var b = -1; b <= 1; b++) { for (var a = -1; a <= 1; a++) { if ((a || b) && c.i + a >= 0 && c.i + a <= nx && c.j + b >= 0 && c.j + b <= ny) { var o = all[c.i + a + (c.j + b) * (nx + 1)]; if (on[c.i + a + (c.j + b) * (nx + 1)]) { l.push(o); } } } }
      return l;
    }
    function largest(room) {                                     // the floor that hangs together, the largest piece of it
      var on = all.map(function (c) { return c.f >= room ? 1 : 0; }), seen = {}, best = [];
      all.forEach(function (c, k) {
        if (!on[k] || seen[k]) { return; }
        var l = [c]; seen[k] = 1;
        for (var n = 0; n < l.length; n++) { near(l[n], on).forEach(function (o) { var m = o.i + o.j * (nx + 1); if (!seen[m]) { seen[m] = 1; l.push(o); } }); }
        if (l.length > best.length) { best = l; }
      });
      return best;
    }
    function make(cells, slim) {
      var on = {}; cells.forEach(function (c) { on[c.i + c.j * (nx + 1)] = 1; });
      var close = function (x, y) { var b = null; cells.forEach(function (c) { var d = (c.x - x) * (c.x - x) + (c.y - y) * (c.y - y); if (!b || d < b.d) { b = { c: c, d: d }; } }); return { c: b.c, d: Math.sqrt(b.d) }; };
      var line = function (a, b) {
        var n = Math.ceil(Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)) / 60);
        for (var k = 1; k < n; k++) { if (far(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n) < slim) { return false; } }
        return true;
      };
      var way = function (a, x, y) {
        var to = close(x, y).c;
        if (line(a, to)) { return [to]; }
        var from = close(a.x, a.y).c, key = function (c) { return c.i + c.j * (nx + 1); }, by = {}, l = [from], p = [], out = [], me = a, k;
        by[key(from)] = from;
        for (k = 0; k < l.length && !by[key(to)]; k++) { near(l[k], on).forEach(function (o) { if (!by[key(o)]) { by[key(o)] = l[k]; l.push(o); } }); }
        for (var c = to; c; c = c === from ? null : by[key(c)]) { p.unshift(c); }
        for (k = 0; k < p.length;) { var n = p.length - 1; while (n > k && !line(me, p[n])) { n--; } out.push(p[n]); me = p[n]; k = n + 1; }
        return out;
      };
      return { cells: cells, close: close, way: way, far: far };
    }
  }
  function hidden(ax, ay, bx, by, tall) {
    for (var i = 0; i < tall.length; i++) {
      var b = tall[i], dx = bx - ax, dy = by - ay, t0 = 0, t1 = 1, p, q;
      if (Math.abs(dx) < 1e-6) { if (ax < b[0] || ax > b[2]) { continue; } } else { p = (b[0] - ax) / dx; q = (b[2] - ax) / dx; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
      if (Math.abs(dy) < 1e-6) { if (ay < b[1] || ay > b[3]) { continue; } } else { p = (b[1] - ay) / dy; q = (b[3] - ay) / dy; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
      if (t0 < t1) { return true; }
    }
    return false;
  }
  function best(at, fronts, half, tall) {
    var l = [], b = { yaw: 0, s: -1 };
    fronts.forEach(function (f) {
      f.p.forEach(function (p) {
        var x = p[0] - at.x, y = p[1] - at.y, d = Math.sqrt(x * x + y * y) || 1, c = -(x * f.n[0] + y * f.n[1]) / d;
        if (c > 0.12 && !(tall && hidden(at.x, at.y, p[0] + f.n[0] * 40, p[1] + f.n[1] * 40, tall))) { l.push([Math.atan2(-x, y), f.k * c * Math.min(1, d / 1900) / Math.max(1, d / 3600)]); }
      });
    });
    for (var k = 0; k < 48; k++) {
      var yaw = k * Math.PI / 24, s = 0;
      l.forEach(function (q) { var d = Math.abs(q[0] - yaw) % TAU; if (d > Math.PI) { d = TAU - d; } if (d < half) { s += q[1] * (1 - 0.35 * d / half); } });
      if (s > b.s) { b = { yaw: yaw, s: s }; }
    }
    return b;
  }
  function bestPlace(g, fronts, half, tall) {
    var k = Math.ceil(Math.sqrt(g.cells.length / 160)), few = g.cells.filter(function (c) { return c.i % k === 0 && c.j % k === 0; }), one = null;
    (few.length ? few : g.cells).forEach(function (c) { var b = best(c, fronts, half, tall), s = b.s + Math.min(c.f, 900) / 9000; if (!one || s > one.s) { one = { x: c.x, y: c.y, yaw: b.yaw, s: s }; } });
    return one;
  }
  function stops(g, fronts, half, tall, most) {
    var out = [bestPlace(g, fronts, half, tall)];
    while (out.length < (most || 6)) {
      var l = [], n = null;
      g.cells.forEach(function (c) {
        var d = 1e9; out.forEach(function (o) { d = Math.min(d, Math.sqrt((o.x - c.x) * (o.x - c.x) + (o.y - c.y) * (o.y - c.y))); });
        if (d >= 1400) { l.push({ x: c.x, y: c.y, s: Math.min(d, 2400) + Math.min(c.f, 900) * 1.4 }); }
      });
      l.sort(function (a, b) { return b.s - a.s; });
      for (var i = 0, by = Math.max(1, Math.floor(l.length / 60)); i < l.length && !n; i += by) { var b = best(l[i], fronts, half, tall); if (b.s > out[0].s * 0.16) { n = { x: l[i].x, y: l[i].y, yaw: b.yaw, s: b.s }; } }
      if (!n) { break; }
      out.push(n);
    }
    return out;
  }
  var Walk = function (THREE, h) {
    var P = h.P, eye = { x: 0, y: 0, z: EYE, yaw: 0, pitch: 0, zoom: 1 }, r = null, g = null, list = [], go = null, fling = null, rings = null, plan = null, me = null, say = null, told = 0, made = {}, V = new THREE.Vector3();
    var A = { on: false, k: -1 };
    function solids(k, tall) {
      var q = P.rooms[k], out = [], M = new THREE.Matrix4(), low = 1900;
      var add = function (l, e) {                                // a cabinet's bottom covers all its shelves: said once
        l.filter(function (b) { return b[2] - b[0] > 1 && b[3] - b[1] > 1; }).sort(function (a, b) { return (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]); }).forEach(function (b) {
          if (!e.some(function (c) { return c[0] <= b[0] + 2 && c[1] <= b[1] + 2 && c[2] >= b[2] - 2 && c[3] >= b[3] - 2; })) { e.push(b); }
        });
        return e;
      };
      q.insts.forEach(function (j) {
        var it = h.D.insts[j], l = [];
        if (!P.cab[j] || P.cab[j].lo[2] > low) { return; }
        if (P.cab[j].hi[2] > 1700 && P.cab[j].lo[2] < 1200) { tall.push([P.cab[j].lo[0], P.cab[j].lo[1], P.cab[j].hi[0], P.cab[j].hi[1]]); }
        M.fromArray(it.m);
        h.rows(j).forEach(function (row) {
          var b = h.unpack(row), e = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
          for (var c = 0; c < 8; c++) {
            V.set(c & 1 ? b.x1 : b.x0, c & 2 ? b.y1 : b.y0, c & 4 ? b.z1 : b.z0).applyMatrix4(M);
            var u = V.x * q.U[0] + V.y * q.U[1], v = V.x * q.F[0] + V.y * q.F[1];
            e[0] = Math.min(e[0], u); e[1] = Math.min(e[1], v); e[2] = Math.min(e[2], V.z); e[3] = Math.max(e[3], u); e[4] = Math.max(e[4], v); e[5] = Math.max(e[5], V.z);
          }
          if (e[2] < low && e[5] > 60) { l.push([e[0], e[1], e[3], e[4]]); }
        });
        out = out.concat(add(l, []));
      });
      q.stubs.forEach(function (b) { if (b[2] < 1200 && b[5] > 1700) { tall.push([b[0], b[1], b[3], b[4]]); } if (b[2] < low && b[5] > 60) { out.push([b[0], b[1], b[3], b[4]]); } });
      var cell = {}, C = 100;
      h.others().forEach(function (o) {
        o.updateMatrixWorld(true);
        o.traverse(function (m) {
          if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) { return; }
          var p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count, T = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
          for (var i = 0; i + 2 < n; i += 3) {
            for (var a = 0; a < 3; a++) { V.fromBufferAttribute(p, ix ? ix.getX(i + a) : i + a).applyMatrix4(m.matrixWorld); T[a][0] = V.x * q.U[0] + V.y * q.U[1]; T[a][1] = V.x * q.F[0] + V.y * q.F[1]; T[a][2] = V.z; }
            var z0 = Math.min(T[0][2], T[1][2], T[2][2]), z1 = Math.max(T[0][2], T[1][2], T[2][2]);
            if (z0 > low || z1 < 100) { continue; }
            var u0 = Math.min(T[0][0], T[1][0], T[2][0]), u1 = Math.max(T[0][0], T[1][0], T[2][0]), v0 = Math.min(T[0][1], T[1][1], T[2][1]), v1 = Math.max(T[0][1], T[1][1], T[2][1]);
            if (u1 < q.u0 || u0 > q.u1 || v1 < q.v0 || v0 > q.v1) { continue; }
            for (var y = Math.floor(Math.max(v0, q.v0) / C); y <= Math.floor(Math.min(v1, q.v1) / C); y++) { for (var x = Math.floor(Math.max(u0, q.u0) / C); x <= Math.floor(Math.min(u1, q.u1) / C); x++) { cell[x + "," + y] = [x * C, y * C, (x + 1) * C, (y + 1) * C]; } }
          }
        });
      });
      return add(Object.keys(cell).map(function (c) { return cell[c]; }), out);
    }
    function frontsOf(k, only) {
      return P.rooms[k].insts.filter(function (j) { return P.cab[j] && P.cab[j].n > 2 && (!only || only.indexOf(j) >= 0); }).map(function (j) {
        var c = P.cab[j], ax = Math.abs(c.fl[0]) > 0.7 ? 0 : 1, al = 1 - ax, at = c.fl[ax] > 0 ? c.hi[ax] : c.lo[ax];
        return { n: c.fl, k: (c.hi[al] - c.lo[al]) * (c.hi[2] - c.lo[2]) / 3e6, p: [0.17, 0.5, 0.83].map(function (t) { var p = []; p[ax] = at; p[al] = c.lo[al] + (c.hi[al] - c.lo[al]) * t; return p; }) };
      });
    }
    function roomFor(only) {                                     // a line of the paper may stand in two rooms: the one with the most of it
      var w = {}, k = -1;
      (only || []).forEach(function (j) { var c = P.cab[j], q = P.of[j]; if (c && q >= 0) { w[q] = (w[q] || 0) + c.w; if (k < 0 || w[q] > w[k]) { k = q; } } });
      return k < 0 ? h.home : k;
    }
    A.fov = function (a) { return a < 0.8 ? 90 : (a < 1.3 ? 80 : 72); };
    var half = function () { return Math.atan(Math.tan(A.fov(h.cam.aspect) * Math.PI / 360) * h.cam.aspect) * 0.92; };
    A.seat = function (cam) {
      var cp = Math.cos(eye.pitch), du = -Math.sin(eye.yaw) * cp, dv = Math.cos(eye.yaw) * cp;
      cam.position.set(r.U[0] * eye.x + r.F[0] * eye.y, r.U[1] * eye.x + r.F[1] * eye.y, eye.z);
      cam.lookAt(V.set(cam.position.x + r.U[0] * du + r.F[0] * dv, cam.position.y + r.U[1] * du + r.F[1] * dv, eye.z - Math.sin(eye.pitch)));
      cam.near = 24; cam.far = 90000; cam.fov = Math.min(100, 2 * Math.atan(Math.tan(A.fov(cam.aspect) * Math.PI / 360) / eye.zoom) * 180 / Math.PI);
      cam.updateProjectionMatrix();
    };
    A.turn = function (dx, dy) {
      var k = h.cam.fov * Math.PI / 180 / Math.max(1, h.high());
      eye.yaw += dx * k * 1.15; eye.pitch = Math.min(1.25, Math.max(-1.1, eye.pitch - dy * k)); mark();
    };
    A.zoom = function (f) { eye.zoom = Math.min(2.8, Math.max(0.85, eye.zoom * f)); };
    A.hold = function () { fling = null; };
    A.fling = function (vx, vy) { fling = h.reduced ? null : [vx, vy]; };
    function stride(pts, yaw, ms) {
      var p = [{ x: eye.x, y: eye.y }].concat(pts), l = [0], y = yaw === undefined ? eye.yaw : yaw, i;
      for (i = 1; i < p.length; i++) { l.push(l[i - 1] + Math.sqrt((p[i].x - p[i - 1].x) * (p[i].x - p[i - 1].x) + (p[i].y - p[i - 1].y) * (p[i].y - p[i - 1].y))); }
      while (y - eye.yaw > Math.PI) { y -= TAU; }
      while (y - eye.yaw < -Math.PI) { y += TAU; }
      go = { p: p, l: l, y0: eye.yaw, y: y, t: 0, ms: h.reduced ? 1 : ms || Math.min(2600, Math.max(480, l[l.length - 1] * 0.55, Math.abs(y - eye.yaw) * 420)) };
      fling = null; h.kick();
    }
    A.step = function (dt) {                                     // => something still moves
      if (go) {
        go.t += dt;
        var k = Math.min(1, go.t / go.ms), e = k * k * (3 - 2 * k), d = go.l[go.l.length - 1] * e, i = 1;
        while (i < go.l.length - 1 && go.l[i] < d) { i++; }
        if (go.p.length > 1) { var a = go.p[i - 1], b = go.p[i], t = Math.min(1, (d - go.l[i - 1]) / Math.max(1, go.l[i] - go.l[i - 1])); eye.x = a.x + (b.x - a.x) * t; eye.y = a.y + (b.y - a.y) * t; }
        eye.yaw = go.y0 + (go.y - go.y0) * e;
        if (k >= 1) { go = null; }
        mark(); return true;
      }
      if (fling) {
        A.turn(fling[0] * dt, fling[1] * dt);
        var s = Math.exp(-dt / 170); fling[0] *= s; fling[1] *= s;
        if (Math.abs(fling[0]) + Math.abs(fling[1]) < 0.02) { fling = null; }
        return true;
      }
      return false;
    };
    A.go = function (x, y, yaw, ms) { stride(g.way(eye, x, y), yaw, ms); hush(); };
    function draw3() {
      if (rings) { h.S.remove(rings); rings.traverse(function (o) { if (o.geometry) { o.geometry.dispose(); } }); rings = null; }
      if (!A.on) { return; }
      rings = new THREE.Group(); rings.matrixAutoUpdate = false;
      rings.matrix.set(r.U[0], r.F[0], 0, 0, r.U[1], r.F[1], 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
      var mat = function (o) { return new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false }); }, m1 = mat(0.8), m2 = mat(0.32);
      list.forEach(function (s) {
        [[new THREE.RingGeometry(118, 142, 40), m1], [new THREE.CircleGeometry(104, 36), m2]].forEach(function (q) { var o = new THREE.Mesh(q[0], q[1]); q[0].translate(s.x, s.y, 14); o.raycast = function () {}; o.renderOrder = 3; rings.add(o); });
      });
      h.S.add(rings); rings.updateMatrixWorld(true);
    }
    var NS = "http://www.w3.org/2000/svg";
    function el(n, a, kids) { var e = document.createElementNS(NS, n); Object.keys(a || {}).forEach(function (k) { e.setAttribute(k, a[k]); }); (kids || []).forEach(function (c) { e.appendChild(c); }); return e; }
    function drawPlan() {
      if (plan) { plan.parentNode && plan.parentNode.removeChild(plan); plan = me = null; }
      if (!A.on) { return; }
      var host = h.host(), box = host.getBoundingClientRect(), m = 170, w = r.u1 - r.u0 + 2 * m, d = r.v1 - r.v0 + 2 * m;
      var s = Math.min(Math.min(210, Math.max(128, box.width * 0.32)) / w, Math.min(180, box.height * 0.2) / d);
      var X = function (u) { return r.u1 + m - u; }, Y = function (v) { return v - r.v0 + m; }, up = el("g"), mm = function (x) { return (x / s).toFixed(1); };
      var rect = function (a, b, c, e, more) { up.appendChild(el("rect", Object.assign({ x: Math.min(X(a), X(c)), y: Math.min(Y(b), Y(e)), width: Math.abs(c - a), height: Math.abs(e - b) }, more))); };
      rect(r.u0, r.v0, r.u1, r.v1, { fill: "#f3efe6" });
      r.insts.map(function (j) { return P.cab[j]; }).filter(function (c) { return c && c.hi[0] - c.lo[0] > 40 && c.hi[1] - c.lo[1] > 40; }).sort(function (a, b) { return a.hi[2] - b.hi[2]; }).forEach(function (c) {
        var high = c.lo[2] > 1200;
        rect(c.lo[0], c.lo[1], c.hi[0], c.hi[1], { fill: high ? "none" : "#d9c39a", stroke: "#8d7a52", "stroke-width": mm(1), "stroke-dasharray": high ? mm(3) + " " + mm(2.5) : "none" });
      });
      r.stubs.forEach(function (b) { if (b[2] < 60) { rect(b[0], b[1], b[3], b[4], { fill: "#3b3a37" }); } });
      rect(r.u0, r.v0, r.u1, r.v1, { fill: "none", stroke: "#3b3a37", "stroke-width": mm(3.4) });
      r.win.forEach(function (x) {
        var a = x.side < 2 ? [[r.u0, r.u1][x.side], x.a0, [r.u0, r.u1][x.side], x.a1] : [x.a0, [r.v0, r.v1][x.side - 2], x.a1, [r.v0, r.v1][x.side - 2]];
        up.appendChild(el("line", { x1: X(a[0]), y1: Y(a[1]), x2: X(a[2]), y2: Y(a[3]), stroke: "#9cc4dd", "stroke-width": mm(2.6) }));
      });
      (r.doors || []).forEach(function (x) {
        var a = x.side < 2 ? [[r.u0, r.u1][x.side], x.a0, [r.u0, r.u1][x.side], x.a1] : [x.a0, [r.v0, r.v1][x.side - 2], x.a1, [r.v0, r.v1][x.side - 2]];
        up.appendChild(el("line", { x1: X(a[0]), y1: Y(a[1]), x2: X(a[2]), y2: Y(a[3]), stroke: "#f3efe6", "stroke-width": mm(3.8) }));
      });
      list.forEach(function (q) { up.appendChild(el("circle", { cx: X(q.x), cy: Y(q.y), r: mm(4.5), fill: "#fff", stroke: "#8a6a0c", "stroke-width": mm(1.6) })); });
      me = el("g", {}, [el("path", { d: "M0 0L" + mm(-15) + " " + mm(-27) + "A" + mm(31) + " " + mm(31) + " 0 0 1 " + mm(15) + " " + mm(-27) + "Z", fill: "#2563c9", opacity: 0.3 }), el("circle", { r: mm(5.6), fill: "#2563c9", stroke: "#fff", "stroke-width": mm(1.8) })]);
      up.appendChild(me);
      var svg = el("svg", { viewBox: "0 0 " + w + " " + d, width: Math.round(w * s), height: Math.round(d * s), role: "img", "aria-label": "The plan of the room: tap where you want to stand" }, [up]);
      plan = document.createElement("div"); plan.className = "l3plan"; plan.appendChild(svg); host.appendChild(plan);
      plan.addEventListener("click", function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var b = svg.getBoundingClientRect(), u = r.u1 + m - (ev.clientX - b.left) / b.width * w, v = r.v0 - m + (ev.clientY - b.top) / b.height * d, near = null;
        list.forEach(function (q) { if (Math.sqrt((q.x - u) * (q.x - u) + (q.y - v) * (q.y - v)) * s < 13) { near = q; } });
        if (near) { A.go(near.x, near.y, near.yaw); } else { var c = g.close(u, v).c; A.go(c.x, c.y, best(c, frontsOf(A.k), half(), g.tall).yaw); }
      });
      mark(); A.box = { X: X, Y: Y, s: s };
    }
    function mark() { if (me) { me.setAttribute("transform", "translate(" + (r.u1 + 170 - eye.x).toFixed(0) + "," + (eye.y - r.v0 + 170).toFixed(0) + ") rotate(" + (180 - eye.yaw * 180 / Math.PI).toFixed(1) + ")"); } }
    function hush() { if (say) { var e = say; say = null; e.className += " off"; setTimeout(function () { if (e.parentNode) { e.parentNode.removeChild(e); } }, 600); } }
    A.hush = hush;
    function enter(k) {                                          // false: nobody fits in there
      if (made[k] === undefined) { var tall = []; made[k] = ground(P.rooms[k], solids(k, tall)); if (made[k]) { made[k].tall = tall; } }
      if (!made[k]) { return false; }
      r = P.rooms[k]; g = made[k]; A.k = k; list = stops(g, frontsOf(k), half(), g.tall);
      return true;
    }
    function stand(s) { eye.x = s.x; eye.y = s.y; eye.yaw = s.yaw; eye.z = Math.min(EYE, r.h - 250); eye.pitch = h.cam.aspect < 1 ? 0.08 : 0.03; eye.zoom = 1; go = fling = null; }
    function placeOf(only) { var f = only ? frontsOf(A.k, only) : []; return f.length ? bestPlace(g, f, half(), g.tall) : list[0]; }
    A.start = function (only) {
      if (!enter(roomFor(only))) { return false; }
      A.on = true; stand(placeOf(only)); draw3(); drawPlan();
      hush();
      if (told++ < 2) { say = document.createElement("div"); say.className = "l3tell"; say.textContent = "Drag to look. Tap the floor to walk."; h.host().appendChild(say); setTimeout(hush, 6000); }
      return true;
    };
    A.stop = function () { if (!A.on) { return; } A.on = false; go = fling = null; hush(); draw3(); drawPlan(); };
    A.part = function (only) {
      if (!A.on) { return; }
      var k = roomFor(only), was = A.k;
      if (k !== was && !enter(k)) { return; }
      var s = placeOf(only);
      if (k !== was) { stand(s); draw3(); drawPlan(); } else { A.go(s.x, s.y, s.yaw); }
    };
    A.fit = function () { if (A.on) { drawPlan(); } };
    A.tap = function (hit) {
      hush();
      if (!A.on || !hit) { return; }
      var j = h.owner(hit.object);
      if (j >= 0) { h.open(j); return; }
      if (hit.point.z > 40) { return; }
      var u = hit.point.x * r.U[0] + hit.point.y * r.U[1], v = hit.point.x * r.F[0] + hit.point.y * r.F[1], c = g.close(u, v), s = null;
      list.forEach(function (q) { if (Math.sqrt((q.x - u) * (q.x - u) + (q.y - v) * (q.y - v)) < 240) { s = q; } });
      if (s) { A.go(s.x, s.y); } else if (c.d < 1100) { A.go(c.c.x, c.c.y); }
    };
    A.key = function (k) {                                       // at a desk: the arrows
      var f = k === "ArrowUp" ? 1 : (k === "ArrowDown" ? -1 : 0);
      if (f) { var c = g.close(eye.x - Math.sin(eye.yaw) * 450 * f, eye.y + Math.cos(eye.yaw) * 450 * f); if (c.d < 260) { stride([c.c], undefined, 220); } } else if (k === "ArrowLeft") { stride([], eye.yaw + 0.3, 200); } else if (k === "ArrowRight") { stride([], eye.yaw - 0.3, 200); } else { return false; }
      hush(); return true;
    };
    A.eye = eye;
    A.look = function () { return { room: A.k, eye: { x: eye.x, y: eye.y, z: eye.z, yaw: eye.yaw, pitch: eye.pitch, zoom: eye.zoom }, stops: list, ground: g, going: !!go }; };
    return A;
  };
  Walk.ground = ground; Walk.stops = stops; Walk.best = best; Walk.bestPlace = bestPlace;
  if (typeof window !== "undefined") { window.KKWalk = Walk; }
  if (typeof module !== "undefined" && module.exports) { module.exports = Walk; }
})();
