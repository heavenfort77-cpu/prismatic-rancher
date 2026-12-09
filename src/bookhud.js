// ===== TRAIT BOOK HUD =====
// Batch 5d (GDD 14 items 265 and 266): the book panel (wordless: the kept count, 7 medal marks,
// 12 colour cells with rarity steps, 7 trait cells and the Elder) and the new-entry mark beside
// the pip row. Cells are built once at boot; everything is written only when the book changes
// or the panel opens or closes.
import { CONFIG, t } from './config.js';
import { book, ENTRIES, TRAIT0, ELDER, MEDALS, keptCount } from './book.js';
import { ranch, BOOK } from './ranch.js';
import { TRAITS } from './genes.js';
import { show, setText } from './ui.js';

const COLORS = CONFIG.rarity.colors.length;
const cells = [];
const medals = [];
const COUNT_TEXT = [];
// New-entry mark text per trait set, with the Elder mark after it (index traits + 128 * elder).
const TELL_TEXT = [];
const el = {};
// The Elder's fill: bone-white, as its placeholder body.
const ELDER_FILL = CONFIG.rarity.colors[9];
const shown = { version: -1, open: false, tell: false };

export function makeBookHud(dom) {
  if (!CONFIG.book.enabled) return;
  const glyphs = t('traitGlyphs');
  const medalGlyphs = t('medalGlyphs');
  const medalNames = t('medalNames').split('|');
  if (medalGlyphs.length !== MEDALS || medalNames.length !== MEDALS) throw new Error('medalGlyphs and medalNames need one per medal');
  Object.assign(el, { panel: dom.bookPanel, tell: dom.bookTell, count: dom.bookCount });
  setText(dom.bookHead, t('book'));
  dom.bookCount.setAttribute('aria-label', t('bookCount'));
  dom.bookTell.setAttribute('aria-label', t('bookTell'));
  for (let n = 0; n <= ENTRIES; n++) COUNT_TEXT.push(n + '/' + ENTRIES);
  for (let e = 0; e <= 1; e++) for (let m = 0; m < 1 << TRAITS; m++) {
    let s = '';
    for (let k = 0; k < TRAITS; k++) if ((m >> k) & 1) s += glyphs[k];
    TELL_TEXT.push(e ? s + t('elderGlyph') : s);
  }
  for (let k = 0; k < MEDALS; k++) {
    const m = document.createElement('span');
    m.className = 'book__medal';
    m.textContent = medalGlyphs[k];
    m.setAttribute('aria-label', medalNames[k]);
    m.setAttribute('role', 'img');
    dom.bookMedals.appendChild(m);
    medals.push(m);
  }
  for (let k = 0; k < ENTRIES; k++) {
    const c = document.createElement('span');
    c.className = 'book__cell';
    c.setAttribute('role', 'img');
    if (k < COLORS) {
      c.style.setProperty('--c', CONFIG.rarity.colors[k]);
      c.textContent = String(CONFIG.rarity.steps[k]);
      dom.bookColors.appendChild(c);
    } else if (k < ELDER) {
      c.textContent = glyphs[k - TRAIT0];
      dom.bookMarks.appendChild(c);
    } else {
      c.style.setProperty('--c', ELDER_FILL);
      c.textContent = t('elderGlyph');
      dom.bookMarks.appendChild(c);
    }
    cells.push(c);
  }
}

// HOT
export function drawBookHud() {
  if (!CONFIG.book.enabled) return;
  const open = ranch.open === BOOK;
  if (book.version === shown.version && open === shown.open) return;
  shown.version = book.version;
  shown.open = open;
  drawTell();
  show(el.panel, open);
  if (!open) return;
  setText(el.count, COUNT_TEXT[keptCount()]);
  for (let k = 0; k < ENTRIES; k++) {
    cells[k].classList.toggle('is-kept', ((book.kept >> k) & 1) === 1);
    cells[k].classList.toggle('is-popped', ((book.popped >> k) & 1) === 1);
  }
  for (let k = 0; k < MEDALS; k++) medals[k].classList.toggle('is-on', ((book.medals >> k) & 1) === 1);
}

// The new-entry mark: the new colour as its fill, the new traits (and the Elder) as marks.
// HOT
function drawTell() {
  const on = book.tellT > 0;
  show(el.tell, on);
  if (!on) return;
  el.tell.style.setProperty('--c', book.tellColor >= 0 ? CONFIG.rarity.colors[book.tellColor] : book.tellElder ? ELDER_FILL : 'transparent');
  setText(el.tell, TELL_TEXT[book.tellTraits + (book.tellElder << TRAITS)]);
}
