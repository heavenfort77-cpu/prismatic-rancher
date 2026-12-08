// Tap and trim check (Batch 4a): tap pens fill a Fuel tank, trim pens fill a Shrapnel bin, per
// fed unicorn; rarity, size, Fizz and Spike amounts; full stores stop; hunger and the pause menu
// stop the clocks without a reset; one unicorn alone still produces; the pen panel's third row
// (store and Collect, key 3 or tap) and bar; a mode switch banks the store; key 3 elsewhere does
// nothing; tap pens never breed; save v10 round trip, bad saved data, v9 migration, new run.
// Every step runs under the invariant monitor, and a planted break proves the monitor fires.
// Usage: node tools/check-sustain.cjs dist/index.html [testA,testB]
// Expected values come from the stated 4a assumptions (GDD 14 items 46 to 52), not from CONFIG:
// a drip of Fuel per 120 s and a horn per 180 s of play per fed unicorn; tank 10, bin 6; per
// drip or horn 1, 2 from blue to pink, 3 for black, bone-white, silver and gold; Fizz +1 Fuel
// per drip, Spike +1 Shrapnel per horn; a big type x2.
// Gene: trait bits 0 to 6 (Fizz, Heat, Spike, Swirl, Puff, Hush, Glow), generation << 7, bred 4096.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const T = { fizz: 1, spike: 4 };
const GATE = { x: 9.5, z: 1.9 };
const FAR = { x: 0, z: -30 };
const POST = { x: 0, z: -100 };
const INTAKE_AT = { x: 4.6, z: 12 };
const TAP = 120;
const TRIM = 180;
const TANK = 10;
const BIN = 6;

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
async function startAt(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, extra, version || 10]);
  await waitGame(0.1);
}
const now = async () => (await ev(() => window.__game.state())).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 60000);
}
const kept = () => ev(() => window.__game.sustain());
const ranch = () => ev(() => window.__game.ranch());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const hidden = (id) => has(id, 'is-hidden');
const barM = () => ev(() => document.getElementById('penBarFill').style.getPropertyValue('--m'));
const key = async (k) => { await page.keyboard.press('Digit' + k); await waitGame(0.15); };
const tapBtn = async (id) => { await ev((id) => document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), id); await waitGame(0.15); };
const savedNow = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
const setHunger = (i, f, h) => ev(([i, f, h]) => window.__game.setHunger(i, f, h), [i, f, h]);
const near = (v, want, tol) => Math.abs(v - want) <= tol;
// Pen slots: 4 pens of 2, then 2 unowned pens.
const slots = (list) => { const s = new Array(12).fill(-1); list.forEach((c, i) => { s[i] = c; }); return s; };
const fill = (n, list) => { const s = new Array(n).fill(0); list.forEach((v, i) => { s[i] = v; }); return s; };
const modes = (list) => fill(6, list);

async function testTap() {
  await startAt(FAR, { ranch: { slots: slots([0, 0]), modes: modes([1]), res: [5, 0, 0] }, sustain: { clock: [TAP - 2, TAP - 2] } });
  await waitGame(3);
  const k = await kept();
  const r = await ranch();
  check('a fed tap pen: one Fuel per unicorn per 120 s into the tank, not into the resources', k.store[0] === 2 && k.clock[0] < 2 && r.res[0] === 5, JSON.stringify({ store: k.store[0], clock: k.clock.slice(0, 2), res: r.res }));
  await startAt(FAR, { ranch: { slots: slots([0, -1]), modes: modes([1]) }, sustain: { clock: [TAP - 1] } });
  await waitGame(2);
  const one = await kept();
  check('one unicorn alone still taps; the empty slot clock stays 0', one.store[0] === 1 && one.clock[1] === 0, JSON.stringify(one.clock.slice(0, 2)));
  await startAt(FAR, { ranch: { slots: slots([0, 0]), modes: modes([1]) }, breed: { clock: [299] }, sustain: { clock: [10, 10] } });
  await waitGame(2);
  check('a tap pen of two never breeds', (await ev(() => window.__game.breed())).births === 0);
}

async function testTrim() {
  await startAt(FAR, { ranch: { slots: slots([0, 0]), modes: modes([2]), genes: fill(14, [T.spike, 0]), res: [0, 0, 1] }, sustain: { clock: [TRIM - 2, TRIM - 2] } });
  await waitGame(3);
  const k = await kept();
  check('a fed trim pen: one Shrapnel per horn per 180 s, Spike +1, into the bin', k.store[0] === 3 && (await ranch()).res[2] === 1, JSON.stringify(k.store));
  await startAt(FAR, { ranch: { slots: slots([0, 0]), modes: modes([2]) }, sustain: { clock: [TAP + 10, TAP + 10] } });
  await waitGame(1);
  check('a horn takes 180 s, not the tap time', (await kept()).store[0] === 0);
}

