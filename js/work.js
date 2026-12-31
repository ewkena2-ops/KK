/* kleverkuche.com "Real Klever rooms": the owner's picked jobs (work/jobs.json, work/job-<n>.json: real phone-page
   3D with the names and money taken out by tools/build_work.py), each opened full-screen with the proforma's own live 3D
   (js/story3d.js + story_room.js + story_walk.js, KKStory3D.live): a closed room whose light was worked out beforehand
   (tools/light_rooms.py), to turn, to open, to walk in. One room at a time: the previous one's WebGL is handed back first.
   #job-<n> opens a room from a link; #shoot-<n> = the same, still, no bar (for the card pictures). */
(function () {
  'use strict';
  var V = window.KK_V || {}, BASE = window.KK_BASE !== undefined ? window.KK_BASE : '../';
  function ver(p) { return BASE + p + (V[p] ? '?v=' + V[p] : ''); }
  function $(s) { return document.querySelector(s); }
  var AM = document.documentElement.lang === 'am';
  var jobs = [], api = null, at = -1, libs = null, token = 0;
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var viewer = $('#viewer'), stage = $('#vstage');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function words(j) { return (AM ? j.cap_am : j.cap) || j.cap; }
  function sub(j) { return AM ? j.cabs + ' ካቢኔቶች · እውነተኛ የክሌቨር ስራ' : j.cabs + ' cabinets · a real Klever order'; }

  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.appendChild(s); }); }
  function engine() {
    if (!libs) {
      libs = ['js/three.min.js', 'js/story_room.js', 'js/story_walk.js', 'js/story3d.js'].reduce(function (p, f) { return p.then(function () { return loadScript(ver(f)); }); }, Promise.resolve());
      libs.catch(function () { libs = null; });
    }
    return libs;
  }
  // the scanned things that dress the rooms (a plant, the stone, the oak): one file for all of them, asked for once
  var scans = null;
  function scan() {
    if (!scans) { scans = fetch(ver('work/scan.json')).then(function (r) { return r.json(); }); scans.catch(function () { scans = null; }); }
    return scans;
  }
  function dressed(data, all) {
    var want = (data.room3 || {}).scan || [];
    data.scan = {}; want.forEach(function (k) { if (all[k]) data.scan[k] = all[k]; });
    return data;
  }
  function free() {
    if (!api) return;
    try { api.visible(false); } catch (e) {}
    var c = api.canvas;
    try { var gl = c.getContext('webgl') || c.getContext('experimental-webgl'); var x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {}
    while (stage.firstChild) stage.removeChild(stage.firstChild);
    api = null;
  }
  function label() {
    var b = $('#vOpen');
    if (!api) { b.hidden = true; return; }
    var c = api.opens, o = api.isOpen();
    b.hidden = !(c.doors || c.drawers);
    b.textContent = o ? (AM ? 'ዝጋ' : 'Close them') : (c.doors ? (AM ? 'በሮቹን ክፈት' : 'Open the doors') : (AM ? 'መሳቢያዎቹን ክፈት' : 'Open the drawers'));
    b.classList.toggle('on', o);
  }
  // THE ROOM'S OWN BUTTONS, as on the proforma: stand in it, take the walls off, the evening, back to where it began.
  // Each only where this room has it.
  var W = AM ? { walk: 'ወደ ውስጥ ግባ', out: 'ከውጭ ተመልከት', hide: 'ግድግዳዎቹን ደብቅ', shown: 'ግድግዳዎቹን አሳይ', eve: 'ምሽት', day: 'ቀን' }
             : { walk: 'Walk inside', out: 'From outside', hide: 'Hide walls', shown: 'Show walls', eve: 'Evening', day: 'Daylight' };
  var night = false, led = false;
  function say(b, t, on) { b.querySelector('span').textContent = t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function tools() {
    var w = $('#vWalk'), g = $('#vWall'), e = $('#vEve'), k = $('#vBack');
    var inn = !!(api && api.walk && api.walk()), walls = api && api.walls ? api.walls() : null;
    w.hidden = !(api && api.walk); g.hidden = walls === null || inn; e.hidden = !(api && api.mood && led && (!api.room || api.room.rm.evening));   // (a lit room has an evening only when one was worked out for it)
    k.hidden = !api || inn;
    say(w, inn ? W.out : W.walk, inn); say(g, walls === false ? W.shown : W.hide, walls === false); say(e, night ? W.day : W.eve, night);
    viewer.classList.toggle('inside', inn);
    if (inn) { var h = $('#vHint'); if (h) h.style.opacity = 0; }
  }
  // THE LIVE RENDER (render/index.html, the shop's own renderer): real light in the whole room, to turn, to walk in, its doors
  // to open, its boards to change. On a device that cannot run it, and for a room not made yet, the lighter 3D below opens.
  var frame = null, wait = 0, tooWeak = null;
  function able() {
    if (tooWeak === null) {
      try { var c = document.createElement('canvas'), g = c.getContext('webgl2'); tooWeak = !(g && g.getExtension('EXT_color_buffer_float')); var x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { tooWeak = true; }
    }
    return !tooWeak && !/[?&]light=1/.test(location.search);
  }
  function unframe() { clearTimeout(wait); if (frame) { frame.remove(); frame = null; } viewer.classList.remove('render'); }
  function weak() { if (!frame) return; tooWeak = true; unframe(); show(at); }
  function renderIt(j) {
    viewer.classList.add('render'); $('#vLoad').hidden = true;
    ['#vWalk', '#vWall', '#vEve', '#vBack', '#vOpen'].forEach(function (q) { $(q).hidden = true; });
    frame = document.createElement('iframe'); frame.className = 'vframe'; frame.title = words(j); frame.allow = 'fullscreen; clipboard-write'; frame.allowFullscreen = true;
    frame.src = ver('render/index.html') + '#g=job-' + j.n; stage.appendChild(frame);
    wait = setTimeout(weak, 60000);
  }
  addEventListener('message', function (e) {
    if (!frame || e.source !== frame.contentWindow || !e.data || !e.data.kk3d) return;
    if (e.data.kk3d === 'fail') { weak(); return; }
    clearTimeout(wait); window.__work = { ready: true, n: jobs[at].n, render: e.data.kk3d };
  });
  function show(i, still) {
    if (!jobs.length) return;
    i = (i + jobs.length) % jobs.length;
    var j = jobs[i], my = ++token;
    at = i; free(); unframe();
    viewer.hidden = false; document.documentElement.style.overflow = 'hidden';
    viewer.classList.toggle('shoot', !!still);
    $('#vCap').textContent = words(j); $('#vSub').textContent = sub(j); $('#vLoad').hidden = false; $('#vOpen').hidden = true;
    night = false; led = false; tools(); $('#vParts').innerHTML = '';
    try { history.replaceState(null, '', '#' + (still ? 'shoot-' : 'job-') + j.n); } catch (e) {}
    if (!still && j.render && able()) { renderIt(j); return; }
    Promise.all([engine(), fetch(ver('work/' + j.file)).then(function (r) { return r.json(); }), scan()]).then(function (got) {
      if (my !== token || !window.KKStory3D) return;
      var data = dressed(got[1], got[2]);
      led = !!(data.atelier && data.atelier.led);
      window.KKStory3D.live({ data: data, reduced: reduced || !!still, bg: '#f9f3f1', onTick: function () {}, onOpen: label, wheel: function () { return true; },
        onIntro: function () { if (api && my === token) { api.sway(!still && j.best < 0); label(); tools(); window.__work = { ready: true, n: j.n, lit: !!api.room }; } },
        onUser: function () { var h = $('#vHint'); if (h) h.style.opacity = 0; },
        onLost: function () { free(); $('#vLoad').hidden = false; $('#vLoad').textContent = AM ? '3D በዚህ ስልክ አይሰራም' : 'The 3D does not run on this device.'; }
      }, function (a) {
        if (my !== token) { return; }
        if (!a) { $('#vLoad').textContent = AM ? '3D በዚህ ስልክ አይሰራም' : 'The 3D does not run on this device.'; return; }
        api = a; $('#vLoad').hidden = true;
        window.__kk3d = a;
        api.attach(stage, '#f9f3f1'); api.visible(true); api.view(j.best, true);
        parts(j); mark(j.best); tools();
        if (reduced || still) { api.skip(); api.view(j.best, true); label(); window.__work = { ready: true, n: j.n, lit: !!api.room }; } else { api.intro(); }
      });
    }).catch(function () { $('#vLoad').textContent = AM ? 'አልተከፈተም። እንደገና ይሞክሩ።' : 'It did not open. Please try again.'; });
  }
  // a job of several rooms: All + Room 1..n, the engine's own views (a room framed alone, the others as ghosts)
  function parts(j) {
    var box = $('#vParts'); box.innerHTML = '';
    if (!(j.parts > 1)) return;
    // (each lit room stands between its own walls: there is no view of them all together)
    var b = api && api.room && api.room.plan.rooms.length > 1 ? [] : [[-1, AM ? 'ሁሉም' : 'All']];
    for (var i = 0; i < j.parts; i++) b.push([i, (AM ? 'ክፍል ' : 'Room ') + (i + 1)]);
    box.innerHTML = b.map(function (x) { return '<button data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('button'), function (el) {
      el.addEventListener('click', function () { if (!api) return; if (api.building()) api.skip(); if (api.walk && api.walk()) api.walk(false); var v = +el.dataset.v; api.view(v); api.sway(v < 0); mark(v); tools(); });
    });
  }
  function mark(v) { Array.prototype.forEach.call(document.querySelectorAll('#vParts button'), function (el) { el.classList.toggle('on', +el.dataset.v === v); }); }
  function close() {
    token++; free(); unframe(); viewer.hidden = true; document.documentElement.style.overflow = '';
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  $('#vX').addEventListener('click', close);
  $('#vPrev').addEventListener('click', function () { show(at - 1); });
  $('#vNext').addEventListener('click', function () { show(at + 1); });
  $('#vOpen').addEventListener('click', function () { if (!api) return; api.open(!api.isOpen()); label(); });
  $('#vWalk').addEventListener('click', function () { if (!api || !api.walk) return; if (api.building()) api.skip(); var on = !api.walk(); api.walk(on); tools(); if (on && !api.walk()) $('#vWalk').hidden = true; });
  $('#vWall').addEventListener('click', function () { if (!api || !api.walls || api.walls() === null) return; api.walls(!api.walls()); tools(); });
  $('#vEve').addEventListener('click', function () { if (!api || !api.mood) return; night = !night; api.mood(night); tools(); });
  $('#vBack').addEventListener('click', function () { if (api) api.back(); });
  addEventListener('keydown', function (e) {
    if (viewer.hidden) return;
    if (e.key === 'Escape') close(); else if (frame) return; else if (e.key === 'ArrowRight') show(at + 1); else if (e.key === 'ArrowLeft') show(at - 1);
  });

  fetch(ver('work/jobs.json')).then(function (r) { return r.json(); }).then(function (list) {
    jobs = list;
    $('#grid').innerHTML = jobs.map(function (j, i) {
      return '<button class="job" data-i="' + i + '" aria-label="' + esc(words(j)) + ': open in 3D">' +
        '<img src="' + ver('work/job-' + j.n + '.jpg') + '" alt="" loading="' + (i < 3 ? 'eager' : 'lazy') + '" onerror="this.style.visibility=\'hidden\'">' +
        '<span class="play">' + (AM ? 'በ3D ክፈት' : 'Open in 3D') + '</span>' +
        '<span class="jt"><span>' + esc(sub(j)) + '</span><b>' + esc(words(j)) + '</b></span></button>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('.job'), function (b) { b.addEventListener('click', function () { show(+b.dataset.i); }); });
    var m = /#(job|shoot)-(\d+)/.exec(location.hash);
    if (m) { for (var i = 0; i < jobs.length; i++) { if (jobs[i].n === +m[2]) { show(i, m[1] === 'shoot'); break; } } }
  });

  var nav = $('#nav'), burger = document.querySelector('.burger');
  burger.addEventListener('click', function () { var o = !nav.classList.contains('open'); nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', String(o)); });
})();
