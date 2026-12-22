// Walkers in pairs, at their own speeds, stopping now and then (src/streaming/agents.ts): still a pure function of the time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../../src/streaming/agents.ts';

const walk = (over = {}) => ({ id: 'w', kind: 'sidewalk', points: [0, 0, 0, 400], length: 400, width: 3, y: 0, density: 20, flow: 0, ...over });

test('walkerGroup: slots 2n and 2n + 1 pair up, share one lead, and only where two fit side by side', () => {
  const w = walk();
  let paired = 0;
  for (let i = 0; i + 1 < A.walkerSlots(w); i += 2) {
    const a = A.walkerGroup('d', w, i, 1);
    const b = A.walkerGroup('d', w, i + 1, 1);
    assert.equal(a.lead, i);
    if (a.mate === 0) assert.deepEqual([b.mate, b.lead], [0, i + 1]);
    else {
      paired++;
      assert.deepEqual([a.mate, b.mate, b.lead, b.hands], [1, -1, i, a.hands]);
      assert.equal(A.fillOrder(i, a), A.fillOrder(i + 1, b), 'a pair arrives together');
    }
  }
  assert.ok(paired > 8 && paired < 32, `${paired} pairs of 40`);
  for (let i = 0; i < 80; i++) assert.equal(A.walkerGroup('d', walk({ width: 1 }), i, 1).mate, 0, 'a narrow walk is single file');
});

test('fillOrder: as many people are out at any hour as when everyone walked alone', () => {
  const w = walk({ density: 100 });
  const n = A.walkerSlots(w);
  for (const busy of [0.1, 0.25, 0.5, 0.75, 1]) {
    let out = 0;
    for (let i = 0; i < n; i++) if (A.fillOrder(i, A.walkerGroup('d', w, i, 3)) < busy) out++;
    assert.ok(Math.abs(out - busy * n) <= 0.08 * n, `${out} of ${n} out at ${busy}`);
  }
});

test('walkerStops: in walking order, never where it is told no, none for somebody who never stops', () => {
  const w = walk();
  const k = A.walkerParams('d', w, 0, 1);
  const h = { paceK: 1, every: 40, stop: 8, first: 0.5, gawks: true };
  const all = A.walkerStops(w, k, h);
  assert.ok(all.length >= 8, `${all.length} stops on 400 m`);
  assert.deepEqual(all, [...all].sort((a, b) => a - b));
  const spot = (q) => A.pointAlong(w.points, (((k.phase + k.dir * q) % w.length) + w.length) % w.length).z;
  for (const q of A.walkerStops(w, k, h, (x, z) => z < 100 || z > 150)) assert.ok(spot(q) < 100 || spot(q) > 150, `stops at ${spot(q)}`);
  assert.deepEqual(A.walkerStops(w, k, { ...h, every: 0 }), []);
});

test('strollTime: never backwards or faster than the pace, stands at each stop, and comes round to the start', () => {
  const stops = [30, 120, 300];
  const [v, stand, L] = [1.2, 8, 400];
  const lap = L / v + stops.length * (stand + A.STOP_RAMP_S);
  let last = A.strollTime(stops, stand, v, L, 0).walked;
  let stood = 0;
  for (let t = 0.1; t < lap; t += 0.1) {
    const { walked, moving } = A.strollTime(stops, stand, v, L, t);
    assert.ok(walked - last >= -1e-9 && walked - last <= v * 0.1 + 1e-9, `${walked - last} m in 0.1 s at ${t}`);
    assert.ok(moving >= 0 && moving <= 1);
    if (moving === 0) {
      stood += 0.1;
      assert.ok(stops.includes(walked), `standing at ${walked}`);
    }
    last = walked;
  }
  assert.ok(Math.abs(stood - stops.length * stand) < 0.5, `stood ${stood} s`);
  assert.ok(Math.abs(A.strollTime(stops, stand, v, L, 50 + lap).walked - A.strollTime(stops, stand, v, L, 50).walked) < 1e-6);
  assert.ok(Math.abs(A.strollTime([], 0, v, L, 100).walked - 120) < 1e-9);
});

test('strollPose: a pair walks side by side inside the walk, each with the other on the near side', () => {
  const w = walk();
  const k = A.walkerParams('d', w, 0, 1);
  const h = { paceK: 1, every: 0, stop: 0, first: 0, gawks: false };
  for (const t of [0, 33.3, 900]) {
    const a = A.strollPose(w, k, h, [], { lead: 0, mate: 1, hands: false }, t);
    const b = A.strollPose(w, k, h, [], { lead: 0, mate: -1, hands: false }, t);
    assert.ok(Math.abs(a.s - b.s) < 1e-9);
    assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 0.6) < 1e-9);
    for (const p of [a, b]) assert.ok(Math.abs(p.x) <= w.width / 2 - A.EDGE_M + 1e-9);
    assert.equal(a.partner, -b.partner);
    // +1 is the walker's left: heading h faces (sin h, cos h), so left is (cos h, -sin h)
    const toB = (b.x - a.x) * Math.cos(a.heading) - (b.z - a.z) * Math.sin(a.heading);
    assert.equal(Math.sign(toB), a.partner);
  }
});

test('strollPose: a stopped pair turns to each other and stays inside the walk', () => {
  const w = walk();
  const k = A.walkerParams('d', w, 2, 1);
  const h = { paceK: 1, every: 100, stop: 10, first: 0, gawks: false };
  const stops = [20];
  const t = 20 / k.pace + 5;
  const a = A.strollPose(w, k, h, stops, { lead: 2, mate: 1, hands: true }, t);
  const b = A.strollPose(w, k, h, stops, { lead: 2, mate: -1, hands: true }, t);
  assert.equal(a.moving, 0);
  for (const p of [a, b]) assert.ok(Math.abs(p.x) <= w.width / 2 - A.EDGE_M + 1e-9);
  const facing = (p, q) => Math.sin(p.heading) * (q.x - p.x) + Math.cos(p.heading) * (q.z - p.z);
  assert.ok(facing(a, b) > 0 && facing(b, a) > 0);
});
