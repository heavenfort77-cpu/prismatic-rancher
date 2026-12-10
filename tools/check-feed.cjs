// Feed logic check (Batch 3b.1): feed bin and carrying, hungry pens and posts, rattling
// tell, escapes, feeding and fetching fix it, the intake never gets hungry, play time only,
// post warning ping and minimap dot flash, save v6 round trip and v5 migration. Laptop size.
// Usage: node tools/check-feed.cjs dist/index.html [testA,testB]
// Expected values come from the stated 3b.1 assumptions (HANDOFF), not from CONFIG:
// fed 240 s, hungry 60 s, rattle 20 s, carry 2. Since 4c.1 the bin holds Cotton Candy Grass (6 to
// start, no free refill; a save from before 4c.1 keeps its bin portions as grass).
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const FULL = 240;
const WARN = 60;
const RATTLE = 20;
const PEN0 = 0;
const POST0_UNIT = 6;
const BIN = { x: -3.5, z: 5.8 };
const GATE = { x: 9.5, z: 1.9 };
const POST = { x: 0, z: -100 };
const PH = { fed: 0, hungry: 1, rattle: 2 };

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
async function startAt(x, z, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [x, z, extra, version || 6]);
  await waitGame(0.1);
}
const fast = (n) => ev((n) => window.__game.fast(n), n);
const now = async () => (await ev(() => window.__game.state())).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 60000);
}
const feed = () => ev(() => window.__game.feed());
const ranch = () => ev(() => window.__game.ranch());
const hunt = () => ev(() => window.__game.hunt());
const posts = () => ev(() => window.__game.posts());
const unicorns = () => ev(() => window.__game.unicorns());
const setHunger = (i, f, h) => ev(([i, f, h]) => window.__game.setHunger(i, f, h), [i, f, h]);
const act = async () => { await ev(() => window.__game.action(1)); await waitGame(0.15); };
const hidden = (sel) => ev((sel) => document.querySelector(sel).classList.contains('is-hidden'), sel);

async function testBin() {
  await startAt(BIN.x, BIN.z + 0.8);
  const f0 = await feed();
  check('a fresh game: 6 grass in the bin, nothing carried, every pen and post fed', f0.bin === 6 && f0.carry === 0 && f0.phase.every((p) => p === PH.fed) && f0.food.every((v) => v === FULL), JSON.stringify({ bin: f0.bin, carry: f0.carry }));
  check('at the bin the action button turns into feed', f0.actFeed);
  await act();
  await act();
  const f1 = await feed();
  check('two presses at the bin carry 2 portions, 4 grass left', f1.carry === 2 && f1.bin === 4 && (await ev(() => document.getElementById('feedCount').textContent)) === '2', JSON.stringify({ carry: f1.carry, bin: f1.bin }));
  await act();
  const f2 = await feed();
  check('carrying 2 is the most: a third press takes nothing', f2.carry === 2 && f2.bin === 4 && !f2.actFeed);
  await fast(8);
  await waitGame(31);
  await fast(1);
  check('no free refill: the bin still holds 4 grass after 31 s (4c.1)', (await feed()).bin === 4);
}

async function testHungerAndEscape() {
  await startAt(GATE.x, GATE.z + 6, { ranch: { slots: [3, -1] } });
  await setHunger(PEN0, 0.5, 0);
  await waitGame(1);
  const f1 = await feed();
  check('food runs out: the pen goes hungry', f1.phase[PEN0] === PH.hungry && f1.food[PEN0] === 0, JSON.stringify({ phase: f1.phase[PEN0], food: f1.food[PEN0] }));
  check('an empty pen never goes hungry', f1.phase[1] === PH.fed && f1.food[1] === FULL);
  await setHunger(PEN0, 0, WARN - 0.5);
  await waitGame(1);
  check('after 60 s hungry the gate rattles', (await feed()).phase[PEN0] === PH.rattle);
  await fast(4);
  await waitGame(RATTLE - 3);
  await fast(1);
  const mid = await ranch();
  check('no escape during the 20 s rattle (the tell)', mid.slots[0] === 3 && (await feed()).escapes === 0);
  await fast(4);
  await until(() => window.__game.feed().escapes > 0, null, 20000);
  await fast(1);
  const r = await ranch();
  const f2 = await feed();
  const u = (await unicorns()).find((q) => q.color === 3);
  check('then one unicorn escapes from the pen', r.slots[0] === -1 && f2.escapes === 1, JSON.stringify(r.slots.slice(0, 2)));
  check('the escapee runs off wary from the pen gate', !!u && u.wary > 0 && Math.hypot(u.x - GATE.x, u.z - (GATE.z + 1)) < 8, JSON.stringify(u));
  check('the empty pen is back to fed', f2.phase[PEN0] === PH.fed && f2.food[PEN0] === FULL);
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('an escape saves', !!saved && saved.v === SAVE_V && saved.ranch.slots[0] === -1);
}

