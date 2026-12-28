// The block south of the Strat's crossing: the BLVD apartments (src/districts/heroBlvdInn*.ts), the Chapel of the Bells with the old Fun City Motel and the
// Strip Gun Club (src/districts/heroFunCity*.ts). They stand where the map has them, nothing of theirs stands in a street, and he can walk into the courts
// and up to every door that sells something.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as B from '../../src/districts/heroBlvdInnPlan.ts';
import * as F from '../../src/districts/heroFunCityPlan.ts';
import { carCorners } from '../../src/districts/s2LotCarSelect.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { eastRoadsIn, pavement, roadsIn } from './lib/paved.mjs';
import { clipAcross } from '../../src/districts/stripClip.ts';
import { inCourt, nearCourt } from '../../src/districts/openCourts.ts';
import { reach } from './lib/reach.mjs';
import { within } from './lib/small-casino.mjs';

const BOX = [1450, 1625, -3465, -3280];
const world = await solidsOf(['heroBlvdInn', 'heroFunCity'], '?map=real');
const heroes = ['hero-blvd-inn', 'hero-fun-city'].map((id) => world.builders.get(id));
const solids = heroes.flatMap((b) => b.colliders.map((c) => ({ ...c })));
const shops = heroes.flatMap((b) => b.shopSpots);
const paved = pavement([...roadsIn(...BOX), ...eastRoadsIn(...BOX)]);
const areas = fs.readdirSync('data/osm/areas/strat').filter((f) => /^e.*json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/strat/${f}`, 'utf8')).areas ?? []);
const area = (id) => areas.find((a) => a.id === id && a.k === 'building');
const near = (ring, x, z, d) => [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].some(([a, c]) => within(ring, x + a, z + c));
const mid = (r) => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];

test('1 they stand on the map’s outlines, and nobody draws them twice', () => {
  for (const id of ['way/364840693', 'relation/6138875']) assert.ok(HERO_IDS.has(id), id);
  const real = area('way/364840693').polys[0].o;
  for (const [x, z] of B.OUTLINE) assert.ok(real.some(([a, c]) => Math.hypot(a - x, c - z) < 0.1), `${x}, ${z}`);
  // (within a yard: the wings are drawn square, the map's hand was not)
  const houses = [B.NORTH, B.NORTH_HEAD, B.EAST, B.MIDDLE, B.SOUTH, B.OFFICE].map((r) => B.rect(...r)).concat([B.HALL]);
  for (const ring of houses) for (const [x, z] of ring) assert.ok(near(real, x, z, 2.7), `${x.toFixed(1)}, ${z.toFixed(1)}`);
  const [motel, club] = area('relation/6138875').polys.map((p) => p.o);
  for (const [x, z] of B.rect(...F.MOTEL)) assert.ok(near(motel, x, z, 1.2), `motel ${x.toFixed(1)}, ${z.toFixed(1)}`);
  for (const [x, z] of B.rect(...F.CLUB)) assert.ok(near(club, x, z, 1.2), `club ${x.toFixed(1)}, ${z.toFixed(1)}`);
});

/** What stands there but the parked cars, whose boxes lie along the axes and are bigger than they are. */
const stalls = [...B.ROWS.flatMap((r) => Array.from({ length: r.n }, (_, i) => B.at(r.u + (r.along === 'u' ? r.step * i : 0), r.v + (r.along === 'v' ? r.step * i : 0)))), ...Array.from({ length: F.KERB.n }, (_, i) => B.at(F.KERB.u + B.KERB_STEP * i, F.KERB.v))];
const still = solids.filter((c) => c.minY > 0.5 || c.topY > 2 || !stalls.some(([x, z]) => Math.hypot((c.minX + c.maxX) / 2 - x, (c.minZ + c.maxZ) / 2 - z) < 0.7));

test('2 nothing that stands on the ground is in a street, and what hangs over one is higher than a bus', () => {
  const bad = [];
  for (const c of still) {
    if (c.topY < 0.2) continue;
    for (let x = c.minX + 0.05; x <= c.maxX; x += 0.6) for (let z = c.minZ + 0.05; z <= c.maxZ; z += 0.6) if (c.minY < 5.2 && paved(x, z).some((y) => y > c.minY - 0.5)) bad.push(`${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  assert.deepEqual([...new Set(bad)].slice(0, 12), []);
});

