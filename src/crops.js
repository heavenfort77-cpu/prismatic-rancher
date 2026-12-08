// ===== CROPS =====
// Batch 4c.1 (GDD 7 crop list, GDD 12; stated assumptions GDD 14 items 67 to 75): candy crops
// held as counts, wild patches in Frosting Meadows and Syrup Bog, and plots west of the barn.
// Picking a ripe wild patch (the action, in reach) banks its crop and makes it found; a found
// crop can be sown on a plot (free). A plot ripens in play time and its harvest banks the crop
// and sows again. Cotton Candy Grass is the pen feed: the barn's feed bin holds the grass count
// (feed.js), no free refill. Bait (4d) and the other crops' effects (4c.2) use the counts later.
// Leaf module: imports no game module, so it cannot change their evaluation order (3c lesson).
// Patch spots are placed once at load; patches and plot crops share one instanced mesh, the
// plot soil is one merged mesh (two draw calls).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';
import { markEvent } from './perf.js';

const C = CONFIG.crops;
const N = C.kind.length;
const PL = C.plots;
export const GRASS = C.grass;
// Patch spots (built once below): position, crop, and seconds until ripe again (0 = ripe).
const spots = placePatches();
export const PATCHES = spots.length / 3;
const pX = new Float32Array(PATCHES);
const pZ = new Float32Array(PATCHES);
const pCrop = new Uint8Array(PATCHES);
for (let i = 0; i < PATCHES; i++) {
  pX[i] = spots[i * 3];
  pZ[i] = spots[i * 3 + 1];
  pCrop[i] = spots[i * 3 + 2];
}
export const crops = {
  version: 0, dirty: false, picks: 0, harvests: 0, sown: 0, actPick: false,
  // Portions held per crop, and 1 once a crop has been found (grass is found from the start).
  store: new Int32Array(N), found: new Uint8Array(N),
  // Per plot: the crop growing (-1 empty), play seconds grown, and the crop the panel would sow.
  plotCrop: new Int8Array(PL), plotT: new Float32Array(PL), choice: new Int8Array(PL),
  // Per wild patch: seconds until ripe again (0 = ripe).
  patchT: new Float32Array(PATCHES),
};
let mounds = null;
let drawnVersion = -1;
const drawnStep = new Int8Array(PL);
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const cropColors = [];
const picked = new THREE.Color(CONFIG.colors.soil);

// Wild patch spots: each crop wild in Frosting Meadows (ring 0) or Syrup Bog (ring 1) gets
// patchesPer spots (grass grassPatches) on a golden-angle spiral in its ring, nudged clear of
// toffee pools and pickup posts. Deterministic; allocates (load only).
function placePatches() {
  const out = [];
  if (!C.enabled) return out;
  const mud = CONFIG.mud.enabled ? CONFIG.mud.list : [];
  const posts = CONFIG.posts.list;
  let n = 0;
  for (let c = 0; c < N; c++) {
    if (C.ring[c] > 1) continue;
    const lo = C.ring[c] === 0 ? C.meadowFrom : C.bogFrom;
    const hi = C.ring[c] === 0 ? C.bogFrom - C.patchClear : C.bogTo;
    const count = c === GRASS ? C.grassPatches : C.patchesPer;
    for (let k = 0; k < count; k++, n++) {
      const r = lo + ((n * 0.6180339 + 0.31) % 1) * (hi - lo);
      let a = n * 2.39996323;
      for (let tries = 0; tries < 24 && !clearAt(r * Math.cos(a), r * Math.sin(a), mud, posts); tries++) a += 0.37;
      out.push(r * Math.cos(a), r * Math.sin(a), c);
    }
  }
  return out;
}

function clearAt(x, z, mud, posts) {
  for (let i = 0; i < mud.length; i += 3) if (Math.hypot(x - mud[i], z - mud[i + 1]) < mud[i + 2] + C.patchClear) return false;
  for (let i = 0; i < posts.length; i += 2) if (Math.hypot(x - posts[i], z - posts[i + 1]) < C.patchClear) return false;
  return true;
}

// Centre x of plot k (plots run west from plotX; z is plotZ).
export function plotX(k) {
  return C.plotX - k * C.plotSpacing;
}

// The plot whose front point is within plotRadius of x,z, or -1.
// HOT
export function plotAt(x, z) {
  if (!C.enabled) return -1;
  const fz = C.plotZ + C.plotFront;
  for (let k = 0; k < PL; k++) {
    const dx = x - plotX(k);
    const dz = z - fz;
    if (dx * dx + dz * dz <= C.plotRadius * C.plotRadius) return k;
  }
  return -1;
}

// Play seconds for crop c to ripen on a plot, and the portions a ripe plot gives.
// HOT
export function growOf(c) {
  return c === GRASS ? C.grassGrow : C.grow;
}

// HOT
export function yieldOf(c) {
  return c === GRASS ? C.grassYield : C.yield;
}

// True when plot k holds a ripe crop.
// HOT
export function ripe(k) {
  return crops.plotCrop[k] >= 0 && crops.plotT[k] >= growOf(crops.plotCrop[k]);
}

