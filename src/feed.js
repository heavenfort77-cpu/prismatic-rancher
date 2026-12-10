// ===== FEED =====
// Batch 3b.1 (GDD 7, owner grill 2026-12-07 22:00): a feed bin at the barn; the action
// button takes a portion there and feeds the pen or post whose panel is open. Batch 4c.1:
// the bin holds Cotton Candy Grass from plots and wild patches (crops.js), no free refill. Pens and pickup posts that hold unicorns get hungry on the same timers
// (play time only: nothing is lost while the game is closed): fed, then hungry (marker),
// then the gate rattles (red marker, shaking: the escape tell), then one unicorn escapes
// and runs into the world as a wary wild unicorn. Feeding or fetching fixes it. The
// intake never gets hungry. Bin and markers are one instanced mesh (one draw call).
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { ranch, takeFromPen, noteEscape, INTAKE, POST0, SHOP } from './ranch.js';
import { posts, POST_COUNT, takeFromPost, postX, postZ } from './posts.js';
import { penX, gateZ, shakeFence } from './yard.js';
import { releaseFromCart, markEscapee } from './unicorns.js';
import { markEvent } from './perf.js';
import { crops } from './crops.js';
import { treats } from './treats.js';

const F = CONFIG.feed;
const P = CONFIG.pens;
const PH = CONFIG.posts.hold;
const GRASS = CONFIG.crops.grass;
const TR = CONFIG.treats;
// Pen modes (sustain.js BREED, TAP, TRIM; not imported: sustain.js imports this file).
const MODE_TAP = 1;
const MODE_TRIM = 2;
// Hunger units: pens 0 to P.max - 1, then posts.
export const UNITS = P.max + POST_COUNT;
export const FED = 0;
export const HUNGRY = 1;
export const RATTLE = 2;
export const feed = {
  carry: 0, version: 0, dirty: false, escapes: 0, feeds: 0, badEscapes: 0, actFeed: false,
  food: new Float32Array(UNITS), hungry: new Float32Array(UNITS), phase: new Uint8Array(UNITS),
};
let marks = null;
let drawnVersion = -1;
let drawnGrass = -1;
let shaking = 0;
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const colHungry = new THREE.Color(CONFIG.colors.hungry);
const colRattle = new THREE.Color(CONFIG.colors.rattle);
const binColor = new THREE.Color();
let bin = null;

export function makeFeed(scene, mats, geos) {
  // A module import cycle once evaluated this file before posts.js (POST_COUNT undefined, every
  // hunger array empty, no error): fail loudly instead.
  if (!(UNITS > P.max) || feed.food.length !== UNITS) throw new Error('feed units not ready: check the import order');
  marks = new THREE.InstancedMesh(geos.feedMark, mats.sprite, UNITS);
  marks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  marks.matrixAutoUpdate = false;
  for (let i = 0; i < UNITS; i++) {
    marks.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    marks.setColorAt(i, colHungry);
  }
  // The feed bin: its red is its cell, 0 empty, 1 part full, 2 full.
  bin = new THREE.InstancedMesh(geos.bin, mats.sprite, 1);
  bin.setMatrixAt(0, tmpM.makeScale(1, 1, 1).setPosition(F.binX, 0, F.binZ));
  bin.setColorAt(0, binColor.setRGB(0, 0, 0));
  bin.matrixAutoUpdate = false;
  bin.visible = F.enabled;
  scene.add(bin);
  // Posts are far apart: one sphere over the world, not culling switched off (rule 35).
  marks.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), CONFIG.world.volcanoRadius + 10);
  marks.visible = F.enabled;
  scene.add(marks);
}

// Fresh feed state, or the saved one (missing fields take their defaults: nothing carried,
// every pen and post fed). The grass in the bin is crops.js state (a v12 bin is migrated there).
export function resetFeed(save) {
  const s = save && typeof save === 'object' ? save : {};
  feed.carry = Number.isInteger(s.carry) ? Math.max(0, Math.min(F.carry, s.carry)) : 0;
  const food = Array.isArray(s.food) ? s.food : [];
  const hungry = Array.isArray(s.hungry) ? s.hungry : [];
  for (let i = 0; i < UNITS; i++) {
    const f = Number(food[i]);
    const h = Number(hungry[i]);
    feed.food[i] = Number.isFinite(f) ? Math.max(0, Math.min(F.full, f)) : F.full;
    feed.hungry[i] = Number.isFinite(h) && feed.food[i] === 0 ? Math.max(0, Math.min(F.warnAfter + F.rattle, h)) : 0;
    feed.phase[i] = phaseOf(i);
  }
  feed.escapes = feed.feeds = feed.badEscapes = 0;
  feed.dirty = false;
  feed.actFeed = false;
  feed.version++;
  shaking = 0;
}

