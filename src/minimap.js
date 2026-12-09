// ===== MINIMAP =====
// Owner request 2026-12-07: a minimap that shows the ranch and where clamps and nets are.
// Round, north up like the camera, the player at the centre, CONFIG.minimap.range units across
// the radius. Shapes, not colour alone: ranch = yellow barn, pens and harvester (a yellow house
// on the rim points home when out of range); clamp = red arch (with a dot when holding a
// unicorn); landed net = white ring (walk over to pick up); tangled unicorn = green dot in a
// white ring (go tie it); player = blue arrow; the troll out of the yard = brown dot (4g.2), the orc = green dot (4g.3),
// the racecourse gate = yellow flag (6a.1).
// Anything out of range sits on the rim.
// A 2D canvas, redrawn at most every CONFIG.minimap.every s and only when something changed.
import { CONFIG } from './config.js';
import { ranch } from './ranch.js';
import { clampSlots, CLAMP_OFF, CLAMP_HOLD } from './clamps.js';
import { groundNets } from './nets.js';
import { pool, TANGLED } from './unicorns.js';
import { posts, POST_COUNT, heldAt, postX, postZ } from './posts.js';
import { postPhase, FED } from './feed.js';
import { troll } from './troll.js';
import { orc } from './orc.js';
import { shop } from './shop.js';
import { YARD_X0, YARD_X1, YARD_Z0, YARD_Z1 } from './yard.js';

const M = CONFIG.minimap;
const C = CONFIG.colors;
// Marker kinds in the test record.
export const MK_PLAYER = 1;
export const MK_RANCH = 2;
export const MK_CLAMP = 3;
export const MK_CLAMP_HOLD = 4;
export const MK_NET = 5;
export const MK_TANGLED = 6;
// Pickup post (3a.1), and one dot per unicorn it holds.
export const MK_POST = 7;
export const MK_POST_DOT = 8;
// The troll while it is out of the yard (4g.2): a brown dot.
export const MK_TROLL = 9;
// The orc out of the yard (4g.3): a green dot.
export const MK_ORC = 10;
// The racecourse start gate, once bought (6a.1): a yellow flag square.
export const MK_COURSE = 11;
// Troll and orc moves that count as a change on the map, units (4g.2, 4g.3).
const TROLL_STEP = 2;
const REC_MAX = 64;
const rec = new Float32Array(REC_MAX * 4);
let recN = 0;
let canvas = null;
let ctx = null;
let size = 0;
let dpr = 1;
let k = 1;
let last = -1e9;
let lastX = 1e9;
let lastZ = 1e9;
let lastFacing = 1e9;
let lastSig = NaN;
let font = '';
let draws = 0;
// Hungry posts' dots flash (3b.1): on in even half-seconds.
let flashOn = true;
// Result of place(): map position and whether it was pulled in to the rim.
let mx = 0;
let my = 0;
let onEdge = false;

export function makeMinimap(el) {
  canvas = el;
  ctx = canvas.getContext('2d');
  canvas.classList.toggle('is-hidden', !M.enabled);
}

// On resize and orientation change. The CSS media query sets the same two sizes as CONFIG
// (read here from the media query, as the HUD may still be hidden).
export function resizeMinimap() {
  if (!canvas) return;
  dpr = Math.min(devicePixelRatio || 1, 2);
  const css = matchMedia('(pointer: coarse)').matches ? M.sizePhone : M.sizeDesk;
  size = Math.round(css * dpr);
  canvas.width = canvas.height = size;
  k = (size / 2 - 3 * dpr) / M.range;
  font = 'bold ' + Math.round(10 * dpr) + 'px system-ui, sans-serif';
  lastSig = NaN;
}

// Called once per drawn frame; redraws only after the interval and on a change.
// HOT
export function updateMinimap(now, pl) {
  if (!M.enabled || size === 0 || now - last < M.every * 1000) return;
  flashOn = Math.floor(now / 500) % 2 === 0;
  const sig = signature();
  const moved = Math.abs(pl.x - lastX) > M.moveEps || Math.abs(pl.z - lastZ) > M.moveEps || Math.abs(pl.facing - lastFacing) > 0.1;
  if (!moved && sig === lastSig) return;
  last = now;
  lastSig = sig;
  lastX = pl.x;
  lastZ = pl.z;
  lastFacing = pl.facing;
  drawMap(pl);
}

// A number that changes when any clamp, landed net, tangled unicorn, pen count or post changes.
// HOT
function signature() {
  let s = ranch.pens * 0.37 + posts.version * 0.53 + shop.course * 1511;
  for (let p = 0; p < POST_COUNT; p++) if (postPhase(p) !== FED) s += (flashOn ? 1009 : 2003) * (p + 1);
  const cl = clampSlots();
  for (let i = 0; i < cl.length; i++) if (cl[i].state !== CLAMP_OFF) s += cl[i].x * 1.3 + cl[i].z * 1.7 + cl[i].state * 31 + i;
  const g = groundNets();
  for (let i = 0; i < g.length; i++) if (g[i].on) s += g[i].x * 2.3 + g[i].z * 2.9 + 101 + i;
  for (let i = 0; i < pool.length; i++) if (pool[i].state === TANGLED) s += pool[i].x * 3.1 + pool[i].z * 3.7 + 211 + i;
  if (trollOut()) s += Math.round(troll.x / TROLL_STEP) * 4.1 + Math.round(troll.z / TROLL_STEP) * 4.7 + 401;
  if (orcOut()) s += Math.round(orc.x / TROLL_STEP) * 5.3 + Math.round(orc.z / TROLL_STEP) * 5.9 + 809;
  return s;
}

