// Harrah's, built by hand at true size on the map's footprints (`?district=heroHarrahs`): the white 35-storey tower with its
// stepped walls, the two lower wings, the red name on the end pylons, gold floodlight at night, and the low casino with its
// ribbed front on the Boulevard (heroHarrahsFront.ts). Its two doors there are cut by the inside (insides.ts).
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { lamps } from './heroCaesarsKit.ts';
import { HARRAHS_OSM } from './heroHarrahsMap.ts';
import { Pile, Skin, footprintColliders, glowing, inside, merge, roof, solid, type FacadeStyle, type Pt, type RGB } from './heroNynyKit.ts';
import { FRONTED, harrahsStrip } from './heroHarrahsFront.ts';
import { HARRAHS_FONT } from './heroHarrahsSign.ts';
import { clearing } from './laneClear.ts';
import { finishLeds } from './ledBoards.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';

const ID = 'hero-harrahs';
const BOUNDS = { minX: 18, maxX: 280, minZ: -575, maxZ: -405 };

const SLAB: FacadeStyle = { wall: '#e3dfd4', glass: '#5d6f80', trim: '#c9c4b6', pattern: 'punched', bayW: 3.3, floorH: 3.1, lit: 0.18, light: '#ffd590', rough: 0.75 };
const SIDES: FacadeStyle = { wall: '#ddd5c5', glass: '#3b3f49', trim: '#efe8da', pattern: 'punched', bayW: 6.5, floorH: 4.4, lit: 0.3, light: '#ffc873' };

/** The towers glow gold all night. */
const gold =
  (from: number, H: number) =>
  (y: number): RGB => {
    const [r] = lamps(from, H * 1.6, 1.05)(y);
    return [r, r * 0.72, r * 0.2];
  };

interface Red {
  face: THREE.Material;
  edge: THREE.Material;
}

/** A white end pylon that stands above its roof, with the name on its outer face (nx, nz). */
function pylon(b: DistrictBuilder, white: Pile, red: Red, x: number, z: number, nx: number, nz: number, y0: number, top: number, w: number): void {
  const yaw = Math.atan2(nx, nz);
  white.add(new THREE.BoxGeometry(w, 14, 5), x - nx * 2, y0 + top - 7, z - nz * 2, 0, yaw);
  white.add(new THREE.BoxGeometry(w * 0.66, top - 14, 1.2), x, y0 + (top - 14) / 2, z, 0, yaw);
  const o = 0.62;
  hang(b, placed(solidWords("Harrah's", HARRAHS_FONT, w * 0.94, 5.6, 0.5), x + nx * o, y0 + top - 6.6, z + nz * o, yaw), red.face, red.edge);
}

function* towers(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const white = new Pile();
  const red: Red = { face: letterFace(b, { color: 0xc4201e, glow: 0xff3420, night: 0.92, day: 0.12 }), edge: solid(b, 0x7a1210, 0.5) };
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
  pylon(b, white, red, 191, -496, -1, 0, y0, 109, 15);
  pylon(b, white, red, 269.8, -542, 1, 0, y0, 109, 18);
  pylon(b, white, red, 244.4, -459.6, 0.7, 0.714, y0, 109, 18);
  // the lower wings
  pylon(b, white, red, 94.3, -489, -1, 0, y0, 73, 17);
  pylon(b, white, red, 135, -564.8, 0, -1, y0, 73, 17);
  white.mesh(b, glowing(b, 0xe3dfd4, 0xd99a3c, 0.55), true);
  yield 'names';
}

/** The low casino: plain walls round the back and the sides, and its front on the Boulevard. */
function* front(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const base = HARRAHS_OSM['way/128622185'];
  const skin = new Skin(SIDES);
  base.forEach((a, i) => {
    if (FRONTED.has(i)) return;
    const c = base[(i + 1) % base.length];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const n: Pt = [(c[1] - a[1]) / l, -(c[0] - a[0]) / l];
    const s = inside(base, (a[0] + c[0]) / 2 + n[0] * 0.2, (a[1] + c[1]) / 2 + n[1] * 0.2) ? -1 : 1;
    skin.wall(a, c, n[0] * s, n[1] * s, y0, y0 + 13, lamps(y0, 13, 0.55), y0);
  });
  skin.mesh(b);
  roof(b, base, y0 + 13.05, solid(b, 0x9d968a, 0.9));
  footprintColliders(b, base, y0, y0 + 13, 4);
  yield 'casino';
  yield* harrahsStrip(b, y0);
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(140, -495); // the block stands level
  b.zone("Harrah's", 20, 270, -570, -410);
  b.building(147, -500, 244, 150, '#d8d2c4', "Harrah's");
  yield* towers(b, y0);
  yield* front(b, y0);
  yield* merge(b);
  yield* finishLeds(b);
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
    estimate: { vertices: 37000, geometryMB: 1.4, canvasMB: 8 }, // measured: 34,864 vertices, 1.31 MB, 7 MB of painted canvas
    build,
  });
  return [ID];
}
