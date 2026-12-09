// Made-up tiles (streaming PR 5a-3): a field of generated tiles that needs no files and no network, for the checks, the probe and (PR 5b) the synthetic
// pack the phones are measured with. Every number is a function of the tile's place and the seed: the same tile is the same bytes on every run and
// every machine, so a check can hold a tile's hash and a pack built twice is the same file.
//
// The shapes are only plausible: buildings scattered in the tile (taller the nearer the middle of the tile's block), roads as straight strips.
// They are not the valley. What they carry is the real FORMAT (pack.ts) and the real COUNTS (a dense tile is 400 buildings and 120 roads).
//
// Rules for everything under src/streaming/* (plan section 0.2): pure, no Math.random, no clock, only sibling imports.

import { BUILDING_BYTES, BUILDING_STRIDE, ROAD_BYTES, ROAD_STRIDE, TILE_HEADER_BYTES, encodeTile } from './pack.ts';
import { ROW_GENERATED } from './rows.ts';
import type { TileRow } from './rows.ts';
import { tileSize } from './tiles.ts';
import type { TileGrid } from './tiles.ts';

/** A deterministic whole number (0 to 2^32 - 1) from a tile's place, a purpose and a seed. */
export function mixInt(x: number, z: number, k: number, seed = 0): number {
  let h = (Math.imul(x + 4001, 374761393) + Math.imul(z + 7001, 668265263) + Math.imul(k + 1, 2147483647) + Math.imul(seed, 1597334677)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  h = Math.imul(h, 2246822519);
  return (h ^ (h >>> 15)) >>> 0;
}
/** The same as a fraction, 0 up to (not including) 1. */
const unit = (x: number, z: number, k: number, seed: number): number => mixInt(x, z, k, seed) / 4294967296;

/** How many buildings and roads tile (x, z) has: 100 to 400 and 40 to 120 (the dense tile of the probe is the top of both). */
export function synthCounts(x: number, z: number, seed = 0): { buildings: number; roads: number } {
  return { buildings: 100 + (mixInt(x, z, 1, seed) % 301), roads: 40 + (mixInt(x, z, 2, seed) % 81) };
}

/** The geometry of one tile, flat, metres from the middle of the tile, inside what pack.ts accepts. */
export function synthTileContent(x: number, z: number, sizeM: number, seed = 0): { buildings: Float32Array; roads: Float32Array } {
  const { buildings: nb, roads: nr } = synthCounts(x, z, seed);
  const half = sizeM / 2;
  const buildings = new Float32Array(nb * BUILDING_STRIDE);
  for (let i = 0; i < nb; i++) {
    const o = i * BUILDING_STRIDE;
    const k = 16 + i * 6;
    const px = (unit(x, z, k, seed) * 2 - 1) * (half - 40);
    const pz = (unit(x, z, k + 1, seed) * 2 - 1) * (half - 40);
    // taller toward the middle of the tile, so a far tile reads as a block with a core, not a field of equal boxes
    const near = 1 - Math.min(1, Math.hypot(px, pz) / half);
    buildings[o] = px;
    buildings[o + 1] = pz;
    buildings[o + 2] = 8 + Math.floor(unit(x, z, k + 2, seed) * 40) * 0.5; // 8 to 28 m
    buildings[o + 3] = 8 + Math.floor(unit(x, z, k + 3, seed) * 40) * 0.5;
    buildings[o + 4] = 6 + Math.floor((unit(x, z, k + 4, seed) * 0.4 + 0.6 * near * near) * 80) * 1.5; // 6 to about 126 m
    buildings[o + 5] = mixInt(x, z, k + 5, seed) & 255;
  }
  const roads = new Float32Array(nr * ROAD_STRIDE);
  for (let i = 0; i < nr; i++) {
    const o = i * ROAD_STRIDE;
    const k = 4096 + i * 6;
    const horizontal = i % 2 === 0;
    const along = (unit(x, z, k, seed) * 2 - 1) * (half - 20);
    const across0 = (unit(x, z, k + 1, seed) * 2 - 1) * (half - 20);
    const length = 40 + unit(x, z, k + 2, seed) * 360;
    const across1 = Math.max(-(half - 1), Math.min(half - 1, across0 + length));
    roads[o] = horizontal ? across0 : along;
    roads[o + 1] = horizontal ? along : across0;
    roads[o + 2] = horizontal ? across1 : along;
    roads[o + 3] = horizontal ? along : across1;
    roads[o + 4] = 6 + Math.floor(unit(x, z, k + 3, seed) * 29) * 0.25; // 6 to 13 m
  }
  return { buildings, roads };
}

/** A tile's blob (pack.ts), made on demand. */
export function synthTileBytes(grid: TileGrid, level: number, x: number, z: number, seed = 0): Uint8Array {
  return encodeTile(synthTileContent(x, z, tileSize(grid, level), seed), tileSize(grid, level));
}

/** The rows of a `side` x `side` block of generated level-0 tiles of `sizeM` metres starting at tile (0, 0), with the blob sizes they will have. */
export function synthRows(side: number, sizeM: number, seed = 0): TileRow[] {
  const rows: TileRow[] = [];
  for (let z = 0; z < side; z++) {
    for (let x = 0; x < side; x++) {
      const n = synthCounts(x, z, seed);
      let tallest = 0;
      const c = synthTileContent(x, z, sizeM, seed);
      for (let i = 4; i < c.buildings.length; i += BUILDING_STRIDE) if (c.buildings[i] > tallest) tallest = c.buildings[i];
      rows.push({
        level: 0,
        x,
        z,
        version: 1,
        kind: ROW_GENERATED,
        buildings: n.buildings,
        roads: n.roads,
        heightM: Math.round(tallest * 10) / 10,
        packOffset: (z * side + x) * 65535,
        packLength: TILE_HEADER_BYTES + n.buildings * BUILDING_BYTES + n.roads * ROAD_BYTES,
      });
    }
  }
  return rows;
}
