// ===== MAP =====
// config.js    CONFIG (every tunable value and string), t()
// materials.js makeMaterials() (the only place materials are made), makeGeometries(), paint()
// world.js     makeWorld(), primeWorld(), updateStreaming() HOT, collide() HOT, ringAt(), worldStats(), propCount()
// player.js    makePlayer(), resetPlayer(), stepPlayer() HOT, drawPlayer() HOT
// input.js     bindInput(), setInputEnabled(), readInput() HOT, releaseAll()
// save.js      loadSave(), writeSave(), clearSave()
// perf.js      markEvent() HOT, recordFrame() HOT, resetPerf(), judge(), meterText(), gpuBegin()/gpuEnd() HOT, longFrames()
// ui.js        grabDom(), show(), setText() HOT, setPerfButton()
// main.js      boot(), newRun(), continueRun(), scenes {loading, title, play, pause}, setScene(), frame() HOT, tick() HOT
// Test hook, only with ?test: window.__game = { newRun, continueRun, scene(), state(), stats(), bot(x, z, run),
//   botOff(), setTier(name), longFrames(), judgeRunner() }. All read-only except bot and setTier.
// URL flags: ?perf=1 shows the meter, ?tier=low|medium locks the tier, ?test adds the hook.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { makeMaterials, makeGeometries } from './materials.js';
import { makeWorld, primeWorld, updateStreaming, ringAt, worldStats, propCount } from './world.js';
import { makePlayer, resetPlayer, stepPlayer, drawPlayer } from './player.js';
import { input, bindInput, setInputEnabled, readInput } from './input.js';
import { loadSave, writeSave, clearSave } from './save.js';
import { perfState, markEvent, recordFrame, resetPerf, judge, meterText, initGpuTimer, gpuBegin, gpuEnd, longFrames } from './perf.js';
import { dom, grabDom, show, setText, setPerfButton } from './ui.js';

// ===== STATE =====
const STEP = 1 / CONFIG.loop.stepHz;
const params = new URLSearchParams(location.search);
let renderer = null;
let camera = null;
let world3 = null;
let player = null;
let game = null;
let scene = null;
let sceneName = '';
let tier = CONFIG.tier.start;
let tierLocked = false;
let last = 0;
let acc = 0;
let needRender = true;
let contextLost = false;
let errorShown = false;
let slowTime = 0;
let slowFrames = 0;
let slowFor = 0;
let sceneNodes = 0;

// A fresh run: new state object, kept meshes reset explicitly.
function newRun() {
  clearSave();
  startRun(CONFIG.player.spawnX, CONFIG.player.spawnZ);
}

// Continues from the save, or starts fresh when there is none.
function continueRun() {
  const s = loadSave();
  if (s) startRun(s.x, s.z);
  else startRun(CONFIG.player.spawnX, CONFIG.player.spawnZ);
}

function startRun(x, z) {
  game = { t: 0, player, wasAtBarn: true };
  resetPlayer(player, x, z);
  primeWorld(x, z);
  game.wasAtBarn = atBarn();
  setScene('play');
}

function atBarn() {
  return Math.hypot(player.x, player.z) < CONFIG.barn.saveRadius;
}

// ===== SCENES =====
const scenes = {
  loading: {
    frames: 0,
    enter() { this.frames = 0; show(dom.loading, true); },
    step() {},
    draw() {
      this.frames++;
      if (this.frames < 2) return;
      const s = loadSave();
      primeWorld(s ? s.x : CONFIG.player.spawnX, s ? s.z : CONFIG.player.spawnZ);
      warmUp();
      setScene('title');
    },
    exit() { show(dom.loading, false); },
  },
  title: {
    enter() { show(dom.title, true); needRender = true; },
    step() {},
    draw() { renderIfNeeded(); },
    exit() { show(dom.title, false); },
  },
  play: {
    enter() {
      setInputEnabled(true);
      show(dom.btnPause, true);
      show(dom.meter, perfState.enabled);
      resetPerf(renderer);
    },
    step: stepPlay,
    draw: drawPlay,
    exit() {
      setInputEnabled(false);
      show(dom.btnPause, false);
      show(dom.meter, false);
    },
  },
  pause: {
    enter() { show(dom.pause, true); needRender = true; },
    step() {},
    draw() { renderIfNeeded(); },
    exit() { show(dom.pause, false); },
  },
};

function setScene(name) {
  if (scene) scene.exit();
  sceneName = name;
  scene = scenes[name];
  markEvent('scene');
  scene.enter();
}

