// The Boulevard's sidewalks past the Beltway (southRoads.district.ts) and the walls at the city's edge: nobody walks through one or behind it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const walls = JSON.parse(readFileSync('data/street/edge.json', 'utf8')).walls.filter(([kind]) => kind !== 3).flatMap(([, ...p]) => p.slice(2).flatMap((_, i) => (i % 2 ? [] : [p.slice(i, i + 4)])));

test('SW1 no sidewalk crosses a wall of the edge or runs behind one', async () => {
  const { builders } = await solidsOf(['southRoads'], '?map=real');
  const walks = [...builders.values()].flatMap((b) => b.mount?.userData?.walkways ?? []);
  assert.ok(walks.length > 80, `${walks.length} walks`);
  const side = (ax, az, bx, bz, x, z) => (bx - ax) * (z - az) - (bz - az) * (x - ax);
  const bad = [];
  for (const { id, points: p } of walks) for (let i = 2; i < p.length; i += 2) {
    const [ax, az, bx, bz] = [p[i - 2], p[i - 1], p[i], p[i + 1]];
    for (const [cx, cz, dx, dz] of walls) {
      if (Math.min(ax, bx) > Math.max(cx, dx) || Math.max(ax, bx) < Math.min(cx, dx) || Math.min(az, bz) > Math.max(cz, dz) || Math.max(az, bz) < Math.min(cz, dz)) continue;
      if (side(ax, az, bx, bz, cx, cz) * side(ax, az, bx, bz, dx, dz) < 0 && side(cx, cz, dx, dz, ax, az) * side(cx, cz, dx, dz, bx, bz) < 0) bad.push(`${id} at ${ax.toFixed(0)}, ${az.toFixed(0)}`);
    }
  }
  assert.deepEqual(bad, []);
});
