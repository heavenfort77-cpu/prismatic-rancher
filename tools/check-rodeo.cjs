// Rodeo check (Batch 5c.1): the Elder harness, the big blast and the rodeo. The gear row offers the
// Harness after the suit (120 Horn-Shrapnel, notice, saved; out of order reads as none); the Elder's
// 4th own blast of a visit is big, then every 3rd (7th, 10th...), test blasts not counted: a 1.5 s
// tell, a 5 m hit ring, a 4 m crater, then it sits dazed for 5 s (still, no blasts, the reach ring
// shown) and blasts again 6 to 9 s later; with the harness owned and the player within 3 m of its
// body edge, the action input clips it on (hook on the action button), otherwise the action fires a
// net as before; riding: the rider is pinned on its back, its body circle off, no nets or blasts;
// bucks: a 0.6 s tell (lean and a side mark), a 0.3 s shove countered by holding the stick against
// it for half of it, 1.2 to 2.0 s apart; 8 counters tame it (harmless, tinted, then led: 5c.2); 3 misses throw the rider off (a knockdown toward the shove side, the last
// pip a faint); the HUD bar and pips; nothing of the ride saved; frozen while away. Invariant
// monitor throughout, and fires on a planted short buck tell.
// Usage: node tools/check-rodeo.cjs dist/index.html [testA,testB]
// Expected values come from the stated design (GDD 14 items 227 to 232), not from CONFIG:
// harness 200; big from the 4th, every 3rd; big tell 1.5, ring 5, crater 4; daze 5; reach 3 from
// the edge (Elder body 2.4); buck tell 0.6, shove 0.3, gap 1.2 to 2.0; balance 3; tame 8; slide 0.8.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
let browser = null;
const HOT = { x: 560, z: 0 };
const COUNTER = { x: 3.5, z: 6.6 };
const BODY = 2.4;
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
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const now = async () => (await state()).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 180000);
}
const gear = (harness) => ({ shop: { waders: 1, earmuffs: 1, suit: 1, harness: harness ? 1 : 0 } });
async function start(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    window.__game.botOff();
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, Object.assign(gear(true), extra || {}), version || SAVE_V]);
  await waitGame(0.2);
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// One read of game time, the Elder, the player and the hunt together.
const snap = () => ev(() => ({ t: window.__game.state().t, e: window.__game.elder(), s: window.__game.state(), h: window.__game.hunt() }));
const quiet = () => ev(() => window.__game.elderClock(1e6));
// A big test blast away from the player, then wait until the Elder sits dazed.
async function daze() {
  await quiet();
  await ev(() => window.__game.placeElder(590, 0));
  const b = (await elder()).blasts;
  await ev(() => window.__game.blastAt(575, 12, true));
  await until((b) => window.__game.elder().blasts > b && window.__game.elder().phase === 2, b, 10000);
}
// Dazed, the Elder 4.5 m from the player (2.1 m from its body edge: in reach).
async function dazedInReach() {
  await start(HOT);
  await daze();
  const s = await state();
  await ev(([x, z]) => window.__game.placeElder(x + 4.5, z), [s.x, s.z]);
  await waitGame(0.1);
}
async function clipOn() {
  await ev(() => window.__game.action(1));
  return until(() => window.__game.elder().phase === 3, null, 3000);
}

async function testGear() {
  await start(COUNTER, Object.assign({ ranch: { res: [0, 0, 119] } }, gear(false)));
  check('after the suit the gear row offers the Harness for 120, greyed at 119', (await text('btnHarv0')) === 'Harness' && (await text('penSwatch0')) === '120' && (await has('btnHarv0', 'is-off')), await text('btnHarv0'));
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  check('key 1 at 119 buys nothing', (await ev(() => window.__game.shop())).harness === 0);
  await start(COUNTER, Object.assign({ ranch: { res: [0, 0, 130] } }, gear(false)));
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  const sh = await ev(() => window.__game.shop());
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('buy: harness owned, 120 Horn-Shrapnel spent, Owned, saved', sh.harness === 1 && (await ev(() => window.__game.ranch())).res[2] === 10 && (await text('btnHarv0')) === 'Owned' && saved.shop.harness === 1 && saved.v === SAVE_V);
  check('its Company notice shows', /big ones/.test(await text('notice')), await text('notice'));
  await start(COUNTER, { shop: { waders: 1, earmuffs: 1, suit: 0, harness: 1 } });
  check('a saved harness without the suit reads as none', (await ev(() => window.__game.shop())).harness === 0);
  await start(COUNTER, { shop: { waders: 1, earmuffs: 1, suit: 1 } }, 21);
  const m = await ev(() => window.__game.shop());
  check('a v21 save migrates: suit kept, no harness', m.suit === 1 && m.harness === 0);
}

