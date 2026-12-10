// Ground heights (terrain PR 11a; plan: catsmoke-notes production-12-02/terrain-dem-research.md, flip-blockers rows 14 to 16).
//
// The real valley is not flat: the Strip falls 135 ft from the Beltway to downtown, the Beltway runs in a cut 37 ft below the Boulevard,
// the airport sits about 180 ft above the Strip. This module is the whole ground, as data: a tile's heights on a regular lattice, a
// compact file format for it (written by scripts/dem-bake.mjs from the USGS 3DEP lidar, read by the game), a sampler, and a set that
// answers `ground(x, z)` for every tile that is loaded. `R.setGround(set.height)` (src/world/realScale.ts) plugs it in; with nothing
// plugged in the ground is flat 0 and nothing in the game moves.
//
// The lattice. A field's samples sit on a grid of `cell` metres, `width` by `height` samples, the first one at world (originX, originZ)
// (x east, z south, the frame of realScale.ts). A tile of side T metres is baked with n = round(T / cell) cells, so n + 1 samples a
// side and the LAST sample of a tile is the FIRST sample of the next: two neighbouring tiles agree on their shared edge to the bit, and
// the bilinear sampler is continuous across tiles with no apron.
//
// The bytes (little endian), 40-byte header then the payload:
//   magic u32 'C' 'S' 'G' '1' | format u16 (1) | flags u16 (bit 0: the payload is raw deflate) | width u16 | height u16 | cell f32
//   originX f64 | originZ f64 | base f32 | step f32
//   payload  width * height int16 residuals, row after row. A height is quantised to `q = round((metres - base) / step)` (an unsigned
//            16-bit number: `step` is 0.02 m, so a tile may span up to 1,310 m), and a sample is stored as q minus the plane predictor
//            W + N - NW (the sample to the west, to the north, to the north-west; missing ones count as 0 except along an edge, where
//            the one neighbour that exists is the prediction), modulo 65,536. Flat and gently sloping ground becomes runs of zeros and
//            ones, which deflate packs to about half a byte a sample (measured on the I-215 cut, the hardest ground on the Strip).
//
// `encodeHeightField(f)` and `decodeHeightField(bytes)` give each other's bytes and values back exactly. Compression is a separate step the
// caller owns, so this file stays free of any library: the baker passes node's zlib, the game's `readHeightField` uses the browser's own
// DecompressionStream.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no player
// singleton, no import. Erasable TypeScript only (node strips the types, so the unit test imports this file directly).

export const HF_MAGIC = 0x31475343; // the bytes 'C' 'S' 'G' '1'
export const HF_FORMAT = 1;
export const HF_HEADER_BYTES = 40;
/** Header flag: the payload after the header is raw deflate (RFC 1951). */
export const HF_FLAG_DEFLATED = 1;
/** The height step: one unit of `q` is two centimetres. */
export const HF_STEP_M = 0.02;
/** The largest side, in samples, a field may have (the header holds 16 bits). */
export const HF_MAX_SIDE = 65535;

/** One tile's ground. `q` holds `(height - base) / step`, row after row (x runs fastest). */
export interface HeightField {
  /** World position of sample (0, 0): x east, z south, metres. */
  readonly originX: number;
  readonly originZ: number;
  /** Distance between neighbouring samples, metres. */
  readonly cell: number;
  /** Samples per row and number of rows (each at least 2). */
  readonly width: number;
  readonly height: number;
  /** Height in metres of q = 0, and metres per unit of q. Both are float32 values. */
  readonly base: number;
  readonly step: number;
  readonly q: Uint16Array;
}

/** What `makeHeightField` takes: metres per sample, row after row, and the lattice they sit on. */
export interface HeightFieldInput {
  originX: number;
  originZ: number;
  cell: number;
  width: number;
  height: number;
  heights: ArrayLike<number>;
  /** Metres per unit of q; default `HF_STEP_M`. */
  step?: number;
}

