// Harrah's, built by hand at true size on the map's footprints (`?district=heroHarrahs`): the white 35-storey tower with its
// stepped walls, the two lower wings, the red name on the end pylons, gold floodlight at night, and the low casino with its
// canopy on the Boulevard. None of its doors open yet, so no door is painted as open.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { lamps } from './heroCaesarsKit.ts';
import { HARRAHS_OSM } from './heroHarrahsMap.ts';
import { Pile, Skin, board, footprintColliders, glowing, merge, roof, solid, words, type FacadeStyle, type RGB } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';

const ID = 'hero-harrahs';
const BOUNDS = { minX: 18, maxX: 280, minZ: -575, maxZ: -405 };

const SLAB: FacadeStyle = { wall: '#e3dfd4', glass: '#5d6f80', trim: '#c9c4b6', pattern: 'punched', bayW: 3.3, floorH: 3.1, lit: 0.18, light: '#ffd590', rough: 0.75 };
const FRONT: FacadeStyle = { wall: '#cbb89a', glass: '#3b3f49', trim: '#e9dcc0', pattern: 'ribbon', bayW: 5, floorH: 4.6, lit: 0.45, light: '#ffc873' };

/** The towers glow gold all night. */
const gold =
  (from: number, H: number) =>
  (y: number): RGB => {
    const [r] = lamps(from, H * 1.6, 1.05)(y);
    return [r, r * 0.72, r * 0.2];
  };

/** The name in red script with its star. */
const script = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.clearRect(0, 0, w, h);
  words(c, "Harrah's", w * 0.47, h * 0.56, w * 0.88, h * 0.95, "italic 700 #px 'Trebuchet MS', 'Segoe UI', sans-serif", '#c8201e');
  c.fillStyle = '#e0562a';
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = h * (i % 2 ? 0.07 : 0.17);
    c.lineTo(w * 0.93 + Math.cos(a) * r, h * 0.2 + Math.sin(a) * r);
  }
  c.fill();
};

/** A white end pylon that stands above its roof, with the name on its outer face (nx, nz). */
function pylon(b: DistrictBuilder, white: Pile, x: number, z: number, nx: number, nz: number, y0: number, top: number, w: number): void {
  const yaw = Math.atan2(nx, nz);
  white.add(new THREE.BoxGeometry(w, 14, 5), x - nx * 2, y0 + top - 7, z - nz * 2, 0, yaw);
  white.add(new THREE.BoxGeometry(w * 0.66, top - 14, 1.2), x, y0 + (top - 14) / 2, z, 0, yaw);
  board(b, w * 1.1, w * 0.46, x + nx * 0.8, y0 + top - 6, z + nz * 0.8, yaw, 14, script, 2.4, true);
}

function* towers(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const white = new Pile();
  for (const [id, H, piers] of [['way/111367828', 103, false], ['way/128632721', 68, true], ['way/128632722', 68, true]] as const) {
    const ring = HARRAHS_OSM[id];
    const skin = new Skin(SLAB);
    skin.prism(ring, y0, y0 + H, gold(y0, H), y0);
    if (piers) skin.piers(ring, y0 + 14, y0 + H, 10, 0.5, 0.9, gold(y0, H));
    skin.mesh(b);
    roof(b, ring, y0 + H + 0.05, solid(b, 0xb6b1a4, 0.85));
    footprintColliders(b, ring, y0, y0 + H, 3);
    yield 'slab';
  }
  // the 35-storey tower: its point toward the Boulevard and its two arm ends
  pylon(b, white, 191, -496, -1, 0, y0, 109, 15);
  pylon(b, white, 269.8, -542, 1, 0, y0, 109, 18);
  pylon(b, white, 244.4, -459.6, 0.7, 0.714, y0, 109, 18);
  // the lower wings
  pylon(b, white, 94.3, -489, -1, 0, y0, 73, 17);
  pylon(b, white, 135, -564.8, 0, -1, y0, 73, 17);
  white.mesh(b, glowing(b, 0xe3dfd4, 0xd99a3c, 0.55), true);
  yield 'names';
}

/** The low casino and its front on the Boulevard. */
function* front(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const base = HARRAHS_OSM['way/128622185'];
  const skin = new Skin(FRONT);
  skin.prism(base, y0, y0 + 13, lamps(y0, 13, 0.55), y0);
  skin.mesh(b);
  roof(b, base, y0 + 13.05, solid(b, 0x9d968a, 0.9));
  footprintColliders(b, base, y0, y0 + 13, 4);
  yield 'casino';

  // a long canopy over the walk, striped like a carnival tent, on slim posts
  const x = 24;
  const red = new Pile();
  const cream = new Pile();
  const bulbs = new Pile();
  const posts = new Pile();
  for (let z = -548, i = 0; z <= -446; z += 3, i++) {
    (i % 2 ? red : cream).add(new THREE.BoxGeometry(9, 0.45, 3), x - 2, y0 + 7.4, z, 0, 0, 0.12);
    bulbs.add(new THREE.SphereGeometry(0.16, 6, 4), x - 6.6, y0 + 6.8, z - 0.8);
    bulbs.add(new THREE.SphereGeometry(0.16, 6, 4), x - 6.6, y0 + 6.8, z + 0.8);
  }
  for (let z = -514; z <= -446; z += 17) { // (none at the north end, where the road widens)
    posts.add(new THREE.CylinderGeometry(0.22, 0.26, 6.8, 8), x - 0.5, y0 + 3.4, z); // (the canopy overhangs: the road is close)
    b.collider(x - 0.8, x - 0.2, z - 0.3, z + 0.3, y0, y0 + 6.8, true);
  }
  red.mesh(b, glowing(b, 0xa8262c, 0xd02a30, 0.5));
  cream.mesh(b, glowing(b, 0xe8ddc0, 0xffd590, 0.5));
  bulbs.mesh(b, glowing(b, 0xfff0c0, 0xffd46a, 2.2, 0.15));
  // the name over the door stands on its own two posts
  for (const z of [-506, -488]) posts.add(new THREE.BoxGeometry(0.6, 14.5, 0.6), x - 2.4, y0 + 7.25, z);
  board(b, 24, 7, x - 3, y0 + 17, -497, -Math.PI / 2, 14, script, 2, true);
  board(b, 22, 2.6, x - 6.8, y0 + 8.9, -497, -Math.PI / 2, 14, (c, w, h) => {
    c.fillStyle = '#2a0f3c';
    c.fillRect(0, 0, w, h);
    words(c, 'CARNAVAL COURT', w / 2, h * 0.55, w * 0.95, h * 0.8, '700 #px Georgia, serif', '#ffd46a');
  }, 1.6);
  posts.mesh(b, solid(b, 0x8d8578, 0.6));
  yield 'canopy';
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(140, -495); // the block stands level
  b.zone("Harrah's", 20, 270, -570, -410);
  b.building(147, -500, 244, 150, '#d8d2c4', "Harrah's");
  yield* towers(b, y0);
  yield* front(b, y0);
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
    estimate: { vertices: 24000, geometryMB: 1, canvasMB: 2.8 }, // measured: 23,406 vertices, 0.9 MB, 2.7 MB of signs
    build,
  });
  return [ID];
}
