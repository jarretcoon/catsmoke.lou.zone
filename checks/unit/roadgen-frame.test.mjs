// S0 PR 1, group A: the frame. The OSM tool and the road generator use the world frame's constants and nothing else.
// The frame is prod's src/world/realScale.ts (streaming PR 7a); the throwaway stub that stood in for it is gone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { loadFrame, parseOsm, quantise, toWorld, QUANTUM } from '../../scripts/osm-frame.mjs';
import { FIXTURE, ROOT, FLAT, buildDistrict, fixtureChunks, fixtureDistrict, synth, way } from './lib/roadgen-lib.mjs';

const FT = 0.3048;
const frame = await loadFrame();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const landmarks = JSON.parse(fs.readFileSync(path.join(FIXTURE, 'landmarks.json'), 'utf8')).landmarks;
const osm = parseOsm(fs.readFileSync(path.join(FIXTURE, 'osm', '2026-12-08', 'mini', 'mini.osm'), 'utf8'));

/** The sources of the tool and the generator (comments removed, so a number in a comment is not a number in the code). */
const SOURCES = ['scripts/osm-frame.mjs', 'src/world/roadGen.ts', ...fs.readdirSync(path.join(ROOT, 'src', 'world', 'roadgen')).map((f) => `src/world/roadgen/${f}`)];
const code = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

// lon/lat from a frame position: Newton's method on the module's own project (the inverse the module does not export).
function unproject(x, z) {
  const E = (x - frame.WELCOME_X) / frame.MILE_M;
  const N = (frame.WELCOME_Z - z) / frame.MILE_M;
  let lon = -115.1727735;
  let lat = 36.0820593;
  for (let i = 0; i < 8; i++) {
    const [e, n] = frame.project(lon, lat);
    const h = 1e-6;
    const [e1, n1] = frame.project(lon + h, lat);
    const [e2, n2] = frame.project(lon, lat + h);
    const a = (e1 - e) / h, b = (e2 - e) / h, c = (n1 - n) / h, d = (n2 - n) / h;
    const det = a * d - b * c;
    const de = E - e, dn = N - n;
    lon += (d * de - b * dn) / det;
    lat += (-c * de + a * dn) / det;
  }
  return [lon, lat];
}

// Vincenty's inverse formula on the WGS84 ellipsoid: metres between two lon/lat points (the reference for test 6).
function vincenty(lon1, lat1, lon2, lat2) {
  const a = 6378137, f = 1 / 298.257223563, b = (1 - f) * a;
  const rad = Math.PI / 180;
  const U1 = Math.atan((1 - f) * Math.tan(lat1 * rad)), U2 = Math.atan((1 - f) * Math.tan(lat2 * rad));
  const L = (lon2 - lon1) * rad;
  let lam = L;
  let sinSig, cosSig, sig, cos2a, cos2sm;
  for (let i = 0; i < 100; i++) {
    const sinLam = Math.sin(lam), cosLam = Math.cos(lam);
    sinSig = Math.hypot(Math.cos(U2) * sinLam, Math.cos(U1) * Math.sin(U2) - Math.sin(U1) * Math.cos(U2) * cosLam);
    if (sinSig === 0) return 0;
    cosSig = Math.sin(U1) * Math.sin(U2) + Math.cos(U1) * Math.cos(U2) * cosLam;
    sig = Math.atan2(sinSig, cosSig);
    const sinAlpha = (Math.cos(U1) * Math.cos(U2) * sinLam) / sinSig;
    cos2a = 1 - sinAlpha * sinAlpha;
    cos2sm = cos2a === 0 ? 0 : cosSig - (2 * Math.sin(U1) * Math.sin(U2)) / cos2a;
    const C = (f / 16) * cos2a * (4 + f * (4 - 3 * cos2a));
    const prev = lam;
    lam = L + (1 - C) * f * sinAlpha * (sig + C * sinSig * (cos2sm + C * cosSig * (-1 + 2 * cos2sm * cos2sm)));
    if (Math.abs(lam - prev) < 1e-12) break;
  }
  const u2 = (cos2a * (a * a - b * b)) / (b * b);
  const A = 1 + (u2 / 16384) * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)));
  const B = (u2 / 1024) * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
  const dSig = B * sinSig * (cos2sm + (B / 4) * (cosSig * (-1 + 2 * cos2sm * cos2sm) - (B / 6) * cos2sm * (-3 + 4 * sinSig * sinSig) * (-3 + 4 * cos2sm * cos2sm)));
  return b * A * (sig - dSig);
}

