// Barn logic check (Batch 3a: pens, delivery into pens, harvester, pop tap, debris,
// resources), laptop size. Waiting phases run fast (owner rule 12); steering and the
// sweet-zone tap run at 1x so polls from outside the page are fine enough.
// Usage: node tools/check-barn.cjs dist/index.html [testA,testB]
// Expected numbers are written here from the 3a assumptions (HANDOFF), not read from
// the game's CONFIG, so a changed formula fails until the check is updated on purpose.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const IDLE = 0;
const RIDE = 1;
const TAP = 2;
const STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 10, 11];
const GATE = { x: 9.5, z: 1.9 };
const HARV = { x: 16, z: 12 };
// Yield per assumption 5 (fuel 2+s, steaks 4+2s, shrapnel 1+ceil(s/2), big x2, hit x1.5).
function yields(color, big, hit) {
  const s = STEPS[color];
  const m = (big ? 2 : 1) * (hit ? 1.5 : 1);
  return [Math.round((2 + s) * m), Math.round((4 + 2 * s) * m), Math.round((1 + Math.ceil(s / 2)) * m)];
}

const ev = (fn, arg) => page.evaluate(fn, arg);
async function until(cond, arg, capMs) {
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
// Start play at x,z through a version 4 save with optional extra fields.
async function startAt(x, z, extra) {
  await collectViolations();
  await ev(([x, z, extra]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v: 4, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [x, z, extra]);
  await waitGame(0.1);
}
const fast = (n) => ev((n) => window.__game.fast(n), n);
const now = async () => (await ev(() => window.__game.state())).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 15000);
}
const ranch = () => ev(() => window.__game.ranch());
const harv = () => ev(() => window.__game.harv());
const hunt = () => ev(() => window.__game.hunt());
const hidden = (id) => ev((id) => document.getElementById(id).classList.contains('is-hidden'), id);
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
// Walks until within 0.6 m, or until blocked (no progress for 20 polls).
async function walkTo(x, z) {
  let best = Infinity;
  let still = 0;
  for (let k = 0; k < 500 && still < 20; k++) {
    const s = await ev(() => window.__game.state());
    const dx = x - s.x;
    const dz = z - s.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.6) break;
    still = d < best - 0.01 ? 0 : still + 1;
    best = Math.min(best, d);
    await ev(([a, b]) => window.__game.bot(a, b, false), [dx / d, dz / d]);
    await page.waitForTimeout(30);
  }
  await ev(() => window.__game.botOff());
  await waitGame(0.1);
}
// Game seconds until the rider reaches the mouth.
async function rideTime() {
  const t0 = await now();
  await fast(4);
  await until(() => window.__game.harv().phase === 2, null, 30000);
  await fast(1);
  return (await now()) - t0;
}
const sum3 = (a, b) => a.map((v, i) => v + b[i]);

async function testDeliverIntoPens() {
  await startAt(0, 20, { cart: [{ color: 2, big: false }, { color: 5, big: true }] });
  await walkTo(0, 10);
  const r = await ranch();
  const h = await hunt();
  check('barn unloads the cart into pen slots in order', r.slots[0] === 2 && r.slots[1] === 5 && r.big[1] === 1 && r.slots[2] === -1 && h.cart === 0 && r.penned === 2, JSON.stringify({ slots: r.slots.slice(0, 4), cart: h.cart }));
  check('2 pens at the start, panel closed away from the gates', r.pens === 2 && r.open === -1 && await hidden('penPanel'));
}

async function testPensFull() {
  await startAt(0, 20, { cart: [{ color: 4, big: false }, { color: 6, big: false }], ranch: { slots: [0, 1, 2, 3] } });
  await walkTo(0, 10);
  const r = await ranch();
  const h = await hunt();
  check('full pens: catches stay in the cart, pens unchanged', h.cart === 2 && r.slots.slice(0, 4).join() === '0,1,2,3' && h.delivered === 0, JSON.stringify({ cart: h.cart, slots: r.slots.slice(0, 4) }));
  check('"Pens full" note shows while catches wait', !(await hidden('penFull')) && (await text('penFull')) === 'Pens full');
}

