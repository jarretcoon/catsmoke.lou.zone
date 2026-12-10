// Walkways and lanes in district meta, and the people and cars on them (streaming PR 6): src/streaming/paths.ts (the checked meta),
// src/streaming/agents.ts (where somebody is on a path: a pure function of district, path, index, time and seed), meta.ts and metaStore.ts
// (which carry them). Plain node --test, no browser: node scripts/check.mjs runs it in shard 1, `bun run unit` runs it by hand.
// What it proves: a path that would put somebody nowhere (one point, two points in the same place, no width, a number that is not a number)
// is refused and the copy kept cannot change; `pointAlong` is exact on a polyline of one segment and of a thousand (binary search against
// a plain scan); a walker or a car at the same (district, path, index, time, seed) is the same, to the last bit, and a different seed, path
// or district gives somebody else; walkers stay inside their walkway, go at the crowd's pace, keep to a one-way flow and split both ways on a
// two-way walkway; cars keep their lane, all go at the lane's speed and never come closer than half a slot to the next one at ANY time; going
// from a quiet hour to a busy one adds people and moves nobody; and the numbers are pinned, so a change to the hash or the generator (which
// would move every person on every path of every district at once) cannot slip in unseen.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as P from '../../src/streaming/paths.ts';
import * as A from '../../src/streaming/agents.ts';
import * as M from '../../src/streaming/meta.ts';
import { createMetaStore } from '../../src/streaming/metaStore.ts';
import { createRegistry } from '../../src/streaming/registry.ts';

const BOUNDS = { minX: 0, maxX: 1000, minZ: 0, maxZ: 1000 };
const walkway = (o = {}) => ({ id: 'w1', kind: 'sidewalk', points: [100, 0, 100, 400], width: 6, density: 4, ...o });
const lane = (o = {}) => ({ id: 'l1', kind: 'drive', points: [200, 0, 200, 600], width: 3.5, speed: 12, density: 3, ...o });
const checkedWalkway = (o = {}) => P.checkWalkways('d', [walkway(o)])[0];
const checkedLane = (o = {}) => P.checkLanes('d', [lane(o)])[0];

// ---------------------------------------------------------------- paths.ts
test('checkWalkways / checkLanes: derived length and bounds, defaults, a frozen copy the caller cannot change', () => {
  const input = [{ id: 'a', kind: 'bridge', points: [0, 0, 3, 4], width: 2 }];
  const [w] = P.checkWalkways('d', input);
  assert.equal(w.length, 5);
  assert.deepEqual({ ...w.bounds }, { minX: -1, maxX: 4, minZ: -1, maxZ: 5 }, 'the rectangle round the points, widened by half the width');
  assert.equal(w.y, 0);
  assert.equal(w.density, 1);
  assert.equal(w.flow, 0);
  assert.ok(Object.isFrozen(w) && Object.isFrozen(w.points) && Object.isFrozen(w.bounds));
  input[0].points[0] = 99;
  input[0].width = 50;
  assert.equal(w.points[0], 0, 'a copy: the caller changing its input afterwards changes nothing');
  assert.equal(w.width, 2);
  assert.throws(() => {
    w.points[0] = 1;
  }, TypeError);
  const [l] = P.checkLanes('d', [{ id: 'b', kind: 'turn', points: [0, 0, 0, 10, 10, 10], width: 3, speed: 8 }]);
  assert.equal(l.length, 20, 'the length of all the segments');
  assert.equal(l.density, 1);
  assert.ok(Object.isFrozen(l));
  assert.deepEqual(P.checkWalkways('d', undefined), []);
  assert.deepEqual(P.checkLanes('d', []), []);
});

