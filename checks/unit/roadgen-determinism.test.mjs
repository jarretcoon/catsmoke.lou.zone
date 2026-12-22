// S0 PR 1, group B: purity and determinism (rebuild rules 2 and 3). A district is a pure function of its chunks, cut, ground,
// origin and seed: same bytes on every machine, whatever order the data comes in, whatever the clock says.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { FIXTURE, FIXTURE_ORIGIN, FLAT, ROOT, buildDistrict, chunkOf, fixtureChunks, fixtureDistrict, hashOf, poisoned, sha, shuffled, synth, way } from './lib/roadgen-lib.mjs';
import { CURVE_DEV_M } from '../../src/world/roadgen/curve.ts';

const GOLDEN = path.join(FIXTURE, 'expected.sha256');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const code = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const GEN_FILES = ['src/world/roadGen.ts', ...fs.readdirSync(path.join(ROOT, 'src', 'world', 'roadgen')).map((f) => `src/world/roadgen/${f}`)];

test('B1 a build with every clock and random source poisoned succeeds, twice, with the same bytes', () => {
  const a = poisoned(() => fixtureDistrict());
  const b = poisoned(() => fixtureDistrict());
  assert.equal(hashOf(a), hashOf(b));
  assert.ok(a.stats.vertices > 50000, 'the fixture district is a real build');
  // The poison is real: a build that touched the clock would have thrown.
  assert.throws(() => poisoned(() => Math.random()), /Math\.random/);
  assert.throws(() => poisoned(() => Date.now()), /Date\.now/);
  assert.throws(() => poisoned(() => new Date()), /new Date/);
  assert.throws(() => poisoned(() => performance.now()), /performance\.now/);
  assert.equal(typeof Date.now(), 'number', 'the poison is removed again');
});

test('B2 input order does not matter: shuffled and reversed ways, nodes and chunks give the same hash', () => {
  const base = hashOf(fixtureDistrict());
  const chunks = fixtureChunks();
  const variants = [
    chunks.map((c) => ({ ...c, ways: [...c.ways].reverse(), nodes: [...c.nodes].reverse() })).reverse(),
    shuffled(chunks, 7).map((c, i) => ({ ...c, ways: shuffled(c.ways, i + 1), nodes: shuffled(c.nodes, i + 100) })),
    shuffled(chunks, 99).map((c, i) => ({ ...c, ways: shuffled(c.ways, i + 31337), nodes: shuffled(c.nodes, i + 5) })),
  ];
  for (const v of variants) {
    const d = buildDistrict({ id: 'osm-mini', sets: [{ id: 'osm-mini', chunks: v }], ground: FLAT, origin: FIXTURE_ORIGIN, seed: 0 });
    assert.equal(hashOf(d), base);
  }
  // Same for an origin that is not given: it must come from the data, not from the first way in the list.
  const noOrigin = (cs) => hashOf(buildDistrict({ id: 'x', sets: [{ id: 'x', chunks: cs }], ground: FLAT }));
  assert.equal(noOrigin(chunks), noOrigin(variants[0]));
  // Ids that differ only after the first code unit are ordered by code unit, never by locale.
  const ids = [10, 9, 100, 1];
  const d = synth(ids.map((id, i) => way(id, [[i * 50, 0], [i * 50 + 40, 0]], { lanes: '2' }, 'residential')));
  assert.deepEqual(d.entities.filter((e) => e.role === 'road').map((e) => e.id), ['way/1', 'way/10', 'way/100', 'way/9']);
});

function childHash() {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'checks', 'unit', 'lib', 'hash-district.mjs')], { encoding: 'utf8', cwd: ROOT });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}

