// The traffic of the true-size map (src/streaming/laneGraph.ts, trafficSim.ts, walkCross.ts) on the shipped roads, with nothing drawn.
import { DEUCE_STOPS_REAL } from '../../src/realMap/deuceStops.ts';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { along, createLaneNet } from '../../src/streaming/laneGraph.ts';
import { hornOf } from '../../src/driveModel.ts';
import { inTheWay, walkCrossings } from '../../src/streaming/walkCross.ts';
import { buildDistrict } from '../../src/world/roadGen.ts';
import { laneMap } from '../../src/world/laneMap.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { SIGNAL_CYCLE_S } from '../../src/world/signalTime.ts';
import { drive, hit, makeSim, netRound, signal } from './lib/traffic-run.mjs';
import { graphOf, trafficTiles } from './lib/traffic-tiles.mjs';

const at = (sim, c) => {
  const o = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  sim.pose(c, 0, o);
  return o;
};
const driving = (sim) => Array.from({ length: sim.cap }, (_, c) => c).filter((c) => sim.state[c] === 1);
/** A car on a plain stretch of road: `room` metres of it ahead, at speed, nobody else close in front. */
const cruiser = (sim, room, x, z) =>
  driving(sim).find((c) => {
    const g = sim.segOf(c);
    const p = at(sim, c);
    const on = {};
    sim.pose(c, 45, on);
    return Math.cos(on.yaw - p.yaw) > 0.9998 && sim.peek(c).t >= 1 && !g.link && !g.inner && sim.v[c] > 7 && g.len - sim.sOf(c) > room && !g.lights.length && sim.blocker(c) !== 'x' && Math.hypot(p.x - x, p.z - z) < 380 && !driving(sim).some((o) => {
      if (o === c) return false;
      const q = at(sim, o);
      const dx = q.x - p.x;
      const dz = q.z - p.z;
      const f = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw);
      return f > 0 && f < 55 && Math.abs(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) < 2;
    });
  });

test('T1 the lanes join: straight, right and left through every junction and over every tile border', () => {
  const net = createLaneNet();
  for (const t of trafficTiles()) net.add(graphOf(t));
  const segs = [...net.tiles.values()].flatMap((t) => t.segs);
  const boxes = [...net.tiles.values()].map((t) => t.box);
  // a lane end with more map 25 m on, that somebody can drive to
  const dead = segs.filter((s) => {
    if (s.link || s.next.length || !s.alive || s.closed) return false;
    const n = s.pts.length;
    const dx = s.pts[n - 2] - s.pts[n - 4];
    const dz = s.pts[n - 1] - s.pts[n - 3];
    const l = Math.hypot(dx, dz) || 1;
    const x = s.pts[n - 2] + (dx / l) * 25;
    const z = s.pts[n - 1] + (dz / l) * 25;
    return boxes.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3]);
  });
  const names = dead.map((s) => `${s.id} (${s.pts.at(-2).toFixed(0)}, ${s.pts.at(-1).toFixed(0)}) ${s.len.toFixed(1)} m`);
  console.log(`    ${segs.length} segments; dead ends inside the map: ${names.length ? names.join('; ') : 'none'}`);
  const links = segs.filter((s) => s.link);
  assert.ok(links.length > 500, `only ${links.length} ways through junctions`);
  // every joint is a joint: the next one starts where this one stops
  let worst = 0;
  for (const s of segs) for (const n of s.next) worst = Math.max(worst, Math.hypot(n.pts[0] - s.pts.at(-2), n.pts[1] - s.pts.at(-1)));
  assert.ok(worst < 0.6, `a joint with a jump of ${worst.toFixed(2)} m`);
  assert.deepEqual(names, []);
});

test('T2 the lights: the two streets never go together, nor a left arrow and the lanes it crosses or the other arrow, and there is a red for all before the other street goes', () => {
  assert.match(fs.readFileSync('src/world/roadKit.ts', 'utf8'), /import \{ signalState[^}]*\} from '\.\/signalTime\.ts'/, 'the lamps are drawn by the same clock');
  for (let t = -100; t < 200; t += 0.25) {
    const on = (p, k) => signal(p, t, k) !== 'r';
    const all = [0, 1, 2, 3, 4];
    assert.ok(!all.some((k) => on(0, k)) || !all.some((k) => on(1, k)), `both streets at ${t}`);
    for (const p of [0, 1]) {
      for (const [a, b] of [[1, 2], [3, 4], [1, 3]]) assert.ok(!(on(p, a) && on(p, b)), `stages ${a} and ${b} at ${t}`);
      if (signal(p, t, 0) === 'g') for (const k of all) assert.equal(signal(1 - p, t - 3, k), 'r', `no pause before ${t}`);
    }
  }
});

