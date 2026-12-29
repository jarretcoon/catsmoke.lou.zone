// The Boulevard's roads south of the Beltway: Warm Springs Road, the streets of the motels and the drives of the South Premium Outlets, down to where the city's
// edge begins. The same road builder, furniture and traffic as the Strip's (stripRoads.district.ts); what stands beside them is airport.district.ts, which
// builds the town on both sides of x 440 the same way.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { lanes } from './laneClear.ts';
import { roadSets } from './roadSources.ts';
import { SOUTH_BOX, SOUTH_TILES } from './southPlan.ts';
import { buildRoads } from './stripRoads.district.ts';

const NEAR = { loadM: 1000, keepM: 1300 } as const;

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const ids = SOUTH_TILES.map((t) => t.id);
  if (registry.has(ids[0])) return ids;
  const [sets, shared] = await Promise.all([roadSets('south'), lanes()]);
  await ensureTerrain({ minX: SOUTH_BOX.x0, minZ: SOUTH_BOX.z0, maxX: SOUTH_BOX.x1, maxZ: SOUTH_BOX.z1 });
  for (const tile of SOUTH_TILES) {
    registry.add({
      id: tile.id,
      bounds: { minX: tile.x0, maxX: tile.x1, minZ: tile.z0, maxZ: tile.z1 },
      origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 },
      version: 1,
      ground: true,
      near: NEAR,
      estimate: { vertices: 60000, geometryMB: 3, canvasMB: 1 },
      build: (b) => buildRoads(b, tile, sets, shared, 'south'),
    });
  }
  return ids;
}
