// Elder check (Batch 5b.2): the Elder Mega-Unicorn in Cake Volcano. One per visit, appearing
// 40 to 50 m away along the ring on entry, not in the wild unicorn pool; walks 1.4 m/s, closes on
// a player in sight (35 m) to 14 m and never nearer, wanders farther off, a 2.4 m circle the player
// cannot walk into; blasts: the first tell no sooner than 3 s after it sees the player, then 6 to 9 s
// apart, each a 1.0 s tell (red ring at the locked spot, the Elder stands still) before a knockdown
// of a player inside 3 m (suit and earmuffs do not help), dodged by walking out, never a downed
// player; wild unicorns in the ring thrown on the rocket flight; craters of 2.5 m the player and
// unicorns cannot enter, a body under a new one pushed out, a pool of 12 with the oldest reused,
// none within 4 m of a post or a wild patch; all gone when the player leaves the ring (walk out or
// faint), a reload, frozen while away; uncatchable (a net passes and lands, a clamp stays set, bait
// does not lure, the Toot Tap does nothing); an edge ping off screen within 60 m, none on screen or
// farther, nothing on the minimap. Invariant monitor throughout, and fires on a planted short tell.
// Usage: node tools/check-elder.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 195 to 203), not from CONFIG:
// appear 40 to 50 m; walk 1.4; sight 35; keep 14; body 2.4; first blast 3 s; gap 6 to 9 s; tell 1.0;
// blast 3 m; crater 2.5 m, pool 12, clear 4 m of posts and patches; ping 60 m; player body 0.45.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
let browser = null;
const HOT = { x: 560, z: 0 };
const POST5 = { x: -390, z: -390 };
const PLAYER_R = 0.45;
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
const hunt = () => ev(() => window.__game.hunt());
const elder = () => ev(() => window.__game.elder());
const now = async () => (await state()).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 180000);
}
const gear = () => ({ shop: { waders: 1, earmuffs: 1, suit: 1 } });
async function start(at, extra) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    window.__game.botOff();
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, Object.assign(gear(), extra || {}), SAVE_V]);
  await waitGame(0.2);
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const gap = (e, s) => Math.hypot(e.x - s.x, e.z - s.z);
// One read of game time, the Elder and the player together.
const snap = () => ev(() => ({ t: window.__game.state().t, e: window.__game.elder(), s: window.__game.state(), h: window.__game.hunt() }));
const quiet = () => ev(() => window.__game.elderClock(1e6));
// A blast tell at x, z, then wait until it has gone off.
async function blastAt(x, z) {
  const b = (await elder()).blasts;
  await ev(([x, z]) => window.__game.blastAt(x, z), [x, z]);
  await until((b) => window.__game.elder().blasts > b, b, 20000);
  await quiet();
}

async function testAppear() {
  await start({ x: 0, z: -30 });
  const m = await elder();
  check('no Elder outside the volcano', !m.on && !m.bodyShown && m.appeared === 0);
  const bad = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const r = 500 + k * 15;
    // The spot is read in the first drawn frame after it appears (5e.1: a read 0.2 s later let it
    // wander up to 0.28 m first: 39.89 m once, under the 40 m arc's 39.99 m chord).
    await collectViolations();
    await ev(([x, z, extra, v]) => {
      window.__game.botOff();
      localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra)));
      window.__game.continueRun();
      window.__game.fast(1);
      window.__appear = null;
      const base = window.__game.elder().appeared;
      const tick = () => {
        const e = window.__game.elder();
        if (e.appeared > base) window.__appear = { e, s: window.__game.state() };
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, [Math.cos(a) * r, Math.sin(a) * r, gear(), SAVE_V]);
    await until(() => window.__appear !== null, null, 10000);
    const s = await ev(() => window.__appear);
    const d = gap(s.e, s.s);
    const er = Math.hypot(s.e.x, s.e.z);
    if (!(s.e.on && s.e.appeared === 1 && d >= 39.9 && d <= 50.01 && er >= 484 - 0.01 && er <= 636 + 0.01 && s.e.bodyShown)) bad.push([k, d.toFixed(2), er.toFixed(1), s.e.appeared]);
  }
  check('on entry one Elder appears 40 to 50 m away along the ring (8 spots)', bad.length === 0, JSON.stringify(bad));
  check('it is not a wild unicorn (the pool stays empty)', (await ev(() => window.__game.unicorns())).length === 0);
  await start({ x: 474, z: 0 });
  check('none in the caverns', !(await elder()).on);
  await ev(() => window.__game.bot(1, 0, true));
  await until(() => window.__game.elder().on, null, 20000);
  const s = await snap();
  await ev(() => window.__game.botOff());
  check('running out into the volcano: it appears on entry, 40 to 50 m away', s.s.ring === 3 && s.e.appeared === 1 && gap(s.e, s.s) >= 39.5 && gap(s.e, s.s) <= 50.5, gap(s.e, s.s).toFixed(2));
}

