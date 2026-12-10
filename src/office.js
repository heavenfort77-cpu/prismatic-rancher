// ===== RACE OFFICE =====
// Batch R1 (owner 2026-12-10, GDD 14 items 356 on): the building at the racecourse gate. Its clerk
// says when a race can be ridden or bet on; its menu leads to the race desk and the betting desk
// (the panels of 6a.1 and 6b), and pays out. Prizes and bet winnings wait here until collected:
// they never run out and are saved. This module holds the menu and what is owed; the building is
// drawn with the course (race.js) and the clerk's lines are in officehud.js.
import { CONFIG, t } from './config.js';
import { ranch, bankResource, FUEL, SHRAP, RACE, TOTE, OFFICE } from './ranch.js';

const O = CONFIG.office;
export const OFFICE_ON = O.enabled && CONFIG.race.enabled;
// The menu, the race desk, the betting desk.
export const MENU = 0;
export const RACE_DESK = 1;
export const BET_DESK = 2;
// view: which panel is up. fuel, shrap: owed to the player. paidT: seconds the clerk still talks
// of the last payout. owedText, paidText: those sums in words, rebuilt only when they change.
export const office = { view: MENU, fuel: 0, shrap: 0, paidT: 0, owedText: '', paidText: '', version: 0, dirty: false, paid: 0 };

function words(fuel, shrap) {
  const out = [];
  if (fuel > 0) out.push(fuel + ' ' + t('fuelLabel'));
  if (shrap > 0) out.push(shrap + ' ' + t('shrapLabel'));
  return out.join(', ');
}

function count(n) {
  return Number.isInteger(n) && n > 0 ? n : 0;
}

// A new run or a load.
export function resetOffice(save) {
  const s = save && typeof save === 'object' ? save : {};
  office.view = MENU;
  office.fuel = count(s.fuel);
  office.shrap = count(s.shrap);
  office.paidT = 0;
  office.paidText = '';
  office.owedText = words(office.fuel, office.shrap);
  office.dirty = false;
  office.paid = 0;
  office.version++;
}

export function officeSave() {
  return { fuel: office.fuel, shrap: office.shrap };
}

// A prize or a bet's winnings: kept here for the player (with the office off, banked at once).
// HOT
export function owe(kind, n) {
  if (n <= 0) return;
  if (!OFFICE_ON) {
    bankResource(kind, n);
    return;
  }
  if (kind === SHRAP) office.shrap += n;
  else office.fuel += n;
  office.owedText = words(office.fuel, office.shrap);
  office.view = MENU;
  office.paidT = 0;
  office.dirty = true;
  office.version++;
}

// True while something waits to be collected.
// HOT
export function owed() {
  return office.fuel > 0 || office.shrap > 0;
}

// The panel of a player at the office.
// HOT
export function officePanel() {
  return office.view === RACE_DESK ? RACE : office.view === BET_DESK ? TOTE : OFFICE;
}

// Away from the office, or riding: back to the menu.
// HOT
export function closeOffice() {
  if (office.view === MENU) return;
  office.view = MENU;
  office.version++;
}

// A menu pick: 1 the race desk, 2 the betting desk, 3 collect.
export function officePick(pick) {
  if (pick === 1) office.view = RACE_DESK;
  else if (pick === 2 && CONFIG.meet.enabled) office.view = BET_DESK;
  else if (pick === 3) collectOwed();
  office.version++;
}

function collectOwed() {
  if (!owed()) return;
  office.paidText = office.owedText;
  office.paidT = O.paidTime;
  office.paid += office.fuel + office.shrap;
  bankResource(FUEL, office.fuel);
  bankResource(SHRAP, office.shrap);
  office.fuel = office.shrap = 0;
  office.owedText = '';
  office.dirty = true;
}

// HOT
export function stepOffice(dt) {
  if (office.paidT > 0) office.paidT = Math.max(0, office.paidT - dt);
}

// True once when what is owed wants a save; clears the flag.
export function takeOfficeDirty() {
  const d = office.dirty;
  office.dirty = false;
  return d;
}

// Invariants, every tick in bot runs.
export function checkOffice(violations) {
  if (!Number.isInteger(office.fuel) || !Number.isInteger(office.shrap) || office.fuel < 0 || office.shrap < 0) violations.push('race office owes ' + office.fuel + ' Fuel, ' + office.shrap + ' Shrapnel');
  if (office.view !== MENU && ranch.open !== RACE && ranch.open !== TOTE && ranch.open !== OFFICE) violations.push('race office desk ' + office.view + ' open in panel ' + ranch.open);
}

// Test hooks: something owed; a planted fault.
export function oweForTest(fuel, shrap) {
  owe(FUEL, fuel);
  owe(SHRAP, shrap);
}

export function breakOfficeForTest() {
  office.fuel = -1;
}

export function officeInfo() {
  return { ...office };
}
