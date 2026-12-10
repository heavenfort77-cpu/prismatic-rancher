// ===== UNICORNS =====
// Fixed pool of wild unicorns (box placeholders): spawn around the player,
// wander, notice by noise and sight, "!" tell, flee, tangle, break free, wary;
// seek and eat bait (Batch 2b), held by a clamp, released from the cart; bloated unicorns, the
// balloon rocket and the Toot Tap cork (Batch 4b, GDD 5, GDD 14 items 53 to 56).
// Every field is reset on spawn and on free; nothing is created during play.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { collide, inWall, ringAt, RING_MEADOW, RING_BOG, RING_CAVERNS, RING_VOLCANO } from './world.js';
import { EDGE } from './caverns.js';
import { dropTrail } from './trails.js';
import { drops, bits, eatBit, readBoost } from './bait.js';
import { pushOutOfYard } from './yard.js';
import { hasTrait, rollWildGene, traitsOf, countBits, HEAT, HUSH, SWIRL, FIZZ } from './genes.js';
import { makeGait, gaitStep, dress } from './gait.js';

const U = CONFIG.unicorn;
const GAIT = CONFIG.walk;
const gait = makeGait(U.pool);
const SON = CONFIG.sonic;
// Chance a cavern bolt fires a pulse; only the test hook changes it (to prove the bolt path).
let boltChance = SON.boltChance;

// Test hook only: the bolt pulse chance (no argument: back to CONFIG).
export function setBoltChanceForTest(v) {
  boltChance = v === undefined ? SON.boltChance : v;
}
const A = CONFIG.aware;
const NET = CONFIG.net;
const RAR = CONFIG.rarity;
const BT = CONFIG.bait;
const GAS = CONFIG.gas;
const TT = CONFIG.toot;
export const FREE = 0;
export const WANDER = 1;
export const IDLE = 2;
export const ALERT = 3;
export const FLEE = 4;
export const SLOWED = 5;
export const TANGLED = 6;
export const SEEK = 7;
export const EAT = 8;
// Balloon rocket in flight, then standing dazed where it landed (4b).
export const ROCKET = 9;
export const DAZED = 10;
// Gas sack: none, bloated (a net or clamp sets off the rocket), corked (the Toot Tap holds it).
export const FLAT = 0;
export const BLOATED = 1;
export const CORKED = 2;
// Bait kinds a unicorn can be going for.
const DROP = 0;
const BIT = 1;
const SIGHT_COS = Math.cos((A.sightHalfDeg * Math.PI) / 180);

export const pool = [];
const colors = RAR.colors.map((hex) => new THREE.Color(hex));
let bodies = null;
let tells = null;
let rings = null;
let spawnTimer = 0;
let tellC = null;
let corkC = null;
let lives = 0;
// Debug flag ?nounicorns: no natural spawns, for the heap control ladder only.
const spawnsOff = typeof location !== 'undefined' && new URLSearchParams(location.search).has('nounicorns');
// Bolts that came without a full tell (fairness rule: at least 0.4 s); must stay 0.
export const fairness = { badBolts: 0, badJets: 0, badPops: 0, badSonic: 0 };
// The player's last position, for the rocket's direction (set every step).
let plX = 0;
let plZ = 0;
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

function makeUnicorn(i) {
  return { i, state: FREE, x: 0, z: 0, prevX: 0, prevZ: 0, heading: 0, prevHeading: 0, want: 0, color: 0, big: false, gene: 0, ring: 0,
    timer: 0, wary: 0, window: 0, windowMax: 0, meter: 0, netHits: 0, trailAcc: 0, tellTime: 0,
    life: 0, bait: -1, baitKind: 0, baitLife: 0, jetIn: 0, bloat: FLAT, cork: 0, shakeTime: 0, flyX: 0, flyZ: 0, esc: 0, sonic: 0, sonicAsk: 0 };
}

