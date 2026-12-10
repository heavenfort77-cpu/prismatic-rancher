// Trait book check (Batch 5d): the book prop and its panel (view only, wordless), Kept on a tie
// and a birth (away births too), Popped on a harvest (a pop also keeps), the Elder popped,
// nothing new from a cart delivery, the new-entry mark beside the pips (3 s), the medals and
// their Company notice cards (4 s each, one after another), save v24 (bad bits masked), the v23
// migration (inferred, silent). Invariant monitor throughout; planted faults prove it fires.
// Usage: node tools/check-book.cjs dist/index.html [testA,testB]
// Expected values from the stated design (GDD 14 items 261 to 273), not CONFIG: 20 entries
// (colours bits 0 to 11, traits 12 to 18, Elder 19); prop at (-11.5, 5.8), reach 1.8; mark 3 s;
// cards 4 s; medals Rainbow 0, Off 1, Spice 2, Triple 3, Elder 4, Full 5, Ledger 6.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
let browser = null;
const BOOK = { x: -11.5, z: 7.0 };
const FIELD = { x: 60, z: 0 };
const ALL = (1 << 20) - 1;
const T0 = 12;
const ELDER = 19;
const RAINBOW = 0;
const SPICE = 2;
const TRIPLE = 3;
const ELDER_M = 4;
const FULL = 5;
const LEDGER = 6;
const MEDAL_LINE = 'A new page for the Company scrapbook!\nCollect them all. Keep none of them.';
const FULL_LINE = 'Every page filled, every friend accounted for!\nThe Company admires thoroughness.';
const TANGLED = 6;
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
const seenViolations = [];
async function collectViolations() {
  for (const v of await ev(() => window.__game.violations())) seenViolations.push(v);
}
const state = () => ev(() => window.__game.state());
const book = () => ev(() => window.__game.book());
const hunt = () => ev(() => window.__game.hunt());
const ranch = () => ev(() => window.__game.ranch());
const now = async () => (await state()).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 180000);
}
const hidden = (id) => ev((id) => document.getElementById(id).classList.contains('is-hidden'), id);
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const savedBook = () => ev(() => { try { return JSON.parse(localStorage.getItem('prismatic-rancher.save')).book || null; } catch (e) { return null; } });
async function start(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    window.__game.botOff();
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, extra || {}, version || SAVE_V]);
  await waitGame(0.2);
}
const empty = { book: { kept: 0, popped: 0, medals: 0 } };
const withBook = (kept, popped, medals, extra) => Object.assign({ book: { kept, popped: popped || 0, medals: medals || 0 } }, extra || {});
const bit = (b, k) => ((b >> k) & 1) === 1;
// Spawn 6 m north, aim north and fire in the same frame; walk into reach and mash the tie.
async function catchOne(color, gene) {
  const i = await ev(([c, g]) => {
    const s = window.__game.state();
    const i = window.__game.spawnAt(s.x, s.z - 6, c, false, 0, g, 0);
    window.__game.bot(0, 0, false, 0, -1);
    window.__game.action(1);
    return i;
  }, [color, gene]);
  await until(([i, s]) => { const u = window.__game.unicorns().find((v) => v.i === i); return !!u && u.state === s; }, [i, TANGLED], 5000);
  await ev(() => window.__game.bot(0, -1, false, 0, -1));
  await until(() => {
    if (window.__game.hunt().tieTarget < 0) return false;
    window.__game.bot(0, 0, false, 0, -1);
    return true;
  }, null, 8000);
  await waitGame(0.2);
  for (let k = 0; k < 80 && (await hunt()).tieTarget >= 0; k++) {
    await ev(() => window.__game.action(3));
    await waitGame(0.05);
  }
  await ev(() => window.__game.botOff());
}
const tell = () => ev(() => { const e = document.getElementById('bookTell'); return { shown: !e.classList.contains('is-hidden'), c: e.style.getPropertyValue('--c'), text: e.textContent }; });
// Game seconds from now until the mark or card hides, read with the game time in the same page
// call (polling at wall-clock moments would race the clock), plus the time it had already shown.
async function shownFor(kind) {
  const a = await ev((k) => {
    const e = document.getElementById(k === 'tell' ? 'bookTell' : 'notice');
    window.__bookHid = null;
    // One observer at a time: an earlier one left on the mark would write the card's hide time.
    const ob = new MutationObserver(() => {
      if (!e.classList.contains('is-hidden') || window.__bookHid !== null) return;
      window.__bookHid = window.__game.state().t;
      ob.disconnect();
    });
    ob.observe(e, { attributes: true, attributeFilter: ['class'] });
    const b = window.__game.book();
    return { t: window.__game.state().t, left: k === 'tell' ? b.tellT : b.noticeT };
  }, kind);
  await until(() => window.__bookHid !== null, null, 30000);
  const end = await ev(() => window.__bookHid);
  return { left: a.left, lasted: end === null ? -1 : end - a.t };
}
const notice = () => ev(() => { const e = document.getElementById('notice'); return e.classList.contains('is-hidden') ? '' : e.textContent; });

