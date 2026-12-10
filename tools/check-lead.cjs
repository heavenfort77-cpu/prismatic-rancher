// Lead check (Batch 5c.2): leading the tamed Elder home, its spot, the jackpot and the ending.
// A tamed Elder follows on the lead (its body 2 m from the player's, never over 4.6 m/s) and the
// player walks (no run); it stays when the player leaves the volcano ring (craters do not), and no
// new wild Elder appears while it is tamed; a knockdown drops the lead (it stands, the reach ring
// shows, the hook, a press re-clips and fires no net); a faint loses a led or dropped Elder (a new
// wild one on the next visit); in the yard it walks to its spot (10, 15.2) and waits; the intake
// panel's third row shows it with Harvest (key 3; Busy while the belt holds anything); sent, it
// rides alone and pays the jackpot (3x a big gold: 174, 300, 90; x1.5 on a hit); the first Elder
// harvest ever shows the credits 2 s after the burst (play held, closable after 3 s, seen saved),
// later ones do not; the tamed Elder and a riding Elder are saved, bad saved values read as none,
// v22 migrates. Invariant monitor throughout, and fires on a planted Elder on the player.
// Usage: node tools/check-lead.cjs dist/index.html [testA,testB]
// Expected values from the stated design (GDD 14 items 233 to 238, built numbers 251 on), not CONFIG:
// gap 2 (bodies 2.4 and 0.45: centres 4.85), lead 4.6 m/s, walk 4.2; spot (10, 15.2); jackpot 174,
// 300, 90, hit x1.5 (261, 450, 135); credits 2 s after, closable after 3 s.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
let browser = null;
const HOT = { x: 560, z: 0 };
const INTAKE = { x: 4.6, z: 13.2 };
const SPOT = { x: 10, z: 15.2 };
const KEEP = 2.4 + 0.45 + 2;
const LED = 4;
const DROPPED = 5;
const TO_SPOT = 6;
const SPOTP = 7;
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
const state = () => ev(() => window.__game.state());
const elder = () => ev(() => window.__game.elder());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const now = async () => (await state()).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 180000);
}
const gear = { waders: 1, earmuffs: 1, suit: 1, harness: 1 };
async function start(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    window.__game.botOff();
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, Object.assign({ shop: gear }, extra || {}), version || SAVE_V]);
  await waitGame(0.2);
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const snap = () => ev(() => ({ t: window.__game.state().t, e: window.__game.elder(), s: window.__game.state(), h: window.__game.hunt() }));
// A led Elder 5 m east of a player starting at x, z.
async function leadAt(at) {
  await start(at);
  await ev(([x, z]) => window.__game.tame(x + 5, z), [at.x, at.z]);
  await waitGame(0.2);
}

async function testFollow() {
  await leadAt(HOT);
  await ev(() => window.__game.bot(-1, 0, true));
  await waitGame(3);
  const a = await snap();
  await waitGame(2);
  const b = await snap();
  await ev(() => window.__game.botOff());
  const vp = dist(b.s, a.s) / (b.t - a.t);
  const ve = dist(b.e, a.e) / (b.t - a.t);
  check('leading: the player walks, no run (4.2 m/s with run held)', Math.abs(vp - 4.2) < 0.05 && a.e.rodeo.leading, vp.toFixed(3));
  check('the Elder follows at the player\'s pace, its body 2 m from theirs', Math.abs(ve - 4.2) < 0.1 && Math.abs(dist(b.s, b.e) - KEEP) < 0.05, ve.toFixed(3) + ' gap ' + dist(b.s, b.e).toFixed(3));
  await waitGame(1.5);
  const c = await snap();
  await waitGame(1);
  const d = await snap();
  check('standing still: it stops at the gap', dist(c.e, d.e) < 1e-6 && Math.abs(dist(d.s, d.e) - KEEP) < 0.05);
  // Far ahead (a launch): it closes no faster than 4.6 m/s.
  await ev(() => { const s = window.__game.state(); window.__game.placeElder(s.x + 30, s.z); });
  const e = await snap();
  await waitGame(2);
  const f = await snap();
  const vf = dist(f.e, e.e) / (f.t - e.t);
  check('far behind it closes at no more than 4.6 m/s', vf <= 4.61 && vf > 4.4, vf.toFixed(3));
}

