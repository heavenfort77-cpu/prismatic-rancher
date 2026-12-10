// Bounty board check (Batch 3b.3): panel, fresh board, hand-in from a pen, the intake and the
// cart, big pay, None here, the ending tell, closing and refilling, pause, save v8 round trip,
// v7 migration and a new run. Every step runs under the invariant monitor.
// Usage: node tools/check-bounty.cjs dist/index.html [testA,testB]
// Expected values come from the stated 3b.3 assumptions (HANDOFF, GDD 14), not from CONFIG:
// 3 rows; Fuel pays 6 + 5 per rarity step, Shrapnel 3 + 2 per step, big x2, never steaks;
// open 480 s, blinking the last 60 s, an empty row refills after 90 s.
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const BOARD = { x: -7.5, z: 6.6 };
// 5a.1 and 5b.1: the cavern and volcano posts moved the board's panel code from 11 to 13.
const OPEN_BOARD = 13;
const STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 10, 11];
const fuelPay = (c) => 6 + 5 * STEPS[c];
const shrapPay = (c) => 3 + 2 * STEPS[c];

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
async function startAt(x, z, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [x, z, extra, version || 8]);
  await waitGame(0.1);
}
const now = async () => (await ev(() => window.__game.state())).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 60000);
}
const board = () => ev(() => window.__game.bounty());
const ranch = () => ev(() => window.__game.ranch());
const hunt = () => ev(() => window.__game.hunt());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const hidden = (sel) => ev((sel) => document.querySelector(sel).classList.contains('is-hidden'), sel);
const key = async (k) => { await page.keyboard.press('Digit' + k); await waitGame(0.15); };
const setRow = async (k, c, kind, left) => { await ev(([k, c, kind, left]) => window.__game.setBounty(k, c, kind, left), [k, c, kind, left]); await waitGame(0.05); };
const savedNow = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));

async function testPanel() {
  await startAt(BOARD.x, BOARD.z, {});
  const r = await ranch();
  const b = await board();
  check('board panel opens at the board: 3 rows with pay swatches, no mode switch', r.open === OPEN_BOARD && !(await hidden('#penPanel')) && (await text('penHead')) === 'Bounties' && (await hidden('#penModes')) && !(await hidden('#penRow2')) && !(await hidden('#penPay0')) && !(await hidden('#penPay2')), 'open ' + r.open);
  const open = b.color.filter((c) => c >= 0);
  check('a fresh board has 3 open bounties in 3 different colours', open.length === 3 && new Set(open).size === 3, JSON.stringify(b.color));
  const pays = b.color.every((c, k) => (b.kind[k] === 0 ? b.pay[k] === fuelPay(c) : b.kind[k] === 2 && b.pay[k] === shrapPay(c)));
  check('each pays Fuel 6+5/step or Shrapnel 3+2/step, never steaks', pays, JSON.stringify({ kind: b.kind, pay: b.pay }));
  check('rows show the pay and None here with nothing to hand in', (await text('penPay0')) === String(b.pay[0]) && (await text('btnHarv0')) === 'None here' && (await has('btnHarv0', 'is-off')));
  await startAt(9.5, 2.5, { ranch: { slots: [3, -1] } });
  check('pay swatches hide at a pen panel', (await hidden('#penPay0')) && (await hidden('#penRow2')));
}

async function testPen() {
  await startAt(BOARD.x, BOARD.z, { ranch: { slots: [1, 3, 3, -1], res: [1, 1, 1] } });
  await setRow(0, 3, 0, 400);
  check('a matching pen unicorn: Hand in', (await text('btnHarv0')) === 'Hand in' && !(await has('btnHarv0', 'is-off')));
  await key(1);
  const r = await ranch();
  const b = await board();
  check('hand-in from a pen: one green taken, Fuel +26', r.slots.slice(0, 4).join() === '1,-1,3,-1' && r.res.join() === '27,1,1' && b.paid.join() === '26,0,0', JSON.stringify({ slots: r.slots.slice(0, 4), res: r.res }));
  check('the row empties (Soon) and its Company notice card shows', b.color[0] === -1 && (await text('btnHarv0')) === 'Soon' && !(await hidden('#notice')) && (await text('notice')).startsWith('Bounty filled'));
  const s = await savedNow();
  check('a hand-in saves the board and the pen', !!s && s.v === SAVE_V && !!s.bounty && s.bounty.rows[0][0] === -1 && s.ranch.slots[1] === -1 && s.ranch.res[0] === 27);
  await waitGame(3.2);
  check('the notice card goes after 3 s', await hidden('#notice'));
}

async function testIntakeBig() {
  await startAt(BOARD.x, BOARD.z, { ranch: { slots: [5, -1], intake: [5, -1], intakeBig: [1, 0], res: [0, 0, 0] } });
  await setRow(1, 5, 2, 400);
  await key(2);
  const r = await ranch();
  check('the intake goes first; a big one pays double Shrapnel (30)', r.slots[12] === -1 && r.slots[0] === 5 && r.res.join() === '0,0,30', JSON.stringify({ intake: r.slots.slice(12), res: r.res }));
}

