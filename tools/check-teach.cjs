// Teaching check (owner 2026-12-10: the game never tells the player he is a rancher, to pick nets
// back up, or how anything is used). A new player is told who they are; every lesson of tips.js
// comes up where it should, once, for good; missed nets; and How to play, from the title and the
// pause menu: every row with its words, the last one reachable, shut by its button and Escape.
// Usage: node tools/check-teach.cjs dist/index.html
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const file = path.resolve(process.argv[2] || 'dist/index.html');
const COUNT = 28;
const ALL = (1 << COUNT) - 1;
const FIRST = 11;
const INTAKE_AT = { x: 4.6, z: 12 };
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
  results.push(!!ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== undefined ? '  ' + detail : ''}`);
}
const card = () => ev(() => (document.getElementById('guide').classList.contains('is-hidden') ? '' : document.getElementById('guideLine').textContent));
const GEAR = { waders: 1, earmuffs: 1, suit: 1, harness: 1, course: 1 };
async function go(x, z, extra, tips) {
  await ev(([x, z, v, extra, tips]) => {
    window.__game.botOff();
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z, shop: {}, guide: { on: 0, step: 8, rode: 1, missed: 1, emptied: 3, tips } }, extra || {})));
    window.__game.continueRun();
  }, [x, z, SAVE_V, extra, tips]);
}
// Only lesson k is left to teach.
async function lesson(k, name, x, z, extra, stage) {
  await go(x, z, extra, ALL & ~(1 << k));
  if (stage) await stage();
  const said = await until((k) => window.__game.guide().say === k, FIRST + k, 25000);
  const words = await card();
  check(name + ': taught', said && words !== '', words.replace('\n', ' / ') || JSON.stringify(await ev(() => window.__game.guide().say)));
}
async function main() {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 60000);

  await ev(() => window.__game.newRun());
  await until(() => window.__game.state().t > 0.3);
  check('a new player is told they are the rancher, and what for', /rancher/i.test(await card()) && /pens/i.test(await card()), await card());
  const heads = await ev(() => window.__game.guide().step);
  check('on the first step', heads === 0, heads);

  await go(60, -60, {}, ALL);
  await ev(() => { const s = JSON.parse(localStorage.getItem('prismatic-rancher.save')); s.guide.missed = 0; s.guide.emptied = 0; localStorage.setItem('prismatic-rancher.save', JSON.stringify(s)); window.__game.continueRun(); window.__game.action(1); });
  check('a missed net: walk over it', await until(() => window.__game.guide().say === 9, null, 10000) && /pick it back up/.test(await card()), await card());
  for (let i = 0; i < 8; i++) {
    await ev(() => window.__game.action(1));
    await page.waitForTimeout(500);
  }
  check('out of nets: pick them up or go home', await until(() => window.__game.guide().say === 10, null, 15000) && /missed/.test(await card()), await card());

  const pens = { ranch: { slots: [0, 2], pens: 3, res: [9, 9, 9] } };
  const full = { ranch: { slots: Array(12).fill(1), pens: 4, intake: [5, 6] } };
  const spots = await ev(() => ({ post: window.__game.postSpots()[0], mud: window.__game.mudPools()[0], patch: window.__game.crops().patches[0] }));
  const pool = Array.isArray(spots.mud) ? { x: spots.mud[0], z: spots.mud[1] } : spots.mud;
  await lesson(1, 'a first knock', 60, -60, {}, () => ev(() => window.__game.knock()));
  await lesson(2, 'a puffed-up one', 60, -60, {}, () => ev(() => window.__game.spawnAt(66, -60, 2, false, 0, 0, 1)));
  await lesson(3, 'a big one with one net on it', 60, -60, {}, async () => {
    await ev(() => { window.__game.spawnAt(60, -64, 2, true, 0, 0, 0); window.__game.bot(0, -0.01, false, 0, -1); });
    await page.waitForTimeout(200);
    await ev(() => window.__game.action(1));
  });
  await lesson(4, 'a full cart', 60, -60, { cart: [{ color: 1, big: false, gene: 0 }, { color: 2, big: false, gene: 0 }] });
  await lesson(5, 'sore, with a leaf', 60, -60, {}, () => ev(() => { window.__game.setCrop(25, 2); window.__game.setPips(1); }));
  await lesson(6, 'a ripe wild crop', spots.patch.x, spots.patch.z + 0.8, {});
  await lesson(7, 'a post', spots.post.x, spots.post.z + 1, {});
  await lesson(8, 'mud with no waders', pool.x, pool.z, {});
  await lesson(9, 'the caverns with no earmuffs', 0, 400, {});
  await lesson(10, 'the volcano with no suit', 580, 0, {});
  await lesson(11, 'traps', 60, -60, { delivered: [1] });
  await lesson(12, 'bait', 60, -60, { delivered: [2] });
  await lesson(13, 'a hungry pen', 20, 12, pens, () => ev(() => window.__game.setHunger(0, 0, 1)));
  await lesson(14, 'a pen', 9.5, 1.9, pens);
  await lesson(15, 'the intake', INTAKE_AT.x, INTAKE_AT.z + 0.6, full);
  await lesson(16, 'the counter', 3.5, 6.6, {});
  await lesson(17, 'the bounty board', -7.5, 6.6, {});
  await lesson(18, 'the kettle', 7.5, 6.6, {});
  await lesson(19, 'a plot', -9.5, 1.2, {});
  await lesson(20, 'the goblin shed', 12.5, 7.4, {});
  await lesson(21, 'the workshop', 17.5, 7.4, {});
  await lesson(22, 'the den', 22.5, 7.6, {});
  await lesson(23, 'the hut', 27.5, 7.6, {});
  await lesson(24, 'the trait book', -11.5, 7, {});
  await lesson(25, 'the race office', -40, 42, Object.assign({ shop: GEAR }, pens));
  await lesson(26, 'riding in a race', -40, 42, Object.assign({ shop: GEAR }, pens), async () => {
    await ev(() => window.__game.setMeet(4, 1e6));
    await page.waitForTimeout(400);
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(400);
    await page.keyboard.press('Digit2');
  });
  await lesson(0, 'a gas jet while tying', 60, -60, {}, async () => {
    await ev(() => { window.__game.spawnAt(60, -63, 0, false, 0, 0, 0); window.__game.bot(0, -0.01, false, 0, -1); });
    await page.waitForTimeout(200);
    await ev(() => window.__game.action(1));
    await until(() => window.__game.unicorns().some((u) => u.state === 6), null, 4000);
    await ev(() => window.__game.bot(0, -1, false, 0, -1));
    await until(() => window.__game.hunt().tieTarget >= 0, null, 4000);
    await ev(() => { window.__game.bot(0, 0, false, 0, -1); window.__game.forceJet(1); });
  });

  await lesson(27, 'a rare one, and the numbers', 60, -60, {}, () => ev(() => window.__game.spawnAt(66, -60, 5, false, 0, 0, 0)));

  // What to press, by mouse, and how rare she is, over the tying bar (owner 2026-12-10).
  await go(60, -60, {}, ALL);
  await ev(() => { window.__game.spawnAt(60, -63, 4, false, 0, 0, 0); window.__game.bot(0, -0.01, false, 0, -1); });
  await page.waitForTimeout(200);
  await ev(() => window.__game.action(1));
  await until(() => window.__game.unicorns().some((u) => u.state === 6), null, 4000);
  await ev(() => window.__game.bot(0, -1, false, 0, -1));
  const tied = await until(() => window.__game.hunt().tieTarget >= 0 && document.getElementById('tiePip').textContent === '5', null, 4000);
  await ev(() => window.__game.bot(0, 0, false, 0, -1));
  check('tying says what to press, and her rarity', tied && await ev(() => document.getElementById('tieMouse').offsetHeight > 0 && document.getElementById('tieTouch').offsetHeight === 0), await ev(() => document.getElementById('tie').innerText));
  check('each press is one pull, holding none', await (async () => {
    const meter = () => ev(() => window.__game.unicorns().find((u) => u.state === 6).meter);
    await page.keyboard.down('Space');
    await page.waitForTimeout(500);
    const held = await meter();
    await page.keyboard.up('Space');
    for (let i = 0; i < 4; i++) await page.keyboard.press('KeyE');
    await page.waitForTimeout(60);
    return held < 0.12 && await meter() > held + 0.2;
  })());

  // First-time-player test 2026-12-10: netted but out of reach, he walks up; mashing wastes no nets,
  // and the trip's card says how to tie, not that a net has missed.
  await go(60, -60, { guide: { on: 1, step: 1 } }, 0);
  await ev(() => { const s = window.__game.state(); window.__game.spawnAt(s.x, s.z + 9, 0, false, 0, 0, 0); window.__game.bot(0, 0, false, 0, 1); });
  await page.waitForTimeout(100);
  await ev(() => window.__game.action(1));
  await until(() => window.__game.unicorns().some((u) => u.state === 6), null, 4000);
  await page.waitForTimeout(600);
  const had = await ev(() => window.__game.hunt().nets);
  for (let i = 0; i < 4; i++) {
    await ev(() => window.__game.action(1));
    await page.waitForTimeout(500);
  }
  const far = await ev(() => [window.__game.hunt().nets, window.__game.unicorns().some((u) => u.state === 6), document.getElementById('tieFar').offsetHeight > 0, document.getElementById('tieMouse').offsetHeight === 0]);
  check('netted out of reach: told to walk up, and mashing wastes no nets', had === 5 && far[0] === 5 && far[1] && far[2] && far[3], JSON.stringify([had, far]));
  check('and the trip says how to tie', (await ev(() => window.__game.guide().step)) === 2 && /Walk up and tie/.test(await card()), await card());
  const pics = await (async () => {
    await go(3.5, 6.6, {}, ALL);
    await page.waitForTimeout(300);
    return ev(() => [0, 1, 2].map((k) => /url/.test(getComputedStyle(document.getElementById('penSwatch' + k)).backgroundImage)));
  })();
  check('the counter shows what each price is paid in', pics.every(Boolean), JSON.stringify(pics));
  check('a marker at the edge goes behind a panel', await ev(() => !!(document.getElementById('pings').compareDocumentPosition(document.getElementById('penPanel')) & 4)));

  // Aim help: a click 10 degrees wide of her still nets her; one well wide does not.
  for (const [name, deg, want] of [['a little wide', 10, true], ['well wide', 25, false]]) {
    await go(60, -60, {}, ALL);
    await ev(([a]) => { window.__game.spawnAt(60, -68, 0, false, 0, 0, 0); window.__game.bot(0, 0, false, Math.sin(a), -Math.cos(a)); }, [(deg * Math.PI) / 180]);
    await page.waitForTimeout(100);
    await ev(() => window.__game.action(1));
    const hit = await until(() => window.__game.unicorns().some((u) => u.state === 6), null, 1500);
    check('aim help, ' + name + ' at 8 m', hit === want, hit);
  }
  check('a mouse has a crosshair', /url/.test(await ev(() => getComputedStyle(document.getElementById('view')).cursor)));

  // Once, for good.
  await go(3.5, 6.6, {}, ALL & ~(1 << 16));
  await until(() => window.__game.guide().say === 27);
  await ev(() => dispatchEvent(new Event('pagehide')));
  check('a lesson said is saved', await ev((all) => JSON.parse(localStorage.getItem('prismatic-rancher.save')).guide.tips === all, ALL));
  await ev(() => window.__game.continueRun());
  await until(() => window.__game.state().t > 2);
  check('and not said again', await ev(() => window.__game.guide().say) === -1);

  // The words: two lines of 60 at most, as the tone brief asks.
  const long = await ev(() => window.__game.lessons().filter((s) => s.split('\n').length > 2 || s.split('\n').some((l) => l.length > 60)));
  check('every lesson is two short lines', long.length === 0, long.join(' | '));

  for (const [name, w, h] of [['desktop', 1280, 720], ['upright phone', 390, 844], ['sideways phone', 667, 331]]) {
    await page.setViewportSize({ width: w, height: h });
    await ev(() => window.__game.continueRun());
    await ev(() => document.getElementById('btnPause').click());
    await until(() => window.__game.scene() === 'pause');
    await ev(() => document.getElementById('btnHelpPause').click());
    await page.waitForTimeout(300);
    const r = await ev(() => {
      const list = document.getElementById('helpList');
      const rows = [...list.children];
      list.scrollTop = 1e6;
      const last = rows[rows.length - 1].getBoundingClientRect();
      const box = list.getBoundingClientRect();
      const shut = document.getElementById('btnHelpClose').getBoundingClientRect();
      const plain = rows.filter((x) => !x.querySelector('.is-plain') && getComputedStyle(x.querySelector('.help__pic')).backgroundImage === 'none').length;
      return { n: rows.length, words: rows.every((x) => x.querySelector('.help__how').textContent.length > 10), last: last.bottom <= box.bottom + 1, inside: box.right <= innerWidth && shut.bottom <= innerHeight && shut.height >= 44, wide: rows.every((x) => x.scrollWidth <= x.clientWidth + 1), plain };
    });
    check('How to play, ' + name + ': every row, all reachable, its button in view', r.n >= 20 && r.words && r.last && r.inside && r.wide && r.plain === 0, JSON.stringify(r));
    await page.keyboard.press('Escape');
    check('Escape shuts it, still paused', await ev(() => document.getElementById('help').classList.contains('is-hidden') && window.__game.scene() === 'pause'));
  }
  // The old poacher's card and the bars never cover each other.
  for (const [name, w, h] of [['upright phone', 390, 844], ['small upright phone', 360, 640], ['sideways phone', 667, 331], ['long sideways phone', 844, 390]]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const p = await c.newPage();
    await p.goto('file://' + file + '?test&tier=medium&nounicorns');
    for (let i = 0; i < 100 && !(await p.evaluate(() => !!window.__game && window.__game.scene() === 'title')); i++) await p.waitForTimeout(200);
    await p.evaluate(() => window.__game.newRun());
    for (const bar of ['tie', 'pop']) {
      const over = await p.evaluate((bar) => {
        const g = document.getElementById('guide');
        const b = document.getElementById(bar);
        const others = ['act', 'btnAct', 'btnClamp', 'btnSwap', 'btnPause', 'guide'].map((id) => document.getElementById(id)).filter((e) => e && e.getClientRects().length);
        const was = [g.className, b.className];
        g.classList.remove('is-hidden');
        b.classList.remove('is-hidden');
        const q = b.getBoundingClientRect();
        const bad = others.concat([g]).filter((e) => { const r = e.getBoundingClientRect(); return q.left < r.right && r.left < q.right && q.top < r.bottom && r.top < q.bottom; }).map((e) => e.id);
        if (q.left < 0 || q.right > innerWidth || q.bottom > innerHeight || q.top < 0) bad.push('off screen');
        g.className = was[0];
        b.className = was[1];
        return bad;
      }, bar);
      check(`${name}: the ${bar} bar is clear of the card and the buttons`, over.length === 0, over.join(', '));
    }
    await c.close();
  }
  await ev(() => document.getElementById('btnQuit').click());
  await ev(() => document.getElementById('btnHelp').click());
  check('How to play opens from the title', await ev(() => !document.getElementById('help').classList.contains('is-hidden') && document.getElementById('helpHead').textContent === 'How to play'));
  await ev(() => document.getElementById('btnHelpClose').click());
  check('its button shuts it', await ev(() => document.getElementById('help').classList.contains('is-hidden')));
  check('no errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  const bad = results.filter((r) => !r).length;
  console.log(`RESULT teach ${bad ? 'FAIL' : 'PASS'}  ${results.length - bad} of ${results.length}`);
  process.exit(bad ? 1 : 0);
}
main().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
