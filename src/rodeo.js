// ===== RODEO =====
// Leaf module (batch 5c.1, GDD 14 items 230 to 232): the rider's side of the Elder rodeo, shared by
// hunt.js (the action input clips the harness on; nothing else is used while riding) and elder.js
// (which runs the ride). No imports from game modules, so no import cycle.
import { makeBuck } from './buck.js';

// canClip: the action input would clip the harness on now (set by elder.js each step).
// ask: action presses diverted to the harness this step (hunt.js adds, elder.js takes).
// riding: the player is on the Elder. balance: pips left; wins: bucks countered this ride.
// slide, slideT: the rider's slide after a missed buck (metres along the buck axis, seconds left).
// 5c.2: leading (the player walks, no run; player.js reads it), atSpot (a tamed Elder waits at
// the spot beside the harvester; the intake panel and harvester.js read it, trySendElder clears
// it), version (bumped when atSpot changes, for the panel), dirty (the tamed state wants a save).
export const rodeo = {
  canClip: false, ask: 0, riding: false, balance: 0, wins: 0, slide: 0, slideT: 0,
  clips: 0, throws: 0, tames: 0, buck: makeBuck(),
  leading: false, atSpot: false, version: 0, dirty: false, drops: 0, releads: 0, lost: 0, delivered: 0, sent: 0,
};

export function resetRodeo() {
  rodeo.canClip = false;
  rodeo.ask = 0;
  rodeo.riding = false;
  rodeo.balance = 0;
  rodeo.wins = 0;
  rodeo.slide = 0;
  rodeo.slideT = 0;
  rodeo.leading = false;
  rodeo.atSpot = false;
  rodeo.version++;
}

// True once when the tamed Elder's state wants a save; clears the flag.
export function takeRodeoDirty() {
  const d = rodeo.dirty;
  rodeo.dirty = false;
  return d;
}
