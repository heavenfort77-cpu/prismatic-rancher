// Hunt logic check (Batches 2a and 2b), laptop size. Waiting phases (tangle window, net flight,
// noticing) run at 8x game speed (owner rule 12); steering phases run at 1x, because the
// bot is steered from outside the page and would overshoot between polls at 8x.
// Usage: node tools/check-hunt.cjs dist/index.html [testA,testB]
// Scripted through window.__game; waits on game state with caps. Every step runs the
// invariant monitor (nets conserved, cart in bounds, meters in range, no bolt without a
// full tell); the monitor is proven live by breaking one rule at the end.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const S = { WANDER: 1, IDLE: 2, ALERT: 3, FLEE: 4, SLOWED: 5, TANGLED: 6 };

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

// Violations are kept per run by the game; the harness collects them before each new run.
const seenViolations = [];
async function collectViolations() {
  for (const v of await ev(() => window.__game.violations())) seenViolations.push(v);
}

// Start play at x,z through a version 2 save (with optional extra fields).
async function startAt(x, z, extra) {
  await collectViolations();
  await ev(([x, z, extra]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v: 2, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [x, z, extra]);
}
const fast = (n) => ev((n) => window.__game.fast(n), n);
// Waits until the game clock has moved on by secs (game time, not wall time).
async function waitGame(secs) {
  const t0 = (await ev(() => window.__game.state())).t;
  await until((t) => window.__game.state().t > t, t0 + secs, 10000);
}
const uni = (i) => ev((i) => window.__game.unicorns().find((u) => u.i === i) || null, i);
const huntState = () => ev(() => window.__game.hunt());

// Spawn a unicorn 6 m north, aim north and fire in the same frame (the net lands before any tell ends).
async function spawnAndNet(color, big, x, z) {
  return ev(([c, b, x, z]) => {
    const i = window.__game.spawnAt(x, z - 6, c, b);
    window.__game.bot(0, 0, false, 0, -1);
    window.__game.action(1);
    return i;
  }, [color, big, x, z]);
}

async function testNetTieDeliver() {
  await startAt(60, 0);
  const i = await spawnAndNet(0, false, 60, 0);
  check('net hit tangles a normal unicorn', await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 6; }, i, 5000));
  check('a net that catches is spent', (await huntState()).nets === 5);
  await ev(() => window.__game.bot(0, -1, false, 0, -1));
  check('tie prompt when in reach', await until(() => {
    if (window.__game.hunt().tieTarget < 0) return false;
    window.__game.bot(0, 0, false, 0, -1);
    return true;
  }, null, 8000));
  await ev(() => window.__game.action(30));
  check('mashing ties it into the cart', await until(() => window.__game.hunt().cart === 1, null, 3000));
  await ev(() => { window.__game.botOff(); });
  await walkTo(0, 9);
  const h = await huntState();
  check('barn unloads the cart and refills nets', h.cart === 0 && h.delivered === 1 && h.nets === 6, JSON.stringify(h));
  check('delivery autosaves', await ev(() => window.__game.state().saved && JSON.parse(localStorage.getItem('prismatic-rancher.save')).delivered[0] === 1));
}

// Steers the bot toward x,z until close, by game state (running unless quiet).
async function walkTo(x, z, quiet) {
  for (let k = 0; k < 400; k++) {
    const s = await ev(() => window.__game.state());
    const dx = x - s.x;
    const dz = z - s.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.2) break;
    await ev(([a, b, r]) => window.__game.bot(a, b, r), [dx / d, dz / d, !quiet]);
    await page.waitForTimeout(30);
  }
  await ev(() => window.__game.botOff());
  await waitGame(0.1);
}

async function testBreakFree() {
  await startAt(80, 0);
  const i = await spawnAndNet(4, false, 80, 0);
  await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 6; }, i, 5000);
  await ev(() => window.__game.bot(0, 0, false, 0, -1));
  await fast(8);
  const ok = await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 4; }, i, 10000);
  const u = await uni(i);
  check('window running out: it breaks free, flees and is wary', ok && u && u.wary > 0, u ? `state ${u.state} wary ${u.wary.toFixed(1)}` : 'gone');
}

