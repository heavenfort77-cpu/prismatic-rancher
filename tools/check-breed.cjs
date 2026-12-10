// Breeding check (Batch 3c): the breed clock (two fed unicorns only, paused by hunger and the
// pause menu), foals into a free slot or held by the pen, colour, size, traits, fade odds and
// generations, wild genes, trait effects, the pen panel, genes kept through escape, cart, post
// and saves, bred foals kept off the bounty board, save v9 round trip, v8 migration, new run.
// Every step runs under the invariant monitor.
// Usage: node tools/check-breed.cjs dist/index.html [testA,testB]
// Expected values come from the stated 3c assumptions (GDD 14 items 36 to 45), not from CONFIG:
// a foal per 300 s of play; fade odds 8% per generation, capped at 60%; each parent trait
// passes at 50%; at most 3 traits; pink and rarer fade one rarity step; wild 0/1/2 traits at
// 55/33/12, Glow bog-only; Heat x1.1 speed (1.4 cap), Hush x0.85 drain, Swirl x0.6 trail gap,
// Fizz x0.8 jet gaps and +1 Fuel, Puff +2 Steaks, Spike +1 Shrapnel, Glow x1.25 rounded up.
// Gene: trait bits 0 to 6 (Fizz, Heat, Spike, Swirl, Puff, Hush, Glow), generation << 7, bred 4096.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const T = { fizz: 1, heat: 2, spike: 4, swirl: 8, puff: 16, hush: 32, glow: 64 };
const G = (traits, gen, bred) => traits | (gen << 7) | (bred ? 4096 : 0);
const genOf = (g) => (g >> 7) & 31;
const bred = (g) => (g & 4096) !== 0;
const bits = (g) => { let n = 0; for (let k = 0; k < 7; k++) n += (g >> k) & 1; return n; };
const GATE = { x: 9.5, z: 1.9 };
const FAR = { x: 0, z: -30 };
const BOARD = { x: -7.5, z: 6.6 };
const POST = { x: 0, z: -100 };
const INTAKE_AT = { x: 4.6, z: 12 };
const BARN = { x: 0, z: 10 };
const FULL = 240;
const WARN = 60;
const RATTLE = 20;
const TIME = 300;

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
  }, [at.x, at.z, extra, version || 9]);
  await waitGame(0.1);
}
const now = async () => (await ev(() => window.__game.state())).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 60000);
}
const breed = () => ev(() => window.__game.breed());
const ranch = () => ev(() => window.__game.ranch());
const harv = () => ev(() => window.__game.harv());
const hunt = () => ev(() => window.__game.hunt());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const hidden = (id) => has(id, 'is-hidden');
const key = async (k) => { await page.keyboard.press('Digit' + k); await waitGame(0.15); };
const savedNow = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
const setHunger = (i, f, h) => ev(([i, f, h]) => window.__game.setHunger(i, f, h), [i, f, h]);
const roll = (n, a, b) => ev(([n, a, b]) => window.__game.rollFoals(n, a[0], a[1], a[2], b[0], b[1], b[2]), [n, a, b]);
const share = (arr, f) => arr.filter(f).length / arr.length;
const near = (v, want, tol) => Math.abs(v - want) <= tol;
// Pen slots: 4 pens of 2, then 2 empty unowned pens, then the 2 intake slots.
const slots = (list) => { const s = new Array(12).fill(-1); list.forEach((c, i) => { s[i] = c; }); return s; };
const genes = (list) => { const g = new Array(14).fill(0); list.forEach((v, i) => { g[i] = v; }); return g; };

