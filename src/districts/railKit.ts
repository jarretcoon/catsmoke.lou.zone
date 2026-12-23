// Pieces of a train line that follow its track (src/realMap/rail.ts): a profile drawn along it, the steel truss under it, a flight of steps to it.
import * as THREE from 'three';
import type { Track } from '../realMap/rail.ts';

/** A corner of a profile: metres to the right of the track's middle, and metres over the ground. */
type Corner = readonly [side: number, y: number];

export const boxOf = (a: number, b: number, y0: number, y1: number): Corner[] => {
  const [l, r] = [Math.min(a, b), Math.max(a, b)];
  return [[l, y0], [r, y0], [r, y1], [l, y1]];
};

/** `profile` (convex, any way round) drawn along the track from `s0` to `s1`, closed at both ends. World metres less (ox, oz); `up`: how much higher it is at a place. */
export function along(track: Track, s0: number, s1: number, profile: readonly Corner[], ox: number, oz: number, step = 3, up: (x: number, z: number) => number = () => 0): THREE.BufferGeometry {
  const n = Math.max(1, Math.ceil((s1 - s0) / step));
  const ring = (s: number): THREE.Vector3[] => profile.map(([side, y]) => {
    const [x, z] = track.beside(s, side);
    return new THREE.Vector3(x - ox, y + up(x, z), z - oz);
  });
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const mid = new THREE.Vector3();
  const [e, f, k] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  /** A flat piece facing away from `mid`. */
  const face = (pts: THREE.Vector3[], us: readonly (readonly [number, number])[]): void => {
    k.crossVectors(e.subVectors(pts[1], pts[0]), f.subVectors(pts[2], pts[0]));
    if (k.lengthSq() < 1e-12) return;
    k.normalize();
    const out = k.dot(e.subVectors(pts[0], mid)) >= 0;
    if (!out) k.negate();
    for (let i = 1; i + 1 < pts.length; i++) for (const j of out ? [0, i, i + 1] : [0, i + 1, i]) {
      pos.push(pts[j].x, pts[j].y, pts[j].z);
      nor.push(k.x, k.y, k.z);
      uv.push(us[j][0], us[j][1]);
    }
  };
  let a = ring(s0);
  const middle = (r: THREE.Vector3[]): THREE.Vector3 => r.reduce((m, p) => m.add(p), new THREE.Vector3()).divideScalar(r.length);
  const flat = profile.map((_, i) => [i / profile.length, 0] as const);
  mid.copy(middle(ring(s0 + Math.min(step, s1 - s0) / 2)));
  face(a, flat);
  for (let i = 1; i <= n; i++) {
    const [u0, u1] = [s0 + ((s1 - s0) * (i - 1)) / n, s0 + ((s1 - s0) * i) / n];
    const b = ring(u1);
    mid.copy(middle(a)).add(middle(b)).multiplyScalar(0.5);
    for (let j = 0; j < profile.length; j++) {
      const m = (j + 1) % profile.length;
      face([a[j], a[m], b[m], b[j]], [[u0, 0], [u0, 1], [u1, 1], [u1, 0]]);
    }
    if (i === n) face(b, flat);
    a = b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** A thin four-sided bar, round enough from the street: eight corners, open ends. */
class Bars {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly idx: number[] = [];
  private readonly d = new THREE.Vector3();
  private readonly u = new THREE.Vector3();
  private readonly v = new THREE.Vector3();

  add(a: THREE.Vector3, b: THREE.Vector3, r: number): void {
    this.d.subVectors(b, a).normalize();
    this.u.set(0, 1, 0);
    if (Math.abs(this.d.y) > 0.9) this.u.set(1, 0, 0);
    this.v.crossVectors(this.d, this.u).normalize();
    this.u.crossVectors(this.v, this.d);
    const at = this.pos.length / 3;
    for (const p of [a, b]) for (let i = 0; i < 4; i++) {
      const [cu, cv] = [[1, 1], [1, -1], [-1, -1], [-1, 1]][i];
      const [x, y, z] = [this.u.x * cu + this.v.x * cv, this.u.y * cu + this.v.y * cv, this.u.z * cu + this.v.z * cv];
      this.pos.push(p.x + x * r, p.y + y * r, p.z + z * r);
      this.nor.push(x * Math.SQRT1_2, y * Math.SQRT1_2, z * Math.SQRT1_2);
    }
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.idx.push(at + i, at + 4 + i, at + j, at + j, at + 4 + i, at + 4 + j);
    }
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setIndex(this.idx);
    return g;
  }
}

/** The steel truss a cable train runs on: two chords above and two below, struts between them, and the running rails on top. Its top is at `top`. */
export function truss(track: Track, s0: number, s1: number, top: number, ox: number, oz: number, deep = 1): THREE.BufferGeometry {
  const bars = new Bars();
  const panels = Math.max(1, Math.round((s1 - s0) / 2.4));
  const p = (s: number, side: number, y: number): THREE.Vector3 => {
    const [x, z] = track.beside(s, side);
    return new THREE.Vector3(x - ox, y, z - oz);
  };
  const [hi, lo] = [top - 0.14, top - deep];
  for (let i = 0; i < panels; i++) {
    const [a, b] = [s0 + ((s1 - s0) * i) / panels, s0 + ((s1 - s0) * (i + 1)) / panels];
    for (const side of [-0.95, 0.95]) {
      bars.add(p(a, side, hi), p(b, side, hi), 0.08);
      bars.add(p(a, side, lo), p(b, side, lo), 0.08);
      bars.add(p(a, side * 0.74, top - 0.04), p(b, side * 0.74, top - 0.04), 0.045);
      const m = (a + b) / 2;
      bars.add(p(a, side, lo), p(m, side, hi), 0.045);
      bars.add(p(m, side, hi), p(b, side, lo), 0.045);
    }
    bars.add(p(a, -0.95, hi), p(a, 0.95, hi), 0.05);
    bars.add(p(a, -0.95, lo), p(b, 0.95, lo), 0.04);
  }
  return bars.geometry();
}
