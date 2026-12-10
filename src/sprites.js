// ===== SPRITES =====
// The approved pixel sprites (art pass, batch G1): one sheet (atlas.js), one material. A sprite is
// a flat card that always stands up the screen. It takes the matrix its box had: the place, the
// way it faces (one of eight drawn directions), its size, its tilt and its lift. Cards stack by
// how far down the screen their feet are, above every box still left in the world.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ATLAS_PNG, ATLAS2_PNG, ATLAS_SIZE, FRAMES } from './atlas.js';

const S = CONFIG.sprites;
// Card kinds: 0 the unicorn's felt takes the instance colour, 1 the whole sprite is tinted by it,
// 2 the instance colour's red is the row of eight directions, 3 the grown horn, 4 drawn as it is,
// 5 the instance colour's red is the cell, 6 a candy-rope ring on the ground, 7 the felt rule lying
// on the ground, 8 a round patch on the ground. A sprite drawn once (one column) does not turn.
export const FELT = 0;
export const TINT = 1;
export const ROWS = 2;
export const HORN = 3;
export const PLAIN = 4;
export const CELLS = 5;
export const RING = 6;
export const FLAT = 7;
export const PATCH = 8;

let ready = 0;
const sheets = [];
let failed = null;
const uniforms = {
  map: { value: null },
  map2: { value: null },
  // Half the drawing buffer, in pixels: corners land on whole pixels.
  halfView: { value: new THREE.Vector2(1, 1) },
};

export const spriteUniforms = uniforms;

// True once the sheet is decoded; throws when it cannot be.
export function spritesReady() {
  if (failed) throw failed;
  return ready === 2;
}

export function loadSprites() {
  uniforms.map.value = loadSheet(ATLAS_PNG);
  uniforms.map2.value = loadSheet(ATLAS2_PNG);
}

function loadSheet(png) {
  const img = new Image();
  sheets.push(img);
  const tex = new THREE.Texture(img);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.flipY = false;
  tex.colorSpace = THREE.NoColorSpace;
  img.onload = () => {
    tex.needsUpdate = true;
    ready++;
  };
  img.onerror = () => { failed = new Error('The sprite sheet did not load'); };
  img.src = png;
  return tex;
}

export function setSpriteView(w, h) {
  uniforms.halfView.value.set(w / 2, h / 2);
}

// A sprite cut from the sheets as a picture for the HUD (load only): cell k of sprite name.
export function iconUrl(name, k = 0) {
  const f = FRAMES[name];
  if (!f) throw new Error('no icon ' + name);
  const c = document.createElement('canvas');
  c.width = f.w;
  c.height = f.h;
  const x = f.x + (k % f.ncol) * f.w;
  c.getContext('2d').drawImage(sheets[x >= ATLAS_SIZE ? 1 : 0], x % ATLAS_SIZE, f.y + Math.floor(k / f.ncol) * f.h, f.w, f.h, 0, 0, f.w, f.h);
  return 'url(' + c.toDataURL() + ')';
}

// Turns a worker's card the way it just walked; a stop or a jump (NaN) keeps the way it faced.
// HOT
export function faceWay(mesh, dx, dz) {
  if (dx * dx + dz * dz > 1e-6) mesh.rotation.y = Math.atan2(-dx, -dz);
}

// A card for one sprite: the shadow quad, then the sprite quad. big: the same sprite drawn larger,
// used past S.bigFrom times size. unit: the size its matrix carries that means life size.
export function spriteGeometry(name, kind, { big = '', unit = 1, shadow = [0.6, 0.22], lift = 0, at = [0, 0, 0] } = {}) {
  const f = name ? FRAMES[name] : { x: 0, y: 0, w: 1, h: 1, ncol: 1, ax: 0, ay: 0 };
  const b = big ? FRAMES[big] : null;
  if (!f || (big && !b)) throw new Error('no sprite ' + name + ' ' + big);
  const g = new THREE.BufferGeometry();
  const rep = (a) => new THREE.BufferAttribute(new Float32Array(Array.from({ length: 8 }, () => a).flat()), a.length);
  const quad = [0, 0, 1, 0, 1, 1, 0, 1];
  const pos = [];
  for (const flag of [1, 0]) for (let k = 0; k < 4; k++) pos.push(quad[k * 2], quad[k * 2 + 1], flag);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('cell', rep([f.x, f.y, f.w, f.h]));
  g.setAttribute('bigCell', rep(b ? [b.x, b.y, b.w, b.h] : [0, 0, 0, 0]));
  g.setAttribute('anchor', rep(b ? [f.ax, f.ay, b.ax, b.ay] : [f.ax, f.ay, 0, 0]));
  g.setAttribute('info', rep([f.ncol, kind, 1 / unit, lift]));
  g.setAttribute('shade', rep(shadow));
  g.setAttribute('place', rep(at));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);
  return g;
}

