// Horn trim check (Batch 4b.1, owner grill 2026-12-08): each fed unicorn in a trim pen grows
// one horn and holds it, regrowing no more until trimmed (no bin); the trim tap at the open
// trim pen sweeps like the pop tap (1.2 s, sweet zone 0.6 to 0.8) and repeats until tapped;
// one tap trims one grown horn: inside the zone x1.5 rounded, outside the plain amount, banked
// straight into Horn-Shrapnel; the box hops and a pooled horn chip flies; the pen panel's third
// row and bar; leaving, pausing, sending, a mode switch; save v12, bad saved horns, the v11 bin
// banked on load, new run. Every step runs under the invariant monitor; a planted break
// proves the monitor fires.
// Usage: node tools/check-trim.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 12 4b.1, GDD 14 items 48 and 60 to 66),
// not from CONFIG: a horn per 90 s of play (balance, item 379) per fed unicorn; plain pay 1, 2 from blue to pink,
// 3 for black and rarer, Spike +1, big x2; a hit x1.5 rounded half up (1 to 2, 2 to 3, 3 to 5,
// 4 to 6, 6 to 9); a v11 bin held at most 6.
// Gene: trait bits 0 to 6 (Fizz, Heat, Spike, Swirl, Puff, Hush, Glow).
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const SPIKE = 4;
const GATE = { x: 9.5, z: 1.9 };
const FAR = { x: 0, z: -30 };
const TRIM = 90;
const SWEEP = 1.2;
const OLD_BIN = 6;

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
  }, [at.x, at.z, extra, version || 12]);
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
const barM = () => ev(() => document.getElementById('penBarFill').style.getPropertyValue('--m'));
const key = async (k) => { await page.keyboard.press('Digit' + k); await waitGame(0.15); };
const tapBtn = async (id) => { await ev((id) => document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), id); await waitGame(0.15); };
const savedNow = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
const setHunger = (i, f, h) => ev(([i, f, h]) => window.__game.setHunger(i, f, h), [i, f, h]);
const near = (v, want, tol) => Math.abs(v - want) <= tol;
const slots = (list) => { const s = new Array(12).fill(-1); list.forEach((c, i) => { s[i] = c; }); return s; };
const fill = (n, list) => { const s = new Array(n).fill(0); list.forEach((v, i) => { s[i] = v; }); return s; };
const modes = (list) => fill(6, list);
const horns = (list) => fill(12, list);
// Presses key 3 in the page on the frame the trim marker is between lo and hi (real key path,
// no runner latency); returns the marker seen at the press, or -1 when it never got there.
const trimAt = async (lo, hi) => {
  const seen = await ev(([lo, hi]) => new Promise((done) => {
    const t0 = performance.now();
    (function poll() {
      const m = window.__game.sustain().mark;
      if (m >= lo && m <= hi) {
        dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit3' }));
        dispatchEvent(new KeyboardEvent('keyup', { code: 'Digit3' }));
        done(m);
        return;
      }
      if (performance.now() - t0 > 8000) { done(-1); return; }
      requestAnimationFrame(poll);
    })();
  }), [lo, hi]);
  await waitGame(0.1);
  return seen;
};

async function testGrow() {
  await startAt(FAR, { ranch: { slots: slots([0, 4]), modes: modes([2]), res: [0, 0, 1] }, sustain: { clock: [TRIM - 2, TRIM - 2] } });
  await waitGame(3);
  const a = await kept();
  await waitGame(4);
  const b = await kept();
  check('a fed trim pen grows one horn per unicorn in 90 s; nothing banked, no bin', a.horn[0] === 1 && a.horn[1] === 1 && a.store[0] === 0 && (await ranch()).res[2] === 1, JSON.stringify({ horn: a.horn.slice(0, 2), store: a.store[0] }));
  check('a unicorn holding a grown horn grows no more (clocks held at 0)', b.horn[0] === 1 && b.clock[0] === 0 && b.clock[1] === 0 && b.grown === 2, JSON.stringify({ clock: b.clock.slice(0, 2), grown: b.grown }));
  await startAt(FAR, { ranch: { slots: slots([0, 4]), modes: modes([2]) }, sustain: { horn: horns([1, 0]), clock: [0, 50] } });
  await waitGame(2);
  const mix = await kept();
  check('beside a pen-mate still growing, the one holding a horn stays at 0', mix.horn[0] === 1 && mix.clock[0] === 0 && mix.clock[1] > 51 && mix.grown === 0, JSON.stringify({ clock: mix.clock.slice(0, 2), grown: mix.grown }));
  await startAt(FAR, { ranch: { slots: slots([0, -1]), modes: modes([2]) }, sustain: { clock: [TRIM - 1] } });
  await waitGame(2);
  const one = await kept();
  check('one unicorn alone grows its horn; the empty slot holds none', one.horn[0] === 1 && one.horn[1] === 0 && one.clock[1] === 0);
  await startAt(FAR, { ranch: { slots: slots([0, 0]), modes: modes([2]) }, sustain: { clock: [60, 60] } });
  await waitGame(1);
  check('a horn takes 90 s, not the tap time', (await kept()).horn[0] === 0);
  await setHunger(0, 0, 0);
  await waitGame(0.2);
  const h0 = (await kept()).clock[0];
  await waitGame(2);
  check('a hungry trim pen pauses the horn clocks without a reset', (await kept()).clock[0] === h0 && h0 >= 60, String(h0));
}

