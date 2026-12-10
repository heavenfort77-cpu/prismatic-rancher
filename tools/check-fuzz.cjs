// Fuzz check (owner 2026-12-10, "probe for issues"), four probes on a ranch that has everything:
//   round trip  saved and loaded again anywhere in a busy run, nothing is lost or made
//   bad saves   one value of the save broken at a time (text, a huge or negative number, nothing...)
//   monkey      thousands of random keys, presses, drags, lost windows, turns and pauses
//   old saves   the same ranch marked as every older save version
// After each: no page error, the invariant monitor quiet, every number finite, no "undefined",
// "NaN" or "null" on the screen. The random numbers come from a seed, so a failure repeats.
// Usage: node tools/check-fuzz.cjs dist/index.html [seed=1] [trip,bad,monkey,old] [times=1]
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { SAVE_V } = require('./expect.cjs');
const file = path.resolve(process.argv[2] || 'dist/index.html');
const seed0 = +process.argv[3] || 1;
const only = (process.argv[4] || 'trip,bad,monkey,old').split(',');
const times = +process.argv[5] || 1;
const KEY = 'prismatic-rancher.save';
let s = seed0 >>> 0;
const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pickOf = (a) => a[Math.floor(rnd() * a.length)];
const results = [];
function check(name, ok, detail) {
  results.push(!!ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);
}
// A ranch with some of everything.
const RICH = {
  v: SAVE_V, x: 0, z: 9, nets: 4, cart: [{ color: 3, big: false, gene: 5 }], bait: 2, pips: 2, corks: 1, canisters: 1, canisterFuel: 6,
  shop: { waders: 1, earmuffs: 1, suit: 1, harness: 1, course: 1, belt: 2 },
  ranch: { pens: 6, slots: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], big: [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1], genes: [7, 9, 0, 3, 64, 8192, 0, 0, 5, 0, 0, 1], modes: [0, 1, 2, 0, 1, 2], intake: [2, 5], intakeBig: [0, 1], res: [321, 654, 210], harvests: 20, spent: [300, 900, 400] },
  harv: { rider: { color: 2, big: false, gene: 0 }, queue: [], debris: 3, pay: [0, 2, 1, 3, 2, 1] },
  posts: { held: [1, 2, -1, -1, 4, -1, 6, -1, -1, 3], big: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0], genes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  feed: { carry: 1, food: Array(11).fill(150), hungry: Array(11).fill(0) },
  bounty: { rows: [[0, 0, 11, 400, 0], [4, 2, 13, 300, 0], [-1, 0, 0, 0, 40]] },
  breed: { clock: [100, 0, 0, 20, 0, 0], hold: [null, null, null, [4, 0, 3], null, null] },
  sustain: { clock: Array(12).fill(30), store: [0, 6, 0, 0, 3, 0], horn: [0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0] },
  crops: { store: Array(28).fill(3), found: Array(28).fill(1), owned: 6, plot: [0, 5, 12, 20, -1, 25], plotT: [10, 300, 20, 5, 0, 60], fert: [0, 0, 1, 0, 0, 0] },
  treats: { melon: [1, 0, 0, 1, 0, 0], soda: [0, 2, 0, 0, 1, 0], carrot: [0, 0, 1, 0, 0, 0], corn: 1 },
  kettle: { sweet: 3, spice: 15 }, worker: { tier: 3, snack: 40 }, machine: { owned: [1, 1], on: [1, 1], stirT: 10 },
  troll: { hired: 1, on: [1, 1], cart: [3], big: [0], genes: [0] }, orc: { hired: 1, on: [1, 1, 1], held: 2, big: 0, gene: 0 },
  elder: { phase: 7, x: 10, z: 15.2 }, ending: { seen: 1 }, book: { kept: 0x7ff, popped: 0x1f, medals: 0 }, guide: { on: 0, step: 0 },
  meet: { phase: 0, t: 200, won0: 2, won1: 5, bet: null }, office: { fuel: 8, shrap: 3 },
};
const SPOTS = [[0, 9], [3.5, 6.6], [-7.5, 6.6], [7.5, 6.6], [9.5, 1.9], [15, 1.9], [4.6, 12], [12.5, 7.4], [17.5, 7.4], [22.5, 7.6], [27.5, 7.6], [-9.5, 1], [-11.5, 7], [-40, 42], [0, -97], [60, -60], [200, 0], [400, 0], [0, 400], [560, 0]];

