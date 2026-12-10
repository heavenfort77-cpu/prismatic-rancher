// ===== RANCH =====
// Pens and the three harvest resources (GDD 7 and 8, batch 3a). Pens hold
// CONFIG.pens.slots unicorns each, in one mode (breed, tap or trim; tap and trim from batch 4a, sustain.js).
// Delivery at the barn fills free pen slots; a catch that does not fit waits at the
// harvester intake (owner grill 2026-12-07 22:00) and pops only when sent. Intake slots
// sit after the pen slots in the same arrays. The harvester takes from both.
// Pen and intake unicorns are one instanced mesh, redrawn only when they change.
// Resources are banked as debris pieces are collected (3a.1: debris is the pay).
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { penX, setPenCount, penAtGate, atIntake } from './yard.js';
import { plotAt } from './crops.js';
import { postIndexAt } from './posts.js';
import { cleanGene } from './genes.js';
import { dress } from './gait.js';

const P = CONFIG.pens;
const I = CONFIG.intake;
const MAXS = P.max * P.slots;
const ALL = MAXS + I.slots;
// Panel codes in ranch.open: 0 to P.max - 1 = a pen, INTAKE = the intake, POST0 + p = post p, SHOP, BOARD, KETTLE, WORKER (4e), MACHINE (4g.1), DEN (4g.2), HUT (4g.3), BOOK (5d), RACE (6a.1), TOTE (6b), OFFICE (R1), PLOT0 + k = plot k (4c.1).
export const INTAKE = P.max;
export const POST0 = P.max + 1;
// The counter panel (3b.2), after the posts.
export const SHOP = POST0 + CONFIG.posts.list.length / 2;
// The bounty board panel (3b.3).
export const BOARD = SHOP + 1;
// The candy kettle panel (4d), between the board and the plots.
export const KETTLE = BOARD + 1;
// The goblin shed panel (4e), between the kettle and the plots.
export const WORKER = KETTLE + 1;
// The machine workshop panel (4g.1).
export const MACHINE = WORKER + 1;
// The troll den panel (4g.2).
export const DEN = MACHINE + 1;
// The orc hut panel (4g.3).
export const HUT = DEN + 1;
// Plot panels (4c.1): PLOT0 + k = plot k.
// The trait book (5d).
export const BOOK = HUT + 1;
// The racecourse start gate (6a.1).
export const RACE = BOOK + 1;
// The tote board (6b).
export const TOTE = RACE + 1;
// The race office's menu (R1).
export const OFFICE = TOTE + 1;
export const PLOT0 = OFFICE + 1;
// Resource indices in ranch.res.
export const FUEL = 0;
export const STEAKS = 1;
export const SHRAP = 2;

export const ranch = {
  // racing (6a.1): the pen slot whose unicorn is out on the racecourse (race.js), -1 none.
  pens: 0, open: -1, version: 0, dirty: false, racing: -1,
  slotColor: new Int8Array(ALL), slotBig: new Uint8Array(ALL), mode: new Uint8Array(P.max),
  // Gene of each slot (3c: traits, generation, bred; breed.js); 0 when empty. takenGene: the
  // gene of the unicorn takeFromPen last took out.
  slotGene: new Int32Array(ALL), takenGene: 0,
  res: new Int32Array(3), penned: 0, harvests: 0, lastResSum: 0, escaped: 0, handedIn: 0,
  // Spent at the counter since the run began (3b.2 ledger: resources plus spending never go down).
  spent: new Int32Array(3),
};
let bodies = null;
let drawnVersion = -1;
const rarityColors = [];
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
// Where each pen slot stands, relative to the pen centre, and its fixed heading.
const SLOT_DX = [-1.1, 1.1];
const SLOT_DZ = [-0.3, 0.5];
const SLOT_HEAD = [0.7, -2.4];
// Intake waiting spots, relative to CONFIG.intake x,z; facing east to the conveyor.
const INTAKE_DZ = [-0.8, 0.8];

