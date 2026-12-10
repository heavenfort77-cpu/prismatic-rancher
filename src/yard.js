// ===== YARD =====
// Fixed ranch-yard layout from CONFIG (approved ranch scene): pens east of the barn,
// the harvester south-east with a raised conveyor into its mouth. Built once at load
// (pen fences as one instanced mesh, the harvester as one merged mesh, matrices frozen).
// Simple box collision; the conveyor is raised, so it does not block.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { shop } from './shop.js';

const P = CONFIG.pens;
const H = CONFIG.harvester;
const I = CONFIG.intake;
const D = CONFIG.debris;
const B = CONFIG.barn;
const YM = CONFIG.yard.margin;
const O = CONFIG.office;
let fences = null;
let owned = 0;
const fenceM = new THREE.Matrix4();
// The yard: one box over the barn, every pen that can be bought, the intake, the harvester
// and the spill area, plus a margin (3a.1: props there are skipped, spawns pushed out).
// 4c.1: the plots west of the barn are in the yard too (4c.2: every plot that can be bought).
export const YARD_X0 = Math.min(-B.width / 2, I.x - 1, CONFIG.crops.plotX - (CONFIG.crops.plotsMax - 1) * CONFIG.crops.plotSpacing - CONFIG.crops.plotSize / 2) - YM;
export const YARD_X1 = Math.max(P.firstX + (P.max - 1) * P.spacing + P.width / 2, D.spillX1, H.x + H.width / 2) + YM;
export const YARD_Z0 = Math.min(-B.depth / 2, P.z - P.depth / 2) - YM;
export const YARD_Z1 = Math.max(B.depth / 2, D.spillZ1, H.z + H.depth / 2, I.z + I.radius) + YM;

// Centre x of pen i (z is P.z for every pen).
export function penX(i) {
  return P.firstX + i * P.spacing;
}

// Gate point of pen i, z (the x is penX(i)).
export function gateZ() {
  return P.z + P.depth / 2 + P.gateOut;
}

export function makeYard(scene, mats, geos) {
  fences = new THREE.InstancedMesh(geos.fence, mats.sprite, P.max);
  const m = new THREE.Matrix4();
  const white = new THREE.Color('#ffffff');
  for (let i = 0; i < P.max; i++) {
    fences.setMatrixAt(i, m.makeTranslation(penX(i), 0, P.z));
    fences.setColorAt(i, white);
  }
  fences.matrixAutoUpdate = false;
  // Set by hand: worked out with no pen owned yet it would be empty, and the fences gone whenever
  // the barn's centre is off the screen.
  fences.boundingSphere = new THREE.Sphere(new THREE.Vector3(penX((P.max - 1) / 2), 0, P.z), (P.max / 2) * P.spacing + P.depth);
  fences.count = 0;
  scene.add(fences);
}

// Shows the fences of the pens owned (changes only when the pen count changes).
export function setPenCount(n) {
  owned = n;
  fences.count = n;
}

// Moves pen i's fence by off along x (the rattling gate, 3b.1); 0 puts it back.
// HOT
export function shakeFence(i, off) {
  fences.setMatrixAt(i, fenceM.makeTranslation(penX(i) + off, 0, P.z));
  fences.instanceMatrix.needsUpdate = true;
}

// Index of the pen whose gate point is within reach of x,z, or -1.
// HOT
export function penAtGate(x, z) {
  const gz = gateZ();
  const r2 = P.gateRadius * P.gateRadius;
  for (let i = 0; i < owned; i++) {
    const dx = x - penX(i);
    if (dx * dx + (z - gz) * (z - gz) <= r2) return i;
  }
  return -1;
}

// True when x,z is within reach of the harvester intake (its panel opens).
// HOT
export function atIntake(x, z) {
  return H.enabled && (x - I.x) * (x - I.x) + (z - I.z) * (z - I.z) <= I.radius * I.radius;
}

// True when x,z is on the yard (props are skipped there).
// HOT
export function inYard(x, z) {
  return x > YARD_X0 && x < YARD_X1 && z > YARD_Z0 && z < YARD_Z1;
}

// A point on the yard moved out through the nearest yard edge (spawns inside it are pushed out).
// Writes the result into out.x, out.z.
// HOT
export function pushOutOfYard(x, z, out) {
  out.x = x;
  out.z = z;
  if (!inYard(x, z)) return;
  const w = x - YARD_X0;
  const e = YARD_X1 - x;
  const n = z - YARD_Z0;
  const s = YARD_Z1 - z;
  const m = Math.min(w, e, n, s);
  if (m === w) out.x = YARD_X0 - 0.5;
  else if (m === e) out.x = YARD_X1 + 0.5;
  else if (m === n) out.z = YARD_Z0 - 0.5;
  else out.z = YARD_Z1 + 0.5;
}

// True when x,z can take the pop tap.
// HOT
export function inPopReach(x, z) {
  return (x - H.x) * (x - H.x) + (z - H.z) * (z - H.z) <= H.reach * H.reach;
}

// Pushes a body out of the owned pens and the harvester body.
// HOT
export function collideYard(body, r) {
  for (let i = 0; i < owned; i++) pushOutOfBox(body, r, penX(i), P.z, P.width / 2, P.depth / 2);
  if (H.enabled) pushOutOfBox(body, r, H.x, H.z, H.width / 2, H.depth / 2);
  // The race office (R1), once the course is bought.
  if (O.enabled && shop.course === 1) pushOutOfBox(body, r, O.x, O.z, O.width / 2, O.depth / 2);
}

// True where the race office stands or will, with room round it (no props there).
// HOT
export function onOffice(x, z) {
  return O.enabled && CONFIG.race.enabled && Math.abs(x - O.x) < O.width / 2 + O.clear && Math.abs(z - O.z) < O.depth / 2 + O.clear;
}

// HOT
function pushOutOfBox(body, r, cx, cz, hw, hd) {
  const lx = body.x - cx;
  const lz = body.z - cz;
  const nx = Math.max(-hw, Math.min(hw, lx));
  const nz = Math.max(-hd, Math.min(hd, lz));
  const dx = lx - nx;
  const dz = lz - nz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return;
  if (d2 > 0) {
    const d = Math.sqrt(d2);
    body.x = cx + nx + (dx / d) * r;
    body.z = cz + nz + (dz / d) * r;
    return;
  }
  // Centre inside the box: push out through the nearest face.
  if (hw - Math.abs(lx) < hd - Math.abs(lz)) body.x = cx + Math.sign(lx || 1) * (hw + r);
  else body.z = cz + Math.sign(lz || 1) * (hd + r);
}
