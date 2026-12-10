// The ground as data (terrain PR 11a): src/streaming/heightField.ts and its hook in src/world/realScale.ts (setGround). Plain node --test, no browser.
// What it proves: a field's bytes read back to exactly the field that was written (raw, and deflated both with node's zlib and with the browser's own
// DecompressionStream); the sampler is bilinear, exact on a plane and clamped at the edge; two neighbouring tiles baked from one surface meet at
// their shared edge (the quantisation is a global lattice); the ground set answers from the tile that holds the point and says flat (0) where none is
// loaded; bad inputs and bad files are refused by name; R.setGround plugs the set into R.y; and the file keeps streaming rule 0.2.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as H from '../../src/streaming/heightField.ts';
import * as R from '../../src/world/realScale.ts';

const deflate = (raw) => zlib.deflateRawSync(raw, { level: 9 });
const inflate = (b) => zlib.inflateRawSync(b);

/** A surface with a trench, in metres: gentle tilt, a ridge, a 11 m deep cut 90 m wide. */
const surface = (x, z) => 20 - 0.0035 * x + 0.0012 * z + 3 * Math.sin(x / 40) - 11 * Math.exp(-(((z - 300) / 45) ** 2));

function bakeTile(tx, tz, { tileM = 402, n = 201, ox = -8, oz = 3644, f = surface } = {}) {
  const cell = tileM / n;
  const w = n + 1;
  const heights = new Float64Array(w * w);
  const x0 = ox + tx * tileM;
  const z0 = oz + tz * tileM;
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) heights[j * w + i] = f(ox + (tx * n + i) * cell, oz + (tz * n + j) * cell);
  return H.makeHeightField({ originX: x0, originZ: z0, cell, width: w, height: w, heights });
}

test('makeHeightField: heights round to whole steps from zero, base is a whole number of steps, and the reading is within a centimetre', () => {
  const heights = [];
  for (let i = 0; i < 40 * 30; i++) heights.push(surface((i % 40) * 2, Math.floor(i / 40) * 2));
  const f = H.makeHeightField({ originX: 100, originZ: -50, cell: 2, width: 40, height: 30, heights });
  assert.ok(Object.isFrozen(f));
  assert.equal(f.step, Math.fround(0.02));
  assert.ok(Math.abs(f.base / f.step - Math.round(f.base / f.step)) < 1e-3, 'base is a whole number of steps');
  for (let k = 0; k < heights.length; k++) assert.ok(Math.abs(H.heightAt(f, k % 40, Math.floor(k / 40)) - heights[k]) <= 0.0101, `sample ${k}`);
});

test('encode and decode give each other back exactly: raw, deflated with zlib, and the header says which', () => {
  const f = bakeTile(2, 3);
  const raw = H.encodeHeightField(f);
  const packed = H.encodeHeightField(f, deflate);
  assert.equal(raw.length, H.HF_HEADER_BYTES + f.width * f.height * 2);
  assert.ok(packed.length < raw.length / 2, `deflate halves it at least (${packed.length} of ${raw.length})`);
  assert.equal(H.readHeader(raw).deflated, false);
  assert.equal(H.readHeader(packed).deflated, true);
  for (const bytes of [raw, packed]) {
    const g = H.decodeHeightField(bytes, inflate);
    assert.deepEqual([g.originX, g.originZ, g.cell, g.width, g.height, g.base, g.step], [f.originX, f.originZ, Math.fround(f.cell), f.width, f.height, f.base, f.step]);
    assert.deepEqual(g.q, f.q);
  }
  assert.deepEqual(H.encodeHeightField(f), raw, 'the same field always gives the same bytes');
  assert.deepEqual(H.encodeHeightField(f, deflate), packed);
  assert.throws(() => H.decodeHeightField(packed), /deflated/);
});

test('readHeightField: the game path inflates with the browser DecompressionStream and gets the same field', async () => {
  const f = bakeTile(-1, 0);
  for (const bytes of [H.encodeHeightField(f), H.encodeHeightField(f, deflate)]) {
    const g = await H.readHeightField(bytes);
    assert.deepEqual(g.q, f.q);
    assert.equal(g.base, f.base);
    assert.equal(g.width, f.width);
  }
});

