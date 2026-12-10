// ===== TESTBOT =====
// In-page bot for perf and soak runs (test hook only, never on without ?test).
// Steering from outside the page sent new numbers into it ten times a second; it is
// done here instead, so the harness only reads state. Modes: off, run, hunt, yard, econ.
// econ (3b.3 tuning): plays the loop as an average player would: roams a ring, sneaks up,
// nets and ties wild unicorns, hauls them home, hands in bounties, harvests everything,
// taps the pop, collects the debris and buys at the counter as soon as it can. Yard chores
// (hand-in, send, buy) are called directly at the barn; the few seconds of walking between
// the board, the gates and the counter are not played (stated in the tuning report).
// 4c.3: it keeps pens 0 to 2 (trim, tap, breed) and harvests the rest; at each yard visit it
// feeds the kept pens grass from the bin, harvests and resows every plot with grass, collects
// the tap tank, walks to the trim pen and trims grown horns with the trim tap (half in the
// sweet zone), and buys a plot only after a kept pen went unfed for want of grass.
import { CONFIG } from './config.js';
import { input } from './input.js';
import { ranch, penFilled, placeInPen } from './ranch.js';
import { harv, trySend, nearestDebris, IDLE, TAP } from './harvester.js';
import { hunt } from './hunt.js';
import { groundNets } from './nets.js';
import { pool, FREE, TANGLED, FLEE } from './unicorns.js';
import { buy, maxed, shop, WADERS, PEN, BELT, PLOT } from './shop.js';
import { bounty, handIn, canHandIn, SLOTS } from './bounty.js';
import { feed, feedUnit, wantsFeed } from './feed.js';
import { crops, ripe, plotPick } from './crops.js';
import { sustain, collect, grownIn, BREED, TAP as TAP_MODE, TRIM } from './sustain.js';
import { breed } from './breed.js';
import { penX, gateZ } from './yard.js';
import { elder } from './elder.js';
import { race, OFF as RACE_OFF, racerAim, buckAim, canStart } from './race.js';
import { RACE, OFFICE } from './ranch.js';

const RADIUS = 160;
// Perf bot cave mode (5a.1): the same hunting loop circling in Rock-Candy Caverns.
const CAVE_RADIUS = 400;
// Perf bot volcano mode (5b.2): hunting while running circles of this radius round the Elder, so it
// keeps the player in sight, blasts and stamps craters (the bot runs out of most blast rings).
const VOLCANO_RADIUS = 560;
const ELDER_CIRCLE = 20;
let mode = 'off';
let fireTimer = 0;
let toolTimer = 0;
let toolTurn = 0;
// Seconds between clamp, throw and drop presses in hunt mode (so the heavy scene uses every tool).
const TOOL_EVERY = 2.5;
// Yard mode circuit (x, z pairs): past the pen gates, through the debris spill area, back.
const YARD_PATH = [10, 4, 21, 9, 23, 15, 19, 16, 12, 7];
let waypoint = 0;

// Economy bot state, read by the harness through econInfo().
const E = {
  phase: 0, trip: 0, tripT: 0, angle: 0, ring: 0, mash: 0, fire: 0, target: -1, yardT: 0, leg: 0, pops: -1, tapThis: false, arrived: false, lastX: 0, lastZ: 0, stuckT: 0, dodge: 0, dodgeSide: 1,
  log: [], t: 0, catches: 0, bog: 0,
};
// Economy bot phases.
const ROAM = 0;
const HOME = 1;
const YARD = 2;
// Trip plan: ring radius per trip, repeating (meadow, meadow, bog edge); bog trips go past 160.
const TRIP_RINGS = [90, 120, 175];
// Seconds between mash taps (about 7 a second, an average player).
const MASH_EVERY = 0.14;
// Net range the bot fires from, and the distance it starts walking (quiet) at.
const FIRE_AT = 9;
const SNEAK_AT = 26;
// A trip ends after this many seconds even with room in the cart.
const TRIP_MAX = 300;
// Barn stand point and debris collection point.
const HOME_X = 0;
const HOME_Z = 7;
const tmpD = { x: 0, z: 0 };
// Home route: a ring clear of the yard (pens reach x 41) and the south-west angle to come in at.
const AROUND = 48;
const GATE_ANGLE = Math.atan2(32, -32);
// Pop-tap skill: share of pops the bot taps in the sweet zone (an average player; a miss pays normal).
const TAP_HIT = 0.5;
// 4c.3: kept pens and their modes (pen index = position); pens past these are harvested.
const KEEP = [TRIM, TAP_MODE, BREED];
const TRIM_PEN = 0;
const TAP_PEN = 1;
const GRASS = CONFIG.crops.grass;

