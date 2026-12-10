// Treats check (Batch 4c.2): the crops that are not bait. Love-Heart Melon (breed pens: the next
// foal twice as fast), Soda Bean (tap pens: +1 Fuel on the next 5 drips), Rock-Candy Carrot (trim
// pens: the next 3 horns twice as fast), Nougat Pumpkin (a hungry or rattling pen or post goes back
// to the start of its hungry time), Popping Corn (loaded at the intake: the next pop x1.5 yields
// and debris, rounded up), Sprinkle Clover (plot panel key 3: half the remaining growth, once per
// growth), Peppermint Leaf (key H or the leaf button: one knockdown pip back), plots bought at the
// counter (key 4); the treat row (colour, count, charges, Give / Load / Loaded, greyed when it
// cannot be given); caps; save v14 round trip, bad values, v13 migration. Every step runs under the
// invariant monitor; a planted break proves the monitor fires.
// Usage: node tools/check-treats.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 76 to 86), not from CONFIG:
// melon x2 for one foal, at most 3 held by a pen; soda +1 on 5 drips, at most 10; carrot x2 for 3
// horns (cap 6 stated in 4c.2's GDD note); pumpkin resets hunger to 0 (escape 80 s later); corn
// x1.5 rounded up; clover cuts half the time left; leaf +1 pip; plots 120 Sparkle-Steaks +40 per
// plot past 4, up to 8, the row running west every 4 units from x -9.5 (front z 1.0).
// Breed 300 s, horn 180 s, drip 120 s, hungry 60 s + rattle 20 s (earlier batches); grass 240 s (4c.3 tuning).
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const N = 28;
const CLOVER = 20;
const PUMPKIN = 21;
const SODA = 22;
const CARROT = 23;
const MELON = 24;
const LEAF = 25;
const CORN = 27;
const GATE = { x: 9.5, z: 1.9 };
const FAR = { x: 0, z: -30 };
const POST = { x: 0, z: -97.5 };
const INTAKE_AT = { x: 4.6, z: 12 };
const COUNTER = { x: 3.5, z: 6.6 };
const BREED_T = 300;
const HORN_T = 180;
const DRIP_T = 120;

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
const fast = (n) => ev((n) => window.__game.fast(n), n);
const treats = () => ev(() => window.__game.treats());
const crops = () => ev(() => window.__game.crops());
const ranch = () => ev(() => window.__game.ranch());
const feed = () => ev(() => window.__game.feed());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const hidden = (id) => has(id, 'is-hidden');
const key = async (k) => { await page.keyboard.press('Digit' + k); await waitGame(0.15); };
const tapBtn = async (id) => { await ev((id) => document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), id); await waitGame(0.15); };
const savedNow = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
const setHunger = (i, f, h) => ev(([i, f, h]) => window.__game.setHunger(i, f, h), [i, f, h]);
const fill = (n, list) => { const s = new Array(n).fill(0); list.forEach((v, i) => { s[i] = v; }); return s; };
const slots = (list) => { const s = new Array(12).fill(-1); list.forEach((c, i) => { s[i] = c; }); return s; };
const modes = (list) => fill(6, list);
const store = (pairs) => { const s = fill(N, []); for (const [i, v] of pairs) s[i] = v; return s; };
const foundAll = () => new Array(N).fill(1);
const cropsWith = (pairs, more) => Object.assign({ store: store(pairs), found: foundAll() }, more || {});

