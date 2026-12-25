// The roads that leave the ground are roads: whoever drives up one stands on it, its edges stop him, and nothing that holds it up is in the lanes below
// (src/world/roadgen/raised.ts draws and lists them, src/world/raisedRoads.ts answers for them). Synthetic cases are exact; R5 and R6 take every lane of
// the real map.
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
for (const t of [...stripTiles(2300), ...ROAD_TILES]) {
  const input = { id: t.id, sets: [{ id: 'south', chunks: localChunks(t, chunks) }], cut: [t.x0, t.z0, t.x1, t.z1], ground: { y: () => 0 } };
  const p = pathsOf(input);
  lanes.push(...p.lanes, ...p.gaps);
  const d = buildDistrict(input);
  real.add(d, [d.raised]);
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