async function testMove() {
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(590, 0));
  const a = await snap();
  await waitGame(3);
  const b = await snap();
  const v = Math.hypot(b.e.x - a.e.x, b.e.z - a.e.z) / (b.t - a.t);
  check('in sight it walks toward the player at 1.4 m/s', Math.abs(v - 1.4) < 0.03 && b.e.x < a.e.x, v.toFixed(3));
  await until(() => { const e = window.__game.elder(); const s = window.__game.state(); return Math.hypot(e.x - s.x, e.z - s.z) <= 14.05; }, null, 60000);
  let near = 99;
  for (let i = 0; i < 10; i++) {
    const s = await snap();
    near = Math.min(near, gap(s.e, s.s));
    await waitGame(0.2);
  }
  check('it closes to 14 m and never nearer', near >= 13.99 && near <= 14.05, near.toFixed(3));
  await ev(() => window.__game.placeElder(560, 60));
  const c = await snap();
  await waitGame(3);
  const d = await snap();
  const w = Math.hypot(d.e.x - c.e.x, d.e.z - c.e.z) / (d.t - c.t);
  check('out of sight it wanders, no faster than 1.4 m/s, inside the ring', w <= 1.41 && Math.hypot(d.e.x, d.e.z) >= 483.99 && gap(d.e, d.s) > 35, w.toFixed(3));
  await ev(() => window.__game.placeElder(565, 0));
  await ev(() => window.__game.bot(1, 0, false));
  await waitGame(2);
  await ev(() => window.__game.botOff());
  const e = await snap();
  check('the player cannot walk into the Elder (2.4 m body)', gap(e.e, e.s) >= 2.4 + PLAYER_R - 0.02 && gap(e.e, e.s) <= 2.4 + PLAYER_R + 0.2, gap(e.e, e.s).toFixed(3));
}

