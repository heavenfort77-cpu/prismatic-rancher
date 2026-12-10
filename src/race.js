// ===== RACE =====
// The racecourse (batch 6a.1, GDD 13 Racecourse; GDD 14 items 301 on): bought at the counter after
// the bog opens. At the start gate the panel picks a kept unicorn (pens only, not worn out) and
// starts a ride race: the player rides it against faceless rival ranchers for two laps of free
// steering between the rails. Heat is top speed, Puff the weight in a bump. First place pays about
// a third of the Rainbow Fuel and Horn-Shrapnel a harvest of the same unicorn would, every other
// place a small fee; never Sparkle-Steaks (ADR 0004). Each race adds one wear, carried in the gene
// number (genes.js), so it goes wherever the unicorn goes. The racer stays in its pen slot as
// data (ranch.racing = the slot): its box is hidden and it cannot escape until the race ends.
// 6a.2: every racer bucks now and then (buck.js): a tell (it leans, an orange ring shows the side),
// then a sideways shove the rider counters by steering against it; a missed one costs speed and
// a slide. Hush bucks less often. The action press fires the fart boost once it is charged: faster
// for a moment (Fizz faster still), and a rival close behind the player is gassed and slowed.
// Fixed pools: typed arrays, one static course mesh, one instanced mesh of racers and one of
// rival riders, both hidden between races. Play time only; a race is not saved.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';
import { ranch, bankResource, FUEL, SHRAP, RACE } from './ranch.js';
import { shop } from './shop.js';
import { rodeo } from './rodeo.js';
import { yieldOf } from './harvester.js';
import { hasTrait, traitsOf, countBits, packGene, wearOf, addWear, HEAT, PUFF, HUSH, FIZZ, TRAITS } from './genes.js';
import { LEN, HALF_WIDTH, pt, trackS, trackOff, trackPoint, holdInRails } from './track.js';
import { makeBuck, resetBuck, stepBuck, B_WAIT, B_TELL, B_SHOVE, COUNTERED, MISSED } from './buck.js';
import { paint } from './materials.js';
import { markEvent } from './perf.js';

const C = CONFIG.race;
const M = CONFIG.meet;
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
  version: 0, races: 0, wins: 0, bumps: 0, rails: 0,
  // 6a.2: the player's bucks countered and missed, boosts fired, rivals gassed, boost charge 0 to 1.
  countered: 0, missed: 0, boosts: 0, gassed: 0, charge: 0,
  // 6b (meet.js): mine: the player rides racer 0 (false: a bet race, all rivals); laps of this race;
  // open: the ride race may start now; winner: the bet race's first home (-1 none yet).
  mine: false, laps: C.laps, open: true, winner: -1,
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
// 6a.2: buck clocks; boost charge (0 to 1), seconds of boost left, a rival's wait before it boosts,
// whether a rival will counter its next buck.
const BUCK = [];
for (let i = 0; i < N; i++) BUCK.push(makeBuck());
const CHARGE = new Float64Array(N);
const BOOST = new Float64Array(N);
const WAIT = new Float64Array(N);
const CALM = new Uint8Array(N);
const HUSH_BUCK = Object.freeze({ ...C.buck, gapMin: C.buck.gapMin * C.hushGap, gapMax: C.buck.gapMax * C.hushGap });
const CAP = C.speed * C.capMult;
const aim = { x: 0, z: 0 };
let course = null;
let bodies = null;
let riders = null;
// Ring 0 the player's buck mark, rings 1 to N the boost puffs.
let rings = null;
let shownOn = false;
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpR = new THREE.Quaternion();
const tmpC = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
const FWD = new THREE.Vector3(0, 0, 1);
const colors = [];

