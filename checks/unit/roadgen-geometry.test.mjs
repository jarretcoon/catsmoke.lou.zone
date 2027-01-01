// S0 PR 1, group C: the geometry of the primitives, as pure numbers (no GPU, no network). The fixture is real OSM; the synthetic
// cases (bends, an overpass, a rail bridge, a level crossing, a braided ramp) are built in memory so the numbers are exact.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { C, SIGN_PLACEMENT_IDS, SIGN_ROWS, bendDeg, buildNet, cellRect, cellUV, lanesOf, miter, primOf, rowsOf, specsOf, straightRoad } from '../../src/world/roadGen.ts';
import { STEEPER } from '../../src/world/roadgen/levels.ts';
import { splitsApart } from '../../src/world/roadgen/splits.ts';
import { FLAT, ROOT, budgetOf, buildDistrict, crossings, fixtureChunks, fixtureDistrict, heightAt, sha, synth, vertices, way } from './lib/roadgen-lib.mjs';

const FT = 0.3048;

// ---------------------------------------------------------------- small measuring helpers

const range = (xs) => [Math.min(...xs), Math.max(...xs)];
/** Bounding box of a part in district-local coordinates. */
function bbox(p) {
  const xs = [], ys = [], zs = [];
  for (let i = 0; i < p.positions.length; i += 3) {
    xs.push(p.positions[i]);
    ys.push(p.positions[i + 1]);
    zs.push(p.positions[i + 2]);
  }
  return { x: range(xs), y: range(ys), z: range(zs) };
}
/** Area of a part's triangles projected onto the ground plane. */
function areaXZ(p) {
  let a = 0;
  for (let t = 0; t < p.indices.length; t += 3) {
    const [i, j, k] = [p.indices[t] * 3, p.indices[t + 1] * 3, p.indices[t + 2] * 3];
    const q = p.positions;
    a += Math.abs((q[j] - q[i]) * (q[k + 2] - q[i + 2]) - (q[k] - q[i]) * (q[j + 2] - q[i + 2])) / 2;
  }
  return a;
}
/** Normal of triangle t of a part. */
function normal(p, t) {
  const [a, b, c] = [0, 1, 2].map((k) => p.indices[t * 3 + k] * 3);
  const q = p.positions;
  const u = [q[b] - q[a], q[b + 1] - q[a + 1], q[b + 2] - q[a + 2]];
  const v = [q[c] - q[a], q[c + 1] - q[a + 1], q[c + 2] - q[a + 2]];
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}
const ownParts = (d, id) => d.parts.filter((p) => p.entity === id);

/** A set of synthetic ways that exercises most of the generator: a divided arterial pair with a bend, an overpass, a rail line. */
function dyadicScene(dx = 0, dz = 0) {
  const P = (pts) => pts.map(([x, z]) => [x + dx, z + dz]);
  return [
    way(1, P([[0, 40], [200, 40], [400, 104]]), { name: 'Pair Street', oneway: 'yes', lanes: '2', lit: 'yes' }, 'primary'),
    way(2, P([[400, 64], [200, 0], [0, 0]]), { name: 'Pair Street', oneway: 'yes', lanes: '2', lit: 'yes' }, 'primary'),
    way(3, P([[200, -200], [200, -64], [200, 64], [200, 200]]), { name: 'Cross Street', lanes: '2', bridge: 'yes', layer: '1' }, 'secondary', 'road', [30, 31, 32, 33]),
    way(4, P([[200, -500], [200, -200]]), { name: 'Cross Street', lanes: '2' }, 'secondary', 'road', [34, 30]),
    way(5, P([[200, 200], [200, 500]]), { name: 'Cross Street', lanes: '2' }, 'secondary', 'road', [33, 35]),
    way(6, P([[-200, 320], [100, 320], [400, 352]]), { name: 'Union Pacific Railroad' }, 'rail', 'rail'),
    way(7, P([[100, 200], [100, 440]]), { name: 'Rail Cross Road', lanes: '2' }, 'residential', 'road', [60, 61]),
  ];
}

// ---------------------------------------------------------------- C0 integrity (not on the list: it protects every other test)

test('C0 every part is sound: finite numbers, indices in range, no empty part, ids unique, entities of every part exist', () => {
  for (const d of [fixtureDistrict(), synth(dyadicScene())]) {
    const entities = new Set(d.entities.map((e) => e.id));
    const ids = new Set();
    assert.equal(new Set(d.entities.map((e) => e.id)).size, d.entities.length, 'entity ids are unique');
    for (const p of d.parts) {
      assert.ok(!ids.has(p.id), `part id ${p.id} twice`);
      ids.add(p.id);
      assert.ok(p.indices.length > 0 && p.indices.length % 3 === 0, `${p.id} is empty or not triangles`);
      assert.equal(p.positions.length / 3, p.uvs.length / 2, `${p.id} has a UV for every vertex`);
      assert.ok(p.positions.every(Number.isFinite) && p.uvs.every(Number.isFinite), `${p.id} has a NaN`);
      assert.ok(p.indices.every((i) => i < p.positions.length / 3), `${p.id} has an index out of range`);
      assert.ok(entities.has(p.entity), `${p.id} belongs to ${p.entity}, which is not declared`);
    }
  }
});

// ---------------------------------------------------------------- C1 the straight span is the two-node case

