// Bot perf test (perf skill section 2.3), default tier medium, laptop size (desktop is master).
// Usage: node tools/bot-perf.cjs dist/index.html [--gpu]
// Hub: the barn. Heavy: the meadow/bog boundary, running along it so chunks stream
// all the time (both rings' props loaded). Settle 6 s, time 20 s, by game time.
// Heavy scene is visited 3 times; GPU memory counts and the GC'd JS heap must stay flat.
// Without --gpu this runs on a software GPU: counts and correctness gate, fps does NOT.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const realGpu = process.argv.includes('--gpu');
const SOFT = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const GPU = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'];
const ARGS = [...(realGpu ? GPU : SOFT), '--enable-precise-memory-info', '--js-flags=--expose-gc'];
const BOUNDARY = 160;
const HEAP_LIMIT_MB = 0.5;
const fails = [];

async function waitGame(page, cond, capMs, label) {
  const t0 = Date.now();
  while (Date.now() - t0 < capMs) {
    if (await page.evaluate(cond)) return;
    await page.waitForTimeout(100);
  }
  fails.push('timed out: ' + label);
}

// Starts play at x,z through the save path (same as a returning player).
async function startAt(page, x, z) {
  await page.evaluate(([x, z]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: 1, x, z, savedAt: 0 }));
    window.__game.continueRun();
  }, [x, z]);
}

// Steers the bot every 100 ms of wall time; the window itself is judged by game time.
async function runPhase(page, mode) {
  const end = 26;
  for (;;) {
    const s = await page.evaluate(() => window.__game.state());
    if (s.t >= end) return s;
    const r = Math.hypot(s.x, s.z) || 1;
    if (mode === 'heavy') {
      const pull = (BOUNDARY - r) * 0.05;
      await page.evaluate(([x, z]) => window.__game.bot(x, z, true), [-s.z / r + (s.x / r) * pull, s.x / r + (s.z / r) * pull]);
    } else {
      await page.evaluate(([t]) => window.__game.bot(Math.cos(t * 0.6), Math.sin(t * 0.6), false), [s.t]);
    }
    await page.waitForTimeout(100);
  }
}

async function snapshot(page) {
  return page.evaluate(() => { if (window.gc) window.gc(); return window.__game.stats(); });
}

function line(name, st, extra) {
  return `${name.padEnd(6)} fps ${st.avgFps.toFixed(0)} p95 ${st.p95.toFixed(1)} worst ${st.worst.toFixed(0)} calls ${st.calls} tris ${st.triangles} `
    + `programs ${st.programCount} new-in-play ${st.newPrograms} nodes/frame ${st.matrixNodesPerFrame} geo ${st.memory.geometries} tex ${st.memory.textures} `
    + `heap ${(st.heapBytes / 1048576).toFixed(2)}MB ${extra}`;
}

function gateCounts(name, st, P) {
  if (st.calls >= P.maxCalls) fails.push(`${name}: calls ${st.calls} >= ${P.maxCalls}`);
  if (st.triangles >= P.maxTriangles) fails.push(`${name}: triangles ${st.triangles} >= ${P.maxTriangles}`);
  if (st.programCount > P.maxPrograms) fails.push(`${name}: programs ${st.programCount} > ${P.maxPrograms}`);
  if (st.newPrograms !== 0) fails.push(`${name}: ${st.newPrograms} shader programs built during play`);
  if (!realGpu) return;
  if (st.avgFps < 60) fails.push(`${name}: avg fps ${st.avgFps.toFixed(1)} < 60`);
  if (st.p95 > P.maxP95Ms) fails.push(`${name}: p95 ${st.p95.toFixed(1)} > ${P.maxP95Ms}`);
  if (st.worst > P.maxWorstMs) fails.push(`${name}: worst ${st.worst.toFixed(0)} > ${P.maxWorstMs}`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: realGpu ? undefined : '/usr/bin/google-chrome', args: ARGS });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  page.on('pageerror', (e) => fails.push('page error: ' + e.message));
  await page.goto('file://' + file + '?test&perf=1&tier=medium');
  await waitGame(page, "window.__game && window.__game.scene() === 'title'", 30000, 'title');
  const P = { maxCalls: 500, maxTriangles: 500000, maxPrograms: 40, maxP95Ms: 25, maxWorstMs: 100 };

  await startAt(page, 0, 9);
  await runPhase(page, 'hub');
  const hub = await snapshot(page);
  console.log(line('hub', hub, ''));
  gateCounts('hub', hub, P);

  const visits = [];
  for (let v = 0; v < 3; v++) {
    await startAt(page, BOUNDARY, 0);
    const end = await runPhase(page, 'heavy');
    const st = await snapshot(page);
    visits.push(st);
    console.log(line('heavy' + (v + 1), st, `ring ${end.ring} r ${Math.hypot(end.x, end.z).toFixed(0)} props ${end.props} chunks ${end.world.loaded}/${end.world.slots} queued ${end.world.queued}`));
    gateCounts('heavy' + (v + 1), st, P);
    if (end.world.loaded !== end.world.slots || end.world.queued > 2) fails.push(`heavy${v + 1}: streaming fell behind (${JSON.stringify(end.world)})`);
  }
  const a = visits[0];
  const c = visits[2];
  if (c.memory.geometries !== a.memory.geometries || c.memory.textures !== a.memory.textures) fails.push(`GPU memory grew: geo ${a.memory.geometries}->${c.memory.geometries}, tex ${a.memory.textures}->${c.memory.textures}`);
  const heapGrow = (c.heapBytes - a.heapBytes) / 1048576;
  if (heapGrow > HEAP_LIMIT_MB) fails.push(`JS heap grew ${heapGrow.toFixed(2)} MB over 3 visits (limit ${HEAP_LIMIT_MB})`);
  if (realGpu && c.avgFps < hub.avgFps * 0.9) fails.push(`heavy fps ${c.avgFps.toFixed(0)} more than 10% under hub ${hub.avgFps.toFixed(0)}`);
  const longs = await page.evaluate(() => window.__game.longFrames());
  console.log(`heap growth visit1->3 ${heapGrow.toFixed(2)} MB; long frames >100ms: ${longs.length}${longs.length ? ' ' + JSON.stringify(longs.slice(0, 5)) : ''}`);
  console.log(realGpu ? 'GPU: real; fps gates applied' : 'GPU: software (SwiftShader); fps, p95 and worst are NOT valid and not gated');
  await browser.close();
  [...new Set(fails)].forEach((f) => console.log('FAIL  ' + f));
  console.log(`RESULT bot-perf ${fails.length ? 'FAIL' : 'PASS'}  fails=${new Set(fails).size}`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
