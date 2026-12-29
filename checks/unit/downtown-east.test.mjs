// Five landmarks of downtown's east side (the Neon Museum, the Mob Museum, Gold & Silver Pawn with Pawn Plaza, the Fifth Street School, the George
// Courthouse): the map's outlines they take are claimed and lie inside their lots, nothing of theirs stands in a lane or on a mapped walk, Lou can walk the
// ways they are made for, and what they sell and say is there.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { moveCat } from '../../src/catPhysics.ts';
import * as H from '../../src/districts/courthousePlan.ts';
import * as S from '../../src/districts/fifthStreetPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as M from '../../src/districts/mobMuseumPlan.ts';
import * as N from '../../src/districts/neonMuseumPlan.ts';
import * as P from '../../src/districts/pawnShopPlan.ts';
import { applyShopFx } from '../../src/shopFx.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn, solidsOnPavement, surface } from './lib/paved.mjs';

const PLACES = [
  { ...N.MUSEUM, shops: ['neon-museum'], talks: 2, ways: { ids: N.MUSEUM.ways, walks: [N.PATH, N.LOBBY].map((w) => w.map(([u, v]) => N.world(u, v))) } },
  { ...M.MOB, shops: ['mob-museum', 'mob-underground'], talks: 2, ways: { ids: M.MOB.ways, walks: [M.WAY.map(([u, v]) => M.world(u, v))] } },
  { ...P.PAWN, shops: ['gold-silver-pawn', 'rick-smoke', 'pawn-candy', 'pawn-tacos'], talks: 2, ways: { ids: P.PAWN.ways, walks: [P.WAY.map(([u, v]) => P.on(P.SHOP, u, v)), P.CLIMB.map(([u, v]) => P.on(P.PLAZA, u, v))] } },
  { ...S.SCHOOL, shops: ['fifth-street-coffee'], talks: 2, ways: { ids: S.SCHOOL.ways, walks: [S.WAY.map(([u, v]) => S.world(u, v))] } },
  { ...H.COURT, shops: ['courthouse-cart'], talks: 2, ways: { ids: H.COURT.ways, walks: [H.WAY.map(([u, v]) => H.world(u, v))] } },
];
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /^e.*\.json$/.test(e.name) ? [path.join(d, e.name)] : []));
const wanted = new Set(PLACES.flatMap((p) => p.ways.ids));
const areas = new Map(files('data/osm/areas').flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')).areas).filter((a) => wanted.has(a.id)).map((a) => [a.id, a]));
const built = await solidsOf(['heroNeonMuseum', 'heroMobMuseum', 'heroPawnShop', 'heroFifthStreet', 'heroCourthouse'], undefined, ['shopCatalogs.ts', 'world/downtownEastCatalogs.ts']);
const say = (x, z) => `${x.toFixed(1)}, ${z.toFixed(1)}`;

test('E1 the outlines the five take are in the map, claimed, and inside their lots', () => {
  for (const p of PLACES) for (const id of p.ways.ids) {
    assert.ok(HERO_IDS.has(id), `${id} is claimed`);
    for (const [x, z] of areas.get(id)?.polys[0].o ?? assert.fail(`${id} is not in the map`)) assert.ok(x > p.site.x0 && x < p.site.x1 && z > p.site.z0 && z < p.site.z1, `${p.id} ${id}: ${say(x, z)}`);
  }
});

test('E2 nothing solid of theirs stands on the asphalt or on a mapped walk', () => {
  for (const p of PLACES) {
    const roads = roadsIn(p.site.x0, p.site.x1, p.site.z0, p.site.z1);
    const [asphalt, walk] = [pavement(roads), surface(roads, (m) => m === 'sidewalk' || m === 'median' || m === 'curb')];
    const solids = built.builders.get(p.id).colliders;
    assert.ok(solids.length > 30, `${p.id} is solid`);
    assert.deepEqual(solidsOnPavement(new Map([[p.id, solids]]), asphalt).map((s) => `${s.kind} ${say(s.x, s.z)}`), [], p.id);
    for (const s of solids) {
      if (s.topY < 0.25 || s.minY > 2) continue;
      const [x, z] = [(s.minX + s.maxX) / 2, (s.minZ + s.maxZ) / 2];
      assert.equal(walk(x, z).length, 0, `${p.id}: ${say(x, z)} on a walk`);
    }
  }
});

/** Lou walks the line with the game's own feet; null when he gets there, else where he stuck. */
function stroll(cols, line) {
  const pos = { x: line[0][0], y: 0, z: line[0][1] };
  let fall = 0;
  for (const [x, z] of line.slice(1)) {
    let left = (Math.hypot(x - pos.x, z - pos.z) / 2.5) * 1.6 + 1;
    while (Math.hypot(x - pos.x, z - pos.z) > 0.35) {
      if ((left -= 1 / 60) < 0) return `${say(pos.x, pos.z)} at height ${pos.y.toFixed(2)}, on the way to ${say(x, z)}`;
      const l = Math.hypot(x - pos.x, z - pos.z);
      const vel = { x: ((x - pos.x) / l) * 2.5, y: (fall -= 18 / 60), z: ((z - pos.z) / l) * 2.5 };
      const floor = moveCat(pos, vel, 1 / 60, cols);
      if (pos.y <= floor) [pos.y, fall] = [floor, 0];
    }
  }
  return null;
}
test('E3 Lou can walk through the boneyard, into the lobbies, up the steps and over the plazas', () => {
  for (const p of PLACES) for (const line of p.ways.walks) assert.equal(stroll(built.builders.get(p.id).colliders, line), null, p.id);
});

test('E4 every counter sells, somebody has something to say, and there is a place to sit', () => {
  for (const p of PLACES) {
    const b = built.builders.get(p.id);
    const inside = ({ x, z }) => x > p.site.x0 && x < p.site.x1 && z > p.site.z0 && z < p.site.z1;
    for (const id of p.shops) {
      const spot = b.shopSpots.find((s) => s.catalog === id);
      assert.ok(spot && inside(spot.position), `${p.id} sells ${id}`);
      const items = built.game.CATALOGS[id]?.items ?? assert.fail(`${id} has no list`);
      assert.ok(items.length >= 3 && items.every((i) => i.name && i.fx), id);
    }
    const talks = b.shopSpots.filter((s) => s.kind === 'talk');
    assert.ok(talks.length >= p.talks, `${p.id} has ${talks.length} to talk to`);
    for (const t of talks) {
      assert.ok(inside(t.position), `${p.id} ${t.label}`);
      for (let i = 0; i < 4; i++) assert.ok(t.say().length > 20 && !t.say().includes('—'), t.label);
    }
    assert.ok(b.seats.length > 0, `${p.id} has a seat`);
  }
});

test('E5 the pawn counter pays for a souvenir, and for nothing without one', () => {
  let [shelf, cash] = [1, 0];
  const ctx = { pawn: () => shelf > 0 && shelf-- > 0, addCash: (n) => (cash += n) };
  const item = built.game.CATALOGS['gold-silver-pawn'].items.find((i) => i.fx.pawn);
  assert.equal(applyShopFx(item, ctx).ok, true);
  assert.equal(cash, item.fx.pawn);
  assert.equal(applyShopFx(item, ctx).ok, false);
  assert.equal(cash, item.fx.pawn);
});
