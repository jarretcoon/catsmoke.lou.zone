// Downtown Container Park (src/districts/containerParkPlan.ts, heroContainerPark.district.ts): off the streets, no piece inside another, a menu at every
// counter with room to stand at it, and the way up to the second level a real one.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';
import * as P from '../../src/districts/containerParkPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { localChunks } from '../../src/districts/stripTiles.ts';
import { pavedLines } from '../../src/world/roadgen/build.ts';

const DIR = 'data/osm/chunks/downtown';
const sets = fs.readdirSync(DIR).filter((f) => /^e.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(`${DIR}/${f}`, 'utf8')));
const lines = pavedLines([{ id: 'downtown', chunks: localChunks({ id: 'q', x0: 2960, x1: 3200, z0: -5980, z1: -5700 }, sets) }], [2980, -5960, 3180, -5720]);
/** Metres from the nearest pavement; under nought is on it. */
const off = (x, z) => Math.min(...lines.map(([ax, az, bx, bz, half]) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t) - half;
}));

const trees = Array.from({ length: P.TREES.length / 4 }, (_, i) => P.TREES.slice(i * 4, i * 4 + 4));
const back = (x, z) => {
  // world to (u, v)
  const [ex, ez] = [P.world(1, 0)[0] - P.ORIGIN.x, P.world(1, 0)[1] - P.ORIGIN.z];
  const [dx, dz] = [x - P.ORIGIN.x, z - P.ORIGIN.z];
  return [dx * ex + dz * ez, -dx * ez + dz * ex];
};

// (the east row backs onto the alley with half a metre to spare, as mapped)
test('CP1 nothing of the park stands in a street', () => {
  assert.ok(lines.length > 10, 'the streets round it are there');
  const bad = [];
  const clear = (what, u, v, least) => { const d = off(...P.world(u, v)); if (d < least) bad.push(`${what} at ${u}, ${v}: ${d.toFixed(2)} m`); };
  for (const s of [...P.SHOPS, ...P.UPPER]) for (const u of [s.u0, s.u1]) for (const v of [s.v0, s.v1]) clear(s.name || 'terrace', u, v, 0.4);
  for (const [u0, u1, v0, v1] of P.PLAIN) for (const u of [u0, u1]) for (const v of [v0, v1]) clear('store room', u, v, 0.6);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) clear('fence', P.MANTIS.u + su * P.MANTIS.half, P.MANTIS.v + sv * P.MANTIS.long, 1.5);
  for (const u of [P.GATE.u0, P.GATE.u1]) for (const v of [P.GATE.v0, P.GATE.v1]) clear('gate', u, v, 0.6);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) clear('tower', P.BEACON.u + su * P.BEACON.half, P.BEACON.v + sv * P.BEACON.half, 1);
  for (const [u, v] of P.TABLES) clear('table', u, v, 2);
  for (const [, x, z] of trees) if (off(x, z) < 1) bad.push(`tree ${x}, ${z}`);
  assert.deepEqual(bad, []);
});