async function testPanel() {
  await start(BOOK, withBook(1 | (1 << T0), 1, 0, { ranch: { res: [50, 60, 70] } }));
  const r = await ranch();
  check('the book prop is in the scene; its panel opens at it, the pen panel stays hidden', (await book()).prop && r.open >= 0 && !(await hidden('bookPanel')) && (await hidden('penPanel')), 'open ' + r.open);
  check('panel: head, count 2/20, 12 colour cells, 8 trait and Elder cells, 7 medal marks', (await text('bookHead')) === 'Trait book' && (await text('bookCount')) === '2/20' && (await ev(() => [document.getElementById('bookColors').children.length, document.getElementById('bookMarks').children.length, document.getElementById('bookMedals').children.length].join())) === '12,8,7');
  const cells = await ev(() => Array.from(document.querySelectorAll('.book__cell')).map((c) => (c.classList.contains('is-kept') ? 'k' : '-') + (c.classList.contains('is-popped') ? 'p' : '-')));
  check('kept is filled, popped adds the gold dot, the rest are outlines', cells[0] === 'kp' && cells[T0] === 'k-' && cells.filter((c) => c === '--').length === 18, cells.join(' '));
  check('no medal lit', (await ev(() => document.querySelectorAll('.book__medal.is-on').length)) === 0);
  const h0 = await hunt();
  for (const k of ['1', '2', '3', '4']) await page.keyboard.press(k);
  await waitGame(0.3);
  const h1 = await hunt();
  const r1 = await ranch();
  check('view only: keys 1 to 4 change nothing and fire no net', r1.res.join() === '50,60,70' && h1.nets === h0.nets && r1.open === r.open && (await book()).kept === (1 | (1 << T0)), JSON.stringify([r1.res, h0.nets, h1.nets]));
  // Pens and intake full, so a catch stays in the cart at the book: keys 1 and 2 must not touch it
  // (the panel codes past the posts would read as a post's Drop).
  await start(BOOK, withBook(0, 0, 0, { ranch: { slots: [0, 1, 2, 3, 4, 5, 6, 0, -1, -1, -1, -1], intake: [3, 5] }, cart: [{ color: 2, big: false }] }));
  await waitGame(0.3);
  const c0 = (await hunt()).cart;
  for (const k of ['1', '2']) await page.keyboard.press(k);
  await waitGame(0.3);
  check('view only: keys 1 and 2 at the book leave a cart catch in the cart', c0 === 1 && (await hunt()).cart === 1, c0 + ' then ' + (await hunt()).cart);
  await ev(() => window.__game.bot(1, 0, false));
  await waitGame(1.2);
  await ev(() => window.__game.botOff());
  check('walking away closes the panel', (await hidden('bookPanel')) && (await ranch()).open !== r.open);
}

async function testTie() {
  await start(FIELD, empty);
  await catchOne(0, 3);
  const b = await book();
  const h = await hunt();
  check('a tie keeps its colour and traits (red, Fizz, Heat)', h.cart === 1 && b.kept === (1 | (3 << T0)) && b.popped === 0 && b.keeps === 1, JSON.stringify([h.cart, b.kept]));
  const t = await tell();
  check('the new-entry mark shows beside the pips: red fill, the two trait marks', t.shown && t.c === '#e8475f' && t.text === '○▲', JSON.stringify(t));
  const sb = await savedBook();
  check('the new entry is saved', sb && sb.kept === b.kept, JSON.stringify(sb));
  const tl = await shownFor('tell');
  check('the mark shows 3 s of play, then hides', Math.abs(tl.lasted - tl.left) < 0.1 && tl.left <= 3 && tl.left > 2, JSON.stringify(tl));
  await catchOne(0, 1);
  const b2 = await book();
  check('a second red Fizz adds nothing and shows no mark', b2.kept === b.kept && b2.keeps === 1 && !(await tell()).shown && (await hunt()).cart === 2);
  check('no medal from a first entry', b2.medals === 0 && (await notice()) === '');
}

