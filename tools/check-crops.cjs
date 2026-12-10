// Crops check (Batch 4c.1): a new run's grass, found crops and sown plots; wild patches placed in
// their rings, clear of toffee pools and posts; plots ripen in play time (grass 240 s, 4c.3 tuning; others
// 300 s), harvest banks and sows again; the plot panel (choice cycles found crops only, count,
// Plant, Replant, Growing, Harvest, bar); picking a ripe patch (action in reach: crop banked,
// found, regrows in 240 s; the action button shows it; out of reach or picked, the press fires a
// net); the feed bin takes grass, no free refill; pause; save v13 round trip, bad saved crops,
// v12 bin migrated into grass, new run. Every step runs under the invariant monitor; a planted
// break proves the monitor fires.
// Usage: node tools/check-crops.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 67 to 75), not from CONFIG:
// 6 grass and 2 grass plots to start; 4 plots from x -9.5 every 4 units west, front point 2.5
// south of z -1.5; grass ripens in 240 s for 2 (4c.3 tuning, was 120 s for 3), other crops 300 s for 2; a wild patch gives 2
// (grass 3) and regrows in 240 s, picked within 1.6 m; meadow 40 to 160, bog 165 to 310 from
// the barn; patches 6 units clear of pools and posts; 28 crops, 50 patches.
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const N = 28;
const PLOT_X = [-9.5, -13.5, -17.5, -21.5];
const FRONT_Z = 1.0;
const BIN = { x: -3.5, z: 6.6 };
const FAR = { x: 0, z: -30 };
const GRASS_T = 240;
const GROW_T = 300;
const REGROW = 240;
const CHERRY = 1;
const SHERBET = 13;
const BUBBLEGUM = 8;

const ev = (fn, arg) => page.evaluate(fn, arg);
async function until(cond, arg, capMs) {
  if (page.fastUntil) return page.fastUntil(cond, arg, capMs || 20000);
  const t0 = Date.now();
  while (Date.now() - t0 < (capMs || 20000)) {
    if (await page.evaluate(cond, arg)) return true;
    await page.waitForTimeout(30);
  }
  return false;
}
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);
}
const seenViolations = [];
async function collectViolations() {
  for (const v of await ev(() => window.__game.violations())) seenViolations.push(v);
}
async function startAt(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, extra, version || SAVE_V]);
  await waitGame(0.1);
}
const now = async () => (await ev(() => window.__game.state())).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 60000);
}
const fast = (n) => ev((n) => window.__game.fast(n), n);
const crops = () => ev(() => window.__game.crops());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const hidden = (id) => has(id, 'is-hidden');
const barM = () => ev(() => document.getElementById('penBarFill').style.getPropertyValue('--m'));
const key = async (k) => { await page.keyboard.press('Digit' + k); await waitGame(0.15); };
const act = async () => { await ev(() => window.__game.action(1)); await waitGame(0.15); };
const savedNow = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
const plotAt = (k) => ({ x: PLOT_X[k], z: FRONT_Z });
const fill = (n, list) => { const s = new Array(n).fill(0); list.forEach((v, i) => { s[i] = v; }); return s; };
const found = (ids) => { const f = fill(N, []); for (const i of ids) f[i] = 1; return f; };
const store = (pairs) => { const s = fill(N, []); for (const [i, v] of pairs) s[i] = v; return s; };