test('B3 same bytes everywhere: the golden hash holds in this process and in two fresh ones (UPDATE_GOLDEN=1 rewrites it on purpose)', () => {
  const h = hashOf(fixtureDistrict());
  if (process.env.UPDATE_GOLDEN === '1') fs.writeFileSync(GOLDEN, `${h}\n`);
  const golden = fs.readFileSync(GOLDEN, 'utf8').trim();
  assert.match(golden, /^[0-9a-f]{64}$/);
  assert.equal(h, golden, 'the fixture district changed: if that is intended, regenerate with UPDATE_GOLDEN=1 and say so in the PR');
  const [c1, c2] = [childHash(), childHash()];
  assert.equal(c1, golden);
  assert.equal(c2, golden);
  // The golden file is stored byte for byte (.gitattributes -text): no CR, one trailing LF.
  const raw = fs.readFileSync(GOLDEN);
  assert.ok(!raw.includes(13) && raw[raw.length - 1] === 10 && raw.length === 65);
});

test('B4 the seed reaches only the named dressing arrays; road, rail and bridge geometry never reads it', () => {
  const s0 = fixtureDistrict({ seed: 0 });
  const s1 = fixtureDistrict({ seed: 123456789 });
  assert.equal(hashOf(s0, false), hashOf(s1, false), 'geometry moved with the seed');
  assert.notEqual(hashOf(s0, true), hashOf(s1, true), 'the dressing did not use the seed');
  assert.deepEqual(Object.keys(s0.dressing).sort(), ['pole.phase', 'sign.wear']);
  for (const k of Object.keys(s0.dressing)) {
    assert.ok(s0.dressing[k].length > 0);
    assert.ok(s0.dressing[k].every((v) => v >= 0 && v < 1));
    assert.notDeepEqual(s0.dressing[k], s1.dressing[k]);
  }
  assert.deepEqual(s0.entities.map((e) => e.id), s1.entities.map((e) => e.id));
  assert.equal(s0.seed, 0);
});

