// Race office check (Batch R1): the building at the racecourse gate. Its menu (Race, Bet, Collect)
// and the two desks with a way back; the clerk's line in every state of the meet; bet winnings and
// race prizes wait here, are named, paid once and saved; save v28; the building is solid once the
// course is bought, with nothing standing on it. Invariant monitor throughout, and fires on a
// planted debt.
// Usage: node tools/check-office.cjs dist/index.html [testA,testB]
// Expected values come from the stated design (GDD 14 items 356 on), not from CONFIG.
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
let browser = null;
const GATE = { x: -40, z: 42 };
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
const race = () => ev(() => window.__game.race());
const ranch = () => ev(() => window.__game.ranch());
const shop = () => ev(() => window.__game.shop());
const saved = () => ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
const has = (id, c) => ev(([id, c]) => document.getElementById(id).classList.contains(c), [id, c]);
const shownEl = (id) => ev((id) => document.getElementById(id).getClientRects().length > 0, id);
const now = async () => (await state()).t;
async function waitGame(secs) {
  const t0 = await now();
  return until((t) => window.__game.state().t > t, t0 + secs, 180000);
}
async function key(k) {
  await page.keyboard.press('Digit' + k);
  await waitGame(0.1);
}
async function start(at, extra, version) {
  await collectViolations();
  await ev(([x, z, extra, v]) => {
    window.__game.botOff();
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, extra || {})));
    window.__game.continueRun();
    window.__game.fast(1);
  }, [at.x, at.z, extra, version || SAVE_V]);
  await waitGame(0.2);
}
const OWNED = { waders: 1, course: 1 };
const FAR = { x: 0, z: -30 };

const meet = () => ev(() => window.__game.meet());
const office = () => ev(() => window.__game.office());
const setMeet = (p, t) => ev(([p, t]) => window.__game.setMeet(p, t), [p, t]);
const say = () => text('penSay');
const RES = [100, 50, 100];
const atOffice = (extra) => start(GATE, Object.assign({ shop: OWNED, ranch: { slots: [3, 5], genes: [0, 0], res: RES } }, extra || {}));
// A gene with three races of wear: worn out.
const WORN = 3 * 8192;

async function testMenu() {
  await start(GATE, { shop: { waders: 1 } });
  check('no course: no office', (await ranch()).open === -1);
  await atOffice();
  check('the menu: Race office, Race with 2 that can, Bet, Collect greyed', (await text('penHead')) === 'Race office' && (await text('btnHarv0')) === 'Race' && (await text('penSwatch0')) === '2' && (await text('btnHarv1')) === 'Bet' && (await text('btnHarv2')) === 'Collect' && (await has('btnHarv2', 'is-off')) && !(await shownEl('btnHarv3')));
  check('the clerk speaks', (await shownEl('penSay')) && (await text('penSayName')) === 'Goblin clerk' && (await say()).length > 20, await say());
  await key(1);
  check('key 1: the race desk, with a way back', (await text('penHead')) === 'Racecourse' && (await text('btnHarv1')) === 'Race' && (await text('btnHarv3')) === 'Back' && (await shownEl('btnHarv3')) && (await shownEl('penSay')));
  await key(4);
  check('key 4: the menu again', (await text('penHead')) === 'Race office' && !(await shownEl('btnHarv3')));
  await key(2);
  check('key 2: the betting desk, with a way back', (await text('penHead')) === 'Tote board' && (await text('btnHarv3')) === 'Back' && (await shownEl('btnHarv2')));
  await key(4);
  check('and back', (await text('penHead')) === 'Race office');
  await ev(() => document.getElementById('btnHarv1').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 5, isPrimary: true })));
  await ev(() => document.getElementById('btnHarv1').click());
  await waitGame(0.2);
  check('a tap works as a key', (await office()).view === 2, String((await office()).view));
  await ev(() => window.__game.bot(0, 1, true));
  await waitGame(1);
  await ev(() => window.__game.botOff());
  check('walking off closes it', (await ranch()).open === -1 && (await office()).view === 0 && !(await shownEl('penPanel')));
  await ev(() => window.__game.bot(0, -1, false));
  await until(() => window.__game.ranch().open >= 0, null, 8000);
  await ev(() => window.__game.botOff());
  await waitGame(0.1);
  check('and it opens on the menu again', (await text('penHead')) === 'Race office');
  await start({ x: 9.5, z: 1.9 }, { ranch: { slots: [3] } });
  check('no clerk at a pen', (await shownEl('penPanel')) && !(await shownEl('penSay')));
}

