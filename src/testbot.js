// ===== TESTBOT =====
// In-page bot for perf and soak runs (test hook only, never on without ?test).
// Steering from outside the page sent new numbers into it ten times a second; it is
// done here instead, so the harness only reads state. Modes: off, run, hunt.
import { CONFIG } from './config.js';
import { input } from './input.js';

const RADIUS = 160;
let mode = 'off';
let fireTimer = 0;

export function setAutoBot(m) {
  mode = m === 'run' || m === 'hunt' ? m : 'off';
  input.bot.active = mode !== 'off';
  fireTimer = 0;
}

// Runs along the meadow/bog boundary (and fires every 0.1 s in hunt mode).
// HOT
export function stepAutoBot(pl, dt) {
  if (mode === 'off') return;
  const r = Math.hypot(pl.x, pl.z) || 1;
  const pull = (RADIUS - r) * 0.05;
  const ax = -pl.z / r + (pl.x / r) * pull;
  const az = pl.x / r + (pl.z / r) * pull;
  const b = input.bot;
  b.active = true;
  b.x = ax;
  b.z = az;
  b.run = true;
  b.aimX = ax;
  b.aimZ = az;
  if (mode !== 'hunt') return;
  fireTimer -= dt;
  if (fireTimer > 0) return;
  fireTimer = CONFIG.net.cooldown / 3.5;
  input.actions++;
}