// HOT
function outOfYard(x, z) {
  return x < YARD_X0 || x > YARD_X1 || z < YARD_Z0 || z > YARD_Z1;
}

// True when the troll is hired and out of the yard (the minimap shows it there).
// HOT
function trollOut() {
  return troll.hired === 1 && outOfYard(troll.x, troll.z);
}

// The same for the orc (4g.3).
// HOT
function orcOut() {
  return orc.hired === 1 && outOfYard(orc.x, orc.z);
}

// HOT
function drawMap(pl) {
  draws++;
  recN = 0;
  const r = size / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.arc(r, r, r - dpr, 0, Math.PI * 2);
  ctx.fillStyle = C.mapBg;
  ctx.fill();
  ctx.clip();
  drawRanchShapes(pl);
  drawPosts(pl);
  drawCourse(pl);
  drawTroll(pl);
  drawOrc(pl);
  // Nets first, so a clamp's arch stays visible over the unicorn it holds.
  drawNets(pl);
  drawClamps(pl);
  ctx.restore();
  drawPlayerArrow(pl.facing);
  record(MK_PLAYER, r, r, false);
  ctx.beginPath();
  ctx.arc(r, r, r - dpr, 0, Math.PI * 2);
  ctx.lineWidth = 1.5 * dpr;
  ctx.strokeStyle = C.mapInk;
  ctx.stroke();
  ctx.fillStyle = C.mapInk;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.fillText('N', r, 11 * dpr);
}

// World x,z to map px; out of range is pulled in to the rim (sets mx, my, onEdge).
// HOT
function place(pl, wx, wz) {
  let dx = wx - pl.x;
  let dz = wz - pl.z;
  const d = Math.hypot(dx, dz);
  const lim = M.range * 0.88;
  onEdge = d > lim;
  if (onEdge) {
    dx *= lim / d;
    dz *= lim / d;
  }
  mx = size / 2 + dx * k;
  my = size / 2 + dz * k;
}

// HOT
function rect(pl, cx, cz, w, d) {
  ctx.fillRect(size / 2 + (cx - w / 2 - pl.x) * k, size / 2 + (cz - d / 2 - pl.z) * k, w * k, d * k);
}

// Barn, owned pens and harvester to scale; a house on the rim when the barn is out of range.
// HOT
function drawRanchShapes(pl) {
  place(pl, 0, 0);
  record(MK_RANCH, mx, my, onEdge);
  ctx.fillStyle = C.mapRanch;
  if (onEdge) {
    drawHouse(mx, my);
    return;
  }
  const B = CONFIG.barn;
  const P = CONFIG.pens;
  const H = CONFIG.harvester;
  rect(pl, 0, 0, B.width, B.depth);
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < ranch.pens; i++) rect(pl, P.firstX + i * P.spacing, P.z, P.width, P.depth);
  if (H.enabled) rect(pl, H.x, H.z, H.width, H.depth);
  ctx.globalAlpha = 1;
}

// HOT
function drawHouse(x, y) {
  const s = M.edgeMarker * dpr / 2;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 1.3);
  ctx.lineTo(x + s, y - s * 0.3);
  ctx.lineTo(x + s, y + s);
  ctx.lineTo(x - s, y + s);
  ctx.lineTo(x - s, y - s * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = dpr;
  ctx.strokeStyle = C.mapBg;
  ctx.stroke();
}

