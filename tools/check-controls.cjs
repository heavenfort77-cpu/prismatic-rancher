// Controls check (owner 2026-12-10, "test button and key works"): every key, mouse and touch control
// and every button on the page, pressed as a player presses it (real key, mouse and touch events, at
// normal speed), each read back through what it did in the game. A desktop, a phone upright and a
// phone on its side. Also: nothing covers a button, touch targets are 44 px, keys let go of on a
// pause, a lost window or with Ctrl held do not stick.
// Usage: node tools/check-controls.cjs dist/index.html [desktop,portrait,landscape]
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');
const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
let cdp = null;
let where = '';
const ev = (fn, arg) => page.evaluate(fn, arg);
function check(name, ok, detail) {
  results.push(!!ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${where}: ${name}${detail !== undefined && detail !== '' ? '  ' + detail : ''}`);
}
async function until(cond, arg, capMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < (capMs || 5000)) {
    if (await ev(cond, arg)) return true;
    await page.waitForTimeout(30);
  }
  return false;
}
const G = (n) => ev((n) => window.__game[n](), n);
const scene = () => G('scene');
async function game(secs) {
  const t0 = (await G('state')).t;
  return until((t) => window.__game.state().t >= t, t0 + secs, 20000);
}
async function go(x, z, extra) {
  await ev(([x, z, e, v]) => {
    window.__game.botOff();
    localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign({ v, x, z }, e || {})));
    window.__game.continueRun();
    window.__game.skipGuide();
  }, [x, z, extra, SAVE_V]);
  await game(0.15);
}
const OPEN = [60, -60];
const GEAR = { waders: 1, earmuffs: 1, suit: 1, harness: 1, course: 1 };
const shown = (id) => ev((id) => { const e = document.getElementById(id); return !!e && e.getClientRects().length > 0; }, id);
const text = (id) => ev((id) => document.getElementById(id).textContent, id);

// The middle of a button, and whether the button is what a press there would hit.
async function spot(id) {
  return ev((id) => {
    const e = document.getElementById(id);
    if (!e || !e.getClientRects().length) return null;
    const r = e.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    return { x, y, w: r.width, h: r.height, hit: !!top && (top === e || e.contains(top)), over: top ? top.id || top.className : 'nothing' };
  }, id);
}
// Presses a button by id the way this device does; false when it is not there or something covers it.
async function press(id) {
  const s = await spot(id);
  if (!s || !s.hit) return false;
  if (where === 'desktop') await page.mouse.click(s.x, s.y);
  else await page.touchscreen.tap(s.x, s.y);
  return true;
}
// One button: there, uncovered, big enough for a thumb, and it does its job.
async function button(id, name, done, arg) {
  const s = await spot(id);
  if (!s) return check(`${name} button`, false, 'not shown');
  if (!s.hit) return check(`${name} button`, false, 'covered by ' + s.over);
  await press(id);
  const ok = await until(done, arg, 3000);
  check(`${name} button`, ok, ok ? '' : 'pressed, nothing happened');
  if (where !== 'desktop') check(`${name} button is at least 44 px`, Math.min(s.w, s.h) >= 43.5, `${Math.round(s.w)} x ${Math.round(s.h)}`);
  return ok;
}

// ---- menus, on every device
async function menus() {
  await page.reload();
  await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 60000 });
  const pressed = (id) => ev((id) => document.getElementById(id).getAttribute('aria-pressed'), id);
  for (const [id, n] of [['btnPerf', 'Title: speed meter'], ['btnMusTitle', 'Title: Music'], ['btnRevTitle', 'Title: reverse gas']]) {
    const a = await pressed(id);
    await button(id, n + ' off or on', ([id, a]) => document.getElementById(id).getAttribute('aria-pressed') !== a, [id, a]);
    await button(id, n + ' back', ([id, a]) => document.getElementById(id).getAttribute('aria-pressed') === a, [id, a]);
  }
  await button('btnCredits', 'Title: Credits', () => !document.getElementById('credits').classList.contains('is-hidden'));
  await button('btnClose', 'Credits: Close', () => document.getElementById('credits').classList.contains('is-hidden'));
  await ev(() => localStorage.removeItem('prismatic-rancher.save'));
  await page.evaluate(() => { const g = window.__game; g.continueRun(); });
  await press('btnPause');
  await until(() => window.__game.scene() === 'pause');
  await press('btnQuit');
  await until(() => window.__game.scene() === 'title');
  await press('btnNew');
  await button('btnNew', 'Title: New game', () => window.__game.scene() === 'play');
  await game(0.3);
  check('a new game starts at the barn with the guide', Math.abs((await G('state')).x) < 1 && (await G('guide')).on);
  await button('btnPause', 'Pause', () => window.__game.scene() === 'pause');
  for (const [id, n] of [['btnMusPause', 'Pause: Music'], ['btnRevPause', 'Pause: reverse gas']]) {
    const a = await pressed(id);
    await button(id, n, ([id, a]) => document.getElementById(id).getAttribute('aria-pressed') !== a, [id, a]);
    await press(id);
  }
  await button('btnSkipGuide', 'Pause: Skip guide', () => !window.__game.guide().on);
  await button('btnResume', 'Pause: Resume', () => window.__game.scene() === 'play');
  // Continue keeps the run; a press on New game must not lose it without asking.
  await go(...OPEN, { ranch: { res: [7, 8, 9] } });
  await press('btnPause');
  await until(() => window.__game.scene() === 'pause');
  await button('btnQuit', 'Pause: Quit', () => window.__game.scene() === 'title');
  await ev(() => { const s = JSON.parse(localStorage.getItem('prismatic-rancher.save')); s.x = 60; s.z = -60; localStorage.setItem('prismatic-rancher.save', JSON.stringify(s)); });
  await button('btnPlay', 'Title: Continue', () => window.__game.scene() === 'play' && window.__game.ranch().res[0] === 7);
  await press('btnPause');
  await until(() => window.__game.scene() === 'pause');
  await press('btnQuit');
  await until(() => window.__game.scene() === 'title');
  await press('btnNew');
  await page.waitForTimeout(400);
  const lost = (await scene()) === 'play';
  check('New game asks before it replaces a saved ranch', !lost && /Lose this ranch/.test(await text('btnNew')), lost ? 'one press starts over, the old ranch is gone at the next save' : '');
  check('the saved ranch is still there', await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')).ranch.res[0] === 7));
  await button('btnNew', 'Title: New game, the second press', () => window.__game.scene() === 'play' && window.__game.ranch().res[0] === 0);
}

// ---- panels, on every device: each row's button (and, on a computer, each key)
async function panels() {
  const res = [900, 900, 900];
  const bySwatch = (id) => ev((id) => document.getElementById(id).textContent, id);
  const way = async (k, name, at, extra, done, arg) => {
    await go(at[0], at[1], extra);
    await until(() => window.__game.ranch().open >= 0);
    await button('btnHarv' + (k - 1), name, done, arg);
    if (where !== 'desktop') return;
    for (const code of ['Digit' + k, 'Numpad' + k]) {
      await go(at[0], at[1], extra);
      await until(() => window.__game.ranch().open >= 0);
      await page.keyboard.press(code);
      check(`${name}: key ${code}`, await until(done, arg, 3000));
    }
  };
  const PEN = [9.5, 1.9];
  await way(1, 'Pen: harvest the first', PEN, { ranch: { slots: [3, 5] } }, () => window.__game.ranch().slots[0] < 0);
  await way(2, 'Pen: harvest the second', PEN, { ranch: { slots: [3, 5] } }, () => window.__game.ranch().slots[1] < 0);
  await way(3, 'Tap pen: collect', PEN, { ranch: { slots: [3, 5], modes: [1] }, sustain: { store: [7] } }, () => window.__game.ranch().res[0] === 7);
  await way(4, 'Breed pen: give a melon', PEN, { ranch: { slots: [3, 5] }, crops: { store: Array(28).fill(2), found: Array(28).fill(1) } }, () => window.__game.treats().given === 1);
  for (const [k, id, n] of [[1, 'btnModeTap', 'tap'], [2, 'btnModeTrim', 'trim'], [0, 'btnModeBreed', 'breed']]) {
    await go(...PEN, { ranch: { slots: [3, 5], modes: [k === 0 ? 1 : 0] } });
    await until(() => window.__game.ranch().open >= 0);
    await button(id, `Pen: ${n} mode`, (k) => window.__game.ranch().modes[0] === k, k);
  }
  await way(1, 'Intake: send the first', [4.6, 12], { ranch: { intake: [3, 5] } }, () => window.__game.harv().phase !== 0 || window.__game.harv().queued > 0);
  await way(2, 'Intake: send the second', [4.6, 12], { ranch: { intake: [3, 5] } }, () => window.__game.harv().phase !== 0 || window.__game.harv().queued > 0);
  await way(4, 'Intake: load corn', [4.6, 12], { ranch: { intake: [3, 5] }, crops: { store: Array(28).fill(2), found: Array(28).fill(1) } }, () => window.__game.treats().corn === 1);
  await way(3, 'Intake: send the Elder', [4.6, 12], { shop: GEAR, elder: { phase: 7, x: 10, z: 15.2 } }, () => window.__game.harv().elder > 0 || window.__game.harv().phase !== 0);
  const SHOP = [3.5, 6.6];
  await way(1, 'Counter: gear', SHOP, { ranch: { res } }, () => window.__game.shop().waders === 1);
  await way(2, 'Counter: pen', SHOP, { ranch: { res } }, () => window.__game.ranch().pens === 5);
  await way(3, 'Counter: belt', SHOP, { ranch: { res } }, () => window.__game.shop().belt === 2);
  await way(4, 'Counter: plot', SHOP, { ranch: { res } }, () => window.__game.crops().owned === 5);
  await way(5, 'Counter: racecourse', SHOP, { ranch: { res }, shop: { waders: 1 } }, () => window.__game.shop().course === 1);
  const rows = { rows: [[0, 0, 11, 400, 0], [1, 0, 16, 400, 0], [2, 0, 21, 400, 0]] };
  for (let k = 1; k <= 3; k++) await way(k, `Bounty board: row ${k}`, [-7.5, 6.6], { bounty: rows, ranch: { slots: [0, 1, 2] } }, () => window.__game.bounty().filled === 1);
  const crops = { store: Array(28).fill(5), found: Array(28).fill(1) };
  await way(1, 'Kettle: sweet', [7.5, 6.6], { crops, kettle: { sweet: 1, spice: -1 } }, () => window.__game.kettle().sweet > 1);
  await way(2, 'Kettle: spice', [7.5, 6.6], { crops, kettle: { sweet: 1, spice: -1 } }, () => window.__game.kettle().spice >= 13);
  await way(3, 'Kettle: mix', [7.5, 6.6], { crops, bait: 0, kettle: { sweet: 1, spice: -1 } }, () => window.__game.kettle().sweeping || window.__game.kettle().mixes > 0);
  await way(1, 'Goblin shed: hire', [12.5, 7.4], { ranch: { res } }, () => window.__game.worker().tier === 1);
  await way(1, 'Workshop: tap pump', [17.5, 7.4], { ranch: { res }, shop: { waders: 1 } }, () => window.__game.machine().owned[0] === 1);
  await way(2, 'Workshop: stirrer', [17.5, 7.4], { ranch: { res }, shop: { waders: 1 } }, () => window.__game.machine().owned[1] === 1);
  await way(1, 'Troll den: hire', [22.5, 7.6], { ranch: { res }, shop: { waders: 1 } }, () => window.__game.troll().hired === 1);
  await way(2, 'Troll den: job 1', [22.5, 7.6], { shop: { waders: 1 }, troll: { hired: 1, on: [1, 1] } }, () => window.__game.troll().on[0] === 0);
  await way(3, 'Troll den: job 2', [22.5, 7.6], { shop: { waders: 1 }, troll: { hired: 1, on: [1, 1] } }, () => window.__game.troll().on[1] === 0);
  await way(1, 'Orc hut: hire', [27.5, 7.6], { ranch: { res }, shop: { waders: 1 } }, () => window.__game.orc().hired === 1);
  for (let k = 2; k <= 4; k++) await way(k, `Orc hut: job ${k - 1}`, [27.5, 7.6], { shop: { waders: 1 }, orc: { hired: 1, on: [1, 1, 1] } }, (k) => window.__game.orc().on[k - 2] === 0, k);
  await way(1, 'Plot: next crop', [-9.5, 1], { crops }, () => window.__game.crops().choice[0] !== 0);
  await way(2, 'Plot: sow', [-9.5, 1], { crops: Object.assign({ plot: [-1] }, crops) }, () => window.__game.crops().plot[0] >= 0);
  await way(3, 'Plot: clover', [-9.5, 1], { crops: Object.assign({ plot: [3], plotT: [5] }, crops) }, () => window.__game.crops().fert[0] === 1);
  await way(1, 'Post: drop off', [0, -97], { cart: [{ color: 2 }] }, () => window.__game.posts().held[0] === 2);
  await go(0, -97, { cart: [{ color: 4 }] });
  await until(() => window.__game.ranch().open >= 0);
  await press('btnHarv0');
  await until(() => window.__game.posts().held[0] === 4);
  await button('btnHarv0', 'Post: fetch', () => window.__game.posts().held[0] < 0 && window.__game.hunt().cart === 1);
  await way(1, 'Race office: Race', [-40, 42], { shop: GEAR }, () => window.__game.office().view === 1);
  await way(2, 'Race office: Bet', [-40, 42], { shop: GEAR }, () => window.__game.office().view === 2);
  await way(3, 'Race office: Collect', [-40, 42], { shop: GEAR, office: { fuel: 4, shrap: 0 } }, () => window.__game.ranch().res[0] === 4);
  await go(-40, 42, { shop: GEAR });
  await until(() => window.__game.ranch().open >= 0);
  await press('btnHarv0');
  await until(() => window.__game.office().view === 1);
  await until(() => document.getElementById('btnHarv3').getClientRects().length > 0);
  await button('btnHarv3', 'Race desk: Back', () => window.__game.office().view === 0);
  await go(-11.5, 7, {});
  await page.waitForTimeout(200);
  check('trait book opens', await shown('bookPanel'));
  // A press on a panel is not a net fired.
  await go(...SHOP, {});
  const nets = (await G('hunt')).nets;
  await press('btnHarv1');
  await game(0.3);
  check('a press on a panel fires no net', (await G('hunt')).nets === nets);
}

// ---- a computer: keys and mouse
async function moved(keys, secs) {
  await go(...OPEN);
  const a = await G('state');
  for (const k of keys) await page.keyboard.down(k);
  await game(secs || 0.8);
  const b = await G('state');
  for (const k of keys) await page.keyboard.up(k);
  await game(0.5);
  const c = await G('state');
  await game(0.3);
  const d = await G('state');
  return { x: b.x - a.x, z: b.z - a.z, rest: Math.hypot(d.x - c.x, d.z - c.z), secs: b.t - a.t };
}
async function keys() {
  for (const [k, dx, dz] of [['KeyW', 0, -1], ['KeyS', 0, 1], ['KeyA', -1, 0], ['KeyD', 1, 0], ['ArrowUp', 0, -1], ['ArrowDown', 0, 1], ['ArrowLeft', -1, 0], ['ArrowRight', 1, 0]]) {
    const m = await moved([k]);
    check(`key ${k} walks its way and stops when let go`, m.x * dx + m.z * dz > 1.5 && Math.abs(m.x * dz) + Math.abs(m.z * dx) < 0.3 && m.rest < 0.05, `${m.x.toFixed(1)}, ${m.z.toFixed(1)}`);
  }
  const speed = (m) => Math.hypot(m.x, m.z) / m.secs;
  const walk = speed(await moved(['KeyD'], 1.2));
  for (const s of ['ShiftLeft', 'ShiftRight']) {
    const run = speed(await moved([s, 'KeyD'], 1.2));
    check(`key ${s} runs`, run > walk * 1.4, `${walk.toFixed(1)} to ${run.toFixed(1)} m/s`);
  }
  const di = await moved(['KeyW', 'KeyD'], 1.2);
  check('two keys walk slantwise, no faster', di.x > 1 && di.z < -1 && speed(di) < walk * 1.1, speed(di).toFixed(1));
  await go(...OPEN);
  await page.keyboard.down('KeyA');
  await page.keyboard.down('KeyD');
  await game(0.6);
  const o1 = await G('state');
  await game(0.5);
  const o2 = await G('state');
  await page.keyboard.up('KeyA');
  await page.keyboard.up('KeyD');
  check('opposite keys cancel', Math.abs(o2.x - o1.x) < 0.05, (o2.x - o1.x).toFixed(2));
  for (const k of ['Space', 'KeyE', 'KeyF']) {
    await go(...OPEN);
    await page.keyboard.press(k);
    await game(0.2);
    check(`key ${k} fires one net`, (await G('hunt')).nets === 5, String((await G('hunt')).nets));
  }
  await go(...OPEN);
  await page.keyboard.down('Space');
  for (let k = 0; k < 8; k++) await page.keyboard.down('Space');
  await game(1);
  await page.keyboard.up('Space');
  check('Space held down fires only once', (await G('hunt')).nets === 5, String((await G('hunt')).nets));
  for (const [k, f, n] of [['KeyQ', 'clamps', 2], ['KeyR', 'bait', 3], ['KeyG', 'bait', 3]]) {
    await go(...OPEN);
    await page.keyboard.press(k);
    await game(0.3);
    check(`key ${k} uses its tool (${f})`, (await G('hunt'))[f] === n, String((await G('hunt'))[f]));
  }
  await tools((id) => page.keyboard.press({ cork: 'KeyT', leaf: 'KeyH' }[id]), 'key T', 'key H');
  // Tie: quick taps on the action key.
  await go(...OPEN);
  for (const k of ['Escape', 'KeyP']) {
    await page.keyboard.press(k);
    check(`key ${k} pauses`, await until(() => window.__game.scene() === 'pause'));
    await page.keyboard.press(k);
    check(`key ${k} plays on`, await until(() => window.__game.scene() === 'play'));
  }
  const pa = await G('state');
  await page.keyboard.press('Escape');
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(400);
  const n0 = (await G('hunt')).nets;
  await page.keyboard.press('Space');
  await page.keyboard.up('KeyD');
  await page.keyboard.press('Escape');
  await game(0.3);
  const pb = await G('state');
  check('keys do nothing while paused', Math.abs(pb.x - pa.x) < 0.05 && (await G('hunt')).nets === n0);
  // Let go of keys where the game cannot hear it.
  const stuck = async (name, f) => {
    await go(...OPEN);
    await page.keyboard.down('KeyD');
    await game(0.3);
    await f();
    await game(0.6);
    const a = await G('state');
    await game(0.5);
    const b = await G('state');
    check(name, Math.hypot(b.x - a.x, b.z - a.z) < 0.05, `moved on ${Math.hypot(b.x - a.x, b.z - a.z).toFixed(2)} m`);
    await page.keyboard.up('KeyD');
    await page.keyboard.up('Control');
  };
  await stuck('a walk key let go with Ctrl held does not stick', async () => { await page.keyboard.down('Control'); await page.keyboard.up('KeyD'); await page.keyboard.up('Control'); });
  await stuck('a walk key let go with Alt held does not stick', async () => { await page.keyboard.down('Alt'); await page.keyboard.up('KeyD'); await page.keyboard.up('Alt'); });
  await stuck('a walk key held as the window loses focus does not stick', async () => { await ev(() => window.dispatchEvent(new Event('blur'))); await page.keyboard.up('KeyD'); });
  await stuck('a walk key let go while paused does not stick', async () => { await page.keyboard.press('Escape'); await page.keyboard.up('KeyD'); await page.waitForTimeout(100); await page.keyboard.press('Escape'); });
  // A clicked button keeps no hold on the keyboard.
  await go(...OPEN);
  await press('btnPause');
  await until(() => window.__game.scene() === 'pause');
  await press('btnResume');
  await until(() => window.__game.scene() === 'play');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  check('Enter after a clicked button does nothing', (await scene()) === 'play', await scene());
  await go(...OPEN);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await game(0.2);
  check('Tab then Space still fires a net and opens nothing', (await scene()) === 'play' && (await G('hunt')).nets === 5, `${await scene()} ${(await G('hunt')).nets}`);
}

// Cork and leaf, by whatever does the pressing.
async function tools(doit, cork, leaf) {
  await go(...OPEN);
  await ev(() => window.__game.spawnAt(60, -61.2, 2, 0, 0, 0, 1));
  await game(0.1);
  await doit('cork');
  await game(0.2);
  check(`${cork} corks a bloated unicorn`, (await G('hunt')).corks === 2, String((await G('hunt')).corks));
  await go(...OPEN, { crops: { store: Array(28).fill(3), found: Array(28).fill(1) } });
  await ev(() => window.__game.setPips(1));
  await game(0.2);
  await doit('leaf');
  await game(0.2);
  check(`${leaf} eats a peppermint leaf`, (await G('hunt')).pips === 2, String((await G('hunt')).pips));
}

async function mouse() {
  for (const [dx, dy, n] of [[300, 0, 'right'], [-200, 0, 'left'], [0, -200, 'up'], [0, 200, 'down']]) {
    await go(...OPEN);
    await page.mouse.move(640 + dx, 360 + dy);
    await game(0.2);
    const f = (await G('hunt')).facing;
    const want = Math.atan2(-dx, -dy);
    const off = Math.abs(Math.atan2(Math.sin(f - want), Math.cos(f - want)));
    check(`mouse aims ${n}`, off < 0.15, off.toFixed(2));
  }
  await go(...OPEN);
  await page.mouse.click(760, 300);
  await game(0.2);
  check('left click fires one net', (await G('hunt')).nets === 5);
  await go(...OPEN);
  await page.mouse.click(760, 300, { button: 'right' });
  await game(0.2);
  check('right click fires nothing', (await G('hunt')).nets === 6);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
}

// The tool buttons, on every device.
async function toolbar() {
  await go(...OPEN);
  await button('btnAct', 'Action', () => window.__game.hunt().nets === 5);
  if (where === 'desktop') {
    for (const [id, f, n] of [['btnClamp', 'clamps', 2], ['btnThrow', 'bait', 3], ['btnDrop', 'bait', 3]]) {
      await go(...OPEN);
      await button(id, id.slice(3) + ' tool', ([f, n]) => window.__game.hunt()[f] === n, [f, n]);
    }
  } else {
    for (const [id, f, n] of [['btnClamp', 'clamps', 2], ['btnThrow', 'bait', 3], ['btnDrop', 'bait', 3], ['btnCork', null, 0]]) {
      await go(...OPEN);
      for (let k = 0; k < 5 && !(await shown(id)); k++) {
        await press('btnSwap');
        await page.waitForTimeout(80);
      }
      check(`Swap reaches ${id.slice(3)}`, await shown(id));
      if (f) await button(id, id.slice(3) + ' tool', ([f, n]) => window.__game.hunt()[f] === n, [f, n]);
    }
  }
  const hold = async (id) => {
    if (where !== 'desktop' && id === 'btnCork') for (let k = 0; k < 5 && !(await shown(id)); k++) { await press('btnSwap'); await page.waitForTimeout(80); }
    return press(id);
  };
  await tools((id) => hold(id === 'cork' ? 'btnCork' : 'btnLeaf'), 'Cork button', 'Leaf button');
  // The action button's other jobs.
  await go(...OPEN);
  await ev(() => { const i = window.__game.spawnAt(60, -61.2, 0, 0, 0, 0, 0); return i; });
  await go(-3.5, 6.8, { crops: { store: [6], found: [1] } });
  await game(0.2);
  const word = await ev(() => document.getElementById('btnAct').className);
  check('at the feed bin the action button turns to feed', /is-feed/.test(word), word);
  await button('btnAct', 'Action at the feed bin', () => window.__game.feed().carry === 1);
  await go(16, 15.5, { ranch: { slots: [3, 5] } });
  await ev(() => window.__game.send(0));
  await until(() => window.__game.harv().phase === 2 && window.__game.harv().inReach, null, 15000);
  await button('btnAct', 'Action as the pop tap', () => window.__game.harv().pops === 1 || window.__game.harv().phase === 3);
  await go(-40, 42, { shop: GEAR, ranch: { slots: [3, 5] } });
  await ev(() => window.__game.setMeet(4, 1e6));
  await page.waitForTimeout(200);
  await press('btnHarv0');
  await until(() => window.__game.office().view === 1);
  await page.waitForTimeout(150);
  await press('btnHarv1');
  check('Race starts from the race desk button', await until(() => window.__game.race().phase === 1));
  await until(() => window.__game.race().phase === 2, null, 8000);
  await ev(() => window.__game.setRacer(0, 99, 1));
  await page.waitForTimeout(150);
  await button('btnAct', 'Action as the race boost', () => window.__game.race().boosts === 1);
  // The credits after the first Elder: the way out.
  await go(14, 9, { shop: GEAR, elder: { phase: 7, x: 10, z: 15.2 } });
  await ev(() => window.__game.sendElder());
  await ev(() => window.__game.fast(4));
  await until(() => window.__game.harv().phase === 2, null, 20000);
  await press('btnAct');
  await until(() => window.__game.scene() === 'ending', null, 20000);
  await until(() => window.__game.ending().closeShown, null, 20000);
  await ev(() => window.__game.fast(1));
  await button('btnEndClose', 'Ending: the way back', () => window.__game.scene() === 'play');
}

// ---- a phone: sticks and fingers (raw touches, several at once)
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p) => ({ x: p[0], y: p[1], id: p[2] })) });
async function sticks() {
  const s = page.viewportSize();
  const lx = s.width * 0.25;
  const ly = s.height * 0.6;
  const rx = s.width * 0.6;
  const ry = s.height * 0.5;
  const R = await ev(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--stick-r')));
  for (const [n, dx, dy] of [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]]) {
    await go(...OPEN);
    const a = await G('state');
    await touch('touchStart', [[lx, ly, 1]]);
    await touch('touchMove', [[lx + dx * R, ly + dy * R, 1]]);
    await game(0.8);
    const b = await G('state');
    await touch('touchEnd', []);
    await game(0.5);
    const c = await G('state');
    await game(0.3);
    const d = await G('state');
    check(`left stick ${n} runs its way and stops when let go`, (b.x - a.x) * dx + (b.z - a.z) * dy > 3 && Math.hypot(d.x - c.x, d.z - c.z) < 0.05, `${(b.x - a.x).toFixed(1)}, ${(b.z - a.z).toFixed(1)}`);
  }
  await go(...OPEN);
  let a = await G('state');
  await touch('touchStart', [[lx, ly, 1]]);
  await touch('touchMove', [[lx + R * 0.5, ly, 1]]);
  await game(1);
  let b = await G('state');
  await touch('touchEnd', []);
  check('a half push walks', (b.x - a.x) / (b.t - a.t) > 1 && (b.x - a.x) / (b.t - a.t) < 4.5, ((b.x - a.x) / (b.t - a.t)).toFixed(1) + ' m/s');
  await go(...OPEN);
  a = await G('state');
  await touch('touchStart', [[lx, ly, 1]]);
  await touch('touchMove', [[lx + R * 0.08, ly, 1]]);
  await game(0.6);
  b = await G('state');
  await touch('touchEnd', []);
  check('a resting thumb does not walk', Math.abs(b.x - a.x) < 0.05);
  for (const [n, dx, dy] of [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]]) {
    await go(...OPEN);
    await touch('touchStart', [[rx, ry, 1]]);
    await touch('touchMove', [[rx + dx * R, ry + dy * R, 1]]);
    await game(0.3);
    const f = (await G('hunt')).facing;
    await touch('touchEnd', []);
    const want = Math.atan2(-dx, -dy);
    check(`right stick aims ${n}`, Math.abs(Math.atan2(Math.sin(f - want), Math.cos(f - want))) < 0.15, f.toFixed(2));
  }
  // Walk and fire together.
  await go(...OPEN);
  a = await G('state');
  const act = await spot('btnAct');
  await touch('touchStart', [[lx, ly, 1]]);
  await touch('touchMove', [[lx, ly - R, 1]]);
  await game(0.3);
  await touch('touchStart', [[lx, ly - R, 1], [act.x, act.y, 2]]);
  await touch('touchEnd', [[lx, ly - R, 1]]);
  await game(0.4);
  b = await G('state');
  const nets = (await G('hunt')).nets;
  await touch('touchEnd', []);
  check('one thumb walks while the other fires', a.z - b.z > 2 && nets === 5, `${(a.z - b.z).toFixed(1)} m, ${nets} nets`);
  await go(...OPEN);
  a = await G('state');
  await touch('touchStart', [[lx, ly, 1]]);
  await touch('touchMove', [[lx, ly - R, 1]]);
  await touch('touchStart', [[lx, ly - R, 1], [rx, ry, 2]]);
  await touch('touchMove', [[lx, ly - R, 1], [rx + R, ry, 2]]);
  await game(0.6);
  b = await G('state');
  const f = (await G('hunt')).facing;
  await touch('touchEnd', []);
  check('both sticks at once: walks one way, aims another', a.z - b.z > 2 && Math.abs(f + Math.PI / 2) < 0.2, `${(a.z - b.z).toFixed(1)} m, ${f.toFixed(2)}`);
  await go(...OPEN);
  await touch('touchStart', [[lx, ly, 1]]);
  await touch('touchMove', [[lx + R, ly, 1]]);
  await game(0.3);
  await touch('touchCancel', []);
  await game(0.5);
  a = await G('state');
  await game(0.4);
  b = await G('state');
  check('a touch the phone takes away does not stick', Math.abs(b.x - a.x) < 0.05, (b.x - a.x).toFixed(2));
  await go(...OPEN);
  await touch('touchStart', [[lx, ly, 1]]);
  await touch('touchMove', [[lx + R, ly, 1]]);
  await game(0.3);
  await press('btnPause').catch(() => {});
  await touch('touchEnd', []);
  await page.waitForTimeout(200);
  if ((await scene()) !== 'pause') await press('btnPause');
  await until(() => window.__game.scene() === 'pause');
  await press('btnResume');
  await until(() => window.__game.scene() === 'play');
  await game(0.4);
  a = await G('state');
  await game(0.4);
  b = await G('state');
  check('a pause in mid-run does not leave the stick pushed', Math.abs(b.x - a.x) < 0.05, (b.x - a.x).toFixed(2));
  await go(...OPEN);
  await page.touchscreen.tap(rx, ry);
  await game(0.3);
  check('a tap on the field fires nothing', (await G('hunt')).nets === 6, String((await G('hunt')).nets));
  // Turn the phone while playing.
  await page.setViewportSize({ width: s.height, height: s.width });
  await page.waitForTimeout(300);
  await go(...OPEN);
  check('after turning the phone the action button still works', (await press('btnAct')) && await until(() => window.__game.hunt().nets === 5));
  await page.setViewportSize(s);
  await page.waitForTimeout(200);
}

const DEVICES = {
  desktop: { viewport: { width: 1280, height: 720 } },
  portrait: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  landscape: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
};
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const d of (process.argv[3] || 'desktop,portrait,landscape').split(',')) {
    where = d;
    const ctx = await browser.newContext(DEVICES[d]);
    page = await ctx.newPage();
    cdp = await ctx.newCDPSession(page);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('file://' + file + '?test&tier=low&nounicorns');
    await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 60000 });
    for (const f of [menus, ...(d === 'desktop' ? [keys, mouse] : [sticks]), toolbar, panels]) {
      try { await f(); } catch (e) { check(f.name + ' ran to the end', false, e.message.split('\n')[0]); }
    }
    check('no page error', errors.length === 0, errors[0]);
    await ctx.close();
  }
  await browser.close();
  const bad = results.filter((r) => !r).length;
  console.log(`RESULT controls ${bad ? 'FAIL' : 'PASS'}  ${results.length - bad} of ${results.length}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
