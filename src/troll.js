// ===== TROLL =====
// Batch 4g.2 (GDD 7 worker roster, GDD 14 items 100 and 127 to 138): the troll, hired once at its
// den east of the workshop for Sparkle-Steaks, once the bog is open (waders owned). Big and slow.
// In play time only it picks one job at a time: fetch from a rattling post, then a hungry one;
// harvest a ripe plot (banked and resown with the plot's chosen crop); fetch from any post that
// holds unicorns. A fetch sets out only with room in the pens or intake, takes only what fits,
// and the load goes into free pen slots, then the intake, at the den. What no longer fits waits
// in its cart (no hunger, never lost) and it does nothing else until it is placed. Two switches
// (posts, plots). Never feeds posts (the orc, 4g.3), never Sprinkle Clover. Frozen while away.
// The den and the troll are two cards (two draw calls); the troll is in the scene once hired, and paid
// again goes up a tier, four in all (owner 2026-12-11).
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { faceWay } from './sprites.js';
import { ranch, spendResource, placeInPen, freeRoom } from './ranch.js';
import { shop } from './shop.js';
import { posts, POST_COUNT, heldAt, postX, postZ, takeFromPost } from './posts.js';
import { postPhase, RATTLE, HUNGRY } from './feed.js';
import { crops, ripe, plotX, plotPick } from './crops.js';
import { cleanGene } from './genes.js';
import { markEvent } from './perf.js';
import { makeGait, gaitStep } from './gait.js';

const T = CONFIG.troll;
const C = CONFIG.crops;
const HOLD = CONFIG.posts.hold;
// Four tiers (owner 2026-12-11): each walks and works faster and carries more. No troll is tier 0.
export const TROLL_TIERS = T.prices.length;
const CART = T.cart[TROLL_TIERS - 1];
// Switches (den panel rows 2 and 3, keys 2 and 3).
export const POSTS = 0;
export const PLOTS = 1;
// Jobs (troll.job).
export const NONE = 0;
export const FETCH = 1;
export const BACK = 2;
export const REAP = 3;
export const HOME = 4;
// States (troll.state).
const IDLE = 0;
const WALK = 1;
const WORK = 2;
// Seconds between job searches while idle.
const PICK_GAP = 0.25;
export const troll = {
  hired: 0, tier: 0, version: 0, dirty: false, notice: false, noticeT: 0,
  // Per switch: 1 while on (both start on).
  on: new Uint8Array(2),
  x: T.homeX, z: T.homeZ, px: T.homeX, pz: T.homeZ,
  state: IDLE, job: NONE, target: -1, workT: 0, pickT: 0,
  // The cart: colour, big and gene per unicorn, the first cartN in use.
  cartColor: new Int8Array(CART), cartBig: new Uint8Array(CART), cartGene: new Int32Array(CART), cartN: 0,
  // Counts (test hook): unicorns fetched, unloaded, plots harvested, trips back empty, walks.
  fetched: 0, unloaded: 0, reaps: 0, empty: 0, walks: 0,
};
// Waypoints of the current walk (at most 3). Float64 (the goblin's Float32 home spot never
// equalled CONFIG's, 4g.1).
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

export function makeTroll(scene, mats, geos) {
  if (!T.enabled) return;
  sceneRef = scene;
  for (const list of [T.speed, T.work, T.cart]) if (list.length !== TROLL_TIERS) throw new Error('troll tiers need one value each');
  cards = geos.troll;
  mesh = new THREE.Mesh(cards[0], mats.sprite);
  mesh.matrixAutoUpdate = false;
}


