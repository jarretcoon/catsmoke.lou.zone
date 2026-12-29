// The real roads between the Strip and the airport's terminals, and round its west side: Paradise, Swenson, Tropicana, Russell, Sunset, the Airport
// Connector's open stretches and the terminal drives, drivable the whole way. The same road generator, furniture and life as the Strip's
// (stripRoads.district.ts); what differs is that the terminals' decks and underpasses are laid at grade, and the long tunnel under the runways at its depth (airportPlan.ts, flatRoads).
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { ROAD_TILES } from './airportPlan.ts';
import { roadSets } from './roadSources.ts';
import { lanes } from './laneClear.ts';
import { buildRoads } from './stripRoads.district.ts';
import { localChunks } from './stripTiles.ts';

/** Nearer than the Strip's own roads, so the Strip pays little for them. */
const NEAR = { loadM: 1000, keepM: 1300 } as const;

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(ROAD_TILES[0].id)) return ROAD_TILES.map((t) => t.id);
  const [sets, shared] = await Promise.all([roadSets('airport'), lanes()]);
  await ensureTerrain({ minX: Math.min(...ROAD_TILES.map((t) => t.x0)), minZ: Math.min(...ROAD_TILES.map((t) => t.z0)), maxX: Math.max(...ROAD_TILES.map((t) => t.x1)), maxZ: Math.max(...ROAD_TILES.map((t) => t.z1)) });
  const ids: string[] = [];
  for (const tile of ROAD_TILES) {
    // a square with no road on it (the middle of the airfield) is not a district
    const has = localChunks(tile, sets).some((c) => c.ways.some((w) => w.k === 'road' && w.pts.some(([x, z]) => x >= tile.x0 && x < tile.x1 && z >= tile.z0 && z < tile.z1)));
    if (!has) continue;
    ids.push(tile.id);
    registry.add({
      id: tile.id,
      bounds: { minX: tile.x0, maxX: tile.x1, minZ: tile.z0, maxZ: tile.z1 },
      origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 },
      version: 1,
      ground: true,
      near: NEAR,
      estimate: { vertices: 40000, geometryMB: 2, canvasMB: 1 },
      build: (b) => buildRoads(b, tile, sets, shared, 'airport'),
    });
  }
  return ids;
}
