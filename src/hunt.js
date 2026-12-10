// ===== HUNT =====
// The player's side of the hunt: one action input fires a net, or mashes the
// tie when a tangled unicorn is in reach; clamps and bait (Batch 2b); the haul
// cart; gas effects, knockdown pips and the faint; refills at the barn and at
// pickup posts; the Toot Tap and fuel canisters (Batch 4b). Also the always-true invariants
// checked every step in test runs.
import { keepUnicorn } from './book.js';
import { EDGE } from './caverns.js';
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { fireNet, takePickedUp, takeSpent, netCounts, recallNets, setSpent } from './nets.js';
import { pool, nearestTangled, addTaps, releaseFromCart, fairness, corkTarget, corkIt, FREE, TANGLED, ROCKET, CORKED } from './unicorns.js';
import { placeClamp, takeClampsPicked, recallClamps, clampCounts, clampsHolding } from './clamps.js';
import { dropBait, throwBait } from './bait.js';
import { resetPlayer } from './player.js';
import { markEvent } from './perf.js';
import { ranch, placeInPen, bankResource, FUEL } from './ranch.js';
import { posts, putInPost, takeFromPost } from './posts.js';
import { cleanGene, isBred } from './genes.js';
import { crops } from './crops.js';
import { rodeo } from './rodeo.js';

const CART_MAX = 8;
// Most fuel canisters a save may hold (sanity bound for bad saves only).
const CANISTER_MAX = 99;
const G = CONFIG.gas;
const TT = CONFIG.toot;
export const hunt = {
  nets: 0, cooldown: 0, tieTarget: -1, netted: -1, capacity: 0, cartCount: 0, cartVersion: 0, bigDelivered: 0, deliveredTotal: 0,
  cartColor: new Int8Array(CART_MAX), cartBig: new Uint8Array(CART_MAX), cartGene: new Int32Array(CART_MAX), delivered: new Int32Array(CONFIG.rarity.colors.length),
  clamps: 0, bait: 0, pips: 0, smear: 0, reverse: 0, faintCard: 0, knocks: 0, faints: 0, dropped: 0,
  // 4b: corks in hand, fuel canisters riding in the cart (Rainbow Fuel they hold), corks used.
  corks: 0, canisters: 0, canisterFuel: 0, corked: 0, canistersBanked: 0,
  // 4c.2: Peppermint Leaves eaten in the field (each refills one knockdown pip).
  leaves: 0,
  // 4d: the bait bag's recipe: lured colour and spice trait (-1 none) and grade (0 plain, 1 average, 2 strong).
  baitColor: -1, baitTrait: -1, baitGrade: 0,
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
  hunt.netted = -1;
  hunt.cartCount = 0;
  const cart = Array.isArray(s.cart) ? s.cart : [];
  for (const c of cart) if (c && hunt.cartCount < hunt.capacity) pushCart(c.color | 0, !!c.big, cleanGene(c.gene));
  hunt.delivered.fill(0);
  if (Array.isArray(s.delivered)) for (let i = 0; i < hunt.delivered.length; i++) hunt.delivered[i] = s.delivered[i] | 0;
  hunt.bigDelivered = s.bigDelivered | 0;
  hunt.deliveredTotal = hunt.delivered.reduce((a, b) => a + b, 0);
  hunt.cartVersion++;
  // Placed clamps are not saved: every clamp is back in hand after a load (2b assumption).
  hunt.clamps = CONFIG.clamp.count;
  hunt.bait = Number.isInteger(s.bait) ? Math.max(0, Math.min(CONFIG.bait.stack, s.bait)) : CONFIG.bait.stack;
  // 4d: the bag's recipe (a save from before 4d holds plain bait). Bad values: plain.
  const g = s.baitGrade;
  const c = s.baitColor;
  const t = s.baitTrait;
  const ok = (g === 1 || g === 2) && Number.isInteger(c) && c >= 0 && c < CONFIG.rarity.colors.length && Number.isInteger(t) && t >= -1 && t < CONFIG.kettle.spiceTrait.length;
  hunt.baitGrade = ok ? g : 0;
  hunt.baitColor = ok ? c : -1;
  hunt.baitTrait = ok ? t : -1;
  hunt.pips = Number.isInteger(s.pips) ? Math.max(1, Math.min(CONFIG.pips.count, s.pips)) : CONFIG.pips.count;
  hunt.corks = Number.isInteger(s.corks) ? Math.max(0, Math.min(TT.corks, s.corks)) : TT.corks;
  // Canisters are not tied to cart slots (a catch can be dropped at a post, its canister rides on).
  hunt.canisters = Number.isInteger(s.canisters) ? Math.max(0, Math.min(CANISTER_MAX, s.canisters)) : 0;
  const f = Number.isInteger(s.canisterFuel) ? s.canisterFuel : hunt.canisters * TT.canister;
  hunt.canisterFuel = Math.max(hunt.canisters * TT.canister, Math.min(hunt.canisters * TT.canister * 2, f));
  hunt.corked = hunt.canistersBanked = 0;
  hunt.smear = hunt.reverse = hunt.faintCard = 0;
  hunt.knocks = hunt.faints = hunt.dropped = 0;
  violations.length = 0;
}

