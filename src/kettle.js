// ===== KETTLE =====
// Batch 4d (GDD 5 bait, GDD 7 candy kettle; stated assumptions GDD 14 items 90 to 99): stand at
// the kettle beside the counter; the panel picks a sweet (key 1, found sweets) and an optional
// spice (key 2, none or a found spice), and Mix (key 3) takes one timing tap on a sweep: in the
// sweet zone the bait is strong, outside it average. One mix uses one sweet and the spice and
// puts mixYield portions of that recipe in the bait bag (hunt.js); a different recipe tips the
// bag first (the button reads Swap). The kettle is one small static box (one draw call).
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { crops } from './crops.js';
import { hunt } from './hunt.js';
import { markEvent } from './perf.js';

const K = CONFIG.kettle;
const B = CONFIG.bait;
// Lure per crop id, built once at load: the rarity colour of a sweet, the trait bit of a spice (-1 otherwise).
const COLOR_OF = new Int8Array(CONFIG.crops.kind.length).fill(-1);
const TRAIT_OF = new Int8Array(CONFIG.crops.kind.length).fill(-1);
K.sweets.forEach((c, i) => { COLOR_OF[c] = K.sweetColor[i]; });
K.spices.forEach((c, i) => { TRAIT_OF[c] = K.spiceTrait[i]; });
export const kettle = { version: 0, sweet: -1, spice: -1, sweepT: 0, mark: 0, sweeping: false, mixes: 0, hits: 0, swaps: 0, stirs: 0 };

export function makeKettle(scene, mats) {
  if (!K.enabled) return;
  const [w, h, d] = K.size;
  const g = new THREE.BoxGeometry(w, h, d).translate(K.x, h / 2, K.z);
  const c = new THREE.Color(CONFIG.colors.kettle);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  const mesh = new THREE.Mesh(g, mats.solid);
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
}

// Fresh kettle, or the saved choices (a choice that is not a sweet or spice is dropped).
export function resetKettle(save) {
  const s = save && typeof save === 'object' ? save : {};
  kettle.sweet = K.sweets.includes(s.sweet) ? s.sweet : -1;
  kettle.spice = K.spices.includes(s.spice) ? s.spice : -1;
  kettle.sweepT = kettle.mark = 0;
  kettle.sweeping = false;
  kettle.mixes = kettle.hits = kettle.swaps = kettle.stirs = 0;
  kettle.version++;
}

export function kettleSave() {
  return { sweet: kettle.sweet, spice: kettle.spice };
}

// True when x,z is at the kettle (its panel opens).
// HOT
export function atKettle(x, z) {
  return K.enabled && (x - K.x) * (x - K.x) + (z - K.z) * (z - K.z) <= K.radius * K.radius;
}

// The rarity colour a sweet lures, and the trait bit a spice lures (-1 for none).
// HOT
export function sweetColor(c) {
  return c < 0 ? -1 : COLOR_OF[c];
}

// HOT
export function spiceTrait(c) {
  return c < 0 ? -1 : TRAIT_OF[c];
}

// True when a mix of the chosen recipe would put the bag over its size (same recipe, full).
// HOT
function bagFull() {
  return hunt.bait >= B.stack && sameRecipe();
}

// True when the bag already holds the chosen recipe (any grade).
// HOT
export function sameRecipe() {
  return hunt.baitGrade > 0 && hunt.baitColor === sweetColor(kettle.sweet) && hunt.baitTrait === spiceTrait(kettle.spice);
}

// True when a mix can be made now: a sweet chosen and held, the spice (if any) held, room in the bag.
// HOT
export function canMix() {
  if (!K.enabled || kettle.sweet < 0 || crops.store[kettle.sweet] <= 0) return false;
  if (kettle.spice >= 0 && crops.store[kettle.spice] <= 0) return false;
  return !bagFull();
}

// The mix sweep runs while the kettle panel is open and a mix can be made; it repeats until tapped.
// HOT
export function stepKettle(dt, open) {
  if (!K.enabled) return;
  if (kettle.sweet < 0 && open) firstSweet();
  const on = open && canMix();
  if (on !== kettle.sweeping) {
    kettle.sweeping = on;
    kettle.sweepT = kettle.mark = 0;
    kettle.version++;
  }
  if (!on) return;
  kettle.sweepT = (kettle.sweepT + dt) % K.sweepTime;
  kettle.mark = kettle.sweepT / K.sweepTime;
}