const fail = (what: string): never => {
  throw new Error(`heightField: ${what}`);
};

// ---- building and reading a field -------------------------------------------------------------------------------------------------------

/** Quantises heights (metres) onto the format's steps. Throws on a number that is not finite, a lattice that is not valid, or a tile whose relief does not fit. */
export function makeHeightField(input: HeightFieldInput): HeightField {
  const { originX, originZ, cell, width, height, heights } = input;
  const step = Math.fround(input.step ?? HF_STEP_M);
  if (!(Number.isFinite(originX) && Number.isFinite(originZ))) fail('the origin must be finite');
  if (!(Number.isFinite(cell) && cell > 0)) fail(`a cell needs a positive size (${cell})`);
  if (!(Number.isFinite(step) && step > 0)) fail(`a step needs a positive size (${step})`);
  for (const [name, n] of [['width', width], ['height', height]] as const) {
    if (!(Number.isInteger(n) && n >= 2 && n <= HF_MAX_SIDE)) fail(`${name} is a whole number from 2 to ${HF_MAX_SIDE} (${n})`);
  }
  if (heights.length !== width * height) fail(`${width} x ${height} samples need ${width * height} heights (got ${heights.length})`);
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < heights.length; i++) {
    const v = heights[i];
    if (!Number.isFinite(v)) fail(`sample ${i} is not a finite height (${v})`);
    if (v < min) min = v;
    if (v > max) max = v;
  }
  // The steps are a GLOBAL lattice (a height is rounded to a whole number of steps from zero, and `base` is a whole number of steps), so the
  // same height in two tiles gets the same step number: neighbouring tiles agree on their shared edge to within the float32 rounding of `base`.
  const k = Math.floor(min / step);
  const base = Math.fround(k * step);
  if (Math.round(max / step) - k > 65535) fail(`the relief of ${(max - min).toFixed(1)} m does not fit in 65,535 steps of ${step} m`);
  const q = new Uint16Array(heights.length);
  for (let i = 0; i < heights.length; i++) q[i] = Math.round(heights[i] / step) - k;
  return Object.freeze({ originX, originZ, cell, width, height, base, step, q });
}

/** The height in metres of sample (i, j). */
export function heightAt(f: HeightField, i: number, j: number): number {
  return f.base + f.q[j * f.width + i] * f.step;
}

/** Ground height at world (x, z), bilinear between the four samples around it; outside the lattice it is the nearest edge sample. */
export function sampleHeightField(f: HeightField, x: number, z: number): number {
  let fx = (x - f.originX) / f.cell;
  let fz = (z - f.originZ) / f.cell;
  if (!(fx > 0)) fx = 0; // also catches NaN
  else if (fx > f.width - 1) fx = f.width - 1;
  if (!(fz > 0)) fz = 0;
  else if (fz > f.height - 1) fz = f.height - 1;
  const i = Math.min(Math.floor(fx), f.width - 2);
  const j = Math.min(Math.floor(fz), f.height - 2);
  const tx = fx - i;
  const tz = fz - j;
  const k = j * f.width + i;
  const q = f.q;
  const top = q[k] + (q[k + 1] - q[k]) * tx;
  const bottom = q[k + f.width] + (q[k + f.width + 1] - q[k + f.width]) * tx;
  return f.base + (top + (bottom - top) * tz) * f.step;
}

/** True when world (x, z) is inside the lattice (the first and last samples count). */
export function fieldCovers(f: HeightField, x: number, z: number): boolean {
  return x >= f.originX && x <= f.originX + (f.width - 1) * f.cell && z >= f.originZ && z <= f.originZ + (f.height - 1) * f.cell;
}

// ---- the bytes ---------------------------------------------------------------------------------------------------------------------------

/**
 * The file bytes of a field. With `deflate` the payload is passed through it (node's `zlib.deflateRawSync`, for example) and the header says so;
 * without, the payload is the raw residuals. The same field always gives the same bytes for the same `deflate`.
 */