test('checkWalkways / checkLanes: a path that would put somebody nowhere is refused, with what is wrong', () => {
  const badW = (o, re) => assert.throws(() => P.checkWalkways('d', [walkway(o)]), re);
  const badL = (o, re) => assert.throws(() => P.checkLanes('d', [lane(o)]), re);
  badW({ kind: 'moat' }, /kind/);
  badW({ id: '' }, /id/);
  badW({ points: [0, 0] }, /at least two/);
  badW({ points: [0, 0, 1] }, /pairs/);
  badW({ points: [0, 0, 5, 5, 9] }, /pairs/);
  badW({ points: [0, 0, 1, NaN] }, /finite/);
  badW({ points: [0, 0, 5, 5, 5, 5] }, /same place/);
  badW({ points: 'abc' }, /pairs/);
  badW({ points: new Array(4097 * 2).fill(0).map((_, i) => i) }, /more than 4096/);
  badW({ width: 0 }, /width/);
  badW({ width: -2 }, /width/);
  badW({ width: 101 }, /width/);
  badW({ density: -1 }, /density/);
  badW({ flow: 2 }, /flow/);
  badW({ y: 5000 }, /\by\b/);
  badL({ kind: 'moat' }, /kind/);
  badL({ speed: 0 }, /speed/);
  badL({ speed: Infinity }, /finite/);
  badL({ density: 21 }, /density/);
  assert.throws(() => P.checkWalkways('d', [walkway(), walkway()]), /two walkways are called w1/);
  assert.throws(() => P.checkLanes('d', [lane(), lane()]), /two lanes are called l1/);
  assert.equal(P.checkWalkways('d', [walkway({ id: 'x' }), walkway({ id: 'y' })]).length, 2);
  assert.equal(P.checkWalkways('d', [walkway({ density: 0, flow: -1, y: 12.5 })])[0].y, 12.5);
});

test('pathNear: the rectangle round a path, a radius away', () => {
  const w = checkedWalkway(); // x 97..103, z -3..403
  assert.ok(P.pathNear(w, 100, 200, 0));
  assert.ok(P.pathNear(w, 110, 200, 7));
  assert.ok(!P.pathNear(w, 110, 200, 6.9));
  assert.ok(P.pathNear(w, 100, -10, 7));
  assert.ok(!P.pathNear(w, 100, -10, 6.9));
  assert.ok(P.pathNear(w, 106, 406, 5), 'diagonal: the corner is 3 and 3 away, 4.24 m');
  assert.ok(!P.pathNear(w, 106, 406, 4.2));
});

// ---------------------------------------------------------------- meta.ts and metaStore.ts carry them
test('checkMeta carries walkways and lanes (and an empty list when there are none); metaCount counts them', () => {
  const m = M.checkMeta({ id: 'a', bounds: BOUNDS, walkways: [walkway()], lanes: [lane(), lane({ id: 'l2' })] }, 'a');
  assert.equal(m.walkways.length, 1);
  assert.equal(m.lanes.length, 2);
  assert.ok(Object.isFrozen(m.walkways) && Object.isFrozen(m.lanes));
  assert.equal(M.metaCount(m), 3);
  const bare = M.checkMeta({ id: 'b', bounds: BOUNDS });
  assert.deepEqual([bare.walkways, bare.lanes], [[], []]);
  assert.throws(() => M.checkMeta({ id: 'a', bounds: BOUNDS, walkways: [walkway({ width: 0 })] }), /a walkway 0 w1: width/);
  assert.throws(() => M.checkMeta({ id: 'a', bounds: BOUNDS, lanes: [lane({ speed: -3 })] }), /a lane 0 l1: speed/);
});

test('the registry carries a district meta with its walkways and lanes', () => {
  const reg = createRegistry();
  const def = reg.add({ id: 'mandalay-bay', bounds: BOUNDS, build: function* () {}, meta: { walkways: [walkway()], lanes: [lane()] } });
  assert.equal(def.meta.walkways[0].id, 'w1');
  assert.equal(def.meta.lanes[0].length, 600);
});