// The saved part (written on save events, never per frame).
export function feedSave() {
  return { carry: feed.carry, food: Array.from(feed.food, (v) => Math.round(v * 10) / 10), hungry: Array.from(feed.hungry, (v) => Math.round(v * 10) / 10) };
}

// HOT
function phaseOf(i) {
  if (feed.food[i] > 0) return FED;
  return feed.hungry[i] >= F.warnAfter ? RATTLE : HUNGRY;
}

// True when hunger unit i holds a unicorn (an owned pen or a post).
// HOT
function occupied(i) {
  if (i < P.max) return i < ranch.pens && (ranch.slotColor[i * P.slots] >= 0 || ranch.slotColor[i * P.slots + 1] >= 0);
  const b = (i - P.max) * PH;
  return posts.heldColor[b] >= 0 || posts.heldColor[b + 1] >= 0;
}

// HOT
function setPhase(i, ph) {
  if (feed.phase[i] === ph) return;
  feed.phase[i] = ph;
  feed.version++;
}

// Hunger clocks and escapes; then the action: take grass at the bin, or feed the
// pen or post whose panel is open. Returns the action presses left over (for the hunt).
// HOT
export function stepFeed(dt, pl, actions) {
  if (!F.enabled) return actions;
  for (let i = 0; i < UNITS; i++) stepUnit(i, dt, pl);
  feed.actFeed = canAct(pl);
  if (actions <= 0 || !feed.actFeed) return actions;
  if (atBin(pl)) {
    crops.store[GRASS]--;
    crops.version++;
    feed.carry++;
  } else {
    feedUnit(openUnit());
    feed.carry--;
  }
  feed.version++;
  feed.dirty = true;
  return actions - 1;
}

// One portion fed to hunger unit u: full again. The econ bot (testbot.js) calls it directly
// for its yard chores, after taking the grass from the bin itself.
export function feedUnit(u) {
  feed.food[u] = F.full;
  feed.hungry[u] = 0;
  setPhase(u, FED);
  feed.feeds++;
  feed.version++;
  feed.dirty = true;
  markEvent('feed');
}

// True when hunger unit u holds a unicorn and would take a portion now (half its food or less).
// HOT
export function wantsFeed(u) {
  return F.enabled && occupied(u) && feed.food[u] <= F.full * F.topUp;
}

// HOT
function atBin(pl) {
  return (pl.x - F.binX) * (pl.x - F.binX) + (pl.z - F.binZ) * (pl.z - F.binZ) <= F.binRadius * F.binRadius;
}

// The hunger unit of the open panel, or -1 (the intake never gets hungry).
// HOT
function openUnit() {
  return unitOf(ranch.open);
}

// The hunger unit of panel code o (a pen or a post), or -1. 4e: the goblin gives treats by pen.
// HOT
function unitOf(o) {
  if (o < 0 || o === INTAKE || o >= SHOP) return -1;
  return o < INTAKE ? o : P.max + o - POST0;
}

// True when an action press now goes to feed (take at the bin, or feed an open pen or post
// that has eaten at least half its food: a well-fed one keeps the press for the net).
// HOT
function canAct(pl) {
  if (atBin(pl)) return crops.store[GRASS] > 0 && feed.carry < F.carry;
  if (feed.carry <= 0) return false;
  const u = openUnit();
  return u >= 0 && occupied(u) && feed.food[u] <= F.full * F.topUp;
}

// The treat the open panel's treat row offers (4c.2): at a hungry or rattling pen or post a
// Nougat Pumpkin; at a fed pen the treat of its mode (breed Love-Heart Melon, tap Soda Bean,
// trim Rock-Candy Carrot); at the intake Popping Corn. -1: no treat row.
// HOT
export function treatFor(o) {
  if (!TR.enabled || o < 0) return -1;
  if (o === INTAKE) return TR.corn;
  const u = o < INTAKE || (o > INTAKE && o < SHOP) ? unitOf(o) : -1;
  if (u < 0) return -1;
  if (F.enabled && feed.phase[u] !== FED) return TR.pumpkin;
  if (o > INTAKE) return -1;
  const m = ranch.mode[o];
  return m === MODE_TAP ? TR.soda : m === MODE_TRIM ? TR.carrot : TR.melon;
}

