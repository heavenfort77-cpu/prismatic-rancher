// ===== SHOP =====
// Batch 3b.2 (GDD 8): the upgrade counter beside the barn door, run by a cocolito (box
// placeholder until the art pass) that speaks only in Company notices. Three items:
// waders (Horn-Shrapnel), one more pen (Sparkle-Steaks, price rises per pen), conveyor
// capacity (Rainbow Fuel), and from 4c.2 one more plot (Sparkle-Steaks, price rises per plot).
// 6a.1 adds the racecourse (Sparkle-Steaks).
// Stand at the counter: the panel opens; tap an item or press 1 to 5. A purchase spends from the ledger and shows its Company notice card.
// Counter and cocolito are one merged static mesh (one draw call), matrices frozen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';
import { ranch, spendResource } from './ranch.js';
import { setPenCount } from './yard.js';
import { crops, addPlot } from './crops.js';
import { markEvent } from './perf.js';

const S = CONFIG.shop;
const P = CONFIG.pens;
export const WADERS = 0;
export const PEN = 1;
export const BELT = 2;
export const PLOT = 3;
// The racecourse (6a.1): a fifth row, shown only once the bog is open and until it is bought.
export const COURSE = 4;
export const ITEMS = 5;
// Notice index of the earmuffs (5a.2): they share the gear row (WADERS) with the waders.
export const EARMUFFS = 4;
// Notice index of the insulated suit (5b.1), the gear row's third item.
export const SUIT = 5;
// Notice index of the Elder harness (5c.1), the gear row's fourth item.
export const HARNESS = 6;
// Notice index of the racecourse (6a.1).
export const COURSE_NOTICE = 7;
const RC = CONFIG.race;
const EAR = CONFIG.caverns.enabled && CONFIG.sonic.enabled;
const SUITS = CONFIG.volcano.enabled;
const HARN = CONFIG.harness.enabled && CONFIG.elder.enabled;
// Gear row stages: the next gear on sale (the row walks Waders, Earmuffs, Suit, then Owned).
export const G_WADERS = 0;
export const G_EARMUFFS = 1;
export const G_SUIT = 2;
export const G_HARNESS = 3;
export const G_DONE = 4;

// The gear on sale now.
// HOT
export function gearStage() {
  if (!shop.waders) return G_WADERS;
  if (EAR && !shop.earmuffs) return G_EARMUFFS;
  if (SUITS && !shop.suit) return G_SUIT;
  if (HARN && !shop.harness) return G_HARNESS;
  return G_DONE;
}
const CR = CONFIG.crops;
// Price kind and price per gear stage (the last entry, Owned, is never charged).
const GEAR_KIND = Object.freeze([S.wadersKind, S.earmuffsKind, S.suitKind, S.harnessKind, S.wadersKind]);
const GEAR_PRICE = Object.freeze([S.wadersPrice, S.earmuffsPrice, S.suitPrice, S.harnessPrice, 0]);
export const shop = { waders: 0, earmuffs: 0, suit: 0, harness: 0, course: 0, belt: 1, version: 0, dirty: false, notice: -1, noticeT: 0, buys: 0 };

export function makeShop(scene, mats) {
  if (!S.enabled) return;
  const [w, h, d] = S.size;
  const counter = new THREE.BoxGeometry(w, h, d).translate(S.x, h / 2, S.z);
  const keeper = new THREE.BoxGeometry(0.8, 1.6, 0.8).translate(S.x, 0.8, S.z - d / 2 - 0.6);
  paint(counter, CONFIG.colors.counter);
  paint(keeper, CONFIG.colors.cocolito);
  const mesh = new THREE.Mesh(mergeGeometries([counter, keeper]), mats.solid);
  counter.dispose();
  keeper.dispose();
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
}

function paint(g, hex) {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}

// Fresh shop (no waders, belt of 1), or the saved one.
export function resetShop(save) {
  const s = save && typeof save === 'object' ? save : {};
  shop.waders = s.waders ? 1 : 0;
  // Earmuffs come after the waders on the gear row; one without waders is bad data.
  shop.earmuffs = EAR && shop.waders && s.earmuffs ? 1 : 0;
  // The suit comes after the earmuffs (or the waders with the sonic switch off); out of order is bad data.
  shop.suit = SUITS && (EAR ? shop.earmuffs : shop.waders) && s.suit ? 1 : 0;
  // The harness comes after the suit (5c.1); one without the suit is bad data.
  shop.harness = HARN && shop.suit && s.harness ? 1 : 0;
  // The racecourse opens with the bog (6a.1); one without waders is bad data.
  shop.course = RC.enabled && shop.waders && s.course ? 1 : 0;
  shop.belt = Number.isInteger(s.belt) ? Math.max(1, Math.min(S.beltMax, s.belt)) : 1;
  shop.notice = -1;
  shop.noticeT = 0;
  shop.buys = 0;
  shop.dirty = false;
  shop.version++;
}

