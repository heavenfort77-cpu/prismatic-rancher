// ===== SUSTAIN =====
// Batch 4a (GDD 7, 12; ADR 0004 one kill, two sustain; stated assumptions GDD 14 items 46 to
// 52): tap and trim pen modes. Each fed unicorn in a tap pen fills the pen's tank with Rainbow
// Fuel; hunger pauses the clocks (no reset); an empty slot's clock is 0; a full tank stops its
// pen. The player collects a tank at the pen panel; it banks straight into the resources (no
// debris: debris is the pay of a pop only). Switching a pen's mode banks what it holds.
// Batch 4b.1 (owner grill 2026-12-08, GDD 12; stated assumptions GDD 14 items 60 to 66): horn
// trim is an action. Each fed unicorn in a trim pen grows one horn and holds it, regrowing no
// more until it is trimmed (the 4a bin is gone). At the open trim pen the trim tap's marker
// sweeps like the pop tap's; one tap trims one grown horn: inside the sweet zone x1.5, outside
// the plain amount. The box hops and a pooled horn chip flies (placeholder gag until the art
// pass). Play time only (away progress joins in batch 4f).
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { hasTrait, FIZZ, SPIKE } from './genes.js';
import { ranch, bankResource, slotMatrix, liftSlot, FUEL, SHRAP } from './ranch.js';
import { penX } from './yard.js';
import { feed, FED } from './feed.js';
import { markEvent } from './perf.js';
import { treats, useCharge } from './treats.js';

const S = CONFIG.sustain;
const P = CONFIG.pens;
const STEPS = CONFIG.rarity.steps;
const PS = P.max * P.slots;
export const BREED = 0;
export const TAP = 1;
export const TRIM = 2;
export const sustain = {
  version: 0, dirty: false, made: 0, collected: 0,
  // Seconds toward the next drip (tap) or grown horn (trim), per pen slot.
  clock: new Float32Array(PS),
  // What each tap pen's tank holds (trim and breed pens hold no store).
  store: new Int32Array(P.max),
  // The mode each pen had at the last step: a change banks the store or the grown horns.
  lastMode: new Uint8Array(P.max),
  // 4b.1: 1 while slot i holds a grown horn (trim pens only); it does not regrow until trimmed.
  horn: new Uint8Array(PS),
  // The trim sweep at the open trim pen (-1 none): seconds into the sweep and the marker 0 to 1.
  sweepPen: -1, sweepT: 0, mark: 0,
  // Horns grown, hand trims, trims in the sweet zone, the last trim's pay and slot (test hook).
  grown: 0, trims: 0, hits: 0, lastPay: 0, lastSlot: -1,
  // 4e: horns the goblin trimmed (plain pay). 4g.1: tanks the tap pump emptied.
  workerTrims: 0, pumped: 0,
  // Seconds left of each slot's hop (the placeholder trim gag).
  hop: new Float32Array(PS),
  // Bumped when the grown horns change (the horn mesh redraws only then or while hopping).
  hornVersion: 0,
};
// Horn chip pool: position, previous position (drawing interpolates), velocity, time left.
const cX = new Float32Array(S.chips);
const cY = new Float32Array(S.chips);
const cZ = new Float32Array(S.chips);
const cPX = new Float32Array(S.chips);
const cPY = new Float32Array(S.chips);
const cPZ = new Float32Array(S.chips);
const cVX = new Float32Array(S.chips);
const cVY = new Float32Array(S.chips);
const cVZ = new Float32Array(S.chips);
const cT = new Float32Array(S.chips);
let chipNext = 0;
let chipsLive = 0;
let chipsShown = 0;
let horns = null;
let drawnHorns = -1;
let drawnRanch = -1;
const hopShown = new Uint8Array(PS);
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpD = new THREE.Vector3();
const AXIS = new THREE.Vector3(1, 0, 0);
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
// Horn tip in the unicorn's local frame (materials.js grownHorn), where a chip starts.
const TIP = new THREE.Vector3(0, 1.38, -1.7);
// Moves the grownHorn cone (placed at the head in the unicorn frame) to the origin for a chip.
const CHIP_SHIFT = new THREE.Matrix4().makeTranslation(0, -1.38, 1.35);

