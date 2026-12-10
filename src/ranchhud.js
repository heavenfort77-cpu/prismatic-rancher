// ===== RANCH HUD =====
// Batch 3a HUD: the three resource counts, the pens-full icon on the cart counter
// (wordless, 3a.1), the panel (a pen: mode switch and Harvest per slot; the intake:
// Harvest per slot; a post: Fetch or Drop per slot) and the pop-tap bar. Built once at boot;
// redrawn only when the ranch, the cart or the conveyor phase changes; the pop
// marker writes only when its percent changes.
import { CONFIG, t } from './config.js';
import { ranch, penFilled, FUEL, STEAKS, SHRAP, INTAKE, POST0, SHOP, BOARD, KETTLE, WORKER, MACHINE, DEN, HUT, BOOK, RACE, TOTE, OFFICE, PLOT0 } from './ranch.js';
import { meet, runner, BET as BETS, stakeAmount, stakeKind, oddsOf, canBet, calling } from './meet.js';
import { race, canStart } from './race.js';
import { office, owed, OFFICE_ON } from './office.js';
import { fitRacers } from './officehud.js';
import { book, FULL } from './book.js';
import { worker, TIERS, nextPrice, canSnack } from './worker.js';
import { away } from './away.js';
import { machine, machineOpen, PUMP, STIRRER, LEVELS, PARTS, levelPrice } from './machine.js';
import { troll, trollOpen, TROLL_TIERS, trollPrice } from './troll.js';
import { orc, orcOpen, ORC_TIERS, orcPrice } from './orc.js';
import { kettle, canMix, sameRecipe } from './kettle.js';
import { crops, ripe, growOf, canFertilise } from './crops.js';
import { treats } from './treats.js';
import { harv, IDLE, TAP, beltFull } from './harvester.js';
import { shop, ITEMS, price, priceKind, maxed, affordable, gearStage, courseOnSale } from './shop.js';
import { bounty, SLOTS, ending, canHandIn } from './bounty.js';
import { hunt } from './hunt.js';
import { rodeo } from './rodeo.js';
import { posts, POST_COUNT, postX, postZ } from './posts.js';
import { feed, postPhase, FED, treatFor, canGive } from './feed.js';
import { show, setText, setHtml, traitHtml } from './ui.js';
import { breed, breeding } from './breed.js';
import { fadeOdds, traitsOf, genOf, isBred, wearOf, TRAITS } from './genes.js';
import { sustain, producing, capOf, timeOf, grownIn, allGrown, TAP as TAP_MODE, TRIM } from './sustain.js';

