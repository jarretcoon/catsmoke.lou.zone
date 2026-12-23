// The airfield by the Welcome sign (src/districts/airfield.district.ts). Its aircraft are scenery behind a fence, so the fence has to hold:
// no way over, under or through it for Lou on foot, jumping or thrown, or for a car, and no traffic lane runs into it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { CAT_RADIUS, moveCat } from '../../src/catPhysics.ts';
import { FENCE, FENCE_STOP, JETS, fenceBoxes, fenceRuns, inside } from '../../src/districts/airfieldPlan.ts';
import { localChunks, oneOwner, stripTiles } from '../../src/districts/stripTiles.ts';
import { clearOf } from '../../src/world/laneBoxes.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const made = await solidsOf(['airfield'], '?district=strip&map=real', ['districts/airfield.district.ts', 'driving.ts', 'world/fences.ts']);
const solids = made.get('airfield');
const builder = made.builders.get('airfield');
const { THREE, PlayerDriving, padsOf, segmentsCross } = made.game;
const shapes = JSON.parse(fs.readFileSync('data/osm/airfield.json', 'utf8')).shapes;
const pads = padsOf(shapes).filter((p) => p.full);

/** A jet's and a helicopter's footprint on the ground: [minX, maxX, minZ, maxZ]. Every jet heads along an axis. */
const jetBox = ([x, z, yaw]) => (Math.abs(Math.sin(yaw)) > 0.5 ? [x - 8.4, x + 8.4, z - 8.6, z + 8.6] : [x - 8.6, x + 8.6, z - 8.4, z + 8.4]);
const heliBox = ({ x, z }) => [x - 6, x + 6, z - 6, z + 6];
const craft = [...JETS.map(jetBox), ...pads.map(heliBox)];
const corners = ([x0, x1, z0, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Each stretch's points to try it at: [x, z, unit normal pointing out]. */
const tries = fenceRuns().flatMap(([[ax, az], [bx, bz]]) => {
  const len = Math.hypot(bx - ax, bz - az);
  const [dx, dz] = [(bx - ax) / len, (bz - az) / len];
  const out = inside(FENCE, (ax + bx) / 2 - dz * 0.5, (az + bz) / 2 + dx * 0.5) ? -1 : 1;
  const n = Math.max(2, Math.ceil(len / 8));
  // the two ends of a stretch are where a gap would be
  const at = [0.002, ...Array.from({ length: n }, (_, i) => (i + 0.5) / n), 0.998];
  return at.map((f) => ({ x: ax + (bx - ax) * f, z: az + (bz - az) * f, nx: -dz * out, nz: dx * out, dx, dz }));
});

test('the fence is one closed loop with every aircraft inside it, none overlapping another', () => {
  assert.ok(JETS.length >= 25, 'the ramp has its jets');
  assert.ok(pads.length >= 20, `helicopters on the pads (${pads.length})`);
  for (const b of craft) for (const [x, z] of corners(b)) assert.ok(inside(FENCE, x, z), `an aircraft reaches outside the fence at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  for (let i = 0; i < craft.length; i++)
    for (let j = i + 1; j < craft.length; j++) {
      const [a, b] = [craft[i], craft[j]];
      const over = Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.3 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0.3;
      assert.ok(!over, `aircraft ${i} and ${j} stand in each other near ${a[0].toFixed(0)}, ${a[2].toFixed(0)}`);
    }
});

test('no aircraft stands in a building of the map', () => {
  const rings = [];
  for (const f of fs.readdirSync('data/osm/areas/south').filter((f) => /^e.*\.json$/.test(f))) {
    for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/south/${f}`, 'utf8')).areas) {
      if (a.k === 'building') for (const p of a.polys) rings.push(p.o);
    }
  }
  const hits = [];
  for (const [i, [x0, x1, z0, z1]] of craft.entries()) {
    const samples = [];
    for (let x = x0; x <= x1; x += 2) for (let z = z0; z <= z1; z += 2) samples.push([x, z]);
    if (samples.some(([x, z]) => rings.some((r) => inside(r, x, z)))) hits.push(`${i} at ${((x0 + x1) / 2).toFixed(0)}, ${((z0 + z1) / 2).toFixed(0)}`);
  }
  assert.deepEqual(hits, []);
});

test('Lou cannot get over, under or through the fence: walking, jumping, pouncing or thrown, from either side', () => {
  const moves = [
    { speed: 5.2, vy: 0 },
    { speed: 9, vy: 7.4 }, // a running jump
    { speed: 14, vy: 4.4 }, // a pounce
    { speed: 22, vy: 14 }, // hit by a car at its top speed
    { speed: 40, vy: 10 },
  ];
  const bad = [];
  for (const t of tries) {
    for (const side of [1, -1]) {
      for (const height of [0, 1.5]) {
        for (const { speed, vy } of moves) {
          for (const skew of [0, 0.7, -0.7]) {
            const dt = speed > 20 ? 0.05 : 1 / 60;
            const pos = { x: t.x + t.nx * side * 1.2, y: height, z: t.z + t.nz * side * 1.2 };
            const vel = { x: 0, y: vy, z: 0 };
            const heading = [-t.nx * side + t.dx * skew, -t.nz * side + t.dz * skew];
            const l = Math.hypot(...heading);
            const from = inside(FENCE, pos.x, pos.z);
            for (let time = 0; time < 1.4; time += dt) {
              vel.x = (heading[0] / l) * speed;
              vel.z = (heading[1] / l) * speed;
              vel.y -= 18.5 * dt;
              const [px, pz] = [pos.x, pos.z];
              const floor = moveCat(pos, vel, dt, solids);
              if (pos.y <= floor) {
                pos.y = floor;
                vel.y = 0;
              }
              // round the end of a stretch is not through it: only a crossing of the line itself counts
              if (fenceRuns().some(([[ax, az], [bx, bz]]) => segmentsCross(px, pz, pos.x, pos.z, [ax, az, bx, bz]))) {
                bad.push(`${from ? 'out of' : 'into'} the field at ${t.x.toFixed(1)}, ${t.z.toFixed(1)} at ${speed} m/s from y ${height}`);
                break;
              }
            }
          }
        }
      }
    }
  }
  assert.deepEqual(bad.slice(0, 8), [], `${bad.length} ways through`);
  assert.ok(FENCE_STOP > 4, 'taller than any jump');
  assert.ok(CAT_RADIUS < 0.4);
});

