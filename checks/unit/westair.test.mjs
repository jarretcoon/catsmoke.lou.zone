// The private terminals on the Boulevard (src/districts/westAirPlan.ts, heroWestAir.district.ts): on the old building site and clear of its neighbours, nothing standing in
// anything else, the airport's fence behind them, and a way on foot from the sidewalk through the lobby to the ramp and the jet in the hangar.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { fenceRuns, inRing, rampJets } from '../../src/districts/airportPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { boxesAt } from '../../src/districts/parkedBoxes.ts';
import * as S from '../../src/districts/westAirPlan.ts';
import { clearOf, newCraft, stepCraft } from '../../src/realMap/flyModel.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn } from './lib/paved.mjs';

const data = JSON.parse(fs.readFileSync('data/osm/airport.json', 'utf8'));
const seen = new Map();
for (const f of fs.readdirSync('data/osm/areas/south')) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/south/${f}`, 'utf8')).areas ?? []) seen.set(a.id, a);
const houses = [...seen.values()].filter((a) => a.k === 'building').map((a) => ({ id: a.id, o: a.polys[0].o })).filter(({ o }) => o.some(([x, z]) => x > -20 && x < 300 && z > 3280 && z < 3600));
const out = await solidsOf(['heroWestAir'], '?map=real', ['shopCatalogs.ts']);
const b = out.builders.get(S.WEST_AIR.id);
const solids = out.get(S.WEST_AIR.id);
const cell = new Map();
for (const c of solids) if ((c.minY ?? 0) < 0.9 && c.topY > 0.3) for (let i = Math.floor((c.minX - 0.3) / 4); i <= Math.floor((c.maxX + 0.3) / 4); i++) for (let j = Math.floor((c.minZ - 0.3) / 4); j <= Math.floor((c.maxZ + 0.3) / 4); j++) cell.set(`${i},${j}`, [...(cell.get(`${i},${j}`) ?? []), c]);
const hit = (x, z, r = 0.22) => (cell.get(`${Math.floor(x / 4)},${Math.floor(z / 4)}`) ?? []).some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);
const within = (q, x, z, r = 0) => x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r;

test('WA1 it stands on the old building site, off its neighbours and off the roads, and the site is drawn no more', () => {
  assert.ok(HERO_IDS.has(S.WEST_AIR_ID));
  assert.ok(!fs.readFileSync('data/street/lots.json', 'utf8').includes(S.WEST_AIR_ID));
  const road = pavement(roadsIn(-40, 300, 3300, 3580));
  for (const q of S.BUILDINGS) {
    for (let x = q.x0; x <= q.x1; x += 2) for (let z = q.z0; z <= q.z1; z += 2) {
      assert.deepEqual(road(x, z), [], `a road at ${x}, ${z}`);
      assert.ok(!houses.some(({ o }) => inRing(x, z, o)), `in a neighbour at ${x}, ${z}`);
    }
  }
});

test('WA2 nothing stands in anything else', () => {
  const things = [...S.PALMS.map((p) => ['palm', ...p.slice(0, 2), 0.4]), ...S.LAMPS.map((p) => ['lamp', ...p, 0.2]), ...S.FLAGS.map((p) => ['flag', ...p, 0.15]), ...S.BOLLARDS.map((p) => ['bollard', ...p, 0.12])];
  for (const [i, [n, x, z, r]] of things.entries()) {
    assert.ok(![...S.BUILDINGS, S.GATEHOUSE, S.GATE].some((q) => within(q, x, z, r)), `${n} at ${x}, ${z} is in a wall or in the gate`);
    assert.ok(!S.SHADES.some(([x0, x1, z0, z1]) => within({ x0, x1, z0, z1 }, x, z, r)), `${n} at ${x}, ${z} is under a sun roof`);
    for (const [m, u, v, q] of things.slice(i + 1)) assert.ok(Math.hypot(u - x, v - z) > r + q + 0.3, `${n} and ${m} at ${x}, ${z}`);
  }
  for (const [x, z] of [...S.PALMS, ...S.FLAGS]) assert.ok(S.BEDS.some(([x0, x1, z0, z1]) => within({ x0, x1, z0, z1 }, x, z, -0.3)), `${x}, ${z} is not in a bed`);
  // no stall in a bed or in another row's, and room to drive between the rows
  const rows = S.ROWS.map(([x0, x1, z, way]) => ({ x0, x1, z0: Math.min(z, z + way * S.STALL.d), z1: Math.max(z, z + way * S.STALL.d) }));
  for (const [i, q] of rows.entries()) {
    for (const [x0, x1, z0, z1] of S.BEDS) assert.ok(q.x1 <= x0 || q.x0 >= x1 || q.z1 <= z0 + 0.01 || q.z0 >= z1 - 0.01, `row ${i} runs into the bed at ${x0}, ${z0}`);
    for (const p of rows.slice(i + 1)) assert.ok(q.z1 <= p.z0 + 0.01 || p.z1 <= q.z0 + 0.01, `row ${i} lies on another`);
  }
});

const key = (x, z) => `${Math.round(x * 2)},${Math.round(z * 2)}`;
const way = new Set();
for (const line = [[17, 3458]]; line.length;) {
  const [x, z] = line.pop();
  if (way.has(key(x, z)) || x < 15 || x > 240 || z < 3357 || z > 3535 || hit(x, z)) continue;
  way.add(key(x, z));
  for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) line.push([x + dx, z + dz]);
}
const near = (x, z, r) => [...way].some((k) => { const [u, v] = k.split(',').map((n) => n / 2); return Math.hypot(u - x, v - z) < r; });

test('WA3 from the sidewalk he walks to both desks, through the lobby to the ramp, and to the jet', () => {
  assert.deepEqual(b.shopSpots.map((s) => s.catalog).sort(), ['ap-signature-desk', 'west-netjets-desk']);
  for (const s of b.shopSpots) {
    assert.ok(out.game.CATALOGS[s.catalog]?.items.length > 2, `${s.catalog} has a menu`);
    assert.ok(near(s.position.x, s.position.z, 0.6), `${s.label} is out of reach`);
  }
  // (through the lobby: with the west door shut the desk is out of reach, so it is the door that lets him in)
  assert.ok(way.has(key(S.TERMINAL.x0 + 1.5, S.DOOR.west)) && way.has(key(S.TERMINAL.x1 - 1.5, S.DOOR.east)), 'both doors are open');
  assert.ok(way.has(key(188, 3447)), 'the gate beside the hangar is open');
  assert.ok(near(S.JET.x, S.JET.z, 9), 'the jet is out of reach');
  assert.equal(b.seats.length, S.CHAIRS.length);
  for (const [x, z] of S.PEOPLE.flatMap((p) => p.pts)) assert.ok(!hit(x, z, 0.2), `somebody walks through something at ${x}, ${z}`);
  assert.ok(!hit(...S.KEEPER, 0.2) && !way.has(key(...S.KEEPER)), 'she stands behind the desk, and he does not get there');
});

test('WA4 the fence of the field goes round behind them, and the ramp keeps its jets off the new walls', () => {
  const line = S.fieldLine(data.boundary);
  assert.equal(line.length, data.boundary.length - 4 + 12);
  const runs = fenceRuns(line, [], S.FENCED_OUT).filter((s) => s.a[0] < 230 && s.a[0] > 12 && s.a[1] > 3350 && s.a[1] < 3530);
  assert.ok(runs.length > 20, `${runs.length} pieces`);
  for (const s of runs) for (const [x, z] of [s.a, s.b]) {
    assert.ok(z < 3361 || x > 124, `the fence crosses the car park at ${x}, ${z}`);
    assert.ok(!within(S.GATE, x, z, -0.6), `the fence shuts the gate at ${x}, ${z}`);
  }
  const jets = rampJets(data.aprons, [...houses.map((h) => h.o), ...S.KEEP_CLEAR]);
  assert.ok(jets.length > 12, `${jets.length} jets`);
  for (const j of jets) assert.ok(!S.BUILDINGS.some((q) => within(q, j.x, j.z, 11)), `a jet in the wall at ${j.x}, ${j.z}`);
});

test('WA5 the jet rolls out of the hangar and up without touching the doors, the posts or the jets on the ramp', () => {
  const c = newCraft('jet', S.JET.x, 0, S.JET.z, S.JET.yaw, S.JET.scale);
  const parked = rampJets(data.aprons, [...houses.map((h) => h.o), ...S.KEEP_CLEAR]).flatMap((j) => boxesAt('jet', j.x, j.z, j.yaw, j.scale)).map(([minX, maxX, minZ, maxZ, minY, topY]) => ({ minX, maxX, minZ, maxZ, minY, topY }));
  // (its own boxes go when he takes it)
  const own = (s) => s.minX > S.JET.x - 13 && s.maxX < S.JET.x + 13 && s.minZ > S.JET.z - 13 && s.maxZ < S.JET.z + 13;
  const all = [...solids.filter((s) => !own(s)).map((s) => ({ ...s, minY: s.minY ?? 0 })), ...parked];
  clearOf(c, all);
  let [hard, out] = [0, 0];
  for (let t = 0; t < 30 && !out; t += 1 / 60) {
    const r = stepCraft(c, { ahead: 1, turn: 0, lift: 0 }, 1 / 60, all, () => 0, true);
    hard = Math.max(hard, r.impact);
    assert.ok(!r.crashed, `it broke at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`);
    if (c.x > 400 || c.y > 8) out = t;
  }
  assert.ok(out > 0, `it stands at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}, held by ${c.way}`);
  assert.equal(hard, 0, 'it touched something');
});

test('WA6 the maps mark the door he walks in by', () => {
  const mark = DOORS.find((d) => d.inside === S.WEST_AIR.id);
  assert.ok(mark?.landmark && mark.z === S.DOOR.west && Math.abs(mark.x - S.TERMINAL.x0 - 1.5) < 0.01);
  assert.ok(way.has(key(mark.x + 1, mark.z)), 'and he gets through it');
});
