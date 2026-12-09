// The pack format (streaming PR 5 prep; plan section 0.1 rows 2 and 3, section 5): the bytes the tile-data loader fetches, written and read by
// the same two functions so the offline tool, the unit tests and the game cannot disagree about them.
//
//   index.bin   the tile registry, one 20-byte row per tile (the packed rows of rows.ts, the same bytes the game keeps in memory), behind a
//               48-byte header that carries the grid. One request at start (about 200 KB for 10,000 tiles before gzip).
//   tiles.bin   every generated tile's blob, one after the other. A row says where its tile's blob starts and how long it is, so the tile
//               is ONE range request (a blob is 1 to 5 KB; the length column is 16 bits, so a blob is at most 65,535 bytes).
//   map/<level>/<x>/<z>.bin   one tile of the phone map's pyramid (mapPyramid.ts), a file each, binary like the rest (see "a map tile" below).
//
// A tile blob is a header, the tile's fine meta (zones, stops, map shapes, markers as JSON text) and the geometry in the plan's compact
// form: 9 bytes a building, 9 bytes a road, positions as fractions of the tile so a tile 20 miles out costs the same bytes (and has the
// same millimetre precision) as one on the Strip. The meta fetcher reads the meta part, the district build reads the geometry part; the
// same bytes serve both, so a tile whose meta came first is not fetched twice (the loader keeps a few recent blobs).
//
//   blob  = format u8, flags u8, buildings u16, roads u16, metaBytes u16 | meta (UTF-8 JSON) | buildings * 9 | roads * 9
//   building (9)  x u16, z u16 (the centre, 0..65535 across the tile), w u8, d u8 (half metres: up to 127.5 m), height u8 (1.5 m steps: up to
//                 382.5 m, so a 1,100 ft tower fits), tint u8 (an index into the tile material's palette)
//   road (9)      x1 u16, z1 u16, x2 u16, z2 u16 (the ends), width u8 (quarter metres: up to 63.75 m)
//
// Decoding gives metres from the middle of the tile (the district origin is the middle of its bounds, registry.ts), in flat typed arrays,
// so a 400-building tile is two allocations. `encodeTile(decodeTile(bytes))` gives `bytes` back: quantising is done once, on the way in.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except
// sibling modules, erasable TypeScript only.

import type { MapTileInput } from './mapPyramid.ts';
import type { MetaFeature, MetaFeatureKind, MetaInput, MetaMarker } from './meta.ts';
import { packRows } from './rows.ts';
import type { PackedRows, TileRow } from './rows.ts';
import { ROW_BYTES } from './rows.ts';
import type { TileGrid } from './tiles.ts';
import { tileSize } from './tiles.ts';

export const INDEX_MAGIC = 0x31495343; // the bytes 'C' 'S' 'I' '1'
export const INDEX_FORMAT = 1;
export const INDEX_HEADER_BYTES = 48;
export const TILE_FORMAT = 1;
export const TILE_HEADER_BYTES = 8;
export const BUILDING_BYTES = 9;
export const ROAD_BYTES = 9;
/** Largest blob a row can point at (the row's length column). */
export const MAX_BLOB_BYTES = 65535;
/** Numbers per building and per road in the flat arrays. */
export const BUILDING_STRIDE = 6; // x, z, w, d, height, tint
export const ROAD_STRIDE = 5; // x1, z1, x2, z2, width

/** The part of a tile's meta that is kept in its blob (the id and the bounds come from the tile's address). */
export type TileMetaPart = Omit<MetaInput, 'id' | 'bounds'>;

/** What a tile holds. Geometry is flat: metres from the middle of the tile (x east, z south). */
export interface TileContent {
  meta?: TileMetaPart | null;
  /** x, z, w, d, height, tint per building. */
  buildings: ArrayLike<number>;
  /** x1, z1, x2, z2, width per road. */
  roads: ArrayLike<number>;
}

export interface DecodedTile {
  meta: TileMetaPart | null;
  buildings: Float32Array;
  roads: Float32Array;
  readonly buildingCount: number;
  readonly roadCount: number;
}

const fail = (what: string): never => {
  throw new Error(`pack: ${what}`);
};

// ---- the index -------------------------------------------------------------------------------------------------------------------------

