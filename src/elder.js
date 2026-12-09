// ===== ELDER =====
// The Elder Mega-Unicorn in Cake Volcano (batch 5b.2, GDD 14 items 195 to 203). One at a time:
// it appears 40 to 50 m along the ring when the player enters the volcano and leaves, with every
// crater, when the player leaves it (the reset). It wanders; with the player in sight it turns,
// closes to keepAway and never nearer, and blasts: every few seconds it locks where the player
// stands, shows a red ring of the true hit area for the full tell while it squats and shakes, then
// the blast knocks down a player inside the ring (the launch gas path), throws wild unicorns in it
// and stamps a crater (a circle collider, craters.js). Uncatchable until 5c: it is not in the wild
// unicorn pool, so nets pass through it, clamps and bait ignore it, the Toot Tap cannot reach it.
// Play time only; not saved. One box with its horn, one ring, one crater mesh; nothing created in play.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { applyGas } from './hunt.js';
import { ringAt, RING_VOLCANO } from './world.js';
import { pool, FREE, blastThrow } from './unicorns.js';
import { craters, elderBody, clearCraters, addCrater, collideCraters, inCrater, inElder } from './craters.js';
import { patchX, patchZ, PATCHES } from './crops.js';
import { markEvent } from './perf.js';

const E = CONFIG.elder;
const W = CONFIG.world;
const U = CONFIG.unicorn;
const PR = CONFIG.player.radius;
const INNER = W.cavernRadius + E.bandClear;
const OUTER = W.volcanoRadius - E.bandClear;
const POSTS = CONFIG.posts.list;
export const IDLE = 0;
export const TELL = 1;
export const elder = {
  on: false, x: 0, z: 0, prevX: 0, prevZ: 0, heading: 0, prevHeading: 0, want: 0, wanderT: 0,
  seen: false, clock: 0, phase: IDLE, tellLeft: 0, told: 0, bx: 0, bz: 0,
  appeared: 0, resets: 0, blasts: 0, hits: 0, badBlasts: 0, thrown: 0, skipped: 0,
};
let body = null;
let ring = null;
let pits = null;
let pitsShown = -1;
let pingEl = null;
const ping = { on: false, x: -1, y: -1 };
const PX = [];
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export function makeElder(scene, mats, geos) {
  if (!E.enabled) return;
  body = one(scene, geos.elder, mats.prop, 1, '#ffffff');
  ring = one(scene, geos.netRing, mats.prop, 1, CONFIG.colors.elderTell);
  pits = one(scene, geos.pit, mats.prop, E.craters, CONFIG.colors.crater);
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
}

export function resetElder() {
  leave();
  elder.appeared = elder.resets = elder.blasts = elder.hits = elder.badBlasts = elder.thrown = elder.skipped = 0;
  craters.stamped = 0;
}

// HOT
function leave() {
  elder.on = false;
  elderBody.on = false;
  elder.phase = IDLE;
  elder.seen = false;
  clearCraters();
}

// HOT
export function stepElder(dt, pl) {
  if (!E.enabled) return;
  if (ringAt(pl.x, pl.z) !== RING_VOLCANO) {
    if (elder.on || craters.live > 0) {
      leave();
      elder.resets++;
    }
    return;
  }
  if (!elder.on) appear(pl);
  moveElder(dt, pl);
  stepBlast(dt, pl);
  // A blast that fainted the player (back to the barn) ends the visit in the same step.
  if (ringAt(pl.x, pl.z) !== RING_VOLCANO) {
    leave();
    elder.resets++;
  }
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
  startTell(pl.x, pl.z, E.tell);
}

// HOT
function startTell(x, z, secs) {
  elder.phase = TELL;
  elder.bx = x;
  elder.bz = z;
  elder.tellLeft = secs;
  elder.told = 0;
}

// The blast: a player inside the ring (not already down) is knocked down, thrown from the centre
// (from the Elder's side if they stand on the centre); the earmuffs and the suit do not help.
// HOT
function blast(pl) {
  elder.phase = IDLE;
  elder.clock = E.gapMin + Math.random() * (E.gapMax - E.gapMin);
  elder.blasts++;
  markEvent('blast');
  const dx = pl.x - elder.bx;
  const dz = pl.z - elder.bz;
  const d2 = dx * dx + dz * dz;
  if (pl.down <= 0 && d2 <= E.blastRadius * E.blastRadius) {
    if (elder.told < E.tell - 1e-6) elder.badBlasts++;
    elder.hits++;
    const near = d2 < 0.0025;
    applyGas(0, pl, near ? elder.x : elder.bx, near ? elder.z : elder.bz);
  }
  elder.thrown += blastThrow(elder.bx, elder.bz, E.blastRadius);
  stampCrater(pl);
}

