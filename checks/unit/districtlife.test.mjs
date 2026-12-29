// Streaming PR 6b: the numbers behind the people and cars of a rebuilt district (src/world/lifeMath.ts) and the walkways and lanes the road generator
// derives from its own cross-sections (src/world/roadgen/paths.ts). The drawing itself (world/districtLife.ts) is looked at in the rebuild lab.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { checkLanes, checkWalkways } from '../../src/streaming/paths.ts';
import { carSlots, walkerSlots } from '../../src/streaming/agents.ts';
import { CLOSE_MAX, LOD_CLOSE, MIN_FADE, NEAR_MAX, STRIDE, bodyLod, busyOf, fadeLevel, lifeMode, walkStrength, yawMatrix } from '../../src/world/lifeMath.ts';
import { MIN_PATH_M, pathsOf } from '../../src/world/roadgen/paths.ts';
import { SIDEWALK_M } from '../../src/world/roadgen/consts.ts';
import { specsOf, buildNet, primOf } from '../../src/world/roadGen.ts';
import { FLAT, chunkOf, fixtureChunks, way } from './lib/roadgen-lib.mjs';

const close = (a, b, eps = 1e-5, msg = '') => assert.ok(Math.abs(a - b) <= eps, `${msg} ${a} vs ${b}`);

// ---------------------------------------------------------------- lifeMath

test('yawMatrix: the same 16 numbers as Matrix4.compose with a Y rotation and a uniform scale', () => {
  const out = new Float32Array(32);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  for (const [x, y, z, yaw, k] of [[1, 2, 3, 0, 1], [-40.5, 0.075, 5200.25, 2.4, 0.9], [7, -3, 9, -1.1, 0.35], [0, 0, 0, Math.PI, 1.04]]) {
    yawMatrix(out, 1, x, y, z, yaw, k);
    m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(k, k, k));
    for (let i = 0; i < 16; i++) close(out[16 + i], m.elements[i], 1e-5, `element ${i} of yaw ${yaw}`);
  }
  assert.equal(out[0], 0, 'instance 0 is not touched when instance 1 is written');
});

test('a person turned to the heading faces it: the body (+z) lands on (sin yaw, cos yaw)', () => {
  const out = new Float32Array(16);
  for (const yaw of [0, 0.7, 2, -2.5]) {
    yawMatrix(out, 0, 0, 0, 0, yaw, 1);
    const v = new THREE.Vector3(0, 0, 1).applyMatrix4(new THREE.Matrix4().fromArray(out));
    close(v.x, Math.sin(yaw));
    close(v.z, Math.cos(yaw));
  }
});

test('the crowd shader numbers are the crowd\'s: stride per metre, strength by pace, fade levels', () => {
  assert.equal(STRIDE, 3.6);
  close(walkStrength(1.0), 0.92);
  close(walkStrength(1.55), 1.096);
  assert.equal(fadeLevel(1), 0);
  assert.equal(fadeLevel(0.96), 0);
  assert.equal(fadeLevel(0.5), 5); // round(4.5) = 5 (the crowd's own rounding)
  assert.equal(fadeLevel(0.05), 1, 'never 0 for somebody still fading');
  assert.equal(fadeLevel(0.95), 8);
  assert.ok(MIN_FADE > 0 && MIN_FADE < 0.1);
});

test('bodyLod: close inside 7 m, near to 20 m while each body has room, mid to 55 m, far beyond', () => {
  assert.equal(bodyLod(6.9 * 6.9, 0, 0), LOD_CLOSE);
  assert.equal(bodyLod(7.1 * 7.1, 0, 0), 0);
  assert.equal(bodyLod(5 * 5, 0, CLOSE_MAX), 0, 'the close body is full: the next person that near gets the near one');
  assert.equal(bodyLod(19.9 * 19.9, 0, 0), 0);
  assert.equal(bodyLod(20.1 * 20.1, 0, 0), 1);
  assert.equal(bodyLod(54.9 * 54.9, 0, 0), 1);
  assert.equal(bodyLod(55.1 * 55.1, 0, 0), 2);
  assert.equal(bodyLod(12 * 12, NEAR_MAX, 0), 1, 'the near body is full: the next person in range gets the mid one');
  assert.equal(bodyLod(12 * 12, NEAR_MAX - 1, 0), 0);
  assert.equal(bodyLod(0, 0, 0), LOD_CLOSE);
});

