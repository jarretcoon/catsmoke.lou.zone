// The four wedding chapels of the Boulevard north of the Strat (src/districts/heroChapels.district.ts): their outlines are the map's, nothing of theirs
// stands in a lane or on a mapped walk, the way to each door is open, the walk-in of old is at it, and the Tunnel of Love can be driven through.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as C from '../../src/districts/heroChapelsPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn, solidsOnPavement, surface } from './lib/paved.mjs';

const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /^e.*\.json$/.test(e.name) ? [path.join(d, e.name)] : []));
const wanted = new Set(Object.values(C.CHAPELS).flatMap((c) => c.ways));
const areas = new Map(files('data/osm/areas').flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')).areas).filter((a) => wanted.has(a.id)).map((a) => [a.id, a]));
const built = await solidsOf(['heroChapels'], undefined, ['world/sideShopCatalogs.ts']);
const ground = new Map(Object.values(C.CHAPELS).map((c) => {
  const roads = roadsIn(c.site.x0, c.site.x1, c.site.z0, c.site.z1);
  return [c.id, { asphalt: pavement(roads), walk: surface(roads, (m) => m === 'sidewalk' || m === 'median' || m === 'curb') }];
}));
const round = ([x, z], r) => [[x, z], ...Array.from({ length: 8 }, (_, i) => [x + Math.cos((i * Math.PI) / 4) * r, z + Math.sin((i * Math.PI) / 4) * r])];
const say = (x, z) => `${x.toFixed(1)}, ${z.toFixed(1)}`;

test('C1 the outlines the chapels take are in the map, claimed, and inside their lots', () => {
  for (const c of Object.values(C.CHAPELS)) for (const id of c.ways) {
    assert.ok(HERO_IDS.has(id), `${id} is claimed`);
    for (const [x, z] of areas.get(id)?.polys[0].o ?? assert.fail(`${id} is not in the map`)) assert.ok(x > c.site.x0 && x < c.site.x1 && z > c.site.z0 && z < c.site.z1, `${c.id} ${id}: ${say(x, z)}`);
  }
});

test('C2 signs, posts, piers, fences and the planted island keep off the road and the walks', () => {
  for (const c of Object.values(C.CHAPELS)) {
    const { asphalt, walk } = ground.get(c.id);
    const things = [...c.things, ...(c.id === 'hero-flowers' ? C.FLOWERS_ISLAND.map((p) => ['island', p, 0.1]) : [])];
    for (const [name, at, r] of things) for (const [x, z] of round(at, r)) {
      assert.ok(x > c.site.x0 && x < c.site.x1 && z > c.site.z0 && z < c.site.z1, `${c.id} ${name} in the lot`);
      assert.equal(asphalt(x, z).length + walk(x, z).length, 0, `${c.id} ${name} at ${say(x, z)} stands on the road or a walk`);
    }
  }
});

test('C3 nothing solid of theirs stands on the asphalt or on a mapped walk', () => {
  for (const c of Object.values(C.CHAPELS)) {
    const { asphalt, walk } = ground.get(c.id);
    const solids = built.builders.get(c.id).colliders;
    assert.ok(solids.length > 30, `${c.id} is solid`);
    const inRoad = solidsOnPavement(new Map([[c.id, solids]]), asphalt).map((s) => `${s.kind} ${say(s.x, s.z)}`);
    assert.deepEqual(inRoad, [], c.id);
    for (const s of solids) {
      if (s.topY < 0.25 || s.minY > 2) continue;
      const [x, z] = [(s.minX + s.maxX) / 2, (s.minZ + s.maxZ) / 2];
      assert.equal(walk(x, z).length, 0, `${c.id}: ${say(x, z)} on a walk`);
    }
  }
});

/** The solid that shuts a strip `w` wide along a line, if any does. */
function shut(solids, line, w, top) {
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    const l = Math.hypot(bx - ax, bz - az);
    for (let d = 0; d <= l; d += 0.2) for (const s of [-1, -0.5, 0, 0.5, 1]) {
      const [x, z] = [ax + ((bx - ax) * d) / l - (((bz - az) / l) * s * w) / 2, az + ((bz - az) * d) / l + (((bx - ax) / l) * s * w) / 2];
      const hit = solids.find((c) => x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && c.topY > 0.3 && c.minY < top);
      if (hit) return `${say(x, z)}: ${JSON.stringify(hit)}`;
    }
  }
  return null;
}

test('C4 the way to every door is open, and the chapel takes walk-ins there under its old name', () => {
  for (const c of Object.values(C.CHAPELS)) {
    const b = built.builders.get(c.id);
    assert.equal(shut(b.colliders, c.way, 1.1, 2), null, c.id);
    const [x, z] = c.door;
    const spot = b.shopSpots.find((s) => Math.hypot(s.position.x - x, s.position.z - z) < 0.5);
    assert.ok(spot, `${c.id} has its walk-in at the door`);
    assert.equal(spot.label, c.name);
    assert.equal(spot.catalog, built.game.sideCatalog('chapel', c.name).id);
    assert.ok(spot.radius >= 2);
  }
});

test('C5 the Tunnel of Love can be driven, from the side street to the Boulevard', () => {
  const { north: n, west: w } = C.TUNNEL;
  const [out] = [C.on(C.EXIT, 0, 5)];
  const line = [[n.x, n.z - 6], [n.x, w.z - 2.5], [n.x - 2.5, w.z], C.on(C.EXIT, 0, 0), out];
  assert.equal(shut(built.builders.get('hero-little-white').colliders, line, 2.2, 2.8), null);
  assert.ok(built.builders.get('hero-little-white').shopSpots.length === 2, 'and the window serves too');
});
