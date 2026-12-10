// Bot perf test (perf skill section 2.3), default tier medium, laptop size (desktop is master).
// Usage: node tools/bot-perf.cjs dist/index.html [--gpu]
// With --gpu (owner 2026-12-10): at the screen's own rate, the hub and the bog side by side, and an
// empty page measured turn about with the game (tools/freeze-gate.cjs judges the long frames).
// --gpu --soft runs that path on a software GPU, to try it; --plant burns 150 ms now and then in the game's frames.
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
const os = require('os');
const { SAVE_V } = require('./expect.cjs');
const gate = require('./freeze-gate.cjs');
// A witness outside Chrome: another process with a 5 ms timer, noting its own gaps.
const beats = [];
let beat = null;
function startBeat() {
  const code = 'let l=Date.now();setInterval(()=>{const n=Date.now();if(n-l>40)process.send([l,n]);l=n;},5);';
  beat = require('child_process').spawn(process.execPath, ['-e', code], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
  beat.on('message', (m) => beats.push(m));
}
const stuck = (list, a, z) => Math.round(list.reduce((x, g) => x + Math.max(0, Math.min(g[1], z) - Math.max(g[0], a)), 0));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const realGpu = process.argv.includes('--gpu');
const soft = !realGpu || process.argv.includes('--soft');
const plant = process.argv.includes('--plant');
// --heapdiff: heap snapshots after visit 2 and the last visit, diffed by object type (finds a leak's cause).
// A snapshot freezes the page for a few hundred ms: long frames in --heapdiff runs come from it.
const heapDiff = process.argv.includes('--heapdiff');
const snaps = [];
// --visits N: heavy visits for the soak (default 10).
const VISITS = Number((process.argv.find((a) => a.startsWith('--visits=')) || '--visits=10').split('=')[1]);
const SOFT = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const GPU = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'];
const ARGS = [...(soft ? SOFT : GPU), '--enable-precise-memory-info', '--js-flags=--expose-gc'];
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

// Real graphics chip only. A page not being measured is held: its frames wait. The main thread's
// own gaps are noted by a 5 ms timer, for the freeze gate.
function pageTools(plant) {
  const raf = window.requestAnimationFrame.bind(window);
  let held = false;
  let q = [];
  let n = 0;
  const burn = (f) => (t) => { if (++n % 400 === 0) { const e = performance.now() + 150; while (performance.now() < e); } f(t); };
  window.__raf = raf;
  window.requestAnimationFrame = (f) => { if (held) { q.push(f); return 0; } return raf(plant ? burn(f) : f); };
  window.__hold = (on) => { held = on; if (!on) { const w = q; q = []; w.forEach((f) => raf(f)); } };
  window.__work = [];
  const src = 'let l=Date.now();setInterval(()=>{const n=Date.now();if(n-l>40)postMessage([l,n]);l=n;},5);';
  const w = new Worker(URL.createObjectURL(new Blob([src])));
  w.onmessage = (e) => window.__work.push(e.data);
  window.__gaps = [];
  let last = performance.now();
  setInterval(() => { const t = performance.now(); if (t - last > 40) window.__gaps.push([last, t]); last = t; }, 5);
}

// The empty page (30 plain draws a frame), 6 s to settle and 20 s timed like a visit.
const control = { page: null, long: 0, s: 0 };
async function openEmpty(ctx) {
  const p = await ctx.newPage();
  await p.goto('file://' + path.join(__dirname, 'ci-faults.txt'));
  await p.evaluate(() => {
    document.body.textContent = '';
    const c = document.createElement('canvas');
    c.width = innerWidth;
    c.height = innerHeight;
    document.body.appendChild(c);
    const gl = c.getContext('webgl2');
    const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*0.4-0.2;gl_Position=vec4(p,0.0,1.0);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;out vec4 o;void main(){o=vec4(0.5);}'));
    gl.linkProgram(pr);
    gl.useProgram(pr);
    gl.bindVertexArray(gl.createVertexArray());
    const f = () => { requestAnimationFrame(f); const b = performance.now(); gl.clear(gl.COLOR_BUFFER_BIT); for (let k = 0; k < 30; k++) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); window.__busy = performance.now() - b; };
    f();
    window.__hold(true);
  });
  control.page = p;
}
async function emptyTurn(game) {
  if (!realGpu) return;
  await game.evaluate(() => window.__hold(true));
  await control.page.bringToFront();
  await control.page.evaluate(() => window.__hold(false));
  const { t: f, long, gaps, work } = await control.page.evaluate(() => new Promise((done) => {
    const t = [];
    const long = [];
    window.__gaps.length = 0;
    window.__work.length = 0;
    let last = 0;
    let t0 = 0;
    const g = (now) => {
      if (!t0) t0 = now;
      if (last && now - t0 > 6000) { t.push(now - last); if (now - last > 100) long.push([last, now, window.__busy, performance.timeOrigin]); }
      last = now;
      if (now - t0 < 26000) window.__raf(g); else setTimeout(() => done({ t, long, gaps: window.__gaps, work: window.__work }), 50);
    };
    window.__raf(g);
  }));
  await control.page.evaluate(() => window.__hold(true));
  await game.bringToFront();
  await game.evaluate(() => window.__hold(false));
  f.sort((x, y) => x - y);
  const sum = f.reduce((x, y) => x + y, 0);
  control.s += sum / 1000;
  control.long += f.filter((x) => x > 100).length;
  for (const [a, z, b, o] of long) console.log(`long   empty ${Math.round(z - a)} ms: drawing calls ${Math.round(b)}, main thread stuck ${stuck(gaps, a, z)}, worker ${stuck(work, a + o, z + o)}, other process ${stuck(beats, a + o, z + o)}`);
  console.log(`empty  fps ${(1000 * f.length / sum).toFixed(0)} p95 ${f[Math.floor(f.length * 0.95)].toFixed(1)} worst ${f[f.length - 1].toFixed(0)}`);
}

