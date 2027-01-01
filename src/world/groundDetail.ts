import * as THREE from 'three';

/**
 * Ground detail in the shader: worn asphalt, pavers that are not all the same, and wet streets.
 *
 * The Boulevard's asphalt is one 1024 px texture tiled every 64 m (16 px per metre: soft up close, and the same
 * patches and cracks every 210 feet), the plaza pavers one 6 m texture across the whole corridor. Instead of bigger
 * textures this adds, in the material's own fragment shader and keyed to WORLD position (so it is the same wherever
 * a surface is drawn and costs no draw call):
 *  - macro variation: slow tonal drift over ~25 m and ~6 m, the thing that breaks a repeat;
 *  - micro detail: aggregate grain at the scale of a pebble, with a bump, fading out with distance on its own (mip
 *    filtering) so it never shimmers;
 *  - asphalt wear: fine cracks that cluster in worn areas, repair patches with a sealed edge, oil spots (glossier);
 *  - pavers: every slab its own shade, the odd stained, chipped or gum-spotted one, the joints dirtier;
 *  - bare desert (a program of its own): pale crust and darker soil in drifts, dry weeds, stones that lie loose on it;
 *  - weather: with rain the surface darkens and its roughness drops, puddles collect in the low spots and take rain
 *    ripples, and the existing neon sheen (streetGlow.ts reads the roughness) turns the street into a mirror.
 * All of it is switched on a few uniforms shared by every surface (`ground`), driven by the weather system.
 */

/** Shared by every material that uses the detail; vegasWorld updates it each frame. */
export const ground = {
  uGdTime: { value: 0 },
  uGdWet: { value: 0 },
  uGdRain: { value: 0 },
  /** 1 = full detail (grain, cracks, bump); 0 = only the slow tonal drift (the Low graphics tier). */
  uGdLod: { value: 1 },
  uGdNoise: { value: null as THREE.Texture | null },
};

let noiseTex: THREE.DataTexture | null = null;

/** A 256 x 256 tileable value-noise texture: R and G are fBm at two scales, B a ridged crack field, A a fine grain. */
function makeNoise(): THREE.DataTexture {
  if (noiseTex) return noiseTex;
  const N = 256;
  const lattice = (seed: number, cells: number) => {
    // Random values on a cells x cells lattice that wraps, so the result tiles.
    const v = new Float32Array(cells * cells);
    let s = seed >>> 0 || 1;
    for (let i = 0; i < v.length; i++) {
      s ^= s << 13;
      s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5;
      s >>>= 0;
      v[i] = s / 4294967296;
    }
    return (x: number, y: number) => {
      const fx = x * cells;
      const fy = y * cells;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;
      const ux = tx * tx * (3 - 2 * tx);
      const uy = ty * ty * (3 - 2 * ty);
      const at = (i: number, j: number) => v[(((j % cells) + cells) % cells) * cells + (((i % cells) + cells) % cells)];
      const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * ux;
      const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * ux;
      return a + (b - a) * uy;
    };
  };
  const fbm = (seed: number, base: number, oct: number) => {
    const fs = Array.from({ length: oct }, (_, i) => lattice(seed + i * 977, base << i));
    return (x: number, y: number) => {
      let sum = 0;
      let amp = 0.5;
      let norm = 0;
      for (let i = 0; i < oct; i++) {
        sum += fs[i](x, y) * amp;
        norm += amp;
        amp *= 0.5;
      }
      return sum / norm;
    };
  };
  const f1 = fbm(11, 4, 5);
  const f2 = fbm(23, 8, 4);
  const f3 = fbm(37, 6, 4);
  const grain = lattice(53, 128);
  const data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = i / N;
      const y = j / N;
      const o = (j * N + i) * 4;
      data[o] = Math.round(f1(x, y) * 255);
      data[o + 1] = Math.round(f2(x, y) * 255);
      // ridged: thin bright lines where the noise crosses 0.5 (cracks, once thresholded in the shader)
      data[o + 2] = Math.round((1 - Math.min(1, Math.abs(f3(x, y) - 0.5) * 9)) * 255);
      data[o + 3] = Math.round(grain(x, y) * 255);
    }
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  noiseTex = t;
  ground.uGdNoise.value = t;
  return t;
}

export type GroundKind = 'asphalt' | 'paver' | 'concrete' | 'dirt';

