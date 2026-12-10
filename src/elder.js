// ===== ELDER =====
// The Elder Mega-Unicorn in Cake Volcano (batch 5b.2, GDD 14 items 195 to 203). One at a time:
// it appears 40 to 50 m along the ring when the player enters the volcano and leaves, with every
// crater, when the player leaves it (the reset). It wanders; with the player in sight it turns,
// closes to keepAway and never nearer, and blasts: every few seconds it locks where the player
// stands, shows a red ring of the true hit area for the full tell while it squats and shakes, then
// the blast knocks down a player inside the ring (the launch gas path), throws wild unicorns in it
// and stamps a crater (a circle collider, craters.js). Uncatchable until 5c: it is not in the wild
// unicorn pool, so nets pass through it, clamps and bait ignore it, the Toot Tap cannot reach it.
// 5c.1 (GDD 14 items 227 to 232): every few blasts a big one (longer tell, wider ring, bigger
// crater), after which it sits dazed; with the harness owned the action input clips it on within
// reach and the rodeo starts: bucks (buck.js) countered with the move stick tame it, missed ones cost
// balance pips, the last throws the rider off (a knockdown). A tamed Elder stands harmless until the
// player leaves the ring (leading it home is 5c.2).
// 5c.2 (GDD 14 items 233 to 238): a tamed Elder is led home 2 m behind the player (who walks,
// never runs); it is no longer reset when the player leaves the ring. A knockdown drops the lead
// (it stands until re-clipped within reach); a faint loses a led or dropped Elder. In the yard it
// walks to its spot beside the harvester and waits there (no hunger, no escape) until it is sent
// from the intake panel (harvester.js trySendElder). The tamed Elder is saved.
// Play time only; not saved. One box with its horn, one ring, one crater mesh; nothing created in play.
import { keepElder } from './book.js';
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { applyGas } from './hunt.js';
import { ringAt, RING_VOLCANO } from './world.js';
import { pool, FREE, blastThrow } from './unicorns.js';
import { craters, elderBody, clearCraters, addCrater, collideCraters, inCrater, inElder } from './craters.js';
import { patchX, patchZ, PATCHES } from './crops.js';
import { markEvent } from './perf.js';
import { shop } from './shop.js';
import { rodeo, resetRodeo } from './rodeo.js';
import { stepBuck, resetBuck, B_TELL, B_SHOVE, COUNTERED, MISSED } from './buck.js';
import { hunt } from './hunt.js';
import { inYard } from './yard.js';
import { EDGE } from './caverns.js';
import { makeGait, gaitStep, dress } from './gait.js';

const E = CONFIG.elder;
const H = CONFIG.harness;
const HON = H.enabled && E.enabled;
const W = CONFIG.world;
const U = CONFIG.unicorn;
const PR = CONFIG.player.radius;
const INNER = W.cavernRadius + E.bandClear;
const OUTER = W.volcanoRadius - E.bandClear;
const POSTS = CONFIG.posts.list;
export const IDLE = 0;
export const TELL = 1;
// 5c.1: sitting dazed after a big blast, being ridden, tamed.
export const DAZED = 2;
export const RODEO = 3;
// 5c.2: tamed and led, dropped (the lead let go), walking to the spot, waiting at the spot.
export const LED = 4;
export const DROPPED = 5;
export const TO_SPOT = 6;
export const SPOT = 7;
// Faints seen so far (a new one loses a led or dropped Elder).
let seenFaints = 0;
// big: the tell running is a big blast's. natural: blasts started by the Elder itself this visit
// (the big blast count); dazeLeft: seconds of daze left.
export const elder = {
  on: false, x: 0, z: 0, prevX: 0, prevZ: 0, heading: 0, prevHeading: 0, want: 0, wanderT: 0,
  seen: false, clock: 0, phase: IDLE, tellLeft: 0, told: 0, bx: 0, bz: 0,
  appeared: 0, resets: 0, blasts: 0, hits: 0, badBlasts: 0, thrown: 0, skipped: 0,
  big: false, natural: 0, dazeLeft: 0, bigs: 0, dazes: 0,
};
// What the body tint and the ring colour were last written for (written only on a change).
const look = { tame: false, ring: -1 };
let body = null;
let ring = null;
let pits = null;
let pitsShown = -1;
let pingEl = null;
const ping = { on: false, x: -1, y: -1 };
const PX = [];
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpQ2 = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpE = new THREE.Euler();
const tmpC = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
const tmpR = new THREE.Vector3();
const tmpQ3 = new THREE.Quaternion();
// Ring colours by use (5c.1): the blast tell, the harness reach while dazed, the buck side mark.
const RING_TELL = 0;
const RING_DAZE = 1;
const RING_BUCK = 2;
const gait = makeGait(1);
const RING_HEX = [CONFIG.colors.elderTell, CONFIG.colors.elderDaze, CONFIG.colors.elderBuck];
// Rodeo HUD: the tame bar and the balance pips, written only on a change.
let rodeoEl = null;
let saddle = null;
const rshown = { on: false, wins: -1, balance: -1, hook: false };
const WIDTHS = [];

