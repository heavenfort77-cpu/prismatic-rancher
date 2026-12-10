// Sonic check (Batch 5a.2): the counter's gear row (Waders, then Earmuffs 60 Horn-Shrapnel, then
// Owned; notice; saved); a pulse runs 14 m/s for 40 m and knocks the player down (a pip, thrown
// along the pulse) without earmuffs, nothing with them; a pulse bounces off a crystal wall and
// comes back; a cavern unicorn that bolts shakes 0.5 s, then fires from its rear (bog ones never);
// a tied cavern unicorn fires a pulse at the player in place of its gas jet (dodged by stepping
// aside during the tell, muffled by earmuffs), a bog one still jets; the pool of 8; save v20
// round trip, bad values, v19 migration. Invariant monitor throughout, and fires on a planted hit
// with a short tell.
// Usage: node tools/check-sonic.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 153, 155, 177 to 188), not from
// CONFIG: earmuffs 60 Horn-Shrapnel; tell 0.5 s; 14 m/s; 40 m; hit 0.8 m; pool 8; the counter at
// (3.5, 5.8), stood at (3.5, 6.6); walls 1.2 thick; pips 3.
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const COUNTER = { x: 3.5, z: 6.6 };
const FAR = { x: 0, z: -30 };
const THICK = 1.2;
let OPEN = null;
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
const sonic = () => ev(() => window.__game.sonic());
const shop = () => ev(() => window.__game.shop());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const now = async () => (await state()).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 120000);
}
async function start(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    window.__game.botOff();
    window.__game.boltChance();
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, extra, version || SAVE_V]);
  await waitGame(0.2);
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const gear = (muffs) => ({ shop: { waders: 1, earmuffs: muffs ? 1 : 0 } });
// A caverns spot with no chamber within 30 m (placement is pure, so this reads every chunk).
async function openSpot() {
  return ev(() => {
    const all = [];
    for (let cz = -22; cz <= 21; cz++) for (let cx = -22; cx <= 21; cx++) { const c = window.__game.chamberAt(cx, cz); if (c) all.push(c); }
    for (let a = 0.1; a < Math.PI * 2; a += 0.05) {
      const p = { x: Math.cos(a) * 400, z: Math.sin(a) * 400 };
      if (Math.hypot(p.x, p.z - 400) < 40) continue;
      if (all.every((c) => Math.hypot(c.x - p.x, c.z - p.z) > c.r + 1.2 + 30)) return p;
    }
    return null;
  });
}
async function lone() {
  const list = await ev(() => window.__game.chambers());
  return list.find((c) => list.every((o) => o === c || dist(o, c) > c.r + o.r + 2 * THICK + 10)) || null;
}
function solidWall(c) {
  const a = c.walls.map((w) => Math.atan2(w[1] - c.z, w[0] - c.x));
  return { x: Math.cos(a[0]), z: Math.sin(a[0]), w: c.walls[0] };
}

async function testGear() {
  await start(COUNTER, { ranch: { res: [0, 0, 100] } });
  check('gear row before the waders: Waders 20', (await text('btnHarv0')) === 'Waders' && (await text('penSwatch0')) === '20');
  await start(COUNTER, Object.assign({ ranch: { res: [0, 0, 59] } }, { shop: { waders: 1 } }));
  check('waders owned: the row offers Earmuffs for 60, greyed at 59', (await text('btnHarv0')) === 'Earmuffs' && (await text('penSwatch0')) === '60' && (await has('btnHarv0', 'is-off')));
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  check('key 1 at 59 buys nothing', (await shop()).earmuffs === 0 && (await ev(() => window.__game.ranch())).res[2] === 59);
  await start(COUNTER, { ranch: { res: [0, 0, 70] }, shop: { waders: 1 } });
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  const s = await shop();
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  // 5b.1: after the earmuffs the gear row offers the Suit.
  check('buy: earmuffs owned, 60 Horn-Shrapnel spent, the row moves on to the Suit, saved', s.earmuffs === 1 && (await ev(() => window.__game.ranch())).res[2] === 10 && (await text('btnHarv0')) === 'Suit' && saved.shop.earmuffs === 1 && saved.v === SAVE_V, JSON.stringify(s));
  check('its Company notice card shows', (await text('notice')).startsWith('Hear no fart, fear no fart!'));
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  check('no second purchase', (await ev(() => window.__game.ranch())).res[2] === 10);
}

