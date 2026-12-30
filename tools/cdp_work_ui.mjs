// node tools/cdp_work_ui.mjs <url of /work/> <outDir> <W> <H> <mobile 0|1> <job n>   (a real job in 3D: every button)
import { spawn } from 'node:child_process'; import fs from 'node:fs';
const [, , url, outDir, W, H, MOB, N] = process.argv;
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'; const port = 9400 + Math.floor(Math.random() * 500);
fs.mkdirSync(outDir, { recursive: true });
const proc = spawn(edge, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${outDir}/prof`, '--no-first-run', '--hide-scrollbars', '--mute-audio', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let ws;
for (let i = 0; i < 60 && !ws; i++) { try { const t = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const pg = t.find((x) => x.type === 'page'); if (pg) ws = new WebSocket(pg.webSocketDebuggerUrl); } catch {} if (!ws) await sleep(300); }
await new Promise((r) => (ws.onopen = r)); let id = 0; const pending = new Map(); const errs = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errs.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('error ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
  if (m.method === 'Network.loadingFailed' && !/ERR_ABORTED/.test(m.params.errorText)) errs.push('NETFAIL ' + m.params.errorText);
  if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) errs.push(m.params.response.status + ' ' + m.params.response.url); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); return r.result?.exceptionDetails ? 'ERR ' + r.result.exceptionDetails.exception?.description : r.result?.result?.value; };
const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(`${outDir}/${n}.jpg`, Buffer.from(r.result.data, 'base64')); };
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: MOB === '1' });
if (MOB === '1') await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Page.navigate', { url }); for (let i = 0; i < 100 && !(await ev(`document.querySelectorAll('.job').length > 5`)); i++) await sleep(200); await sleep(1200); await shot('1-grid');
const t0 = Date.now(); await ev(`document.querySelectorAll('.job')[${N - 1}].click()`);
let ok = false; for (let i = 0; i < 100 && !ok; i++) { ok = await ev(`!!window.__kk3d`); if (!ok) await sleep(200); }
console.log('open in', Date.now() - t0, 'ms');
console.log(await ev(`JSON.stringify(performance.getEntriesByType('resource').filter(r => r.duration > 700).map(r => [r.name.replace(/.*com/,'').slice(0,34), Math.round(r.startTime), Math.round(r.duration), r.transferSize]))`));
ok = false; for (let i = 0; i < 80 && !ok; i++) { ok = await ev(`!!(window.__work && window.__work.ready)`); if (!ok) await sleep(250); }
console.log('ready', await ev('JSON.stringify(window.__work)'), 'after', Date.now() - t0, 'ms | rooms:', await ev(`[...document.querySelectorAll('#vParts button')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join(' ')`));
const btn = () => ev(`[...document.querySelectorAll('#vTools button, .vbtn button')].filter(b => !b.hidden).map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')).join(' | ')`);
console.log('buttons:', await btn()); await sleep(900); await shot('2-room');
await ev(`document.querySelector('#vOpen').click()`); await sleep(2200); await shot('3-open'); console.log('opened:', await btn()); await ev(`document.querySelector('#vOpen').click()`); await sleep(900);
await ev(`document.querySelector('#vWall').click()`); await sleep(1000); await shot('4-nowalls'); console.log('walls off:', await btn()); await ev(`document.querySelector('#vWall').click()`);
await ev(`document.querySelector('#vWalk').click()`); await sleep(2800); await shot('5-inside'); console.log('inside:', await btn()); await ev(`document.querySelector('#vWalk').click()`); await sleep(1200); console.log('outside:', await btn());
if (await ev(`!document.querySelector('#vEve').hidden`)) { await ev(`document.querySelector('#vEve').click()`); await sleep(1500); await shot('6-evening'); console.log('evening:', await btn()); }
if (await ev(`document.querySelectorAll('#vParts button').length`) > 1) { await ev(`document.querySelectorAll('#vParts button')[1].click()`); await sleep(4500); await shot("7-room2"); }
await ev(`window.__work = null; document.querySelector('#vNext').click()`); ok = false; for (let i = 0; i < 80 && !ok; i++) { ok = await ev(`!!(window.__work && window.__work.ready)`); if (!ok) await sleep(250); }
console.log('next:', await ev('JSON.stringify(window.__work)'), 'canvases', await ev(`document.querySelectorAll('canvas').length`), await ev('location.hash')); await sleep(800); await shot('8-next');
await ev(`document.querySelector('#vX').click()`); await sleep(400);
console.log('closed:', await ev(`document.querySelector('#viewer').hidden`), '| over the edge:', await ev(`document.documentElement.scrollWidth - innerWidth`), '| errors', errs.length ? errs.slice(0, 8).join('\n') : 'none');
ws.close(); proc.kill(); process.exit(0);
