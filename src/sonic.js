// ===== SONIC =====
// Sonic farts in Rock-Candy Caverns (batch 5a.2, GDD 4, 5 and 14 items 155, 177 to 188). A cavern
// unicorn that bolts may fire one; one being tied fires one in place of its gas jet. Every pulse
// starts with a tell (the unicorn shakes and a ring closes in on it), then runs at a fixed speed
// along a straight line, bouncing off crystal walls, until it has run its range or hits the player.
// A hit without earmuffs is a knockdown (the launch gas path); with earmuffs nothing happens.
// Fixed pool, one instanced ring mesh, nothing created during play.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { pool, fairness, FREE } from './unicorns.js';
import { applyGas } from './hunt.js';
import { shop } from './shop.js';
import { bounceWalls } from './world.js';
import { markEvent } from './perf.js';

const SN = CONFIG.sonic;
const N = SN.pool;
const MIN_TELL = 0.4;
export const OFF = 0;
export const TELL = 1;
export const FLY = 2;
// Why a pulse came: the unicorn bolted (fires from its rear), or it is being tied (aims at the player).
export const BOLT = 1;
export const TIE = 2;
const ph = new Uint8Array(N);
const owner = new Int16Array(N);
const why = new Uint8Array(N);
const tellT = new Float32Array(N);
const aimX = new Float32Array(N);
const aimZ = new Float32Array(N);
const ran = new Float32Array(N);
const bounces = new Uint8Array(N);
const p = { x: 0, z: 0, dx: 0, dz: 0 };
const px = new Float32Array(N);
const pz = new Float32Array(N);
const pdx = new Float32Array(N);
const pdz = new Float32Array(N);
export const sonic = { fired: 0, hits: 0, muffled: 0, bounces: 0, dropped: 0 };
let rings = null;
const cFly = new THREE.Color(CONFIG.colors.sonic);
const cTell = new THREE.Color(CONFIG.colors.sonicTell);
const tmpM = new THREE.Matrix4();

export function makeSonic(scene, mats, geos) {
  if (!SN.enabled) return;
  rings = new THREE.InstancedMesh(geos.netRing, mats.sprite, N);
  rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rings.matrixAutoUpdate = false;
  // Over the whole world, not culling switched off (rule 35).
  rings.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CONFIG.world.volcanoRadius + 20);
  for (let i = 0; i < N; i++) {
    rings.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    rings.setColorAt(i, cFly);
  }
  scene.add(rings);
}

export function resetSonic() {
  ph.fill(OFF);
  sonic.fired = sonic.hits = sonic.muffled = sonic.bounces = sonic.dropped = 0;
}

// Unicorn i asks for a pulse (unicorns.js on a bolt, gas.js in place of a tie jet). A pulse
// already telling for it, or a full pool, drops the ask.
// HOT
export function askSonic(i, reason, tx, tz) {
  if (!SN.enabled) return false;
  let free = -1;
  for (let k = 0; k < N; k++) {
    if (ph[k] === TELL && owner[k] === i) return false;
    if (free < 0 && ph[k] === OFF) free = k;
  }
  if (free < 0) {
    sonic.dropped++;
    return false;
  }
  ph[free] = TELL;
  owner[free] = i;
  why[free] = reason;
  tellT[free] = 0;
  aimX[free] = tx;
  aimZ[free] = tz;
  pool[i].sonic = SN.tell;
  return true;
}

// HOT
export function stepSonic(dt, pl) {
  if (!SN.enabled) return;
  // Bolts asked for in unicorns.js this step (a flag, so unicorns.js needs no import of this module).
  for (let i = 0; i < pool.length; i++) {
    const u = pool[i];
    if (u.sonicAsk === 0) continue;
    u.sonicAsk = 0;
    if (u.state !== FREE) askSonic(i, BOLT, 0, 0);
  }
  for (let k = 0; k < N; k++) {
    if (ph[k] === TELL) stepTell(k, dt);
    else if (ph[k] === FLY) stepFly(k, dt, pl);
  }
}

// HOT
function stepTell(k, dt) {
  const u = pool[owner[k]];
  if (u.state === FREE) {
    ph[k] = OFF;
    return;
  }
  tellT[k] += dt;
  u.sonic = Math.max(0, SN.tell - tellT[k]);
  px[k] = u.x;
  pz[k] = u.z;
  if (tellT[k] < SN.tell) return;
  // A bolting unicorn farts from its rear (behind its heading); a tied one at where the player stood.
  let dx = Math.sin(u.heading);
  let dz = Math.cos(u.heading);
  if (why[k] === TIE) {
    dx = aimX[k] - u.x;
    dz = aimZ[k] - u.z;
    const d = Math.hypot(dx, dz) || 1;
    dx /= d;
    dz /= d;
  }
  pdx[k] = dx;
  pdz[k] = dz;
  ran[k] = 0;
  bounces[k] = 0;
  ph[k] = FLY;
  u.sonic = 0;
  sonic.fired++;
  markEvent('sonic');
}

