// Troll check (Batch 4g.2): the den panel (Locked before the bog, hire for Sparkle-Steaks, the
// posts and plots switches, notice); a ripe plot harvested and resown; a fetch from a post
// (speed, minimap dot while out, genes kept, pens then intake); job order (rattling, hungry,
// plots, any post); no fetch without room, only what fits; a load that no longer fits waits in
// the cart and does nothing else; an escape on the way gives an empty trip; frozen while away;
// save v18 round trip, bad values, v17 migration, new run. Invariant monitor throughout.
// Usage: node tools/check-troll.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 127 to 138), not from CONFIG:
// den at x 22.5, z 6 (troll home 22.5, 7.4); hire 300 Sparkle-Steaks; 3.0 m/s; cart 2; posts
// at (0, -100), (210, 60), (-170, -180); 4 pens of 2 and an intake of 2; grass ripe at 240 s,
// 2 portions; hungry after 240 s fed, rattling 60 s later, escape 20 s after that.
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const N = 28;
const DEN = { x: 22.5, z: 7.6 };
const HOME = { x: 22.5, z: 7.4 };
const FAR = { x: 0, z: -30 };
const MK_TROLL = 9;
// Hunger units: pens 0 to 5, then posts.
const POSTU = 6;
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
const troll = () => ev(() => window.__game.troll());
const ranch = () => ev(() => window.__game.ranch());
const posts = () => ev(() => window.__game.posts());
const crops = () => ev(() => window.__game.crops());
const key = async (k) => { await page.keyboard.press('Digit' + k); await waitGame(0.15); };
const fast = (n) => ev((n) => window.__game.fast(n), n);
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const hidden = (id) => has(id, 'is-hidden');
const savedNow = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
const now = async () => (await ev(() => window.__game.state())).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 120000);
}
async function untilGame(cond, secs) {
  const t0 = await now();
  const c = cond.toString();
  await until(([c, end]) => window.__game.state().t > end || new Function('return (' + c + ')()')(), [c, t0 + secs], 180000);
  return ev((c) => new Function('return (' + c + ')()')(), c);
}
const store = (pairs) => { const s = new Array(N).fill(0); s[0] = 6; for (const [i, v] of pairs) s[i] = v; return s; };
const found = () => { const f = new Array(N).fill(0); f[0] = 1; return f; };
const noPlots = { store: store([]), found: found(), plot: [-1, -1, -1, -1] };
const held = (list) => { const h = new Array(6).fill(-1); list.forEach((c, i) => { h[i] = c; }); return h; };
const fill = (n, v) => new Array(n).fill(v);
// Food and hunger per unit (fed by default); post p's unit is POSTU + p.
const hunger = (map) => { const food = fill(9, 240); const hungry = fill(9, 0); for (const [u, h] of map) { food[u] = 0; hungry[u] = h; } return { food, hungry }; };
// A bog-open ranch with steaks, a hired troll (switches as given) and no plots sown, plus more.
const kit = (on, more) => Object.assign({ shop: { waders: 1 }, ranch: { res: [0, 0, 0] }, crops: noPlots, troll: { hired: 1, on } }, more || {});
async function start(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, extra, version || SAVE_V]);
  await waitGame(0.2);
}
async function loadAway(awaySecs, extra) {
  await collectViolations();
  await ev(([secs, extra, v, x, z]) => {
    const s = Object.assign({ v, x, z, savedAt: Date.now() - secs * 1000 }, extra || {});
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(s));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [awaySecs, extra, SAVE_V, FAR.x, FAR.z]);
}
// Walking speed on the straight leg out to post 0: game-time distance over game time.
const speedOut = () => ev(() => new Promise((done) => {
  let a = null;
  (function poll() {
    const w = window.__game.troll();
    const t = window.__game.state().t;
    if (w.state === 1 && w.z < -10 && w.z > -90) {
      if (!a) a = { x: w.x, z: w.z, t };
      else if (t - a.t > 2) { done(Math.hypot(w.x - a.x, w.z - a.z) / (t - a.t)); return; }
    }
    requestAnimationFrame(poll);
  })();
}));
const trollDots = async () => (await ev(() => window.__game.minimap())).marks.filter((m) => m.kind === MK_TROLL).length;

