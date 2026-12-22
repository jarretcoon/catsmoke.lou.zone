/**
 * What runs on the screen over the crowd: "Nine Lives", a show of our own about the nine nights Lou has seen. Every scene is a function of the way a guest
 * looks (d: x right, y up, -z to the stage) and of its own time; the change from one to the next runs across the dome as a wipe. No footage and nobody else's pictures.
 */

export interface Scene {
  name: string;
  /** How long it runs (s). */
  len: number;
  /** The light it throws on the crowd, from its start to its end. */
  from: readonly [number, number, number];
  to: readonly [number, number, number];
  /** Wind and rumble (0 to 1), and the chord under it (semitones over A1) with its loudness. */
  wind: number;
  rumble: number;
  chord: readonly number[];
  gain: number;
  /** Beats a minute of the drum, 0 for none. */
  beat: number;
}
/** Scene 0 is the hall at rest: the title, before and after a show. The show is the rest, in order. */
export const SCENES: readonly Scene[] = [
  { name: 'Nine Lives', len: 0, from: [0.1, 0.17, 0.34], to: [0.1, 0.17, 0.34], wind: 0, rumble: 0, chord: [0, 7, 12, 19], gain: 0.25, beat: 0 },
  { name: 'First light', len: 24, from: [0.03, 0.04, 0.09], to: [0.4, 0.5, 0.95], wind: 0.25, rumble: 0.35, chord: [0, 12, 19, 24], gain: 0.6, beat: 0 },
  { name: 'Red rocks', len: 26, from: [0.3, 0.14, 0.12], to: [1.05, 0.72, 0.42], wind: 0.35, rumble: 0.1, chord: [5, 12, 17, 21], gain: 0.7, beat: 0 },
  { name: 'The reef', len: 26, from: [0.05, 0.42, 0.62], to: [0.06, 0.3, 0.7], wind: 0.12, rumble: 0.2, chord: [-4, 8, 15, 20], gain: 0.7, beat: 0 },
  { name: 'The storm', len: 24, from: [0.13, 0.15, 0.2], to: [0.2, 0.22, 0.3], wind: 1, rumble: 0.9, chord: [-2, 5, 10, 13], gain: 0.5, beat: 0 },
  { name: 'Northern sky', len: 24, from: [0.05, 0.4, 0.26], to: [0.16, 0.42, 0.5], wind: 0.2, rumble: 0, chord: [3, 10, 15, 22], gain: 0.75, beat: 0 },
  { name: 'Neon', len: 28, from: [0.75, 0.2, 0.62], to: [0.6, 0.32, 0.85], wind: 0.45, rumble: 0.25, chord: [0, 7, 12, 15], gain: 0.7, beat: 112 },
  { name: 'The big cat', len: 24, from: [0.5, 0.34, 0.08], to: [0.8, 0.5, 0.12], wind: 0.1, rumble: 0.55, chord: [-7, 5, 12, 17], gain: 0.8, beat: 0 },
  { name: 'Yarn', len: 20, from: [0.7, 0.2, 0.24], to: [0.85, 0.35, 0.3], wind: 0.1, rumble: 0.1, chord: [0, 7, 16, 19], gain: 0.8, beat: 96 },
  { name: 'Ninth life', len: 30, from: [0.4, 0.3, 0.55], to: [0.9, 0.7, 0.5], wind: 0.15, rumble: 0.5, chord: [5, 12, 16, 24], gain: 0.9, beat: 120 },
];
export const SHOW_LEN = SCENES.reduce((a, s) => a + s.len, 0);
export const SHOW_NAME = 'Nine Lives';

/** The scene at a moment of the show, and how far it has run (s). */
export function sceneAt(t: number): [number, number] {
  let left = t;
  for (let i = 1; i < SCENES.length; i++) {
    if (left < SCENES[i].len) return [i, left];
    left -= SCENES[i].len;
  }
  return [SCENES.length - 1, SCENES[SCENES.length - 1].len];
}
/** The moments lightning strikes in the storm (s into it) and where on the screen (radians right of the stage). */
export const BOLTS: ReadonlyArray<readonly [number, number]> = [[3.2, -0.5], [6.1, 0.7], [8.4, -1.4], [11, 0.15], [13.1, 1.2], [15.4, -0.8], [17.2, 0.5], [19.6, -0.1], [21.4, 0.9]];

