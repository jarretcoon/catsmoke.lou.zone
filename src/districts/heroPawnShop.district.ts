// The Gold & Silver Pawn Shop: a low plastered front with flagstone below and raised letters above, the line of people behind their ropes, the doors open to a
// room of glass cases, the tall sign at the corner; and Pawn Plaza over the lot (heroPawnPlaza.ts). Numbers: pawnShopPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/downtownEastCatalogs.ts';
import { words } from './boneyardKit.ts';
import { boxOf, clad, clear, pierced, raised, shade, snug } from './civicKit.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, local, paced, sheetOf, solid, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import { plaza } from './heroPawnPlaza.ts';
import { clearing, lanes } from './laneClear.ts';
import * as S from './pawnShopPlan.ts';
import { SANS, SERIF, disc, fill, type } from './placeKit.ts';
import type { Ctx, Paint } from './placeKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

const ME = S.PAWN;
const { DOOR, ROOM, TOP, HALF } = S;
const [STUCCO, ROCK] = [0xe0d3bd, 0xb99d90];
const LETTER = "900 #px 'Arial Black', Arial, sans-serif";
const frame = (): Frame => new Frame(S.SHOP.x - ME.origin.x, S.SHOP.z - ME.origin.z, S.SHOP.yaw);

/** A red board in a black case, its words in white. */
const redBoard = (lines: readonly (readonly [string, number, number, number])[]): Paint => (g, w, h, dark) => {
  fill(g, '#1a1a1c', 0, 0, w, h);
  fill(g, '#f4f1ea', w * 0.05, h * 0.05, w * 0.9, h * 0.9);
  fill(g, dark ? '#e02a2a' : '#cc2229', w * 0.075, h * 0.075, w * 0.85, h * 0.85);
  for (const [t, y, tw, th] of lines) type(g, t, w / 2, h * y, w * tw, h * th, { font: SANS, color: '#ffffff' });
};
/** What a barred window has in it: rings on necks, watches, a guitar or two. */
const loot = (seed: number): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#e7c98e' : '#4a4640', 0, 0, w, h);
  let s = seed * 7919;
  const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 3; j++) {
    const y = h * (0.36 + j * 0.3);
    fill(g, dark ? '#a88752' : '#6f665a', 0, y, w, h * 0.03);
    for (let i = 0; i < 9; i++) {
      const x = w * (0.06 + i * 0.105);
      const c = ['#d9b04a', '#e6e8ea', '#c8483c', '#3e6ea8', '#1f1f22', '#8c5a34'][Math.floor(r() * 6)];
      if (r() < 0.3) disc(g, c, x, y - h * 0.08, w * 0.03);
      else if (r() < 0.5) fill(g, c, x - w * 0.03, y - h * (0.1 + r() * 0.12), w * 0.06, h * 0.22);
      else {
        disc(g, c, x, y - h * 0.05, w * 0.034);
        fill(g, '#caa46a', x - w * 0.007, y - h * 0.25, w * 0.014, h * 0.2);
      }
    }
  }
  g.strokeStyle = '#26262a';
  g.lineWidth = w * 0.012;
  for (let i = 0; i <= 12; i++) for (const m of [-1, 1]) {
    g.beginPath();
    g.moveTo(w * (i / 6 - 0.5), m > 0 ? 0 : h);
    g.lineTo(w * (i / 6 - 0.5) + h * 0.6, m > 0 ? h : 0);
    g.stroke();
  }
  g.lineWidth = w * 0.05;
  g.strokeRect(0, 0, w, h);
};
const plate713: Paint = (g, w, h) => {
  fill(g, '#efece4', 0, 0, w, h);
  type(g, '713', w / 2, h / 2, w * 0.8, h * 0.72, { font: SANS, color: '#33373c' });
};