async function testPanel() {
  await start(DEN, { ranch: { res: [0, 500, 0] } });
  check('den panel: head Troll den, no mode switch, no bar, three rows', (await text('penHead')) === 'Troll den' && (await hidden('penModes')) && (await hidden('penBreed')) && !(await hidden('penRow2')) && (await hidden('penRow3')));
  check('before the bog (no waders): every row Locked, greyed, no price', (await text('btnHarv0')) === 'Locked' && (await text('btnHarv1')) === 'Locked' && (await text('btnHarv2')) === 'Locked' && (await has('btnHarv0', 'is-off')) && (await has('penSwatch0', 'is-empty')));
  await key(1);
  check('key 1 while locked hires nothing', (await troll()).hired === 0 && (await ranch()).res[1] === 500 && !(await troll()).inScene);
}

async function testHire() {
  await start(DEN, { shop: { waders: 1 }, ranch: { res: [0, 299, 0] } });
  check('bog open: Hire with a 300 Sparkle-Steaks swatch, greyed at 299; switches greyed', (await text('btnHarv0')) === 'Hire' && (await text('penSwatch0')) === '300' && (await has('btnHarv0', 'is-off')) && (await text('btnHarv1')) === 'Posts on' && (await has('btnHarv1', 'is-off')) && (await text('btnHarv2')) === 'Plots on');
  await key(1);
  check('key 1 at 299 steaks: not hired', (await troll()).hired === 0 && (await ranch()).res[1] === 299);
  await start(DEN, { shop: { waders: 1 }, ranch: { res: [0, 400, 0] } });
  await key(1);
  const t = await troll();
  check('key 1 hires: 300 spent, troll in the scene at its den, notice', t.hired === 1 && (await ranch()).res[1] === 100 && t.inScene && t.x === HOME.x && t.z === HOME.z && (await text('notice')).startsWith('Strong back, no questions asked!'));
  check('row 1 reads Tier up at 300, greyed at 100; switches lit', (await text('btnHarv0')) === 'Tier up' && (await text('penSwatch0')) === '300' && (await has('btnHarv0', 'is-off')) && !(await has('btnHarv1', 'is-off')) && !(await has('btnHarv2', 'is-off')));
  await key(2);
  await key(3);
  check('keys 2 and 3 switch posts and plots off', (await troll()).on.join() === '0,0' && (await text('btnHarv1')) === 'Posts off' && (await text('btnHarv2')) === 'Plots off');
  const s = await savedNow();
  check('hire and switches saved', s.v === SAVE_V && s.troll.hired === 1 && s.troll.on.join() === '0,0' && s.ranch.res[1] === 100);
  await key(1);
  check('key 1 again: no second hire', (await ranch()).res[1] === 100);
  await untilGame(() => window.__game.troll().notice === false, 6);
  check('the notice closes after 4 s', (await troll()).notice === false && (await hidden('notice')));
}

