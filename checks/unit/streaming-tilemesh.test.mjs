// The vertex arrays of a generated tile (src/streaming/tileMesh.ts): the counts the budget is fitted to, faces that point outward, roads that lie flat
// and face up, an index that fits, and the same bytes for the same tile.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as M from '../../src/streaming/tileMesh.ts';
import * as S from '../../src/streaming/synthTile.ts';
import * as B from '../../src/streaming/budget.ts';

const building = (x, z, w, d, h, tint = 0) => [x, z, w, d, h, tint];
const road = (x1, z1, x2, z2, w) => [x1, z1, x2, z2, w];
const flat = (rows) => Float32Array.from(rows.flat());

test('a building is 20 vertices and 30 indices, a road 4 and 6; a dense tile is the probe\'s 8,480 vertices and 315 KB', () => {
  assert.deepEqual(M.tileArrayCounts(1, 0), { vertices: 20, indices: 30 });
  assert.deepEqual(M.tileArrayCounts(0, 1), { vertices: 4, indices: 6 });
  assert.deepEqual(M.tileArrayCounts(400, 120), { vertices: 8480, indices: 12720 });
  assert.deepEqual(M.tileArrayCounts(60, 40), { vertices: 1360, indices: 2040 });
  assert.ok(Math.abs(M.tileArrayBytes(400, 120) / 1024 - B.DENSE_TILE_KB) < 1.5, `${M.tileArrayBytes(400, 120) / 1024} KB against the budget's ${B.DENSE_TILE_KB}`);
  assert.ok(Math.abs(M.tileArrayBytes(60, 40) / 1024 - 50) < 1.5, 'and the light tile 50 KB');
  assert.throws(() => M.tileArrayCounts(-1, 0), /tileMesh/);
  assert.throws(() => M.tileArrayCounts(1.5, 0), /tileMesh/);
});

test('the arrays have the sizes they should and the bytes of a dense tile add up to what tileArrayBytes says', () => {
  const t = S.synthTileContent(3, 4, 402.336);
  const n = S.synthCounts(3, 4);
  const a = M.buildTileArrays(t.buildings, t.roads);
  const c = M.tileArrayCounts(n.buildings, n.roads);
  assert.equal(a.vertices, c.vertices);
  assert.equal(a.indices, c.indices);
  assert.equal(a.position.length, c.vertices * 3);
  assert.equal(a.normal.length, c.vertices * 3);
  assert.equal(a.uv.length, c.vertices * 2);
  assert.equal(a.color.length, c.vertices * 3);
  assert.equal(a.index.length, c.indices);
  assert.equal(a.position.byteLength + a.normal.byteLength + a.uv.byteLength + a.color.byteLength + a.index.byteLength, M.tileArrayBytes(n.buildings, n.roads));
});

test('one building: four walls and a roof where they belong, with the tint and a darker roof', () => {
  const a = M.buildTileArrays(flat([building(10, -20, 8, 6, 30, 255)]), new Float32Array(0));
  assert.equal(a.vertices, 20);
  const p = (v) => [...a.position.subarray(v * 3, v * 3 + 3)];
  assert.deepEqual(p(0), [6, 0, -17], 'the south wall starts at its west foot (x 10 - 4, z -20 + 3)');
  assert.deepEqual(p(2), [14, 30, -17]);
  assert.deepEqual(p(16), [6, 30, -17], 'the roof starts at the south-west corner, at the full height');
  for (let v = 0; v < 20; v++) {
    const [x, y, z] = p(v);
    assert.ok(x >= 6 && x <= 14 && y >= 0 && y <= 30 && z >= -23 && z <= -17, `vertex ${v} is outside the box`);
  }
  assert.deepEqual([...a.normal.subarray(0, 3)], [0, 0, 1], 'south faces +z');
  assert.deepEqual([...a.normal.subarray(12, 15)], [0, 0, -1], 'north faces -z');
  assert.deepEqual([...a.normal.subarray(24, 27)], [1, 0, 0]);
  assert.deepEqual([...a.normal.subarray(36, 39)], [-1, 0, 0]);
  assert.deepEqual([...a.normal.subarray(48, 51)], [0, 1, 0], 'the roof faces up');
  assert.deepEqual([...a.color.subarray(0, 3)], [183, 173, 115], 'the wall is the palette colour of tint 255');
  assert.deepEqual([...a.color.subarray(48, 51)], [143, 133, 75], 'the roof is 40 darker');
  assert.deepEqual([...a.uv.subarray(0, 8)], [0, 0, 2, 0, 2, 30 / 3.5, 0, 30 / 3.5].map(Math.fround), 'a wall 8 m wide and 30 m high repeats the atlas 2 across and 8.57 up');
  assert.deepEqual([...a.uv.subarray(16, 24)], [0, 0, 1.5, 0, 1.5, 30 / 3.5, 0, 30 / 3.5].map(Math.fround), 'the east wall is 6 m deep: 1.5 across');
  assert.deepEqual([...a.index.subarray(0, 6)], [0, 1, 2, 0, 2, 3]);
  assert.deepEqual([...a.index.subarray(24, 30)], [16, 17, 18, 16, 18, 19]);
});