test('busyOf and lifeMode: the graphics level fills the paths, the stress view fills every slot, ?life= picks the mode', () => {
  assert.equal(busyOf(0.4, 'on'), 0.4);
  assert.equal(busyOf(1, 'on'), 1);
  assert.equal(busyOf(7, 'on'), 1);
  assert.equal(busyOf(-1, 'on'), 0);
  assert.equal(busyOf(0.4, 'stress'), 1);
  assert.equal(lifeMode(''), 'on');
  assert.equal(lifeMode('?district=s1'), 'on');
  assert.equal(lifeMode('?district=s1&life=off'), 'off');
  assert.equal(lifeMode('?life=stress'), 'stress');
  assert.equal(lifeMode('?life=garbage'), 'on');
});

// ---------------------------------------------------------------- the paths of a road

const RESIDENTIAL = { name: 'Quiet Street', lanes: '2' };
const run = (ways, cut) => pathsOf({ sets: [{ id: 'synth', chunks: [chunkOf(ways)] }], ground: FLAT, cut });
const specOf = (w) => {
  const net = buildNet([w], []);
  return specsOf(net.ways[0], primOf(net.ways[0], net), net)[0];
};
const at = (flat, i) => [flat[i * 2], flat[i * 2 + 1]];

test('a two-way street gets one lane each way on the right of its travel, and a sidewalk on each side', () => {
  const w = way(1, [[0, 0], [200, 0]], RESIDENTIAL, 'residential');
  const s = specOf(w);
  const r = run([w]);
  const byId = Object.fromEntries([...r.lanes, ...r.walkways].map((p) => [p.id, p]));
  assert.deepEqual(Object.keys(byId).sort(), ['way/1/lane+0', 'way/1/lane-0', 'way/1/walk-left', 'way/1/walk-right']);
  const a = s.width / 2;
  const laneW = s.width / s.lanes;
  // east is +x and south is +z, so driving east the right hand is south (+z)
  const fwd = byId['way/1/lane+0'].points;
  assert.deepEqual([at(fwd, 0)[0] < at(fwd, 1)[0]], [true], 'the forward lane runs the way the road is drawn (west to east)');
  // left of travel is (dz, -dx) = north for east, so a lane at offset -(a - laneW/2) to the RIGHT is at z = +(a - laneW/2): south
  close(at(fwd, 0)[1], a - laneW / 2, 1e-3, 'z of the forward lane (south of the centre line)');
  const back = byId['way/1/lane-0'].points;
  assert.ok(at(back, 0)[0] > at(back, 1)[0], 'the other lane runs against it (east to west)');
  close(at(back, 0)[1], -at(fwd, 0)[1], 1e-3, 'mirror image across the centre line');
  // sidewalks: the band beyond the curb, in the middle of the band
  close(Math.abs(at(byId['way/1/walk-right'].points, 0)[1]), a + SIDEWALK_M / 2, 1e-3);
  close(Math.abs(at(byId['way/1/walk-left'].points, 0)[1]), a + SIDEWALK_M / 2, 1e-3);
  assert.equal(byId['way/1/walk-right'].kind, 'sidewalk');
  assert.ok(at(byId['way/1/walk-right'].points, 0)[1] * at(fwd, 0)[1] > 0, 'the right-hand sidewalk is on the same side as the forward lane');
});

test('a one-way street drives every lane the same way; a centre turn lane is nobody\'s', () => {
  const one = way(2, [[0, 0], [200, 0]], { oneway: 'yes', lanes: '3', name: 'One Way' }, 'secondary');
  const r1 = run([one]);
  assert.deepEqual(r1.lanes.map((l) => l.id), ['way/2/lane+0', 'way/2/lane+1', 'way/2/lane+2']);
  for (const l of r1.lanes) assert.ok(l.points[0] < l.points[2], `${l.id} runs west to east`);
  const zs = r1.lanes.map((l) => l.points[1]).sort((a, b) => a - b);
  close(zs[1] - zs[0], zs[2] - zs[1], 1e-3, 'lanes are evenly spread across the carriageway');
  const turn = way(3, [[0, 0], [200, 0]], { lanes: '3', 'lanes:both_ways': '1', name: 'Turn Lane Street' }, 'secondary');
  const r2 = run([turn]);
  assert.deepEqual(r2.lanes.map((l) => l.id).sort(), ['way/3/lane+0', 'way/3/lane-0'], 'one each way and the middle lane left out');
});

