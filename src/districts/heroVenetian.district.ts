// The Venetian and the Palazzo, built by hand at true size on the map's footprints (`?district=heroVenetian`): the three hotel
// towers with their names, the low casinos and the convention halls, and the copy of Venice on the Boulevard. None of its doors
// open yet, so no door is painted as open.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { Roman, lamps } from './heroCaesarsKit.ts';
import { Skin, board, footprintColliders, merge, roof, solid, words, type FacadeStyle, type Pt, type RGB } from './heroNynyKit.ts';
import { venice } from './heroVenetianFront.ts';
import { VENETIAN_OSM } from './heroVenetianMap.ts';
import { clearing } from './laneClear.ts';

const ID = 'hero-venetian';
const BOUNDS = { minX: 70, maxX: 760, minZ: -1145, maxZ: -565 };

// cream walls and blue-grey glass, as photographed by day; the Palazzo is the warmer tan of the two. At night the floodlights turn both gold.
const SHAFT: FacadeStyle = { wall: '#e4d0a8', glass: '#3a5878', trim: '#efe8d6', pattern: 'piers', bayW: 4.6, floorH: 3.9, lit: 0.14, light: '#ffd292', rough: 0.55, metal: 0.15 };
const PALAZZO: FacadeStyle = { ...SHAFT, wall: '#cdb38a', glass: '#33506e' };
const CROWN: FacadeStyle = { wall: '#e4dac6', glass: '#2b3f55', trim: '#f4eee0', pattern: 'arch', bayW: 4.6, floorH: 7, lit: 0.3, light: '#ffd292' };
const PODIUM: FacadeStyle = { wall: '#dccdb0', glass: '#43464a', trim: '#f0e7d2', pattern: 'arch', bayW: 6, floorH: 6.5, lit: 0.18, light: '#ffcf8a' };
const EXPO: FacadeStyle = { wall: '#c9b699', glass: '#3c3d40', trim: '#bda98c', pattern: 'punched', bayW: 7, floorH: 6, lit: 0.04 };

/** The towers' floodlights are yellower than plain lamps. */
const gold = (from: number, reach: number, s: number) => (y: number): RGB => {
  const [r] = lamps(from, reach, s)(y);
  return [r, r * 0.9, r * 0.45];
};

/** Letters on a tower, bronze by day and lit gold at night. `stack` sets them one above another. */
function letters(b: DistrictBuilder, text: string, w: number, h: number, x: number, y: number, z: number, nx: number, nz: number, stack: boolean): void {
  board(
    b,
    w,
    h,
    x + nx * 0.3,
    y,
    z + nz * 0.3,
    Math.atan2(nx, nz),
    8,
    (c, cw, ch) => {
      c.clearRect(0, 0, cw, ch);
      const serif = "700 #px 'Times New Roman', Georgia, serif";
      if (!stack) words(c, text, cw / 2, ch * 0.55, cw * 0.98, ch, serif, '#452a12');
      else
        [...text].forEach((l, i) => words(c, l, cw / 2, (ch * (i + 0.5)) / text.length, cw, (ch / text.length) * 1.02, serif, '#8a6434'));
    },
    stack ? 4.5 : 6,
    true,
  );
}

/** A wing's end: the white-topped pavilion that stands a little above the rest, seen from its end face. */
interface End {
  x: number;
  z: number;
  nx: number;
  nz: number;
  w: number;
}

/** One hotel tower on its footprint. `H` is the published height. */
function tower(b: DistrictBuilder, t: Roman, skins: { shaft: Skin; crown: Skin }, ring: ReadonlyArray<Pt>, ends: ReadonlyArray<End>, y0: number, H: number): void {
  const eave = y0 + H - 5;
  skins.crown.prism(ring, y0, y0 + 14, lamps(y0, 18, 0.8), y0);
  skins.shaft.prism(ring, y0 + 14, eave - 14, gold(y0 + 14, H * 0.5, 0.75), y0 + 14);
  skins.shaft.piers(ring, y0 + 14, eave - 14, 9.2, 0.6, 1.3, gold(y0 + 14, H * 0.6, 0.9));
  skins.crown.prism(ring, eave - 14, eave, gold(eave - 14, 16, 0.9), eave - 14);
  t.cornice(ring, y0 + 14, 0.9, 1.1);
  t.cornice(ring, eave - 14, 1.1, 1.2);
  t.cornice(ring, eave, 1.7, 1.7);
  roof(b, ring, eave + 0.3, solid(b, 0xb9ab94, 0.85));
  for (const e of ends) {
    const yaw = Math.atan2(e.nx, e.nz);
    const px = e.x - e.nx * 5;
    const pz = e.z - e.nz * 5;
    t.stone.add(new THREE.BoxGeometry(e.w * 0.66, 8, 11.4), px, eave + 3, pz, 0, yaw);
    t.stone.add(new THREE.BoxGeometry(e.w * 0.66 + 1.8, 1.2, 13.2), px, eave + 7.4, pz, 0, yaw);
    // the flat pilaster up the middle of the end wall, where the name runs
    t.stone.add(new THREE.BoxGeometry(e.w * 0.32, H - 20, 1.8), e.x + e.nx * 0.5, y0 + 14 + (H - 20) / 2, e.z + e.nz * 0.5, 0, yaw);
  }
  footprintColliders(b, ring, y0, eave, 3);
}

