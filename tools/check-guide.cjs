// Guide check (Batch 5e.1): the old poacher's guided first trip. A new run starts it (older saves
// do not); each step's card shows 6 s and again every 45 s of play without progress; the steps
// move on as the player leaves the yard, nets, ties, hauls home, sends, pops, collects and opens
// the counter, then a goodbye card and the guide ends (saved); steps go back when the loop
// breaks; the card waits while a Company card is up; Skip guide in the pause menu; save v25, bad
// values, v24 migration; lines fit the tone brief (two lines, about 60 characters; locked line 1).
// Invariant monitor throughout; a planted fault proves it fires.
// Usage: node tools/check-guide.cjs dist/index.html [testA,testB]
// Expected values from the stated design (GDD 14 items 280 to 292), not CONFIG: leave 30 m;
// card 6 s; remind 45 s; steps LEAVE 0, NET 1, TIE 2, HOME 3, SEND 4, POP 5, COLLECT 6, SPEND 7, DONE 8.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
let browser = null;
const [LEAVE, NET, TIE, HOME, SEND, POP, COLLECT, SPEND, DONE] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const LOCKED = "Net 'em gentle! Bruised stock pops uneven.";
const BOG = "Bog's open! Mind the mud. The screaming's just frogs.";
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
const guide = () => ev(() => window.__game.guide());
const hunt = () => ev(() => window.__game.hunt());
const now = async () => (await state()).t;
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 180000);
}
const card = () => ev(() => { const e = document.getElementById('guide'); return e.classList.contains('is-hidden') ? '' : document.getElementById('guideLine').textContent; });
const line = (k) => ev((k) => window.__lines[k], k);
const savedGuide = () => ev(() => { try { return JSON.parse(localStorage.getItem('prismatic-rancher.save')).guide || null; } catch (e) { return null; } });
async function start(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v, now]) => {
    window.__game.botOff();
    const save = Object.assign({ v, x, z }, extra || {});
    // The one-time lessons of tips.js (check-teach) are already said: only the trip's and the gear's lines here.
    if (now) save.guide = Object.assign({ on: 0, step: 8, missed: 1, emptied: 3 }, save.guide, { tips: (1 << 28) - 1 });
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(save));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, extra || {}, version || SAVE_V, !version]);
  await waitGame(0.2);
}
async function fresh() {
  await collectViolations();
  await ev(() => { window.__game.botOff(); window.__game.newRun(); window.__game.fast(1); });
  await waitGame(0.2);
}
const at = (step, extra) => Object.assign({ guide: { on: 1, step } }, extra || {});
// Game seconds a shown card stays up, the hide moment caught in the page by a class observer.
async function cardFor(which) {
  const a = await ev((w) => {
    const e = document.getElementById('guide');
    window.__hid = null;
    const ob = new MutationObserver(() => {
      if (!e.classList.contains('is-hidden') || window.__hid !== null) return;
      window.__hid = window.__game.state().t;
      ob.disconnect();
    });
    ob.observe(e, { attributes: true, attributeFilter: ['class'] });
    return { t: window.__game.state().t, left: w === 'say' ? window.__game.guide().sayT : window.__game.guide().showT };
  }, which || 'trip');
  await until(() => window.__hid !== null, null, 30000);
  return { left: a.left, lasted: (await ev(() => window.__hid)) - a.t };
}
async function catchOne() {
  const i = await ev(() => {
    const s = window.__game.state();
    const i = window.__game.spawnAt(s.x, s.z - 6, 0, false, 0, 0, 0);
    window.__game.bot(0, 0, false, 0, -1);
    window.__game.action(1);
    return i;
  });
  await until(([i, s]) => { const u = window.__game.unicorns().find((v) => v.i === i); return !!u && u.state === s; }, [i, TANGLED], 5000);
  await ev(() => window.__game.bot(0, -1, false, 0, -1));
  await until(() => {
    if (window.__game.hunt().tieTarget < 0) return false;
    window.__game.bot(0, 0, false, 0, -1);
    return true;
  }, null, 8000);
  await waitGame(0.1);
  const mid = await ev(() => Object.assign(window.__game.guide(), { line: document.getElementById('guideLine').textContent }));
  for (let k = 0; k < 80 && (await hunt()).tieTarget >= 0; k++) {
    await ev(() => window.__game.action(3));
    await waitGame(0.05);
  }
  await ev(() => window.__game.botOff());
  return mid;
}

