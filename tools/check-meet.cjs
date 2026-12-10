// Race meet check (Batch 6b): the meet clock (called 60 s ahead with a Company card and a ping, two
// bet races each after 30 s of betting, then a 60 s ride window, then 360 s until the next call);
// the ride race only inside a meet, once, never during a bet race; the tote board (runner, stake,
// bet, the last winners); stakes leave at once, a win pays stake times odds, never steaks; a bet
// race leaves the player alone; the odds against measured chances (a house edge on every runner);
// save v27 (the clock, the winners, a bet left running settled on the load); pause. Invariant
// monitor throughout, and fires on a planted bet left over.
// Usage: node tools/check-meet.cjs dist/index.html [testA,testB]
// Expected values come from the stated design (GDD 13, GDD 14 items 332 on), not from CONFIG.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
let browser = null;
const GATE = { x: -40, z: 42 };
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
const race = () => ev(() => window.__game.race());
const ranch = () => ev(() => window.__game.ranch());
const shop = () => ev(() => window.__game.shop());
const saved = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const shownEl = (id) => ev((id) => document.getElementById(id).getClientRects().length > 0, id);
const now = async () => (await state()).t;
async function waitGame(secs) {
  const t0 = await now();
  return until((t) => window.__game.state().t > t, t0 + secs, 180000);
}
async function key(k) {
  await page.keyboard.press('Digit' + k);
  await waitGame(0.1);
}
async function start(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    window.__game.botOff();
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, extra, version || SAVE_V]);
  await waitGame(0.2);
}
const OWNED = { waders: 1, course: 1 };
// R1: both desks open from the race office's menu: key 1 the race desk, key 2 the tote board.
async function atDesk(k, extra) {
  await start(GATE, extra);
  await key(k);
}
const atGate = (genes, slots, extra) => atDesk(1, Object.assign({ shop: OWNED, ranch: { slots: slots || [3, 5], genes: genes || [0, 0] } }, extra || {}));

const FAR = { x: 0, z: -30 };
const ODDS = [2, 4, 6, 8, 13];
const meet = () => ev(() => window.__game.meet());
const setMeet = (p, t) => ev(([p, t]) => window.__game.setMeet(p, t), [p, t]);
const fast = (n) => ev((n) => window.__game.fast(n), n);
const office = () => ev(() => window.__game.office());
const atTote = (res, extra) => atDesk(2, Object.assign({ shop: OWNED, ranch: { res: res || [100, 50, 100] } }, extra || {}));
const phaseIs = (p, cap) => until((p) => window.__game.meet().phase === p, p, cap || 60000);

async function testClock() {
  await start(FAR, { shop: { waders: 1 } });
  const a = await meet();
  await waitGame(1);
  check('no course: the meet clock does not run', (await meet()).t === a.t && !(await meet()).calling);
  await start(FAR, { shop: OWNED });
  const c = await meet();
  check('with the course the first meet is called at once, 60 s ahead', c.phase === 1 && c.max === 60 && c.t > 58 && c.t < 60, c.t.toFixed(2));
  await waitGame(1);
  check('the clock runs in play time', Math.abs(c.t - (await meet()).t - 1) < 0.2, (c.t - (await meet()).t).toFixed(2));
  await page.keyboard.press('KeyP');
  await until(() => window.__game.scene() === 'pause', null, 3000);
  const p = (await meet()).t;
  await page.waitForTimeout(400);
  check('paused it stands still', (await meet()).t === p);
  await page.keyboard.press('KeyP');
  await setMeet(1, 0.2);
  await phaseIs(2);
  const b = await meet();
  check('then bets open for 30 s on five runners of different colours, one of each form', b.max === 30 && b.heat === 0 && new Set(b.colors).size === 5 && [...b.grades].sort().join() === '0,1,2,3,4', JSON.stringify([b.colors, b.grades]));
  // Two alike turn up in only some rolls, so one roll is not proof.
  const alike = await ev(() => { let n = 0; for (let k = 0; k < 40; k++) { window.__game.setMeet(2, 30); if (new Set(window.__game.meet().colors).size !== 5) n++; } return n; });
  check('and in 40 more rolls the five colours always differ', alike === 0, alike);
  await fast(8);
  await phaseIs(3, 30000);
  check('then the first bet race', (await race()).phase >= 1 && !(await race()).mine);
  // The race shows its result one play step before the meet posts it: read it once both have.
  await until(() => window.__game.race().phase === 3 && window.__game.meet().settled, null, 60000);
  const w = await meet();
  const r = await race();
  check('its first runner home wins: posted', r.winner >= 0 && w.won0 === w.colors[r.winner] && r.racers[r.winner].done === 1 && r.clock > 22 && r.clock < 34, `${r.clock.toFixed(1)} s`);
  await until(() => window.__game.meet().heat === 1 && window.__game.meet().phase === 2, null, 60000);
  check('then the second', (await meet()).bet === -1 && (await race()).phase === 0);
  await until(() => window.__game.meet().heat === 1 && window.__game.race().phase === 3, null, 90000);
  await phaseIs(4);
  const d = await meet();
  check('then the ride window, 60 s', d.max === 60 && d.won1 >= 0);
  await phaseIs(0);
  check('then 360 s to the next call', (await meet()).max === 360 && (await meet()).t > 350 && (await race()).phase === 0);
  await fast(1);
  await setMeet(0, 0.2);
  await phaseIs(1);
  await waitGame(0.1);
  check('which shows a Company card', (await shownEl('notice')) && /Race day/.test(await text('notice')) && (await meet()).t > 58, await text('notice'));
}

