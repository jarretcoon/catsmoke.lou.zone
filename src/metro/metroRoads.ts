// The streets and the freeways of the valley round the hand-built map, half a mile square at a time, from data/metro (cells.ts). The same road builder as the Strip's
// (stripRoads.district.ts): lanes, curbs, medians, signals that work, lamps, bridges and ramps, traffic and people. Where the two maps meet both read the same streets, so
// lanes, heights and cars run on over the border.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictInput } from '../streaming/registry.ts';
import type { Chunk } from '../world/roadGen.ts';
import { foldColours } from '../districts/foldColours.ts';
import { lanesOf } from '../districts/laneClear.ts';
import type { Lanes } from '../districts/laneClear.ts';
import { ROADS_NEAR } from '../districts/seenFrom.ts';
import { buildRoads } from '../districts/stripRoads.district.ts';
import { cellName, freewaysOnly, roadTiles, streetsOf } from './cells.ts';
import type { CellFile, MetroIndex, RoadTile } from './cells.ts';

function* build(b: DistrictBuilder, tile: RoadTile, sets: Chunk[], shared: Lanes, name: string): Generator<string, void, void> {
  yield* buildRoads(b, tile, sets, shared, `${tile.freeways ? 'freeways' : 'valley'} ${name}`, true);
  foldColours(b);
  yield 'one-coloured things';
}

/** The streets of a square, and where they may not be stood on. */
export function streets(file: CellFile): { sets: Chunk[]; shared: Lanes } {
  const sets = [streetsOf(file)];
  return { sets, shared: lanesOf(sets) };
}
export function roadRows(file: CellFile, index: MetroIndex, { sets, shared }: { sets: Chunk[]; shared: Lanes }): DistrictInput<DistrictBuilder>[] {
  const freeways = [freewaysOnly(sets[0])];
  return roadTiles(index, file.cell).map((tile) => ({
    id: tile.id,
    bounds: { minX: tile.x0, maxX: tile.x1, minZ: tile.z0, maxZ: tile.z1 },
    origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 },
    version: 1,
    ground: true,
    near: ROADS_NEAR,
    estimate: { vertices: 60000, geometryMB: 4, canvasMB: 1 },
    build: (b) => build(b, tile, tile.freeways ? freeways : sets, shared, cellName(...file.cell)),
  }));
}