async function testMedals() {
  await start(FIELD, withBook(0x3f));
  check('saved bits alone show no card', (await book()).notice === -1 && (await notice()) === '');
  await catchOne(6, 0);
  const b = await book();
  check('violet completes red to violet: the Rainbow medal and its card', bit(b.medals, RAINBOW) && b.notice === RAINBOW && (await notice()) === MEDAL_LINE, JSON.stringify([b.medals, b.notice]));
  const cl = await shownFor('notice');
  check('the card shows 4 s of play, then hides', Math.abs(cl.lasted - cl.left) < 0.1 && cl.left <= 4 && cl.left > 3 && (await book()).notice === -1, JSON.stringify(cl));
  await start(FIELD, withBook(ALL & ~1));
  const s = await book();
  check('a book missing only red: Off the Rainbow, Spice Rack and Elder given silently', s.medals === ((1 << 1) | (1 << SPICE) | (1 << ELDER_M)) && s.notice === -1 && s.cards === 0, String(s.medals));
  await catchOne(0, 0);
  const f = await book();
  check('red fills the book: Rainbow and Full Book, the Rainbow card first', bit(f.medals, RAINBOW) && bit(f.medals, FULL) && f.notice === RAINBOW && (await notice()) === MEDAL_LINE && f.count === 20, JSON.stringify([f.medals, f.notice, f.pending]));
  await waitGame(4.2);
  check('then the Full Book card', (await book()).notice === FULL && (await notice()) === FULL_LINE);
  await waitGame(4.2);
  check('then no card', (await book()).notice === -1 && (await notice()) === '' && (await book()).cards === 2);
  await start(FIELD, withBook(1 | (1 << 1)));
  await catchOne(1, 7);
  const tr = await book();
  check('a unicorn with 3 traits: the Triple medal (traits kept, no Spice Rack)', bit(tr.medals, TRIPLE) && !bit(tr.medals, SPICE) && tr.notice === TRIPLE && tr.kept === (3 | (7 << T0)), JSON.stringify([tr.medals, tr.kept]));
  await start(BOOK, withBook(ALL, 0, (1 << TRIPLE) | (1 << RAINBOW)));
  const lit = await ev(() => Array.from(document.querySelectorAll('.book__medal')).map((m) => (m.classList.contains('is-on') ? 1 : 0)).join(''));
  check('the panel lights the earned medals (all but Ledger)', lit === '1111110', lit);
}