async function testBig() {
  await startAt(200, 0);
  const i = await spawnAndNet(1, true, 200, 0);
  check('big type: one net slows it', await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 5; }, i, 5000));
  // Aim at where it is now and fire, in one call; the cooldown has passed by the slow state.
  await until(() => window.__game.hunt().nets === 5, null, 2000);
  // A press during the 0.35 s gun cooldown is dropped by design: wait it out in game time.
  await waitGame(0.4);
  await ev((i) => {
    const u = window.__game.unicorns().find((v) => v.i === i);
    const s = window.__game.state();
    const dx = u.x - s.x;
    const dz = u.z - s.z;
    const d = Math.hypot(dx, dz);
    window.__game.bot(0, 0, false, dx / d, dz / d);
    window.__game.action(1);
  }, i);
  const second = await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 6; }, i, 5000);
  const u2 = await uni(i);
  check('big type: second net tangles it', second, u2 ? `state ${u2.state} nets ${(await huntState()).nets}` : 'gone');
}

async function testMissedNet() {
  await startAt(100, 40);
  await ev(() => { window.__game.bot(0, 0, false, 0, 1); window.__game.action(1); });
  await until(() => window.__game.hunt().nets === 5, null, 3000);
  await until(() => window.__game.netsLanded() === 1, null, 3000);
  await walkTo(100, 40 + 14.6);
  check('missed net lands and is picked back up', await until(() => window.__game.hunt().nets === 6, null, 3000));
}

// R2: six missed nets left lying far out left the barn giving none back.
async function testMissedNetsHome() {
  await startAt(0, -60, { nets: 6 });
  for (let k = 0; k < 6; k++) {
    await ev(() => { window.__game.bot(0, -0.01, false, 0, -1); window.__game.action(1); });
    await waitGame(0.5);
  }
  await ev(() => window.__game.botOff());
  await waitGame(1);
  const a = await huntState();
  const lie = await ev(() => window.__game.netsLanded());
  check('six shots at nothing: six nets lie in the field, none in hand', a.nets === 0 && lie === 6, `${a.nets} in hand, ${lie} lying`);
  await walkTo(0, -8);
  await until(() => window.__game.hunt().nets === 6, null, 3000);
  const b = await huntState();
  check('back at the barn all six are in hand again', b.nets === 6 && (await ev(() => window.__game.netsLanded())) === 0, `${b.nets} in hand`);
}

async function testNotice() {
  await startAt(120, 0);
  const i = await ev(() => window.__game.spawnAt(126, 0, 0, false));
  await fast(8);
  await ev(() => window.__game.bot(-1, 0, true));
  check('running nearby: it shows the tell, then bolts', await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 4; }, i, 5000));
  await ev(() => window.__game.botOff());
  const quiet = await ev(() => window.__game.spawnAt(140, 0, 0, false));
  const before = await uni(quiet);
  const t0 = (await ev(() => window.__game.state())).t;
  await until((t) => window.__game.state().t > t + 2, t0, 5000);
  const after = await uni(quiet);
  check('a far, quiet player is not noticed', after && after.state !== 3 && after.state !== 4, `${before && before.state}->${after && after.state}`);
}

