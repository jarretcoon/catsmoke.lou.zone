import * as THREE from 'three';
import { pathFrom, type PathPt } from './bridgeKit';

/**
 * The I-15 cut at Tropicana. In real life the freeway runs in a trench there, so Tropicana Ave crosses it
 * almost level with the street. Everything the freeway is made of (carriageways, median barrier, light poles,
 * traffic) follows cutY(z): 0 at street level north and south of the trench, eased down to -depth through the
 * Tropicana crossing.
 */
export const CUT = {
  /** Where the trench starts dipping (north) and where it is back at street level (south). */
  zA: 336,
  zD: 550,
  /** The flat bottom, under the Tropicana deck (z 432..453). */
  zB: 418,
  zC: 468,
  depth: 5.6,
  /** Retaining-wall faces (the trench interior is between them). */
  eastX: -173.3,
  westX: -213.6,
};

const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/** Height of the freeway surface (relative to street level) at z. */
export function cutY(z: number): number {
  if (z <= CUT.zA || z >= CUT.zD) return 0;
  if (z < CUT.zB) return -CUT.depth * ease((z - CUT.zA) / (CUT.zB - CUT.zA));
  if (z <= CUT.zC) return -CUT.depth;
  return -CUT.depth * ease((CUT.zD - z) / (CUT.zD - CUT.zC));
}

/** True when (x, z) lies in the trench footprint (between the retaining walls, along its length). */
export function inCut(x: number, z: number): boolean {
  return x < CUT.eastX && x > CUT.westX && z > CUT.zA && z < CUT.zD;
}

/** A centreline running south along x, following the trench floor, one point every `step` metres. */
export function cutPath(x: number, step = 3): PathPt[] {
  const pts: THREE.Vector3[] = [];
  for (let z = CUT.zA; z < CUT.zD; z += step) pts.push(new THREE.Vector3(x, cutY(z), z));
  pts.push(new THREE.Vector3(x, 0, CUT.zD));
  return pathFrom(pts);
}