for (const [name, x, z] of [['Tropicana', 0, 1535], ['Flamingo', 0, -50], ['Spring Mountain', 390, -1250], ['the LINQ', 0, 380], ['Bellagio', -26, 450]])
  test(`T3 five minutes at ${name}: nobody runs a red light, nobody is stuck for good, and cars do not drive through each other`, () => {
    // (who meets whom hangs on the seed: at Flamingo 0 to 46 looks over ten of them, all at one place where two turns run into each other)
    const looks = [];
    for (const seed of [7, 8, 9]) {
      const sim = makeSim(netRound(x, z, 500), { seed });
      sim.fill(x, z, 0);
      const r = drive(sim, x, z, 300);
      const pairs = [...r.overlaps].map(([k, e]) => `${k} x${e.n}`);
      console.log(`    ${r.cars} cars, ${r.speed.toFixed(1)} m/s, ${(r.still * 100).toFixed(0)}% stand, longest ${r.longest.toFixed(0)} s, ${r.passed} drove over a stop line, ${r.ms.toFixed(2)} ms a step; touching: ${pairs.join('; ') || 'none'}`);
      assert.deepEqual(r.reds, []);
      assert.ok(r.passed > 100 && r.cars > 80 && r.speed > 1.5, 'the traffic does not flow');
      assert.ok(r.longest < 185, `a car stood for ${r.longest.toFixed(0)} s`);
      // where the map data lays two roads' lanes on each other, two cars can clip as they merge: seconds at most, in a handful of places
      looks.push([...r.overlaps.values()].reduce((a, e) => a + e.n, 0));
      assert.ok(r.overlaps.size <= 6, `${r.overlaps.size} pairs of lanes`);
    }
    assert.ok(looks.reduce((a, n) => a + n, 0) / looks.length <= 40, `${looks.join(', ')} looks (5 a second)`);
  });

test('T4 the same seed drives the same way, and filling again at a time gives the same roads', () => {
  const picture = (sim) => driving(sim).map((c) => { const p = at(sim, c); return `${c} ${p.x.toFixed(4)} ${p.z.toFixed(4)}`; }).join('|');
  const a = makeSim(netRound(0, 1535, 500));
  const b = makeSim(netRound(0, 1535, 500));
  for (const s of [a, b]) s.fill(0, 1535, 40);
  drive(b, 0, 1535, 25);
  b.fill(0, 1535, 40);
  assert.equal(picture(a), picture(b));
  drive(a, 0, 1535, 20);
  drive(b, 0, 1535, 20);
  assert.equal(picture(a), picture(b));
});

test('T5 Lou in the lane: the car stops short of him, honks, and drives on when he leaves', () => {
  const honks = [];
  const sim = makeSim(netRound(0, 1535, 500), { onHonk: (c) => honks.push(c) });
  sim.fill(0, 1535, 0);
  drive(sim, 0, 1535, 8);
  const c = cruiser(sim, 80, 0, 1535);
  assert.notEqual(c, undefined, 'no car on an open stretch');
  const p = at(sim, c);
  const lou = { x: p.x + Math.sin(p.yaw) * 35, z: p.z + Math.cos(p.yaw) * 35 };
  Object.assign(sim.obstacles[0], { x: lou.x, y: p.y, z: lou.z, vx: 0, vz: 0, yaw: 0, hl: 0.35, hw: 0.35, foot: true });
  sim.obstacleCount = 1;
  let near = 99;
  let braked = false;
  drive(sim, 0, 1535, 12, () => {
    for (const o of driving(sim)) near = Math.min(near, hit(at(sim, o), sim.half[o], { ...lou, yaw: 0 }, 0.35, 0.35) ? 0 : 99);
    braked ||= sim.brake[c] > 0;
  });
  assert.notEqual(near, 0, 'a car drove through him');
  assert.ok(braked, 'no brake lights');
  assert.ok(honks.length > 0, 'nobody honked');
  sim.obstacleCount = 0;
  const from = at(sim, c);
  drive(sim, 0, 1535, 8);
  const to = at(sim, c);
  assert.ok(sim.state[c] !== 1 || Math.hypot(to.x - from.x, to.z - from.z) > 5, 'it did not drive on');
});