test('a car cannot get through the fence, even flat out at a slow frame rate', () => {
  const bad = [];
  for (const t of tries.filter((_, i) => i % 3 === 0)) {
    for (const side of [1, -1]) {
      for (const [kind, halfLen, speed] of [['sedan', 2.5, 62], ['moto', 1.1, 50], ['bus', 6, 30], ['sedan', 2.5, 6]]) {
        const car = { mesh: new THREE.Object3D(), halfLen, speed: 0, kind: kind === 'sedan' ? undefined : kind };
        const back = halfLen + 3;
        car.mesh.position.set(t.x + t.nx * side * back, 0, t.z + t.nz * side * back);
        car.mesh.rotation.y = Math.atan2(-t.nx * side, -t.nz * side);
        const driving = new PlayerDriving();
        driving.enter(car);
        driving.d.reset(car.mesh.rotation.y, speed);
        for (let i = 0; i < 40; i++) {
          const [px, pz] = [car.mesh.position.x, car.mesh.position.z];
          driving.update(0.05, { throttle: 1, steer: i % 7 < 3 ? 0.3 : 0, handbrake: false }, solids, []);
          const p = car.mesh.position;
          if (fenceRuns().some(([[ax, az], [bx, bz]]) => segmentsCross(px, pz, p.x, p.z, [ax, az, bx, bz]))) {
            bad.push(`${kind} at ${speed} m/s through ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`);
            break;
          }
        }
      }
    }
  }
  assert.deepEqual(bad.slice(0, 8), [], `${bad.length} cars through`);
});

test('the fence boxes are walls with their line, and cover every stretch without a gap', () => {
  assert.equal(solids.length, fenceBoxes().length);
  for (const b of solids) assert.ok(b.isWall && b.line && b.topY >= FENCE_STOP && b.minY < 0);
  for (const [[ax, az], [bx, bz]] of fenceRuns()) {
    const len = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s <= len; s += 0.2) {
      const [x, z] = [ax + ((bx - ax) * s) / len, az + ((bz - az) * s) / len];
      assert.ok(solids.some((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ), `gap at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});

test('no traffic lane runs into the fence', () => {
  const read = (area) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => /^e.*\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
  const sets = oneOwner(oneOwner(read('south'), read('strip')), read('strat'));
  const s1 = read('south');
  const lanes = [
    ...stripTiles(2300).flatMap((t) => pathsOf({ sets: [{ id: 'south', chunks: localChunks(t, sets) }], cut: [t.x0, t.z0, t.x1, t.z1], ground: { y: () => 0 } }).lanes),
    ...pathsOf({ sets: [{ id: 'south', chunks: s1 }], cut: [-460, 2900, 1200, 4900], ground: { y: () => 0 } }).lanes,
  ];
  assert.ok(lanes.length > 20, 'the Boulevard and Sunset Road are there to be checked');
  const toSeg = (x, z, ax, az, bx, bz) => {
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
    return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
  };
  const near = [];
  for (const lane of lanes) {
    const p = lane.points;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const [x0, z0, x1, z1] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
      for (const [[ax, az], [bx, bz]] of fenceRuns()) {
        const gap = segmentsCross(x0, z0, x1, z1, [ax, az, bx, bz]) ? 0 : Math.min(toSeg(x0, z0, ax, az, bx, bz), toSeg(x1, z1, ax, az, bx, bz), toSeg(ax, az, x0, z0, x1, z1), toSeg(bx, bz, x0, z0, x1, z1));
        if (gap < clearOf(lane.width) + 0.5) near.push(`${x0.toFixed(0)}, ${z0.toFixed(0)} (${gap.toFixed(1)} m)`);
      }
    }
  }
  assert.deepEqual(near.slice(0, 8), [], `${near.length} places`);
});

test('nothing at the airfield can be used: no seat, door, game, pickup or vehicle', () => {
  for (const key of ['spots', 'seats', 'zones', 'pickups', 'interactables', 'floorColliders']) assert.equal(builder[key]?.length ?? 0, 0, key);
});

test('it stays within its budget: under 15 draws and 150,000 vertices', () => {
  let draws = 0;
  let vertices = 0;
  builder.root.traverse((o) => {
    if (!o.geometry) return;
    draws++;
    vertices += o.geometry.getAttribute('position').count * (o.isInstancedMesh ? o.count : 1);
  });
  console.log(`airfield: ${draws} draws, ${vertices} vertices`);
  assert.ok(draws < 15, `${draws} draws`);
  assert.ok(vertices < 150_000, `${vertices} vertices`);
});

test('Lou starts, and gets himself unstuck, outside the fence', () => {
  const places = fs.readFileSync('src/realMap/places.ts', 'utf8').matchAll(/lou: \[(-?[\d.]+), (-?[\d.]+)\]/g);
  for (const [, x, z] of places) assert.ok(!inside(FENCE, +x, +z), `${x}, ${z} is inside the fence`);
});
