// S2-N: the clutter on a flat roof (src/world/mediterranean.ts `addRoofUnits`): grey units, dark vent stacks and skylights in the gear and steel parts, clear of every wall, the same every time.
import assert from 'node:assert/strict';
import test from 'node:test';
import { MED_FLAT_ROOFS, addRoofUnits } from '../../src/world/mediterranean.ts';

const sq = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];

test('S2-N a big flat roof carries units, vents and skylights 2.5 m clear of its walls, in gear and steel only, the same every time', () => {
  const run = (ring, H) => {
    const m = new Map();
    const n = addRoofUnits(m, ring, H);
    return { m, n };
  };
  const ring = sq(100, 200, 80, 50);
  const a = run(ring, 10);
  const b = run(ring, 10);
  assert.deepEqual(a.m.get('gear').pos, b.m.get('gear').pos, 'the same every time');
  assert.ok(a.n >= 10, `${a.n} things on a 4,000 m2 roof`);
  assert.ok(a.n <= 40 + 16, 'capped');
  assert.deepEqual([...a.m.keys()].sort(), ['gear', 'steel'], 'no new part');
  for (const p of a.m.values()) {
    assert.ok(p.pos.every(Number.isFinite) && p.nrm.every(Number.isFinite), 'finite');
    for (let i = 0; i + 2 < p.pos.length; i += 3) {
      const [x, y, z] = [p.pos[i], p.pos[i + 1], p.pos[i + 2]];
      assert.ok(x > 100 + 2.4 && x < 180 - 2.4 && z > 200 + 2.4 && z < 250 - 2.4, `vertex ${x},${z} is clear of the walls`);
      assert.ok(y >= 10 - 1e-6 && y <= 10 + 2.1, `vertex at ${y} stands on the roof`);
    }
  }
  // a different roof gets a different arrangement (the hash is of the building's own corners)
  assert.notDeepEqual(run(sq(300, 400, 80, 50), 10).m.get('gear').pos.map((v, i) => (i % 3 === 1 ? v : 0)), a.m.get('gear').pos.map((v, i) => (i % 3 === 1 ? v : 0)));
  // a small or low roof gets nothing, and a winding either way is the same
  assert.equal(run(sq(0, 0, 10, 10), 10).n, 0, 'a pad roof is left alone');
  assert.equal(run(ring, 3).n, 0, 'and so is a low shed');
  assert.equal(run([...ring].reverse(), 10).n, a.n, 'winding does not matter');
  assert.ok(MED_FLAT_ROOFS.every((c) => ((c >> 16) & 255) < 215 && ((c >> 16) & 255) - (c & 255) >= 40), 'the flat roofs are a warm cream-tan, not white or cold grey');
});
