// Circus Circus, built by hand at true size on the map's footprints (`?district=heroCircus`): the white towers with the red
// lettering, the pink-and-white striped big tops over the front of the casino, the maroon porte-cochere, the red dome of the
// Adventuredome behind, Slots-A-Fun, and Lucky the Clown by the Boulevard (heroLucky.ts).
// None of its doors open yet, so no door is painted as open.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { lamps } from './heroCaesarsKit.ts';
import { bigTop, entranceCanopy, entranceTent } from './heroCircusFront.ts';
import { CIRCUS_OSM } from './heroCircusMap.ts';
import { lucky } from './heroLucky.ts';
import { Pile, Skin, board, canvasTexture, footprintColliders, glowing, inside, merge, rect, roof, solid, throughHaze, words, type FacadeStyle, type Pt } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';

const ID = 'hero-circus';
const BOUNDS = { minX: 405, maxX: 960, minZ: -2710, maxZ: -2300 };

const TOWER: FacadeStyle = { wall: '#ece9e1', glass: '#47525e', trim: '#d6d2c8', pattern: 'punched', bayW: 2.7, floorH: 3.0, lit: 0.2, light: '#ffd9a0', rough: 0.75 };
const CASINO: FacadeStyle = { wall: '#e9e3d4', glass: '#3f3a40', trim: '#c7a356', pattern: 'arch', bayW: 5.5, floorH: 6, lit: 0.55, light: '#ffc46a', fine: true };
const PLAIN: FacadeStyle = { wall: '#d9d3c6', glass: '#4b5159', trim: '#c2bcae', pattern: 'ribbon', bayW: 5, floorH: 3.8, lit: 0.2, light: '#ffdca6' };
const DOME: FacadeStyle = { wall: '#9c2a45', glass: '#b8476a', trim: '#d5708c', pattern: 'curtain', bayW: 4, floorH: 4, lit: 0.55, light: '#ff5d93', rough: 0.3, metal: 0.35 };

const PINK = 0xc2326a;

/** The name in one column, letter by letter, or in two lines, in red bulbs' colour. */
function letters(b: DistrictBuilder, x: number, y: number, z: number, nx: number, nz: number, w: number, h: number, stacked: boolean): void {
  board(
    b, w, h, x + nx * 1.1, y, z + nz * 1.1, Math.atan2(nx, nz), 10,
    (c, cw, ch) => {
      c.clearRect(0, 0, cw, ch);
      const red = '#c8101f';
      const font = "900 #px 'Arial Black', 'Segoe UI Black', Impact, sans-serif";
      if (!stacked) {
        words(c, 'CIRCUS', cw / 2, ch * 0.28, cw * 0.95, ch * 0.44, font, red);
        words(c, 'CIRCUS', cw / 2, ch * 0.74, cw * 0.95, ch * 0.44, font, red);
        return;
      }
      for (let i = 0; i < 6; i++) words(c, 'CIRCUS'[i], cw / 2, (ch * (i + 0.5)) / 6, cw * 0.96, (ch / 6) * 0.94, font, red);
    },
    1.8, true,
  );
}

function* towers(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  for (const [id, H] of [['way/135332955', 96], ['way/135332957', 93], ['way/135332956', 49], ['way/135332961', 46]] as const) {
    const ring = CIRCUS_OSM[id];
    const skin = new Skin(TOWER);
    skin.prism(ring, y0, y0 + H, lamps(y0, H * 1.5, 0.75), y0);
    skin.piers(ring, y0 + 12, y0 + H, 9, 0.4, 0.7, lamps(y0, H * 1.5, 0.75));
    skin.mesh(b);
    roof(b, ring, y0 + H + 0.05, solid(b, 0xa29d91, 0.9));
    footprintColliders(b, ring, y0, y0 + H, 3);
    // the little parapet that crowns each block
    const cap = new Pile();
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const c = ring[(i + 1) % ring.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      let nx = (c[1] - a[1]) / len;
      let nz = -(c[0] - a[0]) / len;
      if (inside(ring, (a[0] + c[0]) / 2 + nx * 0.2, (a[1] + c[1]) / 2 + nz * 0.2)) [nx, nz] = [-nx, -nz];
      cap.add(new THREE.BoxGeometry(len + 0.6, 3, 1), (a[0] + c[0]) / 2, y0 + H + 1.2, (a[1] + c[1]) / 2, 0, Math.atan2(nx, nz));
    }
    cap.mesh(b, solid(b, 0xf2efe8, 0.7), true);
    yield 'tower';
  }
  // the West Tower's long face looks east across the front: the name in two lines at the top
  letters(b, 666.6, y0 + 84.5, -2530.1, 0.888, 0.459, 46, 19, false); // high up, so the big top's own name stands clear under it
  // and down its south end, letter by letter
  letters(b, 637.4, y0 + 56, -2495.8, -0.455, 0.89, 10, 68, true);
  // the Skyrise Tower's east end
  letters(b, 756.1, y0 + 55, -2589.7, 0.85, 0.527, 10, 66, true);
  const stripe = new Pile();
  for (const [x, z, nx, nz, h] of [[637.4, -2495.8, -0.455, 0.89, 90], [756.1, -2589.7, 0.85, 0.527, 88]] as const)
    for (const side of [-6, 6]) stripe.add(new THREE.BoxGeometry(0.7, h, 0.9), x + nx * 0.6 - nz * side, y0 + 3 + h / 2, z + nz * 0.6 + nx * side, 0, Math.atan2(nx, nz));
  stripe.mesh(b, glowing(b, PINK, PINK, 0.8), true);
  yield 'names';
}

