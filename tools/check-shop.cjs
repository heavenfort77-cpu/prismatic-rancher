// Counter and mud check (Batch 3b.2): counter panel, buying waders, pens and belt capacity,
// refusing when short or maxed, Company notice cards, spending ledger, belt with a waiting
// unicorn, toffee mud speed with and without waders, save v7 round trip and v6 migration.
// Usage: node tools/check-shop.cjs dist/index.html [testA,testB]
// Expected values come from the stated 3b.2 assumptions (HANDOFF), not from CONFIG:
// waders 20 Shrapnel, pen 240 Steaks +60 per pen past 4 (max 6), belt +1 for 90 Fuel (max 2)
// (3b.3 tuning by econ bot runs, changed on purpose; 3b.2 had 8, 12 +4, 20),
// mud 0.25 of speed, 0.75 with waders, notice 4 s.
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
const COUNTER = { x: 3.5, z: 6.6 };
// 5a.1 and 5b.1: the cavern and volcano posts moved the counter's panel code from 10 to 12.
const OPEN_SHOP = 12;
const GATE = { x: 9.5, z: 2.5 };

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
  }, [x, z, extra, version || 7]);
  await waitGame(0.1);
}
const fast = (n) => ev((n) => window.__game.fast(n), n);
const now = async () => (await ev(() => window.__game.state())).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 60000);
}
const shop = () => ev(() => window.__game.shop());
const harv = () => ev(() => window.__game.harv());
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const off = (id) => ev((id) => document.getElementById(id).classList.contains('is-off'), id);
const key = async (k) => { await page.keyboard.press('Digit' + k); await waitGame(0.15); };
const ranch = () => ev(() => window.__game.ranch());
const hunt = () => ev(() => window.__game.hunt());
const posts = () => ev(() => window.__game.posts());
const unicorns = () => ev(() => window.__game.unicorns());
const act = async () => { await ev(() => window.__game.action(1)); await waitGame(0.15); };
const hidden = (sel) => ev((sel) => document.querySelector(sel).classList.contains('is-hidden'), sel);


async function testPanel() {
  await startAt(COUNTER.x, COUNTER.z, { ranch: { res: [30, 30, 30] } });
  const r = await ranch();
  check('counter panel opens at the counter: 3 items, no mode switch', r.open === OPEN_SHOP && !(await hidden('#penPanel')) && (await text('penHead')) === 'Counter' && (await hidden('#penModes')) && !(await hidden('#penRow2')), 'open ' + r.open);
  check('items and prices: Waders 20, Pen 240, Belt +1 90', [await text('btnHarv0'), await text('btnHarv1'), await text('btnHarv2')].join() === 'Waders,Pen,Belt +1' && [await text('penSwatch0'), await text('penSwatch1'), await text('penSwatch2')].join() === '20,240,90');
  await startAt(GATE.x, GATE.z, { ranch: { slots: [3, -1, 5, -1] } });
  check('pen panel keeps two rows', await hidden('#penRow2'));
  await key(3);
  check('key 3 at a pen sends nothing (pens have two slots)', (await harv()).phase === 0 && (await ranch()).slots[2] === 5 && (await ranch()).slots[0] === 3);
}

async function testWaders() {
  await startAt(COUNTER.x, COUNTER.z, { ranch: { res: [30, 30, 30] } });
  await key(1);
  const s = await shop();
  const r = await ranch();
  check('buying waders: 20 Horn-Shrapnel spent, waders owned', s.waders === 1 && r.res.join() === '30,30,10' && s.spent.join() === '0,0,20', JSON.stringify({ s, res: r.res }));
  check('its Company notice card shows', !(await hidden('#notice')) && (await text('notice')).startsWith('Toffee-proof to the hip!'));
  // 5a.2: the gear row moves on to the earmuffs once the waders are owned (Owned only after both).
  check('the gear row now offers the Earmuffs', (await text('btnHarv0')) === 'Earmuffs');
  await key(1);
  check('owned waders cannot be bought again', (await ranch()).res[2] === 10 && (await shop()).buys === 1);
  await fast(4);
  await waitGame(4.2);
  await fast(1);
  check('the notice card goes after 4 s', await hidden('#notice'));
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('a purchase saves waders and the ledger', !!saved && saved.v === SAVE_V && saved.shop.waders === 1 && saved.ranch.spent.join() === '0,0,20' && saved.ranch.res.join() === '30,30,10');
}

