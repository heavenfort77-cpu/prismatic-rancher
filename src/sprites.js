// ===== SPRITES =====
// The approved pixel sprites (art pass, batch G1): one sheet (atlas.js), one material. A sprite is
// a flat card that always stands up the screen. It takes the matrix its box had: the place, the
// way it faces (one of eight drawn directions), its size, its tilt and its lift. Cards stack by
// how far down the screen their feet are, above every box still left in the world.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { ATLAS_PNG, ATLAS_SIZE, FRAMES } from './atlas.js';

const S = CONFIG.sprites;
// Card kinds: 0 the unicorn's felt takes the instance colour, 1 the whole sprite is tinted by it,
// 2 the instance colour's red is the row of eight directions, 3 the grown horn, 4 drawn as it is,
// 5 the instance colour's red is the cell. A sprite drawn once (one column) does not turn.
export const FELT = 0;
export const TINT = 1;
export const ROWS = 2;
export const HORN = 3;
export const PLAIN = 4;
export const CELLS = 5;

let ready = false;
let failed = null;
const uniforms = {
  map: { value: null },
  // Half the drawing buffer, in pixels: corners land on whole pixels.
  halfView: { value: new THREE.Vector2(1, 1) },
};

export const spriteUniforms = uniforms;

// True once the sheet is decoded; throws when it cannot be.
export function spritesReady() {
  if (failed) throw failed;
  return ready;
}

export function loadSprites() {
  const img = new Image();
  const tex = new THREE.Texture(img);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.flipY = false;
  tex.colorSpace = THREE.NoColorSpace;
  uniforms.map.value = tex;
  img.onload = () => {
    tex.needsUpdate = true;
    ready = true;
  };
  img.onerror = () => { failed = new Error('The sprite sheet did not load'); };
  img.src = ATLAS_PNG;
}

export function setSpriteView(w, h) {
  uniforms.halfView.value.set(w / 2, h / 2);
}

// Turns a worker's card the way it just walked; a stop or a jump (NaN) keeps the way it faced.
// HOT
export function faceWay(mesh, dx, dz) {
  if (dx * dx + dz * dz > 1e-6) mesh.rotation.y = Math.atan2(-dx, -dz);
}

// A card for one sprite: the shadow quad, then the sprite quad. big: the same sprite drawn larger,
// used past S.bigFrom times size. unit: the size its matrix carries that means life size.
export function spriteGeometry(name, kind, { big = '', unit = 1, shadow = [0.6, 0.22], lift = 0 } = {}) {
  const f = FRAMES[name];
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
  };
}

const num = (n) => Number(n).toFixed(5);

export const spriteVertex = `
attribute vec4 cell;
attribute vec4 bigCell;
attribute vec4 anchor;
attribute vec4 info;
attribute vec2 shade;
uniform vec2 half_;
varying vec2 vAt;
varying float vShade;
varying float vKind;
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
#endif
  vec3 o = m[3].xyz;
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
  if (info.y < 0.5) {
    vec3 c = mix(tint * 12.92, 1.055 * pow(max(tint, vec3(1e-4)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, tint));
    vec3 h = toHsv(c);
    float d = fract(0.6666667 - h.x + 0.5) - 0.5;
    vBase = c;
    vHi = toRgb(vec3(h.x, h.y * 0.6, min(1.0, h.z + 0.1)));
    vLow = toRgb(vec3(fract(h.x + sign(d) * min(abs(d), 0.0166667)), min(1.0, h.y * 1.3 + 0.05), max(0.0, h.z - 0.16)));
  }
  vec3 w;
  if (position.z > 0.5) {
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
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  if (position.z < 0.5) gl_Position.xy = floor(gl_Position.xy * half_ + 0.5) / half_;
  if (sx * sy == 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`.replaceAll('half_', 'halfView');

export const spriteFragment = `
uniform sampler2D map;
varying vec2 vAt;
varying float vShade;
varying float vKind;
varying vec3 vHi;
varying vec3 vBase;
varying vec3 vLow;
void main() {
  if (vShade > 0.5) {
    if (dot(vAt, vAt) > 1.0) discard;
    gl_FragColor = vec4(${new THREE.Color(S.shadowColor).convertLinearToSRGB().toArray().map(num).join(', ')}, ${num(S.shadowStrength)});
    return;
  }
  vec4 t = texture2D(map, vAt);
  if (t.a < 0.5) discard;
  if (vKind < 0.5 && t.r > 0.99 && t.g < 0.01) t.rgb = t.b < 0.16 ? vHi : t.b < 0.47 ? vBase : t.b < 0.78 ? vLow : vBase * 0.45;
  else if (vKind > 0.5 && vKind < 1.5) t.rgb *= vBase;
  gl_FragColor = vec4(t.rgb, 1.0);
}`;