async function testSaves() {
  await collectViolations();
  await ev(() => { localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: 1, x: 50, z: 0 })); window.__game.continueRun(); });
  const s = await ev(() => window.__game.state());
  const h = await huntState();
  check('version 1 save migrates', Math.abs(s.x - 50) < 0.5 && h.nets === 6 && h.cart === 0);
  await startAt(40, 0, { nets: 4, cart: [{ color: 3, big: false }], delivered: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
  await waitGame(0.2);
  const h2 = await huntState();
  check('version 2 save restores nets, cart and stash', h2.nets === 4 && h2.cart === 1 && h2.delivered === 1, JSON.stringify(h2));
}

async function testPing() {
  await startAt(150, 0);
  await ev(() => window.__game.spawnAt(150, 30, 9, false));
  await waitGame(0.3);
  // Other unicorns may ping too: look for this one's pip (black, step 9, gem) among those shown.
  const pings = await ev(() => [...document.querySelectorAll('.ping:not(.is-hidden)')].map((p) => ({ gem: p.classList.contains('is-gem'), text: p.textContent })));
  check('off-screen unicorn shows a ping with its pip', pings.some((p) => p.gem && p.text === '9'), JSON.stringify(pings));
}

async function testNaturalSpawns() {
  await startAt(90, 0);
  check('unicorns spawn around the player', await until(() => window.__game.unicorns().length >= 3, null, 8000));
}


// ===== Batch 2b: clamps, bait, gas, pips, faint, posts =====
const stateOf = (i) => ev((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u ? u.state : -1; }, i);
async function gameNow() { return (await ev(() => window.__game.state())).t; }

// Set a clamp, a unicorn steps on it: held at the clamp; tie it; the sprung clamp comes back.
async function testClampHold() {
  await startAt(60, 40);
  await ev(() => { window.__game.bot(0, 0, false, 0, -1); });
  await waitGame(0.1);
  await ev(() => window.__game.press('clamp', 1));
  await waitGame(0.1);
  const h = await huntState();
  const c = await ev(() => window.__game.clamps());
  check('clamp key sets a clamp ahead (3 to 2 in hand)', h.clamps === 2 && c.set === 1, JSON.stringify(c));
  const i = await ev(() => window.__game.spawnAt(60, 40 - 0.9, 0, false));
  check('a unicorn stepping on a clamp is held there', await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 6; }, i, 3000));
  await ev(() => window.__game.action(30));
  check('clamp catch ties into the cart', await until(() => window.__game.hunt().cart === 1, null, 3000));
  check('sprung clamp is picked back up by walking over it', await until(() => window.__game.hunt().clamps === 3, null, 3000), JSON.stringify(await ev(() => window.__game.clamps())));
  await ev(() => window.__game.botOff());
}

// Rarer colours dodge an unbaited clamp; a dropped portion beside it stops the dodge.
async function testClampDodge() {
  await startAt(60, -60);
  await ev(() => window.__game.placeClampAt(70, -60));
  const rare = await ev(() => window.__game.spawnAt(70, -60, 5, false));
  await waitGame(0.6);
  check('rare unicorn (step 6) dodges an unbaited clamp', (await stateOf(rare)) !== 6, 'state ' + (await stateOf(rare)));
  await ev(() => window.__game.placeClampAt(70, -70));
  const wary = await ev(() => window.__game.spawnAt(70, -70, 0, false, 20));
  await waitGame(0.6);
  check('wary unicorn dodges an unbaited clamp', (await stateOf(wary)) !== 6, 'state ' + (await stateOf(wary)));
  await startAt(60, -60);
  await ev(() => { window.__game.bot(0, 0, false, 0, -1); window.__game.press('drops', 1); });
  await waitGame(0.1);
  await ev(() => window.__game.press('clamp', 1));
  await waitGame(0.1);
  await ev(() => window.__game.botOff());
  const baited = await ev(() => window.__game.spawnAt(60, -60.9, 5, false));
  check('rare unicorn is held by a baited clamp', await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 6; }, baited, 3000));
}

