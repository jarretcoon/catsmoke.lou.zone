/**
 * Fireworks: every star of every shell in the air is one point, all of them in one draw. A shell is a column of four texels (where from, where it opens, how big, which colours) written
 * once when it leaves the roof; where its stars are is worked out by the vertex shader from the time alone, so the sky costs the page nothing but the launches. A shape is a row of
 * directions (SHAPES in realMap/newYearShow.ts): spheres, rings, a seven, a cat.
 */
import * as THREE from 'three';
import { COLORS, SHAPES, riseTime, type Shape, type Shell, type Site } from '../realMap/newYearShow.ts';

export const SLOTS = 256;
export const STARS = 128;
const TRAIL = 3;
/** How fast stars fall and how hard the air stops them, by shape. */
const FLIGHT: Readonly<Record<Shape, readonly [fall: number, stop: number]>> = {
  comet: [9, 1], peony: [4.5, 3], chrysanthemum: [5, 2.5], willow: [7.5, 1.7], ring: [3.4, 3], doubleRing: [3.4, 3], saturateRing: [3.2, 3], bowtieRing: [3, 3], palm: [9, 2.2], salute: [2, 7], seven: [1.6, 3.4], cat: [1.6, 3.4], heart: [1.8, 3.4],
};
const PALETTE: Readonly<Record<keyof typeof COLORS, number>> = { silver: 0xd9e4ff, blue: 0x2f5bff, ice: 0x7fd0ff, gold: 0xffb545, red: 0xff2a2a, green: 0x35f06a, violet: 0x9a45ff, pink: 0xff5fc0, orange: 0xff7a1e, white: 0xffffff };

type V = [number, number, number, number];
/** Points spread evenly along lines (x, y pairs; the shape faces the one who looks). */
function along(lines: ReadonlyArray<ReadonlyArray<readonly [number, number]>>, n: number): V[] {
  const len = (l: ReadonlyArray<readonly [number, number]>): number => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
  const total = lines.reduce((s, l) => s + len(l), 0), out: V[] = [];
  for (let k = 0; k < n; k++) {
    let d = ((k + 0.5) / n) * total;
    const l = lines.find((q) => (d < len(q) ? true : ((d -= len(q)), false))) ?? lines[0];
    for (let i = 0; i + 1 < l.length; i++) {
      const s = Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]);
      if (d <= s || i + 2 === l.length) {
        const u = Math.min(1, d / (s || 1));
        out.push([l[i][0] + (l[i + 1][0] - l[i][0]) * u, l[i][1] + (l[i + 1][1] - l[i][1]) * u, 0, 1]);
        break;
      }
      d -= s;
    }
  }
  return out;
}
const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number, n = 24): Array<[number, number]> => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });

/** The directions of the STARS stars of each shape: x to the right and y up for the one who looks, z toward him, and how fast each is. */
export function shapeTable(): Record<Shape, V[]> {
  let seed = 9;
  const R = (): number => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const ball = (k: number, n: number, w: number): V => {
    const y = 1 - (2 * (k + 0.5)) / n, r = Math.sqrt(1 - y * y), a = k * 2.399963;
    return [Math.cos(a) * r, y, Math.sin(a) * r, w];
  };
  const stars = (f: (k: number) => V): V[] => Array.from({ length: STARS }, (_, k) => f(k));
  /** A ring whose plane is turned `tilt` out of the picture. */
  const hoop = (k: number, n: number, r: number, tilt: number): V => {
    const a = ((k + 0.5) / n) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r * Math.cos(tilt), Math.sin(a) * r * Math.sin(tilt), 1];
  };
  const half = STARS / 2;
  return {
    comet: stars((k) => ball(k, STARS, 1)),
    peony: stars((k) => (k % 4 ? ball(k, STARS, 0.95 + R() * 0.08) : ball(k, STARS, 0.45 + R() * 0.05))),
    chrysanthemum: stars((k) => ball(k, STARS, 0.86 + R() * 0.18)),
    willow: stars((k) => { const [x, y, z] = ball(k, STARS, 1); return [x, y * 0.8 + 0.32, z, 0.6 + R() * 0.42]; }),
    ring: stars((k) => hoop(k, STARS, 1, 0.75)),
    doubleRing: stars((k) => (k < half ? hoop(k, half, 1, 0.95) : hoop(k - half, half, 1, -0.95))),
    saturateRing: stars((k) => (k < 56 ? hoop(k, 56, 1, 0.45) : k < 98 ? hoop(k - 56, 42, 0.7, 0.45) : hoop(k - 98, STARS - 98, 0.38, 0.45))),
    bowtieRing: [...Array.from({ length: half }, (_, k) => hoop(k, half, 1, 0)), ...along([[[0, 0], [-0.72, 0.42], [-0.72, -0.42], [0, 0], [0.72, 0.42], [0.72, -0.42], [0, 0]]], half)],
    palm: stars((k) => { const arm = k % 14, a = (arm / 14) * Math.PI * 2 + 0.3, up = 0.25 + (arm % 3) * 0.3, c = Math.sqrt(1 - up * up); return [Math.cos(a) * c, up, Math.sin(a) * c, 0.3 + (0.7 * Math.floor(k / 14)) / 9]; }),
    salute: stars((k) => ball(k, STARS, 0.3 + R() * 0.7)),
    seven: along([[[-0.62, 0.95], [0.66, 0.95], [0.66, 0.68], [-0.02, -0.95], [-0.36, -0.95], [0.26, 0.62], [-0.62, 0.62], [-0.62, 0.95]]], STARS),
    cat: along([
      [...arc(0, -0.1, 0.82, 0.72, Math.PI * 0.72, Math.PI * 2.28, 30), [0.74, 0.98], [0.2, 0.6], [-0.2, 0.6], [-0.74, 0.98], [-0.63, 0.45]],
      arc(-0.33, 0.08, 0.13, 0.17, 0, Math.PI * 2, 10), arc(0.33, 0.08, 0.13, 0.17, 0, Math.PI * 2, 10),
      [[-0.09, -0.2], [0.09, -0.2], [0, -0.3], [-0.09, -0.2]], [...arc(-0.13, -0.38, 0.13, 0.1, 0, -Math.PI, 6)], [...arc(0.13, -0.38, 0.13, 0.1, 0, -Math.PI, 6)],
      [[-0.45, -0.26], [-1.12, -0.12]], [[-0.45, -0.34], [-1.12, -0.42]], [[0.45, -0.26], [1.12, -0.12]], [[0.45, -0.34], [1.12, -0.42]],
    ], STARS),
    heart: stars((k) => { const a = ((k + 0.5) / STARS) * Math.PI * 2; return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16, 0, 1]; }),
  };
}

