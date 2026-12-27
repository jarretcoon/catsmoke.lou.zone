// The shapes and the two paints of the city past the border (cityEdge.district.ts). Thousands of houses and a hundred miles of wall are drawn in a call or
// two a square mile, so what tells one from the next is in the shaders: block joints, roof tiles, windows and which of them are lit, stripes, lamp light.
import * as THREE from 'three';
import { hash32 } from '../world/buildingGen.ts';
import { roll } from './edgeCityPlan.ts';
import type { House, Palm } from './edgeCityPlan.ts';

type V3 = readonly [number, number, number];
type V2 = readonly [number, number];

/** What a surface of the walls and closures is; the shader below draws each. */
export const K = {
  plain: 0, blocks: 1, sound: 2, screen: 3, houseStreet: 4, gravel: 5, road: 6, concrete: 7, ribs: 8, lamp: 9, stripes: 10, shiny: 11, sign: 12, dirt: 13, blink: 14, ground: 15,
} as const;

/** Four-cornered faces with a colour, a picture's coordinates (metres, mostly) and a kind each. */
export class Faces {
  readonly pos: number[] = [];
  readonly nrm: number[] = [];
  readonly uv: number[] = [];
  readonly col: number[] = [];
  readonly what: number[] = [];
  readonly idx: number[] = [];
  /** Which part of a thing shown by its bits this is (0: always there). */
  group = 0;

  get verts(): number { return this.pos.length / 3; }

  face(c: readonly V3[], uv: readonly V2[], color: readonly number[], kind: number, normal?: V3): void {
    const at = this.verts;
    let n = normal;
    if (!n) {
      const [a, b, d] = [c[0], c[1], c[c.length - 1]];
      const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const m = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
      const l = Math.hypot(...m) || 1;
      n = [m[0] / l, m[1] / l, m[2] / l];
    }
    for (let i = 0; i < c.length; i++) {
      this.pos.push(...c[i]);
      this.nrm.push(...n);
      this.uv.push(...uv[i]);
      this.col.push(color[0], color[1], color[2]);
      this.what.push(kind, this.group);
    }
    for (let i = 1; i + 1 < c.length; i++) this.idx.push(at, at + i, at + i + 1);
  }

  /** A box about (x, y, z), turned about its own middle; the picture runs in metres. `skip`: faces left out ('-y' is one that stands on the ground). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: readonly number[], kind: number = K.plain, yaw = 0, skip = '-y'): void {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const p = (a: number, b: number, e: number): V3 => [x + (a * w * c + e * d * s) / 2, y + (b * h) / 2, z + (-a * w * s + e * d * c) / 2];
    const sides: [string, V3[], number, number][] = [
      ['+z', [p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)], w, h], ['-z', [p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)], w, h],
      ['+x', [p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)], d, h], ['-x', [p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)], d, h],
      ['+y', [p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)], w, d], ['-y', [p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)], w, d],
    ];
    for (const [name, corners, u, v] of sides) if (!skip.includes(name)) this.face(corners, [[0, 0], [u, 0], [u, v], [0, v]], color, kind);
  }

  /** A round thing on its foot: `rings` are [height, radius, colour, kind]; the colour of a ring runs up to the next. */
  turned(x: number, z: number, sides: number, rings: readonly (readonly [number, number, readonly number[], number])[], top = true): void {
    for (let r = 0; r + 1 < rings.length; r++) {
      const [[y0, r0, color, kind], [y1, r1]] = [rings[r], rings[r + 1]];
      if (y0 === y1 && r0 === r1) continue;
      const at = this.verts;
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const slope = Math.atan2(r0 - r1, y1 - y0);
        for (const [y, q] of [[y0, r0], [y1, r1]]) {
          this.pos.push(x + c * q, y, z + s * q);
          this.nrm.push(c * Math.cos(slope), Math.sin(slope), s * Math.cos(slope));
          this.uv.push((i / sides) * Math.PI * 2 * r0, y);
          this.col.push(color[0], color[1], color[2]);
          this.what.push(kind, this.group);
        }
      }
      for (let i = 0; i < sides; i++) this.idx.push(at + i * 2, at + i * 2 + 1, at + i * 2 + 2, at + i * 2 + 1, at + i * 2 + 3, at + i * 2 + 2);
    }
    if (!top) return;
    const [y, q, color, kind] = rings[rings.length - 1];
    const pts = Array.from({ length: sides }, (_, i): V3 => [x + Math.cos((-i / sides) * Math.PI * 2) * q, y, z + Math.sin((-i / sides) * Math.PI * 2) * q]);
    this.face(pts, pts.map((p): V2 => [p[0], p[2]]), color, kind, [0, 1, 0]);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aWhat', new THREE.Float32BufferAttribute(this.what, 2));
    g.setIndex(this.idx);
    return g;
  }
}

/** A colour as the light needs it. */
export const rgb = (hex: number): [number, number, number] => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
export const pickOf = <T>(list: readonly T[], seed: number | string): T => list[hash32(`edge/${seed}`) % list.length];

/** What colour the block walls of a tract are. */
export const WALL_PAINT = [0xa8927a, 0x9f8f7d, 0xb09a80, 0xa58a75, 0x9a9082, 0xb39d86];

// ---------------------------------------------------------------- shaders

const HASH = /* glsl */ `
float egHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float egNoise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(egHash(i), egHash(i + vec2(1.0, 0.0)), f.x), mix(egHash(i + vec2(0.0, 1.0)), egHash(i + vec2(1.0, 1.0)), f.x), f.y); }
// how much of a band 2h wide shows at distance d from its middle, w to a pixel
float egBand(float d, float h, float w) { return clamp((h - d) / max(w, 0.0005) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * h / max(w, 0.0005)); }
`;

