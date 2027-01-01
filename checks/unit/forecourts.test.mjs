// The car parks before the side streets' ordinary buildings (scripts/forecourts.mjs, src/districts/forecourts.ts): on ground that is free, rows in step with the lot.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ADDED_LOTS, withAddedLots } from '../../src/districts/addedLots.ts';
import { forecourtArea, DEPTHS } from '../../src/districts/forecourts.ts';
import { lotMiddle } from '../../src/districts/s1LotSelect.ts';
import { lotCarsIn, STALL_MID_M } from '../../src/districts/s2LotCarSelect.ts';
import { ownedByOthers } from '../../src/districts/airportPlan.ts';
import { DOWNTOWN_DIRT } from '../../src/districts/downtownDirt.ts';
import { downtownOwns } from '../../src/districts/downtownPlan.ts';
import { onHandGround } from '../../src/districts/handGround.ts';
import { oneOwner } from '../../src/districts/stripTiles.ts';
import { inRing } from '../../src/world/buildingGen.ts';
import { streetLines } from '../../src/world/roadgen/build.ts';

const [STRIP, DOWNTOWN, AIRPORT] = ['forecourts', 'forecourts-downtown', 'forecourts-airport'].map((f) => JSON.parse(fs.readFileSync(`data/street/${f}.json`, 'utf8')));
const LOTS = [...STRIP, ...DOWNTOWN, ...AIRPORT];
const FIELD = JSON.parse(fs.readFileSync('data/osm/airport.json', 'utf8')).boundary;
const areas = ['south', 'strip', 'strat', 'downtown'].flatMap((d) => fs.readdirSync(`data/osm/areas/${d}`).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []));
const boxOf = (o) => [Math.min(...o.map((p) => p[0])), Math.max(...o.map((p) => p[0])), Math.min(...o.map((p) => p[1])), Math.max(...o.map((p) => p[1]))];
const made = LOTS.map(forecourtArea);
/** Points on a lot, corners and all, two metres apart. */
function* pointsOn([x, z, deg, long, deep]) {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  for (let u = -long / 2; u <= long / 2 + 0.01; u += long / Math.ceil(long / 2)) for (let v = -deep / 2; v <= deep / 2 + 0.01; v += deep / Math.ceil(deep / 2)) yield [x + u * c - v * s, z + u * s + v * c];
}

test('there are hundreds, each with a name of its own and whole rows', () => {
  assert.ok(STRIP.length > 600 && DOWNTOWN.length > 150 && AIRPORT.length > 400, `${STRIP.length}, ${DOWNTOWN.length} downtown, ${AIRPORT.length} round the airport`);
  // each is laid by one district, and round the airport by the one that lays the ground there
  for (const l of AIRPORT) assert.ok(l[0] >= 440 && !ownedByOthers(l[0], l[1]) && onHandGround(l[0], l[1]) && !inRing([l[0], l[1]], FIELD), `${l.join()} is not the airport district's`);
  for (const l of LOTS) assert.equal(downtownOwns(l[0], l[1], true), DOWNTOWN.includes(l), `${l.join()} is in the other's file`);
  assert.equal(new Set(made.map((a) => a.id)).size, made.length);
  for (const l of LOTS) assert.ok(DEPTHS.includes(l[4]) && l[3] > l[4], l.join());
  assert.ok(withAddedLots([]).at(-1).areas.length >= ADDED_LOTS.length + STRIP.length);
});

test('none lies on a building, on mapped ground of another kind, or on another of them', () => {
  const rings = [...areas.filter((a) => ['building', 'parking', 'water', 'golf', 'pitch', 'grass'].includes(a.k)), ...ADDED_LOTS, ...DOWNTOWN_DIRT].flatMap((a) => a.polys.map((p) => ({ id: a.id, o: p.o, box: boxOf(p.o) })));
  const mine = made.map((a) => ({ id: a.id, o: a.polys[0].o, box: boxOf(a.polys[0].o) }));
  const bad = [];
  LOTS.forEach((l, i) => {
    const b = mine[i].box;
    const near = [...rings, ...mine].filter((r) => r.id !== mine[i].id && r.box[0] < b[1] && r.box[1] > b[0] && r.box[2] < b[3] && r.box[3] > b[2]);
    if (near.length) for (const p of pointsOn(l)) { const on = near.find((r) => inRing(p, r.o)); if (on) { bad.push(`${mine[i].id} on ${on.id}`); break; } }
  });
  assert.deepEqual(bad, []);
});