async function testNewRun() {
  await ev(() => { localStorage.removeItem('prismatic-rancher.save'); window.__game.newRun(); window.__game.fast(1); });
  await waitGame(0.2);
  const c = await crops();
  check('new run: 6 grass, only grass found, plots 1 and 2 sown with grass, 3 and 4 empty', c.store[0] === 6 && c.store.slice(1).every((v) => v === 0) && c.found.join('') === '1' + '0'.repeat(N - 1) && c.plot.join() === '0,0,-1,-1' && c.plotT.every((t) => t < 1), JSON.stringify({ plot: c.plot, plotT: c.plotT }));
  check('4 plots from x -9.5 every 4 west', c.plotXs.join() === PLOT_X.join(), c.plotXs.join());
  const p = c.patches;
  const mud = await ev(() => window.__game.mudPools());
  // 5a.1: 4 cavern patches (Black Licorice Root 10, Dragee Pod 11) join after the first 50, in the caverns 320 to 480.
  const ringOk = p.every((q) => { const r = Math.hypot(q.x, q.z); return [12, 19].includes(q.crop) ? r > 480 && r < 640 : [10, 11].includes(q.crop) ? r > 320 && r < 480 : r >= 40 && r <= 310; });
  // 5b.1: 4 volcano patches (Honeycomb 12, Saffron 19) in 480 to 640.
  check('58 wild patches, all ripe; meadow and bog ones between 40 and 310 units from the barn, cavern ones 320 to 480, volcano ones 480 to 640', p.length === 58 && p.every((q) => q.t === 0) && ringOk, String(p.length));
  // Meadow crops (ring 0) sit in 40 to 160; bog crops (Bubblegum 8, Marshmallow 9, Clove 15, Hush 18, Soda 22, Carrot 23, Melon 24, Gobstopper 26) in 165 to 310.
  const bog = new Set([8, 9, 15, 18, 22, 23, 24, 26]);
  const wrong = p.filter((q) => { const r = Math.hypot(q.x, q.z); return [12, 19].includes(q.crop) ? r <= 480 || r >= 640 : [10, 11].includes(q.crop) ? r <= 320 || r >= 480 : bog.has(q.crop) ? r < 165 || r > 310 : r < 40 || r > 160; });
  check('each patch in its crop\'s ring (bog crops 165 to 310, the rest 40 to 160)', wrong.length === 0, JSON.stringify(wrong.slice(0, 2)));
  const counts = fill(N, []);
  for (const q of p) counts[q.crop]++;
  check('grass has 4 patches; every other crop 2 (5a.1 caverns 10 and 11, 5b.1 volcano 12 and 19)', counts[0] === 4 && counts.every((n, i) => i === 0 || n === 2), counts.join());
  const posts = await ev(() => window.__game.postSpots ? window.__game.postSpots() : null);
  const pools = mud || [];
  const nearPool = p.filter((q) => pools.some((m) => Math.hypot(q.x - m.x, q.z - m.z) < m.r + 6));
  check('no patch within 6 units of a toffee pool', pools.length > 0 && nearPool.length === 0, `pools ${pools.length} near ${nearPool.length}`);
  check('no patch within 6 units of a pickup post', !posts || p.every((q) => posts.every((s) => Math.hypot(q.x - s.x, q.z - s.z) >= 6)), posts ? '' : 'post hook missing');
}

async function testGrow() {
  await startAt(FAR, { crops: { store: store([[0, 1]]), found: found([0, CHERRY]), plot: [0, CHERRY, -1, -1], plotT: [GRASS_T - 2, GRASS_T + 10] } });
  await waitGame(3);
  const c = await crops();
  check('grass ripens in 240 s; cherry is not ripe at 250 s (it takes 300)', c.plotT[0] === GRASS_T && c.plotT[1] > GRASS_T + 10 && c.plotT[1] < GROW_T, JSON.stringify(c.plotT));
  check('a ripe plot banks nothing by itself', c.store[0] === 1);
  await startAt(FAR, { crops: { store: store([]), found: found([0, CHERRY]), plot: [CHERRY], plotT: [GROW_T - 1] } });
  await waitGame(2);
  check('cherry ripens at 300 s and stays ripe', (await crops()).plotT[0] === GROW_T);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  await startAt(FAR, { crops: { store: store([]), found: found([0]), plot: [0], plotT: [10] } });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const a = (await crops()).plotT[0];
  await page.waitForTimeout(1500);
  const b = (await crops()).plotT[0];
  const scene = await ev(() => window.__game.scene());
  await page.keyboard.press('Escape');
  check('plots do not grow while paused', scene === 'pause' && a === b, JSON.stringify({ a, b, scene }));
}