/** Puts pieces of GLSL into three's own standard material. `keyed`: the name of the program. */
function patched(m: THREE.MeshStandardMaterial, keyed: string, uniforms: Record<string, THREE.IUniform>, vertex: { pars: string; begin: string }, fragment: { pars: string; color: string }): THREE.MeshStandardMaterial {
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${vertex.pars}`).replace('#include <begin_vertex>', vertex.begin);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HASH}\n${fragment.pars}`)
      .replace('#include <color_fragment>', fragment.color)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = egRough;')
      .replace('#include <emissivemap_fragment>', '\ttotalEmissiveRadiance *= egGlow;');
  };
  m.customProgramCacheKey = () => keyed;
  return m;
}

const STONE_VERTEX = {
  pars: /* glsl */ `
attribute vec2 aWhat;
#ifdef USE_INSTANCING
attribute vec4 aPaint;
#endif
varying vec2 vEgUv;
varying vec3 vEgColor;
varying float vEgSeed;
flat varying float vEgKind;`,
  begin: /* glsl */ `
vec3 transformed = vec3(position);
vEgUv = uv;
vEgColor = color;
vEgKind = aWhat.x;
vEgSeed = 0.0;
#ifdef USE_INSTANCING
  vEgColor *= aPaint.rgb;
  vEgSeed = fract(aPaint.w * 0.0137 + 0.31);
  // a thing of many parts shows those its number names
  if (aWhat.y > 0.5 && (int(mod(aPaint.w, 256.0) + 0.5) & int(aWhat.y + 0.5)) == 0) transformed = vec3(0.0);
#endif`,
};
const STONE_FRAGMENT = {
  pars: /* glsl */ `
varying vec2 vEgUv;
varying vec3 vEgColor;
varying float vEgSeed;
flat varying float vEgKind;
uniform float uEgTime;
uniform sampler2D uEgSigns;`,
  color: /* glsl */ `
int egKind = int(vEgKind + 0.5);
vec3 egC = vEgColor;
float egRough = 0.92;
// how much of its colour it gives back under the street lamps at night (an emissive of 1 is a lit lamp's glass)
vec3 egGlow = vec3(0.0);
vec2 egP = vEgUv;
vec2 egW = max(fwidth(egP), vec2(0.0005));
if (egKind == ${K.blocks}) {
  // blocks 16 by 8 inches, half a block over from course to course; a pilaster every 20 ft, and rain has run down it here and there
  float fine = 1.0 - smoothstep(0.03, 0.11, max(egW.x, egW.y));
  float course = floor(egP.y / 0.2032);
  vec2 q = vec2(egP.x / 0.4064 + 0.5 * mod(course, 2.0), egP.y / 0.2032);
  vec2 d = (0.5 - abs(fract(q) - 0.5)) * vec2(0.4064, 0.2032);
  float joint = max(1.0 - smoothstep(0.004, 0.007 + egW.x, d.x), 1.0 - smoothstep(0.004, 0.007 + egW.y, d.y));
  egC *= mix(1.0, (0.9 + 0.2 * egHash(floor(q))) * (1.0 - 0.34 * joint), fine);
  egC *= 0.9 + 0.2 * egNoise(vec2(egP.x * 0.23, 3.0));
  egC *= 1.0 - 0.17 * smoothstep(0.5, 0.95, egNoise(vec2(egP.x * 2.1, egP.y * 0.35 + 9.0)));
  egC *= mix(0.74, 1.0, smoothstep(0.0, 0.34, egP.y));
  egC *= mix(1.0, 1.1, step(1.83, egP.y));
  float pier = abs(mod(egP.x + 3.048, 6.096) - 3.048);
  egC *= 1.0 + 0.09 * egBand(pier, 0.2, egW.x) - 0.2 * egBand(pier - 0.27, 0.07, egW.x);
  float lamp = abs(mod(egP.x, 46.0) - 23.0) / 23.0;
  egGlow = egC * vec3(1.0, 0.84, 0.66) * (0.11 + 0.2 * exp(-lamp * lamp * 5.0)) * mix(1.0, 0.55, egP.y / 2.0);
} else if (egKind == ${K.sound}) {
  // the high wall beside a freeway: panels between posts, a band of another colour, a rougher course on top
  float post = abs(mod(egP.x + 3.05, 6.1) - 3.05);
  float fine = 1.0 - smoothstep(0.05, 0.2, max(egW.x, egW.y));
  float line = abs(fract(egP.y / 0.61) - 0.5) * 0.61;
  egC *= mix(1.0, 1.0 - 0.2 * (1.0 - smoothstep(0.006, 0.012 + egW.y, 0.305 - line)), fine);
  egC *= mix(vec3(1.0), vec3(0.86, 0.78, 0.7), egBand(egP.y - 3.1, 0.42, egW.y));
  egC *= 1.0 + 0.08 * egBand(post, 0.18, egW.x) - 0.22 * egBand(post - 0.23, 0.05, egW.x);
  egC *= 0.88 + 0.22 * egNoise(vec2(egP.x * 0.13, egP.y * 0.2));
  egC *= mix(0.78, 1.0, smoothstep(0.0, 0.5, egP.y));
  egGlow = egC * vec3(1.0, 0.86, 0.7) * 0.13;
} else if (egKind == ${K.screen}) {
  // chain link with green cloth on it: folds, a rail at the top, a post every 10 ft
  float post = abs(mod(egP.x + 1.52, 3.05) - 1.52);
  egC *= 0.82 + 0.3 * egNoise(vec2(egP.x * 1.7, egP.y * 0.5)) + 0.08 * sin(egP.x * 9.0 + 3.0 * egNoise(egP));
  egC = mix(egC, vec3(0.42, 0.44, 0.45), max(egBand(post, 0.03, egW.x), step(2.36, egP.y)));
  egGlow = egC * 0.12;
} else if (egKind == ${K.houseStreet}) {
  // x runs along, y across: asphalt, the gutter, a walk either side with its joints
  float a = abs(egP.y);
  float walk = smoothstep(4.6 - egW.y, 4.6 + egW.y, a);
  vec3 tar = vec3(0.085, 0.084, 0.083) * (0.8 + 0.5 * egNoise(egP * vec2(0.09, 0.5)));
  float seam = egBand(abs(fract(egP.x / 1.52) - 0.5) * 1.52, 0.012, egW.x);
  vec3 slab = vec3(0.40, 0.375, 0.34) * (0.9 + 0.2 * egHash(floor(vec2(egP.x / 1.52, step(0.0, egP.y))))) * (1.0 - 0.3 * seam);
  egC = mix(tar, slab, walk);
  float lamp = abs(mod(egP.x, 46.0) - 23.0) / 23.0;
  egGlow = egC * vec3(1.0, 0.82, 0.6) * (0.1 + 0.95 * exp(-lamp * lamp * 7.0));
} else if (egKind == ${K.gravel}) {
  // desert landscaping: rock an inch across, raked over the soil
  float fine = 1.0 - smoothstep(0.012, 0.05, max(egW.x, egW.y));
  egC *= 0.86 + 0.28 * egNoise(egP * 0.17) ;
  egC *= mix(1.0, 0.62 + 0.76 * egHash(floor(egP * 36.0)), fine);
  egC *= mix(1.0, 0.8 + 0.4 * egNoise(egP * 7.0), 1.0 - smoothstep(0.06, 0.25, max(egW.x, egW.y)));
  egGlow = egC * vec3(1.0, 0.86, 0.68) * 0.17;
} else if (egKind == ${K.ground}) {
  // bare desert, as the valley's floor is: no lamp reaches it
  egC *= 0.86 + 0.28 * egNoise(egP * 0.17);
} else if (egKind == ${K.road}) {
  // the street over the freeway: x along, y across (eight lanes and a double yellow line, a walk at either rail)
  float a = abs(egP.y);
  egC = vec3(0.1, 0.099, 0.097) * (0.82 + 0.4 * egNoise(egP * vec2(0.07, 0.6)));
  float dash = step(fract(egP.x / 12.0), 0.25);
  egC = mix(egC, vec3(0.62), min(1.0, dash * (egBand(abs(a - 4.4), 0.07, egW.y) + egBand(abs(a - 8.0), 0.07, egW.y) + egBand(abs(a - 11.6), 0.07, egW.y)) + egBand(abs(a - 15.3), 0.07, egW.y)));
  egC = mix(egC, vec3(0.6, 0.42, 0.06), egBand(abs(a - 0.2), 0.06, egW.y));
  egC = mix(egC, vec3(0.42, 0.4, 0.37), smoothstep(17.4, 17.5, a));
  egGlow = egC * vec3(1.0, 0.84, 0.64) * (0.18 + 0.5 * pow(abs(mod(egP.x, 46.0) - 23.0) / 23.0, 3.0));
} else if (egKind == ${K.concrete}) {
  vec2 d = (0.5 - abs(fract(egP / vec2(3.6, 1.8)) - 0.5)) * vec2(3.6, 1.8);
  float fine = 1.0 - smoothstep(0.08, 0.3, max(egW.x, egW.y));
  egC *= 1.0 - 0.26 * fine * max(1.0 - smoothstep(0.01, 0.02 + egW.x, d.x), 1.0 - smoothstep(0.01, 0.02 + egW.y, d.y));
  egC *= 0.86 + 0.26 * egNoise(egP * 0.31) - 0.12 * smoothstep(0.55, 0.9, egNoise(vec2(egP.x * 1.3, egP.y * 0.15)));
  egGlow = egC * vec3(1.0, 0.86, 0.7) * 0.12;
} else if (egKind == ${K.ribs}) {
  float rib = abs(fract(egP.x / 1.02) - 0.5) * 2.0;
  egC *= mix(1.0, 0.8 + 0.34 * smoothstep(0.25, 0.4, rib), 1.0 - smoothstep(0.15, 0.6, egW.x));
  egC *= 0.72 + 0.5 * egNoise(vec2(egP.x * 0.9, egP.y * 0.4));
  egGlow = egC * 0.12;
} else if (egKind == ${K.lamp}) {
  egGlow = vEgColor * 3.2;
} else if (egKind == ${K.stripes}) {
  // red and white, six inches wide, down toward the middle; the sheeting shines back at night
  float s = (abs(egP.x) + egP.y) / 0.2155;
  float w = max(fwidth(s), 0.001);
  float red = smoothstep(-w, w, abs(fract(s * 0.5) - 0.5) - 0.25);
  egC = mix(vec3(0.80, 0.79, 0.76), vec3(0.62, 0.032, 0.03), mix(red, 0.5, smoothstep(0.35, 0.9, w)));
  egRough = 0.45;
  egGlow = egC * 0.75;
} else if (egKind == ${K.shiny}) {
  egRough = 0.5;
  egGlow = egC * 0.6;
} else if (egKind == ${K.sign}) {
  egC = texture2D(uEgSigns, egP).rgb;
  egRough = 0.5;
  egGlow = egC * 0.62;
} else if (egKind == ${K.dirt}) {
  egC *= 0.72 + 0.4 * egNoise(egP * 1.9) + 0.22 * egNoise(egP * 8.0);
  egGlow = egC * vec3(1.0, 0.86, 0.7) * 0.14;
} else if (egKind == ${K.blink}) {
  // the amber lamp on a drum or a barricade: a wink every second or so, each in its own time
  float on = step(0.6, fract(uEgTime * 0.95 + vEgSeed * 7.0 + 0.5 * step(0.0, egP.x)));
  egC = vec3(0.75, 0.3, 0.02);
  egRough = 0.3;
  egGlow = vec3(1.0, 0.33, 0.02) * mix(0.3, 2.7, on);
} else {
  egGlow = egC * 0.12;
}
diffuseColor.rgb = egC;`,
};