export interface GroundOptions {
  kind: GroundKind;
  /**
   * Paver slab edge in metres: each slab gets its own shade and its joint a dirt line. It only makes sense where the slabs
   * lie on a known grid (`origin`); leave it 0 for plazas whose painted joints it cannot see (those get the tonal drift,
   * grain, stains and gum only).
   */
  slab?: number;
  /** World x and z of a slab corner, and +1 / -1 for whether the slabs' own rows run toward +z or -z. */
  origin?: [number, number, number];
  /** 0..1 how worn: scales the cracks, patches and stains (default 1). */
  wear?: number;
  /** World x of each lane's centre (asphalt, up to 6): the wheel tracks and the oil line between them are worn into the lane. */
  lanes?: number[];
  /**
   * Roads that bend (roadKit.ts): their pictures are layers of one texture (roadStack.ts), every corner has its layer and number of lanes, and its uv
   * is metres along and across the road, so the same wear is found from that, not from world x. Lane width, and a layer's length and width, in metres.
   */
  roads?: { pictures: THREE.DataArrayTexture; lane: number; length: number; width: number };
}

const PARS = /* glsl */ `
varying vec3 vGdWorld;
uniform sampler2D uGdNoise;
uniform float uGdTime, uGdWet, uGdRain, uGdLod;
uniform float uGdKind, uGdSlab, uGdWear;
uniform vec3 uGdOrigin;
uniform float uGdLanes[6];
uniform float uGdLaneN;
#ifdef GD_ROADS
uniform highp sampler2DArray uGdRoads;
uniform vec3 uGdRoadsSize;
varying vec2 vGdUv;
varying vec2 vGdLook;
#endif
float gdHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 gdHash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
vec3 gdPerturb(vec3 surfPos, vec3 surfNorm, vec2 dHdxy, float faceDirection) {
  vec3 vSigmaX = normalize(dFdx(surfPos));
  vec3 vSigmaY = normalize(dFdy(surfPos));
  vec3 R1 = cross(vSigmaY, surfNorm);
  vec3 R2 = cross(surfNorm, vSigmaX);
  float fDet = dot(vSigmaX, R1) * faceDirection;
  vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
  return normalize(abs(fDet) * surfNorm - vGrad);
}
// shared per-fragment results, computed in the colour chunk and used again by the roughness and normal chunks
float gdPuddle = 0.0; float gdWetMask = 0.0; float gdGloss = 0.0; float gdHeight = 0.0; vec2 gdRipple = vec2(0.0);
`;

