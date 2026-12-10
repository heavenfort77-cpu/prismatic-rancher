// Away check (Batch 4f): time the game was closed or hidden runs the barn on, gains only,
// capped. Loads with a save timestamp in the past: tap drips (tank cap), foals (free slots,
// Love-Heart Melon charge), grown horns (one each), ripe plots; frozen: hunger, escapes,
// bounties, the goblin; the 8 h cap, a clock set backward, a save without a timestamp, a short
// absence (no card), nothing to gain (no card); a hidden page that comes back (clock moved in the
// page) and is never counted twice. Every step runs under the invariant monitor.
// Usage: node tools/check-away.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 112 to 118) and the play rules
// they reuse (items 36, 46, 48, 60, 71, 77), not from CONFIG: cap 8 h = 28800 s, 1 s steps,
// card after 60 s for 5 s; a red drip 1 per 120 s, tank 10; a foal per 300 s (150 s with a
// melon); a horn per 180 s, one held; grass ripens in 240 s.
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const N = 28;
const FAR = { x: 0, z: -30 };
const CAP = 28800;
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
// Loads a save whose timestamp lies awaySecs in the past (null: no timestamp).
async function loadAway(awaySecs, extra) {
  await collectViolations();
  await ev(([secs, extra, v, x, z]) => {
    const s = Object.assign({ v, x, z }, extra || {});
    if (secs !== null) s.savedAt = Date.now() - secs * 1000;
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(s));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [awaySecs, extra, SAVE_V, FAR.x, FAR.z]);
}
const away = () => ev(() => window.__game.away());
const kept = () => ev(() => window.__game.sustain());
const feed = () => ev(() => window.__game.feed());
const ranch = () => ev(() => window.__game.ranch());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const hidden = (id) => has(id, 'is-hidden');
const savedNow = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
const now = async () => (await ev(() => window.__game.state())).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 60000);
}
const slots = (list) => { const s = new Array(12).fill(-1); list.forEach((c, i) => { s[i] = c; }); return s; };
const modes = (list) => { const m = new Array(6).fill(0); list.forEach((c, i) => { m[i] = c; }); return m; };
// Empty plots, every patch ripe: crops gain nothing unless a test sows one.
const noCrops = (plot, plotT) => ({ store: new Array(N).fill(0).map((v, i) => (i === 0 ? 6 : 0)), found: new Array(N).fill(0).map((v, i) => (i === 0 ? 1 : 0)), plot: plot || [-1, -1, -1, -1], plotT: plotT || [0, 0, 0, 0] });

async function testTap() {
  const t0 = Date.now();
  await loadAway(600, { ranch: { slots: slots([0]), modes: modes([1]) }, crops: noCrops() });
  const a = await away();
  const k = await kept();
  check('10 min away: a fed red tap pen drips 10 (1 per 60 s)', Math.abs(a.secs - 600) < 3 && k.store[0] === 10 && a.fuel === 10, JSON.stringify({ secs: a.secs, store: k.store[0], fuel: a.fuel }));
  check('the welcome-back card shows the Company line and the fuel', a.notice && !(await hidden('notice')) && (await text('notice')).startsWith('The ranch kept busy while you were out!') && (await text('notice')).includes('10 fuel dripped'), await text('notice'));
  const s = await savedNow();
  check('saved at once: tank 10 and a fresh timestamp (never counted twice)', s.sustain.store[0] === 10 && s.savedAt >= t0, JSON.stringify({ store: s.sustain.store[0], savedAt: s.savedAt - t0 }));
  await waitGame(5.3);
  check('the card closes after 5 s of play', await hidden('notice'));
  await loadAway(CAP + 3600, { ranch: { slots: slots([0, 8]), modes: modes([1]) }, crops: noCrops() });
  const c = await away();
  check('20 h away is capped at 8 h; the tank stops at 20', Math.abs(c.secs - CAP) < 1 && (await kept()).store[0] === 20, JSON.stringify({ secs: c.secs, store: (await kept()).store[0] }));
}

async function testBreed() {
  await loadAway(610, { ranch: { slots: slots([0, 4]) }, crops: noCrops() });
  const a = await away();
  const r = await ranch();
  check('10 min away: a fed breed pen makes 2 foals (300 s each) into free slots', a.foals === 2 && r.slots.slice(2, 4).every((c) => c >= 0), JSON.stringify({ foals: a.foals, slots: r.slots.slice(0, 6) }));
  await loadAway(170, { ranch: { slots: slots([0, 4]) }, treats: { melon: [3, 0, 0, 0, 0, 0] }, crops: noCrops() });
  const m = await away();
  const tr = await ev(() => window.__game.treats());
  check('a Love-Heart Melon charge works away: a foal in 150 s, one charge used', m.foals === 1 && tr.melon[0] === 2, JSON.stringify({ foals: m.foals, melon: tr.melon[0] }));
  await loadAway(3600, { ranch: { pens: 6, slots: [0, 4, 1, 5, 2, 3, 6, 0, 1, 2, 3, 4] }, crops: noCrops() });
  const f = await away();
  const b = await ev(() => window.__game.breed());
  check('no free slot: one foal is held per breed pen, no more', f.foals === 6 && b.held === 6, JSON.stringify({ foals: f.foals, held: b.held }));
}