/** What all of these shaders share: the clock the lamps wink by. */
export const edgeClock = { uEgTime: { value: 0 } };

/** The walls, the ground, the closures: register it with `b.nightGlow(m, 0, 1)`. */
export function stoneMaterial(signs: THREE.Texture, two = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0, side: two ? THREE.DoubleSide : THREE.FrontSide });
  return patched(m, 'edge-stone-1', { ...edgeClock, uEgSigns: { value: signs } }, STONE_VERTEX, STONE_FRAGMENT);
}

// ---------------------------------------------------------------- houses

/** The parts of a house and its lot. */
const P = { stucco: 0, tile: 1, trim: 2, lot: 3, drive: 4, leaf: 5, bark: 6, block: 7, metal: 8, garage: 9, shade: 10, pool: 11, panel: 12, frond: 13 } as const;
/** What stands on a lot, by bits. */
export const H = { left: 1, right: 2, tree: 4, palm: 8, chimney: 16, unit: 32, pool: 64, panels: 128, house: 256, backTree: 512 } as const;
/** A storey, and how high the eaves of a one-storey house are. */
const STOREY = 2.85;
const EAVE = 2.75;

/** A house's faces: like Faces, but with how much of a face goes up with a second storey, and which wall it is. */
class HouseFaces {
  readonly pos: number[] = [];
  readonly nrm: number[] = [];
  readonly uv: number[] = [];
  readonly what: number[] = [];
  readonly idx: number[] = [];
  group: number = H.house;
  wall = 0;

