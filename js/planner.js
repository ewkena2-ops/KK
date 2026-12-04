/* kleverkuche.com "Plan your room": the SALES PAGE'S quick quote (KleverKuche/tools/sales/app.js quickKitchen ...
   quickTv, fillRun, cornerOf, carries, layout), ported as pure functions that take their answers as arguments
   instead of reading the phone page's form. Same rules, same cabinets: the website's plan and a salesperson's
   quick quote for the same answers are the same boxes (tools/parity_test.mjs runs both).
   A plan is { room, walls: [{len, base[], wall[], tall[], baseFree, wallFree}], top, topN, words }. */
(function (root) {
  'use strict';
  var WALL_TOP = 2150;        // wall units hang with their top here, mm (app.js WALL_TOP)
  var TOPBOX_BOTTOM = 2100;   // a wardrobe top box stands on a 2000 tall + plinth (app.js TOPBOX_BOTTOM)
  var K = {};

  function init(kinds) { K = {}; (kinds || []).forEach(function (k) { K[k.key] = k; }); return K; }
  function kindsOfFamily(fam) {
    return Object.keys(K).map(function (k) { return K[k]; })
      .filter(function (k) { return k.family === fam; })
      .sort(function (a, b) { return b.w - a.w; });
  }
  // Fill a length with the widths of these families, largest first; what no width fits into stays free.
  function fillRun(len, fams) {
    var pool = [];
    fams.forEach(function (f) { pool = pool.concat(kindsOfFamily(f)); });
    pool.sort(function (a, b) { return b.w - a.w; });
    var out = [], left = Math.max(0, Math.round(len));
    while (left > 0) {
      var pick = null;
      for (var i = 0; i < pool.length; i++) { if (pool[i].w <= left + 1) { pick = pool[i]; break; } }
      if (!pick) { break; }
      out.push(pick.key); left -= pick.w;
    }
    return { keys: out, free: left };
  }
  function firstOf(fam, w) {
    var ks = kindsOfFamily(fam);
    for (var i = 0; i < ks.length; i++) { if (ks[i].w === w) { return ks[i]; } }
    return ks[ks.length - 1] || null;
  }
  function topRow(kind) { return kind.type === 'wall' || kind.type === 'langage' || /^Corner Wall/.test(kind.family || ''); }
  function tallUnit(kind) { return kind.type === 'tall' || /^Corner Tall/.test(kind.family || '') || (kind.type === 'open' && kind.h >= 1500); }
  function bandOf(kind) {
    var toe = kind.toe || 0;
    if (topRow(kind)) { return { y: kind.type === 'langage' ? TOPBOX_BOTTOM : WALL_TOP - kind.h, h: kind.h, toe: 0 }; }
    return { y: 0, h: kind.h + toe, toe: toe };
  }
  function cornerOf(kind) {
    if (!kind || !kind.corner) { return null; }
    var l = kind.corner === 'l';
    return { here: kind.w, next: l ? (kind.ret || kind.w) : kind.d, blind: l ? 0 : (kind.ret || 0), tall: tallUnit(kind), top: topRow(kind) };
  }
  function clampInt(v, lo, hi, fb) { v = Math.round(Number(v)); return isNaN(v) ? fb : Math.max(lo, Math.min(hi, v)); }
  function metres(v) { v = Number(v); return isNaN(v) || v < 0 ? 0 : v; }

  // THE KITCHEN (app.js quickKitchen). o: { corners 0|1|2, corner 'blind'|'l', lens [m,m,m], tall n, top m,
  // wallsOn, sink, oven, drawers n, perBox 1..3, alu n }
  function kitchen(o) {
    var nC = clampInt(o.corners, 0, 2, 0);
    var lens = [metres(o.lens && o.lens[0]), metres(o.lens && o.lens[1]), metres(o.lens && o.lens[2])].slice(0, nC + 1)
      .map(function (m) { return Math.round(m * 1000); });
    var tall = clampInt(o.tall, 0, 20, 0), top = metres(o.top);
    var wallsOn = !!o.wallsOn;
    var cB = o.corner === 'l' ? firstOf('Corner Base L', 900) : firstOf('Corner Base Blind', 1100);
    var cT = o.corner === 'l' ? firstOf('Corner Wall L', 600) : firstOf('Corner Wall Blind', 900);
    var tk = firstOf('Tall Larder 3-Door', 600), tallKeys = [];
    for (var t = 0; t < tall && tk; t++) { tallKeys.push(tk.key); }
    var fixed = [];
    if (o.sink && lens[0] >= 1500) { var s = firstOf('Base Sink', 900); if (s) { fixed.push(s); } }
    if (o.oven) { var ov = firstOf('Base Oven', 600); if (ov) { fixed.push(ov); } }
    var nDr = clampInt(o.drawers, 0, 20, 0);
    var perBox = clampInt(o.perBox === undefined ? 3 : o.perBox, 1, 3, 3);
    var dr = perBox === 1 ? firstOf('Base Drawer over Doors', 600) : perBox === 2 ? firstOf('Base Drawers x2', 600) : firstOf('Base Drawers x3', 600);
    for (var i = 0; i < nDr && dr; i++) { fixed.push(dr); }
    var nAlu = clampInt(o.alu, 0, 20, 0), aluLeft = nAlu;
    var walls = [], carryB = 0, carryT = 0;
    lens.forEach(function (L, wi) {
      var last = wi === lens.length - 1;
      var cornerB = !last && cB ? cB : null, cornerT = !last && wallsOn && cT ? cT : null;
      var tallW = last && tk ? tallKeys.length * tk.w : 0;
      var baseAvail = L - carryB - (cornerB ? cornerB.w : 0) - tallW;
      var fx = wi === 0 ? fixed.slice() : [];
      var used = 0; fx.forEach(function (k) { used += k.w; });
      while (used > baseAvail && fx.length) { used -= fx.pop().w; }
      if (wi === 0) { fixed = fixed.slice(fx.length); }
      else if (fixed.length) { fx = fixed.slice(); used = 0; fx.forEach(function (k) { used += k.w; }); while (used > baseAvail && fx.length) { used -= fx.pop().w; } fixed = fixed.slice(fx.length); }
      var fill = fillRun(Math.max(0, baseAvail - used), ['Base 2-Door', 'Base 1-Door']);
      var half = Math.ceil(fill.keys.length / 2);
      var baseKeys = fill.keys.slice(0, half).concat(fx.map(function (k) { return k.key; }), fill.keys.slice(half));
      if (cornerB) { baseKeys.push(cornerB.key); }
      var topAvail = wallsOn ? L - carryT - (cornerT ? cornerT.w : 0) - tallW : 0;
      var wf = wallsOn ? fillRun(Math.max(0, topAvail), ['Wall 2-Door', 'Wall 1-Door']) : { keys: [], free: 0 };
      var wallKeys = wf.keys.slice();
      if (nAlu > 0) {
        for (var ai = 0; ai < wallKeys.length && aluLeft > 0; ai++) {
          var pw = K[wallKeys[ai]];
          if (!pw || pw.alu) { continue; }
          var swap = firstOf(pw.family + ' alu glass', pw.w);
          if (swap && swap.w === pw.w) { wallKeys[ai] = swap.key; aluLeft -= 1; }
        }
      }
      if (cornerT) { wallKeys.push(cornerT.key); }
      walls.push({ len: L, base: baseKeys, wall: wallKeys, tall: last ? tallKeys : [], baseFree: fill.free, wallFree: wf.free });
      carryB = cornerB ? cornerOf(cornerB).next : 0;
      carryT = cornerT ? cornerOf(cornerT).next : 0;
    });
    var wt = firstOf('Worktop', 1200);
    var words = lens.map(function (l, i) { return 'Wall ' + String.fromCharCode(65 + i) + ' ' + (l / 1000) + ' m'; });
    if (nC) { words.push(nC + ' corner' + (nC > 1 ? 's' : '') + ' (' + (o.corner === 'l' ? 'L unit' : 'blind') + ')'); }
    if (o.oven) { words.push('oven in a base'); }
    if (nDr) { words.push(nDr + ' × ' + perBox + '-drawer'); }
    if (nAlu) { words.push((nAlu - aluLeft) + ' alu glass'); }
    words.push(tall + ' tall', (wallsOn ? 'wall units above' : 'no wall units'), top + ' m worktop');
    return { room: 'kitchen', walls: walls, top: wt ? wt.key : null, topN: wt && top > 0 ? Math.ceil(top * 1000 / wt.w) : 0, words: words };
  }
  // THE CLOSET, a fitted run by its metres (app.js quickCloset). o: { w m, h m }
  function closet(o) {
    var w = Math.round(metres(o.w) * 1000), h = metres(o.h);
    var fill = fillRun(w, ['Wardrobe Tall 2-Door', 'Wardrobe Tall 1-Door']);
    var tops = [];
    if (h >= 2.5) { fill.keys.forEach(function (key) { var tb = firstOf('Wardrobe Top Box', K[key].w); if (tb && tb.w === K[key].w) { tops.push(tb.key); } }); }
    return { room: 'closet', walls: [{ len: w, base: fill.keys, wall: tops, tall: [], baseFree: fill.free, wallFree: 0 }], top: null, topN: 0,
             words: [(w / 1000) + ' × ' + h + ' m closet'] };
  }
  // THE WARDROBE by its metres + doors + drawers (app.js quickWardrobe). o: { w m, h m, doors 'board'|'alu',
  // drawers 'none'|'under'|'inner', n 1..3 }
  function wardrobe(o) {
    var w = Math.round(metres(o.w) * 1000), h = metres(o.h);
    var nd = clampInt(o.n === undefined ? 2 : o.n, 1, 3, 2);
    var tag = o.drawers === 'under' ? ' ' + nd + '-Drawer' : o.drawers === 'inner' ? ' ' + nd + '-Inner' : '';
    var alu = o.doors === 'alu' ? ' alu glass' : '';
    var fams = ['Wardrobe Tall 2-Door' + tag + alu, 'Wardrobe Tall 1-Door' + tag + alu];
    if (!kindsOfFamily(fams[0]).length) { fams = ['Wardrobe Tall 2-Door', 'Wardrobe Tall 1-Door']; tag = ''; alu = ''; }
    var fill = fillRun(w, fams);
    var keys = fill.keys, n = 0, covered = 0;
    keys.forEach(function (key) { covered += K[key].w; n += K[key].doors || (K[key].w >= 1000 ? 2 : 1); });
    var tops = [];
    if (h >= 2.5) { keys.forEach(function (key) { var tb = firstOf('Wardrobe Top Box', K[key].w); if (tb && tb.w === K[key].w) { tops.push(tb.key); } }); }
    var cover = 'cabinets cover ' + (covered / 1000) + ' m' + (fill.free > 0 ? ', ' + (fill.free / 1000) + ' m left free' : '');
    var words = [n + '-door wardrobe, ' + (w / 1000) + ' m wide, ' + h + ' m high', cover];
    if (alu) { words.push('aluminium glass doors'); }
    if (tag) { words.push(nd + (o.drawers === 'under' ? ' drawers under the doors' : ' inner drawers behind the doors') + ' in each module'); }
    return { room: 'wardrobe', walls: [{ len: w, base: keys, wall: tops, tall: [], baseFree: fill.free, wallFree: 0 }], top: null, topN: 0, words: words, doorsN: n };
  }
  // LAUNDRY (app.js quickLaundry). o: { w m, machines 1|2|3 (3 = stacked), wallsOn }
  function laundry(o) {
    var L = Math.round(metres(o.w) * 1000), lm = clampInt(o.machines, 1, 3, 1), wallsOn = !!o.wallsOn;
    var house = firstOf('Laundry Housing', 650), stack = firstOf('Laundry Stack', 650);
    var talls = [];
    if (lm === 3 && stack) { talls.push(stack.key); }
    else if (house) { for (var i = 0; i < (lm === 2 ? 2 : 1); i++) { talls.push(house.key); } }
    var tallW = 0; talls.forEach(function (k) { tallW += K[k].w; });
    var avail = Math.max(0, L - tallW);
    var fill = fillRun(avail, ['Base 2-Door', 'Base 1-Door']);
    var wf = wallsOn ? fillRun(avail, ['Wall 2-Door', 'Wall 1-Door']) : { keys: [], free: 0 };
    var wt = firstOf('Worktop', 1200);
    var words = [(L / 1000) + ' m wall', lm === 3 ? 'washer + dryer stacked' : lm === 2 ? 'washer + dryer' : '1 washer', wallsOn ? 'wall units above' : 'no wall units'];
    return { room: 'laundry', walls: [{ len: L, base: fill.keys, wall: wf.keys, tall: talls, baseFree: fill.free, wallFree: wf.free }],
             top: wt ? wt.key : null, topN: wt && avail > 0 ? Math.ceil(avail / wt.w) : 0, words: words };
  }
  // OPEN SHELVES (app.js quickShelf). o: { w m, h m }
  function shelf(o) {
    var w = Math.round(metres(o.w) * 1000), h = metres(o.h);
    var fill = fillRun(w, h >= 1.5 ? ['Open Shelf Tall'] : ['Open Shelf Low']);
    return { room: 'shelf', walls: [{ len: w, base: fill.keys, wall: [], tall: [], baseFree: fill.free, wallFree: 0 }], top: null, topN: 0,
             words: [(w / 1000) + ' x ' + h + ' m open shelves'] };
  }
  // TV UNIT (app.js quickTv). o: { w m, style 'drawers'|'doors' }
  function tv(o) {
    var w = Math.round(metres(o.w) * 1000);
    var open = firstOf('TV Open Unit', w >= 1500 ? 900 : 600);
    var fam = o.style === 'doors' ? 'TV Door Unit' : 'TV Drawer Unit';
    var fill = fillRun(Math.max(0, w - (open ? open.w : 0)), [fam]);
    var half = Math.ceil(fill.keys.length / 2);
    var keys = fill.keys.slice(0, half).concat(open ? [open.key] : [], fill.keys.slice(half));
    return { room: 'tv', walls: [{ len: w, base: keys, wall: [], tall: [], baseFree: fill.free, wallFree: 0 }], top: null, topN: 0,
             words: [(w / 1000) + ' m TV unit, ' + (o.style === 'doors' ? 'doors' : 'drawers')] };
  }

  // Every box of a plan once per piece (base, wall, tall per wall), then the worktop lengths: what is priced.
  function items(plan) {
    var at = {}, out = [];
    function add(key, n) { if (at[key] === undefined) { at[key] = out.length; out.push({ key: key, qty: 0 }); } out[at[key]].qty += n; }
    plan.walls.forEach(function (w) { w.base.concat(w.wall, w.tall).forEach(function (k) { add(k, 1); }); });
    if (plan.top && plan.topN) { add(plan.top, plan.topN); }
    return out;
  }
  // THE RUN LAID OUT, wall by wall (app.js carries + layout over the boxes quickPlace writes: base, wall, tall).
  // swaps: { "<wall>:<index in that wall's boxes>": key } -- a box the visitor changed for another of its width.
  function layout(plan, swaps) {
    swaps = swaps || {};
    var out = [], carry = { b: 0, t: 0 };
    plan.walls.forEach(function (w, wi) {
      var boxes = w.base.concat(w.wall, w.tall).map(function (k, bi) { return swaps[wi + ':' + bi] || k; });
      var xb = carry.b, xt = carry.t, xl = 0, placed = [];
      boxes.forEach(function (key, bi) {
        var k = K[key]; if (!k) { return; }
        var band = bandOf(k), x;
        if (tallUnit(k)) { x = Math.max(xb, xt); xb = xt = x + k.w; }
        // A TOP BOX STANDS ON ITS WARDROBE (they are listed after the modules, in the same order): its own cursor from the
        // wall's start -- app.js runs it on the wall-unit cursor, which the tall modules have already pushed to the end
        else if (k.type === 'langage') { x = xl; xl += k.w; }
        else if (topRow(k)) { x = xt; xt += k.w; }
        else { x = xb; xb += k.w; }
        placed.push({ wall: wi, i: bi, key: key, kind: k, x: x, w: k.w, y: band.y, h: band.h });
      });
      // the corner that turns into the next wall: the last corner of each row (a tall corner takes both)
      var floor = null, hung = null;
      boxes.forEach(function (key) {
        var k = K[key], c = cornerOf(k); if (!c) { return; }
        if (c.tall) { floor = k; hung = k; } else if (c.top) { hung = k; } else { floor = k; }
      });
      carry = { b: floor ? cornerOf(floor).next : 0, t: hung ? cornerOf(hung).next : 0 };
      out.push({ len: w.len, placed: placed, run: Math.max(xb, xt) });
    });
    return out;
  }
  // Other kinds that could stand in this box's place: same row, same width, same type of room.
  function swapsFor(key) {
    var k = K[key]; if (!k || k.corner || k.type === 'top' || k.type === 'panel' || k.type === 'filler') { return []; }
    return Object.keys(K).map(function (x) { return K[x]; }).filter(function (o) {
      return o.key !== key && o.w === k.w && o.type === k.type && !o.corner && o.group !== 'Worktops' &&
        (topRow(o) === topRow(k)) && (tallUnit(o) === tallUnit(k)) &&
        ((/^Wardrobe/.test(o.family) === /^Wardrobe/.test(k.family)) && (/^TV/.test(o.family) === /^TV/.test(k.family)) &&
         (/^Laundry/.test(o.family) === /^Laundry/.test(k.family)) && (/^Open Shelf/.test(o.family) === /^Open Shelf/.test(k.family)));
    }).sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (o) { return o.key; });
  }

  var api = { init: init, kitchen: kitchen, closet: closet, wardrobe: wardrobe, laundry: laundry, shelf: shelf, tv: tv,
              items: items, layout: layout, swapsFor: swapsFor, fillRun: fillRun, firstOf: firstOf, cornerOf: cornerOf,
              bandOf: bandOf, topRow: topRow, tallUnit: tallUnit, kinds: function () { return K; }, WALL_TOP: WALL_TOP };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; } else { root.KKPLAN = api; }
})(typeof window !== 'undefined' ? window : this);