// Grown horns and flying chips share one instanced mesh (one draw call in the yard).
export function makeSustain(scene, mats, geos) {
  horns = new THREE.InstancedMesh(geos.grownHorn, mats.sprite, PS + S.chips);
  horns.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  horns.matrixAutoUpdate = false;
  const gold = new THREE.Color(S.hornColor);
  for (let i = 0; i < PS + S.chips; i++) {
    horns.setMatrixAt(i, HIDE);
    horns.setColorAt(i, gold);
  }
  // Pens sit in the yard; chips land within a few metres: a sphere over the yard (rule 35).
  horns.boundingSphere = new THREE.Sphere(new THREE.Vector3(penX(P.max / 2), 0, P.z), P.max * P.spacing + 6);
  horns.visible = false;
  scene.add(horns);
}

// Empty tanks, clocks and horns, or the saved ones (a tank only in a tap pen, a horn only on a
// unicorn in a trim pen; missing fields: defaults). A version 11 trim bin is banked as
// Horn-Shrapnel (4b.1 removed the bin).
export function resetSustain(save) {
  const s = save && typeof save === 'object' ? save : {};
  const clock = Array.isArray(s.clock) ? s.clock : [];
  const store = Array.isArray(s.store) ? s.store : [];
  const horn = Array.isArray(s.horn) ? s.horn : [];
  for (let i = 0; i < PS; i++) {
    const p = (i / P.slots) | 0;
    const m = ranch.mode[p];
    const here = p < ranch.pens && ranch.slotColor[i] >= 0;
    sustain.horn[i] = here && m === TRIM && horn[i] === 1 ? 1 : 0;
    const c = Number(clock[i]);
    const cap = m === TAP || m === TRIM ? timeOf(m) : 0;
    sustain.clock[i] = Number.isFinite(c) && here && cap > 0 && !sustain.horn[i] ? Math.max(0, Math.min(cap, c)) : 0;
    sustain.hop[i] = 0;
  }
  let oldBin = 0;
  for (let p = 0; p < P.max; p++) {
    const n = Number(store[p]);
    const ok = p < ranch.pens && Number.isFinite(n);
    sustain.store[p] = ok && ranch.mode[p] === TAP ? Math.max(0, Math.min(S.tapCap, Math.floor(n))) : 0;
    if (ok && ranch.mode[p] === TRIM) oldBin += Math.max(0, Math.min(S.oldBinCap, Math.floor(n)));
    sustain.lastMode[p] = ranch.mode[p];
  }
  sustain.made = sustain.collected = sustain.grown = sustain.trims = sustain.workerTrims = sustain.pumped = sustain.hits = sustain.lastPay = 0;
  sustain.lastSlot = sustain.sweepPen = -1;
  sustain.sweepT = sustain.mark = 0;
  sustain.dirty = false;
  if (oldBin > 0) {
    bankResource(SHRAP, oldBin);
    sustain.dirty = true;
  }
  cT.fill(0);
  chipsLive = 0;
  chipsShown = 1;
  hopShown.fill(1);
  sustain.version++;
  sustain.hornVersion++;
}

// The saved part (written on save events, never per frame).
export function sustainSave() {
  return { clock: Array.from(sustain.clock, (v) => Math.round(v * 10) / 10), store: Array.from(sustain.store), horn: Array.from(sustain.horn) };
}

// How many times as fast tap pens fill: the tap pump's level (machine.js); 1 while the game is closed.
export const pull = { tap: 1 };

// The most a pen's store holds in mode m (only a tap pen has a store).
// HOT
export function capOf(m) {
  return m === TAP ? S.tapCap : 0;
}

// Seconds per drip or horn in mode m.
// HOT
export function timeOf(m) {
  return m === TAP ? S.tapTime : S.trimTime;
}

// True when slot i of a pen in mode m makes something now: a unicorn, and in a trim pen no
// grown horn yet.
// HOT
function grows(i, m) {
  return ranch.slotColor[i] >= 0 && (m === TAP || sustain.horn[i] === 0);
}

// Grown horns in pen p (0 to slots).
// HOT
export function grownIn(p) {
  let n = 0;
  for (let k = 0; k < P.slots; k++) n += sustain.horn[p * P.slots + k];
  return n;
}

// True when pen p produces now: an owned tap or trim pen, fed, its tank not full (tap) or a
// unicorn still growing its horn (trim).
// HOT
export function producing(p) {
  const m = ranch.mode[p];
  if (!S.enabled || p >= ranch.pens || (m !== TAP && m !== TRIM)) return false;
  if (sustain.store[p] >= capOf(m) && m === TAP) return false;
  if (CONFIG.feed.enabled && feed.phase[p] !== FED) return false;
  return grows(p * P.slots, m) || grows(p * P.slots + 1, m);
}