test('the plane predictor: edges, wrap-around across the 16-bit range and a field of extremes survive the round trip', () => {
  const w = 17;
  const heights = [];
  for (let k = 0; k < w * w; k++) heights.push(((k * 7919) % 2) * 1300 + (k % 5)); // jumps between 0 and 1,300 m: residuals far beyond int16
  const f = H.makeHeightField({ originX: 0, originZ: 0, cell: 1, width: w, height: w, heights });
  const g = H.decodeHeightField(H.encodeHeightField(f));
  assert.deepEqual(g.q, f.q);
});

test('sampleHeightField: exact on the lattice, bilinear between, clamped outside', () => {
  const w = 11;
  const plane = (x, z) => 4 + 0.5 * x - 0.25 * z; // multiples of 0.25: exact in steps of 0.02? no: quantised, so compare to a centimetre
  const heights = [];
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) heights.push(plane(i * 3, j * 3));
  const f = H.makeHeightField({ originX: 1000, originZ: -2000, cell: 3, width: w, height: w, heights });
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) assert.ok(Math.abs(H.sampleHeightField(f, 1000 + i * 3, -2000 + j * 3) - plane(i * 3, j * 3)) < 0.0101);
  for (const [x, z] of [[1001.3, -1998.1], [1014.9, -1985.2], [1029.99, -1970.01]]) assert.ok(Math.abs(H.sampleHeightField(f, x, z) - plane(x - 1000, z + 2000)) < 0.0151, `${x}, ${z}`);
  assert.equal(H.sampleHeightField(f, 0, -5000), H.sampleHeightField(f, 1000, -2000), 'west and north of the lattice: the corner');
  assert.equal(H.sampleHeightField(f, 9999, 9999), H.sampleHeightField(f, 1030, -1970), 'east and south: the far corner');
  assert.equal(H.sampleHeightField(f, NaN, NaN), H.sampleHeightField(f, 1000, -2000), 'NaN reads as the corner, never NaN');
  assert.ok(H.fieldCovers(f, 1000, -2000) && H.fieldCovers(f, 1030, -1970) && !H.fieldCovers(f, 1030.01, -1970) && !H.fieldCovers(f, 999.99, -2000));
});

test('two tiles baked from one surface meet at their shared edge: the last sample of one is the first of the next', () => {
  const a = bakeTile(0, 0);
  const b = bakeTile(1, 0);
  const c = bakeTile(0, 1);
  for (let k = 0; k < a.height; k++) assert.ok(Math.abs(H.heightAt(a, a.width - 1, k) - H.heightAt(b, 0, k)) < 1e-4, `east edge row ${k}`);
  for (let k = 0; k < a.width; k++) assert.ok(Math.abs(H.heightAt(a, k, a.height - 1) - H.heightAt(c, k, 0)) < 1e-4, `south edge column ${k}`);
});

test('makeGroundSet: the tile that holds the point answers, flat 0 where nothing is loaded, a point on an edge reads the next tile, remove forgets', () => {
  const grid = { tileM: 402, originX: -8, originZ: 3644 };
  const set = H.makeGroundSet(grid);
  assert.equal(set.size, 0);
  assert.equal(set.height(0, 3700), 0);
  assert.equal(set.covers(0, 3700), false);
  const t00 = bakeTile(0, 0);
  const t10 = bakeTile(1, 0);
  set.add(0, 0, t00);
  set.add(1, 0, t10);
  assert.equal(set.size, 2);
  assert.ok(set.has(1, 0) && !set.has(0, 1));
  for (const [x, z] of [[0, 3700], [300, 3900], [500, 3800], [790, 4000]]) {
    assert.ok(Math.abs(set.height(x, z) - surface(x, z)) < 0.05, `${x}, ${z}: ${set.height(x, z)} against ${surface(x, z)}`);
    assert.equal(set.covers(x, z), true);
  }
  assert.equal(set.height(-100, 3700), 0, 'west of the loaded tiles: flat');
  assert.equal(set.height(0, 4100), 0, 'south of them: flat');
  const edge = -8 + 402;
  assert.ok(Math.abs(set.height(edge, 3800) - set.height(edge - 1e-9, 3800)) < 1e-4, 'continuous across the shared edge');
  assert.equal(set.remove(1, 0), true);
  assert.equal(set.remove(1, 0), false);
  assert.equal(set.height(500, 3800), 0);
  assert.throws(() => set.add(3, 3, t00), /starts at/);
  assert.throws(() => set.add(0.5, 0, t00), /not a tile/);
  assert.throws(() => H.makeGroundSet({ tileM: 0, originX: 0, originZ: 0 }), /positive size/);
});

