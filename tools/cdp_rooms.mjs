// node tools/cdp_rooms.mjs <url of the home page> <outDir> <W> <H> <mobile 0|1> 1   (the showroom: colours, evening, open, walk inside)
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
  if (m.method === 'Network.requestWillBeSent') REQ[m.params.requestId] = m.params.request.url;
  if (m.method === 'Network.loadingFailed' && !/ERR_ABORTED/.test(m.params.errorText)) errs.push('NETFAIL ' + m.params.errorText + ' ' + (REQ[m.params.requestId] || ''));
  if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) errs.push(m.params.response.status + ' ' + m.params.response.url); };
const REQ = {}; const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); return r.result?.exceptionDetails ? 'ERR ' + r.result.exceptionDetails.exception?.description : r.result?.result?.value; };
const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(`${outDir}/${n}.jpg`, Buffer.from(r.result.data, 'base64')); };
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: MOB === '1' });
if (MOB === '1') await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Page.navigate', { url }); await sleep(1500);
await ev(`document.querySelector('#stage').scrollIntoView({block:'center'})`); await sleep(300); await shot('0-cover'); const t0 = Date.now();
const ready = async (k) => { let ok = false; for (let i = 0; i < 100 && !ok; i++) { ok = await ev(`!!(window.__room && window.__room.ready && window.__room.room === '${k}')`); if (!ok) await sleep(150); } return ev('JSON.stringify(window.__room)'); };
console.log('kitchen', await ready('kitchen'), Date.now() - t0, 'ms'); await sleep(4500); await shot('1-kitchen');
const btns = () => ev(`[...document.querySelectorAll('.ovl button')].filter(b => !b.hidden).map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join(' | ')`);
console.log('buttons', await btns());
await ev(`[...document.querySelectorAll('#swatches button')].find(b => b.dataset.code === 'KKSW-04').click()`); await sleep(900); await shot('2-colour'); console.log('fronts', await ev(`document.querySelector('#codeA').textContent`));
await ev(`document.querySelector('.tgt [data-slot=B]').click(); [...document.querySelectorAll('#swatches button')].find(b => b.dataset.code === 'KKUV-05').click()`); await sleep(900); await shot('3-colour2'); console.log('accent', await ev(`document.querySelector('#codeB').textContent`));
const tap = async (fx, fy) => { const r = JSON.parse(await ev(`(() => { const b = document.querySelector('#stage').getBoundingClientRect(); return JSON.stringify([b.left + b.width * ${fx}, b.top + b.height * ${fy}]); })()`)); await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r[0], y: r[1], button: 'left', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r[0], y: r[1], button: 'left', clickCount: 1 }); };
await tap(0.55, 0.62); await sleep(1500); await shot('4-tap'); console.log('one tapped:', await btns());
await ev(`document.querySelector('#rOpen').click()`); await sleep(1200); console.log('after the button:', await btns());
await ev(`document.querySelector('#rNight').click()`); await sleep(2200); await shot('5-evening'); console.log('evening', await btns());
for (const k of ['wardrobe', 'closet', 'tv']) { const t = Date.now(); await ev(`document.querySelector('[data-room=${k}]').click()`); console.log(k, await ready(k), Date.now() - t, 'ms', await ev(`document.querySelector('#rName').textContent + ' / ' + document.querySelector('#codeA').textContent`)); await sleep(3600); await shot('6-' + k); }
await ev(`document.querySelector('[data-room=closet]').click()`); await ready('closet'); await sleep(600); await ev(`document.querySelector('#rNight').click()`); await sleep(1800); await shot('7-closet-evening');
await ev(`document.querySelector('#rWalk').click()`); await sleep(2800); await shot('8-inside'); console.log('inside', await btns(), await ev(`JSON.stringify(document.querySelector('#stage').getBoundingClientRect())`));
await ev(`document.querySelector('#rWalk').click()`); await sleep(1200); await shot('9-back'); console.log('back', await btns());
console.log('canvases', await ev(`document.querySelectorAll('canvas').length`), '| over the edge', await ev(`document.documentElement.scrollWidth - innerWidth`), '| errors', errs.length ? [...new Set(errs)].slice(0, 8).join('\n') : 'none');
ws.close(); proc.kill(); process.exit(0);