// Clears every field a previous life could leave behind.
function resetFields(u) {
  u.state = FREE;
  u.x = u.z = u.prevX = u.prevZ = 0;
  u.heading = u.prevHeading = u.want = 0;
  u.color = 0;
  u.big = false;
  u.gene = 0;
  u.ring = 0;
  u.timer = u.wary = u.window = u.windowMax = u.meter = 0;
  u.netHits = 0;
  u.trailAcc = 0;
  u.tellTime = 0;
  u.bait = -1;
  u.baitKind = 0;
  u.baitLife = 0;
  u.jetIn = 0;
  u.bloat = FLAT;
  u.cork = 0;
  u.shakeTime = 0;
  u.flyX = u.flyZ = 0;
  u.esc = 0;
  u.sonic = 0;
  u.sonicAsk = 0;
}

function instanced(scene, geo, mat) {
  const m = new THREE.InstancedMesh(geo, mat, U.pool);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.matrixAutoUpdate = false;
  for (let i = 0; i < U.pool; i++) m.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
  // Enlarged bounding sphere over the whole world instead of switching culling off (rule 35).
  m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CONFIG.world.volcanoRadius + 20);
  scene.add(m);
  return m;
}

export function makeUnicorns(scene, mats, geos) {
  for (let i = 0; i < U.pool; i++) pool.push(makeUnicorn(i));
  bodies = instanced(scene, geos.unicorn, mats.sprite);
  tells = instanced(scene, geos.tell, mats.sprite);
  rings = instanced(scene, geos.netted, mats.sprite);
  const white = new THREE.Color(CONFIG.colors.net);
  // A mark's red is its cell on the sprite sheet: 0 the "!", 1 the cork.
  tellC = new THREE.Color().setRGB(0, 0, 0);
  corkC = new THREE.Color().setRGB(1, 0, 0);
  for (let i = 0; i < U.pool; i++) {
    bodies.setColorAt(i, colors[0]);
    tells.setColorAt(i, tellC);
    rings.setColorAt(i, white);
  }
}

export function resetUnicorns() {
  for (const u of pool) resetFields(u);
  spawnTimer = 0;
  fairness.badBolts = 0;
  fairness.badSonic = 0;
  fairness.badJets = 0;
  fairness.badPops = 0;
}

// A dropped portion of kettle bait raises the odds of its colour (GDD 5; 4d: by its grade).
// HOT
function pickColor(ring) {
  const w = ring === RING_BOG ? RAR.bogWeights : ring === RING_CAVERNS ? RAR.cavernWeights : ring === RING_VOLCANO ? RAR.volcanoWeights : RAR.meadowWeights;
  const b = readBoost();
  const m = BT.gradeBoost[b.grade];
  let total = 0;
  for (let i = 0; i < w.length; i++) total += w[i] * (i === b.color ? m : 1);
  let r = Math.random() * total;
  for (let i = 0; i < w.length; i++) {
    r -= w[i] * (i === b.color ? m : 1);
    if (r < 0) return i;
  }
  return 0;
}

// A dropped portion with a spice may give a new wild unicorn its trait (4d), by its grade, only
// while the gene holds fewer than 3 traits.
// HOT
function baitGene(g) {
  const b = readBoost();
  if (b.trait < 0 || hasTrait(g, b.trait) || countBits(traitsOf(g)) >= 3) return g;
  return Math.random() < BT.gradeTrait[b.grade] ? g | (1 << b.trait) : g;
}

// Brings a pooled unicorn to life. Used by spawning and by the test hook. gene: traits,
// generation and bred (3c, breed.js); a missing one is 0 (no traits, wild). bloat (4b): FLAT,
// BLOATED or CORKED (missing: FLAT); a corked one starts with a full cork.
export function spawnAt(x, z, color, big, gene, bloat) {
  let u = null;
  for (const c of pool) if (c.state === FREE) { u = c; break; }
  if (!u) return -1;
  resetFields(u);
  u.x = u.prevX = x;
  u.z = u.prevZ = z;
  u.heading = u.prevHeading = u.want = Math.random() * Math.PI * 2;
  u.ring = ringAt(x, z);
  u.color = color;
  u.big = big;
  u.gene = gene | 0;
  u.life = ++lives;
  u.bloat = TT.enabled && (bloat === BLOATED || bloat === CORKED) ? bloat : FLAT;
  u.cork = u.bloat === CORKED ? TT.corkTime : 0;
  u.state = IDLE;
  u.timer = U.idleMin;
  bodies.setColorAt(u.i, colors[color]);
  bodies.instanceColor.needsUpdate = true;
  paintTell(u);
  return u.i;
}