// Four tiers (owner 2026-12-11, "each tier should be better").
async function testTiers() {
  await start(DEN, kit([0, 0], { ranch: { res: [0, 1400, 0] } }));
  check('a troll from before the tiers is tier 1', (await troll()).tier === 1 && (await text('penHead')) === 'Troll T1');
  const left = [];
  for (let k = 0; k < 4; k++) {
    await key(1);
    left.push((await ranch()).res[1] + ':' + (await troll()).tier);
  }
  check('key 1 tiers it up for 300, 450 and 600, then no more', left.join() === '1100:2,650:3,50:4,50:4', left.join());
  check('the panel: Troll T4, Max, no price, greyed; a Company card', (await text('penHead')) === 'Troll T4' && (await text('btnHarv0')) === 'Max' && (await has('penSwatch0', 'is-empty')) && (await has('btnHarv0', 'is-off')) && (await text('notice')).startsWith('Bigger troll'));
  check('the tier saved', (await savedNow()).troll.tier === 4);
  const cfg = await ev(() => window.__game.tiers().troll);
  const up = (a) => a.every((v, i) => i === 0 || v > a[i - 1]);
  check('every tier walks faster, works faster and carries more', up(cfg.speed) && up(cfg.work.map((v) => -v)) && up(cfg.cart) && cfg.speed.length === 4, JSON.stringify(cfg));
  // Two posts, two unicorns in each: tier 4 fetches all four in one trip, tier 1 two.
  for (const [tier, want] of [[1, 2], [4, 4]]) {
    await start(FAR, kit([1, 0], { troll: { hired: 1, tier, on: [1, 0] }, posts: { held: held([3, 5, 1, 2]) } }));
    await fast(4);
    await untilGame(() => window.__game.troll().unloaded >= 1, 200);
    const t = await troll();
    check('tier ' + tier + ' brings ' + want + ' home from two posts in one trip', t.unloaded === want && t.fetched === want, JSON.stringify([t.unloaded, t.fetched]));
  }
  await start(FAR, kit([1, 0], { troll: { hired: 1, tier: 4, on: [1, 0] }, posts: { held: held([3, 5]) } }));
  await waitGame(0.5);
  await fast(2);
  const v = await speedOut();
  check('tier 4 walks 5.0 m/s (game time)', v > 4.9 && v < 5.1, v.toFixed(3));
  await start(FAR, { troll: { hired: 1, tier: 9, on: [1, 1] } });
  check('a bad tier in a save is clamped', (await troll()).tier === 4);
  await start(FAR, { troll: { hired: 0, tier: 3, on: [1, 1] } });
  check('a tier without a troll is none', (await troll()).tier === 0 && !(await troll()).inScene);
}

async function testPlots() {
  const ripePlot = { store: store([]), found: found(), plot: [0, -1, -1, -1], plotT: [240, 0, 0, 0] };
  await start(FAR, kit([0, 1], { crops: ripePlot }));
  await waitGame(0.5);
  check('a ripe plot: the troll sets out to it', (await troll()).job === 3 && (await troll()).target === 0);
  await fast(4);
  const done = await untilGame(() => window.__game.troll().reaps >= 1, 30);
  const c = await crops();
  check('harvested: 2 grass banked, the plot resown with grass', done && c.store[0] === 8 && c.plot[0] === 0 && c.plotT[0] < 20, JSON.stringify({ grass: c.store[0], plot: c.plot[0], t: c.plotT[0] }));
  await untilGame(() => window.__game.troll().state === 0 && window.__game.troll().job === 0, 30);
  const t = await troll();
  check('then home to the den, idle', t.x === HOME.x && t.z === HOME.z);
  check('harvest saved', (await savedNow()).crops.store[0] === 8);
  await start(FAR, kit([1, 0], { crops: ripePlot }));
  await fast(4);
  await waitGame(20);
  check('plots off: the ripe plot is left', (await troll()).reaps === 0 && (await crops()).store[0] === 6);
}

async function testFetch() {
  await start(FAR, kit([1, 0], { posts: { held: held([3, 5]), big: [0, 1, 0, 0, 0, 0], genes: [5, 0, 0, 0, 0, 0] } }));
  await waitGame(0.5);
  check('a post holding unicorns: the troll sets out to post 0', (await troll()).job === 1 && (await troll()).target === 0);
  await fast(2);
  const v = await speedOut();
  check('walks 3.0 m/s (game time)', v > 2.95 && v < 3.05, v.toFixed(3));
  await waitGame(1);
  check('the minimap shows the troll out of the yard', (await trollDots()) === 1);
  await fast(4);
  const loaded = await untilGame(() => window.__game.troll().fetched >= 2, 60);
  const t = await troll();
  check('at the post: both loaded, the post empty, colours, big and genes kept', loaded && t.cart.join() === '3,5' && t.big.join() === '0,1' && t.genes.join() === '5,0' && (await posts()).held.slice(0, 2).join() === '-1,-1');
  check('the fetch saved (post emptied)', (await savedNow()).troll.cart.join() === '3,5' && (await savedNow()).posts.held[0] === -1);
  await untilGame(() => window.__game.troll().unloaded >= 2, 80);
  const r = await ranch();
  check('home: unloaded into pen 1 (colours, big, gene)', r.slots[0] === 3 && r.slots[1] === 5 && r.big[1] === 1 && r.genes[0] === 5 && (await troll()).cart.length === 0, JSON.stringify(r.slots.slice(0, 4)));
  await untilGame(() => window.__game.troll().state === 0, 5);
  await fast(1);
  await waitGame(0.5);
  check('no troll dot once home', (await trollDots()) === 0);
  check('unload saved', (await savedNow()).ranch.slots[0] === 3 && (await savedNow()).troll.cart.length === 0);
}

