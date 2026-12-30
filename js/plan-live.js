/* kleverkuche.com "Plan your room": the visitor's own room in the proforma's live 3D. A change is shown at once by the quick
   3D (rooms3d.js); as soon as the visitor pauses, the same plan is built from the plugin's own boards (rooms/kinds.json, made
   by tools/build_showroom.py), its light is worked out right here in the visitor's browser by a few helpers (story_room.js:
   the proforma's own light, with fewer rays), and the lit room fades in over the quick one. Nothing waits for it: a phone
   that cannot do it simply keeps the quick 3D. */
(function () {
  'use strict';
  window.KKPLAN_LIVE = { init: init };
  var TR = window.T || function (s) { return s; }, V = window.KK_V || {};
  var SHINE = { matt: 0.44, gloss: 0.12, wood: 0.5, stone: 0.4, linen: 0.6, mdf: 0.5 };
  var BG = '#e9e2d5';
  // what each room is called to the engine (it dresses a room by its name) and what lies on its floor
  var ROOM = { kitchen: ['Kitchen', 'tiles'], wardrobe: ['Wardrobe'], closet: ['Walk in closet'], tv: ['TV unit'], laundry: ['Laundry', 'tiles'], shelf: ['Open shelves'] };

  function init(root, opts) {
    var base = opts.base || '', quick = opts.quick, slot = root.querySelector('.r-slot');
    if (!slot || !quick || !window.Worker || !window.Promise) return null;
    var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var small = Math.min(innerWidth, innerHeight) < 700, cores = navigator.hardwareConcurrency || 4;
    var plan = null, live = null, shown = false, token = 0, tmr = null, job = null, inside = false, seen = true, held = false, hole = null, bad = 0, keep = null, shape = '', picked = -1, first = true;
    function ver(p) { return base + p + (V[p] ? '?v=' + V[p] : ''); }
    function q(s) { return root.querySelector(s); }

    // ---- the engine and its files, once, after the quick 3D stands
    var need = null;
    function script(p) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = ver(p); s.onload = ok; s.onerror = no; document.body.appendChild(s); }); }
    function json(p) { return fetch(ver(p)).then(function (r) { if (!r.ok) throw new Error(p); return r.json(); }); }
    function engine() {
      if (!need) {
        need = Promise.all([json('rooms/kinds.json'), json('work/scan.json'), json('rooms/colours.json'),
          script('js/story_room.js').then(function () { return script('js/story_walk.js'); }).then(function () { return script('js/story3d.js'); })]);
        need.catch(function () { need = null; });
      }
      return need;
    }

    // ---- the boards' colours (the same pictures as the home page's showroom)
    var pics = {}, plain = {}, size = {};
    function url(c) {
      if (c.tile) return ver('img/tex/' + c.code + '.jpg');
      if (!plain[c.code]) { var k = document.createElement('canvas'); k.width = k.height = 8; var g = k.getContext('2d'); g.fillStyle = c.hex; g.fillRect(0, 0, 8, 8); plain[c.code] = k.toDataURL(); }
      return plain[c.code];
    }
    function pic(c, then) {
      if (pics[c.code]) { then(pics[c.code]); return; }
      var im = new Image(); im.onload = function () { pics[c.code] = im; then(im); }; im.src = url(c);
    }
    function paint(a, s, code) {
      var c = opts.colours[code], z = size[code] || [600, 'x']; if (!c || !a) return;
      pic(c, function (im) {
        if (a.over || plan.cols[s] !== code) return;
        var T = window.THREE, t = new T.Texture(im), k = 600 / (z[0] || 600);
        t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.matrixAutoUpdate = false;
        if (z[1] === 'y') t.matrix.set(0, k, 0, k, 0, 0, 0, 0, 1); else t.matrix.set(k, 0, 0, 0, k, 0, 0, 0, 1);
        t.needsUpdate = true; a.look(s, t, SHINE[c.finish] || 0.44);
        if (a.tex[s]) a.tex[s].dispose(); a.tex[s] = t;
      });
    }

    // ---- the plan as the engine takes a room
    function room(kinds, scans) {
      var all = plan.room.cabs.map(function (c, i) { return i; }), r = ROOM[plan.key] || ROOM.shelf;
      var insts = plan.room.cabs.map(function (c, i) {
        var p = kinds[c.key]; if (!p) throw new Error('no boards: ' + c.key);
        if (c.type === 'wall' && r[1]) p = p.concat([[25, 20, -7, c.w - 25, 36, -1, '#ff9a32', 'led', '', '', 0, '', '', 'LED under', '', '', -1]]);
        var it = { m: c.m, p: p, n: i + 1 };
        if (/^Base Sink/.test(c.name)) it.k = ['sink'];
        return it;
      });
      // a TV run wears one top over all its units, as it is delivered (shown for the look, like a kitchen's worktop)
      if (plan.key === 'tv') {
        var x0 = 1e9, x1 = -1e9, up = 0, deep = 0;
        plan.room.cabs.forEach(function (c) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x + c.w); kinds[c.key].forEach(function (b) { if (b[7] === 'carcass' || b[7] === 'back') { up = Math.max(up, b[5]); deep = Math.max(deep, b[4]); } }); });
        var f = insts[0], u = plan.room.cabs[0].x;
        f.p = f.p.concat([[x0 - u, -18, up, x1 - u, deep, up + 18, '#cccccc', 'carcass', '', '', 0, 'A', '', 'TV Top', 'matt', '', -1]]);
      }
      var tiles = {}; ['A', 'B'].forEach(function (s) { tiles[s] = { u: url(opts.colours[plan.cols[s]]), mm: 600, g: 'x' }; });
      var at = { art: 1, led: 1 }; if (r[1]) at.floor = r[1];
      return { insts: insts, tiles: tiles, walls: [], views: [{ id: 'hero', kind: 'persp', show: all, walls: [], dir: [0.38, -0.86, 0.34] }, { id: 'line0', kind: 'persp', show: all, walls: [], dir: [0.38, -0.86, 0.34] }],
               lines: [all], order: all, amounts: [0], total: 0, names: [r[0]], atelier: at, scan: scans };
    }

    // ---- one lit room at a time; the one before hands its WebGL back
    function kill(a) {
      if (!a || a.over) return;
      a.over = true; if (window.__kk3d === a) window.__kk3d = null;
      try { a.visible(false); } catch (e) {}
      var c = a.canvas;
      try { var gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'), x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {}
      if (a.host && a.host.parentNode) a.host.parentNode.removeChild(a.host);
    }
    function stop() {
      token++; clearTimeout(tmr);
      if (job) { try { if (job.o && job.o.crew) job.o.crew.end(); } catch (e) {} if (job.a !== live) kill(job.a); clearTimeout(job.late); job = null; }
      say('');
    }
    function say(t) { var c = q('#rLit'); if (c) { c.textContent = t ? TR(t) : ''; c.hidden = !t; } }
    function hide() {
      if (!shown) return;
      keep = live && live.stay ? live.stay() : null; if (keep && !keep.touched) keep = null;
      shown = false; quick.hold(false); slot.classList.remove('on');
      var old = live; live = null; try { old.visible(false); } catch (e) {} setTimeout(function () { kill(old); }, 380);     // (its last picture fades)
      labels();
    }
    function fail(why) { bad++; if (window.console) console.warn('plan 3D', why); stop(); window.__lit = { ready: false, why: String(why) }; }
    function make() {
      if (!plan || bad > 2 || !plan.room.cabs.length) return;
      if (held || !seen || document.hidden) { tmr = setTimeout(make, 350); return; }     // (never under a finger)
      var my = token, t0 = performance.now(), it = job = { late: 0 };
      say('Lighting your room…');
      it.late = setTimeout(function () { if (my === token) fail('too slow'); }, 60000);
      engine().then(function (got) {
        if (my !== token) return;
        got[2].colours.forEach(function (c) { size[c[0]] = [c[4], c[5]]; });
        window.KK_EVE = plan.key === 'closet' ? 0.4 : 0.55; window.KK_DAY = plan.room.wallSegs.length > 2 ? 1.35 : 1.12;     // (cabinets on three walls: less daylight comes in)
        window.KKStory3D.live({ data: room(got[0], got[1]), roomBake: 1, noEnv: 1, reduced: reduced, leaf: true, bg: BG, onTick: function () {}, onOpen: labels,
          wheel: function () { return inside; }, onUser: function () { if (opts.onUser) opts.onUser(); }, onTap: function (i) { if (opts.onPick) opts.onPick(i); },
          onLost: function () { if (live && live === it.a) { hide(); } else if (my === token) { fail('graphics lost'); } } }, function (a, err) {
          if (my !== token) { kill(a); return; }
          if (!a || !a.room) { kill(a); fail(err || 'no room'); return; }
          it.a = a; a.tex = {}; a.visible(false);
          var t1 = performance.now();
          it.o = small || cores < 8 ? { nPatch: 20, nTexel: 9, bounce: 4, texels: 45000 } : { nPatch: 24, nTexel: 10, bounce: 4, texels: 70000 };
          it.o.workers = Math.max(1, Math.min(7, cores - 1));
          a.room.bake(it.o, function (pay) {
            if (my !== token) { kill(a); return; }
            if (!pay || pay._err) { fail(pay && pay._err || 'no light'); return; }
            var t2 = performance.now();
            a.room.light(pay, function (ok, why) {
              if (my !== token) { kill(a); return; }
              if (!ok) { fail(why); return; }
              show(a, [Math.round(t1 - t0), Math.round(t2 - t1), Math.round(performance.now() - t2)]);
            });
          });
        });
      }).catch(function (e) { if (my === token) fail(e && e.message || e); });
    }
    function show(a, ms) {
      clearTimeout(job.late); job = null; live = a; window.__kk3d = a;
      a.host = document.createElement('div'); a.host.className = 'r-host'; slot.appendChild(a.host);     // (its picture and what the engine lays over it)
      a.attach(a.host, BG); a.visible(true); a.view(-1, true); a.skip();
      if (keep) a.stay(keep); else a.sway(true);
      paint(a, 'A', plan.cols.A); paint(a, 'B', plan.cols.B);
      if (quick.state.nightT) a.mood(true);
      if (picked >= 0) a.mark(picked);
      say('');
      setTimeout(function () {
        if (live !== a) return;
        shown = true; slot.classList.add('on'); labels();
        setTimeout(function () { if (live === a && shown) quick.hold(true); }, 700);
        window.__lit = { ready: true, room: plan.key, cabs: plan.room.cabs.length, evening: !!a.room.rm.evening, ms: ms };
      }, 90);
    }

    // ---- the room's buttons: the lit room's while it is shown, else the quick 3D's own
    function word(b, t, on) { if (!b) return; b.textContent = TR(t); b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    function labels() {
      var w = q('#rWalk'); if (w) { w.hidden = !(shown && live && live.walk); word(w, inside ? 'From outside' : 'Walk inside', inside); }
      if (!shown || !live) return;
      var o = !!live.isOpen(), n = !!quick.state.nightT;
      word(q('#rOpen'), o ? 'Close all' : 'Open all', o); word(q('#rNight'), n ? 'Daylight' : 'Evening', n);
    }
    // STAND IN IT: the room takes the whole screen first (on a phone a finger on the page scrolls it)
    function walk(on) {
      if (!live || !live.walk || on === inside) return;
      if (on) {
        keep = live.stay(); hole = document.createElement('div'); hole.style.height = root.offsetHeight + 'px'; root.parentNode.insertBefore(hole, root);
        root.classList.add('full'); document.documentElement.classList.add('in3d'); inside = true; live.mark(-1); live.attach(live.host, BG);
        if (!live.walk(true)) { walk(false); q('#rWalk').hidden = true; return; }
      } else {
        live.walk(false); inside = false; root.classList.remove('full'); document.documentElement.classList.remove('in3d');
        if (hole) { hole.parentNode.removeChild(hole); hole = null; }
        live.attach(live.host, BG); live.view(-1, true); if (keep && keep.touched) live.stay(keep); if (picked >= 0) live.mark(picked);
      }
      labels();
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('#rNight,#rOpen,#rWalk'); if (!b || !shown || !live) return;
      e.stopPropagation();
      if (b.id === 'rWalk') { walk(!inside); return; }
      if (b.id === 'rOpen') { live.open(!live.isOpen()); } else { quick.night(quick.state.nightT ? 0 : 1); live.mood(!!quick.state.nightT); }
      labels();
    }, true);
    addEventListener('keydown', function (e) { if (inside && e.key === 'Escape') walk(false); });
    root.addEventListener('pointerdown', function () { held = true; }, true);
    ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function () { held = false; }, true); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (live && shown) live.visible(seen || inside); }, { rootMargin: '80px' }).observe(root);

    return {
      // a plan as KKPLANROOM built it: shown by the quick 3D already; the lit one follows when the visitor pauses
      load: function (r, key, cols) {
        var s = key + '|' + r.wallSegs.length;
        stop(); hide(); if (s !== shape) { keep = null; shape = s; }
        plan = { room: r, key: key, cols: { A: cols.A, B: cols.B } };
        engine().catch(function () {});
        tmr = setTimeout(make, first ? 60 : 650); first = false;
      },
      colour: function (s, code) { if (!plan) return; plan.cols[s] = code; if (live && shown) paint(live, s, code); },
      mark: function (i) { picked = i; if (live && shown && !inside) live.mark(i); },
      lit: function () { return shown ? live : null; }
    };
  }
})();
