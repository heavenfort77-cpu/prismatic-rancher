// ===== WORLD =====
// Seamless chunk streaming (ADR 0001): a fixed pool of ground chunks and
// instanced props that are rewritten in place as the player moves.
// Nothing is created or disposed during play; memory stays flat.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { markEvent } from './perf.js';
import { nearPost, collidePosts } from './posts.js';
import { collideYard, inYard } from './yard.js';
import { onCourse } from './track.js';
import { collideCraters } from './craters.js';
import { EDGE, chamberAt, chamberWalls } from './caverns.js';

const W = CONFIG.world;
const P = CONFIG.props;
const S = W.chunkSize;
const R = W.loadRadius;
const N = R * 2 + 1;
const SLOTS = N * N;
const MAXP = P.maxPerChunk;
const MAX_HITS = MAXP * 3;
const CV = CONFIG.caverns;
const VO = CONFIG.volcano;
const MAXW = CV.maxWalls;
const WF = 7;
const KEY_OFFSET = 4096;

export const RING_MEADOW = 0;
export const RING_BOG = 1;
export const RING_CAVERNS = 2;
export const RING_VOLCANO = 3;
export const RING_EDGE = 4;

// Prop types: which ring they grow in, their instanced parts and colour lists.
const TYPES = [
  { ring: RING_MEADOW, parts: ['lollipopStick', 'lollipopCandy'], colors: [[CONFIG.colors.stick], CONFIG.colors.candy], min: P.lollipopMin, max: P.lollipopMax, hit: P.lollipopHit },
  { ring: RING_MEADOW, parts: ['gumdrop'], colors: [CONFIG.colors.candy], min: P.gumdropMin, max: P.gumdropMax, hit: P.gumdropHit },
  { ring: RING_BOG, parts: ['stalk'], colors: [CONFIG.colors.stalk], min: P.stalkMin, max: P.stalkMax, hit: P.stalkHit },
  { ring: RING_BOG, parts: ['mud'], colors: [[CONFIG.colors.mud]], min: P.mudMin, max: P.mudMax, hit: 0 },
];

const slotCx = new Int32Array(SLOTS);
const slotCz = new Int32Array(SLOTS);
const slotUsed = new Uint8Array(SLOTS);
const hitCount = new Int32Array(SLOTS);
const hits = new Float32Array(SLOTS * MAX_HITS * 3);
const slotOf = new Map();
const offX = new Int8Array(SLOTS);
const offZ = new Int8Array(SLOTS);
const queue = new Int32Array(SLOTS * 2);
// Crystal chambers (5a.1): per chunk slot, 1 when it holds one, its centre and clearing radius,
// and its wall boxes (WF floats each, caverns.js chamberWalls).
const chamberOn = new Uint8Array(SLOTS);
const chamberX = new Float32Array(SLOTS);
const chamberZ = new Float32Array(SLOTS);
const chamberR = new Float32Array(SLOTS);
const wallCount = new Int32Array(SLOTS);
const walls = new Float64Array(SLOTS * MAXW * WF);
const chamber = { x: 0, z: 0, r: 0, n: 0, gap: 0, rot: 0 };
let wallMesh = null;
let roofMesh = null;
// The slot whose roof is hidden (the player stands in its clearing), or -1.
let roofHidden = -1;
// Chunk slots holding a chamber: with none, both chamber meshes are hidden (no draw calls away from the caverns).
let chamberSlots = 0;
let qHead = 0;
let qLen = 0;
let centerX = 1e9;
let centerZ = 1e9;
const ground = [];
const partMeshes = [];
const typeParts = [];
const colorTables = [];

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const tmpC = new THREE.Color();
const cMeadow = new THREE.Color(CONFIG.colors.meadow);
const cRidge = new THREE.Color(CONFIG.colors.meadowRidge);
const cBog = new THREE.Color(CONFIG.colors.bog);
const cSwirl = new THREE.Color(CONFIG.colors.bogSwirl);
const cEdge = new THREE.Color(CONFIG.colors.edge);
const cCave = new THREE.Color(CONFIG.colors.caverns);
const cFacet = new THREE.Color(CONFIG.colors.cavernFacet);
const cD = new THREE.Color();
const cCake = new THREE.Color(CONFIG.colors.volcano);
const cStreak = new THREE.Color(CONFIG.colors.volcanoStreak);
const cE = new THREE.Color();
const cA = new THREE.Color();
const cB = new THREE.Color();

