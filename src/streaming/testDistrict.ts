// The test field (`?district=test`; streaming PR 2): four small districts far out in open desert, there to prove the loader, the
// builder and the host on real three.js objects before any real district exists. It is built from the same calls a real district
// uses (b.floor, b.box, b.zone, b.light, b.spot, b.every, res.canvas, res.texture, res.material, b.entity), seeded by `b.rand` only,
// and it sits about 9 miles from the Welcome sign so its group's origin is far from (0, 0, 0): the local-geometry contract is real here.
//
// The HEAVY field (`?district=heavy`, streaming PR 3) is four districts that cost what a real one costs: eight 1,024-pixel canvases painted
// shape by shape and about 150,000 vertices each, built in about 50 small steps. It exists so the hitch gate has something to measure and
// something to catch: built with the loader's 4 ms budget no frame is held up; built in one go it freezes the page.
//
// It is dynamically imported, so it is a chunk of its own that a normal visit never downloads.

import * as THREE from 'three';
import type { DistrictBuilder } from './districtBuilder.ts';
import type { DistrictRegistry } from './registry.ts';
import type { MetaInput } from './meta.ts';
import { bakePyramid } from './mapPyramid.ts';
import type { MapTileInput } from './mapPyramid.ts';
import { packRows, ROW_GENERATED } from './rows.ts';
import type { TileRow } from './rows.ts';
import { synthRows, synthTileBytes } from './synthTile.ts';
import type { TileData } from './streaming.ts';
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

// ---- the heavy field ------------------------------------------------------------------------------------------------------------

export interface HeavyShape {
  /** Painted canvases per district. */
  canvases: number;
  /** Their side in pixels (a power of two: they get mip maps). */
  canvasPx: number;
  /** Shapes painted between two yields. */
  shapesPerStep: number;
  /** Shapes painted on each canvas. */
  shapes: number;
  /** Terrain chunks per district (each its own mesh). */
  chunks: number;
  /** Each chunk is a (segments + 1) x (segments + 1) grid of vertices. */
  segments: number;
}
export const HEAVY_SHAPE: HeavyShape = { canvases: 8, canvasPx: 1024, shapesPerStep: 50, shapes: 600, chunks: 40, segments: 60 };
/** Where the heavy field starts (world metres): 2 km east of the small field, so the two never load together. */
export const HEAVY_ORIGIN = { x: 16000, z: -14000 };
export const HEAVY_IDS = ['heavy-0', 'heavy-1', 'heavy-2', 'heavy-3'];

function* buildHeavy(b: DistrictBuilder, shape: HeavyShape): Generator<string, void, void> {
  const half = TEST_TILE_M / 2;
  const textures: THREE.Texture[] = [];
  for (let c = 0; c < shape.canvases; c++) {
    const px = shape.canvasPx;
    const canvas = b.res.canvas(px, px);
    const g = canvas.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = `hsl(${Math.floor(b.rand() * 360)} 40% 35%)`;
    g.fillRect(0, 0, px, px);
    for (let i = 0; i < shape.shapes; i++) {
      g.fillStyle = `hsla(${Math.floor(b.rand() * 360)} 70% ${30 + Math.floor(b.rand() * 40)}% / 0.8)`;
      const x = b.rand() * px;
      const y = b.rand() * px;
      if (i % 3 === 0) {
        g.beginPath();
        g.arc(x, y, 6 + b.rand() * 40, 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillRect(x, y, 8 + b.rand() * 90, 8 + b.rand() * 90);
      }
      if (i % shape.shapesPerStep === shape.shapesPerStep - 1) yield `canvas ${c} shape ${i + 1}`;
    }
    const tex = b.res.texture(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    textures.push(tex);
    yield `canvas ${c}`;
  }
  const mats = textures.map((t) => b.res.material(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })));
  // one material with a shader of its own (a district's signs and glass do this): a program the world has not linked yet, so the compile step has something to do
  mats[0].onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb *= 0.985; // heavy field');
  };
  mats[0].customProgramCacheKey = () => 'heavy-field-1';
  const side = (TEST_TILE_M - 20) / Math.ceil(Math.sqrt(shape.chunks));
  const perRow = Math.ceil(Math.sqrt(shape.chunks));
  for (let k = 0; k < shape.chunks; k++) {
    const geo = b.res.geometry(new THREE.PlaneGeometry(side, side, shape.segments, shape.segments));
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, b.rand() * 3);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mats[k % mats.length]);
    mesh.position.set(-half + 10 + side * (k % perRow) + side / 2, 0.02, -half + 10 + side * Math.floor(k / perRow) + side / 2);
    b.add(mesh);
    yield `chunk ${k}`;
  }
  b.zone(`Heavy field ${b.def.id}`, -half, half, -half, half);
  b.light(0xffd9a0, 8, 70, 0, 7, 0);
  yield 'lights';
}

