// The Mob Museum: a front of pale stone in seven bays between fluted columns, black banners, five arched doors at the head of the steps, brick wings; the hall
// with its desk and the wall from Chicago; the speakeasy's door round the side. Numbers and frame: mobMuseumPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/downtownEastCatalogs.ts';
import { boxOf, clad, clear, flagpole, head, pierced, pilaster, rail, sash, shade, snug, steps, surround } from './civicKit.ts';
import type { Hole } from './civicKit.ts';
import { Garden, LANTANA } from './heroChapelGarden.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, sheetOf, solid, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { clearing, lanes } from './laneClear.ts';
import * as M from './mobMuseumPlan.ts';
import type { P } from './mobMuseumPlan.ts';
import { SANS, SERIF, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { FAN, LEAF, plant } from './plantingKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const ME = M.MOB;
const { FLOOR, BAY, BAYS, HALL, STAIR } = M;
const [STONE, TRIM, BRICK, GREEN] = [0xe0cda8, 0xe9d9b8, 0xe0a48a, '#2f7d6c'];
/** The floodlights on the stone after dark. */
const PURPLE = 0xcf96f8;
const [ROOF, TOP] = [16.9, 18.7];
const frame = (): Frame => new Frame(ME.frame.x - ME.origin.x, ME.frame.z - ME.origin.z, ME.frame.yaw);

/** The tall double window between two columns: green iron, a green panel between the floors. */
const bay = (lit: number): Paint => (g, w, h, dark) => {
  const [top, mid] = [h * 0.42, h * 0.58];
  g.save();
  sash(GREEN, 4, 3, { lit: lit & 1 ? undefined : '#5b4a78', blind: 0.2 })(g, w, top, dark);
  g.translate(0, mid);
  sash(GREEN, 4, 3, { lit: lit & 2 ? undefined : '#4a3d66', mid: 0.36 })(g, w, h - mid, dark);
  g.restore();
  fill(g, dark ? '#24564f' : '#2a7364', 0, top, w, mid - top);
  fill(g, dark ? '#34796d' : '#3f9080', w * 0.05, top + h * 0.025, w * 0.9, mid - top - h * 0.05);
  for (let i = 0; i < 9; i++) fill(g, dark ? '#24564f' : '#2a7364', w * (0.1 + i * 0.09), top + h * 0.045, w * 0.03, mid - top - h * 0.09);
  disc(g, dark ? '#4f998c' : '#62ac9c', w / 2, (top + mid) / 2, h * 0.026);
};
/** A window or a pair of doors under a half circle, drawn in the box round it; what lies outside the arch is left out. */
const arched = (frameC: string, draw: Paint): Paint => (g, w, h, dark) => {
  g.save();
  g.beginPath();
  g.moveTo(0, h);
  g.lineTo(0, w / 2);
  g.arc(w / 2, w / 2, w / 2, Math.PI, 0);
  g.lineTo(w, h);
  g.closePath();
  g.clip();
  draw(g, w, h, dark);
  g.strokeStyle = frameC;
  g.lineWidth = w * 0.09;
  g.beginPath();
  g.arc(w / 2, w / 2, w / 2, Math.PI, 0);
  g.stroke();
  for (const a of [0.25, 0.5, 0.75]) {
    g.lineWidth = w * 0.025;
    g.beginPath();
    g.moveTo(w / 2, w / 2);
    g.lineTo(w / 2 - Math.cos(a * Math.PI) * w, w / 2 - Math.sin(a * Math.PI) * w);
    g.stroke();
  }
  fill(g, frameC, 0, w / 2 - w * 0.03, w, w * 0.06);
  g.restore();
};
const shutDoors: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#8a6a3a' : '#1d2124', 0, 0, w, h);
  for (const x of [0.04, 0.52]) {
    fill(g, '#15171a', w * x, w * 0.54, w * 0.44, h - w * 0.54);
    fill(g, dark ? '#a37c42' : '#39454c', w * (x + 0.05), w * 0.6, w * 0.34, h - w * 0.7);
    fill(g, '#c9a24a', w * (x > 0.5 ? 0.55 : 0.43), h * 0.62, w * 0.025, h * 0.16);
  }
  fill(g, '#efe9da', w * 0.14, h * 0.56, w * 0.24, h * 0.07);
  type(g, 'use middle doors', w * 0.26, h * 0.595, w * 0.21, h * 0.03, { font: SANS, color: '#1d2124' });
};
const banner: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#15131c' : '#1b1b20', 0, 0, w, h);
  g.save();
  g.translate(w / 2, h / 2);
  g.rotate(-Math.PI / 2);
  type(g, 'THE MOB MUSEUM', 0, 0, h * 0.86, w * 0.58, { font: "bold 100px 'Arial Rounded MT Bold', 'Trebuchet MS', Arial, sans-serif", color: '#f3f1ec' });
  g.restore();
};

