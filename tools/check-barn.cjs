// Barn logic check (Batch 3a and 3a.1: pens, delivery into pens, the intake, harvester,
// pop tap, debris that carries the pay, resources, pickup posts that hold unicorns,
// action gating, yard clearance), laptop size. Waiting phases run fast (owner rule 12); steering and the
// sweet-zone tap run at 1x so polls from outside the page are fine enough.
// Usage: node tools/check-barn.cjs dist/index.html [testA,testB]
// Expected numbers are written here from the 3a assumptions and the 3a.1 owner grill
// (HANDOFF), not read from the game's CONFIG, so a changed formula fails until the check
// is updated on purpose.
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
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
const INTAKE_AT = { x: 4.6, z: 12 };
const PENS_START = 4;
// Pen slots 0 to 11 (6 pens can exist), intake slots 12 and 13; panel codes 0-5 pens, 6 intake, 7+ posts.
const INTAKE_SLOT = 12;
const OPEN_INTAKE = 6;
const OPEN_POST0 = 7;
// Yield per assumption 5 (fuel 2+s, steaks 4+2s, shrapnel 1+ceil(s/2), each step past 3 adds 2, 3 and 1 more (balance, item 379), big x2, hit x1.5).
function yields(color, big, hit) {
  const s = STEPS[color];
  const m = (big ? 2 : 1) * (hit ? 1.5 : 1);
  const more = Math.max(0, s - 3);
  return [Math.round((2 + s + 2 * more) * m), Math.round((4 + 2 * s + 3 * more) * m), Math.round((1 + Math.ceil(s / 2) + more) * m)];
}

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
// Start play at x,z through a version 5 save (migrated to the current version on load) with optional extra fields.
async function startAt(x, z, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [x, z, extra, version || 5]);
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
// Walks until within 0.6 m, or until blocked: no progress over 0.6 s of game time (rule 18:
// game time, not polls; a stalled page used to end the walk at once, batch 4a final run).
async function walkTo(x, z) {
  let best = Infinity;
  let still = 0;
  let lastT = -1;
  const t0 = Date.now();
  while (still < 0.6 && Date.now() - t0 < 120000) {
    const s = await ev(() => window.__game.state());
    const dx = x - s.x;
    const dz = z - s.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.6) break;
    if (lastT >= 0) still = d < best - 0.01 ? 0 : still + (s.t - lastT);
    lastT = s.t;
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
  // Fast until just before the mouth, then 1x, so the sweep is not half gone when polled.
  await fast(4);
  await until(() => { const h = window.__game.harv(); return h.phase === 2 || h.along > h.len - 0.4; }, null, 30000);
  await fast(1);
  await until(() => window.__game.harv().phase === 2, null, 30000);
  return (await now()) - t0;
}
const sum3 = (a, b) => a.map((v, i) => v + b[i]);
const total = (a) => a[0] + a[1] + a[2];
const posts = () => ev(() => window.__game.posts());
// Pay on the floor by resource, from the landed pieces.
async function floorPay() {
  const out = [0, 0, 0];
  for (const p of await ev(() => window.__game.debris())) out[p.kind] += p.amount;
  return out;
}
// Waits until every piece is on the floor, capped at 5 s of game time (rule 18: game time, not
// the old 3 s of wall time, which a slow page outran: then cleanDebris found no landed piece).
async function landed() {
  const t0 = await now();
  await until((t0) => (window.__game.harv().debris > 0 && window.__game.debris().length === window.__game.harv().debris) || window.__game.state().t > t0 + 5, t0, 120000);
  return ev(() => window.__game.harv().debris > 0 && window.__game.debris().length === window.__game.harv().debris);
}


async function testDeliverIntoPens() {
  await startAt(0, 20, { cart: [{ color: 2, big: false }, { color: 5, big: true }] });
  await walkTo(0, 10);
  const r = await ranch();
  const h = await hunt();
  check('barn unloads the cart into pen slots in order', r.slots[0] === 2 && r.slots[1] === 5 && r.big[1] === 1 && r.slots[2] === -1 && h.cart === 0 && r.penned === 2, JSON.stringify({ slots: r.slots.slice(0, 4), cart: h.cart }));
  check('4 pens at the start, panel closed away from the gates', r.pens === PENS_START && r.open === -1 && await hidden('penPanel'), 'pens ' + r.pens);
}