export function makeElder(scene, mats, geos) {
  if (!E.enabled) return;
  body = one(scene, geos.elder, mats.sprite, 1, '#ffffff');
  // The rider on its back: the rancher's row of the race riders (row 0, the red of its colour).
  saddle = one(scene, geos.rider, mats.sprite, 1, '#000000');
  ring = one(scene, geos.netRing, mats.sprite, 1, CONFIG.colors.elderTell);
  pits = one(scene, geos.pit, mats.sprite, E.craters, CONFIG.colors.crater);
}

function one(scene, geo, mat, n, color) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.matrixAutoUpdate = false;
  // Over the whole world, not culling switched off (rule 35).
  m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), W.volcanoRadius + 20);
  const c = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    m.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    m.setColorAt(i, c);
  }
  m.visible = false;
  scene.add(m);
  return m;
}

// The edge ping (one element beside the track pings), wordless: a larger red mark.
export function makeElderHud(dom) {
  if (!E.enabled) return;
  for (let i = 0; i <= 4096; i++) PX.push(i + 'px');
  pingEl = document.createElement('span');
  pingEl.className = 'ping ping--elder is-hidden';
  dom.pings.appendChild(pingEl);
  if (!HON) return;
  for (let i = 0; i <= H.tame; i++) WIDTHS.push((i * 100) / H.tame + '%');
  rodeoEl = { bar: dom.rodeoBar, fill: dom.rodeoFill, pips: [dom.rodeoB0, dom.rodeoB1, dom.rodeoB2], act: dom.btnAct };
}

// save: the tamed Elder from the save (phase and place), or nothing.
export function resetElder(save) {
  leave();
  seenFaints = 0;
  loadTamed(save);
  elder.appeared = elder.resets = elder.blasts = elder.hits = elder.badBlasts = elder.thrown = elder.skipped = 0;
  elder.bigs = elder.dazes = 0;
  rodeo.clips = rodeo.throws = rodeo.tames = 0;
  rodeo.drops = rodeo.releads = rodeo.lost = rodeo.delivered = rodeo.sent = 0;
  rodeo.buck.countered = rodeo.buck.missed = rodeo.buck.bad = 0;
  craters.stamped = 0;
}

// HOT
function leave() {
  elder.on = false;
  elderBody.on = false;
  elder.phase = IDLE;
  elder.seen = false;
  elder.big = false;
  elder.natural = 0;
  resetRodeo();
  clearCraters();
}

// inp: the move stick (the rodeo reads it to counter bucks).
// HOT
export function stepElder(dt, pl, inp) {
  if (!E.enabled) return;
  const fainted = hunt.faints > seenFaints;
  seenFaints = hunt.faints;
  if (elder.on && elder.phase >= LED) {
    stepTamed(dt, pl, fainted);
    // Craters stay with the volcano visit, not with the tamed Elder.
    if (craters.live > 0 && ringAt(pl.x, pl.z) !== RING_VOLCANO) clearCraters();
    rodeo.leading = elder.on && elder.phase === LED;
    rodeo.ask = 0;
    rodeo.canClip = HON && elder.on && elder.phase === DROPPED && pl.down <= 0 && inReach(pl);
    return;
  }
  if (ringAt(pl.x, pl.z) !== RING_VOLCANO) {
    if (elder.on || craters.live > 0) {
      leave();
      elder.resets++;
    }
    return;
  }
  if (!elder.on) appear(pl);
  if (elder.phase === RODEO) stepRide(dt, pl, inp);
  else if (elder.phase === DAZED) stepDaze(dt, pl);
  else {
    moveElder(dt, pl);
    stepBlast(dt, pl);
  }
  // A blast or a throw that fainted the player (back to the barn) ends the visit in the same step.
  if (ringAt(pl.x, pl.z) !== RING_VOLCANO) {
    leave();
    elder.resets++;
  }
  rodeo.ask = 0;
  rodeo.canClip = HON && elder.on && elder.phase === DAZED && shop.harness === 1 && pl.down <= 0 && inReach(pl);
}

// HOT
function inReach(pl) {
  const dx = pl.x - elder.x;
  const dz = pl.z - elder.z;
  const r = E.radius + H.reach;
  return dx * dx + dz * dz <= r * r;
}