test('T6 a car left standing in a lane: the others get past it', () => {
  const sim = makeSim(netRound(0, 1535, 500));
  sim.fill(0, 1535, 0);
  drive(sim, 0, 1535, 8);
  const c = cruiser(sim, 90, 0, 1535);
  assert.notEqual(c, undefined);
  const p = at(sim, c);
  const wreck = { x: p.x + Math.sin(p.yaw) * 45, z: p.z + Math.cos(p.yaw) * 45, yaw: p.yaw };
  Object.assign(sim.obstacles[0], { ...wreck, y: p.y, vx: 0, vz: 0, hl: 2.4, hw: 1, foot: false });
  sim.obstacleCount = 1;
  const ahead = (o) => { const q = at(sim, o); return (q.x - wreck.x) * Math.sin(p.yaw) + (q.z - wreck.z) * Math.cos(p.yaw); };
  let touched = 0;
  let past = false;
  drive(sim, 0, 1535, 60, () => {
    if (sim.state[c] !== 1 || ahead(c) > 6) past = true;
    if (!past && hit(at(sim, c), sim.half[c] - 0.3, wreck, 2.1)) touched++;
  });
  assert.equal(touched, 0, 'it drove into the wreck');
  assert.ok(past, `it still stands behind it: ${sim.blocker(c)}`);
});

test('T5b whatever honks has a horn: a car, a bus of the Deuce, a cab that was sent for', () => {
  assert.equal(hornOf({ kind: 'semi', halfLen: 8 }, false), 'air');
  // the last slots of the traffic have no car of their own behind them: a frame broke every time one of them honked
  assert.equal(hornOf(undefined, true), 'bus');
  assert.ok(hornOf(undefined, false));
  const honks = new Set();
  const sim = makeSim(netRound(-26, 2350, 900), { seed: 6, cap: 427, buses: 4, hire: 3, stops: DEUCE_STOPS_REAL, radius: 420, onHonk: (c) => honks.add(hornOf(c < 420 ? { halfLen: 2.3 } : undefined, c >= sim.bus0)) });
  sim.fill(-26, 2350, 0);
  drive(sim, -26, 2350, 4);
  const bus = Array.from({ length: 4 }, (_, i) => sim.bus0 + i).find((c) => sim.state[c] === 1);
  assert.notEqual(bus, undefined, 'no bus on the road');
  const p = at(sim, bus);
  assert.equal(sim.honkNear(p.x, p.z, 1), true);
  assert.ok(honks.has('bus'), 'the bus nearest him did not honk');
});

test('T7 a crash: the drivers near it brake; a honk finds the nearest; a taken car leaves and its slot comes back', () => {
  const honks = [];
  const sim = makeSim(netRound(0, 1535, 500), { onHonk: (c, x, z) => honks.push([c, x, z]) });
  sim.fill(0, 1535, 0);
  drive(sim, 0, 1535, 5);
  const c = cruiser(sim, 60, 0, 1535);
  const p = at(sim, c);
  const was = sim.v[c];
  assert.equal(sim.honkNear(p.x, p.z, 18), true);
  assert.equal(sim.honkNear(9999, 9999, 18), false);
  sim.panic(p.x, p.z);
  drive(sim, 0, 1535, 1);
  assert.ok(sim.v[c] < was * 0.6 && sim.brake[c], `it kept going at ${sim.v[c].toFixed(1)} of ${was.toFixed(1)} m/s`);
  sim.take(c);
  assert.equal(sim.segOf(c), null);
  drive(sim, 0, 1535, 5);
  assert.equal(sim.state[c], 2, 'a taken slot was used again');
  sim.release(c);
  drive(sim, 0, 1535, 60);
  assert.notEqual(sim.state[c], 2);
});