export function makeCrops(scene, mats, geos) {
  if (!C.enabled) return;
  for (const c of C.color) cropColors.push(new THREE.Color(c));
  const parts = [];
  const soil = new THREE.Color(CONFIG.colors.soil);
  for (let k = 0; k < PL; k++) {
    const g = new THREE.BoxGeometry(C.plotSize, 0.06, C.plotSize).translate(plotX(k), 0.03, C.plotZ);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let v = 0; v < n; v++) a.set([soil.r, soil.g, soil.b], v * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts), mats.solid);
  for (const g of parts) g.dispose();
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
  mounds = new THREE.InstancedMesh(geos.sprout, mats.prop, PATCHES + PL);
  mounds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mounds.matrixAutoUpdate = false;
  for (let i = 0; i < PATCHES + PL; i++) {
    mounds.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
    mounds.setColorAt(i, picked);
  }
  // Patches spread over both rings: a sphere over them all (rule 35: culling stays on).
  mounds.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), C.bogTo + 10);
  scene.add(mounds);
}

// Fresh crops, or the saved ones. Without saved crops (a new run or a save from before 4c.1):
// grass from the old feed bin (legacyBin, 0 to 4) or startGrass for a new run, startSown plots
// sown with grass, every patch ripe. Bad values: clamped; a plot of an unfound crop is empty.
export function resetCrops(save, legacyBin) {
  const has = save && typeof save === 'object';
  const s = has ? save : {};
  const store = Array.isArray(s.store) ? s.store : [];
  const found = Array.isArray(s.found) ? s.found : [];
  for (let c = 0; c < N; c++) {
    const v = Number(store[c]);
    crops.store[c] = Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
    crops.found[c] = c === GRASS || found[c] === 1 ? 1 : 0;
  }
  if (!has) crops.store[GRASS] = Number.isInteger(legacyBin) ? Math.max(0, Math.min(CONFIG.feed.binMax, legacyBin)) : C.startGrass;
  const plot = Array.isArray(s.plot) ? s.plot : [];
  const plotT = Array.isArray(s.plotT) ? s.plotT : [];
  for (let k = 0; k < PL; k++) {
    const c = has ? plot[k] : k < C.startSown ? GRASS : -1;
    const ok = Number.isInteger(c) && c >= 0 && c < N && crops.found[c] === 1;
    crops.plotCrop[k] = ok ? c : -1;
    const t = Number(plotT[k]);
    crops.plotT[k] = ok && Number.isFinite(t) ? Math.max(0, Math.min(growOf(c), t)) : 0;
    crops.choice[k] = ok ? c : GRASS;
  }
  const patch = Array.isArray(s.patch) ? s.patch : [];
  for (let i = 0; i < PATCHES; i++) {
    const t = Number(patch[i]);
    crops.patchT[i] = Number.isFinite(t) ? Math.max(0, Math.min(C.patchRegrow, t)) : 0;
  }
  crops.picks = crops.harvests = crops.sown = 0;
  crops.actPick = false;
  crops.dirty = false;
  crops.version++;
}

// The saved part (written on save events, never per frame).
export function cropsSave() {
  const r = (v) => Math.round(v * 10) / 10;
  return { store: Array.from(crops.store), found: Array.from(crops.found), plot: Array.from(crops.plotCrop), plotT: Array.from(crops.plotT, r), patch: Array.from(crops.patchT, r) };
}

// Plots ripen and patches regrow (play time); then an action press picks the nearest ripe
// patch in reach. Returns the action presses left over (for the hunt).
// HOT
export function stepCrops(dt, pl, actions) {
  if (!C.enabled) return actions;
  for (let k = 0; k < PL; k++) {
    const c = crops.plotCrop[k];
    if (c < 0 || crops.plotT[k] >= growOf(c)) continue;
    crops.plotT[k] = Math.min(growOf(c), crops.plotT[k] + dt);
    if (crops.plotT[k] >= growOf(c)) {
      crops.version++;
      markEvent('ripe');
    }
  }
  for (let i = 0; i < PATCHES; i++) {
    if (crops.patchT[i] <= 0) continue;
    crops.patchT[i] = Math.max(0, crops.patchT[i] - dt);
    if (crops.patchT[i] === 0) crops.version++;
  }
  const i = nearPatch(pl.x, pl.z);
  crops.actPick = i >= 0;
  if (actions <= 0 || i < 0) return actions;
  const c = pCrop[i];
  crops.store[c] += c === GRASS ? C.patchGrassYield : C.patchYield;
  crops.found[c] = 1;
  crops.patchT[i] = C.patchRegrow;
  crops.picks++;
  crops.version++;
  crops.dirty = true;
  markEvent('pick');
  return actions - 1;
}

