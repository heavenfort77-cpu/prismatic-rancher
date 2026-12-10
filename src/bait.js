// ===== BAIT =====
// One kettle item, two uses (GDD 5): drop a portion (lasts about 30 s; up to
// maxEaters unicorns stand and eat it) or throw a handful that splits into a few
// bits (one unicorn eats each for about 3 s). Fixed pools; the unicorn side of
// seeking and eating lives in unicorns.js, which reads drops and bits.
// 4d: a dropped portion carries its kettle recipe (colour, spice trait, grade); while it lies
// there it raises the odds of its colour and trait in new wild spawns (readBoost).
import * as THREE from 'three';
import { CONFIG } from './config.js';

const B = CONFIG.bait;
export const drops = [];
export const bits = [];
let life = 0;
let dropMesh = null;
let bitMesh = null;
const tmpM = new THREE.Matrix4();

export function makeBait(scene, mats, geos) {
  for (let i = 0; i < B.dropPool; i++) drops.push({ on: false, x: 0, z: 0, time: 0, color: -1, trait: -1, grade: 0, life: 0 });
  for (let i = 0; i < B.bitPool; i++) bits.push({ on: false, x: 0, z: 0, prevX: 0, prevZ: 0, fromX: 0, fromZ: 0, toX: 0, toZ: 0, air: 0, life: 0 });
  dropMesh = instanced(scene, geos.baitPortion, mats.sprite, B.dropPool);
  bitMesh = instanced(scene, geos.baitBit, mats.sprite, B.bitPool);
  clearBait();
}

function instanced(scene, geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.matrixAutoUpdate = false;
  // Enlarged bounding sphere over the whole world instead of switching culling off (rule 35).
  m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CONFIG.world.volcanoRadius + 20);
  const c = new THREE.Color(CONFIG.colors.bait);
  for (let i = 0; i < n; i++) {
    m.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    m.setColorAt(i, c);
  }
  scene.add(m);
  return m;
}

export function clearBait() {
  for (const d of drops) d.on = false;
  for (const b of bits) b.on = false;
}

// Drops one portion at x,z (its recipe: colour, spice trait, grade; -1 / 0 for plain);
// false when every slot is busy.
// HOT
export function dropBait(x, z, color, trait, grade) {
  for (const d of drops) {
    if (d.on) continue;
    d.on = true;
    d.x = x;
    d.z = z;
    d.time = B.dropTime;
    d.color = color;
    d.trait = trait;
    d.grade = grade;
    d.life = ++life;
    return true;
  }
  return false;
}

// Throws one portion from x,z along dir: it splits into bits that land spread
// across the throw line. False when no bit slot is free.
// HOT
export function throwBait(x, z, dirX, dirZ) {
  let thrown = 0;
  for (const b of bits) {
    if (thrown >= B.split) break;
    if (b.on) continue;
    const side = (thrown - (B.split - 1) / 2) * B.spread;
    b.on = true;
    b.fromX = b.x = b.prevX = x;
    b.fromZ = b.z = b.prevZ = z;
    b.toX = x + dirX * B.throwDist - dirZ * side;
    b.toZ = z + dirZ * B.throwDist + dirX * side;
    b.air = B.throwTime;
    b.life = ++life;
    thrown++;
  }
  return thrown > 0;
}

// HOT
export function stepBait(dt) {
  for (const d of drops) {
    if (!d.on) continue;
    d.time -= dt;
    if (d.time <= 0) d.on = false;
  }
  for (const b of bits) {
    if (!b.on) continue;
    b.prevX = b.x;
    b.prevZ = b.z;
    if (b.air <= 0) continue;
    b.air = Math.max(0, b.air - dt);
    const k = 1 - b.air / B.throwTime;
    b.x = b.fromX + (b.toX - b.fromX) * k;
    b.z = b.fromZ + (b.toZ - b.fromZ) * k;
  }
}

// A unicorn finished eating thrown bit k.
// HOT
export function eatBit(k) {
  bits[k].on = false;
}

// True when a dropped portion lies within r of x,z (a baited clamp, GDD 5).
// HOT
export function baitedAt(x, z, r) {
  for (const d of drops) {
    if (d.on && (d.x - x) ** 2 + (d.z - z) ** 2 <= r * r) return true;
  }
  return false;
}

// The spawn boost of the active dropped portions (4d): the strongest one's colour, trait and
// grade (colour and trait -1, grade 0 when none). Written into boost; no allocation.
export const boost = { color: -1, trait: -1, grade: 0 };
// HOT
export function readBoost() {
  boost.color = boost.trait = -1;
  boost.grade = 0;
  for (const d of drops) {
    if (!d.on || d.grade <= boost.grade) continue;
    boost.color = d.color;
    boost.trait = d.trait;
    boost.grade = d.grade;
  }
  return boost;
}

// Counts for tests and invariants (allocates; never called per frame by the game).
export function baitCounts() {
  let d = 0;
  let b = 0;
  for (const x of drops) if (x.on) d++;
  for (const x of bits) if (x.on) b++;
  return { drops: d, bits: b };
}

// HOT
export function drawBait(alpha) {
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    const s = d.on ? 1 : 0;
    dropMesh.setMatrixAt(i, tmpM.makeScale(s, s, s).setPosition(d.x, 0, d.z));
  }
  for (let i = 0; i < bits.length; i++) {
    const b = bits[i];
    const s = b.on ? 1 : 0;
    const x = b.prevX + (b.x - b.prevX) * alpha;
    const z = b.prevZ + (b.z - b.prevZ) * alpha;
    const y = b.air > 0 ? Math.sin((1 - b.air / B.throwTime) * Math.PI) * 1.2 : 0;
    bitMesh.setMatrixAt(i, tmpM.makeScale(s, s, s).setPosition(x, y, z));
  }
  dropMesh.instanceMatrix.needsUpdate = true;
  bitMesh.instanceMatrix.needsUpdate = true;
}