  face(c: readonly V3[], uv: readonly V2[], part: number, lift: number | readonly number[] = 0, normal?: V3, normals?: readonly V3[]): void {
    const at = this.pos.length / 3;
    const [a, b, d] = [c[0], c[1], c[c.length - 1]];
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const m = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.hypot(...m) || 1;
    for (let i = 0; i < c.length; i++) {
      this.pos.push(...c[i]);
      this.nrm.push(...(normals?.[i] ?? normal ?? ([m[0] / l, m[1] / l, m[2] / l] as V3)));
      this.uv.push(...uv[i]);
      this.what.push(part, this.group, typeof lift === 'number' ? lift : lift[i], this.wall);
    }
    for (let i = 1; i + 1 < c.length; i++) this.idx.push(at, at + i, at + i + 1);
  }

  /** Four walls about a rectangle, from the ground up; `cells`: how many windows' room (4 m each) a wall's picture is stretched over. */
  walls(x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, lift: V2, part: number, sides = '-z+z-x+x'): void {
    const put = (name: string, a: V2, b: V2): void => {
      if (!sides.includes(name)) return;
      this.wall++;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const u = Math.max(1, Math.round(len / 4)) * 4;
      this.face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [[0, y0], [u, y0], [u, y1], [0, y1]], part, [lift[0], lift[0], lift[1], lift[1]]);
    };
    put('-z', [x1, z0], [x0, z0]);
    put('+z', [x0, z1], [x1, z1]);
    put('-x', [x0, z0], [x0, z1]);
    put('+x', [x1, z1], [x1, z0]);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, part: number, lift = 0): void {
    const [x0, x1, z0, z1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    this.walls(x0, x1, z0, z1, y, y + h, [lift, lift], part);
    this.face([[x0, y + h, z1], [x1, y + h, z1], [x1, y + h, z0], [x0, y + h, z0]], [[0, 0], [w, 0], [w, d], [0, d]], part, lift);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aWhat', new THREE.Float32BufferAttribute(this.what, 4));
    g.setIndex(this.idx);
    // (a square's bounds are set by hand: three would take the shape's own, without the second storey)
    return g;
  }
}

/** How steep the roofs are: 5 in 12. */
const PITCH = 0.42;
const OVER = 0.55;
/** A hipped roof over a rectangle, its ridge the long way; `eave`: the height of its edge. */
function hip(f: HouseFaces, x0: number, x1: number, z0: number, z1: number, eave: number, lift: number, full: boolean): void {
  const [a, b, c, d] = [x0 - OVER, x1 + OVER, z0 - OVER, z1 + OVER];
  const half = (d - c) / 2;
  const top = eave + half * PITCH;
  const mid = (c + d) / 2;
  const [r0, r1] = [a + half, b - half];
  const slope = Math.hypot(half, half * PITCH);
  const y = eave - 0.08;
  f.face([[a, y, d], [b, y, d], [r1, top, mid], [r0, top, mid]], [[a, 0], [b, 0], [r1, slope], [r0, slope]], P.tile, lift);
  f.face([[b, y, c], [a, y, c], [r0, top, mid], [r1, top, mid]], [[b, 0], [a, 0], [r0, slope], [r1, slope]], P.tile, lift);
  f.face([[a, y, c], [a, y, d], [r0, top, mid]], [[c, 0], [d, 0], [mid, slope]], P.tile, lift);
  f.face([[b, y, d], [b, y, c], [r1, top, mid]], [[d, 0], [c, 0], [mid, slope]], P.tile, lift);
  eaves(f, a, b, c, d, y, lift, full);
}
/** The boards along a roof's edge, and its underside. */
function eaves(f: HouseFaces, a: number, b: number, c: number, d: number, y: number, lift: number, full: boolean, sides = '-z+z-x+x'): void {
  if (!full) return; // (from two hundred yards nobody sees under them)
  f.face([[a, y - 0.2, c], [b, y - 0.2, c], [b, y - 0.2, d], [a, y - 0.2, d]], [[0, 0], [1, 0], [1, 1], [0, 1]], P.shade, lift);
  f.walls(a, b, c, d, y - 0.2, y + 0.02, [lift, lift], P.trim, sides);
}