// Rarity and the Heat trait (3c) speed a unicorn up, together capped (owner rule: about 1.4x).
function rarityMult(u) {
  const heat = hasTrait(u.gene, HEAT) ? CONFIG.breed.heatSpeed : 1;
  return Math.min(RAR.maxMult, (1 + RAR.steps[u.color] * RAR.fleePerStep) * heat) * (u.big ? U.bigSpeed : 1);
}

// Chance a new wild unicorn in ring is a big type (meadow never, bog and caverns 5a.1).
// HOT
export function bigChanceIn(ring) {
  return ring === RING_BOG ? U.bigChanceBog : ring === RING_CAVERNS ? U.bigChanceCavern : ring === RING_VOLCANO ? U.bigChanceVolcano : 0;
}

// Base flee speed of a unicorn spawned in ring (before rarity, traits, size and waddle).
// HOT
export function fleeIn(ring) {
  return ring === RING_BOG ? U.fleeBog : ring === RING_CAVERNS ? U.fleeCavern : ring === RING_VOLCANO ? U.fleeVolcano : U.fleeMeadow;
}

// Spawn point after the yard push (reused, no allocation per spawn).
const spawnSpot = { x: 0, z: 0 };

// HOT
function trySpawn(pl) {
  const ring = ringAt(pl.x, pl.z);
  const target = ring === RING_MEADOW ? U.meadowTarget : ring === RING_BOG ? U.bogTarget : ring === RING_CAVERNS ? U.cavernTarget : ring === RING_VOLCANO ? U.volcanoTarget : 0;
  let active = 0;
  for (const u of pool) if (u.state !== FREE) active++;
  if (active >= target) return;
  for (let tries = 0; tries < 4; tries++) {
    const a = Math.random() * Math.PI * 2;
    const d = U.spawnMin + Math.random() * (U.spawnMax - U.spawnMin);
    pushOutOfYard(pl.x + Math.cos(a) * d, pl.z + Math.sin(a) * d, spawnSpot);
    // Out of props and crystal walls too (5a.1: never born inside a wall).
    collide(spawnSpot, U.radius * U.bigScale);
    // Pushed out of one wall it can land in the next (R2): not born there.
    if (inWall(spawnSpot.x, spawnSpot.z)) continue;
    const x = spawnSpot.x;
    const z = spawnSpot.z;
    const r = Math.hypot(x, z);
    if (r < U.barnClear || r > EDGE - 6) continue;
    const sr = ringAt(x, z);
    const bloat = rollBloat();
    spawnAt(x, z, pickColor(sr), Math.random() < bigChanceIn(sr), baitGene(wildGeneAt(x, z)), bloat);
    return;
  }
}

// HOT
export function stepUnicorns(dt, pl) {
  plX = pl.x;
  plZ = pl.z;
  spawnTimer -= dt;
  if (spawnTimer <= 0 && !spawnsOff) {
    spawnTimer = U.spawnEvery;
    trySpawn(pl);
  }
  for (const u of pool) if (u.state !== FREE) stepOne(u, dt, pl);
}

// HOT
function stepOne(u, dt, pl) {
  u.prevX = u.x;
  u.prevZ = u.z;
  u.prevHeading = u.heading;
  u.wary = Math.max(0, u.wary - dt);
  const dx = pl.x - u.x;
  const dz = pl.z - u.z;
  const d = Math.hypot(dx, dz);
  if (u.bloat === CORKED) stepCork(u, dt);
  if (u.state === ROCKET || u.state === DAZED) {
    stepRocket(u, dt);
    return;
  }
  if (u.state === WANDER || u.state === IDLE) {
    if (notices(u, dx, dz, d, pl.running, false)) startAlert(u);
    else if (u.wary > 0 || !lookForBait(u)) wander(u, dt);
  } else if (u.state === SEEK || u.state === EAT) {
    if (notices(u, dx, dz, d, pl.running, u.state === EAT)) startAlert(u);
    else stepBait(u, dt);
  } else if (u.state === ALERT) {
    u.timer -= dt;
    u.tellTime += dt;
    u.want = Math.atan2(-dx, -dz);
    turn(u, dt);
    if (u.timer <= 0) startFlee(u);
  } else if (u.state === FLEE || u.state === SLOWED) {
    flee(u, dt, dx, dz, d);
  } else if (u.state === TANGLED) {
    stepTangled(u, dt);
  }
  if (u.state !== FREE && u.state !== TANGLED && d > U.despawnDist) resetFields(u);
}

