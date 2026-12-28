// The Shelby Heritage Center (`?district=heroShelby`), after photographs: white ribbed walls on a foot of gray block, the navy double stripe that begins in checkers at the
// corner, the round sign with the snake, black glass offices, palms and pylons in the court; and within, the dark hall with its row of roadsters. Every car in it can be driven
// away, through the glass front that stands open. Where: shelbyPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { GROUND_NIGHT, lampLit } from '../world/groundGlow.ts';
import { YARD_TILE_M, paintGroundPictures, yardTexture } from '../world/stripGround.ts';
import './heroShelbyMenu.ts';
import { buildBeds } from './airportBeds.ts';
import { chance } from './airportPlan.ts';
import type { Plant } from './airportPlan.ts';
import { HAND_FONT, SANS_FONT, words } from './boneyardKit.ts';
import { clear, flagpole, raised, shade } from './civicKit.ts';
import { showCars } from './exhibitCars.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, sheetOf, solid, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P3 } from './heroFaces.ts';
import { boulder } from './heroNorthKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { collector, roof } from './mandalayHeroKit.ts';
import type { Pt } from './mandalayHeroKit.ts';
import { fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { FAN, plant } from './plantingKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import * as S from './shelbyPlan.ts';

const ME = S.SHELBY;
const O = ME.origin;
const W = new Frame(-O.x, -O.z, 0);
const { HALL: H, OFFICES: Q, SHOW, FRONT, FOOT } = S;
const WHITE = 0xe9eae6;
const GAP = 0xcfd1ce;
const BLOCK = 0x9b9791;
const BELT = 0x4a4744;
const NAVY = 0x1b2a5c;
const BLUE = 0x1d4fb0;
const BLACK = 0x131417;
const FRAME = 0x1c1e21;

/** The four walls as somebody outside sees them, each from its left end. West runs south, north runs west. */
const WEST = new Frame(H.x0 - O.x, H.z0 - O.z, -Math.PI / 2);
const NORTH = new Frame(H.x1 - O.x, H.z0 - O.z, Math.PI);
const EAST = new Frame(H.x1 - O.x, H.z1 - O.z, Math.PI / 2);
const SOUTH = new Frame(H.x0 - O.x, H.z1 - O.z, 0);
const [LONG, WIDE] = [H.z1 - H.z0, H.x1 - H.x0];
/** The front's middle, and the offices, along the west wall. */
const DOOR_U = FRONT.z - H.z0;

const panes = new WeakMap<DistrictBuilder, Faces>();
const glassOf = (b: DistrictBuilder): Faces => {
  let f = panes.get(b);
  if (!f) panes.set(b, (f = new Faces()));
  return f;
};

// ---- the ground

function* ground(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  yield* paintGroundPictures(); // (a band at a time, if nobody has yet)
  const lay = collector();
  const asphalt = b.nightGlow(b.res.material(lampLit(addGroundDetail(new THREE.MeshStandardMaterial({ map: yardTexture(b.res), color: 0x97989c, roughness: 1, ...SITE_PAVING }), { kind: 'asphalt', wear: 0.5 }))), 0, GROUND_NIGHT);
  for (const [x0, x1, z0, z1] of S.YARDS) {
    const flat = roof([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]): Pt => [x - O.x, z - O.z]), -0.02);
    const uv = flat.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 8) / YARD_TILE_M, (uv.getY(i) * 8) / YARD_TILE_M);
    lay.put(flat, asphalt, false);
  }
  lay.done(b);
  yield 'shelby yard';
  plazaFloors(b, [S.COURT], { base: '#b9b6ad', joint: '#8d8a83', along: [0, 1], slabs: 3, metres: 9 }, 0.006);
  yield 'shelby court';
  const plants: Plant[] = [];
  for (const [i, [x0, x1, z0, z1]] of S.BEDS.entries()) {
    box(k.plain, W, x0, x1, 0, 0.09, z0, z1, 0xb98d62, false);
    for (const [a, c, d, e] of [[x0 - 0.16, x1 + 0.16, z0 - 0.16, z0], [x0 - 0.16, x1 + 0.16, z1, z1 + 0.16], [x0 - 0.16, x0, z0, z1], [x1, x1 + 0.16, z0, z1]]) box(k.plain, W, a, c, 0, 0.15, d, e, 0xb7b3a9, false);
    const area = (x1 - x0) * (z1 - z0);
    for (let n = 0, m = Math.round(area * 0.3); n < m; n++) {
      const [x, z, r] = [x0 + 0.5 + chance(x0 + n, z0, 81) * (x1 - x0 - 1), z0 + 0.5 + chance(x0, z0 + n, 82) * (z1 - z0 - 1), 0.26 + chance(x0 + n, z1, 83) * 0.3];
      if ([...S.PALMS, S.FLAG].some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.5 + r)) continue;
      plants.push({ x, z, palm: false, r, seed: n * 5 + i });
    }
    for (let n = 0; n < 4; n++) boulder(k.plain, x0 + 0.8 + chance(x0 + n, z0, 85) * (x1 - x0 - 1.6) - O.x, z0 + 0.8 + chance(x0, z0 + n, 86) * (z1 - z0 - 1.6) - O.z, 0.3 + (n % 3) * 0.12, n * 3 + i, 0xb59a7c);
  }
  yield 'shelby beds';
  yield* buildBeds(b, plants, [O.x, O.z]);
  yield* plant(b, S.PALMS.flatMap(([x, z, h]) => [FAN, x, z, h]), O);
}

