/**
 * The light inside the Sphere, worked out from where a thing is instead of from lamps: the glowing bands along the atrium's balconies, the small lamps in
 * the ceilings and the pools under them, the polished black floor with the bands standing in it, and in the bowl the light of the screen, the house lights
 * and the small lights at the aisles. One material for the building, one for what there are thousands of (the seats, the people).
 *
 * The numbers follow the photos of the finished atrium (Commons, 2023 to 2024): bands blue below green, white columns taking their colour, black floor.
 */
import * as THREE from 'three';
import { AISLES, ATRIUM_HALF, COLUMNS, COLUMN_R, R, Y } from './plan.ts';

export const lit = {
  uTime: { value: 0 },
  /** The camera in the meshes' frame. */
  uCam: { value: new THREE.Vector3() },
  /** The screen's mean colour, and a flash on top of it. */
  uScreen: { value: new THREE.Color(0.1, 0.16, 0.3) },
  uFlash: { value: 0 },
  /** The house lights of the bowl, 0 to 1. */
  uHouse: { value: 1 },
  /** Arms up (0 to 1) and the beat they move to. */
  uCheer: { value: 0 },
};

const f = (x: number): string => x.toFixed(4);

/** The balcony bands: radius, lower edge, upper edge. front.ts draws them, the light and the floor's mirror read them. */
export const BANDS: ReadonlyArray<readonly [number, number, number]> = [
  [R.edge3, Y.l3 - 1.55, Y.l3 + 1.05],
  [R.edge4, Y.l4 - 1.55, Y.l4 + 1.05],
  [R.edge5, Y.l5 - 1.55, Y.l5 + 1.05],
];

const VERT = /* glsl */ `
attribute vec3 aux;
varying vec3 vP;
varying vec3 vN;
varying vec3 vC;
varying vec3 vA;
#ifdef PEOPLE
uniform float uTime;
uniform float uCheer;
#endif
void main() {
  vec3 p = position;
  vec3 n = normal;
  vC = color;
  vA = aux;
  #ifdef PEOPLE
    // aux.y says which part a corner belongs to: 1 and 2 the arms, 3 what the instance's colour paints
    float id = fract(sin(dot(vec2(instanceMatrix[3].x, instanceMatrix[3].z), vec2(12.9898, 78.233))) * 43758.5453);
    float beat = sin(uTime * (3.2 + id) + id * 40.0);
    float up = clamp(uCheer * 1.7 - id * 0.9, 0.0, 1.0);
    if (aux.y > 0.5 && aux.y < 2.5) {
      float side = aux.y < 1.5 ? -1.0 : 1.0;
      vec3 q = p - vec3(side * 0.2, 0.98, 0.02);
      float a = -up * (2.5 + 0.25 * beat);
      float ca = cos(a);
      float sa = sin(a);
      q.yz = mat2(ca, sa, -sa, ca) * q.yz;
      p = q + vec3(side * 0.2, 0.98, 0.02);
      n.yz = mat2(ca, sa, -sa, ca) * n.yz;
    }
    p.y += up * 0.05 * abs(beat);
    p.x += sin(uTime * 0.7 + id * 30.0) * 0.02 * p.y;
  #endif
  #ifdef USE_INSTANCING
    p = (instanceMatrix * vec4(p, 1.0)).xyz;
    n = mat3(instanceMatrix) * n;
  #endif
  #ifdef PEOPLE
    // who they are: shirt, skin, hair and trousers out of the place they sit in
    float b2 = fract(id * 57.31);
    float b3 = fract(id * 91.77);
    float part = aux.y;
    if (part == 1.0 || part == 2.0 || part == 3.0) {
      vec3 hue = 0.5 + 0.5 * cos(6.2831853 * (b2 + vec3(0.0, 0.33, 0.67)));
      vC = b3 < 0.38 ? vec3(0.03 + 0.05 * b2) : b3 < 0.6 ? vec3(0.45 + 0.3 * b2) : mix(vec3(0.12), hue, 0.75) * (0.18 + 0.4 * fract(id * 13.7));
    } else if (part == 5.0) vC = b2 < 0.45 ? vec3(0.02, 0.014, 0.01) : b2 < 0.75 ? vec3(0.09, 0.045, 0.02) : b2 < 0.9 ? vec3(0.36, 0.22, 0.09) : vec3(0.4, 0.4, 0.4);
    else if (part == 6.0) vC = b3 < 0.5 ? vec3(0.03, 0.045, 0.09) : vec3(0.03);
    else if (part < 6.5) vC = mix(vec3(0.62, 0.38, 0.26), vec3(0.13, 0.065, 0.04), floor(b3 * 5.0) / 5.0);
  #endif
  vP = p;
  vN = n;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const FRAG = /* glsl */ `
