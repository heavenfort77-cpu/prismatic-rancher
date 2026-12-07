// ===== TESTBOT =====
// In-page bot for perf and soak runs (test hook only, never on without ?test).
// Steering from outside the page sent new numbers into it ten times a second; it is
// done here instead, so the harness only reads state. Modes: off, run, hunt, yard.
import { CONFIG } from './config.js';
import { input } from './input.js';
import { ranch, penFilled, placeInPen } from './ranch.js';
import { harv, trySend, IDLE, TAP } from './harvester.js';

const RADIUS = 160;
let mode = 'off';
let fireTimer = 0;
let toolTimer = 0;
let toolTurn = 0;
// Seconds between clamp, throw and drop presses in hunt mode (so the heavy scene uses every tool).
const TOOL_EVERY = 2.5;
// Yard mode circuit (x, z pairs): past the pen gates, through the debris spill area, back.
const YARD_PATH = [10, 4, 21, 9, 23, 15, 19, 16, 12, 7];
let waypoint = 0;

export function setAutoBot(m) {
  mode = m === 'run' || m === 'hunt' || m === 'yard' ? m : 'off';
  waypoint = 0;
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
  if (mode === 'yard') {
    stepYard(pl);
    return;
  }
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

// Yard mode (Batch 3a perf scene): walks the circuit, keeps two unicorns penned
// (test-only writer), sends one whenever the conveyor is free and taps the pop in the zone.
// HOT
function stepYard(pl) {
  const tx = YARD_PATH[waypoint * 2];
  const tz = YARD_PATH[waypoint * 2 + 1];
  const dx = tx - pl.x;
  const dz = tz - pl.z;
  const d = Math.hypot(dx, dz) || 1;
  if (d < 1.5) waypoint = (waypoint + 1) % (YARD_PATH.length / 2);
  const b = input.bot;
  b.active = true;
  b.x = dx / d;
  b.z = dz / d;
  b.run = false;
  b.aimX = b.x;
  b.aimZ = b.z;
  if (penFilled() < 2) placeInPen((Math.random() * 7) | 0, Math.random() < 0.2);
  if (harv.phase === IDLE) sendFirst();
  const H = CONFIG.harvester;
  if (harv.phase === TAP && harv.mark > H.zoneFrom + 0.02 && harv.mark < H.zoneTo - 0.02) input.actions++;
}

// HOT
function sendFirst() {
  for (let i = 0; i < ranch.pens * CONFIG.pens.slots; i++) {
    if (ranch.slotColor[i] >= 0 && trySend(i)) return;
  }
}
