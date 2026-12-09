// ===== CRATERS =====
// Leaf module (batch 5b.2, GDD 14 items 196 and 199): the Elder's craters and its body circle as
// simple collision shapes. world.js `collide` calls `collideCraters` for the player and wild
// unicorns; elder.js writes the shapes. No imports from game modules, so no import cycle.
import { CONFIG } from './config.js';
import { EDGE } from './caverns.js';

const E = CONFIG.elder;
const N = E.craters;
// Crater centres and whether each pool slot is live; `head` is the next slot (the oldest reused).
// r: each crater's radius (5c.1: a big blast stamps a larger one).
export const craters = { live: 0, head: 0, stamped: 0, x: new Float64Array(N), z: new Float64Array(N), r: new Float64Array(N), on: new Uint8Array(N) };
// The Elder's body circle while it exists.
export const elderBody = { on: false, x: 0, z: 0 };
// Escape search: rings of candidate spots around a body stuck deep inside craters.
const DIRS = 16;
const STEP = 0.5;
const REACH = 24;
const cand = { x: 0, z: 0 };

export function clearCraters() {
  craters.on.fill(0);
  craters.live = 0;
  craters.head = 0;
}

// A new crater at x, z of radius r: the oldest slot is reused when all are live.
export function addCrater(x, z, r) {
  const k = craters.head;
  if (craters.on[k] === 0) craters.live++;
  craters.on[k] = 1;
  craters.x[k] = x;
  craters.z[k] = z;
  craters.r[k] = r;
  craters.head = (k + 1) % N;
  craters.stamped++;
  return k;
}

// True when a body of radius r at x, z overlaps the Elder's circle (beyond a small slack).
// HOT
export function inElder(x, z, r, slack) {
  if (!elderBody.on) return false;
  const min = E.radius + r - slack;
  const dx = x - elderBody.x;
  const dz = z - elderBody.z;
  return dx * dx + dz * dz < min * min;
}

// True when a body of radius r at x, z overlaps a crater (beyond a small slack).
// HOT
export function inCrater(x, z, r, slack) {
  if (craters.live === 0) return false;
  for (let k = 0; k < N; k++) {
    if (craters.on[k] === 0) continue;
    const min = craters.r[k] + r - slack;
    const dx = x - craters.x[k];
    const dz = z - craters.z[k];
    if (dx * dx + dz * dz < min * min) return true;
  }
  return false;
}

// HOT
export function blockedAt(x, z, r, slack) {
  return inElder(x, z, r, slack) || inCrater(x, z, r, slack);
}

// Push a body out of each crater and the Elder's circle, radially. Two passes settle the notch
// between two overlapping craters; a body still deep inside (a crater formed on it) takes the
// nearest free spot from the escape search.
// HOT
export function collideCraters(body, r) {
  if (craters.live === 0 && !elderBody.on) return;
  for (let pass = 0; pass < 2; pass++) {
    if (elderBody.on) pushOut(body, elderBody.x, elderBody.z, E.radius + r);
    for (let k = 0; k < N; k++) if (craters.on[k] === 1) pushOut(body, craters.x[k], craters.z[k], craters.r[k] + r);
  }
  if (blockedAt(body.x, body.z, r, 0.05)) escapeCraters(body, r);
}

// HOT
function pushOut(body, cx, cz, min) {
  const dx = body.x - cx;
  const dz = body.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= min * min) return;
  const d = Math.sqrt(d2);
  let ux = Math.SQRT1_2;
  let uz = Math.SQRT1_2;
  // A body exactly on the centre goes the way it is moving (a thrown player), else north-east.
  if (d > 1e-6) {
    ux = dx / d;
    uz = dz / d;
  } else if (body.vx || body.vz) {
    const v = Math.hypot(body.vx, body.vz);
    ux = body.vx / v;
    uz = body.vz / v;
  }
  body.x = cx + ux * min;
  body.z = cz + uz * min;
}

// The nearest spot clear of every crater and the Elder, on rings of growing radius around the
// body, inside the world edge. Rare (a crater formed on a body), so a plain search is fine.
// HOT
export function escapeCraters(body, r) {
  for (let d = STEP; d <= REACH; d += STEP) {
    for (let i = 0; i < DIRS; i++) {
      const a = (i / DIRS) * Math.PI * 2;
      cand.x = body.x + Math.cos(a) * d;
      cand.z = body.z + Math.sin(a) * d;
      if (Math.hypot(cand.x, cand.z) > EDGE - r) continue;
      if (blockedAt(cand.x, cand.z, r, 0)) continue;
      body.x = cand.x;
      body.z = cand.z;
      return true;
    }
  }
  return false;
}