function* shape(b: DistrictBuilder): Generator<string> {
  const F = frame();
  const k = Kit.of(b, 'block');
  const [stone, brick] = [new Faces(), new Faces()];
  const { half, deep } = M.BODY;
  const mid = 14.35;

  // ---- the front: arches below, seven bays above
  const low: Hole[] = BAYS.map((u, i) => (i === 0 || i === 6 ? { u, w: 1.95, y0: FLOOR + 0.85, y1: 5.15, arch: true } : { u, w: 2.15, y0: FLOOR, y1: 5.3, arch: true }));
  pierced(stone, F, -mid, mid, 0, 6.75, low, 0, STONE, 0.55, TRIM);
  const high: Hole[] = BAYS.slice(1, 6).map((u) => ({ u, w: 2.25, y0: 7.55, y1: 14.95 }));
  pierced(stone, F, -mid, mid, 7.05, 15.3, high, 0, STONE, 0.42, TRIM);
  for (const h of low) surround(stone, F, h, 0.2, 0, 0.07, TRIM);
  boxOf(stone, F, -mid - 0.1, mid + 0.1, 6.75, 7.05, -0.4, 0.22, TRIM);
  boxOf(stone, F, -mid - 0.06, mid + 0.06, 0, 0.75, -0.4, 0.1, shade(STONE, 0.93), false);
  yield 'mob museum front';
  for (let i = 0; i < 8; i++) pilaster(stone, F, (i - 3.5) * BAY, 0.98, 7.05, 15.3, 0, 0.3, TRIM);
  for (const s of [-1, 1]) wall(stone, F, s * mid, s > 0 ? 0 : -0.5, s * mid, s > 0 ? -0.5 : 0, 0, ROOF, STONE);
  yield 'mob museum columns';
  /** The frieze, the teeth under the cornice, the cornice and the parapet with its balusters, along a front from u0 to u1. */
  const crown = (G: Frame, u0: number, u1: number, open: readonly number[]): void => {
    boxOf(stone, G, u0, u1, 15.3, 16.35, -0.5, 0.36, TRIM, true);
    for (let u = u0 + 0.12; u < u1 - 0.1; u += 0.36) boxOf(stone, G, u, u + 0.2, 16.35, 16.55, 0.2, 0.52, TRIM, false);
    boxOf(stone, G, u0 - 0.05, u1 + 0.05, 16.35, 16.56, -0.5, 0.3, shade(TRIM, 0.8), false);
    boxOf(stone, G, u0 - 0.3, u1 + 0.3, 16.55, 16.78, -0.5, 0.72, TRIM);
    boxOf(stone, G, u0 - 0.42, u1 + 0.42, 16.78, 16.98, -0.5, 0.86, TRIM, false);
    // the parapet: piers, and seven balusters in each opening
    pierced(stone, G, u0, u1, 16.98, TOP - 0.22, open.map((u) => ({ u, w: 2.3, y0: 17.4, y1: 18.2 })), 0.12, STONE, 0.4);
    const B = G.turn((u0 + u1) / 2, -0.28, 2);
    pierced(stone, B, -(u1 - u0) / 2, (u1 - u0) / 2, 16.98, TOP - 0.22, open.map((u) => ({ u: (u0 + u1) / 2 - u, w: 2.3, y0: 17.4, y1: 18.2 })), 0, STONE, 0.02);
    for (const u of open) for (let i = 0; i < 7; i++) {
      const [x, z] = G.g(u + (i - 3) * 0.32, -0.08);
      stone.post(x, z, 0.055, 17.4, 17.62, TRIM, 5, 0.115);
      stone.post(x, z, 0.115, 17.62, 18.2, TRIM, 5, 0.05);
    }
    boxOf(stone, G, u0 - 0.1, u1 + 0.1, TOP - 0.22, TOP, -0.4, 0.24, TRIM);
  };
  crown(F, -mid, mid, BAYS);
  yield 'mob museum cornice';

  // ---- the brick behind and beside it, the two sides with their own stone and columns
  const wing = [-1, 1].map((s) => ({ u: s * 16.45, w: 1.35 }));
  const small = wing.flatMap(({ u, w }) => [[2.3, 4.5], [8.2, 10.3], [12.2, 14.3]].map(([y0, y1]) => ({ u, w, y0, y1 })));
  for (const s of [-1, 1]) {
    const [a, c] = s < 0 ? [-half, -mid] : [mid, half];
    for (const [y0, y1] of [[0.75, 6.75], [7.05, 11.3], [11.3, 15.3]]) pierced(brick, F, a, c, y0, y1, small.filter((h) => h.u * s > 0 && h.y0 > y0 && h.y1 < y1), -0.5, BRICK, 0.22, 0xb0705c);
    boxOf(stone, F, a, c, 0, 0.75, -0.9, -0.42, STONE, false);
    boxOf(stone, F, a, c, 6.75, 7.05, -0.9, -0.4, TRIM);
  }
  for (const h of small) boxOf(stone, F, h.u - 0.85, h.u + 0.85, h.y0 - 0.16, h.y0, -0.55, -0.38, TRIM);
  yield 'mob museum wings';
  const pane = k.art.cell(76, 118, sash(GREEN, 3, 4, { mid: 0.5 }));
  for (const h of small) hangCell(k.art, pane, F, h.u, h.y0, h.w, h.y1 - h.y0, -0.71);
  const wide = [0, 1, 2, 3].map((i) => k.art.cell(104, 336, bay(i)));
  high.forEach((h, i) => hangCell(k.art, wide[(i * 3 + 1) % 4], F, h.u, h.y0, h.w, h.y1 - h.y0, -0.41));
  const fan = k.art.cell(120, 190, arched(GREEN, sash(GREEN, 4, 5)));
  for (const h of [low[0], low[6]]) hangCell(k.art, fan, F, h.u, h.y0, h.w, h.y1 - h.y0, -0.5);
  const closed = k.art.cell(120, 224, arched('#15171a', shutDoors));
  for (const h of [low[1], low[5]]) hangCell(k.art, closed, F, h.u, h.y0, h.w, h.y1 - h.y0, -0.5);
  const flagged = k.art.cell(88, 398, banner);
  const hang = (G: Frame, u: number, v = 0.42): void => {
    hangCell(k.art, flagged, G, u, 7.5, 1.6, 7.25, v);
    for (const y of [7.55, 14.72]) k.metal.bar(G.p(u - 0.95, y, v - 0.02), G.p(u + 0.95, y, v - 0.02), 0.07, 0x2a2a2e);
  };
  hang(F, BAYS[0]);
  hang(F, BAYS[6]);
  const text = k.art.cell(1000, 34, (g, w, h, dark) => type(g, 'NATIONAL MUSEUM OF ORGANIZED CRIME AND LAW ENFORCEMENT', w / 2, h / 2, w * 0.99, h * 0.96, { font: SANS, color: dark ? '#3a2050' : '#6b5c42' }));
  hangCell(k.art, text, F, 0, 15.5, 22.4, 0.66, 0.38);
  yield 'mob museum windows';
  for (const s of [-1, 1]) {
    const G = F.turn(s * half, -deep / 2, s > 0 ? 1 : 3);
    const L = deep / 2;
    const bays = [-2, -1, 0, 1, 2].map((i) => i * 3.5);
    const wide2 = 9.4;
    const den = s > 0 ? M.DEN.back - L : 99;
    pierced(stone, G, -wide2, wide2, 0, 6.75, bays.map((u) => ({ u, w: 1.9, y0: 1.9, y1: 5.1, arch: true })), 0, STONE, 0.4, TRIM);
    pierced(stone, G, -wide2, wide2, 7.05, 15.3, bays.filter((u) => u).map((u) => ({ u, w: 2.2, y0: 7.55, y1: 14.95 })), 0, STONE, 0.4, TRIM);
    boxOf(stone, G, -wide2 - 0.08, wide2 + 0.08, 6.75, 7.05, -0.4, 0.2, TRIM);
    for (let i = 0; i < 6; i++) pilaster(stone, G, (i - 2.5) * 3.5, 0.95, 7.05, 15.3, 0, 0.24, TRIM, 5);
    yield 'mob museum side';
    crown(G, -wide2, wide2, bays);
    for (const u of bays) {
      hangCell(k.art, fan, G, u, 1.9, 1.9, 3.2, -0.36);
      if (u) hangCell(k.art, wide[(Math.round(u) + 8) % 4], G, u, 7.55, 2.2, 7.4, -0.38);
    }
    hang(G, 0, 0.36);
    for (const m of [-1, 1]) {
      const [a, c] = m < 0 ? [-L, -wide2] : [wide2, L];
      const holes = [[8.2, 10.3], [12.2, 14.3]].map(([y0, y1]) => ({ u: m * 10.95, w: 1.3, y0, y1 }));
      const door = m > 0 && den < 90 ? [{ u: den, w: M.DEN.w, y0: 0, y1: M.DEN.h }] : [];
      pierced(brick, G, a, c, 0, 6.75, door, -0.3, BRICK, 0.25, 0x5f3428);
      for (const [y0, y1, h] of [[6.75, 11.3, holes[0]], [11.3, 15.3, holes[1]]] as const) {
        pierced(brick, G, a, c, y0, y1, [h], -0.3, BRICK, 0.22, 0xb0705c);
        hangCell(k.art, pane, G, h.u, h.y0, h.w, h.y1 - h.y0, -0.51);
      }
      wall(stone, G, m * wide2, m > 0 ? 0 : -0.3, m * wide2, m > 0 ? -0.3 : 0, 0, ROOF, STONE);
    }
    yield 'mob museum side windows';
  }
  // the brick's own cornice, the back, the block in the court, the roof
  for (const [G, a, c, v] of [[F, -half, -mid - 0.02, -0.5], [F, mid + 0.02, half, -0.5], [F.turn(half, -deep / 2, 1), 9.4, deep / 2, -0.3], [F.turn(half, -deep / 2, 1), -deep / 2, -9.4, -0.3], [F.turn(-half, -deep / 2, 3), 9.4, deep / 2, -0.3], [F.turn(-half, -deep / 2, 3), -deep / 2, -9.4, -0.3]] as const) {
    boxOf(stone, G, a, c, 15.3, 16.1, v - 0.5, v + 0.25, TRIM);
    boxOf(stone, G, a - 0.02, c + 0.02, 16.1, 16.45, v - 0.5, v + 0.5, TRIM);
    boxOf(brick, G, a, c, 16.45, 17.6, v - 0.35, v, BRICK, false);
    boxOf(stone, G, a, c, 17.6, 17.78, v - 0.4, v + 0.06, TRIM);
  }
  const R = F.turn(0, -deep, 2);
  const court = M.BODY.court;
  pierced(brick, R, -half, half, 0, 17.6, [], 0, BRICK);
  for (const u of [-15.6, -12.6, 12.6, 15.6]) for (const y of [2.3, 8.2, 12.2]) hangCell(k.art, pane, R, u, y, 1.3, 2.1, 0.02);
  boxOf(brick, F, court.u0, court.u1, 0, 7.4, court.v0, court.v1, BRICK, false);
  wall(brick, F, court.u1, court.v0, court.u0, court.v0, 0, 7.4, BRICK);
  boxOf(stone, F, court.u0 - 0.1, court.u1 + 0.1, 7.4, 7.65, court.v0 - 0.1, court.v1, TRIM);
  const P = k.plain;
  sheetOf(P, F, [-half, ROOF, 0], [half, ROOF, 0], [half, ROOF, -deep], [-half, ROOF, -deep], 0xb9b3a6);
  for (const [u, v, w, d, h] of [[-8, -14, 5, 4, 2.2], [6, -16, 3, 3, 1.6], [11, -12, 2.4, 2.4, 1.4], [0, -9, 4, 2.6, 2.6]]) box(P, F, u - w / 2, u + w / 2, ROOF, ROOF + h, v - d / 2, v + d / 2, 0xa9a69c, false);
  flagpole(k, F, 0, -2.2, ROOF, 9.5, 4.2);
  yield 'mob museum roof';

  // ---- the landing, the steps and their rails, the beds beside them
  const s = { ...STAIR, c: 0xbdb7ab };
  sheetOf(P, F, [STAIR.u0, FLOOR, STAIR.v], [STAIR.u1, FLOOR, STAIR.v], [STAIR.u1, FLOOR, -0.55], [STAIR.u0, FLOOR, -0.55], 0xb3ada1);
  snug(b, F, STAIR.u0, STAIR.u1, -0.55, STAIR.v, 0, FLOOR);
  steps(b, P, F, s);
  for (const u of [-8.7, -5.3, -1.8, 1.8, 5.3, 8.7]) rail(k.metal, F, u, s, 0xc9a040);
  for (const m of [-1, 1]) {
    const [a, c] = m > 0 ? [STAIR.u1, 14.6] : [-14.6, STAIR.u0];
    boxOf(stone, F, a, c, 0, FLOOR + 0.1, 0, 3.1, STONE, false);
    sheetOf(P, F, [a + 0.2, FLOOR + 0.04, 2.9], [c - 0.2, FLOOR + 0.04, 2.9], [c - 0.2, FLOOR + 0.04, 0.3], [a + 0.2, FLOOR + 0.04, 0.3], 0x6b5140);
    boxOf(stone, F, a - 0.05, c + 0.05, FLOOR + 0.1, FLOOR + 0.24, 2.85, 3.16, TRIM);
    boxOf(stone, F, m > 0 ? a - 0.05 : c - 0.25, m > 0 ? a + 0.25 : c + 0.05, FLOOR + 0.1, FLOOR + 0.24, 0, 3.16, TRIM);
    snug(b, F, a, c, 0, 3.1, 0, FLOOR + 0.2, 0.3, true);
    // a lamp of iron and white glass at the head of the steps
    const L = F.p(m * 10.4, 0, 2.3);
    k.metal.post(L[0], L[2], 0.07, FLOOR, FLOOR + 2.3, 0x25282a, 8, 0.05);
    k.lamp.post(L[0], L[2], 0.2, FLOOR + 2.3, FLOOR + 2.75, 0xfff0cc, 8, 0.24);
    k.metal.post(L[0], L[2], 0.27, FLOOR + 2.75, FLOOR + 2.95, 0x25282a, 8, 0.03);
  }
  yield 'mob museum steps';

  // ---- the hall inside the three open doors
  hall(b, k, F);
  yield 'mob museum hall';
  den(b, k, F.turn(half, -deep / 2, 1));
  // what is solid: the block round the hall, and the piers between the doors
  const S = (u0: number, u1: number, v0: number, v1: number, y0 = 0, y1 = ROOF): void => solid(b, F, u0, u1, v0, v1, y0, y1);
  S(-half, HALL.u0, -deep, -0.35);
  S(HALL.u1, half, -deep, -0.35);
  S(HALL.u0, HALL.u1, -deep, HALL.v0);
  S(HALL.u0, HALL.u1, HALL.v0, 0, 5.6, ROOF);
  S(court.u0, court.u1, court.v0, court.v1, 0, 7.4);
  for (const u of [-1.5, -0.5, 0.5, 1.5]) snug(b, F, u * BAY - BAY / 2 + 1.08, u * BAY + BAY / 2 - 1.08, -0.55, 0, 0, 5.6, 0.3, true);
  clad(b, stone, 'ashlar', PURPLE, 0.8, 20);
  yield 'mob museum stone';
  clad(b, brick, 'bricks', 0xb078d8, 0.5, 18);
}

