import * as THREE from 'three';
import type { WorldBuilder } from './builder';

/**
 * Water that moves, in the shader of the plane that is already there (no new mesh, no draw call).
 *
 * The lakes, the canal and the cove were flat tinted planes: one mirror with no ripple, no edge, nothing to say it is
 * wet. This patches a MeshStandardMaterial so that, in world space:
 *  - the surface normal is a sum of drifting wave trains (a slow swell, a chop and a fine ripple that fades with distance
 *    so it never shimmers), so the sky, the sun and the neon break up on it the way they do on a real lake;
 *  - the water is paler and greener where it is shallow at the coping, with a soft breathing line of foam on the edge;
 *  - while a fountain show runs the lake is churned: the swell grows and white water boils along the lines of jets;
 *  - with rain (the weather system) every drop leaves a ring.
 * A `WaterHandle` lets the show drive the churn; the rest needs nothing.
 */

const shared = {
  uWtTime: { value: 0 },
  uWtRain: { value: 0 },
  uWtNight: { value: 0 },
};

/** The weather system's rain (0 .. 1): rings on every lake and pool. */
export function setWaterRain(rain: number): void {
  shared.uWtRain.value = rain;
}

export interface WaterOptions {
  /** The water's rectangle in world metres: x0, x1, z0, z1 (the coping is where the foam and the shallows are). */
  rect: [number, number, number, number];
  /** Wave height scale: 1 is a breezy lake, 0.4 a sheltered pool (default 1). */
  calm?: number;
  /** A drift in m/s (a canal's slow current). */
  flow?: [number, number];
  /** World x of each line of fountain jets (up to 4): white water boils along them while a show runs. */
  lines?: number[];
}

export interface WaterHandle {
  /** 0 .. 1: how hard a fountain show is working this lake. */
  setShow(k: number): void;
}

const PARS = /* glsl */ `
varying vec3 vWtWorld;
uniform float uWtTime, uWtRain, uWtNight, uWtShow, uWtCalm, uWtLineN;
uniform float uWtLines[4];
uniform vec2 uWtFlow;
uniform vec4 uWtRect;
float wtHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 wtHash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float wtNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(wtHash(i), wtHash(i + vec2(1.0, 0.0)), u.x), mix(wtHash(i + vec2(0.0, 1.0)), wtHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float wtFoam = 0.0;
float wtEdge = 0.0;
`;

// after #include <map_fragment>: shallows at the coping, foam, churn on the jet lines
const COLOR = /* glsl */ `
{
  vec2 p = vWtWorld.xz;
  float T = uWtTime;
  float ex = min(p.x - uWtRect.x, uWtRect.y - p.x);
  float ez = min(p.y - uWtRect.z, uWtRect.w - p.y);
  wtEdge = max(0.0, min(ex, ez));
  // paler, greener shallows toward the coping
  float shallow = 1.0 - smoothstep(0.0, 4.5, wtEdge);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.5, 1.35) + vec3(0.02, 0.05, 0.04), shallow * 0.6);
  // slow light and dark patches drifting over the surface (the swell catching the sky), so a calm lake still moves
  float lum = wtNoise(p * 0.9 + vec2(T * 0.22, -T * 0.15)) * 0.55 + wtNoise(p * 2.4 - vec2(T * 0.38, T * 0.27)) * 0.45;
  diffuseColor.rgb *= 0.86 + 0.3 * lum;
  // foam: a ragged white line that breathes in and out along the stone
  float fn = wtNoise(p * 3.5 + vec2(T * 0.12, 0.0)) * 0.6 + wtNoise(p * 9.0 - vec2(0.0, T * 0.18)) * 0.4;
  float breathe = 0.5 + 0.5 * sin(T * 0.7 + wtNoise(p * 0.5) * 6.283);
  wtFoam = smoothstep(0.28 + 0.4 * breathe, 0.0, wtEdge) * smoothstep(0.32, 0.72, fn) * 0.75;
  // white water boiling along the lines of jets while a show runs
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uWtLineN) break;
    float d = p.x - uWtLines[i];
    float boil = exp(-d * d * 0.16) * uWtShow;
    float bn = wtNoise(p * vec2(2.2, 1.4) + vec2(0.0, -T * 1.3));
    wtFoam += boil * smoothstep(0.38, 0.8, bn) * 0.7;
  }
  wtFoam = clamp(wtFoam, 0.0, 0.88);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.96, 0.98), wtFoam);
}
`;

// after #include <emissivemap_fragment>: sun glitter, tiny flashes that come and go (by day only; at night the lamps do it)
const GLITTER = /* glsl */ `
{
  vec2 gp = vWtWorld.xz * 2.6;
  vec2 cell = floor(gp);
  float on = step(0.955, wtHash(cell));
  float tw = pow(0.5 + 0.5 * sin(uWtTime * (2.0 + 3.0 * wtHash(cell + 1.0)) + wtHash(cell + 2.0) * 6.283), 8.0);
  float inCell = smoothstep(0.5, 0.0, length(fract(gp) - 0.5));
  float near = 1.0 - smoothstep(40.0, 150.0, length(vViewPosition));
  totalEmissiveRadiance += vec3(1.0, 0.95, 0.82) * on * tw * inCell * near * (1.0 - uWtNight) * (1.0 - wtFoam) * 0.9;
  // the lit city's glow in the water at a low angle (there is no mirror of the buildings; this is their haze on it), and
  // brighter where a wave leans toward the viewer, so it breaks into streaks with the ripple
  vec3 wv = normalize(vViewPosition);
  float fr = pow(1.0 - clamp(dot(wv, normal), 0.0, 1.0), 3.0);
  totalEmissiveRadiance += vec3(0.30, 0.17, 0.30) * fr * uWtNight * 0.55 * (1.0 - wtFoam);
}
`;