test('A0 the frame module is src/world/realScale.ts, carries the numbers of FRAMES.md and a module without them is rejected', async () => {
  assert.ok(!fs.existsSync(path.join(ROOT, 'scripts', 'osm', 'realScale.stub.mjs')), 'the stub is gone: the tool reads the real file');
  assert.ok(fs.existsSync(path.join(ROOT, 'src', 'world', 'realScale.ts')));
  assert.equal(frame.WELCOME_X, -8);
  assert.equal(frame.WELCOME_Z, 3644);
  assert.equal(frame.MILE_M, 1609.34);
  const [E, N] = frame.project(-115.1727735, 36.0820593);
  assert.ok(Math.abs(E) < 1e-9 && Math.abs(N) < 1e-9, 'the Welcome sign is the origin of the local frame');
  const bad = path.join(ROOT, 'checks', 'unit', 'lib', 'not-a-frame.tmp.mjs');
  fs.writeFileSync(bad, 'export const WELCOME_X = 0;\n');
  try {
    await assert.rejects(loadFrame(bad), /does not export/);
  } finally {
    fs.rmSync(bad, { force: true });
  }
});

test('A1 ten landmarks round-trip through the tool within 3 ft both ways', () => {
  const ids = landmarks.map((l) => l.id).sort();
  assert.deepEqual(ids, ['allegiant-stadium', 'bellagio-fountains', 'caesars-palace', 'luxor', 'mandalay-bay', 'strat', 'terminal-1', 'venetian', 'welcome-sign', 'wynn']);
  for (const l of landmarks) {
    const w = toWorld(frame, l.lon, l.lat);
    const x = quantise(w.x);
    const z = quantise(w.z);
    const [lon, lat] = unproject(x, z);
    const [E0, N0] = frame.project(l.lon, l.lat);
    const [E1, N1] = frame.project(lon, lat);
    const back = Math.hypot(E1 - E0, N1 - N0) * frame.MILE_M;
    assert.ok(back < 3 * FT, `${l.id}: lon/lat to chunk coordinates and back moved ${back.toFixed(3)} m`);
    const [x2, z2] = [quantise(toWorld(frame, lon, lat).x), quantise(toWorld(frame, lon, lat).z)];
    assert.ok(Math.hypot(x2 - x, z2 - z) < 3 * FT, `${l.id}: chunk coordinates to lon/lat and back moved`);
  }
  const sign = landmarks.find((l) => l.id === 'welcome-sign');
  const w = toWorld(frame, sign.lon, sign.lat);
  assert.ok(Math.abs(w.x - frame.WELCOME_X) < 0.01 && Math.abs(w.z - frame.WELCOME_Z) < 0.01, 'the Welcome sign sits at the frame origin');
  const zOf = Object.fromEntries(landmarks.map((l) => [l.id, toWorld(frame, l.lon, l.lat).z]));
  const north = ['welcome-sign', 'mandalay-bay', 'luxor', 'bellagio-fountains', 'caesars-palace', 'venetian', 'wynn', 'strat'];
  for (let i = 1; i < north.length; i++) assert.ok(zOf[north[i]] < zOf[north[i - 1]], `${north[i]} lies north (smaller z) of ${north[i - 1]}`);
});

