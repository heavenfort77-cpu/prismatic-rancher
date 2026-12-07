// Hunt logic check (Batch 2a), laptop size. Waiting phases (tangle window, net flight,
// noticing) run at 8x game speed (owner rule 12); steering phases run at 1x, because the
// bot is steered from outside the page and would overshoot between polls at 8x.
// Usage: node tools/check-hunt.cjs dist/index.html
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

// Start play at x,z through a version 2 save (with optional extra fields).
async function startAt(x, z, extra) {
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

// Steers the bot toward x,z until close, by game state.
async function walkTo(x, z) {
  for (let k = 0; k < 400; k++) {
    const s = await ev(() => window.__game.state());
    const dx = x - s.x;
    const dz = z - s.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.2) break;
    await ev(([a, b]) => window.__game.bot(a, b, true), [dx / d, dz / d]);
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

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  for (const t of [testNetTieDeliver, testBreakFree, testBig, testMissedNet, testNotice, testSaves, testPing, testNaturalSpawns]) await t();
  const v = await ev(() => window.__game.violations());
  check('invariants held through every step', v.length === 0, v.slice(0, 3).join(' | '));
  await ev(() => window.__game.breakInvariant());
  check('invariant monitor fires on a planted fault', await until(() => window.__game.violations().length > 0, null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT hunt ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
