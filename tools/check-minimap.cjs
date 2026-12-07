// Minimap check (owner request 2026-12-07): ranch, player, clamps, landed nets and
// tangled unicorns appear where they are, out-of-range things sit on the rim in the
// right direction, and the map redraws only on change, at most every 0.1 s.
// Usage: node tools/check-minimap.cjs dist/index.html [phone]
// Expected values come from the stated design (range 60, 120 / 160 px), not from CONFIG.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const phone = process.argv[3] === 'phone';
const results = [];
let page = null;
const RANGE = 60;
const MK = { player: 1, ranch: 2, clamp: 3, hold: 4, net: 5, tangled: 6 };
const NET_RANGE = 14;

const ev = (fn, arg) => page.evaluate(fn, arg);
async function until(cond, arg, capMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < (capMs || 10000)) {
    if (await page.evaluate(cond, arg)) return true;
    await page.waitForTimeout(30);
  }
  return false;
}
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);
}
async function startAt(x, z) {
  await ev(([x, z]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: 4, x, z }));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [x, z]);
  await page.waitForTimeout(300);
}
const map = () => ev(() => window.__game.minimap());
const marks = async (kind) => (await map()).marks.filter((m) => m.kind === kind);
// Where world x,z should be on the map, for a player at px,pz (in range).
function expect(m, px, pz, x, z) {
  return { x: m.size / 2 + (x - px) * m.k, y: m.size / 2 + (z - pz) * m.k };
}
const near = (a, b, tol) => a && Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol;

async function testRanchAndPlayer() {
  await startAt(0, 9);
  const m = await map();
  const want = phone ? 120 : 160;
  check('map shows at ' + want + ' px with a ' + RANGE + ' m radius', m.size === want && m.range === RANGE && !(await ev(() => document.getElementById('minimap').classList.contains('is-hidden'))), JSON.stringify({ size: m.size, range: m.range }));
  const p = m.marks.find((q) => q.kind === MK.player);
  const r = m.marks.find((q) => q.kind === MK.ranch);
  check('player arrow at the centre', near(p, { x: m.size / 2, y: m.size / 2 }, 0.5));
  check('ranch drawn to scale north of a player south of the barn', r && !r.edge && near(r, expect(m, 0, 9, 0, 0), 0.5), JSON.stringify(r));
  await startAt(100, 0);
  const far = (await marks(MK.ranch))[0];
  const m2 = await map();
  check('far away, the ranch marker sits on the rim, pointing west to the barn', far && far.edge && far.x < m2.size / 2 - m2.size * 0.35 && Math.abs(far.y - m2.size / 2) < 1, JSON.stringify(far));
  await startAt(-70, -70);
  const ne = (await marks(MK.ranch))[0];
  check('from the north-west, the ranch marker sits on the south-east rim', ne && ne.edge && ne.x > m2.size / 2 && ne.y > m2.size / 2 && Math.abs((ne.x - m2.size / 2) - (ne.y - m2.size / 2)) < 1, JSON.stringify(ne));
}

async function testClampsAndTangled() {
  await startAt(60, 40);
  await ev(() => window.__game.placeClampAt(70, 40));
  await ev(() => window.__game.placeClampAt(60, 120));
  await until(() => window.__game.minimap().marks.filter((q) => q.kind === 3).length === 2, null, 3000);
  const m = await map();
  const cs = m.marks.filter((q) => q.kind === MK.clamp);
  const inRange = cs.find((q) => !q.edge);
  const onRim = cs.find((q) => q.edge);
  check('a set clamp shows where it lies', near(inRange, expect(m, 60, 40, 70, 40), 0.5), JSON.stringify(inRange));
  check('a clamp out of range sits on the rim in its direction (south)', onRim && Math.abs(onRim.x - m.size / 2) < 1 && onRim.y > m.size * 0.85, JSON.stringify(onRim));
  await ev(() => window.__game.spawnAt(70, 40 - 0.9, 0, false));
  const held = await until(() => window.__game.minimap().marks.some((q) => q.kind === 4), null, 4000);
  const m2 = await map();
  const h = m2.marks.find((q) => q.kind === MK.hold);
  const t = m2.marks.find((q) => q.kind === MK.tangled);
  check('a clamp holding a unicorn shows as held, with the tangled unicorn on it', held && near(h, expect(m2, 60, 40, 70, 40), 0.5) && t && Math.hypot(t.x - h.x, t.y - h.y) < 2 * m2.k, JSON.stringify({ h, t }));
}

async function testLooseNet() {
  await startAt(40, -40);
  await ev(() => window.__game.bot(0, 0, false, 1, 0));
  await page.waitForTimeout(150);
  await ev(() => window.__game.action(1));
  const landed = await until(() => window.__game.minimap().marks.some((q) => q.kind === 5), null, 4000);
  await ev(() => window.__game.botOff());
  const m = await map();
  const n = m.marks.find((q) => q.kind === MK.net);
  const s = await ev(() => window.__game.state());
  const d = n ? Math.hypot(n.x - m.size / 2, n.y - m.size / 2) / m.k : -1;
  check('a missed net shows where it landed (east, about ' + NET_RANGE + ' m)', landed && n.x > m.size / 2 && Math.abs(d - NET_RANGE) < 1.5, JSON.stringify({ n, d: d.toFixed(2), player: [s.x.toFixed(1), s.z.toFixed(1)] }));
  await ev(() => window.__game.bot(1, 0, false));
  const gone = await until(() => !window.__game.minimap().marks.some((q) => q.kind === 5), null, 6000);
  await ev(() => window.__game.botOff());
  check('picking the net up removes its marker', gone);
}

async function testRedrawRate() {
  await startAt(30, 30);
  await page.waitForTimeout(400);
  const a = (await map()).draws;
  await page.waitForTimeout(1500);
  const b = (await map()).draws;
  check('standing still with nothing changing: no redraws', b === a, `${a} -> ${b}`);
  await ev(() => window.__game.bot(1, 0, true));
  await page.waitForTimeout(300);
  const c = (await map()).draws;
  const t0 = Date.now();
  await page.waitForTimeout(2000);
  const d = (await map()).draws;
  await ev(() => window.__game.botOff());
  const rate = (d - c) / ((Date.now() - t0) / 1000);
  check('running: the map follows at no more than 10 redraws a second', d > c && rate <= 10.5, rate.toFixed(1) + ' per s');
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const opts = phone ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1366, height: 768 } };
  const ctx = await browser.newContext(opts);
  page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  for (const t of [testRanchAndPlayer, testClampsAndTangled, testLooseNet, testRedrawRate]) await t();
  const v = await ev(() => window.__game.violations());
  check('invariants held', v.length === 0, v.slice(0, 3).join(' | '));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT minimap${phone ? ' phone' : ''} ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