// Posts as tan squares (on the rim when out of range); a dot beside it per held unicorn.
// HOT
function drawPosts(pl) {
  const s = M.marker * dpr / 2;
  ctx.fillStyle = C.mapPost;
  ctx.strokeStyle = C.mapInk;
  ctx.lineWidth = 1.2 * dpr;
  for (let p = 0; p < POST_COUNT; p++) {
    place(pl, postX(p), postZ(p));
    record(MK_POST, mx, my, onEdge);
    ctx.fillRect(mx - s, my - s, s * 2, s * 2);
    ctx.strokeRect(mx - s, my - s, s * 2, s * 2);
    const n = postPhase(p) !== FED && !flashOn ? 0 : heldAt(p);
    for (let k = 0; k < n; k++) {
      const dx = mx + s + 2.5 * dpr + k * 4 * dpr;
      record(MK_POST_DOT, dx, my, onEdge);
      ctx.beginPath();
      ctx.arc(dx, my, 1.8 * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

// The racecourse gate once bought (6a.1): a yellow flag on a pole (on the rim when out of range).
// HOT
function drawCourse(pl) {
  if (shop.course !== 1) return;
  place(pl, CONFIG.race.gateX, CONFIG.race.gateZ);
  record(MK_COURSE, mx, my, onEdge);
  const s = M.marker * dpr / 2;
  ctx.strokeStyle = C.mapInk;
  ctx.lineWidth = 1.4 * dpr;
  ctx.beginPath();
  ctx.moveTo(mx - s, my - s);
  ctx.lineTo(mx - s, my + s * 1.4);
  ctx.stroke();
  ctx.fillStyle = C.mapCourse;
  ctx.fillRect(mx - s, my - s, s * 2, s * 1.4);
}

// The troll out of the yard: a brown dot with an ink ring.
// HOT
function drawTroll(pl) {
  if (!trollOut()) return;
  place(pl, troll.x, troll.z);
  record(MK_TROLL, mx, my, onEdge);
  ctx.beginPath();
  ctx.arc(mx, my, M.marker * dpr / 2, 0, Math.PI * 2);
  ctx.fillStyle = C.mapTroll;
  ctx.fill();
  ctx.lineWidth = 1.2 * dpr;
  ctx.strokeStyle = C.mapInk;
  ctx.stroke();
}

// The orc out of the yard: a green dot with an ink ring.
// HOT
function drawOrc(pl) {
  if (!orcOut()) return;
  place(pl, orc.x, orc.z);
  record(MK_ORC, mx, my, onEdge);
  ctx.beginPath();
  ctx.arc(mx, my, M.marker * dpr / 2, 0, Math.PI * 2);
  ctx.fillStyle = C.mapOrc;
  ctx.fill();
  ctx.lineWidth = 1.2 * dpr;
  ctx.strokeStyle = C.mapInk;
  ctx.stroke();
}

// Clamps as red arches; a held unicorn adds a dot under the arch.
// HOT
function drawClamps(pl) {
  const cl = clampSlots();
  const s = M.marker * dpr / 2;
  ctx.strokeStyle = C.mapClamp;
  ctx.fillStyle = C.mapClamp;
  ctx.lineWidth = 2.2 * dpr;
  for (let i = 0; i < cl.length; i++) {
    const c = cl[i];
    if (c.state === CLAMP_OFF) continue;
    place(pl, c.x, c.z);
    const hold = c.state === CLAMP_HOLD;
    record(hold ? MK_CLAMP_HOLD : MK_CLAMP, mx, my, onEdge);
    ctx.beginPath();
    ctx.arc(mx, my, s, Math.PI, 0);
    ctx.moveTo(mx - s, my);
    ctx.lineTo(mx - s, my + s);
    ctx.moveTo(mx + s, my);
    ctx.lineTo(mx + s, my + s);
    ctx.stroke();
    if (!hold) continue;
    ctx.beginPath();
    ctx.arc(mx, my + s * 0.4, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Landed nets as white rings; a tangled unicorn as a green dot inside a white ring.
// HOT
function drawNets(pl) {
  const s = M.marker * dpr / 2;
  ctx.strokeStyle = C.mapInk;
  ctx.lineWidth = 1.8 * dpr;
  const g = groundNets();
  for (let i = 0; i < g.length; i++) {
    if (!g[i].on) continue;
    place(pl, g[i].x, g[i].z);
    record(MK_NET, mx, my, onEdge);
    ctx.beginPath();
    ctx.arc(mx, my, s, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = C.mapTangled;
  for (let i = 0; i < pool.length; i++) {
    if (pool[i].state !== TANGLED) continue;
    place(pl, pool[i].x, pool[i].z);
    record(MK_TANGLED, mx, my, onEdge);
    ctx.beginPath();
    ctx.arc(mx, my, s * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

// Facing 0 is north (screen up); the camera is north-up, so the map needs no rotation.
// HOT
function drawPlayerArrow(facing) {
  const r = size / 2;
  const s = M.marker * dpr * 0.8;
  const fx = -Math.sin(facing);
  const fy = -Math.cos(facing);
  ctx.beginPath();
  ctx.moveTo(r + fx * s, r + fy * s);
  ctx.lineTo(r - fx * s * 0.6 - fy * s * 0.6, r - fy * s * 0.6 + fx * s * 0.6);
  ctx.lineTo(r - fx * s * 0.6 + fy * s * 0.6, r - fy * s * 0.6 - fx * s * 0.6);
  ctx.closePath();
  ctx.fillStyle = C.mapPlayer;
  ctx.fill();
  ctx.lineWidth = dpr;
  ctx.strokeStyle = C.mapInk;
  ctx.stroke();
}

// HOT
function record(kind, x, y, edge) {
  if (recN >= REC_MAX) return;
  const o = recN * 4;
  rec[o] = kind;
  rec[o + 1] = x / dpr;
  rec[o + 2] = y / dpr;
  rec[o + 3] = edge ? 1 : 0;
  recN++;
}

// Test hook only (allocates): the markers of the last redraw in CSS px, plus map size and redraw count.
export function minimapInfo() {
  const marks = [];
  for (let i = 0; i < recN; i++) marks.push({ kind: rec[i * 4], x: rec[i * 4 + 1], y: rec[i * 4 + 2], edge: rec[i * 4 + 3] === 1 });
  return { size: size / dpr, range: M.range, k: k / dpr, draws, marks };
}
