// ===== TITLE =====
// The V logo at the start, and the title: two candy barn doors with the lettering on them, which
// part when a game is chosen and close again on the way back. Pictures and sizes are set at boot and
// on a resize only; the browser runs the movement (index.html, CSS: TITLE).
import { CONFIG } from './config.js';
import { dom, show } from './ui.js';
import { TITLE_ART } from './title_art.js';

const T = CONFIG.title;
const SP = CONFIG.splash;
const WOOD = T.colors;
let started = false;
let closing = 0;

export function makeTitle() {
  for (const img of document.querySelectorAll('[data-art]')) img.src = TITLE_ART[img.dataset.art][2];
  const root = document.documentElement.style;
  root.setProperty('--art-vl', `url(${TITLE_ART.vLeft[2]})`);
  root.setProperty('--art-vr', `url(${TITLE_ART.vRight[2]})`);
  root.setProperty('--door-s', T.doorSeconds + 's');
  root.setProperty('--v-first', SP.first + 's');
  root.setProperty('--v-second', SP.second + 's');
  root.setProperty('--v-glint', SP.glint + 's');
  root.setProperty('--v-out', SP.seconds - SP.fade + 's');
  root.setProperty('--v-fade', SP.fade + 's');
  addEventListener('keydown', onKey);
  document.addEventListener('pointerover', (e) => {
    if (e.target.classList && e.target.classList.contains('menu__button')) e.target.focus({ preventScroll: true });
  });
}

// The menu on top, if any.
function openMenu() {
  for (const m of [dom.error, dom.help, dom.credits, dom.ending, dom.pause, dom.title]) if (!m.classList.contains('is-hidden')) return m;
  return null;
}

// Up and down choose a menu button (the chosen one is wide); Enter presses it.
function onKey(e) {
  const step = e.code === 'ArrowDown' || e.code === 'KeyS' ? 1 : e.code === 'ArrowUp' || e.code === 'KeyW' ? -1 : 0;
  if (step === 0 || e.altKey || e.ctrlKey || e.metaKey) return;
  const menu = openMenu();
  if (!menu) return;
  const list = [...menu.querySelectorAll('.menu__button')].filter((b) => b.offsetParent !== null);
  if (list.length === 0) return;
  e.preventDefault();
  const at = list.indexOf(document.activeElement);
  list[at < 0 ? 0 : (at + step + list.length) % list.length].focus();
}

// A whole number of the screen's own dots to an art pixel, as large as fits.
function crisp(most, dpr) {
  return Math.max(Math.floor(most * dpr), 1) / dpr;
}

export function sizeTitle(w, h, dpr) {
  const root = document.documentElement.style;
  const logoH = TITLE_ART.logo[1] + TITLE_ART.ribbon[1];
  const tall = h > w;
  root.setProperty('--ts', crisp(Math.min(w * T.logoWide / TITLE_ART.logo[0], h * T.logoHigh / logoH), dpr) + 'px');
  root.setProperty('--fs', crisp(Math.min(w * (tall ? T.figureWideTall : T.figureWide) / TITLE_ART.machine[0], h * (tall ? T.figureHighTall : T.figureHigh) / TITLE_ART.machine[1]), dpr) + 'px');
  root.setProperty('--vs', crisp(Math.min(w * SP.wide / TITLE_ART.vLeft[0], h * SP.high / TITLE_ART.vLeft[1]), dpr) + 'px');
  for (const c of [dom.doorL, dom.doorR]) drawDoor(c, Math.ceil(w / 2 / T.doorPixel), Math.ceil(h / T.doorPixel));
}

