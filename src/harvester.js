// ===== HARVESTER =====
// The carnival harvester (GDD 7, batch 3a): a pen unicorn rides the raised conveyor
// into the mouth, the pop-tap bar sweeps once (the first harvest ever waits for a tap),
// then the piñata pop throws all three resources out as debris in one burst. Debris is the
// pay (owner grill 2026-12-07 22:00): each piece carries one resource and banks it when
// collected (walk near: magnet pull); pieces past the pool bank at once, never lost.
// Debris on the floor slows the conveyor until it is collected.
// Rider and debris are fixed instanced meshes; debris pieces are a fixed pool.
import { popUnicorn, popElder } from './book.js';
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { ranch, takeFromPen, countHarvest, bankResource } from './ranch.js';
import { shop } from './shop.js';
import { inPopReach } from './yard.js';
import { markEvent } from './perf.js';
import { useCorn } from './treats.js';
import { hasTrait, cleanGene, FIZZ, PUFF, SPIKE, GLOW } from './genes.js';
import { rodeo } from './rodeo.js';
import { startEnding } from './ending.js';
import { dress } from './gait.js';

const H = CONFIG.harvester;
const D = CONFIG.debris;
const Y = CONFIG.yield;
const BR = CONFIG.breed;
const HN = CONFIG.harness;
export const IDLE = 0;
export const RIDE = 1;
export const TAP = 2;
export const POP = 3;
// Debris piece states.
const FREE = 0;
const FLYING = 1;
const FLOOR = 2;
const PULLED = 3;
const LEN = H.x - H.width / 2 - H.conveyorX;
const CHUTE_X = H.x + H.width / 2 + 1.2;

// grade: 0 no tap, 1 tapped outside the sweet zone, 2 inside it.
export const harv = {
  phase: IDLE, color: -1, big: 0, along: 0, prevAlong: 0, tapT: 0, mark: 0, grade: 0, popT: 0,
  speed: 1, debris: 0, collected: 0, pops: 0, firstNoTap: 0, cornPops: 0, inReach: false, yields: new Int32Array(3),
  // Resources riding on floor pieces, and banked at once because the pool was full.
  owed: 0, overflow: 0,
  // Unicorns waiting on the belt behind the rider (3b.2 conveyor capacity: belt - 1 can wait).
  queued: 0, qColor: new Int8Array(CONFIG.shop.beltMax), qBig: new Uint8Array(CONFIG.shop.beltMax), qVersion: 0,
  // Genes of the rider and the waiting ones (3c: traits change the yield, breed.js).
  gene: 0, qGene: new Int32Array(CONFIG.shop.beltMax),
  // 5c.2: the rider is the tamed Elder (the jackpot); Elder pops so far.
  elder: 0, elderPops: 0,
};
const dState = new Uint8Array(D.pool);
const dX = new Float32Array(D.pool);
const dZ = new Float32Array(D.pool);
const dY = new Float32Array(D.pool);
const dTX = new Float32Array(D.pool);
const dTZ = new Float32Array(D.pool);
const dT = new Float32Array(D.pool);
// Resource kind (0 fuel, 1 steaks, 2 shrapnel) and amount each piece carries.
const dKind = new Uint8Array(D.pool);
const dAmt = new Int16Array(D.pool);
// Pieces per resource for one burst (reused).
const per = new Int32Array(3);
const payColors = [];
let rider = null;
let drawnQ = -1;
let pieces = null;
let debrisDirty = true;
const rarityColors = [];
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const FACE_EAST = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);

