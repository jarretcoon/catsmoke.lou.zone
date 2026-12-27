// S1 trees, the planting half: palms from the Strip's own palm builder, broadleaf trees as a forked canopy tree of leaf cards (foliage.ts). Which trees stand where is s1TreeSelect.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { adopt } from './s1Welcome.ts';
import type { Tree } from './s1TreeSelect.ts';

/** Plants the trees: palms from the Strip's own palm builder, broadleaf trees as a forked trunk with loose clumps of leaves; each is solid (trunk width) so no tree can be walked through. */
export function* plantTrees(b: DistrictBuilder, trees: readonly Tree[]): Generator<string, void, void> {
  if (!trees.length) return;
  const mg = new Merger();
  const leaves = new Foliage();
  let up = 0;
  for (const t of trees) {
    if (t.palm) palmInto(mg, t.x, t.z, t.h, t.seed, 0);
    else leaves.broadleaf(t.x, 0, t.z, t.h, t.seed);
    b.collider(t.x - 0.3, t.x + 0.3, t.z - 0.3, t.z + 0.3, 0, t.h, true);
    if (++up % 6 === 0) yield 'trees';
  }
  adopt(b, yield* mg.flushing(b));
  if (leaves.corners) {
    const mesh = leaves.mesh(foliageMaterial(b))!;
    b.res.geometry(mesh.geometry);
    b.add(mesh);
  }
}

