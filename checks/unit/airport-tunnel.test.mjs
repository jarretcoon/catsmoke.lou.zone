// The Airport Connector under the runways: its lanes go down and come up again, nothing solid stands in them, the roof holds what is over
// them, the ground is left out over the open ramps only, and nowhere else in the world is anything changed.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { BORES, HOLES, around, boreAt, cameraY, middle, openFloor, reach, tunnel, tunnelFloor, tunnelGround, tunnelSolids, seesInside } from '../../src/world/airportTunnel.ts';
import { SHOULDER_M, SUNK_DEPTH_M, SUNK_PROFILE, SUNK_Z, sunkDepth } from '../../src/world/tunnelLevels.ts';
import { depthAt, SUNK_SHOULDER_M } from '../../src/world/roadgen/sunk.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { airportTiles } from './lib/traffic-tiles.mjs';

const [, north, south] = SUNK_Z;
const tiles = airportTiles().filter((t) => t.box[0] < 2700 && t.box[2] > 2300 && t.box[1] < 4900 && t.box[3] > 3800);
/** Every metre or so of every lane round the tunnel, at its height; and the sidewalks' points. */
const points = [];
const walks = [];
for (const t of tiles) {
  const paths = pathsOf({ sets: [{ id: 'south', chunks: t.chunks }], cut: t.box, ground: { y: () => 0 } });
  for (const lane of [...paths.lanes, ...paths.gaps]) {
    const p = lane.points;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const n = Math.max(1, Math.ceil(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1])));
      for (let k = 0; k < n; k++) {
        const f = k / n;
        const y = lane.ys ? lane.ys[i / 2] + (lane.ys[i / 2 + 1] - lane.ys[i / 2]) * f : lane.y;
        points.push({ id: lane.id, x: p[i] + (p[i + 2] - p[i]) * f, z: p[i + 1] + (p[i + 3] - p[i + 1]) * f, y });
      }
    }
  }
  for (const w of paths.walkways) for (let i = 0; i < w.points.length; i += 2) walks.push({ id: w.id, x: w.points[i], z: w.points[i + 1], y: w.y });
}
const sunk = points.filter((p) => p.y < -0.15);
const solids = tunnelSolids();

test('both ways go down, run under the airfield at full depth and come up', () => {
  for (const bore of BORES) {
    const mine = sunk.filter((p) => Math.abs(p.x - middle(bore, p.z).x) < reach(bore, p.z));
    for (let z = SUNK_Z[0] + 10; z < SUNK_Z[3] - 10; z += 5) assert.ok(mine.some((p) => Math.abs(p.z - z) < 3), `a lane at z ${z.toFixed(0)}`);
    for (const p of mine) assert.ok(Math.abs(p.y - tunnelGround(p.x, p.z)) < 0.1, `${p.id} at z ${p.z.toFixed(0)} is at ${p.y.toFixed(2)}, the floor at ${tunnelGround(p.x, p.z).toFixed(2)}`);
  }
  assert.deepEqual(sunk.filter((p) => !boreAt(p.x, p.z)).slice(0, 4), [], 'and no lane is under the ground outside the bores');
  assert.deepEqual(walks.filter((w) => w.y < -0.05 || boreAt(w.x, w.z)).slice(0, 3), [], 'nobody walks in there');
});

