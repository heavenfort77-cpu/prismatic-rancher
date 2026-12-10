// ===== GROUND =====
// The land (art pass, G2): one flat card that follows the camera, painted by the graphics chip one
// art pixel at a time, so it sits on the same pixel grid as the sprites. Colours: CONFIG.land.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const L = CONFIG.land;
const W = CONFIG.world;
const R = CONFIG.race;
const C = CONFIG.crops;
const hex = (h) => {
  const c = new THREE.Color(h).convertLinearToSRGB();
  return `vec3(${c.r.toFixed(5)}, ${c.g.toFixed(5)}, ${c.b.toFixed(5)})`;
};
const num = (n) => Number(n).toFixed(5);
const two = (pair) => `${hex(pair[0])}, ${hex(pair[1])}`;

// The yard's rectangle: x0, z0, x1, z1.
export const groundUniforms = {
  yard: { value: new THREE.Vector4(0, 0, 0, 0) },
  // 1 once the racecourse is bought; plots of soil owned.
  course: { value: 0 },
  plots: { value: 0 },
};

let card = null;

export function makeGround(scene, mats) {
  const g = new THREE.PlaneGeometry(L.size, L.size).rotateX(-Math.PI / 2);
  card = new THREE.Mesh(g, mats.land);
  scene.add(card);
}

export function setYardGround(x0, z0, x1, z1) {
  groundUniforms.yard.value.set(x0 - L.yardPad, z0 - L.yardPad, x1 + L.yardPad, z1 + L.yardPad);
}

export function setCourseGround(on) {
  groundUniforms.course.value = on ? 1 : 0;
}

export function setPlotGround(n) {
  groundUniforms.plots.value = n;
}

// HOT
export function drawGround(x, z) {
  if (card.position.x === x && card.position.z === z) return;
  card.position.set(x, 0, z);
  card.updateMatrixWorld();
}

export const groundVertex = `
varying vec2 vAt;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vAt = w.xz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const ringEdge = (r) => `
  e = d - ${num(r)} - abs(sin(a * ${num(Math.round((r * 2) / L.scallop))})) * 0.8;`;

export const groundFragment = `
uniform vec4 yard;
uniform float course;
uniform float plots;
varying vec2 vAt;
float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
vec3 pick(vec3 a, vec3 b, float s, float t) { return s > t ? a : b; }
// Metres outside the racecourse's centre line.
float offTrack(vec2 p) {
  vec2 t = p - vec2(${num(R.x)}, ${num(R.z)});
  t.x = max(abs(t.x) - ${num(R.straight / 2)}, 0.0);
  return length(t) - ${num(R.radius)};
}
void main() {
  // The art pixel this screen pixel is in.
  vec2 q = floor(vAt * ${num(CONFIG.sprites.pixels)});
  vec2 p = q / ${num(CONFIG.sprites.pixels)};
  float d = length(p);
  float a = atan(p.y, p.x);
  float e;
  float line = ${num(L.icingWide)};
  float h = hash(q + 7000.0);
  float h2 = hash(floor(q / vec2(2.0, 1.0)) + 9000.0);
  // Frosting Meadows.
  vec3 c = pick(${two(L.meadow)}, sin(p.x * 1.08 + sin(p.y * 0.84) * 2.4), 0.2);
  if (h2 < ${num(L.sprinkleShare)}) {
    float k = fract(h2 * 9000.0);
    c = k < 0.25 ? ${hex(L.sprinkles[0])} : k < 0.5 ? ${hex(L.sprinkles[1])} : k < 0.75 ? ${hex(L.sprinkles[2])} : ${hex(L.sprinkles[3])};
  }
  vec3 icing = ${hex(L.icing)};
  // Syrup Bog.
  ${ringEdge(W.meadowRadius)}
  if (e > 0.0) {
    c = pick(${two(L.bog)}, sin(p.x * 0.7 + cos(p.y * 0.9) * 2.0), 0.0);
    if (h < 0.004) c *= 0.9;
    if (e < line) c = icing;
  }
  // Rock-Candy Caverns: straight facets.
  ${ringEdge(W.bogRadius)}
  if (e > 0.0) {
    c = pick(${two(L.caverns)}, abs(fract((p.x + p.y * 0.6) * 0.11) - 0.5) + abs(fract((p.x * 0.5 - p.y) * 0.09) - 0.5), 0.5);
    if (h < 0.003) c = vec3(1.0);
    if (e < line) c = icing;
  }
  // Cake Volcano: cake and caramel running round the ring.
  ${ringEdge(W.cavernRadius)}
  if (e > 0.0) {
    c = pick(${two(L.volcano)}, sin(p.x * 0.6 + sin(p.y * 0.5) * 2.0), 0.1);
    if (h < 0.006) c *= 0.8;
    float s = sin(d * 0.45 + sin(a * 7.0) * 1.6);
    if (s > 0.965) c = ${hex(L.caramel)};
    if (e < line) c = icing;
  }
  ${ringEdge(W.volcanoRadius)}
  if (e > 0.0) c = e < line ? icing : ${hex(L.edge)};
  // The ranch yard, a biscuit with a scalloped icing edge.
  vec2 far = max(yard.xy - p, p - yard.zw);
  float along = far.x > far.y ? p.y : p.x;
  float y = max(far.x, far.y) - abs(sin(along * ${num(Math.PI / L.scallop)})) * 0.5;
  if (y < 0.0) {
    c = pick(${two(L.yard)}, sin(p.x * 0.72 + sin(p.y * 1.2) * 1.8), 0.0);
    if (h < 0.004) c = ${hex(L.crumb)};
    if (y > -line) c = icing;
  }
  // Plots of soil, west of the barn.
  float k = floor((${num(C.plotX)} - p.x) / ${num(C.plotSpacing)} + 0.5);
  vec2 s = abs(p - vec2(${num(C.plotX)} - k * ${num(C.plotSpacing)}, ${num(C.plotZ)}));
  if (k >= 0.0 && k < plots && max(s.x, s.y) < ${num(C.plotSize / 2)}) {
    c = mod(q.y, 12.0) < 6.0 ? ${hex(L.soil[0])} : ${hex(L.soil[1])};
    if (h < 0.02) c *= 0.85;
    if (max(s.x, s.y) > ${num(C.plotSize / 2 - 0.1)}) c = ${hex(L.soil[2])};
  }
  if (course > 0.5) {
    float off = abs(offTrack(p));
    if (off < ${num(R.width / 2)}) {
      c = pick(${two(L.track)}, sin(off * 5.0 + sin(p.x * 0.4) * 0.6), 0.0);
      if (h2 < 0.004) c = ${hex(L.track[2])};
      vec2 line = p - vec2(${num(R.x)}, ${num(R.z - R.radius)});
      if (abs(line.x) < 0.25 && abs(line.y) < ${num(R.width / 2)}) c = mod(floor(q.x / 4.0) + floor(q.y / 4.0), 2.0) < 1.0 ? vec3(1.0) : ${hex(L.chequer)};
    } else if (off < ${num(R.width / 2 + 0.13)}) c = icing;
    // The candy rail: a rope seen a little up the screen from the foot of its posts.
    float rail = abs(abs(offTrack(p + vec2(0.0, 0.42))) - ${num(R.width / 2 + 0.3)});
    if (rail < 0.1) c = rail > 0.065 ? ${hex(L.rail[2])} : mod(q.x + q.y, 8.0) < 4.0 ? ${hex(L.rail[0])} : ${hex(L.rail[1])};
  }
  gl_FragColor = vec4(c, 1.0);
}`;
