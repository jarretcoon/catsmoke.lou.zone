// The tile registry rows, packed (streaming PR 4; plan section 0.3e and section 5).
//
// Every tile of the valley has one small row, always in memory: which tile it is, which version of its data, what kind of place it is,
// how many buildings and roads it has, how tall its tallest building is, and where its data sits in the pack file (an offset and a length,
// so the tile-data loader of PR 5 can fetch it with one range request). About 10,000 tiles at a quarter of a mile. As plain objects with a
// string id that is 0.61 MB of JSON and 0.84 MB of heap (measured 12-04); packed into typed arrays the same rows are 20 bytes each, so
// 10,000 of them are 200 KB with nothing for the garbage collector to walk.
//
// `packRows` takes the rows once (sorted by level, then z, then x, so two runs agree and a lookup is a binary search); `within` finds the
// tiles near a point nearest first. The plan measured 0.3 to 77 microseconds for the query at 0.3 to 10 miles, so no index beyond the sort.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except
// sibling modules, erasable TypeScript only.

import { distanceToBounds, parseTileId, tileAt, tileBounds, tileId, tileSize } from './tiles.ts';
import type { Bounds, TileGrid } from './tiles.ts';

/** `kind`: what is at the tile. 0 is nothing (the row exists so a hole is told from a tile that was never listed). */
export const ROW_NOTHING = 0;
/** A generated tile: its data is in the pack file and its fine meta is range-loaded. */
export const ROW_GENERATED = 1;
/** A hero district sits here: its meta is always on and its build is in the game (it is registered under its name, not this id). */
export const ROW_HERO = 2;

/** One tile's row. */
export interface TileRow {
  readonly level: number;
  readonly x: number;
  readonly z: number;
  /** Version of the tile's data (a tile whose version changed is fetched again). */
  readonly version: number;
  readonly kind: number;
  readonly buildings: number;
  readonly roads: number;
  /** Height of the tallest building, metres (stored to a tenth of a metre, up to 6,553). */
  readonly heightM: number;
  /** Where the tile's data starts in the pack file, bytes (up to 4 GiB), and how long it is (up to 65,535). */
  readonly packOffset: number;
  readonly packLength: number;
}

/** Bytes one row takes in the packed arrays. */
export const ROW_BYTES = 20;

export interface PackedRows {
  readonly grid: TileGrid;
  readonly count: number;
  /** Bytes of typed arrays held (count * ROW_BYTES). */
  readonly byteLength: number;
  /** The row at sorted position `i`. */
  row(i: number): TileRow;
  /** The sorted position of a tile, or -1. */
  indexOf(level: number, x: number, z: number): number;
  /** The row of the tile with this id (`level/x/z`), or undefined. */
  find(id: string): TileRow | undefined;
  /** The positions of the rows of `level` whose tile comes within `radiusM` of world (x, z), nearest first (ties: sorted position). */
  within(x: number, z: number, radiusM: number, level?: number): number[];
  /** Every row, in sorted order. */
  forEach(fn: (row: TileRow, i: number) => void): void;
  /** The world rectangle the level-0 tiles that hold something (a generated tile or a hero district) cover, or null if there are none. */
  readonly extent: Bounds | null;
}

const I16 = 32767;
function whole(what: string, v: unknown, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) throw new Error(`rows: ${what} must be a whole number from ${min} to ${max} (${String(v)})`);
  return v;
}