// HOT
function stepFly(k, dt, pl) {
  let left = SN.speed * dt;
  while (left > 0 && ph[k] === FLY) {
    // Never a zero step: the loop always ends, whatever the range check below does.
    const step = Math.min(left, SN.substep, Math.max(SN.range - ran[k], 1e-3));
    left -= step;
    p.x = px[k] + pdx[k] * step;
    p.z = pz[k] + pdz[k] * step;
    p.dx = pdx[k];
    p.dz = pdz[k];
    if (bounceWalls(p, SN.body)) {
      bounces[k]++;
      sonic.bounces++;
    }
    px[k] = p.x;
    pz[k] = p.z;
    pdx[k] = p.dx;
    pdz[k] = p.dz;
    ran[k] += step;
    const hx = pl.x - p.x;
    const hz = pl.z - p.z;
    if (pl.down <= 0 && hx * hx + hz * hz <= SN.hit * SN.hit) {
      hit(k, pl);
      return;
    }
    if (ran[k] >= SN.range - 1e-6) ph[k] = OFF;
  }
}

// The player is hit: a knockdown without earmuffs (thrown along the pulse), nothing with them.
// HOT
function hit(k, pl) {
  ph[k] = OFF;
  if (tellT[k] < MIN_TELL - 1e-6) fairness.badSonic++;
  if (shop.earmuffs) {
    sonic.muffled++;
    return;
  }
  sonic.hits++;
  applyGas(0, pl, px[k] - pdx[k], pz[k] - pdz[k]);
}

// HOT
export function drawSonic() {
  if (!rings) return;
  // No pulse, no draw call (the ring mesh is hidden away from a live pulse).
  let live = 0;
  for (let k = 0; k < N; k++) live += ph[k] === OFF ? 0 : 1;
  rings.visible = live > 0;
  if (live === 0) return;
  for (let k = 0; k < N; k++) {
    if (ph[k] === OFF) tmpM.makeScale(0, 0, 0);
    else if (ph[k] === TELL) {
      const r = SN.ringTellFrom + (SN.ringTellTo - SN.ringTellFrom) * Math.min(1, tellT[k] / SN.tell);
      tmpM.makeScale(r, 1, r).setPosition(px[k], 0.08, pz[k]);
    } else tmpM.makeScale(SN.ringFly, 1, SN.ringFly).setPosition(px[k], 0.5, pz[k]);
    rings.setMatrixAt(k, tmpM);
    rings.setColorAt(k, ph[k] === TELL ? cTell : cFly);
  }
  rings.instanceMatrix.needsUpdate = true;
  rings.instanceColor.needsUpdate = true;
}

// Always-true rules (test runs): every pulse inside the world with a unit direction, its run
// within range; a telling pulse's unicorn alive. Allocates only on a failure.
export function checkSonic(violations) {
  if (fairness.badSonic > 0) violations.push('sonic hit without a full tell: ' + fairness.badSonic);
  for (let k = 0; k < N; k++) {
    if (ph[k] !== FLY) continue;
    if (Math.abs(Math.hypot(pdx[k], pdz[k]) - 1) > 1e-3) violations.push('sonic direction ' + Math.hypot(pdx[k], pdz[k]));
    if (ran[k] > SN.range + 1e-3) violations.push('sonic ran ' + ran[k]);
  }
}

// Test hooks only (allocate): the pulses, a pulse fired now, and a planted short tell.
export function sonicInfo() {
  const list = [];
  for (let k = 0; k < N; k++) if (ph[k] !== OFF) list.push({ k, phase: ph[k], owner: owner[k], why: why[k], tell: tellT[k], x: px[k], z: pz[k], dx: pdx[k], dz: pdz[k], ran: ran[k], bounces: bounces[k] });
  return { ...sonic, list, badSonic: fairness.badSonic };
}

export function firePulseForTest(x, z, dx, dz, tell) {
  for (let k = 0; k < N; k++) {
    if (ph[k] !== OFF) continue;
    const d = Math.hypot(dx, dz) || 1;
    ph[k] = FLY;
    owner[k] = -1;
    why[k] = BOLT;
    tellT[k] = tell === undefined ? SN.tell : tell;
    px[k] = x;
    pz[k] = z;
    pdx[k] = dx / d;
    pdz[k] = dz / d;
    ran[k] = 0;
    bounces[k] = 0;
    return k;
  }
  return -1;
}
