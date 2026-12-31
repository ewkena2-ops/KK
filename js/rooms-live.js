/* kleverkuche.com -- "Walk through a Klever home": the home page's showroom in the proforma's own live 3D. Four rooms of real
   Klever catalogue cabinets (rooms/room-<key>.json, built and lit by tools/build_showroom.py), each a closed room whose
   light was worked out beforehand, by day and in the evening. The light is kept apart from the colours, so the visitor
   paints the fronts and the accent in Klever's real board colours and the room keeps its light. One room at a time: the
   one before hands its WebGL back. The page's words and swatches are js/site.js. */
(function () {
  'use strict';
  window.KKROOMS_LIVE = { init: init };
  var TR = window.T || function (s) { return s; }, V = window.KK_V || {};
  var FINISH_NAME = { matt: 'Super Matt', gloss: 'High gloss', wood: 'Wood', stone: 'Stone', linen: 'Linen', mdf: 'MDF' };
  var SHINE = { matt: 0.44, gloss: 0.12, wood: 0.5, stone: 0.4, linen: 0.6, mdf: 0.5 };
  var BG = '#e9e2d5';

  function init(root, opts) {
    var base = opts.base || '', D = opts.data, colours = {}, first = D.first, picked = {}, room = null, live = null, token = 0, night = false, inside = false, seen = false, hole = null;
    var slot = root.querySelector('.r-slot'), cover = root.querySelector('.r-cover');
    var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    D.colours.forEach(function (c) { colours[c[0]] = { code: c[0], hex: c[1], finish: c[2], tile: c[3], mm: c[4], grain: c[5] }; });
    function ver(p) { return base + p + (V[p] ? '?v=' + V[p] : ''); }
    function q(s) { return root.querySelector(s); }

    // ---- a colour: the board's own photo at its own size, or its plain colour as a small picture (every board wears a
    // picture: a colour changed is a picture changed, and nothing has to be compiled)
    var pics = {}, plain = {};
    function url(c) {
      if (c.tile) return ver('img/tex/' + c.code + '.jpg');
      if (!plain[c.code]) { var k = document.createElement('canvas'); k.width = k.height = 8; var g = k.getContext('2d'); g.fillStyle = c.hex; g.fillRect(0, 0, 8, 8); plain[c.code] = k.toDataURL(); }
      return plain[c.code];
    }
    function pic(c, then) {
      if (pics[c.code]) { then(pics[c.code]); return; }
      var im = new Image();
      im.onload = function () { pics[c.code] = im; then(im); };
      im.src = url(c);
    }
    function paint(s, code) {
      var c = colours[code], my = live;
      if (!c || !my) return;
      pic(c, function (im) {
        if (my !== live || picked[room][s === 'A' ? 0 : 1] !== code) return;     // (another colour, or another room, by now)
        var T = window.THREE, t = new T.Texture(im), k = 600 / (c.mm || 600);
        t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
        t.matrixAutoUpdate = false;
        if (c.grain === 'y') t.matrix.set(0, k, 0, k, 0, 0, 0, 0, 1); else t.matrix.set(k, 0, 0, 0, k, 0, 0, 0, 1);
        t.needsUpdate = true;
        my.look(s, t, SHINE[c.finish] || 0.44);
        if (my.tex[s]) my.tex[s].dispose();
        my.tex[s] = t;
      });
    }

    // ---- THE LIVE RENDER (render/index.html, the shop's own renderer), on computers: the same four rooms in real light, with
    // this page's own buttons round it. A phone keeps the lighter 3D below, and so does a computer that cannot run it.
    var frame = null, wait = 0, now = {}, strong = null;
    function able() {
      if (strong === null) {
        strong = !!(window.matchMedia && matchMedia('(pointer: fine)').matches) && !/[?&]light=1/.test(location.search);
        if (strong) try { var c = document.createElement('canvas'), g = c.getContext('webgl2'), x = g && g.getExtension('WEBGL_lose_context'); strong = !!(g && g.getExtension('EXT_color_buffer_float')); if (x) x.loseContext(); } catch (e) { strong = false; }
      }
      return strong;
    }
    function tell(o) { if (frame) try { frame.contentWindow.postMessage(o, '*'); } catch (e) {} }
    function weak() { if (!frame) return; strong = false; clearTimeout(wait); frame.remove(); frame = null; now = {}; if (inside) walk(false); var k = room; room = null; show(k); }
    function colour(s) { var c = picked[room][s === 'A' ? 0 : 1]; if (c !== (now.was || {})[s]) { now.was = now.was || {}; now.was[s] = c; tell({ kkdo: 'paint', slot: s, code: c }); } }
    function frameShow(k) {
      clearTimeout(wait); wait = setTimeout(weak, 60000); now = { room: '' };
      if (frame) { tell({ kkdo: 'room', k: 'room-' + k }); return; }
      frame = document.createElement('iframe'); frame.title = TR('Live 3D room made of Klever cabinets'); frame.setAttribute('scrolling', 'no');
      frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;display:block';
      frame.src = ver('render/index.html') + '#g=show&bare=1&r=room-' + k; slot.appendChild(frame);
    }
    addEventListener('message', function (e) {
      var m = e.data || {};
      if (!frame || e.source !== frame.contentWindow || !m.kk3d) return;
      if (m.kk3d === 'fail') { weak(); return; }
      if (m.kk3d === 'user' && opts.onUser) opts.onUser();
      if (m.kk3d !== 'state' || !m.ready || m.room !== 'room-' + room) return;
      var fresh = now.room !== m.room;
      if (fresh) now.was = { A: m.was && m.was.A, B: m.was && m.was.B };
      now.room = m.room; now.doors = m.doors; night = m.eve;
      if (fresh) { clearTimeout(wait); colour('A'); colour('B'); var was = room; setTimeout(function () { if (room === was) root.classList.remove('wait'); }, 350); window.__room = { ready: true, room: room, lit: true, evening: true, render: true }; }
      labels();
    });

    // ---- one room at a time
    var files = {}, scans = null;
    function file(k) { var p = 'rooms/room-' + k + '.json'; if (!files[k]) { files[k] = fetch(ver(p)).then(function (r) { if (!r.ok) throw new Error(p); return r.text(); }); files[k].catch(function () { files[k] = null; }); } return files[k]; }
    function scan() { if (!scans) { scans = fetch(ver('work/scan.json')).then(function (r) { return r.json(); }); scans.catch(function () { scans = null; }); } return scans; }
    function free() {
      if (!live) return;
      var c = live.canvas; live = null; window.__kk3d = null;
      try { c.__api.visible(false); } catch (e) {}
      try { var gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'), x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {}
      while (slot.firstChild) slot.removeChild(slot.firstChild);
    }
    function show(k) {
      if (!first[k] || k === room) return;
      var my = ++token;
      if (inside) walk(false);
      room = k; night = false; picked[k] = picked[k] || first[k].slice();
      Array.prototype.forEach.call(root.querySelectorAll('[data-room]'), function (b) { b.classList.toggle('on', b.dataset.room === k); });
      cover.style.backgroundImage = 'url(' + ver('rooms/room-' + k + '.jpg') + ')'; root.classList.add('wait');
      labels(); emit();
      if (able()) { free(); frameShow(k); return; }
      Promise.all([file(k), scan(), opts.engine ? opts.engine() : 0]).then(function (got) {
        if (my !== token) return;
        free();
        var data = JSON.parse(got[0]), all = got[1];
        data.scan = {}; ((data.room3 || {}).scan || []).forEach(function (n) { if (all[n]) data.scan[n] = all[n]; });
        data.tiles = {}; ['A', 'B'].forEach(function (s, i) { data.tiles[s] = { u: url(colours[picked[k][i]]), mm: 600, g: 'x' }; });
        window.KKStory3D.live({ data: data, reduced: reduced, leaf: true, bg: BG, onTick: function () {}, onOpen: labels, wheel: function () { return inside; },
          onIntro: function () { if (live && my === token) { live.sway(true); labels(); } }, onUser: function () { if (opts.onUser) opts.onUser(); },
          onLost: function () { if (my === token) { free(); root.classList.add('off'); } } }, function (a) {
          if (my !== token) return;
          if (!a) { root.classList.add('off'); return; }
          live = a; live.tex = {}; a.canvas.__api = a; window.__kk3d = a;
          a.attach(slot, BG); a.visible(seen); a.view(-1, true);
          if (reduced) a.skip(); else a.intro();          // (its doors open and close once: they can be opened)
          paint('A', picked[k][0]); paint('B', picked[k][1]);
          labels();
          setTimeout(function () { if (my === token) { root.classList.remove('wait'); window.__room = { ready: true, room: k, lit: !!a.room, evening: !!(a.room && a.room.rm.evening) }; } }, 120);
        });
      }).catch(function () { if (my === token && !live) root.classList.add('off'); });
    }

    // ---- the room's buttons
    function say(b, t, on) { if (!b) return; b.textContent = TR(t); b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    function labels() {
      var o = frame ? !!now.doors : !!(live && live.isOpen());
      say(q('#rOpen'), o ? 'Close all' : 'Open all', o);
      say(q('#rNight'), night ? 'Daylight' : 'Evening', night);
      say(q('#rWalk'), inside ? 'From outside' : 'Walk inside', inside);
      q('#rWalk').hidden = frame ? !now.room : !(live && live.walk);
    }
    function setNight(v) { if (frame) { tell({ kkdo: 'eve', on: !!v }); return; } night = !!v; if (live && live.mood) live.mood(night); labels(); }
    function openAll(v) { if (frame) { tell({ kkdo: 'doors', on: !!v }); return; } if (live) { live.open(!!v); labels(); } }
    // STAND IN IT: on a phone a finger on the page scrolls it, so the room takes the whole screen first
    function walk(on) {
      if (on === inside || (frame ? on && !now.room : !live || !live.walk)) return;
      if (on) {
        hole = document.createElement('div'); hole.style.height = root.offsetHeight + 'px'; root.parentNode.insertBefore(hole, root);
        root.classList.add('full'); document.documentElement.style.overflow = 'hidden'; inside = true;
        if (frame) { tell({ kkdo: 'walk', on: true }); if (opts.onFull) opts.onFull(inside); labels(); return; }
        live.visible(true); live.attach(slot, BG);
        if (!live.walk(true)) { walk(false); q('#rWalk').hidden = true; return; }
      } else {
        if (frame) tell({ kkdo: 'walk', on: false }); else if (live) live.walk(false);
        inside = false;
        root.classList.remove('full'); document.documentElement.style.overflow = '';
        if (hole) { hole.parentNode.removeChild(hole); hole = null; }
        if (live) { live.attach(slot, BG); live.view(-1, true); }
      }
      if (opts.onFull) opts.onFull(inside);
      labels();
    }
    function on(s, fn) { Array.prototype.forEach.call(root.querySelectorAll(s), function (b) { b.addEventListener('click', function () { fn(b); }); }); }
    on('[data-room]', function (b) { show(b.dataset.room); });
    on('#rNight', function () { setNight(!night); });
    on('#rOpen', function () { openAll(frame ? !now.doors : !(live && live.isOpen())); });
    on('#rWalk', function () { walk(!inside); });
    addEventListener('keydown', function (e) { if (inside && e.key === 'Escape') walk(false); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (live) live.visible(seen || inside); }, { rootMargin: '80px' }).observe(root); else seen = true;

    function emit() { if (opts.onChange) opts.onChange(api.current()); }
    var api = {
      show: show, night: setNight, openAll: openAll, walk: walk, finishName: FINISH_NAME, colours: colours,
      setColour: function (s, code) { if (!room || !colours[code]) return; picked[room][s === 'A' ? 0 : 1] = code; if (frame) { if (now.room) colour(s); } else paint(s, code); emit(); },
      current: function () { return room ? { room: room, A: picked[room][0], B: picked[room][1] } : null; },
      live: function () { return live; }
    };
    show(opts.room || 'kitchen');
    return api;
  }
})();