// Every sprite card, built once at load.
export function makeSpriteGeometries() {
  const goblin = [];
  for (let t = 1; t <= 4; t++) goblin.push(spriteGeometry('goblin' + t, PLAIN, { shadow: [0.45, 0.16] }));
  return {
    player: spriteGeometry('rancher', PLAIN, { shadow: [0.45, 0.16] }),
    unicorn: spriteGeometry('unicorn', FELT, { big: 'big', shadow: [0.9, 0.24] }),
    grownHorn: spriteGeometry('horn', HORN, { shadow: [0, 0], lift: 0.01 }),
    elder: spriteGeometry('elder', TINT, { unit: CONFIG.elder.scale, shadow: [2.6, 0.6] }),
    rider: spriteGeometry('rider', ROWS, { shadow: [0, 0], lift: 0.005 }),
    goblin,
    troll: spriteGeometry('troll', PLAIN, { shadow: [1.0, 0.28] }),
    orc: spriteGeometry('orc', PLAIN, { shadow: [0.5, 0.18] }),
    lollipop: spriteGeometry('lollipop', FELT, { shadow: [0.55, 0.18] }),
    gumdrop: spriteGeometry('gumdrop', FELT, { shadow: [0.95, 0.28] }),
    stalk: spriteGeometry('stalk', PLAIN, { shadow: [0.3, 0.12] }),
    crop: spriteGeometry('crop', CELLS, { shadow: [0.45, 0.16] }),
    ...makeYardCards(),
    ...makeToolCards(),
  };
}

// The pickup posts and the candy-rope ring of each one's refill reach, as one card set.
export function postCards(spots, radius) {
  const parts = [];
  for (let i = 0; i < spots.length; i += 2) {
    const at = [spots[i], 0, spots[i + 1]];
    parts.push(spriteGeometry('post', PLAIN, { at, shadow: [0.5, 0.18] }), spriteGeometry('', RING, { at, unit: 1 / radius, shadow: [0, 0] }));
  }
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CONFIG.world.volcanoRadius + 20);
  return g;
}

// Pieces that never move, as one card set (one draw call): [sprite, x, z, shadow, lift].
export function fixedCards(list) {
  const parts = list.map(([name, x, z, shadow, lift]) => spriteGeometry(name, PLAIN, { at: [x, 0, z], shadow: shadow || [0, 0], lift: lift || 0 }));
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  g.userData.names = list.map((l) => l[0]);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CONFIG.world.volcanoRadius + 20);
  return g;
}

// The ranch: barn, stations, harvester and belt. A pen is its back and sides, then its front.
function makeYardCards() {
  const B = CONFIG.barn;
  const H = CONFIG.harvester;
  const K = [CONFIG.shop, CONFIG.kettle, CONFIG.worker, CONFIG.machine, CONFIG.troll, CONFIG.orc, CONFIG.book, CONFIG.bounty];
  const names = ['counter', 'kettle', 'shed', 'workshop', 'den', 'hut', 'lectern', 'board'];
  const list = [['barn', 0, B.depth / 2, [5.6, 0.5]]];
  K.forEach((k, i) => {
    if (k.enabled) list.push([names[i], k.x, k.z + k.size[2] / 2, [k.size[0] * 0.62, 0.2]]);
  });
  if (CONFIG.shop.enabled) list.push(['keeper', CONFIG.shop.x, CONFIG.shop.z - 0.1, [0.5, 0.18]]);
  if (H.enabled) {
    const z = H.z - H.conveyorY0;
    list.push(['harvester', H.x, H.z + H.depth / 2, [2.5, 0.5]], ['beltBack', H.conveyorX, z, [0, 0], -0.02], ['beltFront', H.conveyorX, z, [0, 0], 0.04]);
  }
  const hd = CONFIG.pens.depth / 2;
  const fence = fixedCards([['fenceBack', 0, -hd], ['fenceFront', 0, hd]]);
  return { ranchCards: fixedCards(list), fence };
}

