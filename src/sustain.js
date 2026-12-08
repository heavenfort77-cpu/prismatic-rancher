// ===== SUSTAIN =====
// Batch 4a (GDD 7, 12; ADR 0004 one kill, two sustain; stated assumptions GDD 14 items 46 to
// 52): tap and trim pen modes. Each fed unicorn in a tap pen fills the pen's tank with Rainbow
// Fuel; each fed unicorn in a trim pen regrows its horn, and every grown horn drops
// Horn-Shrapnel in the pen's bin. Hunger pauses the clocks (no reset); an empty slot's clock
// is 0. A full store stops its pen. The player collects a store at the pen panel; it banks
// straight into the resources (no debris: debris is the pay of a pop only). Switching a pen's
// mode banks what its store holds. Play time only (away progress joins in batch 4f).
import { CONFIG } from './config.js';
import { hasTrait, FIZZ, SPIKE } from './genes.js';
import { ranch, bankResource, FUEL, SHRAP } from './ranch.js';
import { feed, FED } from './feed.js';
import { markEvent } from './perf.js';

const S = CONFIG.sustain;
const P = CONFIG.pens;
const STEPS = CONFIG.rarity.steps;
export const BREED = 0;
export const TAP = 1;
export const TRIM = 2;
export const sustain = {
  version: 0, dirty: false, made: 0, collected: 0,
  // Seconds toward the next drip (tap) or grown horn (trim), per pen slot.
  clock: new Float32Array(P.max * P.slots),
  // What each pen's store holds (its kind comes from the pen's mode).
  store: new Int32Array(P.max),
  // The mode each pen had at the last step: a change banks the store.
  lastMode: new Uint8Array(P.max),
};

// Empty stores and clocks, or the saved ones (a store only in a tap or trim pen; missing
// fields: defaults).
export function resetSustain(save) {
  const s = save && typeof save === 'object' ? save : {};
  const clock = Array.isArray(s.clock) ? s.clock : [];
  const store = Array.isArray(s.store) ? s.store : [];
  for (let i = 0; i < sustain.clock.length; i++) {
    const c = Number(clock[i]);
    const m = ranch.mode[(i / P.slots) | 0];
    const cap = m === TAP ? S.tapTime : m === TRIM ? S.trimTime : 0;
    sustain.clock[i] = Number.isFinite(c) && ranch.slotColor[i] >= 0 && cap > 0 ? Math.max(0, Math.min(cap, c)) : 0;
  }
  for (let p = 0; p < P.max; p++) {
    const n = Number(store[p]);
    sustain.store[p] = p < ranch.pens && Number.isFinite(n) ? Math.max(0, Math.min(capOf(ranch.mode[p]), Math.floor(n))) : 0;
    sustain.lastMode[p] = ranch.mode[p];
  }
  sustain.made = 0;
  sustain.collected = 0;
  sustain.dirty = false;
  sustain.version++;
}

// The saved part (written on save events, never per frame).
export function sustainSave() {
  return { clock: Array.from(sustain.clock, (v) => Math.round(v * 10) / 10), store: Array.from(sustain.store) };
}

// The most a pen's store holds in mode m (0 for breed: breed pens have no store).
// HOT
export function capOf(m) {
  return m === TAP ? S.tapCap : m === TRIM ? S.trimCap : 0;
}

// Seconds per drip or horn in mode m.
// HOT
export function timeOf(m) {
  return m === TAP ? S.tapTime : S.trimTime;
}

// True when pen p produces now: an owned tap or trim pen, fed, its store not full.
// HOT
export function producing(p) {
  const m = ranch.mode[p];
  if (!S.enabled || p >= ranch.pens || (m !== TAP && m !== TRIM)) return false;
  if (sustain.store[p] >= capOf(m)) return false;
  if (CONFIG.feed.enabled && feed.phase[p] !== FED) return false;
  return ranch.slotColor[p * P.slots] >= 0 || ranch.slotColor[p * P.slots + 1] >= 0;
}

