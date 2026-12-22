// Resorts World, built by hand at true size on the map's footprints (`?district=heroResorts`): the two curved wings of dark red
// mirror glass, the bright red pylons at their ends and between them, the giant screen on the north-west wing, the four hotel
// names at the top, the white casino base, the theatre box and the sign on the Boulevard. None of its doors open yet, so no door
// is painted as open.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { lamps } from './heroCaesarsKit.ts';
import { RESORTS_OSM } from './heroResortsMap.ts';
import { Pile, Skin, board, footprintColliders, glowing, merge, roof, solid, words, type FacadeStyle, type Pt } from './heroNynyKit.ts';
import { HAND, giantScreen, resortsSign, roofNames } from './heroResortsSign.ts';
import { clearing } from './laneClear.ts';
import { finishLeds } from './ledBoards.ts';

const ID = 'hero-resorts';
const BOUNDS = { minX: 320, maxX: 806, minZ: -2390, maxZ: -1870 };
const H = 205;

const GLASS: FacadeStyle = { wall: '#5c1710', glass: '#641b10', trim: '#a4604a', pattern: 'banded', bayW: 2.6, floorH: 3.6, lit: 0.07, light: '#ffc98a', rough: 0.55 };
const BASE: FacadeStyle = { wall: '#e2ded6', glass: '#3c4650', trim: '#c9c2b6', pattern: 'ribbon', bayW: 6, floorH: 5.5, lit: 0.4, light: '#ffd9a0' };
const BOX: FacadeStyle = { wall: '#45444a', glass: '#201f24', trim: '#57565c', pattern: 'stone', bayW: 7, floorH: 8, lit: 0.04 };
const DECK: FacadeStyle = { wall: '#cfc9bf', glass: '#2c2824', trim: '#e2ddd3', pattern: 'deck', bayW: 6, floorH: 3.4, lit: 0.6, light: '#ffe0b0' };

/** The faces that look toward the Boulevard, from each wing's outer end to the middle (and on to the other end). */
const WEST_WING: Pt[] = [[471.1, -2217], [505.4, -2229.5], [536.3, -2235.2], [571, -2234.3]];
const EAST_WING: Pt[] = [[580.2, -2230], [587.9, -2212.2], [608.2, -2179], [627.5, -2155.5], [654.1, -2134.3]];

const length = (p: ReadonlyArray<Pt>) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);

