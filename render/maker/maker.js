/* The room maker: a design that is open in today's live 3D -> a room for the live render, its light learned by day and by
   evening, and its first picture. Runs in a hidden browser on a PC with a graphics chip; the page around it says where the
   design comes from and where the files go:
     KK_MAKE = { data: url, put: url (+ &r=<room>&f=<file>), done: url, k: which room, max: how many }
   One room a page: the next room is the same page again, with the graphics chip's memory given back in between. */
(function () {
  'use strict';
  var C = window.KK_MAKE, t0 = performance.now(), log = [], MAX_S = C.maxS || 900;
  C.log = log;
  function L(s) { log.push(((performance.now() - t0) / 1000).toFixed(1) + ' s ' + s); }
  function post(u, body, type) {
    var go = function (n) { return fetch(u, { method: 'POST', body: body, headers: { 'content-type': type } }).then(function (r) { if (!r.ok) { throw new Error(r.status + ' ' + u.replace(/k=[^&]+/, 'k=')); } return r.json(); }).catch(function (e) { if (n < 3 && !/^4/.test(e.message)) { return new Promise(function (ok) { setTimeout(ok, 2500 * (n + 1)); }).then(function () { return go(n + 1); }); } throw e; }); };
    return go(0);
  }
  var say = function (o) { o.sha = C.sha || ''; o.log = log; o.gpu = C.gpu || ''; return post(C.done, JSON.stringify(o), 'application/json'); };
  var gz = async function (u) { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); };
  var pause = function (ms) { return new Promise(function (r) { setTimeout(r, ms || 0); }); };
  var nz = function (a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cr = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  function cam(c) { var f = nz([c[3] - c[0], c[4] - c[1], c[5] - c[2]]), x = nz(cr(f, [0, 0, 1])); return { eye: c.slice(0, 3), fw: f, rt: x, up: cr(x, f), tan: 18 / c[6], shift: c[7] || 0, lens: 0.0015, focus: Math.hypot(c[3] - c[0], c[4] - c[1], c[5] - c[2]) }; }
  var NAME = { kitchen: 'Kitchen', bed: 'Bedroom', closet: 'Walk-in closet', sofa: 'Living room' }, WHO = { kitchen: 'Your kitchen', bed: 'Your bedroom', closet: 'Your closet', sofa: 'Your living room' };
  var NEAR = ['Whole room', 'From the other side', 'Closer'];

  // A ROOM WITH LITTLE WINDOW (a designer's own walls: one small window, often beside the cabinets and facing the viewer): what
  // a photographer does -- soft daylight from the open side behind the viewer, as much of it as the windows are short of
  function light(r) {
    var W = (r.u1 - r.u0) / 1000, V = (r.v1 - r.v0) / 1000, has = 0;
    (r.win = r.win || []).forEach(function (w) { w.n = 1; has += (w.a1 - w.a0) * (w.b1 - w.b0) / 1e6 * (w.side === 2 ? 0.2 : 1); });      // (n: a white door stays white in it)
    var short = 1 - has / Math.max(3, Math.min(5.5, W * V * 0.17));
    if (short < 0.15 || r.win.length > 2) { return 'windows ' + has.toFixed(1) + ' m2'; }
    var e = Math.round(80 * short * Math.max(0.8, Math.min(1.5, Math.sqrt(W * V / 23)))) / 10, m = Math.min(350, W * 100);
    r.win.push({ side: 3, a0: r.u0 + m, a1: r.u1 - m, b0: 350, b1: Math.min(r.h - 300, 2350), sun: 0, e: e });
    return 'windows ' + has.toFixed(1) + ' m2, soft light ' + e + ' from behind';
  }

  async function chip() {
    var g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info');
    C.gpu = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : g ? 'webgl2' : 'none';
    var x = g && g.getExtension('WEBGL_lose_context');
    if (!g || !g.getExtension('EXT_color_buffer_float')) { throw new Error('this PC has no graphics chip for it (' + C.gpu + ')'); }
    if (x) { x.loseContext(); }
    if (/swiftshader|basic render|llvmpipe|software/i.test(C.gpu)) { throw new Error('this PC draws without a graphics chip (' + C.gpu + ')'); }
  }

  async function make() {
    await chip(); L(C.gpu);
    var got = await fetch(C.data).then(function (r) { if (!r.ok) { throw new Error('design ' + r.status); } return r.json(); }), d = got.d, sha = C.sha = got.sha || '', R3 = d.room3, made = [];
    try { made = JSON.parse(sessionStorage.getItem('made') || '[]'); } catch (e) { made = []; }
    if (!C.k) { made = []; } else if (made.length !== C.k || made[0].sha !== sha) { throw new Error('the design was changed meanwhile'); }
    if (!R3) { throw new Error('this design was sent without its lit room'); }
    d.scan = await fetch(C.scan).then(function (r) { return r.json(); }); L('design read');
    // a line drawn above the floor comes down before the design is opened: then it is dressed as a kitchen (worktop, sink, hob)
    (d.lines || []).forEach(function (l, k) {
      var lo = 1e9, hi = -1e9; l.forEach(function (i) { var t = d.insts[i], P = t && (t.p || (d.insts[t.s] || {}).p), M = t && t.m; if (!P || !M) { return; } P.forEach(function (b) { for (var c = 0; c < 8; c++) { var z = M[2] * b[c & 1 ? 3 : 0] + M[6] * b[c & 2 ? 4 : 1] + M[10] * b[c & 4 ? 5 : 2] + M[14]; lo = Math.min(lo, z); hi = Math.max(hi, z); } }); });
      if (lo > 5 && lo < 700 && (/kitch|pantry/i.test((d.names || [])[k] || '') || hi - lo > 1900)) { l.forEach(function (i) { d.insts[i].m = d.insts[i].m.slice(); d.insts[i].m[14] -= lo; }); L('line ' + k + ' came down ' + Math.round(lo) + ' mm'); }
    });
    var st = document.getElementById('s'), a = await new Promise(function (ok, no) { KKStory3D.live({ data: d, roomBake: 1, reduced: true, bg: '#e9e2d5', onTick: function () {}, onOpen: function () {} }, function (x, e) { if (x) { ok(x); } else { no(new Error('story ' + e)); } }); });
    a.attach(st, '#e9e2d5'); a.visible(true); a.view(-1, true);
    if (!a.room || !a.rplan || !a.rplan.rooms) { throw new Error('this design has no room of its own'); }
    await new Promise(function (ok) { a.room.light(R3, function () { a.view(-1, true); if (a.skip) { a.skip(); } ok(); }); }); await pause(400); L('room dressed');
    var seen = {}, nv = (d.views || []).length;
    for (var vi = -1; vi < nv; vi++) { a.view(vi, true); if (a.skip) { a.skip(); } var wh = DIRECT.which(a); if (!seen[wh.room] || wh.boards > seen[wh.room][1]) { seen[wh.room] = [vi, wh.boards]; } }
    // the fullest room first, four of them at most
    var want = Object.keys(seen).filter(function (k) { return seen[k][1] > 8; }).sort(function (x, y) { return seen[y][1] - seen[x][1]; }).slice(0, C.max || 4), n = want.length || 1, pick = want[C.k] || Object.keys(seen)[0];
    a.view(seen[pick][0], true); if (a.skip) { a.skip(); } await pause(300); L('rooms ' + JSON.stringify(seen) + ', now ' + pick);
    var R = DIRECT.from(a), rb = R.D.rooms[0], cnt = {};
    d.insts.forEach(function (t, i) { var u = t.m[12] * rb.U[0] + t.m[13] * rb.U[1], v = t.m[12] * rb.F[0] + t.m[13] * rb.F[1]; if (u < rb.u0 - 60 || u > rb.u1 + 60 || v < rb.v0 - 60 || v > rb.v1 + 60) { return; } (d.lines || []).forEach(function (l, k) { if (l.indexOf(i) >= 0) { cnt[k] = (cnt[k] || 0) + 1; } }); });
    var nm = String((d.names || [])[Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x]; })[0]] || ''), hint = /kitch|pantry|coffee|bar\b/i.test(nm) ? 'kitchen' : /bed|master|guest|kid/i.test(nm) ? 'bed' : /tv|living|salon|lounge/i.test(nm) ? 'sofa' : /closet|dress|wardrob/i.test(nm) ? 'closet' : '';
    L('it is ' + (hint || '?') + ', lowered ' + DIRECT.ground(R, hint === 'kitchen') + ' mm, blank boards out ' + DIRECT.clean(R));
    L(light(rb));
    if (hint === 'kitchen' || hint === 'sofa') { R.D.kind = hint; } else if (hint) { R.D.hint = hint; }
    var rz = await DIRECT.pack(R); a.visible(false); try { if (a.free) { a.free(); } } catch (e) { /* gone already */ } st.remove();
    var O = { sy: .6, sz: .34, sun: 9.5, sky: 19, cell: .075 }, T = await PT.room(await new Response(new Blob([rz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); REFINE(T.D);
    var ph = PHOTO(PT.scene(T.D, T.im, O), { aspect: .625 }).slice(0, 3); T.D.views = ph.map(function (q) { return q.v; });
    STAGE(T.D, T.im, { views: T.D.views }); var S = PT.scene(T.D, T.im, O), side = STAGE.side(S, T.D);
    R.D.views = T.D.views; R.D.names = ph.map(function (q) { return q.name; }); R.D.kind = T.D.kind; R.D.side = side; rz = await DIRECT.pack(R);
    L('room ' + Math.round(rz.length / 1024) + ' KB, ' + S.n + ' triangles');
    var cv = document.getElementById('c'); cv.width = 1200; cv.height = 760;
    var A = PT.start(cv, S, { eye: [3, -4, 1.35], fw: [0, 1, 0], rt: [1, 0, 0], up: [0, 0, 1], tan: .7, shift: 0, led: .42, ledE: 1, spotE: 4.5, ex: .46 }), li = [], steps = (C.learn || '16,30,60,240').split(',').map(Number);
    var late = function () { if ((performance.now() - t0) / 1000 > MAX_S) { throw new Error('too slow on this PC: ' + Math.round((performance.now() - t0) / 1000) + ' s'); } };
    var learn = async function () { A.learnStart(steps.slice()); while (A.learnTick(C.slice || 80) < 1) { late(); await pause(C.rest === undefined ? 20 : C.rest); } return A.light(); };
    for (var m = 0; m < 2; m++) {
      A.mood(m); var h = await learn();
      if (S.doors && S.doors.length) { A.doors(S.doors.map(function (q, i) { return [i, 1]; }), true); var ho = await learn(); A.doors(S.doors.map(function (q, i) { return [i, 0]; }), true); h = PT.join(S, h, ho); }
      li.push(h); L((m ? 'evening' : 'day') + ' light learned');
    }
    // its first picture, cleaned when this browser can
    var v = cam((T.D.views[0].concat([0])).slice(0, 8)); v.led = .42; v.ledE = 1; v.spotE = 4.5; v.ex = .46;
    A.mood(0); A.lightSet(li[0]); A.see(v, .46, 190, .1, 3); A.cam(cam((T.D.views[0].concat([0])).slice(0, 8)));
    var N = navigator.gpu ? 24 : 48; while (A.n() < N) { A.tick(C.slice || 80); late(); await pause(C.rest === undefined ? 20 : C.rest); } A.show();
    if (navigator.gpu) { try { var M = await import(C.engine + 'oidn.js'), dn = await M.loadDenoiser(C.engine + 'clean.tza', { hdr: true }), im = A.pull(), q = await dn.denoise(im, {}); A.put(q.output, im.albedo); } catch (e) { A.show(); L('no last polish: ' + String(e).slice(0, 120)); } }
    var jpg = await new Promise(function (f) { cv.toBlob(f, 'image/jpeg', .88); }); L('picture ' + Math.round(jpg.size / 1024) + ' KB, gl ' + cv.getContext('webgl2').getError());
    // the room, its two lights and its picture go up as one file: four lengths, then the four one after another
    var id = 'r' + C.k, four = [rz, await gz(new Uint8Array(li[0].buffer)), await gz(new Uint8Array(li[1].buffer)), jpg], len = new Uint32Array(four.map(function (f) { return f.byteLength || f.size; }));
    await post(C.put + '&r=' + id + '&s=' + sha, new Blob([len].concat(four)), 'application/octet-stream');
    var kind = R.D.hint || R.D.kind || '', vs = T.D.views.map(function (q, i) { var s = R.D.names[i] || NEAR[i]; return [s[0].toUpperCase() + s.slice(1)].concat(q.concat([0]).slice(0, 8).map(function (x) { return Math.round(x * 1000) / 1000; })); });
    if (side && side.v) { vs.push([side.name || 'The room'].concat(side.v.concat([0]).slice(0, 8).map(function (x) { return Math.round(x * 1000) / 1000; }), [1])); }
    L('sent');
    // every room made so far goes with it: the list on the link is always whole
    made.push({ sha: sha, k: id, n: NAME[kind] || 'Room', who: WHO[kind] || 'Your room', kind: kind, free: 1, v: vs, m: ph.length ? ph[0].marks : 0 }); try { sessionStorage.setItem('made', JSON.stringify(made)); } catch (e) { /* the first room alone, then */ }
    // the client opens on the room whose first picture shows most of it: a tight corner of the biggest kitchen says less than a whole small one
    var show = made.map(function (q) { var o = {}; Object.keys(q).forEach(function (k) { if (k !== 'm') { o[k] = q[k]; } }); return o; }), top = 0; made.forEach(function (q, i) { if (q.m > made[top].m * (top ? 1 : 1.4)) { top = i; } }); show.unshift(show.splice(top, 1)[0]); L('overview ' + made.map(function (q) { return q.k + ' ' + q.m; }).join(', '));
    var ans = await say({ rooms: show, left: n - C.k - 1 });
    return ans && ans.next && C.k + 1 < n;
  }
  make().then(function (more) {
    if (more) { location.replace(location.href.replace(/&n=\d+/, '') + '&n=' + (C.k + 1)); return; }
    document.title = 'made'; window.__made = 1; console.log('KKMAKER-END made ' + (C.k + 1));
  }).catch(function (e) { L('ERR ' + String(e && e.stack || e).slice(0, 700)); var end = function () { document.title = 'not made'; window.__made = -1; console.log('KKMAKER-END not made: ' + String(e && e.message || e).slice(0, 200)); }; say({ err: String(e && e.message || e).slice(0, 300) }).then(end, end); });
})();
