// The half-built ballpark (src/districts/heroBallparkPlan.ts): on its mapped outline, as high as it is, out of every road, and with a way in and out.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { ARCHES, BACK, CRANES, FENCE, FRONT, GATE, ORIGIN, RIM, SHORING, SITE, STANDS, WAY_IN, belt, onArch, reach, round } from '../../src/districts/heroBallparkPlan.ts';
import { near, within } from '../../src/districts/rowGeo.ts';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'osm', 'chunks', 'south');
const roads = fs.readdirSync(DIR).filter((f) => /^e.*\.json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).ways ?? [])
  .filter((w) => /motorway|trunk|primary|secondary|tertiary|residential|unclassified|service|link/.test(w.cls ?? '')).map((w) => w.pts);
const circle = Array.from({ length: 180 }, (_, i) => (i / 90) * Math.PI - Math.PI);

test('ballpark: the roads were found, and the fence, the cranes and the arches keep off them', () => {
  assert.ok(roads.length > 50, `${roads.length} roads`);
  for (const a of circle) assert.ok(!near(...round(a, FENCE), roads, 5), `the fence at ${round(a, FENCE).map(Math.round)}`);
  for (const c of CRANES) assert.ok(!near(...c.at, roads, 9), `a crane at ${c.at.map(Math.round)}`);
});

test('ballpark: 290 feet at the third arch, and every foot on the outline', () => {
  assert.ok(Math.abs(Math.max(...ARCHES.map((a) => onArch(a, 0)[1])) - 88.4) < 0.01);
  for (const a of ARCHES) for (const t of [-1, 1]) {
    const [x, y, z] = onArch(a, t);
    assert.equal(y, 0);
    assert.ok(within(SITE, x, z), 'inside the outline');
    const d = Math.hypot(x - ORIGIN.x, z - ORIGIN.z);
    assert.ok(d > 90, `${d.toFixed(0)} m out`);
  }
  assert.equal(ARCHES.filter((a) => a.to === 1).length, 4, 'four whole arches on 16 December');
});

test('ballpark: the arches clear the stands, and the towers stand on the field', () => {
  for (const a of ARCHES.filter((q) => q.to === 1)) for (let t = -0.98; t < 0.99; t += 0.02) {
    const [x, y, z] = onArch(a, t);
    const f = share(x, z);
    if (within(belt(-STANDS, STANDS, 0.6, BACK), x, z)) assert.ok(y - 5 > RIM, `${y.toFixed(0)} m up at ${f.toFixed(2)} of the way out`);
  }
  for (const [k, t] of SHORING) {
    const [x, , z] = onArch(ARCHES[k], t);
    assert.ok(share(x, z) < FRONT - 0.04);
  }
});

test('ballpark: Lou can walk in through the gate to the infield', () => {
  const solid = [belt(-STANDS, STANDS, FRONT, BACK), belt(STANDS, WAY_IN, 0.7, BACK), belt(-WAY_IN, -STANDS, 0.7, BACK)];
  for (let f = FENCE + 0.05; f > 0; f -= 0.02) {
    const [x, z] = round(Math.PI, f);
    for (const s of solid) assert.ok(!within(s, x, z), `shut at ${f.toFixed(2)}`);
    for (const c of CRANES) assert.ok(Math.hypot(c.at[0] - x, c.at[1] - z) > 9);
  }
  assert.ok(reach(Math.PI) * FENCE * GATE * 2 > 10, 'a gate ten metres wide');
});

function share(x, z) {
  // by turning the point into the outline's own polar numbers
  let best = [1e9, 0];
  for (const a of circle) for (const f of [0.5, 1]) {
    const [px, pz] = round(a, f);
    const d = Math.abs(Math.atan2(pz - ORIGIN.z, px - ORIGIN.x) - Math.atan2(z - ORIGIN.z, x - ORIGIN.x));
    if (d < best[0]) best = [d, Math.hypot(x - ORIGIN.x, z - ORIGIN.z) / Math.hypot(px - ORIGIN.x, pz - ORIGIN.z) * f];
  }
  return best[1];
}