// Tools, marks and effects. A ring's or patch's matrix carries its radius.
function makeToolCards() {
  const up = (name, opt) => spriteGeometry(name, PLAIN, Object.assign({ shadow: [0, 0] }, opt));
  const tint = (name, opt) => spriteGeometry(name, FELT, Object.assign({ shadow: [0, 0] }, opt));
  const cells = (name, opt) => spriteGeometry(name, CELLS, Object.assign({ shadow: [0, 0] }, opt));
  return {
    cart: up('cart', { shadow: [0.7, 0.22] }),
    tell: cells('mark', { lift: 0.02 }),
    clamp: cells('clamp'),
    bin: cells('bin', { shadow: [0.7, 0.2] }),
    chamberWall: cells('crystal', { shadow: [0.7, 0.2] }),
    net: up('net', { lift: 0.02 }),
    netted: up('netted', { lift: 0.01 }),
    baitPortion: up('bait', { shadow: [0.4, 0.14] }),
    baitBit: up('crumb'),
    debrisPiece: tint('piece', { shadow: [0.25, 0.1] }),
    feedMark: tint('hungry', { lift: 0.02 }),
    gasShapes: ['gas0', 'gas1', 'gas2'].map((n) => tint(n, { at: [0, 2.6, 0], lift: 0.3 })),
    gasCloud: tint('cloud', { unit: 1.3, lift: 0.25 }),
    trailDot: spriteGeometry('dot', FLAT, { shadow: [0, 0] }),
    pit: spriteGeometry('crater', FLAT, { shadow: [0, 0], unit: 2.5 }),
    netRing: spriteGeometry('', RING, { shadow: [0, 0] }),
    patch: spriteGeometry('', PATCH, { shadow: [0, 0] }),
    mud: spriteGeometry('', PATCH, { shadow: [0, 0], unit: 1 / 2.2 }),
    chamberRoof: spriteGeometry('', PATCH, { shadow: [0, 0], unit: 2 }),
  };
}

const num = (n) => Number(n).toFixed(5);

export const spriteVertex = `
attribute vec4 cell;
attribute vec4 bigCell;
attribute vec4 anchor;
attribute vec4 info;
attribute vec2 shade;
attribute vec3 place;
uniform vec2 half_;
varying vec2 vAt;
varying float vShade;
varying float vKind;
varying float vDots;
varying vec3 vHi;
varying vec3 vBase;
varying vec3 vLow;
vec3 toHsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-6)), d / (q.x + 1e-6), q.x);
}
vec3 toRgb(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
}
void main() {
  mat4 m = modelMatrix;
  vec3 tint = vec3(1.0);
#ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
  tint = instanceColor;
#else
  if (info.y > 5.5) tint = vec3(0.88, 0.26, 0.45);
#endif
  vec3 o = m[3].xyz + place;
  float sx = length(m[0].xyz);
  float sy = length(m[1].xyz);
  vec3 up = sy > 0.0 ? m[1].xyz / sy : vec3(0.0, 1.0, 0.0);
  vec3 ahead = -m[2].xyz;
  bool big = bigCell.z > 0.0 && sy > ${num(S.bigFrom)};
  float k = big ? 1.0 / ${num(CONFIG.unicorn.bigScale)} : info.z;
  vec2 size = vec2(sx, sy) * k;
  float dir = mod(floor(atan(ahead.z, ahead.x) / 0.7853982 + 0.5) + 8.0, 8.0);
  vKind = info.y;
  vShade = position.z;
  vBase = vHi = vLow = tint;
  vDots = 0.0;
  if (info.y < 0.5 || info.y > 5.5) {
    vec3 c = mix(tint * 12.92, 1.055 * pow(max(tint, vec3(1e-4)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, tint));
    vec3 h = toHsv(c);
    float d = fract(0.6666667 - h.x + 0.5) - 0.5;
    vBase = c;
    vHi = toRgb(vec3(h.x, h.y * 0.6, min(1.0, h.z + 0.1)));
    vLow = toRgb(vec3(fract(h.x + sign(d) * min(abs(d), 0.0166667)), min(1.0, h.y * 1.3 + 0.05), max(0.0, h.z - 0.16)));
  }
  vec3 w;
  if (position.z < 0.5 && info.y > 5.5 && (info.y < 6.5 || info.y > 7.5)) {
    // A ring or patch: drawn per art pixel out to a little past its radius.
    vAt = (position.xy * 2.0 - 1.0) * 1.15;
    vDots = size.x * ${num(S.pixels)};
    w = vec3(o.x + vAt.x * size.x, o.y + ${num(S.shadowY)}, o.z + vAt.y * size.x);
  } else if (position.z > 0.5) {
    vAt = position.xy * 2.0 - 1.0;
    w = vec3(o.x + vAt.x * shade.x * sx * info.z + 0.08, ${num(S.shadowY)}, o.z + vAt.y * shade.y * sx * info.z);
  } else {
    vec4 c = big ? bigCell : cell;
    vec2 a = big ? anchor.zw : anchor.xy;
    float at = info.x < 1.5 ? 0.0 : dir;
    if (info.y > 1.5 && info.y < 2.5) at += floor(tint.r + 0.5) * 8.0;
    vec2 px = vec2(position.x * c.z - a.x, a.y - (1.0 - position.y) * c.w);
    if (info.y > 2.5 && info.y < 3.5) px += vec2(normalize(ahead.xz + vec2(1e-4)).x * ${num(S.hornOut)}, ${num(S.hornUp)});
    if (info.y > 4.5) at = floor(tint.r + 0.5);
    vAt = (c.xy + vec2(mod(at, info.x), floor(at / info.x)) * c.zw + vec2(position.x, 1.0 - position.y) * c.zw) / ${num(ATLAS_SIZE)};
    px *= size / ${num(S.pixels)};
    w = vec3(o.x + px.x + up.x * px.y, ${num(S.deck)} + (o.z - cameraPosition.z) * ${num(S.slope)} + info.w, o.z - o.y - px.y * max(up.y, 0.3));
    if (info.y > 6.5) w.y = ${num(S.shadowY)} - 0.02;
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  if (position.z < 0.5) gl_Position.xy = floor(gl_Position.xy * half_ + 0.5) / half_;
  if (sx * sy == 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`.replaceAll('half_', 'halfView');

