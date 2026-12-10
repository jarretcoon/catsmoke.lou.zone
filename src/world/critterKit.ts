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

/** Colour slots of a body part: 0 the coat (`iColA`), 1 the accent (`iColB`: a pigeon's neck, a cat's belly), 2 fixed (the part's own colour), 3 a darker coat (ears, brows). */
export const SLOT = { coat: 0, accent: 1, fixed: 2, shade: 3 } as const;

class Body {
  readonly parts: THREE.BufferGeometry[] = [];
  /** Bake a little shade into the vertex colours: the undersides and the creases are darker (the quad body only). */
  ao = false;
  /** Add a primitive, placed by position / rotation / scale, as body part `part` in colour slot `slot`. */
  add(g: THREE.BufferGeometry, part: number, slot: number, color: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): void {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    const c = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m);
    for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal') c.deleteAttribute(k);
    const n = c.attributes.position.count;
    const col = new THREE.Color(color);
    const cols = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) cols.set([col.r, col.g, col.b], i * 3);
    if (this.ao) {
      const nrm = c.attributes.normal as THREE.BufferAttribute;
      for (let i = 0; i < n; i++) {
        const sh = 0.8 + 0.2 * Math.min(1, Math.max(0, nrm.getY(i) * 0.6 + 0.55));
        cols[i * 3] *= sh;
        cols[i * 3 + 1] *= sh;
        cols[i * 3 + 2] *= sh;
      }
    }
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

type TubePt = [number, number, number, number, number?];
/**
 * A tube along a polyline of [x, y, z, radius across (x), radius in the plane of travel], round in section, rounded at the
 * ends. Every limb, the spine, the neck, the muzzle and the tail are these: the spine runs along z, the limbs in y-z planes.
 */
function tubeGeo(pts: TubePt[], seg: number, capA = true, capB = true): THREE.BufferGeometry {
  const rings: Array<{ c: THREE.Vector3; L: THREE.Vector3; P: THREE.Vector3; rx: number; ry: number }> = [];
  const L = new THREE.Vector3(1, 0, 0);
  const tan = (i: number): THREE.Vector3 => {
    const a = pts[Math.max(i - 1, 0)]!;
    const b = pts[Math.min(i + 1, pts.length - 1)]!;
    return new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  };
  const cap = (i: number, dir: number, list: Array<[number, number]>): void => {
    const p = pts[i]!;
    const T = tan(i).multiplyScalar(dir);
    const P = new THREE.Vector3().crossVectors(tan(i), L).normalize();
    const r = Math.max(p[3], p[4] ?? p[3]);
    for (const [d, k] of list) rings.push({ c: new THREE.Vector3(p[0], p[1], p[2]).addScaledVector(T, r * d), L, P, rx: Math.max(p[3] * k, 1e-4), ry: Math.max((p[4] ?? p[3]) * k, 1e-4) });
  };
  if (capA) cap(0, -1, [[0.9, 0], [0.7, 0.45], [0.32, 0.86]]);
  pts.forEach((p, i) => {
    const P = new THREE.Vector3().crossVectors(tan(i), L).normalize();
    rings.push({ c: new THREE.Vector3(p[0], p[1], p[2]), L, P, rx: p[3], ry: p[4] ?? p[3] });
  });
  if (capB) cap(pts.length - 1, 1, [[0.32, 0.86], [0.7, 0.45], [0.9, 0]]);
  const pos: number[] = [];
  for (const r of rings) {
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      const v = r.c.clone().addScaledVector(r.L, Math.cos(a) * r.rx).addScaledVector(r.P, Math.sin(a) * r.ry);
      pos.push(v.x, v.y, v.z);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const a = i * seg + k;
      const b = i * seg + ((k + 1) % seg);
      const c = (i + 1) * seg + k;
      const d = (i + 1) * seg + ((k + 1) % seg);
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the winding above may face inward for some polylines: flip when the first ring's normal points at the axis
  const n0 = new THREE.Vector3().fromBufferAttribute(g.attributes.normal as THREE.BufferAttribute, rings.length > 3 ? 3 * seg : 0);
  const out = new THREE.Vector3().fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, rings.length > 3 ? 3 * seg : 0).sub(rings[rings.length > 3 ? 3 : 0]!.c);
  if (n0.dot(out) < 0) {
    const ix = g.index!.array as Uint16Array | Uint32Array;
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i + 1]!;
      ix[i + 1] = ix[i + 2]!;
      ix[i + 2] = t;
    }
    g.computeVertexNormals();
  }
  return g;
}

