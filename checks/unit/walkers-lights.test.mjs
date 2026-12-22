// Walkers and the traffic lights of the true-size Strip: whoever comes to a road with a light waits at the curb, goes over while its cars stand, and is
// across before they go. The walkers move by the same rule the crowd uses (streaming/walkCross.ts), next to the real traffic simulation.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { strollPose, walkerGroup, walkerHabit, walkerParams, walkerSlots } from '../../src/streaming/agents.ts';
import { HURRY, WAIT_M, WAIT_SPREAD_M, clearEnds, offCurb, walkCrossings, walkRate, walkRoads } from '../../src/streaming/walkCross.ts';
import { checkWalkways } from '../../src/streaming/paths.ts';
import { signalState } from '../../src/world/signalTime.ts';
import { drive, makeSim, netRound } from './lib/traffic-run.mjs';
import { trafficTiles, walksOf } from './lib/traffic-tiles.mjs';

const near = (w, x, z, r) => w.points.some((v, i) => i % 2 === 0 && Math.hypot(v - x, w.points[i + 1] - z) < r);

/** Everybody who walks within `r` of (x, z), and the roads they cross. */
function crowd(net, x, z, r) {
  const people = [];
  for (const t of trafficTiles()) {
    const g = net.tiles.get(t.id);
    if (!g || !t.id.startsWith('strip')) continue;
    const walks = checkWalkways(t.id, clearEnds(walksOf(t), g)).filter((w) => near(w, x, z, r));
    walkCrossings(walks, g).forEach((over, i) => {
      const w = walks[i];
      const roads = walkRoads(over);
      if (!over.length) return;
      for (let j = 0; j < walkerSlots(w); j++) {
        const group = walkerGroup(t.id, w, j, 0);
        const k = walkerParams(t.id, w, group.lead, 0);
        people.push({ w, over, roads, group, k, h: walkerHabit(t.id, w, group.lead, 0), stand: WAIT_M + ((group.lead * 0.37) % 1) * WAIT_SPREAD_M, waited: 0, rate: 1, was: null });
      }
    });
  }
  return people;
}

test('W1 the roads of a walk: lanes with room to stand between them are two roads, and the light is the straight lanes\'', () => {
  const lane = (at, turn, phase, lights = []) => ({ at, reach: 1.5, foot: { seg: { turn, phase, lights }, s: 10, half: 1.5, until: -1 } });
  const roads = walkRoads([lane(10, 0, 1), lane(13.5, 0, 1), lane(15, 1, 0), lane(24, 0, -1, [{ s: 6, phase: 1, stage: 0 }]), lane(40, 0, -1)]);
  assert.deepEqual(roads.map((r) => [r.from, r.to, r.phase, r.lanes.length]), [[8.5, 16.5, 1, 3], [22.5, 25.5, 1, 1], [38.5, 41.5, -1, 1]]);
  assert.equal(offCurb(roads, 12), 1);
  assert.equal(offCurb(roads, 19.5), 0);
});

test('W2 waits at the curb on red, goes when there is time to get over, hurries when caught, and heeds nothing where there is no light', () => {
  const roads = [{ from: 20, to: 34, phase: 0, lanes: [] }];
  const at = (s, dir, now) => walkRate(roads, s, dir, 1.3, 1.5, 60, now, signalState);
  // street 0 is green from 0 to 39 s, yellow to 42; street 1 has the other half
  assert.equal(at(10, 1, 5), 1, 'far from the curb');
  assert.equal(at(18.9, 1, 5), 0, 'the cars have their green');
  assert.equal(at(35.2, -1, 5), 0, 'from the other side, too');
  assert.equal(at(18.9, 1, 43), 1, 'the cars stand');
  assert.equal(at(18.9, 1, 85), 0, 'too late to get over');
  assert.equal(at(27, 1, 88), HURRY, 'caught in the road');
  assert.equal(at(27, 1, 50), 1);
  assert.equal(at(36, 1, 5), 1, 'over');
  assert.equal(walkRate([{ from: 20, to: 34, phase: -1, lanes: [] }], 18.9, 1, 1.3, 1.5, 60, 5, signalState), 1);
});