test('C1 P9, P10 and P11 on a two-node way give the same cross-section and area as the same road with a node in the middle, and as straightRoad', () => {
  const cases = {
    P11: [(pts) => [way(1, pts, { name: 'Local St', lanes: '2' }, 'residential')], 'way/1'],
    P10: [(pts) => [way(1, pts, { name: 'Big St', lanes: '5', 'lanes:both_ways': '1' }, 'primary')], 'way/1'],
    P9: [(pts) => [way(1, pts.map(([x, z]) => [x, z + 40]), { name: 'Pair St', oneway: 'yes', lanes: '2' }, 'primary'), way(2, pts.map(([x, z]) => [x, z]).reverse(), { name: 'Pair St', oneway: 'yes', lanes: '2' }, 'primary')], 'way/1'],
  };
  for (const [prim, [make, id]] of Object.entries(cases)) {
    const two = synth(make([[0, 0], [240, 0]]));
    const three = synth(make([[0, 0], [120, 0], [240, 0]]));
    assert.equal(two.entities.find((e) => e.id === id).prim, prim);
    const A = ownParts(two, id);
    const B = ownParts(three, id);
    assert.deepEqual(A.map((p) => p.material), B.map((p) => p.material), `${prim}: same materials`);
    A.forEach((p, i) => {
      const [bp, bq] = [bbox(p), bbox(B[i])];
      for (const axis of ['x', 'y', 'z']) for (let k = 0; k < 2; k++) assert.ok(Math.abs(bp[axis][k] - bq[axis][k]) < 1e-3, `${prim} ${p.material} ${axis}`);
      const [ap, aq] = [areaXZ(p), areaXZ(B[i])];
      assert.ok(Math.abs(ap - aq) <= 1e-5 * Math.max(1, ap), `${prim} ${p.material}: area ${ap} against ${aq}`);
    });
  }
  const tags = { name: 'Big St', lanes: '5', 'lanes:both_ways': '1' };
  const a = straightRoad([0, 0], [240, 0], tags, 'primary', 1);
  const b = synth([way(1, [[0, 0], [240, 0]], tags, 'primary')], { origin: { x: 0, z: 0 } });
  assert.equal(a.parts.length, b.parts.length);
  a.parts.forEach((p, i) => assert.deepEqual([...p.positions], [...b.parts[i].positions]));
});

// ---------------------------------------------------------------- C2 bends

test('C2 bends of 1, 21, 27, 62 and 90 degrees: the segments join without a gap or fold, at full width; a sharp one with no room beside it is capped', () => {
  const half = 4; // half carriageway width used for the width check
  assert.equal(C.MITER_CAP_DEG, 30);
  for (const [deg, arm] of [[1, 200], [21, 200], [27, 200], [62, 200], [90, 200], [90, 24], [62, 14]]) {
    const t = (deg * Math.PI) / 180;
    const pts = [[0, 0], [arm, 0], [arm + arm * Math.cos(t), arm * Math.sin(t)]];
    assert.ok(Math.abs(bendDeg(pts, 1) - deg) < 1e-9);
    const rows = rowsOf(pts);
    const end = rows[0][rows[0].length - 1];
    const start = rows[1][0];
    for (const k of ['x', 'z', 'mx', 'mz']) assert.ok(Math.abs(end[k] - start[k]) < 0.01, `${deg} deg: ${k} differs by ${end[k] - start[k]} at the join`);
    const m = miter(pts, 1);
    const n0 = [0, -1]; // left of a way heading +x
    const across = m[0] * n0[0] + m[1] * n0[1]; // 1 means the miter keeps exactly the nominal width across the first segment
    const width = 2 * half * across;
    if (arm > 100) assert.ok(Math.abs(width - 2 * half) / (2 * half) < 0.01, `${deg} deg: width ${width} of ${2 * half}`);
    else {
      assert.ok(Math.hypot(...m) <= C.MITER_LIMIT + 1e-9, `${deg} deg: the miter is capped`);
      assert.ok(width < 2 * half * 0.99, `${deg} deg, ${arm} m: the capped join is narrower`);
    }
    // The built road: the two segments of the surface meet (vertex pairs at the join coincide) and no triangle is folded or flipped.
    const d = synth([way(1, pts, { name: 'Bend Rd', lanes: '2' }, 'residential')]);
    const surface = d.parts.find((p) => p.material.startsWith('road/'));
    const n0rows = rows[0].length;
    const j = n0rows * 2; // first vertex of the second segment's strip
    for (const [a, b] of [[j - 2, j], [j - 1, j + 1]]) {
      const [pa, pb] = [a, b].map((v) => [surface.positions[v * 3], surface.positions[v * 3 + 1], surface.positions[v * 3 + 2]]);
      assert.ok(Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]) < 0.01, `${deg} deg: gap at the join`);
    }
    for (let k = 0; k < surface.indices.length / 3; k++) assert.ok(normal(surface, k)[1] > 0, `${deg} deg: triangle ${k} of the surface faces down or is folded`);
  }
});

// ---------------------------------------------------------------- C3 per-segment values

const recordsFile = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'osm', 'south-roads.json'), 'utf8'));
const strip = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/\b(north|south|east|west)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