test('the meta store answers walkwaysNear and lanesNear from hero meta and from range-loaded fine meta, in district id order', () => {
  const store = createMetaStore({});
  store.setHero({ id: 'zeta', bounds: BOUNDS, walkways: [walkway({ id: 'zw' })], lanes: [lane({ id: 'zl' })] });
  store.setHero({ id: 'alpha', bounds: { minX: 5000, maxX: 6000, minZ: 0, maxZ: 1000 }, walkways: [walkway({ id: 'aw', points: [5100, 0, 5100, 400] })], lanes: [lane({ id: 'al', points: [5200, 0, 5200, 600] })] });
  assert.deepEqual(store.walkwaysNear(100, 200, 10).map((p) => `${p.district}/${p.walkway.id}`), ['zeta/zw']);
  assert.deepEqual(store.walkwaysNear(100, 200, 5000).map((p) => `${p.district}/${p.walkway.id}`), ['alpha/aw', 'zeta/zw'], 'every walkway in range, by district id');
  assert.deepEqual(store.lanesNear(200, 300, 10).map((p) => `${p.district}/${p.lane.id}`), ['zeta/zl']);
  assert.deepEqual(store.lanesNear(5200, 300, 10).map((p) => `${p.district}/${p.lane.id}`), ['alpha/al']);
  assert.deepEqual(store.walkwaysNear(100, 800, 10), [], 'on the district but 400 m from the walkway');
  assert.deepEqual(store.lanesNear(9000, 9000, 100), []);
  assert.deepEqual(createMetaStore({}).walkwaysNear(0, 0, 1e6), [], 'a store with nothing answers nothing');
  // paths are judged by their own rectangle, not the district's: a far path of a near district is out, a path that runs past its district's edge is in
  const two = createMetaStore({});
  two.setHero({ id: 'd', bounds: BOUNDS, walkways: [walkway({ id: 'near', points: [100, 0, 100, 100] }), walkway({ id: 'far', points: [900, 900, 900, 990] }), walkway({ id: 'over', points: [500, 990, 500, 1200] })], lanes: [lane({ id: 'near', points: [100, 0, 100, 100] }), lane({ id: 'far', points: [900, 900, 900, 990] }), lane({ id: 'over', points: [500, 990, 500, 1200] })] });
  assert.deepEqual(two.walkwaysNear(100, 50, 20).map((p) => p.walkway.id), ['near']);
  assert.deepEqual(two.lanesNear(100, 50, 20).map((p) => p.lane.id), ['near']);
  assert.deepEqual(two.walkwaysNear(500, 1150, 20).map((p) => p.walkway.id), ['over'], 'the part of a path beyond the district bounds is still found');
  assert.deepEqual(two.lanesNear(500, 1150, 20).map((p) => p.lane.id), ['over']);
});

// ---------------------------------------------------------------- agents.ts: pointAlong
test('pointAlong: exact on one segment, clamped at the ends, the unit direction of the segment it is on', () => {
  const pts = [0, 0, 0, 10];
  assert.deepEqual(A.pointAlong(pts, 4), { x: 0, z: 4, dx: 0, dz: 1 });
  assert.deepEqual(A.pointAlong(pts, -5), { x: 0, z: 0, dx: 0, dz: 1 });
  assert.deepEqual(A.pointAlong(pts, 99), { x: 0, z: 10, dx: 0, dz: 1 });
  const bend = [0, 0, 10, 0, 10, 20];
  const a = A.pointAlong(bend, 5);
  assert.deepEqual([a.x, a.z, a.dx, a.dz], [5, 0, 1, 0]);
  const b = A.pointAlong(bend, 15);
  assert.deepEqual([b.x, b.z, b.dx, b.dz], [10, 5, 0, 1]);
  const at = A.pointAlong(bend, 10);
  assert.equal(at.x, 10, 'on the corner itself');
  assert.deepEqual([at.dx, at.dz], [0, 1], 'a corner belongs to the segment that starts there');
});

