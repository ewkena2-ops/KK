/* kleverkuche.com "Plan your room": the visitor's answers -> KKPLAN (the sales quick quote) -> KKPLANROOM -> the 3D
   engine (rooms3d.js). Tap a cabinet to change it for another of its width; colours are Klever's real board codes
   (fronts + body, the two the estimate is priced in). The plan lives in the page's link (#p=...) so it can be sent.
   The estimate is made on the Worker from the office's prices, after the visitor leaves a name and phone. */
(function () {
  'use strict';
  var API = 'https://kk-license.ewkena2.workers.dev';
  var V = window.KK_V || {}, BASE = window.KK_BASE !== undefined ? window.KK_BASE : '../';
  function ver(p) { return BASE + p + (V[p] ? '?v=' + V[p] : ''); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var KD = window.KK_KINDS; if (!KD || !window.KKPLAN) { return; }
  var P = window.KKPLAN, K = P.init(KD.kinds);
  var COL = {}; KD.colours.forEach(function (c) { COL[c[0]] = { code: c[0], hex: c[1], finish: c[2], tile: c[3] }; });
  var FIN = { matt: 'Super Matt', mdf: 'MDF', wood: 'Wood-look', linen: 'Linen-look', gloss: 'High gloss UV', stone: 'Stone-look' };
  var ROOM_NAME = { kitchen: 'Kitchen', wardrobe: 'Wardrobe', closet: 'Walk-in closet', tv: 'TV unit', laundry: 'Laundry', shelf: 'Open shelves' };
  var T = window.T || function (s) { return s; };
  Object.keys(FIN).forEach(function (k) { FIN[k] = T(FIN[k]); }); Object.keys(ROOM_NAME).forEach(function (k) { ROOM_NAME[k] = T(ROOM_NAME[k]); });
  // the plan's own words (KKPLAN), in the page's language: each shape a pattern of the dictionary
  var WORDS = [[/^Wall ([A-C]) ([\d.]+) m$/, 'Wall {1} {2} m'], [/^(\d) corners? \((blind|L unit)\)$/, '{1} corner(s) ({2})'], [/^oven in a base$/, 'oven in a base'],
    [/^(\d+) × (\d)-drawer$/, '{1} × {2}-drawer'], [/^(\d+) alu glass$/, '{1} alu glass'], [/^(\d+) tall$/, '{1} tall'], [/^wall units above$/, 'wall units above'], [/^no wall units$/, 'no wall units'],
    [/^(\d+)-door wardrobe, ([\d.]+) m wide, ([\d.]+) m high$/, '{1}-door wardrobe, {2} m wide, {3} m high'], [/^cabinets cover ([\d.]+) m$/, 'cabinets cover {1} m'],
    [/^cabinets cover ([\d.]+) m, ([\d.]+) m left free$/, 'cabinets cover {1} m, {2} m left free'], [/^aluminium glass doors$/, 'aluminium glass doors'],
    [/^(\d) drawers under the doors in each module$/, '{1} drawers under the doors in each module'], [/^(\d) inner drawers behind the doors in each module$/, '{1} inner drawers behind the doors in each module'],
    [/^([\d.]+) × ([\d.]+) m closet$/, '{1} × {2} m closet'], [/^([\d.]+) m wall$/, '{1} m wall'], [/^washer \+ dryer stacked$/, 'washer + dryer stacked'], [/^washer \+ dryer$/, 'washer + dryer'],
    [/^1 washer$/, '1 washer'], [/^([\d.]+) x ([\d.]+) m open shelves$/, '{1} x {2} m open shelves'], [/^([\d.]+) m TV unit, (doors|drawers)$/, '{1} m TV unit, {2}']];
  function tw(w) {
    for (var i = 0; i < WORDS.length; i++) { var m = WORDS[i][0].exec(w); if (m) { var v = {}; for (var j = 1; j < m.length; j++) v[j] = T(m[j]); return T(WORDS[i][1], v); } }
    return w;
  }

  var DEF = { room: 'kitchen',
    k: { shape: 'i', A: 3.6, B: 2.4, C: 2.4, corner: 'blind', sink: 1, oven: 0, walls: 1, drawers: 1, per: 3, tall: 1, alu: 2 },
    w: { W: 2.4, H: 2.6, doors: 'board', draw: 'inner', n: 2 }, c: { W: 3.0, H: 2.7 }, t: { W: 2.4, style: 'drawers' },
    l: { W: 2.4, m: 1, walls: 1 }, s: { W: 1.8, H: 2.0 }, cols: { A: 'KKSM-06', B: 'KKMDF-000' }, swaps: {} };
  var S = load();

  function load() {
    var s = null;
    try { var m = /[#&]p=([A-Za-z0-9_-]+)/.exec(location.hash); if (m) { s = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))); } } catch (e) { s = null; }
    if (!s) { try { s = JSON.parse(localStorage.getItem('kk_plan') || 'null'); } catch (e) { s = null; } }
    var out = JSON.parse(JSON.stringify(DEF));
    if (s && typeof s === 'object') { Object.keys(out).forEach(function (k) { if (s[k] !== undefined) { out[k] = typeof out[k] === 'object' && !Array.isArray(out[k]) ? Object.assign(out[k], s[k]) : s[k]; } }); }
    var want = /[#&]room=([a-z]+)/.exec(location.hash); if (want && ROOM_NAME[want[1]]) { out.room = want[1]; }
    if (!ROOM_NAME[out.room]) { out.room = 'kitchen'; }
    if (!COL[out.cols.A]) { out.cols.A = DEF.cols.A; } if (!COL[out.cols.B]) { out.cols.B = DEF.cols.B; }
    return out;
  }
  function link() {
    var b = btoa(unescape(encodeURIComponent(JSON.stringify(S)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return location.origin + location.pathname + '#p=' + b;
  }
  function save() {
    try { localStorage.setItem('kk_plan', JSON.stringify(S)); } catch (e) { /* private window */ }
    try { history.replaceState(null, '', link()); } catch (e) { /* file:// */ }
  }

  // ---------- the plan (the sales quick quote's own rules)
  function m(v, lo, hi) { v = parseFloat(String(v).replace(',', '.')); return isNaN(v) ? lo : Math.max(lo, Math.min(hi, v)); }
  function plan() {
    var r = S.room, k = S.k;
    if (r === 'kitchen') {
      var nC = { i: 0, l: 1, u: 2 }[k.shape] || 0;
      return P.kitchen({ corners: nC, corner: k.corner, lens: [m(k.A, 0.6, 9), m(k.B, 0.6, 9), m(k.C, 0.6, 9)], sink: !!k.sink, oven: !!k.oven,
        wallsOn: !!k.walls, drawers: k.drawers, perBox: k.per, tall: k.tall, alu: k.walls ? k.alu : 0, top: 0 });
    }
    if (r === 'wardrobe') { return P.wardrobe({ w: m(S.w.W, 0.5, 9), h: m(S.w.H, 2, 3.2), doors: S.w.doors, drawers: S.w.draw, n: S.w.n }); }
    if (r === 'closet') { return P.closet({ w: m(S.c.W, 0.5, 9), h: m(S.c.H, 2, 3.2) }); }
    if (r === 'tv') { return P.tv({ w: m(S.t.W, 0.6, 6), style: S.t.style }); }
    if (r === 'laundry') { return P.laundry({ w: m(S.l.W, 0.7, 6), machines: S.l.m, wallsOn: !!S.l.walls }); }
    return P.shelf({ w: m(S.s.W, 0.4, 6), h: m(S.s.H, 0.6, 2.4) });
  }
  function swapsNow() { return S.swaps[S.room] || (S.swaps[S.room] = {}); }
  // the plan with the visitor's swaps written in: what is built, listed and priced
  function planned() {
    var p = plan(), sw = swapsNow();
    p.walls.forEach(function (w, wi) {
      var all = w.base.concat(w.wall, w.tall).map(function (key, bi) { var s = sw[wi + ':' + bi]; return s && K[s] && K[s].w === K[key].w ? s : key; });
      w.base = all.slice(0, w.base.length); w.wall = all.slice(w.base.length, w.base.length + w.wall.length); w.tall = all.slice(w.base.length + w.wall.length);
    });
    return p;
  }

  // ---------- the answers on the page
  function showFor() {
    $$('.rooms6 button').forEach(function (b) { var on = b.dataset.room === S.room; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    $$('[data-for]').forEach(function (el) { el.hidden = el.dataset.for !== S.room; });
    var sh = S.k.shape;
    $$('.shapes button').forEach(function (b) { var on = b.dataset.shape === sh; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    $$('[data-wall]').forEach(function (el) { el.hidden = +el.dataset.wall > ({ i: 0, l: 1, u: 2 }[sh] || 0); });
    $('[data-corner]').hidden = sh === 'i';
    mark('[data-corner] button', 'corner', S.k.corner);
    mark('[data-per]', 'per', String(S.k.per)); mark('[data-wdoors]', 'wdoors', S.w.doors); mark('[data-wdraw]', 'wdraw', S.w.draw);
    mark('[data-wn]', 'wn', String(S.w.n)); mark('[data-tv]', 'tv', S.t.style); mark('[data-lm]', 'lm', String(S.l.m));
    $('[data-show="drawers"]').hidden = !S.k.drawers; $('[data-show="walls"]').hidden = !S.k.walls; $('[data-show="wdn"]').hidden = S.w.draw === 'none';
    $$('.stp').forEach(function (el) { $('output', el).textContent = S.k[el.dataset.k]; });
  }
  function mark(sel, key, v) { $$(sel).forEach(function (b) { var on = b.dataset[key] === v; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); }
  function fill() {
    $('#kA').value = S.k.A; $('#kB').value = S.k.B; $('#kC').value = S.k.C;
    $('#kSink').checked = !!S.k.sink; $('#kOven').checked = !!S.k.oven; $('#kWall').checked = !!S.k.walls;
    $('#wW').value = S.w.W; $('#wH').value = S.w.H; $('#cW').value = S.c.W; $('#cH').value = S.c.H;
    $('#tW').value = S.t.W; $('#lW').value = S.l.W; $('#lWall').checked = !!S.l.walls; $('#sW').value = S.s.W; $('#sH').value = S.s.H;
  }
  function seg(sel, key, fn) { $$(sel).forEach(function (b) { b.addEventListener('click', function () { fn(b.dataset[key]); changed(true); }); }); }
  seg('.rooms6 button', 'room', function (v) { S.room = v; });
  seg('.shapes button', 'shape', function (v) { S.k.shape = v; S.swaps.kitchen = {}; });
  seg('[data-corner] button', 'corner', function (v) { S.k.corner = v; S.swaps.kitchen = {}; });
  seg('[data-per]', 'per', function (v) { S.k.per = +v; });
  seg('[data-wdoors]', 'wdoors', function (v) { S.w.doors = v; S.swaps.wardrobe = {}; });
  seg('[data-wdraw]', 'wdraw', function (v) { S.w.draw = v; S.swaps.wardrobe = {}; });
  seg('[data-wn]', 'wn', function (v) { S.w.n = +v; S.swaps.wardrobe = {}; });
  seg('[data-tv]', 'tv', function (v) { S.t.style = v; S.swaps.tv = {}; });
  seg('[data-lm]', 'lm', function (v) { S.l.m = +v; S.swaps.laundry = {}; });
  [['#kA', 'k', 'A'], ['#kB', 'k', 'B'], ['#kC', 'k', 'C'], ['#wW', 'w', 'W'], ['#wH', 'w', 'H'], ['#cW', 'c', 'W'], ['#cH', 'c', 'H'],
   ['#tW', 't', 'W'], ['#lW', 'l', 'W'], ['#sW', 's', 'W'], ['#sH', 's', 'H']].forEach(function (f) {
    $(f[0]).addEventListener('input', function (e) { S[f[1]][f[2]] = e.target.value; S.swaps[S.room] = {}; changed(); });
  });
  [['#kSink', 'k', 'sink'], ['#kOven', 'k', 'oven'], ['#kWall', 'k', 'walls'], ['#lWall', 'l', 'walls']].forEach(function (f) {
    $(f[0]).addEventListener('change', function (e) { S[f[1]][f[2]] = e.target.checked ? 1 : 0; S.swaps[S.room] = {}; changed(true); });
  });
  $$('.stp').forEach(function (el) {
    var bs = $$('button', el), k = el.dataset.k, lo = +el.dataset.min, hi = +el.dataset.max;
    bs[0].addEventListener('click', function () { S.k[k] = Math.max(lo, (+S.k[k] || 0) - 1); S.swaps.kitchen = {}; changed(true); });
    bs[1].addEventListener('click', function () { S.k[k] = Math.min(hi, (+S.k[k] || 0) + 1); S.swaps.kitchen = {}; changed(true); });
  });

  // ---------- the summary
  function summary(p) {
    var items = P.items(p), n = 0, html = '';
    items.forEach(function (it) {
      var k = K[it.key]; n += it.qty;
      var bits = []; if (k.doors) bits.push(T(k.doors > 1 ? '{n} doors' : '{n} door', { n: k.doors })); if (k.drawers) bits.push(T(k.drawers > 1 ? '{n} drawers' : '{n} drawer', { n: k.drawers }));
      if (k.inner) bits.push(T('{n} inner', { n: k.inner })); if (k.alu) bits.push(T('aluminium glass'));
      html += '<li><span><b>' + esc(k.name) + '</b><small>' + [k.w + ' × ' + (k.h + (k.toe || 0)) + ' × ' + k.d + ' mm'].concat(bits).join(' · ') + '</small></span><span>× ' + it.qty + '</span></li>';
    });
    $('#lines').innerHTML = html || '<li><span>' + T('No cabinet fits yet: make the wall longer.') + '</span><span></span></li>';
    $('#sumCount').textContent = $('#mbCount').textContent = T(n === 1 ? '{n} cabinet' : '{n} cabinets', { n: n });
    $('#words').textContent = p.words.filter(function (w) { return !/ m worktop$/.test(w); }).map(tw).join(' · ');
    var free = []; p.walls.forEach(function (w, i) { if (w.baseFree > 0) free.push((p.walls.length > 1 ? T('Wall {w}', { w: 'ABC'[i] }) + ': ' : '') + T('{n} cm', { n: Math.round(w.baseFree / 10) })); });
    $('#free').textContent = free.length ? T('Left over at the end of the run (closed with a filler at the visit): {x}.', { x: free.join(', ') }) : '';
    $('#estBtn').disabled = $('#mbBtn').disabled = !n;
    if (S.room === 'kitchen' && S.k.walls && S.k.alu) {
      var got = 0; items.forEach(function (it) { if (K[it.key].alu && P.topRow(K[it.key])) got += it.qty; });
      if (got < S.k.alu) $('#free').textContent += (got ? ' ' : '') + T('Glass doors come on 600 and 900 wide wall units: your walls took {n}. Tap a wall unit in 3D to choose glass where it fits.', { n: got });
    }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- the 3D
  var api = null, stage = $('#stage'), cur = null, picked = null, slot = 'A', fam = 'all';
  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.appendChild(s); }); }
  function start3d() {
    loadScript(ver('js/three.min.js')).then(function () { return loadScript(ver('js/rooms3d.js')); }).then(function () {
      api = window.KKROOMS.init(stage, { colours: KD.colours, defaults: [S.cols.A, S.cols.B], base: BASE, onChange: function () {}, onPick: pick });
      if (!api) { stage.classList.add('off'); return; }
      window.__plan = { api: api, state: S, planned: planned, pick: pick, room: function () { return cur; }, set: function (f) { f(S); fill(); changed(true); } };
      draw(true);
    }).catch(function () { stage.classList.add('off'); });
  }
  function draw() {
    var p = planned();
    summary(p);
    if (!api) { return; }
    var lay = P.layout(p), shape = S.room === 'kitchen' ? S.k.shape : 'i';
    cur = window.KKPLANROOM.build('plan', ROOM_NAME[S.room], shape, lay, K, KD.mats, { worktop: S.room === 'kitchen' || S.room === 'laundry' });
    api.state.cols.plan = [S.cols.A, S.cols.B];
    api.load(cur);
    if (picked) { var ci = idxOf(picked); if (ci >= 0) { setTimeout(function () { api.select(ci); }, 30); showPick(ci); } else { pick(-1); } }
  }
  function idxOf(pk) { if (!cur) return -1; for (var i = 0; i < cur.cabs.length; i++) { if (cur.cabs[i].wall === pk.wall && cur.cabs[i].i === pk.i) return i; } return -1; }
  function pick(ci) {
    if (ci < 0 || !cur || !cur.cabs[ci]) { picked = null; $('#pick').hidden = true; if (api) api.select(-1); return; }
    picked = { wall: cur.cabs[ci].wall, i: cur.cabs[ci].i }; api.select(ci); showPick(ci); hint();
  }
  function showPick(ci) {
    var c = cur.cabs[ci], k = K[c.key], opts = [c.key].concat(P.swapsFor(c.key));
    $('#pkName').textContent = k.name; $('#pkSize').textContent = T('{w} mm wide', { w: k.w }) + ' · ' + T(opts.length > 1 ? 'change it for:' : 'no other cabinet of this width; tap its doors in 3D to open them');
    $('#pkOpts').innerHTML = opts.length > 1 ? opts.map(function (key) {
      var o = K[key], d = []; if (o.doors) d.push(T(o.doors > 1 ? '{n} doors' : '{n} door', { n: o.doors })); if (o.drawers) d.push(T(o.drawers > 1 ? '{n} drawers' : '{n} drawer', { n: o.drawers })); if (o.inner) d.push(T('{n} inner', { n: o.inner })); if (o.alu) d.push(T('glass')); if (o.shelves && !o.doors) d.push(T('{n} shelves', { n: o.shelves }));
      return '<button data-key="' + esc(key) + '"' + (key === c.key ? ' class="on"' : '') + '>' + esc(o.name) + '<small>' + d.join(' · ') + '</small></button>';
    }).join('') : '';
    $('#pick').hidden = false;
    $$('#pkOpts button').forEach(function (b) {
      b.addEventListener('click', function () { swapsNow()[picked.wall + ':' + picked.i] = b.dataset.key; changed(true); });
    });
  }
  $('#pkX').addEventListener('click', function () { pick(-1); });
  function hint() { var h = $('#rHint'); if (h) h.style.opacity = 0; }
  stage.addEventListener('pointerdown', hint, { once: true });

  // ---------- colours: fronts + body, Klever's real codes
  function swStyle(el, code) { var c = COL[code]; if (!c) return; el.style.backgroundColor = c.hex; el.style.backgroundImage = c.tile ? 'url(' + ver('img/tex/' + code + '.jpg') + ')' : 'none'; }
  function buildSwatches() {
    var order = { matt: 0, gloss: 1, wood: 2, stone: 3, linen: 4, mdf: 5 };
    var list = Object.keys(COL).map(function (k) { return COL[k]; }).sort(function (a, b) { return (order[a.finish] - order[b.finish]) || (a.code < b.code ? -1 : 1); });
    $('#swatches').innerHTML = '';
    list.forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.code = c.code; b.dataset.fam = c.finish;
      b.title = c.code + ' · ' + FIN[c.finish]; b.setAttribute('aria-label', b.title); b.innerHTML = '<span>' + c.code.replace('KK', '') + '</span>'; swStyle(b, c.code);
      b.addEventListener('click', function () { S.cols[slot] = c.code; if (api) api.setColour(slot, c.code); syncCols(); save(); });
      $('#swatches').appendChild(b);
    });
    filter(); syncCols();
  }
  function filter() { $$('#swatches button').forEach(function (b) { b.style.display = fam === 'all' || b.dataset.fam === fam ? '' : 'none'; }); }
  function syncCols() {
    ['A', 'B'].forEach(function (s) { var c = COL[S.cols[s]]; $('#code' + s).textContent = c.code + ' · ' + FIN[c.finish]; swStyle($('#sw' + s), c.code); });
    $$('#swatches button').forEach(function (b) { b.classList.toggle('on', b.dataset.code === S.cols[slot]); });
  }
  $$('.plan .tgt button').forEach(function (b) { b.addEventListener('click', function () { slot = b.dataset.slot; $$('.plan .tgt button').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); }); syncCols(); }); });
  $$('#fam button').forEach(function (b) { b.addEventListener('click', function () { fam = b.dataset.fam; $$('#fam button').forEach(function (x) { x.classList.toggle('on', x === b); }); filter(); }); });

  // ---------- change -> plan -> 3D (typing waits a moment; a tap is at once)
  var tmr = null;
  function changed(now) { showFor(); save(); clearTimeout(tmr); if (now) { draw(); } else { tmr = setTimeout(draw, 260); } }

  // ---------- share + estimate
  $('#shareBtn').addEventListener('click', function () {
    var u = link(), b = $('#shareBtn');
    (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { b.textContent = T('Link copied'); }, function () { prompt(T('Copy this link:'), u); })
      .then(function () { setTimeout(function () { b.textContent = T('Copy the link to this plan'); }, 2500); });
  });
  var modal = $('#est');
  function openEst() { modal.hidden = false; $('#estForm').hidden = false; $('#estOut').hidden = true; setTimeout(function () { $('#eName').focus(); }, 30); }
  function closeEst() { modal.hidden = true; }
  $('#estBtn').addEventListener('click', openEst); $('#mbBtn').addEventListener('click', openEst); $('#estX').addEventListener('click', closeEst);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeEst(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeEst(); });
  function say(t, cls) { var s = $('#eStatus'); s.textContent = t; s.className = 'status' + (cls ? ' ' + cls : ''); }
  function money(n) { return T('Br {n}', { n: Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) }); }
  $('#eForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#eName').value.trim(), phone = $('#ePhone').value.replace(/[^\d+]/g, ''), area = $('#eArea').value;
    if (name.length < 2) { say(T('Please write your name.'), 'err'); $('#eName').focus(); return; }
    if (phone.replace(/\D/g, '').length < 9) { say(T('Please write a phone number we can call (for example 0911 234 567).'), 'err'); $('#ePhone').focus(); return; }
    if (!area) { say(T('Please choose the sub-city.'), 'err'); $('#eArea').focus(); return; }
    var p = planned();
    var body = { name: name, phone: phone, area: area, message: $('#eMsg').value.trim().slice(0, 600), room: S.room, roomName: ROOM_NAME[S.room],
      words: p.words.filter(function (w) { return !/ m worktop$/.test(w); }), items: P.items(p).filter(function (it) { return K[it.key].type !== 'top'; }),
      front: S.cols.A, body: S.cols.B, link: link(), lang: document.documentElement.lang || 'en', kinds: KD.ver };
    var btn = $('#eForm [type=submit]'); btn.disabled = true; say(T('Working out your estimate…'));
    fetch(API + '/v1/site/estimate-lead', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) { throw new Error(j.error || 'failed'); } return j; }); })
      .then(function (j) {
        $('#eTotal').textContent = money(j.total);
        $('#eNote').textContent = (j.vat ? T('Including {v}% VAT.', { v: j.vat }) + ' ' : '') + T('For the cabinets in {f} fronts and {b} body, at our standard sizes. The real price is the proforma after we measure your room.', { f: COL[S.cols.A].code, b: COL[S.cols.B].code });
        $('#eLines').innerHTML = (j.lines || []).map(function (l) { return '<li><span><b>' + esc(l.name) + '</b><small>× ' + l.qty + '</small></span><span>' + money(l.amount) + '</span></li>'; }).join('');
        $('#eLead').innerHTML = (j.lead ? '<b>' + esc(T('Request {n}', { n: j.lead })) + '</b>' : esc(T('We have your request.')) + ' ') + esc(T('We will call you on {p} to agree the day of your visit.', { p: phone }));
        if (j.tg) { $('#eTg').href = j.tg; }
        $('#estForm').hidden = true; $('#estOut').hidden = false;
      })
      .catch(function (err) {
        say(T(/limit/i.test(err.message) ? 'Too many estimates from this phone today. Please call 0963 999 992.' : 'It did not go through. Please try again, or call 0963 999 992 / write to @Klever_Kuche on Telegram.'), 'err');
      })
      .then(function () { btn.disabled = false; });
  });

  // ---------- nav (the home page's script is not on this page)
  var nav = $('#nav'), burger = $('.burger');
  burger.addEventListener('click', function () { var o = !nav.classList.contains('open'); nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', String(o)); });

  fill(); showFor(); buildSwatches(); summary(planned()); save();
  if ('IntersectionObserver' in window) { new IntersectionObserver(function (es, ob) { if (es[0].isIntersecting) { ob.disconnect(); start3d(); } }, { rootMargin: '400px' }).observe(stage); } else { start3d(); }
})();