export function makeHarvester(scene, mats, geos) {
  for (const c of CONFIG.rarity.colors) rarityColors.push(new THREE.Color(c));
  rider = new THREE.InstancedMesh(geos.unicorn, mats.sprite, CONFIG.shop.beltMax);
  rider.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rider.matrixAutoUpdate = false;
  rider.setMatrixAt(0, tmpM.makeScale(0, 0, 0));
  rider.setColorAt(0, rarityColors[0]);
  pieces = new THREE.InstancedMesh(geos.debrisPiece, mats.sprite, D.pool);
  pieces.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pieces.matrixAutoUpdate = false;
  for (const c of CONFIG.colors.debrisPay) payColors.push(new THREE.Color(c));
  for (let i = 0; i < D.pool; i++) {
    pieces.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    pieces.setColorAt(i, payColors[0]);
  }
  // Spheres over the yard instead of switching culling off (rule 35).
  rider.boundingSphere = new THREE.Sphere(new THREE.Vector3(H.x, 0, H.z), H.x + 4);
  pieces.boundingSphere = new THREE.Sphere(new THREE.Vector3(H.x, 0, H.z), 30);
  scene.add(rider, pieces);
}

// Fresh conveyor and floor, or the saved ones: a saved rider starts again at the
// conveyor start; saved debris lands again in the spill area with its pay (pay pairs
// kind, amount; saves from before 3a.1 have none: those resources were banked at the pop).
export function resetHarvester(save) {
  const s = save && typeof save === 'object' ? save : {};
  harv.phase = IDLE;
  harv.color = -1;
  harv.big = 0;
  harv.gene = 0;
  harv.along = harv.prevAlong = harv.tapT = harv.mark = harv.popT = 0;
  harv.grade = harv.collected = harv.pops = harv.firstNoTap = harv.cornPops = 0;
  harv.elder = harv.elderPops = 0;
  harv.yields.fill(0);
  dState.fill(FREE);
  harv.debris = harv.owed = harv.overflow = 0;
  harv.queued = 0;
  harv.qVersion++;
  const r = s.rider;
  if (r && r.elder && HN.enabled) startRide(HN.riderColor, 1, 0, 1);
  else if (r && Number.isInteger(r.color) && r.color >= 0 && r.color < CONFIG.rarity.colors.length) startRide(r.color, r.big ? 1 : 0, cleanGene(r.gene));
  const q = Array.isArray(s.queue) ? s.queue : [];
  for (const e of q) {
    if (!e || !Number.isInteger(e.color) || e.color < 0 || e.color >= CONFIG.rarity.colors.length) continue;
    if (harv.phase === IDLE) startRide(e.color, e.big ? 1 : 0, cleanGene(e.gene));
    else if (1 + harv.queued < shop.belt) enqueue(e.color, e.big ? 1 : 0, cleanGene(e.gene));
  }
  const n = Math.max(0, Math.min(D.pool, s.debris | 0));
  const pay = Array.isArray(s.pay) ? s.pay : [];
  for (let i = 0; i < n; i++) {
    landPiece(i);
    const kind = pay[i * 2] | 0;
    setPay(i, kind >= 0 && kind < 3 ? kind : 0, Math.max(0, pay[i * 2 + 1] | 0));
    harv.owed += dAmt[i];
  }
  harv.debris = n;
  harv.speed = speedFor(n);
  debrisDirty = true;
}

export function harvSave() {
  const pay = [];
  for (let i = 0; i < D.pool; i++) if (dState[i] !== FREE) pay.push(dKind[i], dAmt[i]);
  const queue = [];
  for (let i = 0; i < harv.queued; i++) queue.push({ color: harv.qColor[i], big: harv.qBig[i] === 1, gene: harv.qGene[i] });
  const rd = harv.phase === IDLE ? null : harv.elder ? { elder: true } : { color: harv.color, big: harv.big === 1, gene: harv.gene };
  return { rider: rd, queue, debris: harv.debris, pay };
}

// A unicorn waits on the belt start behind the rider.
function enqueue(color, big, gene) {
  harv.qColor[harv.queued] = color;
  harv.qBig[harv.queued] = big;
  harv.qGene[harv.queued] = gene;
  harv.queued++;
  harv.qVersion++;
}

// True when the belt has no room for another unicorn (rider plus waiting = belt capacity).
// HOT
export function beltFull() {
  return harv.phase !== IDLE && 1 + harv.queued >= shop.belt;
}

// HOT
function setPay(i, kind, amount) {
  dKind[i] = kind;
  dAmt[i] = amount;
  pieces.setColorAt(i, payColors[kind]);
  pieces.instanceColor.needsUpdate = true;
}

