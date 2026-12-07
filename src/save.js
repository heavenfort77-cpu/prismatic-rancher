// ===== SAVE =====
// Autosave at the barn and whenever the tab or app hides (GDD 2).
// Storage can be blocked (private mode, iframes): every access is in try/catch.
import { CONFIG } from './config.js';
import { markEvent } from './perf.js';

const SV = CONFIG.save;

// Returns the saved state, or null when there is none or it cannot be read.
export function loadSave() {
  try {
    const raw = localStorage.getItem(SV.key);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || s.v !== SV.version || !Number.isFinite(s.x) || !Number.isFinite(s.z)) return null;
    return s;
  } catch (e) {
    return null;
  }
}

// Writes the save; returns false when storage is blocked (the game keeps running).
export function writeSave(game) {
  markEvent('save');
  try {
    localStorage.setItem(SV.key, JSON.stringify({ v: SV.version, x: game.player.x, z: game.player.z, savedAt: Date.now() }));
    return true;
  } catch (e) {
    return false;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SV.key);
  } catch (e) {
    // Storage blocked: nothing to clear.
  }
}