// Noise ring (running is loud, walking quiet) or the sight cone ahead (GDD 5).
// An eating unicorn has its head down: it hears but does not see.
// HOT
function notices(u, dx, dz, d, running, eating) {
  if (d < (running ? A.noiseRun : A.noiseWalk)) return true;
  if (eating || d > A.sightRange || d === 0) return false;
  const fx = -Math.sin(u.heading);
  const fz = -Math.cos(u.heading);
  return (fx * dx + fz * dz) / d > SIGHT_COS;
}

function startAlert(u) {
  u.bait = -1;
  u.state = ALERT;
  u.timer = A.tell;
  u.tellTime = 0;
}

function startFlee(u) {
  if (u.tellTime < Math.min(0.4, A.tell) - 1e-6) fairness.badBolts++;
  u.state = FLEE;
  u.timer = U.fleeTime;
  // A cavern unicorn may fire a sonic pulse as it bolts (5a.2); sonic.js picks the ask up.
  if (SON.enabled && u.ring === RING_CAVERNS && Math.random() < boltChance) u.sonicAsk = 1;
}

// HOT
function wander(u, dt) {
  u.timer -= dt;
  if (u.timer <= 0) {
    const walking = u.state === IDLE;
    u.state = walking ? WANDER : IDLE;
    u.timer = walking ? U.wanderMin + Math.random() * (U.wanderMax - U.wanderMin) : U.idleMin + Math.random() * (U.idleMax - U.idleMin);
    u.want = u.heading + (Math.random() - 0.5) * 2.4;
  }
  if (u.state !== WANDER) {
    // Standing where a chunk has just loaded, it is moved out of that chunk's walls and props (R2).
    collide(u, U.radius * (u.big ? U.bigScale : 1));
    return;
  }
  const r = Math.hypot(u.x, u.z);
  if (r > EDGE - 8) u.want = Math.atan2(u.x, u.z);
  turn(u, dt);
  move(u, dt, U.wanderSpeed * (u.big ? U.bigSpeed : 1) * waddle(u), CONFIG.trail.wanderGap);
}

// A bloated or corked unicorn waddles (4b).
// HOT
function waddle(u) {
  return u.bloat === FLAT ? 1 : TT.bloatSpeed;
}

// HOT
function flee(u, dt, dx, dz, d) {
  u.timer -= dt;
  if (u.state === SLOWED && u.timer <= 0) {
    u.state = FLEE;
    u.netHits = 0;
    u.timer = U.fleeTime;
  }
  if (u.state === FLEE && u.timer <= 0 && d > U.calmDist) {
    u.state = WANDER;
    u.timer = U.wanderMin;
    return;
  }
  const r = Math.hypot(u.x, u.z) || 1;
  const edge = Math.max(0, (r - (EDGE - 14)) / 8);
  const ax = (d > 0 ? -dx / d : 0) - (u.x / r) * edge;
  const az = (d > 0 ? -dz / d : 0) - (u.z / r) * edge;
  u.want = Math.atan2(-ax, -az);
  turn(u, dt);
  const base = fleeIn(u.ring);
  const slow = u.state === SLOWED ? NET.bigSlowSpeed : 1;
  move(u, dt, base * rarityMult(u) * slow * waddle(u), CONFIG.trail.fleeGap);
}

// HOT
function stepTangled(u, dt) {
  u.window -= dt;
  u.meter = Math.max(0, u.meter - tieDrain(u) * dt);
  if (u.window > 0) return;
  u.state = FLEE;
  u.timer = U.fleeTime;
  u.wary = A.waryTime;
  u.netHits = 0;
  u.meter = 0;
  u.window = 0;
}

export function tieDrain(u) {
  const T = CONFIG.tie;
  const hush = hasTrait(u.gene, HUSH) ? CONFIG.breed.hushDrain : 1;
  return (T.drain + RAR.steps[u.color] * T.drainPerStep) * (u.big ? T.bigDrain : 1) * hush;
}