async function testStart() {
  await fresh();
  const g = await guide();
  const c = await card();
  check('a new run starts the guide at the first step, its card shown with the name tag', g.on && g.step === LEAVE && c !== '' && (await ev(() => document.getElementById('guideName').textContent)) === 'Old poacher', JSON.stringify(g));
  await ev((c) => { window.__lines[0] = c; }, c);
  const cf = await cardFor();
  check('the card shows 6 s of play, then hides', Math.abs(cf.lasted - cf.left) < 0.1 && cf.left <= 6 && cf.left > 5, JSON.stringify(cf));
  await ev(() => window.__game.fast(8));
  const t0 = await now();
  await until(() => !document.getElementById('guide').classList.contains('is-hidden'), null, 60000);
  const t1 = await now();
  await ev(() => window.__game.fast(1));
  check('no progress: the same card shows again 45 s of play later', (await guide()).step === LEAVE && t1 - t0 > 43 && t1 - t0 < 46.5 && (await card()) === (await line(0)), (t1 - t0).toFixed(2));
  await start({ x: 200, z: 0 }, {});
  check('a save from before the guide (no guide field) has played: no guide, no card', !(await guide()).on && (await card()) === '');
}

async function testHunt() {
  await fresh();
  await ev(() => window.__game.bot(0, 1, false));
  await until(() => window.__game.guide().step === 1, null, 20000);
  await ev(() => window.__game.botOff());
  const s = await state();
  const c = await card();
  check('out past 30 m from the barn: the net step, card shown', (await guide()).step === NET && Math.hypot(s.x, s.z) > 29.9 && Math.hypot(s.x, s.z) < 31 && c !== '', Math.hypot(s.x, s.z).toFixed(2));
  await ev((c) => { window.__lines[1] = c; }, c);
  check('the net step opens with locked line 1', c.split('\n')[0] === LOCKED, c);
  const cf = await cardFor();
  check('a new step\'s card shows 6 s of play, then hides', Math.abs(cf.lasted - cf.left) < 0.1 && cf.left <= 6 && cf.left > 5, JSON.stringify(cf));
  const mid = await catchOne();
  await ev((l) => { window.__lines[2] = l; }, mid.line);
  check('in tie reach of a netted unicorn: the tie step', mid.step === TIE, JSON.stringify(mid));
  const g = await guide();
  check('tied into the cart: the haul home step', g.step === HOME && (await hunt()).cart === 1, JSON.stringify(g));
  await ev(() => { window.__lines[3] = document.getElementById('guideLine').textContent; });
  const sg = await savedGuide();
  check('each step is saved', sg && sg.on === 1 && sg.step === HOME, JSON.stringify(sg));
  await ev(() => window.__game.knock());
  await until(() => window.__game.guide().step === 1, null, 5000);
  const b = await guide();
  check('the catch lost (knocked out of the cart): back to the net step', b.step === NET && b.backs === 1 && (await hunt()).cart === 0, JSON.stringify(b));
  await start({ x: 60, z: 0 }, at(TIE));
  await waitGame(0.3);
  check('the tie step with nothing to tie: back to the net step', (await guide()).step === NET);
}

async function testBarn() {
  await start({ x: 0, z: 30 }, at(HOME, { cart: [{ color: 2, big: false }], ranch: { harvests: 3 } }));
  await ev(() => window.__game.bot(0, -1, false));
  await until(() => window.__game.guide().step === 4, null, 20000);
  await ev(() => window.__game.botOff());
  const g = await guide();
  check('home with the catch delivered into a pen: the send step', g.step === SEND && (await ev(() => window.__game.ranch().slots[0])) === 2, JSON.stringify(g));
  await ev(() => { window.__lines[4] = document.getElementById('guideLine').textContent; });
  await ev(() => window.__game.send(0));
  await until(() => window.__game.guide().step === 5, null, 5000);
  check('sent to the harvester: the pop step', (await guide()).step === POP);
  await ev(() => { window.__lines[5] = document.getElementById('guideLine').textContent; });
  await until(() => window.__game.harv().pops > 0, null, 30000);
  await waitGame(0.2);
  const h = await ev(() => window.__game.harv());
  check('popped, debris on the floor: the collect step waits for it', (await guide()).step === COLLECT && h.debris > 0, String(h.debris));
  await ev(() => { window.__lines[6] = document.getElementById('guideLine').textContent; });
  await start({ x: 0, z: 9 }, at(COLLECT));
  await waitGame(0.3);
  check('no debris left: the counter step', (await guide()).step === SPEND);
  await ev(() => { window.__lines[7] = document.getElementById('guideLine').textContent; });
  await start({ x: 0, z: 9 }, at(SEND));
  await waitGame(0.3);
  check('the send step with nothing at the pens, intake or belt: back to the first step', (await guide()).step === LEAVE);
}