async function testOrder() {
  const twoPosts = (h) => kit([1, 1], { posts: { held: held([2, -1, 4, -1, 6]), big: fill(6, 0), genes: fill(6, 0) }, feed: hunger(h), crops: { store: store([]), found: found(), plot: [0, -1, -1, -1], plotT: [240, 0, 0, 0] } });
  await start(FAR, twoPosts([[POSTU + 0, 0], [POSTU + 2, 65]]));
  await waitGame(0.5);
  check('a rattling post first (post 2 over hungry post 0 and the ripe plot)', (await troll()).job === 1 && (await troll()).target === 2);
  await start(FAR, twoPosts([[POSTU + 1, 0]]));
  await waitGame(0.5);
  check('a hungry post before the ripe plot', (await troll()).job === 1 && (await troll()).target === 1);
  await start(FAR, twoPosts([]));
  await waitGame(0.5);
  check('the ripe plot before a fed post', (await troll()).job === 3 && (await troll()).target === 0);
}

async function testRoom() {
  const full = { slots: fill(8, 1).concat(fill(4, -1)), intake: [1, 1], res: [0, 0, 0] };
  await start(FAR, kit([1, 0], { ranch: full, posts: { held: held([3, 5]), big: fill(6, 0), genes: fill(6, 0) } }));
  await fast(4);
  await waitGame(10);
  const t = await troll();
  check('pens and intake full: no fetch, the troll stays home', t.walks === 0 && t.job === 0 && (await posts()).held[0] === 3);
  const one = { slots: fill(7, 1).concat(fill(5, -1)), intake: [1, 1], res: [0, 0, 0] };
  await start(FAR, kit([1, 0], { ranch: one, posts: { held: held([3, 5]), big: fill(6, 0), genes: fill(6, 0) } }));
  await fast(4);
  await untilGame(() => window.__game.troll().unloaded >= 1, 110);
  await waitGame(3);
  const p = await posts();
  const r = await ranch();
  check('room for one: only one fetched, one left at the post, placed in the free pen slot', (await troll()).fetched === 1 && p.held[1] === 5 && r.slots[7] === 3, JSON.stringify({ held: p.held.slice(0, 2), s7: r.slots[7] }));
  const pen = { slots: fill(7, 1).concat(fill(5, -1)), intake: [-1, -1], res: [0, 0, 0] };
  await start(FAR, kit([1, 0], { ranch: pen, posts: { held: held([3, 5]), big: fill(6, 0), genes: fill(6, 0) } }));
  await fast(4);
  await untilGame(() => window.__game.troll().unloaded >= 2, 110);
  const r2 = await ranch();
  check('one pen slot and the intake free: the pen first, then the intake', r2.slots[7] === 3 && r2.slots[12] === 5, JSON.stringify({ s7: r2.slots[7], intake: r2.slots.slice(12) }));
}