test('C3 lanes, median and carriageway width per segment match the road records and the OSM tags', () => {
  const ways = fixtureChunks().flatMap((c) => c.ways);
  const net = buildNet(ways, []);
  const byName = new Map(recordsFile.roads.map((r) => [strip(r.name), r]));
  // Records whose text states the lanes per direction and says OSM carries them: the typical way of that road in the fixture must be
  // drawn with exactly that many lanes per direction, and no way of it more than one lane under or two over (turn pockets, auxiliary lanes).
  const EXPECT = { 'placid street': 1, 'west mandalay bay road': 2, 'frank sinatra drive': 2, 'hidden well road': 2, 'george crockett road': 2, 'swenson street': 1, 'terminal 1 departures': 1, 'kitty hawk way': 1 };
  const agree = new Map();
  for (const w of ways) {
    const key = strip(w.tags.name ?? '');
    if (!(key in EXPECT)) continue;
    const rec = byName.get(key);
    assert.ok(rec && /OSM|one-way/.test(rec.lanes_each_way), `${key}: the record states lanes from OSM`);
    const oneway = w.tags.oneway === 'yes';
    const lanes = lanesOf(w);
    const perDirection = oneway ? lanes : lanes / 2;
    assert.ok(perDirection >= EXPECT[key] - 1 && perDirection <= EXPECT[key] + 2, `${w.id} ${key}: ${lanes} lanes, oneway ${oneway}, the record says ${EXPECT[key]} per direction`);
    if (perDirection === EXPECT[key]) agree.set(key, (agree.get(key) ?? 0) + 1);
    const specs = specsOf(w, primOf(w, net), net);
    assert.equal(specs.length, w.pts.length - 1, 'one value per original segment');
    for (const s of specs) assert.equal(s.lanes, lanes);
  }
  assert.ok(agree.size >= 6, `only ${[...agree.keys()]} of the records have a way that agrees in the fixture`);
  // Medians: per segment, the gap between the centre lines minus the two half widths (at least MEDIAN_MIN_M), exactly as drawn. Halves further apart than
  // MEDIAN_MAX_M are two streets with what lies between them.
  let medians = 0;
  for (const [id, p] of net.pair) {
    const w = net.byId.get(id);
    const specs = specsOf(w, 'P9', net);
    specs.forEach((s, i) => {
      const pw = specsOf(net.byId.get(p.by[i]), 'P9', net)[0].width;
      const between = Math.max(C.MEDIAN_MIN_M, p.gap[i] - (s.width + pw) / 2);
      assert.ok(Math.abs(s.median - (between > C.MEDIAN_MAX_M ? 0 : between)) < 1e-9);
      assert.ok(Math.abs(s.width - s.lanes * C.LANE_M) < 1e-9 || w.tags.width, `${id}: width of ${s.lanes} lanes`);
      medians++;
    });
  }
  assert.ok(medians > 50, `only ${medians} median values checked`);
  // And as drawn: two carriageways 20 m apart, 2 lanes each, meet exactly in the middle of the median; a bend changes it per segment.
  const north = way(2, [[300, 0], [200, 0], [0, 0]], { name: 'Pair St', oneway: 'yes', lanes: '2' }, 'primary');
  const south = way(1, [[0, 20], [200, 20], [300, 26]], { name: 'Pair St', oneway: 'yes', lanes: '2' }, 'primary');
  const d = synth([south, north], { origin: { x: 0, z: 0 } });
  const med = ownParts(d, 'way/1').find((p) => p.material === 'median');
  const road = ownParts(d, 'way/1').find((p) => p.material.startsWith('road/'));
  const [zr0, zr1] = range([...vertices(d, road)].filter((v) => v[0] < 150).map((v) => v[2]));
  assert.ok(Math.abs(zr1 - zr0 - 2 * C.LANE_M) < 1e-3, `carriageway width ${zr1 - zr0}`);
  const [zm0] = range([...vertices(d, med)].filter((v) => v[0] < 150).map((v) => v[2]));
  assert.ok(Math.abs(zm0 - (10 - C.MEDIAN_LAP_M)) < 1e-3, `the median of the first segment reaches the middle of the gap and laps ${C.MEDIAN_LAP_M} m past it, so no crack opens between the halves (z ${zm0})`);
  const [zm1] = range([...vertices(d, med)].filter((v) => v[0] > 230).map((v) => v[2])); // past the rounded bend
  assert.ok(zm1 > zm0 + 0.5, `the second segment, where the carriageways drift apart, draws a different median (z ${zm1} against ${zm0})`);
});

test('C3b a median is as wide as the gap beside it, wherever the map cuts the two sides into pieces', () => {
  // one side in one piece, the other in three, cut where the first one is not
  const tags = { name: 'Pieces Blvd', oneway: 'yes', lanes: '3' };
  const west = way(1, [[0, 0], [100, 0], [200, 0], [300, 0], [400, 0]], tags, 'primary');
  const east = [way(2, [[400, 14], [260, 14]], tags, 'primary'), way(3, [[260, 14], [130, 14]], tags, 'primary'), way(4, [[130, 14], [0, 14]], tags, 'primary')];
  const net = buildNet([west, ...east], []);
  assert.deepEqual(net.pair.get(1).gap, [14, 14, 14, 14]);
  assert.deepEqual(net.pair.get(1).by, [4, 3, 3, 2], 'each stretch goes by the piece beside it');
  for (const s of specsOf(west, 'P9', net)) assert.ok(Math.abs(s.median - (14 - 3 * C.LANE_M)) < 1e-9, `a median of ${s.median} m`);
  // it swelled to a hundred yards and lay on the other side's sidewalk
  const d = synth([west, ...east], { origin: { x: 0, z: 0 } });
  const med = ownParts(d, 'way/1').find((p) => p.material === 'median');
  assert.ok(Math.max(...[...vertices(d, med)].map((v) => Math.abs(v[2]))) < 7 + C.MEDIAN_LAP_M + 1e-3);
});

// ---------------------------------------------------------------- C4 clearances and grades

/** Every place a deck crosses over another road or rail way in plan, with the clearance under it. */
function clearances(d) {
  const ways = d.entities.filter((e) => e.role === 'road' || e.role === 'rail');
  const out = [];
  for (const a of ways) {
    for (const b of ways) {
      if (a === b) continue;
      for (const [x, z] of crossings(a.centre, b.centre)) {
        const ya = heightAt(a.centre, x, z, 0.01);
        const yb = heightAt(b.centre, x, z, 0.01);
        if (ya !== null && yb !== null && ya - yb > 1) out.push({ over: a, under: b, clear: ya - C.DECK_THICK_M - yb });
      }
    }
  }
  return out;
}