async function testTwoInPen() {
  await startAt(GATE.x, GATE.z + 6, { ranch: { slots: [1, 2] } });
  await setHunger(PEN0, 0, WARN + RATTLE - 0.2);
  await until(() => window.__game.feed().escapes > 0, null, 5000);
  const f = await feed();
  check('a pen of two loses one, then starts hungry again (not fed)', (await ranch()).slots.slice(0, 2).filter((c) => c >= 0).length === 1 && f.phase[PEN0] === PH.hungry && f.hungry[PEN0] < 2, JSON.stringify({ phase: f.phase[PEN0], hungry: f.hungry[PEN0] }));
}

async function testFeeding() {
  await startAt(GATE.x, GATE.z + 0.6, { ranch: { slots: [5, -1] }, feed: { carry: 1 } });
  await setHunger(PEN0, 0, WARN + 5);
  await waitGame(0.2);
  const nets0 = (await hunt()).nets;
  check('carrying feed at a hungry pen gate, the action button is feed', (await feed()).actFeed);
  await act();
  const f = await feed();
  check('feeding fixes it: fed, food full, one portion used, no net fired', f.phase[PEN0] === PH.fed && Math.abs(f.food[PEN0] - FULL) < 0.5 && f.carry === 0 && (await hunt()).nets === nets0, JSON.stringify({ phase: f.phase[PEN0], food: f.food[PEN0], carry: f.carry }));
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('feeding saves', !!saved && saved.feed && saved.feed.carry === 0);
  await startAt(GATE.x + 0.3, GATE.z + 0.6, { ranch: { slots: [5, -1] }, feed: { carry: 1 } });
  await setHunger(PEN0, 130, 0);
  await waitGame(0.1);
  const netsF = (await hunt()).nets;
  const actF = (await feed()).actFeed;
  await act();
  // At the gate the barn refills nets each step, so a fired net shows as a net in flight or landed.
  const fired = (await hunt()).nets < netsF || (await ev(() => window.__game.netsLanded())) > 0 || (await feed()).carry === 1;
  check('a well-fed pen (over half) is not fed: the portion is kept', !actF && (await feed()).carry === 1 && fired, JSON.stringify({ actF, carry: (await feed()).carry, open: (await ranch()).open }));
  await setHunger(PEN0, 110, 0);
  await waitGame(0.1);
  await act();
  check('at half or less it takes a top-up', (await feed()).carry === 0 && (await feed()).food[PEN0] > 239);
  await startAt(14, 7, { ranch: { slots: [5, -1] }, feed: { carry: 1 } });
  await waitGame(0.2);
  const nets1 = (await hunt()).nets;
  await act();
  check('away from bin and pens the action still fires a net; the portion is kept', (await hunt()).nets === nets1 - 1 && (await feed()).carry === 1);
}

async function testIntake() {
  await startAt(4.6, 12.6, { ranch: { intake: [4, -1] }, feed: { carry: 1 } });
  check('at the intake the action is not feed (the intake never gets hungry)', !(await feed()).actFeed);
  await fast(8);
  await waitGame(FULL + WARN + RATTLE + 5);
  await fast(1);
  const r = await ranch();
  const f = await feed();
  check('a unicorn waits at the intake past every hunger timer and stays', r.slots[12] === 4 && f.escapes === 0 && f.phase.every((p) => p === PH.fed));
}

