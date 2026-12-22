// The Sahara at true size (`?district=heroSahara`): the low pale casino with its gold trim, the porte-cochere and the sign
// tower by the Boulevard (heroSaharaFront.ts), and the hotel towers. The casino, the Alexandria Tower, the
// south block and the bridge stand on the map's footprints; the map does not outline the Marra and Blanca towers, so their
// places and sizes here are estimates. The doors under the porte-cochere are the casino's (insideSahara.district.ts).
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { lamps } from './heroCaesarsKit.ts';
import { Pile, Skin, board, footprintColliders, merge, rect, roof, solid, words, type FacadeStyle, type Pt } from './heroNynyKit.ts';
import { ENTRANCE_WALL, HOUSE, canopy, signTower } from './heroSaharaFront.ts';
import { SAHARA_OSM } from './heroSaharaMap.ts';
import { clearing } from './laneClear.ts';

const ID = 'hero-sahara';
const BOUNDS = { minX: 1295, maxX: 1620, minZ: -3180, maxZ: -2910 };

const TOWER: FacadeStyle = { wall: '#e4d8bd', glass: '#3f4a57', trim: '#c8ba98', pattern: 'punched', bayW: 3.4, floorH: 3.2, lit: 0.22, light: '#ffd9a0', rough: 0.7 };
const GLASS: FacadeStyle = { wall: '#9fb2c2', glass: '#3d5a78', trim: '#d9dee2', pattern: 'ribbon', bayW: 3.4, floorH: 3.2, lit: 0.22, light: '#ffe2b4', rough: 0.35, metal: 0.3 };
const CASINO: FacadeStyle = { wall: '#d9d2c3', glass: '#35414f', trim: '#b79a5e', pattern: 'piers', bayW: 5, floorH: 5.5, lit: 0.35, light: '#ffcd7e' };
const BLOCK: FacadeStyle = { wall: '#cfc8b9', glass: '#3a3631', trim: '#e0d9ca', pattern: 'deck', bayW: 8, floorH: 3.2, lit: 0.3, light: '#f2e2b8', rough: 0.85 };

const CREAM = 0xd6c7a2;
const BAND = 0x2f3944;
const BRONZE = '#96702c';

/** A tower: its slab, the cream parapet that crowns it and the band of dark glass under that. */
function tower(b: DistrictBuilder, ring: ReadonlyArray<Pt>, style: FacadeStyle, y0: number, H: number): void {
  const skin = new Skin(style);
  skin.prism(ring, y0, y0 + H, lamps(y0, H * 1.4, 0.55), y0);
  skin.mesh(b);
  roof(b, ring, y0 + H + 0.05, solid(b, 0x8f8b82, 0.9));
  footprintColliders(b, ring, y0, y0 + H, 3);
  const frame = new Pile();
  const band = new Pile();
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const yaw = Math.atan2(c[0] - a[0], c[1] - a[1]); // a box's long side (z) laid along the edge
    const x = (a[0] + c[0]) / 2;
    const z = (a[1] + c[1]) / 2;
    frame.add(new THREE.BoxGeometry(1.4, 2.8, len + 1.4), x, y0 + H + 1.1, z, 0, yaw);
    band.add(new THREE.BoxGeometry(0.5, 2.6, len + 0.2), x, y0 + H - 2.8, z, 0, yaw);
  }
  frame.mesh(b, solid(b, CREAM, 0.7), true);
  band.mesh(b, solid(b, BAND, 0.25, 0.4));
}

const SERIF = "700 #px Georgia, 'Times New Roman', serif";

const name = (color: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.clearRect(0, 0, w, h);
  for (let i = 0; i < HOUSE.length; i++) words(c, HOUSE[i], (w * (i + 0.5)) / HOUSE.length, h * 0.52, (w / HOUSE.length) * 0.9, h * 0.96, SERIF, color);
};

/** The same name read downward, for the end of a tower. */
const column = (color: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.clearRect(0, 0, w, h);
  for (let i = 0; i < HOUSE.length; i++) words(c, HOUSE[i], w / 2, (h * (i + 0.5)) / HOUSE.length, w * 0.96, (h / HOUSE.length) * 0.94, SERIF, color);
};