async function testRing() {
  // A crater from the wild Elder's blast first, then it is tamed (the visit's craters stay).
  await start({ x: 500, z: 0 });
  await ev(() => { window.__game.elderClock(1e6); window.__game.blastAt(500, 10); });
  await until(() => window.__game.elder().blasts > 0, null, 5000);
  await ev(() => window.__game.tame(505, 0));
  await waitGame(0.2);
  const b0 = await elder();
  await ev(() => window.__game.bot(-1, 0, true));
  await until(() => window.__game.state().ring !== 3, null, 30000);
  await waitGame(0.3);
  const out = await snap();
  check('leaving the volcano ring: the led Elder comes along, the craters do not', out.e.on && out.e.phase === LED && out.e.live === 0 && b0.live === 1 && dist(out.s, out.e) < KEEP + 1, JSON.stringify([out.e.phase, out.e.live, b0.live]));
  await ev(() => window.__game.bot(1, 0, true));
  await until(() => window.__game.state().ring === 3, null, 30000);
  await waitGame(2);
  await ev(() => window.__game.botOff());
  const back = await elder();
  check('back in the volcano: no new wild Elder, no blasts while it is tamed', back.appeared === 1 && back.phase === LED && back.blasts === 1, JSON.stringify([back.appeared, back.phase, back.blasts]));
}

async function testDrop() {
  await leadAt({ x: 200, z: 0 });
  await ev(() => window.__game.knock());
  await waitGame(0.1);
  const d = await snap();
  check('a knockdown drops the lead: it stands where it is', d.e.phase === DROPPED && !d.e.rodeo.leading && d.e.rodeo.drops === 1);
  await waitGame(2);
  const d2 = await snap();
  check('dropped: it stays put, the reach ring shows', Math.abs(d2.e.x - d.e.x) < 1e-9 && d2.e.ringShown && d2.e.ringUse === 1);
  await ev(() => window.__game.bot(-1, 0, true));
  await waitGame(1);
  const r = await snap();
  await waitGame(1);
  const r2 = await snap();
  await ev(() => window.__game.botOff());
  const v = dist(r2.s, r.s) / (r2.t - r.t);
  check('without the lead the player can run again', v > 7, v.toFixed(2));
  await ev(() => { const e = window.__game.elder(); window.__game.placeElder(e.x, e.z); });
  const s = await state();
  await ev(([x, z]) => window.__game.placeElder(x + 4.5, z), [s.x, s.z]);
  await waitGame(0.1);
  const h = await elder();
  check('within reach the hook shows', h.rodeo.canClip && h.hud.hook);
  const n0 = (await ev(() => window.__game.hunt())).nets;
  await ev(() => window.__game.action(1));
  await waitGame(0.2);
  const re = await snap();
  check('a press clips it back on: led again, no net fired', re.e.phase === LED && re.e.rodeo.releads === 1 && re.h.nets === n0);
}

async function testLose() {
  await leadAt({ x: 200, z: 0 });
  await ev(() => { window.__game.setPips(1); window.__game.knock(); });
  await waitGame(0.2);
  const f = await snap();
  check('a faint while leading loses it', f.h.faints === 1 && !f.e.on && f.e.rodeo.lost === 1 && !f.e.rodeo.leading);
  await leadAt({ x: 200, z: 0 });
  await ev(() => window.__game.knock());
  await waitGame(0.1);
  await ev(() => { window.__game.setPips(1); window.__game.knock(); });
  await waitGame(0.2);
  const g = await snap();
  check('a faint with the lead dropped loses it too', g.h.faints === 1 && !g.e.on && g.e.rodeo.lost === 1, JSON.stringify([g.h.faints, g.h.knocks, g.e.on, g.e.phase, g.e.rodeo.lost, g.e.rodeo.drops]));
  await start(HOT);
  check('lost: the next volcano visit has a new wild Elder', (await elder()).appeared === 1 && (await elder()).phase === 0);
}

