// ===== RACE OFFICE HUD =====
// Batch R1: the clerk's line at the top of the office's panels (race.js and meet.js say what is
// open). A line may hold one {t}, the meet clock, or one {n}, a sum owed or paid. Written only
// when the line, its second or its sum changes.
import { CONFIG, t } from './config.js';
import { ranch, RACE, TOTE, OFFICE } from './ranch.js';
import { race, canRace } from './race.js';
import { meet, CALL, BET, HEAT, RIDE } from './meet.js';
import { office, owed, OFFICE_ON } from './office.js';
import { rodeo } from './rodeo.js';
import { show, setText } from './ui.js';

const SLOTS = CONFIG.pens.max * CONFIG.pens.slots;
// Which of the clerk's lines (config text clerk0 on) is up.
const PAID = 0;
const OWED = 1;
const LEADING = 2;
const WAITING = 3;
const CALLED = 4;
const OPEN = 5;
const OPEN_NO_RACER = 6;
const OPEN_RIDDEN = 7;
const BET_IN = 8;
const BET_IN_RIDE = 9;
const RUNNING = 10;
const LAST_RIDE = 11;
const LAST_NO_RACER = 12;
const ANY_TIME = 13;
const ANY_NO_RACER = 14;
const COUNT = 15;
const PRE = [];
const POST = [];
// 0 no slot in the line, 1 the clock, 2 a sum.
const SLOT = [];
const CLOCK = [];
const el = {};
const shown = { up: false, line: -1, secs: -1, version: -1 };

export function makeOfficeHud(dom) {
  for (let k = 0; k < COUNT; k++) {
    const parts = t('clerk' + k).split(/\{[tn]\}/);
    PRE.push(parts[0]);
    POST.push(parts[1] || '');
    SLOT.push(/\{t\}/.test(t('clerk' + k)) ? 1 : /\{n\}/.test(t('clerk' + k)) ? 2 : 0);
  }
  for (let n = 0; n <= 600; n++) CLOCK.push(Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'));
  Object.assign(el, { say: dom.penSay, pre: dom.penSayPre, mid: dom.penSayMid, post: dom.penSayPost });
  setText(dom.penSayName, t('clerkName'));
}

// How many unicorns in the pens can still race.
// HOT
export function fitRacers() {
  let n = 0;
  for (let i = 0; i < SLOTS; i++) if (canRace(i)) n++;
  return n;
}

// HOT
function lineNow() {
  if (office.paidT > 0) return PAID;
  if (owed() && ranch.open === OFFICE) return OWED;
  const fit = fitRacers() > 0;
  if (!CONFIG.meet.enabled) return rodeo.leading ? LEADING : fit ? ANY_TIME : ANY_NO_RACER;
  if (meet.phase === CALL) return CALLED;
  if (meet.phase === HEAT) return RUNNING;
  if (meet.phase === BET) return betLine(fit && race.open && !rodeo.leading, fit);
  if (meet.phase !== RIDE) return WAITING;
  return rodeo.leading ? LEADING : fit ? LAST_RIDE : LAST_NO_RACER;
}

// HOT
function betLine(ride, fit) {
  if (meet.bet >= 0) return ride ? BET_IN_RIDE : BET_IN;
  if (meet.rode) return OPEN_RIDDEN;
  if (rodeo.leading) return LEADING;
  return fit ? OPEN : OPEN_NO_RACER;
}

// HOT
export function drawOfficeHud() {
  const up = OFFICE_ON && (ranch.open === OFFICE || ranch.open === RACE || ranch.open === TOTE);
  if (up !== shown.up) {
    shown.up = up;
    show(el.say, up);
  }
  if (!up) return;
  const k = lineNow();
  const secs = SLOT[k] === 1 ? Math.min(600, Math.max(0, Math.ceil(meet.t))) : -1;
  if (k === shown.line && secs === shown.secs && office.version === shown.version) return;
  shown.line = k;
  shown.secs = secs;
  shown.version = office.version;
  setText(el.pre, PRE[k]);
  setText(el.mid, SLOT[k] === 1 ? CLOCK[secs] : SLOT[k] === 2 ? (k === PAID ? office.paidText : office.owedText) : '');
  setText(el.post, POST[k]);
}
