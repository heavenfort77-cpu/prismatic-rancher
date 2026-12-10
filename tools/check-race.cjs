// Racecourse check (Batch 6a.1): the counter's fifth row (300 Sparkle-Steaks once the bog is open,
// key 5, notice, saved, then gone); the course shown and on the minimap once bought, no props on
// it; the gate panel (Next, races left, Race); the countdown (3 s, three lamps, nobody moves);
// the ride: 9 m/s, Heat 6% faster, rails, laps, bumps and Puff; places; the pay (first: a third
// of the Fuel and Horn-Shrapnel a harvest gives, others 1 Fuel, never steaks); wear (3 races,
// counted and saved at the start, carried in the gene, not passed to foals); no escape while out
// racing; tools and panels off, the cart unhitched, the camera pulled back; pause and reload.
// 6a.2: bucks (0.6 s tell with a side mark, 0.35 s shove, 5 to 8 s apart, Hush 10 to 16; steering
// against the shove counters it, a miss costs 60% of speed, a counter adds 20% boost charge and a slide), the fart boost (8 s to
// charge, 1.5 s, 22% faster, Fizz 32%; a rival close behind gassed and slowed 25%).
// Invariant monitor throughout, and fires on a planted impossible speed.
// Usage: node tools/check-race.cjs dist/index.html [testA,testB]
// Expected values come from the stated design (GDD 13, GDD 14 items 301 on), not from CONFIG.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
let browser = null;
const GATE = { x: -40, z: 42 };
const COUNTER = { x: 3.5, z: 6.6 };
const LAP = 2 * 62 + 2 * Math.PI * 20;
const HEAT = 2;
const PUFF = 16;
const FIZZ = 1;
const HUSH = 32;
const WEAR1 = 1 << 13;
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
    // 6b: the ride race is part of a meet; its window is held open here (check-meet tests the meet).
    window.__game.setMeet(4, 1e6);
    window.__game.fast(1);
  }, [at.x, at.z, extra, version || SAVE_V]);
  await waitGame(0.2);
}
const OWNED = { waders: 1, course: 1 };
// R1: the race desk is key 1 in the race office's menu.
async function atDesk(extra) {
  await start(GATE, extra);
  await key(1);
}
const atGate = (genes, slots, extra) => atDesk(Object.assign({ shop: OWNED, ranch: { slots: slots || [3, 5], genes: genes || [0, 0] } }, extra || {}));
// A race under way; unless bucks is set, nobody bucks (the tests that are not about it).
async function running(genes, slots, extra, bucks) {
  await atGate(genes, slots, extra);
  await key(2);
  const ok = await until(() => window.__game.race().phase === 2, null, 20000);
  if (!bucks) await ev(() => { for (let i = 0; i < 5; i++) window.__game.setRacer(i, 1e6); });
  return ok;
}
// Rivals 1 to 4 far behind (or ahead) of the player.
const rivalsAt = (run) => ev((run) => { for (let i = 1; i < 5; i++) window.__game.placeRacer(i, run - i * 4, -3 + i); }, run);

async function testCounter() {
  await start(COUNTER, { ranch: { res: [0, 900, 0] } });
  check('before the bog opens the counter has no Racecourse row', !(await shownEl('penRow4')) && (await shownEl('penRow3')));
  await key(5);
  check('key 5 then buys nothing', (await shop()).course === 0 && (await ranch()).res[1] === 900);
  await start(COUNTER, { shop: { waders: 1 }, ranch: { res: [0, 299, 0] } });
  check('with waders the fifth row offers the Racecourse for 300, greyed at 299', (await shownEl('penRow4')) && (await text('btnHarv4')) === 'Racecourse' && (await text('penSwatch4')) === '300' && (await has('btnHarv4', 'is-off')), await text('penSwatch4'));
  await key(5);
  check('key 5 at 299 buys nothing', (await shop()).course === 0);
  await start(COUNTER, { shop: { waders: 1 }, ranch: { res: [0, 310, 0] } });
  await key(5);
  const s = await saved();
  check('bought: 300 Sparkle-Steaks spent, saved', (await shop()).course === 1 && (await ranch()).res[1] === 10 && s.shop.course === 1 && s.v === SAVE_V, JSON.stringify(s.shop));
  check('its Company notice shows and the row goes', /races/.test(await text('notice')) && (await shownEl('notice')) && !(await shownEl('penRow4')), await text('notice'));
  await key(5);
  check('key 5 again spends nothing', (await ranch()).res[1] === 10);
  await start(COUNTER, { shop: { course: 1 } });
  check('a saved course without waders reads as none', (await shop()).course === 0);
  await start(COUNTER, { shop: { waders: 1, earmuffs: 1 } }, 25);
  const m = await shop();
  check('a v25 save migrates: gear kept, no course', m.waders === 1 && m.earmuffs === 1 && m.course === 0);
  await start({ x: 9.5, z: 1.9 }, { ranch: { slots: [3, 5], modes: [1] }, sustain: { store: [7] } });
  await key(5);
  check('key 5 at a tap pen collects nothing', (await ranch()).res[0] === 0);
}

