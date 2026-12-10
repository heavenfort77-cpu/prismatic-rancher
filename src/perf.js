// ===== PERF =====
// Frame statistics, counters, GPU timer, long-frame log and the one-line
// PASS/FAIL meter (perf skill section 2). Preallocated; nothing is created per frame.
import { CONFIG } from './config.js';

const C = CONFIG.perf;
const frames = new Float32Array(C.window);
const sorted = new Float32Array(C.window);
const evCode = new Int32Array(C.eventRing);
const evTime = new Float64Array(C.eventRing);
const EVENTS = ['chunk', 'save', 'scene', 'tier', 'resize', 'context', 'jet', 'knock', 'send', 'mouth', 'pop', 'fetch', 'dropoff', 'feed', 'escape', 'buy', 'bounty', 'foal', 'drip', 'horn', 'cork', 'canister', 'trim', 'pick', 'ripe', 'reap', 'treat', 'leaf', 'mix', 'hire', 'chore', 'away', 'roof', 'sonic', 'elder', 'blast', 'rodeo', 'book', 'medal', 'guide', 'race'];
const longLog = [];
let evHead = 0;
let fCount = 0;
let fHead = 0;
let playClock = 0;
let sinceRefresh = 0;
let programsAtStart = 0;
let gpu = null;

export const perfState = {
  enabled: false,
  avgFps: 0,
  p95: 0,
  worst: 0,
  calls: 0,
  triangles: 0,
  programs: 0,
  newPrograms: 0,
  gpuMs: -1,
  heapMB: -1,
  verdict: 'settling',
  line: '',
};

// Milliseconds of our own code in the last drawn frame: a long frame whose js is small was not
// spent in the game's code.
let lastJs = 0;
// The parts of that frame, ms: the logic steps (and how many), the drawing calls to the graphics
// chip. What is left is our own per-frame writing.
let lastStep = 0;
let lastSteps = 0;
let lastRender = 0;
// HOT
export function noteJs(ms) {
  lastJs = ms;
}

// HOT
export function noteStep(ms, n) {
  lastStep = ms;
  lastSteps = n;
}

// HOT
export function noteRender(ms) {
  lastRender = ms;
}

// Records a named event for the long-frame log (chunk build, save, ...).
// HOT
export function markEvent(name) {
  evCode[evHead] = EVENTS.indexOf(name);
  evTime[evHead] = performance.now();
  evHead = (evHead + 1) % C.eventRing;
}

// Starts the judged window: called when play starts or after a loading card.
export function resetPerf(renderer) {
  fCount = 0;
  fHead = 0;
  playClock = 0;
  sinceRefresh = C.refresh;
  programsAtStart = renderer.info.programs.length;
  perfState.verdict = 'settling';
}

// One drawn frame of play. rawMs is the unclamped frame time.
// HOT
export function recordFrame(rawMs, renderer, now) {
  playClock += rawMs / 1000;
  if (rawMs > C.longFrameMs) logLongFrame(rawMs, now);
  if (playClock > C.settle && playClock <= C.settle + C.timed) {
    frames[fHead] = rawMs;
    fHead = (fHead + 1) % C.window;
    if (fCount < C.window) fCount++;
  }
  sinceRefresh += rawMs / 1000;
  if (sinceRefresh < C.refresh) return false;
  sinceRefresh = 0;
  refreshStats(renderer);
  return true;
}

// HOT
function refreshStats(renderer) {
  const info = renderer.info;
  perfState.calls = info.render.calls;
  perfState.triangles = info.render.triangles;
  perfState.programs = info.programs.length;
  perfState.newPrograms = perfState.programs - programsAtStart;
  if (performance.memory) perfState.heapMB = performance.memory.usedJSHeapSize / 1048576;
  if (gpu) readGpu();
  if (fCount === 0) return;
  let sum = 0;
  for (let i = 0; i < fCount; i++) {
    sorted[i] = frames[i];
    sum += frames[i];
  }
  // HOT-OK: typed-array sort in place, twice a second, no allocation.
  const part = sorted.subarray(0, fCount).sort();
  perfState.avgFps = 1000 / (sum / fCount);
  perfState.p95 = part[Math.min(fCount - 1, Math.floor(fCount * 0.95))];
  perfState.worst = part[fCount - 1];
  perfState.verdict = judge(CONFIG.perf.meterMinFps);
}

