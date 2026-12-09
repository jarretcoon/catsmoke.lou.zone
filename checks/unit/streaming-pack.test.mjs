// The pack format (streaming PR 5 prep): src/streaming/pack.ts. Plain node --test, no browser.
// What it proves: the tile registry survives index.bin exactly (every row, the grid, the same bytes again), an index that is not exactly an
// index is refused by name; a tile blob decodes to what was written to within the size of one quantising step and is a fixed point (writing
// what was read gives the same bytes); a dense tile (400 buildings, 120 roads) is the 4.7 KB the plan budgets; anything that does not fit
// its field (a building outside the tile, a 400 m tower, a blob past the row's 16-bit length) is refused instead of wrapped round; a blob
// cut short, with a byte too many, of another format or with meta that is not an object is refused; a range sliced out of a pack file as a
// view (byteOffset not 0, what a range fetch gives) decodes the same as a copy; and the rows' offsets and lengths address the right blobs.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as P from '../../src/streaming/pack.ts';
import * as W from '../../src/streaming/rows.ts';
import * as T from '../../src/streaming/tiles.ts';

const grid = T.makeGrid(402.3, { levels: 4, ratio: 4, originX: -1500.5, originZ: 250 });
const SIZE = T.tileSize(grid, 0);

let seed = 11;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const within = (half) => (rnd() * 2 - 1) * half;

function content(nb, nr, meta) {
  const buildings = [];
  const roads = [];
  for (let i = 0; i < nb; i++) buildings.push(within(SIZE / 2), within(SIZE / 2), 1 + ((rnd() * 120) | 0) * 0.5, 1 + ((rnd() * 120) | 0) * 0.5, 3 + rnd() * 300, (rnd() * 256) | 0);
  for (let i = 0; i < nr; i++) roads.push(within(SIZE / 2), within(SIZE / 2), within(SIZE / 2), within(SIZE / 2), 3 + rnd() * 30);
  return { meta, buildings, roads };
}
const row = (x, z, o = {}) => ({ level: 0, x, z, version: 3, kind: W.ROW_GENERATED, buildings: 400, roads: 120, heightM: 33.3, packOffset: 0, packLength: 100, ...o });
const same = (a, b) => assert.deepEqual(Array.from(a), Array.from(b));

test('the index: 2,000 rows, every row, the grid and the same bytes again', () => {
  const list = [];
  for (let i = 0; i < 2000; i++) {
    list.push(row(((rnd() * 60000) | 0) - 30000, ((rnd() * 60000) | 0) - 30000, { level: (rnd() * 4) | 0, version: (rnd() * 65536) | 0, kind: (rnd() * 3) | 0, buildings: (rnd() * 65536) | 0, roads: (rnd() * 65536) | 0, heightM: ((rnd() * 65535) | 0) / 10, packOffset: (rnd() * 4294967296) >>> 0, packLength: (rnd() * 65536) | 0 }));
  }
  const keyed = new Map(list.map((r) => [`${r.level}/${r.x}/${r.z}`, r]));
  const rows = W.packRows(grid, [...keyed.values()]);
  const bytes = P.encodeIndex(rows);
  assert.equal(bytes.length, P.INDEX_HEADER_BYTES + rows.count * W.ROW_BYTES);
  const back = P.decodeIndex(bytes);
  assert.deepEqual({ ...back.grid }, { ...grid });
  assert.equal(back.count, rows.count);
  rows.forEach((r, i) => assert.deepEqual({ ...back.row(i) }, { ...r }));
  assert.deepEqual(P.encodeIndex(back), bytes);
  assert.deepEqual(back.extent, rows.extent);
});

test('the index: every height the column can hold comes back (a tenth of a metre is not a whole number of floats)', () => {
  const list = [];
  for (let k = 0; k <= 65535; k++) list.push(row((k & 255) - 128, (k >> 8) - 128, { heightM: k / 10 }));
  const rows = W.packRows(grid, list);
  const back = P.decodeIndex(P.encodeIndex(rows));
  let wrong = 0;
  rows.forEach((r, i) => {
    if (back.row(i).heightM !== r.heightM) wrong++;
  });
  assert.equal(rows.count, 65536);
  assert.equal(wrong, 0);
});