test('pointAlong: a polyline of a thousand segments agrees with a plain scan everywhere', () => {
  const pts = [];
  let x = 0;
  let z = 0;
  for (let i = 0; i <= 1000; i++) {
    pts.push(x, z);
    x += 3 + (i % 7);
    z += ((i * 37) % 11) - 5;
  }
  const scan = (s) => {
    let acc = 0;
    for (let i = 0; i < pts.length / 2 - 1; i++) {
      const len = Math.hypot(pts[i * 2 + 2] - pts[i * 2], pts[i * 2 + 3] - pts[i * 2 + 1]);
      if (s <= acc + len || i === pts.length / 2 - 2) {
        const f = (s - acc) / len;
        return { x: pts[i * 2] + (pts[i * 2 + 2] - pts[i * 2]) * f, z: pts[i * 2 + 1] + (pts[i * 2 + 3] - pts[i * 2 + 1]) * f };
      }
      acc += len;
    }
    throw new Error('unreachable');
  };
  const total = P.checkWalkways('d', [{ id: 'long', kind: 'path', points: pts, width: 2 }])[0].length;
  for (let k = 0; k <= 997; k++) {
    const s = (total * k) / 997;
    const got = A.pointAlong(pts, s);
    const want = scan(s);
    assert.ok(Math.abs(got.x - want.x) < 1e-6 && Math.abs(got.z - want.z) < 1e-6, `s ${s}: ${got.x},${got.z} against ${want.x},${want.z}`);
  }
});

// ---------------------------------------------------------------- agents.ts: walkers
test('walkerAt: the same arguments give the same walker to the last bit; seed, index, path and district each give somebody else', () => {
  const w = checkedWalkway({ flow: 0 });
  const base = A.walkerAt('mandalay', w, 3, 123.5, 42);
  assert.deepEqual(A.walkerAt('mandalay', w, 3, 123.5, 42), base);
  const w2 = P.checkWalkways('d', [walkway({ id: 'other' })])[0];
  for (const other of [A.walkerAt('mandalay', w, 3, 123.5, 43), A.walkerAt('mandalay', w, 4, 123.5, 42), A.walkerAt('mandalay', w2, 3, 123.5, 42), A.walkerAt('luxor', w, 3, 123.5, 42)]) {
    assert.notDeepEqual(other, base);
  }
  assert.equal(base.y, w.y);
});

test('walkerAt: always inside the walkway, at the crowd pace, wrapped round its length', () => {
  const w = checkedWalkway({ points: [100, 0, 100, 200, 160, 260], width: 8, y: 6 });
  const half = w.width / 2 - A.EDGE_M;
  for (let i = 0; i < 60; i++) {
    for (const t of [0, 17.25, 600, 86399.5, -250]) {
      const p = A.walkerAt('d', w, i, t, 7);
      assert.ok(p.s >= 0 && p.s < w.length, `s ${p.s} on a path ${w.length} long`);
      const c = A.pointAlong(w.points, p.s);
      const off = Math.hypot(p.x - c.x, p.z - c.z);
      assert.ok(off <= half + 1e-9, `${off} m from the centreline of a walkway ${w.width} m wide`);
      assert.equal(p.y, 6);
      assert.ok(p.fade >= 0 && p.fade <= 1);
      assert.ok(Math.abs((p.x - c.x) * c.dx + (p.z - c.z) * c.dz) < 1e-9, 'the offset from the centreline is square to the way it goes');
    }
    const a = A.walkerAt('d', w, i, 100, 7);
    const b = A.walkerAt('d', w, i, 101, 7);
    let ds = (b.s - a.s) * a.dir;
    if (ds < -w.length / 2) ds += w.length;
    if (ds > w.length / 2) ds -= w.length;
    assert.ok(ds >= A.WALK_MIN - 1e-9 && ds <= A.WALK_MIN + A.WALK_SPAN + 1e-9, `${ds} m in a second`);
  }
});

test('walkerAt: a one-way flow is kept, a two-way walkway splits both ways, the heading is the way they face', () => {
  const along = checkedWalkway({ flow: 1 });
  const against = checkedWalkway({ flow: -1 });
  const both = checkedWalkway({ flow: 0 });
  let plus = 0;
  for (let i = 0; i < 400; i++) {
    assert.equal(A.walkerAt('d', along, i, 5, 1).dir, 1);
    assert.equal(A.walkerAt('d', against, i, 5, 1).dir, -1);
    if (A.walkerAt('d', both, i, 5, 1).dir === 1) plus++;
  }
  assert.ok(plus > 160 && plus < 240, `${plus} of 400 walk along the points on a two-way walkway`);
  // the walkway runs along +z: facing +z is yaw 0; against it, yaw PI
  assert.equal(A.walkerAt('d', along, 0, 0, 1).heading, 0);
  assert.ok(Math.abs(Math.abs(A.walkerAt('d', against, 0, 0, 1).heading) - Math.PI) < 1e-12);
  const east = checkedWalkway({ points: [0, 50, 300, 50], flow: 1 });
  assert.ok(Math.abs(A.walkerAt('d', east, 0, 0, 1).heading - Math.PI / 2) < 1e-12, 'facing +x is yaw PI/2');
});

