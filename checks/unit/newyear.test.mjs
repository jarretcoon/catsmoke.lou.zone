// New Year's Eve: when it is (src/realMap/newYearClock.ts), what goes up (newYearShow.ts), how the stars fly (world/fireworks.ts), and the closed Boulevard (streetParty.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import { CLOSED_Z, newYear, partyStreet, sinceMidnight, stripClosed, vegasClock } from '../../src/realMap/newYearClock.ts';
import { COLORS, fullShow, riseTime, SHAPES, shortShow, SITES, bestView } from '../../src/realMap/newYearShow.ts';
import { closeBoulevard, partyGates } from '../../src/realMap/streetParty.ts';
import { shapeTable, SLOTS, STARS } from '../../src/world/fireworks.ts';
import { createLaneNet } from '../../src/streaming/laneGraph.ts';
import { drive, makeSim } from './lib/traffic-run.mjs';
import { graphOf, trafficTiles } from './lib/traffic-tiles.mjs';

/** This moment on the wall in Las Vegas in winter (UTC-8). */
const vegas = (y, m, d, h, min = 0, s = 0) => Date.UTC(y, m - 1, d, h + 8, min, s);

test('midnight is midnight in Las Vegas, wherever he plays', () => {
  assert.deepEqual(vegasClock(vegas(2026, 12, 31, 23, 59, 50)), { y: 2026, m: 12, d: 31, s: 86390 });
  assert.equal(sinceMidnight(vegas(2026, 12, 31, 23, 59, 50)), -10);
  assert.equal(sinceMidnight(vegas(2027, 1, 1, 0, 0, 0)), 0);
  assert.equal(sinceMidnight(vegas(2027, 1, 1, 0, 8, 0)), 480);
  assert.equal(sinceMidnight(vegas(2026, 12, 30, 23, 59, 50)), null);
  assert.equal(sinceMidnight(vegas(2027, 7, 4, 0)), null);
  assert.equal(newYear(vegas(2026, 12, 31, 20)), 2027);
  assert.equal(newYear(vegas(2027, 1, 1, 0, 1)), 2027);
});

test('the Boulevard is closed from half past five until two, that night only', () => {
  assert.equal(stripClosed(vegas(2026, 12, 31, 17, 29)), false);
  assert.equal(stripClosed(vegas(2026, 12, 31, 17, 30)), true);
  assert.equal(stripClosed(vegas(2027, 1, 1, 1, 59)), true);
  assert.equal(stripClosed(vegas(2027, 1, 1, 2, 0)), false);
  assert.equal(stripClosed(vegas(2026, 12, 28, 23)), false);
  assert.equal(partyStreet('?map=real', vegas(2026, 12, 28, 23)), false);
  assert.equal(partyStreet('?map=real&party=on', vegas(2026, 12, 28, 23)), true);
  assert.equal(partyStreet('?map=real', vegas(2026, 12, 31, 20)), true);
  assert.equal(partyStreet('?map=real&party=off', vegas(2026, 12, 31, 20)), false);
});

for (const [name, show] of [['the real show', fullShow(2027)], ['the one from his phone', shortShow(5)]]) {
  test(`${name}: every roof takes part, never more shells than there is room for, and nothing burns after it`, () => {
    if (name === 'the real show') assert.equal(show.secs, 480, 'eight minutes');
    else assert.ok(show.secs > 60 && show.secs < 150, `${show.secs} s`);
    for (let i = 0; i < SITES.length; i++) assert.ok(show.shells.filter((s) => s.site === i).length > 50, `${SITES[i].name} sends too few`);
    let last = -1;
    for (const s of show.shells) {
      assert.ok(s.t >= last, 'in order');
      last = s.t;
      assert.ok(s.t >= 0 && s.t < show.secs, `one leaves at ${s.t}`);
      assert.ok(SHAPES.includes(s.shape) && s.a in COLORS && s.b in COLORS && s.r > 0 && s.up > 40 && s.up < 260);
    }
    for (let t = 0; t < show.secs + 8; t += 0.2) {
      const up = show.shells.filter((s) => t >= s.t && t < s.t + riseTime(s.up) + s.life + 0.3).length;
      assert.ok(up <= SLOTS, `${up} at once at ${t.toFixed(1)} s`);
      if (t > 4 && t < show.secs - 1) assert.ok(up > 0, `the sky is empty at ${t.toFixed(1)} s`);
    }
  });
}

test('the three shapes that were new that year, the sevens and the cat are in it', () => {
  const used = new Set(fullShow(2027).shells.map((s) => s.shape));
  for (const s of SHAPES) assert.ok(used.has(s), `no ${s}`);
});

test('every shape has all its stars, about as wide as it says, and the flat ones face him', () => {
  const t = shapeTable();
  for (const s of SHAPES) {
    assert.equal(t[s].length, STARS, s);
    const far = Math.max(...t[s].map(([x, y, z, w]) => Math.hypot(x, y, z) * w));
    assert.ok(t[s].flat().every(Number.isFinite) && far > 0.8 && far < 1.45, `${s}: ${far.toFixed(2)}`);
  }
  for (const s of ['seven', 'cat', 'heart']) assert.ok(t[s].every((v) => v[2] === 0), `${s} is flat`);
  const seven = t.seven;
  assert.ok(Math.max(...seven.filter((v) => v[1] < -0.6).map((v) => v[0])) < 0.2 && Math.max(...seven.filter((v) => v[1] > 0.6).map((v) => v[0])) > 0.5, 'its foot is at the left and its bar runs to the right: not mirrored');
});