test('the index: an empty registry is a header and nothing else', () => {
  const bytes = P.encodeIndex(W.packRows(grid, []));
  assert.equal(bytes.length, 48);
  assert.equal(P.decodeIndex(bytes).count, 0);
});

test('the index: a file that is not exactly an index is refused, by name', () => {
  const good = P.encodeIndex(W.packRows(grid, [row(0, 0), row(1, 0), row(2, 0)]));
  const mut = (f) => {
    const b = good.slice();
    f(new DataView(b.buffer), b);
    return b;
  };
  assert.throws(() => P.decodeIndex(good.subarray(0, 20)), /shorter than its header/);
  assert.throws(() => P.decodeIndex(mut((dv) => dv.setUint32(0, 0x12345678, true))), /magic/);
  assert.throws(() => P.decodeIndex(mut((dv) => dv.setUint16(4, 2, true))), /format 2/);
  assert.throws(() => P.decodeIndex(good.subarray(0, good.length - 1)), /says 3 rows/);
  assert.throws(() => P.decodeIndex(mut((dv) => dv.setUint32(8, 4, true))), /says 4 rows/);
  assert.throws(() => P.decodeIndex(new Uint8Array([...good, 0])), /says 3 rows/);
  assert.throws(() => P.decodeIndex(mut((dv) => dv.setFloat64(16, 0, true))), /bad grid/);
  assert.throws(() => P.decodeIndex(mut((dv) => dv.setFloat64(24, 1, true))), /bad grid/);
  assert.throws(() => P.decodeIndex(mut((dv) => dv.setUint8(6, 0))), /bad grid/);
  assert.throws(() => P.decodeIndex(mut((dv) => dv.setFloat64(32, NaN, true))), /bad grid/);
  assert.throws(() => P.decodeIndex(mut((dv) => dv.setUint8(48 + 1, 9))), /kind/); // a row's kind past 2
  assert.throws(() => P.decodeIndex('not bytes'), /shorter than its header/);
});

test('a tile: decodes to what was written within one quantising step, and writing it again gives the same bytes', () => {
  const c = content(400, 120, { zones: [{ name: 'Test Flats', minX: -100, maxX: 100, minZ: -100, maxZ: 100 }], stops: [{ id: 's1', name: 'Stop', kind: 'bus', x: 5, z: -7 }] });
  const bytes = P.encodeTile(c, SIZE);
  const meta = JSON.stringify(c.meta);
  assert.equal(bytes.length, P.TILE_HEADER_BYTES + new TextEncoder().encode(meta).length + 400 * 9 + 120 * 9);
  const t = P.decodeTile(bytes, SIZE);
  assert.equal(t.buildingCount, 400);
  assert.equal(t.roadCount, 120);
  assert.deepEqual(t.meta, c.meta);
  const step = SIZE / 65535;
  for (let i = 0; i < 400; i++) {
    const a = i * P.BUILDING_STRIDE;
    assert.ok(Math.abs(t.buildings[a] - c.buildings[a]) <= step / 2 + 1e-3, 'x');
    assert.ok(Math.abs(t.buildings[a + 1] - c.buildings[a + 1]) <= step / 2 + 1e-3, 'z');
    assert.ok(Math.abs(t.buildings[a + 2] - c.buildings[a + 2]) <= 0.25 + 1e-6, 'w');
    assert.ok(Math.abs(t.buildings[a + 3] - c.buildings[a + 3]) <= 0.25 + 1e-6, 'd');
    assert.ok(Math.abs(t.buildings[a + 4] - c.buildings[a + 4]) <= 0.75 + 1e-6, 'height');
    assert.equal(t.buildings[a + 5], c.buildings[a + 5]);
  }
  for (let i = 0; i < 120; i++) {
    const a = i * P.ROAD_STRIDE;
    for (let k = 0; k < 4; k++) assert.ok(Math.abs(t.roads[a + k] - c.roads[a + k]) <= step / 2 + 1e-3, 'road end');
    assert.ok(Math.abs(t.roads[a + 4] - c.roads[a + 4]) <= 0.125 + 1e-6, 'road width');
  }
  assert.deepEqual(P.encodeTile({ meta: t.meta, buildings: t.buildings, roads: t.roads }, SIZE), bytes);
});

