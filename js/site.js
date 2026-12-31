/* kleverkuche.com 2026-12: smooth scroll + scroll animation (GSAP, ScrollTrigger, Lenis), films that load only on a
   good connection, the live 3D rooms (rooms-live.js: the proforma's own live 3D) loaded when the visitor comes near them,
   and the booking form (Google Sheet, honest about failures). Without GSAP / with reduced motion: a still page. */
(function () {
  'use strict';
  var doc = document.documentElement, V = window.KK_V || {}, BASE = window.KK_BASE || '';
  var T = window.T || function (s) { return s; };
  var STATIC = doc.classList.contains('static');
  var SMALL = Math.min(innerWidth, innerHeight) < 700;
  var conn = navigator.connection || {};
  var LIGHT_NET = !!(conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || ''));
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function ver(p) { return BASE + p + (V[p] ? '?v=' + V[p] : ''); }

  // ---------- films: a video loads only on a good connection, near the screen, and plays only while seen
  function film(v, always) {
    if (!v || LIGHT_NET) return;
    var src = (SMALL && v.dataset.srcM) || v.dataset.src, loaded = false;
    function load() { if (loaded) return; loaded = true; v.src = src; v.load(); }
    if (!('IntersectionObserver' in window)) { load(); v.play().catch(function () {}); return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { load(); if (always || v.closest('.play')) { var p = v.play(); if (p) p.catch(function () {}); } }
        else v.pause();
      });
    }, { rootMargin: '200px' }).observe(v);
  }
  film($('.hero video'), true);
  film($('.detail video'), true);
  $$('[data-film]').forEach(function (c) {
    var v = $('video', c); film(v, false);
    function on() { c.classList.add('play'); if (v.src) { var p = v.play(); if (p) p.catch(function () {}); } }
    function off() { c.classList.remove('play'); v.pause(); }
    if (matchMedia('(hover:hover)').matches) { c.addEventListener('mouseenter', on); c.addEventListener('mouseleave', off); }
    else if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es[0].intersectionRatio > 0.6 ? on() : off(); }, { threshold: [0, 0.6] }).observe(c);
  });

  // ---------- nav
  var nav = $('#nav'), burger = $('.burger'), lastY = 0;
  function navState() {
    var y = scrollY, heroH = innerHeight * 0.82;
    nav.classList.toggle('solid', y > heroH - 80);
    nav.classList.toggle('hide', y > lastY && y > heroH && !nav.classList.contains('open'));
    lastY = y;
  }
  addEventListener('scroll', navState, { passive: true }); navState();
  burger.addEventListener('click', function () { var o = !nav.classList.contains('open'); nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', String(o)); });
  $$('#sheet a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }); });

  // ---------- the live 3D rooms, loaded when the visitor comes near them
  var TEXT = {
    kitchen: ['Kitchen', 'Tall larder and oven tower, drawers, a sink unit and wall units with aluminium-glass doors and LED light.', 'Base units', 'Wall & tall units', 'kitchen'],
    wardrobe: ['Wardrobe', 'Inner drawers, a lit aluminium-glass centre, outer drawers and top boxes up to the ceiling.', 'Doors & drawers', 'Top boxes', 'wardrobe'],
    closet: ['Walk-in closet', 'Open hanging and shelves on three walls, a glass unit in the middle and a drawer island.', 'Shelving units', 'Drawer island', 'walk-in closet'],
    tv: ['TV wall', 'Wall-hung TV units with LED light below, on a louver panel of board strips.', 'TV units', 'Louver panel', 'TV wall']
  };
  Object.keys(TEXT).forEach(function (k) { TEXT[k] = TEXT[k].map(function (w) { return T(w); }); });
  var api = null, slot = 'A', fam = 'all', stage = $('#stage');
  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = ver(src); s.onload = ok; s.onerror = no; document.body.appendChild(s); }); }
  function start3d() {
    if (start3d.done) return; start3d.done = true;
    var data = fetch(ver('rooms/colours.json')).then(function (r) { return r.json(); });
    // (the lighter 3D's engine only when the live render does not run here)
    var eng = null, engine = function () { if (!eng) eng = ['js/three.min.js', 'js/story_room.js', 'js/story_walk.js', 'js/story3d.js'].reduce(function (p, f) { return p.then(function () { return loadScript(f); }); }, Promise.resolve()); return eng; };
    loadScript('js/rooms-live.js').then(function () { return data; }).then(function (d) {
      api = window.KKROOMS_LIVE.init(stage, { room: 'kitchen', data: d, engine: engine, onChange: sync, onUser: hideHint, base: BASE,
        onFull: function (on) { if (lenis) { if (on) lenis.stop(); else lenis.start(); } } });
      buildSwatches(); sync(api.current());
      window.__rooms = api;
    }).catch(function () { stage.classList.add('off'); });
  }
  function swStyle(el, code) {
    var c = api.colours[code]; if (!c) return;
    el.style.backgroundColor = c.hex; el.style.backgroundImage = c.tile ? 'url(' + ver('img/tex/' + code + '.jpg') + ')' : 'none';
  }
  function buildSwatches() {
    var box = $('#swatches'), order = { matt: 0, gloss: 1, wood: 2, stone: 3, linen: 4, mdf: 5 };
    var list = Object.keys(api.colours).map(function (k) { return api.colours[k]; }).sort(function (a, b) { return (order[a.finish] - order[b.finish]) || (a.code < b.code ? -1 : 1); });
    box.innerHTML = '';
    list.forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.code = c.code; b.dataset.fam = c.finish;
      b.title = c.code + ' · ' + T(api.finishName[c.finish]); b.setAttribute('aria-label', b.title);
      b.innerHTML = '<span>' + c.code.replace('KK', '') + '</span>'; swStyle(b, c.code);
      b.addEventListener('click', function () { api.setColour(slot, c.code); hideHint(); });
      box.appendChild(b);
    });
    filter();
  }
  function filter() { $$('#swatches button').forEach(function (b) { b.style.display = fam === 'all' || b.dataset.fam === fam ? '' : 'none'; }); }
  $$('#fam button').forEach(function (b) { b.addEventListener('click', function () { fam = b.dataset.fam; $$('#fam button').forEach(function (x) { x.classList.toggle('on', x === b); }); filter(); }); });
  $$('.tgt button').forEach(function (b) {
    b.addEventListener('click', function () {
      slot = b.dataset.slot; $$('.tgt button').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); });
      if (api) sync(api.current());
    });
  });
  function sync(cur) {
    if (!cur || !api) return; var t = TEXT[cur.room];
    $('#rName').textContent = t[0]; $('#rText').textContent = t[1]; $('#lblA').textContent = t[2]; $('#lblB').textContent = t[3]; $('#planRoomName').textContent = t[4];
    var PLAN_ROOM = { kitchen: 'kitchen', wardrobe: 'wardrobe', closet: 'closet', tv: 'tv' };
    $('#planOwn').href = 'plan/#room=' + PLAN_ROOM[cur.room];
    ['A', 'B'].forEach(function (s) { var code = cur[s]; $('#code' + s).textContent = code + ' · ' + T(api.finishName[api.colours[code].finish]); swStyle($('#sw' + s), code); });
    var mine = cur[slot]; $$('#swatches button').forEach(function (b) { b.classList.toggle('on', b.dataset.code === mine); });
  }
  function hideHint() { var h = $('#rHint'); if (h) h.style.opacity = 0; }
  if (stage) {
    stage.addEventListener('pointerdown', hideHint, { once: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) start3d(); }, { rootMargin: '900px' }).observe(stage);
    else start3d();
    addEventListener('load', function () { if (window.requestIdleCallback) requestIdleCallback(start3d, { timeout: 2500 }); else setTimeout(start3d, 2500); });
  }
  // "Book a visit for this room": carry the room and its two colours into the form
  var ROOM_PICK = { kitchen: 'Kitchen', wardrobe: 'Wardrobe', closet: 'Walk-in closet', tv: 'TV unit' };
  $('#bookRoom').addEventListener('click', function () {
    if (!api) return; var cur = api.current(), t = TEXT[cur.room];
    $$('input[name=rooms]').forEach(function (i) { if (i.value === ROOM_PICK[cur.room]) i.checked = true; });
    $('#fCols').value = t[0] + ': ' + t[2].toLowerCase() + ' ' + cur.A + ', ' + t[3].toLowerCase() + ' ' + cur.B;
  });

  // ---------- booking: to the Klever server, which makes it a lead in the Telegram bot (the shop's Google Sheet when
  // the bot cannot be reached) -- the same road as the 3D planner's "Send my plan"
  var API = 'https://kk-license.ewkena2.workers.dev';
  var form = $('#bookForm'), status = $('#fStatus');
  function say(t, cls) { status.textContent = t; status.className = 'status' + (cls ? ' ' + cls : ''); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = new FormData(form), name = (f.get('name') || '').trim(), phone = (f.get('phone') || '').replace(/[^\d+]/g, ''), area = f.get('area');
    if (!name) { say(T('Please write your name.'), 'err'); $('#fName').focus(); return; }
    if (phone.replace(/\D/g, '').length < 9) { say(T('Please write a phone number we can call (for example 0911 234 567).'), 'err'); $('#fPhone').focus(); return; }
    if (!area) { say(T('Please choose the sub-city.'), 'err'); $('#fArea').focus(); return; }
    var rooms = f.getAll('rooms').join(', '), cols = (f.get('colours') || '').trim();
    var payload = { name: name, phone: phone, area: area, rooms: f.getAll('rooms'), colours: cols, message: (f.get('message') || '').trim(),
      lang: document.documentElement.lang || 'en', link: location.href.split('#')[0] };
    var btn = form.querySelector('[type=submit]'); btn.disabled = true; say(T('Sending…'));
    fetch(API + '/v1/site/lead', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) { throw new Error(j.error || 'failed'); } return j; }); })
      .then(function (j) {
        say(T('Thank you, {n}.', { n: name.split(' ')[0] }) + ' ' + (j.lead ? T('Your request number is {n}.', { n: j.lead }) : T('We have your request.')) + ' ' + T('We will call you on {p} to agree the day.', { p: phone }), 'ok');
        form.reset();
      })
      .catch(function (err) {
        say(T(/limit/.test(err.message) ? 'We already have your requests for today. Please call 0963 999 992.'
          : /phone|name|area/.test(err.message) ? 'Please check your name, phone and sub-city.'
          : 'It did not send: the connection failed. Please call 0963 999 992 or write to us on Telegram @Klever_Kuche.'), 'err');
      })
      .then(function () { btn.disabled = false; });
  });

  // ---------- motion
  if (STATIC || !window.gsap || !window.ScrollTrigger) { doc.classList.add('static'); return; }
  var gsap = window.gsap, ST = window.ScrollTrigger; gsap.registerPlugin(ST);
  var lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ duration: 1.1, smoothWheel: true, wheelMultiplier: 0.95 });
    window.__lenis = lenis;
    lenis.on('scroll', ST.update); gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0);
    ST.addEventListener('refresh', function () { lenis.resize(); });
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) { var id = a.getAttribute('href'); if (id.length < 2) return; var t = $(id); if (!t) return; e.preventDefault(); lenis.scrollTo(t, { offset: id === '#top' ? 0 : -76, duration: 1.4 }); });
    });
  }

  // loader -> hero
  var tl = gsap.timeline();
  tl.fromTo('.loader .lw span', { yPercent: 105 }, { yPercent: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out' })
    .to('.loader .lb', { scaleX: 1, duration: 0.55, ease: 'power2.inOut' }, 0.1)
    .to('.loader', { clipPath: 'inset(0 0 100% 0)', duration: 0.7, ease: 'power4.inOut' }, 0.85)
    .from('.hero .media', { scale: 1.18, duration: 1.8, ease: 'power3.out' }, 0.85)
    .from('.hero h1 .ln>span', { yPercent: 110, duration: 1, stagger: 0.09, ease: 'power4.out' }, 1.05)
    .from('.hero .kick, .hero .sub, .hero .ctas', { y: 24, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out' }, 1.3)
    .from('.facts', { yPercent: 100, duration: 0.9, ease: 'power3.out' }, 1.35)
    .set('.loader', { display: 'none' });

  // hero: the room drifts back as you leave it
  gsap.to('.hero .media', { yPercent: 14, scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero .in', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom top', scrub: true } });
  $$('[data-count]').forEach(function (el) {
    var o = { v: 0 }, n = +el.dataset.count;
    gsap.to(o, { v: n, duration: 2, delay: 1.5, ease: 'power2.out', onUpdate: function () { el.textContent = Math.round(o.v); } });
  });

  // marquee, faster with the scroll
  var tr = $('.marq .tr'); tr.innerHTML += tr.innerHTML;
  var mx = 0, boost = 0;
  gsap.ticker.add(function (t, dt) {
    var v = lenis ? Math.abs(lenis.velocity || 0) : 0; boost += (Math.min(v, 60) - boost) * 0.08;
    mx -= (0.045 + boost * 0.012) * dt; var w = tr.scrollWidth / 2; if (-mx > w) mx += w; tr.style.transform = 'translate3d(' + mx + 'px,0,0)';
  });

  // section heads
  $$('.h2').forEach(function (h) { gsap.from(h, { y: 50, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 88%' } }); });
  $$('.lead, .eyebrow').forEach(function (h) { gsap.from(h, { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 90%' } }); });
  ST.batch('.rv', { start: 'top 90%', onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 1, stagger: 0.1, ease: 'power3.out' }); } });
  gsap.from('#stage', { y: 60, scale: 0.96, opacity: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '#stage', start: 'top 85%' } });
  gsap.from('#paint', { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '#paint', start: 'top 95%' } });

  // pictures drift inside their cards
  $$('.card .im img').forEach(function (img) { gsap.to(img, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: img.closest('.card'), start: 'top bottom', end: 'bottom top', scrub: true } }); });
  gsap.from('.detail .film', { clipPath: 'inset(12% 12% 12% 12%)', ease: 'none', scrollTrigger: { trigger: '.detail', start: 'top 85%', end: 'top 25%', scrub: true } });
  gsap.from('.detail li', { x: 40, opacity: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.detail ul', start: 'top 85%' } });

  // process: pinned sideways scroll on wide screens, a plain list on phones
  ST.matchMedia({
    '(min-width: 901px)': function () {
      var track = $('#track');
      gsap.to(track, { x: function () { return -(track.scrollWidth - innerWidth); }, ease: 'none',
        scrollTrigger: { trigger: '#process', start: 'top top', end: function () { return '+=' + (track.scrollWidth - innerWidth); }, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 } });
    },
    '(max-width: 900px)': function () { $$('.step').forEach(function (s) { gsap.from(s, { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 88%' } }); }); }
  });

  gsap.from('.bars span', { scaleX: 0, stagger: 0.07, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.bars', start: 'top 88%' } });
  gsap.from('.contact > *', { y: 20, opacity: 0, stagger: 0.06, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: '.contact', start: 'top 88%' } });
  gsap.from('form.bk', { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: 'form.bk', start: 'top 88%' } });
  gsap.from('footer .wm span', { yPercent: 100, opacity: 0, stagger: 0.06, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: 'footer', start: 'top 92%' } });
  addEventListener('load', function () { ST.refresh(); });
})();
