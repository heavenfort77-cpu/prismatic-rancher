// Machine check (Batch 4g.1): the workshop panel (Locked before the bog, buy for Rainbow Fuel,
// on/off switches, notices); the tap pump empties full tap tanks keeping 1 Fuel; the kettle
// stirrer mixes one average batch every 30 s of play for 1 Fuel, only into an empty bag or one
// of the same recipe, not while the kettle panel is open or without Fuel; frozen while away;
// save v17 round trip, bad values, v16 migration, new run. Invariant monitor throughout.
// Usage: node tools/check-machine.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 119 to 126), not from CONFIG:
// workshop at x 17.5, z 6 (stand 17.5, 7.4); prices 120 and 150 Fuel; pump keeps 1 per tank;
// stirrer every 30 s, 1 Fuel, 2 average portions; bag 4; tank 20; red drip 1 per 60 s.
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const N = 28;
const SHOP = { x: 17.5, z: 7.4 };
const FAR = { x: 0, z: -30 };
const KETTLE = { x: 7.5, z: 6.6 };
const CHERRY = 1;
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
const machine = () => ev(() => window.__game.machine());
const kettle = () => ev(() => window.__game.kettle());
const crops = () => ev(() => window.__game.crops());
const key = async (k) => { await page.keyboard.press('Digit' + k); await waitGame(0.15); };
const fast = (n) => ev((n) => window.__game.fast(n), n);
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
const store = (pairs) => { const s = new Array(N).fill(0); s[0] = 6; for (const [i, v] of pairs) s[i] = v; return s; };
const found = (ids) => { const f = new Array(N).fill(0); f[0] = 1; for (const i of ids) f[i] = 1; return f; };
const start = (at, extra, version) => loadAt(at, extra, version);
async function loadAt(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, extra, version || SAVE_V]);
  await waitGame(0.2);
}
const bog = (fuel, more) => Object.assign({ shop: { waders: 1 }, ranch: { res: [fuel, 0, 0] }, crops: { store: store([]), found: found([]), plot: [-1, -1, -1, -1] } }, more || {});

async function testPanel() {
  await start(SHOP, { ranch: { res: [500, 0, 0] } });
  check('workshop panel: head Workshop, no mode switch, no bar or extra rows', (await text('penHead')) === 'Workshop' && (await hidden('penModes')) && (await hidden('penBreed')) && (await hidden('penRow2')) && (await hidden('penRow3')));
  check('before the bog (no waders): both rows Locked, greyed, no price', (await text('btnHarv0')) === 'Locked' && (await text('btnHarv1')) === 'Locked' && (await has('btnHarv0', 'is-off')) && (await has('penSwatch0', 'is-empty')));
  await key(1);
  check('key 1 while locked buys nothing', (await machine()).owned[0] === 0 && (await ranch()).res[0] === 500);
}

async function testBuy() {
  await start(SHOP, bog(200));
  check('bog open: Tap pump 120 and Stirrer 150 (Fuel swatches)', (await text('btnHarv0')) === 'Tap pump' && (await text('penSwatch0')) === '120' && (await text('btnHarv1')) === 'Stirrer' && (await text('penSwatch1')) === '150' && !(await has('btnHarv0', 'is-off')));
  await key(1);
  const m = await machine();
  check('key 1 buys the pump: 120 Fuel spent, owned and on, notice', m.owned[0] === 1 && m.on[0] === 1 && (await ranch()).res[0] === 80 && (await text('notice')).startsWith('Tanks that empty themselves!'));
  check('row 1 reads Pump on, no price; the stirrer row greys (80 < 150)', (await text('btnHarv0')) === 'Pump on' && (await has('penSwatch0', 'is-empty')) && (await has('btnHarv1', 'is-off')));
  await key(2);
  check('key 2 unaffordable: nothing bought', (await machine()).owned[1] === 0 && (await ranch()).res[0] === 80);
  await key(1);
  check('key 1 again switches the pump off', (await machine()).on[0] === 0 && (await text('btnHarv0')) === 'Pump off');
  const s = await savedNow();
  check('purchase and switch saved', s.v === SAVE_V && s.machine.owned[0] === 1 && s.machine.on[0] === 0 && s.ranch.res[0] === 80);
}