const P = CONFIG.pens;
const H = CONFIG.harvester;
const MODE_KEYS = ['modeBreed', 'modeTap', 'modeTrim'];
// A price's swatch: the icon of what it is paid in, as in the top corner, on its colour.
const PAY = ['fuel', 'steak', 'shard'].map((icon, i) => `var(--i-${icon}) center / 30px no-repeat ${CONFIG.colors.debrisPay[i]}`);
const STEP_TEXT = CONFIG.rarity.steps.map(String);
const PCT = [];
const PEN_HEAD = [];
const POST_HEAD = [];
// Plot panel heads and crop counts (4c.1), built once at boot (counts past COUNT_MAX show as COUNT_MAX+).
const PLOT_HEAD = [];
// Goblin shed panel heads (4e): unhired, then per tier.
const GOBLIN_HEAD = [];
const GOBLIN_NOTICE = ['noticeGoblin', 'noticeGoblinTier'];
const GOURD = CONFIG.treats.gourd;
// Workshop rows (4g.1): part name, on and off labels, notice per part.
const PART_KEYS = ['tapPump', 'stirrer'];
const PART_ON = ['pumpOn', 'stirrerOn'];
const PART_OFF = ['pumpOff', 'stirrerOff'];
const MACHINE_NOTICE = ['noticePump', 'noticeStirrer', 'noticeMachineLevel'];
// Workshop rows 3 and 4: the next level's label, by part and by the level held.
const LEVEL_TEXT = [[], []];
// Troll den and orc hut heads, by tier.
const TROLL_HEAD = [];
const ORC_HEAD = [];
// Troll den switches (4g.2): rows 2 and 3, on and off labels.
const SWITCH_ON = ['postsOn', 'plotsOn'];
const SWITCH_OFF = ['postsOff', 'plotsOff'];
// Orc hut switches (4g.3): rows 2 to 4.
const ORC_ON = ['postsOn', 'patchesOn', 'escapeesOn'];
const ORC_OFF = ['postsOff', 'patchesOff', 'escapeesOff'];
const COUNT_TEXT = [];
const COUNT_MAX = 999;
const CROP_NAMES = CONFIG.text.cropNames;
const el = { modes: [], swatches: [], harvest: [], pays: [], traits: [], gens: [] };
// Pen panel texts for 3c, built once at boot: trait marks per trait set, generation numbers, fade odds.
const TRAIT_TEXT = [];
const GEN_TEXT = [];
const FADE_TEXT = [];
const TR = CONFIG.treats;
const shown = { office: -1, meet: -1, race: -1, book: -1, orc: -1, troll: -1, machine: -1, away: -1, worker: -1, kettle: -1, kettleMark: -1, ksweep: false, treats: -1, feedV: -1, give: false, version: -1, cart: -1, phase: -1, open: -2, pop: false, mark: -1, act: false, posts: -1, carry: -1, feedAct: false, q: -1, shop: -1, bounty: -1, breed: -1, bar: -1, barState: -1, kept: -1, sweep: false, trimMark: -1, crops: -1, pick: false };
// Store amounts on the pen panel's third row (4a), built once at boot.
const STORE_TEXT = [];
const STORE_KIND = [0, FUEL, SHRAP];
const BAR_LABEL = ['breedLabel', 'tapLabel', 'trimLabel'];
const ITEM_KEYS = ['waders', 'morePen', 'belt', 'morePlot', 'course'];
const NOTICE_KEYS = ['noticeWaders', 'noticePen', 'noticeBelt', 'noticePlot', 'noticeEarmuffs', 'noticeSuit', 'noticeHarness', 'noticeCourse', 'noticeMeet', 'noticeWon', 'noticeLost'];
// Gear row label per stage (5a.2, 5b.1).
const GEAR_KEYS = ['waders', 'earmuffs', 'suit', 'harness', 'owned'];
// Post warning pings at the screen edge (3b.1): one per post, flashing by CSS.
const postPings = [];
// The race meet's ping to the gate (6b).
const meetPing = { el: null, on: false, x: -1, y: -1 };
const PX = [];
// Small whole numbers and clock times as text, built once (6b).
const NUM2 = [];
const CLOCK = [];
for (let n = 0; n < 100; n++) NUM2.push(String(n));
for (let n = 0; n <= 600; n++) CLOCK.push(Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'));
const NUM = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function makeRanchHud(dom) {
  if (P.slots !== 2) throw new Error('pen panel is built for 2 slots per pen');
  for (let i = 0; i <= 100; i++) PCT.push(String(i / 100));
  if (CONFIG.posts.hold !== 2 || CONFIG.intake.slots !== 2) throw new Error('post and intake panels are built for 2 slots');
  for (let i = 0; i < P.max; i++) PEN_HEAD.push(t('pen') + ' ' + (i + 1));
  PEN_HEAD.push(t('intake'));
  for (let i = 0; i < POST_COUNT; i++) POST_HEAD.push(t('post') + ' ' + (i + 1));
  for (let i = 0; i < CONFIG.crops.plotsMax; i++) PLOT_HEAD.push(t('plot') + ' ' + (i + 1));
  GOBLIN_HEAD.push(t('goblin'));
  for (let i = 1; i <= TIERS; i++) GOBLIN_HEAD.push(t('goblin') + ' T' + i);
  TROLL_HEAD.push(t('trollDen'));
  for (let i = 1; i <= TROLL_TIERS; i++) TROLL_HEAD.push(t('troll') + ' T' + i);
  ORC_HEAD.push(t('orcHut'));
  for (let i = 1; i <= ORC_TIERS; i++) ORC_HEAD.push(t('orc') + ' T' + i);
  for (let i = 0; i <= LEVELS; i++) {
    LEVEL_TEXT[0].push(i < LEVELS ? t('pumpLevel').replace('{n}', i + 1) : t('maxed'));
    LEVEL_TEXT[1].push(i < LEVELS ? t('stirrerLevel').replace('{n}', i + 1) : t('maxed'));
  }
  for (let n = 0; n <= COUNT_MAX; n++) COUNT_TEXT.push(String(n));
  COUNT_TEXT.push(COUNT_MAX + '+');
  if (CROP_NAMES.length !== CONFIG.crops.kind.length) throw new Error('cropNames needs one name per crop');
  Object.assign(el, { fuel: dom.resFuel, steaks: dom.resSteaks, shrap: dom.resShrap, full: dom.penFull, pop: dom.pop, mark: dom.popMark, panel: dom.penPanel, head: dom.penHead, modeRow: dom.penModes, act: dom.btnAct });
  el.modes.push(dom.btnModeBreed, dom.btnModeTap, dom.btnModeTrim);
  el.swatches.push(dom.penSwatch0, dom.penSwatch1, dom.penSwatch2, dom.penSwatch3, dom.penSwatch4);
  el.harvest.push(dom.btnHarv0, dom.btnHarv1, dom.btnHarv2, dom.btnHarv3, dom.btnHarv4);
  if (ITEMS !== 5) throw new Error('counter panel is built for 5 items');
  el.pays.push(dom.penPay0, dom.penPay1, dom.penPay2);
  if (SLOTS !== 3) throw new Error('bounty panel is built for 3 rows');
  Object.assign(el, { row2: dom.penRow2, row3: dom.penRow3, row4: dom.penRow4, charge: dom.penCharge, notice: dom.notice });
  makeBreedHud(dom);
  for (let n = 0; n <= Math.max(CONFIG.sustain.tapCap, P.slots, TR.melonMax, TR.sodaMax, TR.carrotMax); n++) STORE_TEXT.push(String(n));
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
  meetPing.el = document.createElement('span');
  meetPing.el.className = 'ping ping--race is-hidden';
  dom.pings.appendChild(meetPing.el);
  // Sweet zone from CONFIG (allowed style write: custom properties set once at boot).
  dom.popZone.style.setProperty('--zl', H.zoneFrom * 100 + '%');
  dom.popZone.style.setProperty('--zw', (H.zoneTo - H.zoneFrom) * 100 + '%');
  // Trim tap sweet zone on the third-row button (4b.1), shown only while it sweeps.
  dom.btnHarv2.style.setProperty('--zl', CONFIG.sustain.zoneFrom * 100 + '%');
  dom.btnHarv2.style.setProperty('--zw', (CONFIG.sustain.zoneTo - CONFIG.sustain.zoneFrom) * 100 + '%');
}

// Breed panel parts (3c): trait marks and generation per slot, progress bar and fade odds.
function makeBreedHud(dom) {
  const glyphs = t('traitGlyphs');
  if (glyphs.length !== TRAITS) throw new Error('traitGlyphs needs one mark per trait');
  for (let m = 0; m < 1 << TRAITS; m++) {
    TRAIT_TEXT.push(traitHtml(m));
  }
  for (let g = 0; g < 32; g++) GEN_TEXT.push(String(g));
  for (let p = 0; p <= 100; p++) FADE_TEXT.push(t('fadeMark') + ' ' + p + '%');
  el.traits.push(dom.penTraits0, dom.penTraits1);
  el.gens.push(dom.penGen0, dom.penGen1);
  Object.assign(el, { breedRow: dom.penBreed, bar: dom.penBar, barFill: dom.penBarFill, fade: dom.penFade });
  for (const e of el.traits) e.setAttribute('aria-label', t('traitsLabel'));
  el.bar.setAttribute('aria-label', t('breedLabel'));
}

// HOT
export function updateRanchHud(cam, w, h) {
  drawFeedHud();
  drawPostPings(cam, w, h);
  if (ranch.version !== shown.version || hunt.cartVersion !== shown.cart || harv.phase !== shown.phase || ranch.open !== shown.open || posts.version !== shown.posts || harv.qVersion !== shown.q || shop.version !== shown.shop || bounty.version !== shown.bounty || breed.version !== shown.breed || sustain.version !== shown.kept || crops.version !== shown.crops || treats.version !== shown.treats || feed.version !== shown.feedV || kettle.version !== shown.kettle || worker.version !== shown.worker || away.version !== shown.away || machine.version !== shown.machine || troll.version !== shown.troll || orc.version !== shown.orc || rodeo.version !== shown.rodeo || book.version !== shown.book || race.version !== shown.race || meet.version !== shown.meet || office.version !== shown.office) drawRanchHud();
  drawPop();
  drawBreedBar();
  drawTrimSweep();
  drawGive();
}

// The treat row's button greys when the treat cannot be given now (4c.2); a pumpkin becomes
// givable a moment after hunger starts, so this compares every frame and writes on change only.
// HOT
function drawGive() {
  const o = ranch.open;
  if (o < 0 || o >= SHOP) return;
  const g = canGive(o);
  if (g === shown.give) return;
  shown.give = g;
  el.harvest[3].classList.toggle('is-off', !g);
}

// What the panel was last drawn from.
// HOT
function noteShown() {
  shown.version = ranch.version;
  shown.cart = hunt.cartVersion;
  shown.phase = harv.phase;
  shown.open = ranch.open;
  shown.posts = posts.version;
  shown.q = harv.qVersion;
  shown.shop = shop.version;
  shown.bounty = bounty.version;
  shown.breed = breed.version;
  shown.kept = sustain.version;
  shown.crops = crops.version;
  shown.treats = treats.version;
  shown.kettle = kettle.version;
  shown.worker = worker.version;
  shown.away = away.version;
  shown.machine = machine.version;
  shown.troll = troll.version;
  shown.orc = orc.version;
  shown.rodeo = rodeo.version;
  shown.book = book.version;
  shown.race = race.version;
  shown.meet = meet.version;
  shown.office = office.version;
  shown.feedV = feed.version;
  shown.bar = -1;
}

// HOT
function drawRanchHud() {
  noteShown();
  drawNotice();
  setText(el.fuel, String(ranch.res[FUEL]));
  setText(el.steaks, String(ranch.res[STEAKS]));
  setText(el.shrap, String(ranch.res[SHRAP]));
  show(el.full, hunt.cartCount > 0 && penFilled() === ranch.pens * P.slots);
  // The trait book (5d) has its own panel (bookhud.js).
  show(el.panel, ranch.open >= 0 && ranch.open !== BOOK);
  if (ranch.open < 0 || ranch.open === BOOK) return;
  show(el.modeRow, ranch.open < INTAKE);
  show(el.row2, ranch.open === SHOP || ranch.open === BOARD || ranch.open === KETTLE || ranch.open === DEN || ranch.open === HUT || ranch.open === TOTE || ranch.open === OFFICE || (ranch.open === MACHINE && machine.owned[PUMP] === 1) || ranch.open >= PLOT0 || (ranch.open < INTAKE && keeps(ranch.open)) || (ranch.open === INTAKE && rodeo.atSpot));
  const treat = ranch.open < SHOP ? treatFor(ranch.open) : -1;
  const desk = OFFICE_ON && (ranch.open === RACE || ranch.open === TOTE);
  show(el.row3, ranch.open === SHOP || ranch.open === HUT || (ranch.open === MACHINE && machine.owned[STIRRER] === 1) || desk || treat >= 0);
  // 6a.1: the racecourse's row, only while it is on sale.
  show(el.row4, ranch.open === SHOP && courseOnSale());
  show(el.charge, false);
  if (treat >= 0) drawTreat(ranch.open, treat);
  if (desk) drawBack();
  for (let k = 0; k < el.pays.length; k++) show(el.pays[k], ranch.open === BOARD);
  show(el.breedRow, ranch.open < INTAKE || ranch.open >= PLOT0 || (ranch.open === WORKER && worker.snack > 0) || (CONFIG.meet.enabled && (ranch.open === RACE || ranch.open === TOTE || ranch.open === OFFICE)));
  if (ranch.open > INTAKE) for (let k = 0; k < 2; k++) {
    show(el.traits[k], false);
    show(el.gens[k], false);
  }
  if (ranch.open >= PLOT0) drawPlotPanel(ranch.open - PLOT0);
  else if (ranch.open === KETTLE) drawKettlePanel();
  else if (ranch.open === WORKER) drawWorkerPanel();
  else if (ranch.open === MACHINE) drawMachinePanel();
  else if (ranch.open === DEN) drawDenPanel();
  else if (ranch.open === HUT) drawHutPanel();
  else if (ranch.open === RACE) drawGatePanel();
  else if (ranch.open === TOTE) drawTotePanel();
  else if (ranch.open === OFFICE) drawOfficePanel();
  else if (ranch.open === BOARD) drawBoardPanel();
  else if (ranch.open === SHOP) drawShopPanel();
  else if (ranch.open >= POST0) drawPostPanel(ranch.open - POST0);
  else drawPanel(ranch.open);
}

// Whether a Company card holds the notice slot (5e.1: the old poacher's prompt waits for it),
// worked out from the cards' own state, so a play step never reads a value from the last frame.
export const noticeState = { up: false };
// HOT
export function noticeUp() {
  return shop.notice >= 0 || bounty.notice || worker.notice >= 0 || machine.notice >= 0 || troll.notice || orc.notice || book.notice >= 0 || away.notice;
}

// The Company notice card: the first of the cards showing, in this order.
// HOT
function drawNotice() {
  noticeState.up = noticeUp();
  show(el.notice, noticeState.up);
  if (shop.notice >= 0) setText(el.notice, t(NOTICE_KEYS[shop.notice]));
  else if (worker.notice >= 0) setText(el.notice, t(GOBLIN_NOTICE[worker.notice]));
  else if (machine.notice >= 0) setText(el.notice, t(MACHINE_NOTICE[machine.notice]));
  else if (troll.notice) setText(el.notice, t(troll.tier > 1 ? 'noticeTrollTier' : 'noticeTroll'));
  else if (orc.notice) setText(el.notice, t(orc.tier > 1 ? 'noticeOrcTier' : 'noticeOrc'));
  else if (bounty.notice) setText(el.notice, t('noticeBounty'));
  else if (book.notice >= 0) setText(el.notice, t(book.notice === FULL ? 'noticeFullBook' : 'noticeMedal'));
  else if (away.notice) setText(el.notice, away.text);
}

// HOT
function drawSwatch(k, c, big) {
  const sw = el.swatches[k];
  sw.classList.toggle('is-empty', c < 0);
  sw.classList.toggle('is-big', c >= 0 && big);
  sw.classList.remove('is-ending');
  sw.classList.remove('is-bred');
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
    el.swatches[k].classList.toggle('is-bred', c >= 0 && isBred(posts.heldGene[i]));
    const can = c >= 0 ? room : hunt.cartCount > 0;
    setText(el.harvest[k], t(c >= 0 ? (room ? 'fetch' : 'cartFull') : hunt.cartCount > 0 ? 'drop' : 'empty'));
    el.harvest[k].classList.toggle('is-off', !can);
  }
}