/** The registry's rows as the bytes of `index.bin`. The same rows always give the same bytes. */
export function encodeIndex(rows: PackedRows): Uint8Array {
  const g = rows.grid;
  const out = new Uint8Array(INDEX_HEADER_BYTES + rows.count * ROW_BYTES);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, INDEX_MAGIC, true);
  dv.setUint16(4, INDEX_FORMAT, true);
  dv.setUint8(6, g.levels);
  dv.setUint32(8, rows.count, true);
  dv.setFloat64(16, g.tileM, true);
  dv.setFloat64(24, g.ratio, true);
  dv.setFloat64(32, g.originX, true);
  dv.setFloat64(40, g.originZ, true);
  rows.forEach((r, i) => {
    const o = INDEX_HEADER_BYTES + i * ROW_BYTES;
    dv.setUint8(o, r.level);
    dv.setUint8(o + 1, r.kind);
    dv.setInt16(o + 2, r.x, true);
    dv.setInt16(o + 4, r.z, true);
    dv.setUint16(o + 6, r.version, true);
    dv.setUint16(o + 8, r.buildings, true);
    dv.setUint16(o + 10, r.roads, true);
    dv.setUint16(o + 12, Math.round(r.heightM * 10), true);
    dv.setUint32(o + 14, r.packOffset, true);
    dv.setUint16(o + 18, r.packLength, true);
  });
  return out;
}

/** Reads `index.bin` back into packed rows. Throws on anything that is not exactly an index (wrong magic or format, a cut file, a bad grid). */
export function decodeIndex(bytes: Uint8Array): PackedRows {
  if (!(bytes instanceof Uint8Array) || bytes.length < INDEX_HEADER_BYTES) fail('the index is shorter than its header');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0, true) !== INDEX_MAGIC) fail('the index does not start with its magic');
  if (dv.getUint16(4, true) !== INDEX_FORMAT) fail(`the index is format ${dv.getUint16(4, true)}, this game reads ${INDEX_FORMAT}`);
  const count = dv.getUint32(8, true);
  if (bytes.length !== INDEX_HEADER_BYTES + count * ROW_BYTES) fail(`the index says ${count} rows but holds ${bytes.length - INDEX_HEADER_BYTES} bytes of them`);
  const grid: TileGrid = {
    tileM: dv.getFloat64(16, true),
    ratio: dv.getFloat64(24, true),
    levels: dv.getUint8(6),
    originX: dv.getFloat64(32, true),
    originZ: dv.getFloat64(40, true),
  };
  if (!(grid.tileM > 0) || !(grid.ratio >= 2) || !(grid.levels >= 1) || !Number.isFinite(grid.originX) || !Number.isFinite(grid.originZ)) fail('the index carries a bad grid');
  const list: TileRow[] = [];
  for (let i = 0; i < count; i++) {
    const o = INDEX_HEADER_BYTES + i * ROW_BYTES;
    list.push({
      level: dv.getUint8(o),
      kind: dv.getUint8(o + 1),
      x: dv.getInt16(o + 2, true),
      z: dv.getInt16(o + 4, true),
      version: dv.getUint16(o + 6, true),
      buildings: dv.getUint16(o + 8, true),
      roads: dv.getUint16(o + 10, true),
      heightM: dv.getUint16(o + 12, true) / 10,
      packOffset: dv.getUint32(o + 14, true),
      packLength: dv.getUint16(o + 18, true),
    });
  }
  return packRows(grid, list);
}

// ---- a tile blob -----------------------------------------------------------------------------------------------------------------------

const enc = new TextEncoder();
const dec = new TextDecoder('utf-8', { fatal: true });

const quant = (what: string, v: number, unit: number, max: number): number => {
  const q = Math.round(v / unit);
  if (!Number.isFinite(q) || q < 0 || q > max) fail(`${what} ${String(v)} does not fit (0 to ${max * unit})`);
  return q;
};

/**
 * One tile as bytes. `sizeM` is the tile's width in metres (`tileSize(grid, level)`): positions are written as fractions of it, so a position
 * outside the tile is refused (a building that crosses a tile edge belongs to the tile its centre is in). Positions are metres from the middle.
 */