// Standing still (dazed, ridden, tamed): the interpolation points follow.
// HOT
function stand() {
  elder.prevX = elder.x;
  elder.prevZ = elder.z;
  elder.prevHeading = elder.heading;
}

// Dazed after a big blast: it sits still; the harness clips on from within reach (an action press
// while canClip was set); the daze running out puts it back to blasting.
// HOT
function stepDaze(dt, pl) {
  stand();
  if (rodeo.ask > 0 && rodeo.canClip) {
    startRide(pl);
    return;
  }
  elder.dazeLeft -= dt;
  if (elder.dazeLeft > 1e-9) return;
  elder.dazeLeft = 0;
  elder.phase = IDLE;
  elder.clock = E.gapMin + Math.random() * (E.gapMax - E.gapMin);
}

// HOT
function startRide(pl) {
  elder.phase = RODEO;
  rodeo.riding = true;
  rodeo.balance = H.balance;
  rodeo.wins = 0;
  rodeo.slide = 0;
  rodeo.slideT = 0;
  rodeo.clips++;
  // Shoves run sideways on the screen (world x).
  rodeo.buck.ax = 1;
  rodeo.buck.az = 0;
  resetBuck(rodeo.buck, H.gapMin);
  // The rider sits on it: its body circle is off while ridden.
  elderBody.on = false;
  markEvent('rodeo');
  pin(pl);
}

// The ride: the buck clock against the move stick; a countered buck counts toward the tame, a
// missed one costs a balance pip and slides the rider; the last pip throws them off.
// HOT
function stepRide(dt, pl, inp) {
  stand();
  const b = rodeo.buck;
  const r = stepBuck(b, dt, inp.moveX, inp.moveZ, H);
  rodeo.slideT = Math.max(0, rodeo.slideT - dt);
  if (rodeo.slideT === 0) rodeo.slide = 0;
  if (r === COUNTERED) {
    rodeo.wins++;
    if (rodeo.wins >= H.tame) {
      tame(pl);
      return;
    }
  } else if (r === MISSED) {
    rodeo.balance--;
    rodeo.slide = b.side * H.slide;
    rodeo.slideT = H.slideTime;
    if (rodeo.balance <= 0) {
      throwOff(pl);
      return;
    }
  }
  pin(pl);
}

// The rider on the Elder's back (plus a slide after a missed buck), not moving by themselves.
// HOT
function pin(pl) {
  pl.x = elder.x + rodeo.slide * rodeo.buck.ax;
  pl.z = elder.z + rodeo.slide * rodeo.buck.az;
  pl.vx = 0;
  pl.vz = 0;
  pl.running = false;
}

// Thrown off: a knockdown (a pip used; the last one faints) thrown toward the last shove's side;
// the Elder is back to blasting with a full gap.
// HOT
function throwOff(pl) {
  endRide();
  elder.phase = IDLE;
  elder.clock = E.gapMin + Math.random() * (E.gapMax - E.gapMin);
  rodeo.throws++;
  const b = rodeo.buck;
  // Off its side: the rider starts just outside its body circle on the shove side (never left
  // inside it for the step of the throw), then is launched that way.
  const off = E.radius + PR + 0.01;
  pl.x = elder.x + b.side * b.ax * off;
  pl.z = elder.z + b.side * b.az * off;
  pl.prevX = pl.x;
  pl.prevZ = pl.z;
  collideCraters(pl, PR);
  applyGas(0, pl, pl.x - b.side * b.ax, pl.z - b.side * b.az);
}

// Tamed: the rider steps down beside it and leads it from now on (5c.2).
// HOT
function tame(pl) {
  endRide();
  elder.phase = LED;
  rodeo.leading = true;
  rodeo.dirty = true;
  rodeo.tames++;
  // 5d: a tame keeps the Elder in the trait book.
  keepElder();
  pl.x = elder.x - (E.radius + PR + 0.2);
  pl.z = elder.z;
  pl.prevX = pl.x;
  pl.prevZ = pl.z;
  collideCraters(pl, PR);
}

// HOT
function endRide() {
  rodeo.riding = false;
  rodeo.slide = 0;
  rodeo.slideT = 0;
  elderBody.on = true;
  elderBody.x = elder.x;
  elderBody.z = elder.z;
}

