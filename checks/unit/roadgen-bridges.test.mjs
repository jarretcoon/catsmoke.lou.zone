// S0 roadgen fix: a bridge is a deck only where something passes beneath it. OpenStreetMap tags every crossing of a flood channel or a wash as
// bridge=yes layer=1; lifted to an overpass of 6.53 m, a 15 m service bridge east of East Dewey Drive lifted the road to it by 6 m. Synthetic cases are
// exact; the Dewey bridge and the West Russell Road overpasses (also 15 m pieces, but over the I-215 ramps) are also read from the committed chunks.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { C, buildNet, heightsOf, primOf } from '../../src/world/roadGen.ts';
import { ROOT, synth, way } from './lib/roadgen-lib.mjs';

const DECK = C.DECK_PER_LAYER_M;
const top = (net, id) => Math.max(...heightsOf(net, net.byId.get(id)));
const L1 = { bridge: 'yes', layer: '1' };

/** An approach road, a bridge of `span` metres on it at layer 1, a road beyond; `under` adds a road along x that passes beneath the bridge. */
function scene(span, { under = true } = {}) {
  const near = way(1, [[0, -300], [0, 0]], { name: 'Approach' }, 'secondary', 'road', [10, 11]);
  const bridge = way(2, [[0, 0], [0, span]], L1, 'secondary', 'road', [11, 12]);
  const far = way(3, [[0, span], [0, span + 300]], { name: 'Approach' }, 'secondary', 'road', [12, 13]);
  const ways = [near, bridge, far];
  if (under) ways.push(way(4, [[-100, span / 2], [100, span / 2]], { name: 'Under Rd' }, 'secondary', 'road', [20, 21]));
  return ways;
}

test('W1 a bridge over a road is a deck at 6.53 m, whatever its length, and the approaches climb to it', () => {
  for (const span of [15, 40, 90]) {
    const net = buildNet(scene(span), []);
    assert.equal(net.atGrade.size, 0, `${span} m`);
    assert.ok(Math.abs(top(net, 2) - DECK) < 1e-9, `${span} m deck`);
    assert.ok(top(net, 1) > 0 && top(net, 3) > 0, 'the approaches climb');
  }
});

test('W2 a bridge that clears nothing is a plain road at grade: no deck, no lift in the roads that lead to it, no parapet or piers', () => {
  const ways = scene(15, { under: false });
  const net = buildNet(ways, []);
  assert.deepEqual([...net.atGrade], [2]);
  for (const id of [1, 2, 3]) assert.equal(top(net, id), 0, `way ${id}`);
  const d = synth(ways);
  const e = d.entities.find((x) => x.way === 2);
  assert.equal(e.deck, false);
  assert.equal(e.prim, 'P10', 'a secondary road, not the P3 overpass');
  assert.equal(primOf(net.byId.get(2), net), 'P10');
  assert.ok(d.colliders.every((c) => !(c.part.startsWith('way/2') && c.kind === 'deck')), 'no deck collider');
  assert.equal(ways[1].tags.bridge, 'yes', 'the input ways are not touched: the net holds its own copy');
});

test('W3 a viaduct is judged whole: one way of it crosses a road, the next crosses nothing, and both stay decks', () => {
  const a = way(2, [[0, 0], [0, 30]], L1, 'secondary', 'road', [11, 12]);
  const b = way(5, [[0, 30], [0, 60]], L1, 'secondary', 'road', [12, 14]);
  const ways = [way(1, [[0, -300], [0, 0]], {}, 'secondary', 'road', [10, 11]), a, b, way(6, [[0, 60], [0, 360]], {}, 'secondary', 'road', [14, 15]), way(4, [[-100, 15], [100, 15]], {}, 'secondary', 'road', [20, 21])];
  const net = buildNet(ways, []);
  assert.equal(net.atGrade.size, 0);
  assert.ok(Math.abs(top(net, 2) - DECK) < 1e-9 && Math.abs(top(net, 5) - DECK) < 1e-9);
  // Without the road beneath, the same two ways (60 m of bridge in all) are both at grade.
  const bare = buildNet(ways.slice(0, 4), []);
  assert.deepEqual([...bare.atGrade].sort((x, y) => x - y), [2, 5]);
});

