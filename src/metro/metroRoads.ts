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
import type { StripTile } from '../districts/stripTiles.ts';
import { cellAt, streetsOf } from './cells.ts';
import type { CellFile, MetroIndex } from './cells.ts';

export interface RoadTile extends StripTile {
  /** Only the freeways and the bridges: a hand-built district lays the streets under them (Town Square). */
  freeways: boolean;
}
/** The road districts of a square. */
export const roadTiles = (index: MetroIndex, cell: readonly [number, number]): RoadTile[] =>
  index.roads.flatMap(([x0, z0, x1, z1, only]) => {
    const [i, j] = cellAt((x0 + x1) / 2, (z0 + z1) / 2);
    return i === cell[0] && j === cell[1] ? [{ id: `metro-roads-${x0}_${z0}`, x0, x1, z0, z1, freeways: only === 1 }] : [];
  });
export const freewaysOnly = (c: Chunk): Chunk => ({ ...c, ways: c.ways.filter((w) => w.cls.startsWith('motorway') || w.tags.bridge) });

function* build(b: DistrictBuilder, tile: RoadTile, sets: Chunk[], shared: Lanes): Generator<string, void, void> {
  yield* buildRoads(b, tile, sets, shared, new Set(), { driven: (l) => l, exit: () => false });
  foldColours(b);
  yield 'one-coloured things';
}

export function roadRows(file: CellFile, index: MetroIndex): DistrictInput<DistrictBuilder>[] {
  const sets = [streetsOf(file)];
  const freeways = [freewaysOnly(sets[0])];
  const shared = lanesOf(sets);
  return roadTiles(index, file.cell).map((tile) => ({
    id: tile.id,
    bounds: { minX: tile.x0, maxX: tile.x1, minZ: tile.z0, maxZ: tile.z1 },
    origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 },
    version: 1,
    ground: true,
    near: ROADS_NEAR,
    estimate: { vertices: 60000, geometryMB: 4, canvasMB: 1 },
    build: (b) => build(b, tile, tile.freeways ? freeways : sets, shared),
  }));
}