async function testPulse() {
  OPEN = OPEN || await openSpot();
  if (!OPEN) { check('an open caverns spot found', false); return; }
  const P = OPEN;
  await start(P, gear(false));
  // Speed in game time: the firing time and each reading come from the page in one call.
  const t0 = await ev(([x, z]) => { window.__game.firePulse(x + 10, z, -1, 0); return window.__game.state().t; }, [P.x, P.z]);
  await waitGame(0.3);
  const mid = await ev(() => ({ q: window.__game.sonic().list[0], t: window.__game.state().t }));
  const v = mid.q ? mid.q.ran / (mid.t - t0) : 0;
  check('a pulse runs 14 m/s (game time)', Math.abs(v - 14) < 0.8, v.toFixed(2));
  await until(() => window.__game.hunt().knocks > 0, null, 5000);
  const h = await hunt();
  const s = await state();
  check('without earmuffs a hit is a knockdown: a pip used, thrown along the pulse (west)', h.knocks === 1 && h.pips === 2 && (await sonic()).hits === 1, JSON.stringify({ knocks: h.knocks, pips: h.pips }));
  await waitGame(0.3);
  check('thrown along the pulse', (await state()).x < s.x + 0.01 && (await state()).x < P.x - 0.2, ((await state()).x - P.x).toFixed(2));
  await start(P, gear(true));
  await ev(([x, z]) => window.__game.firePulse(x + 10, z, -1, 0), [P.x, P.z]);
  await waitGame(1.5);
  const h2 = await hunt();
  check('with earmuffs a hit does nothing (muffled)', h2.knocks === 0 && h2.pips === 3 && (await sonic()).muffled === 1);
  await start(P, gear(false));
  await ev(([x, z]) => window.__game.firePulse(x + 2, z, 1, 0), [P.x, P.z]);
  await waitGame(2.6);
  const away = await sonic();
  check('a pulse ends after 40 m (2.9 s): still flying at 2.6 s, gone by 3.2 s', away.list.length === 1 && away.list[0].ran > 35 && away.list[0].ran <= 40, JSON.stringify(away.list.map((q) => q.ran.toFixed(1))));
  await waitGame(0.6);
  check('gone after 40 m, no hit', (await sonic()).list.length === 0 && (await hunt()).knocks === 0);
  const n = await ev(([x, z]) => { const out = []; for (let i = 0; i < 9; i++) out.push(window.__game.firePulse(x + 5, z + 30, 0, 1)); return out; }, [P.x, P.z]);
  check('a pool of 8: the ninth is not fired', n.slice(0, 8).every((k) => k >= 0) && n[8] === -1, n.join());
}

