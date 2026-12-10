// ===== WORKER =====
// Batch 4e (GDD 7 workers; owner 2026-12-09 "update and go"; stated assumptions GDD 14 items
// 100 to 111): the goblin janitor. Hired once at its shed east of the kettle (Sparkle-Steaks),
// then raised through tiers T1 to T4 (faster walk and work). In play time only it picks one
// chore at a time: feed a rattling or hungry pen, a Nougat Pumpkin to a rattling pen when the bin
// is empty, trim a horn grown at least trimWait seconds (plain pay), top up a pen at half food,
// give a fed pen its mode treat at 0 charges. Never posts, the intake, plots or the harvester.
// It walks straight lines, by a lane at laneZ between far spots. A Gobstopper Gourd snack makes
// it faster for a while. The goblin and the shed are two boxes (two draw calls); the goblin is
// in the scene only once hired.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { faceWay } from './sprites.js';
import { ranch, spendResource } from './ranch.js';
import { feed, feedUnit, wantsFeed, treatFor, canGive, giveTreat, FED, RATTLE, HUNGRY } from './feed.js';
import { crops } from './crops.js';
import { sustain, workerTrim, TRIM, TAP } from './sustain.js';
import { treats } from './treats.js';
import { penX, gateZ } from './yard.js';
import { markEvent } from './perf.js';

const W = CONFIG.worker;
const P = CONFIG.pens;
const F = CONFIG.feed;
const TR = CONFIG.treats;
const GRASS = CONFIG.crops.grass;
const GOURD = TR.gourd;
const PS = P.max * P.slots;
export const TIERS = W.prices.length;
// Chores (worker.job).
export const NONE = 0;
export const FEED = 1;
export const PUMPKIN = 2;
export const TRIMJOB = 3;
export const TREAT = 4;
export const HOME = 5;
// States (worker.state).
const IDLE = 0;
const WALK = 1;
const WORK = 2;
// Seconds between chore searches while idle (the search loops over every pen).
const PICK_GAP = 0.25;
export const worker = {
  tier: 0, snack: 0, version: 0, dirty: false, notice: -1, noticeT: 0,
  x: W.homeX, z: W.homeZ, px: W.homeX, pz: W.homeZ,
  state: IDLE, job: NONE, pen: -1, slot: -1, atBin: false, workT: 0, pickT: 0,
  // Chores done, by kind, and snacks eaten (test hook and econ lines).
  chores: 0, feeds: 0, trims: 0, pumpkins: 0, treats: 0, snacks: 0, walks: 0,
  // Seconds each pen slot has held its grown horn (trims wait trimWait).
  hornAge: new Float32Array(PS),
};
// Waypoints of the current walk (at most 3: up to the lane, along it, down to the spot). Float64:
// a Float32 home spot (7.4 became 7.400000095) never equalled CONFIG's, so an idle goblin
// started a walk home every chore search (found in 4g.1).
const wpX = new Float64Array(3);
const wpZ = new Float64Array(3);
let wpN = 0;
let wpI = 0;
let mesh = null;
let sceneRef = null;
// The four tiers' sprite cards.
let cards = null;
let shownTier = -1;
let drawnX = NaN;
let drawnZ = NaN;
const colA = new THREE.Color();

export function makeWorker(scene, mats, geos) {
  if (!W.enabled) return;
  if (W.speed.length !== TIERS || W.work.length !== TIERS || W.height.length !== TIERS || W.colors.length !== TIERS) throw new Error('worker tiers need one value each');
  sceneRef = scene;
  const [w, h, d] = W.size;
  const shed = new THREE.BoxGeometry(w, h, d).translate(W.x, h / 2, W.z);
  paint(shed, CONFIG.colors.shed);
  const s = new THREE.Mesh(shed, mats.solid);
  s.matrixAutoUpdate = false;
  s.updateMatrix();
  scene.add(s);
  cards = geos.goblin;
  mesh = new THREE.Mesh(cards[0], mats.sprite);
  mesh.matrixAutoUpdate = false;
}

