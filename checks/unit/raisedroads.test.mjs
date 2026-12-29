// The roads that leave the ground are roads: whoever drives up one stands on it, its edges stop him, and nothing that holds it up is in the lanes below
// (src/world/roadgen/raised.ts draws and lists them, src/world/raisedRoads.ts answers for them). Synthetic cases are exact; R5 to R7 take every lane and
// every side of the real map.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { C } from '../../src/world/roadGen.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { buildDistrict } from '../../src/world/roadgen/build.ts';
import { RaisedRoads, raisedRoads } from '../../src/world/raisedRoads.ts';
import { playerGround } from '../../src/world/standOn.ts';
import { oneOwner, localChunks, stripTiles } from '../../src/districts/stripTiles.ts';
import { ROAD_TILES } from '../../src/districts/downtownPlan.ts';
import { ROOT, chunkOf, synth, way } from './lib/roadgen-lib.mjs';

const DECK = C.DECK_PER_LAYER_M;
const bridge = { bridge: 'yes', layer: '1' };
/** A road along z that climbs to a bridge of 60 m over a road along x, and comes down again. */
const crossing = () => [
  way(1, [[0, -300], [0, 0]], {}, 'secondary', 'road', [10, 11]),
  way(2, [[0, 0], [0, 60]], bridge, 'secondary', 'road', [11, 12]),
  way(3, [[0, 60], [0, 360]], {}, 'secondary', 'road', [12, 13]),
  way(4, [[-200, 30], [200, 30]], {}, 'secondary', 'road', [20, 21]),
];
const answer = (d) => {
  const r = new RaisedRoads();
  r.add(d, [d.raised]);
  return r;
};
const out = { x: 0, z: 0 };

test('R1 the climb and the bridge carry him; under the bridge he stays on the ground', () => {
  const r = answer(synth(crossing()));
  assert.ok(Math.abs(r.floor(0, 30, 20) - DECK) < 1e-6, 'on the bridge');
  let last = 0;
  for (let z = -299; z <= 0; z += 1) {
    const y = Math.max(0, r.floor(0, z, last + 0.85));
    assert.ok(y >= last - 1e-6 && y - last < 0.2, `one step up the climb at ${z}: ${last} to ${y}`);
    last = y;
  }
  assert.ok(Math.abs(last - DECK) < 0.05, `at the top: ${last}`);
  assert.equal(r.floor(0, 30, 0.85), -Infinity, 'from below the bridge is no floor');
});

test('R2 the edges of the bridge and of the climb stop a car, from both sides, and the middle does not', () => {
  const r = answer(synth(crossing()));
  let edge = 0;
  while (r.floor(edge, 30, 20) > 0) edge += 0.05;
  assert.ok(r.push(edge - 0.5, 30, DECK + 0.6, DECK + 1.4, 0.95, out) && out.x < 0, 'on the bridge: back in');
  assert.ok(!r.push(0, 30, DECK + 0.6, DECK + 1.4, 0.95, out), 'its middle is free');
  const y = r.floor(0, -40, 20);
  let side = 0;
  while (r.floor(side, -40, 20) > 0) side += 0.05;
  assert.ok(r.push(side - 0.5, -40, y + 0.6, y + 1.4, 0.95, out) && out.x < 0, 'on the climb: back in');
  assert.ok(r.push(side + 0.5, -40, 0.6, 1.4, 0.95, out) && out.x > 0, 'beside it on the ground: back out');
});

test('R2b a raised freeway whose two sides lie side by side has one wall between them, and a ramp that joins it has none', () => {
  // (each side is 3 lanes and its shoulders wide: this far apart their inner shoulders touch)
  const lanes = { oneway: 'yes', lanes: '3' }, apart = 3 * C.LANE_M + 2 * C.SHOULDER_IN_M - 0.3;
  const sides = (ramp) => [
    way(1, [[0, 400], [0, 0]], { ...lanes, ...bridge }, 'motorway', 'road', [10, 11]),
    way(2, [[-apart, 0], [-apart, 400]], { ...lanes, ...bridge, ...(ramp ? { oneway: 'yes' } : {}) }, ramp ? 'motorway_link' : 'motorway', 'road', [20, 21]),
  ];
  const walls = (d) => {
    let along = 0;
    const w = d.raised.walls;
    for (let i = 0; i < w.length; i += 9) if (w[i + 4] > 0.1 && Math.abs((w[i] + w[i + 2]) / 2 + apart / 2) < 1 && w[i + 5] > 1) along += Math.abs(w[i + 3] - w[i + 1]);
    return along;
  };
  const both = walls(synth(sides(false)));
  assert.ok(both > 380 && both < 420, `${both.toFixed(0)} m of wall between the two sides of 400 m`);
  assert.ok(walls(synth(sides(true))) < 1, 'none before a ramp');
});

