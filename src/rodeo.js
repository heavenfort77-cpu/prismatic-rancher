// ===== RODEO =====
// Leaf module (batch 5c.1, GDD 14 items 230 to 232): the rider's side of the Elder rodeo, shared by
// hunt.js (the action input clips the harness on; nothing else is used while riding) and elder.js
// (which runs the ride). No imports from game modules, so no import cycle.
import { makeBuck } from './buck.js';

// canClip: the action input would clip the harness on now (set by elder.js each step).
// ask: action presses diverted to the harness this step (hunt.js adds, elder.js takes).
// riding: the player is on the Elder. balance: pips left; wins: bucks countered this ride.
// slide, slideT: the rider's slide after a missed buck (metres along the buck axis, seconds left).
export const rodeo = {
  canClip: false, ask: 0, riding: false, balance: 0, wins: 0, slide: 0, slideT: 0,
  clips: 0, throws: 0, tames: 0, buck: makeBuck(),
};

export function resetRodeo() {
  rodeo.canClip = false;
  rodeo.ask = 0;
  rodeo.riding = false;
  rodeo.balance = 0;
  rodeo.wins = 0;
  rodeo.slide = 0;
  rodeo.slideT = 0;
}
