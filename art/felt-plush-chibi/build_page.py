"""Build the single-file three.js lighting test page from the atlases.
Run: python3 -I build_page.py out OUT.html [three_url]
"""
import sys, base64, json

out, dst = sys.argv[1], sys.argv[2]
three_url = sys.argv[3] if len(sys.argv) > 3 else "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js"
RAMPS = json.load(open(f"{out}/ramps.json"))

def b64(name):
    return "data:image/png;base64," + base64.b64encode(open(f"{out}/atlas_{name}.png", "rb").read()).decode()

PAGE = r"""<!DOCTYPE html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>Plush unicorn lighting test</title>
<link rel="icon" href="data:,">
<style>
html,body{margin:0;height:100%;background:#2b3029;overflow:hidden;font:13px system-ui,sans-serif;color:#eee}
canvas{display:block;image-rendering:pixelated;touch-action:none}
#ui{position:fixed;left:0;right:0;bottom:0;display:flex;gap:8px;padding:8px;justify-content:center;flex-wrap:wrap}
#ui button{min-width:44px;min-height:44px;padding:0 12px;border:0;border-radius:8px;background:#4a5246;color:#fff;font-size:14px}
#ui button.on{background:#b9799e}
#info{position:fixed;top:6px;left:8px;right:8px;font-size:12px;opacity:.85;pointer-events:none}
</style></head><body>
<div id="info"></div>
<div id="ui">
<button data-m="0">Phone: baked</button>
<button data-m="1" class="on">Desktop: palette-ramp</button>
<button data-m="2">Smooth (compare)</button>
<button id="auto" class="on">Lamp: auto</button>
</div>
<script type="importmap">{"imports":{"three":"__THREE__"}}</script>
<script type="module">
import * as THREE from 'three';
const CONFIG = {
  // lamp height toward the viewer in sprite pixels (negative = toward viewer, as in plush_unicorn.py)
  lampW: -18,
  // ambient added to N.L
  ambient: 0.10,
  // band thresholds: hi, base, shadow (below = deep)
  bands: [0.70, 0.12, -0.32],
  // lamp orbit speed in radians per second
  orbit: 0.9,
  // pixel ratio cap (rule 31)
  maxDpr: 1.25,
  // grid cell size in sprite pixels
  cell: 72,
};
const ATLAS = __ATLAS__;
const RAMPS = __RAMPS__;
const DIRS = ['E','SE','S','SW','W','NW','N','NE'];
const MODES = ['Phone: baked bands (lamp ignored)', 'Desktop: palette-ramp', 'Smooth light (compare)'];
const info = document.getElementById('info');
const renderer = new THREE.WebGLRenderer({antialias:false});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr));
document.body.prepend(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); info.textContent = 'Graphics context lost, waiting to restore'; });
renderer.domElement.addEventListener('webglcontextrestored', () => { lastInfo = ''; });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x3a4036);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 100);
const loader = new THREE.TextureLoader();
function tex(url){ const t = loader.load(url); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; }
const tB = tex(ATLAS.baked), tN = tex(ATLAS.normal), tM = tex(ATLAS.matfix);
const NM = RAMPS.length;
const rampData = new Uint8Array(4 * NM * 4);
RAMPS.forEach((ramp, m) => ramp.forEach((h, k) => { const i = (m * 4 + k) * 4; rampData[i] = parseInt(h.slice(1,3),16); rampData[i+1] = parseInt(h.slice(3,5),16); rampData[i+2] = parseInt(h.slice(5,7),16); rampData[i+3] = 255; }));
const tR = new THREE.DataTexture(rampData, 4, NM, THREE.RGBAFormat);
tR.magFilter = THREE.NearestFilter; tR.minFilter = THREE.NearestFilter; tR.needsUpdate = true;
const shared = { uLight: {value: new THREE.Vector3(0, 0, CONFIG.lampW)}, uMode: {value: 1}, uAmb: {value: CONFIG.ambient}, uBands: {value: new THREE.Vector3(...CONFIG.bands)}, uNM: {value: NM} };
const vs = `varying vec2 vUv; varying vec2 vWorld;
void main(){ vUv = uv; vWorld = (modelMatrix * vec4(position,1.0)).xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const fs = `uniform sampler2D tB, tN, tM, tR; uniform vec3 uLight; uniform float uMode, uAmb, uDir, uNM; uniform vec3 uBands;
varying vec2 vUv; varying vec2 vWorld;
void main(){
  vec2 auv = vec2((uDir + vUv.x) / 8.0, vUv.y);
  vec4 b = texture2D(tB, auv);
  if (b.a < 0.5) discard;
  vec4 m = texture2D(tM, auv);
  if (uMode < 0.5 || m.g > 0.75) { gl_FragColor = vec4(b.rgb, 1.0); return; }
  vec3 nn = texture2D(tN, auv).rgb * 2.0 - 1.0;
  vec3 n = vec3(nn.x, nn.y, -nn.z);
  vec3 L = vec3(uLight.xy - vWorld, uLight.z);
  float dist = length(L); L /= dist;
  float att = clamp(60.0 / dist, 0.4, 1.0);
  float val = dot(normalize(n), L) * att + uAmb;
  float mat = floor(m.r * 255.0 / 36.0 + 0.5);
  if (uMode < 1.5) {
    float tone = val > uBands.x ? 0.0 : (val > uBands.y ? 1.0 : (val > uBands.z ? 2.0 : 3.0));
    if (m.g > 0.25) tone = min(tone + 1.0, 3.0);
    gl_FragColor = vec4(texture2D(tR, vec2((tone + 0.5) / 4.0, (mat + 0.5) / uNM)).rgb, 1.0);
  } else {
    vec3 base = texture2D(tR, vec2(1.5 / 4.0, (mat + 0.5) / uNM)).rgb;
    gl_FragColor = vec4(base * (0.45 + 0.75 * max(val, -0.2)), 1.0);
  }
}`;
const geo = new THREE.PlaneGeometry(64, 64);
const sprites = [];
for (let i = 0; i < 8; i++) {
  const mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs,
    uniforms: { tB:{value:tB}, tN:{value:tN}, tM:{value:tM}, tR:{value:tR}, uDir:{value:i}, ...shared } });
  const s = new THREE.Mesh(geo, mat);
  s.matrixAutoUpdate = false;
  scene.add(s); sprites.push(s);
}
const lamp = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({color: 0xffd27a}));
lamp.renderOrder = 100; scene.add(lamp);
let S = 1, cols = 4, rows = 2, W = 0, H = 0, R = 60;
function layout(){
  W = Math.floor(window.innerWidth / 2) * 2; H = Math.floor(window.innerHeight / 2) * 2;
  cols = W >= H ? 4 : 2; rows = 8 / cols;
  S = Math.max(1, Math.floor(Math.min(W / (cols * CONFIG.cell), (H - 120) / (rows * CONFIG.cell))));
  renderer.setSize(W, H);
  camera.left = -W / (2 * S); camera.right = W / (2 * S); camera.top = H / (2 * S); camera.bottom = -H / (2 * S);
  camera.updateProjectionMatrix();
  sprites.forEach((s, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    s.position.set(Math.round((c - (cols - 1) / 2) * CONFIG.cell), Math.round(((rows - 1) / 2 - r) * CONFIG.cell), 0);
    s.renderOrder = r; s.updateMatrix();
  });
  R = Math.max(cols, rows) * CONFIG.cell * 0.45;
  lastInfo = '';
}
let mode = 1, auto = true, t = 0, last = performance.now(), running = !document.hidden, lastInfo = '';
const lampPos = shared.uLight.value;
document.querySelectorAll('#ui button[data-m]').forEach(b => b.addEventListener('click', () => {
  mode = +b.dataset.m; shared.uMode.value = mode;
  document.querySelectorAll('#ui button[data-m]').forEach(x => x.classList.toggle('on', x === b)); lastInfo = '';
}));
const autoBtn = document.getElementById('auto');
autoBtn.addEventListener('click', () => { auto = !auto; autoBtn.classList.toggle('on', auto); autoBtn.textContent = auto ? 'Lamp: auto' : 'Lamp: drag'; });
function toWorld(e){ const r = renderer.domElement.getBoundingClientRect(); lampPos.x = (e.clientX - r.left - W / 2) / S; lampPos.y = (H / 2 - (e.clientY - r.top)) / S; }
renderer.domElement.addEventListener('pointerdown', e => { auto = false; autoBtn.classList.remove('on'); autoBtn.textContent = 'Lamp: drag'; toWorld(e); });
renderer.domElement.addEventListener('pointermove', e => { if (!auto && e.buttons) toWorld(e); });
document.addEventListener('visibilitychange', () => { running = !document.hidden; last = performance.now(); });
window.addEventListener('resize', layout);
layout();
renderer.compile(scene, camera);
window.__test = { setMode: m => { mode = m; shared.uMode.value = m; }, setLamp: (x, y) => { auto = false; lampPos.x = x; lampPos.y = y; }, scale: () => S };
function frame(now){
  requestAnimationFrame(frame);
  try {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!running) return;
    if (auto) { t += dt * CONFIG.orbit; lampPos.x = Math.cos(t) * R; lampPos.y = Math.sin(t) * R; }
    lamp.position.set(lampPos.x, lampPos.y, 1);
    const txt = MODES[mode] + ' | 8 directions ' + DIRS.join(' ') + ' | 64 px sprites at ' + S + 'x | drag to move the lamp';
    if (txt !== lastInfo) { info.textContent = txt; lastInfo = txt; }
    renderer.render(scene, camera);
  } catch (err) { info.textContent = 'Error: ' + err.message; }
}
requestAnimationFrame(frame);
</script></body></html>"""

page = (PAGE.replace("__THREE__", three_url)
        .replace("__ATLAS__", json.dumps({k: b64(k) for k in ("baked", "normal", "matfix")}))
        .replace("__RAMPS__", json.dumps(RAMPS)))
open(dst, "w").write(page)
print("wrote", dst, len(page), "bytes")
