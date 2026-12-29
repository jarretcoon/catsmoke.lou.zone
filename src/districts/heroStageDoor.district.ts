// The Stage Door Casino (`?district=heroStageDoor`), half a block off the Boulevard since 1976: a low flat box with an awning round it, bulbs under the edge,
// white letter boards on the roof, red window frames with the machines behind them, a black door full of stickers, the liquor store on Linq Lane, and
// the yellow and red sign on its pole. The doors open on insideStageDoor.district.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR, LIQUOR_DOOR } from '../realMap/stageDoorFacts.ts';
import { Faces, bollards, dress, forecourt, outward, tint } from './hallKit.ts';
import type { P } from './hallKit.ts';
import { AWNING, BOARD, BOLLARDS, EDGE, HOUSE, MAST, ORIGIN, POSTS, SITE, TOP, WAITING, WEST_ROOF } from './heroStageDoorPlan.ts';
import { edge, letters, liquor, machines, mast, stickers } from './heroStageDoorArt.ts';
import { local, solidRing } from './heroChapelKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import type { Paint } from './roadsideKit.ts';
import { boards, box, doorOf, hang, inset, leaves, stucco, wall } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const BULB = new THREE.Color(0xffd890);
const RED = new THREE.Color(0xff3626);
const GREEN = '#1f6a34';
const MAROON = '#5a201a';
/** The walls the walks run along: Flamingo Road's from east to west, Linq Lane's from north to south. */
const [SE, SW, NW, STEP, , BACK] = [HOUSE[2], HOUSE[3], HOUSE[4], HOUSE[5], HOUSE[0], HOUSE[6]];

function* house(b: DistrictBuilder): Generator<string> {
  const [plain, cap, trim, panes, soffit] = Array.from({ length: 5 }, () => new Faces(O));
  const sheet = boards(b);
  const WIN = 2.9;
  const south = (z: number, nz: number): boolean => nz > 0.9 && z > 13;
  const west = (x: number, z: number, nx: number): boolean => nx < -0.9 && (z < -5.1 || x < 380);
  dress(HOUSE, 0, TOP, 8, (x, z, nx, nz) => (south(z, nz) || west(x, z, nx) ? null : plain), 8);
  // (the two walls on the walks are painted up to the roof's edge)
  wall(plain, SW, SE, WIN, TOP, 8, 8);
  wall(plain, BACK, STEP, WIN, TOP, 8, 8);
  wall(plain, NW, SW, WIN, TOP, 8, 8);
  // A painted piece of wall between two points of it, seen from outside; `ux, uz`: to the reader's right.
  const piece = (a: P, c: P, paint: Paint): void => {
    const w = Math.hypot(c[0] - a[0], c[1] - a[1]);
    hang(sheet, O, sheet.cell(w * 40, WIN * 40, paint), [(a[0] + c[0]) / 2, WIN / 2, (a[1] + c[1]) / 2], (c[0] - a[0]) / w, (c[1] - a[1]) / w, w, WIN);
  };
  const on = (a: P, c: P, s: number): P => [a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s];
  // Flamingo Road, read from west to east: stickers, the door, stickers, windows
  const sx = (x: number): P => on(SW, SE, (x - SW[0]) / (SE[0] - SW[0]));
  piece(SW, sx(DOOR.x - DOOR.half), stickers(DOOR.x - DOOR.half - SW[0], 11));
  piece(sx(DOOR.x + DOOR.half), sx(385.8), stickers(385.8 - DOOR.x - DOOR.half, 23));
  piece(sx(385.8), sx(391.4), machines(5.6, 31));
  piece(sx(391.4), SE, machines(5.7, 47));
  doorOf(DOOR, panes, trim);
  hang(sheet, O, sheet.cell(120, 26, edge('STAGE DOOR', '#141416', '#ffd428')), [DOOR.x, (DOOR.h + 0.12 + WIN) / 2, DOOR.z + 0.02], 1, 0, DOOR.half * 2 + 0.2, WIN - DOOR.h - 0.1);
  yield 'south';
  // Linq Lane, read from north to south: posters, the door, posters
  const wz = (z: number): P => on(BACK, STEP, (z - BACK[1]) / (STEP[1] - BACK[1]));
  piece(BACK, wz(LIQUOR_DOOR.z - LIQUOR_DOOR.half), liquor(10.8, [['TEQUILA', '#f4efe2', '#1a4a3a'], ['BOURBON', '#141416', '#d8a03a'], ['ICE COLD', '#2a6ad0', '#ffffff'], ['VODKA', '#e6ecf0', '#2a3a6a']], 5));
  piece(wz(LIQUOR_DOOR.z + LIQUOR_DOOR.half), STEP, liquor(7.1, [['BEER', '#1f6a34', '#ffffff'], ['SOUVENIRS', '#f0c02c', '#b01c16'], ['WHISKEY', '#141416', '#f4efe2']], 9));
  hang(sheet, O, sheet.cell(120, 26, edge('LIQUOR', '#c4211a')), [LIQUOR_DOOR.x - 0.02, (LIQUOR_DOOR.h + 0.12 + WIN) / 2, LIQUOR_DOOR.z], 0, 1, LIQUOR_DOOR.half * 2 + 0.2, WIN - LIQUOR_DOOR.h - 0.1);
  doorOf(LIQUOR_DOOR, panes, trim);
  piece(NW, SW, stickers(19, 71));
  // the short wall at the corner, where the two walks meet
  piece(STEP, NW, edge('24 HOURS', '#c4211a'));
  yield 'west';
  const rim = inset(outward(HOUSE), -0.12);
  cap.band(rim, TOP - 0.25, TOP + 0.05, 4, 4, { closed: true });
  cap.deck(rim, TOP + 0.05, 4);
  cap.deck(rim, TOP - 0.25, 4, true);
  plain.mesh(b, stucco(b, 'stage plain', '#cfc3ad', 'rgba(110,96,74,0.3)', '#3a332a', 'rgba(255,214,150,0.35)'));
  tint(b, cap, 0x7a2018);
  tint(b, trim, 0xb01c16);
  tint(b, soffit, 'soffit');
  panes.mesh(b, leaves(b, 'stage doors', '#141416', '#c8583a'), false);
  yield 'house';
  solidRing(b, local(HOUSE, O), 0, TOP);
  b.building(X(388), Z(-5), 16, 38, '#cfc3ad', 'Stage Door Casino');
  yield 'solid house';
}