async function testMelon() {
  // Pen 0 holds a melon charge, pen 1 none; both breed pens of two fed unicorns at 290 s of 300.
  await startAt(GATE, { ranch: { slots: slots([0, 0, 1, 1]), modes: modes([0, 0]) }, breed: { clock: [290, 290] }, crops: cropsWith([[MELON, 2]]), treats: { melon: [1] } });
  await waitGame(4);
  const b4 = await ev(() => window.__game.breed());
  check('melon pen: no foal before the halved time (290 + 2x4 = 298 s)', b4.births === 0, String(b4.births));
  await waitGame(2.5);
  const b6 = await ev(() => window.__game.breed());
  const t6 = await treats();
  check('melon pen: a foal at 5 s (2x speed), the charge used; plain pen still waits', b6.births === 1 && t6.melon[0] === 0 && b6.clock[1] > 290 && b6.clock[1] < 300, JSON.stringify({ births: b6.births, clock: b6.clock.slice(0, 2), melon: t6.melon[0] }));
  // The treat row at a fed breed pen: melon colour, count held, Give; key 4 gives one.
  await startAt(GATE, { ranch: { slots: slots([0, 0]), modes: modes([0]) }, crops: cropsWith([[MELON, 2]]) });
  check('fed breed pen: treat row shows Love-Heart Melon (count 2) and Give, no charge badge', !(await hidden('penRow3')) && (await text('penSwatch3')) === '2' && (await text('btnHarv3')) === 'Give' && (await hidden('penCharge')) && !(await has('btnHarv3', 'is-off')));
  await key(4);
  const a = await treats();
  check('key 4 gives a melon: charge 1, 1 held, badge 1', a.melon[0] === 1 && (await crops()).store[MELON] === 1 && (await text('penCharge')) === '1' && !(await hidden('penCharge')) && (await text('penSwatch3')) === '1', JSON.stringify(a.melon));
  const s = await savedNow();
  check('a treat saves (charges and counts)', !!s && s.v === SAVE_V && s.treats && s.treats.melon[0] === 1 && s.crops.store[MELON] === 1);
  await startAt(GATE, { ranch: { slots: slots([0, 0]), modes: modes([0]) }, crops: cropsWith([[MELON, 2]]), treats: { melon: [3] } });
  await key(4);
  check('melon cap 3: Give greyed, key 4 does nothing', (await has('btnHarv3', 'is-off')) && (await treats()).melon[0] === 3 && (await crops()).store[MELON] === 2);
  await startAt(GATE, { ranch: { slots: slots([0, 0]), modes: modes([0]) }, crops: cropsWith([]) });
  await key(4);
  check('no melon held: Give greyed, key 4 does nothing', (await has('btnHarv3', 'is-off')) && (await treats()).melon[0] === 0);
  await startAt(GATE, { ranch: { slots: slots([0, 0]), modes: modes([0]) }, crops: cropsWith([[MELON, 1]]) });
  await tapBtn('btnHarv3');
  check('a tap on Give gives one', (await treats()).melon[0] === 1);
}

async function testSoda() {
  // A red unicorn (1 Fuel a drip) in tap pen 0, one second before a drip; then the bean.
  await startAt(GATE, { ranch: { slots: slots([0, -1]), modes: modes([1]) }, sustain: { clock: [DRIP_T - 5] }, crops: cropsWith([[SODA, 3]]) });
  check('fed tap pen: treat row shows Soda Bean (count 3) and Give', !(await hidden('penRow3')) && (await text('penSwatch3')) === '3' && (await text('btnHarv3')) === 'Give');
  await key(4);
  check('a bean gives 5 bonus drips, badge 5', (await treats()).soda[0] === 5 && (await text('penCharge')) === '5');
  await waitGame(5.5);
  const k = await ev(() => window.__game.sustain());
  const t = await treats();
  check('the next drip pays 1 + 1, one bonus used', k.store[0] === 2 && t.soda[0] === 4, JSON.stringify({ store: k.store[0], soda: t.soda[0] }));
  check('a used charge saves (a drip itself writes no save)', (await savedNow()).treats.soda[0] === 4, JSON.stringify((await savedNow()).treats.soda));
  await key(4);
  check('a second bean: 4 + 5 = 9', (await treats()).soda[0] === 9);
  await key(4);
  check('soda cap 10: a third bean would pass it, Give greyed, nothing used', (await treats()).soda[0] === 9 && (await crops()).store[SODA] === 1 && (await has('btnHarv3', 'is-off')));
}

async function testCarrot() {
  // Trim pens 0 (carrot) and 1 (none), one red each at 170 s of 180.
  await startAt(GATE, { ranch: { slots: slots([0, -1, 0, -1]), modes: modes([2, 2]) }, sustain: { clock: [170, 0, 170, 0] }, crops: cropsWith([[CARROT, 1]]), treats: { carrot: [3] } });
  check('fed trim pen: treat row shows Rock-Candy Carrot, badge 3', !(await hidden('penRow3')) && (await text('penSwatch3')) === '1' && (await text('penCharge')) === '3');
  await waitGame(4);
  const a = await ev(() => window.__game.sustain());
  check('carrot pen: no horn before the halved time (170 + 2x4 = 178 s)', a.horn[0] === 0, JSON.stringify(a.horn.slice(0, 3)));
  await waitGame(2);
  const b = await ev(() => window.__game.sustain());
  const t = await treats();
  check('carrot pen: a horn at 5 s, one carrot horn used; the plain pen still growing', b.horn[0] === 1 && b.horn[2] === 0 && t.carrot[0] === 2, JSON.stringify({ horns: b.horn.slice(0, 3), carrot: t.carrot[0] }));
  // Carrot charges in a tap pen (pen 1) do nothing there: its drip keeps the 120 s clock.
  await startAt(GATE, { ranch: { slots: slots([0, -1, 0, -1]), modes: modes([2, 1]) }, sustain: { clock: [0, 0, DRIP_T - 5, 0] }, treats: { carrot: [0, 3] } });
  await waitGame(3);
  const tp = await ev(() => window.__game.sustain());
  check('carrot charges in a tap pen: no faster drip (none after 3 of 5 s), charges kept', tp.store[1] === 0 && (await treats()).carrot[1] === 3, JSON.stringify({ store: tp.store[1] }));
  await startAt(GATE, { ranch: { slots: slots([0, -1, 0, -1]), modes: modes([2, 2]) }, sustain: { clock: [0, 0, 0, 0] }, crops: cropsWith([[CARROT, 1]]), treats: { carrot: [2] } });
  await key(4);
  check('a carrot gives 3 more (5); cap 6 holds the next one back', (await treats()).carrot[0] === 5 && (await has('btnHarv3', 'is-off')));
}

