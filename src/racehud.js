// ===== RACE HUD =====
// Batch 6a.1: the race board, shown only during a race (wordless): three starting lamps, then the
// place out of the field and the lap, and at the end the pay (Rainbow Fuel and Horn-Shrapnel).
// Built once at boot; written only when something on it changes.
import { CONFIG, t } from './config.js';
import { race, lamps, OFF, COUNT, RESULT } from './race.js';
import { show, setText } from './ui.js';

const C = CONFIG.race;
const el = {};
const PLACE_TEXT = [];
const LAP_TEXT = [];
const shown = { version: -1, lamps: -1 };

export function makeRaceHud(dom) {
  if (!C.enabled) return;
  for (let p = 0; p <= C.field; p++) PLACE_TEXT.push(p + '/' + C.field);
  for (let l = 0; l <= C.laps; l++) LAP_TEXT.push(l + '/' + C.laps);
  Object.assign(el, { board: dom.raceBoard, lampRow: dom.raceLamps, lamps: [dom.raceLamp0, dom.raceLamp1, dom.raceLamp2], run: dom.raceRun, place: dom.racePlace, lap: dom.raceLap, pay: dom.racePay, fuel: dom.raceFuel, shrap: dom.raceShrap });
  el.board.setAttribute('aria-label', t('course'));
  el.place.setAttribute('aria-label', t('racePlace'));
  el.lap.setAttribute('aria-label', t('raceLap'));
}

// HOT
export function drawRaceHud() {
  if (!C.enabled) return;
  const lit = lamps();
  if (race.version === shown.version && lit === shown.lamps) return;
  shown.version = race.version;
  shown.lamps = lit;
  show(el.board, race.phase !== OFF);
  if (race.phase === OFF) return;
  show(el.lampRow, race.phase === COUNT);
  show(el.run, race.phase !== COUNT);
  for (let k = 0; k < 3; k++) el.lamps[k].classList.toggle('is-lit', k < lit);
  setText(el.place, PLACE_TEXT[race.place]);
  setText(el.lap, LAP_TEXT[race.lap]);
  el.place.classList.toggle('is-first', race.phase === RESULT && race.place === 1);
  show(el.pay, race.phase === RESULT);
  if (race.phase !== RESULT) return;
  setText(el.fuel, String(race.fuel));
  setText(el.shrap, String(race.shrap));
}