// Three levels each (owner 2026-12-11, "each tier should be better").
async function testLevels() {
  await start(SHOP, bog(1000, { machine: { owned: [1, 0], on: [1, 0] } }));
  check('a pump from before the levels is level 1; its next is row 3, the stirrer has none yet', (await machine()).level.join() === '1,0' && (await text('btnHarv2')) === 'Pump 2' && (await text('penSwatch2')) === '150' && !(await hidden('penRow2')) && (await hidden('penRow3')));
  const left = [];
  for (let k = 0; k < 3; k++) {
    await key(3);
    left.push((await ranch()).res[0] + ':' + (await machine()).level[0]);
  }
  check('key 3 buys levels 2 and 3 for 150 and 250, then no more', left.join() === '850:2,600:3,600:3' && (await text('btnHarv2')) === 'Max', left.join());
  check('the pump stays on through it; a Company card', (await machine()).on[0] === 1 && (await text('notice')).startsWith('More pressure'));
  await key(4);
  check('key 4 with no stirrer buys nothing', (await machine()).level.join() === '3,0' && (await ranch()).res[0] === 600);
  await key(2);
  await key(4);
  check('the stirrer bought for 150, its level 2 for 180', (await machine()).level.join() === '3,2' && (await ranch()).res[0] === 270);
  check('the levels saved', (await savedNow()).machine.level.join() === '3,2');
  const cfg = await ev(() => window.__game.tiers().machine);
  const down = (a) => a.every((v, i) => i === 0 || v <= a[i - 1]);
  const up = (a) => a.every((v, i) => i === 0 || v > a[i - 1]);
  check('every level fills the tanks faster, stirs faster, and makes more of a sweet', up(cfg.pumpPull) && down(cfg.pumpFee) && up(cfg.stirEvery.map((v) => -v)) && up(cfg.stirYield) && down(cfg.stirFee), JSON.stringify(cfg));
  for (const [level, want, secs] of [[2, 20, 58 / 1.5], [3, 20, 29]]) {
    await start(FAR, bog(0, { ranch: { slots: slots([0]), modes: modes([1]), res: [0, 0, 0] }, sustain: { store: [0], clock: [0] }, machine: { owned: [1, 0], level: [level, 0], on: [1, 0] } }));
    await fast(4);
    await waitGame(secs - 3);
    const before = (await kept()).store[0];
    await waitGame(6);
    check('pump level ' + level + ': a drip in ' + secs.toFixed(0) + ' s, not 60', before === 0 && (await kept()).store[0] === 1, JSON.stringify([before, (await kept()).store[0]]));
    await start(FAR, bog(0, { ranch: { slots: slots([0]), modes: modes([1]), res: [0, 0, 0] }, sustain: { store: [19], clock: [58] }, machine: { owned: [1, 0], level: [level, 0], on: [1, 0] } }));
    await waitGame(3);
    check('a full tank at pump level ' + level + ': ' + want + ' Fuel', (await ranch()).res[0] === want && (await machine()).pumps === 1, (await ranch()).res[0]);
  }
  await start(FAR, bog(5, { crops: { store: store([[CHERRY, 3]]), found: found([CHERRY]), plot: [-1, -1, -1, -1] }, kettle: { sweet: CHERRY, spice: -1 }, machine: { owned: [0, 1], level: [0, 3], on: [0, 1] }, bait: 0 }));
  await waitGame(11);
  const early = (await machine()).stirs;
  await waitGame(2);
  check('stirrer level 3: 4 portions in 12 s for no Fuel', early === 0 && (await machine()).stirs === 1 && (await ranch()).res[0] === 5 && (await kettle()).bait === 4, JSON.stringify([early, (await machine()).stirs]));
  await start(FAR, { machine: { owned: [0, 1], level: [3, 7], on: [0, 1] } });
  check('bad levels in a save: none for a part not owned, the rest clamped', (await machine()).level.join() === '0,3');
}

async function testPump() {
  await start(FAR, bog(0, { ranch: { slots: slots([0]), modes: modes([1]), res: [0, 0, 0] }, sustain: { store: [19], clock: [58] }, machine: { owned: [1, 0], on: [1, 0] } }));
  await waitGame(3);
  const k = await kept();
  const r = await ranch();
  check('a tank reaching 20: the pump empties it, 19 Fuel banked, 1 kept to run', k.store[0] === 0 && r.res[0] === 19 && (await machine()).fuelUsed === 1 && k.pumped === 1, JSON.stringify({ store: k.store[0], fuel: r.res[0] }));
  await start(FAR, bog(0, { ranch: { slots: slots([0]), modes: modes([1]), res: [0, 0, 0] }, sustain: { store: [19], clock: [58] }, machine: { owned: [1, 0], on: [0, 0] } }));
  await waitGame(3);
  check('pump off: the full tank stays for the player', (await kept()).store[0] === 20 && (await ranch()).res[0] === 0);
  await start(FAR, bog(0, { ranch: { slots: slots([0]), modes: modes([1]), res: [0, 0, 0] }, sustain: { store: [7] }, machine: { owned: [1, 0], on: [1, 0] } }));
  await waitGame(1);
  check('a tank not yet full is left alone', (await kept()).store[0] === 7);
}