async function testPumpkin() {
  await startAt(GATE, { ranch: { slots: slots([3, 3]), modes: modes([0]) }, crops: cropsWith([[PUMPKIN, 2], [MELON, 1]]) });
  await setHunger(0, 0, 70);
  await waitGame(0.3);
  check('a rattling pen: the treat row offers Nougat Pumpkin (count 2), Give', !(await hidden('penRow3')) && (await text('penSwatch3')) === '2' && (await text('btnHarv3')) === 'Give' && !(await has('btnHarv3', 'is-off')));
  await key(4);
  const f = await feed();
  check('a pumpkin sends it back to the start of hungry (not fed): hungry about 0, phase hungry, food 0', f.hungry[0] < 0.5 && f.phase[0] === 1 && f.food[0] === 0 && (await crops()).store[PUMPKIN] === 1, JSON.stringify({ h: f.hungry[0], ph: f.phase[0], food: f.food[0] }));
  await fast(4);
  await waitGame(20);
  await fast(1);
  const f2 = await feed();
  check('no escape 20 s later (it was 10 s from escaping), still hungry', f2.escapes === 0 && f2.phase[0] === 1 && (await ranch()).slots[0] === 3, JSON.stringify({ esc: f2.escapes, ph: f2.phase[0] }));
  await startAt(GATE, { ranch: { slots: slots([3, 3]), modes: modes([0]) }, crops: cropsWith([[PUMPKIN, 2], [MELON, 1]]) });
  check('a fed pen offers its mode treat, not the pumpkin', (await text('penSwatch3')) === '1');
  await startAt(POST, { posts: { held: [2, -1] }, crops: cropsWith([[PUMPKIN, 1]]) });
  check('a fed post: no treat row', await hidden('penRow3'));
  await setHunger(6, 0, 30);
  await waitGame(0.3);
  check('a hungry post: the treat row offers the pumpkin', !(await hidden('penRow3')) && (await text('penSwatch3')) === '1');
  await key(4);
  const fp = await feed();
  check('key 4 at the post: its hunger back to 0, pumpkin used', fp.hungry[6] < 0.5 && (await crops()).store[PUMPKIN] === 0, String(fp.hungry[6]));
}

async function popOnce(corn) {
  await startAt(INTAKE_AT, { ranch: { intake: [0, -1], harvests: 1 }, crops: cropsWith([[CORN, corn ? 1 : 0]]) });
  if (corn) await key(4);
  await key(1);
  const ok = await until(() => window.__game.harv().pops === 1, null, 60000);
  await waitGame(1.5);
  return { ok, h: await ev(() => window.__game.harv()), t: await treats() };
}

async function testCorn() {
  await startAt(INTAKE_AT, { ranch: { intake: [0, -1], harvests: 1 }, crops: cropsWith([[CORN, 1]]) });
  check('intake: treat row offers Popping Corn (count 1) and Load', !(await hidden('penRow3')) && (await text('penSwatch3')) === '1' && (await text('btnHarv3')) === 'Load' && (await hidden('penCharge')));
  await key(4);
  check('key 4 loads it: Loaded, greyed, none left, corn saved', (await text('btnHarv3')) === 'Loaded' && (await has('btnHarv3', 'is-off')) && (await treats()).corn === 1 && (await crops()).store[CORN] === 0 && (await savedNow()).treats.corn === 1);
  const plain = await popOnce(false);
  const corn = await popOnce(true);
  const want = plain.h.yields.map((y) => Math.ceil(y * 1.5));
  const sumP = plain.h.yields.reduce((a, b) => a + b, 0);
  const sumC = corn.h.yields.reduce((a, b) => a + b, 0);
  check('corn pop: each yield x1.5 rounded up; the corn is used', plain.ok && corn.ok && corn.h.yields.join() === want.join() && corn.h.cornPops === 1 && corn.t.corn === 0 && plain.h.cornPops === 0, JSON.stringify({ plain: plain.h.yields, corn: corn.h.yields }));
  check('corn pop: x1.5 debris pieces, rounded up (plain not capped by its yields)', plain.h.debris < sumP && corn.h.debris === Math.min(Math.ceil(plain.h.debris * 1.5), sumC), JSON.stringify({ plain: plain.h.debris, corn: corn.h.debris }));
}