async function testPens() {
  await startAt(COUNTER.x, COUNTER.z, { ranch: { res: [0, 250, 0] } });
  await key(2);
  const r1 = await ranch();
  check('a pen for 240 Sparkle-Steaks: 5 pens, next costs 300', r1.pens === 5 && r1.res[1] === 10 && (await text('penSwatch1')) === '300' && (await text('notice')).startsWith('More pens, more friends!'), JSON.stringify({ pens: r1.pens, res: r1.res }));
  await key(2);
  check('short of 300: refused, button off', (await ranch()).pens === 5 && (await ranch()).res[1] === 10 && await off('btnHarv1'));
  await startAt(COUNTER.x, COUNTER.z, { ranch: { pens: 5, res: [0, 320, 0] } });
  await key(2);
  const r2 = await ranch();
  check('the sixth pen, then Max', r2.pens === 6 && r2.res[1] === 20 && (await text('btnHarv1')) === 'Max');
  await key(2);
  check('no seventh pen', (await ranch()).pens === 6 && (await ranch()).res[1] === 20);
  await startAt(0, 20, { ranch: { pens: 6, slots: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], res: [0, 0, 0] }, cart: [{ color: 3, big: false }] });
  await ev(() => window.__game.bot(0, -1, false));
  await until(() => window.__game.hunt().cart === 0, null, 8000);
  await ev(() => window.__game.bot(0, 0, false));
  check('a bought pen takes deliveries (slot 11 of pen 6)', (await ranch()).slots[10] === 3);
}

async function testShort() {
  await startAt(COUNTER.x, COUNTER.z, { ranch: { res: [5, 5, 5] } });
  for (const k of [1, 2, 3]) await key(k);
  const s = await shop();
  check('short of everything: all three off, nothing bought, nothing spent', (await off('btnHarv0')) && (await off('btnHarv1')) && (await off('btnHarv2')) && s.buys === 0 && (await ranch()).res.join() === '5,5,5' && await hidden('#notice'));
}

async function testBelt() {
  await startAt(COUNTER.x, COUNTER.z, { ranch: { res: [95, 0, 0] } });
  await key(3);
  check('belt +1 for 90 Rainbow Fuel: 2 on the belt, then Max', (await shop()).belt === 2 && (await ranch()).res[0] === 5 && (await text('btnHarv2')) === 'Max' && (await text('notice')).startsWith('Twice the riders'));
  const savedB = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('the belt purchase is saved', !!savedB && savedB.shop.belt === 2 && savedB.ranch.spent[0] === 90);
  await startAt(GATE.x, GATE.z, { ranch: { slots: [3, 4, -1, -1], harvests: 1 }, shop: { belt: 2 } });
  await key(1);
  await key(2);
  const h = await harv();
  check('with belt 2 a second unicorn waits behind the rider', h.phase === 1 && h.color === 3 && h.queued === 1 && h.queue[0] === 4 && (await ranch()).slots[1] === -1, JSON.stringify({ phase: h.phase, queued: h.queued }));
  await startAt(GATE.x, GATE.z, { ranch: { slots: [3, 4, 5, -1], harvests: 1 }, shop: { belt: 2 } });
  await key(1);
  await key(2);
  await startAtKeep();
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('rider and waiting unicorn are saved', !!saved && saved.harv.rider.color === 3 && saved.harv.queue.length === 1 && saved.harv.queue[0].color === 4, JSON.stringify(saved && saved.harv));
  await fast(8);
  await until(() => window.__game.harv().pops >= 1, null, 20000);
  await fast(1);
  const h2 = await harv();
  check('after the pop the waiting one rides on its own', h2.phase !== 0 && h2.color === 4 && h2.queued === 0, JSON.stringify({ phase: h2.phase, color: h2.color }));
  await startAt(GATE.x, GATE.z, { ranch: { slots: [3, 4, 5, -1], harvests: 1 } });
  await key(1);
  await key(2);
  check('belt 1: the second send is refused, Busy', (await harv()).queued === 0 && (await ranch()).slots[1] === 4 && (await text('btnHarv1')) === 'Busy');
}

