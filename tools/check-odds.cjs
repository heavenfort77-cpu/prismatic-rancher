// What racing pays (a report, not a gate; owner 2026-12-11, "balance the number for all that have odds and earnings").
// Bets: each runner's share of wins and what 1 staked pays back. Rides: the places each aptitude of player comes in, on a
// plain racer and on one with Heat.
// Usage: node -r ./tools/fast.cjs tools/check-odds.cjs dist/index.html [bets=10000] [rides=12] [speeds=1.02,..] [odds=2,..] [rival=.95,..]
const fs = require('fs');
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const file = path.resolve(process.argv[2] || 'dist/index.html');
const BETS = +(process.argv[3] || 10000);
const RIDES = +(process.argv[4] || 12);
const RIDER = { novice: [3, 0.95, 0, false], poor: [0, 1, 0.2, false], average: [0, 1, 0.5, true], good: [0, 1, 0.9, true], expert: [-3, 1, 0.9, true] };
(async () => {
  let html = fs.readFileSync(file, 'utf8');
  for (const [i, key] of [[5, "speeds"], [6, "odds"], [7, "rivalSpeed"]]) {
    if (!process.argv[i] || process.argv[i] === '-') continue;
    const re = new RegExp(key + ':Object.freeze\\(\\[[^\\]]*\\]\\)');
    if (!re.test(html)) throw new Error('no ' + key);
    html = html.replace(re, `${key}:Object.freeze([${process.argv[i]}])`);
  }
  const trial = path.join('out', 'tune', 'race-trial.html');
  fs.mkdirSync(path.dirname(trial), { recursive: true });
  fs.writeFileSync(trial, html);
  const odds = html.match(/odds:Object.freeze\(\[([^\]]*)\]\)/)[1].split(',').map(Number);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  const ev = (f, a) => p.evaluate(f, a);
  await p.goto('file://' + path.resolve(trial) + '?test&tier=low&nounicorns');
  for (let k = 0; k < 400 && !(await ev(() => !!window.__game && window.__game.scene() === 'title')); k++) await p.waitForTimeout(100);
  if (BETS) {
    await ev((v) => { localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v, x: 0, z: -30, shop: { waders: 1, course: 1 } })); window.__game.continueRun(); }, SAVE_V);
    const r = await ev((n) => window.__game.simBets(n), BETS);
    console.log('BETS win ' + r.wins.map((w) => (w / BETS).toFixed(3)).join(' ') + '  pays back ' + r.wins.map((w, k) => ((w / BETS) * odds[k]).toFixed(3)).join(' ') + '  race ' + r.secs.toFixed(1) + ' s');
  }
  for (const gene of RIDES ? (process.argv[8] ? [0] : [0, 2]) : []) {
    for (const [who, a] of Object.entries(RIDER)) {
      const places = [];
      const gaps = [];
      for (let k = 0; k < RIDES; k++) {
        await ev(([v, gene]) => {
          window.__game.autoBot('off');
          localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v, x: -40, z: 42, shop: { waders: 1, course: 1 }, ranch: { slots: [3, 3], genes: [gene, gene], pens: 4, res: [9, 9, 9] }, guide: { on: 0, step: 8, rode: 1, missed: 1, emptied: 3, tips: 268435455 } }));
          window.__game.continueRun();
          window.__game.setMeet(4, 1e6);
        }, [SAVE_V, gene]);
        await p.waitForTimeout(400);
        for (const d of ['Digit1', 'Digit2']) { await p.keyboard.press(d); await p.waitForTimeout(400); }
        await ev((a) => window.__game.autoBot('race', ...a), a);
        let r = null;
await ev(() => window.__game.fast(8));
        await p.fastUntil(() => window.__game.race().phase === 3, null, 120000);
        r = await ev(() => window.__game.race());
        await ev(() => window.__game.fast(1));
        places.push(r.place);
        gaps.push(r.racers.map((q) => Math.round(q.run - r.racers[0].run)).slice(1).join("/") + "@" + r.clock.toFixed(0));
      }
      if (process.argv[9]) console.log("   metres ahead of the player, at the end: " + gaps.slice(0, 6).join("  "));
      console.log(`RIDE ${gene ? 'Heat ' : 'plain'} ${who}: places ${places.join(' ')}  mean ${(places.reduce((x, y) => x + y, 0) / places.length).toFixed(2)}`);
    }
  }
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(2); });
