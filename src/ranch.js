// ===== RANCH =====
// Pens and the three harvest resources (GDD 7 and 8, batch 3a). Pens hold
// CONFIG.pens.slots unicorns each, in one mode (breed only until batch 4).
// Delivery at the barn fills free pen slots; the harvester takes from them.
// Pen unicorns are one instanced mesh, redrawn only when the pens change.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { penX, setPenCount, penAtGate } from './yard.js';

const P = CONFIG.pens;
const MAXS = P.max * P.slots;
// Resource indices in ranch.res.
export const FUEL = 0;
export const STEAKS = 1;
export const SHRAP = 2;

export const ranch = {
  pens: 0, open: -1, version: 0, dirty: false,
  slotColor: new Int8Array(MAXS), slotBig: new Uint8Array(MAXS), mode: new Uint8Array(P.max),
  res: new Int32Array(3), penned: 0, harvests: 0, lastResSum: 0,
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

export function makeRanch(scene, mats, geos) {
  for (const c of CONFIG.rarity.colors) rarityColors.push(new THREE.Color(c));
  bodies = new THREE.InstancedMesh(geos.unicorn, mats.prop, MAXS);
  bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bodies.matrixAutoUpdate = false;
  for (let i = 0; i < MAXS; i++) {
    bodies.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    bodies.setColorAt(i, rarityColors[0]);
  }
  // Pens sit in the yard: a sphere over the yard, not culling switched off (rule 35).
  bodies.boundingSphere = new THREE.Sphere(new THREE.Vector3(penX(P.max / 2), 0, P.z), P.max * P.spacing);
  scene.add(bodies);
}

// Fresh pens and resources, or the saved ones (missing fields take their defaults).
// riding: 1 when a saved rider is back on the conveyor (it counts as penned).
export function resetRanch(save, riding) {
  const s = save && typeof save === 'object' ? save : {};
  ranch.pens = Number.isInteger(s.pens) ? Math.max(1, Math.min(P.max, s.pens)) : P.start;
  ranch.slotColor.fill(-1);
  ranch.slotBig.fill(0);
  ranch.mode.fill(0);
  const cols = Array.isArray(s.slots) ? s.slots : [];
  for (let i = 0; i < Math.min(cols.length, ranch.pens * P.slots); i++) {
    const c = cols[i] | 0;
    if (c >= 0 && c < CONFIG.rarity.colors.length) ranch.slotColor[i] = c;
    ranch.slotBig[i] = ranch.slotColor[i] >= 0 && Array.isArray(s.big) && s.big[i] ? 1 : 0;
  }
  if (Array.isArray(s.modes)) for (let i = 0; i < P.max; i++) ranch.mode[i] = P.modesOpen[s.modes[i] | 0] ? s.modes[i] | 0 : 0;
  const res = Array.isArray(s.res) ? s.res : [];
  for (let i = 0; i < 3; i++) ranch.res[i] = Math.max(0, res[i] | 0);
  ranch.harvests = Math.max(0, s.harvests | 0);
  ranch.penned = penFilled() + riding + ranch.harvests;
  ranch.lastResSum = ranch.res[0] + ranch.res[1] + ranch.res[2];
  ranch.open = -1;
  ranch.dirty = false;
  ranch.version++;
  setPenCount(ranch.pens);
}

// The saved part of the ranch (written on save events, never per frame).
export function ranchSave() {
  return { pens: ranch.pens, slots: Array.from(ranch.slotColor), big: Array.from(ranch.slotBig), modes: Array.from(ranch.mode), res: Array.from(ranch.res), harvests: ranch.harvests };
}

export function penFilled() {
  let n = 0;
  for (let i = 0; i < ranch.pens * P.slots; i++) if (ranch.slotColor[i] >= 0) n++;
  return n;
}

// Puts a delivered catch in the first free slot of an owned pen. False when the pens are full.
export function placeInPen(color, big) {
  for (let i = 0; i < ranch.pens * P.slots; i++) {
    if (ranch.slotColor[i] >= 0) continue;
    ranch.slotColor[i] = color;
    ranch.slotBig[i] = big ? 1 : 0;
    ranch.penned++;
    ranch.version++;
    return true;
  }
  return false;
}

// Takes the unicorn out of slot i (pen * slots + slot). Returns color * 2 + big, or -1 when empty.
export function takeFromPen(i) {
  if (i < 0 || i >= ranch.pens * P.slots || ranch.slotColor[i] < 0) return -1;
  const code = ranch.slotColor[i] * 2 + ranch.slotBig[i];
  ranch.slotColor[i] = -1;
  ranch.slotBig[i] = 0;
  ranch.version++;
  return code;
}

// A harvest burst: resources in, harvest counted, a save wanted.
export function addHarvest(fuel, steaks, shrap) {
  ranch.res[FUEL] += fuel;
  ranch.res[STEAKS] += steaks;
  ranch.res[SHRAP] += shrap;
  ranch.harvests++;
  ranch.dirty = true;
  ranch.version++;
}

// Which pen panel is open; a mode pick (index + 1, 0 = none) applies to it when that mode is open.
// HOT
export function stepRanch(pl, modePick) {
  ranch.open = penAtGate(pl.x, pl.z);
  if (modePick <= 0 || ranch.open < 0) return;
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

// Pen unicorns, redrawn only when the pens change.
// HOT
export function drawRanch() {
  if (drawnVersion === ranch.version) return;
  drawnVersion = ranch.version;
  for (let i = 0; i < MAXS; i++) {
    const pen = (i / P.slots) | 0;
    const k = i % P.slots;
    const on = pen < ranch.pens && ranch.slotColor[i] >= 0;
    const s = on ? (ranch.slotBig[i] ? CONFIG.unicorn.bigScale : 1) : 0;
    tmpQ.setFromAxisAngle(UP, SLOT_HEAD[k]);
    bodies.setMatrixAt(i, tmpM.compose(tmpP.set(penX(pen) + SLOT_DX[k], 0, P.z + SLOT_DZ[k]), tmpQ, tmpS.set(s, s, s)));
    if (on) bodies.setColorAt(i, rarityColors[ranch.slotColor[i]]);
  }
  bodies.instanceMatrix.needsUpdate = true;
  bodies.instanceColor.needsUpdate = true;
}

// Always-true ranch rules, checked every step in test runs (riding: 1 when the conveyor carries one).
// Allocates only on a failure.
export function checkRanch(violations, riding) {
  for (let i = ranch.pens * P.slots; i < MAXS; i++) if (ranch.slotColor[i] >= 0) violations.push('unicorn in an unowned pen slot ' + i);
  if (penFilled() + riding + ranch.harvests !== ranch.penned) violations.push('pen count ' + penFilled() + '+' + riding + '+' + ranch.harvests + ' != ' + ranch.penned);
  const sum = ranch.res[0] + ranch.res[1] + ranch.res[2];
  if (ranch.res[0] < 0 || ranch.res[1] < 0 || ranch.res[2] < 0) violations.push('negative resource');
  // Batch 3a has nothing to spend on: resources never go down.
  if (sum < ranch.lastResSum) violations.push('resources went down ' + ranch.lastResSum + ' to ' + sum);
  ranch.lastResSum = sum;
  for (let i = 0; i < P.max; i++) if (!P.modesOpen[ranch.mode[i]]) violations.push('pen ' + i + ' in a locked mode');
}

// Test hook only: breaks one ranch rule so the monitor is proven to fire.
export function breakRanchForTest() {
  ranch.penned += 1;
}
