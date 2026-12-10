// Caverns check (Batch 5a.1): the Rock-Candy Caverns ring (320 to 480, ring index, world edge);
// crystal chambers (clearing 10 to 16 m across, 6 to 8 walls with one gap, wholly in the ring, clear
// of the post, the same every load); the cutaway roof (hidden while the player stands in the
// clearing, shown on leaving, walked in and out through the gap); walls collide for the player and
// a fleeing unicorn; cavern unicorns (colour weights, big 20%, flee 6.6, natural spawns); the fourth
// post at (0, 400) (panel, drop, hunger unit, v19 save with 3 posts loads it empty); cavern crop
// patches (2 each, in the ring, clear of the post and chambers; the meadow and bog spots unchanged;
// picked like any patch); a save in the caverns keeps its place. Invariant monitor throughout,
// and fires on a planted hidden roof and a unicorn inside a wall.
// Usage: node tools/check-caverns.cjs dist/index.html [testA,testB]
// Expected values come from the stated assumptions (GDD 14 items 152 to 164, 5a.1 split), not
// from CONFIG: caverns 320 to 480; post 4 at (0, 400), panel code 10 (pens 0 to 5, intake 6,
// posts 7 to 10), hunger unit 9; crops 10 Black Licorice Root and 11 Dragee Pod, 2 patches each,
// 54 patches; patches 6 clear of posts and chamber walls; walls 1.2 thick; flee 6.6, big 0.2,
// no gold in the caverns; the first 50 patch spots fingerprint -990.952 (4g.3 bundle).
const path = require('path');
const { SAVE_V } = require('./expect.cjs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));

const file = path.resolve(process.argv[2] || 'dist/index.html');
const results = [];
let page = null;
let browser = null;
const INNER = 320;
const OUTER = 480;
const THICK = 1.2;
const POST4 = { x: 0, z: 400 };
const OPEN_POST4 = 10;
const UNIT_POST4 = 9;
const CAVE = { x: 0, z: 380 };
const FAR = { x: 0, z: -30 };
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
const chambers = () => ev(() => window.__game.chambers());
const now = async () => (await state()).t;
const text = (id) => ev((id) => document.getElementById(id).textContent, id);
async function waitGame(secs) {
  const t0 = await now();
  await until((t) => window.__game.state().t > t, t0 + secs, 120000);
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
// Walks the player toward x, z (steering every frame) until within 0.2 or secs of game time.
async function drive(x, z, secs, run) {
  await ev(([x, z, run, secs]) => new Promise((done) => {
    const t0 = window.__game.state().t;
    (function poll() {
      const s = window.__game.state();
      const dx = x - s.x;
      const dz = z - s.z;
      const d = Math.hypot(dx, dz);
      if (s.t - t0 > secs || d < 0.2) { window.__game.botOff(); done(); return; }
      window.__game.bot(dx / d, dz / d, run);
      requestAnimationFrame(poll);
    })();
  }), [x, z, !!run, secs]);
  await waitGame(0.05);
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Angle of the entrance gap of chamber c (the widest step between neighbouring walls).
function gapAngle(c) {
  const a = c.walls.map((w) => Math.atan2(w[1] - c.z, w[0] - c.x)).sort((p, q) => p - q);
  let best = 0;
  let at = 0;
  for (let i = 0; i < a.length; i++) {
    const next = i + 1 < a.length ? a[i + 1] : a[0] + Math.PI * 2;
    if (next - a[i] > best) { best = next - a[i]; at = a[i] + (next - a[i]) / 2; }
  }
  return at;
}
// A loaded chamber whose surroundings (r + 10) hold no other chamber.
async function loneChamber() {
  const list = await chambers();
  return list.find((c) => list.every((o) => o === c || dist(o, c) > c.r + o.r + 2 * THICK + 10)) || null;
}

async function testRing() {
  await start(CAVE);
  const s = await state();
  const r = await ev(() => [[0, 300], [0, 330], [0, 470], [0, 490], [340, 0], [-200, 0]].map(([x, z]) => window.__game.ringStats(x, z).ring));
  check('ring index: bog 300, caverns 330 to 470, volcano past 480 (5b.1), the player at (0, 380) in the caverns', s.ring === 2 && r.join() === '1,2,2,3,2,1', JSON.stringify({ player: s.ring, r }));
  // The world edge: drive outward along a radial clear of chambers; the player stops at 480.
  let done = false;
  for (let a = 0; a < Math.PI * 2 && !done; a += 0.35) {
    const from = { x: Math.cos(a) * 458, z: Math.sin(a) * 458 };
    await start(from);
    const list = await chambers();
    if (list.some((c) => [458, 466, 474, 480].some((d) => Math.hypot(Math.cos(a) * d - c.x, Math.sin(a) * d - c.z) < c.r + THICK + 2))) continue;
    await drive(Math.cos(a) * 540, Math.sin(a) * 540, 6, true);
    const p = await state();
    const d = Math.hypot(p.x, p.z);
    // 5b.1: the volcano lies past 480, so running out crosses into it (the 640 edge is check-volcano's).
    check('running out of the caverns crosses 480 into the volcano (bog edge 320 no longer holds)', d > OUTER + 1 && (await state()).ring === 3, d.toFixed(2));
    done = true;
  }
  if (!done) check('the caverns edge at 480: a clear radial found', false);
}

async function testChambers() {
  await start(CAVE);
  const list = await chambers();
  const bad = [];
  for (const c of list) {
    const d = Math.hypot(c.x, c.z);
    const n = c.walls.length;
    const angles = c.walls.map((w) => Math.atan2(w[1] - c.z, w[0] - c.x)).sort((p, q) => p - q);
    const step = (Math.PI * 2) / (n + 1);
    let wide = 0;
    for (let i = 0; i < n; i++) {
      const next = i + 1 < n ? angles[i + 1] : angles[0] + Math.PI * 2;
      const g = next - angles[i];
      if (Math.abs(g - 2 * step) < 0.01) wide++;
      else if (Math.abs(g - step) > 0.01) bad.push('spacing ' + g.toFixed(3));
    }
    if (!(c.r >= 5 && c.r <= 8)) bad.push('r ' + c.r);
    if (!(n >= 6 && n <= 8)) bad.push('walls ' + n);
    if (wide !== 1) bad.push('gaps ' + wide);
    if (!(d - c.r - THICK >= INNER && d + c.r + THICK <= OUTER)) bad.push('ring ' + d.toFixed(1));
    if (dist(c, POST4) < c.r + THICK + 3) bad.push('post ' + dist(c, POST4).toFixed(1));
    if (c.walls.some((w) => Math.abs(Math.hypot(w[0] - c.x, w[1] - c.z) - (c.r + THICK / 2)) > 0.01 || Math.abs(w[5] * 2 - THICK) > 0.001)) bad.push('wall place');
    if (!c.roofShown) bad.push('roof hidden');
  }
  check('chambers near (0, 380): clearing 10 to 16 m, 6 to 8 walls with one gap, wholly in the ring, clear of post 4, roofs shown', list.length >= 3 && bad.length === 0, list.length + ' ' + bad.slice(0, 3).join(' | '));
  const loaded = (await state()).world.loaded;
  check('about one chamber per two cavern chunks (5 x 5 window: 4 to 18)', list.length >= 4 && list.length <= 18, list.length + ' of ' + loaded);
  const key = (l) => l.map((c) => c.x.toFixed(3) + ',' + c.z.toFixed(3) + ',' + c.r.toFixed(3) + ',' + c.walls.length).sort().join(';');
  const k0 = key(list);
  await start(FAR);
  await start(CAVE);
  check('chambers are the same after leaving and coming back (placed from the world seed)', key(await chambers()) === k0);
  // Census of every chunk out to the edge (pure placement from the seed, nothing loaded).
  const census = await ev(() => {
    const out = { all: [], fit: 0 };
    for (let cz = -22; cz <= 21; cz++) for (let cx = -22; cx <= 21; cx++) {
      const d = Math.hypot((cx + 0.5) * 24, (cz + 0.5) * 24);
      if (d > 320 + 4 + 9.2 + 4.6 && d < 480 - 4 - 9.2 - 4.6) out.fit++;
      const c = window.__game.chamberAt(cx, cz);
      if (c) out.all.push(c);
    }
    return out;
  });
  const cbad = census.all.filter((c) => { const d = Math.hypot(c.x, c.z); return d - c.r - THICK < INNER + 4 - 0.001 || d + c.r + THICK > OUTER - 4 + 0.001 || dist(c, POST4) < c.r + THICK + 6 - 0.001 || c.r < 5 || c.r > 8 || c.n < 6 || c.n > 8; });
  const ratio = census.all.length / census.fit;
  check('every chamber out to the edge: 4 m inside the ring, 6 m clear of post 4, clearing and wall counts in range', census.all.length > 50 && cbad.length === 0, census.all.length + ' bad ' + cbad.length);
  check('about one chamber per two cavern chunks: 0.35 to 0.65 of the chunks a chamber fits in', ratio > 0.35 && ratio < 0.65, ratio.toFixed(2) + ' (' + census.all.length + ' of ' + census.fit + ')');
  const bog = await (async () => { await start({ x: 0, z: 250 }); return chambers(); })();
  check('no chambers in the bog', bog.every((c) => Math.hypot(c.x, c.z) - c.r - THICK >= INNER), String(bog.length));
}

async function testRoof() {
  await start(CAVE);
  const c = await loneChamber();
  if (!c) { check('roof: a lone chamber found', false); return; }
  await start({ x: c.x, z: c.z });
  let l = await chambers();
  let me = l.find((q) => Math.abs(q.x - c.x) < 0.01 && Math.abs(q.z - c.z) < 0.01);
  check('standing in a clearing hides its roof; every other roof stays', me && !me.roofShown && l.filter((q) => q !== me).every((q) => q.roofShown));
  const g = gapAngle(c);
  const out = { x: c.x + Math.cos(g) * (c.r + 5), z: c.z + Math.sin(g) * (c.r + 5) };
  await start(out);
  l = await chambers();
  check('outside the walls every roof shows', l.every((q) => q.roofShown));
  await drive(c.x, c.z, 4, false);
  const p = await state();
  l = await chambers();
  me = l.find((q) => Math.abs(q.x - c.x) < 0.01 && Math.abs(q.z - c.z) < 0.01);
  check('walking in through the gap: inside the clearing, roof hidden', dist(p, c) < c.r - 0.5 && me && !me.roofShown, dist(p, c).toFixed(2));
  await drive(out.x, out.z, 4, false);
  const p2 = await state();
  l = await chambers();
  check('walking out through the gap: outside, the roof shows again', dist(p2, c) > c.r + 1 && l.every((q) => q.roofShown), dist(p2, c).toFixed(2));
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  check('no save format change for the roof', saved === null || saved.roof === undefined);
}

async function testWalls() {
  await start(CAVE);
  const c = await loneChamber();
  if (!c) { check('walls: a lone chamber found', false); return; }
  const back = gapAngle(c) + Math.PI;
  await start({ x: c.x, z: c.z });
  await drive(c.x + Math.cos(back) * (c.r + 8), c.z + Math.sin(back) * (c.r + 8), 3, true);
  const p = await state();
  check('running at a wall from inside: the player stays in the clearing', dist(p, c) < c.r && dist(p, c) > c.r - 1.5, dist(p, c).toFixed(2));
  await start({ x: c.x + Math.cos(back) * (c.r + 4), z: c.z + Math.sin(back) * (c.r + 4) });
  await drive(c.x, c.z, 3, true);
  const q = await state();
  check('running at a wall from outside: the player stays out', dist(q, c) > c.r + THICK, dist(q, c).toFixed(2));
  // A unicorn fleeing from the gap side is held by the far wall.
  const g = gapAngle(c);
  await start({ x: c.x + Math.cos(g) * (c.r - 1), z: c.z + Math.sin(g) * (c.r - 1) });
  const i = await ev(([x, z]) => window.__game.spawnAt(x, z, 0, false, 30), [c.x, c.z]);
  await drive(c.x, c.z, 3, true);
  const u = (await ev(() => window.__game.unicorns())).find((w) => w.i === i);
  check('a fleeing unicorn is held by the walls (no unicorn through a wall)', u && dist(u, c) < c.r + 0.01, u ? dist(u, c).toFixed(2) + ' state ' + u.state : 'gone');
}

async function testUnicorns() {
  const s = await ev(() => ({ cave: window.__game.ringStats(0, 400), bog: window.__game.ringStats(0, 250), meadow: window.__game.ringStats(0, 100) }));
  check('caverns: big chance 0.2, flee 6.6; bog 0.2 and 6.2, meadow 0 and 5.6 unchanged', s.cave.big === 0.2 && s.cave.flee === 6.6 && s.bog.big === 0.2 && s.bog.flee === 6.2 && s.meadow.big === 0 && s.meadow.flee === 5.6, JSON.stringify(s));
  await start(FAR);
  const roll = await ev(() => ({ cave: window.__game.spawnRoll(6000, 0, 400).colors, bog: window.__game.spawnRoll(6000, 0, 250).colors }));
  const share = (c, i) => c[i] / c.reduce((a, b) => a + b, 0);
  check('cavern colours lean to black and silver: no gold; black, bone-white and silver above the bog', roll.cave[11] === 0 && share(roll.cave, 8) > share(roll.bog, 8) + 0.03 && share(roll.cave, 10) > share(roll.bog, 10) + 0.02 && share(roll.cave, 9) > share(roll.bog, 9), JSON.stringify({ cave: roll.cave, bog: roll.bog }));
  check('6.6 with the 1.4x rarity cap stays under 9.3 m/s', 6.6 * 1.4 < 9.3);
}

// Natural spawns, on a page with wild unicorns (the rest of the check runs with none).
async function testSpawns() {
  const p2 = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errs = [];
  p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto('file://' + file + '?test&tier=medium');
  await p2.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 30000 });
  await p2.evaluate(([x, z, v]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v, x, z }));
    window.__game.continueRun();
    window.__game.fast(8);
  }, [CAVE.x, CAVE.z, SAVE_V]);
  await p2.waitForFunction(() => window.__game.state().t > 30, null, { timeout: 120000 });
  const u = await p2.evaluate(() => window.__game.unicorns());
  const v = await p2.evaluate(() => window.__game.violations());
  check('natural spawns in the caverns: 6 kept alive, cavern ring, none inside a wall', u.length === 6 && u.every((w) => w.ring === 2) && !v.some((x) => x.includes('wall')), JSON.stringify({ n: u.length, rings: u.map((w) => w.ring), v: v.slice(0, 2) }));
  check('no page errors on the spawn page', errs.length === 0, errs.slice(0, 2).join(' | '));
  await p2.close();
}