// The timed long frames of the visit just ended, and how long the game was busy in each: our code
// (drawing calls too) or the main thread, whichever is more.
const gameLong = [];
let gameS = 0;
let longSeen = 0;
async function visitLongs(page, name) {
  if (!realGpu) return [];
  gameS += 20;
  const { all, gaps, work, o } = await page.evaluate(() => ({ all: window.__game.longFrames(), gaps: window.__gaps.splice(0), work: window.__work.splice(0), o: performance.timeOrigin }));
  if (all.length >= 50) fails.push('the long-frame log is full');
  const rows = all.slice(longSeen).filter((l) => l.timed).map((l) => {
    const a = l.at - l.ms;
    const over = stuck(gaps, a, l.at);
    const why = `logic ${l.step} in ${l.steps} steps, drawing calls ${l.render}, our code in all ${l.js}, main thread stuck ${over}, worker ${stuck(work, a + o, l.at + o)}, other process ${stuck(beats, a + o, l.at + o)}, before: ${l.before}`;
    return { name, ms: l.ms, busy: Math.round(Math.max(l.js, over)), why };
  });
  longSeen = all.length;
  gameLong.push(...rows);
  rows.forEach((l) => console.log(`long   ${name} ${l.ms} ms, the game busy ${l.busy} ms: ${l.why}`));
  return rows;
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

// Turn about: the empty page after every other visit.
let emptyDue = false;
async function gateCounts(page, name, st, P) {
  if (st.calls >= P.maxCalls) fails.push(`${name}: calls ${st.calls} >= ${P.maxCalls}`);
  if (st.triangles >= P.maxTriangles) fails.push(`${name}: triangles ${st.triangles} >= ${P.maxTriangles}`);
  if (st.programCount > P.maxPrograms) fails.push(`${name}: programs ${st.programCount} > ${P.maxPrograms}`);
  if (st.newPrograms !== 0) fails.push(`${name}: ${st.newPrograms} shader programs built during play`);
  if (!realGpu) return;
  const longs = await visitLongs(page, name);
  // At a 60 a second screen 60 is the most there is: rounded, and without the long frames that are the machine's.
  const idle = longs.filter((l) => l.busy < gate.OURS_MS).reduce((x, l) => x + l.ms, 0) / 1000;
  const fps = st.avgFps * 20 / (20 - Math.min(idle, 10));
  if (fps < 59.5) fails.push(`${name}: avg fps ${fps.toFixed(1)} < 60`);
  if (st.p95 > P.maxP95Ms) fails.push(`${name}: p95 ${st.p95.toFixed(1)} > ${P.maxP95Ms}`);
  if (st.worst > P.maxWorstMs + 1 && !longs.length) fails.push(`${name}: worst ${st.worst.toFixed(0)} > ${P.maxWorstMs}, not in the long-frame log`);
  emptyDue = !emptyDue;
  if (emptyDue) await emptyTurn(page);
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
  const browser = await chromium.launch({ executablePath: !soft ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome', headless: soft, args: ARGS });
  gate.selfTest();
  if (realGpu) startBeat();
  // A newly started runner is busy with its own start (load 48 measured): wait for it, 4 minutes at most.
  for (let k = 0; realGpu && !soft && k < 48 && os.loadavg()[0] > 4; k++) await new Promise((r) => setTimeout(r, 5000));
  if (realGpu) console.log(`machine load ${os.loadavg()[0].toFixed(1)}`);
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  if (realGpu) await ctx.addInitScript(pageTools, false);
  const page = await ctx.newPage();
  if (plant) await page.addInitScript(pageTools, true);
  page.on('pageerror', (e) => fails.push('page error: ' + e.message));
  await page.goto('file://' + file + '?test&perf=1&tier=medium');
  await waitGame(page, "window.__game && window.__game.scene() === 'title'", 30000, 'title');
  if (realGpu) {
    await openEmpty(ctx);
    await page.bringToFront();
    await emptyTurn(page);
  }
  const P = { maxCalls: 500, maxTriangles: 500000, maxPrograms: 40, maxP95Ms: 25, maxWorstMs: 100 };

  await startAt(page, 0, 9);
  await runPhase(page, 'hub');
  const hub = await snapshot(page);
  console.log(line('hub', hub, ''));
  await gateCounts(page, 'hub', hub, P);

  // --slot=yard|empty: what runs in the first yard visits' place, four turns of one kind, then stop.
  const slot = (process.argv.find((x) => x.startsWith('--slot=')) || '=').split('=')[1];
  if (slot) {
    for (let v = 1; v <= 4; v++) {
      if (slot === 'empty') await emptyTurn(page);
      else { await startAt(page, 8, 6); await runPhase(page, 'yard'); console.log(line('yard' + v, await snapshot(page), '')); await visitLongs(page, 'yard' + v); }
    }
    console.log(`RESULT slot ${slot} DONE`);
    process.exit(0);
  }
  const yards = [];
  for (let v = 0; v < 3; v++) {
    await startAt(page, 8, 6);
    await runPhase(page, 'yard');
    const st = await snapshot(page);
    yards.push(st);
    const h = await page.evaluate(() => window.__game.harv());
    const r = await page.evaluate(() => window.__game.ranch());
    console.log(line('yard' + (v + 1), st, `pops ${h.pops} collected ${h.collected} debris ${h.debris} harvests ${r.harvests}`));
    await gateCounts(page, 'yard' + (v + 1), st, P);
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
    await gateCounts(page, 'cave' + (v + 1), st, P);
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
    await gateCounts(page, 'volc' + (v + 1), st, P);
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
    await gateCounts(page, 'race' + (v + 1), st, P);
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
  await gateCounts(page, 'lead', lead, P);
  if (le.phase !== 6 && le.phase !== 7) fails.push(`lead: the Elder did not reach the yard (phase ${le.phase}, x ${le.x.toFixed(1)})`);

  const visits = [];
  const hubs = [];
  const bogs = [];
  for (let v = 0; v < VISITS; v++) {
    const pair = realGpu && v % 3 === 0;
    if (pair) {
      await startAt(page, 0, 9);
      await runPhase(page, 'hub');
      hubs.push(await snapshot(page));
      console.log(line('hub' + (hubs.length + 1), hubs[hubs.length - 1], ''));
      await gateCounts(page, 'hub' + (hubs.length + 1), hubs[hubs.length - 1], P);
    }
    await startAt(page, BOUNDARY, 0);
    const end = await runPhase(page, 'heavy');
    const st = await snapshot(page);
    visits.push(st);
    if (pair) bogs.push(st);
    if (heapDiff && (v === 1 || v === VISITS - 1)) snaps.push(await heapSummary(page));
    const hs = await page.evaluate(() => window.__game.hunt());
    const live = await page.evaluate(() => window.__game.unicorns().length);
    if (v === 0 || v === VISITS - 1) console.log(line('heavy' + (v + 1), st, `ring ${end.ring} props ${end.props} chunks ${end.world.loaded}/${end.world.slots} queued ${end.world.queued} unicorns ${live} nets ${hs.nets} cart ${hs.cart}`));
    await gateCounts(page, 'heavy' + (v + 1), st, P);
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
  const mean = (list) => list.reduce((x, y) => x + y.avgFps, 0) / list.length;
  if (realGpu && mean(bogs) < mean(hubs) * 0.9) fails.push(`heavy fps ${mean(bogs).toFixed(0)} more than 10% under hub ${mean(hubs).toFixed(0)}`);
  if (heapDiff) printDiff(snaps[0], snaps[1]);
  const longs = await page.evaluate(() => window.__game.longFrames());
  if (realGpu) {
    console.log(`long frames: game ${gameLong.length} in ${gameS} s (busy 50 ms or more: ${gameLong.filter((l) => !(l.busy < gate.OURS_MS)).length}), empty page ${control.long} in ${control.s.toFixed(0)} s`);
    console.log(`side by side: hub ${hubs.map((x) => x.avgFps.toFixed(1)).join(' ')}, bog ${bogs.map((x) => x.avgFps.toFixed(1)).join(' ')}`);
    fails.push(...gate.judge(gameLong, gameS, control.long, control.s));
  }
  console.log(`heap per visit (MB): ${visits.map((x) => (x.heapBytes / 1048576).toFixed(2)).join(' ')}`);
  console.log(`heap growth visit2->10 ${heapGrow.toFixed(2)} MB; long frames >100ms: ${longs.length}${longs.length ? ' ' + JSON.stringify(longs.slice(0, 5)) : ''}`);
  console.log(realGpu ? 'GPU: real; fps gates applied' : 'GPU: software (SwiftShader); fps, p95 and worst are NOT valid and not gated');
  await browser.close();
  if (beat) beat.kill();
  [...new Set(fails)].forEach((f) => console.log('FAIL  ' + f));
  console.log(`RESULT bot-perf ${fails.length ? 'FAIL' : 'PASS'}  fails=${new Set(fails).size}`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