test('T8 a tile that unloads takes its cars along, and one that comes back is filled again', () => {
  const net = netRound(0, 1535, 500);
  const sim = makeSim(net);
  sim.fill(0, 1535, 0);
  drive(sim, 0, 1535, 5);
  const id = sim.segOf(cruiser(sim, 40, 0, 1535)).tile;
  const graph = net.tiles.get(id);
  const on = () => driving(sim).filter((c) => sim.segOf(c).tile === id).length;
  const had = on();
  sim.dropTile(id);
  net.remove(id);
  sim.tilesChanged();
  assert.equal(on(), 0);
  drive(sim, 0, 1535, 10);
  net.add(graph);
  sim.tilesChanged(id);
  sim.fillTile(id, 0, 1535);
  assert.ok(on() > had * 0.4, `${on()} cars on it, it had ${had}`);
  assert.deepEqual(drive(sim, 0, 1535, 20).reds, []);
});

test('T9 somebody on a crossing: the cars wait for them', () => {
  const net = netRound(0, 1535, 500);
  const sim = makeSim(net);
  sim.fill(0, 1535, 0);
  drive(sim, 0, 1535, 8);
  const c = cruiser(sim, 80, 0, 1535);
  const p = at(sim, c);
  const cx = p.x + Math.sin(p.yaw) * 40;
  const cz = p.z + Math.cos(p.yaw) * 40;
  const rx = -Math.cos(p.yaw);
  const rz = Math.sin(p.yaw);
  const path = { points: [cx - rx * 8, cz - rz * 8, cx + rx * 8, cz + rz * 8], width: 3, y: 0 };
  const over = walkCrossings([path], net.tiles.get(sim.segOf(c).tile))[0];
  const mine = over.find((o) => o.foot.seg === sim.segOf(c));
  assert.ok(mine, 'the path does not cross its lane');
  assert.ok(Math.abs(mine.at - 8) < 1, `crosses at ${mine.at.toFixed(1)} m of the path`);
  drive(sim, 0, 1535, 10, () => over.forEach((o) => (o.foot.until = sim.now + 0.3)));
  const far = (at(sim, c).x - p.x) * Math.sin(p.yaw) + (at(sim, c).z - p.z) * Math.cos(p.yaw);
  assert.ok(far < 40 && sim.v[c] < 0.5, `it is ${far.toFixed(1)} m on, at ${sim.v[c].toFixed(1)} m/s`);
  drive(sim, 0, 1535, 6);
  assert.ok(sim.state[c] !== 1 || sim.segOf(c) !== mine.foot.seg || sim.sOf(c) > mine.foot.s, 'it did not drive on');
});