async function testPanel() {
  await startAt(plotAt(1), { crops: { store: store([[0, 5], [CHERRY, 3]]), found: found([0, CHERRY, SHERBET]), plot: [0, 0, -1, -1], plotT: [0, 120] } });
  await waitGame(0.3);
  check('at plot 2 the plot panel opens: head, no mode row, Fertilise third row (4c.2)', (await text('penHead')) === 'Plot 2' && (await hidden('penModes')) && !(await hidden('penRow2')) && (await text('btnHarv2')) === 'Fertilise' && !(await hidden('penBreed')));
  check('row 1: the crop to sow (grass), its count (5) and name', (await text('penSwatch0')) === '5' && (await text('btnHarv0')) === 'Cotton Candy Grass');
  check('row 2: growing the same crop: Growing, greyed; bar 120 of 240 s, label Crop growth', (await text('btnHarv1')) === 'Growing' && (await has('btnHarv1', 'is-off')) && Math.abs(Number(await barM()) - 0.5) < 0.02 && (await ev(() => document.getElementById('penBar').getAttribute('aria-label'))) === 'Crop growth', await barM());
  await key(2);
  check('key 2 on a plot growing the chosen crop does nothing', (await crops()).sown === 0);
  await key(1);
  check('key 1: the next found crop (Cherry, 3 held)', (await crops()).choice[1] === CHERRY && (await text('btnHarv0')) === 'Cherry Gumdrop Bush' && (await text('penSwatch0')) === '3' && (await text('btnHarv1')) === 'Replant');
  await key(1);
  check('key 1 skips unfound crops: Sherbet Root next', (await crops()).choice[1] === SHERBET);
  await key(1);
  check('and wraps back to grass', (await crops()).choice[1] === 0);
  await key(1);
  await key(2);
  const c = await crops();
  check('Replant swaps the growing grass for cherry, growth from 0, and saves', c.plot[1] === CHERRY && c.plotT[1] < 0.5 && (await savedNow()).crops.plot[1] === CHERRY);
  await startAt(plotAt(2), { crops: { store: store([]), found: found([0]), plot: [0, 0, -1, -1] } });
  await waitGame(0.2);
  check('an empty plot: empty swatch, Plant; the bar empty and grey', (await text('btnHarv1')) === 'Plant' && (await has('penSwatch1', 'is-empty')) && (await has('penBar', 'is-off')));
  await ev(() => document.getElementById('btnHarv1').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  await waitGame(0.2);
  check('tapping Plant sows grass (phone route)', (await crops()).plot[2] === 0 && (await text('btnHarv1')) === 'Growing');
  await key(3);
  check('key 3 at a plot does nothing', (await crops()).sown === 1);
}

async function testHarvest() {
  await startAt(plotAt(0), { crops: { store: store([[0, 2], [CHERRY, 1]]), found: found([0, CHERRY]), plot: [0, CHERRY, -1, -1], plotT: [GRASS_T, GROW_T] } });
  await waitGame(0.2);
  check('a ripe plot: Harvest, the bar full and yellow', (await text('btnHarv1')) === 'Harvest' && (await has('penBar', 'is-held')) && (await barM()) === '1');
  await key(2);
  const c = await crops();
  check('harvesting ripe grass banks 2 and sows grass again from 0', c.store[0] === 4 && c.plot[0] === 0 && c.plotT[0] < 0.5 && c.harvests === 1, JSON.stringify({ store: c.store[0], plotT: c.plotT[0] }));
  check('a harvest saves', (await savedNow()).crops.store[0] === 4);
  await startAt(plotAt(1), { crops: { store: store([[CHERRY, 1]]), found: found([0, CHERRY]), plot: [0, CHERRY, -1, -1], plotT: [0, GROW_T] } });
  await waitGame(0.2);
  await key(1);
  await key(2);
  const d = await crops();
  check('a ripe cherry plot banks 2; with grass chosen it is sown with grass', d.store[CHERRY] === 3 && d.plot[1] === 0 && d.plotT[1] < 0.5, JSON.stringify({ cherry: d.store[CHERRY], plot: d.plot }));
}

async function testPick() {
  await startAt(FAR, {});
  const c0 = await crops();
  const q = c0.patches.find((p) => p.crop === CHERRY);
  const g = c0.patches.find((p) => p.crop === 0);
  await startAt({ x: q.x + 1.0, z: q.z }, { crops: { store: store([[0, 1]]), found: found([0]) } });
  await waitGame(0.2);
  const nets0 = (await ev(() => window.__game.hunt())).nets;
  check('in reach (1 unit) of a ripe patch the action button turns into a pick', (await crops()).actPick && (await has('btnAct', 'is-pick')));
  await act();
  const c = await crops();
  const idx = c.patches.findIndex((p) => p.x === q.x && p.z === q.z);
  check('the action picks it: 2 Cherry banked, Cherry found, no net fired', c.store[CHERRY] === 2 && c.found[CHERRY] === 1 && c.picks === 1 && (await ev(() => window.__game.hunt())).nets === nets0, JSON.stringify({ cherry: c.store[CHERRY], nets: [nets0] }));
  check('the patch regrows in 240 s; the button is a net again', Math.abs(c.patches[idx].t - REGROW) < 0.5 && !(await has('btnAct', 'is-pick')));
  check('a pick saves', (await savedNow()).crops.found[CHERRY] === 1);
  await act();
  check('a picked patch is not picked again: the press fires a net', (await crops()).picks === 1 && (await ev(() => window.__game.hunt())).nets === nets0 - 1);
  await fast(8);
  await waitGame(REGROW + 1);
  await fast(1);
  check('ripe again after 240 s of play', (await crops()).patches[idx].t === 0);
  await startAt({ x: q.x + 1.8, z: q.z }, {});
  await waitGame(0.2);
  check('out of reach (1.8 units) there is no pick', !(await crops()).actPick);
  await startAt({ x: g.x, z: g.z + 0.5 }, { crops: { store: store([[0, 0]]), found: found([0]) } });
  await act();
  check('a wild grass patch gives 3 grass (into the barn bin)', (await crops()).store[0] === 3 && (await ev(() => window.__game.feed())).bin === 3);
}

async function testBin() {
  await startAt(BIN, { crops: { store: store([[0, 1]]), found: found([0]), plot: [-1, -1, -1, -1] } });
  await waitGame(0.2);
  await act();
  const f = await ev(() => window.__game.feed());
  check('the feed bin takes grass: 1 carried, 0 grass left', f.carry === 1 && f.bin === 0 && (await crops()).store[0] === 0);
  const nets0 = (await ev(() => window.__game.hunt())).nets;
  await act();
  check('an empty bin takes nothing (no grass, the action is not feed)', (await ev(() => window.__game.feed())).carry === 1 && !(await ev(() => window.__game.feed())).actFeed, String(nets0));
  await fast(8);
  await waitGame(60);
  await fast(1);
  check('no free refill: still 0 grass after 60 s', (await crops()).store[0] === 0);
}

async function testSave() {
  await startAt(FAR, { crops: { store: store([[0, 9], [CHERRY, 4], [BUBBLEGUM, 2]]), found: found([0, CHERRY, BUBBLEGUM]), plot: [CHERRY, BUBBLEGUM, 0, -1], plotT: [100, 50, 20, 0], patch: [10, 0, 239] } });
  const c = await crops();
  check('save v13 restores stores, found crops, plots and patch clocks', c.store[0] === 9 && c.store[CHERRY] === 4 && c.found[BUBBLEGUM] === 1 && c.plot.join() === `${CHERRY},${BUBBLEGUM},0,-1` && Math.abs(c.plotT[0] - 100) < 0.5 && Math.abs(c.patches[0].t - 10) < 0.5 && Math.abs(c.patches[2].t - 239) < 0.5);
  const s = await ev(() => { localStorage.removeItem('prismatic-rancher.save'); dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('prismatic-rancher.save')); });
  check('a save writes the crops in the current format', !!s && s.v === SAVE_V && !!s.crops && s.crops.store[0] === 9 && s.crops.plot[1] === BUBBLEGUM && s.crops.found[CHERRY] === 1);
  await startAt(FAR, { crops: { store: [-4, 'x', 2.7], found: [0, 2, 1], plot: [SHERBET, 2, 99, 'x'], plotT: [50, 9999, 5, 5], patch: [-5, 9999, 'x'] } });
  const b = await crops();
  check('bad saved crops: stores clamped and floored, grass always found, unfound or bad plots empty, clocks clamped', b.store[0] === 0 && b.store[1] === 0 && b.store[2] === 2 && b.found[0] === 1 && b.found[1] === 0 && b.found[2] === 1 && b.plot.join() === '-1,2,-1,-1' && b.plotT[1] === GROW_T && b.patches[0].t === 0 && Math.abs(b.patches[1].t - REGROW) < 0.5 && b.patches[2].t === 0, JSON.stringify({ store: b.store.slice(0, 3), plot: b.plot, plotT: b.plotT }));
  await startAt(FAR, { feed: { bin: 3, carry: 1 } }, 12);
  const m = await crops();
  check('version 12 save: its 3 bin portions become 3 grass; grass plots 1 and 2 sown; every patch ripe', m.store[0] === 3 && m.plot.join() === '0,0,-1,-1' && m.patches.every((p) => p.t === 0) && (await ev(() => window.__game.feed())).carry === 1);
  await startAt(FAR, { feed: { bin: 99 } }, 12);
  check('a bad v12 bin is clamped to 4 grass', (await crops()).store[0] === 4);
  await ev(() => window.__game.newRun());
  await waitGame(0.1);
  const f = await crops();
  check('new run: 6 grass, only grass found, plots 1 and 2 grass', f.store[0] === 6 && f.found.reduce((a, b) => a + b, 0) === 1 && f.plot.join() === '0,0,-1,-1');
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  check('every crop has a name (28)', (await ev(() => window.__game.cropNames ? window.__game.cropNames().length : -1)) === N);
  for (const t of [testNewRun, testGrow, testPanel, testHarvest, testPick, testBin, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await startAt(FAR, {});
  await ev(() => window.__game.breakCrops());
  check('the monitor fires on a planted negative grass count', await until(() => window.__game.violations().some((x) => x.includes('crop 0')), null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT crops ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