// HOT
function turn(u, dt) {
  let d = u.want - u.heading;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  const max = U.turnRate * dt;
  u.heading += Math.max(-max, Math.min(max, d));
}

// HOT
function move(u, dt, speed, gap) {
  const step = speed * dt;
  u.x += -Math.sin(u.heading) * step;
  u.z += -Math.cos(u.heading) * step;
  collide(u, U.radius * (u.big ? U.bigScale : 1));
  u.trailAcc += step;
  // Swirl (3c): trail marks drop closer together, a denser trail to follow.
  if (u.trailAcc < (hasTrait(u.gene, SWIRL) ? gap * CONFIG.breed.swirlGap : gap)) return;
  u.trailAcc = 0;
  dropTrail(u.x, u.z, colors[u.color]);
}

// A net reached unicorn i: big types slow on the first net, tangle on the second. A bloated
// one (not corked) rockets away instead (4b).
export function netHit(i) {
  const u = pool[i];
  if (u.bloat === BLOATED) {
    rocket(u);
    return;
  }
  u.netHits++;
  if (u.big && u.netHits < 2) {
    u.state = SLOWED;
    u.timer = NET.bigSlowTime;
    return;
  }
  tangle(u);
}

// A clamp at x,z sprang on unicorn i: it is held there, whatever its size. A bloated one (not
// corked) rockets away instead and the clamp is left sprung (4b). True when it is held.
export function clampHit(i, x, z) {
  const u = pool[i];
  if (u.bloat === BLOATED) {
    rocket(u);
    return false;
  }
  u.x = u.prevX = x;
  u.z = u.prevZ = z;
  tangle(u);
  return true;
}

// ===== BALLOON ROCKET AND CORK (4b) =====
// The gas sack goes off: it flies straight away from the player, lands dazed, then flees
// wary. It stays bloated (the cork, if any, is gone).
function rocket(u) {
  const dx = u.x - plX;
  const dz = u.z - plZ;
  const d = Math.hypot(dx, dz);
  const a = d > 0.01 ? Math.atan2(dx, dz) : Math.random() * Math.PI * 2;
  u.flyX = Math.sin(a);
  u.flyZ = Math.cos(a);
  u.heading = u.want = Math.atan2(-u.flyX, -u.flyZ);
  u.state = ROCKET;
  u.timer = TT.rocketTime;
  u.bloat = BLOATED;
  u.cork = 0;
  u.shakeTime = 0;
  u.bait = -1;
  u.netHits = 0;
  u.meter = 0;
  u.window = 0;
  rockets++;
  paintTell(u);
}

// An Elder blast (5b.2, GDD 14 item 200) throws every free-roaming wild unicorn inside its ring
// away from the centre on the balloon rocket's flight; it lands dazed, then flees. Its bloat and
// cork are kept; tangled (netted, clamped, tied) ones and ones already flying are left. A slapstick
// gag: nothing is hurt. Returns how many flew.
// HOT
export function blastThrow(cx, cz, radius) {
  let n = 0;
  for (const u of pool) {
    if (u.state === FREE || u.state === TANGLED || u.state === ROCKET) continue;
    const dx = u.x - cx;
    const dz = u.z - cz;
    if (dx * dx + dz * dz > radius * radius) continue;
    const d = Math.hypot(dx, dz);
    const a = d > 0.01 ? Math.atan2(dx, dz) : Math.random() * Math.PI * 2;
    u.flyX = Math.sin(a);
    u.flyZ = Math.cos(a);
    u.heading = u.want = Math.atan2(-u.flyX, -u.flyZ);
    u.state = ROCKET;
    u.timer = TT.rocketTime;
    u.bait = -1;
    u.netHits = 0;
    blasted++;
    n++;
  }
  return n;
}
let blasted = 0;

// The tell box is brass while corked (the cork), yellow otherwise (the "!").
function paintTell(u) {
  tells.setColorAt(u.i, u.bloat === CORKED ? corkC : tellC);
  tells.instanceColor.needsUpdate = true;
}
let rockets = 0;
let pops = 0;