test('A2 one source: every chunk coordinate is the frame module\'s project, origin and mile, rounded to 1 cm, and nothing else', () => {
  let checked = 0;
  for (const c of fixtureChunks()) {
    assert.deepEqual(c.frame, { x0: frame.WELCOME_X, z0: frame.WELCOME_Z, mile_m: frame.MILE_M, quantum: QUANTUM });
    for (const w of c.ways) {
      w.nodes.forEach((id, i) => {
        const n = osm.nodes.get(id);
        const [E, N] = frame.project(n.lon, n.lat);
        assert.equal(w.pts[i][0], quantise(frame.WELCOME_X + E * frame.MILE_M), `way/${w.id} node ${id} x`);
        assert.equal(w.pts[i][1], quantise(frame.WELCOME_Z - N * frame.MILE_M), `way/${w.id} node ${id} z`);
        checked++;
      });
    }
    for (const n of c.nodes) {
      const o = osm.nodes.get(n.id);
      const [E, N] = frame.project(o.lon, o.lat);
      assert.equal(n.x, quantise(frame.WELCOME_X + E * frame.MILE_M));
      assert.equal(n.z, quantise(frame.WELCOME_Z - N * frame.MILE_M));
    }
  }
  assert.ok(checked > 1000, `only ${checked} nodes checked`);
});

test('A3 no constants of its own: no literal of the frame in the tool or the generator, one frame file named', () => {
  const hits = [];
  for (const rel of SOURCES) {
    const text = code(rel);
    for (const re of [/(?<![\w.])3644(?![\w.])/, /(?<![\w.])1609\.34(?![\w.])/, /(?<![\w.])0\.3048(?![\w.])/, /(?<![\w.)\]]\s*)-\s*8(?![\w.])/, /(?<![\w.])3\.28084(?![\w.])/]) {
      const m = re.exec(text);
      if (m) hits.push(`${rel}: ${m[0]}`);
    }
  }
  assert.deepEqual(hits, [], 'literals of the world frame found');
  const tool = read('scripts/osm-frame.mjs');
  assert.equal(tool.match(/realScale\.ts/g)?.length, 1, 'the tool names the frame module exactly once');
  for (const rel of SOURCES.filter((s) => s.startsWith('src/'))) assert.ok(!/realScale/.test(code(rel)), `${rel}: the generator takes the ground as an argument and never imports the frame`);
});

test('A4 no projlib: the import graph of the tool and the generator never reaches it or a nearest-segment projection', () => {
  const seen = new Set();
  const stack = ['scripts/osm-frame.mjs', 'src/world/roadGen.ts'];
  while (stack.length) {
    const rel = stack.pop();
    if (seen.has(rel)) continue;
    seen.add(rel);
    const text = code(rel);
    for (const m of text.matchAll(/(?:import|export)\s[^;]*?from\s+['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const spec = m[1] ?? m[2];
      assert.ok(!/projlib|projection/i.test(spec), `${rel} imports ${spec}`);
      if (spec.startsWith('.')) stack.push(path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec)));
    }
  }
  assert.ok(seen.size >= 12, `walked ${seen.size} files`);
  for (const rel of seen) assert.ok(!/projlib|nearestSegment|nearestRoad|snapToRoad/i.test(code(rel)), `${rel} mentions a projection library or a nearest-segment projection`);
});

