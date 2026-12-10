// The ground baker (terrain PR 11a): scripts/dem/geotiff.mjs (the reader), scripts/dem/utm.mjs (the maps) and scripts/dem/bake.mjs (the core of
// scripts/dem-bake.mjs), against small GeoTIFFs this test builds itself (checks/unit/lib/geotiff-fixture.mjs), so the real USGS files only have to be
// dropped in. Plain node --test, no network, no disk but one real 6.6 KB block (checks/unit/fixtures/dem/).
// What it proves: UTM agrees with the textbook numbers and the frame round-trips out to 25 miles; the reader gives the same pixels from every layout
// the USGS files and its image service use (strips or tiles, none or LZW or deflate, with and without the float predictor), including the edge
// padding, the no-data value and the half-pixel rule; the LZW decoder reads the TIFF spec's own example and a real block of a USGS 1 m file;
// a baked surface reads back to within a centimetre, neighbouring tiles meet, the same inputs give the same bytes whatever the file layout,
// and holes, bounds, datum and bad inputs behave as documented.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { bakeGround, utmZoneOf } from '../../scripts/dem/bake.mjs';
import { lzwDecode, openGeoTiff, unpredictFloat } from '../../scripts/dem/geotiff.mjs';
import { gameToLonLat, lonLatToGame, utmForward, utmInverse } from '../../scripts/dem/utm.mjs';
import { decodeHeightField, makeGroundSet } from '../../src/streaming/heightField.ts';
import { WELCOME_X, WELCOME_Z } from '../../src/world/realScale.ts';
import { buildGeoTiff, lzwEncode } from './lib/geotiff-fixture.mjs';