export function makeRace(scene, mats, geos) {
  if (!C.enabled) return;
  for (const c of CONFIG.rarity.colors) colors.push(new THREE.Color(c));
  course = new THREE.Mesh(courseGeometry(), mats.solid);
  course.matrixAutoUpdate = false;
  course.visible = false;
  scene.add(course);
  bodies = pooled(scene, geos.unicorn, mats.sprite, N, colors[0]);
  riders = pooled(scene, geos.rider, mats.sprite, N, colors[0]);
  rings = pooled(scene, geos.netRing, mats.prop, N + 1, new THREE.Color(CONFIG.colors.racePuff));
  rings.setColorAt(0, new THREE.Color(CONFIG.colors.raceBuck));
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
  if (M.enabled) parts.push(flat(new THREE.BoxGeometry(2, 1.6, 0.4).translate(M.toteX, 0.8, M.toteZ - 1.2), CONFIG.colors.raceLine));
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
  race.mine = false;
  race.winner = -1;
  race.pick = -1;
  race.fuel = race.shrap = 0;
  race.races = race.wins = race.bumps = race.rails = 0;
  race.countered = race.missed = race.boosts = race.gassed = race.charge = 0;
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
  return C.enabled && shop.course === 1 && race.phase === OFF && race.open && !rodeo.leading && !rodeo.riding && canRace(race.pick);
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
    readyUp(i);
  }
  race.mine = true;
  race.laps = C.laps;
  begin();
  race.fuel = race.shrap = 0;
  race.charge = 0;
  race.races++;
}

// A bet race (6b, meet.js): five rivals, each runner's colour and form; random lanes and places on
// the grid, no traits, so its form alone sets a runner's chance.
// HOT
export function startBetRace(cols, grades) {
  const mid = (N - 1) >> 1;
  const shift = Math.floor(Math.random() * N);
  for (let i = 0; i < N; i++) {
    GENE[i] = 0;
    COL[i] = cols[i];
    TOP[i] = C.speed * (M.speeds[grades[i]] + (Math.random() * 2 - 1) * M.form);
    WT[i] = 1;
    LANE[i] = -Math.random() * 3;
    lineUp(i, (((i + shift) % N) - mid) * C.gridGap);
    readyUp(i);
  }
  race.mine = false;
  race.laps = M.laps;
  race.winner = -1;
  begin();
}

// The countdown of either race.
// HOT
function begin() {
  race.phase = COUNT;
  race.t = C.count;
  race.clock = race.late = 0;
  race.place = race.lap = 1;
  race.done = 0;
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

// Buck clock and boost of racer i, fresh for a race.
function readyUp(i) {
  const b = BUCK[i];
  b.countered = b.missed = b.bad = 0;
  const cfg = buckCfg(i);
  resetBuck(b, cfg.gapMin + Math.random() * (cfg.gapMax - cfg.gapMin));
  CHARGE[i] = BOOST[i] = 0;
  WAIT[i] = Math.random() * C.rivalWait;
  CALM[i] = 0;
}

// HOT
function buckCfg(i) {
  return hasTrait(GENE[i], HUSH) ? HUSH_BUCK : C.buck;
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
  } else {
    if (C.boost && race.phase === RUN) stepBoosts(dt, actions);
    stepField(dt, inp);
  }
  if (race.phase === RUN) {
    race.clock += dt;
    if (race.mine) stepPlaces(dt);
    else stepBet();
  } else if (race.phase === RESULT) {
    race.t -= dt;
    if (race.t <= 1e-9) {
      endRace(pl);
      return race.mine ? 0 : actions;
    }
  }
  // A bet race leaves the player to the rest of the game.
  if (!race.mine) return actions;
  pin(pl);
  return 0;
}

// A bet race is decided by the first runner home.
// HOT
function stepBet() {
  for (let i = 0; i < N; i++) {
    if (DONE[i] !== 1) continue;
    race.winner = i;
    race.phase = RESULT;
    race.t = M.result;
    race.version++;
  }
}

