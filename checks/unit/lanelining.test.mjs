// The ways through buildings (src/districts/laneOpenings.ts, laneLining.ts): walls with their picture, and a wall across a lane that stops inside.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const ds = await solidsOf(['heroParkMgm']);
const b = ds.builders.get('hero-parkmgm');
let lining = null;
b.mount.traverse((o) => {
  if (o.name === 'lane-lining') lining = o;
});

test('T1 the lining of a way through is painted and lit, and its picture lies in one half: the wall\'s or the ceiling\'s', () => {
  assert.ok(lining, 'Park MGM has ways through');
  assert.ok(lining.material.map && lining.material.emissiveMap);
  const [p, uv] = ['position', 'uv'].map((n) => lining.geometry.getAttribute(n));
  assert.equal(uv.count, p.count);
  for (let i = 0; i < p.count; i += 3) {
    const ys = [0, 1, 2].map((k) => p.getY(i + k));
    const vs = [0, 1, 2].map((k) => uv.getY(i + k));
    const flat = Math.max(...ys) - Math.min(...ys) < 1e-3;
    assert.ok(vs.every((v) => (flat ? v > 0 && v < 0.5 : v > 0.5 && v < 1)), `corner ${i}: ${flat ? 'ceiling' : 'wall'} at v ${vs}`);
  }
});

test('T2 where four lanes meet the garage and one goes on, a wall closes the rest', () => {
  // the way in from the east at x -345.7: the drive that goes on is 3.5 m wide at z 1158.7, the other lanes end beside it
  const p = lining.geometry.getAttribute('position');
  const across = [];
  for (let i = 0; i < p.count; i += 6) {
    const c = [0, 1, 2, 3, 4, 5].map((k) => [p.getX(i + k) + b.frame.x, p.getY(i + k), p.getZ(i + k) + b.frame.z]);
    const [x, y, z] = [0, 1, 2].map((k) => c.map((q) => q[k]));
    // (between the ends of two lanes a short piece runs back, 1.8 m, and closes what is left there)
    if (Math.max(...y) - Math.min(...y) < 1 || Math.max(...x) - Math.min(...x) > 1.9) continue;
    if (Math.min(...x) < -349 || Math.min(...x) > -346) continue;
    across.push([Math.min(...z), Math.max(...z)]);
  }
  const covered = (z) => across.some(([a, c]) => z >= a - 0.01 && z <= c + 0.01);
  for (const z of [1153, 1154, 1155, 1162.5, 1163.5, 1164.5]) assert.ok(covered(z), `open at z ${z}`);
  for (const z of [1158, 1158.7, 1159.4]) assert.ok(!covered(z), `the drive is walled up at z ${z}`);
});
