// ===== RANCH HUD =====
// Batch 3a HUD: the three resource counts, the pens-full icon on the cart counter
// (wordless, 3a.1), the panel (a pen: mode switch and Harvest per slot; the intake:
// Harvest per slot; a post: Fetch or Drop per slot) and the pop-tap bar. Built once at boot;
// redrawn only when the ranch, the cart or the conveyor phase changes; the pop
// marker writes only when its percent changes.
import { CONFIG, t } from './config.js';
import { ranch, penFilled, FUEL, STEAKS, SHRAP, INTAKE, POST0, SHOP, BOARD } from './ranch.js';
import { harv, IDLE, TAP, beltFull } from './harvester.js';
import { shop, ITEMS, price, priceKind, maxed, affordable } from './shop.js';
import { bounty, SLOTS, ending, canHandIn } from './bounty.js';
import { hunt } from './hunt.js';
import { posts, POST_COUNT, postX, postZ } from './posts.js';
import { feed, postPhase, FED } from './feed.js';
import { show, setText } from './ui.js';

const P = CONFIG.pens;
const H = CONFIG.harvester;
const MODE_KEYS = ['modeBreed', 'modeTap', 'modeTrim'];
const STEP_TEXT = CONFIG.rarity.steps.map(String);
const PCT = [];
const PEN_HEAD = [];
const POST_HEAD = [];
const el = { modes: [], swatches: [], harvest: [], pays: [] };
const shown = { version: -1, cart: -1, phase: -1, open: -2, pop: false, mark: -1, act: false, posts: -1, carry: -1, feedAct: false, q: -1, shop: -1, bounty: -1 };
const ITEM_KEYS = ['waders', 'morePen', 'belt'];
const NOTICE_KEYS = ['noticeWaders', 'noticePen', 'noticeBelt'];
// Post warning pings at the screen edge (3b.1): one per post, flashing by CSS.
const postPings = [];
const PX = [];
const NUM = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function makeRanchHud(dom) {
  if (P.slots !== 2) throw new Error('pen panel is built for 2 slots per pen');
  for (let i = 0; i <= 100; i++) PCT.push(String(i / 100));
  if (CONFIG.posts.hold !== 2 || CONFIG.intake.slots !== 2) throw new Error('post and intake panels are built for 2 slots');
  for (let i = 0; i < P.max; i++) PEN_HEAD.push(t('pen') + ' ' + (i + 1));
  PEN_HEAD.push(t('intake'));
  for (let i = 0; i < POST_COUNT; i++) POST_HEAD.push(t('post') + ' ' + (i + 1));
  Object.assign(el, { fuel: dom.resFuel, steaks: dom.resSteaks, shrap: dom.resShrap, full: dom.penFull, pop: dom.pop, mark: dom.popMark, panel: dom.penPanel, head: dom.penHead, modeRow: dom.penModes, act: dom.btnAct });
  el.modes.push(dom.btnModeBreed, dom.btnModeTap, dom.btnModeTrim);
  el.swatches.push(dom.penSwatch0, dom.penSwatch1, dom.penSwatch2);
  el.harvest.push(dom.btnHarv0, dom.btnHarv1, dom.btnHarv2);
  el.pays.push(dom.penPay0, dom.penPay1, dom.penPay2);
  if (SLOTS !== 3) throw new Error('bounty panel is built for 3 rows');
  Object.assign(el, { row2: dom.penRow2, notice: dom.notice });
  el.modes.forEach((b, i) => setText(b, t(MODE_KEYS[i])));
  el.full.setAttribute('aria-label', t('pensFull'));
  el.full.setAttribute('role', 'img');
  el.fuel.setAttribute('aria-label', t('fuelLabel'));
  el.steaks.setAttribute('aria-label', t('steaksLabel'));
  el.shrap.setAttribute('aria-label', t('shrapLabel'));
  el.pop.setAttribute('aria-label', t('popLabel'));
  Object.assign(el, { carry: dom.feedCount });
  dom.feedCount.setAttribute('aria-label', t('feedLabel'));
  for (let i = 0; i <= 4096; i++) PX.push(i + 'px');
  for (let p = 0; p < POST_COUNT; p++) {
    const e = document.createElement('span');
    e.className = 'ping ping--post is-hidden';
    dom.pings.appendChild(e);
    postPings.push({ el: e, on: false, x: -1, y: -1 });
  }
  // Sweet zone from CONFIG (allowed style write: custom properties set once at boot).
  dom.popZone.style.setProperty('--zl', H.zoneFrom * 100 + '%');
  dom.popZone.style.setProperty('--zw', (H.zoneTo - H.zoneFrom) * 100 + '%');
}

