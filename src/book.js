// ===== TRAIT BOOK =====
// Batch 5d (GDD 9 and 14 items 261 to 273): the long-term goal. 20 entries: the 12 colours, the
// 7 placeholder traits and the Elder, each with two stamps. Kept: a unicorn carrying it is tied
// into the cart or born in a pen (the Elder: tamed). Popped: a unicorn carrying it is harvested
// (a pop also keeps). Medals (the achievements) follow from the bits, plus Triple (a kept unicorn
// with 3 traits), each shown once as a Company notice card. Entries are set in event code only
// (tie, birth, pop, tame), never per frame. Leaf module: hunt.js, breed.js, harvester.js and
// elder.js call it; main.js infers a v23 save's book from what it holds. The prop is one box.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { traitsOf, countBits, TRAITS } from './genes.js';
import { markEvent } from './perf.js';

const K = CONFIG.book;
const COLORS = CONFIG.rarity.colors.length;
// Entry bits: colours 0 to 11, traits 12 to 18, the Elder 19.
export const TRAIT0 = COLORS;
export const ELDER = COLORS + TRAITS;
export const ENTRIES = ELDER + 1;
const ALL = (1 << ENTRIES) - 1;
const RAINBOW_BITS = (1 << 7) - 1;
const OFF_BITS = ((1 << COLORS) - 1) & ~RAINBOW_BITS;
const TRAIT_BITS = ((1 << TRAITS) - 1) << TRAIT0;
const ELDER_BIT = 1 << ELDER;
// Medals, in panel order.
export const RAINBOW = 0;
export const OFF = 1;
export const SPICE = 2;
export const TRIPLE = 3;
export const ELDER_MEDAL = 4;
export const FULL = 5;
export const LEDGER = 6;
export const MEDALS = 7;
const MEDAL_ALL = (1 << MEDALS) - 1;
// Medals that follow from the bits alone (Triple is an event: a 3-trait unicorn kept).
const DERIVED = MEDAL_ALL & ~(1 << TRIPLE);

// kept, popped: entry bits; medals: medal bits. notice: the medal whose card shows (-1 none);
// pending: medals still to show. tell*: the new-entry mark (colour or -1, trait bits, Elder).
export const book = {
  kept: 0, popped: 0, medals: 0, notice: -1, noticeT: 0, pending: 0,
  tellColor: -1, tellTraits: 0, tellElder: 0, tellT: 0,
  version: 0, dirty: false, keeps: 0, pops: 0, cards: 0, lastKept: 0, silent: false,
};

let prop = null;

export function makeBook(scene, mats) {
  if (!K.enabled) return;
  const [w, h, d] = K.size;
  const g = new THREE.BoxGeometry(w, h, d).translate(K.x, h / 2, K.z);
  const c = new THREE.Color(CONFIG.colors.book);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  prop = new THREE.Mesh(g, mats.solid);
  prop.matrixAutoUpdate = false;
  prop.updateMatrix();
  scene.add(prop);
}

// Fresh (empty), or the saved book; bad bits are masked, nothing popped without kept, and the
// medals that follow from the bits are worked out again (no cards). Returns true when the save
// held a book (a v23 save has none: main.js infers it).
export function resetBook(save) {
  const s = save && typeof save === 'object' ? save : {};
  book.kept = Number.isInteger(s.kept) ? s.kept & ALL : 0;
  book.popped = Number.isInteger(s.popped) ? s.popped & book.kept : 0;
  book.medals = Number.isInteger(s.medals) ? s.medals & (1 << TRIPLE) : 0;
  book.medals |= earned();
  book.notice = -1;
  book.noticeT = 0;
  book.pending = 0;
  book.tellColor = -1;
  book.tellTraits = 0;
  book.tellElder = 0;
  book.tellT = 0;
  book.keeps = book.pops = book.cards = 0;
  book.lastKept = book.kept;
  book.silent = false;
  book.dirty = false;
  book.version++;
  return Number.isInteger(s.kept);
}

export function bookSave() {
  return { kept: book.kept, popped: book.popped, medals: book.medals };
}

// The medals the bits give now.
// HOT
function earned() {
  let m = 0;
  if ((book.kept & RAINBOW_BITS) === RAINBOW_BITS) m |= 1 << RAINBOW;
  if ((book.kept & OFF_BITS) === OFF_BITS) m |= 1 << OFF;
  if ((book.kept & TRAIT_BITS) === TRAIT_BITS) m |= 1 << SPICE;
  if (book.kept & ELDER_BIT) m |= 1 << ELDER_MEDAL;
  if (book.kept === ALL) m |= 1 << FULL;
  if (book.popped === ALL) m |= 1 << LEDGER;
  return m;
}

// Entry bits of a unicorn: its colour and every trait it carries.
// HOT
function bitsOf(color, gene) {
  const c = color >= 0 && color < COLORS ? 1 << color : 0;
  return c | (traitsOf(gene) << TRAIT0);
}

// New medals: each shows its card in turn (none while inferring a save).
// HOT
function award(m) {
  const fresh = m & ~book.medals;
  if (fresh === 0) return;
  book.medals |= fresh;
  if (!book.silent) {
    book.pending |= fresh;
    if (book.notice < 0) nextCard();
  }
  book.dirty = true;
  book.version++;
}