// True when every unicorn in trim pen p holds a grown horn (nothing grows until a trim).
// HOT
export function allGrown(p) {
  let any = false;
  for (let k = 0; k < P.slots; k++) {
    const i = p * P.slots + k;
    if (ranch.slotColor[i] < 0) continue;
    if (!sustain.horn[i]) return false;
    any = true;
  }
  return any;
}

// What one drip or horn of slot i pays: 1, +1 per perSteps rarity steps past red, Fizz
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
      if (sustain.lastMode[p] === TRIM) bankHorns(p);
      sustain.lastMode[p] = m;
      sustain.clock[p * P.slots] = 0;
      sustain.clock[p * P.slots + 1] = 0;
    }
    const on = producing(p);
    for (let k = 0; k < P.slots; k++) {
      const i = p * P.slots + k;
      if (ranch.slotColor[i] < 0 || p >= ranch.pens || (m !== TAP && m !== TRIM)) {
        sustain.clock[i] = 0;
        if (sustain.horn[i]) dropHorn(i);
        continue;
      }
      if (!on || !grows(i, m)) continue;
      // A Rock-Candy Carrot charge (4c.2) grows this horn faster.
      sustain.clock[i] = Math.min(timeOf(m), sustain.clock[i] + (m === TAP ? dt * pull.tap : treats.carrot[p] > 0 ? dt * CONFIG.treats.carrotSpeed : dt));
      if (sustain.clock[i] < timeOf(m)) continue;
      sustain.clock[i] = 0;
      if (m === TAP) {
        // A Soda Bean charge (4c.2) adds its bonus to this drip.
        const bonus = useCharge(treats.soda, p) ? CONFIG.treats.sodaBonus : 0;
        const add = Math.min(amountOf(i, m) + bonus, capOf(m) - sustain.store[p]);
        sustain.store[p] += add;
        sustain.made += add;
        markEvent('drip');
      } else {
        sustain.horn[i] = 1;
        useCharge(treats.carrot, p);
        sustain.grown++;
        sustain.hornVersion++;
        markEvent('horn');
      }
      sustain.version++;
    }
  }
  stepSweep(dt);
  stepGag(dt);
}

// A grown horn whose unicorn left the slot (sent, escaped) goes with it, unpaid.
function dropHorn(i) {
  sustain.horn[i] = 0;
  sustain.hornVersion++;
  sustain.version++;
}

// The trim sweep runs while the player stands at an owned trim pen holding a grown horn; it
// repeats until tapped (no tap, no trim: automatic trims are the worker's job, batch 4e).
// HOT
function stepSweep(dt) {
  const p = ranch.open;
  const on = p >= 0 && p < ranch.pens && ranch.mode[p] === TRIM && grownIn(p) > 0;
  if (!on) {
    if (sustain.sweepPen >= 0) {
      sustain.sweepPen = -1;
      sustain.version++;
    }
    return;
  }
  if (sustain.sweepPen !== p) {
    sustain.sweepPen = p;
    sustain.sweepT = 0;
    sustain.version++;
  }
  sustain.sweepT += dt;
  if (sustain.sweepT >= S.sweep) sustain.sweepT -= S.sweep;
  sustain.mark = sustain.sweepT / S.sweep;
}

// The pen panel's third row (tap or key 3): a tap pen collects its tank; a trim pen takes one
// trim tap. False when nothing happened.
export function collect(p) {
  if (!S.enabled || p < 0 || p >= ranch.pens) return false;
  if (ranch.mode[p] === TRIM) return trimTap(p);
  if (sustain.store[p] <= 0) return false;
  bankStore(p, ranch.mode[p]);
  return true;
}

// One trim tap at trim pen p: trims the first grown horn, graded by the sweep marker (inside
// the sweet zone x1.5 rounded, else the plain amount), banked straight into Horn-Shrapnel.
// The sweep restarts for the next horn; the box hops and a chip flies.
function trimTap(p) {
  if (sustain.sweepPen !== p) return false;
  let i = -1;
  for (let k = P.slots - 1; k >= 0; k--) if (sustain.horn[p * P.slots + k]) i = p * P.slots + k;
  if (i < 0) return false;
  const hit = sustain.mark >= S.zoneFrom && sustain.mark <= S.zoneTo;
  trimSlot(i, hit ? S.hitMult : 1);
  sustain.trims++;
  if (hit) sustain.hits++;
  sustain.sweepT = sustain.mark = 0;
  return true;
}

