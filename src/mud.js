// ===== MUD =====
// Batch 3b.2 (GDD 4, 12): toffee mud pools in Syrup Bog slow the player to a crawl;
// waders (bought at the counter) make it a wade. Fixed pools from CONFIG, one merged flat
// mesh (one draw call), matrices frozen. Lookup is a short loop over the pools.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { shop } from './shop.js';

const M = CONFIG.mud;
const L = M.enabled ? M.list : [];

export function makeMud(scene, mats, geos) {
  if (L.length === 0) return;
  const n = L.length / 3;
  const mesh = new THREE.InstancedMesh(geos.patch, mats.sprite, n);
  const c = new THREE.Color(CONFIG.colors.mud);
  const m = new THREE.Matrix4();
  for (let k = 0; k < n; k++) {
    const r = L[k * 3 + 2];
    mesh.setMatrixAt(k, m.makeScale(r, 1, r).setPosition(L[k * 3], 0, L[k * 3 + 1]));
    mesh.setColorAt(k, c);
  }
  mesh.matrixAutoUpdate = false;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CONFIG.world.volcanoRadius + 20);
  scene.add(mesh);
}

// True when x,z is in a toffee pool.
// HOT
export function inMud(x, z) {
  for (let i = 0; i < L.length; i += 3) {
    const dx = x - L[i];
    const dz = z - L[i + 1];
    if (dx * dx + dz * dz <= L[i + 2] * L[i + 2]) return true;
  }
  return false;
}

// Share of normal speed at x,z: 1 on dry ground, a crawl in mud, a wade with waders.
// HOT
export function mudShare(x, z) {
  if (!inMud(x, z)) return 1;
  return shop.waders ? M.wadersSlow : M.slow;
}

// Read-only list for tests (allocates; never called by the game).
export function mudPools() {
  const out = [];
  for (let i = 0; i < L.length; i += 3) out.push({ x: L[i], z: L[i + 1], r: L[i + 2] });
  return out;
}