async function testBlast() {
  await start(HOT);
  await ev(() => window.__game.placeElder(580, 0));
  await until(() => window.__game.elder().seen, null, 5000);
  const seen = await snap();
  // The tell's start and the hit are stamped in the first drawn frame after each (5e.1: a poll
  // that saw the tell late made the tell-to-hit gap read 0.967). A frame can hold several steps,
  // so the tell's start is the stamp less the tell time already run, which must fit inside that
  // frame (so a wrong tell timer cannot hide itself); the hit stamp can only be late.
  await ev(() => {
    window.__tellAt = null;
    window.__tellFits = null;
    window.__hitAt = null;
    let prev = window.__game.state().t;
    const tick = () => {
      const e = window.__game.elder();
      const t = window.__game.state().t;
      if (window.__tellAt === null && e.phase === 1) {
        window.__tellAt = t - e.told;
        window.__tellFits = e.told >= 0 && e.told <= t - prev + 1e-6;
      }
      if (window.__hitAt === null && e.hits > 0) window.__hitAt = t;
      prev = t;
      if (window.__hitAt === null) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await until(() => window.__game.elder().phase === 1, null, 20000);
  const tell = await snap();
  check('the first tell starts no sooner than 3 s after it sees the player', tell.t - seen.t >= 2.95 && tell.t - seen.t <= 3.2, (tell.t - seen.t).toFixed(3));
  check('the tell locks where the player stands and shows the ring', Math.abs(tell.e.bx - tell.s.x) < 0.05 && Math.abs(tell.e.bz - tell.s.z) < 0.05 && tell.e.ringShown, JSON.stringify([tell.e.bx.toFixed(2), tell.s.x.toFixed(2)]));
  await waitGame(0.5);
  const mid = await snap();
  check('the Elder stands still through its tell', Math.abs(mid.e.x - tell.e.x) < 1e-6 && Math.abs(mid.e.z - tell.e.z) < 1e-6 && mid.e.phase === 1);
  await until(() => window.__game.elder().hits > 0, null, 5000);
  const hit = await snap();
  await until(() => window.__hitAt !== null, null, 5000);
  const told = await ev(() => window.__tellAt);
  const fits = await ev(() => window.__tellFits);
  hit.t = await ev(() => window.__hitAt);
  check('after the full 1.0 s tell the blast knocks the player down (suit and earmuffs on)', fits && hit.t - told >= 0.98 && hit.t - told <= 1.1 && hit.h.knocks === 1 && hit.h.pips === 2, (hit.t - told).toFixed(3));
  check('a crater at the blast centre; the player is not left inside it', hit.e.live === 1 && Math.abs(hit.e.craters[0].x - tell.e.bx) < 1e-6 && dist(hit.s, { x: tell.e.bx, z: tell.e.bz }) >= 2.5 + PLAYER_R - 0.05, dist(hit.s, { x: tell.e.bx, z: tell.e.bz }).toFixed(3));
  await waitGame(1.5);
  const after = await snap();
  check('thrown away from the centre', dist(after.s, { x: tell.e.bx, z: tell.e.bz }) > 4, dist(after.s, { x: tell.e.bx, z: tell.e.bz }).toFixed(2));
  const gaps = [];
  let last = hit.t;
  for (let n = 0; n < 2; n++) {
    await ev(() => window.__game.setPips(3));
    const b = (await elder()).blasts;
    await until((b) => window.__game.elder().phase === 1 && window.__game.elder().blasts === b, b, 20000);
    const t2 = await now();
    gaps.push(+(t2 - last).toFixed(3));
    await until((b) => window.__game.elder().blasts > b, b, 5000);
    last = await now();
  }
  check('later blasts come 6 to 9 s apart while the player is in sight', gaps.every((g) => g >= 5.95 && g <= 9.05), gaps.join());
}

async function testDodge() {
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(590, 0));
  const s = await state();
  await ev(([x, z]) => window.__game.blastAt(x, z), [s.x, s.z]);
  await ev(() => window.__game.bot(-1, 0, false));
  await until(() => window.__game.elder().blasts > 0, null, 5000);
  await ev(() => window.__game.botOff());
  const e = await snap();
  check('walking out of the ring inside the tell dodges the blast', e.e.hits === 0 && e.h.knocks === 0 && e.e.blasts === 1 && dist(e.s, s) > 3, dist(e.s, s).toFixed(2));
  // A downed player is not hit again: a second tell aimed where the thrown player lands.
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(600, 0));
  const p = await state();
  // Standing on the centre, the player is thrown straight away from the Elder (at 600, 0), pushed to
  // the crater's rim and slides to about 5.75 m from the centre (measured). The second tell is
  // started in the same page call that sees the first hit.
  const lx = p.x - 5.75;
  const lz = p.z;
  await ev(([x, z]) => window.__game.blastAt(x, z), [p.x, p.z]);
  await until(([x, z]) => { if (window.__game.elder().hits < 1) return false; window.__game.blastAt(x, z); return true; }, [lx, lz], 5000);
  // The player's place and state just before the blast goes off (inside the ring, still down).
  await until(() => window.__game.elder().phase === 1 && window.__game.elder().tellLeft < 0.12, null, 5000);
  const pre = await snap();
  await until(() => window.__game.elder().blasts > 1, null, 5000);
  const r = await snap();
  const inRing = dist(pre.s, { x: lx, z: lz });
  check('a knocked-down player is not hit again', pre.h.down > 0 && inRing <= 3 && r.e.hits === 1 && r.h.knocks === 1, inRing.toFixed(2) + ' down ' + pre.h.down.toFixed(2));
}

async function testThrow() {
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(560, 100));
  // Thrown toward the player, so it lands inside the despawn distance.
  const i = await ev(() => window.__game.spawnAt(579.5, 0, 0, false));
  const j = await ev(() => window.__game.spawnAt(580, 6, 1, false));
  const before = (await ev(() => window.__game.rockets())).blasted;
  await blastAt(580, 0);
  const u = await ev(() => window.__game.unicorns());
  const a = u.find((x) => x.i === i);
  const b = u.find((x) => x.i === j);
  check('a wild unicorn inside the blast ring flies (the rocket flight); one outside does not', a && a.state === 9 && b && b.state !== 9 && (await ev(() => window.__game.rockets())).blasted === before + 1, JSON.stringify([a && a.state, b && b.state]));
  await waitGame(1.4);
  const a2 = (await ev(() => window.__game.unicorns())).find((x) => x.i === i);
  check('it is thrown away from the centre, then lands dazed', a2 && Math.hypot(a2.x - 580, a2.z) > 15 && a2.x < 580 && a2.state === 10, a2 && Math.hypot(a2.x - 580, a2.z).toFixed(1));
  await waitGame(2.2);
  const a3 = (await ev(() => window.__game.unicorns())).find((x) => x.i === i);
  check('then flees (nothing is hurt)', a3 && a3.state === 4, a3 ? String(a3.state) : 'gone');
}