async function testClock() {
  await startAt(FAR, { ranch: { slots: slots([3, 5]), genes: genes([G(T.heat, 0, 0), G(0, 0, 0)]) }, breed: { clock: [TIME - 2] } });
  await waitGame(3);
  const b = await breed();
  const r = await ranch();
  check('a fed pen of two makes a foal after 300 s of play, into the first free slot', b.births === 1 && r.slots[2] >= 0 && r.slots[3] === -1 && b.clock[0] < 2, JSON.stringify({ births: b.births, slots: r.slots.slice(0, 4), clock: b.clock[0] }));
  check('the foal is marked bred, generation 1, a parent colour', bred(r.genes[2]) && genOf(r.genes[2]) === 1 && (r.slots[2] === 3 || r.slots[2] === 5), JSON.stringify({ c: r.slots[2], g: r.genes[2] }));
  check('a foal saves the pens', (await savedNow()).ranch.slots[2] === r.slots[2] && (await savedNow()).ranch.genes[2] === r.genes[2]);
  await startAt(FAR, { ranch: { slots: slots([3, -1]) }, breed: { clock: [TIME - 1] } });
  await waitGame(2);
  const one = await breed();
  check('one unicorn alone never breeds (its clock is back to 0)', one.births === 0 && one.clock[0] === 0 && (await ranch()).slots[1] === -1, JSON.stringify(one.clock.slice(0, 2)));
}

async function testHunger() {
  await startAt(FAR, { ranch: { slots: slots([3, 5]) }, breed: { clock: [200] } });
  await setHunger(0, 0, 0);
  await waitGame(0.2);
  const a0 = (await breed()).clock[0];
  await waitGame(3);
  const a = (await breed()).clock[0];
  check('a hungry pen pauses the clock without resetting it', a === a0 && a >= 200, JSON.stringify([a0, a]));
  await setHunger(0, FULL, 0);
  await waitGame(2);
  const b = (await breed()).clock[0];
  check('fed again, the clock runs on from where it stopped', b > 201 && b < 203, String(b));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const c = (await breed()).clock[0];
  await page.waitForTimeout(2000);
  const d = (await breed()).clock[0];
  const scene = await ev(() => window.__game.scene());
  await page.keyboard.press('Escape');
  check('the breed clock stops while paused', scene === 'pause' && c === d, JSON.stringify({ c, d, scene }));
}

async function testHeld() {
  await startAt(FAR, { ranch: { slots: slots([1, 2, 3, 4, 5, 6, 0, 1]) }, breed: { clock: [TIME - 1, 0, 0, 0] } });
  await waitGame(2);
  const b = await breed();
  const r = await ranch();
  check('no free slot: the pen holds the foal, pens and intake unchanged', b.holdColor[0] >= 0 && b.births === 0 && r.slots.slice(0, 8).join() === '1,2,3,4,5,6,0,1' && r.slots[12] === -1 && r.slots[13] === -1, JSON.stringify({ hold: b.holdColor, intake: r.slots.slice(12) }));
  const s = await savedNow();
  check('a held foal is saved, marked bred', !!s.breed && Array.isArray(s.breed.hold[0]) && bred(s.breed.hold[0][2]));
  await waitGame(3);
  check('a pen holding a foal does not breed again', (await breed()).clock[0] === 0 && (await breed()).held === 1);
  await ev(() => window.__game.send(7));
  await waitGame(0.5);
  const b2 = await breed();
  const r2 = await ranch();
  check('a slot opens: the held foal moves into it', b2.held === 0 && b2.births === 1 && r2.slots[7] === b.holdColor[0] && r2.genes[7] === b.holdGene[0], JSON.stringify({ s7: r2.slots[7], held: b2.held }));
}