function* towers(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  tower(b, SAHARA_OSM['way/276426484'], TOWER, y0, 80);
  yield 'alexandria';
  // estimated: the map has no outline for these two
  tower(b, rect(1502, -3142, 96, 19), GLASS, y0, 88);
  yield 'marra';
  tower(b, rect(1428, -3128, 19, 46), TOWER, y0, 66);
  yield 'blanca';
  // big gold letters standing above the roofs, and down a white panel on the south end of the Alexandria Tower
  board(b, 62, 11, 1502, y0 + 95, -3132.6, 0, 9, name(BRONZE), 1.6, true);
  board(b, 62, 11, 1502, y0 + 95, -3151.4, Math.PI, 9, name(BRONZE), 1.6, true);
  board(b, 46, 9, 1482.9, y0 + 87, -3053.9, -Math.PI / 2 - 0.052, 10, name(BRONZE), 1.6, true);
  const yaw = -0.052;
  const [nx, nz] = [Math.sin(yaw), Math.cos(yaw)];
  const [ex, ez] = [1491, -3026.8]; // the middle of the south end
  const panel = new Pile();
  panel.add(new THREE.BoxGeometry(11, 84, 1.2), ex + nx * 0.6, y0 + 42, ez + nz * 0.6, 0, yaw);
  panel.mesh(b, solid(b, 0xece7db, 0.65), true);
  footprintColliders(b, rect(ex, ez + 0.6, 11, 1.2), y0, y0 + 6, 2);
  board(b, 9.4, 54, ex + nx * 1.3, y0 + 53, ez + nz * 1.3, yaw, 10, column(BRONZE), 1.6, true);
  yield 'names';
}

function* casino(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  // the round bulge in the map's outline is the porte-cochere: the curved entrance wall stands in its place
  const base = SAHARA_OSM['way/135453935'].filter(([x, z]) => !(x < 1356 && z > -3050 && z < -2984));
  base.splice(base.findIndex(([x, z]) => x === ENTRANCE_WALL[0][0] && z === ENTRANCE_WALL[0][1]) + 1, 0, ...ENTRANCE_WALL.slice(1));
  const skin = new Skin(CASINO);
  skin.prism(base, y0, y0 + 11, lamps(y0, 11, 0.6), y0);
  skin.mesh(b);
  roof(b, base, y0 + 11.05, solid(b, 0xa7a093, 0.9));
  footprintColliders(b, base, y0, y0 + 11, 2);
  yield 'casino';
  const block = new Skin(BLOCK);
  block.prism(SAHARA_OSM['way/543642782'], y0, y0 + 26, undefined, y0);
  block.mesh(b);
  roof(b, SAHARA_OSM['way/543642782'], y0 + 26.05, solid(b, 0x7d786f, 0.95));
  footprintColliders(b, SAHARA_OSM['way/543642782'], y0, y0 + 26, 5);
  yield 'block';
  // the bridge out over Paradise Road: a deck high enough for anything to drive under
  const span = new Skin(CASINO);
  span.prism(SAHARA_OSM['way/395428060'], y0 + 6.5, y0 + 11, undefined, y0 + 6.5);
  span.mesh(b);
  roof(b, SAHARA_OSM['way/395428060'], y0 + 11.05, solid(b, 0x8d877c, 0.95));
  yield 'bridge';
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(1450, -3040); // the block stands level
  b.zone('Sahara', 1295, 1620, -3180, -2910);
  b.building(1453, -3044, 280, 262, '#d9d2c3', 'Sahara');
  yield* towers(b, y0);
  yield* casino(b, y0);
  canopy(b, y0);
  yield 'canopy';
  signTower(b, y0);
  yield 'sign';
  yield* merge(b);
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID]; // already there: the true-size map registers every district file
  await ensureTerrain(BOUNDS); // `?terrain=` only: the ground under the block, before it exists
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: { x: 0, z: 0 },
    version: 1,
    estimate: { vertices: 60000, geometryMB: 3, canvasMB: 16 },
    build,
  });
  return [ID];
}