// Debug flag ?stream=off|noground|noprops: parts of streaming off, for the heap control ladder only.
const streamDebug = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('stream') || '' : '';

let rngState = 1;
function seedRng(n) { rngState = (n >>> 0) || 1; }
function rand() {
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let x = rngState;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}
function chunkHash(cx, cz) {
  return Math.imul(cx + KEY_OFFSET, 73856093) ^ Math.imul(cz + KEY_OFFSET, 19349663) ^ W.seed;
}
function keyOf(cx, cz) { return (cx + KEY_OFFSET) * 8192 + (cz + KEY_OFFSET); }
function smooth(e0, e1, x) {
  const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return k * k * (3 - 2 * k);
}

export function ringAt(x, z) {
  const d = Math.hypot(x, z);
  if (d < W.meadowRadius) return RING_MEADOW;
  if (d < W.bogRadius) return RING_BOG;
  if (CV.enabled && d < W.cavernRadius) return RING_CAVERNS;
  return VO.enabled && d < W.volcanoRadius ? RING_VOLCANO : RING_EDGE;
}

// Ground colour at a world point: piped frosting, toffee swirls, ring blends.
function groundColor(x, z, out) {
  const d = Math.hypot(x, z);
  const ridge = smooth(0.55, 0.85, 0.5 + 0.5 * Math.sin(x * 0.85 + Math.sin(z * 0.33) * 2.2));
  cA.copy(cMeadow).lerp(cRidge, ridge);
  const swirl = smooth(0.2, 0.8, 0.5 + 0.5 * Math.sin(x * 0.27 + Math.cos(z * 0.23) * 3.1) * Math.cos(z * 0.29));
  cB.copy(cBog).lerp(cSwirl, swirl);
  const half = W.ringBlend / 2;
  out.copy(cA).lerp(cB, smooth(W.meadowRadius - half, W.meadowRadius + half, d));
  if (!CV.enabled) return out.lerp(cEdge, smooth(W.bogRadius - half, W.bogRadius + half, d));
  const facet = smooth(0.6, 0.9, 0.5 + 0.5 * Math.sin(x * 0.61 + z * 0.37) * Math.sin(z * 0.53 - x * 0.19));
  cD.copy(cCave).lerp(cFacet, facet);
  out.lerp(cD, smooth(W.bogRadius - half, W.bogRadius + half, d));
  if (!VO.enabled) return out.lerp(cEdge, smooth(W.cavernRadius - half, W.cavernRadius + half, d));
  // Cake Volcano (5b.1): chocolate cake with thin caramel streaks running round the ring.
  const streak = smooth(0.82, 0.95, 0.5 + 0.5 * Math.sin(d * 0.45 + Math.sin(Math.atan2(z, x) * 7) * 1.6));
  cE.copy(cCake).lerp(cStreak, streak);
  out.lerp(cE, smooth(W.cavernRadius - half, W.cavernRadius + half, d));
  return out.lerp(cEdge, smooth(W.volcanoRadius - half, W.volcanoRadius + half, d));
}

export function makeWorld(scene, mats, geos) {
  buildOffsets();
  for (let s = 0; s < SLOTS; s++) ground.push(makeGroundMesh(scene, mats.solid));
  const byName = {};
  for (const name of ['lollipopStick', 'lollipopCandy', 'gumdrop', 'stalk', 'mud']) {
    const m = new THREE.InstancedMesh(geos[name], mats.prop, SLOTS * MAXP);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.matrixAutoUpdate = false;
    for (let i = 0; i < SLOTS * MAXP; i++) {
      m.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
      m.setColorAt(i, tmpC.setRGB(1, 1, 1));
    }
    scene.add(m);
    byName[name] = m;
    partMeshes.push(m);
  }
  for (const ty of TYPES) {
    typeParts.push(ty.parts.map((n) => byName[n]));
    colorTables.push(ty.colors.map((list) => list.map((hex) => new THREE.Color(hex))));
  }
  if (!CV.enabled) return;
  // Crystal chambers (5a.1): one instanced mesh of wall boxes and one of roofs over the chunk pool.
  wallMesh = new THREE.InstancedMesh(geos.chamberWall, mats.prop, SLOTS * MAXW);
  roofMesh = new THREE.InstancedMesh(geos.chamberRoof, mats.prop, SLOTS);
  const tint = [new THREE.Color(CONFIG.colors.chamberWall), new THREE.Color(CONFIG.colors.chamberRoof)];
  [wallMesh, roofMesh].forEach((m, j) => {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.matrixAutoUpdate = false;
    for (let i = 0; i < m.count; i++) {
      m.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
      m.setColorAt(i, tint[j]);
    }
    scene.add(m);
  });
}