// Fresh (no troll, switches on), or the saved troll: hired, switches, the cart's unicorns. It
// starts at the den (position and job are not saved) and unloads its cart at the first search.
// Bad values are dropped.
export function resetTroll(save) {
  const s = save && typeof save === 'object' ? save : {};
  troll.hired = s.hired === 1 ? 1 : 0;
  // A troll saved before the tiers is tier 1.
  troll.tier = troll.hired ? (Number.isInteger(s.tier) ? Math.max(1, Math.min(TROLL_TIERS, s.tier)) : 1) : 0;
  const on = Array.isArray(s.on) ? s.on : [1, 1];
  for (let k = 0; k < 2; k++) troll.on[k] = on[k] === 0 ? 0 : 1;
  troll.cartColor.fill(-1);
  troll.cartBig.fill(0);
  troll.cartGene.fill(0);
  troll.cartN = 0;
  const cc = troll.hired && Array.isArray(s.cart) ? s.cart : [];
  const big = Array.isArray(s.big) ? s.big : [];
  const genes = Array.isArray(s.genes) ? s.genes : [];
  for (let i = 0; i < Math.min(cc.length, troll.hired ? T.cart[troll.tier - 1] : 0); i++) {
    const v = cc[i];
    if (!Number.isInteger(v) || v < 0 || v >= CONFIG.rarity.colors.length) continue;
    pushCart(v, big[i] ? 1 : 0, cleanGene(genes[i]));
  }
  troll.x = troll.px = T.homeX;
  troll.z = troll.pz = T.homeZ;
  troll.state = IDLE;
  troll.job = NONE;
  troll.target = -1;
  troll.workT = troll.pickT = 0;
  troll.notice = false;
  troll.noticeT = 0;
  troll.fetched = troll.unloaded = troll.reaps = troll.empty = troll.walks = 0;
  troll.dirty = false;
  troll.version++;
  wpN = wpI = 0;
  drawnX = drawnZ = NaN;
  showTroll();
}

export function trollSave() {
  const n = troll.cartN;
  return { hired: troll.hired, tier: troll.tier, on: Array.from(troll.on), cart: Array.from(troll.cartColor.subarray(0, n)), big: Array.from(troll.cartBig.subarray(0, n)), genes: Array.from(troll.cartGene.subarray(0, n)) };
}

function pushCart(color, big, gene) {
  const n = troll.cartN;
  troll.cartColor[n] = color;
  troll.cartBig[n] = big;
  troll.cartGene[n] = gene | 0;
  troll.cartN = n + 1;
}

// The troll box is in the scene only once hired.
function showTroll() {
  if (!mesh) return;
  const on = troll.hired === 1;
  if (on && !mesh.parent) sceneRef.add(mesh);
  if (!on && mesh.parent) sceneRef.remove(mesh);
  if (on && shownTier !== troll.tier) {
    shownTier = troll.tier;
    mesh.geometry = cards[troll.tier - 1];
  }
  drawnX = NaN;
}

// True when x,z is at the den (its panel opens).
// HOT
export function atDen(x, z) {
  return T.enabled && (x - T.x) * (x - T.x) + (z - T.z) * (z - T.z) <= T.radius * T.radius;
}

// The bog is open once the waders are owned (GDD 14 items 4 and 119).
// HOT
export function trollOpen() {
  return shop.waders === 1;
}

// Price of the next hire or tier-up (-1 at the top tier).
// HOT
export function trollPrice() {
  return troll.tier < TROLL_TIERS ? T.prices[troll.tier] : -1;
}

// A den pick: key 1 hires or tiers up, keys 2 and 3 switch the posts and plots jobs. True when anything changed.
export function trollPick(pick) {
  if (!T.enabled || !trollOpen() || pick < 1 || pick > 3) return false;
  if (pick === 1) {
    const cost = trollPrice();
    if (cost < 0 || ranch.res[T.priceKind] < cost) return false;
    spendResource(T.priceKind, cost);
    if (!troll.hired) {
      troll.hired = 1;
      troll.x = troll.px = T.homeX;
      troll.z = troll.pz = T.homeZ;
    }
    troll.tier++;
    troll.notice = true;
    troll.noticeT = T.noticeTime;
    showTroll();
    markEvent('hire');
  } else {
    if (!troll.hired) return false;
    troll.on[pick - 2] ^= 1;
  }
  troll.dirty = true;
  troll.version++;
  return true;
}

// Play time only (the loop does not step while paused, hidden or away).
// HOT
export function stepTroll(dt) {
  if (!T.enabled) return;
  if (troll.noticeT > 0) {
    troll.noticeT -= dt;
    if (troll.noticeT <= 0) {
      troll.noticeT = 0;
      troll.notice = false;
      troll.version++;
    }
  }
  if (!troll.hired) return;
  troll.px = troll.x;
  troll.pz = troll.z;
  if (troll.state === WALK) walk(dt * T.speed[troll.tier - 1]);
  else if (troll.state === WORK) {
    troll.workT -= dt;
    if (troll.workT <= 0) finish();
  } else {
    troll.pickT -= dt;
    if (troll.pickT <= 0) {
      troll.pickT = PICK_GAP;
      pick();
    }
  }
}