function startRide(color, big, gene, elder) {
  harv.phase = RIDE;
  harv.elder = elder ? 1 : 0;
  harv.color = color;
  harv.big = big;
  harv.gene = gene;
  harv.along = harv.prevAlong = 0;
  harv.grade = 0;
  rider.setColorAt(0, rarityColors[color]);
  rider.instanceColor.needsUpdate = true;
}

// Sends the unicorn in pen slot i to the conveyor (or to wait on the belt behind the rider,
// with the capacity upgrade). False when the belt is full or the slot empty.
export function trySend(i) {
  if (!H.enabled || beltFull()) return false;
  const code = takeFromPen(i);
  if (code < 0) return false;
  if (harv.phase === IDLE) startRide(code >> 1, code & 1, ranch.takenGene);
  else enqueue(code >> 1, code & 1, ranch.takenGene);
  ranch.dirty = true;
  markEvent('send');
  return true;
}

// 5c.2: sends the tamed Elder waiting at its spot onto the empty belt (it rides alone). False
// when no Elder waits or the belt holds anything.
export function trySendElder() {
  if (!H.enabled || !rodeo.atSpot || harv.phase !== IDLE || harv.queued > 0) return false;
  rodeo.atSpot = false;
  rodeo.sent++;
  // It joins the ranch count as it is sent (penned = pens + intake + belt + harvests + ...).
  ranch.penned++;
  rodeo.version++;
  rodeo.dirty = true;
  startRide(HN.riderColor, 1, 0, 1);
  markEvent('send');
  return true;
}

// Returns the action presses left over: the pop tap takes them only while the bar sweeps
// and the player is in reach (owner grill 2026-12-07 22:00); otherwise they go to the hunt.
// HOT
export function stepHarvester(dt, pl, actions) {
  harv.inReach = H.enabled && inPopReach(pl.x, pl.z);
  stepDebris(dt, pl);
  if (harv.phase === RIDE) ride(dt);
  else if (harv.phase === TAP) return tapPhase(dt, actions);
  else if (harv.phase === POP) popPhase(dt);
  return actions;
}

// Conveyor speed share for n pieces on the floor; set wherever the debris count changes.
// HOT
function speedFor(n) {
  return Math.max(D.minSpeed, 1 - D.slowPerPiece * n);
}

// HOT
function ride(dt) {
  harv.prevAlong = harv.along;
  harv.along = Math.min(LEN, harv.along + H.rideSpeed * harv.speed * dt);
  if (harv.along < LEN) return;
  harv.phase = TAP;
  harv.tapT = harv.mark = 0;
  markEvent('mouth');
}

// The marker sweeps once; a tap in reach grades and pops. The first harvest ever waits for a tap.
// HOT
function tapPhase(dt, actions) {
  harv.prevAlong = harv.along;
  if (actions > 0 && harv.inReach) {
    harv.grade = harv.mark >= H.zoneFrom && harv.mark <= H.zoneTo ? 2 : 1;
    toPop();
    return 0;
  }
  harv.tapT += dt;
  harv.mark = harv.tapT / H.sweep;
  if (harv.mark < 1) return actions;
  if (ranch.harvests === 0) {
    harv.tapT -= H.sweep;
    harv.mark = harv.tapT / H.sweep;
    return actions;
  }
  harv.grade = 0;
  toPop();
  return actions;
}

// HOT
function toPop() {
  harv.phase = POP;
  harv.popT = 0;
}

// HOT
function popPhase(dt) {
  harv.popT += dt;
  if (harv.popT < H.popDelay) return;
  burst();
}

