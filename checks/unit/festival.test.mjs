// The Las Vegas Festival Grounds (heroFestival.district.ts): everything stands on the map's own plot, clear of its buildings and of the traffic, the way in is
// open, and the crowd looks at the stage.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import * as F from '../../src/districts/festivalPlan.ts';
import { pavement } from './lib/paved.mjs';
import { groundLook } from '../../src/world/buildingGen.ts';

const inRing = (x, z, r) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};
const areas = ['strip', 'strat'].flatMap((d) => fs.readdirSync(`data/osm/areas/${d}`).filter((f) => /^e.*json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas));
const { x0, x1, z0, z1 } = F.SITE;
const buildings = areas.filter((a) => a.k === 'building' && a.polys.some((p) => p.o.some(([x, z]) => x > x0 - 30 && x < x1 + 30 && z > z0 - 30 && z < z1 + 30)));
const box = (o) => [[o.x0, o.z0], [o.x1, o.z0], [o.x0, o.z1], [o.x1, o.z1]];
const around = (x, z, r) => box({ x0: x - r, x1: x + r, z0: z - r, z1: z + r });
/** A billboard's ends: it is 15 m wide. */
const ends = (b) => [-7.5, 0, 7.5].map((d) => [b.x + Math.cos(b.yaw) * d, b.z - Math.sin(b.yaw) * d]);

test('the plot is the one on the map, and its ground is asphalt, not a lawn', () => {
  const plot = areas.find((a) => a.tags.amenity === 'festival_grounds');
  assert.deepEqual(plot.polys[0].o, F.GROUNDS.map((p) => [...p]));
  assert.notEqual(groundLook(plot).color, groundLook({ ...plot, tags: {} }).color);
});

test('everything stands on the plot and in nothing else', () => {
  assert.ok(buildings.length >= 3, `only ${buildings.length} buildings near`);
  const things = {
    masts: F.MASTS.flatMap(([x, z]) => around(x, z, 1)),
    stage: box(F.STAGE),
    crowd: box(F.CROWD),
    desk: around(F.DESK.x, F.DESK.z, 3),
    tent: box(F.TENT),
    stalls: F.STALLS.flatMap((s) => around(s.x, s.z, F.STALL_HALF)),
    tables: F.TABLES.flatMap(([x, z]) => around(x, z, 0.4)),
    benches: F.BENCHES.flatMap(([x, z]) => around(x, z, 1)),
    fence: F.FENCES.flat(),
    boards: F.BOARDS.flatMap(ends),
    palms: F.PALMS,
    crates: F.CRATES.flatMap(([x, z, turn]) => box({ x0: x - (turn ? 1.3 : 6.2), x1: x + (turn ? 1.3 : 6.2), z0: z - (turn ? 6.2 : 1.3), z1: z + (turn ? 6.2 : 1.3) })),
  };
  for (const [name, pts] of Object.entries(things)) for (const [x, z] of pts) {
    assert.ok(inRing(x, z, F.GROUNDS), `${name} at ${x.toFixed(1)}, ${z.toFixed(1)} is off the plot`);
    const hit = buildings.find((a) => a.polys.some((p) => inRing(x, z, p.o)));
    assert.ok(!hit, `${name} at ${x.toFixed(1)}, ${z.toFixed(1)} stands in ${hit?.id}`);
  }
});

test('the gate is as wide as the gap in the fence', () => {
  const [a, b] = [F.FENCES[0].at(-1), F.FENCES[1][0]];
  assert.ok(Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1]) - F.GATE.wide) < 0.3);
  assert.ok(Math.hypot((a[0] + b[0]) / 2 - F.GATE.at[0], (a[1] + b[1]) / 2 - F.GATE.at[1]) < 0.3);
});

test('the crowd is behind its rail and the rail is clear of the stage', () => {
  assert.ok(F.CROWD.x1 < F.RAIL_X - 1 && F.RAIL_X < F.STAGE.x0 - 6);
  for (const [x, z] of F.MASTS) assert.ok(x < F.CROWD.x0 || z < F.CROWD.z0 || z > F.CROWD.z1, 'a mast in the crowd');
});

test('nothing solid stands on the drives the map has inside the fence, and the fence is open where they leave', { timeout: 300_000 }, () => {
  const paved = pavement();
  const clear = (name, x, z, r) => {
    for (const [i, k] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) assert.equal(paved(x + i, z + k).length, 0, `${name} at ${x.toFixed(1)}, ${z.toFixed(1)} is on a drive`);
  };
  for (const [x, z] of F.MASTS) clear('a mast', x, z, 1);
  for (const [x, z] of F.PALMS) clear('a palm', x, z, 0.6);
  for (const o of F.BOARDS) clear('a billboard', o.x, o.z, 0.8);
  for (const s of F.STALLS) clear('a stall', s.x, s.z, 2.6);
  for (const [x, z, turn] of F.CRATES) for (const d of [-6, -2, 2, 6]) clear('a container', turn ? x : x + d, turn ? z + d : z, 1.3);
  for (const run of F.FENCES) for (let i = 0; i + 1 < run.length; i++) {
    const [[ax, az], [bx, bz]] = [run[i], run[i + 1]];
    const len = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s <= len; s += 1) clear('the fence', ax + ((bx - ax) * s) / len, az + ((bz - az) * s) / len, 0.1);
  }
});
