// ===== RACE =====
// The racecourse (batch 6a.1, GDD 13 Racecourse; GDD 14 items 301 on): bought at the counter after
// the bog opens. At the start gate the panel picks a kept unicorn (pens only, not worn out) and
// starts a ride race: the player rides it against faceless rival ranchers for two laps of free
// steering between the rails. Heat is top speed, Puff the weight in a bump. First place pays about
// a third of the Rainbow Fuel and Horn-Shrapnel a harvest of the same unicorn would, every other
// place a small fee; never Sparkle-Steaks (ADR 0004). Each race adds one wear, carried in the gene
// number (genes.js), so it goes wherever the unicorn goes. The racer stays in its pen slot as
// data (ranch.racing = the slot): its box is hidden and it cannot escape until the race ends.
// Fixed pools: typed arrays, one static course mesh, one instanced mesh of racers and one of
// rival riders, both hidden between races. Play time only; a race is not saved.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';
import { ranch, bankResource, FUEL, SHRAP, RACE } from './ranch.js';
import { shop } from './shop.js';
import { rodeo } from './rodeo.js';
import { yieldOf } from './harvester.js';
import { hasTrait, traitsOf, countBits, packGene, wearOf, addWear, HEAT, PUFF, TRAITS } from './genes.js';
import { LEN, HALF_WIDTH, pt, trackS, trackOff, trackPoint, holdInRails } from './track.js';
import { paint } from './materials.js';
import { markEvent } from './perf.js';

const C = CONFIG.race;
const P = CONFIG.pens;
const N = C.field;
const SLOTS = P.max * P.slots;
// Phases: no race, the countdown at the line, running, the result showing.
export const OFF = 0;
export const COUNT = 1;
export const RUN = 2;
export const RESULT = 3;
// pick: the pen slot the panel shows (-1 none). place, lap: the player's, 1 up. fuel, shrap: the
// last race's pay. clock: seconds since the start; late: seconds since the last rival finished.
export const race = {
  phase: OFF, t: 0, clock: 0, late: 0, pick: -1, place: 1, lap: 1, fuel: 0, shrap: 0, done: 0,
  version: 0, races: 0, wins: 0, bumps: 0, rails: 0, bad: 0,
};
// Racer 0 is the player's. Place and last place, heading (0 = north), speed, distance run, finish
// order (0 = still running), top speed, bump weight, lane (metres from the centre line), colour,
// gene, seconds until it can be slowed by a bump again.
const X = new Float64Array(N);
const Z = new Float64Array(N);
const PX = new Float64Array(N);
const PZ = new Float64Array(N);
const HD = new Float64Array(N);
const PH = new Float64Array(N);
const V = new Float64Array(N);
const S = new Float64Array(N);
const RUNLEN = new Float64Array(N);
const DONE = new Uint8Array(N);
const TOP = new Float64Array(N);
const WT = new Float64Array(N);
const LANE = new Float64Array(N);
const COL = new Int8Array(N);
const GENE = new Int32Array(N);
const BUMPT = new Float64Array(N);
// Sideways speed from the last bump, fading (metres a second, along x and z).
const SX = new Float64Array(N);
const SZ = new Float64Array(N);
const aim = { x: 0, z: 0 };
let course = null;
let bodies = null;
let riders = null;
let shownOn = false;
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const colors = [];

export function makeRace(scene, mats, geos) {
  if (!C.enabled) return;
  for (const c of CONFIG.rarity.colors) colors.push(new THREE.Color(c));
  course = new THREE.Mesh(courseGeometry(), mats.solid);
  course.matrixAutoUpdate = false;
  course.visible = false;
  scene.add(course);
  bodies = pooled(scene, geos.unicorn, mats.prop, N, colors[0]);
  riders = pooled(scene, geos.player, mats.prop, N - 1, new THREE.Color(CONFIG.colors.rivalRider));
}

