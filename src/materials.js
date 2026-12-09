// ===== MATERIALS =====
// The only module allowed to create materials (perf skill section 0).
// One feature set for every material: Lambert, vertex colours, front side, no map.
// Plain meshes share one program; instanced props share one more.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';

const tmpColor = new THREE.Color();

export function makeMaterials() {
  return Object.freeze({
    // Ground, barn and player: colours baked into vertices.
    solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
    // Instanced props: vertex colour times instance colour.
    prop: new THREE.MeshLambertMaterial({ vertexColors: true }),
  });
}

// Paints a whole geometry one colour through its colour attribute.
export function paint(geo, hex) {
  tmpColor.set(hex);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = tmpColor.r;
    arr[i * 3 + 1] = tmpColor.g;
    arr[i * 3 + 2] = tmpColor.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

// Moves a geometry and drops attributes the shared feature set does not use.
function place(geo, x, y, z) {
  geo.translate(x, y, z);
  geo.deleteAttribute('uv');
  return geo;
}

// Box-and-shape prop and character geometry, built once at load.
export function makeGeometries() {
  const C = CONFIG.colors;
  // Instanced parts are painted white; each instance's colour gives the candy colour.
  const lollipopStick = paint(place(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 6), 0, 1.2, 0), '#ffffff');
  const lollipopCandy = paint(place(new THREE.CylinderGeometry(1.0, 1.0, 0.35, 12), 0, 2.6, 0), '#ffffff');
  const gumdrop = paint(place(new THREE.SphereGeometry(0.95, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, 0), '#ffffff');
  const stalk = paint(place(new THREE.CapsuleGeometry(0.45, 1.6, 3, 8), 0, 1.25, 0), '#ffffff');
  const mud = paint(place(new THREE.CylinderGeometry(2.2, 2.2, 0.04, 14), 0, 0.02, 0), '#ffffff');
  // Unicorn: body, head and horn toward -Z (forward), tinted per instance.
  const unicorn = mergeGeometries([
    paint(place(new THREE.BoxGeometry(0.8, 0.8, 1.3), 0, 0.7, 0), '#ffffff'),
    paint(place(new THREE.BoxGeometry(0.55, 0.55, 0.55), 0, 1.15, -0.8), '#ffffff'),
    paint(place(new THREE.ConeGeometry(0.1, 0.4, 6).rotateX(-Math.PI / 2), 0, 1.3, -1.2), '#ffffff'),
  ]);
  // Grown horn (4b.1): a bigger cone over the unicorn's own horn, same local frame as the body.
  // Also the flying horn chip. Tinted per instance.
  const grownHorn = paint(place(new THREE.ConeGeometry(0.17, 0.75, 6).rotateX(-Math.PI / 2), 0, 1.38, -1.35), '#ffffff');
  // Crop sprout (4c.1): wild patches and plot crops, a unit five-sided cone scaled per instance.
  const sprout = paint(place(new THREE.ConeGeometry(1, 1, 5), 0, 0.5, 0), '#ffffff');
  const tell = paint(place(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 4), 0, 0, 0), '#ffffff');
  const netRing = paint(place(new THREE.TorusGeometry(1.0, 0.12, 4, 16).rotateX(Math.PI / 2), 0, 0, 0), '#ffffff');
  const trailDot = paint(place(new THREE.CylinderGeometry(CONFIG.trail.size, CONFIG.trail.size, 0.02, 6), 0, 0, 0), '#ffffff');
  const net = paint(place(new THREE.BoxGeometry(0.6, 0.15, 0.6), 0, 0, 0), '#ffffff');
  const S = CONFIG.cart.size;
  const cart = paint(place(new THREE.BoxGeometry(S, S * 0.6, S * 1.2), 0, S * 0.3, 0), CONFIG.colors.cart);
  const player = mergeGeometries([
    paint(place(new THREE.CylinderGeometry(0.45, 0.45, 1.3, 12), 0, 0.65, 0), C.player),
    paint(place(new THREE.BoxGeometry(0.3, 0.3, 0.5), 0, 1.0, -0.5), C.playerNose),
  ]);
  const B = CONFIG.barn;
  const barn = mergeGeometries([
    paint(place(new THREE.BoxGeometry(B.width, B.height, B.depth), 0, B.height / 2, 0), C.barn),
    paint(place(new THREE.BoxGeometry(B.width + 1, 0.4, B.depth + 1), 0, B.height + 0.2, 0), C.barnRoof),
  ]);
  // Crystal chamber parts (5a.1): a unit wall box scaled per instance (long axis x) and a unit roof disc.
  const CV = CONFIG.caverns;
  const chamberWall = paint(place(new THREE.BoxGeometry(1, CV.wallHeight, 1), 0, CV.wallHeight / 2, 0), '#ffffff');
  const chamberRoof = paint(place(new THREE.CylinderGeometry(0.5, 0.5, CV.roofThick, 16), 0, 0, 0), '#ffffff');
  // Elder Mega-Unicorn (5b.2, placeholder): the unicorn's parts, body bone-white, horn gold (scaled per instance); a unit crater disc.
  const elder = mergeGeometries([
    paint(place(new THREE.BoxGeometry(0.8, 0.8, 1.3), 0, 0.7, 0), C.elder),
    paint(place(new THREE.BoxGeometry(0.55, 0.55, 0.55), 0, 1.15, -0.8), C.elder),
    paint(place(new THREE.ConeGeometry(0.1, 0.4, 6).rotateX(-Math.PI / 2), 0, 1.3, -1.2), C.elderHorn),
  ]);
  const pit = paint(place(new THREE.CylinderGeometry(1, 1, 0.04, 20), 0, 0.02, 0), '#ffffff');
  return { elder, pit, chamberWall, chamberRoof, lollipopStick, lollipopCandy, gumdrop, stalk, mud, player, barn, unicorn, grownHorn, sprout, tell, netRing, trailDot, net, cart, ...makeToolGeometries(), ...makeYardGeometries() };
}

