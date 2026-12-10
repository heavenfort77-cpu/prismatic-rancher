// Toot Tap check (Batch 4b): bloated unicorns, the balloon rocket, the Toot Tap cork, the cork's
// pop with its shake tell, fuel canisters in the cart and at the barn, refills, the HUD, the
// spawn share, save v11, v10 migration. Every step runs under the invariant monitor; a planted
// fault proves the monitor fires.
// Usage: node tools/check-toot.cjs dist/index.html [testA,testB]
// Expected values come from the stated 4b assumptions (GDD 14 items 53 to 59), not from CONFIG:
// 12% of natural spawns bloated; bloated waddle at 0.75 speed; rocket 22 m/s for 1.2 s, dazed
// 2 s, then wary flee; 3 corks per trip, reach 2.2 m past the body; a cork holds 14 s, the last
// 3 s shake; a canister holds 3 Fuel (big 6), banked at the barn, lost in a faint.
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const FLEE = 4;
const TANGLED = 6;
const ROCKET = 9;
const DAZED = 10;
const BLOATED = 1;
const CORKED = 2;
const CORKS = 3;
const CORK_TIME = 14;
const WARN = 3;
const CAN = 3;

const ev = (fn, arg) => page.evaluate(fn, arg);
async function until(cond, arg, capMs) {
  if (page.fastUntil) return page.fastUntil(cond, arg, capMs || 20000);
  const t0 = Date.now();
  while (Date.now() - t0 < (capMs || 20000)) {
    if (await page.evaluate(cond, arg)) return true;
    await page.waitForTimeout(25);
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
  }, [x, z, extra, version || 11]);
  await waitGame(0.1);
}
const now = async () => (await ev(() => window.__game.state())).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 60000);
}
const fast = (n) => ev((n) => window.__game.fast(n), n);
const uni = (i) => ev((i) => window.__game.unicorns().find((u) => u.i === i) || null, i);
const hunt = () => ev(() => window.__game.hunt());
const ranch = () => ev(() => window.__game.ranch());
const stateIs = (i, s, ms) => until(([i, s]) => { const u = window.__game.unicorns().find((v) => v.i === i); return !!u && u.state === s; }, [i, s], ms || 5000);
const spawn = (x, z, color, big, bloat) => ev(([x, z, c, b, k]) => window.__game.spawnAt(x, z, c, b, 0, 0, k), [x, z, color, big, bloat]);
// Spawn 6 m north, aim north and fire in the same frame.
const spawnAndNet = (x, z, color, big, bloat) => ev(([x, z, c, b, k]) => {
  const i = window.__game.spawnAt(x, z - 6, c, b, 0, 0, k);
  window.__game.bot(0, 0, false, 0, -1);
  window.__game.action(1);
  return i;
}, [x, z, color, big, bloat]);
// Walk north into tie reach of a tangled unicorn, then stand.
async function reachTie() {
  await ev(() => window.__game.bot(0, -1, false, 0, -1));
  await until(() => {
    if (window.__game.hunt().tieTarget < 0) return false;
    window.__game.bot(0, 0, false, 0, -1);
    return true;
  }, null, 8000);
  await waitGame(0.2);
}
async function mashTied() {
  for (let k = 0; k < 80 && (await hunt()).tieTarget >= 0; k++) {
    await ev(() => window.__game.action(3));
    await waitGame(0.05);
  }
}

