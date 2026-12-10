// ===== GUIDED FIRST TRIP =====
// Batch 5e.1 (GDD 9 and 14 items 280 to 292): on a new save the old poacher walks the player
// through one loop, one short prompt per step: leave the yard, net, tie, haul home, send to the
// harvester, pop, collect the debris, open the counter, then a goodbye. A step's prompt card shows
// 6 s when it starts and again every 45 s of play without progress; it waits while a Company
// card is up. Steps go back when the loop breaks (a lost catch, nothing left to send). Skippable
// from the pause menu. Saves from before 5e.1 have played: no guide. Play time only.
// 5e.2 (GDD 14 items 294 on): the old poacher's line once after each gear unlock (waders: the
// bog, earmuffs: the caverns, suit: the volcano, harness: the Elder), on the same card after the
// Company card and after a first-trip card already showing; never for gear loaded from a save.
import { CONFIG } from './config.js';
import { hunt } from './hunt.js';
import { harv, IDLE } from './harvester.js';
import { ranch, SHOP } from './ranch.js';
import { shop } from './shop.js';
import { rodeo } from './rodeo.js';
import { elder, DAZED, LED } from './elder.js';
import { netCounts } from './nets.js';
import { markEvent } from './perf.js';

const G = CONFIG.guide;
export const LEAVE = 0;
export const NET = 1;
export const TIE = 2;
export const HOME = 3;
export const SEND = 4;
export const POP = 5;
export const COLLECT = 6;
export const SPEND = 7;
export const DONE = 8;
export const STEPS = 9;
// Gear unlocks with a line (5e.2): waders, earmuffs, suit, harness.
export const UNLOCKS = 4;
// How to ride the Elder (owner 2026-12-10): near it with the harness, dazed, riding, tamed, and near
// it with no harness. The lines come after the unlock lines, on the same card, until one is tamed.
export const RIDES = 5;
const NEAR_IT = 0;
const SAT = 1;
const RIDING = 2;
const TAMED = 3;
const NO_HARNESS = 4;
// Nets (owner 2026-12-10): one has missed and lies there, and none left. After the ride lines.
export const NET_LINES = 2;
const MISSED = UNLOCKS + RIDES;
const NO_NETS = MISSED + 1;
// The one-time lessons (tips.js), after the net lines.
export const TIP0 = NO_NETS + 1;
export const TIPS = 28;

// on: the guide runs; step: the current step; showT: seconds its card has left; waitT: seconds
// since the card last showed; base*: counters at the step's start.
// 5e.2: gear: the gear bits seen so far; sayNext: unlock lines waiting (bits); say: the unlock line
// showing (-1 none); sayT: its seconds left.
export const guide = { rode: false, lesson: -1, throws: 0, missed: false, emptied: 0, empty: false, tips: 0, on: false, step: 0, showT: 0, waitT: 0, baseDelivered: 0, basePops: 0, version: 0, dirty: false, shows: 0, skipped: 0, backs: 0, gear: 0, sayNext: 0, say: -1, sayT: 0, said: 0 };

// A new run (no save): the guide starts. A save with a guide: as saved. A save without one
// (before 5e.1): off, that player has played.
export function resetGuide(save, fresh) {
  const s = save && typeof save === 'object' ? save : null;
  const step = s && Number.isInteger(s.step) && s.step >= 0 && s.step < STEPS ? s.step : 0;
  guide.on = G.enabled && (fresh || (s !== null && s.on === 1));
  guide.step = guide.on ? step : DONE;
  guide.baseDelivered = hunt.deliveredTotal;
  guide.basePops = harv.pops;
  guide.waitT = 0;
  guide.showT = guide.on ? G.showTime : 0;
  guide.shows = guide.skipped = guide.backs = guide.said = 0;
  guide.gear = gearBits();
  guide.rode = s !== null && s.rode === 1;
  guide.lesson = -1;
  guide.throws = 0;
  guide.missed = s !== null && s.missed === 1;
  guide.emptied = s !== null && Number.isInteger(s.emptied) && s.emptied > 0 ? s.emptied : 0;
  guide.empty = false;
  guide.tips = s !== null && Number.isInteger(s.tips) && s.tips > 0 && s.tips < 1 << TIPS ? s.tips : 0;
  guide.sayNext = 0;
  guide.say = -1;
  guide.sayT = 0;
  guide.dirty = false;
  guide.version++;
}

