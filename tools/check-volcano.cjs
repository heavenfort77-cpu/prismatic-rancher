// Volcano check (Batch 5b.1): the Cake Volcano ring (480 to 640, ring index 3, edge 4, world edge
// 640); heat without the suit (fills in 10 s, drains twice as fast outside, bar shown and
// flashing from 70%, full is a knockdown thrown inward and the meter to half, holds while knocked
// down, the last pip a faint), none with the suit; the gear row Suit 80 Horn-Shrapnel after the
// earmuffs (notice, Owned, saved); volcano unicorns (big 0.25, flee 7.0, gold only here, Glow at
// twice the bog's share, 6 natural spawns, gas jets not pulses); post 5 at (-390, -390) (panel,
// drop, hunger unit 10, a v20 save with 4 posts); 58 patches with the first 54 unchanged, 4 volcano
// ones in the ring and picked; save v21 round trip, bad values, v20 migration. Invariant monitor
// throughout, and fires on a planted heat knockdown without its warning.
// Usage: node tools/check-volcano.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 189 to 210), not from CONFIG:
// volcano 480 to 640; heat 10 s, drain x2, flash from 0.7, half after a knockdown; suit 120
// Horn-Shrapnel; big 0.25, flee 7.0; post 5 at (-390, -390), panel code 11, hunger unit 10;
// crops 12 Honeycomb and 19 Saffron, 2 each; first 54 patch spots fingerprint -164.209 (5a.2).
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
let browser = null;
const HOT = { x: 560, z: 0 };
const POST5 = { x: -390, z: -390 };
const OPEN_POST5 = 11;
const UNIT_POST5 = 10;
const COUNTER = { x: 3.5, z: 6.6 };
const FAR = { x: 0, z: -30 };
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
const state = () => ev(() => window.__game.state());
const hunt = () => ev(() => window.__game.hunt());
const heat = () => ev(() => window.__game.heat());
const shop = () => ev(() => window.__game.shop());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const now = async () => (await state()).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 180000);
}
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
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const gear = (suit) => ({ shop: { waders: 1, earmuffs: 1, suit: suit ? 1 : 0 } });

async function testRing() {
  const r = await ev(() => [[0, 470], [0, 500], [630, 0], [0, -650], [-390, -390]].map(([x, z]) => window.__game.ringStats(x, z).ring));
  check('ring index: caverns 470, volcano 500 to 630 and post 5, edge past 640', r.join() === '2,3,3,4,3', r.join());
  await start({ x: 620, z: 0 }, gear(true));
  await ev(() => window.__game.bot(1, 0, true, 1, 0));
  await waitGame(4);
  await ev(() => window.__game.botOff());
  const d = Math.hypot((await state()).x, (await state()).z);
  check('the world edge is 640: running out stops there', d <= 640.001 && d > 638.5, d.toFixed(2));
  check('no crystal chambers in the volcano', (await ev(() => window.__game.chambers())).length === 0);
}

async function testHeat() {
  await start(HOT, gear(false));
  // The Elder on the far side: now and then its blast knocked the player down first.
  await ev(() => window.__game.placeElder(-560, 0));
  const a = await ev(() => ({ h: window.__game.heat().value, t: window.__game.state().t }));
  await waitGame(4);
  const b = await ev(() => ({ h: window.__game.heat().value, t: window.__game.state().t }));
  const rate = (b.h - a.h) / (b.t - a.t);
  check('without the suit heat fills at 0.1 per second (full in 10 s)', Math.abs(rate - 0.1) < 0.004, rate.toFixed(4));
  const h1 = await heat();
  check('the bar shows while it holds heat, not flashing below 70%', !h1.barHidden && !h1.barWarn && h1.value < 0.7);
  await until(() => window.__game.heat().value >= 0.7, null, 20000);
  await waitGame(0.1);
  const t7 = await now();
  check('from 70% the bar flashes', (await heat()).barWarn);
  await until(() => window.__game.heat().knocks > 0, null, 20000);
  const t10 = await now();
  const h2 = await heat();
  const hu = await hunt();
  const s = await state();
  check('full heat is a knockdown after at least 2.5 s of flashing; the meter drops to half', h2.knocks === 1 && hu.knocks === 1 && hu.pips === 2 && Math.abs(h2.value - 0.5) < 0.02 && t10 - t7 >= 2.5, JSON.stringify({ warnFor: (t10 - t7).toFixed(2), value: h2.value.toFixed(3) }));
  const hold = h2.value;
  await waitGame(0.6);
  check('heat holds while the player is down', Math.abs((await heat()).value - hold) < 1e-6);
  await waitGame(1.2);
  const s2 = await state();
  check('thrown inward, toward the barn', Math.hypot(s2.x, s2.z) < Math.hypot(s.x, s.z) - 0.5, (Math.hypot(s2.x, s2.z) - Math.hypot(s.x, s.z)).toFixed(2));
  // Out of the ring it drains twice as fast.
  await start({ x: 400, z: 0 }, Object.assign(gear(false), {}));
  await ev(() => window.__game.breakHeat());
  await ev(() => { window.__game.heat(); });
  const c = await ev(() => ({ h: window.__game.heat().value, t: window.__game.state().t }));
  await waitGame(2);
  const d = await ev(() => ({ h: window.__game.heat().value, t: window.__game.state().t }));
  const drain = (c.h - d.h) / (d.t - c.t);
  check('out of the ring heat drains at 0.2 per second', Math.abs(drain - 0.2) < 0.008, drain.toFixed(4));
  await until(() => window.__game.heat().value === 0, null, 20000);
  await waitGame(0.1);
  check('empty again: the bar hides', (await heat()).barHidden);
  await start(HOT, gear(true));
  await waitGame(3);
  check('with the suit no heat builds, the bar stays hidden', (await heat()).value === 0 && (await heat()).barHidden);
  await start(HOT, gear(false));
  await ev(() => window.__game.setPips(1));
  await until(() => window.__game.heat().knocks > 0, null, 30000);
  check('with the last pip a heat knockdown is a faint', (await hunt()).faints === 1);
}