function makeGroundMesh(scene, mat) {
  const g = new THREE.PlaneGeometry(S, S, W.groundSegments, W.groundSegments);
  g.rotateX(-Math.PI / 2);
  g.deleteAttribute('uv');
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  const m = new THREE.Mesh(g, mat);
  m.matrixAutoUpdate = false;
  scene.add(m);
  return m;
}

// Window offsets, nearest first, so the chunks under the camera build first.
function buildOffsets() {
  const list = [];
  for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) list.push([x, z]);
  list.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]));
  list.forEach((o, i) => { offX[i] = o[0]; offZ[i] = o[1]; });
}

// HOT
export function updateStreaming(px, pz) {
  if (streamDebug === 'off' && centerX !== 1e9) return;
  const cx = Math.floor(px / S);
  const cz = Math.floor(pz / S);
  if (cx !== centerX || cz !== centerZ) recenter(cx, cz);
  for (let n = 0; n < W.buildsPerFrame && qHead < qLen; n++) buildNext();
}

// Builds the whole window at once (load card, new run, teleport).
export function primeWorld(px, pz) {
  centerX = 1e9;
  updateStreaming(px, pz);
  while (qHead < qLen) buildNext();
}

// HOT
function recenter(cx, cz) {
  centerX = cx;
  centerZ = cz;
  for (let s = 0; s < SLOTS; s++) {
    if (!slotUsed[s]) continue;
    if (Math.abs(slotCx[s] - cx) <= R && Math.abs(slotCz[s] - cz) <= R) continue;
    slotOf.delete(keyOf(slotCx[s], slotCz[s]));
    slotUsed[s] = 0;
  }
  qHead = 0;
  qLen = 0;
  for (let i = 0; i < SLOTS; i++) {
    const x = cx + offX[i];
    const z = cz + offZ[i];
    if (slotOf.has(keyOf(x, z))) continue;
    queue[qLen * 2] = x;
    queue[qLen * 2 + 1] = z;
    qLen++;
  }
}

// HOT
function buildNext() {
  const cx = queue[qHead * 2];
  const cz = queue[qHead * 2 + 1];
  qHead++;
  let s = 0;
  while (s < SLOTS && slotUsed[s]) s++;
  // HOT-OK: only reached if the pool logic is broken; fails loudly instead of hiding it.
  if (s === SLOTS) throw new Error('chunk pool exhausted');
  slotCx[s] = cx;
  slotCz[s] = cz;
  slotUsed[s] = 1;
  slotOf.set(keyOf(cx, cz), s);
  if (streamDebug !== 'noground') buildGround(s, cx, cz);
  if (streamDebug !== 'noprops') buildProps(s, cx, cz);
  if (wallMesh) buildChamber(s, cx, cz);
  markEvent('chunk');
}

// HOT
function buildGround(s, cx, cz) {
  const m = ground[s];
  m.position.set((cx + 0.5) * S, 0, (cz + 0.5) * S);
  m.updateMatrix();
  m.updateMatrixWorld();
  const pos = m.geometry.attributes.position;
  const col = m.geometry.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    groundColor(m.position.x + pos.getX(i), m.position.z + pos.getZ(i), tmpC);
    col.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
  }
  col.needsUpdate = true;
}

// HOT
function buildProps(s, cx, cz) {
  seedRng(chunkHash(cx, cz));
  hitCount[s] = 0;
  for (let t = 0; t < TYPES.length; t++) {
    const ty = TYPES[t];
    const count = ty.min + Math.floor(rand() * (ty.max - ty.min + 1));
    for (let k = 0; k < MAXP; k++) placeProp(s, t, k, k < count, cx, cz);
  }
  for (const m of partMeshes) {
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }
}

