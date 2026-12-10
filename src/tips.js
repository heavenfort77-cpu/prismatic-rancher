// ===== TIPS =====
// One-time lessons (owner 2026-12-10: every item, pick-up and place is taught). The old poacher says
// how a thing works the first time it comes up, on his usual card, once in a save. Those about the
// ranch wait until the guided first trip is over. Order: the most urgent first (CONFIG.text tip0 on).
import { CONFIG } from './config.js';
import { guide, sayTip, TIPS } from './guide.js';
import { hunt, canEatLeaf } from './hunt.js';
import { jet } from './gas.js';
import { pool, SLOWED, FREE, BLOATED } from './unicorns.js';
import { crops } from './crops.js';
import { feed, HUNGRY } from './feed.js';
import { ranch, INTAKE, POST0, SHOP, BOARD, KETTLE, WORKER, MACHINE, DEN, HUT, BOOK, RACE, TOTE, OFFICE, PLOT0 } from './ranch.js';
import { shop } from './shop.js';
import { race, COUNT } from './race.js';
import { rodeo } from './rodeo.js';
import { inMud } from './mud.js';
import { ringAt, RING_BOG, RING_CAVERNS, RING_VOLCANO } from './world.js';

const G = CONFIG.guide;
const ALL = (1 << TIPS) - 1;
const PENS = CONFIG.pens.max;
const RIDE = 26;
const RARE = 27;
let wait = 0;
let quiet = 0;

// A run starts with no wait left from the last one.
export function resetTips() {
  wait = 0;
  quiet = 0;
}

// noticeUp: a Company card holds the slot.
// HOT
export function stepTips(dt, pl, noticeUp) {
  if (!G.enabled || guide.tips === ALL || noticeUp) return;
  wait -= dt;
  quiet -= dt;
  if (wait > 0) return;
  wait = G.tipLook;
  if (pl.down > 0 || rodeo.riding) return;
  for (let k = 0; k < TIPS; k++) {
    // What is happening this moment does not wait out the quiet after the last lesson.
    const now = k <= 5 || k === RIDE;
    if (((guide.tips >> k) & 1) === 1 || (quiet > 0 && !now) || !due(k, pl)) continue;
    if (sayTip(k)) quiet = G.tipGap;
    return;
  }
}

// Whether lesson k has come up now.
// HOT
function due(k, pl) {
  if (ranch.racing >= 0) return k === RIDE && race.phase === COUNT && race.mine;
  if (k <= 12) return field(k, pl);
  if (k === 13) return hungryPen();
  if (k === RARE) return out(pl) && rareNear(pl);
  return !guide.on && place(k);
}

// HOT
function field(k, pl) {
  switch (k) {
    case 0: return jet.on && hunt.tieTarget >= 0;
    case 1: return hunt.knocks > 0;
    case 2: return near(pl, false);
    case 3: return near(pl, true);
    case 4: return !guide.on && hunt.cartCount >= hunt.capacity;
    case 5: return canEatLeaf();
    case 6: return crops.actPick;
    case 7: return ranch.open >= POST0 && ranch.open < SHOP;
    case 8: return shop.waders !== 1 && ringAt(pl.x, pl.z) === RING_BOG && inMud(pl.x, pl.z);
    case 9: return shop.earmuffs !== 1 && ringAt(pl.x, pl.z) === RING_CAVERNS;
    case 10: return shop.suit !== 1 && ringAt(pl.x, pl.z) === RING_VOLCANO;
    case 11: return hunt.deliveredTotal >= 1 && hunt.clamps > 0 && out(pl);
    default: return hunt.deliveredTotal >= 2 && hunt.bait > 0 && out(pl);
  }
}

// Away from the yard with nothing in hand.
// HOT
function out(pl) {
  return !guide.on && hunt.tieTarget < 0 && pl.x * pl.x + pl.z * pl.z > G.leaveDist * G.leaveDist;
}

// A puffed-up unicorn near, or (slowed) a big one that has had its first net.
// HOT
function near(pl, slowed) {
  const r2 = G.tipNear * G.tipNear;
  for (let i = 0; i < pool.length; i++) {
    const u = pool[i];
    if (u.state === FREE || (u.x - pl.x) ** 2 + (u.z - pl.z) ** 2 > r2) continue;
    if (slowed ? u.state === SLOWED : u.bloat === BLOATED) return true;
  }
  return false;
}

// A unicorn near, from the fifth colour on.
// HOT
function rareNear(pl) {
  const r2 = G.tipNear * G.tipNear;
  for (const u of pool) {
    if (u.state !== FREE && CONFIG.rarity.steps[u.color] >= G.tipRare && (u.x - pl.x) ** 2 + (u.z - pl.z) ** 2 < r2) return true;
  }
  return false;
}

// HOT
function hungryPen() {
  for (let p = 0; p < PENS; p++) if (feed.phase[p] >= HUNGRY) return true;
  return false;
}

// The panel the player stands at.
// HOT
function place(k) {
  const o = ranch.open;
  if (o < 0) return false;
  switch (k) {
    case 14: return o < PENS && (ranch.slotColor[o * 2] >= 0 || ranch.slotColor[o * 2 + 1] >= 0);
    case 15: return o === INTAKE && (ranch.slotColor[o * 2] >= 0 || ranch.slotColor[o * 2 + 1] >= 0);
    case 16: return o === SHOP;
    case 17: return o === BOARD;
    case 18: return o === KETTLE;
    case 19: return o >= PLOT0;
    case 20: return o === WORKER;
    case 21: return o === MACHINE;
    case 22: return o === DEN;
    case 23: return o === HUT;
    case 24: return o === BOOK;
    case 25: return o === RACE || o === TOTE || o === OFFICE;
    default: return false;
  }
}