const mugs: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a4038' : '#d8d2c4', 0, 0, w, h);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) {
    const [x, y, c] = [w * (0.02 + i * 0.163), h * (0.04 + j * 0.49), w * 0.15];
    fill(g, '#8f8a80', x, y, c, h * 0.43);
    disc(g, '#cfc8ba', x + c / 2, y + h * 0.18, h * 0.085);
    fill(g, '#2a2a2c', x + c * 0.18, y + h * 0.27, c * 0.64, h * 0.16);
    fill(g, '#26262a', x + c * 0.26, y + h * 0.07, c * 0.48, h * 0.045);
    fill(g, '#26262a', x + c * 0.14, y + h * 0.11, c * 0.72, h * 0.015);
    fill(g, '#efeade', x + c * 0.2, y + h * 0.36, c * 0.6, h * 0.05);
  }
};
const fee: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#2a2420' : '#17181b', 0, 0, w, h);
  type(g, 'TICKETS', w / 2, h * 0.2, w * 0.7, h * 0.26, { font: SANS, color: '#f3efe4' });
  type(g, 'The Underground is round the side.', w / 2, h * 0.55, w * 0.84, h * 0.14, { font: SERIF, color: '#d9b45a' });
  type(g, 'You did not hear it from us.', w / 2, h * 0.78, w * 0.7, h * 0.12, { font: SERIF, color: '#d9b45a' });
};
/** The bricks of a garage in Chicago, where seven men stood on Valentine's Day 1929. */
const wallOf: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#6a625a' : '#a79f94', 0, 0, w, h);
  let s = 9;
  const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  const [bw, bh] = [w / 14, h / 15];
  for (let j = 0; j < 15; j++) for (let i = -1; i < 14; i++) {
    const v = (dark ? 0.8 : 1) * (0.75 + r() * 0.3);
    fill(g, `rgb(${(166 * v) | 0},${(98 * v) | 0},${(76 * v) | 0})`, i * bw + (j % 2 ? bw / 2 : 0) + 1, j * bh + 1, bw - 2, bh - 2);
  }
  for (let i = 0; i < 34; i++) {
    const [x, y] = [w * (0.06 + r() * 0.88), h * (0.36 + r() * 0.3)];
    disc(g, '#d8cbb8', x, y, bh * (0.2 + r() * 0.2));
    disc(g, '#2b2320', x, y, bh * 0.13);
    if (i % 3 === 0) {
      g.strokeStyle = 'rgba(200,30,30,0.75)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(x, y, bh * 0.42, 0, 7);
      g.stroke();
    }
  }
};

