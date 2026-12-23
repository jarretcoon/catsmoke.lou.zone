// The Gateway Arches (src/districts/heroGateway.district.ts): as high as they are, crossing over the road, their feet and their sign out of its way.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { ALONG, ARCHES, ARCH_H, ORIGIN, SIGN, THICK, halfWidth, onArch } from '../../src/districts/heroGatewayPlan.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = path.join(ROOT, 'data', 'osm', 'chunks', 'strat');
const roads = fs.readdirSync(DIR).filter((f) => /^e.*\.json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).ways ?? []).filter((w) => w.cls === 'primary' && /Las Vegas Boulevard/.test(w.tags?.name ?? ''));
const toRoad = (x, z) => Math.min(...roads.flatMap((w) => w.pts.slice(1).map(([bx, bz], i) => {
  const [ax, az] = w.pts[i];
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
  return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
})));

test('gateway: 80 feet high, both arches through one middle', () => {
  for (const i of [0, 1]) {
    const [x, y, z] = onArch(i, 0.5);
    assert.ok(Math.abs(y + THICK / 2 - ARCH_H) < 0.15);
    assert.ok(Math.hypot(x - ORIGIN.x, z - ORIGIN.z) < 0.6);
    assert.equal(onArch(i, 0)[1], 0);
    assert.ok(halfWidth(0) > halfWidth(0.5) * 1.8, 'broad at the feet');
  }
});

test('gateway: each arch comes down on both sides of the road, clear of its lanes', () => {
  const side = ([x, z]) => (x - ORIGIN.x) * -ALONG.z + (z - ORIGIN.z) * ALONG.x;
  for (const [a, c] of ARCHES) {
    assert.ok(side(a) * side(c) < 0, 'one foot each side');
    for (const [x, z] of [a, c]) assert.ok(toRoad(x, z) > 8, `${x}, ${z} is ${toRoad(x, z).toFixed(1)} m from the road line`);
  }
});

test('gateway: a truck passes under the sign', () => assert.ok(SIGN.y - SIGN.h / 2 > 6));
