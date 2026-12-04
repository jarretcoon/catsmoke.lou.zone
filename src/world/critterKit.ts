import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The street's animals as two instanced bodies posed in the vertex shader (like humanKit's crowd): a bird and a
 * four-legged animal, each with per-instance colours, size, a tail/ear/snout shape and a state (stand, peck, walk,
 * fly, sit, lie, hop…). One draw call each, whatever the count (streetAnimals.ts owns who they are and what they do).
 *
 * Both face +z, stand on y = 0 and are modelled at their own size in metres (a pigeon about 0.3 m, a dog about 0.9 m);
 * the instance matrix scales them to the species and turns them (yaw, and pitch / bank in flight).
 */

/** Colour slots of a body part: 0 the coat (`iColA`), 1 the accent (`iColB`: a pigeon's neck, a cat's belly), 2 fixed (the part's own colour). */
export const SLOT = { coat: 0, accent: 1, fixed: 2 } as const;

class Body {
  readonly parts: THREE.BufferGeometry[] = [];
  /** Add a primitive, placed by position / rotation / scale, as body part `part` in colour slot `slot`. */
  add(g: THREE.BufferGeometry, part: number, slot: number, color: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): void {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    const c = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m);
    for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal') c.deleteAttribute(k);
    const n = c.attributes.position.count;
    const col = new THREE.Color(color);
    const cols = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) cols.set([col.r, col.g, col.b], i * 3);
    c.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    c.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1));
    c.setAttribute('aSlot', new THREE.BufferAttribute(new Float32Array(n).fill(slot), 1));
    this.parts.push(c);
  }
  /** A tapered limb from `a` to `b` (radius `ra` at a, `rb` at b). */
  limb(part: number, slot: number, color: number, a: [number, number, number], b: [number, number, number], ra: number, rb: number, seg = 6): void {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    const e = new THREE.Euler().setFromQuaternion(q);
    const mid = va.clone().add(vb).multiplyScalar(0.5);
    this.add(g, part, slot, color, mid.x, mid.y, mid.z, e.x, e.y, e.z);
  }
  ell(part: number, slot: number, color: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, w = 10, h = 7): void {
    this.add(new THREE.SphereGeometry(1, w, h), part, slot, color, x, y, z, 0, 0, 0, rx, ry, rz);
  }
  done(): THREE.BufferGeometry {
    const g = mergeGeometries(this.parts, false)!;
    for (const p of this.parts) p.dispose();
    return g;
  }
}

/** Bird parts: 0 body, 1 neck and head, 2 left wing, 3 right wing, 4 tail, 5 left leg, 6 right leg. (Left is +x.) */
export const BIRD = {
  neck: [0, 0.15, 0.055],
  shoulderL: [0.042, 0.14, 0.02],
  tail: [0, 0.125, -0.07],
  hipL: [0.022, 0.075, 0.005],
} as const;