// ---- the hall from outside

/** A stretch of the wall: the block foot, the dark ribbed belt, the white metal with its standing ribs. */
function skin(k: Kit, F: Frame, u0: number, u1: number, y0 = 0): void {
  if (y0 < FOOT.block) wall(k.stone, F, u0, 0, u1, 0, y0, FOOT.block, BLOCK);
  if (y0 < FOOT.belt) {
    wall(k.plain, F, u0, 0, u1, 0, Math.max(y0, FOOT.block), FOOT.belt, BELT);
    for (let u = u0 + 0.2; u < u1; u += 0.4) box(k.plain, F, u - 0.05, u + 0.05, Math.max(y0, FOOT.block), FOOT.belt, 0, 0.05, shade(BELT, 0.8), false);
  }
  const low = Math.max(y0, FOOT.belt);
  wall(k.plain, F, u0, 0, u1, 0, low, H.h, WHITE);
  for (let u = Math.ceil(u0 / 0.62) * 0.62; u < u1; u += 0.62) box(k.plain, F, u - 0.04, u + 0.04, low, H.h, 0, 0.045, GAP, false);
}
const PAIR = [[6.35, 7.1], [7.3, 8.05]] as const;
/** The navy stripes along a wall, the ribs showing through as a darker line. */
function stripes(k: Kit, F: Frame, u0: number, u1: number): void {
  for (const [y0, y1] of PAIR) {
    box(k.plain, F, u0, u1, y0, y1, 0, 0.06, NAVY, false);
    for (let u = Math.ceil(u0 / 0.62) * 0.62; u < u1; u += 0.62) box(k.plain, F, u - 0.03, u + 0.03, y0, y1, 0.06, 0.075, shade(NAVY, 0.74), false);
  }
}
/** The round sign: a black rim, red, white, the snake, and the name on its red bar. */
function roundel(k: Kit, F: Frame, u: number, y: number, r: number): void {
  const n = 36;
  const at = (a: number, q: number, v: number): P3 => F.p(u + Math.cos(a) * q, y + Math.sin(a) * q, v);
  for (let i = 0; i < n; i++) {
    const [a, c] = [(i * 2 * Math.PI) / n, ((i + 1) * 2 * Math.PI) / n];
    k.plain.quad(at(c, r, 0), at(a, r, 0), at(a, r, 0.36), at(c, r, 0.36), BLACK, 0, 0, 0, 0);
    for (const [p, q, color] of [[r, r * 0.93, BLACK], [r * 0.93, r * 0.76, 0xc01f2c], [r * 0.76, 0, 0xf2f2ee]] as const) k.lamp.quad(at(a, q, 0.36), at(a, p, 0.36), at(c, p, 0.36), at(c, q, 0.36), color, 0, 0, 0, 0);
  }
  const HOOD = [[-0.66, 0.05], [-0.5, 0.1], [-0.3, 0.13], [-0.12, 0.2], [0.1, 0.29], [0.28, 0.33], [0.42, 0.25], [0.54, 0.13], [0.66, 0.09]] as const;
  for (let i = 1; i < HOOD.length; i++) {
    const [[ya, wa], [yc, wc]] = [HOOD[i - 1], HOOD[i]];
    k.lamp.quad(F.p(u - wa * r, y + ya * r, 0.375), F.p(u + wa * r, y + ya * r, 0.375), F.p(u + wc * r, y + yc * r, 0.375), F.p(u - wc * r, y + yc * r, 0.375), i % 2 ? 0x2a4a86 : 0x5b79ad, 0, 0, 0, 0);
  }
  box(k.lamp, F, u - r * 0.86, u + r * 0.86, y - r * 0.2, y + r * 0.2, 0.36, 0.4, 0xc01f2c, false);
  raised(k, F, words('SHELBY', SANS_FONT, r * 1.36, r * 0.27), u, y, 0.4, 0.02, 0xffffff, 0xffffff);
}
/** A number or a word standing off a wall, its dark backing showing round it. */
const letters = (k: Kit, F: Frame, text: string, u: number, y: number, w: number, h: number, face = 0x2450a6, v = 0.05): void => raised(k, F, words(text, SANS_FONT, w, h), u, y, v, 0.2, face, 0xe7e8ea);

