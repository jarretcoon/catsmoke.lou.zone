// The cruisers that come after Lou (src/realMap/pursuitDrive.ts), over the real streets.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { along } from '../../src/streaming/laneGraph.ts';
import { blockAhead, comeFrom, Cruiser, hunt, project } from '../../src/realMap/pursuitDrive.ts';
import { makeSim, netRound } from './lib/traffic-run.mjs';

const DT = 1 / 30;
const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const open = { wall: () => false, ground: (_x, _z, y) => y, others: () => [] };

/** Lou in a car: along the lanes from the one nearest to (x, z), at `speed`, the way `pick` says at a junction. */
function getaway(net, x, z, speed, rand, heading) {
  const near = [];
  const n = net.near(x, z, 40, near);
  const p = { x: 0, z: 0, dx: 0, dz: 1, i: 0 };
  const list = near.slice(0, n).filter((g) => g.lane && !g.link && !g.inner && !g.closed && g.len > 30).map((g) => { const q = project(g, x, z); p.i = 0; along(g.pts, g.cum, q.s, p); return { g, s: q.s, c: q.d + (heading ? 40 * (1 - p.dx * heading[0] - p.dz * heading[1]) : 0) }; }).sort((a, b) => a.c - b.c);
  let { g, s } = list[0];
  const q = { x, y: 0, z, vx: 0, vz: 0, yaw: 0, hl: 2.4, car: true };
  return {
    q,
    step(dt, v = speed) {
      s += v * dt;
      while (s > g.len) {
        const next = g.next.filter((k) => k.alive && !k.closed);
        if (!next.length) return false;
        s -= g.len;
        g = next[Math.floor(rand() * next.length)];
        p.i = 0;
      }
      along(g.pts, g.cum, s, p);
      Object.assign(q, { x: p.x, z: p.z, y: g.ys[Math.min(g.ys.length - 1, p.i)], vx: p.dx * v, vz: p.dz * v, yaw: Math.atan2(p.dx, p.dz) });
      return true;
    },
  };
}
/** `count` cruisers after him for `secs`; what they did. */
function chase(net, lou, count, secs, streets, rand, speedAt = () => undefined) {
  const units = [];
  let goal = null;
  const out = { near: [], jump: 0, dist: [], sent: 0, freed: 0, met: Infinity, fastest: 0, turn: 0 };
  for (let t = 0; t < secs; t += DT) {
    if (!lou.step(DT, speedAt(t))) break;
    if (Math.round(t / DT) % 27 === 0) goal = hunt(net, lou.q);
    if (units.length < count && goal && Math.round(t / DT) % 30 === 0) {
      const from = comeFrom(goal, lou.q, () => true, rand);
      if (from) units.push(new Cruiser(from, units.length)), out.sent++;
    }
    for (let i = units.length - 1; i >= 0; i--) {
      const c = units[i];
      const [x, z, yaw, mode] = [c.x, c.z, c.yaw, c.mode];
      c.step(DT, lou.q, goal, streets);
      const moved = Math.hypot(c.x - x, c.z - z);
      if (c.mode === mode && moved - Math.abs(c.v) * DT > out.jump) out.jump = moved - Math.abs(c.v) * DT, out.at = [t.toFixed(1), mode, c.seg.id, c.s.toFixed(1), c.off.toFixed(1), c.v.toFixed(0)].join(' ');
      out.turn = Math.max(out.turn, Math.abs(Math.atan2(Math.sin(c.yaw - yaw), Math.cos(c.yaw - yaw))) / DT);
      out.fastest = Math.max(out.fastest, c.v);
      if (c.mode === 'free') out.freed++;
      if (c.lost > 6 || Math.hypot(c.x - lou.q.x, c.z - lou.q.z) > 700) units.splice(i, 1);
    }
    const d = Math.min(...units.map((c) => Math.hypot(c.x - lou.q.x, c.z - lou.q.z)));
    if (Number.isFinite(d)) out.met = Math.min(out.met, d);
    out.dist.push(d);
  }
  out.units = units;
  return out;
}
const share = (list, m) => list.filter((d) => d < m).length / list.length;

