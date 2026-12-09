// ===== BREED =====
// Batch 3c (GDD 6, 7, 12; stated assumptions GDD 14 items 36 to 45): a breed pen holding two
// fed unicorns makes a foal every CONFIG.breed.time seconds of play. Hunger pauses the clock.
// The foal takes one parent's colour (rare colours can fade a step) and size, and inherits
// each parent trait at even odds; inherited traits fade at the pen's fade odds, which rise
// per bred generation and drop back when a wild catch is crossed in. A foal goes to the first
// free pen slot; with none free, its pen holds it (a small box in the pen) until one opens.
// Genes (traits, generation, bred) live in genes.js.
import { keepUnicorn } from './book.js';
import { CONFIG } from './config.js';
import { TRAITS, hasTrait, genOf, isBred, packGene, cleanGene, countBits, fadeOdds } from './genes.js';
import { ranch, placeInPen } from './ranch.js';
import { feed, FED } from './feed.js';
import { markEvent } from './perf.js';
import { treats, useCharge } from './treats.js';

const B = CONFIG.breed;
const P = CONFIG.pens;
const R = CONFIG.rarity;
export const breed = {
  version: 0, dirty: false, births: 0, held: 0,
  // Foals made (4f: counted for the welcome-back card).
  made: 0,
  clock: new Float32Array(P.max), holdColor: new Int8Array(P.max), holdBig: new Uint8Array(P.max), holdGene: new Int32Array(P.max),
};

// Fresh clocks, or the saved ones; a held foal comes back held (missing fields: defaults).
export function resetBreed(save) {
  const s = save && typeof save === 'object' ? save : {};
  const clock = Array.isArray(s.clock) ? s.clock : [];
  const hold = Array.isArray(s.hold) ? s.hold : [];
  breed.held = 0;
  for (let i = 0; i < P.max; i++) {
    const c = Number(clock[i]);
    breed.clock[i] = Number.isFinite(c) ? Math.max(0, Math.min(B.time, c)) : 0;
    breed.holdColor[i] = -1;
    breed.holdBig[i] = 0;
    breed.holdGene[i] = 0;
    const h = hold[i];
    if (i >= ranch.pens || !Array.isArray(h) || !Number.isInteger(h[0]) || h[0] < 0 || h[0] >= R.colors.length) continue;
    const g = cleanGene(h[2]);
    if (!isBred(g)) continue;
    breed.holdColor[i] = h[0];
    breed.holdBig[i] = h[1] ? 1 : 0;
    breed.holdGene[i] = g;
    breed.held++;
  }
  breed.births = 0;
  breed.made = 0;
  breed.dirty = false;
  breed.version++;
}

// The saved part (written on save events, never per frame).
export function breedSave() {
  const hold = [];
  for (let i = 0; i < P.max; i++) hold.push(breed.holdColor[i] < 0 ? null : [breed.holdColor[i], breed.holdBig[i], breed.holdGene[i]]);
  return { clock: Array.from(breed.clock, (v) => Math.round(v * 10) / 10), hold };
}

// True when pen p breeds now: an owned pen in breed mode, two unicorns, fed, no held foal.
// HOT
export function breeding(p) {
  if (!B.enabled || p >= ranch.pens || ranch.mode[p] !== 0 || breed.holdColor[p] >= 0) return false;
  if (ranch.slotColor[p * P.slots] < 0 || ranch.slotColor[p * P.slots + 1] < 0) return false;
  return !CONFIG.feed.enabled || feed.phase[p] === FED;
}

// Play time only (the loop does not step while paused or closed).
// HOT
export function stepBreed(dt) {
  if (!B.enabled) return;
  for (let p = 0; p < ranch.pens; p++) {
    if (breed.holdColor[p] >= 0) {
      deliverHeld(p);
      continue;
    }
    if (ranch.slotColor[p * P.slots] < 0 || ranch.slotColor[p * P.slots + 1] < 0) {
      breed.clock[p] = 0;
      continue;
    }
    if (!breeding(p)) continue;
    // A Love-Heart Melon charge (4c.2) runs the clock faster for this foal; fade odds unchanged.
    breed.clock[p] = Math.min(B.time, breed.clock[p] + (treats.melon[p] > 0 ? dt * CONFIG.treats.melonSpeed : dt));
    if (breed.clock[p] < B.time) continue;
    breed.clock[p] = 0;
    useCharge(treats.melon, p);
    makeFoal(p);
  }
}

// A held foal moves into the first free pen slot as soon as one opens.
// HOT
function deliverHeld(p) {
  if (!placeInPen(breed.holdColor[p], breed.holdBig[p] === 1, breed.holdGene[p], true)) return;
  breed.holdColor[p] = -1;
  breed.holdBig[p] = 0;
  breed.holdGene[p] = 0;
  breed.held--;
  breed.births++;
  breed.dirty = true;
  breed.version++;
  ranch.version++;
}