function palm(f: HouseFaces, x: number, z: number, h: number, full: boolean, lean = false): void {
  const n = full ? 6 : 3;
  for (let i = 0; i < n; i++) {
    const [p, q] = [(i / n) * 6.2832, ((i + 1) / n) * 6.2832];
    const at = (a: number, y: number, r: number): V3 => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
    const out = (a: number): V3 => [Math.cos(a), 0, Math.sin(a)];
    f.face([at(q, 0, 0.24), at(p, 0, 0.24), at(p, h, 0.15), at(q, h, 0.15)], [[0, 0], [1, 0], [1, h], [0, h]], P.bark, 0, undefined, [out(q), out(p), out(p), out(q)]);
  }
  const fronds = full ? 17 : lean ? 5 : 8;
  for (let i = 0; i < fronds; i++) {
    const a = i * 2.39996;
    const rise = 0.75 - (i / fronds) * 1.5; // the inner ones stand, the outer ones hang
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (out: number, y: number, side: number): V3 => [x + c * out - s * side, h + y, z + s * out + c * side];
    const up: V3 = [c * 0.35, 0.94, s * 0.35];
    const w = full ? 0.42 : lean ? 0.85 : 0.6;
    f.face([at(0.05, 0, 0), at(1.25, rise * 1.0 + 0.2, w), at(2.0, rise * 0.9 - 0.75, 0), at(1.25, rise * 1.0 + 0.2, -w)], [[0, 0], [0.6, 1], [1, 0], [0.6, -1]], P.frond, 0, up);
  }
}
/** A mesquite, an ash or an olive: a trunk and a few rounded heads of leaves. */
function tree(f: HouseFaces, x: number, z: number, h: number, r: number, full: boolean, lean = false): void {
  const at = (a: number, y: number, q: number): V3 => [x + Math.cos(a) * q, y, z + Math.sin(a) * q];
  if (!lean) for (let i = 0; i < 3; i++) {
    const [p, q] = [(i / 3) * 6.2832, ((i + 1) / 3) * 6.2832];
    f.face([at(q, 0, 0.16), at(p, 0, 0.16), at(p, h - r * 0.5, 0.1), at(q, h - r * 0.5, 0.1)], [[0, 0], [1, 0], [1, h], [0, h]], P.bark);
  }
  const heads = full ? [[0, 0, 0, 1], [0.52, -0.22, 0.2, 0.72], [-0.42, -0.16, 0.38, 0.76], [-0.1, -0.24, -0.5, 0.7]] : [[0, 0, 0, 1.12]];
  heads.forEach(([dx, dy, dz, size], k) => {
    const [sides, rings] = full ? [k ? 7 : 9, 4] : [lean ? 4 : 6, 2];
    const [cx, cy, cz, q] = [x + dx * r, h - r * 0.35 + dy * r, z + dz * r, r * size];
    const point = (i: number, j: number): V3 => {
      const [a, t] = [((i % sides) / sides) * 6.2832 + k, (j / rings) * Math.PI];
      const bump = j % rings === 0 ? 0.92 : 0.82 + ((hash32(`leaf/${k}/${i % sides}/${j}`) % 100) / 100) * 0.34;
      return [cx + Math.cos(a) * Math.sin(t) * q * bump, cy - Math.cos(t) * q * 0.78 * bump, cz + Math.sin(a) * Math.sin(t) * q * bump];
    };
    const away = (p: V3): V3 => {
      const v = [p[0] - cx, (p[1] - cy) * 1.2 + q * 0.18, p[2] - cz];
      const l = Math.hypot(...v) || 1;
      return [v[0] / l, v[1] / l, v[2] / l];
    };
    for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
      const c = j === 0 ? [point(0, 0), point(i, 1), point(i + 1, 1)] : j === rings - 1 ? [point(i, j), point(0, rings), point(i + 1, j)] : [point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j)];
      f.face(c, c.map((p): V2 => [p[0] + p[2] * 0.7, p[1]]), P.leaf, 0, undefined, c.map(away));
    }
  });
}

/** How far behind the middle of a house its lot ends (m): the wall along the big street stands 40 ft from there (scripts/edge-of-town.mjs, ROWS). */
const BACK = 11.7;
/** The house that all the houses are: its front is north (-z), its back yard south. `full`: as it is seen from the street, not from across the valley.
 * `lean`: from half a mile and more, where a chimney or a yard wall is less than a dot. */
