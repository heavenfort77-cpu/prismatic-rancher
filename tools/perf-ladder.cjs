// Speed ladder (real graphics chip): does a page slow down as it ages, and is that the game? One
// page at a time in its own browser (two open at once share the chip and spoil the reading), uncapped,
// 8 windows of 6 s to settle and 20 s timed:
//   barn   the game at the barn, one page the whole time
//   new    the same, the browser opened anew for each window
//   empty  a page with 30 plain draws a frame, one page the whole time
//   noperf, noquery, nomap, nodraw   the barn with the meter, its graphics timer, the minimap or every draw off
// With --vsync, then 4 windows of each of barn and empty at the screen's own rate, as a player has it.
// Prints a line a window, long frames split by part. A measurement, not a gate.
// Usage: node tools/perf-ladder.cjs dist/index.html barn|new|empty
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const file = path.resolve(process.argv[2] || 'dist/index.html');
const mode = process.argv[3] || 'barn';
const mac = process.platform === 'darwin';
const start = (vsync) => chromium.launch({
  executablePath: mac ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome', headless: !mac,
  args: mac ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', ...(vsync ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit'])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const timed = () => new Promise((done) => {
  const t = [];
  let last = 0;
  let t0 = 0;
  const f = (now) => {
    if (!t0) t0 = now;
    if (last && now - t0 > 6000) t.push(now - last);
    last = now;
    if (now - t0 < 26000) requestAnimationFrame(f);
    else done(t);
  };
  requestAnimationFrame(f);
});
async function open(browser, kind) {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  if (kind === 'empty') {
    await p.evaluate(() => {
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
    });
    return p;
  }
  // One thing off at a time, to name what slows with age.
  if (kind === 'noquery') await p.addInitScript(() => { const C = WebGL2RenderingContext.prototype; C.beginQuery = C.endQuery = () => {}; });
  if (kind === 'nomap') await p.addInitScript(() => { const C = CanvasRenderingContext2D.prototype; for (const k of ['fill', 'stroke', 'fillRect', 'clearRect', 'drawImage', 'arc', 'fillText', 'beginPath', 'rect']) C[k] = () => {}; });
  if (kind === 'nodraw') await p.addInitScript(() => { const C = WebGL2RenderingContext.prototype; C.drawElements = C.drawElementsInstanced = C.drawArrays = C.drawArraysInstanced = () => {}; });
  await p.goto('file://' + file + '?test&tier=medium' + (kind === 'noperf' ? '' : '&perf=1'));
  await p.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 60000 });
  await p.evaluate(() => { localStorage.clear(); window.__game.newRun(); window.__game.skipGuide(); });
  return p;
}
async function window_(p, name) {
  const before = await p.evaluate(() => (window.__game ? window.__game.longFrames().length : 0));
  const f = (await p.evaluate(timed)).sort((a, b) => a - b);
  const n = f.length;
  const longs = await p.evaluate((k) => (window.__game ? window.__game.longFrames().slice(k) : []), before);
  console.log(`LINE ${name.padEnd(16)} fps ${(1000 * n / f.reduce((a, b) => a + b, 0)).toFixed(0)} p95 ${f[Math.floor(n * 0.95)].toFixed(1)} worst ${f[n - 1].toFixed(0)} over100 ${f.filter((x) => x > 100).length}${longs.length ? ' [' + longs.map((l) => `${l.ms}: logic ${l.step} drawing ${l.render}`).join('; ') + ']' : ''}`);
}
(async () => {
  let b = await start(false);
  let p = await open(b, mode);
  for (let k = 1; k <= 8; k++) {
    if (mode === 'new' && k > 1) { await b.close(); b = await start(false); p = await open(b, mode); }
    await window_(p, `${mode} ${k}`);
  }
  await b.close();
  if (process.argv.includes('--vsync')) {
    b = await start(true);
    for (const kind of ['barn', 'empty']) {
      p = await open(b, kind);
      for (let k = 1; k <= 4; k++) await window_(p, `vsync ${kind} ${k}`);
      await p.close();
    }
    await b.close();
  }
  console.log('RESULT ladder DONE');
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