test('3 parked cars stand clear of the drives and of the walls', () => {
  const { YAW } = B;
  for (const row of [...B.ROWS, { ...F.KERB, step: B.KERB_STEP, along: 'u', nose: Math.PI / 2 }]) for (let i = 0; i < row.n; i++) {
    const [u, v] = [row.u + (row.along === 'u' ? row.step * i : 0), row.v + (row.along === 'v' ? row.step * i : 0)];
    const [x, z] = B.at(u, v);
    for (const [a, c] of carCorners(x, z, row.nose + YAW, 4.6, 1.95)) {
      assert.equal(paved(a, c).length, 0, `a car at ${u}, ${v} is in the drive`);
      for (const s of still) assert.ok(s.minY > 1.5 || s.topY < 0.3 || a < s.minX || a > s.maxX || c < s.minZ || c > s.maxZ, `a car at ${u}, ${v} is in ${[s.minX, s.maxX, s.minZ, s.maxZ].map((q) => q.toFixed(1))}`);
    }
  }
});

test('4 he can walk from the sidewalk into both courts and up to every door that sells', () => {
  const start = B.at(-2.4, 8);
  const now = reach(solids, start[0], start[1], BOX);
  for (const [what, u, v] of [['the south court', 60, -3], ['past the pool', 74, 20], ['the north court', 60, -35], ['the chapel', F.DOOR.u, F.MOTEL[3] + 1.4], ['the club', 50.6, 84.7], ['between the signs', 5, 57]]) assert.ok(now.from(...B.at(u, v)) < 1, `${what} ${now.from(...B.at(u, v))}`);
  assert.equal(shops.length, 3);
  for (const s of shops) {
    assert.ok(now.from(s.position.x, s.position.z) < 1, `${s.label}`);
    assert.ok(world.game.CATALOGS === undefined || world.game.CATALOGS[s.catalog], s.catalog);
  }
  // but not through the walls
  for (const r of [B.MIDDLE, B.EAST, B.SOUTH, F.CLUB]) assert.ok(now.from(...mid(B.rect(...r))) > 1);
});

test('5 no curb crosses the pavers of the courts, and the street outside keeps its own', () => {
  const roads = roadsIn(1470, 1625, -3465, -3340);
  const curbs = (list) => {
    // (a curb is an upright face without width: its length is measured, triangle by triangle)
    let [inside, outside] = [0, 0];
    for (const d of list) for (const p of d.parts) {
      if (p.material !== 'curb') continue;
      for (let i = 0; i < p.indices.length; i += 3) {
        const c = [0, 1, 2].map((k) => p.indices[i + k] * 3).map((v) => [p.positions[v], p.positions[v + 2]]);
        const long = Math.max(...[0, 1, 2].map((k) => Math.hypot(c[k][0] - c[(k + 1) % 3][0], c[k][1] - c[(k + 1) % 3][1]))) / 2;
        const [x, z] = mid(c);
        if (x < 1470 || x > 1625 || z < -3465 || z > -3340) continue;
        if (inCourt(x, z)) inside += long;
        else outside += long;
      }
    }
    return [inside, outside];
  };
  const [was, street] = curbs(roads);
  const [left, still] = curbs(roads.map((d) => clipAcross(d, inCourt)));
  assert.ok(was > 100, `the map's drives have curbs in there (${was})`);
  assert.ok(left < was / 50, `${left} of ${was} m of curb are left on the pavers`);
  assert.ok(still > street * 0.97, `the street outside lost some: ${still} of ${street}`);
  for (let u = 5; u < 75; u += 10) assert.ok(nearCourt(...B.at(u, 5), 1));
});