async function testStirrer() {
  const kit = (bag, more) => bog(10, Object.assign({ crops: { store: store([[CHERRY, 3]]), found: found([CHERRY]), plot: [-1, -1, -1, -1] }, kettle: { sweet: CHERRY, spice: -1 }, machine: { owned: [0, 1], on: [0, 1] } }, bag, more || {}));
  await start(FAR, kit({ bait: 0 }));
  await fast(4);
  await untilGame(() => window.__game.machine().stirs >= 1, 32);
  const k = await kettle();
  check('30 s: one average red batch (2 portions), a cherry used, 1 Fuel', k.bait === 2 && k.grade === 1 && k.color === 0 && (await crops()).store[CHERRY] === 2 && (await ranch()).res[0] === 9, JSON.stringify({ bait: k.bait, grade: k.grade, fuel: (await ranch()).res[0] }));
  await untilGame(() => window.__game.machine().stirs >= 2, 32);
  await waitGame(40);
  const k2 = await kettle();
  check('then 4, and a full bag stops it (2 batches, 1 cherry left)', k2.bait === 4 && (await machine()).stirs === 2 && (await crops()).store[CHERRY] === 1, JSON.stringify({ bait: k2.bait, stirs: (await machine()).stirs }));
  await start(FAR, kit({ bait: 2, baitColor: 4, baitTrait: -1, baitGrade: 2 }));
  await fast(4);
  await waitGame(40);
  check('a bag of another recipe is never tipped: no batch', (await machine()).stirs === 0 && (await kettle()).bait === 2 && (await kettle()).color === 4);
  await start(KETTLE, kit({ bait: 0 }));
  await fast(4);
  await waitGame(40);
  check('while the kettle panel is open (the player mixes) it waits', (await machine()).stirs === 0);
  await start(FAR, kit({ bait: 0 }, { ranch: { res: [0, 0, 0] } }));
  await fast(4);
  await waitGame(40);
  check('no Fuel to run: no batch', (await machine()).stirs === 0 && (await kettle()).bait === 0);
}

async function testAway() {
  await loadAway(3600, bog(0, { ranch: { slots: slots([0]), modes: modes([1]), res: [0, 0, 0] }, machine: { owned: [1, 0], on: [1, 0] } }));
  await waitGame(0.5);
  check('frozen away: after an hour the tank filled once and the pump empties it once on return (19 Fuel, not 57)', (await ranch()).res[0] === 19 && (await kept()).store[0] === 0 && (await machine()).fuelUsed === 1, JSON.stringify({ fuel: (await ranch()).res[0] }));
}

async function testSave() {
  await start(FAR, { machine: { owned: [1, 1], on: [0, 1], stirT: 12 } });
  const m = await machine();
  check('v17 round trip: parts, switches, stir clock', m.owned.join() === '1,1' && m.on.join() === '0,1' && m.stirT >= 12 && m.stirT < 13);
  await start(FAR, { machine: { owned: [0, 1], on: [1, 1], stirT: 999 } });
  const b = await machine();
  check('bad values: a part not owned is off, the stir clock clamped to 30', b.on[0] === 0 && b.owned[1] === 1 && b.stirT <= 30);
  await start(FAR, { ranch: { res: [7, 0, 0] } }, SAVE_V - 1);
  check('v16 save migrates: no machine, the ranch kept', (await machine()).owned.join() === '0,0' && (await ranch()).res[0] === 7);
  await ev(() => { localStorage.removeItem('prismatic-rancher.save'); window.__game.newRun(); window.__game.fast(1); });
  await waitGame(0.2);
  check('new run: no machine', (await machine()).owned.join() === '0,0');
}

async function untilGame(cond, secs) {
  const t0 = await now();
  const c = cond.toString();
  await until(([c, end]) => window.__game.state().t > end || new Function('return (' + c + ')()')(), [c, t0 + secs], 120000);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testPanel, testBuy, testLevels, testPump, testStirrer, testAway, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await start(FAR, {});
  await ev(() => window.__game.breakMachine());
  check('the monitor fires on a planted part on but not owned', await until(() => window.__game.violations().some((x) => x.includes('machine part')), null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT machine ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