export function birdGeometry(): THREE.BufferGeometry {
  const b = new Body();
  const DARK = 0x2a2a30;
  // the body, with a breast in the accent colour (a pigeon's iridescent neck)
  b.ell(0, SLOT.coat, 0xffffff, 0, 0.115, -0.005, 0.055, 0.05, 0.088);
  b.ell(0, SLOT.accent, 0xffffff, 0, 0.125, 0.04, 0.05, 0.047, 0.05);
  // the neck, head and beak (pitched about the neck base in the shader)
  b.limb(1, SLOT.accent, 0xffffff, [0, 0.14, 0.04], [0, 0.178, 0.07], 0.034, 0.026);
  b.ell(1, SLOT.coat, 0xffffff, 0, 0.19, 0.078, 0.03, 0.03, 0.034);
  b.add(new THREE.ConeGeometry(0.011, 0.028, 5), 1, SLOT.fixed, 0x4a4036, 0, 0.186, 0.116, Math.PI / 2, 0, 0);
  for (const s of [-1, 1]) b.ell(1, SLOT.fixed, 0x16120e, s * 0.022, 0.196, 0.086, 0.0065, 0.0065, 0.0065, 6, 4);
  // wings: modelled spread out (left to +x), folded by the shader about the shoulder
  for (const s of [1, -1]) {
    const part = s > 0 ? 2 : 3;
    const sx = s * 0.042;
    b.add(new THREE.BoxGeometry(0.17, 0.007, 0.082), part, SLOT.coat, 0xffffff, sx + s * 0.085, 0.14, -0.012);
    b.add(new THREE.BoxGeometry(0.1, 0.0075, 0.03), part, SLOT.fixed, DARK, sx + s * 0.1, 0.1405, -0.05);
    b.add(new THREE.BoxGeometry(0.05, 0.007, 0.06), part, SLOT.fixed, DARK, sx + s * 0.17, 0.14, -0.04);
  }
  // the tail, fanned in the air
  b.add(new THREE.BoxGeometry(0.052, 0.006, 0.11), 4, SLOT.coat, 0xffffff, 0, 0.122, -0.12, 0.1, 0, 0);
  b.add(new THREE.BoxGeometry(0.052, 0.0065, 0.03), 4, SLOT.fixed, DARK, 0, 0.115, -0.17, 0.1, 0, 0);
  // legs and toes
  for (const s of [1, -1]) {
    const part = s > 0 ? 5 : 6;
    b.limb(part, SLOT.fixed, 0x6a4a44, [s * 0.022, 0.078, 0.005], [s * 0.022, 0.006, 0.012], 0.0075, 0.006, 4);
    b.add(new THREE.BoxGeometry(0.02, 0.006, 0.034), part, SLOT.fixed, 0x6a4a44, s * 0.022, 0.003, 0.028);
  }
  return b.done();
}

/**
 * Four-legged parts: 0 body, 1 head, 2 ears, 3 tail, 4 front-left leg, 5 front-right, 6 back-left, 7 back-right, 8 snout.
 * Modelled as a dog; the shader reshapes it per species (cat, rabbit, coyote, lizard) from `iShape`.
 */
export const QUAD = {
  head: [0, 0.58, 0.3],
  tail: [0, 0.52, -0.37],
  frontHip: [0.095, 0.44, 0.23],
  backHip: [0.095, 0.44, -0.24],
} as const;

export function quadGeometry(): THREE.BufferGeometry {
  const b = new Body();
  // the body: a barrel with a deeper chest, a belly in the accent colour
  b.ell(0, SLOT.coat, 0xffffff, 0, 0.5, -0.01, 0.15, 0.165, 0.34, 12, 8);
  b.ell(0, SLOT.coat, 0xffffff, 0, 0.49, 0.2, 0.155, 0.18, 0.17, 10, 7);
  b.ell(0, SLOT.accent, 0xffffff, 0, 0.4, 0.04, 0.1, 0.07, 0.24, 8, 5);
  // the neck and the head
  b.limb(1, SLOT.coat, 0xffffff, [0, 0.52, 0.24], [0, 0.66, 0.38], 0.1, 0.07);
  b.ell(1, SLOT.coat, 0xffffff, 0, 0.68, 0.43, 0.092, 0.095, 0.115, 10, 7);
  b.ell(8, SLOT.accent, 0xffffff, 0, 0.655, 0.545, 0.05, 0.045, 0.08, 8, 6);
  b.ell(8, SLOT.fixed, 0x15110e, 0, 0.665, 0.625, 0.022, 0.018, 0.016, 6, 4);
  for (const s of [-1, 1]) b.ell(1, SLOT.fixed, 0x15110e, s * 0.05, 0.715, 0.5, 0.012, 0.012, 0.012, 6, 4);
  // the ears (pointed; the shader sets their length and droop)
  for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.04, 0.11, 5), 2, SLOT.coat, 0xffffff, s * 0.055, 0.77, 0.4, 0, 0, -s * 0.12);
  // the tail
  b.limb(3, SLOT.coat, 0xffffff, [0, 0.54, -0.36], [0, 0.66, -0.62], 0.032, 0.014);
  // four legs with paws
  for (const [part, x, z] of [
    [4, 0.095, 0.23],
    [5, -0.095, 0.23],
    [6, 0.095, -0.24],
    [7, -0.095, -0.24],
  ] as const) {
    b.limb(part, SLOT.coat, 0xffffff, [x, 0.44, z], [x, 0.03, z + 0.01], 0.066, 0.036);
    b.ell(part, SLOT.accent, 0xffffff, x, 0.022, z + 0.025, 0.035, 0.024, 0.052, 6, 4);
  }
  return b.done();
}