async function testAmounts() {
  const ta = TAP - 1;
  const tr = TRIM - 1;
  await startAt(FAR, {
    ranch: { slots: slots([4, 8, 7, 11, 0, 4, 0, 11]), big: fill(12, [0, 0, 0, 0, 1, 1, 1, 0]), genes: fill(14, [0, 0, 0, 0, 0, T.fizz, T.spike, 0]), modes: modes([1, 1, 1, 2]) },
    sustain: { clock: [ta, ta, ta, ta, ta, ta, tr, tr] },
  });
  await waitGame(2);
  const k = await kept();
  check('blue 2 + black 3; pink 2 + gold 3 per drip', k.store[0] === 5 && k.store[1] === 5, JSON.stringify(k.store));
  check('big red 2 + big blue with Fizz (2+1)x2 = 6', k.store[2] === 8, String(k.store[2]));
  check('trim: big red with Spike (1+1)x2 = 4 + gold 3, capped at the bin of 6', k.store[3] === BIN, String(k.store[3]));
}

async function testCap() {
  // A big red drips 2 into a tank holding 9: only 1 fits.
  await startAt(FAR, { ranch: { slots: slots([0, 0]), big: fill(12, [1, 0]), modes: modes([1]) }, sustain: { clock: [TAP - 1, 30], store: [TANK - 1] } });
  await waitGame(2);
  const a = await kept();
  await waitGame(2);
  const b = await kept();
  check('a full tank (10) stops the pen: a drip that does not fit is cut, clocks frozen', a.store[0] === TANK && b.store[0] === TANK && b.clock[1] === a.clock[1] && near(a.clock[1], 31, 0.6), JSON.stringify({ a: a.clock.slice(0, 2), b: b.clock.slice(0, 2) }));
}

async function testHunger() {
  await startAt(FAR, { ranch: { slots: slots([0, 0]), modes: modes([1]) }, sustain: { clock: [60, 60] } });
  await setHunger(0, 0, 0);
  await waitGame(0.2);
  const a0 = (await kept()).clock[0];
  await waitGame(3);
  const a = (await kept()).clock[0];
  check('a hungry tap pen pauses its clocks without a reset', a === a0 && a >= 60, JSON.stringify([a0, a]));
  await setHunger(0, 240, 0);
  await waitGame(2);
  const b = (await kept()).clock[0];
  check('fed again, the clocks run on from where they stopped', b > 61 && b < 63, String(b));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const c = (await kept()).clock[0];
  await page.waitForTimeout(2000);
  const d = (await kept()).clock[0];
  const scene = await ev(() => window.__game.scene());
  await page.keyboard.press('Escape');
  check('the tap clock stops while paused', scene === 'pause' && c === d, JSON.stringify({ c, d, scene }));
}

async function testPanel() {
  await startAt(GATE, { ranch: { slots: slots([0, 3]), modes: modes([1]), res: [2, 0, 0] }, sustain: { clock: [60, 30], store: [7] } });
  await waitGame(0.2);
  check('tap pen panel: third row shows the tank (7) and Collect; Tap and Trim open', !(await hidden('penRow2')) && (await text('penSwatch2')) === '7' && (await text('btnHarv2')) === 'Collect' && !(await has('btnModeTap', 'is-locked')) && !(await has('btnModeTrim', 'is-locked')) && (await has('btnModeTap', 'is-active')));
  check('tap pen bar: the slot nearest its drip (60 of 120 s), no fade odds', near(Number(await barM()), 0.5, 0.02) && !(await has('penBar', 'is-off')) && (await text('penFade')) === '' && (await ev(() => document.getElementById('penBar').getAttribute('aria-label'))) === 'Fuel tank', await barM());
  await key(3);
  const r = await ranch();
  const k = await kept();
  check('key 3 collects the tank into Rainbow Fuel and saves', r.res[0] === 9 && k.store[0] === 0 && (await savedNow()).ranch.res[0] === 9 && (await savedNow()).sustain.store[0] === 0, JSON.stringify(r.res));
  check('an empty tank: Empty, greyed', (await text('btnHarv2')) === 'Empty' && (await has('btnHarv2', 'is-off')));
  await key(3);
  check('collecting an empty tank does nothing', (await ranch()).res[0] === 9);
  await setHunger(0, 0, 0);
  await waitGame(0.3);
  check('a hungry tap pen greys the bar', await has('penBar', 'is-off'));
  await startAt(GATE, { ranch: { slots: slots([0, 3]), modes: modes([2]), res: [0, 0, 1] }, sustain: { store: [BIN] } });
  await waitGame(0.2);
  check('a full bin: the bar full and yellow, label Horn bin', (await has('penBar', 'is-held')) && (await barM()) === '1' && (await ev(() => document.getElementById('penBar').getAttribute('aria-label'))) === 'Horn bin');
  await tapBtn('btnHarv2');
  check('tapping Collect banks the bin into Horn-Shrapnel', (await ranch()).res[2] === 1 + BIN && (await kept()).store[0] === 0);
}