const shutter: Paint = (g, w, h) => {
  fill(g, '#b9bcbc', 0, 0, w, h);
  for (let y = 0; y < h; y += 7) fill(g, '#9a9e9f', 0, y, w, 2);
};
const steelDoor: Paint = (g, w, h) => {
  fill(g, '#e4e4de', 0, 0, w, h);
  g.strokeStyle = '#8e8f8b';
  g.lineWidth = 4;
  g.strokeRect(2, 2, w - 4, h - 4);
  fill(g, '#55585b', w * 0.8, h * 0.5, w * 0.08, h * 0.03);
};
const blackGlass = (cols: number): Paint => (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, w, h);
  for (const [t, c] of (dark ? [[0, '#5d4a30'], [0.5, '#2c2419'], [1, '#15120e']] : [[0, '#39434d'], [0.45, '#14181d'], [1, '#07090b']]) as [number, string][]) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2b2e33';
  for (let i = 0; i <= cols; i++) g.fillRect((w * i) / cols - 2, 0, 4, h);
  g.fillRect(0, h * 0.66, w, 4);
};

function* shell(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [d0, d1] = [DOOR_U - FRONT.wide / 2, DOOR_U + FRONT.wide / 2];
  // west: round the glass front, and over the offices
  const [q0, q1] = [Q.z0 - H.z0, Q.z1 - H.z0];
  skin(k, WEST, 0, d0);
  skin(k, WEST, d0, d1, FRONT.high);
  skin(k, WEST, d1, q0);
  skin(k, WEST, q0, q1, Q.h);
  skin(k, WEST, q1, LONG);
  skin(k, NORTH, 0, WIDE);
  yield 'shelby walls';
  skin(k, EAST, 0, LONG);
  skin(k, SOUTH, 0, WIDE);
  for (const [F, len] of [[WEST, LONG], [NORTH, WIDE], [EAST, LONG], [SOUTH, WIDE]] as const) box(k.plain, F, -0.1, len + 0.1, H.h, H.h + 0.18, -0.3, 0.12, GAP);
  k.plain.flat([[H.x0, H.z0], [H.x0, H.z1], [H.x1, H.z1], [H.x1, H.z0]].map(([x, z]) => W.g(x, z)), H.h, true, 0xd9dad6);
  for (let i = 0; i < 14; i++) {
    const [x, z] = [H.x0 + 9 + (i % 5) * 19, H.z0 + 14 + Math.floor(i / 5) * 40];
    box(k.plain, W, x - 1.3, x + 1.3, H.h, H.h + 1.2, z - 0.9, z + 0.9, 0xc6cacc, false);
    box(k.metal, W, x - 0.8, x + 0.8, H.h + 1.2, H.h + 1.32, z - 0.6, z + 0.6, 0x5c6166, false);
  }
  yield 'shelby far walls';
  // the stripes, begun in checkers at the corner; the signs
  for (const [y0, y1] of [PAIR[0], PAIR[1]]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) box(k.plain, WEST, 0.5 + i * 0.4, 0.9 + i * 0.4, y0 + ((y1 - y0) * j) / 2, y0 + ((y1 - y0) * (j + 1)) / 2, 0, 0.06, NAVY, false);
  stripes(k, WEST, 1.7, 47);
  stripes(k, NORTH, 1, WIDE - 27.6);
  roundel(k, NORTH, WIDE - 24.4, 6.5, 2.1);
  letters(k, NORTH, 'SHELBY', WIDE - 13.2, 7.3, 15.6, 2.1);
  letters(k, NORTH, 'AMERICAN', WIDE - 13.8, 4.9, 12.2, 1.35);
  letters(k, NORTH, '6405', WIDE - 1.9, 3.1, 2.3, 0.74);
  roundel(k, WEST, 52.4, 7.1, 1.35);
  letters(k, WEST, 'SHELBY AMERICAN', 66, 7.1, 21, 1.5);
  yield 'shelby signs';
  raised(k, WEST, words('Carroll Shelby', HAND_FONT, 7.4, 1.35), DOOR_U + 0.4, 5.72, 0.02, 0.09, 0xb01c28, 0x8c1520, k.plain);
  letters(k, WEST, 'SHELBY', DOOR_U + 0.4, 4.86, 5.4, 0.78, 0x24386f);
  raised(k, WEST, words('HERITAGE CENTER', SANS_FONT, 5.2, 0.3), DOOR_U + 0.4, 4.22, 0.02, 0.07, 0x24386f, 0x24386f, k.plain);
  // shut shutters and steel doors
  const roll = k.art.cell(120, 120, shutter);
  const steel = k.art.cell(80, 140, steelDoor);
  for (const [F, u] of [[NORTH, 30], [NORTH, 44], [EAST, 22], [EAST, 60], [EAST, 98], [SOUTH, 26], [SOUTH, 70]] as const) hangCell(k.art, roll, F, u, 0.02, 4.4, 4.3, 0.07);
  for (const [F, u] of [[NORTH, 50], [WEST, 74], [WEST, 96], [EAST, 40], [SOUTH, 50]] as const) hangCell(k.art, steel, F, u, 0.02, 1.15, 2.25, 0.07);
  for (const [F, u] of [[NORTH, WIDE - 20], [NORTH, WIDE - 6], [NORTH, 36], [WEST, 3], [WEST, 80], [WEST, 104], [EAST, 30], [EAST, 80], [SOUTH, 40]] as const) {
    k.metal.bar(F.p(u, H.h, 0), F.p(u, H.h + 0.55, 0.9), 0.08, 0x3a3d41);
    box(k.lamp, F, u - 0.35, u + 0.35, H.h + 0.4, H.h + 0.62, 0.8, 1.05, 0xfff3d8);
  }
  yield 'shelby doors';
  // the offices: black glass from the ground to the eaves
  const F = [[new Frame(Q.x0 - O.x, Q.z0 - O.z, -Math.PI / 2), Q.z1 - Q.z0], [new Frame(Q.x1 - O.x, Q.z0 - O.z, Math.PI), Q.x1 - Q.x0], [new Frame(Q.x0 - O.x, Q.z1 - O.z, 0), Q.x1 - Q.x0]] as const;
  for (const [G, len] of F) {
    const n = Math.max(1, Math.round(len / 9));
    const cell = k.art.cell(420, 220, blackGlass(6));
    wall(k.plain, G, 0, 0, len, 0, 0, Q.h, 0x0f1114);
    for (let i = 0; i < n; i++) hangCell(k.art, cell, G, (len * (i + 0.5)) / n, 0.12, len / n, Q.h - 0.5, 0.03);
    box(k.metal, G, 0, len, Q.h - 0.36, Q.h + 0.35, 0, 0.12, FRAME, false);
  }
  k.plain.flat([[Q.x0, Q.z0], [Q.x0, Q.z1], [Q.x1, Q.z1], [Q.x1, Q.z0]].map(([x, z]) => W.g(x, z)), Q.h, true, 0x8d9092);
  letters(k, F[1][0], '6405', 10.6, 3.1, 1.9, 0.6, 0xf4f4f0, 0.05);
  solid(b, W, Q.x0, Q.x1, Q.z0, Q.z1, 0, Q.h + 0.35);
  yield 'shelby offices';
  // the glass front: a black frame, panes, the four leaves folded back beside the opening
  const G = WEST;
  const half = FRONT.open / 2;
  const pane = glassOf(b);
  for (const [u0, u1] of [[d0, DOOR_U - half], [DOOR_U + half, d1]]) {
    pane.quad(G.p(u0, 0.1, -0.2), G.p(u1, 0.1, -0.2), G.p(u1, FRONT.high, -0.2), G.p(u0, FRONT.high, -0.2), 0xffffff);
    for (let i = 0; i <= 3; i++) box(k.metal, G, u0 + ((u1 - u0) * i) / 3 - 0.05, u0 + ((u1 - u0) * i) / 3 + 0.05, 0, FRONT.high, -0.26, -0.14, FRAME, false);
    box(k.metal, G, u0, u1, 0, 0.12, -0.28, -0.12, FRAME, false);
    solid(b, G, u0, u1, -0.3, -0.1, 0, FRONT.high);
  }
  box(k.metal, G, d0, d1, 2.9, FRONT.high, -0.4, 0.06, FRAME);
  letters(k, G, '6405', DOOR_U + 4.4, 3.2, 1.3, 0.38, 0xf4f4f0, 0.07);
  letters(k, G, 'MUSEUM  FREE', DOOR_U - 0.1, 3.2, 3.6, 0.3, 0xf4f4f0, 0.07);
  b.light(0xffe3b8, 26, 22, ...G.p(DOOR_U, 4.2, 5), 0);
  b.light(0xffe3b8, 22, 26, ...NORTH.p(WIDE - 14, 5.4, 6), 0);
  yield 'shelby front';
  // what is solid: thin walls round the exhibition, everything else as one
  const [E0, Z1, t] = [SHOW.x1, SHOW.z1, 0.4];
  solid(b, W, H.x0, H.x0 + t, H.z0, FRONT.z - FRONT.wide / 2, 0, H.h);
  solid(b, W, H.x0, H.x0 + t, FRONT.z + FRONT.wide / 2, Z1, 0, H.h);
  solid(b, W, H.x0, H.x0 + t, FRONT.z - FRONT.wide / 2, FRONT.z + FRONT.wide / 2, 2.9, H.h);
  solid(b, W, H.x0, E0, H.z0, H.z0 + t, 0, H.h);
  solid(b, W, E0, H.x1, H.z0, H.z1, 0, H.h);
  solid(b, W, H.x0, E0, Z1, H.z1, 0, H.h);
  b.collider(H.x0 - O.x, E0 - O.x, H.z0 - O.z, Z1 - O.z, SHOW.h, H.h, false);
}

