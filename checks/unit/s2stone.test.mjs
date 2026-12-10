// S2-L: the cream stone wall of the Guitar Center block (src/world/mediterranean.ts `addStoneBlock`): panels with joints and a plinth ledge over the north end of a big box, flat colour on the paint part.
import assert from 'node:assert/strict';
import test from 'node:test';
import { addStoneBlock } from '../../src/world/mediterranean.ts';

const ring = [[0, 0], [90, 0], [90, 60], [0, 60]];

test('S2-L the stone wall covers only the north zone of a big box, with joints and a ledge, the same every time', () => {
  const run = (north) => {
    const m = new Map();
    const n = addStoneBlock(m, ring, 12, north, 0xe6d3a6);
    return { m, n };
  };
  const a = run(30);
  const b = run(30);
  assert.deepEqual(a.m.get('paint').pos, b.m.get('paint').pos, 'the same every time');
  assert.equal(a.n, b.n);
  const pos = a.m.get('paint').pos;
  let zMax = -Infinity;
  for (let i = 2; i < pos.length; i += 3) zMax = Math.max(zMax, pos[i]);
  // the north wall (z = 0) is covered, the east and west walls only for their first 30 m, the south wall (z = 60) not at all
  assert.ok(zMax < 30 + 0.6, `nothing south of the zone: ${zMax.toFixed(1)}`);
  assert.ok(a.n > 40, `${a.n} quads (the panel, joints up and along, the ledge)`);
  const all = run(1000);
  assert.ok(all.n > a.n, 'a deeper zone covers more wall');
  assert.equal(run(-5).n, 0, 'no zone, no wall');
  assert.ok(pos.every(Number.isFinite), 'finite');
  const ys = pos.filter((_, i) => i % 3 === 1);
  assert.ok(Math.min(...ys) >= 0 && Math.max(...ys) <= 12, 'between the ground and the roofline');
});