// The saved part of the hunt (written on save events, never per frame).
export function huntSave() {
  const cart = [];
  for (let i = 0; i < hunt.cartCount; i++) cart.push({ color: hunt.cartColor[i], big: hunt.cartBig[i] === 1, gene: hunt.cartGene[i] });
  return { nets: hunt.nets, cart, delivered: Array.from(hunt.delivered), bigDelivered: hunt.bigDelivered, bait: hunt.bait, pips: hunt.pips,
    baitColor: hunt.baitColor, baitTrait: hunt.baitTrait, baitGrade: hunt.baitGrade, corks: hunt.corks, canisters: hunt.canisters, canisterFuel: hunt.canisterFuel };
}

function pushCart(color, big, gene) {
  hunt.cartColor[hunt.cartCount] = color;
  hunt.cartBig[hunt.cartCount] = big ? 1 : 0;
  hunt.cartGene[hunt.cartCount] = gene | 0;
  hunt.cartCount++;
  hunt.cartVersion++;
}

// actions: action presses since the last step; tools: clamp, throw and drop presses.
// A player lying down after a launch can do nothing until they are up.
// HOT
export function stepHunt(dt, pl, actions, tools) {
  hunt.cooldown = Math.max(0, hunt.cooldown - dt);
  hunt.smear = Math.max(0, hunt.smear - dt);
  hunt.reverse = Math.max(0, hunt.reverse - dt);
  hunt.faintCard = Math.max(0, hunt.faintCard - dt);
  hunt.nets += takePickedUp();
  hunt.clamps += takeClampsPicked();
  const room = hunt.cartCount < hunt.capacity;
  hunt.tieTarget = room && pl.down <= 0 ? nearestTangled(pl.x, pl.z, CONFIG.tie.range) : -1;
  hunt.netted = room && hunt.tieTarget < 0 ? nearestTangled(pl.x, pl.z, CONFIG.tie.near) : -1;
  if (pl.down > 0) return;
  // 5c.1: riding the Elder, nothing else is used; the action input clips the harness on when it can.
  // 6a.1: nor in a race.
  if (rodeo.riding || ranch.racing >= 0) return;
  if (actions > 0 && rodeo.canClip) {
    rodeo.ask += actions;
    return;
  }
  if (tools.clamp > 0) useClamp(pl);
  if (tools.throws > 0) useBait(pl, true);
  if (tools.drops > 0) useBait(pl, false);
  if (tools.cork > 0) useCork(pl);
  if (tools.leaf > 0) eatLeaf();
  if (actions === 0) return;
  if (hunt.tieTarget >= 0) tie(actions);
  else fire(pl);
}

// HOT
function tie(taps) {
  const u = pool[hunt.tieTarget];
  const color = u.color;
  const big = u.big;
  const gene = u.gene;
  const corked = u.bloat === CORKED;
  if (!addTaps(hunt.tieTarget, taps)) return;
  pushCart(color, big, gene);
  // 5d: a tie keeps the unicorn's colour and traits in the trait book.
  keepUnicorn(color, gene);
  // 4b: a corked unicorn tied before the pop gives its gas as a fuel canister in the cart.
  if (corked) {
    hunt.canisters++;
    hunt.canisterFuel += TT.canister * (big ? 2 : 1);
    hunt.cartVersion++;
    markEvent('canister');
  }
  hunt.tieTarget = -1;
  hunt.netted = -1;
}

// True when a Peppermint Leaf can be eaten now (4c.2): one held and a knockdown pip missing.
// (stepHunt skips tools while knocked down.)
// HOT
export function canEatLeaf() {
  return CONFIG.treats.enabled && hunt.pips < CONFIG.pips.count && crops.store[CONFIG.treats.leaf] > 0;
}