async function testRocketNet() {
  await startAt(60, 0);
  const r0 = (await ev(() => window.__game.rockets())).rockets;
  const i = await spawnAndNet(60, 0, 0, false, BLOATED);
  const flew = await stateIs(i, ROCKET);
  const h = await hunt();
  check('a net on a bloated unicorn sets off the balloon rocket, not a tangle; the net is spent', flew && h.nets === 5 && (await ev(() => window.__game.rockets())).rockets === r0 + 1, JSON.stringify({ flew, nets: h.nets }));
  const dazed = await stateIs(i, DAZED, 4000);
  const u = await uni(i);
  const d = u ? Math.hypot(u.x - 60, u.z) : 0;
  check('it flies straight away from the player about 26 m (22 m/s for 1.2 s) and lands dazed', dazed && d > 26 && d < 36 && u.z < 0, JSON.stringify({ d, x: u && u.x, z: u && u.z }));
  const z0 = u.z;
  await waitGame(1.5);
  const still = await uni(i);
  check('dazed: it stands', still.state === DAZED && Math.abs(still.z - z0) < 0.01);
  const fled = await stateIs(i, FLEE, 3000);
  const w = await uni(i);
  check('after 2 s dazed it flees wary, still bloated', fled && w.wary > 0 && w.bloat === BLOATED, JSON.stringify({ state: w.state, wary: w.wary, bloat: w.bloat }));
  await ev(() => window.__game.botOff());
}

async function testRocketClamp() {
  await startAt(200, -100);
  await ev(() => window.__game.placeClampAt(200, -104));
  const i = await spawn(200, -104, 0, false, BLOATED);
  const flew = await stateIs(i, ROCKET, 3000);
  const c = await ev(() => window.__game.clamps());
  check('a clamp on a bloated unicorn sets off the rocket and is left sprung (no hold)', flew && c.hold === 0 && c.sprung === 1, JSON.stringify(c));
}