// Race mode (6a.1): starts a race at the gate and runs its lane (metres from the centre line) with
// the stick pushed this far; 6a.2: counters this share of bucks, and boosts whenever it can.
const raceBot = { lane: 0, push: 1, counter: 0, boost: false, roll: 0, was: 0 };

export function setAutoBot(m, lane, push, counter, boost) {
  raceBot.counter = counter || 0;
  raceBot.boost = !!boost;
  raceBot.was = 0;
  raceBot.lane = lane || 0;
  raceBot.push = push || 1;
  mode = m === 'race' || m === 'run' || m === 'hunt' || m === 'cave' || m === 'volcano' || m === 'yard' || m === 'econ' ? m : 'off';
  E.phase = ROAM;
  E.trip = 0;
  E.tripT = 0;
  E.t = 0;
  E.log.length = 0;
  E.catches = 0;
  E.bog = 0;
  E.target = -1;
  E.ring = TRIP_RINGS[0];
  E.arrived = false;
  E.angle = 0;
  E.short = 0;
  E.unfed = false;
  E.trims = -1;
  E.trimHit = false;
  E.grassMin = 1e9;
  waypoint = 0;
  input.bot.active = mode !== 'off';
  fireTimer = 0;
  toolTimer = 0;
  toolTurn = 0;
}

// Runs along the meadow/bog boundary (in hunt mode: fires every 0.1 s and uses a
// clamp, a throw or a drop every TOOL_EVERY seconds, in turn).
// HOT
export function stepAutoBot(pl, dt) {
  if (mode === 'off') return;
  if (mode === 'yard') {
    stepYard(pl);
    return;
  }
  if (mode === 'econ') {
    stepEcon(pl, dt);
    return;
  }
  if (mode === 'race') {
    stepRaceBot();
    return;
  }
  // Circles round the barn, or in volcano mode round the Elder while it is there.
  const round = mode === 'volcano' && elder.on;
  const cx = round ? elder.x : 0;
  const cz = round ? elder.z : 0;
  const r = Math.hypot(pl.x - cx, pl.z - cz) || 1;
  const want = round ? ELDER_CIRCLE : mode === 'cave' ? CAVE_RADIUS : mode === 'volcano' ? VOLCANO_RADIUS : RADIUS;
  const pull = (want - r) * 0.05;
  const ax = -(pl.z - cz) / r + ((pl.x - cx) / r) * pull;
  const az = (pl.x - cx) / r + ((pl.z - cz) / r) * pull;
  const b = input.bot;
  b.active = true;
  b.x = ax;
  b.z = az;
  b.run = true;
  b.aimX = ax;
  b.aimZ = az;
  if (mode !== 'hunt' && mode !== 'cave' && mode !== 'volcano') return;
  stepTools(dt);
  fireTimer -= dt;
  if (fireTimer > 0) return;
  fireTimer = CONFIG.net.cooldown / 3.5;
  input.actions++;
}

// HOT
function stepRaceBot() {
  const b = input.bot;
  b.active = true;
  b.run = false;
  b.aimX = b.aimZ = 0;
  if (race.phase === RACE_OFF || !race.mine) {
    b.x = b.z = 0;
    // R1: from the office's menu to the race desk.
    if (ranch.open === OFFICE && race.open) input.pick = 1;
    if (ranch.open === RACE && canStart()) input.pick = 2;
    return;
  }
  if (raceBot.boost && race.charge >= 1) input.actions++;
  const k = buckAim(tmpD);
  if (k === 1 && raceBot.was !== 1) raceBot.roll = Math.random();
  raceBot.was = k;
  // Only the shove itself is steered against (below 0: only the tell, which counters nothing).
  if (k === (raceBot.counter < 0 ? 1 : 2) && raceBot.roll < Math.abs(raceBot.counter)) {
    b.x = tmpD.x;
    b.z = tmpD.z;
    return;
  }
  racerAim(raceBot.lane, tmpD);
  b.x = tmpD.x * raceBot.push;
  b.z = tmpD.z * raceBot.push;
}

// HOT
function stepTools(dt) {
  toolTimer -= dt;
  if (toolTimer > 0) return;
  toolTimer = TOOL_EVERY;
  const t = input.tools;
  if (toolTurn === 0) t.clamp++;
  else if (toolTurn === 1) t.throws++;
  else t.drops++;
  toolTurn = (toolTurn + 1) % 3;
}