async function testPanel() {
  await startAt(GATE, { ranch: { slots: slots([0, 4]), modes: modes([2]), res: [0, 0, 0] }, sustain: { clock: [0, 45] } });
  await waitGame(0.3);
  const k = await kept();
  check('no grown horn: third row Growing, greyed; no sweep', (await text('btnHarv2')) === 'Growing' && (await has('btnHarv2', 'is-off')) && !(await has('btnHarv2', 'is-sweep')) && k.sweepPen === -1 && (await text('penSwatch2')) === '0');
  check('bar: the slot nearest its horn (45 of 90 s), label Horn growth', near(Number(await barM()), 0.5, 0.02) && !(await has('penBar', 'is-held')) && (await ev(() => document.getElementById('penBar').getAttribute('aria-label'))) === 'Horn growth', await barM());
  await key(3);
  check('key 3 with no grown horn does nothing', (await kept()).trims === 0 && (await ranch()).res[2] === 0);
  await startAt(GATE, { ranch: { slots: slots([0, 4]), modes: modes([2]) }, sustain: { horn: horns([1, 0]), clock: [0, 45] } });
  await waitGame(0.3);
  check('a grown horn: third row shows the count (1) and Trim; the button sweeps', (await text('penSwatch2')) === '1' && (await text('btnHarv2')) === 'Trim' && !(await has('btnHarv2', 'is-off')) && (await has('btnHarv2', 'is-sweep')) && (await kept()).sweepPen === 0);
  await startAt(GATE, { ranch: { slots: slots([0, 4]), modes: modes([2]) }, sustain: { horn: horns([1, 1]) } });
  await waitGame(0.3);
  check('every unicorn holds a grown horn: the bar full and yellow', (await has('penBar', 'is-held')) && (await barM()) === '1' && (await text('penSwatch2')) === '2');
  await setHunger(0, 0, 0);
  await waitGame(0.3);
  check('a hungry pen keeps its grown horns and still sweeps (trimming is not feeding)', (await kept()).sweepPen === 0 && (await kept()).horn[0] === 1);
}

async function testSweep() {
  await startAt(GATE, { ranch: { slots: slots([0]), modes: modes([2]) }, sustain: { horn: horns([1]) } });
  // Marker and game time read together, so runner lag between reads cannot skew the rate.
  const snap = () => ev(() => ({ m: window.__game.sustain().mark, t: window.__game.state().t }));
  const a = await snap();
  await waitGame(0.3);
  const b = await snap();
  const want = ((b.t - a.t) / SWEEP) % 1;
  const got = (b.m - a.m + 1) % 1;
  check('the marker sweeps the bar in 1.2 s of game time', near(got, want, 0.03) && b.t - a.t > 0.25, JSON.stringify({ a, b, want }));
  await waitGame(SWEEP * 2.2);
  const k = await kept();
  check('no tap, no trim: the sweep repeats and the horn stays', k.trims === 0 && k.horn[0] === 1 && k.sweepPen === 0 && k.mark >= 0 && k.mark < 1);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const p0 = (await kept()).mark;
  await page.waitForTimeout(800);
  const p1 = (await kept()).mark;
  const scene = await ev(() => window.__game.scene());
  await page.keyboard.press('Escape');
  check('the sweep stops while paused', scene === 'pause' && p0 === p1, JSON.stringify({ p0, p1, scene }));
  await startAt(FAR, { ranch: { slots: slots([0]), modes: modes([2]) }, sustain: { horn: horns([1]) } });
  await key(3);
  const f = await kept();
  check('away from the gate: no sweep, key 3 does nothing, the horn stays', f.sweepPen === -1 && f.trims === 0 && f.horn[0] === 1);
}

