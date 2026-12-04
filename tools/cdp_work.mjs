// node tools/cdp_work.mjs <url of /work/> <outDir> [n ...]
// The card pictures of the real rooms: each job opened still (#shoot-<n>), the room drawn, the viewport saved.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const [, , url, outDir, ...nums] = process.argv;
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
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
for (const n of (nums.length ? nums : ['1', '2', '3', '4', '5', '6'])) {
  await send('Page.navigate', { url: url + '?s=' + n + '#shoot-' + n });
  let ok = false;
  for (let i = 0; i < 120 && !ok; i++) { ok = await ev(`!!(window.__work && window.__work.ready && window.__work.n === ${n})`); if (!ok) await sleep(500); }
  await sleep(2500);
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  fs.writeFileSync(`${outDir}/job-${n}.jpg`, Buffer.from(r.result.data, 'base64'));
  console.log('job', n, ok ? 'drawn' : 'NOT READY');
}
console.log('errors', errs.length ? errs.slice(0, 10).join('\n') : 'none');
ws.close(); proc.kill(); process.exit(0);