function paint(g, hex) {
  colA.set(hex);
  const n = g.attributes.position.count;
  let a = g.attributes.color ? g.attributes.color.array : null;
  if (!a) {
    a = new Float32Array(n * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  }
  for (let i = 0; i < n; i++) {
    a[i * 3] = colA.r;
    a[i * 3 + 1] = colA.g;
    a[i * 3 + 2] = colA.b;
  }
  g.attributes.color.needsUpdate = true;
}

// Fresh worker state (no goblin), or the saved one: tier and snack time; the goblin starts at
// its shed (position and chore are not saved). Bad values are clamped.
export function resetWorker(save) {
  const s = save && typeof save === 'object' ? save : {};
  worker.tier = Number.isInteger(s.tier) ? Math.max(0, Math.min(TIERS, s.tier)) : 0;
  const sn = Number(s.snack);
  worker.snack = worker.tier > 0 && Number.isFinite(sn) ? Math.max(0, Math.min(W.snackTime, sn)) : 0;
  worker.x = worker.px = W.homeX;
  worker.z = worker.pz = W.homeZ;
  worker.state = IDLE;
  worker.job = NONE;
  worker.pen = worker.slot = -1;
  worker.atBin = false;
  worker.workT = worker.pickT = 0;
  worker.notice = -1;
  worker.noticeT = 0;
  worker.chores = worker.feeds = worker.trims = worker.pumpkins = worker.treats = worker.snacks = worker.walks = 0;
  worker.hornAge.fill(0);
  worker.dirty = false;
  worker.version++;
  wpN = wpI = 0;
  drawnX = drawnZ = NaN;
  showGoblin();
}

export function workerSave() {
  return { tier: worker.tier, snack: Math.round(worker.snack * 10) / 10 };
}

// The goblin box is in the scene only once hired (an unhired one leaves the scene graph).
function showGoblin() {
  if (!mesh) return;
  const on = worker.tier > 0;
  if (on && !mesh.parent) sceneRef.add(mesh);
  if (!on && mesh.parent) sceneRef.remove(mesh);
  if (on && shownTier !== worker.tier) {
    shownTier = worker.tier;
    mesh.geometry = cards[worker.tier - 1];
    drawnX = NaN;
  }
}

// True when x,z is at the shed (its panel opens).
// HOT
export function atShed(x, z) {
  return W.enabled && (x - W.x) * (x - W.x) + (z - W.z) * (z - W.z) <= W.radius * W.radius;
}

// Price of the next hire or tier-up (-1 at the top tier).
// HOT
export function nextPrice() {
  return worker.tier < TIERS ? W.prices[worker.tier] : -1;
}

// True when the snack can be given now: hired, none working, a gourd held.
// HOT
export function canSnack() {
  return worker.tier > 0 && worker.snack <= 0 && crops.store[GOURD] > 0;
}

// A shed panel pick: 1 hire or tier up, 2 snack. True when anything changed.
export function workerPick(pick) {
  if (!W.enabled) return false;
  if (pick === 1) return hire();
  if (pick === 2) return snack();
  return false;
}

function hire() {
  const cost = nextPrice();
  if (cost < 0 || ranch.res[W.priceKind] < cost) return false;
  spendResource(W.priceKind, cost);
  worker.notice = worker.tier === 0 ? 0 : 1;
  worker.noticeT = W.noticeTime;
  if (worker.tier === 0) {
    worker.x = worker.px = W.homeX;
    worker.z = worker.pz = W.homeZ;
  }
  worker.tier++;
  showGoblin();
  worker.dirty = true;
  worker.version++;
  markEvent('hire');
  return true;
}

function snack() {
  if (!canSnack()) return false;
  crops.store[GOURD]--;
  crops.version++;
  crops.dirty = true;
  worker.snack = W.snackTime;
  worker.snacks++;
  worker.dirty = true;
  worker.version++;
  return true;
}

// Play time only (the loop does not step while paused or closed).
// HOT
export function stepWorker(dt) {
  if (!W.enabled) return;
  if (worker.noticeT > 0) {
    worker.noticeT -= dt;
    if (worker.noticeT <= 0) {
      worker.noticeT = 0;
      worker.notice = -1;
      worker.version++;
    }
  }
  if (worker.tier === 0) return;
  for (let i = 0; i < PS; i++) worker.hornAge[i] = sustain.horn[i] ? worker.hornAge[i] + dt : 0;
  if (worker.snack > 0) {
    worker.snack = Math.max(0, worker.snack - dt);
    if (worker.snack === 0) worker.version++;
  }
  const mult = worker.snack > 0 ? W.snackMult : 1;
  worker.px = worker.x;
  worker.pz = worker.z;
  if (worker.state === WALK) walk(dt * W.speed[worker.tier - 1] * mult);
  else if (worker.state === WORK) {
    worker.workT -= dt * mult;
    if (worker.workT <= 0) finish();
  } else {
    worker.pickT -= dt;
    if (worker.pickT <= 0) {
      worker.pickT = PICK_GAP;
      pick();
    }
  }
}

// Moves up to step metres along the waypoints; arriving at the last one ends the walk.
// HOT
function walk(step) {
  while (step > 0 && wpI < wpN) {
    const dx = wpX[wpI] - worker.x;
    const dz = wpZ[wpI] - worker.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d <= step || d <= W.reach) {
      worker.x = wpX[wpI];
      worker.z = wpZ[wpI];
      step -= d;
      wpI++;
      continue;
    }
    worker.x += (dx / d) * step;
    worker.z += (dz / d) * step;
    step = 0;
  }
  if (wpI >= wpN) arrive();
}