async function testLines() {
  const line = async (name, re) => {
    await waitGame(0.15);
    const s = await say();
    check(`the clerk: ${name}`, re.test(s) && !/[{}]|undefined/.test(s), s.replace('\n', ' / '));
  };
  await atOffice();
  await setMeet(0, 100);
  await line('between meets, when the next is', /No racing yet\. Come in 1:(39|40)/);
  await waitGame(2);
  await line('its clock runs down', /Come in 1:3[78]/);
  await setMeet(1, 50);
  await line('called', /Racing opens in 0:(49|50)/);
  await setMeet(2, 25);
  await line('race now, or bet', /Race now, or bet: 0:2[45]/);
  await ev(() => window.__game.owe(0, 0));
  await key(2);
  await key(3);
  await line('bet taken, a race still open', /Bet taken! Off in 0:2\d.*still race/s);
  await start(GATE, { shop: OWNED, ranch: { slots: [], res: RES } });
  await setMeet(2, 25);
  await line('bets open but no unicorn', /Bets close in 0:2[45]\. To race/);
  await key(2);
  await key(3);
  await line('bet taken, no race to ride', /Bet taken! Off in 0:2\d.*cannot have it back/s);
  await start(GATE, { shop: OWNED, ranch: { slots: [3, 5], genes: [WORN, WORN], res: RES } });
  await setMeet(4, 40);
  await line('the last call with only worn-out ones', /Last call: 0:(39|40)\. But/);
  await atOffice();
  await setMeet(4, 40);
  await line('the last call', /Last call to race: 0:(39|40)/);
  await setMeet(2, 0.05);
  await phaseIs(3);
  await line('a bet race running', /They are off!/);
  await start(GATE, { shop: Object.assign({ earmuffs: 1, suit: 1, harness: 1 }, OWNED), ranch: { slots: [3], res: RES }, elder: { phase: 4, x: GATE.x + 5, z: GATE.z } });
  await setMeet(4, 40);
  await line('an Elder on the lead', /Not with that one in tow/);
}
const phaseIs = (p, cap) => until((p) => window.__game.meet().phase === p, p, cap || 60000);

async function testCollect() {
  await atOffice();
  await key(3);
  check('nothing owed: Collect does nothing', (await ranch()).res.join() === RES.join());
  await ev(() => window.__game.owe(40, 5));
  await waitGame(0.1);
  check('owed: the clerk says how much, Collect is lit', /You won: 40 Rainbow Fuel, 5 Horn-Shrapnel/.test(await say()) && !(await has('btnHarv2', 'is-off')) && (await text('penSwatch2')) === '40' && (await ranch()).res.join() === RES.join(), await say());
  await key(3);
  await waitGame(0.2);
  const s = await saved();
  check('Collect pays both, once, saved', (await ranch()).res.join() === '140,50,105' && (await office()).fuel === 0 && (await office()).shrap === 0 && s.office.fuel === 0 && s.ranch.res.join() === '140,50,105', JSON.stringify([(await ranch()).res, s.office]));
  check('the clerk says what was paid; Collect is greyed', /^Goblin clerkPaid: 40 Rainbow Fuel, 5 Horn-Shrapnel/.test(await say()) && (await has('btnHarv2', 'is-off')), await say());
  await key(3);
  check('again pays nothing', (await ranch()).res.join() === '140,50,105');
  await waitGame(4);
  check('then he goes back to the racing', !/Paid/.test(await say()), await say());
  await ev(() => window.__game.owe(0, 7));
  await waitGame(0.1);
  check('Horn-Shrapnel alone', /You won: 7 Horn-Shrapnel\./.test(await say()) && (await text('penSwatch2')) === '7');
}

// A bet of 5 Fuel won from the betting desk, then a race won from the race desk: both paid here.
async function testPayout() {
  await atOffice();
  await setMeet(2, 25);
  await key(2);
  await key(3);
  const odds = (await meet()).odds[0];
  await ev(() => window.__game.fast(8));
  await until(() => window.__game.race().phase === 2, null, 40000);
  await ev(() => window.__game.fast(1));
  await ev(() => window.__game.placeRacer(0, 248, 0));
  await until(() => window.__game.race().phase === 3, null, 10000);
  await waitGame(0.2);
  check('a won bet waits here: the menu shows, the clerk says so', (await office()).fuel === 5 * odds && (await ranch()).res[0] === 95 && (await text('penHead')) === 'Race office' && (await say()).includes(`You won: ${5 * odds} Rainbow Fuel`), await say());
  check('the Company card points here', /Collect it at the race office/.test(await text('notice')), await text('notice'));
  await key(3);
  check('and is paid', (await ranch()).res[0] === 95 + 5 * odds);
  await atOffice();
  await setMeet(4, 1e6);
  await waitGame(0.2);
  await key(1);
  await key(2);
  await until(() => window.__game.race().phase === 2, null, 10000);
  check('a race rides from the race desk', (await race()).mine && (await ranch()).open === -1);
  await ev((L) => { window.__game.placeRacer(0, 2 * L - 6, 0); window.__game.autoBot('race', 0, 1); }, 2 * 62 + 2 * Math.PI * 20);
  await until(() => window.__game.race().phase === 3, null, 20000);
  const r = await race();
  await ev(() => window.__game.autoBot('off'));
  await until(() => window.__game.race().phase === 0, null, 15000);
  await waitGame(0.3);
  const st = await state();
  check('afterwards the rider stands at the office, the prize owed', st.x === GATE.x && st.z === GATE.z && (await text('penHead')) === 'Race office' && (await office()).fuel === r.fuel && r.fuel > 0 && /You won/.test(await say()), await say());
  await key(3);
  check('and it is paid', (await ranch()).res[0] === 100 + r.fuel && (await ranch()).res[2] === 100 + r.shrap && (await ranch()).res[1] === 50, JSON.stringify((await ranch()).res));
}