// Yard mode (Batch 3a perf scene): walks the circuit, keeps two unicorns penned
// (test-only writer), sends one whenever the conveyor is free and taps the pop in the zone.
// HOT
function stepYard(pl) {
  const tx = YARD_PATH[waypoint * 2];
  const tz = YARD_PATH[waypoint * 2 + 1];
  const dx = tx - pl.x;
  const dz = tz - pl.z;
  const d = Math.hypot(dx, dz) || 1;
  if (d < 1.5) waypoint = (waypoint + 1) % (YARD_PATH.length / 2);
  const b = input.bot;
  b.active = true;
  b.x = dx / d;
  b.z = dz / d;
  b.run = false;
  b.aimX = b.x;
  b.aimZ = b.z;
  if (penFilled() < 2) placeInPen((Math.random() * 7) | 0, Math.random() < 0.2);
  if (harv.phase === IDLE) sendFirst(0);
  const H = CONFIG.harvester;
  if (harv.phase === TAP && harv.mark > H.zoneFrom + 0.02 && harv.mark < H.zoneTo - 0.02) input.actions++;
}

// Sends the first penned unicorn from pen slot `from` on (pens, then the intake) when the
// conveyor takes it. Yard mode sends from slot 0; the econ bot skips its kept pens (4c.3).
// HOT
function sendFirst(from) {
  for (let i = from; i < ranch.pens * CONFIG.pens.slots; i++) {
    if (ranch.slotColor[i] >= 0 && trySend(i)) return;
  }
  const base = CONFIG.pens.max * CONFIG.pens.slots;
  for (let k = 0; k < CONFIG.intake.slots; k++) if (ranch.slotColor[base + k] >= 0 && trySend(base + k)) return;
}

// Economy bot log: [time, code, a, b]; codes: 1 trip end (trip, catches), 2 buy (item, spent),
// 3 bounty (colour, pay kind). Written on events only.
function note(code, a, b) {
  if (E.log.length < 400) E.log.push([Math.round(E.t), code, a, b]);
}

// HOT
function steer(pl, tx, tz, run) {
  const dx = tx - pl.x;
  const dz = tz - pl.z;
  const d = Math.hypot(dx, dz) || 1;
  const b = input.bot;
  b.active = true;
  b.x = dx / d;
  b.z = dz / d;
  b.run = run;
  if (E.dodge > 0) {
    // Side-step round a prop it walked into (perpendicular to the wanted way).
    b.x = -dz / d * E.dodgeSide;
    b.z = dx / d * E.dodgeSide;
  }
  return d;
}

// HOT
function aimAt(tx, tz, pl) {
  const b = input.bot;
  const dx = tx - pl.x;
  const dz = tz - pl.z;
  const d = Math.hypot(dx, dz) || 1;
  b.aimX = dx / d;
  b.aimZ = dz / d;
}

// HOT
function stepEcon(pl, dt) {
  E.t += dt;
  E.dodge -= dt;
  E.stuckT += dt;
  if (E.stuckT >= 1) {
    const moved = Math.hypot(pl.x - E.lastX, pl.z - E.lastZ);
    if (moved < 0.8 && hunt.tieTarget < 0 && E.phase !== YARD && pl.down <= 0) {
      E.dodge = 0.8;
      E.dodgeSide = -E.dodgeSide;
    }
    E.stuckT = 0;
    E.lastX = pl.x;
    E.lastZ = pl.z;
  }
  if (E.phase === ROAM) roam(pl, dt);
  else if (E.phase === HOME) goHome(pl);
  else yard(pl, dt);
}

// Home without walking into the yard's pens or harvester: out to a ring clear of the yard,
// round it to the south-west, in past the bounty board to the barn door.
// HOT
function goHome(pl) {
  const r = Math.hypot(pl.x, pl.z);
  if (E.leg === 0) {
    if (pl.x < -6 && pl.z > -2) E.leg = 1;
    else if (r < AROUND - 2) steer(pl, (pl.x / (r || 1)) * AROUND, (pl.z / (r || 1)) * AROUND, true);
    else {
      const a = Math.atan2(pl.z, pl.x);
      let da = GATE_ANGLE - a;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) < 0.15) E.leg = 1;
      else {
        const na = a + Math.sign(da) * Math.min(Math.abs(da), 0.3);
        steer(pl, Math.cos(na) * AROUND, Math.sin(na) * AROUND, true);
      }
    }
    return;
  }
  if (E.leg === 1) {
    if (steer(pl, -12, 14, true) < 2) E.leg = 2;
    return;
  }
  if (steer(pl, HOME_X, HOME_Z, true) < 2) {
    E.phase = YARD;
    E.yardT = 0;
  }
}

