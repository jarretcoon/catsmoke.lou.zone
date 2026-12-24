import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { viewer, type WorldBuilder } from './builder';
import { Kit, vcMat } from './interiorKit';
import { rng } from './textures';

/*
 * The Flamingo's Chilean flamingos. A bird is a handful of instanced pieces (a body, a neck of eight short links, a head, two legs of two bones, two feet) set
 * every frame from its pose, so necks bend and legs walk: standing with the head up, feeding with the bill upside down in the shallows, or asleep on one leg
 * with the head laid back in its feathers. What each one does is a loop of its own, a pure function of the time; only a cat who comes too near changes it.
 */

type V3 = readonly [number, number, number];
/** The neck from the breast to the head, in the bird's own frame (z ahead, y up, feet at 0), and how the head is turned: about x, then y. */
interface Pose {
  neck: readonly V3[];
  pitch: number;
  yaw: number;
}
const UP: Pose = { neck: [[0, 0.74, 0.17], [0, 0.79, 0.29], [0, 0.9, 0.33], [0, 1.03, 0.27], [0, 1.15, 0.22], [0, 1.25, 0.25]], pitch: 0.25, yaw: 0 };
const FEED: Pose = { neck: [[0, 0.72, 0.18], [0, 0.72, 0.32], [0, 0.6, 0.43], [0, 0.42, 0.45], [0, 0.24, 0.42], [0, 0.11, 0.4]], pitch: 2.5, yaw: 0 };
const ASLEEP: Pose = { neck: [[0, 0.76, 0.17], [0.05, 0.88, 0.24], [0.11, 0.95, 0.13], [0.13, 0.94, 0], [0.11, 0.89, -0.08], [0.08, 0.85, -0.13]], pitch: 0.5, yaw: 2.9 };
const LINKS = 8;

const curveOf = (p: Pose): THREE.Vector3[] => new THREE.CatmullRomCurve3(p.neck.map((v) => new THREE.Vector3(...v))).getPoints(LINKS);
const NECKS = [UP, FEED, ASLEEP].map(curveOf);
const HEADS = [UP, FEED, ASLEEP].map((p) => new THREE.Quaternion().setFromEuler(new THREE.Euler(p.pitch, p.yaw, 0, 'YXZ')));

function painted(g: THREE.BufferGeometry, color: (x: number, y: number, z: number) => number): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const c = new THREE.Color();
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.setHex(color(p.getX(i), p.getY(i), p.getZ(i))).toArray(out, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  g.deleteAttribute('uv');
  return g;
}

/** An egg with a drooping tail, the folded wings red at their ends, black where the long feathers show. */
function bodyGeo(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 16, 12);
  g.rotateX(Math.PI / 2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const back = Math.max(0, -z);
    const thin = 1 - 0.55 * back * back;
    x *= thin * (1 + 0.06 * Math.sin(z * 14)); // (ruffled)
    y = y * thin - back * back * 0.35 + 0.1 * z;
    p.setXYZ(i, x * 0.155, y * 0.17, z * 0.3);
  }
  g.computeVertexNormals();
  painted(g, (x, y, z) => {
    if (z < -0.24) return 0x3a2430;
    if (z < -0.08 && y < 0.03 && Math.abs(x) > 0.05) return 0xe4473f;
    if (y < -0.1) return 0xf9b7a4;
    return z < 0 ? 0xf58a78 : 0xf79c88;
  });
  return g;
}