// Herding: a fleeing unicorn runs straight into a clamp in its path.
async function testHerd() {
  await startAt(120, -80);
  const i = await ev(() => window.__game.spawnAt(120, -84, 0, false));
  await ev(() => window.__game.bot(0, -1, true));
  const fled = await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 4; }, i, 5000);
  await ev(() => window.__game.botOff());
  await waitGame(0.8);
  const u = await ev((i) => window.__game.unicorns().find((v) => v.i === i), i);
  const s = await ev(() => window.__game.state());
  const d = Math.hypot(u.x - s.x, u.z - s.z);
  const ax = u.x + ((u.x - s.x) / d) * 3;
  const az = u.z + ((u.z - s.z) / d) * 3;
  await ev(([x, z]) => window.__game.placeClampAt(x, z), [ax, az]);
  check('herded: a fleeing unicorn runs into a clamp in its path', fled && await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 6; }, i, 4000));
}

// Drop a portion, walk off: a calm unicorn walks over and stands eating; a wary one ignores it.
async function testBaitDrop() {
  await startAt(130, 40);
  await ev(() => window.__game.press('drops', 1));
  await waitGame(0.1);
  check('drop key drops one portion', (await huntState()).bait === 3 && (await ev(() => window.__game.baits())).drops === 1);
  await walkTo(130, 56);
  const calm = await ev(() => window.__game.spawnAt(130, 28, 0, false));
  const wary = await ev(() => window.__game.spawnAt(118, 40, 1, false, 40));
  await fast(8);
  check('a calm unicorn walks to dropped bait and eats', await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 8; }, calm, 8000));
  await waitGame(8);
  const w = await ev((i) => window.__game.unicorns().find((v) => v.i === i), wary);
  check('it keeps eating while the portion lasts; the wary one ignores it', (await stateOf(calm)) === 8 && w && w.state !== 7 && w.state !== 8, `calm ${await stateOf(calm)} wary ${w && w.state}`);
  // Head down: walking up quietly in front of an eating unicorn is not seen.
  await fast(1);
  const u = await ev((i) => window.__game.unicorns().find((v) => v.i === i), calm);
  await walkTo(u.x, u.z + 6.5, true);
  await waitGame(1.5);
  const s = await ev(() => window.__game.state());
  const d = Math.hypot(s.x - u.x, s.z - u.z);
  check('an eating unicorn does not see a quiet player in front of it', (await stateOf(calm)) === 8 && d < 8.5, `state ${await stateOf(calm)} dist ${d.toFixed(1)}`);
  await walkTo(130, 56, true);
  await fast(8);
  check('the portion runs out after about 30 s', await until(() => window.__game.baits().drops === 0, null, 8000));
  await fast(1);
}

// Throw a handful: it splits into bits; a unicorn that sees one eats it for about 3 s.
async function testBaitThrow() {
  await startAt(150, -40);
  await ev(() => { window.__game.bot(0, 0, false, 0, -1); window.__game.press('throws', 1); });
  await waitGame(0.6);
  await ev(() => window.__game.botOff());
  check('throw splits a portion into 3 bits', (await ev(() => window.__game.baits())).bits === 3 && (await huntState()).bait === 3);
  await walkTo(150, -26);
  const i = await ev(() => window.__game.spawnAt(150, -48, 0, false));
  await fast(4);
  await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 8; }, i, 6000);
  const t0 = await gameNow();
  const eaten = await until(() => window.__game.baits().bits === 2, null, 6000);
  const dt = (await gameNow()) - t0;
  check('a unicorn eats one thrown bit for about 3 s', eaten && dt > 2.6 && dt < 3.6, 'eat ' + dt.toFixed(2) + ' s');
  await fast(1);
}

// Tangle a unicorn and stand in tie reach (no mashing), facing it.
async function tieReady(x, z, color) {
  const i = await spawnAndNet(color || 0, false, x, z);
  await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 6; }, i, 5000);
  await ev(() => window.__game.bot(0, -1, false, 0, -1));
  await until(() => {
    if (window.__game.hunt().tieTarget < 0) return false;
    window.__game.bot(0, 0, false, 0, -1);
    return true;
  }, null, 8000);
  await waitGame(0.2);
  return i;
}

async function jetDone(n) {
  return until((n) => window.__game.jet().fired >= n && !window.__game.jet().on, n, 5000);
}

