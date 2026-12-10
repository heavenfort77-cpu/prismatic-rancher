// Music check (M1): nothing plays before a tap; the track each scene wants (GDD 14 item 355); a track
// goes round at its end; pause plays it quieter; Music off is silent and saved; a file that will
// not load is tried twice, then silent, and the game goes on. Real speed (real audio players).
// Usage: node tools/check-music.cjs dist/index.html
// Expected values come from the design: ten files; a chase within 18 m; pause at 0.35.
const fs = require('fs');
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
const GEAR = { waders: 1, earmuffs: 1, suit: 1, harness: 1, course: 1 };
const RANCH = { slots: [0, 2, 4, 6, 8, 11], pens: 3 };
const ALL = ['meadow', 'bog', 'caverns', 'volcano', 'ranch', 'chase', 'harvester', 'raceday', 'race', 'elder'];
const plays = (track, capMs) => until((t) => { const m = window.__game.music(); return m.track === t && m.moving && m.time > 0.2; }, track, capMs || 12000);

async function testScenes() {
  const list = [['Frosting Meadows', 'meadow', 60, -60], ['Syrup Bog', 'bog', 0, 250], ['Rock-Candy Caverns', 'caverns', 0, 400], ['Cake Volcano', 'volcano', 580, 0], ['the ranch', 'ranch', 13, 9]];
  for (const [name, track, x, z] of list) {
    await go(x, z, { shop: GEAR, ranch: RANCH });
    check(name + ' plays ' + track, await plays(track));
  }
  await ev(() => window.__game.send(1));
  check('a harvest plays harvester', await plays('harvester'));
  await go(580, 0, { shop: GEAR });
  await page.waitForTimeout(600);
  await ev(() => window.__game.placeElder(590, 2));
  check('a wild Elder near plays elder', await plays('elder'));
  await go(-40, 42, { shop: GEAR, ranch: RANCH });
  await ev(() => window.__game.setMeet(2, 60));
  check('betting at the gate plays raceday', await plays('raceday'));
  await ev(() => window.__game.setMeet(4, 1e6));
  await page.waitForTimeout(400);
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(400);
  await page.keyboard.press('Digit2');
  check('a ride plays race', await plays('race'));
  await go(60, -60);
  await ev(() => window.__game.spawnAt(60, -66, 0, 0, 0, 0, 0));
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  check('a fleeing unicorn near plays chase', await plays('chase'));
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
}

async function testEndPauseOff() {
  await go(60, -60);
  await plays('meadow', 20000);
  await page.waitForTimeout(2500);
  await ev(() => window.__game.seekMusic(2));
  check('at its end the track goes round', await until(() => { const m = window.__game.music(); return m.loops === 1 && m.track === 'meadow' && m.moving && m.time > 0.2 && m.time < 10; }, null, 9000));
  await page.waitForTimeout(2500);
  await page.keyboard.press('Escape');
  check('pause plays at 0.35', await until(() => { const g = window.__game.music().gain; return Math.abs(Math.max(g[0], g[1]) - 0.35) < 0.01 && Math.min(g[0], g[1]) === 0; }, null, 5000));
  await page.click('#btnMusPause');
  check('Music off is silent', await until(() => { const m = window.__game.music(); return m.playing === -1 && m.gain[0] + m.gain[1] === 0; }, null, 5000));
  check('the setting is saved', (await ev(() => Object.keys(localStorage).some((k) => /settings/i.test(k) && JSON.parse(localStorage.getItem(k)).music === false))) === true);
  await page.click('#btnMusPause');
  check('Music on plays again', await plays('meadow'));
}

async function testMissing(browser) {
  const p = await browser.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route(/\.mp3$/, (r) => r.abort());
  await p.goto('file://' + file + '?test&tier=medium&nounicorns');
  page = p;
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  await p.mouse.click(3, 3);
  await go(60, -60);
  check('with no music files: two tries, then silence, the game runs', (await until(() => { const m = window.__game.music(); return m.fails >= 2 && m.playing === -1; }, null, 12000)) && (await until(() => window.__game.state().t > 1, null, 8000)) && errors.length === 0, errors[0]);
  await p.close();
}

(async () => {
  for (const n of ALL) check('file ' + n + '.mp3', fs.existsSync(path.join(path.dirname(file), 'music', n + '.mp3')));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const first = await browser.newPage({ viewport: { width: 640, height: 480 } });
  page = first;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=low&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  await page.waitForTimeout(800);
  check('nothing plays before a tap', await ev(() => !window.__game.music().unlocked && window.__game.music().playing === -1));
  await page.mouse.click(3, 3);
  check('the title plays after a tap', await plays('ranch'), JSON.stringify(await ev(() => window.__game.music())));
  await testScenes();
  await testEndPauseOff();
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await testMissing(browser);
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT music ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
