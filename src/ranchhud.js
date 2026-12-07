// ===== RANCH HUD =====
// Batch 3a HUD: the three resource counts, the "Pens full" note, the pen panel
// (mode switch and Harvest per slot) and the pop-tap bar. Built once at boot;
// redrawn only when the ranch, the cart or the conveyor phase changes; the pop
// marker writes only when its percent changes.
import { CONFIG, t } from './config.js';
import { ranch, penFilled, FUEL, STEAKS, SHRAP } from './ranch.js';
import { harv, IDLE, TAP } from './harvester.js';
import { hunt } from './hunt.js';
import { show, setText } from './ui.js';

const P = CONFIG.pens;
const H = CONFIG.harvester;
const MODE_KEYS = ['modeBreed', 'modeTap', 'modeTrim'];
const STEP_TEXT = CONFIG.rarity.steps.map(String);
const PCT = [];
const PEN_HEAD = [];
const el = { modes: [], swatches: [], harvest: [] };
const shown = { version: -1, cart: -1, phase: -1, open: -2, pop: false, mark: -1, act: false };

export function makeRanchHud(dom) {
  if (P.slots !== 2) throw new Error('pen panel is built for 2 slots per pen');
  for (let i = 0; i <= 100; i++) PCT.push(String(i / 100));
  for (let i = 0; i < P.max; i++) PEN_HEAD.push(t('pen') + ' ' + (i + 1));
  Object.assign(el, { fuel: dom.resFuel, steaks: dom.resSteaks, shrap: dom.resShrap, full: dom.penFull, pop: dom.pop, mark: dom.popMark, panel: dom.penPanel, head: dom.penHead, act: dom.btnAct });
  el.modes.push(dom.btnModeBreed, dom.btnModeTap, dom.btnModeTrim);
  el.swatches.push(dom.penSwatch0, dom.penSwatch1);
  el.harvest.push(dom.btnHarv0, dom.btnHarv1);
  el.modes.forEach((b, i) => setText(b, t(MODE_KEYS[i])));
  setText(el.full, t('pensFull'));
  el.fuel.setAttribute('aria-label', t('fuelLabel'));
  el.steaks.setAttribute('aria-label', t('steaksLabel'));
  el.shrap.setAttribute('aria-label', t('shrapLabel'));
  el.pop.setAttribute('aria-label', t('popLabel'));
  // Sweet zone from CONFIG (allowed style write: custom properties set once at boot).
  dom.popZone.style.setProperty('--zl', H.zoneFrom * 100 + '%');
  dom.popZone.style.setProperty('--zw', (H.zoneTo - H.zoneFrom) * 100 + '%');
}

// HOT
export function updateRanchHud() {
  if (ranch.version !== shown.version || hunt.cartVersion !== shown.cart || harv.phase !== shown.phase || ranch.open !== shown.open) drawRanchHud();
  drawPop();
}

// HOT
function drawRanchHud() {
  shown.version = ranch.version;
  shown.cart = hunt.cartVersion;
  shown.phase = harv.phase;
  shown.open = ranch.open;
  setText(el.fuel, String(ranch.res[FUEL]));
  setText(el.steaks, String(ranch.res[STEAKS]));
  setText(el.shrap, String(ranch.res[SHRAP]));
  show(el.full, hunt.cartCount > 0 && penFilled() === ranch.pens * P.slots);
  show(el.panel, ranch.open >= 0);
  if (ranch.open >= 0) drawPanel(ranch.open);
}

// HOT
function drawPanel(pen) {
  setText(el.head, PEN_HEAD[pen]);
  for (let m = 0; m < el.modes.length; m++) {
    const b = el.modes[m];
    b.classList.toggle('is-active', ranch.mode[pen] === m);
    b.classList.toggle('is-locked', !P.modesOpen[m]);
    b.setAttribute('aria-disabled', P.modesOpen[m] ? 'false' : 'true');
  }
  const busy = harv.phase !== IDLE;
  for (let k = 0; k < P.slots; k++) {
    const i = pen * P.slots + k;
    const c = ranch.slotColor[i];
    const sw = el.swatches[k];
    sw.classList.toggle('is-empty', c < 0);
    sw.classList.toggle('is-big', c >= 0 && ranch.slotBig[i] === 1);
    if (c >= 0) sw.style.setProperty('--c', CONFIG.rarity.colors[c]);
    setText(sw, c >= 0 ? STEP_TEXT[c] : '');
    setText(el.harvest[k], t(c < 0 ? 'empty' : busy ? 'busy' : 'harvest'));
    el.harvest[k].classList.toggle('is-off', c < 0 || busy);
  }
}

// The pop-tap bar while a unicorn waits at the mouth; the action button turns into the tap in reach.
// HOT
function drawPop() {
  const on = harv.phase === TAP;
  if (on !== shown.pop) {
    shown.pop = on;
    show(el.pop, on);
  }
  const act = on && harv.inReach;
  if (act !== shown.act) {
    shown.act = act;
    el.act.classList.toggle('is-pop', act);
  }
  if (!on) return;
  const m = Math.round(Math.min(1, harv.mark) * 100);
  if (m === shown.mark) return;
  shown.mark = m;
  el.mark.style.setProperty('--m', PCT[m]);
}
