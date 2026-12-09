// The test field (`?district=test`; streaming PR 2): four small districts far out in open desert, there to prove the loader, the
// builder and the host on real three.js objects before any real district exists. It is built from the same calls a real district
// uses (b.floor, b.box, b.zone, b.light, b.spot, b.every, res.canvas, res.texture, res.material, b.entity), seeded by `b.rand` only,
// and it sits about 9 miles from the Welcome sign so its group's origin is far from (0, 0, 0): the local-geometry contract is real here.
//
// It is dynamically imported, so it is a chunk of its own that a normal visit never downloads.

import * as THREE from 'three';
import type { DistrictBuilder } from './districtBuilder.ts';
import type { DistrictRegistry } from './registry.ts';
import { makeGrid, tileBounds, tileId } from './tiles.ts';

const FOOT_M = 0.3048;
/** A quarter mile in metres, written as feet so no mile constant is copied here. */
export const TEST_TILE_M = 1320 * FOOT_M;
/** Tile (0, 0) of the test field starts here (world metres): 14 km east of the origin, 14 km north. */
export const TEST_GRID = makeGrid(TEST_TILE_M, { originX: 14000, originZ: -14000 });
/** What the test field's `every` updater counted (the churn check proves it stops when the district is unloaded). */
export const testFieldStats = { ticks: 0 };

const BOXES = 24;
const PER_STEP = 6;

function* buildTestTile(b: DistrictBuilder): Generator<string, void, void> {
  const half = TEST_TILE_M / 2;
  const ground = b.res.material(new THREE.MeshStandardMaterial({ color: 0x9a8a68, roughness: 1 }));
  b.floor(0, 0, TEST_TILE_M, TEST_TILE_M, ground, 0.02);
  b.zone(`Test field ${b.def.id}`, -half, half, -half, half);
  b.feature({ kind: 'plaza', x: 0, z: 0, w: TEST_TILE_M, d: TEST_TILE_M, color: '#9a8a68' });
  yield 'ground';

  // a painted picture, so a canvas and a texture and a glowing material are made and freed too
  const canvas = b.res.canvas(128, 128);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `hsl(${Math.floor(b.rand() * 360)} 70% 55%)`;
    g.fillRect(Math.floor(b.rand() * 112), Math.floor(b.rand() * 112), 16, 16);
  }
  const sign = b.res.material(new THREE.MeshStandardMaterial({ map: b.res.texture(new THREE.CanvasTexture(canvas)), emissive: 0x222222 }));
  b.nightGlow(sign, 0.05, 0.6);
  yield 'picture';

  const palette = [0xb4553a, 0x5a6f8c, 0xc9b27a, 0x6d7a55].map((c) => b.res.material(new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })));
  for (let i = 0; i < BOXES; i++) {
    const w = 6 + b.rand() * 18;
    const d = 6 + b.rand() * 18;
    const h = 3 + b.rand() * 22;
    const x = (b.rand() * 2 - 1) * (half - 30);
    const z = (b.rand() * 2 - 1) * (half - 30);
    b.entity('box', i);
    b.box(x, 0, z, w, h, d, i === 0 ? sign : palette[Math.floor(b.rand() * palette.length)], true);
    if (i % PER_STEP === PER_STEP - 1) yield `boxes ${i + 1}`;
  }

  b.light(0xffd9a0, 8, 70, 0, 7, 0);
  b.every(() => {
    testFieldStats.ticks++;
  });
  yield 'lights';
}

/** A fifth district, a hero one (a name, not a tile id): a single spot light, which is always a real scene light (the pool only lends point lights). */
export const SPOT_ID = 'test-spot';

function* buildSpotTest(b: DistrictBuilder): Generator<string, void, void> {
  b.spot(0xffffff, 6, 90, new THREE.Vector3(0, 14, -20), new THREE.Vector3(0, 0, 10), 0.5);
  yield 'spot';
}

/** The four test tiles' ids. */
export const TEST_IDS = [tileId(0, 0, 0), tileId(0, 1, 0), tileId(0, 0, 1), tileId(0, 1, 1)];

/**
 * Registers the four test tiles (2 x 2 of the test grid), and with `spot` the spot-light district too; returns the ids registered, tiles first.
 * Registering twice is harmless.
 */
export function registerTestField(registry: DistrictRegistry<DistrictBuilder>, opts: { spot?: boolean } = {}): string[] {
  for (const id of TEST_IDS) {
    if (registry.has(id)) continue;
    const [, x, z] = id.split('/').map(Number);
    registry.add({
      id,
      bounds: tileBounds(TEST_GRID, { level: 0, x, z }),
      version: 1,
      seed: 7,
      estimate: { vertices: 640, geometryMB: 0.06, canvasMB: 0.07 },
      build: buildTestTile,
    });
  }
  if (!opts.spot) return [...TEST_IDS];
  if (!registry.has(SPOT_ID)) {
    registry.add({
      id: SPOT_ID,
      bounds: { minX: 15000, maxX: 15100, minZ: -14000, maxZ: -13900 },
      origin: { x: 15050, z: -13950 },
      estimate: { vertices: 0, geometryMB: 0, canvasMB: 0 },
      build: buildSpotTest,
    });
  }
  return [...TEST_IDS, SPOT_ID];
}