// A tamed Elder, anywhere in the world (5c.2).
// HOT
function stepTamed(dt, pl, fainted) {
  const p = elder.phase;
  if (fainted && (p === LED || p === DROPPED)) {
    lose();
    return;
  }
  if (p === LED) {
    if (pl.down > 0) {
      drop();
      return;
    }
    follow(dt, pl);
    if (inYard(elder.x, elder.z)) toSpot();
  } else if (p === DROPPED) {
    stand();
    if (inYard(elder.x, elder.z)) toSpot();
    else if (rodeo.ask > 0 && rodeo.canClip) {
      elder.phase = LED;
      rodeo.releads++;
      rodeo.dirty = true;
    }
  } else if (p === TO_SPOT) walkToSpot(dt);
  else {
    stand();
    // Sent from the intake panel: it rides the conveyor now (harvester.js), so it is gone here.
    if (!rodeo.atSpot) gone();
  }
}

// On the lead: it walks after the player, its body keeping leadGap from theirs, never faster
// than leadSpeed. It walks through props and walls (as the workers do); craters do not stop it.
// HOT
function follow(dt, pl) {
  stand();
  const dx = pl.x - elder.x;
  const dz = pl.z - elder.z;
  const d = Math.hypot(dx, dz);
  const keep = E.radius + PR + H.leadGap;
  if (d <= keep || d < 1e-6) return;
  const step = Math.min(H.leadSpeed * dt, d - keep);
  elder.x += (dx / d) * step;
  elder.z += (dz / d) * step;
  elder.heading = Math.atan2(dx, dz);
  bodyAt();
}

// HOT
function walkToSpot(dt) {
  stand();
  const dx = H.spotX - elder.x;
  const dz = H.spotZ - elder.z;
  const d = Math.hypot(dx, dz);
  const step = H.spotSpeed * dt;
  if (d <= step) {
    elder.x = H.spotX;
    elder.z = H.spotZ;
    elder.phase = SPOT;
    rodeo.atSpot = true;
    rodeo.delivered++;
    rodeo.version++;
    rodeo.dirty = true;
  } else {
    elder.x += (dx / d) * step;
    elder.z += (dz / d) * step;
    elder.heading = Math.atan2(dx, dz);
  }
  bodyAt();
}

// HOT
function bodyAt() {
  elderBody.x = elder.x;
  elderBody.z = elder.z;
}

// A knockdown let go of the lead: it stands where it is.
// HOT
function drop() {
  stand();
  elder.phase = DROPPED;
  rodeo.drops++;
  rodeo.dirty = true;
}

// In the yard (led or dropped): it walks to its spot; the lead is let go.
// HOT
function toSpot() {
  elder.phase = TO_SPOT;
  rodeo.dirty = true;
}

// A faint lost it: a new wild Elder appears on the next volcano visit.
// HOT
function lose() {
  rodeo.lost++;
  gone();
}

// HOT
function gone() {
  elder.on = false;
  elderBody.on = false;
  elder.phase = IDLE;
  rodeo.leading = false;
  rodeo.atSpot = false;
  rodeo.version++;
  rodeo.dirty = true;
}

// The tamed Elder as saved (null when there is none).
export function elderSave() {
  if (!E.enabled || !elder.on || elder.phase < LED) return null;
  return { phase: elder.phase, x: elder.x, z: elder.z };
}

// A saved tamed Elder: phase LED to SPOT and a place inside the world; anything else is none.
function loadTamed(s) {
  if (!HON || !s || typeof s !== 'object') return;
  const p = s.phase;
  if (!(p === LED || p === DROPPED || p === TO_SPOT || p === SPOT)) return;
  if (!Number.isFinite(s.x) || !Number.isFinite(s.z) || Math.hypot(s.x, s.z) > EDGE) return;
  elder.on = true;
  elder.phase = p;
  elder.x = elder.prevX = p === SPOT ? H.spotX : s.x;
  elder.z = elder.prevZ = p === SPOT ? H.spotZ : s.z;
  elder.heading = elder.prevHeading = 0;
  elderBody.on = true;
  bodyAt();
  rodeo.leading = p === LED;
  rodeo.atSpot = p === SPOT;
  rodeo.version++;
}

// 40 to 50 m from the player along the ring (at the player's distance from the barn, kept inside the band).
// HOT
function appear(pl) {
  const r = Math.min(OUTER, Math.max(INNER, Math.hypot(pl.x, pl.z)));
  const arc = E.appearMin + Math.random() * (E.appearMax - E.appearMin);
  const a = Math.atan2(pl.z, pl.x) + (Math.random() < 0.5 ? -1 : 1) * (arc / r);
  elder.x = elder.prevX = Math.cos(a) * r;
  elder.z = elder.prevZ = Math.sin(a) * r;
  elder.heading = elder.prevHeading = elder.want = Math.random() * Math.PI * 2;
  elder.wanderT = 0;
  elder.seen = false;
  elder.phase = IDLE;
  elder.big = false;
  elder.natural = 0;
  elder.on = true;
  elderBody.on = true;
  elderBody.x = elder.x;
  elderBody.z = elder.z;
  elder.appeared++;
  markEvent('elder');
}

