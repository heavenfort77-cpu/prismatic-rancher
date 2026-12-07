// ===== SAVE =====
// Autosave at the barn and whenever the tab or app hides (GDD 2).
// Storage can be blocked (private mode, iframes): every access is in try/catch.
import { CONFIG } from './config.js';
import { markEvent } from './perf.js';

const SV = CONFIG.save;

// Returns the saved state, or null when there is none or it cannot be read.
// Version 1 saves (Batch 1: position only) are migrated to version 2.
export function loadSave() {
  try {
    const raw = localStorage.getItem(SV.key);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.z)) return null;
    if (s.v === 1) return { v: SV.version, x: s.x, z: s.z };
    return s.v === SV.version ? s : null;
  } catch (e) {
    return null;
  }
}

// Writes the save; returns false when storage is blocked (the game keeps running).
// extra: the hunt's saved fields (nets, cart, delivered).
export function writeSave(game, extra) {
  markEvent('save');
  try {
    localStorage.setItem(SV.key, JSON.stringify({ ...extra, v: SV.version, x: game.player.x, z: game.player.z, savedAt: Date.now() }));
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