async function testEnd() {
  await start({ x: 3.5, z: 6.6 }, at(SPEND, { ranch: { res: [0, 0, 100] } }));
  await waitGame(0.3);
  const g = await guide();
  check('at the counter: the goodbye card', g.step === DONE && g.on && (await card()) !== '', JSON.stringify(g));
  await ev(() => { window.__lines[8] = document.getElementById('guideLine').textContent; });
  await page.keyboard.press('1');
  await waitGame(0.3);
  const n = await ev(() => !document.getElementById('notice').classList.contains('is-hidden'));
  const t1 = (await guide()).showT;
  await waitGame(1);
  const t2 = (await guide()).showT;
  check('a Company card (the waders) takes the slot: the goodbye waits, its time paused', n && (await card()) === '' && Math.abs(t1 - t2) < 1e-9 && t1 > 5, JSON.stringify([n, t1, t2]));
  await until(() => document.getElementById('notice').classList.contains('is-hidden'), null, 20000);
  await waitGame(0.2);
  check('after the Company card: the goodbye shows', (await card()) !== '');
  await until(() => !window.__game.guide().on, null, 20000);
  await waitGame(0.3);
  const sg = await savedGuide();
  // 5e.2 changed this on purpose: the waders bought here bring the bog's unlock line after the goodbye.
  check('after the goodbye the guide ends, saved; then the bog unlock line (waders bought)', !(await guide()).on && (await card()) === BOG && sg && sg.on === 0, JSON.stringify([sg, await card()]));
}

async function testSkip() {
  await fresh();
  await ev(() => document.getElementById('btnPause').click());
  const vis = await ev(() => !document.getElementById('btnSkipGuide').classList.contains('is-hidden'));
  await ev(() => document.getElementById('btnSkipGuide').click());
  const g = await guide();
  const sg = await savedGuide();
  const hid = await ev(() => document.getElementById('btnSkipGuide').classList.contains('is-hidden'));
  await ev(() => document.getElementById('btnResume').click());
  await waitGame(0.3);
  check('Skip guide in the pause menu ends the guide, saved; the button hides', vis && !g.on && g.skipped === 1 && sg && sg.on === 0 && hid && (await card()) === '', JSON.stringify([vis, g, sg, hid]));
  await start({ x: 200, z: 0 }, at(SEND, { guide: { on: 0, step: 4 } }));
  await ev(() => document.getElementById('btnPause').click());
  const v2 = await ev(() => document.getElementById('btnSkipGuide').classList.contains('is-hidden'));
  await ev(() => document.getElementById('btnResume').click());
  check('no Skip button when the guide is off', v2);
}