async function testHome() {
  await leadAt({ x: 40, z: 0 });
  await ev(() => window.__game.bot(-1, 0, false));
  await until(() => window.__game.elder().phase === 6, null, 30000);
  const to = await snap();
  check('led into the yard: it lets go of the lead and walks to its spot', to.e.phase === TO_SPOT && !to.e.rodeo.leading);
  await ev(() => window.__game.botOff());
  await until(() => window.__game.elder().phase === 7, null, 30000);
  const at = await snap();
  check('it waits at its spot beside the harvester', Math.abs(at.e.x - SPOT.x) < 1e-6 && Math.abs(at.e.z - SPOT.z) < 1e-6 && at.e.rodeo.atSpot && at.e.rodeo.delivered === 1);
  // Straight to the spot at 3 m/s: the walk takes its distance over 3 m/s of game time.
  const want = dist(to.e, SPOT) / 3;
  check('it walks straight to the spot at 3 m/s', Math.abs((at.t - to.t) - want) < 0.15, (at.t - to.t).toFixed(3) + ' vs ' + want.toFixed(3));
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('at the spot: saved', saved.elder && saved.elder.phase === SPOTP, JSON.stringify(saved.elder));
  await ev(() => window.__game.setHunger && window.__game.setHunger(0, 0));
  await waitGame(3);
  check('it never moves from the spot', Math.abs((await elder()).x - SPOT.x) < 1e-6);
  // A dropped Elder in the yard goes to the spot too.
  await start({ x: 20, z: 4 });
  await ev(() => window.__game.tame(14, 4, 5));
  await until(() => window.__game.elder().phase === 7, null, 30000);
  check('a dropped Elder in the yard walks to its spot', (await elder()).phase === SPOTP);
}

async function testIntake() {
  await start(INTAKE, { ranch: { harvests: 3 }, harv: { rider: { color: 0, big: false, gene: 0 }, queue: [], debris: 0, pay: [] }, elder: { phase: SPOTP, x: 10, z: 15.2 } });
  const busy = { shown: !(await has('penRow2', 'is-hidden')), label: await text('btnHarv2'), off: await has('btnHarv2', 'is-off'), sw: await text('penSwatch2') };
  check('the intake panel shows the Elder row, Busy while the belt holds a unicorn', busy.shown && busy.label === 'Busy' && busy.off && busy.sw === 'Elder', JSON.stringify(busy));
  await page.keyboard.press('Digit3');
  await waitGame(0.2);
  check('busy: key 3 sends nothing', (await elder()).phase === SPOTP);
  await start(INTAKE, { ranch: { harvests: 3 }, elder: { phase: SPOTP, x: 10, z: 15.2 } });
  check('belt empty: Harvest', (await text('btnHarv2')) === 'Harvest' && !(await has('btnHarv2', 'is-off')));
  const p0 = (await ev(() => window.__game.ranch())).penned;
  await page.keyboard.press('Digit3');
  await waitGame(0.2);
  const e = await elder();
  const h = await ev(() => window.__game.harv());
  check('key 3 sends it: it rides the belt alone, gone from its spot, the row hides', !e.on && !e.rodeo.atSpot && h.phase === 1 && h.elder === 1 && h.queued === 0 && (await has('penRow2', 'is-hidden')));
  check('it joins the ranch count as it is sent', (await ev(() => window.__game.ranch())).penned === p0 + 1);
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('sent: saved as a riding Elder, no tamed Elder', saved.harv.rider && saved.harv.rider.elder === true && !saved.elder, JSON.stringify(saved.harv.rider));
}

// Sends the Elder from the intake and waits for its pop (a tap at the mouth when hit is set).
async function popElder(hit, extra) {
  await start(INTAKE, Object.assign({ ranch: { harvests: 3 }, elder: { phase: SPOTP, x: 10, z: 15.2 } }, extra || {}));
  await ev(() => window.__game.sendElder());
  if (hit) {
    // Tap in the sweet zone, in the page call that sees the marker inside it.
    await until(() => { const h = window.__game.harv(); if (h.phase === 2 && h.mark >= 0.65 && h.mark <= 0.75) { window.__game.action(1); return true; } return false; }, null, 30000);
  }
  await until(() => window.__game.harv().elderPops > 0, null, 30000);
  return ev(() => window.__game.harv());
}

async function testJackpot() {
  const h = await popElder(false, { ending: { seen: 1 } });
  check('the jackpot: 3x a big gold (174, 300, 90)', h.yields.join() === '174,300,90' && h.pops === 1, h.yields.join());
  check('its debris stays inside the pool', h.debris + h.overflow >= 3 && h.debris <= 30, String(h.debris));
  const g = await popElder(true, { ending: { seen: 1 } });
  check('a hit in the sweet zone: x1.5 (261, 450, 135)', g.yields.join() === '261,450,135' && g.grade === 2, g.yields.join());
}

