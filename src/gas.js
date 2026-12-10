// ===== GAS =====
// Gas jets during the tie (GDD 5). While the player is in reach of a tangled
// unicorn, its jet clock runs; when it runs out the jet locks onto where the
// player stands and shows its tell (a ring of the true hit area plus a centre
// shape per effect: launch triangle, smear round, reverse square) for at least
// 0.4 s. Then it fires: a player still inside the ring takes the effect.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { pool, fairness, TANGLED } from './unicorns.js';
import { hunt, applyGas } from './hunt.js';
import { settings } from './save.js';
import { markEvent } from './perf.js';
import { hasTrait, FIZZ } from './genes.js';
import { RING_CAVERNS, RING_MEADOW } from './world.js';
import { askSonic, TIE } from './sonic.js';
import { sent } from './upload.js';

const G = CONFIG.gas;
export const LAUNCH = 0;
export const SMEAR = 1;
export const REVERSE = 2;
const MIN_TELL = 0.4;
export const jet = { on: false, effect: 0, x: 0, z: 0, fromX: 0, fromZ: 0, tell: 0, tellMax: 0, cloud: 0, cloudX: 0, cloudZ: 0, cloudEffect: 0, fired: 0, hits: 0 };
let forced = -1;
let ring = null;
let cloud = null;
const shapes = [];
const colors = CONFIG.colors.gas.map((hex) => new THREE.Color(hex));
const tmpM = new THREE.Matrix4();

export function makeGas(scene, mats, geos) {
  ring = one(scene, geos.netRing, mats.sprite);
  cloud = one(scene, geos.gasCloud, mats.sprite);
  for (let i = 0; i < geos.gasShapes.length; i++) {
    shapes.push(one(scene, geos.gasShapes[i], mats.sprite));
    shapes[i].setColorAt(0, colors[i]);
  }
  resetGas();
}

function one(scene, geo, mat) {
  const m = new THREE.InstancedMesh(geo, mat, 1);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.matrixAutoUpdate = false;
  // Enlarged bounding sphere over the whole world instead of switching culling off (rule 35).
  m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CONFIG.world.volcanoRadius + 20);
  m.setMatrixAt(0, tmpM.makeScale(0, 0, 0));
  m.setColorAt(0, colors[0]);
  scene.add(m);
  return m;
}

export function resetGas() {
  jet.on = false;
  jet.cloud = 0;
  jet.fired = 0;
  jet.hits = 0;
  forced = -1;
}

// HOT
export function stepGas(dt, pl) {
  if (jet.cloud > 0) jet.cloud = Math.max(0, jet.cloud - dt);
  if (jet.on) {
    jet.tell += dt;
    if (jet.tell >= jet.tellMax) fire(pl);
    return;
  }
  const t = hunt.tieTarget;
  if (!G.enabled || t < 0 || pl.down > 0) return;
  const u = pool[t];
  if (u.state !== TANGLED) return;
  u.jetIn -= dt;
  if (u.jetIn > 0) return;
  // Fizz (3c): jets come sooner (gaps times CONFIG.breed.fizzJet).
  u.jetIn = (G.againMin + Math.random() * (G.againMax - G.againMin)) * (hasTrait(u.gene, FIZZ) ? CONFIG.breed.fizzJet : 1);
  // In the caverns the tie's jet is a sonic pulse aimed where the player stands (5a.2).
  if (CONFIG.sonic.enabled && u.ring === RING_CAVERNS) askSonic(t, TIE, pl.x, pl.z);
  else startJet(u, pl);
}

// HOT
function startJet(u, pl) {
  jet.on = true;
  jet.effect = forced >= 0 ? forced : pickEffect(Math.random(), u.ring);
  forced = -1;
  jet.x = pl.x;
  jet.z = pl.z;
  jet.fromX = u.x;
  jet.fromZ = u.z;
  jet.tell = 0;
  jet.tellMax = G.tells[jet.effect];
  ring.setColorAt(0, colors[jet.effect]);
  ring.instanceColor.needsUpdate = true;
}

// Weighted pick from r in [0, 1) for a unicorn of that ring (the meadow seldom launches);
// reverse drops out when switched off in settings.
// HOT
export function pickEffect(r, ringAt) {
  const w = ringAt === RING_MEADOW ? G.weightsMeadow : G.weights;
  const n = settings.reverse ? w.length : REVERSE;
  let total = 0;
  for (let i = 0; i < n; i++) total += w[i];
  let x = r * total;
  for (let i = 0; i < n; i++) {
    x -= w[i];
    if (x < 0) return i;
  }
  return n - 1;
}

// HOT
function fire(pl) {
  jet.on = false;
  jet.fired++;
  markEvent('jet');
  if (jet.tell < MIN_TELL - 1e-6) fairness.badJets++;
  jet.cloud = G.cloudTime;
  jet.cloudX = jet.x;
  jet.cloudZ = jet.z;
  jet.cloudEffect = jet.effect;
  cloud.setColorAt(0, colors[jet.effect]);
  cloud.instanceColor.needsUpdate = true;
  if ((pl.x - jet.x) ** 2 + (pl.z - jet.z) ** 2 > G.radius * G.radius) return;
  jet.hits++;
  applyGas(jet.effect, pl, jet.fromX, jet.fromZ);
}

// Test hook only: the next jet from the current tie target comes now, with this effect.
export function forceJet(effect) {
  const t = hunt.tieTarget;
  if (t < 0) return false;
  forced = effect;
  pool[t].jetIn = 0;
  return true;
}

// HOT
export function drawGas() {
  const s = jet.on ? 1 : 0;
  ring.setMatrixAt(0, tmpM.makeScale(G.radius * s, s, G.radius * s).setPosition(jet.x, 0.06, jet.z));
  sent(ring);
  const grow = jet.on ? 0.4 + 0.6 * Math.min(1, jet.tell / jet.tellMax) : 0;
  for (let i = 0; i < shapes.length; i++) {
    const k = i === jet.effect ? grow : 0;
    shapes[i].setMatrixAt(0, tmpM.makeScale(k, k, k).setPosition(jet.x, 0, jet.z));
    sent(shapes[i]);
  }
  const c = jet.cloud > 0 ? G.radius * (0.6 + 0.6 * (1 - jet.cloud / G.cloudTime)) : 0;
  cloud.setMatrixAt(0, tmpM.makeScale(c, c * 0.7, c).setPosition(jet.cloudX, 0, jet.cloudZ));
  sent(cloud);
}