async function testClover() {
  await startAt({ x: -13.5, z: 1.0 }, { crops: cropsWith([[CLOVER, 2]], { plot: [0, 0, -1, -1], plotT: [0, 20, 0, 0] }) });
  check('plot 2 growing: third row shows Sprinkle Clover (count 2) and Fertilise', !(await hidden('penRow2')) && (await text('penSwatch2')) === '2' && (await text('btnHarv2')) === 'Fertilise' && !(await has('btnHarv2', 'is-off')));
  await key(3);
  const c = await crops();
  check('key 3: half the time left cut (20 + 220 x 0.5 = 130 s), clover used, marked', Math.abs(c.plotT[1] - 130) < 0.6 && c.store[CLOVER] === 1 && c.fert[1] === 1, JSON.stringify({ t: c.plotT[1], fert: c.fert }));
  await key(3);
  const c2 = await crops();
  check('once per growth: greyed, a second press does nothing', (await has('btnHarv2', 'is-off')) && c2.store[CLOVER] === 1 && c2.plotT[1] < 132);
  await fast(6);
  await until(() => window.__game.crops().plotT[1] >= 240, null, 60000);
  await fast(1);
  check('a fertilised plot ripens; Fertilise greyed on a ripe plot', (await has('btnHarv2', 'is-off')));
  await key(2);
  const c3 = await crops();
  check('harvest and sow again clears the mark: Fertilise open again', c3.fert[1] === 0 && !(await has('btnHarv2', 'is-off')));
  await startAt({ x: -17.5, z: 1.0 }, { crops: cropsWith([[CLOVER, 2]], { plot: [0, 0, -1, -1] }) });
  await key(3);
  check('an empty plot: Fertilise greyed, nothing used', (await has('btnHarv2', 'is-off')) && (await crops()).store[CLOVER] === 2);
}

async function testLeaf() {
  await startAt(FAR, { crops: cropsWith([[LEAF, 2]]) });
  check('pips full: the leaf button stays hidden; H does nothing', (await hidden('btnLeaf')));
  await page.keyboard.press('KeyH');
  await waitGame(0.15);
  check('  (no leaf eaten)', (await ev(() => window.__game.hunt())).leaves === 0 && (await crops()).store[LEAF] === 2);
  await ev(() => window.__game.setPips(1));
  await waitGame(0.15);
  check('a pip missing and a leaf held: the leaf button shows', !(await hidden('btnLeaf')));
  await page.keyboard.press('KeyH');
  await waitGame(0.15);
  const h = await ev(() => window.__game.hunt());
  check('H eats a leaf: one pip back (1 to 2), one leaf used', h.pips === 2 && h.leaves === 1 && (await crops()).store[LEAF] === 1, JSON.stringify({ pips: h.pips, leaves: h.leaves }));
  await tapBtn('btnLeaf');
  const h2 = await ev(() => window.__game.hunt());
  check('the leaf button eats one too (2 to 3); pips full hides it', h2.pips === 3 && (await crops()).store[LEAF] === 0 && (await hidden('btnLeaf')));
  await ev(() => window.__game.setPips(1));
  await waitGame(0.15);
  check('no leaf held: the button stays hidden', await hidden('btnLeaf'));
}

