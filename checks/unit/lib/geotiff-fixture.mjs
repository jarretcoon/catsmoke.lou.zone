// Builds small GeoTIFF elevation files for the ground baker's tests (terrain PR 11a): single-band float32, classic little-endian TIFF, strips or tiles,
// uncompressed, LZW or deflate, with or without the floating-point predictor. Tiles at the right and bottom edge are padded with zeros, as real
// files are. The LZW encoder is the one libtiff has (MSB-first codes, 9 to 12 bits, the "early change", a clear code when the table is full).
//
//   buildGeoTiff({ width, height, heights: (i, j) => metres | Float32Array, originE, originN, pixel, epsg = 26911, layout = 'tiles', block = 64,
//                  compression = 'none' | 'lzw' | 'deflate', predictor = 1 | 3, nodata, rasterType = 'area' | 'point' })
import zlib from 'node:zlib';

export function lzwEncode(src) {
  const out = [];
  let bitBuf = 0;
  let bitCount = 0;
  const put = (code, width) => {
    bitBuf = (bitBuf << width) | code;
    bitCount += width;
    while (bitCount >= 8) {
      out.push((bitBuf >>> (bitCount - 8)) & 0xff);
      bitCount -= 8;
    }
    bitBuf &= (1 << bitCount) - 1;
  };
  let dict = new Map();
  let next = 258;
  let width = 9;
  put(256, width);
  let prefix = -1;
  const grow = () => {
    if (next === 4094) {
      put(256, width);
      dict = new Map();
      next = 258;
      width = 9;
    } else if (next > (1 << width) - 1) width++;
  };
  for (const c of src) {
    if (prefix === -1) {
      prefix = c;
      continue;
    }
    const key = prefix * 256 + c;
    const hit = dict.get(key);
    if (hit !== undefined) {
      prefix = hit;
      continue;
    }
    put(prefix, width);
    dict.set(key, next++);
    grow();
    prefix = c;
  }
  if (prefix !== -1) {
    put(prefix, width);
    next++;
    grow();
  }
  put(257, width);
  if (bitCount > 0) out.push((bitBuf << (8 - bitCount)) & 0xff);
  return Buffer.from(out);
}

/** Float predictor (TIFF predictor 3), encoding side: per row, gather the byte planes most significant first, then difference each byte from the one before. */
function predictFloat(bytes, w, rows) {
  const rowBytes = w * 4;
  const tmp = Buffer.alloc(rowBytes);
  for (let r = 0; r < rows; r++) {
    const o = r * rowBytes;
    for (let i = 0; i < w; i++) for (let b = 0; b < 4; b++) tmp[(3 - b) * w + i] = bytes[o + i * 4 + b];
    for (let k = rowBytes - 1; k >= 1; k--) tmp[k] = (tmp[k] - tmp[k - 1]) & 0xff;
    tmp.copy(bytes, o);
  }
}

export function buildGeoTiff(o) {
  const { width, height } = o;
  const epsg = o.epsg ?? 26911;
  const layout = o.layout ?? 'tiles';
  const compression = o.compression ?? 'none';
  const predictor = o.predictor ?? 1;
  const block = o.block ?? 64;
  const data = new Float32Array(width * height);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) data[j * width + i] = typeof o.heights === 'function' ? o.heights(i, j) : o.heights[j * width + i];

  const bw = layout === 'tiles' ? block : width;
  const bh = block;
  const across = Math.ceil(width / bw);
  const down = Math.ceil(height / bh);
  const blocks = [];
  for (let by = 0; by < down; by++) {
    for (let bx = 0; bx < across; bx++) {
      const rows = layout === 'tiles' ? bh : Math.min(bh, height - by * bh);
      const raw = Buffer.alloc(bw * rows * 4);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < bw; i++) {
          const x = bx * bw + i;
          const y = by * bh + j;
          raw.writeFloatLE(x < width && y < height ? data[y * width + x] : 0, (j * bw + i) * 4);
        }
      }
      if (predictor === 3) predictFloat(raw, bw, rows);
      blocks.push(compression === 'lzw' ? lzwEncode(raw) : compression === 'deflate' ? zlib.deflateSync(raw) : raw);
    }
  }

  const parts = [Buffer.alloc(8)];
  let pos = 8;
  const place = (buf) => {
    if (pos % 2) {
      parts.push(Buffer.alloc(1));
      pos++;
    }
    const at = pos;
    parts.push(buf);
    pos += buf.length;
    return at;
  };
  const offsets = blocks.map((b) => place(b));
  const counts = blocks.map((b) => b.length);

  const entries = []; // [tag, type, count, Buffer of the values]
  const u16 = (...v) => Buffer.from(Uint16Array.from(v).buffer);
  const u32 = (...v) => Buffer.from(Uint32Array.from(v).buffer);
  const f64 = (...v) => Buffer.from(Float64Array.from(v).buffer);
  const pixel = o.pixel ?? 1;
  const point = o.rasterType === 'point';
  entries.push([256, 3, 1, u16(width)], [257, 3, 1, u16(height)], [258, 3, 1, u16(32)], [259, 3, 1, u16(compression === 'lzw' ? 5 : compression === 'deflate' ? 8 : 1)]);
  entries.push([262, 3, 1, u16(1)], [277, 3, 1, u16(1)], [284, 3, 1, u16(1)]);
  if (predictor === 3) entries.push([317, 3, 1, u16(3)]);
  if (layout === 'tiles') entries.push([322, 3, 1, u16(bw)], [323, 3, 1, u16(bh)], [324, 4, offsets.length, u32(...offsets)], [325, 4, counts.length, u32(...counts)]);
  else entries.push([273, 4, offsets.length, u32(...offsets)], [278, 3, 1, u16(bh)], [279, 4, counts.length, u32(...counts)]);
  entries.push([339, 3, 1, u16(3)], [33550, 12, 3, f64(pixel, pixel, 0)]);
  // the tie point is the corner of the top-left pixel (PixelIsArea) or its CENTRE (PixelIsPoint, `rasterType: 'point'`): either way (originE, originN)
  entries.push([33922, 12, 6, f64(0, 0, 0, o.originE, o.originN, 0)]);
  const keys = [1, 1, 0, 3, 1024, 0, 1, 1, 1025, 0, 1, point ? 2 : 1, 3072, 0, 1, epsg];
  entries.push([34735, 3, keys.length, u16(...keys)]);
  if (o.nodata !== undefined) {
    const text = Buffer.from(`${o.nodata}\0`, 'latin1');
    entries.push([42113, 2, text.length, text]);
  }
  entries.sort((a, b) => a[0] - b[0]);

  const ifd = Buffer.alloc(2 + entries.length * 12 + 4);
  ifd.writeUInt16LE(entries.length, 0);
  entries.forEach(([tag, type, count, buf], k) => {
    const at = 2 + k * 12;
    ifd.writeUInt16LE(tag, at);
    ifd.writeUInt16LE(type, at + 2);
    ifd.writeUInt32LE(count, at + 4);
    if (buf.length <= 4) buf.copy(ifd, at + 8);
    else ifd.writeUInt32LE(place(buf), at + 8);
  });
  if (pos % 2) {
    parts.push(Buffer.alloc(1));
    pos++;
  }
  const ifdAt = pos;
  parts.push(ifd);
  const head = parts[0];
  head.write('II', 0, 'latin1');
  head.writeUInt16LE(42, 2);
  head.writeUInt32LE(ifdAt, 4);
  return Buffer.concat(parts);
}