// Anything wrong with the page now? A list of words, empty when all is well.
const wrong = () => {
  const out = [];
  const g = window.__game;
  const bad = (v, at, d) => {
    if (d > 5) return;
    if (typeof v === 'number' && !Number.isFinite(v)) out.push('not a number: ' + at);
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) bad(v[k], at + '.' + k, d + 1);
  };
  for (const n of ['state', 'hunt', 'ranch', 'posts', 'shop', 'bounty', 'crops', 'feed', 'breed', 'sustain', 'harv', 'worker', 'machine', 'troll', 'orc', 'kettle', 'treats', 'meet', 'office', 'elder', 'unicorns']) bad(g[n](), n, 0);
  for (const v of g.violations().slice(0, 3)) out.push('monitor: ' + v);
  const e = document.getElementById('error');
  if (e && !e.classList.contains('is-hidden')) out.push('error screen: ' + e.textContent.trim().slice(0, 80));
  const t = document.body.innerText;
  const m = t.match(/.{0,20}(undefined|NaN|null|\[object).{0,20}/);
  if (m) out.push('on screen: ' + m[0].replace(/\n/g, ' '));
  return out.slice(0, 4);
};

// ---- the probes
async function trip(page) {
  const apart = (a, b, at, out) => {
    if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) apart(a[k], b[k], at + '.' + k, out); return; }
    if (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) > 0.35 : a !== b) out.push(`${at}: ${JSON.stringify(a)} to ${JSON.stringify(b)}`);
  };
  const found = {};
  let n = 0;
  for (let k = 0; k < 60 * times; k++) {
    const [x, z] = pickOf(SPOTS);
    const modes = ['yard', 'hunt', 'off', 'cave', 'volcano'];
    await page.evaluate(([save, x, z, m]) => {
      localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign(save, { x, z, savedAt: 0 })));
      window.__game.continueRun();
      window.__game.autoBot(m);
      window.__game.fast(4);
    }, [JSON.parse(JSON.stringify(RICH)), x, z, pickOf(modes)]);
    await page.waitForTimeout(500 + rnd() * 6000);
    const [a, b] = await page.evaluate((KEY) => {
      const take = () => { window.dispatchEvent(new Event('pagehide')); const s = JSON.parse(localStorage.getItem(KEY)); delete s.savedAt; return s; };
      window.__game.autoBot('off');
      // What the player owns, read from the game and not from its save: a thing the save forgets shows here.
      const own = () => {
        const g = window.__game;
        const h = g.hunt(); const r = g.ranch(); const c = g.crops(); const k = g.kettle(); const w = g.worker(); const m = g.machine(); const t = g.troll(); const o = g.orc(); const b = g.book(); const s = g.shop(); const u = g.sustain(); const y = g.treats(); const f = g.feed(); const e = g.elder(); const q = g.harv();
        return { hunt: [h.cart, h.bait, h.pips, h.canisters, h.canisterFuel, h.delivered], ranch: [r.pens, r.slots, r.big, r.genes, r.modes, r.res, r.harvests], posts: g.posts(), crops: [c.store, c.found, c.owned, c.plot, c.fert], kettle: [k.sweet, k.spice, k.color, k.trait, k.grade], worker: w.tier, machine: [m.owned, m.on], troll: [t.hired, t.on, t.cart, t.big, t.genes], orc: [o.hired, o.on, o.held], book: [b.kept, b.popped, b.medals], shop: [s.waders, s.earmuffs, s.suit, s.harness, s.course, s.belt, s.spent], sustain: [u.store, u.horn], treats: [y.melon, y.soda, y.carrot, y.corn], feed: f.carry, breed: g.breed().holdColor, bounty: [g.bounty().color, g.bounty().kind, g.bounty().pay], office: [g.office().fuel, g.office().shrap], harv: [q.debris, q.queue, q.phase === 0], elder: [e.on && e.phase >= 4] };
      };
      const a = Object.assign(take(), { own: own() });
      const raw = JSON.stringify(Object.assign({}, a, { savedAt: Date.now() }));
      localStorage.setItem(KEY, raw);
      window.__game.continueRun();
      const after = own();
      return [a, Object.assign(take(), { own: after })];
    }, KEY);
    n++;
    const out = [];
    apart(a, b, 'save', out);
    for (const o of out) { const at = o.split(':')[0].replace(/\.\d+/g, '.#'); found[at] = found[at] || { n: 0, eg: o }; found[at].n++; }
  }
  const keys = Object.keys(found);
  check(`round trip: ${n} saves loaded and saved again are the same`, keys.length === 0, keys.slice(0, 12).map((k) => `${found[k].eg} (x${found[k].n})`).join(' | '));
}