function* shop(b: DistrictBuilder): Generator<string> {
  const F = frame();
  const k = Kit.of(b, 'block');
  const [stucco, rock] = [new Faces(), new Faces()];
  const door = { u: DOOR.u, w: DOOR.w, y0: 0, y1: DOOR.h };
  // ---- the south half: the shop's own front
  pierced(rock, F, -0.3, HALF, 0, 3.05, [door], 0.02, ROCK, 0.3);
  boxOf(stucco, F, -0.3, HALF, 3.05, 3.2, -0.3, 0.1, shade(STUCCO, 0.96));
  pierced(stucco, F, -0.3, HALF, 3.2, TOP, [], 0.02, STUCCO);
  boxOf(stucco, F, -0.42, HALF + 0.08, TOP, TOP + 0.16, -0.5, 0.12, shade(STUCCO, 0.9));
  // the recess, plastered, with the doors standing open in it
  const R = DOOR.deep;
  for (const s of [-1, 1]) wall(rock, F, DOOR.u + (s * DOOR.w) / 2, s > 0 ? -R : 0, DOOR.u + (s * DOOR.w) / 2, s > 0 ? 0 : -R, 0, DOOR.h, shade(ROCK, 0.9));
  sheetOf(stucco, F, [DOOR.u - DOOR.w / 2, DOOR.h, -R], [DOOR.u + DOOR.w / 2, DOOR.h, -R], [DOOR.u + DOOR.w / 2, DOOR.h, 0], [DOOR.u - DOOR.w / 2, DOOR.h, 0], STUCCO);
  // ---- the north half: stores and loans, behind bars
  const shut = [{ u: -11.7, w: 2.1, y0: 0.95, y1: 2.65 }, { u: -8.2, w: 2.1, y0: 0.95, y1: 2.65 }];
  pierced(rock, F, -HALF, -0.3, 0, 3.05, shut, 0.35, ROCK, 0.18);
  boxOf(stucco, F, -HALF, -0.3, 3.05, 3.2, 0, 0.43, shade(STUCCO, 0.96));
  pierced(stucco, F, -HALF, -0.3, 3.2, TOP - 0.5, [], 0.35, shade(STUCCO, 0.95));
  boxOf(stucco, F, -HALF - 0.1, -0.3, TOP - 0.5, TOP - 0.34, -0.3, 0.45, shade(STUCCO, 0.88));
  wall(stucco, F, -0.3, 0.35, -0.3, 0, 0, TOP - 0.34, shade(STUCCO, 0.85));
  yield 'pawn shop front';
  const ring = local(S.OUTLINE, ME.origin);
  for (let i = 3; i < ring.length; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
    stucco.wall([p, q], 0, i < 4 ? TOP - 0.4 : TOP - (i === 8 ? 0 : 0.6), { c: shade(STUCCO, 0.92), m: 1, v1: TOP });
  }
  k.plain.flat(ring, TOP - 0.62, true, 0xc4bdb0);
  for (const [u, v, w2, h] of [[-6, -7, 2.4, 1.3], [4, -9, 2.8, 1.5], [10, -14, 2, 1.1]]) box(k.plain, F, u - w2 / 2, u + w2 / 2, TOP - 0.62, TOP - 0.62 + h, v - 0.9, v + 0.9, 0xb4b6b4, false);
  yield 'pawn shop walls';

  // ---- its words
  const dark = 0x23231f;
  raised(k, F, words('WORLD FAMOUS', LETTER, 5.6, 0.62, 0, 340), 5.2, 5.42, 0.03, 0.22, 0xffd21e, dark);
  raised(k, F, words('GOLD & SILVER', LETTER, 7, 0.86, 0, 380), 5.2, 4.6, 0.03, 0.24, 0xe23a52, 0x3a1430);
  raised(k, F, words('PAWN SHOP', LETTER, 5, 0.72, 0, 300), 5.2, 3.76, 0.03, 0.22, 0x25c06a, dark);
  yield 'pawn shop letters';
  const board = (c: ReturnType<Kit['art']['cell']>, u: number, y: number, w: number, h: number, v = 0.02, G = F): void => {
    box(k.plain, G, u - w / 2 - 0.05, u + w / 2 + 0.05, y - 0.05, y + h + 0.05, v, v + 0.13, 0x1c1c1e);
    hangCell(k.art, c, G, u, y, w, h, v + 0.14);
  };
  const tv = k.art.cell(180, 170, (g, w, h, d) => {
    redBoard([['AS SEEN ON', 0.24, 0.72, 0.15]])(g, w, h, d);
    g.lineJoin = 'round';
    type(g, 'TV', w / 2, h * 0.62, w * 0.62, h * 0.5, { font: SANS, color: '#ffffff' });
  });
  board(tv, 5.9, 0.95, 1.8, 1.7);
  board(k.art.cell(170, 132, redBoard([['JEWELRY', 0.32, 0.8, 0.24], ['REPAIR', 0.62, 0.72, 0.24], ['while you wait', 0.84, 0.6, 0.09]])), 12.9, 0.85, 2.3, 1.8);
  board(k.art.cell(200, 150, (g, w, h, d) => {
    fill(g, d ? '#f5e7b8' : '#f3ecd8', 0, 0, w, h);
    fill(g, '#1c2a52', 0, 0, w, h * 0.26);
    type(g, 'WE BUY', w / 2, h * 0.13, w * 0.6, h * 0.17, { font: SANS, color: '#ffd23a' });
    ['GOLD • DIAMONDS • WATCHES', 'COINS • GUITARS • ART', 'ONE BENT SPOON (CLOSED)', 'NO LIVE ANIMALS. SORRY, CAT.'].forEach((t, i) => type(g, t, w / 2, h * (0.38 + i * 0.16), w * 0.88, h * 0.1, { font: SANS, color: i > 2 ? '#b3262b' : '#26262a' }));
  }), 2.6, 1, 2, 1.5);
  hangCell(k.art, k.art.cell(76, 60, plate713), F, 4.25, 2.35, 0.72, 0.56, 0.05);
  board(k.art.cell(150, 110, (g, w, h, d) => {
    fill(g, d ? '#ffffff' : '#eef2f4', 0, 0, w, h);
    g.strokeStyle = '#1f6fb0';
    g.lineWidth = 7;
    g.strokeRect(4, 4, w - 8, h - 8);
    type(g, 'OPEN', w / 2, h * 0.32, w * 0.72, h * 0.32, { font: SANS, color: '#1f6fb0' });
    type(g, '24 HRS.', w / 2, h * 0.7, w * 0.78, h * 0.28, { font: SANS, color: '#1f6fb0' });
  }), -1.7, 3.5, 1.9, 1.4, 0.36);
  hangCell(k.art, k.art.cell(140, 112, loot(3)), F, -11.7, 0.95, 2.1, 1.7, 0.18);
  hangCell(k.art, k.art.cell(140, 112, loot(11)), F, -8.2, 0.95, 2.1, 1.7, 0.18);
  hangCell(k.art, k.art.cell(80, 164, (g, w, h, d) => {
    fill(g, d ? '#5a5f64' : '#80868c', 0, 0, w, h);
    fill(g, d ? '#6a7076' : '#949aa0', w * 0.05, h * 0.03, w * 0.9, h * 0.95);
    fill(g, '#efece4', w * 0.14, h * 0.24, w * 0.72, h * 0.2);
    type(g, 'LOANS DESK CLOSED', w / 2, h * 0.29, w * 0.62, h * 0.04, { font: SANS, color: '#23262a' });
    type(g, 'please use', w / 2, h * 0.345, w * 0.5, h * 0.035, { font: SERIF, color: '#23262a' });
    type(g, 'the front door', w / 2, h * 0.395, w * 0.56, h * 0.035, { font: SERIF, color: '#23262a' });
    fill(g, '#3b3f44', w * 0.8, h * 0.5, w * 0.07, h * 0.1);
  }), F, -4.6, 0, 1.05, 2.15, 0.37);
  hangCell(k.art, k.art.cell(330, 43, (g, w, h) => type(g, 'JEWELRY  •  COINS  •  GUITARS  •  LOANS', w / 2, h / 2, w * 0.98, h * 0.7, { font: SANS, color: '#8a2430' })), F, -8, 4.1, 9.6, 1.25, 0.37);
  // the wall to the lot
  const G = F.at(HALF, 0, Math.PI / 2 - 0.041); // (that wall is not quite square to the street)
  board(k.art.cell(300, 52, (g, w, h, d) => {
    fill(g, d ? '#ffe27a' : '#f2dfa0', 0, 0, w, h);
    type(g, 'PAWN SHOP', w * 0.33, h / 2, w * 0.56, h * 0.62, { font: SANS, color: '#c3202a' });
    type(g, 'OPEN', w * 0.8, h * 0.3, w * 0.24, h * 0.36, { font: SANS, color: '#c3202a' });
    type(g, '24 HRS', w * 0.8, h * 0.7, w * 0.28, h * 0.36, { font: SANS, color: '#c3202a' });
  }), 6.6, 4.5, 7.2, 1.24, 0, G);
  board(k.art.cell(190, 110, (g, w, h, d) => {
    fill(g, d ? '#3a3434' : '#2c2a2c', 0, 0, w, h);
    ['WE BUY GOLD, SILVER, DIAMONDS', 'ROLEX WATCHES, CARS, BOATS', 'MOTORCYCLES, FINE ART', 'NO PARKING FOR THE', 'BAIL BONDS OFFICE'].forEach((t, i) => type(g, t, w / 2, h * (0.16 + i * 0.17), w * 0.88, h * 0.11, { font: SANS, color: '#e06a5a' }));
  }), 5, 2.4, 2.9, 1.65, 0, G);
  yield 'pawn shop boards';
  pylon(k, F);
  yield 'pawn shop sign';
  room(b, k, F);
  yield 'pawn shop room';

  // ---- what is solid: the house round its room
  const T = TOP;
  const Q = (u0: number, u1: number, v0: number, v1: number, y0 = 0, y1 = T): void => solid(b, F, u0, u1, v0, v1, y0, y1);
  Q(-HALF, ROOM.u0, -21.5, -0.2);
  Q(ROOM.u1, HALF, -21, -0.2);
  Q(ROOM.u0, ROOM.u1, -21, ROOM.v0);
  Q(ROOM.u0, DOOR.u - DOOR.w / 2, ROOM.v1, -0.05);
  Q(DOOR.u + DOOR.w / 2, ROOM.u1, ROOM.v1, -0.05);
  Q(ROOM.u0, ROOM.u1, ROOM.v0, -0.2, ROOM.top, T);
  clad(b, stucco, 'stucco', 0xffe0b4, 0.2);
  yield 'pawn shop plaster';
  clad(b, rock, 'flagstone', 0xffe0b4, 0.18);
  yield 'pawn shop stone';
}