async function testWaddle() {
  async function fleeSpeed(bloat) {
    await startAt(60, 0);
    const i = await spawn(60, -1.5, 0, false, bloat);
    await stateIs(i, FLEE, 4000);
    // Path length over game time, sampled every drawn frame in the page (5d: a straight line
    // between two reads short-cut the fleeing unicorn's turns, so the ratio sat near 0.71 and once
    // fell to 0.684).
    await ev((i) => {
      const g = window.__game;
      const pos = () => g.unicorns().find((v) => v.i === i);
      const u0 = pos();
      const s = { x: u0.x, z: u0.z, t0: g.state().t, len: 0, t: 0, done: false };
      window.__path = s;
      const tick = () => {
        const u = pos();
        const t = g.state().t;
        if (u) {
          s.len += Math.hypot(u.x - s.x, u.z - s.z);
          s.x = u.x;
          s.z = u.z;
          s.t = t;
        }
        if (!u || t - s.t0 >= 1) s.done = true;
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, i);
    await until(() => window.__path.done, null, 20000);
    const p = await ev(() => window.__path);
    return p.len / (p.t - p.t0);
  }
  const flat = await fleeSpeed(0);
  const fat = await fleeSpeed(BLOATED);
  check('a bloated unicorn waddles: flees at 0.75 of the speed', flat > 1 && Math.abs(fat / flat - 0.75) < 0.06, JSON.stringify({ flat, fat }));
}

async function testCork() {
  await startAt(60, 0);
  const far = await spawn(60, -6, 0, false, BLOATED);
  await ev(() => window.__game.press('cork'));
  await waitGame(0.1);
  check('the Toot Tap out of reach does nothing; no cork used', (await uni(far)).bloat === BLOATED && (await hunt()).corks === CORKS);
  await startAt(60, 0);
  const flat = await spawn(60, -1.5, 0, false, 0);
  await ev(() => window.__game.press('cork'));
  await waitGame(0.1);
  check('the Toot Tap on a flat unicorn does nothing', (await uni(flat)).bloat === 0 && (await hunt()).corks === CORKS);
  await startAt(60, 0);
  const i = await spawn(60, -2.8, 0, false, BLOATED);
  await ev(() => window.__game.press('cork'));
  await waitGame(0.1);
  const u = await uni(i);
  const h = await hunt();
  check('in reach (2.2 m past the body) the Toot Tap corks it; one cork used; 14 s on the cork', u.bloat === CORKED && h.corks === CORKS - 1 && u.cork > CORK_TIME - 0.5 && u.cork <= CORK_TIME, JSON.stringify({ bloat: u.bloat, corks: h.corks, cork: u.cork }));
  await ev(() => window.__game.press('cork'));
  await waitGame(0.1);
  check('a corked one takes no second cork', (await hunt()).corks === CORKS - 1);
  check('HUD: cork pips show 2 of 3; the button is not dimmed', (await ev(() => document.querySelectorAll('#corks .hud__cork.is-empty').length)) === 1 && !(await ev(() => document.getElementById('btnCork').classList.contains('is-empty'))));
}

async function testCorkedCatch() {
  await startAt(60, 0, { ranch: { res: [0, 0, 0] } });
  const i = await spawnAndNet(60, 0, 0, false, CORKED);
  check('a net on a corked unicorn tangles it (no rocket)', await stateIs(i, TANGLED));
  await reachTie();
  await mashTied();
  const h = await hunt();
  check('tied before the pop: in the cart with a fuel canister of 3', h.cart === 1 && h.canisters === 1 && h.canisterFuel === CAN, JSON.stringify(h));
  check('HUD: the canister count shows 1 on the cart row', (await ev(() => { const e = document.getElementById('canisters'); return !e.classList.contains('is-hidden') && e.textContent === '1'; })));
  await startAt(60, 0, { canisters: 1, canisterFuel: CAN });
  // A clamp holds a big one at once (a net only slows it).
  await ev(() => window.__game.placeClampAt(60, -6));
  const b = await spawn(60, -6, 0, true, CORKED);
  await stateIs(b, TANGLED, 5000);
  await reachTie();
  await mashTied();
  const g = await hunt();
  check('a big corked catch adds a canister of 6', g.canisters === 2 && g.canisterFuel === CAN + 2 * CAN, JSON.stringify(g));
}

async function testPop() {
  await startAt(240, -100);
  const r0 = await ev(() => window.__game.rockets());
  const i = await spawn(240, -140, 0, false, CORKED);
  await fast(4);
  await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return !!u && u.cork <= 3.2; }, i, 20000);
  await fast(1);
  const pre = await uni(i);
  check('no pop before the cork runs out; shaking only in the last 3 s', pre.bloat === CORKED && pre.state !== ROCKET && pre.shakeTime < 0.3, JSON.stringify(pre));
  await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return !!u && u.cork <= 1.5; }, i, 10000);
  check('in the last 3 s it shakes (the tell)', (await uni(i)).shakeTime > 1.3);
  const popped = await stateIs(i, ROCKET, 4000);
  const r1 = await ev(() => window.__game.rockets());
  const u = await uni(i);
  check('the cork pops after 14 s: balloon rocket, the cork is gone, still bloated', popped && r1.pops === r0.pops + 1 && u.bloat === BLOATED && u.cork === 0, JSON.stringify({ popped, pops: r1.pops, bloat: u.bloat }));
  // A clamp holding a corked unicorn when the cork pops: the clamp springs.
  await startAt(240, -100);
  const j = await spawn(240, -140, 0, false, CORKED);
  await fast(4);
  await until((j) => { const u = window.__game.unicorns().find((v) => v.i === j); return !!u && u.cork <= 4; }, j, 20000);
  await fast(1);
  await ev((j) => { const u = window.__game.unicorns().find((v) => v.i === j); window.__game.placeClampAt(u.x, u.z); }, j);
  const held = await stateIs(j, TANGLED, 3000);
  const flew = await stateIs(j, ROCKET, 8000);
  const c = await ev(() => window.__game.clamps());
  check('a clamp holds a corked unicorn; when the cork pops it rockets and the clamp is left sprung', held && flew && c.hold === 0 && c.sprung === 1, JSON.stringify({ held, flew, c }));
}