test('walkerAt: fade is 0 at the ends of the path and 1 from FADE_M in', () => {
  const w = checkedWalkway({ flow: 1 });
  let seen0 = false;
  let seen1 = false;
  for (let k = 0; k < 4500; k++) {
    const p = A.walkerAt('d', w, 0, k * 0.1, 9); // one walker, 450 s: it walks the whole path at least once (the slowest pace is 1 m/s)
    assert.ok(p.fade >= 0 && p.fade <= 1);
    assert.equal(p.fade, Math.min(1, Math.min(p.s, w.length - p.s) / A.FADE_M));
    if (p.s <= 0.3 * A.FADE_M) {
      assert.ok(p.fade <= 0.3 + 1e-9);
      seen0 = true;
    }
    if (p.s >= A.FADE_M && p.s <= w.length - A.FADE_M) {
      assert.equal(p.fade, 1);
      seen1 = true;
    }
  }
  assert.ok(seen0 && seen1, 'the sweep has somebody at an end and somebody well inside');
});

// ---------------------------------------------------------------- agents.ts: slots and busy-ness
test('slots: length x density, and a busier hour only adds people (nobody who was there moves or leaves)', () => {
  const w = checkedWalkway();
  assert.equal(A.walkerSlots(w), 16, '400 m at 4 per 100 m');
  assert.equal(A.carSlots(checkedLane()), 18, '600 m at 3 per 100 m');
  assert.equal(A.walkerSlots(checkedWalkway({ density: 0 })), 0);
  assert.equal(A.walkerSlots(checkedWalkway({ points: [0, 0, 0, 450], density: 1 })), 5, '4.5 rounds up');
  assert.equal(A.walkerSlots(checkedWalkway({ points: [0, 0, 0, 440], density: 1 })), 4, '4.4 rounds down');
  assert.equal(A.carSlots(checkedLane({ points: [0, 0, 0, 410], density: 1 })), 4, '4.1 rounds down');
  assert.equal(A.carSlots(checkedLane({ points: [0, 0, 0, 450], density: 1 })), 5, '4.5 rounds up');
  for (let i = 0; i < 64; i++) {
    assert.equal(A.isPresent(i, 0), false);
    assert.equal(A.isPresent(i, 1), true, 'everybody at the busiest');
  }
  let last = null;
  for (let busy = 0; busy <= 1.0001; busy += 0.05) {
    const now = new Set();
    for (let i = 0; i < 256; i++) if (A.isPresent(i, busy)) now.add(i);
    if (last) for (const i of last) assert.ok(now.has(i), `slot ${i} was there at ${busy - 0.05} and is gone at ${busy}`);
    last = now;
  }
  const present = (busy, n) => Array.from({ length: n }, (_, i) => i).filter((i) => A.isPresent(i, busy));
  assert.deepEqual(present(0.5, 16), [0, 2, 4, 6, 8, 10, 12, 14], 'half busy: every second slot, not the first half of the path');
  assert.deepEqual(present(0.25, 16), [0, 4, 8, 12]);
  assert.equal(present(0.3, 1000).length > 290 && present(0.3, 1000).length < 310, true, 'about 30 % of the slots at 0.3');
  // the same person is in the same place whether the hour is quiet or busy
  assert.deepEqual(A.walkerAt('d', w, 4, 50, 3), A.walkerAt('d', w, 4, 50, 3));
});

