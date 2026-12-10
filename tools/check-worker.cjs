// Worker check (Batch 4e): the goblin janitor. The shed panel (Hire, Tier up, Max; Snack), prices
// and tiers, the Company notices; chores in play time: feed a rattling then a hungry pen with grass
// from the bin (walking to the bin first), top up a pen at half food, a Nougat Pumpkin for a
// rattling pen with an empty bin, trim horns held 60 s at the plain amount, a fed pen's mode treat
// at 0 charges; never posts; nothing without grass; nothing before hire. Tier and snack speeds.
// Save v16 round trip, bad values, v15 migration, new run. Every step runs under the invariant
// monitor; a planted break proves it fires.
// Usage: node tools/check-worker.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 101 to 109), not from CONFIG:
// shed at x 12.5, z 6 (panel within 1.8), goblin home 12.5, 7.4; prices 150, 150, 250, 400
// Sparkle-Steaks; walk 2.6, 3.2, 3.8, 4.5 m/s; trim wait 60 s; snack x1.5 for 90 s; bin stand
// -3.5, 7.0; pen 1 gate 9.5, 1.9. Crop ids: grass 0, pumpkin 21, soda 22, gourd 26.
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const N = 28;
const GRASS = 0;
const PUMPKIN = 21;
const SODA = 22;
const GOURD = 26;
const SHED = { x: 12.5, z: 7.4 };
const FAR = { x: 0, z: -30 };
const BIN = { x: -3.5, z: 7.0 };
const PRICES = [150, 150, 250, 400];
const SPEEDS = [2.6, 3.2, 3.8, 4.5];
const PH = { fed: 0, hungry: 1, rattle: 2 };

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
  await until((t) => window.__game.state().t > t, t0 + secs, 90000);
}
// Waits until cond (a page-side test on worker()) holds, capped at secs of game time (checks wait
// on game time, never the clock); returns whether it holds.
async function untilGame(cond, arg, secs) {
  const t0 = await now();
  const c = cond.toString();
  await until(([c, end]) => window.__game.state().t > end || new Function('w', 'return (' + c + ')(w)')(window.__game.worker()), [c, t0 + secs], 120000);
  return ev((c) => new Function('w', 'return (' + c + ')(w)')(window.__game.worker()), c);
}
const fast = (n) => ev((n) => window.__game.fast(n), n);
const worker = () => ev(() => window.__game.worker());
const feed = () => ev(() => window.__game.feed());
const crops = () => ev(() => window.__game.crops());
const ranch = () => ev(() => window.__game.ranch());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const hidden = (id) => has(id, 'is-hidden');
const key = async (k) => { await page.keyboard.press('Digit' + k); await waitGame(0.15); };
const savedNow = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
const store = (pairs) => { const s = new Array(N).fill(0); for (const [i, v] of pairs) s[i] = v; return s; };
const found = (ids) => { const f = new Array(N).fill(0); f[0] = 1; for (const i of ids) f[i] = 1; return f; };
const slots = (list) => { const s = new Array(12).fill(-1); list.forEach((c, i) => { s[i] = c; }); return s; };
const modes = (list) => { const m = new Array(6).fill(0); list.forEach((c, i) => { m[i] = c; }); return m; };
const setHunger = (i, f, h) => ev(([i, f, h]) => window.__game.setHunger(i, f, h), [i, f, h]);
// Polls the goblin in the page every frame until cond (a page-side test on worker()) holds or
// secs of game time pass; returns the closest it came to point p.
const track = (cond, p, secs) => ev(([c, p, secs]) => new Promise((done) => {
  const test = new Function('w', 'return (' + c + ')(w)');
  const end = window.__game.state().t + secs;
  let best = 1e9;
  (function poll() {
    const w = window.__game.worker();
    best = Math.min(best, Math.hypot(w.x - p.x, w.z - p.z));
    if (test(w) || window.__game.state().t > end) { done(best); return; }
    requestAnimationFrame(poll);
  })();
}), [cond.toString(), p, secs]);
// Walking speed: game-time distance over game time while the goblin walks along the lane.
const speedOnLane = () => ev(() => new Promise((done) => {
  let a = null;
  (function poll() {
    const w = window.__game.worker();
    const t = window.__game.state().t;
    if (w.state === 1 && Math.abs(w.z - 8) < 0.01) {
      if (!a) a = { x: w.x, t };
      else if (t - a.t > 1) { done(Math.abs(w.x - a.x) / (t - a.t)); return; }
    } else if (a) a = null;
    requestAnimationFrame(poll);
  })();
}));
const grass = (n, more) => ({ crops: { store: store([[GRASS, n]].concat(more || [])), found: found([PUMPKIN, SODA, GOURD]) } });