async function testIntake() {
  const full = { slots: [0, 1, 2, 3, 4, 5, 6, 7] };
  await startAt(0, 20, { cart: [{ color: 4, big: false }, { color: 6, big: true }], ranch: full });
  await walkTo(0, 10);
  const r = await ranch();
  const h = await hunt();
  check('pens full: catches wait at the intake, cart empties', h.cart === 0 && r.slots[INTAKE_SLOT] === 4 && r.slots[INTAKE_SLOT + 1] === 6 && r.big[INTAKE_SLOT + 1] === 1 && r.slots.slice(0, 8).join() === '0,1,2,3,4,5,6,7' && h.delivered === 2, JSON.stringify({ cart: h.cart, intake: r.slots.slice(12) }));
  await fast(8);
  await waitGame(20);
  await fast(1);
  const r2 = await ranch();
  check('an intake unicorn never pops on its own (20 s)', r2.slots[INTAKE_SLOT] === 4 && r2.slots[INTAKE_SLOT + 1] === 6 && (await harv()).phase === IDLE && r2.harvests === 0);
  await startAt(0, 20, { cart: [{ color: 9, big: false }], ranch: Object.assign({ intake: [1, 2] }, full) });
  await walkTo(0, 10);
  const h3 = await hunt();
  const icon = await ev(() => { const e = document.getElementById('penFull'); return { hidden: e.classList.contains('is-hidden'), text: e.textContent, label: e.getAttribute('aria-label'), inCart: e.previousElementSibling && e.previousElementSibling.id === 'cart' }; });
  check('pens and intake full: the catch stays in the cart', h3.cart === 1 && h3.delivered === 0);
  check('pens-full icon on the cart counter, wordless, labelled for screen readers', !icon.hidden && icon.text === '' && icon.label === 'Pens full' && icon.inCart, JSON.stringify(icon));
  await startAt(INTAKE_AT.x, INTAKE_AT.z + 0.6, { ranch: { intake: [5, -1] } });
  const r4 = await ranch();
  check('intake panel opens at the intake, no mode switch', r4.open === OPEN_INTAKE && !(await hidden('penPanel')) && (await text('penHead')) === 'Intake' && (await hidden('penModes')) && (await text('btnHarv0')) === 'Harvest' && (await text('btnHarv1')) === 'Empty', 'open ' + r4.open);
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  const h4 = await harv();
  check('key 1 at the intake sends it to the conveyor', h4.phase === RIDE && h4.color === 5 && (await ranch()).slots[INTAKE_SLOT] === -1);
}

