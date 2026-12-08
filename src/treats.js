// ===== TREATS =====
// Batch 4c.2 (GDD 7 non-bait crops, GDD 12; stated assumptions GDD 14 items 76 to 86): the
// charges a treat leaves behind. A Love-Heart Melon speeds a breed pen's next foal, a Soda Bean
// adds Fuel to a tap pen's next drips, a Rock-Candy Carrot speeds a trim pen's next horns,
// Popping Corn loaded at the intake makes the next pop bigger. Giving a treat is feed.js
// (giveTreat); the effects are read where they happen (breed.js, sustain.js, harvester.js).
// Leaf module: imports no game module, so it cannot change their evaluation order (3c lesson).
import { CONFIG } from './config.js';

const T = CONFIG.treats;
const PM = CONFIG.pens.max;
export const treats = {
  version: 0, dirty: false, given: 0, used: 0,
  // Per pen: foals left at melon speed, drips left with the soda bonus, horns left at carrot speed.
  melon: new Uint8Array(PM), soda: new Uint8Array(PM), carrot: new Uint8Array(PM),
  // 1 while a Popping Corn is loaded for the next pop.
  corn: 0,
};

// Fresh charges, or the saved ones (a save from before 4c.2 has none). Bad values: clamped.
export function resetTreats(save) {
  const s = save && typeof save === 'object' ? save : {};
  fill(treats.melon, s.melon, T.melonMax);
  fill(treats.soda, s.soda, T.sodaMax);
  fill(treats.carrot, s.carrot, T.carrotMax);
  treats.corn = s.corn === 1 ? 1 : 0;
  treats.given = treats.used = 0;
  treats.dirty = false;
  treats.version++;
}

function fill(arr, src, max) {
  const a = Array.isArray(src) ? src : [];
  for (let p = 0; p < PM; p++) {
    const v = Number(a[p]);
    arr[p] = Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
  }
}

// The saved part (written on save events, never per frame).
export function treatsSave() {
  return { melon: Array.from(treats.melon), soda: Array.from(treats.soda), carrot: Array.from(treats.carrot), corn: treats.corn };
}

// One charge of arr[p] used up (a foal made, a drip with the bonus, a horn grown).
// HOT
export function useCharge(arr, p) {
  if (arr[p] === 0) return false;
  arr[p]--;
  treats.used++;
  treats.version++;
  treats.dirty = true;
  return true;
}

// The loaded corn used by a pop; true when one was loaded.
// HOT
export function useCorn() {
  if (treats.corn === 0) return false;
  treats.corn = 0;
  treats.used++;
  treats.version++;
  treats.dirty = true;
  return true;
}

// True once when the charges changed in a way worth a save; clears the flag.
export function takeTreatsDirty() {
  const d = treats.dirty;
  treats.dirty = false;
  return d;
}

// Always-true treat rules, checked every step in test runs. Allocates only on a failure.
export function checkTreats(violations) {
  for (let p = 0; p < PM; p++) {
    if (treats.melon[p] > T.melonMax) violations.push('melon charges ' + treats.melon[p] + ' in pen ' + p);
    if (treats.soda[p] > T.sodaMax) violations.push('soda charges ' + treats.soda[p] + ' in pen ' + p);
    if (treats.carrot[p] > T.carrotMax) violations.push('carrot charges ' + treats.carrot[p] + ' in pen ' + p);
  }
  if (treats.corn !== 0 && treats.corn !== 1) violations.push('corn ' + treats.corn);
}

// Test hook only: breaks one treat rule so the monitor is proven to fire.
export function breakTreatsForTest() {
  treats.melon[0] = T.melonMax + 1;
}

// Test hook snapshot (read-only; allocates).
export function treatsInfo() {
  return { melon: Array.from(treats.melon), soda: Array.from(treats.soda), carrot: Array.from(treats.carrot), corn: treats.corn, given: treats.given, used: treats.used };
}