/** The sign on its white pole at the corner, both sides alike: a diamond, the name, PAWN downwards, OPEN 24 HRS, the number; gilt edges set with bulbs. */
function pylon(k: Kit, F: Frame): void {
  const [x, z] = F.g(HALF + 0.75, 0.05);
  k.metal.post(x, z, 0.17, 0, 8.6, 0xe9e9e6, 12);
  const gold = 0xb98a3e;
  // each board: from and to along the street's side (towards the Boulevard), its foot and head
  const parts = [[0.35, 1.45, 11.55, 12.35], [-0.35, 2.35, 10.55, 11.55], [0.2, 1.75, 6.55, 10.55], [-0.75, 2.5, 5.6, 6.55], [0.2, 1.6, 5.1, 5.6]] as const;
  const E = F.turn(HALF + 0.75, 0, 1);
  // (seen from the south the Boulevard is to the left: along the sign is -u there, and so v is measured from the pole outwards)
  for (const [a, c, y0, y1] of parts) box(k.metal, F, HALF + 0.42, HALF + 1.08, y0, y1, a, c, gold);
  for (const y of [7.2, 8.3]) k.metal.bar(F.p(HALF + 0.75, y, 0), F.p(HALF + 0.75, y, 0.4), 0.09, 0x8b8d90);
  const cells: Paint[] = [
    (g, w, h) => {
      fill(g, '#14151a', 0, 0, w, h);
      g.fillStyle = '#f7f6f2';
      g.beginPath();
      for (const [px, py] of [[0.24, 0.3], [0.38, 0.12], [0.62, 0.12], [0.76, 0.3], [0.5, 0.9]]) g.lineTo(w * px, h * py);
      g.fill();
      fill(g, '#14151a', w * 0.24, h * 0.3, w * 0.52, h * 0.035);
    },
    (g, w, h) => {
      fill(g, '#14151a', 0, 0, w, h);
      type(g, 'GOLD & SILVER', w / 2, h / 2, w * 0.9, h * 0.5, { font: SERIF, color: '#f7f6f2' });
    },
    (g, w, h, dark) => {
      fill(g, dark ? '#ffffff' : '#f2f1ec', 0, 0, w, h);
      [...'PAWN'].forEach((c, i) => type(g, c, w / 2, h * (0.14 + i * 0.24), w * 0.62, h * 0.18, { font: SERIF, color: '#17181d' }));
    },
    (g, w, h, dark) => {
      fill(g, dark ? '#ffffff' : '#f2f1ec', 0, 0, w, h);
      type(g, 'OPEN 24 HRS', w / 2, h / 2, w * 0.92, h * 0.6, { font: SANS, color: '#c3202a' });
    },
    (g, w, h) => {
      fill(g, '#1c1e24', 0, 0, w, h);
      type(g, '713', w / 2, h / 2, w * 0.4, h * 0.66, { font: SANS, color: '#f2f1ec' });
    },
  ];
  parts.forEach(([a, c, y0, y1], i) => {
    const cell = k.art.cell((c - a) * (i === 2 ? 56 : 52), (y1 - y0) * (i === 2 ? 56 : 52), cells[i]);
    const [m, w, h] = [(a + c) / 2, c - a - 0.14, y1 - y0 - 0.12];
    hangCell(k.art, cell, E, -m, y0 + 0.06, w, h, 0.35);
    hangCell(k.art, cell, F.turn(HALF + 0.75, 0, 3), m, y0 + 0.06, w, h, 0.35);
  });
  // bulbs along the edge over the street
  const edge: (readonly [number, number])[] = [[2.35, 11.55], [2.35, 10.55], [1.75, 10.55], [1.75, 6.55], [2.5, 6.55], [2.5, 5.6], [1.6, 5.6]];
  for (const [v, y] of paced(edge, 0.21)) for (const s of [-0.18, 0.18]) k.lamp.box(...F.p(HALF + 0.75 + s, y, v + 0.05), 0.07, 0.07, 0.09, F.yaw, 0xc78bff);
}

