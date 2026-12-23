// NearSolids (src/catPhysics.ts): Lou meets exactly the walls and floors he would meet with the whole map's boxes in the list.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moveCat, NearSolids } from '../../src/catPhysics.ts';

const seeded = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

test('a long walk among boxes is the same with the short list as with them all', () => {
  const r = seeded(7);
  const all = Array.from({ length: 4000 }, () => {
    const [x, z, w, d] = [r() * 600 - 300, r() * 600 - 300, 0.5 + r() * 12, 0.5 + r() * 12];
    return { minX: x, maxX: x + w, minZ: z, maxZ: z + d, minY: 0, topY: r() * 4, isWall: r() < 0.5 };
  });
  const near = new NearSolids();
  const walk = (pick) => {
    const q = seeded(3);
    const [pos, vel, at] = [{ x: 0, y: 8, z: 0 }, { x: 0, y: 0, z: 0 }, []];
    for (let i = 0; i < 6000; i++) {
      if (i % 60 === 0) [vel.x, vel.z] = [q() * 24 - 12, q() * 24 - 12];
      if (i % 200 === 0) vel.y = 6;
      vel.y -= 18 / 60;
      const floor = moveCat(pos, vel, 1 / 60, pick(pos));
      if (pos.y <= floor) [pos.y, vel.y] = [floor, 0];
      at.push(pos.x, pos.y, pos.z);
    }
    return at;
  };
  assert.deepEqual(walk((p) => near.along(all, p.x, p.z)), walk(() => all));
});

test('the list follows him, new boxes and moved ones; a way too long for it gets them all', () => {
  const box = (x) => ({ minX: x, maxX: x + 1, minZ: 0, maxZ: 1, minY: 0, topY: 1 });
  const all = [box(0), box(200)];
  const near = new NearSolids();
  assert.deepEqual([...near.along(all, 0, 0)], [all[0]]);
  assert.deepEqual([...near.along(all, 200, 0)], [all[1]]);
  all.push(box(210));
  assert.equal(near.along(all, 200, 0).length, 2);
  Object.assign(all[0], box(205));
  for (let i = 0; i < 13; i++) near.along(all, 200, 0);
  assert.equal(near.along(all, 200, 0).length, 3);
  assert.equal(near.along(all, 200, 0, 300, 0), all);
});
