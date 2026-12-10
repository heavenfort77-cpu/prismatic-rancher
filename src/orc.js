// ===== ORC =====
// Batch 4g.3 (GDD 7 worker roster, GDD 14 items 100 and 139 to 151): the orc, hired once at its
// hut east of the troll den for Horn-Shrapnel, once the bog is open (waders owned). Fast. In play
// time only it picks one job at a time: chase and grab an escapee from a pen or post (only with
// room in the pens or intake; carried home and put in a pen, then the intake); feed a rattling,
// then a hungry post (grass from the barn bin, taken at the post); pick the nearest ripe wild
// patch of a crop already found (banked at once). What no longer fits waits in its hands (no
// hunger, never lost) and blocks other jobs. Three switches (posts, patches, strays). Natural
// wild unicorns are never its job. Frozen while away. The hut and the orc are two boxes (two
// draw calls); the orc is in the scene once hired.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { faceWay } from './sprites.js';
import { ranch, spendResource, placeInPen, freeRoom } from './ranch.js';
import { shop } from './shop.js';
import { POST_COUNT, heldAt, postX, postZ } from './posts.js';
import { postPhase, wantsFeed, feedUnit, RATTLE, HUNGRY } from './feed.js';
import { crops, nearestFoundPatch, pickPatch, patchX, patchZ } from './crops.js';
import { pool, FREE, TANGLED, grabUnicorn } from './unicorns.js';
import { cleanGene } from './genes.js';
import { markEvent } from './perf.js';
import { makeGait, gaitStep } from './gait.js';

const O = CONFIG.orc;
// Four tiers (owner 2026-12-11): each runs and works faster, reaches further and chases longer. No orc is tier 0.
export const ORC_TIERS = O.prices.length;
const F = CONFIG.feed;
const PMAX = CONFIG.pens.max;
const GRASS = CONFIG.crops.grass;
// Switches (hut panel rows 2 to 4, keys 2 to 4).
export const POSTS = 0;
export const PATCHES = 1;
export const STRAYS = 2;
const SWITCHES = 3;
// Jobs (orc.job).
export const NONE = 0;
export const CHASE = 1;
export const BACK = 2;
export const FEED = 3;
export const PICK = 4;
export const HOME = 5;
// States (orc.state).
const IDLE = 0;
const WALK = 1;
const WORK = 2;
// Seconds between job searches while idle.
const PICK_GAP = 0.25;
export const orc = {
  hired: 0, tier: 0, version: 0, dirty: false, notice: false, noticeT: 0,
  // Per switch: 1 while on (all start on).
  on: new Uint8Array(SWITCHES),
  x: O.homeX, z: O.homeZ, px: O.homeX, pz: O.homeZ,
  state: IDLE, job: NONE, target: -1, life: 0, atBin: false, workT: 0, pickT: 0, chaseT: 0,
  // The unicorn in its hands (-1: none): colour, big, gene.
  heldColor: -1, heldBig: 0, heldGene: 0,
  // Counts (test hook): escapees grabbed, placed, chases given up, posts fed, patches picked, walks.
  grabs: 0, unloaded: 0, lost: 0, feeds: 0, picks: 0, walks: 0,
};
// Waypoints of the current walk (at most 3). Float64 (the goblin's Float32 home spot, 4g.1).
const wpX = new Float64Array(3);
const wpZ = new Float64Array(3);
let wpN = 0;
let wpI = 0;
let mesh = null;
const gait = makeGait(1);
let sceneRef = null;
// The four tiers' sprite cards.
let cards = null;
let shownTier = -1;
let drawnX = NaN;
let drawnZ = NaN;

export function makeOrc(scene, mats, geos) {
  if (!O.enabled) return;
  sceneRef = scene;
  for (const list of [O.speed, O.work, O.grab, O.chaseMax]) if (list.length !== ORC_TIERS) throw new Error('orc tiers need one value each');
  cards = geos.orc;
  mesh = new THREE.Mesh(cards[0], mats.sprite);
  mesh.matrixAutoUpdate = false;
}


