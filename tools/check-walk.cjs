// Walk and marks check (W1, W2): a walking unicorn and the rancher show steps 1 to 4 and stand on 0;
// never more than 12 steps a second; each unicorn's card carries exactly its traits; the pen panel
// and the trait book show the trait icons; no page errors (a sprite missing from the sheets throws).
// Usage: node tools/check-walk.cjs dist/index.html
// Expected values come from the design (GDD 14 items 353 and 354): four steps, 12 a second, seven traits.
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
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
const go = (x, z, extra) => ev(([x, z, v, extra]) => {
  localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra)));
  window.__game.continueRun();
  window.__game.skipGuide();
}, [x, z, SAVE_V, extra || {}]);

// Watches for secs of play, a reading each 1/60 s of it; the steps seen and how often they changed.
const watch = (secs) => ev((secs) => new Promise((done) => {
  const seen = { player: [], cards: {} };
  const t0 = window.__game.state().t;
  let was = -1;
  let turns = 0;
  const look = () => {
    const s = window.__game.playerStep();
    if (s !== was) { turns++; was = s; seen.player.push(s); }
    for (const c of window.__game.cards()) (seen.cards[c.i] = seen.cards[c.i] || new Set()).add(c.step);
    const t = window.__game.state().t - t0;
    if (t < secs) { requestAnimationFrame(look); return; }
    done({ player: seen.player, rate: turns / t, cards: Object.values(seen.cards).map((x) => [...x].sort().join('')) });
  };
  look();
}), secs);

async function testWalk() {
  await go(60, -60);
  await page.waitForTimeout(500);
  check('the rancher stands', (await ev(() => window.__game.playerStep())) === 0);
  await ev(() => window.__game.bot(0, -1, true, 0, 0));
  await page.waitForTimeout(300);
  const p = watch(2);
  if (page.fastUntil) await page.waitForTimeout(3000);
  const w = await p;
  check('running shows the four steps in turn', [1, 2, 3, 4].every((k) => w.player.includes(k)) && w.player.every((s, i) => i === 0 || s === (w.player[i - 1] % 4) + 1), w.player.slice(0, 10).join(''));
  check('at most 12 steps a second', w.rate > 6 && w.rate <= 12.6, w.rate.toFixed(1));
  await ev(() => window.__game.bot(0, 0, false, 0, 0));
  await page.waitForTimeout(900);
  check('and stands again', (await ev(() => window.__game.playerStep())) === 0);
}

async function testUnicorns() {
  await go(60, -60);
  await ev(() => { for (let k = 0; k < 7; k++) window.__game.spawnAt(60 - 9 + k * 3, -72, k, k === 3, 0, 1 << k, 0); window.__game.spawnAt(60, -75, 8, 0, 0, 0b1010010, 0); });
  const p = watch(9);
  if (page.fastUntil) await page.waitForTimeout(10000);
  const w = await p;
  check('wandering unicorns walk and stand', w.cards.length === 8 && w.cards.some((c) => c === '01234'), w.cards.join(' '));
  const cards = await ev(() => window.__game.cards());
  check('each card carries its traits', cards.length === 8 && cards.every((c) => c.marks === (c.gene & 127)) && cards.some((c) => c.marks === 0b1010010), cards.map((c) => c.marks).join(' '));
}

async function testIcons() {
  await go(60, -60);
  const pics = await ev(() => Array.from({ length: 7 }, (_, k) => getComputedStyle(document.documentElement).getPropertyValue('--i-trait' + k).slice(0, 14)));
  check('seven trait icons', pics.every((s) => s.includes('url(')), pics.join(' '));
  check('the trait book shows them', (await ev(() => document.querySelectorAll('#bookMarks .trait').length)) === 7);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 640, height: 480 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  await testWalk();
  await testUnicorns();
  await testIcons();
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT walk ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