// Chooses the first found sweet when none is chosen yet.
function firstSweet() {
  for (const c of K.sweets) {
    if (!crops.found[c]) continue;
    kettle.sweet = c;
    kettle.version++;
    return;
  }
}

// A kettle panel pick: 1 the next found sweet, 2 the next spice (none, then each found one),
// 3 mix. True when anything changed.
export function kettlePick(pick) {
  if (!K.enabled) return false;
  if (pick === 1) return cycle(K.sweets, 'sweet', false);
  if (pick === 2) return cycle(K.spices, 'spice', true);
  if (pick === 3) return mix();
  return false;
}

function cycle(list, key, allowNone) {
  const at = list.indexOf(kettle[key]);
  for (let n = 1; n <= list.length + 1; n++) {
    const i = (at + n) % (list.length + 1);
    if (i === list.length) {
      if (!allowNone) continue;
      if (kettle[key] === -1) return false;
      kettle[key] = -1;
      kettle.version++;
      return true;
    }
    if (!crops.found[list[i]]) continue;
    if (kettle[key] === list[i]) return false;
    kettle[key] = list[i];
    kettle.version++;
    return true;
  }
  return false;
}

// One mix: graded by the sweep marker (sweet zone strong, else average); the sweet and spice
// are used; the bag gets mixYield portions (a different recipe tips the bag first; the same
// recipe keeps the weaker grade).
function mix() {
  if (!canMix()) return false;
  applyMix(kettle.mark >= K.zoneFrom && kettle.mark <= K.zoneTo ? 2 : 1);
  kettle.sweepT = kettle.mark = 0;
  kettle.version++;
  return true;
}

// 4g.1: the machine's kettle stirrer mixes one average batch of the chosen recipe, only into an
// empty bag or a bag of the same recipe (it never tips the player's bait). False when it cannot.
export function stirMix() {
  if (!canMix() || (hunt.bait > 0 && !sameRecipe())) return false;
  applyMix(1);
  kettle.stirs++;
  kettle.version++;
  return true;
}

// One mix of the chosen recipe at grade (2 strong, 1 average): the sweet and spice used, the
// portions added (the weaker grade on the same recipe, else the bag tipped first).
function applyMix(grade) {
  const same = sameRecipe() && hunt.bait > 0;
  if (!same && hunt.bait > 0) kettle.swaps++;
  hunt.baitGrade = same ? Math.min(hunt.baitGrade, grade) : grade;
  hunt.baitColor = sweetColor(kettle.sweet);
  hunt.baitTrait = spiceTrait(kettle.spice);
  hunt.bait = Math.min(B.stack, (same ? hunt.bait : 0) + K.mixYield);
  crops.store[kettle.sweet]--;
  if (kettle.spice >= 0) crops.store[kettle.spice]--;
  crops.version++;
  crops.dirty = true;
  hunt.cartVersion++;
  kettle.mixes++;
  if (grade === 2) kettle.hits++;
  markEvent('mix');
}

// Always-true kettle rules, checked every step in test runs. Allocates only on a failure.
export function checkKettle(violations) {
  if (kettle.sweet !== -1 && !K.sweets.includes(kettle.sweet)) violations.push('kettle sweet ' + kettle.sweet);
  if (kettle.spice !== -1 && !K.spices.includes(kettle.spice)) violations.push('kettle spice ' + kettle.spice);
  if (kettle.mark < 0 || kettle.mark > 1) violations.push('kettle mark ' + kettle.mark);
}

// Test hook only: breaks one kettle rule so the monitor is proven to fire.
export function breakKettleForTest() {
  kettle.sweet = 99;
}

// Test hook snapshot (read-only; allocates).
export function kettleInfo() {
  return { sweet: kettle.sweet, spice: kettle.spice, mark: kettle.mark, sweeping: kettle.sweeping, mixes: kettle.mixes, hits: kettle.hits, swaps: kettle.swaps, stirs: kettle.stirs, bait: hunt.bait, color: hunt.baitColor, trait: hunt.baitTrait, grade: hunt.baitGrade };
}