// Fresh (no orc, switches on), or the saved orc: hired, switches, the unicorn in its hands. It
// starts at home (position and job are not saved) and unloads at its first search.
export function resetOrc(save) {
  const s = save && typeof save === 'object' ? save : {};
  orc.hired = s.hired === 1 ? 1 : 0;
  // An orc saved before the tiers is tier 1.
  orc.tier = orc.hired ? (Number.isInteger(s.tier) ? Math.max(1, Math.min(ORC_TIERS, s.tier)) : 1) : 0;
  const on = Array.isArray(s.on) ? s.on : [];
  for (let k = 0; k < SWITCHES; k++) orc.on[k] = on[k] === 0 ? 0 : 1;
  const c = s.held;
  const ok = orc.hired === 1 && Number.isInteger(c) && c >= 0 && c < CONFIG.rarity.colors.length;
  orc.heldColor = ok ? c : -1;
  orc.heldBig = ok && s.big ? 1 : 0;
  orc.heldGene = ok ? cleanGene(s.gene) : 0;
  orc.x = orc.px = O.homeX;
  orc.z = orc.pz = O.homeZ;
  orc.state = IDLE;
  orc.job = NONE;
  orc.target = -1;
  orc.life = 0;
  orc.atBin = false;
  orc.workT = orc.pickT = orc.chaseT = 0;
  orc.notice = false;
  orc.noticeT = 0;
  orc.grabs = orc.unloaded = orc.lost = orc.feeds = orc.picks = orc.walks = 0;
  orc.dirty = false;
  orc.version++;
  wpN = wpI = 0;
  drawnX = drawnZ = NaN;
  showOrc();
}

export function orcSave() {
  return { hired: orc.hired, tier: orc.tier, on: Array.from(orc.on), held: orc.heldColor, big: orc.heldBig, gene: orc.heldGene };
}

// The orc box is in the scene only once hired.
function showOrc() {
  if (!mesh) return;
  const on = orc.hired === 1;
  if (on && !mesh.parent) sceneRef.add(mesh);
  if (!on && mesh.parent) sceneRef.remove(mesh);
  if (on && shownTier !== orc.tier) {
    shownTier = orc.tier;
    mesh.geometry = cards[orc.tier - 1];
  }
  drawnX = NaN;
}

// True when x,z is at the hut (its panel opens).
// HOT
export function atHut(x, z) {
  return O.enabled && (x - O.x) * (x - O.x) + (z - O.z) * (z - O.z) <= O.radius * O.radius;
}

// The bog is open once the waders are owned (GDD 14 items 4 and 119).
// HOT
export function orcOpen() {
  return shop.waders === 1;
}

// Price of the next hire or tier-up (-1 at the top tier).
// HOT
export function orcPrice() {
  return orc.tier < ORC_TIERS ? O.prices[orc.tier] : -1;
}

// A hut pick: key 1 hires, keys 2 to 4 switch posts, patches and strays. True when anything changed.
export function orcPick(pick) {
  if (!O.enabled || !orcOpen() || pick < 1 || pick > 1 + SWITCHES) return false;
  if (pick === 1) {
    const cost = orcPrice();
    if (cost < 0 || ranch.res[O.priceKind] < cost) return false;
    spendResource(O.priceKind, cost);
    if (!orc.hired) {
      orc.hired = 1;
      orc.x = orc.px = O.homeX;
      orc.z = orc.pz = O.homeZ;
    }
    orc.tier++;
    orc.notice = true;
    orc.noticeT = O.noticeTime;
    showOrc();
    markEvent('hire');
  } else {
    if (!orc.hired) return false;
    orc.on[pick - 2] ^= 1;
  }
  orc.dirty = true;
  orc.version++;
  return true;
}

// Play time only (the loop does not step while paused, hidden or away).
// HOT
export function stepOrc(dt) {
  if (!O.enabled) return;
  if (orc.noticeT > 0) {
    orc.noticeT -= dt;
    if (orc.noticeT <= 0) {
      orc.noticeT = 0;
      orc.notice = false;
      orc.version++;
    }
  }
  if (!orc.hired) return;
  orc.px = orc.x;
  orc.pz = orc.z;
  if (orc.job === CHASE) chase(dt);
  else if (orc.state === WALK) walk(dt * O.speed[orc.tier - 1]);
  else if (orc.state === WORK) {
    orc.workT -= dt;
    if (orc.workT <= 0) finish();
  } else {
    orc.pickT -= dt;
    if (orc.pickT <= 0) {
      orc.pickT = PICK_GAP;
      pick();
    }
  }
}

// HOT
function stillThere(i) {
  const u = pool[i];
  return u.state !== FREE && u.state !== TANGLED && u.esc === 1 && u.life === orc.life;
}

