/* kleverkuche.com "Plan your room": a plan laid out by KKPLAN.layout -> a room for the 3D engine (rooms3d.js load()).
   Walls stand as the sales page stands them (app.js roomWalls / toWorld): a straight run along the back, an L turning
   to the right, a U with Wall A on the left so its open side faces the visitor. Every cabinet is built from its kind's
   REAL parts (js/kinds-data.js, own frame: x across, y into the wall, z up); doors hinge on their front outer edge,
   drawers slide out of their own wall, a door beside drawers never opens into them (the profile's rule).
   Engine frame: x right, y INTO the back wall, z up, millimetres. */
(function (root) {
  'use strict';
  var V_OUT = [[0, 1], [-1, 0], [0, -1], [1, 0]];   // three.js (x, z) a wall's cabinets face, by direction

  function startOf(shape, lens) { return shape === 'u' ? { x: 0, z: lens[0] } : { x: 0, z: 0 }; }
  function dirsOf(shape) { return shape === 'u' ? [3, 0, 1] : shape === 'l' ? [0, 1] : [0]; }
  // app.js toWorld: a span along a wall (u from its start, v out of its face) -> world x / z spans (z towards the viewer)
  function toWorld(rw, u0, u1, v0, v1) {
    switch (rw.dir) {
      case 0: return { x0: rw.sx + u0, x1: rw.sx + u1, z0: rw.sz + v0, z1: rw.sz + v1 };
      case 1: return { x0: rw.sx - v1, x1: rw.sx - v0, z0: rw.sz + u0, z1: rw.sz + u1 };
      case 2: return { x0: rw.sx - u1, x1: rw.sx - u0, z0: rw.sz - v1, z1: rw.sz - v0 };
      default: return { x0: rw.sx + v0, x1: rw.sx + v1, z0: rw.sz - u1, z1: rw.sz - u0 };
    }
  }
  // the same place as a matrix (x right, y into the back wall, z up): how the lit room (plan-live.js) stands a cabinet
  function stand(rw, u, deep, up) {
    var t = [[1, 0], [0, -1], [-1, 0], [0, 1]][rw.dir];
    var x = [rw.sx + u, rw.sx - deep, rw.sx - u, rw.sx + deep][rw.dir], y = [-rw.sz - deep, -rw.sz - u, -rw.sz + deep, -rw.sz + u][rw.dir];
    return [t[0], t[1], 0, 0, -t[1], t[0], 0, 0, 0, 0, 1, 0, x, y, up, 1];
  }
  function walls(shape, lay) {
    var lens = lay.map(function (w) { return Math.max(w.len, w.run); });
    var s = startOf(shape, lens), x = s.x, z = s.z, out = [];
    dirsOf(shape).slice(0, lay.length).forEach(function (dir, i) {
      out.push({ dir: dir, sx: x, sz: z, len: lens[i] });
      if (dir === 0) { x += lens[i]; } else if (dir === 1) { z += lens[i]; } else if (dir === 2) { x -= lens[i]; } else { z -= lens[i]; }
    });
    return out;
  }

  // plan + layout + kinds -> { key, name, cabs, parts, doors, drawers, box, wallSegs, plan: 1 }
  function build(key, name, shape, lay, K, mats, opts) {
    opts = opts || {};
    var rws = walls(shape, lay), parts = [], doors = [], drawers = [], cabs = [], segs = [];
    var dGeo = [], wGeo = [];   // per wall: door hinges / drawer spans in the wall's own u, for the blockers
    lay.forEach(function (w, wi) {
      var rw = rws[wi], out = V_OUT[rw.dir];
      var e = toWorld(rw, 0, rw.len, -2, -1);
      segs.push({ x0: e.x0, z0: e.z0, x1: e.x1, z1: e.z1, nx: out[0], nz: out[1], len: rw.len });
      w.placed.forEach(function (p) {
        var k = p.kind, ci = cabs.length, ymax = 0, d0 = doors.length, r0 = drawers.length;
        cabs.push({ key: k.key, name: k.name, wall: wi, i: p.i, x: p.x, sig: k.key + '@' + wi + ':' + p.x });
        k.parts.forEach(function (q) { if (q[4] > ymax) { ymax = q[4]; } });
        cabs[ci].m = stand(rw, p.x, ymax, p.y); cabs[ci].type = k.type; cabs[ci].w = k.w;
        k.parts.forEach(function (q) {
          var sp = toWorld(rw, p.x + q[0], p.x + q[3], ymax - q[4], ymax - q[1]);
          var mov = q[7], mid = q[8];
          if (mov === 1 && mid >= 0) { mid += d0; } else if (mov === 2 && mid >= 0) { mid += r0; }
          // engine part: x, y (into the back wall = -z), z (up)
          parts.push([sp.x0, -sp.z1, p.y + q[2], sp.x1, -sp.z0, p.y + q[5], mats[q[6]], ci, mid >= 0 ? mov : 0, mid >= 0 ? mid : -1]);
        });
        (k.dr || []).forEach(function (d) {
          var hp = toWorld(rw, p.x + d[0], p.x + d[0], ymax - (d[2] - 18), ymax - (d[2] - 18));
          doors.push({ hx: hp.x0, hz: hp.z0, sign: d[1], blk: [] });
          dGeo.push({ wall: wi, u: p.x + d[0], left: d[1] < 0, z0: p.y + d[3], z1: p.y + d[4] });
        });
        (k.dw || []).forEach(function (r) {
          drawers.push({ slide: r[0], nx: out[0], nz: out[1] });
          wGeo.push({ wall: wi, u0: p.x + r[1], u1: p.x + r[2], z0: p.y + r[3], z1: p.y + r[4] });
        });
      });
    });
    // a door hinged right beside a drawer unit never opens with those drawers (same wall, same height band)
    dGeo.forEach(function (d, i) {
      wGeo.forEach(function (r, k) {
        if (r.wall !== d.wall || Math.min(d.z1, r.z1) - Math.max(d.z0, r.z0) <= 20) { return; }
        if ((d.left && d.u - r.u1 >= -60 && d.u - r.u1 <= 8) || (!d.left && r.u0 - d.u >= -8 && r.u0 - d.u <= 60)) { doors[i].blk.push(k); }
      });
    });
    // evening light: one LED strip per wall under its wall units (one lamp a wall), a glow behind glass wall doors
    lay.forEach(function (w, wi) {
      var rw = rws[wi], hung = w.placed.filter(function (p) { return p.kind.type === 'wall'; });
      if (!hung.length) { return; }
      var u0 = Math.min.apply(null, hung.map(function (p) { return p.x; })), u1 = Math.max.apply(null, hung.map(function (p) { return p.x + p.w; }));
      var y = Math.min.apply(null, hung.map(function (p) { return p.y; }));
      var sp = toWorld(rw, u0 + 25, u1 - 25, 280, 300);
      parts.push([sp.x0, -sp.z1, y - 6, sp.x1, -sp.z0, y - 1, 'led', -1, 0, -1]);
      hung.forEach(function (p) {
        if (!p.kind.alu) { return; }
        var g = toWorld(rw, p.x + 30, p.x + p.w - 30, 18, 20);
        parts.push([g.x0, -g.z1, p.y + 30, g.x1, -g.z0, p.y + p.h - 30, 'glow', -1, 0, -1]);
      });
    });
    // the worktop over the floor units of a kitchen (shown for the look; it is not in the estimate)
    if (opts.worktop) {
      lay.forEach(function (w, wi) {
        var rw = rws[wi], spans = [];
        w.placed.forEach(function (p) {
          if (p.y !== 0 || p.h > 1200 || p.kind.type === 'open') { return; }
          var last = spans[spans.length - 1];
          if (last && Math.abs(last[1] - p.x) < 2 && last[2] === p.h) { last[1] = p.x + p.w; } else { spans.push([p.x, p.x + p.w, p.h]); }
        });
        // after a corner the last wall's worktop already runs into the corner, 600 out from that wall: this wall's top
        // starts there (an L corner's return reaches 900, a blind one 550 -- no gap over the corner, no doubled stone)
        var turn = wi > 0 && lay[wi - 1].placed.some(function (p) { return p.y === 0 && p.h <= 1200 && p.kind.corner; });
        if (turn && spans.length && spans[0][0] <= 1200) { spans[0][0] = 600; }
        spans.forEach(function (s) {
          var sp = toWorld(rw, s[0], s[1], 0, 600);
          parts.push([sp.x0, -sp.z1, s[2], sp.x1, -sp.z0, s[2] + 20, 'stone', -1, 0, -1]);
        });
      });
    }
    var xs = [], ys = [], zs = [];
    parts.forEach(function (p) { xs.push(p[0], p[3]); ys.push(p[1], p[4]); zs.push(p[2], p[5]); });
    if (!parts.length) { xs = [0, 1000]; ys = [0, 600]; zs = [0, 900]; }
    return { key: key, name: name, plan: 1, cabs: cabs, parts: parts, doors: doors, drawers: drawers, wallSegs: segs,
             box: [Math.min.apply(null, xs), Math.max.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, ys), Math.min.apply(null, zs), Math.max.apply(null, zs)] };
  }
  var api = { build: build, walls: walls, toWorld: toWorld };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; } else { root.KKPLANROOM = api; }
})(typeof window !== 'undefined' ? window : this);
