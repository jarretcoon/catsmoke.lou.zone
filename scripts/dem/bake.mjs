// The ground baker's core (terrain PR 11a): GeoTIFF elevation rasters in, one height-field file per tile out. The command line is
// scripts/dem-bake.mjs; this module takes bytes and returns bytes, so the unit test bakes a synthetic raster with no disk and no network.
//
// For each tile of the grid (a quarter-mile square by default, where tile (0, 0) starts at the Welcome sign) it samples the DEM on a lattice of
// `cell` metres, `n + 1` samples a side with the last sample of a tile the first of the next (src/streaming/heightField.ts), by
//   game (x, z)  ->  longitude and latitude (the inverse of realScale's `project`)  ->  UTM  ->  a bilinear height from whichever source covers it
// and writes `height - datum` quantised to 2 cm. The datum is the DEM's height at the Welcome sign (game (-8, 3644)), so the ground reads
// 0 where the old flat map stood and the numbers stay small; `datum: <metres>` overrides it.
//
// Everything is deterministic: the same inputs and options give the same bytes, and the manifest (no clock) carries the grid, the datum and each
// source's SHA-256, so a baked folder can be checked against a fresh bake.
import crypto from 'node:crypto';
import { MILE_M, WELCOME_X, WELCOME_Z } from '../../src/world/realScale.ts';
import { encodeHeightField, makeHeightField } from '../../src/streaming/heightField.ts';
import { openGeoTiff } from './geotiff.mjs';
import { gameToLonLat, lonLatToGame, utmForward, utmInverse } from './utm.mjs';

export const DEFAULTS = Object.freeze({
  tileM: MILE_M / 4, // a quarter of a mile
  originX: WELCOME_X,
  originZ: WELCOME_Z,
  cell: 2, // metres (6.6 ft); the actual cell is tileM / round(tileM / cell) so tiles meet exactly
  step: 0.02,
  maxHole: 0.005, // a tile with more than this share of samples outside every source is not written
  stride: 8, // exact projection every 8 samples, bilinear between (the error is under a millimetre)
});

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');

/** UTM zone of an EPSG code: NAD83 / UTM (269xx), WGS 84 / UTM north (326xx), NAD83(2011) / UTM (6339 to 6340 for zones 10 and 11). */
export function utmZoneOf(epsg) {
  if (epsg >= 26901 && epsg <= 26923) return epsg - 26900;
  if (epsg >= 32601 && epsg <= 32660) return epsg - 32600;
  if (epsg === 6339) return 10;
  if (epsg === 6340) return 11;
  throw new Error(`dem-bake: EPSG ${epsg} is not a UTM zone this baker knows (NAD83 UTM 269xx, WGS 84 UTM 326xx)`);
}

/**
 * Bakes the ground.
 *   sources  [{ name, bytes }]  GeoTIFF files, earlier ones win where they overlap
 *   options  tileM, originX, originZ, cell, step, datum ('auto' or metres), bounds ([minX, minZ, maxX, maxZ] in game metres), maxHole,
 *            deflate (a function raw -> compressed, or null for raw payloads), onTile(tx, tz, bytes)
 * Returns { manifest, tiles: Map('tx/tz' -> Uint8Array) }, or only the manifest when `onTile` took the bytes.
 */