export function houseShape(full: boolean, lean = false): THREE.BufferGeometry {
  const f = new HouseFaces();
  const [x0, x1, z0, z1] = [-6.1, 6.1, -2.7, 6.3];
  // the lot, with the drive to the garage: a hand over the desert floor
  f.face([[-8.2, 0, BACK], [8.2, 0, BACK], [8.2, 0, -11.7], [-8.2, 0, -11.7]], [[-8.2, BACK], [8.2, BACK], [8.2, -11.7], [-8.2, -11.7]], P.lot, 0, [0, 1, 0]);
  f.walls(x0, x1, z0, z1, 0, EAVE, [0, 1], P.stucco);
  hip(f, x0, x1, z0, z1, EAVE, 1, full);
  if (!lean) {
  // the wall between this yard and the next, and the one across the side of the house
  for (const [a, b] of [[[8.28, BACK], [8.28, -2.2]], [[8.28, -2.2], [6.1, -2.2]], [[-6.1, -2.2], [-8.28, -2.2]]] as [V2, V2][]) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    f.face([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 1.8, b[1]], [a[0], 1.8, a[1]]], [[0, 0], [len, 0], [len, 1.8], [0, 1.8]], P.block);
    f.face([[b[0], 0, b[1]], [a[0], 0, a[1]], [a[0], 1.8, a[1]], [b[0], 1.8, b[1]]], [[len, 0], [0, 0], [0, 1.8], [len, 1.8]], P.block);
  }
  }
  for (const side of [-1, 1]) {
    f.group = side < 0 ? H.left : H.right;
    const [a, b] = side < 0 ? [-6.1, 0.1] : [-0.1, 6.1];
    const front = -6.7;
    f.walls(a, b, front, z0, 0, EAVE, [0, 0], P.stucco, '-z-x+x');
    // its roof: a ridge that runs back into the house's own, hipped at the front
    const [l, r, y] = [a - OVER, b + OVER, EAVE - 0.08];
    const half = (r - l) / 2;
    const [mid, top, tip, back] = [(l + r) / 2, y + half * PITCH, front - OVER + half, 1.2];
    const slope = Math.hypot(half, half * PITCH);
    f.face([[l, y, front - OVER], [l, y, back], [mid, top, back], [mid, top, tip]], [[front, 0], [back, 0], [back, slope], [tip, slope]], P.tile);
    f.face([[r, y, back], [r, y, front - OVER], [mid, top, tip], [mid, top, back]], [[back, 0], [front, 0], [tip, slope], [back, slope]], P.tile);
    f.face([[r, y, front - OVER], [l, y, front - OVER], [mid, top, tip]], [[r, 0], [l, 0], [mid, slope]], P.tile);
    eaves(f, l, r, front - OVER, z0, y, 0, full, '-z-x+x');
    if (full) f.face([[b - 0.55, 0.02, front - 0.03], [a + 0.55, 0.02, front - 0.03], [a + 0.55, 2.2, front - 0.03], [b - 0.55, 2.2, front - 0.03]], [[0, 0], [5, 0], [5, 2.2], [0, 2.2]], P.garage);
    f.face([[a + 0.4, 0.02, front], [b - 0.4, 0.02, front], [b - 0.4, 0.02, -11.7], [a + 0.4, 0.02, -11.7]], [[0, 0], [5.4, 0], [5.4, 5], [0, 5]], P.drive, 0, [0, 1, 0]);
  }
  if (!lean) furnish(f, full, z1);
  f.group = H.tree;
  tree(f, 5.4, -8.6, 4.9, 2.3, full, lean);
  f.group = H.backTree;
  tree(f, -5.4, 9.2, 5.6, 2.5, full, lean);
  f.group = H.palm;
  palm(f, LONE_PALM.x, LONE_PALM.z, LONE_PALM.h, full, lean);
  return f.geometry();
}
/** What a lot has besides its house and trees. */
function furnish(f: HouseFaces, full: boolean, z1: number): void {
  f.group = H.chimney;
  if (full) { f.box(5.2, 0, 7.0, 1.5, 5.2, 0.75, P.stucco, 0); f.box(5.2, 5.2, 7.0, 1.7, 0.16, 0.95, P.trim); } else f.box(5.2, 0, 7.0, 1.5, 5.3, 0.75, P.stucco, 0);
  f.group = H.unit; // the cooler on the roof, as on the old houses
  f.box(-1.6, EAVE + 1.2, 4.0, 1.15, 1.35, 1.15, P.metal, 1);
  f.group = H.panels;
  {
    const y = (z: number): number => EAVE + (z1 + OVER - z) * PITCH + 0.06;
    f.face([[-3.4, y(6.0), 6.0], [2.6, y(6.0), 6.0], [2.6, y(3.0), 3.0], [-3.4, y(3.0), 3.0]], [[0, 0], [6, 0], [6, 3.3], [0, 3.3]], P.panel, 1);
  }
  f.group = H.pool;
  f.face([[-4.4, 0.03, 11.4], [2.4, 0.03, 11.4], [2.4, 0.03, 8.4], [-4.4, 0.03, 8.4]], [[-3.4, -1.5], [3.4, -1.5], [3.4, 1.5], [-3.4, 1.5]], P.pool, 0, [0, 1, 0]);
}
/** Only the palm of it, for the palms along the walls. */
export function palmShape(): THREE.BufferGeometry {
  const f = new HouseFaces();
  f.group = H.palm;
  palm(f, LONE_PALM.x, LONE_PALM.z, LONE_PALM.h, false);
  return f.geometry();
}
/** A palm by itself, in the house's shape: `H.palm` alone, moved by this to stand on its own spot. */
const LONE_PALM = { x: 6.6, z: 9.6, h: 8.6 };

const ROOFS = [0x7d4a36, 0x8c5d45, 0x6a5143, 0x75695e, 0x8a7460, 0x5e5650];

