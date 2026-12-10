// The ground client and the draped floor (terrain PR 11b): src/streaming/groundClient.ts reads a baked ground folder (scripts/dem-bake.mjs) into a ground
// set, and src/world/drapedFloor.ts lays a floor over it. Plain node --test, no network: the folder is baked in memory from a tilted GeoTIFF this test
// builds (checks/unit/lib/geotiff-fixture.mjs) and served by a fake fetch that counts its requests.
// What it proves: a manifest is checked before it is believed; a rectangle asks for exactly the listed tiles it touches (and a margin's worth more);
// what the client loads reads back what the baker wrote, to the bit; a tile is fetched once however many callers ask at once; a missing tile or manifest
// is an error that names it; and the floor follows the ground, never rises above it between its vertices, is the same bytes every time, and faces up.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { bakeGround } from '../../scripts/dem/bake.mjs';
import { createGroundClient, parseGroundManifest, tilesCovering } from '../../src/streaming/groundClient.ts';
import { decodeHeightField, makeGroundSet, readHeightField } from '../../src/streaming/heightField.ts';
import { drapedFloorData } from '../../src/world/drapedFloor.ts';
import { buildGeoTiff } from './lib/geotiff-fixture.mjs';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what ?? ''} ${a} is not within ${tol} of ${b}`);

// ---- a baked folder, in memory -----------------------------------------------------------------------------------------------------------

const SIGN_E = 664521.4;
const SIGN_N = 3994595.4;
const plane = (e, n) => 640 + 0.012 * (e - SIGN_E) - 0.02 * (n - SIGN_N) + 3 * Math.sin((e - SIGN_E) / 90) * Math.cos((n - SIGN_N) / 70);
const HEAD = { width: 800, height: 800, originE: 662900, originN: 3996200, pixel: 4 };
const bytes = buildGeoTiff({ ...HEAD, heights: (i, j) => plane(HEAD.originE + (i + 0.5) * HEAD.pixel, HEAD.originN - (j + 0.5) * HEAD.pixel) });
const { manifest, tiles } = bakeGround([{ name: 'plane.tif', bytes }], { cell: 8 });
const BASE = 'http://127.0.0.1:5219/ground/';
const manifestText = JSON.stringify(manifest);

/** A fetch over the baked folder; `log` lists every URL asked for; `fail` makes some URLs answer 404. */
function folder({ fail = () => false, delay = 0 } = {}) {
  const log = [];
  const fetchBytes = async (url) => {
    log.push(url);
    if (delay) await new Promise((r) => setTimeout(r, delay));
    const rel = url.slice(BASE.length);
    let body = null;
    if (rel === 'manifest.json') body = Buffer.from(manifestText);
    else {
      const m = /^0\/(-?\d+)\/(-?\d+)\.hf$/.exec(rel);
      if (m) body = tiles.get(`${m[1]}/${m[2]}`) ?? null;
    }
    if (!body || fail(rel)) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    return { ok: true, status: 200, arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) };
  };
  return { fetchBytes, log };
}

// ---- the manifest -----------------------------------------------------------------------------------------------------------------------

test('parseGroundManifest: reads what the baker writes, refuses what it cannot trust, and names what is wrong', () => {
  const m = parseGroundManifest(manifestText);
  assert.equal(m.tiles.length, manifest.totals.tiles);
  assert.equal(m.grid.tileM, manifest.grid.tileM);
  assert.equal(m.datum, manifest.datum.metres);
  assert.ok(Object.isFrozen(m) && Object.isFrozen(m.tiles) && Object.isFrozen(m.grid), 'frozen: a caller cannot move the grid under the set');
  const bad = (edit, what) => assert.throws(() => parseGroundManifest(JSON.stringify(edit(JSON.parse(manifestText)))), what);
  assert.throws(() => parseGroundManifest('{not json'), /not JSON/);
  assert.throws(() => parseGroundManifest('null'), /manifest format/);
  bad((j) => ({ ...j, format: 2 }), /manifest format 2/);
  bad((j) => ({ ...j, grid: { ...j.grid, tileM: 0 } }), /usable grid/);
  bad((j) => ({ ...j, grid: { ...j.grid, originX: 'a' } }), /usable grid/);
  bad((j) => ({ ...j, grid: { ...j.grid, level: 1 } }), /only level 0/);
  bad((j) => ({ ...j, datum: {} }), /no datum/);
  bad((j) => ({ ...j, datum: { metres: Infinity } }), /no datum/);
  bad((j) => ({ ...j, tiles: 'x' }), /no tile list/);
  bad((j) => ({ ...j, tiles: [{ x: 1.5, z: 0 }] }), /whole numbers/);
});

test('tilesCovering: the listed tiles a rectangle touches, in rows then columns, and a margin reaches further', () => {
  const m = parseGroundManifest(manifestText);
  const g = m.grid;
  const mid = m.tiles[Math.floor(m.tiles.length / 2)];
  const cx = g.originX + (mid.x + 0.5) * g.tileM;
  const cz = g.originZ + (mid.z + 0.5) * g.tileM;
  const one = tilesCovering(m, cx - 10, cz - 10, cx + 10, cz + 10);
  assert.deepEqual(one, [{ x: mid.x, z: mid.z }]);
  const wide = tilesCovering(m, cx - 10, cz - 10, cx + 10, cz + 10, g.tileM);
  assert.ok(wide.length > 1 && wide.length <= 9, `${wide.length} tiles with a one-tile margin`);
  for (let i = 1; i < wide.length; i++) assert.ok(wide[i].z > wide[i - 1].z || (wide[i].z === wide[i - 1].z && wide[i].x > wide[i - 1].x), 'rows, then columns');
  assert.ok(wide.some((t) => t.x === mid.x && t.z === mid.z));
  assert.deepEqual(tilesCovering(m, 1e7, 1e7, 1e7 + 5, 1e7 + 5), [], 'nothing listed out there');
  const all = tilesCovering(m, -1e6, -1e6, 1e6, 1e6);
  assert.equal(all.length, m.tiles.length);
});

// ---- the client -------------------------------------------------------------------------------------------------------------------------

test('createGroundClient: loads the tiles a rectangle needs, reads back what the baker wrote, and loads each tile once', async () => {
  const { fetchBytes, log } = folder();
  const c = await createGroundClient(BASE, fetchBytes, readHeightField);
  assert.equal(c.datum, manifest.datum.metres);
  assert.deepEqual(log, [`${BASE}manifest.json`], 'only the manifest so far');
  assert.equal(c.set.size, 0);
  const g = c.manifest.grid;
  const mid = c.manifest.tiles[Math.floor(c.manifest.tiles.length / 2)];
  const x = g.originX + (mid.x + 0.37) * g.tileM;
  const z = g.originZ + (mid.z + 0.61) * g.tileM;
  const r = await c.load(x - 5, z - 5, x + 5, z + 5);
  assert.equal(r.loaded, 1);
  assert.ok(r.bytes > 100);
  assert.equal(log.length, 2);
  assert.ok(log[1].endsWith(`0/${mid.x}/${mid.z}.hf`));
  // the same height as decoding the baker's bytes directly
  const ref = makeGroundSet(manifest.grid);
  ref.add(mid.x, mid.z, decodeHeightField(tiles.get(`${mid.x}/${mid.z}`), (b) => zlib.inflateRawSync(b)));
  assert.equal(c.set.height(x, z), ref.height(x, z));
  assert.ok(c.set.covers(x, z));
  // asking again, with a margin that takes in the neighbours, fetches only the neighbours
  const before = log.length;
  const r2 = await c.load(x - 5, z - 5, x + 5, z + 5, g.tileM);
  assert.equal(log.length - before, r2.loaded);
  assert.ok(r2.loaded >= 1 && r2.loaded <= 8);
  assert.equal((await c.load(x - 5, z - 5, x + 5, z + 5, g.tileM)).loaded, 0, 'nothing left to load');
  // everything
  const rAll = await c.loadAll();
  assert.equal(c.set.size, c.manifest.tiles.length);
  assert.equal(log.length, 1 + c.manifest.tiles.length, 'one request per tile, ever');
  assert.equal(rAll.loaded, c.manifest.tiles.length - 1 - r2.loaded);
});

test('createGroundClient: callers that ask at once share the request, a failed tile is an error that names it, and a missing manifest is too', async () => {
  const { fetchBytes, log } = folder({ delay: 5 });
  const c = await createGroundClient(BASE, fetchBytes, readHeightField, 3);
  const g = c.manifest.grid;
  const t = c.manifest.tiles[3];
  const x = g.originX + (t.x + 0.5) * g.tileM;
  const z = g.originZ + (t.z + 0.5) * g.tileM;
  const reads = await Promise.all([c.load(x, z, x, z), c.load(x - 1, z - 1, x + 1, z + 1), c.load(x, z, x + 2, z + 2)]);
  assert.equal(log.filter((u) => u.endsWith(`0/${t.x}/${t.z}.hf`)).length, 1, 'one request for one tile');
  assert.ok(reads.every((r) => r.loaded === 1), 'each caller waited for it');
  assert.ok(c.set.has(t.x, t.z));
  // at most `concurrency` requests at once
  let live = 0;
  let peak = 0;
  const slow = async (url) => {
    live++;
    peak = Math.max(peak, live);
    await new Promise((r) => setTimeout(r, 4));
    live--;
    return folder().fetchBytes(url);
  };
  const c3 = await createGroundClient(BASE, slow, readHeightField, 3);
  await c3.loadAll();
  assert.ok(peak <= 3 && peak >= 2, `peak ${peak}`);
  assert.equal(c3.set.size, c3.manifest.tiles.length);
  // a tile that 404s
  const bad = c.manifest.tiles[10];
  const f2 = folder({ fail: (rel) => rel === `0/${bad.x}/${bad.z}.hf` });
  const c2 = await createGroundClient(BASE, f2.fetchBytes, readHeightField);
  await assert.rejects(c2.loadAll(), new RegExp(`tile ${bad.x}/${bad.z}: HTTP 404`));
  assert.ok(!c2.set.has(bad.x, bad.z), 'a failed tile is not half in');
  await assert.rejects(createGroundClient(BASE, async () => ({ ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) }), readHeightField), /manifest\.json: HTTP 404/);
  // a base without its slash still works
  const f3 = folder();
  await createGroundClient(BASE.slice(0, -1), f3.fetchBytes, readHeightField);
  assert.equal(f3.log[0], `${BASE}manifest.json`);
});

// ---- the draped floor -------------------------------------------------------------------------------------------------------------------

test('drapedFloorData: follows the ground, never rises above it between vertices, faces up, and is the same bytes every time', () => {
  const ground = (lx, lz) => 4 * Math.sin(lx / 50) + 0.03 * lz + (Math.abs(lz - 2.5) < 20 ? -9 + Math.abs(lz - 2.5) * 0.45 : 0); // slope, swell and a V trench 40 m wide whose tip is between two rows of vertices
  const f = drapedFloorData(900, 864, ground, -0.04);
  const cols = 151;
  const rows = 145;
  assert.equal(f.positions.length, cols * rows * 3);
  assert.equal(f.indices.length, 150 * 144 * 6);
  assert.equal(f.uvs.length, cols * rows * 2);
  // corners, and UVs 0..1 like a PlaneGeometry (v is 1 at the north edge, z negative)
  assert.deepEqual([f.positions[0], f.positions[2]], [-450, -432]);
  assert.deepEqual([f.uvs[0], f.uvs[1]], [0, 1]);
  const last = cols * rows - 1;
  assert.deepEqual([f.positions[last * 3], f.positions[last * 3 + 2]], [450, 432]);
  assert.deepEqual([f.uvs[last * 2], f.uvs[last * 2 + 1]], [1, 0]);
  // every vertex is at or below the ground (less 0.04), by no more than the sag; a flat patch sits exactly at it
  let maxSag = 0;
  for (let k = 0; k < cols * rows; k++) {
    const h = ground(f.positions[k * 3], f.positions[k * 3 + 2]) - 0.04;
    const d = h - f.positions[k * 3 + 1];
    assert.ok(d > -1e-4, `vertex ${k} is ${-d} above the ground`);
    maxSag = Math.max(maxSag, d);
  }
  console.log('draped floor: max push-down', maxSag.toFixed(3));
  assert.ok(maxSag < 1.2, `the push-down is at most ${maxSag} m (the trench corners)`);
  // between the vertices: sample every cell at five points; the floor (bilinear of its triangle) must not rise above the ground
  let worstAbove = -Infinity;
  const at = (i, j) => [f.positions[(j * cols + i) * 3], f.positions[(j * cols + i) * 3 + 1], f.positions[(j * cols + i) * 3 + 2]];
  for (let j = 0; j < 144; j += 3) {
    for (let i = 0; i < 150; i += 3) {
      const a = at(i, j);
      const b = at(i + 1, j);
      const c = at(i, j + 1);
      for (const [u, v] of [[0.5, 0], [0, 0.5], [0.5, 0.5], [0.25, 0.25], [0.75, 0.1]]) {
        const lx = a[0] + u * (b[0] - a[0]);
        const lz = a[2] + v * (c[2] - a[2]);
        // the triangle (a, c, b) covers u + v <= 1 : y = a + u (b - a) + v (c - a)
        const y = u + v <= 1 ? a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]) : NaN;
        if (Number.isNaN(y)) continue;
        worstAbove = Math.max(worstAbove, y - (ground(lx, lz) - 0.04));
      }
    }
  }
  console.log('draped floor: worst rise between vertices', worstAbove.toFixed(4));
  assert.ok(worstAbove < 0.02, `the floor rises ${worstAbove} m above the ground between vertices`);
  // faces up: every triangle's normal has y > 0
  for (let n = 0; n < f.indices.length; n += 3) {
    const [a, b, c] = [f.indices[n], f.indices[n + 1], f.indices[n + 2]];
    const ux = f.positions[b * 3] - f.positions[a * 3];
    const uz = f.positions[b * 3 + 2] - f.positions[a * 3 + 2];
    const vx = f.positions[c * 3] - f.positions[a * 3];
    const vz = f.positions[c * 3 + 2] - f.positions[a * 3 + 2];
    assert.ok(uz * vx - ux * vz > 0, `triangle ${n / 3} faces down`);
  }
  // the same bytes again
  const g = drapedFloorData(900, 864, ground, -0.04);
  assert.deepEqual(Buffer.from(g.positions.buffer), Buffer.from(f.positions.buffer));
  // flat ground: a flat floor at exactly y, whatever the size, with whole cells of at most the step
  const flat = drapedFloorData(25, 13, () => 7, -0.04, 6);
  assert.equal(flat.positions.length / 3, 6 * 4, '5 by 3 cells: 25 m and 13 m in cells of at most 6 m');
  for (let k = 1; k < flat.positions.length; k += 3) assert.equal(flat.positions[k], Math.fround(6.96));
  assert.throws(() => drapedFloorData(0, 5, () => 0), /positive size/);
  assert.throws(() => drapedFloorData(5, 5, () => 0, 0, 0), /positive size/);
});

// ---- the rule of src/streaming ----------------------------------------------------------------------------------------------------------

test('groundClient.ts and terrainState.ts keep streaming rule 0.2: no random, no clock, no import but a sibling, erasable TypeScript', () => {
  for (const f of ['groundClient.ts', 'terrainState.ts']) {
    const raw = fs.readFileSync(new URL(`../../src/streaming/${f}`, import.meta.url), 'utf8');
    const code = raw
      .split('\n')
      .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*'))
      .join('\n');
    assert.ok(!/Math\.random|Date\.now|performance\.now|new Date\(/.test(code), `${f} reads a random or a clock`);
    for (const m of code.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)) assert.ok(m[1].startsWith('./'), `${f} imports ${m[1]}`);
    assert.ok(!/\benum\s+\w+|\bnamespace\s+\w+|constructor\s*\([^)]*\b(public|private|readonly)\s/.test(code), `${f} uses syntax node cannot strip`);
  }
});