async function testPanel() {
  await startAt(SHED, { ranch: { res: [0, 100, 0] } });
  await waitGame(0.2);
  const w = await worker();
  check('shed panel opens: head Goblin, no mode switch, no bar or extra rows', (await text('penHead')) === 'Goblin' && (await hidden('penModes')) && (await hidden('penBreed')) && (await hidden('penRow2')) && (await hidden('penRow3')));
  check('row 1: Sparkle-Steaks price 150 and Hire, greyed with 100 steaks', (await text('penSwatch0')) === '150' && (await text('btnHarv0')) === 'Hire' && (await has('btnHarv0', 'is-off')));
  check('row 2: gourd count 0 and Snack, greyed before hire', (await text('penSwatch1')) === '0' && (await text('btnHarv1')) === 'Snack' && (await has('btnHarv1', 'is-off')));
  check('no goblin before hire: not in the scene, tier 0', w.tier === 0 && !w.inScene);
  await key(1);
  check('key 1 unaffordable: nothing bought', (await worker()).tier === 0 && (await ranch()).res[1] === 100);
}

async function testHire() {
  await startAt(SHED, { ranch: { res: [0, 1000, 0] } });
  await waitGame(0.2);
  await key(1);
  const w = await worker();
  const r = await ranch();
  check('hire: tier 1, 150 steaks spent, the goblin in the scene at its shed', w.tier === 1 && r.res[1] === 850 && w.inScene && Math.hypot(w.x - SHED.x, w.z - SHED.z) < 0.01, JSON.stringify({ tier: w.tier, res: r.res }));
  check('the hire Company notice shows', !(await hidden('notice')) && (await text('notice')).startsWith('A janitor for every ranch!'));
  check('head Goblin T1; row 1 now 150 and Tier up', (await text('penHead')) === 'Goblin T1' && (await text('penSwatch0')) === '150' && (await text('btnHarv0')) === 'Tier up');
  const s = await savedNow();
  check('a hire saves the tier and the spending', s.v === SAVE_V && s.worker && s.worker.tier === 1 && s.ranch.res[1] === 850);
  await key(1);
  check('tier 2 for 150; the tier notice shows', (await worker()).tier === 2 && (await ranch()).res[1] === 700 && (await text('notice')).startsWith('Bigger brush, longer teeth!'));
  check('row 1 shows 250 for tier 3', (await text('penSwatch0')) === '250');
  await key(1);
  await key(1);
  const w4 = await worker();
  check('tiers 3 and 4 for 250 and 400: 50 steaks left', w4.tier === 4 && (await ranch()).res[1] === 50, JSON.stringify((await ranch()).res));
  check('at T4: Max, empty swatch, greyed', (await text('btnHarv0')) === 'Max' && (await has('penSwatch0', 'is-empty')) && (await has('btnHarv0', 'is-off')) && (await text('penHead')) === 'Goblin T4');
  await key(1);
  check('key 1 at Max does nothing', (await worker()).tier === 4 && (await ranch()).res[1] === 50);
  await waitGame(4.2);
  check('the notice card closes after 4 s', await hidden('notice'));
}