// Runs straight at the escapee; grabs it in reach. Gone (despawned, tied by the player) or not
// caught in chaseMax seconds: home.
// HOT
function chase(dt) {
  orc.chaseT += dt;
  const i = orc.target;
  if (!stillThere(i) || orc.chaseT > O.chaseMax[orc.tier - 1]) {
    orc.lost++;
    orc.target = -1;
    orc.job = HOME;
    goTo(O.homeX, O.homeZ);
    return;
  }
  const u = pool[i];
  const dx = u.x - orc.x;
  const dz = u.z - orc.z;
  const d = Math.sqrt(dx * dx + dz * dz);
  const step = dt * O.speed[orc.tier - 1];
  const reach = O.grab[orc.tier - 1];
  if (d > reach) {
    const m = Math.min(step, d - reach * 0.5) / d;
    orc.x += dx * m;
    orc.z += dz * m;
    return;
  }
  orc.heldColor = u.color;
  orc.heldBig = u.big ? 1 : 0;
  orc.heldGene = u.gene;
  grabUnicorn(i);
  orc.grabs++;
  orc.target = -1;
  orc.dirty = true;
  markEvent('fetch');
  orc.job = BACK;
  goTo(O.homeX, O.homeZ);
}

// Moves up to step metres along the waypoints; arriving at the last one ends the walk.
// HOT
function walk(step) {
  while (step > 0 && wpI < wpN) {
    const dx = wpX[wpI] - orc.x;
    const dz = wpZ[wpI] - orc.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d <= step || d <= O.reach) {
      orc.x = wpX[wpI];
      orc.z = wpZ[wpI];
      step -= d;
      wpI++;
      continue;
    }
    orc.x += (dx / d) * step;
    orc.z += (dz / d) * step;
    step = 0;
  }
  if (wpI >= wpN) arrive();
}

// HOT
function wp(x, z) {
  wpX[wpN] = x;
  wpZ[wpN++] = z;
}

// Plans a walk to tx,tz. Both ends outside the yard: straight. Out of the yard: up to the lane,
// then straight. Back in: straight to the lane above the spot, then down. In the yard, spots
// far apart in x are reached by the lane.
// HOT
function goTo(tx, tz) {
  wpN = wpI = 0;
  const fromOut = Math.abs(orc.z - O.laneZ) > O.farZ;
  const toOut = Math.abs(tz - O.laneZ) > O.farZ;
  if (fromOut && !toOut) wp(tx, O.laneZ);
  else if (toOut && !fromOut) wp(orc.x, O.laneZ);
  else if (!toOut && Math.abs(tx - orc.x) > O.laneFar) {
    wp(orc.x, O.laneZ);
    wp(tx, O.laneZ);
  }
  wp(tx, tz);
  orc.state = WALK;
  orc.walks++;
}

// Reached the end of a walk: home ends a HOME walk; the bin leg of a feed goes on to the post;
// any other spot starts the work time.
// HOT
function arrive() {
  if (orc.job === HOME) {
    orc.job = NONE;
    orc.state = IDLE;
    return;
  }
  if (orc.job === FEED && orc.atBin) {
    orc.atBin = false;
    goTo(postX(orc.target), postZ(orc.target) + O.postOut);
    return;
  }
  orc.state = WORK;
  orc.workT = O.work[orc.tier - 1];
}

// HOT
function atHome() {
  return orc.x === O.homeX && orc.z === O.homeZ;
}

// The work time is over: unload at home, feed the post (the portion leaves the bin here, only
// if the post still wants it and grass is left), or pick the patch if still ripe.
// HOT
function finish() {
  orc.state = IDLE;
  orc.pickT = 0;
  if (orc.job === BACK) unload();
  else if (orc.job === FEED) {
    const u = PMAX + orc.target;
    if (wantsFeed(u) && crops.store[GRASS] > 0) {
      crops.store[GRASS]--;
      crops.version++;
      crops.dirty = true;
      feedUnit(u);
      orc.feeds++;
      orc.dirty = true;
      markEvent('chore');
    }
  } else if (orc.job === PICK && crops.patchT[orc.target] <= 0) {
    pickPatch(orc.target);
    orc.picks++;
    orc.dirty = true;
  }
  orc.job = NONE;
  orc.target = -1;
}

// Puts the unicorn in its hands in a free pen slot, else the intake; else it keeps holding it.
// HOT
function unload() {
  if (orc.heldColor < 0 || !placeInPen(orc.heldColor, orc.heldBig === 1, orc.heldGene, false)) return;
  orc.heldColor = -1;
  orc.heldBig = 0;
  orc.heldGene = 0;
  orc.unloaded++;
  orc.dirty = true;
  orc.version++;
  markEvent('chore');
}