const VERT = /* glsl */ `
uniform highp sampler2D uShell;
uniform highp sampler2D uShape;
uniform vec3 uPalette[${Object.keys(COLORS).length}];
uniform float uTime;
uniform float uPx;
uniform float uCalm;
varying vec3 vCol;
varying float vSoft;
float hash(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  int slot = gl_VertexID / ${STARS * TRAIL};
  int k = gl_VertexID - slot * ${STARS * TRAIL};
  int star = k / ${TRAIL};
  float lag = float(k - star * ${TRAIL});
  vec4 from = texelFetch(uShell, ivec2(slot, 0), 0);
  vec4 open = texelFetch(uShell, ivec2(slot, 1), 0);
  vec4 how = texelFetch(uShell, ivec2(slot, 2), 0);
  vec4 look = texelFetch(uShell, ivec2(slot, 3), 0);
  float t = uTime - from.w, rise = open.w, R = how.x, life = how.y;
  gl_Position = vec4(3.0, 3.0, 3.0, 1.0);
  gl_PointSize = 1.0;
  vCol = vec3(0.0);
  vSoft = 0.0;
  if (from.w < 0.0 || t < 0.0 || t > rise + life + 0.3) return;
  float s = float(star), id = s + float(slot) * 131.0;
  vec3 pos, col;
  float size, light;
  vec3 a = uPalette[int(look.x)], b = uPalette[int(look.y)];
  if (t < rise) {
    // on its way up: a bright head and the sparks it sheds
    float back = (s + lag * 0.33) * 0.0062, u = (t - back) / rise;
    if (u < 0.0) return;
    vec3 d = texelFetch(uShape, ivec2(star, 0), 0).xyz;
    pos = mix(from.xyz, open.xyz, 1.0 - (1.0 - u) * (1.0 - u)) + d * back * 5.0 - vec3(0.0, back * back * 8.0, 0.0);
    light = (1.0 - back / 0.8) * (s < 1.0 ? 1.5 : 0.5 * hash(id + floor(t * 20.0)));
    col = mix(vec3(1.0, 0.82, 0.55), a, 0.35);
    size = s < 1.0 ? 3.2 : 1.1;
  } else {
    if (life <= 0.0) return;
    float q = t - rise - lag * 0.055;
    if (q < 0.0 || q > life) return;
    vec4 d = texelFetch(uShape, ivec2(star, int(how.z)), 0);
    float cy = cos(how.w), sy = sin(how.w), stop = look.w, fall = floor(look.z) * 0.1;
    vec3 way = vec3(d.x * cy + d.z * sy, d.y, d.z * cy - d.x * sy);
    pos = open.xyz + way * (R * d.w * (1.0 - exp(-stop * q))) - vec3(0.0, fall * q * q * 0.5 * (1.0 - 0.35 * q / life), 0.0);
    float out1 = 1.0 - smoothstep(life * 0.5, life, q + hash(id) * life * 0.18);
    col = mix(mix(a, b, s < ${(STARS / 2).toFixed(1)} ? 0.0 : 1.0), b, smoothstep(life * 0.45, life * 0.75, q));
    col = mix(col, vec3(1.0), exp(-q * 5.5) * 0.85);
    light = out1 * (lag < 0.5 ? 1.0 : lag < 1.5 ? 0.42 : 0.2);
    size = 3.3;
    if (fract(look.z) > 0.25 && q > life * 0.22) light *= step(0.6, fract(hash(id) + t * (5.0 + 4.0 * hash(id + 7.0)))) * 1.9; // (it twinkles)
    if (star == 0 && lag < 0.5) {
      // the flash it opens with lights the smoke round it
      pos = open.xyz; size = R * 1.35; light = exp(-q * 7.0) * 0.3 * (1.0 - uCalm); vSoft = 1.0; col = mix(a, vec3(1.0), 0.5);
    }
  }
  vec4 mv = viewMatrix * vec4(pos, 1.0);
  if (mv.z > -1.0) return;
  float px = size * uPx / -mv.z;
  gl_PointSize = clamp(px, 1.7, vSoft > 0.5 ? 420.0 : 30.0);
  // far off all of a shell's stars fall on a few pixels: they share the light instead of adding up to a white blot
  float near1 = clamp(R * uPx / -mv.z / 60.0, 0.16, 1.0);
  vCol = col * light * (vSoft > 0.5 ? near1 : 1.75 * clamp(0.45 + px * 0.35, 0.5, 1.0) * near1);
  gl_Position = projectionMatrix * mv;
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999); // the far ones stand beyond the end of the world
}`;
const FRAG = /* glsl */ `
varying vec3 vCol;
varying float vSoft;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = dot(q, q);
  if (d > 1.0) discard;
  float a = vSoft > 0.5 ? (1.0 - d) * (1.0 - d) : exp(-d * 3.2) * (1.0 - d * d);
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

export class Fireworks {
  readonly points: THREE.Points;
  private readonly shell = new Float32Array(SLOTS * 4 * 4);
  private readonly shellTex: THREE.DataTexture;
  private readonly material: THREE.ShaderMaterial;
  private readonly until = new Float32Array(SLOTS);
  private last = 0;
  private readonly scene: THREE.Scene;
  /** No flashes and no twinkling. */
  calm = false;
  /** Seconds on its own clock. */
  now = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    const table = shapeTable(), shapes = new Float32Array(STARS * SHAPES.length * 4);
    SHAPES.forEach((s, row) => table[s].forEach((v, k) => shapes.set(v, (row * STARS + k) * 4)));
    const tex = (data: Float32Array, w: number, h: number): THREE.DataTexture => {
      const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
      t.needsUpdate = true;
      return t;
    };
    for (let i = 0; i < SLOTS; i++) this.shell[i * 4 + 3] = -1;
    this.shellTex = tex(this.shell, SLOTS, 4);
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { uShell: { value: this.shellTex }, uShape: { value: tex(shapes, STARS, SHAPES.length) }, uPalette: { value: Object.keys(COLORS).map((c) => new THREE.Color(PALETTE[c as keyof typeof COLORS])) }, uTime: { value: 0 }, uPx: { value: 700 }, uCalm: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(SLOTS * STARS * TRAIL), 1)); // (the shader counts the points itself)
    this.points = new THREE.Points(g, this.material);
    this.points.name = 'fireworks';
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.points.frustumCulled = false;
    this.points.renderOrder = 50;
    scene.add(this.points);
  }

  /** Sends `s` up from `site`, to be seen from (x, z). Returns where and when (on its own clock) it opens. */
  launch(s: Shell, site: Site, x: number, z: number): { x: number; y: number; z: number; at: number } {
    let slot = 0;
    for (let i = 0; i < SLOTS; i++) {
      if (this.until[i] <= this.now) {
        slot = i;
        break;
      }
      if (this.until[i] < this.until[slot]) slot = i;
    }
    const rise = riseTime(s.up), ox = site.x + s.dx, oz = site.z + s.dz, oy = site.y + s.up, [fall, stop] = FLIGHT[s.shape];
    const put = (row: number, ...v: number[]): void => this.shell.set(v, (row * SLOTS + slot) * 4);
    put(0, site.x + s.dx * 0.35, site.y, site.z + s.dz * 0.35, this.now);
    put(1, ox, oy, oz, rise);
    put(2, s.r, s.life, SHAPES.indexOf(s.shape), Math.atan2(x - ox, z - oz));
    put(3, COLORS[s.a], COLORS[s.b], Math.round(fall * 10) + (s.strobe && !this.calm ? 0.5 : 0), stop);
    this.until[slot] = this.now + rise + s.life + 0.3;
    this.last = Math.max(this.last, slot);
    this.shellTex.needsUpdate = true;
    return { x: ox, y: oy, z: oz, at: this.now + rise };
  }

  tick(dt: number, camera: THREE.PerspectiveCamera, height: number): void {
    this.now += dt;
    this.material.uniforms.uTime.value = this.now;
    this.material.uniforms.uCalm.value = this.calm ? 1 : 0;
    this.material.uniforms.uPx.value = height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    this.points.geometry.setDrawRange(0, (this.last + 1) * STARS * TRAIL);
  }

  /** Nothing left in the air. */
  get dark(): boolean {
    return this.until.every((u) => u <= this.now);
  }

  dispose(): void {
    this.scene.remove(this.points);
    this.points.geometry.dispose();
    this.material.dispose();
    this.shellTex.dispose();
    (this.material.uniforms.uShape.value as THREE.Texture).dispose();
  }
}