// One run through the whole harvest path; the later steps build on the earlier ones.
async function testHarvestPath() {
  await startAt(GATE.x, GATE.z + 0.6, { ranch: { slots: [3, 4, 0, 1] } });
  const r0 = await ranch();
  check('pen panel opens at the pen gate with the mode switch', r0.open === 0 && !(await hidden('penPanel')) && !(await hidden('penModes')) && (await text('btnHarv0')) === 'Harvest');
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
  await landed();
  const h3 = await harv();
  const r3 = await ranch();
  const want3 = yields(3, false, true);
  check('tap in the sweet zone pops; the bonus yield rides on the debris, nothing banked yet', h3.grade === 2 && r3.res.join() === '0,0,0' && r3.harvests === 1 && h3.owed === total(want3) && (await floorPay()).join() === want3.join(), JSON.stringify({ grade: h3.grade, res: r3.res, owed: h3.owed, want: want3 }));
  check('pop spills 6 + step debris and slows the conveyor', h3.debris === 6 + STEPS[3] && Math.abs(h3.speed - (1 - 0.06 * h3.debris)) < 1e-6, JSON.stringify({ debris: h3.debris, speed: h3.speed }));
  check('the action button is the pop tap only while the bar sweeps', !(await ev(() => document.getElementById('btnAct').classList.contains('is-pop'))));
  await ev(() => window.__game.send(1));
  const slow = await rideTime();
  await fast(4);
  await until(() => window.__game.harv().phase === 0, null, 10000);
  await fast(1);
  await landed();
  const want5 = sum3(want3, yields(4, false, false));
  check('later harvests pop on their own after one sweep, no bonus; pay on the floor', (await harv()).grade === 0 && (await floorPay()).join() === want5.join() && (await ranch()).res.join() === '0,0,0', JSON.stringify({ pay: await floorPay(), want: want5 }));
  await cleanDebris();
  const h6 = await harv();
  const r6 = await ranch();
  check('collecting every piece banks the whole pay; full speed again', h6.debris === 0 && h6.speed === 1 && h6.owed === 0 && h6.collected === 6 + STEPS[3] + 6 + STEPS[4] && r6.res.join() === want5.join(), JSON.stringify({ debris: h6.debris, collected: h6.collected, res: r6.res, want: want5 }));
  check('HUD shows the three resources', [await text('resFuel'), await text('resSteaks'), await text('resShrap')].join() === want5.join());
  const saved5 = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('a clean floor saves the banked pay once', !!saved5 && saved5.ranch.res.join() === want5.join() && saved5.harv.debris === 0, JSON.stringify(saved5.ranch.res));
  await walkTo(14, 7);
  await ev(() => window.__game.send(2));
  const tSend = await now();
  await waitGame(0.1);
  const nets1 = (await hunt()).nets;
  await ev(() => window.__game.action(1));
  await waitGame(0.2);
  const h7 = await harv();
  check('in reach while the unicorn rides (no sweep), the action fires a net', h7.phase === RIDE && h7.inReach && (await hunt()).nets === nets1 - 1, JSON.stringify({ phase: h7.phase, inReach: h7.inReach, nets: (await hunt()).nets, was: nets1 }));
  // Ride time from the send (the net shot above happens during the ride).
  await rideTime();
  const clean = (await now()) - tSend;
  const len = (await harv()).len;
  check('clean ride takes length / speed; with debris it took over 2x', Math.abs(clean - len / 1.7) < 0.4 && slow > 2 * clean, JSON.stringify({ clean: clean.toFixed(2), slow: slow.toFixed(2) }));
  await until(() => window.__game.harv().mark < 0.3, null, 3000);
  await ev(() => window.__game.action(1));
  await until(() => window.__game.harv().phase === 0, null, 3000);
  await landed();
  const want7 = yields(0, false, false);
  const h8 = await harv();
  check('tap outside the sweet zone pops with the plain yield', h8.grade === 1 && (await floorPay()).join() === want7.join(), JSON.stringify({ grade: h8.grade, mark: h8.mark, inReach: h8.inReach, pay: await floorPay(), want: want7 }));
  await cleanDebris();
  check('that pay banks on pickup too', (await ranch()).res.join() === sum3(want5, want7).join());
}

async function cleanDebris() {
  // Round the harvester first: a piece straight behind it left the walk pressed against its side.
  await walkTo(21, 8);
  for (let k = 0; k < 60; k++) {
    if ((await ev(() => window.__game.harv().debris)) === 0) break;
    const spots = await ev(() => window.__game.debris());
    // Pieces still in flight: wait for them on game time, never end the walk early.
    if (spots.length === 0) {
      await waitGame(0.2);
      continue;
    }
    await walkTo(spots[0].x, spots[0].z - 1);
  }
  const t0 = await now();
  await until((t0) => window.__game.harv().debris === 0 || window.__game.state().t > t0 + 1, t0, 60000);
}

// 28 pieces already down (saved, no pay); a gold unicorn spills 17: 2 fit, the rest bank at once.
async function testPoolOverflow() {
  await startAt(14, 7, { ranch: { harvests: 1 }, harv: { rider: { color: 11, big: false }, debris: 28 } });
  await fast(8);
  await until(() => window.__game.harv().pops > 0, null, 20000);
  await fast(1);
  const h = await harv();
  const r = await ranch();
  const want = yields(11, false, false);
  check('pieces past the 30 pool bank at once, never lost', h.debris === 30 && h.overflow > 0 && total(r.res) === h.overflow && total(r.res) + h.owed === total(want), JSON.stringify({ debris: h.debris, overflow: h.overflow, res: r.res, owed: h.owed, want }));
}

