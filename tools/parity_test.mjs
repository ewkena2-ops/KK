// PARITY: the website planner (js/planner.js over the PUBLIC js/kinds-data.js) must make the same plans as the sales
// phone's quick quote (KleverKuche/tools/sales/app.js over the office's sales sheet) for the same answers.
//   node tools/parity_test.mjs <sales_sheet.json>
// The original functions are cut out of app.js by name and run with the answers typed into stand-in form fields.
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const APP = 'C:/Users/ewkena/Desktop/klever/Klever Kuche/klever-kuche/KleverKuche_plugin/KleverKuche/tools/sales/app.js';
const sheet = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const app = fs.readFileSync(APP, 'utf8');

function cut(name) {   // a function's whole source, by brace matching from `function name(`
  const at = app.indexOf('function ' + name + '(');
  if (at < 0) throw new Error('not in app.js: ' + name);
  let i = app.indexOf('{', at), depth = 0;
  for (; i < app.length; i++) { if (app[i] === '{') depth++; else if (app[i] === '}') { depth--; if (depth === 0) break; } }
  return app.slice(at, i + 1);
}
const NAMES = ['r2', 'kindsOfFamily', 'fillRun', 'firstOf', 'topRow', 'tallUnit', 'cornerOf', 'num', 'secSize',
  'quickKitchen', 'quickCloset', 'quickWardrobe', 'quickLaundry', 'quickShelf', 'quickTv'];
const ctx = { K: {}, Q: {}, form: {}, SEC: {}, Math, String, Object, parseFloat, isNaN };
sheet.kinds.forEach((k) => { ctx.K[k.key] = k; });
vm.createContext(ctx);
vm.runInContext(`
  function $(id) { var f = form[id]; return { value: f === undefined ? '' : String(f), checked: !!f, set textContent(v) {} }; }
  function cur() { return SEC; }
  ${NAMES.map(cut).join('\n')}
`, ctx);

global.window = undefined;
const P = require('../js/planner.js');
const pub = (() => { const w = {}; vm.runInNewContext(fs.readFileSync(new URL('../js/kinds-data.js', import.meta.url), 'utf8'), { window: w }); return w.KK_KINDS; })();
P.init(pub.kinds);

const cases = [
  ['kitchen', { Q: { corners: 0, corner: 'blind' }, f: { qA: 3.6, qSink: 1, qWallOn: 1, qDr: 1, qDrN: 3, qTall: 0, qTop: 0 } },
    { corners: 0, corner: 'blind', lens: [3.6], sink: true, wallsOn: true, drawers: 1, perBox: 3, tall: 0, top: 0 }],
  ['kitchen', { Q: { corners: 1, corner: 'blind' }, f: { qA: 3.2, qB: 2.4, qSink: 1, qWallOn: 1, qDr: 2, qDrN: 3, qAlu: 2, qTall: 1, qTop: 0 } },
    { corners: 1, corner: 'blind', lens: [3.2, 2.4], sink: true, wallsOn: true, drawers: 2, perBox: 3, alu: 2, tall: 1, top: 0 }],
  ['kitchen', { Q: { corners: 2, corner: 'l' }, f: { qA: 2.4, qB: 3.0, qC: 2.0, qSink: 1, qOven: 1, qWallOn: 1, qDr: 1, qDrN: 2, qTall: 2, qTop: 0 } },
    { corners: 2, corner: 'l', lens: [2.4, 3.0, 2.0], sink: true, oven: true, wallsOn: true, drawers: 1, perBox: 2, tall: 2, top: 0 }],
  ['kitchen', { Q: { corners: 0, corner: 'blind' }, f: { qA: 1.2, qSink: 1, qWallOn: 0, qDr: 3, qDrN: 1, qTop: 0 } },
    { corners: 0, corner: 'blind', lens: [1.2], sink: true, wallsOn: false, drawers: 3, perBox: 1, top: 0 }],
  ['kitchen', { Q: { corners: 1, corner: 'l' }, f: { qA: 4.1, qB: 1.9, qSink: 1, qWallOn: 1, qDr: 4, qDrN: 3, qAlu: 9, qTall: 1, qTop: 3 } },
    { corners: 1, corner: 'l', lens: [4.1, 1.9], sink: true, wallsOn: true, drawers: 4, perBox: 3, alu: 9, tall: 1, top: 3 }],
  ['closet', { f: { qCw: 2.4, qCh: 2.7 } }, { w: 2.4, h: 2.7 }],
  ['closet', { f: { qCw: 3.35, qCh: 2.4 } }, { w: 3.35, h: 2.4 }],
  ['wardrobe', { Q: { wda: 'alu', wdd: 'inner' }, f: { qWdW: 2.4, qWdH: 2.6, qWdN: 2 } }, { w: 2.4, h: 2.6, doors: 'alu', drawers: 'inner', n: 2 }],
  ['wardrobe', { Q: { wda: 'board', wdd: 'under' }, f: { qWdW: 1.8, qWdH: 2.4, qWdN: 3 } }, { w: 1.8, h: 2.4, doors: 'board', drawers: 'under', n: 3 }],
  ['wardrobe', { Q: { wda: 'board', wdd: 'none' }, f: { qWdW: 3.0, qWdH: 2.7, qWdN: 2 } }, { w: 3.0, h: 2.7, doors: 'board', drawers: 'none', n: 2 }],
  ['laundry', { Q: { lm: 3 }, f: { qLw: 2.4, qLWallOn: 1 } }, { w: 2.4, machines: 3, wallsOn: true }],
  ['laundry', { Q: { lm: 2 }, f: { qLw: 3.1, qLWallOn: 0 } }, { w: 3.1, machines: 2, wallsOn: false }],
  ['shelf', { f: { qSw: 1.8, qSh: 2.0 } }, { w: 1.8, h: 2.0 }],
  ['shelf', { f: { qSw: 2.3, qSh: 0.9 } }, { w: 2.3, h: 0.9 }],
  ['tv', { Q: { tvs: 'drawers' }, f: { qTw: 2.4 } }, { w: 2.4, style: 'drawers' }],
  ['tv', { Q: { tvs: 'doors' }, f: { qTw: 1.2 } }, { w: 1.2, style: 'doors' }],
];
const ORIG = { kitchen: 'quickKitchen', closet: 'quickCloset', wardrobe: 'quickWardrobe', laundry: 'quickLaundry', shelf: 'quickShelf', tv: 'quickTv' };
let fails = 0;
for (const [room, orig, mine] of cases) {
  ctx.Q = Object.assign({ tab: room, corners: 1, corner: 'blind', wdn: 3, lm: 1, tvs: 'drawers', wda: 'board', wdd: 'none' }, orig.Q || {});
  ctx.form = orig.f; ctx.SEC = {};
  const a = vm.runInContext(ORIG[room] + '()', ctx);
  const b = P[room](mine);
  const strip = (p) => JSON.stringify({ walls: p.walls, top: p.top, topN: p.topN, words: p.words });
  const ok = strip(a) === strip(b);
  if (!ok) fails++;
  const n = b.walls.reduce((s, w) => s + w.base.length + w.wall.length + w.tall.length, 0);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${room.padEnd(8)} ${JSON.stringify(mine).slice(0, 90).padEnd(92)} ${n} boxes`);
  if (!ok) { console.log('   sales :', strip(a).slice(0, 400)); console.log('   site  :', strip(b).slice(0, 400)); }
}
console.log(fails ? fails + ' FAILED' : 'ALL ' + cases.length + ' PLANS THE SAME AS THE SALES PAGE');
process.exit(fails ? 1 : 0);
