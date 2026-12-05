import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { mat, mesh } from './props';
import { decor } from './usable';

/**
 * A door on a porta-potty cabin: a lighter blue panel with its handle, the green VACANT tab and a brace along the top, the same look as the
 * Hard Rock site's cabins (westSide.ts). The cabins themselves are solid (each site gives them a collider), so the door is scenery on purpose
 * and the usable census (usable.ts) is told so: nobody goes in.
 *
 * `face` is the side the door looks out of, `half` how far that face is from the cabin's centre (0.6 for a 1.2 m cabin).
 */
export type PottyFace = '+x' | '-x' | '+z' | '-z';

const YAW: Record<PottyFace, number> = { '+z': 0, '+x': Math.PI / 2, '-z': Math.PI, '-x': -Math.PI / 2 };
const OUT: Record<PottyFace, [number, number]> = { '+z': [0, 1], '+x': [1, 0], '-z': [0, -1], '-x': [-1, 0] };

let parts: { door: THREE.MeshStandardMaterial; dark: THREE.MeshStandardMaterial; vacant: THREE.MeshStandardMaterial } | null = null;

export function pottyDoor(b: WorldBuilder, cx: number, cz: number, face: PottyFace, half = 0.6): void {
  parts ??= { door: mat(0x4f86e0, 0.55), dark: mat(0x1a2a44, 0.5), vacant: mat(0x2fbf55, 0.5) };
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.86, 1.8, 0.04), parts.door, 0, 1.0, half + 0.02));
  g.add(mesh(new THREE.BoxGeometry(0.06, 0.2, 0.05), parts.dark, 0.3, 1.05, half + 0.06));
  g.add(mesh(new THREE.BoxGeometry(0.18, 0.1, 0.05), parts.vacant, 0.3, 1.32, half + 0.06));
  g.add(mesh(new THREE.BoxGeometry(0.5, 0.05, 0.05), parts.dark, 0, 1.76, half + 0.04));
  b.add(g, cx, 0, cz, YAW[face]);
  const [ox, oz] = OUT[face];
  decor('door', cx + ox * (half + 1), cz + oz * (half + 1), 'porta-potty door: a painted panel on a solid cabin, the VACANT tab never turns; nobody goes in');
}