async function testBirth() {
  await start({ x: 200, z: 0 }, withBook(0, 0, 0, { ranch: { slots: [3, 5, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1], genes: [4, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, breed: { clock: [298] } }));
  check('nothing kept before the birth', (await book()).kept === 0);
  await until(() => window.__game.ranch().slots[2] >= 0, null, 30000);
  const r = await ranch();
  const b = await book();
  const fb = (1 << r.slots[2]) | ((r.genes[2] & 127) << T0);
  check('a birth keeps the foal\'s colour and traits, with the mark', b.kept === fb && b.keeps === 1 && (await tell()).shown, JSON.stringify([r.slots[2], r.genes[2], b.kept]));
  await start({ x: 200, z: 0 }, withBook(0, 0, 0, { ranch: { slots: [7, 9, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1], genes: [16, 32, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] } }));
  await ev(() => window.__game.runAway(600));
  const ra = await ranch();
  let want = 0;
  for (let i = 2; i < 8; i++) if (ra.slots[i] >= 0) want |= (1 << ra.slots[i]) | ((ra.genes[i] & 127) << T0);
  const ba = await book();
  check('births while away keep too', want !== 0 && ba.kept === want, JSON.stringify([ra.slots, ba.kept, want]));
}

async function testPop() {
  await start({ x: 4.6, z: 16 }, withBook(0, 0, 0, { ranch: { slots: [4, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1], genes: [16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], harvests: 3 } }));
  await ev(() => window.__game.send(0));
  await until(() => window.__game.harv().pops > 0, null, 30000);
  const b = await book();
  const want = (1 << 4) | (16 << T0);
  check('a pop keeps and pops its colour and traits (blue, Puff)', b.kept === want && b.popped === want && b.pops === 1, JSON.stringify([b.kept, b.popped]));
  check('one pop earns no medal', b.medals === 0, String(b.medals));
  await start({ x: 4.6, z: 16 }, withBook(ALL, ALL & ~(1 << 4), 0, { ranch: { slots: [4, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1], harvests: 3 } }));
  await ev(() => window.__game.send(0));
  await until(() => window.__game.harv().pops > 0, null, 30000);
  const l = await book();
  check('popping the last entry: the Ledger medal and its card', l.popped === ALL && bit(l.medals, LEDGER) && l.notice === LEDGER && (await notice()) === MEDAL_LINE, JSON.stringify([l.popped, l.medals]));
  await start({ x: 4.6, z: 13.2 }, withBook(0, 0, 0, { ranch: { harvests: 3 }, ending: { seen: 1 } }));
  await ev(() => window.__game.tame(10, 15.2, 7));
  await waitGame(0.2);
  await ev(() => window.__game.sendElder());
  await until(() => window.__game.harv().elderPops > 0, null, 30000);
  const e = await book();
  check('an Elder pop keeps and pops the Elder (Elder medal)', bit(e.kept, ELDER) && bit(e.popped, ELDER) && bit(e.medals, ELDER_M), JSON.stringify([e.kept, e.popped, e.medals]));
}

async function testNothingNew() {
  await start({ x: 0, z: 9 }, withBook(0, 0, 0, { cart: [{ color: 11, big: false, gene: 64 }] }));
  await waitGame(0.5);
  const r = await ranch();
  check('a cart delivered into the pens adds nothing (it was kept at its tie); a v24 book is not inferred', r.slots.includes(11) && (await book()).kept === 0, JSON.stringify(r.slots));
}

async function testSave() {
  await start(FIELD, withBook(0x30 | (1 << ELDER), 0x10, 1 << TRIPLE));
  await ev(() => window.__game.continueRun());
  await waitGame(0.2);
  const b = await book();
  check('a v24 book loads as saved (medals worked out: Elder; Triple kept)', b.kept === (0x30 | (1 << ELDER)) && b.popped === 0x10 && b.medals === ((1 << TRIPLE) | (1 << ELDER_M)), JSON.stringify(b));
  await start(FIELD, withBook(-1, 5, (1 << FULL) | (1 << LEDGER)));
  const m = await book();
  check('bad bits: kept masked to 20 entries, Full and Ledger rebuilt from the bits', m.kept === ALL && m.popped === 5 && bit(m.medals, FULL) && !bit(m.medals, LEDGER), JSON.stringify(m));
  await start(FIELD, withBook(1, 6, 1 << FULL));
  const p = await book();
  check('bad bits: nothing popped without kept, an unearned medal dropped', p.popped === 0 && p.medals === 0, JSON.stringify(p));
  await start(FIELD, {});
  check('a v24 save with no book starts the book from what it holds (here: nothing)', (await book()).kept === 0);
  await ev(() => { localStorage.removeItem('prismatic-rancher.save'); window.__game.continueRun(); });
  await waitGame(0.2);
  check('a new run starts with an empty book', (await book()).kept === 0 && (await book()).medals === 0);
}

async function testMigration() {
  await start({ x: 200, z: 0 }, {
    delivered: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    cart: [{ color: 2, big: false, gene: 1 }],
    ranch: { slots: [8, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1], genes: [32, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    posts: { held: [10, -1], genes: [64, 0] },
    ending: { seen: 1 },
  }, 23);
  const b = await book();
  const want = (1 << 11) | (1 << 2) | (1 << 8) | (1 << 10) | ((1 | 32 | 64) << T0) | (1 << ELDER);
  check('a v23 save: delivered colours, cart, pens and posts and the seen ending fill the book', b.kept === want && b.popped === (1 << ELDER), JSON.stringify([b.kept, want, b.popped]));
  check('inferred silently: Elder medal, no card, no mark', b.medals === (1 << ELDER_M) && b.notice === -1 && b.cards === 0 && !(await tell()).shown && (await notice()) === '');
  await start({ x: 200, z: 0 }, {}, 23);
  check('an empty v23 save migrates to an empty book', (await book()).kept === 0);
}

(async () => {
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testPanel, testTie, testMedals, testBirth, testPop, testNothingNew, testSave, testMigration]) {
    if (only && !only.includes(t.name)) continue;
    try {
      await t();
    } catch (e) {
      check(t.name + ' ran to the end', false, e.message.split('\n')[0]);
    }
  }
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  const planted = [['lose', 'lost kept'], ['pop', 'popped without kept'], ['medal', 'do not match']];
  for (const [k, msg] of planted) {
    await start(FIELD, withBook(0xff));
    await ev(() => window.__game.violations());
    await ev((k) => window.__game.breakBook(k), k);
    check('the monitor fires on a planted fault: ' + k, await until((m) => window.__game.violations().some((x) => x.includes(m)), msg, 3000));
  }
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT book ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
