// Category 10's front on the Flamingo's north corner: its door is on the wall, and nothing solid of the Flamingo's stands before the door or the bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solidsOf } from './lib/districts-headless.mjs';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { CATEGORY_TEN } from '../../src/gameplay/insides.ts';
import { CATEGORY10_DOOR as DOOR, HURRICANE_BAR as BAR, besideCategory10 } from '../../src/districts/heroCategory10Facts.ts';

const at = { x: 105, z: -169 };
const edge = (p, q) => ({ p: [p[0] - at.x, p[1] - at.z], q: [q[0] - at.x, q[1] - at.z], n: [0, 0], len: Math.hypot(q[0] - p[0], q[1] - p[1]), at: 0 });

test('C1 the door is the middle of the cut corner', () => {
  const [a, c] = [[0.62, -261.99], [8.89, -268.4]];
  const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const off = Math.abs((DOOR.x - a[0]) * (c[1] - a[1]) - (DOOR.z - a[1]) * (c[0] - a[0])) / len;
  assert.ok(off < 0.15, `${off} m off the wall's line`);
  assert.ok(Math.abs(Math.hypot(DOOR.x - a[0], DOOR.z - a[1]) - len / 2) < 0.2);
  assert.ok(Math.abs(Math.hypot(...DOOR.out) - 1) < 0.01);
});

test('C2 the Flamingo leaves the corner to it and keeps its other walls', () => {
  assert.equal(besideCategory10(edge([0.67, -227.17], [0.62, -261.99]), at), null);
  assert.equal(besideCategory10(edge([0.62, -261.99], [8.89, -268.4]), at), null);
  const north = besideCategory10(edge([8.89, -277.49], [90, -277.7]), at);
  assert.equal(Math.min(north.p[0], north.q[0]) + at.x, 34);
  const other = edge([0.67, -227.17], [2, -200]);
  assert.equal(besideCategory10(other, at), other);
});

test('C3 nothing solid before the door or the bar, and the door is shut', async () => {
  const { builders } = await solidsOf(['heroFlamingo']);
  const solids = builders.get('hero-flamingo').colliders.filter((c) => c.topY > 0.3);
  const hit = (x, z) => solids.some((c) => c.minX < x && c.maxX > x && c.minZ < z && c.maxZ > z);
  for (const d of [1.2, 2, 3]) assert.ok(!hit(DOOR.x + DOOR.out[0] * d, DOOR.z + DOOR.out[1] * d), `clear ${d} m out`);
  assert.ok(hit(DOOR.x - DOOR.out[0] * 1.2, DOOR.z - DOOR.out[1] * 1.2), 'shut');
  for (const x of [BAR.x - 2, BAR.x, BAR.x + 2]) assert.ok(!hit(x, BAR.z - 1.5), `clear before the bar at ${x}`);
});

test('C4 the open door is a way in: no sliver of the Flamingo is left between the street and the hall', async () => {
  const { builders } = await solidsOf(['heroFlamingo', 'insideCategory10']);
  const left = [...builders.get('hero-flamingo').colliders].flatMap((c) => splitSolid(c, CATEGORY_TEN.rooms)?.out ?? [c]);
  const solids = [...left, ...builders.get('inside-category10').colliders].filter((c) => c.topY > 0.3 && c.minY < 0.8);
  const [ox, oz] = DOOR.out;
  const R = 0.3;
  for (const s of [-0.7, -0.35, 0, 0.35, 0.7]) for (let d = -3; d <= 3.4; d += 0.1) {
    const [x, z] = [DOOR.x - ox * d - oz * s, DOOR.z - oz * d + ox * s];
    const c = solids.find((q) => q.minX < x + R && q.maxX > x - R && q.minZ < z + R && q.maxZ > z - R);
    assert.ok(!c, `something solid ${d.toFixed(1)} m in, ${s} m aside: ${JSON.stringify(c)}`);
  }
});
