import * as THREE from 'three';

/**
 * Rain on the cars: wet paint, and splashes on the panels that face the sky.
 *
 * It lives in the paint's own shader (no mesh, no draw call): in the car's own space, so the drops ride with the car instead of
 * sliding across it, rings spread from random spots on the roof, the bonnet and the boot (a bright crown, then a widening ring),
 * and after the rain beads of water stay on the paint while it dries. The paint also goes a shade darker and glossier when wet.
 * Far away a pixel is wider than a drop, so the drops fade out and only the wet look is left.
 */
const car = {
  uCrRain: { value: 0 },
  uCrWet: { value: 0 },
  uCrTime: { value: 0 },
};

const PARS = /* glsl */ `
uniform float uCrRain; uniform float uCrWet; uniform float uCrTime;
varying vec3 vCrP; varying vec3 vCrN;
float crHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// x: a splash here (crown + ring), y: a bead of water that stays
vec2 crDrops(vec2 p) {
  const float CELL = 0.3;
  vec2 q = p / CELL;
  vec2 id = mod(floor(q), 331.0);                          // the pattern repeats every ~100 m: keeps the hash precise far from the origin
  vec2 f = fract(q) - 0.5;
  float h1 = crHash(id); float h2 = crHash(id + 7.31); float h3 = crHash(id + 19.7); float h4 = crHash(id + 3.9);
  vec2 c = (vec2(h1, h2) - 0.5) * 0.36;
  float ph = fract(uCrTime * (0.55 + 0.6 * h3) + h4);
  float live = step(h3, uCrRain);                         // lighter rain: fewer spots splash
  float dist = length(f - c);
  float ring = smoothstep(0.07, 0.0, abs(dist - ph * 0.46)) * pow(1.0 - ph, 1.8);
  float crown = smoothstep(0.17, 0.0, dist) * pow(1.0 - ph, 3.0) * 1.6;
  vec2 c2 = (vec2(h2, h3) - 0.5) * 0.5;
  float bead = smoothstep(0.1 + 0.05 * h1, 0.045, length(f - c2)) * step(0.66, h4);
  return vec2((ring + crown) * live, bead);
}`;

/** Make a car paint wet in the rain (call once per paint material; the cached colours are shared, so it is idempotent). */
export function rainOnPaint<T extends THREE.MeshStandardMaterial>(mat: T): T {
  if (mat.userData.carRain) return mat;
  mat.userData.carRain = true;
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    prev.call(mat, shader, renderer);
    Object.assign(shader.uniforms, car);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCrP; varying vec3 vCrN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvCrP = position; vCrN = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  float crUp = 0.0; vec2 crD = vec2(0.0);
  if (uCrWet > 0.01) {
    crUp = smoothstep(0.55, 0.9, normalize(vCrN).y);
    float crPx = length(fwidth(vCrP.xz)) / 0.3;                       // cells per pixel: past ~0.2 the drops are finer than a pixel
    float crAA = 1.0 - smoothstep(0.05, 0.2, crPx);
    crD = crDrops(vCrP.xz) * crAA * crUp;
    diffuseColor.rgb *= 1.0 - 0.16 * uCrWet;                           // wet paint is a shade darker
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.97), clamp(crD.x * 0.62 * uCrRain + crD.y * 0.2 * uCrWet, 0.0, 0.9));
  }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, 0.1, clamp(uCrWet * (0.55 + 0.3 * crUp) + crD.y * 0.4, 0.0, 0.85));`
      );
  };
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}|car-rain-1`;
  mat.needsUpdate = true;
  return mat;
}

/** Once a frame: how wet the world is (0..1), how hard it rains now (0..1) and the game clock (the splashes run on it). */
export function setCarRain(wet: number, rain: number, t: number): void {
  car.uCrWet.value = wet;
  car.uCrRain.value = rain;
  car.uCrTime.value = t;
}