// ---------------------------------------------------------------- agents.ts: cars
test('carAt: on the centreline, facing along it, all at the lane speed, and never closer than half a slot to the next car', () => {
  const l = checkedLane(); // x = 200, z 0..600, 18 slots of 33.3 m
  const slots = A.carSlots(l);
  const spacing = l.length / slots;
  for (const t of [0, 1, 13.37, 600, 86400, -90]) {
    const ss = [];
    for (let i = 0; i < slots; i++) {
      const p = A.carAt('d', l, i, t, 5);
      assert.equal(p.x, 200, 'the centreline');
      assert.equal(p.heading, 0, 'driving along +z');
      assert.equal(p.dir, 1);
      ss.push(p.s);
    }
    ss.sort((a, b) => a - b);
    let gap = ss[0] + l.length - ss[ss.length - 1];
    for (let i = 1; i < ss.length; i++) gap = Math.min(gap, ss[i] - ss[i - 1]);
    assert.ok(gap >= spacing * 0.5 - 1e-9, `closest two cars ${gap} m apart (a slot is ${spacing})`);
  }
  for (let i = 0; i < slots; i++) {
    const a = A.carAt('d', l, i, 40, 5);
    const b = A.carAt('d', l, i, 41, 5);
    let ds = b.s - a.s;
    if (ds < 0) ds += l.length;
    assert.ok(Math.abs(ds - l.speed) < 1e-9, `${ds} m in a second at ${l.speed} m/s`);
  }
  assert.deepEqual(A.carAt('d', l, 2, 9, 5), A.carAt('d', l, 2, 9, 5));
  assert.notDeepEqual(A.carAt('d', l, 2, 9, 5), A.carAt('d', l, 2, 9, 6));
  assert.notDeepEqual(A.carAt('d', l, 2, 9, 5), A.carAt('e', l, 2, 9, 5));
});

test('carAt: a bent lane turns the car with it; a lane with no slots still answers (one car)', () => {
  const l = checkedLane({ points: [0, 0, 100, 0, 100, 100], density: 1 });
  const early = A.carAt('d', l, 0, 0, 1);
  assert.ok(Math.abs(early.heading - Math.PI / 2) < 1e-12 || Math.abs(early.heading) < 1e-12);
  const quiet = checkedLane({ density: 0 });
  assert.equal(A.carSlots(quiet), 0);
  const only = A.carAt('d', quiet, 0, 0, 1);
  assert.ok(Number.isFinite(only.x) && Number.isFinite(only.z));
});

// ---------------------------------------------------------------- the pinned numbers
test('pinned: a fixed walker and a fixed car are exactly where they were when this was written (the hash and the generator are integer-only)', () => {
  const w = P.checkWalkways('mandalay-bay', [{ id: 'sidewalk-east', kind: 'sidewalk', points: [100, 0, 100, 400], width: 6, density: 4 }])[0];
  const l = P.checkLanes('mandalay-bay', [{ id: 'drive-north', kind: 'drive', points: [200, 0, 200, 600], width: 3.5, speed: 12, density: 3 }])[0];
  const fmt = (p) => `${p.x.toFixed(6)} ${p.y.toFixed(6)} ${p.z.toFixed(6)} ${p.heading.toFixed(6)} ${p.dir} ${p.s.toFixed(6)} ${p.fade.toFixed(6)}`;
  const got = [A.walkerAt('mandalay-bay', w, 7, 123.5, 42), A.walkerAt('mandalay-bay', w, 0, 0, 0), A.carAt('mandalay-bay', l, 3, 123.5, 42), A.carAt('mandalay-bay', l, 0, 0, 0)].map(fmt);
  assert.deepEqual(got, PINNED);
});

// Checked by hand when pinned: walker 7's draws are 0.52655, 0.31354, 0.13249, 0.66802, so it starts 210.62 m along, walks at 1.1724 m/s
// against the points (0.668 is not under 0.5) on a walkway 5.2 m wide (the walkway less the edges) at 0.13249 - 0.5 = -0.3675 of it, which
// after 123.5 s is 65.82 m along and 1.911 m to the east of the centreline; the cars are in slots of 33.33 m at 12 m/s.
const PINNED = [
  '101.911040 0.000000 65.824310 -3.141593 -1 65.824310 1.000000',
  '102.598326 0.000000 152.601036 0.000000 1 152.601036 1.000000',
  '200.000000 0.000000 395.534883 0.000000 1 395.534883 1.000000',
  '200.000000 0.000000 15.797078 0.000000 1 15.797078 1.000000',
];