const overRoad = (railOver) => [
  way(1, [[0, 0], [400, 0]], { name: 'Under Rd', lanes: '4' }, 'primary'),
  way(2, [[200, -300], [200, -64], [200, 64], [200, 300]], railOver ? { name: 'Rail', bridge: 'yes', layer: '1' } : { name: 'Over St', lanes: '2', bridge: 'yes', layer: '1' }, railOver ? 'rail' : 'secondary', railOver ? 'rail' : 'road', [20, 21, 22, 23]),
];

test('C4 clearances and grades: 16.5 ft under every deck, ramps at most 6 percent, approaches at most 5, rail at most 1.2, centre lines continuous', () => {
  assert.ok(C.CLEARANCE_M >= 16.5 * FT);
  const fixture = fixtureDistrict();
  const found = clearances(fixture);
  assert.ok(found.length >= 20, `${found.length} crossings under decks in the fixture`);
  assert.ok(found.some((c) => c.over.prim === 'P3') && found.some((c) => c.over.prim === 'P20'), 'both a cross-street overpass and a rail line over a road are covered');
  for (const c of found) assert.ok(c.clear >= C.CLEARANCE_M - 1e-6, `${c.over.id} over ${c.under.id}: ${(c.clear / FT).toFixed(1)} ft`);
  for (const railOver of [false, true]) {
    const d = synth(overRoad(railOver));
    const [c] = clearances(d);
    assert.ok(c, 'the deck crosses the road');
    assert.ok(c.clear >= C.CLEARANCE_M - 1e-6, `${railOver ? 'rail over road' : 'road over road'}: ${(c.clear / FT).toFixed(2)} ft`);
    assert.equal(d.entities.find((e) => e.id === 'way/2').prim, railOver ? 'P20' : 'P3');
  }
  // Grades along every centre line, and what the limit is for each primitive.
  // (a road that has to keep level with the one beside it may climb one percent faster: levels.ts)
  const limit = (e) => (e.prim === 'P20' ? C.RAIL_APPROACH_GRADE : (/^P[4-8]$/.test(e.prim) ? C.MAX_RAMP_GRADE : C.MAX_APPROACH_GRADE) + STEEPER);
  let segments = 0;
  const scene = [fixture, synth(overRoad(false)), synth(overRoad(true)), synth(dyadicScene())];
  for (const d of scene) {
    for (const e of d.entities.filter((x) => x.role === 'road' || x.role === 'rail')) {
      for (let i = 0; i < e.centre.length - 1; i++) {
        const [a, b] = [e.centre[i], e.centre[i + 1]];
        const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
        if (l < 1e-6) continue;
        segments++;
        assert.ok(Math.abs(b[1] - a[1]) / l <= limit(e) + 1e-6, `${e.id} (${e.prim}) segment ${i}: grade ${(Math.abs(b[1] - a[1]) / l).toFixed(3)}`);
      }
    }
  }
  assert.ok(segments > 1000);
  // A ramp joins its road with a continuous centre line: at every node two ways share, x, z and height agree.
  // (but for a street's two one-way halves, which start beside its middle: checks/unit/roadsplits.test.mjs)
  const halves = new Set(splitsApart(fixtureChunks().flatMap((c) => c.ways)).splits.flatMap((s) => s.halves.map((h) => `${h.way}/${h.last}`)));
  const at = new Map();
  for (const w of fixtureChunks().flatMap((c) => c.ways)) {
    const e = fixture.entities.find((x) => x.id === `way/${w.id}`);
    // the drawn line has more points than the way has nodes where a bend is rounded: take the one at the node
    const nearest = (i) => e.centre.reduce((best, q) => (Math.hypot(q[0] - w.pts[i][0], q[2] - w.pts[i][1]) < Math.hypot(best[0] - w.pts[i][0], best[2] - w.pts[i][1]) ? q : best));
    const shared = (i) => Math.hypot(nearest(i)[0] - w.pts[i][0], nearest(i)[2] - w.pts[i][1]) < 1.01;
    const half = (i) => (i === 0 && halves.has(`${w.id}/false`)) || (i === w.nodes.length - 1 && halves.has(`${w.id}/true`));
    w.nodes.forEach((n, i) => shared(i) && !half(i) && (at.get(n) ?? at.set(n, []).get(n)).push({ id: e.id, k: e.kind, p: nearest(i), deck: e.deck }));
  }
  let joins = 0;
  for (const [n, list] of at) {
    for (let i = 1; i < list.length; i++) {
      if (list[i].k !== list[0].k) continue; // a road and a rail line crossing at a node are two layers, not a join
      if (list[i].deck !== list[0].deck && Math.abs(list[i].p[1] - list[0].p[1]) > 1e-6) continue; // a deck end meets its approach: checked below
      joins++;
      assert.ok(Math.hypot(list[i].p[0] - list[0].p[0], list[i].p[2] - list[0].p[2]) < 1e-6, `node ${n}: ${list[0].id} and ${list[i].id} meet in plan`);
      if (!list[i].deck && !list[0].deck) assert.ok(Math.abs(list[i].p[1] - list[0].p[1]) < 0.01, `node ${n}: ${list[0].id} and ${list[i].id} differ in height`);
    }
  }
  assert.ok(joins > 100);
  // A ramp that climbs to a deck reaches the deck's own height at the node they share.
  const flyover = fixture.entities.filter((e) => e.prim === 'P7');
  assert.ok(flyover.length >= 1 && flyover.every((e) => e.centre.every((p) => p[1] > 1)));
});

// ---------------------------------------------------------------- C5 rail