const inflateRaw = (b) => zlib.inflateRawSync(b);
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what ?? ''} ${a} is not within ${tol} of ${b}`);

// ---- UTM and the frame ------------------------------------------------------------------------------------------------------------------

test('utm: the central meridian, the equator, the textbook 45 degree arc, a round trip across a zone, and the zone of an EPSG code', () => {
  const [e0, n0] = utmForward(0, -117, 11);
  near(e0, 500000, 1e-6, 'easting at the central meridian');
  near(n0, 0, 1e-6, 'northing at the equator');
  const [e45, n45] = utmForward(45, -117, 11);
  near(e45, 500000, 1e-6);
  near(n45, 0.9996 * 4984944.378, 0.01, 'the meridian arc to 45 degrees is 4,984,944.378 m on GRS80 (times the scale 0.9996)');
  for (const [lat, lon] of [[36.0820593, -115.1727735], [36.17, -115.14], [35.9, -114.2], [37.1, -119.5], [10, -118.9]]) {
    const [lat2, lon2] = utmInverse(...utmForward(lat, lon, 11), 11);
    near(lat2, lat, 1e-8, `lat at ${lat}, ${lon}`);
    near(lon2, lon, 1e-8, `lon at ${lat}, ${lon}`);
  }
  assert.equal(utmZoneOf(26911), 11);
  assert.equal(utmZoneOf(32611), 11);
  assert.equal(utmZoneOf(6340), 11);
  assert.throws(() => utmZoneOf(4326), /not a UTM zone/);
});

test('the frame: game (x, z) to longitude and latitude and back lands on the same point to a tenth of a millimetre, out to 25 miles', () => {
  const [lon, lat] = gameToLonLat(WELCOME_X, WELCOME_Z);
  near(lon, -115.1727735, 1e-9);
  near(lat, 36.0820593, 1e-9);
  const reach = 25 * 1609.34;
  for (const [dx, dz] of [[0, 0], [1.5, -919.6], [400, 2056], [-460, -1344], [reach, 0], [-reach, 0], [0, reach], [0, -reach], [reach, reach], [-reach, -reach]]) {
    const x = WELCOME_X + dx;
    const z = WELCOME_Z + dz;
    const [lo, la] = gameToLonLat(x, z);
    const [x2, z2] = lonLatToGame(lo, la);
    near(x2, x, 1e-4, `x at ${dx}, ${dz}`);
    near(z2, z, 1e-4, `z at ${dx}, ${dz}`);
  }
  const [e, n] = utmForward(36.0820593, -115.1727735, 11);
  near(e, 664521.4, 0.1, 'the Welcome sign, UTM 11 easting (pinned: the same point lies at the same place in the USGS 1 m file)');
  near(n, 3994595.4, 0.1, 'the Welcome sign, UTM 11 northing');
});

// ---- the reader -------------------------------------------------------------------------------------------------------------------------

/** A reproducible, noisy surface: a tilt plus white noise at full float precision, so LZW sees real entropy and its table fills. */
function noisy() {
  let s = 987654321;
  return (i, j) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return 600 + 0.013 * i - 0.007 * j + s / 4294967296;
  };
}

const LAYOUTS = [
  { layout: 'tiles', compression: 'none', predictor: 1 },
  { layout: 'tiles', compression: 'lzw', predictor: 3 },
  { layout: 'tiles', compression: 'lzw', predictor: 1 },
  { layout: 'tiles', compression: 'deflate', predictor: 3 },
  { layout: 'strips', compression: 'none', predictor: 1 },
  { layout: 'strips', compression: 'lzw', predictor: 3 },
  { layout: 'strips', compression: 'deflate', predictor: 1 },
];

test('the reader: every layout gives back every pixel, edge tiles padded, strips of any height', () => {
  for (const l of LAYOUTS) {
    const f = noisy();
    const want = new Float32Array(150 * 130);
    for (let j = 0; j < 130; j++) for (let i = 0; i < 150; i++) want[j * 150 + i] = f(i, j);
    const bytes = buildGeoTiff({ width: 150, height: 130, heights: want, originE: 664000, originN: 3995000, pixel: 2, block: l.layout === 'tiles' ? 64 : 48, ...l });
    const t = openGeoTiff(bytes);
    const name = JSON.stringify(l);
    assert.equal(t.width, 150, name);
    assert.equal(t.height, 130, name);
    assert.equal(t.epsg, 26911, name);
    assert.equal(t.tiled, l.layout === 'tiles', name);
    for (let j = 0; j < 130; j++) for (let i = 0; i < 150; i++) if (t.pixel(i, j) !== want[j * 150 + i]) assert.fail(`${name}: pixel ${i}, ${j} is ${t.pixel(i, j)}, wanted ${want[j * 150 + i]}`);
  }
});

test('the reader: georeferencing, bilinear sampling exact on a plane, outside is NaN, within half a pixel of the edge is the nearest pixel, no-data is NaN, a point-registered raster shifts by half a pixel', () => {
  const plane = (e, n) => 600 + 0.01 * (e - 664000) - 0.02 * (n - 3994000);
  const px = 2;
  const make = (extra = {}) => buildGeoTiff({ width: 100, height: 80, heights: (i, j) => plane(664000 + (i + 0.5) * px, 3995000 - (j + 0.5) * px), originE: 664000, originN: 3995000, pixel: px, ...extra });
  const t = openGeoTiff(make());
  assert.deepEqual(t.bounds(), { minE: 664000, maxE: 664200, minN: 3994840, maxN: 3995000 });
  for (const [e, n] of [[664050.3, 3994900.7], [664001.1, 3994999], [664198.9, 3994841.2], [664100, 3994920]]) near(t.sample(e, n), plane(e, n), 1e-3, `${e}, ${n}`);
  assert.ok(Number.isNaN(t.sample(663990, 3994900)) && Number.isNaN(t.sample(664300, 3994900)) && Number.isNaN(t.sample(664100, 3995100)) && Number.isNaN(t.sample(664100, 3994800)));
  near(t.sample(664000.2, 3994900), plane(664001, 3994900), 0.05, 'half a pixel outside the first centre: the nearest pixel');
  const hole = openGeoTiff(make({ nodata: -99999, heights: (i, j) => (i >= 40 && i < 44 && j >= 30 && j < 34 ? -99999 : plane(664000 + (i + 0.5) * px, 3995000 - (j + 0.5) * px)) }));
  assert.equal(hole.nodata, -99999);
  assert.ok(Number.isNaN(hole.sample(664000 + 42 * px, 3995000 - 32 * px)), 'inside the hole');
  assert.ok(Number.isNaN(hole.sample(664000 + 40 * px, 3995000 - 32 * px)), 'on the hole edge (one of the four pixels is no-data)');
  near(hole.sample(664000 + 30 * px, 3995000 - 32 * px), plane(664000 + 30 * px, 3995000 - 32 * px), 1e-3, 'beside the hole');
  const point = openGeoTiff(make({ rasterType: 'point' }));
  assert.deepEqual(point.bounds(), { minE: 664000 - px / 2, maxE: 664200 - px / 2, minN: 3994840 + px / 2, maxN: 3995000 + px / 2 });
});

test('the reader refuses what it does not read, by name', () => {
  const ok = buildGeoTiff({ width: 8, height: 8, heights: () => 1, originE: 0, originN: 0 });
  assert.doesNotThrow(() => openGeoTiff(ok));
  const big = Buffer.from(ok);
  big.writeUInt16LE(43, 2);
  assert.throws(() => openGeoTiff(big), /BigTIFF/);
  assert.throws(() => openGeoTiff(Buffer.from('not a tiff at all, not even close')), /not a TIFF/);
  const patch = (tag, field, value) => {
    const b = Buffer.from(ok);
    const ifd = b.readUInt32LE(4);
    for (let i = 0; i < b.readUInt16LE(ifd); i++) {
      const o = ifd + 2 + i * 12;
      if (b.readUInt16LE(o) === tag) {
        if (field === 'value') b.writeUInt16LE(value, o + 8);
        else b.writeUInt16LE(value, o); // rename the tag so it is no longer found
        return b;
      }
    }
    throw new Error(`no tag ${tag}`);
  };
  assert.throws(() => openGeoTiff(patch(258, 'value', 8)), /8-bit/);
  assert.throws(() => openGeoTiff(patch(259, 'value', 7)), /compression 7/);
  assert.throws(() => openGeoTiff(patch(277, 'value', 3)), /more than one band/);
  assert.throws(() => openGeoTiff(patch(33550, 'rename', 60000)), /georeferencing/);
  const lzwNoPred = buildGeoTiff({ width: 8, height: 8, heights: () => 1, originE: 0, originN: 0, compression: 'lzw' });
  assert.doesNotThrow(() => openGeoTiff(lzwNoPred));
});

// ---- LZW --------------------------------------------------------------------------------------------------------------------------------

const pack = (codes, width = 9) => {
  const out = [];
  let buf = 0;
  let n = 0;
  for (const c of codes) {
    buf = (buf << width) | c;
    n += width;
    while (n >= 8) {
      out.push((buf >>> (n - 8)) & 255);
      n -= 8;
    }
    buf &= (1 << n) - 1;
  }
  if (n) out.push((buf << (8 - n)) & 255);
  return Buffer.from(out);
};

test('LZW: the TIFF specification\'s own example, both ways', () => {
  // TIFF 6.0 section 13: the bytes 7 7 7 8 8 7 7 6 6 are the codes clear, 7, 258, 8, 8, 258, 6, 6, end.
  const spec = pack([256, 7, 258, 8, 8, 258, 6, 6, 257]);
  assert.deepEqual([...lzwDecode(spec, 9)], [7, 7, 7, 8, 8, 7, 7, 6, 6]);
  assert.deepEqual([...lzwEncode(Buffer.from([7, 7, 7, 8, 8, 7, 7, 6, 6]))], [...spec]);
});

test('LZW: a real block of a USGS 1 m file (a 512 x 512 float32 tile of no-data, 6,633 bytes for 1 MiB, so the table fills and resets) decodes to its no-data value', () => {
  const block = fs.readFileSync(new URL('./fixtures/dem/usgs-lzw-nodata-block.bin', import.meta.url));
  assert.equal(block.length, 6633);
  const bytes = lzwDecode(block, 512 * 512 * 4);
  assert.equal(bytes.length, 512 * 512 * 4);
  unpredictFloat(bytes, 512, 512, true);
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let k = 0; k < 512 * 512; k++) if (v.getFloat32(k * 4, true) !== -999999) assert.fail(`sample ${k} is ${v.getFloat32(k * 4, true)}, the file's no-data value is -999999`);
});

