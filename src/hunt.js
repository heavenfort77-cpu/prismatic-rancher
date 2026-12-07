// ===== HUNT =====
// The player's side of the hunt: one action input fires a net, or mashes the
// tie when a tangled unicorn is in reach; the haul cart; delivery at the barn.
// Also the always-true invariants checked every step in test runs.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { fireNet, takePickedUp, takeSpent, netCounts, setSpent } from './nets.js';
import { pool, nearestTangled, addTaps, fairness, FREE, TANGLED } from './unicorns.js';

const CART_MAX = 8;
export const hunt = {
  nets: 0, cooldown: 0, tieTarget: -1, capacity: 0, cartCount: 0, cartVersion: 0, bigDelivered: 0, deliveredTotal: 0,
  cartColor: new Int8Array(CART_MAX), cartBig: new Uint8Array(CART_MAX), delivered: new Int32Array(CONFIG.rarity.colors.length),
};
export const violations = [];
let cartMesh = null;

// Fresh hunt state, or the saved one (missing fields take their defaults).
export function resetHunt(save) {
  const s = save || {};
  hunt.capacity = CONFIG.cart.capacity;
  hunt.nets = Number.isInteger(s.nets) ? Math.max(0, Math.min(CONFIG.net.count, s.nets)) : CONFIG.net.count;
  setSpent(CONFIG.net.count - hunt.nets);
  hunt.cooldown = 0;
  hunt.tieTarget = -1;
  hunt.cartCount = 0;
  const cart = Array.isArray(s.cart) ? s.cart : [];
  for (const c of cart) if (hunt.cartCount < hunt.capacity) pushCart(c.color | 0, !!c.big);
  hunt.delivered.fill(0);
  if (Array.isArray(s.delivered)) for (let i = 0; i < hunt.delivered.length; i++) hunt.delivered[i] = s.delivered[i] | 0;
  hunt.bigDelivered = s.bigDelivered | 0;
  hunt.deliveredTotal = hunt.delivered.reduce((a, b) => a + b, 0);
  hunt.cartVersion++;
  violations.length = 0;
}

// The saved part of the hunt (written on save events, never per frame).
export function huntSave() {
  const cart = [];
  for (let i = 0; i < hunt.cartCount; i++) cart.push({ color: hunt.cartColor[i], big: hunt.cartBig[i] === 1 });
  return { nets: hunt.nets, cart, delivered: Array.from(hunt.delivered), bigDelivered: hunt.bigDelivered };
}

function pushCart(color, big) {
  hunt.cartColor[hunt.cartCount] = color;
  hunt.cartBig[hunt.cartCount] = big ? 1 : 0;
  hunt.cartCount++;
  hunt.cartVersion++;
}

// actions: presses since the last step (keys, click, phone button).
// HOT
export function stepHunt(dt, pl, actions) {
  hunt.cooldown = Math.max(0, hunt.cooldown - dt);
  hunt.nets += takePickedUp();
  const room = hunt.cartCount < hunt.capacity;
  hunt.tieTarget = room ? nearestTangled(pl.x, pl.z, CONFIG.tie.range) : -1;
  if (actions === 0) return;
  if (hunt.tieTarget >= 0) tie(actions);
  else fire(pl);
}

// HOT
function tie(taps) {
  const u = pool[hunt.tieTarget];
  const color = u.color;
  const big = u.big;
  if (!addTaps(hunt.tieTarget, taps)) return;
  pushCart(color, big);
  hunt.tieTarget = -1;
}

// HOT
function fire(pl) {
  if (hunt.cooldown > 0 || hunt.nets <= 0) return;
  if (!fireNet(pl.x, pl.z, -Math.sin(pl.facing), -Math.cos(pl.facing))) return;
  hunt.nets--;
  hunt.cooldown = CONFIG.net.cooldown;
}

// At the barn: unload the cart and refill the nets. Returns true when anything changed.
export function deliverAtBarn() {
  let changed = false;
  for (let i = 0; i < hunt.cartCount; i++) {
    hunt.delivered[hunt.cartColor[i]]++;
    hunt.bigDelivered += hunt.cartBig[i];
    hunt.deliveredTotal++;
    changed = true;
  }
  if (hunt.cartCount > 0) {
    hunt.cartCount = 0;
    hunt.cartVersion++;
  }
  const c = netCounts();
  const full = CONFIG.net.count - c.flying - c.landed - c.pending;
  if (hunt.nets !== full) changed = true;
  takeSpent();
  hunt.nets = full;
  return changed;
}

export function makeCart(scene, mats, geos) {
  cartMesh = new THREE.Mesh(geos.cart, mats.solid);
  scene.add(cartMesh);
}

// The cart trails behind the player's drawn position.
// HOT
export function drawCart(playerMesh) {
  const h = playerMesh.rotation.y;
  cartMesh.position.set(playerMesh.position.x + Math.sin(h) * CONFIG.cart.follow, 0, playerMesh.position.z + Math.cos(h) * CONFIG.cart.follow);
  cartMesh.rotation.y = h;
  cartMesh.updateMatrixWorld();
}

// Always-true rules, checked every step in test runs. Allocates only on a failure.
export function checkInvariants(pl) {
  if (violations.length > 50) return;
  const c = netCounts();
  const total = hunt.nets + c.flying + c.landed + c.spent + c.pending;
  if (total !== CONFIG.net.count || hunt.nets < 0) violations.push('nets ' + hunt.nets + '+' + c.flying + '+' + c.landed + '+' + c.spent + '+' + c.pending + ' != ' + CONFIG.net.count);
  if (hunt.cartCount < 0 || hunt.cartCount > hunt.capacity) violations.push('cart ' + hunt.cartCount + ' of ' + hunt.capacity);
  for (const u of pool) {
    if (u.state === FREE) continue;
    if (!(u.meter >= 0 && u.meter <= 1)) violations.push('meter ' + u.meter);
    if (u.state === TANGLED && !(u.window <= u.windowMax && u.window > -0.1)) violations.push('window ' + u.window);
    if (Math.hypot(u.x, u.z) > CONFIG.world.bogRadius + 1) violations.push('unicorn outside world');
  }
  if (Math.hypot(pl.x, pl.z) > CONFIG.world.bogRadius) violations.push('player outside world');
  if (fairness.badBolts > 0) violations.push('bolt without a full tell: ' + fairness.badBolts);
}

// Test hook only: breaks one rule so the monitor itself is proven to fire.
export function breakInvariantForTest() {
  hunt.nets = -1;
}
