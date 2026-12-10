// ===== SCORE =====
// Which track the scene wants (M1): a race, the Elder, a chase, the harvester, race day, then the
// land the player stands on. Read only; music.js plays it.
import { CONFIG } from './config.js';
import { ringAt, RING_MEADOW, RING_BOG, RING_CAVERNS } from './world.js';
import { pool, FLEE, SLOWED, TANGLED } from './unicorns.js';
import { race, OFF } from './race.js';
import { meet, BET, HEAT, RIDE } from './meet.js';
import { harv } from './harvester.js';
import { elder, RODEO } from './elder.js';
import { shop } from './shop.js';
import { inYard } from './yard.js';

const M = CONFIG.music;
const R = CONFIG.race;
const TRACK = Object.freeze(Object.fromEntries(M.tracks.map((n, i) => [n, i])));
const TITLE = TRACK[M.title];
const ENDING = TRACK[M.ending];
if (TITLE === undefined || ENDING === undefined) throw new Error('no such track: ' + M.title + ', ' + M.ending);
let chosen = -1;
let next = -1;
let nextT = 0;
let chaseT = 0;
let lookT = 0;

// The track to play now; a change waits M.settle seconds so a step over a border does not flip it.
// HOT
export function pickTrack(scene, dt, pl) {
  if (scene === 'pause') return chosen;
  const want = scene === 'play' ? playTrack(dt, pl) : scene === 'title' ? TITLE : scene === 'ending' ? ENDING : -1;
  if (want === chosen) {
    next = want;
    return chosen;
  }
  if (want !== next) {
    next = want;
    nextT = 0;
  }
  nextT += dt;
  if (nextT >= M.settle || scene !== 'play' || chosen < 0) chosen = want;
  return chosen;
}

// HOT
function playTrack(dt, pl) {
  if (race.phase !== OFF && race.mine) return TRACK.race;
  if (elder.on && elder.phase <= RODEO && near(elder.x - pl.x, elder.z - pl.z, M.elderRange)) return TRACK.elder;
  if (chasing(dt, pl)) return TRACK.chase;
  const home = inYard(pl.x, pl.z);
  if (home && harv.phase !== 0) return TRACK.harvester;
  const meeting = meet.phase === BET || meet.phase === HEAT || meet.phase === RIDE;
  if (meeting && shop.course === 1 && near(pl.x - R.gateX, pl.z - R.gateZ, M.courseRange)) return TRACK.raceday;
  if (home) return TRACK.ranch;
  const ring = ringAt(pl.x, pl.z);
  return ring === RING_MEADOW ? TRACK.meadow : ring === RING_BOG ? TRACK.bog : ring === RING_CAVERNS ? TRACK.caverns : TRACK.volcano;
}

// HOT
function near(dx, dz, r) {
  return dx * dx + dz * dz < r * r;
}

// A unicorn near the player is running, slowed or tangled; held a while after the last one.
// HOT
function chasing(dt, pl) {
  chaseT = Math.max(0, chaseT - dt);
  lookT += dt;
  if (lookT < 0.25) return chaseT > 0;
  lookT = 0;
  for (const u of pool) {
    if ((u.state === FLEE || u.state === SLOWED || u.state === TANGLED) && near(u.x - pl.x, u.z - pl.z, M.chaseRange)) chaseT = M.chaseHold;
  }
  return chaseT > 0;
}