// The foal rolled last by rollFoal (reused, no allocation per foal).
export const foal = { color: 0, big: 0, gene: 0 };

// A foal of parents a and b (colour, big 0 or 1, gene each): colour and size from one parent
// each (a rare colour can fade a step), traits inherited and faded, one generation on, bred.
// HOT
export function rollFoal(ca, ba, ga, cb, bb, gb) {
  const fade = fadeOdds(ga, gb);
  let color = Math.random() < 0.5 ? ca : cb;
  if (color >= B.colorFadeFrom && Math.random() < fade) color = fadedColor(color);
  foal.color = color;
  foal.big = Math.random() < 0.5 ? ba : bb;
  foal.gene = packGene(foalTraits(ga, gb, fade), Math.min(genOf(ga), genOf(gb)) + 1, true);
}

// The foal of pen p, held by the pen, then moved to a free slot if there is one.
// HOT
function makeFoal(p) {
  const i = p * P.slots;
  rollFoal(ranch.slotColor[i], ranch.slotBig[i], ranch.slotGene[i], ranch.slotColor[i + 1], ranch.slotBig[i + 1], ranch.slotGene[i + 1]);
  markEvent('foal');
  breed.made++;
  // 5d: a birth keeps the foal's colour and traits in the trait book (held and away births too).
  keepUnicorn(foal.color, foal.gene);
  breed.holdColor[p] = foal.color;
  breed.holdBig[p] = foal.big;
  breed.holdGene[p] = foal.gene;
  breed.held++;
  breed.dirty = true;
  breed.version++;
  deliverHeld(p);
  ranch.version++;
}

// Each parent trait passes at even odds; each passed trait can fade; at most maxTraits stay
// (extras are dropped at random).
// HOT
function foalTraits(a, b, fade) {
  let t = 0;
  for (let k = 0; k < TRAITS; k++) {
    const pass = (hasTrait(a, k) && Math.random() < B.inherit) || (hasTrait(b, k) && Math.random() < B.inherit);
    if (pass && Math.random() >= fade) t |= 1 << k;
  }
  let n = countBits(t);
  while (n > B.maxTraits) {
    let r = (Math.random() * n) | 0;
    for (let k = 0; k < TRAITS; k++) {
      if (!hasTrait(t, k) || r-- > 0) continue;
      t &= ~(1 << k);
      break;
    }
    n--;
  }
  return t;
}

// The colour one rarity step commoner (black and bone-white share a step, so both fade to pink).
// HOT
export function fadedColor(c) {
  for (let i = c - 1; i >= 0; i--) if (R.steps[i] < R.steps[c]) return i;
  return 0;
}

// True once when a foal arrived or was held (a save is wanted); clears the flag.
export function takeBreedDirty() {
  const d = breed.dirty;
  breed.dirty = false;
  return d;
}

// Always-true breeding rules, checked every step in test runs. Allocates only on a failure.
export function checkBreed(violations) {
  let held = 0;
  for (let p = 0; p < P.max; p++) {
    if (breed.clock[p] < 0 || breed.clock[p] > B.time) violations.push('breed clock out of range in pen ' + p);
    if (breed.holdColor[p] < 0) continue;
    held++;
    if (p >= ranch.pens) violations.push('foal held by an unowned pen ' + p);
    if (!isBred(breed.holdGene[p])) violations.push('held foal not marked bred in pen ' + p);
  }
  if (held !== breed.held) violations.push('held foal count ' + held + ' != ' + breed.held);
  for (let i = 0; i < ranch.slotColor.length; i++) {
    const g = ranch.slotGene[i];
    if (ranch.slotColor[i] < 0 ? g !== 0 : cleanGene(g) !== g) violations.push('bad gene ' + g + ' in slot ' + i);
  }
}

// Test hook (read-only: only Math.random advances): n foals of the given parents.
export function rollFoalsForTest(n, ca, ba, ga, cb, bb, gb) {
  const out = { color: [], big: [], gene: [] };
  for (let k = 0; k < n; k++) {
    rollFoal(ca, ba, ga, cb, bb, gb);
    out.color.push(foal.color);
    out.big.push(foal.big);
    out.gene.push(foal.gene);
  }
  return out;
}



// Test hook snapshot (read-only).
export function breedInfo() {
  return { clock: Array.from(breed.clock), holdColor: Array.from(breed.holdColor), holdBig: Array.from(breed.holdBig), holdGene: Array.from(breed.holdGene), held: breed.held, births: breed.births };
}