export function shopSave() {
  return { waders: shop.waders, earmuffs: shop.earmuffs, suit: shop.suit, harness: shop.harness, course: shop.course, belt: shop.belt };
}

// True when x,z is at the counter (its panel opens).
// HOT
export function atCounter(x, z) {
  return S.enabled && (x - S.x) * (x - S.x) + (z - S.z) * (z - S.z) <= S.radius * S.radius;
}

// Resource kind item k costs.
// HOT
export function priceKind(k) {
  return k === WADERS ? GEAR_KIND[gearStage()] : k === PEN ? S.penKind : k === PLOT ? S.plotKind : k === COURSE ? RC.priceKind : S.beltKind;
}

// Price of item k now (the pen price rises with every pen past the start).
// HOT
export function price(k) {
  if (k === WADERS) return GEAR_PRICE[gearStage()];
  if (k === PEN) return S.penPrice + S.penStep * Math.max(0, ranch.pens - P.start);
  if (k === PLOT) return S.plotPrice + S.plotStep * Math.max(0, crops.owned - CR.plots);
  return k === COURSE ? RC.price : S.beltPrice;
}

// True when item k is already as far as it goes.
// HOT
export function maxed(k) {
  if (k === WADERS) return gearStage() === G_DONE;
  if (k === PEN) return ranch.pens >= P.max;
  if (k === PLOT) return !CR.enabled || crops.owned >= CR.plotsMax;
  if (k === COURSE) return !courseOnSale();
  return shop.belt >= S.beltMax;
}

// True while the counter sells the racecourse (6a.1): the bog is open and it is not bought yet.
// HOT
export function courseOnSale() {
  return RC.enabled && shop.waders === 1 && shop.course === 0;
}

// HOT
export function affordable(k) {
  return ranch.res[priceKind(k)] >= price(k);
}

// Buys item k when it is not maxed and affordable. True on a purchase.
export function buy(k) {
  if (k < 0 || k >= ITEMS || maxed(k) || !affordable(k)) return false;
  spendResource(priceKind(k), price(k));
  let notice = k;
  const g = k === WADERS ? gearStage() : -1;
  if (g === G_HARNESS) {
    shop.harness = 1;
    notice = HARNESS;
  } else if (g === G_SUIT) {
    shop.suit = 1;
    notice = SUIT;
  } else if (g === G_EARMUFFS) {
    shop.earmuffs = 1;
    notice = EARMUFFS;
  } else if (g === G_WADERS) shop.waders = 1;
  else if (k === PEN) {
    ranch.pens++;
    setPenCount(ranch.pens);
    ranch.version++;
  } else if (k === PLOT) addPlot();
  else if (k === COURSE) {
    shop.course = 1;
    notice = COURSE_NOTICE;
  }
  else shop.belt++;
  shop.notice = notice;
  shop.noticeT = S.noticeTime;
  shop.buys++;
  shop.dirty = true;
  shop.version++;
  markEvent('buy');
  return true;
}

// The notice card timer.
// HOT
export function stepShop(dt) {
  if (shop.noticeT <= 0) return;
  shop.noticeT -= dt;
  if (shop.noticeT > 0) return;
  shop.noticeT = 0;
  shop.notice = -1;
  shop.version++;
}

// True once when a purchase wants a save; clears the flag.
export function takeShopDirty() {
  const d = shop.dirty;
  shop.dirty = false;
  return d;
}

// Always-true shop rules, checked every step in test runs. Allocates only on a failure.
export function checkShop(violations) {
  if (shop.waders !== 0 && shop.waders !== 1) violations.push('waders ' + shop.waders);
  if (shop.earmuffs !== 0 && (shop.earmuffs !== 1 || !shop.waders)) violations.push('earmuffs ' + shop.earmuffs);
  if (shop.suit !== 0 && (shop.suit !== 1 || !shop.waders || (EAR && !shop.earmuffs))) violations.push('suit ' + shop.suit);
  if (shop.harness !== 0 && (shop.harness !== 1 || !shop.suit)) violations.push('harness ' + shop.harness);
  if (shop.course !== 0 && (shop.course !== 1 || !shop.waders)) violations.push('course ' + shop.course);
  if (shop.belt < 1 || shop.belt > S.beltMax) violations.push('belt ' + shop.belt);
  if (ranch.pens < P.start || ranch.pens > P.max) violations.push('pens ' + ranch.pens);
}