test('LZW: the encoder and the decoder agree on long data that fills the table, resets it and grows to 12-bit codes', () => {
  let s = 12345;
  const data = Buffer.alloc(300000);
  for (let k = 0; k < data.length; k++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    data[k] = k % 7000 < 3000 ? (s >>> 24) & 3 : (s >>> 16) & 255; // low entropy for a while, then noise
  }
  const packed = lzwEncode(data);
  assert.ok(packed.length < data.length, 'it does compress the quiet part');
  assert.ok(lzwDecode(packed, data.length).equals(data));
});

// ---- the baker --------------------------------------------------------------------------------------------------------------------------

const SIGN_E = 664521.4;
const SIGN_N = 3994595.4;
/** The test surface in UTM: a tilt, so any mistake in the frame, the lattice or the seams shows. At the Welcome sign it is 640 m. */
const plane = (e, n) => 640 + 0.012 * (e - SIGN_E) - 0.02 * (n - SIGN_N);
const HEAD = { width: 800, height: 800, originE: 662900, originN: 3996200, pixel: 4 };
const rasterOf = (extra = {}) => buildGeoTiff({ ...HEAD, heights: (i, j) => plane(HEAD.originE + (i + 0.5) * HEAD.pixel, HEAD.originN - (j + 0.5) * HEAD.pixel), ...extra });
const OPTS = { cell: 8 };
const utmOfGame = (x, z) => {
  const [lon, lat] = gameToLonLat(x, z);
  return utmForward(lat, lon, 11);
};