/**
 * Registers the four heavy districts (a 2 x 2 block, hero ids `heavy-0` to `heavy-3`); returns their ids. Registering twice is harmless.
 * `shape` lets a probe make them lighter or heavier.
 */
export function registerHeavyField(registry: DistrictRegistry<DistrictBuilder>, shape: Partial<HeavyShape> = {}): string[] {
  const s: HeavyShape = { ...HEAVY_SHAPE, ...shape };
  const vertices = s.chunks * (s.segments + 1) * (s.segments + 1);
  const estimate = { vertices, geometryMB: (vertices * 32 + s.chunks * s.segments * s.segments * 6 * 2) / 1048576, canvasMB: (s.canvases * s.canvasPx * s.canvasPx * 4) / 1048576 };
  HEAVY_IDS.forEach((id, i) => {
    if (registry.has(id)) return;
    const minX = HEAVY_ORIGIN.x + (i % 2) * TEST_TILE_M;
    const minZ = HEAVY_ORIGIN.z + Math.floor(i / 2) * TEST_TILE_M;
    registry.add({
      id,
      bounds: { minX, maxX: minX + TEST_TILE_M, minZ, maxZ: minZ + TEST_TILE_M },
      version: 1,
      seed: 11,
      estimate,
      build: (b) => buildHeavy(b, s),
    });
  });
  return [...HEAVY_IDS];
}

/** The meta field (`registerMetaField`): generated tiles with rows and fine meta and no network, for the meta probe and its unit tests. */
export const META_GRID = makeGrid(TEST_TILE_M, { originX: -22000, originZ: -22000 });
/** Tiles per side of the meta field. */
export const META_SIDE = 24;
export const metaFieldStats = { fetches: 0, mapFetches: 0 };