function hall(b: DistrictBuilder, k: Kit, F: Frame): void {
  const { u0, u1, v0, v1, top } = HALL;
  const [P, L] = [k.plain, k.lamp];
  const n = 12;
  const [du, dv] = [(u1 - u0) / n, (v1 - v0) / 8];
  // black and white squares, set in a border
  for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) sheetOf(P, F, [u0 + i * du, FLOOR + 0.004, v0 + (j + 1) * dv], [u0 + (i + 1) * du, FLOOR + 0.004, v0 + (j + 1) * dv], [u0 + (i + 1) * du, FLOOR + 0.004, v0 + j * dv], [u0 + i * du, FLOOR + 0.004, v0 + j * dv], (i + j) % 2 ? 0xe9e4d8 : 0x3a3936);
  snug(b, F, u0, u1, v0, v1, 0, FLOOR + 0.004);
  // marble as high as a man, plaster over it, a cornice, a ceiling with three lamps
  for (const [a, c, d, e] of [[u0, v0, u1, v0], [u0, v1, u0, v0], [u1, v0, u1, v1]]) {
    wall(P, F, a, c, d, e, FLOOR, FLOOR + 1.35, 0x51685c);
    wall(L, F, a, c, d, e, FLOOR + 1.35, FLOOR + 1.45, 0xb79a62);
    wall(L, F, a, c, d, e, FLOOR + 1.45, top, 0xb39f7c);
  }
  // (the front wall seen from in here)
  const I = F.turn(0, v1, 2);
  pierced(P, I, -u1, -u0, FLOOR, top, [-1, 0, 1].map((i) => ({ u: i * BAY, w: 2.15, y0: FLOOR, y1: 5.3, arch: true })), 0, 0xd8cba8, 0.02);
  sheetOf(L, F, [u0, top, v0], [u1, top, v0], [u1, top, v1], [u0, top, v1], 0x9c917c);
  for (const u of [-3.6, 0, 3.6]) {
    const [x, z] = F.g(u, -3.8);
    k.metal.post(x, z, 0.02, top - 0.9, top, 0xb08a3c, 6);
    L.post(x, z, 0.12, top - 1.2, top - 0.9, 0xffe6b0, 12, 0.36);
  }
  const [lx, lz] = F.g(0, -3.8);
  b.light(0xffd9a0, 9, 13, lx, 4.3, lz, 0.25);
  // doors standing open at each of the three arches
  for (const i of [-1, 0, 1]) for (const s of [-1, 1]) {
    const D = F.at(i * BAY + s * 1.02, v1 - 0.04, s * 1.75);
    const [a, c] = s > 0 ? [-0.98, 0] : [0, 0.98];
    for (const [p, q, y0, y1] of [[a, a + 0.1, 0, 2.6], [c - 0.1, c, 0, 2.6], [a, c, 0, 0.3], [a, c, 2.45, 2.6]]) box(P, D, p, q, FLOOR + y0 + 0.01, FLOOR + y1, -0.03, 0.03, 0x1a1c1f);
  }
  const g = new Faces();
  for (const i of [-1, 0, 1]) {
    const h = { u: i * BAY, w: 2.15, y0: FLOOR + 2.62, y1: 5.3, arch: true };
    const line = head(h);
    const ring: P2[] = [[h.u - 1.075, h.y0], [h.u + 1.075, h.y0], ...[...line].reverse()];
    g.fan(ring.map(([u, y]) => F.p(u, y, v1 + 0.06)), ring);
    box(P, F, h.u - 1.075, h.u + 1.075, h.y0 - 0.08, h.y0 + 0.04, v1, v1 + 0.12, 0x1a1c1f);
  }
  g.mesh(b, clear(b), false);

  // ---- the wall from Chicago behind glass, the desk, the rogues' gallery, the lift
  hangCell(k.art, k.art.cell(252, 210, wallOf), F, -2.6, FLOOR + 0.55, 3.6, 3, v0 + 0.06);
  box(P, F, -4.6, -0.6, FLOOR, FLOOR + 0.5, v0 + 0.02, v0 + 0.5, 0x24211f);
  for (const y of [FLOOR + 0.5, FLOOR + 3.6]) box(k.metal, F, -4.55, -0.65, y, y + 0.05, v0 + 0.38, v0 + 0.44, 0x8d8f92);
  solid(b, F, -4.6, -0.6, v0, v0 + 0.5, FLOOR, FLOOR + 3.6);
  const D = M.DESK;
  box(P, F, D.u0, D.u1, FLOOR, FLOOR + 1.04, D.v0, D.v1, 0x5d3a24);
  box(P, F, D.u0 - 0.06, D.u1 + 0.06, FLOOR + 1.04, FLOOR + 1.1, D.v0 - 0.05, D.v1 + 0.06, 0x2b2422);
  for (let u = D.u0 + 0.35; u < D.u1; u += 0.68) box(P, F, u - 0.26, u + 0.26, FLOOR + 0.16, FLOOR + 0.9, D.v1, D.v1 + 0.03, 0x744a2e);
  solid(b, F, D.u0, D.u1, D.v0, D.v1, FLOOR, FLOOR + 1.1);
  hangCell(k.art, k.art.cell(230, 84, fee), F, 3.3, FLOOR + 2.5, 3, 1.1, v0 + 0.05);
  const W = F.turn(u0, (v0 + v1) / 2, 1);
  hangCell(k.art, k.art.cell(252, 109, mugs), W, 0.4, FLOOR + 1.6, 4.4, 1.9, 0.03);
  const E = F.turn(u1, (v0 + v1) / 2, 3);
  hangCell(k.art, k.art.cell(130, 170, (gg, w, h, dark) => {
    fill(gg, dark ? '#8a6c3a' : '#b08d4e', 0, 0, w, h);
    for (const x of [0.06, 0.52]) {
      fill(gg, dark ? '#5d4926' : '#7d6434', w * x, h * 0.05, w * 0.42, h * 0.95);
      for (let i = 0; i < 5; i++) fill(gg, dark ? '#a5834a' : '#c9a662', w * (x + 0.04 + i * 0.08), h * 0.09, w * 0.015, h * 0.87);
    }
    fill(gg, '#f0ead9', w * 0.24, h * 0.42, w * 0.52, h * 0.16);
    type(gg, 'TOUR STARTS ON 3', w / 2, h * 0.47, w * 0.46, h * 0.05, { font: SANS, color: '#2a221a' });
    type(gg, 'ticket holders only', w / 2, h * 0.535, w * 0.42, h * 0.04, { font: SERIF, color: '#2a221a' });
  }), E, 0.6, FLOOR, 1.9, 2.5, 0.03);
  // a rack of hats and shirts
  for (let i = 0; i < 4; i++) {
    const [x, z] = F.g(4.9, -1.4 - i * 0.42);
    k.metal.bar([x, FLOOR, z], [x, FLOOR + 1.4, z], 0.03, 0x8d8f92);
    k.plain.post(x, z, 0.2, FLOOR + 1.4, FLOOR + 1.43, 0x26262a, 12);
    k.plain.post(x, z, 0.12, FLOOR + 1.43, FLOOR + 1.56, i % 2 ? 0x3a3a40 : 0x6b5640, 10, 0.1);
  }
  solid(b, F, 4.7, 5.2, -2.9, -1.2, FLOOR, FLOOR + 1.4);
}