// Roams the trip's ring; nets the nearest unicorn in sight and ties it; heads home when the
// cart is full, the nets are out or the trip runs long.
// HOT
function roam(pl, dt) {
  E.tripT += dt;
  if (pl.down > 0) return;
  if (hunt.nets <= 0 && hunt.cartCount < hunt.capacity && E.tripT <= TRIP_MAX && pickNet(pl)) return;
  if (hunt.cartCount >= hunt.capacity || hunt.nets <= 0 || E.tripT > TRIP_MAX) {
    endTrip();
    return;
  }
  const r = Math.hypot(pl.x, pl.z);
  if (r > CONFIG.world.meadowRadius) E.bog = 1;
  // A bog-edge trip hunts only once it is out at its ring (otherwise meadow unicorns fill the cart first).
  if (r >= Math.min(E.ring - 8, CONFIG.world.meadowRadius + 2)) E.arrived = true;
  if (hunt.tieTarget >= 0) {
    const u = pool[hunt.tieTarget];
    steer(pl, u.x, u.z, false);
    input.bot.x = 0;
    input.bot.z = 0;
    aimAt(u.x, u.z, pl);
    E.mash -= dt;
    if (E.mash <= 0) {
      E.mash = MASH_EVERY;
      input.actions++;
    }
    return;
  }
  const i = E.arrived || E.ring <= CONFIG.world.meadowRadius ? pickTarget(pl) : -1;
  if (i < 0 && pickNet(pl)) return;
  if (i < 0) {
    E.angle += (dt * 3) / E.ring;
    const r = E.ring;
    steer(pl, Math.cos(E.angle) * r, Math.sin(E.angle) * r, true);
    aimAt(pl.x + input.bot.x, pl.z + input.bot.z, pl);
    return;
  }
  const u = pool[i];
  const d = steer(pl, u.x, u.z, false);
  if (u.state === TANGLED) return;
  input.bot.run = d > SNEAK_AT || u.state === FLEE;
  aimAt(u.x, u.z, pl);
  E.fire -= dt;
  if (d < FIRE_AT && E.fire <= 0) {
    E.fire = CONFIG.net.cooldown + 0.05;
    input.actions++;
  }
}

