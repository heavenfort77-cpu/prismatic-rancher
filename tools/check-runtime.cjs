// Runtime check in headless Chrome (software GPU: correctness only, never fps).
// Usage: node tools/check-runtime.cjs dist/index.html outDir
// Per size (phone portrait, phone landscape, laptop, ultrawide): title reached, play,
// movement by keys (or touch stick on phones), mouse aim, autosave at the barn,
// two restarts via __game.newRun(), context lost and restored, no page or console
// errors, no network after load, no horizontal scroll, not blank. Waits on game
// state with a cap, never on the wall clock alone.
const path = require('path');
const fs = require('fs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const out = path.resolve(process.argv[3] || 'check-out');
fs.mkdirSync(out, { recursive: true });
const SIZES = [
  { name: 'phone-portrait', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: 'phone-landscape', viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: 'laptop', viewport: { width: 1366, height: 768 } },
  { name: 'ultrawide', viewport: { width: 2560, height: 1080 } },
];
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

async function waitFor(page, fnSrc, capMs, label, fails) {
  const t0 = Date.now();
  while (Date.now() - t0 < capMs) {
    if (await page.evaluate(fnSrc)) return true;
    await page.waitForTimeout(50);
  }
  fails.push('timed out waiting for ' + label);
  return false;
}

// Advances until the game clock has moved by `secs` of game time.
async function playFor(page, secs, fails, label) {
  const t0 = await page.evaluate(() => window.__game.state().t);
  return waitFor(page, `window.__game.state().t >= ${t0 + secs}`, 60000, label + ' (game time)', fails);
}

async function touchStick(page, w, h, dx, dy) {
  await page.evaluate(([x, y, dx, dy]) => {
    const c = document.getElementById('view');
    const ev = (type, px, py) => c.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: px, clientY: py, bubbles: true }));
    ev('pointerdown', x, y);
    ev('pointermove', x + dx, y + dy);
  }, [w * 0.25, h * 0.7, dx, dy]);
}

async function endTouch(page) {
  await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', bubbles: true })));
}

async function checkSize(browser, size) {
  const fails = [];
  const notes = [];
  const ctx = await browser.newContext(size);
  const page = await ctx.newPage();
  let loaded = false;
  page.on('pageerror', (e) => fails.push('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') fails.push('console error: ' + m.text()); });
  page.on('request', (r) => { if (loaded && !/^(file|data|blob|about):/.test(r.url())) fails.push('network after load: ' + r.url()); });
  await page.goto('file://' + file + '?test&tier=medium', { waitUntil: 'load' });
  loaded = true;
  const { width: w, height: h } = size.viewport;
  if (!(await waitFor(page, "window.__game && window.__game.scene() === 'title'", 30000, 'title', fails))) return finish(ctx, size, fails, notes);
  await page.click('#btnPlay');
  await waitFor(page, "window.__game.scene() === 'play'", 5000, 'play', fails);
  const s0 = await page.evaluate(() => window.__game.state());
  if (size.hasTouch) {
    await touchStick(page, w, h, 60, 0);
    await playFor(page, 1.0, fails, 'touch move');
    await endTouch(page);
  } else {
    await page.mouse.move(w * 0.9, h * 0.5);
    await page.keyboard.down('KeyD');
    await playFor(page, 1.0, fails, 'key move');
    await page.keyboard.up('KeyD');
  }
  const s1 = await page.evaluate(() => window.__game.state());
  if (!(s1.x > s0.x + 2)) fails.push(`no movement: x ${s0.x.toFixed(2)} -> ${s1.x.toFixed(2)}`);
  else notes.push(`moved x ${s0.x.toFixed(1)}->${s1.x.toFixed(1)}`);
  await checkAction(page, size, fails, notes);
  await checkTools(page, size, fails, notes);
  await checkPenPanel(page, size, fails, notes);
  await checkSave(page, fails, notes);
  await checkRestarts(page, fails, notes);
  await checkContext(page, fails, notes);
  const hscroll = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  if (hscroll) fails.push('horizontal scroll');
  await page.screenshot({ path: path.join(out, size.name + '.png') });
  return finish(ctx, size, fails, notes);
}

