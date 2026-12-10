// ===== CLAMPS =====
// Candy-cane clamps (GDD 5): set on a trail, or herd a unicorn into one (it flees
// away from the player). A clamp holds any size; rarer colours and wary unicorns
// dodge a clamp that has no dropped bait beside it. A sprung clamp, or one the
// player walked away from, is picked back up by walking over it. Fixed pool.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { pool, clampHit, FREE, TANGLED, ROCKET } from './unicorns.js';
import { baitedAt } from './bait.js';
import { sent } from './upload.js';

const C = CONFIG.clamp;
const OFF = 0;
const SET = 1;
const HOLD = 2;
const SPRUNG = 3;
const slots = [];
let picked = 0;
let mesh = null;
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
let setColor = null;
let sprungColor = null;

// Read-only access for the minimap: the clamp slots (state, x, z) and the states it tells apart.
export const CLAMP_OFF = OFF;
export const CLAMP_HOLD = HOLD;
export function clampSlots() {
  return slots;
}

export function makeClamps(scene, mats, geos) {
  for (let i = 0; i < C.count; i++) slots.push({ state: OFF, x: 0, z: 0, heading: 0, away: false, uni: -1, uniLife: 0 });
  mesh = new THREE.InstancedMesh(geos.clamp, mats.sprite, C.count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.matrixAutoUpdate = false;
  // Enlarged bounding sphere over the whole world instead of switching culling off (rule 35).
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CONFIG.world.volcanoRadius + 20);
  // A clamp's red is its cell on the sprite sheet: 0 open, 1 snapped shut.
  setColor = new THREE.Color().setRGB(0, 0, 0);
  sprungColor = new THREE.Color().setRGB(1, 0, 0);
  for (let i = 0; i < C.count; i++) {
    mesh.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    mesh.setColorAt(i, setColor);
  }
  scene.add(mesh);
  resetClamps();
}

export function resetClamps() {
  for (const s of slots) {
    s.state = OFF;
    s.away = false;
    s.uni = -1;
    s.uniLife = 0;
  }
  picked = 0;
}

// Sets a clamp down at x,z; false when none is free.
// HOT
export function placeClamp(x, z, heading) {
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    if (s.state !== OFF) continue;
    s.state = SET;
    s.x = x;
    s.z = z;
    s.heading = heading;
    s.away = false;
    s.uni = -1;
    paintSlot(i, setColor);
    return true;
  }
  return false;
}

function paintSlot(i, color) {
  mesh.setColorAt(i, color);
  mesh.instanceColor.needsUpdate = true;
}

// HOT
export function stepClamps(pl) {
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    if (s.state === OFF) continue;
    const d2 = (s.x - pl.x) ** 2 + (s.z - pl.z) ** 2;
    if (s.state === HOLD) stepHold(i, s);
    else if (s.state === SPRUNG) pickUpIfNear(s, d2);
    else stepSet(i, s, d2);
  }
}

// HOT
function stepSet(i, s, d2) {
  if (!s.away && d2 > C.awayDist * C.awayDist) s.away = true;
  if (s.away && pickUpIfNear(s, d2)) return;
  const baited = baitedAt(s.x, s.z, C.baitRadius);
  for (const u of pool) {
    if (u.state === FREE || u.state === TANGLED || u.state === ROCKET) continue;
    const r = C.radius + CONFIG.unicorn.radius * (u.big ? CONFIG.unicorn.bigScale : 1);
    if ((u.x - s.x) ** 2 + (u.z - s.z) ** 2 > r * r) continue;
    if (!baited && dodges(u)) continue;
    // A bloated unicorn rockets away (4b): the clamp is left sprung, to be picked back up.
    if (!clampHit(u.i, s.x, s.z)) {
      s.state = SPRUNG;
      s.uni = -1;
      paintSlot(i, sprungColor);
      return;
    }
    s.state = HOLD;
    s.uni = u.i;
    s.uniLife = u.life;
    return;
  }
}

// Rarer colours and wary unicorns step around an unbaited clamp (GDD 5).
// HOT
function dodges(u) {
  return u.wary > 0 || CONFIG.rarity.steps[u.color] >= C.dodgeFromStep;
}

// The held unicorn was tied or broke free: the clamp is sprung and empty.
// HOT
function stepHold(i, s) {
  const u = pool[s.uni];
  if (u.life === s.uniLife && u.state === TANGLED) return;
  s.state = SPRUNG;
  s.uni = -1;
  paintSlot(i, sprungColor);
}

// HOT
function pickUpIfNear(s, d2) {
  if (d2 > C.pickupRadius * C.pickupRadius) return false;
  s.state = OFF;
  picked++;
  return true;
}

// Clamps walked over since the last call (the caller adds them back to the hand).
// HOT
export function takeClampsPicked() {
  const n = picked;
  picked = 0;
  return n;
}

// At the barn: clamps left set or sprung in the world come home. Returns how many.
export function recallClamps() {
  let n = 0;
  for (const s of slots) {
    if (s.state !== SET && s.state !== SPRUNG) continue;
    s.state = OFF;
    n++;
  }
  return n;
}

// Counts for the clamp conservation invariant and tests (allocates; test use only).
export function clampCounts() {
  const c = { set: 0, hold: 0, sprung: 0, pending: picked, holdOk: true };
  for (const s of slots) {
    if (s.state === SET) c.set++;
    if (s.state === SPRUNG) c.sprung++;
    if (s.state !== HOLD) continue;
    c.hold++;
    const u = pool[s.uni];
    if (u.state === TANGLED && (Math.abs(u.x - s.x) > 1e-6 || Math.abs(u.z - s.z) > 1e-6)) c.holdOk = false;
  }
  return c;
}

// Clamps holding a unicorn (they stay out when the barn recalls the rest).
export function clampsHolding() {
  let n = 0;
  for (const s of slots) if (s.state === HOLD) n++;
  return n;
}

// HOT
export function drawClamps() {
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    const k = s.state === OFF ? 0 : 1;
    tmpQ.setFromAxisAngle(UP, s.heading);
    mesh.setMatrixAt(i, tmpM.compose(tmpP.set(s.x, 0, s.z), tmpQ, tmpS.set(k, k, k)));
  }
  sent(mesh);
}