/** A deterministic whole number from a tile's position (no Math.random: a district's data is a function of where it is). */
const mix = (x: number, z: number, k: number): number => {
  let h = (Math.imul(x + 4001, 374761393) + Math.imul(z + 7001, 668265263) + Math.imul(k, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};

/** The rows of the meta field's tiles. */
export function metaFieldRows(): TileRow[] {
  const rows: TileRow[] = [];
  for (let z = 0; z < META_SIDE; z++) {
    for (let x = 0; x < META_SIDE; x++) {
      rows.push({
        level: 0,
        x,
        z,
        version: 1,
        kind: ROW_GENERATED,
        buildings: 20 + (mix(x, z, 1) % 80),
        roads: 10 + (mix(x, z, 2) % 40),
        heightM: 4 + (mix(x, z, 3) % 60),
        packOffset: (z * META_SIDE + x) * 2000,
        packLength: 2000,
      });
    }
  }
  return rows;
}

/** The fine meta of one tile of the meta field: a zone, three map shapes, a stop. */
export function metaFieldTile(id: string): MetaInput {
  const [, x, z] = id.split('/').map(Number);
  const b = tileBounds(META_GRID, { level: 0, x, z });
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;
  return {
    id,
    bounds: b,
    zones: [{ name: `Meta tile ${id}`, ...b }],
    features: [
      { kind: 'road', x: cx, z: cz, w: 12, d: TEST_TILE_M, color: '#555555' },
      { kind: 'building', x: cx + 60, z: cz - 40, w: 30 + (mix(x, z, 4) % 20), d: 40, color: '#8a7a5a', label: `Block ${x},${z}` },
      { kind: 'park', x: cx - 90, z: cz + 70, w: 80, d: 60, color: '#4a6a3a' },
    ],
    stops: [{ id: `bus ${id}`, name: `Stop ${x},${z}`, kind: 'bus', x: cx, z: cz }],
    markers: [{ x: cx, z: cz, color: '#ff8a2a', size: 2 }],
  };
}

let mapField: Map<string, MapTileInput> | null = null;
/** The meta field's map pyramid, baked once from every tile's shapes: what a server would hold as files. */
function metaFieldPyramid(): Map<string, MapTileInput> {
  if (!mapField) {
    const feats = [];
    const marks = [];
    for (const r of metaFieldRows()) {
      const t = metaFieldTile(tileId(0, r.x, r.z));
      feats.push(...t.features!);
      marks.push(...t.markers!);
    }
    mapField = bakePyramid(META_GRID, feats, marks);
  }
  return mapField;
}

/**
 * Gives the streaming code the meta field's rows, a fine-meta fetcher that answers from `metaFieldTile` and a map-pyramid fetcher that answers
 * from the baked pyramid (no network), and returns the field's tile ids and centre.
 */
export function registerMetaField(target: { setTileData(d: TileData): void }): { ids: string[]; centre: { x: number; z: number } } {
  target.setTileData({
    rows: packRows(META_GRID, metaFieldRows()),
    fetchMeta: (id) => {
      metaFieldStats.fetches++;
      return Promise.resolve(metaFieldTile(id));
    },
    fetchMapTile: (id) => {
      metaFieldStats.mapFetches++;
      return Promise.resolve(metaFieldPyramid().get(id) ?? {});
    },
  });
  const half = (META_SIDE * TEST_TILE_M) / 2;
  return { ids: metaFieldRows().map((r) => tileId(0, r.x, r.z)), centre: { x: META_GRID.originX + half, z: META_GRID.originZ + half } };
}

/** The tile field (`registerTileField`): generated tiles in the pack format with rows and a blob fetcher and no network, for the tile layer's probe. */
export const TILE_FIELD_GRID = makeGrid(TEST_TILE_M, { originX: 30000, originZ: -30000 });
/** What the tile field's fetcher did: blobs asked for, and the ones the probe told it to fail. */
const tileFieldStats = { blobs: 0, failed: 0 };
/** Tile ids the tile field's fetcher refuses (a probe puts some in to see the layer retry). */
const tileFieldFail = new Set<string>();

/**
 * Gives the streaming code a `side` x `side` block (20 x 20 = 400 tiles, 5 miles square, by default) of made-up generated tiles (synthTile.ts): the rows
 * and a blob fetcher that answers from memory with the same bytes every time. Returns where the block is.
 */
export function registerTileField(
  target: { setTileData(d: TileData): void },
  opts: { side?: number; seed?: number; tiles?: TileData['tiles'] } = {},
): { side: number; tileM: number; centre: { x: number; z: number }; origin: { x: number; z: number }; failNext(id: string): void; blobs(): number; failed(): number } {
  const side = opts.side ?? 20;
  const seed = opts.seed ?? 0;
  tileFieldStats.blobs = 0;
  tileFieldStats.failed = 0;
  tileFieldFail.clear();
  target.setTileData({
    rows: packRows(TILE_FIELD_GRID, synthRows(side, TEST_TILE_M, seed)),
    blob: (row) => {
      tileFieldStats.blobs++;
      const id = tileId(row.level, row.x, row.z);
      if (tileFieldFail.has(id)) {
        tileFieldFail.delete(id);
        tileFieldStats.failed++;
        return Promise.reject(new Error(`the tile field refused ${id}`));
      }
      return Promise.resolve(synthTileBytes(TILE_FIELD_GRID, row.level, row.x, row.z, seed));
    },
    ...(opts.tiles ? { tiles: opts.tiles } : {}),
  });
  const half = (side * TEST_TILE_M) / 2;
  return {
    side,
    tileM: TEST_TILE_M,
    centre: { x: TILE_FIELD_GRID.originX + half, z: TILE_FIELD_GRID.originZ + half },
    origin: { x: TILE_FIELD_GRID.originX, z: TILE_FIELD_GRID.originZ },
    failNext: (id) => void tileFieldFail.add(id),
    blobs: () => tileFieldStats.blobs,
    failed: () => tileFieldStats.failed,
  };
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
    const bounds = tileBounds(TEST_GRID, { level: 0, x, z });
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cz = (bounds.minZ + bounds.maxZ) / 2;
    registry.add({
      id,
      bounds,
      version: 1,
      seed: 7,
      estimate: { vertices: 640, geometryMB: 0.06, canvasMB: 0.07 },
      build: buildTestTile,
      // the always-on meta: the zone name, the map plaza and a stop are there whether the tile is built or not
      meta: {
        zones: [{ name: `Test field ${id}`, ...bounds }],
        features: [{ kind: 'plaza', x: cx, z: cz, w: TEST_TILE_M, d: TEST_TILE_M, color: '#9a8a68' }],
        stops: [{ id: `stop ${id}`, name: `Test stop ${id}`, kind: 'ride', x: cx, z: cz }],
      },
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
