// The synthetic pack (streaming PR 5b): a whole pack file set made from synthTile.ts, the one the game is measured with before the real valley exists.
// It is `index.bin` (the rows, pack.ts) and `tiles.bin` (every tile's blob end to end), the two files `packClient.ts` reads, so the whole path a real
// pack takes (one request for the index, one range request for each tile, the decode, the build) runs on it. The shapes are made up (synthTile.ts);
// the format and the counts are the real ones.
//
// The same arguments always give the same bytes (no clock, no random: synthTile.ts is a function of the tile's place and the seed), so a pack built
// twice, on two machines, is the same two files and the same hashes, and an uploaded version folder can be checked against a fresh build.
//
// Rules for everything under src/streaming/* (plan section 0.2): pure, no Math.random, no clock, only sibling imports, erasable TypeScript only.

import { encodeIndex } from './pack.ts';
import { packRows } from './rows.ts';
import type { PackedRows, TileRow } from './rows.ts';
import { synthRows, synthTileBytes } from './synthTile.ts';
import { makeGrid } from './tiles.ts';
import type { TileGrid } from './tiles.ts';

/** A quarter mile: the tile width the whole streaming plan uses (testDistrict.ts has the same number). */
export const SYNTH_TILE_M = 1320 * 0.3048;

export interface SynthPackOptions {
  /** The pack is `side` x `side` level-0 tiles. 28 gives 784, about 2.4 MB of blobs. */
  side: number;
  /** Where tile (0, 0) starts, world metres. */
  originX: number;
  originZ: number;
  seed?: number;
  /** Level-0 tile width, metres. Default a quarter mile. */
  tileM?: number;
}

export interface SynthPack {
  grid: TileGrid;
  /** The rows with their real offsets and lengths into `tiles`. */
  rows: TileRow[];
  packed: PackedRows;
  /** `index.bin` */
  index: Uint8Array;
  /** `tiles.bin` */
  tiles: Uint8Array;
}

/** Where tile (0, 0) must start for the block of `side` tiles to be centred on world (x, z). */
export function originCentredOn(side: number, tileM: number, x: number, z: number): { originX: number; originZ: number } {
  const half = (side * tileM) / 2;
  return { originX: x - half, originZ: z - half };
}

/** The two files of a synthetic pack. Throws on a side that is not a whole number from 1 to 100. */
export function buildSynthPack(o: SynthPackOptions): SynthPack {
  const { side, originX, originZ } = o;
  const seed = o.seed ?? 0;
  const tileM = o.tileM ?? SYNTH_TILE_M;
  if (!(Number.isInteger(side) && side >= 1 && side <= 100)) throw new Error(`synthPack: side is a whole number from 1 to 100 (${String(side)})`);
  const grid = makeGrid(tileM, { levels: 1, originX, originZ });
  const planned = synthRows(side, tileM, seed);
  const blobs: Uint8Array[] = [];
  const rows: TileRow[] = [];
  let offset = 0;
  for (const r of planned) {
    const bytes = synthTileBytes(grid, r.level, r.x, r.z, seed);
    if (bytes.length !== r.packLength) throw new Error(`synthPack: tile ${r.level}/${r.x}/${r.z} is ${bytes.length} bytes, its row said ${r.packLength}`);
    rows.push({ ...r, packOffset: offset, packLength: bytes.length });
    blobs.push(bytes);
    offset += bytes.length;
  }
  const tiles = new Uint8Array(offset);
  let at = 0;
  for (const b of blobs) {
    tiles.set(b, at);
    at += b.length;
  }
  const packed = packRows(grid, rows);
  return { grid, rows, packed, index: encodeIndex(packed), tiles };
}
