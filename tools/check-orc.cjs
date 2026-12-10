// Orc check (Batch 4g.3): the hut panel (Locked before the bog, hire for Horn-Shrapnel, the posts,
// patches and strays switches, notice); an escapee chased, grabbed and put back in a pen (genes
// kept); natural wild unicorns left alone; a chase given up when the escapee is gone; no chase
// without room; a hungry post fed from the bin (rattling first, nothing with an empty bin); the
// nearest ripe patch of a found crop picked (speed, minimap dot), unfound crops left; a unicorn
// that no longer fits waits in its hands and blocks other jobs; frozen while away; save v19
// round trip, bad values, v18 migration, new run. Invariant monitor throughout.
// Usage: node tools/check-orc.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 139 to 151), not from CONFIG:
// hut at x 27.5, z 6 (orc home 27.5, 7.4); hire 200 Horn-Shrapnel; 7.0 m/s; holds 1; posts at
// (0, -100), (210, 60), (-170, -180); 4 pens of 2 and an intake of 2; a patch banks 2 (grass 3)
// and regrows in 240 s; escape 80 s after hunger starts (60 hungry + 20 rattling).
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const N = 28;
const NPATCH = 50;
const HUT = { x: 27.5, z: 7.6 };
const HOME = { x: 27.5, z: 7.4 };
const YARD = { x: 31, z: 11 };
const FAR = { x: 0, z: -30 };
const CHERRY = 1;
const MK_ORC = 10;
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
const orc = () => ev(() => window.__game.orc());
const ranch = () => ev(() => window.__game.ranch());
const crops = () => ev(() => window.__game.crops());
const feed = () => ev(() => window.__game.feed());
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
const fill = (n, v) => new Array(n).fill(v);
const store = (pairs) => { const s = fill(N, 0); s[0] = 6; for (const [i, v] of pairs) s[i] = v; return s; };
const found = (ids) => { const f = fill(N, 0); f[0] = 1; for (const i of ids) f[i] = 1; return f; };
// Every wild patch growing (none ripe for 239 s) unless listed ripe.
const patches = (ripe) => { const p = fill(NPATCH, 239); for (const i of ripe || []) p[i] = 0; return p; };
const cropsWith = (more) => Object.assign({ store: store([]), found: found([]), plot: [-1, -1, -1, -1], patch: patches() }, more || {});
const held = (list) => { const h = fill(6, -1); list.forEach((c, i) => { h[i] = c; }); return h; };
const hunger = (map) => { const food = fill(9, 240); const hungry = fill(9, 0); for (const [u, h] of map) { food[u] = 0; hungry[u] = h; } return { food, hungry }; };
const slots = (list) => { const s = fill(12, -1); list.forEach((c, i) => { s[i] = c; }); return s; };
// A bog-open ranch with a hired orc (switches as given), no ripe patches, plus more.
const kit = (on, more) => Object.assign({ shop: { waders: 1 }, ranch: { res: [0, 0, 0] }, crops: cropsWith(), orc: { hired: 1, on } }, more || {});
async function start(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    window.__game.botOff();
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, extra, version || SAVE_V]);
  await waitGame(0.2);
}
async function loadAway(awaySecs, extra, keep) {
  await collectViolations();
  await ev(([secs, extra, v, x, z, keep]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z, savedAt: Date.now() - secs * 1000 }, extra || {})));
    window.__game.continueRun();
    // keep: the orc as the load left it, read before any play step.
    if (keep) window.__orcAfterLoad = window.__game.orc();
    window.__game.fast(1);
  }, [awaySecs, extra, SAVE_V, FAR.x, FAR.z, !!keep]);
}
const orcDots = async () => (await ev(() => window.__game.minimap())).marks.filter((m) => m.kind === MK_ORC).length;
// Speed on a straight leg out of the yard (job PICK, walking): game-time distance over game time.
const speedOut = () => ev(() => new Promise((done) => {
  let a = null;
  (function poll() {
    const w = window.__game.orc();
    const t = window.__game.state().t;
    if (w.job === 4 && w.state === 1 && Math.hypot(w.x, w.z) > 45) {
      if (!a) a = { x: w.x, z: w.z, t };
      else if (t - a.t > 1) { done(Math.hypot(w.x - a.x, w.z - a.z) / (t - a.t)); return; }
    } else if (a) a = null;
    requestAnimationFrame(poll);
  })();
}));

