// ===== TRAILS =====
// Skid marks and glitter in the unicorn's body colour (GDD 5), so a trail hints
// at rarity. One instanced pool; the oldest mark is reused. Only the changed
// instance is uploaded.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const T = CONFIG.trail;
let mesh = null;
let head = 0;
const tmpM = new THREE.Matrix4();

export function makeTrails(scene, mats, geos) {
  mesh = new THREE.InstancedMesh(geos.trailDot, mats.sprite, T.pool);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.matrixAutoUpdate = false;
  // Enlarged bounding sphere over the whole world instead of switching culling off (rule 35).
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CONFIG.world.volcanoRadius + 20);
  const white = new THREE.Color(1, 1, 1);
  for (let i = 0; i < T.pool; i++) mesh.setColorAt(i, white);
  clearTrails();
  scene.add(mesh);
}

export function clearTrails() {
  tmpM.makeScale(0, 0, 0);
  for (let i = 0; i < T.pool; i++) mesh.setMatrixAt(i, tmpM);
  mesh.instanceMatrix.clearUpdateRanges();
  mesh.instanceMatrix.needsUpdate = true;
  head = 0;
}

// HOT
export function dropTrail(x, z, color) {
  const i = head;
  head = (head + 1) % T.pool;
  tmpM.makeScale(1, 1, 1).setPosition(x, 0.06, z);
  mesh.setMatrixAt(i, tmpM);
  mesh.setColorAt(i, color);
  mesh.instanceMatrix.addUpdateRange(i * 16, 16);
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.addUpdateRange(i * 3, 3);
  mesh.instanceColor.needsUpdate = true;
}