/** The head, ahead along z: small and pale, the bill bent down in the middle, black from the bend on. */
function headGeo(): THREE.BufferGeometry {
  const skull = painted(new THREE.SphereGeometry(1, 9, 7).scale(0.036, 0.042, 0.058), () => 0xf7a592);
  const bill = painted(new THREE.CylinderGeometry(0.017, 0.027, 0.075, 7).rotateX(Math.PI / 2 + 0.35).translate(0, -0.014, 0.078), () => 0xf2d9cc);
  const tip = painted(new THREE.ConeGeometry(0.0185, 0.085, 7).rotateX(Math.PI / 2 + 1.15).translate(0, -0.056, 0.128), () => 0x17141a);
  const eyes = [-1, 1].map((s) => painted(new THREE.SphereGeometry(0.0085, 5, 4).translate(s * 0.033, 0.01, 0.022), () => 0xf3d34a));
  const all = [skull, bill, tip, ...eyes];
  const g = mergeGeometries(all, false)!;
  for (const q of all) q.dispose();
  return g;
}

/** One bone of a leg, from 0 down to -1, with the joint at its lower end. */
const boneGeo = (): THREE.BufferGeometry => {
  const shaft = painted(new THREE.CylinderGeometry(0.0115, 0.0105, 1, 6).translate(0, -0.5, 0), () => 0xcfb0a4);
  const joint = painted(new THREE.SphereGeometry(1, 6, 5).scale(0.019, 0.075, 0.019).translate(0, -0.99, 0), () => 0xd8545c);
  const g = mergeGeometries([shaft, joint], false)!;
  shaft.dispose();
  joint.dispose();
  return g;
};
/** A webbed foot on the ground, toes ahead. */
function footGeo(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.075, 0.078, 0.012, 3).toNonIndexed();
  g.rotateY(Math.PI);
  g.scale(0.72, 1, 1).translate(0, 0.006, 0.03);
  g.computeVertexNormals();
  return painted(g, () => 0xcf5a62);
}
const linkGeo = (): THREE.BufferGeometry => painted(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), () => 0xf7a28f);

const HIP = 0.66;
const BONE = 0.335;
const Y = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3();
const _c = new THREE.Vector3();
const _k = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();

export interface Stance {
  /** How much of each pose: head up, feeding, asleep (they add to one). */
  mix: readonly [number, number, number];
  /** Metres walked, for the stride; and how hard it is walking, 0 to 1. */
  walked: number;
  pace: number;
  /** A sway for whoever stands: seconds. */
  t: number;
}

export interface Limbs {
  body(m: THREE.Matrix4): void;
  link(i: number, m: THREE.Matrix4): void;
  head(m: THREE.Matrix4): void;
  bone(i: number, m: THREE.Matrix4): void;
  foot(i: number, m: THREE.Matrix4): void;
}