test('a tile: a dense tile is the 4.7 KB the plan budgets, a light one about 0.9 KB', () => {
  assert.equal(P.encodeTile(content(400, 120), SIZE).length, 8 + 400 * 9 + 120 * 9);
  assert.equal(P.encodeTile(content(60, 40), SIZE).length, 8 + 60 * 9 + 40 * 9);
  assert.equal(P.encodeTile(content(0, 0), SIZE).length, 8);
});

test('a tile: the middle of the tile and its edges are exact, the same at any size', () => {
  for (const size of [402.3, 1609.2, 25748.6]) {
    const t = P.decodeTile(P.encodeTile({ buildings: [-size / 2, size / 2, 10, 10, 30, 7, 0, 0, 2, 2, 3, 0], roads: [] }, size), size);
    assert.ok(Math.abs(t.buildings[0] + size / 2) < 1e-3 * (size / 400));
    assert.ok(Math.abs(t.buildings[1] - size / 2) < 1e-3 * (size / 400));
    assert.ok(Math.abs(t.buildings[6]) <= size / 65535 / 2 + 1e-3 * (size / 400));
    assert.equal(t.buildings[5], 7);
  }
});

test('a tile: no meta is null, and decodeTileMeta reads the same meta without the geometry', () => {
  assert.equal(P.decodeTile(P.encodeTile(content(5, 1), SIZE), SIZE).meta, null);
  assert.equal(P.decodeTileMeta(P.encodeTile(content(5, 1), SIZE)), null);
  const meta = { markers: [{ x: 1, z: 2, color: '#fff', label: 'Pump é', shape: 'dot' }] };
  const bytes = P.encodeTile(content(5, 1, meta), SIZE);
  assert.deepEqual(P.decodeTileMeta(bytes), meta);
  assert.deepEqual(P.decodeTile(bytes, SIZE).meta, meta);
  assert.deepEqual(P.decodeTileMeta(bytes.subarray(0, 8 + new TextEncoder().encode(JSON.stringify(meta)).length)), meta, 'the meta part alone is enough');
});

