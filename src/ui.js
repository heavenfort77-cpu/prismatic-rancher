// ===== UI =====
// DOM menus, cards and the perf meter. Shown and hidden by class toggles;
// text written only when it changes. Every string comes from CONFIG.text.
import { t } from './config.js';

const IDS = ['view', 'title', 'titleHead', 'titleSub', 'btnPlay', 'btnNew', 'btnPerf', 'pause', 'pauseHead',
  'btnResume', 'btnQuit', 'loading', 'loadingText', 'btnPause', 'stickL', 'stickR', 'meter', 'error', 'errorHead', 'errorText', 'btnCredits', 'credits', 'creditsHead', 'creditsBody', 'btnClose',
  'hud', 'nets', 'cart', 'stash', 'tie', 'tieMeter', 'tieWindow', 'btnAct', 'pings'];

export const dom = {};
const shown = new Map();

export function grabDom() {
  for (const id of IDS) {
    const el = document.getElementById(id);
    if (!el) throw new Error('missing element #' + id);
    dom[id] = el;
  }
  setText(dom.titleHead, t('title'));
  setText(dom.titleSub, t('subtitle'));
  setText(dom.btnPlay, t('play'));
  setText(dom.btnNew, t('newGame'));
  setText(dom.pauseHead, t('paused'));
  setText(dom.btnResume, t('resume'));
  setText(dom.btnQuit, t('quit'));
  setText(dom.loadingText, t('loading'));
  setText(dom.errorHead, t('error'));
  setText(dom.btnCredits, t('credits'));
  setText(dom.creditsHead, t('credits'));
  setText(dom.creditsBody, t('creditsBody'));
  setText(dom.btnClose, t('close'));
  dom.btnPause.setAttribute('aria-label', t('pauseLabel'));
  dom.btnAct.setAttribute('aria-label', t('actLabel'));
}

export function show(el, on) {
  el.classList.toggle('is-hidden', !on);
}

// Writes text only when it differs from what this element last showed.
// HOT
export function setText(el, s) {
  if (shown.get(el) === s) return;
  shown.set(el, s);
  // HOT-OK: write happens only after the change check above.
  el.textContent = s;
}

export function setPerfButton(on) {
  setText(dom.btnPerf, t(on ? 'perfOn' : 'perfOff'));
  dom.btnPerf.setAttribute('aria-pressed', on ? 'true' : 'false');
}