// Wander, or with the player in sight turn to them and close to keepAway (never nearer). It
// stands still through a blast tell. Craters do not stop it (it stamps them).
// HOT
function moveElder(dt, pl) {
  elder.prevX = elder.x;
  elder.prevZ = elder.z;
  elder.prevHeading = elder.heading;
  const dx = pl.x - elder.x;
  const dz = pl.z - elder.z;
  const d = Math.hypot(dx, dz);
  let step = E.walk * dt;
  if (d <= E.seeRange && d > 1e-6) {
    elder.want = Math.atan2(dx, dz);
    step = Math.min(step, Math.max(0, d - E.keepAway));
  } else wanderHeading(dt);
  turn(dt);
  if (elder.phase === TELL) step = 0;
  if (d <= E.seeRange && d > 1e-6) {
    elder.x += (dx / d) * step;
    elder.z += (dz / d) * step;
  } else {
    elder.x += Math.sin(elder.heading) * step;
    elder.z += Math.cos(elder.heading) * step;
  }
  const r = Math.hypot(elder.x, elder.z);
  const k = r > OUTER ? OUTER / r : r < INNER ? INNER / r : 1;
  elder.x *= k;
  elder.z *= k;
  elderBody.x = elder.x;
  elderBody.z = elder.z;
}

// HOT
function wanderHeading(dt) {
  elder.wanderT -= dt;
  const r = Math.hypot(elder.x, elder.z);
  // Near the band's edges it heads back in (outward near the inner edge, inward near the outer).
  if (r < INNER + 2) elder.want = Math.atan2(elder.x, elder.z);
  else if (r > OUTER - 2) elder.want = Math.atan2(-elder.x, -elder.z);
  else if (elder.wanderT <= 0) elder.want = Math.random() * Math.PI * 2;
  if (elder.wanderT <= 0) elder.wanderT = E.wanderMin + Math.random() * (E.wanderMax - E.wanderMin);
}

// HOT
function turn(dt) {
  let diff = elder.want - elder.heading;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  const max = E.turnRate * dt;
  elder.heading += Math.max(-max, Math.min(max, diff));
}

// The blast clock runs only while the player is in sight; the first tell no sooner than
// firstBlast after it first sees them. A tell in progress always finishes.
// HOT
function stepBlast(dt, pl) {
  if (elder.phase === TELL) {
    elder.told += dt;
    elder.tellLeft -= dt;
    if (elder.tellLeft <= 1e-9) blast(pl);
    return;
  }
  const dx = pl.x - elder.x;
  const dz = pl.z - elder.z;
  if (dx * dx + dz * dz > E.seeRange * E.seeRange) return;
  if (!elder.seen) {
    elder.seen = true;
    elder.clock = E.firstBlast;
  }
  elder.clock -= dt;
  if (elder.clock > 0) return;
  elder.natural++;
  const big = isBig(elder.natural);
  startTell(pl.x, pl.z, big ? H.bigTell : E.tell, big);
}

// The n-th blast of a visit is big: the bigFirst-th, then every bigEvery-th after it.
// HOT
function isBig(n) {
  return HON && n >= H.bigFirst && (n - H.bigFirst) % H.bigEvery === 0;
}

// HOT
function startTell(x, z, secs, big) {
  elder.phase = TELL;
  elder.big = big;
  elder.bx = x;
  elder.bz = z;
  elder.tellLeft = secs;
  elder.told = 0;
}

// The blast: a player inside the ring (not already down) is knocked down, thrown from the centre
// (from the Elder's side if they stand on the centre); the earmuffs and the suit do not help.
// HOT
function blast(pl) {
  const big = elder.big;
  elder.big = false;
  elder.phase = IDLE;
  elder.clock = E.gapMin + Math.random() * (E.gapMax - E.gapMin);
  elder.blasts++;
  markEvent('blast');
  const radius = big ? H.bigRadius : E.blastRadius;
  const dx = pl.x - elder.bx;
  const dz = pl.z - elder.bz;
  const d2 = dx * dx + dz * dz;
  if (pl.down <= 0 && d2 <= radius * radius) {
    if (elder.told < (big ? H.bigTell : E.tell) - 1e-6) elder.badBlasts++;
    elder.hits++;
    const near = d2 < 0.0025;
    applyGas(0, pl, near ? elder.x : elder.bx, near ? elder.z : elder.bz);
  }
  elder.thrown += blastThrow(elder.bx, elder.bz, radius);
  stampCrater(pl, big ? H.bigCrater : E.craterRadius);
  if (!big) return;
  // After a big blast it sits dazed (the harness window), unless that blast fainted the player.
  elder.bigs++;
  elder.dazes++;
  elder.phase = DAZED;
  elder.dazeLeft = H.daze;
}