// The treat row (4c.2): the treat's colour and count held, the charges left at a pen (badge),
// and Give, or Load / Loaded for Popping Corn at the intake; greyed when it cannot be given.
// HOT
function drawTreat(o, c) {
  const sw = el.swatches[3];
  sw.classList.remove('is-empty', 'is-big', 'is-ending', 'is-bred');
  sw.style.setProperty('--c', CONFIG.crops.color[c]);
  setText(sw, COUNT_TEXT[Math.min(COUNT_MAX + 1, crops.store[c])]);
  const n = c === TR.melon ? treats.melon[o] : c === TR.soda ? treats.soda[o] : c === TR.carrot ? treats.carrot[o] : 0;
  show(el.charge, n > 0);
  setText(el.charge, STORE_TEXT[n]);
  setText(el.harvest[3], t(c === TR.corn ? (treats.corn ? 'loaded' : 'load') : 'give'));
  shown.give = canGive(o);
  el.harvest[3].classList.toggle('is-off', !shown.give);
}

// The kettle (4d): row 1 the sweet (colour, count held, name; key 1 cycles), row 2 the spice
// (or No spice; key 2), row 3 the bait bag (recipe colour, portions) and Mix or Swap (key 3,
// the sweep), greyed when no mix can be made.
// HOT
function drawKettlePanel() {
  setText(el.head, t('kettle'));
  drawChoice(0, kettle.sweet, 'noSweet');
  drawChoice(1, kettle.spice, 'noSpice');
  const sw = el.swatches[2];
  sw.classList.remove('is-empty', 'is-big', 'is-ending', 'is-bred');
  sw.style.setProperty('--c', hunt.baitColor >= 0 ? CONFIG.rarity.colors[hunt.baitColor] : CONFIG.colors.bait);
  setText(sw, STORE_TEXT[hunt.bait]);
  setText(el.harvest[2], t(hunt.bait > 0 && !sameRecipe() && kettle.sweet >= 0 ? 'swap' : 'mix'));
  el.harvest[2].classList.toggle('is-off', !canMix());
  setText(el.fade, '');
}