/** The way into the bar in the basement: a plain door, a red lamp over it, a hatch at the height of a man's eyes. */
function den(b: DistrictBuilder, k: Kit, G: Frame): void {
  const u = M.DEN.back - M.BODY.deep / 2;
  const { w, h } = M.DEN;
  const door = k.art.cell(96, 188, (g, cw, ch, dark) => {
    fill(g, dark ? '#30201c' : '#3a2a26', 0, 0, cw, ch);
    fill(g, dark ? '#46302a' : '#523c35', cw * 0.07, ch * 0.03, cw * 0.86, ch * 0.94);
    for (let j = 0; j < 7; j++) for (const x of [0.13, 0.87]) disc(g, '#8a6f52', cw * x, ch * (0.08 + j * 0.14), cw * 0.02);
    fill(g, '#14100f', cw * 0.28, ch * 0.24, cw * 0.44, ch * 0.075);
    fill(g, dark ? '#ffb45a' : '#7a5a3a', cw * 0.31, ch * 0.25, cw * 0.38, ch * 0.055);
    fill(g, '#b58d45', cw * 0.8, ch * 0.5, cw * 0.06, ch * 0.1);
    fill(g, '#e9dfc4', cw * 0.2, ch * 0.66, cw * 0.6, ch * 0.13);
    type(g, 'KNOCK TWICE', cw / 2, ch * 0.7, cw * 0.52, ch * 0.05, { font: SANS, color: '#241a16' });
    type(g, 'no cops, no dogs', cw / 2, ch * 0.755, cw * 0.46, ch * 0.035, { font: SERIF, color: '#241a16' });
  });
  hangCell(k.art, door, G, u, 0, w, h, -0.5);
  box(k.plain, G, u - 0.95, u + 0.95, h + 0.12, h + 0.2, -0.3, 0.75, 0x1b1b1e);
  for (const s of [-0.9, 0.9]) k.metal.bar(G.p(u + s, h + 0.7, -0.28), G.p(u + s, h + 0.2, 0.7), 0.035, 0x1b1b1e);
  k.lamp.box(...G.p(u, h + 0.55, -0.18), 0.2, 0.28, 0.2, G.yaw, 0xff3320);
  hangCell(k.art, k.art.cell(190, 60, (g, cw, ch, dark) => {
    fill(g, '#15130f', 0, 0, cw, ch);
    type(g, 'THE UNDERGROUND', cw / 2, ch * 0.4, cw * 0.88, ch * 0.4, { font: SERIF, color: dark ? '#ffcf74' : '#d9b45a' });
    type(g, 'speakeasy and distillery', cw / 2, ch * 0.78, cw * 0.62, ch * 0.2, { font: SERIF, color: '#d9cba8' });
  }), G, u, h + 0.95, 2.1, 0.66, -0.26);
}