// 5e.2: one line after each gear unlock, after the Company card, 6 s, never for loaded gear.
async function testUnlock() {
  await start({ x: 3.5, z: 6.6 }, { ranch: { res: [0, 0, 1000] }, shop: { waders: 0 } });
  check('loaded with no new gear: no line', (await guide()).say === -1 && (await card()) === '');
  const seen = [];
  for (let k = 0; k < 4; k++) {
    await page.keyboard.press('1');
    await waitGame(0.3);
    const during = await ev(() => [!document.getElementById('notice').classList.contains('is-hidden'), document.getElementById('guide').classList.contains('is-hidden'), window.__game.guide().sayNext]);
    await until(() => window.__game.guide().sayT > 0 && !document.getElementById('guide').classList.contains('is-hidden'), null, 20000);
    const c = await card();
    seen.push(c);
    await ev((c) => { window.__lines[9 + window.__game.guide().say] = c; }, c);
    const cf = await cardFor('say');
    const ok = during[0] && during[1] && during[2] === 1 << k && Math.abs(cf.lasted - cf.left) < 0.1 && cf.left <= 6 && cf.left > 3.5;
    check('gear ' + (k + 1) + ' bought: its line after the Company card, 6 s', ok, JSON.stringify([during, cf, c]));
  }
  check('the bog line is locked line 3; four different lines', seen[0] === BOG && new Set(seen).size === 4, JSON.stringify(seen));
  // A Company card arriving while a line shows (a second buy): the line hides, its time paused,
  // then comes back; the new gear's line follows.
  await start({ x: 3.5, z: 6.6 }, { ranch: { res: [0, 0, 1000] } });
  await page.keyboard.press('1');
  await until(() => window.__game.guide().sayT > 0 && window.__game.guide().sayT < 5, null, 30000);
  await page.keyboard.press('1');
  await waitGame(0.3);
  const p1 = await ev(() => [window.__game.guide().sayT, document.getElementById('guide').classList.contains('is-hidden')]);
  await waitGame(1);
  const p2 = await ev(() => [window.__game.guide().sayT, document.getElementById('guide').classList.contains('is-hidden')]);
  check('a Company card over a showing line: the line hides, its time paused', p1[1] && p2[1] && Math.abs(p1[0] - p2[0]) < 1e-9 && p1[0] > 0, JSON.stringify([p1, p2]));
  await until(() => document.getElementById('notice').classList.contains('is-hidden'), null, 20000);
  await waitGame(0.2);
  const back = await card();
  await until(() => window.__game.guide().say === 1, null, 20000);
  check('then the bog line comes back, then the caverns line', back === BOG && (await guide()).say === 1);
  // On the first trip: the trip's card first, then the line; the trip's reminder clock stands
  // still while the line shows.
  await start({ x: 3.5, z: 6.6 }, at(LEAVE, { ranch: { res: [0, 0, 100] } }));
  await page.keyboard.press('1');
  await until(() => window.__game.guide().sayT > 0, null, 30000);
  const a = await guide();
  await waitGame(2);
  const b = await guide();
  check('on the first trip: the line comes after the trip card; the trip clock waits for it', a.showT === 0 && a.say === 0 && b.waitT === a.waitT && b.sayT < a.sayT, JSON.stringify([a, b]));
  await start({ x: 3.5, z: 6.6 }, { shop: { waders: 1, earmuffs: 1, suit: 1, harness: 1 } });
  await waitGame(0.5);
  check('a save with all the gear shows no line', (await guide()).say === -1 && (await guide()).said === 0 && (await card()) === '');
}

async function testSave() {
  await start({ x: 200, z: 0 }, at(POP, { ranch: { slots: [1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1] } }));
  check('a v25 guide loads at its step', (await guide()).on && (await guide()).step === POP);
  // At the barn, so the first step does not move on at once (out past 30 m it would).
  await start({ x: 0, z: 9 }, { guide: { on: 1, step: 42 } });
  check('a bad step reads as the first step', (await guide()).step === LEAVE && (await guide()).on);
  await start({ x: 200, z: 0 }, { guide: { step: 3 } });
  check('a guide without on reads as off', !(await guide()).on);
  await start({ x: 200, z: 0 }, {}, 24);
  check('a v24 save migrates with no guide', !(await guide()).on && (await card()) === '');
}

async function testWords() {
  const lines = await ev(() => window.__lines);
  const bad = [];
  for (let k = 0; k < 13; k++) {
    const l = lines[k];
    if (typeof l !== 'string' || l === '') { bad.push(k + ' missing'); continue; }
    const parts = l.split('\n');
    if (parts.length > 2) bad.push(k + ' has ' + parts.length + ' lines');
    for (const p of parts) if (p.length > 60) bad.push(k + ' line of ' + p.length);
  }
  check('every card read: at most two lines of at most 60 characters (tone brief)', bad.length === 0, bad.join(', '));
}

(async () => {
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  await ev(() => { window.__lines = []; });
  for (const t of [testStart, testHunt, testBarn, testEnd, testSkip, testUnlock, testSave, testWords]) {
    if (only && !only.includes(t.name)) continue;
    try {
      await t();
    } catch (e) {
      check(t.name + ' ran to the end', false, e.message.split('\n')[0]);
    }
  }
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await start({ x: 200, z: 0 }, at(NET));
  await ev(() => window.__game.breakGuide());
  check('the monitor fires on a planted card with the guide off', await until(() => window.__game.violations().some((x) => x.includes('guide card while the guide is off')), null, 3000));
  await start({ x: 200, z: 0 }, {});
  await ev(() => window.__game.breakGuide('say'));
  check('the monitor fires on a planted unlock line out of range', await until(() => window.__game.violations().some((x) => x.includes('unlock line 99')), null, 3000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT guide ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