// One fixed logic step of play.
// HOT
function stepPlay(dt) {
  readInput();
  let ax = 0;
  let az = 0;
  if (input.aimActive) {
    ax = input.aimX;
    az = input.aimZ;
  } else if (input.mouseActive) {
    ax = camera.position.x + input.mouseNdcX * camera.right - player.x;
    az = camera.position.z - input.mouseNdcY * camera.top - player.z;
  }
  stepPlayer(player, input, ax, az, dt);
  updateStreaming(player.x, player.z);
  const here = atBarn();
  if (here && !game.wasAtBarn) writeSave(game);
  game.wasAtBarn = here;
  game.t += dt;
}

// HOT
function drawPlay(alpha, rawMs, now) {
  drawPlayer(player, alpha);
  camera.position.x = player.mesh.position.x;
  camera.position.z = player.mesh.position.z;
  render();
  watchTier(rawMs);
  if (!perfState.enabled) return;
  if (recordFrame(rawMs, renderer, now)) setText(dom.meter, meterText(tier));
}

// HOT
function render() {
  if (contextLost) return;
  gpuBegin();
  renderer.render(world3, camera);
  gpuEnd();
  needRender = false;
}

// HOT
function renderIfNeeded() {
  if (needRender) render();
}

// Steps the tier down when frames stay slow (owner rule 31); locked tiers never move.
// HOT
function watchTier(rawMs) {
  if (tierLocked || tier === 'low') return;
  slowTime += rawMs;
  slowFrames++;
  if (slowTime < 1000) return;
  slowFor = slowTime / slowFrames > CONFIG.tier.stepDownMs ? slowFor + 1 : 0;
  slowTime = 0;
  slowFrames = 0;
  if (slowFor >= CONFIG.tier.stepDownAfter) setTier('low');
}

function setTier(name) {
  tier = name === 'low' ? 'low' : 'medium';
  slowFor = 0;
  markEvent('tier');
  resize();
}

// ===== LOOP =====
// HOT
function frame(now) {
  requestAnimationFrame(frame);
  try {
    tick(now);
  } catch (e) {
    showError(e);
  }
}

// HOT
function tick(now) {
  const rawMs = last ? now - last : STEP * 1000;
  last = now;
  const dt = Math.min(rawMs / 1000, CONFIG.loop.dtMax);
  acc += dt;
  let n = 0;
  while (acc >= STEP && n < CONFIG.loop.maxStepsPerFrame) {
    scene.step(STEP);
    acc -= STEP;
    n++;
  }
  if (n === CONFIG.loop.maxStepsPerFrame) acc = 0;
  scene.draw(acc / STEP, rawMs, now);
}

// ===== RENDER =====
function makeRenderer() {
  renderer = new THREE.WebGLRenderer({ canvas: dom.view, antialias: false, powerPreference: 'high-performance' });
  world3 = new THREE.Scene();
  world3.matrixWorldAutoUpdate = false;
  world3.background = new THREE.Color(CONFIG.colors.edge);
  const C = CONFIG.camera;
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, C.near, C.far);
  camera.up.set(0, 0, -1);
  camera.position.set(0, C.height, 0);
  camera.lookAt(0, 0, 0);
  const hemi = new THREE.HemisphereLight(CONFIG.colors.sky, CONFIG.colors.ground, CONFIG.light.hemi);
  const sun = new THREE.DirectionalLight(CONFIG.colors.sun, CONFIG.light.sun);
  sun.position.set(8, 20, 12);
  world3.add(hemi, sun, sun.target);
}

function buildScene() {
  const mats = makeMaterials();
  const geos = makeGeometries();
  makeWorld(world3, mats, geos);
  const barn = new THREE.Mesh(geos.barn, mats.solid);
  barn.matrixAutoUpdate = false;
  world3.add(barn);
  player = makePlayer(world3, mats, geos);
  world3.updateMatrixWorld(true);
  world3.traverse(() => { sceneNodes++; });
}

// Compiles every program under the loading card so none is built during play.
// Also draws once with a camera wide enough to see every pooled chunk, so their
// buffers upload here and not on their first visible frame in play.
function warmUp() {
  renderer.compile(world3, camera);
  const keep = [camera.left, camera.right, camera.top, camera.bottom];
  const span = (CONFIG.world.loadRadius + 1) * CONFIG.world.chunkSize;
  camera.left = camera.bottom = -span;
  camera.right = camera.top = span;
  camera.updateProjectionMatrix();
  renderer.render(world3, camera);
  [camera.left, camera.right, camera.top, camera.bottom] = keep;
  camera.updateProjectionMatrix();
  renderer.render(world3, camera);
  initGpuTimer(renderer);
}