async function testHit() {
  await startAt(GATE, { ranch: { slots: slots([0, 4]), modes: modes([2]), res: [0, 0, 10] }, sustain: { horn: horns([1, 1]) } });
  await waitGame(0.2);
  const m = await trimAt(0.63, 0.7);
  const k = await kept();
  const r = await ranch();
  check('a trim tap in the sweet zone pays x1.5: red 1 becomes 2, banked into Horn-Shrapnel', m >= 0.6 && k.trims === 1 && k.hits === 1 && k.lastPay === 2 && r.res[2] === 12 && k.lastSlot === 0, JSON.stringify({ m, lastPay: k.lastPay, res: r.res }));
  check('one tap trims one horn: the other stays grown, the trimmed one starts regrowing', k.horn[0] === 0 && k.horn[1] === 1 && (await text('penSwatch2')) === '1' && (await has('btnHarv2', 'is-sweep')));
  check('the sweep restarts from the left for the next horn', k.mark < 0.3, String(k.mark));
  const s = await savedNow();
  check('a trim saves the Shrapnel and the horns', s.v === SAVE_V && s.ranch.res[2] === 12 && s.sustain.horn[0] === 0 && s.sustain.horn[1] === 1);
  const m2 = await trimAt(0.05, 0.4);
  const k2 = await kept();
  check('a trim tap outside the zone pays the plain amount: blue 2', m2 >= 0 && m2 < 0.6 && k2.trims === 2 && k2.hits === 1 && k2.lastPay === 2 && (await ranch()).res[2] === 14, JSON.stringify({ m2, lastPay: k2.lastPay }));
  check('no horn left: Growing, the sweep stops', (await text('btnHarv2')) === 'Growing' && !(await has('btnHarv2', 'is-sweep')) && k2.sweepPen === -1);
  await waitGame(2);
  check('the trimmed unicorns grow again', (await kept()).clock[0] > 1.5);
}

async function testAmounts() {
  // Gold (3), big red with Spike ((1+1)x2 = 4) and big gold (6): hits pay 5, 6, 9; plain 3, 4, 6.
  const save = { ranch: { slots: slots([11, 0, 11]), big: fill(12, [0, 1, 1]), genes: fill(14, [0, SPIKE, 0]), modes: modes([2, 2]), res: [0, 0, 0] }, sustain: { horn: horns([1, 1, 1]) } };
  const hits = [];
  await startAt(GATE, save);
  await waitGame(0.2);
  for (let n = 0; n < 2; n++) {
    await trimAt(0.63, 0.7);
    hits.push((await kept()).lastPay);
  }
  await startAt(GATE, save);
  const plain = [];
  await waitGame(0.2);
  for (let n = 0; n < 2; n++) {
    await trimAt(0.05, 0.4);
    plain.push((await kept()).lastPay);
  }
  check('hit pay rounds half up: gold 3 to 5, big red Spike 4 to 6; plain 3 and 4', hits.join() === '5,6' && plain.join() === '3,4', JSON.stringify({ hits, plain }));
}

async function testGag() {
  await startAt(GATE, { ranch: { slots: slots([0, 4]), modes: modes([2]) }, sustain: { horn: horns([1, 1]) } });
  await waitGame(0.2);
  check('grown horns are drawn (the horn mesh is shown)', (await kept()).meshVisible);
  await trimAt(0.05, 0.5);
  const a = await kept();
  check('a trim: the box hops and one horn chip flies', a.hops === 1 && a.chips === 1, JSON.stringify({ hops: a.hops, chips: a.chips }));
  await waitGame(1);
  const b = await kept();
  check('the hop and the chip end within a second; the other horn still drawn', b.hops === 0 && b.chips === 0 && b.meshVisible);
  await trimAt(0.05, 0.5);
  await waitGame(1);
  check('no horn and no chip: the horn mesh is hidden (no draw call)', !(await kept()).meshVisible);
  await ev(() => document.getElementById('btnHarv2').blur());
}

async function testRoutes() {
  await startAt(GATE, { ranch: { slots: slots([0]), modes: modes([2]), res: [0, 0, 0] }, sustain: { horn: horns([1]) } });
  await waitGame(0.2);
  await tapBtn('btnHarv2');
  check('tapping the Trim button trims (phone route)', (await kept()).trims === 1 && (await ranch()).res[2] >= 1);
  await startAt(FAR, { ranch: { slots: slots([0, 4]), modes: modes([2]), harvests: 1, res: [0, 0, 0] }, sustain: { horn: horns([1, 1]) } });
  await ev(() => window.__game.send(0));
  await waitGame(0.3);
  const k = await kept();
  check('a unicorn sent to the harvester takes its grown horn, unpaid; the other horn stays', k.horn[0] === 0 && k.horn[1] === 1 && (await ranch()).res[2] === 0);
}

