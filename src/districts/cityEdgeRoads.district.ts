// The roads just past the border of the true-size map: Flamingo, Sahara, Tropicana and the other big streets go on for about 1,000 ft between the tract walls
// and end at a full closure, the freeways go on for about 1,500 ft and out of sight under a last bridge, and Eastern Avenue and Maryland Parkway, which weave
// over the border and back, are whole. The same road builder as the Strip's (stripRoads.district.ts), so curbs, lamps, lane lines and heights run on without
// a seam. What goes where is worked out by scripts/edge-of-town.mjs; the walls, the houses and the closures are cityEdge.district.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import type { Chunk } from '../world/roadGen.ts';
import { drivenPart, edgeChunks, goneAt, portalsOf } from './edgePlan.ts';
import type { EdgeRoads } from './edgePlan.ts';
import { EDGE_TILES } from './edgeTiles.ts';
import { foldColours } from './foldColours.ts';
import { lanes } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import { buildRoads, edgeRoads } from './stripRoads.district.ts';
import { oneOwner } from './stripTiles.ts';
import type { StripTile } from './stripTiles.ts';

type Files = Record<string, () => Promise<Chunk>>;
const SOUTH = import.meta.glob('../../data/osm/chunks/south/e*.json', { import: 'default' }) as Files;
const NORTH = import.meta.glob('../../data/osm/chunks/strip/e*.json', { import: 'default' }) as Files;
const STRAT = import.meta.glob('../../data/osm/chunks/strat/e*.json', { import: 'default' }) as Files;
const DOWNTOWN = import.meta.glob('../../data/osm/chunks/downtown/e*.json', { import: 'default' }) as Files;
const read = (files: Files): Promise<Chunk[]> => Promise.all(Object.keys(files).sort().map((k) => files[k]()));

/** As near as the airport's roads: from further off a street that ends in the distance is a line on the ground. */
const NEAR = { loadM: 1000, keepM: 1300 } as const;

function* build(b: DistrictBuilder, tile: StripTile, maps: Chunk[], edge: EdgeRoads, shared: Lanes): Generator<string, void, void> {
  const portals = portalsOf(edge);
  const sets = edgeChunks(tile, maps, edge);
  yield 'edge map';
  yield* buildRoads(b, tile, sets, shared, new Set(edge.closed), { driven: (l) => drivenPart(l, portals), exit: (x, z) => goneAt(portals, x, z) });
  foldColours(b);
  yield 'one-coloured things';
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const ids = EDGE_TILES.map((t) => t.id);
  if (registry.has(ids[0])) return ids;
  const [south, north, strat, downtown, edge, shared] = await Promise.all([read(SOUTH), read(NORTH), read(STRAT), read(DOWNTOWN), edgeRoads(), lanes()]);
  const maps = oneOwner(oneOwner(oneOwner(south, north), strat), downtown);
  await ensureTerrain({ minX: Math.min(...EDGE_TILES.map((t) => t.x0)), minZ: Math.min(...EDGE_TILES.map((t) => t.z0)), maxX: Math.max(...EDGE_TILES.map((t) => t.x1)), maxZ: Math.max(...EDGE_TILES.map((t) => t.z1)) });
  for (const tile of EDGE_TILES) {
    registry.add({
      id: tile.id,
      bounds: { minX: tile.x0, maxX: tile.x1, minZ: tile.z0, maxZ: tile.z1 },
      origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 },
      version: 1,
      ground: true,
      near: NEAR,
      estimate: { vertices: 24000, geometryMB: 2, canvasMB: 1 },
      build: (b) => build(b, tile, maps, edge, shared),
    });
  }
  return ids;
}
