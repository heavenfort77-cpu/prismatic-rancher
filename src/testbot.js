// ===== TESTBOT =====
// In-page bot for perf and soak runs (test hook only, never on without ?test).
// Steering from outside the page sent new numbers into it ten times a second; it is
// done here instead, so the harness only reads state. Modes: off, run, hunt.
import { CONFIG } from './config.js';
import { input } from './input.js';

const RADIUS = 160;
let mode = 'off';
let fireTimer = 0;
let toolTimer = 0;
let toolTurn = 0;
// Seconds between clamp, throw and drop presses in hunt mode (so the heavy scene uses every tool).
const TOOL_EVERY = 2.5;

export function setAutoBot(m) {
  mode = m === 'run' || m === 'hunt' ? m : 'off';
  input.bot.active = mode !== 'off';
  fireTimer = 0;
  toolTimer = 0;
  toolTurn = 0;
}

// Runs along the meadow/bog boundary (in hunt mode: fires every 0.1 s and uses a
// clamp, a throw or a drop every TOOL_EVERY seconds, in turn).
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
  stepTools(dt);
  fireTimer -= dt;
  if (fireTimer > 0) return;
  fireTimer = CONFIG.net.cooldown / 3.5;
  input.actions++;
}

// HOT
function stepTools(dt) {
  toolTimer -= dt;
  if (toolTimer > 0) return;
  toolTimer = TOOL_EVERY;
  const t = input.tools;
  if (toolTurn === 0) t.clamp++;
  else if (toolTurn === 1) t.throws++;
  else t.drops++;
  toolTurn = (toolTurn + 1) % 3;
}
