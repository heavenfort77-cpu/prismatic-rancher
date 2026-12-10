// ===== RACE HUD =====
// Batch 6a.1: the race board, shown only during a race (wordless): three starting lamps, then the
// place out of the field and the lap, and at the end the pay (Rainbow Fuel and Horn-Shrapnel).
// Built once at boot; written only when something on it changes.
import { CONFIG, t } from './config.js';
import { race, lamps, OFF, COUNT, RUN, RESULT } from './race.js';
import { show, setText } from './ui.js';

const C = CONFIG.race;
const el = {};
const PLACE_TEXT = [];
const LAP_TEXT = [];
const PCT = [];
const shown = { version: -1, lamps: -1, charge: -1, ready: false };

export function makeRaceHud(dom) {
  if (!C.enabled) return;
  for (let p = 0; p <= C.field; p++) PLACE_TEXT.push(p + '/' + C.field);
  for (let k = 0; k <= 100; k++) PCT.push(String(k / 100));
  for (let l = 0; l <= C.laps; l++) LAP_TEXT.push(l + '/' + C.laps);
  Object.assign(el, { board: dom.raceBoard, lampRow: dom.raceLamps, lamps: [dom.raceLamp0, dom.raceLamp1, dom.raceLamp2], run: dom.raceRun, place: dom.racePlace, lap: dom.raceLap, pay: dom.racePay, fuel: dom.raceFuel, shrap: dom.raceShrap, boost: dom.raceBoost, fill: dom.raceBoostFill, act: dom.btnAct });
  el.boost.setAttribute('aria-label', t('raceBoost'));
  el.board.setAttribute('aria-label', t('course'));
  el.place.setAttribute('aria-label', t('racePlace'));
  el.lap.setAttribute('aria-label', t('raceLap'));
}

// HOT
export function drawRaceHud() {
  if (!C.enabled) return;
  const lit = lamps();
  drawBoost();
  if (race.version === shown.version && lit === shown.lamps) return;
  shown.version = race.version;
  shown.lamps = lit;
  const on = race.phase !== OFF && race.mine;
  show(el.board, on);
  if (!on) return;
  show(el.lampRow, race.phase === COUNT);
  show(el.run, race.phase !== COUNT);
  for (let k = 0; k < 3; k++) el.lamps[k].classList.toggle('is-lit', k < lit);
  setText(el.place, PLACE_TEXT[race.place]);
  setText(el.lap, LAP_TEXT[race.lap]);
  el.place.classList.toggle('is-first', race.phase === RESULT && race.place === 1);
  show(el.boost, C.boost && race.phase === RUN);
  show(el.pay, race.phase === RESULT);
  if (race.phase !== RESULT) return;
  setText(el.fuel, String(race.fuel));
  setText(el.shrap, String(race.shrap));
}

// The boost's charge bar, and the action button lit while it is ready (6a.2); written on a change.
// HOT
function drawBoost() {
  const ready = race.mine && C.boost && race.phase === RUN && race.charge >= 1;
  if (ready !== shown.ready) {
    shown.ready = ready;
    el.act.classList.toggle('is-boost', ready);
    el.boost.classList.toggle('is-ready', ready);
  }
  const k = Math.round(race.charge * 100);
  if (k === shown.charge) return;
  shown.charge = k;
  el.fill.style.setProperty('--m', PCT[k]);
}