async function testBounce() {
  await start({ x: 0, z: 380 }, gear(false));
  const c = await lone();
  if (!c) { check('bounce: a lone chamber found', false); return; }
  const w = solidWall(c);
  await start({ x: c.x, z: c.z }, gear(false));
  // From near a solid wall straight at it: the pulse bounces back through the centre, onto the player.
  await ev(([x, z, dx, dz]) => window.__game.firePulse(x, z, dx, dz), [c.x + w.x * (c.r - 1.5), c.z + w.z * (c.r - 1.5), w.x, w.z]);
  await waitGame(0.05);
  await until(() => window.__game.hunt().knocks > 0 || window.__game.sonic().list.length === 0, null, 5000);
  const s = await sonic();
  check('a pulse fired at a crystal wall bounces back and hits the player behind it', s.bounces >= 1 && s.hits === 1 && (await hunt()).knocks === 1, JSON.stringify({ bounces: s.bounces, hits: s.hits }));
  // Bounced from outside: fired at the outer face, it never gets in.
  const o = { x: c.x + w.x * (c.r + THICK + 4), z: c.z + w.z * (c.r + THICK + 4) };
  // The player stands 12 m to the side, off the pulse's line both ways.
  await start({ x: o.x - w.z * 12, z: o.z + w.x * 12 }, gear(false));
  await ev(([x, z, dx, dz]) => window.__game.firePulse(x, z, dx, dz), [o.x, o.z, -w.x, -w.z]);
  let inside = false;
  for (let i = 0; i < 12; i++) {
    await waitGame(0.1);
    for (const q of (await sonic()).list) if (Math.hypot(q.x - c.x, q.z - c.z) < c.r + THICK) inside = true;
  }
  check('a pulse at a wall from outside bounces off and never gets inside', !inside && (await sonic()).bounces >= 1);
}

async function testBolt() {
  OPEN = OPEN || await openSpot();
  const P = OPEN;
  await start(P, gear(false));
  await ev(() => window.__game.boltChance(1));
  const i = await ev(([x, z]) => window.__game.spawnAt(x, z - 8, 0, false), [P.x, P.z]);
  await ev(() => window.__game.bot(0, -1, true, 0, -1));
  check('a cavern unicorn that bolts asks for a pulse: its tell starts', await until((i) => window.__game.sonic().list.some((q) => q.owner === i && q.phase === 1), i, 8000));
  await ev(() => window.__game.botOff());
  const read = () => ev((i) => ({ u: window.__game.unicorns().find((v) => v.i === i), q: window.__game.sonic().list.find((q) => q.owner === i && q.phase === 1) }), i);
  const a = await read();
  await waitGame(0.12);
  const b = await read();
  check('during the tell it shakes (counting down) and the ring sits on it', !!(a.u && a.q && b.u && b.q) && a.u.sonic > b.u.sonic && b.u.sonic > 0 && dist(a.q, a.u) < 0.5, JSON.stringify({ a: a.u && a.u.sonic, b: b.u && b.u.sonic }));
  await until((i) => window.__game.sonic().list.some((q) => q.owner === i && q.phase === 2), i, 3000);
  const fly = (await sonic()).list.find((q) => q.owner === i && q.phase === 2);
  if (!fly) { check('after 0.5 s the pulse leaves its rear', false, 'no pulse'); return; }
  const pl = await state();
  const toward = (pl.x - fly.x) * fly.dx + (pl.z - fly.z) * fly.dz;
  check('after 0.5 s the pulse leaves its rear, back toward the chasing player', fly && fly.tell >= 0.5 - 1e-6 && toward > 0, JSON.stringify({ tell: fly && fly.tell, toward }));
  await start(P, gear(false));
  await ev(() => window.__game.boltChance(0));
  const j = await ev(([x, z]) => window.__game.spawnAt(x, z - 8, 0, false), [P.x, P.z]);
  await ev(() => window.__game.bot(0, -1, true, 0, -1));
  await until((j) => { const u = window.__game.unicorns().find((v) => v.i === j); return u && u.state === 4; }, j, 8000);
  await waitGame(0.8);
  check('with the chance at 0 a bolt fires nothing (the chance decides)', (await sonic()).fired === 0);
  await start({ x: 0, z: 250 }, gear(false));
  await ev(() => window.__game.boltChance(1));
  const bog = await ev(() => window.__game.spawnAt(0, 242, 0, false));
  await ev(() => window.__game.bot(0, -1, true, 0, -1));
  await until((b) => { const u = window.__game.unicorns().find((v) => v.i === b); return u && u.state === 4; }, bog, 8000);
  await waitGame(0.8);
  check('a bog unicorn that bolts never fires a pulse', (await sonic()).fired === 0);
  await ev(() => { window.__game.botOff(); window.__game.boltChance(); });
}