export function guideSave() {
  return { on: guide.on ? 1 : 0, step: guide.step, rode: guide.rode ? 1 : 0, missed: guide.missed ? 1 : 0, emptied: guide.emptied, tips: guide.tips };
}

// Skip from the pause menu: the guide ends for this save.
export function skipGuide() {
  if (!guide.on) return;
  guide.on = false;
  guide.showT = 0;
  guide.skipped++;
  guide.dirty = true;
  guide.version++;
}

// The gear owned, one bit each: waders, earmuffs, suit, harness.
// HOT
function gearBits() {
  return (shop.waders === 1 ? 1 : 0) | (shop.earmuffs === 1 ? 2 : 0) | (shop.suit === 1 ? 4 : 0) | (shop.harness === 1 ? 8 : 0);
}

// The ride's lesson for now, said when it changes; the first is not said again in one visit unless
// the Elder threw the rider off. A tame one, now or from a save, ends the lessons for good.
// HOT
function stepRideLessons(pl) {
  if (guide.rode) return;
  let k = -1;
  const dx = elder.x - pl.x;
  const dz = elder.z - pl.z;
  if (elder.on && elder.phase >= LED) k = TAMED;
  else if (rodeo.riding) k = RIDING;
  else if (!elder.on) guide.lesson = -1;
  else if (dx * dx + dz * dz < G.elderNear * G.elderNear) k = shop.harness !== 1 ? NO_HARNESS : elder.phase === DAZED ? SAT : NEAR_IT;
  if (rodeo.throws !== guide.throws) {
    guide.throws = rodeo.throws;
    guide.lesson = -1;
  }
  if (k === -1 || k === guide.lesson || (k === NEAR_IT && guide.lesson !== -1)) return;
  guide.lesson = k;
  if (k === TAMED) {
    guide.rode = true;
    guide.dirty = true;
    // Already tame when the save was loaded: nothing to say.
    if (rodeo.tames === 0) return;
  }
  sayLine(UNLOCKS + k);
}

// Nets: a missed one is picked back up by walking over it. Said at once, or after the line showing.
// HOT
function stepNetLines() {
  if (guide.missed && guide.emptied >= G.netSays) return;
  // One is netted: how to tie her comes first.
  if (hunt.tieTarget >= 0 || hunt.netted >= 0) return;
  const c = netCounts();
  const empty = hunt.nets === 0 && c.flying === 0;
  if (empty && !guide.empty && guide.emptied < G.netSays) {
    guide.emptied++;
    guide.missed = true;
    queueLine(NO_NETS);
  } else if (c.landed > 0 && !guide.missed) {
    guide.missed = true;
    queueLine(MISSED);
  }
  guide.empty = empty;
}

// HOT
function queueLine(k) {
  guide.dirty = true;
  if (guide.sayT > 0) {
    guide.sayNext |= 1 << k;
    return;
  }
  sayLine(k);
}

// HOT
function sayLine(k) {
  guide.say = k;
  guide.sayT = G.showTime;
  guide.said++;
  guide.version++;
  markEvent('guide');
}

// Lesson k of tips.js, said once for good; false while another card holds the place.
// HOT
export function sayTip(k) {
  if (guide.sayT > 0 || guide.sayNext !== 0 || (guide.on && guide.showT > 0)) return false;
  guide.tips |= 1 << k;
  guide.dirty = true;
  sayLine(TIP0 + k);
  return true;
}

// 5e.2: a new gear bit queues its line; one line shows at a time, after any Company card and any
// first-trip card already up; its time runs only while it shows. True while a line holds the card.
// HOT
function stepSay(dt, noticeUp) {
  const g = gearBits();
  if (g !== guide.gear) {
    guide.sayNext |= g & ~guide.gear;
    guide.gear = g;
  }
  if (guide.sayT > 0) {
    if (noticeUp) return true;
    guide.sayT = Math.max(0, guide.sayT - dt);
    if (guide.sayT === 0) {
      guide.say = -1;
      guide.version++;
    }
    return true;
  }
  if (guide.sayNext === 0 || noticeUp || (guide.on && guide.showT > 0)) return false;
  let k = 0;
  while (((guide.sayNext >> k) & 1) === 0) k++;
  guide.sayNext &= ~(1 << k);
  guide.say = k;
  guide.sayT = G.showTime;
  guide.said++;
  guide.version++;
  markEvent('guide');
  return true;
}