// The goblin shed (4e): row 1 the next hire or tier-up price (Sparkle-Steaks swatch) and Hire,
// Tier up or Max (key 1); row 2 the Gobstopper Gourd count and Snack (key 2), greyed when it
// cannot be given; the bar row (shown while a snack works) the snack time left.
// HOT
function drawWorkerPanel() {
  setText(el.head, GOBLIN_HEAD[worker.tier]);
  const cost = nextPrice();
  const sw = el.swatches[0];
  sw.classList.remove('is-big', 'is-ending', 'is-bred');
  sw.classList.toggle('is-empty', cost < 0);
  sw.style.setProperty('--c', PAY[CONFIG.worker.priceKind]);
  setText(sw, cost < 0 ? '' : String(cost));
  setText(el.harvest[0], t(cost < 0 ? 'maxed' : worker.tier === 0 ? 'hire' : 'tierUp'));
  el.harvest[0].classList.toggle('is-off', cost < 0 || ranch.res[CONFIG.worker.priceKind] < cost);
  const g = el.swatches[1];
  g.classList.remove('is-empty', 'is-big', 'is-ending', 'is-bred');
  g.style.setProperty('--c', CONFIG.crops.color[GOURD]);
  setText(g, COUNT_TEXT[Math.min(COUNT_MAX + 1, crops.store[GOURD])]);
  setText(el.harvest[1], t('snack'));
  el.harvest[1].classList.toggle('is-off', !canSnack());
  setText(el.fade, '');
}