async function testRoll() {
  const N = 4000;
  const a = await roll(N, [2, 0, 0], [4, 1, 0]);
  check('colour comes from one parent, even odds', a.color.every((c) => c === 2 || c === 4) && near(share(a.color, (c) => c === 2), 0.5, 0.04));
  check('size comes from one parent, even odds', near(share(a.big, (b) => b === 1), 0.5, 0.04));
  check('every foal is bred, generation 1 from two wild parents', a.gene.every((g) => bred(g) && genOf(g) === 1));
  const pink = await roll(N, [7, 0, 0], [7, 0, 0]);
  check('pink fades to violet at 8% from wild parents', pink.color.every((c) => c === 7 || c === 6) && near(share(pink.color, (c) => c === 6), 0.08, 0.025), String(share(pink.color, (c) => c === 6)));
  const white = await roll(N, [9, 0, G(0, 20, 1)], [8, 0, G(0, 25, 1)]);
  check('bone-white and black fade to pink at the 60% cap (generation 21)', white.color.every((c) => c === 9 || c === 8 || c === 7) && near(share(white.color, (c) => c === 7), 0.6, 0.04), String(share(white.color, (c) => c === 7)));
  const violet = await roll(500, [6, 0, G(0, 20, 1)], [6, 0, G(0, 20, 1)]);
  check('rainbow colours never fade', violet.color.every((c) => c === 6));
  const gens = await roll(50, [1, 0, G(0, 3, 1)], [1, 0, G(0, 5, 1)]);
  const cross = await roll(50, [1, 0, G(0, 7, 1)], [1, 0, 0]);
  check('generation: the lower parent + 1; a wild parent brings it back to 1', gens.gene.every((g) => genOf(g) === 4) && cross.gene.every((g) => genOf(g) === 1));
  const one = await roll(N, [1, 0, G(T.heat, 0, 0)], [1, 0, 0]);
  check('a trait of one parent passes at 50%, then fades at 8%: 46%', near(share(one.gene, (g) => g & T.heat), 0.46, 0.04), String(share(one.gene, (g) => g & T.heat)));
  const both = await roll(N, [1, 0, G(T.heat, 0, 0)], [1, 0, G(T.heat, 0, 0)]);
  check('a trait of both parents: 75% then 8% fade: 69%', near(share(both.gene, (g) => g & T.heat), 0.69, 0.04), String(share(both.gene, (g) => g & T.heat)));
  const old = await roll(N, [1, 0, G(T.heat, 10, 1)], [1, 0, G(0, 10, 1)]);
  check('fade odds cap at 60%: 50% x 40% = 20%', near(share(old.gene, (g) => g & T.heat), 0.2, 0.035), String(share(old.gene, (g) => g & T.heat)));
  const six = await roll(N, [1, 0, G(T.fizz | T.heat | T.spike, 0, 0)], [1, 0, G(T.swirl | T.puff | T.hush, 0, 0)]);
  check('never more than 3 traits; 3 is reached', six.gene.every((g) => bits(g) <= 3) && six.gene.some((g) => bits(g) === 3));
}

async function testWild() {
  const N = 6000;
  const m = await ev((n) => window.__game.rollWild(n, 0, -30), N);
  const b = await ev((n) => window.__game.rollWild(n, 0, -200), N);
  check('wild genes: generation 0, never bred, at most 2 traits', m.concat(b).every((g) => genOf(g) === 0 && !bred(g) && bits(g) <= 2));
  check('wild trait counts 0/1/2 about 55/33/12%', near(share(m, (g) => bits(g) === 0), 0.55, 0.03) && near(share(m, (g) => bits(g) === 1), 0.33, 0.03) && near(share(m, (g) => bits(g) === 2), 0.12, 0.02));
  check('Glow never in the meadow, rare in the bog', m.every((g) => !(g & T.glow)) && b.some((g) => g & T.glow) && share(b, (g) => g & T.glow) < 0.05, String(share(b, (g) => g & T.glow)));
}

async function testRates() {
  await startAt(FAR, {});
  const ids = await ev(([h, hu, sw, fz]) => [0, h, hu, sw, fz, 0, h].map((g, k) => window.__game.spawnAt(-20 + k * 4, -40, k < 5 ? 0 : 11, false, 0, g)), [T.heat, T.hush, T.swirl, T.fizz]);
  const r = await ev((ids) => ids.map((i) => window.__game.rates(i)), ids);
  check('Heat: 10% faster', near(r[1].speed / r[0].speed, 1.1, 1e-6), JSON.stringify([r[0].speed, r[1].speed]));
  check('Heat on gold stays inside the 1.4x cap', r[6].speed <= 1.4 + 1e-9 && near(r[6].speed, r[5].speed, 1e-9), JSON.stringify([r[5].speed, r[6].speed]));
  check('Hush: tie struggle drains 15% slower', near(r[2].drain / r[0].drain, 0.85, 1e-6));
  check('Swirl: trail marks 0.6 of the gap; Fizz: jet gaps 0.8', r[3].trailGap === 0.6 && r[0].trailGap === 1 && r[4].jetGap === 0.8 && r[0].jetGap === 1);
}

async function popYields(gene) {
  await startAt(FAR, { ranch: { harvests: 1 }, harv: { rider: { color: 0, big: false, gene } } });
  await ev(() => window.__game.fast(8));
  await until(() => window.__game.harv().pops >= 1, null, 60000);
  return (await harv()).yields.join();
}