const wares = (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, dark ? '#cbb68e' : '#b7ab95', 0, 0, w, h);
  for (let i = 0; i < 42; i++) fill(g, 'rgba(70,60,46,0.35)', 0, (h * i) / 14, w, 1.5);
  // guitars in a row
  const c = ['#b3262b', '#d98f2b', '#1f1f22', '#2e6da4', '#e9e2cf', '#6d3a1c'];
  for (let i = 0; i < 6; i++) {
    const x = w * (0.05 + i * 0.062);
    fill(g, '#3a2414', x - 2, h * 0.08, 4, h * 0.34);
    fill(g, '#1f1510', x - 4, h * 0.05, 8, h * 0.05);
    disc(g, c[i], x, h * 0.46, w * 0.017);
    disc(g, c[i], x, h * 0.55, w * 0.023);
    disc(g, '#1a1412', x, h * 0.5, w * 0.006);
  }
  // pictures in gilt frames, a sword, a rifle over them
  const art = [['#3f6f8f', '#d9c27a'], ['#7a2f3a', '#e8d8b8'], ['#36593c', '#c9a04a'], ['#d8b56a', '#4a2c20']];
  art.forEach(([a, q], i) => {
    const x = w * (0.44 + (i % 2) * 0.13);
    const y = h * (i < 2 ? 0.06 : 0.5);
    fill(g, '#b98f3c', x, y, w * 0.115, h * 0.38);
    fill(g, a, x + 4, y + 4, w * 0.115 - 8, h * 0.38 - 8);
    fill(g, q, x + 4, y + h * 0.24, w * 0.115 - 8, h * 0.1);
    disc(g, q, x + w * 0.07, y + h * 0.14, h * 0.05);
  });
  for (const [y, m] of [[0.12, 1], [0.24, -1]] as const) {
    fill(g, '#5c3b20', w * (m > 0 ? 0.72 : 0.88), h * y, w * 0.08, h * 0.04);
    fill(g, '#8d9096', w * (m > 0 ? 0.78 : 0.72), h * y + 2, w * 0.17, h * 0.018);
  }
  type(g, 'IF IT IS REAL, WE WANT IT', w * 0.84, h * 0.5, w * 0.27, h * 0.1, { font: SANS, color: '#8a2430' });
  for (let i = 0; i < 5; i++) {
    disc(g, ['#c9ccd2', '#d9b04a', '#c9ccd2', '#8a5a34', '#d9b04a'][i], w * (0.73 + i * 0.053), h * 0.74, w * 0.021);
    disc(g, '#f3efe4', w * (0.73 + i * 0.053), h * 0.74, w * 0.015);
    fill(g, '#26262a', w * (0.73 + i * 0.053) - 0.7, h * 0.7, 1.5, h * 0.045);
  }
};
const jewels: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#fff3d6' : '#e6dcc6', 0, 0, w, h);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 22; i++) {
    const [x, y] = [w * (0.025 + i * 0.0455), h * (0.2 + j * 0.3)];
    fill(g, j === 1 ? '#20304f' : '#3a1a24', x - w * 0.016, y - h * 0.1, w * 0.032, h * 0.21);
    disc(g, ['#e7bd4c', '#f4f4f6', '#e7bd4c', '#d9e6ee'][(i * 3 + j) % 4], x, y, h * 0.065);
    disc(g, j === 1 ? '#20304f' : '#3a1a24', x, y + h * 0.012, h * 0.036);
    if ((i + j) % 3 === 0) disc(g, ['#d8343c', '#34a06a', '#ffffff'][(i + j) % 9 < 3 ? 0 : (i + j) % 9 < 6 ? 1 : 2], x, y - h * 0.06, h * 0.028);
  }
};