// The workshop (4g.1): per part a Rainbow Fuel price swatch (empty once bought) and the part to
// buy, or its on/off switch; every row Locked (greyed) until the bog is open (waders owned).
// HOT
function drawMachinePanel() {
  setText(el.head, t('workshop'));
  const open = machineOpen();
  for (let k = PUMP; k <= STIRRER; k++) {
    const owned = machine.owned[k] === 1;
    const sw = el.swatches[k];
    sw.classList.remove('is-big', 'is-ending', 'is-bred');
    sw.classList.toggle('is-empty', owned || !open);
    sw.style.setProperty('--c', PAY[FUEL]);
    setText(sw, owned || !open ? '' : String(CONFIG.machine.prices[k][0]));
    setText(el.harvest[k], t(!open ? 'locked' : !owned ? PART_KEYS[k] : machine.on[k] ? PART_ON[k] : PART_OFF[k]));
    el.harvest[k].classList.toggle('is-off', !open || (!owned && ranch.res[FUEL] < CONFIG.machine.prices[k][0]));
    if (!owned) continue;
    // Rows 3 and 4: its next level.
    const cost = levelPrice(k);
    const up = el.swatches[k + PARTS];
    up.classList.remove('is-big', 'is-ending', 'is-bred');
    up.classList.toggle('is-empty', cost < 0);
    up.style.setProperty('--c', PAY[FUEL]);
    setText(up, cost < 0 ? '' : String(cost));
    setText(el.harvest[k + PARTS], LEVEL_TEXT[k][machine.level[k]]);
    el.harvest[k + PARTS].classList.toggle('is-off', cost < 0 || ranch.res[FUEL] < cost);
  }
  setText(el.fade, '');
}

// The troll den (4g.2): row 1 a Sparkle-Steaks price swatch and Hire (Owned, no price, once
// hired), rows 2 and 3 the posts and plots switches; every row Locked (greyed) until the bog is
// open (waders owned), the switches greyed until hired.
// HOT
function drawDenPanel() {
  setText(el.head, TROLL_HEAD[troll.tier]);
  const cost = trollPrice();
  const open = trollOpen();
  const hired = troll.hired === 1;
  for (let k = 0; k < 3; k++) {
    const sw = el.swatches[k];
    sw.classList.remove('is-big', 'is-ending', 'is-bred');
    const price = k === 0 && open && cost >= 0;
    sw.classList.toggle('is-empty', !price);
    sw.style.setProperty('--c', PAY[CONFIG.troll.priceKind]);
    setText(sw, price ? String(cost) : '');
  }
  setText(el.harvest[0], t(!open ? 'locked' : cost < 0 ? 'maxed' : hired ? 'tierUp' : 'hire'));
  el.harvest[0].classList.toggle('is-off', !open || cost < 0 || ranch.res[CONFIG.troll.priceKind] < cost);
  for (let k = 0; k < 2; k++) {
    setText(el.harvest[k + 1], t(!open ? 'locked' : troll.on[k] ? SWITCH_ON[k] : SWITCH_OFF[k]));
    el.harvest[k + 1].classList.toggle('is-off', !open || !hired);
  }
  setText(el.fade, '');
}

// The orc hut (4g.3): row 1 a Horn-Shrapnel price swatch and Hire (Owned once hired), rows 2 to
// 4 the posts, patches and strays switches; every row Locked (greyed) until the bog is open, the
// switches greyed until hired.
// HOT
function drawHutPanel() {
  setText(el.head, ORC_HEAD[orc.tier]);
  const cost = orcPrice();
  const open = orcOpen();
  const hired = orc.hired === 1;
  for (let k = 0; k < 4; k++) {
    const sw = el.swatches[k];
    sw.classList.remove('is-big', 'is-ending', 'is-bred');
    const price = k === 0 && open && cost >= 0;
    sw.classList.toggle('is-empty', !price);
    sw.style.setProperty('--c', PAY[CONFIG.orc.priceKind]);
    setText(sw, price ? String(cost) : '');
  }
  setText(el.harvest[0], t(!open ? 'locked' : cost < 0 ? 'maxed' : hired ? 'tierUp' : 'hire'));
  el.harvest[0].classList.toggle('is-off', !open || cost < 0 || ranch.res[CONFIG.orc.priceKind] < cost);
  for (let k = 0; k < 3; k++) {
    setText(el.harvest[k + 1], t(!open ? 'locked' : orc.on[k] ? ORC_ON[k] : ORC_OFF[k]));
    el.harvest[k + 1].classList.toggle('is-off', !open || !hired);
  }
  setText(el.fade, '');
}

