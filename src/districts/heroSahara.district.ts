// The Sahara at true size (`?district=heroSahara`): the low pale casino with its gold trim, the round porte-cochere with its
// lit gold ribs, the tall sign with its screen by the Boulevard, and the hotel towers. The casino, the Alexandria Tower, the
// south block and the bridge stand on the map's footprints; the map does not outline the Marra and Blanca towers, so their
// places and sizes here are estimates. None of its doors open yet, so no door is painted as open.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { lamps } from './heroCaesarsKit.ts';
import { Pile, Skin, board, footprintColliders, glowing, merge, rect, roof, solid, words, type FacadeStyle, type Pt } from './heroNynyKit.ts';
import { SAHARA_OSM } from './heroSaharaMap.ts';
import { clearing } from './laneClear.ts';

const ID = 'hero-sahara';
const BOUNDS = { minX: 1295, maxX: 1620, minZ: -3180, maxZ: -2910 };

const TOWER: FacadeStyle = { wall: '#e6e1d6', glass: '#3f4a57', trim: '#cbc5b8', pattern: 'punched', bayW: 3.4, floorH: 3.2, lit: 0.22, light: '#ffd9a0', rough: 0.7 };
const GLASS: FacadeStyle = { wall: '#9fb2c2', glass: '#3d5a78', trim: '#d9dee2', pattern: 'ribbon', bayW: 3.4, floorH: 3.2, lit: 0.22, light: '#ffe2b4', rough: 0.35, metal: 0.3 };
const CASINO: FacadeStyle = { wall: '#d9d2c3', glass: '#35414f', trim: '#b79a5e', pattern: 'piers', bayW: 5, floorH: 5.5, lit: 0.35, light: '#ffcd7e' };
const BLOCK: FacadeStyle = { wall: '#cfc8b9', glass: '#3a3631', trim: '#e0d9ca', pattern: 'deck', bayW: 8, floorH: 3.2, lit: 0.3, light: '#f2e2b8', rough: 0.85 };

const DARK = 0x45423f;
const GOLD = 0xc9a45a;

/** A tower: its slab, the dark band that crowns it and the dark frame up each short end. */
function tower(b: DistrictBuilder, ring: ReadonlyArray<Pt>, style: FacadeStyle, y0: number, H: number): void {
  const skin = new Skin(style);
  skin.prism(ring, y0, y0 + H, lamps(y0, H * 1.4, 0.55), y0);
  skin.mesh(b);
  roof(b, ring, y0 + H + 0.05, solid(b, 0x8f8b82, 0.9));
  footprintColliders(b, ring, y0, y0 + H, 3);
  const frame = new Pile();
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const yaw = Math.atan2(c[0] - a[0], c[1] - a[1]); // a box's long side (z) laid along the edge
    const x = (a[0] + c[0]) / 2;
    const z = (a[1] + c[1]) / 2;
    frame.add(new THREE.BoxGeometry(1.2, 3.2, len + 1.2), x, y0 + H + 1.2, z, 0, yaw);
    if (len < 26) frame.add(new THREE.BoxGeometry(1.4, H, len * 0.42), x, y0 + H / 2, z, 0, yaw);
  }
  frame.mesh(b, solid(b, DARK, 0.7), true);
}

const name = (color: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.clearRect(0, 0, w, h);
  words(c, 'S A H A R A', w / 2, h * 0.52, w * 0.97, h * 0.92, "600 #px Georgia, 'Times New Roman', serif", color);
};

function* towers(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  tower(b, SAHARA_OSM['way/276426484'], TOWER, y0, 80);
  yield 'alexandria';
  // estimated: the map has no outline for these two
  tower(b, rect(1502, -3142, 96, 19), GLASS, y0, 88);
  yield 'marra';
  tower(b, rect(1428, -3128, 19, 46), TOWER, y0, 66);
  yield 'blanca';
  board(b, 44, 7, 1502, y0 + 82, -3132, 0, 9, name('#f4f1e8'), 1.7, true);
  board(b, 44, 7, 1502, y0 + 82, -3152, Math.PI, 9, name('#f4f1e8'), 1.7, true);
  board(b, 36, 6, 1482.5, y0 + 73, -3053.6, -Math.PI / 2 - 0.052, 10, name('#2b2a28'), 0.2, true);
  yield 'names';
}