export function encodeHeightField(f: HeightField, deflate?: (raw: Uint8Array) => Uint8Array): Uint8Array {
  const n = f.width * f.height;
  const raw = new Uint8Array(n * 2);
  const rv = new DataView(raw.buffer);
  const w = f.width;
  const q = f.q;
  for (let j = 0; j < f.height; j++) {
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      const pred = predict(q, w, i, j, k);
      rv.setInt16(k * 2, ((q[k] - pred) << 16) >> 16, true);
    }
  }
  const payload = deflate ? deflate(raw) : raw;
  const out = new Uint8Array(HF_HEADER_BYTES + payload.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, HF_MAGIC, true);
  dv.setUint16(4, HF_FORMAT, true);
  dv.setUint16(6, deflate ? HF_FLAG_DEFLATED : 0, true);
  dv.setUint16(8, f.width, true);
  dv.setUint16(10, f.height, true);
  dv.setFloat32(12, f.cell, true);
  dv.setFloat64(16, f.originX, true);
  dv.setFloat64(24, f.originZ, true);
  dv.setFloat32(32, f.base, true);
  dv.setFloat32(36, f.step, true);
  out.set(payload, HF_HEADER_BYTES);
  return out;
}

/** The plane predictor for sample k = (i, j): W + N - NW, or the one neighbour there is along the first row and column. */
function predict(q: Uint16Array, w: number, i: number, j: number, k: number): number {
  if (i === 0 && j === 0) return 0;
  if (j === 0) return q[k - 1];
  if (i === 0) return q[k - w];
  return q[k - 1] + q[k - w] - q[k - w - 1];
}

/** The header of a file: what a reader needs to know before it inflates the payload. Throws on bytes that are not a height field. */
export function readHeader(bytes: Uint8Array): { width: number; height: number; cell: number; originX: number; originZ: number; base: number; step: number; deflated: boolean } {
  if (bytes.length < HF_HEADER_BYTES) fail(`${bytes.length} bytes is too short for a header`);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0, true) !== HF_MAGIC) fail('not a height field (bad magic)');
  const format = dv.getUint16(4, true);
  if (format !== HF_FORMAT) fail(`format ${format} is not one this build reads (${HF_FORMAT})`);
  const flags = dv.getUint16(6, true);
  const width = dv.getUint16(8, true);
  const height = dv.getUint16(10, true);
  const cell = dv.getFloat32(12, true);
  const originX = dv.getFloat64(16, true);
  const originZ = dv.getFloat64(24, true);
  const base = dv.getFloat32(32, true);
  const step = dv.getFloat32(36, true);
  if (width < 2 || height < 2) fail(`a ${width} x ${height} lattice is too small`);
  if (!(cell > 0 && step > 0 && Number.isFinite(originX) && Number.isFinite(originZ) && Number.isFinite(base))) fail('the header holds numbers that are not valid');
  return { width, height, cell, originX, originZ, base, step, deflated: (flags & HF_FLAG_DEFLATED) !== 0 };
}

/** The field a file holds. A deflated payload needs `inflate` (use `readHeightField` in the game); a raw one needs nothing. */
export function decodeHeightField(bytes: Uint8Array, inflate?: (compressed: Uint8Array) => Uint8Array): HeightField {
  const h = readHeader(bytes);
  let payload = bytes.subarray(HF_HEADER_BYTES);
  if (h.deflated) {
    if (!inflate) fail('the payload is deflated: pass an inflate function, or use readHeightField');
    payload = (inflate as (compressed: Uint8Array) => Uint8Array)(payload);
  }
  const n = h.width * h.height;
  if (payload.length !== n * 2) fail(`${h.width} x ${h.height} samples need ${n * 2} payload bytes (got ${payload.length})`);
  const pv = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  const q = new Uint16Array(n);
  const w = h.width;
  for (let j = 0; j < h.height; j++) {
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      q[k] = (predict(q, w, i, j, k) + pv.getInt16(k * 2, true)) & 0xffff;
    }
  }
  return Object.freeze({ originX: h.originX, originZ: h.originZ, cell: h.cell, width: w, height: h.height, base: h.base, step: h.step, q });
}