// Boost charges and firing: the player on an action press, a rival a while after it is charged.
// HOT
function stepBoosts(dt, actions) {
  for (let i = 0; i < N; i++) {
    const me = i === 0 && race.mine;
    BOOST[i] = Math.max(0, BOOST[i] - dt);
    if (DONE[i] > 0) continue;
    if (BOOST[i] === 0) CHARGE[i] = Math.min(1, CHARGE[i] + dt / C.boostCharge);
    if (CHARGE[i] < 1) continue;
    if (!me) WAIT[i] -= dt;
    if (me ? actions <= 0 : WAIT[i] > 0) continue;
    CHARGE[i] = 0;
    BOOST[i] = C.boostTime;
    WAIT[i] = Math.random() * C.rivalWait;
    if (me) gasBehind();
  }
  race.charge = race.mine ? CHARGE[0] : 0;
}

// The player's boost gasses every rival close behind.
// HOT
function gasBehind() {
  race.boosts++;
  markEvent('jet');
  const fx = -Math.sin(HD[0]);
  const fz = -Math.cos(HD[0]);
  for (let j = 1; j < N; j++) {
    if (DONE[j] > 0) continue;
    const dx = X[j] - X[0];
    const dz = Z[j] - Z[0];
    const d = Math.hypot(dx, dz);
    if (d > C.gasReach || dx * fx + dz * fz > -0.5 * d) continue;
    V[j] *= 1 - C.gasLoss;
    BUMPT[j] = C.bumpEvery;
    race.gassed++;
  }
}

// One step of racer i's bucking: mx, mz is the stick (a rival steers against one it will counter).
// HOT
function stepBucking(i, mx, mz, dt) {
  const b = BUCK[i];
  const me = i === 0 && race.mine;
  // Sideways is across the way the racer faces.
  b.ax = Math.cos(HD[i]);
  b.az = -Math.sin(HD[i]);
  const was = b.phase;
  const calm = !me && CALM[i] === 1 ? -b.side : 0;
  const r = stepBuck(b, dt, me ? mx : b.ax * calm, me ? mz : b.az * calm, buckCfg(i));
  if (was === B_WAIT && b.phase === B_TELL) CALM[i] = Math.random() < C.rivalCounter ? 1 : 0;
  if (r === COUNTERED) {
    // A countered buck pays in boost.
    CHARGE[i] = Math.min(1, CHARGE[i] + C.counterCharge);
    if (me) race.countered++;
  }
  if (r !== MISSED) return;
  if (me) race.missed++;
  V[i] *= 1 - C.buckLoss;
  SX[i] += b.ax * b.side * C.buckKick;
  SZ[i] += b.az * b.side * C.buckKick;
}

