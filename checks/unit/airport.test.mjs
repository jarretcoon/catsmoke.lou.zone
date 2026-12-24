// `?map=real`: the airport's ground, fence, roads and west side (src/districts/airportPlan.ts).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { HANGAR_IDS, MAVERICK_ID, SIGNATURE_ID, fenceRuns, flatRoads, halfRoad, inRing, isConnectorTunnel, rampJets, runwayPaint } from '../../src/districts/airportPlan.ts';

const data = JSON.parse(readFileSync('data/osm/airport.json', 'utf8'));
const cells = ['00', '01', '02'].flatMap((e) => ['-02', '-01', '+00', '+01'].map((n) => `e+${e}_n${n}.json`));
const read = (kind) => cells.map((f) => `data/osm/${kind}/south/${f}`).filter(existsSync).map((f) => JSON.parse(readFileSync(f, 'utf8')));
const chunks = read('chunks');
const unique = (rows) => [...new Map(rows.map((r) => [r.id, r])).values()];
const ways = unique(chunks.flatMap((c) => c.ways));
const areas = unique(read('areas').flatMap((c) => c.areas));
const WEST = [SIGNATURE_ID, MAVERICK_ID, ...HANGAR_IDS];
const walls = WEST.map((id) => areas.find((a) => a.id === id)?.polys[0].o);
const roads = ways.filter((w) => halfRoad(w) !== null && !isConnectorTunnel(w));
const segments = roads.flatMap((w) => w.pts.slice(1).map((b, i) => [w.pts[i], b]));

const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const crosses = (a, b, c, d) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);

test('the field is there: four runways, their numbers, and the outlines of the west side', () => {
  assert.equal(data.runways.length, 4);
  for (const r of data.runways) assert.equal(runwayPaint(r).numbers.length, 2, r.ends.join('/'));
  assert.deepEqual(WEST.filter((id, i) => !walls[i]), []);
  assert.ok(roads.length > 200, `${roads.length} public roads round the field`);
});

test('the roads are laid flat, without the runway tunnel', () => {
  const laid = flatRoads(chunks, data.boundary).flatMap((c) => c.ways);
  assert.deepEqual(laid.filter(isConnectorTunnel), []);
  assert.deepEqual(laid.filter((w) => 'tunnel' in w.tags || 'bridge' in w.tags || 'cutting' in w.tags), []);
  assert.ok(ways.some(isConnectorTunnel), 'the tunnel is in the map data');
  assert.ok(data.portals.length >= 2, 'and its mouths are shut');
});

test('the fence never crosses a public road, and no building of the west side stands on one', () => {
  const runs = fenceRuns(data.boundary, ways, walls);
  assert.ok(runs.length > 2000, `${runs.length} runs of fence`);
  const crossed = runs.filter((s) => segments.some(([c, d]) => crosses(s.a, s.b, c, d)));
  assert.deepEqual(crossed.slice(0, 5), []);
  for (const [i, ring] of walls.entries()) {
    assert.deepEqual(segments.filter(([c, d]) => inRing(...c, ring) || ring.some((p, j) => crosses(c, d, p, ring[(j + 1) % ring.length]))).slice(0, 3), [], WEST[i]);
  }
});

test('the business jets stand on the ramp, off every road', () => {
  const jets = rampJets(data.aprons, walls);
  assert.ok(jets.length > 20, `${jets.length} jets`);
  assert.deepEqual(jets, rampJets(data.aprons, walls), 'the same ramp every time');
  for (const j of jets) {
    assert.ok(data.aprons.some((a) => inRing(j.x, j.z, a)), `${j.x},${j.z} is off the apron`);
    const near = segments.filter(([a, b]) => {
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.max(0, Math.min(1, ((j.x - a[0]) * dx + (j.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(j.x - a[0] - dx * t, j.z - a[1] - dz * t) < 10;
    });
    assert.deepEqual(near, [], `a jet at ${j.x.toFixed(0)},${j.z.toFixed(0)} is on a road`);
  }
});
