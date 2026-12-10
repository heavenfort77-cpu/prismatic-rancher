// ===== POSTS =====
// Pickup posts (GDD 5): standing by one refills nets and knockdown pips. Each post holds
// CONFIG.posts.hold caught unicorns (owner grill 2026-12-07 22:00): dropped off from the
// cart and fetched with it, through the post panel. Fixed positions from CONFIG, built
// once as one merged mesh (one draw call), matrices frozen; held unicorns are one
// instanced mesh redrawn only when a post changes. Simple circle collision; props are
// kept clear of them. Hunger at posts comes with batch 3b.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';
import { cleanGene } from './genes.js';

const P = CONFIG.posts;
const L = P.enabled ? P.list : [];
export const POST_COUNT = L.length / 2;
const SLOTS = POST_COUNT * P.hold;
// heldGene: traits, generation and bred of each held unicorn (3c, breed.js); takenGene: the
// gene of the unicorn takeFromPost last took out.
export const posts = { heldColor: new Int8Array(SLOTS), heldBig: new Uint8Array(SLOTS), heldGene: new Int32Array(SLOTS), takenGene: 0, version: 0, dirty: false };
let heldMesh = null;
let drawnVersion = -1;
const rarityColors = [];
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export function makePosts(scene, mats, geos) {
  if (L.length === 0) return;
  const parts = [];
  for (let i = 0; i < L.length; i += 2) parts.push(geos.post.clone().translate(L[i], 0, L[i + 1]));
  const mesh = new THREE.Mesh(mergeGeometries(parts), mats.solid);
  for (const g of parts) g.dispose();
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
  for (const c of CONFIG.rarity.colors) rarityColors.push(new THREE.Color(c));
  heldMesh = new THREE.InstancedMesh(geos.unicorn, mats.sprite, SLOTS);
  heldMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  heldMesh.matrixAutoUpdate = false;
  for (let i = 0; i < SLOTS; i++) {
    heldMesh.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    heldMesh.setColorAt(i, rarityColors[0]);
  }
  // Posts are far apart: one sphere over all of them, not culling switched off (rule 35).
  let r = 0;
  for (let i = 0; i < L.length; i += 2) r = Math.max(r, Math.hypot(L[i], L[i + 1]));
  heldMesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), r + 4);
  scene.add(heldMesh);
}

// Fresh posts (all empty), or the saved ones (missing fields take their defaults).
export function resetPosts(save) {
  const s = save && typeof save === 'object' ? save : {};
  posts.heldColor.fill(-1);
  posts.heldBig.fill(0);
  posts.heldGene.fill(0);
  const c = Array.isArray(s.held) ? s.held : [];
  const genes = Array.isArray(s.genes) ? s.genes : [];
  for (let i = 0; i < Math.min(c.length, SLOTS); i++) {
    const v = c[i] | 0;
    if (v < 0 || v >= CONFIG.rarity.colors.length) continue;
    posts.heldColor[i] = v;
    posts.heldBig[i] = Array.isArray(s.big) && s.big[i] ? 1 : 0;
    posts.heldGene[i] = cleanGene(genes[i]);
  }
  posts.dirty = false;
  posts.version++;
}

// The saved part of the posts (written on save events, never per frame).
export function postsSave() {
  return { held: Array.from(posts.heldColor), big: Array.from(posts.heldBig), genes: Array.from(posts.heldGene) };
}

// Unicorns held at post p.
// HOT
export function heldAt(p) {
  let n = 0;
  for (let k = 0; k < P.hold; k++) if (posts.heldColor[p * P.hold + k] >= 0) n++;
  return n;
}

export function postX(p) {
  return L[p * 2];
}

export function postZ(p) {
  return L[p * 2 + 1];
}

// Puts a unicorn in held slot i (post * hold + slot). False when it is taken.
export function putInPost(i, color, big, gene) {
  if (i < 0 || i >= SLOTS || posts.heldColor[i] >= 0) return false;
  posts.heldColor[i] = color;
  posts.heldBig[i] = big ? 1 : 0;
  posts.heldGene[i] = gene | 0;
  posts.dirty = true;
  posts.version++;
  return true;
}

// Takes the unicorn out of held slot i. Returns color * 2 + big, or -1 when empty; its
// gene is left in posts.takenGene.
export function takeFromPost(i) {
  if (i < 0 || i >= SLOTS || posts.heldColor[i] < 0) return -1;
  const code = posts.heldColor[i] * 2 + posts.heldBig[i];
  posts.takenGene = posts.heldGene[i];
  posts.heldColor[i] = -1;
  posts.heldBig[i] = 0;
  posts.heldGene[i] = 0;
  posts.dirty = true;
  posts.version++;
  return code;
}

// True once when a drop-off or fetch wants a save; clears the flag.
export function takePostsDirty() {
  const d = posts.dirty;
  posts.dirty = false;
  return d;
}

// Held unicorns, redrawn only when a post changes.
// HOT
export function drawPosts() {
  if (!heldMesh || drawnVersion === posts.version) return;
  drawnVersion = posts.version;
  let any = false;
  for (let i = 0; i < SLOTS; i++) {
    const p = (i / P.hold) | 0;
    const side = i % P.hold === 0 ? -1 : 1;
    const on = posts.heldColor[i] >= 0;
    const s = on ? (posts.heldBig[i] ? CONFIG.unicorn.bigScale : 1) : 0;
    tmpQ.setFromAxisAngle(UP, side * 1.2);
    heldMesh.setMatrixAt(i, tmpM.compose(tmpP.set(L[p * 2] + side * P.holdDX, 0, L[p * 2 + 1] + P.holdDZ), tmpQ, tmpS.set(s, s, s)));
    if (on) heldMesh.setColorAt(i, rarityColors[posts.heldColor[i]]);
    any = any || on;
  }
  // No draw call while every post is empty.
  heldMesh.visible = any;
  heldMesh.instanceMatrix.needsUpdate = true;
  heldMesh.instanceColor.needsUpdate = true;
}

// Always-true post rules, checked every step in test runs. Allocates only on a failure.
export function checkPosts(violations) {
  for (let i = 0; i < SLOTS; i++) {
    const c = posts.heldColor[i];
    if (c < -1 || c >= CONFIG.rarity.colors.length) violations.push('post slot ' + i + ' colour ' + c);
    if (c < 0 && posts.heldBig[i] !== 0) violations.push('empty post slot ' + i + ' marked big');
    if (c < 0 ? posts.heldGene[i] !== 0 : cleanGene(posts.heldGene[i]) !== posts.heldGene[i]) violations.push('bad gene in post slot ' + i);
  }
}

// Index of the post within r of x,z, or -1.
// HOT
export function postIndexAt(x, z, r) {
  for (let i = 0; i < L.length; i += 2) {
    if ((L[i] - x) ** 2 + (L[i + 1] - z) ** 2 <= r * r) return i / 2;
  }
  return -1;
}

// True when x,z is within r of a post.
// HOT
export function nearPost(x, z, r) {
  return postIndexAt(x, z, r) >= 0;
}

// HOT
export function atPost(x, z) {
  return nearPost(x, z, P.radius);
}

// Pushes a body out of every post it overlaps.
// HOT
export function collidePosts(body, r) {
  for (let i = 0; i < L.length; i += 2) {
    const dx = body.x - L[i];
    const dz = body.z - L[i + 1];
    const min = r + P.body;
    const d2 = dx * dx + dz * dz;
    if (d2 >= min * min || d2 === 0) continue;
    const d = Math.sqrt(d2);
    body.x = L[i] + (dx / d) * min;
    body.z = L[i + 1] + (dz / d) * min;
  }
}