async function testHorn() {
  await loadAway(500, { ranch: { slots: slots([0, 4]), modes: modes([2]) }, crops: noCrops() });
  const a = await away();
  const k = await kept();
  check('500 s away: each trim unicorn grows one horn and holds it', a.horns === 2 && k.horn[0] === 1 && k.horn[1] === 1, JSON.stringify({ horns: a.horns, horn: k.horn.slice(0, 2) }));
  check('the card lists horns, no fuel', (await text('notice')).includes('2 horns grown') && !(await text('notice')).includes('fuel'), await text('notice'));
}

async function testCrops() {
  await loadAway(300, { crops: Object.assign(noCrops([0, 0, -1, -1], [0, 100, 0, 0]), { patch: new Array(50).fill(0).map((v, i) => (i === 0 ? 200 : 0)) }) });
  const a = await away();
  const c = await ev(() => window.__game.crops());
  check('300 s away: both grass plots ripen (240 s) and wait', a.ripe === 2 && c.plotT[0] === 240 && c.plotT[1] === 240, JSON.stringify({ ripe: a.ripe, plotT: c.plotT }));
  check('a regrowing wild patch is ripe again', c.patches[0].t === 0);
  check('the card says 2 crops ripe', (await text('notice')).includes('2 crops ripe'));
}

async function testFrozen() {
  const food = new Array(9).fill(240);
  const hungry = new Array(9).fill(0);
  food[0] = 0;
  hungry[0] = 30;
  food[1] = 100;
  await loadAway(3600, { ranch: { slots: slots([0, -1, 4, 5]), modes: modes([1, 1]) }, feed: { food, hungry }, worker: { tier: 2, snack: 50 }, crops: noCrops() });
  const f = await feed();
  const k = await kept();
  const w = await ev(() => window.__game.worker());
  const b = await ev(() => window.__game.bounty());
  check('a hungry pen stays as it was: same hunger, no escape, nothing made', f.phase[0] === PH.hungry && Math.abs(f.hungry[0] - 30) < 1 && f.escapes === 0 && k.store[0] === 0 && (await ranch()).slots[0] === 0, JSON.stringify({ phase: f.phase[0], hungry: f.hungry[0], store: k.store[0] }));
  check('a fed pen keeps its food and works the whole hour (tank 20)', Math.abs(f.food[1] - 100) < 1 && k.store[1] === 20, JSON.stringify({ food: f.food[1], store: k.store[1] }));
  check('the goblin is frozen: no chores, snack time kept', w.chores === 0 && Math.abs(w.snack - 50) < 1);
  check('bounties are frozen: a row opened on the load still has its 480 s (an hour would close it)', b.left[0] > 470 && b.color[0] >= 0, String(b.left[0]));
}

async function testEdges() {
  await loadAway(-3600, { ranch: { slots: slots([0]), modes: modes([1]) }, crops: noCrops() });
  const a = await away();
  check('a clock set backward: no away time, nothing made, no card', a.secs === 0 && (await kept()).store[0] === 0 && !a.notice);
  await loadAway(null, { ranch: { slots: slots([0]), modes: modes([1]) }, crops: noCrops() });
  check('a save without a timestamp: no away time', (await away()).secs === 0 && (await kept()).store[0] === 0);
  await loadAway(30, { ranch: { slots: slots([0]), modes: modes([1]) }, sustain: { clock: [40] }, crops: noCrops() });
  const s = await away();
  check('30 s away: the drip still comes, but no card (under 60 s)', s.fuel === 1 && (await kept()).store[0] === 1 && !s.notice && (await hidden('notice')), JSON.stringify(s));
  const t0 = Date.now();
  await loadAway(3600, { crops: noCrops() });
  const n = await away();
  check('an hour away with nothing to gain: no card', Math.abs(n.secs - 3600) < 3 && !n.notice && (await hidden('notice')));
  check('  still saved at once with a fresh timestamp (the hour is not counted again)', (await savedNow()).savedAt >= t0);
}

// A hidden page that comes back: the page clock is moved 15 min while it is hidden.
async function testHidden() {
  await loadAway(null, { ranch: { slots: slots([0]), modes: modes([1]) }, crops: noCrops() });
  await waitGame(0.3);
  await ev(() => {
    window.__realNow = window.__realNow || Date.now.bind(Date);
    window.__shift = 0;
    Date.now = () => window.__realNow() + window.__shift;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    window.__shift = 900000;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const a = await away();
  check('hidden 15 min then back: 900 s away, 15 drips', Math.abs(a.secs - 900) < 3 && (await kept()).store[0] === 15 && a.fuel === 15, JSON.stringify({ secs: a.secs, store: (await kept()).store[0] }));
  const s = await savedNow();
  check('saved at once after coming back (timestamp on the moved clock)', s.sustain.store[0] === 15 && s.savedAt >= (await ev(() => Date.now())) - 5000);
  await ev(() => { window.__game.continueRun(); window.__game.fast(1); });
  const r = await away();
  check('loading that save at once adds no more (never counted twice)', r.secs < 3 && (await kept()).store[0] === 15, JSON.stringify({ secs: r.secs, store: (await kept()).store[0] }));
  await ev(() => { Date.now = window.__realNow; });
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testTap, testBreed, testHorn, testCrops, testFrozen, testEdges, testHidden]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT away ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
