// Bridge from https://github.com/quantumwhisker/playtesting-toolkit (MIT) to the game: the toolkit
// speaks JSON lines over TCP (its docs/CONTRACT.md), the game runs in a headless browser. Player
// view only: no test hooks, no inner names; a picture with the pointer drawn on it, and the text on
// screen. Game time moves only in a step. Keys and buttons may be tapped: Space*8 is eight presses
// over the step; WheelUp and WheelDown turn the mouse wheel.
// The toolkit starts this file (playtest.json); PLAYTEST_PORT says where to call.
const net = require('net');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const { chromium } = require(path.join(ROOT, 'node_modules', 'playwright-core'));
const W = 1280;
const H = 720;
const FPS = 60;

// The page's frames come from the bridge: each moves its clock on 1/60 s, drawn only when asked.
function inPage() {
  let queue = [];
  let id = 0;
  let clock = performance.now();
  let drawing = true;
  performance.now = () => clock;
  window.requestAnimationFrame = (f) => { queue.push([++id, f]); return id; };
  window.cancelAnimationFrame = (k) => { queue = queue.filter((q) => q[0] !== k); };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear']) {
      const real = C.prototype[n];
      if (real) C.prototype[n] = function (...a) { if (drawing) real.apply(this, a); };
    }
  }
  window.__bridge = {
    run: async (n) => {
      for (let k = 0; k < n; k++) {
        clock += 1000 / 60;
        drawing = k === n - 1;
        const run = queue;
        queue = [];
        for (const q of run) q[1](clock);
        await null;
      }
    },
    pointer: (x, y) => {
      let p = document.getElementById('__pointer');
      if (!p) {
        p = document.createElement('div');
        p.id = '__pointer';
        p.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;width:26px;height:26px';
        document.documentElement.appendChild(p);
      }
      const under = document.elementFromPoint(x, y);
      const aim = under && /url|crosshair/.test(getComputedStyle(under).cursor);
      p.innerHTML = aim
        ? '<svg width="32" height="32" fill="none"><g stroke="#241a2b" stroke-width="5"><circle cx="16" cy="16" r="9"/><path d="M16 2v6M16 24v6M2 16h6M24 16h6"/></g><g stroke="#ffe27a" stroke-width="2"><circle cx="16" cy="16" r="9"/><path d="M16 2v6M16 24v6M2 16h6M24 16h6"/></g></svg>'
        : '<svg width="20" height="26"><path d="M2 2v18l5-4 4 8 4-2-4-8h7z" fill="#fff" stroke="#000" stroke-width="2"/></svg>';
      p.style.left = (aim ? x - 16 : x) + 'px';
      p.style.top = (aim ? y - 16 : y) + 'px';
    },
    words: () => {
      const out = [];
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const r = document.createRange();
      while (walk.nextNode()) {
        const n = walk.currentNode;
        const s = n.textContent.trim();
        const e = n.parentElement;
        if (!s || !e || /^(SCRIPT|STYLE|TITLE)$/.test(e.tagName) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        r.selectNodeContents(n);
        const q = r.getBoundingClientRect();
        if (q.width < 2 || q.right < 0 || q.left > innerWidth || q.bottom < 0 || q.top > innerHeight) continue;
        out.push(...s.split('\n'));
      }
      return out;
    },
  };
}

let page = null;
let tick = 0;
let mx = W / 2;
let my = H / 2;
const run = async (n) => {
  if (n < 1) return;
  await page.evaluate((k) => window.__bridge.run(k), n);
  tick += n;
};
async function shot(file, opt) {
  await page.evaluate(([x, y]) => window.__bridge.pointer(x, y), [mx, my]);
  await page.screenshot(Object.assign({ path: file }, opt || {}));
}
const named = (list) => (list || []).map((s) => { const [k, n] = s.split('*'); return { k: k === 'space' ? 'Space' : k, n: Math.max(0, Number(n) || 0) }; });