async function testPost() {
  const spots = await ev(() => window.__game.postSpots());
  // 5b.1: post 5 joins in the volcano.
  check('the cavern post is post 4 at (0, 400)', spots.length === 5 && spots[3].x === 0 && spots[3].z === 400, JSON.stringify(spots));
  await start({ x: 0, z: 402.5 }, { cart: [{ color: 8, big: true }] });
  const r = await ev(() => window.__game.ranch());
  check('post 4 panel opens at the cavern post with Drop', r.open === OPEN_POST4 && (await text('penHead')) === 'Post 4' && (await text('btnHarv0')) === 'Drop', 'open ' + r.open);
  await page.keyboard.press('Digit1');
  await waitGame(0.1);
  const p = await ev(() => window.__game.posts());
  const saved = await ev(() => JSON.parse(localStorage.getItem('prismatic-rancher.save')));
  // 5b.1: post 5 makes 10 post slots and 11 hunger units (6 pens + 5 posts).
  check('drop-off at post 4: held in its first slot, saved', p.held[6] === 8 && p.big[6] === 1 && saved.posts.held[6] === 8 && saved.posts.held.length === 10, JSON.stringify(p.held));
  await ev((u) => window.__game.setHunger(u, 0, 1), UNIT_POST4);
  await waitGame(0.1);
  const f = await ev(() => window.__game.feed());
  check('post 4 has its own hunger unit (9) and goes hungry', f.food.length === 11 && f.phase[UNIT_POST4] !== 0, JSON.stringify(f.phase));
  // A v19 save written by the 3-post build: post 4 empty and fed, the others kept.
  await start(FAR, { posts: { held: [3, -1, -1, -1, 5, -1], big: [0, 0, 0, 0, 1, 0], genes: [0, 0, 0, 0, 0, 0] }, feed: { carry: 0, food: [240, 240, 240, 240, 240, 240, 240, 240, 0], hungry: [0, 0, 0, 0, 0, 0, 0, 0, 30] } }, 19);
  const p2 = await ev(() => window.__game.posts());
  const f2 = await ev(() => window.__game.feed());
  check('a v19 save with 3 posts loads: posts 1 to 3 kept, post 4 empty and fed', p2.held.join() === '3,-1,-1,-1,5,-1,-1,-1,-1,-1' && p2.big[4] === 1 && f2.phase[8] !== 0 && f2.phase[UNIT_POST4] === 0, JSON.stringify({ held: p2.held, phase: f2.phase }));
  await start({ x: 0, z: 380 });
  await waitGame(0.3);
  const m = (await ev(() => window.__game.minimap())).marks;
  check('minimap in the caverns: player, ranch and 5 post marks (5b.1), nothing else (chamber walls not drawn)', m.filter((q) => q.kind === 7).length === 5 && m.every((q) => q.kind === 1 || q.kind === 2 || q.kind === 7), JSON.stringify(m.map((q) => q.kind)));
}