// HOT
function stepField(dt, inp) {
  for (let i = 0; i < N; i++) {
    BUMPT[i] = Math.max(0, BUMPT[i] - dt);
    if (C.buck.enabled && DONE[i] === 0 && race.phase === RUN) stepBucking(i, inp.moveX, inp.moveZ, dt);
    if (DONE[i] > 0) drive(i, 0, 0, dt);
    else if (i === 0 && race.mine) drive(0, inp.moveX, inp.moveZ, dt);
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
    if (RUNLEN[i] >= race.laps * LEN && race.phase === RUN) DONE[i] = ++race.done;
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

// Racer i's top speed now.
// HOT
function topOf(i) {
  return TOP[i] * (BOOST[i] <= 0 ? 1 : hasTrait(GENE[i], FIZZ) ? C.boostFizz : C.boostMult);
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
    // Steering against a shove braces (6a.2): it barely turns the racer and costs no speed, or
    // countering a buck would cost more than missing it.
    const brace = BUCK[i].phase === B_SHOVE && -(wx * BUCK[i].ax + wz * BUCK[i].az) * BUCK[i].side >= C.buck.counterPush;
    const drag = brace ? 0 : C.turnDrag;
    const turn = C.turn * (brace ? C.braceTurn : 1);
    HD[i] += Math.max(-turn * dt, Math.min(turn * dt, d));
    want = Math.min(CAP, topOf(i)) * push * (1 - drag * Math.min(1, Math.abs(d)));
  }
  const dv = want - V[i];
  V[i] += Math.max(-C.brake * dt, Math.min(C.accel * (BOOST[i] > 0 ? C.boostAccel : 1) * dt, dv));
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

// The race is over; a rider is back on foot at the gate.
// HOT
function endRace(pl) {
  race.phase = OFF;
  if (!race.mine) {
    race.version++;
    return;
  }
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

// Racers and rival riders while a race is on; the course once it is bought. The player's
// own racer carries the rancher in the saddle (called after drawPlayer).
// HOT
export function drawRace(alpha, playerMesh) {
  if (!C.enabled) return;
  if (course.visible !== (shop.course === 1)) course.visible = shop.course === 1;
  const on = race.phase !== OFF;
  // The player rides as racer 0's rider; the one on foot is hidden meanwhile.
  playerMesh.visible = !(on && race.mine);
  if (on !== shownOn) {
    shownOn = on;
    bodies.visible = riders.visible = rings.visible = on;
    if (on) paintField();
  }
  if (!on) return;
  for (let i = 0; i < N; i++) {
    let d = HD[i] - PH[i];
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    tmpQ.setFromAxisAngle(UP, PH[i] + d * alpha);
    const b = BUCK[i];
    const telling = race.phase === RUN && b.phase !== B_WAIT && DONE[i] === 0;
    if (telling) tmpQ.multiply(tmpR.setFromAxisAngle(FWD, -b.side * C.lean));
    const hop = BUMPT[i] > 0 ? Math.sin((BUMPT[i] / C.bumpEvery) * Math.PI) * C.bumpHop : 0;
    tmpP.set(PX[i] + (X[i] - PX[i]) * alpha, hop, PZ[i] + (Z[i] - PZ[i]) * alpha);
    const me = i === 0 && race.mine;
    const s = me && ranch.slotBig[ranch.racing] ? CONFIG.unicorn.bigScale : 1;
    bodies.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS.set(s, s, s)));
    riders.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS.set(s, s, s)));
    if (i === 0) drawRing(0, me && telling ? C.markRadius : 0, b.ax * b.side * C.markOff, b.az * b.side * C.markOff);
    // The boost puff: a ring left behind the tail, growing.
    const gone = BOOST[i] > 0 ? 1 - BOOST[i] / C.boostTime : 0;
    drawRing(i + 1, BOOST[i] > 0 ? 0.4 + gone * 0.8 : 0, Math.sin(HD[i]) * (1.2 + gone), Math.cos(HD[i]) * (1.2 + gone));
  }
  rings.instanceMatrix.needsUpdate = true;
  bodies.instanceMatrix.needsUpdate = true;
  riders.instanceMatrix.needsUpdate = true;
}

// Ring k at radius r, offset from the racer drawn last (tmpP).
// HOT
function drawRing(k, r, dx, dz) {
  tmpM.makeScale(r, r, r);
  rings.setMatrixAt(k, tmpM.setPosition(tmpP.x + dx, 0.15, tmpP.z + dz));
}

// HOT
function paintField() {
  for (let i = 0; i < N; i++) bodies.setColorAt(i, colors[COL[i]]);
  bodies.instanceColor.needsUpdate = true;
  // A rider's red is its row on the sheet: 0 the rancher, 1 to 5 the horsemen.
  for (let i = 0; i < N; i++) riders.setColorAt(i, tmpC.setRGB(i === 0 && race.mine ? 0 : race.mine ? i : i + 1, 0, 0));
  riders.instanceColor.needsUpdate = true;
}

// Lamps lit on the starting board, 0 to 3 (the race starts after the last).
// HOT
export function lamps() {
  return race.phase !== COUNT || !race.mine ? 0 : Math.min(3, Math.floor(((C.count - race.t) / C.count) * 3) + 1);
}

