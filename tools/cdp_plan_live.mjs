// node tools/cdp_plan_live.mjs <url of /plan/> <outDir> <W> <H> <mobile 0|1> x <shapes|rooms|use|all>   (the planner lit in the browser)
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
const T0 = Date.now(); const lit = async (name) => { let o; for (let i = 0; i < 260 && !o; i++) { o = await ev(`window.__lit ? JSON.stringify(window.__lit) : ''`); if (!o) await sleep(150); } await sleep(1300); await shot(name); return o; };
const again = () => ev(`window.__lit = null; 1`); const set = (f) => ev(`window.__lit = null; window.__plan.set(function (S) { ${f} }); 1`);
const want = (process.argv[8] || 'all').split(',');
const btns = () => ev(`[...document.querySelectorAll('.ovl button')].filter(b => !b.hidden).map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join(' | ')`);
const on = (k) => want[0] === 'all' || want.includes(k); if (process.env.SLOW) await send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW });
await sleep(400); await shot('0-quick'); console.log('first lit after', await lit('1-kitchen'), Date.now() - T0, 'ms', await btns());
if (on('shapes')) { for (const [n, f] of [['2-L', "S.k.shape='l';S.k.A=3.2;S.k.B=2.4"], ['3-Lunit', "S.k.corner='l'"], ['4-U', "S.k.shape='u';S.k.A=2.4;S.k.B=3;S.k.C=2.4"]]) { const t = Date.now(); await set(f); console.log(n, await lit(n), Date.now() - t, 'ms'); } }
if (on('rooms')) { for (const r of ['wardrobe', 'closet', 'tv', 'laundry', 'shelf']) { const t = Date.now(); await set(`S.room='${r}'`); console.log(r, await lit('5-' + r), Date.now() - t, 'ms'); } }
if (on('use')) {
  await ev(`document.querySelector('#rNight').click()`); await sleep(2200); await shot('6-evening'); console.log('evening', await btns()); await ev(`document.querySelector('#rNight').click()`);
  const tap = async (fx, fy) => { const r = JSON.parse(await ev(`(() => { const b = document.querySelector('#stage').getBoundingClientRect(); return JSON.stringify([b.left + b.width * ${fx}, b.top + b.height * ${fy}]); })()`)); await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r[0], y: r[1], button: 'left', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r[0], y: r[1], button: 'left', clickCount: 1 }); };
  await tap(0.55, 0.62); await sleep(1600); await shot('7-tapped'); console.log('tapped:', await ev(`document.querySelector('#pick').hidden ? 'nothing picked' : document.querySelector('#pkName').textContent + ' / ' + document.querySelectorAll('#pkOpts button').length + ' options'`), await btns());
  if (await ev(`document.querySelectorAll('#pkOpts button').length > 1`)) { await again(); const t = Date.now(); await ev(`[...document.querySelectorAll('#pkOpts button')].find(b => !b.classList.contains('on')).click()`); console.log('swapped', await lit('8-swapped'), Date.now() - t, 'ms', await ev(`document.querySelector('#pkName').textContent`)); }
  await ev(`[...document.querySelectorAll('#swatches button')].find(b => b.dataset.code === 'KKSW-04').click()`); await sleep(900); await shot('9-colour'); console.log('colour', await ev(`document.querySelector('#codeA').textContent`), 'still lit', await ev(`!!window.__plan.lit().lit()`));
  await ev(`document.querySelector('#pkX').click(); document.querySelector('#rOpen').click()`); await sleep(1600); await shot('10-open'); console.log('open', await btns());
  await ev(`document.querySelector('#rWalk').click()`); await sleep(2800); await shot('11-inside'); console.log('inside', await btns(), await ev(`JSON.stringify([innerWidth, innerHeight, document.querySelector('#stage').offsetWidth, document.querySelector('#stage').offsetHeight])`));
  await ev(`document.querySelector('#rWalk').click()`); await sleep(1200); await shot('12-back'); console.log('back', await btns());
  const t = Date.now(); await ev(`window.__lit = null; for (const v of ['3.0','3.1','3.2','3.4']) { const i = document.querySelector('#kA'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); } 1`); console.log('typed four widths', await lit('13-typed'), Date.now() - t, 'ms');
}
console.log('canvases', await ev(`document.querySelectorAll('canvas').length`), '| over the edge', await ev(`document.documentElement.scrollWidth - innerWidth`), '| errors', errs.length ? [...new Set(errs)].slice(0, 8).join(' ## ') : 'none');
ws.close(); proc.kill(); process.exit(0);