// The racecourse gate (6a.1): row 1 the racer picked (swatch, traits) and Next (key 1), row 2 the
// races it has left and Race (key 2), greyed when none can start.
// HOT
function drawGatePanel() {
  setText(el.head, t('course'));
  const i = race.pick;
  const c = i >= 0 ? ranch.slotColor[i] : -1;
  drawSwatch(0, c, c >= 0 && ranch.slotBig[i] === 1);
  drawGene(0, c, i >= 0 ? ranch.slotGene[i] : 0);
  setText(el.harvest[0], t(c >= 0 ? 'nextRacer' : 'noRacer'));
  el.harvest[0].classList.toggle('is-off', c < 0);
  const sw = el.swatches[1];
  sw.classList.remove('is-big', 'is-ending', 'is-bred');
  sw.classList.toggle('is-empty', c < 0);
  sw.style.setProperty('--c', CONFIG.colors.raceGate);
  setText(sw, c >= 0 ? NUM[Math.max(0, CONFIG.race.wearMax - wearOf(ranch.slotGene[i]))] : '');
  setText(el.harvest[1], t('raceGo'));
  el.harvest[1].classList.toggle('is-off', !canStart());
  setText(el.fade, '');
}

// The tote board (6b): while bets are open row 1 the runner (colour, what 1 staked pays) and Runner
// (key 1), row 2 the stake (resource colour, amount) and Stake (key 2), row 3 Bet (key 3), or Bet
// placed. Otherwise rows 1 and 2 show the last two winners, and row 3 Closed.
// HOT
function drawTotePanel() {
  setText(el.head, t('tote'));
  const open = meet.phase === BETS;
  const off = !open || meet.bet >= 0;
  toteRow(0, open ? runner.color[meet.pick] : meet.won0, open);
  toteRow(1, open ? -1 : meet.won1, open);
  if (open) {
    setText(el.swatches[0], NUM2[Math.min(99, oddsOf(meet.pick))]);
    el.swatches[1].style.setProperty('--c', PAY[stakeKind(meet.stake)]);
    el.swatches[1].classList.remove('is-empty');
    setText(el.swatches[1], NUM2[Math.min(99, stakeAmount(meet.stake))]);
  }
  setText(el.harvest[0], t(open ? 'nextRunner' : 'lastWinner'));
  setText(el.harvest[1], t(open ? 'stakeNext' : 'lastWinner'));
  el.harvest[0].classList.toggle('is-off', off);
  el.harvest[1].classList.toggle('is-off', off);
  const sw = el.swatches[2];
  sw.classList.remove('is-big', 'is-ending', 'is-bred');
  sw.classList.add('is-empty');
  setText(sw, '');
  setText(el.harvest[2], t(!open ? 'betsClosed' : meet.bet >= 0 ? 'betPlaced' : 'placeBet'));
  el.harvest[2].classList.toggle('is-off', !canBet());
  setText(el.fade, '');
}

// The race office's menu (R1): Race (with how many unicorns can), Bet (with the stake on now) and
// Collect (with what is owed, greyed when nothing is).
// HOT
function drawOfficePanel() {
  setText(el.head, t('office'));
  const fit = fitRacers();
  officeRow(0, fit > 0, CONFIG.colors.raceGate, fit, 'officeRace', false);
  officeRow(1, meet.bet >= 0, PAY[meet.betKind], meet.betAmount, 'officeBet', !CONFIG.meet.enabled);
  // Fuel and Horn-Shrapnel together show the larger sum; the clerk names both.
  const kind = office.shrap > office.fuel ? SHRAP : FUEL;
  officeRow(2, owed(), PAY[kind], kind === SHRAP ? office.shrap : office.fuel, 'officeCollect', !owed());
  setText(el.fade, '');
}

// HOT
function officeRow(k, full, color, n, label, off) {
  const sw = el.swatches[k];
  sw.classList.remove('is-big', 'is-ending', 'is-bred');
  sw.classList.toggle('is-empty', !full);
  if (full) sw.style.setProperty('--c', color);
  setText(sw, full ? String(n) : '');
  setText(el.harvest[k], t(label));
  el.harvest[k].classList.toggle('is-off', off);
}

// The way back to the office's menu, key 4 at either desk (R1).
// HOT
function drawBack() {
  const sw = el.swatches[3];
  sw.classList.remove('is-big', 'is-ending', 'is-bred');
  sw.classList.add('is-empty');
  setText(sw, '');
  setText(el.harvest[3], t('officeBack'));
  el.harvest[3].classList.remove('is-off');
}

// HOT
function toteRow(k, c) {
  const sw = el.swatches[k];
  sw.classList.remove('is-big', 'is-ending', 'is-bred');
  sw.classList.toggle('is-empty', c < 0);
  if (c >= 0) sw.style.setProperty('--c', CONFIG.rarity.colors[c]);
  setText(sw, '');
}