async function testCraters() {
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(560, 100));
  await blastAt(566, 0);
  await ev(() => window.__game.bot(1, 0, false));
  let min = 99;
  for (let k = 0; k < 15; k++) {
    min = Math.min(min, dist(await state(), { x: 566, z: 0 }));
    await waitGame(0.2);
  }
  await ev(() => window.__game.botOff());
  check('the player cannot walk into a crater', min >= 2.5 + PLAYER_R - 0.02 && min <= 2.5 + PLAYER_R + 0.2, min.toFixed(3));
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(560, 100));
  await blastAt(566, 0);
  const i = await ev(() => window.__game.spawnAt(562, 0, 0, false, 10));
  await ev(() => window.__game.bot(1, 0, true));
  let um = 99;
  for (let k = 0; k < 12; k++) {
    const u = (await ev(() => window.__game.unicorns())).find((x) => x.i === i);
    if (u) um = Math.min(um, Math.hypot(u.x - 566, u.z));
    await waitGame(0.15);
  }
  await ev(() => window.__game.botOff());
  check('a fleeing wild unicorn cannot run into a crater', um >= 2.5 && um < 99, um.toFixed(3));
  // Pool of 12: the oldest is reused.
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(560, 100));
  await ev(() => window.__game.fast(4));
  const spots = [];
  for (let k = 0; k < 14; k++) spots.push([600, -60 + 8 * k]);
  for (const [x, z] of spots) await blastAt(x, z);
  await ev(() => window.__game.fast(1));
  const e = await elder();
  const at = (x, z) => e.craters.some((c) => Math.abs(c.x - x) < 1e-6 && Math.abs(c.z - z) < 1e-6);
  check('12 craters at most; the oldest are reused', e.live === 12 && e.stamped === 14 && !at(...spots[0]) && !at(...spots[1]) && at(...spots[12]) && at(...spots[13]), e.live + ' ' + e.stamped);
  check('craters are one mesh, shown while any exists', e.pitsShown);
  // Never within 4 m of a post or a wild patch.
  await start({ x: POST5.x + 15, z: POST5.z });
  await quiet();
  await ev(() => window.__game.placeElder(-390, -500));
  await blastAt(POST5.x + 6.4, POST5.z);
  const p1 = await elder();
  await blastAt(POST5.x + 6.6, POST5.z);
  const p2 = await elder();
  check('no crater within 4 m of post 5 (centre 6.4 m: none; 6.6 m: one)', p1.live === 0 && p1.skipped === 1 && p2.live === 1, p1.live + ' ' + p2.live);
  const q = (await ev(() => window.__game.crops())).patches.slice(54)[0];
  await start({ x: q.x + 15, z: q.z });
  await quiet();
  await ev(([x, z]) => window.__game.placeElder(x, z), [q.x * 1.15, q.z * 1.15]);
  await blastAt(q.x + 6.4, q.z);
  const w1 = await elder();
  await blastAt(q.x + 6.6, q.z);
  const w2 = await elder();
  check('no crater within 4 m of a wild patch', w1.live === 0 && w1.skipped === 1 && w2.live === 1, w1.live + ' ' + w2.live);
}

async function testReset() {
  await start({ x: 492, z: 0 });
  await quiet();
  const first = await snap();
  await blastAt(first.e.x, first.e.z + 0.1);
  check('a crater exists before leaving', (await elder()).live === 1);
  await ev(() => window.__game.bot(-1, 0, true));
  await until(() => window.__game.state().ring === 2, null, 10000);
  await waitGame(0.2);
  const out = await snap();
  check('leaving the ring: the Elder and every crater are gone, nothing drawn', !out.e.on && out.e.live === 0 && !out.e.bodyShown && !out.e.pitsShown && !out.e.ringShown && out.e.resets === 1);
  await ev(() => window.__game.bot(1, 0, true));
  await until(() => window.__game.elder().on, null, 10000);
  const back = await snap();
  await ev(() => window.__game.botOff());
  check('back in: a new Elder 40 to 50 m away, no craters', back.e.appeared === 2 && back.e.live === 0 && gap(back.e, back.s) >= 39.5 && gap(back.e, back.s) <= 50.5, gap(back.e, back.s).toFixed(2));
  await start(HOT);
  await quiet();
  await ev(() => window.__game.setPips(1));
  await ev(() => window.__game.placeElder(600, 0));
  const s = await state();
  await blastAt(s.x, s.z);
  await waitGame(0.2);
  const f = await snap();
  check('a faint from a blast ends the visit (back at the barn, no Elder, no craters)', f.h.faints === 1 && f.s.ring === 0 && !f.e.on && f.e.live === 0, JSON.stringify([f.h.faints, f.s.ring, f.e.on]));
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(600, 0));
  await blastAt(600, 10);
  const r = await ev(() => { window.__game.continueRun(); return window.__game.elder(); });
  await waitGame(0.2);
  const r2 = await elder();
  check('a reload in the volcano: no craters, a new Elder appears as on entry', r.live === 0 && r2.on && r2.appeared === 1 && r2.live === 0 && r2.blasts === 0);
  check('nothing of the Elder is in the save', !/elder|crater/i.test(await ev(() => localStorage.getItem('prismatic-rancher.save') || '')));
  // Before and after in one page call: no play step between them.
  const [a, b] = await ev(() => { window.__game.elderClock(5); const a = window.__game.elder(); window.__game.runAway(600); return [a, window.__game.elder()]; });
  check('frozen while away (clock, place and blasts unchanged)', b.clock === a.clock && b.x === a.x && b.z === a.z && b.blasts === a.blasts, b.clock + ' ' + a.clock);
}