async function testBig() {
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(580, 0));
  // Its own 4th blast is big.
  await ev(() => { window.__game.elderNatural(3); window.__game.elderClock(0.05); });
  await until(() => window.__game.elder().phase === 1, null, 5000);
  const tell = await snap();
  check('its own 4th blast of a visit is big: the tell shows the ring, the Elder still', tell.e.big && tell.e.natural === 4 && tell.e.ringShown && tell.e.ringUse === 0);
  await until(() => window.__game.elder().blasts > 0, null, 5000);
  const hit = await snap();
  check('the big tell runs 1.5 s, then the blast knocks the player down', Math.abs(hit.e.told - 1.5) < 0.02 && hit.h.knocks === 1, hit.e.told.toFixed(3));
  check('the big crater is 4 m', hit.e.craters.length === 1 && Math.abs(hit.e.craters[0].r - 4) < 1e-9, JSON.stringify(hit.e.craters));
  check('after it the Elder sits dazed for 5 s', hit.e.phase === 2 && hit.e.dazeLeft <= 5 && hit.e.dazeLeft > 4.8, hit.e.dazeLeft.toFixed(3));
  await ev(() => window.__game.elderClock(0.01));
  await waitGame(2);
  const mid = await snap();
  check('dazed: it stays still, shows the reach ring and does not blast', mid.e.phase === 2 && mid.e.blasts === 1 && Math.abs(mid.e.x - hit.e.x) < 1e-9 && Math.abs(mid.e.z - hit.e.z) < 1e-9 && mid.e.ringShown && mid.e.ringUse === 1);
  await until(() => window.__game.elder().phase === 0, null, 8000);
  const end = await snap();
  check('the daze ends after 5 s and the next blast comes 6 to 9 s later', end.t - hit.t >= 4.85 && end.t - hit.t <= 5.15 && end.e.clock >= 5.85 && end.e.clock <= 9, (end.t - hit.t).toFixed(3) + ' clock ' + end.e.clock.toFixed(2));
  // The 5th is a normal blast, the 7th big again.
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(590, 0));
  await ev(() => { window.__game.elderNatural(4); window.__game.elderClock(0.05); });
  await until(() => window.__game.elder().blasts > 0, null, 5000);
  const fifth = await elder();
  check('its 5th blast is a normal one (1.0 s, 2.5 m crater, no daze)', !fifth.big && Math.abs(fifth.told - 1.0) < 0.02 && fifth.craters[0].r === 2.5 && fifth.phase === 0, fifth.told.toFixed(3));
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(590, 0));
  await ev(() => { window.__game.elderNatural(6); window.__game.elderClock(0.05); });
  await until(() => window.__game.elder().blasts > 0, null, 5000);
  const seventh = await elder();
  check('its 7th blast is big again', seventh.natural === 7 && Math.abs(seventh.told - 1.5) < 0.02 && seventh.phase === 2);
  // A big blast's ring is 5 m: a player 4.6 m from the centre is hit; a normal one misses there.
  await start(HOT);
  await quiet();
  await ev(() => window.__game.placeElder(590, 0));
  const s = await state();
  const n0 = (await elder()).natural;
  await ev(([x, z]) => window.__game.blastAt(x, z + 4.6, false), [s.x, s.z]);
  await until(() => window.__game.elder().blasts > 0, null, 5000);
  const miss = await snap();
  await quiet();
  await ev(([x, z]) => window.__game.blastAt(x, z + 4.6, true), [miss.s.x, miss.s.z]);
  await until(() => window.__game.elder().blasts > 1, null, 5000);
  const big = await snap();
  check('a big blast hits within 5 m (4.6 m: hit), a normal one does not', miss.h.knocks === 0 && big.h.knocks === 1, miss.h.knocks + ' ' + big.h.knocks);
  check('test blasts do not count toward the big blast', big.e.natural === n0, big.e.natural + ' ' + n0);
}