function* awnings(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [roof, under, posts, trim, bulbs] = [new Faces(O), new Faces(O), new Faces(O), new Faces(O), new Pile()];
  const sheet = boards(b);
  const { under: y0, top: y1 } = EDGE;
  const [my, mh] = [(y0 + y1) / 2, y1 - y0];
  for (const ring of [WEST_ROOF, AWNING]) {
    roof.deck(ring, y1, 4);
    under.deck(ring, y0, 4, true);
    roof.band(outward(ring), y0, y1, 4, 4, { closed: true });
  }
  // the painted boards on the edges, bulbs under them, the letter boards on top
  const strip = (a: P, c: P, paint: Paint, y = my, h = mh, out = 0.03): void => {
    const w = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const [ux, uz] = [(c[0] - a[0]) / w, (c[1] - a[1]) / w];
    // (to the right of whoever reads lies the wall's end; the reader stands to the left of the way a to c)
    hang(sheet, O, sheet.cell(Math.min(1000, w * 44), h * 44, paint), [(a[0] + c[0]) / 2 - uz * out, y, (a[1] + c[1]) / 2 + ux * out], ux, uz, w, h);
  };
  const [aw, ae, an]: P[] = [[378.65, 16.02], [398.72, 15.78], [398.48, -5.85]];
  const [wn, ws]: P[] = [[376.6, -25.28], [376.85, -5.05]];
  const part = (a: P, c: P, s: number): P => [a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s];
  strip(aw, part(aw, ae, 0.36), edge('STAGE DOOR', GREEN, '#ffffff', '$2 HEINEKEN'));
  strip(part(aw, ae, 0.36), ae, edge('1/4 LB BEEF HOT DOG', MAROON, '#f4e6c8', 'SLOTS'));
  strip(ae, part(ae, an, 0.5), edge('PACKAGED LIQUOR', '#c4211a'));
  strip(part(ae, an, 0.5), an, edge('SOUVENIRS', GREEN));
  strip(wn, part(wn, ws, 0.62), edge('1/4 LB BEEF HOT DOG', MAROON, '#f4e6c8', '$4'));
  strip(part(wn, ws, 0.62), ws, edge('STAGE DOOR', GREEN));
  const [by, bh] = [(BOARD.y0 + BOARD.y1) / 2, BOARD.y1 - BOARD.y0];
  strip(aw, ae, letters('CHEAP BEER, LOUD CARPET, SAME DOOR SINCE 1976', 'CATS DRINK HALF PRICE. NOT REALLY'), by, bh, 0.04);
  strip(part(ae, an, 0.02), part(ae, an, 0.6), letters('DISCOUNT LIQUOR'), by, bh, 0.04);
  strip(part(wn, ws, 0.3), ws, letters('DISCOUNT LIQUOR'), by, bh, 0.04);
  for (const [a, c] of [[aw, ae], [part(ae, an, 0.02), part(ae, an, 0.6)], [part(wn, ws, 0.3), ws]] as const) {
    const w = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const [ux, uz] = [(c[0] - a[0]) / w, (c[1] - a[1]) / w];
    trim.bar((a[0] + c[0]) / 2 + uz * 0.2, (a[1] + c[1]) / 2 - ux * 0.2, ux, uz, w / 2, 0.22, BOARD.y0 - 0.15, BOARD.y1 + 0.06, 4);
  }
  yield 'boards';
  for (const [a, c] of [[aw, ae], [ae, an], [wn, ws]] as const) {
    const n = Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 0.55);
    for (let i = 1; i < n; i++) {
      const [x, z] = part(a, c, i / n);
      bulbs.add(new THREE.SphereGeometry(0.06, 6, 4), X(x), y0 - 0.03, Z(z));
    }
    for (let i = 0; i < 6; i++) {
      const [x, z] = part(a, c, (i + 0.5) / 6);
      glow.point(X(x), y0 - 0.2, Z(z), BULB);
    }
  }
  for (const [x, z] of POSTS) {
    box(posts, x - 0.12, x + 0.12, z - 0.12, z + 0.12, 0, y0);
    b.collider(X(x) - 0.13, X(x) + 0.13, Z(z) - 0.13, Z(z) + 0.13, 0, y0, true);
  }
  b.collider(X(376.7), X(382), Z(-25.3), Z(-5.1), y0, y1);
  b.collider(X(378.65), X(398.6), Z(13.9), Z(15.8), y0, y1);
  yield 'bulbs';
  // the sign on its pole
  const m = MAST;
  const pole = new Pile();
  pole.bar(new THREE.Vector3(X(m.x), 0, Z(m.z)), new THREE.Vector3(X(m.x), m.y0 + 1, Z(m.z)), m.r, 10);
  b.collider(X(m.x - m.r), X(m.x + m.r), Z(m.z - m.r), Z(m.z + m.r), 0, m.y0, true);
  const face = sheet.cell(250, 412, mast);
  for (const s of [1, -1]) hang(sheet, O, face, [m.x + s * 0.32, (m.y0 + m.top) / 2, m.z], 0, -s, m.wide, m.top - m.y0);
  const h = m.top - m.y0;
  box(trim, m.x - 0.3, m.x + 0.3, m.z - m.wide * 0.48, m.z + m.wide * 0.48, m.y0 + 0.02, m.y0 + h * 0.28);
  box(trim, m.x - 0.3, m.x + 0.3, m.z - m.wide * 0.499, m.z + m.wide * 0.499, m.y0 + h * 0.32, m.y0 + h * 0.784);
  box(trim, m.x - 0.3, m.x + 0.3, m.z - m.wide * 0.4, m.z + m.wide * 0.4, m.y0 + h * 0.81, m.top - 0.1);
  for (const s of [-1, 1]) for (let y = m.y0 + 1.9; y < m.y0 + 4.3; y += 0.6) glow.point(X(m.x), y, Z(m.z + s * 1.75), RED);
  tint(b, roof, 0x6a5a44);
  tint(b, under, 'soffit');
  tint(b, posts, 0xb01c16);
  tint(b, trim, 0x2a2622);
  tint(b, bulbs, 'lamp');
  tint(b, pole, 0x8a8f94);
  yield 'sign';
}

function* ground(b: DistrictBuilder): Generator<string> {
  const paved = new Faces(O);
  for (const [x0, x1, z0, z1] of [[375, 382.1, -25.4, -5.1], [375, 378.5, -5.1, 14], [375, 399.6, 14, 17.8], [397.1, 399.6, -5.8, 14]] as const) paved.deck([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0.02, 4);
  paved.mesh(b, forecourt(b, '#8f8b84', '#6c6862'));
  bollards(b, O, BOLLARDS);
  yield 'ground';
  const poses = ['talk', 'free', 'phone', 'talk', 'pockets', 'phone'] as const;
  standers(b, 'stage-door', WAITING.map(([x, z, yaw], i) => ({ x: X(x), y: 0, z: Z(z), yaw, pose: poses[i % poses.length] })));
  yield 'people';
  yield* boards(b).build(0.1, 0.95, { roughness: 0.5, alphaTest: 0.4 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-stage-door',
    zone: 'Stage Door Casino',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 260,
    paving: null,
    estimate: { vertices: 9000, geometryMB: 1, canvasMB: 14 },
    pieces: [house, awnings, ground],
  });
}
