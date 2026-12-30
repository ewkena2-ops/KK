/* Klever Kuche story_room.js -- the proforma's live 3D (KleverKuche/dialogs/shared), copied by tools/light_rooms.py. */

(function () {
  "use strict";
  if (typeof window === "undefined") { return; }
  function KERNEL() {
    var S = null, BV = [null, null, null], PB = null, STK = new Int32Array(128);
    var hB = -1, hT = 0, hS = 0;                                 // the last hit: box (-1 the shell), distance, side
    var SO = -2;                                                 // -2 all boards; else only this cabinet's own and the room's (story_room.js alone)
    function tree(ids, box) {
      var n = ids.length, nb = new Float32Array(Math.max(1, 2 * n) * 6), nl = new Int32Array(Math.max(1, 2 * n) * 2), ord = Int32Array.from(ids), used = 0;
      if (!n) { return { nb: nb, nl: nl, ord: ord, n: 0 }; }
      function make(s, e) {
        var me = used++, o = me * 6, k, i, b;
        var lo = [1e30, 1e30, 1e30], hi = [-1e30, -1e30, -1e30], cl = [1e30, 1e30, 1e30], ch = [-1e30, -1e30, -1e30];
        for (i = s; i < e; i++) {
          b = ord[i] * 6;
          for (k = 0; k < 3; k++) {
            if (box[b + k] < lo[k]) { lo[k] = box[b + k]; }
            if (box[b + k + 3] > hi[k]) { hi[k] = box[b + k + 3]; }
            var c = box[b + k] + box[b + k + 3];
            if (c < cl[k]) { cl[k] = c; }
            if (c > ch[k]) { ch[k] = c; }
          }
        }
        for (k = 0; k < 3; k++) { nb[o + k] = lo[k] - 0.01; nb[o + k + 3] = hi[k] + 0.01; }
        var cnt = e - s;
        if (cnt <= 2) { nl[me * 2] = s; nl[me * 2 + 1] = -cnt; return me; }
        var best = 1e30, bk = -1, bs = 0, NB = 12;
        for (k = 0; k < 3; k++) {
          var w = ch[k] - cl[k];
          if (w < 1e-3) { continue; }
          var bn = new Int32Array(NB), bb = new Float64Array(NB * 6);
          for (i = 0; i < NB; i++) { bb[i * 6] = bb[i * 6 + 1] = bb[i * 6 + 2] = 1e30; bb[i * 6 + 3] = bb[i * 6 + 4] = bb[i * 6 + 5] = -1e30; }
          for (i = s; i < e; i++) {
            b = ord[i] * 6;
            var q = Math.min(NB - 1, Math.floor((box[b + k] + box[b + k + 3] - cl[k]) / w * NB)), t = q * 6;
            bn[q]++;
            for (var a = 0; a < 3; a++) { if (box[b + a] < bb[t + a]) { bb[t + a] = box[b + a]; } if (box[b + a + 3] > bb[t + a + 3]) { bb[t + a + 3] = box[b + a + 3]; } }
          }
          var ra = new Float64Array(NB), acc = [1e30, 1e30, 1e30, -1e30, -1e30, -1e30], cn = 0;
          var area = function (x) { var p = Math.max(0, x[3] - x[0]), r = Math.max(0, x[4] - x[1]), u = Math.max(0, x[5] - x[2]); return p * r + r * u + u * p; };
          var grow = function (x, t2) { for (var z = 0; z < 3; z++) { x[z] = Math.min(x[z], bb[t2 + z]); x[z + 3] = Math.max(x[z + 3], bb[t2 + z + 3]); } };
          for (i = NB - 1; i > 0; i--) { grow(acc, i * 6); cn += bn[i]; ra[i] = cn ? area(acc) * cn : 0; }
          acc = [1e30, 1e30, 1e30, -1e30, -1e30, -1e30]; cn = 0;
          for (i = 0; i < NB - 1; i++) {
            grow(acc, i * 6); cn += bn[i];
            if (!cn || cn === cnt) { continue; }
            var cost = area(acc) * cn + ra[i + 1];
            if (cost < best) { best = cost; bk = k; bs = i; }
          }
        }
        var m;
        if (bk < 0) { m = (s + e) >> 1; } else {
          m = s;
          for (i = s; i < e; i++) {
            b = ord[i] * 6;
            if (Math.min(NB - 1, Math.floor((box[b + bk] + box[b + bk + 3] - cl[bk]) / (ch[bk] - cl[bk]) * NB)) <= bs) { var sw = ord[i]; ord[i] = ord[m]; ord[m] = sw; m++; }
          }
          if (m === s || m === e) { m = (s + e) >> 1; }
        }
        var l = make(s, m), r = make(m, e);
        nl[me * 2] = l; nl[me * 2 + 1] = r;
        return me;
      }
      make(0, n);
      return { nb: nb, nl: nl, ord: ord, n: n };
    }
    function boxHit(b, ox, oy, oz, dx, dy, dz, tm) {
      var r = S.rot[b], x0, x1, y0, y1, z0, z1, o;
      if (r < 0) {
        o = b * 6;
        x0 = S.box[o]; y0 = S.box[o + 1]; z0 = S.box[o + 2]; x1 = S.box[o + 3]; y1 = S.box[o + 4]; z1 = S.box[o + 5];
      } else {
        o = r * 15;
        var R = S.R, px = ox - R[o], py = oy - R[o + 1], pz = oz - R[o + 2];
        ox = R[o + 6] * px + R[o + 7] * py + R[o + 8] * pz; oy = R[o + 9] * px + R[o + 10] * py + R[o + 11] * pz; oz = R[o + 12] * px + R[o + 13] * py + R[o + 14] * pz;
        px = dx; py = dy; pz = dz;
        dx = R[o + 6] * px + R[o + 7] * py + R[o + 8] * pz; dy = R[o + 9] * px + R[o + 10] * py + R[o + 11] * pz; dz = R[o + 12] * px + R[o + 13] * py + R[o + 14] * pz;
        x1 = R[o + 3]; y1 = R[o + 4]; z1 = R[o + 5]; x0 = -x1; y0 = -y1; z0 = -z1;
      }
      var tn = -1e30, tf = tm, s = 0, ta, tb, iv;
      if (dx !== 0) { iv = 1 / dx; if (iv > 0) { ta = (x0 - ox) * iv; tb = (x1 - ox) * iv; if (ta > tn) { tn = ta; s = 0; } } else { ta = (x1 - ox) * iv; tb = (x0 - ox) * iv; if (ta > tn) { tn = ta; s = 1; } } if (tb < tf) { tf = tb; } } else if (ox < x0 || ox > x1) { return -1; }
      if (dy !== 0) { iv = 1 / dy; if (iv > 0) { ta = (y0 - oy) * iv; tb = (y1 - oy) * iv; if (ta > tn) { tn = ta; s = 2; } } else { ta = (y1 - oy) * iv; tb = (y0 - oy) * iv; if (ta > tn) { tn = ta; s = 3; } } if (tb < tf) { tf = tb; } } else if (oy < y0 || oy > y1) { return -1; }
      if (tn > tf) { return -1; }
      if (dz !== 0) { iv = 1 / dz; if (iv > 0) { ta = (z0 - oz) * iv; tb = (z1 - oz) * iv; if (ta > tn) { tn = ta; s = 4; } } else { ta = (z1 - oz) * iv; tb = (z0 - oz) * iv; if (ta > tn) { tn = ta; s = 5; } } if (tb < tf) { tf = tb; } } else if (oz < z0 || oz > z1) { return -1; }
      if (tn > tf || tn <= 0) { return -1; }                     // (a ray that starts inside a box is not stopped by it)
      hS = s;
      return tn;
    }
    function trace(T, ox, oy, oz, dx, dy, dz, tm, any) {
      hB = -1; hT = tm;
      if (!T.n) { return -1; }
      var nb = T.nb, nl = T.nl, ord = T.ord, sp = 0, cur = 0, side = 0;
      var ix = 1 / (dx || 1e-20), iy = 1 / (dy || 1e-20), iz = 1 / (dz || 1e-20);
      function near(i) {
        var o = i * 6, a, b, t0, t1;
        a = (nb[o] - ox) * ix; b = (nb[o + 3] - ox) * ix;
        if (a < b) { t0 = a; t1 = b; } else { t0 = b; t1 = a; }
        a = (nb[o + 1] - oy) * iy; b = (nb[o + 4] - oy) * iy;
        if (a > b) { var q = a; a = b; b = q; }
        if (a > t0) { t0 = a; } if (b < t1) { t1 = b; }
        a = (nb[o + 2] - oz) * iz; b = (nb[o + 5] - oz) * iz;
        if (a > b) { var q2 = a; a = b; b = q2; }
        if (a > t0) { t0 = a; } if (b < t1) { t1 = b; }
        return t1 >= t0 && t1 > 0 && t0 < hT ? (t0 > 0 ? t0 : 0) : -1;
      }
      if (near(0) < 0) { return -1; }
      for (;;) {
        var r = nl[cur * 2 + 1];
        if (r < 0) {
          for (var i = nl[cur * 2], e = i - r; i < e; i++) {
            if (SO > -2 && S.ow[ord[i]] >= 0 && S.ow[ord[i]] !== SO) { continue; }
            var t = boxHit(ord[i], ox, oy, oz, dx, dy, dz, hT);
            if (t > 0 && t < hT) { hT = t; hB = ord[i]; side = hS; if (any) { return hB; } }
          }
          if (!sp) { break; }
          cur = STK[--sp];
          continue;
        }
        var l = nl[cur * 2], a1 = near(l), a2 = near(r);
        if (a1 < 0 && a2 < 0) { if (!sp) { break; } cur = STK[--sp]; continue; }
        if (a1 < 0) { cur = r; } else if (a2 < 0) { cur = l; } else if (a1 <= a2) { cur = l; STK[sp++] = r; } else { cur = r; STK[sp++] = l; }
      }
      hS = side;
      return hB;
    }
    function covered(T, x, y, z) {
      var R = S.room;
      if (x < R.u0 || x > R.u1 || y < R.v0 || y > R.v1 || z < 0 || z > R.h) { return true; }
      if (!T.n) { return false; }
      var nb = T.nb, nl = T.nl, ord = T.ord, sp = 0, cur = 0;
      for (;;) {
        var o = cur * 6, r = nl[cur * 2 + 1], inn = x >= nb[o] && x <= nb[o + 3] && y >= nb[o + 1] && y <= nb[o + 4] && z >= nb[o + 2] && z <= nb[o + 5];
        if (inn && r >= 0) { STK[sp++] = r; cur = nl[cur * 2]; continue; }
        if (inn) {
          for (var i = nl[cur * 2], e = i - r; i < e; i++) {
            var b = ord[i], q = S.rot[b], k = b * 6, m = 0.15;
            if (SO > -2 && S.ow[b] >= 0 && S.ow[b] !== SO) { continue; }
            if (q < 0) {
              if (x > S.box[k] + m && x < S.box[k + 3] - m && y > S.box[k + 1] + m && y < S.box[k + 4] - m && z > S.box[k + 2] + m && z < S.box[k + 5] - m) { return true; }
            } else {
              k = q * 15;
              var px = x - S.R[k], py = y - S.R[k + 1], pz = z - S.R[k + 2];
              if (Math.abs(S.R[k + 6] * px + S.R[k + 7] * py + S.R[k + 8] * pz) < S.R[k + 3] - m && Math.abs(S.R[k + 9] * px + S.R[k + 10] * py + S.R[k + 11] * pz) < S.R[k + 4] - m &&
                  Math.abs(S.R[k + 12] * px + S.R[k + 13] * py + S.R[k + 14] * pz) < S.R[k + 5] - m) { return true; }
            }
          }
        }
        if (!sp) { return false; }
        cur = STK[--sp];
      }
    }
    var xS = 0, xT = 0, xW = -1;
    function exit(ox, oy, oz, dx, dy, dz) {
      var R = S.room, t = 1e30, s = 0, q;
      if (dx < 0) { q = (R.u0 - ox) / dx; if (q < t) { t = q; s = 0; } } else if (dx > 0) { q = (R.u1 - ox) / dx; if (q < t) { t = q; s = 1; } }
      if (dy < 0) { q = (R.v0 - oy) / dy; if (q < t) { t = q; s = 2; } } else if (dy > 0) { q = (R.v1 - oy) / dy; if (q < t) { t = q; s = 3; } }
      if (dz < 0) { q = -oz / dz; if (q < t) { t = q; s = 4; } } else if (dz > 0) { q = (R.h - oz) / dz; if (q < t) { t = q; s = 5; } }
      xS = s; xT = t; xW = -1;
      var a = s < 2 ? oy + dy * t : ox + dx * t, b = s < 4 ? oz + dz * t : oy + dy * t, i, p;
      for (i = 0; i < S.win.length; i++) {
        p = S.win[i];
        if (p.side === s && !p.soft && a > p.a0 && a < p.a1 && b > p.b0 && b < p.b1) { xW = i; return -1; }
      }
      var L = S.shell[s];
      for (i = 0; i < L.length; i++) { p = L[i]; if (a >= p[0] && a <= p[1] && b >= p[2] && b <= p[3]) { return p[4]; } }
      return L.length ? L[0][4] : -1;
    }
    function shine(f, x, y, z) {
      var o = f * 3, dx = x - S.fo[o], dy = y - S.fo[o + 1], dz = z - S.fo[o + 2];
      var u = (dx * S.fu[o] + dy * S.fu[o + 1] + dz * S.fu[o + 2]) / S.fs[f * 2], v = (dx * S.fv[o] + dy * S.fv[o + 1] + dz * S.fv[o + 2]) / S.fs[f * 2 + 1];
      var pw = S.fp[o], ph = S.fp[o + 1], i = u <= 0 ? 0 : (u >= 1 ? pw - 1 : Math.floor(u * pw)), j = v <= 0 ? 0 : (v >= 1 ? ph - 1 : Math.floor(v * ph));
      return S.fp[o + 2] + j * pw + i;
    }
    function patchOf(b, side, x, y, z) {
      var f = S.bf[b * 6 + side];
      if (f < 0) { return -2; }
      var a = (f - S.b0[b]) >> 1, i = b * 12 + (a === 0 ? 4 : 0), j = b * 12 + (a === 2 ? 4 : 8), L = S.bl;
      var u = L[i] * x + L[i + 1] * y + L[i + 2] * z + L[i + 3], v = L[j] * x + L[j + 1] * y + L[j + 2] * z + L[j + 3];
      var pw = S.fp[f * 3], ph = S.fp[f * 3 + 1], k = u <= 0 ? 0 : (u >= 1 ? pw - 1 : Math.floor(u * pw)), m = v <= 0 ? 0 : (v >= 1 ? ph - 1 : Math.floor(v * ph));
      return S.fp[f * 3 + 2] + m * pw + k;
    }
    var rs = 1;
    function rnd() { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; }
    function seed(a) { rs = (Math.imul(a + 1, 2654435761) ^ 0x5bd1e995) | 0; if (!rs) { rs = 1; } rnd(); rnd(); }
    var DIR = {};
    function dirs(n) {                                           // a cosine-weighted spiral over the half sphere
      if (DIR[n]) { return DIR[n]; }
      var d = new Float32Array(n * 3);
      for (var i = 0; i < n; i++) {
        var r = Math.sqrt((i + 0.5) / n), a = i * 2.399963229728653;
        d[i * 3] = r * Math.cos(a); d[i * 3 + 1] = r * Math.sin(a); d[i * 3 + 2] = Math.sqrt(Math.max(0, 1 - r * r));
      }
      return (DIR[n] = d);
    }
    function sun(T, x, y, z, nx, ny, nz) {
      var s = S.sun;
      if (!s) { return 0; }
      var c = nx * s.d[0] + ny * s.d[1] + nz * s.d[2];
      if (c <= 0.004) { return 0; }
      var got = 0, n = 0, want = 4, a0 = rnd() * 6.2832, tx = -s.d[1], ty = s.d[0], tl = Math.sqrt(tx * tx + ty * ty);
      tx /= tl; ty /= tl;
      var ux = -ty * s.d[2], uy = tx * s.d[2], uz = tl;
      for (; n < want; n++) {
        var q = n < 4 ? 1 : Math.sqrt((n - 3.5) / 24), a = n < 4 ? a0 + n * 1.5708 : a0 + n * 2.39996, ca = Math.cos(a) * q * s.r, sa = Math.sin(a) * q * s.r;
        var dx = s.d[0] + tx * ca + ux * sa, dy = s.d[1] + ty * ca + uy * sa, dz = s.d[2] + uz * sa;
        if (exit(x, y, z, dx, dy, dz) === -1 && xW >= 0 && S.win[xW].sun) { if (trace(T, x, y, z, dx, dy, dz, xT + 300, true) < 0) { got++; } }
        if (n === 3 && got > 0 && got < 4) { want = 28; got = 0; }
      }
      if (want === 28) { return c * got / 24; }
      return c * got / n;
    }
    var eR = 0, eG = 0, eB = 0;
    function windows(T, x, y, z, nx, ny, nz, k) {
      for (var i = 0; i < S.win.length; i++) {
        if (i) { k = Math.min(k, 2); }
        var w = S.win[i], A = (w.a1 - w.a0) * (w.b1 - w.b0), o = w.o, na = w.a1 - w.a0 > (w.b1 - w.b0) * 1.6 ? k + 1 : k, nb = k, sR = 0, sG = 0, sB = 0;
        for (var p = 0; p < na; p++) {
          for (var q = 0; q < nb; q++) {
            var a = (p + rnd()) / na * (w.a1 - w.a0), b = (q + rnd()) / nb * (w.b1 - w.b0);
            var dx = o[0] + w.a[0] * a - x, dy = o[1] + w.a[1] * a - y, dz = o[2] + b - z, l2 = dx * dx + dy * dy + dz * dz, l = Math.sqrt(l2);
            dx /= l; dy /= l; dz /= l;
            var cn = dx * nx + dy * ny + dz * nz;
            if (cn <= 0) { continue; }
            var cw = -(dx * w.n[0] + dy * w.n[1]);
            if (cw <= 0.001) { continue; }
            if (trace(T, x, y, z, dx, dy, dz, l - 1, true) >= 0) { continue; }
            var g = Math.min(cn * cw / l2, 4 / A * 3.2);
            if (dz >= 0 || w.veil) { var h = w.veil ? 1 : 0.72 + 0.5 * dz; sR += g * h * w.sky[0]; sG += g * h * w.sky[1]; sB += g * h * w.sky[2]; }
            else { sR += g * w.gnd[0]; sG += g * w.gnd[1]; sB += g * w.gnd[2]; }
          }
        }
        var f = A / (na * nb);
        eR += sR * f; eG += sG * f; eB += sB * f;
      }
    }
    function lamps(T, x, y, z, nx, ny, nz) {
      for (var i = 0; i < S.lamp.length; i++) {
        var L = S.lamp[i], ax = L[0], ay = L[1], az = L[2];
        if (L[6] > 0) { var q = rnd() - 0.5; ax += L[6] * q; ay += L[7] * q; } else { ax += (rnd() - 0.5) * 70; ay += (rnd() - 0.5) * 70; }
        var dx = ax - x, dy = ay - y, dz = az - z, l2 = dx * dx + dy * dy + dz * dz;
        if (l2 > 4e7) { continue; }
        var l = Math.sqrt(l2);
        dx /= l; dy /= l; dz /= l;
        var cn = dx * nx + dy * ny + dz * nz;
        if (cn <= 0) { continue; }
        var c = dz, k = L[8] > 0 ? Math.max(0, (c - L[8]) / (1 - L[8])) : Math.max(0, c);
        if (L[8] > 0) { k = k * k * (3 - 2 * k); }
        if (k <= 0) { continue; }
        if (trace(T, x, y, z, dx, dy, dz, l - 2, true) >= 0) { continue; }
        var g = k * cn / Math.max(l2, 900);
        eR += g * L[3]; eG += g * L[4]; eB += g * L[5];
      }
    }
    function at(f, a, b, off, P) {
      var o = f * 3;
      P[0] = S.fo[o] + S.fu[o] * a + S.fv[o] * b + S.fn[o] * off;
      P[1] = S.fo[o + 1] + S.fu[o + 1] * a + S.fv[o + 1] * b + S.fn[o + 1] * off;
      P[2] = S.fo[o + 2] + S.fu[o + 2] * a + S.fv[o + 2] * b + S.fn[o + 2] * off;
    }
    function basis(f, r) {                                       // the face's own axes, turned by r
      var o = f * 3, c = Math.cos(r), s = Math.sin(r);
      B9[0] = S.fu[o] * c + S.fv[o] * s; B9[1] = S.fu[o + 1] * c + S.fv[o + 1] * s; B9[2] = S.fu[o + 2] * c + S.fv[o + 2] * s;
      B9[3] = S.fv[o] * c - S.fu[o] * s; B9[4] = S.fv[o + 1] * c - S.fu[o + 1] * s; B9[5] = S.fv[o + 2] * c - S.fu[o + 2] * s;
      B9[6] = S.fn[o]; B9[7] = S.fn[o + 1]; B9[8] = S.fn[o + 2];
    }
    var B9 = new Float64Array(9), P = new Float64Array(3), OFF = 1.2, SIDES = [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]];
    function behind(T, o) {
      return SIDES.some(function (d) {
        return trace(T, P[0] + S.fu[o] * d[0] + S.fv[o] * d[1], P[1] + S.fu[o + 1] * d[0] + S.fv[o + 1] * d[1], P[2] + S.fu[o + 2] * d[0] + S.fv[o + 2] * d[1], S.fn[o], S.fn[o + 1], S.fn[o + 2], 95, true) >= 0;
      });
    }
    function look(T, D, i) {
      var h0 = D[i * 3], h1 = D[i * 3 + 1], h2 = D[i * 3 + 2];
      var dx = B9[0] * h0 + B9[3] * h1 + B9[6] * h2, dy = B9[1] * h0 + B9[4] * h1 + B9[7] * h2, dz = B9[2] * h0 + B9[5] * h1 + B9[8] * h2;
      var f = exit(P[0], P[1], P[2], dx, dy, dz), t = xT, b = trace(T, P[0], P[1], P[2], dx, dy, dz, t, false);
      if (b >= 0) { return patchOf(b, hS, P[0] + dx * hT, P[1] + dy * hT, P[2] + dz * hT); }
      if (f < 0) { return -1; }
      return shine(f, P[0] + dx * t, P[1] + dy * t, P[2] + dz * t);
    }
    var api = {
      load: function (s) {
        S = s;
        var a = [], b = [];
        for (var i = 0; i < s.nb; i++) { if (s.set[i] & 1) { a.push(i); } if (s.set[i] & 2) { b.push(i); } }
        BV[1] = tree(a, s.box); BV[2] = tree(b, s.box);
      },
      patch: function (b) { PB = b; },
      classify: function (f0, f1) {
        var out = new Uint8Array(f1 - f0), D = dirs(20), T = BV[1];
        for (var f = f0; f < f1; f++) {
          var w = S.fs[f * 2], h = S.fs[f * 2 + 1], na = w > 500 ? 5 : 3, nb = h > 500 ? 5 : 3, ok = 0, esc = 0, cov = 0, late = S.mv[f], o = f * 3;
          if (S.fm[f] === 9) { out[f - f0] = 1; continue; }      // the room's own faces
          SO = S.solo ? S.fw[f] : -2;
          for (var i = 0; i < na; i++) {
            for (var j = 0; j < nb; j++) {
              at(f, Math.min(w - 0.6, Math.max(0.6, w * (i + 0.5) / na)), Math.min(h - 0.6, Math.max(0.6, h * (j + 0.5) / nb)), OFF, P);
              if (covered(T, P[0], P[1], P[2])) { if (!late && !covered(BV[2], P[0], P[1], P[2])) { late = 1; } continue; }
              ok++;
              if (trace(T, P[0], P[1], P[2], S.fn[o], S.fn[o + 1], S.fn[o + 2], 32, false) >= 0 && S.set[hB] === 1) { cov++; continue; }
              basis(f, ok);
              for (var k = 0; k < 20; k++) {
                var dx = B9[0] * D[k * 3] + B9[3] * D[k * 3 + 1] + B9[6] * D[k * 3 + 2], dy = B9[1] * D[k * 3] + B9[4] * D[k * 3 + 1] + B9[7] * D[k * 3 + 2];
                var dz = B9[2] * D[k * 3] + B9[5] * D[k * 3 + 1] + B9[8] * D[k * 3 + 2];
                exit(P[0], P[1], P[2], dx, dy, dz);
                if (trace(T, P[0], P[1], P[2], dx, dy, dz, xT, true) < 0) { esc++; }
              }
            }
          }
          out[f - f0] = !ok ? (late ? 2 : 0) : (cov * 2 >= ok || esc < 2 ? 2 : 1);
        }
        return out;
      },
      patches: function (f0, f1, nh) {
        var p0 = S.fp[f0 * 3 + 2], pl = S.fp[(f1 - 1) * 3 + 2] + S.fp[(f1 - 1) * 3] * S.fp[(f1 - 1) * 3 + 1], n = pl - p0;
        var E = new Float32Array(n * 6), hit = new Int32Array(n * nh), D = dirs(nh);
        for (var f = f0; f < f1; f++) {
          var pw = S.fp[f * 3], ph = S.fp[f * 3 + 1], w = S.fs[f * 2], h = S.fs[f * 2 + 1], T = BV[S.fm[f] === 2 ? 2 : 1], o = f * 3;
          SO = S.solo ? S.fw[f] : -2;
          for (var j = 0; j < ph; j++) {
            for (var i = 0; i < pw; i++) {
              var p = S.fp[o + 2] + j * pw + i - p0, q = 0;
              seed(p + p0);
              if (!S.fm[f]) { for (q = 0; q < nh; q++) { hit[p * nh + q] = -1; } continue; }
              var k, ok = false;
              for (k = 0; k < 6 && !ok; k++) {
                at(f, Math.min(w - 0.8, Math.max(0.8, (i + (k ? rnd() : 0.5)) / pw * w)), Math.min(h - 0.8, Math.max(0.8, (j + (k ? rnd() : 0.5)) / ph * h)), OFF, P);
                ok = !covered(T, P[0], P[1], P[2]);
              }
              if (!ok) { for (q = 0; q < nh; q++) { hit[p * nh + q] = -1; } continue; }
              eR = eG = eB = 0;
              windows(T, P[0], P[1], P[2], S.fn[o], S.fn[o + 1], S.fn[o + 2], 3);
              var sn = 0, sx = P[0], sy = P[1], sz = P[2];
              for (k = 0; k < 6; k++) {
                at(f, Math.min(w - 0.8, Math.max(0.8, (i + rnd()) / pw * w)), Math.min(h - 0.8, Math.max(0.8, (j + rnd()) / ph * h)), OFF, P);
                sn += covered(T, P[0], P[1], P[2]) ? 0 : sun(T, P[0], P[1], P[2], S.fn[o], S.fn[o + 1], S.fn[o + 2]);
              }
              P[0] = sx; P[1] = sy; P[2] = sz;
              if (S.sun) { eR += sn / 6 * S.sun.E[0]; eG += sn / 6 * S.sun.E[1]; eB += sn / 6 * S.sun.E[2]; }
              E[p * 6] = eR; E[p * 6 + 1] = eG; E[p * 6 + 2] = eB;
              eR = eG = eB = 0;
              for (k = 0; k < 3; k++) { lamps(T, P[0], P[1], P[2], S.fn[o], S.fn[o + 1], S.fn[o + 2]); }
              E[p * 6 + 3] = eR / 3; E[p * 6 + 4] = eG / 3; E[p * 6 + 5] = eB / 3;
              basis(f, rnd() * 6.2832);
              for (q = 0; q < nh; q++) { hit[p * nh + q] = look(T, D, q); }
            }
          }
        }
        return { p0: p0, n: n, E: E, hit: hit };
      },
      texels: function (f0, f1, nh, kw) {
        var t0 = S.ft[f0 * 3 + 2], tl = S.ft[(f1 - 1) * 3 + 2] + S.ft[(f1 - 1) * 3] * S.ft[(f1 - 1) * 3 + 1], n = tl - t0;
        var out = new Float32Array(n * 7), D = dirs(nh), lm = S.lamp.length;
        for (var f = f0; f < f1; f++) {
          var tw = S.ft[f * 3], th = S.ft[f * 3 + 1], w = S.fs[f * 2], h = S.fs[f * 2 + 1], m = S.fm[f], T = BV[m === 2 ? 2 : 1], o = f * 3;
          if (!m) { continue; }
          SO = S.solo ? S.fw[f] : -2;
          var ia = Math.min(1.5, w * 0.2), ib = Math.min(1.5, h * 0.2);
          for (var j = 0; j < th; j++) {
            for (var i = 0; i < tw; i++) {
              var t = S.ft[o + 2] + j * tw + i - t0, q = t * 7;
              seed(t + t0);
              at(f, tw > 1 ? ia + (w - 2 * ia) * i / (tw - 1) : w / 2, th > 1 ? ib + (h - 2 * ib) * j / (th - 1) : h / 2, OFF, P);
              if (covered(T, P[0], P[1], P[2]) || (S.sh[f] && Math.abs(S.fn[o + 2]) < 0.5 && behind(T, o))) { out[q] = -1; continue; }
              eR = eG = eB = 0;
              windows(T, P[0], P[1], P[2], S.fn[o], S.fn[o + 1], S.fn[o + 2], kw);
              var sR = 0, sG = 0, sB = 0, uR = 0, uG = 0, uB = 0;
              basis(f, rnd() * 6.2832);
              for (var k = 0; k < nh; k++) {
                var p = look(T, D, k);
                if (p >= 0) { p *= 6; sR += PB[p]; sG += PB[p + 1]; sB += PB[p + 2]; uR += PB[p + 3]; uG += PB[p + 4]; uB += PB[p + 5]; }
              }
              var g = Math.PI / nh;
              out[q] = eR + sR * g; out[q + 1] = eG + sG * g; out[q + 2] = eB + sB * g;
              out[q + 3] = sun(T, P[0], P[1], P[2], S.fn[o], S.fn[o + 1], S.fn[o + 2]);
              if (lm) {
                eR = eG = eB = 0;
                for (k = 0; k < 4; k++) { lamps(T, P[0], P[1], P[2], S.fn[o], S.fn[o + 1], S.fn[o + 2]); }
                out[q + 4] = eR / 4 + uR * g; out[q + 5] = eG / 4 + uG * g; out[q + 6] = eB / 4 + uB * g;
              }
            }
          }
        }
        return { t0: t0, n: n, out: out };
      }
    };
    return api;
  }
  window.KKRoom = function (THREE, H) {
    var K = {
      tOut: 17, tIn: 32, tEdge: 45, tFloor: 17, tWall: 34, tCeil: 60, texels: 1000000,
      patch: 240, patchMax: 9, nPatch: 64, bounce: 9, nTexel: 36, kWin: 3,
      sky: [0.96, 1.0, 1.06], gnd: [0.42, 0.40, 0.36], veil: [0.34, 0.34, 0.34], sun: [2.0, 1.81, 1.52], sunUp: 38, sunIn: 36, sunR: 0.007,
      lamp: [1.03, 1.0, 0.93], lampE: 6.5e5,
      wall: "#e6e3dd", ceil: "#f9f8f5", skirt: "#f1efea", leaf: "#f6f4ef", frame: "#2b2c2e", tile: "#d6d1c8", oak: "#c3a37c",
      target: 0.67, bear: 0.9, least: 0.3, mHi: 0.88, mMid: 0.40, mLow: 0.37, lift: 1.14, wb: 0.7, max: 4.5, hfov: 58, aspect: 1.0
    };
    var DEAD = 0, OUT = 1, IN = 2, BACK = 3, SHELL = 9;
    function v3(x, y, z) { return new THREE.Vector3(x, y, z); }
    function fovAt(a) { return Math.min(54, Math.max(38, 2 * Math.atan(Math.tan(K.hfov * Math.PI / 360) / a) * 180 / Math.PI)); }
    function lin(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }
    function plan(D, known) {
      var insts = D.insts || [], C = [], v = v3(0, 0, 0), M = new THREE.Matrix4();
      insts.forEach(function (it, i) {
        if (it.o >= 0) { C[i] = null; return; }
        var lo = [1e12, 1e12, 1e12], hi = [-1e12, -1e12, -1e12], n = 0, frontN = 0;
        H.rowsOf(D, i).forEach(function (r) {
          var b = H.unpack(r);
          if (b.x1 - b.x0 < 0.5 || b.y1 - b.y0 < 0.5 || b.z1 - b.z0 < 0.5 || H.METAL[b.r] || b.r === "led") { return; }
          n++;
          if (b.r === "door" || b.r === "drawer") { frontN++; }
          lo = [Math.min(lo[0], b.x0), Math.min(lo[1], b.y0), Math.min(lo[2], b.z0)];
          hi = [Math.max(hi[0], b.x1), Math.max(hi[1], b.y1), Math.max(hi[2], b.z1)];
        });
        if (!n) { C[i] = null; return; }
        M.fromArray(it.m);
        var e = M.elements, fx = -e[4], fy = -e[5], fl = Math.sqrt(fx * fx + fy * fy) || 1, pts = [];
        [lo[0], hi[0]].forEach(function (x) { [lo[1], hi[1]].forEach(function (y) { [lo[2], hi[2]].forEach(function (z) {
          v.set(x, y, z).applyMatrix4(M);
          pts.push([v.x, v.y, v.z]);
        }); }); });
        var wl = [1e12, 1e12, 1e12], wh = [-1e12, -1e12, -1e12];
        pts.forEach(function (p) { for (var k = 0; k < 3; k++) { wl[k] = Math.min(wl[k], p[k]); wh[k] = Math.max(wh[k], p[k]); } });
        C[i] = { i: i, n: n, pts: pts, f: [fx / fl, fy / fl], w: hi[0] - lo[0], d: hi[1] - lo[1], wl: wl, wh: wh, fronts: frontN,
                 hangs: wl[2] > 900 || wh[2] - wl[2] > 1700, low: wl[2] < 300 && wh[2] < 1250 };
      });
      var grp = C.map(function (c, i) { return i; }), find = function (i) { while (grp[i] !== i) { grp[i] = grp[grp[i]]; i = grp[i]; } return i; };
      var given = D.rooms && D.rooms.length === insts.length ? D.rooms : null, line = {};
      (D.lines || []).forEach(function (l, k) { if (Array.isArray(l)) { l.forEach(function (i) { if (line[i] === undefined) { line[i] = k; } }); } });
      var ids = [], roomOf = C.map(function () { return -1; });
      if (known) { roomOf = known; known.forEach(function (k) { if (k >= 0) { ids[k] = k; } }); } else {
        var gapOf = function (a, b) { return Math.max(Math.max(a.wl[2] - b.wh[2], b.wl[2] - a.wh[2]) > 1300 ? 1e6 : -1e9, a.wl[0] - b.wh[0], b.wl[0] - a.wh[0], a.wl[1] - b.wh[1], b.wl[1] - a.wh[1]); };
        var before = function (a, b) {
          var f = a.f, t = [-f[1], f[0]], ex = function (c, d) { var q = c.pts.map(function (p) { return p[0] * d[0] + p[1] * d[1]; }); return [Math.min.apply(null, q), Math.max.apply(null, q)]; };
          var av = ex(a, f), bv = ex(b, f), at = ex(a, t), bt = ex(b, t);
          return { gap: bv[0] - av[1], share: (Math.min(at[1], bt[1]) - Math.max(at[0], bt[0])) / Math.max(1, Math.min(at[1] - at[0], bt[1] - bt[0])) };
        };
        var tall = function (c) { return c.hangs && c.n > 2; };
        var wall = function (a, b) {
          var c = a.f[0] * b.f[0] + a.f[1] * b.f[1], q;
          if (c > 0.95) {
            q = before(a, b); var p = a, o = b;
            if (q.gap < 0) { q = before(b, a); p = b; o = a; }
            if (q.gap < 250 || q.share < 0.3) { return 0; }
            if (tall(o)) { return 1; }
            return o.low && (q.gap > 1300 || (p.hangs && !p.low && p.wl[2] < 300 && p.fronts && q.gap > 1100)) && line[a.i] !== line[b.i] ? 1 : 0;
          }
          if (c < -0.95 && tall(a) && tall(b)) { q = before(a, b); return q.gap <= -(a.d + b.d) - 60 && q.share > -0.6 ? 1 : 0; }   // (its neighbour's back too; backs that touch have no wall between them: one piece with two faces)
          return 0;
        };
        var HW = (D.house || []).filter(function (w) { return w.l >= 900; });
        var meets = function (p, q, w) {
          var m = [w.d[1], -w.d[0]], f = function (c) { var x = c[0] - w.o[0], y = c[1] - w.o[1]; return [x * w.d[0] + y * w.d[1], x * m[0] + y * m[1]]; }, a = f(p), b = f(q), hi = [w.l, Math.max(1, w.t)], t0 = 0, t1 = 1;
          for (var i = 0; i < 2; i++) {
            var e = b[i] - a[i];
            if (Math.abs(e) < 1e-6) { if (a[i] < 0 || a[i] > hi[i]) { return false; } continue; }
            t0 = Math.max(t0, Math.min(-a[i] / e, (hi[i] - a[i]) / e)); t1 = Math.min(t1, Math.max(-a[i] / e, (hi[i] - a[i]) / e));
          }
          if (t0 > t1) { return false; }
          var s = a[0] + (b[0] - a[0]) * (t0 + t1) / 2;
          return !(w.w || []).some(function (o) { return s > o[0] && s < o[2] && o[1] < w.z[0] + 300; });
        };
        var parted = function (p, q, a, b) { var g = given && D.rooms ? String(given[a.i]) : null, z = Math.max(a.wl[2], b.wl[2]); return HW.some(function (w) { return (g === null || w.r === undefined || String(w.r) === g) && w.z[0] <= z + 400 && w.z[1] >= z + 300 && meets(p, q, w); }); };
        var ahead = function (c, l) { return [(c.wl[0] + c.wh[0]) / 2 + c.f[0] * l, (c.wl[1] + c.wh[1]) / 2 + c.f[1] * l]; };
        var plain = wall;
        if (HW.length) {
          wall = function (a, b) {
            var p = [0, 0], q = [0, 0];
            [0, 1].forEach(function (x) { var l = Math.max(a.wl[x], b.wl[x]), h = Math.min(a.wh[x], b.wh[x]); if (l <= h) { p[x] = q[x] = (l + h) / 2; } else if (a.wh[x] < b.wl[x]) { p[x] = a.wh[x]; q[x] = b.wl[x]; } else { p[x] = a.wl[x]; q[x] = b.wh[x]; } });
            return parted(p, q, a, b) && parted(ahead(a, a.d / 2 + 300), ahead(b, b.d / 2 + 300), a, b) ? 1 : plain(a, b);
          };
        }
        var atHome = function (c) { return c.n > 2 && HW.length && parted(ahead(c, 0), ahead(c, -c.d / 2 - 500), c, c); };
        var live = C.filter(Boolean), same = function (a, b) { return !given || String(given[a.i]) === String(given[b.i]); };
        live.forEach(function (a, i) { for (var j = i + 1; j < live.length; j++) { var b = live[j]; if (same(a, b) && gapOf(a, b) < 150 && !wall(a, b)) { grp[find(a.i)] = find(b.i); } } });
        var runs = {}, keys = [];
        live.forEach(function (c) { var k = find(c.i); if (!runs[k]) { runs[k] = []; keys.push(k); } runs[k].push(c); });
        var pairs = [];
        keys.forEach(function (x, i) {
          for (var j = i + 1; j < keys.length; j++) {
            var A = runs[x], B = runs[keys[j]], g = 1e30, w = 0;
            if (!same(A[0], B[0])) { continue; }
            A.forEach(function (a) { B.forEach(function (b) { g = Math.min(g, gapOf(a, b)); w = Math.max(w, wall(a, b)); }); });
            pairs.push({ a: i, b: j, g: g, w: w });
          }
        });
        var home = HW.length ? keys.map(function (k) { return runs[k].some(atHome); }) : [];
        var room = keys.map(function (k, i) { return i; }), rf = function (i) { while (room[i] !== i) { i = room[i]; } return i; };
        var no = {}; pairs.forEach(function (p) { if (p.w) { no[p.a + "/" + p.b] = no[p.b + "/" + p.a] = 1; } });
        pairs.filter(function (p) { return !p.w && p.g < (home[p.a] && home[p.b] ? 4500 : (given ? 3200 : 1500)); }).sort(function (p, q) { return p.g - q.g || p.a - q.a || p.b - q.b; }).forEach(function (p) {
          var x = rf(p.a), y = rf(p.b);
          if (x === y) { return; }
          var X = [], Y = [];
          keys.forEach(function (k, i) { if (rf(i) === x) { X.push(i); } else if (rf(i) === y) { Y.push(i); } });
          if (X.some(function (i) { return Y.some(function (j) { return no[i + "/" + j]; }); })) { return; }
          room[Math.max(x, y)] = Math.min(x, y);
        });
        var cut = 0, seat = keys.map(function () { return 0; });
        var part = function (mem) {
          var f = mem.reduce(function (a, i) { return runs[keys[i]].reduce(function (b, c) { return !b || c.n > 2 && c.w > b.w ? c : b; }, a); }, null).f, best = null;
          [[[-f[1], f[0]], 7600], [f, 9500]].forEach(function (ax) {
            if (best) { return; }
            var t = ax[0], row = mem.map(function (i) { var lo = 1e30, hi = -1e30; runs[keys[i]].forEach(function (c) { c.pts.forEach(function (p) { var q = p[0] * t[0] + p[1] * t[1]; lo = Math.min(lo, q); hi = Math.max(hi, q); }); }); return { i: i, lo: lo, hi: hi }; }).sort(function (p, q) { return p.lo - q.lo || p.i - q.i; });
            var end = row.map(function (q, n) { return Math.max.apply(null, row.slice(0, n + 1).map(function (p) { return p.hi; })); }), from = row[0].lo, all = end[row.length - 1] - from;
            if (all < ax[1]) { return; }
            var names = function (l) { var o = {}; l.forEach(function (q) { runs[keys[q.i]].forEach(function (c) { if (line[c.i] !== undefined) { o[line[c.i]] = 1; } }); }); return o; };
            for (var n = 1; n < row.length; n++) {
              var g = row[n].lo - end[n - 1];
              if (g < 200) { continue; }
              var L = names(row.slice(0, n)), Q = names(row.slice(n));
              if (Object.keys(L).some(function (k) { return Q[k]; })) { continue; }
              var sc = Math.round(g / 100) * 100 - 600 * Math.abs((row[n].lo - from) / all - 0.5);
              if (!best || sc > best.sc) { best = { sc: sc, a: row.slice(0, n).map(function (q) { return q.i; }), b: row.slice(n).map(function (q) { return q.i; }) }; }
            }
          });
          if (best) { part(best.a); part(best.b); } else { cut++; mem.forEach(function (i) { seat[i] = cut; }); }
        };
        keys.forEach(function (k, r0) { if (rf(r0) === r0) { part(keys.map(function (x, i) { return i; }).filter(function (i) { return rf(i) === r0; })); } });
        var at = {}; keys.forEach(function (k, i) { runs[k].forEach(function (c) { at[c.i] = seat[i]; }); });
        C.forEach(function (c, i) { if (!c) { return; } var q = at[i], k = ids.indexOf(q); if (k < 0) { k = ids.length; ids.push(q); } roomOf[i] = k; });
      }
      var rooms = ids.map(function (id, k) { return oneRoom(D, C.filter(function (c) { return c && roomOf[c.i] === k; }), k); });
      var shift = rooms.map(function () { return [0, 0, 0]; }), clash = false;
      rooms.forEach(function (a, i) { rooms.forEach(function (b, j) { if (j > i && a.w0[0] < b.w1[0] + 300 && b.w0[0] < a.w1[0] + 300 && a.w0[1] < b.w1[1] + 300 && b.w0[1] < a.w1[1] + 300) { clash = true; } }); });
      if (clash) {
        var x = 0, y = 0, deep = 0, per = Math.max(2, Math.ceil(Math.sqrt(rooms.length * 1.6)));
        rooms.forEach(function (r, i) {
          if (i && i % per === 0) { x = 0; y -= deep + 900; deep = 0; }
          shift[i] = [Math.round(x - r.w0[0]), Math.round(y - r.w1[1]), 0];
          x += r.w1[0] - r.w0[0] + 900;
          deep = Math.max(deep, r.w1[1] - r.w0[1]);
        });
      }
      var out = 0; rooms.forEach(function (r) { out = Math.max(out, Math.abs(r.w0[0]), Math.abs(r.w0[1]), Math.abs(r.w1[0]), Math.abs(r.w1[1])); });
      if (!clash && out > 40000) { var ox = Math.min.apply(null, rooms.map(function (r) { return r.w0[0]; })), oy = Math.min.apply(null, rooms.map(function (r) { return r.w0[1]; })); shift.forEach(function (s) { s[0] = Math.round(-ox); s[1] = Math.round(-oy); }); clash = true; }
      rooms.forEach(function (r, i) {
        var z = r.b0[2], body = 0;
        C.forEach(function (c) { if (c && roomOf[c.i] === i) { body = Math.max(body, c.wh[2] - c.wl[2] > 1100 || c.d > 450 || c.low ? 2 : 1); } });
        var dz = r.own ? (Math.abs(r.fz) > 3 ? -r.fz : 0) : z < -15 ? -z : (z > 2300 ? (body > 1 ? -z : 1450 - z) : (z > 900 && body > 1 && r.b1[2] - z > 1700 ? -z : 0));
        if (Math.abs(dz) > 0.5) { shift[i][2] = Math.round(dz * 10) / 10; clash = true; }
      });
      insts.forEach(function (it, i) { if (it.o >= 0) { roomOf[i] = roomOf[it.o]; } });
      return { rooms: rooms, of: roomOf, shift: shift, moved: clash, cab: C, front: C.map(function (c) { return c && c.fronts ? [c.f[0] * c.w, c.f[1] * c.w] : null; }) };
    }
    function housed(D, k, cs, U, F) {
      var mine = D._hs && D._hs[k], all = mine || D.house || [], give = !mine && D.rooms && D.rooms.length === D.insts.length ? String(D.rooms[cs[0].i]) : null, out = [];
      all.forEach(function (w) {
        if (give !== null && w.r !== undefined && String(w.r) !== give) { return; }
        var d = w.d, du = d[0] * U[0] + d[1] * U[1], dv = d[0] * F[0] + d[1] * F[1], ax = Math.abs(du) > 0.9999 ? 0 : (Math.abs(dv) > 0.9999 ? 1 : -1);
        if (ax < 0) { return; }
        var at = function (a, t) { var x = w.o[0] + d[0] * a + d[1] * t, y = w.o[1] + d[1] * a - d[0] * t; return [x * U[0] + y * U[1], x * F[0] + y * F[1]]; };
        var p = [at(0, 0), at(w.l, 0), at(w.l, w.t), at(0, w.t)], m = function (f, q) { return f.apply(null, p.map(function (c) { return c[q]; })); };
        var sg = (ax ? dv : du) > 0 ? 1 : -1, up = at(0, 100)[1 - ax] > p[0][1 - ax], c = w.c || [null, null];
        out.push({ ax: ax, lo: [m(Math.min, 0), m(Math.min, 1)], hi: [m(Math.max, 0), m(Math.max, 1)], z0: w.z[0], z1: w.z[1], hid: !!w.h, c: up ? [c[0], c[1]] : [c[1], c[0]],
                   open: (w.w || []).map(function (q) { var a = p[0][ax] + sg * q[0], b = p[0][ax] + sg * q[2]; return { a0: Math.min(a, b), a1: Math.max(a, b), b0: q[1], b1: q[3] }; }) });
      });
      return out;
    }
    function closed(W, cs, b0, b1, on, twin) {
      var w1 = W.filter(function (w) { return w.z0 <= b0[2] + 400 && w.z1 >= b0[2] + 900; }), pl = [null, null, null, null], tone = [null, null, null, null], met = [], good = 0, end = null;
      if (!w1.length) { return null; }
      [0, 1, 2, 3].forEach(function (s) {
        var ax = s < 2 ? 0 : 1, al = 1 - ax, up = s % 2 === 1, sg = up ? 1 : -1, e = up ? b1[ax] : b0[ax], back = s === 2 ? on[2] > 1 : on[s] > 0;
        var from = e - sg * (back ? 200 : 120), L = b1[al] - b0[al], n = Math.max(6, Math.ceil(L / 100)), g = [];
        for (var i = 0; i < n; i++) {
          var a = b0[al] + L * (i + 0.5) / n, best = null, bd = 1e9;
          w1.forEach(function (w) {
            var d = ((up ? w.lo[ax] : w.hi[ax]) - from) * sg;
            if (a > w.lo[al] - 1 && a < w.hi[al] + 1 && d >= 0 && d < bd) { bd = d; best = w; }
          });
          if (!best || best.ax !== al) { continue; }
          var f = up ? best.lo[ax] : best.hi[ax], off = (f - e) * sg;
          if (off > (back ? 500 : 6000) || (s === 2 && twin && off < 700)) { continue; }
          var q = g.filter(function (x) { return Math.abs(x.at - f) < 25; })[0];
          if (!q) { g.push(q = { at: f, n: 0, w: [] }); }
          q.n++;
          if (q.w.indexOf(best) < 0) { q.w.push(best); }
        }
        if (!g.length) { return; }
        var one = g.reduce(function (x, y) { return y.n > x.n ? y : x; }), st = L / n;
        if (one.n * st < Math.min(1200, 0.4 * L)) { return; }
        if (!back && (one.at - e) * sg < 450 && cs.some(function (c) { return c.n > 2 && c.fl[ax] * sg > 0.95 && Math.abs((up ? c.hi[ax] : c.lo[ax]) - e) < 60; })) { return; }
        var deep = g.filter(function (x) { return x.n * st >= Math.min(500, 0.3 * L) && (x.at - one.at) * sg > 0 && (x.at - one.at) * sg <= (back || one.n > 0.75 * n ? 1200 : 6000); });
        if (deep.length) { one = deep.reduce(function (x, y) { return (y.at - x.at) * sg > 0 ? y : x; }); }
        pl[s] = one.at;
        met = met.concat(one.w);
        one.w.forEach(function (w) { var c = up ? w.c[0] : w.c[1]; if (c && !tone[s]) { tone[s] = c; } });
        if (s === 2) { end = [Math.min.apply(null, one.w.map(function (w) { return w.lo[0]; })), Math.max.apply(null, one.w.map(function (w) { return w.hi[0]; }))]; }
        good += back || (one.at - e) * sg < 150 ? 3 : ((one.at - e) * sg < 2500 ? 1.5 : 1);
      });
      if (cs.some(function (c) {
        var x = Math.abs(c.fl[0]) > Math.abs(c.fl[1]) ? 0 : 1, y = 1 - x, up = c.fl[x] < 0, bk = up ? c.hi[x] : c.lo[x];
        return c.n > 2 && w1.some(function (w) { var d = up ? w.lo[x] - bk : bk - w.hi[x]; return w.ax === y && d > -120 && d < 200 && Math.min(w.hi[y], c.hi[y]) - Math.max(w.lo[y], c.lo[y]) > (c.hi[y] - c.lo[y]) / 2; });
      })) { good += 3; }
      if (good < 3) { return null; }
      if (!met.length) { met = w1; }
      var fz = Math.min.apply(null, met.map(function (w) { return w.z0; }));
      tone = tone.map(function (c) { return c && lin(c).r * 0.21 + lin(c).g * 0.72 + lin(c).b * 0.07 > 0.07 ? c : null; });
      var most = tone.filter(Boolean)[0] || null;
      return { pl: pl, w: w1, fz: fz, top: Math.max.apply(null, met.map(function (w) { return w.z1; })) - fz, end: end, tone: tone.map(function (c, s) { return c || (pl[s] === null ? most : null); }) };
    }
    function oneRoom(D, cs, k) {
      var wide = cs.reduce(function (a, b) { return (b.fronts ? 10000 : 0) + b.w > (a.fronts ? 10000 : 0) + a.w ? b : a; }, cs[0]);
      var dirs4 = [0, 1, 2, 3].map(function (q) { var f = wide.f, c = [f, [-f[1], f[0]], [-f[0], -f[1]], [f[1], -f[0]]][q]; return { d: c, w: 0 }; });
      cs.forEach(function (c) { dirs4.forEach(function (d) { if (c.f[0] * d.d[0] + c.f[1] * d.d[1] > 0.95) { d.w += c.w * (c.n > 2 ? 1 : 0.2) * (c.hangs ? 2 : 1); } }); });
      var F = dirs4.reduce(function (a, b) { return b.w > a.w + 1 ? b : a; }).d, U = [F[1], -F[0]];
      F = F.map(function (x) { return Math.abs(x) < 1e-6 ? 0 : (Math.abs(Math.abs(x) - 1) < 1e-6 ? Math.sign(x) : x); });
      U = [F[1], -F[0]];
      var loc = function (p) { return [p[0] * U[0] + p[1] * U[1], p[0] * F[0] + p[1] * F[1], p[2]]; };
      var b0 = [1e12, 1e12, 1e12], b1 = [-1e12, -1e12, -1e12];
      cs.forEach(function (c) {
        c.lo = [1e12, 1e12, 1e12]; c.hi = [-1e12, -1e12, -1e12];
        c.pts.forEach(function (p) { var q = loc(p); for (var a = 0; a < 3; a++) { c.lo[a] = Math.min(c.lo[a], q[a]); c.hi[a] = Math.max(c.hi[a], q[a]); } });
        c.fl = [c.f[0] * U[0] + c.f[1] * U[1], c.f[0] * F[0] + c.f[1] * F[1]];
        for (var a = 0; a < 3; a++) { b0[a] = Math.min(b0[a], c.lo[a]); b1[a] = Math.max(b1[a], c.hi[a]); }
      });
      var inn = [[1, 0], [-1, 0], [0, 1], [0, -1]], edge = [b0[0], b1[0], b0[1], b1[1]], on = [0, 0, 0, 0], hung = [0, 0, 0, 0], real = [0, 0, 1, 1];
      cs.forEach(function (c) {
        inn.forEach(function (n, s) {
          if (c.fl[0] * n[0] + c.fl[1] * n[1] < 0.95) { return; }
          var bk = s === 0 ? c.lo[0] : (s === 1 ? c.hi[0] : (s === 2 ? c.lo[1] : c.hi[1]));
          if (Math.abs(bk - edge[s]) > 90) { return; }
          if (s === 3 && !c.hangs) { return; }
          if (c.n < 3 && !c.hangs && s !== 2) { return; }
          on[s] += c.w;
          if (c.n > 2) { real[s] = 1; }
          if (c.hangs) { hung[s] += c.w; }
        });
      });
      on[2] = Math.max(on[2], 1);
      var GAP = 9, side = 1100, wn, u0, u1, v0, v1;
      var twin = cs.some(function (c) { return c.n > 2 && c.fl[1] < -0.95 && c.lo[1] - b0[1] < 700; });
      if (twin) { on[2] = 1; }
      var onH = on.map(function (w, s) { return real[s] ? w : 0; }), own = D.house && D.house.length ? closed(housed(D, k, cs, U, F), cs, b0, b1, onH, twin) : null, pl = own ? own.pl : [null, null, null, null], has = pl.map(function (p) { return p !== null; });
      if (own) { on = onH; }
      var free = [on[0] < 1 && !has[0], on[1] < 1 && !has[1]];
      wn = free[0] && free[1] ? 0 : (free[0] ? 0 : (free[1] ? 1 : 3));
      u0 = on[0] ? b0[0] - GAP : b0[0] - (wn === 0 ? 1500 : side);
      u1 = on[1] ? b1[0] + GAP : b1[0] + (wn === 1 ? 1500 : side);
      v0 = b0[1] - (twin ? 2800 : GAP);
      var vf = Math.round(b0[1] - GAP);                            // (where the first face's own room begins)
      var stand0 = ((b1[0] - b0[0]) * 0.94 + (b1[1] - b0[1]) * 0.35) / (2 * Math.tan(fovAt(K.aspect) * Math.PI / 360) * K.aspect * 0.92);
      var tallH = 0, tallV = b0[1];
      cs.forEach(function (c) { if (c.hi[2] > tallH && c.fl[1] > 0.7) { tallH = c.hi[2]; tallV = Math.max(tallV, c.hi[1]); } });
      v1 = on[3] ? b1[1] + GAP : Math.min(b0[1] + 8600, Math.max(b1[1] + 2500, b0[1] + 4300, (b0[1] + b1[1]) / 2 + stand0 + 500, tallV + 1.5 * tallH + 300));
      var past = 0, step = [0, 0];
      if (own) {
        var x36 = Math.max(0, 3600 - (u1 - u0)) / 2;
        step = [on[0] ? 0 : u0 - (on[1] ? 2 * x36 : x36), on[1] ? 0 : u1 + (on[0] ? 2 * x36 : x36)];
        if (own.end && !on[0]) { u0 = Math.max(b0[0] - 2500, Math.min(u0, own.end[0])); }
        if (own.end && !on[1]) { u1 = Math.min(b1[0] + 2500, Math.max(u1, own.end[1])); }
        if (has[0]) { u0 = Math.min(pl[0], b0[0] - GAP); }
        if (has[1]) { u1 = Math.max(pl[1], b1[0] + GAP); }
        if (has[2]) { v0 = Math.min(pl[2], b0[1] - GAP); }
        if (has[3]) { past = v1; v1 = Math.max(pl[3], b1[1] + GAP); past = Math.max(0, Math.round(past - v1)); }
      }
      var held = [on[0] || has[0], on[1] || has[1]];
      if (u1 - u0 < 3600) { var ex = (3600 - (u1 - u0)) / 2; if (!held[0]) { u0 -= held[1] ? 2 * ex : ex; } if (!held[1]) { u1 += held[0] ? 2 * ex : ex; } }
      var h = b1[2] > 2560 ? b1[2] + 4 : 2700;
      if (own && own.top >= 2150 && own.top <= 7000) { h = Math.max(own.top, b1[2] + 4); }
      if (own) { step = [on[0] ? 0 : Math.max(0, Math.round(u0 - step[0])), on[1] ? 0 : Math.max(0, Math.round(step[1] - u1))]; }
      u0 = Math.round(u0); u1 = Math.round(u1); v0 = Math.round(v0); v1 = Math.round(v1); h = Math.round(h);
      var win = [], doors = [], top = Math.min(h - 260, 2550), glass = 0;
      if (own) {
        var hole = [];
        own.w.forEach(function (w) {
          [0, 1, 2, 3].forEach(function (s) {
            var ax = s < 2 ? 0 : 1, A = s < 2 ? [v0, v1] : [u0, u1];
            if (!has[s] || w.ax !== 1 - ax || Math.abs((s % 2 ? w.lo[ax] : w.hi[ax]) - pl[s]) > 30) { return; }
            w.open.forEach(function (q) {
              var o = { side: s, a0: Math.round(Math.max(q.a0, A[0] + 130)), a1: Math.round(Math.min(q.a1, A[1] - 130)), b0: Math.round(Math.max(40, q.b0 - own.fz)), b1: Math.round(Math.min(q.b1 - own.fz, h - 80)) };
              if (o.a1 - o.a0 >= 300 && o.b1 - o.b0 >= 300) { hole.push(o); }
            });
          });
        });
        hole.sort(function (a, b) { return a.side - b.side || a.a0 - b.a0 || b.a1 - a.a1; });
        hole.filter(function (o, i) { return !hole.some(function (q, j) { return j < i && q.side === o.side && q.a1 > o.a0 - 130; }); }).forEach(function (o) {
          if (o.b0 < 250 && o.a1 - o.a0 <= 1700) { doors.push({ side: o.side, a0: o.a0, a1: o.a1, h: Math.min(o.b1, 2500) }); return; }
          glass += (o.a1 - o.a0) * (o.b1 - o.b0) / 1e6;
          win.push({ side: o.side, a0: o.a0, a1: o.a1, b0: o.b0, b1: o.b1, sun: 0, veil: 0 });
        });
        var bare = function (o) {
          var x = o.side < 2 ? 0 : 1, y = 1 - x, at = [u0, u1, v0, v1][o.side], n = 0;
          for (var i = 0; i < 36; i++) {
            var a = o.a0 + (o.a1 - o.a0) * (i % 6 + 0.5) / 6, b = o.b0 + (o.b1 - o.b0) * (Math.floor(i / 6) + 0.5) / 6 + own.fz;
            if (!cs.some(function (c) { return Math.abs((o.side % 2 ? c.hi[x] : c.lo[x]) - at) < 300 && a > c.lo[y] && a < c.hi[y] && b > c.lo[2] && b < c.hi[2]; })) { n++; }
          }
          return n / 36;
        };
        glass = 0;
        win.forEach(function (o) { glass += (o.a1 - o.a0) * (o.b1 - o.b0) / 1e6 * bare(o); });
        var by = win.filter(function (o) { return bare(o) > 0.6; }).sort(function (a, b) { return (b.side < 2) - (a.side < 2) || (b.side === 3) - (a.side === 3) || (b.a1 - b.a0) * (b.b1 - b.b0) - (a.a1 - a.a0) * (a.b1 - a.b0); })[0];
        if (by && glass > 0.8) { by.sun = 1; }
      }
      var day = glass > 0.8;                                       // (then none is made up beside it but the one behind the viewer)
      if (wn < 2 && !day) {
        var a0 = vf + 1350, a1 = Math.min(a0 + 2500, v1 - 500);
        win.push({ side: wn, a0: Math.round(a0), a1: Math.round(a1), b0: 120, b1: top, sun: 1, veil: 0 });
        if (v1 - a1 > 2500) { win.push({ side: wn, a0: Math.round(a1 + 800), a1: Math.round(Math.min(a1 + 3000, v1 - 500)), b0: 120, b1: top, sun: 0, veil: 0 }); }
      }
      var fw = Math.min(u1 - u0 - 1000, 4200), fc = (u0 + u1) / 2;
      if (!has[3]) { win.push({ side: 3, a0: Math.round(fc - fw / 2), a1: Math.round(fc + fw / 2), b0: wn < 2 || day ? 500 : 120, b1: top, sun: wn < 2 || day ? 0 : 1, veil: wn < 2 || day ? 1 : 0 }); }
      var fill = [], got = 0, lw = Math.min(u1 - u0 - 200, 4200), soft = function (k) {
        var fA = lw * (top - 500) / 1e6;
        fill = 7 - got > 0.5 ? [{ side: 3, a0: Math.round(fc - lw / 2), a1: Math.round(fc + lw / 2), b0: 500, b1: top, out: Math.min(past, 1200), e: Math.round(Math.min(1, (7 - got) / fA) * k * 1000) / 1000 }] : [];
      };
      if (own) {
        win.forEach(function (o) { got += o.side === 3 && !has[3] ? (o.a1 - o.a0) * (o.b1 - o.b0) / 1e6 * (o.veil ? 0.34 : 1) : 0; });
        got += day || wn > 1 ? glass : 6;
        soft(1);
      }
      if (twin) {
        if (wn < 2) { win.push({ side: wn, a0: v0 + 350, a1: vf - 350, b0: 120, b1: top, sun: 0, veil: 0 }); }
        if (!has[2]) { win.push({ side: 2, a0: Math.round(fc - fw / 2), a1: Math.round(fc + fw / 2), b0: 500, b1: top, sun: 0, veil: 1 }); }
      }
      var stubs = [];
      cs.forEach(function (c) {
        if (!c.hangs || c.n < 3) { return; }
        inn.forEach(function (n, s) {
          if (c.fl[0] * n[0] + c.fl[1] * n[1] < 0.95) { return; }
          var w = [u0, u1, v0, v1][s], bk = s === 0 ? c.lo[0] : (s === 1 ? c.hi[0] : (s === 2 ? c.lo[1] : c.hi[1]));
          var off = Math.abs(bk - w);
          if (off < 60) { return; }
          var a = s < 2 ? [c.lo[1], c.hi[1]] : [c.lo[0], c.hi[0]];
          if (own && (off < 500 && has[s] || own.w.some(function (q) {
            var x = s < 2 ? 0 : 1, d = (s % 2 ? q.lo[x] - bk : bk - q.hi[x]);
            return !q.hid && q.ax === 1 - x && d > -200 && d < 500 && Math.min(q.hi[1 - x], a[1]) - Math.max(q.lo[1 - x], a[0]) > (a[1] - a[0]) / 2;
          }))) { return; }
          stubs.push({ s: s, bk: bk, a0: a[0], a1: a[1], full: off < 900 });
        });
      });
      stubs.sort(function (a, b) { return a.s - b.s || a.bk - b.bk || a.a0 - b.a0; });
      var st = [];
      stubs.forEach(function (x) {
        var l = st[st.length - 1];
        if (l && l.s === x.s && Math.abs(l.bk - x.bk) < 60 && x.a0 < l.a1 + 700) { l.a1 = Math.max(l.a1, x.a1); l.a0 = Math.min(l.a0, x.a0); l.full = l.full && x.full; } else { st.push(Object.assign({}, x)); }
      });
      var boxes = [];
      st.forEach(function (x) {
        var w = [u0, u1, v0, v1][x.s], sg = x.s === 0 || x.s === 2 ? -1 : 1, near = x.bk + sg * 8, far = x.full ? w : x.bk + sg * 128, lo2, hi2;
        lo2 = Math.min(near, far); hi2 = Math.max(near, far);
        var b = x.s < 2 ? [lo2, x.a0, 0, hi2, x.a1, h] : [x.a0, lo2, 0, x.a1, hi2, h];
        if (cs.some(function (c) { return c.lo[0] < b[3] - 20 && c.hi[0] > b[0] + 20 && c.lo[1] < b[4] - 20 && c.hi[1] > b[1] + 20; })) { return; }
        boxes.push(b.map(Math.round));
      });
      var pads = [];
      cs.forEach(function (c) {
        if (!c.hangs || c.n < 3) { return; }
        inn.forEach(function (n, s) {
          if (c.fl[0] * n[0] + c.fl[1] * n[1] < 0.95) { return; }
          var w = [u0, u1, v0, v1][s], bk = s === 0 ? c.lo[0] : (s === 1 ? c.hi[0] : (s === 2 ? c.lo[1] : c.hi[1])), sg = s === 0 || s === 2 ? -1 : 1, off = (w - bk) * sg;
          if (off < 14 || off >= 60) { return; }
          pads.push({ s: s, bk: bk, w: w, a0: s < 2 ? c.lo[1] : c.lo[0], a1: s < 2 ? c.hi[1] : c.hi[0], z0: c.lo[2], z1: Math.min(h, c.hi[2]) });
        });
      });
      pads.sort(function (a, b) { return a.s - b.s || a.z0 - b.z0 || a.a0 - b.a0; });
      pads = pads.reduce(function (all, x) {
        var l = all[all.length - 1];
        if (l && l.s === x.s && Math.abs(l.bk - x.bk) < 3 && Math.abs(l.z0 - x.z0) < 3 && Math.abs(l.z1 - x.z1) < 3 && x.a0 < l.a1 + 6) { l.a1 = Math.max(l.a1, x.a1); } else { all.push(x); }
        return all;
      }, []);
      pads.forEach(function (x) {
        var p = x.bk + (x.w > x.bk ? 1 : -1), a = Math.min(p, x.w), b = Math.max(p, x.w);
        boxes.push((x.s < 2 ? [a, x.a0 + 1, x.z0 + 1, b, x.a1 - 1, x.z1 - 1] : [x.a0 + 1, a, x.z0 + 1, x.a1 - 1, b, x.z1 - 1]).map(function (q) { return Math.round(q * 10) / 10; }));
      });
      var tint = boxes.map(function () { return null; }), pass = null;
      if (own) {
        own.w.forEach(function (w) {
          if (w.hid || boxes.length > 40) { return; }
          var x = w.ax, y = 1 - x, lo = w.lo.slice(), hi = w.hi.slice(), z0 = w.z0 - own.fz, z1 = Math.min(h, w.z1 - own.fz);
          if (hi[y] - lo[y] < 40) { lo[y] -= 20; hi[y] += 20; }
          lo = [Math.max(lo[0], u0), Math.max(lo[1], v0)]; hi = [Math.min(hi[0], u1), Math.min(hi[1], v1)];
          if (z0 < 60) { z0 = 0; }
          if (h - z1 < 120) { z1 = h; }
          if (hi[0] - lo[0] < 35 || hi[1] - lo[1] < 35 || z1 - z0 < 300) { return; }
          if (cs.some(function (c) {
            var a = Math.min(c.hi[0], hi[0]) - Math.max(c.lo[0], lo[0]), b = Math.min(c.hi[1], hi[1]) - Math.max(c.lo[1], lo[1]);
            return a > 0 && b > 0 && Math.min(c.hi[0] - c.lo[0], c.hi[1] - c.lo[1]) > 150 && c.hi[2] - own.fz > z0 + 20 && c.lo[2] - own.fz < z1 - 20 && a * b > 0.3 * (c.hi[0] - c.lo[0]) * (c.hi[1] - c.lo[1]);
          })) { return; }
          var paint = w.c[0] || w.c[1] || null, at = lo[x], put = function (a, b, p, q) {
            if (b - a < 20 || q - p < 20) { return; }
            var o = [0, 0, p, 0, 0, q]; o[x] = a; o[x + 3] = b; o[y] = lo[y]; o[y + 3] = hi[y];
            boxes.push(o.map(Math.round)); tint.push(paint);
          };
          w.open.slice().sort(function (a, b) { return a.a0 - b.a0; }).forEach(function (q) {
            var a = Math.max(q.a0, at), b = Math.min(q.a1, hi[x]);
            if (b - a < 200) { return; }
            put(at, a, z0, z1); put(a, b, z0, q.b0 - own.fz < 60 ? z0 : q.b0 - own.fz); put(a, b, Math.min(z1, q.b1 - own.fz), z1);
            at = b;
          });
          put(at, hi[x], z0, z1);
        });
        var lit = !day && wn < 2 ? win.filter(function (o) { return o.side === wn && o.sun; })[0] : null, shade = 0, part = [];
        if (lit) {
          var cm = (b0[0] + b1[0]) / 2;                            // (one beyond the job shades nothing)
          boxes.forEach(function (b) { if (b[5] - b[2] > 1500 && b[4] - b[1] > 600 && (wn ? b[0] > cm : b[3] < cm)) { part.push(b); shade += Math.max(0, Math.min(b[4], lit.a1) - Math.max(b[1], lit.a0)) / (lit.a1 - lit.a0); } });
          if (shade > 0.4) {
            got -= 6 * Math.min(1, shade); soft(2);
            var p0 = wn ? u0 : Math.max.apply(null, part.map(function (b) { return b[3]; })), p1 = wn ? Math.min.apply(null, part.map(function (b) { return b[0]; })) : u1;
            if (p1 - p0 > 450 && p1 - p0 < 2400) { pass = { x: 0, m: (p0 + p1) / 2, g: p1 - p0, l0: vf + 300, l1: Math.min(v1 - 300, vf + 2300) }; }
          }
        }
      }
      var W = function (u, vv) { return [U[0] * u + F[0] * vv, U[1] * u + F[1] * vv]; };
      var cor = [W(u0, v0), W(u1, v0), W(u0, v1), W(u1, v1)];
      var spots = [], sv = [];
      [vf + Math.min(1250, (v1 - vf) * 0.4), vf + 3300].concat(twin ? [vf - 1250] : []).forEach(function (y) { if (y < v1 - 500) { sv.push(y); } });
      var sn = Math.max(2, Math.round((u1 - u0 - 900) / 1250));
      sv.forEach(function (y) { for (var q = 0; q < sn; q++) { var x = u0 + (u1 - u0) * (q + 0.5) / sn; if (!cs.some(function (c) { return c.hi[2] > h - 300 && x > c.lo[0] - 80 && x < c.hi[0] + 80 && y > c.lo[1] - 80 && y < c.hi[1] + 80; })) { spots.push([Math.round(x), Math.round(y)]); } } });
      var ways = [], lamps = [], tall = function (c) { return (c.fronts || own && !day && c.n > 2) && c.hi[2] - c.lo[2] > 1100 && c.hi[2] > 1700; };   // (between his own walls, no window drawn, two rows of open shelves shut the light out as well; a lone panel does not)
      cs.forEach(function (a) {
        if (!tall(a)) { return; }
        cs.forEach(function (b) {
          for (var x = 0; x < 2; x++) {
            if (a === b || !tall(b) || a.fl[x] < 0.95 || b.fl[x] > -0.95) { continue; }
            var y = 1 - x, g = b.lo[x] - a.hi[x], l0 = Math.max(a.lo[y], b.lo[y]), l1 = Math.min(a.hi[y], b.hi[y]);
            if (g > 450 && g < 2400 && l1 - l0 > 200) { ways.push({ x: x, m: (a.hi[x] + b.lo[x]) / 2, g: g, l0: l0, l1: l1 }); }
          }
        });
      });
      if (pass) { ways.push(pass); }
      ways.sort(function (a, b) { return a.x - b.x || a.l0 - b.l0 || a.m - b.m; });
      ways = ways.reduce(function (all, q) {
        var o = all.filter(function (p) { return p.x === q.x && Math.abs(p.m - q.m) < 320 && q.l0 < p.l1 + 700; })[0];
        if (o) { o.l1 = Math.max(o.l1, q.l1); o.g = Math.min(o.g, q.g); } else { all.push(q); }
        return all;
      }, []);
      ways.slice(0, 6).forEach(function (q) {
        for (var n = Math.max(1, Math.round((q.l1 - q.l0) / 1000)), j = 0; j < n; j++) {
          var l = q.l0 + (q.l1 - q.l0) * (j + 0.5) / n, p = q.x ? [l, q.m] : [q.m, l];
          if (cs.some(function (c) { return c.hi[2] > h - 60 && p[0] > c.lo[0] - 60 && p[0] < c.hi[0] + 60 && p[1] > c.lo[1] - 60 && p[1] < c.hi[1] + 60; })) { continue; }
          p = [Math.round(p[0]), Math.round(p[1])];
          spots = spots.filter(function (o) { return Math.abs(o[0] - p[0]) > 700 || Math.abs(o[1] - p[1]) > 700; });
          spots.push(p); lamps.push(p);
        }
      });
      return { fill: fill, own: !!own, fz: own ? own.fz : 0, past: past, step: step, doors: doors, tone: own ? own.tone : null, tint: tint, k: k, spots: spots, lamps: lamps, U: U, F: F, u0: u0, u1: u1, v0: v0, v1: v1, h: h, b0: b0, b1: b1, win: win, winSide: wn, stubs: boxes, on: on, hung: hung, twin: twin,
               insts: cs.map(function (c) { return c.i; }),
               w0: [Math.min(cor[0][0], cor[1][0], cor[2][0], cor[3][0]), Math.min(cor[0][1], cor[1][1], cor[2][1], cor[3][1])],
               w1: [Math.max(cor[0][0], cor[1][0], cor[2][0], cor[3][0]), Math.max(cor[0][1], cor[1][1], cor[2][1], cor[3][1])] };
    }
    function layOut(D) {
      if (D._rl) { return D._rl; }
      var P = plan(D);
      if (P.moved) {
        D.insts.forEach(function (it, i) {
          var r = P.of[i];
          if (r < 0) { return; }
          it.m = it.m.slice();
          it.m[12] += P.shift[r][0]; it.m[13] += P.shift[r][1]; it.m[14] += P.shift[r][2];
        });
        (D.extras || []).forEach(function (ex) {
          var r = nearRoom(P, ex);
          if (r < 0) { return; }
          (ex.t || []).forEach(function (g) { g[1] = g[1].map(function (q, k) { return k % 3 === 0 ? q + P.shift[r][0] : (k % 3 === 1 ? q + P.shift[r][1] : q + P.shift[r][2]); }); });
        });
        if (D.house && D.house.length) {
          D._hs = P.rooms.map(function (r, k) {
            var t = P.shift[k], give = D.rooms && D.rooms.length === D.insts.length ? String(D.rooms[r.insts[0]]) : null;
            return D.house.filter(function (w) { return give === null || w.r === undefined || String(w.r) === give; }).map(function (w) {
              return Object.assign({}, w, { o: [w.o[0] + t[0], w.o[1] + t[1]], z: [w.z[0] + t[2], w.z[1] + t[2]], w: (w.w || []).map(function (q) { return [q[0], q[1] + t[2], q[2], q[3] + t[2]]; }) });
            });
          });
        }
        P = plan(D, P.of);
        P.moved = true;
      }
      if (P.rooms.length > 1) { D.rooms = P.of.map(function (r) { return r < 0 ? 0 : r; }); (D.extras || []).forEach(function (ex) { ex.r = Math.max(0, nearRoom(P, ex)); }); }
      (D.extras || []).forEach(function (ex) { ex._k = Math.max(0, nearRoom(P, ex)); });
      D._rl = P;
      return P;
    }
    function nearRoom(P, ex) {
      var c = [0, 0], n = 0, best = -1, bd = 1e30;
      (ex.t || []).forEach(function (g) { for (var k = 0; k + 2 < g[1].length; k += 3) { c[0] += g[1][k]; c[1] += g[1][k + 1]; n++; } });
      if (!n) { return -1; }
      c = [c[0] / n, c[1] / n];
      P.rooms.forEach(function (r, i) {
        var u = c[0] * r.U[0] + c[1] * r.U[1], v = c[0] * r.F[0] + c[1] * r.F[1];
        var d = Math.max(0, r.b0[0] - u, u - r.b1[0]) + Math.max(0, r.b0[1] - v, v - r.b1[1]);
        if (d < bd) { bd = d; best = i; }
      });
      return best;
    }
    function shellOf(r) {
      var out = [];
      [0, 1, 2, 3].forEach(function (s) {
        var A = s < 2 ? [r.v0, r.v1] : [r.u0, r.u1], at = A[0];
        r.win.filter(function (x) { return x.side === s; }).sort(function (x, y) { return x.a0 - y.a0; }).forEach(function (w) {
          out.push([s, at, w.a0, 0, r.h], [s, w.a0, w.a1, 0, w.b0], [s, w.a0, w.a1, w.b1, r.h]);
          at = w.a1;
        });
        out.push([s, at, A[1], 0, r.h]);
      });
      out.push([4, r.u0, r.u1, r.v0, r.v1], [5, r.u0, r.u1, r.v0, r.v1]);
      return out.filter(function (p) { return p[2] - p[1] > 1 && p[4] - p[3] > 1; });
    }
    function shellFace(r, p) {
      var s = p[0];
      if (s === 0) { return { o: [r.u0, p[1], p[3]], u: [0, 1, 0], v: [0, 0, 1], n: [1, 0, 0] }; }
      if (s === 1) { return { o: [r.u1, p[1], p[3]], u: [0, 1, 0], v: [0, 0, 1], n: [-1, 0, 0] }; }
      if (s === 2) { return { o: [p[1], r.v0, p[3]], u: [1, 0, 0], v: [0, 0, 1], n: [0, 1, 0] }; }
      if (s === 3) { return { o: [p[1], r.v1, p[3]], u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0] }; }
      if (s === 4) { return { o: [p[1], p[3], 0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }; }
      return { o: [p[1], p[3], r.h], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, -1] };
    }
    function trimOf(r) {
      var out = [], SK = 80, ST = 13;
      [0, 1, 2, 3].forEach(function (s) {
        var A = s < 2 ? [r.v0, r.v1] : [r.u0, r.u1], parts = [], at = A[0];
        r.win.filter(function (x) { return x.side === s && x.b0 < SK + 60; }).concat((r.doors || []).filter(function (x) { return x.side === s; })).sort(function (x, y) { return x.a0 - y.a0; }).forEach(function (w) { parts.push([at, w.a0 - 60]); at = w.a1 + 60; });
        parts.push([at, A[1]]);
        parts.forEach(function (q) {
          if (q[1] - q[0] < 60) { return; }
          var b = s === 0 ? [r.u0, q[0], 0, r.u0 + ST, q[1], SK] : (s === 1 ? [r.u1 - ST, q[0], 0, r.u1, q[1], SK] :
                  (s === 2 ? [q[0], r.v0, 0, q[1], r.v0 + ST, SK] : [q[0], r.v1 - ST, 0, q[1], r.v1, SK]));
          out.push({ b: b, m: "skirt" });
        });
      });
      r.win.forEach(function (w) {
        var s = w.side, fr = 58, dp = 42, W = w.a1 - w.a0, n = Math.max(2, Math.round(W / 1050)), base = [r.u0, r.u1, r.v0, r.v1][s], sg = s === 0 || s === 2 ? -1 : 1;
        var put = function (a0, a1, b0, b1) {
          var p0 = base, p1 = base - sg * dp, lo = Math.min(p0, p1), hi = Math.max(p0, p1);
          out.push({ b: s < 2 ? [lo, a0, b0, hi, a1, b1] : [a0, lo, b0, a1, hi, b1], m: "frame" });
        };
        put(w.a0, w.a1, w.b0, w.b0 + fr); put(w.a0, w.a1, w.b1 - fr, w.b1);
        if (w.b1 - w.b0 > 1900) { put(w.a0, w.a1, w.b0 + 640, w.b0 + 640 + fr); }
        for (var i = 0; i <= n; i++) { var x = w.a0 + (W - fr) * i / n; put(x, x + fr, w.b0 + fr, w.b1 - fr); }
      });
      (r.doors || []).forEach(function (d) {
        var s = d.side, base = [r.u0, r.u1, r.v0, r.v1][s], sg = s === 0 || s === 2 ? 1 : -1, W = d.a1 - d.a0, two = W > 1150, mid = (d.a0 + d.a1) / 2;
        var put = function (a0, a1, z0, z1, out1, m) { var p = base + sg * out1, lo = Math.min(base, p), hi = Math.max(base, p); out.push({ b: s < 2 ? [lo, a0, z0, hi, a1, z1] : [a0, lo, z0, a1, hi, z1], m: m }); };
        put(d.a0 - 55, d.a0 + 12, 0, d.h + 55, 22, "skirt"); put(d.a1 - 12, d.a1 + 55, 0, d.h + 55, 22, "skirt"); put(d.a0 + 12, d.a1 - 12, d.h - 12, d.h + 55, 22, "skirt");
        (two ? [[d.a0 + 16, mid - 2], [mid + 2, d.a1 - 16]] : [[d.a0 + 16, d.a1 - 16]]).forEach(function (l) { put(l[0], l[1], 8, d.h - 16, 9, "leaf"); });
        put(two ? mid + 45 : d.a1 - 190, two ? mid + 175 : d.a1 - 60, 1010, 1030, 52, "frame");
      });
      r.stubs.forEach(function (b, i) { out.push({ b: b, m: "wall", c: r.tint && r.tint[i] || null }); });
      return out;
    }
    function collect(D, P, list) {
      var rooms = P.rooms.map(function (r) { return { r: r, faces: [], boxes: [], shell: [[], [], [], [], [], []], sfaces: [], trim: [] }; });
      var W = new THREE.Matrix4(), OM = new THREE.Matrix4(), A = new THREE.Matrix4(), p = v3(0, 0, 0);
      rooms.forEach(function (R) {
        var r = R.r;
        shellOf(r).forEach(function (q) {
          var f = shellFace(r, q), T = q[0] === 4 ? K.tFloor : (q[0] === 5 ? K.tCeil : K.tWall);
          f.w = q[2] - q[1]; f.h = q[4] - q[3]; f.m = SHELL; f.T = T;
          f.calm = q[0] === 4 ? [r.on[0], r.on[1], r.twin ? 1 : 2, r.on[3]].map(function (x) { return x <= 1; }) : (r.on[3] > 1 ? null : (q[0] === 5 ? [0, 0, 0, 1] : (q[0] < 2 && Math.abs(q[2] - r.v1) < 1 ? [0, 1, 0, 0] : null)));
          f.alb = q[0] === 4 ? R.floorAlb = floorAlbedo(D) : lin(q[0] === 5 ? K.ceil : (r.tone && r.tone[q[0]] || K.wall)).toArray();
          R.shell[q[0]].push([q[1], q[2], q[3], q[4], R.faces.length]);
          R.sfaces.push({ side: q[0], f: R.faces.length, q: q });
          R.faces.push(f);
        });
        trimOf(r).forEach(function (t) {
          var b = t.b, first = R.faces.length, alb = lin(t.m === "wall" ? t.c || K.wall : (t.m === "skirt" ? K.skirt : (t.m === "leaf" ? K.leaf : K.frame))).toArray();
          boxFaces([b[0], b[1], b[2]], [b[3], b[4], b[5]]).forEach(function (f) { f.m = 0; f.alb = alb; f.T = t.m === "wall" ? K.tWall : K.tEdge; f.trim = 1; R.faces.push(f); });
          R.trim.push({ b: b, m: t.m, f: first });
          R.boxes.push({ lo: [b[0], b[1], b[2]], hi: [b[3], b[4], b[5]], M: null, set: 3, f: first });
        });
      });
      var recs = [];
      list.forEach(function (L) {
        var g = L.mesh.geometry, it = g.userData && g.userData.it, rec = { L: L, p: [] };
        recs.push(rec);
        if (L.room < 0 || !rooms[L.room]) { return; }
        var R = rooms[L.room], r = R.r, pos = g.attributes.position, nor = g.attributes.normal;
        if (!it) { it = [["g", 0, pos.count]]; }
        A.set(r.U[0], r.U[1], 0, 0, r.F[0], r.F[1], 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
        W.copy(A).multiply(L.world);
        var OP = L.md ? H.openMatrix(L.md) : null;
        if (OP) { OM.copy(W).multiply(OP); }
        it.forEach(function (q) {
          var lo = [1e12, 1e12, 1e12], hi = [-1e12, -1e12, -1e12], i, k;
          for (i = q[1]; i < q[1] + q[2]; i++) {
            var c = [pos.getX(i), pos.getY(i), pos.getZ(i)];
            for (k = 0; k < 3; k++) { if (c[k] < lo[k]) { lo[k] = c[k]; } if (c[k] > hi[k]) { hi[k] = c[k]; } }
          }
          for (k = 0; k < 3; k++) { if (hi[k] - lo[k] < 0.4) { hi[k] = lo[k] + 0.4; } }
          var first = R.faces.length, md = L.md;
          boxFaces(lo, hi).forEach(function (f) {
            if (OP) { f.alt = boxFaces(lo, hi)[(R.faces.length - first)]; place(f.alt, OM); }
            place(f, W);
            f.m = 0; f.md = md ? 1 : 0;
            f.alb = L.alb; f.T = 0; f.fix = L.fix || 0;
            f.back = !md && atWall(r, f);
            f.own = L.own;
            R.faces.push(f);
          });
          rec.p.push({ k: q[0], a: q[1], n: q[2], lo: lo, hi: hi, f: first, own: q[3] ? 1 : 0 });
          if (L.deco && !md && [0, 1, 2].filter(function (a) { return hi[a] - lo[a] > 240; }).length > 1) {
            var eb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
            for (var ci = 0; ci < 8; ci++) { p.set(ci & 1 ? hi[0] : lo[0], ci & 2 ? hi[1] : lo[1], ci & 4 ? hi[2] : lo[2]).applyMatrix4(W); [p.x, p.y, p.z].forEach(function (x, a) { eb[a] = Math.min(eb[a], x); eb[a + 3] = Math.max(eb[a + 3], x); }); }
            if (eb[5] > 300) { (R.ext || (R.ext = [])).push({ b: eb, i: L.own }); }
          }
          if (L.solid && !L.occ && (q[0] === "b" || (q[3] && q[3].length) || solidity(g, q) > 0.3)) {
            (q[3] && q[3].length ? stuff(g, q) : [[lo, hi]]).forEach(function (o) {
              R.boxes.push({ lo: o[0], hi: o[1], M: o[2] ? W.clone().multiply(o[2]) : W.clone(), set: md ? 1 : 3, f: first, own: L.own });
              if (OP) { R.boxes.push({ lo: o[0], hi: o[1], M: o[2] ? OM.clone().multiply(o[2]) : OM.clone(), set: 2, f: first, own: L.own }); }
            });
          }
        });
        (L.occ || []).forEach(function (b, i) { R.boxes.push({ lo: b[0], hi: b[1], M: W.clone(), set: 3, f: rec.p[i % rec.p.length].f, own: L.own }); });
      });
      return { rooms: rooms, recs: recs };
    }
    function atWall(r, f) {
      var n = f.n, o = f.o;
      if ((n[0] < -0.99 && o[0] - r.u0 < 70) || (n[0] > 0.99 && r.u1 - o[0] < 70) || (n[1] < -0.99 && o[1] - r.v0 < 70) || (n[1] > 0.99 && r.v1 - o[1] < 70) || (n[2] > 0.99 && r.h - o[2] < 90)) { return true; }
      var a = Math.abs(n[0]) > 0.99 ? 0 : (Math.abs(n[1]) > 0.99 ? 1 : -1), m = [0, 1, 2].map(function (k) { return o[k] + (f.u[k] * f.w + f.v[k] * f.h) / 2; });
      return a >= 0 && r.stubs.some(function (b) {
        var d = n[a] > 0 ? b[a] - o[a] : o[a] - b[a + 3];
        return d > -2 && d < 70 && m[1 - a] > b[1 - a] && m[1 - a] < b[4 - a] && m[2] > b[2] && m[2] < b[5];
      });
    }
    function stuff(g, q) {
      var p = g.attributes.position, a = [], i, k, m = q[2] / 3;
      if (m <= 400) {
        for (i = q[1]; i < q[1] + q[2]; i++) { a.push(p.getX(i), p.getY(i), p.getZ(i)); }
        var sq = squared(a);
        if (sq) { return sq.map(function (b) { return [[b[0], b[1], b[2]], [b[3], b[4], b[5]]]; }); }
        var big = 0, dir = null, ok = true, N = [];
        for (i = 0; i < a.length; i += 9) {
          var ux = a[i + 3] - a[i], uy = a[i + 4] - a[i + 1], uz = a[i + 5] - a[i + 2], vx = a[i + 6] - a[i], vy = a[i + 7] - a[i + 1], vz = a[i + 8] - a[i + 2];
          var n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
          if (l < 1e-6) { continue; }
          for (k = 0; k < 3; k++) { n[k] /= l; }
          if (Math.abs(n[2]) > 0.999) { continue; }
          if (Math.abs(n[2]) > 0.001) { ok = false; break; }
          N.push(n);
          if (l > big) { big = l; dir = n; }
        }
        ok = ok && dir && N.every(function (n) { var d = Math.abs(n[0] * dir[0] + n[1] * dir[1]); return d > 0.999 || d < 0.03; });
        if (ok) {
          var M = new THREE.Matrix4().makeRotationZ(Math.atan2(dir[1], dir[0])), I = new THREE.Matrix4().makeRotationZ(-Math.atan2(dir[1], dir[0])), P = v3(0, 0, 0), b2 = [];
          for (i = 0; i < a.length; i += 3) { P.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(I); b2.push(P.x, P.y, P.z); }
          sq = squared(b2);
          if (sq) { return sq.map(function (b) { return [[b[0], b[1], b[2]], [b[3], b[4], b[5]], M]; }); }
        }
      }
      return q[3];
    }
    function solidity(g, q) {
      var p = g.attributes.position, ix = g.index, V = 0, lo = [1e12, 1e12, 1e12], hi = [-1e12, -1e12, -1e12], i;
      for (i = q[1]; i < q[1] + q[2]; i++) {
        var c = [p.getX(i), p.getY(i), p.getZ(i)];
        for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], c[k]); hi[k] = Math.max(hi[k], c[k]); }
      }
      if (ix) { return 0.5; }
      for (i = q[1]; i + 2 < q[1] + q[2]; i += 3) {
        var ax = p.getX(i) - lo[0], ay = p.getY(i) - lo[1], az = p.getZ(i) - lo[2], bx = p.getX(i + 1) - lo[0], by = p.getY(i + 1) - lo[1], bz = p.getZ(i + 1) - lo[2];
        var cx = p.getX(i + 2) - lo[0], cy = p.getY(i + 2) - lo[1], cz = p.getZ(i + 2) - lo[2];
        V += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
      }
      return Math.abs(V) / Math.max(1, (hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2]));
    }
    function squared(a) {
      var X = [[], [], []], i, k, t = [], n = a.length / 9;
      if (n < 12 || n > 400) { return null; }
      for (i = 0; i < a.length; i++) {
        var L = X[i % 3], hit = false;
        for (k = 0; k < L.length && !hit; k++) { hit = Math.abs(L[k] - a[i]) < 0.6; }
        if (!hit) { L.push(a[i]); if (L.length > 14) { return null; } }
      }
      X.forEach(function (l) { l.sort(function (p, q) { return p - q; }); });
      for (i = 0; i < n; i++) {
        var o = i * 9, flat = -1;
        for (k = 0; k < 3; k++) { if (Math.abs(a[o + k] - a[o + 3 + k]) < 0.6 && Math.abs(a[o + k] - a[o + 6 + k]) < 0.6) { flat = k; } }
        if (flat < 0) { return null; }
        if (flat === 2) { t.push(o); }
      }
      var nx = X[0].length - 1, ny = X[1].length - 1, nz = X[2].length - 1, F = {}, x, y, z, out = [];
      if (nx < 1 || ny < 1 || nz < 1) { return null; }
      for (x = 0; x < nx; x++) {
        for (y = 0; y < ny; y++) {
          var cx = X[0][x] + (X[0][x + 1] - X[0][x]) * 0.4871, cy = X[1][y] + (X[1][y + 1] - X[1][y]) * 0.5193, zs = [];
          t.forEach(function (o) {
            var e = function (p, q) { return (a[q] - a[p]) * (cy - a[p + 1]) - (a[q + 1] - a[p + 1]) * (cx - a[p]); }, e0 = e(o, o + 3), e1 = e(o + 3, o + 6), e2 = e(o + 6, o);
            if ((e0 > 0 && e1 > 0 && e2 > 0) || (e0 < 0 && e1 < 0 && e2 < 0)) { zs.push(a[o + 2]); }
          });
          if (zs.length % 2) { return null; }                    // not closed: leave it as it came
          for (z = 0; z < nz; z++) { var c = (X[2][z] + X[2][z + 1]) / 2; if (zs.filter(function (q) { return q > c; }).length % 2) { F[x + "," + y + "," + z] = 1; } }
        }
      }
      var full = function (x0, x1, y0, y1, z0, z1) { for (var i = x0; i <= x1; i++) { for (var j = y0; j <= y1; j++) { for (var k = z0; k <= z1; k++) { if (!F[i + "," + j + "," + k]) { return false; } } } } return true; };
      for (z = 0; z < nz; z++) {
        for (y = 0; y < ny; y++) {
          for (x = 0; x < nx; x++) {
            if (!F[x + "," + y + "," + z]) { continue; }
            var x1 = x, y1 = y, z1 = z;
            while (z1 + 1 < nz && full(x, x, y, y, z1 + 1, z1 + 1)) { z1++; }
            while (x1 + 1 < nx && full(x1 + 1, x1 + 1, y, y, z, z1)) { x1++; }
            while (y1 + 1 < ny && full(x, x1, y1 + 1, y1 + 1, z, z1)) { y1++; }
            for (i = x; i <= x1; i++) { for (var j = y; j <= y1; j++) { for (k = z; k <= z1; k++) { delete F[i + "," + j + "," + k]; } } }
            out.push([X[0][x], X[1][y], X[2][z], X[0][x1 + 1], X[1][y1 + 1], X[2][z1 + 1]]);
            if (out.length > 60) { return null; }
          }
        }
      }
      return out.length ? out : null;
    }
    function boxFaces(lo, hi) {
      var s = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
      var f = function (o, u, v, n, w, h) { return { o: o, u: u, v: v, n: n, w: w, h: h }; };
      return [f([lo[0], lo[1], lo[2]], [0, 1, 0], [0, 0, 1], [-1, 0, 0], s[1], s[2]), f([hi[0], lo[1], lo[2]], [0, 1, 0], [0, 0, 1], [1, 0, 0], s[1], s[2]),
              f([lo[0], lo[1], lo[2]], [1, 0, 0], [0, 0, 1], [0, -1, 0], s[0], s[2]), f([lo[0], hi[1], lo[2]], [1, 0, 0], [0, 0, 1], [0, 1, 0], s[0], s[2]),
              f([lo[0], lo[1], lo[2]], [1, 0, 0], [0, 1, 0], [0, 0, -1], s[0], s[1]), f([lo[0], lo[1], hi[2]], [1, 0, 0], [0, 1, 0], [0, 0, 1], s[0], s[1])];
    }
    function place(f, M) {
      var e = M.elements, d = function (q) { return [e[0] * q[0] + e[4] * q[1] + e[8] * q[2], e[1] * q[0] + e[5] * q[1] + e[9] * q[2], e[2] * q[0] + e[6] * q[1] + e[10] * q[2]]; };
      var o = d(f.o);
      f.o = [o[0] + e[12], o[1] + e[13], o[2] + e[14]];
      f.u = d(f.u); f.v = d(f.v); f.n = d(f.n);
    }
    function atlas(C, kinds, scale, slim) {
      var all = [], k = 0, n = 0;
      C.rooms.forEach(function (R) { R.faces.forEach(function (f) { f.id = k; f.kind = kinds[k++]; all.push(f); }); });
      all.forEach(function (f) {
        if (!f.kind || f.kind === BACK) { f.tw = f.th = 0; return; }
        var small = Math.min(f.w, f.h) < 60, T = f.fix ? 0 : (f.m === SHELL ? f.T : (f.trim ? f.T : (small ? K.tEdge : (f.kind === IN ? K.tIn : K.tOut)))) * scale;
        if (slim && f.m !== SHELL && !f.trim) { T *= slim; }
        if (f.fix) { f.tw = f.th = f.fix; } else {
          f.tw = f.w < 60 ? 2 : Math.max(2, Math.min(700, Math.floor(f.w / T + 0.5) + 1));
          f.th = f.h < 60 ? 2 : Math.max(2, Math.min(700, Math.floor(f.h / T + 0.5) + 1));
        }
        f.turn = f.th > f.tw;                                    // lying: the rows pack tighter
        n += f.tw * f.th;
      });
      var AW = n > 1500000 ? 2048 : (n > 340000 ? 1024 : 512);
      var ord = all.filter(function (f) { return f.tw; }), bk = { tw: 2, th: 2, w: 1, h: 1, id: -1, turn: false };
      ord.push(bk);                                              // the one even patch every wall-side face wears
      n += 4;
      ord.sort(function (a, b) { return Math.min(b.tw, b.th) - Math.min(a.tw, a.th) || Math.max(b.tw, b.th) - Math.max(a.tw, a.th) || a.id - b.id; });
      var rows = [], y = 0;
      ord.forEach(function (f) {
        var w = (f.turn ? f.th : f.tw) + 2, h = (f.turn ? f.tw : f.th) + 2, r = null;
        w += w & 1; h += h & 1;
        for (var i = rows.length - 1; i >= 0 && i >= rows.length - 40; i--) { if (rows[i].h >= h && AW - rows[i].x >= w) { r = rows[i]; break; } }
        if (!r) { r = { y: y, h: h, x: 0 }; y += h; rows.push(r); }
        f.ax = r.x + 1; f.ay = r.y + 1;
        r.x += w;
      });
      all.forEach(function (f) { if (f.kind === BACK) { f.tw = f.th = 2; f.ax = bk.ax; f.ay = bk.ay; f.turn = false; } });
      return { w: AW, h: Math.max(4, Math.ceil(y / 4) * 4), n: n, all: all, back: bk };
    }
    function uvAt(at, f, a, b, out) {
      var x = 0.5 + a * (f.tw - 1), y = 0.5 + b * (f.th - 1);
      if (f.turn) { var t = x; x = y; y = t; }
      out[0] = (f.ax + x) / at.w; out[1] = 1 - (f.ay + y) / at.h;
    }
    var PL = ["kind", "tw", "th", "ax", "ay", "turn"];
    function apart(C, kinds, scale) {
      var keep = [], n = 0, at;
      C.rooms.forEach(function (R) { R.faces.forEach(function (f) { keep.push(PL.map(function (p) { return f[p]; })); }); });
      at = atlas(C, kinds, scale, 2);
      at.all.forEach(function (f) { var q = keep[n++]; f.z = { w: f.w, h: f.h, calm: f.calm }; PL.forEach(function (p, i) { f.z[p] = f[p]; f[p] = q[i]; }); });
      return at;
    }
    function owners(D) {
      var ids = {}, n = 0;
      return (D.insts || []).map(function (it) { var k = it.r !== undefined ? "r" + it.r : String(it.n); if (ids[k] === undefined) { ids[k] = n++; } return ids[k]; });
    }
    function sceneOf(R, who) {
      var nb = R.boxes.length, nf = R.faces.length, r = R.r;
      var S = { nb: nb, box: new Float32Array(nb * 6), rot: new Int32Array(nb).fill(-1), set: new Uint8Array(nb), bf: new Int32Array(nb * 6).fill(-1), b0: new Int32Array(nb), bl: new Float32Array(nb * 12),
                nf: nf, fo: new Float32Array(nf * 3), fu: new Float32Array(nf * 3), fv: new Float32Array(nf * 3), fn: new Float32Array(nf * 3), fs: new Float32Array(nf * 2),
                ft: new Int32Array(nf * 3), fp: new Int32Array(nf * 3), fa: new Float32Array(nf * 3), fm: new Uint8Array(nf), mv: new Uint8Array(nf), sh: new Uint8Array(nf),
                room: { u0: r.u0, u1: r.u1, v0: r.v0, v1: r.v1, h: r.h }, shell: R.shell, win: [], sun: null,
                lamp: ((r.lamps || []).length ? r.lamps : r.spots || []).map(function (p) { return [p[0], p[1], r.h - 12, K.lampE, K.lampE, K.lampE, 0, 0, 0]; }) };
      var rr = [];
      R.faces.forEach(function (f, i) {
        for (var k = 0; k < 3; k++) { S.fo[i * 3 + k] = f.o[k]; S.fu[i * 3 + k] = f.u[k]; S.fv[i * 3 + k] = f.v[k]; S.fn[i * 3 + k] = f.n[k]; S.fa[i * 3 + k] = f.alb[k]; }
        S.fs[i * 2] = f.w; S.fs[i * 2 + 1] = f.h; S.fm[i] = f.m; S.mv[i] = f.md; S.sh[i] = f.m === SHELL ? 1 : 0;     // (fm becomes the kind once the faces are sorted)
      });
      R.boxes.forEach(function (b, i) {
        var c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, (b.lo[2] + b.hi[2]) / 2], h = [(b.hi[0] - b.lo[0]) / 2, (b.hi[1] - b.lo[1]) / 2, (b.hi[2] - b.lo[2]) / 2];
        var e = b.M ? b.M.elements : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
        var ax = [[e[0], e[1], e[2]], [e[4], e[5], e[6]], [e[8], e[9], e[10]]];
        var cc = [0, 1, 2].map(function (k) { return e[k] * c[0] + e[4 + k] * c[1] + e[8 + k] * c[2] + e[12 + k]; });
        var ext = [0, 1, 2].map(function (k) { return Math.abs(ax[0][k]) * h[0] + Math.abs(ax[1][k]) * h[1] + Math.abs(ax[2][k]) * h[2]; });
        for (var k = 0; k < 3; k++) { S.box[i * 6 + k] = cc[k] - ext[k]; S.box[i * 6 + 3 + k] = cc[k] + ext[k]; }
        S.set[i] = b.set;
        var straight = ax.every(function (a) { return Math.max(Math.abs(a[0]), Math.abs(a[1]), Math.abs(a[2])) > 0.99999; });
        if (straight) {
          for (var a = 0; a < 3; a++) {
            var q = Math.abs(ax[a][0]) > 0.9 ? 0 : (Math.abs(ax[a][1]) > 0.9 ? 1 : 2), up = ax[a][q] > 0;
            S.bf[i * 6 + q * 2 + (up ? 0 : 1)] = b.f + a * 2; S.bf[i * 6 + q * 2 + (up ? 1 : 0)] = b.f + a * 2 + 1;
          }
        } else {
          S.rot[i] = rr.length / 15;
          rr.push(cc[0], cc[1], cc[2], h[0], h[1], h[2], ax[0][0], ax[0][1], ax[0][2], ax[1][0], ax[1][1], ax[1][2], ax[2][0], ax[2][1], ax[2][2]);
          for (var s = 0; s < 6; s++) { S.bf[i * 6 + s] = b.f + s; }
        }
        S.b0[i] = b.f;
        for (var m = 0; m < 3; m++) {
          var hh = Math.max(1e-3, h[m] * 2);
          for (var c3 = 0; c3 < 3; c3++) { S.bl[i * 12 + m * 4 + c3] = ax[m][c3] / hh; }
          S.bl[i * 12 + m * 4 + 3] = 0.5 - (ax[m][0] * cc[0] + ax[m][1] * cc[1] + ax[m][2] * cc[2]) / hh;
        }
      });
      S.R = new Float32Array(rr.length ? rr : 15);
      if (who) {
        var o1 = function (x) { return x.own === undefined || x.own < 0 ? -1 : who[x.own]; };
        S.solo = 1; S.ow = Int32Array.from(R.boxes, o1); S.fw = Int32Array.from(R.faces, o1);
      }
      r.win.forEach(function (w) {
        var s = w.side, base = [r.u0, r.u1, r.v0, r.v1][s], out = s === 0 || s === 2 ? -1 : 1, off = base + out * 95;
        S.win.push({ side: s, a0: w.a0, a1: w.a1, b0: w.b0, b1: w.b1, sun: w.sun, veil: w.veil, o: s < 2 ? [off, w.a0, w.b0] : [w.a0, off, w.b0], a: s < 2 ? [0, 1, 0] : [1, 0, 0],
                     n: [[1, 0], [-1, 0], [0, 1], [0, -1]][s], sky: w.veil ? K.veil : K.sky, gnd: K.gnd });
        if (w.sun) {
          var el = K.sunUp * Math.PI / 180, sw = K.sunIn * Math.PI / 180, n = [[-1, 0], [1, 0], [0, -1], [0, 1]][s];
          var h2 = s < 2 ? [n[0] * Math.cos(sw), Math.sin(sw)] : [Math.sin(sw) * 0.8, n[1] * Math.cos(sw)], l = Math.sqrt(h2[0] * h2[0] + h2[1] * h2[1]);
          S.sun = { d: [h2[0] / l * Math.cos(el), h2[1] / l * Math.cos(el), Math.sin(el)], E: K.sun, r: K.sunR };
        }
      });
      (r.fill || []).forEach(function (w) {
        S.win.push({ side: 3, a0: w.a0, a1: w.a1, b0: w.b0, b1: w.b1, sun: 0, veil: 1, soft: 1, o: [w.a0, r.v1 + w.out + 95, w.b0], a: [1, 0, 0], n: [0, -1], sky: [w.e, w.e, w.e], gnd: K.gnd });
      });
      return S;
    }
    function crew(n) {
      var src = "var K=(" + KERNEL.toString() + ")();onmessage=function(e){var m=e.data,r;if(m.op==='load'){K.load(m.s);return;}if(m.op==='patch'){K.patch(m.b);return;}" +
        "r=K[m.op].apply(null,m.a);postMessage({j:m.j,r:r});};";
      var ws = [], me = KERNEL(), url = null;
      try {
        url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
        for (var i = 0; i < n; i++) { ws.push({ w: new Worker(url), busy: false, ok: true }); }
      } catch (e) { ws = []; }
      return {
        n: ws.length,
        all: function (m) { ws.forEach(function (x) { x.w.postMessage(m); }); if (m.op === "load") { me.load(m.s); } else { me.patch(m.b); } },
        run: function (op, jobs, take, done) {
          var next = 0, left = jobs.length, dead = false, ch = new MessageChannel();
          if (!left) { done(); return; }
          var give = function (x) {
            if (next >= jobs.length) { x.busy = false; return; }
            var j = next++;
            x.busy = true; x.job = j;
            x.w.postMessage({ op: op, a: jobs[j], j: j });
          };
          var got = function (j, r) { take(j, r); if (--left === 0 && !dead) { dead = true; ch.port1.close(); done(); } };
          ws.forEach(function (x) {
            x.w.onmessage = function (e) { got(e.data.j, e.data.r); give(x); };
            x.w.onerror = function () { var j = x.job; ws = ws.filter(function (y) { return y !== x; }); got(j, me[op].apply(null, jobs[j])); if (!ws.length) { ch.port2.postMessage(0); } };
            give(x);
          });
          ch.port1.onmessage = function () {
            if (dead) { return; }
            if (next < jobs.length) { var j = next++; got(j, me[op].apply(null, jobs[j])); }
            else { var x = 0; for (var i = 0; i < 400000; i++) { x += Math.sqrt(i); } ch.x = x; }
            if (!dead) { ch.port2.postMessage(0); }
          };
          if (!ws.length) { ch.port2.postMessage(0); }
        },
        end: function () { ws.forEach(function (x) { x.w.terminate(); }); if (url) { URL.revokeObjectURL(url); } }
      };
    }
    function lumps(n, cost, per) {
      var out = [], a = 0, c = 0;
      for (var i = 0; i < n; i++) { c += cost(i); if (c >= per || i === n - 1) { out.push([a, i + 1]); a = i + 1; c = 0; } }
      return out;
    }
    function bake(D, C, opt, done) {
      var cr = crew(opt.workers === undefined ? Math.max(1, Math.min(7, (navigator.hardwareConcurrency || 4) - 1)) : opt.workers);
      opt.crew = cr;
      var t0 = Date.now(), info = { workers: cr.n, faces: 0, boxes: 0 }, kinds = [], SC = C.rooms.map(function (R) { return sceneOf(R); }), res = [];
      SC.forEach(function (S) { info.faces += S.nf; info.boxes += S.nb; });
      var mark = function (n) { info[n] = Date.now() - t0; };
      var each = function (fn, then) { var i = 0; (function go() { if (i >= SC.length) { then(); return; } var k = i++; fn(SC[k], C.rooms[k], k, go); })(); };
      each(function (S, R, k, go) {
        cr.all({ op: "load", s: S });
        var j = lumps(S.nf, function () { return 1; }, 160), out = new Uint8Array(S.nf);
        cr.run("classify", j, function (i, r) { out.set(r, j[i][0]); }, function () { R.faces.forEach(function (f, i) {
          if (f.back) { out[i] = BACK; return; }
          if (out[i] !== IN || !f.md) { return; }
          if (!f.alt) { out[i] = BACK; return; }                 // a folding pair: no one open place to light it in
          for (var c = 0; c < 3; c++) { S.fo[i * 3 + c] = f.alt.o[c]; S.fu[i * 3 + c] = f.alt.u[c]; S.fv[i * 3 + c] = f.alt.v[c]; S.fn[i * 3 + c] = f.alt.n[c]; }
        }); S.fm = out; kinds[k] = out; go(); });
      }, function () {
        mark("seen");
        var flat = [];
        kinds.forEach(function (a) { for (var i = 0; i < a.length; i++) { flat.push(a[i]); } });
        var scale = 1, at = atlas(C, flat, scale), most = opt.texels || K.texels;
        while (at.n > most && scale < 4) { scale = Math.round(scale * Math.max(1.04, Math.sqrt(at.n / most)) * 100) / 100; at = atlas(C, flat, scale); }
        info.texels = at.n; info.scale = scale; info.atlas = at.w + "x" + at.h;
        each(function (S, R, k, go) { solve(cr, S, R, opt, function (f) { return f.kind; }, function (f) { return f; }, mark, function (x) { res[k] = x; go(); }); }, function () {
          var last = function (solo) {
            cr.end();
            var pay = null;
            try { if (solo) { settle(C, solo); } pay = develop(D, C, at, res, flat, scale, info, opt, solo); if (solo) { pay.solo = differ(C, res, solo, scale, info); } } catch (e) { pay = { _err: "develop: " + (e && e.stack || e) }; }
            mark("done");
            done(pay, info);
          };
          if (opt.solo) { alone(D, C, cr, opt, scale, each, last); } else { last(null); }
        });
      });
    }
    function alone(D, C, cr, opt, scale, each, then) {
      var who = owners(D), SS = C.rooms.map(function (R) { return sceneOf(R, who); }), seen = [], res = [], flat = [];
      each(function (S0, R, k, go) {
        var S = SS[k], out = new Uint8Array(S.nf), j = lumps(S.nf, function () { return 1; }, 160);
        cr.all({ op: "load", s: S });
        cr.run("classify", j, function (i, r) { out.set(r, j[i][0]); }, function () {
          R.faces.forEach(function (f, i) { if (f.back) { out[i] = BACK; } });
          seen[k] = out; go();
        });
      }, function () {
        seen.forEach(function (a, k) { C.rooms[k].faces.forEach(function (f, i) { flat.push(a[i] === OUT && !f.fix ? OUT : 0); }); });
        apart(C, flat, scale);
        each(function (S0, R, k, go) {
          SS[k].fm = seen[k];
          solve(cr, SS[k], R, opt, function (f, i) { return seen[k][i]; }, function (f) { return f.z; }, function () {}, function (x) { res[k] = x; go(); });
        }, function () { then({ res: res, who: who }); });
      });
    }
    function settle(C, solo) {
      var tmp = new Float32Array(720 * 720 * 3);
      C.rooms.forEach(function (R, k) {
        var S = solo.res[k].S, T = solo.res[k].T;
        R.faces.forEach(function (f, i) {
          var z = f.z, o = S.ft[i * 3 + 2], w = z.tw, h = z.th;
          if (!z.kind) { return; }
          fill(T, o, w, h);
          if (w > 4 && h > 4) { soft(T, o, w, h); }
          if (w > 2 && h > 2) { smooth(T, o, w, h, 0, tmp, f.m === SHELL ? 5 : 4); if (S.lamp.length) { smooth(T, o, w, h, 4, tmp, 4); } }
          if (f.m === SHELL && f.calm) { calm(T, o, z); }
        });
      });
    }
    function under(R, one, two) {
      var T = one.T, S = one.S, U = two.T, S2 = two.S, un = one.un, W3 = [0.2126, 0.7152, 0.0722], wb = R.white, la = S2.lamp.length;
      R.faces.forEach(function (f, i) {
        var z = f.z, w = f.tw, h = f.th, o = S.ft[i * 3 + 2], o2 = S2.ft[i * 3 + 2], n = w * h, d, m, x, y, c;
        if (f.kind !== OUT || !z || !z.kind || n < 2) { return; }
        for (m = 0, c = 0; m < n; m++) { c += un[o + m]; }
        if (!c) { return; }
        d = new Uint8Array(n);
        for (m = 0; m < n; m++) { d[m] = un[o + m] ? 9 : 0; }
        for (var g = 0; g < 7; g++) { for (m = 0; m < n; m++) { if (d[m] !== 9) { continue; } x = m % w; y = (m - x) / w; if ((x && d[m - 1] === g) || (x < w - 1 && d[m + 1] === g) || (y && d[m - w] === g) || (y < h - 1 && d[m + w] === g)) { d[m] = g + 1; } } }
        for (m = 0; m < n; m++) {
          if (d[m] < 4) { continue; }
          x = m % w; y = (m - x) / w;
          var q2 = (o2 + Math.round(h > 1 ? y / (h - 1) * (z.th - 1) : 0) * z.tw + Math.round(w > 1 ? x / (w - 1) * (z.tw - 1) : 0)) * 7, q = (o + m) * 7, k = Math.min(1, (d[m] - 3) / 4), l2 = 0;
          if (la) { l2 = U[q2 + 4] * W3[0] + U[q2 + 5] * W3[1] + U[q2 + 6] * W3[2]; }
          for (c = 0; c < 3; c++) { T[q + c] += ((U[q2 + c] + l2 * K.lamp[c] / wb[c]) / 3 - T[q + c]) * k; }
          T[q + 3] *= 1 - k;
        }
      });
    }
    function differ(C, res, solo, scale, info) {
      var keep = [], top = [0.05, 0.05], lum = function (r, g, b) { return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      C.rooms.forEach(function (R, k) {
        var S = solo.res[k].S, T = solo.res[k].T, S1 = res[k].S, T1 = res[k].T, wb = R.white, lw = wb.map(function (x) { return 1 / x; }), x1 = R.expo / Math.PI, sunL = lum(K.sun[0] * wb[0], K.sun[1] * wb[1], K.sun[2] * wb[2]) * x1;
        R.faces.forEach(function (f, i) {
          var z = f.z;
          f.dz = null;
          if (!z.kind) { keep.push(0); return; }
          var o = S.ft[i * 3 + 2], w = z.tw, h = z.th, n = w * h, A = new Float32Array(n), B = new Float32Array(n), mA = 0, mB = 0, lit = f.kind === OUT, o1 = S1.ft[i * 3 + 2];
          for (var y = 0; y < h; y++) {
            for (var x = 0; x < w; x++) {
              var q = (o + y * w + x) * 7, a = [0, 0, 0, 0], c, la = S.lamp.length ? lum(T[q + 4], T[q + 5], T[q + 6]) : 0;
              if (lit) {
                var u = f.tw > 1 ? x / Math.max(1, w - 1) * (f.tw - 1) : 0, v = f.th > 1 ? y / Math.max(1, h - 1) * (f.th - 1) : 0, u0 = Math.min(f.tw - 1, Math.floor(u + 1e-6)), v0 = Math.min(f.th - 1, Math.floor(v + 1e-6)), fu = Math.max(0, u - u0), fv = Math.max(0, v - v0);
                [[u0, v0, (1 - fu) * (1 - fv)], [Math.min(f.tw - 1, u0 + 1), v0, fu * (1 - fv)], [u0, Math.min(f.th - 1, v0 + 1), (1 - fu) * fv], [Math.min(f.tw - 1, u0 + 1), Math.min(f.th - 1, v0 + 1), fu * fv]].forEach(function (e) {
                  if (e[2] < 1e-5) { return; }
                  var p = (o1 + e[1] * f.tw + e[0]) * 7; for (var d = 0; d < 4; d++) { a[d] += T1[p + d] * e[2]; }
                });
              }
              var s = 0, W3 = [0.2126, 0.7152, 0.0722];
              for (c = 0; c < 3; c++) { s += W3[c] * wb[c] * (T[q + c] + la * K.lamp[c] * lw[c] - a[c]); }
              A[y * w + x] = Math.max(0, s * x1); B[y * w + x] = Math.max(0, (T[q + 3] - a[3]) * sunL);
              mA = Math.max(mA, A[y * w + x]); mB = Math.max(mB, B[y * w + x]);
            }
          }
          if (mA < 0.03 && mB < 0.05) { keep.push(0); return; }
          keep.push(OUT); f.dz = [A, B]; top[0] = Math.max(top[0], mA); top[1] = Math.max(top[1], mB);
        });
      });
      top = top.map(function (x) { return Math.round(Math.min(K.max, x) * 1000) / 1000; });
      var at = apart(C, keep, scale), cv = document.createElement("canvas");
      cv.width = at.w; cv.height = at.h * 2;
      var g = cv.getContext("2d"), im = g.createImageData(cv.width, cv.height), d = im.data;
      for (var a3 = 3; a3 < d.length; a3 += 4) { d[a3] = 255; }
      C.rooms.forEach(function (R) {
        R.faces.forEach(function (f) {
          var z = f.z;
          if (!z.kind || !f.dz) { return; }
          for (var y = -1; y <= z.th; y++) {
            for (var x = -1; x <= z.tw; x++) {
              var i = Math.min(z.th - 1, Math.max(0, y)) * z.tw + Math.min(z.tw - 1, Math.max(0, x)), px = z.turn ? z.ax + y : z.ax + x, py = z.turn ? z.ay + x : z.ay + y;
              for (var p = 0; p < 2; p++) { var o = ((py + p * at.h) * at.w + px) * 4; d[o] = d[o + 1] = d[o + 2] = Math.round(255 * srgb(Math.min(1, f.dz[p][i] / top[p]))); }
            }
          }
          f.dz = null;
        });
      });
      g.putImageData(im, 0, 0);
      var img = cv.toDataURL("image/webp", 0.92);
      if (img.indexOf("image/webp") < 0) { img = cv.toDataURL("image/jpeg", 0.92); }
      info.solo = { texels: at.n, atlas: at.w + "x" + at.h, bytes: img.length, faces: keep.filter(Boolean).length, top: top };
      return { w: at.w, h: at.h, s: scale, n: keep.length, m: top, k: pack(keep), day: img, sun: solo.res.map(function (r) { return r.S.sun ? r.S.sun.d.map(function (x) { return Math.round(x * 1e5) / 1e5; }) : 0; }) };
    }
    function solve(cr, S, R, opt, kind, dim, mark, then) {
          var np = 0, nt = 0;
          R.faces.forEach(function (f, i) {
            var fk = kind(f, i), fz = dim(f);
            if (fk === BACK) { S.fp[i * 3] = S.fp[i * 3 + 1] = 1; S.fp[i * 3 + 2] = np++; S.ft[i * 3 + 2] = nt; S.fm[i] = 0; return; }
            var pw = fk ? Math.min(f.m === SHELL ? 40 : K.patchMax, Math.max(1, Math.round(f.w / K.patch))) : 1, ph = fk ? Math.min(f.m === SHELL ? 40 : K.patchMax, Math.max(1, Math.round(f.h / K.patch))) : 1;
            S.fp[i * 3] = pw; S.fp[i * 3 + 1] = ph; S.fp[i * 3 + 2] = np; np += pw * ph;
            S.ft[i * 3] = fz.tw; S.ft[i * 3 + 1] = fz.th; S.ft[i * 3 + 2] = nt; nt += fz.tw * fz.th;
          });
          cr.all({ op: "load", s: S });
          var NH = opt.nPatch || K.nPatch, E = new Float32Array(np * 6), hit = new Int32Array(np * NH), B = new Float32Array(np * 6), alb = new Float32Array(np * 3), pf = new Int32Array(np);
          for (var i = 0; i < S.nf; i++) { for (var q = S.fp[i * 3 + 2], e = q + S.fp[i * 3] * S.fp[i * 3 + 1]; q < e; q++) { pf[q] = i; alb[q * 3] = S.fa[i * 3]; alb[q * 3 + 1] = S.fa[i * 3 + 1]; alb[q * 3 + 2] = S.fa[i * 3 + 2]; } }
          var j = lumps(S.nf, function (x) { return S.fp[x * 3] * S.fp[x * 3 + 1]; }, 220).map(function (x) { return [x[0], x[1], NH]; });
          cr.run("patches", j, function (x, r) { E.set(r.E, r.p0 * 6); hit.set(r.hit, r.p0 * NH); }, function () {
            for (var it = 0; it <= (opt.bounce || K.bounce); it++) {
              var N = new Float32Array(np * 6);
              for (var p = 0; p < np; p++) {
                var s = [0, 0, 0, 0, 0, 0], h0 = p * NH, c;
                if (it) { for (var h = 0; h < NH; h++) { var t = hit[h0 + h]; if (t >= 0) { t *= 6; for (c = 0; c < 6; c++) { s[c] += B[t + c]; } } } }
                for (c = 0; c < 6; c++) { N[p * 6 + c] = alb[p * 3 + c % 3] / Math.PI * (E[p * 6 + c] + s[c] * Math.PI / NH); }
              }
              B = N;
            }
            mark("bounced");
            cr.all({ op: "patch", b: B });
            var NT = opt.nTexel || K.nTexel, KW = opt.kWin || K.kWin, T = new Float32Array(nt * 7);
            var j2 = lumps(S.nf, function (x) { return S.fm[x] ? S.ft[x * 3] * S.ft[x * 3 + 1] : 0; }, 2600).map(function (x) { return [x[0], x[1], NT, KW]; });
            cr.run("texels", j2, function (x, r) { T.set(r.out, r.t0 * 7); }, function () { mark("lit"); then({ S: S, T: T, B: B }); });
          });
    }
    function smooth(T, o, w, h, ch, tmp, rad) {
      var n = w * h, G = new Float32Array(n), F = new Float32Array(n), x, y, d, k, q, i, g;
      for (var pass = 0; pass < 4; pass++) {
        for (i = 0; i < n; i++) { q = (o + i) * 7; F[i] = T[q] < 0 ? -1 : T[q + ch] + T[q + ch + 1] + T[q + ch + 2]; }
        for (g = 0; g < 2; g++) {
          for (y = 0; y < h; y++) {
            for (x = 0; x < w; x++) {
              var s = 0, c = 0;
              for (d = -2; d <= 2; d++) { var xx = g ? x : x + d, yy = g ? y + d : y; if (xx < 0 || yy < 0 || xx >= w || yy >= h) { continue; } k = F[yy * w + xx]; if (k >= 0) { s += k; c++; } }
              G[y * w + x] = F[y * w + x] < 0 ? -1 : s / c;
            }
          }
          F.set(G);
        }
        var up = pass & 1, st = pass < 2 ? 1 : Math.max(1, rad >> 1);
        for (y = 0; y < h; y++) {
          for (x = 0; x < w; x++) {
            i = y * w + x;
            var z = i * 3, c0 = G[i], s0 = 0, s1 = 0, s2 = 0, ws = 0;
            if (c0 < 0) { continue; }
            for (d = -rad; d <= rad; d++) {
              var x2 = up ? x : x + d * st, y2 = up ? y + d * st : y;
              if (x2 < 0 || y2 < 0 || x2 >= w || y2 >= h) { continue; }
              var c1 = G[y2 * w + x2];
              if (c1 < 0) { continue; }
              var df = Math.abs(c1 - c0) / (c0 + c1 + 1e-6);
              k = Math.exp(-d * d / (rad * rad * 0.6) - df * df * (pass < 2 ? 160 : 420));
              q = (o + y2 * w + x2) * 7;
              s0 += T[q + ch] * k; s1 += T[q + ch + 1] * k; s2 += T[q + ch + 2] * k; ws += k;
            }
            tmp[z] = s0 / ws; tmp[z + 1] = s1 / ws; tmp[z + 2] = s2 / ws;
          }
        }
        for (i = 0; i < n; i++) { q = (o + i) * 7; if (T[q] >= 0) { T[q + ch] = tmp[i * 3]; T[q + ch + 1] = tmp[i * 3 + 1]; T[q + ch + 2] = tmp[i * 3 + 2]; } }
      }
    }
    function bright(T, S, R) {
      var v = [], w = [], each = function (fn) { R.faces.forEach(function (f, i) { if (f.kind && f.m === SHELL && Math.abs(f.n[2]) < 0.5) { fn(S.ft[i * 3 + 2], f.tw * f.th); } }); };
      each(function (o, n) { for (var q = o * 7, e = (o + n) * 7; q < e; q += 35) { if (T[q] >= 0 && T[q + 1] > 1e-4) { v.push([T[q], T[q + 1], T[q + 2]]); } } });
      if (v.length < 20) { return; }
      v.sort(function (a, b) { return a[1] - b[1]; });
      w = v[Math.floor(v.length * 0.6)];
      each(function (o, n) {
        for (var q = o * 7, e = (o + n) * 7; q < e; q += 7) {
          var d = T[q] < 0 ? 0 : 0.42 - T[q + 1] / w[1];
          if (d > 0) { for (var c = 0; c < 3; c++) { T[q + c] += w[c] * d * 0.85; } }
        }
      });
    }
    function evenCeil(T, o, w, h, chs, tmp) {
      chs.forEach(function (ch) {
        var n = w * h, v = [], i, x, y, d, q, z, up, pass;
        if (n * 4 > tmp.length) { tmp = new Float32Array(n * 4); }
        for (i = 0; i < n; i += 3) { v.push(T[(o + i) * 7 + ch + 1]); }
        v.sort(function (a, b) { return a - b; });
        var low = v[Math.floor(v.length * 0.6)] * 0.5, W0 = new Float32Array(n);
        for (i = 0; i < n; i++) { W0[i] = T[(o + i) * 7 + ch + 1] < low ? 0.002 : 1; }
        for (pass = 0; pass < 6; pass++) {
          up = pass & 1;
          for (y = 0; y < h; y++) {
            for (x = 0; x < w; x++) {
              var s0 = 0, s1 = 0, s2 = 0, ws = 0, wn = 0;
              for (d = -5; d <= 5; d++) {
                var xx = up ? x : x + d, yy = up ? y + d : y;
                if (xx < 0 || yy < 0 || xx >= w || yy >= h) { continue; }
                q = (o + yy * w + xx) * 7 + ch; z = (6 - Math.abs(d)) * W0[yy * w + xx];
                s0 += T[q] * z; s1 += T[q + 1] * z; s2 += T[q + 2] * z; ws += z; wn += 6 - Math.abs(d);
              }
              i = (y * w + x) * 4; tmp[i] = s0 / ws; tmp[i + 1] = s1 / ws; tmp[i + 2] = s2 / ws; tmp[i + 3] = Math.min(1, ws / wn * 2);
            }
          }
          for (i = 0; i < n; i++) { q = (o + i) * 7 + ch; T[q] = tmp[i * 4]; T[q + 1] = tmp[i * 4 + 1]; T[q + 2] = tmp[i * 4 + 2]; W0[i] = Math.max(W0[i], tmp[i * 4 + 3]); }
        }
      });
    }
    function soft(T, o, w, h) {
      var row = new Float32Array(Math.max(w, h)), x, y, i;
      for (y = 0; y < h; y++) {
        for (x = 0; x < w; x++) { i = o + y * w; row[x] = 0.5 * T[(i + x) * 7 + 3] + 0.25 * (T[(i + Math.max(0, x - 1)) * 7 + 3] + T[(i + Math.min(w - 1, x + 1)) * 7 + 3]); }
        for (x = 0; x < w; x++) { T[(o + y * w + x) * 7 + 3] = row[x]; }
      }
      for (x = 0; x < w; x++) {
        for (y = 0; y < h; y++) { row[y] = 0.5 * T[(o + y * w + x) * 7 + 3] + 0.25 * (T[(o + Math.max(0, y - 1) * w + x) * 7 + 3] + T[(o + Math.min(h - 1, y + 1) * w + x) * 7 + 3]); }
        for (y = 0; y < h; y++) { T[(o + y * w + x) * 7 + 3] = row[y]; }
      }
    }
    function fill(T, o, w, h) {
      var todo = [], n;
      for (n = 0; n < w * h; n++) { if (T[(o + n) * 7] < 0) { todo.push(n); } }
      if (!todo.length) { return; }
      if (todo.length === w * h) { todo.forEach(function (m) { for (var c = 0; c < 7; c++) { T[(o + m) * 7 + c] = 0; } }); return; }
      for (var g = 0; todo.length && g < 1200; g++) {
        var set = [];
        todo = todo.filter(function (m) {
          var x = m % w, y = (m - x) / w, s = [0, 0, 0, 0, 0, 0, 0], k = 0;
          [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
            var xx = x + d[0], yy = y + d[1];
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) { return; }
            var q = (o + yy * w + xx) * 7;
            if (T[q] < 0) { return; }
            for (var c = 0; c < 7; c++) { s[c] += T[q + c]; }
            k++;
          });
          if (!k) { return true; }
          set.push([m, s, k]);
          return false;
        });
        set.forEach(function (z) { for (var c = 0; c < 7; c++) { T[(o + z[0]) * 7 + c] = z[1][c] / z[2]; } });
      }
    }
    function srgb(x) { return x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; }
    function calm(T, o, f) { f.calm.forEach(function (on, side) { if (on) { calmEdge(T, o, f, side < 2, side % 2 === 0); } }); }
    function calmEdge(T, o, f, cols, low) {
      var along = !cols ? f.th : f.tw, across = !cols ? f.tw : f.th, len = !cols ? f.h : f.w, wide = !cols ? f.w : f.h;
      var n = Math.min(Math.round(along * 0.3), Math.max(1, Math.round(((!cols && !low) ? 420 : 260) / len * (along - 1)))), k0 = along - 1 - n, px = across / wide, base = [], c, x, i, k;
      var id = function (a, b) { if (low) { a = along - 1 - a; } return (o + (!cols ? a * f.tw + b : b * f.tw + a)) * 7; };
      if (n < 1) { return; }
      for (c = 0; c < 7; c++) {
        var row = new Float64Array(across + 1);
        for (x = 0; x < across; x++) { row[x + 1] = row[x] + T[id(k0, x) + c]; }
        base.push(row);
      }
      for (k = 1; k <= n; k++) {
        var rd = Math.round(900 * px * k / n);
        for (x = 0; x < across; x++) {
          var a = Math.max(0, x - rd), b = Math.min(across, x + rd + 1);
          i = id(k0 + k, x);
          for (c = 0; c < 7; c++) { T[i + c] = (base[c][b] - base[c][a]) / (b - a); }
        }
      }
    }
    function joints(R) {
      var by = {}, out = [], dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
      R.faces.forEach(function (f, i) {
        if (!f.kind || f.kind === BACK || f.m === SHELL || f.fix || f.md || !(f.tw > 2 && f.th > 2) || Math.min(f.w, f.h) < 60) { return; }
        var key = f.n.concat(f.u).map(function (x) { return Math.round(x * 50) + 0; }).concat(f.alb.map(function (x) { return Math.round(x * 400); }), Math.round(dot(f.n, f.o) + 0.137)).join();
        (by[key] || (by[key] = [])).push([i, dot(f.u, f.o), dot(f.v, f.o), f.w, f.h]);
      });
      Object.keys(by).forEach(function (key) {
        var g = by[key];
        if (g.length < 2 || g.length > 300) { return; }
        g.forEach(function (a) {
          g.forEach(function (b) {
            if (a === b) { return; }
            for (var x = 0; x < 2; x++) {
              var y = 1 - x, lap = Math.min(a[1 + y] + a[3 + y], b[1 + y] + b[3 + y]) - Math.max(a[1 + y], b[1 + y]);
              if (Math.abs(a[1 + x] + a[3 + x] - b[1 + x]) < 1.6 && lap > 0.6 * Math.min(a[3 + y], b[3 + y])) { out.push([a[0], b[0], x]); }
            }
          });
        });
      });
      return out;
    }
    function meet(T, S, R, p) {
      var A = R.faces[p[0]], B = R.faces[p[1]], x = p[2], ax = x ? A.v : A.u, al = x ? A.u : A.v, side = [A, B].map(function (f, s) {
        var o = S.ft[p[s] * 3 + 2], n = x ? f.th : f.tw, m = x ? f.tw : f.th;
        return { o: o, n: n, m: m, len: x ? f.h : f.w, wide: x ? f.w : f.h, at: al[0] * f.o[0] + al[1] * f.o[1] + al[2] * f.o[2],
                 id: function (k, j) { if (!s) { k = n - 1 - k; } return (o + (x ? k * f.tw + j : j * f.tw + k)) * 7; } };
      });
      var gap = side.map(function (a, s) {
        var b = side[1 - s], d = new Float32Array(a.m * 7);
        for (var j = 0; j < a.m; j++) {
          var t = Math.max(0, Math.min(1, (a.at + a.wide * j / (a.m - 1) - b.at) / b.wide)) * (b.m - 1), j0 = Math.min(b.m - 2, Math.floor(t)), fr = t - j0;
          for (var c = 0; c < 7; c++) { d[j * 7 + c] = c === 3 ? 0 : (T[b.id(0, j0) + c] * (1 - fr) + T[b.id(0, j0 + 1) + c] * fr - T[a.id(0, j) + c]) / 2; }
        }
        return d;
      });
      side.forEach(function (a, s) {
        var L = Math.min(a.len / 2, 360);
        for (var k = 0; k < a.n; k++) {
          var r = 1 - a.len * k / (a.n - 1) / L;
          if (r <= 0) { break; }
          r = r * r * (3 - 2 * r);
          for (var j = 0; j < a.m; j++) { for (var c = 0, q = a.id(k, j); c < 7; c++) { T[q + c] = Math.max(0, T[q + c] + gap[s][j * 7 + c] * r); } }
        }
      });
    }
    function fronts(R, S, each) {
      R.faces.forEach(function (f, i) {
        if (f.kind !== OUT || f.m === SHELL || f.trim || f.fix || Math.min(f.w, f.h) < 60 || Math.abs(f.n[2]) > 0.5) { return; }
        for (var n = 0; n < f.tw * f.th; n += 3) { each((S.ft[i * 3 + 2] + n) * 7); }
      });
    }
    function whiteOf(R, S, T) {
      var wb = [0, 0, 0];
      fronts(R, S, function (q) { wb[0] += T[q]; wb[1] += T[q + 1]; wb[2] += T[q + 2]; });
      var wm = (wb[0] + wb[1] + wb[2]) / 3;
      return wm > 0 ? wb.map(function (x) { return Math.pow(wm / Math.max(1e-6, x), K.wb); }) : [1, 1, 1];
    }
    function develop(D, C, at, res, kinds, scale, info, opt, solo) {
      var tmp = new Float32Array(720 * 720 * 3), rad = opt.rad === undefined ? 4 : opt.rad;
      C.rooms.forEach(function (R, k) {
        var T = res[k].T, S = res[k].S;
        if (solo) { var un = res[k].un = new Uint8Array(T.length / 7); for (var u7 = 0; u7 < un.length; u7++) { un[u7] = T[u7 * 7] < 0 ? 1 : 0; } }
        R.faces.forEach(function (f, i) {
          if (!f.kind || f.kind === BACK || !f.tw) { return; }
          var o = S.ft[i * 3 + 2];
          fill(T, o, f.tw, f.th);
          if (!f.fix && f.tw > 4 && f.th > 4) { soft(T, o, f.tw, f.th); }
          if (!f.fix && f.tw > 2 && f.th > 2) { smooth(T, o, f.tw, f.th, 0, tmp, f.m === SHELL ? rad + 1 : rad); if (S.lamp.length) { smooth(T, o, f.tw, f.th, 4, tmp, rad); } }
          if (!solo && f.m === SHELL && f.n[2] < -0.5) { evenCeil(T, o, f.tw, f.th, S.lamp.length ? [0, 4] : [0], tmp); }
          if (f.m === SHELL && f.calm) { calm(T, o, f); }
          if (f.m === SHELL && Math.abs(f.n[2]) < 0.5) { for (var z = 0, dark = 0, sum = 0, N = f.tw * f.th; z < N; z++) { sum += T[(o + z) * 7 + 1]; } for (z = 0; z < N; z++) { if (T[(o + z) * 7 + 1] < 0.03 * sum / N) { dark++; } } info.black = (info.black || 0) + dark; }
        });
        R.white = whiteOf(R, S, T);
        if (S.lamp.length && (R.r.lamps || []).length) {
          var lw = R.white.map(function (x) { return 1 / x; });
          for (var q = 0; q < T.length; q += 7) { var y = T[q + 4] * 0.2126 + T[q + 5] * 0.7152 + T[q + 6] * 0.0722; for (var c = 0; c < 3; c++) { T[q + c] += y * K.lamp[c] * lw[c]; T[q + 4 + c] = 0; } }
          S.lamp = []; info.lamps = (info.lamps || 0) + 1;
        }
        if (R.r.own) { bright(T, S, R); }
        R.joints = joints(R);
        R.joints.forEach(function (p) { meet(T, S, R, p); });
        info.joints = (info.joints || 0) + R.joints.length;
      });
      var expo = C.rooms.map(function (R, k) {
        var T = res[k].T, S = res[k].S, v = [], lamp = [], wb = R.white;
        fronts(R, S, function (q) { v.push(T[q] * 0.21 + T[q + 1] * 0.72 + T[q + 2] * 0.07); lamp.push(T[q + 4] * 0.21 + T[q + 5] * 0.72 + T[q + 6] * 0.07); });
        var sh = [];
        R.sfaces.forEach(function (q) { var f = R.faces[q.f]; if (!f.kind || q.side === 5) { return; } for (var n = 0; n < f.tw * f.th; n += 7) { var z = (S.ft[q.f * 3 + 2] + n) * 7; sh.push(T[z] * 0.21 + T[z + 1] * 0.72 + T[z + 2] * 0.07); } });
        sh.sort(function (a, b) { return a - b; });
        if (!v.length) { v = sh.slice(); lamp = [1]; }
        v.sort(function (a, b) { return a - b; }); lamp.sort(function (a, b) { return a - b; });
        var ex = K.target / Math.max(1e-4, v[Math.floor(v.length * 0.62)] / Math.PI), cap = K.bear / Math.max(1e-4, sh[Math.floor(sh.length * 0.75)] / Math.PI);
        cap = Math.min(cap, 1.0 / Math.max(1e-4, v[Math.floor(v.length * 0.86)] / Math.PI));
        (info.shell || (info.shell = [])).push(Math.round(ex * sh[Math.floor(sh.length * 0.75)] / Math.PI * 100) / 100);
        return [Math.min(ex, cap), 0.55 / Math.max(1e-4, lamp[Math.floor(lamp.length * 0.62)] / Math.PI), wb];
      });
      info.expo = expo.map(function (e) { return Math.round(e[0] * 100) / 100; });
      C.rooms.forEach(function (R, k) { R.expo = expo[k][0]; if (solo) { under(R, res[k], solo.res[k]); } });
      var big = function (f) { return !f.fix && Math.min(f.w, f.h) >= 60; };
      var least = function (f) { return f.m === SHELL ? 0 : Math.min(1, Math.max(0, -f.n[1]) + 0.25 * Math.abs(f.n[0])) * (Math.abs(f.n[2]) > 0.7 ? 0 : 1); };
      var paint = function (ch, sunny) {
        var cv = document.createElement("canvas"), tint = [];
        cv.width = at.w; cv.height = at.h;
        var g = cv.getContext("2d"), im = g.createImageData(at.w, at.h), d = im.data, MAX = K.max;
        for (var a = 3; a < d.length; a += 4) { d[a] = 255; }
        C.rooms.forEach(function (R, k) {
          var T = res[k].T, S = res[k].S, x = expo[k][sunny ? 0 : 1] / Math.PI * (sunny ? (window.KK_DAY || 1) : (window.KK_EVE || 0.55)), wb = sunny ? expo[k][2] : [1, 1, 1], first = {};
          R.faces.forEach(function (f, i) {
            if (!f.kind || f.kind === BACK) { return; }
            first[i] = tint.length;
            var cs = [], n = big(f) ? 4 : 1, c, y, z, q, s, lw = sunny ? least(f) : 0, LM = K.least;
            for (c = 0; c < n; c++) { cs.push([0, 0, 0]); }
            for (y = -1; y <= f.th; y++) {
              for (z = -1; z <= f.tw; z++) {
                q = (S.ft[i * 3 + 2] + Math.min(f.th - 1, Math.max(0, y)) * f.tw + Math.min(f.tw - 1, Math.max(0, z))) * 7; s = sunny ? T[q + 3] : 0;
                var px = f.turn ? f.ax + y : f.ax + z, py = f.turn ? f.ay + z : f.ay + y, o = (py * at.w + px) * 4;
                var cr = (T[q + ch] + s * K.sun[0]) * wb[0], cg = (T[q + ch + 1] + s * K.sun[1]) * wb[1], cb = (T[q + ch + 2] + s * K.sun[2]) * wb[2];
                if (lw > 0) {
                  var ly = (0.2126 * cr + 0.7152 * cg + 0.0722 * cb) * x;
                  if (ly < 2 * LM) { var up = lw * (LM + ly * ly / (4 * LM) - ly) / x; cr += up; cg += up; cb += up; }
                }
                d[o] = d[o + 1] = d[o + 2] = Math.round(255 * srgb(Math.min(1, (0.2126 * cr + 0.7152 * cg + 0.0722 * cb) * x / MAX)));
                c = cs[n > 1 ? (z * 2 >= f.tw ? 1 : 0) + (y * 2 >= f.th ? 2 : 0) : 0];
                c[0] += cr; c[1] += cg; c[2] += cb;
              }
            }
            cs.forEach(function (m) {
              var l = 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2];
              tint.push(l > 0 ? Math.max(0, Math.min(255, Math.round(m[0] / l * 127.5))) : 128, l > 0 ? Math.max(0, Math.min(255, Math.round(m[2] / l * 127.5))) : 128);
            });
          });
          R.joints.forEach(function (p) {
            (p[2] ? [[2, 0], [3, 1]] : [[1, 0], [3, 2]]).forEach(function (e) {
              for (var c = 0; c < 2; c++) { var a = first[p[0]] + e[0] * 2 + c, b = first[p[1]] + e[1] * 2 + c; tint[a] = tint[b] = Math.round((tint[a] + tint[b]) / 2); }
            });
          });
        });
        for (var b2 = 0; b2 < 16; b2++) { var bo = ((at.back.ay - 1 + (b2 >> 2)) * at.w + at.back.ax - 1 + (b2 & 3)) * 4; d[bo] = d[bo + 1] = d[bo + 2] = Math.round(255 * srgb(0.5 / MAX)); }
        g.putImageData(im, 0, 0);
        cv.tint = bytes64(tint);
        return cv;
      };
      var day = paint(0, true), q = opt.q || 0.93, img = day.toDataURL("image/webp", q);
      if (img.indexOf("image/webp") < 0) { img = day.toDataURL("image/jpeg", q); }
      var ev = null, pay = { v: 2, w: at.w, h: at.h, s: scale, n: kinds.length, max: K.max, day: img, tint: day.tint, k: pack(kinds) };
      if (res.some(function (r) { return r.S.lamp.length; })) { ev = paint(4, false); pay.eve = ev.toDataURL("image/webp", q); pay.etint = ev.tint; }
      info.bytes = img.length + pay.tint.length + pay.k.length + (pay.eve ? pay.eve.length + pay.etint.length : 0); info.parts = [img.length, pay.tint.length, pay.k.length];
      while (opt.cap > 0 && info.bytes > opt.cap && q > 0.56 && img.indexOf("image/webp") > 0) {
        q -= 0.12; pay.day = img = day.toDataURL("image/webp", q); if (ev) { pay.eve = ev.toDataURL("image/webp", q); }
        info.bytes = img.length + pay.tint.length + pay.k.length + (pay.eve ? pay.eve.length + pay.etint.length : 0); info.q = Math.round(q * 100) / 100;
      }
      return pay;
    }
    function pack(a) {
      var b = new Uint8Array(Math.ceil(a.length / 4));
      for (var i = 0; i < a.length; i++) { b[i >> 2] |= (a[i] & 3) << ((i & 3) * 2); }
      return bytes64(b);
    }
    function bytes64(a) {
      var b = a instanceof Uint8Array ? a : Uint8Array.from(a), s = "";
      for (var i = 0; i < b.length; i += 8192) { s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); }
      return btoa(s);
    }
    function tints(all, s) {
      var b = atob(s), p = 0;
      all.forEach(function (f) {
        f.c = null;
        if (!f.kind || f.kind === BACK) { return; }
        var n = !f.fix && Math.min(f.w, f.h) >= 60 ? 4 : 1;
        f.c = [];
        for (var i = 0; i < n; i++) { f.c.push(b.charCodeAt(p) || 0, b.charCodeAt(p + 1) || 0); p += 2; }
      });
      return p === b.length;
    }
    function tintAt(f, a, b, out) {
      var c = f.c;
      if (!c) { out[0] = out[1] = 128; return; }
      if (c.length < 8) { out[0] = c[0]; out[1] = c[1]; return; }
      for (var k = 0; k < 2; k++) { out[k] = (c[k] * (1 - a) + c[2 + k] * a) * (1 - b) + (c[4 + k] * (1 - a) + c[6 + k] * a) * b; }
    }
    function unpackKinds(s, n) {
      var b = atob(s), out = [];
      for (var i = 0; i < n; i++) { out.push((b.charCodeAt(i >> 2) >> ((i & 3) * 2)) & 3); }
      return out;
    }
    function floorAlbedo(D) { return lin(D.atelier && D.atelier.floor === "tiles" ? K.tile : K.oak).toArray(); }
    function local(r) { return new THREE.Matrix4().set(r.U[0], r.F[0], 0, 0, r.U[1], r.F[1], 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); }
    function un64(s, T) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) { a[i] = b.charCodeAt(i); } return new T(a.buffer); }
    function cookers(D, P) {
      var out = [];
      P.rooms.forEach(function (r, k) {
        var cs = r.insts.map(function (i) { return P.cab[i]; });
        cs.forEach(function (c) {
          var kd = D.insts[c.i].k;
          if (!Array.isArray(kd) || kd.indexOf("hood") < 0 || Math.abs(Math.abs(c.fl[0]) + Math.abs(c.fl[1]) - 1) > 0.02) { return; }
          var s = Math.abs(c.fl[1]) > 0.5 ? 0 : 1, t = 1 - s, sg = c.fl[t] > 0 ? 1 : -1, mid = (c.lo[s] + c.hi[s]) / 2, a = -1e9, b = 1e9, front = null, top = 900, full = false;
          if (out.some(function (q) { return q.k === k && q.s === s && Math.abs(q.mid - mid) < 300; })) { return; }
          cs.forEach(function (x) {
            if (x.lo[2] > 220 || x.hi[2] < 600 || x.hi[t] < c.lo[t] - 50 || x.lo[t] > c.hi[t] + 50 || Math.abs(x.fl[t] - c.fl[t]) > 0.1) { return; }
            if (x.lo[s] < mid - 60 && x.hi[s] > mid + 60) { full = true; return; }
            var near = false;
            if (x.hi[s] <= mid + 60 && x.hi[s] > a) { a = x.hi[s]; near = true; }
            if (x.lo[s] >= mid - 60 && x.lo[s] < b) { b = x.lo[s]; near = true; }
            if (near && x.hi[2] < 1000 && x.n > 2) { front = sg > 0 ? x.hi[t] : x.lo[t]; top = x.hi[2] + 38; }
          });
          if (full || front === null) { return; }
          if (a < -1e8) { a = c.lo[s]; } if (b > 1e8) { b = c.hi[s]; }
          if (b - a < 480 || b - a > 1700) { return; }
          var sw = b - a > 1000 ? Math.min(900, Math.max(600, c.hi[s] - c.lo[s])) : Math.min(b - a - 8, 900), sm = b - a > 1000 ? Math.min(b - sw / 2 - 4, Math.max(a + sw / 2 + 4, mid)) : (a + b) / 2;
          out.push({ k: k, s: s, sg: sg, mid: sm, w: sw, front: front, back: sg > 0 ? c.lo[t] : c.hi[t], top: Math.max(840, Math.min(940, top)), zt: c.lo[2],
                     at: s === 0 ? [r.U[0] * (a + b) / 2 + r.F[0] * c.lo[1], r.U[1] * (a + b) / 2 + r.F[1] * c.lo[1]] : [r.U[0] * c.lo[0] + r.F[0] * (a + b) / 2, r.U[1] * c.lo[0] + r.F[1] * (a + b) / 2], gap: b - a });
        });
      });
      return out;
    }
    function pieces(list, mat, fix) {
      var pos = [], nor = [], uv = [], its = [];
      list.forEach(function (g0) {
        var g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
        its.push(["g", pos.length / 3, p.count]);
        for (var i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); if (u) { uv.push(u.getX(i), u.getY(i)); } }
        if (g !== g0) { g.dispose(); } g0.dispose();
      });
      var bg = new THREE.BufferGeometry();
      bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      if (uv.length * 3 === pos.length * 2) { bg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); }
      bg.userData = { it: its };
      var m = new THREE.Mesh(bg, mat);
      m.userData.fix = fix || 4;
      return m;
    }
    function bx(x0, y0, z0, x1, y1, z1) { var g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; }
    function rod(r, l, axis, x, y, z, seg) { var g = new THREE.CylinderGeometry(r, r, l, seg || 14); if (axis === "x") { g.rotateZ(Math.PI / 2); } else if (axis === "z") { g.rotateX(Math.PI / 2); } g.translate(x, y, z); return g; }
    function paint(hex, rough, metal) { var m = new THREE.MeshStandardMaterial({ color: lin(hex), roughness: rough, metalness: metal || 0 }); m.userData = {}; return m; }
    function stove(w, d, h) {
      var st = [], dk = [], ir = [], ch = [], a = -w / 2, b = w / 2, f = d;
      st.push(bx(a, 0, 60, b, f - 22, h - 14), bx(a, f - 22, h - 130, b, f, h - 14), bx(a, f - 22, 70, b, f - 4, 190));
      dk.push(bx(a + 20, 40, 0, b - 20, f - 60, 60), bx(a + 3, f - 22, 196, b - 3, f - 2, h - 136), bx(a, 0, h - 14, b, f, h));
      st.push(bx(a + 3, f - 3, 196, b - 3, f - 1, 236), bx(a + 3, f - 3, h - 216, b - 3, f - 1, h - 136));
      ch.push(rod(9, w - 90, "x", 0, f + 38, h - 176), bx(a + 60, f - 2, h - 183, a + 74, f + 36, h - 169), bx(b - 74, f - 2, h - 183, b - 60, f + 36, h - 169));
      for (var q = 0; q < 5; q++) { ch.push(rod(17, 26, "y", a + w * (q + 0.5) / 5, f + 12, h - 72, 20)); }
      [[-0.24, 0.29, 44], [0.24, 0.29, 34], [-0.24, 0.71, 34], [0.24, 0.71, 54]].forEach(function (z) { ir.push(rod(z[2], 16, "z", w * z[0], d * z[1], h + 8, 20)); });
      [-1, 1].forEach(function (s) {
        var c = s * w * 0.24, e = w * 0.215;
        [0.06, 0.5, 0.94].forEach(function (y) { ir.push(bx(c - e, d * y - 5, h + 20, c + e, d * y + 5, h + 30)); });
        [-1, 0, 1].forEach(function (x) { ir.push(bx(c + x * e - 5, d * 0.06, h + 20, c + x * e + 5, d * 0.94, h + 30)); });
        [-1, 1].forEach(function (x) { [0.06, 0.94].forEach(function (y) { ir.push(bx(c + x * e - 6, d * y - 6, h, c + x * e + 6, d * y + 6, h + 22)); }); });
      });
      return [pieces(st, paint("#c6c9cc", 0.3, 0.85), 6), pieces(dk, paint("#0d0e10", 0.09, 0.1), 8), pieces(ir, paint("#232324", 0.6, 0.3), 2), pieces(ch, paint("#e2e4e7", 0.16, 1), 2)];
    }
    var SLIM = 0.56, LEAVES = [[-83, 1.31], [73, 1.07], [174, 0.84], [-29, 0.76], [20, 1.0], [120, 0.69], [-136, 0.6], [-177, 0.5], [-89, 0.67]];
    function plantTurn(size, room) {
      var best = 0, least = 1e9;
      for (var q = 0; q < 24; q++) {
        var a = q * Math.PI / 12, over = 0;
        LEAVES.forEach(function (l) {
          var b = a + l[0] * Math.PI / 180, u = Math.cos(b) * l[1] * size * SLIM, v = Math.sin(b) * l[1] * size * SLIM;
          over += Math.max(0, -u - room[0]) + Math.max(0, u - room[1]) + 0.6 * Math.max(0, -v - room[2]);
        });
        over = Math.round(over);
        if (over < least) { least = over; best = a; }
      }
      return best;
    }
    function plant(src, map, size, potR, potH, potHex) {
      var P0 = un64(src.p, Int16Array), T0 = un64(src.u, Uint16Array), N0 = un64(src.n, Int8Array), I0 = un64(src.i, Uint16Array), n = P0.length / 3, k = size / 20000;
      var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), occ = [], i, c;
      for (i = 0; i < n; i++) {
        pos[i * 3] = P0[i * 3] * k * SLIM; pos[i * 3 + 1] = P0[i * 3 + 1] * k * SLIM; pos[i * 3 + 2] = P0[i * 3 + 2] * k + potH - 30;
        var nx = N0[i * 3] / 127 / SLIM, ny = N0[i * 3 + 1] / 127 / SLIM, nz = N0[i * 3 + 2] / 127, nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nor[i * 3] = nx / nl; nor[i * 3 + 1] = ny / nl; nor[i * 3 + 2] = nz / nl;
        uv[i * 2] = T0[i * 2] / 65535; uv[i * 2 + 1] = T0[i * 2 + 1] / 65535;
        var far = Math.min(1, Math.sqrt(pos[i * 3] * pos[i * 3] + pos[i * 3 + 1] * pos[i * 3 + 1]) / (size * 0.34 * SLIM)), up = P0[i * 3 + 2] / 20000, s = Math.min(1, 0.34 + 0.5 * far + 0.42 * up) * 1.5;
        col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = s;
      }
      for (i = 0; i < I0.length; i += 36) {
        var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
        for (var j = i; j < Math.min(i + 36, I0.length); j++) { for (c = 0; c < 3; c++) { var x = pos[I0[j] * 3 + c]; lo[c] = Math.min(lo[c], x); hi[c] = Math.max(hi[c], x); } }
        for (c = 0; c < 3; c++) { var m0 = (lo[c] + hi[c]) / 2, h0 = Math.min(size * 0.05, (hi[c] - lo[c]) * 0.36) + 0.5; lo[c] = m0 - h0; hi[c] = m0 + h0; }
        occ.push([lo, hi]);
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      g.setIndex(new THREE.BufferAttribute(I0, 1));
      g = g.toNonIndexed();
      g.userData = { it: src.parts.map(function (p) { return ["g", p[2], p[3]]; }) };
      var leaf = new THREE.MeshStandardMaterial({ map: map, vertexColors: true, roughness: 0.58, metalness: 0, side: THREE.DoubleSide });
      leaf.userData = {};
      var L = new THREE.Mesh(g, leaf);
      L.userData.fix = 6; L.userData.occ = occ;
      var ring = [[0, 0], [potR * 0.78, 0], [potR * 0.84, 12], [potR, potH - 14], [potR, potH], [potR - 14, potH], [potR - 18, potH - 40]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), lg = new THREE.LatheGeometry(ring, 40);
      lg.rotateX(Math.PI / 2);
      var soil = new THREE.CylinderGeometry(potR - 16, potR - 16, 6, 28); soil.rotateX(Math.PI / 2); soil.translate(0, 0, potH - 38);
      return [L, pieces([lg], paint(potHex, 0.55), 8), pieces([soil], paint("#3a2e24", 0.95), 4)];
    }
    function rugTex(wide, deep, tone) {
      return tileTexWH(768, Math.round(768 * deep / wide), function (g, w, h, rnd) {
        g.fillStyle = tone[0]; g.fillRect(0, 0, w, h);
        var i, x, y;
        for (y = 0; y < h;) { var b = 5 + rnd() * 26; g.fillStyle = "rgba(" + (rnd() < 0.5 ? tone[1] : tone[2]) + "," + (0.05 + rnd() * 0.16) + ")"; g.fillRect(0, y, w, b); y += b; }
        g.strokeStyle = "rgba(" + tone[1] + ",0.42)"; g.lineWidth = 3; g.strokeRect(20, 20, w - 40, h - 40); g.lineWidth = 1.2; g.strokeRect(29, 29, w - 58, h - 58);
        for (i = 0; i < w * h / 7; i++) { x = rnd() * w; y = rnd() * h; g.fillStyle = "rgba(" + (rnd() < 0.5 ? "60,50,40," : "255,250,240,") + (0.05 + rnd() * 0.13) + ")"; g.fillRect(x, y, 2.4, 1); }
        for (x = 0; x < w; x += 3) { g.fillStyle = "rgba(70,60,48,0.05)"; g.fillRect(x, 0, 1, h); }
      });
    }
    var FIN = { matt: 0.44, wood: 0.5, linen: 0.6 };
    function tileTexWH(w, h, fn) {
      var c = document.createElement("canvas"), sd = 1931; c.width = w; c.height = h;
      fn(c.getContext("2d"), w, h, function () { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; });
      var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
      return t;
    }
    function printTex(kind) {
      return tileTexWH(360, 480, function (g, w, h, rnd) {
        g.fillStyle = "#efe9de"; g.fillRect(0, 0, w, h);
        var sets = [["#b8694a", "#d9b48f", "#5d6552", "#2f3134"], ["#7d8b7a", "#c9b79c", "#a9583e", "#3b3a38"]], c = sets[kind % 2];
        g.save(); g.beginPath(); g.rect(34, 40, w - 68, h - 80); g.clip();
        g.fillStyle = "#f6f1e7"; g.fillRect(0, 0, w, h);
        g.fillStyle = c[0]; g.beginPath(); g.arc(w * 0.62, h * 0.34, w * 0.2, 0, 7); g.fill();
        g.fillStyle = c[1]; g.beginPath(); g.moveTo(0, h * 0.62); g.bezierCurveTo(w * 0.3, h * 0.46, w * 0.55, h * 0.74, w, h * 0.54); g.lineTo(w, h); g.lineTo(0, h); g.fill();
        g.fillStyle = c[2]; g.beginPath(); g.moveTo(0, h * 0.78); g.bezierCurveTo(w * 0.34, h * 0.66, w * 0.6, h * 0.9, w, h * 0.72); g.lineTo(w, h); g.lineTo(0, h); g.fill();
        g.strokeStyle = c[3]; g.lineWidth = 2; for (var i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * 0.2, h * (0.9 - i * 0.012)); g.bezierCurveTo(w * (0.22 + i * 0.03), h * 0.6, w * (0.28 + i * 0.05), h * 0.44, w * (0.24 + i * 0.07), h * (0.26 + i * 0.03)); g.stroke(); }
        g.restore();
        for (i = 0; i < 9000; i++) { g.fillStyle = "rgba(70,60,50," + rnd() * 0.05 + ")"; g.fillRect(rnd() * w, rnd() * h, 1.4, 1.4); }
      });
    }
    function dress(o) {
      var D = o.D, P = o.P, out = [], tops = D._tops || {};
      P.rooms.forEach(function (r, k) {
        var M = local(r), cs = r.insts.map(function (i) { return P.cab[i]; }), all = cs.map(function (c) { return { lo: c.lo, hi: c.hi }; });
        (D._xb || []).forEach(function (b) {
          var a = [b[0] * r.U[0] + b[1] * r.U[1], b[0] * r.F[0] + b[1] * r.F[1]], e = [b[3] * r.U[0] + b[4] * r.U[1], b[3] * r.F[0] + b[4] * r.F[1]];
          all.push({ lo: [Math.min(a[0], e[0]), Math.min(a[1], e[1]), b[2]], hi: [Math.max(a[0], e[0]), Math.max(a[1], e[1]), b[5]] });
        });
        r.stubs.forEach(function (b) { all.push({ lo: [b[0], b[1], b[2]], hi: [b[3], b[4], b[5]] }); });
        var stand = function (ms, x, y, z, turn) {
          ms.forEach(function (m) {
            var A = new THREE.Matrix4().makeTranslation(x, y, z || 0);
            if (turn) { A.multiply(new THREE.Matrix4().makeRotationZ(turn)); }
            A.premultiply(M); m.matrixAutoUpdate = false; m.matrix.copy(A); m.updateMatrixWorld(true);
            o.S.add(m); out.push([m, k]);
          });
        };
        var clear = function (x0, y0, x1, y1, z0, z1) { return x0 > r.u0 && x1 < r.u1 && y0 > r.v0 - 1 && y1 < r.v1 && !all.some(function (b) { return b.lo[0] < x1 && b.hi[0] > x0 && b.lo[1] < y1 && b.hi[1] > y0 && b.lo[2] < z1 && b.hi[2] > z0; }); };
        (D._cook || []).forEach(function (c) {
          if (c.k !== k) { return; }
          var d = Math.min(620, Math.abs(c.front - c.back) - 10), w = Math.min(c.w, 600), at = c.front - c.sg * d;
          stand(stove(w, d, c.top), c.s === 0 ? c.mid : at, c.s === 0 ? at : c.mid, 0, c.s === 0 ? (c.sg > 0 ? 0 : Math.PI) : (c.sg > 0 ? -Math.PI / 2 : Math.PI / 2));
        });
        var segs = [], at = r.u0, occ = all.filter(function (b) { return b.lo[1] < r.v0 + 850; }).concat(r.win.concat(r.doors || []).filter(function (w) { return w.side === 2; }).map(function (w) { return { lo: [w.a0 - 60], hi: [w.a1 + 60] }; })).sort(function (a, b) { return a.lo[0] - b.lo[0]; });
        occ.forEach(function (b) { if (b.lo[0] - at > 380) { segs.push([at, b.lo[0], at === r.u0, false]); } at = Math.max(at, b.hi[0]); });
        if (r.u1 - at > 380) { segs.push([at, r.u1, at === r.u0, true]); }
        segs.sort(function (a, b) { return (b[1] - b[0] + (b[2] || b[3] ? 0 : 900)) - (a[1] - a[0] + (a[2] || a[3] ? 0 : 900)); });
        var planted = 0, hung = 0, src = D.scan && D.scan.plant, leaf = src && o.tex("leaf");
        segs.forEach(function (s) {
          var w = s[1] - s[0];
          if (src && leaf && !planted && (D.atelier || {}).dress !== 0 && w >= (s[2] || s[3] ? 900 : 1500)) {
            var k1 = Math.max(0.8, Math.min(1, (w - 60) / 1200)), size = 980 * k1, off = Math.min(470, w / 2);
            var x = s[2] && !s[3] ? s[0] + off : (s[3] && !s[2] ? s[1] - off : (s[0] + s[1]) / 2);
            if (clear(x - 260, r.v0 + 20, x + 260, r.v0 + 820, 0, 1500)) {
              o.use("plant");
              stand(plant(src, leaf, size, 165, 340, "#d9d4ca"), x, r.v0 + 430, 0, plantTurn(size, [x - s[0] - (s[2] ? 20 : 120), s[1] - x - (s[3] ? 20 : 120), 410]));
              planted++;
              return;
            }
          }
          if (hung < 1 && w >= 760 && clear(s[0] + 60, r.v0, s[1] - 60, r.v0 + 60, 1000, 2100)) {
            var pw = Math.min(640, w * 0.6), ph = pw * 4 / 3, cx = s[2] && !s[3] ? s[1] - Math.min(w / 2, 700) : (s[3] && !s[2] ? s[0] + Math.min(w / 2, 700) : (s[0] + s[1]) / 2), z = 1560;
            var pm = new THREE.MeshStandardMaterial({ map: printTex(k), roughness: 0.75, metalness: 0 }); pm.userData = {};
            stand([pieces([bx(-pw / 2, 0, -ph / 2, pw / 2, 26, -ph / 2 + 18), bx(-pw / 2, 0, ph / 2 - 18, pw / 2, 26, ph / 2), bx(-pw / 2, 0, -ph / 2 + 18, -pw / 2 + 18, 26, ph / 2 - 18), bx(pw / 2 - 18, 0, -ph / 2 + 18, pw / 2, 26, ph / 2 - 18)], paint("#2b2a29", 0.5), 6), face(pw - 34, ph - 34, 14, pm)], cx, r.v0 + 2, z, 0);
            hung++;
          }
        });
        var run = cs.filter(function (c) { return c.lo[2] < 220 && c.fl[1] > 0.95 && c.lo[1] < r.v0 + 300; }), kit = run.filter(function (c) { return tops[c.i] !== undefined; });
        if (kit.length) { run = kit; }
        if (run.length && (kit.length || run.some(function (c) { return c.fronts || c.hi[2] - c.lo[2] > 300; }))) {
          var a0 = Math.min.apply(null, run.map(function (c) { return c.lo[0]; })), a1 = Math.max.apply(null, run.map(function (c) { return c.hi[0]; })), fr = Math.max.apply(null, run.map(function (c) { return c.hi[1]; }));
          var dp = kit.length ? 720 : 1500, y0 = fr + (kit.length ? 260 : 520), len = Math.min(kit.length ? 2300 : 2400, (a1 - a0) * (kit.length ? 0.62 : 0.9)), mid = (a0 + a1) / 2;
          for (var tr = 0; tr < 7 && len > 1100; tr++) {
            var sh = [0, -250, 250, -500, 500, -800, 800][tr];
            if (clear(mid + sh - len / 2 - 60, y0, mid + sh + len / 2 + 60, y0 + dp + 60, 0, 900)) {
              var rg = new THREE.BoxGeometry(len, dp, 9), rm = new THREE.MeshStandardMaterial({ map: rugTex(len, dp, kit.length ? ["#cbbfab", "120,102,82", "240,231,214"] : ["#c9c0b1", "132,118,100", "236,228,214"]), roughness: 0.96, metalness: 0 });
              rm.userData = {}; rg.userData = { it: [["b", 0, 24]] };
              var rmesh = new THREE.Mesh(rg, rm); rmesh.userData.whole = true;
              stand([rmesh], mid + sh, y0 + dp / 2, 5.5, 0);
              break;
            }
          }
        }
      });
      return out;
    }
    function face(w, h, y, mat) {
      var g = new THREE.BoxGeometry(w, 4, h); g.translate(0, y, 0);
      var u = g.attributes.uv, p = g.attributes.position; for (var i = 0; i < u.count; i++) { u.setXY(i, 0.5 - p.getX(i) / w, 0.5 + p.getZ(i) / h); }
      g.userData = { it: [["b", 0, 24]] };
      var m = new THREE.Mesh(g, mat); m.userData.whole = true;
      return m;
    }
    var CHUNK = null;
    function lit(sh, U, glass, fix) {
      Object.keys(U).forEach(function (k) { sh.uniforms[k] = U[k]; });
      sh.vertexShader = "varying vec3 vKW;\nattribute vec2 kc;\nvarying vec2 vKc;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  vKW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vKc = kc * 2.0;");
      if (fix) { sh.uniforms.tFix = fix.t; sh.uniforms.uFix = fix.k; sh.vertexShader = "attribute vec2 kf;\nvarying vec2 vKf;\n" + sh.vertexShader.replace("vKc = kc * 2.0;", "vKc = kc * 2.0; vKf = kf;"); }
      if (!CHUNK) {
        CHUNK = THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
          /(vec3 getLightProbeIndirectRadiance[\s\S]*?reflectVec = inverseTransformDirection\( reflectVec, viewMatrix \);)/, "$1\n\t\treflectVec = kRoom( reflectVec );");
      }
      var f = sh.fragmentShader;
      f = f.replace("#include <envmap_physical_pars_fragment>", CHUNK);
      f = f.replace("#include <lights_fragment_maps>", [
        "float kLum = 1.0;",
        "#if defined( RE_IndirectDiffuse ) && defined( USE_LIGHTMAP )",
        "  float kIn = step( 1.5, vUv2.x ); vec2 kUv = vec2( vUv2.x - 2.0 * kIn, vUv2.y );",
        "  vec3 kL = lightMapTexelToLinear( texture2D( lightMap, kUv ) ).rgb * lightMapIntensity * mix( 1.0, min( uOpen, 1.0 ) * 0.97 + 0.03, kIn );",
        "  if ( uEve > 0.001 ) { kL = kL * ( 1.0 - uEve ) + lightMapTexelToLinear( texture2D( tEve, kUv ) ).rgb * lightMapIntensity * vec3( 1.12, 0.88, 0.6 ) * uEve; }",
        "  if ( uOpen > 1.5 ) { kL = max( kL, vec3( ( uOpen > 2.5 ? mix( 0.42, 0.2, kIn ) : 0.2 ) + 0.05 * geometry.normal.y ) ); }",
        fix ? "  kL *= 1.0 - step( 3.5, vUv2.x ); if ( vKf.x > 0.5 ) { vec2 kX = texture2D( tFix, vKf - vec2( 1.0, 0.0 ) ).rg; kL += vec3( mix( kX.x, kX.y, uFix ) ); }" : "",
        "  kL *= vec3( vKc.x, ( 1.0 - 0.2126 * vKc.x - 0.0722 * vKc.y ) / 0.7152, vKc.y );",
        "  irradiance += PI * kL;",
        "  kLum = dot( kL, vec3( 0.2126, 0.7152, 0.0722 ) );",
        "#endif",
        "#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )",
        "  float kOcc = clamp( kLum * 2.4, 0.0, 1.0 );",
        "  radiance += getLightProbeIndirectRadiance( geometry.viewDir, geometry.normal, material.specularRoughness, maxMipLevel ) * mix( kOcc, 1.0, 0.12 );",
        "#endif"
      ].join("\n"));
      if (glass) {
        f = f.replace(/gl_FragColor = vec4\( .*diffuseColor\.a \);/,
          "gl_FragColor = vec4( ( reflectedLight.indirectSpecular * 1.0 + diffuseColor.rgb * uTint.x ) * opacity, uTint.y * opacity );");
      }
      f = f.replace("#include <dithering_fragment>", "  if ( !( gl_FragColor.r > -1.0 && gl_FragColor.r < 1e4 && gl_FragColor.g > -1.0 && gl_FragColor.g < 1e4 && gl_FragColor.b > -1.0 && gl_FragColor.b < 1e4 ) ) { gl_FragColor = vec4( diffuseColor.rgb * 0.5, diffuseColor.a ); }\n#include <dithering_fragment>\n  gl_FragColor.rgb = max( gl_FragColor.rgb, vec3( 0.0 ) );");
      sh.fragmentShader = (fix ? "varying vec2 vKf;\nuniform sampler2D tFix;\nuniform float uFix;\n" : "") + "varying vec3 vKW;\nvarying vec2 vKc;\nuniform vec2 uU;\nuniform vec2 uF;\nuniform vec3 uB0;\nuniform vec3 uB1;\nuniform vec3 uPc;\nuniform float uEve;\nuniform sampler2D tEve;\nuniform vec2 uTint;\nuniform float uOpen;\n" +
        "vec3 kRoom( vec3 r ) {\n  vec3 q = vec3( dot( vKW.xy, uU ), dot( vKW.xy, uF ), vKW.z ), d = vec3( dot( r.xy, uU ), dot( r.xy, uF ), r.z );\n" +
        "  d += vec3( equal( d, vec3( 0.0 ) ) ) * 1e-5;\n  vec3 m = max( ( uB1 - q ) / d, ( uB0 - q ) / d );\n  return normalize( vKW + r * max( min( min( m.x, m.y ), m.z ), 0.0 ) - uPc );\n}\n" + f;
    }
    function tileTex(n, fn, col) {
      var c = document.createElement("canvas"), sd = 97;
      c.width = c.height = n;
      fn(c.getContext("2d"), n, function () { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; });
      var t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (col !== false) { t.encoding = THREE.sRGBEncoding; }
      t.anisotropy = 8;
      return t;
    }
    function clouds(g, n, rnd, x, y, w, h, k, dark, light) {
      for (var i = 0; i < k; i++) {
        var cx = x + rnd() * w, cy = y + rnd() * h, r = (0.12 + rnd() * 0.5) * Math.min(w, h), gr = g.createRadialGradient(cx, cy, 0, cx, cy, r), c = rnd() < 0.5 ? dark : light, a = 0.018 + rnd() * 0.035;
        gr.addColorStop(0, "rgba(" + c + "," + a + ")"); gr.addColorStop(1, "rgba(" + c + ",0)");
        g.fillStyle = gr;
        g.fillRect(x, y, w, h);
      }
    }
    function porcelain(g, n, rnd) {
      var tw = n / 2, th = n / 4;                                // 2400 mm a picture
      g.fillStyle = "#b9b4ab"; g.fillRect(0, 0, n, n);
      for (var r = 0; r < 4; r++) {
        for (var c = -1; c < 2; c++) {
          var x = c * tw + (r % 2 ? tw / 2 : 0), y = r * th, t = 0.975 + rnd() * 0.05;
          [x, x + n].forEach(function (xx) {
            if (xx > n || xx + tw < 0) { return; }
            g.save(); g.beginPath(); g.rect(xx + 0.8, y + 0.8, tw - 1.6, th - 1.6); g.clip();
            g.fillStyle = "rgb(" + Math.round(214 * t) + "," + Math.round(209 * t) + "," + Math.round(200 * t) + ")";
            g.fillRect(xx, y, tw, th);
            clouds(g, n, rnd, xx, y, tw, th, 34, "120,112,100", "255,252,246");
            g.restore();
          });
        }
      }
      for (var i = 0; i < n * 14; i++) { g.fillStyle = "rgba(" + (rnd() < 0.5 ? "110,104,94," : "255,255,252,") + (0.02 + rnd() * 0.04) + ")"; g.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 1.5, 1 + rnd()); }
    }
    function oak(g, n, rnd) {
      var k = 8, pw = n / k;                                     // 1520 mm a picture
      for (var i = 0; i < k; i++) {
        var y = -rnd() * n;
        while (y < n) {
          var len = n * (0.8 + rnd() * 0.7), t = 0.93 + rnd() * 0.12, w = rnd() * 6 - 3;
          g.save(); g.beginPath(); g.rect(i * pw, y, pw, len); g.clip();
          g.fillStyle = "rgb(" + Math.round((196 + w) * t) + "," + Math.round(166 * t) + "," + Math.round((127 - w) * t) + ")";
          g.fillRect(i * pw, y, pw, len);
          for (var q = 0; q < 60; q++) {
            var x0 = i * pw + rnd() * pw, bend = (rnd() - 0.5) * pw * 0.25;
            g.strokeStyle = "rgba(" + (rnd() < 0.72 ? "104,74,44," : "236,212,176,") + (0.03 + rnd() * 0.09) + ")";
            g.lineWidth = 0.5 + rnd() * 1.6;
            g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + bend, y + len * 0.3, x0 - bend, y + len * 0.65, x0 + bend * 0.4, y + len); g.stroke();
          }
          for (q = 0; q < 90; q++) { g.fillStyle = "rgba(92,64,38," + (0.05 + rnd() * 0.1) + ")"; g.fillRect(i * pw + rnd() * pw, y + rnd() * len, 0.8, 4 + rnd() * 16); }
          g.restore();
          g.fillStyle = "rgba(58,40,24,0.5)"; g.fillRect(i * pw, y, pw, 1.2);
          y += len;
        }
        g.fillStyle = "rgba(58,40,24,0.5)"; g.fillRect(i * pw, 0, 1.2, n);
      }
    }
    function plaster(g, n, rnd) {
      var im = g.createImageData(n, n);
      for (var p = 0; p < n * n; p++) { var v = 250 + (rnd() - 0.5) * 7; im.data[p * 4] = im.data[p * 4 + 1] = im.data[p * 4 + 2] = v; im.data[p * 4 + 3] = 255; }
      g.putImageData(im, 0, 0);
      clouds(g, n, rnd, 0, 0, n, n, 14, "190,184,176", "255,255,255");
    }
    function stand(o) {
      var D = o.D, P = o.P, S = o.S, R = o.R, C = null, tiles = !!(D.atelier && D.atelier.floor === "tiles");
      var ONE = { value: 1 }, uE = { value: 0 }, blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
      blank.needsUpdate = true;
      var WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat), DARK = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat), PM = null;
      WHITE.encoding = THREE.sRGBEncoding; WHITE.needsUpdate = true;
      DARK.mapping = THREE.CubeUVReflectionMapping; DARK.encoding = THREE.RGBEEncoding; DARK.needsUpdate = true;
      var uT = { value: blank }, day = null, ready = false, mats = [], rooms = [], now = null, MM = { value: new THREE.Matrix4() }, MT = { value: null }, MK = { value: 0 }, MP = { value: new THREE.Vector2(1, 1) };
      var U = P.rooms.map(function (r) {
        return { uU: { value: new THREE.Vector2(r.U[0], r.U[1]) }, uF: { value: new THREE.Vector2(r.F[0], r.F[1]) }, uB0: { value: v3(r.u0, r.v0, 0) }, uB1: { value: v3(r.u1, r.v1, r.h) },
                 uPc: { value: v3(0, 0, 1400) }, uEve: uE, tEve: uT };
      });
      var BLACK = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat), FX = o.solo ? { t: { value: BLACK }, k: { value: 1 } } : null, SOLO = null;
      BLACK.needsUpdate = true;
      function wear(m, k, glass, open) {
        var before = m.onBeforeCompile, key = m.customProgramCacheKey, tint = { value: new THREE.Vector2(glass === "brown" ? 0.035 : 0.008, glass === "brown" ? 0.62 : 0.1) };
        m.onBeforeCompile = function (sh) { if (before) { before.call(m, sh); } sh.uniforms.uTint = tint; sh.uniforms.uOpen = open || ONE; lit(sh, U[k], !!glass, FX); };
        m.customProgramCacheKey = function () { return (key ? key.call(m) : "") + "|room" + (glass ? "g" : "") + (FX ? "x" : ""); };
        m.dithering = !half();                                   // (the lens has its own grain, and more than eight bits)
        var fin = m.userData.fin; if (fin && FIN[fin]) { m.roughness = FIN[fin]; }
        if (glass) { m.transparent = true; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; m.depthWrite = false; }
        m.envMapIntensity = m.userData.rlEnv || 1;
        mats.push({ m: m, k: k, glass: !!glass });
        return m;
      }
      o.before({ wear: wear });
      C = collect(D, P, o.list);
      var oakS = tiles ? null : o.tex && o.tex("oak"), txF = oakS || tileTex(1024, tiles ? porcelain : oak), txW = tileTex(256, plaster);
      C.rooms.forEach(function (Q, k) {
        var r = Q.r, g = new THREE.Group(), sides = [0, 1, 2, 3, 4, 5].map(function () { var x = new THREE.Group(); g.add(x); return x; });
        g.matrixAutoUpdate = false;
        g.matrix.set(r.U[0], r.F[0], 0, 0, r.U[1], r.F[1], 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
        var mk = function (c, rough, map) { var m = new THREE.MeshStandardMaterial({ color: lin(c), roughness: rough, metalness: 0, map: map || null }); m.userData = {}; return wear(m, k); };
        var mW = mk(K.wall, 0.92, txW), mC = mk(K.ceil, 0.95, txW), mS = mk(K.skirt, 0.5), mF = mk(K.frame, 0.42), mL = mk(K.leaf, 0.42), paints = {}, mP = function (hex) { return !hex ? mW : paints[hex] || (paints[hex] = mk(hex, 0.92, txW)); }, mFl = mk("#ffffff", tiles ? 0.24 : 0.42, txF);
        var old = mFl.onBeforeCompile;
        mFl.onBeforeCompile = function (sh) {
          old(sh);
          sh.uniforms.tMir = MT; sh.uniforms.uMir = MM; sh.uniforms.uMirK = MK; sh.uniforms.uMirP = MP;
          sh.fragmentShader = "uniform sampler2D tMir;\nuniform mat4 uMir;\nuniform float uMirK;\nuniform vec2 uMirP;\n" + sh.fragmentShader.replace("gl_FragColor = vec4( outgoingLight, diffuseColor.a );", [
            "if ( uMirK > 0.0 ) {",
            "  vec4 mq = uMir * vec4( vKW, 1.0 ); vec2 mu = mq.xy / mq.w; vec3 mc = vec3( 0.0 ); float mw = 0.0;",
            "  for ( int i = 0; i < 9; i ++ ) { float fi = float( i ), a = fi * 2.4; vec2 d = vec2( cos( a ), sin( a ) * 1.8 ) * sqrt( fi ) * uMirP * 1.5; float w = 1.0 - fi * 0.07; mc += texture2D( tMir, mu + d ).rgb * w; mw += w; }",
            "  float fr = 0.04 + 0.62 * pow( 1.0 - saturate( dot( geometry.viewDir, geometry.normal ) ), 5.0 );",
            "  outgoingLight = reflectedLight.indirectDiffuse + mix( reflectedLight.indirectSpecular, mc / mw * fr, uMirK );",
            "}",
            "gl_FragColor = vec4( outgoingLight, diffuseColor.a );"].join("\n"));
        };
        mFl.customProgramCacheKey = function () { return "|roomfloor" + (FX ? "x" : ""); };
        var quad = function (f, face, mat, su, sv, side) {
          var a = f.o, w = f.w, h = f.h, B = [[0, 0], [1, 0], [1, 1], [0, 1]], pos = [], nor = [], uv = [];
          var flip = (f.u[1] * f.v[2] - f.u[2] * f.v[1]) * f.n[0] + (f.u[2] * f.v[0] - f.u[0] * f.v[2]) * f.n[1] + (f.u[0] * f.v[1] - f.u[1] * f.v[0]) * f.n[2] < 0;
          B.forEach(function (q) {
            var p = [0, 1, 2].map(function (c) { return a[c] + f.u[c] * w * q[0] + f.v[c] * h * q[1]; });
            pos.push(p[0], p[1], p[2]); nor.push(f.n[0], f.n[1], f.n[2]);
            var pu = p[0] * f.u[0] + p[1] * f.u[1] + p[2] * f.u[2], pv = p[0] * f.v[0] + p[1] * f.v[1] + p[2] * f.v[2];
            uv.push(pu / su, pv / sv);
          });
          var ge = new THREE.BufferGeometry();
          ge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
          ge.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
          ge.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
          ge.setIndex(flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
          var m = new THREE.Mesh(ge, mat);
          m.userData.f = face;
          side.add(m);
          Q.quads = Q.quads || [];
          Q.quads.push([m, face]);
          return m;
        };
        var wing = [];
        Q.floors = [];
        Q.inner = [];
        Q.sfaces.forEach(function (sf) {
          var f = Q.faces[sf.f], fl = sf.side === 4;
          var m = quad(f, f, fl ? mFl : (sf.side === 5 ? mC : mP(r.tone && r.tone[sf.side])), fl ? (tiles ? 2400 : 1520) : 1800, fl ? (tiles ? 2400 : 1520) : 1800, sides[sf.side]);
          if (fl) { Q.floors.push(m); }
          var L2 = 4200, mm = fl ? (tiles ? 2400 : 1520) : 1800;
          var add = function (s, o, w, h, u0, u1, v0, v1, of) {
            var x = quad({ o: o, u: f.u, v: f.v, n: f.n, w: w, h: h }, of || f, m.material, mm, mm, sides[sf.side]);
            Q.quads.pop();
            wing.push([x, s, [u0, u1, v0, v1]]);
            if (fl) { Q.floors.push(x); }
          };
          if (sf.side > 3) {
            var on1 = !r.own ? [] : r.insts.map(function (j) { var c = P.cab[j]; return c && (fl ? c.lo[2] < 300 : c.hi[2] - r.fz > r.h - 420) ? [c.lo[0], c.lo[1], c.hi[0], c.hi[1]] : null; }).filter(Boolean).concat(r.stubs.filter(function (b) { return fl ? b[2] < 100 : b[5] > r.h - 100; }).map(function (b) { return [b[0], b[1], b[3], b[4]]; }));
            var edge = function (s, put) {
              var x = s < 2 ? 0 : 1, y = 1 - x, at = [r.u0, r.u1, r.v0, r.v1][s], a0 = [r.u0, r.v0][y], a1 = [r.u1, r.v1][y], cut = on1.filter(function (b) { return (s % 2 ? at - b[2 + x] : b[x] - at) < 320; }).map(function (b) { return [Math.max(a0, b[y] - 220), Math.min(a1, b[2 + y] + 220)]; }).filter(function (q) { return q[1] > q[0]; }).sort(function (p, q) { return p[0] - q[0]; });
              var open = [], shut = [], p = a0;
              cut.forEach(function (q) { if (q[0] - p > 1) { open.push([p, q[0]]); } if (q[1] > p) { if (shut.length && q[0] <= shut[shut.length - 1][1]) { shut[shut.length - 1][1] = Math.max(shut[shut.length - 1][1], q[1]); } else { shut.push([Math.max(p, q[0]), q[1]]); } p = Math.max(p, q[1]); } });
              if (a1 - p > 1) { open.push([p, a1]); }
              var t = function (a) { return (a - a0) / (a1 - a0); }, e1 = s === 2 ? 0.02 : s % 2;
              open.forEach(function (q) { put(q[0], q[1], [t(q[0]), t(q[1])], e1); });
              shut.forEach(function (q) {
                var best = null, i, j;
                for (i = 1; i < 24; i++) {
                  for (j = 1; j < 24; j++) {
                    var u = r.u0 + (r.u1 - r.u0) * i / 24, v = r.v0 + (r.v1 - r.v0) * j / 24, w = [u, v];
                    if (on1.some(function (b) { return u > b[0] - 260 && u < b[2] + 260 && v > b[1] - 260 && v < b[3] + 260; })) { continue; }
                    var d = Math.abs(w[x] - at) + Math.max(0, q[0] - w[y], w[y] - q[1]);
                    if (!best || d < best[2]) { best = [u, v, d]; }
                  }
                }
                if (best) { put(q[0], q[1], null, null, [(best[0] - r.u0) / (r.u1 - r.u0), (best[1] - r.v0) / (r.v1 - r.v0)]); } else { put(q[0], q[1], [t(q[0]), t(q[1])], e1); }
              });
            };
            [0, 1].forEach(function (s) { edge(s, function (a, b, t, e, one) { var o = [s ? r.u1 : r.u0 - L2, a, f.o[2]]; if (one) { add(s, o, L2, b - a, one[0], one[0], one[1], one[1]); } else { add(s, o, L2, b - a, e, e, t[0], t[1]); } }); });
            [2, 3].forEach(function (s) { edge(s, function (a, b, t, e, one) { var o = [a, s === 3 ? r.v1 : r.v0 - L2, f.o[2]]; if (one) { add(s, o, b - a, L2, one[0], one[0], one[1], one[1]); } else { add(s, o, b - a, L2, t[0], t[1], e, e); } }); });
          } else {
            var al = sf.side < 2 ? 1 : 0, lo = al ? r.v0 : r.u0, hi = al ? r.v1 : r.u1, o2;
            var end = function (hiEnd, plain) {
              if (!r.own) { return [f, plain]; }
              var bs = r.insts.map(function (j) { var c = P.cab[j]; return c && [c.lo[0], c.lo[1], c.hi[0], c.hi[1]]; }).filter(Boolean).concat(r.stubs.map(function (b) { return [b[0], b[1], b[3], b[4]]; })), best = null;
              Q.sfaces.forEach(function (x) {
                if (x.side > 3 || x.q[3] > sf.q[3] + 1 || x.q[4] < sf.q[4] - 1) { return; }
                var ax = x.side < 2 ? 0 : 1, y = 1 - ax, at = [r.u0, r.u1, r.v0, r.v1][x.side], near = bs.filter(function (b) { return (x.side % 2 ? at - b[2 + ax] : b[ax] - at) < 260; }), mine = x.side === sf.side, cost = mine ? 0 : (x.side < 2 ? 9000 : (x.side === 2 ? 18000 : 27000));
                for (var a = x.q[1] + 60; a < x.q[2] - 40; a += 80) {
                  if (near.some(function (b) { return a > b[y] - 260 && a < b[2 + y] + 260; })) { continue; }
                  var d = cost + (mine ? (hiEnd ? hi - a : a - lo) : 0);
                  if (!best || d < best[2]) { best = [Q.faces[x.f], (a - x.q[1]) / (x.q[2] - x.q[1]), d]; }
                }
              });
              return !best || best[2] < 200 ? [f, plain] : best;
            }, e9;
            if (Math.abs(sf.q[1] - lo) < 1) { o2 = f.o.slice(); o2[al] = lo - L2; e9 = end(false, 0.03); add(al ? 2 : 0, o2, L2, f.h, e9[1], e9[1], 0, 1, e9[0]); }
            if (Math.abs(sf.q[2] - hi) < 1) { o2 = f.o.slice(); o2[al] = hi; e9 = end(true, al ? 1 : 0.97); add(al ? 3 : 1, o2, L2, f.h, e9[1], e9[1], 0, 1, e9[0]); }
          }
        });
        Q.trim.forEach(function (t) {
          if (t.m !== "skirt" || Math.abs(t.b[4] - r.v1) > 1 || t.b[4] - t.b[1] < 60) { return; }
          for (var i = 0; i < 6; i++) {
            var f = Q.faces[t.f + i];
            if (Math.abs(f.n[1]) > 0.5 || f.n[2] < -0.5) { continue; }
            var turned = Math.abs(f.u[1]) > 0.5, q1 = f.o[1] + (turned ? f.u[1] * f.w : f.v[1] * f.h), end = Math.abs(q1 - r.v1) < 2 ? 1 : 0, o3 = f.o.slice();
            o3[1] = (turned ? f.u[1] : f.v[1]) > 0 ? r.v1 : r.v1 + 4200;
            var x = quad({ o: o3, u: f.u, v: f.v, n: f.n, w: turned ? 4200 : f.w, h: turned ? f.h : 4200 }, f, mS, 1800, 1800, sides[Math.abs(t.b[0] - r.u0) < 1 ? 0 : 1]);
            Q.quads.pop();
            wing.push([x, 3, turned ? [end, end, 0, 1] : [0, 1, end, end]]);
          }
        });
        Q.wing = wing;
        Q.trim.forEach(function (t) {
          var c = [(t.b[0] + t.b[3]) / 2, (t.b[1] + t.b[4]) / 2], sd = t.m === "wall" ? 4 : [0, 1, 2, 3].reduce(function (a, s) { var d = [Math.abs(c[0] - r.u0), Math.abs(c[0] - r.u1), Math.abs(c[1] - r.v0), Math.abs(c[1] - r.v1)]; return d[s] < d[a] ? s : a; }, 0);
          var on = sides[sd];
          if (t.m === "wall") { on = new THREE.Group(); g.add(on); Q.inner.push({ g: on, b: t.b }); }
          for (var i = 0; i < 6; i++) { quad(Q.faces[t.f + i], Q.faces[t.f + i], t.m === "wall" ? mP(t.c) : (t.m === "skirt" ? mS : (t.m === "leaf" ? mL : mF)), 1800, 1800, on); }
        });
        r.win.forEach(function (w) {
          var s = w.side, base = [r.u0, r.u1, r.v0, r.v1][s], out = s === 0 || s === 2 ? -1 : 1, W0 = w.a1 - w.a0, H0 = w.b1 - w.b0, p = base + out * 90, e = 90;
          var tx = tileTex(256, w.veil ? veil : yard), m = new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide, fog: false });
          m.color.setScalar(w.veil ? 1.15 : 1.9);
          tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
          var q = s < 2 ? [[p, w.a0 - e, w.b0 - e], [p, w.a1 + e, w.b0 - e], [p, w.a1 + e, w.b1 + e], [p, w.a0 - e, w.b1 + e]] : [[w.a0 - e, p, w.b0 - e], [w.a1 + e, p, w.b0 - e], [w.a1 + e, p, w.b1 + e], [w.a0 - e, p, w.b1 + e]];
          var ge = new THREE.BufferGeometry();
          ge.setAttribute("position", new THREE.Float32BufferAttribute([].concat.apply([], q), 3));
          ge.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
          ge.setIndex([0, 1, 2, 0, 2, 3]);
          var mesh = new THREE.Mesh(ge, m);
          mesh.userData.sky = m.color.r;
          sides[s].add(mesh);
          Q.sky = (Q.sky || []).concat([mesh]);
        });
        if (r.spots.length) {
          var rim = [], eye = [], cen = function (arr, x, y, z, r0, r1, n) { for (var i = 0; i < n; i++) { var a = i / n * 6.28319, b = (i + 1) / n * 6.28319; [[r0, a], [r1, a], [r1, b], [r0, a], [r1, b], [r0, b]].forEach(function (q) { arr.push(x + Math.cos(q[1]) * q[0], y - Math.sin(q[1]) * q[0], z); }); } };
          r.spots.forEach(function (p) { cen(rim, p[0], p[1], r.h - 1.5, 34, 47, 28); cen(eye, p[0], p[1], r.h - 1, 0, 35, 28); });
          [[rim, new THREE.Color(0.62, 0.61, 0.59)], [eye, new THREE.Color(3.4, 3.0, 2.4)]].forEach(function (q) {
            var ge = new THREE.BufferGeometry();
            ge.setAttribute("position", new THREE.Float32BufferAttribute(q[0], 3));
            sides[5].add(new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ color: q[1], side: THREE.DoubleSide, fog: false })));
          });
        }
        g.updateMatrixWorld(true);
        S.add(g);
        rooms[k] = { g: g, sides: sides, r: r, Q: Q, env: null };
        U[k].uPc.value.set(r.U[0] * (r.u0 + r.u1) / 2 + r.F[0] * (r.b1[1] * 0.45 + r.v1 * 0.55), r.U[1] * (r.u0 + r.u1) / 2 + r.F[1] * (r.b1[1] * 0.45 + r.v1 * 0.55), Math.min(1450, r.h * 0.52));
      });
      function yard(g, n, rnd) {
        var a = g.createLinearGradient(0, 0, 0, n), i;
        a.addColorStop(0, "#dbe8f5"); a.addColorStop(0.42, "#f3f7fa"); a.addColorStop(0.7, "#eef1ea"); a.addColorStop(1, "#dcd8cc");
        g.fillStyle = a; g.fillRect(0, 0, n, n);
        var blob = function (x, y, r0, c, k) { var b = g.createRadialGradient(x, y, 0, x, y, r0); b.addColorStop(0, "rgba(" + c + "," + k + ")"); b.addColorStop(0.6, "rgba(" + c + "," + k * 0.6 + ")"); b.addColorStop(1, "rgba(" + c + ",0)"); g.fillStyle = b; g.fillRect(x - r0, y - r0, 2 * r0, 2 * r0); };
        g.fillStyle = "rgba(226,214,196,0.75)"; g.fillRect(n * 0.52, n * 0.5, n * 0.3, n * 0.35);
        for (i = 0; i < 70; i++) { blob(rnd() * n, n * (0.5 + rnd() * 0.36), n * (0.05 + rnd() * 0.1), rnd() < 0.5 ? "150,160,140" : "184,192,172", 0.22 + rnd() * 0.2); }
        for (i = 0; i < 26; i++) { blob(n * 0.2 + (rnd() - 0.5) * n * 0.34, n * (0.24 + rnd() * 0.36), n * (0.05 + rnd() * 0.09), rnd() < 0.5 ? "146,157,134" : "198,204,184", 0.24); }
        for (i = 0; i < 30; i++) { blob(rnd() * n, n * (0.4 + rnd() * 0.45), n * (0.012 + rnd() * 0.02), "255,253,240", 0.45); }
      }
      function veil(g, n, rnd) {
        g.fillStyle = "#f3f0ea"; g.fillRect(0, 0, n, n);
        for (var x = 0; x < n;) { var w = 3 + rnd() * 7, gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, "rgba(190,184,174,0.34)"); gr.addColorStop(0.5, "rgba(255,255,255,0.4)"); gr.addColorStop(1, "rgba(190,184,174,0.34)"); g.fillStyle = gr; g.fillRect(x, 0, w, n); x += w; }
      }
      function hang(at, two) {
        var uv = [0, 0], dropped = 0, kept = 0;
        var second = function (f, a, b, out, i) { if (two && f.z.kind) { uvAt(two, f.z, a, b, uv); out[i] = uv[0] + 1; out[i + 1] = uv[1]; } };
        C.recs.forEach(function (rec) {
          var k = rec.L.room;
          if (k < 0 || !rec.p.length) { return; }
          var F = C.rooms[k].faces, g0 = rec.L.mesh.geometry, pos = g0.attributes.position, nor = g0.attributes.normal, n = pos.count, u2 = new Float32Array(n * 2), kc = new Uint8Array(n * 2), tn = [0, 0], off = new Uint8Array(n), kf = two ? new Float32Array(n * 2) : null;
          rec.p.forEach(function (p) {
            var s = [p.hi[0] - p.lo[0], p.hi[1] - p.lo[1], p.hi[2] - p.lo[2]];
            var alive = [0, 1, 2, 3, 4, 5].filter(function (q) { return F[p.f + q].kind; });
            var tri = p.k === "g" && (!g0.index || p.own), T3 = [0, 0, 0];
            for (var i = p.a; i < p.a + p.n; i++) {
              if (tri && (i - p.a) % 3 === 0) {
                var s6 = p.a + Math.floor((i - p.a) / 6) * 6, pair = s6 + 6 <= p.a + p.n, sh2 = 0, j3;
                if (pair) { for (var e1 = s6; e1 < s6 + 3; e1++) { for (var e2 = s6 + 3; e2 < s6 + 6; e2++) { if (Math.abs(pos.getX(e1) - pos.getX(e2)) + Math.abs(pos.getY(e1) - pos.getY(e2)) + Math.abs(pos.getZ(e1) - pos.getZ(e2)) < 0.01) { sh2++; } } } }
                T3 = [0, 0, 0]; for (j3 = sh2 > 1 ? s6 : i; j3 < (sh2 > 1 ? s6 + 6 : i + 3); j3++) { T3[0] += nor.getX(j3); T3[1] += nor.getY(j3); T3[2] += nor.getZ(j3); } }
              var nx = tri ? T3[0] : nor.getX(i), ny = tri ? T3[1] : nor.getY(i), nz = tri ? T3[2] : nor.getZ(i), ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
              var fi = ax >= ay && ax >= az ? (nx > 0 ? 1 : 0) : (ay >= az ? (ny > 0 ? 3 : 2) : (nz > 0 ? 5 : 4)), f = F[p.f + fi];
              var bare = !f.kind && !!two && p.k === "b" && !!f.z.kind;      // covered by a neighbour that can be taken away
              if (!f.kind && !bare) {
                if (p.k === "b" || !alive.length) { off[i] = 1; continue; }
                fi = alive[0]; f = F[p.f + fi];
              }
              var c = [(pos.getX(i) - p.lo[0]) / s[0], (pos.getY(i) - p.lo[1]) / s[1], (pos.getZ(i) - p.lo[2]) / s[2]], a = fi >> 1;
              var fa = Math.min(1, Math.max(0, a === 0 ? c[1] : c[0])), fb = Math.min(1, Math.max(0, a === 2 ? c[1] : c[2]));
              if (bare) { uv[0] = 4; uv[1] = 0.5; } else { uvAt(at, f, fa, fb, uv); }
              tintAt(f, fa, fb, tn);
              kc[i * 2] = Math.round(tn[0]); kc[i * 2 + 1] = Math.round(tn[1]);
              u2[i * 2] = uv[0] + (f.kind === IN ? 2 : 0); u2[i * 2 + 1] = uv[1];
              if (kf) { second(f, fa, fb, kf, i * 2); }
            }
          });
          var g = new THREE.BufferGeometry(), ix = g0.index, idx = [];
          Object.keys(g0.attributes).forEach(function (q) { g.setAttribute(q, g0.attributes[q]); });
          g.setAttribute("uv2", new THREE.Float32BufferAttribute(u2, 2));
          g.setAttribute("kc", new THREE.BufferAttribute(kc, 2, true));
          if (kf) { g.setAttribute("kf", new THREE.BufferAttribute(kf, 2)); }
          for (var t = 0, m = ix ? ix.count : n; t + 2 < m; t += 3) {
            var a = ix ? ix.getX(t) : t, b = ix ? ix.getX(t + 1) : t + 1, c2 = ix ? ix.getX(t + 2) : t + 2;
            if (off[a] && off[b] && off[c2]) { dropped++; continue; }
            kept++;
            idx.push(a, b, c2);
          }
          g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
          g.userData = g0.userData;
          rec.L.mesh.geometry = g;
          if (!idx.length) { rec.L.mesh.visible = false; }
        });
        C.rooms.forEach(function (Q) {
          Q.quads.forEach(function (q) {
            var f = q[1], u2 = [], tc = [], tn = [0, 0];
            if (!f.kind) { q[0].visible = false; u2 = [0, 0, 0, 0, 0, 0, 0, 0]; } else { [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (c) { uvAt(at, f, c[0], c[1], uv); u2.push(uv[0], uv[1]); }); }
            [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (c) { tintAt(f, c[0], c[1], tn); tc.push(Math.round(tn[0]), Math.round(tn[1])); });
            q[0].geometry.setAttribute("kc", new THREE.BufferAttribute(new Uint8Array(tc), 2, true));
            q[0].geometry.setAttribute("uv2", new THREE.Float32BufferAttribute(u2, 2));
            if (two) {
              var k4 = new Float32Array(8);
              if (!f.kind && f.z.kind) { q[0].visible = true; q[0].geometry.setAttribute("uv2", new THREE.Float32BufferAttribute([4, 0.5, 4, 0.5, 4, 0.5, 4, 0.5], 2)); }
              [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (c, i) { second(f, c[0], c[1], k4, i * 2); });
              q[0].geometry.setAttribute("kf", new THREE.BufferAttribute(k4, 2));
            }
          });
          Q.wing.forEach(function (w) {
            var f = w[0].userData.f, u2 = [], tc = [], tn = [0, 0];
            [[0, 2], [1, 2], [1, 3], [0, 3]].forEach(function (c) { if (f.kind) { uvAt(at, f, w[2][c[0]], w[2][c[1]], uv); } u2.push(uv[0], uv[1]); tintAt(f, w[2][c[0]], w[2][c[1]], tn); tc.push(Math.round(tn[0]), Math.round(tn[1])); });
            w[0].geometry.setAttribute("kc", new THREE.BufferAttribute(new Uint8Array(tc), 2, true));
            w[0].geometry.setAttribute("uv2", new THREE.Float32BufferAttribute(u2, 2));
            if (two) {
              var k4 = new Float32Array(8);
              if (f.kind) { [[0, 2], [1, 2], [1, 3], [0, 3]].forEach(function (c, i) { second(f, w[2][c[0]], w[2][c[1]], k4, i * 2); }); }
              w[0].geometry.setAttribute("kf", new THREE.BufferAttribute(k4, 2));
            }
          });
        });
        return { kept: kept, dropped: dropped };
      }
      function picture(src, then) {
        var im = new Image();
        im.onload = function () {
          var t = new THREE.Texture(im);
          t.encoding = THREE.sRGBEncoding; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter;
          t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
          t.needsUpdate = true;
          then(t);
        };
        im.onerror = function () { then(null); };
        im.src = src;
      }
      function even(t, w, h) {
        if (!half()) { return t; }
        try {
          var opt = { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false };
          var A = new THREE.WebGLRenderTarget(w, h, opt), B = new THREE.WebGLRenderTarget(w, h, opt), was = R.getRenderTarget();
          var m = new THREE.ShaderMaterial({ uniforms: { t: { value: t }, p: { value: new THREE.Vector2() }, last: { value: 0 } }, depthTest: false, depthWrite: false, toneMapped: false,
            vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }",
            fragmentShader: "varying vec2 vUv; uniform sampler2D t; uniform vec2 p; uniform float last; void main(){ vec3 c = texture2D( t, vUv ).rgb; float s = c.g, n = 1.0; for ( int i = 0; i < 8; i ++ ) { float a = float( i ) * 0.7853982; vec2 d = vec2( cos( a ), sin( a ) ); d = sign( d ) * step( 0.3, abs( d ) ); float q = texture2D( t, vUv + d * p ).g, k = 1.0 - smoothstep( 0.0125, 0.0220, abs( q - c.g ) ); s += q * k; n += k; } s /= n; if ( last > 0.5 ) { s = s <= 0.04045 ? s / 12.92 : pow( ( s + 0.055 ) / 1.055, 2.4 ); } gl_FragColor = vec4( vec3( s ), 1.0 ); }" });
          t.encoding = THREE.LinearEncoding; t.flipY = true; t.needsUpdate = true;
          [1, 2, 4, 8, 3].forEach(function (d, i, L) { m.uniforms.p.value.set(d / w, d / h); m.uniforms.last.value = i === L.length - 1 ? 1 : 0; pass(m, A); m.uniforms.t.value = A.texture; var x = A; A = B; B = x; });
          R.setRenderTarget(was);
          A.dispose(); m.dispose(); t.dispose();
          return B.texture;
        } catch (e) { return t; }
      }
      function light(pay, then) {
        var n = 0;
        C.rooms.forEach(function (Q) { n += Q.faces.length; });
        if (!pay || pay.v !== 2 || pay.n !== n) { then(false, "faces " + n + " of " + (pay && pay.n)); return; }
        var at = atlas(C, unpackKinds(pay.k, n), pay.s);
        if (at.w !== pay.w || at.h !== pay.h) { then(false, "atlas " + at.w + "x" + at.h + " of " + pay.w + "x" + pay.h); return; }
        picture(pay.day, function (t) {
          if (!t) { then(false, "picture"); return; }
          t = even(t, pay.w, pay.h);
          day = t;
          if (!tints(at.all, pay.tint)) { then(false, "tint"); return; }
          var az = null, sp = FX && pay.solo;
          if (sp && sp.n === n) { az = apart(C, unpackKinds(sp.k, n), sp.s); if (az.w !== sp.w || az.h !== sp.h) { az = null; } }
          api.hung = hang(at, az);
          if (az) { second2(sp, az); }
          mats.forEach(function (x) { if (!x.glass) { x.m.lightMap = t; x.m.lightMapIntensity = pay.max; } if (!x.m.map) { x.m.map = WHITE; } x.m.envMap = DARK; x.m.needsUpdate = true; });
          ready = true;
          if (pay.eve) { picture(pay.eve, function (e) { if (e) { uT.value = even(e, pay.w, pay.h); api.evening = true; } then(true); }); } else { then(true); }
        });
      }
      function second2(sp, az) {
        var im = new Image();
        im.onload = function () {
          try {
            var c = document.createElement("canvas"), g, d, n = sp.w * sp.h, v, L = [new Float32Array(256), new Float32Array(256)];
            c.width = sp.w; c.height = sp.h * 2; g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0); d = g.getImageData(0, 0, sp.w, sp.h * 2).data;
            for (v = 0; v < 256; v++) { var y = v / 255, l = y <= 0.04045 ? y / 12.92 : Math.pow((y + 0.055) / 1.055, 2.4); L[0][v] = v < 3 ? 0 : l * sp.m[0]; L[1][v] = v < 6 ? 0 : l * sp.m[1]; }
            SOLO = { at: az, A: new Float32Array(n), B: new Float32Array(n), sun: sp.sun, was: "", cur: null, ask: SOLO && SOLO.ask };
            for (v = 0; v < n; v++) { SOLO.A[v] = L[0][d[v * 4 + 1]]; SOLO.B[v] = L[1][d[(v + n) * 4 + 1]]; }
            if (WANTED) { gone(WANTED[0], WANTED[1]); if (o.kick) { o.kick(); } }
          } catch (e) { SOLO = null; api.err = String(e); }
        };
        im.src = sp.day;
        api.solo = true;
      }
      function blocks(k) {
        var Q = C.rooms[k];
        if (Q.blk) { return Q.blk; }
        var by = {}, p = v3(0, 0, 0), out = [];
        Q.boxes.forEach(function (b) {
          if (b.own === undefined || b.own < 0 || b.set === 2) { return; }
          var e = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
          for (var i = 0; i < 8; i++) { p.set(i & 1 ? b.hi[0] : b.lo[0], i & 2 ? b.hi[1] : b.lo[1], i & 4 ? b.hi[2] : b.lo[2]); if (b.M) { p.applyMatrix4(b.M); } [p.x, p.y, p.z].forEach(function (x, a) { e[a] = Math.min(e[a], x); e[a + 3] = Math.max(e[a + 3], x); }); }
          (by[b.own] || (by[b.own] = [])).push(e);
        });
        var round = function (L) { var e = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; L.forEach(function (b) { for (var a = 0; a < 3; a++) { e[a] = Math.min(e[a], b[a]); e[a + 3] = Math.max(e[a + 3], b[a + 3]); } }); return e; };
        Object.keys(by).forEach(function (j) {
          var L = by[j], zs = [], cuts = [], sl = [];
          L.forEach(function (b) { zs.push(b[2], b[5]); });
          zs.sort(function (a, b) { return a - b; });
          zs.forEach(function (z) { if (!cuts.length || z - cuts[cuts.length - 1] > 12) { cuts.push(z); } });
          for (var i = 0; i + 1 < cuts.length; i++) {
            var mid = (cuts[i] + cuts[i + 1]) / 2, on = L.filter(function (b) { return b[2] < mid && b[5] > mid; });
            if (!on.length) { continue; }
            var e = round(on), was = sl[sl.length - 1];
            e[2] = cuts[i]; e[5] = cuts[i + 1];
            if (was && e[2] - was.e[5] < 1 && [0, 1, 3, 4].every(function (a) { return Math.abs(was.e[a] - e[a]) < 45; })) {
              [0, 1].forEach(function (a) { was.e[a] = Math.min(was.e[a], e[a]); was.e[a + 3] = Math.max(was.e[a + 3], e[a + 3]); });
              was.e[5] = e[5]; was.on = was.on.concat(on);
            } else { sl.push({ e: e, on: on }); }
          }
          sl.forEach(function (x) {
            var e = x.e, w = e[3] - e[0], d = e[4] - e[1], parts = [e];
            if (w > 720 && d > 720) {
              var q4 = [];
              [0, 1].forEach(function (a) { [0, 1].forEach(function (c) {
                var cx = e[0] + w * (a ? 0.82 : 0.18), cy = e[1] + d * (c ? 0.82 : 0.18);
                if (x.on.some(function (b) { return b[3] - b[0] > 90 && b[4] - b[1] > 90 && b[0] < cx && b[3] > cx && b[1] < cy && b[4] > cy; })) { q4.push([a ? e[0] + w / 2 : e[0], c ? e[1] + d / 2 : e[1], e[2], a ? e[3] : e[0] + w / 2, c ? e[4] : e[1] + d / 2, e[5]]); }
              }); });
              if (q4.length && q4.length < 4) { parts = q4; }
            }
            parts.forEach(function (b) { out.push({ j: +j, b: b }); });
          });
        });
        return (Q.blk = out);
      }
      var RAYS = (function () { var a = [], n = 56; for (var i = 0; i < n; i++) { var u = (i + 0.5) / n, r = Math.sqrt(u), t = i * 2.399963; a.push([r * Math.cos(t), r * Math.sin(t), Math.sqrt(1 - u)]); } return a; })();
      function meets(b, x, y, z, dx, dy, dz, m) {
        var t0 = 0, t1 = 1e9, a, c;
        a = (b[0] - m - x) * dx; c = (b[3] + m - x) * dx; if (a > c) { t0 = c > t0 ? c : t0; t1 = a < t1 ? a : t1; } else { t0 = a > t0 ? a : t0; t1 = c < t1 ? c : t1; }
        a = (b[1] - m - y) * dy; c = (b[4] + m - y) * dy; if (a > c) { t0 = c > t0 ? c : t0; t1 = a < t1 ? a : t1; } else { t0 = a > t0 ? a : t0; t1 = c < t1 ? c : t1; }
        a = (b[2] - m - z) * dz; c = (b[5] + m - z) * dz; if (a > c) { t0 = c > t0 ? c : t0; t1 = a < t1 ? a : t1; } else { t0 = a > t0 ? a : t0; t1 = c < t1 ? c : t1; }
        return t1 > t0;
      }
      function worth(f) { var t = Math.min(1, Math.max(0, (f - 0.7) / 0.28)); t = t * t * (3 - 2 * t); return (1 - t) / Math.max(f, 1e-6) + t * 0.62; }
      var WANTED = null, MELT = 0, JOB = null;
      function gone(off, k) {
        WANTED = [off, k];
        if (!SOLO) { return false; }
        var B0 = blocks(k), own = owners(D), hid = [], left = [], t0 = Date.now(), key = k + ":" + B0.filter(function (b) { return off[b.j]; }).map(function (b) { return b.j; }).join();
        if (key === SOLO.was) { return true; }
        SOLO.was = key;
        B0.forEach(function (b) { (off[b.j] ? hid : left).push({ o: own[b.j], b: b.b }); });
        var az = SOLO.at, W = az.w, n = W * az.h, V = new Float32Array(n), inv = function (x) { return 1 / (Math.abs(x) < 1e-7 ? 1e-7 : x); };
        var S1 = SOLO.sun && SOLO.sun[k], suns = !S1 ? [] : [[0, 0], [0.008, 0], [-0.008, 0], [0, 0.008], [0, -0.008]].map(function (j) { return [inv(S1[0] + j[0]), inv(S1[1] - j[0]), inv(S1[2] + j[1])]; });
        var FC = C.rooms[k].faces, at0 = 0, one = function (f) {
            var z = f.z;
            if (!z.kind) { return; }
            var me = f.own === undefined || f.own < 0 ? -1 : own[f.own], nn = f.n, i, x, y, at3 = function (a, b) { return [0, 1, 2].map(function (c) { return f.o[c] + f.u[c] * f.w * a + f.v[c] * f.h * b + nn[c] * 3; }); };
            var before = function (h) { return h.o !== me && [0, 1, 2].reduce(function (s, c) { return s + nn[c] * ((nn[c] > 0 ? h.b[c + 3] : h.b[c]) - f.o[c]); }, 0) > 1; }, front = hid.filter(before);
            if (!front.length) { return; }
            var rest = left.filter(before);
            var gw = f.w < 60 ? 1 : Math.min(48, Math.max(2, Math.round(f.w / 110) + 1)), gh = f.h < 60 ? 1 : Math.min(48, Math.max(2, Math.round(f.h / 110) + 1)), G = new Float32Array(gw * gh), any = 0, shut = 0;
            var D3 = RAYS.map(function (r) { return [0, 1, 2].map(function (c) { return inv(f.u[c] * r[0] + f.v[c] * r[1] + nn[c] * r[2]); }); });
            for (y = 0; y < gh; y++) {
              for (x = 0; x < gw; x++) {
                var P = at3(gw > 1 ? 0.004 + 0.992 * x / (gw - 1) : 0.5, gh > 1 ? 0.004 + 0.992 * y / (gh - 1) : 0.5), was = 0, is = 0, his = [], q, h, r;
                for (i = 0; i < D3.length; i++) {
                  r = D3[i];
                  for (h = 0, q = 0; q < front.length && !h; q++) { if (meets(front[q].b, P[0], P[1], P[2], r[0], r[1], r[2], 0)) { h = 1; } }
                  his.push(h); was += h;
                }
                if (!was) { continue; }                          // the hidden ones are not in this spot's sky at all: nothing else to ask
                for (was = 0, i = 0; i < D3.length; i++) {
                  r = D3[i];
                  for (h = 0, q = 0; q < rest.length && !h; q++) { if (meets(rest[q].b, P[0], P[1], P[2], r[0], r[1], r[2], 0)) { h = 1; } }
                  is += h; was += h || his[i];
                }
                if (is >= D3.length - 1) { G[y * gw + x] = -1; shut++; } else { any += G[y * gw + x] = was > is ? 1 - is / D3.length * worth(was / D3.length) : 0; }
              }
            }
            for (var turn = 0; shut && any && turn < 3; turn++) {
              var G2 = G.slice();
              for (y = 0; y < gh; y++) {
                for (x = 0; x < gw; x++) {
                  if (G[y * gw + x] >= 0) { continue; }
                  var sum = 0, cnt = 0;
                  for (var yy = Math.max(0, y - 1); yy <= Math.min(gh - 1, y + 1); yy++) { for (var xx = Math.max(0, x - 1); xx <= Math.min(gw - 1, x + 1); xx++) { if (G[yy * gw + xx] >= 0) { sum += G[yy * gw + xx]; cnt++; } } }
                  if (cnt) { G2[y * gw + x] = sum / cnt; }
                }
              }
              G = G2;
            }
            if (shut) { G = G.map(function (q) { return q < 0 ? 0 : q; }); }
            for (y = 0; y < z.th; y++) {
              for (x = 0; x < z.tw; x++) {
                var o1 = (z.turn ? (z.ay + x) * W + z.ax + y : (z.ay + y) * W + z.ax + x), val = 0, a = z.tw > 1 ? x / (z.tw - 1) : 0.5, b = z.th > 1 ? y / (z.th - 1) : 0.5;
                if (any && SOLO.A[o1] > 0) {
                  var gx = a * (gw - 1), gy = b * (gh - 1), x0 = Math.min(gw - 1, Math.floor(gx)), y0 = Math.min(gh - 1, Math.floor(gy)), x2 = Math.min(gw - 1, x0 + 1), y2 = Math.min(gh - 1, y0 + 1), fx = gx - x0, fy = gy - y0;
                  val = SOLO.A[o1] * ((G[y0 * gw + x0] * (1 - fx) + G[y0 * gw + x2] * fx) * (1 - fy) + (G[y2 * gw + x0] * (1 - fx) + G[y2 * gw + x2] * fx) * fy);
                }
                if (SOLO.B[o1] > 0 && suns.length) {
                  var P2 = at3(a, b), free = 0, mine = false;
                  for (i = 0; i < front.length && !mine; i++) { mine = meets(front[i].b, P2[0], P2[1], P2[2], suns[0][0], suns[0][1], suns[0][2], 30); }
                  if (mine) {
                    for (var s = 0; s < suns.length; s++) { var hit = false; for (i = 0; i < rest.length && !hit; i++) { hit = meets(rest[i].b, P2[0], P2[1], P2[2], suns[s][0], suns[s][1], suns[s][2], 0); } free += hit ? 0 : 1; }
                    val += SOLO.B[o1] * free / suns.length;
                  }
                }
                V[o1] = val;
              }
            }
            var put = function (x, y) { return z.turn ? (z.ay + x) * W + z.ax + y : (z.ay + y) * W + z.ax + x; };
            for (x = -1; x <= z.tw; x++) { var xc = Math.min(z.tw - 1, Math.max(0, x)); V[put(x, -1)] = V[put(xc, 0)]; V[put(x, z.th)] = V[put(xc, z.th - 1)]; }
            for (y = 0; y < z.th; y++) { V[put(-1, y)] = V[put(0, y)]; V[put(z.tw, y)] = V[put(z.tw - 1, y)]; }
        };
        JOB = function (ms) {
          var t1 = Date.now();
          while (hid.length && at0 < FC.length) { one(FC[at0++]); if (ms !== null && Date.now() - t1 >= ms) { return; } }
          JOB = null;
          lay(V, W, az.h);
          var gave = 0;
          for (var g1 = 0; g1 < n; g1++) { gave += V[g1]; }
          api.gave = gave / n;                                   // (for the tests: how much light came back, on the whole)
        };
        if (!hid.length) { JOB(null); }
        return true;
      }
      function lay(V, w, h) {
        var hf = half(), n = w * h, old = SOLO.cur, i, d;
        if (hf) { d = new Uint16Array(n * 4); for (i = 0; i < n; i++) { d[i * 4] = old ? toHalf(old[i]) : 0; d[i * 4 + 1] = toHalf(V[h * w - w - Math.floor(i / w) * w + i % w]); } }
        else { d = new Uint8Array(n * 4); for (i = 0; i < n; i++) { d[i * 4] = old ? Math.min(255, Math.round(old[i] * 127)) : 0; d[i * 4 + 1] = Math.min(255, Math.round(V[h * w - w - Math.floor(i / w) * w + i % w] * 127)); } }
        var c = new Float32Array(n);
        for (i = 0; i < n; i++) { c[i] = V[h * w - w - Math.floor(i / w) * w + i % w]; }
        SOLO.cur = c;
        var t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, hf ? THREE.HalfFloatType : THREE.UnsignedByteType);
        t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
        if (FX.t.value !== BLACK) { FX.t.value.dispose(); }
        FX.t.value = t;
        FX.k.value = 0; MELT = 0;
      }
      var HF = new Float32Array(1), HI = new Uint32Array(HF.buffer);
      function toHalf(x) {
        if (!(x > 6.2e-5)) { return 0; }
        HF[0] = Math.min(x, 60000);
        var i = HI[0], e = ((i >> 23) & 255) - 112;
        return (e << 10) | ((i >> 13) & 1023);
      }
      function melt(ms) {
        if (JOB) { JOB(ms === null ? null : 9); if (JOB) { return true; } }
        if (!FX || FX.k.value >= 1) { return false; }
        MELT = ms === null ? 1 : Math.min(1, MELT + Math.min(ms, 60) / 260);
        FX.k.value = MELT * MELT * (3 - 2 * MELT);
        return true;
      }
      function reflect(k) {
        var q = rooms[k];
        if (!q || q.env || !ready) { return; }
        var crt = null, vis = rooms.map(function (x) { return x.g.visible; });
        try {
          crt = new THREE.WebGLCubeRenderTarget(o.coarse ? 128 : 256, { format: THREE.RGBAFormat, type: half() ? THREE.HalfFloatType : THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
          var cc = new THREE.CubeCamera(30, 60000, crt), mk = MK.value;
          MK.value = 0;
          cc.position.copy(U[k].uPc.value);
          rooms.forEach(function (x, i) { x.g.visible = i === k; });
          q.sides.forEach(function (s) { s.visible = true; });
          q.Q.inner.forEach(function (w) { w.g.visible = true; });
          (q.Q.sky || []).forEach(function (m) { m.material.color.setScalar(m.userData.sky * 2); });
          cc.update(R, S);
          (q.Q.sky || []).forEach(function (m) { m.material.color.setScalar(m.userData.sky); });
          MK.value = mk;
          PM = PM || new THREE.PMREMGenerator(R);
          q.env = PM.fromCubemap(crt.texture).texture;
          mats.forEach(function (x) { if (x.k === k) { x.m.envMap = q.env; } });
        } catch (e) { q.env = null; api.err = String(e); }
        rooms.forEach(function (x, i) { x.g.visible = vis[i]; });
        if (crt) { crt.dispose(); }
      }
      function half() { return R.capabilities.isWebGL2 && (R.extensions.has("EXT_color_buffer_float") || R.extensions.has("EXT_color_buffer_half_float")); }
      var LENS = null, qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sz = new THREE.Vector2();
      quadM.frustumCulled = false;
      qs.add(quadM);
      function lens() {
        var VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }", opt = { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, stencilBuffer: true };
        var ms = new THREE.WebGLMultisampleRenderTarget(4, 4, opt), flat = Object.assign({}, opt, { depthBuffer: false, stencilBuffer: false });
        ms.samples = 4;
        var L = { ms: ms, acc: [new THREE.WebGLRenderTarget(4, 4, flat), new THREE.WebGLRenderTarget(4, 4, flat)], b: [0, 1, 2, 3].map(function () { return new THREE.WebGLRenderTarget(4, 4, flat); }), mir: new THREE.WebGLRenderTarget(4, 4, opt), w: 0, h: 0, n: 0 };
        var mk = function (u, f) { return new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: "varying vec2 vUv;\n" + f, depthTest: false, depthWrite: false, toneMapped: false }); };
        L.mt = new THREE.WebGLRenderTarget(24, 16, { depthBuffer: false, stencilBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
        L.meter = mk({ t: { value: null }, x: { value: 1 } }, "uniform sampler2D t; uniform float x; void main(){ float s = 0.0; for ( int i = 0; i < 16; i ++ ) { vec2 d = ( vec2( mod( float( i ), 4.0 ), floor( float( i ) / 4.0 ) ) - 1.5 ) / vec2( 96.0, 64.0 ); s += min( 4.0, max( 0.0, dot( texture2D( t, vUv + d ).rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) * x ) ); } gl_FragColor = vec4( sqrt( s / 64.0 ), 0.0, 0.0, 1.0 ); }");
        L.bright = mk({ t: { value: null }, p: { value: new THREE.Vector2() } }, "uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = vec3( 0.0 ); for ( int i = 0; i < 4; i ++ ) { vec2 d = vec2( float( i - 2 * ( i / 2 ) ), float( i / 2 ) ) * 2.0 - 1.0; vec3 q = min( texture2D( t, vUv + d * p ).rgb, vec3( 6.0 ) ); float l = max( q.r, max( q.g, q.b ) ); c += q * smoothstep( 0.95, 2.2, l ); } gl_FragColor = vec4( c * 0.25, 1.0 ); }");
        L.blur = mk({ t: { value: null }, d: { value: new THREE.Vector2() } }, "uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D( t, vUv ).rgb * 0.196; c += ( texture2D( t, vUv + d * 1.41 ).rgb + texture2D( t, vUv - d * 1.41 ).rgb ) * 0.297; c += ( texture2D( t, vUv + d * 3.29 ).rgb + texture2D( t, vUv - d * 3.29 ).rgb ) * 0.094; c += ( texture2D( t, vUv + d * 5.18 ).rgb + texture2D( t, vUv - d * 5.18 ).rgb ) * 0.0103; gl_FragColor = vec4( c, 1.0 ); }");
        L.add = mk({ a: { value: null }, b: { value: null }, k: { value: 1 } }, "uniform sampler2D a; uniform sampler2D b; uniform float k; void main(){ vec4 q = texture2D( b, vUv ); bool ok = q.r >= 0.0 && q.r < 1e4 && q.g >= 0.0 && q.g < 1e4 && q.b >= 0.0 && q.b < 1e4; if ( k > 0.99 ) { gl_FragColor = ok ? q : vec4( 0.4, 0.4, 0.4, 1.0 ); } else { gl_FragColor = ok ? mix( texture2D( a, vUv ), q, k ) : texture2D( a, vUv ); } }");
        L.out = mk({ t: { value: null }, b0: { value: null }, b1: { value: null }, bg: { value: new THREE.Color() }, x: { value: 1 }, seed: { value: 0 } }, [
          "uniform sampler2D t; uniform sampler2D b0; uniform sampler2D b1; uniform vec3 bg; uniform float x; uniform float seed;",
          "vec3 tone( vec3 c ) {",                               // colours stay the boards' own; only the over-bright is folded in
          "  float m = min( c.r, min( c.g, c.b ) ), o = m < 0.08 ? m - 6.25 * m * m : 0.04; c -= o;",
          "  float p = max( c.r, max( c.g, c.b ) ), s = 0.70; if ( p < s ) { return c; }",
          "  float d = 1.0 - s, n = 1.0 - d * d / ( p + d - s ); c *= n / p; return mix( c, vec3( n ), 1.0 - 1.0 / ( 0.12 * ( p - n ) + 1.0 ) ); }",
          "void main(){ vec4 h = texture2D( t, vUv ); vec3 c = h.rgb + texture2D( b0, vUv ).rgb * 0.10 + texture2D( b1, vUv ).rgb * 0.16;",
          "  vec2 q = vUv - 0.5; c *= x * ( 1.0 - 0.34 * dot( q, q ) );",
          "  c = tone( max( c, vec3( 0.0 ) ) );",
          "  c = mix( c * 12.92, 1.055 * pow( max( c, vec3( 0.0031308 ) ), vec3( 0.41667 ) ) - 0.055, step( 0.0031308, c ) );",
          "  float l = max( 0.004, dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ); c = min( c * ( mix( l, l * l * ( 3.0 - 2.0 * l ), 0.44 ) / l ), vec3( 1.0 ) );",    // a print's gentle contrast, in brightness alone: a white board that leans to blue may not lean further
          "  c += ( fract( sin( dot( gl_FragCoord.xy + seed, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5 ) / 110.0;",
          "  gl_FragColor = vec4( mix( bg, c, clamp( h.a, 0.0, 1.0 ) ), 1.0 ); }"].join("\n"));
        return L;
      }
      function pass(m, to) { quadM.material = m; R.setRenderTarget(to || null); R.render(qs, qc); }
      function sizeLens(w, h) {
        var L = LENS;
        if (L.w === w && L.h === h) { return; }
        L.w = w; L.h = h; L.n = 0;
        L.ms.setSize(w, h); L.acc[0].setSize(w, h); L.acc[1].setSize(w, h);
        var a = Math.max(4, w >> 2), b = Math.max(4, h >> 2), c = Math.max(4, w >> 4), d = Math.max(4, h >> 4);
        L.b[0].setSize(a, b); L.b[1].setSize(a, b); L.b[2].setSize(c, d); L.b[3].setSize(c, d);
        L.mir.setSize(Math.max(4, Math.round(w * 0.5)), Math.max(4, Math.round(h * 0.5)));
        MP.value.set(1 / L.mir.width, 1 / L.mir.height);
      }
      var mcam = new THREE.PerspectiveCamera(), SUBS = 16;
      function mirror(cam) {
        var e = cam.matrixWorld.elements, L = LENS, t = v3(-e[8], -e[9], -e[10]).multiplyScalar(1000).add(cam.position);
        mcam.position.set(cam.position.x, cam.position.y, -cam.position.z);
        mcam.up.set(0, 0, -1);
        mcam.lookAt(t.x, t.y, -t.z);
        mcam.fov = cam.fov; mcam.aspect = cam.aspect; mcam.near = cam.near; mcam.far = cam.far;
        mcam.updateProjectionMatrix();
        mcam.layers.enableAll();
        mcam.updateMatrixWorld(true);
        mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert();
        MM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
        var fl = [];
        rooms.forEach(function (q) { q.Q.floors.forEach(function (f) { fl.push([f, f.visible]); f.visible = false; }); });
        MT.value = null; MK.value = 0;
        R.setRenderTarget(L.mir);
        R.setClearColor(0x000000, 0);
        R.clear();
        R.render(S, mcam);
        fl.forEach(function (x) { x[0].visible = x[1]; });
        MT.value = L.mir.texture; MK.value = 1;
      }
      function render(cam, still, to) {
        if (!LENS) { LENS = lens(); }
        var L = LENS;
        R.getDrawingBufferSize(sz);
        sizeLens(sz.x, sz.y);
        if (!still) { L.n = 0; }
        if (still && L.n >= SUBS) { return false; }
        now = cam;
        see(cam);
        if (api.mirror !== false && (L.n === 0 || !still)) { mirror(cam); }
        if (L.n) { var i = L.n, x = halton(i, 2) - 0.5, y = halton(i, 3) - 0.5; cam.setViewOffset(L.w, L.h, x, y, L.w, L.h); }
        R.setRenderTarget(L.ms);
        R.setClearColor(0x000000, 0);
        R.clear();
        R.render(S, cam);
        if (L.n) { cam.clearViewOffset(); }
        var src = L.ms.texture;
        if (still) {
          L.add.uniforms.a.value = L.acc[0].texture; L.add.uniforms.b.value = src; L.add.uniforms.k.value = 1 / (L.n + 1);
          pass(L.add, L.acc[1]);
          L.acc.reverse();
          src = L.acc[0].texture;
          L.n++;
        }
        L.bright.uniforms.t.value = src; L.bright.uniforms.p.value.set(1 / L.w, 1 / L.h); pass(L.bright, L.b[0]);
        var bl = function (a, b, k) { L.blur.uniforms.t.value = a.texture; L.blur.uniforms.d.value.set(k / a.width, 0); pass(L.blur, b); L.blur.uniforms.t.value = b.texture; L.blur.uniforms.d.value.set(0, k / a.height); pass(L.blur, a); };
        bl(L.b[0], L.b[1], 1);
        L.blur.uniforms.t.value = L.b[0].texture; L.blur.uniforms.d.value.set(2 / L.b[0].width, 0); pass(L.blur, L.b[2]);
        bl(L.b[2], L.b[3], 1.3);
        if (still && L.n === 1) { try { L.meter.uniforms.t.value = src; L.meter.uniforms.x.value = api.expo; pass(L.meter, L.mt); goal = meter(L); } catch (e) { goal = 1; } }
        if (still) { gain = api.snap || L.n >= SUBS ? goal : gain + (goal - gain) * 0.2; }
        var u = L.out.uniforms;
        u.t.value = src; u.b0.value = L.b[0].texture; u.b1.value = L.b[2].texture; u.bg.value.copy(o.bg); u.x.value = api.expo * (api.evening ? Math.min(1, gain) : gain);
        pass(L.out, to || null);
        R.setRenderTarget(null);
        return L.n > 0 && L.n < SUBS;
      }
      function ready(cam) {
        var was = R.getRenderTarget();
        if (!LENS && half()) { LENS = lens(); }
        if (LENS) { R.setRenderTarget(LENS.ms); }
        R.compile(S, cam);
        R.setRenderTarget(was);
      }
      var gain = 1, goal = 1, mbuf = new Uint8Array(24 * 16 * 4);
      function meter(L) {
        R.readRenderTargetPixels(L.mt, 0, 0, 24, 16, mbuf);
        var v = [];
        for (var i = 0; i < 24 * 16; i++) { var x = i % 24, y = Math.floor(i / 24), q = mbuf[i * 4] / 255, n = x > 5 && x < 18 && y > 3 && y < 12 ? 2 : 1; while (n--) { v.push(q * q * 4); } }
        v.sort(function (a, b) { return a - b; });
        var hi = v[Math.floor(v.length * 0.88)], mid = v[Math.floor(v.length * 0.5)], g = 1;
        if (hi > K.mHi) { g = Math.max(0.6, K.mHi / hi, Math.min(1, K.mMid / Math.max(0.01, mid))); } else if (mid < K.mLow) { g = Math.min(1.5, K.mLow / Math.max(0.01, mid), K.mHi / Math.max(0.01, hi)); }
        api.metered = [Math.round(hi * 100) / 100, Math.round(mid * 100) / 100, Math.round(g * 100) / 100];
        return g;
      }
      function halton(i, b) { var f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
      function covers(b, q, o) {
        var ax = b[3] - b[0] < b[4] - b[1] ? 0 : 1, al = 1 - ax, up = o[ax] > (b[ax] + b[ax + 3]) / 2;
        var list = q.r.insts.filter(function (j) { return P.cab[j] && (!api.mind || api.mind.indexOf(j) >= 0); });
        if (o[2] < q.r.h && list.some(function (j) {
          var c = P.cab[j], off = up ? c.lo[ax] - b[ax + 3] : b[ax] - c.hi[ax];
          return off > -40 && off < 120 && Math.min(c.hi[al], b[al + 3]) - Math.max(c.lo[al], b[al]) > (c.hi[al] - c.lo[al]) / 2;
        })) { return false; }
        return list.some(function (j) {
          var c = P.cab[j], n = 0;
          for (var i = 0; i < 6; i++) {
            var s = [0.2, 0.5, 0.8][i % 3], along = Math.abs(c.fl[0]) > 0.7 ? 1 : 0, p = [(c.lo[0] + c.hi[0]) / 2, (c.lo[1] + c.hi[1]) / 2, c.lo[2] + (c.hi[2] - c.lo[2]) * (i < 3 ? 0.3 : 0.75)];
            p[along] = c.lo[along] + (c.hi[along] - c.lo[along]) * s;
            var t0 = 0, t1 = 1;
            for (var a = 0; a < 3 && t0 < t1; a++) {
              var e = p[a] - o[a];
              if (Math.abs(e) < 1e-6) { if (o[a] < b[a] || o[a] > b[a + 3]) { t1 = -1; } continue; }
              var x = (b[a] - o[a]) / e, y = (b[a + 3] - o[a]) / e;
              t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y));
            }
            if (t0 < t1 && ++n >= 3) { return true; }
          }
          return false;
        });
      }
      function see(cam) {
        rooms.forEach(function (q) {
          if (!api.walls) {
            q.sides.forEach(function (s, i) { s.visible = i === 4; });
            q.Q.wing.forEach(function (w) { w[0].visible = false; });
            q.Q.inner.forEach(function (w) { w.g.visible = false; });
            return;
          }
          if (q.Q.inner.length) {
            var eye = [cam.position.x * q.r.U[0] + cam.position.y * q.r.U[1], cam.position.x * q.r.F[0] + cam.position.y * q.r.F[1], cam.position.z];
            q.Q.inner.forEach(function (w) { w.g.visible = !!api.within || !covers(w.b, q, eye); });
          }
          var r = q.r, u = cam.position.x * r.U[0] + cam.position.y * r.U[1], v = cam.position.x * r.F[0] + cam.position.y * r.F[1];
          q.sides[0].visible = u > r.u0; q.sides[1].visible = u < r.u1; q.sides[2].visible = v > r.v0; q.sides[3].visible = v < r.v1; var beyond = [u <= r.u0, u >= r.u1, v <= r.v0, v >= r.v1], low = cam.position.z < r.h;
          q.Q.wing.forEach(function (w) { w[0].visible = low && beyond[w[1]] && r.on[w[1]] <= 1; }); q.sides[5].visible = cam.position.z < r.h;
        });
      }
      function outside(pts, bb, aspect) {
        var c = bb.getCenter(v3(0, 0, 0)), el = 0.62, th = Math.tan(fovAt(aspect) * Math.PI / 360), tw = th * aspect, r = 1500;
        for (var i = 0; i < 12; i++) {
          var a = i * Math.PI / 6, d = [Math.cos(el) * Math.cos(a), Math.cos(el) * Math.sin(a), Math.sin(el)], rt = [-Math.sin(a), Math.cos(a), 0];
          var up = [-Math.sin(el) * Math.cos(a), -Math.sin(el) * Math.sin(a), Math.cos(el)];
          pts.forEach(function (p) {
            var q = [p.x - c.x, p.y - c.y, p.z - c.z], z = q[0] * d[0] + q[1] * d[1] + q[2] * d[2];
            r = Math.max(r, Math.abs(q[0] * rt[0] + q[1] * rt[1]) / (tw * 0.94) + z, Math.abs(q[0] * up[0] + q[1] * up[1] + q[2] * up[2]) / (th * 0.9) + z);
          });
        }
        return { t: c, el: el, r: r };
      }
      function walkOut(cur, v, L, dt) {
        var ez = function (k) { return k * k * (3 - 2 * k); }, k0 = ez(L.k), o = v.out, d;
        L.k = Math.min(1, L.k + dt / 850);
        d = ez(L.k) - k0;
        cur.t.x += (o.t.x - v.t.x) * d; cur.t.y += (o.t.y - v.t.y) * d; cur.t.z += (o.t.z - v.t.z) * d;
        cur.r *= Math.exp(Math.log(o.r / v.r) * d);
        cur.el = Math.min(1.5, cur.el + Math.max(0, o.el - v.el) * d);
        return L.k < 1;
      }
      function viewFor(list, whole, ents, aspect, hero, fit) {
        var most1 = {}, k = Math.max(0, P.of[list[0]]);
        list.forEach(function (j) { var c = P.cab[j], q = P.of[j]; if (c && q >= 0) { most1[q] = (most1[q] || 0) + c.w * (c.wh[2] - c.wl[2]); if (most1[q] > (most1[k] || 0) * 1.001) { k = q; } } });
        var r = P.rooms[k], pts = [], f = [0, 0], v = v3(0, 0, 0);
        list.forEach(function (j) { if (ents[j] && P.of[j] === k) { pts.push.apply(pts, ents[j].pts); if (P.front[j]) { f[0] += P.front[j][0]; f[1] += P.front[j][1]; v.x += Math.sqrt(P.front[j][0] * P.front[j][0] + P.front[j][1] * P.front[j][1]); } } });
        if (!pts.length) { pts = ents.filter(Boolean)[0].pts; }
        if (!whole) {
          var zb = new THREE.Box3().setFromPoints(pts), zz = zb.min.z > 900 ? 780 : (zb.max.z < 1250 ? 1750 : 0);
          if (zz) { pts = pts.concat(pts.map(function (p) { return v3(p.x, p.y, zz); })); }
        }
        var bb = new THREE.Box3().setFromPoints(pts), c = bb.getCenter(v3(0, 0, 0)), fa = Math.atan2(r.F[1], r.F[0]), l = Math.sqrt(f[0] * f[0] + f[1] * f[1]);
        if (!whole && l > 0.5 * v.x && l > 1) { fa = Math.atan2(f[1], f[0]); }
        var F = [Math.cos(fa), Math.sin(fa)], U = [F[1], -F[0]], s = 1;                           // U: the viewer's right
        var cu = c.x * r.U[0] + c.y * r.U[1], cv = c.x * r.F[0] + c.y * r.F[1];
        var side = function (sg) { var x = cu + (U[0] * r.U[0] + U[1] * r.U[1]) * sg * 1500, y = cv + (U[0] * r.F[0] + U[1] * r.F[1]) * sg * 1500; return Math.min(x - r.b0[0], r.b1[0] - x) < 0 || Math.min(y - r.v0, r.v1 - y) < 0 ? 0 : 1; };
        if (whole) { s = r.on[0] > 1 && r.on[1] < 1 ? 1 : (r.on[1] > 1 && r.on[0] < 1 ? -1 : (r.winSide === 0 ? 1 : -1)); } else { s = side(1) >= side(-1) ? 1 : -1; if (r.on[0] > 1 !== r.on[1] > 1 && Math.abs(F[0] * r.F[0] + F[1] * r.F[1]) > 0.9) { s = r.on[0] > 1 ? 1 : -1; } }
        var turn = (whole ? (r.on[0] > 1 || r.on[1] > 1 ? 24 : 16) : 17) * Math.PI / 180, az = fa - s * turn, el = 0.05, tmp = new THREE.PerspectiveCamera(fovAt(aspect), aspect, 20, 400000), d = v3(0, 0, 0), rr = 5000, t = c;
        tmp.up.set(0, 0, 1);
        var stand1 = function (az) {
          for (var i = 0; i < 3; i++) {
            d.set(Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el));
            t = fit(tmp, pts, d, whole ? 0.92 : 0.78);
            rr = tmp.position.distanceTo(t);
            el = Math.min(0.5, Math.max(0.035, Math.asin(Math.max(-0.2, Math.min(0.6, (1480 - t.z) / rr)))));
          }
        };
        stand1(az);
        var loc = function (x, y, z) { return [x * r.U[0] + y * r.U[1], x * r.F[0] + y * r.F[1], z]; }, bl = r.stubs.map(function (b) { return { b: b, i: -1 }; });
        (D._xb || []).forEach(function (b) { var p = loc(b[0], b[1], b[2]), q = loc(b[3], b[4], b[5]); bl.push({ b: [Math.min(p[0], q[0]), Math.min(p[1], q[1]), p[2], Math.max(p[0], q[0]), Math.max(p[1], q[1]), q[2]], i: -1 }); });
        r.insts.forEach(function (j) { var c = P.cab[j]; if (c) { bl.push({ b: [c.lo[0], c.lo[1], c.lo[2], c.hi[0], c.hi[1], c.hi[2]], i: j }); } });
        var tg = [];
        list.forEach(function (j) {
          var c = P.cab[j];
          if (!c || !c.fronts || P.of[j] !== k) { return; }
          [[0.5, 0.5], [0.15, 0.25], [0.85, 0.25], [0.15, 0.8], [0.85, 0.8]].forEach(function (q) {
            var x = Math.abs(c.fl[0]) > 0.7 ? (c.fl[0] > 0 ? c.hi[0] : c.lo[0]) + c.fl[0] * 6 : c.lo[0] + (c.hi[0] - c.lo[0]) * q[0], y = Math.abs(c.fl[1]) > 0.7 ? (c.fl[1] > 0 ? c.hi[1] : c.lo[1]) + c.fl[1] * 6 : c.lo[1] + (c.hi[1] - c.lo[1]) * q[0];
            tg.push({ p: [x, y, c.lo[2] + (c.hi[2] - c.lo[2]) * q[1]], f: c.fl, w: c.w * (c.hi[2] - c.lo[2]), i: j });
          });
        });
        (C.rooms[k].ext || []).forEach(function (x) { bl.push(x); });
        var half1 = Math.tan(tmp.fov * Math.PI / 360), all = tg.reduce(function (a, g) { return a + g.w; }, 0);
        var free = function (o) {
          return o[0] > r.u0 + 220 - (r.step ? r.step[0] : 0) && o[0] < r.u1 - 220 + (r.step ? r.step[1] : 0) && o[1] > r.v0 + 220 && o[1] < r.v1 - 120 + (r.past || 0) && !bl.some(function (x) { var b = x.b, m = 260; return o[0] > b[0] - m && o[0] < b[3] + m && o[1] > b[1] - m && o[1] < b[4] + m && o[2] > b[2] - m && o[2] < b[5] + m; });
        };
        var shows = function (o, c) {
          var h = [c[0] - o[0], c[1] - o[1], c[2] - o[2]], hl = Math.sqrt(h[0] * h[0] + h[1] * h[1] + h[2] * h[2]) || 1, rl = Math.sqrt(h[0] * h[0] + h[1] * h[1]) || 1, rt = [h[1] / rl, -h[0] / rl], sum = 0;
          h = h.map(function (x) { return x / hl; });
          var up = [-h[2] * h[0] / (rl / hl), -h[2] * h[1] / (rl / hl), rl / hl];
          tg.forEach(function (g) {
            var e = [g.p[0] - o[0], g.p[1] - o[1], g.p[2] - o[2]], ln = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]), dt = -(e[0] * g.f[0] + e[1] * g.f[1]) / ln, z = e[0] * h[0] + e[1] * h[1] + e[2] * h[2];
            if (dt < 0.05 || z < 200) { return; }
            if (Math.abs(e[0] * rt[0] + e[1] * rt[1]) > z * half1 * aspect * 1.02 || Math.abs(e[0] * up[0] + e[1] * up[1] + e[2] * up[2]) > z * half1 * 1.02) { return; }
            for (var n = 0; n < bl.length; n++) {
              var b = bl[n].b, t0 = 0, t1 = 0.999, a;
              if (bl[n].i === g.i) { continue; }
              for (a = 0; a < 3 && t0 < t1; a++) {
                var lo = b[a] + 12, hi = b[a + 3] - 12;
                if (lo >= hi) { t1 = -1; break; }
                if (Math.abs(e[a]) < 1e-6) { if (o[a] < lo || o[a] > hi) { t1 = -1; } continue; }
                var p = (lo - o[a]) / e[a], q = (hi - o[a]) / e[a];
                t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
              }
              if (t0 < t1) { return; }
            }
            sum += g.w * Math.sqrt(dt);
          });
          return sum;
        };
        var close = function (o, c) {
          var h = [c[0] - o[0], c[1] - o[1], c[2] - o[2]], hl = Math.sqrt(h[0] * h[0] + h[1] * h[1] + h[2] * h[2]) || 1, rl = Math.sqrt(h[0] * h[0] + h[1] * h[1]) || 1, rt = [h[1] / rl, -h[0] / rl], n = 0, all = 0;
          for (var i = -6; i <= 6; i++) {
            for (var j = -2; j <= 2; j++) {
              var e = [0, 1, 2].map(function (a) { return h[a] / hl + (a < 2 ? rt[a] * half1 * aspect * i / 6.4 : half1 * j / 2.7); }), el1 = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]);
              all++;
              var hit = 1e9, plain = false, low = false;
              bl.forEach(function (x) {
                var t0 = 0, t1 = (whole ? 3600 : 2200) / el1, ax = 2;
                for (var a = 0; a < 3 && t0 < t1; a++) {
                  if (Math.abs(e[a]) < 1e-6) { if (o[a] < x.b[a] || o[a] > x.b[a + 3]) { t1 = -1; } continue; }
                  var p = (x.b[a] - o[a]) / e[a], q = (x.b[a + 3] - o[a]) / e[a];
                  if (Math.min(p, q) > t0) { t0 = Math.min(p, q); ax = a; }
                  t1 = Math.min(t1, Math.max(p, q));
                }
                if (t0 < t1 && t0 < hit) { var c = x.i < 0 ? null : P.cab[x.i]; hit = t0; low = x.b[5] < Math.min(1250, o[2] - 200); plain = !(c && c.fronts && ax < 2 && c.fl[ax] * e[ax] < -0.05 * Math.abs(e[ax])); }
              });
              var bare = Math.min(e[0] > 1e-6 ? (r.u1 - o[0]) / e[0] : (e[0] < -1e-6 ? (r.u0 - o[0]) / e[0] : 1e9), e[1] > 1e-6 ? (r.v1 - o[1]) / e[1] : (e[1] < -1e-6 ? (r.v0 - o[1]) / e[1] : 1e9));
              if (hit < 1e9 ? !low && (plain || hit * el1 < 950) : bare * el1 < (whole ? 2600 : 1600)) { n++; }
            }
          }
          return n / all;
        };
        if (tg.length) {
          var tries = [];
          [[s, 1], [s, 1.5], [-s, 1], [s, 0.4], [s, 2.1], [-s, 1.5], [-s, 2.1], [s, 2.8], [-s, 2.8]].forEach(function (q) {
            var a = fa - q[0] * q[1] * turn; stand1(a);
            var c1 = loc(t.x, t.y, t.z), full = rr, e1 = el, x = [Math.cos(e1) * Math.cos(a), Math.cos(e1) * Math.sin(a), Math.sin(e1)];
            for (var m = 1; m > 0.42; m -= 0.06) {
              var o = loc(t.x + full * m * x[0], t.y + full * m * x[1], t.z + full * m * x[2]);
              if (free(o)) { tries.push({ az: a, el: e1, r: full * m, t: t.clone(), n: shows(o, c1) * (m > 0.99 ? 1 : 0.97) * (1 - 0.8 * close(o, c1)) }); break; }
            }
          });
          var pick = function () { var most = tries.reduce(function (a, b) { return Math.max(a, b.n); }, 0); return tries.filter(function (q) { return q.n >= most * 0.9; })[0]; }, one = pick();
          if (!one || one.n < all * 0.45) {
            var look = [0, 0, 0], sw = 0, zc = 0;
            tg.forEach(function (g) { look[0] += g.p[0] * g.w; look[1] += g.p[1] * g.w; zc += g.p[2] * g.w; sw += g.w; });
            look = [look[0] / sw, look[1] / sw]; zc = Math.min(1350, zc / sw);
            var su = [], sv = [], q6;
            var gu0 = r.u0 - (r.step ? r.step[0] : 0) + 260, gu1 = r.u1 + (r.step ? r.step[1] : 0) - 260, gv1 = r.v1 + (r.past || 0) - 260;
            for (q6 = 0; q6 < 7; q6++) { su.push(gu0 + (gu1 - gu0) * q6 / 6); sv.push(r.v0 + 260 + (gv1 - r.v0 - 260) * q6 / 6); }
            bl.forEach(function (x) { bl.forEach(function (y) {
              var gu = y.b[0] - x.b[3], gv = y.b[1] - x.b[4], pu = Math.round((y.b[0] + x.b[3]) / 2), pv = Math.round((y.b[1] + x.b[4]) / 2);
              if (gu > 560 && gu < 2200 && su.length < 14 && !su.some(function (q) { return Math.abs(q - pu) < 90; })) { su.push(pu); }
              if (gv > 560 && gv < 2200 && sv.length < 14 && !sv.some(function (q) { return Math.abs(q - pv) < 90; })) { sv.push(pv); }
            }); });
            var top2 = 0;
            for (var iu = 0; iu < su.length; iu++) {
              for (var iv = 0; iv < sv.length; iv++) {
                var o2 = [su[iu], sv[iv], 1480];
                if (!free(o2)) { continue; }
                for (var ia = 0; ia < 12; ia++) {
                  var an = ia * Math.PI / 6, c2 = [o2[0] + Math.cos(an) * 2200, o2[1] + Math.sin(an) * 2200, zc];
                  if (!whole && (look[0] - o2[0]) * Math.cos(an) + (look[1] - o2[1]) * Math.sin(an) < 0) { continue; }
                  var n2 = shows(o2, c2);
                  if (n2 > top2) { n2 *= 1 - 0.8 * close(o2, c2); } else { n2 = 0; }
                  if (n2 > top2) {
                    top2 = n2;
                    var wx = r.U[0] * c2[0] + r.F[0] * c2[1], wy = r.U[1] * c2[0] + r.F[1] * c2[1], bx1 = r.U[0] * o2[0] + r.F[0] * o2[1] - wx, by1 = r.U[1] * o2[0] + r.F[1] * o2[1] - wy, bz1 = o2[2] - zc, rx = Math.sqrt(bx1 * bx1 + by1 * by1 + bz1 * bz1);
                    tries.push({ az: Math.atan2(by1, bx1), el: Math.asin(bz1 / rx), r: rx, t: v3(wx, wy, zc), n: n2 * 0.94, walk: 1 });
                  }
                }
              }
            }
            var best = tries.reduce(function (a, b) { return !a || b.n > a.n * 1.0001 ? b : a; }, null);
            if (best && (!one || best.n > one.n * 1.15)) { one = best; }
          }
          if (one) { return { t: one.t, az: one.az, el: one.el, r: one.r, out: one.walk ? outside(pts, bb, aspect) : null }; }
          stand1(az);
        }
        return { t: t.clone(), az: az, el: el, r: rr };
      }
      var api = { C: C, viewFor: viewFor, walkOut: walkOut, rooms: rooms, wear: wear, light: light, ready: ready, reflect: reflect, render: render, see: see, expo: K.lift, walls: true, mind: null, mirror: true, evening: false, half: half, mats: mats,
        fresh: function () { if (LENS) { LENS.n = 0; } },
        bare: function (on) { ONE.value = on ? 3 : 1; }, gone: gone, melt: melt,
        eve: function (k) { uE.value = api.evening ? k : 0; rooms.forEach(function (q) { (q.Q.sky || []).forEach(function (m) { m.material.color.setScalar(m.userData.sky * (1 - 0.985 * k)); }); }); },
        show: function (set) { rooms.forEach(function (q, k) { q.g.visible = !set || !!set[k]; }); },
        bake: function (opt, done) { bake(D, C, opt || {}, done); } };
      return api;
    }
    function meanOf(tex) {
      try {
        var c = document.createElement("canvas"), n = 16, s = [0, 0, 0], g;
        c.width = c.height = n;
        g = c.getContext("2d");
        g.drawImage(tex.image, 0, 0, n, n);
        var d = g.getImageData(0, 0, n, n).data;
        for (var i = 0; i < n * n; i++) { for (var k = 0; k < 3; k++) { var v = d[i * 4 + k] / 255; s[k] += v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); } }
        return s.map(function (x) { return x / (n * n); });
      } catch (e) { return [0.6, 0.6, 0.6]; }
    }
    return { dress: dress, cookers: cookers, squared: squared, fovAt: fovAt, stand: stand, meanOf: meanOf, K: K, plan: plan, layOut: layOut, collect: collect, atlas: atlas, uvAt: uvAt, bake: bake, unpackKinds: unpackKinds, boxFaces: boxFaces, shellFace: shellFace, lin: lin, KERNEL: KERNEL };
  };
}());