test('T10 no two streets that cross are green together, and the lamps and the cars agree on every light', () => {
  const o = { x: 0, z: 0, dx: 1, dz: 0, i: 0 };
  const phase = new Map(); // node -> its lamp's phase, from every tile that reads it
  const clash = [];
  let apart = 0;
  for (const t of trafficTiles()) {
    const g = graphOf(t);
    const lit = [];
    for (const s of g.segs) {
      if (s.link || !s.lights.length || s.closed) continue;
      const l = s.lights.at(-1);
      along(s.pts, s.cum, l.s, o);
      const e = { s, phase: l.phase, a: Math.atan2(o.dz, o.dx), over: new Set() };
      // the way straight on from the light, over the whole junction
      const walk = (q, d) => {
        for (const n of q.next) {
          if (n.turn !== 0 || (n.lights.length && !n.link) || d + n.len > 60) continue;
          e.over.add(n);
          walk(n, d + n.len);
        }
      };
      walk(s, s.len - l.s);
      lit.push(e);
    }
    for (const a of lit)
      for (const b of lit) {
        if (a.s.id >= b.s.id) continue;
        const d = Math.abs(a.a - b.a) % Math.PI;
        if (Math.min(d, Math.PI - d) < (25 * Math.PI) / 180 || ![...a.over].some((n) => n.conflicts.some((m) => b.over.has(m)))) continue;
        if (a.phase !== b.phase) apart++;
        else clash.push(`${a.s.id} | ${b.s.id}`);
      }
    const of = laneMap(t.chunks, pathsOf({ sets: [{ id: 'south', chunks: t.chunks }], cut: t.box, ground: { y: () => 0 } })).signals;
    const d = buildDistrict({ id: t.id, sets: [{ id: 'south', chunks: t.chunks }], cut: t.box, ground: { y: () => 0 }, origin: { x: t.box[0], z: t.box[1] } });
    for (const e of d.entities) {
      if (e.kind !== 'signal') continue;
      const n = Number(/node\/(\d+)/.exec(e.id)[1]);
      assert.equal(e.phase, of.phase(n, e.face[0], e.face[1]), `the lamp at node ${n} in ${t.id}`);
      if (phase.has(e.id)) assert.equal(e.phase, phase.get(e.id), `${e.id} in two tiles`);
      phase.set(e.id, e.phase);
    }
  }
  // a lane of a street that only turns left goes on its arrow (a casino's drive or a ramp may have none), and nothing that comes toward it has green meanwhile
  let arrows = 0;
  const met = [];
  const ways = new Map(trafficTiles().flatMap((t) => t.chunks.flatMap((c) => c.ways.map((w) => [`way/${w.id}`, w]))));
  for (const t of trafficTiles()) {
    for (const s of graphOf(t).segs) {
      if (!s.link) continue;
      const stop = (q) => { for (let p = q.prev[0], d = 0; p && d < 60; d += p.len, p = p.prev[0]) if (p.lights.length) return { p, l: p.lights.at(-1) }; return null; };
      const mine = stop(s);
      if (!mine) continue;
      const [, id, k] = /^(way\/\d+).*lane\+(\d+)/.exec(mine.p.id) ?? [];
      const says = ways.get(id)?.tags['turn:lanes']?.split('|').reverse();
      const n = says && /^(trunk|primary|secondary|tertiary)$/.test(ways.get(id).cls) && ways.get(id).tags.oneway === 'yes' && Number(ways.get(id).tags.lanes) === says.length ? says[k] : null;
      if (n === 'left' && mine.p.id.startsWith(s.prev[0].id.split('@')[0])) {
        assert.ok(mine.l.stage % 2, `${mine.p.id} turns left on stage ${mine.l.stage}`);
        arrows++;
      }
      if (!(mine.l.stage % 2)) continue;
      for (const m of s.conflicts) {
        const its = m.link ? stop(m) : null;
        if (!its || its.l.phase !== mine.l.phase || (its.p.pts.at(-2) - its.p.pts.at(-4)) * (mine.p.pts.at(-2) - mine.p.pts.at(-4)) + (its.p.pts.at(-1) - its.p.pts.at(-3)) * (mine.p.pts.at(-1) - mine.p.pts.at(-3)) > 0) continue;
        for (let u = 0; u < SIGNAL_CYCLE_S; u++) if (signal(mine.l.phase, u, mine.l.stage) === 'g' && signal(its.l.phase, u, its.l.stage) === 'g') { met.push(`${s.id} | ${m.id}`); break; }
      }
    }
  }
  console.log(`    ${apart} pairs of crossing lanes kept apart, ${phase.size} lamps, ${arrows} left turns on an arrow`);
  assert.deepEqual(met, []);
  // Weldon Place comes up to the lights beside Paradise Road, the same way as it, and only then bends across its end: it gives way there, and nobody touched in five minutes of it
  assert.deepEqual(clash.filter((c) => !/way\/14307885\/.*way\/814978483@/.test(c)), []);
  assert.ok(apart > 1000 && phase.size > 100);
});

test('the traffic waits for whoever is in the lane or about to step into it, not for somebody Lou holds at the curb', () => {
  assert.equal(inTheWay(2.5, 1.5, false), true, 'about to step out');
  assert.equal(inTheWay(2.5, 1.5, true), false, 'held at the curb');
  assert.equal(inTheWay(0.5, 1.5, true), true, 'held in the lane');
  assert.equal(inTheWay(-1.6, 1.5, false), false, 'across');
  assert.equal(inTheWay(3.2, 1.5, false), false, 'still far off');
});

