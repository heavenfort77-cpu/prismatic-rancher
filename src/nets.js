// ===== NETS =====
// Net gun shots and landed nets (GDD 5): a net that catches is spent, a missed
// net lands and can be picked back up. Fixed pools for both.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { hitTest, netHit } from './unicorns.js';
import { sent } from './upload.js';

const N = CONFIG.net;
const fly = [];
const ground = [];
let mesh = null;
let pickedUp = 0;
let spent = 0;
// Reused result of netCounts (no object per call; read the fields at once).
const counts = { flying: 0, landed: 0, spent: 0, pending: 0 };
const tmpM = new THREE.Matrix4();

// Read-only access for the minimap: landed nets waiting to be picked up (on, x, z).
export function groundNets() {
  return ground;
}

export function makeNets(scene, mats, geos) {
  for (let i = 0; i < N.flyPool; i++) fly.push({ on: false, x: 0, z: 0, prevX: 0, prevZ: 0, vx: 0, vz: 0, dist: 0 });
  for (let i = 0; i < N.groundPool; i++) ground.push({ on: false, x: 0, z: 0 });
  mesh = new THREE.InstancedMesh(geos.net, mats.sprite, N.flyPool + N.groundPool);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.matrixAutoUpdate = false;
  // Enlarged bounding sphere over the whole world instead of switching culling off (rule 35).
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CONFIG.world.volcanoRadius + 20);
  const c = new THREE.Color(CONFIG.colors.net);
  for (let i = 0; i < N.flyPool + N.groundPool; i++) mesh.setColorAt(i, c);
  scene.add(mesh);
  resetNets();
}

export function resetNets() {
  for (const f of fly) f.on = false;
  for (const g of ground) g.on = false;
  pickedUp = 0;
  spent = 0;
}

// Fires one net from x,z along dir; false when every flying slot is busy.
// HOT
export function fireNet(x, z, dirX, dirZ) {
  for (const f of fly) {
    if (f.on) continue;
    f.on = true;
    f.x = f.prevX = x + dirX * 0.6;
    f.z = f.prevZ = z + dirZ * 0.6;
    f.vx = dirX * N.speed;
    f.vz = dirZ * N.speed;
    f.dist = 0;
    return true;
  }
  return false;
}

// HOT
export function stepNets(dt, pl) {
  for (const f of fly) {
    if (!f.on) continue;
    f.prevX = f.x;
    f.prevZ = f.z;
    f.x += f.vx * dt;
    f.z += f.vz * dt;
    f.dist += N.speed * dt;
    const hit = hitTest(f.x, f.z, N.hitPad);
    if (hit >= 0) {
      netHit(hit);
      f.on = false;
      spent++;
    } else if (f.dist >= N.range) {
      land(f);
    }
  }
  const r2 = N.pickupRadius * N.pickupRadius;
  for (const g of ground) {
    if (!g.on || (g.x - pl.x) ** 2 + (g.z - pl.z) ** 2 > r2) continue;
    g.on = false;
    pickedUp++;
  }
}

// HOT
function land(f) {
  f.on = false;
  for (const g of ground) {
    if (g.on) continue;
    g.on = true;
    g.x = f.x;
    g.z = f.z;
    return;
  }
  // HOT-OK: no free ground slot (pool sized above the net count); fail loudly.
  throw new Error('ground net pool full');
}

// Nets walked over since the last call (the caller adds them back to the hand).
// HOT
export function takePickedUp() {
  const n = pickedUp;
  pickedUp = 0;
  return n;
}

// Nets that caught a unicorn since the last refill; refilling restores them.
export function takeSpent() {
  const n = spent;
  spent = 0;
  return n;
}

// Brings every missed net lying in the field back (the barn and posts: a full refill). How many.
// HOT
export function recallNets() {
  let n = 0;
  for (const g of ground) {
    if (!g.on) continue;
    g.on = false;
    n++;
  }
  return n;
}

// After loading a save, nets not in hand count as spent until the next barn refill.
export function setSpent(n) {
  spent = n;
}

// Counts for the net conservation invariant and refills (fills one reused object).
// HOT
export function netCounts() {
  counts.flying = 0;
  counts.landed = 0;
  for (const f of fly) if (f.on) counts.flying++;
  for (const g of ground) if (g.on) counts.landed++;
  counts.spent = spent;
  counts.pending = pickedUp;
  return counts;
}

// HOT
export function drawNets(alpha) {
  let i = 0;
  for (const f of fly) {
    const s = f.on ? 1 : 0;
    tmpM.makeScale(s, s, s).setPosition(f.prevX + (f.x - f.prevX) * alpha, 1.0, f.prevZ + (f.z - f.prevZ) * alpha);
    mesh.setMatrixAt(i++, tmpM);
  }
  for (const g of ground) {
    const s = g.on ? 1 : 0;
    tmpM.makeScale(s, s * 0.15, s).setPosition(g.x, 0.08, g.z);
    mesh.setMatrixAt(i++, tmpM);
  }
  sent(mesh);
}
