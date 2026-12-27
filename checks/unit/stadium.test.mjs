// Allegiant Stadium: that Lou can walk in at every door and get to everything he is shown, that no wall lets him through, that the counters and the seats do
// what they say, and that a touchdown pays once in a while and not twice. The plan is read as it is; the real inside is built once, without a browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUB, DEG, FIELD, HALLS, LANAI, LEVEL, RIM, STADIUM_AT, bearing, coreR, depthAt, fromHall, hallFront, inHall, outOf, radiusAt, shellR, stadiumRooms, toLocal, toWorld, wallR } from '../../src/realMap/stadiumFacts.ts';
import { AISLES, AISLE_T, COUNTER, COUNTERS, ROWS, SEAT, TIERS, TORCH_AT, freeSeat, isVom, legroom, rowsIn, seatOf, solidAt, solidFrom, whoIn } from '../../src/realMap/stadiumBowl.ts';
import { GOAL_LINE, RUN, createTouchdown, togo, yardAt } from '../../src/realMap/touchdown.ts';
import { INSIDES } from '../../src/gameplay/insides.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { cellBoxes } from '../../src/world/sphere/inside/field.ts';
import { solidsOf } from './lib/districts-headless.mjs';

/** Lou: how wide, how high a step he takes, how tall he is (catPhysics). */
const [STEP, TALL] = [0.56, 0.65];
const spans = [];
/** The plan as cells of about his own width: he stands on one and touches the four beside it. */
const CELL = 0.3;
const cells = new Map();
function cell(i, j) {
  const k = (i + 1000) * 4096 + j + 1000;
  let c = cells.get(k);
  if (!c) {
    solidAt(i * CELL, j * CELL, spans);
    cells.set(k, (c = spans.map((s) => [...s])));
  }
  return c;
}
/** The floor he stands on at a cell coming from height `y`, or null where he cannot be. */
function floorAt(i, j, y) {
  const round = [cell(i, j), cell(i + 1, j), cell(i - 1, j), cell(i, j + 1), cell(i, j - 1)];
  let floor = -Infinity;
  round.forEach((c, n) => {
    for (const [, hi, wall] of c) if (!wall && hi <= y + STEP && hi > floor && (!n || hi > y - STEP)) floor = hi;
  });
  if (floor < y - 1.2) return null; // (a fall, not a step)
  for (const c of round) for (const [lo, hi] of c) if (hi > floor + 0.02 && lo < floor + TALL) return null;
  return floor;
}
const key = (i, j, y) => `${i}|${j}|${Math.round(y * 2)}`;
/** Everywhere he gets to on foot from a spot. */
function walkFrom(x, z, y) {
  const seen = new Map();
  const start = [Math.round(x / CELL), Math.round(z / CELL), y];
  const queue = [start];
  seen.set(key(...start), y);
  for (let n = 0; n < queue.length; n++) {
    const [i, j, h] = queue[n];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [p, q] = [i + a, j + b];
      const f = floorAt(p, q, h);
      if (f === null) continue;
      const k = key(p, q, f);
      if (seen.has(k)) continue;
      seen.set(k, f);
      queue.push([p, q, f]);
    }
  }
  return {
    size: seen.size,
    /** Was he within `d` metres of a spot, at about that height? */
    near(px, pz, py, d = 0.6) {
      const m = Math.ceil(d / CELL);
      const [ci, cj] = [Math.round(px / CELL), Math.round(pz / CELL)];
      for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) for (const e of [-1, 0, 1]) {
        const f = seen.get(`${ci + a}|${cj + b}|${Math.round(py * 2) + e}`);
        if (f !== undefined && Math.abs(f - py) < 0.5) return true;
      }
      return false;
    },
    each(fn) {
      for (const [i, j, y] of queue) fn(i * CELL, j * CELL, y);
    },
  };
}
const inDoor = (h) => fromHall(h, hallFront(h) - 0.3, h.half / (h.half > 6 ? 6 : 4));
const all = walkFrom(...inDoor(HALLS[0]), HALLS[0].y);

