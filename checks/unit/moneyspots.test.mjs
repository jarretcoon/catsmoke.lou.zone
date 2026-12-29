// The doors of the valley's real banks and car dealers (data/street/money-spots.json, src/realMap/moneySpots.ts): each on a wall, with ground before it that is no street,
// and the ways to the nearest one that his phone tells him.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { pavement } from './lib/paved.mjs';

const { spots } = JSON.parse(fs.readFileSync('data/street/money-spots.json', 'utf8'));

test('MS1 there are plenty of both, all over the valley, and no two doors are one', () => {
  const [banks, cars] = [0, 1].map((k) => spots.filter((s) => s[0] === k));
  assert.ok(banks.length > 120 && cars.length > 70, `${banks.length} banks, ${cars.length} dealers`);
  for (const [i, a] of spots.entries()) {
    assert.ok(a[1].length > 1 && a.slice(2).every(Number.isFinite));
    for (const b of spots.slice(i + 1)) assert.ok(Math.hypot(a[2] - b[2], a[3] - b[3]) > 3, `${a[1]} and ${b[1]} share a door`);
  }
});

test('MS2 where he stands to go in is not in a street', () => {
  const pave = pavement(), bad = [];
  for (const [, name, x, z, yaw] of spots) if (pave(x + Math.sin(yaw) * 1.2, z + Math.cos(yaw) * 1.2).length) bad.push(name);
  assert.deepEqual(bad, []);
});