// HOT
function placeProp(s, t, k, want, cx, cz) {
  const ty = TYPES[t];
  const x = (cx + rand()) * S;
  const z = (cz + rand()) * S;
  const ok = want && ringAt(x, z) === ty.ring && Math.hypot(x, z) > W.barnClearRadius && !inYard(x, z) && !nearPost(x, z, CONFIG.posts.clear);
  // The racecourse (6a.1) takes its props away after the roll, so every other prop stays put.
  const off = onCourse(x, z, CONFIG.race.clear);
  const size = ok ? 1 + (rand() * 2 - 1) * P.scaleJitter : 0;
  const scale = off ? 0 : size;
  tmpQ.setFromAxisAngle(UP, rand() * Math.PI * 2);
  tmpM.compose(tmpP.set(x, 0, z), tmpQ, tmpS.set(scale, scale, scale));
  const parts = typeParts[t];
  const idx = s * MAXP + k;
  for (let p = 0; p < parts.length; p++) {
    const list = colorTables[t][p];
    parts[p].setMatrixAt(idx, tmpM);
    parts[p].setColorAt(idx, list[Math.floor(rand() * list.length)]);
  }
  if (ok && !off && ty.hit > 0) addHit(s, x, z, ty.hit * scale);
}

// The chamber of chunk cx, cz into slot s: wall boxes, collision data and roof (5a.1).
// HOT
function buildChamber(s, cx, cz) {
  const has = chamberAt(cx, cz, chamber);
  chamberSlots += (has ? 1 : 0) - chamberOn[s];
  chamberOn[s] = has ? 1 : 0;
  wallMesh.visible = roofMesh.visible = chamberSlots > 0;
  wallCount[s] = has ? chamberWalls(chamber, walls, s * MAXW * WF) : 0;
  if (roofHidden === s) roofHidden = -1;
  for (let k = 0; k < MAXW; k++) {
    if (k < wallCount[s]) {
      const i = (s * MAXW + k) * WF;
      tmpQ.setFromAxisAngle(UP, walls[i + 6]);
      tmpM.compose(tmpP.set(walls[i], 0, walls[i + 1]), tmpQ, tmpS.set(walls[i + 4] * 2, 1, walls[i + 5] * 2));
    } else tmpM.makeScale(0, 0, 0);
    wallMesh.setMatrixAt(s * MAXW + k, tmpM);
  }
  if (has) {
    chamberX[s] = chamber.x;
    chamberZ[s] = chamber.z;
    chamberR[s] = chamber.r;
  }
  roofMatrix(s, has);
  wallMesh.instanceMatrix.needsUpdate = true;
  wallMesh.computeBoundingSphere();
  roofMesh.instanceMatrix.needsUpdate = true;
  roofMesh.computeBoundingSphere();
}

// HOT
function roofMatrix(s, shown) {
  if (shown) {
    const d = (chamberR[s] + CV.wallThick) * 2;
    tmpM.compose(tmpP.set(chamberX[s], CV.roofY, chamberZ[s]), tmpQ.identity(), tmpS.set(d, 1, d));
  } else tmpM.makeScale(0, 0, 0);
  roofMesh.setMatrixAt(s, tmpM);
}

// The cutaway (GDD 14 item 154): the roof over the clearing the player stands in hides, and
// shows again on leaving. Written only on a change; nothing streams or loads.
// HOT
export function updateRoofs(px, pz) {
  if (!roofMesh) return;
  let want = -1;
  const s = slotOf.get(keyOf(Math.floor(px / S), Math.floor(pz / S)));
  if (s !== undefined && chamberOn[s]) {
    const dx = px - chamberX[s];
    const dz = pz - chamberZ[s];
    if (dx * dx + dz * dz < chamberR[s] * chamberR[s]) want = s;
  }
  if (want === roofHidden) return;
  if (roofHidden >= 0) roofMatrix(roofHidden, chamberOn[roofHidden] === 1);
  if (want >= 0) roofMatrix(want, false);
  roofHidden = want;
  roofMesh.instanceMatrix.needsUpdate = true;
  markEvent('roof');
}

function addHit(s, x, z, r) {
  const i = (s * MAX_HITS + hitCount[s]) * 3;
  hits[i] = x;
  hits[i + 1] = z;
  hits[i + 2] = r;
  hitCount[s]++;
}

// HOT
export function collide(body, r) {
  const cx = Math.floor(body.x / S);
  const cz = Math.floor(body.z / S);
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      const s = slotOf.get(keyOf(cx + dx, cz + dz));
      if (s !== undefined) {
        collideSlot(body, r, s);
        if (wallCount[s] > 0) collideWalls(body, r, s);
      }
    }
  }
  collideBarn(body, r);
  collidePosts(body, r);
  collideYard(body, r);
  // The Elder's craters and body circle (5b.2): nothing while none exist.
  collideCraters(body, r);
  const d = Math.hypot(body.x, body.z);
  const max = EDGE - r;
  if (d > max) {
    body.x *= max / d;
    body.z *= max / d;
  }
}