test('from the north doors he gets to the grass, both end zones, every counter, the club, the torch bar and every other door', () => {
  for (const [name, x, z, y] of [['midfield', 0, 0, 0], ['the north end zone', 0, -50, 0], ['the south end zone', 10, 50, 0], ['a bench', 30, 0, 0]]) assert.ok(all.near(x, z, y), name);
  for (const h of HALLS) assert.ok(all.near(...inDoor(h), h.y), `the ${h.id} doors`);
  for (const c of COUNTERS) assert.ok(all.near(...outOf(c.t, radiusAt(c.t, COUNTER.front - 1)), LEVEL.concourse), `${c.id} at ${(c.t / DEG).toFixed(0)}`);
  assert.ok(all.near(0, TORCH_AT.z + TORCH_AT.bar1 + 1.5, LEVEL.club), 'the torch bar');
  assert.ok(all.near(0, -(wallR(0, LANAI.y0) - 2), LEVEL.club), 'the glass');
});

test('every aisle of every tier can be climbed to its top', () => {
  for (const q of TIERS) for (let a = 0; a < AISLES; a++) {
    const rows = Math.min(rowsIn(q, a), rowsIn(q, (a + AISLES - 1) % AISLES));
    if (!rows || (q.id === 1 && isVom(a))) continue;
    const k = rows - 1;
    assert.ok(all.near(...outOf(AISLE_T[a], radiusAt(AISLE_T[a], q.s0 + q.deep * (k + 0.5))), q.y0 + q.rise * k, 0.5), `tier ${q.id}, aisle ${a}`);
  }
});