async function testRideWindow() {
  await atGate([0, 0], [3, 5]);
  await setMeet(0, 100);
  await waitGame(0.1);
  check('between meets Race is greyed, with the time to go', (await has('btnHarv1', 'is-off')) && /^1:(39|40)$/.test(await text('penFade')), await text('penFade'));
  await key(2);
  check('and starts nothing', (await race()).phase === 0);
  await setMeet(1, 50);
  await waitGame(0.1);
  await key(2);
  check('nor once it is called', (await race()).phase === 0);
  await setMeet(3, 0);
  await ev(() => window.__game.setMeet(2, 0.05));
  await phaseIs(3);
  await key(2);
  check('nor during a bet race', !(await race()).mine && (await ranch()).genes[0] === 0);
  await atGate([0, 0], [3, 5]);
  await setMeet(2, 20);
  await waitGame(0.1);
  check('while bets are open it is ready', !(await has('btnHarv1', 'is-off')));
  await key(2);
  await until(() => window.__game.race().phase === 1, null, 3000);
  const t = (await meet()).t;
  await waitGame(1.5);
  check('and starts; the meet clock holds during it', (await race()).mine && (await meet()).t === t, t.toFixed(2));
  await ev((L) => { window.__game.placeRacer(0, 2 * L - 4, 0); window.__game.autoBot('race', 0, 1); }, 2 * 62 + 2 * Math.PI * 20);
  await until(() => window.__game.race().phase === 2, null, 10000);
  await ev((L) => window.__game.placeRacer(0, 2 * L - 4, 0), 2 * 62 + 2 * Math.PI * 20);
  await until(() => window.__game.race().phase === 0, null, 30000);
  await ev(() => window.__game.autoBot('off'));
  await waitGame(0.3);
  await key(1);
  check('afterwards the clock goes on and the ride is used up', (await meet()).t < t && (await meet()).rode && (await has('btnHarv1', 'is-off')));
  await setMeet(4, 20);
  await waitGame(0.1);
  check('in the ride window it is ready', !(await has('btnHarv1', 'is-off')));
}

async function testTote() {
  await start(GATE, { shop: { waders: 1 } });
  check('no course: no tote board', (await ranch()).open === -1);
  await atTote();
  await setMeet(0, 100);
  await waitGame(0.1);
  check('between meets: Closed, greyed, with the time to go', (await text('penHead')) === 'Tote board' && (await text('btnHarv2')) === 'Closed' && (await has('btnHarv2', 'is-off')) && /^1:(39|40)$/.test(await text('penFade')));
  await key(3);
  check('and nothing can be bet', (await meet()).bet === -1 && (await ranch()).res[0] === 100);
  await atTote([7, 50, 100]);
  await setMeet(2, 25);
  await waitGame(0.1);
  const m = await meet();
  check('bets open: the runner, its odds, a stake of 5 Fuel, Bet', (await text('btnHarv0')) === 'Runner' && (await text('penSwatch0')) === String(ODDS[m.grades[0]]) && (await text('penSwatch1')) === '5' && (await text('btnHarv2')) === 'Bet' && !(await has('btnHarv2', 'is-off')), `${await text('penSwatch0')} ${await text('penSwatch1')}`);
  const seen = [];
  for (let k = 0; k < 5; k++) {
    seen.push(await text('penSwatch0'));
    await key(1);
  }
  check('Runner walks all five and comes round', seen.join() === m.grades.map((g) => ODDS[g]).join() && (await meet()).pick === 0, seen.join());
  const stakes = [];
  for (let k = 0; k < 6; k++) {
    stakes.push((await text('penSwatch1')) + ((await has('btnHarv2', 'is-off')) ? 'x' : ''));
    await key(2);
  }
  check('Stake walks 5, 20, 50 Fuel then Horn-Shrapnel, greyed past what is held', stakes.join() === '5,20x,50x,5,20,50', stakes.join());
  await key(2);
  await key(3);
  check('a bet past what is held is refused', (await meet()).bet === -1 && (await ranch()).res[0] === 7);
  for (let k = 0; k < 5; k++) await key(2);
  await key(1);
  await key(3);
  await waitGame(0.2);
  const b = await meet();
  const s = await saved();
  check('Bet: the stake leaves at once, saved', b.bet === 1 && (await ranch()).res[0] === 2 && !!s.meet.bet && s.meet.bet.amount === 5 && s.meet.bet.grade === b.grades[1] && s.ranch.res[0] === 2, JSON.stringify(s.meet));
  check('and the board is locked', (await text('btnHarv2')) === 'Bet placed' && (await has('btnHarv0', 'is-off')));
  await key(1);
  await key(2);
  await key(3);
  check('one bet a race', (await meet()).pick === 1 && (await ranch()).res[0] === 2 && (await meet()).bets === 1);
}