/** `decodeHeightField` for the game: inflates a deflated payload with the browser's own DecompressionStream. */
export async function readHeightField(bytes: Uint8Array): Promise<HeightField> {
  const h = readHeader(bytes);
  if (!h.deflated) return decodeHeightField(bytes);
  const body = new Uint8Array(bytes.length - HF_HEADER_BYTES);
  body.set(bytes.subarray(HF_HEADER_BYTES));
  const stream = new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const payload = new Uint8Array(await new Response(stream).arrayBuffer());
  const raw = new Uint8Array(HF_HEADER_BYTES + payload.length);
  raw.set(bytes.subarray(0, HF_HEADER_BYTES));
  new DataView(raw.buffer).setUint16(6, 0, true);
  raw.set(payload, HF_HEADER_BYTES);
  return decodeHeightField(raw);
}

// ---- the ground: every tile that is loaded ---------------------------------------------------------------------------------------------

/** The tiling the fields were baked on: where tile (0, 0) starts and how wide a tile is, metres. */
export interface GroundGrid {
  readonly tileM: number;
  readonly originX: number;
  readonly originZ: number;
}

export interface GroundSet {
  /** Adds (or replaces) the field of tile (tx, tz). */
  add(tx: number, tz: number, field: HeightField): void;
  remove(tx: number, tz: number): boolean;
  has(tx: number, tz: number): boolean;
  /** How many tiles are loaded. */
  readonly size: number;
  /** True when a loaded tile covers world (x, z). */
  covers(x: number, z: number): boolean;
  /** Ground height in metres at world (x, z): the loaded tile's bilinear sample, and 0 (flat) where no tile is loaded. This is the function `R.setGround` takes. */
  height(x: number, z: number): number;
}

/** A set of tiles on `grid`. A point on the edge between two tiles reads the tile on its east or south side, whose first sample is the same number. */
export function makeGroundSet(grid: GroundGrid): GroundSet {
  if (!(Number.isFinite(grid.tileM) && grid.tileM > 0)) fail(`a tile needs a positive size (${grid.tileM})`);
  if (!(Number.isFinite(grid.originX) && Number.isFinite(grid.originZ))) fail('the grid origin must be finite');
  const fields = new Map<string, HeightField>();
  const key = (tx: number, tz: number): string => `${tx},${tz}`;
  const tileOf = (x: number, z: number): HeightField | undefined => {
    return fields.get(key(Math.floor((x - grid.originX) / grid.tileM), Math.floor((z - grid.originZ) / grid.tileM)));
  };
  const set: GroundSet = {
    add(tx, tz, field) {
      if (!(Number.isInteger(tx) && Number.isInteger(tz))) fail(`not a tile (${tx}, ${tz})`);
      const tol = field.cell * 1e-3;
      if (Math.abs(field.originX - (grid.originX + tx * grid.tileM)) > tol || Math.abs(field.originZ - (grid.originZ + tz * grid.tileM)) > tol) {
        fail(`tile (${tx}, ${tz}) starts at ${grid.originX + tx * grid.tileM}, ${grid.originZ + tz * grid.tileM} but its field starts at ${field.originX}, ${field.originZ}`);
      }
      fields.set(key(tx, tz), field);
    },
    remove: (tx, tz) => fields.delete(key(tx, tz)),
    has: (tx, tz) => fields.has(key(tx, tz)),
    get size() {
      return fields.size;
    },
    covers: (x, z) => tileOf(x, z) !== undefined,
    height(x, z) {
      const f = tileOf(x, z);
      return f ? sampleHeightField(f, x, z) : 0;
    },
  };
  return set;
}