// One barn door in gingerbread planks, a candy-cane frame and cross, icing along the top. The edge
// that meets the other door is on the right (the right door is the same picture turned round).
function drawDoor(c, w, h) {
  c.width = w;
  c.height = h;
  c.style.width = w * T.doorPixel + 'px';
  c.style.height = h * T.doorPixel + 'px';
  const g = c.getContext('2d');
  const box = (x, y, bw, bh, col) => { g.fillStyle = col; g.fillRect(x, y, bw, bh); };
  const [light, base, dark, line] = WOOD.wood;
  const P = T.plank;
  box(0, 0, w, h, base);
  for (let x = w; x > -P; x -= P) {
    box(x, 0, 1, h, dark);
    box(x + 1, 0, 1, h, light);
    const k = Math.round((w - x) / P);
    for (let y = (k * 37) % 50 - 20; y < h; y += 46) {
      box(x + 4, y, 1, 14, dark);
      box(x + P - 5, y + 19, 1, 9, dark);
    }
  }
  // The cross (two rails on a narrow door), then the frame over its ends.
  const narrow = h > w * 1.6;
  const F = narrow ? T.frame - 3 : T.frame;
  if (narrow) for (const y0 of [Math.round(h * 0.14), Math.round(h * 0.7)]) {
    for (let x = 0; x < w; x++) cane(box, x, y0, 1, F, '');
    box(0, y0 - 1, w, 1, line);
    box(0, y0 + F, w, 1, line);
  } else for (let y = F; y < h - F; y++) {
    const at = (y - F) / (h - 2 * F) * (w - 2 * F);
    for (const x of [F + at, w - F - at]) cane(box, Math.round(x) - 4, y, 9, 1, line);
  }
  for (let x = 0; x < w; x++) {
    cane(box, x, 0, 1, F, '');
    cane(box, x, h - F, 1, F, '');
  }
  for (let y = 0; y < h; y++) {
    cane(box, 0, y, F, 1, '');
    cane(box, w - F, y, F, 1, '');
  }
  g.strokeStyle = line;
  g.lineWidth = 1;
  g.strokeRect(F + 0.5, F + 0.5, w - 2 * F - 1, h - 2 * F - 1);
  box(w - 1, 0, 1, h, line);
  // Icing drips.
  for (let x = 0, k = 0; x < w; x += 9, k++) {
    const len = F + 3 + (k * 5) % 11;
    box(x, 0, 9, F + 1, WOOD.icing[0]);
    box(x + 1, 0, 7, len, WOOD.icing[0]);
    box(x + 2, len, 5, 1, WOOD.icing[0]);
    box(x + 6, F + 1, 2, len - F - 1, WOOD.icing[1]);
    box(x + 2, len + 1, 5, 1, WOOD.icing[1]);
  }
  // The handle.
  const hy = Math.round(h * 0.56);
  box(w - F - 8, hy - 1, 6, 20, line);
  box(w - F - 7, hy, 4, 18, WOOD.gold[1]);
  box(w - F - 7, hy, 1, 18, WOOD.gold[0]);
}

// A run of candy cane: red and white on the slant, edged when line is given.
function cane(box, x, y, w, h, line) {
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
    const edge = line !== '' && (i === 0 || i === w - 1);
    box(x + i, y + j, 1, 1, edge ? line : (Math.floor((x + i + y + j) / 6) & 1) === 0 ? WOOD.cane[0] : WOOD.cane[1]);
  }
}

// The title comes in: the doors shut (already shut the first time), Play or Continue chosen.
export function titleIn() {
  clearTimeout(closing);
  show(dom.doors, true);
  if (started) void dom.doors.offsetWidth;
  started = true;
  dom.doors.classList.remove('is-open');
  dom.btnPlay.focus({ preventScroll: true });
}

// A game was chosen: the lettering swells and goes, and the doors part on it.
export function titleOut() {
  const r = dom.logo.getBoundingClientRect();
  const s = dom.doorLogo.style;
  s.left = r.left + 'px';
  s.top = r.top + 'px';
  s.width = r.width + 'px';
  void dom.doors.offsetWidth;
  dom.doors.classList.add('is-open');
  clearTimeout(closing);
  closing = setTimeout(() => show(dom.doors, false), T.doorSeconds * 1000 + 100);
}

// The V's sound, made in code: two horns ringing home and a glint. Silent where the page may not
// play yet (most browsers before the first tap), and when music is off.
export function playSting(on) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!on || !AC) return;
  let ctx = null;
  try {
    ctx = new AC();
  } catch (e) {
    return;
  }
  const end = () => { if (ctx.state !== 'closed') ctx.close().catch(() => {}); };
  ctx.resume().catch(() => {});
  setTimeout(end, SP.seconds * 1000 + 1200);
  if (ctx.state !== 'running') return;
  sting(ctx, ctx.currentTime);
}

// Writes the sting into an audio context, starting at t0 (also used by the trailer).
export function sting(ctx, t0) {
  const out = ctx.createGain();
  out.gain.value = SP.volume;
  out.connect(ctx.destination);
  const tone = (type, f0, f1, at, len, loud) => {
    const o = ctx.createOscillator();
    const a = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0 + at);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + at + len);
    a.gain.setValueAtTime(0.0001, t0 + at);
    a.gain.exponentialRampToValueAtTime(loud, t0 + at + 0.008);
    a.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
    o.connect(a);
    a.connect(out);
    o.start(t0 + at);
    o.stop(t0 + at + len + 0.02);
  };
  // Each horn: a thump, a splash of goo falling in pitch, and a ring (the second a fifth above).
  for (const [at, up] of [[SP.first, 1], [SP.second, 1.5]]) {
    tone('sine', 150, 42, at, 0.28, 0.9);
    tone('triangle', 900, 180, at, 0.12, 0.3);
    for (const m of [1, 2.01, 3.02]) tone('sine', SP.ring * up * m, SP.ring * up * m, at, 1.1 / m, 0.22 / m);
  }
  SP.glintNotes.forEach((f, k) => tone('triangle', f, f, SP.glint + k * 0.07, 0.5, 0.16));
}
