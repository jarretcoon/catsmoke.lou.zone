// The three.js side of a generated tile (src/streaming/tileBuild.ts) and the made-up tiles that feed it (src/streaming/synthTile.ts), with the real three.js
// objects and a fake district builder that records what the build asks of it. What it proves: the shared kit (one material, one atlas, given back on dispose);
// the registry entry of a tile (id, bounds, version) and an estimate that is EXACTLY what the build makes; the build is three slices and ends with ONE mesh
// that uses the shared material and nothing else; the geometry is local to the tile; a light tile is the thinned dense one; a corrupt blob fails in the first
// slice and names itself; and the made-up tiles are the same bytes every time and always inside what the pack format accepts.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import * as B from '../../src/streaming/budget.ts';
import * as P from '../../src/streaming/pack.ts';
import * as R from '../../src/streaming/rows.ts';
import * as S from '../../src/streaming/synthTile.ts';
import * as T from '../../src/streaming/tiles.ts';
import * as K from '../../src/streaming/tileBuild.ts';
import * as M from '../../src/streaming/tileMesh.ts';
import * as H from '../../src/streaming/tileShape.ts';

const TILE = 402.336;
const GRID = T.makeGrid(TILE, { originX: 30000, originZ: -30000 });
const SYNTH_ROWS = S.synthRows(6, TILE, 7);
const rowAt = (x, z) => SYNTH_ROWS.find((r) => r.x === x && r.z === z);

/** What the build asks of a DistrictBuilder, recorded. */
function fakeBuilder(id) {
  const geos = [];
  const shared = [];
  const added = [];
  return {
    geos,
    shared,
    added,
    def: { id },
    res: {
      geometry: (g) => (geos.push(g), g),
      shared: (m) => (shared.push(m), m),
    },
    add: (o) => (added.push(o), o),
  };
}
const run = (input, b = fakeBuilder(input.id)) => {
  const steps = [];
  for (const s of input.build(b)) steps.push(s);
  return { b, steps };
};
const kitOf = () => K.createTileKit(new THREE.Texture());

test('the kit is one material with one atlas, made once and given back on dispose', () => {
  const atlas = new THREE.Texture();
  const kit = K.createTileKit(atlas);
  assert.ok(kit.material instanceof THREE.MeshStandardMaterial);
  assert.equal(kit.material.map, atlas);
  assert.equal(kit.material.vertexColors, true);
  assert.equal(kit.material.roughness, 0.9);
  let disposed = 0;
  kit.material.addEventListener('dispose', () => disposed++);
  atlas.addEventListener('dispose', () => disposed++);
  kit.dispose();
  assert.equal(disposed, 2, 'the material and the atlas are both given back');
});

test('the registry entry of a tile: its id, its bounds in the grid, its version, and an estimate of its size', () => {
  const row = rowAt(2, 3);
  const bytes = S.synthTileBytes(GRID, 0, 2, 3, 7);
  const input = K.tileDistrictInput(row, bytes, 'dense', GRID, kitOf());
  assert.equal(input.id, T.tileId(0, 2, 3));
  assert.deepEqual(input.bounds, T.tileBounds(GRID, row));
  assert.equal(input.version, row.version);
  assert.equal(typeof input.build, 'function');
  const n = H.builtCounts(row.buildings, row.roads, 'dense');
  assert.equal(input.estimate.vertices, M.tileArrayCounts(n.buildings, n.roads).vertices);
  assert.equal(input.estimate.canvasMB, 0);
  assert.ok(input.estimate.geometryMB > 0);
});

test('the build is three slices and ends with one mesh on the shared material: no texture, no light, no collider, no second draw', () => {
  const kit = kitOf();
  const row = rowAt(1, 1);
  const input = K.tileDistrictInput(row, S.synthTileBytes(GRID, 0, 1, 1, 7), 'dense', GRID, kit);
  const { b, steps } = run(input);
  assert.deepEqual(steps, ['decode', 'arrays', 'mesh']);
  assert.equal(b.added.length, 1);
  const mesh = b.added[0];
  assert.ok(mesh instanceof THREE.Mesh);
  assert.equal(mesh.name, `tile:${input.id}`);
  assert.equal(mesh.material, kit.material);
  assert.deepEqual(b.shared, [kit.material], 'the material is the builder\'s shared one, so unloading the tile does not dispose it');
  assert.deepEqual(b.geos, [mesh.geometry], 'the geometry is the builder\'s own, disposed with the tile');
  assert.equal(mesh.matrixAutoUpdate, false);
  assert.equal(mesh.frustumCulled, true);
  assert.ok(mesh.geometry.boundingSphere && mesh.geometry.boundingSphere.radius > 0);
});

