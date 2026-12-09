// ===== TRACK =====
// Leaf module (batch 6a.1, GDD 13 Racecourse and 14 items 301 on): the racecourse's shape. An
// oval of two straights and two half circles round CONFIG.race.x, z, run clockwise seen from above
// (east along the north straight). Distance s is measured along the centre line from the start
// line (the middle of the north straight); off is metres from the centre line, positive outward.
// Pure sums on CONFIG: no imports from game modules, no allocation.
import { CONFIG } from './config.js';

const C = CONFIG.race;
const H = C.straight / 2;
const R = C.radius;
const ARC = Math.PI * R;
export const HALF_WIDTH = C.width / 2;
// One lap along the centre line, metres.
export const LEN = 4 * H + 2 * ARC;
// Result of trackPoint: the place and the running direction there.
export const pt = { x: 0, z: 0, dx: 0, dz: 0 };

// The distance along the lap, 0 to LEN, of the point nearest x,z.
// HOT
export function trackS(x, z) {
  const lx = x - C.x;
  const lz = z - C.z;
  let t = 0;
  if (lx > H) t = 2 * H + R * Math.atan2(lx - H, -lz);
  else if (lx < -H) t = 4 * H + ARC + R * Math.atan2(-H - lx, lz);
  else t = lz < 0 ? lx + H : 2 * H + ARC + (H - lx);
  return (t - H + LEN) % LEN;
}

// Metres of x,z from the centre line, positive outward.
// HOT
export function trackOff(x, z) {
  const lx = x - C.x;
  const ex = Math.max(-H, Math.min(H, lx));
  return Math.hypot(lx - ex, z - C.z) - R;
}

// The place s metres along the lap and off metres out from the centre line, into pt.
// HOT
export function trackPoint(s, off) {
  const t = (((s + H) % LEN) + LEN) % LEN;
  const r = R + off;
  if (t < 2 * H) {
    pt.x = C.x - H + t;
    pt.z = C.z - r;
    pt.dx = 1;
    pt.dz = 0;
  } else if (t < 2 * H + ARC) {
    const a = (t - 2 * H) / R;
    pt.x = C.x + H + r * Math.sin(a);
    pt.z = C.z - r * Math.cos(a);
    pt.dx = Math.cos(a);
    pt.dz = Math.sin(a);
  } else if (t < 4 * H + ARC) {
    pt.x = C.x + H - (t - 2 * H - ARC);
    pt.z = C.z + r;
    pt.dx = -1;
    pt.dz = 0;
  } else {
    const a = (t - 4 * H - ARC) / R;
    pt.x = C.x - H - r * Math.sin(a);
    pt.z = C.z + r * Math.cos(a);
    pt.dx = -Math.cos(a);
    pt.dz = -Math.sin(a);
  }
  return pt;
}

// Keeps a point between the rails, at least gap from each, writing into x[i], z[i]. True when it
// was touching one.
// HOT
export function holdInRails(x, z, i, gap) {
  const lx = x[i] - C.x;
  const ex = Math.max(-H, Math.min(H, lx));
  const dx = lx - ex;
  const dz = z[i] - C.z;
  const d = Math.hypot(dx, dz);
  const lo = R - HALF_WIDTH + gap;
  const hi = R + HALF_WIDTH - gap;
  if (d >= lo && d <= hi) return false;
  const want = d < lo ? lo : hi;
  if (d > 1e-6) {
    x[i] = C.x + ex + (dx / d) * want;
    z[i] = C.z + (dz / d) * want;
  } else z[i] = C.z - want;
  return true;
}

// True when x,z is on the course land (the track and margin metres round it): no props there.
// HOT
export function onCourse(x, z, margin) {
  return C.enabled && Math.abs(trackOff(x, z)) < HALF_WIDTH + margin;
}