async function testYield() {
  check('a plain red pops Fuel 3, Steaks 6, Shrapnel 2', (await popYields(0)) === '3,6,2');
  check('Fizz +1 Fuel, Puff +2 Steaks, Spike +1 Shrapnel', (await popYields(G(T.fizz | T.puff | T.spike, 0, 0))) === '4,8,3');
  check('Glow: every yield x1.25, rounded up', (await popYields(G(T.glow, 2, 1))) === '4,8,3');
  await startAt(FAR, { ranch: { harvests: 1, slots: slots([0]), genes: genes([G(T.glow, 1, 1)]) } });
  await ev(() => window.__game.send(0));
  await ev(() => window.__game.fast(8));
  await until(() => window.__game.harv().pops >= 1, null, 60000);
  check('a pen unicorn sent to the conveyor keeps its traits for the pop', (await harv()).yields.join() === '4,8,3');
}

async function testPanel() {
  await startAt(GATE, { ranch: { slots: slots([3, 5]), genes: genes([G(T.heat | T.glow, 2, 1), G(T.fizz, 0, 0)]) }, breed: { clock: [150] } });
  await waitGame(0.3);
  check('pen panel: trait marks, generation and the bred dot per row', (await text('penTraits0')) === '▲★' && (await text('penGen0')) === '2' && !(await hidden('penGen0')) && (await has('penSwatch0', 'is-bred')) && (await text('penTraits1')) === '○' && (await hidden('penGen1')) && !(await has('penSwatch1', 'is-bred')));
  check('next foal fade odds 8% (a wild parent) and a running breed bar', (await text('penFade')) === '◐ 8%' && !(await hidden('penBreed')) && !(await has('penBar', 'is-off')) && (await ev(() => document.getElementById('penBarFill').style.getPropertyValue('--m'))) === '0.5');
  await setHunger(0, 0, 0);
  await waitGame(0.3);
  check('a hungry pen greys the bar', await has('penBar', 'is-off'));
  await startAt(GATE, { ranch: { slots: slots([3, 5]), genes: genes([G(0, 2, 1), G(0, 3, 1)]) } });
  const a = await text('penFade');
  await startAt(GATE, { ranch: { slots: slots([3, 5]), genes: genes([G(0, 20, 1), G(0, 20, 1)]) } });
  check('fade odds rise per generation (24%) and cap at 60%', a === '◐ 24%' && (await text('penFade')) === '◐ 60%', a);
  await startAt(INTAKE_AT, { ranch: { intake: [2, -1], genes: genes([]).map((g, i) => (i === 12 ? G(T.spike, 0, 0) : 0)) } });
  check('intake panel: trait marks, no breed row', (await text('penTraits0')) === '◆' && (await hidden('penBreed')));
  await startAt(POST, { posts: { held: [2, -1], genes: [G(0, 1, 1), 0] } });
  check('post panel: bred dot, no trait marks or breed row', (await has('penSwatch0', 'is-bred')) && (await hidden('penTraits0')) && (await hidden('penBreed')));
}

async function testCarry() {
  const g = G(T.spike | T.swirl, 2, 1);
  await startAt(FAR, { ranch: { slots: slots([4]), genes: genes([g]) } });
  await setHunger(0, 0, WARN + RATTLE - 0.2);
  await waitGame(1);
  const u = await ev(() => window.__game.unicorns());
  check('an escaped foal keeps its gene', u.length === 1 && u[0].gene === g && u[0].color === 4, JSON.stringify(u.map((x) => x.gene)));
  await startAt(POST, { cart: [{ color: 4, big: false, gene: g }] });
  await key(1);
  check('dropped at a post: the gene goes with it', (await ev(() => window.__game.posts())).genes[0] === g);
  await key(1);
  const s = await savedNow();
  check('fetched back into the cart: the gene goes with it', s.cart.length === 1 && s.cart[0].gene === g);
  await startAt(BARN, { cart: [{ color: 4, big: false, gene: g }] });
  await waitGame(0.3);
  const r = await ranch();
  check('unloaded at the barn: the gene goes into the pen', r.slots[0] === 4 && r.genes[0] === g);
}