test('every triangle of a tile faces the way its normal says: walls and roofs outward, roads up', () => {
  const t = S.synthTileContent(5, 2, 402.336);
  const a = M.buildTileArrays(t.buildings, t.roads);
  let checked = 0;
  for (let i = 0; i < a.indices; i += 3) {
    const [i0, i1, i2] = [a.index[i], a.index[i + 1], a.index[i + 2]];
    const P = (k) => [a.position[k * 3], a.position[k * 3 + 1], a.position[k * 3 + 2]];
    const [p0, p1, p2] = [P(i0), P(i1), P(i2)];
    const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const w = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const len = Math.hypot(...n);
    assert.ok(len > 0, `triangle ${i / 3} has no area`);
    const stored = [a.normal[i0 * 3], a.normal[i0 * 3 + 1], a.normal[i0 * 3 + 2]];
    const dot = (n[0] * stored[0] + n[1] * stored[1] + n[2] * stored[2]) / len;
    assert.ok(dot > 0.999, `triangle ${i / 3} winds against its normal (${dot})`);
    checked++;
  }
  assert.equal(checked, a.indices / 3);
});

test('roads lie flat just above the ground, as wide as they say, whatever way they run, and a road of no length does not break the arrays', () => {
  const dirs = [road(-50, 10, 50, 10, 8), road(0, -40, 0, 60, 6), road(-30, -30, 40, 50, 10), road(20, 20, -10, -5, 4), road(5, 5, 5, 5, 6)];
  const a = M.buildTileArrays(new Float32Array(0), flat(dirs));
  assert.equal(a.vertices, 20);
  for (let v = 0; v < 20; v++) {
    assert.equal(a.position[v * 3 + 1], Math.fround(0.05), 'a road lies 5 cm above the ground');
    assert.ok(Number.isFinite(a.position[v * 3]) && Number.isFinite(a.position[v * 3 + 2]));
    assert.deepEqual([...a.normal.subarray(v * 3, v * 3 + 3)], [0, 1, 0]);
    assert.deepEqual([...a.color.subarray(v * 3, v * 3 + 3)], [60, 60, 64]);
  }
  // road 0 runs along x at z = 10 and is 8 m wide: its corners are at z 6 and 14
  const zs = [0, 1, 2, 3].map((v) => a.position[v * 3 + 2]).sort((p, q) => p - q);
  assert.deepEqual(zs, [6, 6, 14, 14]);
  // road 1 runs along z at x = 0, 6 m wide: x from -3 to 3
  const xs = [4, 5, 6, 7].map((v) => a.position[v * 3]).sort((p, q) => p - q);
  assert.deepEqual(xs, [-3, -3, 3, 3]);
});

test('the index is 16 bit up to 65,535 vertices and 32 bit beyond', () => {
  const small = M.buildTileArrays(flat(Array.from({ length: 400 }, (_, i) => building(i, 0, 4, 4, 10))), new Float32Array(0));
  assert.ok(small.index instanceof Uint16Array);
  const exactly = 65535 - (65535 % 20); // 3,276 buildings = 65,520 vertices
  const edge = M.buildTileArrays(flat(Array.from({ length: exactly / 20 }, (_, i) => building(i, 0, 4, 4, 10))), new Float32Array(0));
  assert.equal(edge.vertices, 65520);
  assert.ok(edge.index instanceof Uint16Array);
  const exact = M.buildTileArrays(flat(Array.from({ length: 3276 }, (_, i) => building(i, 0, 4, 4, 10))), flat(Array.from({ length: 4 }, (_, i) => road(i, 0, i + 5, 0, 6))));
  assert.equal(exact.vertices, 65536);
  assert.ok(exact.index instanceof Uint32Array, 'the rule is: 16 bit up to 65,535 vertices, 32 bit from 65,536, as in the device probe');
  assert.equal(M.tileArrayBytes(3276, 4), 65536 * 35 + (3276 * 30 + 24) * 4);
  const big = M.buildTileArrays(flat(Array.from({ length: 3300 }, (_, i) => building(i * 0.01, i * 0.01, 4, 4, 10))), new Float32Array(0));
  assert.equal(big.vertices, 66000);
  assert.ok(big.index instanceof Uint32Array);
  let max = 0;
  for (let i = 0; i < big.indices; i++) if (big.index[i] > max) max = big.index[i];
  assert.equal(max, 65999, 'the last vertex is reached');
  assert.equal(M.tileArrayBytes(3300, 0), 66000 * 35 + 99000 * 4, 'vertices are 35 bytes each (12 + 12 + 8 + 3) and indices 4');
});

test('an empty tile has empty arrays; the same tile gives the same bytes; two tiles side by side do not share anything', () => {
  const e = M.buildTileArrays(new Float32Array(0), new Float32Array(0));
  assert.equal(e.vertices, 0);
  assert.equal(e.position.length + e.index.length, 0);
  const t = S.synthTileContent(9, 9, 402.336);
  const a = M.buildTileArrays(t.buildings, t.roads);
  const b = M.buildTileArrays(t.buildings, t.roads);
  for (const k of ['position', 'normal', 'uv', 'color', 'index']) assert.deepEqual(Buffer.from(a[k].buffer), Buffer.from(b[k].buffer), k);
  assert.notEqual(a.position.buffer, b.position.buffer);
  const input = Float32Array.from(t.buildings);
  M.buildTileArrays(t.buildings, t.roads);
  assert.deepEqual([...t.buildings], [...input], 'the input is not changed');
});

test('the palette: 256 tints, each a warm colour in its range, and a tint past 255 wraps', () => {
  assert.deepEqual(M.tintColor(0), [120, 110, 100]);
  assert.deepEqual(M.tintColor(255), [183, 173, 115]);
  assert.deepEqual(M.tintColor(256), M.tintColor(0));
  const seen = new Set();
  for (let t = 0; t < 256; t++) {
    const [r, g, b] = M.tintColor(t);
    assert.ok(r >= 120 && r <= 183 && g >= 110 && g <= 173 && b >= 100 && b <= 115, `tint ${t}`);
    seen.add(`${r},${g},${b}`);
  }
  assert.equal(seen.size, 256, 'every tint is its own colour');
});
