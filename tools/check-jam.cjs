// Playthrough bots (owner 2026-12-10, "bots of various aptitude of different genre to playthrough on
// where get jam"): eight kinds of player (tools/jam-brain.js) at three aptitudes play from a new game
// through the game's own controls, at high speed and undrawn (tools/fast.cjs). Prints when each gets
// to each milestone, where its time goes, where it gets stuck, and the stuck spots over all of them.
// A report, not a gate: it is not in tools/ci-parts.txt.
// Usage: node -r ./tools/fast.cjs tools/check-jam.cjs dist/index.html [genre:aptitude,...|all] [minutes=180] [out.json]
const path = require('path');
const fs = require('fs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { buildSync } = require(path.join(process.cwd(), 'node_modules', 'esbuild'));
const file = path.resolve(process.argv[2] || 'dist/index.html');
const minutes = +process.argv[4] || 180;
const out = process.argv[5];
const built = { exports: {} };
new Function('module', 'exports', buildSync({ entryPoints: ['src/config.js'], bundle: true, format: 'cjs', write: false }).outputFiles[0].text)(built, built.exports);
const C = built.exports.CONFIG;

// Aptitude. react: seconds before it answers; aim: radians it wanders off; mash: taps a second; tap:
// share of timed taps that hit; dodge: share of tells it answers; buck: bucks it counters; trip and
// chase: seconds before it gives up; plan: saves up for what it wants next; sneak, cork, feeds,
// bounty, reads: whether it knows to.
const APT = {
  novice: { react: 0.6, aim: 0.22, mash: 4.5, tap: 0.2, dodge: 0.15, buck: 0.35, fireFrom: 12, trip: 420, chase: 12, plan: false, sneak: false, cork: false, feeds: false, bounty: false, reads: false, run: true, lost: true, lane: 3, push: 0.95, counter: 0, boost: false },
  average: { react: 0.35, aim: 0.1, mash: 6, tap: 0.5, dodge: 0.5, buck: 0.7, fireFrom: 9, trip: 300, chase: 20, plan: true, sneak: true, cork: true, feeds: true, bounty: true, reads: true, run: true, lane: 0, push: 1, counter: 0.5, boost: true },
  expert: { react: 0.2, aim: 0.04, mash: 8.5, tap: 0.9, dodge: 0.9, buck: 0.95, fireFrom: 8, trip: 300, chase: 30, plan: true, sneak: true, cork: true, feeds: true, bounty: true, reads: true, run: true, helps: true, lane: 0, push: 1, counter: 0.9, boost: true },
};
// Genre. buy: its shopping list, first wish first; deep: hunts the farthest ring it has gear for;
// home: stays in the meadow; keep: pens it keeps to breed, tap and trim.
const GENRE = {
  story: { buy: ['gear', 'belt', 'course'], tryRace: true },
  shooter: { buy: ['gear', 'belt'], deep: true },
  tycoon: { buy: ['gear', 'belt', 'goblin', 'pen', 'pump', 'troll', 'orc', 'course', 'plot'], keep: 3, farm: true, hire: 4, tryRace: true },
  cozy: { buy: ['plot', 'goblin', 'belt', 'pen', 'gear'], home: true, keep: 3, farm: true, hire: 2, noElder: true },
  collector: { buy: ['gear', 'pen', 'belt', 'plot'], keep: 2, farm: true, rare: true },
  explorer: { buy: ['gear', 'belt'], deep: true, explore: true },
  racer: { buy: ['gear', 'course', 'belt', 'pen'], race: true, bet: true, tryRace: true },
  // Buys every tier of every helper (tuning, 2026-12-11).
  keeper: { buy: ['gear', 'goblin', 'pump', 'troll', 'belt', 'orc', 'pen', 'plot'], keep: 3, farm: true, hire: 4, tiers: true },
  // The same, with no helpers; and one that only hunts and harvests (what the helpers are worth).
  handkeeper: { buy: ['gear', 'belt', 'pen', 'plot'], keep: 3, farm: true, noElder: true },
  hunter: { buy: ['gear', 'belt'], noElder: true },
  staffed: { buy: ['gear', 'goblin', 'pump', 'troll', 'belt', 'orc', 'pen', 'plot'], keep: 3, farm: true, hire: 4, tiers: true, noElder: true },
  idler: { buy: ['gear', 'belt', 'goblin'], afk: true },
};
const K = {
  // As the build being played has them (its test hook), filled in below.
  tiers: null,
  aptitude: APT, genre: GENRE, see: 45, pens: C.pens, barn: C.barn, harv: C.harvester, shop: { x: C.shop.x, z: 6.9 }, worker: C.worker, machine: C.machine, troll: C.troll, orc: C.orc,
  // Read from the build being played, so a trial with other prices is played at those prices.
  gear: ['waders', 'earmuffs', 'suit', 'harness'].map((n) => +(fs.readFileSync(file, 'utf8').match(new RegExp(n + 'Price:([0-9]+)')) || [0, C.shop[n + 'Price']])[1]), goblin: C.worker.prices, penZ: C.pens.z + C.pens.depth / 2 + C.pens.gateOut,
};
const all = Object.keys(GENRE).flatMap((g) => Object.keys(APT).map((a) => g + ':' + a));
const list = !process.argv[3] || process.argv[3] === 'all' ? all : process.argv[3].split(',');
const brain = fs.readFileSync(path.join(__dirname, 'jam-brain.js'), 'utf8');
const mmss = (s) => (s === undefined ? '-' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);

async function one(browser, name) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=low');
  await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 30000 });
  const [genre, apt] = name.split(':');
  await page.evaluate(({ src, who, K }) => {
    (0, eval)(src);
    K.tiers = JSON.parse(JSON.stringify(window.__game.tiers()));
    K.goblin = K.tiers.worker.prices;
    K.penX = (p) => K.pens.firstX + p * K.pens.spacing;
    localStorage.clear();
    window.__game.newRun();
    window.__game.fast(4);
    window.__log = window.__jamBrain(who, K);
    return 0;
  }, { src: brain, who: { genre, apt }, K });
  let log = null;
  const t0 = Date.now();
  for (;;) {
    await page.waitForTimeout(60000);
    log = await page.evaluate(() => JSON.parse(JSON.stringify(window.__log)));
    if (log.t >= minutes * 60 || Date.now() - t0 > 400000) break;
  }
  const v = await page.evaluate(() => window.__game.violations());
  await page.close();
  log.violations = v.slice(0, 5);
  log.pageErrors = errors.slice(0, 3);
  log.real = Math.round((Date.now() - t0) / 1000);
  return log;
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const logs = [];
  for (const name of list) {
    const l = await one(browser, name);
    logs.push(l);
    console.log(`BOT ${name}: ${Math.round(l.t / 60)} min played in ${l.real} s; ${Object.entries(l.marks).map(([k, s]) => k + ' ' + mmss(s)).join(', ')}`);
    console.log(`    end ${JSON.stringify(l.state)}`);
    console.log(`    time ${JSON.stringify(Object.fromEntries(Object.entries(l.time).map(([k, s]) => [k, Math.round((s / l.t) * 100) + '%'])))} counts ${JSON.stringify(l.counts)}`);
    if (l.earn) console.log(`    MONEY earned ${l.earn.join('/')} spent ${l.spend.join('/')} in ${Math.round(l.t / 60)} min, ${l.state.harvests} harvests; every 10 min ${l.hist.map((h) => h[0].join('/')).join(' ')}`);
    for (const j of l.jams) console.log(`    JAM ${j.kind} x${j.n} at ${mmss(j.t)} (${j.x}, ${j.z}) while: ${j.goal} ${j.detail}`);
    if (l.stalls.length) console.log(`    STALLS ${l.stalls.slice(0, 8).map((s) => `${Math.round(s.secs / 60)} min from ${mmss(s.from)} (${s.goal})`).join('; ')}`);
    if (l.error || l.violations.length || l.pageErrors.length) console.log(`    ERRORS ${l.errors || 0} ${l.error || ''} ${l.violations.join(' | ')} ${l.pageErrors.join(' | ')}`);
    if (out) fs.writeFileSync(out, JSON.stringify(logs));
  }
  await browser.close();
  console.log(`RESULT jam DONE  ${logs.length} of ${list.length} playthroughs`);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