async function testCourse() {
  await start(GATE, { shop: { waders: 1 }, ranch: { slots: [3] } });
  const before = await race();
  check('not bought: no course drawn, no gate panel, no minimap flag', !before.courseShown && (await ranch()).open === -1 && !(await ev(() => window.__game.minimap().marks.some((k) => k.kind === 11))));
  await atGate();
  await ev(() => window.__game.bot(0, -1, false));
  await waitGame(0.6);
  await ev(() => window.__game.botOff());
  const mk = await ev(() => window.__game.minimap().marks.filter((k) => k.kind === 11));
  check('bought: the course is drawn and the gate is on the minimap', (await race()).courseShown && mk.length === 1 && !mk[0].edge, JSON.stringify(mk));
  await start({ x: 200, z: 0 }, { shop: OWNED });
  await waitGame(0.4);
  const far = await ev(() => window.__game.minimap().marks.filter((k) => k.kind === 11));
  check('out of range the flag sits on the rim', far.length === 1 && far[0].edge);
  // A walk along the whole track: no prop stands on it.
  let hits = 0;
  for (let k = 0; k < 8; k++) {
    await start({ x: -40 + 45 * Math.cos(k * Math.PI / 4), z: 70 + 20 * Math.sin(k * Math.PI / 4) }, { shop: OWNED });
    hits += await ev(() => window.__game.propHits().filter((h) => {
      const lx = h.x + 40;
      const ex = Math.max(-31, Math.min(31, lx));
      return Math.abs(Math.hypot(lx - ex, h.z - 70) - 20) < 5.9;
    }).length);
  }
  check('no prop stands on the track', hits === 0, hits + ' on it');
}

async function testGate() {
  // Slot 1 is worn out: the picks go 0, 2, 0.
  await atGate([1, 3 * WEAR1, 2 * WEAR1], [3, 5, 7]);
  check('the gate panel: head, the first racer, its 3 races, Race ready', (await text('penHead')) === 'Racecourse' && (await text('btnHarv0')) === 'Next' && (await text('penSwatch0')) === '4' && (await text('penSwatch1')) === '3' && (await text('btnHarv1')) === 'Race' && !(await has('btnHarv1', 'is-off')) && !(await shownEl('penRow2')), `${await text('penSwatch0')} ${await text('penSwatch1')}`);
  check('its trait shows', (await text('penTraits0')).length === 1, await text('penTraits0'));
  await key(1);
  check('Next skips a worn-out unicorn; the next has 1 race left', (await race()).pick === 2 && (await text('penSwatch1')) === '1' && (await text('penSwatch0')) === '8', `${(await race()).pick}`);
  await key(1);
  check('Next wraps round', (await race()).pick === 0);
  await atGate([3 * WEAR1], [3]);
  check('with every unicorn worn out: No racer, both greyed', (await text('btnHarv0')) === 'No racer' && (await has('btnHarv0', 'is-off')) && (await has('btnHarv1', 'is-off')));
  await key(2);
  check('and Race does nothing', (await race()).phase === 0);
  await atDesk({ shop: OWNED, ranch: { intake: [3, 5] } });
  check('unicorns at the intake cannot race', (await text('btnHarv0')) === 'No racer');
  await atDesk({ shop: Object.assign({ earmuffs: 1, suit: 1, harness: 1 }, OWNED), ranch: { slots: [3] }, elder: { phase: 4, x: GATE.x + 5, z: GATE.z } });
  await key(2);
  check('leading the Elder, no race starts', (await race()).phase === 0 && (await has('btnHarv1', 'is-off')));
}