// The nearest ripe patch within pickRadius of x,z, or -1.
// HOT
function nearPatch(x, z) {
  let best = -1;
  let bd = C.pickRadius * C.pickRadius;
  for (let i = 0; i < PATCHES; i++) {
    if (crops.patchT[i] > 0) continue;
    const dx = x - pX[i];
    const dz = z - pZ[i];
    const d = dx * dx + dz * dz;
    if (d <= bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

// A plot panel pick: 1 = the next found crop to sow, 2 = harvest a ripe plot (banked, then
// sown with the chosen crop), sow an empty plot, or swap a growing one for the chosen crop.
export function plotPick(k, pick) {
  if (!C.enabled || k < 0 || k >= PL) return false;
  if (pick === 1) {
    let c = crops.choice[k];
    for (let n = 0; n < N; n++) {
      c = (c + 1) % N;
      if (crops.found[c]) break;
    }
    if (c === crops.choice[k]) return false;
    crops.choice[k] = c;
    crops.version++;
    return true;
  }
  if (pick !== 2) return false;
  const was = crops.plotCrop[k];
  if (ripe(k)) {
    crops.store[was] += yieldOf(was);
    crops.harvests++;
    markEvent('reap');
  } else if (was === crops.choice[k]) return false;
  crops.plotCrop[k] = crops.choice[k];
  crops.plotT[k] = 0;
  crops.sown++;
  crops.version++;
  crops.dirty = true;
  return true;
}

// Patches and plot crops redraw on a change; a growing plot redraws when its size step moves.
// HOT
export function drawCrops() {
  if (!mounds) return;
  let dirty = drawnVersion !== crops.version;
  if (dirty) {
    drawnVersion = crops.version;
    for (let i = 0; i < PATCHES; i++) {
      const s = crops.patchT[i] > 0 ? C.pickedScale : 1;
      tmpP.set(pX[i], 0, pZ[i]);
      mounds.setMatrixAt(i, tmpM.compose(tmpP, tmpQ.identity(), tmpS.set(C.moundR * s, C.moundH * s, C.moundR * s)));
      mounds.setColorAt(i, crops.patchT[i] > 0 ? picked : cropColors[pCrop[i]]);
    }
    mounds.instanceColor.needsUpdate = true;
  }
  for (let k = 0; k < PL; k++) {
    const c = crops.plotCrop[k];
    const step = c < 0 ? -1 : Math.floor(Math.min(1, crops.plotT[k] / growOf(c)) * 10);
    if (!dirty && step === drawnStep[k]) continue;
    drawnStep[k] = step;
    const s = c < 0 ? 0 : 0.3 + 0.07 * step;
    mounds.setMatrixAt(PATCHES + k, tmpM.compose(tmpP.set(plotX(k), 0.06, C.plotZ), tmpQ.identity(), tmpS.set(C.moundR * 1.6 * s, C.moundH * 1.4 * s, C.moundR * 1.6 * s)));
    if (c >= 0) mounds.setColorAt(PATCHES + k, cropColors[c]);
    mounds.instanceColor.needsUpdate = true;
    dirty = true;
  }
  if (dirty) mounds.instanceMatrix.needsUpdate = true;
}

// True once when crops changed in a way worth a save (a pick, a sow, a harvest); clears the flag.
export function takeCropsDirty() {
  const d = crops.dirty;
  crops.dirty = false;
  return d;
}

// Always-true crop rules, checked every step in test runs. Allocates only on a failure.
export function checkCrops(violations) {
  for (let c = 0; c < N; c++) if (crops.store[c] < 0) violations.push('crop ' + c + ' store ' + crops.store[c]);
  if (C.enabled && !crops.found[GRASS]) violations.push('grass not found');
  for (let k = 0; k < PL; k++) {
    const c = crops.plotCrop[k];
    if (c >= N || (c >= 0 && !crops.found[c])) violations.push('plot ' + k + ' sown with unfound crop ' + c);
    if (crops.plotT[k] < 0 || crops.plotT[k] > (c >= 0 ? growOf(c) : 0)) violations.push('plot ' + k + ' growth ' + crops.plotT[k] + ' out of range');
    if (!crops.found[crops.choice[k]]) violations.push('plot ' + k + ' offers unfound crop ' + crops.choice[k]);
  }
  for (let i = 0; i < PATCHES; i++) if (crops.patchT[i] < 0 || crops.patchT[i] > C.patchRegrow) violations.push('patch ' + i + ' regrow ' + crops.patchT[i]);
}

// Test hook only: breaks one crop rule so the monitor is proven to fire.
export function breakCropsForTest() {
  crops.store[GRASS] = -1;
}

// Test hook snapshot (read-only; allocates).
export function cropsInfo() {
  const patches = [];
  for (let i = 0; i < PATCHES; i++) patches.push({ x: pX[i], z: pZ[i], crop: pCrop[i], t: crops.patchT[i] });
  return {
    store: Array.from(crops.store), found: Array.from(crops.found), plot: Array.from(crops.plotCrop), plotT: Array.from(crops.plotT), choice: Array.from(crops.choice),
    patches, picks: crops.picks, harvests: crops.harvests, sown: crops.sown, actPick: crops.actPick, plotXs: Array.from({ length: PL }, (_, k) => plotX(k)),
  };
}
