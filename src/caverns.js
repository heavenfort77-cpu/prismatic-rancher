// ===== CAVERNS =====
// Rock-Candy Caverns ring (batch 5a.1, GDD 4 and 14 items 152 to 164): the world edge, and the
// crystal chambers. A chamber is placed once from the world seed per cavern chunk (no load, ADR 0001):
// a ring of crystal wall boxes around a clearing with one gap as the entrance, under a roof that
// hides while the player stands in the clearing (the cutaway). This module only answers where
// chambers are; world.js draws and collides them in its chunk pool. Pure and allocation-free.
import { CONFIG } from './config.js';

const C = CONFIG.caverns;
const W = CONFIG.world;
const S = W.chunkSize;
const KEY_OFFSET = 4096;
const SALT = 0x5a1c4e3b;
const L = CONFIG.posts.enabled ? CONFIG.posts.list : [];

// The world edge: the volcano's outer radius when it is on (5b.1), else the caverns', else the bog's.
export const EDGE = CONFIG.volcano.enabled ? W.volcanoRadius : C.enabled ? W.cavernRadius : W.bogRadius;

let rngState = 1;
function rand() {
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let x = rngState;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

// The chamber of chunk cx, cz into out (x, z, r clearing radius, n walls, gap slot, rot);
// false when the chunk has none. Deterministic from the world seed.
// HOT
export function chamberAt(cx, cz, out) {
  if (!C.enabled) return false;
  rngState = ((Math.imul(cx + KEY_OFFSET, 83492791) ^ Math.imul(cz + KEY_OFFSET, 2971215073) ^ W.seed ^ SALT) >>> 0) || 1;
  if (rand() >= C.chamberChance) return false;
  const r = C.clearMin + rand() * (C.clearMax - C.clearMin);
  const n = C.wallsMin + Math.floor(rand() * (C.wallsMax - C.wallsMin + 1));
  const gap = Math.floor(rand() * (n + 1));
  const rot = rand() * Math.PI * 2;
  const outer = r + C.wallThick;
  const j = Math.max(0, S / 2 - outer - 0.5);
  const x = (cx + 0.5) * S + (rand() * 2 - 1) * j;
  const z = (cz + 0.5) * S + (rand() * 2 - 1) * j;
  const d = Math.hypot(x, z);
  if (d - outer < W.bogRadius + C.ringMargin || d + outer > W.cavernRadius - C.ringMargin) return false;
  for (let i = 0; i < L.length; i += 2) if (Math.hypot(x - L[i], z - L[i + 1]) < outer + C.postClear) return false;
  out.x = x;
  out.z = z;
  out.r = r;
  out.n = n;
  out.gap = gap;
  out.rot = rot;
  return true;
}

// The n wall boxes of chamber ch into out, 7 floats each from index at: centre x, z, tangent
// x, z (the long axis), half length, half thickness, y rotation. Returns the wall count.
// HOT
export function chamberWalls(ch, out, at) {
  const slots = ch.n + 1;
  const step = (Math.PI * 2) / slots;
  const rw = ch.r + C.wallThick / 2;
  const half = rw * Math.sin(step / 2) * (1 + C.wallOverlap);
  let w = 0;
  for (let k = 0; k < slots; k++) {
    if (k === ch.gap) continue;
    const a = ch.rot + k * step;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const i = at + w * 7;
    out[i] = ch.x + ca * rw;
    out[i + 1] = ch.z + sa * rw;
    out[i + 2] = -sa;
    out[i + 3] = ca;
    out[i + 4] = half;
    out[i + 5] = C.wallThick / 2;
    out[i + 6] = -a - Math.PI / 2;
    w++;
  }
  return w;
}

// True when x, z is inside a chamber's walls plus margin (load-time placement only).
const probe = { x: 0, z: 0, r: 0, n: 0, gap: 0, rot: 0 };
export function nearChamber(x, z, margin) {
  if (!C.enabled) return false;
  const cx = Math.floor(x / S);
  const cz = Math.floor(z / S);
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (chamberAt(cx + dx, cz + dz, probe) && Math.hypot(x - probe.x, z - probe.z) < probe.r + C.wallThick + margin) return true;
    }
  }
  return false;
}
