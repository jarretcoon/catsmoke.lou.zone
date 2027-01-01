// S0 PR 1, groups D and E: the OSM tool and the data it makes (offline, from the committed fixture and the committed chunks), and
// the guards that keep the generator out of the game until a slice asks for it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chunkText, loadFrame } from '../../scripts/osm-frame.mjs';
import { LICENSE, MANIFEST_KEYS, readManifest, readVerified, sha256 } from '../../scripts/osm/manifest.mjs';
import { FIXTURE, ROOT } from './lib/roadgen-lib.mjs';

const REAL = path.join(ROOT, 'data', 'osm');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const code = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
// node's test runner marks its children (NODE_TEST_CONTEXT): a plain script run from a test must not inherit that.
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('NODE_TEST')));
const node = (args, opts = {}) => spawnSync(process.execPath, args, { encoding: 'utf8', cwd: ROOT, env: cleanEnv(), ...opts });
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'roadgen-test-'));
const copyDir = (from, to) => fs.cpSync(from, to, { recursive: true });
const chunkFiles = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json').sort();

// ---------------------------------------------------------------- D1 offline

test('D1 the tool runs from the local cache with the network made to throw; only osm-fetch.mjs and osm-upload.mjs may touch it', () => {
  const r = node(['--import', './checks/unit/lib/no-network.mjs', 'scripts/osm-frame.mjs', 'check', '--area', 'mini', '--cache', FIXTURE, '--manifest', path.join(FIXTURE, 'manifest.json'), '--out', path.join(FIXTURE, 'chunks'), '--label', 'manifest.json']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /the committed chunks are what this tool builds/);
  // The guard itself bites: a script that tries the network under the same preload fails.
  const bad = tmp();
  fs.writeFileSync(path.join(bad, 'try.mjs'), "await fetch('https://example.invalid/');\n");
  const b = node(['--import', pathToFileURL(path.join(ROOT, 'checks', 'unit', 'lib', 'no-network.mjs')).href, path.join(bad, 'try.mjs')]);
  fs.rmSync(bad, { recursive: true, force: true });
  assert.notEqual(b.status, 0);
  assert.match(b.stderr, /network is off/);
  // Static: who may reach the network.
  const NET = /\bfetch\s*\(|node:https?|node:net\b|node:dns|\bXMLHttpRequest\b|\bWebSocket\b/;
  const scripts = fs.readdirSync(path.join(ROOT, 'scripts')).filter((f) => /^(osm|roadgen)[\w-]*\.mjs$/.test(f));
  const TOUCHES_NETWORK = ['osm-fetch.mjs', 'osm-upload.mjs'];
  assert.ok(TOUCHES_NETWORK.every((f) => scripts.includes(f)) && scripts.includes('osm-frame.mjs'));
  for (const f of scripts) assert.equal(NET.test(code(`scripts/${f}`)), TOUCHES_NETWORK.includes(f), `${f}: ${TOUCHES_NETWORK.includes(f) ? 'should be a script that reaches out' : 'must not touch the network'}`);
  for (const f of fs.readdirSync(path.join(ROOT, 'scripts', 'osm')).filter((x) => x.endsWith('.mjs'))) assert.ok(!NET.test(code(`scripts/osm/${f}`)), `scripts/osm/${f} must not touch the network`);
  assert.ok(!/osm-(fetch|upload)/.test(read('scripts/check.mjs')) && !/osm-(fetch|upload)/.test(read('package.json')), 'osm-fetch and osm-upload are manual: no check or script runs them');
});

// ---------------------------------------------------------------- D2 manifest

test('D2 manifest: every raw file matches its sha256 and size, a flipped byte is refused by name, every field is present, folders equal dates', () => {
  for (const mf of [path.join(REAL, 'manifest.json'), path.join(FIXTURE, 'manifest.json')]) {
    const m = readManifest(mf);
    assert.ok(m.files.length >= 1);
    const files = new Set();
    for (const e of m.files) {
      assert.deepEqual(Object.keys(e), MANIFEST_KEYS, `${e.file}: fields and their order`);
      assert.match(e.sha256, /^[0-9a-f]{64}$/);
      assert.ok(Number.isInteger(e.size) && e.size > 0);
      assert.ok(Array.isArray(e.bbox) && e.bbox.length === 4 && e.bbox.every(Number.isFinite));
      assert.ok(e.query && typeof e.query.name === 'string' && /^[0-9a-f]{64}$/.test(e.query.sha256));
      assert.match(e.date, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(typeof e.endpoint === 'string' && e.endpoint.length > 0 && 'osm_base' in e);
      assert.match(e.file, new RegExp(`^osm/${e.date}/${e.area}/[\\w.-]+$`), `${e.file}: the folder is the capture date and the area`);
      assert.ok(!files.has(e.file), `${e.file} listed twice`);
      files.add(e.file);
    }
    assert.deepEqual([...files], [...files].sort(), 'files are listed in code-unit order');
  }
  // The fixture's raw file: verified, then damaged three ways, in two different archive roots (interim folder and a bucket download).
  const m = readManifest(path.join(FIXTURE, 'manifest.json'));
  const entry = m.files[0];
  assert.ok(readVerified(FIXTURE, entry).length === entry.size);
  for (const root of ['osm-raw', 'bucket-copy']) {
    const dir = path.join(tmp(), root);
    copyDir(path.join(FIXTURE, 'osm'), path.join(dir, 'osm'));
    assert.ok(readVerified(dir, entry), `${root}: a clean copy passes`);
    const file = path.join(dir, entry.file);
    const bytes = fs.readFileSync(file);
    const flipped = Buffer.from(bytes);
    flipped[Math.floor(bytes.length / 2)] ^= 1;
    fs.writeFileSync(file, flipped);
    assert.throws(() => readVerified(dir, entry), (e) => e.message.includes(path.basename(entry.file)) && /sha256/i.test(e.message));
    fs.writeFileSync(file, bytes.subarray(0, bytes.length - 3));
    assert.throws(() => readVerified(dir, entry), (e) => e.message.includes(path.basename(entry.file)) && /size/i.test(e.message));
    fs.rmSync(file);
    assert.throws(() => readVerified(dir, entry), (e) => e.message.includes(path.basename(entry.file)));
    fs.rmSync(path.dirname(dir), { recursive: true, force: true });
  }
  // The tool refuses a damaged archive end to end and says which file.
  const dir = tmp();
  copyDir(path.join(FIXTURE, 'osm'), path.join(dir, 'osm'));
  const f = path.join(dir, entry.file);
  const b = fs.readFileSync(f);
  b[100] ^= 1;
  fs.writeFileSync(f, b);
  const r = node(['scripts/osm-frame.mjs', 'verify', '--cache', dir, '--manifest', path.join(FIXTURE, 'manifest.json')]);
  fs.rmSync(dir, { recursive: true, force: true });
  assert.notEqual(r.status, 0);
  assert.ok(r.stderr.includes('mini.osm'), r.stderr);
});

// ---------------------------------------------------------------- D3 pinned query

test('D3 pinned query: the stored request text matches the manifest sha256, carries the capture date, and the endpoint pin is declared', () => {
  const sets = [
    [path.join(REAL, 'manifest.json'), path.join(ROOT, 'scripts', 'osm', 'queries')],
    [path.join(FIXTURE, 'manifest.json'), path.join(FIXTURE, 'queries')],
  ];
  for (const [mf, qdir] of sets) {
    const m = readManifest(mf);
    const names = new Set();
    for (const e of m.files) {
      const text = fs.readFileSync(path.join(qdir, `${e.query.name}.txt`));
      assert.equal(sha256(text), e.query.sha256, `${e.file}: query ${e.query.name} changed`);
      assert.ok(text.toString('utf8').includes(e.date), `${e.query.name}.txt does not carry the capture date ${e.date}`);
      assert.ok(!text.includes(13), `${e.query.name}.txt has a CR (its hash would change with the checkout)`);
      if (e.kind === 'api-map') assert.equal(e.osm_base, null, 'the OSM API has no attic: osm_base is null and the archive is the pin');
      else if (e.kind === 'extract') assert.equal(e.osm_base, null, 'an extract is cut from captures that carry their own pin');
      else assert.match(e.osm_base, /^\d{4}-\d{2}-\d{2}T/, 'an Overpass capture pins [date:] or osm_base');
      names.add(e.query.name);
    }
    assert.ok(names.size >= 1);
  }
});

// ---------------------------------------------------------------- D4 ODbL

const walkChunks = (dir) => chunkFiles(dir).map((f) => ({ file: f, path: path.join(dir, f), text: fs.readFileSync(path.join(dir, f), 'utf8') }));

test('D4 ODbL: every chunk starts with _license and _source (matching the manifest), credits.html and NOTICE.md carry the credit', () => {
  const targets = [
    [path.join(REAL, 'chunks', 'south'), readManifest(path.join(REAL, 'manifest.json')), 'data/osm/manifest.json'],
    [path.join(FIXTURE, 'chunks', 'mini'), readManifest(path.join(FIXTURE, 'manifest.json')), 'manifest.json'],
  ];
  for (const [dir, manifest, label] of targets) {
    const sha = new Map(manifest.files.map((e) => [e.file, e.sha256]));
    const all = [...walkChunks(dir), { file: 'index.json', text: fs.readFileSync(path.join(dir, 'index.json'), 'utf8') }];
    assert.ok(all.length > 5);
    for (const c of all) {
      const j = JSON.parse(c.text);
      const keys = Object.keys(j);
      assert.deepEqual(keys.slice(0, 2), ['_license', '_source'], `${c.file}: first two keys`);
      assert.equal(j._license, LICENSE, `${c.file}: licence string`);
      assert.equal(j._source.manifest, label);
      if (c.file === 'index.json') {
        assert.match(j._source.digest, /^[0-9a-f]{64}$/);
        continue;
      }
      assert.ok(j._source.files.length >= 1);
      for (const f of j._source.files) assert.equal(sha.get(f.file), f.sha256, `${c.file}: ${f.file} is not in the manifest with that sha256`);
    }
  }
  const credits = read('public/credits.html').replace(/<[^>]+>/g, '').replace(/&copy;/g, '©');
  assert.ok(credits.includes('© OpenStreetMap contributors'), 'credits.html must keep the OpenStreetMap credit');
  const notice = read('data/osm/NOTICE.md');
  assert.ok(notice.includes('manifest.json') && notice.includes(LICENSE) && /ODbL/.test(notice));
});

// ---------------------------------------------------------------- D5 format

const CHUNK_PATH = /^e[+-]\d{2}_n[+-]\d{2}\.json$/;
const CEILING_CHUNK_BYTES = 400 * 1024;

test('D5 format: chunks sit at chunks/<area>/e+NN_n+NN.json, are one canonical JSON object each, round-trip exactly, and stay under the size ceiling', () => {
  for (const [dir, area] of [[path.join(REAL, 'chunks', 'south'), 'south'], [path.join(FIXTURE, 'chunks', 'mini'), 'mini']]) {
    assert.ok(dir.endsWith(path.join('chunks', area)));
    let biggest = 0;
    for (const c of walkChunks(dir)) {
      assert.match(c.file, CHUNK_PATH);
      const obj = JSON.parse(c.text);
      assert.equal(chunkText(obj), c.text, `${c.file}: not in the tool's canonical form`);
      assert.deepEqual(JSON.parse(JSON.stringify(obj)), obj);
      assert.ok(!c.text.includes('\r') && !/[ \t]+$/m.test(c.text) && c.text.endsWith('}\n') && !c.text.endsWith('\n\n'), `${c.file}: line endings or trailing whitespace`);
      assert.ok(Buffer.byteLength(c.text) <= CEILING_CHUNK_BYTES, `${c.file}: ${Buffer.byteLength(c.text)} bytes`);
      biggest = Math.max(biggest, Buffer.byteLength(c.text));
      assert.equal(obj.format, 1);
      const [e, n] = [obj.cell.e, obj.cell.n];
      assert.equal(c.file, `e${e < 0 ? '-' : '+'}${String(Math.abs(e)).padStart(2, '0')}_n${n < 0 ? '-' : '+'}${String(Math.abs(n)).padStart(2, '0')}.json`);
    }
    assert.ok(biggest > 1000);
    assert.ok(!fs.readdirSync(dir).some((f) => !f.endsWith('.json')), 'only chunk files in the folder');
  }
});

// ---------------------------------------------------------------- D6 idempotent

test('D6 idempotent: node scripts/osm-frame.mjs check rebuilds the committed chunks byte for byte, and fails on any change (fixture here; the real set when CATSMOKE_OSM_RAW names the archive)', () => {
  const args = (out) => ['scripts/osm-frame.mjs', 'check', '--area', 'mini', '--cache', FIXTURE, '--manifest', path.join(FIXTURE, 'manifest.json'), '--out', out, '--label', 'manifest.json'];
  assert.equal(node(args(path.join(FIXTURE, 'chunks'))).status, 0);
  const dir = tmp();
  copyDir(path.join(FIXTURE, 'chunks'), path.join(dir, 'chunks'));
  const target = path.join(dir, 'chunks', 'mini', chunkFiles(path.join(dir, 'chunks', 'mini'))[0]);
  fs.writeFileSync(target, fs.readFileSync(target, 'utf8').replace(/(\d)\]/, (m, d) => `${(Number(d) + 1) % 10}]`));
  const r = node(args(path.join(dir, 'chunks')));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /differs/);
  fs.rmSync(path.join(dir, 'chunks', 'mini', 'index.json'));
  assert.match(node(args(path.join(dir, 'chunks'))).stderr, /missing index\.json|differs/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('D6b the committed south chunks are what the tool builds from the archive (needs CATSMOKE_OSM_RAW)', { skip: !process.env.CATSMOKE_OSM_RAW && 'set CATSMOKE_OSM_RAW to the raw archive (the folder that holds osm/<date>/...) to run this' }, () => {
  const r = node(['scripts/osm-frame.mjs', 'check', '--area', 'south', '--cache', process.env.CATSMOKE_OSM_RAW]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

// ---------------------------------------------------------------- D7 data sanity

const normName = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/\b(north|south|east|west)\b/g, '').replace(/\b(avenue|ave)\b/g, 'avenue').replace(/\b(road|rd)\b/g, 'road').replace(/\b(boulevard|blvd)\b/g, 'boulevard').replace(/\b(drive|dr)\b/g, 'drive').replace(/\b(street|st)\b/g, 'street').replace(/\b(parkway|pkwy)\b/g, 'parkway').replace(/\b(lane|ln)\b/g, 'lane').replace(/[^a-z0-9]+/g, ' ').trim();
const normRef = (s) => s.toLowerCase().replace(/^(nv|sr)[ -]*/, 'sr').replace(/[^a-z0-9]+/g, '');

test('D7 data sanity on the real chunks: no NaN, every point inside its bounds, counts match the index, one owner per way, all road records and interchanges resolve', async () => {
  const dir = path.join(REAL, 'chunks', 'south');
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  const ways = [];
  const owner = new Map();
  let nodes = 0;
  const byClass = {};
  for (const c of walkChunks(dir)) {
    const j = JSON.parse(c.text);
    const meta = index.cells.find((x) => x.file === c.file);
    assert.ok(meta, `${c.file} is not in the index`);
    assert.equal(meta.sha256, sha256(c.text));
    assert.equal(meta.bytes, Buffer.byteLength(c.text));
    assert.equal(meta.ways, j.ways.length);
    assert.equal(meta.nodes, j.nodes.length);
    const [x0, z0, x1, z1] = j.bounds;
    const inside = (x, z) => Number.isFinite(x) && Number.isFinite(z) && x >= x0 && x <= x1 && z >= z0 && z <= z1;
    for (const w of j.ways) {
      assert.ok(!owner.has(w.id), `way/${w.id} is in ${owner.get(w.id)} and ${c.file}`);
      owner.set(w.id, c.file);
      assert.ok(w.pts.length >= 2 && w.pts.length === w.nodes.length, `way/${w.id}: nodes and points differ`);
      for (const [x, z] of w.pts) assert.ok(inside(x, z), `way/${w.id}: a point is outside the bounds of ${c.file}`);
      byClass[w.cls] = (byClass[w.cls] ?? 0) + 1;
      ways.push(w);
    }
    for (const n of j.nodes) assert.ok(inside(n.x, n.z), `node/${n.id} is outside ${c.file}`);
    nodes += j.nodes.length;
  }
  assert.equal(index.cells.length, walkChunks(dir).length);
  assert.equal(ways.length, index.totals.ways);
  assert.equal(nodes, index.totals.nodes);
  assert.deepEqual(Object.fromEntries(Object.entries(byClass).sort(([a], [b]) => (a < b ? -1 : 1))), index.totals.by_class);
  assert.ok(ways.length > 20000, `${ways.length} ways`);
  assert.deepEqual(index.frame, { x0: (await loadFrame()).WELCOME_X, z0: (await loadFrame()).WELCOME_Z, mile_m: (await loadFrame()).MILE_M, quantum: 0.01 });

  const records = JSON.parse(fs.readFileSync(path.join(REAL, 'south-roads.json'), 'utf8'));
  assert.equal(records.roads.length, 203);
  assert.equal(records.interchanges.length, 32);
  const byName = new Map();
  const byRef = new Map();
  for (const w of ways) {
    if (w.tags.name) (byName.get(normName(w.tags.name)) ?? byName.set(normName(w.tags.name), []).get(normName(w.tags.name))).push(w.id);
    if (w.tags.ref) for (const r of w.tags.ref.split(';')) (byRef.get(normRef(r)) ?? byRef.set(normRef(r), []).get(normRef(r))).push(w.id);
  }
  // Three records lie outside the cached area (South Jones Blvd and Lindell Rd start west of it) or are a parking driveway with no OSM name (Terminal 1 Valet).
  const KNOWN_OUTSIDE = new Set(['jones boulevard', 'lindell road', 'terminal 1 valet']);
  const unresolved = [];
  for (const r of records.roads) {
    const nm = normName(r.name);
    const ids = new Set();
    for (const [k, v] of byName) if (k && (nm === k || nm.includes(k) || k.includes(nm))) v.forEach((i) => ids.add(i));
    for (const x of (r.ref ?? '').split(/[;,]/)) if (x.trim() && byRef.has(normRef(x))) byRef.get(normRef(x)).forEach((i) => ids.add(i));
    if (!ids.size) unresolved.push(nm);
  }
  assert.deepEqual(unresolved.sort(), [...KNOWN_OUTSIDE].sort(), 'road records with no OSM way');
  const frame = await loadFrame();
  for (const i of records.interchanges) {
    const [E, N] = frame.project(i.lon, i.lat);
    const x = frame.WELCOME_X + E * frame.MILE_M;
    const z = frame.WELCOME_Z - N * frame.MILE_M;
    const near = ways.filter((w) => w.pts.some(([px, pz]) => Math.hypot(px - x, pz - z) < 300));
    assert.ok(near.length >= 2, `interchange "${i.name}": ${near.length} ways within 300 m`);
  }
});

// ---------------------------------------------------------------- E guards

const ENTRY = 'src/main.ts';

/** Static imports reachable from a file (relative specifiers only); dynamic import() is not followed: a lazy load behind a flag is not "loaded". */
function staticGraph(entry) {
  const seen = new Set();
  const stack = [entry];
  while (stack.length) {
    const rel = stack.pop();
    if (seen.has(rel) || !fs.existsSync(path.join(ROOT, rel))) continue;
    seen.add(rel);
    const text = code(rel);
    for (const m of text.matchAll(/(?:^|\n)\s*(?:import|export)\s[^;'"]*?from\s+['"]([^'"]+)['"]|(?:^|\n)\s*import\s+['"]([^'"]+)['"]/g)) {
      const spec = m[1] ?? m[2];
      if (!spec.startsWith('.')) continue;
      const base = path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec));
      for (const cand of [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}/index.ts`]) {
        if (fs.existsSync(path.join(ROOT, cand)) && fs.statSync(path.join(ROOT, cand)).isFile()) {
          stack.push(cand);
          break;
        }
      }
    }
  }
  return seen;
}

test('E2 the game is unchanged: no module outside the generator imports roadGen or the tool, and the app entry reaches none of it statically', () => {
  // S1 (the first slice that draws a district) names its loader and its paint here. The loader is only ever reached by import() behind a flag
  // (?district=s1 and ?district=s2 now, ?map=real once streaming PR 5b lands); the next assertions check that the app entry reaches none of it statically.
  const ALLOWED_IMPORTERS = ['scripts/shop-yards.mjs', 'scripts/verges.mjs', 'scripts/hand-homes.mjs', 'scripts/lost-homes.mjs', 'scripts/lost-buildings.mjs', 'scripts/open-ground.mjs', 'scripts/money-spots.mjs', 'src/districts/exitSignPlan.ts', 'src/world/laneMap.ts', 'src/districts/s1Boulevard.district.ts', 'src/districts/s1Median.ts', 'src/districts/hydrantPlan.ts', 'src/districts/s2TownSquare.district.ts', 'src/districts/stripRoads.district.ts', 'src/districts/roadPlan.ts', 'src/districts/roadUnderlay.ts', 'src/districts/roadPlanner.ts', 'src/districts/roadSources.ts', 'src/districts/stripStreetPlan.ts', 'src/districts/downtownRoads.district.ts', 'src/districts/southPlan.ts', 'src/districts/southRoads.district.ts', 'src/districts/stripStreet.ts', 'src/world/realTraffic.ts', 'src/districts/stripClip.ts', 'src/districts/medianEnds.ts', 'src/districts/stripTiles.ts', 'src/districts/laneClear.ts', 'src/districts/stripCrossings.ts', 'src/world/roadKit.ts', 'src/world/roadStack.ts', 'src/districts/verge.ts', 'src/districts/fremontPlan.ts', 'src/districts/airport.district.ts', 'src/districts/airportPlan.ts', 'src/districts/airportRoads.district.ts', 'src/districts/airportWayfinding.ts', 'scripts/airport-bake.mjs', 'src/districts/openJunctions.ts', 'scripts/forecourts.mjs', 'scripts/edge-map.mjs', 'src/districts/atGrade.ts', 'src/districts/seamRoads.ts', 'src/metro/cells.ts', 'src/metro/metroMap.ts', 'src/metro/metroRoads.ts', 'scripts/metro-map.mjs', 'scripts/chain-places.mjs', 'src/districts/rampMerges.ts', 'scripts/crossing-axes.mjs'];
  const importers = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.posix.join(dir, e.name);
      if (e.isDirectory()) {
        if (!['node_modules', 'dist', '.git', 'data'].includes(e.name)) walk(rel);
      } else if (/\.(ts|tsx|js|mjs)$/.test(e.name) && !rel.startsWith('src/world/roadgen/') && rel !== 'src/world/roadGen.ts' && !rel.startsWith('checks/unit/') && !rel.startsWith('scripts/osm') && rel !== 'scripts/roadgen-plan.mjs' && rel !== 'scripts/street-spots.mjs' && rel !== 'scripts/grounds.mjs') {
        if (/roadGen|roadgen|osm-frame|osm-fetch|osm-upload/.test(code(rel))) importers.push(rel);
      }
    }
  };
  for (const top of ['src', 'worker', 'scripts', 'public']) if (fs.existsSync(path.join(ROOT, top))) walk(top);
  assert.deepEqual(importers.filter((f) => !ALLOWED_IMPORTERS.includes(f)), [], 'a game module (or script) uses the road generator or the OSM tool');
  const graph = staticGraph(ENTRY);
  assert.ok(graph.size > 20, `the app entry reaches ${graph.size} files`);
  assert.ok(![...graph].some((f) => f.startsWith('src/world/roadgen/') || f === 'src/world/roadGen.ts'), 'the road generator is statically reachable from the app entry');
  assert.ok(!/roadgen|osm-frame|data\/osm/i.test(read('index.html')), 'index.html must not mention the generator or its data');
});

test('E3 flag off means unloaded: nothing under data/osm or the generator is imported statically, and the data folder is not served', () => {
  const graph = staticGraph(ENTRY);
  for (const f of graph) assert.ok(!/data\/osm|roadgen/i.test(code(f)), `${f} mentions the OSM data or the generator`);
  const gitignore = fs.existsSync(path.join(ROOT, '.gitignore')) ? read('.gitignore') : '';
  assert.ok(!/^public\/data\/osm/m.test(gitignore));
  assert.ok(!fs.existsSync(path.join(ROOT, 'public', 'data', 'osm')), 'data/osm lives outside public/: nothing is served unless a slice asks for it');
});

// E1 is a check for the pull request itself (a later PR legitimately changes other files), so it runs on request:
//   S0_PR1_BASE=origin/main node --test checks/unit/roadgen-data.test.mjs
const BASE = process.env.S0_PR1_BASE;
test('E1 paths: against the base, only added files under the S0 prefixes, plus the tsconfig line (PR check, set S0_PR1_BASE)', { skip: !BASE && 'set S0_PR1_BASE=origin/main to run this PR-time check' }, () => {
  const run = (args) => spawnSync('git', args, { encoding: 'utf8', cwd: ROOT });
  const diff = run(['diff', '--name-status', '--no-renames', BASE]);
  assert.equal(diff.status, 0, diff.stderr);
  const untracked = run(['ls-files', '--others', '--exclude-standard']).stdout.split('\n').filter(Boolean).map((f) => `A\t${f}`);
  const ALLOWED_ADD = [/^data\/osm\//, /^scripts\/osm[\w./-]*$/, /^scripts\/roadgen-plan\.mjs$/, /^src\/world\/roadgen\//, /^src\/world\/roadGen\.ts$/, /^checks\/unit\/(lib\/|fixtures\/osm-mini\/|roadgen-[\w-]+\.test\.mjs$)/, /^\.gitattributes$/];
  const ALLOWED_MODIFY = new Set(['tsconfig.json']); // allowImportingTsExtensions, so .ts imports type-check (the unit tests run these files with node's own type stripping)
  const bad = [];
  for (const line of [...diff.stdout.split('\n').filter(Boolean), ...untracked]) {
    const [status, file] = line.split('\t');
    if (status === 'A' && ALLOWED_ADD.some((re) => re.test(file))) continue;
    if (status === 'M' && ALLOWED_MODIFY.has(file)) continue;
    bad.push(line);
  }
  assert.deepEqual(bad, []);
  if (diff.stdout.includes('tsconfig.json')) {
    const d = run(['diff', BASE, '--', 'tsconfig.json']).stdout;
    assert.deepEqual(d.split('\n').filter((l) => /^[+-][^+-]/.test(l)).map((l) => l.replace(/^\+\s+/, '+').trim()), ['+"allowImportingTsExtensions": true,']);
  }
});
