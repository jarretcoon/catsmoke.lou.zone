// Hilton Grand Vacations Club on the Boulevard and Sky Las Vegas (src/districts/heroNorthTowers.district.ts): their outlines are the map's, nothing of
// theirs stands in a lane or on a mapped walk, the drive runs clear under Hilton's roof, the tower of Sky stands on its own podium, and both doors serve.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { on } from '../../src/districts/heroChapelsPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as T from '../../src/districts/heroNorthTowersPlan.ts';
import { DEUCE_STOPS_REAL as DEUCE_STOPS } from '../../src/realMap/deuceStops.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn, solidsOnPavement, surface } from './lib/paved.mjs';

const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /^e.*\.json$/.test(e.name) ? [path.join(d, e.name)] : []));
const TOWERS = Object.values(T.NORTH_TOWERS);
const wanted = new Set(TOWERS.flatMap((t) => t.ways));
const areas = files('data/osm/areas').flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')).areas).filter((a) => wanted.has(a.id));
const built = await solidsOf(['heroNorthTowers'], undefined, ['world/sideShopCatalogs.ts']);
const ground = new Map(TOWERS.map((t) => {
  const roads = roadsIn(t.site.x0, t.site.x1, t.site.z0, t.site.z1);
  return [t.id, { asphalt: pavement(roads), walk: surface(roads, (m) => m === 'sidewalk' || m === 'median' || m === 'curb') }];
}));
const round = ([x, z], r) => [[x, z], ...Array.from({ length: 8 }, (_, i) => [x + Math.cos((i * Math.PI) / 4) * r, z + Math.sin((i * Math.PI) / 4) * r])];
const say = (x, z) => `${x.toFixed(1)}, ${z.toFixed(1)}`;
const within = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[ax, az], [bx, bz]] = [ring[i], ring[j]];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
};

test('N1 the outlines are in the map, claimed, and inside their lots; the heights are the map\'s', () => {
  for (const t of TOWERS) for (const id of t.ways) {
    assert.ok(HERO_IDS.has(id), `${id} is claimed`);
    const own = areas.filter((a) => a.id === id);
    assert.ok(own.length, `${id} is in the map`);
    for (const a of own) for (const p of a.polys) for (const [x, z] of p.o) assert.ok(x > t.site.x0 && x < t.site.x1 && z > t.site.z0 && z < t.site.z1, `${t.id} ${id}: ${say(x, z)}`);
  }
  const high = (id) => Math.max(...areas.filter((a) => a.id === id).map((a) => parseFloat(a.tags.height)));
  assert.ok(Math.abs(T.TALL_WING.ends - high('relation/6138877')) < 3);
  assert.ok(Math.abs(T.SHAFT.tip - high('way/543641002')) < 3);
});

test('N2 posts and signs keep off the road, the walks and the bus stop', () => {
  for (const t of TOWERS) {
    const { asphalt, walk } = ground.get(t.id);
    for (const [name, at, r] of t.things) for (const [x, z] of round(at, r)) {
      assert.equal(asphalt(x, z).length + walk(x, z).length, 0, `${t.id} ${name} at ${say(x, z)} stands on the road or a walk`);
      for (const s of DEUCE_STOPS) assert.ok(Math.hypot(s.x - x, s.z - z) > 3, `${name} at the stop ${s.name}`);
    }
  }
});

test('N3 nothing solid stands on the asphalt, on a mapped walk or at a bus stop', () => {
  for (const t of TOWERS) {
    const { asphalt, walk } = ground.get(t.id);
    const solids = built.builders.get(t.id).colliders;
    assert.ok(solids.length > 60, `${t.id} is solid`);
    assert.deepEqual(solidsOnPavement(new Map([[t.id, solids]]), asphalt).map((s) => `${s.kind} ${say(s.x, s.z)}`), [], t.id);
    for (const s of solids) {
      if (s.topY < 0.25 || s.minY > 2) continue;
      const [x, z] = [(s.minX + s.maxX) / 2, (s.minZ + s.maxZ) / 2];
      assert.equal(walk(x, z).length, 0, `${t.id}: ${say(x, z)} on a walk`);
      for (const p of DEUCE_STOPS) assert.ok(p.x < s.minX - 2 || p.x > s.maxX + 2 || p.z < s.minZ - 2 || p.z > s.maxZ + 2, `${t.id}: ${say(x, z)} at the stop ${p.name}`);
    }
  }
});

test('N4 the roof over Hilton\'s drive leaves a coach its height', () => {
  assert.ok(T.PORTE.soffit >= 5.5);
});

test('N5 the tower of Sky stands on its podium, clear of the street', () => {
  const ring = T.PLAZA_RING.map(([u, v]) => on(T.PLAZA, u, v));
  const { long, half, flat } = T.SHAFT;
  for (let i = 0; i <= 8; i++) for (const [su, sv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const a = (i / 8) * (Math.PI / 2);
    const [x, z] = on(T.SHAFT, su * (flat + Math.cos(a) * (long - flat)), sv * (3.4 + Math.sin(a) * (half - 3.4)));
    assert.ok(within(ring, x, z), `${say(x, z)} hangs over the edge`);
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

test('N6 the way to both doors is open and somebody serves there', () => {
  for (const t of TOWERS) {
    const b = built.builders.get(t.id);
    assert.equal(shut(b.colliders, t.way, 1.1, 2), null, t.id);
    const spot = b.shopSpots.find((s) => Math.hypot(s.position.x - t.door[0], s.position.z - t.door[1]) < 0.5);
    assert.ok(spot?.catalog, `${t.id} serves at its door`);
  }
  assert.equal(built.builders.get('hero-hilton').shopSpots[0].catalog, built.game.sideCatalog('motel', T.NORTH_TOWERS.hilton.zone).id);
  assert.equal(built.builders.get('hero-sky').shopSpots[0].catalog, 'cvs-sky');
});