export function makeRanch(scene, mats, geos) {
  for (const c of CONFIG.rarity.colors) rarityColors.push(new THREE.Color(c));
  bodies = new THREE.InstancedMesh(geos.unicorn, mats.sprite, ALL + P.max);
  bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bodies.matrixAutoUpdate = false;
  for (let i = 0; i < ALL + P.max; i++) {
    bodies.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    bodies.setColorAt(i, rarityColors[0]);
  }
  // Pens sit in the yard: a sphere over the yard, not culling switched off (rule 35).
  bodies.boundingSphere = new THREE.Sphere(new THREE.Vector3(penX(P.max / 2), 0, P.z), P.max * P.spacing);
  scene.add(bodies);
}

// Fresh pens and resources, or the saved ones (missing fields take their defaults).
// riding: 1 when a saved rider is back on the conveyor (it counts as penned).
// Saves from before 3a.1 (2 pens) get the new starting 4.
export function resetRanch(save, riding) {
  const s = save && typeof save === 'object' ? save : {};
  ranch.pens = Number.isInteger(s.pens) ? Math.max(P.start, Math.min(P.max, s.pens)) : P.start;
  ranch.slotColor.fill(-1);
  ranch.slotBig.fill(0);
  ranch.slotGene.fill(0);
  ranch.mode.fill(0);
  const genes = Array.isArray(s.genes) ? s.genes : [];
  const cols = Array.isArray(s.slots) ? s.slots : [];
  for (let i = 0; i < Math.min(cols.length, ranch.pens * P.slots); i++) {
    const c = cols[i] | 0;
    if (c >= 0 && c < CONFIG.rarity.colors.length) ranch.slotColor[i] = c;
    ranch.slotBig[i] = ranch.slotColor[i] >= 0 && Array.isArray(s.big) && s.big[i] ? 1 : 0;
    if (ranch.slotColor[i] >= 0) ranch.slotGene[i] = cleanGene(genes[i]);
  }
  const ic = Array.isArray(s.intake) ? s.intake : [];
  for (let k = 0; k < Math.min(ic.length, I.slots); k++) {
    const c = ic[k] | 0;
    if (c < 0 || c >= CONFIG.rarity.colors.length) continue;
    ranch.slotColor[MAXS + k] = c;
    ranch.slotBig[MAXS + k] = Array.isArray(s.intakeBig) && s.intakeBig[k] ? 1 : 0;
    ranch.slotGene[MAXS + k] = cleanGene(genes[MAXS + k]);
  }
  if (Array.isArray(s.modes)) for (let i = 0; i < P.max; i++) ranch.mode[i] = P.modesOpen[s.modes[i] | 0] ? s.modes[i] | 0 : 0;
  const res = Array.isArray(s.res) ? s.res : [];
  for (let i = 0; i < 3; i++) ranch.res[i] = Math.max(0, res[i] | 0);
  ranch.harvests = Math.max(0, s.harvests | 0);
  ranch.escaped = 0;
  ranch.handedIn = 0;
  ranch.penned = penFilled() + intakeFilled() + riding + ranch.harvests;
  ranch.spent.fill(0);
  const sp = Array.isArray(s.spent) ? s.spent : [];
  for (let k = 0; k < 3; k++) ranch.spent[k] = Math.max(0, sp[k] | 0);
  ranch.lastResSum = ranch.res[0] + ranch.res[1] + ranch.res[2] + ranch.spent[0] + ranch.spent[1] + ranch.spent[2];
  ranch.open = -1;
  ranch.dirty = false;
  ranch.version++;
  setPenCount(ranch.pens);
}

// The saved part of the ranch (written on save events, never per frame).
export function ranchSave() {
  return {
    pens: ranch.pens, slots: Array.from(ranch.slotColor.subarray(0, MAXS)), big: Array.from(ranch.slotBig.subarray(0, MAXS)),
    intake: Array.from(ranch.slotColor.subarray(MAXS)), intakeBig: Array.from(ranch.slotBig.subarray(MAXS)),
    modes: Array.from(ranch.mode), res: Array.from(ranch.res), harvests: ranch.harvests, spent: Array.from(ranch.spent), genes: Array.from(ranch.slotGene),
  };
}

// Unicorns waiting at the intake.
export function intakeFilled() {
  let n = 0;
  for (let i = MAXS; i < ALL; i++) if (ranch.slotColor[i] >= 0) n++;
  return n;
}

// Free slots a delivery could fill now: owned pen slots, then the intake (4g.2: the troll's fetches).
// HOT
export function freeRoom() {
  return ranch.pens * P.slots - penFilled() + I.slots - intakeFilled();
}

