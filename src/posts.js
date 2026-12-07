// ===== POSTS =====
// Pickup posts (GDD 5): standing by one refills nets and knockdown pips. Fixed
// positions from CONFIG, built once as one merged mesh (one draw call), matrices
// frozen. Simple circle collision; props are kept clear of them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';

const P = CONFIG.posts;
const L = P.enabled ? P.list : [];

export function makePosts(scene, mats, geos) {
  if (L.length === 0) return;
  const parts = [];
  for (let i = 0; i < L.length; i += 2) parts.push(geos.post.clone().translate(L[i], 0, L[i + 1]));
  const mesh = new THREE.Mesh(mergeGeometries(parts), mats.solid);
  for (const g of parts) g.dispose();
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
}

// True when x,z is within r of a post.
// HOT
export function nearPost(x, z, r) {
  for (let i = 0; i < L.length; i += 2) {
    if ((L[i] - x) ** 2 + (L[i + 1] - z) ** 2 <= r * r) return true;
  }
  return false;
}

// HOT
export function atPost(x, z) {
  return nearPost(x, z, P.radius);
}

// Pushes a body out of every post it overlaps.
// HOT
export function collidePosts(body, r) {
  for (let i = 0; i < L.length; i += 2) {
    const dx = body.x - L[i];
    const dz = body.z - L[i + 1];
    const min = r + P.body;
    const d2 = dx * dx + dz * dz;
    if (d2 >= min * min || d2 === 0) continue;
    const d = Math.sqrt(d2);
    body.x = L[i] + (dx / d) * min;
    body.z = L[i + 1] + (dz / d) * min;
  }
}