// A kettle choice row: the crop's colour and count, and its name (or the none label).
// HOT
function drawChoice(k, c, none) {
  const sw = el.swatches[k];
  sw.classList.remove('is-big', 'is-ending', 'is-bred');
  sw.classList.toggle('is-empty', c < 0);
  if (c >= 0) sw.style.setProperty('--c', CONFIG.crops.color[c]);
  setText(sw, c >= 0 ? COUNT_TEXT[Math.min(COUNT_MAX + 1, crops.store[c])] : '');
  setText(el.harvest[k], c >= 0 ? CROP_NAMES[c] : t(none));
  el.harvest[k].classList.toggle('is-off', false);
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
    sw.style.setProperty('--c', PAY[priceKind(k)]);
    setText(sw, m ? '' : String(price(k)));
    setText(el.harvest[k], t(m ? (k === 0 ? 'owned' : 'maxed') : k === 0 ? GEAR_KEYS[gearStage()] : ITEM_KEYS[k]));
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
    if (c >= 0) pay.style.setProperty('--c', PAY[bounty.kind[k]]);
    setText(pay, c >= 0 ? String(bounty.pay[k]) : '');
    const can = canHandIn(k);
    setText(el.harvest[k], t(c < 0 ? 'soon' : can ? 'handIn' : 'noMatch'));
    el.harvest[k].classList.toggle('is-off', !can);
  }
}

// A plot (4c.1): row 1 the crop it would sow (colour, portions held, name: tap or key 1 for the
// next found crop); row 2 the crop growing and Harvest, Plant, Replant or Growing (key 2).
// HOT
function drawPlotPanel(k) {
  setText(el.head, PLOT_HEAD[k]);
  const ch = crops.choice[k];
  const c = crops.plotCrop[k];
  const sw = el.swatches[0];
  sw.classList.remove('is-empty', 'is-big', 'is-ending', 'is-bred');
  sw.style.setProperty('--c', CONFIG.crops.color[ch]);
  setText(sw, COUNT_TEXT[Math.min(COUNT_MAX + 1, crops.store[ch])]);
  setText(el.harvest[0], CROP_NAMES[ch]);
  el.harvest[0].classList.toggle('is-off', false);
  const sw1 = el.swatches[1];
  sw1.classList.remove('is-big', 'is-ending', 'is-bred');
  sw1.classList.toggle('is-empty', c < 0);
  if (c >= 0) sw1.style.setProperty('--c', CONFIG.crops.color[c]);
  setText(sw1, '');
  const r = ripe(k);
  const same = c === ch;
  setText(el.harvest[1], t(r ? 'reap' : c < 0 ? 'plant' : same ? 'ripening' : 'replant'));
  el.harvest[1].classList.toggle('is-off', !r && same);
  el.bar.setAttribute('aria-label', t('plotLabel'));
  setText(el.fade, '');
  // Third row (4c.2): Sprinkle Clover held and Fertilise (key 3), greyed when it cannot go on.
  const cl = TR.clover;
  const sw2 = el.swatches[2];
  sw2.classList.remove('is-empty', 'is-big', 'is-ending', 'is-bred');
  sw2.style.setProperty('--c', CONFIG.crops.color[cl]);
  setText(sw2, COUNT_TEXT[Math.min(COUNT_MAX + 1, crops.store[cl])]);
  setText(el.harvest[2], t('fertilise'));
  el.harvest[2].classList.toggle('is-off', !canFertilise(k));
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
    drawGene(k, c, ranch.slotGene[i]);
    setText(el.harvest[k], t(c < 0 ? 'empty' : busy ? 'busy' : 'harvest'));
    el.harvest[k].classList.toggle('is-off', c < 0 || busy);
  }
  if (pen >= INTAKE) {
    if (rodeo.atSpot) drawElderRow();
    return;
  }
  el.bar.setAttribute('aria-label', t(BAR_LABEL[ranch.mode[pen]]));
  if (keeps(pen)) {
    drawStore(pen);
    setText(el.fade, '');
    return;
  }
  const two = ranch.slotColor[pen * P.slots] >= 0 && ranch.slotColor[pen * P.slots + 1] >= 0;
  const odds = Math.round(fadeOdds(ranch.slotGene[pen * P.slots], ranch.slotGene[pen * P.slots + 1]) * 100);
  setText(el.fade, two ? FADE_TEXT[odds] : '');
}

// The intake's third row while a tamed Elder waits at its spot (5c.2): its swatch (bone-white,
// big), Elder, and Harvest (key 3), greyed while the belt holds anything.
// HOT
function drawElderRow() {
  const sw = el.swatches[2];
  sw.classList.remove('is-empty', 'is-ending', 'is-bred');
  sw.classList.add('is-big');
  sw.style.setProperty('--c', CONFIG.rarity.colors[CONFIG.harness.riderColor]);
  setText(sw, t('elder'));
  const busy = harv.phase !== IDLE || harv.queued > 0;
  setText(el.harvest[2], t(busy ? 'busy' : 'harvest'));
  el.harvest[2].classList.toggle('is-off', busy);
}

// True when pen p is in tap or trim mode (4a): its third row shows the store.
// HOT
function keeps(p) {
  const m = ranch.mode[p];
  return CONFIG.sustain.enabled && (m === TAP_MODE || m === TRIM);
}

// A tap pen's third row: the tank (resource colour, amount) and Collect. A trim pen's (4b.1):
// grown horns (Horn-Shrapnel colour, count) and Trim, or Growing, greyed, while none is grown.
// HOT
function drawStore(p) {
  const trim = ranch.mode[p] === TRIM;
  const n = trim ? grownIn(p) : sustain.store[p];
  const sw = el.swatches[2];
  sw.classList.toggle('is-empty', false);
  sw.classList.remove('is-big', 'is-ending', 'is-bred');
  sw.style.setProperty('--c', PAY[STORE_KIND[ranch.mode[p]]]);
  setText(sw, STORE_TEXT[n]);
  setText(el.harvest[2], t(trim ? (n > 0 ? 'trimTap' : 'growing') : n > 0 ? 'collect' : 'empty'));
  el.harvest[2].classList.toggle('is-off', n <= 0);
}