async function testPosts() {
  await startAt(0, -97.5, { cart: [{ color: 2, big: false }, { color: 7, big: true }] });
  const r = await ranch();
  check('post panel opens at a post, no mode switch', r.open === OPEN_POST0 && (await text('penHead')) === 'Post 1' && (await hidden('penModes')) && (await text('btnHarv0')) === 'Drop', 'open ' + r.open);
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  await page.keyboard.press('Digit2');
  await waitGame(0.1);
  const p = await posts();
  check('drop-off: newest cart catch first, cart empties', p.held[0] === 7 && p.big[0] === 1 && p.held[1] === 2 && (await hunt()).cart === 0 && (await text('btnHarv0')) === 'Fetch', JSON.stringify(p.held.slice(0, 2)));
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('a drop-off saves the post', !!saved && !!saved.posts && saved.v === SAVE_V && saved.posts.held[0] === 7 && saved.posts.held[1] === 2 && saved.cart.length === 0);
  await collectViolations();
  await ev(() => window.__game.continueRun());
  await waitGame(0.1);
  check('held unicorns are still there after a reload', (await posts()).held.slice(0, 2).join() === '7,2');
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  const h = await hunt();
  check('fetch: the held unicorn goes into the cart', h.cart === 1 && (await posts()).held[0] === -1);
  await startAt(0, -97.5, { cart: [{ color: 0, big: false }, { color: 1, big: false }], posts: { held: [3, -1] } });
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  check('cart full: fetch refused, shown as Cart full', (await posts()).held[0] === 3 && (await hunt()).cart === 2 && (await text('btnHarv0')) === 'Cart full');
}

async function testSaveLoad() {
  await startAt(0, 20, { ranch: { pens: 5, slots: [6, -1, -1, 2], big: [0, 0, 0, 1], intake: [3, -1], res: [5, 6, 7], harvests: 2 }, harv: { rider: { color: 2, big: true }, debris: 3, pay: [0, 4, 1, 5, 2, 6] }, posts: { held: [1, -1, -1, 4], big: [0, 0, 0, 1] } });
  const r = await ranch();
  const h = await harv();
  const p = await posts();
  check('version 5 save restores pens, intake, resources, rider, debris pay and posts', r.pens === 5 && r.slots.slice(0, 4).join() === '6,-1,-1,2' && r.big[3] === 1 && r.slots[INTAKE_SLOT] === 3 && r.res.join() === '5,6,7' && r.harvests === 2 && h.phase === RIDE && h.color === 2 && h.big === 1 && h.debris === 3 && h.owed === 15 && (await floorPay()).join() === '4,5,6' && Math.abs(h.speed - 0.82) < 1e-6 && p.held.slice(0, 4).join() === '1,-1,-1,4' && p.big[3] === 1, JSON.stringify({ r, h, p }));
  await walkTo(0, 10);
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('entering the barn writes them all', saved.v === SAVE_V && saved.ranch.res.join() === '5,6,7' && saved.ranch.slots.slice(0, 4).join() === '6,-1,-1,2' && saved.ranch.intake[0] === 3 && saved.harv.rider.color === 2 && saved.harv.debris === 3 && saved.harv.pay.join() === '0,4,1,5,2,6' && saved.posts.held.slice(0, 4).join() === '1,-1,-1,4');
  await startAt(0, 20, { ranch: { pens: 2, slots: [1, -1, -1, 4], res: [1, 2, 3], harvests: 1 }, harv: { debris: 2 }, nets: 4 }, 4);
  const r4 = await ranch();
  const h4 = await harv();
  check('version 4 save migrates: 4 pens, catches kept, old debris carries no pay', r4.pens === PENS_START && r4.slots.slice(0, 4).join() === '1,-1,-1,4' && r4.res.join() === '1,2,3' && h4.debris === 2 && h4.owed === 0 && (await posts()).held.every((c) => c === -1) && (await hunt()).nets === 4, JSON.stringify({ pens: r4.pens, owed: h4.owed }));
  await startAt(40, 0, { nets: 5, pips: 2, bait: 1 }, 3);
  const r3 = await ranch();
  const h3 = await harv();
  check('version 3 save migrates: 4 empty pens, no resources, conveyor idle', r3.pens === PENS_START && r3.slots.every((c) => c === -1) && r3.res.join() === '0,0,0' && h3.phase === IDLE && h3.debris === 0 && (await hunt()).nets === 5);
}