test('the estimate is exactly what the build makes: vertices, and the geometry\'s bytes', () => {
  for (const [x, z] of [[0, 0], [1, 2], [5, 5], [3, 0]]) {
    const row = rowAt(x, z);
    for (const density of ['dense', 'light']) {
      const input = K.tileDistrictInput(row, S.synthTileBytes(GRID, 0, x, z, 7), density, GRID, kitOf());
      const { b } = run(input);
      const g = b.geos[0];
      assert.equal(g.getAttribute('position').count, input.estimate.vertices, `${x}/${z} ${density}`);
      let bytes = g.index.array.byteLength;
      for (const name of ['position', 'normal', 'uv', 'color']) bytes += g.getAttribute(name).array.byteLength;
      assert.ok(Math.abs(bytes / 1048576 - input.estimate.geometryMB) < 1e-9, `${x}/${z} ${density}: ${bytes / 1048576} MB against the estimate ${input.estimate.geometryMB}`);
    }
  }
});

test('the mesh is the decoded tile at its own size: the same positions as the arrays of an independent decode, and spread over the tile', () => {
  const row = rowAt(3, 3);
  const bytes = S.synthTileBytes(GRID, 0, 3, 3, 7);
  const { b } = run(K.tileDistrictInput(row, bytes, 'dense', GRID, kitOf()));
  const mine = b.geos[0].getAttribute('position').array;
  const t = P.decodeTile(bytes, TILE);
  const theirs = M.buildTileArrays(t.buildings, t.roads).position;
  assert.deepEqual(Buffer.from(mine.buffer), Buffer.from(theirs.buffer));
  let far = 0;
  for (let i = 0; i < mine.length; i += 3) far = Math.max(far, Math.abs(mine[i]), Math.abs(mine[i + 2]));
  assert.ok(far > TILE * 0.4, `the tile reaches ${far} m from its middle (half a tile is ${TILE / 2})`);
});

test('the geometry is local to the tile: every vertex is within half a tile of the middle, roofs and walls above the ground, and the attributes are the probe\'s', () => {
  const row = rowAt(4, 2);
  const { b } = run(K.tileDistrictInput(row, S.synthTileBytes(GRID, 0, 4, 2, 7), 'dense', GRID, kitOf()));
  const g = b.geos[0];
  const pos = g.getAttribute('position');
  assert.equal(pos.itemSize, 3);
  assert.equal(g.getAttribute('normal').itemSize, 3);
  assert.equal(g.getAttribute('uv').itemSize, 2);
  const color = g.getAttribute('color');
  assert.equal(color.itemSize, 3);
  assert.equal(color.normalized, true);
  assert.ok(color.array instanceof Uint8Array);
  let top = 0;
  for (let i = 0; i < pos.count; i++) {
    assert.ok(Math.abs(pos.getX(i)) <= TILE / 2 + 15 && Math.abs(pos.getZ(i)) <= TILE / 2 + 15, `vertex ${i} is ${pos.getX(i)}, ${pos.getZ(i)} from the middle of the tile`);
    assert.ok(pos.getY(i) >= 0);
    top = Math.max(top, pos.getY(i));
  }
  assert.ok(top > 20 && top <= row.heightM + 1e-3, `the tallest vertex is ${top} m; the row says ${row.heightM}`);
});

test('a light tile is the thinned dense one: at most 60 buildings and 40 roads, the same ones every time', () => {
  const row = rowAt(2, 2);
  const bytes = S.synthTileBytes(GRID, 0, 2, 2, 7);
  const dense = run(K.tileDistrictInput(row, bytes, 'dense', GRID, kitOf())).b.geos[0];
  const light = run(K.tileDistrictInput(row, bytes, 'light', GRID, kitOf())).b.geos[0];
  const again = run(K.tileDistrictInput(row, bytes, 'light', GRID, kitOf())).b.geos[0];
  assert.equal(dense.getAttribute('position').count, M.tileArrayCounts(row.buildings, row.roads).vertices);
  const lightN = H.builtCounts(row.buildings, row.roads, 'light');
  assert.ok(lightN.buildings <= H.LIGHT_BUILDINGS && lightN.roads <= H.LIGHT_ROADS);
  assert.equal(light.getAttribute('position').count, M.tileArrayCounts(lightN.buildings, lightN.roads).vertices);
  assert.ok(light.getAttribute('position').count < dense.getAttribute('position').count);
  assert.deepEqual(Buffer.from(light.getAttribute('position').array.buffer), Buffer.from(again.getAttribute('position').array.buffer));
});

test('a corrupt blob fails in the first slice with its own name, and nothing was added or made', () => {
  const row = rowAt(0, 1);
  const good = S.synthTileBytes(GRID, 0, 0, 1, 7);
  for (const [name, bytes] of [['cut short', good.subarray(0, good.length - 3)], ['empty', new Uint8Array(0)], ['one byte too many', Uint8Array.from([...good, 0])]]) {
    const input = K.tileDistrictInput(row, bytes, 'dense', GRID, kitOf());
    const b = fakeBuilder(input.id);
    const it = input.build(b);
    assert.throws(() => it.next(), /pack|tile/i, name);
    assert.equal(b.added.length + b.geos.length + b.shared.length, 0, `${name}: nothing was made`);
  }
});