// ---- the court

function* court(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [fx, fz] = S.FLAG;
  flagpole(k, W, fx, fz, 0.09, 11, 2.4);
  solid(b, W, fx - 0.1, fx + 0.1, fz - 0.1, fz + 0.1, 0, 11);
  for (const [i, [x, z, color, text]] of S.PYLONS.entries()) {
    const P = new Frame(x - O.x, z - O.z, 0.5 + i * 0.35);
    const cell = k.art.cell(96, 420, (g, w, h) => {
      fill(g, color, 0, 0, w, h);
      fill(g, '#ffffff', w * 0.06, 0, w * 0.035, h);
      fill(g, '#ffffff', w * 0.9, 0, w * 0.035, h);
      type(g, text, w * 0.5, h * 0.5, h * 0.86, w * 0.5, { color: '#ffffff', turn: -Math.PI / 2 });
    });
    box(k.plain, P, -0.62, 0.62, 0, 0.12, -0.62, 0.62, 0x3b3d41, false);
    box(k.plain, P, -0.5, 0.5, 0.12, 4.5, -0.5, 0.5, 0x202226, false);
    for (let s = 0; s < 4; s++) hangCell(k.art, cell, P.turn(0, 0, (s * Math.PI) / 2), 0, 0.14, 0.98, 4.34, 0.51);
    solid(b, P, -0.5, 0.5, -0.5, 0.5, 0, 4.5);
  }
  yield 'shelby court signs';
  for (const u of [5.2, 17.6]) {
    box(k.plain, WEST, u - 0.8, u + 0.8, 0.4, 0.48, 0.35, 0.8, 0x7a5030);
    for (const s of [-0.6, 0.6]) box(k.metal, WEST, u + s - 0.04, u + s + 0.04, 0, 0.4, 0.4, 0.75, 0x2a2c30, false);
    solid(b, WEST, u - 0.8, u + 0.8, 0.35, 0.8, 0, 0.48, false);
    const [x, z] = WEST.g(u, 0.58);
    b.seat({ kind: 'bench', x, y: 0, z, h: 0.48, yaw: -Math.PI / 2, furniture: true, reach: 1.5 });
  }
  yield 'shelby benches';
}

