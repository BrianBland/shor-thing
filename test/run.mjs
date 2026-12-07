// Runs the in-page self-check in headless Chrome. No dependencies; needs Node 22+ and Chrome.
//   node test/run.mjs                 run the self-check, exit non-zero on failure
//   node test/run.mjs shot out.png [width] [dark] [#anchor]   save a screenshot instead (env H = height, EVAL = JS to run first, WAIT = ms to settle)
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// URL=https://… checks a deployed copy instead of the local file
const page = process.env.URL || pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html')).href;
const [mode, out, width = '1200', theme, anchor = ''] = process.argv.slice(2);
const shot = mode === 'shot', W = +width;

// extensions are off so that one injected into https pages cannot fail the check with its own errors
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'shor-thing-'))}`, '--no-first-run', '--disable-gpu', '--disable-extensions', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const fail = msg => { console.error(msg); proc.kill(); process.exit(1); };
const startup = setTimeout(() => fail('Chrome did not start'), 20000);
const port = await new Promise(res => { let buf = ''; proc.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on ws:\/\/[^:]+:(\d+)/); if (m) res(m[1]); }); });
clearTimeout(startup);
const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map(), lines = [], errors = []; let finished, loaded;
const done = new Promise(r => finished = r), load = new Promise(r => loaded = r);
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id) return pending.get(m.id)(m.result);
  if (m.method === 'Page.loadEventFired') loaded();
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled') { const t = m.params.args.map(a => a.value ?? a.description).join(' '); if (m.params.type === 'error') errors.push(t); lines.push(t); if (t.startsWith('SELFCHECK')) finished(); }
});
const send = (method, params = {}) => new Promise(res => { pending.set(++id, res); ws.send(JSON.stringify({ id, method, params })); });
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 600 });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme === 'dark' ? 'dark' : 'light' }] });
await send('Page.navigate', { url: page + (shot ? '' : '?selfcheck') + anchor }); await load;

if (shot) {
  const ev = async x => (await send('Runtime.evaluate', { expression: x, returnByValue: true })).result.value;
  if (process.env.EVAL) await ev(process.env.EVAL);   // e.g. click something before the screenshot
  await new Promise(r => setTimeout(r, +(process.env.WAIT || 1500)));
  const y = anchor ? await ev(`document.querySelector('${anchor}').getBoundingClientRect().top + scrollY`) : 0;
  const overflow = await ev(`document.documentElement.scrollWidth - innerWidth`);
  writeFileSync(out, Buffer.from((await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y, width: W, height: +(process.env.H || 2600), scale: 1 } })).data, 'base64'));
  console.log(`wrote ${out}; horizontal overflow ${overflow}px; errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} else {
  const limit = setTimeout(() => fail('self-check timed out\n' + lines.join('\n')), 120000);
  await done; clearTimeout(limit);
  console.log(lines.join('\n'));
  if (errors.length) console.log('PAGE ERRORS:\n' + errors.join('\n'));
  if (!lines.some(l => l === 'SELFCHECK PASSED') || errors.length) fail('self-check did not pass');
}
ws.close(); proc.kill();