async function testEnding() {
  await popElder(false);
  const t0 = await now();
  const early = await ev(() => window.__game.ending());
  check('no credits in the first moment after the burst', early.scene === 'play' && early.wait > 0);
  await until(() => window.__game.ending().scene === 'ending', null, 10000);
  const t1 = await now();
  const e = await ev(() => window.__game.ending());
  check('the credits show 2 s after the first Elder harvest, with the old poacher line', e.shown && t1 - t0 >= 1.8 && t1 - t0 <= 2.2 && /Biggest pop/.test(e.line) && e.seen === 1, (t1 - t0).toFixed(3));
  check('the close button waits', !e.closeShown);
  await ev(() => window.__game.closeEnding());
  check('closing before 3 s does nothing', (await ev(() => window.__game.ending())).scene === 'ending');
  const tA = await now();
  await page.waitForTimeout(800);
  check('play is held while the credits show', (await now()) === tA);
  await until(() => window.__game.ending().closeShown, null, 10000);
  const c = await ev(() => window.__game.ending());
  check('after 3 s the close button shows', c.closeShown && c.shownT >= 3 - 1e-6, c.shownT.toFixed(3));
  await ev(() => document.getElementById('btnEndClose').click());
  await waitGame(0.2);
  check('closed: back to play in the yard, the debris still on the floor', (await ev(() => window.__game.ending())).scene === 'play' && (await ev(() => window.__game.harv())).debris > 0);
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('the ending is saved as seen', saved.ending && saved.ending.seen === 1, JSON.stringify(saved.ending));
  await popElder(false, { ending: { seen: 1 } });
  await waitGame(4);
  check('a later Elder harvest pays without the credits', (await ev(() => window.__game.ending())).scene === 'play' && (await ev(() => window.__game.ending())).plays === 0);
}

async function testSave() {
  await leadAt({ x: 200, z: 0 });
  await ev(() => window.__game.bot(-1, 0, false));
  await waitGame(1);
  await ev(() => window.__game.botOff());
  const raw = await ev(() => { window.__game.knock(); window.__game.botOff(); return null; });
  await waitGame(0.1);
  const before = await elder();
  await ev(() => window.__game.continueRun());
  await waitGame(0.2);
  const after = await elder();
  check('a dropped Elder is saved and loads in place', raw === null && after.on && after.phase === DROPPED && Math.abs(after.x - before.x) < 1e-6, JSON.stringify([after.phase, after.x, before.x]));
  await start({ x: 200, z: 0 }, { elder: { phase: LED, x: 205, z: 0 } });
  check('a saved led Elder loads on the lead', (await elder()).phase === LED && (await elder()).rodeo.leading);
  for (const bad of [{ phase: 9, x: 1, z: 1 }, { phase: LED, x: NaN, z: 0 }, { phase: LED, x: 900, z: 0 }, 'x']) {
    await start({ x: 200, z: 0 }, { elder: bad });
    const b = await elder();
    if (b.on) check('bad saved Elder reads as none ' + JSON.stringify(bad), false);
  }
  check('bad saved Elders read as none (4 cases)', true);
  await start({ x: 200, z: 0 }, { shop: gear }, 22);
  check('a v22 save migrates: harness kept, no tamed Elder, the ending not seen', !(await elder()).on && (await ev(() => window.__game.shop())).harness === 1 && (await ev(() => window.__game.ending())).seen === 0);
  await start(INTAKE, { ranch: { harvests: 3 }, harv: { rider: { elder: true }, queue: [], debris: 0, pay: [] }, ending: { seen: 1 } });
  const h0 = await ev(() => window.__game.harv());
  await until(() => window.__game.harv().elderPops > 0, null, 30000);
  const h1 = await ev(() => window.__game.harv());
  check('a saved riding Elder rides again and pays the jackpot', h0.elder === 1 && h1.yields.join() === '174,300,90', h1.yields.join());
  const [a, b] = await ev(() => { window.__game.tame(205, 0); const a = window.__game.elder(); window.__game.runAway(600); return [a, window.__game.elder()]; });
  check('frozen while away', a.x === b.x && a.phase === b.phase);
}

(async () => {
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testFollow, testRing, testDrop, testLose, testHome, testIntake, testJackpot, testEnding, testSave]) {
    if (only && !only.includes(t.name)) continue;
    try {
      await t();
    } catch (e) {
      check(t.name + ' ran to the end', false, e.message.split('\n')[0]);
    }
  }
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await leadAt({ x: 200, z: 0 });
  await ev(() => window.__game.breakLead());
  check('the monitor fires on the spot flag without the Elder at its spot', await until(() => window.__game.violations().some((x) => x.includes('at spot true')), null, 3000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT lead ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
