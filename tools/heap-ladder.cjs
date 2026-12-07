// Heap control ladder (owner lesson: prove the game or the harness with controls that
// differ in ONE thing). Usage: node tools/heap-ladder.cjs dist/index.html [visits]
// Every rung polls the page exactly like bot-perf (state + bot + action every 100 ms):
//   title: title screen, nothing playing (26 s wall per visit)
//   stand: play at the bog edge, bot standing still (26 s game time per visit)
//   hunt:  play at the bog edge, the bot-perf hunting bot
//   run:   hunt without firing (moving, streaming, unicorns fleeing, pings moving)
//   fire:  standing at the bog edge, firing every poll with a turning aim
//   hunt-nojit: hunt in a browser with V8's optimising tiers off (only that differs)
//   <mode>-noflush: V8 keeps bytecode instead of flushing and recompiling it (only that differs)
//   <mode>-nometer: perf meter off, so performance.memory is not read twice a second
//   <mode>-nounicorns: no natural unicorn spawns (only that differs)
//   <run|hunt>-inpage: the same bot, but steered inside the page; the harness only reads state
//   run-nostream / run-noground / run-noprops: streaming, or its ground or prop part, off
//   <mode>-noping: the same rung with track pings off (only that differs)
//   --sample: V8 sampling heap profiler from visit 2 to the last; prints live bytes by allocating stack
// Rungs to run: node tools/heap-ladder.cjs dist/index.html 7 run,fire,hunt-nojit
// After each visit: window.gc(), then performance.memory.usedJSHeapSize.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const VISITS = Number(process.argv[3] || 7);
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'];

async function poll(page, mode) {
  if (mode.endsWith('-inpage')) return page.evaluate(() => window.__game.state());
  const s = await page.evaluate(() => window.__game.state());
  const r = Math.hypot(s.x, s.z) || 1;
  const pull = (160 - r) * 0.05;
  const moving = mode.startsWith('hunt') || mode.startsWith('run');
  const ax = moving ? -s.z / r + (s.x / r) * pull : 0;
  const az = moving ? s.x / r + (s.z / r) * pull : 0;
  const act = mode.startsWith('hunt') || mode.startsWith('fire');
  const aimX = mode.startsWith('fire') ? Math.cos(s.t * 2) : ax || 0;
  const aimZ = mode.startsWith('fire') ? Math.sin(s.t * 2) : az || 1;
  await page.evaluate(([x, z, act, a, b]) => { window.__game.bot(x, z, true, a, b); if (act) window.__game.action(1); }, [ax, az, act, aimX, aimZ]);
  return s;
}

async function rung(browser, mode) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const perf = mode.endsWith('-nometer') ? '' : '&perf=1';
  const streamFlag = { 'run-nostream': 'off', 'run-noground': 'noground', 'run-noprops': 'noprops' }[mode];
  const extra = (mode.endsWith('-noping') ? '&noping' : '') + (mode.endsWith('-nounicorns') ? '&nounicorns' : '') + (streamFlag ? '&stream=' + streamFlag : '');
  await page.goto('file://' + file + '?test&tier=medium' + perf + extra);
  while (!(await page.evaluate(() => window.__game && window.__game.scene() === 'title'))) await page.waitForTimeout(100);
  const heap = [];
  const sample = process.argv.includes('--sample');
  const cdp = sample ? await page.context().newCDPSession(page) : null;
  for (let v = 0; v < VISITS; v++) {
    if (sample && v === 2) await cdp.send('HeapProfiler.startSampling', { samplingInterval: 1024 });
    if (mode !== 'title') {
      await page.evaluate((m) => {
        localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: 2, x: 160, z: 0 }));
        window.__game.continueRun();
        window.__game.autoBot(m.endsWith('-inpage') ? m.split('-')[0] : 'off');
      }, mode);
    }
    const t0 = Date.now();
    for (;;) {
      const s = await poll(page, mode);
      if (mode === 'title' ? Date.now() - t0 > 26000 : s.t >= 26) break;
      await page.waitForTimeout(100);
    }
    heap.push(await page.evaluate(() => { window.gc(); return performance.memory.usedJSHeapSize / 1048576; }));
  }
  if (sample) printSample((await cdp.send('HeapProfiler.getSamplingProfile')).profile);
  await page.close();
  const slope = (heap[heap.length - 1] - heap[1]) / (heap.length - 2);
  console.log(`${mode.padEnd(5)} heap MB per visit: ${heap.map((h) => h.toFixed(2)).join(' ')}  slope visit2->last ${slope.toFixed(3)} MB/visit`);
}

// Live bytes by allocating function (top frame plus two callers), largest first.
function printSample(profile) {
  const rows = new Map();
  (function walk(node, stack) {
    const f = node.callFrame;
    const here = `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`;
    const st = [here, ...stack].slice(0, 3);
    if (node.selfSize > 0) rows.set(st.join(' < '), (rows.get(st.join(' < ')) || 0) + node.selfSize);
    for (const c of node.children) walk(c, st);
  })(profile.head, []);
  const top = [...rows].sort((a, b) => b[1] - a[1]).slice(0, 20);
  const total = [...rows.values()].reduce((a, b) => a + b, 0);
  console.log(`sampled live bytes ${(total / 1048576).toFixed(3)} MB; top stacks:`);
  top.forEach(([k, v]) => console.log(`  ${(v / 1024).toFixed(1)} KB  ${k.slice(0, 200)}`));
}

(async () => {
  const modes = (process.argv[4] || 'title,stand,hunt').split(',');
  for (const mode of modes) {
    const js = mode === 'hunt-nojit' ? '--js-flags=--expose-gc --no-maglev --no-turbofan' : mode.endsWith('-noflush') ? '--js-flags=--expose-gc --no-flush-bytecode' : null;
    const flags = js ? ARGS.map((a) => (a.startsWith('--js-flags') ? js : a)) : ARGS;
    const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: flags });
    await rung(browser, mode);
    await browser.close();
  }
  console.log('RESULT ladder done');
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