// The piñata pop: all three resources at once, thrown out as debris from the chute.
// HOT
function burst() {
  // The Elder (5c.2) pays the jackpot: jackpotMult times a big unicorn of the jackpot colour.
  const el = harv.elder === 1;
  const s = CONFIG.rarity.steps[el ? HN.jackpotColor : harv.color];
  const mult = (harv.big ? Y.bigMult : 1) * (el ? HN.jackpotMult : 1) * (harv.grade === 2 ? H.hitMult : 1);
  const g = harv.gene;
  for (let k = 0; k < 3; k++) harv.yields[k] = yieldOf(k, s, g, mult);
  if (ranch.harvests === 0 && harv.grade === 0) harv.firstNoTap++;
  // Popping Corn loaded at the intake (4c.2): a bigger pop, more yield and more debris.
  const corn = useCorn();
  const T = CONFIG.treats;
  if (corn) {
    for (let k = 0; k < 3; k++) harv.yields[k] = Math.ceil(harv.yields[k] * T.cornYield);
    harv.cornPops++;
  }
  countHarvest();
  spillDebris(splitPay(Math.ceil((D.base + D.perStep * s + (harv.big ? D.bigExtra : 0)) * (corn ? T.cornDebris : 1))));
  harv.pops++;
  // 5d: a pop stamps the trait book (the Elder, or the rider's colour and traits).
  if (el) popElder();
  else popUnicorn(harv.color, g);
  if (el) {
    harv.elderPops++;
    startEnding();
  }
  harv.phase = IDLE;
  harv.elder = 0;
  harv.color = -1;
  harv.gene = 0;
  markEvent('pop');
  if (harv.queued === 0) return;
  // The next one on the belt starts its ride.
  const c = harv.qColor[0];
  const b = harv.qBig[0];
  const qg = harv.qGene[0];
  for (let i = 1; i < harv.queued; i++) {
    harv.qColor[i - 1] = harv.qColor[i];
    harv.qBig[i - 1] = harv.qBig[i];
    harv.qGene[i - 1] = harv.qGene[i];
  }
  harv.queued--;
  harv.qVersion++;
  startRide(c, b, qg);
}

// What a harvest gives of resource kind k: rarity step s, gene g, times mult (6a.1: the race pay
// is a share of it).
// HOT
export function yieldOf(k, s, g, mult) {
  const more = Math.max(0, s - Y.rareFrom) * Y.rareMore[k];
  if (k === 0) return traitYield((Y.fuelBase + Y.fuelPerStep * s + more + (hasTrait(g, FIZZ) ? BR.fizzFuel : 0)) * mult, g);
  if (k === 1) return traitYield((Y.steakBase + Y.steakPerStep * s + more + (hasTrait(g, PUFF) ? BR.puffSteaks : 0)) * mult, g);
  return traitYield((Y.shrapBase + Math.ceil(s / 2) + more + (hasTrait(g, SPIKE) ? BR.spikeShrap : 0)) * mult, g);
}

// A yield rounded, then raised by Glow (3c: times CONFIG.breed.glowMult, rounded up).
// HOT
function traitYield(v, g) {
  const n = Math.round(v);
  return hasTrait(g, GLOW) ? Math.ceil(n * BR.glowMult) : n;
}

// Shares n pieces between the three yields (sets per[]): every resource with a yield gets
// at least one piece, the rest go where a piece would carry the most. Never more pieces
// than resource units. Returns the piece count.
// HOT
function splitPay(n) {
  const y = harv.yields;
  n = Math.min(n, y[0] + y[1] + y[2]);
  let left = n;
  for (let k = 0; k < 3; k++) {
    per[k] = y[k] > 0 ? 1 : 0;
    left -= per[k];
  }
  while (left > 0) {
    let best = -1;
    for (let k = 0; k < 3; k++) if (per[k] < y[k] && (best < 0 || y[k] * per[best] > y[best] * per[k])) best = k;
    per[best]++;
    left--;
  }
  return n;
}