export function quadGeometry(): THREE.BufferGeometry {
  const b = new Body();
  b.ao = true;
  const tube = (part: number, slot: number, pts: TubePt[], seg = 10, capA = true, capB = true, color = 0xffffff): void => b.add(tubeGeo(pts, seg, capA, capB), part, slot, color);
  // the body, rump to chest: a loft with a deep chest, a tucked waist and a rounded rump
  tube(0, SLOT.coat, [
    [0, 0.5, -0.4, 0.04, 0.05],
    [0, 0.5, -0.34, 0.09, 0.1],
    [0, 0.5, -0.26, 0.125, 0.14],
    [0, 0.5, -0.16, 0.125, 0.15],
    [0, 0.512, -0.06, 0.105, 0.128],
    [0, 0.5, 0.04, 0.108, 0.135],
    [0, 0.49, 0.14, 0.114, 0.145],
    [0, 0.49, 0.23, 0.112, 0.152],
    [0, 0.512, 0.31, 0.1, 0.135],
    [0, 0.572, 0.355, 0.09, 0.12],
    [0, 0.625, 0.4, 0.082, 0.1],
  ], 14, true, true);
  // the belly and chest in the accent colour: a lighter patch under the ribs and a blaze down the front of the chest
  b.ell(0, SLOT.accent, 0xffffff, 0, 0.375, 0.08, 0.085, 0.045, 0.2, 10, 5);
  b.ell(0, SLOT.accent, 0xffffff, 0, 0.44, 0.3, 0.072, 0.125, 0.07, 8, 6);
  // the shoulders and the haunches (muscle, so the body is not a barrel)
  for (const s of [-1, 1]) {
    b.ell(0, SLOT.coat, 0xffffff, s * 0.115, 0.43, -0.25, 0.06, 0.12, 0.115, 9, 6);
  }
  // the neck (a thick one: the chest runs up into it) and the head
  b.ell(1, SLOT.coat, 0xffffff, 0, 0.64, 0.405, 0.074, 0.082, 0.09, 10, 7);
  b.ell(1, SLOT.coat, 0xffffff, 0, 0.7, 0.45, 0.088, 0.09, 0.104, 12, 9);
  b.ell(1, SLOT.accent, 0xffffff, 0, 0.6, 0.4, 0.05, 0.07, 0.06, 8, 6);
  for (const s of [-1, 1]) {
    b.ell(1, SLOT.coat, 0xffffff, s * 0.058, 0.672, 0.47, 0.043, 0.048, 0.058, 8, 6);
    // brows (darker), the eyes with a glint, and the stop between the eyes and the muzzle
    b.ell(1, SLOT.fixed, 0x120d0a, s * 0.047, 0.714, 0.526, 0.0145, 0.0145, 0.009, 8, 6);
    b.ell(1, SLOT.fixed, 0xf2f0ea, s * 0.043, 0.72, 0.533, 0.0046, 0.0046, 0.003, 4, 3);
  }
  // the muzzle (the snout part: the shader lengthens or shortens it per species), the lower jaw, the nose and the lips
  tube(8, SLOT.accent, [[0, 0.675, 0.5, 0.054, 0.05], [0, 0.667, 0.56, 0.046, 0.043], [0, 0.658, 0.61, 0.038, 0.036]], 10, false, true);
  b.ell(8, SLOT.accent, 0xffffff, 0, 0.632, 0.56, 0.034, 0.017, 0.064, 8, 5);
  b.ell(8, SLOT.fixed, 0x14100e, 0, 0.67, 0.65, 0.026, 0.02, 0.018, 8, 6);
  b.ell(8, SLOT.fixed, 0x1c1210, 0, 0.64, 0.61, 0.032, 0.004, 0.038, 6, 3);
  // the ears: a flap, darker than the coat (the shader folds a dog's down and out, and keeps a cat's, rabbit's and coyote's up)
  for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.048, 0.19, 7).translate(0, 0.095, 0), 2, SLOT.shade, 0xffffff, s * 0.07, 0.755, 0.42, 0, 0, -s * 0.1, 1, 1, 0.42);
  // the tail: a curve that rises from the rump, a lighter tip
  tube(3, SLOT.coat, [[0, 0.53, -0.37, 0.034, 0.034], [0, 0.56, -0.46, 0.03, 0.03], [0, 0.61, -0.53, 0.025, 0.025], [0, 0.68, -0.57, 0.02, 0.02]], 8, false, false);
  tube(3, SLOT.accent, [[0, 0.68, -0.57, 0.02, 0.02], [0, 0.73, -0.585, 0.016, 0.016]], 8, false, true);
  // four legs. Front: the upper arm slopes back to the elbow, the forearm is straight down, a short pastern, a paw with toes.
  // Hind: the thigh runs forward to the knee, the shin back to the hock, then the long foot down (a dog stands on its toes).
  for (const [part, s, front] of [[4, 1, true], [5, -1, true], [6, 1, false], [7, -1, false]] as const) {
    const x = s * 0.095;
    if (front) {
      tube(part, SLOT.coat, [[x * 1.05, 0.47, 0.2, 0.056, 0.062], [x * 1.0, 0.36, 0.185, 0.05, 0.053], [x, 0.29, 0.18, 0.043, 0.047]], 10, false, false);
      tube(part, SLOT.coat, [[x, 0.29, 0.18, 0.043, 0.047], [x, 0.17, 0.2, 0.035, 0.037], [x, 0.085, 0.215, 0.029, 0.031]], 10, false, false);
      tube(part, SLOT.accent, [[x, 0.085, 0.215, 0.029, 0.031], [x, 0.045, 0.228, 0.032, 0.031]], 8, false, false);
      b.ell(part, SLOT.accent, 0xffffff, x, 0.027, 0.25, 0.043, 0.03, 0.065, 8, 5);
      for (const t of [-1, 0, 1]) b.ell(part, SLOT.fixed, 0x1a1410, x + t * 0.019, 0.018, 0.298 - Math.abs(t) * 0.006, 0.011, 0.01, 0.012, 5, 3);
    } else {
      tube(part, SLOT.coat, [[x * 1.2, 0.46, -0.25, 0.08, 0.085], [x * 1.1, 0.35, -0.2, 0.068, 0.075], [x, 0.26, -0.18, 0.05, 0.055]], 10, false, false);
      tube(part, SLOT.coat, [[x, 0.26, -0.18, 0.05, 0.055], [x, 0.18, -0.26, 0.04, 0.045], [x, 0.14, -0.315, 0.034, 0.036]], 10, false, false);
      tube(part, SLOT.accent, [[x, 0.14, -0.315, 0.034, 0.036], [x, 0.07, -0.295, 0.03, 0.032], [x, 0.04, -0.285, 0.031, 0.032]], 8, false, false);
      b.ell(part, SLOT.accent, 0xffffff, x, 0.026, -0.262, 0.036, 0.026, 0.058, 8, 5);
      for (const t of [-1, 0, 1]) b.ell(part, SLOT.fixed, 0x1a1410, x + t * 0.019, 0.018, -0.208 - Math.abs(t) * 0.006, 0.011, 0.01, 0.012, 5, 3);
    }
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
  // the breeds of dog (iAnim.y): 0 a mixed tan one with flop ears, 1 a short-legged long one, 2 a big pricked-ear shepherd, 3 a small terrier
  float br = floor(iAnim.y + 0.5);
  bool corgi = dog && br > 0.5 && br < 1.5;
  bool shep = dog && br > 1.5 && br < 2.5;
  bool terr = dog && br > 2.5;
  bool prick = dog && br > 0.5;
  bool low = !sit && st != 2;
  float earSide = p.x < 0.0 ? -1.0 : 1.0;
  float earLen = (dog ? (shep ? 1.1 : corgi ? 1.15 : terr ? 0.62 : 0.7) : cat ? 0.85 : rabbit ? 1.9 : coyote ? 1.25 : 0.0) * iShape.x;
  float tailLen = (dog ? (shep ? 1.3 : corgi ? 0.35 : terr ? 0.7 : 1.0) : cat ? 1.45 : rabbit ? 0.3 : coyote ? 1.3 : 2.6) * iShape.y;
  float snout = (dog ? (shep ? 1.12 : terr ? 0.72 : 1.0) : cat ? 0.65 : rabbit ? 0.55 : coyote ? 1.3 : 1.15) * iShape.z;
  float legLen = rabbit ? 0.8 : (coyote ? 1.06 : (corgi && low ? 0.55 : (terr && low ? 0.62 : (shep ? 1.04 : 1.0))));
  float drop = dog ? 0.44 * (1.0 - legLen) : 0.0;
  // a shepherd's back slopes down to the rump
  if (shep && (part == 0 || part == 1 || part == 2 || part == 3 || part == 8)) p.y += 0.05 * clamp(p.z / 0.3, -1.0, 1.0);
  // a terrier is a round fluffy one: the body wider, and taller than a cat's
  if (terr && part == 0) p.xy = vec2(p.x * 1.32, 0.5 + (p.y - 0.5) * 1.15);
  if (part == 8) { vec3 hp = vec3(0.0, 0.66, 0.4); p = hp + (p - hp) * vec3(1.0, 1.0, snout); }
  if (part == 2) {
    // an ear is a cone standing on the head at x = +-0.07: scaled about its own root (broad for the pricked ears, flat for a rabbit's), then
    // tilted out (a rabbit's and a coyote's a little), or folded down and out and a little forward (a dog's flop ears)
    vec3 er = vec3(earSide * 0.07, 0.745, 0.42);
    float xs = (prick || coyote) ? 1.35 : (rabbit ? 1.8 : 1.0);
    float zs = (prick || coyote) ? 1.2 : (rabbit ? 0.5 : 1.0);
    p = er + (p - er) * vec3(xs, earLen, zs);
    float tilt = (dog && !prick) ? 2.25 : (rabbit ? 0.35 : (coyote ? 0.12 : 0.0));
    mat3 Re = cRZ(-earSide * tilt) * cRX((dog && !prick) ? 0.15 : (rabbit ? -0.25 : 0.0));
    p = er + Re * (p - er);
    n = Re * n;
  }
  if (part == 3) { vec3 tp = vec3(0.0, 0.54, -0.36); p = tp + (p - tp) * vec3(1.0, 1.0, tailLen); }
  // a coyote's and a shepherd's tail is a bushy brush
  if (part == 3 && (coyote || shep)) { p.xy = vec2(0.0, 0.54) + (p.xy - vec2(0.0, 0.54)) * 1.8; }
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
    float up = dog ? (st == 5 ? -0.35 : (st == 7 ? 0.4 : (terr ? 0.75 : (shep ? -0.25 : 0.05)))) : (cat ? (sit || st == 2 ? -0.2 : 0.9 + 0.2 * sin(t * 1.3 + seed * 5.0)) : (coyote ? -0.5 : (rabbit ? 0.2 : -0.5)));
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
  p.y -= drop;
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
      .replace('#include <color_vertex>', 'float cs = (aSlot < 0.5 && aPart > 3.5 && aPart < 7.5 && abs(iAnim.y - 2.0) < 0.5) ? 1.0 : aSlot;\nvec3 crSlot = cs < 0.5 ? iColA : (cs < 1.5 ? iColB : (cs < 2.5 ? vec3(1.0) : iColA * 0.6));\nvColor = vec4(crSlot * color.rgb, 1.0);');
  };
  m.customProgramCacheKey = () => 'critter-' + kind;
  cache.set(kind, m);
  return m;
}