// Walks out of the barn radius and back so the barn-entry save runs (rider and queue).
async function startAtKeep() {
  await ev(() => window.__game.bot(0, 1, true));
  await until(() => window.__game.state().z > 14, null, 8000);
  await ev(() => window.__game.bot(0, -1, true));
  await until(() => window.__game.state().z < 9, null, 8000);
  await ev(() => window.__game.bot(0, 0, false));
}

async function walkSecond(x, z, extra) {
  await startAt(x, z, extra);
  const a = await ev(() => window.__game.state());
  await ev(() => window.__game.bot(1, 0, false));
  await waitGame(1);
  await ev(() => window.__game.bot(0, 0, false));
  const b = await ev(() => window.__game.state());
  // Speed per game second: the wait can overshoot 1 s of game time by a frame or more, so the
  // distance alone compared walks of different lengths (4g.1: a 0.811 wade ratio).
  return Math.hypot(b.x - a.x, b.z - a.z) / (b.t - a.t);
}

async function testMud() {
  const pools = await ev(() => window.__game.mudPools());
  const postsXZ = [[0, -100], [210, 60], [-170, -180]];
  const inBog = pools.every((p) => Math.hypot(p.x, p.z) - p.r >= 160 && Math.hypot(p.x, p.z) + p.r <= 320);
  const clear = pools.every((p) => postsXZ.every(([x, z]) => Math.hypot(p.x - x, p.z - z) > p.r + 5));
  check('10 toffee pools, all inside Syrup Bog and clear of the posts', pools.length === 10 && inBog && clear);
  const dry = await walkSecond(0, 175);
  const mud = await walkSecond(-4, 200);
  const wade = await walkSecond(-4, 200, { shop: { waders: 1 } });
  check('toffee mud slows walking to a crawl (about a quarter)', mud / dry > 0.2 && mud / dry < 0.3, (mud / dry).toFixed(3));
  check('with waders it is a wade (about three quarters)', wade / dry > 0.7 && wade / dry < 0.8, (wade / dry).toFixed(3));
}

async function testSave() {
  await startAt(0, 20, { ranch: { pens: 5, res: [1, 2, 3], spent: [20, 12, 8] }, shop: { waders: 1, belt: 2 }, harv: { rider: { color: 2, big: false }, queue: [{ color: 6, big: true }] } });
  const s = await shop();
  const h = await harv();
  const r = await ranch();
  check('version 7 save restores waders, belt, pens, ledger, rider and waiting unicorn', s.waders === 1 && s.belt === 2 && r.pens === 5 && s.spent.join() === '20,12,8' && h.color === 2 && h.queued === 1 && h.queue[0] === 6, JSON.stringify({ s, queued: h.queued }));
  await startAt(0, 20, { ranch: { pens: 4, res: [1, 2, 3] }, feed: { carry: 1 } }, 6);
  const s6 = await shop();
  check('version 6 save migrates: no waders, belt 1, nothing spent', s6.waders === 0 && s6.belt === 1 && s6.spent.join() === '0,0,0' && (await ranch()).res.join() === '1,2,3');
  await ev(() => window.__game.newRun());
  await waitGame(0.1);
  const sn = await shop();
  check('new run: no waders, belt 1, nothing spent', sn.waders === 0 && sn.belt === 1 && sn.spent.join() === '0,0,0' && (await ranch()).pens === 4);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testPanel, testWaders, testPens, testShort, testBelt, testMud, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT shop ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