test('bad input is refused by name: not finite, too small, wrong length, relief past 65,535 steps; bad files too', () => {
  const ok = { originX: 0, originZ: 0, cell: 2, width: 3, height: 3, heights: new Float64Array(9) };
  assert.doesNotThrow(() => H.makeHeightField(ok));
  assert.throws(() => H.makeHeightField({ ...ok, heights: [0, 0, 0, 0, NaN, 0, 0, 0, 0] }), /not a finite height/);
  assert.throws(() => H.makeHeightField({ ...ok, width: 1, heights: new Float64Array(3) }), /width is a whole number/);
  assert.throws(() => H.makeHeightField({ ...ok, heights: new Float64Array(8) }), /need 9 heights/);
  assert.throws(() => H.makeHeightField({ ...ok, cell: 0 }), /cell needs/);
  assert.throws(() => H.makeHeightField({ ...ok, originX: Infinity }), /origin must be finite/);
  assert.throws(() => H.makeHeightField({ ...ok, heights: [0, 0, 0, 0, 1400, 0, 0, 0, 0] }), /does not fit/);
  const good = H.encodeHeightField(H.makeHeightField(ok));
  assert.throws(() => H.decodeHeightField(good.subarray(0, 20)), /too short/);
  assert.throws(() => H.decodeHeightField(good.subarray(0, good.length - 2)), /payload bytes/);
  const bad = good.slice();
  bad[0] ^= 0xff;
  assert.throws(() => H.decodeHeightField(bad), /bad magic/);
  const v2 = good.slice();
  v2[4] = 2;
  assert.throws(() => H.decodeHeightField(v2), /format 2/);
});

test('R.setGround takes the ground set: R.y follows it, flat where no tile is loaded, flat again after null', () => {
  const set = H.makeGroundSet({ tileM: 402, originX: -8, originZ: 3644 });
  set.add(0, 0, bakeTile(0, 0));
  try {
    R.setGround(set.height);
    assert.ok(Math.abs(R.y(100, 3800) - surface(100, 3800)) < 0.05);
    assert.equal(R.y(-5000, 0), 0);
  } finally {
    R.setGround(null);
  }
  assert.equal(R.y(100, 3800), 0);
});

test('rule 0.2: heightField.ts has no Math.random, no clock, no browser global, no import, only erasable TypeScript', () => {
  const raw = fs.readFileSync(new URL('../../src/streaming/heightField.ts', import.meta.url), 'utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/Math\.random|Date\.now|new Date|performance\.|\bsetTimeout\b|\bsetInterval\b|requestAnimationFrame/.test(code), 'no random, no clock');
  assert.ok(!/\bcatHolder\b|\bwindow\b|\bdocument\b|\blocation\b|\bglobalThis\b|\bnavigator\b/.test(code), 'no player singleton or browser global');
  assert.ok(!/\benum\b|\bnamespace\b|\bdeclare\b/.test(code), 'no enum, namespace or ambient declaration');
  assert.ok(!/constructor\s*\(\s*(private|public|protected|readonly)\b/.test(code), 'no parameter properties');
  assert.ok(!/^\s*import\b|\bimport\s*\(|\brequire\s*\(/m.test(code), 'no import');
});