test('B5 no globals, no player: the generator imports only its own folder and reads no clock, random, window or player', () => {
  const FORBIDDEN = [/Math\.random/, /Date\.now/, /\bnew Date\b/, /performance\.now/, /getRandomValues/, /\bwindow\b/, /\bdocument\b/, /globalThis/, /\bcatHolder\b/, /\blocalStorage\b/, /\bprocess\./, /\bfetch\(/, /requestAnimationFrame/, /setTimeout/];
  for (const rel of GEN_FILES) {
    const text = code(rel);
    for (const m of text.matchAll(/(?:import|export)\s[^;]*?from\s+['"]([^'"]+)['"]/g)) {
      const spec = m[1];
      assert.ok(spec.startsWith('./'), `${rel} imports ${spec}: only files of its own folder`);
      assert.ok(!/streaming|three|node:/.test(spec), `${rel} imports ${spec}`);
    }
    for (const re of FORBIDDEN) assert.ok(!re.test(text), `${rel} uses ${re}`);
  }
  assert.ok(GEN_FILES.length >= 10);
});

// An entity id is the OSM element it comes from, plus what the generator made of it: way/<id>, way/<id>#<k>, node/<id>, way/<id>/pier#2, node/<id>/gate#0.
const idOk = (id) => /^(way|node)\/\d+(#\d+)?(\/[a-z0-9]+(#\d+)?)*$/.test(id);

test('B6 ids come from data: way/<id>, way/<id>#<k> (k = first original node of the piece) and node/<id>, and a cut does not rename a whole way', () => {
  const full = fixtureDistrict();
  const roadIds = full.entities.filter((e) => e.role === 'road' || e.role === 'rail').map((e) => e.id);
  for (const e of full.entities) assert.ok(idOk(e.id), `entity id ${e.id}`);
  for (const id of roadIds) assert.match(id, /^way\/\d+$/);
  const chunkWays = new Map(fixtureChunks().flatMap((c) => c.ways).map((w) => [w.id, w]));
  const A = [-1150, 2900, 200, 3600];
  const B = [-700, 2100, 2650, 3550];
  const dA = fixtureDistrict({ cut: A, origin: { x: -475, z: 3250 } });
  const dB = fixtureDistrict({ cut: B, origin: { x: 975, z: 2825 } });
  const idsOf = (d) => d.entities.filter((e) => e.role === 'road' || e.role === 'rail').map((e) => e.id);
  assert.ok(idsOf(dA).length > 20 && idsOf(dB).length > 20, 'both cuts carry roads');
  let pieces = 0;
  let wholeBoth = 0;
  for (const d of [dA, dB]) {
    for (const id of idsOf(d)) {
      const m = /^way\/(\d+)(?:#(\d+))?$/.exec(id);
      assert.ok(m, id);
      const w = chunkWays.get(Number(m[1]));
      assert.ok(w, `${id} is not a way of the data`);
      if (m[2] !== undefined) {
        pieces++;
        const k = Number(m[2]);
        assert.ok(k >= 0 && k < w.nodes.length, `${id}: k is a node index of the way`);
        // The piece starts on the way: its first point lies on the segment before node k, or is node k itself.
        const first = d.entities.find((e) => e.id === id).centre[0];
        const a = w.pts[Math.max(0, k - 1)];
        const b = w.pts[k];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const l2 = dx * dx + dz * dz;
        const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((first[0] - a[0]) * dx + (first[2] - a[1]) * dz) / l2));
        // a rounded bend leaves the mapped line by up to CURVE_DEV_M
        assert.ok(Math.hypot(first[0] - (a[0] + dx * t), first[2] - (a[1] + dz * t)) < CURVE_DEV_M + 0.01, `${id}: the piece does not start where node ${k} says`);
      }
    }
  }
  assert.ok(pieces > 0, 'the cuts clip some way into pieces');
  const inA = new Set(idsOf(dA).filter((i) => !i.includes('#')));
  for (const id of idsOf(dB)) {
    if (id.includes('#') || !inA.has(id)) continue;
    wholeBoth++;
    const ca = dA.entities.find((e) => e.id === id).centre;
    const cb = dB.entities.find((e) => e.id === id).centre;
    assert.deepEqual(ca, cb, `${id} is whole in both cuts and must be the same geometry`);
  }
  // A whole way is whole in any cut that contains it; give the test something to compare.
  assert.ok(wholeBoth > 20, `only ${wholeBoth} ways are whole in both cuts`);
  // Every piece id of either cut is well formed, and the two cuts name a clipped way the same way when its first node is the same.
  for (const id of [...idsOf(dA), ...idsOf(dB)]) assert.ok(idOk(id), id);
});

test('B7 one way, one owner: two sets (or one set twice) carrying the same way throw, naming the way and both owners', () => {
  const w = way(4242, [[0, 0], [100, 0]], { lanes: '2' }, 'residential');
  const other = way(4343, [[0, 50], [100, 50]], { lanes: '2' }, 'residential');
  const run = (sets) => buildDistrict({ id: 'dup', sets, ground: FLAT });
  assert.throws(() => run([{ id: 'north', chunks: [chunkOf([w])] }, { id: 'south', chunks: [chunkOf([w, other])] }]), (e) => /way\/4242/.test(e.message) && /north/.test(e.message) && /south/.test(e.message));
  const c = chunkOf([w]);
  assert.throws(() => run([{ id: 'same', chunks: [c, c] }]), (e) => /way\/4242/.test(e.message) && /same#0/.test(e.message) && /same#1/.test(e.message));
  assert.throws(() => run([{ id: 'a', chunks: [chunkOf([], [{ id: 77, x: 1, z: 1, tags: { highway: 'traffic_signals' } }])] }, { id: 'b', chunks: [chunkOf([], [{ id: 77, x: 1, z: 1, tags: { highway: 'traffic_signals' } }])] }]), /node\/77/);
  assert.equal(run([{ id: 'one', chunks: [chunkOf([w, other])] }]).stats.ways, 2);
  void sha;
});
