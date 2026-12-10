// ===== MACHINE =====
// Batch 4g.1 (GDD 7 worker roster, GDD 14 items 100 and 119 to 126): the machine worker, bought
// and run on Rainbow Fuel at the workshop east of the goblin shed, once the bog is open (waders
// owned). Two parts, each bought once and switched on or off: the tap pump empties every full
// tap tank (keeping 1 Fuel to run), the kettle stirrer mixes one average batch of the chosen
// recipe every 30 s of play (1 Fuel each) into an empty bag or a bag of the same recipe. Play
// time only (frozen while away). The workshop is one static box (one draw call).
import { CONFIG } from './config.js';
import { ranch, spendResource, FUEL } from './ranch.js';
import { shop } from './shop.js';
import { pumpFullTanks, pull } from './sustain.js';
import { stirMix } from './kettle.js';
import { markEvent } from './perf.js';

const M = CONFIG.machine;
// Parts (panel rows and keys 1, 2).
export const PUMP = 0;
export const STIRRER = 1;
export const PARTS = 2;
// Levels of each part (owner 2026-12-11: three); 0 is not bought.
export const LEVELS = M.prices[0].length;
export const machine = {
  version: 0, dirty: false, notice: -1, noticeT: 0,
  // Per part: 1 once bought, and 1 while switched on.
  owned: new Uint8Array(PARTS), level: new Uint8Array(PARTS), on: new Uint8Array(PARTS),
  // Seconds toward the stirrer's next batch; Fuel the machine used to run; batches and pump-outs.
  stirT: 0, fuelUsed: 0, stirs: 0, pumps: 0,
};

export function makeMachine(scene, mats) {
  if (!M.enabled) return;
  if (M.prices.length !== PARTS || M.prices.some((p) => p.length !== LEVELS)) throw new Error('machine needs one price per part and level');
  for (const list of [M.pumpFee, M.pumpPull, M.stirEvery, M.stirFee, M.stirYield]) if (list.length !== LEVELS) throw new Error('machine levels need one value each');
}

// Fresh (nothing bought), or the saved parts; a part not bought is never on.
export function resetMachine(save) {
  const s = save && typeof save === 'object' ? save : {};
  const owned = Array.isArray(s.owned) ? s.owned : [];
  const on = Array.isArray(s.on) ? s.on : [];
  const level = Array.isArray(s.level) ? s.level : [];
  for (let k = 0; k < PARTS; k++) {
    machine.owned[k] = owned[k] ? 1 : 0;
    // A part saved before the levels is level 1.
    machine.level[k] = machine.owned[k] ? (Number.isInteger(level[k]) ? Math.max(1, Math.min(LEVELS, level[k])) : 1) : 0;
    machine.on[k] = machine.owned[k] && on[k] ? 1 : 0;
  }
  const t = Number(s.stirT);
  machine.stirT = Number.isFinite(t) ? Math.max(0, Math.min(M.stirEvery[0], t)) : 0;
  machine.notice = -1;
  machine.noticeT = 0;
  machine.fuelUsed = machine.stirs = machine.pumps = 0;
  machine.dirty = false;
  machine.version++;
  pull.tap = 1;
}

export function machineSave() {
  return { owned: Array.from(machine.owned), level: Array.from(machine.level), on: Array.from(machine.on), stirT: Math.round(machine.stirT * 10) / 10 };
}

// True when x,z is at the workshop (its panel opens).
// HOT
export function atWorkshop(x, z) {
  return M.enabled && (x - M.x) * (x - M.x) + (z - M.z) * (z - M.z) <= M.radius * M.radius;
}

// The bog is open once the waders are owned (GDD 14 item 4: workers past the janitor unlock after the bog).
// HOT
export function machineOpen() {
  return shop.waders === 1;
}

// Price of part k's next level (-1 at the top one).
// HOT
export function levelPrice(k) {
  return machine.level[k] < LEVELS ? M.prices[k][machine.level[k]] : -1;
}