async function testCart() {
  const full = { pens: 4, slots: [0, 1, 0, 1, 0, 1, 0, 1], intake: [0, 1], res: [0, 0, 0] };
  await startAt(BOARD.x, BOARD.z, { ranch: full, cart: [{ color: 4, big: false }, { color: 6, big: true }] });
  check('with pens and intake full the catches stay in the cart', (await hunt()).cart === 2);
  await setRow(2, 6, 0, 400);
  await key(3);
  const h = await hunt();
  const r = await ranch();
  check('hand-in from the cart: the big violet, Fuel +82, the other stays', h.cart === 1 && r.res.join() === '82,0,0' && (await savedNow()).cart.map((c) => c.color).join() === '4', JSON.stringify({ cart: h.cart, res: r.res }));
  await setRow(0, 9, 2, 400);
  await key(1);
  check('no match: nothing taken, nothing paid', (await hunt()).cart === 1 && (await ranch()).res.join() === '82,0,0' && (await board()).color[0] === 9);
}

async function testClock() {
  await startAt(BOARD.x, BOARD.z, {});
  await setRow(0, 2, 0, 100);
  check('more than 60 s left: no blink', !(await has('penSwatch0', 'is-ending')));
  await setRow(0, 2, 0, 50);
  check('the last 60 s: the swatch blinks (the tell)', await has('penSwatch0', 'is-ending'));
  await setRow(0, 2, 0, 0.5);
  await waitGame(0.8);
  const b = await board();
  check('it closes when its time runs out, waiting 90 s to refill', b.color[0] === -1 && b.wait[0] > 89 && b.wait[0] <= 90 && !(await has('penSwatch0', 'is-ending')), JSON.stringify({ c: b.color[0], w: b.wait[0] }));
  await setRow(1, 7, 0, 400);
  await setRow(2, 9, 2, 400);
  await setRow(0, -1, 0, 0.5);
  await waitGame(0.8);
  const n = await board();
  check('an empty row refills with a new colour not already open', n.color[0] >= 0 && n.color[0] !== 7 && n.color[0] !== 9 && Math.abs(n.left[0] - 480) < 1, JSON.stringify(n.color));
  await setRow(0, 2, 0, 300);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const a = (await board()).left[0];
  await page.waitForTimeout(2000);
  const c = (await board()).left[0];
  const scene = await ev(() => window.__game.scene());
  await page.keyboard.press('Escape');
  check('the board clock stops while paused', scene === 'pause' && a === c, JSON.stringify({ a, c, scene }));
}

async function testSave() {
  await startAt(0, 20, { ranch: { res: [1, 2, 3] }, bounty: { rows: [[4, 2, 13, 200, 0], [-1, 0, 0, 0, 30], [10, 0, 56, 50, 0]] } });
  const b = await board();
  check('version 8 save restores every row and clock', b.color.join() === '4,-1,10' && b.kind.join() === '2,0,0' && b.pay[0] === 13 && b.pay[2] === 56 && Math.abs(b.left[0] - 200) < 0.5 && Math.abs(b.wait[1] - 30) < 0.5 && Math.abs(b.left[2] - 50) < 0.5, JSON.stringify(b));
  await startAt(0, 20, { ranch: { res: [1, 2, 3] }, bounty: { rows: [[4, 1, 6, 200, 0], [3, 0, 999, 200, 0], [3, 0, 12, 200, 0]] } });
  const bad = await board();
  check('a saved row paying steaks or a wrong amount is replaced', bad.kind[0] !== 1 && bad.color.every((c) => c >= 0) && bad.paid.join() === '0,0,0', JSON.stringify(bad));
  await startAt(0, 20, { bounty: { rows: [[5, 0, 36, 200, 0], [5, 0, 36, 200, 0], [-1, 0, 0, 0, 30]] } });
  const d = await board();
  check('a saved colour asked twice: the second row opens fresh with another colour', d.color[0] === 5 && d.color[1] >= 0 && d.color[1] !== 5 && d.color[2] === -1, JSON.stringify(d.color));
  await startAt(0, 20, { ranch: { res: [1, 2, 3] }, shop: { waders: 1 } }, 7);
  const m = await board();
  check('version 7 save migrates: a fresh board, resources and waders kept', m.color.filter((c) => c >= 0).length === 3 && (await ranch()).res.join() === '1,2,3' && (await ev(() => window.__game.shop())).waders === 1);
  await ev(() => window.__game.newRun());
  await waitGame(0.1);
  const f = await board();
  check('new run: a fresh board, nothing filled', f.color.filter((c) => c >= 0).length === 3 && f.filled === 0);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testPanel, testPen, testIntakeBig, testCart, testClock, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT bounty ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
