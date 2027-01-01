// The small car parks between the buildings of the side streets (scripts/back-lots.mjs) and the vacant lots and lawns nobody has mapped (scripts/bare-ground.mjs).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { BARE_GROUND } from '../../src/districts/bareGround.ts';
import { onHandGround } from '../../src/districts/handGround.ts';
import { BACK_LOTS } from '../../src/districts/lostGround.ts';
import { lotCarsIn } from '../../src/districts/s2LotCarSelect.ts';
import { centroid, inRing, polyArea } from '../../src/world/buildingGen.ts';

const sides = (o) => o.map((p, i) => Math.hypot(o[(i + 1) % o.length][0] - p[0], o[(i + 1) % o.length][1] - p[1]));

test('BL1 nothing stands on the small lots, nor where a shrub grows on a vacant one', () => {
  for (const s of ['back-lots', 'bare-ground']) execFileSync(process.execPath, ['--max-old-space-size=8000', `scripts/${s}.mjs`, '--check'], { stdio: 'pipe' });
});

test('BL2 each lot is as deep as whole rows and their aisles, along the edge its rows are counted from', () => {
  assert.ok(BACK_LOTS.length > 300);
  for (const a of BACK_LOTS) {
    const [long, deep] = sides(a.polys[0].o);
    assert.ok(long > 12 && [12.5, 18, 30.5, 36, 48.5, 54, 66.5, 72, 84.5, 90].some((d) => Math.abs(d - deep) < 0.3), `${a.id} is ${long.toFixed(1)} by ${deep.toFixed(1)}`);
    assert.ok(onHandGround(...centroid(a.polys[0].o)), `${a.id} is the valley's`);
  }
});

test('BL3 they fill up with cars, each between its painted lines', () => {
  let [cars, lots] = [0, 0];
  for (const a of BACK_LOTS.slice(0, 120)) {
    const o = a.polys[0].o;
    const [x, z] = centroid(o);
    const box = { x0: x - 100, x1: x + 100, z0: z - 100, z1: z + 100 };
    const got = lotCarsIn(box, { x, z }, [{ areas: [a] }], [], [], [], () => true);
    for (const c of got) assert.ok(inRing([c.x + x, c.z + z], o));
    cars += got.length;
    lots += polyArea(a.polys[0]) / (2.7 * 12.5);
  }
  assert.ok(cars > lots * 0.55, `${cars} cars on ${Math.round(lots)} stalls`); // (a row that ended at the lot's edge had none)
});

test('BL4 the vacant lots and lawns are pieces of ground, and no shrub grows outside its own', () => {
  assert.ok(BARE_GROUND.length > 15);
  for (const a of BARE_GROUND) for (const p of a.polys) {
    assert.ok(polyArea(p) > 300, a.id);
    for (const s of a.spots) assert.ok(inRing(s, p.o) && !p.h.some((h) => inRing(s, h)), `${a.id} at ${s}`);
  }
});
