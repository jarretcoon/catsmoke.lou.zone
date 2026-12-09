// Tile ids and the tile grid (streaming PR 2; plan: catsmoke-notes production-12-02/streaming-plan.md section 0.1 row 2, section 5).
//
// The periphery of the valley is generated tiles, about a quarter of a mile square, about 10,000 of them, each named `level/x/z`.
// Level 0 is the finest tile; every level up is `ratio` (4) times as wide, so with a quarter-mile tile level 1 is a mile, level 2 four
// miles and level 3 sixteen miles (the coarse index of the plan). `x` and `z` are whole numbers, counted from the grid's origin in the
// world's own directions (x east, z south), so a tile west or north of the origin has a negative number: `0/-3/12`.
//
// This module does not know how big a real tile is: `makeGrid` takes the tile size in metres. The one place the world's numbers live is
// `src/world/realScale.ts` (PR 7); until it lands, only tests and the `?district=test` field make grids.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import, erasable
// TypeScript only.

/** A world rectangle in metres (x east, z south). `min` is inside, `max` is the first number outside. */
export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** The tiling: where tile (0, 0) starts and how wide the finest tile is. */
export interface TileGrid {
  /** Width of a level-0 tile, metres. */
  readonly tileM: number;
  /** How many times wider each level is than the one below it. */
  readonly ratio: number;
  /** How many levels there are (0 to levels - 1). */
  readonly levels: number;
  /** The world position of the corner where tile (0, 0) of every level starts. */
  readonly originX: number;
  readonly originZ: number;
}

/** One tile: its level and its whole-number position at that level. */
export interface TileKey {
  readonly level: number;
  readonly x: number;
  readonly z: number;
}

/** The tiling for `tileM`-metre level-0 tiles. Throws on a size that is not a positive finite number. */
export function makeGrid(tileM: number, opts: { levels?: number; ratio?: number; originX?: number; originZ?: number } = {}): TileGrid {
  const levels = opts.levels ?? 4;
  const ratio = opts.ratio ?? 4;
  const originX = opts.originX ?? 0;
  const originZ = opts.originZ ?? 0;
  if (!(Number.isFinite(tileM) && tileM > 0)) throw new Error(`tiles: a tile needs a positive size (${tileM})`);
  if (!(Number.isInteger(levels) && levels >= 1 && levels <= 8)) throw new Error(`tiles: levels is a whole number from 1 to 8 (${levels})`);
  if (!(Number.isInteger(ratio) && ratio >= 2 && ratio <= 16)) throw new Error(`tiles: ratio is a whole number from 2 to 16 (${ratio})`);
  if (!(Number.isFinite(originX) && Number.isFinite(originZ))) throw new Error('tiles: the origin must be finite');
  return Object.freeze({ tileM, ratio, levels, originX, originZ });
}

/** The id of a tile: `level/x/z` with plain whole numbers (`0/-3/12`). */
export function tileId(level: number, x: number, z: number): string {
  if (!(Number.isInteger(level) && level >= 0 && Number.isInteger(x) && Number.isInteger(z))) throw new Error(`tiles: not a tile (${level}, ${x}, ${z})`);
  return `${level}/${x}/${z}`;
}

const ID = /^(0|[1-9]\d*)\/(0|-?[1-9]\d*)\/(0|-?[1-9]\d*)$/;

/** The tile an id names, or null if it is not exactly the form `tileId` writes (no spaces, no `+`, no leading zeros, no `-0`). */
export function parseTileId(id: string): TileKey | null {
  const m = ID.exec(id);
  if (!m) return null;
  const key = { level: Number(m[1]), x: Number(m[2]), z: Number(m[3]) };
  return Number.isSafeInteger(key.x) && Number.isSafeInteger(key.z) && Number.isSafeInteger(key.level) ? Object.freeze(key) : null;
}

/** Width of a tile of this level, metres. */
export function tileSize(grid: TileGrid, level: number): number {
  if (!(Number.isInteger(level) && level >= 0 && level < grid.levels)) throw new Error(`tiles: level ${level} is not in this grid (0 to ${grid.levels - 1})`);
  return grid.tileM * grid.ratio ** level;
}

/** The tile of this level that holds world (x, z). A point on a shared edge belongs to the tile on its east / south side. */
export function tileAt(grid: TileGrid, level: number, x: number, z: number): TileKey {
  const size = tileSize(grid, level);
  // The division can round a number sitting exactly on a tile's edge into the neighbour, so the answer is checked against the very
  // rectangle `tileBounds` gives (the one every distance uses) and stepped over by one when it is not inside it.
  const along = (v: number, origin: number): number => {
    let i = Math.floor((v - origin) / size);
    if (v < origin + i * size) i--;
    else if (v >= origin + (i + 1) * size) i++;
    return i;
  };
  return { level, x: along(x, grid.originX), z: along(z, grid.originZ) };
}

/** The world rectangle a tile covers. */
export function tileBounds(grid: TileGrid, k: TileKey): Bounds {
  const size = tileSize(grid, k.level);
  // Each edge is origin + whole number * size, so a tile's max edge is exactly its east neighbour's min edge (no sliver between them).
  return { minX: grid.originX + k.x * size, maxX: grid.originX + (k.x + 1) * size, minZ: grid.originZ + k.z * size, maxZ: grid.originZ + (k.z + 1) * size };
}

/** The middle of a tile, world metres. */
export function tileCentre(grid: TileGrid, k: TileKey): { x: number; z: number } {
  const b = tileBounds(grid, k);
  return { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 };
}

/** The tile one level up that holds this one, or null at the top level. */
export function parentOf(grid: TileGrid, k: TileKey): TileKey | null {
  if (k.level + 1 >= grid.levels) return null;
  return { level: k.level + 1, x: Math.floor(k.x / grid.ratio), z: Math.floor(k.z / grid.ratio) };
}

/** The `ratio * ratio` tiles one level down that this one holds, west to east and north to south; none at level 0. */
export function childrenOf(grid: TileGrid, k: TileKey): TileKey[] {
  if (k.level === 0) return [];
  const out: TileKey[] = [];
  for (let dz = 0; dz < grid.ratio; dz++) for (let dx = 0; dx < grid.ratio; dx++) out.push({ level: k.level - 1, x: k.x * grid.ratio + dx, z: k.z * grid.ratio + dz });
  return out;
}

/** Distance in metres from world (x, z) to the rectangle (0 inside it). */
export function distanceToBounds(b: Bounds, x: number, z: number): number {
  const dx = x < b.minX ? b.minX - x : x > b.maxX ? x - b.maxX : 0;
  const dz = z < b.minZ ? b.minZ - z : z > b.maxZ ? z - b.maxZ : 0;
  return Math.sqrt(dx * dx + dz * dz);
}
