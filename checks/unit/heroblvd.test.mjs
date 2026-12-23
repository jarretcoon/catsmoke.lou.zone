// BLVD Las Vegas at true size: the map's outline, the generic builder stepping aside, its floors, and who has the Strip front.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { BAND, BLVD_ID, BOW, COURT, DECK, DECK_FLOOR, FRONTS, NORTH_BASE, RAIL, ROADS, ROOF_ROUNDS, SHOP_ROOMS, SITE, SOUTH, SOUTH_BASE, TOP, UNDER } from '../../src/districts/heroBlvdPlan.ts';
import { PROMENADE_ROUNDS } from '../../src/districts/heroLinqPlan.ts';
import { EDGE_M } from '../../src/streaming/agents.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { INSIDES } from '../../src/gameplay/insides.ts';
import { pruneSeats } from '../../src/world/seats.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const inside = (ring, x, z) => {
  let on = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[xi, zi], [xj, zj]] = [ring[i], ring[j]];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) on = !on;
  }
  return on;
};

test('B1 the outline is in the map data and the generic block leaves it alone', () => {
  const dir = new URL('../../data/osm/areas/south/', import.meta.url);
  const ids = new Set(fs.readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => (JSON.parse(fs.readFileSync(new URL(f, dir))).areas ?? []).map((a) => a.id)));
  assert.ok(ids.has(BLVD_ID), 'mapped');
  assert.ok(HERO_IDS.has(BLVD_ID), 'claimed in heroIds.ts');
});

