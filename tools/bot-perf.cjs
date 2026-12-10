// Bot perf test (perf skill section 2.3), default tier medium, laptop size (desktop is master).
// Usage: node tools/bot-perf.cjs dist/index.html [--gpu]
// Hub: the barn. Yard (Batch 3a): the in-page bot walks the ranch yard, keeps the pens
// filled, sends unicorns up the conveyor, taps the pop and collects the debris (3 visits,
// GPU memory flat between them). Heavy (Batch 2a): hunting along the meadow/bog boundary: running so
// chunks stream, firing nets all the time (picking up the misses), unicorns spawning,
// fleeing, tangling and dropping trails. Settle 6 s, time 20 s, by game time.
// Heavy scene is visited 10 times (memory soak); GPU memory counts must stay flat and the
// GC'd JS heap may not grow past the limit between visit 2 and visit 10.
// Without --gpu this runs on a software GPU: counts and correctness gate, fps does NOT.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');

const file = path.resolve(process.argv[2] || 'dist/index.html');
const realGpu = process.argv.includes('--gpu');
// --heapdiff: heap snapshots after visit 2 and the last visit, diffed by object type (finds a leak's cause).
// A snapshot freezes the page for a few hundred ms: long frames in --heapdiff runs come from it.
const heapDiff = process.argv.includes('--heapdiff');
const snaps = [];
// --visits N: heavy visits for the soak (default 10).
const VISITS = Number((process.argv.find((a) => a.startsWith('--visits=')) || '--visits=10').split('=')[1]);
const SOFT = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const GPU = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'];
const ARGS = [...(realGpu ? GPU : SOFT), '--enable-precise-memory-info', '--js-flags=--expose-gc'];
const BOUNDARY = 160;
const CAVE_R = 400;
// Cake Volcano (5b.2): visits start here with the suit owned, so heat does not end them.
const VOLCANO_R = 560;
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

// Control (real graphics chip only): a page that only clears a canvas each frame, 6 s to settle and
// 20 s timed like a visit. It is printed, not gated: the machine's own spikes, beside the game's.
async function blank(browser, name) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const st = await p.evaluate(() => new Promise((done) => {
    const c = document.createElement('canvas');
    document.body.appendChild(c);
    const gl = c.getContext('webgl2');
    const t = [];
    let last = 0;
    let t0 = 0;
    const f = (now) => {
      if (!t0) t0 = now;
      if (last && now - t0 > 6000) t.push(now - last);
      last = now;
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (now - t0 < 26000) requestAnimationFrame(f);
      else {
        t.sort((x, y) => x - y);
        done({ fps: 1000 * t.length / t.reduce((x, y) => x + y, 0), p95: t[Math.floor(t.length * 0.95)], worst: t[t.length - 1] });
      }
    };
    requestAnimationFrame(f);
  }));
  console.log(`${name} fps ${st.fps.toFixed(0)} p95 ${st.p95.toFixed(1)} worst ${st.worst.toFixed(0)}`);
  await p.close();
}

// The bot is steered inside the page (__game.autoBot): steering from outside sent new
// numbers in ten times a second, and V8 kept compiled leftovers of each call until memory
// pressure, which showed as heap growth (heap-ladder: run 0.110 vs run-inpage 0.019 MB/visit).
// The harness only reads state here. Hub: standing at the barn. Heavy: hunting the bog edge.
async function runPhase(page, mode) {
  await page.evaluate((m) => window.__game.autoBot(m === 'heavy' ? 'hunt' : m === 'cave' ? 'cave' : m === 'volcano' ? 'volcano' : m === 'yard' ? 'yard' : 'off'), mode);
  for (;;) {
    const s = await page.evaluate(() => window.__game.state());
    if (s.t >= 26) return s;
    await page.waitForTimeout(100);
  }
}

