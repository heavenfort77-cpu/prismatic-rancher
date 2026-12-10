// ===== HUD =====
// Wordless hunt HUD: net pips, cart slots, struggle meter, track pings with
// rarity pips (readable without colour: step number, gem shape for off-rainbow);
// knockdown pips, clamps, bait count, smear and reverse states, faint card (2b); corks in hand
// and fuel canisters in the cart (4b).
// Built once at boot; per frame it writes only what changed, from prebuilt strings.
import { CONFIG, t } from './config.js';
import { hunt, canEatLeaf } from './hunt.js';
import { ranch, RACE, OFFICE } from './ranch.js';
import { pool, FREE } from './unicorns.js';
import { inYard } from './yard.js';
import { iconUrl } from './sprites.js';
import { show, setText } from './ui.js';

const RAR = CONFIG.rarity;
const P = CONFIG.ping;
const PCT = [];
const PX = [];
const STEP_TEXT = RAR.steps.map(String);
// Small counts as prebuilt strings (bait left), so no string is made per frame.
const STEP_TEXT_N = Array.from({ length: 33 }, (v, i) => String(i));
const netPips = [];
const cartSlots = [];
const pings = [];
const el = {};
// Debug flag ?noping: pings off, for the heap control ladder only.
const pingsOff = new URLSearchParams(location.search).has('noping');
const shown = { yard: null, tieColor: -1, tieFar: null, baitColor: -2, leaf: false, nets: -1, cart: -1, tie: false, meter: -1, window: -1, act: false, stash: -1, pips: -1, clamps: -1, bait: -1, corks: -1, smear: false, reverse: false, faint: false };
const knockPips = [];
const clampPips = [];
const corkPips = [];

export function makeHud(dom) {
  for (let i = 0; i <= 100; i++) PCT.push(String(i / 100));
  for (let i = 0; i <= 4096; i++) PX.push(i + 'px');
  Object.assign(el, { nets: dom.nets, cart: dom.cart, tie: dom.tie, tiePip: dom.tiePip, meter: dom.tieMeter, window: dom.tieWindow, act: dom.btnAct, pings: dom.pings, stash: dom.stash,
    pips: dom.pips, clamps: dom.clamps, bait: dom.baitCount, smear: dom.smear, reverse: dom.revBadge, faint: dom.faint, btnClamp: dom.btnClamp, btnThrow: dom.btnThrow, btnDrop: dom.btnDrop,
    hud: dom.hud, netCount: dom.netCount, clampCount: dom.clampCount, throwCount: dom.throwCount, dropCount: dom.dropCount, corkCount: dom.corkCount,
    corks: dom.corks, btnCork: dom.btnCork, canisters: dom.canisters, btnLeaf: dom.btnLeaf, baitIcon: dom.baitIcon });
  for (const k of ['tieMouse', 'tieTouch', 'popMouse', 'popTouch', 'tieFar']) setText(dom[k], t(k));
  bindSwap(dom);
  for (let i = 0; i < CONFIG.net.count; i++) netPips.push(addChild(el.nets, 'hud__net'));
  for (let i = 0; i < CONFIG.pips.count; i++) knockPips.push(addChild(el.pips, 'hud__pip'));
  for (let i = 0; i < CONFIG.clamp.count; i++) clampPips.push(addChild(el.clamps, 'hud__clamp'));
  for (let i = 0; i < CONFIG.toot.corks; i++) corkPips.push(addChild(el.corks, 'hud__cork'));
  for (let i = 0; i < 8; i++) cartSlots.push(addChild(el.cart, 'hud__slot'));
  for (let i = 0; i < P.max; i++) {
    const p = addChild(el.pings, 'ping is-hidden');
    pings.push({ el: p, label: addChild(p, 'ping__pip'), idx: -1, color: -1, x: -1, y: -1, on: false });
  }
}