export function bakeGround(sources, options = {}) {
  const o = { ...DEFAULTS, datum: 'auto', bounds: null, deflate: null, onTile: null, ...options };
  if (!sources.length) throw new Error('dem-bake: no source rasters');
  const n = Math.max(2, Math.round(o.tileM / o.cell));
  const cell = o.tileM / n;

  const dems = sources.map((s) => {
    const t = openGeoTiff(s.bytes, o.inflate);
    const zone = utmZoneOf(t.epsg);
    return { name: s.name, t, zone, sha: sha256(s.bytes), bytes: s.bytes.length };
  });
  if (new Set(dems.map((d) => d.zone)).size !== 1) throw new Error('dem-bake: the sources are in different UTM zones');
  const zone = dems[0].zone;

  // the sources' extent in game metres: the four corners of each, taken through the frame, padded by a cell
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  for (const d of dems) {
    const b = d.t.bounds();
    for (const [e, nn] of [[b.minE, b.minN], [b.minE, b.maxN], [b.maxE, b.minN], [b.maxE, b.maxN]]) {
      const [lat, lon] = utmInverse(e, nn, zone);
      const [x, z] = lonLatToGame(lon, lat);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
  }
  if (o.bounds) {
    minX = Math.max(minX, o.bounds[0]);
    minZ = Math.max(minZ, o.bounds[1]);
    maxX = Math.min(maxX, o.bounds[2]);
    maxZ = Math.min(maxZ, o.bounds[3]);
  }

  /** Height in metres of the DEM at game (x, z), or NaN where no source covers it. */
  const heightAtGame = (x, z) => {
    const [lon, lat] = gameToLonLat(x, z);
    const [e, nn] = utmForward(lat, lon, zone);
    for (const d of dems) {
      const v = d.t.sample(e, nn);
      if (v === v) return v;
    }
    return NaN;
  };

  let datum;
  let datumNote;
  if (o.datum === 'auto') {
    datum = heightAtGame(WELCOME_X, WELCOME_Z);
    if (!(datum === datum)) throw new Error('dem-bake: no source covers the Welcome sign, so there is no datum: pass datum (metres)');
    datum = Math.round(datum * 100) / 100;
    datumNote = 'the DEM height at the Welcome sign';
  } else {
    datum = Number(o.datum);
    if (!Number.isFinite(datum)) throw new Error(`dem-bake: the datum must be a number of metres or 'auto' (${o.datum})`);
    datumNote = 'given';
  }

  const tx0 = Math.floor((minX - o.originX) / o.tileM);
  const tx1 = Math.floor((maxX - o.originX) / o.tileM);
  const tz0 = Math.floor((minZ - o.originZ) / o.tileM);
  const tz1 = Math.floor((maxZ - o.originZ) / o.tileM);

  const tiles = new Map();
  const list = [];
  let skipped = 0;
  let holesFilled = 0;
  let totalBytes = 0;
  for (let tz = tz0; tz <= tz1; tz++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const baked = bakeTile(tx, tz);
      if (!baked) {
        skipped++;
        continue;
      }
      holesFilled += baked.holes;
      totalBytes += baked.bytes.length;
      list.push({ x: tx, z: tz, bytes: baked.bytes.length, min: round2(baked.min), max: round2(baked.max), holes: baked.holes });
      if (o.onTile) o.onTile(tx, tz, baked.bytes);
      else tiles.set(`${tx}/${tz}`, baked.bytes);
    }
  }

  function bakeTile(tx, tz) {
    const x0 = o.originX + tx * o.tileM;
    const z0 = o.originZ + tz * o.tileM;
    const side = n + 1;
    // The exact world -> UTM mapping on a coarse lattice of the GLOBAL sample index (every `stride` samples), bilinear in between. The mapping of a
    // sample depends only on its global index, so the shared edge sample of two neighbouring tiles is computed by the same operations on the same
    // numbers and comes out bit for bit equal.
    const S = o.stride;
    const g0x = tx * n;
    const g0z = tz * n;
    const A0 = Math.floor(g0x / S);
    const B0 = Math.floor(g0z / S);
    const cs = Math.floor((g0x + n) / S) + 1 - A0 + 1;
    const rows = Math.floor((g0z + n) / S) + 1 - B0 + 1;
    const cE = new Float64Array(cs * rows);
    const cN = new Float64Array(cs * rows);
    for (let b = 0; b < rows; b++) {
      for (let a = 0; a < cs; a++) {
        const [lon, lat] = gameToLonLat(o.originX + (A0 + a) * S * cell, o.originZ + (B0 + b) * S * cell);
        const [e, nn] = utmForward(lat, lon, zone);
        cE[b * cs + a] = e;
        cN[b * cs + a] = nn;
      }
    }
    const heights = new Float64Array(side * side);
    let holes = 0;
    for (let j = 0; j < side; j++) {
      const gj = g0z + j;
      const b = Math.floor(gj / S) - B0;
      const tv = (gj - (b + B0) * S) / S;
      for (let i = 0; i < side; i++) {
        const gi = g0x + i;
        const a = Math.floor(gi / S) - A0;
        const tu = (gi - (a + A0) * S) / S;
        const k = b * cs + a;
        const e = (cE[k] * (1 - tu) + cE[k + 1] * tu) * (1 - tv) + (cE[k + cs] * (1 - tu) + cE[k + cs + 1] * tu) * tv;
        const nn = (cN[k] * (1 - tu) + cN[k + 1] * tu) * (1 - tv) + (cN[k + cs] * (1 - tu) + cN[k + cs + 1] * tu) * tv;
        let v = NaN;
        for (const d of dems) {
          v = d.t.sample(e, nn);
          if (v === v) break;
        }
        heights[j * side + i] = v;
        if (!(v === v)) holes++;
      }
    }
    if (holes === side * side || holes / (side * side) > o.maxHole) return null;
    if (holes) fillHoles(heights, side);
    let min = Infinity;
    let max = -Infinity;
    for (let k = 0; k < heights.length; k++) {
      heights[k] -= datum;
      if (heights[k] < min) min = heights[k];
      if (heights[k] > max) max = heights[k];
    }
    const field = makeHeightField({ originX: x0, originZ: z0, cell, width: side, height: side, heights, step: o.step });
    return { bytes: encodeHeightField(field, o.deflate ?? undefined), min, max, holes };
  }

  const manifest = {
    format: 1,
    grid: { tileM: o.tileM, originX: o.originX, originZ: o.originZ, level: 0 },
    cell,
    samplesPerSide: n + 1,
    step: o.step,
    datum: { metres: datum, note: datumNote, at: [WELCOME_X, WELCOME_Z] },
    horizontal: `UTM zone ${zone}, taken as WGS 84 (NAD83 differs by about a metre: not shifted)`,
    sources: dems.map((d) => ({ name: d.name, sha256: d.sha, bytes: d.bytes, epsg: d.t.epsg, pixelM: [d.t.pixelE, d.t.pixelN], size: [d.t.width, d.t.height], compression: d.t.compression })),
    tiles: list,
    totals: { tiles: list.length, skipped, bytes: totalBytes, holesFilled },
  };
  return { manifest, tiles };
}

const round2 = (v) => Math.round(v * 100) / 100;

/** A few missing samples (the edge of a raster): each takes the nearest valid one along its row, else along its column. */
function fillHoles(h, side) {
  for (let j = 0; j < side; j++) {
    for (let i = 0; i < side; i++) {
      if (h[j * side + i] === h[j * side + i]) continue;
      let found = NaN;
      for (let d = 1; d < side && !(found === found); d++) {
        for (const [di, dj] of [[-d, 0], [d, 0], [0, -d], [0, d]]) {
          const ii = i + di;
          const jj = j + dj;
          if (ii < 0 || jj < 0 || ii >= side || jj >= side) continue;
          const v = h[jj * side + ii];
          if (v === v) {
            found = v;
            break;
          }
        }
      }
      h[j * side + i] = found;
    }
  }
}