// HOT
function stepRocket(u, dt) {
  u.timer -= dt;
  if (u.state === ROCKET) {
    u.x += u.flyX * TT.rocketSpeed * dt;
    u.z += u.flyZ * TT.rocketSpeed * dt;
    const r = Math.hypot(u.x, u.z);
    const max = EDGE - 2;
    if (r > max) {
      u.x *= max / r;
      u.z *= max / r;
    }
    collide(u, U.radius * (u.big ? U.bigScale : 1));
    if (u.timer > 0) return;
    u.state = DAZED;
    u.timer = TT.dazeTime;
    return;
  }
  if (u.timer > 0) return;
  u.state = FLEE;
  u.timer = U.fleeTime;
  u.wary = A.waryTime;
}

// The cork's clock (play time): the box shakes for its last warnTime seconds (the tell),
// then it pops: the balloon rocket.
// HOT
function stepCork(u, dt) {
  u.cork -= dt;
  if (u.cork <= TT.warnTime) u.shakeTime += dt;
  if (u.cork > 0) return;
  if (u.shakeTime < Math.min(0.4, TT.warnTime) - 1e-6) fairness.badPops++;
  pops++;
  rocket(u);
}

// Index of the nearest bloated, uncorked unicorn within the Toot Tap's reach of x, z (not in
// flight), or -1.
// HOT
export function corkTarget(x, z) {
  let best = -1;
  let bestD = Infinity;
  for (const u of pool) {
    if (u.state === FREE || u.state === ROCKET || u.bloat !== BLOATED) continue;
    const r = TT.reach + U.radius * (u.big ? U.bigScale : 1);
    const d2 = (u.x - x) ** 2 + (u.z - z) ** 2;
    if (d2 <= r * r && d2 < bestD) {
      bestD = d2;
      best = u.i;
    }
  }
  return best;
}

// Corks unicorn i (the Toot Tap): its gas is held for corkTime seconds.
export function corkIt(i) {
  const u = pool[i];
  u.bloat = CORKED;
  u.cork = TT.corkTime;
  u.shakeTime = 0;
  paintTell(u);
}

// A natural wild spawn's gas sack (4b): bloated at bloatChance, else flat. Never for escapees,
// cart releases or test spawns (they pass their own).
// HOT
export function rollBloat() {
  return TT.enabled && Math.random() < TT.bloatChance ? BLOATED : FLAT;
}

// Test hook only: puts a cork clock on unicorn i without corking it, so the monitor fires.
export function breakTootForTest(i) {
  pool[i].cork = 5;
}

// Test hook: unicorn i held in a net where it stands.
export function stickForTest(i) {
  pool[i].state = TANGLED;
  pool[i].window = pool[i].windowMax = 5;
}

// Rockets and cork pops so far (test hook and perf events).
export function rocketCounts() {
  return { rockets, pops, blasted };
}

// Shared by nets and clamps: the tangle window starts; the gas-jet clock starts (GDD 5).
function tangle(u) {
  u.state = TANGLED;
  u.bait = -1;
  u.windowMax = Math.max(1, NET.window - RAR.steps[u.color] * NET.windowPerStep);
  u.window = u.windowMax;
  u.meter = 0;
  u.jetIn = (GAS.firstMin + Math.random() * (GAS.firstMax - GAS.firstMin)) * (hasTrait(u.gene, FIZZ) ? CONFIG.breed.fizzJet : 1);
}

// A knockdown dropped this catch from the cart: it bolts and is wary (GDD 5).
// Returns -1 when the pool is full (the catch is then lost).
export function releaseFromCart(x, z, color, big, gene) {
  const i = spawnAt(x, z, color, big, gene);
  if (i < 0) return -1;
  const u = pool[i];
  u.state = FLEE;
  u.timer = U.fleeTime;
  u.wary = A.waryTime;
  return i;
}

// 4g.3: marks unicorn i as an escapee from a pen or post (the orc recatches only these).
export function markEscapee(i) {
  pool[i].esc = 1;
}

// 4g.3: the orc grabs unicorn i (an escapee in reach): it leaves the pool, as a tied one does.
export function grabUnicorn(i) {
  resetFields(pool[i]);
}