export const spriteFragment = `
uniform sampler2D map;
uniform sampler2D map2;
varying vec2 vAt;
varying float vShade;
varying float vKind;
varying float vDots;
varying vec3 vHi;
varying vec3 vBase;
varying vec3 vLow;
void main() {
  if (vDots > 0.0) {
    vec2 q = floor(vAt * vDots) + 0.5;
    float far = length(q) - vDots;
    if (vKind < 6.5) {
      if (abs(far) > 2.0) discard;
      float turn = atan(q.y, q.x) / 6.2831853 * floor(vDots * 0.5 + 4.0);
      gl_FragColor = vec4(abs(far) > 1.2 ? vLow * 0.6 : fract(turn) < 0.5 ? vBase : vec3(1.0), 1.0);
      return;
    }
    far += sin(atan(q.y, q.x) * 7.0) * vDots * 0.03;
    if (far > 0.0) discard;
    // Stirred like toffee: one slow spiral in two close tones, and a lit lip.
    float stir = sin(atan(q.y, q.x) + length(q) * 0.09);
    vec3 c = stir > 0.35 ? mix(vBase, vLow, 0.45) : vBase;
    gl_FragColor = vec4(far > -2.0 ? vLow * 0.7 : far > -5.0 ? (q.x + q.y < 0.0 ? vHi : vLow) : c, 1.0);
    return;
  }
  if (vShade > 0.5) {
    if (dot(vAt, vAt) > 1.0) discard;
    gl_FragColor = vec4(${new THREE.Color(S.shadowColor).convertLinearToSRGB().toArray().map(num).join(', ')}, ${num(S.shadowStrength)});
    return;
  }
  vec4 t = vAt.x < 1.0 ? texture2D(map, vAt) : texture2D(map2, vAt - vec2(1.0, 0.0));
  if (t.a < 0.5) discard;
  if ((vKind < 0.5 || vKind > 6.5) && t.r > 0.99 && t.g < 0.01) t.rgb = t.b < 0.16 ? vHi : t.b < 0.47 ? vBase : t.b < 0.78 ? vLow : vBase * 0.45;
  else if (vKind > 0.5 && vKind < 1.5) t.rgb *= vBase;
  gl_FragColor = vec4(t.rgb, 1.0);
}`;
