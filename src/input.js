// ===== INPUT =====
// One input layer: keyboard, mouse and touch twin sticks all map to the same
// actions (move x/z, run, aim). Listeners are added once at boot.
import { CONFIG } from './config.js';

const I = CONFIG.input;
const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run',
};
// Keys that press the one action (fire a net, or one mash tap while tying).
const ACTION_KEYS = { Space: true, KeyE: true, KeyF: true };
// Tool keys (Batch 2b): Q sets a clamp, R throws bait, G drops bait; T the Toot Tap (4b); H eats a Peppermint Leaf (4c.2).
const TOOL_KEYS = { KeyQ: 'clamp', KeyR: 'throws', KeyG: 'drops', KeyT: 'cork', KeyH: 'leaf' };
// Pen panel keys (Batch 3a): 1 and 2 send that pen slot's unicorn to the harvester.
// 4c.2: key 4 gives the panel's treat, loads corn at the intake or buys the fourth counter item; key 5 buys the fifth (6a.1).
const PICK_KEYS = { Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Digit5: 5, Numpad1: 1, Numpad2: 2, Numpad3: 3, Numpad4: 4, Numpad5: 5 };

export const input = {
  up: false, down: false, left: false, right: false, run: false,
  moveX: 0, moveZ: 0, running: false,
  aimActive: false, aimX: 0, aimZ: 0,
  mouseActive: false, mouseNdcX: 0, mouseNdcY: 0,
  actions: 0,
  tools: { clamp: 0, throws: 0, drops: 0, cork: 0, leaf: 0 },
  pick: 0, mode: 0,
  bot: { active: false, x: 0, z: 0, run: false, aimX: 0, aimZ: 0 },
};

const sticks = {
  left: { id: -1, ox: 0, oy: 0, x: 0, y: 0, el: null, knob: null, shownX: NaN, shownY: NaN },
  right: { id: -1, ox: 0, oy: 0, x: 0, y: 0, el: null, knob: null, shownX: NaN, shownY: NaN },
};
let enabled = false;
const taken = { clamp: 0, throws: 0, drops: 0, cork: 0, leaf: 0 };

// tools: { clamp, throws, drops, cork, leaf } phone buttons.
export function bindInput(canvas, leftEl, rightEl, actionBtn, tools) {
  actionBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (enabled) input.actions++;
  });
  for (const name of ['clamp', 'throws', 'drops', 'cork', 'leaf']) {
    tools[name].addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (enabled) input.tools[name]++;
    });
  }
  sticks.left.el = leftEl;
  sticks.left.knob = leftEl.firstElementChild;
  sticks.right.el = rightEl;
  sticks.right.knob = rightEl.firstElementChild;
  addEventListener('keydown', onKey);
  addEventListener('keyup', onKey);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  addEventListener('blur', releaseAll);
}

// Play scene turns input on; menus turn it off (and release everything).
export function setInputEnabled(on) {
  enabled = on;
  if (!on) releaseAll();
}

function onKey(e) {
  const pick = PICK_KEYS[e.code];
  if (pick && !e.altKey && !e.ctrlKey && !e.metaKey) {
    if (enabled && e.type === 'keydown' && !e.repeat) input.pick = pick;
    return;
  }
  const tool = TOOL_KEYS[e.code];
  if (tool && !e.altKey && !e.ctrlKey && !e.metaKey) {
    if (enabled) e.preventDefault();
    if (enabled && e.type === 'keydown' && !e.repeat) input.tools[tool]++;
    return;
  }
  if (ACTION_KEYS[e.code]) {
    if (enabled) e.preventDefault();
    if (enabled && e.type === 'keydown' && !e.repeat) input.actions++;
    return;
  }
  const action = KEYS[e.code];
  if (!action) return;
  // Let go is let go, whatever else is held (Ctrl or Alt down would leave the player walking).
  if (e.type === 'keyup') {
    input[action] = false;
    return;
  }
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (enabled) e.preventDefault();
  // A hand on the arrows is off the mouse: aim goes back to the way walked until the mouse moves.
  if (enabled && e.code.startsWith('Arrow')) input.mouseActive = false;
  input[action] = enabled;
}

function onDown(e) {
  if (!enabled) return;
  if (e.pointerType === 'mouse') {
    onMouse(e);
    if (e.button === 0) input.actions++;
    return;
  }
  const st = e.clientX < innerWidth / 2 ? sticks.left : sticks.right;
  if (st.id !== -1) return;
  st.id = e.pointerId;
  st.ox = e.clientX;
  st.oy = e.clientY;
  st.x = 0;
  st.y = 0;
  showStick(st, true);
  e.preventDefault();
}

