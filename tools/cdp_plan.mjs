// node tools/cdp_plan.mjs <url of /plan/> <outDir> <width> <height> <mobile 0|1>
// Plan your room: straight / L / U kitchens, a picked + swapped cabinet, evening + open, the other five rooms.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const [, , url, outDir, W, H, MOB] = process.argv;
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 9400 + Math.floor(Math.random() * 400);
fs.mkdirSync(outDir, { recursive: true });
const proc = spawn(edge, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${outDir}/prof`, '--no-first-run', '--hide-scrollbars', '--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 60 && !ws; i++) {
  try { const t = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const pg = t.find((x) => x.type === 'page'); if (pg) ws = new WebSocket(pg.webSocketDebuggerUrl); } catch {}
  if (!ws) await sleep(300);
}
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errs = []; const reqUrl = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errs.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errs.push(m.params.type + ' ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
  if (m.method === 'Network.requestWillBeSent') reqUrl.set(m.params.requestId, m.params.request.url);
  if (m.method === 'Network.loadingFailed' && !/ERR_ABORTED/.test(m.params.errorText)) errs.push('NETFAIL ' + m.params.errorText + ' ' + (reqUrl.get(m.params.requestId) || '').slice(0, 120));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
const shot = async (name, clip) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 78, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); fs.writeFileSync(`${outDir}/${name}.jpg`, Buffer.from(r.result.data, 'base64')); };
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: MOB === '1' });
if (MOB === '1') await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Page.navigate', { url });
for (let i = 0; i < 60; i++) { if (await ev('!!(window.__plan && window.__plan.room())')) break; await sleep(500); }
console.log('3d ready:', await ev('!!(window.__plan && window.__plan.room())'), 'off:', await ev(`document.querySelector('#stage').classList.contains('off')`));
if (MOB === '1') await ev(`window.scrollTo(0, document.querySelector('#stage').getBoundingClientRect().top + scrollY - 80)`);
const set = (js) => `window.__plan.set(function (S) { ${js} })`;
const step = async (name, js, wait) => { if (js) await ev(js); await sleep(wait); await shot(name); };
const info = async () => JSON.parse(await ev(`JSON.stringify({cabs: window.__plan.room().cabs.length, doors: window.__plan.room().doors.length, drawers: window.__plan.room().drawers.length, lines: document.querySelectorAll('#lines li').length, count: document.querySelector('#sumCount').textContent, words: document.querySelector('#words').textContent})`));
await step('1-kitchen-straight', '', 5500); console.log('straight', JSON.stringify(await info()));
await step('2-kitchen-L', set("S.k.shape='l'; S.k.A=3.2; S.k.B=2.4;"), 3500); console.log('L', JSON.stringify(await info()));
await step('3-kitchen-U', set("S.k.shape='u'; S.k.A=2.4; S.k.B=3.0; S.k.C=2.0; S.k.corner='l';"), 3500); console.log('U', JSON.stringify(await info()));
await step('4-picked', `window.__plan.pick(3)`, 1200);
console.log('pick:', await ev(`document.querySelector('#pkName').textContent + ' | ' + document.querySelectorAll('#pkOpts button').length + ' options'`));
await step('5-swapped', `(function(){var b=document.querySelectorAll('#pkOpts button'); if (b[1]) b[1].click();})()`, 2200);
await step('6-evening-open', `window.__plan.pick(-1); document.querySelector('#rNight').click(); document.querySelector('#rOpen').click();`, 3000);
await step('7-wardrobe', `document.querySelector('#rNight').click(); document.querySelector('#rOpen').click(); document.querySelector('[data-room=wardrobe]').click();`, 5000); console.log('wardrobe', JSON.stringify(await info()));
await step('8-closet', `document.querySelector('[data-room=closet]').click(); document.querySelector('[data-slot=A]').click(); document.querySelector('[data-code="KKSW-02"]').click();`, 5000); console.log('closet', JSON.stringify(await info()));
await step('9-tv', `document.querySelector('[data-room=tv]').click();`, 4500); console.log('tv', JSON.stringify(await info()));
await step('10-laundry', `document.querySelector('[data-room=laundry]').click(); document.querySelector('[data-lm="2"]').click();`, 4500); console.log('laundry', JSON.stringify(await info()));
console.log('hash kept:', await ev(`location.hash.length > 20`), '| errors', errs.length ? errs.slice(0, 15).join('\n') : 'none');
ws.close(); proc.kill();
process.exit(0);