export function penFilled() {
  let n = 0;
  for (let i = 0; i < ranch.pens * P.slots; i++) if (ranch.slotColor[i] >= 0) n++;
  return n;
}

// Puts a delivered catch in the first free slot of an owned pen, or else at the intake
// (pensOnly: a foal, 3c, never goes to the intake). False when none is free (a catch stays
// in the cart). gene: traits, generation and bred (breed.js); a missing one is 0, wild.
export function placeInPen(color, big, gene, pensOnly) {
  const end = pensOnly ? ranch.pens * P.slots : ALL;
  for (let i = 0; i < end; i++) {
    if (i === ranch.pens * P.slots) i = MAXS;
    if (ranch.slotColor[i] >= 0) continue;
    ranch.slotColor[i] = color;
    ranch.slotBig[i] = big ? 1 : 0;
    ranch.slotGene[i] = gene | 0;
    ranch.penned++;
    ranch.version++;
    return true;
  }
  return false;
}

// True when slot i is an owned pen slot or an intake slot.
function slotOpen(i) {
  return (i >= 0 && i < ranch.pens * P.slots) || (i >= MAXS && i < ALL);
}

// Takes the unicorn out of slot i (pen * slots + slot; the intake is pen INTAKE).
// Returns color * 2 + big, or -1 when empty; its gene is left in ranch.takenGene.
export function takeFromPen(i) {
  if (!slotOpen(i) || ranch.slotColor[i] < 0) return -1;
  const code = ranch.slotColor[i] * 2 + ranch.slotBig[i];
  ranch.takenGene = ranch.slotGene[i];
  ranch.slotColor[i] = -1;
  ranch.slotBig[i] = 0;
  ranch.slotGene[i] = 0;
  ranch.version++;
  return code;
}

// Pays amount of resource kind at the counter (the caller checked it is affordable).
export function spendResource(kind, amount) {
  ranch.res[kind] -= amount;
  ranch.spent[kind] += amount;
  ranch.dirty = true;
  ranch.version++;
}

// A pen unicorn escaped (3b.1; it was taken out with takeFromPen): kept in the pen count rule.
export function noteEscape() {
  ranch.escaped++;
  ranch.dirty = true;
}

// A pen or intake unicorn went to the bounty board (3b.3; taken out with takeFromPen).
export function noteHandIn() {
  ranch.handedIn++;
  ranch.dirty = true;
}

// A harvest burst: counted, a save wanted (the resources come with the debris).
export function countHarvest() {
  ranch.harvests++;
  ranch.dirty = true;
  ranch.version++;
}

// A collected debris piece (or one past the pool) banks its resource. No save per piece
// (a save per pickup wrote storage many times a second): the harvester asks for one when
// the floor is clean, and saves in between keep the floor's pay, so nothing is lost.
// HOT
export function bankResource(kind, amount) {
  if (amount <= 0) return;
  ranch.res[kind] += amount;
  ranch.version++;
}

// Which panel is open (a pen gate, the intake or a post); a mode pick (index + 1,
// 0 = none) applies to an open pen when that mode is open.
// HOT
export function stepRanch(pl, modePick) {
  const pen = penAtGate(pl.x, pl.z);
  const post = pen < 0 ? postIndexAt(pl.x, pl.z, CONFIG.posts.radius) : -1;
  const plot = pen < 0 && post < 0 ? plotAt(pl.x, pl.z) : -1;
  ranch.open = pen >= 0 ? pen : atIntake(pl.x, pl.z) ? INTAKE : post >= 0 ? POST0 + post : plot >= 0 ? PLOT0 + plot : -1;
  if (modePick <= 0 || ranch.open < 0 || ranch.open >= P.max) return;
  const m = modePick - 1;
  if (!P.modesOpen[m] || ranch.mode[ranch.open] === m) return;
  ranch.mode[ranch.open] = m;
  ranch.dirty = true;
  ranch.version++;
}

// True once when something wants a save (a pop, a mode change); clears the flag.
export function takeRanchDirty() {
  const d = ranch.dirty;
  ranch.dirty = false;
  return d;
}