// after #include <map_fragment>: tint the albedo
const COLOR = /* glsl */ `
{
  vec2 gp = vGdWorld.xz;
  vec4 nA = texture2D(uGdNoise, gp * 0.0123);   // ~80 m tile: the slow drift
  vec4 nB = texture2D(uGdNoise, gp * 0.071);    // ~14 m
  vec4 nC = texture2D(uGdNoise, gp * 0.42);     // ~2.4 m
  vec4 nD = vec4(0.5);
  vec4 nE = vec4(0.5);
  if (uGdLod > 0.5) {
    nD = texture2D(uGdNoise, gp * 3.1);         // ~33 cm: the aggregate
    nE = texture2D(uGdNoise, gp * 11.0);        // ~9 cm: grit
  }
  // the ground one pixel covers, metres: a crack finer than that is drawn wider and fainter and has no edge to catch the light (it broke up into black dots)
  float gdPx = max(length(dFdx(gp)), length(dFdy(gp)));
  float soft = smoothstep(0.003, 0.025, gdPx);
  float line = smoothstep(mix(0.86, 0.5, soft), 0.99, nC.b) * mix(1.0, 0.45, soft) * (1.0 - smoothstep(0.05, 0.25, gdPx));
  float macro = (nA.r - 0.5) * 0.3 + (nB.g - 0.5) * 0.2 + (nC.r - 0.5) * 0.1;
  vec3 tone = diffuseColor.rgb;
  float stain = 0.0;
  float crack = 0.0;
#ifdef GD_DIRT
  // ---- bare desert: crust, soil and weeds in drifts, and loose stones (gone before they are smaller than a pixel)
  float crust = smoothstep(0.5, 0.72, nB.g * 0.6 + nC.r * 0.4);
  float soil = smoothstep(0.5, 0.75, nA.g * 0.45 + nB.r * 0.55);
  float weeds = smoothstep(0.52, 0.7, nB.r * 0.5 + nC.g * 0.5) * smoothstep(0.42, 0.62, nA.r);
  crack = line * crust;
  vec2 rc = floor(gp * 2.6);
  vec2 rf = fract(gp * 2.6) - 0.5 - (gdHash2(rc + 5.0) - 0.5) * 0.6;
  float rs = 0.05 + 0.15 * gdHash(rc + 2.0);
  float near = 1.0 - smoothstep(0.04, 0.2, length(fwidth(gp)) * 2.6);
  float rock = step(0.74, gdHash(rc + 9.0)) * smoothstep(rs, rs * 0.55, length(rf * vec2(1.0, 1.35))) * near * uGdLod;
  float grit = (nD.a - 0.5) * 0.26 + (nE.a - 0.5) * 0.32 + (nE.r - 0.5) * 0.12;
  tone *= 1.0 + macro * 1.2 + grit + crust * 0.12 - soil * 0.2 - crack * 0.3;
  tone = mix(tone, tone * vec3(0.8, 0.86, 0.7), weeds * 0.75);
  tone = mix(tone, tone * (0.55 + 0.75 * gdHash(rc + 1.0)) * vec3(1.0, 0.97, 0.93), rock);
  gdHeight = nE.a * 0.5 + nD.a * 0.4 + rock * 0.9 - crack * 0.5 * (1.0 - soft);
#else
  if (uGdKind < 0.5) {
    // ---- asphalt
    float wear = uGdWear;
    // cracks: the ridged field, only where the slow field says the surface is tired; thin, so they read up close
    float tired = smoothstep(0.52, 0.72, nB.r) * wear;
    crack = smoothstep(0.78, 0.97, nD.b) * tired * (1.0 - soft);
    crack += line * smoothstep(0.45, 0.65, nA.g) * wear * 0.8;
    // repair patches: a few metres across, darker (fresh) or paler (old), with a sealed seam round the edge
    vec2 pc = floor(gp / 9.0);
    vec2 pf = fract(gp / 9.0);
    float hasPatch = step(0.78, gdHash(pc)) * wear;
    vec2 pr = gdHash2(pc + 7.0);
    vec2 pCenter = 0.25 + pr * 0.5;
    vec2 pSize = vec2(0.14 + 0.2 * gdHash(pc + 3.0), 0.1 + 0.28 * gdHash(pc + 5.0));
    vec2 pd = abs(pf - pCenter) - pSize;
    float inPatch = hasPatch * (1.0 - step(0.0, max(pd.x, pd.y)));
    float seam = hasPatch * (1.0 - smoothstep(0.0, 0.012, abs(max(pd.x, pd.y)))) * step(max(pd.x, pd.y), 0.012);
    float fresh = step(0.5, gdHash(pc + 11.0));
    stain += inPatch * mix(0.07, -0.05, fresh) + seam * 0.18;
    // oil: dark spots where cars idle, a bit glossier
    vec2 oc = floor(gp / 3.2);
    vec2 of = fract(gp / 3.2) - 0.5 - (gdHash2(oc + 2.0) - 0.5) * 0.5;
    float oil = step(0.82, gdHash(oc + 9.0)) * smoothstep(0.30, 0.0, length(of * vec2(1.0, 1.5))) * wear;
    gdGloss = oil;
    stain += oil * 0.1;
    // lanes: two wheel tracks per lane, polished and darker, with a broken oil line between them; the wear varies along the road
    float tracks = 0.0;
    float drip = 0.0;
    for (int i = 0; i < 6; i++) {
      if (float(i) >= uGdLaneN) break;
      float a = abs(gp.x - uGdLanes[i]);
      tracks = max(tracks, smoothstep(0.42, 0.06, abs(a - 0.85)));
      drip = max(drip, smoothstep(0.14, 0.0, a));
    }
#ifdef GD_ROADS
    if (abs(vGdUv.y) < gdEdge) {
      float a = abs(mod(vGdUv.y + gdEdge, uGdRoadsSize.x) - uGdRoadsSize.x * 0.5);
      tracks = smoothstep(0.42, 0.06, abs(a - 0.85));
      drip = smoothstep(0.2, 0.0, a);
    }
#endif
    tracks *= 0.5 + 0.5 * nB.g;
    drip *= smoothstep(0.5, 0.75, nC.g) * wear;
    gdGloss = max(gdGloss, tracks * 0.35 + drip * 0.6);
    stain += tracks * 0.13 + drip * 0.16;
    // grain: pale and dark aggregate
    float agg = (nD.a - 0.5) * 0.28 + (nE.a - 0.5) * 0.34 + (nE.r - 0.5) * 0.14;
    tone *= 1.0 + macro + agg - crack * 0.5 - stain;
    tone = mix(tone, tone * vec3(0.9, 0.95, 1.05), clamp(macro * 3.0, 0.0, 1.0));
    gdHeight = nE.a * 0.55 + nD.a * 0.45 - crack * 0.9 * (1.0 - soft);
  } else {
    // ---- pavers and concrete: every slab its own shade, a few stained, chipped or gum-spotted
    float shade = 0.0;
    float joint = 0.0;
    float dirt = 0.0;
    float newer = 0.0;
    if (uGdSlab > 0.01) {
      vec2 sp = vec2(gp.x - uGdOrigin.x, (gp.y - uGdOrigin.y) * uGdOrigin.z) / uGdSlab;
      vec2 sc = floor(sp);
      vec2 sf = fract(sp);
      shade = (gdHash(sc + 1.3) - 0.5) * 0.14 + (gdHash(sc + 8.1) - 0.5) * 0.05;
      // the joint: darker and dirtier where the slab edge is
      vec2 je = min(sf, 1.0 - sf) * uGdSlab;
      joint = 1.0 - smoothstep(0.005, 0.022, min(je.x, je.y));
      dirt = smoothstep(0.55, 0.9, nC.g) * 0.5 + 0.2;
      // an odd slab is replaced with a newer, paler one
      newer = step(0.965, gdHash(sc + 13.0)) * 0.1;
    }
    // water and oil stains: soft dark blots that follow the slow noise
    float blot = smoothstep(0.62, 0.8, nB.r * 0.7 + nC.g * 0.45) * uGdWear;
    // gum and spills: tiny dark spots, a few per slab on busy ones
    vec2 gc = floor(gp * 5.0);
    vec2 gf = fract(gp * 5.0) - 0.5 - (gdHash2(gc + 4.0) - 0.5) * 0.6;
    float gum = step(0.94, gdHash(gc + 6.0)) * smoothstep(0.17, 0.05, length(gf)) * uGdWear;
    tone *= 1.0 + macro * 0.8 + shade + newer + (nE.a - 0.5) * 0.1 + (nD.a - 0.5) * 0.06 - blot * 0.12 - joint * dirt * 0.25 - gum * 0.35;
    gdHeight = nE.a * 0.3 + nD.a * 0.25 - joint * 0.7;
    gdGloss = gum * 0.5;
  }
#endif
  diffuseColor.rgb = clamp(tone, 0.0, 1.0);
  // ---- weather: wet surfaces darken; puddles collect in the low places
  if (uGdWet > 0.001) {
    float low = nB.r * 0.6 + nC.r * 0.4;
    gdPuddle = smoothstep(0.62 - uGdWet * 0.2, 0.78 - uGdWet * 0.12, low) * uGdWet;
    gdWetMask = uGdWet;
    diffuseColor.rgb *= mix(1.0, 0.72, uGdWet) * mix(1.0, 0.7, gdPuddle);
  }
}
`;

