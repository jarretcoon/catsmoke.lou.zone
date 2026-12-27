// The Las Vegas Convention Center (src/districts/heroWestHallPlan.ts, heroConventionPlan.ts and their districts): it stands on its mapped outlines, a truck
// goes under everything that hangs over a road, the ribbon goes under the Monorail, and nothing on the ground stands in a street or on a mapped walk.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as C from '../../src/districts/heroConventionPlan.ts';
import * as W from '../../src/districts/heroWestHallPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { MONORAIL, columns } from '../../src/realMap/railLines.ts';
import { isLoopTube } from '../../src/districts/airportPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement } from './lib/paved.mjs';

const dir = 'data/osm/areas/strip';
const areas = fs.readdirSync(dir).flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).areas ?? []);
const mapped = (id) => areas.find((a) => a.id === id)?.polys[0].o;
const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
};
const area = (ring) => Math.abs(ring.reduce((n, [x, z], i) => n + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * z, 0)) / 2;
/** Places along a line, `gap` metres apart. */
const along = (line, gap) => {
  const out = [];
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / gap);
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  return out;
};
const HEADROOM = 5.5;
const at = pavement();

test('LV1 the halls are the mapped ones, and nobody draws them twice', () => {
  for (const id of [W.WEST_HALL_ID, ...W.WEST_ROOF_IDS, C.CONVENTION_ID, ...C.CONVENTION_ROOF_IDS]) assert.ok(HERO_IDS.has(id), id);
  const west = mapped(W.WEST_HALL_ID);
  assert.ok(west);
  for (const [x, z] of west) assert.ok(W.OUTLINE.some(([a, b]) => Math.hypot(a - x, b - z) < 0.02), `${x}, ${z}`);
  // the other three halls are one outline on the map, in five pieces here (with the round lobby and the bridge): between them they cover it, and no more
  const all = mapped(C.CONVENTION_ID);
  const pieces = [C.NORTH, C.CENTRAL, C.EAST, C.BRIDGE, C.SOUTH];
  const drum = (x, z) => Math.hypot(x - C.DRUM.x, z - C.DRUM.z) < C.DRUM.r + 1;
  const [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
  const [z0, z1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  let [on, bare, over] = [0, 0, 0];
  for (let x = x0 - 20; x < x1 + 20; x += 5) for (let z = z0 - 20; z < z1 + 20; z += 5) {
    const [map, mine] = [inside(all, x, z), drum(x, z) || pieces.some((r) => inside(r, x, z))];
    if (map) on++;
    if (map && !mine) bare++;
    if (!map && mine) over++;
  }
  assert.ok(on * 25 > 190_000 && Math.abs(on * 25 - area(all)) < 4000);
  assert.ok(bare / on < 0.04, `${bare * 25} m2 of the mapped halls left bare`);
  assert.ok(over / on < 0.02, `${over * 25} m2 outside the map`);
});

test('LV2 whatever hangs over a road is higher than a truck, and the ribbon goes under the Monorail', () => {
  const bad = [];
  let over = 0;
  const hang = (name, x, y, z, lip) => {
    if (!at(x, z).length) return;
    over++;
    if (y - lip < HEADROOM) bad.push(`${name} ${(y - lip).toFixed(2)} m over the road at ${x.toFixed(0)}, ${z.toFixed(0)}`);
  };
  for (const [name, r] of [['West Hall ribbon', W.RIBBON], ['west edge', W.EDGE], ['North Hall ribbon', C.RIBBON]]) for (let s = 0; s <= r.length; s += 2) for (const v of [0, 0.5, 1]) hang(name, ...r.under(s, v), 0);
  for (const ring of W.LOOP_ROOFS) for (const [x, z] of along([...ring, ring[0]], 2)) hang('Loop roof', x, W.LOOP_UNDER, z, 0);
  for (let x = 1813; x < 1905; x += 4) for (let z = -1649; z < -1580; z += 4) if (inside(C.BRIDGE, x, z)) hang('bridge', x, C.BRIDGE_UNDER, z, 0);
  assert.deepEqual(bad, []);
  assert.ok(over > 50, `${over} places over a road`);
  // the ribbon's top under the beams (their foot is 30 ft up), and the columns on either side of it
  for (let s = 0; s <= W.RIBBON.length; s += 1) {
    const { f } = W.RIBBON.at(s);
    if (f[0] > 1617 && f[0] < 1641) assert.ok(f[1] + W.lipAt(s) < 9.3, `${(f[1] + W.lipAt(s)).toFixed(2)} m at ${f[0].toFixed(0)}`);
  }
  const near = columns(MONORAIL, () => false).filter((c) => c.x > 1560 && c.x < 1700 && c.z > -2000 && c.z < -1900);
  assert.ok(near.length > 1);
  for (const c of near) assert.ok(!(c.x > 1619 && c.x < 1641 && c.z > -1960 && c.z < -1948), `a column of the Monorail in the ribbon at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`);
});

test('LV3 no column, mast, tree or bollard stands in a street', () => {
  const posts = [
    ...W.columnsAt().map((p) => ['west column', ...p, 0.7]), ...W.MASTS.map((p) => ['west mast', ...p, 0.5]), ...W.TREES.map((p) => ['west tree', ...p, 0.3]),
    ...W.BOLLARD_LINES.flatMap((l) => along(l, W.BOLLARD_GAP)).map((p) => ['west bollard', ...p, 0.3]), ...W.PYLONS.map((p) => ['west sign', ...p.at, 0.6]), ...W.LOOP_POSTS.map((p) => ['Loop post', ...p, 0.4]),
    ...C.columnsAt().map((p) => ['north column', ...p, 0.7]), ...C.MASTS.map((p) => ['mast', ...p, 0.5]), ...C.TREES.map((p) => ['tree', ...p, 0.3]),
    ...[C.KERB, C.PLAZA_LINE].flatMap((l) => along(l, 2)).map((p) => ['bollard', ...p, 0.3]), ...C.legsAt().map((p) => ['bridge leg', ...p, 0.7]),
    ...C.SOUTH_TREES.map((p) => ['south tree', ...p, 0.3]), ...C.FLAGS.map((p) => ['flag', ...p, 0.3]), ...C.SOUTH_MASTS.map((p) => ['south mast', ...p, 0.5]), ...along(C.SOUTH_BOLLARDS, 2).map((p) => ['south bollard', ...p, 0.3]),
  ];
  const bad = posts.filter(([, x, z, r]) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => at(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length)).map(([n, x, z]) => `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  assert.ok(posts.length > 200);
  assert.deepEqual(bad, []);
});

test('LV4 the Vegas Loop runs under the ground: no road of its cars goes through the halls', () => {
  const chunks = fs.readdirSync('data/osm/chunks/strip').filter((f) => /^e.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/strip/${f}`, 'utf8')));
  const tubes = chunks.flatMap((c) => c.ways).filter(isLoopTube);
  assert.ok(tubes.length > 3, `${tubes.length} tubes on the map`);
  for (const ring of [C.NORTH, C.CENTRAL]) {
    let on = 0;
    for (let x = 1660; x < 2220; x += 6) for (let z = -2070; z < -1660; z += 6) if (inside(ring, x, z) && at(x, z).length) on++;
    assert.ok(on < 12, `${on * 36} m2 of road inside a hall`);
  }
});

