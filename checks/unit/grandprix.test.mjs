// Grand Prix Plaza (src/districts/heroGrandPrixPlan.ts, heroGrandPrix.district.ts): the pit building on its mapped outline and as tall as the map says, its pit
// lane and straight in the ground the car park leaves free and off every street; ways through its walls wide enough for a car; one garage that is open and
// sells what it says, forty that are shut; and start lights that go on one by one and out.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as G from '../../src/districts/heroGrandPrixPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement } from './lib/paved.mjs';
import { reach } from './lib/reach.mjs';

const areas = fs.readdirSync('data/osm/areas/south').filter((f) => /^e.*json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/south/${f}`, 'utf8')).areas ?? []);
const ring = (id) => areas.find((a) => a.id === id).polys[0].o;
const inside = (r, x, z) => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
};
const pave = pavement();
const street = (x, z, r) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => pave(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length);

test('GP1 it stands on the map’s outline, as tall as the map says, and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has(G.GRAND_PRIX_ID));
  const real = ring(G.GRAND_PRIX_ID);
  const near = (s, out, r) => {
    const [x, z] = G.at(s, out);
    return Math.min(...real.map(([a, c]) => Math.hypot(a - x, c - z))) < r;
  };
  for (const [s, out] of [[0, 0], [G.LONG, 0], [0, -G.DEEP], [G.LONG, -G.DEEP]]) assert.ok(near(s, out, 0.25), `the corner at ${s.toFixed(0)}, ${out}`);
  for (const [s, out] of [...G.NORTH_END, ...G.SOUTH_END]) assert.ok(near(s, out, 0.3), `the canopy’s corner at ${s}, ${out}`);
  assert.equal(+areas.find((a) => a.id === G.GRAND_PRIX_ID).tags.height, G.TOP);
});

test('GP2 the pit lane and the straight lie between the house and the car park, and nothing of it is in a street', () => {
  const lot = ring('way/1471608217');
  const S = G.STRAIGHT;
  for (let s = S.s0; s <= S.s1; s += 4) for (const out of [1, G.APRON, G.BARRIER.out + 1.1]) {
    const [x, z] = G.at(s, out);
    assert.ok(!inside(lot, x, z), `a car is parked on it at ${s}, ${out}`);
    assert.ok(!street(x, z, 0.6), `in a street at ${s}, ${out}`);
  }
  const posts = [...G.FOLK.map((p) => [p[0], p[1]]), ...G.MASTS.map((s) => [s, G.BARRIER.out + 0.75]), ...G.NORTH_END, ...G.SOUTH_END];
  assert.deepEqual(posts.filter(([s, o]) => street(...G.at(s, o), 0.4)), []);
  // a truck goes under the bridge and under the first terrace’s edge
  assert.ok(G.BRIDGE.y - 0.86 > 4.6 && G.BANDS[0][0] >= 4.5);
});

test('GP3 the roof is plain racing paint: no mark, no name but the place’s own', () => {
  const src = ['heroGrandPrix.district.ts', 'heroGrandPrixArt.ts', 'heroGrandPrixPlan.ts'].map((f) => fs.readFileSync(`src/districts/${f}`, 'utf8')).join('\n') + fs.readFileSync('src/world/grandPrixCatalog.ts', 'utf8');
  const said = [...src.matchAll(/(['"`])((?:(?!\1).)*)\1/g)].map((m) => m[2]).join('\n');
  assert.doesNotMatch(said, /formula|\bF1\b|heineken|pirelli|rolex|—/i);
});

const built = await solidsOf(['heroGrandPrix'], '?district=strip&map=real', ['shopCatalogs.ts']);
const b = built.builders.get('hero-grand-prix');
const area = [840, 1125, 415, 725];

test('GP4 he can walk the pit lane, onto the straight and out to the car park; the open garage sells, the others are shut', () => {
  const now = reach(b.colliders, ...G.at(100, 6), area);
  for (const [n, s, out] of [['the lane', 200, 11], ['the straight', 200, 20], ['the car park', 150, 33], ['the paddock', 290, -45], ['round the corner', -6, -10]]) assert.ok(now.from(...G.at(s, out)) < 0.4, n);
  const counter = b.shopSpots.find((s) => s.catalog === 'gp-garage');
  assert.ok(now.from(counter.position.x, counter.position.z) < 0.4 && built.game.CATALOGS['gp-garage'].items.length >= 4);
  // behind the shut doors, and behind the counter
  for (let i = 0; i < 41; i++) if (i !== G.OPEN_BAY - 1) assert.ok(now.from(...G.at((i + 0.5) * G.BAY, -6)) > 1.5, `garage ${i + 1} is open`);
  assert.ok(now.from(...G.at((G.OPEN_BAY - 0.5) * G.BAY, -8.6)) > 0.8, 'through the back wall');
  // and a car has room at the gates
  for (const [s, half] of G.GATES) for (const k of [-half + 0.6, 0, half - 0.6]) assert.ok(now.from(...G.at(s + k, G.BARRIER.out)) < 0.4, `the gate at ${s}`);
  const drives = (s, out) => b.colliders.filter((c) => c.topY > 0.35 && c.minY < 2).every((c) => { const [x, z] = G.at(s, out); return x < c.minX - 1 || x > c.maxX + 1 || z < c.minZ - 1 || z > c.maxZ + 1; });
  for (let s = 0; s < 300; s += 5) assert.ok(drives(s, 21.5), `something stands on the straight at ${s}`);
});

test('GP5 the roof carries him: the deck, the red canopy and the terraces are floors, and he does not fall through them', () => {
  const floor = (s, out, y) => { const [x, z] = G.at(s, out); return b.colliders.some((c) => x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && Math.abs(c.topY - y) < 0.03); };
  for (let s = 8; s < 296; s += 24) assert.ok(floor(s, -13, G.DECK_Y) || G.BOXES.some(([a, c]) => s > a && s < c), `the deck at ${s}`);
  for (let s = 8; s < 296; s += 12) for (const out of [-1.4, 1.4 - G.DEEP]) assert.ok(floor(s, out, G.DECK_Y), `the deck’s edge at ${s}, ${out}`);
  for (let s = 40; s < 140; s += 20) assert.ok(floor(s, -16, G.TOP), `the canopy at ${s}`);
  for (let s = 8; s < 296; s += 24) assert.ok(floor(s, -1, G.BANDS[0][1]), `the first terrace at ${s}`);
});

test('GP6 the start lights go on one by one, then all out', () => {
  const spot = b.shopSpots.find((s) => s.label === 'Start lights');
  const red = [];
  b.root.traverse((o) => { if (o.isMesh && o.geometry.type === 'CircleGeometry') red.push(o); });
  assert.equal(red.length, 5);
  const lit = () => red.filter((m) => m.material.color.r > 0.5).length;
  const tick = (secs) => { for (let i = 0; i < Math.round(secs * 20); i++) for (const f of b.updaters) f(0.05, i * 0.05, 0); };
  tick(2);
  assert.equal(lit(), 0, 'before anybody asks');
  assert.ok(spot.say().length > 10);
  const seen = [1.1, 1, 1, 1, 1].map((s) => { tick(s); return lit(); });
  assert.deepEqual(seen, [1, 2, 3, 4, 5]);
  tick(2);
  assert.equal(lit(), 0, 'and out');
});
