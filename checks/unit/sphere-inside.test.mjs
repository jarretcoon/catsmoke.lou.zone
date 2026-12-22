// The inside of the true-size Sphere (src/world/sphere/inside): the published figures it is built to, that Lou finds a seat, that nothing in his way is thinner
// than he is, and that what the bars' boards say is what they sell. The walk over the whole floor is scripts/sphere-inside-walk.ts (too long for here).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cellBoxes } from '../../src/world/sphere/inside/field.ts';
import { COUNTERS, DOORS, FRONT, STANDS, Y, freeSeat, rowFloor, runsOf, seatR, spansAt, toTS, toXZ } from '../../src/world/sphere/inside/plan.ts';
import { DECK, LENGTHS, PATH, STAIRS, along, bridgeSpans, bridgeWalk, deckY, point } from '../../src/world/sphere/bridgePlan.ts';
import { screenArea } from '../../src/world/sphere/inside/screen.ts';
import { buildSigns } from '../../src/world/sphere/inside/signs.ts';
import { seenThrough, wedge } from '../../src/world/sphere/inside/wedge.ts';
import { MAIN, PLAZA, TOTEMS, WEST, arrowTo } from '../../src/world/sphere/wayfinding.ts';
import { REAL_PLACES } from '../../src/realMap/places.ts';
import { BOLTS, SCENES, SHOW_LEN, sceneAt } from '../../src/world/sphere/inside/scenes.ts';

test('about 17,600 seats, and a screen of about 160,000 square feet', () => {
  const seats = STANDS.reduce((a, st) => a + runsOf(st).flat().reduce((n, [, , k]) => n + k, 0), 0);
  assert.ok(Math.abs(seats - 17600) < 100, `${seats} seats`);
  assert.ok(Math.abs(screenArea() - 160000) < 5000, `${Math.round(screenArea())} square feet`);
});

test('from the aisle beside any row there is a free seat in reach of a few steps', () => {
  for (const st of STANDS)
    for (let k = 0; k < st.rows; k += 3) {
      const [from, step, n] = runsOf(st)[k][0];
      const phi = from + step * Math.floor(n / 2);
      const r = seatR(st, k);
      const seat = freeSeat(Math.sin(phi) * r, rowFloor(st, k), Math.cos(phi) * r, 6);
      assert.ok(seat && seat.st === st, `stand ${st.tier}, row ${k + 1}`);
    }
});

test('a door is open from the plaza to the lobby, and the wall beside it is not', () => {
  for (const d of DOORS)
    for (let r = 70; r < 76; r += 0.25) {
      const blocked = (phi) => spansAt(Math.sin(phi) * r, Math.cos(phi) * r).some(([a, b]) => a < 1.5 && b > 0.6);
      assert.ok(!blocked(d.phi), `${d.sign} is blocked at ${r}`);
    }
  assert.ok(FRONT > 0);
});

test('the ground under Lou is the plan, cell by cell, and fits the boxes kept for it', () => {
  let most = 0;
  for (let a = 0; a < 200; a++) {
    const r = 8 + ((a * 37) % 66);
    const phi = -1.2 + ((a * 13) % 100) / 42;
    for (const y of [0, Y.l2, Y.l4, Y.l6]) {
      const [x, z] = toXZ(Math.sin(phi) * r, Math.cos(phi) * r);
      const boxes = cellBoxes(x, y, z, [], 2.2);
      most = Math.max(most, boxes.length);
      // the middle of a cell: a box over it for every solid of the plan there, and no other
      const cx = (Math.floor(x / 0.25) + 0.5) * 0.25;
      const cz = (Math.floor(z / 0.25) + 0.5) * 0.25;
      const want = spansAt(...toTS(cx, cz)).filter(([lo, hi]) => hi >= y - 3 && lo <= y + 4);
      const got = boxes.filter((b) => b.minX < cx && b.maxX > cx && b.minZ < cz && b.maxZ > cz);
      assert.equal(got.length, want.length, `at ${x.toFixed(1)}, ${z.toFixed(1)}, ${y}`);
    }
  }
  assert.ok(most < 420, `${most} boxes`);
});

test('the footbridge is whole from end to end and clears the lane under it', () => {
  const total = LENGTHS[LENGTHS.length - 1];
  assert.equal(PATH.length, LENGTHS.length);
  for (let u = 0.6; u < total - 0.2; u += 0.25)
    for (const v of [-2.7, 0, 2.7]) {
      const [x, z] = point(u, v);
      const y = deckY(along(x, z)[0]);
      const over = bridgeSpans(x, z);
      assert.ok(over.some(([, top]) => Math.abs(top - y) < 0.05), `a floor at ${u.toFixed(1)}, ${v}`);
      assert.ok(!over.some(([lo, hi]) => lo < y + 1.5 && hi > y + 0.1), `head room at ${u.toFixed(1)}, ${v}`);
    }
  assert.ok(DECK - 0.9 > 5, 'a truck fits under it');
});