async function testStart() {
  await atGate([0, 0], [3, 5], { cart: [{ color: 2 }] });
  const nets = (await ev(() => window.__game.hunt())).nets;
  const v0 = await ev(() => window.__game.view());
  await page.keyboard.press('Digit2');
  await until(() => window.__game.race().phase === 1, null, 3000);
  const s = await saved();
  check('Race starts the countdown; the wear is on the unicorn and saved at once', s.ranch.genes[0] === WEAR1 && s.ranch.genes[1] === 0, JSON.stringify(s.ranch.genes.slice(0, 2)));
  await ev(() => window.__game.bot(1, 0, true));
  const seen = await ev(() => new Promise((res) => {
    const out = [];
    let t0 = -1;
    const f = () => {
      const r = window.__game.race();
      const t = window.__game.state().t;
      if (t0 < 0) t0 = t;
      const lit = document.querySelectorAll('.race__lamp.is-lit').length;
      if (r.phase === 1) out.push({ t, left: r.t, lit: r.lamps, dom: lit, run: r.racers.map((q) => q.run).reduce((a, b) => a + Math.abs(b), 0), x: window.__game.state().x });
      else { res({ out, end: t, phase: r.phase }); return; }
      requestAnimationFrame(f);
    };
    f();
  }));
  const lits = [...new Set(seen.out.map((o) => o.lit))];
  check('three lamps light one after another, then it starts', lits.join() === '1,2,3' && seen.phase === 2 && new Set(seen.out.map((o) => o.dom)).size >= 3, lits.join());
  if (!seen.out.length) {
    check('the countdown lasts 3 s', false, 'no countdown seen');
    return;
  }
  const first = seen.out[0];
  const total = seen.end - first.t + (3 - first.left);
  check('the countdown lasts 3 s', Math.abs(total - 3) < 0.2, total.toFixed(2));
  check('nobody moves during it', seen.out.every((o) => o.run === 0 && o.x === first.x));
  await waitGame(1);
  await ev(() => { window.__game.action(2); window.__game.press('clamp', 1); window.__game.press('drops', 1); });
  await waitGame(0.4);
  const h = await ev(() => window.__game.hunt());
  const v1 = await ev(() => window.__game.view());
  check('in the race the net, clamp and bait do nothing', h.nets === nets && (await ev(() => window.__game.clamps())).set === 0, `${h.nets}`);
  check('the field is drawn, the panel closed, the race board up', (await race()).fieldShown && (await ranch()).open === -1 && !(await shownEl('penPanel')) && (await shownEl('raceBoard')) && (await text('racePlace')).endsWith('/5') && (await text('raceLap')) === '1/2', `${await text('racePlace')} ${await text('raceLap')}`);
  check('the camera has pulled back half as far again', Math.abs(v1.height / v0.height - 1.5) < 0.01, (v1.height / v0.height).toFixed(3));
  const st = await state();
  const r = await race();
  check('the player rides their racer', Math.abs(st.x - r.racers[0].x) < 0.6 && Math.abs(st.z - r.racers[0].z) < 0.6);
}

// The player's racer alone on the track at full stick along the lane: its speed in game time.
async function topSpeed(gene) {
  await running([gene], [3]);
  await rivalsAt(120);
  await ev(() => window.__game.autoBot('race', 0, 1));
  await waitGame(2.2);
  const a = await ev(() => ({ t: window.__game.state().t, run: window.__game.race().racers[0].run, r: window.__game.race() }));
  await waitGame(1);
  const b = await ev(() => ({ t: window.__game.state().t, run: window.__game.race().racers[0].run }));
  await ev(() => window.__game.autoBot('off'));
  return (b.run - a.run) / (b.t - a.t);
}

