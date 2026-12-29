// `?map=real`: the airport's ground, fence, roads and west side (src/districts/airportPlan.ts).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { HANGAR_IDS, LANDMARKS, MAVERICK_ID, PAVED, ROAD_TILES, SIGNATURE_ID, bareGround, bedPlants, fenceRuns, flatRoads, halfRoad, inRing, isConnectorTunnel, isOverpass, parkedAirliners, passageOf, RAMP_MASTS, rampJets, runwayPaint, yardsOf } from '../../src/districts/airportPlan.ts';
import { boxesAt } from '../../src/districts/parkedBoxes.ts';
import { clearOf, newCraft, stepCraft } from '../../src/realMap/flyModel.ts';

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

test('the terminals\' roads are laid flat, the overpasses are not; the connector alone goes under the runways (airport-tunnel.test.mjs)', () => {
  const laid = flatRoads(chunks, data.boundary).flatMap((c) => c.ways);
  assert.deepEqual(laid.filter((w) => 'tunnel' in w.tags || 'cutting' in w.tags || ('bridge' in w.tags && !isOverpass(w))), []);
  const over = new Set(laid.filter((w) => 'bridge' in w.tags).map((w) => w.tags.name));
  for (const name of ['Gilespie Street', 'Pilot Road', 'Grier Drive', 'BMI Branch', 'Paradise Road']) assert.ok(over.has(name), `${name} goes over the freeway`);
  assert.deepEqual([...over].filter((name) => /^Terminal/.test(name ?? '')), [], 'the terminals\' doors are at grade');
  assert.ok(ways.some(isConnectorTunnel), 'the tunnel is in the map data');
  assert.ok(data.portals.length >= 2, 'and its mouths are mapped');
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

test('from every stand on the ramp Lou gets a jet away by doing what the hint says, and the floodlights stand clear', () => {
  const jets = rampJets(data.aprons, walls);
  for (const [i, j] of jets.entries()) {
    for (const o of jets.slice(i + 1)) assert.ok(Math.hypot(j.x - o.x, j.z - o.z) > 24, `two jets at ${j.x.toFixed(0)}, ${j.z.toFixed(0)}`);
    for (const [x, z] of RAMP_MASTS) assert.ok(Math.hypot(j.x - x, j.z - z) > 11 * j.scale, `a mast in the jet at ${j.x.toFixed(0)}, ${j.z.toFixed(0)}`);
  }
  const box = ([minX, maxX, minZ, maxZ, minY, topY]) => ({ minX, maxX, minZ, maxZ, minY, topY });
  // the houses' walls in pieces, the masts and the other jets
  const fixed = [
    ...walls.flatMap((ring) => ring.flatMap((p, i) => {
      const q = ring[(i + 1) % ring.length];
      const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2);
      return Array.from({ length: n }, (_, k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]).map(([x, z]) => box([x - 1, x + 1, z - 1, z + 1, 0, 12]));
    })),
    ...RAMP_MASTS.map(([x, z]) => box([x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 18])),
  ];
  const stuck = jets.filter((j) => {
    const around = [...fixed, ...jets.filter((o) => o !== j).flatMap((o) => boxesAt('jet', o.x, o.z, o.yaw, o.scale)).map(box)].filter((s) => Math.abs(s.minX - j.x) < 260 && Math.abs(s.minZ - j.z) < 260);
    const c = newCraft('jet', j.x, 0, j.z, j.yaw, j.scale);
    clearOf(c, around);
    for (let t = 0; t < 45 && c.speed < 22; t += 1 / 30) stepCraft(c, { ahead: c.way === 'S' ? -1 : 1, turn: c.way === 'A' ? 1 : c.way === 'D' ? -1 : 0, lift: 0 }, 1 / 30, around, () => 0);
    return c.hurt > 0.1 || c.speed < 22;
  });
  assert.deepEqual(stuck.map((j) => `${j.x.toFixed(0)}, ${j.z.toFixed(0)}`), []);
});

test('the terminals and garages are all in the areas, and a road through one keeps its passage', () => {
  for (const id of Object.keys(LANDMARKS)) assert.ok(areas.some((a) => a.id === id && a.k === 'building'), id);
  const pass = passageOf(ways);
  // Terminal 1's departures road runs on through the terminal's own outline
  const t1 = areas.find((a) => a.id === 'way/543168097').polys[0].o;
  const under = ways.filter((w) => w.tags.name === 'Terminal 1 Departures').flatMap((w) => w.pts).filter(([x, z]) => inRing(x, z, t1));
  assert.ok(under.length > 0, 'the road goes through');
  for (const [x, z] of under) assert.ok(pass(x, z));
  assert.equal(pass(0, 0, -100), false);
});

test('airliners stand at the gates, nose to a building, clear of the buildings and of each other', () => {
  const rings = Object.entries(LANDMARKS).filter(([, m]) => m.style !== 'garage').map(([id]) => areas.find((a) => a.id === id).polys[0].o);
  const list = parkedAirliners(data.stands, rings);
  assert.ok(list.length > 60, `${list.length} airliners`);
  assert.ok(list.filter((p) => p.paint === 0).length > 15, 'some in the blue of the airline Lou flew');
  for (const p of list) {
    assert.ok(Math.abs(Math.hypot(p.dx, p.dz) - 1) < 1e-6);
    for (const r of rings) assert.ok(!inRing(p.x - p.dx * 18, p.z - p.dz * 18, r), `an airliner inside a terminal at ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
  }
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) assert.ok(Math.hypot(list[i].x - list[i].dx * 16 - list[j].x + list[j].dx * 16, list[i].z - list[i].dz * 16 - list[j].z + list[j].dz * 16) >= 36);
});

test('the gate stands of the A to D gates are on concrete, and nothing grows on a road or in a building', () => {
  const on = (x, z) => PAVED.some((p) => p.kind === 'apron' && inRing(x, z, p.ring)) || data.aprons.some((a) => inRing(x, z, a.ring ?? a));
  const gates = data.stands.filter((s) => /^[ABCD]\d/.test(s.ref));
  const bare = gates.filter((s) => !on(...s.pts[s.pts.length >> 1]));
  assert.ok(bare.length <= gates.length * 0.05, `${bare.length} of ${gates.length} stands on sand: ${bare.map((s) => s.ref)}`);
  const pass = passageOf(ways);
  const rings = areas.filter((a) => a.k === 'building' || a.k === 'parking').flatMap((a) => a.polys.map((p) => p.o));
  const taken = (x, z, r) => pass(x, z, r) || rings.some((o) => inRing(x, z, o));
  const plants = bedPlants(PAVED, taken);
  assert.ok(plants.filter((p) => p.palm).length > 10 && plants.length > 40, `${plants.length} plants`);
  for (const p of plants) assert.ok(!taken(p.x, p.z, 1));
  assert.deepEqual(bedPlants(PAVED, taken), plants);
});

test('the town east of the field has lots round its sheds, planting round its houses and streets to drive', () => {
  const square = (x, z, w) => [[x, z], [x + w, z], [x + w, z + w], [x, z + w]];
  const house = { ring: square(3600, 900, 12), size: 144, house: true };
  const shed = { ring: square(3700, 900, 40), size: 1600, house: false };
  const west = { ring: square(2000, 3000, 40), size: 1600, house: false }; // by the terminals: its ground is its own
  const { pads, plants } = yardsOf([house, shed, west], () => false);
  assert.equal(pads.length, 1);
  assert.ok(shed.ring.every(([x, z]) => inRing(x, z, pads[0])), "the lot reaches past the shed");
  assert.ok(plants.length >= 1 && plants.every((p) => !inRing(p.x, p.z, house.ring)), `${plants.length} plants`);
  assert.deepEqual(yardsOf([house], () => true).plants, []);
  // streets: every square of 450 m out there that the map has buildings in is inside a road tile
  for (const a of areas.filter((q) => q.k === "building")) {
    const [x, z] = a.polys[0].o[0];
    if (!bareGround(x, z) || x >= 4850 || z < 0 || z >= 5700) continue;
    assert.ok(ROAD_TILES.some((t) => x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1) || (x >= 2200 && x < 3150 && z >= 660 && z < 1450), `no road tile at ${x}, ${z}`);
  }
});