async function testFeed() {
  const food0 = new Array(9).fill(240);
  food0[0] = 0;
  await startAt(FAR, Object.assign({ ranch: { slots: slots([0, 4]) }, feed: { food: food0, hungry: new Array(9).fill(0) }, worker: { tier: 1 } }, grass(6)));
  await fast(4);
  const near = await track((w) => w.feeds >= 1, BIN, 60);
  const w = await worker();
  const f = await feed();
  check('a hungry pen: the goblin walks to the bin, then feeds the pen', w.feeds === 1 && near < 0.3 && f.phase[0] === PH.fed && f.food[0] > 230, JSON.stringify({ feeds: w.feeds, near, phase: f.phase[0], food: f.food[0] }));
  check('one portion left the bin (6 to 5), saved', f.bin === 5 && (await savedNow()).crops.store[GRASS] === 5);
  const home = await untilGame((w) => w.state === 0 && Math.hypot(w.x - 12.5, w.z - 7.4) < 0.01, null, 40);
  await waitGame(0.1);
  const w2 = await worker();
  // Idle at the shed it stays idle: every frame for 1 s of game time (a goblin that restarts a
  // walk home every chore search counts a walk here).
  const walks0 = (await worker()).walks;
  await waitGame(1);
  const walks1 = (await worker()).walks;
  check('idle at the shed it stays idle: no walk started in 1 s (4 chore searches)', home && walks1 === walks0 && (await worker()).state === 0, JSON.stringify({ walks0, walks1 }));
  check('nothing else to do: it walks back to the shed and waits', home && w2.job === 0 && w2.chores === 1, JSON.stringify({ x: w2.x, z: w2.z, state: w2.state, job: w2.job, chores: w2.chores, feeds: w2.feeds, trims: w2.trims, treats: w2.treats, pumpkins: w2.pumpkins, home }));
  // Priority: a rattling pen before a pen at half food.
  // Both hungers come in the save: set by two page calls, the goblin's 0.25 s chore search could
  // run between them and start the top-up first (a test race seen in 4g.1, not a game fault).
  const food = new Array(9).fill(240);
  const hungry = new Array(9).fill(0);
  food[0] = 100;
  food[1] = 0;
  hungry[1] = 61;
  await startAt(FAR, Object.assign({ ranch: { slots: slots([0, -1, 2]) }, feed: { food, hungry }, worker: { tier: 4 } }, grass(6)));
  await fast(4);
  await untilGame((w) => w.feeds >= 1, null, 40);
  const f1 = await feed();
  check('a rattling pen is fed before a pen at half food', f1.phase[1] === PH.fed && f1.food[1] > 230 && f1.food[0] < 100, JSON.stringify({ food: f1.food.slice(0, 2) }));
  await untilGame((w) => w.feeds >= 2, null, 40);
  const f2 = await feed();
  check('then the pen at half food is topped up', f2.food[0] > 230 && f2.bin === 4, JSON.stringify({ food: f2.food.slice(0, 2), bin: f2.bin }));
}

async function testNoGrass() {
  await startAt(FAR, Object.assign({ ranch: { slots: slots([0]) }, worker: { tier: 1 } }, grass(0)));
  await setHunger(0, 0, 0);
  await fast(4);
  await waitGame(40);
  const w = await worker();
  check('an empty bin and no pumpkin: no feed, no chore', w.feeds === 0 && w.chores === 0 && w.state === 0);
  // The bin empties while the goblin walks to the pen (the player took the last portion): no feed.
  await startAt(FAR, Object.assign({ ranch: { slots: slots([0]) }, worker: { tier: 1 } }, grass(1)));
  await setHunger(0, 0, 0);
  const going = await untilGame((w) => w.job === 1 && w.state === 1, null, 5);
  await ev(() => window.__game.setCrop(0, 0));
  await fast(4);
  await waitGame(30);
  const g = await worker();
  check('the bin empties on the way: the pen is not fed, no portion made up', going && g.feeds === 0 && (await feed()).phase[0] !== PH.fed && (await crops()).store[GRASS] === 0, JSON.stringify({ going, feeds: g.feeds }));
  await startAt(FAR, Object.assign({ ranch: { slots: slots([0]) } }, grass(6)));
  await setHunger(0, 0, 0);
  await fast(4);
  await waitGame(40);
  check('no goblin hired: a hungry pen stays hungry', (await feed()).phase[0] !== PH.fed && (await worker()).chores === 0);
}

