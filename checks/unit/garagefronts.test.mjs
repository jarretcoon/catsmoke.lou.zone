// The outside of the plain car parks (src/districts/garageFronts.ts, scripts/garage-doors.mjs): every one has its walls, its ways in stand where the map's driveways end,
// nothing sticks out farther than it should, and what hangs over a driveway hangs higher than a truck.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { DOORS, doors, doorsText, garages } from '../../scripts/garage-doors.mjs';
import { boardLines, garageFronts } from '../../src/districts/garageFronts.ts';
import { inRing } from '../../src/world/buildingGen.ts';
import { build } from '../../src/world/realBuildings.ts';

const list = garages();
const made = doors();
const open = { lane: () => false, paved: () => false, built: () => false, busy: () => false };
const seg = (x, z, a, b) => { const [dx, dz] = [b[0] - a[0], b[1] - a[1]]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const off = (g, x, z) => Math.min(...g.area.polys.flatMap((p) => [p.o, ...p.h].flatMap((r) => r.map((q, i) => seg(x, z, q, r[(i + 1) % r.length])))));
const within = (g, x, z) => g.area.polys.some((p) => inRing([x, z], p.o) && !p.h.some((h) => inRing([x, z], h)));

test('GF1 the ways in are up to date, and each is on a wall of its car park', () => {
  assert.equal(fs.readFileSync(DOORS, 'utf8').replace(/\r\n/g, '\n'), doorsText(made), 'run node scripts/garage-doors.mjs');
  assert.ok(Object.values(made).flat().length > 80);
  for (const g of list) for (const [x, z, nx, nz, half] of made[g.area.id] ?? []) {
    assert.ok(off(g, x, z) < 0.45, `${g.area.id}: ${x}, ${z}`);
    assert.ok(within(g, x - nx * 0.8, z - nz * 0.8) && !within(g, x + nx * 0.8, z + nz * 0.8), `${g.area.id}: ${x}, ${z} faces in`);
    assert.ok(half > 1.7 && half < 12, `${g.area.id}: ${half}`);
  }
});
test('GF2 every plain car park has walls all round, and only once', () => {
  assert.ok(list.length > 80, `${list.length}`);
  for (const g of list) {
    const parts = new Map();
    garageFronts(parts, [g], [0, 0], open);
    const p = parts.get('wall/garage');
    let area = 0;
    for (let i = 0; i < p.pos.length; i += 12) if (off(g, p.pos[i], p.pos[i + 2]) < 0.45 && off(g, p.pos[i + 3], p.pos[i + 5]) < 0.45) area += Math.hypot(p.pos[i + 3] - p.pos[i], p.pos[i + 5] - p.pos[i + 2]) * (p.pos[i + 7] - p.pos[i + 1]);
    const round = g.area.polys.flatMap((q) => [q.o, ...q.h]).reduce((s, r) => s + r.reduce((t, a, i) => t + Math.hypot(r[(i + 1) % r.length][0] - a[0], r[(i + 1) % r.length][1] - a[1]), 0), 0);
    const holes = (made[g.area.id] ?? []).reduce((s, d) => s + d[4] * 2 * Math.min(4.55, g.height), 0);
    assert.ok(Math.abs(area - (round * g.height - holes)) < round * g.height * 0.02, `${g.area.id}: ${area.toFixed(0)} of ${(round * g.height - holes).toFixed(0)} m2`);
    // (and the picture faces out)
    for (let i = 0; i < p.pos.length; i += 12) {
      const [x, z] = [(p.pos[i] + p.pos[i + 3]) / 2, (p.pos[i + 2] + p.pos[i + 5]) / 2];
      if (off(g, x, z) < 0.45) assert.ok(!within(g, x + p.nrm[i] * 0.5, z + p.nrm[i + 2] * 0.5), `${g.area.id}: a wall turned in at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
    assert.ok(![...build([g], [0, 0]).parts.keys()].some((k) => k.startsWith('facade')), `${g.area.id} is painted twice`);
  }
});
test('GF3 nothing stands out more than a yard, and over a way in nothing hangs lower than 4.5 m', () => {
  for (const g of list) {
    const parts = new Map();
    const signs = garageFronts(parts, [g], [0, 0], open);
    const doorsHere = made[g.area.id] ?? [];
    for (const [key, p] of parts) for (let i = 0; i < p.pos.length; i += 3) {
      const [x, y, z] = [p.pos[i], p.pos[i + 1], p.pos[i + 2]];
      if (within(g, x, z)) continue;
      const d = off(g, x, z);
      assert.ok(d < 1.7, `${g.area.id}: ${key} stands ${d.toFixed(2)} m out at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      // (from this corner to the next: a long edge has none in the middle)
      if (y >= 4.5 || i + 5 >= p.pos.length || Math.floor(i / 12) !== Math.floor((i + 3) / 12)) continue;
      for (const [a, c, nx, nz, half] of doorsHere) for (let k = 0; k <= 40; k++) {
        const [px, pz] = [x + ((p.pos[i + 3] - x) * k) / 40 - a, z + ((p.pos[i + 5] - z) * k) / 40 - c];
        const out = px * nx + pz * nz;
        assert.ok(out < 0.1 || out > 2 || Math.abs(px * nz - pz * nx) > half - 0.01, `${g.area.id}: ${key} in the way in at ${(px + a).toFixed(1)}, ${y.toFixed(1)}, ${(pz + c).toFixed(1)}`);
      }
    }
    if ((made[g.area.id] ?? []).length) assert.ok(signs.some((s) => s.lines.some((l) => /PARKING|GARAGE/.test(l))), `${g.area.id} says nothing`);
    for (const s of signs) assert.ok(s.w > 0.5 && s.h > 0.4, `${g.area.id}: a board ${s.w} by ${s.h}`);
  }
});
test('GF4 the boards say what people call them', () => {
  assert.deepEqual(boardLines('MGM Grand Self Parking'), ['MGM GRAND', 'SELF PARKING']);
  assert.deepEqual(boardLines("Binion's Gambling Hall and Hotel Self Parking"), ["BINION'S", 'SELF PARKING']);
  assert.deepEqual(boardLines('Employee Parking Lot'), ['EMPLOYEE PARKING']);
  assert.deepEqual(boardLines('Promenade Garage'), ['PROMENADE', 'GARAGE']);
  assert.deepEqual(boardLines(''), ['PARKING']);
  for (const g of list) for (const l of boardLines(g.area.tags.name ?? '')) assert.ok(l.length < 34, l);
});
test('GF5 it costs little', () => {
  let all = 0;
  for (const g of list) {
    const parts = new Map();
    garageFronts(parts, [g], [0, 0], open);
    const n = [...parts.values()].reduce((s, p) => s + p.pos.length / 3, 0);
    all += n;
    assert.ok(n < 22000, `${g.area.id} ${g.area.tags.name}: ${n} corners`);
  }
  assert.ok(all < 700000, `${all}`);
});