async function testPatches() {
  const c = await ev(() => window.__game.crops());
  const ps = c.patches;
  const fp = ps.slice(0, 50).reduce((a, q) => a + q.x * 1 + q.z * 3 + q.crop, 0).toFixed(3);
  // 5b.1: 4 volcano patches follow the cavern ones (58 in all).
  check('58 wild patches; the first 50 (meadow and bog) where they were', ps.length === 58 && fp === '-990.952', ps.length + ' ' + fp);
  const cave = ps.slice(50, 54);
  if (cave.length !== 4) { check('4 cavern patches', false, String(cave.length)); return; }
  const ok = cave.map((q) => q.crop).sort().join() === '10,10,11,11' && cave.every((q) => Math.hypot(q.x, q.z) > INNER && Math.hypot(q.x, q.z) < OUTER && dist(q, POST4) >= 6);
  check('4 cavern patches: Black Licorice Root and Dragee Pod, 2 each, in the ring, 6 clear of post 4', ok, JSON.stringify(cave.map((q) => [Math.round(q.x), Math.round(q.z), q.crop])));
  const near = [];
  for (const q of cave) {
    await start({ x: q.x, z: q.z + 3 });
    for (const ch of await chambers()) if (dist(q, ch) < ch.r + THICK + 6) near.push(dist(q, ch).toFixed(1));
  }
  check('cavern patches are 6 clear of every chamber wall', near.length === 0, near.join());
  const q = cave[0];
  await start({ x: q.x, z: q.z + 0.8 }, { crops: { found: [1], store: [6] } });
  await ev(() => window.__game.action(1));
  await waitGame(0.2);
  const c2 = await ev(() => window.__game.crops());
  check('picking a cavern patch finds the crop and banks 2', c2.found[q.crop] === 1 && c2.store[q.crop] === 2 && c2.patches[50].t > 0, JSON.stringify({ found: c2.found[q.crop], store: c2.store[q.crop] }));
}

