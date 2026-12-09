// ===== HEAT =====
// Cake Volcano heat (batch 5b.1, GDD 14 item 190): the ring's gate. Without the insulated suit a
// heat meter fills while the player stands in the volcano and drains faster outside it. The bar is
// the tell: shown only while it holds heat, flashing from warnAt. Full heat is a knockdown (the
// launch gas path, thrown back toward the barn) and the meter drops to afterKnock. Play time only.
import { CONFIG } from './config.js';
import { applyGas } from './hunt.js';
import { shop } from './shop.js';
import { ringAt, RING_VOLCANO } from './world.js';
import { dom } from './ui.js';

const V = CONFIG.volcano;
const MIN_TELL = 0.4;
// warnFor: play seconds the bar has been flashing without a break (the fairness monitor reads it).
export const heat = { value: 0, warnFor: 0, knocks: 0, badKnocks: 0 };
const shown = { step: -1, warn: false };
// Bar widths per step, built once (no string building per frame).
const WIDTHS = [];
for (let i = 0; i <= V.barSteps; i++) WIDTHS.push((i * 100) / V.barSteps + '%');

export function resetHeat() {
  heat.value = 0;
  heat.warnFor = 0;
  heat.knocks = 0;
  heat.badKnocks = 0;
}

// HOT
export function stepHeat(dt, pl) {
  if (!V.enabled || pl.down > 0) return;
  const hot = !shop.suit && ringAt(pl.x, pl.z) === RING_VOLCANO;
  heat.value = hot ? Math.min(1, heat.value + dt / V.heatTime) : Math.max(0, heat.value - (dt * V.coolMul) / V.heatTime);
  heat.warnFor = heat.value >= V.warnAt ? heat.warnFor + dt : 0;
  if (heat.value < 1) return;
  // Full: a knockdown thrown inward (away from a point just outside the player), the meter to half.
  if (heat.warnFor < MIN_TELL - 1e-6) heat.badKnocks++;
  heat.knocks++;
  heat.value = V.afterKnock;
  heat.warnFor = 0;
  applyGas(0, pl, pl.x * 1.05, pl.z * 1.05);
}

// The bar: one element, written only when its step or its flashing changes.
// HOT
export function drawHeat() {
  if (!V.enabled) return;
  const step = Math.round(heat.value * V.barSteps);
  const warn = heat.value >= V.warnAt;
  if (step === shown.step && warn === shown.warn) return;
  if ((step > 0) !== (shown.step > 0)) dom.heatBar.classList.toggle('is-hidden', step === 0);
  if (warn !== shown.warn) dom.heatBar.classList.toggle('is-warn', warn);
  shown.step = step;
  shown.warn = warn;
  dom.heatFill.style.setProperty('--w', WIDTHS[step]);
}

// Always-true heat rules (test runs). Allocates only on a failure.
export function checkHeat(violations) {
  if (!(heat.value >= 0 && heat.value <= 1)) violations.push('heat ' + heat.value);
  if (heat.badKnocks > 0) violations.push('heat knockdown without a full tell: ' + heat.badKnocks);
}

// Test hooks only (allocate): the meter, and a planted short warning.
export function heatInfo() {
  return { ...heat, shownStep: shown.step, barHidden: dom.heatBar.classList.contains('is-hidden'), barWarn: dom.heatBar.classList.contains('is-warn') };
}

export function breakHeatForTest() {
  heat.value = 0.999;
  heat.warnFor = 0;
}