// The one action fires a net: Space on keyboards, the action button on touch screens.
async function checkAction(page, size, fails, notes) {
  const n0 = await page.evaluate(() => window.__game.hunt().nets);
  if (size.hasTouch) {
    const box = await page.locator('#btnAct').boundingBox();
    if (!box || box.width < 44 || box.height < 44) { fails.push('action button missing or under 44 px: ' + JSON.stringify(box)); return; }
    await page.tap('#btnAct');
  } else {
    await page.keyboard.press('Space');
  }
  const ok = await waitFor(page, `window.__game.hunt().nets === ${n0 - 1}`, 5000, 'net fired by action', fails);
  if (ok) notes.push('action fires net');
}

// Batch 2b tools: Q / clamp button sets a clamp, G / drop button drops bait. On touch
// screens every button is at least 44 px and no two buttons overlap.
async function checkTools(page, size, fails, notes) {
  // Away from the barn: at the barn clamps come home and bait restocks at once.
  await page.evaluate(() => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: 3, x: 40, z: 0 }));
    window.__game.continueRun();
  });
  await playFor(page, 0.3, fails, 'tools start');
  const h0 = await page.evaluate(() => window.__game.hunt());
  if (size.hasTouch) {
    // The clean HUD (H1): one tool in hand (the clamp first), the swap button takes the next.
    const ids = ['#btnAct', '#btnClamp', '#btnSwap', '#btnPause'];
    const boxes = [];
    for (const id of ids) boxes.push(await page.locator(id).boundingBox());
    boxes.forEach((b, i) => { if (!b || b.width < 44 || b.height < 44) fails.push(ids[i] + ' missing or under 44 px: ' + JSON.stringify(b)); });
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        if (a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height) fails.push(ids[i] + ' overlaps ' + ids[j]);
      }
    }
    await page.tap('#btnClamp');
    await page.tap('#btnSwap');
    await page.tap('#btnSwap');
    await page.tap('#btnDrop');
  } else {
    await page.keyboard.press('KeyQ');
    await page.keyboard.press('KeyG');
  }
  const ok = await waitFor(page, `window.__game.hunt().clamps === ${h0.clamps - 1} && window.__game.hunt().bait === ${h0.bait - 1}`, 5000, 'clamp set and bait dropped by tool input', fails);
  if (ok) notes.push('tools work');
}

// Batch 3a pen panel: opens at the first pen's gate, fits the screen, its buttons are at
// least 44 px on touch screens and overlap no other button; Harvest sends the unicorn.
// The minimap must fit the screen and overlap no button or the panel.
// A screenshot of the yard with the panel open is saved as pen-<size>.png.
async function checkPenPanel(page, size, fails, notes) {
  await page.evaluate(() => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: 4, x: 9.5, z: 2.5, ranch: { slots: [3, 5] } }));
    window.__game.continueRun();
  });
  if (!(await waitFor(page, "!document.getElementById('penPanel').classList.contains('is-hidden')", 5000, 'pen panel opens at the gate', fails))) return;
  const vw = size.viewport.width;
  const vh = size.viewport.height;
  const panel = await page.locator('#penPanel').boundingBox();
  if (!panel || panel.x < 0 || panel.y < 0 || panel.x + panel.width > vw || panel.y + panel.height > vh) fails.push('pen panel off screen: ' + JSON.stringify(panel));
  const own = ['#btnModeBreed', '#btnModeTap', '#btnModeTrim', '#btnHarv0', '#btnHarv1'];
  const others = size.hasTouch ? ['#btnAct', '#btnDrop', '#btnSwap', '#btnPause'] : ['#btnPause'];
  const ob = [];
  for (const id of own) ob.push(await page.locator(id).boundingBox());
  if (size.hasTouch) ob.forEach((b, i) => { if (!b || b.width < 44 || b.height < 44) fails.push(own[i] + ' under 44 px: ' + JSON.stringify(b)); });
  const hit = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  for (const id of others) {
    const b = await page.locator(id).boundingBox();
    if (hit(panel, b)) fails.push('pen panel overlaps ' + id);
  }
  for (let i = 0; i < ob.length; i++) for (let j = i + 1; j < ob.length; j++) if (hit(ob[i], ob[j])) fails.push(own[i] + ' overlaps ' + own[j]);
  // Minimap (owner request 2026-12-07): on screen, clear of every button and the pen panel.
  const map = await page.locator('#minimap').boundingBox();
  if (!map || map.x < 0 || map.y < 0 || map.x + map.width > vw || map.y + map.height > vh) fails.push('minimap off screen: ' + JSON.stringify(map));
  if (hit(map, panel)) fails.push('minimap overlaps the pen panel');
  for (const id of others) if (hit(map, await page.locator(id).boundingBox())) fails.push('minimap overlaps ' + id);
  await page.screenshot({ path: path.join(out, 'pen-' + size.name + '.png') });
  if (size.hasTouch) await page.tap('#btnHarv0');
  else await page.click('#btnHarv0');
  if (await waitFor(page, 'window.__game.harv().phase === 1 && window.__game.ranch().slots[0] === -1', 5000, 'Harvest button sends the unicorn', fails)) notes.push('pen panel works');
}