test('C5 rail (P20): gauge 4 ft 8.5 in, ballast wider than the ties, a continuous track through a level crossing with gate and signal entities, rail decks above road decks', () => {
  assert.ok(Math.abs(C.GAUGE_M - 56.5 * 0.0254) < 1e-3);
  const d = synth([way(1, [[0, 0], [60, 0], [120, 0]], { name: 'Test Line' }, 'rail', 'rail')]);
  const rail = ownParts(d, 'way/1').find((p) => p.material === 'rail');
  const zs = [...new Set([...vertices(d, rail)].map((v) => Number(v[2].toFixed(4))))].sort((a, b) => a - b);
  assert.equal(zs.length, 4, `rail heads at ${zs}`);
  assert.ok(Math.abs(zs[2] - zs[1] - C.GAUGE_M) < 1e-3, `inner edges ${zs[2] - zs[1]} m apart`);
  const ballast = ownParts(d, 'way/1').find((p) => p.material === 'ballast');
  const [bz0, bz1] = range([...vertices(d, ballast)].map((v) => v[2]));
  assert.ok(bz1 - bz0 > C.TIE_L + 1, `ballast ${bz1 - bz0} m wide, ties ${C.TIE_L} m`);
  assert.ok(Math.abs(C.TIE_L - 8.5 * 0.3048) < 1e-2, 'ties are 8 ft 6 in');
  // the ties are in the ballast's picture (roadKit.ts), laid by metres from the middle of the track: v is how far across, u how far along
  const across = [...ballast.uvs].filter((_, i) => i % 2);
  assert.ok(Math.abs(Math.min(...across) + Math.max(...across)) < 1e-3 && Math.abs(Math.max(...across) - (bz1 - bz0) / 2) < 1e-3, `the picture runs from ${Math.min(...across)} to ${Math.max(...across)} m across`);
  // A level crossing: one rail entity through the node, no split, plus gate and signal entities with ids.
  const nodes = [{ id: 555, x: 60, z: 0, tags: { railway: 'level_crossing', 'crossing:barrier': 'double_half' } }];
  const lc = synth([
    way(1, [[0, 0], [60, 0], [120, 0]], { name: 'Test Line' }, 'rail', 'rail', [554, 555, 556]),
    way(2, [[60, -80], [60, 0], [60, 80]], { name: 'Crossing Rd', lanes: '2' }, 'residential', 'road', [570, 555, 571]),
  ], { nodes });
  const track = lc.entities.find((e) => e.id === 'way/1');
  assert.equal(track.centre[0][0], 0);
  assert.equal(track.centre.at(-1)[0], 120, 'the track is one polyline through the crossing');
  assert.ok(Math.abs(track.centre[0][1]) < 1e-9 && Math.abs(track.centre.at(-1)[1]) < 1e-9, 'on its ballast away from the road');
  const inRoad = track.centre.filter((p) => Math.abs(p[0] - 60) < 6);
  assert.ok(inRoad.length && inRoad.every((p) => Math.abs(p[1] + C.CROSSING_SINK_M) < 1e-9), 'in the road the rail heads are flush with it');
  const have = new Set(lc.entities.map((e) => e.id));
  for (const id of ['node/555', 'node/555/gate#0', 'node/555/gate#1', 'node/555/signal#0', 'node/555/signal#1']) assert.ok(have.has(id), `${id} missing`);
  for (const id of ['node/555/gate#0', 'node/555/gate#1']) {
    assert.equal(lc.entities.find((e) => e.id === id).role, 'solid');
    assert.ok(lc.colliders.some((c) => c.entity === id), `${id} has a collider`);
  }
  assert.equal(lc.entities.find((e) => e.id === 'node/555').role, 'decor');
  assert.ok(!lc.colliders.some((c) => c.entity === 'node/555'), 'the crossing zone itself blocks nothing');
  // Its masts stand beside the road and clear of the track, also where the two meet at a slant.
  const slant = synth([
    way(1, [[-200, -100], [0, 0], [200, 100]], { name: 'Test Line' }, 'rail', 'rail', [554, 555, 556]),
    way(2, [[0, 80], [0, 0], [0, -80]], { name: 'Crossing Blvd', lanes: '4', oneway: 'yes' }, 'primary', 'road', [570, 555, 571]),
  ], { nodes: [{ id: 555, x: 0, z: 0, tags: { railway: 'level_crossing' } }] });
  for (const id of ['node/555/gate#0', 'node/555/gate#1']) {
    const [x, , z] = slant.entities.find((e) => e.id === id).at;
    assert.ok(Math.abs(x) > 4 * C.LANE_M / 2, `${id} is off the lanes: ${x}`);
    assert.ok(z > 0, `${id} is where the drivers of a one-way road see it before the track`);
    assert.ok(Math.abs(x * 100 - z * 200) / Math.hypot(200, 100) > 4, `${id} is clear of the track`);
  }
  // A rail bridge a quarter of a mile off does not hold the track up over the road.
  const down = synth([
    way(1, [[-700, 0], [-400, 0]], { bridge: 'yes', layer: '1' }, 'rail', 'rail', [550, 551]),
    way(3, [[-400, 0], [0, 0], [300, 0]], { name: 'Test Line' }, 'rail', 'rail', [551, 555, 556]),
    way(2, [[0, -80], [0, 0], [0, 80]], { name: 'Crossing Rd', lanes: '2' }, 'residential', 'road', [570, 555, 571]),
    way(4, [[-550, -80], [-550, 80]], {}, 'motorway', 'road', [580, 581]),
  ], { nodes: [{ id: 555, x: 0, z: 0, tags: { railway: 'level_crossing' } }] });
  const run = down.entities.find((e) => e.id === 'way/3').centre;
  assert.ok(Math.abs(run[0][1] - C.DECK_PER_LAYER_M) < 1e-6, 'it leaves the bridge at the deck');
  assert.ok(run.filter((p) => p[0] > -6).every((p) => p[1] <= 1e-9), 'and is down at the road and after it');
  for (let i = 1; i < run.length; i++) if (run[i][0] < -50) assert.ok(Math.abs(run[i][1] - run[i - 1][1]) <= 0.0201 * (run[i][0] - run[i - 1][0]), 'no steeper than it has to be');
  // A fixture crossing has the same pieces.
  const fx = fixtureDistrict();
  const crossingsInFixture = fx.entities.filter((e) => e.kind === 'level-crossing');
  assert.ok(crossingsInFixture.length >= 1);
  for (const c of crossingsInFixture) assert.ok(fx.entities.some((e) => e.id === `${c.id}/gate#0`) && fx.entities.some((e) => e.id === `${c.id}/signal#1`));
  // Rail over a road: the rail deck is above the road deck, never inside it (also in the clearance test of C4).
  const over = synth(overRoad(true));
  const [c] = clearances(over);
  assert.ok(c.over.id === 'way/2' && c.clear >= C.CLEARANCE_M - 1e-6);
});

