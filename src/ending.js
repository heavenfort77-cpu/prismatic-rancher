// ===== ENDING =====
// Leaf module (batch 5c.2, GDD 9 and 14 item 237): the Elder ending. The first Elder harvest ever
// starts a short wait (the jackpot burst reads), then main.js shows the credits scene; "seen" is
// saved, so later Elder harvests pay the jackpot without the credits. Play continues afterwards.
import { CONFIG } from './config.js';

const N = CONFIG.ending;
// wait: play seconds left before the credits (-1 none); shownT: seconds the credits have shown.
export const ending = { seen: 0, wait: -1, shownT: 0, plays: 0, dirty: false };

export function resetEnding(save) {
  ending.seen = save && typeof save === 'object' && save.seen ? 1 : 0;
  ending.wait = -1;
  ending.shownT = 0;
  ending.plays = 0;
  ending.dirty = false;
}

export function endingSave() {
  return { seen: ending.seen };
}

// An Elder popped: the credits come after the delay, the first time only.
export function startEnding() {
  if (!N.enabled || ending.seen || ending.wait >= 0) return;
  ending.wait = N.delay;
}

// True in the play step the credits should show; marks them seen (saved).
// HOT
export function stepEnding(dt) {
  if (ending.wait < 0) return false;
  ending.wait -= dt;
  if (ending.wait > 1e-9) return false;
  ending.wait = -1;
  ending.seen = 1;
  ending.plays++;
  ending.shownT = 0;
  ending.dirty = true;
  return true;
}

// True once when "seen" wants a save; clears the flag.
export function takeEndingDirty() {
  const d = ending.dirty;
  ending.dirty = false;
  return d;
}
