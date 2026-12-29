// Palace Station (heroPalaceStation.district.ts): on its mapped outlines and drawn only here, its doors reachable on foot, its drives open under both canopies,
// the rooms of the inside within its walls.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { PALACE } from '../../src/districts/palaceStationPlan.ts';
import * as ROOMS from '../../src/realMap/palaceStationFacts.ts';
import { inside } from '../../src/world/golfCourses.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';

const areas = new Map();
const ways = new Map();
for (const part of ['strat', 'strip']) {
  for (const f of fs.readdirSync(`data/osm/areas/${part}`)) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/${part}/${f}`, 'utf8')).areas ?? []) if (PALACE.ways.includes(a.id)) areas.set(a.id, a);
  for (const f of fs.readdirSync(`data/osm/chunks/${part}`)) for (const w of JSON.parse(fs.readFileSync(`data/osm/chunks/${part}/${f}`, 'utf8')).ways ?? []) if (w.k === 'road') ways.set(w.id, w);
}
const { x0, x1, z0, z1 } = PALACE.site;
const out = await solidsOf(['heroPalaceStation'], '?map=real', []);
const solids = out.get(PALACE.id);
const b = out.builders.get(PALACE.id);
const at = (x, z, r, y0 = 0.3, y1 = 1.2) => solids.filter((c) => c.minY < y1 && c.topY > y0 && x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);
const away = (door, d, s = 0) => [door.x + door.out[0] * d - door.out[1] * s, door.z + door.out[1] * d + door.out[0] * s];
/** How far a point lies from a closed line. */
const from = (x, z, ring) => Math.min(...ring.map((p, i) => {
  const q = ring[(i + 1) % ring.length];
  const [dx, dz] = [q[0] - p[0], q[1] - p[1]];
  const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t);
}));

test('PS1 the casino and the tower stand on their mapped outlines, and only here', () => {
  assert.equal(areas.size, 2);
  for (const id of PALACE.ways) assert.ok(HERO_IDS.has(id), id);
  const casino = areas.get('way/276425915').polys[0].o;
  for (const [x, z] of [...PALACE.casino, ...PALACE.bingo]) assert.ok(from(x, z, casino) < 1.6 || inside(x, z, casino), `${x}, ${z}`);
  const tower = areas.get('way/543645430').polys[0].o;
  const t = PALACE.tower;
  assert.ok(inside(t.x, t.z, tower));
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const [x, z] = [t.x + t.out[1] * -u * t.half + t.out[0] * v * t.deep, t.z + t.out[0] * u * t.half + t.out[1] * v * t.deep];
    assert.ok(inside(x, z, tower) || from(x, z, tower) < 6, `a corner of the tower ${from(x, z, tower).toFixed(1)} m out, at ${x.toFixed(0)}, ${z.toFixed(0)}`);
  }
});
test('PS2 every room lies within the casino, clear of its walls', () => {
  const casino = areas.get('way/276425915').polys[0].o;
  for (const name of ['CASINO', 'BINGO', 'SPORTS', 'FOOD', 'LOUNGE', 'LOBBY', 'WALK']) {
    const r = ROOMS[name];
    for (let x = r.x0; x <= r.x1; x += 1) for (const z of [r.z0, r.z1]) assert.ok(inside(x, z, casino) && from(x, z, casino) > 1, `${name} at ${x}, ${z}`);
    for (let z = r.z0; z <= r.z1; z += 1) for (const x of [r.x0, r.x1]) assert.ok(inside(x, z, casino) && from(x, z, casino) > 1, `${name} at ${x}, ${z}`);
    assert.ok(r.h + 0.9 < PALACE.low, `${name} is higher than the roof`);
  }
});
test('PS3 on foot from the avenue: both doors, the cinema', () => {
  const got = reach(solids, -200, -3200, [x0, x1, z0, z1]);
  const spots = [away(ROOMS.DOOR, 1.2), away(ROOMS.DOOR, 1.2, 2.4), away(ROOMS.DOOR, 1.2, -2.4), away(ROOMS.HOTEL_DOOR, 1.2)];
  for (const s of b.shopSpots) spots.push([s.position.x, s.position.z]);
  assert.ok(b.shopSpots.length >= 1);
  for (const [x, z] of spots) assert.ok(got.from(x, z) < 0.8, `cannot get to ${x.toFixed(1)}, ${z.toFixed(1)}`);
});
test('PS4 the drives stay open, under the canopies too', () => {
  // (whatever hangs lower than 4.5 m over a lane is cut away when the place is built: the roofs must clear that by themselves)
  assert.ok(PALACE.canopy.under >= 4.6 && PALACE.porch.under >= 4.6);
  let seen = 0;
  for (const w of ways.values()) {
    for (let i = 1; i < w.pts.length; i++) {
      const [[ax, az], [bx, bz]] = [w.pts[i - 1], w.pts[i]];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
      for (let k = 0; k <= n; k++) {
        const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
        if (x < x0 || x > x1 || z < z0 || z > z1) continue;
        seen++;
        assert.deepEqual(at(x, z, 1.2, 0.3, 4.5).map((c) => [c.minX, c.maxX, c.minZ, c.maxZ, c.topY]), [], `${w.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
    }
  }
  assert.ok(seen > 300, `${seen} points of road`);
  const covered = [...ways.values()].find((w) => String(w.id).endsWith('1432768980'))?.pts ?? [];
  assert.ok(covered.length >= 2, 'the covered drive is on the map');
});
test('PS5 the walls have no gap a cat fits through', () => {
  const ring = PALACE.casino;
  for (let i = 0; i < ring.length; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.5);
    for (let k = 0; k <= n; k++) {
      const [x, z] = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      assert.ok(at(x, z, 0.45).length, `a gap at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});