async function testSave() {
  await start({ x: 30, z: 420 });
  const s = await state();
  check('a save in the caverns loads in place (not pulled back to 320)', Math.abs(s.x - 30) < 0.5 && Math.abs(s.z - 420) < 0.5 && s.ring === 2, s.x.toFixed(1) + ',' + s.z.toFixed(1));
  const saved = await ev(() => { window.__game.continueRun(); return JSON.parse(localStorage.getItem('prismatic-rancher.save')); });
  check('a save in the caverns writes the current version', saved.v === SAVE_V, String(saved.v));
}

(async () => {
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + file + '?test&tier=medium&nounicorns');
  await until(() => window.__game && window.__game.scene() === 'title', null, 30000);
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  for (const t of [testRing, testChambers, testRoof, testWalls, testUnicorns, testSpawns, testPost, testPatches, testSave]) if (!only || only.includes(t.name)) await t();
  await collectViolations();
  check('invariants held through every step, every run', seenViolations.length === 0, seenViolations.slice(0, 3).join(' | '));
  await start(CAVE);
  await ev(() => window.__game.breakRoof());
  check('the monitor fires on a planted hidden roof', await until(() => window.__game.violations().some((x) => x.startsWith('roof') && x.includes('hidden away')), null, 2000));
  await start(CAVE);
  const w = (await chambers())[0].walls[0];
  // Netted, so it stays where it is put (R2: a standing one is moved out).
  await ev(([x, z]) => window.__game.stick(window.__game.spawnAt(x, z, 0, false, 0)), [w[0], w[1]]);
  check('the monitor fires on a unicorn inside a wall', await until(() => window.__game.violations().some((x) => x.includes('unicorn inside a crystal wall')), null, 2000));
  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log(`RESULT caverns ${fails ? 'FAIL' : 'PASS'}  ${results.length - fails} of ${results.length}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
