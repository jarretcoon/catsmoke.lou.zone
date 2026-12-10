// A reader for the GeoTIFF elevation files the baker takes: single-band float32 (or int16) rasters, classic TIFF, strips or tiles, uncompressed,
// LZW or deflate, with or without the floating-point predictor (3) or the horizontal one (2). That covers both what the USGS 3DEP image
// service hands out (uncompressed tiles) and the staged 1 m project files on prd-tnm.s3.amazonaws.com (512-pixel tiles, LZW, predictor 3).
//
//   const t = openGeoTiff(bytes)       // a Buffer or Uint8Array of the whole file
//   t.width, t.height, t.epsg, t.pixelE, t.pixelN, t.originE, t.originN, t.nodata
//   t.sample(e, n)                     // bilinear height at a projected position, NaN outside the raster or near a no-data pixel
//   t.bounds()                         // { minE, maxE, minN, maxN }
//
// Blocks (tiles or strips) are decoded when first needed and kept in a small cache, so a 270 MB file costs memory only for the blocks touched.
// Not supported, and said so by name: BigTIFF, more than one band, other sample types, other compressions, planar-separate layout.
import zlib from 'node:zlib';

const TAG = {
  width: 256, height: 257, bits: 258, compression: 259, photometric: 262, stripOffsets: 273, samplesPerPixel: 277, rowsPerStrip: 278, stripByteCounts: 279,
  planar: 284, predictor: 317, tileWidth: 322, tileLength: 323, tileOffsets: 324, tileByteCounts: 325, sampleFormat: 339, pixelScale: 33550, tiepoint: 33922,
  geoKeys: 34735, nodata: 42113,
};
const SIZES = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 16: 8 };