async function testWait() {
  const full = { slots: fill(8, 1).concat(fill(4, -1)), intake: [1, 1], res: [0, 0, 0] };
  const ripePlot = { store: store([]), found: found(), plot: [0, -1, -1, -1], plotT: [240, 0, 0, 0] };
  await start(FAR, kit([1, 1], { ranch: full, crops: ripePlot, troll: { hired: 1, on: [1, 1], cart: [4, 6], big: [1, 0], genes: [0, 0] }, feed: hunger([[0, 70]]) }));
  await waitGame(3);
  const t = await troll();
  check('a load that does not fit waits in the cart at the den; the ripe plot is not its job', t.cart.join() === '4,6' && t.reaps === 0 && t.x === HOME.x && t.z === HOME.z && t.job === 0);
  await fast(4);
  const placed = await untilGame(() => window.__game.troll().unloaded >= 1, 30);
  const r = await ranch();
  check('a pen slot frees (an escape): one placed there, the other still waits', placed && (r.slots[0] === 4 || r.slots[1] === 4) && (await troll()).cart.join() === '6', JSON.stringify({ s: r.slots.slice(0, 2), cart: (await troll()).cart }));
}

async function testEmpty() {
  await start(FAR, kit([1, 0], { posts: { held: held([-1, -1, -1, -1, 7]), big: fill(6, 0), genes: fill(6, 0) }, feed: hunger([[POSTU + 2, 70]]) }));
  await waitGame(0.5);
  check('a rattling far post: the troll sets out', (await troll()).job === 1 && (await troll()).target === 2);
  await fast(8);
  const back = await untilGame(() => window.__game.troll().empty >= 1, 120);
  await untilGame(() => window.__game.troll().job === 0 && window.__game.troll().state === 0, 120);
  const t = await troll();
  check('it escaped first: an empty trip, nothing fetched, home again', back && t.fetched === 0 && t.cart.length === 0 && t.x === HOME.x && t.z === HOME.z && (await ev(() => window.__game.feed())).escapes === 1);
}

async function testAway() {
  await loadAway(3600, kit([1, 1], { posts: { held: held([3]), big: fill(6, 0), genes: fill(6, 0) }, crops: { store: store([]), found: found(), plot: [0, -1, -1, -1], plotT: [0, 0, 0, 0] } }));
  await waitGame(0.1);
  const t = await troll();
  check('frozen away: after an hour nothing fetched, the post still holds its unicorn, the troll at its den', t.fetched === 0 && t.reaps === 0 && (await posts()).held[0] === 3 && Math.hypot(t.x - HOME.x, t.z - HOME.z) < 1);
}

async function testSave() {
  await start(FAR, { troll: { hired: 1, on: [1, 0], cart: [4], big: [1], genes: [5] } });
  let t = await troll();
  check('v18 round trip: hired, switches, the cart load', t.hired === 1 && t.on.join() === '1,0' && t.inScene && (t.cart.join() === '4' || t.unloaded === 1));
  await untilGame(() => window.__game.troll().unloaded >= 1, 5);
  const r = await ranch();
  check('on load it unloads its cart at the den (pen 1, big, gene)', r.slots[0] === 4 && r.big[0] === 1 && r.genes[0] === 5);
  await start(FAR, { troll: { hired: 0, on: 'x', cart: [4, 99, 2], big: [0, 0, 0], genes: [0, 0, 0] } });
  t = await troll();
  check('bad values: not hired drops the cart, bad switches read on', t.hired === 0 && t.cart.length === 0 && t.on.join() === '1,1' && !t.inScene);
  await start(FAR, { troll: { hired: 1, cart: [99, 2, 3], big: [0, 0, 0], genes: [0, 0, 0] } });
  t = await troll();
  check('bad colours dropped, cart capped at 2', t.cart.length <= 2 && !t.cart.includes(99) && t.fetched === 0);
  await start(FAR, { ranch: { res: [0, 7, 0] } }, SAVE_V - 1);
  check('v17 save migrates: no troll, the ranch kept', (await troll()).hired === 0 && (await ranch()).res[1] === 7);
  await ev(() => { localStorage.removeItem('prismatic-rancher.save'); window.__game.newRun(); window.__game.fast(1); });
  await waitGame(0.2);
  check('new run: no troll', (await troll()).hired === 0 && !(await troll()).inScene);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testPanel, testHire, testTiers, testPlots, testFetch, testOrder, testRoom, testWait, testEmpty, testAway, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await start(FAR, {});
  await ev(() => window.__game.breakTroll());
  check('the monitor fires on a planted overfull cart', await until(() => window.__game.violations().some((x) => x.includes('troll cart')), null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT troll ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