function pooled(scene, geo, mat, n, color) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.matrixAutoUpdate = false;
  // Over the whole course, not culling switched off (rule 35).
  m.boundingSphere = new THREE.Sphere(new THREE.Vector3(C.x, 0, C.z), C.straight / 2 + C.radius + C.width);
  for (let i = 0; i < n; i++) {
    m.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    m.setColorAt(i, color);
  }
  m.visible = false;
  scene.add(m);
  return m;
}

// The whole course as one static mesh: the running surface, the start line, the rail posts and
// the gate post. Built once at load.
function courseGeometry() {
  const parts = [surface()];
  const line = new THREE.BoxGeometry(0.8, 0.02, C.width);
  trackPoint(0, 0);
  parts.push(flat(line.translate(pt.x, C.y + 0.01, pt.z), CONFIG.colors.raceLine));
  const count = Math.round(LEN / C.railGap);
  for (let k = 0; k < count; k++) {
    for (let side = -1; side <= 1; side += 2) {
      trackPoint((k * LEN) / count, side * (HALF_WIDTH + 0.3));
      parts.push(flat(new THREE.BoxGeometry(0.35, 0.7, 0.35).translate(pt.x, 0.35, pt.z), k % 2 ? CONFIG.colors.raceRail : CONFIG.colors.raceLine));
    }
  }
  parts.push(flat(new THREE.BoxGeometry(1.6, 1.4, 0.5).translate(C.gateX, 0.7, C.gateZ - 1.2), CONFIG.colors.raceGate));
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return g;
}

function flat(g, hex) {
  g.deleteAttribute('uv');
  return paint(g, hex);
}