// A crater at the blast centre, unless it would come within craterClear of a post or a wild
// patch (the blast still hit). Bodies inside it are pushed out at once.
// HOT
function stampCrater(pl, radius) {
  const min = radius + E.craterClear;
  for (let i = 0; i < POSTS.length; i += 2) {
    if (Math.hypot(POSTS[i] - elder.bx, POSTS[i + 1] - elder.bz) < min) {
      elder.skipped++;
      return;
    }
  }
  for (let i = 0; i < PATCHES; i++) {
    if (Math.hypot(patchX(i) - elder.bx, patchZ(i) - elder.bz) < min) {
      elder.skipped++;
      return;
    }
  }
  addCrater(elder.bx, elder.bz, radius);
  collideCraters(pl, PR);
  for (const u of pool) if (u.state !== FREE) collideCraters(u, U.radius * (u.big ? U.bigScale : 1));
}

// HOT
export function drawElder(alpha) {
  if (!body) return;
  body.visible = elder.on;
  const use = ringUse();
  ring.visible = use >= 0;
  saddle.visible = elder.on && elder.phase === RODEO;
  drawPits();
  if (!elder.on) return;
  drawLook(use);
  const telling = elder.phase === TELL;
  const dazed = elder.phase === DAZED;
  const b = rodeo.buck;
  const leaning = elder.phase === RODEO && b.phase === B_TELL;
  const shake = telling ? Math.sin(elder.told * 70) * E.shake : 0;
  tmpP.set(elder.prevX + (elder.x - elder.prevX) * alpha + shake, 0, elder.prevZ + (elder.z - elder.prevZ) * alpha);
  // The box faces -Z; turn it to face its heading. During a buck tell it leans toward the side
  // it will shove to (a roll about the view axis, so it reads from above as a tilt that way).
  if (leaning) tmpQ.setFromEuler(tmpE.set(0, 0, -b.side * H.lean)).multiply(tmpQ2.setFromAxisAngle(UP, elder.heading + Math.PI));
  else tmpQ.setFromAxisAngle(UP, elder.heading + Math.PI);
  const sy = telling || dazed ? E.scale * E.squat : E.scale;
  tmpS.set(E.scale, sy, E.scale);
  // W1: a slow bob as it walks (it is too large to draw four times).
  const step = gaitStep(gait, 0, tmpP.x - shake, tmpP.z, CONFIG.walk.elderStride, CONFIG.walk.elderRate);
  body.setMatrixAt(0, dress(tmpM.compose(tmpP, tmpQ, tmpS), step, 0));
  body.instanceMatrix.needsUpdate = true;
  if (saddle.visible) {
    // Up its side and leaning with it; the slide of a missed buck carries the rider over.
    const behind = Math.cos(elder.heading) > 0.92;
    tmpR.set(Math.sin(elder.heading) * H.saddleAhead, behind ? H.saddleFront : H.saddle, 0).applyQuaternion(tmpQ3.setFromEuler(tmpE.set(0, 0, leaning ? -b.side * H.lean : 0)));
    tmpP.x += tmpR.x + rodeo.slide * b.ax;
    tmpP.y = tmpR.y;
    tmpP.z += behind ? -0.3 : 0.05;
    saddle.setMatrixAt(0, tmpM.compose(tmpP, tmpQ, tmpS.set(1, 1, 1)));
    saddle.instanceMatrix.needsUpdate = true;
  }
  if (use === RING_TELL) {
    const r = elder.big ? H.bigRadius : E.blastRadius;
    ring.setMatrixAt(0, tmpM.makeScale(r, 1, r).setPosition(elder.bx, 0.07, elder.bz));
  } else if (use === RING_DAZE) {
    // The harness reach: round a dazed Elder, or a tamed one whose lead was dropped (5c.2).
    const r = E.radius + H.reach;
    ring.setMatrixAt(0, tmpM.makeScale(r, 1, r).setPosition(elder.x, 0.07, elder.z));
  } else if (use === RING_BUCK) {
    const r = H.markRadius;
    ring.setMatrixAt(0, tmpM.makeScale(r, 1, r).setPosition(elder.x + b.side * b.ax * H.markOff, 0.07, elder.z + b.side * b.az * H.markOff));
  } else return;
  ring.instanceMatrix.needsUpdate = true;
}

// What the one ring shows now: the blast tell, the harness reach while dazed, the buck side mark
// during a buck tell, or nothing (-1).
// HOT
function ringUse() {
  if (!elder.on) return -1;
  if (elder.phase === TELL) return RING_TELL;
  if (elder.phase === DAZED || elder.phase === DROPPED) return RING_DAZE;
  if (elder.phase === RODEO && rodeo.buck.phase === B_TELL) return RING_BUCK;
  return -1;
}