// Every value in an object, as a path.
function leaves(o, at, out) {
  for (const k of Object.keys(o)) {
    const p = at.concat(k);
    out.push(p);
    if (o[k] && typeof o[k] === 'object') leaves(o[k], p, out);
  }
  return out;
}
async function bad(page, errors) {
  const all = leaves(RICH, [], []).filter((p) => p[0] !== 'v');
  const BAD = [null, 'x', -1, -1e9, 1e9, 1.5, true, {}, [], [null], 'DROP', 99];
  const fails = {};
  let n = 0;
  // Every place in the save, each with several wrong values.
  for (const p of all) {
    for (const v of [pickOf(BAD), pickOf(BAD), pickOf(BAD)].slice(0, times > 1 ? 3 : 2)) {
      const save = JSON.parse(JSON.stringify(RICH));
      let o = save;
      for (const k of p.slice(0, -1)) o = o[k];
      if (v === 'DROP') delete o[p[p.length - 1]]; else o[p[p.length - 1]] = v;
      const [x, z] = pickOf(SPOTS);
      if (p[0] !== 'x' && p[0] !== 'z') { save.x = x; save.z = z; }
      errors.length = 0;
      await page.evaluate((save) => { window.__game.botOff(); localStorage.setItem('prismatic-rancher.save', JSON.stringify(save)); window.__game.continueRun(); window.__game.fast(2); }, save);
      await page.waitForTimeout(400);
      const w = errors.concat(await page.evaluate(wrong));
      n++;
      if (w.length) {
        const name = p.map((k) => (/^\d+$/.test(k) ? '#' : k)).join('.');
        (fails[name] = fails[name] || []).push(`${p.join('.')} = ${JSON.stringify(v)}: ${w[0]}`);
        // A broken page would hide the next one.
        await page.reload();
        await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 30000 });
      }
    }
  }
  const names = Object.keys(fails);
  check(`bad saves: ${n} broken saves load without harm`, names.length === 0, `${names.length} places: ` + names.slice(0, 14).map((k) => fails[k][0]).join(' | '));
}