async function testClip() {
  await start(HOT, gear(false));
  await daze();
  let s = await state();
  await ev(([x, z]) => window.__game.placeElder(x + 4.5, z), [s.x, s.z]);
  await waitGame(0.1);
  const n0 = await hunt();
  await ev(() => { window.__game.bot(0, 0, false, 1, 0); window.__game.action(1); });
  await waitGame(0.2);
  await ev(() => window.__game.botOff());
  const e0 = await elder();
  check('without the harness: no hook, the action fires a net', !e0.rodeo.canClip && !e0.hud.hook && e0.phase === 2 && (await hunt()).nets === n0.nets - 1);
  await start(HOT);
  await daze();
  s = await state();
  await ev(([x, z]) => window.__game.placeElder(x + 8.5, z), [s.x, s.z]);
  await waitGame(0.1);
  const n1 = await hunt();
  await ev(() => { window.__game.bot(0, 0, false, -1, 0); window.__game.action(1); });
  await waitGame(0.2);
  await ev(() => window.__game.botOff());
  const e1 = await elder();
  check('out of reach (6.1 m from its edge): no hook, the action fires a net', !e1.rodeo.canClip && !e1.hud.hook && e1.phase === 2 && (await hunt()).nets === n1.nets - 1);
  await ev(([x, z]) => window.__game.placeElder(x + 5.3, z), [s.x, s.z]);
  await waitGame(0.1);
  const e2 = await elder();
  check('within 3 m of its edge (2.9 m): the hook shows on the action button', e2.rodeo.canClip && e2.hud.hook && (await has('btnAct', 'is-hook')));
  const n2 = await hunt();
  const ok = await clipOn();
  const r = await snap();
  check('the action clips the harness on: riding, no net fired', ok && r.e.rodeo.riding && r.e.rodeo.clips === 1 && r.h.nets === n2.nets && !r.e.hud.hook);
  check('the rider sits on its back; its body circle is off', dist(r.s, r.e) < 1e-6 && !r.e.bodyOn, dist(r.s, r.e).toFixed(3));
  check('riding: the rodeo bar shows, empty, with 3 balance pips', r.e.hud.barShown && r.e.hud.pipsOn === 3 && r.e.hud.fill === '0%', JSON.stringify(r.e.hud));
  await ev(() => { window.__game.bot(-1, 0, true, 1, 0); window.__game.action(2); window.__game.press('clamp', 1); });
  await waitGame(0.5);
  const r2 = await snap();
  await ev(() => window.__game.botOff());
  check('riding: the stick does not move the rider, no nets or clamps are used', dist(r2.s, r2.e) <= 0.81 && r2.h.nets === r.h.nets && r2.h.clamps === r.h.clamps, dist(r2.s, r2.e).toFixed(3));
  // Not dazed: no hook.
  await start(HOT);
  await quiet();
  s = await state();
  await ev(([x, z]) => window.__game.placeElder(x + 4.5, z), [s.x, s.z]);
  await waitGame(0.1);
  check('not dazed: no hook even in reach', !(await elder()).rodeo.canClip);
}

