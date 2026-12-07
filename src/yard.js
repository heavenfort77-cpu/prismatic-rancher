// ===== YARD =====
// Fixed ranch-yard layout from CONFIG (approved ranch scene): pens east of the barn,
// the harvester south-east with a raised conveyor into its mouth. Built once at load
// (pen fences as one instanced mesh, the harvester as one merged mesh, matrices frozen).
// Simple box collision; the conveyor is raised, so it does not block.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const P = CONFIG.pens;
const H = CONFIG.harvester;
let fences = null;
let owned = 0;

// Centre x of pen i (z is P.z for every pen).
export function penX(i) {
  return P.firstX + i * P.spacing;
}

// Gate point of pen i, z (the x is penX(i)).
export function gateZ() {
  return P.z + P.depth / 2 + P.gateOut;
}

export function makeYard(scene, mats, geos) {
  fences = new THREE.InstancedMesh(geos.fence, mats.prop, P.max);
  const m = new THREE.Matrix4();
  const white = new THREE.Color('#ffffff');
  for (let i = 0; i < P.max; i++) {
    fences.setMatrixAt(i, m.makeTranslation(penX(i), 0, P.z));
    fences.setColorAt(i, white);
  }
  fences.matrixAutoUpdate = false;
  fences.count = 0;
  scene.add(fences);
  if (!H.enabled) return;
  const body = new THREE.Mesh(geos.harvester, mats.solid);
  body.matrixAutoUpdate = false;
  scene.add(body);
}

// Shows the fences of the pens owned (changes only when the pen count changes).
export function setPenCount(n) {
  owned = n;
  fences.count = n;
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
