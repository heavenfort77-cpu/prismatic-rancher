// ===== SAVE =====
// Autosave at the barn and whenever the tab or app hides (GDD 2).
// Storage can be blocked (private mode, iframes): every access is in try/catch.
import { CONFIG } from './config.js';
import { markEvent } from './perf.js';

const SV = CONFIG.save;

// Settings live apart from the save, so New game keeps them.
export const settings = { reverse: true, music: true };

// Returns the saved state, or null when there is none or it cannot be read.
// Version 1 saves (Batch 1: position only), version 2 saves (Batch 2a: no pips
// or bait), version 3 saves (Batch 2b: no pens or resources) and version 4 saves
// (Batch 3a: 2 pens, debris without pay, no intake or post-held unicorns) and version 5
// saves (Batch 3a.1: no feed state, so everything starts fed) and version 6 saves
// (Batch 3b.1: no upgrades or spending yet) and version 7 saves (Batch 3b.2: no bounty board)
// and version 8 saves (Batch 3b.3: no genes or breed clocks, so every unicorn is wild with no
// traits), version 9 saves (Batch 3c: no tap or trim stores) and version 10 saves (Batch 4a: no
// corks or canisters) and version 11 saves (Batch 4b: trim pens with a bin, no grown horns; the
// bin is banked as Horn-Shrapnel by sustain.js) and version 12 saves (Batch 4b.1: a free feed bin, no
// crops; the bin's portions become Cotton Candy Grass in crops.js) and version 13 saves (Batch 4c.1: no treat
// charges, no loaded corn, no bought plots or clover marks) and version 14 saves (Batch 4c.3: plain bait,
// no kettle choices) and version 15 saves (Batch 4d: no goblin) and version 16 saves (Batch 4f: no machine) and version 17 saves (Batch 4g.1: no troll) and version 18 saves (Batch 4g.2: no orc) and version 19 saves (Batch 5a.1: no earmuffs) and version 20 saves (Batch 5a.2: no suit) and every later one up to version 26 saves (Batch 6a.2: no race meets) are migrated; missing fields take their defaults.
export function loadSave() {
  try {
    const raw = localStorage.getItem(SV.key);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.z)) return null;
    if (s.v === 1) return { v: SV.version, x: s.x, z: s.z };
    if (s.v >= 2 && s.v <= 26) return { ...s, v: SV.version };
    return s.v === SV.version ? s : null;
  } catch (e) {
    return null;
  }
}

// Writes the save; returns false when storage is blocked (the game keeps running).
// extra: the hunt's saved fields (nets, cart, delivered), plus ranch and harv (Batch 3a).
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

export function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SV.settingsKey) || 'null');
    if (s && typeof s.reverse === 'boolean') settings.reverse = s.reverse;
    if (s && typeof s.music === 'boolean') settings.music = s.music;
  } catch (e) {
    // Storage blocked or unreadable: defaults stay.
  }
}

export function writeSettings() {
  try {
    localStorage.setItem(SV.settingsKey, JSON.stringify(settings));
  } catch (e) {
    // Storage blocked: the setting still holds for this session.
  }
}
