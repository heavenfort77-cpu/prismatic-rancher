// ===== BOUNTY =====
// Batch 3b.3 (GDD 8): the bounty board beside the barn (box placeholder until the art pass).
// A few bounties are open at once, each asking for a wild-caught unicorn of one colour and
// paying Rainbow Fuel or Horn-Shrapnel (never steaks: ADR 0004). Stand at the board: a panel
// lists them; tap one or press 1, 2 or 3 to hand in a matching unicorn from the cart, the
// intake or a pen. An open bounty lasts a while (its swatch blinks near the end, the tell);
// a filled or ended one leaves an empty row that refills after a wait. Play time only.
// Bred foals (3c) never count: the board takes wild-caught unicorns only (GDD 8, GDD 14 item 44).
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { ranch, takeFromPen, bankResource, noteHandIn, INTAKE } from './ranch.js';
import { takeCartColor, cartHas } from './hunt.js';
import { isBred } from './genes.js';
import { markEvent } from './perf.js';

const B = CONFIG.bounty;
const P = CONFIG.pens;
const COLORS = CONFIG.rarity.colors.length;
export const SLOTS = B.slots;
// Per slot: colour (-1 = empty row), pay kind, pay, seconds left open, seconds until refill.
export const bounty = {
  color: new Int8Array(SLOTS), kind: new Uint8Array(SLOTS), pay: new Int32Array(SLOTS),
  left: new Float32Array(SLOTS), wait: new Float32Array(SLOTS),
  version: 0, dirty: false, notice: false, noticeT: 0, filled: 0, paid: new Int32Array(3),
};
let weightSum = 0;

export function makeBoard(scene, mats) {
  if (!B.enabled) return;
  for (let c = 0; c < COLORS; c++) weightSum += B.weights[c];
  let open = 0;
  for (let c = 0; c < COLORS; c++) if (B.weights[c] > 0) open++;
  if (B.weights.length !== COLORS || open < SLOTS) throw new Error('bounty weights: one per colour, at least one weighted colour per row');
  const [w, h, d] = B.size;
  const g = new THREE.BoxGeometry(w, h, d).translate(B.x, h / 2, B.z);
  const c = new THREE.Color(CONFIG.colors.board);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  const mesh = new THREE.Mesh(g, mats.solid);
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
}

// Fresh board (every row open) or the saved one. Valid saved rows load first; a row that
// is missing or wrong (steaks, a pay that does not match) opens fresh after them.
export function resetBounty(save) {
  const s = save && typeof save === 'object' && Array.isArray(save.rows) ? save.rows : null;
  bounty.color.fill(-1);
  for (let k = 0; k < SLOTS; k++) {
    bounty.left[k] = 0;
    bounty.wait[k] = -1;
    const r = s && Array.isArray(s[k]) ? s[k] : null;
    if (!r) continue;
    const c = r[0] | 0;
    const kind = r[1] | 0;
    if (c >= 0 && c < COLORS && (kind === 0 || kind === 2) && r[2] === payFor(kind, c) && r[3] > 0 && !openElsewhere(c, k)) {
      bounty.color[k] = c;
      bounty.kind[k] = kind;
      bounty.pay[k] = r[2];
      bounty.left[k] = Math.min(B.life, +r[3]);
      bounty.wait[k] = 0;
    } else if (c === -1 && r[4] >= 0) bounty.wait[k] = Math.min(B.refill, +r[4]);
  }
  for (let k = 0; k < SLOTS; k++) if (bounty.color[k] < 0 && bounty.wait[k] < 0) openRow(k);
  bounty.notice = false;
  bounty.noticeT = 0;
  bounty.filled = 0;
  bounty.paid.fill(0);
  bounty.dirty = false;
  bounty.version++;
}

export function bountySave() {
  const rows = [];
  for (let k = 0; k < SLOTS; k++) rows.push([bounty.color[k], bounty.kind[k], bounty.pay[k], Math.round(bounty.left[k] * 10) / 10, Math.round(bounty.wait[k] * 10) / 10]);
  return { rows };
}

// Opens row k with a new colour (not one already open) and its pay.
function openRow(k) {
  let c = pickColor();
  for (let tries = 0; tries < 8 && openElsewhere(c, k); tries++) c = pickColor();
  for (let j = 0; j < COLORS && openElsewhere(c, k); j++) if (B.weights[j] > 0) c = j;
  bounty.color[k] = c;
  bounty.kind[k] = Math.random() < B.fuelShare ? 0 : 2;
  bounty.pay[k] = payFor(bounty.kind[k], c);
  bounty.left[k] = B.life;
  bounty.wait[k] = 0;
  bounty.version++;
}

function pickColor() {
  let r = Math.random() * weightSum;
  for (let c = 0; c < COLORS; c++) {
    r -= B.weights[c];
    if (r < 0) return c;
  }
  return 0;
}

function openElsewhere(c, k) {
  for (let j = 0; j < SLOTS; j++) if (j !== k && bounty.color[j] === c) return true;
  return false;
}

// Pay for a colour, by resource kind (rarer pays more, GDD 6).
export function payFor(kind, c) {
  const step = CONFIG.rarity.steps[c];
  return kind === 0 ? B.fuelBase + B.fuelPerStep * step : B.shrapBase + B.shrapPerStep * step;
}

// True when x,z is at the board (its panel opens).
// HOT
export function atBoard(x, z) {
  return B.enabled && (x - B.x) * (x - B.x) + (z - B.z) * (z - B.z) <= B.radius * B.radius;
}