// One run through the whole harvest path; the later steps build on the earlier ones.
async function testHarvestPath() {
  await startAt(GATE.x, GATE.z + 0.6, { ranch: { slots: [3, 4, 0, 1] } });
  const r0 = await ranch();
  check('pen panel opens at the pen gate', r0.open === 0 && !(await hidden('penPanel')) && (await text('btnHarv0')) === 'Harvest');
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  const h1 = await harv();
  const r1 = await ranch();
  check('key 1 sends slot 1 to the conveyor', h1.phase === RIDE && h1.color === 3 && r1.slots[0] === -1, JSON.stringify({ phase: h1.phase, slot0: r1.slots[0] }));
  await page.keyboard.press('Digit2');
  await waitGame(0.1);
  const r2 = await ranch();
  check('a second send while the conveyor is busy is refused', r2.slots[1] === 4 && (await harv()).color === 3 && (await text('btnHarv1')) === 'Busy');
  // Out of the barn's refill radius and out of pop reach.
  await walkTo(2, 13.5);
  await rideTime();
  check('pop-tap bar shows at the mouth', !(await hidden('pop')));
  const nets0 = (await hunt()).nets;
  await ev(() => window.__game.action(1));
  await waitGame(0.2);
  const h2 = await harv();
  check('out of reach the action fires a net, no pop', h2.phase === TAP && !h2.inReach && (await hunt()).nets === nets0 - 1, JSON.stringify({ phase: h2.phase, inReach: h2.inReach }));
  await fast(8);
  await waitGame(4);
  await fast(1);
  check('the first harvest ever waits for a tap (3 sweeps passed)', (await harv()).phase === TAP);
  await walkTo(10, 8);
  check('in reach the action button turns into the pop tap', await ev(() => document.getElementById('btnAct').classList.contains('is-pop')));
  await until(() => { const m = window.__game.harv().mark; return m > 0.64 && m < 0.74; }, null, 5000);
  await ev(() => window.__game.action(1));
  await until(() => window.__game.harv().phase === 0, null, 3000);
  const h3 = await harv();
  const r3 = await ranch();
  const want3 = yields(3, false, true);
  check('tap in the sweet zone pops with the bonus yield', h3.grade === 2 && r3.res.join() === want3.join() && r3.harvests === 1, JSON.stringify({ grade: h3.grade, res: r3.res, want: want3 }));
  check('HUD shows the three resources', [await text('resFuel'), await text('resSteaks'), await text('resShrap')].join() === want3.join());
  await until(() => window.__game.harv().debris > 0 && window.__game.debris().length === window.__game.harv().debris, null, 3000);
  const h4 = await harv();
  check('pop spills 6 + step debris and slows the conveyor', h4.debris === 6 + STEPS[3] && Math.abs(h4.speed - (1 - 0.06 * h4.debris)) < 1e-6, JSON.stringify({ debris: h4.debris, speed: h4.speed }));
  await ev(() => window.__game.send(1));
  const slow = await rideTime();
  await fast(4);
  await until(() => window.__game.harv().phase === 0, null, 10000);
  await fast(1);
  const r5 = await ranch();
  const want5 = sum3(want3, yields(4, false, false));
  check('later harvests pop on their own after one sweep, no bonus', (await harv()).grade === 0 && r5.res.join() === want5.join(), JSON.stringify({ res: r5.res, want: want5 }));
  await cleanDebris();
  const h6 = await harv();
  check('walking through the debris collects every piece; full speed again', h6.debris === 0 && h6.speed === 1 && h6.collected === 6 + STEPS[3] + 6 + STEPS[4], JSON.stringify({ debris: h6.debris, collected: h6.collected }));
  await walkTo(14, 7);
  await ev(() => window.__game.send(2));
  const clean = await rideTime();
  const len = (await harv()).len;
  check('clean ride takes length / speed; with debris it took over 2x', Math.abs(clean - len / 1.7) < 0.4 && slow > 2 * clean, JSON.stringify({ clean: clean.toFixed(2), slow: slow.toFixed(2) }));
  await until(() => window.__game.harv().mark < 0.3, null, 3000);
  await ev(() => window.__game.action(1));
  await until(() => window.__game.harv().phase === 0, null, 3000);
  const want7 = sum3(want5, yields(0, false, false));
  check('tap outside the sweet zone pops with the plain yield', (await harv()).grade === 1 && (await ranch()).res.join() === want7.join(), JSON.stringify({ res: (await ranch()).res, want: want7 }));
}

