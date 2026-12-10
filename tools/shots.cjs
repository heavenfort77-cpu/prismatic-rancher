// Screenshots of the art in the game, for a look (not a gate): the yard, the meadow, a race, the Elder.
// Usage: node tools/shots.cjs dist/index.html out/shots [width height dpr]
const path = require('path');
const fs = require('fs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');
const [file, dir, w, h, dpr] = [path.resolve(process.argv[2]), process.argv[3], +process.argv[4] || 1280, +process.argv[5] || 720, +process.argv[6] || 1];
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  page.on('pageerror', (e) => console.log('ERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type() + ' ' + m.text().slice(0, 400)); });
  await page.goto('file://' + file + '?test=1&tier=medium');
  await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 60000 });
  const start = async (at, extra, secs) => {
    await page.evaluate(([x, z, extra, v]) => {
      localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra)));
      window.__game.continueRun();
      window.__game.skipGuide();
    }, [at[0], at[1], extra, SAVE_V]);
    await page.waitForTimeout(secs * 1000);
  };
  const shot = async (n) => { await page.screenshot({ path: path.join(dir, n + '.png') }); console.log('shot ' + n); };
  const gear = { waders: 1, earmuffs: 1, suit: 1, harness: 1, course: 1 };
  const full = { shop: gear, ranch: { slots: [0, 2, 4, 6, 8, 11], big: [0, 1, 0, 0, 0, 0], pens: 3, res: [99, 99, 99] }, worker: { tier: 2 }, troll: { hired: 1 }, orc: { hired: 1 } };
  await start([13, 9], full, 1);
  await shot('yard');
  await start([60, -60], full, 0.5);
  await page.evaluate(() => { for (let k = 0; k < 6; k++) window.__game.spawnAt(60 - 7 + (k % 3) * 6, -64 + (k > 2 ? 6 : 0), k * 2, k === 4, 0, 0, 0); });
  await page.waitForTimeout(400);
  await shot('meadow');
  await start([-40, 42], full, 0.5);
  await page.evaluate(() => window.__game.setMeet(4, 1e6));
  await page.waitForTimeout(400);
  await page.keyboard.press('Digit2');
  await page.waitForTimeout(6500);
  await shot('race');
  await start([580, 0], full, 0.5);
  await page.evaluate(() => window.__game.placeElder(588, 2));
  await page.waitForTimeout(700);
  await shot('elder');
  await browser.close();
})();