// ===== BAIT SEEKING =====
// A calm unicorn smells a dropped portion in range (room for another eater), or
// sees a landed thrown bit (sight cone, or very close) nobody else has claimed.
// HOT
function lookForBait(u) {
  for (let k = 0; k < drops.length; k++) {
    const b = drops[k];
    if (!b.on || (b.x - u.x) ** 2 + (b.z - u.z) ** 2 > BT.attract * BT.attract) continue;
    if (claims(DROP, k, b.life) >= BT.maxEaters) continue;
    return claim(u, DROP, k, b.life);
  }
  for (let k = 0; k < bits.length; k++) {
    const b = bits[k];
    if (!b.on || b.air > 0 || !seesBit(u, b) || claims(BIT, k, b.life) > 0) continue;
    return claim(u, BIT, k, b.life);
  }
  return false;
}

// HOT
function seesBit(u, b) {
  const dx = b.x - u.x;
  const dz = b.z - u.z;
  const d = Math.hypot(dx, dz);
  if (d < BT.nearRange) return true;
  if (d > BT.seeRange) return false;
  return (-Math.sin(u.heading) * dx - Math.cos(u.heading) * dz) / d > SIGHT_COS;
}

// HOT
function claims(kind, k, life) {
  let n = 0;
  for (const u of pool) if (u.bait === k && u.baitKind === kind && u.baitLife === life) n++;
  return n;
}

// HOT
function claim(u, kind, k, life) {
  u.state = SEEK;
  u.bait = k;
  u.baitKind = kind;
  u.baitLife = life;
  u.timer = BT.bitEat;
  return true;
}

// Walk to the bait, then stand and eat: a thrown bit for bitEat seconds, a dropped
// portion until it is gone (GDD 5). Bait that vanished sends it back to wandering.
// HOT
function stepBait(u, dt) {
  const b = u.baitKind === DROP ? drops[u.bait] : bits[u.bait];
  if (!b.on || b.life !== u.baitLife) {
    endBait(u);
    return;
  }
  if (u.state === SEEK) {
    const dx = b.x - u.x;
    const dz = b.z - u.z;
    if (dx * dx + dz * dz <= BT.eatRadius * BT.eatRadius) {
      u.state = EAT;
      return;
    }
    u.want = Math.atan2(-dx, -dz);
    turn(u, dt);
    move(u, dt, BT.seekSpeed * (u.big ? U.bigSpeed : 1), CONFIG.trail.wanderGap);
    return;
  }
  if (u.baitKind !== BIT) return;
  u.timer -= dt;
  if (u.timer > 0) return;
  eatBit(u.bait);
  endBait(u);
}

function endBait(u) {
  u.bait = -1;
  u.state = WANDER;
  u.timer = U.wanderMin;
}

// Index of a live, untangled unicorn whose body touches x,z (plus pad), or -1.
// HOT
export function hitTest(x, z, pad) {
  for (const u of pool) {
    if (u.state === FREE || u.state === TANGLED || u.state === ROCKET) continue;
    const r = U.radius * (u.big ? U.bigScale : 1) + pad;
    const dx = u.x - x;
    const dz = u.z - z;
    if (dx * dx + dz * dz < r * r) return u.i;
  }
  return -1;
}

// HOT
export function nearestTangled(x, z, range) {
  let best = -1;
  let bestD = range * range;
  for (const u of pool) {
    if (u.state !== TANGLED) continue;
    const d2 = (u.x - x) ** 2 + (u.z - z) ** 2;
    if (d2 <= bestD) { bestD = d2; best = u.i; }
  }
  return best;
}

// Adds taps to unicorn i's struggle meter; true when it is tied (then it leaves the pool).
// HOT
export function addTaps(i, taps) {
  const u = pool[i];
  u.meter = Math.min(1, u.meter + taps * CONFIG.tie.tapFill);
  if (u.meter < 1) return false;
  resetFields(u);
  return true;
}