async function testBounty() {
  // Pens and intake full, so the cart is not unloaded at the board (it stands at the barn).
  await startAt(BOARD, { ranch: { slots: slots([6, 6, 6, 6, 6, 6, 6, 6]), intake: [5, 5] }, cart: [{ color: 3, big: false, gene: G(0, 2, 1) }] });
  await ev(() => window.__game.setBounty(0, 3, 0, 400));
  await waitGame(0.1);
  check('a bred foal of the asked colour in the cart: None here', (await hunt()).cart === 1 && (await text('btnHarv0')) === 'None here' && (await has('btnHarv0', 'is-off')));
  await startAt(BOARD, { ranch: { slots: slots([3, 6]), genes: genes([G(0, 1, 1), 0]).map((v, i) => (i === 12 ? G(0, 1, 1) : v)), intake: [3, -1] } });
  await ev(() => window.__game.setBounty(0, 3, 0, 400));
  await waitGame(0.1);
  check('bred foals of the asked colour at the intake and in pens: None here', (await text('btnHarv0')) === 'None here');
  await startAt(BOARD, { ranch: { slots: slots([3, 3]), genes: genes([G(0, 1, 1), 0]) } });
  await ev(() => window.__game.setBounty(0, 3, 0, 400));
  await waitGame(0.1);
  await key(1);
  const r = await ranch();
  check('a hand-in takes the wild one and leaves the foal', r.slots[0] === 3 && bred(r.genes[0]) && r.slots[1] === -1 && (await ev(() => window.__game.bounty())).filled === 1, JSON.stringify(r.slots.slice(0, 2)));
}

async function testSave() {
  const g = G(T.hush | T.puff, 4, 1);
  await startAt(FAR, { ranch: { slots: slots([2, 2, 5, 1, 1, 1, 1, 1]), genes: genes([g, 0, G(T.fizz, 0, 0)]), intake: [1, -1] }, breed: { clock: [120, 30], hold: [null, [6, 1, G(0, 1, 1)]] }, harv: { rider: { color: 3, big: false, gene: g } } });
  const b = await breed();
  const r = await ranch();
  const h = await ev(() => window.__game.harv());
  check('version 9 save restores genes, clocks and a held foal', r.genes[0] === g && r.genes[2] === G(T.fizz, 0, 0) && near(b.clock[0], 120, 0.5) && b.holdColor[1] === 6 && b.holdBig[1] === 1 && b.held === 1 && h.color === 3, JSON.stringify({ g: r.genes.slice(0, 3), b }));
  const s = await ev(() => { localStorage.removeItem('prismatic-rancher.save'); dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('prismatic-rancher.save')); });
  check('a save keeps the rider, pen and held foal genes', !!s && !!s.harv && !!s.harv.rider && s.harv.rider.gene === g && (s.ranch.genes || [])[0] === g && !!s.breed && (s.breed.hold[1] || [])[2] === G(0, 1, 1));
  await startAt(FAR, { ranch: { slots: slots([2, 2, 2]), genes: genes([G(0, 0, 1), T.fizz | T.heat | T.spike | T.swirl, 1 << 20]) }, breed: { hold: [[3, 0, 0]] } });
  const bad = await ranch();
  check('bad saved genes read as plain wild; a held foal without the bred mark is dropped', bad.genes.slice(0, 3).join() === '0,0,0' && (await breed()).held === 0, JSON.stringify(bad.genes.slice(0, 3)));
  await startAt(FAR, { ranch: { slots: slots([2, 5]), res: [1, 2, 3] }, cart: [{ color: 1, big: true }] }, 8);
  const m = await ranch();
  const mb = await breed();
  check('version 8 save migrates: every unicorn wild with no traits, clocks at 0, resources kept', m.genes.every((x) => x === 0) && m.slots[1] === 5 && m.res.join() === '1,2,3' && mb.clock.every((c) => c < 0.5) && mb.held === 0, JSON.stringify({ g: m.genes, c: mb.clock }));
  await ev(() => window.__game.newRun());
  await waitGame(0.1);
  const f = await breed();
  check('new run: no foals, no held foals, clocks at 0', f.births === 0 && f.held === 0 && f.clock.every((c) => c < 0.2));
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testClock, testHunger, testHeld, testRoll, testWild, testRates, testYield, testPanel, testCarry, testBounty, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT breed ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