async function testUncatchable() {
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(566, 0));
  const n0 = await hunt();
  const l0 = await ev(() => window.__game.netsLanded());
  await ev(() => { window.__game.bot(0, 0, false, 1, 0); window.__game.action(1); });
  const landed = await until((l) => window.__game.netsLanded() > l, l0, 4000);
  await ev(() => window.__game.botOff());
  check('a net passes through the Elder and lands (recoverable)', landed && (await hunt()).nets === n0.nets - 1 && (await elder()).on && (await ev(() => window.__game.unicorns())).length === 0);
  const e = await elder();
  await ev(([x, z]) => window.__game.placeClampAt(x, z), [e.x, e.z]);
  await waitGame(2);
  const c = await ev(() => window.__game.clamps());
  check('a clamp under the Elder is not triggered', c.set === 1 && c.sprung === 0 && c.hold === 0, JSON.stringify(c));
  await ev(() => window.__game.placeElder(563, 0));
  const k0 = await hunt();
  await ev(() => window.__game.press('cork'));
  await waitGame(0.3);
  const k1 = await hunt();
  check('the Toot Tap does nothing to it', k1.corks === k0.corks && k1.corked === 0);
  await ev(() => window.__game.placeElder(580, 0));
  await ev(() => window.__game.press('drops', 1));
  await waitGame(0.3);
  const dropped = (await ev(() => window.__game.baits())).drops;
  await waitGame(6);
  const s = await snap();
  check('bait at the player\'s feet does not draw it nearer than 14 m', dropped >= 1 && gap(s.e, s.s) >= 13.99, dropped + ' ' + gap(s.e, s.s).toFixed(2));
}

async function testPing() {
  await start(HOT);
  await quiet();
  await waitGame(0.2);
  const hidden = () => ev(() => document.querySelector('.ping--elder').classList.contains('is-hidden'));
  check('off screen within 60 m: the edge ping shows', (await elder()).pingShown && !(await hidden()));
  await ev(() => window.__game.placeElder(566, 0));
  await waitGame(0.2);
  check('on screen: no ping', !(await elder()).pingShown && (await hidden()));
  await ev(() => window.__game.placeElder(560, 75));
  await waitGame(0.2);
  check('farther than 60 m: no ping', !(await elder()).pingShown && (await hidden()));
  await ev(() => window.__game.placeElder(570, 0));
  await waitGame(0.3);
  const mm = await ev(() => window.__game.minimap());
  const cx = mm.size / 2;
  const off = 10 * mm.k;
  const onElder = mm.marks.filter((m) => !m.edge && [[cx + off, cx], [cx - off, cx], [cx, cx + off], [cx, cx - off]].some(([x, y]) => Math.abs(m.x - x) < 3 && Math.abs(m.y - y) < 3));
  check('the Elder is not on the minimap', onElder.length === 0, JSON.stringify(onElder));
  await start({ x: 400, z: 0 });
  await waitGame(0.2);
  check('out of the volcano: no ping', await hidden());
}

(async () => {
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testAppear, testMove, testBlast, testDodge, testThrow, testCraters, testReset, testUncatchable, testPing]) {
    if (only && !only.includes(t.name)) continue;
    try {
      await t();
    } catch (e) {
      check(t.name + ' ran to the end', false, e.message.split('\n')[0]);
    }
  }
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await start(HOT);
  const s = await state();
  await ev(([x, z]) => window.__game.breakElder(x, z), [s.x, s.z]);
  check('the monitor fires on a blast hit without its full tell', await until(() => window.__game.violations().some((x) => x.includes('elder blast hit without a full tell')), null, 3000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT elder ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
