// Names what a long frame is: the game and an empty page measured turn about in one browser at the
// screen's own rate, with independent witnesses. Windows of 6 s to settle and 20 s timed, in the
// order empty, barn, bog, bog, barn, empty, so neither is always first.
// Witnesses of a freeze, each a 5 ms timer noting its own gaps: another process (outside Chrome),
// a worker in the page, the page's main thread. All stuck at once: the whole machine stopped.
// Usage: node tools/perf-pair.cjs dist/index.html [--rounds=3]
const path = require('path');
const { fork } = require('child_process');
const GAP = 40;
if (process.argv[2] === 'beat') {
  let last = Date.now();
  setInterval(() => { const n = Date.now(); if (n - last > GAP) process.send([last, n]); last = n; }, 5);
} else main().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });

async function main() {
  const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
  const file = path.resolve(process.argv[2] || 'dist/index.html');
  const rounds = Number((process.argv.find((a) => a.startsWith('--rounds=')) || '=3').split('=')[1]);
  const mac = process.platform === 'darwin';
  const beats = [];
  const child = fork(__filename, ['beat']);
  child.on('message', (m) => beats.push(m));
  const b = await chromium.launch({
    executablePath: mac ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome', headless: !mac,
    args: mac ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  // A page that is not being measured is held: its frames wait.
  await ctx.addInitScript((GAP) => {
    const raf = window.requestAnimationFrame.bind(window);
    window.__raf = raf;
    let held = false;
    let q = [];
    window.requestAnimationFrame = (f) => { if (held) { q.push(f); return 0; } return raf(f); };
    window.__hold = (on) => { held = on; if (!on) { const w = q; q = []; w.forEach((f) => raf(f)); } };
    window.__main = [];
    let last = Date.now();
    setInterval(() => { const n = Date.now(); if (n - last > GAP) window.__main.push([last, n]); last = n; }, 5);
    window.__work = [];
    const src = `let l=Date.now();setInterval(()=>{const n=Date.now();if(n-l>${GAP})postMessage([l,n]);l=n;},5);`;
    const w = new Worker(URL.createObjectURL(new Blob([src])));
    w.onmessage = (e) => window.__work.push(e.data);
  }, GAP);
  const game = await ctx.newPage();
  await game.goto('file://' + file + '?test&tier=medium&perf=1');
  await game.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 60000 });
  await game.evaluate(() => window.__hold(true));
  const empty = await ctx.newPage();
  await empty.goto('file://' + path.join(__dirname, 'ci-faults.txt'));
  await empty.evaluate(() => {
    document.body.textContent = '';
    const c = document.createElement('canvas');
    c.width = innerWidth;
    c.height = innerHeight;
    document.body.appendChild(c);
    const gl = c.getContext('webgl2');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*0.4-0.2;gl_Position=vec4(p,0.0,1.0);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;out vec4 o;void main(){o=vec4(0.5);}'));
    gl.linkProgram(pr);
    gl.useProgram(pr);
    gl.bindVertexArray(gl.createVertexArray());
    const f = () => { requestAnimationFrame(f); gl.clear(gl.COLOR_BUFFER_BIT); for (let k = 0; k < 30; k++) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    f();
    window.__hold(true);
  });
  const timed = () => new Promise((done) => {
    const t = [];
    const long = [];
    let last = 0;
    let t0 = 0;
    const f = (now) => {
      if (!t0) t0 = now;
      if (last && now - t0 > 6000) { t.push(now - last); if (now - last > 100) long.push([performance.timeOrigin + last, performance.timeOrigin + now]); }
      last = now;
      if (now - t0 < 26000) window.__raf(f); else done({ t, long });
    };
    window.__raf(f);
  });
  const total = {};
  const over = (list, a, z) => Math.round(list.reduce((s, x) => s + Math.max(0, Math.min(x[1], z) - Math.max(x[0], a)), 0));
  for (let r = 1; r <= rounds; r++) for (const kind of ['empty', 'barn', 'bog', 'bog', 'barn', 'empty']) {
    const p = kind === 'empty' ? empty : game;
    await p.bringToFront();
    if (kind !== 'empty') await p.evaluate(([x, z, m]) => {
      localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: 1, x, z, savedAt: 0 }));
      window.__game.continueRun();
      window.__game.autoBot(m);
    }, kind === 'bog' ? [160, 0, 'hunt'] : [0, 9, 'off']);
    const j0 = kind === 'empty' ? 0 : await p.evaluate(() => window.__game.longFrames().length);
    await p.evaluate(() => window.__hold(false));
    const m = await p.evaluate(timed);
    await p.evaluate(() => window.__hold(true));
    await new Promise((s) => setTimeout(s, 100));
    const main = await p.evaluate(() => window.__main.splice(0));
    const work = await p.evaluate(() => window.__work.splice(0));
    const js = kind === 'empty' ? [] : await p.evaluate((k) => window.__game.longFrames().slice(k).filter((l) => l.timed), j0);
    const f = m.t.sort((x, y) => x - y);
    const n = f.length;
    const T = total[kind] = total[kind] || { s: 0, long: 0 };
    T.s += f.reduce((x, y) => x + y, 0) / 1000;
    T.long += m.long.length;
    console.log(`LINE ${r} ${kind.padEnd(6)} fps ${(1000 * n / f.reduce((x, y) => x + y, 0)).toFixed(1)} p95 ${f[Math.floor(n * 0.95)].toFixed(1)} worst ${f[n - 1].toFixed(0)} long ${m.long.length}`);
    for (const [a, z] of m.long) {
      const near = js.filter((l) => Math.abs(l.ms - (z - a)) < 3)[0];
      console.log(`FREEZE ${kind} ${Math.round(z - a)} ms: stuck meanwhile: other process ${over(beats, a, z)}, worker ${over(work, a, z)}, main thread ${over(main, a, z)}; our code ${near ? `${near.js} (drawing ${near.render}) after ${near.before}` : 'n/a'}`);
    }
    const bt = beats.filter((x) => x[1] - x[0] > 100).length;
    if (bt) console.log(`BEAT other process stopped over 100 ms ${bt} times so far, worst ${Math.max(...beats.map((x) => x[1] - x[0]))}`);
  }
  for (const k in total) console.log(`TOTAL ${k} ${total[k].long} long frames in ${total[k].s.toFixed(0)} s`);
  console.log('RESULT pair DONE');
  child.kill();
  await b.close();
}
