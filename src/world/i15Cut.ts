import * as THREE from 'three';
import { pathFrom, type PathPt } from './bridgeKit';

/**
 * The I-15 cut through the Resort Corridor. In real life the freeway runs in a trench from Flamingo Rd down past
 * Harmon Ave to Tropicana Ave, so all three cross streets pass over it almost level with the street. One trench
 * serves the three crossings (they are only a couple of hundred metres apart, so separate dips would be three
 * short ditches). Everything the freeway is made of (carriageways, median barrier, light poles, traffic) follows
 * cutY(z): 0 at street level north of Flamingo and south of Tropicana, eased down to -depth in between.
 */
export const CUT = {
  /** Where the trench starts dipping (north of Flamingo) and where it is back at street level (south of Tropicana). */
  zA: -100,
  zD: 550,
  /** The flat bottom: from just north of the Flamingo deck (z -9.75..9.75) to just south of the Tropicana deck (z 432..453). */
  zB: -30,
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

/** A centreline running south along x, following the trench floor, one point every `step` metres (default: the whole cut). */
export function cutPath(x: number, step = 3, z0 = CUT.zA, z1 = CUT.zD): PathPt[] {
  const pts: THREE.Vector3[] = [];
  for (let z = z0; z < z1; z += step) pts.push(new THREE.Vector3(x, cutY(z), z));
  pts.push(new THREE.Vector3(x, cutY(z1), z1));
  return pathFrom(pts);
}