test('PU1 through the streets round the Strip: they find him, and stay with him', () => {
  const net = netRound(300, 200, 1500);
  let near = 0;
  for (const seed of [3, 11, 42]) {
    const rand = rng(seed);
    const lou = getaway(net, 60, 0, 17, rand);
    const r = chase(net, lou, 3, 90, { ...open, net }, rand);
    assert.ok(r.met < 14, `seed ${seed}: the nearest any came was ${r.met.toFixed(0)} m`);
    assert.ok(r.jump < 0.45, `seed ${seed}: a jump of ${r.jump.toFixed(2)} m (${r.at})`);
    near += share(r.dist.slice(900), 60) / 3;
  }
  assert.ok(near > 0.55, `within 60 m of him ${(near * 100).toFixed(0)}% of the time after half a minute`);
});

test('PU2 down the interstate at 85 mph they keep up, and none is faster than it can be', () => {
  const net = netRound(-700, 1500, 2600);
  const rand = rng(5);
  const lou = getaway(net, -720, -600, 38, () => 0, [0, 1]);
  const r = chase(net, lou, 2, 60, { ...open, net }, rand);
  assert.ok(r.met < 40, `${r.met.toFixed(0)} m`);
  assert.ok(r.fastest < 52.5);
});

test('PU3 he stops: they stop round him, and do not drive into him', () => {
  const net = netRound(300, 200, 1500);
  const rand = rng(8);
  const lou = getaway(net, 60, 0, 15, rand);
  const r = chase(net, lou, 3, 100, { ...open, net }, rand, (t) => (t < 25 ? 15 : 0));
  const by = r.units.map((c) => Math.hypot(c.x - lou.q.x, c.z - lou.q.z)).sort((a, b) => a - b);
  assert.ok(by[0] < 9.5, `the nearest stands ${by[0]?.toFixed(1)} m off`);
  assert.ok(by[0] > 2.2, `on top of him: ${by[0]?.toFixed(1)} m`);
  assert.ok(r.units.filter((c) => Math.abs(c.v) < 1.5).length >= 1);
});

test('PU4 a line of standing cars: round it, not through it', () => {
  const net = netRound(300, 200, 1500);
  const near = [];
  const n = net.near(0, 900, 60, near);
  const seg = near.slice(0, n).filter((g) => g.lane && !g.link && !g.inner && g.len > 74 && (g.lane.left || g.lane.right)).sort((a, b) => b.len - a.len)[0];
  assert.ok(seg, 'a long lane with one beside it');
  const p = { x: 0, z: 0, dx: 0, dz: 1, i: 0 };
  const cars = [50, 58].map((s) => { p.i = 0; along(seg.pts, seg.cum, s, p); return { x: p.x, y: seg.ys[0], z: p.z, yaw: Math.atan2(p.dx, p.dz), v: 0, hl: 2.4, hw: 0.95 }; });
  const c = new Cruiser({ seg, s: 2 }, 0, 14);
  p.i = 0;
  along(seg.pts, seg.cum, seg.len, p);
  const q = { x: p.x + p.dx * 300, y: 0, z: p.z + p.dz * 300, vx: 0, vz: 0, yaw: 0, hl: 2.4, car: true };
  const goal = hunt(net, q, 3000);
  let worst = Infinity;
  for (let t = 0; t < 9 && c.seg === seg; t += DT) {
    c.step(DT, q, goal, { ...open, net, others: () => cars });
    for (const o of cars) {
      const [dx, dz] = [c.x - o.x, c.z - o.z];
      const [sn, cs] = [Math.sin(o.yaw), Math.cos(o.yaw)];
      const [a, l] = [Math.abs(dx * sn + dz * cs), Math.abs(dx * cs - dz * sn)];
      if (a < 4.6) worst = Math.min(worst, l);
    }
  }
  assert.ok(worst > 1.75, `${worst.toFixed(2)} m between the middles as it goes by`);
  assert.ok(c.s > 62 || c.seg !== seg, `it got ${c.s.toFixed(0)} m down the lane`);
});