test('the closed lanes take no cars and are walked instead; the ones past Sahara, the cross streets and the ways through a junction are left alone', () => {
  const seg = (id, main, z0, z1, o = {}) => ({ id, lane: main === null ? null : { main }, link: false, inner: false, closed: false, width: 3.3, len: Math.abs(z1 - z0), pts: new Float64Array([5, z0, 5, z1]), cum: new Float64Array([0, Math.abs(z1 - z0)]), ys: new Float64Array([0.02, 0.02]), ...o });
  const segs = [seg('a', true, 900, 800), seg('b', true, -3100, -3200), seg('c', false, 900, 800), seg('d', true, 800, 790, { link: true }), seg('e', true, 780, 772), seg('f', true, CLOSED_Z[1] + 40, CLOSED_Z[1] - 40)];
  const walks = closeBoulevard({ segs });
  assert.deepEqual(segs.filter((s) => s.closed).map((s) => s.id), ['a', 'e']);
  assert.equal(walks.length, 1);
  assert.deepEqual([...walks[0].points], [5, 897, 5, 803], 'clear of the crossings');
  assert.deepEqual(closeBoulevard(undefined), []);
});

test('barriers stand across each lane where the closed stretch ends, and nowhere along it', () => {
  const seg = (x, z0, z1) => ({ id: `${x}/${z0}`, lane: { main: true }, link: false, inner: false, closed: false, width: 3.3, len: Math.abs(z1 - z0), pts: new Float64Array([x, z0, x, z1]), cum: new Float64Array([0, Math.abs(z1 - z0)]), ys: new Float64Array([0, 0]) });
  const S = CLOSED_Z[1], N = CLOSED_Z[0];
  const traffic = { segs: [seg(0, S - 300, S - 90), seg(0, S - 85, S - 4), seg(4, S - 300, S - 6), seg(8, S - 10, S - 280), seg(1300, N + 200, N + 12), seg(1304, N + 15, N + 210)] };
  closeBoulevard(traffic);
  const gates = partyGates(traffic);
  assert.equal(gates.length, 5);
  for (const g of gates) assert.ok(g.dz > 0 ? S - g.z < 13 : g.z - N < 18, `one at ${g.x}, ${g.z}`);
});

// (at both ends, where cars come up to the barriers, and at a crossing in the middle, where the cross street goes on)
for (const [name, x, z] of [['Russell Road', -10, CLOSED_Z[1]], ['Sahara Avenue', 1290, CLOSED_Z[0]], ['Flamingo Road', 5, 0]]) {
  test(`on the closed night no car goes into the street or through a barrier, and the rest go on driving: ${name}`, () => {
    const net = createLaneNet(), gates = [];
    for (const t of trafficTiles()) {
      if (t.box[0] > x + 450 || t.box[2] < x - 450 || t.box[1] > z + 450 || t.box[3] < z - 450) continue;
      const g = graphOf(t);
      closeBoulevard(g);
      gates.push(...partyGates(g));
      net.add(g);
    }
    const near = gates.filter((g) => Math.abs(g.z - z) < 200);
    if (name !== 'Flamingo Road') assert.ok(near.length >= 4, `${near.length} barriers`);
    const shut = new Set(), through = new Set();
    const p = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
    const run = drive(makeSim(net), x, z, 120, (t, sim) => {
      if (Math.round(t * 30) % 6) return;
      for (let c = 0; c < sim.cap; c++) {
        const s = sim.segOf(c);
        if (!s) continue;
        if (s.closed) shut.add(s.id);
        sim.pose(c, 0, p);
        for (const g of near) {
          const dx = p.x - g.x, dz = p.z - g.z;
          if (Math.abs(dx * g.dx + dz * g.dz) < 0.6 && Math.abs(dx * g.dz - dz * g.dx) < g.width / 2) through.add(`${s.id} at ${g.x.toFixed(0)}, ${g.z.toFixed(0)}`);
        }
      }
    });
    assert.deepEqual([...shut], [], 'cars in the closed lanes');
    assert.deepEqual([...through], [], 'cars in a barrier');
    assert.ok(run.cars > 30 && run.speed > 3, `${run.cars} cars at ${run.speed.toFixed(1)} m/s`);
    assert.ok(run.longest < 110, `one stood for ${run.longest.toFixed(0)} s`);
  });
}

test('wherever he stands on the Strip or downtown the view turns to where the show is, and not out over its top', () => {
  const across = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (const [name, x, z, least] of [['Bellagio', 3, 350, 4], ['Cosmopolitan', 0, 605, 4], ['LINQ', -39, -325, 3], ['MGM', -52, 1422, 4], ['Wynn', 383, -1363, 3], ['Welcome sign', -7, 3664, 5], ['Fremont', 2800, -6078, 1]]) {
    const v = bestView(x, 2, z);
    assert.ok(Math.abs(Math.hypot(v.x, v.z) - 1) < 1e-9, name);
    assert.ok(v.up > 0.05 && v.up <= 0.42, `${name}: ${v.up.toFixed(2)} up`);
    const near = SITES.filter((s) => Math.hypot(s.x - x, s.z - z) < 4700);
    const seen = near.filter((s) => across(Math.atan2(s.x - x, s.z - z), Math.atan2(v.x, v.z)) < 0.7);
    assert.ok(seen.length >= least, `${name}: ${seen.map((s) => s.id).join(' ') || 'none'} in the picture`);
  }
  assert.equal(bestView(9000, 2, 14000), null, 'far out in the valley there is nothing to turn to');
});