/** Packs `rows` for `grid`. Throws on a row that does not fit its column, a level the grid does not have, or the same tile twice. */
export function packRows(grid: TileGrid, rows: Iterable<TileRow>): PackedRows {
  const list = [...rows];
  for (const r of list) {
    whole('level', r.level, 0, grid.levels - 1);
    whole('x', r.x, -I16, I16);
    whole('z', r.z, -I16, I16);
    whole('version', r.version, 0, 65535);
    whole('kind', r.kind, 0, 2);
    whole('buildings', r.buildings, 0, 65535);
    whole('roads', r.roads, 0, 65535);
    whole('packOffset', r.packOffset, 0, 4294967295);
    whole('packLength', r.packLength, 0, 65535);
    if (typeof r.heightM !== 'number' || !Number.isFinite(r.heightM) || r.heightM < 0 || r.heightM > 6553.5) throw new Error(`rows: heightM must be from 0 to 6553.5 (${String(r.heightM)})`);
  }
  list.sort((a, b) => a.level - b.level || a.z - b.z || a.x - b.x);
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1];
    const b = list[i];
    if (a.level === b.level && a.x === b.x && a.z === b.z) throw new Error(`rows: the tile ${tileId(b.level, b.x, b.z)} is listed twice`);
  }
  const n = list.length;
  const level = new Uint8Array(n);
  const x = new Int16Array(n);
  const z = new Int16Array(n);
  const version = new Uint16Array(n);
  const kind = new Uint8Array(n);
  const buildings = new Uint16Array(n);
  const roads = new Uint16Array(n);
  const heightDm = new Uint16Array(n);
  const packOffset = new Uint32Array(n);
  const packLength = new Uint16Array(n);
  list.forEach((r, i) => {
    level[i] = r.level;
    x[i] = r.x;
    z[i] = r.z;
    version[i] = r.version;
    kind[i] = r.kind;
    buildings[i] = r.buildings;
    roads[i] = r.roads;
    heightDm[i] = Math.round(r.heightM * 10);
    packOffset[i] = r.packOffset;
    packLength[i] = r.packLength;
  });
  let extent: Bounds | null = null;
  {
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < n; i++) {
      if (level[i] !== 0 || kind[i] === ROW_NOTHING) continue;
      const b = tileBounds(grid, { level: 0, x: x[i], z: z[i] });
      if (b.minX < minX) minX = b.minX;
      if (b.maxX > maxX) maxX = b.maxX;
      if (b.minZ < minZ) minZ = b.minZ;
      if (b.maxZ > maxZ) maxZ = b.maxZ;
    }
    if (minX !== Infinity) extent = Object.freeze({ minX, maxX, minZ, maxZ });
  }
  /** First position whose (level, z, x) is not below the given one. */
  const lowerBound = (lv: number, tz: number, tx: number): number => {
    let lo = 0;
    let hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const below = level[mid] < lv || (level[mid] === lv && (z[mid] < tz || (z[mid] === tz && x[mid] < tx)));
      if (below) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  const row = (i: number): TileRow => {
    if (!(i >= 0 && i < n)) throw new Error(`rows: no row ${i} (there are ${n})`);
    return Object.freeze({ level: level[i], x: x[i], z: z[i], version: version[i], kind: kind[i], buildings: buildings[i], roads: roads[i], heightM: heightDm[i] / 10, packOffset: packOffset[i], packLength: packLength[i] });
  };
  const indexOf = (lv: number, tx: number, tz: number): number => {
    const i = lowerBound(lv, tz, tx);
    return i < n && level[i] === lv && z[i] === tz && x[i] === tx ? i : -1;
  };
  return {
    grid,
    count: n,
    byteLength: n * ROW_BYTES,
    row,
    indexOf,
    find(id) {
      const k = parseTileId(id);
      if (!k) return undefined;
      const i = indexOf(k.level, k.x, k.z);
      return i < 0 ? undefined : row(i);
    },
    within(wx, wz, radiusM, lv = 0) {
      if (!(Number.isFinite(radiusM) && radiusM >= 0)) throw new Error(`rows: radius must be a number of metres from 0 (${radiusM})`);
      if (lv < 0 || lv >= grid.levels || tileSize(grid, lv) <= 0) return [];
      const lo = tileAt(grid, lv, wx - radiusM, wz - radiusM);
      const hi = tileAt(grid, lv, wx + radiusM, wz + radiusM);
      const found: { i: number; d: number }[] = [];
      const take = (i: number): void => {
        const d = distanceToBounds(tileBounds(grid, { level: lv, x: x[i], z: z[i] }), wx, wz);
        if (d <= radiusM) found.push({ i, d });
      };
      if (hi.z - lo.z > 256) {
        // a very tall window over a sparse set of rows: one pass over the level beats a binary search per row
        for (let i = lowerBound(lv, -Infinity, -Infinity); i < n && level[i] === lv; i++) if (x[i] >= lo.x && x[i] <= hi.x && z[i] >= lo.z && z[i] <= hi.z) take(i);
      } else {
        for (let tz = lo.z; tz <= hi.z; tz++) for (let i = lowerBound(lv, tz, lo.x); i < n && level[i] === lv && z[i] === tz && x[i] <= hi.x; i++) take(i);
      }
      found.sort((a, b) => a.d - b.d || a.i - b.i);
      return found.map((f) => f.i);
    },
    forEach(fn) {
      for (let i = 0; i < n; i++) fn(row(i), i);
    },
    extent,
  };
}
