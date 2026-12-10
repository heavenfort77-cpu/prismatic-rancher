// ===== MATERIALS =====
// The only module allowed to create materials (perf skill section 0): the sprites and the land,
// each one program (the sprites a second one for their instanced meshes).
import * as THREE from 'three';
import { groundUniforms, groundVertex, groundFragment } from './ground.js';
import { makeSpriteGeometries, spriteUniforms, spriteVertex, spriteFragment } from './sprites.js';

export function makeMaterials() {
  return Object.freeze({
    // Pixel sprites (art pass, G1 to G3): two sheets; the soft shadow is the only see-through part.
    sprite: new THREE.ShaderMaterial({ uniforms: spriteUniforms, vertexShader: spriteVertex, fragmentShader: spriteFragment, transparent: true, side: THREE.DoubleSide }),
    // The land (art pass, G2): one card under the view, painted per art pixel (ground.js).
    land: new THREE.ShaderMaterial({ uniforms: groundUniforms, vertexShader: groundVertex, fragmentShader: groundFragment }),
  });
}

// Every sprite card, built once at load.
export function makeGeometries() {
  return makeSpriteGeometries();
}