async function testRide() {
  const plain = await topSpeed(0);
  check('a plain racer runs 9 m/s', Math.abs(plain - 9) < 0.15, plain.toFixed(2));
  const hot = await topSpeed(HEAT);
  check('Heat runs 6% faster', Math.abs(hot / plain - 1.06) < 0.015, (hot / plain).toFixed(3));
  const rivals = (await race()).racers.slice(1).map((r) => r.top);
  check('with Heat the rivals run half of it faster (scaled to the best racer)', rivals.every((t) => t > 9 * 1.03 * 0.935 && t < 9 * 1.03 * 1.02), rivals.map((t) => t.toFixed(2)).join());
  await running([0], [3]);
  const base = (await race()).racers.slice(1).map((r) => r.top);
  check('without it they run 8.4 to 9.2 m/s', base.every((t) => t > 9 * 0.935 && t < 9 * 1.02) && Math.max(...base) < Math.max(...rivals) + 0.2, base.map((t) => t.toFixed(2)).join());
  // Straight into the outer rail, then along it.
  await rivalsAt(150);
  await ev(() => window.__game.placeRacer(0, 10, 0));
  await ev(() => window.__game.bot(0.3, -1, false));
  await waitGame(2);
  const rail = (await race()).racers[0];
  check('the rails hold the racer on the track', rail.off <= 4.1 + 1e-6 && rail.off > 4.0, rail.off.toFixed(3));
  await ev(() => window.__game.placeRacer(0, 10, 0));
  await ev(() => window.__game.bot(0, 1, false));
  await waitGame(2);
  const inner = (await race()).racers[0];
  check('and the inner rail keeps it out of the middle', inner.off >= -4.1 - 1e-6 && inner.off < -4.0, inner.off.toFixed(3));
  // Running the wrong way takes distance off.
  await ev(() => window.__game.placeRacer(0, 20, 0));
  await ev(() => window.__game.bot(-1, 0, false));
  await waitGame(3);
  check('running the wrong way goes back down the lap', (await race()).racers[0].run < 20, (await race()).racers[0].run.toFixed(1));
  await ev(() => window.__game.bot(0, 0, false));
  await waitGame(2);
  check('no stick: the racer stops', (await race()).racers[0].v === 0);
  // A whole lap counts one: across the line into lap 2.
  await ev((L) => window.__game.placeRacer(0, L - 4, 0), LAP);
  await ev(() => window.__game.autoBot('race', 0, 1));
  await until(() => window.__game.race().lap === 2, null, 8000);
  const l2 = await race();
  check('crossing the line starts lap 2', l2.lap === 2 && l2.racers[0].run >= LAP && l2.racers[0].run < LAP + 2 && (await text('raceLap')) === '2/2', l2.racers[0].run.toFixed(1));
  await ev(() => window.__game.autoBot('off'));
}

// Racer 1 set against the player's side: what the bump does to both.
async function bumpOnce(gene) {
  await running([gene], [3]);
  return ev(() => new Promise((res) => {
    for (let i = 2; i < 5; i++) window.__game.placeRacer(i, 150 + i * 6, 0);
    window.__game.bot(1, 0, false);
    window.__game.placeRacer(0, 10, 0);
    window.__game.placeRacer(1, 10, 1.2);
    const f = () => {
      const r = window.__game.race();
      if (r.bumps > 0) res({ a: r.racers[0], b: r.racers[1], bumps: r.bumps, gap: Math.hypot(r.racers[0].x - r.racers[1].x, r.racers[0].z - r.racers[1].z) });
      else requestAnimationFrame(f);
    };
    f();
    setTimeout(() => res(null), 6000);
  }));
}

async function testBump() {
  const b = await bumpOnce(0);
  check('a bump knocks both racers apart and slows both', !!b && b.gap >= 1.79 && b.a.v < b.a.top * 0.99 && b.b.v < b.b.top * 0.99 && b.a.off < -0.1 && b.b.off > 1.25, b && `gap ${b.gap.toFixed(2)} v ${b.a.v.toFixed(2)} ${b.b.v.toFixed(2)} off ${b.a.off.toFixed(2)} ${b.b.off.toFixed(2)}`);
  const p = await bumpOnce(PUFF);
  // The rival may have rolled Puff itself (it copies the trait count): then it is as heavy.
  const even = !!p && p.b.weight === p.a.weight;
  check('Puff weighs more: it loses less speed than the rival it hits', !!p && p.a.weight === 1.25 && (even || p.a.v / p.a.top > p.b.v / p.b.top), p && `${(p.a.v / p.a.top).toFixed(3)} vs ${(p.b.v / p.b.top).toFixed(3)}${even ? ' (even weights)' : ''}`);
  const t = (await race()).bumps;
  await waitGame(0.25);
  check('the same pair is not slowed again at once', (await race()).bumps === t, `${t}`);
}

// Finishes a race with the player placed p (rivals set ahead or behind), returns before and after.
async function finish(p, genes, slots, big) {
  await running(genes, slots, big ? { ranch: { slots, genes, big: [1] } } : undefined);
  const before = (await ranch()).res;
  await ev(([p, L]) => {
    for (let i = 1; i < 5; i++) window.__game.placeRacer(i, i < p ? 2 * L - 1 : L + 20 + i * 5, i - 2.5);
    window.__game.placeRacer(0, 2 * L - 6, 0);
    window.__game.autoBot('race', 0, 1);
  }, [p, LAP]);
  await until(() => window.__game.race().phase === 3, null, 20000);
  const r = await race();
  await ev(() => window.__game.autoBot('off'));
  // R1: the pay waits at the race office; after: what is held plus what is owed.
  const res = (await ranch()).res;
  const o = await ev(() => window.__game.office());
  check('the pay waits at the office, nothing banked yet', res.join() === before.join() && o.fuel === r.fuel && o.shrap === r.shrap, JSON.stringify([o.fuel, o.shrap]));
  return { before, after: [res[0] + o.fuel, res[1], res[2] + o.shrap], r };
}