// 4e: the goblin janitor trims slot i's grown horn at the plain amount (GDD 14 item 104); the
// player's sweep is left alone. False when the slot holds no horn in an owned trim pen.
export function workerTrim(i) {
  const p = (i / P.slots) | 0;
  if (!S.enabled || p >= ranch.pens || ranch.mode[p] !== TRIM || !sustain.horn[i]) return false;
  trimSlot(i, 1);
  sustain.workerTrims++;
  // The last horn gone from under the player's sweep: it ends now, not a step later (R3).
  if (sustain.sweepPen === p && grownIn(p) === 0) sustain.sweepPen = -1;
  return true;
}

// Trims slot i's grown horn: pays amountOf x mult (rounded half up), banked straight into
// Horn-Shrapnel; the box hops and a chip flies.
function trimSlot(i, mult) {
  const n = Math.round(amountOf(i, TRIM) * mult);
  sustain.horn[i] = 0;
  sustain.clock[i] = 0;
  bankResource(SHRAP, n);
  sustain.lastPay = n;
  sustain.lastSlot = i;
  sustain.collected += n;
  sustain.hop[i] = S.hopTime;
  launchChip(i);
  sustain.dirty = true;
  sustain.version++;
  sustain.hornVersion++;
  markEvent('trim');
}

// A chip from the pool (the oldest when all fly) leaves slot i's horn tip, forward and up.
function launchChip(i) {
  const c = chipNext;
  chipNext = (chipNext + 1) % S.chips;
  slotMatrix(i, 0, tmpM);
  tmpP.copy(TIP).applyMatrix4(tmpM);
  tmpD.set(0, 0, -1).transformDirection(tmpM);
  cX[c] = cPX[c] = tmpP.x;
  cY[c] = cPY[c] = tmpP.y;
  cZ[c] = cPZ[c] = tmpP.z;
  cVX[c] = tmpD.x * S.chipSpeed;
  cVY[c] = S.chipUp;
  cVZ[c] = tmpD.z * S.chipSpeed;
  cT[c] = S.chipTime;
}

// Hops count down; flying chips move under gravity and hide when their time is up.
// HOT
function stepGag(dt) {
  for (let i = 0; i < PS; i++) if (sustain.hop[i] > 0) sustain.hop[i] = Math.max(0, sustain.hop[i] - dt);
  let live = 0;
  for (let c = 0; c < S.chips; c++) {
    if (cT[c] <= 0) continue;
    cT[c] = Math.max(0, cT[c] - dt);
    cPX[c] = cX[c];
    cPY[c] = cY[c];
    cPZ[c] = cZ[c];
    cVY[c] -= S.chipGravity * dt;
    cX[c] += cVX[c] * dt;
    cY[c] = Math.max(0, cY[c] + cVY[c] * dt);
    cZ[c] += cVZ[c] * dt;
    if (cT[c] > 0) live++;
  }
  chipsLive = live;
}

// Grown horns ride on their unicorns (redrawn when the horns or pens change, or while a box
// hops); chips interpolate between steps. Writes only what changed.
// HOT
export function drawSustain(alpha) {
  if (!horns) return;
  let lifted = false;
  for (let i = 0; i < PS; i++) {
    const h = sustain.hop[i];
    if (h <= 0 && !hopShown[i]) continue;
    liftSlot(i, hopY(h));
    hopShown[i] = h > 0 ? 1 : 0;
    lifted = true;
  }
  let dirty = false;
  if (drawnHorns !== sustain.hornVersion || drawnRanch !== ranch.version || lifted) {
    drawnHorns = sustain.hornVersion;
    drawnRanch = ranch.version;
    for (let i = 0; i < PS; i++) {
      if (!sustain.horn[i]) horns.setMatrixAt(i, HIDE);
      else {
        horns.setMatrixAt(i, slotMatrix(i, hopY(sustain.hop[i]), tmpM));
      }
    }
    dirty = true;
  }
  if (chipsLive > 0 || chipsShown > 0) {
    for (let c = 0; c < S.chips; c++) {
      if (cT[c] <= 0) {
        horns.setMatrixAt(PS + c, HIDE);
        continue;
      }
      tmpP.set(cPX[c] + (cX[c] - cPX[c]) * alpha, cPY[c] + (cY[c] - cPY[c]) * alpha, cPZ[c] + (cZ[c] - cPZ[c]) * alpha);
      tmpQ.setFromAxisAngle(AXIS, (S.chipTime - cT[c]) * 14);
      tmpM.compose(tmpP, tmpQ, tmpS.set(0.8, 0.8, 0.8));
      // The cone sits at the horn spot in its own frame: shift it so the chip turns about itself.
      tmpM.multiply(CHIP_SHIFT);
      horns.setMatrixAt(PS + c, tmpM);
    }
    chipsShown = chipsLive;
    dirty = true;
  }
  if (!dirty) return;
  horns.instanceMatrix.needsUpdate = true;
  horns.visible = chipsLive > 0 || anyHorn();
}
// Height of a hop with h seconds left (0 when not hopping).
// HOT
function hopY(h) {
  return h > 0 ? Math.sin((1 - h / S.hopTime) * Math.PI) * S.hopHeight : 0;
}