function surface() {
  const n = 96;
  const pos = [];
  const nor = [];
  const idx = [];
  for (let k = 0; k <= n; k++) {
    for (let side = -1; side <= 1; side += 2) {
      trackPoint((k * LEN) / n, side * HALF_WIDTH);
      pos.push(pt.x, C.y, pt.z);
      nor.push(0, 1, 0);
    }
    if (k === n) continue;
    const a = k * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  // Seen from above: the triangles must face up.
  if (faceDown(pos, idx)) for (let i = 0; i < idx.length; i += 3) g.index.setXYZ(i, idx[i], idx[i + 2], idx[i + 1]);
  return paint(g, CONFIG.colors.raceTrack);
}

// True when the first triangle's normal points down.
function faceDown(p, t) {
  const ax = p[t[1] * 3] - p[t[0] * 3];
  const az = p[t[1] * 3 + 2] - p[t[0] * 3 + 2];
  const bx = p[t[2] * 3] - p[t[0] * 3];
  const bz = p[t[2] * 3 + 2] - p[t[0] * 3 + 2];
  return az * bx - ax * bz < 0;
}

// No race running (a new run, a load).
export function resetRace() {
  race.phase = OFF;
  race.pick = -1;
  race.fuel = race.shrap = 0;
  race.races = race.wins = race.bumps = race.rails = race.bad = 0;
  race.version++;
  ranch.racing = -1;
}

// True when x,z is at the start gate (its panel opens once the course is bought).
// HOT
export function atGate(x, z) {
  return shop.course === 1 && (x - C.gateX) * (x - C.gateX) + (z - C.gateZ) * (z - C.gateZ) <= C.gateRadius * C.gateRadius;
}

// True when pen slot i holds a unicorn that can still race.
// HOT
export function canRace(i) {
  return i >= 0 && i < ranch.pens * P.slots && ranch.slotColor[i] >= 0 && wearOf(ranch.slotGene[i]) < C.wearMax;
}

// Moves the panel's pick to the next pen unicorn that can race (-1 when there is none).
// HOT
function nextPick() {
  const from = race.pick;
  race.pick = -1;
  for (let k = 1; k <= SLOTS; k++) {
    const i = (Math.max(-1, from) + k) % SLOTS;
    if (!canRace(i)) continue;
    race.pick = i;
    break;
  }
  if (race.pick !== from) race.version++;
}

// A gate panel pick: 1 the next racer, 2 race.
export function racePick(pick) {
  if (pick === 1) nextPick();
  else if (pick === 2) startRace();
}

// True when the Race button would start one (a tamed Elder on the lead has to be left first).
// HOT
export function canStart() {
  return C.enabled && shop.course === 1 && race.phase === OFF && !rodeo.leading && !rodeo.riding && canRace(race.pick);
}

// Lines the field up and starts the countdown; the wear counts from here, saved at once, so a
// reload during a race cannot win it back.
function startRace() {
  if (!canStart()) return;
  const slot = race.pick;
  ranch.slotGene[slot] = addWear(ranch.slotGene[slot]);
  ranch.racing = slot;
  ranch.version++;
  ranch.dirty = true;
  const gene = ranch.slotGene[slot];
  let heat = 0;
  for (let i = 0; i < SLOTS; i++) if ((i === slot || canRace(i)) && ranch.slotColor[i] >= 0 && hasTrait(ranch.slotGene[i], HEAT)) heat = 1;
  const rival = C.speed * (1 + (C.heatMult - 1) * C.heatShare * heat);
  const traits = countBits(traitsOf(gene));
  const mid = (N - 1) >> 1;
  for (let i = 0; i < N; i++) {
    const me = i === 0;
    // Grid: the player in the middle, the rivals either side.
    const g = me ? mid : i <= mid ? i - 1 : i;
    GENE[i] = me ? gene : rivalGene(traits);
    COL[i] = me ? ranch.slotColor[slot] : Math.floor(Math.random() * colors.length);
    // Each rival runs a little faster or slower every race.
    TOP[i] = me ? C.speed * (hasTrait(gene, HEAT) ? C.heatMult : 1) : rival * (C.rivalSpeed[i - 1] + (Math.random() * 2 - 1) * C.rivalForm);
    WT[i] = hasTrait(GENE[i], PUFF) ? C.puffWeight : 1;
    LANE[i] = me ? 0 : C.rivalLane[i - 1] + (Math.random() * 2 - 1) * C.laneForm;
    lineUp(i, (g - mid) * C.gridGap);
  }
  race.phase = COUNT;
  race.t = C.count;
  race.clock = race.late = 0;
  race.place = race.lap = 1;
  race.fuel = race.shrap = 0;
  race.done = 0;
  race.races++;
  race.version++;
  markEvent('race');
}

// A rival's gene: n different traits.
function rivalGene(n) {
  let t = 0;
  for (let k = 0; k < 64 && countBits(t) < n; k++) t |= 1 << Math.floor(Math.random() * TRAITS);
  return packGene(t, 0, false);
}

function lineUp(i, off) {
  trackPoint(0, off);
  X[i] = PX[i] = pt.x;
  Z[i] = PZ[i] = pt.z;
  HD[i] = PH[i] = Math.atan2(-pt.dx, -pt.dz);
  V[i] = S[i] = RUNLEN[i] = BUMPT[i] = SX[i] = SZ[i] = 0;
  DONE[i] = 0;
}

// One fixed play step. While a race is on it moves every racer, pins the player to theirs and
// takes every action press; otherwise the presses go on to the game. Returns the presses left.
// HOT
export function stepRace(dt, pl, inp, actions) {
  if (race.phase === OFF) {
    if (ranch.open === RACE && !canRace(race.pick)) nextPick();
    return actions;
  }
  for (let i = 0; i < N; i++) {
    PX[i] = X[i];
    PZ[i] = Z[i];
    PH[i] = HD[i];
  }
  if (race.phase === COUNT) {
    race.t -= dt;
    if (race.t <= 1e-9) race.phase = RUN;
  } else stepField(dt, inp);
  if (race.phase === RUN) {
    race.clock += dt;
    stepPlaces(dt);
  } else if (race.phase === RESULT) {
    race.t -= dt;
    if (race.t <= 1e-9) {
      endRace(pl);
      return 0;
    }
  }
  pin(pl);
  return 0;
}

// HOT
function stepField(dt, inp) {
  for (let i = 0; i < N; i++) {
    BUMPT[i] = Math.max(0, BUMPT[i] - dt);
    if (DONE[i] > 0) drive(i, 0, 0, dt);
    else if (i === 0) drive(0, inp.moveX, inp.moveZ, dt);
    else {
      aimRival(i);
      drive(i, aim.x, aim.z, dt);
    }
  }
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (DONE[i] === 0 && DONE[j] === 0) bump(i, j);
  for (let i = 0; i < N; i++) {
    if (holdInRails(X, Z, i, C.body) && DONE[i] === 0) {
      V[i] -= V[i] * Math.min(1, C.railDrag * dt);
      if (i === 0) race.rails++;
    }
    const s = trackS(X[i], Z[i]);
    let d = s - S[i];
    if (d > LEN / 2) d -= LEN;
    else if (d < -LEN / 2) d += LEN;
    S[i] = s;
    if (DONE[i] > 0) continue;
    RUNLEN[i] += d;
    if (RUNLEN[i] >= C.laps * LEN && race.phase === RUN) DONE[i] = ++race.done;
  }
}

// Where racer i wants to go: ahead along its lane, a lane out when another is close in front.
// HOT
function aimRival(i) {
  let lane = LANE[i];
  for (let j = 0; j < N; j++) {
    if (j === i || DONE[j] > 0) continue;
    let d = S[j] - S[i];
    if (d < -LEN / 2) d += LEN;
    if (d <= 0 || d > C.passAhead) continue;
    if (Math.abs(trackOff(X[j], Z[j]) - trackOff(X[i], Z[i])) < C.body * 2 && V[j] < V[i] + 0.2) lane = Math.min(HALF_WIDTH - C.body, trackOff(X[j], Z[j]) + C.body * 2.4);
  }
  aimAlong(i, lane);
}

// Unit direction from racer i to the point lookAhead metres on in a lane, into aim.
// HOT
function aimAlong(i, lane) {
  trackPoint(S[i] + C.lookAhead, lane);
  const dx = pt.x - X[i];
  const dz = pt.z - Z[i];
  const d = Math.hypot(dx, dz) || 1;
  aim.x = dx / d;
  aim.z = dz / d;
}

// The stick direction that runs the player's racer along a lane, passing as the rivals do (the
// test bot's steering).
// HOT
export function racerAim(lane, out) {
  LANE[0] = lane;
  aimRival(0);
  out.x = aim.x;
  out.z = aim.z;
}

// Turns racer i toward the wanted direction and moves it. Speed follows how far the stick is
// pushed; a hard turn costs speed.
// HOT
function drive(i, wx, wz, dt) {
  const push = Math.min(1, Math.hypot(wx, wz));
  let want = 0;
  if (push > 0.1) {
    let d = Math.atan2(-wx, -wz) - HD[i];
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    HD[i] += Math.max(-C.turn * dt, Math.min(C.turn * dt, d));
    want = TOP[i] * push * (1 - C.turnDrag * Math.min(1, Math.abs(d)));
  }
  const dv = want - V[i];
  V[i] += Math.max(-C.brake * dt, Math.min(C.accel * dt, dv));
  X[i] += (-Math.sin(HD[i]) * V[i] + SX[i]) * dt;
  Z[i] += (-Math.cos(HD[i]) * V[i] + SZ[i]) * dt;
  const fade = Math.max(0, 1 - C.kickFade * dt);
  SX[i] *= fade;
  SZ[i] *= fade;
}

// Two racers touching: pushed apart and knocked aside, the lighter one further; both lose speed,
// the lighter more.
// HOT
function bump(i, j) {
  const dx = X[j] - X[i];
  const dz = Z[j] - Z[i];
  const d = Math.hypot(dx, dz);
  if (d >= C.body * 2) return;
  const share = WT[j] / (WT[i] + WT[j]);
  const nx = d > 1e-6 ? dx / d : 1;
  const nz = d > 1e-6 ? dz / d : 0;
  const push = C.body * 2 - d;
  X[i] -= nx * push * share;
  Z[i] -= nz * push * share;
  X[j] += nx * push * (1 - share);
  Z[j] += nz * push * (1 - share);
  if (BUMPT[i] > 0 || BUMPT[j] > 0) return;
  BUMPT[i] = BUMPT[j] = C.bumpEvery;
  V[i] *= 1 - C.bumpLoss * 2 * share;
  V[j] *= 1 - C.bumpLoss * 2 * (1 - share);
  SX[i] -= nx * C.bumpKick * share;
  SZ[i] -= nz * C.bumpKick * share;
  SX[j] += nx * C.bumpKick * (1 - share);
  SZ[j] += nz * C.bumpKick * (1 - share);
  if (i === 0) race.bumps++;
}

// The player's place and lap; the race ends when the player finishes, or lateLimit seconds after
// the last rival has (placed last).
// HOT
function stepPlaces(dt) {
  let place = 1;
  for (let j = 1; j < N; j++) if (aheadOf(j)) place++;
  const lap = Math.max(1, Math.min(C.laps, Math.floor(RUNLEN[0] / LEN) + 1));
  if (place !== race.place || lap !== race.lap) {
    race.place = place;
    race.lap = lap;
    race.version++;
  }
  if (race.done >= N - 1 && DONE[0] === 0) race.late += dt;
  if (DONE[0] > 0 || race.late >= C.lateLimit) showResult();
}

// HOT
function aheadOf(j) {
  if (DONE[0] > 0) return DONE[j] > 0 && DONE[j] < DONE[0];
  return DONE[j] > 0 || RUNLEN[j] > RUNLEN[0];
}

// The result: the place is fixed and the pay banked.
// HOT
function showResult() {
  const slot = ranch.racing;
  if (race.place === 1) {
    const s = CONFIG.rarity.steps[ranch.slotColor[slot]];
    const m = ranch.slotBig[slot] ? CONFIG.yield.bigMult : 1;
    race.fuel = Math.ceil(yieldOf(FUEL, s, ranch.slotGene[slot], m) * C.winShare);
    race.shrap = Math.ceil(yieldOf(SHRAP, s, ranch.slotGene[slot], m) * C.winShare);
    race.wins++;
  } else race.fuel = C.fee;
  bankResource(FUEL, race.fuel);
  bankResource(SHRAP, race.shrap);
  ranch.dirty = true;
  race.phase = RESULT;
  race.t = C.resultTime;
  race.version++;
  markEvent('race');
}

// Back on foot at the gate.
// HOT
function endRace(pl) {
  race.phase = OFF;
  ranch.racing = -1;
  ranch.version++;
  race.version++;
  pl.x = pl.prevX = C.gateX;
  pl.z = pl.prevZ = C.gateZ;
  pl.vx = pl.vz = 0;
  pl.facing = pl.prevFacing = 0;
}

// The player rides racer 0.
// HOT
function pin(pl) {
  pl.prevX = PX[0];
  pl.prevZ = PZ[0];
  pl.prevFacing = PH[0];
  pl.x = X[0];
  pl.z = Z[0];
  pl.facing = HD[0];
  pl.vx = pl.vz = 0;
  pl.down = 0;
  pl.running = false;
}

// Racers and rival riders while a race is on; the course once it is bought. The player's box is
// lifted onto its racer (called after drawPlayer).
// HOT
export function drawRace(alpha, playerMesh) {
  if (!C.enabled) return;
  if (course.visible !== (shop.course === 1)) course.visible = shop.course === 1;
  const on = race.phase !== OFF;
  if (on !== shownOn) {
    shownOn = on;
    bodies.visible = riders.visible = on;
    if (on) paintField();
  }
  if (!on) return;
  for (let i = 0; i < N; i++) {
    let d = HD[i] - PH[i];
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    tmpQ.setFromAxisAngle(UP, PH[i] + d * alpha);
    const hop = BUMPT[i] > 0 ? Math.sin((BUMPT[i] / C.bumpEvery) * Math.PI) * C.bumpHop : 0;
    tmpP.set(PX[i] + (X[i] - PX[i]) * alpha, hop, PZ[i] + (Z[i] - PZ[i]) * alpha);
    const s = i === 0 && ranch.slotBig[ranch.racing] ? CONFIG.unicorn.bigScale : 1;
    bodies.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS.set(s, s, s)));
    tmpP.y = hop + C.seat * s;
    if (i > 0) riders.setMatrixAt(i - 1, tmpM.compose(tmpP, tmpQ, tmpS.set(C.riderScale, C.riderScale, C.riderScale)));
    else {
      playerMesh.position.y = tmpP.y;
      playerMesh.updateMatrixWorld();
    }
  }
  bodies.instanceMatrix.needsUpdate = true;
  riders.instanceMatrix.needsUpdate = true;
}