const GLSL_COMMON = /* glsl */ `
attribute float aPart;
attribute float aSlot;
attribute vec3 iColA;
attribute vec3 iColB;
attribute vec4 iAnim;
attribute vec4 iShape;
uniform float uTime;
mat3 cRX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 cRY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 cRZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
`;

/**
 * iAnim = (stride / flap phase, 0, state, seed); iShape = (tail / ear, tail, snout, species).
 * Bird states: 0 stand and peck, 1 walk, 2 flap, 3 glide, 5 drink. iShape.x scales the tail.
 */
const BIRD_POSE = /* glsl */ `
void critterPose(inout vec3 p, inout vec3 n) {
  int part = int(aPart + 0.5);
  float ph = iAnim.x;
  int st = int(iAnim.z + 0.5);
  float seed = fract(iAnim.w);
  bool air = st == 2 || st == 3;
  float walk = st == 1 ? 1.0 : 0.0;
  float idle = st == 0 ? 1.0 : 0.0;
  float drink = st == 5 ? 1.0 : 0.0;
  float t = uTime;
  // a peck is a quick dip every few seconds (sometimes two); a drink is a slow nodding
  float pk = pow(max(0.0, sin(t * 1.4 + seed * 40.0)), 8.0) * (0.75 + 0.25 * sin(t * 14.0)) * idle;
  float dr = drink * (0.5 + 0.5 * sin(t * 2.4 + seed * 9.0));
  float tilt = 0.6 * pk + 0.45 * dr + 0.05 * walk * sin(ph * 2.0);
  vec3 pv = vec3(0.0);
  mat3 R = mat3(1.0);
  vec3 off = vec3(0.0);
  bool move = false;
  if (part == 1) {
    // neck and head: pecks and looks about when standing, bobs forward and back when walking, drinks
    pv = vec3(0.0, 0.15, 0.055);
    R = cRX(0.7 * pk + 0.8 * dr) * cRY(0.6 * sin(t * 0.8 + seed * 11.0) * idle * (1.0 - pk));
    off = vec3(0.0, 0.0, 0.016 * sin(ph) * walk);
    move = true;
  } else if (part == 2 || part == 3) {
    bool left = part == 2;
    pv = vec3(left ? 0.042 : -0.042, 0.14, 0.02);
    float fold = air ? 0.0 : 1.0;
    float flap = st == 2 ? 0.15 + 1.0 * sin(ph) : (st == 3 ? 0.22 : 0.0);
    R = cRZ(left ? flap : -flap) * cRY((left ? 1.45 : -1.45) * fold);
    move = true;
  } else if (part == 4) {
    pv = vec3(0.0, 0.125, -0.07);
    p = pv + (p - pv) * vec3(air ? 1.7 : 1.0, 1.0, iShape.x);
    R = cRX(air ? -0.22 : 0.06 * sin(ph * 2.0) * walk);
    move = true;
  } else if (part >= 5) {
    bool left = part == 5;
    pv = vec3(left ? 0.022 : -0.022, 0.078, 0.005);
    float sw = walk * 0.75 * sin(ph + (left ? 0.0 : 3.14159));
    if (air) sw = 1.4;
    R = cRX(sw);
    move = true;
  }
  if (move) { p = pv + R * (p - pv) + off; n = R * n; }
  // the body (not the legs) tips forward for a peck or a drink, about the hips
  if (part < 5) { vec3 hp = vec3(0.0, 0.085, 0.0); mat3 T = cRX(tilt); p = hp + T * (p - hp); n = T * n; }
  // a walking body bobs; a flapping one heaves
  p.y += walk * 0.006 * abs(sin(ph)) + (st == 2 ? 0.01 * sin(ph) : 0.0);
}
`;