test('W4 a long structure with nothing mapped beneath keeps its deck: it is a viaduct whose cross street is out of the chunks, not a channel', () => {
  const net = buildNet(scene(100, { under: false }), []);
  assert.equal(net.atGrade.size, 0);
  assert.ok(Math.abs(top(net, 2) - DECK) < 1e-9);
  const edge = buildNet(scene(C.LOW_BRIDGE_MAX_M, { under: false }), []);
  assert.equal(edge.atGrade.size, 1, 'exactly the limit is still short');
});

test('W5 what is beneath must be lower: a bridge over a bridge of the same layer, or over a way that shares a node, clears nothing', () => {
  // The crossing way is itself a layer-1 bridge: it does not pass under the first.
  const same = scene(15, { under: false });
  same.push(way(4, [[-20, 7.5], [20, 7.5]], L1, 'secondary', 'road', [20, 21]));
  assert.deepEqual([...buildNet(same, []).atGrade].sort((x, y) => x - y), [2, 4]);
  // A layer-2 bridge over a layer-1 bridge does clear it.
  const stacked = scene(15, { under: false }).map((w) => (w.id === 2 ? { ...w, tags: { bridge: 'yes', layer: '2' } } : w));
  stacked.push(way(4, [[-100, 7.5], [100, 7.5]], L1, 'secondary', 'road', [20, 21]));
  assert.ok(!buildNet(stacked, []).atGrade.has(2));
  // A road that meets the bridge at a node (a junction at the end of it) is not beneath it.
  const meets = scene(15, { under: false });
  meets.push(way(4, [[-100, 0], [0, 0]], {}, 'secondary', 'road', [20, 11]));
  assert.ok(buildNet(meets, []).atGrade.has(2));
});

test('W6 the order of the ways makes no difference, and rail over nothing is at grade too', () => {
  const ways = scene(15, { under: false });
  const a = buildNet(ways, []);
  const b = buildNet([...ways].reverse(), []);
  assert.deepEqual([...a.atGrade], [...b.atGrade]);
  for (const id of [1, 2, 3]) assert.deepEqual(heightsOf(a, a.byId.get(id)), heightsOf(b, b.byId.get(id)));
  const rail = [way(1, [[0, -300], [0, 0]], {}, 'rail', 'rail', [10, 11]), way(2, [[0, 0], [0, 20]], L1, 'rail', 'rail', [11, 12]), way(3, [[0, 20], [0, 320]], {}, 'rail', 'rail', [12, 13])];
  const nr = buildNet(rail, []);
  assert.ok(nr.atGrade.has(2));
  for (const id of [1, 2, 3]) assert.equal(top(nr, id), 0);
});

test('W7 the committed chunks: the Dewey bridge (529712068, over the Dewey drain) is at grade and so is the road to it; the 15 m Russell Road pieces over the I-215 ramps are still decks', () => {
  const dir = path.join(ROOT, 'data', 'osm', 'chunks', 'south');
  const ways = new Map();
  for (const f of ['e+00_n+00.json', 'e-01_n+00.json']) for (const w of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).ways) ways.set(w.id, w);
  const net = buildNet([...ways.values()], []);
  for (const id of [529712068, 529712067, 529712061, 14309086]) assert.equal(top(net, id), 0, `way ${id}`);
  assert.ok(net.atGrade.has(529712068));
  for (const id of [1246946617, 1246946622, 1246946624, 1557516790]) {
    assert.ok(!net.atGrade.has(id), `West Russell Road ${id} stays a bridge`);
    assert.ok(Math.abs(top(net, id) - DECK) < 1e-9, `West Russell Road ${id} is a deck`);
  }
});