// HOT
function paintField() {
  for (let i = 0; i < N; i++) bodies.setColorAt(i, colors[COL[i]]);
  bodies.instanceColor.needsUpdate = true;
}

// Lamps lit on the starting board, 0 to 3 (the race starts after the last).
// HOT
export function lamps() {
  return race.phase !== COUNT ? 0 : Math.min(3, Math.floor(((C.count - race.t) / C.count) * 3) + 1);
}

// Invariants, every tick in bot runs.
export function checkRace(violations, pl) {
  if (!C.enabled) return;
  const on = race.phase !== OFF;
  if (on !== ranch.racing >= 0) violations.push('racing slot ' + ranch.racing + ' in race phase ' + race.phase);
  if (!on) return;
  if (shop.course !== 1) violations.push('race without the course');
  if (ranch.racing >= 0 && ranch.slotColor[ranch.racing] < 0) violations.push('the racer left its pen slot during the race');
  if (pl.x !== X[0] || pl.z !== Z[0]) violations.push('player off the racer at ' + pl.x.toFixed(1) + ',' + pl.z.toFixed(1));
  for (let i = 0; i < N; i++) {
    const o = Math.abs(trackOff(X[i], Z[i]));
    if (!(o <= HALF_WIDTH - C.body + 1e-6)) violations.push('racer ' + i + ' outside the rails ' + o.toFixed(2));
    if (!(V[i] >= 0 && V[i] <= C.speed * 1.4 + 1e-6)) violations.push('racer ' + i + ' speed ' + V[i]);
  }
  if (race.place < 1 || race.place > N) violations.push('place ' + race.place);
}

// Planted fault: an impossible speed (the monitor must fire).
export function breakRaceForTest() {
  V[0] = 99;
}

// Test hook only: puts racer i at distance run (metres since the start) in a lane, at full speed.
export function placeRacerForTest(i, run, off) {
  trackPoint(run, off);
  X[i] = PX[i] = pt.x;
  Z[i] = PZ[i] = pt.z;
  HD[i] = PH[i] = Math.atan2(-pt.dx, -pt.dz);
  S[i] = trackS(X[i], Z[i]);
  RUNLEN[i] = run;
  V[i] = TOP[i];
}

export function raceInfo() {
  const racers = [];
  for (let i = 0; i < N; i++) racers.push({ x: X[i], z: Z[i], v: V[i], run: RUNLEN[i], off: trackOff(X[i], Z[i]), done: DONE[i], top: TOP[i], weight: WT[i], gene: GENE[i], color: COL[i], bumpT: BUMPT[i] });
  return { ...race, lamps: lamps(), slot: ranch.racing, len: LEN, racers, courseShown: !!course && course.visible, fieldShown: !!bodies && bodies.visible };
}