// Pen unicorns, redrawn only when the pens change. held: colour of the foal each pen holds
// (3c breed.holdColor; -1 none), passed in by main so ranch.js does not import breed.js.
// HOT
export function drawRanch(held, heldGene) {
  if (drawnVersion === ranch.version) return;
  drawnVersion = ranch.version;
  for (let i = 0; i < ALL; i++) {
    const pen = (i / P.slots) | 0;
    const intake = i >= MAXS;
    const on = (intake || pen < ranch.pens) && ranch.slotColor[i] >= 0;
    const s = on ? (ranch.slotBig[i] ? CONFIG.unicorn.bigScale : 1) : 0;
    if (intake) {
      tmpQ.setFromAxisAngle(UP, -Math.PI / 2);
      tmpP.set(I.x, 0, I.z + INTAKE_DZ[i - MAXS]);
      tmpM.compose(tmpP, tmpQ, tmpS.set(s, s, s));
    } else slotMatrix(i, 0, tmpM);
    bodies.setMatrixAt(i, dress(tmpM, 0, ranch.slotGene[i]));
    if (on) bodies.setColorAt(i, rarityColors[ranch.slotColor[i]]);
  }
  // A foal its pen holds (no free slot, 3c): a small box in the middle of the pen.
  for (let p = 0; p < P.max; p++) {
    const c = held[p];
    const s = c >= 0 && p < ranch.pens ? CONFIG.breed.heldScale : 0;
    bodies.setMatrixAt(ALL + p, dress(tmpM.compose(tmpP.set(penX(p), 0, P.z), tmpQ.identity(), tmpS.set(s, s, s)), 0, heldGene[p]));
    if (s > 0) bodies.setColorAt(ALL + p, rarityColors[c]);
  }
  bodies.instanceMatrix.needsUpdate = true;
  bodies.instanceColor.needsUpdate = true;
}

// Pen slot i's body matrix lifted by y (scale 0 when the slot is empty or the pen unowned),
// written into out. Shared by drawRanch, the trim hop and the grown horns (4b.1).
// HOT
export function slotMatrix(i, y, out) {
  const pen = (i / P.slots) | 0;
  const k = i % P.slots;
  const s = pen < ranch.pens && ranch.slotColor[i] >= 0 && ranch.racing !== i ? (ranch.slotBig[i] ? CONFIG.unicorn.bigScale : 1) : 0;
  tmpQ.setFromAxisAngle(UP, SLOT_HEAD[k]);
  tmpP.set(penX(pen) + SLOT_DX[k], y, P.z + SLOT_DZ[k]);
  return out.compose(tmpP, tmpQ, tmpS.set(s, s, s));
}

// Lifts pen slot i's body by y (the trim hop, 4b.1); one instance write.
// HOT
export function liftSlot(i, y) {
  bodies.setMatrixAt(i, dress(slotMatrix(i, y, tmpM), 0, ranch.slotGene[i]));
  bodies.instanceMatrix.needsUpdate = true;
}

// Always-true ranch rules, checked every step in test runs (riding: unicorns on the conveyor).
// Allocates only on a failure.
export function checkRanch(violations, riding) {
  for (let i = ranch.pens * P.slots; i < MAXS; i++) if (ranch.slotColor[i] >= 0) violations.push('unicorn in an unowned pen slot ' + i);
  const n = penFilled() + intakeFilled() + riding + ranch.harvests + ranch.escaped + ranch.handedIn;
  if (n !== ranch.penned) violations.push('pen count ' + penFilled() + '+' + intakeFilled() + '+' + riding + '+' + ranch.harvests + '+' + ranch.escaped + '+' + ranch.handedIn + ' != ' + ranch.penned);
  // Ledger (3b.2): resources plus what was spent at the counter never go down.
  const sum = ranch.res[0] + ranch.res[1] + ranch.res[2] + ranch.spent[0] + ranch.spent[1] + ranch.spent[2];
  if (ranch.res[0] < 0 || ranch.res[1] < 0 || ranch.res[2] < 0) violations.push('negative resource');
  if (sum < ranch.lastResSum) violations.push('resources plus spending went down ' + ranch.lastResSum + ' to ' + sum);
  ranch.lastResSum = sum;
  for (let i = 0; i < P.max; i++) if (!P.modesOpen[ranch.mode[i]]) violations.push('pen ' + i + ' in a locked mode');
}

// Test hook only: breaks one ranch rule so the monitor is proven to fire.
export function breakRanchForTest() {
  ranch.penned += 1;
}
