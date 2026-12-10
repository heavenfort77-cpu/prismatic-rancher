// Kettle check (Batch 4d): the kettle panel (sweet and spice choices cycle found crops only,
// the bag row, Mix or Swap, greyed when no mix can be made, the sweep); a mix in the sweet zone
// makes strong bait, outside it average; one sweet and the spice used, 2 portions, a different
// recipe tips the bag, the same recipe keeps the weaker grade, a full bag stops; the HUD bait
// icon takes the bag's colour; no free bait at the barn; a dropped portion carries its recipe and
// raises its colour and trait in new spawns by grade; save v15 round trip, bad values, v14
// migration, new run. Every step runs under the invariant monitor; a planted break proves it fires.
// Usage: node tools/check-kettle.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 90 to 99), not from CONFIG:
// kettle at x 7.5, z 5.8 (panel within 1.8); a mix makes 2 portions, the bag holds 4; sweep
// 1.2 s, zone 0.6 to 0.8; colour weight x4 strong, x2 average; trait 50% strong, 25% average.
// Crop ids: Cherry 1 (red 0), Blue Raspberry 5 (blue 4), Sherbet 13 (Fizz, bit 0), Clove 15 (Spike, bit 2).
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const N = 28;
const CHERRY = 1;
const BLUE = 5;
const SHERBET = 13;
const CLOVE = 15;
const KETTLE = { x: 7.5, z: 6.6 };
const FAR = { x: 0, z: -30 };
const BARN = { x: 0, z: 7 };
const MEADOW = { x: 0, z: -80 };
const RED_HEX = '#d95b5b';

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
  await until((t) => window.__game.state().t > t, t0 + secs, 60000);
}
const kettle = () => ev(() => window.__game.kettle());
const crops = () => ev(() => window.__game.crops());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const hidden = (id) => has(id, 'is-hidden');
const key = async (k) => { await page.keyboard.press('Digit' + k); await waitGame(0.15); };
const savedNow = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
const store = (pairs) => { const s = new Array(N).fill(0); for (const [i, v] of pairs) s[i] = v; return s; };
const found = (ids) => { const f = new Array(N).fill(0); f[0] = 1; for (const i of ids) f[i] = 1; return f; };
// Presses key 3 in page the moment the mix sweep's marker is inside lo..hi; returns the marker.
const mixAt = async (lo, hi) => {
  const seen = await ev(([lo, hi]) => new Promise((done) => {
    const t0 = performance.now();
    (function poll() {
      const m = window.__game.kettle().mark;
      if (window.__game.kettle().sweeping && m >= lo && m <= hi) {
        dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit3' }));
        dispatchEvent(new KeyboardEvent('keyup', { code: 'Digit3' }));
        done(m);
        return;
      }
      if (performance.now() - t0 > 8000) { done(-1); return; }
      requestAnimationFrame(poll);
    })();
  }), [lo, hi]);
  await waitGame(0.15);
  return seen;
};
// Sherbet 3: after two mixes one is left, so a full bag is the only thing stopping a third.
const kitchen = { crops: { store: store([[CHERRY, 3], [BLUE, 1], [SHERBET, 3]]), found: found([CHERRY, BLUE, SHERBET, CLOVE]) } };

async function testPanel() {
  await startAt(KETTLE, kitchen);
  await waitGame(0.2);
  const k = await kettle();
  check('kettle panel opens: head Kettle, no mode, bar or treat rows', (await text('penHead')) === 'Kettle' && (await hidden('penModes')) && (await hidden('penBreed')) && (await hidden('penRow3')) && !(await hidden('penRow2')));
  check('first found sweet chosen: Cherry Gumdrop Bush, 3 held; No spice', k.sweet === CHERRY && (await text('penSwatch0')) === '3' && (await text('btnHarv0')) === 'Cherry Gumdrop Bush' && (await text('btnHarv1')) === 'No spice' && (await has('penSwatch1', 'is-empty')));
  check('bag row: 4 plain portions to start; the button reads Swap (another recipe), the sweep runs', (await text('penSwatch2')) === '4' && (await text('btnHarv2')) === 'Swap' && !(await has('btnHarv2', 'is-off')) && (await has('btnHarv2', 'is-sweep')) && k.sweeping);
  await key(1);
  check('key 1: next found sweet (Blue Raspberry)', (await kettle()).sweet === BLUE && (await text('penSwatch0')) === '1');
  await key(1);
  check('key 1 wraps to Cherry; spices and unfound sweets are skipped', (await kettle()).sweet === CHERRY);
  await key(2);
  check('key 2: first found spice (Sherbet Root, 3 held)', (await kettle()).spice === SHERBET && (await text('penSwatch1')) === '3' && (await text('btnHarv1')) === 'Sherbet Root');
  await key(2);
  check('key 2: Clove Thorn (found, none held): Mix greyed, no sweep', (await kettle()).spice === CLOVE && (await has('btnHarv2', 'is-off')) && !(await has('btnHarv2', 'is-sweep')));
  await key(3);
  check('key 3 with the spice not held does nothing', (await kettle()).mixes === 0 && (await crops()).store[CHERRY] === 3);
  await key(2);
  check('key 2 wraps to No spice', (await kettle()).spice === -1);
  await startAt(KETTLE, { crops: { store: store([]), found: found([]) } });
  await waitGame(0.2);
  check('no sweet found: No sweet, Mix greyed', (await text('btnHarv0')) === 'No sweet' && (await has('btnHarv2', 'is-off')) && (await kettle()).sweet === -1);
}