test('CP2 no piece stands inside another', () => {
  const boxes = [
    ...P.SHOPS.map((s) => [s.name, s.u0, s.u1, s.v0, s.v1]),
    ...P.PLAIN.map(([a, b, c, d], i) => [`store ${i}`, a, b, c, d]),
    ['mantis', P.MANTIS.u - P.MANTIS.half, P.MANTIS.u + P.MANTIS.half, P.MANTIS.v - P.MANTIS.long, P.MANTIS.v + P.MANTIS.long],
    ['dome', P.DOME.u - P.DOME.r, P.DOME.u + P.DOME.r, P.DOME.v - P.DOME.r, P.DOME.v + P.DOME.r + 1.5],
    ['corner tower', P.BEACON.u - P.BEACON.half, P.BEACON.u + P.BEACON.half, P.BEACON.v - P.BEACON.half, P.BEACON.v + P.BEACON.half],
    ['slide tower', P.TOWER.u - 5.6, P.TOWER.u + 5.8, P.TOWER.v - 2.4, P.TOWER.v + 4.2],
    ['treehouse', P.TREEHOUSE.u - 1.9, P.TREEHOUSE.u + 3.9, P.TREEHOUSE.v - 1.7, P.TREEHOUSE.v + 2.6],
    ...P.STAIRS.map((s, i) => [`stairs ${i}`, s.u0, s.u1, Math.min(s.from, s.to), Math.max(s.from, s.to)]),
  ];
  const bad = [];
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { if (a[1] < b[2] - 0.05 && b[1] < a[2] - 0.05 && a[3] < b[4] - 0.05 && b[3] < a[4] - 0.05) bad.push(`${a[0]} in ${b[0]}`); }));
  const inBox = (u, v, r) => boxes.find((b) => u > b[1] - r && u < b[2] + r && v > b[3] - r && v < b[4] + r)?.[0];
  for (const [u, v] of P.TABLES) if (inBox(u, v, 0.9)) bad.push(`table ${u}, ${v} in ${inBox(u, v, 0.9)}`);
  for (const sail of P.SAILS) for (const [u, v] of sail) if (inBox(u, v, 0.15)) bad.push(`sail's post ${u}, ${v} in ${inBox(u, v, 0.15)}`);
  for (const [kind, x, z] of trees) {
    const [u, v] = back(x, z);
    const at = inBox(u, v, 0.35);
    if (kind < 5 && at && at !== 'treehouse') bad.push(`tree ${u.toFixed(1)}, ${v.toFixed(1)} in ${at}`);
  }
  for (const [u, v] of P.TABLES) for (const [kind, x, z] of trees) if (kind < 5) { const p = back(x, z); if (Math.hypot(p[0] - u, p[1] - v) < 1.2) bad.push(`tree at the table ${u}, ${v}`); }
  assert.deepEqual(bad, []);
  assert.deepEqual(P.PARK_IDS.filter((id) => !HERO_IDS.has(id)), [], 'every outline built by hand is left out of the plain ones');
});

test('CP3 every counter has a menu and room in front of it, and the stairs go up in steps', async () => {
  const out = await solidsOf(['heroContainerPark'], '?district=downtown&map=real', ['shopCatalogs.ts']);
  const b = out.builders.get('hero-container-park');
  const solids = out.get('hero-container-park');
  const names = b.shopSpots.map((s) => s.label);
  for (const s of [...P.SHOPS, ...P.UPPER.filter((u) => u.name), P.TOYS]) assert.ok(names.includes(s.name), `${s.name} has nobody at the counter`);
  const hit = (x, y, z, r) => solids.find((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && c.minY < y + 0.5 && c.topY > y + 0.35);
  const bad = [];
  for (const s of b.shopSpots) {
    assert.ok(s.catalog || s.say?.().length > 10, `${s.label} answers`);
    for (const p of s.end ? [s.position, s.end] : [s.position]) if (hit(p.x, p.y, p.z, 0.2)) bad.push(`${s.label} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
  assert.deepEqual(bad, []);
  // up both stairs: at every step the floor under him is at most a cat's stride higher
  for (const st of P.STAIRS) {
    let y = 0;
    for (let i = 0; i <= 40; i++) {
      const v = st.from + ((st.to + Math.sign(st.to - st.from) - st.from) * i) / 40;
      const [x, z] = P.world((st.u0 + st.u1) / 2, v);
      const floor = Math.max(0, ...solids.filter((c) => x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && c.topY <= y + 0.5).map((c) => c.topY));
      const wall = solids.find((c) => x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && c.minY < floor + 1.2 && c.topY > floor + 0.5);
      assert.ok(!wall, `the stairs at v ${v.toFixed(1)} run into something ${wall && [wall.minY, wall.topY]}`);
      y = floor;
    }
    assert.ok(Math.abs(y - P.DECK_Y) < 0.01, `the stairs end at ${y}`);
  }
  const ride = b.rideables.find((r) => r.id === 'container-park-slide');
  const at = ride.boardPoint(new out.THREE.Vector3());
  assert.ok(!hit(at.x, at.y, at.z, 0.2), 'the foot of the slide is free');
});