// in place of the map, before COLOR: the road's own layer. A road wider than a layer is drawn smaller in it, as paintLook does.
const ROADS = /* glsl */ `
float gdEdge = floor(vGdLook.y + 0.5) * uGdRoadsSize.x * 0.5;
float gdFit = min(1.0, uGdRoadsSize.z * 0.5 / max(5.5, gdEdge + 0.8));
diffuseColor *= texture(uGdRoads, vec3(vGdUv.x / uGdRoadsSize.y, 0.5 + vGdUv.y * gdFit / uGdRoadsSize.z, floor(vGdLook.x + 0.5)));
`;

// after #include <roughnessmap_fragment>: glossier where wet, oily or stained
const ROUGH = /* glsl */ `
roughnessFactor *= 1.0 - gdGloss * 0.55;
if (gdWetMask > 0.001) {
  roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.38, gdWetMask);
  roughnessFactor = mix(roughnessFactor, 0.035, gdPuddle);
}
roughnessFactor = clamp(roughnessFactor, 0.03, 1.0);
`;

// after #include <normal_fragment_maps>: the grain bump, flattened in puddles, with rain ripples on top
const NORMAL = /* glsl */ `
{
  vec2 hh = vec2(dFdx(gdHeight), dFdy(gdHeight));
  float bumpK = (uGdKind < 0.5 ? 1.7 : 1.1) * (1.0 - gdPuddle * 0.9) * (1.0 - smoothstep(10.0, 45.0, length(vViewPosition))) * uGdLod;
  normal = gdPerturb(-vViewPosition, normal, hh * bumpK, faceDirection);
  if (uGdRain > 0.01 && gdPuddle > 0.02) {
    // rain rings: a hash grid of drop points, each ring spreading and fading over ~0.8 s
    vec2 rp = vGdWorld.xz * 2.2;
    vec2 rc = floor(rp);
    float rh = 0.0;
    for (int k = 0; k < 2; k++) {
      vec2 o = vec2(float(k), 0.0);
      vec2 cell = rc + o;
      vec2 ctr = gdHash2(cell) ;
      float phase = fract(uGdTime * (0.7 + 0.5 * gdHash(cell + 3.0)) + gdHash(cell + 1.0));
      float rr = length(rp - cell - ctr);
      float ring = sin((rr - phase * 0.55) * 38.0) * smoothstep(0.55, 0.0, rr) * (1.0 - phase) * step(rr, phase * 0.55 + 0.02);
      rh += ring * step(0.45, gdHash(cell + 7.0));
    }
    vec2 rd = vec2(dFdx(rh), dFdy(rh)) * uGdRain * gdPuddle * 0.035;
    normal = gdPerturb(-vViewPosition, normal, rd, faceDirection);
  }
}
`;