export function encodeTile(c: TileContent, sizeM: number): Uint8Array {
  if (!(sizeM > 0)) fail('the tile size must be a positive number of metres');
  const nb = c.buildings.length / BUILDING_STRIDE;
  const nr = c.roads.length / ROAD_STRIDE;
  if (!Number.isInteger(nb) || !Number.isInteger(nr)) fail('buildings come 6 numbers each and roads 5');
  if (nb > 65535 || nr > 65535) fail('more than 65,535 buildings or roads in one tile');
  const metaBytes = c.meta ? enc.encode(JSON.stringify(c.meta)) : new Uint8Array(0);
  if (metaBytes.length > 65535) fail('a tile\'s meta is longer than 65,535 bytes');
  const total = TILE_HEADER_BYTES + metaBytes.length + nb * BUILDING_BYTES + nr * ROAD_BYTES;
  if (total > MAX_BLOB_BYTES) fail(`a tile is ${total} bytes; the row's length column holds up to ${MAX_BLOB_BYTES}`);
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint8(0, TILE_FORMAT);
  dv.setUint8(1, 0);
  dv.setUint16(2, nb, true);
  dv.setUint16(4, nr, true);
  dv.setUint16(6, metaBytes.length, true);
  out.set(metaBytes, TILE_HEADER_BYTES);
  const frac = (what: string, m: number): number => quant(what, m / sizeM + 0.5, 1 / 65535, 65535);
  let o = TILE_HEADER_BYTES + metaBytes.length;
  for (let i = 0; i < nb; i++) {
    const b = i * BUILDING_STRIDE;
    dv.setUint16(o, frac('a building\'s x', c.buildings[b]), true);
    dv.setUint16(o + 2, frac('a building\'s z', c.buildings[b + 1]), true);
    dv.setUint8(o + 4, quant('a building\'s width', c.buildings[b + 2], 0.5, 255));
    dv.setUint8(o + 5, quant('a building\'s depth', c.buildings[b + 3], 0.5, 255));
    dv.setUint8(o + 6, quant('a building\'s height', c.buildings[b + 4], 1.5, 255));
    const tint = c.buildings[b + 5];
    if (!Number.isInteger(tint) || tint < 0 || tint > 255) fail(`a building's tint ${String(tint)} is not a whole number from 0 to 255`);
    dv.setUint8(o + 7, tint);
    dv.setUint8(o + 8, 0);
    o += BUILDING_BYTES;
  }
  for (let i = 0; i < nr; i++) {
    const r = i * ROAD_STRIDE;
    dv.setUint16(o, frac('a road\'s x1', c.roads[r]), true);
    dv.setUint16(o + 2, frac('a road\'s z1', c.roads[r + 1]), true);
    dv.setUint16(o + 4, frac('a road\'s x2', c.roads[r + 2]), true);
    dv.setUint16(o + 6, frac('a road\'s z2', c.roads[r + 3]), true);
    dv.setUint8(o + 8, quant('a road\'s width', c.roads[r + 4], 0.25, 255));
    o += ROAD_BYTES;
  }
  return out;
}

/** Reads a tile blob. Throws on a blob that is not exactly one (wrong format, a cut blob, trailing bytes, meta that is not JSON). */
export function decodeTile(bytes: Uint8Array, sizeM: number): DecodedTile {
  if (!(sizeM > 0)) fail('the tile size must be a positive number of metres');
  if (!(bytes instanceof Uint8Array) || bytes.length < TILE_HEADER_BYTES) fail('a tile blob is shorter than its header');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint8(0) !== TILE_FORMAT) fail(`a tile blob is format ${dv.getUint8(0)}, this game reads ${TILE_FORMAT}`);
  const nb = dv.getUint16(2, true);
  const nr = dv.getUint16(4, true);
  const ml = dv.getUint16(6, true);
  if (bytes.length !== TILE_HEADER_BYTES + ml + nb * BUILDING_BYTES + nr * ROAD_BYTES) fail(`a tile blob of ${bytes.length} bytes does not match its header (${nb} buildings, ${nr} roads, ${ml} bytes of meta)`);
  let meta: TileMetaPart | null = null;
  if (ml > 0) {
    try {
      meta = JSON.parse(dec.decode(bytes.subarray(TILE_HEADER_BYTES, TILE_HEADER_BYTES + ml))) as TileMetaPart;
    } catch {
      fail('a tile blob\'s meta is not JSON');
    }
    if (meta === null || typeof meta !== 'object' || Array.isArray(meta)) fail('a tile blob\'s meta is not an object');
  }
  const m = (q: number): number => (q / 65535 - 0.5) * sizeM;
  const buildings = new Float32Array(nb * BUILDING_STRIDE);
  const roads = new Float32Array(nr * ROAD_STRIDE);
  let o = TILE_HEADER_BYTES + ml;
  for (let i = 0; i < nb; i++) {
    const b = i * BUILDING_STRIDE;
    buildings[b] = m(dv.getUint16(o, true));
    buildings[b + 1] = m(dv.getUint16(o + 2, true));
    buildings[b + 2] = dv.getUint8(o + 4) * 0.5;
    buildings[b + 3] = dv.getUint8(o + 5) * 0.5;
    buildings[b + 4] = dv.getUint8(o + 6) * 1.5;
    buildings[b + 5] = dv.getUint8(o + 7);
    o += BUILDING_BYTES;
  }
  for (let i = 0; i < nr; i++) {
    const r = i * ROAD_STRIDE;
    roads[r] = m(dv.getUint16(o, true));
    roads[r + 1] = m(dv.getUint16(o + 2, true));
    roads[r + 2] = m(dv.getUint16(o + 4, true));
    roads[r + 3] = m(dv.getUint16(o + 6, true));
    roads[r + 4] = dv.getUint8(o + 8) * 0.25;
    o += ROAD_BYTES;
  }
  return { meta, buildings, roads, buildingCount: nb, roadCount: nr };
}