test('the same tile builds the same bytes on every run', () => {
  const row = rowAt(5, 4);
  const bytes = S.synthTileBytes(GRID, 0, 5, 4, 7);
  const a = run(K.tileDistrictInput(row, bytes, 'dense', GRID, kitOf())).b.geos[0];
  const b = run(K.tileDistrictInput(row, bytes, 'dense', GRID, kitOf())).b.geos[0];
  for (const name of ['position', 'normal', 'uv', 'color']) assert.deepEqual(Buffer.from(a.getAttribute(name).array.buffer), Buffer.from(b.getAttribute(name).array.buffer), name);
  assert.deepEqual(Buffer.from(a.index.array.buffer), Buffer.from(b.index.array.buffer));
});

// ---- the made-up tiles -------------------------------------------------------------------------------------------------------------

test('made-up tiles: the same bytes for the same place and seed, different ones for another place or seed', () => {
  const a = S.synthTileBytes(GRID, 0, 3, 4, 1);
  assert.deepEqual(Buffer.from(a), Buffer.from(S.synthTileBytes(GRID, 0, 3, 4, 1)));
  assert.notDeepEqual(Buffer.from(a), Buffer.from(S.synthTileBytes(GRID, 0, 4, 3, 1)));
  assert.notDeepEqual(Buffer.from(a), Buffer.from(S.synthTileBytes(GRID, 0, 3, 4, 2)));
  assert.deepEqual(S.synthRows(4, TILE, 1), S.synthRows(4, TILE, 1));
  for (const [x, z] of [[3, 5], [4, 4], [3, 3]]) assert.notDeepEqual(Buffer.from(a), Buffer.from(S.synthTileBytes(GRID, 0, x, z, 1)), `tile ${x}/${z} is tile 3/4`);
});

test('made-up tiles: over 1,600 places the counts stay inside 100 to 400 and 40 to 120, and reach both ends', () => {
  let bMin = Infinity;
  let bMax = 0;
  let rMin = Infinity;
  let rMax = 0;
  for (let z = 0; z < 40; z++) {
    for (let x = 0; x < 40; x++) {
      const n = S.synthCounts(x, z, 7);
      bMin = Math.min(bMin, n.buildings);
      bMax = Math.max(bMax, n.buildings);
      rMin = Math.min(rMin, n.roads);
      rMax = Math.max(rMax, n.roads);
    }
  }
  assert.deepEqual([bMin, bMax, rMin, rMax], [100, 400, 40, 120]);
});

test('made-up tiles: 100 to 400 buildings and 40 to 120 roads, and each decodes with exactly the counts its row says', () => {
  let lo = Infinity;
  let hi = 0;
  for (const row of SYNTH_ROWS) {
    assert.ok(row.buildings >= 100 && row.buildings <= 400 && row.roads >= 40 && row.roads <= 120, `${row.x}/${row.z}: ${row.buildings}, ${row.roads}`);
    lo = Math.min(lo, row.buildings);
    hi = Math.max(hi, row.buildings);
    const bytes = S.synthTileBytes(GRID, 0, row.x, row.z, 7);
    assert.equal(bytes.length, row.packLength, `${row.x}/${row.z}: the row's pack length is the blob's`);
    const t = P.decodeTile(bytes, TILE);
    assert.equal(t.buildings.length / P.BUILDING_STRIDE, row.buildings);
    assert.equal(t.roads.length / P.ROAD_STRIDE, row.roads);
  }
  assert.ok(hi - lo > 150, `the counts vary (${lo} to ${hi})`);
});

test('made-up tiles: every building and road is inside the tile, heights are what the row says, and the rows pack and read back', () => {
  const packed = R.packRows(GRID, SYNTH_ROWS);
  assert.equal(packed.count, SYNTH_ROWS.length);
  for (const row of SYNTH_ROWS) {
    const t = P.decodeTile(S.synthTileBytes(GRID, 0, row.x, row.z, 7), TILE);
    let tallest = 0;
    for (let i = 0; i < t.buildings.length; i += P.BUILDING_STRIDE) {
      assert.ok(Math.abs(t.buildings[i]) <= TILE / 2 && Math.abs(t.buildings[i + 1]) <= TILE / 2, `${row.x}/${row.z} building ${i / P.BUILDING_STRIDE} is outside the tile`);
      tallest = Math.max(tallest, t.buildings[i + 4]);
    }
    assert.ok(Math.abs(tallest - row.heightM) < 0.5, `${row.x}/${row.z}: tallest ${tallest} against ${row.heightM}`);
    for (let i = 0; i < t.roads.length; i += P.ROAD_STRIDE) {
      for (const k of [0, 1, 2, 3]) assert.ok(Math.abs(t.roads[i + k]) <= TILE / 2 + 1, `${row.x}/${row.z} road ${i / P.ROAD_STRIDE} is outside the tile`);
    }
  }
});

test('made-up tiles: a tile costs what the budget says it costs, within 3 percent (the budget is fitted to the meshes of the device probe)', () => {
  for (const r of SYNTH_ROWS) {
    const model = r.buildings * B.GPU_KB_PER_BUILDING + r.roads * B.GPU_KB_PER_ROAD;
    const mesh = M.tileArrayBytes(r.buildings, r.roads) / 1024;
    assert.ok(Math.abs(mesh - model) / model < 0.03, `${r.x}/${r.z}: ${mesh.toFixed(1)} KB of arrays against the budget's ${model.toFixed(1)}`);
  }
});
