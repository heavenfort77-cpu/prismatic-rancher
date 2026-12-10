// Fast mode for the logic checks (owner 2026-12-10). Test runner only: the game's code is not
// touched. Loaded before a check with `node -r ./tools/fast.cjs tools/check-x.cjs ...` (or through
// NODE_OPTIONS, so mutate.cjs passes it on). What it does to every page a check opens:
// - The page's frames come from the runner, not the screen: each frame moves the page's clock on
//   exactly 1/60 s, and many run in one go. Between waits the game stands still, but for one frame
//   after each page call (as at normal speed, where the next call finds a later frame).
// - Nothing is drawn: WebGL draw calls return at once.
// - Waits (until, waitForTimeout, waitForFunction) run frames instead of real time, and their time
//   caps count the page's clock. No check's conditions or expected values change.
// Frame-rate and visual checks always run at normal speed (NORMAL below).
const path = require('path');

const NORMAL = ['check-layout.cjs', 'check-minimap.cjs', 'check-runtime.cjs', 'check-music.cjs', 'check-title.cjs', 'check-cull.cjs', 'check-controls.cjs', 'bot-perf.cjs', 'econ-run.cjs', 'heap-ladder.cjs'];
const FRAME_MS = 1000 / 60;
// Frames run in one call into the page before it answers.
const BATCH = 240;
const me = path.basename(process.argv[1] || '');

function inPage(frameMs) {
  let queue = [];
  let id = 0;
  let clock = performance.now();
  let auto = 0;
  performance.now = () => clock;
  window.requestAnimationFrame = (f) => { queue.push([++id, f]); return id; };
  window.cancelAnimationFrame = (k) => { queue = queue.filter((q) => q[0] !== k); };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear']) if (C.prototype[n]) C.prototype[n] = () => {};
  }
  const frame = () => {
    clock += frameMs;
    const run = queue;
    queue = [];
    for (const q of run) q[1](clock);
  };
  const ch = new MessageChannel();
  ch.port1.onmessage = () => {
    if (auto <= 0) return;
    frame();
    ch.port2.postMessage(0);
  };
  window.__fast = {
    // Each frame lets the page's own watchers (MutationObserver) run before the next.
    run: async (n) => {
      for (let k = 0; k < n; k++) {
        frame();
        await null;
      }
    },
    // Runs up to n frames until the condition holds; true as soon as it does.
    until: async (src, arg, n) => {
      const f = (0, eval)('(' + src + ')');
      for (let k = 0; k < n; k++) {
        if (f(arg)) return true;
        frame();
        await null;
      }
      return !!f(arg);
    },
    // Frames run by themselves while a page call waits for them (it returned a promise).
    auto: (d) => {
      auto += d;
      if (d > 0 && auto === 1) ch.port2.postMessage(0);
    },
  };
}

async function fastPage(page) {
  await page.addInitScript(inPage, FRAME_MS);
  const ev = page.evaluate.bind(page);
  page.evaluate = (fn, arg) => {
    const src = typeof fn === 'function' ? fn.toString() : '';
    if (!src) return ev(fn, arg);
    // One frame passes after a page call, as it does between two calls at normal speed.
    if (!/Promise|async|requestAnimationFrame/.test(src)) return ev(([s, a]) => {
      const r = (0, eval)('(' + s + ')')(a);
      return window.__fast.run(1).then(() => r);
    }, [src, arg]);
    return ev(async ([s, a]) => {
      window.__fast.auto(1);
      try {
        return await (0, eval)('(' + s + ')')(a);
      } finally {
        window.__fast.auto(-1);
      }
    }, [src, arg]);
  };
  page.waitForTimeout = (ms) => ev((n) => window.__fast.run(n), Math.max(1, Math.round(ms / FRAME_MS)));
  page.fastUntil = async (cond, arg, capMs) => {
    const src = cond.toString();
    for (let left = Math.ceil(capMs / FRAME_MS); left > 0; left -= BATCH) {
      if (await ev(([s, a, n]) => window.__fast.until(s, a, n), [src, arg, Math.min(BATCH, left)])) return true;
    }
    return false;
  };
  page.waitForFunction = async (cond, arg, opt) => {
    if (await page.fastUntil(cond, arg, (opt && opt.timeout) || 30000)) return;
    throw new Error('waitForFunction timed out');
  };
  return page;
}

if (/^check-.*\.cjs$/.test(me) && !NORMAL.includes(me)) {
  const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
  const launch = chromium.launch.bind(chromium);
  chromium.launch = async (opt) => {
    const browser = await launch(opt);
    const wrap = (o) => {
      const np = o.newPage.bind(o);
      o.newPage = async (a) => fastPage(await np(a));
    };
    wrap(browser);
    const nc = browser.newContext.bind(browser);
    browser.newContext = async (a) => {
      const c = await nc(a);
      wrap(c);
      return c;
    };
    return browser;
  };
}