async function testPumpkin() {
  await startAt(FAR, Object.assign({ ranch: { slots: slots([0]) }, worker: { tier: 1 } }, grass(0, [[PUMPKIN, 2]])));
  await setHunger(0, 0, 61);
  await fast(2);
  await untilGame((w) => w.pumpkins >= 1, null, 18);
  const f = await feed();
  const c = await crops();
  check('a rattling pen with an empty bin gets one Nougat Pumpkin: back to hungry, no escape', (await worker()).pumpkins === 1 && f.phase[0] === PH.hungry && f.hungry[0] < 10 && f.escapes === 0 && c.store[PUMPKIN] === 1, JSON.stringify({ phase: f.phase[0], hungry: f.hungry[0], pumpkin: c.store[PUMPKIN] }));
  check('a merely hungry pen gets no pumpkin', (await worker()).pumpkins === 1);
}

async function testTrim() {
  await startAt(FAR, { ranch: { slots: slots([0, 4]), modes: modes([2]), res: [0, 0, 10] }, sustain: { horn: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, worker: { tier: 4 } });
  await fast(8);
  await waitGame(55);
  const k0 = await ev(() => window.__game.sustain());
  check('a grown horn waits: no goblin trim before 60 s', k0.workerTrims === 0 && k0.horn[0] === 1);
  await untilGame((w) => w.trims >= 2, null, 30);
  const k = await ev(() => window.__game.sustain());
  const r = await ranch();
  check('after 60 s the goblin trims both horns at the plain amount (red 1, blue 2)', k.workerTrims === 2 && k.horn[0] === 0 && k.horn[1] === 0 && r.res[2] === 13 && k.trims === 0 && k.hits === 0, JSON.stringify({ wt: k.workerTrims, res: r.res, pay: k.lastPay }));
  check('a goblin trim saves', (await savedNow()).ranch.res[2] === 13);
}

async function testTreat() {
  await startAt(FAR, Object.assign({ ranch: { slots: slots([0]), modes: modes([1]) }, worker: { tier: 4 } }, grass(6, [[SODA, 3]])));
  await fast(4);
  await untilGame((w) => w.treats >= 1, null, 30);
  const tr = await ev(() => window.__game.treats());
  check('a fed tap pen at 0 charges gets a Soda Bean: 5 charges, 2 beans left', (await worker()).treats === 1 && tr.soda[0] === 5 && (await crops()).store[SODA] === 2, JSON.stringify({ soda: tr.soda[0] }));
  await waitGame(15);
  check('with charges left, no second bean', (await worker()).treats === 1 && (await crops()).store[SODA] === 2);
}

async function testNever() {
  const food = new Array(9).fill(240);
  const hungry = new Array(9).fill(0);
  food[6] = 0;
  await startAt(FAR, Object.assign({ posts: { held: [0, -1, -1, -1, -1, -1] }, feed: { food, hungry }, worker: { tier: 4 } }, grass(6)));
  await fast(4);
  await waitGame(30);
  const f = await feed();
  check('a hungry post is not the goblin\'s job (the orc\'s, 4g)', (await worker()).feeds === 0 && f.phase[6] !== PH.fed, JSON.stringify({ phase: f.phase[6], held: (await ev(() => window.__game.posts())).held.slice(0, 2) }));
}

async function testSpeed() {
  await startAt(FAR, Object.assign({ ranch: { slots: slots([0]) }, worker: { tier: 1 } }, grass(6)));
  await setHunger(0, 0, 0);
  const v1 = await speedOnLane();
  check('T1 walks 2.6 m/s', Math.abs(v1 - SPEEDS[0]) < 0.1, v1.toFixed(2));
  await startAt(FAR, Object.assign({ ranch: { slots: slots([0]) }, worker: { tier: 4 } }, grass(6)));
  await setHunger(0, 0, 0);
  const v4 = await speedOnLane();
  check('T4 walks 4.5 m/s', Math.abs(v4 - SPEEDS[3]) < 0.1, v4.toFixed(2));
  await startAt(SHED, Object.assign({ ranch: { slots: slots([0]) }, worker: { tier: 1 } }, grass(6, [[GOURD, 1]])));
  await waitGame(0.2);
  check('Snack lit with a gourd held', !(await has('btnHarv1', 'is-off')) && (await text('penSwatch1')) === '1');
  await key(2);
  const w = await worker();
  check('Snack: one gourd eaten, 90 s of snack, button greyed, the bar row shows', w.snacks === 1 && w.snack > 89 && (await crops()).store[GOURD] === 0 && (await has('btnHarv1', 'is-off')) && !(await hidden('penBreed')));
  check('a snack saves', (await savedNow()).worker.snack > 89);
  await setHunger(0, 0, 0);
  const vs = await speedOnLane();
  check('snacking T1 walks x1.5 (3.9 m/s)', Math.abs(vs - SPEEDS[0] * 1.5) < 0.12, vs.toFixed(2));
  await fast(8);
  await untilGame((w) => w.snack === 0, null, 95);
  check('the snack ends after 90 s; the bar row hides at the shed', (await worker()).snack === 0 && (await until(() => document.getElementById('penBreed').classList.contains('is-hidden') || window.__game.ranch().open !== 13, null, 3000)));
}

async function testSave() {
  await startAt(FAR, { worker: { tier: 3, snack: 40 } });
  // The snack counts down in play time from the load (game time restarts at 0 on a load): read both at once.
  const [w, t] = await ev(() => [window.__game.worker(), window.__game.state().t]);
  check('v16 round trip: tier and snack (40 less the play time since the load); the goblin at its shed', w.tier === 3 && Math.abs(w.snack + t - 40) < 0.05 && w.inScene && Math.hypot(w.x - SHED.x, w.z - SHED.z) < 0.5, JSON.stringify({ tier: w.tier, snack: w.snack, t, x: w.x, z: w.z, inScene: w.inScene }));
  await startAt(FAR, { worker: { tier: 9, snack: -5 } });
  const b = await worker();
  check('bad values: tier clamped to 4, snack to 0', b.tier === 4 && b.snack === 0);
  await startAt(FAR, { worker: { tier: 0, snack: 50 } });
  check('no goblin: no snack, not in the scene', (await worker()).snack === 0 && !(await worker()).inScene);
  await startAt(FAR, { ranch: { res: [0, 5, 0] } }, SAVE_V - 1);
  const m = await worker();
  check('v15 save migrates: no goblin, the ranch kept', m.tier === 0 && (await ranch()).res[1] === 5);
  await ev(() => { localStorage.removeItem('prismatic-rancher.save'); window.__game.newRun(); window.__game.fast(1); });
  await waitGame(0.2);
  const n = await worker();
  check('new run: no goblin', n.tier === 0 && !n.inScene && n.chores === 0);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testPanel, testHire, testFeed, testNoGrass, testPumpkin, testTrim, testTreat, testNever, testSpeed, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await startAt(FAR, {});
  await ev(() => window.__game.breakWorker());
  check('the monitor fires on a planted bad tier', await until(() => window.__game.violations().some((x) => x.includes('worker tier')), null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT worker ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
