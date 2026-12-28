// The Washingtonia fan palms down the Boulevard's median: the tree the sidewalks have (world/props.ts: a slim ringed trunk, a skirt of dead fronds, a round
// crown of leaves that part into fingers), put into a district's merged meshes. Until 12-27 the median had one of its own with plain green paddles for leaves.
import { palmPieces } from '../world/props.ts';
import type { Merger } from '../world/southKit.ts';

/** One fan palm of height `h` (its crown's middle at 0.86 of that) at (x, z), its base at y0; `seed` picks its crown, its lean and its turn. */
export function fanPalmInto(mg: Merger, x: number, z: number, h: number, seed: number, y0 = 0): void {
  for (const p of palmPieces(h * 0.86, false, seed, 'fan')) mg.add(p.geo.clone().applyMatrix4(p.matrix).translate(x, y0, z), p.mat, p.cast);
}