// A crater at the blast centre, unless it would come within craterClear of a post or a wild
// patch (the blast still hit). Bodies inside it are pushed out at once.
// HOT
function stampCrater(pl) {
  const min = E.craterRadius + E.craterClear;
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
  addCrater(elder.bx, elder.bz);
  collideCraters(pl, PR);
  for (const u of pool) if (u.state !== FREE) collideCraters(u, U.radius * (u.big ? U.bigScale : 1));
}

// HOT
export function drawElder(alpha) {
  if (!body) return;
  body.visible = elder.on;
  ring.visible = elder.on && elder.phase === TELL;
  drawPits();
  if (!elder.on) return;
  const telling = elder.phase === TELL;
  const shake = telling ? Math.sin(elder.told * 70) * E.shake : 0;
  tmpP.set(elder.prevX + (elder.x - elder.prevX) * alpha + shake, 0, elder.prevZ + (elder.z - elder.prevZ) * alpha);
  // The box faces -Z; turn it to face its heading.
  tmpQ.setFromAxisAngle(UP, elder.heading + Math.PI);
  tmpS.set(E.scale, telling ? E.scale * E.squat : E.scale, E.scale);
  body.setMatrixAt(0, tmpM.compose(tmpP, tmpQ, tmpS));
  body.instanceMatrix.needsUpdate = true;
  if (!telling) return;
  ring.setMatrixAt(0, tmpM.makeScale(E.blastRadius, 1, E.blastRadius).setPosition(elder.bx, 0.07, elder.bz));
  ring.instanceMatrix.needsUpdate = true;
}

// Craters are written only when one is stamped or they are cleared.
// HOT
function drawPits() {
  const v = craters.live === 0 ? -1 : craters.stamped;
  if (v === pitsShown) return;
  pitsShown = v;
  pits.visible = craters.live > 0;
  const s = E.craterRadius;
  for (let k = 0; k < E.craters; k++) {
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

// Always-true rules (test runs): no blast hit without its full tell; the Elder and craters exist
// only while the player is in the volcano; the Elder inside its band; no player centre inside a
// crater or the Elder, no wild unicorn inside a crater. Allocates only on a failure.
export function checkElder(violations, pl) {
  if (!E.enabled) return;
  if (elder.badBlasts > 0) violations.push('elder blast hit without a full tell: ' + elder.badBlasts);
  const inRing = ringAt(pl.x, pl.z) === RING_VOLCANO;
  if (elder.on !== inRing) violations.push('elder on ' + elder.on + ' with the player in the volcano ' + inRing);
  if (craters.live > 0 && !elder.on) violations.push('craters without the elder: ' + craters.live);
  if (!elder.on) return;
  const r = Math.hypot(elder.x, elder.z);
  if (r < INNER - 0.01 || r > OUTER + 0.01) violations.push('elder out of its band ' + r.toFixed(2));
  if (inCrater(pl.x, pl.z, PR, 0.1) || inElder(pl.x, pl.z, PR, 0.1)) violations.push('player inside a crater or the elder at ' + pl.x.toFixed(2) + ',' + pl.z.toFixed(2));
  for (const u of pool) {
    if (u.state !== FREE && inCrater(u.x, u.z, U.radius * (u.big ? U.bigScale : 1), 0.1)) violations.push('unicorn ' + u.i + ' inside a crater');
  }
}

// Test hooks only (allocate): the Elder and craters, a placed Elder, the blast clock, a blast tell
// at a spot, and a planted short tell (the monitor must fire).
export function elderInfo() {
  const list = [];
  for (let k = 0; k < E.craters; k++) if (craters.on[k] === 1) list.push({ k, x: craters.x[k], z: craters.z[k] });
  return { ...elder, craters: list, live: craters.live, stamped: craters.stamped, bodyOn: elderBody.on, ringShown: !!(ring && ring.visible), bodyShown: !!(body && body.visible), pitsShown: !!(pits && pits.visible), pingShown: ping.on };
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

export function blastAtForTest(x, z) {
  if (!elder.on) return false;
  startTell(x, z, E.tell);
  return true;
}

export function breakElderForTest(x, z) {
  if (!elder.on) return false;
  startTell(x, z, 0.1);
  return true;
}