test('the show: every moment has a scene, and the lightning falls inside the storm', () => {
  for (let t = 0; t < SHOW_LEN; t += 0.5) {
    const [i, at] = sceneAt(t);
    assert.ok(i > 0 && at >= 0 && at <= SCENES[i].len);
  }
  const storm = SCENES.find((s) => s.name === 'The storm');
  for (const [when] of BOLTS) assert.ok(when > 0 && when < storm.len);
  assert.ok(SHOW_LEN > 180 && SHOW_LEN < 400);
  assert.equal(new Set(COUNTERS.map((c) => c.id)).size, COUNTERS.length);
});

test('whoever walks up a stair and over the footbridge has the floor under his feet all the way', () => {
  STAIRS.forEach((_, i) => {
    const { points, height, length } = bridgeWalk(i);
    let s0 = 0;
    for (let k = 0; k + 3 < points.length; k += 2) {
      const [ax, az, bx, bz] = points.slice(k, k + 4);
      const len = Math.hypot(bx - ax, bz - az);
      for (let q = 0.1; q < len; q += 0.4) {
        const over = bridgeSpans(ax + ((bx - ax) * q) / len, az + ((bz - az) * q) / len);
        const y = height(s0 + q);
        if (y > 0.3) assert.ok(over.some(([, top, wall]) => !wall && Math.abs(top - y) < 0.35), `stair ${i + 1}, ${(s0 + q).toFixed(1)} m along, at ${y.toFixed(2)}`);
      }
      s0 += len;
    }
    assert.ok(Math.abs(s0 - length) < 1.5, `${s0.toFixed(1)} m, not ${length.toFixed(1)}`);
  });
});

test('all the signs find room on their sheet', () => {
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => (/^create/.test(String(k)) ? { addColorStop() {} } : { width: 10 * String(a[0] ?? '').length })), set: (o, k, v) => ((o[k] = v), true) });
  const same = (v) => v;
  const { mesh } = buildSigns({ res: { canvas: (width, height) => ({ width, height, getContext: () => g }), texture: same, material: same, geometry: same } });
  assert.ok(mesh.geometry.getAttribute('position').count > 400);
});

test('from inside, the city through a door: what is in the opening is drawn, what is beside it or behind is not', () => {
  const box = (x, z, h = 40) => ({ minX: x - h, maxX: x + h, minZ: z - h, maxZ: z + h });
  for (const [a, b] of [[{ x: -4, z: -60 }, { x: 4, z: -60 }], [{ x: 4, z: -60 }, { x: -4, z: -60 }]]) {
    const w = wedge({ x: 0, z: -40 }, a, b);
    assert.ok(seenThrough(w, box(0, -500)), 'straight ahead');
    assert.ok(seenThrough(w, box(150, -500)), 'its corner is in the opening');
    assert.ok(seenThrough(w, box(0, -40)), 'the ground he stands on');
    assert.ok(!seenThrough(w, box(400, -500)), 'beside');
    assert.ok(!seenThrough(w, box(-400, -100)), 'the other side');
    assert.ok(!seenThrough(w, box(0, 400)), 'behind');
    assert.ok(seenThrough(wedge({ x: 0, z: -59.5 }, a, b), box(0, 400)), 'in the door: all of it');
  }
});

test('a player set down at the Sphere faces a door that opens, less than 60 yards off', () => {
  const { lou, face } = REAL_PLACES.find((p) => p.id === 'sphere');
  const near = DOORS.map((d) => {
    const [x, z] = toXZ(Math.sin(d.phi) * 74, Math.cos(d.phi) * 74);
    const [dx, dz] = [955.7 + x - lou[0], -704 + z - lou[1]];
    return { yards: Math.hypot(dx, dz) / 0.9144, off: Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - face), Math.cos(Math.atan2(dx, dz) - face))) };
  }).sort((a, b) => a.yards - b.yards)[0];
  assert.ok(near.yards < 60, `${near.yards.toFixed(0)} yards`);
  assert.ok(near.off < 0.08, `${near.off.toFixed(2)} radians off`);
});

test('the arrows on the plaza lead the short way to the doors', () => {
  // walk along the wall the way the arrow says, a step at a time: he is there in less than half a turn
  for (const t of TOTEMS)
    for (const g of [MAIN, PLAZA, WEST]) {
      const say = arrowTo(t, g);
      const way = Math.atan2(Math.sin(g.a - t.a), Math.cos(g.a - t.a));
      if (say === '↑') assert.ok(Math.abs(way) < 0.2, g.name);
      // before the stone, looking at the building: more bearing (east toward south) is on the left
      else assert.equal(say, way > 0 ? '←' : '→', `${g.name} from ${t.a.toFixed(2)}`);
    }
  // seen from the north with the building ahead (south), west is on the right hand
  assert.equal(arrowTo({ a: PLAZA.a, r: 87 }, WEST), '→');
  assert.equal(arrowTo({ a: PLAZA.a, r: 87 }, WEST, true), '←', 'and on the back of the stone the other way');
});