// A Peppermint Leaf eaten in the field refills one knockdown pip (GDD 7).
// HOT
function eatLeaf() {
  if (!canEatLeaf()) return;
  crops.store[CONFIG.treats.leaf]--;
  crops.version++;
  crops.dirty = true;
  hunt.pips++;
  hunt.leaves++;
  markEvent('leaf');
}

// The Toot Tap (4b): corks the nearest bloated unicorn in reach; nothing (no cork used) when
// none is in reach.
// HOT
function useCork(pl) {
  if (!TT.enabled || hunt.corks <= 0) return;
  const i = corkTarget(pl.x, pl.z);
  if (i < 0) return;
  corkIt(i);
  hunt.corks--;
  hunt.corked++;
  markEvent('cork');
}

// HOT
function fire(pl) {
  if (hunt.cooldown > 0 || hunt.nets <= 0) return;
  const a = aimHelp(pl);
  if (hunt.netted >= 0 && !aimed) return;
  if (!fireNet(pl.x, pl.z, -Math.sin(a), -Math.cos(a))) return;
  hunt.nets--;
  hunt.cooldown = CONFIG.net.cooldown;
}

// The way a net flies (owner 2026-12-10): the player's own aim, or, with a unicorn close to it, the
// way to where she will be when the net gets there.
// aimed: the last look found a unicorn to fire at.
let aimed = false;
// HOT
function aimHelp(pl) {
  aimed = false;
  let best = pl.facing;
  let bestOff = (CONFIG.net.aimHelpDeg * Math.PI) / 180;
  if (bestOff <= 0) return best;
  for (const u of pool) {
    if (u.state === FREE || u.state === TANGLED || u.state === ROCKET) continue;
    const dx = u.x - pl.x;
    const dz = u.z - pl.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d > CONFIG.net.range) continue;
    const lead = (d / CONFIG.net.speed) * CONFIG.loop.stepHz;
    const there = Math.atan2(-dx - (u.x - u.prevX) * lead, -dz - (u.z - u.prevZ) * lead);
    const off = Math.min(turn(Math.atan2(-dx, -dz), pl.facing), turn(there, pl.facing));
    if (off >= bestOff) continue;
    bestOff = off;
    best = there;
    aimed = true;
  }
  return best;
}

// The angle between two headings, radians, 0 to half a turn.
// HOT
function turn(a, b) {
  const d = a - b;
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
}

// One clamp set down just ahead of the player.
// HOT
function useClamp(pl) {
  if (hunt.clamps <= 0) return;
  const a = CONFIG.clamp.placeAhead;
  if (!placeClamp(pl.x - Math.sin(pl.facing) * a, pl.z - Math.cos(pl.facing) * a, pl.facing)) return;
  hunt.clamps--;
}

// One portion: thrown along the facing (splits into bits), or dropped at the feet.
// HOT
function useBait(pl, thrown) {
  if (hunt.bait <= 0) return;
  const dx = -Math.sin(pl.facing);
  const dz = -Math.cos(pl.facing);
  const ok = thrown ? throwBait(pl.x, pl.z, dx, dz) : dropBait(pl.x, pl.z, hunt.baitColor, hunt.baitTrait, hunt.baitGrade);
  if (ok) hunt.bait--;
}

// A gas jet hit the player (gas.js decides when; this applies it). GDD 5.
// HOT
export function applyGas(effect, pl, fromX, fromZ) {
  // Effect indices as in CONFIG.gas.tells: 0 launch, 1 smear, 2 reverse.
  if (effect === 1) hunt.smear = G.smearTime;
  else if (effect === 2) hunt.reverse = G.reverseTime;
  else knockdown(pl, fromX, fromZ);
}

// Launch: the player is thrown away from the unicorn and lies down, the newest
// catch drops out of the cart and bolts, and one pip is used. The last pip faints.
// HOT
function knockdown(pl, fromX, fromZ) {
  hunt.knocks++;
  markEvent('knock');
  hunt.tieTarget = -1;
  hunt.netted = -1;
  const dx = pl.x - fromX;
  const dz = pl.z - fromZ;
  const d = Math.hypot(dx, dz) || 1;
  pl.down = G.downTime;
  pl.vx = (dx / d) * G.launchSpeed;
  pl.vz = (dz / d) * G.launchSpeed;
  dropNewestCatch(pl);
  hunt.pips--;
  if (hunt.pips <= 0) faint(pl);
}

// HOT
function dropNewestCatch(pl) {
  if (hunt.cartCount === 0) return;
  hunt.cartCount--;
  hunt.cartVersion++;
  hunt.dropped++;
  const f = CONFIG.cart.follow;
  releaseFromCart(pl.x + Math.sin(pl.facing) * f, pl.z + Math.cos(pl.facing) * f, hunt.cartColor[hunt.cartCount], hunt.cartBig[hunt.cartCount] === 1, hunt.cartGene[hunt.cartCount]);
}

