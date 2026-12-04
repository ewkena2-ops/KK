// node tools/cdp_rooms.mjs <url> <outDir> <width> <height> <mobile 0|1>
// Scrolls to the live 3D, waits for it, then shows each room (built, painted, evening, open) and shoots the stage.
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
await sleep(4000);
await ev(`(function(){var t=document.querySelector('#rooms'); var y=document.querySelector('#stage').getBoundingClientRect().top+scrollY-90; window.__lenis?window.__lenis.scrollTo(y,{immediate:true,force:true}):scrollTo(0,y)})()`);
for (let i = 0; i < 40; i++) { if (await ev('!!window.__rooms')) break; await sleep(500); }
console.log('3d ready:', await ev('!!window.__rooms'), 'off:', await ev(`document.querySelector('#stage').classList.contains('off')`));
const box = await ev(`JSON.stringify((function(){var b=document.querySelector('#rooms').getBoundingClientRect();return {x:0,y:Math.max(0,b.top),width:innerWidth,height:Math.min(innerHeight,b.height)}})())`);
const clip = JSON.parse(box);
const step = async (name, js, wait) => { if (js) await ev(js); await sleep(wait); await shot(name); };
await step('1-kitchen-built', '', 5200);
await step('2-kitchen-paint', `document.querySelector('[data-code="KKSM-04"]').click()`, 1500);
// colour check: the screen colour of a base drawer front vs the board's own colour
const probe = await ev(`(function(){var r=window.__rooms.room(),i=-1;r.parts.forEach(function(o,k){if(i<0&&o.mat==='A'&&o.mov===2)i=k});return JSON.stringify(window.__rooms.project(i))})()`);
fs.writeFileSync(`${outDir}/probe.json`, JSON.stringify({ at: JSON.parse(probe), code: 'KKSM-04' }));
await step('3-wardrobe', `document.querySelector('[data-room="wardrobe"]').click()`, 5200);
await step('4-wardrobe-open', `document.querySelector('#rOpen').click()`, 2200);
await step('5-closet', `document.querySelector('[data-room="closet"]').click()`, 6000);
await step('6-closet-evening', `document.querySelector('#rNight').click()`, 2600);
await step('7-tv-evening', `document.querySelector('[data-room="tv"]').click()`, 5200);
await step('8-tv-day-wood', `document.querySelector('#rNight').click(); document.querySelector('.tgt [data-slot=B]').click(); document.querySelector('[data-code="KKSW-02"]').click()`, 2600);
console.log('state', await ev(`JSON.stringify(window.__rooms.current())`), 'form cols after book click:', await ev(`(document.querySelector('#bookRoom').click(), document.querySelector('#fCols').value)`));
console.log('errors', errs.length ? errs.slice(0, 15).join('\n') : 'none');
ws.close(); proc.kill();
process.exit(0);