// What one drip or horn of slot i pays: 1, +1 per sustainStep rarity steps past red, Fizz
// (tap) or Spike (trim) +1, a big type x2.
// HOT
export function amountOf(i, m) {
  const g = ranch.slotGene[i];
  const extra = m === TAP ? (hasTrait(g, FIZZ) ? S.fizzTap : 0) : hasTrait(g, SPIKE) ? S.spikeTrim : 0;
  const n = 1 + Math.floor((STEPS[ranch.slotColor[i]] - 1) / S.perSteps) + extra;
  return ranch.slotBig[i] ? n * S.bigMult : n;
}

// Play time only (the loop does not step while paused or closed).
// HOT
export function stepSustain(dt) {
  if (!S.enabled) return;
  for (let p = 0; p < P.max; p++) {
    const m = ranch.mode[p];
    if (m !== sustain.lastMode[p]) {
      bankStore(p, sustain.lastMode[p]);
      sustain.lastMode[p] = m;
      sustain.clock[p * P.slots] = 0;
      sustain.clock[p * P.slots + 1] = 0;
    }
    const on = producing(p);
    for (let k = 0; k < P.slots; k++) {
      const i = p * P.slots + k;
      if (ranch.slotColor[i] < 0 || p >= ranch.pens || (m !== TAP && m !== TRIM)) {
        sustain.clock[i] = 0;
        continue;
      }
      if (!on || sustain.store[p] >= capOf(m)) continue;
      sustain.clock[i] += dt;
      if (sustain.clock[i] < timeOf(m)) continue;
      sustain.clock[i] = 0;
      const add = Math.min(amountOf(i, m), capOf(m) - sustain.store[p]);
      sustain.store[p] += add;
      sustain.made += add;
      markEvent(m === TAP ? 'drip' : 'horn');
      sustain.version++;
    }
  }
}

// Collects pen p's store into the resources (the panel's third row). False when empty.
export function collect(p) {
  if (!S.enabled || p < 0 || p >= ranch.pens || sustain.store[p] <= 0) return false;
  bankStore(p, ranch.mode[p]);
  return true;
}

// Banks pen p's store as the resource of mode m (Fuel for tap, Shrapnel for trim).
function bankStore(p, m) {
  const n = sustain.store[p];
  if (n <= 0) return;
  sustain.store[p] = 0;
  sustain.collected += n;
  if (m === TAP || m === TRIM) bankResource(m === TAP ? FUEL : SHRAP, n);
  sustain.dirty = true;
  sustain.version++;
}

// True once when a store was collected or banked (a save is wanted); clears the flag.
export function takeSustainDirty() {
  const d = sustain.dirty;
  sustain.dirty = false;
  return d;
}

// Always-true tap and trim rules, checked every step in test runs. Allocates only on a failure.
export function checkSustain(violations) {
  for (let p = 0; p < P.max; p++) {
    const m = ranch.mode[p];
    if (sustain.store[p] < 0 || sustain.store[p] > capOf(m)) violations.push('pen ' + p + ' store ' + sustain.store[p] + ' out of range for mode ' + m);
    if (p >= ranch.pens && sustain.store[p] !== 0) violations.push('store in an unowned pen ' + p);
    for (let k = 0; k < P.slots; k++) {
      const i = p * P.slots + k;
      const c = sustain.clock[i];
      if (c < 0 || c > ((m === TAP || m === TRIM) ? timeOf(m) : 0)) violations.push('sustain clock ' + c + ' out of range in slot ' + i);
      if (ranch.slotColor[i] < 0 && c !== 0) violations.push('sustain clock running in empty slot ' + i);
    }
  }
}

// Test hook only: breaks one sustain rule so the monitor is proven to fire.
export function breakSustainForTest() {
  sustain.store[0] = -1;
}

// Test hook snapshot (read-only).
export function sustainInfo() {
  return { clock: Array.from(sustain.clock), store: Array.from(sustain.store), made: sustain.made, collected: sustain.collected };
}