// Faint: wake in the barn, the cargo is lost, pips refill (GDD 5).
function faint(pl) {
  hunt.faints++;
  hunt.cartCount = 0;
  hunt.canisters = 0;
  hunt.canisterFuel = 0;
  hunt.cartVersion++;
  hunt.pips = CONFIG.pips.count;
  hunt.smear = hunt.reverse = 0;
  hunt.faintCard = CONFIG.pips.faintCard;
  resetPlayer(pl, CONFIG.player.spawnX, CONFIG.player.spawnZ);
}

// Nets and pips back to full (barn and pickup posts). Returns true when anything changed.
// HOT
function refill() {
  // Missed nets too: six lying unseen in the field left a player with none for good (R2).
  recallNets();
  const c = netCounts();
  const full = CONFIG.net.count - c.flying - c.pending;
  const changed = hunt.nets !== full || hunt.pips !== CONFIG.pips.count || hunt.corks !== TT.corks;
  takeSpent();
  hunt.nets = full;
  hunt.pips = CONFIG.pips.count;
  hunt.corks = TT.corks;
  return changed;
}

// At a pickup post: nets and pips refill (GDD 5). Returns true when anything changed.
export function refillAtPost() {
  return refill();
}

// A post-panel pick for slot k of post p (owner grill 2026-12-07 22:00): a held unicorn
// is fetched into the cart when it has room; an empty slot takes the newest cart catch.
export function postPick(p, k) {
  const i = p * CONFIG.posts.hold + k;
  if (posts.heldColor[i] >= 0) {
    if (hunt.cartCount >= hunt.capacity) return;
    const code = takeFromPost(i);
    pushCart(code >> 1, (code & 1) === 1, posts.takenGene);
    markEvent('fetch');
    return;
  }
  if (hunt.cartCount === 0) return;
  const n = hunt.cartCount - 1;
  if (!putInPost(i, hunt.cartColor[n], hunt.cartBig[n] === 1, hunt.cartGene[n])) return;
  hunt.cartCount = n;
  hunt.cartVersion++;
  markEvent('dropoff');
}

// True when the cart holds a wild-caught catch of colour c (bounty board, 3b.3; bred ones,
// 3c, never count).
// HOT
export function cartHas(c) {
  for (let i = 0; i < hunt.cartCount; i++) if (hunt.cartColor[i] === c && !isBred(hunt.cartGene[i])) return true;
  return false;
}

// Takes the first wild-caught cart catch of colour c out (the rest keep their order). Returns
// 1 when it was big, 0 when not, -1 when the cart has none.
export function takeCartColor(c) {
  let i = 0;
  while (i < hunt.cartCount && (hunt.cartColor[i] !== c || isBred(hunt.cartGene[i]))) i++;
  if (i === hunt.cartCount) return -1;
  const big = hunt.cartBig[i];
  for (let j = i + 1; j < hunt.cartCount; j++) {
    hunt.cartColor[j - 1] = hunt.cartColor[j];
    hunt.cartBig[j - 1] = hunt.cartBig[j];
    hunt.cartGene[j - 1] = hunt.cartGene[j];
  }
  hunt.cartCount--;
  hunt.cartVersion++;
  return big;
}

// At the barn: unload the cart into free pen slots, then the intake (a catch that does not
// fit either stays in the cart), refill nets and pips and bring clamps home (4d: bait is no
// longer restocked here; it comes from the kettle). Returns true when anything changed.
export function deliverAtBarn() {
  let changed = unloadIntoPens();
  // 4b: fuel canisters bank as Rainbow Fuel at the barn (whether or not their unicorns fit).
  if (hunt.canisters > 0) {
    bankResource(FUEL, hunt.canisterFuel);
    hunt.canistersBanked += hunt.canisters;
    hunt.canisters = 0;
    hunt.canisterFuel = 0;
    hunt.cartVersion++;
    changed = true;
  }
  if (refill()) changed = true;
  hunt.clamps += recallClamps();
  const clamps = CONFIG.clamp.count - clampsHolding();
  if (hunt.clamps !== clamps) changed = true;
  return changed;
}

