// ===== GUIDE HUD =====
// Batch 5e.1: the old poacher's prompt card (top centre, in the Company card's place, never at
// the same time: the prompt waits while a Company card is up) and the pause menu's Skip guide
// button. Written only when the guide's step, card or the menu changes.
import { t } from './config.js';
import { guide, STEPS, UNLOCKS, RIDES, NET_LINES, TIPS } from './guide.js';
import { noticeUp } from './ranchhud.js';
import { show, setText } from './ui.js';

const LINES = [];
const UNLOCK_LINES = [];
const el = {};
const shown = { version: -1, up: false, on: false };

export function makeGuideHud(dom) {
  for (let k = 0; k < STEPS; k++) LINES.push(t('guide' + k));
  for (let k = 0; k < UNLOCKS; k++) UNLOCK_LINES.push(t('unlock' + k));
  for (let k = 0; k < RIDES; k++) UNLOCK_LINES.push(t('ride' + k));
  for (let k = 0; k < NET_LINES; k++) UNLOCK_LINES.push(t('net' + k));
  for (let k = 0; k < TIPS; k++) UNLOCK_LINES.push(t('tip' + k));
  Object.assign(el, { card: dom.guide, line: dom.guideLine, skip: dom.btnSkipGuide });
  setText(dom.guideName, t('guideName'));
  setText(dom.btnSkipGuide, t('skipGuide'));
}

// HOT
export function drawGuideHud() {
  const up = noticeUp();
  if (guide.version === shown.version && up === shown.up && guide.on === shown.on) return;
  shown.version = guide.version;
  shown.up = up;
  shown.on = guide.on;
  // 5e.2: an unlock line holds the card while it shows; the first-trip card waits for it.
  const saying = guide.sayT > 0 && !up;
  const card = saying || (guide.on && guide.showT > 0 && !up);
  show(el.card, card);
  if (saying) setText(el.line, UNLOCK_LINES[guide.say]);
  else if (card) setText(el.line, LINES[guide.step]);
  show(el.skip, guide.on);
}

// Test hook: every line of the card.
export function lessonLines() {
  return LINES.concat(UNLOCK_LINES);
}