/**
 * Quad states: 0 stand, 1 sit (a rabbit's loaf), 2 lie, 3 sniff, 4 walk, 5 run, 6 hop, 7 alert (a rabbit rears up), 8 push-ups.
 * iShape = (ear scale, tail scale, snout scale, species): 0 dog, 1 cat, 2 rabbit, 3 coyote, 4 lizard.
 */
const QUAD_POSE = /* glsl */ `
void critterPose(inout vec3 p, inout vec3 n) {
  int part = int(aPart + 0.5);
  float ph = iAnim.x;
  int st = int(iAnim.z + 0.5);
  float seed = fract(iAnim.w);
  float sp = iShape.w;
  float t = uTime;
  bool dog = sp < 0.5;
  bool cat = sp > 0.5 && sp < 1.5;
  bool rabbit = sp > 1.5 && sp < 2.5;
  bool coyote = sp > 2.5 && sp < 3.5;
  bool lizard = sp > 3.5;
  bool sit = st == 1;
  bool rear = st == 7 && rabbit;
  float walkAmt = st == 4 ? 0.55 : (st == 5 ? 0.95 : (st == 3 ? 0.3 : 0.0));
  // species proportions: a cat is slim with a long tail and small ears, a rabbit short in the leg and long in the ear, a lizard flat
  float earLen = (dog ? 0.7 : cat ? 0.85 : rabbit ? 2.4 : coyote ? 1.25 : 0.0) * iShape.x;
  float tailLen = (dog ? 1.0 : cat ? 1.45 : rabbit ? 0.3 : coyote ? 1.3 : 2.6) * iShape.y;
  float snout = (dog ? 1.0 : cat ? 0.65 : rabbit ? 0.55 : coyote ? 1.3 : 1.15) * iShape.z;
  float legLen = rabbit ? 0.8 : (coyote ? 1.06 : 1.0);
  if (part == 8) { vec3 hp = vec3(0.0, 0.66, 0.4); p = hp + (p - hp) * vec3(1.0, 1.0, snout); }
  if (part == 2) { vec3 ep = vec3(0.0, 0.74, 0.4); p = ep + (p - ep) * vec3(1.0, earLen, 1.0); }
  if (part == 3) { vec3 tp = vec3(0.0, 0.54, -0.36); p = tp + (p - tp) * vec3(1.0, 1.0, tailLen); }
  if (rabbit) {
    // a rabbit: a round body, big haunches
    if (part == 0) p.xz *= vec2(1.12, 0.8);
    if (part >= 6 && part <= 7) { vec3 hp = vec3(0.0, 0.44, -0.24); p = hp + (p - hp) * vec3(1.55, 1.0, 1.6); }
  }
  vec3 pv = vec3(0.0);
  mat3 R = mat3(1.0);
  bool move = false;
  if (part >= 4 && part <= 7) {
    // legs: a trot swings the diagonal pairs, a run bounds, a hop reaches with the front and drives with the back
    bool front = part <= 5;
    bool left = part == 4 || part == 6;
    vec3 hp = vec3(left ? 0.095 : -0.095, 0.44, front ? 0.23 : -0.24);
    float offset = (front == left) ? 0.0 : 3.14159;
    if (st == 5) offset = front ? (left ? 0.0 : 0.35) : 3.14159 * 0.5 + (left ? 0.0 : 0.35);
    float swing = walkAmt * sin(ph + offset);
    if (st == 6) swing = (front ? 0.9 : -0.8) * smoothstep(-0.2, 0.7, sin(ph));
    R = cRX(-swing);
    pv = hp;
    p = pv + (p - pv) * vec3(1.0, legLen, 1.0);
    move = true;
  } else if (part == 1 || part == 2 || part == 8) {
    // head (with the ears and snout) about the neck: looks about, bobs, sniffs the ground, lifts when alert
    pv = vec3(0.0, 0.58, 0.3);
    float sniff = st == 3 ? 0.55 + 0.45 * sin(t * 3.0 + seed * 9.0) : 0.0;
    float look = (st == 0 || st == 7 || st == 1 || st == 2) ? sin(t * 0.7 + seed * 13.0) * (st == 7 ? 0.2 : 0.55) : 0.0;
    float pitch = 0.95 * sniff - (st == 7 && !rabbit ? 0.2 : 0.0) + (st == 4 ? 0.05 * sin(ph * 2.0) : 0.0);
    if (sit) pitch += rabbit ? 0.25 : 0.55;
    if (rear) pitch += 0.7;
    if (st == 2) pitch += 0.25;
    R = cRY(look) * cRX(pitch);
    move = true;
  } else if (part == 3) {
    // the tail wags (a dog's fast), a cat's stands up, a lizard's drags and flicks
    pv = vec3(0.0, 0.54, -0.36);
    float wag = (dog ? 0.55 : 0.18) * sin(t * (dog ? 9.0 : 3.0) + seed * 7.0) * (st == 7 ? 0.4 : 1.0);
    float up = dog ? (st == 5 ? -0.35 : (st == 7 ? 0.4 : 0.05)) : (cat ? (sit || st == 2 ? -0.2 : 0.9 + 0.2 * sin(t * 1.3 + seed * 5.0)) : (coyote ? -0.5 : (rabbit ? 0.2 : -0.5)));
    if (lizard) wag = 0.3 * sin(ph * 2.0) * walkAmt + 0.1 * sin(t * 1.1 + seed * 5.0);
    R = cRY(wag) * cRX(up);
    move = true;
  }
  if (move) { p = pv + R * (p - pv); n = R * n; }
  // sitting (a dog or cat on its haunches, a rabbit crouched, a rabbit reared up): the body tips up about the rump, the front legs stay upright, the hind legs fold
  if (sit || rear) {
    float tl = rabbit ? (rear ? -1.05 : -0.4) : (cat ? -0.95 : -0.9);
    vec3 q = vec3(0.0, 0.1, -0.3);
    mat3 Rs = cRX(tl);
    if (part == 4 || part == 5) {
      vec3 hip = vec3(part == 4 ? 0.095 : -0.095, 0.44, 0.23);
      vec3 hn = q + Rs * (hip - q);
      p = vec3(p.x + (hn.x - hip.x), p.y * (hn.y / 0.44), p.z + (hn.z - hip.z));
    } else if (part == 6 || part == 7) {
      float sg = part == 6 ? 1.0 : -1.0;
      p = vec3(p.x + sg * 0.06, 0.02 + p.y * 0.22, p.z + 0.02);
    } else {
      p = q + Rs * (p - q);
      n = Rs * n;
    }
  }
  // lying down: the whole animal sinks onto the ground, the legs tucked
  if (st == 2) p.y = max(p.y * 0.55 - 0.1, 0.0);
  // a lizard is flat all the time, with its legs out to the sides, and does push-ups
  if (lizard) {
    float sg = (part == 4 || part == 6) ? 1.0 : -1.0;
    if (part >= 4 && part <= 7) p.x += sg * 0.12 * (1.0 - p.y / 0.44);
    p.y *= 0.4;
    if (st == 8) { float pu = 0.5 + 0.5 * sin(t * 5.0 + seed * 9.0); p.y += (0.05 + 0.07 * pu) * smoothstep(0.0, 0.4, p.z) + (part == 4 || part == 5 ? 0.03 * pu : 0.0); }
  }
  p.y += (st == 4 ? 0.012 : (st == 5 ? 0.03 : 0.0)) * abs(sin(ph));
}
`;

const cache = new Map<string, THREE.MeshStandardMaterial>();
const time = { value: 0 };

/** The animals' shared clock (the shaders' idle motion): set it every frame. */
export const critterTime = time;

/** A material that poses the bird or four-legged body from the per-instance attributes (see the pose notes above). */
export function critterMaterial(kind: 'bird' | 'quad'): THREE.MeshStandardMaterial {
  let m = cache.get(kind);
  if (m) return m;
  m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  const pose = kind === 'bird' ? BIRD_POSE : QUAD_POSE;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL_COMMON + pose)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal;\nvec3 crPos = position;\ncritterPose(crPos, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = crPos;')
      .replace('#include <color_vertex>', 'vColor = vec4(aSlot < 0.5 ? iColA : (aSlot < 1.5 ? iColB : color.rgb), 1.0);');
  };
  m.customProgramCacheKey = () => 'critter-' + kind;
  cache.set(kind, m);
  return m;
}