// The ring's colour and the tamed tint, written only when they change.
// HOT
function drawLook(use) {
  if (use >= 0 && use !== look.ring) {
    look.ring = use;
    ring.setColorAt(0, tmpC.set(RING_HEX[use]));
    ring.instanceColor.needsUpdate = true;
  }
  const tamed = elder.phase >= LED;
  if (tamed === look.tame) return;
  look.tame = tamed;
  body.setColorAt(0, tmpC.set(tamed ? CONFIG.colors.elderTame : '#ffffff'));
  body.instanceColor.needsUpdate = true;
}

// Craters are written only when one is stamped or they are cleared.
// HOT
function drawPits() {
  const v = craters.live === 0 ? -1 : craters.stamped;
  if (v === pitsShown) return;
  pitsShown = v;
  pits.visible = craters.live > 0;
  for (let k = 0; k < E.craters; k++) {
    const s = craters.r[k];
    if (craters.on[k] === 0) tmpM.makeScale(0, 0, 0);
    else tmpM.makeScale(s, 1, s).setPosition(craters.x[k], 0.01, craters.z[k]);
    pits.setMatrixAt(k, tmpM);
  }
  pits.instanceMatrix.needsUpdate = true;
}

// The edge ping: while the Elder is off screen within pingRange of the camera centre (the player).
// HOT
export function drawElderHud(cam, w, h) {
  if (!pingEl) return;
  if (rodeoEl) drawRodeoHud();
  let on = elder.on;
  let nx = 0;
  let ny = 0;
  let m = 0;
  if (on) {
    const dx = elder.x - cam.position.x;
    const dz = elder.z - cam.position.z;
    nx = dx / cam.right;
    ny = dz / cam.top;
    m = Math.max(Math.abs(nx), Math.abs(ny));
    on = m > 1 && dx * dx + dz * dz <= E.pingRange * E.pingRange;
  }
  if (on !== ping.on) {
    ping.on = on;
    pingEl.classList.toggle('is-hidden', !on);
  }
  if (!on) return;
  const inset = CONFIG.ping.inset;
  const x = Math.round(Math.min(w - inset, Math.max(inset, ((nx / m) * 0.5 + 0.5) * w)));
  const y = Math.round(Math.min(h - inset, Math.max(inset, ((ny / m) * 0.5 + 0.5) * h)));
  if (x !== ping.x) {
    ping.x = x;
    pingEl.style.setProperty('--x', PX[Math.min(4096, x)]);
  }
  if (y !== ping.y) {
    ping.y = y;
    pingEl.style.setProperty('--y', PX[Math.min(4096, y)]);
  }
}

// The rodeo bar (tame progress) and balance pips while riding; the action button's hook shape
// while the harness can clip on. Written only on a change.
// HOT
function drawRodeoHud() {
  const hook = rodeo.canClip;
  if (hook !== rshown.hook) {
    rshown.hook = hook;
    rodeoEl.act.classList.toggle('is-hook', hook);
  }
  const on = rodeo.riding;
  if (on !== rshown.on) {
    rshown.on = on;
    rodeoEl.bar.classList.toggle('is-hidden', !on);
  }
  if (!on) return;
  const wins = Math.min(H.tame, rodeo.wins);
  if (wins !== rshown.wins) {
    rshown.wins = wins;
    rodeoEl.fill.style.setProperty('--w', WIDTHS[wins]);
  }
  if (rodeo.balance === rshown.balance) return;
  rshown.balance = rodeo.balance;
  for (let i = 0; i < rodeoEl.pips.length; i++) rodeoEl.pips[i].classList.toggle('is-off', i >= rodeo.balance);
}