// ---------------------------------------------------------------- C6 nothing pretends

test('C6 nothing pretends: colliders are drawn, barriers collide, gantries and poles declare decor or solid, decks stand on piers and abutments', () => {
  for (const d of [fixtureDistrict(), synth(dyadicScene())]) {
    const partIds = new Map(d.parts.map((p) => [p.id, p]));
    const ent = new Map(d.entities.map((e) => [e.id, e]));
    for (const c of d.colliders) {
      assert.ok(partIds.get(c.part)?.indices.length > 0, `${c.id}: no visible mesh ${c.part}`);
      assert.ok(ent.has(c.entity), `${c.id}: entity ${c.entity} is not declared`);
      assert.notEqual(ent.get(c.entity).role, 'decor', `${c.id}: a decor entity blocks the player`);
    }
    for (const e of d.entities) {
      assert.ok(['road', 'rail', 'decor', 'solid'].includes(e.role), `${e.id} has no declared role`);
      if (e.prim === 'P15' || e.prim === 'P16') assert.ok(e.role === 'decor' || e.role === 'solid', `${e.id} (${e.prim}) must declare decor or solid`);
      if (e.role === 'solid') assert.ok(d.colliders.some((c) => c.entity === e.id), `${e.id} is solid but nothing collides`);
      if (e.prim === 'P17') assert.ok(d.colliders.some((c) => c.entity === e.id) && d.parts.some((p) => p.entity === e.id), `${e.id}: a barrier is drawn and collides`);
    }
    // Every deck is carried: along each deck, no point is more than PIER_SPACING_M from a pier or abutment, its own or, where one deck goes on as
    // another, the one they share. A pier may stand up to 12 m off its even place, to be out of the lanes below.
    const supports = d.entities.filter((s) => s.kind === 'pier' || s.kind === 'abutment');
    for (const e of d.entities.filter((x) => x.deck)) {
      const along = [0];
      for (let i = 1; i < e.centre.length; i++) along.push(along[i - 1] + Math.hypot(e.centre[i][0] - e.centre[i - 1][0], e.centre[i][2] - e.centre[i - 1][2]));
      for (let s = 0; s <= e.length; s += 5) {
        let nearest = Infinity;
        for (const sup of supports) nearest = Math.min(nearest, Math.hypot(sup.at[0] - atArc(e.centre, along, s)[0], sup.at[2] - atArc(e.centre, along, s)[2]));
        assert.ok(nearest <= C.PIER_SPACING_M + 12.5, `${e.id}: ${nearest.toFixed(1)} m from the nearest support at arc ${s}`);
      }
    }
  }
  const d = synth(dyadicScene());
  assert.ok(d.entities.some((e) => e.prim === 'P16') && d.entities.some((e) => e.prim === 'P17') && d.entities.some((e) => e.deck));
});

function atArc(centre, along, s) {
  let i = 0;
  while (i < centre.length - 2 && along[i + 1] < s) i++;
  const f = along[i + 1] > along[i] ? Math.max(0, Math.min(1, (s - along[i]) / (along[i + 1] - along[i]))) : 0;
  return [centre[i][0] + (centre[i + 1][0] - centre[i][0]) * f, 0, centre[i][2] + (centre[i + 1][2] - centre[i][2]) * f];
}

// ---------------------------------------------------------------- C7 sign atlas

test('C7 sign atlas (P15): 2,048 x 2,048, 60 to 70 cells, no overlap, no empty cell with a data row, ids and placements one to one, stable', () => {
  assert.equal(C.ATLAS_SIZE, 2048);
  assert.ok(SIGN_ROWS.length >= 60 && SIGN_ROWS.length <= 70, `${SIGN_ROWS.length} cells`);
  const cells = new Set();
  const rects = [];
  for (const r of SIGN_ROWS) {
    assert.ok(Number.isInteger(r.cell) && !cells.has(r.cell), `cell ${r.cell} used twice`);
    cells.add(r.cell);
    assert.ok(r.lines.length >= 1 && r.lines.every((l) => l.trim().length > 0), `${r.id} has an empty legend`);
    const [x, y, w, h] = cellRect(r.cell);
    assert.ok(x >= 0 && y >= 0 && x + w <= 2048 && y + h <= 2048, `${r.id} is outside the atlas`);
    for (const o of rects) assert.ok(x + w <= o[0] || o[0] + o[2] <= x || y + h <= o[1] || o[1] + o[3] <= y, `${r.id} overlaps another cell`);
    rects.push([x, y, w, h]);
    const uv = cellUV(r.cell);
    assert.ok(uv.every((v) => v >= 0 && v <= 1) && uv[0] < uv[2] && uv[1] < uv[3]);
  }
  assert.equal(new Set(SIGN_ROWS.map((r) => r.id)).size, SIGN_ROWS.length, 'a sign id has two rows');
  assert.deepEqual([...SIGN_PLACEMENT_IDS].sort(), SIGN_ROWS.map((r) => r.id).sort(), 'every placement has a row and every row a placement');
  // Every exit row the fixture can place is placed by exactly one sign entity (the junction nodes of the fixture carry exit refs).
  const fx = fixtureDistrict();
  const signs = fx.entities.filter((e) => e.prim === 'P15');
  assert.ok(signs.length >= 4);
  assert.equal(new Set(signs.map((s) => s.row)).size, signs.length, 'a sign row is placed twice');
  for (const s of signs) assert.ok(SIGN_PLACEMENT_IDS.includes(s.row), `${s.id}: row ${s.row} is not in the atlas`);
  // The pack is stable: the same rows and rectangles hash the same every time.
  const pack = () => sha(JSON.stringify(SIGN_ROWS.map((r) => [r.id, r.cell, r.kind, r.road ?? '', r.exit ?? '', r.lines, cellRect(r.cell), cellUV(r.cell)])));
  assert.equal(pack(), pack());
});

