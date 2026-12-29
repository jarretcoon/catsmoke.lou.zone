// People standing where nobody walks (a roof terrace, a hotel's drive, a wedding party): what the crowd looks like, on the spots the caller names.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { crowdLook, POSE } from '../humanKit.ts';
import type { LookOverride } from '../humanKit.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import { stillPeople } from './stillPeople.ts';

/** In the district's own numbers: the feet, and the way they look (0 is south). */
export interface Stander {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pose: keyof typeof POSE;
  /** Clothes that are not left to chance. */
  look?: LookOverride;
}

/** `name`: a word for the group, so that two groups of one district are different people. What is put under the mesh it returns is seen when they are. */
export function standers(b: DistrictBuilder, name: string, list: readonly Stander[]): THREE.Object3D | null {
  if (!list.length) return null;
  return stillPeople(b, `standers-${name}`, list.map((p, i) => {
    const R = makeRng(hashString(`${b.def.id}|${name}|${i}`));
    return { ...p, look: crowdLook(R, p.look), pose: POSE[p.pose], seed: R(), tall: p.pose === 'sit' ? undefined : R() };
  }));
}