async function testBetRace() {
  await start(FAR, { shop: OWNED });
  await setMeet(2, 0.05);
  await until(() => window.__game.race().phase === 2, null, 15000);
  const a = await state();
  await ev(() => window.__game.bot(0, -1, true));
  await waitGame(1);
  await ev(() => window.__game.botOff());
  const b = await state();
  check('during a bet race the player walks as ever', a.z - b.z > 3 && (await ranch()).open === -1, (a.z - b.z).toFixed(1));
  const nets = (await ev(() => window.__game.hunt())).nets;
  await ev(() => window.__game.action(1));
  await waitGame(0.2);
  check('and fires nets', (await ev(() => window.__game.hunt())).nets === nets - 1);
  check('no race board, no pulled-back camera, no unicorn out of its pen', !(await shownEl('raceBoard')) && (await ev(() => window.__game.view())).scale === 1 && (await race()).slot === -1);
  const r = await race();
  check('the five runners are on the course and running', r.fieldShown && r.racers.every((q) => q.run > 1) && r.racers.length === 5);
  check('in their colours', JSON.stringify(r.racers.map((q) => q.color)) === JSON.stringify((await meet()).colors));
}

// One bet of 20 (kind 0 Fuel, 2 Horn-Shrapnel) on runner 1, with the race thrown to runner w.
async function bet(kind, w) {
  await atTote();
  await setMeet(2, 25);
  await waitGame(0.1);
  await key(1);
  for (let k = 0; k < (kind === 0 ? 1 : 4); k++) await key(2);
  await key(3);
  const after = (await ranch()).res;
  const odds = (await meet()).odds[1];
  const m = await meet();
  await fast(8);
  await until(() => window.__game.race().phase === 2, null, 30000);
  await fast(1);
  await ev((w) => window.__game.placeRacer(w, 248, 0), w);
  await until(() => window.__game.race().phase === 3, null, 10000);
  await waitGame(0.2);
  return { after, odds, staked: m.staked, color: m.colors[w], res: (await ranch()).res, owed: await office(), note: await text('notice'), noteUp: await shownEl('notice'), m: await meet() };
}

async function testSettle() {
  const f = await bet(0, 1);
  check('a winning Fuel bet pays the stake times the odds at the office, and nothing else', f.staked === 20 && f.after[0] === 80 && f.res[0] === 80 && f.owed.fuel === 20 * f.odds && f.owed.shrap === 0 && f.res[1] === 50 && f.res[2] === 100, JSON.stringify([f.odds, f.res, f.owed.fuel]));
  check('with a Company card', f.noteUp && /A winner/.test(f.note), f.note);
  check('the winner is posted on the board', f.m.won0 === f.color);
  const g = await bet(2, 1);
  check('a Horn-Shrapnel bet pays Horn-Shrapnel', g.after[2] === 80 && g.res[2] === 80 && g.owed.shrap === 20 * g.odds && g.owed.fuel === 0 && g.res[0] === 100 && g.res[1] === 50, JSON.stringify([g.odds, g.res]));
  const l = await bet(0, 3);
  check('a losing bet pays nothing', l.res[0] === 80 && l.res[1] === 50 && l.res[2] === 100 && l.owed.fuel === 0 && l.owed.shrap === 0 && l.m.bet === -1, JSON.stringify(l.res));
  check('with its own card', l.noteUp && /So close/.test(l.note), l.note);
  await waitGame(0.2);
  check('the result is saved', (await saved()).meet.bet === null && (await saved()).meet.won0 === l.color);
}