async function testPost() {
  await startAt(0, 9, { posts: { held: [2, -1] } });
  await setHunger(POST0_UNIT, 0, 1);
  await waitGame(0.3);
  check('a hungry post far away shows a flashing ping at the screen edge', !(await hidden('.ping--post')));
  const seen = new Set();
  for (let k = 0; k < 14; k++) {
    seen.add((await ev(() => window.__game.minimap())).marks.filter((m) => m.kind === 8).length);
    await page.waitForTimeout(120);
  }
  check('its minimap dot flashes (drawn, then not)', seen.has(0) && seen.has(1), JSON.stringify([...seen]));
  await setHunger(POST0_UNIT, 0, WARN + RATTLE - 0.2);
  await until(() => window.__game.feed().escapes > 0, null, 5000);
  const p = await posts();
  const u = (await unicorns()).find((q) => q.color === 2);
  check('a starved post loses its unicorn; far from the player it appears 56 m out toward the post', p.held[0] === -1 && !!u && Math.abs(Math.hypot(u.x, u.z - 9) - 56) < 3 && u.z < 9, JSON.stringify(u));
  await waitGame(0.2);
  check('the empty post is fed again and its ping goes', (await feed()).phase[POST0_UNIT] === PH.fed && await hidden('.ping--post'));
  await startAt(POST.x, POST.z + 2.5, { posts: { held: [6, -1] } });
  await setHunger(POST0_UNIT, 0, 30);
  await page.keyboard.press('Digit1');
  await waitGame(0.2);
  check('fetching fixes a hungry post', (await feed()).phase[POST0_UNIT] === PH.fed && (await hunt()).cart === 1);
  await startAt(POST.x, POST.z + 2.5, { posts: { held: [6, -1] }, feed: { carry: 2 } });
  await setHunger(POST0_UNIT, 0, 30);
  await act();
  check('feeding fixes a hungry post', (await feed()).phase[POST0_UNIT] === PH.fed && (await feed()).carry === 1);
}

async function testPlayTimeOnly() {
  await startAt(GATE.x, GATE.z + 6, { ranch: { slots: [3, -1] } });
  await setHunger(PEN0, 100, 0);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  const a = (await feed()).food[PEN0];
  await page.waitForTimeout(2000);
  const b = (await feed()).food[PEN0];
  const scene = await ev(() => window.__game.scene());
  await page.keyboard.press('Escape');
  check('the hunger clock stops while paused', scene === 'pause' && a === b, JSON.stringify({ a, b, scene }));
}

async function testSave() {
  await startAt(GATE.x, GATE.z + 6, { ranch: { slots: [3, -1, 4, -1] }, posts: { held: [1, -1] }, feed: { bin: 1, carry: 2, food: [0, 120, 240, 240, 240, 240, 0], hungry: [65, 0, 0, 0, 0, 0, 10] } });
  const f = await feed();
  check('version 6 save: its bin portion becomes grass; carry and every clock restored', f.bin === 1 && f.carry === 2 && f.phase[PEN0] === PH.rattle && Math.abs(f.food[1] - 120) < 1 && f.phase[POST0_UNIT] === PH.hungry, JSON.stringify({ bin: f.bin, carry: f.carry, phase: f.phase.slice(0, 7) }));
  await ev(() => window.__game.newRun());
  await waitGame(0.1);
  await startAt(GATE.x, GATE.z + 6, { ranch: { slots: [3, 4] }, posts: { held: [1, -1] } }, 5);
  const f5 = await feed();
  check('version 5 save migrates: 6 grass, nothing carried, everyone fed', f5.bin === 6 && f5.carry === 0 && f5.phase.every((p) => p === PH.fed) && (await ranch()).slots.slice(0, 2).join() === '3,4');
  await setHunger(PEN0, 0, 10);
  await ev(() => window.__game.newRun());
  await waitGame(0.1);
  const fn = await feed();
  check('new run: 6 grass, nothing carried, everyone fed', fn.bin === 6 && fn.carry === 0 && fn.phase.every((p) => p === PH.fed));
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testBin, testHungerAndEscape, testTwoInPen, testFeeding, testIntake, testPost, testPlayTimeOnly, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT feed ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