async function testFinish() {
  // Red (rarity step 1): a harvest gives 3 Fuel, 6 Steaks, 2 Shrapnel; first takes all of it.
  const a = await finish(1, [0], [0]);
  check('first: the Fuel and Shrapnel a harvest gives, no steaks (red: 3 and 2)', a.r.place === 1 && a.after[0] - a.before[0] === 3 && a.after[2] - a.before[2] === 2 && a.after[1] === a.before[1] && a.r.wins === 1, JSON.stringify([a.r.place, a.before, a.after]));
  await until(() => document.getElementById('racePay').getClientRects().length > 0, null, 3000);
  check('the board shows the place and the pay', (await text('racePlace')) === '1/5' && (await has('racePlace', 'is-first')) && (await text('raceFuel')) === '3' && (await text('raceShrap')) === '2');
  const t0 = await now();
  await until(() => window.__game.race().phase === 0, null, 15000);
  const st = await state();
  check('after 4 s the player stands at the gate on foot, the race over', Math.abs(st.t - t0 - 4) < 0.6 && Math.abs(st.x - GATE.x) < 0.01 && Math.abs(st.z - GATE.z) < 0.01 && (await race()).slot === -1 && !(await race()).fieldShown, (st.t - t0).toFixed(2));
  await waitGame(1.2);
  check('and the panel and the camera are back', (await ranch()).open >= 0 && (await text('penHead')) === 'Race office' && (await ev(() => window.__game.view())).scale === 1 && !(await shownEl('raceBoard')));
  // Gold (step 11) and big: a harvest gives 58 Fuel and 30 Shrapnel (a plain one 29 and 15).
  const g = await finish(1, [0], [11], true);
  check('first on a big gold one: 58 Fuel and 30 Shrapnel', g.after[0] - g.before[0] === 58 && g.after[2] - g.before[2] === 30, JSON.stringify([g.before, g.after]));
  const c = await finish(3, [0], [11]);
  check('third: a quarter of it, rounded up (gold: 8 and 4), no steaks', c.r.place === 3 && c.after[0] - c.before[0] === 8 && c.after[1] === c.before[1] && c.after[2] - c.before[2] === 4 && c.r.wins === 0, JSON.stringify([c.r.place, c.before, c.after]));
  await waitGame(0.2);
  const s = await saved();
  const e = await finish(2, [0], [11]);
  check('second: half of it, rounded up (gold: 15 and 8)', e.r.place === 2 && e.after[0] - e.before[0] === 15 && e.after[2] - e.before[2] === 8, JSON.stringify([e.r.place, e.before, e.after]));
  const f = await finish(4, [0], [11]);
  check('fourth: 1 Fuel and nothing else', f.r.place === 4 && f.after[0] - f.before[0] === 1 && f.after[2] === f.before[2], JSON.stringify([f.r.place, f.before, f.after]));
  check('the pay is saved', s.ranch.res[0] + s.office.fuel === c.after[0] && s.office.fuel === 8, JSON.stringify([s.ranch.res, s.office]));
}

async function testLate() {
  await running([0], [3]);
  await ev((L) => { for (let i = 1; i < 5; i++) window.__game.placeRacer(i, 2 * L - 2, i - 2.5); }, LAP);
  await until(() => window.__game.race().done === 4, null, 10000);
  const t0 = await now();
  check('four rivals home: the player is last', (await race()).place === 5 && (await race()).phase === 2);
  await ev(() => window.__game.fast(4));
  await until(() => window.__game.race().phase === 3, null, 40000);
  const t1 = await now();
  const r = await race();
  check('15 s after the last rival the race ends, the player placed last', r.place === 5 && r.fuel === 1 && Math.abs(t1 - t0 - 15) < 1, (t1 - t0).toFixed(2));
}

