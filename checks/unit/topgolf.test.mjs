// Topgolf: the field Lou plays on is the field in the city, every target can be reached and is worth its distance, and the building stands on its own outline.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { BALLS, CLUBS, FEE, PRIZES, TARGETS, TRENCH, hit, prizeFor, worth } from '../../src/golfTargets.ts';
import { BAYS, DEEP, DISCS, DITCH, DOOR, FIELD, FRONT, LOBBY_X, OUTLINE, TOPGOLF_ID, along, bays, beside, poles } from '../../src/districts/heroTopgolfPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';

const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
};
const field = [...FIELD, ...[...FRONT].reverse().slice(1, -1)];

test('the building is the mapped one, and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has(TOPGOLF_ID));
  const dir = 'data/osm/areas/south';
  const found = fs.readdirSync(dir).flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).areas).find((a) => a.id === TOPGOLF_ID);
  assert.ok(found);
  for (const [x, z] of found.polys[0].o) assert.ok(OUTLINE.some(([a, b]) => Math.hypot(a - x, b - z) < 0.02), `${x}, ${z}`);
});

test('every target and the ditch lie on the grass, clear of each other and of the nets', () => {
  for (const [i, d] of DISCS.entries()) {
    for (let k = 0; k < 16; k++) assert.ok(inside(field, d.at[0] + Math.cos(k * 0.3927) * (d.metres + 1), d.at[1] + Math.sin(k * 0.3927) * (d.metres + 1)), `${d.name} at ${d.at.map(Math.round)}`);
    for (const e of DISCS.slice(i + 1)) assert.ok(Math.hypot(d.at[0] - e.at[0], d.at[1] - e.at[1]) > d.metres + e.metres, `${d.name} and ${e.name}`);
  }
  for (const x of [DITCH.x0, DITCH.x1]) for (const z of [DITCH.z0, DITCH.z1]) assert.ok(inside(field, x, z), `ditch ${x}, ${z}`);
});

test('any target can be hit in the middle, and the far ones are worth more', () => {
  for (const t of TARGETS) {
    let best = 0;
    for (const club of CLUBS) for (let a = -1; a <= 1; a += 0.02) for (let p = 0; p <= 1; p += 0.02) {
      const s = hit(club, a, p);
      if (Math.hypot(s.out - t.out, s.across - t.across) < t.r) best = Math.max(best, worth(s.out, s.across).points);
    }
    assert.equal(best, t.points * 2, `${t.name} at ${t.out} yards`);
  }
  const far = [...TARGETS].sort((p, q) => p.out - q.out);
  for (let i = 1; i < far.length; i++) assert.ok(far[i].points >= far[i - 1].points);
  const deep = hit(CLUBS[2], 0, 0.92);
  assert.ok(deep.out > 190 && deep.out < 206);
  assert.equal(worth((TRENCH.from + TRENCH.to) / 2, 0).points, TRENCH.points);
  assert.deepEqual(worth(70, 0), { points: 0, on: null, middle: false });
});

test('a careless card loses money and a good one makes some', () => {
  assert.equal(prizeFor(0), null);
  assert.equal(prizeFor(PRIZES[0].from).cash, PRIZES[0].cash);
  // clicks at random, a thousand cards: on the whole the house wins
  let s = 5;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let won = 0;
  for (let n = 0; n < 1000; n++) {
    let points = 0;
    for (let i = 0; i < BALLS; i++) {
      const shot = hit(CLUBS[Math.floor(r() * 3)], Math.sin(r() * 6.28), r(), r() * 2 - 1);
      points += worth(shot.out, shot.across).points;
    }
    won += (prizeFor(points)?.cash ?? 0) - FEE;
  }
  assert.ok(won / 1000 < 0, `${(won / 1000).toFixed(1)} a card`);
});

test('thirty bays along the edge, a walk behind them, and doors in the wall', () => {
  const all = bays();
  assert.equal(all.length, BAYS);
  for (const b of all) assert.ok(inside(field, b.x + b.dz * 2, b.z - b.dx * 2), `bay at ${b.x.toFixed(0)} looks onto the grass`);
  for (const [x, z] of beside(FRONT, DEEP).slice(1, -1)) assert.ok(inside(OUTLINE, x, z), `${x}, ${z}`);
  const wall = along([...OUTLINE, OUTLINE[0]]);
  let near = Infinity;
  for (let s = 0; s < wall.length; s += 0.1) near = Math.min(near, Math.hypot(wall.at(s).x - DOOR[0], wall.at(s).z - DOOR[1]));
  assert.ok(near < 0.2 && DOOR[0] > LOBBY_X, `${near}`);
  for (let i = 1, p = poles(); i < p.length; i++) assert.ok(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) < 19);
});
