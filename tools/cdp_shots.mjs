// node cdp_shots.mjs <url> <outDir> <width> <height> <mobile 0|1> <nShots>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const [, , url, outDir, W, H, MOB, N] = process.argv;
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 9400 + Math.floor(Math.random() * 400);
fs.mkdirSync(outDir, { recursive: true });
const proc = spawn(edge, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${outDir}/prof`, '--no-first-run',
  '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--mute-audio', 'about:blank']);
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
  if (m.method === 'Network.loadingFailed') errs.push('NETFAIL ' + m.params.errorText + ' ' + (reqUrl.get(m.params.requestId) || '').slice(0, 120));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); fs.writeFileSync(`${outDir}/${name}.jpg`, Buffer.from(r.result.data, 'base64')); };
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: MOB === '1' });
if (MOB === '1') await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Page.navigate', { url });
await sleep(1600); await shot('00a-loader');
await sleep(4800); await shot('00b-hero');
const max = await ev('document.documentElement.scrollHeight - innerHeight');
const info = await ev(`JSON.stringify({max: document.documentElement.scrollHeight - innerHeight, static: document.documentElement.classList.contains('static'), lenis: !!window.__lenis, vids: [...document.querySelectorAll('video')].map(v => (v.currentSrc||'-').split('/').pop() + ':' + v.readyState)})`);
console.log('info', info);
const n = +N;
for (let i = 1; i <= n; i++) {
  const y = Math.round((max * i) / n);
  await ev(`window.__lenis ? window.__lenis.scrollTo(${y}, {immediate: true, force: true}) : window.scrollTo(0, ${y})`);
  await sleep(1400);
  await shot(String(i).padStart(2, '0') + '-y' + y);
}
console.log('vids after', await ev(`JSON.stringify([...document.querySelectorAll('video')].map(v => (v.currentSrc||'-').split('/').pop() + ':' + v.readyState + (v.paused?':paused':':playing')))`));
console.log('errors', errs.length ? errs.slice(0, 15).join('\n') : 'none');
ws.close(); proc.kill();
process.exit(0);