// HOT
function nextCard() {
  if (book.pending === 0) return;
  let k = 0;
  while (((book.pending >> k) & 1) === 0) k++;
  book.pending &= ~(1 << k);
  book.notice = k;
  book.noticeT = K.noticeTime;
  book.cards++;
  markEvent('medal');
}

// Keeps bits; a first entry shows its mark beside the pip row (not while inferring a save).
// HOT
function keepBits(bits, triple) {
  const fresh = bits & ~book.kept;
  if (fresh !== 0) {
    book.kept |= fresh;
    book.keeps++;
    book.dirty = true;
    book.version++;
    if (!book.silent) {
      book.tellColor = fresh & ((1 << COLORS) - 1) ? 31 - Math.clz32(fresh & ((1 << COLORS) - 1)) : -1;
      book.tellTraits = (fresh & TRAIT_BITS) >> TRAIT0;
      book.tellElder = fresh & ELDER_BIT ? 1 : 0;
      book.tellT = K.tellTime;
      markEvent('book');
    }
  }
  award(earned() | (triple ? 1 << TRIPLE : 0));
}

// A unicorn tied into the cart or born in a pen.
// HOT
export function keepUnicorn(color, gene) {
  if (!K.enabled) return;
  keepBits(bitsOf(color, gene), countBits(traitsOf(gene)) >= K.tripleTraits);
}

// A unicorn harvested: kept (if it was not) and popped.
// HOT
export function popUnicorn(color, gene) {
  if (!K.enabled) return;
  popBits(bitsOf(color, gene), countBits(traitsOf(gene)) >= K.tripleTraits);
}

// The Elder tamed.
// HOT
export function keepElder() {
  if (!K.enabled) return;
  keepBits(ELDER_BIT, false);
}

// The Elder harvested.
// HOT
export function popElder() {
  if (!K.enabled) return;
  popBits(ELDER_BIT, false);
}

// HOT
function popBits(bits, triple) {
  keepBits(bits, triple);
  if ((bits & ~book.popped) === 0) return;
  book.popped |= bits;
  book.pops++;
  book.dirty = true;
  book.version++;
  award(earned());
}

// A v23 save's book is worked out from what it holds (main.js): no marks, no cards.
export function inferStart() {
  book.silent = true;
}

export function inferEnd() {
  book.silent = false;
  book.tellT = 0;
  book.tellColor = -1;
  book.tellTraits = book.tellElder = 0;
  book.lastKept = book.kept;
  book.version++;
}

// Timers, play time only: the new-entry mark and the medal cards (one after another).
// HOT
export function stepBook(dt) {
  if (!K.enabled) return;
  if (book.tellT > 0) {
    book.tellT = Math.max(0, book.tellT - dt);
    if (book.tellT === 0) book.version++;
  }
  if (book.noticeT > 0) {
    book.noticeT = Math.max(0, book.noticeT - dt);
    if (book.noticeT === 0) {
      book.notice = -1;
      nextCard();
      book.version++;
    }
  }
}

// True when x,z is at the book (its panel opens).
// HOT
export function atBook(x, z) {
  return K.enabled && (x - K.x) * (x - K.x) + (z - K.z) * (z - K.z) <= K.radius * K.radius;
}

// Entries kept (genes.js countBits counts only the 7 trait bits, so this counts all 20).
// HOT
export function keptCount() {
  let n = 0;
  for (let b = book.kept & ALL; b !== 0; b &= b - 1) n++;
  return n;
}

// True once when the book wants a save; clears the flag.
export function takeBookDirty() {
  const d = book.dirty;
  book.dirty = false;
  return d;
}

// Invariants, every tick in bot runs: kept never loses a bit, nothing popped without kept, no
// stray bits, the derived medals match the bits, a card only for an earned medal.
export function checkBook(violations) {
  if (!K.enabled) return;
  if ((book.lastKept & ~book.kept) !== 0) violations.push('book lost kept bits ' + (book.lastKept & ~book.kept));
  book.lastKept = book.kept;
  if ((book.popped & ~book.kept) !== 0) violations.push('book popped without kept: ' + (book.popped & ~book.kept));
  if ((book.kept & ~ALL) !== 0 || (book.medals & ~MEDAL_ALL) !== 0) violations.push('book stray bits');
  if ((book.medals & DERIVED) !== earned()) violations.push('book medals ' + book.medals + ' do not match the bits (' + earned() + ')');
  if (book.notice >= 0 && ((book.medals >> book.notice) & 1) === 0) violations.push('book card for an unearned medal ' + book.notice);
}

// Planted faults (the monitor must fire): drop a kept bit, pop an unkept entry, award a medal early.
export function breakBookForTest(kind) {
  if (kind === 'lose') book.kept &= ~1;
  else if (kind === 'pop') {
    book.kept &= ~(1 << 11);
    book.popped |= 1 << 11;
  } else if (kind === 'medal') book.medals |= 1 << FULL;
}

export function bookInfo() {
  return {
    kept: book.kept, popped: book.popped, medals: book.medals, notice: book.notice, noticeT: book.noticeT, pending: book.pending,
    tellColor: book.tellColor, tellTraits: book.tellTraits, tellElder: book.tellElder, tellT: book.tellT,
    keeps: book.keeps, pops: book.pops, cards: book.cards, count: keptCount(), entries: ENTRIES, prop: prop !== null,
  };
}
