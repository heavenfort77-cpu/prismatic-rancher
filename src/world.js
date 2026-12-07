// ===== WORLD =====
// Seamless chunk streaming (ADR 0001): a fixed pool of ground chunks and
// instanced props that are rewritten in place as the player moves.
// Nothing is created or disposed during play; memory stays flat.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { markEvent } from './perf.js';
import { nearPost, collidePosts } from './posts.js';
import { collideYard, inYard } from './yard.js';

const W = CONFIG.world;
const P = CONFIG.props;
const S = W.chunkSize;
const R = W.loadRadius;
const N = R * 2 + 1;
const SLOTS = N * N;
const MAXP = P.maxPerChunk;
const MAX_HITS = MAXP * 3;
const KEY_OFFSET = 4096;

export const RING_MEADOW = 0;
export const RING_BOG = 1;
export const RING_EDGE = 2;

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
  return d < W.bogRadius ? RING_BOG : RING_EDGE;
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
  return out.lerp(cEdge, smooth(W.bogRadius - half, W.bogRadius + half, d));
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
  const scale = ok ? 1 + (rand() * 2 - 1) * P.scaleJitter : 0;
  tmpQ.setFromAxisAngle(UP, rand() * Math.PI * 2);
  tmpM.compose(tmpP.set(x, 0, z), tmpQ, tmpS.set(scale, scale, scale));
  const parts = typeParts[t];
  const idx = s * MAXP + k;
  for (let p = 0; p < parts.length; p++) {
    const list = colorTables[t][p];
    parts[p].setMatrixAt(idx, tmpM);
    parts[p].setColorAt(idx, list[Math.floor(rand() * list.length)]);
  }
  if (ok && ty.hit > 0) addHit(s, x, z, ty.hit * scale);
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
      if (s !== undefined) collideSlot(body, r, s);
    }
  }
  collideBarn(body, r);
  collidePosts(body, r);
  collideYard(body, r);
  const d = Math.hypot(body.x, body.z);
  const max = W.bogRadius - r;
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