test('no wall lets him out: he leaves the building at its doors only, and never stands in the open air', () => {
  const out = [];
  all.each((x, z, y) => {
    const [t, r] = [bearing(x, z), Math.hypot(x, z)];
    assert.ok(y > -0.1, `nothing under him at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    if (r < coreR(t) + 0.6) return;
    const door = HALLS.some((h) => {
      const [d, c] = inHall(h, x, z);
      return d > 0 && Math.abs(c) < h.half + (d > hallFront(h) - 0.1 ? 0.6 : 0) && Math.abs(y - h.y) < 0.6;
    });
    const club = y > LEVEL.club - 0.5 && Math.abs(t) < CLUB.half + 0.01 && r < wallR(t, LANAI.y0);
    if (!door && !club) out.push([x, z, y].map((v) => +v.toFixed(1)));
  });
  assert.deepEqual(out, []);
});

test('he does not walk through whoever sits there, nor over a counter', () => {
  for (const row of ROWS.filter((_, i) => i % 97 === 0)) for (let i = 1; i < row.n - 1; i += 5) {
    if (!whoIn(row, i)) continue;
    const s = seatOf(row, i);
    solidAt(s.x, s.z, spans);
    assert.ok(spans.some(([lo, hi, wall]) => wall && lo <= s.y + 0.01 && hi > s.y + 1), 'somebody there');
  }
  for (const c of COUNTERS) assert.ok(!all.near(...outOf(c.t, radiusAt(c.t, COUNTER.front + 2)), LEVEL.concourse, 0.3), `behind ${c.id}`);
});

test('a free seat is free: from any aisle one is near, nobody sits on it, and there is room to get up', () => {
  let found = 0;
  let tried = 0;
  for (const row of ROWS.filter((_, i) => i % 7 === 0)) {
    const s = seatOf(row, 0);
    tried++;
    const seat = freeSeat(s.x, s.y, s.z, 3.2);
    if (!seat) continue;
    found++;
    assert.equal(whoIn(seat.row, seat.i), 0);
    const [x, z] = legroom(seat);
    solidAt(x, z, spans);
    assert.ok(!spans.some(([lo, hi]) => hi > seat.y + 0.1 && lo < seat.y + TALL), `room in front of row ${seat.row.k} of tier ${seat.row.tier.id}, run ${seat.row.run}, seat ${seat.i} of ${seat.row.n}: ${JSON.stringify(spans)}`);
  }
  assert.ok(found > tried * 0.75, `${found} of ${tried}`);
  assert.ok(ROWS.reduce((n, r) => n + r.n, 0) > 35000);
});

test('the ground under Lou is the plan, and fits the boxes kept for it, wherever he can stand', () => {
  const solid = solidFrom(STADIUM_AT);
  const boxes = [];
  let most = 0;
  let n = 0;
  all.each((x, z, y) => {
    if (n++ % 577) return;
    const [wx, wz] = toWorld(x, z);
    const [dx, dz] = [wx - STADIUM_AT[0], wz - STADIUM_AT[1]];
    cellBoxes(dx, y, dz, boxes, 2.2, solid);
    most = Math.max(most, boxes.length);
    // at the middle of the cell under him the boxes are what the plan says
    const [mx, mz] = [(Math.floor(dx / 0.25) + 0.5) * 0.25, (Math.floor(dz / 0.25) + 0.5) * 0.25];
    solid(mx, mz, spans);
    const plan = spans.filter(([lo, hi]) => hi > y - 2.9 && lo < y + 3.9).map(([lo, hi, wall]) => [lo, hi, wall]);
    const real = boxes.filter((o) => mx > o.minX && mx < o.maxX && mz > o.minZ && mz < o.maxZ && o.topY > y - 2.9 && o.minY < y + 3.9).map((o) => [o.minY, o.topY, o.isWall]);
    const sorted = (q) => q.map(String).sort();
    assert.deepEqual(sorted(real), sorted(plan), `at ${x.toFixed(1)}, ${z.toFixed(1)}, ${y}`);
  });
  assert.ok(n > 1000);
  assert.ok(most <= 420, `${most} boxes`);
});

test('the shell leans out and stands on the mapped outline; the rooms stay inside it', () => {
  assert.ok(Math.abs(shellR(0) + shellR(Math.PI) - 293) < 3 && Math.abs(shellR(Math.PI / 2) * 2 - 248) < 3);
  for (let t = 0; t < 6.28; t += 0.1) for (let y = 0; y < 44; y += 4) assert.ok(wallR(t, y + 4) > wallR(t, y), 'it leans out');
  const row = INSIDES.find((q) => q.id === 'inside-stadium');
  assert.equal(row.rooms.length, stadiumRooms().length);
  for (const s of row.rooms) {
    assert.ok(s.y1 < RIM, 'under the roof');
    if (s.solids) continue;
    for (const x of [s.x0, s.x1]) for (const z of [s.z0, s.z1]) {
      const [u, v] = toLocal(x, z);
      const t = bearing(u, v);
      assert.ok(Math.hypot(u, v) < shellR(t) + 1.5, 'inside the walls');
    }
  }
  const door = DOORS.find((d) => d.inside === 'inside-stadium');
  const [d, c] = inHall(HALLS[0], ...toLocal(door.x, door.z));
  assert.ok(Math.abs(c) < 2 && d > hallFront(HALLS[0]) && d < hallFront(HALLS[0]) + 6, 'the pin is before the north doors');
  assert.equal(door.y, LEVEL.concourse, 'and at the top of the steps, where the doors are');
});

// ---- the hundred yards

/** Runs from z0 to z1 at `speed` along x, ten looks a second; gives back what was said. */
function dash(g, at, z0, z1, { speed = 8, x = 0, grass = () => true } = {}) {
  const said = [];
  const way = Math.sign(z1 - z0);
  for (let z = z0; (z1 - z) * way > 0; z += way * speed * 0.1) {
    const e = g.step((at.t += 0.1), typeof x === 'function' ? x(z) : x, z, grass(z));
    if (e) said.push(e);
  }
  return said;
}
test('a touchdown: end zone to end zone in bounds, both ways, and it pays once in three minutes', () => {
  const paid = { at: -Infinity };
  const at = { t: 100 };
  const g = createTouchdown(paid);
  const first = dash(g, at, 52, -50);
  assert.deepEqual(first.map((e) => e.kind), ['start', 'score']);
  assert.equal(first[1].pay, true);
  assert.ok(Math.abs(first[1].secs - (GOAL_LINE * 2) / 8) < 0.5);
  const again = dash(g, at, -50, 52);
  assert.deepEqual(again.map((e) => e.kind), ['start', 'score']);
  assert.equal(again[1].pay, false, 'not a second time');
  assert.ok(again[1].wait > 100 && again[1].wait <= RUN.again);
  // walking out and in again does not make them forget
  const back = createTouchdown(paid);
  assert.equal(dash(back, at, 52, -50)[1].pay, false);
  at.t += RUN.again;
  assert.equal(dash(back, at, -50, 52)[1].pay, true);
});
test('no touchdown: out of bounds, too slow, started at midfield, back where he came from, or not run at all', () => {
  const fresh = () => createTouchdown({ at: -Infinity });
  assert.deepEqual(dash(fresh(), { t: 0 }, 52, -50, { x: (z) => Math.max(0, -z * 1.2) }).map((e) => e.kind), ['start', 'out']);
  assert.deepEqual(dash(fresh(), { t: 0 }, 52, -50, { speed: 2 }).map((e) => e.kind), ['start', 'late']);
  assert.deepEqual(dash(fresh(), { t: 0 }, 10, -50), []);
  assert.deepEqual(dash(fresh(), { t: 0 }, 52, -50, { grass: (z) => z > 0 }).map((e) => e.kind), ['start', 'out']);
  const g = fresh();
  const at = { t: 0 };
  assert.deepEqual([...dash(g, at, 52, 20), ...dash(g, at, 20, 52)].map((e) => e.kind), ['start']);
  assert.deepEqual(dash(g, at, 52, -50).map((e) => e.kind), ['start', 'score'], 'and he may start over');
  // set down on the other side of the field in one look
  const j = fresh();
  j.step(0, 0, 50, true);
  j.step(0.1, 0, 44, true);
  assert.equal(j.step(0.2, 0, -50, true), null);
  assert.equal(j.run, null);
});
test('the board counts as they do: 100 to go at one goal line, 0 at the other, the 50 in the middle', () => {
  assert.equal(togo(GOAL_LINE, -1), 100);
  assert.equal(togo(-GOAL_LINE, -1), 0);
  assert.equal(yardAt(0), 50);
  assert.equal(yardAt(GOAL_LINE - 20 * 0.9144), 20);
});

// ---- the real thing, built once

const built = solidsOf(['insideStadium', 'heroStadium'], '?map=real', ['world/builder', 'shopCatalogs', 'realMap/touchdown']);
test('every counter opens a menu that is there, within reach of the floor before it; the store under the steps too', async () => {
  const out = await built;
  const { CATALOGS } = out.game;
  const inside = out.builders.get('inside-stadium');
  const outside = out.builders.get('hero-stadium');
  const shops = inside.shopSpots.filter((s) => s.catalog);
  assert.equal(shops.length, COUNTERS.length + 1);
  for (const s of [...shops, ...outside.shopSpots.filter((q) => q.catalog)]) {
    const c = CATALOGS[s.catalog];
    assert.ok(c, `${s.label}: ${s.catalog}`);
    assert.ok(c.items.length >= 5, s.catalog);
    for (const i of c.items) assert.ok(i.price > 0 && i.name && i.desc && i.fx, i.id);
    assert.doesNotMatch(JSON.stringify(c) + s.label + (s.hint ?? ''), /[\u2014\u2013]/, 'no long dashes');
  }
  for (const s of shops) {
    if (s.kind === 'bar') continue;
    const [x, z] = toLocal((s.position.x + s.end.x) / 2, (s.position.z + s.end.z) / 2);
    assert.ok(all.near(x, z, LEVEL.concourse, 1), s.label);
  }
  const ids = shops.flatMap((s) => CATALOGS[s.catalog].items.map((i) => i.id));
  assert.equal(new Set(shops.map((s) => s.catalog)).size, new Set(COUNTERS.map((c) => c.id)).size + 1);
  assert.ok(ids.length);
});
test('stools, couches and benches stand on a floor he gets to', async () => {
  const b = (await built).builders.get('inside-stadium');
  assert.ok(b.seats.length > 40, `${b.seats.length} seats`);
  for (const s of b.seats) {
    const [x, z] = toLocal(s.x, s.z);
    assert.ok(all.near(x, z, s.y, 1.5), `${s.kind} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});
test('on the grass of the real inside: he runs it, is paid once, and the seat takes him where one is free', async () => {
  const out = await built;
  const { viewer } = out.game;
  const b = out.builders.get('inside-stadium');
  let t = 1000;
  const put = (x, y, z) => {
    const [wx, wz] = toWorld(x, z);
    viewer.cat.set(wx, y, wz);
    viewer.cam.set(wx, y + 1.5, wz + 3);
    t += 0.1;
    for (const u of b.updaters) u(0.1, t, 0);
  };
  const run = (a, e) => {
    viewer.wins.length = 0;
    for (let z = a; Math.abs(z - e) > 0.5; z += Math.sign(e - a) * 0.8) put(0, 0.05, z);
    return viewer.wins.splice(0);
  };
  const first = run(52, -50);
  assert.equal(first.filter((w) => w.cash).length, 1);
  assert.deepEqual([first.at(-1).cash, first.at(-1).degen[0]], [RUN.cash, RUN.degen]);
  assert.equal(run(-50, 52).filter((w) => w.cash).length, 0);
  // the ground is under him, and leaves with him
  const under = () => b.colliders.filter((c) => c.topY > -100 && viewer.cat.x >= c.minX && viewer.cat.x < c.maxX && viewer.cat.z >= c.minZ && viewer.cat.z < c.maxZ && Math.abs(c.topY - viewer.cat.y) < 0.4);
  const row = ROWS.find((r) => r.tier.id === 2 && Array.from({ length: r.n }, (_, i) => i).some((i) => !whoIn(r, i)));
  const i = Array.from({ length: row.n }, (_, k) => k).find((k) => !whoIn(row, k));
  const s = seatOf(row, i);
  put(s.x - Math.sin(s.t) * 0.4, s.y, s.z + Math.cos(s.t) * 0.4);
  assert.ok(under().length, 'the tier is solid');
  const seat = b.rideables.find((r) => r.id === 'stadium-seat');
  assert.equal(seat.canBoard().ok, true);
  seat.onBoard();
  const at = seat.seat(viewer.cat.clone());
  const [sx, sz] = toLocal(at.x, at.z);
  assert.ok(Math.hypot(sx - s.x, sz - s.z) < 0.7 && Math.abs(at.y - s.y - SEAT.h) < 0.1);
  seat.onExit();
  for (const w of [first, seat.boardPrompt, seat.stateText, seat.boardMessage]) assert.doesNotMatch(JSON.stringify(w), /[\u2014\u2013]/);
  put(0, 0, -400);
  assert.equal(seat.canBoard().ok, false);
});
test('what is drawn is what he stands on: under every spot he gets to there is a floor at that height', async () => {
  const out = await built;
  const { THREE } = out;
  const b = out.builders.get('inside-stadium');
  b.root.updateMatrixWorld(true);
  // (the inside stands in its district's own numbers)
  const floors = [];
  b.root.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && /^(tier|stadium (first|upper|concourse|halls|grass))/.test(o.name)) floors.push(o);
  });
  assert.ok(floors.length > 10, `${floors.length} floors`);
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const wrong = [];
  let n = 0;
  let looked = 0;
  all.each((x, z, y) => {
    if (n++ % 331) return;
    // in the middle of a level piece only: not on a seat, a step's edge or a counter
    solidAt(x, z, spans);
    const here = spans.filter(([, hi]) => Math.abs(hi - y) < 0.05);
    if (!here.length) return;
    const [t, s] = [bearing(x, z), depthAt(bearing(x, z), Math.hypot(x, z))];
    if (TIERS.some((q) => s > q.s0 && s < q.s0 + q.deep * q.rows && freeSeat(x, y - SEAT.h, z, 0.45)) || Math.hypot(x, z) > shellR(t) - 9) return;
    if (HALLS.some((h) => Math.abs(inHall(h, x, z)[1]) < h.half && inHall(h, x, z)[0] > hallFront(h) - 0.4) || Math.abs(Math.abs(x) - 31.4) < 0.6) return;
    looked++;
    const [wx, wz] = toWorld(x, z);
    // (a step's edge may be drawn a hand's breadth beside where the plan has it)
    let seen = 'none';
    const good = [[0, 0], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]].some(([ex, ez]) => {
      ray.set(new THREE.Vector3(wx - b.frame.x + ex, y + 0.5, wz - b.frame.z + ez), down);
      const hit = ray.intersectObjects(floors, false)[0];
      if (hit && seen === 'none') seen = hit.point.y.toFixed(2);
      return hit && Math.abs(hit.point.y - y) < 0.1;
    });
    if (!good) wrong.push(`${x.toFixed(1)} ${z.toFixed(1)}: ${y.toFixed(2)}, drawn ${seen}`);
  });
  assert.ok(looked > 250, `${looked} looked at`);
  assert.deepEqual(wrong.slice(0, 12), []);
});
test('round the camera the seats and the people are real ones, nobody sits right beside Lou, and from the grass none are needed', async () => {
  const out = await built;
  const { viewer } = out.game;
  const { THREE } = out;
  const b = out.builders.get('inside-stadium');
  const chairs = [];
  const folk = [];
  b.root.traverse((o) => {
    if (o.name === 'stadium seats') chairs.push(o);
    if (/^stadium people/.test(o.name)) folk.push(o);
  });
  // (their skins look outwards: seen from behind a head is hair, not the inside of a face)
  for (const o of folk) {
    const p = o.geometry.attributes.position;
    const ix = o.geometry.index;
    const [a, c, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    let head = 0;
    for (let i = 0; i < ix.count; i += 3) {
      [a, c, d].forEach((q, k) => q.fromBufferAttribute(p, ix.getX(i + k)).setY(q.y - 1.2));
      if (Math.max(a.y, c.y, d.y) > -0.1) head += a.dot(c.cross(d)) / 6;
    }
    assert.ok(head > 0.001, `${o.name} is inside out`);
  }
  let t = 9000;
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const from = (o, i) => (o.getMatrixAt(i, m), v.setFromMatrixPosition(m), Math.hypot(v.x + b.frame.x - viewer.cat.x, v.y - viewer.cat.y, v.z + b.frame.z - viewer.cat.z));
  const nearest = (list) => Math.min(99, ...list.flatMap((o) => Array.from({ length: o.count }, (_, i) => from(o, i))));
  const put = (x, y, z) => {
    const [wx, wz] = toWorld(x, z);
    viewer.cat.set(wx, y, wz);
    viewer.cam.set(wx, y + 1.5, wz + 1);
    for (const u of b.updaters) u(0.1, (t += 0.1), 0);
  };
  const row = ROWS.find((r) => r.tier.id === 1 && r.k === 9 && r.n > 8);
  const i = Array.from({ length: row.n }, (_, k) => k).find((k) => !whoIn(row, k) && whoIn(row, k + 1));
  const s = seatOf(row, i);
  put(s.x - Math.sin(s.t) * 0.4, s.y, s.z + Math.cos(s.t) * 0.4);
  assert.ok(chairs[0].count > 200 && nearest(chairs) < 0.8, `${chairs[0].count} seats, the nearest ${nearest(chairs).toFixed(1)} m off`);
  assert.ok(folk.length === 8 && nearest(folk) < 1.5, `somebody ${nearest(folk).toFixed(1)} m off`);
  const seat = b.rideables.find((r) => r.id === 'stadium-seat');
  seat.onBoard();
  put(s.x, s.y, s.z);
  assert.ok(nearest(folk) > 1.5, `somebody between him and the camera (${nearest(folk).toFixed(2)} m)`);
  seat.onExit();
  put(0, 0.05, 0);
  assert.equal(chairs[0].count, 0);
});