// HOT
export function updateRanchHud(cam, w, h) {
  drawFeedHud();
  drawPostPings(cam, w, h);
  if (ranch.version !== shown.version || hunt.cartVersion !== shown.cart || harv.phase !== shown.phase || ranch.open !== shown.open || posts.version !== shown.posts || harv.qVersion !== shown.q || shop.version !== shown.shop || bounty.version !== shown.bounty) drawRanchHud();
  drawPop();
}

// HOT
function drawRanchHud() {
  shown.version = ranch.version;
  shown.cart = hunt.cartVersion;
  shown.phase = harv.phase;
  shown.open = ranch.open;
  shown.posts = posts.version;
  shown.q = harv.qVersion;
  shown.shop = shop.version;
  shown.bounty = bounty.version;
  show(el.notice, shop.notice >= 0 || bounty.notice);
  if (shop.notice >= 0) setText(el.notice, t(NOTICE_KEYS[shop.notice]));
  else if (bounty.notice) setText(el.notice, t('noticeBounty'));
  setText(el.fuel, String(ranch.res[FUEL]));
  setText(el.steaks, String(ranch.res[STEAKS]));
  setText(el.shrap, String(ranch.res[SHRAP]));
  show(el.full, hunt.cartCount > 0 && penFilled() === ranch.pens * P.slots);
  show(el.panel, ranch.open >= 0);
  if (ranch.open < 0) return;
  show(el.modeRow, ranch.open < INTAKE);
  show(el.row2, ranch.open >= SHOP);
  for (let k = 0; k < el.pays.length; k++) show(el.pays[k], ranch.open === BOARD);
  if (ranch.open === BOARD) drawBoardPanel();
  else if (ranch.open === SHOP) drawShopPanel();
  else if (ranch.open >= POST0) drawPostPanel(ranch.open - POST0);
  else drawPanel(ranch.open);
}

// HOT
function drawSwatch(k, c, big) {
  const sw = el.swatches[k];
  sw.classList.toggle('is-empty', c < 0);
  sw.classList.toggle('is-big', c >= 0 && big);
  sw.classList.remove('is-ending');
  if (c >= 0) sw.style.setProperty('--c', CONFIG.rarity.colors[c]);
  setText(sw, c >= 0 ? STEP_TEXT[c] : '');
}

// A post: Fetch a held unicorn (when the cart has room) or Drop the newest cart catch.
// HOT
function drawPostPanel(p) {
  setText(el.head, POST_HEAD[p]);
  const room = hunt.cartCount < hunt.capacity;
  for (let k = 0; k < CONFIG.posts.hold; k++) {
    const i = p * CONFIG.posts.hold + k;
    const c = posts.heldColor[i];
    drawSwatch(k, c, posts.heldBig[i] === 1);
    const can = c >= 0 ? room : hunt.cartCount > 0;
    setText(el.harvest[k], t(c >= 0 ? (room ? 'fetch' : 'cartFull') : hunt.cartCount > 0 ? 'drop' : 'empty'));
    el.harvest[k].classList.toggle('is-off', !can);
  }
}

// The counter: per item a price swatch (resource colour) and the item, Owned or Max.
// HOT
function drawShopPanel() {
  setText(el.head, t('counter'));
  for (let k = 0; k < ITEMS; k++) {
    const m = maxed(k);
    const sw = el.swatches[k];
    sw.classList.toggle('is-empty', m);
    sw.classList.remove('is-big');
    sw.style.setProperty('--c', CONFIG.colors.debrisPay[priceKind(k)]);
    setText(sw, m ? '' : String(price(k)));
    setText(el.harvest[k], t(m ? (k === 0 ? 'owned' : 'maxed') : ITEM_KEYS[k]));
    el.harvest[k].classList.toggle('is-off', m || !affordable(k));
  }
}