async function testGas() {
  await startAt(200, -100, { cart: [{ color: 2, big: false }] });
  await tieReady(200, -100);
  await ev(() => window.__game.forceJet(1));
  const j = await ev(() => window.__game.jet());
  await jetDone(1);
  const h1 = await huntState();
  check('smear jet: tell of at least 0.4 s, then smear, no pip used', j.on && j.tellMax >= 0.4 && h1.smear > 0 && h1.pips === 3, JSON.stringify({ tellMax: j.tellMax, smear: h1.smear, pips: h1.pips }));
  check('smear overlay shown', await ev(() => !document.getElementById('smear').classList.contains('is-hidden')));
  await ev(() => window.__game.forceJet(2));
  await jetDone(2);
  const x0 = (await ev(() => window.__game.state())).x;
  await ev(() => window.__game.bot(1, 0, false, 0, -1));
  await waitGame(0.5);
  const x1 = (await ev(() => window.__game.state())).x;
  await ev(() => window.__game.bot(0, 0, false, 0, -1));
  const h2 = await huntState();
  check('reverse jet: movement runs backwards, no pip used', h2.reverse > 0 && x1 < x0 - 0.3 && h2.pips === 3, `dx ${(x1 - x0).toFixed(2)}`);
  await waitGame(4.2);
  // Dodge: walk out of the ring during the tell.
  await startAt(220, -100);
  await tieReady(220, -100);
  await ev(() => { window.__game.forceJet(0); });
  await until(() => window.__game.jet().on, null, 2000);
  await ev(() => window.__game.bot(1, 0, false, 0, -1));
  await jetDone(1);
  await ev(() => window.__game.bot(0, 0, false, 0, -1));
  const h3 = await huntState();
  check('walking out of the ring during the tell dodges the jet', h3.knocks === 0 && h3.pips === 3 && (await ev(() => window.__game.jet())).hits === 0);
  // Launch that hits: newest catch drops out and bolts wary; one pip used.
  await startAt(240, -100, { cart: [{ color: 2, big: false }] });
  await tieReady(240, -100);
  await ev(() => window.__game.forceJet(0));
  await jetDone(1);
  const h4 = await huntState();
  const out = await ev(() => window.__game.unicorns().filter((u) => u.color === 2 && u.state === 4 && u.wary > 0).length);
  check('launch: knocked down, one pip used, newest catch bolts wary', h4.knocks === 1 && h4.pips === 2 && h4.down > 0 && h4.cart === 0 && h4.dropped === 1 && out >= 1, JSON.stringify({ k: h4.knocks, pips: h4.pips, down: h4.down, cart: h4.cart, out }));
  await waitGame(1.4);
  await ev(() => window.__game.botOff());
}

async function testFaint() {
  await startAt(200, 100, { pips: 1, cart: [{ color: 3, big: false }] });
  await tieReady(200, 100);
  await ev(() => window.__game.forceJet(0));
  await jetDone(1);
  await ev(() => window.__game.botOff());
  const h = await huntState();
  const s = await ev(() => window.__game.state());
  const card = await ev(() => !document.getElementById('faint').classList.contains('is-hidden'));
  check('third knockdown faints: wake in the barn, cargo lost, pips refilled', h.faints === 1 && h.cart === 0 && h.pips === 3 && Math.hypot(s.x, s.z - 9) < 0.5 && card, JSON.stringify({ faints: h.faints, cart: h.cart, pips: h.pips, x: s.x, z: s.z, card }));
}