/** `inflateRaw` replaces the default zlib inflate for deflate-compressed blocks (TIFF compression 8 and 32946 are zlib streams). */
export function openGeoTiff(input, inflateRaw) {
  const b = Buffer.isBuffer(input) ? input : Buffer.from(input.buffer, input.byteOffset, input.byteLength);
  const le = b[0] === 0x49 && b[1] === 0x49;
  if (!le && !(b[0] === 0x4d && b[1] === 0x4d)) throw new Error('geotiff: not a TIFF (bad byte order mark)');
  const u16 = (o) => (le ? b.readUInt16LE(o) : b.readUInt16BE(o));
  const u32 = (o) => (le ? b.readUInt32LE(o) : b.readUInt32BE(o));
  const f64 = (o) => (le ? b.readDoubleLE(o) : b.readDoubleBE(o));
  const magic = u16(2);
  if (magic === 43) throw new Error('geotiff: BigTIFF is not supported (the 3DEP project files are classic TIFF)');
  if (magic !== 42) throw new Error(`geotiff: bad version ${magic}`);
  const ifd = u32(4);
  const count = u16(ifd);
  const tags = new Map();
  for (let i = 0; i < count; i++) {
    const o = ifd + 2 + i * 12;
    const tag = u16(o);
    const type = u16(o + 2);
    const n = u32(o + 4);
    const size = SIZES[type] ?? 1;
    const at = n * size <= 4 ? o + 8 : u32(o + 8);
    const vals = [];
    if (type === 2) vals.push(b.toString('latin1', at, at + n).replace(/\0+$/, ''));
    else for (let k = 0; k < n; k++) vals.push(type === 3 ? u16(at + k * 2) : type === 4 || type === 13 ? u32(at + k * 4) : type === 12 ? f64(at + k * 8) : b[at + k * size]);
    tags.set(tag, vals);
  }
  const one = (tag, dflt) => (tags.has(tag) ? tags.get(tag)[0] : dflt);
  const width = one(TAG.width);
  const height = one(TAG.height);
  const bits = one(TAG.bits, 1);
  const format = one(TAG.sampleFormat, 1);
  const compression = one(TAG.compression, 1);
  const predictor = one(TAG.predictor, 1);
  if (one(TAG.samplesPerPixel, 1) !== 1) throw new Error('geotiff: more than one band is not supported');
  if (one(TAG.planar, 1) !== 1) throw new Error('geotiff: planar-separate layout is not supported');
  const kind = bits === 32 && format === 3 ? 'f32' : bits === 16 && format === 2 ? 'i16' : null;
  if (!kind) throw new Error(`geotiff: ${bits}-bit sample format ${format} is not supported (float32 or int16 only)`);
  if (![1, 5, 8, 32946].includes(compression)) throw new Error(`geotiff: compression ${compression} is not supported (none, LZW or deflate)`);
  if (![1, 2, 3].includes(predictor)) throw new Error(`geotiff: predictor ${predictor} is not supported`);
  if (predictor === 3 && kind !== 'f32') throw new Error('geotiff: the floating-point predictor needs float32 samples');
  const tiled = tags.has(TAG.tileOffsets);
  const bw = tiled ? one(TAG.tileWidth) : width;
  const bh = tiled ? one(TAG.tileLength) : Math.min(one(TAG.rowsPerStrip, height), height);
  const offsets = tags.get(tiled ? TAG.tileOffsets : TAG.stripOffsets);
  const lengths = tags.get(tiled ? TAG.tileByteCounts : TAG.stripByteCounts);
  const across = Math.ceil(width / bw);
  const down = Math.ceil(height / bh);
  if (!offsets || !lengths || offsets.length < across * down) throw new Error('geotiff: the block table is missing or short');

  const scale = tags.get(TAG.pixelScale);
  const tie = tags.get(TAG.tiepoint);
  if (!scale || !tie) throw new Error('geotiff: no georeferencing (ModelPixelScale and ModelTiepoint are needed)');
  const keys = tags.get(TAG.geoKeys) ?? [];
  const geoKey = (id) => {
    for (let k = 4; k + 3 < keys.length; k += 4) if (keys[k] === id) return keys[k + 3];
    return undefined;
  };
  const pointIsArea = geoKey(1025) !== 2; // RasterPixelIsPoint = 2: the tie point is the CENTRE of its pixel
  const epsg = geoKey(3072) ?? geoKey(2048) ?? null;
  const pixelE = scale[0];
  const pixelN = scale[1];
  const originE = tie[3] - tie[0] * pixelE - (pointIsArea ? 0 : pixelE / 2); // the west edge of pixel column 0
  const originN = tie[4] + tie[1] * pixelN + (pointIsArea ? 0 : pixelN / 2); // the north edge of pixel row 0
  const nodataText = tags.get(TAG.nodata)?.[0];
  const nodata = nodataText === undefined ? null : Number(nodataText);

  const cache = new Map();
  const CACHE_BLOCKS = 24;
  const inflate = inflateRaw ?? ((x) => zlib.inflateSync(x));

  function block(index) {
    const hit = cache.get(index);
    if (hit) {
      cache.delete(index);
      cache.set(index, hit);
      return hit;
    }
    const bx = index % across;
    const by = Math.floor(index / across);
    const rows = tiled ? bh : Math.min(bh, height - by * bh); // a strip file's last strip is short; a tile is always whole
    let bytes = b.subarray(offsets[index], offsets[index] + lengths[index]);
    if (compression === 5) bytes = lzwDecode(bytes, bw * rows * (bits / 8));
    else if (compression !== 1) bytes = inflate(bytes);
    const data = new Float32Array(bw * rows);
    const need = bw * rows * (bits / 8);
    if (bytes.length < need) throw new Error(`geotiff: block ${index} holds ${bytes.length} bytes, ${need} needed`);
    if (predictor === 3) unpredictFloat(bytes, bw, rows, le);
    else if (predictor === 2 && kind === 'i16') unpredictInt16(bytes, bw, rows, le);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let k = 0; k < data.length; k++) data[k] = kind === 'f32' ? view.getFloat32(k * 4, le) : view.getInt16(k * 2, le);
    const entry = { data, x0: bx * bw, y0: by * bh, rows };
    cache.set(index, entry);
    if (cache.size > CACHE_BLOCKS) cache.delete(cache.keys().next().value);
    return entry;
  }

  /** Raw value of pixel (i, j) or NaN: outside the raster, or the file's no-data value. */
  function pixel(i, j) {
    if (i < 0 || j < 0 || i >= width || j >= height) return NaN;
    const blk = block(Math.floor(j / bh) * across + Math.floor(i / bw));
    const v = blk.data[(j - blk.y0) * bw + (i - blk.x0)];
    if (nodata !== null && v === nodata) return NaN;
    if (v !== v || v < -1e6) return NaN; // NaN and the common -3.4e38 / -99999 fill values
    return v;
  }

  return {
    width, height, epsg, pixelE, pixelN, originE, originN, nodata, compression, predictor, tiled, blockWidth: bw, blockHeight: bh,
    pixel,
    bounds: () => ({ minE: originE, maxE: originE + width * pixelE, minN: originN - height * pixelN, maxN: originN }),
    /** Bilinear height at projected (e, n): NaN outside the raster or when any of the four pixels around it is no-data. */
    sample(e, n) {
      const fx = (e - originE) / pixelE - 0.5;
      const fy = (originN - n) / pixelN - 0.5;
      const i = Math.floor(fx);
      const j = Math.floor(fy);
      const tx = fx - i;
      const ty = fy - j;
      const a = pixel(i, j);
      const bq = pixel(i + 1, j);
      const c = pixel(i, j + 1);
      const d = pixel(i + 1, j + 1);
      if (a !== a || bq !== bq || c !== c || d !== d) {
        // a point within half a pixel of the raster's edge still has an answer: the nearest pixel
        const ni = Math.floor((e - originE) / pixelE);
        const nj = Math.floor((originN - n) / pixelN);
        return pixel(ni, nj);
      }
      return (a + (bq - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
    },
  };
}

/** TIFF LZW (MSB-first codes of 9 to 12 bits, clear 256, end 257, the "early change": the width grows when the table reaches 511, 1023, 2047). */
export function lzwDecode(src, expected) {
  const out = Buffer.allocUnsafe(expected);
  let o = 0;
  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const first = new Uint8Array(4096); // first byte of each code's string
  const lengthOf = new Uint16Array(4096);
  for (let i = 0; i < 256; i++) {
    suffix[i] = i;
    first[i] = i;
    lengthOf[i] = 1;
    prefix[i] = -1;
  }
  let next = 258;
  let width = 9;
  let prev = -1;
  let bitBuf = 0;
  let bitCount = 0;
  let p = 0;
  const write = (code) => {
    const len = lengthOf[code];
    if (o + len > expected) throw new Error('geotiff: an LZW block holds more data than its size says');
    let c = code;
    for (let k = len - 1; k >= 0; k--) {
      out[o + k] = suffix[c];
      c = prefix[c];
    }
    o += len;
  };
  const add = (pre, byte) => {
    if (next >= 4096) return;
    prefix[next] = pre;
    suffix[next] = byte;
    first[next] = first[pre];
    lengthOf[next] = lengthOf[pre] + 1;
    next++;
    if (next >= (1 << width) - 1 && width < 12) width++;
  };
  while (o < expected) {
    while (bitCount < width && p < src.length) {
      bitBuf = (bitBuf << 8) | src[p++];
      bitCount += 8;
    }
    if (bitCount < width) break; // the data ran out without an end code
    const code = (bitBuf >>> (bitCount - width)) & ((1 << width) - 1);
    bitCount -= width;
    bitBuf &= (1 << bitCount) - 1;
    if (code === 257) break;
    if (code === 256) {
      next = 258;
      width = 9;
      prev = -1;
      continue;
    }
    if (prev === -1) {
      if (code > 255) throw new Error(`geotiff: LZW starts a run with code ${code}`);
      write(code);
    } else if (code < next) {
      add(prev, first[code]);
      write(code);
    } else if (code === next) {
      add(prev, first[prev]);
      write(code);
    } else throw new Error(`geotiff: LZW code ${code} is past the table (${next})`);
    prev = code;
  }
  return out.subarray(0, o);
}

/** Undoes TIFF predictor 3 (floating point): per row, add each byte to the one before it, then gather the four byte planes (most significant first) back into samples. */
export function unpredictFloat(bytes, w, rows, le) {
  const rowBytes = w * 4;
  const tmp = Buffer.allocUnsafe(rowBytes);
  for (let r = 0; r < rows; r++) {
    const o = r * rowBytes;
    for (let k = 1; k < rowBytes; k++) bytes[o + k] = (bytes[o + k] + bytes[o + k - 1]) & 0xff;
    bytes.copy(tmp, 0, o, o + rowBytes);
    for (let i = 0; i < w; i++) {
      for (let byte = 0; byte < 4; byte++) bytes[o + i * 4 + byte] = le ? tmp[(3 - byte) * w + i] : tmp[byte * w + i];
    }
  }
}

function unpredictInt16(bytes, w, rows, le) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let r = 0; r < rows; r++) {
    for (let i = 1; i < w; i++) {
      const k = (r * w + i) * 2;
      view.setInt16(k, (view.getInt16(k, le) + view.getInt16(k - 2, le)) << 16 >> 16, le);
    }
  }
}