async function testWear() {
  await running([2 * WEAR1 + 5], [3]);
  check('the third race: wear 3 on the gene, traits kept', (await ranch()).genes[0] === 3 * WEAR1 + 5, String((await ranch()).genes[0]));
  // A reload in the middle of the race: over, the wear stays, the unicorn in its pen.
  await ev(() => window.__game.continueRun());
  await waitGame(0.2);
  const rr = await ranch();
  check('a reload in the race ends it: no race, the unicorn home, the wear kept', (await race()).phase === 0 && rr.slots[0] === 3 && rr.genes[0] === 3 * WEAR1 + 5 && (await race()).slot === -1);
  await atDesk({ shop: OWNED, ranch: { slots: [3], genes: [3 * WEAR1 + 5] } });
  check('worn out: it cannot race', (await text('btnHarv0')) === 'No racer');
  const f = await ev((g) => window.__game.rollFoals(200, 3, 0, g, 5, 0, g), 3 * WEAR1 + 5);
  check('its foals carry no wear', f.gene.every((g) => g >> 13 === 0), String(f.gene.length));
  // A worn-out pair still breeds.
  await start({ x: 0, z: -20 }, { shop: OWNED, ranch: { slots: [3, 5], genes: [3 * WEAR1, 3 * WEAR1] } });
  const c0 = (await ev(() => window.__game.breed())).clock[0];
  await waitGame(1);
  check('and it still breeds', (await ev(() => window.__game.breed())).clock[0] > c0);
}

async function testEscape() {
  await running([0], [3]);
  await ev(() => window.__game.setHunger(0, 0, 79.5));
  await waitGame(2);
  check('its pen starving, the racer does not escape while out racing', (await ranch()).slots[0] === 3 && (await race()).phase === 2);
  await running([0, 0], [3, 5]);
  await ev(() => window.__game.setHunger(0, 0, 79.5));
  await waitGame(2);
  const r = await ranch();
  check('its pen-mate can', r.slots[0] === 3 && r.slots[1] === -1, JSON.stringify(r.slots.slice(0, 2)));
  // The racer in the second slot: the first one goes.
  await atGate([0, 0], [3, 5]);
  await key(1);
  await key(2);
  await until(() => window.__game.race().phase === 2, null, 20000);
  await ev(() => window.__game.setHunger(0, 0, 79.5));
  await waitGame(2);
  const q = await ranch();
  check('whichever slot the racer is in', q.slots[0] === -1 && q.slots[1] === 5, JSON.stringify(q.slots.slice(0, 2)));
}

async function testPause() {
  await running([0], [3]);
  await ev(() => window.__game.autoBot('race', 0, 1));
  await waitGame(1);
  await page.keyboard.press('KeyP');
  await until(() => window.__game.scene() === 'pause', null, 3000);
  const a = await race();
  await page.waitForTimeout(500);
  const b = await race();
  check('paused: the race stands still', JSON.stringify(a.racers) === JSON.stringify(b.racers) && a.clock === b.clock);
  await page.keyboard.press('KeyP');
  await until((c) => window.__game.race().clock > c, b.clock, 5000);
  check('and goes on', (await race()).clock > b.clock);
  await ev(() => window.__game.newRun());
  await waitGame(0.2);
  check('a new run has no race and no course', (await race()).phase === 0 && (await shop()).course === 0 && !(await race()).courseShown);
}

// A whole race with the bot: ends in a place, inside 45 to 70 s, nothing broken.
async function testWhole() {
  await atGate([0], [3]);
  await ev(() => { window.__game.fast(8); window.__game.autoBot('race', -1, 1, 0.7, true); });
  const ok = await until(() => window.__game.race().phase === 3, null, 120000);
  const r = await race();
  check('a whole race by the bot ends after two laps in 45 to 60 s', ok && r.clock > 45 && r.clock < 60 && r.racers[0].run >= 2 * LAP, `${r.clock.toFixed(1)} s, place ${r.place}`);
  await ev(() => window.__game.autoBot('off'));
  await collectViolations();
  check('no invariant broke in it', seenViolations.length === 0, seenViolations.slice(0, 2).join(' | '));
}

