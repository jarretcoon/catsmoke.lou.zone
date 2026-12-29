// The fire hydrants: where they are now, and their shape, the yellow barrel hydrant of the Strip's photographs: on its black foot, with bolted flanges, a domed bonnet, the big
// outlet to the street, two hose outlets with their caps and chains.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PlatformBox } from './builder';

/** A fire hydrant on a street that is loaded (world metres). The street blocks put them in the list (districts/hydrantKit.ts); src/gushers.ts knocks them off. */
export interface Hydrant {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Knocked off its flange. */
  off: boolean;
  /** Takes it out of the picture, or puts it back. */
  show(on: boolean): void;
  /** What Lou and a slow car bump into. */
  box: PlatformBox;
}
export const hydrants = new Set<readonly Hydrant[]>();

export interface HydrantSpot {
  /** District-local, on the ground. */
  x: number;
  y: number;
  z: number;
  /** Its big outlet faces the street. */
  yaw: number;
  /** The blue reflector that is glued to the road beside every hydrant in Las Vegas (since 1982), so that the crews see at night where to stop. */
  dot: [number, number, number];
}

const YELLOW = 0xe3a30c, FOOT = 0x26231f, IRON = 0x8d8f92, BRASS = 0x6f5a34;
export const HYDRANT_H = 0.86;
let geo: THREE.BufferGeometry | null = null;
let mat: THREE.MeshStandardMaterial | null = null;

/** The one shape of them all, its foot at the origin and its big outlet to +Z (kept: every block shares it). */
export function hydrantShape(): { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial } {
  if (geo && mat) return { geo, mat };
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0): void => {
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
    g.deleteAttribute('uv');
    parts.push(g.translate(x, y, z));
  };
  const tube = (r1: number, r2: number, h: number, n = 12): THREE.BufferGeometry => new THREE.CylinderGeometry(r1, r2, h, n);
  add(tube(0.115, 0.13, 0.12), FOOT, 0, 0.06);
  add(tube(0.172, 0.172, 0.026), YELLOW, 0, 0.135);
  add(tube(0.172, 0.172, 0.026), YELLOW, 0, 0.166);
  add(tube(0.108, 0.115, 0.42), YELLOW, 0, 0.385);
  add(tube(0.16, 0.16, 0.026), YELLOW, 0, 0.604);
  add(tube(0.16, 0.16, 0.026), YELLOW, 0, 0.635);
  for (const [y, r] of [[0.15, 0.148], [0.619, 0.138]]) {
    for (let i = 0; i < 6; i++) {
      const u = (i / 6) * Math.PI * 2 + 0.3;
      add(tube(0.014, 0.014, 0.078, 5), IRON, Math.cos(u) * r, y, Math.sin(u) * r);
    }
  }
  add(new THREE.SphereGeometry(0.122, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.95, 1), YELLOW, 0, 0.648);
  add(tube(0.04, 0.05, 0.035, 8), YELLOW, 0, 0.775);
  add(tube(0.02, 0.026, 0.05, 5), BRASS, 0, 0.815);
  // the big outlet, to the street
  add(tube(0.082, 0.082, 0.13).rotateX(Math.PI / 2), YELLOW, 0, 0.47, 0.13);
  add(tube(0.1, 0.1, 0.055).rotateX(Math.PI / 2), YELLOW, 0, 0.47, 0.215);
  add(tube(0.022, 0.026, 0.04, 5).rotateX(Math.PI / 2), BRASS, 0, 0.47, 0.262);
  // the two for the hoses, and the chains their caps hang on
  for (const s of [-1, 1]) {
    add(tube(0.052, 0.052, 0.11, 10).rotateZ(Math.PI / 2), YELLOW, s * 0.14, 0.47);
    add(tube(0.066, 0.066, 0.045, 10).rotateZ(Math.PI / 2), YELLOW, s * 0.205, 0.47);
    add(tube(0.016, 0.02, 0.032, 5).rotateZ(Math.PI / 2), BRASS, s * 0.243, 0.47);
    const line = new THREE.CatmullRomCurve3([[s * 0.2, 0.41, 0.03], [s * 0.18, 0.33, 0.1], [s * 0.11, 0.31, 0.16], [s * 0.03, 0.39, 0.19]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    add(new THREE.TubeGeometry(line, 8, 0.0075, 3), IRON);
  }
  const all = mergeGeometries(parts.map((g) => g.toNonIndexed()), false);
  all.computeBoundingSphere();
  geo = all;
  mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.12 });
  return { geo, mat };
}