test('no wall or roof of it stands in a lane, under the ground or on it', () => {
  const bad = [];
  for (const p of points) {
    if (p.z < 3700 || p.z > 5000 || p.x < 2250 || p.x > 2750) continue;
    // a car is 2 m wide and, a truck of it, 4.2 m high
    for (const s of solids) if (p.x + 1.05 > s.minX && p.x - 1.05 < s.maxX && p.z > s.minZ && p.z < s.maxZ && s.minY < p.y + 4.2 && s.topY > p.y + 0.5) bad.push(`${p.id} ${p.x.toFixed(1)} ${p.z.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  assert.deepEqual(bad.slice(0, 6), [], `${bad.length} points`);
});

test('there is ground over the bores, and a way to stand on it', () => {
  for (const bore of BORES) {
    for (let z = north + 0.5; z < south; z += 3) {
      const x = middle(bore, z).x;
      for (const dx of [-reach(bore, z), 0, reach(bore, z)]) assert.ok(solids.some((s) => !s.isWall && s.topY === 0 && x + dx >= s.minX && x + dx <= s.maxX && z >= s.minZ && z <= s.maxZ), `over z ${z.toFixed(0)}`);
    }
  }
});

test('outside the corridor, or with no tunnel built, nothing changes', () => {
  assert.equal(tunnelFloor(2400, 4600), undefined);
  tunnel.open = 1;
  try {
    assert.ok(tunnelFloor(middle(BORES[0], 4600).x, 4600)(middle(BORES[0], 4600).x, 4600) === -SUNK_DEPTH_M);
    for (const [x, z] of [[0, 0], [115, 1010], [2115, 3353], [2500, 4600], [2400, 3000], [2400, 5200]]) assert.equal(tunnelFloor(x, z), undefined, `${x}, ${z}`);
    assert.equal(cameraY(-3, { x: 0, y: 0.7, z: 0 }, 0), 0.4, 'the camera stays over the ground');
    const deep = { x: middle(BORES[0], 4600).x, y: -4.4, z: 4600 };
    assert.ok(cameraY(3, deep, 4608) < -0.4 && cameraY(-9, deep, 4608) > -SUNK_DEPTH_M, 'and between floor and ceiling in a bore');
  } finally {
    tunnel.open = 0;
  }
});

test('the ground is left out over the open ramps and nowhere else', () => {
  for (const hole of HOLES) assert.ok(hole[hole.length - 1][0] <= north || hole[0][0] >= south, 'no hole over the roof');
  const g = new THREE.PlaneGeometry(2000, 2000, 4, 4);
  const [cx, cz] = [2500, 4400];
  openFloor(g, cx, cz);
  let left = 0;
  const p = g.getAttribute('position');
  for (let i = 0; i < g.index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, g.index.getX(i + k)));
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    assert.ok(n.z >= -1e-6, 'every piece faces the same way');
    left += n.length() / 2;
  }
  // what is gone is the four ramps
  let holes = 0;
  for (const hole of HOLES) for (let i = 0; i + 1 < hole.length; i++) holes += ((hole[i][2] - hole[i][1] + hole[i + 1][2] - hole[i + 1][1]) / 2) * (hole[i + 1][0] - hole[i][0]);
  assert.ok(Math.abs(4e6 - left - holes) < 5, `${(4e6 - left).toFixed(0)} m2 cut, the ramps are ${holes.toFixed(0)}`);
  assert.equal(around(0, 500, 0, 500), null);
});

test('the roads are laid at the same depth as the floor under Lou', () => {
  assert.equal(SUNK_SHOULDER_M, SHOULDER_M);
  for (let z = SUNK_Z[0] - 20; z <= SUNK_Z[3] + 20; z += 1.5) assert.ok(Math.abs(depthAt(SUNK_PROFILE, z) - sunkDepth(z)) < 1e-9, `at z ${z}`);
});

test('the inside is drawn from a ramp or a bore, and not from the air or the field over it', () => {
  const [, north, south] = SUNK_Z;
  const at = (z) => middle(BORES[0], z).x;
  assert.ok(seesInside(at(4500), -2, 4500), 'in the bore');
  assert.ok(seesInside(at(south + 30), 1.8, south + 30), 'on the ramp, looking in');
  assert.ok(seesInside(at(north - 40), 3, north - 40), 'coming down the other');
  assert.ok(!seesInside(at(4500), 1.8, 4500), 'standing on the field over it');
  assert.ok(!seesInside(at(south + 30), 60, south + 30), 'from the air');
  assert.ok(!seesInside(0, 2, 0), 'on the Strip');
});