async function testReverseSetting() {
  await ev(() => window.__game.setReverse(false));
  const off = await ev(() => window.__game.gasPick(3000));
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.settings')).reverse);
  await ev(() => window.__game.setReverse(true));
  const on = await ev(() => window.__game.gasPick(3000));
  check('reverse switched off in settings never comes; on, it does', off[2] === 0 && off[0] > 0 && off[1] > 0 && on[2] > 0 && saved === false, JSON.stringify({ off, on }));
  // R3 (owner 2026-12-10): in the meadow a launch is 1 in 10, elsewhere 4 in 10.
  const m = await ev(() => window.__game.gasPick(6000, 0));
  check('meadow gas seldom launches (10%), elsewhere 40%', Math.abs(m[0] / 6000 - 0.1) < 0.02 && Math.abs(on[0] / 3000 - 0.4) < 0.04, `${(m[0] / 60).toFixed(1)}%, ${(on[0] / 30).toFixed(1)}%`);
}

async function testPost() {
  await startAt(0, -90, { nets: 2, pips: 1 });
  // Aim 1.6 m short of the post (its body stops the player): walkTo stops within 1.2 m,
  // so the player ends up inside the 3 m refill radius.
  await walkTo(0, -98.4);
  await until(() => window.__game.hunt().nets === 6, null, 2000);
  const s = await ev(() => window.__game.state());
  const h = await huntState();
  check('pickup post refills nets and pips', h.nets === 6 && h.pips === 3, JSON.stringify({ nets: h.nets, pips: h.pips, distToPost: Math.hypot(s.x, s.z + 100).toFixed(2) }));
}

async function testBarnRestockAndRestart() {
  await startAt(0, 16);
  await ev(() => { window.__game.bot(0, 0, false, 0, 1); window.__game.press('clamp', 1); window.__game.press('throws', 1); });
  await waitGame(0.6);
  await ev(() => window.__game.botOff());
  await walkTo(0, 24);
  const away = await huntState();
  await walkTo(0, 9);
  const home = await huntState();
  const c = await ev(() => window.__game.clamps());
  // 4d: bait comes only from the kettle; the barn no longer restocks it (changed on purpose).
  check('barn brings clamps home; bait is not restocked (4d: kettle only)', away.clamps === 2 && away.bait === 3 && home.clamps === 3 && home.bait === 3 && c.set === 0, JSON.stringify({ away: [away.clamps, away.bait], home: [home.clamps, home.bait] }));
  await ev(() => { window.__game.placeClampAt(5, 30); window.__game.press('drops', 1); });
  await waitGame(0.2);
  await collectViolations();
  await ev(() => window.__game.newRun());
  await waitGame(0.2);
  const r = await ev(() => ({ h: window.__game.hunt(), c: window.__game.clamps(), b: window.__game.baits(), j: window.__game.jet() }));
  check('new run clears clamps, bait and gas', r.h.clamps === 3 && r.h.bait === 4 && r.h.pips === 3 && r.c.set === 0 && r.b.drops === 0 && r.b.bits === 0 && !r.j.on, JSON.stringify(r.c));
}

async function testSaveV3() {
  await collectViolations();
  await ev(() => { localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: 3, x: 40, z: 0, nets: 5, pips: 2, bait: 1 })); window.__game.continueRun(); });
  await waitGame(0.2);
  const h = await huntState();
  check('version 3 save restores pips and bait (clamps back in hand)', h.pips === 2 && h.bait === 1 && h.clamps === 3 && h.nets === 5, JSON.stringify({ pips: h.pips, bait: h.bait, clamps: h.clamps }));
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  // Optional 2nd argument: comma-separated test names to run only those (mutation checks).
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testNetTieDeliver, testBreakFree, testBig, testMissedNet, testMissedNetsHome, testNotice, testSaves, testPing, testNaturalSpawns,
    testClampHold, testClampDodge, testHerd, testBaitDrop, testBaitThrow, testGas, testFaint, testReverseSetting, testPost, testBarnRestockAndRestart, testSaveV3]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  const v = seenViolations;
  check('invariants held through every step, every run', v.length === 0, v.slice(0, 3).join(' | '));
  // Plant the fault away from the barn and posts (their refills would repair it at once).
  await startAt(40, 0);
  await ev(() => window.__game.breakInvariant());
  check('invariant monitor fires on a planted fault', await until(() => window.__game.violations().length > 0, null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT hunt ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