// Clean HUD (H1): on a phone one tool is in hand, the swap button takes the next.
function bindSwap(dom) {
  const tools = [dom.btnClamp, dom.btnThrow, dom.btnDrop, dom.btnCork];
  let k = 0;
  const hold = () => tools.forEach((b, i) => b.classList.toggle('is-stowed', i !== k));
  dom.btnSwap.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    k = (k + 1) % tools.length;
    hold();
  });
  hold();
}

// The HUD's pictures, cut from the sprite sheets once they are in (load only).
export function paintIcons() {
  const icons = { cart: ['cart', 0], heart: ['heart', 0], fuel: ['fuel', 0], steak: ['steak', 0], shard: ['shard', 0], net: ['net', 0], netted: ['netted', 0], bin: ['bin', 2], crop: ['crop', 1], star: ['star', 0], puff: ['puff', 0],
    hook: ['hook', 0], clamp: ['clamp', 0], crumb: ['crumb', 0], bait: ['bait', 0], cork: ['mark', 1], leaf: ['crop', 25], swap: ['swap', 0], elder: ['elder', 1], post: ['post', 0], gate: ['gate', 0] };
  for (let k = 0; k < 7; k++) icons['trait' + k] = ['trait', k];
  for (const k of Object.keys(icons)) document.documentElement.style.setProperty('--i-' + k, iconUrl(icons[k][0], icons[k][1]));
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
    setText(el.netCount, STEP_TEXT_N[hunt.nets]);
    for (let i = 0; i < netPips.length; i++) netPips[i].classList.toggle('is-empty', i >= hunt.nets);
  }
  if (hunt.cartVersion !== shown.cart) drawCartSlots();
  if (hunt.deliveredTotal !== shown.stash) {
    shown.stash = hunt.deliveredTotal;
    setText(el.stash, countText(hunt.deliveredTotal));
  }
  // Money shows in the yard and, where it is staked and won, at the race office (R3).
  const yard = inYard(cam.position.x, cam.position.z) || (ranch.open >= RACE && ranch.open <= OFFICE);
  if (yard !== shown.yard) {
    shown.yard = yard;
    el.hud.classList.toggle('is-yard', yard);
  }
  drawTie();
  drawTools();
  drawStates();
  if (!pingsOff) drawPings(cam, w, h);
}

// Knockdown pips, clamps in hand and bait left; tool buttons dim when empty.
// HOT
function drawTools() {
  if (hunt.pips !== shown.pips) {
    shown.pips = hunt.pips;
    el.hud.classList.toggle('is-hurt', hunt.pips < knockPips.length);
    for (let i = 0; i < knockPips.length; i++) knockPips[i].classList.toggle('is-empty', i >= hunt.pips);
  }
  if (hunt.clamps !== shown.clamps) {
    shown.clamps = hunt.clamps;
    setText(el.clampCount, STEP_TEXT_N[hunt.clamps]);
    for (let i = 0; i < clampPips.length; i++) clampPips[i].classList.toggle('is-empty', i >= hunt.clamps);
    el.btnClamp.classList.toggle('is-empty', hunt.clamps <= 0);
  }
  if (hunt.bait !== shown.bait) {
    shown.bait = hunt.bait;
    const left = STEP_TEXT_N[Math.min(hunt.bait, STEP_TEXT_N.length - 1)];
    setText(el.bait, left);
    setText(el.throwCount, left);
    setText(el.dropCount, left);
    el.btnThrow.classList.toggle('is-empty', hunt.bait <= 0);
    el.btnDrop.classList.toggle('is-empty', hunt.bait <= 0);
  }
  // The bait icon takes the bag's lured colour (4d; plain bait keeps the default).
  if (hunt.baitColor !== shown.baitColor) {
    shown.baitColor = hunt.baitColor;
    el.baitIcon.style.setProperty('--c', hunt.baitColor >= 0 ? CONFIG.rarity.colors[hunt.baitColor] : CONFIG.colors.bait);
  }
  if (hunt.corks !== shown.corks) {
    shown.corks = hunt.corks;
    setText(el.corkCount, STEP_TEXT_N[hunt.corks]);
    for (let i = 0; i < corkPips.length; i++) corkPips[i].classList.toggle('is-empty', i >= hunt.corks);
    el.btnCork.classList.toggle('is-empty', hunt.corks <= 0);
  }
  // Peppermint Leaf button (4c.2): shown only while a leaf can be eaten (key H on desktop).
  const leaf = canEatLeaf();
  if (leaf !== shown.leaf) {
    shown.leaf = leaf;
    el.btnLeaf.classList.toggle('is-hidden', !leaf);
  }
}