async function testBarnAndRefill() {
  await startAt(60, 0, { corks: 0, canisters: 2, canisterFuel: 9, ranch: { res: [1, 0, 0] } });
  check('HUD: no corks: the Toot Tap button dims', await ev(() => document.getElementById('btnCork').classList.contains('is-empty')));
  await startAt(0, 9, { corks: 0, canisters: 2, canisterFuel: 9, ranch: { res: [1, 0, 0] } });
  await waitGame(0.5);
  const h = await hunt();
  const r = await ranch();
  check('at the barn the canisters bank as Rainbow Fuel and the corks refill', h.canisters === 0 && h.canisterFuel === 0 && r.res[0] === 10 && h.corks === CORKS, JSON.stringify({ h: { c: h.canisters, f: h.canisterFuel, corks: h.corks }, res: r.res }));
  check('the canister count hides at 0', await ev(() => document.getElementById('canisters').classList.contains('is-hidden')));
  await startAt(0, -101.5, { corks: 1 });
  await waitGame(0.5);
  check('corks refill at a pickup post', (await hunt()).corks === CORKS);
}

async function testFaint() {
  await startAt(200, 100, { pips: 1, canisters: 2, canisterFuel: 6, cart: [{ color: 3, big: false }], ranch: { res: [0, 0, 0] } });
  await spawnAndNet(200, 100, 0, false, 0);
  await reachTie();
  await ev(() => window.__game.forceJet(0));
  await until(() => window.__game.jet().fired >= 1 && !window.__game.jet().on, null, 5000);
  await ev(() => window.__game.botOff());
  // The faint wakes the player in the barn: the lost canisters must not bank there.
  await waitGame(1);
  const h = await hunt();
  const r = await ranch();
  check('a faint loses the canisters with the cargo (nothing banked at the barn)', h.faints === 1 && h.canisters === 0 && h.canisterFuel === 0 && r.res[0] === 0, JSON.stringify({ faints: h.faints, canisters: h.canisters, res: r.res }));
}

async function testShare() {
  const n = 20000;
  const b = await ev((n) => window.__game.bloatRoll(n), n);
  check('12% of natural spawns come bloated', Math.abs(b / n - 0.12) < 0.012, String(b / n));
}

async function testSave() {
  await startAt(60, 0, { corks: 1, canisters: 2, canisterFuel: 9 });
  const s = await ev(() => { localStorage.removeItem('prismatic-rancher.save'); dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('prismatic-rancher.save')); });
  check('the current save keeps corks and canisters', s.v === SAVE_V && s.corks === 1 && s.canisters === 2 && s.canisterFuel === 9, JSON.stringify({ corks: s.corks, canisters: s.canisters, canisterFuel: s.canisterFuel }));
  await startAt(60, 0, { corks: 1, canisters: 2, canisterFuel: 9 });
  const h = await hunt();
  check('a v11 save restores them', h.corks === 1 && h.canisters === 2 && h.canisterFuel === 9);
  await startAt(60, 0, { corks: 99, canisters: 1, canisterFuel: 100 });
  const b = await hunt();
  check('bad saved values are clamped (corks 3, canister fuel at most 6 each)', b.corks === CORKS && b.canisters === 1 && b.canisterFuel === 2 * CAN, JSON.stringify(b));
  await startAt(60, 0, { corks: 2, canisters: -4 });
  const c = await hunt();
  check('negative canisters read as none', c.canisters === 0 && c.canisterFuel === 0);
  await startAt(60, 0, { nets: 4 }, 10);
  const m = await hunt();
  check('a v10 save migrates: 3 corks, no canisters, nets kept', m.corks === CORKS && m.canisters === 0 && m.nets === 4, JSON.stringify(m));
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testRocketNet, testRocketClamp, testWaddle, testCork, testCorkedCatch, testPop, testBarnAndRefill, testFaint, testShare, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run (incl. no cork pop without its tell)', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await startAt(60, 0);
  const i = await spawn(60, -8, 0, false, BLOATED);
  await ev((i) => window.__game.breakToot(i), i);
  check('the monitor fires on a planted cork clock', await until(() => window.__game.violations().some((x) => x.includes('cork')), null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT toot ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