export const SCENES_GLSL = /* glsl */ `
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return s;
}
float line(float d, float w) { return exp(-d * d / (w * w)); }

/** Stars on the dome, sharp from every seat: one a cell of a grid in bearing and height. */
vec3 stars(vec3 d, float scale, float t) {
  vec2 q = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0)));
  float row = floor(q.y * scale);
  float n = max(6.0, floor(6.2831853 * scale * max(0.05, cos((row + 0.5) / scale))));
  vec2 g = vec2(q.x / 6.2831853 * n, q.y * scale);
  vec2 id = vec2(mod(floor(g.x), n), row);
  vec2 f = fract(g) - 0.5 - (vec2(h2(id + 3.1), h2(id + 7.7)) - 0.5) * 0.7;
  float m = h2(id);
  float tw = 0.65 + 0.35 * sin(t * (1.0 + 3.0 * m) + m * 60.0);
  float r = 0.035 + 0.07 * m * m;
  return mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.8, 0.6), h2(id + 1.7)) * smoothstep(r, r * 0.35, length(f)) * step(0.45, m) * tw;
}

// 0: the hall at rest. Slow rings of light round the title
vec3 sRest(vec3 d, float t) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.x, -d.z);
  vec3 c = mix(vec3(0.015, 0.03, 0.09), vec3(0.03, 0.1, 0.24), smoothstep(-0.3, 1.2, el));
  c += stars(d, 26.0, t) * 0.8;
  vec2 q = vec2(az, el - 0.42);
  float r = length(q * vec2(0.82, 1.0));
  for (int i = 0; i < 4; i++) {
    float k = fract(t * 0.03 + float(i) * 0.25);
    c += mix(vec3(0.05, 0.4, 1.0), vec3(0.1, 0.95, 0.7), k) * line(r - 0.35 - k * 1.5, 0.012 + 0.03 * k) * (1.0 - k) * 0.9;
  }
  vec2 uv = q / vec2(1.5, 0.375) + 0.5;
  if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) c = mix(c, vec3(1.0, 0.95, 0.86) * 1.15, texture2D(uTitle, uv).r);
  return c;
}

// 1: out of the dark into a field of stars that starts to move
vec3 sWarp(vec3 d, float t) {
  float go = smoothstep(7.0, 17.0, t);
  vec3 c = stars(d, 34.0, t) * (1.0 - go) * smoothstep(0.0, 4.0, t) + stars(d.zyx, 60.0, t) * 0.4 * (1.0 - go) * smoothstep(1.0, 6.0, t);
  vec3 f = normalize(vec3(0.0, 0.42, -1.0));
  vec3 u = normalize(cross(vec3(1.0, 0.0, 0.0), f));
  float a = atan(dot(d, u), d.x);
  float r = acos(clamp(dot(d, f), -1.0, 1.0));
  float sp = go * (t - 7.0);
  for (int k = 0; k < 3; k++) {
    float n = 90.0 + 70.0 * float(k);
    float id = floor((a / 6.2831853 + 0.5) * n);
    float m = h1(id + float(k) * 91.0);
    float x = fract(m * 7.3 + sp * (0.1 + 0.22 * m) - log(r + 0.03) * 0.42);
    float w = abs(fract((a / 6.2831853 + 0.5) * n) - 0.5);
    float tail = smoothstep(0.0, 0.03 + 0.25 * go, x) * smoothstep(0.06 + 0.5 * go, 0.03, x);
    c += mix(vec3(0.45, 0.65, 1.0), vec3(1.0, 0.75, 0.95), m) * tail * smoothstep(0.3, 0.0, w) * smoothstep(0.03, 0.5, r) * go * 1.1;
  }
  c += vec3(0.6, 0.8, 1.0) * exp(-r * 5.0) * go * (0.5 + 0.8 * smoothstep(17.0, 24.0, t));
  return c;
}

// 2: sunrise over red sandstone
vec3 sRocks(vec3 d, float t) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.x, -d.z);
  float k = smoothstep(0.0, 22.0, t);
  vec3 sun = normalize(vec3(0.28, -0.02 + 0.42 * k, -1.0));
  float sd = dot(d, sun);
  vec3 low = mix(vec3(0.5, 0.16, 0.12), vec3(1.0, 0.66, 0.34), k);
  vec3 high = mix(vec3(0.03, 0.05, 0.16), vec3(0.16, 0.36, 0.72), k);
  vec3 c = mix(low, high, pow(clamp(el * 0.95 + 0.08, 0.0, 1.0), 0.55));
  c += vec3(1.0, 0.6, 0.25) * (pow(max(sd, 0.0), 10.0) * 0.45 + pow(max(sd, 0.0), 300.0) * 1.1);
  c += vec3(1.0, 0.92, 0.7) * smoothstep(0.9985, 0.9991, sd) * 1.6;
  float cl = fbm(vec2(az * 1.6 + t * 0.012, el * 5.0 + 3.0));
  c = mix(c, mix(vec3(0.55, 0.22, 0.25), vec3(1.0, 0.78, 0.6), k) * (0.8 + 0.5 * pow(max(sd, 0.0), 3.0)), smoothstep(0.5, 0.78, cl) * smoothstep(0.04, 0.3, el) * smoothstep(1.35, 0.7, el) * 0.8);
  // three walls of rock, the near ones darker and taller
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float x = az * (2.2 - 0.5 * fi) + 11.0 * fi + t * 0.004 * (1.0 + fi);
    float butte = fbm(vec2(x, 1.0 + fi));
    float top = 0.2 - 0.075 * fi + 0.2 * smoothstep(0.42, 0.62, butte) + 0.05 * vn(vec2(x * 7.0, 2.0)) - 0.02 * fi;
    if (el < top) {
      float band = 0.5 + 0.5 * sin((el * 70.0 + 5.0 * vn(vec2(x * 1.5, el * 9.0))) * (1.0 - 0.15 * fi));
      vec3 rock = mix(vec3(0.36, 0.11, 0.06), vec3(0.72, 0.33, 0.17), band * 0.6 + 0.4 * vn(vec2(x * 22.0, el * 40.0)));
      float lit = 0.25 + 0.95 * k * (0.45 + 0.55 * smoothstep(-0.2, 0.25, vn(vec2(x * 6.0, 9.0)) - vn(vec2(x * 6.0 + 0.6, 9.0))));
      rock = mix(rock * lit * mix(vec3(0.9, 0.6, 0.8), vec3(1.15, 1.0, 0.85), k), low * 0.8, 0.42 - 0.19 * fi);
      c = rock;
    }
  }
  // the desert floor, brush in rows toward the horizon
  if (el < 0.0) {
    float z = 1.0 / max(0.015, -d.y);
    vec2 g = d.xz * z;
    vec3 sand = mix(vec3(0.3, 0.12, 0.08), vec3(0.85, 0.52, 0.32), k) * (0.75 + 0.35 * fbm(g * 1.7));
    vec2 id = floor(g * 1.3);
    float bush = smoothstep(0.34, 0.1, length(fract(g * 1.3) - 0.5 - 0.25 * (vec2(h2(id), h2(id + 4.0)) - 0.5))) * step(0.6, h2(id + 9.0));
    sand = mix(sand, vec3(0.1, 0.12, 0.06) * (0.5 + k), bush * smoothstep(26.0, 6.0, z));
    c = mix(sand, low * 0.8, smoothstep(3.0, 30.0, z) * 0.7);
  }
  return c;
}

// 3: under water: rays from the surface, jellyfish, a shoal
vec3 sReef(vec3 d, float t) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.x, -d.z);
  vec3 c = mix(vec3(0.0, 0.05, 0.16), vec3(0.02, 0.42, 0.66), smoothstep(-0.4, 1.3, el));
  vec2 up = d.xz / max(d.y + 0.35, 0.12);
  float ca = pow(abs(sin(fbm(up * 1.4 + t * 0.08) * 9.0 + t * 0.6)), 6.0);
  c += vec3(0.35, 0.8, 0.9) * ca * smoothstep(0.55, 1.35, el) * 0.9;
  float ray = vn(vec2(atan(d.x, -d.z + 0.6) * 9.0 + sin(t * 0.13) * 0.6, t * 0.12));
  c += vec3(0.12, 0.4, 0.5) * smoothstep(0.5, 0.95, ray) * smoothstep(-0.2, 1.2, el) * 0.6;
  // the shoal: a ribbon of little silver darts that winds round the dome
  float mid = 0.42 + 0.22 * sin(az * 1.3 - t * 0.25) + 0.06 * sin(az * 5.0 + t);
  float in_ = smoothstep(0.24, 0.05, abs(el - mid));
  vec2 g = vec2(az * 24.0 - t * 1.7, (el - mid) * 46.0);
  vec2 id = floor(g);
  vec2 q = fract(g) - 0.5 - 0.4 * (vec2(h2(id), h2(id + 5.0)) - 0.5);
  float body = smoothstep(0.02, -0.02, length(q * vec2(1.0, 2.6 + abs(q.x) * 4.0)) - 0.3);
  c = mix(c, vec3(0.55, 0.85, 0.95) * (0.5 + 0.6 * h2(id + 2.0)), body * in_ * step(0.35, h2(id + 8.0)));
  // jellyfish: a bell that beats, with trailing arms
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float ja = -1.9 + 0.62 * fi + 0.16 * sin(t * 0.11 + fi * 2.0);
    float je = 0.28 + 0.5 * h1(fi + 3.0) + 0.1 * sin(t * 0.17 + fi * 1.7) + 0.006 * t;
    float size = 0.085 + 0.09 * h1(fi + 9.0);
    vec2 p = vec2((az - ja) * cos(je), el - je) / size;
    if (abs(p.x) > 1.9 || p.y > 1.4 || p.y < -4.2) continue;
    float beat = sin(t * 1.7 + fi * 1.9);
    float w = 1.0 + 0.12 * beat;
    vec3 tint = mix(vec3(0.95, 0.5, 0.85), vec3(0.45, 0.75, 1.0), h1(fi + 5.0));
    float dome = length(vec2(p.x / w, max(p.y, p.y * 2.6)));
    float bell = smoothstep(1.0, 0.94, dome);
    float rim = line(dome - 0.95, 0.07) + 0.5 * line(abs(p.x / w) - 0.45 - 0.1 * p.y, 0.06) * bell;
    c = mix(c, c * 0.55 + tint * 0.4, bell * 0.8);
    c += tint * rim * 0.85;
    for (int k = 0; k < 4; k++) {
      float x0 = (float(k) - 1.5) * 0.36 * w;
      float yy = -p.y;
      float wav = x0 + 0.16 * yy * sin(yy * 1.7 - t * 1.6 + float(k) * 1.3) * 0.5;
      c += tint * line(p.x - wav, 0.035 + 0.02 * yy) * smoothstep(0.15, 0.45, yy) * smoothstep(3.8, 1.2, yy) * 0.6;
    }
  }
  vec3 b = d * 1.0;
  float bub = stars(normalize(vec3(b.x, b.y, b.z)), 30.0, t).g;
  c += vec3(0.4, 0.7, 0.8) * bub * 0.2;
  if (el < 0.02) c = mix(c, vec3(0.0, 0.07, 0.12) + vec3(0.25, 0.1, 0.2) * smoothstep(0.45, 0.8, fbm(vec2(az * 14.0, el * 16.0))), smoothstep(0.03, -0.1, el + 0.08 * vn(vec2(az * 11.0, 1.0))));
  return c;
}

// 4: a thunderhead overhead, rain, lightning
vec3 sStorm(vec3 d, float t) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.x, -d.z);
  vec2 p = d.xz / max(d.y + 0.22, 0.09);
  vec2 roll = vec2(t * 0.05, t * 0.12);
  float a = fbm(p * 0.8 + roll);
  float b = fbm(p * 1.9 - roll * 1.4 + a * 1.6);
  float cl = a * 0.6 + b * 0.55;
  vec3 c = mix(vec3(0.02, 0.025, 0.04), vec3(0.3, 0.33, 0.4), smoothstep(0.28, 0.85, cl));
  c = mix(c, vec3(0.16, 0.2, 0.2), smoothstep(0.35, 0.0, el) * 0.7);
  float lit = uBolt.x;
  float near = exp(-pow((az - uBolt.y) * 1.4, 2.0));
  c += vec3(0.6, 0.68, 1.0) * lit * (0.18 + near * (0.4 + 0.9 * smoothstep(0.35, 0.8, cl)));
  // the bolt itself, forked
  float x = az - uBolt.y;
  float yy = clamp(1.0 - el / 0.95, 0.0, 1.0);
  float path = 0.16 * (fbm(vec2(el * 7.0, uBolt.z)) - 0.5) * 2.0 * (0.3 + yy) + 0.03 * (vn(vec2(el * 46.0, uBolt.z)) - 0.5);
  float path2 = path + 0.22 * max(0.0, yy - 0.45) + 0.05 * (vn(vec2(el * 30.0, uBolt.z + 7.0)) - 0.5);
  float on = lit * step(el, 0.95) * step(-0.05, el);
  c += vec3(0.85, 0.9, 1.0) * on * (1.7 * line(x - path, 0.0045) + 0.35 * line(x - path, 0.03) + 0.8 * line(x - path2, 0.003) * step(0.45, yy));
  // rain
  float rn = h1(floor(az * 210.0));
  float fall = fract(el * 2.2 + t * (1.5 + rn) + rn * 9.0);
  c += vec3(0.3, 0.36, 0.42) * smoothstep(0.93, 1.0, fall) * step(0.5, rn) * 0.5 * smoothstep(1.2, 0.3, el);
  if (el < 0.03) c = mix(c, vec3(0.01, 0.012, 0.016) + vec3(0.25, 0.3, 0.45) * lit * near * 0.5, smoothstep(0.03, 0.0, el - 0.03 * vn(vec2(az * 18.0, 3.0))));
  return c;
}

// 5: the northern lights over a lake
vec3 sNorth(vec3 d, float t) {
  float el0 = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.x, -d.z);
  float shore = 0.06;
  float el = el0 < shore ? 2.0 * shore - el0 : el0;
  if (el0 < shore) az += 0.02 * sin(el0 * 160.0 + t * 2.0) * (shore - el0) * 6.0;
  vec3 e = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
  vec3 c = mix(vec3(0.01, 0.035, 0.07), vec3(0.004, 0.008, 0.03), smoothstep(0.0, 1.0, el));
  c += stars(e, 42.0, t) * 0.8;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float x = az * (1.1 + 0.25 * fi) + fi * 2.7;
    float foot = 0.3 + 0.13 * fi + 0.17 * sin(x * 1.4 + t * 0.12 + fi) + 0.1 * (fbm(vec2(x * 1.7 + t * 0.05, fi)) - 0.5);
    float up = el - foot;
    float folds = 0.35 + 0.65 * vn(vec2(x * 13.0 + 2.0 * sin(t * 0.2 + x * 2.0), t * 0.25 + fi));
    float cur = smoothstep(-0.02, 0.025, up) * exp(-max(up, 0.0) * (3.4 - 0.4 * fi)) * folds;
    c += mix(vec3(0.08, 1.0, 0.45), vec3(0.55, 0.16, 0.9), smoothstep(0.02, 0.55, up)) * cur * 0.75 * smoothstep(0.0, 5.0, t);
  }
  float hill = shore + 0.1 * fbm(vec2(az * 3.0, 5.0)) + 0.05 * vn(vec2(az * 9.0, 1.0));
  float pine = hill + 0.02 * abs(fract(az * 40.0) - 0.5) * (0.5 + h1(floor(az * 40.0)));
  if (el < pine) c = vec3(0.004, 0.012, 0.016);
  if (el0 < shore) c = c * vec3(0.55, 0.65, 0.7) + vec3(0.0, 0.004, 0.008);
  return c;
}

/** One letter-sized sign of the neon scene in its own square (-1 to 1): the shapes are ours. */
float neon(vec2 p, float k) {
  float r = length(p);
  if (k < 1.0) return min(abs(r - 0.7), min(abs(length(p - vec2(-0.25, 0.2)) - 0.1), abs(length(p - vec2(0.25, 0.2)) - 0.1))); // a round face
  if (k < 2.0) { // a paw
    float a = abs(length((p - vec2(0.0, -0.2)) * vec2(0.9, 1.1)) - 0.36);
    for (int i = 0; i < 4; i++) a = min(a, abs(length(p - vec2(-0.48 + 0.32 * float(i), 0.33 + (i == 1 || i == 2 ? 0.16 : 0.0))) - 0.13));
    return a;
  }
  if (k < 3.0) return min(abs(abs(p.x) * 0.9 + abs(p.y) * 0.62 - 0.5), abs(r - 0.86)); // a diamond in a ring
  if (k < 4.0) { // a glass with an olive
    float a = p.y > 0.0 ? abs(abs(p.x) - p.y * 0.8) * 0.78 : (p.y > -0.65 ? abs(p.x) : 9.0);
    a = min(a, max(abs(p.y - 0.75), abs(p.x) - 0.6));
    a = min(a, max(abs(p.y + 0.65), abs(p.x) - 0.35));
    return min(a, abs(length(p - vec2(0.12, 0.45)) - 0.1));
  }
  float a = atan(p.x, p.y); // a star
  float s = cos(floor(0.5 + a / 1.2566371) * 1.2566371 - a) * r;
  return abs(s - 0.42);
}

// 6: low over a city of light, signs coming at the crowd
vec3 sNeon(vec3 d, float t) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.x, -d.z);
  vec3 c = mix(vec3(0.2, 0.03, 0.18), vec3(0.01, 0.01, 0.045), smoothstep(-0.05, 0.9, el));
  c += stars(d, 40.0, t) * 0.35 * smoothstep(0.25, 0.8, el);
  float go = t * 9.0;
  if (d.y < -0.004) {
    float z = 14.0 / -d.y;
    vec2 g = vec2(d.x, d.z) * z;
    g.y -= go;
    float fade = exp(-z * 0.006);
    vec2 bl = abs(fract(g / 36.0) - 0.5) * 36.0;
    float road = max(line(bl.x - 18.0, 0.8), line(bl.y - 18.0, 0.8));
    vec2 id = floor(g / 4.0);
    float win = step(0.62, h2(id)) * smoothstep(0.42, 0.2, max(abs(fract(g.x / 4.0) - 0.5), abs(fract(g.y / 4.0) - 0.5)));
    c = vec3(0.012, 0.01, 0.03) + mix(vec3(1.0, 0.7, 0.35), mix(vec3(0.2, 0.8, 1.0), vec3(1.0, 0.25, 0.7), h2(id + 3.0)), step(0.45, h2(id + 6.0))) * win * 0.55 * fade;
    c += vec3(1.0, 0.55, 0.2) * road * 0.5 * fade;
    float car = step(0.86, h1(floor(g.y / 7.0 + t * 1.5 * sign(g.x)) + floor(g.x / 36.0) * 13.0));
    c += (g.x > 0.0 ? vec3(1.0, 0.2, 0.12) : vec3(1.0, 0.95, 0.8)) * car * line(bl.x - 17.0, 0.35) * fade;
  } else {
    // towers along both sides of the way
    for (int i = 0; i < 9; i++) {
      float z = mod(float(i) * 34.0 - go, 306.0) + 12.0;
      float id = floor((float(i) * 34.0 - go) / 306.0) * 9.0 + float(i);
      for (int s = 0; s < 2; s++) {
        float side = s == 0 ? -1.0 : 1.0;
        float m = h1(id * 2.0 + float(s) + 40.0);
        vec2 p = vec2(d.x, d.y) / max(-d.z, 0.02) * z;
        if (d.z > -0.02) continue;
        float w = 9.0 + 7.0 * m;
        float x = p.x - side * (34.0 + 10.0 * m);
        float top = 24.0 + 60.0 * h1(id + 7.0 + float(s) * 3.0) - 14.0;
        if (abs(x) < w && p.y < top) {
          float dim = exp(-z * 0.009);
          vec2 q = vec2(x, p.y) / vec2(2.2, 3.0);
          vec3 hue = 0.5 + 0.5 * cos(6.2831853 * (m + vec3(0.0, 0.33, 0.67)));
          float win = step(0.45, h2(floor(q) + id)) * step(0.2, fract(q.x)) * step(0.35, fract(q.y));
          c = mix(c, vec3(0.015, 0.012, 0.035) + hue * win * 0.35 * dim + hue * (line(abs(x) - w, 0.5) + line(p.y - top, 0.6)) * 1.3 * dim, dim);
        }
      }
    }
  }
  // the signs: they swell as they pass over
  for (int i = 0; i < 6; i++) {
    float u = fract(t * 0.075 + float(i) / 6.0);
    float id = floor(t * 0.075 + float(i) / 6.0) * 6.0 + float(i);
    float m = h1(id + 21.0);
    float r = 0.12 + 1.35 * u * u;
    float a = (m - 0.5) * 2.4;
    vec3 ax = normalize(vec3(sin(a) * r * 1.3, 0.16 + 1.05 * r * cos(a) * 0.8, -1.0));
    float size = 0.05 + 0.24 * u * u;
    vec3 rx = normalize(cross(ax, vec3(0.0, 1.0, 0.0)));
    vec3 ry = cross(rx, ax);
    float f = dot(d, ax);
    if (f < 0.6) continue;
    vec2 p = vec2(dot(d, rx), dot(d, ry)) / (f * size);
    if (abs(p.x) > 1.6 || abs(p.y) > 1.6) continue;
    float w = neon(p, mod(id, 5.0));
    vec3 hue = 0.55 + 0.45 * cos(6.2831853 * (m * 1.7 + vec3(0.0, 0.33, 0.67)));
    float buzz = 0.85 + 0.15 * step(0.1, fract(t * 3.0 + m * 9.0));
    float show = smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.86, u) * buzz;
    c += (hue * (1.2 * line(w, 0.045) + 0.3 * line(w, 0.16)) + vec3(0.7) * line(w, 0.018)) * show;
  }
  return c;
}

// 7: a cat as big as the sky looks in
vec3 sCat(vec3 d, float t) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.x, -d.z);
  vec2 p = vec2(az * cos(el * 0.55), el - 0.56);
  float fur = fbm(vec2(p.x * 30.0 + p.y * 9.0 * sign(p.x), p.y * 7.0));
  float stripe = smoothstep(0.35, 0.75, sin(p.y * 17.0 + 3.0 * abs(p.x) * 2.2 + 1.8 * fbm(p * 3.0)) * 0.5 + 0.5);
  vec3 coat = mix(vec3(0.3, 0.17, 0.075), vec3(0.09, 0.045, 0.02), stripe * smoothstep(0.1, 0.5, length(p - vec2(0.0, -0.2)))) * (0.45 + 0.9 * fur);
  coat = mix(coat, vec3(0.42, 0.33, 0.24) * (0.5 + 0.8 * fur), smoothstep(0.42, 0.2, length((p - vec2(0.0, -0.42)) * vec2(0.85, 1.3))));
  float come = smoothstep(0.0, 6.0, t);
  vec3 c = coat * (0.14 + 0.5 * come) * smoothstep(1.75, 0.6, length(p * vec2(0.8, 1.0)));
  float blink = smoothstep(2.0, 4.5, t) * (1.0 - smoothstep(0.0, 0.09, 0.09 - abs(fract(t / 7.3) - 0.95)) * step(5.0, t));
  vec2 look = vec2(0.09 * sin(t * 0.45), 0.05 * sin(t * 0.31) - 0.02);
  for (int s = 0; s < 2; s++) {
    float side = s == 0 ? -1.0 : 1.0;
    vec2 q = p - vec2(side * 0.47, 0.1);
    q.x *= side;
    vec2 r = vec2(q.x * 0.96 + q.y * 0.2, q.y - q.x * 0.24);
    float open = 0.235 * blink * (1.0 - pow(abs(r.x) / 0.36, 2.2));
    float lid = open - abs(r.y);
    c = mix(c, vec3(0.012, 0.007, 0.005), smoothstep(-0.055, -0.015, lid) * step(abs(r.x), 0.42));
    if (lid > 0.0 && abs(r.x) < 0.36) {
      vec2 i = q - look * vec2(side, 1.0);
      float rr = length(i);
      float an = atan(i.y, i.x);
      vec3 iris = mix(vec3(0.95, 0.72, 0.12), vec3(0.35, 0.55, 0.1), smoothstep(0.08, 0.22, rr)) * (0.55 + 0.75 * vn(vec2(an * 22.0, rr * 14.0)));
      iris *= smoothstep(0.268, 0.235, rr) * 1.25 + 0.06;
      float wide = mix(0.1, 0.022, smoothstep(6.0, 11.0, t) * (1.0 - smoothstep(16.0, 18.0, t)));
      float pup = length(vec2(i.x / wide, i.y / 0.19));
      iris *= smoothstep(0.92, 1.06, pup);
      iris += vec3(1.0, 0.98, 0.92) * (smoothstep(0.045, 0.035, length(i - vec2(-0.075 * side, 0.09))) + 0.45 * smoothstep(0.022, 0.014, length(i - vec2(0.07 * side, -0.07))));
      c = iris * smoothstep(0.0, 0.035, lid);
    }
  }
  // the nose, the mouth's line, the whiskers
  vec2 n = p - vec2(0.0, -0.27);
  float nose = max(abs(n.x) * 0.95 + n.y * 0.55 * -1.0 - 0.055, n.y - 0.045);
  c = mix(c, vec3(0.42, 0.16, 0.14) * (0.8 + 0.3 * vn(p * 60.0)) * (0.4 + come), smoothstep(0.008, -0.006, nose));
  c *= 1.0 - 0.8 * line(n.x, 0.007) * step(n.y, -0.06) * step(-0.17, n.y);
  c *= 1.0 - 0.75 * line(n.y + 0.17 + 0.5 * pow(abs(abs(n.x) - 0.1), 1.6) * -1.0 + 0.02, 0.008) * step(abs(n.x), 0.24);
  for (int i = 0; i < 5; i++) {
    float k = float(i) - 2.0;
    float x = abs(p.x) - 0.17;
    float y = p.y + 0.36 - k * 0.028 - x * k * 0.13 - 0.1 * x + 0.16 * x * x + 0.006 * sin(t * 2.0 + k);
    c += vec3(0.9, 0.86, 0.78) * line(y, 0.0035 + 0.002 * (1.0 - x)) * step(0.0, x) * smoothstep(1.15, 0.75, x) * 0.75 * (0.3 + come * 0.7);
  }
  return c;
}

// 8: threads of yarn winding over the dome
vec3 sYarn(vec3 d, float t) {
  vec3 c = vec3(0.05, 0.012, 0.03);
  float best = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float a = fi * 1.9 + t * (0.07 + 0.02 * fi);
    vec3 ax = normalize(vec3(sin(a), 0.55 + 0.5 * sin(fi * 2.3 + t * 0.1), cos(a)));
    vec3 u = normalize(cross(ax, vec3(0.3, 1.0, 0.1)));
    float lat = asin(clamp(dot(d, ax), -1.0, 1.0));
    float lon = atan(dot(d, cross(ax, u)), dot(d, u));
    float wind = lat * 15.0 + lon * 0.6 + 0.5 * sin(lon * 3.0 + fi);
    float id = floor(wind);
    float w = fract(wind) - 0.5;
    float grow = smoothstep(0.0, 0.05, t * 0.12 * (1.0 + 0.2 * fi) - h1(id + fi * 17.0) * 0.9);
    if (abs(w) < 0.42 && grow > 0.0 && h1(id * 3.1 + fi) > 0.42) {
      float round_ = sqrt(max(0.0, 1.0 - w * w / 0.1764));
      float ply = 0.72 + 0.28 * sin(lon * 190.0 + w * 9.0);
      vec3 hue = i == 0 ? vec3(0.95, 0.13, 0.2) : i == 1 ? vec3(1.0, 0.45, 0.12) : i == 2 ? vec3(0.98, 0.32, 0.5) : i == 3 ? vec3(0.95, 0.75, 0.3) : vec3(0.45, 0.2, 0.75);
      float z = round_ + fi * 0.01;
      c = mix(c, hue * (0.18 + 0.95 * round_) * ply, grow);
      best = z;
    } else c *= mix(1.0, 0.8, grow * smoothstep(0.5, 0.42, abs(w)));
  }
  c *= 0.85 + 0.25 * sin(t * 10.05) * step(8.0, t);
  return c;
}

// 9: fireworks over the desert, then everything at once
vec3 sFinale(vec3 d, float t) {
  float el = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.x, -d.z);
  vec3 c = mix(vec3(0.07, 0.03, 0.13), vec3(0.005, 0.008, 0.035), smoothstep(0.0, 0.9, el));
  c += stars(d, 44.0, t) * 0.5;
  float many = 5.0 + 5.0 * smoothstep(12.0, 24.0, t);
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    if (fi >= many) break;
    float per = 2.6 + 0.9 * h1(fi + 2.0);
    float cyc = t / per + h1(fi) * 1.0;
    float n = floor(cyc);
    float u = fract(cyc);
    float a = (h1(n * 7.0 + fi * 3.0) - 0.5) * 3.6;
    float e = 0.42 + 0.72 * h1(n * 5.0 + fi * 11.0);
    vec3 ax = vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e));
    float f = dot(d, ax);
    if (u < 0.25) { // the rocket
      float up = u / 0.25;
      c += vec3(1.0, 0.8, 0.5) * line(az - a, 0.004) * smoothstep(e * up - 0.16, e * up, el) * step(el, e * up) * 0.9;
      continue;
    }
    if (f < 0.75) continue;
    float v = (u - 0.25) / 0.75;
    vec3 rx = normalize(cross(ax, vec3(0.0, 1.0, 0.0)));
    vec3 ry = cross(rx, ax);
    vec2 p = vec2(dot(d, rx), dot(d, ry) + 0.1 * v * v) / f;
    float r = length(p);
    float R0 = (0.24 + 0.2 * h1(n + fi * 5.0)) * (1.0 - pow(1.0 - v, 3.0));
    vec3 hue = 0.55 + 0.45 * cos(6.2831853 * (h1(n * 3.0 + fi) + vec3(0.0, 0.33, 0.67)));
    for (int k = 0; k < 2; k++) {
      float sp = 34.0 - 12.0 * float(k);
      float an = atan(p.y, p.x) / 6.2831853 * sp + 0.5 * float(k);
      float w = abs(fract(an) - 0.5) * 6.2831853 * r / sp;
      float rr = R0 * (1.0 - 0.38 * float(k));
      float tail = smoothstep(rr * 0.45, rr, r) * smoothstep(rr + 0.012, rr, r);
      float dot_ = smoothstep(0.0085, 0.003, length(vec2(w, r - rr)));
      float gl = 0.6 + 0.4 * sin(t * 40.0 + floor(an) * 7.0);
      c += (hue * tail * smoothstep(0.012, 0.0, w) * 0.8 + mix(hue, vec3(1.0), 0.5) * dot_ * 1.6 * gl) * (1.0 - v * v);
    }
    c += hue * exp(-r * 9.0) * exp(-v * 14.0) * 1.5;
  }
  float ridge = 0.05 + 0.1 * fbm(vec2(az * 2.4, 8.0));
  if (el < ridge) c = vec3(0.012, 0.008, 0.02) + vec3(0.2, 0.13, 0.12) * smoothstep(ridge - 0.02, ridge, el) * 0.6;
  // confetti over the last ten seconds
  float go = smoothstep(18.0, 21.0, t);
  for (int k = 0; k < 2; k++) {
    float s = 16.0 + 9.0 * float(k);
    vec2 g = vec2(az * s + 0.4 * sin(el * 9.0 + t), el * s + t * (1.7 + 0.5 * float(k)));
    vec2 id = floor(g);
    vec2 q = fract(g) - 0.5 - 0.5 * (vec2(h2(id), h2(id + 2.0)) - 0.5);
    float an = t * (2.0 + 4.0 * h2(id + 5.0)) + h2(id) * 9.0;
    q = mat2(cos(an), sin(an), -sin(an), cos(an)) * q;
    float on = smoothstep(0.01, -0.01, max(abs(q.x) - 0.13, abs(q.y) - 0.07 * abs(sin(an * 1.7)) - 0.01)) * step(0.55, h2(id + 9.0));
    c = mix(c, (0.55 + 0.45 * cos(6.2831853 * (h2(id + 11.0) + vec3(0.0, 0.33, 0.67)))) * 0.95, on * go);
  }
  vec2 uv = vec2(az, el - 0.5) / vec2(1.7, 0.425) + 0.5;
  if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) c = mix(c, vec3(1.0, 0.9, 0.7) * 1.3, texture2D(uTitle, uv).r * smoothstep(22.0, 24.5, t));
  return c;
}
`;

/** The function of each scene, in the order of SCENES. */
export const SCENE_FN = ['sRest', 'sWarp', 'sRocks', 'sReef', 'sStorm', 'sNorth', 'sNeon', 'sCat', 'sYarn', 'sFinale'] as const;