// Batch 2b: clamp, bait, gas tells and cloud, pickup post. White parts take an instance colour.
function makeToolGeometries() {
  const clamp = mergeGeometries([
    paint(place(new THREE.BoxGeometry(0.14, 0.5, 0.14), -0.3, 0.25, 0), '#ffffff'),
    paint(place(new THREE.BoxGeometry(0.14, 0.5, 0.14), 0.3, 0.25, 0), '#ffffff'),
    paint(place(new THREE.BoxGeometry(0.74, 0.14, 0.14), 0, 0.5, 0), '#ffffff'),
    paint(place(new THREE.BoxGeometry(0.9, 0.06, 0.5), 0, 0.03, 0), '#ffffff'),
  ]);
  const baitPortion = paint(place(new THREE.SphereGeometry(0.45, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, 0), '#ffffff');
  const baitBit = paint(place(new THREE.BoxGeometry(0.28, 0.2, 0.28), 0, 0.1, 0), '#ffffff');
  // Gas tell centre shapes, one per effect, so the effect is not told by colour alone:
  // launch = triangle, smear = round, reverse = square.
  // They float above the target point so the player standing on it never hides them.
  const gasShapes = [3, 16, 4].map((seg) => paint(place(new THREE.CylinderGeometry(0.9, 0.9, 0.06, seg), 0, 2.6, 0), '#ffffff'));
  const gasCloud = paint(place(new THREE.SphereGeometry(1, 10, 6), 0, 0.6, 0), '#ffffff');
  // Pad shows the refill radius from above; pole and cap mark the post itself.
  const post = mergeGeometries([
    paint(place(new THREE.CylinderGeometry(CONFIG.posts.radius, CONFIG.posts.radius, 0.03, 24), 0, 0.015, 0), CONFIG.colors.postPad),
    paint(place(new THREE.CylinderGeometry(0.25, 0.25, 3, 8), 0, 1.5, 0), '#ffffff'),
    paint(place(new THREE.BoxGeometry(1.2, 0.3, 1.2), 0, 3.0, 0), CONFIG.colors.post),
  ]);
  return { clamp, baitPortion, baitBit, gasShapes, gasCloud, post };
}

// Batch 3a: one pen fence (centred on the origin, gap on the south side for the gate),
// the harvester with its raised conveyor (at its world position) and a debris piece.
function makeYardGeometries() {
  const C = CONFIG.colors;
  const P = CONFIG.pens;
  const hw = P.width / 2;
  const hd = P.depth / 2;
  const parts = [];
  for (const [x, z] of [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd], [0, -hd], [-hw, 0], [hw, 0], [-0.8, hd], [0.8, hd]]) {
    parts.push(paint(place(new THREE.CylinderGeometry(0.12, 0.12, P.fence, 6), x, P.fence / 2, z), C.fence));
  }
  for (const y of [P.fence * 0.45, P.fence * 0.9]) {
    parts.push(paint(place(new THREE.BoxGeometry(P.width, 0.1, 0.1), 0, y, -hd), C.fenceRail));
    parts.push(paint(place(new THREE.BoxGeometry(0.1, 0.1, P.depth), -hw, y, 0), C.fenceRail));
    parts.push(paint(place(new THREE.BoxGeometry(0.1, 0.1, P.depth), hw, y, 0), C.fenceRail));
    parts.push(paint(place(new THREE.BoxGeometry(hw - 0.8, 0.1, 0.1), -(hw + 0.8) / 2, y, hd), C.fenceRail));
    parts.push(paint(place(new THREE.BoxGeometry(hw - 0.8, 0.1, 0.1), (hw + 0.8) / 2, y, hd), C.fenceRail));
  }
  const fence = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  const debrisPiece = paint(place(new THREE.BoxGeometry(CONFIG.debris.size, CONFIG.debris.size, CONFIG.debris.size), 0, CONFIG.debris.size / 2, 0), '#ffffff');
  // Unit box standing on the ground: the feed bin and the hungry markers (3b.1), scaled per instance.
  const feedMark = paint(place(new THREE.BoxGeometry(1, 1, 1), 0, 0.5, 0), '#ffffff');
  return { fence, harvester: makeHarvesterGeometry(), debrisPiece, feedMark };
}