// Invariants, every tick in bot runs.
export function checkRace(violations, pl) {
  if (!C.enabled) return;
  const on = race.phase !== OFF;
  if ((on && race.mine) !== ranch.racing >= 0) violations.push('racing slot ' + ranch.racing + ' in race phase ' + race.phase);
  if (!on) return;
  if (shop.course !== 1) violations.push('race without the course');
  if (ranch.racing >= 0 && ranch.slotColor[ranch.racing] < 0) violations.push('the racer left its pen slot during the race');
  if (race.mine && (pl.x !== X[0] || pl.z !== Z[0])) violations.push('player off the racer at ' + pl.x.toFixed(1) + ',' + pl.z.toFixed(1));
  for (let i = 0; i < N; i++) {
    const o = Math.abs(trackOff(X[i], Z[i]));
    if (!(o <= HALF_WIDTH - C.body + 1e-6)) violations.push('racer ' + i + ' outside the rails ' + o.toFixed(2));
    if (!(V[i] >= 0 && V[i] <= CAP + 1e-6)) violations.push('racer ' + i + ' speed ' + V[i]);
  }
  for (let i = 0; i < N; i++) if (BUCK[i].bad > 0) violations.push('a buck without its full tell, racer ' + i);
  if (race.place < 1 || race.place > N) violations.push('place ' + race.place);
}

// The player's buck, for the test bot's steering: the stick push that counters it (0, 0 outside a
// tell or shove).
// HOT
export function buckAim(out) {
  const b = BUCK[0];
  const on = race.mine && race.phase === RUN && b.phase !== B_WAIT;
  out.x = on ? -b.ax * b.side : 0;
  out.z = on ? -b.az * b.side : 0;
  return on ? (b.phase === B_SHOVE ? 2 : 1) : 0;
}

// Test hook: racer i's buck clock, seconds to its next tell, and its boost charge.
export function setRacerForTest(i, buckWait, charge) {
  if (buckWait !== undefined && buckWait !== null) resetBuck(BUCK[i], buckWait);
  if (charge !== undefined && charge !== null) CHARGE[i] = charge;
}

// Planted faults (the monitor must fire): an impossible speed, or a buck without its full tell.
export function breakRaceForTest(kind) {
  if (kind === 'buck') {
    BUCK[0].phase = B_SHOVE;
    BUCK[0].t = 0.05;
    BUCK[0].told = 0.1;
    BUCK[0].held = 0;
    return;
  }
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

// Test hook: n bet races run at once without drawing; wins per form.
export function simBetsForTest(n) {
  const cols = new Int8Array(N);
  const grades = new Uint8Array(N);
  const wins = new Array(N).fill(0);
  const still = { moveX: 0, moveZ: 0 };
  let secs = 0;
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < N; i++) grades[i] = i;
    startBetRace(cols, grades);
    while (race.phase !== RESULT) stepRace(1 / 60, null, still, 0);
    wins[race.winner]++;
    secs += race.clock;
  }
  race.phase = OFF;
  return { wins, secs: secs / n };
}

export function raceInfo() {
  // The buck mark's ring: radius and place.
  if (rings) rings.getMatrixAt(0, tmpM);
  const e = tmpM.elements;
  const mark = { r: rings ? e[0] : 0, x: e[12], z: e[14] };
  const racers = [];
  for (let i = 0; i < N; i++) racers.push({ x: X[i], z: Z[i], v: V[i], run: RUNLEN[i], off: trackOff(X[i], Z[i]), done: DONE[i], top: TOP[i], weight: WT[i], gene: GENE[i], color: COL[i], bumpT: BUMPT[i], charge: CHARGE[i], boost: BOOST[i], slide: Math.hypot(SX[i], SZ[i]), buck: { phase: BUCK[i].phase, t: BUCK[i].t, side: BUCK[i].side, told: BUCK[i].told, ax: BUCK[i].ax, az: BUCK[i].az, countered: BUCK[i].countered, missed: BUCK[i].missed } });
  return { ...race, mark, lamps: lamps(), slot: ranch.racing, len: LEN, racers, courseShown: !!course && course.visible, fieldShown: !!bodies && bodies.visible };
}