// Plans a walk to tx,tz: straight when near in x, else up to the lane, along it and down.
// HOT
function goTo(tx, tz) {
  wpN = wpI = 0;
  if (Math.abs(tx - worker.x) > W.laneFar) {
    wpX[wpN] = worker.x;
    wpZ[wpN++] = W.laneZ;
    wpX[wpN] = tx;
    wpZ[wpN++] = W.laneZ;
  }
  wpX[wpN] = tx;
  wpZ[wpN++] = tz;
  worker.state = WALK;
  worker.walks++;
}

// Reached the end of a walk: the bin leg of a feed goes on to the pen; home ends the chore;
// any other spot starts the work time.
// HOT
function arrive() {
  if (worker.job === HOME) {
    worker.job = NONE;
    worker.state = IDLE;
    return;
  }
  if (worker.job === FEED && worker.atBin) {
    worker.atBin = false;
    goTo(penX(worker.pen), gateZ());
    return;
  }
  worker.state = WORK;
  worker.workT = W.work[worker.tier - 1];
}

// The work time is over: the chore is done if it still makes sense (the player may have done
// it first); then the next chore is searched.
// HOT
function finish() {
  const p = worker.pen;
  let done = false;
  if (worker.job === FEED) {
    if (wantsFeed(p) && crops.store[GRASS] > 0) {
      crops.store[GRASS]--;
      crops.version++;
      crops.dirty = true;
      feedUnit(p);
      worker.feeds++;
      done = true;
    }
  } else if (worker.job === TRIMJOB) {
    done = workerTrim(worker.slot);
    if (done) worker.trims++;
  } else if (worker.job === PUMPKIN || worker.job === TREAT) {
    done = treatFor(p) === wantTreat(p) && canGive(p) && giveTreat(p);
    if (done && worker.job === PUMPKIN) worker.pumpkins++;
    else if (done) worker.treats++;
  }
  if (done) {
    worker.chores++;
    worker.dirty = true;
    markEvent('chore');
  }
  worker.job = NONE;
  worker.pen = worker.slot = -1;
  worker.state = IDLE;
  worker.pickT = 0;
}

// The treat the goblin gives pen p: a pumpkin while it is not fed, else its mode's treat.
// HOT
function wantTreat(p) {
  if (F.enabled && feed.phase[p] !== FED) return TR.pumpkin;
  const m = ranch.mode[p];
  return m === TAP ? TR.soda : m === TRIM ? TR.carrot : TR.melon;
}

// HOT
function holds(p) {
  return ranch.slotColor[p * P.slots] >= 0 || ranch.slotColor[p * P.slots + 1] >= 0;
}

// The next chore, by priority (GDD 14 item 104); none: back to the shed.
// HOT
function pick() {
  const grass = crops.store[GRASS] > 0;
  if (grass && (findFeed(RATTLE) || findFeed(HUNGRY))) return;
  if (W.treats && TR.enabled && !grass && findPumpkin()) return;
  if (findTrim()) return;
  if (grass && findFeed(FED)) return;
  if (W.treats && TR.enabled && findTreat()) return;
  if (worker.x !== W.homeX || worker.z !== W.homeZ) {
    worker.job = HOME;
    goTo(W.homeX, W.homeZ);
  }
}

