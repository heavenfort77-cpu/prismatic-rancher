// ===== RACE MEETS =====
// Batch 6b (GDD 13 Racecourse; GDD 14 items 332 on): every few minutes of play a race meet is
// called (a Company card and a HUD ping to the gate), then come two bet races, then the ride race.
// At the office's betting desk the player picks one of five rival runners, a stake and Bet; a runner's odds
// follow from its form, whose real winning chance was measured (simBets), so a bet returns about
// 0.9 of its stake on average. Stakes are Rainbow Fuel or Horn-Shrapnel only and leave the
// resources when placed; winnings wait at the race office (office.js, R1). The player's ride race can start at the gate
// any time in the meet while no bet race runs, once a meet; the meet clock holds during it.
// Play time only. Saved: the clock, the last winners, and a bet that was still running (settled
// by its runner's chance on the next load, so closing the game neither saves nor loses it).
import { CONFIG } from './config.js';
import { ranch, spendResource, FUEL, SHRAP } from './ranch.js';
import { shop } from './shop.js';
import { race, OFF, RESULT, startBetRace } from './race.js';
import { owe, OFFICE_ON } from './office.js';

const M = CONFIG.meet;
const N = CONFIG.race.field;
const ON = M.enabled && CONFIG.race.enabled;
const COLORS = CONFIG.rarity.colors.length;
// Phases: waiting, called (the meet starts soon), bets open, a bet race running, the ride window.
export const IDLE = 0;
export const CALL = 1;
export const BET = 2;
export const HEAT = 3;
export const RIDE = 4;
// Company notice indices (ranchhud.js NOTICE_KEYS).
const N_CALL = 8;
const N_WON = 9;
const N_LOST = 10;
// t: seconds left in the phase, max: its length (the panel bar). heat: 0 or 1, which bet race.
// rode: the meet's ride race is used. pick: the runner chosen; stake: index into STAKES; bet: the
// runner bet on (-1 none), with its stake and kind. won0, won1: the last meet's winners' colours.
export const meet = {
  phase: CALL, t: M.call, max: M.call, heat: 0, rode: false, settled: false,
  pick: 0, stake: 0, bet: -1, betAmount: 0, betKind: FUEL, betGrade: 0, won0: -1, won1: -1,
  version: 0, dirty: false, meets: 0, bets: 0, wins: 0, staked: 0, paid: 0,
};
// This bet race's runners: colour and form (0 the favourite).
export const runner = { color: new Int8Array(N), grade: new Uint8Array(N) };
// Stakes in the order the panel's button walks them: every amount in Fuel, then in Horn-Shrapnel.
export const STAKES = M.stakes.length * 2;

// HOT
export function stakeAmount(k) {
  return M.stakes[k % M.stakes.length];
}

// HOT
export function stakeKind(k) {
  return k < M.stakes.length ? FUEL : SHRAP;
}

// What the bet on runner i pays for each 1 staked.
// HOT
export function oddsOf(i) {
  return M.odds[runner.grade[i]];
}

// A fresh clock (the first meet is called at once), or the saved one: a meet under way when the
// game closed is over; a bet still running is settled now by its runner's chance.
export function resetMeet(save) {
  const s = save && typeof save === 'object' ? save : {};
  const idle = s.phase === IDLE && Number.isFinite(s.t);
  const called = s.phase === CALL && Number.isFinite(s.t);
  meet.heat = 0;
  meet.rode = meet.settled = false;
  meet.pick = meet.stake = 0;
  meet.bet = -1;
  meet.won0 = colorOr(s.won0);
  meet.won1 = colorOr(s.won1);
  meet.meets = meet.bets = meet.wins = meet.staked = meet.paid = 0;
  meet.dirty = false;
  if (s.phase === undefined || called) setPhase(CALL, M.call);
  else setPhase(IDLE, M.idle);
  if (idle || called) meet.t = Math.max(0, Math.min(meet.max, s.t));
  const b = s.bet;
  if (b && Number.isInteger(b.grade) && b.grade >= 0 && b.grade < N && Number.isInteger(b.amount) && b.amount > 0 && (b.kind === FUEL || b.kind === SHRAP)) {
    if (Math.random() < M.chance[b.grade]) pay(b.kind, b.amount * M.odds[b.grade]);
    meet.dirty = true;
  }
  race.open = !ON;
}

function colorOr(c) {
  return Number.isInteger(c) && c >= 0 && c < COLORS ? c : -1;
}

export function meetSave() {
  const bet = meet.bet >= 0 ? { grade: meet.betGrade, amount: meet.betAmount, kind: meet.betKind } : null;
  return { phase: meet.phase, t: meet.t, won0: meet.won0, won1: meet.won1, bet };
}

// HOT
function setPhase(p, secs) {
  meet.phase = p;
  meet.t = meet.max = secs;
  meet.version++;
}

// HOT
function notice(k) {
  shop.notice = k;
  shop.noticeT = CONFIG.shop.noticeTime;
  shop.version++;
}