// True when the open panel's treat can be given now: one held, and it would do something
// (a charge below its cap, no corn loaded yet, hunger past its start).
// HOT
export function canGive(o) {
  const c = treatFor(o);
  if (c < 0 || crops.store[c] <= 0) return false;
  if (c === TR.corn) return treats.corn === 0;
  if (c === TR.pumpkin) return feed.hungry[unitOf(o)] > 0;
  if (c === TR.melon) return treats.melon[o] + TR.melonFoals <= TR.melonMax;
  if (c === TR.soda) return treats.soda[o] + TR.sodaDrips <= TR.sodaMax;
  return treats.carrot[o] + TR.carrotHorns <= TR.carrotMax;
}

// Gives panel o's treat (key 4 or its button; 4e: the goblin passes a pen index). A pumpkin sends a hungry or rattling pen
// or post back to the start of its hungry time (not feed: it still produces nothing).
export function giveTreat(o) {
  if (!canGive(o)) return false;
  const c = treatFor(o);
  crops.store[c]--;
  crops.version++;
  crops.dirty = true;
  if (c === TR.corn) treats.corn = 1;
  else if (c === TR.pumpkin) {
    const u = unitOf(o);
    feed.hungry[u] = 0;
    setPhase(u, HUNGRY);
    feed.version++;
    feed.dirty = true;
  } else if (c === TR.melon) treats.melon[o] += TR.melonFoals;
  else if (c === TR.soda) treats.soda[o] += TR.sodaDrips;
  else treats.carrot[o] += TR.carrotHorns;
  treats.given++;
  treats.version++;
  treats.dirty = true;
  markEvent('treat');
  return true;
}

// HOT
function stepUnit(i, dt, pl) {
  if (!occupied(i)) {
    if (feed.food[i] === F.full && feed.hungry[i] === 0) return;
    feed.food[i] = F.full;
    feed.hungry[i] = 0;
    setPhase(i, FED);
    return;
  }
  if (feed.food[i] > 0) {
    feed.food[i] = Math.max(0, feed.food[i] - dt);
    if (feed.food[i] > 0) return;
    feed.dirty = true;
  }
  feed.hungry[i] += dt;
  setPhase(i, phaseOf(i));
  if (feed.hungry[i] < F.warnAfter + F.rattle) return;
  if (!escape(i, pl)) return;
  feed.hungry[i] = 0;
  // The last one left: the empty pen or post is back to fed at once.
  if (!occupied(i)) feed.food[i] = F.full;
  setPhase(i, phaseOf(i));
}

// One unicorn leaves unit i and runs off as a wary wild unicorn. False when none can be
// spawned now (pool full): it stays and tries again next step, never lost.
// HOT
function escape(i, pl) {
  const pen = i < P.max;
  const base = pen ? i * P.slots : (i - P.max) * PH;
  const arr = pen ? ranch.slotColor : posts.heldColor;
  // 6a.1: the one out racing cannot escape; alone, its pen waits for it.
  const out = pen ? ranch.racing : -1;
  const k = arr[base + 1] >= 0 && out !== base + 1 ? 1 : 0;
  if (arr[base + k] < 0 || out === base + k) return false;
  const big = pen ? ranch.slotBig[base + k] === 1 : posts.heldBig[base + k] === 1;
  let x = pen ? penX(i) : postX(i - P.max);
  let z = pen ? gateZ() + 1 : postZ(i - P.max) + 1.5;
  const d = Math.hypot(x - pl.x, z - pl.z);
  if (d > F.escapeNear) {
    x = pl.x + ((x - pl.x) / d) * F.escapeNear;
    z = pl.z + ((z - pl.z) / d) * F.escapeNear;
  }
  if (feed.hungry[i] < F.warnAfter + F.rattle - 1e-6) feed.badEscapes++;
  const gene = pen ? ranch.slotGene[base + k] : posts.heldGene[base + k];
  const ui = releaseFromCart(x, z, arr[base + k], big, gene);
  if (ui < 0) return false;
  markEscapee(ui);
  if (pen) {
    takeFromPen(base + k);
    noteEscape();
  } else takeFromPost(base + k);
  feed.escapes++;
  feed.dirty = true;
  markEvent('escape');
  return true;
}

