// Las Vegas Boulevard sat 29 ft under the ground at Mandalay Bay Road, where the true-size map's floor hid it: the slope down to the resort's
// service tunnels, 220 m away, spread into every road joined to them (and Aria Place's tunnel did the same further north). Those now lower
// only themselves.
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildNet, heightsOf } from '../../src/world/roadgen/network.ts';

let id = 1;
const way = (cls, nodes, pts, tags = {}) => ({ id: id++, k: 'road', cls, nodes, pts, tags });

test('a service tunnel does not pull the roads that lead to it into the ground', () => {
  const boulevard = way('primary', [1, 2, 3], [[0, -100], [0, 0], [0, 100]]);
  const drive = way('service', [2, 4], [[0, 0], [60, 0]]);
  const tunnel = way('service', [4, 5], [[60, 0], [120, 0]], { tunnel: 'yes', layer: '-2' });
  const net = buildNet([boulevard, drive, tunnel], []);
  assert.deepEqual(heightsOf(net, boulevard), [0, 0, 0]);
  assert.deepEqual(heightsOf(net, drive), [0, 0]);
  assert.ok(heightsOf(net, tunnel).every((y) => y < -10), 'the tunnel itself is still underground');
});

test('a resort road\'s own tunnel does not either', () => {
  const boulevard = way('primary', [31, 32], [[0, 0], [0, 100]]);
  const tunnel = way('unclassified', [31, 33], [[0, 0], [-90, 0]], { tunnel: 'yes' });
  assert.deepEqual(heightsOf(buildNet([boulevard, tunnel], []), boulevard), [0, 0]);
});

test('a road tunnel still lowers its approaches and the roads joined to them', () => {
  const tunnel = way('secondary', [11, 12], [[0, 0], [80, 0]], { tunnel: 'yes' });
  const approach = way('secondary', [12, 13], [[80, 0], [140, 0]]);
  const side = way('service', [13, 14], [[140, 0], [140, 20]]);
  const net = buildNet([tunnel, approach, side], []);
  assert.ok(Math.min(...heightsOf(net, approach)) < -3, `${heightsOf(net, approach)}`);
  assert.ok(heightsOf(net, side)[0] < -1, `${heightsOf(net, side)}`);
});