// Five rival runners in new colours, one of each form, in a random order.
// HOT
function newRunners() {
  for (let i = 0; i < N; i++) {
    runner.grade[i] = i;
    runner.color[i] = Math.floor(Math.random() * COLORS);
    // Five different colours, so a swatch names its runner.
    for (let j = 0; j < i; j++) {
      if (runner.color[j] !== runner.color[i]) continue;
      runner.color[i] = (runner.color[i] + 1) % COLORS;
      j = -1;
    }
  }
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const g = runner.grade[i];
    runner.grade[i] = runner.grade[j];
    runner.grade[j] = g;
  }
  meet.bet = -1;
  meet.settled = false;
  meet.version++;
}

// The meet clock, one play step.
// HOT
export function stepMeet(dt) {
  if (!ON || shop.course !== 1) return;
  const riding = race.phase !== OFF && race.mine;
  if (riding && !meet.rode) {
    meet.rode = true;
    meet.version++;
  }
  race.open = (meet.phase === BET || meet.phase === RIDE) && !meet.rode;
  if (riding) return;
  if (meet.phase === HEAT) {
    stepHeat();
    return;
  }
  meet.t -= dt;
  if (meet.t > 0 && !(meet.phase === RIDE && meet.rode)) return;
  if (meet.phase === IDLE) {
    setPhase(CALL, M.call);
    notice(N_CALL);
    meet.dirty = true;
  } else if (meet.phase === CALL) {
    meet.meets++;
    meet.heat = 0;
    meet.rode = false;
    newRunners();
    setPhase(BET, M.bet);
  } else if (meet.phase === BET) {
    setPhase(HEAT, 0);
    startBetRace(runner.color, runner.grade);
  } else {
    setPhase(IDLE, M.idle);
    meet.dirty = true;
  }
}

// A bet race: settled when its first runner finishes; the next starts once its result has shown.
// HOT
function stepHeat() {
  if (race.phase === RESULT && !meet.settled) settle(race.winner);
  if (race.phase !== OFF) return;
  meet.heat++;
  if (meet.heat < M.heats) {
    newRunners();
    setPhase(BET, M.bet);
  } else setPhase(RIDE, M.ride);
}

// HOT
function settle(w) {
  meet.settled = true;
  if (meet.heat === 0) meet.won0 = runner.color[w];
  else meet.won1 = runner.color[w];
  if (meet.bet >= 0) {
    if (meet.bet === w) {
      meet.wins++;
      pay(meet.betKind, meet.betAmount * oddsOf(w));
      notice(N_WON);
    } else notice(N_LOST);
    meet.bet = -1;
  }
  meet.version++;
  meet.dirty = true;
}

// HOT
function pay(kind, n) {
  owe(kind, n);
  meet.paid += n;
}

// True when the player is at the tote board (only with the race office off, R1).
// HOT
export function atTote(x, z) {
  return ON && !OFFICE_ON && shop.course === 1 && (x - M.toteX) * (x - M.toteX) + (z - M.toteZ) * (z - M.toteZ) <= M.toteRadius * M.toteRadius;
}

// True while a bet can be placed with the stake chosen.
// HOT
export function canBet() {
  return meet.phase === BET && meet.bet < 0 && ranch.res[stakeKind(meet.stake)] >= stakeAmount(meet.stake);
}

// A tote panel pick: 1 the next runner, 2 the next stake, 3 bet.
export function totePick(pick) {
  if (meet.phase !== BET || meet.bet >= 0) return;
  if (pick === 1) meet.pick = (meet.pick + 1) % N;
  else if (pick === 2) meet.stake = (meet.stake + 1) % STAKES;
  else if (pick === 3 && canBet()) {
    meet.bet = meet.pick;
    meet.betAmount = stakeAmount(meet.stake);
    meet.betKind = stakeKind(meet.stake);
    meet.betGrade = runner.grade[meet.pick];
    spendResource(meet.betKind, meet.betAmount);
    meet.bets++;
    meet.staked += meet.betAmount;
    meet.dirty = true;
  }
  meet.version++;
}

// True while the HUD points to the course: the meet is called or its bets or ride are open.
// HOT
export function calling() {
  return ON && shop.course === 1 && (meet.phase === CALL || meet.phase === BET || (meet.phase === RIDE && !meet.rode));
}

// True once when the meet wants a save; clears the flag.
export function takeMeetDirty() {
  const d = meet.dirty;
  meet.dirty = false;
  return d;
}

// Invariants, every tick in bot runs.
export function checkMeet(violations) {
  if (!ON || shop.course !== 1) return;
  if (meet.phase === HEAT && race.phase !== OFF && race.mine) violations.push('a ride during a bet race');
  if (meet.bet >= 0 && meet.phase !== BET && meet.phase !== HEAT) violations.push('a bet left over in meet phase ' + meet.phase);
  if (meet.t > meet.max + 1e-6) violations.push('meet clock ' + meet.t + ' over ' + meet.max);
}

// Test hooks: a phase with secs left; a planted bet left over.
export function setMeetForTest(phase, secs) {
  if (phase === BET) newRunners();
  meet.heat = 0;
  meet.rode = false;
  setPhase(phase, secs);
}

export function breakMeetForTest() {
  setPhase(IDLE, M.idle);
  meet.bet = 0;
}

export function meetInfo() {
  return { ...meet, open: race.open, colors: Array.from(runner.color), grades: Array.from(runner.grade), odds: Array.from(runner.grade, (g) => M.odds[g]), calling: calling() };
}