// ---- the exhibition

/** An old photograph: a car on a grid, a man in a hat beside it, a crowd behind the hay. No two alike. */
const photo = (seed: number): Paint => (g, w, h) => {
  const r = (n: number): number => chance(seed * 13 + n, seed, 87);
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, `hsl(0 0% ${62 + r(1) * 26}%)`);
  sky.addColorStop(0.55, `hsl(0 0% ${44 + r(2) * 20}%)`);
  sky.addColorStop(1, `hsl(0 0% ${22 + r(3) * 14}%)`);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `hsl(0 0% ${18 + r(10 + i) * 34}%)`;
    g.beginPath();
    g.arc((i + r(40 + i)) * (w / 26), h * (0.42 + r(70 + i) * 0.05), h * 0.045, 0, 7);
    g.fill();
    g.fillRect((i + r(40 + i)) * (w / 26) - h * 0.04, h * 0.46, h * 0.08, h * 0.14);
  }
  const [cx, cy, s] = [w * (0.42 + r(4) * 0.2), h * 0.76, w * (0.27 + r(5) * 0.07)];
  const face = r(6) < 0.5 ? 1 : -1;
  const tone = 24 + r(7) * 58;
  g.save();
  g.translate(cx, cy);
  g.scale(face, 1);
  g.fillStyle = 'rgba(0,0,0,0.5)';
  g.beginPath();
  g.ellipse(0, s * 0.17, s * 1.05, s * 0.07, 0, 0, 7);
  g.fill();
  g.fillStyle = `hsl(0 0% ${tone}%)`;
  g.beginPath();
  g.moveTo(-s, s * 0.08);
  g.bezierCurveTo(-s * 1.02, -s * 0.22, -s * 0.62, -s * 0.3, -s * 0.34, -s * 0.16);
  g.lineTo(s * 0.06, -s * 0.15);
  g.bezierCurveTo(s * 0.34, -s * 0.32, s * 0.94, -s * 0.24, s, s * 0.08);
  g.closePath();
  g.fill();
  g.strokeStyle = `hsl(0 0% ${tone > 50 ? 20 : 88}%)`;
  g.lineWidth = Math.max(2, s * 0.02);
  g.beginPath();
  g.moveTo(s * 0.04, -s * 0.16);
  g.lineTo(-s * 0.06, -s * 0.32);
  g.stroke();
  g.fillStyle = '#ececec';
  g.beginPath();
  g.arc(-s * 0.02, -s * 0.02, s * 0.11, 0, 7);
  g.fill();
  for (const x of [-0.6, 0.6]) {
    g.fillStyle = '#0c0c0c';
    g.beginPath();
    g.arc(x * s, s * 0.08, s * 0.155, 0, 7);
    g.fill();
    g.fillStyle = '#b4b4b4';
    g.beginPath();
    g.arc(x * s, s * 0.08, s * 0.08, 0, 7);
    g.fill();
  }
  g.restore();
  type(g, String(1 + Math.floor(r(8) * 98)), cx - face * s * 0.02, cy - s * 0.02, s * 0.16, s * 0.15, { color: '#101010' }); // (never the wrong way round)
  if (r(9) < 0.62) {
    // him
    const x = r(6) < 0.5 ? w * 0.13 : w * 0.87;
    fill(g, '#1c1c1c', x - h * 0.07, h * 0.4, h * 0.14, h * 0.5);
    g.fillStyle = '#c4c4c4';
    g.beginPath();
    g.arc(x, h * 0.33, h * 0.055, 0, 7);
    g.fill();
    fill(g, '#0a0a0a', x - h * 0.1, h * 0.275, h * 0.2, h * 0.022);
    fill(g, '#0a0a0a', x - h * 0.055, h * 0.21, h * 0.11, h * 0.07);
  }
  g.strokeStyle = '#e9e9e6';
  g.lineWidth = Math.max(3, h * 0.03);
  g.strokeRect(0, 0, w, h);
};
const story: Paint = (g, w, h) => {
  const metal = g.createLinearGradient(0, 0, w, h);
  for (const [t, c] of [[0, '#6d5233'], [0.35, '#94713f'], [0.6, '#7a5c35'], [1, '#58422a']] as const) metal.addColorStop(t, c);
  g.fillStyle = metal;
  g.fillRect(0, 0, w, h);
  type(g, 'Carroll Shelby', w * 0.5, h * 0.24, w * 0.62, h * 0.3, { color: '#f0d089', font: HAND_FONT.replace('#', '100') });
  for (const [i, [year, what]] of [['1962', 'THE FIRST COBRA'], ['1965', 'WORLD CHAMPIONS'], ['1966', 'LE MANS 1-2-3'], ['1967', 'THE GT500']].entries()) {
    const x = w * (0.14 + i * 0.24);
    type(g, year, x, h * 0.62, w * 0.17, h * 0.2, { color: '#f4e2b4' });
    type(g, what, x, h * 0.82, w * 0.2, h * 0.09, { color: '#e2c88e' });
  }
};
const shelf: Paint = (g, w, h) => {
  fill(g, '#22242a', 0, 0, w, h);
  for (let j = 0; j < 3; j++) {
    fill(g, '#8d6a43', 0, h * (0.3 + j * 0.31), w, h * 0.03);
    for (let i = 0; i < 9; i++) {
      const [x, y] = [w * (0.03 + i * 0.108), h * (0.3 + j * 0.31)];
      const c = ['#1f4fae', '#b3161f', '#e8e8e4', '#16171a', '#8b9096'][(i * 3 + j) % 5];
      if (j === 1) {
        // little cars in boxes
        fill(g, '#d8d4c8', x, y - h * 0.15, w * 0.09, h * 0.15);
        fill(g, c, x + w * 0.012, y - h * 0.075, w * 0.066, h * 0.045);
      } else {
        fill(g, c, x, y - h * 0.22, w * 0.085, h * 0.22);
        fill(g, c === '#e8e8e4' ? '#1f4fae' : '#e8e8e4', x + w * 0.032, y - h * 0.22, w * 0.009, h * 0.22);
        fill(g, c === '#e8e8e4' ? '#1f4fae' : '#e8e8e4', x + w * 0.046, y - h * 0.22, w * 0.009, h * 0.22);
      }
    }
  }
};

