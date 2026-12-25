// The Palazzo's forecourt (src/districts/palazzoPlan.ts): its beds, its canopy's piers, its lamps and its trees keep out of the drives, by the pavement the
// road generator lays today, and the walks to the canopy and to the casino's door stay open.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { BEDS, CANOPY, COLUMNS, COURT, FOUNTAIN, LAMPS, TREES, fromCanopy } from '../../src/districts/palazzoPlan.ts';
import { localChunks } from '../../src/districts/stripTiles.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { inRing } from '../../src/world/buildingGen.ts';
import { pavedLines } from '../../src/world/roadgen/build.ts';

const sets = fs.readdirSync('data/osm/chunks/strip').filter((f) => /^e.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/strip/${f}`, 'utf8')));
const lines = pavedLines([{ id: 'south', chunks: localChunks({ id: 'q', x0: 120, x1: 410, z0: -1120, z1: -840 }, sets) }], [150, -1090, 380, -870]);
/** Metres from the nearest pavement; under nought is on it. */
const off = (x, z) => Math.min(...lines.map(([ax, az, bx, bz, half]) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t) - half;
}));

test('PZ1 nothing of the forecourt stands in a drive', () => {
  const bad = [];
  const clear = (what, x, z, least) => { if (off(x, z) < least) bad.push(`${what} at ${x.toFixed(1)}, ${z.toFixed(1)}: ${off(x, z).toFixed(2)} m`); };
  for (const [i, bed] of BEDS.entries()) for (const [x, z] of bed) clear(`bed ${i}`, x, z, 0.35);
  for (const [x, z] of LAMPS) clear('lamp', x, z, 0.3);
  for (const [x, z] of COLUMNS) clear('cypress', x, z, 1);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) for (const k of [0, 3]) clear('pier', ...fromCanopy(su * (CANOPY.half - k), sv * (CANOPY.deep - k)), 0.5);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) clear('basin', ...fromCanopy(su * FOUNTAIN.half, FOUNTAIN.v + sv * FOUNTAIN.deep), 0.6);
  assert.deepEqual(bad, []);
});

test('PZ2 every tree and lamp has its bed or its corner of the court, and none stands in the fountain', () => {
  const bad = [];
  const within = (x, z) => BEDS.some((r) => inRing([x, z], r));
  const wet = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => fromCanopy(u * FOUNTAIN.half, FOUNTAIN.v + v * FOUNTAIN.deep));
  const all = [...LAMPS.map((p) => ['lamp', ...p]), ...COLUMNS.map(([x, z]) => ['cypress', x, z]), ...Array.from({ length: TREES.length / 4 }, (_, i) => ['tree', TREES[i * 4 + 1], TREES[i * 4 + 2]])];
  for (const [what, x, z] of all) if (!within(x, z) || inRing([x, z], wet)) bad.push(`${what} ${x.toFixed(1)}, ${z.toFixed(1)}`);
  assert.deepEqual(bad, []);
  for (const p of BEDS.flat()) assert.ok(!inRing(p, wet), `a bed's corner in the basin: ${p}`);
});

test('PZ3 the ways in are open: from the Boulevard to the canopy, and from the drive to the casino door', () => {
  const door = DOORS.find((d) => d.inside === 'inside-palazzo');
  for (const [[ax, az], [bx, bz]] of [[[228, -999.5], [272, -1003.5]], [[302, -989.6], [door.x, door.z]]]) {
    for (let i = 0; i <= 40; i++) {
      const [x, z] = [ax + ((bx - ax) * i) / 40, az + ((bz - az) * i) / 40];
      for (const r of BEDS) assert.ok(!inRing([x, z], r), `a bed across the walk at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  assert.ok(inRing([CANOPY.x, CANOPY.z], COURT));
});