// Always-true rules (test runs): no blast hit without its full tell; the Elder and craters exist
// only while the player is in the volcano; the Elder inside its band; no player centre inside a
// crater or the Elder, no wild unicorn inside a crater. Allocates only on a failure.
export function checkElder(violations, pl) {
  if (!E.enabled) return;
  if (elder.badBlasts > 0) violations.push('elder blast hit without a full tell: ' + elder.badBlasts);
  const inRing = ringAt(pl.x, pl.z) === RING_VOLCANO;
  const tamed = elder.on && elder.phase >= LED;
  if (!tamed && elder.on !== inRing) violations.push('elder on ' + elder.on + ' with the player in the volcano ' + inRing);
  if (craters.live > 0 && !inRing) violations.push('craters with the player out of the volcano: ' + craters.live);
  if (craters.live > 0 && !elder.on) violations.push('craters without the elder: ' + craters.live);
  if (rodeo.leading !== (tamed && elder.phase === LED)) violations.push('leading ' + rodeo.leading + ' in elder phase ' + elder.phase);
  if (rodeo.atSpot !== (tamed && elder.phase === SPOT)) violations.push('at spot ' + rodeo.atSpot + ' in elder phase ' + elder.phase);
  if (rodeo.buck.bad > 0) violations.push('rodeo buck missed without a full tell: ' + rodeo.buck.bad);
  if (rodeo.riding !== (elder.on && elder.phase === RODEO)) violations.push('riding ' + rodeo.riding + ' in elder phase ' + elder.phase);
  if (rodeo.canClip && !(shop.harness === 1 && (elder.phase === DAZED || elder.phase === DROPPED) && inReach(pl))) violations.push('harness could clip on outside a daze or a dropped lead, reach or without the harness');
  if (!elder.on) return;
  const r = Math.hypot(elder.x, elder.z);
  if (!tamed && (r < INNER - 0.01 || r > OUTER + 0.01)) violations.push('elder out of its band ' + r.toFixed(2));
  if (rodeo.riding) {
    // The rider is on its back (within the slide), its body circle off.
    if (Math.hypot(pl.x - elder.x, pl.z - elder.z) > H.slide + 0.01 || elderBody.on) violations.push('rider not on the elder');
  } else if (inCrater(pl.x, pl.z, PR, 0.1) || inElder(pl.x, pl.z, PR, 0.1)) violations.push('player inside a crater or the elder at ' + pl.x.toFixed(2) + ',' + pl.z.toFixed(2));
  for (const u of pool) {
    if (u.state !== FREE && inCrater(u.x, u.z, U.radius * (u.big ? U.bigScale : 1), 0.1)) violations.push('unicorn ' + u.i + ' inside a crater');
  }
}

// Test hooks only (allocate): the Elder and craters, a placed Elder, the blast clock, a blast tell
// at a spot, and a planted short tell (the monitor must fire).
export function elderInfo() {
  const list = [];
  for (let k = 0; k < E.craters; k++) if (craters.on[k] === 1) list.push({ k, x: craters.x[k], z: craters.z[k], r: craters.r[k] });
  const rd = { ...rodeo, buck: { ...rodeo.buck } };
  const hud = rodeoEl ? { barShown: !rodeoEl.bar.classList.contains('is-hidden'), fill: rodeoEl.fill.style.getPropertyValue('--w'), pipsOn: rodeoEl.pips.filter((p) => !p.classList.contains('is-off')).length, hook: rodeoEl.act.classList.contains('is-hook') } : null;
  return { ...elder, craters: list, live: craters.live, stamped: craters.stamped, bodyOn: elderBody.on, ringShown: !!(ring && ring.visible), ringUse: ringUse(), bodyShown: !!(body && body.visible), pitsShown: !!(pits && pits.visible), saddleShown: !!(saddle && saddle.visible), pingShown: ping.on, rodeo: rd, hud, tinted: look.tame };
}

export function placeElderForTest(x, z) {
  if (!elder.on) return false;
  elder.x = elder.prevX = elderBody.x = x;
  elder.z = elder.prevZ = elderBody.z = z;
  return true;
}

export function setElderClockForTest(secs) {
  elder.seen = true;
  elder.clock = secs;
}

export function blastAtForTest(x, z, big) {
  if (!elder.on || elder.phase >= LED) return false;
  startTell(x, z, big ? H.bigTell : E.tell, !!big);
  return true;
}

export function breakElderForTest(x, z) {
  if (!elder.on) return false;
  startTell(x, z, 0.1, false);
  return true;
}

// 5c.1 test hooks: the Elder's natural blast count (the next tell is the count + 1), and a planted
// short buck tell (the monitor must fire on a missed buck).
export function setNaturalForTest(n) {
  elder.natural = n;
}

// 5c.2: a tamed Elder placed at x, z in a phase (LED by default), as a tame would leave it.
// Craters of the visit are kept (a tame keeps them too).
export function tameForTest(x, z, phase) {
  elder.on = false;
  elder.phase = IDLE;
  resetRodeo();
  loadTamed({ phase: phase || LED, x, z });
  return elder.on;
}

// A planted fault: the spot flag set while the Elder is not at its spot (the monitor must fire).
export function breakLeadForTest() {
  rodeo.atSpot = true;
}

export function breakBuckForTest() {
  if (elder.phase !== RODEO) return false;
  const b = rodeo.buck;
  b.phase = B_SHOVE;
  b.t = H.shove;
  b.held = 0;
  b.told = 0.1;
  return true;
}