test('three lanes the map says no more about: one each way and the middle one for turns; as it says otherwise; a speed tag is read in mph or km/h; a tunnel has no path', () => {
  const three = run([way(14, [[0, 0], [200, 0]], { lanes: '3', name: 'Three Lane Street' }, 'secondary')]);
  assert.deepEqual(three.lanes.map((l) => l.id), ['way/14/lane+0', 'way/14/lane-0']);
  const uneven = run([way(18, [[0, 0], [200, 0]], { lanes: '3', 'lanes:forward': '2', 'lanes:backward': '1', name: 'Uneven Street' }, 'secondary')]);
  assert.deepEqual(uneven.lanes.map((l) => l.id), ['way/18/lane+0', 'way/18/lane+1', 'way/18/lane-0']);
  const mph = run([way(15, [[0, 0], [200, 0]], { lanes: '2', maxspeed: '35 mph', name: 'A' }, 'secondary')]).lanes[0];
  const kmh = run([way(16, [[0, 0], [200, 0]], { lanes: '2', maxspeed: '50', name: 'B' }, 'secondary')]).lanes[0];
  close(mph.speed, 35 * 0.44704, 0.01, 'mph');
  close(kmh.speed, 50 / 3.6, 0.01, 'km/h');
  const tunnel = run([way(17, [[0, 0], [200, 0]], { lanes: '2', tunnel: 'yes', name: 'Tunnel' }, 'secondary')]);
  assert.equal(tunnel.lanes.length + tunnel.walkways.length, 0, 'a tunnel is under the ground: nobody walks or drives on the ground above it');
});

test('the approaches to a bridge climb, so they have no path; the deck itself does; the median side of a divided road has no sidewalk', () => {
  const approach = [
    way(3, [[200, -200], [200, -64], [200, 64], [200, 200]], { name: 'Cross Street', lanes: '2', bridge: 'yes', layer: '1' }, 'secondary', 'road', [30, 31, 32, 33]),
    way(4, [[200, -500], [200, -200]], { name: 'Cross Street', lanes: '2' }, 'secondary', 'road', [34, 30]),
    way(5, [[200, 200], [200, 500]], { name: 'Cross Street', lanes: '2' }, 'secondary', 'road', [33, 35]),
  ];
  const r = run(approach);
  const of = (n) => [...r.lanes, ...r.walkways].filter((p) => p.id.startsWith(`way/${n}/`) || p.id.startsWith(`way/${n}@`));
  assert.ok(of(3).length > 0, 'the deck has paths');
  assert.equal(of(4).length + of(5).length, 0, 'the ramps up to it have none (a path has one height)');
  const pair = (apart) => [
    way(1, [[0, apart], [200, apart], [400, apart + 64]], { name: 'Pair Street', oneway: 'yes', lanes: '2' }, 'primary'),
    way(2, [[400, 64], [200, 0], [0, 0]], { name: 'Pair Street', oneway: 'yes', lanes: '2' }, 'primary'),
  ];
  const walks = (apart) => run(pair(apart)).walkways.map((w) => w.id);
  const ids = walks(18);
  assert.ok(ids.some((i) => i.startsWith('way/1') && i.endsWith('walk-right')), `the outer side of way 1 has a sidewalk: ${ids}`);
  assert.ok(!ids.some((i) => i.startsWith('way/1') && i.endsWith('walk-left')), 'its median side (toward way 2) has none: it is the planted median');
  assert.ok(walks(40).some((i) => i.startsWith('way/1') && i.endsWith('walk-left')), 'with a block of land between them they are two streets, each with both its sidewalks');
});

test('walking and driving are the same road as the one drawn: stubs, freeways\' sidewalks and rail are left out', () => {
  const stub = way(4, [[0, 0], [MIN_PATH_M - 2, 0]], RESIDENTIAL, 'residential');
  assert.equal(run([stub]).lanes.length, 0, 'a stub shorter than MIN_PATH_M has no path');
  const rail = way(5, [[0, 0], [200, 0]], { name: 'Union Pacific Railroad' }, 'rail', 'rail');
  const r = run([rail]);
  assert.equal(r.lanes.length + r.walkways.length, 0, 'rail has neither');
  const motorway = way(6, [[0, 0], [400, 0]], { oneway: 'yes', lanes: '3', name: 'I-15' }, 'motorway');
  const m = run([motorway]);
  assert.equal(m.walkways.length, 0, 'nobody walks on a freeway');
  assert.equal(m.lanes.length, 3);
  assert.ok(m.lanes[0].speed > 25, `freeway speed ${m.lanes[0].speed} m/s`);
  const svc = way(7, [[0, 0], [200, 0]], {}, 'service');
  assert.equal(run([svc]).walkways.length, 0, 'a service road has no sidewalk');
});