async function testPanel() {
  await start(HUT, { ranch: { res: [0, 0, 500] } });
  check('hut panel: head Orc hut, no mode switch, no bar, four rows', (await text('penHead')) === 'Orc hut' && (await hidden('penModes')) && (await hidden('penBreed')) && !(await hidden('penRow2')) && !(await hidden('penRow3')));
  check('before the bog (no waders): every row Locked, greyed, no price', (await text('btnHarv0')) === 'Locked' && (await text('btnHarv1')) === 'Locked' && (await text('btnHarv2')) === 'Locked' && (await text('btnHarv3')) === 'Locked' && (await has('btnHarv0', 'is-off')) && (await has('penSwatch0', 'is-empty')));
  await key(1);
  check('key 1 while locked hires nothing', (await orc()).hired === 0 && (await ranch()).res[2] === 500 && !(await orc()).inScene);
}

async function testHire() {
  await start(HUT, { shop: { waders: 1 }, ranch: { res: [0, 0, 199] } });
  check('bog open: Hire with a 200 Horn-Shrapnel swatch, greyed at 199; switches greyed', (await text('btnHarv0')) === 'Hire' && (await text('penSwatch0')) === '200' && (await has('btnHarv0', 'is-off')) && (await text('btnHarv1')) === 'Posts on' && (await text('btnHarv2')) === 'Patches on' && (await text('btnHarv3')) === 'Strays on' && (await has('btnHarv3', 'is-off')));
  await key(1);
  check('key 1 at 199 Shrapnel: not hired', (await orc()).hired === 0 && (await ranch()).res[2] === 199);
  await start(HUT, { shop: { waders: 1 }, ranch: { res: [0, 0, 300] }, crops: cropsWith() });
  await key(1);
  const o = await orc();
  check('key 1 hires: 200 spent, orc in the scene at its hut, notice', o.hired === 1 && (await ranch()).res[2] === 100 && o.inScene && o.x === HOME.x && o.z === HOME.z && (await text('notice')).startsWith('Fast feet, firm grip!'));
  check('row 1 reads Tier up at 150, greyed at 100; switches lit', (await text('btnHarv0')) === 'Tier up' && (await text('penSwatch0')) === '150' && (await has('btnHarv0', 'is-off')) && !(await has('btnHarv1', 'is-off')) && !(await has('btnHarv3', 'is-off')));
  await key(2);
  await key(3);
  await key(4);
  check('keys 2 to 4 switch posts, patches and strays off', (await orc()).on.join() === '0,0,0' && (await text('btnHarv1')) === 'Posts off' && (await text('btnHarv2')) === 'Patches off' && (await text('btnHarv3')) === 'Strays off');
  const s = await savedNow();
  check('hire and switches saved', s.v === SAVE_V && s.orc.hired === 1 && s.orc.on.join() === '0,0,0' && s.ranch.res[2] === 100);
  await key(1);
  check('key 1 again: no second hire', (await ranch()).res[2] === 100);
  await untilGame(() => window.__game.orc().notice === false, 6);
  check('the notice closes after 4 s', (await orc()).notice === false && (await hidden('notice')));
}

