// The small dusty leaves of the desert shrubs beside the viewer. world/desertPlants.ts draws the shrub itself, by the thousand and rough: a dark heart
// and some sprigs, which up close is a spiky ball.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { shrubColor, type DesertPlant } from '../world/desertPlants.ts';
import { grove, type GroveTree } from './groves.ts';
import { leafCoat } from './leafBlob.ts';

/** How near, in metres, a shrub has them, and how many shrubs at most do. */
const LEAFY_M = 26;
const LEAFY = 60;
const SUNLIT = new THREE.Color();

const SHAPES = new Map<number, THREE.BufferGeometry>();
/** Its leaves out to the tips of the sprigs, and more close about the heart. One shape for the whole map: hundreds of districts have shrubs, and a copy each was 0.7 MB. */
function leaves(seed: number): THREE.BufferGeometry {
  const made = SHAPES.get(seed);
  if (made) return made;
  const layers = [leafCoat(seed, 260, 0.85), leafCoat(seed + 5, 230, 1.05).scale(0.84, 0.84, 0.84), leafCoat(seed + 9, 170, 1.3).scale(0.68, 0.68, 0.68)];
  const all = mergeGeometries(layers);
  for (const l of layers) l.dispose();
  SHAPES.set(seed, all);
  return all;
}

/** `plants`: what addDesertPlant was given, in the district's own metres. The agaves and the grass among them are left alone. */
export function desertLeaves(b: DistrictBuilder, plants: readonly DesertPlant[]): void {
  const shrubs: GroveTree[] = [];
  for (const { x, y, z, r, seed } of plants) {
    const tint = shrubColor(seed);
    if (tint === null) continue;
    const size = [r * 0.86, r * 0.8, r * 0.86] as const;
    // (the heart is dark: what grows round it is in the sun)
    shrubs.push({ kind: Math.abs(seed) % 2, x, y: y + r * 0.42, z, yaw: seed % 6, near: size, far: size, tint: SUNLIT.setHex(tint).multiplyScalar(1.45).getHex() });
  }
  if (!shrubs.length) return;
  const leaf = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  grove(b, [3, 4].map((s) => ({ near: [{ geo: b.res.shared(leaves(s)), mat: leaf, cast: false }], far: null })), shrubs, LEAFY_M, LEAFY);
}