test('LV5 the coffee bar sells what its board says, and there is room to stand at it', async () => {
  const out = await solidsOf(['heroWestHall'], '?district=strip&map=real', ['shopCatalogs.ts', 'world/conventionCatalogs.ts']);
  const b = out.builders.get('hero-west-hall');
  const solids = out.get('hero-west-hall');
  const spot = b.shopSpots.find((s) => s.catalog === 'lvcc-coffee');
  assert.ok(spot, 'nobody at the coffee bar');
  for (const p of [spot.position, spot.end ?? spot.position]) {
    assert.ok(Math.hypot(p.x - W.COFFEE.x, p.z - W.COFFEE.z) < 6, `${p.x}, ${p.z}`);
    assert.ok(!solids.some((c) => p.x > c.minX - 0.2 && p.x < c.maxX + 0.2 && p.z > c.minZ - 0.2 && p.z < c.maxZ + 0.2 && c.minY < p.y + 0.5 && c.topY > p.y + 0.35), 'something solid where he stands');
  }
  const [board, menu] = ['src/districts/heroWestHall.district.ts', 'src/world/conventionCatalogs.ts'].map((f) => fs.readFileSync(f, 'utf8'));
  const said = [...board.matchAll(/'([A-Z][a-z ]+?) {2,}(\d+)'/g)].map((m) => [m[1].toLowerCase(), Number(m[2])]);
  const sold = [...menu.split("'westgate-gifts'")[0].matchAll(/food\('lvc-[a-z]+', '([^']+)', '[^']*', (\d+)/g)].map((m) => [m[1].toLowerCase(), Number(m[2])]);
  assert.equal(said.length, 6);
  assert.deepEqual(said.sort(), sold.sort());
});

test('LV6 every face knows which way it looks: one that does not is drawn pitch black', async () => {
  const out = await solidsOf(['heroWestHall', 'heroConvention', 'heroConventionSouth', 'heroWestgate']);
  assert.equal(out.builders.size, 4);
  const { Vector3 } = out.THREE;
  for (const [id, b] of out.builders) {
    let corners = 0;
    b.root.traverse((m) => {
      // (the leaves of the trees carry colours of their own, and come from the shared foliage.ts)
      if (!m.isMesh || !m.geometry.attributes.normal || m.geometry.attributes.color) return;
      const { index, attributes: { normal, position } } = m.geometry;
      const count = index ? index.count : position.count;
      corners += count;
      for (let k = 0; k + 2 < count; k += 3) {
        const three = [0, 1, 2].map((q) => (index ? index.getX(k + q) : k + q));
        if (three.every((i) => Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) > 0.5)) continue;
        const [p, q, r] = three.map((i) => new Vector3().fromBufferAttribute(position, i));
        const area = q.clone().sub(p).cross(r.sub(p)).length() / 2;
        assert.ok(area < 1e-4, `${id}: ${area.toFixed(2)} m2 without a direction at ${p.toArray().map((v) => v.toFixed(1))}`);
      }
    });
    assert.ok(corners > 10000, `${id}: ${corners} corners`);
  }
});
