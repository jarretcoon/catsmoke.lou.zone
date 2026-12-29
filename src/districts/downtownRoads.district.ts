// Downtown's roads at true position: the Boulevard from where the Strip's road tiles end up to Fremont Street, and the streets of the grid. The same
// road builder as the Strip's (stripRoads.district.ts), on downtown's map data. What goes where: downtownPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { ROAD_TILES } from './downtownPlan.ts';
import { lanes } from './laneClear.ts';
import { roadSets } from './roadSources.ts';
import { ROADS_NEAR } from './seenFrom.ts';
import { buildRoads } from './stripRoads.district.ts';

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const ids = ROAD_TILES.map((t) => t.id);
  if (registry.has(ids[0])) return ids;
  await ensureTerrain({ minX: Math.min(...ROAD_TILES.map((t) => t.x0)), minZ: Math.min(...ROAD_TILES.map((t) => t.z0)), maxX: Math.max(...ROAD_TILES.map((t) => t.x1)), maxZ: Math.max(...ROAD_TILES.map((t) => t.z1)) });
  const sets = await roadSets('downtown');
  const shared = await lanes();
  for (const tile of ROAD_TILES) {
    registry.add({
      id: tile.id,
      bounds: { minX: tile.x0, maxX: tile.x1, minZ: tile.z0, maxZ: tile.z1 },
      origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 },
      version: 1,
      ground: true,
      near: ROADS_NEAR,
      estimate: { vertices: 60000, geometryMB: 4, canvasMB: 1 },
      build: (b) => buildRoads(b, tile, sets, shared, 'downtown'),
    });
  }
  return ids;
}