async function testMix() {
  await startAt(KETTLE, Object.assign({ kettle: { sweet: CHERRY, spice: SHERBET } }, kitchen));
  await waitGame(0.2);
  const m = await mixAt(0.63, 0.75);
  const k = await kettle();
  const c = await crops();
  check('a mix in the sweet zone: strong red Fizz bait, 2 portions (the plain 4 tipped)', m >= 0.6 && k.grade === 2 && k.color === 0 && k.trait === 0 && k.bait === 2 && k.swaps === 1 && k.hits === 1, JSON.stringify({ m, k }));
  check('one sweet and one spice used', c.store[CHERRY] === 2 && c.store[SHERBET] === 2);
  check('the bag row shows 2 in red, Mix (same recipe)', (await text('penSwatch2')) === '2' && (await text('btnHarv2')) === 'Mix');
  check('the HUD bait icon turns red, count 2', (await ev(() => document.getElementById('baitIcon').style.getPropertyValue('--c'))) === RED_HEX && (await text('baitCount')) === '2');
  const s = await savedNow();
  check('a mix saves the bag, the choices and the crops', s.v === SAVE_V && s.bait === 2 && s.baitGrade === 2 && s.baitColor === 0 && s.baitTrait === 0 && s.kettle.sweet === CHERRY && s.kettle.spice === SHERBET && s.crops.store[CHERRY] === 2);
  const m2 = await mixAt(0.05, 0.4);
  const k2 = await kettle();
  check('a mix outside the zone on the same recipe: 4 portions, the weaker grade (average)', m2 >= 0 && m2 < 0.6 && k2.bait === 4 && k2.grade === 1 && k2.mixes === 2 && k2.hits === 1, JSON.stringify({ m2, k2 }));
  check('a full bag of the same recipe: Mix greyed, the sweep stops, key 3 does nothing', (await has('btnHarv2', 'is-off')) && !(await kettle()).sweeping);
  await key(3);
  check('  (nothing used; a sweet and a spice are still held)', (await crops()).store[CHERRY] === 1 && (await crops()).store[SHERBET] === 1 && (await kettle()).mixes === 2);
  await key(2);
  await key(2);
  check('another recipe (no spice): Swap, the sweep runs again', (await kettle()).spice === -1 && (await text('btnHarv2')) === 'Swap' && (await kettle()).sweeping);
  const m3 = await mixAt(0.05, 0.4);
  const k3 = await kettle();
  check('a swap tips the bag: 2 average red portions, no trait', m3 >= 0 && k3.bait === 2 && k3.grade === 1 && k3.trait === -1 && k3.swaps === 2, JSON.stringify(k3));
}

// A miss then a hit on the same recipe: the bag keeps the weaker grade (average).
async function testGrade() {
  await startAt(KETTLE, Object.assign({ kettle: { sweet: CHERRY, spice: -1 }, bait: 0 }, kitchen));
  await waitGame(0.2);
  const a = await mixAt(0.05, 0.4);
  const b = await mixAt(0.63, 0.75);
  const k = await kettle();
  check('miss then hit, same recipe: 4 portions, average (the weaker)', a >= 0 && b >= 0.6 && k.bait === 4 && k.grade === 1 && k.hits === 1 && k.swaps === 0, JSON.stringify({ a, b, k }));
}

async function testBarn() {
  await startAt(BARN, { bait: 1, baitColor: 4, baitTrait: 2, baitGrade: 2 });
  await waitGame(1);
  const h = await ev(() => window.__game.hunt());
  check('no free bait at the barn: the bag stays at 1', h.bait === 1, String(h.bait));
}

