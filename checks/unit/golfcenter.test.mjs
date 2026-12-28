// The Las Vegas Golf Center across from Town Square (heroGolfCenter.district.ts): on its mapped outline, both decks reachable on foot, a ball to hit at the bays it says so, the net whole, the drives open.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ARBOURS, DECK, DEEP, DOOR, FENCE, FLIGHT, FLIGHTS, HOUSE, ISLAND, LAMPS, NET, NET_TOP, PORCH, PORCH_Y, WINDOW, WINGS } from '../../src/districts/golfCenterPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { inside } from '../../src/world/golfCourses.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';

const WAY = 'way/764238488';
const ways = [];
let mapped;
for (const f of fs.readdirSync('data/osm/areas/south')) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/south/${f}`, 'utf8')).areas ?? []) if (a.id === WAY) mapped = a;
for (const f of fs.readdirSync('data/osm/chunks/south')) for (const w of JSON.parse(fs.readFileSync(`data/osm/chunks/south/${f}`, 'utf8')).ways ?? []) if (w.k === 'road') ways.push(w);
const out = await solidsOf(['heroGolfCenter', 'golf'], '?map=real', []);
const solids = [...out.get('hero-golf-center'), ...out.get('golf-las-vegas')];
const b = out.builders.get('hero-golf-center');
const at = (x, z, r, y0 = 0.3, y1 = 1.2) => solids.filter((c) => c.minY < y1 && c.topY > y0 && x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);
/** A wing's frame, as the district has it: u from its east end, v out over the field. */
const wing = (k, u, v) => {
  const [[ax, az], [bx, bz]] = [WINGS[k].from, WINGS[k].to];
  const l = Math.hypot(bx - ax, bz - az);
  const [cx, cz] = [(bx - ax) / l, (bz - az) / l];
  return [ax + cx * u - cz * v, az + cz * u + cx * v];
};
const lengthOf = (k) => Math.hypot(WINGS[k].from[0] - WINGS[k].to[0], WINGS[k].from[1] - WINGS[k].to[1]);

test('GC1 the clubhouse stands on its mapped outline, and only here', () => {
  assert.ok(HERO_IDS.has(WAY));
  const o = mapped.polys[0].o;
  for (const [x, z] of HOUSE) assert.ok(inside(x, z, o) || o.some((p, i) => { const q = o[(i + 1) % o.length]; const [dx, dz] = [q[0] - p[0], q[1] - p[1]]; const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) < 0.6; }), `${x}, ${z}`);
});
test('GC2 the field lies before the bays, and nobody stands in it but the car', () => {
  for (const k of [0, 1]) for (let u = 2; u < lengthOf(k); u += 3) {
    assert.ok(inside(...wing(k, u, 4), FENCE), `wing ${k} at ${u}`);
    assert.ok(!inside(...wing(k, u, -DEEP), FENCE), `behind wing ${k} at ${u}`);
  }
  assert.ok(inside(ISLAND.x, ISLAND.z, FENCE));
  for (const [x, z] of LAMPS) assert.ok(!inside(x, z, FENCE), `a lamp in the field at ${x}, ${z}`);
});
test('GC3 on foot from the drive: the door, the bar, the lower bays, the stairs', () => {
  const got = reach(solids, 100, 5290, [90, 300, 5230, 5345]);
  const spots = [[DOOR.x - 1.2, DOOR.z], [WINDOW.x + 1.5, WINDOW.z], ...ARBOURS.map(([x, z]) => [x, z]), ...FLIGHTS.map((f) => wing(f.wing, f.u, -DEEP - FLIGHT.n * FLIGHT.run - 0.6))];
  for (const s of b.shopSpots) if (s.kind === 'golf' && s.position.y < 1) spots.push([s.position.x, s.position.z]);
  for (const [x, z] of spots) assert.ok(got.from(x, z) < 1, `cannot get to ${x.toFixed(1)}, ${z.toFixed(1)}`);
});
test('GC4 the stairs carry him up, and the upper deck runs the whole way', () => {
  for (const f of FLIGHTS) {
    let y = 0;
    for (let v = -DEEP - FLIGHT.n * FLIGHT.run - 0.5; v < -DEEP + 1.5; v += 0.05) {
      const [x, z] = wing(f.wing, f.u, v);
      // (as his own feet do it: src/catPhysics.ts, a step of 0.56 m, 0.28 m wide)
      const over = (c, r) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r;
      assert.deepEqual(solids.filter((c) => over(c, 0.28) && y + 0.9 > c.minY && y < c.topY - 0.05 && (c.isWall || c.topY > y + 0.56)).map((c) => [c.minX, c.minZ, c.topY]), [], `something on the stairs at ${v.toFixed(1)}, ${y.toFixed(2)} m up`);
      const top = Math.max(0, ...solids.filter((c) => over(c, 0.24) && c.topY <= y + 0.56).map((c) => c.topY));
      assert.ok(top > y - 0.2, `a hole in the stairs at ${v.toFixed(1)}`);
      y = top;
    }
    assert.ok(Math.abs(y - DECK.y) < 0.02, `the stairs end at ${y}`);
  }
  for (const k of [0, 1]) for (let u = 0.9; u < lengthOf(k) - 0.9; u += 0.4) {
    const [x, z] = wing(k, u, -3.6);
    assert.ok(solids.some((c) => Math.abs(c.topY - DECK.y) < 0.02 && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ), `no deck at ${u.toFixed(1)} of wing ${k}`);
    assert.deepEqual(at(x, z, 0.25, DECK.y + 0.3, DECK.y + 1), [], `something on the deck at ${u.toFixed(1)} of wing ${k}`);
  }
});
test('GC5 a bucket of balls on both decks, each where he can stand', () => {
  const golf = b.shopSpots.filter((s) => s.kind === 'golf');
  assert.ok(golf.length >= 10, `${golf.length} bays`);
  assert.ok(golf.some((s) => s.position.y > 3) && golf.some((s) => s.position.y < 1));
  for (const s of golf) assert.deepEqual(at(s.position.x, s.position.z, 0.25, s.position.y + 0.3, s.position.y + 1), [], `${s.position.x}, ${s.position.z}`);
});
test('GC6 the net has no hole', () => {
  for (let i = 1; i < NET.length; i++) {
    const [p, q] = [NET[i - 1], NET[i]];
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.5);
    for (let k = 0; k <= n; k++) for (const y of [0.5, NET_TOP - 1]) { const [x, z] = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]; assert.ok(at(x, z, 0.2, y, y + 0.1).length, `a hole at ${x.toFixed(1)}, ${y}, ${z.toFixed(1)}`); }
  }
});
test('GC7 the drives stay open, under the porch too', () => {
  // (whatever hangs lower than 4.5 m over a lane is cut away when the place is built: the porch must clear that by itself)
  assert.ok(PORCH_Y.under >= 4.6);
  let [seen, under] = [0, 0];
  for (const w of ways) for (let i = 1; i < w.pts.length; i++) {
    const [[ax, az], [bx, bz]] = [w.pts[i - 1], w.pts[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
    for (let k = 0; k <= n; k++) {
      const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      if (x < 50 || x > 360 || z < 5040 || z > 5345) continue;
      seen++;
      if (inside(x, z, PORCH)) under++;
      assert.deepEqual(at(x, z, 1.2, 0.3, 4.5).map((c) => [c.minX, c.maxX, c.minZ, c.maxZ, c.topY]), [], `way ${w.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  assert.ok(seen > 100 && under > 5, `${seen} points of road, ${under} under the porch`);
});