async function monkey(page, errors, touch) {
  const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyE', 'KeyQ', 'KeyR', 'KeyG', 'KeyT', 'KeyH', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Escape', 'KeyP', 'ArrowLeft', 'ArrowUp', 'Tab', 'Enter', 'ControlLeft'];
  const fails = [];
  let acts = 0;
  for (let run = 0; run < 40 * times; run++) {
    const [x, z] = SPOTS[run % SPOTS.length];
    errors.length = 0;
    await page.evaluate(([save, x, z]) => { localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign(save, { x, z }))); window.__game.botOff(); window.__game.continueRun(); window.__game.fast(2); }, [JSON.parse(JSON.stringify(RICH)), x, z]);
    const log = [];
    for (let k = 0; k < 12; k++) {
      const acts12 = [];
      for (let j = 0; j < 10; j++) {
        const r = rnd();
        acts12.push(r < 0.45 ? ['key', pickOf(KEYS), rnd() < 0.6] : r < 0.9 ? ['ptr', rnd(), rnd(), pickOf(['down', 'down', 'move', 'up', 'cancel', 'click']), Math.floor(rnd() * 3)] : r < 0.94 ? ['blur'] : r < 0.97 ? ['size'] : ['hide']);
      }
      acts += 10;
      log.push(...acts12);
      await page.evaluate(([list, touch]) => {
        for (const a of list) {
          if (a[0] === 'key') window.dispatchEvent(new KeyboardEvent(a[2] ? 'keydown' : 'keyup', { code: a[1], key: a[1], bubbles: true, cancelable: true }));
          else if (a[0] === 'ptr') {
            const cx = a[1] * innerWidth; const cy = a[2] * innerHeight;
            const e = document.elementFromPoint(cx, cy) || document.body;
            if (a[3] === 'click') { if (e.id !== 'btnNew') e.click(); continue; }
            const to = a[3] === 'up' || a[3] === 'cancel' ? window : e;
            to.dispatchEvent(new PointerEvent('pointer' + a[3], { clientX: cx, clientY: cy, pointerId: touch ? 10 + a[4] : 1, pointerType: touch ? 'touch' : 'mouse', button: 0, bubbles: true, cancelable: true }));
          } else if (a[0] === 'blur') window.dispatchEvent(new Event('blur'));
          else if (a[0] === 'size') window.dispatchEvent(new Event('resize'));
          else { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }
        }
      }, [acts12, touch]);
      await page.waitForTimeout(150);
      // Out of a menu again, as a player would come.
      await page.evaluate(() => { const g = window.__game; const c = (id) => document.getElementById(id).click(); if (g.scene() === 'pause') c('btnResume'); else if (g.scene() === 'title') c('btnPlay'); else if (g.scene() === 'ending') g.closeEnding(); });
    }
    await page.waitForTimeout(400);
    const w = errors.concat(await page.evaluate(wrong));
    if (w.length) {
      fails.push(`at ${x},${z} (run ${run}): ${w.join('; ')} after ${JSON.stringify(log.slice(-4))}`);
      await page.reload();
      await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 30000 });
    }
  }
  check(`monkey, ${touch ? 'touch' : 'mouse and keys'}: ${acts} random acts do no harm`, fails.length === 0, `${fails.length} runs: ` + fails.slice(0, 4).join(' | '));
}

async function old(page, errors) {
  const fails = [];
  for (let v = 1; v < SAVE_V; v++) {
    errors.length = 0;
    await page.evaluate(([save, v]) => { localStorage.setItem('prismatic-rancher.save', JSON.stringify(Object.assign(save, { v }))); window.__game.botOff(); window.__game.continueRun(); window.__game.fast(4); }, [JSON.parse(JSON.stringify(RICH)), v]);
    await page.waitForTimeout(800);
    const w = errors.concat(await page.evaluate(wrong));
    if (w.length) fails.push(`v${v}: ${w[0]}`);
  }
  check(`old saves: versions 1 to ${SAVE_V - 1} load without harm`, fails.length === 0, fails.slice(0, 6).join(' | '));
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (opt) => {
    const page = await (await browser.newContext(opt)).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push('page error: ' + e.message));
    await page.goto('file://' + file + '?test&tier=low');
    await page.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 30000 });
    return [page, errors];
  };
  const [page, errors] = await open({ viewport: { width: 960, height: 540 } });
  console.log('seed ' + seed0);
  if (only.includes('old')) await old(page, errors);
  if (only.includes('trip')) await trip(page);
  if (only.includes('bad')) await bad(page, errors);
  if (only.includes('monkey')) {
    await monkey(page, errors, false);
    const [p2, e2] = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await monkey(p2, e2, true);
  }
  await browser.close();
  const n = results.filter((r) => !r).length;
  console.log(`RESULT fuzz ${n ? 'FAIL' : 'PASS'}  ${results.length - n} of ${results.length}`);
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