/** The casino that everything stands on, the big top at its front and the porte-cochere. */
function* front(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const base = CIRCUS_OSM['way/135332959'];
  const skin = new Skin(CASINO);
  skin.prism(base, y0, y0 + 11, lamps(y0, 11, 0.6), y0);
  skin.mesh(b);
  roof(b, base, y0 + 11.05, solid(b, 0xbdb6a8, 0.9));
  footprintColliders(b, base, y0, y0 + 11, 5);
  yield 'casino';
  for (const id of ['way/135332960', 'way/135332958'] as const) {
    const ring = CIRCUS_OSM[id];
    const low = new Skin(PLAIN);
    const H = id === 'way/135332960' ? 15 : 19;
    low.prism(ring, y0, y0 + H, lamps(y0, H, 0.35), y0);
    low.mesh(b);
    roof(b, ring, y0 + H + 0.05, solid(b, 0x99948a, 0.95));
    footprintColliders(b, ring, y0, y0 + H, 5);
    yield 'annex';
  }

  yield* entranceTent(b, y0, CASINO);
  // and a second, smaller tent behind it over the casino floor
  const back: Pt[] = Array.from({ length: 24 }, (_, i) => [778 + Math.cos((i / 24) * Math.PI * 2) * 22, -2452 + Math.sin((i / 24) * Math.PI * 2) * 22] as Pt);
  bigTop(b, back, y0, 11.2, 24, 24);
  yield 'big top';

  yield* entranceCanopy(b, y0);

  const slots = CIRCUS_OSM['way/180250495'];
  const low = new Skin(PLAIN);
  // one storey, as it is: Lucky stands up over it from the south
  low.prism(slots, y0, y0 + 6, lamps(y0, 6, 0.8), y0);
  low.mesh(b);
  roof(b, slots, y0 + 6.05, solid(b, 0x8d877c, 0.95));
  footprintColliders(b, slots, y0, y0 + 6, 4);
  // on the east end, facing the Boulevard
  board(
    b, 26, 3, 896 + 0.886 * 0.8, y0 + 4.3, -2322.7 + 0.462 * 0.8, Math.atan2(0.886, 0.462), 18,
    (c, w, h) => {
      c.fillStyle = '#5a1236';
      c.fillRect(0, 0, w, h);
      words(c, 'SLOTS-A-FUN', w / 2, h / 2, w * 0.92, h * 0.8, "800 #px 'Segoe UI', sans-serif", '#ffd34d');
    },
    1.6,
  );
  yield 'slots';
}

/** The Adventuredome: red glass walls and a low dome in steps, with pink ribs. */
function* dome(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const ring = CIRCUS_OSM['way/135448016'];
  const cx = 567;
  const cz = -2565;
  const scaled = (k: number): Pt[] => ring.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
  const skin = new Skin(DOME);
  skin.prism(ring, y0, y0 + 16, lamps(y0, 16, 0.5), y0);
  skin.mesh(b);
  footprintColliders(b, ring, y0, y0 + 16, 5);
  yield 'dome walls';
  const steps: ReadonlyArray<[number, number]> = [[1, 16], [0.82, 26], [0.58, 33], [0.3, 37], [0, 39]];
  const pos: number[] = [];
  const ribs = new Pile();
  for (let s = 0; s + 1 < steps.length; s++) {
    const [k0, h0] = steps[s];
    const [k1, h1] = steps[s + 1];
    const out = scaled(k0);
    const inn = scaled(k1);
    for (let i = 0; i < out.length; i++) {
      const j = (i + 1) % out.length;
      const P = (p: Pt, y: number) => pos.push(p[0], y0 + y, p[1]);
      P(out[i], h0), P(out[j], h0), P(inn[j], h1);
      P(out[i], h0), P(inn[j], h1), P(inn[i], h1);
      if (i % 5 === 0) ribs.bar(new THREE.Vector3(out[i][0], y0 + h0 + 0.4, out[i][1]), new THREE.Vector3(inn[i][0], y0 + h1 + 0.4, inn[i][1]), 0.8, 5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const glass = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ color: 0xa93252, roughness: 0.25, metalness: 0.45, emissive: 0xff2f78, emissiveIntensity: 0, side: THREE.DoubleSide })));
  b.nightGlow(glass, 0, 0.35);
  const mesh = new THREE.Mesh(g, glass);
  mesh.castShadow = true;
  b.add(mesh);
  ribs.mesh(b, glowing(b, 0xe08aa6, 0xff4f92, 0.6), true);
  yield 'dome';
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(750, -2500); // the block stands level
  b.zone('Circus Circus', 475, 960, -2710, -2300);
  b.building(686, -2528, 422, 276, '#e9e3d4', 'Circus Circus');
  yield* towers(b, y0);
  yield* front(b, y0);
  yield* dome(b, y0);
  // on the corner between the entrance drive and Circus Circus Drive, its two faces to the Boulevard's traffic
  yield* lucky(b, { x: 929.5, z: -2417, y0, ry: -0.48 });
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
    estimate: { vertices: 102000, geometryMB: 4, canvasMB: 33 },
    build,
  });
  return [ID];
}