const FACTS = [
  'Volunteer: “This was the post office and the federal courthouse, finished in 1933. The courtroom is on the second floor, just as it was.”',
  'Volunteer: “In November 1950 Senator Kefauver held a hearing in that courtroom. Half the witnesses had forgotten their own names.”',
  'Volunteer: “We opened on February 14, 2012. Valentine’s Day. The wall over there will tell you why.”',
  'Volunteer: “It cost the city one dollar to buy the building. It cost forty-two million to do it up.”',
];

function* life(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const F = frame();
  const w = (u: number, v: number): P => M.world(u, v);
  const walk: P[] = [w(-19.5, 0), w(-19.5, 8), w(19.5, 8), w(19.5, 0)];
  plazaFloor(b, walk, { base: '#b7b0a3', joint: '#857e73', along: [Math.cos(ME.frame.yaw), -Math.sin(ME.frame.yaw)], slabs: 6, metres: 7.2 }, FLOOR_Y);
  plazaFloor(b, [w(18.4, 0), w(22.6, 0), w(22.6, -27), w(18.4, -27)], { base: '#aca598', joint: '#7f786d', along: [Math.cos(ME.frame.yaw), -Math.sin(ME.frame.yaw)], slabs: 6, metres: 7.2 }, FLOOR_Y);
  yield 'mob museum walk';
  const g = new Garden();
  for (const m of [-1, 1]) for (const [u, v, r] of [[10.2, 1.1, 0.5], [11.4, 1.7, 0.75], [12.8, 1.1, 0.7], [13.9, 2.1, 0.55], [12.1, 2.4, 0.4]]) if (!(u < 10.5 && v > 2)) g.heap(...F.g(m * u, v), r, Math.round(u * 19 + m * 5 + 40), v > 2 ? 12 : 0, LANTANA, FLOOR + 0.05, 0.9);
  g.plant(b);
  yield 'mob museum beds';
  const tree = (kind: number, u: number, v: number, s: number): number[] => [kind, ...w(u, v), s];
  yield* plant(b, [...tree(FAN, -17.4, 4.6, 13.5), ...tree(FAN, -15.8, 6.3, 11), ...tree(FAN, 17.2, 4.4, 14.5), ...tree(FAN, 15.9, 6.2, 12), ...tree(FAN, 20.9, 3, 12.5), ...tree(LEAF, 21.4, -7.4, 4.6), ...tree(LEAF, 21.4, -14.4, 4.8)], ME.origin, blocked);
  const k = Kit.of(b, 'block');
  // the plaque by the steps, a bench under the palms on either side
  const S = F.at(9.9, 3.12, 0);
  hangCell(k.art, k.art.cell(170, 130, (gg, cw, ch) => {
    fill(gg, '#c39a55', 0, 0, cw, ch);
    fill(gg, '#4a352b', 5, 5, cw - 10, ch - 10);
    for (const [t, y, s] of [['NATIONAL REGISTER', 0.24, 0.13], ['OF HISTORIC PLACES', 0.4, 0.13], ['UNITED STATES POST OFFICE', 0.6, 0.09], ['AND COURTHOUSE', 0.72, 0.09], ['c. 1933', 0.87, 0.12]] as const) type(gg, t, cw / 2, ch * y, cw * 0.84, ch * s, { font: SERIF, color: '#e8cb8e' });
  }), S, 0.95, 0.42, 0.98, 0.75, 0.02);
  for (const m of [-1, 1]) {
    const B = F.at(m * 12.6, 4.3, 0);
    box(k.stone, B, -0.95, 0.95, 0, 0.36, -0.2, 0.2, 0xd9cdb4);
    box(k.plain, B, -1.05, 1.05, 0.36, 0.46, -0.25, 0.25, 0xcbbfa6);
    const [x, z] = B.g(0, 0);
    b.seat({ kind: 'bench', x, y: 0, z, h: 0.46, yaw: B.yaw });
    solid(b, B, -1, 1, -0.24, 0.24, 0, 0.45);
  }
  const talk = (label: string, hint: string, u: number, v: number, y: number, radius: number, say: () => string): void => {
    b.shopSpots.push({ kind: 'talk', position: b.toWorld(...((q) => [q[0], y, q[1]] as const)(F.g(u, v))), radius, label, hint, say });
  };
  let [told, door] = [0, 0];
  talk('The volunteer', 'ask about the building', -4.4, -1.8, FLOOR, 1.9, () => FACTS[told++ % FACTS.length]);
  talk('The wall', 'look at the wall', -2.6, HALL.v0 + 1.3, FLOOR, 1.7, () => 'Bricks from 2122 North Clark Street, Chicago. On February 14, 1929 seven men were stood against them. Later they were a wall in a night club in Canada. In the men’s room.');
  talk('The plaque', 'read the plaque', 10.8, 3.9, 0, 1.4, () => 'United States Post Office and Courthouse, 1933. On the National Register of Historic Places. Lou reads the part that says no soliciting twice.');
  const side = F.turn(M.BODY.half, -M.BODY.deep / 2, 1);
  const at = (u: number, v: number): readonly [number, number, number] => ((q) => [q[0], 0, q[1]] as const)(side.g(u, v));
  const du = M.DEN.back - M.BODY.deep / 2;
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(...at(du - 1.8, 0.9)), radius: 1.3, label: 'The doorman', hint: 'say the password', say: () => ['Doorman: “Password?” Lou says nothing. “Good. That is the password.”', 'Doorman: “Everything we pour downstairs we make downstairs. Ladder’s for people. You use the hatch.”', 'Doorman: “In 1933 there were four hundred bootleggers in this county and one judge. He was thirsty too.”'][door++ % 3] });
  b.shopSpots.push({ kind: 'store', position: b.toWorld(...at(du, 0.5)), radius: 1.2, label: 'The Underground', hint: 'knock twice at the hatch', catalog: 'mob-underground' });
  const D = M.DESK;
  const desk = (u: number): readonly [number, number, number] => ((q) => [q[0], FLOOR, q[1]] as const)(F.g(u, D.v1 + 0.3));
  b.shopSpots.push({ kind: 'store', position: b.toWorld(...desk(D.u0 + 0.5)), end: b.toWorld(...desk(D.u1 - 0.5)), radius: 1.6, label: 'The Mob Museum', hint: 'tickets and the store', catalog: 'mob-museum' });
  const who = (u: number, v: number, y: number, yaw: number, pose: Stander['pose'], look?: Stander['look'], G = F): Stander => ({ x: G.g(u, v)[0], y, z: G.g(u, v)[1], yaw: G.yaw + yaw, pose, look });
  standers(b, 'mob', [who(-4.6, -1.3, FLOOR, 1.2, 'talk', { top: 0x7a1c1c }), who(3.3, -6.3, FLOOR, 0, 'free', { top: 0x23252b }), who(-2.2, -5.4, FLOOR, Math.PI, 'photo'), who(-3.1, -5.2, FLOOR, 2.9, 'gawk'), who(-6.6, 5.6, 0, Math.PI, 'photo'), who(5.6, 6.2, 0, 2.7, 'free'), who(6.4, 6, 0, -1.8, 'talk'), who(du - 1.75, 0.35, 0, 0.1, 'pockets', { top: 0x17181b, vest: 0x6d1420 }, side)]);
  yield 'mob museum people';
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear2, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: ME.id,
    zone: ME.zone,
    origin: ME.origin,
    site: ME.site,
    seenFrom: 420, near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 45000, geometryMB: 3, canvasMB: 14 },
    pieces: [shape, (b) => life(b, (x, z, r) => clear2.blocks(x, z, r))],
  });
}