async function testSave() {
  await atOffice({ office: { fuel: 12, shrap: 3 } });
  const a = await office();
  check('v28: what is owed loads', a.fuel === 12 && a.shrap === 3 && /12 Rainbow Fuel, 3 Horn-Shrapnel/.test(await say()));
  await ev(() => window.__game.owe(1, 0));
  await waitGame(0.2);
  check('more owed is saved at once', (await saved()).office.fuel === 13 && (await saved()).v === SAVE_V);
  for (const bad of [{ fuel: -4, shrap: 'x' }, { fuel: 1.5, shrap: null }, 'no', null]) {
    await atOffice({ office: bad });
    const o = await office();
    if (o.fuel !== 0 || o.shrap !== 0) {
      check('a bad saved sum is none', false, JSON.stringify(bad));
      return;
    }
  }
  check('a bad saved sum is none', true);
  await start(GATE, { shop: OWNED, ranch: { slots: [3], res: RES } }, 27);
  check('a v27 save loads with nothing owed', (await office()).fuel === 0 && (await ranch()).res.join() === RES.join() && (await shop()).course === 1);
}

async function testBuilding() {
  await start({ x: -40, z: 42 }, { shop: { waders: 1 } });
  await ev(() => window.__game.bot(0, -1, true));
  await waitGame(1.2);
  await ev(() => window.__game.botOff());
  check('no course: nothing in the way', (await state()).z < 38, (await state()).z.toFixed(1));
  await atOffice();
  await ev(() => window.__game.bot(0, -1, true));
  await waitGame(1.2);
  await ev(() => window.__game.botOff());
  const z = (await state()).z;
  check('with it the building stops the player, who can still use it', z > 40.6 && z < 41.4 && (await ranch()).open >= 0, z.toFixed(2));
  await start({ x: -40, z: 39.4 }, { shop: OWNED });
  await waitGame(0.3);
  const s = await state();
  check('a save inside it is put outside', Math.abs(s.x + 40) > 3.05 || Math.abs(s.z - 39.4) > 1.2, `${s.x.toFixed(1)} ${s.z.toFixed(1)}`);
  await start({ x: -40, z: 43 }, { shop: OWNED });
  const hits = await ev(() => window.__game.propHits().filter((h) => Math.abs(h.x + 40) < 7.5 && Math.abs(h.z - 39.4) < 5.6));
  check('no prop on it, the lamps or the board', hits.length === 0, JSON.stringify(hits.slice(0, 2)));
  const near = await ev(() => window.__game.crops().patches.filter((p) => Math.abs(p.x + 40) < 4 && Math.abs(p.z - 39.4) < 2.5).length);
  check('no wild patch under it', near === 0, String(near));
}

async function testMonitor() {
  await start(FAR, { shop: OWNED });
  await ev(() => window.__game.breakOffice());
  check('the monitor fires on a planted debt', await until(() => window.__game.violations().some((v) => /race office owes/.test(v)), null, 5000));
}

(async () => {
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=low&nounicorns');
  await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 30000 });
  const tests = { testMenu, testLines, testCollect, testPayout, testSave, testBuilding, testMonitor };
  const only = process.argv[3] ? process.argv[3].split(',') : Object.keys(tests);
  for (const name of only) {
    if (name !== 'testMonitor') await tests[name]();
  }
  await collectViolations();
  if (!process.argv[3]) check('no invariant broken in the whole run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  else if (seenViolations.length) check('no invariant broken', false, seenViolations.slice(0, 3).join(' | '));
  if (only.includes('testMonitor')) await testMonitor();
  if (errors.length) check('no page error', false, errors[0]);
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT office ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