// after #include <roughnessmap_fragment>: foam is matte, and the glitter never gets sharper than a few pixels
const ROUGH = /* glsl */ `
roughnessFactor = mix(max(roughnessFactor, 0.1), 0.85, wtFoam);
`;

// after #include <metalnessmap_fragment>: foam is not a metal
const METAL = /* glsl */ `
metalnessFactor *= 1.0 - wtFoam;
`;

// after #include <normal_fragment_maps>: the waves (analytic slopes of a few travelling sines) and the raindrop rings
const NORMAL = /* glsl */ `
{
  vec2 p = vWtWorld.xz + uWtFlow * uWtTime;
  float T = uWtTime;
  float dist = length(vViewPosition);
  float fine = 1.0 - smoothstep(18.0, 70.0, dist);
  float mid = 1.0 - smoothstep(60.0, 220.0, dist);
  float amp = uWtCalm * (1.0 + uWtShow * 1.6 + uWtRain * 1.2);
  vec2 g = vec2(0.0);
  g += vec2(0.80, 0.60) * 0.016 * cos(dot(vec2(0.80, 0.60), p) * 0.55 + T * 0.55);
  g += vec2(-0.50, 0.87) * 0.018 * cos(dot(vec2(-0.50, 0.87), p) * 0.95 + T * 0.8 + 1.7);
  g += vec2(0.96, -0.28) * 0.026 * mid * cos(dot(vec2(0.96, -0.28), p) * 1.9 + T * 1.25 + 0.6);
  g += vec2(-0.30, -0.95) * 0.030 * mid * cos(dot(vec2(-0.30, -0.95), p) * 3.1 + T * 1.7 + 2.9);
  g += vec2(0.62, -0.78) * 0.034 * fine * cos(dot(vec2(0.62, -0.78), p) * 5.3 + T * 2.3 + 0.2);
  g += vec2(-0.90, 0.43) * 0.030 * fine * cos(dot(vec2(-0.90, 0.43), p) * 8.7 + T * 3.0 + 4.1);
  g *= amp;
  // raindrops: a ring spreading from a random point in each cell, fading as it goes
  if (uWtRain > 0.02) {
    vec2 rp = vWtWorld.xz * 1.6;
    vec2 rc = floor(rp);
    for (int k = 0; k < 2; k++) {
      vec2 cell = rc + vec2(float(k), 0.0);
      vec2 ctr = wtHash2(cell);
      float ph = fract(T * (0.8 + 0.5 * wtHash(cell + 3.0)) + wtHash(cell + 1.0));
      vec2 dv = rp - cell - ctr;
      float rr = length(dv);
      float ring = sin((rr - ph * 0.5) * 40.0) * (1.0 - ph) * smoothstep(0.5, 0.0, rr) * step(rr, ph * 0.5 + 0.03);
      g += normalize(dv + 0.0001) * ring * 0.06 * uWtRain * step(0.35, wtHash(cell + 7.0)) * fine;
    }
  }
  vec3 wn = mat3(viewMatrix) * vec3(-g.x, 0.0, -g.y);
  normal = normalize(normal + wn * (1.0 - wtFoam * 0.7));
}
`;

let ticking = false;

/**
 * Give a flat water material (a MeshStandardMaterial on a plane or a disc, up is +y) the surface above. Returns a handle
 * for a fountain show to drive the churn.
 */
export function addWater(b: WorldBuilder, mat: THREE.MeshStandardMaterial, opts: WaterOptions): WaterHandle {
  const own = {
    uWtShow: { value: 0 },
    uWtCalm: { value: opts.calm ?? 1 },
    uWtFlow: { value: new THREE.Vector2(...(opts.flow ?? [0, 0])) },
    uWtRect: { value: new THREE.Vector4(...opts.rect) },
    uWtLineN: { value: Math.min(4, opts.lines?.length ?? 0) },
    uWtLines: { value: Array.from({ length: 4 }, (_, i) => (opts.lines ?? [])[i] ?? 0) },
  };
  if (!ticking) {
    ticking = true;
    b.every((_dt, t, night) => {
      shared.uWtTime.value = t;
      shared.uWtNight.value = night;
    });
  }
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    prev.call(mat, shader, renderer);
    Object.assign(shader.uniforms, shared, own);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWtWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tvWtWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${COLOR}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
${GLITTER}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${ROUGH}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${METAL}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${NORMAL}`);
  };
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}|water-surface-2`;
  mat.needsUpdate = true;
  return {
    setShow: (k) => {
      own.uWtShow.value = k;
    },
  };
}
