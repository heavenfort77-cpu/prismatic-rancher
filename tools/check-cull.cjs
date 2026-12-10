// Culling check (2026-12-10: the pen fences vanished whenever the barn was off the screen): in every
// place, nothing drawn in numbers lies outside the sphere the camera tests it by. Then the picture:
// on an upright phone at the last pen the fence's candy red is on the screen.
// Usage: node tools/check-cull.cjs dist/index.html
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const file = path.resolve(process.argv[2] || 'dist/index.html');
const GEAR = { waders: 1, earmuffs: 1, suit: 1, harness: 1, course: 1 };
const RANCH = { slots: [0, 2, 4, 6, 8, 11], pens: 3, res: [99, 99, 99] };
const results = [];
function check(name, ok, detail) {
  results.push(!!ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);
}
async function main() {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.goto('file://' + file + '?test&tier=medium');
  await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 60000 });
  const go = async (x, z) => {
    await page.evaluate(([x, z, v, shop, ranch]) => {
      localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v, x, z, shop, ranch, worker: { tier: 4 }, troll: { hired: 1 }, orc: { hired: 1 } }));
      window.__game.continueRun();
      window.__game.skipGuide();
    }, [x, z, SAVE_V, GEAR, RANCH]);
    await page.waitForTimeout(700);
  };
  const places = [['the yard', 0, 8], ['the first pen', 10, 2], ['the last pen', 27, 2], ['the crops', -20, 4], ['the harvester', 16, 16], ['the meadow', 60, -60], ['the bog', 0, 250], ['the caverns', 0, 400], ['the volcano', 580, 0], ['the far volcano', -400, 420], ['the race office', -38, 43.5]];
  for (const [name, x, z] of places) {
    await go(x, z);
    await page.evaluate(([x, z]) => { for (let k = 0; k < 4; k++) window.__game.spawnAt(x + 2 - k, z - 3, k, k === 1, 0, 0, 0); }, [x, z]);
    await page.waitForTimeout(300);
    const bad = await page.evaluate(() => window.__game.badCulling());
    check(name + ': nothing the camera would wrongly skip', bad.length === 0, bad.map((b) => JSON.stringify(b)).join(' '));
  }
  await go(580, 0);
  await page.evaluate(() => window.__game.placeElder(586, -2));
  await page.waitForTimeout(500);
  const eld = await page.evaluate(() => window.__game.badCulling());
  check('the Elder: nothing the camera would wrongly skip', eld.length === 0, JSON.stringify(eld));
  await go(22, 2);
  await page.waitForTimeout(500);
  const shot = (await page.screenshot({ clip: { x: 40, y: 200, width: 300, height: 180 } })).toString('base64');
  const red = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 232) < 14 && Math.abs(d[i + 1] - 57) < 14 && Math.abs(d[i + 2] - 79) < 14) n++;
    return n;
  }, shot);
  check('upright phone at the third pen: its fence is drawn', red > 60, red + ' red pixels');
  await browser.close();
  const badN = results.filter((r) => !r).length;
  console.log(`RESULT cull ${badN ? 'FAIL' : 'PASS'}  ${results.length - badN} of ${results.length}`);
  process.exit(badN ? 1 : 0);
}
main().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