test('none reaches a street or its sidewalk', () => {
  const read = (d) => fs.readdirSync(`data/osm/chunks/${d}`).filter((f) => /^e.*json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${d}/${f}`, 'utf8')));
  const lines = streetLines([{ id: 'south', chunks: oneOwner(oneOwner(oneOwner(read('south'), read('strip')), read('strat')), read('downtown')) }], [-1700, -7050, 5000, 7800]);
  const cells = new Map();
  for (const l of lines) for (let i = Math.floor((Math.min(l[0], l[2]) - 20) / 50); i <= Math.floor((Math.max(l[0], l[2]) + 20) / 50); i++) for (let j = Math.floor((Math.min(l[1], l[3]) - 20) / 50); j <= Math.floor((Math.max(l[1], l[3]) + 20) / 50); j++) {
    const k = `${i},${j}`;
    cells.set(k, [...(cells.get(k) ?? []), l]);
  }
  const bad = LOTS.filter((l) => [...pointsOn(l)].some(([x, z]) => cells.get(`${Math.floor(x / 50)},${Math.floor(z / 50)}`)?.some(([ax, az, bx, bz, half]) => {
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
    return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < half + 2.5;
  })));
  assert.deepEqual(bad.map((l) => l.join()), []);
});

test("nobody parks on the terrace round a resort's pool", () => {
  const south = JSON.parse(fs.readFileSync('data/street/forecourts-south.json', 'utf8'));
  const size = (o) => Math.abs(o.reduce((s, [x, z], i) => { const [p, q] = o[(i + 1) % o.length]; return s + x * q - p * z; }, 0)) / 2;
  const pools = [...new Map(areas.filter((a) => a.k === 'water' && a.cls === 'swimming_pool').map((a) => [a.id, a])).values()].flatMap((a) => a.polys.map((p) => p.o)).filter((o) => size(o) > 180);
  assert.ok(pools.length > 40, `${pools.length} big pools`);
  const bad = [];
  for (const lot of [...LOTS, ...south]) {
    const o = forecourtArea(lot).polys[0].o;
    for (const pool of pools) {
      if (Math.hypot(pool[0][0] - lot[0], pool[0][1] - lot[1]) > 260) continue;
      if (pool.some((p) => inRing(p, o) || o.some((q, i) => { const r = o[(i + 1) % o.length]; const [dx, dz] = [r[0] - q[0], r[1] - q[1]]; const s = Math.max(0, Math.min(1, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] - q[0] - dx * s, p[1] - q[1] - dz * s) < 18; }))) { bad.push(lot.slice(0, 2).map(Math.round).join()); break; }
    }
  }
  assert.deepEqual(bad, []);
});

test('cars stand in the painted stalls: a row against each long edge', () => {
  let seen = 0;
  for (const lot of LOTS.filter((l) => l[4] === 18 && l[3] > 60).slice(0, 12)) seen += carsInStalls(lot);
  assert.ok(seen > 40, `${seen} cars`);
});
function carsInStalls(lot) {
  const a = forecourtArea(lot);
  const [fx, fz] = a.polys[0].o[0];
  const origin = { x: fx - 111.3, z: fz + 57.7 }; // wherever the district stands
  const [mx, mz] = lotMiddle(a.polys[0].o);
  const cars = lotCarsIn({ x0: mx - 1, x1: mx + 1, z0: mz - 1, z1: mz + 1 }, origin, [{ areas: [a] }], [], [], [], () => true);
  const [c, s] = [Math.cos((lot[2] * Math.PI) / 180), Math.sin((lot[2] * Math.PI) / 180)];
  for (const q of cars) {
    const v = -(q.x + origin.x - fx) * s + (q.z + origin.z - fz) * c;
    assert.ok(Math.min(Math.abs(v - STALL_MID_M), Math.abs(v - 18 + STALL_MID_M)) < 0.3, `a car ${v.toFixed(2)} m in from the edge`);
  }
  return cars.length;
}