function resize() {
  const w = innerWidth;
  const h = innerHeight;
  const cap = tier === 'low' ? CONFIG.tier.pixelRatioLow : CONFIG.tier.pixelRatioMedium;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap));
  renderer.setSize(w, h);
  const C = CONFIG.camera;
  const viewH = Math.min(w, h) < C.phoneBelowPx ? C.viewHeightPhone : C.viewHeight;
  const halfW = (viewH * (w / h)) / 2;
  camera.left = -halfW;
  camera.right = halfW;
  camera.top = viewH / 2;
  camera.bottom = -viewH / 2;
  camera.updateProjectionMatrix();
  needRender = true;
  markEvent('resize');
}

// ===== UI =====
function showError(e) {
  if (errorShown) return;
  errorShown = true;
  setText(dom.errorText, String(e && e.message ? e.message : e));
  show(dom.error, true);
  console.error(e);
}

function bindButtons() {
  dom.btnPlay.addEventListener('click', continueRun);
  dom.btnNew.addEventListener('click', newRun);
  dom.btnPerf.addEventListener('click', () => {
    perfState.enabled = !perfState.enabled;
    setPerfButton(perfState.enabled);
  });
  dom.btnPause.addEventListener('click', () => setScene('pause'));
  dom.btnResume.addEventListener('click', () => setScene('play'));
  dom.btnQuit.addEventListener('click', () => setScene('title'));
  dom.btnCredits.addEventListener('click', () => show(dom.credits, true));
  dom.btnClose.addEventListener('click', () => show(dom.credits, false));
  addEventListener('keydown', (e) => {
    if (e.repeat || e.code !== 'Escape' && e.code !== 'KeyP') return;
    if (sceneName === 'play') setScene('pause');
    else if (sceneName === 'pause') setScene('play');
  });
}

// Tab or app hidden: save, pause, and drop the frame gap when it comes back.
function bindLifecycle() {
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    acc = 0;
    if (!document.hidden) return;
    if (game) writeSave(game);
    if (sceneName === 'play') setScene('pause');
  });
  addEventListener('pagehide', () => { if (game) writeSave(game); });
  dom.view.addEventListener('webglcontextlost', () => {
    contextLost = true;
    markEvent('context');
    if (sceneName === 'play') setScene('pause');
  });
  dom.view.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    warmUp();
    resetPerf(renderer);
    needRender = true;
  });
}

// ===== BOOT =====
function bindTestHook() {
  window.__game = Object.freeze({
    newRun,
    continueRun,
    scene: () => sceneName,
    state: () => ({ scene: sceneName, x: player.x, z: player.z, ring: ringAt(player.x, player.z), tier, t: game ? game.t : 0, world: worldStats(), props: propCount(), saved: !!loadSave() }),
    stats: () => ({ ...perfState, memory: { ...renderer.info.memory }, programCount: renderer.info.programs.length, sceneNodes, matrixNodesPerFrame: 2, heapBytes: performance.memory ? performance.memory.usedJSHeapSize : -1 }),
    bot: (x, z, run) => { input.bot.active = true; input.bot.x = x; input.bot.z = z; input.bot.run = !!run; },
    botOff: () => { input.bot.active = false; },
    setTier: (name) => { tierLocked = true; setTier(name); },
    longFrames,
    judgeRunner: () => judge(CONFIG.perf.runnerMinFps),
  });
}

function boot() {
  grabDom();
  // Stick size comes from CONFIG only (allowed style write: one custom property at boot).
  document.documentElement.style.setProperty('--stick-r', CONFIG.input.stickRadius + 'px');
  makeRenderer();
  buildScene();
  bindInput(dom.view, dom.stickL, dom.stickR);
  bindButtons();
  bindLifecycle();
  const lock = params.get('tier');
  if (lock === 'low' || lock === 'medium') { tier = lock; tierLocked = true; }
  perfState.enabled = params.get('perf') === '1';
  setPerfButton(perfState.enabled);
  if (params.has('test')) bindTestHook();
  resize();
  setScene('loading');
  requestAnimationFrame(frame);
}

try {
  boot();
} catch (e) {
  showError(e);
}