// HOT
function goTo(step) {
  if (step < guide.step) guide.backs++;
  guide.step = step;
  guide.baseDelivered = hunt.deliveredTotal;
  guide.basePops = harv.pops;
  guide.waitT = 0;
  guide.showT = G.showTime;
  // A line about nets gives way to the trip's next card.
  guide.sayNext &= ~((1 << MISSED) | (1 << NO_NETS));
  if (guide.say === MISSED || guide.say === NO_NETS) {
    guide.say = -1;
    guide.sayT = 0;
  }
  guide.shows++;
  guide.dirty = true;
  guide.version++;
  markEvent('guide');
}

// Something waiting at the pens, the intake or on the belt to send.
// HOT
function anythingToSend() {
  if (harv.phase !== IDLE || harv.queued > 0) return true;
  for (let i = 0; i < ranch.slotColor.length; i++) if (ranch.slotColor[i] >= 0) return true;
  return false;
}

// One play step: move on when the step is done, back when the loop broke, run the card timers.
// noticeUp: a Company card holds the slot (the prompt waits, its time paused).
// HOT
export function stepGuide(dt, pl, noticeUp) {
  if (G.enabled) {
    stepRideLessons(pl);
    stepNetLines();
  }
  const saying = G.enabled && stepSay(dt, noticeUp);
  if (!guide.on) return;
  const s = guide.step;
  if (s === LEAVE && Math.hypot(pl.x, pl.z) > G.leaveDist) goTo(NET);
  else if (s === NET && (hunt.tieTarget >= 0 || hunt.netted >= 0 || hunt.cartCount > 0)) goTo(hunt.cartCount > 0 ? HOME : TIE);
  else if (s === TIE && hunt.cartCount > 0) goTo(HOME);
  else if (s === TIE && hunt.tieTarget < 0 && hunt.netted < 0) goTo(NET);
  else if (s === HOME && hunt.deliveredTotal > guide.baseDelivered) goTo(SEND);
  else if (s === HOME && hunt.cartCount === 0) goTo(NET);
  else if (s === SEND && (harv.phase !== IDLE || harv.queued > 0)) goTo(POP);
  else if (s === SEND && !anythingToSend()) goTo(LEAVE);
  else if (s === POP && harv.pops > guide.basePops) goTo(COLLECT);
  else if (s === COLLECT && harv.debris === 0) goTo(SPEND);
  else if (s === SPEND && ranch.open === SHOP) goTo(DONE);
  if (noticeUp || saying) return;
  if (guide.showT > 0) {
    guide.showT = Math.max(0, guide.showT - dt);
    if (guide.showT > 0) return;
    guide.version++;
    if (guide.step === DONE) {
      guide.on = false;
      guide.dirty = true;
    }
    return;
  }
  guide.waitT += dt;
  if (guide.waitT < G.remindEvery) return;
  guide.waitT = 0;
  guide.showT = G.showTime;
  guide.shows++;
  guide.version++;
}

// True once when the guide wants a save; clears the flag.
export function takeGuideDirty() {
  const d = guide.dirty;
  guide.dirty = false;
  return d;
}

// Invariants: a card only while the guide runs, a step in range, DONE only while its card shows.
export function checkGuide(violations) {
  if (!guide.on && guide.showT > 0) violations.push('guide card while the guide is off');
  if (guide.step < 0 || guide.step >= STEPS) violations.push('guide step out of range ' + guide.step);
  if (guide.on && guide.step === DONE && guide.showT === 0) violations.push('guide stuck at its goodbye');
  if (guide.sayT > 0 && (guide.say < 0 || guide.say >= TIP0 + TIPS)) violations.push('unlock line ' + guide.say + ' showing');
}

// Planted faults (the monitor must fire): a card with the guide off; an unlock line out of range.
export function breakGuideForTest(kind) {
  if (kind === 'say') {
    guide.say = 99;
    guide.sayT = 3;
    return;
  }
  guide.on = false;
  guide.showT = 3;
}

export function guideInfo() {
  return { on: guide.on, step: guide.step, showT: guide.showT, waitT: guide.waitT, shows: guide.shows, skipped: guide.skipped, backs: guide.backs, say: guide.say, sayT: guide.sayT, sayNext: guide.sayNext, said: guide.said, tips: guide.tips };
}