// Four tiers (owner 2026-12-11, "each tier should be better").
async function testTiers() {
  await start(HUT, kit([0, 0, 0], { ranch: { res: [0, 0, 650] } }));
  check('an orc from before the tiers is tier 1', (await orc()).tier === 1 && (await text('penHead')) === 'Orc T1');
  const left = [];
  for (let k = 0; k < 4; k++) {
    await key(1);
    left.push((await ranch()).res[2] + ':' + (await orc()).tier);
  }
  check('key 1 tiers it up for 150, 200 and 250, then no more', left.join() === '500:2,300:3,50:4,50:4', left.join());
  check('the panel: Orc T4, Max, no price; a Company card', (await text('penHead')) === 'Orc T4' && (await text('btnHarv0')) === 'Max' && (await has('penSwatch0', 'is-empty')) && (await text('notice')).startsWith('Longer reach'));
  check('the tier saved', (await savedNow()).orc.tier === 4);
  const cfg = await ev(() => window.__game.tiers().orc);
  const up = (a) => a.every((v, i) => i === 0 || v > a[i - 1]);
  check('every tier runs and works faster, reaches further, chases longer', up(cfg.speed) && up(cfg.work.map((v) => -v)) && up(cfg.grab) && up(cfg.chaseMax) && cfg.speed.length === 4, JSON.stringify(cfg));
  const info = await crops();
  let cherry = -1;
  let far = 0;
  info.patches.forEach((p, i) => { const d = Math.hypot(p.x, p.z); if (p.crop === CHERRY && d > far) { far = d; cherry = i; } });
  await start(FAR, kit([0, 1, 0], { orc: { hired: 1, tier: 4, on: [0, 1, 0] }, crops: cropsWith({ found: found([CHERRY]), patch: patches([cherry]) }) }));
  await waitGame(0.3);
  await fast(2);
  const v = await speedOut();
  check('tier 4 runs 8.5 m/s (game time)', v > 8.4 && v < 8.6, v.toFixed(3));
  await start(FAR, { orc: { hired: 1, tier: 9 }, crops: cropsWith() });
  check('a bad tier in a save is clamped', (await orc()).tier === 4);
}

async function testStray() {
  await start(YARD, kit([0, 0, 1], { ranch: { slots: slots([0]), genes: [5].concat(fill(13, 0)), res: [0, 0, 0] }, feed: hunger([[0, 79]]) }));
  await fast(2);
  const ran = await untilGame(() => window.__game.feed().escapes >= 1 && window.__game.orc().job === 1, 5);
  check('a pen escape: the orc chases the escapee', ran && (await ranch()).slots[0] === -1);
  const got = await untilGame(() => window.__game.orc().grabs >= 1, 30);
  const o = await orc();
  check('grabbed: in its hands, colour and gene kept', got && (o.held === 0 || o.unloaded === 1) && (o.held === -1 || o.gene === 5));
  const back = await untilGame(() => window.__game.orc().unloaded >= 1, 30);
  const r = await ranch();
  check('carried home and put back in a pen (gene kept), hands empty', back && r.slots[0] === 0 && r.genes[0] === 5 && (await orc()).held === -1, JSON.stringify(r.slots.slice(0, 2)));
  check('the recatch saved', (await savedNow()).ranch.slots[0] === 0);
  await start(YARD, kit([0, 0, 1]));
  await ev(() => window.__game.spawnAt(45, 20, 0, false, 5));
  await fast(2);
  await waitGame(6);
  check('a natural wild unicorn is not its job', (await orc()).walks === 0 && (await orc()).grabs === 0);
}

async function testGiveUp() {
  await start(YARD, kit([0, 0, 1], { ranch: { slots: slots([0]), res: [0, 0, 0] }, feed: hunger([[0, 76]]) }));
  await ev(() => window.__game.bot(1, 0, true));
  const chased = await untilGame(() => window.__game.orc().job === 1, 8);
  const gone = await untilGame(() => window.__game.orc().lost >= 1, 20);
  await ev(() => window.__game.botOff());
  check('the player runs off and the escapee despawns: the chase is given up', chased && gone && (await orc()).grabs === 0);
  await untilGame(() => window.__game.orc().job === 0 && window.__game.orc().state === 0, 20);
  const o = await orc();
  check('home again, hands empty', o.x === HOME.x && o.z === HOME.z && o.held === -1);
}