// The board: per row the asked colour (swatch, blinking near its end), the pay (resource
// colour and amount) and Hand in, None here or Soon (an empty row).
// HOT
function drawBoardPanel() {
  setText(el.head, t('board'));
  for (let k = 0; k < SLOTS; k++) {
    const c = bounty.color[k];
    drawSwatch(k, c, false);
    el.swatches[k].classList.toggle('is-ending', ending(k));
    const pay = el.pays[k];
    pay.classList.toggle('is-empty', c < 0);
    if (c >= 0) pay.style.setProperty('--c', CONFIG.colors.debrisPay[bounty.kind[k]]);
    setText(pay, c >= 0 ? String(bounty.pay[k]) : '');
    const can = canHandIn(k);
    setText(el.harvest[k], t(c < 0 ? 'soon' : can ? 'handIn' : 'noMatch'));
    el.harvest[k].classList.toggle('is-off', !can);
  }
}

// A pen or the intake (pen INTAKE): Harvest per slot; pens also show the mode switch.
// HOT
function drawPanel(pen) {
  setText(el.head, PEN_HEAD[pen]);
  for (let m = 0; m < el.modes.length && pen < INTAKE; m++) {
    const b = el.modes[m];
    b.classList.toggle('is-active', ranch.mode[pen] === m);
    b.classList.toggle('is-locked', !P.modesOpen[m]);
    b.setAttribute('aria-disabled', P.modesOpen[m] ? 'false' : 'true');
  }
  const busy = beltFull();
  for (let k = 0; k < P.slots; k++) {
    const i = pen * P.slots + k;
    const c = ranch.slotColor[i];
    drawSwatch(k, c, ranch.slotBig[i] === 1);
    setText(el.harvest[k], t(c < 0 ? 'empty' : busy ? 'busy' : 'harvest'));
    el.harvest[k].classList.toggle('is-off', c < 0 || busy);
  }
}

// Feed carried (count), and the action button as feed while a press would take or give feed.
// HOT
function drawFeedHud() {
  if (feed.carry !== shown.carry) {
    shown.carry = feed.carry;
    setText(el.carry, NUM[Math.min(9, feed.carry)]);
  }
  const f = feed.actFeed && !shown.act;
  if (f !== shown.feedAct) {
    shown.feedAct = f;
    el.act.classList.toggle('is-feed', f);
  }
}

// A hungry or rattling post out of view gets a flashing ping at the screen edge toward it.
// HOT
function drawPostPings(cam, w, h) {
  const inset = CONFIG.ping.inset;
  for (let p = 0; p < postPings.length; p++) {
    const g = postPings[p];
    let on = postPhase(p) !== FED;
    let nx = 0;
    let ny = 0;
    let m = 0;
    if (on) {
      nx = (postX(p) - cam.position.x) / cam.right;
      ny = (postZ(p) - cam.position.z) / cam.top;
      m = Math.max(Math.abs(nx), Math.abs(ny));
      on = m > 1;
    }
    if (on !== g.on) {
      g.on = on;
      show(g.el, on);
    }
    if (!on) continue;
    const x = Math.round(Math.min(w - inset, Math.max(inset, ((nx / m) * 0.5 + 0.5) * w)));
    const y = Math.round(Math.min(h - inset, Math.max(inset, ((ny / m) * 0.5 + 0.5) * h)));
    if (x !== g.x) {
      g.x = x;
      g.el.style.setProperty('--x', PX[Math.min(4096, x)]);
    }
    if (y !== g.y) {
      g.y = y;
      g.el.style.setProperty('--y', PX[Math.min(4096, y)]);
    }
  }
}

// The pop-tap bar while a unicorn waits at the mouth; the action button turns into the tap in reach.
// HOT
function drawPop() {
  const on = harv.phase === TAP;
  if (on !== shown.pop) {
    shown.pop = on;
    show(el.pop, on);
  }
  const act = on && harv.inReach;
  if (act !== shown.act) {
    shown.act = act;
    el.act.classList.toggle('is-pop', act);
  }
  if (!on) return;
  const m = Math.round(Math.min(1, harv.mark) * 100);
  if (m === shown.mark) return;
  shown.mark = m;
  el.mark.style.setProperty('--m', PCT[m]);
}