async function cleanDebris() {
  for (let k = 0; k < 40; k++) {
    const spots = await ev(() => window.__game.debris());
    if (spots.length === 0) break;
    await walkTo(spots[0].x, spots[0].z - 1);
  }
  await until(() => window.__game.harv().debris === 0, null, 3000);
}

async function testSaveLoad() {
  await startAt(0, 20, { ranch: { pens: 2, slots: [6, -1, -1, 2], big: [0, 0, 0, 1], res: [5, 6, 7], harvests: 2 }, harv: { rider: { color: 2, big: true }, debris: 5 } });
  const r = await ranch();
  const h = await harv();
  check('version 4 save restores pens, resources, rider and debris', r.slots.slice(0, 4).join() === '6,-1,-1,2' && r.big[3] === 1 && r.res.join() === '5,6,7' && r.harvests === 2 && h.phase === RIDE && h.color === 2 && h.big === 1 && h.debris === 5 && Math.abs(h.speed - 0.7) < 1e-6, JSON.stringify({ r, h }));
  await walkTo(0, 10);
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('entering the barn writes pens, resources, rider and debris', saved.v === 4 && saved.ranch.res.join() === '5,6,7' && saved.ranch.slots.slice(0, 4).join() === '6,-1,-1,2' && saved.harv.rider.color === 2 && saved.harv.debris === 5);
  await collectViolations();
  await ev(() => { localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: 3, x: 40, z: 0, nets: 5, pips: 2, bait: 1 })); window.__game.continueRun(); });
  await waitGame(0.1);
  const r3 = await ranch();
  const h3 = await harv();
  check('version 3 save migrates: 2 empty pens, no resources, conveyor idle', r3.pens === 2 && r3.slots.every((c) => c === -1) && r3.res.join() === '0,0,0' && h3.phase === IDLE && h3.debris === 0 && (await hunt()).nets === 5);
}

async function testModesAndPointer() {
  await startAt(GATE.x, GATE.z + 0.6, { ranch: { slots: [1, -1] } });
  // force: Playwright refuses aria-disabled buttons, but a player can still tap them.
  await page.click('#btnModeTap', { force: true });
  await page.click('#btnModeTrim', { force: true });
  await waitGame(0.1);
  const locked = await ev(() => document.getElementById('btnModeTap').getAttribute('aria-disabled'));
  const r = await ranch();
  check('tap and trim are locked; the pen stays in breed', r.modes[0] === 0 && locked === 'true' && await ev(() => document.getElementById('btnModeBreed').classList.contains('is-active')));
  await page.click('#btnHarv0');
  await waitGame(0.1);
  check('tapping Harvest on the panel sends that unicorn', (await harv()).phase === RIDE && (await ranch()).slots[0] === -1);
}

async function testCollision() {
  await startAt(GATE.x, GATE.z + 0.6);
  await walkTo(GATE.x, -1.5);
  const s = await ev(() => window.__game.state());
  check('the pen fence stops the player', s.z >= 0.7 + 0.45 - 0.05, 'z ' + s.z.toFixed(2));
  await startAt(HARV.x, 20);
  await walkTo(HARV.x, 12);
  const s2 = await ev(() => window.__game.state());
  check('the harvester body stops the player', s2.z >= 14 + 0.45 - 0.05, 'z ' + s2.z.toFixed(2));
}

async function testNewRun() {
  await startAt(0, 20, { ranch: { slots: [1, 2], res: [3, 3, 3], harvests: 1 }, harv: { debris: 4, rider: { color: 0, big: false } } });
  await collectViolations();
  await ev(() => window.__game.newRun());
  await waitGame(0.1);
  const r = await ranch();
  const h = await harv();
  check('new run clears pens, resources, conveyor and debris', r.slots.every((c) => c === -1) && r.res.join() === '0,0,0' && r.harvests === 0 && h.phase === IDLE && h.debris === 0 && (await ev(() => window.__game.debris())).length === 0);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testDeliverIntoPens, testPensFull, testHarvestPath, testSaveLoad, testModesAndPointer, testCollision, testNewRun]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await startAt(0, 40);
  await ev(() => window.__game.breakRanch());
  check('ranch invariant monitor fires on a planted fault', await until(() => window.__game.violations().length > 0, null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT barn ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