// Streaming builds one chunk per step, so just after the player crosses a chunk edge a row of
// chunks is queued for a few steps (measured: backlogs of at most 0.05 s of game time in a volcano
// visit). A single read can land in that window. Behind means not caught up within 0.5 s of game
// time after the phase: the world state at the first caught-up read, or the last read.
async function caughtUp(page) {
  const t0 = (await page.evaluate(() => window.__game.state())).t;
  for (;;) {
    const s = await page.evaluate(() => window.__game.state());
    if ((s.world.loaded === s.world.slots && s.world.queued <= 2) || s.t - t0 > 0.5) return s.world;
    await page.waitForTimeout(20);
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

// Takes a heap snapshot over CDP and sums count and self size per (type, name).
async function heapSummary(pg) {
  const cdp = await pg.context().newCDPSession(pg);
  let json = '';
  cdp.on('HeapProfiler.addHeapSnapshotChunk', (e) => { json += e.chunk; });
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  await cdp.detach();
  const snap = JSON.parse(json);
  const f = snap.snapshot.meta.node_fields;
  const types = snap.snapshot.meta.node_types[0];
  const nf = f.length;
  const iT = f.indexOf('type');
  const iN = f.indexOf('name');
  const iS = f.indexOf('self_size');
  const sum = new Map();
  for (let i = 0; i < snap.nodes.length; i += nf) {
    const key = types[snap.nodes[i + iT]] + ':' + String(snap.strings[snap.nodes[i + iN]]).slice(0, 60);
    const e = sum.get(key) || { n: 0, size: 0 };
    e.n++;
    e.size += snap.nodes[i + iS];
    sum.set(key, e);
  }
  return sum;
}

function printDiff(a, b) {
  const rows = [];
  for (const [k, e] of b) {
    const o = a.get(k) || { n: 0, size: 0 };
    if (e.size - o.size > (k.startsWith('native') ? 400 : 2000)) rows.push([k, e.n - o.n, e.size - o.size]);
  }
  rows.sort((x, y) => y[2] - x[2]);
  const byType = (m) => {
    const t = {};
    for (const [k, e] of m) { const ty = k.split(':')[0]; t[ty] = (t[ty] || 0) + e.size; }
    return t;
  };
  const ta = byType(a);
  const tb = byType(b);
  const total = (t) => Object.values(t).reduce((x, y) => x + y, 0);
  console.log(`retained after full GC: visit2 ${(total(ta) / 1048576).toFixed(3)} MB, last ${(total(tb) / 1048576).toFixed(3)} MB`);
  console.log('by type (+bytes): ' + Object.keys(tb).map((k) => `${k} ${tb[k] - (ta[k] || 0)}`).join(', '));
  console.log('heap diff visit2 -> last (type:name  +count  +bytes):');
  rows.slice(0, 25).forEach((r) => console.log(`  ${r[0]}  +${r[1]}  +${r[2]}`));
}

(async () => {
  const browser = await chromium.launch({ executablePath: realGpu ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome', headless: !realGpu, args: ARGS });
  if (realGpu) await blank(browser, 'blank-start');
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

  const yards = [];
  for (let v = 0; v < 3; v++) {
    await startAt(page, 8, 6);
    await runPhase(page, 'yard');
    const st = await snapshot(page);
    yards.push(st);
    const h = await page.evaluate(() => window.__game.harv());
    const r = await page.evaluate(() => window.__game.ranch());
    console.log(line('yard' + (v + 1), st, `pops ${h.pops} collected ${h.collected} debris ${h.debris} harvests ${r.harvests}`));
    gateCounts('yard' + (v + 1), st, P);
    if (h.pops < 2 || h.collected < 1) fails.push(`yard${v + 1}: harvest loop did not run (pops ${h.pops}, collected ${h.collected})`);
  }
  const y0 = yards[0];
  const y2 = yards[2];
  if (y2.memory.geometries !== y0.memory.geometries || y2.memory.textures !== y0.memory.textures) fails.push(`yard GPU memory grew: geo ${y0.memory.geometries}->${y2.memory.geometries}, tex ${y0.memory.textures}->${y2.memory.textures}`);

  // Rock-Candy Caverns (5a.1): 3 hunting visits circling at 400, chambers and walls loaded.
  const caves = [];
  for (let v = 0; v < 3; v++) {
    await startAt(page, CAVE_R, 0);
    const end = await runPhase(page, 'cave');
    const st = await snapshot(page);
    caves.push(st);
    const ch = await page.evaluate(() => window.__game.chambers().length);
    console.log(line('cave' + (v + 1), st, `ring ${end.ring} chambers ${ch} chunks ${end.world.loaded}/${end.world.slots} unicorns ${await page.evaluate(() => window.__game.unicorns().length)}`));
    gateCounts('cave' + (v + 1), st, P);
    if (end.ring !== 2) fails.push(`cave${v + 1}: not in the caverns (ring ${end.ring})`);
    const cw = await caughtUp(page);
    if (cw.loaded !== cw.slots || cw.queued > 2) fails.push(`cave${v + 1}: streaming fell behind (${JSON.stringify(cw)})`);
  }
  if (caves[2].memory.geometries !== caves[0].memory.geometries || caves[2].memory.textures !== caves[0].memory.textures) fails.push(`cave GPU memory grew: geo ${caves[0].memory.geometries}->${caves[2].memory.geometries}`);

  // Cake Volcano (5b.2): 3 hunting visits running circles round the Elder (suit owned), which blasts
  // and stamps craters; pips are kept topped up so a hit never ends a visit in a faint.
  const volcs = [];
  for (let v = 0; v < 3; v++) {
    await page.evaluate(([x, z, sv]) => {
      localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: sv, x, z, savedAt: 0, shop: { waders: 1, earmuffs: 1, suit: 1 } }));
      window.__game.continueRun();
    }, [VOLCANO_R, 0, SAVE_V]);
    await page.evaluate(() => { window.__volcPips = setInterval(() => window.__game.setPips(3), 200); });
    const end = await runPhase(page, 'volcano');
    const st = await snapshot(page);
    await page.evaluate(() => clearInterval(window.__volcPips));
    volcs.push(st);
    const el = await page.evaluate(() => window.__game.elder());
    console.log(line('volc' + (v + 1), st, `ring ${end.ring} elder ${el.on ? 'on' : 'off'} blasts ${el.blasts} hits ${el.hits} craters ${el.live} unicorns ${await page.evaluate(() => window.__game.unicorns().length)}`));
    gateCounts('volc' + (v + 1), st, P);
    if (end.ring !== 3) fails.push(`volc${v + 1}: not in the volcano (ring ${end.ring})`);
    if (el.blasts < 1 || el.stamped < 1) fails.push(`volc${v + 1}: the Elder did not blast (blasts ${el.blasts}, craters ${el.stamped})`);
    const vw = await caughtUp(page);
    if (vw.loaded !== vw.slots || vw.queued > 2) fails.push(`volc${v + 1}: streaming fell behind (${JSON.stringify(vw)})`);
  }
  if (volcs[2].memory.geometries !== volcs[0].memory.geometries || volcs[2].memory.textures !== volcs[0].memory.textures) fails.push(`volcano GPU memory grew: geo ${volcs[0].memory.geometries}->${volcs[2].memory.geometries}`);

  // The racecourse (6a.1): 3 races ridden by the in-page bot, the whole field on the track.
  const races = [];
  for (let v = 0; v < 3; v++) {
    await page.evaluate((sv) => {
      localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: sv, x: -40, z: 42, savedAt: 0, shop: { waders: 1, course: 1 }, ranch: { slots: [3, 5, 7, 9] } }));
      window.__game.continueRun();
      window.__game.setMeet(4, 1e6);
      window.__game.autoBot('race', -1, 1, 0.7, true);
    }, SAVE_V);
    for (;;) {
      const s = await page.evaluate(() => window.__game.state());
      if (s.t >= 26) break;
      await page.waitForTimeout(100);
    }
    const st = await snapshot(page);
    const r = await page.evaluate(() => window.__game.race());
    await page.evaluate(() => window.__game.autoBot('off'));
    races.push(st);
    console.log(line('race' + (v + 1), st, `phase ${r.phase} run ${r.racers[0].run.toFixed(0)} place ${r.place} bumps ${r.bumps}`));
    gateCounts('race' + (v + 1), st, P);
    if (r.phase !== 2 || r.racers[0].run < 100) fails.push(`race${v + 1}: the race did not run (phase ${r.phase}, run ${r.racers[0].run.toFixed(0)})`);
    const rw = await caughtUp(page);
    if (rw.loaded !== rw.slots || rw.queued > 2) fails.push(`race${v + 1}: streaming fell behind (${JSON.stringify(rw)})`);
  }
  if (races[2].memory.geometries !== races[0].memory.geometries || races[2].memory.textures !== races[0].memory.textures) fails.push(`race GPU memory grew: geo ${races[0].memory.geometries}->${races[2].memory.geometries}`);

  // Leading a tamed Elder home (5c.2): one walk from the meadow at 120 m into the yard, the
  // Elder drawn and following the whole way; it lets go of the lead in the yard.
  await page.evaluate((sv) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: sv, x: 120, z: 0, savedAt: 0, shop: { waders: 1, earmuffs: 1, suit: 1, harness: 1 }, elder: { phase: 4, x: 125, z: 0 } }));
    window.__game.continueRun();
    // The in-page bot of the volcano visits is still steering: off first, then a plain walk west.
    window.__game.autoBot('off');
    window.__game.bot(-1, 0, false);
  }, SAVE_V);
  for (;;) {
    const s = await page.evaluate(() => window.__game.state());
    if (s.t >= 26) break;
    await page.waitForTimeout(100);
  }
  const lead = await snapshot(page);
  await page.evaluate(() => window.__game.botOff());
  const le = await page.evaluate(() => window.__game.elder());
  console.log(line('lead', lead, `elder phase ${le.phase} x ${le.x.toFixed(1)}`));
  gateCounts('lead', lead, P);
  if (le.phase !== 6 && le.phase !== 7) fails.push(`lead: the Elder did not reach the yard (phase ${le.phase}, x ${le.x.toFixed(1)})`);

  const visits = [];
  for (let v = 0; v < VISITS; v++) {
    await startAt(page, BOUNDARY, 0);
    const end = await runPhase(page, 'heavy');
    const st = await snapshot(page);
    visits.push(st);
    if (heapDiff && (v === 1 || v === VISITS - 1)) snaps.push(await heapSummary(page));
    const hs = await page.evaluate(() => window.__game.hunt());
    const live = await page.evaluate(() => window.__game.unicorns().length);
    if (v === 0 || v === VISITS - 1) console.log(line('heavy' + (v + 1), st, `ring ${end.ring} props ${end.props} chunks ${end.world.loaded}/${end.world.slots} queued ${end.world.queued} unicorns ${live} nets ${hs.nets} cart ${hs.cart}`));
    gateCounts('heavy' + (v + 1), st, P);
    const hw = await caughtUp(page);
    if (hw.loaded !== hw.slots || hw.queued > 2) fails.push(`heavy${v + 1}: streaming fell behind (${JSON.stringify(hw)})`);
  }
  const a = visits[1];
  const c = visits[visits.length - 1];
  if (c.memory.geometries !== a.memory.geometries || c.memory.textures !== a.memory.textures) fails.push(`GPU memory grew: geo ${a.memory.geometries}->${c.memory.geometries}, tex ${a.memory.textures}->${c.memory.textures}`);
  const heapGrow = (c.heapBytes - a.heapBytes) / 1048576;
  if (heapGrow > HEAP_LIMIT_MB) fails.push(`JS heap grew ${heapGrow.toFixed(2)} MB from visit 2 to the last (limit ${HEAP_LIMIT_MB})`);
  const v = await page.evaluate(() => window.__game.violations());
  if (v.length) fails.push('invariants broken during bot play: ' + v.slice(0, 3).join(' | '));
  if (realGpu && c.avgFps < hub.avgFps * 0.9) fails.push(`heavy fps ${c.avgFps.toFixed(0)} more than 10% under hub ${hub.avgFps.toFixed(0)}`);
  if (heapDiff) printDiff(snaps[0], snaps[1]);
  const longs = await page.evaluate(() => window.__game.longFrames());
  for (const l of longs) if (l.timed) console.log(`long   ${l.ms} ms, our code ${l.js} ms, at ${l.at}, before: ${l.before}`);
  if (realGpu) {
    // Control: the same heavy visit on a newly opened page. If it is fast again, the slowdown comes with the page's age, not the scene.
    const p2 = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await p2.goto('file://' + file + '?test&perf=1&tier=medium');
    await waitGame(p2, "window.__game && window.__game.scene() === 'title'", 30000, 'title again');
    await startAt(p2, BOUNDARY, 0);
    await runPhase(p2, 'heavy');
    console.log(line('heavyN', await snapshot(p2), 'newly opened page, not gated'));
    await p2.close();
    await blank(browser, 'blank-end');
  }
  console.log(`heap per visit (MB): ${visits.map((x) => (x.heapBytes / 1048576).toFixed(2)).join(' ')}`);
  console.log(`heap growth visit2->10 ${heapGrow.toFixed(2)} MB; long frames >100ms: ${longs.length}${longs.length ? ' ' + JSON.stringify(longs.slice(0, 5)) : ''}`);
  console.log(realGpu ? 'GPU: real; fps gates applied' : 'GPU: software (SwiftShader); fps, p95 and worst are NOT valid and not gated');
  await browser.close();
  [...new Set(fails)].forEach((f) => console.log('FAIL  ' + f));
  console.log(`RESULT bot-perf ${fails.length ? 'FAIL' : 'PASS'}  fails=${new Set(fails).size}`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