async function testSave() {
  await start(FAR, { shop: OWNED, meet: { phase: 0, t: 123, won0: 3, won1: 99 } });
  const a = await meet();
  check('v27: the clock and the last winners load; a bad colour is none', a.phase === 0 && a.t > 121 && a.t <= 123 && a.max === 360 && a.won0 === 3 && a.won1 === -1, a.t.toFixed(2));
  await start(FAR, { shop: OWNED, meet: { phase: 1, t: 999 } });
  check('a clock past its length is cut to it', (await meet()).t <= 60 && (await meet()).phase === 1);
  for (const p of [2, 3, 4, 'x']) {
    await start(FAR, { shop: OWNED, meet: { phase: p, t: 5 } });
    const m = await meet();
    if (m.phase !== 0 || m.t < 350) {
      check('a meet under way when the game closed is over', false, 'phase ' + p);
      return;
    }
  }
  check('a meet under way when the game closed is over', true);
  await start(FAR, { shop: OWNED }, 26);
  check('a v26 save migrates: the course kept, a meet called', (await shop()).course === 1 && (await meet()).phase === 1);
  // A bet left running: settled by its runner's chance (favourite 0.43, pays 2 for 1).
  const pays = await ev(async (v) => {
    const out = [];
    for (let k = 0; k < 120; k++) {
      localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v, x: 0, z: -30, shop: { waders: 1, course: 1 }, ranch: { res: [0, 0, 0] }, meet: { phase: 3, t: 0, bet: { grade: 0, amount: 10, kind: 0 } } }));
      window.__game.continueRun();
      out.push(window.__game.office().fuel);
    }
    return out;
  }, SAVE_V);
  const won = pays.filter((n) => n === 20).length;
  check('a bet left running is settled on the load: 2 for 1 or nothing, at its chance', pays.every((n) => n === 0 || n === 20) && won > 120 * 0.25 && won < 120 * 0.6, `${won} of 120`);
  await waitGame(0.3);
  check('once only', (await saved()).meet.bet === null);
  // Each many times over: one that slipped through would still pay only at its chance.
  const paid = await ev((v) => {
    const out = [];
    for (const b of [{ grade: 9, amount: 10, kind: 0 }, { grade: 0, amount: -5, kind: 0 }, { grade: 0, amount: 10, kind: 1 }]) {
      for (let k = 0; k < 25; k++) {
        localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v, x: 0, z: -30, shop: { waders: 1, course: 1 }, ranch: { res: [0, 0, 0] }, meet: { phase: 3, t: 0, bet: b } }));
        window.__game.continueRun();
        const o = window.__game.office();
        if (window.__game.ranch().res.some((n) => n !== 0) || o.fuel !== 0 || o.shrap !== 0) out.push(b);
      }
    }
    return out;
  }, SAVE_V);
  check('bad saved bets pay nothing', paid.length === 0, JSON.stringify(paid.slice(0, 2)));
}

async function testOdds() {
  const r = await ev(() => window.__game.simBets(10000));
  const back = r.wins.map((w, k) => (w / 10000) * ODDS[k]);
  check('the odds: every runner pays back 0.7 to 1.0 of its stake on average over 10,000 races', back.every((x) => x > 0.7 && x < 1), back.map((x) => x.toFixed(2)).join());
  const mean = back.reduce((a, b) => a + b, 0) / 5;
  check('about 0.9 over all five (a house edge)', mean > 0.82 && mean < 0.95, mean.toFixed(3));
  check('the favourite wins most, the outsider least', r.wins.every((w, k) => k === 0 || w < r.wins[k - 1]), r.wins.join());
}

async function testPing() {
  const ping = () => ev(() => !document.querySelector('.ping--race').classList.contains('is-hidden'));
  await start(FAR, { shop: OWNED });
  await waitGame(0.2);
  check('called: a ping points to the gate', await ping());
  await setMeet(0, 100);
  await waitGame(0.2);
  check('between meets none', !(await ping()));
  await setMeet(2, 25);
  await waitGame(0.2);
  check('while bets are open it points there', await ping());
  await start(GATE, { shop: OWNED });
  await waitGame(0.2);
  check('none with the gate in view', !(await ping()));
}

async function testMonitor() {
  await start(FAR, { shop: OWNED });
  await ev(() => window.__game.breakMeet());
  check('the monitor fires on a planted bet left over', await until(() => window.__game.violations().some((v) => /a bet left over/.test(v)), null, 5000));
}

(async () => {
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=low&nounicorns');
  await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 30000 });
  const tests = { testClock, testRideWindow, testTote, testBetRace, testSettle, testSave, testOdds, testPing, testMonitor };
  const only = process.argv[3] ? process.argv[3].split(',') : Object.keys(tests);
  for (const name of only) {
    if (name !== 'testMonitor') await tests[name]();
  }
  await collectViolations();
  if (!process.argv[3]) check('no invariant broken in the whole run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  else if (seenViolations.length) check('no invariant broken', false, seenViolations.slice(0, 3).join(' | '));
  if (only.includes('testMonitor')) await testMonitor();
  if (errors.length) check('no page error', false, errors[0]);
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT meet ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