const neck = Array.from({ length: LINKS + 1 }, () => new THREE.Vector3());
/** Puts every piece of a bird whose feet stand at `at`. */
export function pose(at: THREE.Matrix4, s: Stance, put: Limbs): void {
  const [up, feed, asleep] = s.mix;
  const bob = Math.sin(s.walked * 24) * 0.012 * s.pace;
  const lean = 0.16 * feed - 0.05 * asleep;
  _m.makeRotationX(lean).setPosition(0, 0.74 + bob, 0);
  put.body(_m.premultiply(at));
  const sway = Math.sin(s.t * 0.7) * 0.02 * up + Math.sin(s.t * 2.6) * 0.05 * feed;
  for (let i = 0; i <= LINKS; i++) {
    const n = neck[i].set(0, 0, 0);
    NECKS.forEach((c, j) => n.addScaledVector(c[i], s.mix[j]));
    const far = (i / LINKS) ** 2;
    n.x += sway * far;
    n.y += bob;
    n.z += Math.sin(s.walked * 24 + 1) * 0.03 * s.pace * far;
  }
  for (let i = 0; i < LINKS; i++) {
    _a.subVectors(neck[i + 1], neck[i]);
    const l = _a.length();
    const r = 0.056 - 0.03 * Math.min(1, (i + 0.5) / 4);
    _m.compose(_c.addVectors(neck[i], neck[i + 1]).multiplyScalar(0.5), _q.setFromUnitVectors(Y, _a.divideScalar(l)), _s.set(r, l * 1.25, r));
    put.link(i, _m.premultiply(at));
  }
  _q.copy(HEADS[0]).slerp(HEADS[1], feed).slerp(HEADS[2], asleep);
  put.head(_m.compose(neck[LINKS], _q, _s.set(1, 1, 1)).premultiply(at));
  for (let i = 0; i < 2; i++) {
    const side = i ? 0.05 : -0.05;
    // a foot stands still under a walking bird for two thirds of its stride, and is lifted ahead for the rest
    const f = (((s.walked / 0.62 + i * 0.5) % 1) + 1) % 1;
    const swing = Math.max(0, (f - 0.64) / 0.36);
    const z = s.pace * 0.62 * (swing ? -0.32 + 0.64 * swing : 0.32 - f);
    let lift = s.pace * Math.sin(swing * Math.PI) * 0.17;
    // asleep: the left one is drawn up into the feathers
    if (!i) lift = Math.max(lift, 0.47 * Math.max(0, asleep * 1.4 - 0.4));
    _a.set(side, HIP + bob, -0.03);
    _c.set(side * 0.8, 0.02 + lift, z + (i || !asleep ? 0 : 0.03 * asleep));
    _k.subVectors(_c, _a);
    const d = Math.min(_k.length(), BONE * 1.999);
    const bend = Math.sqrt(Math.max(0, BONE * BONE - (d * d) / 4));
    // (what looks like its knee is its heel: it folds backward)
    const [ny, nz] = [_k.z / d, -_k.y / d];
    _k.addVectors(_a, _c).multiplyScalar(0.5);
    _k.y -= ny * bend * (nz > 0 ? 1 : -1);
    _k.z -= Math.abs(nz) * bend;
    for (const [j, p, q] of [[0, _a, _k], [1, _k, _c]] as const) {
      const dir = p === _a ? neck[0].subVectors(p, q) : neck[1].subVectors(p, q);
      const l = dir.length();
      _q.setFromUnitVectors(Y, dir.divideScalar(l));
      put.bone(i * 2 + j, _m.compose(p, _q, _s.set(1, l, 1)).premultiply(at));
    }
    _m.makeRotationX(lift * 3).setPosition(_c.x, _c.y - 0.012, _c.z);
    put.foot(i, _m.premultiply(at));
  }
}

/** A flamingo that does not move: painted, as big as wanted (the pink ones in the fountain and by the garden's gate). */
export function statue(k: Pick<Kit, 'add'>, x: number, y: number, z: number, yaw: number, size: number, feed: number, pink = 0xff7fae, m: THREE.Material = vcMat(0.32)): void {
  const at = new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(size, size, size)).setPosition(x, y, z);
  const add = (g: THREE.BufferGeometry, t: THREE.Matrix4, c: number): void => k.add(g.applyMatrix4(t), m, c);
  pose(at, { mix: [1 - feed, feed, 0], walked: 0.12, pace: 0.5, t: 0 }, {
    body: (t) => add(bodyGeo(), t, pink),
    link: (_i, t) => add(linkGeo(), t, pink),
    head: (t) => {
      add(new THREE.SphereGeometry(1, 9, 7).scale(0.036, 0.042, 0.058), t, pink);
      add(new THREE.CylinderGeometry(0.017, 0.027, 0.075, 7).rotateX(Math.PI / 2 + 0.35).translate(0, -0.014, 0.078), t, 0xffd9e6);
      add(new THREE.ConeGeometry(0.0185, 0.085, 7).rotateX(Math.PI / 2 + 1.15).translate(0, -0.056, 0.128), t, 0x201820);
    },
    bone: (_i, t) => add(boneGeo(), t, 0xf0679a),
    foot: (_i, t) => add(footGeo(), t, 0xf0679a),
  });
}

// ---------------------------------------------------------------- the flock

