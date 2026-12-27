// Downtown's roads at true position: the Boulevard from where the Strip's road tiles end up to Fremont Street, and the streets of the grid. The same
// road builder as the Strip's (stripRoads.district.ts), on downtown's map data. What goes where: downtownPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import type { Chunk } from '../world/roadGen.ts';
import { ROAD_TILES } from './downtownPlan.ts';
import { innerWays } from './edgePlan.ts';
import { lanes } from './laneClear.ts';
import { ROADS_NEAR } from './seenFrom.ts';
import { oneOwner } from './stripTiles.ts';
import { buildRoads, edgeRoads } from './stripRoads.district.ts';

type Files = Record<string, () => Promise<Chunk>>;
const DOWNTOWN = import.meta.glob('../../data/osm/chunks/downtown/e*.json', { import: 'default' }) as Files;
/** A way that crosses both downloads is taken from the Strat's, as the Strip's tiles take it. */
const STRAT = import.meta.glob('../../data/osm/chunks/strat/e*.json', { import: 'default' }) as Files;

const read = (files: Files): Promise<Chunk[]> => Promise.all(Object.keys(files).sort().map((k) => files[k]()));
let loaded: Promise<Chunk[]> | null = null;
const chunks = (): Promise<Chunk[]> => (loaded ??= Promise.all([read(STRAT), read(DOWNTOWN), edgeRoads()]).then(([strat, downtown, edge]) => [...oneOwner(strat, downtown), ...innerWays(edge)]));

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const ids = ROAD_TILES.map((t) => t.id);
  if (registry.has(ids[0])) return ids;
  await ensureTerrain({ minX: Math.min(...ROAD_TILES.map((t) => t.x0)), minZ: Math.min(...ROAD_TILES.map((t) => t.z0)), maxX: Math.max(...ROAD_TILES.map((t) => t.x1)), maxZ: Math.max(...ROAD_TILES.map((t) => t.z1)) });
  const sets = await chunks();
  const shared = await lanes();
  const closed = new Set((await edgeRoads()).closed);
  for (const tile of ROAD_TILES) {
    registry.add({
      id: tile.id,
      bounds: { minX: tile.x0, maxX: tile.x1, minZ: tile.z0, maxZ: tile.z1 },
      origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 },
      version: 1,
      ground: true,
      near: ROADS_NEAR,
      estimate: { vertices: 60000, geometryMB: 4, canvasMB: 1 },
      build: (b) => buildRoads(b, tile, sets, shared, closed),
    });
  }
  return ids;
}