// Walk away from the barn, then back in: entering the barn zone must save.
async function checkSave(page, fails, notes) {
  await page.evaluate(() => { window.__game.newRun(); window.__game.bot(0, 1, true); });
  await playFor(page, 2.0, fails, 'leave barn');
  const away = await page.evaluate(() => window.__game.state());
  await page.evaluate(() => window.__game.bot(0, -1, true));
  await waitFor(page, 'Math.hypot(window.__game.state().x, window.__game.state().z) < 10', 20000, 'return to barn', fails);
  await page.evaluate(() => window.__game.botOff());
  const back = await page.evaluate(() => window.__game.state());
  if (!back.saved) fails.push(`no autosave at barn (left to z=${away.z.toFixed(1)})`);
  else notes.push('autosave at barn');
}

async function checkRestarts(page, fails, notes) {
  for (let r = 0; r < 2; r++) {
    await page.evaluate(() => { window.__game.bot(1, 1, true); });
    await playFor(page, 1.0, fails, 'pre-restart run');
    // Same call as newRun: a separate call lets the loop run steps in between.
    const s = await page.evaluate(() => { window.__game.botOff(); window.__game.newRun(); return window.__game.state(); });
    if (s.t !== 0 || s.scene !== 'play' || s.world.loaded !== s.world.slots || s.saved) fails.push(`restart ${r + 1} not clean: ${JSON.stringify(s)}`);
  }
  notes.push('restart x2');
}

async function checkContext(page, fails, notes) {
  const ok = await page.evaluate(() => {
    const gl = document.getElementById('view').getContext('webgl2');
    const ext = gl && gl.getExtension('WEBGL_lose_context');
    if (!ext) return false;
    window.__lose = ext;
    ext.loseContext();
    return true;
  });
  if (!ok) { notes.push('context loss NOT tested (no extension)'); return; }
  await waitFor(page, "window.__game.scene() === 'pause'", 5000, 'pause on context lost', fails);
  await page.evaluate(() => window.__lose.restoreContext());
  await page.waitForTimeout(300);
  await page.click('#btnResume');
  await playFor(page, 0.5, fails, 'play after restore');
  notes.push('context lost+restored');
}

async function finish(ctx, size, fails, notes) {
  await ctx.close();
  const u = [...new Set(fails)];
  console.log(`[${size.name}] ${u.length ? 'FAIL' : 'PASS'}  ${notes.join('; ')}`);
  u.forEach((f) => console.log('  FAIL ' + f));
  return u.length;
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ARGS });
  let total = 0;
  for (const size of SIZES) total += await checkSize(browser, size);
  await browser.close();
  console.log(`RESULT runtime ${total ? 'FAIL' : 'PASS'}  sizes=${SIZES.length} fails=${total}`);
  process.exit(total ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