async function testDrop() {
  await startAt(FAR, {});
  await waitGame(0.2);
  const base = await ev((p) => window.__game.spawnRoll(8000, p.x, p.z), MEADOW);
  check('no portion down: no boost', JSON.stringify(await ev(() => window.__game.baitBoost())) === JSON.stringify({ color: -1, trait: -1, grade: 0 }));
  await startAt(FAR, { bait: 2, baitColor: 4, baitTrait: 0, baitGrade: 2 });
  await ev(() => window.__game.press('drops'));
  await waitGame(0.2);
  const b = await ev(() => window.__game.baitBoost());
  check('a dropped strong blue Fizz portion: boost blue, Fizz, strong; one portion used', b.color === 4 && b.trait === 0 && b.grade === 2 && (await ev(() => window.__game.hunt())).bait === 1, JSON.stringify(b));
  const strong = await ev((p) => window.__game.spawnRoll(8000, p.x, p.z), MEADOW);
  const share = (r, i) => r.colors[i] / r.colors.reduce((a, v) => a + v, 0);
  const ratio = share(strong, 4) / share(base, 4);
  const w = share(base, 4);
  const want = 4 / (1 + 3 * w);
  check('strong: blue spawns x4 its weight (share ratio near 4/(1+3w))', Math.abs(ratio - want) < 0.5, `ratio ${ratio.toFixed(2)} want ${want.toFixed(2)}`);
  const f0 = base.traits[0] / 8000;
  const f1 = strong.traits[0] / 8000;
  check('strong: about half the spawns without Fizz gain it', Math.abs(f1 - (f0 + (1 - f0) * 0.5)) < 0.03, `base ${f0.toFixed(3)} strong ${f1.toFixed(3)}`);
  check('the other traits are unchanged', Math.abs(strong.traits[2] / 8000 - base.traits[2] / 8000) < 0.02);
  await startAt(FAR, { bait: 2, baitColor: 4, baitTrait: 0, baitGrade: 1 });
  await ev(() => window.__game.press('drops'));
  await waitGame(0.2);
  const avg = await ev((p) => window.__game.spawnRoll(8000, p.x, p.z), MEADOW);
  const r2 = share(avg, 4) / share(base, 4);
  const want2 = 2 / (1 + w);
  check('average: blue x2 its weight', Math.abs(r2 - want2) < 0.35, `ratio ${r2.toFixed(2)} want ${want2.toFixed(2)}`);
  const f2 = avg.traits[0] / 8000;
  check('average: about a quarter gain Fizz', Math.abs(f2 - (f0 + (1 - f0) * 0.25)) < 0.03, `avg ${f2.toFixed(3)}`);
  await startAt(FAR, { bait: 2 });
  await ev(() => window.__game.press('drops'));
  await waitGame(0.2);
  check('a plain portion lures but boosts nothing', (await ev(() => window.__game.baitBoost())).grade === 0 && (await ev(() => window.__game.baits())).drops === 1);
}

async function testSave() {
  await startAt(FAR, { bait: 3, baitColor: 11, baitTrait: 6, baitGrade: 2, kettle: { sweet: BLUE, spice: CLOVE } });
  const k = await kettle();
  check('v15 round trip: the bag recipe and the kettle choices', k.bait === 3 && k.color === 11 && k.trait === 6 && k.grade === 2 && k.sweet === BLUE && k.spice === CLOVE, JSON.stringify(k));
  await startAt(FAR, { bait: 9, baitColor: -1, baitTrait: 0, baitGrade: 2, kettle: { sweet: SHERBET, spice: CHERRY } });
  const b = await kettle();
  check('bad values: bag clamped to 4, a strong bag with no colour read as plain, a sweet as spice dropped', b.bait === 4 && b.grade === 0 && b.color === -1 && b.trait === -1 && b.sweet === -1 && b.spice === -1, JSON.stringify(b));
  await startAt(FAR, { bait: 2, baitColor: 3, baitTrait: 9, baitGrade: 1 });
  check('a trait past the list: plain', (await kettle()).grade === 0);
  await startAt(FAR, { bait: 2 }, SAVE_V - 1);
  const m = await kettle();
  check('v14 save migrates: its bait kept, plain, no choices', m.bait === 2 && m.grade === 0 && m.color === -1 && m.sweet === -1);
  await ev(() => { localStorage.removeItem('prismatic-rancher.save'); window.__game.newRun(); window.__game.fast(1); });
  await waitGame(0.2);
  const n = await kettle();
  check('new run: 4 plain portions, no choices', n.bait === 4 && n.grade === 0 && n.sweet === -1 && n.spice === -1);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testPanel, testMix, testGrade, testBarn, testDrop, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await startAt(FAR, {});
  await ev(() => window.__game.breakKettle());
  check('the monitor fires on a planted bad choice', await until(() => window.__game.violations().some((x) => x.includes('kettle sweet')), null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT kettle ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