function room(b: DistrictBuilder, k: Kit, F: Frame): void {
  const { u0, u1, v0, v1, top } = ROOM;
  const [P, L] = [k.plain, k.lamp];
  sheetOf(P, F, [u0, FLOOR_Y + 0.008, 0], [u1, FLOOR_Y + 0.008, 0], [u1, FLOOR_Y + 0.008, v0], [u0, FLOOR_Y + 0.008, v0], 0x7d756b);
  for (const [a, c, d, e] of [[u0, v0, u1, v0], [u0, v1, u0, v0], [u1, v0, u1, v1]]) wall(L, F, a, c, d, e, 0, top, 0x8d826e);
  const I = F.turn(0, v1, 2);
  pierced(L, I, -u1, -u0, 0, top, [{ u: -DOOR.u, w: DOOR.w, y0: 0, y1: DOOR.h }], 0, 0x8d826e, 0.1);
  sheetOf(L, F, [u0, top, v0], [u1, top, v0], [u1, top, v1], [u0, top, v1], 0x7a766c);
  for (const u of [5.2, 8.2, 11.2]) for (const v of [-3.4, -6.4]) box(L, F, u - 0.6, u + 0.6, top - 0.05, top - 0.01, v - 0.3, v + 0.3, 0xfff4dc);
  const [lx, lz] = F.g(8.2, -4.4);
  b.light(0xfff0d4, 8, 12, lx, 3, lz, 0.3);
  // the doors, folded back against the sides of the recess: glass in grey metal
  const g = new Faces();
  for (const s of [-1, 1]) {
    const D = F.at(DOOR.u + s * (DOOR.w / 2 - 0.06), -DOOR.deep, s * 1.5);
    const [a, c] = s > 0 ? [-1.1, 0] : [0, 1.1];
    for (const [p, q, y0, y1] of [[a, a + 0.12, 0.02, 2.4], [c - 0.12, c, 0.02, 2.4], [a, c, 0.02, 0.3], [a, c, 2.26, 2.4]]) box(P, D, p, q, y0, y1, -0.03, 0.03, 0x9da1a5);
    g.quad(D.p(a, 0.3, 0), D.p(c, 0.3, 0), D.p(c, 2.26, 0), D.p(a, 2.26, 0));
  }
  // ---- the long case with the counter on it, two more at the sides
  const C = S.COUNTER;
  const lit = k.art.cell(440, 62, jewels);
  const glassCase = (G: Frame, a: number, c: number, d0: number, d1: number, h = 1): void => {
    box(P, G, a, c, 0, 0.42, d0, d1, 0x4a3426);
    sheetOf(L, G, [a + 0.03, 0.6, d1 - 0.05], [c - 0.03, 0.6, d1 - 0.05], [c - 0.03, 0.6, d0], [a + 0.03, 0.6, d0], 0xfff2d8);
    box(P, G, a, c, h - 0.05, h, d0, d1, 0xc9ccd0);
    for (const u of [a, c - 0.04]) box(P, G, u, u + 0.04, 0.42, h - 0.05, d1 - 0.04, d1, 0xc9ccd0, false);
    g.quad(G.p(a, 0.42, d1 + 0.004), G.p(c, 0.42, d1 + 0.004), G.p(c, h - 0.05, d1 + 0.004), G.p(a, h - 0.05, d1 + 0.004));
    const n = Math.max(1, Math.round((c - a) / 4));
    for (let i = 0; i < n; i++) hangCell(k.art, { ...lit, u1: Math.min(1, (c - a) / n / 4.4) }, G, a + ((c - a) * (i + 0.5)) / n, 0.44, (c - a) / n - 0.04, h - 0.51, d1 - 0.16);
  };
  glassCase(F, C.u0, C.u1, C.v0, C.v1);
  solid(b, F, C.u0, C.u1, C.v0, C.v1, 0, 1);
  const [W, E] = [F.turn(u0, -4, 1), F.turn(u1, -4, 3)];
  glassCase(W, -2.3, 1.6, 0.05, 0.75);
  glassCase(E, -1.6, 2.3, 0.05, 0.75);
  solid(b, F, u0, u0 + 0.75, -5.7, -1.7, 0, 1);
  solid(b, F, u1 - 0.75, u1, -5.7, -1.7, 0, 1);
  g.mesh(b, clear(b), false);
  hangCell(k.art, k.art.cell(540, 136, wares), F, (u0 + u1) / 2, 1.15, 9.4, 2.1, v0 + 0.04);
  const gun = k.art.cell(150, 84, (gg, w, h, d) => {
    fill(gg, d ? '#cbb68e' : '#b7ab95', 0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      fill(gg, ['#c9ccd2', '#1f1f22', '#b3262b', '#d9b04a'][i % 4], w * (0.03 + i * 0.12), h * (0.2 + (i % 2) * 0.3), w * 0.09, h * 0.24);
      fill(gg, '#26262a', w * (0.03 + i * 0.12), h * (0.44 + (i % 2) * 0.3), w * 0.09, h * 0.02);
    }
  });
  hangCell(k.art, gun, W, -0.3, 1.25, 3.6, 1.7, 0.03);
  hangCell(k.art, gun, E, 0.3, 1.25, 3.6, 1.7, 0.03);
  // a safe, and a one-armed bandit older than the building
  box(P, F, u0 + 0.1, u0 + 1.05, 0, 1.5, v0 + 0.1, v0 + 0.95, 0x2f4a3c);
  box(P, F, u0 + 0.18, u0 + 0.97, 0.12, 1.38, v0 + 0.95, v0 + 1, 0x3c5e4c);
  k.metal.box(...F.p(u0 + 0.6, 0.82, v0 + 1.05), 0.34, 0.05, 0.05, F.yaw, 0xd9b04a);
  k.metal.box(...F.p(u0 + 0.6, 0.82, v0 + 1.05), 0.05, 0.34, 0.05, F.yaw, 0xd9b04a);
  box(P, F, u1 - 0.95, u1 - 0.25, 0, 0.75, v0 + 0.3, v0 + 0.9, 0x5a3520);
  box(P, F, u1 - 0.95, u1 - 0.25, 0.75, 1.6, v0 + 0.3, v0 + 0.85, 0xb3262b);
  box(L, F, u1 - 0.87, u1 - 0.33, 1.05, 1.35, v0 + 0.85, v0 + 0.87, 0xfff6dc);
  k.metal.bar(F.p(u1 - 0.2, 1.1, v0 + 0.6), F.p(u1 - 0.2, 1.75, v0 + 0.6), 0.04, 0xc9ccd0);
  k.metal.box(...F.p(u1 - 0.2, 1.78, v0 + 0.6), 0.1, 0.1, 0.1, 0.4, 0xd8262c);
  solid(b, F, u0, u0 + 1.05, v0, v0 + 1, 0, 1.5);
  solid(b, F, u1 - 1, u1, v0, v0 + 0.9, 0, 1.6);
}