// ---------------------------------------------------------------- C8 no world-space UV

test('C8 no world-space UV: shifting the whole district by 40 km moves no UV, and no UV grows with position', () => {
  // Exact: coordinates in eighths of a metre, shifted by a multiple of two metres, so doubles add and subtract without rounding.
  const a = synth(dyadicScene(0, 0), { origin: { x: 200, z: 100 } });
  const b = synth(dyadicScene(40960, 8192), { origin: { x: 41160, z: 8292 } });
  assert.equal(a.parts.length, b.parts.length);
  a.parts.forEach((p, i) => {
    const q = b.parts[i];
    assert.equal(p.id, q.id);
    assert.deepEqual(Array.from(new Uint32Array(p.uvs.buffer)), Array.from(new Uint32Array(q.uvs.buffer)), `${p.id}: a UV moved with the district`);
    assert.deepEqual([...p.positions], [...q.positions], `${p.id}: local positions moved`);
    assert.deepEqual([...p.indices], [...q.indices]);
  });
  assert.deepEqual(a.dressing, b.dressing);
  // The real fixture, shifted 40 km east: UVs agree to a tenth of a millimetre, and none is anywhere near a world coordinate.
  const chunks = fixtureChunks();
  const shift = (v) => chunks.map((c) => ({ ...c, ways: c.ways.map((w) => ({ ...w, pts: w.pts.map(([x, z]) => [x + v, z]) })), nodes: c.nodes.map((n) => ({ ...n, x: n.x + v })) }));
  const build = (cs, ox) => buildDistrict({ id: 'shifted', sets: [{ id: 'shifted', chunks: cs }], ground: FLAT, origin: { x: ox, z: 4500 }, seed: 0 });
  const f0 = build(chunks, 1500);
  const f1 = build(shift(40000), 41500);
  let worst = 0;
  let biggest = 0;
  f0.parts.forEach((p, i) => {
    for (let k = 0; k < p.uvs.length; k++) {
      worst = Math.max(worst, Math.abs(p.uvs[k] - f1.parts[i].uvs[k]));
      biggest = Math.max(biggest, Math.abs(p.uvs[k]));
    }
  });
  assert.ok(worst < 1e-4, `UVs differ by ${worst}`);
  assert.ok(biggest < 3000, `a UV of ${biggest}: UVs are arc length and offset, never position`);
});

// ---------------------------------------------------------------- C9 float safety

test('C9 float safety: every vertex within 5 km of its district origin, and local plus origin reproduces the world coordinate within 1 mm', () => {
  const cuts = [[-1500, 2300, 2500, 4700], [0, 4300, 2600, 5900], [1800, 5200, 5800, 7300], [-1100, 2900, 300, 3600]];
  for (const cut of cuts) {
    const ox = (cut[0] + cut[2]) / 2;
    const oz = (cut[1] + cut[3]) / 2;
    const a = fixtureDistrict({ cut, origin: { x: ox, z: oz } });
    const b = fixtureDistrict({ cut, origin: { x: ox + 3100, z: oz - 2900 } });
    assert.ok(a.stats.vertices > 500, `cut ${cut} carries roads`);
    assert.equal(a.parts.length, b.parts.length);
    let far = 0;
    let off = 0;
    a.parts.forEach((p, i) => {
      const q = b.parts[i];
      for (let k = 0; k < p.positions.length; k += 3) {
        far = Math.max(far, Math.abs(p.positions[k]), Math.abs(p.positions[k + 2]));
        off = Math.max(off, Math.abs(p.positions[k] + a.origin.x - (q.positions[k] + b.origin.x)), Math.abs(p.positions[k + 2] + a.origin.z - (q.positions[k + 2] + b.origin.z)), Math.abs(p.positions[k + 1] - q.positions[k + 1]));
      }
    });
    assert.ok(far <= 5000, `cut ${cut}: a vertex is ${far.toFixed(0)} m from the origin`);
    assert.ok(off < 1e-3, `cut ${cut}: the same vertex lands ${off} m apart under two origins`);
  }
});

// ---------------------------------------------------------------- C11 bridges

