// The Boulevard jumped between black and bright tan: each lamp's painted pool was small and strong, so a lane was lit hard under a lamp and not at
// all between two. The road pools are wide and soft: a lane under lamps 115 ft apart is lit everywhere, and never far more in one place than another.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { ROAD_POOL, plantLightPools, poolStops } from '../../src/districts/s1Pools.ts';
import { ABOVE_POOLS, POOL_ORDER, coverGlow } from '../../src/world/drawOrder.ts';
import { roadMeshes } from '../../src/world/roadKit.ts';

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** The glow one disc adds `d` metres from its middle (the canvas gradient read as sRGB, as the renderer reads it). */
const glowAt = (d) => {
  const t = d / ROAD_POOL.radius;
  if (t >= 1) return 0;
  const stops = poolStops(ROAD_POOL);
  const i = stops.findIndex(([at]) => at >= t);
  const [a, ga] = stops[Math.max(0, i - 1)], [b, gb] = stops[i];
  return lin((ga + (gb - ga) * (b > a ? (t - a) / (b - a) : 0)) / 255) * ROAD_POOL.glow;
};

test('the lanes between lamps on both kerbs are lit everywhere and evenly', () => {
  // eight lanes, 28 m kerb to kerb; lamps every 35 m down each side, the two sides in step (the darkest layout)
  const lamps = [];
  for (let z = -140; z <= 140; z += 35) lamps.push([-14, z], [14, z]);
  let low = Infinity, high = 0;
  for (let x = -12; x <= 12; x += 1) {
    for (let z = -35; z <= 35; z += 1) {
      const g = lamps.reduce((s, [lx, lz]) => s + glowAt(Math.hypot(x - lx, z - lz)), 0);
      low = Math.min(low, g);
      high = Math.max(high, g);
    }
  }
  assert.ok(low > 0.004, `darkest point of a lane ${low.toFixed(3)}`);
  assert.ok(high < 0.055, `brightest point of a lane ${high.toFixed(3)}`);
});

test('the glow is a warm white, not sodium orange: a faint orange over asphalt reads as mud', () => {
  assert.ok(ROAD_POOL.color !== undefined, 'the road pools name their own colour');
  const c = new THREE.Color(ROAD_POOL.color); // linear, as the renderer adds it
  assert.ok(c.r >= c.g && c.g >= c.b, 'warm');
  assert.ok(c.b / c.r > 0.5, `blue to red ${(c.b / c.r).toFixed(2)}`);
});

test('a lamp still shows: the road under it is brighter than the road half way to the next', () => {
  const lamps = [];
  for (let z = -140; z <= 140; z += 35) lamps.push([-14, z], [14, z]);
  const at = (x, z) => lamps.reduce((s, [lx, lz]) => s + glowAt(Math.hypot(x - lx, z - lz)), 0);
  const ratio = at(11, 0) / at(11, 17.5);
  assert.ok(ratio > 1.7 && ratio < 4, `under over between ${ratio.toFixed(2)}`);
});

test('the glow is painted on the ground before what stands on it, so it does not wash out paws, feet or wheels', () => {
  const added = [];
  const same = (x) => x;
  const canvas = () => ({ width: 128, height: 128, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) });
  plantLightPools({ res: { canvas, texture: same, material: same, geometry: same }, nightGlow() {}, add: (o) => added.push(o) }, [[0, 0, 0]], ROAD_POOL);
  const [pool] = added;
  // three draws every opaque mesh before every transparent one, so a transparent disc would still be drawn over whatever stands in it
  assert.equal(pool.material.transparent, false);
  assert.equal(pool.material.blending, THREE.AdditiveBlending);
  assert.equal(pool.material.depthWrite, false);
  assert.equal(pool.renderOrder, POOL_ORDER);
  assert.ok(POOL_ORDER > 4 && POOL_ORDER < ABOVE_POOLS, "after every ground layer (buildingKit's reach 4), before what stands on it");
});

const thing = (geometry, material = new THREE.MeshStandardMaterial()) => new THREE.Mesh(geometry, material);

test('everything that stands on the ground is drawn over the glow, and the ground is not', () => {
  const mount = new THREE.Group();
  const bollard = thing(new THREE.CylinderGeometry(0.08, 0.08, 0.9));
  const hedges = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.8, 1), new THREE.MeshStandardMaterial(), 2);
  const paving = thing(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2));
  const paint = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.01, 1), new THREE.MeshStandardMaterial(), 2);
  const floor = thing(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 3 }));
  const glass = thing(new THREE.BoxGeometry(1, 3, 1), new THREE.MeshStandardMaterial({ transparent: true }));
  const layer = thing(new THREE.BoxGeometry(1, 3, 1));
  layer.renderOrder = 2;
  const curb = thing(new THREE.BoxGeometry(4, 0.15, 0.2));
  curb.userData.ground = false;
  const walk = thing(new THREE.BoxGeometry(4, 3.3, 4)); // a sidewalk that climbs onto a footbridge
  walk.userData.ground = true;
  mount.add(bollard, hedges, paving, paint, floor, glass, layer, curb, walk);
  mount.updateMatrixWorld(true);
  coverGlow(mount);
  for (const [name, m] of Object.entries({ bollard, hedges, curb })) assert.equal(m.renderOrder, ABOVE_POOLS, name);
  for (const [name, m] of Object.entries({ paving, paint, floor, glass, walk })) assert.equal(m.renderOrder, 0, name);
  assert.equal(layer.renderOrder, 2);
});

test('the road says which of its parts are ground: the curb and the barriers are not', () => {
  const tri = (material, id) => ({ id, material, positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1]), uvs: new Float32Array(6), indices: new Uint32Array([0, 1, 2]) });
  const names = ['road/P9/one', 'shoulder', 'sidewalk', 'median', 'deck', 'curb', 'barrier', 'pole'];
  const kit = { material: () => new THREE.MeshStandardMaterial() };
  const meshes = roadMeshes({ parts: names.map((n, i) => tri(n, `p${i}`)) }, kit, { geometry: (g) => g });
  const ground = Object.fromEntries(meshes.map((m) => [m.name, m.userData.ground]));
  for (const n of ['road/P9/one', 'shoulder', 'sidewalk', 'median', 'deck']) assert.equal(ground[`road:${n}`], true, n);
  for (const n of ['curb', 'barrier', 'pole']) assert.equal(ground[`road:${n}`], false, n);
});