test('R3 what holds the bridge up is out of the lanes below', () => {
  const d = synth(crossing());
  const r = answer(d);
  assert.ok(d.entities.some((e) => e.kind === 'pier') && d.entities.some((e) => e.kind === 'abutment'));
  const p = pathsOf({ id: 'x', sets: [{ id: 's', chunks: [chunkOf(crossing())] }], ground: { y: () => 0 } });
  const below = p.lanes.filter((l) => l.id.includes('way/4'));
  assert.ok(below.length);
  for (const l of below) for (let x = -190; x <= 190; x += 0.5) assert.ok(!r.push(x, l.points[1], 0.6, 1.4, 0.95, out), `${l.id} at ${x}`);
});

test('R4 a road that is taken away is gone, and away from any the ground is what it was', () => {
  const d = synth(crossing());
  const before = playerGround(0, 30, 20);
  raisedRoads.add(d, [d.raised]);
  assert.ok(Math.abs(playerGround(0, 30, 20)(0, 30) - DECK) < 1e-6);
  assert.equal(playerGround(0, 30, 0.6)(0, 30), 0, 'under the bridge');
  assert.equal(playerGround(900, 900, 20), before);
  raisedRoads.drop(d);
  assert.equal(playerGround(0, 30, 20), before);
});

const read = (d) => {
  const dir = path.join(ROOT, 'data/osm/chunks', d);
  return fs.readdirSync(dir).filter((f) => /^e.*json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f))));
};
const chunks = oneOwner(oneOwner(oneOwner(read('south'), read('strip')), read('strat')), read('downtown'));
const real = new RaisedRoads();
const lanes = [];
const built = [];
for (const t of [...stripTiles(2300), ...ROAD_TILES]) {
  const input = { id: t.id, sets: [{ id: 'south', chunks: localChunks(t, chunks) }], cut: [t.x0, t.z0, t.x1, t.z1], ground: { y: () => 0 } };
  const p = pathsOf(input);
  lanes.push(...p.lanes, ...p.gaps);
  const d = buildDistrict(input);
  real.add(d, [d.raised]);
  built.push(d);
}
/** Every two metres of every lane: where it is and how high. */
function* driven() {
  for (const l of lanes) {
    const q = l.points;
    for (let i = 2; i < q.length; i += 2) {
      const long = Math.hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1]);
      for (let s = 1; s < long; s += 2) {
        const f = s / long;
        const y = l.ys ? l.ys[i / 2 - 1] + (l.ys[i / 2] - l.ys[i / 2 - 1]) * f : l.y;
        if (y > -0.5) yield [l.id, q[i - 2] + (q[i] - q[i - 2]) * f, q[i - 1] + (q[i + 1] - q[i - 1]) * f, y];
      }
    }
  }
}

test('R5 every raised lane of the real map has its road under it', () => {
  let up = 0;
  for (const [id, x, z, y] of driven()) {
    if (y <= 0.3) continue;
    up++;
    const floor = real.floor(x, z, y + 0.6);
    assert.ok(Math.abs(floor - y) < 0.6, `${id} at ${x.toFixed(0)},${z.toFixed(0)}: the lane is at ${y.toFixed(2)}, the road at ${floor.toFixed(2)}`);
  }
  assert.ok(up > 50_000, `${up} places on raised lanes`);
});

test('R6 hardly a lane of the real map has a wall in it: under one place in a thousand, where two mapped roads overlap', () => {
  let all = 0;
  const hit = [];
  for (const [id, x, z, y] of driven()) {
    all++;
    if (real.push(x, z, y + 0.6, y + 1.4, 0.95, out)) hit.push(`${id} ${x.toFixed(0)},${z.toFixed(0)}`);
  }
  assert.ok(hit.length / all < 0.001, `${hit.length} of ${all}: ${hit.slice(0, 12).join('  ')}`);
});

test('R7 nobody walks into the side of a climb from the street, also where another road meets it at the top', () => {
  let all = 0;
  const open = [];
  for (const d of built) {
    for (const part of d.parts) {
      if (part.material !== 'wall' || !part.entity.endsWith('/side')) continue;
      const p = part.positions;
      // each piece of a side is four corners: foot and top at one end, top and foot at the other
      for (let i = 0; i + 11 < p.length; i += 12) {
        const long = Math.hypot(p[i + 9] - p[i], p[i + 11] - p[i + 2]);
        for (let s = 0.5; s < long; s++) {
          const f = s / long;
          const at = (a, b) => a + (b - a) * f;
          const [x, z, foot, top] = [at(p[i], p[i + 9]), at(p[i + 2], p[i + 11]), at(p[i + 1], p[i + 10]), at(p[i + 4], p[i + 7])];
          if (top - foot < 1.5) continue; // lower, and the road that meets it may be one step up
          all++;
          if (!real.push(d.origin.x + x, d.origin.z + z, foot + 0.56, foot + 0.65, 0.28, out)) open.push(`${part.id} ${(d.origin.x + x).toFixed(0)},${(d.origin.z + z).toFixed(0)}`);
        }
      }
    }
  }
  assert.ok(all > 5000, `${all} metres of side`);
  assert.equal(open.length, 0, `${open.length} of ${all} m: ${open.filter((_, i) => i % 40 === 0).slice(0, 10).join('  ')}`);
});