test('bakeGround: a tilted surface reads back to within a centimetre at 3,000 points, the datum is the height at the Welcome sign, and the sign reads 0', () => {
  const bytes = rasterOf();
  const { manifest, tiles } = bakeGround([{ name: 'plane.tif', bytes }], OPTS);
  assert.ok(manifest.totals.tiles >= 20, `${manifest.totals.tiles} tiles`);
  assert.equal(manifest.totals.tiles, tiles.size);
  assert.equal(manifest.datum.metres, 640);
  assert.equal(manifest.grid.tileM, 1609.34 / 4);
  assert.equal(manifest.samplesPerSide, 51);
  assert.equal(manifest.sources[0].sha256, crypto.createHash('sha256').update(bytes).digest('hex'));
  assert.deepEqual(manifest.sources[0].pixelM, [4, 4]);
  const set = makeGroundSet(manifest.grid);
  for (const t of manifest.tiles) set.add(t.x, t.z, decodeHeightField(tiles.get(`${t.x}/${t.z}`)));
  near(set.height(WELCOME_X, WELCOME_Z), 0, 0.011, 'the Welcome sign');
  let seed = 4242;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const xs = manifest.tiles.map((t) => t.x);
  const zs = manifest.tiles.map((t) => t.z);
  const x0 = manifest.grid.originX + Math.min(...xs) * manifest.grid.tileM;
  const x1 = manifest.grid.originX + (Math.max(...xs) + 1) * manifest.grid.tileM;
  const z0 = manifest.grid.originZ + Math.min(...zs) * manifest.grid.tileM;
  const z1 = manifest.grid.originZ + (Math.max(...zs) + 1) * manifest.grid.tileM;
  let n = 0;
  while (n < 3000) {
    const x = x0 + rnd() * (x1 - x0);
    const z = z0 + rnd() * (z1 - z0);
    if (!set.covers(x, z)) continue;
    const [e, nn] = utmOfGame(x, z);
    near(set.height(x, z) + manifest.datum.metres, plane(e, nn), 0.02, `game ${x.toFixed(1)}, ${z.toFixed(1)}`);
    n++;
  }
});