/** The name running down a wing's end. */
const down = (b: DistrictBuilder, text: string, e: End, top: number, h: number) => letters(b, text, h / text.length, h, e.x + e.nx * 1.2, top - h / 2, e.z + e.nz * 1.2, e.nx, e.nz, true);

function* towers(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const t = new Roman(b);
  const s = { shaft: new Skin(SHAFT), crown: new Skin(CROWN) };
  const west: End = { x: 224.6, z: -737, nx: -1, nz: 0, w: 32 };
  const venetianEnds: End[] = [west, { x: 398.5, z: -797.5, nx: 0.707, nz: -0.707, w: 31 }, { x: 395.5, z: -672, nx: 0.707, nz: 0.707, w: 31 }];
  tower(b, t, s, VENETIAN_OSM['way/30618090'], venetianEnds, y0, 145);
  yield 'venetian tower';
  const venezia: End = { x: 218.8, z: -628, nx: -1, nz: 0, w: 46 };
  tower(b, t, s, VENETIAN_OSM['way/111322067'], [venezia], y0, 99);
  yield 'venezia tower';
  const warm = { shaft: new Skin(PALAZZO), crown: s.crown };
  const sw: End = { x: 372.2, z: -950.8, nx: -0.83, nz: 0.56, w: 30 };
  const north: End = { x: 453, z: -1094.5, nx: 0, nz: -1, w: 28 };
  const se: End = { x: 498.8, z: -974.5, nx: 0.87, nz: 0.49, w: 30 };
  tower(b, t, warm, VENETIAN_OSM['way/30424125'], [sw, north, se], y0, 196);
  yield 'palazzo tower';
  s.shaft.mesh(b);
  warm.shaft.mesh(b);
  s.crown.mesh(b);
  yield 'tower walls';
  // the fascia that carries the name across the top of the Boulevard end
  t.stone.add(new THREE.BoxGeometry(1, 7, 31), west.x - 0.5, y0 + 143, west.z);
  t.mesh();

  letters(b, 'VENETIAN', 52, 7, 273, y0 + 145 - 10, -753.5, 0, -1, false);
  letters(b, 'VENETIAN', 52, 7, 273, y0 + 145 - 10, -719.5, 0, 1, false);
  // across the top of the Boulevard end, where the real name runs
  letters(b, 'VENETIAN', 30, 6.4, west.x - 0.9, y0 + 143, west.z, -1, 0, false);
  down(b, 'PALAZZO', sw, y0 + 196 - 30, 70);
  down(b, 'PALAZZO', north, y0 + 196 - 30, 70);
  yield 'names';
}

/** The low buildings the towers stand on, and the halls behind. */
function* low(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const t = new Roman(b);
  const block = (style: FacadeStyle, id: string, H: number, roofColor: number, trim: boolean) => {
    const ring = VENETIAN_OSM[id];
    const skin = new Skin(style);
    skin.prism(ring, y0, y0 + H, lamps(y0, H, 0.5), y0);
    skin.mesh(b);
    if (trim) t.cornice(ring, y0 + H, 0.8, 1.2);
    roof(b, ring, y0 + H + 0.05, solid(b, roofColor, 0.9));
    footprintColliders(b, ring, y0, y0 + H, 4);
  };
  block(PODIUM, 'relation/7770314', 13, 0xb3a692, true);
  yield 'venetian casino';
  block(PODIUM, 'way/180584269', 18, 0xa89a86, true);
  yield 'palazzo casino';
  block(EXPO, 'way/111367819', 20, 0x9c968a, false);
  block(PODIUM, 'way/33996627', 16, 0xb9ab94, false);
  t.mesh();
  yield 'halls';
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(250, -750); // the block stands level
  b.zone('The Venetian', 80, 420, -930, -570);
  b.zone('The Palazzo', 270, 550, -1140, -930);
  b.building(317, -735, 184, 147, '#e4d0a8', 'The Venetian');
  b.building(437, -1022, 137, 156, '#c99c70', 'The Palazzo');
  b.building(121.5, -733.5, 17, 17, '#9c4a38', 'The Campanile');
  yield* towers(b, y0);
  yield* low(b, y0);
  yield* venice(b, y0);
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
    estimate: { vertices: 115000, geometryMB: 5.5, canvasMB: 6 }, // measured: 109,908 vertices, 4.8 MB, 5.2 MB of painted canvas
    build,
  });
  return [ID];
}