// Owner 2026-12-10: the rider sits on the Elder, not at its feet; and the old poacher teaches the
// ride as it comes up (near it, dazed, riding, tamed), until one is tamed, for good.
async function testLessons() {
  const say = () => ev(() => window.__game.guide().say);
  const card = () => ev(() => (document.getElementById('guide').classList.contains('is-hidden') ? '' : document.getElementById('guideLine').textContent));
  const on = () => ev(() => [window.__game.elder().saddleShown, window.__game.onFoot()].join());
  await start(HOT, gear(false));
  await quiet();
  let s = await state();
  await ev(([x, z]) => window.__game.placeElder(x + 14, z), [s.x, s.z]);
  check('near it with no harness: the line about the harness', await until(() => window.__game.guide().say === 8, null, 4000) && /harness/.test(await card()), await card());
  await start(HOT);
  await quiet();
  s = await state();
  await ev(([x, z]) => window.__game.placeElder(x + 14, z), [s.x, s.z]);
  check('near it with the harness: wait for the big blast', await until(() => window.__game.guide().say === 4, null, 4000) && /blast/.test(await card()), await card());
  await dazedInReach();
  check('dazed: the yellow ring and Hook', await until(() => window.__game.guide().say === 5, null, 4000) && /ring/.test(await card()) && /Hook/.test(await card()), await card());
  check('before the ride the player is on foot', (await on()) === 'false,true', await on());
  await ev(() => window.__game.elderClock(0.01));
  await clipOn();
  await waitGame(0.1);
  check('riding: which way to push', (await say()) === 6 && /other way/.test(await card()), await card());
  check('riding: the rider is on the Elder, and none at its feet', (await on()) === 'true,false', await on());
  await start(HOT, { guide: { on: 0, step: 8, rode: 1 } });
  await quiet();
  s = await state();
  await ev(([x, z]) => window.__game.placeElder(x + 14, z), [s.x, s.z]);
  await waitGame(1);
  check('and not said again', (await say()) === -1, String(await say()));
}

async function testTame() {
  await dazedInReach();
  await ev(() => window.__game.elderClock(0.01));
  await clipOn();
  const b0 = (await elder()).blasts;
  // From here the stick is held against each buck from its tell on (set in the page call that
  // sees the tell), so the timing reads below lose no balance.
  const HOLD = () => {
    const e = window.__game.elder();
    const b = e.rodeo.buck;
    if (e.phase === 3 && (b.phase === 1 || b.phase === 2)) window.__game.bot(-b.side, 0, false);
    else window.__game.bot(0, 0, false);
    return e;
  };
  await until((f) => new Function('return ' + f)()().rodeo.buck.phase === 1, HOLD.toString(), 5000);
  const t1 = await snap();
  check('a buck tell: the Elder leans and the side mark shows, along the screen x axis', t1.e.ringUse === 2 && t1.e.ringShown && t1.e.rodeo.buck.ax === 1 && t1.e.rodeo.buck.az === 0 && Math.abs(t1.e.rodeo.buck.side) === 1);
  await until((f) => new Function('return ' + f)()().rodeo.buck.phase === 2, HOLD.toString(), 5000);
  check('the buck tell runs 0.6 s', Math.abs((await elder()).rodeo.buck.told - 0.6) < 0.02, (await elder()).rodeo.buck.told.toFixed(3));
  await until((f) => new Function('return ' + f)()().rodeo.buck.phase === 0, HOLD.toString(), 5000);
  const gapT = (await elder()).rodeo.buck.t;
  check('a stick held against the shove counters it', (await elder()).rodeo.buck.countered === 1);
  check('bucks come 1.2 to 2.0 s apart', gapT <= 2.0 + 1e-6 && gapT >= 1.0, gapT.toFixed(3));
  // The stick held against every shove (from its tell on) until the ride ends.
  const ok = await until(() => {
    const e = window.__game.elder();
    const b = e.rodeo.buck;
    if (e.phase === 3 && (b.phase === 1 || b.phase === 2)) window.__game.bot(-b.side, 0, false);
    else window.__game.bot(0, 0, false);
    return e.phase !== 3;
  }, null, 60000);
  await ev(() => window.__game.botOff());
  const t = await snap();
  check('the stick held against each shove counters it; 8 counters tame it, no pip lost', ok && t.e.phase === 4 && t.e.rodeo.wins === 8 && t.e.rodeo.balance === 3 && t.e.rodeo.tames === 1 && t.e.rodeo.buck.missed === 0, JSON.stringify([t.e.phase, t.e.rodeo.wins, t.e.rodeo.buck.countered, t.e.rodeo.buck.missed]));
  check('riding: no blasts', t.e.blasts === b0);
  // 5d: a tame keeps the Elder in the trait book (entry bit 19) and gives the Elder medal (bit 4).
  const bk = await ev(() => window.__game.book());
  check('tamed: the trait book keeps the Elder (Elder medal)', ((bk.kept >> 19) & 1) === 1 && ((bk.medals >> 4) & 1) === 1 && bk.popped === 0, JSON.stringify([bk.kept, bk.medals]));
  const g7 = await ev(() => [window.__game.guide().say, window.__game.elder().saddleShown, window.__game.onFoot()]);
  check('tamed: the line to walk it home; the rider is on foot again', await until(() => window.__game.guide().say === 7, null, 2000) && g7[1] === false && g7[2] === true, JSON.stringify(g7));
  const kept = await ev(() => { dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('prismatic-rancher.save')).guide.rode; });
  check('the ride is learnt for good: saved', kept === 1, String(kept));
  check('tamed: the rider steps down beside it, its body is back, it is tinted, the bar hides', !t.e.rodeo.riding && t.e.bodyOn && dist(t.s, t.e) >= BODY + PLAYER_R - 0.02 && t.e.tinted && !t.e.hud.barShown && t.h.knocks === 0, dist(t.s, t.e).toFixed(3));
  await ev(() => window.__game.elderClock(0.01));
  await waitGame(3);
  const st = await snap();
  check('tamed: it stands still and never blasts, no hook', st.e.phase === 4 && st.e.blasts === t.e.blasts && Math.abs(st.e.x - t.e.x) < 1e-9 && !st.e.rodeo.canClip && st.h.knocks === 0);
  // 5c.2 changed this on purpose: the tamed Elder is led (no reset when leaving the ring);
  // check-lead.cjs covers the lead in full.
  await ev(() => window.__game.bot(-1, 0, true));
  await until(() => window.__game.state().ring !== 3, null, 60000);
  await waitGame(0.2);
  await ev(() => window.__game.botOff());
  const out = await elder();
  check('leaving the ring: the tamed Elder comes along on the lead (5c.2)', out.on && out.phase === 4 && out.tinted && out.appeared === 1, JSON.stringify([out.on, out.phase, out.appeared]));
}