// Moves cart catches into pens in cart order; the ones left are compacted in place.
function unloadIntoPens() {
  let w = 0;
  for (let i = 0; i < hunt.cartCount; i++) {
    const color = hunt.cartColor[i];
    const big = hunt.cartBig[i];
    const gene = hunt.cartGene[i];
    if (placeInPen(color, big === 1, gene, false)) {
      hunt.delivered[color]++;
      hunt.bigDelivered += big;
      hunt.deliveredTotal++;
      continue;
    }
    hunt.cartColor[w] = color;
    hunt.cartBig[w] = big;
    hunt.cartGene[w] = gene;
    w++;
  }
  const moved = w !== hunt.cartCount;
  if (moved) {
    hunt.cartCount = w;
    hunt.cartVersion++;
  }
  return moved;
}

export function makeCart(scene, mats, geos) {
  cartMesh = new THREE.Mesh(geos.cart, mats.sprite);
  scene.add(cartMesh);
}

// The cart trails behind the player's drawn position.
// HOT
export function drawCart(playerMesh) {
  // 6a.1: unhitched for a race.
  cartMesh.visible = ranch.racing < 0;
  const h = playerMesh.rotation.y;
  cartMesh.position.set(playerMesh.position.x + Math.sin(h) * CONFIG.cart.follow, 0, playerMesh.position.z + Math.cos(h) * CONFIG.cart.follow);
  cartMesh.rotation.y = h;
  cartMesh.updateMatrixWorld();
}

// Always-true rules, checked every step in test runs. Allocates only on a failure
// (and for the pool counts, which run in test runs only).
export function checkInvariants(pl) {
  if (violations.length > 50) return;
  const c = netCounts();
  const total = hunt.nets + c.flying + c.landed + c.spent + c.pending;
  if (total !== CONFIG.net.count || hunt.nets < 0) violations.push('nets ' + hunt.nets + '+' + c.flying + '+' + c.landed + '+' + c.spent + '+' + c.pending + ' != ' + CONFIG.net.count);
  if (hunt.cartCount < 0 || hunt.cartCount > hunt.capacity) violations.push('cart ' + hunt.cartCount + ' of ' + hunt.capacity);
  const k = clampCounts();
  if (hunt.clamps + k.set + k.hold + k.sprung + k.pending !== CONFIG.clamp.count || hunt.clamps < 0) violations.push('clamps ' + hunt.clamps + '+' + k.set + '+' + k.hold + '+' + k.sprung + '+' + k.pending);
  if (!k.holdOk) violations.push('held unicorn not at its clamp');
  if (hunt.pips < 1 || hunt.pips > CONFIG.pips.count) violations.push('pips ' + hunt.pips);
  if (hunt.bait < 0 || hunt.bait > CONFIG.bait.stack) violations.push('bait ' + hunt.bait);
  if (hunt.baitGrade === 0 ? hunt.baitColor !== -1 || hunt.baitTrait !== -1 : hunt.baitColor < 0) violations.push('bait recipe ' + hunt.baitColor + '/' + hunt.baitTrait + '/' + hunt.baitGrade);
  if (hunt.corks < 0 || hunt.corks > TT.corks) violations.push('corks ' + hunt.corks);
  if (hunt.canisters < 0 || hunt.canisterFuel < hunt.canisters * TT.canister || hunt.canisterFuel > hunt.canisters * TT.canister * 2) violations.push('canisters ' + hunt.canisters + ' fuel ' + hunt.canisterFuel);
  for (const u of pool) {
    if (u.state === FREE) continue;
    if (!(u.meter >= 0 && u.meter <= 1)) violations.push('meter ' + u.meter);
    if (u.state === TANGLED && !(u.window <= u.windowMax && u.window > -0.1)) violations.push('window ' + u.window);
    if (Math.hypot(u.x, u.z) > EDGE + 1) violations.push('unicorn outside world');
  }
  if (Math.hypot(pl.x, pl.z) > EDGE) violations.push('player outside world');
  if (fairness.badBolts > 0) violations.push('bolt without a full tell: ' + fairness.badBolts);
  if (fairness.badJets > 0) violations.push('gas jet without a full tell: ' + fairness.badJets);
  if (fairness.badPops > 0) violations.push('cork pop without a full tell: ' + fairness.badPops);
  for (const u of pool) {
    if (u.state === FREE) continue;
    if (u.bloat === CORKED && !(u.cork > 0 && u.cork <= TT.corkTime)) violations.push('cork ' + u.cork);
    if (u.bloat !== CORKED && u.cork !== 0) violations.push('cork clock on an uncorked unicorn');
  }
}

// Test hook only: breaks one rule so the monitor itself is proven to fire.
export function breakInvariantForTest() {
  hunt.nets = -1;
}