/** Just the meta of a blob (what the meta fetcher needs) without building the geometry arrays; null when the tile has none. */
export function decodeTileMeta(bytes: Uint8Array): TileMetaPart | null {
  if (!(bytes instanceof Uint8Array) || bytes.length < TILE_HEADER_BYTES) fail('a tile blob is shorter than its header');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint8(0) !== TILE_FORMAT) fail(`a tile blob is format ${dv.getUint8(0)}, this game reads ${TILE_FORMAT}`);
  const ml = dv.getUint16(6, true);
  if (bytes.length < TILE_HEADER_BYTES + ml) fail('a tile blob is shorter than its meta');
  if (ml === 0) return null;
  try {
    const meta = JSON.parse(dec.decode(bytes.subarray(TILE_HEADER_BYTES, TILE_HEADER_BYTES + ml))) as TileMetaPart;
    if (meta === null || typeof meta !== 'object' || Array.isArray(meta)) fail('a tile blob\'s meta is not an object');
    return meta;
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('pack:')) throw e;
    return fail('a tile blob\'s meta is not JSON');
  }
}

/** Tile content for a tile of `level` on `grid`: the width `encodeTile` and `decodeTile` want. */
export const blobSize = (grid: TileGrid, level: number): number => tileSize(grid, level);

// ---- a map tile (one tile of the pyramid, mapPyramid.ts) -------------------------------------------------------------------------------
//
// The phone map's tiles are binary too (a level-0 tile with 520 shapes is 11 KB here against about 40 KB as JSON, and nothing is parsed on the
// phone). Shapes keep their world position as float32 (4 mm at 25 miles, far finer than a map pixel); a shape that spans several tiles is
// stored whole in each, exactly as the bake gives it. Colours, labels and glyphs are text, kept once each in a table at the front.
//
//   map   = format u8, flags u8, strings u16, features u32, markers u32 | strings * (length u16, UTF-8) | features * 21 | markers * 17
//   shape (21)   kind u8, colour u16, label u16, x f32, z f32, w f32, d f32      (a string reference is its position + 1; 0 is none)
//   marker (17)  shape u8 (0 none, 1 dot, 2 square, 3 diamond), colour u16, glyph u16, size f32 (NaN is none), x f32, z f32

export const MAP_FORMAT = 1;
export const MAP_HEADER_BYTES = 12;
export const MAP_FEATURE_BYTES = 21;
export const MAP_MARKER_BYTES = 17;
const KINDS: ReadonlyArray<MetaFeatureKind> = ['road', 'building', 'water', 'plaza', 'park'];
const SHAPES: ReadonlyArray<string> = ['', 'dot', 'square', 'diamond'];

