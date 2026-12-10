// ===== GAIT =====
// Which of the four walk drawings a walker shows (W1): 0 standing, 1 to 4 the steps, from the
// ground it covered since the last drawn frame. A leaf module; drawing only, no game logic reads it.
import { CONFIG } from './config.js';

const G = CONFIG.walk;
let dt = 1 / 60;

// The time of the frame about to be drawn (main.js, once a frame).
// HOT
export function gaitFrame(ms) {
  dt = Math.min(CONFIG.loop.dtMax, Math.max(0.001, ms / 1000));
}

// n walkers: where each was last drawn, how far through its four steps it is, seconds it has stood.
export function makeGait(n) {
  return { x: new Float64Array(n).fill(NaN), z: new Float64Array(n).fill(NaN), at: new Float32Array(n), still: new Float32Array(n) };
}

// Walker i drawn at x, z: its step. stride is metres a step, rate the most steps a second. A
// walker that just appeared or jumped stands.
// HOT
export function gaitStep(g, i, x, z, stride, rate) {
  const d = Math.hypot(x - g.x[i], z - g.z[i]);
  g.x[i] = x;
  g.z[i] = z;
  if (!(d < G.jump)) {
    g.still[i] = G.rest;
    g.at[i] = 0;
    return 0;
  }
  g.still[i] = d / dt < G.slowest ? g.still[i] + dt : 0;
  if (g.still[i] >= G.rest) {
    g.at[i] = 0;
    return 0;
  }
  g.at[i] = (g.at[i] + Math.min(d / stride, rate * dt)) % 4;
  return 1 + Math.floor(g.at[i]);
}

// Puts the step (0 to 4) and the trait bits (W2) in the spare row of a card's matrix, where the
// sprite shader reads them.
// HOT
export function dress(m, step, gene) {
  m.elements[3] = step;
  m.elements[7] = gene & 127;
  return m;
}