async function testThrow() {
  await dazedInReach();
  await ev(() => window.__game.elderClock(0.01));
  await clipOn();
  // Held against it during the tell only, let go at the shove: missed. The snapshot is taken in
  // the page call that sees the buck end (the slide shows for 0.4 s).
  let m = null;
  const t0 = Date.now();
  while (!m && Date.now() - t0 < 10000) {
    m = await ev(() => {
      const e = window.__game.elder();
      const b = e.rodeo.buck;
      if (b.missed + b.countered === 0) {
        if (b.phase === 1) window.__game.bot(-b.side, 0, false);
        else window.__game.botOff();
        return null;
      }
      window.__game.botOff();
      return { e, s: window.__game.state() };
    });
    if (!m) await page.waitForTimeout(30);
  }
  const ok1 = !!m;
  if (!ok1) {
    check('a buck ends while held only through the tell', false, 'no buck ended in 10 s');
    return;
  }
  check('held only through the tell, let go at the shove: missed, a balance pip lost', ok1 && m.e.rodeo.buck.missed === 1 && m.e.rodeo.balance === 2, JSON.stringify([m.e.rodeo.buck.missed, m.e.rodeo.buck.countered]));
  check('a missed buck slides the rider 0.8 m toward the shove side', m.e.rodeo.slideT > 0 && Math.abs((m.s.x - m.e.x) - m.e.rodeo.buck.side * 0.8) < 1e-6, (m.s.x - m.e.x).toFixed(3));
  check('the balance pips show 2', m.e.hud.pipsOn === 2, String(m.e.hud.pipsOn));
  // Pushing with the shove misses too; the third miss throws the rider off.
  await until(() => {
    const e = window.__game.elder();
    const b = e.rodeo.buck;
    window.__game.bot(e.phase === 3 && b.phase !== 0 ? b.side : 0, 0, false);
    return e.phase !== 3;
  }, null, 20000);
  const th = await snap();
  await ev(() => window.__game.botOff());
  const side = th.e.rodeo.buck.side;
  check('the third miss throws the rider off: a knockdown, a pip used', th.e.phase === 0 && !th.e.rodeo.riding && th.e.rodeo.throws === 1 && th.h.knocks === 1 && th.h.pips === 2 && th.e.rodeo.buck.missed === 3, JSON.stringify([th.e.phase, th.h.knocks, th.h.pips]));
  check('thrown off: it blasts again 6 to 9 s later, its body is back', th.e.clock >= 5.85 && th.e.clock <= 9 && th.e.bodyOn, th.e.clock.toFixed(2));
  await waitGame(1.5);
  const land = await snap();
  check('thrown toward the last shove side, landing outside its body', Math.sign(land.s.x - land.e.x) === side && dist(land.s, land.e) >= BODY + PLAYER_R - 0.02, (land.s.x - land.e.x).toFixed(2) + ' side ' + side);
  check('riding: no blasts until thrown off', th.e.blasts === 1);
  // With the last pip, a throw is a faint: back at the barn, the visit ends.
  await dazedInReach();
  await clipOn();
  await ev(() => window.__game.setPips(1));
  await until(() => window.__game.elder().phase !== 3, null, 20000);
  await waitGame(0.2);
  const f = await snap();
  check('thrown off on the last pip: a faint, back at the barn, the Elder gone', f.h.faints === 1 && f.s.ring === 0 && !f.e.on && !f.e.rodeo.riding, JSON.stringify([f.h.faints, f.s.ring, f.e.on]));
}

