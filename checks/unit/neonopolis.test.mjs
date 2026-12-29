// Neonopolis (src/districts/neonopolisPlan.ts, heroNeonopolis.district.ts) and SlotZilla across from it (fremontSlotzilla.ts): on the map's outline, off the roads,
// every door within reach on foot from the street, the stairs climbable, and a wire that carries Lou the length of Fremont Street without touching anything.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { CROSSING, MALL, mallAt } from '../../src/districts/fremontPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as S from '../../src/districts/neonopolisPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn } from './lib/paved.mjs';

const out = await solidsOf(['fremont', 'heroNeonopolis'], '?map=real', ['shopCatalogs.ts', 'districts/fremontSlotzilla.ts']);
const { LANDINGS, TOWER, WIRES, wire } = out.game;
const O = S.NEONOPOLIS.origin;
const [cu, cv] = [Math.cos(S.NEONOPOLIS.yaw), Math.sin(S.NEONOPOLIS.yaw)];
/** The mall's own (u, v) in the world. */
const W = (u, v) => [O.x + u * cu + v * cv, O.z - u * cv + v * cu];
const neo = out.get('hero-neonopolis');
const street = out.get('fremont-mall');
const all = [...neo, ...street];
const inside = (c, x, z, r = 0) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r;
const hit = (x, z, r, feet = 0, head = 0.9) => all.find((c) => inside(c, x, z, r) && (c.minY ?? 0) < feet + head && c.topY > feet + 0.3);
/** What his paws stand on: the highest thing under any of him that he can still step up to. */
const top = (x, z, under) => Math.max(0, ...all.filter((c) => inside(c, x, z, 0.12) && c.topY <= under + 0.35).map((c) => c.topY));
/** Everywhere he can walk to on the flat from a start, half a metre at a time. */
const reach = (from, box) => {
  const seen = new Set();
  const line = [from.map((n) => Math.round(n * 2) / 2)];
  while (line.length) {
    const [x, z] = line.pop();
    const k = `${x},${z}`;
    if (seen.has(k) || x < box[0] || x > box[1] || z < box[2] || z > box[3] || hit(x, z, 0.22)) continue;
    seen.add(k);
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) line.push([x + dx, z + dz]);
  }
  return [...seen].map((k) => k.split(',').map(Number));
};
/** Up a flight along a line of points; where his feet end. */
const climb = (pts, feet = 0) => {
  for (const [x, z] of pts) {
    const y = top(x, z, feet);
    assert.ok(y - feet < 0.3 && y >= feet - 0.01, `at ${x.toFixed(1)}, ${z.toFixed(1)} he goes from ${feet.toFixed(2)} to ${y.toFixed(2)}`);
    feet = y;
  }
  return feet;
};
const along = (a, b, step = 0.1) => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
};

test('N1 Neonopolis stands on the map’s outline and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has('relation/18772105'));
  const mapped = fs.readdirSync('data/osm/areas/downtown').flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/downtown/${f}`, 'utf8')).areas ?? []).find((a) => a.id === 'relation/18772105').polys[0].o;
  const ring = S.RING.map(([u, v]) => W(u, v));
  const far = mapped.filter(([x, z]) => Math.min(...ring.map(([a, b]) => Math.hypot(a - x, b - z))) > 0.1);
  assert.deepEqual(far, []);
});

test('N2 nothing solid of it, or of SlotZilla, stands on the asphalt', () => {
  const at = pavement(roadsIn(2300, 2980, -6340, -5980));
  const bad = [];
  for (const c of all) {
    if ((c.minY ?? 0) > 4.2) continue;
    // (the street's own things are tested with the mall; here only its east end)
    if (street.includes(c) && c.minX < 2790) continue;
    for (const [x, z] of [[c.minX, c.minZ], [c.maxX, c.minZ], [c.minX, c.maxZ], [c.maxX, c.maxZ], [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2]]) if (at(x, z).length) bad.push(`${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  // (the garage's two driveways run up to its doors, in the wall on 4th Street)
  const doors = [[0.4, 'in'], [-26.6, 'out']].map(([v]) => W(S.LINE.west, v));
  assert.deepEqual(bad.filter((p) => { const [x, z] = p.split(', ').map(Number); return !doors.some(([a, b]) => Math.hypot(a - x, b - z) < 2.6); }), []);
});

test('N3 from Fremont Street he walks in under the porch, through to the courtyard, and up to every shop on the ground', () => {
  const been = reach(W(-14, 54), [2780, 2945, -6215, -6035]);
  assert.ok(been.some(([x, z]) => Math.hypot(x - W(-8, 4)[0], z - W(-8, 4)[1]) < 1), 'the courtyard is shut');
  const shops = out.builders.get('hero-neonopolis').shopSpots;
  assert.equal(shops.length, Object.keys(S.DOORS).length);
  for (const d of Object.values(S.DOORS)) {
    assert.ok(out.game.CATALOGS[d.catalog]?.items.length >= 3, `${d.label} sells nothing`);
    const s = shops.find((q) => q.catalog === d.catalog);
    if (d.y > 1) continue;
    assert.ok(been.some(([x, z]) => Math.hypot(x - s.position.x, z - s.position.z) < 1), `${d.label} is out of reach`);
  }
});