interface Act {
  at: number;
  /** Walks for this long, from the last spot to (x, z), then does `what` until the next act. */
  walk: number;
  x: number;
  z: number;
  px: number;
  pz: number;
  what: 0 | 1 | 2;
  yaw: number;
}
interface Bird {
  loop: number;
  acts: Act[];
  size: number;
  dx: number;
  dz: number;
}

const SPEED = 0.42;
const smooth = (x: number): number => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
const turnTo = (a: number, c: number, t: number): number => a + (((((c - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI) * t;

/**
 * A living flock. `free(x, z)` says where a bird may stand; `spots` are where they like to be; `y` is their ground. Lou may come close: they put their heads
 * up and step away from him.
 */
export function flock(b: WorldBuilder, o: { count: number; y: number; spots: readonly (readonly [number, number])[]; free(x: number, z: number): boolean; seed: number }): void {
  const r = rng(o.seed);
  const birds: Bird[] = Array.from({ length: o.count }, (_, i) => {
    const home = o.spots[i % o.spots.length];
    const acts: Act[] = [];
    let [x, z, at] = [home[0], home[1], 0];
    const n = 5 + Math.floor(r() * 3);
    for (let a = 0; a < n; a++) {
      const [px, pz] = [x, z];
      // most of the time they shift a step or two; now and then one goes over to another's place
      if (a === n - 1) [x, z] = home;
      else {
        const to = r() < 0.25 ? o.spots[Math.floor(r() * o.spots.length)] : home;
        for (let k = 0; k < 8; k++) {
          const [tx, tz] = [to[0] + (r() - 0.5) * 2.6, to[1] + (r() - 0.5) * 2.6];
          if (!o.free(tx, tz)) continue;
          [x, z] = [tx, tz];
          break;
        }
      }
      const walk = Math.hypot(x - px, z - pz) / SPEED;
      const q = r();
      acts.push({ at, walk, x, z, px, pz, what: q < 0.42 ? 1 : q < 0.62 ? 2 : 0, yaw: r() * Math.PI * 2 });
      at += walk + 7 + r() * 16;
    }
    return { loop: at, acts, size: 1.06 + r() * 0.18, dx: 0, dz: 0 };
  });

  const m = vcMat(0.82);
  const n = o.count;
  const make = (g: THREE.BufferGeometry, each: number): THREE.InstancedMesh => {
    const me = new THREE.InstancedMesh(g, m, n * each);
    me.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    me.castShadow = true;
    const xs = o.spots.map((s) => s[0]);
    const zs = o.spots.map((s) => s[1]);
    me.boundingSphere = new THREE.Sphere(new THREE.Vector3((Math.min(...xs) + Math.max(...xs)) / 2, o.y + 0.7, (Math.min(...zs) + Math.max(...zs)) / 2), 14);
    b.scene.add(me);
    return me;
  };
  const parts = { body: make(bodyGeo(), 1), link: make(linkGeo(), LINKS), head: make(headGeo(), 1), bone: make(boneGeo(), 4), foot: make(footGeo(), 2) };
  const tint = new THREE.Color();
  for (let i = 0; i < n; i++) {
    // no two are quite the same pink
    const v = 0.86 + r() * 0.2;
    tint.setRGB(Math.min(1.1, v + 0.08), v, v * (0.94 + r() * 0.1));
    parts.body.setColorAt(i, tint);
    parts.head.setColorAt(i, tint);
    for (let k = 0; k < LINKS; k++) parts.link.setColorAt(i * LINKS + k, tint);
  }
  const at = new THREE.Matrix4();
  const stance = { mix: [1, 0, 0] as [number, number, number], walked: 0, pace: 0, t: 0 };
  const scale = new THREE.Vector3();
  b.every((dt, time) => {
    const cat = viewer.cat;
    birds.forEach((bird, i) => {
      const t = (time + i * 37) % bird.loop;
      let k = bird.acts.length - 1;
      while (bird.acts[k].at > t) k--;
      const act = bird.acts[k];
      const before = bird.acts[(k + bird.acts.length - 1) % bird.acts.length];
      const next = bird.acts[k + 1]?.at ?? bird.loop;
      const s = t - act.at;
      const going = act.walk > 0.2 ? Math.min(1, s / act.walk) : 1;
      const heading = act.walk > 0.2 ? Math.atan2(act.x - act.px, act.z - act.pz) : before.yaw;
      let x = act.px + (act.x - act.px) * going;
      let z = act.pz + (act.z - act.pz) * going;
      const walking = going < 1 ? smooth(Math.min(s, act.walk - s) / 0.5) : 0;
      let yaw = going < 1 ? turnTo(before.yaw, heading, smooth(s / 1.1)) : turnTo(heading, act.yaw, smooth((s - act.walk) / 1.6));
      // a cat: heads up, and a step away from him while there is room
      const [ox, oz] = [x + bird.dx - cat.x, z + bird.dz - cat.z];
      const d = Math.hypot(ox, oz) || 1;
      const scared = Math.abs(cat.y - o.y) < 1.5 ? smooth((3.2 - d) / 1.4) : 0;
      let fled = 0;
      if (d < 2 && dt > 0) {
        const step = Math.min(1.3 * dt, 2 - d);
        const [nx, nz] = [bird.dx + (ox / d) * step, bird.dz + (oz / d) * step];
        if (o.free(x + nx, z + nz)) {
          [bird.dx, bird.dz] = [nx, nz];
          fled = 1;
        }
      } else if (d > 4 && (bird.dx || bird.dz)) {
        const l = Math.hypot(bird.dx, bird.dz);
        const f = Math.max(0, 1 - (0.3 * dt) / l);
        bird.dx *= f;
        bird.dz *= f;
        fled = f ? 0.6 : 0;
      }
      x += bird.dx;
      z += bird.dz;
      if (fled === 1) yaw = Math.atan2(ox, oz);
      const settled = going < 1 ? 0 : smooth((s - act.walk - 0.6) / 1.5) * smooth((next - t) / 1.4) * (1 - scared);
      stance.mix[1] = act.what === 1 ? settled : 0;
      stance.mix[2] = act.what === 2 ? settled : 0;
      stance.mix[0] = 1 - stance.mix[1] - stance.mix[2];
      stance.pace = Math.max(walking, fled);
      stance.walked = fled ? time * 0.9 : going * Math.hypot(act.x - act.px, act.z - act.pz);
      stance.t = time + i * 5;
      at.makeRotationY(yaw).scale(scale.set(bird.size, bird.size, bird.size)).setPosition(x, o.y, z);
      pose(at, stance, {
        body: (q) => parts.body.setMatrixAt(i, q),
        link: (j, q) => parts.link.setMatrixAt(i * LINKS + j, q),
        head: (q) => parts.head.setMatrixAt(i, q),
        bone: (j, q) => parts.bone.setMatrixAt(i * 4 + j, q),
        foot: (j, q) => parts.foot.setMatrixAt(i * 2 + j, q),
      });
    });
    for (const p of Object.values(parts)) p.instanceMatrix.needsUpdate = true;
  });
}

// ---------------------------------------------------------------- what swims

/** A closed way round the pond, for ducks on it and koi in it. */
export interface Swim {
  way: readonly (readonly [number, number])[];
  y: number;
  seed: number;
}

/** Ducks, white with black wings, paddling round one behind the other and stopping now and then. */
export function ducks(b: WorldBuilder, o: Swim & { count: number }): void {
  const ball = (sx: number, sy: number, sz: number, x: number, y: number, z: number, c: number): THREE.BufferGeometry => painted(new THREE.SphereGeometry(1, 9, 7).scale(sx, sy, sz).translate(x, y, z), () => c);
  const bits = [
    ball(0.09, 0.075, 0.17, 0, 0.06, 0, 0xf2efe8),
    ball(0.095, 0.05, 0.14, 0, 0.1, -0.05, 0x1c1b20),
    ball(0.04, 0.09, 0.045, 0, 0.17, 0.12, 0xf2efe8),
    ball(0.045, 0.045, 0.055, 0, 0.25, 0.14, 0xf2efe8),
    painted(new THREE.ConeGeometry(0.022, 0.08, 6).rotateX(Math.PI / 2).translate(0, 0.238, 0.22), () => 0xd9a08c),
  ];
  const g = mergeGeometries(bits, false)!;
  for (const q of bits) q.dispose();
  swimmers(b, new THREE.InstancedMesh(g, vcMat(0.8), o.count), o, 0.22, (i, t) => i * 0.9 + Math.sin(t * 0.11 + i) * 1.4, 0.35);
}

/** Koi just under the surface: red, white and gold backs. */
export function koi(b: WorldBuilder, o: Swim & { count: number }): void {
  const g = new THREE.SphereGeometry(1, 8, 6).scale(0.06, 0.012, 0.2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    // it narrows to the tail, and the tail fans out
    p.setX(i, z < -0.1 ? p.getX(i) * 0.6 + Math.sign(p.getX(i)) * Math.max(0, -z - 0.15) * 1.1 : p.getX(i));
  }
  const me = new THREE.InstancedMesh(painted(g, () => 0xffffff), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.72 }), o.count);
  const c = new THREE.Color();
  for (let i = 0; i < o.count; i++) me.setColorAt(i, c.setHex([0xe8622a, 0xf0a03a, 0xf1e6da, 0xd8451f, 0x4a4038][i % 5]));
  swimmers(b, me, o, 0.3, (i) => i * 3.7, 0.9);
  const dark = me.material as THREE.MeshBasicMaterial;
  b.every((_dt, _t, night) => dark.color.setScalar(1 - night * 0.75));
}

function swimmers(b: WorldBuilder, me: THREE.InstancedMesh, o: Swim, speed: number, lag: (i: number, t: number) => number, wide: number): void {
  const curve = new THREE.CatmullRomCurve3(o.way.map(([x, z]) => new THREE.Vector3(x, o.y, z)), true, 'centripetal');
  const len = curve.getLength();
  const table = curve.getSpacedPoints(160);
  const mid = new THREE.Vector3();
  for (const p of table) mid.addScaledVector(p, 1 / table.length);
  me.boundingSphere = new THREE.Sphere(mid, Math.max(...table.map((p) => p.distanceTo(mid))) + 1);
  me.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  b.scene.add(me);
  const r = rng(o.seed);
  const each = Array.from({ length: me.count }, () => ({ off: (r() - 0.5) * wide, s: 0.8 + r() * 0.5, v: 0.85 + r() * 0.3, back: r() < 0.4 }));
  const m = new THREE.Matrix4();
  const at = (d: number, out: THREE.Vector3): THREE.Vector3 => {
    const u = ((((d / len) % 1) + 1) % 1) * 160;
    const i = Math.floor(u) % 160;
    return out.lerpVectors(table[i], table[i + 1], u - Math.floor(u));
  };
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  b.every((_dt, t) => {
    each.forEach((e, i) => {
      const dir = wide > 0.5 && e.back ? -1 : 1;
      const d = dir * (t * speed * (wide > 0.5 ? e.v : 1)) - lag(i, t);
      at(d, p);
      at(d + dir * 0.4, q);
      const off = e.off + Math.sin(t * 0.3 + i) * wide * 0.3;
      const yaw = Math.atan2(q.x - p.x, q.z - p.z) + Math.sin(t * 5 * e.v + i) * 0.12 * wide;
      m.makeRotationY(yaw).scale(q.set(e.s, e.s, e.s)).setPosition(p.x, p.y, p.z);
      m.elements[12] += Math.cos(yaw) * off;
      m.elements[14] -= Math.sin(yaw) * off;
      me.setMatrixAt(i, m);
    });
    me.instanceMatrix.needsUpdate = true;
  });
}