test('PU5 a siren behind them: they move over and slow down, and drive on when it is past', () => {
  const net = netRound(0, 900, 700);
  const sim = makeSim(net, { cap: 300 });
  sim.busy = 1;
  for (let i = 0; i < 60 * 12; i++) sim.step(0, 900);
  const p = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  // somebody who drives along with room in front of him
  let c = -1;
  for (let i = 0; i < 300 && c < 0; i++) if (sim.segOf(i) && !sim.segOf(i).inner && !sim.segOf(i).link && sim.v[i] > 9 && sim.segOf(i).len - sim.sOf(i) > 60) c = i;
  assert.ok(c >= 0, 'nobody drives');
  const g = sim.segOf(c);
  const s0 = sim.v[c];
  sim.pose(c, 0, p);
  const siren = { x: p.x - Math.sin(p.yaw) * 25, y: 0, z: p.z - Math.cos(p.yaw) * 25, yaw: p.yaw, v: 20 };
  sim.sirens = [siren];
  const off = () => { sim.pose(c, 0, p); return Math.abs(project(g, p.x, p.z).lat); };
  for (let i = 0; i < 90; i++) {
    sim.pose(c, 0, p);
    Object.assign(siren, { x: p.x - Math.sin(p.yaw) * 20, z: p.z - Math.cos(p.yaw) * 20, yaw: p.yaw });
    sim.step(0, 900);
  }
  assert.equal(sim.segOf(c), g, 'it is on another road already');
  assert.ok(off() > 0.8, `it moved over ${off().toFixed(2)} m`);
  assert.ok(sim.v[c] < s0 * 0.85, `${s0.toFixed(1)} m/s before, ${sim.v[c].toFixed(1)} with the siren behind it`);
  sim.sirens = [];
  for (let i = 0; i < 90 && sim.segOf(c) === g; i++) sim.step(0, 900);
  if (sim.segOf(c) === g) assert.ok(off() < 0.35, `and stays ${off().toFixed(2)} m off its lane`);
});

test('PU6 the road is shut in front of him, across the lanes that go his way', () => {
  const net = netRound(300, 200, 1500);
  let found = 0;
  for (const seed of [2, 7, 19]) {
    const lou = getaway(net, 60, 0, 17, rng(seed));
    for (let t = 0; t < 60; t += DT) {
      if (!lou.step(DT)) break;
      if (Math.round(t / DT) % 60) continue;
      const b = blockAhead(net, lou.q);
      if (!b) continue;
      found++;
      const d = Math.hypot(b.x - lou.q.x, b.z - lou.q.z);
      assert.ok(d > 60 && d < 385, `${d.toFixed(0)} m from him`);
      assert.ok(b.lanes >= 1 && b.lanes < 8 && b.wide > 2.5 * b.lanes && b.wide < 5 * b.lanes, `${b.lanes} lanes, ${b.wide} m`);
      // both its edges are within half a lane of a real lane that goes that way
      const near = [];
      const n = net.near(b.x, b.z, b.wide, near);
      for (const k of [-1, 1]) {
        const [x, z] = [b.x - b.dz * k * (b.wide / 2 - 1.7), b.z + b.dx * k * (b.wide / 2 - 1.7)];
        assert.ok(near.slice(0, n).some((g) => project(g, x, z).d < 2.4), `seed ${seed}, ${t.toFixed(0)} s: nothing under its ${k < 0 ? 'left' : 'right'} end at ${x.toFixed(0)}, ${z.toFixed(0)}`);
      }
    }
  }
  assert.ok(found > 20, `${found} places in three minutes`);
});