// A workshop pick: key 1 the pump, key 2 the stirrer, bought or switched on or off; keys 3 and 4 the next
// level of each once bought.
export function machinePick(pick) {
  const up = pick > PARTS;
  const k = up ? pick - 1 - PARTS : pick - 1;
  if (!M.enabled || k < 0 || k >= PARTS || !machineOpen() || (up && !machine.owned[k])) return false;
  if (machine.owned[k] && !up) {
    machine.on[k] ^= 1;
  } else {
    const cost = levelPrice(k);
    if (cost < 0 || ranch.res[FUEL] < cost) return false;
    spendResource(FUEL, cost);
    machine.owned[k] = 1;
    machine.on[k] = 1;
    machine.level[k]++;
    machine.notice = up ? PARTS : k;
    machine.noticeT = M.noticeTime;
    markEvent('buy');
  }
  if (k === STIRRER) machine.stirT = 0;
  machine.dirty = true;
  machine.version++;
  return true;
}

// Play time only (frozen while away). The stirrer waits while the kettle panel is open (the
// player is mixing) and while there is no Fuel to run it.
// HOT
export function stepMachine(dt, kettleOpen) {
  if (!M.enabled) return;
  if (machine.noticeT > 0) {
    machine.noticeT -= dt;
    if (machine.noticeT <= 0) {
      machine.noticeT = 0;
      machine.notice = -1;
      machine.version++;
    }
  }
  pull.tap = machine.on[PUMP] ? M.pumpPull[machine.level[PUMP] - 1] : 1;
  if (machine.on[PUMP]) {
    const fee = M.pumpFee[machine.level[PUMP] - 1];
    const tanks = pumpFullTanks(fee);
    if (tanks > 0) {
      machine.fuelUsed += Math.max(0, fee) * tanks;
      machine.pumps += tanks;
      machine.dirty = true;
      markEvent('chore');
    }
  }
  if (!machine.on[STIRRER] || kettleOpen) return;
  const every = M.stirEvery[machine.level[STIRRER] - 1];
  const fee = M.stirFee[machine.level[STIRRER] - 1];
  machine.stirT = Math.min(every, machine.stirT + dt);
  if (machine.stirT < every || ranch.res[FUEL] < fee) return;
  if (!stirMix(M.stirYield[machine.level[STIRRER] - 1])) return;
  machine.stirT = 0;
  if (fee > 0) spendResource(FUEL, fee);
  machine.fuelUsed += fee;
  machine.stirs++;
  machine.dirty = true;
  markEvent('chore');
}

// True once when a purchase, a switch or a chore wants a save; clears the flag.
export function takeMachineDirty() {
  const d = machine.dirty;
  machine.dirty = false;
  return d;
}

// Always-true machine rules, checked every step in test runs. Allocates only on a failure.
export function checkMachine(violations) {
  for (let k = 0; k < PARTS; k++) if (machine.on[k] && !machine.owned[k]) violations.push('machine part on but not owned ' + k);
  for (let k = 0; k < PARTS; k++) if ((machine.level[k] > 0) !== (machine.owned[k] === 1) || machine.level[k] > LEVELS) violations.push('machine level ' + machine.level[k]);
  if (machine.stirT < 0 || machine.stirT > M.stirEvery[0]) violations.push('machine stir clock ' + machine.stirT);
}

// Test hook only: breaks one machine rule so the monitor is proven to fire.
export function breakMachineForTest() {
  machine.owned[PUMP] = 0;
  machine.on[PUMP] = 1;
}

// Test hook snapshot (read-only; allocates).
export function machineInfo() {
  return { owned: Array.from(machine.owned), level: Array.from(machine.level), on: Array.from(machine.on), stirT: machine.stirT, fuelUsed: machine.fuelUsed, stirs: machine.stirs, pumps: machine.pumps, notice: machine.notice, open: machineOpen() };
}