async function testMode() {
  await startAt(GATE, { ranch: { slots: slots([0, 4]), modes: modes([2]), res: [0, 0, 0] }, sustain: { horn: horns([1, 1]) } });
  await waitGame(0.2);
  await tapBtn('btnModeBreed');
  const k = await kept();
  check('switching a trim pen to breed banks its grown horns plain (1 + 2) and clears them', (await ranch()).res[2] === 3 && k.horn[0] === 0 && k.horn[1] === 0 && k.sweepPen === -1, JSON.stringify((await ranch()).res));
  check('the switch saves', (await savedNow()).ranch.modes[0] === 0 && (await savedNow()).ranch.res[2] === 3);
  await tapBtn('btnModeTrim');
  const t = await kept();
  check('back to trim: the horn clocks start from 0', t.clock[0] < 0.5 && t.clock[1] < 0.5 && t.horn[0] === 0);
}

async function testSave() {
  await startAt(FAR, { ranch: { slots: slots([0, 3, 5, -1, 2, 2]), modes: modes([2, 2, 0]) }, sustain: { horn: horns([1, 0, 1, 1, 1, 0]), clock: [50, 70, 80, 0, 0, 0] } });
  const k = await kept();
  check('save v12 restores grown horns; a grown slot clock reads 0', k.horn.slice(0, 6).join() === '1,0,1,0,0,0' && k.clock[0] === 0 && near(k.clock[1], 70, 0.5) && k.clock[2] === 0, JSON.stringify({ horn: k.horn.slice(0, 6), clock: k.clock.slice(0, 3) }));
  check('a horn on an empty slot or in a breed pen is dropped', k.horn[3] === 0 && k.horn[4] === 0);
  const s = await ev(() => { localStorage.removeItem('prismatic-rancher.save'); dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('prismatic-rancher.save')); });
  check('a save keeps the grown horns', !!s && s.v === SAVE_V && !!s.sustain && Array.isArray(s.sustain.horn) && s.sustain.horn[0] === 1 && s.sustain.horn[2] === 1);
  await startAt(FAR, { ranch: { slots: slots([0, 3, 5, 6]), modes: modes([2, 2]), pens: 4 }, sustain: { horn: [2, 'x', -1, true, 1, 1, 1, 1, 1, 1, 1, 1] } });
  const b = await kept();
  check('bad saved horns read as none; unowned pens hold none', b.horn.every((h, i) => h === 0) && b.store.every((x) => x === 0), JSON.stringify(b.horn));
}

async function testMigrate() {
  await startAt(FAR, { ranch: { slots: slots([0, 3, 5, 6]), modes: modes([1, 2]), res: [1, 2, 3] }, sustain: { clock: [10, 10, 40, 999], store: [4, 5] } }, 11);
  const k = await kept();
  const r = await ranch();
  check('version 11 save: the trim bin (5) is banked as Horn-Shrapnel; the tap tank stays', r.res[2] === 8 && k.store[1] === 0 && k.store[0] === 4 && k.horn.slice(0, 3).join() === '0,0,0', JSON.stringify({ res: r.res, store: k.store.slice(0, 2) }));
  check('version 11 save: clocks kept (999 reads 90, so that horn grows on the first step)', near(k.clock[2], 40, 0.5) && (k.horn[3] === 1 || k.clock[3] === 90), JSON.stringify(k.clock.slice(0, 4)));
  await waitGame(0.5);
  check('the migration saves in the current format with the banked Shrapnel', (await savedNow()).v === SAVE_V && (await savedNow()).ranch.res[2] === 8);
  await startAt(FAR, { ranch: { slots: slots([0, 3, 5, 6]), modes: modes([0, 2]), res: [0, 0, 0] }, sustain: { store: [3, 50] } }, 11);
  check('a bad v11 bin is clamped to 6; a breed pen\'s bad store is dropped', (await ranch()).res[2] === OLD_BIN && (await kept()).store.every((x) => x === 0), JSON.stringify((await ranch()).res));
  await startAt(FAR, { ranch: { slots: slots([2, 5]), modes: modes([0]), res: [1, 2, 3] } }, 10);
  const m = await kept();
  check('version 10 save: no horns, resources kept', m.horn.every((h) => h === 0) && (await ranch()).res.join() === '1,2,3');
  await ev(() => window.__game.newRun());
  await waitGame(0.1);
  const f = await kept();
  check('new run: no horns, no sweep, no chip', f.horn.every((h) => h === 0) && f.sweepPen === -1 && f.chips === 0 && f.hops === 0 && !f.meshVisible);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testGrow, testPanel, testSweep, testHit, testAmounts, testGag, testRoutes, testMode, testSave, testMigrate]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await startAt(FAR, { ranch: { slots: slots([0]), modes: modes([2]) }, sustain: { horn: horns([1]) } });
  await ev(() => window.__game.breakHorn());
  check('the monitor fires on a planted clock under a held horn', await until(() => window.__game.violations().some((x) => x.includes('regrowing')), null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT trim ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