// HOT
export function drawUnicorns(alpha) {
  for (const u of pool) {
    const x = u.prevX + (u.x - u.prevX) * alpha;
    const z = u.prevZ + (u.z - u.prevZ) * alpha;
    const s = u.state === FREE ? 0 : u.big ? U.bigScale : 1;
    let dh = u.heading - u.prevHeading;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    tmpQ.setFromAxisAngle(UP, u.prevHeading + dh * alpha);
    // 4b: bloated is wider; the pop tell shakes it; the rocket arcs up.
    const w = u.bloat === FLAT ? s : s * TT.bloatWidth;
    const sx = (u.bloat === CORKED && u.cork <= TT.warnTime ? Math.sin(u.cork * 40) * TT.shake : 0) + (u.sonic > 0 ? Math.sin(u.sonic * 60) * SON.shake : 0);
    const y = u.state === ROCKET ? Math.sin(Math.PI * (1 - u.timer / TT.rocketTime)) * TT.rocketLift : 0;
    const step = s > 0 ? gaitStep(gait, u.i, x, z, u.big ? GAIT.unicornStride * U.bigScale : GAIT.unicornStride, GAIT.rate) : 0;
    bodies.setMatrixAt(u.i, dress(tmpM.compose(tmpP.set(x + sx, y, z), tmpQ, tmpS.set(w, s, w)), step, u.gene));
    // The tell box shows the "!" while alert, and as a small brass cork while corked.
    const ts = u.state === ALERT ? 1 : u.bloat === CORKED && u.state !== FREE ? 1 : 0;
    tells.setMatrixAt(u.i, tmpM.compose(tmpP.set(x + sx, (u.state === ALERT ? 2.6 : 1.2) * Math.max(s, 1) + y, z), tmpQ.identity(), tmpS.set(ts, ts, ts)));
    rings.setMatrixAt(u.i, tmpM.compose(tmpP.set(x, 0, z), tmpQ, tmpS.setScalar(ringScale(u, s))));
  }
  bodies.instanceMatrix.needsUpdate = true;
  tells.instanceMatrix.needsUpdate = true;
  rings.instanceMatrix.needsUpdate = true;
}

// The net ring shrinks as the tangle window runs out: the tell before a break-free.
function ringScale(u, s) {
  if (u.state === SLOWED) return 0.7 * s;
  if (u.state !== TANGLED) return 0;
  return (0.55 + 0.6 * (u.window / u.windowMax)) * s;
}

// Test hook only: makes unicorn i wary for secs.
export function setWary(i, secs) {
  pool[i].wary = secs;
}

// Read-only snapshot for tests (allocates; never called by the game).
// The traits of a wild unicorn spawning at x, z (3c: Glow only in the bog).
export function wildGeneAt(x, z) {
  const r = ringAt(x, z);
  return rollWildGene(r === RING_BOG ? 1 : r === RING_VOLCANO ? 2 : 0);
}

// Test hook only (4d): n natural spawn rolls at x,z under the current bait boost: colour counts
// and trait counts (allocates).
export function rollSpawnsForTest(n, x, z) {
  const colors = new Array(CONFIG.rarity.colors.length).fill(0);
  const traits = new Array(7).fill(0);
  const ring = ringAt(x, z);
  for (let k = 0; k < n; k++) {
    colors[pickColor(ring)]++;
    const g = baitGene(wildGeneAt(x, z));
    for (let b = 0; b < 7; b++) if (hasTrait(g, b)) traits[b]++;
  }
  return { colors, traits };
}

// Test hook (read-only, 3c): unicorn i's speed multiplier, tie drain, trail gap and jet gap
// multipliers, as its traits set them.
export function unicornRates(i) {
  const u = pool[i];
  return { speed: rarityMult(u), drain: tieDrain(u), trailGap: hasTrait(u.gene, SWIRL) ? CONFIG.breed.swirlGap : 1, jetGap: hasTrait(u.gene, FIZZ) ? CONFIG.breed.fizzJet : 1 };
}

export function unicornInfo() {
  return pool.filter((u) => u.state !== FREE).map((u) => ({ i: u.i, state: u.state, x: u.x, z: u.z, color: u.color, big: u.big, gene: u.gene, wary: u.wary, window: u.window, meter: u.meter, ring: u.ring, bait: u.bait, baitKind: u.baitKind, jetIn: u.jetIn, bloat: u.bloat, cork: u.cork, shakeTime: u.shakeTime, sonic: u.sonic }));
}

// Test hook: what each live unicorn's card shows, its walk step (0 standing) and trait marks (W1, W2).
export function cardsForTest() {
  const a = bodies.instanceMatrix.array;
  return pool.filter((u) => u.state !== FREE).map((u) => ({ i: u.i, x: u.x, z: u.z, state: u.state, gene: u.gene, step: a[u.i * 16 + 3], marks: a[u.i * 16 + 7] }));
}