async function testGear() {
  await start(COUNTER, { ranch: { res: [0, 0, 130] }, shop: { waders: 1 } });
  check('earmuffs come before the suit on the gear row', (await text('btnHarv0')) === 'Earmuffs');
  await start(COUNTER, Object.assign({ ranch: { res: [0, 0, 79] } }, gear(false)));
  check('after the earmuffs the row offers the Suit for 80, greyed at 79', (await text('btnHarv0')) === 'Suit' && (await text('penSwatch0')) === '80' && (await has('btnHarv0', 'is-off')));
  await start(COUNTER, Object.assign({ ranch: { res: [0, 0, 90] } }, gear(false)));
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  const s = await shop();
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  // 5c.1: after the suit the gear row offers the Harness (GDD 14 item 228), changed on purpose.
  check('buy: suit owned, 80 Horn-Shrapnel spent, Harness next, saved', s.suit === 1 && (await ev(() => window.__game.ranch())).res[2] === 10 && (await text('btnHarv0')) === 'Harness' && saved.shop.suit === 1 && saved.v === SAVE_V);
  check('its Company notice card shows', (await text('notice')).startsWith('Fireproof to the eyebrows!'));
}

async function testUnicorns() {
  const s = await ev(() => window.__game.ringStats(560, 0));
  check('volcano: big chance 0.25, flee 7.0', s.ring === 3 && s.big === 0.25 && s.flee === 7, JSON.stringify(s));
  const roll = await ev(() => ({ v: window.__game.spawnRoll(6000, 560, 0).colors, c: window.__game.spawnRoll(6000, 0, 400).colors }));
  const share = (c, i) => c[i] / c.reduce((x, y) => x + y, 0);
  check('gold spawns in the volcano (not in the caverns); the rarest colours lean up', roll.v[11] > 0 && roll.c[11] === 0 && share(roll.v, 10) > share(roll.c, 10) && share(roll.v, 0) < share(roll.c, 0), JSON.stringify(roll.v));
  const g = await ev(() => { const glow = (l) => l.filter((x) => (x & 64) !== 0).length; return { v: glow(window.__game.rollWild(12000, 560, 0)), b: glow(window.__game.rollWild(12000, 0, 250)), m: glow(window.__game.rollWild(12000, 0, 100)) }; });
  check('Glow rolls wild in the volcano at about twice the bog share; never in the meadow', g.m === 0 && g.v > g.b * 1.5 && g.v < g.b * 2.6, JSON.stringify(g));
}

async function testSpawns() {
  const p2 = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errs = [];
  p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto('file://' + file + '?test&tier=medium');
  await p2.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 30000 });
  await p2.evaluate(([x, z, v]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v, x, z, shop: { waders: 1, earmuffs: 1, suit: 1 } }));
    window.__game.continueRun();
    window.__game.fast(8);
  }, [HOT.x, HOT.z, SAVE_V]);
  // The Elder (5b.2) appears on entry and can wander into sight; its blasts would knock the
  // standing player down to a faint (back to the barn). This test is about wild spawns, so its
  // blast clock is held off, set in the same page call that sees it appear.
  await p2.waitForFunction(() => { if (!window.__game.elder().on) return false; window.__game.elderClock(1e6); return true; }, null, { timeout: 30000 });
  await p2.waitForFunction(() => window.__game.state().t > 30, null, { timeout: 120000 });
  const u = await p2.evaluate(() => window.__game.unicorns());
  const fh = await p2.evaluate(() => ({ f: window.__game.hunt().faints, b: window.__game.elder().blasts }));
  check('natural spawns in the volcano: 6 kept alive, volcano ring', u.length === 6 && u.every((w) => w.ring === 3) && fh.f === 0, JSON.stringify(u.map((w) => w.ring)) + ' faints ' + fh.f + ' blasts ' + fh.b);
  check('no page errors on the spawn page', errs.length === 0, errs.slice(0, 2).join(' | '));
  await p2.close();
  // A tied volcano unicorn jets gas (sonic pulses stay in the caverns).
  await start(HOT, gear(true));
  const i = await ev(([x, z]) => { const i = window.__game.spawnAt(x, z - 6, 0, false); window.__game.bot(0, 0, false, 0, -1); window.__game.action(1); return i; }, [HOT.x, HOT.z]);
  await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 6; }, i, 5000);
  await ev(() => window.__game.bot(0, -1, false, 0, -1));
  await until(() => { if (window.__game.hunt().tieTarget < 0) return false; window.__game.bot(0, 0, false, 0, -1); return true; }, null, 8000);
  await ev(() => window.__game.forceJet(1));
  await waitGame(0.1);
  check('a tied volcano unicorn jets gas, no sonic pulse', (await ev(() => window.__game.jet())).on && (await ev(() => window.__game.sonic())).list.length === 0);
  await ev(() => window.__game.botOff());
}