test('B2 no wall stands in the drive between the blocks or the drop-off behind them', () => {
  for (const road of ROADS) {
    for (let i = 1; i < road.length; i++) {
      const [[x0, z0], [x1, z1]] = [road[i - 1], road[i]];
      for (let t = 0; t <= 1; t += 0.05) {
        const [x, z] = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
        for (const ring of [NORTH_BASE, SOUTH_BASE]) assert.ok(!inside(ring, x, z), `a wall at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
    }
  }
});

test('B3 the floors stack: a bus fits under the bridge, the rail is over the deck, the third floor over that', () => {
  assert.ok(UNDER > 4.5 && UNDER < BAND[0]);
  assert.ok(BAND[0] < DECK && DECK < BAND[1] && BAND[1] < RAIL && RAIL < TOP);
  assert.ok(BOW.floor < DECK);
  for (const c of [COURT, SOUTH]) assert.ok(DECK / (c.x1 - c.x0) < 0.62, 'an escalator is no steeper than 32 degrees');
});

test('B4 the shops stand north to south without overlapping, on the property', () => {
  for (const [i, f] of FRONTS.entries()) {
    assert.ok(f.z1 > f.z0 && f.z0 >= SITE.z0 && f.z1 <= SITE.z1, f.name);
    if (i) assert.ok(f.z0 >= FRONTS[i - 1].z1, `${f.name} runs into ${FRONTS[i - 1].name}`);
  }
});

test('B5 he can sit on the roof and on the Promenade\'s patios, and get up again from every seat', async () => {
  const { builders } = await solidsOf(['heroBlvd', 'heroLinq']);
  for (const [id, atLeast] of [['hero-blvd', 60], ['hero-linq', 40]]) {
    const b = builders.get(id);
    assert.ok(b.seats.length >= atLeast, `${id}: ${b.seats.length} seats`);
    assert.equal(pruneSeats({ colliders: b.colliders, waterZones: b.waterZones, seats: b.seats, rideables: b.rideables }), 0, id);
  }
});

test('B6 the people on the roof and on the Promenade walk through nothing', async () => {
  const solids = await solidsOf(['heroBlvd', 'heroLinq', 'insideLinq']);
  const all = [...solids.builders.values()].flatMap((b) => b.colliders);
  const rounds = [...ROOF_ROUNDS.map((points) => ({ points, width: 1.1, y: DECK })), ...PROMENADE_ROUNDS.map((r) => ({ ...r, y: 0 }))];
  const bad = [];
  for (const { points: r, width, y } of rounds) {
    const solid = all.filter((c) => c.topY > y + 0.2 && c.minY < y + 1.6);
    const half = Math.max(0, width / 2 - EDGE_M) + 0.2;
    for (let i = 0; i + 3 < r.length; i += 2) {
      const steps = Math.ceil(Math.hypot(r[i + 2] - r[i], r[i + 3] - r[i + 1]) / 0.4);
      for (let k = 0; k <= steps; k++) {
        const x = r[i] + ((r[i + 2] - r[i]) * k) / steps;
        const z = r[i + 1] + ((r[i + 3] - r[i + 1]) * k) / steps;
        if (y === DECK && !inside(DECK_FLOOR, x, z)) bad.push(`${x.toFixed(1)}, ${z.toFixed(1)} is off the deck`);
        const hit = solid.find((c) => c.minX < x + half && c.maxX > x - half && c.minZ < z + half && c.maxZ > z - half);
        if (hit) bad.push(`${x.toFixed(1)}, ${z.toFixed(1)}: ${[hit.minX, hit.maxX, hit.minZ, hit.maxZ].map((v) => v.toFixed(1))}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('B7 every street window opens into its room, and nothing on show stands in the glass or in a doorway', async () => {
  const { builders } = await solidsOf(['heroBlvd']);
  const b = builders.get('hero-blvd');
  const group = b.root.getObjectByName('shop windows');
  const { bays } = group.userData;
  assert.ok(bays.length >= 10, `${bays.length} windows`);
  // the flat pictures can still be taken away: baked in with the rest they would hang in front of the rooms for good
  let top = group.userData.flat;
  while (top && top !== b.root) top = top.parent;
  assert.ok(top, 'the flat pictures are not in the district any more');
  assert.ok(group.children.length > 3, 'the rooms were baked away');
  b.root.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const walls = [];
  b.root.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && o.parent !== group && !o.material.transparent && o !== group.userData.flat) walls.push(o);
  });
  for (const { f, u0, u1, y0, y1 } of bays) {
    for (const t of [0.22, 0.46, 0.79]) {
      const u = u0 + (u1 - u0) * t;
      const [x, z] = f.at(u, 0.25);
      const [ix, iz] = f.at(u, -1);
      ray.set(b.root.localToWorld(new THREE.Vector3(x, 3.15, z)), new THREE.Vector3(ix - x, 0, iz - z).normalize());
      ray.far = 1.4;
      assert.deepEqual(ray.intersectObjects(walls).map((h) => h.distance.toFixed(2)), [], `a wall behind the glass at ${x.toFixed(1)}, ${z.toFixed(1)}, ${y0} to ${y1}`);
    }
  }
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  for (const o of group.children.filter((c) => c.isInstancedMesh)) {
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      p.setFromMatrixPosition(m);
      const home = bays.some(({ f, u0, u1, doors = [] }) => {
        const [ax, az] = f.at(0, 0);
        const [bx, bz] = f.at(1, 0);
        const u = (p.x - ax) * (bx - ax) + (p.z - az) * (bz - az);
        const d = -((p.x - ax) * (bz - az) - (p.z - az) * (bx - ax));
        return u > u0 && u < u1 && d < -0.1 && d > -1.5 && (d < -1.1 || doors.every((q) => Math.abs(q - u) > 1.15));
      });
      assert.ok(home, `${o.name} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    }
  }
});

test('B8 in every shop he can walk from each door to the till, and the shop sells from a list', async () => {
  const { builders } = await solidsOf(['insideBlvdShops']);
  const lists = fs.readFileSync(new URL('../../src/world/frontageCatalogs.ts', import.meta.url), 'utf8');
  for (const [name, r] of Object.entries(SHOP_ROOMS)) {
    const b = builders.get(`inside-${name}-blvd`);
    assert.ok(b, name);
    assert.equal(b.shopSpots.length, 1, name);
    const [spot] = b.shopSpots;
    assert.ok(lists.includes(`'${spot.catalog}': {`), `${name} sells ${spot.catalog}`);
    const solid = b.colliders.filter((c) => c.topY > 0.3 && c.minY < 0.5);
    const free = (x, z) => !solid.some((c) => x > c.minX - 0.3 && x < c.maxX + 0.3 && z > c.minZ - 0.3 && z < c.maxZ + 0.3);
    for (const door of r.doors) {
      const S = 0.2;
      const start = [r.wall - 1, door];
      const seen = new Set(['0,0']);
      const todo = [[0, 0]];
      let near = Infinity;
      while (todo.length) {
        const [i, j] = todo.pop();
        const [x, z] = [start[0] + i * S, start[1] + j * S];
        near = Math.min(near, Math.hypot(x - spot.position.x, z - spot.position.z));
        for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = `${i + p},${j + q}`;
          const [nx, nz] = [x + p * S, z + q * S];
          if (seen.has(k) || nx < start[0] - 0.1 || nx > r.x1 || Math.abs(nz - door) > 14 || (nx < r.x0 && Math.abs(nz - door) > 1.3) || !free(nx, nz)) continue;
          seen.add(k);
          todo.push([i + p, j + q]);
        }
      }
      assert.ok(near < 0.5, `${name}: from the door at z ${door} he gets within ${near.toFixed(1)} m of the till`);
    }
    // nobody walks through the furniture
    for (const t of b.crowd.tourists) for (let k = 0; k <= 20; k++) {
      const [[ax, az], [bx, bz]] = t.pts;
      assert.ok(free(ax + ((bx - ax) * k) / 20, az + ((bz - az) * k) / 20), `${name}: the shopper walks into something`);
    }
    let v = 0;
    b.scene.traverse((o) => { if (o.isMesh) v += o.geometry.attributes.position.count * (o.isInstancedMesh ? o.count : 1); });
    console.log(`${name}: ${v} vertices drawn with every copy counted`);
    assert.ok(v > 3000 && v < 38000, `${name}: ${v} vertices`);
  }
});

test('B10 the pizza place on the roof: in at the open door from the deck, to the counter, never behind it', async () => {
  const { builders } = await solidsOf(['heroBlvd', 'insideBlvdShops']);
  const [b, hero] = [builders.get('inside-howya-blvd'), builders.get('hero-blvd')];
  const [spot] = b.shopSpots;
  assert.ok(fs.readFileSync(new URL('../../src/world/frontageCatalogs.ts', import.meta.url), 'utf8').includes(`'${spot.catalog}': {`));
  const rooms = INSIDES.find((i) => i.id === 'inside-howya-blvd').rooms;
  // with the room in, what of the building stands in it is away (openings.ts); the fence, the porch and the tables stay
  const kept = hero.colliders.flatMap((c) => splitSolid(c, rooms)?.out ?? [c]);
  const solid = [...b.colliders, ...kept].filter((c) => c.topY > DECK + 0.3 && c.minY < DECK + 0.5);
  const free = (x, z) => !solid.some((c) => x > c.minX - 0.3 && x < c.maxX + 0.3 && z > c.minZ - 0.3 && z < c.maxZ + 0.3);
  const S = 0.15;
  const [x0, z0] = [47.6, 981.6];
  const seen = new Set(['0,0']);
  const todo = [[0, 0]];
  let near = Infinity;
  while (todo.length) {
    const [i, j] = todo.pop();
    const [x, z] = [x0 + i * S, z0 + j * S];
    near = Math.min(near, Math.hypot(x - spot.position.x, z - spot.position.z));
    assert.ok(!(x > 55.5 && x < 59 && z > 986.6 && z < 992.4), `he gets behind the counter at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${i + p},${j + q}`;
      const [nx, nz] = [x + p * S, z + q * S];
      if (seen.has(k) || nx < 46 || nx > 62 || nz < 978.5 || nz > 1001 || !free(nx, nz)) continue;
      seen.add(k);
      todo.push([i + p, j + q]);
    }
  }
  assert.ok(near < 0.3, `he gets within ${near.toFixed(1)} m of the counter`);
  let v = 0;
  b.scene.traverse((o) => { if (o.isMesh) v += o.geometry.attributes.position.count * (o.isInstancedMesh ? o.count : 1); });
  console.log(`howya: ${v} vertices`);
  assert.ok(v > 5000 && v < 40000, `${v} vertices`);
});

test('B9 the way into each shop is where the street front has its doors', async () => {
  const { builders } = await solidsOf(['heroBlvd']);
  const { bays } = builders.get('hero-blvd').root.getObjectByName('shop windows').userData;
  const drawn = bays.flatMap((w) => w.doors.map((u) => w.f.at(u, 0))).map(([x, z]) => [x + 48, z + 980]);
  for (const [name, r] of Object.entries(SHOP_ROOMS)) for (const z of r.doors) assert.ok(drawn.some(([dx, dz]) => Math.abs(dx - r.wall) < 0.06 && Math.abs(dz - z) < 0.06), `${name}: a door at ${r.wall}, ${z}`);
});