// True once when feeding or an escape wants a save; clears the flag.
export function takeFeedDirty() {
  const d = feed.dirty;
  feed.dirty = false;
  return d;
}

// Bin height and markers redraw on a change; rattling ones shake every frame (few at once).
// HOT
export function drawFeed(t) {
  if (!F.enabled) return;
  if (drawnVersion !== feed.version || drawnGrass !== crops.store[GRASS]) {
    drawnVersion = feed.version;
    drawnGrass = crops.store[GRASS];
    drawMarks();
  }
  if (shaking === 0) return;
  const off = Math.sin(t * F.shakeHz * Math.PI * 2) * F.shake;
  for (let i = 0; i < UNITS; i++) {
    if (feed.phase[i] !== RATTLE) continue;
    placeMark(i, off);
    if (i < P.max) shakeFence(i, off);
  }
  marks.instanceMatrix.needsUpdate = true;
}

// HOT
function drawMarks() {
  shaking = 0;
  for (let i = 0; i < UNITS; i++) {
    const ph = feed.phase[i];
    if (ph === RATTLE) shaking++;
    if (i < P.max && ph !== RATTLE) shakeFence(i, 0);
    if (ph === FED) {
      marks.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
      continue;
    }
    marks.setColorAt(i, ph === RATTLE ? colRattle : colHungry);
    placeMark(i, 0);
  }
  const full = crops.store[GRASS] <= 0 ? 0 : crops.store[GRASS] < CONFIG.crops.binShow / 2 ? 1 : 2;
  bin.setColorAt(0, binColor.setRGB(full, 0, 0));
  bin.instanceColor.needsUpdate = true;
  marks.instanceMatrix.needsUpdate = true;
  marks.instanceColor.needsUpdate = true;
}

// HOT
function placeMark(i, off) {
  const x = i < P.max ? penX(i) : postX(i - P.max);
  const z = i < P.max ? P.z : postZ(i - P.max);
  const s = 1;
  marks.setMatrixAt(i, tmpM.compose(tmpP.set(x + off, F.markY, z), tmpQ.identity(), tmpS.set(s, s, s)));
}

// Hunger phase of post p (for the HUD edge ping and the minimap dot flash).
// HOT
export function postPhase(p) {
  return feed.phase[P.max + p];
}

// Always-true feed rules, checked every step in test runs. Allocates only on a failure.
export function checkFeed(violations) {
  if (feed.carry < 0 || feed.carry > F.carry) violations.push('feed carried ' + feed.carry);
  if (feed.badEscapes > 0) violations.push('escape without the full rattle: ' + feed.badEscapes);
  for (let i = 0; i < UNITS; i++) {
    if (!(feed.food[i] >= 0 && feed.food[i] <= F.full)) violations.push('food ' + i + ' ' + feed.food[i]);
    if (feed.hungry[i] < 0 || (feed.hungry[i] > 0 && feed.food[i] > 0)) violations.push('hunger ' + i + ' ' + feed.hungry[i] + ' with food ' + feed.food[i]);
    if (feed.phase[i] !== phaseOf(i)) violations.push('feed phase ' + i);
    if (!occupied(i) && (feed.food[i] !== F.full || feed.hungry[i] !== 0)) violations.push('empty unit ' + i + ' not reset to fed');
  }
}

// Test hook only: jumps unit i to food f and hunger h (state-jump for headless tests).
export function setHungerForTest(i, f, h) {
  if (i < 0 || i >= UNITS) return;
  feed.food[i] = Math.max(0, Math.min(F.full, f));
  feed.hungry[i] = feed.food[i] > 0 ? 0 : Math.max(0, h);
  feed.phase[i] = phaseOf(i);
  feed.version++;
}

// Read-only snapshot for tests (allocates; never called by the game).
export function feedInfo() {
  return { bin: crops.store[GRASS], carry: feed.carry, escapes: feed.escapes, feeds: feed.feeds, actFeed: feed.actFeed, food: Array.from(feed.food), hungry: Array.from(feed.hungry), phase: Array.from(feed.phase) };
}