test('A5 ground comes from R.y: every vertex is the ground function plus its authored offset', () => {
  const slope = { y: (x) => 0.001 * x };
  const flat = fixtureDistrict({ ground: FLAT });
  const hill = fixtureDistrict({ ground: slope });
  assert.equal(flat.parts.length, hill.parts.length);
  const BOXED = /^(pole|signal|gate|pier|abutment|steel|sign|tie)$/; // set up from one ground sample at the centre of the box
  let worst = 0;
  let worstBox = 0;
  let n = 0;
  const walls = [];
  flat.parts.forEach((p, k) => {
    const q = hill.parts[k];
    assert.equal(p.id, q.id);
    assert.ok(!/ground|terrain/i.test(p.material), `${p.id}: the generator adds no ground plane`);
    // A guard wall starts where the road beside it is 0.85 m lower: on a slope that can be two yards sooner or later, and then the two walls cannot be laid side by side.
    if (p.material === 'parapet' && p.positions.length !== q.positions.length) {
      walls.push(p.id);
      return;
    }
    assert.equal(p.positions.length, q.positions.length, p.id);
    for (let i = 0; i < p.positions.length; i += 3) {
      const x = p.positions[i] + flat.origin.x;
      const dy = q.positions[i + 1] - p.positions[i + 1];
      const err = Math.abs(dy - 0.001 * x);
      if (BOXED.test(p.material)) worstBox = Math.max(worstBox, err);
      else worst = Math.max(worst, err);
      n++;
    }
  });
  // Surfaces take the ground at the vertex (float32 only); a box (pole, pier, gantry beam) takes it at its centre, up to 12 m from a corner.
  assert.ok(walls.length <= 2, `guard walls that are not the same on a slope: ${walls.join(', ')}`);
  assert.ok(worst < 1e-3, `a surface vertex is ${worst} m off the ground function plus its offset`);
  assert.ok(worstBox < 2e-2, `a box vertex is ${worstBox} m off`);
  assert.ok(n > 50000);
  let min = Infinity;
  for (const p of flat.parts) for (let i = 1; i < p.positions.length; i += 3) min = Math.min(min, p.positions[i]);
  assert.ok(min >= -15 && min <= 0, `lowest authored offset ${min}`);
});

test('A6 lengths: the chunk polyline of a long way matches the geodesic sum of its OSM segments (0.05 percent to 3 miles, 0.2 percent beyond)', () => {
  const ways = fixtureChunks().flatMap((c) => c.ways).map((w) => {
    let len = 0;
    let geo = 0;
    let far = 0;
    for (let i = 1; i < w.pts.length; i++) {
      len += Math.hypot(w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]);
      const a = osm.nodes.get(w.nodes[i - 1]);
      const b = osm.nodes.get(w.nodes[i]);
      geo += vincenty(a.lon, a.lat, b.lon, b.lat);
    }
    for (const p of w.pts) far = Math.max(far, Math.hypot(p[0] - frame.WELCOME_X, p[1] - frame.WELCOME_Z) / frame.MILE_M);
    return { id: w.id, name: w.tags.name ?? w.cls, len, geo, far };
  }).filter((w) => w.geo > 500).sort((a, b) => b.geo - a.geo).slice(0, 8);
  assert.ok(ways.length >= 5 && ways[0].geo > 1500, 'the fixture carries long ways');
  assert.ok(ways.some((w) => w.far > 3), 'at least one long way reaches past 3 miles');
  for (const w of ways) {
    const limit = w.far <= 3 ? 0.0005 : 0.002;
    const err = Math.abs(w.len - w.geo) / w.geo;
    assert.ok(err < limit, `way/${w.id} ${w.name}: ${(err * 100).toFixed(4)} percent off over ${w.geo.toFixed(0)} m (${w.far.toFixed(1)} miles out)`);
  }
});

// The generator never sees the frame: a way shifted along x by an exact amount builds the same geometry (a guard against a hidden origin).
test('A7 the generator holds no origin of its own: translating the ways translates the district', () => {
  const w = way(1, [[100, 100], [220, 100], [300, 160], [420, 160]], { name: 'A Road', lanes: '2' }, 'primary');
  const a = synth([w], { origin: { x: 100, z: 100 } });
  const b = synth([way(1, w.pts.map(([x, z]) => [x + 4096, z + 8192]), w.tags, 'primary')], { origin: { x: 4196, z: 8292 } });
  assert.equal(a.parts.length, b.parts.length);
  a.parts.forEach((p, i) => assert.deepEqual([...p.positions], [...b.parts[i].positions]));
  assert.equal(buildDistrict({ id: 'e', sets: [], ground: FLAT }).parts.length, 0);
});