async function testModesAndPointer() {
  await startAt(GATE.x, GATE.z + 0.6, { ranch: { slots: [1, -1] } });
  // Batch 4a opened tap and trim (changed on purpose): a tap picks the mode, Breed goes back.
  await page.click('#btnModeTap');
  await page.click('#btnModeTrim');
  await waitGame(0.1);
  const open = await ev(() => document.getElementById('btnModeTap').getAttribute('aria-disabled'));
  const r = await ranch();
  const trim = r.modes[0] === 2 && await ev(() => document.getElementById('btnModeTrim').classList.contains('is-active'));
  await page.click('#btnModeBreed');
  await waitGame(0.1);
  check('tap and trim are open: tapping them sets the mode; Breed switches back', trim && open === 'false' && (await ranch()).modes[0] === 0);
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

// Owner grill 2026-12-07 22:00: props 14 m and spawns 24 m from the barn centre; props on
// the yard skipped, spawns inside it pushed out.
async function testClearance() {
  await startAt(0, 9);
  const y = await ev(() => window.__game.yard());
  const hits = await ev(() => window.__game.propHits());
  const dist = hits.map((h) => Math.hypot(h.x, h.z));
  const inYard = hits.filter((h) => h.x > y.x0 && h.x < y.x1 && h.z > y.z0 && h.z < y.z1);
  check('no prop within 14 m of the barn or on the yard', hits.length > 0 && Math.min(...dist) > 14 && inYard.length === 0, JSON.stringify({ n: hits.length, min: Math.min(...dist).toFixed(1), inYard: inYard.length }));
  check('props are back closer than the 3a 30 m (some at 14 to 30 m off the yard)', dist.some((d) => d < 30), 'nearest ' + Math.min(...dist).toFixed(1));
  const covers = y.x0 <= -5 && y.x1 >= 26 + 5.5 * 2 + 2.3 && y.z0 <= -3.7 && y.z1 >= 15.5;
  const a = await ev(() => window.__game.yardPush(30, 5));
  const b = await ev(() => window.__game.yardPush(40, 30));
  check('the yard covers barn, all 6 pens and the spill area; a spawn inside is pushed out, outside is left', covers && !(a.x > y.x0 && a.x < y.x1 && a.z > y.z0 && a.z < y.z1) && b.x === 40 && b.z === 30, JSON.stringify({ y, a }));
}

async function testNewRun() {
  await startAt(0, 20, { ranch: { slots: [1, 2], intake: [3, -1], res: [3, 3, 3], harvests: 1 }, harv: { debris: 4, rider: { color: 0, big: false } }, posts: { held: [1, 1] } });
  await collectViolations();
  await ev(() => window.__game.newRun());
  await waitGame(0.1);
  const r = await ranch();
  const h = await harv();
  check('new run clears pens, intake, resources, conveyor, debris and posts', r.slots.every((c) => c === -1) && r.res.join() === '0,0,0' && r.harvests === 0 && h.phase === IDLE && h.debris === 0 && h.owed === 0 && (await ev(() => window.__game.debris())).length === 0 && (await posts()).held.every((c) => c === -1));
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // PR_THROTTLE=n slows the page's CPU n times (Chrome DevTools), to prove the checks wait on
  // game time, not wall time (rule 18; batch 4a's barn failures).
  const throttle = Number(process.env.PR_THROTTLE || 0);
  if (throttle > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testDeliverIntoPens, testIntake, testHarvestPath, testPoolOverflow, testPosts, testSaveLoad, testModesAndPointer, testCollision, testClearance, testNewRun]) if (!only || only.includes(t.name)) await t();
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
