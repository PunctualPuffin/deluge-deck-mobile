// Where does a Deck page spend its CPU while it sits open?
//
// Opens Deluge Web (with the Deck plugin) in headless Google Chrome, signs in,
// waits for Deck, then records an idle window: main-thread time, every /json
// call by method and size, and a JavaScript CPU profile grouped by file.
//
//   DELUGE_URL=http://localhost:8112 DELUGE_PASSWORD=deluge npm run profile
//
// Optional: PROFILE_SECONDS (default 30), PROFILE_VIEWPORT=phone|desktop.
import { chromium } from 'playwright';

const url = (process.env.DELUGE_URL || 'http://localhost:8112').replace(/\/?$/, '/');
const password = process.env.DELUGE_PASSWORD ?? 'deluge';
const seconds = Number(process.env.PROFILE_SECONDS) || 30;
const phone = process.env.PROFILE_VIEWPORT === 'phone';

const fileGroup = (scriptUrl) => {
  if (!scriptUrl) return null;
  const file = scriptUrl.split('?')[0].split('/').pop();
  if (/^deluge-deck-.*-plugin\.js$/.test(file)) return 'Deck bootstrap';
  if (/^deluge-deck-.*-style\.js$/.test(file)) return 'Deck styles loader';
  if (/^deluge-deck-.*\.js$/.test(file)) return 'Deck app';
  if (/^(ext-|deluge-all|gettext)/.test(file)) return 'Deluge stock UI (ExtJS)';
  return file || 'inline';
};
const pad = (value, width) => String(value).padStart(width);

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome', headless: true },
);
try {
  const context = await browser.newContext(phone
    ? { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(url);
  const signedIn = await page.evaluate(async (secret) => {
    const response = await fetch('json', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ method: 'auth.login', params: [secret], id: 1 }) });
    return (await response.json()).result === true;
  }, password);
  if (!signedIn) throw new Error('Deluge Web rejected the password (set DELUGE_PASSWORD).');
  await page.reload();
  await page.waitForFunction(() => document.documentElement.classList.contains('deluge-deck-ready')
    && document.querySelector('[data-virtual-hash]'), null, { timeout: 60000 });
  const torrents = await page.evaluate(async () => {
    const response = await fetch('json', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ method: 'web.update_ui', params: [['name'], {}], id: 2 }) });
    return Object.keys((await response.json()).result?.torrents || {}).length;
  });
  await page.waitForTimeout(8000); // let start-up work settle

  const cdp = await context.newCDPSession(page);
  const calls = new Map();
  const methodById = new Map();
  await cdp.send('Network.enable');
  cdp.on('Network.requestWillBeSent', ({ requestId, request }) => {
    if (!/\/json$/.test(request.url.split('?')[0])) return;
    let method = 'unknown';
    try { method = JSON.parse(request.postData || '{}').method || method; } catch { /* not JSON-RPC */ }
    methodById.set(requestId, method);
  });
  cdp.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    const method = methodById.get(requestId);
    if (!method) return;
    const entry = calls.get(method) || { count: 0, bytes: 0 };
    entry.count += 1;
    entry.bytes += encodedDataLength;
    calls.set(method, entry);
  });
  // Whole-process CPU, as a browser task manager shows it: work on other
  // threads (compositing, raster, GPU) does not appear in main-thread metrics.
  const browserCdp = await browser.newBrowserCDPSession();
  const processCpu = async () => {
    const totals = {};
    for (const { type, cpuTime } of (await browserCdp.send('SystemInfo.getProcessInfo')).processInfo)
      totals[type] = (totals[type] || 0) + cpuTime;
    return totals;
  };
  const runningAnimations = await page.evaluate(() => document.getAnimations()
    .filter((animation) => animation.playState === 'running' && animation.effect?.getTiming().iterations === Infinity)
    .map((animation) => {
      const target = animation.effect.target;
      const where = target ? `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ''}${typeof target.className === 'string' && target.className ? `.${target.className.trim().split(/\s+/).join('.')}` : ''}` : '?';
      const visible = Boolean(target?.getClientRects().length) && getComputedStyle(target).visibility !== 'hidden';
      return `${animation.animationName || animation.constructor.name} on ${where.slice(0, 90)}${visible ? '' : ' (not rendered)'}`;
    }));
  await cdp.send('Performance.enable');
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  // Window 1, unprofiled: the CPU and network numbers (the sampling profiler
  // costs renderer CPU itself). Window 2, profiled: where the JavaScript time goes.
  const before = await metrics();
  const cpuBefore = await processCpu();
  await page.waitForTimeout(seconds * 1000);
  const after = await metrics();
  const cpuAfter = await processCpu();
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  await cdp.send('Profiler.start');
  await page.waitForTimeout(seconds * 1000);
  const { profile } = await cdp.send('Profiler.stop');

  const delta = (name) => after[name] - before[name];
  const window = delta('Timestamp');
  const busy = delta('TaskDuration');
  console.log(`\n${url}  ·  ${torrents} torrents  ·  ${phone ? 'phone' : 'desktop'} viewport  ·  ${window.toFixed(1)} s idle window\n`);
  console.log(`Main thread busy  ${(busy * 1000).toFixed(0)} ms  (${(busy / window * 100).toFixed(1)}% of one core)`);
  console.log(`  script ${(delta('ScriptDuration') * 1000).toFixed(0)} ms · layout ${(delta('LayoutDuration') * 1000).toFixed(0)} ms · style ${(delta('RecalcStyleDuration') * 1000).toFixed(0)} ms`);

  console.log('\nWhole-process CPU (what a task manager shows)');
  for (const type of Object.keys(cpuAfter).sort())
    console.log(`  ${type.padEnd(10)} ${pad(((cpuAfter[type] - (cpuBefore[type] || 0)) / window * 100).toFixed(1), 5)}% of one core`);
  console.log(`\nNever-ending animations: ${runningAnimations.length}`);
  for (const line of runningAnimations) console.log(`  ${line}`);

  console.log('\nRequests to /json');
  for (const [method, { count, bytes }] of [...calls].sort((a, b) => b[1].bytes - a[1].bytes))
    console.log(`  ${method.padEnd(34)} ${pad(count, 4)} calls  ${pad((bytes / 1024).toFixed(0), 7)} KB  (both windows)`);

  const nodes = new Map(profile.nodes.map((node) => [node.id, node]));
  const self = new Map();
  profile.samples.forEach((id, index) => self.set(id, (self.get(id) || 0) + (profile.timeDeltas[index] || 0) / 1000));
  const groups = new Map();
  const functions = new Map();
  for (const [id, ms] of self) {
    const { callFrame } = nodes.get(id);
    const group = fileGroup(callFrame.url) || callFrame.functionName || '(native)';
    if (group === '(idle)') continue;
    groups.set(group, (groups.get(group) || 0) + ms);
    if (callFrame.url) {
      const key = `${callFrame.functionName || '(anonymous)'}  ${callFrame.url.split('/').pop()}:${callFrame.lineNumber + 1}`;
      functions.set(key, (functions.get(key) || 0) + ms);
    }
  }
  const total = [...groups.values()].reduce((sum, ms) => sum + ms, 0);
  console.log(`\nJavaScript CPU by file (self time, idle excluded; separate ${seconds} s profiled window)`);
  for (const [group, ms] of [...groups].sort((a, b) => b[1] - a[1]))
    console.log(`  ${group.padEnd(28)} ${pad(ms.toFixed(0), 6)} ms  ${pad((ms / total * 100).toFixed(1), 5)}%`);
  console.log('\nBusiest functions');
  for (const [name, ms] of [...functions].sort((a, b) => b[1] - a[1]).slice(0, 12))
    console.log(`  ${pad(ms.toFixed(0), 6)} ms  ${name}`);
} finally {
  await browser.close();
}