// The player's racer running east down the straight, one buck: the stick per phase (how: 'miss'
// none against, 'counter' against in the shove, 'tell' against in the tell only), steered step by
// step by the in-page bot. Watched every drawn frame in the page.
async function buckOnce(gene, how) {
  await running([gene], [3]);
  await rivalsAt(150);
  await ev((c) => { window.__game.placeRacer(0, 2, 0); window.__game.autoBot('race', 0, 1, c, false); window.__game.setRacer(0, 0.3); }, how === 'counter' ? 1 : how === 'tell' ? -1 : 0);
  const out = await ev(() => new Promise((res) => {
    const log = { tell: [], shove: [], done: null, waitOff: 0 };
    const t0 = performance.now();
    const f = () => {
      const r = window.__game.race();
      const q = r.racers[0];
      const t = window.__game.state().t;
      const b = q.buck;
      const at = { t, off: q.off, v: q.v, side: b.side, mark: r.mark, x: q.x, z: q.z };
      if (b.phase === 1) log.tell.push(at);
      else if (b.phase === 2) log.shove.push(at);
      else if (b.countered + b.missed > 0 && !log.done) log.done = Object.assign({ left: b.t, countered: b.countered, missed: b.missed, slide: q.slide, charge: q.charge }, at);
      if (log.done && t > log.done.t + 0.7) { log.end = at; res(log); return; }
      if (performance.now() - t0 > 15000) { res(log); return; }
      requestAnimationFrame(f);
    };
    f();
  }));
  await ev(() => window.__game.autoBot('off'));
  return out;
}

async function testBuck() {
  const m = await buckOnce(0, 'miss');
  const t = m.tell;
  const ok = m.done && t.length > 3;
  check('a buck: 0.6 s of tell, then the shove, missed with no steering against it', ok && m.done.missed === 1 && Math.abs(m.shove[0].t - t[0].t - 0.6) < 0.12 && Math.abs(m.done.t - m.shove[0].t - 0.35) < 0.12, ok && `${(m.shove[0].t - t[0].t).toFixed(2)} ${(m.done.t - m.shove[0].t).toFixed(2)}`);
  // Heading east, side 1 is south, which is inward (off falls).
  check('the mark shows the side it will shove to, all through the tell', ok && t.slice(1).every((a) => a.mark.r > 0.5 && Math.abs((a.mark.z - a.z) * a.side - 2.4) < 0.6 && a.side === t[0].side), ok && JSON.stringify(t[1].mark));
  check('missed: 60% of its speed gone and slid over 1 m to that side', ok && m.done.v < 9 * 0.5 && (m.end.off - m.done.off) * -t[0].side > 1, ok && `v ${m.done.v.toFixed(2)} slid ${((m.end.off - m.done.off) * -t[0].side).toFixed(2)}`);
  check('the next comes 5 to 8 s later', ok && m.done.left > 4.8 && m.done.left <= 8, ok && m.done.left.toFixed(2));
  check('the mark goes after it', ok && m.end.mark.r === 0);
  const c = await buckOnce(0, 'counter');
  check('steering against the shove counters it: no slide, no loss of speed', c.done && c.done.countered === 1 && c.done.slide < 0.01 && c.done.v > 8.8 && Math.abs(c.done.off) < 0.8, c.done && `v ${c.done.v.toFixed(2)} off ${c.done.off.toFixed(2)}`);
  check('and adds 20% of a boost', c.done && m.done && Math.abs(c.done.charge - m.done.charge - 0.2) < 0.05, c.done && (c.done.charge - m.done.charge).toFixed(3));
  const w = await buckOnce(0, 'tell');
  check('steering against the tell alone does not', w.done && w.done.missed === 1);
  const h = await buckOnce(HUSH, 'miss');
  check('Hush: the next comes 10 to 16 s later', h.done && h.done.left > 9.8 && h.done.left <= 16, h.done && h.done.left.toFixed(2));
  await running([0], [3], undefined, true);
  const first = (await race()).racers.map((q) => q.buck);
  check('every racer bucks, the first 5 to 8 s in', first.every((b) => b.phase === 0 && b.t > 4 && b.t <= 8) && new Set(first.map((b) => b.t)).size === 5, first.map((b) => b.t.toFixed(1)).join());
}

// Fires a charged boost on the straight; the fastest the racer gets, and how long it lasts.
async function boostOnce(gene) {
  await running([gene], [3]);
  await rivalsAt(150);
  await ev(() => { window.__game.placeRacer(0, 2, 0); window.__game.bot(1, 0, false); window.__game.setRacer(0, null, 1); });
  return ev(() => new Promise((res) => {
    let top = 0;
    let t0 = -1;
    let last = 0;
    window.__game.action(1);
    const f = () => {
      const q = window.__game.race().racers[0];
      const t = window.__game.state().t;
      if (q.boost > 0 && t0 < 0) t0 = t - (1.5 - q.boost);
      if (q.boost > 0) last = t;
      top = Math.max(top, q.v);
      if (t0 >= 0 && q.boost === 0) res({ top, secs: last - t0, race: window.__game.race() });
      else requestAnimationFrame(f);
    };
    f();
    setTimeout(() => res({ top, secs: -1, race: window.__game.race() }), 8000);
  }));
}