async function testNoRoom() {
  const full = { slots: fill(8, 1).concat(fill(4, -1)), intake: [1, 1], res: [0, 0, 0] };
  await start(YARD, kit([0, 0, 1], { ranch: full, posts: { held: held([3]), big: fill(6, 0), genes: fill(6, 0) }, feed: hunger([[POSTU, 79]]) }));
  await fast(2);
  await untilGame(() => window.__game.feed().escapes >= 1, 5);
  await waitGame(3);
  check('a post escape with pens and intake full: no chase', (await feed()).escapes === 1 && (await orc()).walks === 0 && (await orc()).job === 0);
}

async function testPost() {
  await start(FAR, kit([1, 0, 0], { posts: { held: held([3]), big: fill(6, 0), genes: fill(6, 0) }, feed: hunger([[POSTU, 10]]) }));
  await waitGame(0.3);
  check('a hungry post: the orc goes for grass at the bin first', (await orc()).job === 3 && (await orc()).target === 0);
  await fast(4);
  const fed = await untilGame(() => window.__game.orc().feeds >= 1, 60);
  const f = await feed();
  check('the post fed: one grass from the bin, full again', fed && (await crops()).store[0] === 5 && f.food[POSTU] > 200 && f.phase[POSTU] === 0, JSON.stringify({ grass: (await crops()).store[0], food: f.food[POSTU] }));
  check('the feed saved', (await savedNow()).crops.store[0] === 5);
  await start(FAR, kit([1, 0, 0], { posts: { held: held([3, -1, 4]), big: fill(6, 0), genes: fill(6, 0) }, feed: hunger([[POSTU, 10], [POSTU + 1, 65]]) }));
  await waitGame(0.3);
  check('a rattling post before a hungry one', (await orc()).job === 3 && (await orc()).target === 1);
  await start(FAR, kit([1, 1, 0], { posts: { held: held([3]), big: fill(6, 0), genes: fill(6, 0) }, feed: hunger([[POSTU, 10]]), crops: cropsWith({ patch: fill(NPATCH, 0) }) }));
  await waitGame(0.3);
  check('a hungry post before a ripe patch', (await orc()).job === 3);
  await start(FAR, kit([1, 0, 0], { posts: { held: held([3]), big: fill(6, 0), genes: fill(6, 0) }, feed: hunger([[POSTU, 10]]), crops: cropsWith({ store: store([[0, 0]]) }) }));
  await fast(4);
  await waitGame(5);
  check('an empty bin: no post feeding', (await orc()).walks === 0 && (await orc()).feeds === 0);
}

async function testPatch() {
  await start(FAR, kit([0, 0, 0], { crops: cropsWith({ found: found([CHERRY]) }) }));
  const info = await crops();
  let cherry = -1;
  let far = 0;
  info.patches.forEach((p, i) => { const d = Math.hypot(p.x, p.z); if (p.crop === CHERRY && d > far) { far = d; cherry = i; } });
  await start(FAR, kit([0, 1, 0], { crops: cropsWith({ found: found([CHERRY]), patch: patches([cherry]) }) }));
  await waitGame(0.3);
  check('a ripe patch of a found crop: the orc sets out to it', (await orc()).job === 4 && (await orc()).target === cherry, 'patch ' + cherry + ' at ' + far.toFixed(0) + ' m');
  await fast(2);
  const v = await speedOut();
  check('runs 7.0 m/s (game time)', v > 6.95 && v < 7.05, v.toFixed(3));
  check('the minimap shows the orc out of the yard', (await orcDots()) === 1);
  await fast(4);
  const picked = await untilGame(() => window.__game.orc().picks >= 1, 60);
  const c = await crops();
  check('picked: 2 cherries banked, the patch regrowing (240 s)', picked && c.store[CHERRY] === 2 && c.patches[cherry].t > 230);
  check('the pick saved', (await savedNow()).crops.store[CHERRY] === 2);
  await untilGame(() => window.__game.orc().job === 0 && window.__game.orc().state === 0, 60);
  const o = await orc();
  check('nothing else ripe: home again, no dot', o.x === HOME.x && o.z === HOME.z && (await orcDots()) === 0);
  await start(FAR, kit([0, 1, 0], { crops: cropsWith({ patch: patches([cherry]) }) }));
  await fast(4);
  await waitGame(5);
  check('a ripe patch of a crop not yet found is left', (await orc()).walks === 0 && (await crops()).store[CHERRY] === 0);
}

