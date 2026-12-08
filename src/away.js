// ===== AWAY =====
// Batch 4f (GDD 7 away progress, ADR 0002; stated assumptions GDD 14 items 112 to 118): time
// the game was closed or hidden runs the barn on, gains only, capped. The play rules are stepped
// in fixed steps: breed clocks, tap drips, horn growth, plot growth and wild patch regrowth.
// Hunger, escapes, bounties, the goblin, the harvester and the hunt stay frozen. A welcome-back
// card (Company notice voice) lists what changed.
import { CONFIG, t } from './config.js';
import { breed, stepBreed } from './breed.js';
import { sustain, stepSustain } from './sustain.js';
import { crops, growCrops } from './crops.js';
import { markEvent } from './perf.js';

const A = CONFIG.away;
export const away = {
  version: 0, notice: false, noticeT: 0, text: '',
  // The last away run: seconds applied and what it gained (test hook and the card).
  secs: 0, foals: 0, fuel: 0, horns: 0, ripe: 0, runs: 0,
};

// Seconds of away time from a start and an end timestamp (ms): never negative (runAway caps it).
export function awaySeconds(fromMs, toMs) {
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return 0;
  return Math.max(0, (toMs - fromMs) / 1000);
}

// Runs secs of away time on the barn (gains only; at most the cap, the one place it is applied); shows the card when it was long enough and
// anything was gained. Not per frame: on a load or a return to the page.
export function runAway(secs) {
  away.secs = 0;
  away.foals = away.fuel = away.horns = away.ripe = 0;
  if (!A.enabled || !(secs > 0)) return false;
  const total = Math.min(A.cap, secs);
  const f0 = breed.made;
  const m0 = sustain.made;
  const h0 = sustain.grown;
  const r0 = crops.ripened;
  let left = total;
  while (left > 0) {
    const dt = Math.min(A.step, left);
    stepBreed(dt);
    stepSustain(dt);
    growCrops(dt);
    left -= dt;
  }
  away.secs = total;
  away.foals = breed.made - f0;
  away.fuel = sustain.made - m0;
  away.horns = sustain.grown - h0;
  away.ripe = crops.ripened - r0;
  away.runs++;
  markEvent('away');
  const gained = away.foals + away.fuel + away.horns + away.ripe > 0;
  if (gained) {
    breed.dirty = true;
    sustain.dirty = true;
    crops.dirty = true;
  }
  if (total >= A.cardAfter && gained) showCard();
  return gained;
}

// The card's text, built once per away run: the Company line, then each non-zero gain.
function showCard() {
  const parts = [];
  if (away.foals) parts.push(t('awayFoals').replace('{n}', away.foals));
  if (away.fuel) parts.push(t('awayFuel').replace('{n}', away.fuel));
  if (away.horns) parts.push(t('awayHorns').replace('{n}', away.horns));
  if (away.ripe) parts.push(t('awayRipe').replace('{n}', away.ripe));
  away.text = t('noticeAway') + '\n' + parts.join(', ');
  away.notice = true;
  away.noticeT = A.cardTime;
  away.version++;
}

// The card timer (play time).
// HOT
export function stepAway(dt) {
  if (!away.notice) return;
  away.noticeT -= dt;
  if (away.noticeT > 0) return;
  away.noticeT = 0;
  away.notice = false;
  away.version++;
}

// A new run or a load clears the card.
export function resetAway() {
  away.notice = false;
  away.noticeT = 0;
  away.text = '';
  away.secs = 0;
  away.foals = away.fuel = away.horns = away.ripe = 0;
  away.version++;
}

// Test hook snapshot (read-only; allocates).
export function awayInfo() {
  return { secs: away.secs, foals: away.foals, fuel: away.fuel, horns: away.horns, ripe: away.ripe, runs: away.runs, notice: away.notice, text: away.text };
}