varying vec3 vP;
varying vec3 vN;
varying vec3 vC;
varying vec3 vA;
uniform float uTime;
uniform vec3 uCam;
uniform vec3 uScreen;
uniform float uFlash;
uniform float uHouse;

const float ATRIUM = ${f(ATRIUM_HALF)};

/** The bands' colour, blue at the foot to green at the top, drifting over a minute or two. */
vec3 bandCol(float u) {
  float w = 0.5 + 0.5 * sin(uTime * 0.05);
  vec3 low = mix(vec3(0.01, 0.34, 1.0), vec3(0.01, 0.4, 0.8), w);
  vec3 high = mix(vec3(0.02, 0.13, 0.95), vec3(0.015, 0.52, 0.4), w);
  return mix(low, high, smoothstep(0.05, 0.95, u));
}
vec3 mood() { return bandCol(0.35); }

vec3 band(int i) { // radius, lower edge, upper edge
  ${BANDS.map(([r, a, b], i) => `if (i == ${i}) return vec3(${f(r)}, ${f(a)}, ${f(b)});`).join('\n  ')}
  return vec3(0.0);
}

/** The small lamps of a ceiling, on rings about the axis: how far this spot is from the nearest one (m). */
float lampAt(float r, float phi) {
  float ring = floor(r / 3.1);
  float rc = (ring + 0.5) * 3.1;
  float n = floor(6.2831853 * rc / 3.6);
  float k = phi / 6.2831853 * n + 0.5 * mod(ring, 2.0);
  return length(vec2(r - rc, (fract(k) - 0.5) * 6.2831853 * r / n));
}

vec3 frontLight(vec3 p, vec3 n, float r, float phi) {
  vec2 rad = p.xz / max(r, 0.01);
  float nr = dot(n.xz, rad);
  float hall = 1.0 - smoothstep(ATRIUM - 0.02, ATRIUM + 0.12, abs(phi));
  vec3 L = vec3(0.016, 0.022, 0.04);
  float upper = step(5.7, p.y) * (1.0 - step(32.6, p.y));
  for (int i = 0; i < 3; i++) {
    vec3 b = band(i);
    vec2 d = vec2(b.x - r, 0.5 * (b.y + b.z) - p.y);
    float l = length(d) + 0.5;
    float lam = max(0.0, dot(vec2(nr, n.y), d) / l) + 0.16;
    float outside = smoothstep(-0.5, 1.6, r - b.x);
    L += bandCol(0.4) * lam * (0.12 + outside) * 1.7 / (l * 0.75 + 0.6) * upper * (0.25 + 0.75 * hall);
  }
  // the lamps in the low ceilings
  float low = p.y < 5.7 ? 1.0 : p.y > 32.6 ? 0.8 : r < 52.6 || hall < 0.5 ? 0.9 : 0.0;
  float lamp = lampAt(r, phi);
  L += vec3(1.0, 0.8, 0.58) * low * (0.03 + 0.5 * exp(-lamp * lamp * 0.9) * max(n.y, 0.0) + 0.035 * (1.0 - abs(n.y)));
  L += mood() * 0.1 * (p.y > 32.6 || p.y < 5.7 ? 1.3 : 0.5);
  return L;
}

/** What a ray from the polished floor meets: a band, a column, the pleated wall. */
vec3 mirror(vec3 p, vec3 d) {
  float a = dot(d.xz, d.xz) + 1e-5;
  float b = dot(p.xz, d.xz);
  float rr = dot(p.xz, p.xz);
  float best = 1e6;
  vec3 c = vec3(0.004, 0.006, 0.012);
  float q = b * b - a * (rr - ${f(R.front * R.front)});
  if (q > 0.0) {
    float k = (-b + sqrt(q)) / a;
    float y = p.y + d.y * k;
    best = k;
    c = y < 32.0 ? mood() * (0.09 + 0.12 * exp(-abs(y - 9.0) * 0.15)) : vec3(0.004);
  }
  if (p.y > 5.7) {
    for (int i = 0; i < 3; i++) {
      vec3 e = band(i);
      float h = b * b - a * (rr - e.x * e.x);
      if (h <= 0.0 || b >= 0.0) continue;
      float k = (-b - sqrt(h)) / a;
      if (k < 0.0 || k > best) continue;
      vec2 at = p.xz + d.xz * k;
      if (abs(atan(-at.x, at.y)) > ATRIUM) continue;
      float y = p.y + d.y * k;
      float soft = 0.1 + 0.035 * k;
      float on = smoothstep(e.y - soft, e.y + soft, y) * (1.0 - smoothstep(e.z - soft, e.z + soft, y));
      if (on > 0.01) {
        c = mix(c, bandCol((y - e.y) / (e.z - e.y)) * 1.5, on);
        if (on > 0.5) best = k;
      }
    }
  }
  ${COLUMNS.map(([t, s]) => `{ vec2 o = p.xz - vec2(${f(-t)}, ${f(s)}); float cb = dot(o, d.xz); float h = cb * cb - a * (dot(o, o) - ${f(COLUMN_R * COLUMN_R)}); if (h > 0.0) { float k = (-cb - sqrt(h)) / a; if (k > 0.0 && k < best) { best = k; c = mood() * (0.3 + 0.25 * sqrt(h) / ${f(COLUMN_R)}); } } }`).join('\n  ')}
  return c;
}