test('N4 he climbs the courtyard’s stair to the gallery and walks round it to The Nerd', () => {
  const { u, v, n, run } = S.STAIR;
  const feet = climb(along(W(u, v + n * run + 0.6), W(u, v - 1.2)));
  assert.ok(Math.abs(feet - S.LEVEL.one) < 0.02, `he ends at ${feet}`);
  const d = S.DOORS.nerd;
  const way = along(W(u, v - 1.2), W(d.u, d.v), 0.25);
  climb(way, S.LEVEL.one);
  for (const [x, z] of way) assert.ok(!hit(x, z, 0.2, S.LEVEL.one), `something is in his way at ${x.toFixed(1)}, ${z.toFixed(1)}`);
});

test('Z1 the way through SlotZilla’s foot is open from the street to the Boulevard', () => {
  for (const t of [-1.6, 0, 1.6]) for (let s = TOWER.s0 - 6; s < TOWER.s1 + 4; s += 0.4) {
    const [x, z] = mallAt(s, t);
    const c = hit(x, z, 0.25, 0, 2);
    assert.ok(!c, `shut at ${s.toFixed(1)}, ${t}: ${JSON.stringify(c)}`);
  }
});

test('Z2 both landings can be climbed to by their stairs, and their legs keep off the carts, the acts and the walkers', () => {
  const mall = out.builders.get('fremont-mall');
  for (const [name, l] of Object.entries(LANDINGS)) {
    const n = Math.round(l.y / 0.2);
    // (down the north side, to the east)
    const feet = climb(along(mallAt(l.s1 + n * 0.29 + 0.8, -6.3), mallAt(l.s1 - 0.8, -6.3)));
    assert.ok(Math.abs(feet - l.y) < 0.02, `${name}: he ends at ${feet}`);
  }
  const legs = street.filter((c) => Object.values(LANDINGS).some((l) => Math.abs(c.topY - (l.y - 0.34)) < 0.01));
  assert.equal(legs.length, 8);
  const stood = [...mall.crowd.performers.map((p) => [p.x, p.z]), ...mall.shopSpots.map((s) => [s.position.x, s.position.z]), ...mall.crowd.tourists.flatMap((t) => t.pts)];
  assert.ok(stood.length > 60);
  for (const [x, z] of stood) assert.ok(!legs.some((c) => inside(c, x, z, 0.5)), `a leg stands on somebody at ${x.toFixed(1)}, ${z.toFixed(1)}`);
});

test('Z3 every wire hangs under the canopy and over the street, and nobody on it hits a thing', () => {
  // the canopy's screen (fremontCanopy.ts): an arc 27 m up in the middle, 18 at its edges
  const R = (MALL.half ** 2 + 9 ** 2) / 18;
  for (const level of ['low', 'high']) for (const t of WIRES) for (let x = 0; x <= 0.985; x += 0.004) {
    const [s, y] = wire(level, x);
    if (s < MALL.length + 2) assert.ok(y < 27 - R + Math.sqrt(R * R - t * t) - 0.6, `${level} ${t} is in the screen at ${s.toFixed(0)}`);
    if (s > CROSSING.s0 - 3 && s < CROSSING.s1 + 3) assert.ok(y - 2 > 5.5, `${level} is ${y.toFixed(1)} m over Casino Center`);
    if (s > TOWER.s0 - 3) continue;
    const [px, pz] = mallAt(s, t);
    const c = all.find((q) => inside(q, px, pz, 0.45) && (q.minY ?? 0) < y && q.topY > y - 1.5);
    assert.ok(!c, `${level} ${t} goes through something at ${s.toFixed(1)}: ${JSON.stringify(c)}`);
  }
});

test('Z4 the ride takes him up the tower and the length of the street, and sets him down on the upper landing', () => {
  const b = out.builders.get('fremont-mall');
  const r = b.rideables.find((q) => q.id === 'slotzilla-real');
  const at = (f) => f(new out.THREE.Vector3());
  const from = at((v) => r.boardPoint(v));
  assert.ok(!hit(from.x, from.z, 0.22), 'he cannot stand where it starts');
  r.onBoard();
  let [t, high, last] = [0, 0, at((v) => r.seat(v))];
  let fastest = 0;
  while (!r.wantsExit() && t < 60) {
    for (const f of b.updaters) f(1 / 30, t, 1);
    t += 1 / 30;
    const p = at((v) => r.seat(v));
    fastest = Math.max(fastest, p.distanceTo(last) * 30);
    high = Math.max(high, p.y);
    last = p;
  }
  assert.ok(t > 25 && t < 45, `${t.toFixed(1)} s`);
  assert.ok(high > 32 && high < 36, `${high.toFixed(1)} m up`);
  assert.ok(fastest < 32, `${fastest.toFixed(0)} m/s`);
  const p = at((v) => r.exitPoint(v));
  assert.ok(from.distanceTo(p) > 440, `${from.distanceTo(p).toFixed(0)} m`);
  assert.ok(Math.abs(top(p.x, p.z, p.y) - LANDINGS.high.y) < 0.02, 'he gets out over nothing');
  assert.ok(!hit(p.x, p.z, 0.2, LANDINGS.high.y), 'he gets out inside something');
  assert.match(r.exitMessage(), /Fremont/);
});