// Throws the burst's pieces, each with its share of one yield. A piece that finds the
// pool full banks its resource at once (never lost).
// HOT
function spillDebris(n) {
  let i = 0;
  for (let k = 0; k < 3; k++) {
    const y = harv.yields[k];
    for (let j = 0; j < per[k]; j++) {
      const amount = ((y / per[k]) | 0) + (j < y % per[k] ? 1 : 0);
      while (i < D.pool && dState[i] !== FREE) i++;
      if (i >= D.pool) {
        bankResource(k, amount);
        harv.overflow += amount;
        continue;
      }
      dState[i] = FLYING;
      dT[i] = 0;
      dTX[i] = D.spillX0 + Math.random() * (D.spillX1 - D.spillX0);
      dTZ[i] = D.spillZ0 + Math.random() * (D.spillZ1 - D.spillZ0);
      setPay(i, k, amount);
      harv.owed += amount;
      harv.debris++;
    }
  }
  harv.speed = speedFor(harv.debris);
  debrisDirty = true;
  return n;
}

function landPiece(i) {
  dState[i] = FLOOR;
  dX[i] = dTX[i] = D.spillX0 + Math.random() * (D.spillX1 - D.spillX0);
  dZ[i] = dTZ[i] = D.spillZ0 + Math.random() * (D.spillZ1 - D.spillZ0);
  dY[i] = 0;
}

// HOT
function stepDebris(dt, pl) {
  if (harv.debris === 0) return;
  for (let i = 0; i < D.pool; i++) {
    const st = dState[i];
    if (st === FLYING) flyPiece(i, dt);
    else if (st === FLOOR) magnetPiece(i, pl);
    else if (st === PULLED) pullPiece(i, dt, pl);
  }
}

// HOT
function flyPiece(i, dt) {
  dT[i] += dt;
  const f = Math.min(1, dT[i] / D.flight);
  dX[i] = CHUTE_X + (dTX[i] - CHUTE_X) * f;
  dZ[i] = H.z + (dTZ[i] - H.z) * f;
  dY[i] = 1.2 * (1 - f) + D.arc * 4 * f * (1 - f);
  debrisDirty = true;
  if (f >= 1) dState[i] = FLOOR;
}

// HOT
function magnetPiece(i, pl) {
  const dx = pl.x - dX[i];
  const dz = pl.z - dZ[i];
  if (dx * dx + dz * dz <= D.magnet * D.magnet) dState[i] = PULLED;
}

// HOT
function pullPiece(i, dt, pl) {
  const dx = pl.x - dX[i];
  const dz = pl.z - dZ[i];
  const d = Math.hypot(dx, dz);
  debrisDirty = true;
  if (d <= D.collect) {
    dState[i] = FREE;
    harv.debris--;
    harv.speed = speedFor(harv.debris);
    harv.collected++;
    harv.owed -= dAmt[i];
    bankResource(dKind[i], dAmt[i]);
    dAmt[i] = 0;
    // Floor clean: one save for the whole pickup.
    if (harv.debris === 0) ranch.dirty = true;
    return;
  }
  const step = Math.min(d, D.pullSpeed * dt);
  dX[i] += (dx / d) * step;
  dZ[i] += (dz / d) * step;
}

// HOT
export function drawHarvester(alpha) {
  drawRider(alpha);
  if (!debrisDirty) return;
  debrisDirty = false;
  for (let i = 0; i < D.pool; i++) {
    const s = dState[i] === FREE ? 0 : 1;
    pieces.setMatrixAt(i, tmpM.compose(tmpP.set(dX[i], dY[i], dZ[i]), tmpQ.identity(), tmpS.set(s, s, s)));
  }
  pieces.instanceMatrix.needsUpdate = true;
}

// The rider moves along the conveyor, waits at the mouth, and shrinks into it at the pop.
// HOT
function drawRider(alpha) {
  if (harv.phase === IDLE) {
    if (rider.count === 0) return;
    rider.count = 0;
    return;
  }
  rider.count = 1 + harv.queued;
  if (drawnQ !== harv.qVersion) drawQueue();
  const a = harv.prevAlong + (harv.along - harv.prevAlong) * alpha;
  const base = harv.elder ? HN.riderScale : harv.big ? CONFIG.unicorn.bigScale : 1;
  const s = harv.phase === POP ? base * Math.max(0, 1 - harv.popT / H.popDelay) : base;
  const y = H.conveyorY0 + (H.conveyorY1 - H.conveyorY0) * (a / LEN);
  rider.setMatrixAt(0, dress(tmpM.compose(tmpP.set(H.conveyorX + a, y, H.z), FACE_EAST, tmpS.set(s, s, s)), 0, harv.elder ? 0 : harv.gene));
  rider.instanceMatrix.needsUpdate = true;
}

