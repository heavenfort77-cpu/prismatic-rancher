// ===== BUCK =====
// Leaf module (batch 5c.1, GDD 14 item 231; GDD 13 racecourse): one bucking clock, built once for
// the Elder rodeo and later the racecourse. A wait, then a tell (the side shown, at least the
// configured tell), then a sideways shove along the axis ax, az on side +1 or -1. Holding the move
// stick against the shove for enough of the shove counters it; otherwise the buck is missed.
// No imports from game modules; no allocation.

export const B_WAIT = 0;
export const B_TELL = 1;
export const B_SHOVE = 2;
// stepBuck results.
export const NONE = 0;
export const COUNTERED = 1;
export const MISSED = 2;

export function makeBuck() {
  return { phase: B_WAIT, t: 0, side: 1, ax: 1, az: 0, told: 0, held: 0, countered: 0, missed: 0, bad: 0 };
}

// A fresh clock waiting `wait` seconds before its first tell (counts kept).
export function resetBuck(b, wait) {
  b.phase = B_WAIT;
  b.t = wait;
  b.told = 0;
  b.held = 0;
}

// One play step. mx, mz: the move stick. cfg: buckTell, shove, gapMin, gapMax, counterHold, counterPush.
// HOT
export function stepBuck(b, dt, mx, mz, cfg) {
  if (b.phase === B_WAIT) {
    b.t -= dt;
    if (b.t > 1e-9) return NONE;
    b.phase = B_TELL;
    b.t = cfg.buckTell;
    b.told = 0;
    b.side = Math.random() < 0.5 ? -1 : 1;
    return NONE;
  }
  if (b.phase === B_TELL) {
    b.t -= dt;
    b.told += dt;
    if (b.t > 1e-9) return NONE;
    b.phase = B_SHOVE;
    b.t = cfg.shove;
    b.held = 0;
    return NONE;
  }
  // The shove: time with the stick pushed against it (opposite the shove side).
  const against = -(mx * b.ax + mz * b.az) * b.side;
  if (against >= cfg.counterPush) b.held += dt;
  b.t -= dt;
  if (b.t > 1e-9) return NONE;
  b.phase = B_WAIT;
  b.t = cfg.gapMin + Math.random() * (cfg.gapMax - cfg.gapMin);
  if (b.held >= cfg.shove * cfg.counterHold - 1e-6) {
    b.countered++;
    return COUNTERED;
  }
  // Fairness monitor: a missed buck must have had its full tell.
  if (b.told < cfg.buckTell - 1e-6) b.bad++;
  b.missed++;
  return MISSED;
}