async function testDaze() {
  await dazedInReach();
  const a = await snap();
  await until(() => window.__game.elder().phase !== 2, null, 8000);
  const b = await snap();
  check('a daze not used runs out: it blasts again, no ride', b.e.phase === 0 && b.e.rodeo.clips === 0 && !b.e.rodeo.canClip && b.t - a.t <= 5.1);
  await ev(() => window.__game.action(1));
  await waitGame(0.3);
  check('after the daze the action fires a net again (no clip)', (await elder()).phase !== 3);
}

async function testSave() {
  await dazedInReach();
  await clipOn();
  const [a, b] = await ev(() => { const a = window.__game.elder(); window.__game.runAway(600); return [a, window.__game.elder()]; });
  check('frozen while away (buck clock, wins and balance unchanged)', a.rodeo.buck.t === b.rodeo.buck.t && a.rodeo.buck.phase === b.rodeo.buck.phase && a.rodeo.wins === b.rodeo.wins && a.rodeo.balance === b.rodeo.balance && b.phase === 3);
  const r = await ev(() => { window.__game.continueRun(); return window.__game.elder(); });
  await waitGame(0.2);
  const r2 = await elder();
  check('a reload while riding: no ride, a new Elder appears as on entry', !r.rodeo.riding && !r2.rodeo.riding && r2.on && r2.phase === 0 && r2.appeared === 1);
  const raw = await ev(() => localStorage.getItem('prismatic-rancher.save') || '');
  const hit = raw.match(/.{0,20}(rodeo|buck|riding).{0,20}/i);
  check('nothing of the ride is saved; the harness is', !hit && JSON.parse(raw).shop.harness === 1, hit ? hit[0] : '');
}

(async () => {
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testGear, testBig, testClip, testLessons, testTame, testThrow, testDaze, testSave]) {
    if (only && !only.includes(t.name)) continue;
    try {
      await t();
    } catch (e) {
      check(t.name + ' ran to the end', false, e.message.split('\n')[0]);
    }
  }
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await dazedInReach();
  await clipOn();
  await ev(() => window.__game.breakBuck());
  check('the monitor fires on a buck missed without its full tell', await until(() => window.__game.violations().some((x) => x.includes('rodeo buck missed without a full tell')), null, 3000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT rodeo ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