async function testPost() {
  const spots = await ev(() => window.__game.postSpots());
  check('five posts: post 5 at (-390, -390)', spots.length === 5 && spots[4].x === -390 && spots[4].z === -390, JSON.stringify(spots.slice(3)));
  await start({ x: -390, z: -387.5 }, Object.assign({ cart: [{ color: 11, big: false }] }, gear(true)));
  const r = await ev(() => window.__game.ranch());
  check('post 5 panel opens with Drop', r.open === OPEN_POST5 && (await text('penHead')) === 'Post 5' && (await text('btnHarv0')) === 'Drop', 'open ' + r.open);
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  const p = await ev(() => window.__game.posts());
  check('drop-off at post 5: held, saved', p.held[8] === 11 && (await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')))).posts.held[8] === 11, JSON.stringify(p.held));
  await ev((u) => window.__game.setHunger(u, 0, 1), UNIT_POST5);
  await waitGame(0.1);
  const f = await ev(() => window.__game.feed());
  check('post 5 has its own hunger unit (10)', f.food.length === 11 && f.phase[UNIT_POST5] !== 0, JSON.stringify(f.phase));
  await start(FAR, { posts: { held: [3, -1, -1, -1, -1, -1, 9, -1], big: [0, 0, 0, 0, 0, 0, 0, 0], genes: [0, 0, 0, 0, 0, 0, 0, 0] } }, 20);
  const p2 = await ev(() => window.__game.posts());
  check('a v20 save with 4 posts loads: posts 1 to 4 kept, post 5 empty', p2.held.join() === '3,-1,-1,-1,-1,-1,9,-1,-1,-1', p2.held.join());
}

async function testPatches() {
  const ps = (await ev(() => window.__game.crops())).patches;
  const fp = ps.slice(0, 54).reduce((a, q) => a + q.x * 1 + q.z * 3 + q.crop, 0).toFixed(3);
  check('58 wild patches; the first 54 where they were', ps.length === 58 && fp === '-164.209', ps.length + ' ' + fp);
  const v = ps.slice(54);
  if (v.length !== 4) { check('4 volcano patches', false, String(v.length)); return; }
  check('4 volcano patches: Honeycomb and Saffron, 2 each, in the ring, 6 clear of post 5', v.map((q) => q.crop).sort((a, b) => a - b).join() === '12,12,19,19' && v.every((q) => Math.hypot(q.x, q.z) > 480 && Math.hypot(q.x, q.z) < 640 && dist(q, POST5) >= 6), JSON.stringify(v.map((q) => [Math.round(q.x), Math.round(q.z), q.crop])));
  const q = v[0];
  await start({ x: q.x, z: q.z + 0.8 }, Object.assign({ crops: { found: [1], store: [6] } }, gear(true)));
  await ev(() => window.__game.action(1));
  await waitGame(0.2);
  const c = await ev(() => window.__game.crops());
  check('picking a volcano patch finds the crop and banks 2', c.found[q.crop] === 1 && c.store[q.crop] === 2);
}

async function testSave() {
  await start(FAR, gear(true));
  check('v21 save keeps the suit', (await shop()).suit === 1);
  await start(FAR, { shop: { waders: 1, earmuffs: 0, suit: 1 } });
  check('bad value: a suit without earmuffs reads as none', (await shop()).suit === 0);
  await start(FAR, { shop: { waders: 1, earmuffs: 1 }, ranch: { res: [0, 0, 7] } }, SAVE_V - 1);
  check('v20 save migrates: earmuffs kept, no suit', (await shop()).earmuffs === 1 && (await shop()).suit === 0 && (await ev(() => window.__game.ranch())).res[2] === 7);
  await start(HOT, gear(false));
  await waitGame(1);
  // Read in the same call as the reload, before any step can warm it again.
  const before = (await heat()).value;
  const after = await ev(() => { window.__game.continueRun(); return window.__game.heat().value; });
  check('heat is not saved: a reload starts at 0', before > 0.05 && after === 0, before.toFixed(3) + ' -> ' + after);
}

(async () => {
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testRing, testHeat, testGear, testUnicorns, testSpawns, testPost, testPatches, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await start(HOT, gear(false));
  await ev(() => window.__game.breakHeat());
  check('the monitor fires on a heat knockdown without its warning', await until(() => window.__game.violations().some((x) => x.includes('heat knockdown without a full tell')), null, 3000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT volcano ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
