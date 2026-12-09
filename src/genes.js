// ===== GENES =====
// Batch 3c: every unicorn carries a gene number: 7 trait bits (the placeholder traits, one per
// spice family, GDD 12), 5 generation bits and 1 bred bit. A leaf module (CONFIG only), so the
// cart, posts, pens, conveyor and wild unicorns can all read genes without import cycles.
import { CONFIG } from './config.js';

const B = CONFIG.breed;
// Trait bit order (GDD 12 placeholder traits, one per spice family).
export const FIZZ = 0;
export const HEAT = 1;
export const SPIKE = 2;
export const SWIRL = 3;
export const PUFF = 4;
export const HUSH = 5;
export const GLOW = 6;
export const TRAITS = 7;
const TRAIT_MASK = (1 << TRAITS) - 1;
const GEN_SHIFT = 7;
const GEN_MAX = 31;
const BRED_BIT = 1 << 12;
// 6a.1: races run (wear), three bits; a foal starts at 0.
const WEAR_SHIFT = 13;
const WEAR_TOP = 7;
const GENE_MASK = (WEAR_TOP << WEAR_SHIFT) | BRED_BIT | (GEN_MAX << GEN_SHIFT) | TRAIT_MASK;

// HOT
export function hasTrait(g, k) {
  return ((g >> k) & 1) === 1;
}

// HOT
export function traitsOf(g) {
  return g & TRAIT_MASK;
}

// HOT
export function genOf(g) {
  return (g >> GEN_SHIFT) & GEN_MAX;
}

// HOT
export function isBred(g) {
  return (g & BRED_BIT) !== 0;
}

// Races this unicorn has run (6a.1).
// HOT
export function wearOf(g) {
  return (g >> WEAR_SHIFT) & WEAR_TOP;
}

// The gene with one more race run.
// HOT
export function addWear(g) {
  return wearOf(g) >= WEAR_TOP ? g : g + (1 << WEAR_SHIFT);
}

export function packGene(traits, gen, bred) {
  return (traits & TRAIT_MASK) | (Math.min(GEN_MAX, Math.max(0, gen)) << GEN_SHIFT) | (bred ? BRED_BIT : 0);
}

// A saved gene with stray bits, too many traits or a bred flag that disagrees with its
// generation is read as a plain wild unicorn (gene 0).
export function cleanGene(v) {
  const g = Number.isInteger(v) ? v : 0;
  if ((g & ~GENE_MASK) !== 0 || countBits(g & TRAIT_MASK) > B.maxTraits) return 0;
  return isBred(g) === genOf(g) > 0 ? g : 0;
}

// HOT
export function countBits(t) {
  let n = 0;
  for (let k = 0; k < TRAITS; k++) n += (t >> k) & 1;
  return n;
}

// Fade odds of a foal whose parents carry genes a and b: per generation, capped. A wild
// parent (generation 0) brings the line back to generation 1.
// HOT
export function fadeOdds(a, b) {
  return Math.min(B.fadeCap, B.fadePerGen * (Math.min(genOf(a), genOf(b)) + 1));
}

// A wild unicorn's traits: 0 to 2 (weights in CONFIG), Glow only in the bog (weights per ring).
export function rollWildGene(place) {
  const n = pickWeighted(B.wildCount, -1);
  // place: 0 meadow (and caverns), 1 bog, 2 volcano (5b.1: Glow at twice its bog weight).
  const w = place === 2 ? B.traitWeightsVolcano : place === 1 || place === true ? B.traitWeightsBog : B.traitWeightsMeadow;
  let t = 0;
  for (let i = 0; i < n; i++) t |= 1 << pickWeighted(w, t);
  return packGene(t, 0, false);
}

// Index picked by weight; bits set in skip are left out (skip -1: none left out).
function pickWeighted(w, skip) {
  let total = 0;
  for (let i = 0; i < w.length; i++) if (skip < 0 || !hasTrait(skip, i)) total += w[i];
  let r = Math.random() * total;
  for (let i = 0; i < w.length; i++) {
    if (skip >= 0 && hasTrait(skip, i)) continue;
    r -= w[i];
    if (r < 0) return i;
  }
  return 0;
}