// True when the board's row k is ending (its swatch blinks: the tell before it closes).
// HOT
export function ending(k) {
  return bounty.color[k] >= 0 && bounty.left[k] <= B.warn;
}

// Where a unicorn of colour c can come from at the barn: 0 cart, 1 a ranch slot, -1 none.
// HOT
function sourceOf(c) {
  if (cartHas(c)) return 0;
  return slotWith(c) >= 0 ? 1 : -1;
}

// First ranch slot holding a wild-caught unicorn of colour c: the intake first, then the owned
// pens. Bred foals (3c) never count (GDD 8: bounties pay for wild-caught unicorns).
// HOT
function slotWith(c) {
  const base = INTAKE * P.slots;
  for (let k = 0; k < CONFIG.intake.slots; k++) if (ranch.slotColor[base + k] === c && !isBred(ranch.slotGene[base + k])) return base + k;
  for (let i = 0; i < ranch.pens * P.slots; i++) if (ranch.slotColor[i] === c && !isBred(ranch.slotGene[i])) return i;
  return -1;
}

// True when row k is open and a matching unicorn is at hand.
// HOT
export function canHandIn(k) {
  return k >= 0 && k < SLOTS && bounty.color[k] >= 0 && sourceOf(bounty.color[k]) >= 0;
}

// Hands in a matching unicorn for row k and pays it (big types pay more). True on a hand-in.
export function handIn(k) {
  if (!canHandIn(k)) return false;
  const c = bounty.color[k];
  let big = false;
  if (sourceOf(c) === 0) big = takeCartColor(c) === 1;
  else {
    const code = takeFromPen(slotWith(c));
    if (code < 0) return false;
    big = (code & 1) === 1;
    noteHandIn();
  }
  const pay = bounty.pay[k] * (big ? B.bigMult : 1);
  bankResource(bounty.kind[k], pay);
  bounty.paid[bounty.kind[k]] += pay;
  bounty.filled++;
  bounty.color[k] = -1;
  bounty.wait[k] = B.refill;
  bounty.notice = true;
  bounty.noticeT = B.noticeTime;
  bounty.dirty = true;
  bounty.version++;
  ranch.dirty = true;
  markEvent('bounty');
  return true;
}

// Board clocks, play time only: open rows run down and close; empty rows refill.
// HOT
export function stepBounty(dt) {
  if (!B.enabled) return;
  for (let k = 0; k < SLOTS; k++) {
    if (bounty.color[k] >= 0) {
      const was = bounty.left[k] <= B.warn;
      bounty.left[k] -= dt;
      if (bounty.left[k] <= 0) {
        bounty.color[k] = -1;
        bounty.left[k] = 0;
        bounty.wait[k] = B.refill;
        bounty.dirty = true;
        bounty.version++;
      } else if (!was && bounty.left[k] <= B.warn) bounty.version++;
    } else {
      bounty.wait[k] -= dt;
      if (bounty.wait[k] <= 0) {
        openRow(k);
        bounty.dirty = true;
      }
    }
  }
  if (bounty.noticeT <= 0) return;
  bounty.noticeT -= dt;
  if (bounty.noticeT > 0) return;
  bounty.noticeT = 0;
  bounty.notice = false;
  bounty.version++;
}

// True once when the board wants a save; clears the flag.
export function takeBountyDirty() {
  const d = bounty.dirty;
  bounty.dirty = false;
  return d;
}

// Always-true board rules, checked every step in test runs. Allocates only on a failure.
export function checkBounty(violations) {
  for (let k = 0; k < SLOTS; k++) {
    const c = bounty.color[k];
    if (c < -1 || c >= COLORS) violations.push('bounty colour ' + c);
    if (c < 0) {
      if (!(bounty.wait[k] > -1 && bounty.wait[k] <= B.refill)) violations.push('bounty wait ' + bounty.wait[k]);
      continue;
    }
    if (bounty.kind[k] === 1) violations.push('bounty pays steaks (ADR 0004)');
    if (bounty.pay[k] !== payFor(bounty.kind[k], c)) violations.push('bounty pay ' + bounty.pay[k]);
    if (!(bounty.left[k] > 0 && bounty.left[k] <= B.life)) violations.push('bounty left ' + bounty.left[k]);
    if (openElsewhere(c, k)) violations.push('bounty colour twice ' + c);
  }
  if (bounty.paid[1] !== 0) violations.push('bounty paid steaks');
}

// Test hook only (writer): sets row k to colour c (pay kind 0 or 2, seconds left; another row
// asking for c empties, as the board never asks twice), or empties it
// (c = -1, left = seconds until refill).
export function setBountyForTest(k, c, kind, left) {
  if (k < 0 || k >= SLOTS) return;
  for (let j = 0; j < SLOTS; j++) {
    if (j === k || c < 0 || bounty.color[j] !== c) continue;
    bounty.color[j] = -1;
    bounty.left[j] = 0;
    bounty.wait[j] = B.refill;
  }
  bounty.color[k] = c;
  if (c >= 0) {
    bounty.kind[k] = kind;
    bounty.pay[k] = payFor(kind, c);
    bounty.left[k] = left;
    bounty.wait[k] = 0;
  } else {
    bounty.left[k] = 0;
    bounty.wait[k] = left;
  }
  bounty.version++;
}

// Test hook: a snapshot of the board.
export function bountyInfo() {
  return { color: Array.from(bounty.color), kind: Array.from(bounty.kind), pay: Array.from(bounty.pay), left: Array.from(bounty.left), wait: Array.from(bounty.wait), filled: bounty.filled, paid: Array.from(bounty.paid), notice: bounty.notice };
}