// Nearest live unicorn within 45 m (tangled ones first, so a netted one is tied).
// HOT
function pickTarget(pl) {
  let best = -1;
  let bd = 45 * 45;
  for (let i = 0; i < pool.length; i++) {
    const u = pool[i];
    if (u.state === FREE) continue;
    let d = (u.x - pl.x) * (u.x - pl.x) + (u.z - pl.z) * (u.z - pl.z);
    if (u.state === TANGLED) d *= 0.1;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

// Walks to the nearest missed net within 35 m to pick it up (a player does; nets are limited).
// HOT
function pickNet(pl) {
  const g = groundNets();
  let best = -1;
  let bd = 35 * 35;
  for (let k = 0; k < g.length; k++) {
    if (!g[k].on) continue;
    const d = (g[k].x - pl.x) * (g[k].x - pl.x) + (g[k].z - pl.z) * (g[k].z - pl.z);
    if (d < bd) {
      bd = d;
      best = k;
    }
  }
  if (best < 0) return false;
  steer(pl, g[best].x, g[best].z, true);
  aimAt(g[best].x, g[best].z, pl);
  return true;
}

function endTrip() {
  E.trip++;
  E.catches += hunt.cartCount;
  note(1, E.trip, hunt.cartCount * 10 + E.bog);
  E.phase = HOME;
  E.leg = 0;
}

// At the barn: hand in what the board asks for, send every penned unicorn, tap the pops,
// collect the debris, buy what is affordable; then the next trip.
// HOT
function yard(pl, dt) {
  E.yardT += dt;
  for (let k = 0; k < SLOTS; k++) {
    if (!canHandIn(k)) continue;
    const c = bounty.color[k];
    const kind = bounty.kind[k];
    if (handIn(k)) note(3, c, kind);
  }
  if (harv.phase === IDLE) sendFirst(KEEP.length * CONFIG.pens.slots);
  const H = CONFIG.harvester;
  if (harv.phase === TAP && E.pops !== harv.pops) {
    E.pops = harv.pops;
    E.tapThis = Math.random() < TAP_HIT;
  }
  // A hit taps inside the sweet zone; a miss taps early (the first harvest waits for a tap).
  if (harv.phase === TAP && (E.tapThis ? harv.mark > H.zoneFrom + 0.02 && harv.mark < H.zoneTo - 0.02 : harv.mark > 0.1 && harv.mark < H.zoneFrom - 0.1)) input.actions++;
  keepChores();
  const horns = grownIn(TRIM_PEN) > 0;
  if (nearestDebris(pl.x, pl.z, tmpD)) steer(pl, tmpD.x, tmpD.z, true);
  else if (horns) trimHorns(pl);
  else steer(pl, 14, 8, false);
  // Waders only: the econ bot stays out of the caverns, so it never buys the earmuffs (5a.2).
  if (!shop.waders) tryBuy(WADERS);
  tryBuy(PEN);
  tryBuy(BELT);
  if (E.unfed) tryBuy(PLOT);
  const busy = harv.phase !== IDLE || harv.queued > 0 || harv.debris > 0 || penHolds() || horns;
  if (busy && E.yardT < 240) return;
  E.phase = ROAM;
  E.tripT = 0;
  E.bog = 0;
  E.ring = TRIP_RINGS[E.trip % TRIP_RINGS.length];
  E.arrived = false;
  E.angle = Math.random() * Math.PI * 2;
}

// Yard chores for the kept pens and plots (4c.3): modes set once, kept pens fed while grass
// lasts (a pen left unfed marks the bot short of grass, so it buys a plot), every plot harvested
// and resown with grass, the tap tank collected.
// HOT
function keepChores() {
  for (let p = 0; p < KEEP.length && p < ranch.pens; p++) {
    if (ranch.mode[p] !== KEEP[p]) {
      ranch.mode[p] = KEEP[p];
      ranch.version++;
      ranch.dirty = true;
    }
    if (!wantsFeed(p)) continue;
    if (crops.store[GRASS] <= 0) {
      if (!E.unfed) E.short++;
      E.unfed = true;
      continue;
    }
    crops.store[GRASS]--;
    crops.version++;
    feedUnit(p);
  }
  for (let k = 0; k < crops.owned; k++) if (ripe(k) || crops.plotCrop[k] < 0) plotPick(k, 2);
  if (crops.store[GRASS] < E.grassMin) E.grassMin = crops.store[GRASS];
  if (sustain.store[TAP_PEN] > 0) collect(TAP_PEN);
}

// Walks to the trim pen's gate and takes the trim tap: half the horns inside the sweet zone,
// the rest early (a miss pays the plain amount).
// HOT
function trimHorns(pl) {
  steer(pl, penX(TRIM_PEN), gateZ(), false);
  if (sustain.sweepPen !== TRIM_PEN) return;
  if (E.trims !== sustain.trims) {
    E.trims = sustain.trims;
    E.trimHit = Math.random() < TAP_HIT;
  }
  const S = CONFIG.sustain;
  const m = sustain.mark;
  if (E.trimHit ? m > S.zoneFrom + 0.02 && m < S.zoneTo - 0.02 : m > 0.1 && m < S.zoneFrom - 0.1) input.pick = 3;
}

// Unicorns waiting to be harvested (pens past the kept ones, and the intake).
// HOT
function penHolds() {
  for (let i = KEEP.length * CONFIG.pens.slots; i < ranch.pens * CONFIG.pens.slots; i++) if (ranch.slotColor[i] >= 0) return true;
  const base = CONFIG.pens.max * CONFIG.pens.slots;
  for (let k = 0; k < CONFIG.intake.slots; k++) if (ranch.slotColor[base + k] >= 0) return true;
  return false;
}

function tryBuy(k) {
  if (maxed(k)) return;
  const before = ranch.spent[0] + ranch.spent[1] + ranch.spent[2];
  if (!buy(k)) return;
  note(2, k, ranch.spent[0] + ranch.spent[1] + ranch.spent[2] - before);
  if (k === PLOT) E.unfed = false;
}

// Test hook: the economy bot's state and log.
export function econInfo() {
  return { phase: E.phase, leg: E.leg, trip: E.trip, t: E.t, catches: E.catches, ring: E.ring, log: E.log.slice(), res: Array.from(ranch.res), spent: Array.from(ranch.spent), pens: ranch.pens, harvests: ranch.harvests, filled: bounty.filled,
    escapes: feed.escapes, feeds: feed.feeds, short: E.short, grass: crops.store[GRASS], grassMin: E.grassMin === 1e9 ? -1 : E.grassMin, reaps: crops.harvests, plots: crops.owned,
    tapMade: sustain.made, sustainBanked: sustain.collected, trims: sustain.trims, births: breed.births };
}