/** The point `s` metres along a face, pushed `out` from it toward the Boulevard, and the way the face looks there. */
function along(path: ReadonlyArray<Pt>, s: number, out: number): { x: number; z: number; yaw: number } {
  let left = s;
  for (let i = 0; i + 1 < path.length; i++) {
    const [ax, az] = path[i];
    const [bx, bz] = path[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (left > len && i + 2 < path.length) {
      left -= len;
      continue;
    }
    const tx = (bx - ax) / len;
    const tz = (bz - az) / len;
    // both faces run west-to-east, so the Boulevard is on their right
    const nx = -tz;
    const nz = tx;
    return { x: ax + tx * left + nx * out, z: az + tz * left + nz * out, yaw: Math.atan2(nx, nz) };
  }
  throw new Error('resorts: a face needs two points');
}

/** The screen wraps the curve of the west wing. */
function screen(b: DistrictBuilder, y0: number): void {
  const total = length(WEST_WING);
  const from = 9;
  const span = total - 20;
  const lo = y0 + 42;
  const hi = y0 + 172;
  const steps = 24;
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < steps; i++) {
    const a = along(WEST_WING, from + (span * i) / steps, 1.6);
    const c = along(WEST_WING, from + (span * (i + 1)) / steps, 1.6);
    const u = i / steps;
    const v = (i + 1) / steps;
    pos.push(a.x, lo, a.z, c.x, lo, c.z, c.x, hi, c.z, a.x, lo, a.z, c.x, hi, c.z, a.x, hi, a.z);
    uv.push(u, 0, v, 0, v, 1, u, 0, v, 1, u, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  giantScreen(b, g, span, hi - lo);
}

function* towers(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const ring = RESORTS_OSM['way/316303708'];
  const skin = new Skin(GLASS);
  skin.prism(ring, y0, y0 + H, lamps(y0, 45, 0.3), y0);
  skin.mesh(b);
  roof(b, ring, y0 + H + 0.05, solid(b, 0x3a1410, 0.7));
  footprintColliders(b, ring, y0, y0 + H, 3);
  yield 'glass';

  // the red pylons: both ends and the joint in the middle
  const red = new Pile();
  const fin = (a: Pt, c: Pt, deep: number, top: number) => {
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
    red.add(new THREE.BoxGeometry(len + 3, top, deep), (a[0] + c[0]) / 2, y0 + top / 2, (a[1] + c[1]) / 2, 0, yaw);
  };
  fin([461, -2233.3], [471.1, -2217], 7, H + 8);
  fin([685, -2142.5], [674.4, -2122.8], 7, H + 8);
  fin([569, -2236], [582, -2229], 13, H + 5);
  red.mesh(b, glowing(b, 0xd8141c, 0xe01018, 0.55, 0.06), true);

  // the lamp line round the roof
  const line = new Pile();
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    line.bar(new THREE.Vector3(a[0], y0 + H + 0.6, a[1]), new THREE.Vector3(c[0], y0 + H + 0.6, c[1]), 0.7, 5);
  }
  line.mesh(b, glowing(b, 0xc81820, 0xff2030, 1.8, 0.05));
  yield 'pylons';

  screen(b, y0);
  const cutOut = roofNames(b);
  const name = (path: ReadonlyArray<Pt>, s: number, w: number, h: number, text: string, font = "700 #px Georgia, serif") => {
    const p = along(path, s, 1.8);
    cutOut(text, font, p.x, y0 + H - 9, p.z, p.yaw, w, h);
  };
  name(WEST_WING, 31, 46, 12, 'Resorts World', HAND);
  name(WEST_WING, length(WEST_WING) - 20, 25, 7.5, 'Hilton');
  name(EAST_WING, 27, 40, 5.4, 'CROCKFORDS');
  name(EAST_WING, length(EAST_WING) - 20, 28, 5.8, 'CONRAD');
  yield 'names';
}

/** The casino base, the theatre box and the garage behind. */
function* podiums(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const tops = solid(b, 0xbdb7ac, 0.85);
  for (const [id, height, style] of [
    ['way/972129019', 22, BASE],
    ['way/972129022', 34, BOX],
    ['way/972129020', 24, DECK],
  ] as const) {
    const ring = RESORTS_OSM[id];
    const skin = new Skin(style);
    skin.prism(ring, y0, y0 + height, lamps(y0, height, 0.3), y0);
    skin.mesh(b);
    roof(b, ring, y0 + height + 0.05, tops);
    footprintColliders(b, ring, y0, y0 + height, 4);
    yield 'base';
  }
  // the red band round the foot of the casino
  const band = new Pile();
  const base = RESORTS_OSM['way/972129019'];
  for (let i = 0; i < base.length; i++) {
    const a = base[i];
    const c = base[(i + 1) % base.length];
    band.bar(new THREE.Vector3(a[0], y0 + 7, a[1]), new THREE.Vector3(c[0], y0 + 7, c[1]), 0.8, 4);
  }
  band.mesh(b, glowing(b, 0xb81820, 0xe01822, 0.9, 0.04));
  // the RW on the theatre's street face
  const [a, c] = [RESORTS_OSM['way/972129022'][3], RESORTS_OSM['way/972129022'][4]];
  const mx = (a[0] + c[0]) / 2;
  const mz = (a[1] + c[1]) / 2;
  const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  // square to the wall, on the side that looks south-west to the street
  const flip = c[1] - a[1] > 0 ? -1 : 1;
  const nx = (flip * (c[1] - a[1])) / len;
  const nz = (-flip * (c[0] - a[0])) / len;
  board(b, 22, 22, mx + nx * 1.4, y0 + 19, mz + nz * 1.4, Math.atan2(nx, nz), 9, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#d5202a';
    g.lineWidth = w * 0.05;
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
    g.stroke();
    words(g, 'RW', w / 2, h * 0.53, w * 0.7, h * 0.5, 'italic 700 #px Georgia, serif', '#d5202a');
  }, 0.88, true);
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(560, -2130); // the resort stands level
  b.zone('Resorts World', 340, 750, -2380, -1880);
  b.building(560, -2110, 380, 440, '#8a2018', 'Resorts World');
  yield* towers(b, y0);
  yield* podiums(b, y0);
  resortsSign(b, y0);
  yield 'sign';
  yield* merge(b);
  yield* finishLeds(b);
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID]; // already there: the true-size map registers every district file
  await ensureTerrain(BOUNDS); // `?terrain=` only: the ground under the resort, before it exists
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: { x: 0, z: 0 },
    version: 1,
    estimate: { vertices: 21000, geometryMB: 0.8, canvasMB: 14 }, // measured: 20,326 vertices, 0.7 MB, 13.6 MB of facade, screen and sign canvases
    build,
  });
  return [ID];
}
