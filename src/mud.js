// ===== MUD =====
// Batch 3b.2 (GDD 4, 12): toffee mud pools in Syrup Bog slow the player to a crawl;
// waders (bought at the counter) make it a wade. Fixed pools from CONFIG, one merged flat
// mesh (one draw call), matrices frozen. Lookup is a short loop over the pools.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';
import { shop } from './shop.js';

const M = CONFIG.mud;
const L = M.enabled ? M.list : [];

export function makeMud(scene, mats) {
  if (L.length === 0) return;
  const parts = [];
  const c = new THREE.Color(CONFIG.colors.mud);
  for (let i = 0; i < L.length; i += 3) {
    const g = new THREE.CircleGeometry(L[i + 2], M.segments).rotateX(-Math.PI / 2).translate(L[i], M.y, L[i + 1]);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) a.set([c.r, c.g, c.b], k * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts), mats.solid);
  for (const g of parts) g.dispose();
  mesh.matrixAutoUpdate = false;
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
