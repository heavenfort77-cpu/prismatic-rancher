// ===== PLAYER =====
// The rancher. Logic in fixed steps; drawing interpolates
// between the last two steps. The mesh is kept; newRun resets every field.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { mudShare } from './mud.js';
import { collide } from './world.js';
import { rodeo } from './rodeo.js';
import { makeGait, gaitStep } from './gait.js';

const PC = CONFIG.player;
const gait = makeGait(1);

export function makePlayer(scene, mats, geos) {
  const mesh = new THREE.Mesh(geos.player, mats.sprite);
  scene.add(mesh);
  const p = { mesh, x: 0, z: 0, prevX: 0, prevZ: 0, vx: 0, vz: 0, facing: 0, prevFacing: 0, running: false, down: 0 };
  resetPlayer(p, PC.spawnX, PC.spawnZ);
  return p;
}

// Everything a rebuild would have reset, reset explicitly.
export function resetPlayer(p, x, z) {
  p.x = p.prevX = x;
  p.z = p.prevZ = z;
  p.vx = p.vz = 0;
  p.facing = p.prevFacing = 0;
  p.running = false;
  p.down = 0;
  drawPlayer(p, 1);
}

// One fixed logic step. aimX/aimZ is a world direction, or 0,0 for none.
// HOT
export function stepPlayer(p, inp, aimX, aimZ, dt) {
  p.prevX = p.x;
  p.prevZ = p.z;
  p.prevFacing = p.facing;
  if (p.down > 0) {
    stepDown(p, dt);
    return;
  }
  // Toffee mud slows to a crawl, or a wade with waders (3b.2).
  // Leading a tamed Elder (5c.2): walk only.
  const run = inp.running && !rodeo.leading;
  const speed = (run ? PC.runSpeed : PC.walkSpeed) * mudShare(p.x, p.z);
  const k = Math.min(1, PC.accel * dt);
  p.vx += (inp.moveX * speed - p.vx) * k;
  p.vz += (inp.moveZ * speed - p.vz) * k;
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  collide(p, PC.radius);
  p.running = run;
  if (aimX !== 0 || aimZ !== 0) p.facing = Math.atan2(-aimX, -aimZ);
  else if (inp.moveX !== 0 || inp.moveZ !== 0) p.facing = Math.atan2(-inp.moveX, -inp.moveZ);
}

// Lying down after a gas launch: no control, the launch speed fades (GDD 5).
// HOT
function stepDown(p, dt) {
  p.down = Math.max(0, p.down - dt);
  const k = Math.max(0, 1 - CONFIG.gas.launchDrag * dt);
  p.vx *= k;
  p.vz *= k;
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  collide(p, PC.radius);
  p.running = false;
}

// HOT
export function drawPlayer(p, alpha) {
  const m = p.mesh;
  m.position.set(p.prevX + (p.x - p.prevX) * alpha, 0, p.prevZ + (p.z - p.prevZ) * alpha);
  let d = p.facing - p.prevFacing;
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  m.rotation.y = p.prevFacing + d * alpha;
  // Knocked down: the sprite lies on its side.
  m.rotation.z = p.down > 0 ? 1.3 : 0;
  m.updateMatrixWorld();
  // Lying down, the legs are still.
  const step = gaitStep(gait, 0, m.position.x, m.position.z, CONFIG.walk.footStride, CONFIG.walk.rate);
  m.matrixWorld.elements[3] = p.down > 0 ? 0 : step;
}