const HOUSE_VERTEX = (full: boolean, shadow: boolean): { pars: string; begin: string } => ({
  pars: /* glsl */ `
attribute vec4 aWhat;
attribute vec4 aHouse;
attribute vec3 aStucco;
uniform float uEgNear;
varying vec2 vEgUv;
varying vec3 vEgColor;
flat varying vec4 vEgHouse;
flat varying float vEgPart;`,
  begin: /* glsl */ `
vec3 transformed = vec3(position);
transformed.y += aWhat.z * aHouse.y;
vEgUv = uv;
if (aWhat.x < 0.5) vEgUv.y = transformed.y;
vEgColor = aStucco;
vEgHouse = vec4(aHouse.yzw, aWhat.w);
vEgPart = aWhat.x;
bool egShown = (int(aHouse.x + 0.5) & int(aWhat.y + 0.5)) != 0;
${shadow ? '' : `// near by the full shape is drawn, further off the simple one: both ask the same question, so each house is drawn once
float egFar = length((modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);
egShown = egShown && ${full ? 'egFar < uEgNear' : 'egFar >= uEgNear'};`}
if (!egShown) transformed = vec3(0.0);`,
});

const HOUSE_FRAGMENT = {
  pars: /* glsl */ `
varying vec2 vEgUv;
varying vec3 vEgColor;
flat varying vec4 vEgHouse; // how far a second storey lifts it, its seed, its roof, which wall this is
flat varying float vEgPart;
uniform vec3 uEgRoofs[${ROOFS.length}];`,
  color: /* glsl */ `
int egPart = int(vEgPart + 0.5);
float egSeed = vEgHouse.y;
vec3 egC = vEgColor;
float egRough = 0.94;
vec3 egGlow = vec3(0.0);
vec2 egP = vEgUv;
vec2 egW = max(fwidth(egP), vec2(0.0005));
const vec3 EG_LAMP = vec3(1.0, 0.82, 0.62);
if (egPart == ${P.stucco}) {
  // windows, one to a stretch of four metres and a storey, some left out; about a third are lit at night
  float storey = floor(egP.y / ${STOREY.toFixed(2)});
  vec2 cell = vec2(floor(egP.x / 4.0), storey);
  vec2 at = vec2(egP.x - cell.x * 4.0 - 2.0, egP.y - storey * ${STOREY.toFixed(2)} - 1.52);
  float r = egHash(cell + vec2(vEgHouse.w * 13.0, egSeed * 511.0));
  float r2 = egHash(cell.yx + vec2(egSeed * 731.0, vEgHouse.w * 7.0));
  vec2 half2 = vec2(r < 0.3 ? 0.55 : r < 0.75 ? 0.9 : 1.2, r < 0.14 ? 0.36 : 0.62);
  float has = step(0.2, r2) * step(egP.y, 5.6);
  float frame = has * egBand(abs(at.x), half2.x + 0.09, egW.x) * egBand(abs(at.y), half2.y + 0.09, egW.y);
  float glass = has * egBand(abs(at.x), half2.x, egW.x) * egBand(abs(at.y), half2.y, egW.y) * (1.0 - egBand(abs(at.x), 0.025, egW.x) * step(0.8, half2.x));
  egC *= 0.95 + 0.1 * egNoise(egP * 0.6 + egSeed * 9.0);
  egC *= mix(0.8, 1.0, smoothstep(0.0, 0.45, egP.y));
  egC *= mix(1.0, 0.72, smoothstep(0.42, 0.05, ${EAVE.toFixed(2)} + vEgHouse.x - egP.y)); // the eaves' own shade
  egGlow = egC * EG_LAMP * 0.085;
  egC = mix(egC, vec3(0.66, 0.64, 0.6), frame);
  // blinds behind some of it
  float blind = step(at.y, half2.y) * step(half2.y * (1.0 - 2.0 * egHash(cell + egSeed * 77.0)), at.y);
  vec3 pane = mix(vec3(0.035, 0.045, 0.055), vec3(0.34, 0.33, 0.3), blind * 0.7);
  egC = mix(egC, pane, glass);
  egRough = mix(egRough, 0.22, glass * (1.0 - blind * 0.7));
  float lit = step(0.66, egHash(cell * 3.1 + vec2(egSeed * 317.0, vEgHouse.w)));
  vec3 lamp = r < 0.08 ? vec3(0.42, 0.6, 1.0) : mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.8, 0.52), r2);
  egGlow = mix(egGlow, lit * lamp * mix(1.35, 0.7, blind) * (0.75 + 0.25 * egNoise(egP * 2.3)), glass);
} else if (egPart == ${P.tile}) {
  // courses of barrel tile, each row's edge a shade darker
  egC = uEgRoofs[int(vEgHouse.z + 0.5)] * (0.86 + 0.28 * egSeed);
  float fine = 1.0 - smoothstep(0.05, 0.22, max(egW.x, egW.y));
  float row = egP.y / 0.36;
  vec2 one = vec2(floor(egP.x / 0.3), floor(row));
  float edge = 1.0 - smoothstep(0.0, 0.2 + fwidth(row), fract(row));
  egC *= mix(1.0, (0.84 + 0.32 * egHash(one)) * (0.9 + 0.16 * cos(egP.x * 20.944)) * (1.0 - 0.32 * edge), fine);
  egC *= 0.9 + 0.2 * egNoise(egP * 0.5 + egSeed * 31.0);
  egGlow = egC * EG_LAMP * 0.05;
} else if (egPart == ${P.trim}) {
  egC = mix(vEgColor * 1.12, vec3(0.62, 0.58, 0.52), 0.6);
  egGlow = egC * EG_LAMP * 0.07;
} else if (egPart == ${P.shade}) {
  egC = vEgColor * 0.62;
  egGlow = egC * EG_LAMP * 0.05;
} else if (egPart == ${P.lot}) {
  // gravel or a lawn before the house, bare soil, gravel or grass behind it; the edges of the lot are never quite straight
  float front = step(egP.y, -2.4);
  float r = egHash(vec2(egSeed * 97.0, front * 3.0 + 1.0));
  vec3 soil = mix(vec3(0.31, 0.25, 0.18), vec3(0.37, 0.29, 0.22), egHash(vec2(egSeed * 41.0, 2.0)));
  vec3 lawn = vec3(0.075, 0.12, 0.032) * (0.75 + 0.5 * egNoise(egP * 0.9));
  egC = mix(soil, lawn, step(0.74, r));
  // a slab behind the house to sit on
  egC = mix(egC, vec3(0.36, 0.34, 0.31), (1.0 - front) * egBand(abs(egP.x - 0.5), 4.2, egW.x) * egBand(abs(egP.y - 7.2), 1.1, egW.y));
  egC *= 0.86 + 0.28 * egNoise(egP * 1.7 + egSeed * 17.0);
  egGlow = egC * EG_LAMP * mix(0.07, 0.2, front);
} else if (egPart == ${P.drive}) {
  egC = vec3(0.4, 0.38, 0.35) * (0.86 + 0.24 * egNoise(egP * 0.8 + egSeed * 5.0)) * (1.0 - 0.25 * egBand(abs(fract(egP.y / 2.5) - 0.5) * 2.5, 0.012, egW.y));
  egGlow = egC * EG_LAMP * 0.24;
} else if (egPart == ${P.leaf}) {
  // a sage olive, a dark ash, or a mesquite's yellower green
  vec3 green = egSeed < 0.35 ? vec3(0.13, 0.15, 0.08) : egSeed < 0.7 ? vec3(0.075, 0.115, 0.042) : vec3(0.15, 0.17, 0.06);
#ifdef EG_FULL
  // ragged at the edges: leaves, not a ball
  float rim = abs(dot(normalize(vNormal), normalize(vViewPosition)));
  if (egHash(floor(egP * 5.5) + 3.0) * 0.6 + egHash(floor(egP * 13.0)) * 0.4 > 0.3 + 1.5 * rim) discard;
#endif
  float fine = 1.0 - smoothstep(0.05, 0.3, max(egW.x, egW.y));
  egC = green * mix(1.0, 0.45 + 1.1 * egHash(floor(egP * 6.5)), fine) * (0.7 + 0.6 * egNoise(egP * 1.3));
  egGlow = egC * EG_LAMP * 0.12;
} else if (egPart == ${P.bark}) {
  egC = vec3(0.17, 0.135, 0.1) * (0.8 + 0.4 * egHash(floor(egP * vec2(1.0, 7.0))));
  egGlow = egC * 0.08;
} else if (egPart == ${P.frond}) {
  egC = vec3(0.055, 0.085, 0.026) * (0.75 + 0.6 * egP.x);
  egGlow = egC * 0.08;
} else if (egPart == ${P.block}) {
  float fine = 1.0 - smoothstep(0.04, 0.12, max(egW.x, egW.y));
  float line = max(egBand(abs(fract(egP.y / 0.2032) - 0.5) * 0.2032 - 0.1016, 0.006, egW.y), 0.0);
  egC = vec3(0.36, 0.3, 0.235) * (0.88 + 0.24 * egNoise(egP * 0.5 + egSeed)) * (1.0 - 0.3 * line * fine);
  egGlow = egC * EG_LAMP * 0.05;
} else if (egPart == ${P.metal}) {
  egC = vec3(0.5, 0.49, 0.46) * (0.72 + 0.28 * step(0.5, fract(egP.y * 9.0)));
  egGlow = egC * 0.05;
} else if (egPart == ${P.garage}) {
  vec2 d = abs(fract(egP / vec2(1.25, 0.55)) - 0.5);
  egC = mix(vEgColor * 1.1, vec3(0.62, 0.6, 0.56), 0.65) * (1.0 - 0.18 * step(0.46, max(d.x, d.y)));
  egGlow = egC * EG_LAMP * 0.3;
} else if (egPart == ${P.pool}) {
  vec2 e = abs(egP) - vec2(2.8, 1.1);
  float rim = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0);
  float water = 1.0 - smoothstep(0.0, 0.05 + egW.x, rim);
  egC = mix(vec3(0.45, 0.42, 0.38), vec3(0.03, 0.27, 0.33), water);
  egRough = mix(0.9, 0.12, water);
  egGlow = mix(egC * 0.07, vec3(0.02, 0.3, 0.36) * step(0.7, egSeed), water);
} else {
  // glass over blue cells
  vec2 d = abs(fract(egP / vec2(1.0, 1.65)) - 0.5);
  egC = mix(vec3(0.018, 0.024, 0.05), vec3(0.32), step(0.48, max(d.x, d.y)));
  egRough = 0.2;
}
diffuseColor.rgb = egC;`,
};

const houseUniforms = (near: THREE.IUniform): Record<string, THREE.IUniform> => ({ uEgNear: near, uEgRoofs: { value: ROOFS.map((h) => new THREE.Color(h)) } });
/** `near`: the distance (m) at which the full shape gives way to the simple one, one uniform for both. Register it with `b.nightGlow(m, 0, 1)`. */
export function houseMaterial(full: boolean, near: THREE.IUniform): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0 });
  m.userData.holes = full; // (between the leaves: streaming/coverWalls.ts)
  return patched(m, `edge-house-1-${full ? 'full' : 'far'}`, houseUniforms(near), HOUSE_VERTEX(full, false), full ? { ...HOUSE_FRAGMENT, pars: `#define EG_FULL\n${HOUSE_FRAGMENT.pars}` } : HOUSE_FRAGMENT);
}
/** What draws the full houses' shadows: the same parts shown, the same storeys. */
export function houseShadow(): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial();
  const v = HOUSE_VERTEX(true, true);
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uEgNear: { value: 0 } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${v.pars}`).replace('#include <begin_vertex>', v.begin);
  };
  m.customProgramCacheKey = () => 'edge-house-1-shadow';
  return m;
}
const ROOF_KINDS = ROOFS.length;
/** Stucco, as painted from tract to tract. */
const STUCCO = [0xc8b093, 0xd3c2a5, 0xbfa58c, 0xc9b9a6, 0xb79d80, 0xd8cdb9, 0xbcae9d, 0xc6a98a];

/** What each house of a row is: a tract is built in one go, so its neighbours share their kinds of roof, their colours and how many have a second storey. */
export function houseLook(h: { x: number; z: number; seed: number }): { bits: number; lift: number; roof: number; paint: string } {
  const tract = Math.floor(h.x / 340) * 7919 + Math.floor(h.z / 340) * 104729;
  const q = (k: number): number => roll(h.seed, k);
  const two = q(1) < (roll(tract, 1) < 0.5 ? 0.72 : 0.1);
  let bits: number = H.house | (q(2) < 0.5 ? H.left : H.right);
  if (q(3) < 0.4) bits |= H.tree;
  if (q(4) < 0.36) bits |= H.backTree;
  if (q(5) < 0.17) bits |= H.palm;
  if (q(6) < 0.24) bits |= H.chimney;
  if (!two && q(7) < 0.4) bits |= H.unit;
  if (q(8) < 0.2) bits |= H.pool;
  if (q(9) < 0.17) bits |= H.panels;
  const roof = Math.floor((roll(tract, 2) + (q(10) < 0.3 ? 0.17 : 0)) * ROOF_KINDS) % ROOF_KINDS;
  return { bits, lift: two ? STOREY : 0, roof, paint: `stucco/${Math.floor(roll(tract, 3) * 3) + Math.floor(q(11) * 4)}` };
}
const paints = new Map<string, [number, number, number]>();
const paintOf = (key: string): [number, number, number] => {
  let c = paints.get(key);
  if (!c) paints.set(key, (c = rgb(STUCCO[Number(key.slice(7)) % STUCCO.length])));
  return c;
};
/** Writes house `h` as instance `i` of a mesh at (ox, oz): its place, its parts, its colours. */
export function putHouse(h: House, i: number, ox: number, oz: number, at: Float32Array, look: Float32Array, stucco: Float32Array): void {
  const a = (-h.deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  at.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, h.x - ox, -0.03 + roll(h.seed, 20) * 0.03, h.z - oz, 1], i * 16);
  const { bits, lift, roof, paint } = houseLook(h);
  look.set([bits, lift, roll(h.seed, 21), roof], i * 4);
  stucco.set(paintOf(paint), i * 3);
}
export function putPalm(p: Palm, i: number, ox: number, oz: number, at: Float32Array, look: Float32Array): void {
  const size = p.h / LONE_PALM.h;
  at.set([size, 0, 0, 0, 0, size, 0, 0, 0, 0, size, 0, p.x - ox - LONE_PALM.x * size, 0, p.z - oz - LONE_PALM.z * size, 1], i * 16);
  look.set([H.palm, 0, 0.5, 0], i * 4);
}