test('C11 a bridge: a slab that reaches out past its girder, round columns with a beam across them, every face turned outward, and no beam hung low over a road', () => {
  const faces = (d, p) => {
    const at = [...vertices(d, p)];
    return Array.from({ length: p.indices.length / 3 }, (_, i) => {
      const [a, b, c] = [0, 1, 2].map((k) => at[p.indices[i * 3 + k]]);
      const [e, f] = [b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k])];
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      return { n, mid: a.map((v, k) => (v + b[k] + c[k]) / 3), area: Math.hypot(...n) / 2 };
    }).filter((t) => t.area > 1e-4);
  };
  // 200 m of bridge from west to east, with a road under its middle
  const d = synth([
    way(1, [[0, 0], [100, 0], [200, 0]], { bridge: 'yes', layer: '1', lanes: '4' }, 'primary', 'road', [1, 2, 3]),
    way(2, [[100, -80], [100, 80]], { lanes: '4' }, 'primary', 'road', [8, 9]),
  ]);
  const deck = d.parts.find((p) => p.entity === 'way/1' && p.material === 'deck');
  const wide = range([...vertices(d, deck)].map((v) => v[2]));
  const down = faces(d, deck).filter((t) => t.n[1] < -0.9 * t.area);
  const foot = Math.min(...down.map((t) => t.mid[1]));
  const girder = down.filter((t) => t.mid[1] < foot + 0.05).reduce((s, t) => s + t.area, 0) / 200;
  assert.ok(girder > 0 && girder < wide[1] - wide[0] - 1.2, `the girder's foot is ${girder.toFixed(1)} m wide under a slab of ${(wide[1] - wide[0]).toFixed(1)} m`);
  const piers = d.parts.filter((p) => p.material === 'pier');
  assert.ok(piers.length >= 4, `${piers.length} piers`);
  let beams = 0;
  for (const p of piers) {
    const all = faces(d, p);
    const x = all.reduce((s, t) => s + t.mid[0] * t.area, 0) / all.reduce((s, t) => s + t.area, 0);
    // a beam's long sides look away from the pier's middle, its bottom down
    const beam = all.filter((t) => t.area > 0.9 && Math.abs(t.n[2]) < 0.05 * t.area && Math.abs(t.n[0]) > t.area);
    for (const t of beam) assert.ok(t.n[0] * (t.mid[0] - x) > 0, `${p.entity}: a side of the beam is turned inward`);
    if (!beam.length) continue;
    beams++;
    const low = all.filter((t) => t.n[1] < -t.area);
    assert.ok(low.length >= 2, `${p.entity}: the beam has a bottom`);
    if (Math.abs(x - 100) < 6) assert.ok(Math.min(...low.map((t) => t.mid[1])) > 4.8, `${p.entity}: the beam hangs ${Math.min(...low.map((t) => t.mid[1])).toFixed(1)} m over the road`);
  }
  assert.ok(beams >= 3, `${beams} beams`);
});

// ---------------------------------------------------------------- C10 budgets

// Vertices per kilometre of centre line, by primitive: what the fixture costs today, plus 3 percent. A primitive that grows past
// its ceiling fails the test; raising a ceiling is a decision that goes in the PR text (prod's budget table decides the numbers).
// P20 lowered 12-27: a railroad's ties are in the picture of its ballast, not a face each.
// P2 raised 12-27: a bridge is a slab over a girder with leaning sides, on round columns with a beam across them, not one flat box on square posts.
// P2 raised 12-29: a freeway's bridge that comes level with the ramp beside it changes its height between the map's points too (levels.ts).
// P10 raised 12-27: main streets whose sidewalks the map draws apart have them now (section.ts). And 01-01: a street that turns a corner under another name goes round it in one piece (curve.ts).
// P3, P9 and P12 raised 12-27: a road that climbs or bends into a wider one spreads to meet it, a row of points every 5 m (curve.ts).
// Raised 12-22 for rounded bends and flares (curve.ts) on city streets, and the curb returns (corners.ts).
const CEILING_VERTS_PER_KM = { P1: 1440, P10: 1260, P11: 1370, P12: 2400, P13: 379, P14: 4630, P2: 5170, P20: 1070, P3: 8150, P4: 960, P5: 1470, P6: 893, P7: 4910, P9: 2880 };
const CEILING_POLE_VERTS = 62;
const CEILING_TOTAL_VERTS = 141000;

test('C10 budgets: vertices per kilometre of every primitive, and per pole, stay under their ceilings', () => {
  const d = fixtureDistrict();
  const b = budgetOf(d);
  for (const [prim, ceiling] of Object.entries(CEILING_VERTS_PER_KM)) {
    const m = b.get(prim);
    assert.ok(m, `the fixture has no ${prim}`);
    const per = m.verts / (m.metres / 1000);
    assert.ok(per <= ceiling, `${prim}: ${per.toFixed(0)} vertices per km, ceiling ${ceiling}`);
    assert.ok(per >= ceiling * 0.5, `${prim}: ${per.toFixed(0)} vertices per km is far under its ceiling ${ceiling}: geometry went missing`);
  }
  for (const prim of b.keys()) assert.ok(prim in CEILING_VERTS_PER_KM, `${prim} has no ceiling`);
  const poles = d.entities.filter((e) => e.prim === 'P16');
  const poleVerts = d.parts.filter((p) => p.entity.includes('/pole#')).reduce((n, p) => n + p.positions.length / 3, 0);
  assert.ok(poleVerts / poles.length <= CEILING_POLE_VERTS, `${poleVerts / poles.length} vertices per pole`);
  assert.ok(d.stats.vertices <= CEILING_TOTAL_VERTS, `${d.stats.vertices} vertices in the fixture district`);
  // P8 (braided ramp) is not in the fixture: its own synthetic case.
  const braided = synth([
    way(1, [[0, 0], [1200, 0]], { ref: 'I 15', lanes: '3' }, 'motorway', 'road', [1, 2]),
    way(2, [[0, 0], [300, -60], [900, -60], [1200, 0]], { oneway: 'yes', lanes: '1' }, 'motorway_link', 'road', [1, 7, 8, 2]),
  ]);
  const p8 = braided.entities.find((e) => e.id === 'way/2');
  assert.equal(p8.prim, 'P8');
  const perP8 = budgetOf(braided).get('P8');
  assert.ok(perP8.verts / (perP8.metres / 1000) <= 700, 'P8 stays within 700 vertices per km');
});