// Moves up to step metres along the waypoints; arriving at the last one ends the walk.
// HOT
function walk(step) {
  while (step > 0 && wpI < wpN) {
    const dx = wpX[wpI] - troll.x;
    const dz = wpZ[wpI] - troll.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d <= step || d <= T.reach) {
      troll.x = wpX[wpI];
      troll.z = wpZ[wpI];
      step -= d;
      wpI++;
      continue;
    }
    troll.x += (dx / d) * step;
    troll.z += (dz / d) * step;
    step = 0;
  }
  if (wpI >= wpN) arrive();
}

// HOT
function wp(x, z) {
  wpX[wpN] = x;
  wpZ[wpN++] = z;
}

// Plans a walk to tx,tz. In the yard, spots far apart in x are reached by the lane. Out to a
// spot outside the yard: up to the lane, then straight. Back from outside: straight to the
// lane above the spot, then down.
// HOT
function goTo(tx, tz) {
  wpN = wpI = 0;
  const fromOut = Math.abs(troll.z - T.laneZ) > T.farZ;
  const toOut = Math.abs(tz - T.laneZ) > T.farZ;
  if (fromOut && toOut) {
    // From post to post: straight.
  } else if (fromOut) wp(tx, T.laneZ);
  else if (toOut) wp(troll.x, T.laneZ);
  else if (Math.abs(tx - troll.x) > T.laneFar) {
    wp(troll.x, T.laneZ);
    wp(tx, T.laneZ);
  }
  wp(tx, tz);
  troll.state = WALK;
  troll.walks++;
}

// Reached the end of a walk: home ends a HOME walk; any other spot starts the work time.
// HOT
function arrive() {
  if (troll.job === HOME) {
    troll.job = NONE;
    troll.state = IDLE;
    return;
  }
  troll.state = WORK;
  troll.workT = T.work[troll.tier - 1];
}

// HOT
function atHome() {
  return troll.x === T.homeX && troll.z === T.homeZ;
}

// The work time is over. At a post: load what is held and fits, then walk home. Home with a
// load: unload into pens, then the intake. At a plot: harvest it if still ripe.
// HOT
function finish() {
  troll.state = IDLE;
  troll.pickT = 0;
  if (troll.job === FETCH) {
    const got = load(troll.target);
    if (got === 0) troll.empty++;
    // Room left in a bigger cart: on to the next post that holds any.
    else if (troll.cartN < Math.min(T.cart[troll.tier - 1], freeRoom()) && findPost(-1)) return;
    troll.job = BACK;
    troll.target = -1;
    goTo(T.homeX, T.homeZ);
    return;
  }
  if (troll.job === BACK) unload();
  else if (troll.job === REAP && ripe(troll.target) && plotPick(troll.target, 2)) {
    troll.reaps++;
    troll.dirty = true;
    markEvent('chore');
  }
  troll.job = NONE;
  troll.target = -1;
}

// Loads post p's unicorns into the cart: only as many as the cart and the pens and intake
// (less what rides already) take now. Returns the number loaded.
// HOT
function load(p) {
  let room = Math.min(T.cart[troll.tier - 1], freeRoom()) - troll.cartN;
  let got = 0;
  for (let k = 0; k < HOLD && room > 0; k++) {
    const i = p * HOLD + k;
    if (posts.heldColor[i] < 0) continue;
    const code = takeFromPost(i);
    pushCart(code >> 1, code & 1, posts.takenGene);
    room--;
    got++;
  }
  if (got > 0) {
    troll.fetched += got;
    troll.dirty = true;
    markEvent('fetch');
  }
  return got;
}