async function testBoost() {
  await running([0], [3]);
  const nets = (await ev(() => window.__game.hunt())).nets;
  await ev(() => window.__game.bot(1, 0, false));
  const a = await ev(() => ({ t: window.__game.state().t, c: window.__game.race().charge }));
  await waitGame(1.5);
  const b = await ev(() => ({ t: window.__game.state().t, c: window.__game.race().charge }));
  check('the boost charges in 8 s', a.c < 0.3 && Math.abs((b.c - a.c) / (b.t - a.t) - 1 / 8) < 0.005, ((b.t - a.t) / (b.c - a.c)).toFixed(2));
  await ev(() => window.__game.action(1));
  await waitGame(0.2);
  check('pressed before it is charged: nothing, and no net', (await race()).boosts === 0 && (await ev(() => window.__game.hunt())).nets === nets && !(await has('btnAct', 'is-boost')));
  await ev(() => window.__game.setRacer(0, null, 1));
  await waitGame(0.2);
  check('charged: the bar and the action button light up', (await has('btnAct', 'is-boost')) && (await has('raceBoost', 'is-ready')) && (await shownEl('raceBoost')));
  const p = await boostOnce(0);
  check('the boost: 1.5 s at up to 22% faster, the charge used', Math.abs(p.secs - 1.5) < 0.15 && Math.abs(p.top - 9 * 1.22) < 0.15 && p.race.boosts === 1 && p.race.charge < 0.1, `${p.secs.toFixed(2)} s ${p.top.toFixed(2)} m/s`);
  const z = await boostOnce(FIZZ);
  check('Fizz: 32% faster', Math.abs(z.top - 9 * 1.32) < 0.15, z.top.toFixed(2));
  const hz = await boostOnce(FIZZ + HEAT);
  check('never past 1.4 times the plain speed', hz.top <= 12.6 + 1e-6 && hz.top > 12, hz.top.toFixed(2));
  // Rival 1 is 3 m behind in the same lane, rival 2 is 3 m ahead.
  await running([0], [3]);
  const g = await ev(() => new Promise((res) => {
    for (let i = 3; i < 5; i++) window.__game.placeRacer(i, 150 + i * 6, 0);
    window.__game.bot(1, 0, false);
    window.__game.placeRacer(0, 10, 0);
    window.__game.placeRacer(1, 7, 0);
    window.__game.placeRacer(2, 13, 0);
    window.__game.setRacer(0, null, 1);
    window.__game.action(1);
    const f = () => {
      const r = window.__game.race();
      if (r.boosts > 0) res({ g: r.gassed, a: r.racers[1].v / r.racers[1].top, b: r.racers[2].v / r.racers[2].top });
      else requestAnimationFrame(f);
    };
    f();
    setTimeout(() => res(null), 5000);
  }));
  check('the boost gasses the rival close behind (a quarter slower), not one ahead', !!g && g.g === 1 && g.a < 0.95 && g.b > 0.97, g && `${g.a.toFixed(2)} ${g.b.toFixed(2)}`);
  await running([0], [3]);
  await ev(() => { for (let i = 1; i < 5; i++) window.__game.setRacer(i, null, 1); });
  check('charged rivals boost too, within 4 s', await until(() => window.__game.race().racers.slice(1).some((q) => q.boost > 0), null, 20000));
  await running([0], [3]);
  await ev(() => { window.__game.setRacer(0, null, 1); window.__game.newRun(); });
  await waitGame(0.3);
  check('a new run puts the action button back', !(await has('btnAct', 'is-boost')));
}

async function testMonitor() {
  await running([0], [3]);
  await ev(() => window.__game.breakRace('buck'));
  check('the monitor fires on a planted buck without its full tell', await until(() => window.__game.violations().some((v) => /buck without its full tell/.test(v)), null, 5000));
  await running([0], [3]);
  await collectViolations();
  await ev(() => window.__game.breakRace());
  const hit = await until(() => window.__game.violations().some((v) => /racer 0 speed/.test(v)), null, 5000);
  const v = await ev(() => window.__game.violations());
  check('the monitor fires on a planted impossible speed', hit, v.slice(0, 1).join());
}

(async () => {
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=low&nounicorns');
  await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 30000 });
  const tests = { testCounter, testCourse, testGate, testStart, testRide, testBump, testFinish, testLate, testWear, testEscape, testPause, testBuck, testBoost, testWhole, testMonitor };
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
  console.log(`RESULT race ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
