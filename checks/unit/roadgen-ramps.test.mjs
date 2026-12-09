// S0 roadgen fix: a stub ramp that ends mid-air at the side of a through road must not lift that road (East Dewey Drive, 12-09), and a real
// overpass approach must keep lifting what it always lifted. Synthetic cases are exact; the Dewey case is also read from the committed chunks.
// (Since the bridge rule, a bridge is only a deck where something passes beneath it: every scene here has a road under its deck. The 15 m bridge
// east of East Dewey Drive spans a flood channel, so in the committed chunks it is a plain road: R4 and roadgen-bridges.test.mjs.)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { C, buildNet, heightsOf } from '../../src/world/roadGen.ts';
import { ROOT, way } from './lib/roadgen-lib.mjs';

const DECK = C.DECK_PER_LAYER_M;
const top = (net, w) => Math.max(...heightsOf(net, w));

/** A drive along z = 0 (node 100 in the middle), a connector of `len` metres north from that node to a 15 m deck at layer 1, and a service road beyond the deck. */
function scene(len, { continues = false } = {}) {
  const drive = way(1, [[-200, 0], [-100, 0], [0, 0], [100, 0], [200, 0]], { name: 'East Dewey Drive' }, 'unclassified', 'road', [10, 11, 100, 13, 14]);
  const connector = way(2, [[0, 0], [0, len]], {}, 'service', 'road', [100, 101]);
  const bridge = way(3, [[0, len], [0, len + 15]], { bridge: 'yes', layer: '1' }, 'service', 'road', [101, 102]);
  const far = way(4, [[0, len + 15], [0, len + 15 + 283]], {}, 'service', 'road', [102, 103]);
  const under = way(6, [[-60, len + 7.5], [60, len + 7.5]], { name: 'Under Rd' }, 'service', 'road', [110, 111]); // what the deck clears
  const ways = [drive, connector, bridge, far, under];
  // A way that goes on from the foot of the connector (both end at node 100): the connector is then a link in a longer approach, not a stub.
  if (continues) ways.push(way(5, [[0, 0], [0, -150]], {}, 'service', 'road', [100, 105]));
  return { ways, drive, connector, bridge, far };
}

test('R1 a 9 m connector under a 6.5 m deck leaves the through road on the ground: the deck stays, the connector is unconnected, the far side still lands at 5 percent', () => {
  const s = scene(9);
  const net = buildNet(s.ways, []);
  assert.deepEqual([...net.flat], [2], 'only the stub connector is left on the ground');
  assert.equal(top(net, s.drive), 0, 'East Dewey Drive stays at ground level');
  assert.equal(top(net, s.connector), 0);
  assert.ok(Math.abs(top(net, s.bridge) - DECK) < 1e-9, 'the deck stays at its height');
  const far = heightsOf(net, s.far);
  assert.ok(Math.abs(far[0] - DECK) < 1e-9 && far[1] === 0, 'the road beyond the deck still comes down from it to the ground (283 m is more than the 131 m it needs)');
});

test('R2 a real approach is untouched: a connector that reaches the ground, one that is a little short, and one that goes on past the node', () => {
  // Long enough: 140 m at 5 percent comes down from 6.53 m (needs 131 m), so the node is on the ground and the drive does not move.
  const long = scene(140);
  const nl = buildNet(long.ways, []);
  assert.equal(nl.flat.size, 0);
  assert.equal(top(nl, long.drive), 0);
  const ramp = heightsOf(nl, long.connector);
  assert.ok(Math.abs(ramp[0]) < 1e-9 && Math.abs(ramp[1] - DECK) < 1e-9, 'the connector is a ramp: 0 at the drive, the deck height at the deck');
  // Short but not a stub (80 m covers most of the climb): the through road still takes the 2.5 m it always took.
  const part = scene(80);
  const np = buildNet(part.ways, []);
  assert.equal(np.flat.size, 0);
  assert.ok(top(np, part.drive) > 2 && top(np, part.drive) < 3, `a ramp a little short keeps its lift (${top(np, part.drive).toFixed(2)} m)`);
  // A 9 m connector that goes on past the node as another way is the first link of an approach, not a stub.
  const chain = scene(9, { continues: true });
  const nc = buildNet(chain.ways, []);
  assert.equal(nc.flat.size, 0, 'both ways end at the node: nothing is cut');
  assert.ok(top(nc, chain.connector) > 6);
});

test('R3 the rule is the same however the network is cut: ids and results do not depend on the order of the ways', () => {
  const s = scene(9);
  const a = buildNet(s.ways, []);
  const b = buildNet([...s.ways].reverse(), []);
  for (const w of s.ways) assert.deepEqual(heightsOf(a, w), heightsOf(b, w), `way ${w.id}`);
  assert.deepEqual([...a.flat], [...b.flat]);
});

test('R4 the committed chunks: East Dewey Drive (way 14309086) is level and so is everything round the 15 m bridge (529712068) over the Dewey drain: nothing is lifted', () => {
  const dir = path.join(ROOT, 'data', 'osm', 'chunks', 'south');
  const ways = new Map();
  for (const f of ['e+00_n+00.json', 'e-01_n+00.json']) for (const w of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).ways) ways.set(w.id, w);
  const net = buildNet([...ways.values()], []);
  const h = (id) => heightsOf(net, net.byId.get(id)); // the net holds the ways as it reads them (a bridge over nothing without its tags)
  assert.equal(Math.max(...h(14309086)), 0, 'East Dewey Drive');
  for (const id of [529712061, 529712068, 529712067]) assert.equal(Math.max(...h(id)), 0, `way ${id} is on the ground`);
  assert.ok(net.atGrade.has(529712068), 'the bridge clears nothing: it is a plain road');
  assert.equal(net.flat.size, 0, 'no stub is left to cut: the ramp rule has nothing to do here');
});