/** One map tile as bytes. The same shapes in the same order always give the same bytes. */
export function encodeMapTile(t: MapTileInput): Uint8Array {
  const features = t.features ?? [];
  const markers = t.markers ?? [];
  const table = new Map<string, number>();
  const ref = (s: string | undefined): number => {
    if (s === undefined || s === '') return 0;
    let i = table.get(s);
    if (i === undefined) {
      if (table.size >= 65535) fail('a map tile has more than 65,535 different texts');
      table.set(s, (i = table.size + 1));
    }
    return i;
  };
  const f = features.map((x) => ({ x, kind: KINDS.indexOf(x.kind), color: ref(x.color), label: ref(x.label) }));
  const m = markers.map((x) => ({ x, shape: x.shape === undefined ? 0 : SHAPES.indexOf(x.shape), color: ref(x.color), glyph: ref(x.glyph) }));
  const strings = [...table.keys()].map((s) => enc.encode(s));
  let total = MAP_HEADER_BYTES + features.length * MAP_FEATURE_BYTES + markers.length * MAP_MARKER_BYTES;
  for (const s of strings) {
    if (s.length > 65535) fail('a map tile text is longer than 65,535 bytes');
    total += 2 + s.length;
  }
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint8(0, MAP_FORMAT);
  dv.setUint16(2, strings.length, true);
  dv.setUint32(4, features.length, true);
  dv.setUint32(8, markers.length, true);
  let o = MAP_HEADER_BYTES;
  for (const s of strings) {
    dv.setUint16(o, s.length, true);
    out.set(s, o + 2);
    o += 2 + s.length;
  }
  const num = (what: string, v: number): number => (Number.isFinite(v) ? v : fail(`a map shape's ${what} is not a number (${String(v)})`));
  for (const e of f) {
    if (e.kind < 0) fail(`a map shape has the kind ${String(e.x.kind)}`);
    dv.setUint8(o, e.kind);
    dv.setUint16(o + 1, e.color, true);
    dv.setUint16(o + 3, e.label, true);
    dv.setFloat32(o + 5, num('x', e.x.x), true);
    dv.setFloat32(o + 9, num('z', e.x.z), true);
    dv.setFloat32(o + 13, num('width', e.x.w), true);
    dv.setFloat32(o + 17, num('depth', e.x.d), true);
    o += MAP_FEATURE_BYTES;
  }
  for (const e of m) {
    if (e.shape < 0) fail(`a map marker has the shape ${String(e.x.shape)}`);
    dv.setUint8(o, e.shape);
    dv.setUint16(o + 1, e.color, true);
    dv.setUint16(o + 3, e.glyph, true);
    dv.setFloat32(o + 5, e.x.size === undefined ? NaN : num('size', e.x.size), true);
    dv.setFloat32(o + 9, num('x', e.x.x), true);
    dv.setFloat32(o + 13, num('z', e.x.z), true);
    o += MAP_MARKER_BYTES;
  }
  return out;
}

/** Reads a map tile. Throws on a tile that is not exactly one (wrong format, cut, trailing bytes, a text reference past the table, a bad kind). */
export function decodeMapTile(bytes: Uint8Array): MapTileInput {
  if (!(bytes instanceof Uint8Array) || bytes.length < MAP_HEADER_BYTES) fail('a map tile is shorter than its header');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint8(0) !== MAP_FORMAT) fail(`a map tile is format ${dv.getUint8(0)}, this game reads ${MAP_FORMAT}`);
  const ns = dv.getUint16(2, true);
  const nf = dv.getUint32(4, true);
  const nm = dv.getUint32(8, true);
  const texts: string[] = [''];
  let o = MAP_HEADER_BYTES;
  for (let i = 0; i < ns; i++) {
    if (o + 2 > bytes.length) fail('a map tile is cut inside its texts');
    const n = dv.getUint16(o, true);
    if (o + 2 + n > bytes.length) fail('a map tile is cut inside its texts');
    try {
      texts.push(dec.decode(bytes.subarray(o + 2, o + 2 + n)));
    } catch {
      fail('a map tile text is not UTF-8');
    }
    o += 2 + n;
  }
  if (bytes.length !== o + nf * MAP_FEATURE_BYTES + nm * MAP_MARKER_BYTES) fail(`a map tile of ${bytes.length} bytes does not match its header (${nf} shapes, ${nm} markers)`);
  const text = (i: number): string => (i < texts.length ? texts[i] : fail(`a map tile points at text ${i} of ${texts.length - 1}`));
  const features: MetaFeature[] = [];
  for (let i = 0; i < nf; i++) {
    const k = dv.getUint8(o);
    if (k >= KINDS.length) fail(`a map shape has the kind code ${k}`);
    const label = dv.getUint16(o + 3, true);
    const base = { kind: KINDS[k], x: dv.getFloat32(o + 5, true), z: dv.getFloat32(o + 9, true), w: dv.getFloat32(o + 13, true), d: dv.getFloat32(o + 17, true), color: text(dv.getUint16(o + 1, true)) };
    features.push(label === 0 ? base : { ...base, label: text(label) });
    o += MAP_FEATURE_BYTES;
  }
  const markers: MetaMarker[] = [];
  for (let i = 0; i < nm; i++) {
    const s = dv.getUint8(o);
    if (s >= SHAPES.length) fail(`a map marker has the shape code ${s}`);
    const glyph = dv.getUint16(o + 3, true);
    const size = dv.getFloat32(o + 5, true);
    let mk: MetaMarker = { x: dv.getFloat32(o + 9, true), z: dv.getFloat32(o + 13, true), color: text(dv.getUint16(o + 1, true)) };
    if (!Number.isNaN(size)) mk = { ...mk, size };
    if (s !== 0) mk = { ...mk, shape: SHAPES[s] as MetaMarker['shape'] };
    if (glyph !== 0) mk = { ...mk, glyph: text(glyph) };
    markers.push(mk);
    o += MAP_MARKER_BYTES;
  }
  return { features, markers };
}