function* show(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const { x0, x1, z0, z1, h } = SHOW;
  // polished concrete, its joints; and the mat of the doors
  sheetOf(k.metal, W, [H.x0 - 0.1, FLOOR_Y, z1], [x1, FLOOR_Y, z1], [x1, FLOOR_Y, z0], [H.x0 - 0.1, FLOOR_Y, z0], 0x8d867c);
  for (let x = x0 + 5.6; x < x1; x += 5.6) sheetOf(k.plain, W, [x - 0.015, FLOOR_Y + 0.003, z1], [x + 0.015, FLOOR_Y + 0.003, z1], [x + 0.015, FLOOR_Y + 0.003, z0], [x - 0.015, FLOOR_Y + 0.003, z0], 0x6a645c);
  for (let z = z0 + 5.8; z < z1; z += 5.8) sheetOf(k.plain, W, [x0, FLOOR_Y + 0.003, z + 0.015], [x1, FLOOR_Y + 0.003, z + 0.015], [x1, FLOOR_Y + 0.003, z - 0.015], [x0, FLOOR_Y + 0.003, z - 0.015], 0x6a645c);
  // black walls, the two blue stripes round them
  const N = new Frame(x0 - O.x, z0 - O.z, 0);
  const E = new Frame(x1 - O.x, z0 - O.z, -Math.PI / 2);
  const D = new Frame(x1 - O.x, z1 - O.z, Math.PI);
  const V = new Frame(x0 - O.x, z1 - O.z, Math.PI / 2);
  const [w, d] = [x1 - x0, z1 - z0];
  const [f0, f1] = [z1 - FRONT.z - FRONT.wide / 2, z1 - FRONT.z + FRONT.wide / 2];
  for (const [F, a, c, y0] of [[N, 0, w, 0], [E, 0, d, 0], [D, 0, w, 0], [V, 0, f0, 0], [V, f1, d, 0], [V, f0, f1, FRONT.high]] as const) {
    wall(k.plain, F, a, 0, c, 0, y0, h, BLACK);
    for (const y of [5.35, 6.05]) box(k.plain, F, a, c, y, y + 0.46, 0, 0.03, BLUE, false);
    if (!y0) box(k.plain, F, a, c, 0, 0.16, 0, 0.04, 0x2c2e33, false);
  }
  yield 'show walls';
  // the ceiling: dark, beams and a duct, and tracks with their spots
  k.plain.flat([[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(([x, z]) => W.g(x, z)), h, false, 0x17181b);
  for (let x = x0 + 4; x < x1; x += 7.4) box(k.plain, W, x - 0.12, x + 0.12, h - 0.5, h, z0, z1, 0x232529);
  k.metal.bar(W.p(x0 + 1, h - 0.85, 4736.4), W.p(x1 - 1, h - 0.85, 4736.4), 0.7, 0x3a3d42);
  for (const [z, aim] of [[4717.6, -1], [4722.4, 1], [4729.6, 1], [4740.6, 1], [4748.4, 1], [4753.6, 1]]) {
    box(k.metal, W, x0 + 1.4, x1 - 1.4, h - 0.62, h - 0.57, z - 0.03, z + 0.03, 0x4b4e54);
    for (let x = x0 + 3; x < x1 - 1.6; x += 3.1) {
      box(k.plain, W, x - 0.09, x + 0.09, h - 0.92, h - 0.62, z - 0.09, z + 0.09, 0x0d0e10);
      box(k.glow, W, x - 0.06, x + 0.06, h - 0.935, h - 0.92, z - 0.06 + aim * 0.02, z + 0.06 + aim * 0.02, 0xfff4dc);
    }
  }
  yield 'show lights';
  // the photographs: big ones over the stripes' line, small ones at eye height
  for (let i = 0; i < 7; i++) hangCell(k.art, k.art.cell(220, 160, photo(i + 1)), N, 3.4 + i * 6.3, 4.05, 3.9, 2.85, 0.07);
  for (let i = 0; i < 14; i++) hangCell(k.art, k.art.cell(120, 88, photo(20 + (i % 9))), N, 1.9 + i * 3.16, 1.75, 2.3, 1.68, 0.05);
  yield 'show photographs';
  for (let i = 0; i < 4; i++) hangCell(k.art, k.art.cell(220, 160, photo(40 + i)), E, 5 + i * 9.6, 4.05, 3.9, 2.85, 0.07);
  for (let i = 0; i < 9; i++) hangCell(k.art, k.art.cell(120, 88, photo(20 + (i % 9))), E, 3.4 + i * 4.2, 1.75, 2.3, 1.68, 0.05);
  // his wall, in bronze
  hangCell(k.art, k.art.cell(760, 230, story), D, w - 27, 1.1, 13.6, 3.9, 0.08);
  box(k.plain, D, w - 34, w - 20, 0.94, 1.1, 0, 0.12, 0x6d5233, false);
  yield 'show story';
  // the store by the door: a counter, shelves behind it
  const C = S.COUNTER;
  box(k.plain, W, C.x0, C.x1, 0, 0.98, C.z - 0.35, C.z + 0.35, 0x24262b);
  box(k.metal, W, C.x0 - 0.06, C.x1 + 0.06, 0.98, 1.04, C.z - 0.42, C.z + 0.42, 0xb9bec4);
  for (const x of [C.x0 + 1.2, C.x0 + 1.55]) box(k.plain, W, x, x + 0.2, 0, 0.985, C.z - 0.36, C.z - 0.35, 0xf0f0ec, false);
  solid(b, W, C.x0, C.x1, C.z - 0.35, C.z + 0.35, 0, 1.04, false);
  box(k.plain, W, C.x1 - 1.5, C.x1 - 1.1, 1.04, 1.36, C.z - 0.1, C.z + 0.2, 0x15171a, false);
  box(k.glow, W, C.x1 - 1.46, C.x1 - 1.14, 1.08, 1.32, C.z + 0.2, C.z + 0.21, 0x9cc4de, false);
  const racks = k.art.cell(420, 200, shelf);
  hangCell(k.art, racks, D, w - 6.6, 0.3, 6.4, 3, 0.36);
  box(k.plain, D, w - 9.8, w - 3.4, 0.2, 3.36, 0, 0.35, 0x1b1d21, false);
  solid(b, D, w - 9.8, w - 3.4, 0, 0.36, 0, 3.36);
  raised(k, D, words('SHELBY STORE', SANS_FONT, 4.6, 0.44), w - 6.6, 3.75, 0.02, 0.06, 0xf4f4f0, 0x9aa0a6);
  b.shopSpots.push({ kind: 'store', position: b.toWorld((C.x0 + C.x1) / 2 - O.x, 0, C.z - 1.3 - O.z), radius: 2.3, label: 'Shelby Store', hint: 'a hat, four gloves, a very small car', catalog: 'shelby-store' });
  yield 'show store';
  b.crowd.tourists.push({ pts: [[(C.x0 + C.x1) / 2, C.z + 1.3], [(C.x0 + C.x1) / 2 + 0.05, C.z + 1.3]], prop: 'none', y: FLOOR_Y });
  for (const p of S.PEOPLE) b.crowd.tourists.push({ pts: p.pts.map(([x, z]): [number, number] => [x, z]), prop: p.prop, y: p.pts[0][0] > H.x0 ? FLOOR_Y : 0 });
  for (const [x, z] of [[-621, 4726], [-603, 4727], [-621.5, 4745.6], [-600, 4746]]) b.light(0xfff0d6, 42, 24, ...W.p(x, h - 1.2, z), 0.9);
  yield 'show people';
}

function* cars(b: DistrictBuilder): Generator<string> {
  const [hall, yard] = [true, false].map((within) => S.EXHIBITS.filter((c) => c.x > H.x0 === within));
  yield* showCars(b, O, hall, 62);
  yield* showCars(b, O, yard, 220);
}

function* finish(b: DistrictBuilder): Generator<string> {
  const mesh = glassOf(b).mesh(b, clear(b, 0x86a0ad, 0.26), false);
  if (mesh) mesh.renderOrder = 2;
  yield 'shelby glass';
  yield* Kit.of(b, 'block').finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, { id: ME.id, zone: ME.zone, origin: ME.origin, site: ME.site, seenFrom: 500, paving: null, estimate: { vertices: 60000, geometryMB: 5, canvasMB: 16 }, pieces: [ground, shell, court, show, cars, finish] });
}