test('a tile: what does not fit its field is refused, not wrapped round', () => {
  const one = (o) => P.encodeTile({ buildings: Object.assign([0, 0, 10, 10, 30, 1], o), roads: [] }, SIZE);
  assert.doesNotThrow(() => one({}));
  assert.throws(() => one({ 0: SIZE / 2 + 5 }), /building's x/);
  assert.throws(() => one({ 1: -SIZE }), /building's z/);
  assert.throws(() => one({ 2: 128 }), /width/);
  assert.throws(() => one({ 3: -1 }), /depth/);
  assert.throws(() => one({ 4: 400 }), /height/);
  assert.throws(() => one({ 4: NaN }), /height/);
  assert.throws(() => one({ 5: 256 }), /tint/);
  assert.throws(() => one({ 5: 1.5 }), /tint/);
  assert.doesNotThrow(() => one({ 4: 382.5, 2: 127.5 }));
  assert.throws(() => P.encodeTile({ buildings: [0, 0, 1, 1, 1], roads: [] }, SIZE), /6 numbers each/);
  assert.throws(() => P.encodeTile({ buildings: [], roads: [0, 0, 1, 1, 70] }, SIZE), /road's width/);
  assert.throws(() => P.encodeTile({ buildings: [], roads: [0, 0, 1, 1] }, SIZE), /5/);
  assert.throws(() => P.encodeTile(content(1, 0), 0), /positive/);
  assert.throws(() => P.encodeTile(content(7300, 0), SIZE), /65535/);
});

test('a tile: a blob that is not exactly one is refused', () => {
  const good = P.encodeTile(content(20, 5, { zones: [{ name: 'A', minX: 0, maxX: 1, minZ: 0, maxZ: 1 }] }), SIZE);
  assert.throws(() => P.decodeTile(good.subarray(0, 4), SIZE), /shorter than its header/);
  assert.throws(() => P.decodeTile(good.subarray(0, good.length - 1), SIZE), /does not match its header/);
  assert.throws(() => P.decodeTile(new Uint8Array([...good, 0]), SIZE), /does not match its header/);
  const fmt = good.slice();
  fmt[0] = 2;
  assert.throws(() => P.decodeTile(fmt, SIZE), /format 2/);
  assert.throws(() => P.decodeTileMeta(fmt), /format 2/);
  const bad = P.encodeTile({ buildings: [], roads: [] }, SIZE);
  const text = (s) => {
    const body = new TextEncoder().encode(s);
    const b = new Uint8Array(8 + body.length);
    b[0] = P.TILE_FORMAT;
    new DataView(b.buffer).setUint16(6, body.length, true);
    b.set(body, 8);
    return b;
  };
  assert.equal(bad.length, 8);
  assert.throws(() => P.decodeTile(text('{not json'), SIZE), /not JSON/);
  assert.throws(() => P.decodeTile(text('[1,2]'), SIZE), /not an object/);
  assert.throws(() => P.decodeTile(text('3'), SIZE), /not an object/);
  assert.throws(() => P.decodeTile(text('null'), SIZE), /not an object/);
  assert.throws(() => P.decodeTileMeta(text('{nope')), /not JSON/);
  assert.throws(() => P.decodeTileMeta(text('[1]')), /not an object/);
  assert.throws(() => P.decodeTileMeta(good.subarray(0, 10)), /shorter than its meta/);
});

test('a range of a pack file, as a view and as a copy, decodes the same; the rows address the right blobs', () => {
  const tiles = [];
  const rowsIn = [];
  let offset = 0;
  const parts = [];
  for (let i = 0; i < 50; i++) {
    const c = content(5 + ((rnd() * 400) | 0), (rnd() * 120) | 0, i % 3 === 0 ? { zones: [{ name: `Zone ${i}`, minX: 0, maxX: 10, minZ: 0, maxZ: 10 }] } : undefined);
    const blob = P.encodeTile(c, SIZE);
    tiles.push({ c, blob });
    parts.push(blob);
    rowsIn.push(row(i % 10, (i / 10) | 0, { buildings: c.buildings.length / 6, roads: c.roads.length / 5, packOffset: offset, packLength: blob.length }));
    offset += blob.length;
  }
  const pack = new Uint8Array(offset);
  let at = 0;
  for (const p of parts) {
    pack.set(p, at);
    at += p.length;
  }
  const rows = P.decodeIndex(P.encodeIndex(W.packRows(grid, rowsIn)));
  for (let i = 0; i < 50; i++) {
    const r = rows.find(T.tileId(0, i % 10, (i / 10) | 0));
    assert.ok(r, `row ${i}`);
    const view = pack.subarray(r.packOffset, r.packOffset + r.packLength);
    const copy = pack.slice(r.packOffset, r.packOffset + r.packLength);
    assert.ok(view.byteOffset > 0 || i === 0);
    assert.deepEqual(view, tiles[i].blob);
    const a = P.decodeTile(view, SIZE);
    const b = P.decodeTile(copy, SIZE);
    assert.equal(a.buildingCount, r.buildings);
    assert.equal(a.roadCount, r.roads);
    same(a.buildings, b.buildings);
    same(a.roads, b.roads);
    assert.deepEqual(a.meta, b.meta);
  }
});

test('the same content gives the same bytes every time (meta keys keep the order they were given)', () => {
  const c = content(30, 10, { stops: [{ id: 'a', name: 'A', kind: 'bus', x: 1, z: 2 }], zones: [] });
  assert.deepEqual(P.encodeTile(c, SIZE), P.encodeTile(c, SIZE));
  assert.deepEqual(P.encodeIndex(W.packRows(grid, [row(1, 2), row(0, 0)])), P.encodeIndex(W.packRows(grid, [row(0, 0), row(1, 2)])), 'the order rows come in does not matter');
});

// ---- a map tile ----------------------------------------------------------------------------------------------------------------------

const KINDS = ['road', 'building', 'water', 'plaza', 'park'];
const PALETTE = ['#c8c8c8', '#9a9aa8', '#3a6ea5', '#d8c9a0', '#5a8f4a'];
function mapTile(nf, nm, o = {}) {
  const features = [];
  const markers = [];
  for (let i = 0; i < nf; i++) {
    const k = (rnd() * 5) | 0;
    features.push({ kind: KINDS[k], x: within(40000), z: within(40000), w: 3 + rnd() * 900, d: 3 + rnd() * 900, color: PALETTE[(rnd() * 5) | 0], ...(i % 7 === 0 ? { label: `Place ${i % 21}` } : {}) });
  }
  for (let i = 0; i < nm; i++) markers.push({ x: within(40000), z: within(40000), color: PALETTE[i % 5], ...(i % 2 ? { size: 3 + (i % 5) } : {}), ...(i % 3 === 0 ? { shape: ['dot', 'square', 'diamond'][i % 9 % 3] } : {}), ...(i % 4 === 0 ? { glyph: '★' } : {}) });
  return { features, markers, ...o };
}
const f32 = (v) => Math.fround(v);
const roundedMap = (t) => ({
  features: t.features.map((f) => ({ ...f, x: f32(f.x), z: f32(f.z), w: f32(f.w), d: f32(f.d) })),
  markers: t.markers.map((m) => ({ ...m, x: f32(m.x), z: f32(m.z), ...(m.size === undefined ? {} : { size: f32(m.size) }) })),
});

test('a map tile: every shape and marker comes back (positions as float32), and writing it again gives the same bytes', () => {
  const t = mapTile(520, 40);
  const bytes = P.encodeMapTile(t);
  const back = P.decodeMapTile(bytes);
  assert.deepEqual(back, roundedMap(t));
  assert.deepEqual(P.encodeMapTile(back), bytes);
  assert.deepEqual(P.encodeMapTile(t), bytes, 'the same tile gives the same bytes');
});

test('a map tile: a dense tile is about 11 KB, and each text is kept once', () => {
  const t = mapTile(520, 0);
  const texts = new Set();
  for (const f of t.features) {
    texts.add(f.color);
    if (f.label) texts.add(f.label);
  }
  let table = 0;
  for (const s of texts) table += 2 + new TextEncoder().encode(s).length;
  assert.equal(P.encodeMapTile(t).length, P.MAP_HEADER_BYTES + table + 520 * P.MAP_FEATURE_BYTES);
  assert.ok(P.encodeMapTile(t).length < 12000);
  assert.equal(P.encodeMapTile({}).length, P.MAP_HEADER_BYTES, 'no shapes and no markers is a header');
  assert.deepEqual(P.decodeMapTile(P.encodeMapTile({})), { features: [], markers: [] });
});

test('a map tile: texts with accents and symbols survive, an empty label is no label', () => {
  const t = { features: [{ kind: 'building', x: 1, z: 2, w: 3, d: 4, color: '#fff', label: 'Café Ñ ★' }, { kind: 'park', x: 1, z: 2, w: 3, d: 4, color: '#fff', label: '' }], markers: [{ x: 5, z: 6, color: '#000', glyph: '🐱' }] };
  const back = P.decodeMapTile(P.encodeMapTile(t));
  assert.equal(back.features[0].label, 'Café Ñ ★');
  assert.equal('label' in back.features[1], false);
  assert.equal(back.markers[0].glyph, '🐱');
  assert.equal('shape' in back.markers[0], false);
  assert.equal('size' in back.markers[0], false);
});

test('a map tile: a shape that is not a shape is refused', () => {
  const ok = { kind: 'road', x: 1, z: 2, w: 3, d: 4, color: '#fff' };
  assert.doesNotThrow(() => P.encodeMapTile({ features: [ok] }));
  assert.throws(() => P.encodeMapTile({ features: [{ ...ok, kind: 'tower' }] }), /kind tower/);
  assert.throws(() => P.encodeMapTile({ features: [{ ...ok, x: NaN }] }), /x is not a number/);
  assert.throws(() => P.encodeMapTile({ features: [{ ...ok, w: Infinity }] }), /width is not a number/);
  assert.throws(() => P.encodeMapTile({ features: [{ ...ok, d: undefined }] }), /depth is not a number/);
  assert.throws(() => P.encodeMapTile({ markers: [{ x: 1, z: 2, color: '#fff', shape: 'star' }] }), /shape star/);
  assert.throws(() => P.encodeMapTile({ markers: [{ x: 1, z: NaN, color: '#fff' }] }), /z is not a number/);
  assert.throws(() => P.encodeMapTile({ markers: [{ x: 1, z: 2, color: '#fff', size: Infinity }] }), /size is not a number/);
  assert.throws(() => P.encodeMapTile({ features: [{ ...ok, label: 'x'.repeat(70000) }] }), /longer than 65,535/);
});

test('a map tile: bytes that are not exactly one are refused', () => {
  const good = P.encodeMapTile(mapTile(30, 5));
  assert.throws(() => P.decodeMapTile(good.subarray(0, 5)), /shorter than its header/);
  assert.throws(() => P.decodeMapTile(good.subarray(0, good.length - 1)), /does not match its header/);
  assert.throws(() => P.decodeMapTile(new Uint8Array([...good, 0])), /does not match its header/);
  const fmt = good.slice();
  fmt[0] = 7;
  assert.throws(() => P.decodeMapTile(fmt), /format 7/);
  const cut = good.slice(0, P.MAP_HEADER_BYTES + 1);
  assert.throws(() => P.decodeMapTile(cut), /cut inside its texts/);
  const mut = (at, v) => {
    const b = good.slice();
    b[at] = v;
    return b;
  };
  let textsEnd = P.MAP_HEADER_BYTES;
  const dv = new DataView(good.buffer);
  for (let i = 0; i < dv.getUint16(2, true); i++) textsEnd += 2 + dv.getUint16(textsEnd, true);
  assert.throws(() => P.decodeMapTile(mut(textsEnd, 9)), /kind code 9/);
  assert.throws(() => P.decodeMapTile(mut(textsEnd + 1, 0xff)), /points at text/);
  assert.throws(() => P.decodeMapTile(mut(textsEnd + 30 * P.MAP_FEATURE_BYTES, 9)), /shape code 9/);
  const long = good.slice();
  new DataView(long.buffer).setUint16(P.MAP_HEADER_BYTES, 60000, true);
  assert.throws(() => P.decodeMapTile(long), /cut inside its texts/);
  const text = good.slice();
  new DataView(text.buffer).setUint16(P.MAP_HEADER_BYTES, 1, true);
  text[P.MAP_HEADER_BYTES + 2] = 0xff;
  assert.throws(() => P.decodeMapTile(text), /not UTF-8|does not match/);
});

test('a map tile read as a view (a fetched range does not start at 0) is the same as a copy', () => {
  const t = mapTile(50, 8);
  const bytes = P.encodeMapTile(t);
  const wrapped = new Uint8Array(bytes.length + 17);
  wrapped.set(bytes, 17);
  assert.deepEqual(P.decodeMapTile(wrapped.subarray(17)), P.decodeMapTile(bytes));
});
