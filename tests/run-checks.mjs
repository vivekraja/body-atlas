// Open a Body Atlas HTML file offline in headless Chrome and run one browser suite inside it.
// Usage: node run-checks.mjs <app.html> <width> <height> <throwaway-profile-dir> [suite] [--flat]
// Suites: checks (default, regression and corpus), units (unit review), ui (interactions),
// hostile (markup and script payloads through every text entry point),
// layouts (reference bands, blood groups and furniture found with look-alike reports),
// smoke (a page made by scripts/smoke.py, which runs tests/browser.js by itself).
// --flat hides WebGL 2 so the 2D illustrations are exercised. Use only fictional inputs.
// Uses the already installed Chrome, a throwaway profile and blocked name resolution.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2).filter(a => a !== '--flat');
const flat = process.argv.includes('--flat');
const [app, width, height, profile, suite = 'checks'] = args;
const suites = {checks: ['checks.js'], units: ['unit-fidelity.js'], ui: ['gate-checks.js', 'interactions.js'], hostile: ['hostile-input.js'], layouts: ['layout-regressions.js'], smoke: []};
if (!app || !profile || !suites[suite]) { console.log('Usage: node run-checks.mjs <app.html> <width> <height> <profile-dir> [checks|units|ui|hostile|layouts|smoke] [--flat]'); process.exit(2); }
// ATLAS_CHROME may name another installed Chromium-based browser, such as Microsoft Edge.
const chrome = process.env.ATLAS_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const proc = spawn(chrome, ['--headless=new', '--user-data-dir=' + profile, '--no-first-run', '--disable-background-networking',
  '--disable-sync', '--disable-extensions', '--host-resolver-rules=MAP * ~NOTFOUND', '--remote-debugging-port=0',
  `--window-size=${width},${height}`, 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe']});
const stop = code => { proc.kill(); process.exit(code); };
setTimeout(() => { console.log('STOPPED: 150 second limit reached'); stop(1); }, 150000);

const wsUrl = await new Promise((resolve, reject) => {
  let buffer = '';
  proc.stderr.on('data', d => { buffer += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buffer); if (m) resolve(m[1]); });
  setTimeout(() => reject(Error('Chrome did not start')), 20000);
});
const targets = await (await fetch(`http://127.0.0.1:${new URL(wsUrl).port}/json`)).json();
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) pending.get(m.id)?.(m); else events.push(m); };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({id: i, method, params})); });

await send('Network.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', {width: +width, height: +height, deviceScaleFactor: 1, mobile: false});
if (flat) await send('Page.addScriptToEvaluateOnNewDocument', {source:
  'const nativeCtx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return k==="webgl2"?null:nativeCtx.call(this,k,...a)}'});
await send('Page.navigate', {url: 'file://' + path.resolve(app)});
await new Promise(r => setTimeout(r, 2500));

const fixtures = {};
for (const f of fs.readdirSync(path.join(here, 'fixtures'))) fixtures[f] = fs.readFileSync(path.join(here, 'fixtures', f)).toString('base64');
const corpus = fs.readFileSync(path.join(here, 'corpus.js'), 'utf8');
await send('Runtime.evaluate', {expression: corpus});
// A smoke page reports through its own #testResult element. Its result is turned into the same shape.
const smoke = `new Promise(done=>{const t=setInterval(()=>{const o=document.getElementById('testResult');if(!o)return;clearInterval(t);
  const [head,...rest]=o.textContent.split('\\n');const failed=!head.startsWith('PASS');
  const results=rest.join(' ').split(' | ').filter(Boolean).map(name=>({name,ok:true}));
  if(failed)results.push({name:'smoke run',ok:false,info:head});done(JSON.stringify({results,notes:[head]}))},200)})`;
const script = suite === 'smoke' ? smoke : 'globalThis.__fixtures=' + JSON.stringify(fixtures) + ';\n' +
  suites[suite].map(f => fs.readFileSync(path.join(here, f), 'utf8')).join('\n');
const reply = await send('Runtime.evaluate', {expression: script, awaitPromise: true, returnByValue: true});
if (reply.result?.exceptionDetails) {
  console.log('HARNESS ERROR', reply.result.exceptionDetails.exception?.description?.slice(0, 400));
  stop(1);
}
const report = JSON.parse(reply.result.result.value);
let failed = 0;
for (const r of report.results) { if (!r.ok) failed++; console.log((r.ok ? 'PASS  ' : 'FAIL  ') + r.name + (r.ok || !r.info ? '' : '  -> ' + r.info)); }
for (const note of report.notes) console.log('NOTE  ' + note);
const requests = events.filter(e => e.method === 'Network.requestWillBeSent').map(e => e.params.request.url)
  .filter(u => !u.startsWith('data:') && !u.startsWith('blob:')).map(u => u.replace(/^file:\/\/.*\//, 'file://…/'));
const errors = events.filter(e => e.method === 'Runtime.exceptionThrown' || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error'))
  .map(e => (e.params.exceptionDetails?.exception?.description || e.params.exceptionDetails?.text || e.params.entry?.text || '').slice(0, 200));
console.log(`\n${suite}${flat ? ' (2D fallback)' : ''}: ${report.results.length - failed} passed, ${failed} failed, ${width}x${height}`);
console.log('requests other than embedded data:', JSON.stringify(requests));
console.log('console errors:', errors.length ? JSON.stringify([...new Set(errors)].slice(0, 6)) : 'none');
ws.close(); stop(failed ? 1 : 0);
