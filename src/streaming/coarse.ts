// The coarse index (streaming PR 4; plan section 5 "What must stay always on", section 0.3e).
//
// The valley's finest tiles roll up into cells one level at a time: with a quarter-mile tile, a mile, four miles and sixteen miles
// (tiles.ts levels 1 to 3). Each cell says how much is in it (tiles, hero districts, buildings, roads, the tallest building, bytes of tile
// data). It is always on: the far views of the map, "how much is out there", and the loader's "does anything exist in that direction"
// read it without touching the 10,000 rows.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except
// sibling modules, erasable TypeScript only.

import { ROW_GENERATED, ROW_HERO } from './rows.ts';
import type { PackedRows } from './rows.ts';
import { tileAt, tileId } from './tiles.ts';

export interface CoarseCell {
  readonly level: number;
  readonly x: number;
  readonly z: number;
  /** Level-0 tiles in the cell that hold something (a generated tile or a hero district). */
  readonly tiles: number;
  readonly heroes: number;
  readonly buildings: number;
  readonly roads: number;
  readonly maxHeightM: number;
  /** Bytes of tile data in the pack file under this cell. */
  readonly packBytes: number;
}

export interface CoarseIndex {
  /** Cells of one level (1 to levels - 1), in id order. */
  cells(level: number): ReadonlyArray<CoarseCell>;
  /** The cell of this level that holds world (x, z), or undefined if nothing is in it. */
  atWorld(level: number, x: number, z: number): CoarseCell | undefined;
  /** How many cells there are in all levels. */
  readonly count: number;
  /** Bytes the cells take as plain typed numbers (eight 4-byte numbers a cell). */
  readonly byteLength: number;
}

/** Rolls the level-0 rows of `rows` up into the coarse levels of its grid. */
export function buildCoarse(rows: PackedRows): CoarseIndex {
  const grid = rows.grid;
  type Acc = { level: number; x: number; z: number; tiles: number; heroes: number; buildings: number; roads: number; maxHeightM: number; packBytes: number };
  const byLevel: Map<string, Acc>[] = [];
  for (let l = 0; l < grid.levels; l++) byLevel.push(new Map());
  rows.forEach((r) => {
    if (r.level !== 0 || (r.kind !== ROW_GENERATED && r.kind !== ROW_HERO)) return;
    let x = r.x;
    let z = r.z;
    for (let l = 1; l < grid.levels; l++) {
      x = Math.floor(x / grid.ratio);
      z = Math.floor(z / grid.ratio);
      const id = tileId(l, x, z);
      let a = byLevel[l].get(id);
      if (!a) {
        a = { level: l, x, z, tiles: 0, heroes: 0, buildings: 0, roads: 0, maxHeightM: 0, packBytes: 0 };
        byLevel[l].set(id, a);
      }
      a.tiles++;
      if (r.kind === ROW_HERO) a.heroes++;
      a.buildings += r.buildings;
      a.roads += r.roads;
      if (r.heightM > a.maxHeightM) a.maxHeightM = r.heightM;
      a.packBytes += r.packLength;
    }
  });
  const index: Map<string, CoarseCell>[] = byLevel.map((m) => new Map([...m.entries()].map(([id, a]): [string, CoarseCell] => [id, Object.freeze({ ...a })])));
  const sorted: CoarseCell[][] = index.map((m) => [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([, c]) => c));
  let count = 0;
  for (const l of sorted) count += l.length;
  return {
    cells(level) {
      return sorted[level] ?? [];
    },
    atWorld(level, wx, wz) {
      if (!(level >= 1 && level < grid.levels)) return undefined;
      const k = tileAt(grid, level, wx, wz);
      return index[level].get(tileId(level, k.x, k.z));
    },
    count,
    byteLength: count * 32,
  };
}
