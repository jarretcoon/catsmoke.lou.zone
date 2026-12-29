// Sands Aviation's hangar (src/districts/sandsAirPlan.ts, heroSandsAir.district.ts): on its mapped outline, off the taxiways, its yard clear, its desk within reach.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { inRing } from '../../src/districts/airportPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as S from '../../src/districts/sandsAirPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const data = JSON.parse(fs.readFileSync('data/osm/airport.json', 'utf8'));
const out = await solidsOf(['heroSandsAir'], '?map=real', ['shopCatalogs.ts']);
const b = out.builders.get(S.SANDS_AIR.id);
const solids = out.get(S.SANDS_AIR.id);
const within = (x, z, q, by = 0) => x > q.x0 - by && x < q.x1 + by && z > q.z0 - by && z < q.z1 + by;
const hit = (x, z, r) => solids.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && (c.minY ?? 0) < 0.9 && c.topY > 0.3);

test('SA1 its blocks fill the map’s outline, touch without overlapping, and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has(S.SANDS_AIR_ID));
  const all = fs.readdirSync('data/osm/areas/south').flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/south/${f}`, 'utf8')).areas ?? []);
  const mapped = (all.find((a) => a.id === S.SANDS_AIR_ID) ?? {}).polys?.[0].o;
  assert.ok(mapped, 'the outline is in the map');
  let [inside, off] = [0, 0];
  for (let x = 436.5; x < 508; x += 1) for (let z = 2745.5; z < 2890; z += 1) {
    const n = S.BLOCKS.filter((q) => within(x, z, q)).length;
    assert.ok(n < 2, `two blocks at ${x}, ${z}`);
    if (inRing(x, z, mapped)) inside++;
    if (inRing(x, z, mapped) !== n > 0) off++;
  }
  assert.ok(inside > 7000 && off / inside < 0.03, `${off} of ${inside} spots differ`);
});

test('SA2 the bands stay on their walls, one over the other', () => {
  for (const [i, [y0, y1]] of S.BANDS.entries()) assert.ok(y0 < y1 && y1 < S.OFFICE.h && (!i || y1 < S.BANDS[i - 1][0]), `band ${i}`);
  for (const [i, [y0, y1]] of S.FAN.ends.entries()) assert.ok(y0 < y1 && y1 < S.HANGAR.h && (!i || y1 < S.FAN.ends[i - 1][0]), `fan ${i}`);
  assert.ok(S.FAN.x > S.HANGAR.x0 && S.FAN.x < S.HANGAR.x1);
});

test('SA3 the yard, its trees and its rocks keep off the taxiways and runways, and the desk is within reach', () => {
  const far = (x, z, a, c) => { const [dx, dz] = [c[0] - a[0], c[1] - a[1]]; const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
  const ways = [...data.taxiways.map((t) => ({ pts: t.pts, w: t.w })), ...data.runways.map((r) => ({ pts: [r.a, r.b], w: r.width }))];
  for (const [x, z] of [...S.TREES, ...S.ROCKS, [S.YARD.x0, S.YARD.z0], [S.YARD.x0, S.YARD.z1]]) for (const w of ways) for (let i = 1; i < w.pts.length; i++) assert.ok(far(x, z, w.pts[i - 1], w.pts[i]) > w.w / 2, `on a taxiway at ${x}, ${z}`);
  assert.equal(b.shopSpots.length, 1);
  const s = b.shopSpots[0];
  assert.ok(out.game.CATALOGS[s.catalog].items.length > 2);
  for (let q = 0; q <= 1; q += 0.1) assert.ok(!hit(s.position.x - 14 * q, s.position.z, 0.25), 'the way from the yard to the desk is shut');
  for (const t of b.crowd.tourists) for (const [x, z] of t.pts) assert.ok(!hit(x, z, 0.25), `somebody in a wall by ${x}, ${z}`);
});