const SAYS = [
  'A man in line: “I drove nine hundred miles with a sword in the trunk. It says Toledo on it.” He looks closer. “Toledo, Ohio.”',
  'A woman in line: “My uncle won this ring off a singer. He never would say which singer. He never would say how.”',
  'A man in line: “They told me on the phone, best we can do is two dollars. I said, you have not even seen it.”',
  'A woman in line: “No, they are not here. They are never here. I came for a T-shirt and I am leaving with a harpoon.”',
  'A man in line: “Is that cat being pawned?” Lou turns his back on him.',
];

function* street(b: DistrictBuilder): Generator<string> {
  const F = frame();
  const k = Kit.of(b, 'block');
  const w = (u: number, v: number): S.P => S.on(S.SHOP, u, v);
  const along: S.P = [Math.cos(S.SHOP.yaw), -Math.sin(S.SHOP.yaw)];
  plazaFloor(b, [w(-HALF, 0.3), w(-HALF, 1.7), w(HALF + 1.6, 2.4), w(HALF + 1.6, 0), w(HALF, 0)], { base: '#aca69b', joint: '#807a70', along, slabs: 6, metres: 7.2 }, FLOOR_Y);
  yield 'pawn shop walk';
  // ---- the rope before the line
  const posts: S.P[] = [[7.3, 1.12], [5.4, 1.14], [3.5, 1.14], [1.6, 1.12], [-0.2, 1.42]];
  posts.forEach(([u, v], i) => {
    const [x, z] = F.g(u, v);
    k.metal.post(x, z, 0.17, 0, 0.04, i % 2 ? 0x2a2a2c : 0xb98a3e, 12);
    k.metal.post(x, z, 0.028, 0.04, 0.95, i % 2 ? 0x2a2a2c : 0xb98a3e, 8);
    k.metal.post(x, z, 0.05, 0.95, 1.02, i % 2 ? 0x2a2a2c : 0xd9b04a, 8, 0.02);
    b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 1, true);
    if (!i) return;
    const [p, q] = [posts[i - 1], posts[i]];
    let last: readonly [number, number, number] | null = null;
    for (let s = 0; s <= 6; s++) {
      const t = s / 6;
      const at = F.p(p[0] + (q[0] - p[0]) * t, 0.9 - 0.62 * t * (1 - t), p[1] + (q[1] - p[1]) * t);
      if (last) k.plain.bar(last, at, 0.035, 0x7c1420);
      last = at;
    }
  });
  const look: Stander['pose'][] = ['phone', 'talk', 'free', 'pockets', 'phone', 'talk', 'gawk', 'free', 'pockets'];
  const who = (u: number, v: number, yaw: number, pose: Stander['pose'], o?: Stander['look']): Stander => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose, look: o });
  standers(b, 'pawn', [
    ...S.LINE.map(([u, v], i) => who(u, v, look[i] === 'talk' ? -1.2 : 1.45 + (i % 3) * 0.12, look[i])),
    who(7.35, 0.35, 0.1, 'free', { top: 0x121214 }),
    ...[5, 7.8, 10.6].map((u) => who(u, S.COUNTER.v0 - 0.5, 0, 'free', { top: 0x121214 })),
    who(11.4, -4.9, Math.PI, 'talk'), who(5.2, -2.7, 2.4, 'gawk'),
  ]);
  yield 'pawn shop line';
  const at = (u: number, v: number): readonly [number, number, number] => ((q) => [q[0], 0, q[1]] as const)(F.g(u, v));
  let [told, man] = [0, 0];
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(...at(5.4, 1.5)), end: b.toWorld(...at(1.2, 1.6)), radius: 1.1, label: 'The line', hint: 'ask what they brought', say: () => SAYS[told++ % SAYS.length] });
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(...at(7.6, 1.2)), radius: 0.8, label: 'The man at the door', hint: 'nod at him', say: () => ['Doorman: “Tourists wait in line. Customers go in. Cats...” He holds the door.', 'Doorman: “Everybody wants a picture. You want a picture?” Lou wants a shrimp.'][man++ % 2] });
  const C = S.COUNTER;
  b.shopSpots.push({ kind: 'store', position: b.toWorld(...at(C.u0 + 1, C.v1 + 0.35)), end: b.toWorld(...at(C.u1 - 1, C.v1 + 0.35)), radius: 1.6, label: 'Gold & Silver', hint: 'buy, or sell a souvenir', catalog: 'gold-silver-pawn' });
  // a bench by the door, for those who have sold what they came with
  const B = F.at(11.2, 0.42, 0);
  for (const s of [-1, 0, 1]) box(k.plain, B, -0.62, 0.62, 0.4, 0.45, s * 0.13 - 0.055, s * 0.13 + 0.055, 0x6b4a30);
  for (const s of [-0.5, 0.5]) box(k.metal, B, s - 0.03, s + 0.03, 0, 0.4, -0.17, 0.17, 0x26262a);
  const [x, z] = B.g(0, 0);
  b.seat({ kind: 'bench', x, y: 0, z, h: 0.45, yaw: B.yaw });
  solid(b, B, -0.62, 0.62, -0.18, 0.18, 0, 0.44);
  snug(b, F, HALF + 0.6, HALF + 0.9, -0.1, 0.2, 0, 8, 0.3, true);
  yield 'pawn shop things';
  yield* plaza(b, k);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: ME.id,
    zone: ME.zone,
    origin: ME.origin,
    site: ME.site,
    seenFrom: 340, near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 45000, geometryMB: 3, canvasMB: 14 },
    pieces: [shop, street],
  });
}