void main() {
  vec3 n = normalize(vN);
  int kind = int(vA.x + 0.5);
  float r = length(vP.xz);
  float phi = atan(-vP.x, vP.z);
  vec3 col;
  if (kind == 1) col = vC * vA.y;
  else if (kind == 2) {
    float edge = smoothstep(0.0, 0.06, vA.y) * smoothstep(1.0, 0.94, vA.y);
    col = bandCol(vA.y) * (0.95 + 0.25 * (1.0 - vA.y)) * (0.35 + 0.65 * edge);
  } else if (vA.z > 0.5) {
    // the bowl: the screen in front, the house lights above
    vec3 to = normalize(vec3(0.0, 24.0, -24.0) - vP);
    float face = dot(n, to);
    float wrap = max(0.0, face * 0.62 + 0.38);
    vec3 L = (uScreen + vec3(0.75, 0.85, 1.0) * uFlash) * (0.18 + 0.95 * wrap * wrap);
    L += vec3(1.0, 0.76, 0.5) * uHouse * (0.13 + 0.3 * max(0.0, n.y));
    L += vec3(0.006, 0.008, 0.014);
    vec3 c = vC;
    if (kind == 5) {
      const float GAP = ${f(Math.abs(AISLES[1] - AISLES[0]) / 2)};
      float off = abs(mod(phi + ${f(AISLES[4])} + GAP * 0.5, GAP) - GAP * 0.5) * r;
      float aisle = (1.0 - smoothstep(0.58, 0.64, off)) * step(abs(phi), ${f(AISLES[4] + 0.05)});
      c = mix(c, vec3(0.2, 0.2, 0.22), aisle * 0.7);
      // a small white light at the foot of each step, beside the aisle
      float spot = exp(-pow((off - 0.5) * 9.0, 2.0)) * exp(-pow((abs(n.y) > 0.5 ? 0.0 : vA.y - 0.25) * 6.0, 2.0));
      L += vec3(0.7, 0.85, 1.0) * aisle * (0.1 + 0.5 * spot) * (abs(n.y) > 0.5 ? 0.35 : 1.0);
    }
    col = c * L;
  } else {
    vec3 L = frontLight(vP, n, r, phi);
    if (kind == 6) L += mood() * (1.05 * exp(-(1.0 - vA.y) * 3.0) + 0.12);
    if (kind == 7) {
      float x = phi * r / 1.35;
      float s = abs(fract(x) - 0.5) * 2.0;
      float slit = smoothstep(0.8, 0.97, s);
      L += mood() * (0.12 + 0.35 * (1.0 - s));
      col = vC * L + bandCol(0.2) * slit * (0.55 + 0.35 * sin(floor(x + 0.5) * 2.4 + uTime * 0.3)) * smoothstep(0.02, 0.14, vA.y) * smoothstep(1.0, 0.9, vA.y);
    } else col = vC * L;
    vec3 v = normalize(vP - uCam);
    if (kind == 3) {
      vec3 nn = normalize(n + 0.006 * vec3(sin(vP.x * 2.7 + vP.z * 1.1), 0.0, cos(vP.z * 3.1 - vP.x * 0.7)));
      vec3 d = reflect(v, nn);
      float fr = 0.09 + 0.75 * pow(1.0 - max(0.0, -dot(v, nn)), 4.0);
      col += mirror(vP, d) * fr;
    }
    if (kind == 4) {
      float lamp = lampAt(r, phi);
      col += vec3(1.0, 0.87, 0.68) * (2.6 * (1.0 - smoothstep(0.07, 0.1, lamp)) + 0.05 * exp(-lamp * 5.0));
    }
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** The material of the building (`people` false), of the seats, and of the people. */
export function insideMaterial(people = false): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({ uniforms: lit, vertexShader: VERT, fragmentShader: FRAG, vertexColors: true });
  if (people) mat.defines = { PEOPLE: '' };
  return mat;
}