// HOT
function collideSlot(body, r, s) {
  const base = s * MAX_HITS * 3;
  for (let h = 0; h < hitCount[s]; h++) {
    const i = base + h * 3;
    const dx = body.x - hits[i];
    const dz = body.z - hits[i + 1];
    const min = r + hits[i + 2];
    const d2 = dx * dx + dz * dz;
    if (d2 >= min * min || d2 === 0) continue;
    const d = Math.sqrt(d2);
    body.x = hits[i] + (dx / d) * min;
    body.z = hits[i + 1] + (dz / d) * min;
  }
}

// Crystal walls collide as simple boxes (5a.1, GDD 14 item 154): circle against each box.
// HOT
function collideWalls(body, r, s) {
  const base = s * MAXW * WF;
  for (let k = 0; k < wallCount[s]; k++) {
    const i = base + k * WF;
    const dx = body.x - walls[i];
    const dz = body.z - walls[i + 1];
    const tx = walls[i + 2];
    const tz = walls[i + 3];
    const hl = walls[i + 4];
    const ht = walls[i + 5];
    const u = dx * tx + dz * tz;
    const v = dx * tz - dz * tx;
    const cu = Math.max(-hl, Math.min(hl, u));
    const cv = Math.max(-ht, Math.min(ht, v));
    let ou = u - cu;
    let ov = v - cv;
    const d2 = ou * ou + ov * ov;
    if (d2 >= r * r) continue;
    if (d2 > 0) {
      const d = Math.sqrt(d2);
      ou = cu + (ou / d) * r;
      ov = cv + (ov / d) * r;
    } else if (hl - Math.abs(u) < ht - Math.abs(v)) {
      ou = Math.sign(u || 1) * (hl + r);
      ov = v;
    } else {
      ou = u;
      ov = Math.sign(v || 1) * (ht + r);
    }
    body.x = walls[i] + ou * tx + ov * tz;
    body.z = walls[i + 1] + ou * tz - ov * tx;
  }
}

// A sonic pulse (5a.2) against the crystal walls of its chunk: p holds x, z and the unit
// direction dx, dz; r is its body radius. On a hit the direction is mirrored off the face it
// met (a long face flips the normal part, an end cap the long part) and p is put back outside.
// True on a bounce. A chamber's walls lie wholly inside its chunk, so one slot is enough.
// HOT
export function bounceWalls(p, r) {
  const s = slotOf.get(keyOf(Math.floor(p.x / S), Math.floor(p.z / S)));
  if (s === undefined || wallCount[s] === 0) return false;
  const base = s * MAXW * WF;
  for (let k = 0; k < wallCount[s]; k++) {
    const i = base + k * WF;
    const tx = walls[i + 2];
    const tz = walls[i + 3];
    const ox = p.x - walls[i];
    const oz = p.z - walls[i + 1];
    const u = ox * tx + oz * tz;
    const v = ox * tz - oz * tx;
    const pu = walls[i + 4] + r - Math.abs(u);
    const pv = walls[i + 5] + r - Math.abs(v);
    if (pu <= 0 || pv <= 0) continue;
    let du = p.dx * tx + p.dz * tz;
    let dv = p.dx * tz - p.dz * tx;
    let nu = u;
    let nv = v;
    if (pv <= pu) {
      dv = -dv;
      nv = Math.sign(v || dv || 1) * (walls[i + 5] + r);
    } else {
      du = -du;
      nu = Math.sign(u || du || 1) * (walls[i + 4] + r);
    }
    p.dx = du * tx + dv * tz;
    p.dz = du * tz - dv * tx;
    p.x = walls[i] + nu * tx + nv * tz;
    p.z = walls[i + 1] + nu * tz - nv * tx;
    return true;
  }
  return false;
}

// HOT
function collideBarn(body, r) {
  const hw = CONFIG.barn.width / 2;
  const hd = CONFIG.barn.depth / 2;
  const nx = Math.max(-hw, Math.min(hw, body.x));
  const nz = Math.max(-hd, Math.min(hd, body.z));
  const dx = body.x - nx;
  const dz = body.z - nz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return;
  if (d2 > 0) {
    const d = Math.sqrt(d2);
    body.x = nx + (dx / d) * r;
    body.z = nz + (dz / d) * r;
    return;
  }
  // Centre inside the box: push out through the nearest face.
  const px = hw - Math.abs(body.x);
  const pz = hd - Math.abs(body.z);
  if (px < pz) body.x = Math.sign(body.x || 1) * (hw + r);
  else body.z = Math.sign(body.z || 1) * (hd + r);
}