async function testMode() {
  await startAt(GATE, { ranch: { slots: slots([0, 3]), modes: modes([1]), res: [0, 0, 0] }, sustain: { clock: [100, 50], store: [4] } });
  await waitGame(0.2);
  await tapBtn('btnModeTrim');
  const r = await ranch();
  const k = await kept();
  check('switching tap to trim banks the tank as Fuel and restarts the clocks', r.modes[0] === 2 && r.res[0] === 4 && k.store[0] === 0 && k.clock[0] < 0.5 && k.clock[1] < 0.5, JSON.stringify({ res: r.res, clock: k.clock.slice(0, 2) }));
  check('a mode switch saves', (await savedNow()).ranch.modes[0] === 2);
  await ev(() => window.__game.fast(4));
  await waitGame(TRIM + 1);
  await ev(() => window.__game.fast(1));
  await waitGame(0.1);
  check('the trim pen grows horns (one each)', (await kept()).store[0] === 2, JSON.stringify((await kept()).store));
  await tapBtn('btnModeBreed');
  const b = await ranch();
  check('switching to breed banks the bin as Shrapnel; the breed row returns', b.res[2] === 2 && (await kept()).store[0] === 0 && (await hidden('penRow2')) && (await text('penFade')) !== '', JSON.stringify(b.res));
}

async function testElsewhere() {
  // Pen 0 holds a tank of 5 that must stay put.
  const pen = { slots: slots([0]), modes: modes([1]), res: [1, 1, 1] };
  await startAt(INTAKE_AT, { ranch: Object.assign({ intake: [2, -1] }, pen), sustain: { store: [5] } });
  await key(3);
  const a = (await kept()).store[0] === 5 && (await ranch()).res.join() === '1,1,1';
  await startAt(POST, { posts: { held: [2, -1] }, ranch: pen, sustain: { store: [5] } });
  await key(3);
  check('key 3 at the intake or a post does nothing (a tap pen\'s tank stays)', a && (await kept()).store[0] === 5 && (await ranch()).res.join() === '1,1,1' && (await ev(() => window.__game.posts())).held[0] === 2);
}

async function testSend() {
  await startAt(FAR, { ranch: { slots: slots([0, 3]), modes: modes([1]), harvests: 1 }, sustain: { clock: [100, 100], store: [3] } });
  await ev(() => window.__game.send(0));
  await waitGame(0.3);
  const k = await kept();
  check('a tap unicorn sent to the harvester: its clock is 0, the tank and the other clock are kept', k.clock[0] === 0 && k.store[0] === 3 && k.clock[1] > 100, JSON.stringify(k.clock.slice(0, 2)));
}

async function testSave() {
  await startAt(FAR, { ranch: { slots: slots([0, 3, 5]), modes: modes([1, 2]) }, sustain: { clock: [40, 50, 70, 0], store: [6, 2] } });
  const k = await kept();
  check('version 10 save restores clocks and stores', near(k.clock[0], 40, 0.5) && near(k.clock[2], 70, 0.5) && k.store[0] === 6 && k.store[1] === 2, JSON.stringify(k));
  const s = await ev(() => { localStorage.removeItem('prismatic-rancher.save'); dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('prismatic-rancher.save')); });
  check('a save keeps clocks and stores', !!s && s.v === 11 && !!s.sustain && s.sustain.store[0] === 6 && near(s.sustain.clock[2], 70, 0.5));
  await startAt(FAR, { ranch: { slots: slots([0, 3, 5, -1, 1]), modes: modes([1, 2, 0]) }, sustain: { clock: [-5, 999, 999, 40, 'x'], store: [50, -3, 4, 1] } });
  const b = await kept();
  // Pen 0 (tap): -5 reads 0; 999 reads 120, held there by the full tank (50 reads 10). Pen 1 (trim):
  // 999 reads 180, so that horn grows on the first step into the bin (-3 read 0): 2 (blue step).
  check('bad saved data: clocks and stores clamped, a breed pen holds no store, empty slots at 0', b.clock[0] === 0 && b.clock[1] === TAP && b.clock[2] < 1 && b.clock[3] === 0 && b.clock[4] === 0 && b.store[0] === TANK && b.store[1] === 2 && b.store[2] === 0 && b.store[3] === 0, JSON.stringify(b));
  await startAt(FAR, { ranch: { slots: slots([2, 5]), modes: [0, 0, 0, 0, 0, 0], res: [1, 2, 3] }, breed: { clock: [100] } }, 9);
  const m = await kept();
  check('version 9 save migrates: empty stores, clocks at 0, breed clock and resources kept', m.store.every((x) => x === 0) && m.clock.every((c) => c === 0) && (await ranch()).res.join() === '1,2,3' && near((await ev(() => window.__game.breed())).clock[0], 100, 0.5));
  await ev(() => window.__game.newRun());
  await waitGame(0.1);
  const f = await kept();
  check('new run: empty stores, clocks at 0, every pen in breed mode', f.store.every((x) => x === 0) && f.clock.every((c) => c === 0) && (await ranch()).modes.every((x) => x === 0));
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testTap, testTrim, testAmounts, testCap, testHunger, testPanel, testMode, testElsewhere, testSend, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await startAt(FAR, {});
  await ev(() => window.__game.breakSustain());
  check('the monitor fires on a planted bad store', await until(() => window.__game.violations().some((x) => x.includes('store')), null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT sustain ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