/**
 * Give a ground material the detail above. Works on any MeshStandardMaterial whose geometry is drawn flat (up is +y),
 * with or without a map, and after StreetGlow.apply (it chains onto whatever onBeforeCompile is already there).
 */
export function addGroundDetail(mat: THREE.MeshStandardMaterial, opts: GroundOptions): THREE.MeshStandardMaterial {
  makeNoise();
  const own = {
    uGdKind: { value: opts.kind === 'asphalt' ? 0 : opts.kind === 'paver' ? 1 : 2 },
    uGdSlab: { value: opts.slab ?? 0 },
    uGdWear: { value: opts.wear ?? 1 },
    uGdOrigin: { value: new THREE.Vector3(...(opts.origin ?? [0, 0, 1])) },
    uGdLanes: { value: Array.from({ length: 6 }, (_, i) => (opts.lanes ?? [])[i] ?? 0) },
    uGdLaneN: { value: Math.min(6, opts.lanes?.length ?? 0) },
  };
  const roads = opts.roads;
  const dirt = opts.kind === 'dirt';
  if (roads) {
    Object.assign(own, { uGdRoads: { value: roads.pictures }, uGdRoadsSize: { value: new THREE.Vector3(roads.lane, roads.length, roads.width) } });
    Object.assign(mat, { roadPictures: roads.pictures }); // (where the streaming finds a material's textures, to upload them before the district appears)
  }
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    prev.call(mat, shader, renderer);
    Object.assign(shader.uniforms, ground, own);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vGdWorld;${roads ? '\nattribute vec4 roadLook;\nvarying vec2 vGdUv;\nvarying vec2 vGdLook;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n\tvGdWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;${roads ? '\n\tvGdUv = uv;\n\tvGdLook = roadLook.xy;' : ''}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${roads ? '#define GD_ROADS\n' : ''}${dirt ? '#define GD_DIRT\n' : ''}${PARS}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${roads ? ROADS : ''}${COLOR}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${ROUGH}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${NORMAL}`);
  };
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}|ground-detail-5${roads ? '|roads' : ''}${dirt ? '|dirt' : ''}`;
  mat.needsUpdate = true;
  return mat;
}

/** Call each frame with the game clock (the rain rings animate on it). */
export function updateGroundDetail(t: number): void {
  ground.uGdTime.value = t;
}

/** The weather system's wetness (0 dry .. 1 soaked) and rain (0 .. 1): darker, glossier streets, puddles, rain rings. */
export function setGroundWeather(wet: number, rain: number): void {
  ground.uGdWet.value = wet;
  ground.uGdRain.value = rain;
}

/** The Low graphics tier keeps only the slow tonal drift (two texture reads); everything else is full detail. */
export function setGroundDetail(full: boolean): void {
  ground.uGdLod.value = full ? 1 : 0;
}