// Places the cart's unicorns in free pen slots, then the intake; the rest stay, compacted.
// HOT
function unload() {
  let w = 0;
  const n = troll.cartN;
  for (let i = 0; i < n; i++) {
    const c = troll.cartColor[i];
    const b = troll.cartBig[i];
    const g = troll.cartGene[i];
    if (placeInPen(c, b === 1, g, false)) {
      troll.unloaded++;
      continue;
    }
    troll.cartColor[w] = c;
    troll.cartBig[w] = b;
    troll.cartGene[w] = g;
    w++;
  }
  for (let i = w; i < n; i++) {
    troll.cartColor[i] = -1;
    troll.cartBig[i] = 0;
    troll.cartGene[i] = 0;
  }
  troll.cartN = w;
  if (w !== n) {
    troll.dirty = true;
    troll.version++;
    markEvent('chore');
  }
}

// The next job (GDD 14 item 131). A load in the cart comes first: home, and unloaded as room opens.
// HOT
function pick() {
  if (troll.cartN > 0) {
    if (!atHome()) {
      troll.job = BACK;
      goTo(T.homeX, T.homeZ);
    } else unload();
    return;
  }
  const fetchOk = troll.on[POSTS] === 1 && freeRoom() > 0;
  if (fetchOk && (findPost(RATTLE) || findPost(HUNGRY))) return;
  if (troll.on[PLOTS] === 1 && findPlot()) return;
  if (fetchOk && findPost(-1)) return;
  if (!atHome()) {
    troll.job = HOME;
    goTo(T.homeX, T.homeZ);
  }
}

// A post holding unicorns in hunger phase ph (-1: any phase).
// HOT
function findPost(ph) {
  for (let p = 0; p < POST_COUNT; p++) {
    if (p === troll.target || heldAt(p) === 0 || (ph >= 0 && postPhase(p) !== ph)) continue;
    troll.job = FETCH;
    troll.target = p;
    goTo(postX(p), postZ(p) + T.postOut);
    return true;
  }
  return false;
}

// HOT
function findPlot() {
  if (!C.enabled) return false;
  for (let k = 0; k < crops.owned; k++) {
    if (!ripe(k)) continue;
    troll.job = REAP;
    troll.target = k;
    goTo(plotX(k), C.plotZ + C.plotFront);
    return true;
  }
  return false;
}

// HOT
export function drawTroll(alpha) {
  if (!mesh || !troll.hired) return;
  const x = troll.px + (troll.x - troll.px) * alpha;
  const z = troll.pz + (troll.z - troll.pz) * alpha;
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
export function takeTrollDirty() {
  const d = troll.dirty;
  troll.dirty = false;
  return d;
}

// Always-true troll rules, checked every step in test runs. Allocates only on a failure.
export function checkTroll(violations) {
  if (troll.tier !== 0 && troll.hired !== 1) violations.push('troll tier ' + troll.tier + ' unhired');
  if (troll.cartN < 0 || troll.cartN > (troll.tier > 0 ? T.cart[troll.tier - 1] : 0)) violations.push('troll cart ' + troll.cartN);
  for (let i = 0; i < CART; i++) {
    const c = troll.cartColor[i];
    if (i < troll.cartN ? c < 0 || c >= CONFIG.rarity.colors.length : c !== -1) violations.push('troll cart slot ' + i + ' colour ' + c);
  }
  if (!troll.hired && (troll.cartN > 0 || troll.state !== IDLE || troll.fetched > 0 || troll.reaps > 0)) violations.push('unhired troll works');
  if (troll.job === FETCH && (troll.target < 0 || troll.target >= POST_COUNT)) violations.push('troll post ' + troll.target);
  if (troll.job === REAP && (troll.target < 0 || troll.target >= crops.owned)) violations.push('troll plot ' + troll.target);
}

// Test hook only: breaks one troll rule so the monitor is proven to fire.
export function breakTrollForTest() {
  troll.cartN = CART + 1;
}

// Test hook snapshot (read-only; allocates).
export function trollInfo() {
  return {
    hired: troll.hired, tier: troll.tier, on: Array.from(troll.on), x: troll.x, z: troll.z, state: troll.state, job: troll.job, target: troll.target,
    cart: Array.from(troll.cartColor.subarray(0, troll.cartN)), big: Array.from(troll.cartBig.subarray(0, troll.cartN)), genes: Array.from(troll.cartGene.subarray(0, troll.cartN)),
    fetched: troll.fetched, unloaded: troll.unloaded, reaps: troll.reaps, empty: troll.empty, walks: troll.walks,
    notice: troll.notice, inScene: !!(mesh && mesh.parent), open: trollOpen(), room: freeRoom(),
  };
}
