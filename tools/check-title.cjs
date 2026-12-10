// Title check (owner 2026-12-10): the V shows once at the start, a tap or a key skips it, and the
// title follows; the doors are shut on the title and part when a game is chosen; the chosen button
// is the wide one, by keys or mouse; with a ranch saved the button says Continue and goes on from
// where the player left, without one it says Play and New game is not offered. Real speed.
// Usage: node tools/check-title.cjs dist/index.html
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const KEY = 'prismatic-rancher.save';
const results = [];
let page = null;
const ev = (fn, arg) => page.evaluate(fn, arg);
async function until(cond, arg, capMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < (capMs || 20000)) {
    if (await page.evaluate(cond, arg)) return true;
    await page.waitForTimeout(30);
  }
  return false;
}
function check(name, ok, detail) {
  results.push(!!ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== undefined ? '  ' + detail : ''}`);
}
const at = (name, ms) => until((n) => window.__game && window.__game.scene() === n, name, ms || 60000);
const seen = (id) => ev((id) => document.getElementById(id).getClientRects().length > 0, id);
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const wide = () => ev(() => [...document.querySelectorAll('#title .menu__button')].filter((b) => b.offsetParent).map((b) => [b.id, Math.round(b.getBoundingClientRect().width), b === document.activeElement]));
// Where the two doors meet or have gone: the left one's right edge and the right one's left edge.
const doors = () => ev(() => { const [l, r] = [...document.querySelectorAll('.doors__leaf')].map((e) => e.getBoundingClientRect()); return { shown: l.width > 0, l: l.right, r: r.left, w: innerWidth }; });
const shut = () => until(() => { const [l, r] = [...document.querySelectorAll('.doors__leaf')].map((e) => e.getBoundingClientRect()); return l.width > 0 && Math.abs(l.right - r.left) < 1; }, null, 8000);
const gone = () => until(() => document.getElementById('doors').getClientRects().length === 0, null, 8000);

async function main() {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const url = (q) => 'file://' + file + '?test&tier=medium' + q;

  await page.goto(url('&splash'));
  check('the V shows first', await at('splash') && await seen('splash') && !(await seen('title')));
  const art = await ev(() => [...document.querySelectorAll('#splash img, #title img, .doors img')].filter((i) => !(i.complete && i.naturalWidth > 0)).length);
  check('every picture loads', art === 0, art);
  const t0 = Date.now();
  check('the title follows by itself', await at('title', 10000) && !(await seen('splash')), ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  for (const [how, act] of [['a tap', () => page.mouse.click(640, 360)], ['a key', () => page.keyboard.press('KeyZ')]]) {
    await page.goto(url('&splash'));
    await at('splash');
    const t = Date.now();
    await act();
    check(how + ' skips the V', await at('title', 1500), Date.now() - t + ' ms');
  }
  await page.mouse.move(5, 5);
  check('a tap on the V chooses nothing', await ev(() => window.__game.scene()) === 'title');

  check('no ranch saved: Play', await text('btnPlay') === 'Play' && !(await seen('btnNew')));
  check('the doors are shut', await shut());
  const w0 = await wide();
  check('Play is chosen and wide', w0[0][0] === 'btnPlay' && w0[0][2], JSON.stringify(w0[0]));
  await page.keyboard.press('ArrowDown');
  // The widening takes drawn frames, which a slow machine spreads out: wait for it, not for the clock.
  let w1 = await wide();
  for (let i = 0; i < 50 && !(w1[1][1] > w1[2][1] + 40 && w1[0][1] < 260); i++) {
    await page.waitForTimeout(100);
    w1 = await wide();
  }
  check('down chooses the next, and it widens', w1[1][2] && w1[1][1] > w1[2][1] + 40 && w1[0][1] < 260, JSON.stringify(w1.slice(0, 3)));
  await page.keyboard.press('ArrowUp');
  const last = w1[w1.length - 1][0];
  await page.hover('#' + last);
  await page.waitForTimeout(400);
  const w2 = await wide();
  check('the mouse chooses too, one at a time', w2.filter((b) => b[1] > 260).map((b) => b[0]).join() === last, JSON.stringify(w2));

  await page.click('#btnPlay');
  check('Play plays', await at('play', 3000));
  const d = await doors();
  check('the doors part', await until(() => { const [l, r] = [...document.querySelectorAll('.doors__leaf')].map((e) => e.getBoundingClientRect()); return l.width === 0 || r.left - l.right > 100; }, null, 4000), JSON.stringify(d));
  check('and are gone', await gone());

  // Out in the meadow, back to the title, and on.
  await ev(([v, key]) => { localStorage.setItem(key, JSON.stringify({ v, x: 0, z: 0, ranch: { res: [7, 8, 9] } })); window.__game.continueRun(); window.__game.skipGuide(); }, [SAVE_V, KEY]);
  await ev(() => window.__game.bot(1, 0, true));
  await until(() => window.__game.state().x > 12, null, 15000);
  await ev(() => window.__game.bot(0, 0, false));
  await page.keyboard.press('Escape');
  await at('pause', 3000);
  const x = await ev(() => window.__game.state().x);
  await page.click('#btnQuit');
  await at('title', 3000);
  check('back at the title the doors shut', await shut());
  check('a ranch saved: Continue and New game', await text('btnPlay') === 'Continue' && await seen('btnNew'), await text('btnPlay'));
  await page.reload();
  await at('title');
  check('still Continue after the page is closed and opened', await text('btnPlay') === 'Continue');
  await page.keyboard.press('Enter');
  check('Enter goes on', await at('play', 3000));
  const s = await ev(() => ({ x: window.__game.state().x, res: window.__game.ranch().res[0] }));
  check('from where the player left, ranch and all', Math.abs(s.x - x) < 1 && s.res === 7, JSON.stringify({ left: x, now: s }));

  await page.goto('file://' + file + '?tier=medium');
  await page.waitForSelector('#title:not(.is-hidden)', { timeout: 60000 });
  check('a player is not offered the speed meter', !(await seen('btnPerf')));
  check('no errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  const bad = results.filter((r) => !r).length;
  console.log(`RESULT title ${bad ? 'FAIL' : 'PASS'}  ${results.length - bad} of ${results.length}`);
  process.exit(bad ? 1 : 0);
}
main().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
