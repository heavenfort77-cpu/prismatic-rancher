// ===== UI =====
// DOM menus, cards and the perf meter. Shown and hidden by class toggles;
// text written only when it changes. Every string comes from CONFIG.text.
import { t } from './config.js';

const IDS = ['help', 'helpHead', 'helpList', 'btnHelp', 'btnHelpPause', 'btnHelpClose', 'splash', 'doors', 'doorL', 'doorR', 'doorLogo', 'logo', 'ending', 'endHead', 'endLine', 'endBody', 'btnEndClose', 'heatBar', 'heatFill', 'rodeoBar', 'rodeoFill', 'rodeoB0', 'rodeoB1', 'rodeoB2', 'view', 'title', 'titleHead', 'titleSub', 'btnPlay', 'btnNew', 'btnPerf', 'pause', 'pauseHead',
  'btnResume', 'btnQuit', 'loading', 'loadingText', 'btnPause', 'stickL', 'stickR', 'meter', 'error', 'errorHead', 'errorText', 'btnCredits', 'credits', 'creditsHead', 'creditsBody', 'btnClose',
  'btnSwap', 'netCount', 'clampCount', 'throwCount', 'dropCount', 'corkCount', 'wNet', 'wTie', 'wFeed', 'wPick', 'wPop', 'wBoost', 'wHook',
  'hud', 'nets', 'cart', 'stash', 'tie', 'tieMeter', 'tiePip', 'tieMouse', 'tieTouch', 'tieFar', 'popMouse', 'popTouch', 'tieWindow', 'btnAct', 'pings',
  'pips', 'clamps', 'baitCount', 'smear', 'revBadge', 'faint', 'btnClamp', 'btnThrow', 'btnDrop', 'baitIcon', 'btnCork', 'btnLeaf', 'corks', 'canisters', 'btnRevTitle', 'btnRevPause', 'btnMusTitle', 'btnMusPause',
  'resFuel', 'resSteaks', 'resShrap', 'penFull', 'pop', 'popZone', 'popMark', 'penPanel', 'penHead', 'penModes', 'feedCount', 'btnModeBreed', 'btnModeTap', 'btnModeTrim',
  'penSwatch0', 'penSwatch1', 'penSwatch2', 'penPay0', 'penPay1', 'penPay2', 'penRow2', 'penTraits0', 'penTraits1', 'penGen0', 'penGen1', 'penBreed', 'penBar', 'penBarFill', 'penFade', 'btnHarv0', 'btnHarv1', 'btnHarv2', 'penRow3', 'penSwatch3', 'penCharge', 'btnHarv3', 'notice', 'minimap', 'bookPanel', 'bookHead', 'bookCount', 'bookMedals', 'bookColors', 'bookMarks', 'bookTell', 'guide', 'guideName', 'guideLine', 'btnSkipGuide',
  'penSay', 'penSayName', 'penSayPre', 'penSayMid', 'penSayPost', 'penRow4', 'penSwatch4', 'btnHarv4', 'raceBoard', 'raceLamps', 'raceLamp0', 'raceLamp1', 'raceLamp2', 'raceRun', 'racePlace', 'raceLap', 'racePay', 'raceFuel', 'raceShrap', 'raceBoost', 'raceBoostFill'];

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
  setText(dom.endHead, t('endingHead'));
  setText(dom.endLine, t('endingLine'));
  setText(dom.endBody, t('creditsBody'));
  setText(dom.btnEndClose, t('endingClose'));
  setText(dom.btnClose, t('close'));
  dom.btnPause.setAttribute('aria-label', t('pauseLabel'));
  dom.btnAct.setAttribute('aria-label', t('actLabel'));
  dom.btnSwap.setAttribute('aria-label', t('swapLabel'));
  for (const w of ['Net', 'Tie', 'Feed', 'Pick', 'Pop', 'Boost', 'Hook']) setText(dom['w' + w], t('word' + w));
  for (const w of ['Clamp', 'Throw', 'Drop', 'Cork']) {
    setText(dom['btn' + w].querySelector('.tool__word'), t('word' + w));
    setText(dom['btn' + w].querySelector('.tool__key'), t('key' + w));
  }
  dom.btnClamp.setAttribute('aria-label', t('clampLabel'));
  dom.btnThrow.setAttribute('aria-label', t('throwLabel'));
  dom.btnDrop.setAttribute('aria-label', t('dropLabel'));
  dom.btnCork.setAttribute('aria-label', t('corkLabel'));
  dom.btnLeaf.setAttribute('aria-label', t('leafLabel'));
  dom.penCharge.setAttribute('aria-label', t('chargesLabel'));
  dom.canisters.setAttribute('aria-label', t('canisterLabel'));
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

// The same for markup built at boot (the trait icons).
// HOT
export function setHtml(el, s) {
  if (shown.get(el) === s) return;
  shown.set(el, s);
  // HOT-OK: write happens only after the change check above.
  el.innerHTML = s;
}

// The icons of a trait set (bits 0 to 6), each with its old one-letter mark inside as its text (boot only).
export function traitHtml(bits) {
  let s = '';
  const glyphs = t('traitGlyphs');
  for (let k = 0; k < glyphs.length; k++) if ((bits >> k) & 1) s += '<i class="trait" style="background-image:var(--i-trait' + k + ')">' + glyphs[k] + '</i>';
  return s;
}

// The reverse gas setting has a toggle on the title and in the pause menu.
export function setReverseButtons(on) {
  for (const b of [dom.btnRevTitle, dom.btnRevPause]) {
    setText(b, t(on ? 'reverseOn' : 'reverseOff'));
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}

export function setMusicButtons(on) {
  for (const b of [dom.btnMusTitle, dom.btnMusPause]) {
    setText(b, t(on ? 'musicOn' : 'musicOff'));
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}

export function setPerfButton(on) {
  setText(dom.btnPerf, t(on ? 'perfOn' : 'perfOff'));
  dom.btnPerf.setAttribute('aria-pressed', on ? 'true' : 'false');
}