// Invariants (5a.1): no unicorn or player centre inside a crystal wall; the hidden roof is the
// one over the clearing the player stands in (or none). Test mode only (string building).
export function checkWorld(violations, pl, pool) {
  if (!roofMesh) return;
  const s = slotOf.get(keyOf(Math.floor(pl.x / S), Math.floor(pl.z / S)));
  let inside = -1;
  if (s !== undefined && chamberOn[s]) {
    const dx = pl.x - chamberX[s];
    const dz = pl.z - chamberZ[s];
    if (dx * dx + dz * dz < chamberR[s] * chamberR[s] - 0.01) inside = s;
  }
  // The drawn roofs: hidden exactly over the clearing the player stands in (edge band 0.05 m).
  for (let t = 0; t < SLOTS; t++) {
    if (!slotUsed[t] || !chamberOn[t]) continue;
    roofMesh.getMatrixAt(t, tmpM);
    if ((tmpM.elements[0] === 0) === (t === inside)) continue;
    const dx = pl.x - chamberX[t];
    const dz = pl.z - chamberZ[t];
    if (Math.abs(Math.sqrt(dx * dx + dz * dz) - chamberR[t]) > 0.05) violations.push('roof ' + t + (t === inside ? ' shown over the player' : ' hidden away from the player'));
  }
  if (inWall(pl.x, pl.z)) violations.push('player inside a crystal wall');
  for (let i = 0; i < pool.length; i++) if (pool[i].state !== 0 && inWall(pool[i].x, pool[i].z)) violations.push('unicorn inside a crystal wall');
}

// True when x, z lies inside a crystal wall box of a loaded chunk.
// HOT
function inWall(x, z) {
  const s = slotOf.get(keyOf(Math.floor(x / S), Math.floor(z / S)));
  if (s === undefined) return false;
  const base = s * MAXW * WF;
  for (let k = 0; k < wallCount[s]; k++) {
    const i = base + k * WF;
    const dx = x - walls[i];
    const dz = z - walls[i + 1];
    if (Math.abs(dx * walls[i + 2] + dz * walls[i + 3]) < walls[i + 4] - 0.05 && Math.abs(dx * walls[i + 3] - dz * walls[i + 2]) < walls[i + 5] - 0.05) return true;
  }
  return false;
}

// Test hook only: plants a fault for the monitor (hides a roof the player is not under).
export function breakRoofForTest() {
  for (let s = 0; s < SLOTS; s++) {
    if (!slotUsed[s] || !chamberOn[s] || s === roofHidden) continue;
    roofMatrix(s, false);
    roofMesh.instanceMatrix.needsUpdate = true;
    return true;
  }
  return false;
}

// Test hook only (allocates; never called by the game): loaded chambers with their walls and roof state.
export function chamberInfo() {
  const out = [];
  for (let s = 0; s < SLOTS; s++) {
    if (!slotUsed[s] || !chamberOn[s]) continue;
    const w = [];
    for (let k = 0; k < wallCount[s]; k++) w.push(Array.from(walls.subarray((s * MAXW + k) * WF, (s * MAXW + k + 1) * WF)));
    roofMesh.getMatrixAt(s, tmpM);
    out.push({ slot: s, x: chamberX[s], z: chamberZ[s], r: chamberR[s], walls: w, roofShown: tmpM.elements[0] !== 0 });
  }
  return out;
}

// Read-only numbers for tests and the meter.
export function worldStats() {
  let used = 0;
  for (let s = 0; s < SLOTS; s++) used += slotUsed[s];
  return { slots: SLOTS, loaded: used, queued: qLen - qHead, centerX, centerZ };
}

// Visible prop count, for the bot check that streaming filled the window.
export function propCount() {
  let n = 0;
  for (let s = 0; s < SLOTS; s++) if (slotUsed[s]) n += hitCount[s];
  return n;
}

// Test hook only (allocates; never called by the game): centres of the colliding props in loaded chunks.
export function propHits() {
  const out = [];
  for (let s = 0; s < SLOTS; s++) {
    if (!slotUsed[s]) continue;
    for (let h = 0; h < hitCount[s]; h++) out.push({ x: hits[(s * MAX_HITS + h) * 3], z: hits[(s * MAX_HITS + h) * 3 + 1] });
  }
  return out;
}