async function tieReady(x, z) {
  const i = await ev(([x, z]) => { const i = window.__game.spawnAt(x, z - 6, 0, false); window.__game.bot(0, 0, false, 0, -1); window.__game.action(1); return i; }, [x, z]);
  await until((i) => { const u = window.__game.unicorns().find((v) => v.i === i); return u && u.state === 6; }, i, 5000);
  await ev(() => window.__game.bot(0, -1, false, 0, -1));
  await until(() => { if (window.__game.hunt().tieTarget < 0) return false; window.__game.bot(0, 0, false, 0, -1); return true; }, null, 8000);
  await waitGame(0.1);
  return i;
}

async function testTie() {
  OPEN = OPEN || await openSpot();
  const P = OPEN;
  await start(P, gear(false));
  const i = await tieReady(P.x, P.z);
  await ev(() => window.__game.forceJet(1));
  await waitGame(0.1);
  const s = await sonic();
  check('a tied cavern unicorn fires a sonic tell in place of its gas jet', s.list.some((q) => q.owner === i && q.why === 2 && q.phase === 1) && !(await ev(() => window.__game.jet())).on, JSON.stringify(s.list));
  await until(() => window.__game.hunt().knocks > 0, null, 3000);
  check('standing still during the tell: the pulse knocks the player down', (await hunt()).knocks === 1 && (await sonic()).hits === 1);
  await start(P, gear(false));
  await tieReady(P.x, P.z);
  await ev(() => window.__game.forceJet(1));
  await ev(() => window.__game.bot(1, 0, true, 0, -1));
  await waitGame(1.2);
  await ev(() => window.__game.bot(0, 0, false, 0, -1));
  check('stepping aside during the tell dodges it', (await hunt()).knocks === 0 && (await sonic()).fired === 1 && (await sonic()).hits === 0);
  await start(P, gear(true));
  await tieReady(P.x, P.z);
  await ev(() => window.__game.forceJet(1));
  await waitGame(1.0);
  check('with earmuffs the tie pulse is muffled and the tie goes on', (await hunt()).knocks === 0 && (await sonic()).muffled === 1 && (await hunt()).tieTarget >= 0);
  await start({ x: 200, z: -100 }, gear(false));
  await tieReady(200, -100);
  await ev(() => window.__game.forceJet(1));
  await waitGame(0.1);
  check('a tied bog unicorn still jets gas (no pulse)', (await ev(() => window.__game.jet())).on && (await sonic()).list.length === 0);
  await ev(() => window.__game.botOff());
}

async function testSave() {
  await start(FAR, { shop: { waders: 1, earmuffs: 1 } });
  check('v20 save keeps the earmuffs', (await shop()).earmuffs === 1);
  await start(FAR, { shop: { waders: 0, earmuffs: 1 } });
  check('bad value: earmuffs without waders read as none', (await shop()).earmuffs === 0);
  await start(FAR, { shop: { waders: 1 }, ranch: { res: [0, 0, 7] } }, SAVE_V - 1);
  check('v19 save migrates: waders kept, no earmuffs', (await shop()).waders === 1 && (await shop()).earmuffs === 0 && (await ev(() => window.__game.ranch())).res[2] === 7);
  await ev(() => { localStorage.removeItem('prismatic-rancher.save'); window.__game.newRun(); window.__game.fast(1); });
  await waitGame(0.2);
  check('new run: no earmuffs, no pulses', (await shop()).earmuffs === 0 && (await sonic()).list.length === 0);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testGear, testPulse, testBounce, testBolt, testTie, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await start({ x: 0, z: 380 }, gear(false));
  await ev(() => { const s = window.__game.state(); window.__game.firePulse(s.x + 3, s.z, -1, 0, 0.2); });
  check('the monitor fires on a hit with a short tell', await until(() => window.__game.violations().some((x) => x.includes('sonic hit without a full tell')), null, 3000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT sonic ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