test('the district cut clips a way and gives each piece its own stable id; a bridge deck keeps its height and its ramps have no path', () => {
  const road = way(8, [[-300, 0], [300, 0]], RESIDENTIAL, 'residential');
  const r = run([road], [-100, -50, 100, 50]);
  for (const p of [...r.lanes, ...r.walkways]) for (let i = 0; i < p.points.length; i += 2) assert.ok(Math.abs(p.points[i]) <= 100.001 && Math.abs(p.points[i + 1]) <= 50, `${p.id} stays inside the cut`);
  assert.ok(r.lanes.every((l) => l.id.startsWith('way/8#')), 'a clipped piece is named by the node it starts at');
  const whole = run([road]);
  assert.deepEqual(whole.lanes.map((l) => l.id), ['way/8/lane+0', 'way/8/lane-0'], 'an unclipped way is named by its id alone');
  // overpass: the deck is level, its approaches climb
  const under = way(9, [[-200, 0], [200, 0]], RESIDENTIAL, 'residential');
  const over = way(10, [[0, -200], [0, -64], [0, 64], [0, 200]], { lanes: '2', bridge: 'yes', layer: '1', name: 'Overpass' }, 'secondary', 'road', [30, 31, 32, 33]);
  const o = run([under, over]);
  const deck = o.lanes.filter((l) => l.id.startsWith('way/10'));
  assert.ok(deck.length > 0, 'the deck has lanes');
  assert.ok(deck.every((l) => l.y > 4), `the deck is up in the air: ${deck.map((l) => l.y)}`);
  const ground = o.lanes.filter((l) => l.id.startsWith('way/9'));
  assert.ok(ground.every((l) => l.y === 0));
});

test('pathsOf is a pure function: the same chunks give the same paths, whatever order the ways come in, and every path passes the meta validators', () => {
  const ways = [
    way(9, [[0, 0], [200, 0]], RESIDENTIAL, 'residential'),
    way(10, [[0, 0], [0, 200]], { lanes: '4', name: 'Big Street', oneway: 'yes' }, 'primary'),
    way(100, [[0, 200], [150, 260], [260, 400]], { lanes: '2', name: 'Bent Street' }, 'secondary'),
  ];
  const a = run(ways);
  const b = run([...ways].reverse());
  assert.deepEqual(a, b);
  assert.deepEqual(run(ways), a);
  assert.equal(checkLanes('synth', a.lanes).length, a.lanes.length);
  assert.equal(checkWalkways('synth', a.walkways).length, a.walkways.length);
  const ids = [...a.lanes, ...a.walkways].map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(a.lanes.map((l) => l.id), [...a.lanes.map((l) => l.id)].sort(), 'sorted by id as text (way/10 before way/9), whatever the order of the ways');
  assert.deepEqual(a.walkways.map((l) => l.id), [...a.walkways.map((l) => l.id)].sort());
  for (const l of a.lanes) assert.ok(carSlots(checkLanes('synth', [l])[0]) >= 1, `${l.id} holds a car`);
});

test('the real OSM fixture: every path is valid, nothing is shorter than MIN_PATH_M, and there are people and cars', () => {
  const r = pathsOf({ sets: [{ id: 'mini', chunks: fixtureChunks() }], ground: FLAT });
  const lanes = checkLanes('mini', r.lanes);
  const walks = checkWalkways('mini', r.walkways);
  assert.ok(lanes.length > 10, `${lanes.length} lanes`);
  assert.ok(walks.length > 3, `${walks.length} walkways`);
  for (const p of [...lanes, ...walks]) assert.ok(p.length >= MIN_PATH_M - 1e-6, `${p.id} is ${p.length} m`);
  assert.ok(lanes.reduce((n, l) => n + carSlots(l), 0) > 0);
  assert.ok(walks.reduce((n, w) => n + walkerSlots(w), 0) > 0);
});