function onMove(e) {
  if (!enabled) return;
  if (e.pointerType === 'mouse') { onMouse(e); return; }
  const st = e.pointerId === sticks.left.id ? sticks.left : e.pointerId === sticks.right.id ? sticks.right : null;
  if (!st) return;
  let dx = (e.clientX - st.ox) / I.stickRadius;
  let dy = (e.clientY - st.oy) / I.stickRadius;
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  st.x = dx;
  st.y = dy;
  drawKnob(st);
}

function onUp(e) {
  for (const st of [sticks.left, sticks.right]) {
    if (st.id !== e.pointerId) continue;
    resetStick(st);
  }
}

function onMouse(e) {
  const r = e.target.getBoundingClientRect();
  input.mouseNdcX = ((e.clientX - r.left) / r.width) * 2 - 1;
  input.mouseNdcY = 1 - ((e.clientY - r.top) / r.height) * 2;
  input.mouseActive = true;
}

function resetStick(st) {
  st.id = -1;
  st.x = 0;
  st.y = 0;
  showStick(st, false);
}

// Presses since the last logic step; reading them clears the count.
// HOT
export function takeActions() {
  const n = input.actions;
  input.actions = 0;
  return n;
}

// Tool presses since the last logic step, in a reused object; the caller reads
// them this step, reading them clears the counts.
// HOT
export function takeTools() {
  taken.clamp = input.tools.clamp;
  taken.throws = input.tools.throws;
  taken.drops = input.tools.drops;
  taken.cork = input.tools.cork;
  taken.leaf = input.tools.leaf;
  input.tools.clamp = input.tools.throws = input.tools.drops = input.tools.cork = input.tools.leaf = 0;
  return taken;
}

// Pen panel buttons (Batch 3a): harvest buttons press a slot pick, mode buttons a mode pick.
export function bindPenPanel(harvestBtns, modeBtns) {
  harvestBtns.forEach((b, i) => b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (enabled) input.pick = i + 1;
  }));
  modeBtns.forEach((b, i) => b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (enabled) input.mode = i + 1;
  }));
}

// The pen-panel pick since the last step (slot index + 1, 0 = none); reading clears it.
// HOT
export function takePick() {
  const p = input.pick;
  input.pick = 0;
  return p;
}

// The pen mode pick since the last step (mode index + 1, 0 = none); reading clears it.
// HOT
export function takeMode() {
  const m = input.mode;
  input.mode = 0;
  return m;
}

export function releaseAll() {
  input.actions = 0;
  input.pick = input.mode = 0;
  input.tools.clamp = input.tools.throws = input.tools.drops = input.tools.cork = input.tools.leaf = 0;
  input.up = input.down = input.left = input.right = input.run = false;
  resetStick(sticks.left);
  resetStick(sticks.right);
}

function showStick(st, on) {
  if (!st.el) return;
  st.el.classList.toggle('is-hidden', !on);
  if (!on) return;
  // Floating stick: its base appears under the thumb (allowed style write: position only).
  st.el.style.setProperty('--sx', st.ox + 'px');
  st.el.style.setProperty('--sy', st.oy + 'px');
  drawKnob(st);
}

// Writes the knob offset only when it moved by at least one pixel.
function drawKnob(st) {
  const px = Math.round(st.x * I.stickRadius);
  const py = Math.round(st.y * I.stickRadius);
  if (px === st.shownX && py === st.shownY) return;
  st.shownX = px;
  st.shownY = py;
  st.knob.style.setProperty('--kx', px + 'px');
  st.knob.style.setProperty('--ky', py + 'px');
}

// Turns raw device state into move, run and aim for one logic step.
// HOT
export function readInput() {
  const b = input.bot;
  let x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let z = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  let run = input.run;
  const ls = sticks.left;
  const push = Math.hypot(ls.x, ls.y);
  if (push > I.deadZone) {
    x = ls.x;
    z = ls.y;
    run = push >= I.runPush;
  }
  if (b.active) {
    x = b.x;
    z = b.z;
    run = b.run;
  }
  const len = Math.hypot(x, z);
  if (len > 1) { x /= len; z /= len; }
  input.moveX = x;
  input.moveZ = z;
  input.running = run && len > 0;
  const rs = sticks.right;
  input.aimActive = Math.hypot(rs.x, rs.y) > I.deadZone;
  input.aimX = rs.x;
  input.aimZ = rs.y;
  if (!b.active || (b.aimX === 0 && b.aimZ === 0)) return;
  input.aimActive = true;
  input.aimX = b.aimX;
  input.aimZ = b.aimZ;
}