// HOT
function anyHorn() {
  for (let i = 0; i < PS; i++) if (sustain.horn[i]) return true;
  return false;
}

// Banks tap pen p's tank as Rainbow Fuel (mode m; a breed or trim pen holds no store).
function bankStore(p, m) {
  const n = sustain.store[p];
  if (n <= 0) return;
  sustain.store[p] = 0;
  sustain.collected += n;
  if (m === TAP) bankResource(FUEL, n);
  sustain.dirty = true;
  sustain.version++;
}

// 4g.1: the machine's tap pump empties every full tap tank, keeping `fee` Fuel to run (the rest
// is banked). Returns the Fuel the pump kept.
export function pumpFullTanks(fee) {
  if (!S.enabled) return 0;
  let tanks = 0;
  for (let p = 0; p < ranch.pens; p++) {
    if (ranch.mode[p] !== TAP || sustain.store[p] < S.tapCap) continue;
    const n = sustain.store[p];
    sustain.store[p] = 0;
    sustain.collected += n - fee;
    sustain.pumped++;
    bankResource(FUEL, n - fee);
    tanks++;
    sustain.dirty = true;
    sustain.version++;
  }
  return tanks;
}

// A trim pen switched to another mode banks its grown horns at the plain amount (as 4a banked
// the bin).
function bankHorns(p) {
  let n = 0;
  for (let k = 0; k < P.slots; k++) {
    const i = p * P.slots + k;
    if (!sustain.horn[i]) continue;
    if (ranch.slotColor[i] >= 0) n += amountOf(i, TRIM);
    sustain.horn[i] = 0;
  }
  if (n <= 0) return;
  bankResource(SHRAP, n);
  sustain.collected += n;
  sustain.dirty = true;
  sustain.version++;
  sustain.hornVersion++;
}

// True once when a store was collected, a horn trimmed or banked (a save is wanted); clears the flag.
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
      if (sustain.horn[i] && (m !== TRIM || ranch.slotColor[i] < 0 || p >= ranch.pens)) violations.push('grown horn outside a trim pen unicorn in slot ' + i);
      if (sustain.horn[i] && c !== 0) violations.push('horn regrowing while one is held in slot ' + i);
    }
  }
  const sp = sustain.sweepPen;
  if (sp >= 0 && (sp !== ranch.open || ranch.mode[sp] !== TRIM || grownIn(sp) === 0)) violations.push('trim sweep at pen ' + sp + ' with no grown horn at the open pen');
  if (sustain.mark < 0 || sustain.mark >= 1) violations.push('trim marker ' + sustain.mark + ' out of range');
}

// Test hook only: breaks one sustain rule so the monitor is proven to fire.
export function breakSustainForTest() {
  sustain.store[0] = -1;
}

// Test hook only: starts slot 0's clock under a held horn (the no-regrow rule must fire; the
// step never repairs it).
export function breakHornForTest() {
  sustain.clock[0] = 5;
}

// Test hook snapshot (read-only).
export function sustainInfo() {
  let chips = 0;
  for (let c = 0; c < S.chips; c++) if (cT[c] > 0) chips++;
  let hops = 0;
  for (let i = 0; i < PS; i++) if (sustain.hop[i] > 0) hops++;
  return {
    clock: Array.from(sustain.clock), store: Array.from(sustain.store), horn: Array.from(sustain.horn), made: sustain.made, collected: sustain.collected,
    grown: sustain.grown, trims: sustain.trims, workerTrims: sustain.workerTrims, pumped: sustain.pumped, hits: sustain.hits, lastPay: sustain.lastPay, lastSlot: sustain.lastSlot,
    sweepPen: sustain.sweepPen, mark: sustain.mark, chips, hops, meshVisible: !!(horns && horns.visible),
  };
}