function* casino(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  // the round bulge in the map's outline is the porte-cochere: nothing is walled in under it
  const base = SAHARA_OSM['way/135453935'].filter(([x, z]) => !(x < 1356 && z > -3050 && z < -2984));
  const skin = new Skin(CASINO);
  skin.prism(base, y0, y0 + 11, lamps(y0, 11, 0.6), y0);
  skin.mesh(b);
  roof(b, base, y0 + 11.05, solid(b, 0xa7a093, 0.9));
  footprintColliders(b, base, y0, y0 + 11, 5);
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

/** The round porte-cochere: a gold-ribbed disc on slim columns, lit from underneath. */
function* canopy(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const cx = 1336;
  const cz = -3016;
  const r = 29;
  const white = new Pile();
  white.add(new THREE.CylinderGeometry(r, r - 1.5, 2.2, 56), cx, y0 + 10.6, cz);
  white.mesh(b, solid(b, 0xe5ded0, 0.6), true);
  const gold = new Pile();
  for (const k of [0.99, 0.7, 0.42]) gold.add(new THREE.TorusGeometry(r * k, 0.5, 6, 72), cx, y0 + 9.3, cz, Math.PI / 2);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    for (const turn of [0.32, -0.32])
      gold.bar(new THREE.Vector3(cx + Math.cos(a) * r * 0.42, y0 + 9.2, cz + Math.sin(a) * r * 0.42), new THREE.Vector3(cx + Math.cos(a + turn) * r * 0.99, y0 + 9.2, cz + Math.sin(a + turn) * r * 0.99), 0.28, 4);
  }
  gold.mesh(b, glowing(b, GOLD, 0xffc766, 0.75), true);
  const posts = new Pile();
  for (const deg of [135, 165, 195, 225]) {
    const x = cx + Math.cos((deg * Math.PI) / 180) * (r - 4);
    const z = cz + Math.sin((deg * Math.PI) / 180) * (r - 4);
    posts.add(new THREE.CylinderGeometry(0.5, 0.5, 9.6, 10), x, y0 + 4.8, z);
    footprintColliders(b, rect(x, z, 1, 1), y0, y0 + 9.6, 1);
  }
  posts.mesh(b, glowing(b, 0xf0e8d8, 0xffd08a, 0.5), true);
  // the blue wall with its white lattice, behind the cars
  const blue = new Pile();
  blue.add(new THREE.BoxGeometry(0.5, 7, 60), 1356.6, y0 + 3.5, -3017);
  blue.mesh(b, glowing(b, 0x3458b0, 0x2f6bff, 0.7), true);
  const lattice = new Pile();
  for (let z2 = -3044; z2 < -2992; z2 += 6)
    for (const lean of [1, -1]) lattice.bar(new THREE.Vector3(1356.2, y0 + 0.3, z2 + (lean > 0 ? 0 : 6)), new THREE.Vector3(1356.2, y0 + 6.8, z2 + (lean > 0 ? 6 : 0)), 0.14, 4);
  lattice.mesh(b, glowing(b, 0xf4f1e8, 0xffffff, 0.6));
  yield 'canopy';
}

/** The tall sign by the Boulevard: a pale shaft, the name, and a screen at the top. Faces both ways along the road. */
function* pylon(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const x = 1322;
  const z = -2966;
  const shaft = new Pile();
  shaft.add(new THREE.BoxGeometry(12, 42, 3), x, y0 + 21, z);
  shaft.mesh(b, solid(b, 0xd3ccbd, 0.6), true);
  footprintColliders(b, rect(x, z, 12, 3), y0, y0 + 6, 2);
  for (const s of [1, -1]) {
    const ry = s > 0 ? 0 : Math.PI;
    board(
      b, 11, 17, x, y0 + 32, z + s * 1.7, ry, 16,
      (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#141b6e');
        g.addColorStop(0.6, '#6a1f8f');
        g.addColorStop(1, '#c23a6a');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        words(c, 'MAGIC', w / 2, h * 0.24, w * 0.9, h * 0.17, "900 #px 'Arial Black', Impact, sans-serif", '#ffffff');
        words(c, 'TONIGHT', w / 2, h * 0.43, w * 0.9, h * 0.13, "900 #px 'Arial Black', Impact, sans-serif", '#ffd34d');
        words(c, 'STEAK \u00b7 POOL', w / 2, h * 0.68, w * 0.85, h * 0.08, "600 #px 'Segoe UI', sans-serif", '#e8e6ff');
        words(c, 'CASINO', w / 2, h * 0.82, w * 0.85, h * 0.09, "600 #px 'Segoe UI', sans-serif", '#e8e6ff');
      },
      1.5,
    );
    board(b, 10.4, 3, x, y0 + 15, z + s * 1.7, ry, 30, name('#2b2a28'), 0.9, true);
  }
  yield 'sign';
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(1450, -3040); // the block stands level
  b.zone('Sahara', 1295, 1620, -3180, -2910);
  b.building(1453, -3044, 280, 262, '#d9d2c3', 'Sahara');
  yield* towers(b, y0);
  yield* casino(b, y0);
  yield* canopy(b, y0);
  yield* pylon(b, y0);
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
    estimate: { vertices: 20000, geometryMB: 1, canvasMB: 2.5 },
    build,
  });
  return [ID];
}
