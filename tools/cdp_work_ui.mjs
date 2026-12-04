// node tools/cdp_work_ui.mjs <url of /work/> <outDir> <width> <height> <mobile 0|1>
// The real rooms page as a visitor uses it: the grid, a job built with its intro, its rooms, its doors opened.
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
let id = 0; const pending = new Map(); const errs = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errs.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errs.push(m.params.type + ' ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
  if (m.method === 'Network.loadingFailed' && !/ERR_ABORTED/.test(m.params.errorText)) errs.push('NETFAIL ' + m.params.errorText);
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
const shot = async (name, clip) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 78, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); fs.writeFileSync(`${outDir}/${name}.jpg`, Buffer.from(r.result.data, 'base64')); };
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: MOB === '1' });
if (MOB === '1') await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Page.navigate', { url });
await sleep(4000);
await shot('1-grid');
console.log('cards:', await ev(`document.querySelectorAll('.job').length`), '| pictures loaded:', await ev(`[...document.querySelectorAll('.job img')].filter(i => i.complete && i.naturalWidth).length`));
await ev(`document.querySelectorAll('.job')[4].click()`);
let ok = false; for (let i = 0; i < 160 && !ok; i++) { ok = await ev(`!!(window.__work && window.__work.ready)`); if (!ok) await sleep(500); }
console.log('job 5 built with its intro:', ok, '| rooms:', await ev(`[...document.querySelectorAll('#vParts button')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join(' ')`));
await sleep(1500); await shot('2-job5');
await ev(`document.querySelectorAll('#vParts button')[3].click()`); await sleep(3500); await shot('3-job5-room3');
await ev(`document.querySelector('#vOpen').click()`); await sleep(3500); await shot('4-job5-open');
console.log('open button says:', await ev(`document.querySelector('#vOpen').textContent`));
await ev(`document.querySelector('#vNext').click()`);
ok = false; for (let i = 0; i < 160 && !ok; i++) { ok = await ev(`!!(window.__work && window.__work.ready && window.__work.n === 6)`); if (!ok) await sleep(500); }
await sleep(1500); await shot('5-job6-next');
console.log('next = job 6:', ok, '| canvases in the page:', await ev(`document.querySelectorAll('canvas').length`), '| hash', await ev('location.hash'));
await ev(`document.querySelector('#vX').click()`); await sleep(600);
console.log('closed:', await ev(`document.querySelector('#viewer').hidden`), '| errors', errs.length ? errs.slice(0, 10).join('\n') : 'none');
ws.close(); proc.kill(); process.exit(0);