async function testPlots() {
  await startAt(COUNTER, { ranch: { res: [0, 700, 0] } });
  check('counter: fourth row Plot for 120', !(await hidden('penRow3')) && (await text('btnHarv3')) === 'Plot' && (await text('penSwatch3')) === '120');
  await key(4);
  const c = await crops();
  const r = await ranch();
  check('a plot for 120 Sparkle-Steaks: 5 plots, next 160, notice', c.owned === 5 && r.res[1] === 580 && (await text('penSwatch3')) === '160' && (await text('notice')).startsWith('More soil, more sugar!'), JSON.stringify({ owned: c.owned, res: r.res }));
  const s = await savedNow();
  check('the plot saves', s.crops.owned === 5 && s.ranch.spent[1] === 120);
  await key(4);
  await key(4);
  await key(4);
  const c8 = await crops();
  const r7 = await ranch();
  check('up to the price you can pay: 160 + 200 more (7 plots, 220 left), the 240 one greyed', c8.owned === 7 && r7.res[1] === 220 && (await text('penSwatch3')) === '240' && (await has('btnHarv3', 'is-off')), JSON.stringify({ owned: c8.owned, res: r7.res }));
  await startAt(COUNTER, { ranch: { res: [0, 2000, 0] }, crops: cropsWith([], { owned: 7 }) });
  await key(4);
  check('the 8th plot costs 120 + 40 x 3 = 240; then Max, greyed', (await crops()).owned === 8 && (await ranch()).res[1] === 1760 && (await text('btnHarv3')) === 'Max' && (await has('btnHarv3', 'is-off')));
  check('plot 8 sits at x -37.5 in the row', (await crops()).plotXs[7] === -37.5);
  const y = await ev(() => window.__game.yard());
  check('the yard covers plot 8 (x0 at or west of -39)', y.x0 <= -39, String(y.x0));
  await startAt({ x: -25.5, z: 1.0 }, { crops: cropsWith([], { owned: 5 }) });
  check('plot 5 opens its panel (Plot 5) with Plant', (await text('penHead')) === 'Plot 5' && (await text('btnHarv1')) === 'Plant');
  await key(2);
  check('plot 5 sows', (await crops()).plot[4] === 0);
  await startAt({ x: -29.5, z: 1.0 }, { crops: cropsWith([], { owned: 5 }) });
  check('an unbought plot 6 has no panel', await hidden('penPanel'));
}

async function testSave() {
  await startAt(FAR, { crops: cropsWith([[CORN, 1]], { owned: 6, plot: [0, 0, -1, -1, 0, -1], plotT: [5, 5, 0, 0, 5, 0], fert: [1, 0, 0, 0, 1, 0] }), treats: { melon: [1, 2], soda: [5], carrot: [0, 3], corn: 1 } });
  const t = await treats();
  const c = await crops();
  check('v14 round trip: charges, loaded corn, owned plots, clover marks', t.melon.slice(0, 2).join() === '1,2' && t.soda[0] === 5 && t.carrot[1] === 3 && t.corn === 1 && c.owned === 6 && c.fert.join() === '1,0,0,0,1,0' && c.plot[4] === 0, JSON.stringify({ t, owned: c.owned, fert: c.fert }));
  await startAt(FAR, { crops: cropsWith([], { owned: 99, plot: [0, 0, -1, -1, -1, -1, -1, -1], fert: [1, 7, 1, 0] }), treats: { melon: [99, -3, 'x'], soda: [11], carrot: [7], corn: 5 } });
  const tb = await treats();
  const cb = await crops();
  check('bad values clamped: melon 3, 0, 0; soda 10; carrot 6; corn 0; plots 8; a mark only on a sown plot', tb.melon.slice(0, 3).join() === '3,0,0' && tb.soda[0] === 10 && tb.carrot[0] === 6 && tb.corn === 0 && cb.owned === 8 && cb.fert.slice(0, 4).join() === '1,0,0,0', JSON.stringify({ tb, owned: cb.owned, fert: cb.fert }));
  await startAt(FAR, { crops: cropsWith([], { owned: 2 }) });
  check('owned below the start: 4 plots', (await crops()).owned === 4);
  await startAt(FAR, { crops: { store: store([[0, 5]]), found: [1], plot: [0, -1, -1, -1], plotT: [3, 0, 0, 0], patch: [] } }, SAVE_V - 1);
  const tm = await treats();
  const cm = await crops();
  check('v13 save migrates: 4 plots, no charges, no corn, no marks, plot kept', cm.owned === 4 && tm.melon.every((v) => v === 0) && tm.corn === 0 && cm.fert.every((v) => v === 0) && cm.plot[0] === 0, JSON.stringify({ owned: cm.owned }));
  await ev(() => window.__game.newRun && window.__game.newRun());
  await waitGame(0.2);
  const tn = await treats();
  check('new run: 4 plots, no charges', (await crops()).owned === 4 && tn.melon.every((v) => v === 0) && tn.corn === 0);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testMelon, testSoda, testCarrot, testPumpkin, testCorn, testClover, testLeaf, testPlots, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await startAt(FAR, {});
  await ev(() => window.__game.breakTreats());
  check('the monitor fires on a planted bad charge', await until(() => window.__game.violations().some((x) => x.includes('melon charges')), null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT treats ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