// (seed 11 at the LINQ: slow turners took the whole green of the lane beside them, three times over, and a car stood 233 s)
for (const [name, x, z, seed = 7, start = 0] of [['Harmon', 0, 700], ['the LINQ', 0, 380], ['Spring Mountain', 390, -1250], ['the LINQ with other cars', 0, 380, 11, 20]])
  test(`W3 five minutes of walkers at ${name}: nobody sets off on the cars' green or is still in the road when it comes, and the cars keep moving`, () => {
    const net = netRound(x, z, 500);
    const sim = makeSim(net, { seed });
    const people = crowd(net, x, z, 260);
    const lit = people.filter((p) => p.roads.some((r) => r.phase >= 0));
    assert.ok(lit.length > 3, `${lit.length} people have a light on their way`);
    sim.fill(x, z, start);
    let over = 0;
    let waits = 0;
    let longest = 0;
    const bad = [];
    const r = drive(sim, x, z, 300, () => {
      const now = sim.now;
      for (const p of people) {
        const at = strollPose(p.w, p.k, p.h, [], p.group, now - p.waited);
        const want = walkRate(p.roads, at.s, p.k.dir, p.k.pace * p.h.paceK, p.stand, p.w.length, now, signalState);
        p.rate += Math.max(-0.1, Math.min(0.1, want - p.rate));
        p.waited += (1 - p.rate) / 30;
        p.still = p.rate < 0.1 ? (p.still ?? 0) + 1 / 30 : 0;
        if (p.still > 1 && p.still < 1.04) waits++;
        longest = Math.max(longest, p.still);
        p.roads.forEach((road, i) => {
          const inside = at.s > road.from && at.s < road.to;
          const light = road.phase >= 0 ? signalState(road.phase, now) : 'r';
          const key = `${i}`;
          p.in ??= {};
          if (inside && p.in[key] === false && road.phase >= 0) {
            over++;
            if (light !== 'r' && now > 45) bad.push(`${p.w.id} set off on ${light} at ${now.toFixed(1)}`);
          }
          // whoever was there when the clock started may be caught by the first green
          if (inside && light === 'g' && now > 45 && Math.abs((p.last ?? at.s) - at.s) < 1) bad.push(`${p.w.id} in the road on green at ${now.toFixed(1)}`);
          p.in[key] = inside;
        });
        p.last = at.s;
        if (p.rate > 0.2) for (const c of p.over) if ((c.at - at.s) * p.k.dir < c.reach + 1.6 && (c.at - at.s) * p.k.dir > -c.reach) c.foot.until = now + 0.3;
      }
    });
    console.log(`    ${name}: ${people.length} people, ${lit.length} with a light, ${over} went over, ${waits} waits, longest ${longest.toFixed(0)} s; cars: longest ${r.longest.toFixed(0)} s, ${(r.still * 100).toFixed(0)}% stand, ${r.passed} over a line`);
    assert.deepEqual([...new Set(bad)].slice(0, 5), []);
    assert.ok(over > 5, 'nobody crossed');
    assert.ok(longest < 95, `somebody waited ${longest.toFixed(0)} s`);
    assert.ok(r.longest < 180, `a car stood ${r.longest.toFixed(0)} s`);
    assert.deepEqual(r.reds, []);
  });

test('W4 nobody comes or goes in a lane: the ends of a walk that lie in one are cut off, and a crossing in the middle stays', () => {
  for (const t of trafficTiles().filter((q) => q.id.startsWith('strip')).slice(0, 6)) {
    const g = netRound((t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2, 10).tiles.get(t.id);
    const walks = clearEnds(walksOf(t), g);
    walkCrossings(walks, g).forEach((over, i) => {
      const p = walks[i].points;
      let len = 0;
      for (let k = 2; k < p.length; k += 2) len += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]);
      for (const c of over) assert.ok(c.at - c.reach > -0.01 && c.at + c.reach < len + 0.01, `${t.id} ${walks[i].id}: a lane at ${c.at.toFixed(1)} of ${len.toFixed(1)} m`);
    });
  }
});
