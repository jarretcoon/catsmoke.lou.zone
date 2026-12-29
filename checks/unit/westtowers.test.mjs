// The Trump International, the Rio and Allure (src/districts/heroTrump, heroRio, heroAllure): their outlines are the map's and claimed, nothing of theirs
// stands in a lane or on a mapped walk, coaches fit under the roofs over their drives, and at each front door somebody says how it stands with it (the Rio can be entered: rioInside.test.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as A from '../../src/districts/heroAllurePlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as R from '../../src/districts/heroRioPlan.ts';
import * as T from '../../src/districts/heroTrumpPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn, solidsOnPavement, surface } from './lib/paved.mjs';

const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /^e.*\.json$/.test(e.name) ? [path.join(d, e.name)] : []));
/** Each hotel, what stands by itself on its ground, how high the roofs over its drive are, and the tops the map gives. */
const HOTELS = [
  { ...T.TRUMP, things: T.THINGS, under: [T.CANOPY.under] },
  { ...R.RIO, things: R.THINGS, under: [R.PORTE.under], tops: [['way/27998223', R.MASQUERADE.steps[0].top, 8], ['way/134938479', R.MASQUERADE.steps[3].top, 2], ['way/27998220', R.IPANEMA.top, 2]] },
  { ...A.ALLURE, things: A.THINGS, under: [A.LOBBY.under], tops: [['way/134935559', A.DRUM.top, 3]] },
];
const wanted = new Set(HOTELS.flatMap((h) => h.ways));
const areas = files('data/osm/areas').flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')).areas).filter((a) => wanted.has(a.id));
const built = await solidsOf(['heroTrump', 'heroRio', 'heroAllure']);
const ground = new Map(HOTELS.map((h) => {
  const roads = roadsIn(h.site.x0, h.site.x1, h.site.z0, h.site.z1);
  return [h.id, { asphalt: pavement(roads), walk: surface(roads, (m) => m === 'sidewalk' || m === 'median' || m === 'curb') }];
}));
const round = ([x, z], r) => [[x, z], ...Array.from({ length: 8 }, (_, i) => [x + Math.cos((i * Math.PI) / 4) * r, z + Math.sin((i * Math.PI) / 4) * r])];
const say = (x, z) => `${x.toFixed(1)}, ${z.toFixed(1)}`;

test('W1 the outlines are in the map, claimed, and inside their lots; the towers are as high as the map says', () => {
  for (const h of HOTELS) for (const id of h.ways) {
    assert.ok(HERO_IDS.has(id), `${id} is claimed`);
    const own = areas.filter((a) => a.id === id);
    assert.ok(own.length, `${id} is in the map`);
    for (const a of own) for (const p of a.polys) for (const [x, z] of p.o) assert.ok(x > h.site.x0 && x < h.site.x1 && z > h.site.z0 && z < h.site.z1, `${h.id} ${id}: ${say(x, z)}`);
  }
  for (const h of HOTELS) for (const [id, top, off] of h.tops ?? []) {
    const high = Math.max(...areas.filter((a) => a.id === id).map((a) => parseFloat(a.tags.height)));
    assert.ok(Math.abs(top - high) <= off, `${id}: ${top} m, the map says ${high}`);
  }
});

test('W2 posts, palms and signs keep off the road and the walks', () => {
  for (const h of HOTELS) {
    const { asphalt, walk } = ground.get(h.id);
    for (const [name, at, r] of h.things) for (const [x, z] of round(at, r)) assert.equal(asphalt(x, z).length + walk(x, z).length, 0, `${h.id}: ${name} at ${say(x, z)} stands on the road or a walk`);
  }
});

test('W3 nothing solid stands on the asphalt or on a mapped walk', () => {
  for (const h of HOTELS) {
    const { asphalt, walk } = ground.get(h.id);
    const solids = built.builders.get(h.id).colliders;
    assert.ok(solids.length > 60, `${h.id} is solid`);
    // (where a mapped drive runs into a building its mouth is cut lane-wide, and scraps of the wall beside it reach over the rest of the drive)
    const found = solidsOnPavement(new Map([[h.id, solids]]), asphalt).filter((s) => s.kind !== 'wall end' && s.h < 11);
    assert.deepEqual(found.map((s) => `${s.kind} ${say(s.x, s.z)}`), [], h.id);
    for (const s of solids) {
      if (s.topY < 0.25 || s.minY > 2) continue;
      const [x, z] = [(s.minX + s.maxX) / 2, (s.minZ + s.maxZ) / 2];
      assert.equal(walk(x, z).length, 0, `${h.id}: ${say(x, z)} on a walk`);
    }
  }
});

test('W4 the roofs over the drives leave a coach its height', () => {
  for (const h of HOTELS) for (const y of h.under) assert.ok(y >= 5.5, `${h.id}: ${y} m`);
});

test('W5 at every front door somebody talks, and Lou can stand before him', () => {
  for (const h of HOTELS) {
    const b = built.builders.get(h.id);
    const spots = b.shopSpots;
    assert.equal(spots.length, 1, h.id);
    const [s] = spots;
    assert.equal(s.kind, 'talk');
    const lines = new Set(Array.from({ length: 4 }, () => s.say()));
    assert.equal(lines.size, 4, `${h.id}: four things to say`);
    for (const l of [...lines, s.hint, s.label]) assert.doesNotMatch(l, /[\u2013\u2014]/, l);
    // from the spot to three metres before it, a cat's width
    const at = [s.position.x, s.position.z];
    const free = round(at, 0.35).every(([x, z]) => !b.colliders.some((c) => x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && c.topY > 0.3 && c.minY < 1.2));
    assert.ok(free, `${h.id}: something stands at ${say(...at)}`);
  }
});