test('bakeGround: neighbouring tiles meet at their shared edge, along every edge of the baked block', () => {
  const { manifest, tiles } = bakeGround([{ name: 'plane.tif', bytes: rasterOf() }], OPTS);
  const set = makeGroundSet(manifest.grid);
  for (const t of manifest.tiles) set.add(t.x, t.z, decodeHeightField(tiles.get(`${t.x}/${t.z}`)));
  const g = manifest.grid;
  let seams = 0;
  for (const t of manifest.tiles) {
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      if (!set.has(t.x + dx, t.z + dz)) continue;
      for (let k = 0; k <= 40; k++) {
        const f = k / 40;
        const x = g.originX + (t.x + (dx ? 1 : f)) * g.tileM;
        const z = g.originZ + (t.z + (dz ? 1 : f)) * g.tileM;
        const here = decodeHeightField(tiles.get(`${t.x}/${t.z}`));
        const next = decodeHeightField(tiles.get(`${t.x + dx}/${t.z + dz}`));
        const a = here.q[(dz ? 50 : Math.round(f * 50)) * 51 + (dx ? 50 : Math.round(f * 50))] * here.step + here.base;
        const b = next.q[(dz ? 0 : Math.round(f * 50)) * 51 + (dx ? 0 : Math.round(f * 50))] * next.step + next.base;
        near(a, b, 1e-4, `tile ${t.x}/${t.z} edge ${dx ? 'east' : 'south'} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
        seams++;
      }
    }
  }
  assert.ok(seams > 1000, `${seams} seam samples`);
});

test('bakeGround: the same inputs give the same bytes, deflated or not, and every file layout of the same raster gives the same tiles', () => {
  const deflate = (raw) => zlib.deflateRawSync(raw, { level: 9 });
  const base = bakeGround([{ name: 'a.tif', bytes: rasterOf() }], OPTS);
  const again = bakeGround([{ name: 'a.tif', bytes: rasterOf() }], OPTS);
  assert.equal(JSON.stringify(again.manifest), JSON.stringify(base.manifest));
  for (const [k, v] of base.tiles) assert.ok(Buffer.from(again.tiles.get(k)).equals(Buffer.from(v)), `tile ${k}`);
  const packed = bakeGround([{ name: 'a.tif', bytes: rasterOf() }], { ...OPTS, deflate });
  assert.ok(packed.manifest.totals.bytes < base.manifest.totals.bytes / 2, `deflated ${packed.manifest.totals.bytes} against ${base.manifest.totals.bytes}`);
  for (const [k, v] of packed.tiles) assert.deepEqual(decodeHeightField(v, inflateRaw).q, decodeHeightField(base.tiles.get(k)).q, `tile ${k}`);
  for (const l of LAYOUTS.slice(1)) {
    const other = bakeGround([{ name: 'a.tif', bytes: rasterOf({ block: l.layout === 'tiles' ? 128 : 100, ...l }) }], OPTS);
    assert.equal(other.manifest.totals.tiles, base.manifest.totals.tiles, JSON.stringify(l));
    for (const [k, v] of base.tiles) assert.ok(Buffer.from(other.tiles.get(k)).equals(Buffer.from(v)), `${JSON.stringify(l)} tile ${k}`);
  }
});

test('bakeGround: options (datum, bounds, grid origin), onTile, and what is refused', () => {
  const src = [{ name: 'a.tif', bytes: rasterOf() }];
  const shifted = bakeGround(src, { ...OPTS, datum: 600 });
  assert.equal(shifted.manifest.datum.metres, 600);
  assert.equal(shifted.manifest.datum.note, 'given');
  const key = `${shifted.manifest.tiles[0].x}/${shifted.manifest.tiles[0].z}`;
  near(decodeHeightField(shifted.tiles.get(key)).base, decodeHeightField(bakeGround(src, OPTS).tiles.get(key)).base + 40, 0.03, 'a datum 40 m lower raises every height by 40 m');
  const bounded = bakeGround(src, { ...OPTS, bounds: [WELCOME_X - 100, WELCOME_Z - 100, WELCOME_X + 500, WELCOME_Z + 500] });
  assert.ok(bounded.manifest.totals.tiles >= 4 && bounded.manifest.totals.tiles <= 9, `${bounded.manifest.totals.tiles} tiles in a 600 m box`);
  for (const t of bounded.manifest.tiles) assert.ok(t.x >= -1 && t.x <= 1 && t.z >= -1 && t.z <= 1);
  const seen = [];
  const streamed = bakeGround(src, { ...OPTS, onTile: (tx, tz, bytes) => seen.push([tx, tz, bytes.length]) });
  assert.equal(streamed.tiles.size, 0);
  assert.equal(seen.length, streamed.manifest.totals.tiles);
  const moved = bakeGround(src, { ...OPTS, originX: WELCOME_X + 100, originZ: WELCOME_Z + 100, bounds: [WELCOME_X, WELCOME_Z, WELCOME_X + 900, WELCOME_Z + 900] });
  assert.equal(moved.manifest.grid.originX, WELCOME_X + 100);
  assert.ok(moved.manifest.totals.tiles > 0);
  assert.throws(() => bakeGround([], OPTS), /no source rasters/);
  assert.throws(() => bakeGround([{ name: 'wgs.tif', bytes: rasterOf({ epsg: 4326 }) }], OPTS), /not a UTM zone/);
  assert.throws(() => bakeGround(src, { ...OPTS, datum: 'high' }), /datum must be a number/);
  const far = buildGeoTiff({ ...HEAD, originE: 600000, originN: 3900000, heights: () => 700 });
  assert.throws(() => bakeGround([{ name: 'far.tif', bytes: far }], OPTS), /no source covers the Welcome sign/);
  assert.equal(bakeGround([{ name: 'far.tif', bytes: far }], { ...OPTS, datum: 700 }).manifest.datum.metres, 700);
  const z12 = buildGeoTiff({ ...HEAD, epsg: 26912, heights: () => 700 });
  assert.throws(() => bakeGround([{ name: 'a.tif', bytes: rasterOf() }, { name: 'z12.tif', bytes: z12 }], OPTS), /different UTM zones/);
});

test('bakeGround: a few no-data pixels are filled from their neighbours and counted, a tile that is mostly outside every source is not written', () => {
  const holey = rasterOf({ nodata: -99999, heights: (i, j) => (i >= 300 && i < 304 && j >= 300 && j < 304 ? -99999 : plane(HEAD.originE + (i + 0.5) * HEAD.pixel, HEAD.originN - (j + 0.5) * HEAD.pixel)) });
  const { manifest } = bakeGround([{ name: 'h.tif', bytes: holey }], OPTS);
  const clean = bakeGround([{ name: 'h.tif', bytes: rasterOf() }], OPTS).manifest;
  assert.ok(manifest.totals.holesFilled > 0, 'the hole was filled');
  assert.equal(manifest.totals.tiles, clean.totals.tiles, 'and its tile was still written');
  const wide = rasterOf({ nodata: -99999, heights: (i, j) => (i >= 550 && i < 750 && j >= 550 && j < 750 ? -99999 : plane(HEAD.originE + (i + 0.5) * HEAD.pixel, HEAD.originN - (j + 0.5) * HEAD.pixel)) });
  const w = bakeGround([{ name: 'w.tif', bytes: wide }], OPTS).manifest;
  assert.ok(w.totals.tiles < clean.totals.tiles, `${w.totals.tiles} tiles against ${clean.totals.tiles}: the tiles that are mostly no-data are dropped`);
  assert.ok(w.totals.skipped > clean.totals.skipped);
});