// Smear overlay, reverse badge and the faint card: class toggles on change only.
// HOT
function drawStates() {
  const smear = hunt.smear > 0;
  if (smear !== shown.smear) {
    shown.smear = smear;
    show(el.smear, smear);
  }
  const rev = hunt.reverse > 0;
  if (rev !== shown.reverse) {
    shown.reverse = rev;
    show(el.reverse, rev);
  }
  const faint = hunt.faintCard > 0;
  if (faint !== shown.faint) {
    shown.faint = faint;
    show(el.faint, faint);
  }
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
  // Fuel canisters riding in the cart (4b): a blue can with the count, hidden at 0.
  show(el.canisters, hunt.canisters > 0);
  setText(el.canisters, STEP_TEXT_N[Math.min(hunt.canisters, STEP_TEXT_N.length - 1)]);
}

// HOT
function drawTie() {
  const far = hunt.tieTarget < 0;
  const t = far ? hunt.netted : hunt.tieTarget;
  const on = t >= 0;
  if (on !== shown.tie) {
    shown.tie = on;
    show(el.tie, on);
  }
  if (far !== shown.tieFar) {
    shown.tieFar = far;
    el.tie.classList.toggle('is-far', far);
    el.act.classList.toggle('is-tie', !far);
  }
  if (!on) return;
  const u = pool[t];
  const m = Math.round(u.meter * 100);
  const wv = Math.round(Math.max(0, u.window / u.windowMax) * 100);
  if (u.color !== shown.tieColor) {
    shown.tieColor = u.color;
    el.tiePip.style.setProperty('--c', RAR.colors[u.color]);
    setText(el.tiePip, STEP_TEXT[u.color]);
  }
  if (m !== shown.meter) {
    shown.meter = m;
    el.meter.style.setProperty('--m', PCT[m]);
  }
  if (wv !== shown.window) {
    shown.window = wv;
    el.window.style.setProperty('--m', PCT[wv]);
  }
}

// One edge marker, toward the rarest off-screen unicorn in hearing range, the nearest of equals
// (works muted, GDD 5; one, not five, since the clean HUD, H1).
// HOT
function drawPings(cam, w, h) {
  let k = 0;
  let best = null;
  let bestD = 0;
  const r2 = P.range * P.range;
  for (const u of pool) {
    if (u.state === FREE) continue;
    const dx = u.x - cam.position.x;
    const dz = u.z - cam.position.z;
    if (dx * dx + dz * dz > r2) continue;
    if (Math.abs(dx) <= cam.right && Math.abs(dz) <= cam.top) continue;
    if (best && (u.color < best.color || (u.color === best.color && dx * dx + dz * dz >= bestD))) continue;
    best = u;
    bestD = dx * dx + dz * dz;
  }
  if (best) {
    const nx = (best.x - cam.position.x) / cam.right;
    const ny = (best.z - cam.position.z) / cam.top;
    const m = Math.max(Math.abs(nx), Math.abs(ny));
    placePing(pings[k++], best, (nx / m) * 0.5 + 0.5, (ny / m) * 0.5 + 0.5, w, h);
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
  // Not over the pause button and the minimap (top right), nor the buttons (bottom right).
  const side = x > w - P.cornerW;
  const top = side ? P.cornerH : P.inset;
  const y = Math.round(Math.max(top, Math.min(h - (side ? P.buttonsH : P.inset), fy * h)));
  if (x !== p.x) {
    p.x = x;
    p.el.style.setProperty('--x', PX[Math.min(4096, x)]);
  }
  if (y !== p.y) {
    p.y = y;
    p.el.style.setProperty('--y', PX[Math.min(4096, y)]);
  }
}
