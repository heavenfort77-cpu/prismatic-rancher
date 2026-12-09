// ===== MACHINE =====
// Batch 4g.1 (GDD 7 worker roster, GDD 14 items 100 and 119 to 126): the machine worker, bought
// and run on Rainbow Fuel at the workshop east of the goblin shed, once the bog is open (waders
// owned). Two parts, each bought once and switched on or off: the tap pump empties every full
// tap tank (keeping 1 Fuel to run), the kettle stirrer mixes one average batch of the chosen
// recipe every 30 s of play (1 Fuel each) into an empty bag or a bag of the same recipe. Play
// time only (frozen while away). The workshop is one static box (one draw call).
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { ranch, spendResource, FUEL } from './ranch.js';
import { shop } from './shop.js';
import { pumpFullTanks } from './sustain.js';
import { stirMix } from './kettle.js';
import { markEvent } from './perf.js';

const M = CONFIG.machine;
// Parts (panel rows and keys 1, 2).
export const PUMP = 0;
export const STIRRER = 1;
export const PARTS = 2;
export const machine = {
  version: 0, dirty: false, notice: -1, noticeT: 0,
  // Per part: 1 once bought, and 1 while switched on.
  owned: new Uint8Array(PARTS), on: new Uint8Array(PARTS),
  // Seconds toward the stirrer's next batch; Fuel the machine used to run; batches and pump-outs.
  stirT: 0, fuelUsed: 0, stirs: 0, pumps: 0,
};

export function makeMachine(scene, mats) {
  if (!M.enabled) return;
  if (M.prices.length !== PARTS) throw new Error('machine needs one price per part');
  const [w, h, d] = M.size;
  const g = new THREE.BoxGeometry(w, h, d).translate(M.x, h / 2, M.z);
  const c = new THREE.Color(CONFIG.colors.workshop);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  const mesh = new THREE.Mesh(g, mats.solid);
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
}

// Fresh (nothing bought), or the saved parts; a part not bought is never on.
export function resetMachine(save) {
  const s = save && typeof save === 'object' ? save : {};
  const owned = Array.isArray(s.owned) ? s.owned : [];
  const on = Array.isArray(s.on) ? s.on : [];
  for (let k = 0; k < PARTS; k++) {
    machine.owned[k] = owned[k] ? 1 : 0;
    machine.on[k] = machine.owned[k] && on[k] ? 1 : 0;
  }
  const t = Number(s.stirT);
  machine.stirT = Number.isFinite(t) ? Math.max(0, Math.min(M.stirEvery, t)) : 0;
  machine.notice = -1;
  machine.noticeT = 0;
  machine.fuelUsed = machine.stirs = machine.pumps = 0;
  machine.dirty = false;
  machine.version++;
}

export function machineSave() {
  return { owned: Array.from(machine.owned), on: Array.from(machine.on), stirT: Math.round(machine.stirT * 10) / 10 };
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

// A workshop pick: key 1 the pump, key 2 the stirrer; buys the part, or switches it on or off.
export function machinePick(pick) {
  const k = pick - 1;
  if (!M.enabled || k < 0 || k >= PARTS || !machineOpen()) return false;
  if (machine.owned[k]) {
    machine.on[k] ^= 1;
  } else {
    if (ranch.res[FUEL] < M.prices[k]) return false;
    spendResource(FUEL, M.prices[k]);
    machine.owned[k] = 1;
    machine.on[k] = 1;
    machine.notice = k;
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
  if (machine.on[PUMP]) {
    const kept = pumpFullTanks(M.pumpFee);
    if (kept > 0) {
      machine.fuelUsed += kept;
      machine.pumps += kept / M.pumpFee;
      machine.dirty = true;
      markEvent('chore');
    }
  }
  if (!machine.on[STIRRER] || kettleOpen) return;
  machine.stirT = Math.min(M.stirEvery, machine.stirT + dt);
  if (machine.stirT < M.stirEvery || ranch.res[FUEL] < M.stirFee) return;
  if (!stirMix()) return;
  machine.stirT = 0;
  spendResource(FUEL, M.stirFee);
  machine.fuelUsed += M.stirFee;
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
  if (machine.stirT < 0 || machine.stirT > M.stirEvery) violations.push('machine stir clock ' + machine.stirT);
}

// Test hook only: breaks one machine rule so the monitor is proven to fire.
export function breakMachineForTest() {
  machine.owned[PUMP] = 0;
  machine.on[PUMP] = 1;
}

// Test hook snapshot (read-only; allocates).
export function machineInfo() {
  return { owned: Array.from(machine.owned), on: Array.from(machine.on), stirT: machine.stirT, fuelUsed: machine.fuelUsed, stirs: machine.stirs, pumps: machine.pumps, notice: machine.notice, open: machineOpen() };
}