// The next job (GDD 14 item 142). A unicorn in its hands comes first: home, and in as room opens.
// HOT
function pick() {
  if (orc.heldColor >= 0) {
    if (!atHome()) {
      orc.job = BACK;
      goTo(O.homeX, O.homeZ);
    } else unload();
    return;
  }
  if (orc.on[STRAYS] === 1 && freeRoom() > 0 && findStray()) return;
  if (orc.on[POSTS] === 1 && crops.store[GRASS] > 0 && (findPost(RATTLE) || findPost(HUNGRY))) return;
  if (orc.on[PATCHES] === 1 && findPatch()) return;
  if (!atHome()) {
    orc.job = HOME;
    goTo(O.homeX, O.homeZ);
  }
}

// The nearest escapee still running (not tied in a net by the player).
// HOT
function findStray() {
  let best = -1;
  let bd = Infinity;
  for (let i = 0; i < pool.length; i++) {
    const u = pool[i];
    if (u.esc !== 1 || u.state === FREE || u.state === TANGLED) continue;
    const d = (u.x - orc.x) * (u.x - orc.x) + (u.z - orc.z) * (u.z - orc.z);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  if (best < 0) return false;
  orc.job = CHASE;
  orc.target = best;
  orc.life = pool[best].life;
  orc.chaseT = 0;
  orc.state = WALK;
  orc.walks++;
  return true;
}

// A post in hunger phase ph that wants a portion: the bin first, then the post.
// HOT
function findPost(ph) {
  for (let p = 0; p < POST_COUNT; p++) {
    if (heldAt(p) === 0 || postPhase(p) !== ph || !wantsFeed(PMAX + p)) continue;
    orc.job = FEED;
    orc.target = p;
    orc.atBin = true;
    goTo(F.binX, F.binZ + O.binOut);
    return true;
  }
  return false;
}

// HOT
function findPatch() {
  const i = nearestFoundPatch(orc.x, orc.z);
  if (i < 0) return false;
  orc.job = PICK;
  orc.target = i;
  goTo(patchX(i), patchZ(i));
  return true;
}

// HOT
export function drawOrc(alpha) {
  if (!mesh || !orc.hired) return;
  const x = orc.px + (orc.x - orc.px) * alpha;
  const z = orc.pz + (orc.z - orc.pz) * alpha;
  const step = gaitStep(gait, 0, x, z, CONFIG.walk.footStride, CONFIG.walk.rate);
  if (x === drawnX && z === drawnZ && mesh.matrixWorld.elements[3] === step) return;
  faceWay(mesh, x - drawnX, z - drawnZ);
  drawnX = x;
  drawnZ = z;
  mesh.position.set(x, 0, z);
  mesh.updateMatrix();
  // Forced: with its place unchanged a stop still has to stand.
  mesh.updateMatrixWorld(true);
  mesh.matrixWorld.elements[3] = step;
}

// True once when a hire, a switch or a job wants a save; clears the flag.
export function takeOrcDirty() {
  const d = orc.dirty;
  orc.dirty = false;
  return d;
}

// Always-true orc rules, checked every step in test runs. Allocates only on a failure.
export function checkOrc(violations) {
  if (orc.tier !== 0 && orc.hired !== 1) violations.push('orc tier ' + orc.tier + ' unhired');
  const c = orc.heldColor;
  if (c < -1 || c >= CONFIG.rarity.colors.length) violations.push('orc held colour ' + c);
  if (c < 0 && (orc.heldBig !== 0 || orc.heldGene !== 0)) violations.push('orc empty hands hold a big or gene');
  if (!orc.hired && (c >= 0 || orc.state !== IDLE || orc.job !== NONE || orc.grabs > 0 || orc.picks > 0 || orc.feeds > 0)) violations.push('unhired orc works');
  if (orc.job === FEED && (orc.target < 0 || orc.target >= POST_COUNT)) violations.push('orc post ' + orc.target);
  if (orc.job === CHASE && (orc.target < 0 || orc.target >= pool.length || c >= 0)) violations.push('orc chase ' + orc.target);
}

// Test hook only: breaks one orc rule so the monitor is proven to fire.
export function breakOrcForTest() {
  orc.heldColor = 99;
}

// Test hook snapshot (read-only; allocates).
export function orcInfo() {
  return {
    hired: orc.hired, tier: orc.tier, on: Array.from(orc.on), x: orc.x, z: orc.z, state: orc.state, job: orc.job, target: orc.target,
    held: orc.heldColor, big: orc.heldBig, gene: orc.heldGene,
    grabs: orc.grabs, unloaded: orc.unloaded, lost: orc.lost, feeds: orc.feeds, picks: orc.picks, walks: orc.walks,
    notice: orc.notice, inScene: !!(mesh && mesh.parent), open: orcOpen(), room: freeRoom(),
  };
}
