// Speed ladder (real graphics chip): where long and slow frames come from. Round after round in one
// browser, 6 s to settle and 20 s timed each: an empty page (a canvas cleared each frame) opened for
// this round, one with 30 draws open the whole time, that one also writing 12 buffers a frame, the game standing at the barn, the game's heaviest scene on a page that has been
// open the whole time, and that scene on a page opened for this round. Prints frames a second, p95,
// the worst frame and how many frames took over 50 and 100 ms; then each long game frame by part
// (logic, drawing calls, the rest). A measurement, not a gate.
// Usage: node tools/perf-ladder.cjs dist/index.html [rounds=5] [--vsync] (--vsync: as a player has it)
const path = require('path');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const file = path.resolve(process.argv[2] || 'dist/index.html');
const rounds = +process.argv[3] || 5;
const vsync = process.argv.includes('--vsync');
const mac = process.platform === 'darwin';
const ARGS = mac ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', ...(vsync ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit'])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const total = {};
const out = (name, f) => {
  f.sort((a, b) => a - b);
  const n = f.length;
  const t = total[name] || (total[name] = { n: 0, sum: 0, over50: 0, over100: 0, worst: [], p95: [] });
  const over = (ms) => f.filter((x) => x > ms).length;
  const sum = f.reduce((a, b) => a + b, 0);
  t.n += n; t.sum += sum; t.over50 += over(50); t.over100 += over(100); t.worst.push(Math.round(f[n - 1])); t.p95.push(f[Math.floor(n * 0.95)]);
  console.log(`${name.padEnd(12)} fps ${(1000 * n / sum).toFixed(0)} p50 ${f[n >> 1].toFixed(1)} p95 ${f[Math.floor(n * 0.95)].toFixed(1)} worst ${f[n - 1].toFixed(0)} over50 ${over(50)} over100 ${over(100)}`);
};
// Frame times of 20 s after 6 s, read inside the page.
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
// up: buffers written anew each frame, as the game's pools were before R3 (12 of 768 bytes).
async function blankPage(browser, draws, up) {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await p.evaluate(([draws, up]) => {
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
    const bufs = [];
    const data = new Float32Array(192);
    for (let k = 0; k < up; k++) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(k, 1); bufs.push(b); }
    const f = () => {
      requestAnimationFrame(f);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const b of bufs) { data[0] = performance.now(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); }
      for (let k = 0; k < draws; k++) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    f();
  }, [draws, up]);
  return p;
}
async function blank(browser) {
  const p = await blankPage(browser, 0, 0);
  out('empty fresh', await p.evaluate(timed));
  await p.close();
}
async function again(p, name) {
  await p.bringToFront();
  out(name, await p.evaluate(timed));
}
async function game(p, name, x, z, mode) {
  await p.bringToFront();
  await p.evaluate(([x, z, m]) => {
    localStorage.setItem('prismatic-rancher.save', JSON.stringify({ v: 1, x, z, savedAt: 0 }));
    window.__game.continueRun();
    window.__game.autoBot(m);
  }, [x, z, mode]);
  const before = await p.evaluate(() => window.__game.longFrames().length);
  out(name, await p.evaluate(timed));
  for (const l of (await p.evaluate(() => window.__game.longFrames())).slice(before)) console.log(`   long ${l.ms} ms: ours ${l.js} (logic ${l.step} in ${l.steps} steps, drawing ${l.render}) ${l.timed ? '' : 'settling '}${l.before}`);
}
async function open(browser) {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await p.goto('file://' + file + '?test&perf=1&tier=medium');
  await p.waitForFunction(() => window.__game && window.__game.scene() === 'title', null, { timeout: 60000 });
  return p;
}
(async () => {
  const browser = await chromium.launch({ executablePath: mac ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome', headless: !mac, args: ARGS });
  const old = await open(browser);
  const emptyOld = await blankPage(browser, 30, 0);
  const uploadOld = await blankPage(browser, 30, 12);
  console.log(`ladder ${vsync ? 'vsync on (as a player has it)' : 'uncapped'}`);
  for (let r = 1; r <= rounds; r++) {
    console.log('-- round ' + r);
    await blank(browser);
    await again(emptyOld, 'empty old');
    await again(uploadOld, 'upload old');
    await game(old, 'barn old', 0, 9, 'off');
    await game(old, 'heavy old', 160, 0, 'hunt');
    const fresh = await open(browser);
    await game(fresh, 'heavy fresh', 160, 0, 'hunt');
    await fresh.close();
  }
  await browser.close();
  console.log('-- all rounds');
  for (const [k, t] of Object.entries(total)) console.log(`TOTAL ${k.padEnd(12)} fps ${(1000 * t.n / t.sum).toFixed(0)} p95 ${t.p95.map((x) => x.toFixed(0)).join('/')} worst ${t.worst.join('/')} over50 ${t.over50} over100 ${t.over100} in ${(t.sum / 1000).toFixed(0)} s`);
  console.log('RESULT ladder DONE');
})().catch((e) => { console.error('runner error: ' + e.message); process.exit(2); });