async function testWait() {
  const full = { slots: fill(8, 1).concat(fill(4, -1)), intake: [1, 1], res: [0, 0, 0] };
  await start(FAR, kit([0, 1, 0], { ranch: full, orc: { hired: 1, on: [0, 1, 0], held: 4, big: 1, gene: 0 }, crops: cropsWith({ patch: fill(NPATCH, 0) }), feed: hunger([[0, 70]]) }));
  await waitGame(3);
  const o = await orc();
  check('a unicorn that does not fit waits in its hands at the hut; ripe patches are not its job', o.held === 4 && o.picks === 0 && o.x === HOME.x && o.z === HOME.z && o.job === 0);
  await fast(4);
  const placed = await untilGame(() => window.__game.orc().unloaded >= 1, 30);
  const r = await ranch();
  check('a pen slot frees (an escape): it is put there', placed && (r.slots[0] === 4 || r.slots[1] === 4) && (await orc()).held === -1);
}

async function testAway() {
  // The away run happens inside the load; the orc is read in the same page call, before any play
  // step (a wall-clock wait let it walk off in play on a slow page: 5c.1 gate run).
  await loadAway(3600, kit([1, 1, 1], { crops: cropsWith({ patch: fill(NPATCH, 0) }) }), true);
  const o = await ev(() => window.__orcAfterLoad);
  check('frozen away: after an hour nothing picked, the orc at its hut', o.picks === 0 && o.feeds === 0 && Math.hypot(o.x - HOME.x, o.z - HOME.z) < 1e-6, JSON.stringify([o.picks, o.feeds, o.x, o.z]));
}

async function testSave() {
  await start(FAR, { orc: { hired: 1, on: [1, 0, 1], held: 4, big: 1, gene: 5 }, crops: cropsWith() });
  let o = await orc();
  check('v19 round trip: hired, switches, the unicorn in its hands', o.hired === 1 && o.on.join() === '1,0,1' && o.inScene && (o.held === 4 || o.unloaded === 1));
  await untilGame(() => window.__game.orc().unloaded >= 1, 5);
  const r = await ranch();
  check('on load it puts it in a pen at the hut (big, gene)', r.slots[0] === 4 && r.big[0] === 1 && r.genes[0] === 5);
  await start(FAR, { orc: { hired: 0, on: 'x', held: 4 } });
  o = await orc();
  check('bad values: not hired drops the unicorn, bad switches read on', o.hired === 0 && o.held === -1 && o.on.join() === '1,1,1' && !o.inScene);
  await start(FAR, { orc: { hired: 1, held: 99 }, crops: cropsWith() });
  check('a bad colour is dropped', (await orc()).held === -1 && (await orc()).unloaded === 0);
  await start(FAR, { ranch: { res: [0, 0, 7] } }, SAVE_V - 1);
  check('v18 save migrates: no orc, the ranch kept', (await orc()).hired === 0 && (await ranch()).res[2] === 7);
  await ev(() => { localStorage.removeItem('prismatic-rancher.save'); window.__game.newRun(); window.__game.fast(1); });
  await waitGame(0.2);
  check('new run: no orc', (await orc()).hired === 0 && !(await orc()).inScene);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testPanel, testHire, testTiers, testStray, testGiveUp, testNoRoom, testPost, testPatch, testWait, testAway, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await start(FAR, {});
  await ev(() => window.__game.breakOrc());
  check('the monitor fires on a planted bad colour in its hands', await until(() => window.__game.violations().some((x) => x.includes('orc held colour')), null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT orc ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
