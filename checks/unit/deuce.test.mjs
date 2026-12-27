// The Deuce on the true-size Strip: its stops stand on the sidewalk facing their lane, and its buses keep to the Boulevard, serve the stops with their doors
// open, stand at red lights, and touch nobody.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEUCE_STOPS_REAL as STOPS } from '../../src/realMap/deuceStops.ts';
import { curbStops, FROM_LANE, stopFootprint } from '../../src/districts/deuceStopFit.ts';
import { drive, makeSim, netRound } from './lib/traffic-run.mjs';

const segsOf = (net) => [...net.tiles.values()].flatMap((t) => t.segs);

test('every stop of the Strip stands off the road, facing its own lane', () => {
  let n = 0;
  for (const s of STOPS) {
    if (s.z >= 2300) continue; // S1 builds its own (stopsIn)
    const lanes = segsOf(netRound(s.x, s.z, 120)).filter((g) => !g.link && g.lane).map((g) => ({ points: g.pts }));
    const [p] = curbStops([s], lanes, { x: 0, z: 0 }, [-1e5, -1e5, 1e5, 1e5]);
    assert.ok(p, `${s.name} ${s.side} has a lane`);
    n++;
    assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < 4.5, `${s.name} ${s.side} stands where the map has it (${Math.hypot(p.x - s.x, p.z - s.z).toFixed(1)} m off)`);
    assert.ok(Math.abs(Math.hypot(p.nx, p.nz) - 1) < 1e-6);
    for (const f of stopFootprint(p, { x: 0, z: 0 }).solids)
      for (const l of lanes)
        for (let i = 0; i + 3 < l.points.length; i += 2) {
          const dx = l.points[i + 2] - l.points[i];
          const dz = l.points[i + 3] - l.points[i + 1];
          const t = Math.max(0, Math.min(1, ((f.x - l.points[i]) * dx + (f.z - l.points[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
          const d = Math.hypot(f.x - l.points[i] - dx * t, f.z - l.points[i + 1] - dz * t);
          assert.ok(d > 1.35 + f.r, `${s.name} ${s.side}: ${d.toFixed(2)} m from a lane's middle`);
        }
  }
  assert.ok(n > 25, `${n} stops`);
  assert.ok(FROM_LANE > 2.6);
});

// (seed 2: a bus two lanes from the way on, both outer lanes ending in the left turn at Flamingo, stayed where it was and turned off)
for (const [name, x, z, want, seed = 7] of [['Bellagio', -26, 450, ['Bellagio', 'Paris', 'Planet Hollywood']], ['Bellagio, other cars,', -26, 450, ['Bellagio', 'Paris', 'Planet Hollywood'], 2], ['Venetian', 60, -700, ['Venetian', 'Treasure Island', 'Caesars Palace']]])
  test(`the buses at ${name} serve their stops and stay on the Boulevard`, () => {
    const sim = makeSim(netRound(x, z, 900), { seed, cap: 424, buses: 4, stops: STOPS, radius: 420 });
    sim.busy = 1;
    sim.fill(x, z, 100);
    const served = new Set();
    let off = 0;
    let on = 0;
    let open = 0;
    const r = drive(sim, x, z, 600, () => {
      for (let c = sim.bus0; c < sim.cap; c++) {
        const g = sim.segOf(c);
        if (!g) continue;
        on++;
        if (!g.link && !g.lane?.main) off++;
        if (sim.atStop[c] >= 0) {
          served.add(STOPS[sim.atStop[c]].name);
          if (sim.v[c] > 0.3) open++;
        }
      }
    });
    for (const w of want) assert.ok(served.has(w), `${w} is served (${[...served].join(', ')})`);
    assert.equal(off, 0, 'steps off the Boulevard');
    assert.equal(open, 0, 'steps driving with the doors open');
    assert.deepEqual(r.reds, [], 'red lights run');
    assert.ok(on > 600 * 30 * 2.5, 'buses are about all the time');
  });

// a bus used to drive past where the curb lane only turns off (Excalibur); where a
// junction leaves no room beside it (the Welcome sign), and where it came along in the third lane: 55 of 277 on these stretches. One in twenty or so still
// does, three or four lanes off in thick traffic; which one is chance, so it is counted over several runs.
test('hardly a bus drives past a stop on its way', () => {
  for (const [x, z] of [[-26, 1650], [-10, 3660]]) {
   let all = 0;
   const past = [];
   for (const seed of [1, 2, 3, 4]) {
    const sim = makeSim(netRound(x, z, 900), { seed, cap: 427, buses: 4, hire: 3, stops: STOPS, radius: 420 });
    sim.busy = 1;
    sim.fill(x, z, 100);
    const p = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
    const near = new Map();
    let served = 0;
    const missed = [];
    drive(sim, x, z, 300, () => {
      for (let c = sim.bus0; c < sim.cap; c++) {
        if (!sim.segOf(c)) {
          for (const k of near.keys()) if (k.startsWith(`${c}:`)) near.delete(k);
          continue;
        }
        sim.pose(c, 0, p);
        const dx = Math.sin(p.yaw);
        const dz = Math.cos(p.yaw);
        STOPS.forEach((q, i) => {
          const on = (q.x - p.x) * dx + (q.z - p.z) * dz;
          if (q.side * dz > -0.3 || Math.abs(on) > 60 || Math.abs((q.x - p.x) * dz - (q.z - p.z) * dx) > 25) return;
          const k = `${c}:${i}`;
          // (one that comes onto the road beside a stop, lanes away from it, is let off)
          if (on > 50 && !near.has(k)) near.set(k, 0);
          if (sim.atStop[c] === i && near.get(k) === 0) near.set(k, ++served);
          if (on < -28 && near.get(k) === 0) near.set(k, missed.push(q.name));
        });
      }
    });
    assert.ok(served >= 4, `${served} served at ${x}, ${z}`);
    all += served;
    past.push(...missed);
   }
   assert.ok(past.length <= (all + past.length) * 0.1, `at ${x}, ${z}: past ${past.join(', ')}, ${all} served`);
  }
});
