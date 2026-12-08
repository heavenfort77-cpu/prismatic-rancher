// Economy run (3b.3 tuning): the in-page econ bot plays from a new run (hunt, haul, bounties,
// harvest, debris, buying) at the fastest game speed on the low tier, until the sixth pen is
// bought or the game-time cap. Prints one line per purchase and per trip, then a RESULT line
// with the tuning targets: first waders after about one bog-edge trip, sixth pen late.
// 4c.3: the bot keeps 3 pens (trim, tap, breed), feeds them grass, tends and buys plots; a keep
// line per run reports escapes, feeds, grass shortfalls, plot harvests and sustain income.
// Usage: node tools/econ-run.cjs dist/index.html [capMinutes=90] [speed=16] [runs=1]
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const capS = (+process.argv[3] || 90) * 60;
const speed = +process.argv[4] || 16;
const runs = +process.argv[5] || 1;
const ITEMS = ['waders', 'pen', 'belt', 'plot'];

async function oneRun(page, n) {
  await page.evaluate((sp) => {
    localStorage.clear();
    window.__game.newRun();
    window.__game.autoBot('econ');
    window.__game.fast(sp);
  }, speed);
  const t0 = Date.now();
  let e = null;
  while (Date.now() - t0 < 40 * 60 * 1000) {
    await page.waitForTimeout(2000);
    e = await page.evaluate(() => window.__game.econ());
    if (e.pens >= 6 || e.t >= capS) break;
  }
  await page.evaluate(() => window.__game.autoBot('off'));
  const v = await page.evaluate(() => window.__game.violations());
  let trips = 0;
  let firstBog = -1;
  let wadersTrip = -1;
  let wadersT = -1;
  let pen6T = -1;
  let pen6Trip = -1;
  let buys = 0;
  let pens = 4;
  const lines = [];
  for (const [t, code, a, b] of e.log) {
    if (code === 1) {
      trips = a;
      if (b % 10 === 1 && firstBog < 0) firstBog = a;
    } else if (code === 2) {
      buys++;
      if (a === 0) { wadersTrip = trips; wadersT = t; }
      if (a === 1) pens++;
      if (a === 1 && pens === 6) { pen6T = t; pen6Trip = trips; }
      lines.push(`  t=${t}s after trip ${trips}: ${ITEMS[a]} (${b})`);
    }
  }
  const bounties = e.log.filter((l) => l[2] !== undefined && l[1] === 3).length;
  console.log(`run ${n}: game ${Math.round(e.t)} s, trips ${e.trip}, catches ${e.catches}, harvests ${e.harvests}, bounties ${bounties}, res ${e.res.join('/')}, spent ${e.spent.join('/')}, pens ${e.pens}, real ${Math.round((Date.now() - t0) / 1000)} s`);
  for (const l of lines) console.log(l);
  // 4c.3: kept pens, grass and plots.
  console.log(`  keep: escapes ${e.escapes}, feeds ${e.feeds}, short of grass ${e.short}x, grass now ${e.grass} (low ${e.grassMin}), plot harvests ${e.reaps}, plots ${e.plots}, tap fuel made ${e.tapMade}, tap+trim banked ${e.sustainBanked}, trims ${e.trims}, births ${e.births}`);
  console.log(`  first bog-edge trip ${firstBog}; waders after trip ${wadersTrip} (t=${wadersT}); 6th pen after trip ${pen6Trip} (t=${pen6T}); violations ${v.length}${v.length ? ': ' + v.slice(0, 2).join(' | ') : ''}`);
  return { firstBog, wadersTrip, wadersT, pen6T, pen6Trip, trips: e.trip, v: v.length };
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=low');
  const t0 = Date.now();
  while (Date.now() - t0 < 30000 && !(await page.evaluate(() => window.__game && window.__game.scene() === 'title'))) await page.waitForTimeout(100);
  const out = [];
  for (let n = 1; n <= runs; n++) out.push(await oneRun(page, n));
  await browser.close();
  const bad = out.reduce((s, r) => s + r.v, 0) + errors.length;
  const unmeasured = out.filter((r) => r.wadersTrip < 0 || r.firstBog < 0).length;
  const w = out.map((r) => r.wadersTrip - r.firstBog).join(',');
  const p6 = out.map((r) => (r.pen6T < 0 ? 'none' : Math.round(r.pen6T / 60) + 'min')).join(',');
  console.log(`RESULT econ ${bad ? 'FAIL' : unmeasured ? 'INCOMPLETE' : 'DONE'}  waders minus first-bog trip: ${w}; 6th pen: ${p6}; violations+errors ${bad}${errors.length ? ' ' + errors[0] : ''}`);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