// A pen in hunger phase ph that wants a portion: walk to the bin first.
// HOT
function findFeed(ph) {
  if (!F.enabled) return false;
  for (let p = 0; p < ranch.pens; p++) {
    if (feed.phase[p] !== ph || !wantsFeed(p)) continue;
    worker.job = FEED;
    worker.pen = p;
    worker.atBin = true;
    goTo(F.binX, F.binZ + W.binOut);
    return true;
  }
  return false;
}

// HOT
function findPumpkin() {
  if (!F.enabled || crops.store[TR.pumpkin] <= 0) return false;
  for (let p = 0; p < ranch.pens; p++) {
    if (feed.phase[p] !== RATTLE || !holds(p) || !canGive(p)) continue;
    return startAt(PUMPKIN, p);
  }
  return false;
}

// A trim pen slot whose horn has waited trimWait.
// HOT
function findTrim() {
  for (let p = 0; p < ranch.pens; p++) {
    if (ranch.mode[p] !== TRIM) continue;
    for (let k = 0; k < P.slots; k++) {
      const i = p * P.slots + k;
      if (!sustain.horn[i] || worker.hornAge[i] < W.trimWait) continue;
      worker.slot = i;
      return startAt(TRIMJOB, p);
    }
  }
  return false;
}

// A fed pen holding a unicorn, its mode's treat at 0 charges and one held.
// HOT
function findTreat() {
  for (let p = 0; p < ranch.pens; p++) {
    if ((F.enabled && feed.phase[p] !== FED) || !holds(p)) continue;
    const m = ranch.mode[p];
    const left = m === TAP ? treats.soda[p] : m === TRIM ? treats.carrot[p] : treats.melon[p];
    if (left > 0 || !canGive(p)) continue;
    return startAt(TREAT, p);
  }
  return false;
}

// HOT
function startAt(job, p) {
  worker.job = job;
  worker.pen = p;
  goTo(penX(p), gateZ());
  return true;
}

// HOT
export function drawWorker(alpha) {
  if (!mesh || worker.tier === 0) return;
  const x = worker.px + (worker.x - worker.px) * alpha;
  const z = worker.pz + (worker.z - worker.pz) * alpha;
  if (x === drawnX && z === drawnZ) return;
  faceWay(mesh, x - drawnX, z - drawnZ);
  drawnX = x;
  drawnZ = z;
  mesh.position.set(x, 0, z);
  mesh.updateMatrix();
  mesh.updateMatrixWorld();
}

// True once when a hire, a snack or a chore wants a save; clears the flag.
export function takeWorkerDirty() {
  const d = worker.dirty;
  worker.dirty = false;
  return d;
}

// Always-true worker rules, checked every step in test runs. Allocates only on a failure.
export function checkWorker(violations) {
  if (worker.tier < 0 || worker.tier > TIERS) violations.push('worker tier ' + worker.tier);
  if (worker.snack < 0 || worker.snack > W.snackTime) violations.push('worker snack ' + worker.snack);
  if (worker.tier === 0 && (worker.chores > 0 || worker.state !== IDLE)) violations.push('unhired goblin works');
  if (worker.job !== NONE && worker.job !== HOME && (worker.pen < 0 || worker.pen >= ranch.pens)) violations.push('worker pen ' + worker.pen);
}

// Test hook only: breaks one worker rule so the monitor is proven to fire.
export function breakWorkerForTest() {
  worker.tier = 9;
}

// Test hook only: sets the tier (0 to TIERS) without paying, as a hire would place it.
export function setWorkerTierForTest(n) {
  const was = worker.tier;
  worker.tier = Math.max(0, Math.min(TIERS, n | 0));
  if (was === 0 && worker.tier > 0) {
    worker.x = worker.px = W.homeX;
    worker.z = worker.pz = W.homeZ;
  }
  showGoblin();
  worker.version++;
}

// Test hook snapshot (read-only; allocates).
export function workerInfo() {
  return {
    tier: worker.tier, snack: worker.snack, x: worker.x, z: worker.z, state: worker.state, job: worker.job, pen: worker.pen, slot: worker.slot,
    chores: worker.chores, feeds: worker.feeds, trims: worker.trims, pumpkins: worker.pumpkins, treats: worker.treats, snacks: worker.snacks, walks: worker.walks,
    notice: worker.notice, inScene: !!(mesh && mesh.parent), hornAge: Array.from(worker.hornAge), price: nextPrice(),
  };
}