async function step(frames, physical, film) {
  const keys = named(physical.keys);
  const buttons = named(physical.mouse_buttons);
  const wheel = keys.filter((x) => /^Wheel/.test(x.k));
  const held = keys.filter((x) => !x.n && !/^Wheel/.test(x.k));
  const taps = keys.filter((x) => x.n && !/^Wheel/.test(x.k)).map((x) => ({ n: x.n, down: () => page.keyboard.down(x.k), up: () => page.keyboard.up(x.k) }));
  const heldB = buttons.filter((x) => !x.n);
  for (const x of buttons.filter((b) => b.n)) taps.push({ n: x.n, down: () => page.mouse.down({ button: x.k }), up: () => page.mouse.up({ button: x.k }) });
  if (physical.mouse) {
    mx = Math.max(0, Math.min(W - 1, mx + physical.mouse[0]));
    my = Math.max(0, Math.min(H - 1, my + physical.mouse[1]));
    await page.mouse.move(mx, my, { steps: 4 });
  }
  for (const w of wheel) await page.mouse.wheel(0, (w.k === 'WheelUp' ? -1 : 1) * 200 * Math.max(1, w.n));
  for (const x of held) await page.keyboard.down(x.k);
  for (const x of heldB) await page.mouse.down({ button: x.k });
  // What happens at which frame: a tap goes down and comes up 2 frames later.
  const at = new Map();
  const put = (f, fn) => at.set(f, [...(at.get(f) || []), fn]);
  for (const t of taps) {
    for (let i = 0; i < t.n; i++) {
      const f = Math.floor((i * frames) / t.n);
      put(f, t.down);
      put(Math.min(frames, f + 2), t.up);
    }
  }
  const pics = [];
  const count = film ? Math.min(film.count, frames) : 0;
  for (let i = 1; i <= count; i++) put(Math.round((i * frames) / count), async () => { const f = `${film.path}.${i}.jpg`; await shot(f, { type: 'jpeg', quality: 85 }); pics.push(f); });
  let done = 0;
  for (const f of [...at.keys(), frames].sort((a, b) => a - b).filter((v, i, l) => l.indexOf(v) === i)) {
    await run(f - done);
    done = f;
    for (const fn of at.get(f) || []) await fn();
  }
  for (const x of held) await page.keyboard.up(x.k);
  for (const x of heldB) await page.mouse.up({ button: x.k });
  if (film) spawnSync('python3', ['-I', path.join(__dirname, 'film.py'), film.path, ...pics]);
}

async function state() {
  return { tick, ms: 0, events: [], screen: await page.evaluate(() => window.__bridge.words()) };
}

async function open() {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-sandbox'] });
  page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
  page.on('pageerror', (e) => process.stderr.write('page error: ' + e.message + '\n'));
  await page.addInitScript(inPage);
  return browser;
}

async function main() {
  const browser = await open();
  const sock = net.connect(Number(process.env.PLAYTEST_PORT), '127.0.0.1');
  const send = (o) => sock.write(JSON.stringify(o) + '\n');
  send({ msg: 'hello', contract: '0.2', game: 'Rainbow Rancher', version: 'itch', commit: 'unknown', tick_rate: FPS, actions: [], stages: ['start'], pilots: [], facets: ['screen'], draws: true, teleport: false, log: null, devices: ['keyboard'] });
  const answer = async (m) => {
    if (m.msg === 'reset') {
      await page.goto('file://' + path.join(ROOT, 'dist', 'index.html'));
      await page.mouse.move(mx, my);
      // The pages of the game load by the wall clock; its frames by ours.
      for (let i = 0; i < 80; i++) {
        await page.evaluate(() => window.__bridge.run(6));
        await page.waitForTimeout(100);
      }
      tick = 0;
      return { state: await state() };
    }
    if (m.msg === 'step') {
      await step(m.frames, (m.input && m.input.physical) || {}, m.film);
      return Object.assign({ state: await state() }, m.film ? { film: m.film.path } : {});
    }
    if (m.msg === 'state') return { state: await state() };
    if (m.msg === 'shot') { await shot(m.path); return { path: m.path }; }
    throw new Error('not here: ' + m.msg);
  };
  let chain = Promise.resolve();
  let buf = '';
  sock.on('data', (d) => {
    buf += d;
    for (let i = buf.indexOf('\n'); i >= 0; i = buf.indexOf('\n')) {
      const m = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      chain = chain.then(async () => {
        if (m.msg === 'quit') { send({ id: m.id, ok: true }); await browser.close(); process.exit(0); }
        try {
          send(Object.assign({ id: m.id, ok: true }, await answer(m)));
        } catch (e) {
          send({ id: m.id, ok: false, error: e.message });
        }
      });
    }
  });
  sock.on('close', () => process.exit(0));
}
main().catch((e) => { process.stderr.write(e.stack + '\n'); process.exit(1); });