function makeHarvesterGeometry() {
  const C = CONFIG.colors;
  const H = CONFIG.harvester;
  const west = H.x - H.width / 2;
  const len = west - H.conveyorX;
  const rise = H.conveyorY1 - H.conveyorY0;
  const tilt = Math.atan2(rise, len);
  const parts = [
    paint(place(new THREE.BoxGeometry(H.width, H.height, H.depth), H.x, H.height / 2, H.z), C.harvester),
    paint(place(new THREE.SphereGeometry(H.width * 0.42, 12, 8), H.x, H.height + 0.6, H.z), C.dome),
    paint(place(new THREE.BoxGeometry(0.2, 1.8, 1.8), west - 0.05, H.conveyorY1 + 0.7, H.z), C.mouth),
    paint(place(new THREE.BoxGeometry(0.2, 0.5, 0.5), west - 0.05, H.height - 1.1, H.z - 0.9), C.mouth),
    paint(place(new THREE.BoxGeometry(0.2, 0.5, 0.5), west - 0.05, H.height - 1.1, H.z + 0.9), C.mouth),
    paint(place(new THREE.BoxGeometry(1.6, 0.25, 1.4).rotateZ(-0.5), H.x + H.width / 2 + 0.6, 1.0, H.z), C.chute),
    paint(place(new THREE.BoxGeometry(len, 0.15, H.conveyorWidth).rotateZ(tilt), H.conveyorX + len / 2, (H.conveyorY0 + H.conveyorY1) / 2 - 0.1, H.z), C.conveyor),
  ];
  for (let i = 0; i < 4; i++) {
    const y = H.height * (0.2 + i * 0.2);
    parts.push(paint(place(new THREE.BoxGeometry(H.width + 0.04, 0.25, H.depth + 0.04), H.x, y, H.z), C.harvesterStripe));
  }
  for (const f of [0.15, 0.55, 0.9]) {
    const h = H.conveyorY0 + rise * f;
    parts.push(paint(place(new THREE.BoxGeometry(0.15, h, 0.15), H.conveyorX + len * f, h / 2, H.z), C.conveyor));
  }
  const geo = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  return geo;
}
