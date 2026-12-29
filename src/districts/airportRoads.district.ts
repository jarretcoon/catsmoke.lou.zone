// The real roads between the Strip and the airport's terminals, and round its west side: Paradise, Swenson, Tropicana, Russell, Sunset, the Airport
// Connector's open stretches and the terminal drives, drivable the whole way. The same road generator, furniture and life as the Strip's
// (stripRoads.district.ts); what differs is that the terminals' decks and underpasses are laid at grade, and the long tunnel under the runways at its depth (airportPlan.ts, flatRoads).
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import type { Chunk } from '../world/roadGen.ts';
import { ROAD_TILES, flatRoads } from './airportPlan.ts';
import type { AirportData } from './airportPlan.ts';
import { innerWays } from './edgePlan.ts';
import { lanes } from './laneClear.ts';
import { buildRoads, edgeRoads } from './stripRoads.district.ts';
import { localChunks, oneOwner } from './stripTiles.ts';

const DATA = import.meta.glob('../../data/osm/airport.json', { import: 'default' }) as Record<string, () => Promise<AirportData>>;
/** (A road is in the cell its first point lies in: Eastern Avenue begins a cell further east than the tiles, Gilespie Street one further south.) */
const ROADS = import.meta.glob('../../data/osm/chunks/south/e{-01,+00,+01,+02,+03}_n{-03,-02,-01,+00,+01,+02}.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;
/** North of lat 36.112 the roads are in the Strip's download. */
const NORTH = import.meta.glob('../../data/osm/chunks/strip/e{+00,+01}_n*.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;

/** Nearer than the Strip's own roads, so the Strip pays little for them. */
const NEAR = { loadM: 1000, keepM: 1300 } as const;

const read = <T>(files: Record<string, () => Promise<T>>): Promise<T[]> => Promise.all(Object.keys(files).sort().map((k) => files[k]()));

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(ROAD_TILES[0].id)) return ROAD_TILES.map((t) => t.id);
  const [[data], south, north, shared, edge] = await Promise.all([read(DATA), read(ROADS), read(NORTH), lanes(), edgeRoads()]);
  const chunks = [...oneOwner(south, north), ...innerWays(edge)];
  const closed = new Set(edge.closed);
  await ensureTerrain({ minX: Math.min(...ROAD_TILES.map((t) => t.x0)), minZ: Math.min(...ROAD_TILES.map((t) => t.z0)), maxX: Math.max(...ROAD_TILES.map((t) => t.x1)), maxZ: Math.max(...ROAD_TILES.map((t) => t.z1)) });
  const sets = flatRoads(chunks, data.boundary);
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
      build: (b) => buildRoads(b, tile, sets, shared, closed),
    });
  }
  return ids;
}
