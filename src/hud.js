// ===== HUD =====
// Wordless hunt HUD: net pips, cart slots, struggle meter, track pings with
// rarity pips (readable without colour: step number, gem shape for off-rainbow).
// Built once at boot; per frame it writes only what changed, from prebuilt strings.
import { CONFIG } from './config.js';
import { hunt } from './hunt.js';
import { pool, FREE } from './unicorns.js';
import { show, setText } from './ui.js';

const RAR = CONFIG.rarity;
const P = CONFIG.ping;
const PCT = [];
const PX = [];
const STEP_TEXT = RAR.steps.map(String);
const netPips = [];
const cartSlots = [];
const pings = [];
const el = {};
// Debug flag ?noping: pings off, for the heap control ladder only.
const pingsOff = new URLSearchParams(location.search).has('noping');
const shown = { nets: -1, cart: -1, tie: false, meter: -1, window: -1, act: false, stash: -1 };

export function makeHud(dom) {
  for (let i = 0; i <= 100; i++) PCT.push(String(i / 100));
  for (let i = 0; i <= 4096; i++) PX.push(i + 'px');
  Object.assign(el, { nets: dom.nets, cart: dom.cart, tie: dom.tie, meter: dom.tieMeter, window: dom.tieWindow, act: dom.btnAct, pings: dom.pings, stash: dom.stash });
  for (let i = 0; i < CONFIG.net.count; i++) netPips.push(addChild(el.nets, 'hud__net'));
  for (let i = 0; i < 8; i++) cartSlots.push(addChild(el.cart, 'hud__slot'));
  for (let i = 0; i < P.max; i++) {
    const p = addChild(el.pings, 'ping is-hidden');
    pings.push({ el: p, label: addChild(p, 'ping__pip'), idx: -1, color: -1, x: -1, y: -1, on: false });
  }
}

function addChild(parent, cls) {
  const c = document.createElement('span');
  c.className = cls;
  parent.appendChild(c);
  return c;
}

// HOT
export function updateHud(cam, w, h) {
  if (hunt.nets !== shown.nets) {
    shown.nets = hunt.nets;
    for (let i = 0; i < netPips.length; i++) netPips[i].classList.toggle('is-empty', i >= hunt.nets);
  }
  if (hunt.cartVersion !== shown.cart) drawCartSlots();
  if (hunt.deliveredTotal !== shown.stash) {
    shown.stash = hunt.deliveredTotal;
    setText(el.stash, countText(hunt.deliveredTotal));
  }
  drawTie();
  if (!pingsOff) drawPings(cam, w, h);
}

// Delivered counts change a few times a trip; the number string is made then, not per frame.
function countText(n) { return String(n); }

// HOT
function drawCartSlots() {
  shown.cart = hunt.cartVersion;
  for (let i = 0; i < cartSlots.length; i++) {
    const s = cartSlots[i];
    s.classList.toggle('is-hidden', i >= hunt.capacity);
    s.classList.toggle('is-full', i < hunt.cartCount);
    if (i < hunt.cartCount) s.style.setProperty('--c', RAR.colors[hunt.cartColor[i]]);
  }
}

// HOT
function drawTie() {
  const t = hunt.tieTarget;
  const on = t >= 0;
  if (on !== shown.tie) {
    shown.tie = on;
    show(el.tie, on);
    el.act.classList.toggle('is-tie', on);
  }
  if (!on) return;
  const u = pool[t];
  const m = Math.round(u.meter * 100);
  const wv = Math.round(Math.max(0, u.window / u.windowMax) * 100);
  if (m !== shown.meter) {
    shown.meter = m;
    el.meter.style.setProperty('--m', PCT[m]);
  }
  if (wv !== shown.window) {
    shown.window = wv;
    el.window.style.setProperty('--m', PCT[wv]);
  }
}

// Edge markers toward off-screen unicorns in hearing range (works muted, GDD 5).
// HOT
function drawPings(cam, w, h) {
  let k = 0;
  const r2 = P.range * P.range;
  for (const u of pool) {
    if (k >= pings.length) break;
    if (u.state === FREE) continue;
    const dx = u.x - cam.position.x;
    const dz = u.z - cam.position.z;
    if (dx * dx + dz * dz > r2) continue;
    const nx = dx / cam.right;
    const ny = dz / cam.top;
    const m = Math.max(Math.abs(nx), Math.abs(ny));
    if (m <= 1) continue;
    placePing(pings[k++], u, (nx / m) * 0.5 + 0.5, (ny / m) * 0.5 + 0.5, w, h);
  }
  for (; k < pings.length; k++) {
    if (!pings[k].on) continue;
    pings[k].on = false;
    show(pings[k].el, false);
  }
}

// HOT
function placePing(p, u, fx, fy, w, h) {
  if (!p.on) {
    p.on = true;
    show(p.el, true);
  }
  if (p.idx !== u.i || p.color !== u.color) {
    p.idx = u.i;
    p.color = u.color;
    p.el.style.setProperty('--c', RAR.colors[u.color]);
    p.el.classList.toggle('is-gem', u.color >= RAR.gemFrom);
    setText(p.label, STEP_TEXT[u.color]);
  }
  const x = Math.round(Math.min(w - P.inset, Math.max(P.inset, fx * w)));
  const y = Math.round(Math.min(h - P.inset, Math.max(P.inset, fy * h)));
  if (x !== p.x) {
    p.x = x;
    p.el.style.setProperty('--x', PX[Math.min(4096, x)]);
  }
  if (y !== p.y) {
    p.y = y;
    p.el.style.setProperty('--y', PX[Math.min(4096, y)]);
  }
}