test('the Four Seasons drive empties: its left lanes lead out to the Boulevard, not back round the end of the divider', () => {
  const [x, z] = [-20, 2800];
  const net = netRound(x, z, 900);
  const all = [];
  for (let i = net.near(x, z, 60, all) - 1; i >= 0; i--) {
    const g = all[i];
    if (/^way\/1057650147\/lane/.test(g.id) && !g.link) assert.ok(g.next.some((n) => /way\/14296762\//.test(n.id)), `${g.id} has no way out`);
  }
  const sim = makeSim(net, { seed: 1, cap: 420, radius: 420 });
  sim.busy = 1;
  sim.fill(x, z, 100);
  const out = drive(sim, x, z, 600);
  assert.equal(out.reds.length, 0);
  assert.ok(out.longest < 200, `somebody stood ${out.longest.toFixed(0)} s`); // it was over 400
});

test('T17 every lane of Spring Mountain Road stands at the red at the Boulevard', () => {
  // the third had its light on a piece too short to wait on, and lost it: whoever came along there drove through the red and kept the Boulevard standing at its green
  const lanes = [...netRound(300, -1160, 200).tiles.values()].flatMap((t) => t.segs).filter((s) => !s.link && /^way\/759024027\/lane\+[1-9]/.test(s.id)); // (the first is the slip road to the right)
  assert.ok(lanes.length > 3, `${lanes.length} lanes`);
  const stops = (s) => s.lights.length > 0 || s.next.every((l) => l.next[0]?.lights.some((o) => o.s >= -0.5));
  assert.deepEqual(lanes.filter((s) => !stops(s)).map((s) => s.id), []);
});

test('T13 a turn on green gets its turn beside a slip road that feeds the same lane', () => {
  // east of Mandalay Bay: a car on its way past the exit made the one at the light give up its claim, green after green (704 s)
  const sim = makeSim(netRound(-26, 2350, 900), { seed: 6, cap: 427, buses: 4, hire: 3, stops: DEUCE_STOPS_REAL, radius: 420 });
  sim.busy = 1;
  sim.fill(-26, 2350, 100);
  const r = drive(sim, -26, 2350, 720);
  assert.ok(r.longest < 200, `somebody stood ${r.longest.toFixed(0)} s`);
  assert.deepEqual(r.reds, []);
});

test('T14 every driver in a way of his own: queues do not stand at one distance, and no car snaps round at the end of a lane change', () => {
  const [x, z] = [3, -180];
  const sim = makeSim(netRound(x, z, 700), { seed: 1, cap: 420, radius: 420 });
  sim.fill(x, z, 100);
  const yaw = new Float64Array(sim.cap).fill(NaN);
  const born = new Float64Array(sim.cap);
  const gaps = [];
  let changes = 0;
  const snaps = [];
  for (let i = 0; i < 30 * 100; i++) {
    sim.step(x, z);
    for (const c of driving(sim)) {
      const p = at(sim, c);
      const g = sim.segOf(c);
      if (born[c] === sim.born[c] && !g.link && !g.inner && sim.v[c] > 8 && sim.peek(c).t < 1) {
        changes++;
        const turned = Math.abs(Math.atan2(Math.sin(p.yaw - yaw[c]), Math.cos(p.yaw - yaw[c])));
        if (turned > 0.12) snaps.push(`${g.id} ${turned.toFixed(2)}`);
      }
      yaw[c] = p.yaw;
      born[c] = sim.born[c];
    }
    for (let c = 0; c < sim.cap; c++) if (sim.state[c] !== 1) yaw[c] = NaN;
    if (i % 300 !== 299) continue;
    const by = new Map();
    for (const c of driving(sim)) if (sim.v[c] < 0.05 && !sim.segOf(c).link) by.set(sim.segOf(c), [...(by.get(sim.segOf(c)) ?? []), c]);
    for (const row of by.values()) {
      row.sort((a, b) => sim.sOf(a) - sim.sOf(b));
      for (let n = 1; n < row.length; n++) gaps.push(sim.sOf(row[n]) - sim.sOf(row[n - 1]) - sim.half[row[n]] - sim.half[row[n - 1]]);
    }
  }
  gaps.sort((a, b) => a - b);
  const near = gaps.filter((g) => g < 6);
  assert.ok(near.length > 40, `only ${near.length} gaps seen`);
  const [lo, hi] = [near[Math.floor(near.length * 0.1)], near[Math.floor(near.length * 0.9)]];
  assert.ok(lo > 1.2 && hi - lo > 0.7, `gaps from ${lo.toFixed(2)} to ${hi.toFixed(2)} m`);
  assert.ok(changes > 200, `only ${changes} frames of lane changes`);
  assert.deepEqual(snaps, []);
});

test('T15 a lane with a left arrow only turns left where the cars that go straight have a lane of their own', () => {
  const net = createLaneNet();
  for (const t of trafficTiles()) net.add(graphOf(t));
  let arrows = 0;
  const bad = [];
  const segs = [...net.tiles.values()].flatMap((t) => t.segs);
  // who else drives straight into a lane
  const straight = new Map();
  for (const g of segs) if (g.link && g.turn === 0 && g.next[0]) straight.set(g.next[0], (straight.get(g.next[0]) ?? 0) + 1);
  for (const g of segs) {
    if (g.link || !g.lights.some((l) => l.stage % 2) || !g.next.some((n) => n.turn < 0)) continue;
    arrows++;
    for (const n of g.next) if (n.turn === 0 && n.next[0]?.alive && straight.get(n.next[0]) > 1) bad.push(`${n.id}`);
  }
  assert.ok(arrows > 100, `only ${arrows} arrow lanes`);
  assert.ok(bad.length <= 2, bad.join(' ')); // (two lanes have two lights in a row, and their arrow is not the last: the Boulevard at the Wynn's north drive, Valley View at Desert Inn Road)
});

test('T16 Lou stands across a lane in his car: whoever is behind honks, swings round him soon and touches nobody', () => {
  const [x, z] = [3, -180];
  const outs = [];
  for (const seed of [4, 5, 8]) {
    let honk = 0;
    let first = -1;
    const sim = makeSim(netRound(x, z, 620), { seed, cap: 420, radius: 420, onHonk: (c) => (honk += c === first && sim.now > from ? 1 : 0) });
    let from = Infinity;
    sim.fill(x, z, 100);
    for (let i = 0; i < 600 + (seed - 1) * 200; i++) sim.step(x, z);
    // the nearest one with nobody close ahead of it
    const off = (c) => Math.hypot(at(sim, c).x - x, at(sim, c).z - z);
    first = driving(sim).sort((a, b) => off(a) - off(b)).find((c) => {
      const g = sim.segOf(c);
      const p = at(sim, c);
      if (g.link || !g.lane?.main || sim.v[c] < 7 || g.len - sim.sOf(c) < 55) return false;
      return !driving(sim).some((o) => {
        const q = at(sim, o);
        const f = (q.x - p.x) * Math.sin(p.yaw) + (q.z - p.z) * Math.cos(p.yaw);
        return o !== c && f > 0 && f < 58 && Math.abs((q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw)) < 2;
      });
    });
    if (first === undefined) continue;
    const p = at(sim, first);
    const lou = { x: p.x + Math.sin(p.yaw) * 45, y: p.y, z: p.z + Math.cos(p.yaw) * 45, yaw: p.yaw };
    from = sim.now;
    let stood = 0;
    let out = 0;
    for (let i = 0; i < 30 * 60 && !out; i++) {
      Object.assign(sim.obstacles[0], { ...lou, vx: 0, vz: 0, hl: 2.3, hw: 0.95, foot: false });
      sim.obstacleCount = 1;
      sim.step(x, z);
      if (sim.state[first] !== 1) break;
      const q = at(sim, first);
      const f = (lou.x - q.x) * Math.sin(p.yaw) + (lou.z - q.z) * Math.cos(p.yaw);
      assert.ok(!hit(q, sim.half[first] - 0.1, lou, 2.2, 0.85), 'it touched his car');
      if (!stood && sim.v[first] < 0.3 && f < 14) stood = sim.now;
      if (Math.abs((lou.x - q.x) * Math.cos(p.yaw) - (lou.z - q.z) * Math.sin(p.yaw)) > 2.2 || f < -3) out = sim.now;
    }
    if (!stood) continue;
    assert.ok(honk > 0, 'nobody honked');
    assert.ok(out, `seed ${seed}: still behind him after a minute`);
    outs.push(out - stood);
  }
  assert.ok(outs.length >= 2, `only ${outs.length} drivers met him`);
  assert.ok(Math.max(...outs) < 15, `it took ${outs.map((s) => s.toFixed(0)).join(', ')} s`);
});