// PASS or FAIL against the gates; minFps differs for vsync devices and the runner.
export function judge(minFps) {
  if (playClock <= C.settle + 1) return 'settling';
  const ok = perfState.avgFps >= minFps && perfState.p95 <= C.maxP95Ms && perfState.worst <= C.maxWorstMs
    && perfState.newPrograms === 0 && perfState.calls < C.maxCalls && perfState.triangles < C.maxTriangles
    && perfState.programs <= C.maxPrograms;
  return ok ? 'PASS' : 'FAIL';
}

// Builds the meter text; the caller writes it to the DOM only if it changed.
export function meterText(tier) {
  const s = perfState;
  const gpuPart = s.gpuMs >= 0 ? ' gpu ' + s.gpuMs.toFixed(1) : '';
  // HOT-OK: string built twice a second for the meter only, never per frame.
  return s.verdict + ' ' + s.avgFps.toFixed(0) + 'fps p95 ' + s.p95.toFixed(1) + ' worst ' + s.worst.toFixed(0)
    + ' calls ' + s.calls + ' tris ' + s.triangles + ' prog ' + s.programs + '+' + s.newPrograms + gpuPart + ' ' + tier;
}

function logLongFrame(ms, now) {
  if (longLog.length >= 50) return;
  const before = [];
  for (let i = 0; i < C.eventRing; i++) {
    if (evTime[i] > 0 && now - evTime[i] <= C.lookBackMs) before.push(EVENTS[evCode[i]] || '?');
  }
  longLog.push({ ms: Math.round(ms), js: Math.round(lastJs), step: Math.round(lastStep), steps: lastSteps, render: Math.round(lastRender), timed: playClock > C.settle && playClock <= C.settle + C.timed, at: Math.round(now), before: before.join(',') });
}

export function longFrames() { return longLog.slice(); }

// GPU timer (EXT_disjoint_timer_query_webgl2) behind the perf flag; frame totals only.
export function initGpuTimer(renderer) {
  const gl = renderer.getContext();
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!ext) { gpu = null; return; }
  gpu = { gl, ext, queries: [gl.createQuery(), gl.createQuery(), gl.createQuery(), gl.createQuery()], busy: [0, 0, 0, 0], head: 0, open: -1 };
}

// HOT
export function gpuBegin() {
  if (!gpu || !perfState.enabled) return;
  const i = gpu.head;
  if (gpu.busy[i]) return;
  gpu.gl.beginQuery(gpu.ext.TIME_ELAPSED_EXT, gpu.queries[i]);
  gpu.open = i;
}

// HOT
export function gpuEnd() {
  if (!gpu || gpu.open < 0) return;
  gpu.gl.endQuery(gpu.ext.TIME_ELAPSED_EXT);
  gpu.busy[gpu.open] = 1;
  gpu.open = -1;
  gpu.head = (gpu.head + 1) % 4;
}

// HOT
function readGpu() {
  const gl = gpu.gl;
  const disjoint = gl.getParameter(gpu.ext.GPU_DISJOINT_EXT);
  for (let i = 0; i < 4; i++) {
    if (!gpu.busy[i] || !gl.getQueryParameter(gpu.queries[i], gl.QUERY_RESULT_AVAILABLE)) continue;
    if (!disjoint) perfState.gpuMs = gl.getQueryParameter(gpu.queries[i], gl.QUERY_RESULT) / 1e6;
    gpu.busy[i] = 0;
  }
}