// The trim tap's sweep on the third-row button while it runs (4b.1); the marker writes only
// when its percent changes.
// HOT
function drawTrimSweep() {
  const kOn = ranch.open === KETTLE && kettle.sweeping;
  const on = kOn || (sustain.sweepPen >= 0 && sustain.sweepPen === ranch.open);
  if (on !== shown.sweep) {
    shown.sweep = on;
    el.harvest[2].classList.toggle('is-sweep', on);
    shown.trimMark = -1;
  }
  if (!on) return;
  const m = Math.round(Math.min(1, kOn ? kettle.mark : sustain.mark) * 100);
  if (m === shown.trimMark) return;
  shown.trimMark = m;
  el.harvest[2].style.setProperty('--m', PCT[m]);
}

// Trait marks, generation (bred only) and the bred dot for panel row k (3c); hidden when empty.
// HOT
function drawGene(k, c, g) {
  const tr = traitsOf(g);
  show(el.traits[k], c >= 0 && tr > 0);
  setHtml(el.traits[k], c >= 0 ? TRAIT_TEXT[tr] : '');
  show(el.gens[k], c >= 0 && genOf(g) > 0);
  setText(el.gens[k], GEN_TEXT[genOf(g)]);
  el.swatches[k].classList.toggle('is-bred', c >= 0 && isBred(g));
}

// The bar of an open pen. Breed: progress toward the next foal (full and yellow while the pen
// holds a foal, grey while it cannot breed). Tap or trim (4a): the slot nearest its next drip
// or horn (full and yellow while the tank is full or every trim unicorn holds a grown horn,
// 4b.1; grey while it cannot produce). Writes only
// when the percent or state changes.
// HOT
function drawBreedBar() {
  const p = ranch.open;
  const course = CONFIG.meet.enabled && (p === RACE || p === TOTE || p === OFFICE);
  if (p < 0 || (p >= INTAKE && p < PLOT0 && p !== WORKER && !course)) return;
  let state = 0;
  let m = 0;
  if (course) {
    // The meet clock: yellow while the meet is on.
    state = meet.phase >= BETS ? 2 : 1;
    m = meet.max > 0 ? Math.round(Math.min(1, meet.t / meet.max) * 100) : 100;
    setText(el.fade, CLOCK[Math.min(600, Math.max(0, Math.ceil(meet.t)))]);
  } else if (p === WORKER) {
    state = worker.snack > 0 ? 1 : 0;
    m = Math.round(Math.min(1, worker.snack / CONFIG.worker.snackTime) * 100);
  } else if (p >= PLOT0) {
    const k = p - PLOT0;
    const c = crops.plotCrop[k];
    state = c < 0 ? 0 : ripe(k) ? 2 : 1;
    m = c < 0 ? 0 : Math.round(Math.min(1, crops.plotT[k] / growOf(c)) * 100);
  } else if (keeps(p)) {
    const mode = ranch.mode[p];
    const full = mode === TRIM ? allGrown(p) : sustain.store[p] >= capOf(mode);
    state = full ? 2 : producing(p) ? 1 : 0;
    const c = Math.max(sustain.clock[p * P.slots], sustain.clock[p * P.slots + 1]);
    m = full ? 100 : Math.round(Math.min(1, c / timeOf(mode)) * 100);
  } else {
    const held = breed.holdColor[p] >= 0;
    state = held ? 2 : breeding(p) ? 1 : 0;
    m = held ? 100 : Math.round(Math.min(1, breed.clock[p] / CONFIG.breed.time) * 100);
  }
  if (m === shown.bar && state === shown.barState) return;
  shown.bar = m;
  shown.barState = state;
  el.barFill.style.setProperty('--m', PCT[m]);
  el.bar.classList.toggle('is-held', state === 2);
  el.bar.classList.toggle('is-off', state === 0);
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
  // A ripe wild patch in reach (4c.1): the action picks it (after the pop tap and feed).
  const pk = crops.actPick && !f && !shown.act;
  if (pk !== shown.pick) {
    shown.pick = pk;
    el.act.classList.toggle('is-pick', pk);
  }
}

// A hungry or rattling post out of view gets a flashing ping at the screen edge toward it.
// HOT
function drawPostPings(cam, w, h) {
  for (let p = 0; p < postPings.length; p++) drawPing(postPings[p], postPhase(p) !== FED, postX(p), postZ(p), cam, w, h);
  // 6b: a race meet points to the gate.
  drawPing(meetPing, calling() && ranch.racing < 0, CONFIG.race.gateX, CONFIG.race.gateZ, cam, w, h);
}

// One ping at the screen edge toward wx, wz while want and that spot is off screen; written on a change.
// HOT
function drawPing(g, want, wx, wz, cam, w, h) {
  const inset = CONFIG.ping.inset;
  let on = want;
  let nx = 0;
  let ny = 0;
  let m = 0;
  if (on) {
    nx = (wx - cam.position.x) / cam.right;
    ny = (wz - cam.position.z) / cam.top;
    m = Math.max(Math.abs(nx), Math.abs(ny));
    on = m > 1;
  }
  if (on !== g.on) {
    g.on = on;
    show(g.el, on);
  }
  if (!on) return;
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
