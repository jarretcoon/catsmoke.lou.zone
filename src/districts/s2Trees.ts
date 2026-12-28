// S2-D7: the street trees of Town Square, the planting half (the choosing half is s2Frontage.ts `streetTrees`). Palms are the Strip's own palm builder, as in S1.
// The shade trees have leaves: the broad-leaved trees of the Wynn's hill (heroWynnTrees.ts), a dark heart with leafy boughs cut out round it.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { palmPieces } from '../world/props.ts';
import { adopt } from './s1Welcome.ts';
import type { Tree } from './s1TreeSelect.ts';
import { fanPalmInto, fanPalmMats } from './s1FanPalm.ts';
import { hillWoods } from './heroWynnTrees.ts';

/** A planted tree: `canary` palms are the stout Canary Island palms of the entrance monuments (S2/town-square-las-vegas/13); every other palm is a fan palm like the street palms in the photos. */
export type PlantedTree = Tree & { canary?: boolean };

/**
 * A palm of the Strip's own builder, made stouter the way the Town Square palms are (the photos: Canary Island and Washingtonia palms with a thick, shaggy trunk and a big round crown):
 * the trunk 1.45 times as thick, the crown (fronds and dates) 1.3 times as wide. Same shared geometry and materials as the Strip's palms, so no memory is added.
 */
function canaryInto(mg: Merger, t: Tree): void {
  for (const [i, p] of palmPieces(t.h, false, t.seed, 'date').entries()) {
    const m = p.matrix.clone().multiply(i === 0 ? new THREE.Matrix4().makeScale(1.45, 1, 1.45) : new THREE.Matrix4().makeScale(1.3, 1.22, 1.3));
    const g = p.geo.clone().applyMatrix4(m);
    g.translate(t.x, 0, t.z);
    mg.add(g, p.mat, p.cast);
  }
}

/** Shade trees with leaves on them, `h` metres tall from `y`; their hearts throw the shade. */
export function shadeTrees(b: DistrictBuilder, trees: readonly { x: number; z: number; h: number; y?: number }[]): void {
  if (!trees.length) return;
  const had = new Set(b.root.children);
  hillWoods(b, trees.map((t) => ({ x: t.x, y: t.y ?? 0, z: t.z, h: t.h, near: true, leafy: true, wide: 1.2 })));
  for (const o of b.root.children) if (!had.has(o) && (o as THREE.InstancedMesh).isInstancedMesh) o.castShadow = true;
}

/** Plants the street trees: palms from the Strip's palm builder, shade trees with leaves; each is solid (trunk width). */
export function* plantStreetTrees(b: DistrictBuilder, trees: readonly PlantedTree[]): Generator<string, void, void> {
  if (!trees.length) return;
  const mg = new Merger();
  // the Boulevard's Washingtonia fans (s1FanPalm.ts): ring-scarred grey trunk, straw skirt, a crown of 34 green fronds
  const fans = fanPalmMats(b);
  let up = 0;
  for (const t of trees) {
    if (++up % 6 === 0) yield 'trees';
    if (t.palm && t.canary) canaryInto(mg, t);
    else if (t.palm) fanPalmInto(mg, fans, t.x, t.z, t.h + 2, t.seed, 0.2);
    b.collider(t.x - 0.3, t.x + 0.3, t.z - 0.3, t.z + 0.3, 0, t.h, true);
  }
  adopt(b, yield* mg.flushing(b));
  shadeTrees(b, trees.filter((t) => !t.palm));
  yield 'shade trees';
}
