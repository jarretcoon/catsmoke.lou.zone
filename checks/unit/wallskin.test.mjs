// The solid right behind a drawn wall (src/districts/rowGeo.ts, skin), and thin fences where a drive goes through them (src/world/laneBoxes.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { LANE, clearSolid, rect, skin } from '../../src/districts/rowGeo.ts';
import { createLaneIndex } from '../../src/world/laneBoxes.ts';

const builder = () => {
  const got = [];
  return { got, b: { collider: (x0, x1, z0, z1, y0, y1) => got.push([x0, x1, z0, z1, y0, y1]) } };
};
const solidAt = (got, x, z) => got.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
const HOME = { x: 0, z: 0 };
/** Points every half metre along an outline, `depth` in from the wall; an outline given clockwise from above has its inside to the right. */
const along = (ring, depth, corner = 2) =>
  ring.flatMap(([ax, az], i) => {
    const [cx, cz] = ring[(i + 1) % ring.length];
    const len = Math.hypot(cx - ax, cz - az);
    const [ux, uz] = [(cx - ax) / len, (cz - az) / len];
    return Array.from({ length: Math.floor(len / 0.5) - 2 * corner + 1 }, (_, k) => [ax + ux * (k + corner) * 0.5 - uz * depth, az + uz * (k + corner) * 0.5 + ux * depth]);
  });
const SLANTED = [[0, 0], [31, 17], [14, 48], [-17, 31]];

test('S1 behind every wall of a slanted building it is solid from half a metre in', () => {
  const { got, b } = builder();
  skin(b, SLANTED, HOME, 0, 9);
  for (const [x, z] of along(SLANTED, 0.6)) assert.ok(solidAt(got, x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`);
});

test('S2 and nothing of it stands out of the wall by more than a hand, or half a metre at a corner', () => {
  const { got, b } = builder();
  skin(b, SLANTED, HOME, 0, 9);
  for (const [x, z] of [...along(SLANTED, -0.35, 4), ...along(SLANTED, -0.6)]) assert.ok(!solidAt(got, x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`);
});

test('S3 a drive through the wall stays open, and the wall beside it is solid', () => {
  const { got, b } = builder();
  const road = [[20, -40], [20, 60]];
  clearSolid(b, rect(0, 40, 0, 20), HOME, 0, 9, [road]);
  for (let z = -1; z <= 21; z += 0.5) assert.ok(!solidAt(got, 20, z) && !solidAt(got, 20 + LANE - 0.3, z), `in the drive at ${z}`);
  assert.ok(solidAt(got, 20 + LANE + 2, 0.6) && solidAt(got, 20 - LANE - 2, 0.6), 'the front either side of it');
});

test('S4 the edges somebody else draws are left to them', () => {
  const { got, b } = builder();
  skin(b, rect(0, 40, 0, 20), HOME, 0, 9, [], (mx) => mx < 1);
  assert.ok(!solidAt(got, 0.6, 10) && solidAt(got, 39.4, 10));
});

test('S5 a fence a drive goes through stands on both sides of it', () => {
  const lanes = createLaneIndex();
  lanes.add([{ points: [-30, 50, 30, 50], width: 3.5, y: 0 }]);
  const left = lanes.cut([8.3, 8.5, 0, 100], 0, 2.1);
  assert.deepEqual(left.map(([x0, x1]) => [x0, x1]), [[8.3, 8.5], [8.3, 8.5]]);
  assert.ok(left[0][3] > 46 && left[0][3] < 48.5 && left[1][2] > 51.5 && left[1][2] < 54, JSON.stringify(left));
});