// Waiting unicorns stand at the belt start, one behind the other (redrawn on a change).
// HOT
function drawQueue() {
  drawnQ = harv.qVersion;
  for (let i = 0; i < harv.queued; i++) {
    const s = harv.qBig[i] ? CONFIG.unicorn.bigScale : 1;
    rider.setMatrixAt(1 + i, dress(tmpM.compose(tmpP.set(H.conveyorX - 1.2 * (i + 1), H.conveyorY0, H.z), FACE_EAST, tmpS.set(s, s, s)), 0, harv.qGene[i]));
    rider.setColorAt(1 + i, rarityColors[harv.qColor[i]]);
  }
  rider.instanceColor.needsUpdate = true;
}

// Always-true harvester rules, checked every step in test runs. Returns the unicorns on
// the conveyor, rider and waiting (for the pen count rule). Allocates only on a failure.
export function checkHarvester(violations) {
  let n = 0;
  let owed = 0;
  for (let i = 0; i < D.pool; i++) {
    if (dState[i] === FREE) continue;
    n++;
    owed += dAmt[i];
    if (dAmt[i] < 0 || dKind[i] > 2) violations.push('debris piece ' + i + ' pay ' + dKind[i] + ':' + dAmt[i]);
  }
  if (n !== harv.debris) violations.push('debris count ' + harv.debris + ' but ' + n + ' active');
  if (owed !== harv.owed) violations.push('debris pay ' + owed + ' but owed ' + harv.owed);
  if (Math.abs(harv.speed - speedFor(harv.debris)) > 1e-6) violations.push('conveyor speed ' + harv.speed + ' with ' + harv.debris + ' debris');
  if (harv.firstNoTap > 0) violations.push('first harvest popped without a tap');
  if (harv.phase !== IDLE && harv.color < 0) violations.push('conveyor phase ' + harv.phase + ' without a rider');
  if (harv.queued > 0 && harv.phase === IDLE) violations.push('unicorns waiting on an idle belt');
  if (harv.queued < 0 || (harv.phase !== IDLE && 1 + harv.queued > shop.belt)) violations.push('belt over capacity ' + harv.queued + ' waiting, belt ' + shop.belt);
  return (harv.phase === IDLE ? 0 : 1) + harv.queued;
}

// Read-only snapshots for tests (allocate; never called by the game).
export function harvInfo() {
  return { phase: harv.phase, along: harv.along, len: LEN, mark: harv.mark, grade: harv.grade, speed: harv.speed, debris: harv.debris, collected: harv.collected, pops: harv.pops, cornPops: harv.cornPops, inReach: harv.inReach, color: harv.color, big: harv.big, yields: Array.from(harv.yields), owed: harv.owed, overflow: harv.overflow, queued: harv.queued, queue: Array.from(harv.qColor.subarray(0, harv.queued)), elder: harv.elder, elderPops: harv.elderPops };
}

export function debrisSpots() {
  const out = [];
  for (let i = 0; i < D.pool; i++) if (dState[i] === FLOOR) out.push({ x: dX[i], z: dZ[i], kind: dKind[i], amount: dAmt[i] });
  return out;
}

// Nearest debris piece on the floor (test bot, 3b.3): writes its x, z into out; false when none.
// HOT
export function nearestDebris(x, z, out) {
  let best = -1;
  let bd = Infinity;
  for (let i = 0; i < D.pool; i++) {
    if (dState[i] !== FLOOR && dState[i] !== FLYING) continue;
    const d = (dX[i] - x) * (dX[i] - x) + (dZ[i] - z) * (dZ[i] - z);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  if (best < 0) return false;
  out.x = dState[best] === FLYING ? dTX[best] : dX[best];
  out.z = dState[best] === FLYING ? dTZ[best] : dZ[best];
  return true;
}
