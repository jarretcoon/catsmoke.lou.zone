// The Bonanza Gift Shop, "World's Largest Gift Shop", after photographs: white backlit marquees between rows of bulbs round the lot, the round red neon sign on the
// corner, the barn-red GENERAL STORE. Numbers: src/realMap/bonanzaFacts.ts. Lab entry: `?district=heroBonanza`.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR, OUTLINE, WALLS } from '../realMap/bonanzaFacts.ts';
import { bonanzaInside, bonanzaSolids } from './heroBonanzaInside.ts';
import '../world/doorOddsCatalogs';
import { mallStore } from '../world/mallCatalogs.ts';
import { NARROW_FONT, SLAB_FONT, words as cutWords } from './boneyardKit.ts';
import type { Cut } from './boneyardKit.ts';
import { raised } from './civicKit.ts';
import { forecourt } from './hallKit.ts';
import { Frame, Kit, arc, box, hangCell, local, plate, sheetOf, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const ID = 'hero-bonanza';
const O = { x: 1350, z: -3255 } as const;
/** The canopy over the walk, the white faces of the marquees and the gold bands over and under them, the roof. */
const [UNDER, FACE0, FACE1, TOP, ROOF] = [3, 3.32, 5.4, 6, 5.3] as const;
const [GOLD, BLACK, BRICK, BARN, NEON, WOOD] = [0xe0a81c, 0x17171a, 0xa03a22, 0x8d4236, 0xff3a22, 0x3c2014];

/** Words cut fine enough to read however long the line is. */
const words = (text: string, font: string, w: number, h: number): Cut => cutWords(text, font, w, h, 0, Math.round(Math.min(1500, Math.max(260, (30 * w) / h))));

function side(ring: readonly (readonly [number, number])[], i: number): [Frame, number] {
  const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
  return [new Frame((p[0] + q[0]) / 2 - O.x, (p[1] + q[1]) / 2 - O.z, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), Math.hypot(q[0] - p[0], q[1] - p[1])];
}
/** The same letters turned about their middle by `a` and set at (u, y). */
const turned = (c: Cut, a: number, u: number, y: number): Cut => {
  const [co, si] = [Math.cos(a), Math.sin(a)];
  const t = ([x, z]: P2): P2 => [u + x * co - z * si, y + x * si + z * co];
  return { ...c, parts: c.parts.map((p) => ({ ...p, rings: p.rings.map((r) => r.map(t)), pts: p.pts.map(t) })) };
};

/** One marquee along a wall's roof edge: gold band with bulbs, white face with its ribs, red tube under it; black letters stand out from it. */
interface Marquee {
  readonly u0: number;
  readonly u1: number;
  readonly big: string;
  readonly small?: string;
  readonly ink?: number;
  readonly under?: 'red' | 'arches';
}

function* fronts(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  const [rim, inner] = [local(OUTLINE, O) as P2[], local(WALLS, O) as P2[]];
  // (the walls have a way in at the doors, and two halls behind it: heroBonanzaInside.ts)
  const round = [...inner, inner[0]];
  const D0 = new Frame(DOOR.x - O.x, DOOR.z - O.z, Math.atan2(DOOR.out[0], DOOR.out[1]));
  f.wall(round.slice(0, 7), 0, UNDER, { c: 0xd9c9a4 });
  f.wall(round.slice(7), 0, UNDER, { c: 0xd9c9a4 });
  const [north, south] = [D0.g(DOOR.half, 0), D0.g(-DOOR.half, 0)];
  f.wall([inner[6], north[1] < south[1] ? north : south], 0, UNDER, { c: 0xd9c9a4 });
  f.wall([north[1] < south[1] ? south : north, inner[7]], 0, UNDER, { c: 0xd9c9a4 });
  f.wall(north[1] < south[1] ? [north, south] : [south, north], DOOR.h, UNDER, { c: 0xd9c9a4 });
  f.shelf(round, [...rim, rim[0]], UNDER, false, 0xcfbf9a);
  f.wall([...rim, rim[0]], UNDER, ROOF, { c: 0xcfbf9a });
  f.flat(rim, ROOF, true, 0xbdb6a8);
  bonanzaSolids(b, UNDER, ROOF);
  belt(f, inner, 0, 0.6, 0.05, 0x7a3b2a);
  // the walk under the canopy
  const paved = new Faces();
  // (over the gravel that goes round the lot)
  paved.flat(rim, 0.05, true, 0xffffff, 1.6);
  paved.mesh(b, forecourt(b, '#b9b0a2', '#968d80'), false);
  yield 'bonanza walls';

  const band = k.art.cell(256, 44, (g, w, h, dark) => {
    fill(g, dark ? '#a8740e' : '#d9a01a', 0, 0, w, h);
    fill(g, dark ? '#7a5208' : '#b57f10', 0, h - 4, w, 4);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) {
      const [x, y] = [(i + (r % 2 ? 1 : 0.5)) * (w / 16.5), h * (0.2 + r * 0.29)];
      if (dark) { g.fillStyle = 'rgba(255,220,130,0.55)'; g.beginPath(); g.arc(x, y, 6.4, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = dark ? '#fff6d8' : '#fff0c4';
      g.beginPath(); g.arc(x, y, 3.4, 0, Math.PI * 2); g.fill();
    }
  });
  // the white faces with their ribs, softer after dark than the bulbs round them
  const face = k.art.cell(64, 96, (g, w, h, dark) => {
    fill(g, dark ? '#c9b78c' : '#fbf6e6', 0, 0, w, h);
    for (let q = 1; q < 6; q++) fill(g, dark ? '#a5946c' : '#cfc8b4', 0, (h * q) / 6, w, 1.4);
  });
  const arches = k.art.cell(256, 60, (g, w, h, dark) => {
    // two scallops of yellow lace between the posts, bulbs along them
    g.strokeStyle = dark ? '#f0b830' : '#dba51e';
    for (let i = 0; i < 4; i++) for (const [r, t] of [[0.96, 9], [0.66, 5]] as const) { g.lineWidth = t; g.beginPath(); g.ellipse((i + 0.5) * (w / 4), h, (w / 8) * r, h * 0.86 * r, 0, Math.PI, 0); g.stroke(); }
    fill(g, dark ? '#f0b830' : '#dba51e', 0, 0, w, 9);
    for (let i = 0; i < 4; i++) for (let q = 0; q < 7; q++) { const a = Math.PI + (q / 6) * Math.PI; g.fillStyle = dark ? '#fffbe6' : '#fff2c8'; g.beginPath(); g.arc((i + 0.5) * (w / 4) + Math.cos(a) * (w / 8) * 0.96, h + Math.sin(a) * h * 0.86, 3, 0, Math.PI * 2); g.fill(); }
  });
  // what the windows are full of: shirts on hangers, mugs and glasses, hats, a paper sign
  const goods = (n: number): Paint => (g, w, h, dark) => {
    fill(g, dark ? '#fff0cf' : '#8d918c', 0, 0, w, h);
    const paints = ['#d8202a', '#f2c230', '#2a66cc', '#1e8c5a', '#ff7ab8', '#f4f0e6', '#1a1a1a', '#e87a1a', '#7a2cff', '#24a8b8'];
    for (let i = 0; i < 9; i++) { const x = (i + 0.2) * (w / 9); g.fillStyle = paints[(i * 3 + n) % 10]; g.fillRect(x + 4, h * 0.12, w / 13, h * 0.3); g.fillRect(x, h * 0.12, w / 9.8, h * 0.1); fill(g, paints[(i * 7 + n + 4) % 10], x + 9, h * 0.22, w / 26, h * 0.08); }
    for (const [r, y] of [[0, 0.56], [1, 0.72], [2, 0.88]] as const) {
      fill(g, dark ? '#a88a5c' : '#5d5a52', 0, h * y, w, 3);
      for (let i = 0; i < 22; i++) { const hh = h * (0.05 + ((i * 5 + r * 3 + n) % 4) * 0.015); fill(g, paints[(i * (3 + r) + n) % 10], (i + 0.2) * (w / 22), h * y - hh, w / 32, hh); }
    }
    fill(g, ['#fff36a', '#ffffff'][n % 2], w * 0.36, h * 0.42, w * 0.3, h * 0.1);
    type(g, ['3 FOR $10', '99¢ & UP', 'T-SHIRTS', '50% OFF'][n % 4], w * 0.51, h * 0.47, w * 0.28, h * 0.075, { font: '900 #px Arial Black, Arial', color: '#c8141e' });
    if (!dark) { g.fillStyle = 'rgba(20,30,40,0.34)'; g.fillRect(0, 0, w, h); }
    for (const q of [0, 0.333, 0.667, 1]) fill(g, '#3a2a20', w * q - 3, 0, 6, h);
    for (const q of [0, 0.985]) fill(g, '#3a2a20', 0, h * q, w, 6);
  };
  const windows = [0, 1, 2, 3].map((n) => k.art.cell(230, 150, goods(n)));
  const doors = k.art.cell(420, 370, (g, w, h, dark) => {
    fill(g, dark ? '#fff0cf' : '#6d7672', 0, 0, w, h);
    // racks in rows behind the glass, shirts high on the far wall, a lit ceiling
    fill(g, dark ? '#fff8e6' : '#a9b0aa', 0, h * 0.15, w, h * 0.09);
    const paints = ['#d8202a', '#f2c230', '#2a66cc', '#1e8c5a', '#ff7ab8', '#24a8b8', '#f4f0e6'];
    for (let i = 0; i < 16; i++) { const x = (i + 0.15) * (w / 16); g.fillStyle = paints[(i * 3) % 7]; g.fillRect(x, h * 0.27, w / 19, h * 0.035); g.fillRect(x + w * 0.009, h * 0.27, w / 27, h * 0.12); }
    for (let r = 0; r < 4; r++) { const [y, s] = [h * (0.46 + r * 0.125), 1 + r * 0.35]; fill(g, '#6a4a30', 0, y + h * 0.075, w, 5); for (let i = 0; i < 30 / s; i++) fill(g, paints[(i * 5 + r * 2) % 7], (i + 0.2) * ((w * s) / 30), y + h * 0.075 - h * 0.05 * s * (0.6 + ((i * 7) % 5) * 0.1), (w * s) / 44, h * 0.05 * s * (0.6 + ((i * 7) % 5) * 0.1)); }
    if (!dark) { g.fillStyle = 'rgba(20,30,40,0.45)'; g.fillRect(0, 0, w, h); }
    fill(g, '#c8141e', 0, 0, w, h * 0.15);
    type(g, 'ENTRANCE', w / 2, h * 0.075, w * 0.7, h * 0.11, { font: SLAB_FONT, color: '#ffe08a' });
    for (const q of [0, 0.25, 0.5, 0.75, 1]) fill(g, '#2a2320', w * q - 6, h * 0.15, 12, h);
    fill(g, '#2a2320', 0, h * 0.96, w, h * 0.04);
    for (const q of [0.22, 0.27, 0.72, 0.77]) fill(g, '#d8d4cc', w * q, h * 0.5, 6, h * 0.2);
  });

  const marquee = (F: Frame, m: Marquee): void => {
    const [mid, w] = [(m.u0 + m.u1) / 2, m.u1 - m.u0];
    box(k.plain, F, m.u0, m.u1, UNDER, TOP, -0.45, 0.32, GOLD);
    hangCell(k.art, face, F, mid, FACE0, w - 0.28, FACE1 - FACE0, 0.355);
    const n = Math.max(1, Math.round(w / 4));
    for (let q = 0; q < n; q++) for (const [y, h] of [[FACE1 + 0.02, 0.58], [UNDER, 0.32]] as const) hangCell(k.art, band, F, m.u0 + ((q + 0.5) * w) / n, y, w / n, h, 0.385);
    box(k.glow, F, m.u0, m.u1, UNDER - 0.07, UNDER, 0.2, 0.3, 0xff4a22, false);
    const ink = m.ink ?? BLACK;
    if (m.small) {
      raised(k, F, words(m.big, NARROW_FONT, w * 0.9, 1.05), mid, FACE0 + 1.38, 0.36, 0.05, ink, ink, k.plain);
      raised(k, F, words(m.small, SLAB_FONT, w * 0.84, 0.46), mid, FACE0 + 0.44, 0.36, 0.04, BRICK, BRICK, k.plain);
    } else raised(k, F, words(m.big, NARROW_FONT, w * 0.86, 1.4), mid, FACE0 + 1.04, 0.36, 0.05, ink, ink, k.plain);
    if (m.under === 'red') {
      // a red awning, bellied, below the band
      const [r0, r1] = [0xc41e22, 0xa81a1e];
      sheetOf(k.plain, F, [m.u0, UNDER - 0.3, 0.62], [m.u1, UNDER - 0.3, 0.62], [m.u1, UNDER, 0.3], [m.u0, UNDER, 0.3], r0);
      sheetOf(k.plain, F, [m.u0, UNDER - 0.62, 0.66], [m.u1, UNDER - 0.62, 0.66], [m.u1, UNDER - 0.3, 0.62], [m.u0, UNDER - 0.3, 0.62], r1);
      sheetOf(k.plain, F, [m.u1, UNDER - 0.62, 0.64], [m.u0, UNDER - 0.62, 0.64], [m.u0, UNDER, 0.28], [m.u1, UNDER, 0.28], 0x7a1216);
    } else if (m.under === 'arches') for (let q = 0; q < n; q++) hangCell(k.art, arches, F, m.u0 + ((q + 0.5) * w) / n, UNDER - 0.62, w / n, 0.62, 0.1);
  };
  /** Posts along the edge of the walk, windows in the wall behind it, but for the ways in. */
  const walk = (i: number, open: readonly number[] | null, first: number): void => {
    const ways = open ?? [];
    const [F, l] = side(OUTLINE, i);
    const [G, gl] = side(WALLS, i);
    const n = Math.max(1, Math.round(l / 5.2));
    for (let q = 0; open && q <= n; q++) {
      const u = -l / 2 + 0.3 + (q * (l - 0.6)) / n;
      if (ways.some((w) => Math.abs(w - u) < 2)) continue;
      box(k.plain, F, u - 0.11, u + 0.11, 0, UNDER, -0.36, -0.14, GOLD);
      solid(b, F, u - 0.13, u + 0.13, -0.38, -0.12, 0, UNDER);
    }
    const m = Math.max(1, Math.floor((gl - 1) / 4.1));
    for (let q = 0; q < m; q++) {
      const u = (q - (m - 1) / 2) * ((gl - 0.8) / m);
      if (!ways.some((w) => Math.abs(w - u) < 3.7)) hangCell(k.art, windows[(q + first) % 4], G, u, 0.42, (gl - 0.8) / m - 0.35, 2.4, 0.07);
    }
  };
  // the west wing, along the lot
  const [W, wl] = side(OUTLINE, 6);
  const [WG] = side(WALLS, 6);
  const du = (DOOR.x - O.x - WG.g(0, 0)[0]) * WG.g(1, 0)[0] - (DOOR.x - O.x - WG.g(0, 0)[0]) * WG.g(0, 0)[0] + ((DOOR.z - O.z - WG.g(0, 0)[1]) * (WG.g(1, 0)[1] - WG.g(0, 0)[1]));
  marquee(W, { u0: -wl / 2, u1: wl / 2 + 0.1, big: 'WORLD’S LARGEST GIFT SHOP', small: 'JEWELRY • TEE SHIRTS • GIFTS • INDIAN JEWELRY • POTTERY • LIVE CACTUS' });
  walk(6, [du], 0);
  const D = new Frame(DOOR.x - O.x, DOOR.z - O.z, Math.atan2(DOOR.out[0], DOOR.out[1]));
  // these stand open: the red board over them, the frame, the leaves folded back
  box(k.plain, D, -DOOR.half - 0.25, DOOR.half + 0.25, DOOR.h, DOOR.h + 0.28, 0, 0.12, 0xc8141e);
  for (const s of [-1, 1]) { box(k.plain, D, s * DOOR.half - 0.06, s * DOOR.half + 0.06, 0, DOOR.h, -0.12, 0.12, 0x2a2320); box(k.metal, D, s * (DOOR.half + 0.5) - 0.42, s * (DOOR.half + 0.5) + 0.42, 0.1, DOOR.h - 0.1, 0.02, 0.07, 0x59646a); }
  raised(k, D, words('ENTRANCE', SLAB_FONT, 1.9, 0.2), 0, DOOR.h + 0.14, 0.12, 0.02, 0xffe08a, 0xffe08a);
  // toward Sahara Avenue, the corner and the short walls beside it
  const [S, sl] = side(OUTLINE, 7);
  marquee(S, { u0: -sl / 2, u1: sl / 2, big: 'SOUVENIRS', small: 'WESTERN HATS • BELTS • TEE SHIRTS', ink: BRICK });
  for (const u of [-7.2, -2.4, 2.4, 7.2]) hangCell(k.art, windows[Math.round(u + 8) % 4], S, u, 0.5, 4.2, 2.3, 0.07);
  const [C, cl] = side(OUTLINE, 4);
  marquee(C, { u0: -cl / 2, u1: cl / 2, big: '3 T-SHIRTS FOR $10', small: '99¢ SOUVENIRS • OPEN 8 AM TO MIDNIGHT' });
  const [CG] = side(WALLS, 4);
  hangCell(k.art, doors, CG, 0, 0.03, 4.1, 2.95, 0.07);
  const [J, jl] = side(OUTLINE, 3);
  marquee(J, { u0: -jl / 2, u1: jl / 2, big: 'INDIAN JEWELRY', small: 'TURQUOISE 50% OFF', ink: BRICK });
  walk(3, [], 2);
  const [E5, el5] = side(OUTLINE, 5);
  marquee(E5, { u0: -el5 / 2, u1: el5 / 2, big: 'HATS', ink: BRICK });
  yield 'bonanza marquees';

  // the north wing: three marquees over red awnings, then the General Store, the liquor round the corner
  const [N, nl] = side(OUTLINE, 2);
  const [a, z] = [-nl / 2, nl / 2];
  const g0 = z - 27.6;
  const third = (g0 - a - 0.3) / 4;
  for (const [q, [big, small]] of ([['MOCCASINS', 'LEATHER • BELTS • BUCKLES'], ['T-SHIRTS', 'HATS • SWEATSHIRTS'], ['NFL & NHL GOODS', 'CAPS • JERSEYS'], ['CASINO GAMES', '& NOVELTIES']] as const).entries())
    marquee(N, { u0: a + q * third, u1: a + (q + 1) * third - 0.12, big, small, under: 'red', ink: q % 2 ? BLACK : BRICK });
  marquee(N, { u0: g0, u1: g0 + 7.2, big: 'GIFTS', small: '& SOUVENIRS', under: 'arches', ink: 0xc8141e });
  marquee(N, { u0: g0 + 7.2, u1: g0 + 21, big: 'LIQUOR STORE', under: 'arches', ink: 0xc8141e });
  marquee(N, { u0: g0 + 21, u1: z, big: 'PACKAGE', small: 'BEER • WINE • SPIRITS', under: 'arches', ink: 0xc8141e });
  const shopU = g0 + 13.4;
  walk(2, [shopU], 1);
  const [NG] = side(WALLS, 2);
  hangCell(k.art, doors, NG, shopU, 0.03, 4.1, 2.95, 0.07);
  // the barn-red board with its round shoulders, ribs, a gold edge with bulbs, two ovals, gold letters
  const [r, high] = [2.3, 9.9];
  const board: P2[] = [[g0, TOP - 0.1], [z, TOP - 0.1], ...arc(z - r, high - r, r, r, 0, Math.PI / 2, 8), ...arc(g0 + r, high - r, r, r, Math.PI / 2, Math.PI, 8)];
  plate(k.plain, N, board, 0.1, BARN, 0.4, GOLD);
  for (let u = g0 + 0.5; u < z - 0.3; u += 0.46) {
    const s = Math.max(0, r - Math.min(u - g0, z - u));
    box(k.plain, N, u - 0.03, u + 0.03, TOP, high - r + Math.sqrt(Math.max(0, r * r - s * s)) - 0.18, 0.1, 0.13, 0x76342a, false);
  }
  const top = board.slice(1).concat([board[0]]);
  for (let i = 0; i < top.length - 1; i++) {
    const [p, q] = [top[i], top[i + 1]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let s = 0.12; s < l; s += 0.34) k.lamp.box(...N.p(p[0] + ((q[0] - p[0]) * s) / l, p[1] + ((q[1] - p[1]) * s) / l, 0.16), 0.1, 0.1, 0.1, N.yaw, 0xffe6a0);
  }
  const oval = (F: Frame, u: number, y: number, w: number, h: number, v: number, name: string): void => {
    plate(k.plain, F, arc(u, y, w / 2 + 0.14, h / 2 + 0.14, 0, Math.PI * 2, 28).slice(0, 28), v + 0.12, 0x2a1a08, 0.14, GOLD);
    plate(k.lamp, F, arc(u, y, w / 2, h / 2, 0, Math.PI * 2, 28).slice(0, 28), v + 0.16, 0xffd21e, 0.03);
    raised(k, F, words(name, SLAB_FONT, w * 0.78, h * 0.34), u, y, v + 0.16, 0.05, BLACK, BLACK, k.plain);
  };
  oval(N, g0 + 4, 8.2, 5, 2, 0.1, 'BONANZA');
  oval(N, z - 3.2, 7.7, 3.9, 1.7, 0.1, 'BONANZA');
  raised(k, N, words('GENERAL STORE', SLAB_FONT, 14.2, 1.7), g0 + 14.3, 8.5, 0.1, 0.22, 0xffd21e, 0x4a2a10);
  raised(k, N, words('GIFT SHOP • MINI MARKET • LIQUOR STORE', SLAB_FONT, 14.4, 0.8), g0 + 14.3, 6.85, 0.1, 0.16, 0xffc21a, 0x4a2a10);
  const [B, bl] = side(OUTLINE, 1);
  marquee(B, { u0: -bl / 2, u1: bl / 2, big: 'BONANZA GIFTS', small: 'WORLD’S LARGEST GIFT SHOP • LIQUOR • SMOKES • ICE', under: 'arches', ink: 0xc8141e });
  walk(1, null, 3);
  yield 'bonanza general store';
  f.mesh(b, washed(b, { roughness: 0.9, vertexColors: true }, 0.22));

  // counters: the corner, the General Store
  const spot = (F: Frame, u: number, catalog: string, hint: string, label: string): void => {
    const [x, zz] = F.g(u, 1.1);
    b.shopSpots.push({ kind: 'store', catalog, hint, position: b.toWorld(x, 0, zz), radius: 2.4, label });
  };
  spot(CG, 0, 'do-trinkets', 'magnets, snow globes and shot glasses', 'Bonanza Trinket Corner');
  const store = mallStore('alcohol', 'Bonanza General Store');
  if (store) { const [x, zz] = NG.g(shopU, 1.1); b.shopSpots.push({ ...store, position: b.toWorld(x, 0, zz), radius: 2.4, label: 'Bonanza General Store' }); }
  // racks of postcards and hats out on the walk, people who cannot decide
  for (const [F, u] of [[WG, du - 5], [WG, du + 5.2], [NG, shopU - 5], [NG, shopU + 5.4], [CG, 3]] as const) {
    const [x, zz] = F.g(u, 0.62);
    k.plain.post(x, zz, 0.24, 0, 0.05, 0x2a2a2a, 10);
    k.plain.post(x, zz, 0.03, 0, 1.75, 0x8a8a8a, 6);
    for (let q = 0; q < 5; q++) for (let s = 0; s < 4; s++) k.plain.box(x + Math.cos((s * Math.PI) / 2 + 0.4) * 0.17, 0.5 + q * 0.27, zz + Math.sin((s * Math.PI) / 2 + 0.4) * 0.17, 0.24, 0.2, 0.03, -((s * Math.PI) / 2 + 0.4) + Math.PI / 2, [0xd8202a, 0xf2c230, 0x2a66cc, 0x1e8c5a, 0xff7ab8, 0x24a8b8, 0xf4f0e6][(q * 3 + s) % 7]);
    b.collider(x - 0.26, x + 0.26, zz - 0.26, zz + 0.26, 0, 1.7, true);
  }
  const stand = (F: Frame, u: number, v: number, turn: number) => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + turn, pose: 'talk' as const });
  standers(b, ID, [stand(WG, du - 3.6, 1.5, 2.4), stand(WG, du - 2.8, 1.9, -1.2), stand(NG, shopU + 3.4, 1.4, 1.1), stand(NG, shopU + 4.1, 1.7, -2), stand(CG, 1.9, 1.7, 0.4)]);
  b.light(0xffd08a, 10, 24, ...WG.p(du, 2.6, 3), 0);
  b.light(0xffc070, 10, 24, ...NG.p(shopU, 2.6, 3), 0);
}

/** The round sign over the corner, and the oval one on its pole by Sahara Avenue. */
function* signs(b: DistrictBuilder, k: Kit, blocked: Blocked): Generator<string> {
  const [C] = side(OUTLINE, 4);
  const [R, Y] = [4.7, 10.9];
  const f = new Faces();
  for (const s of [1, -1] as const) {
    const [x, , z] = C.p(0, 0, -0.6);
    const F = new Frame(x, z, C.yaw + (s > 0 ? 0 : Math.PI));
    plate(k.plain, F, arc(0, Y, R, R, 0, Math.PI * 2, 48).slice(0, 48), 0.35, WOOD, 0.35, GOLD, false);
    // planks across it
    for (let q = -8; q <= 8; q++) { const h = Math.sqrt(R * R - (q * 0.55) ** 2) - 0.3; box(k.plain, F, -h, h, Y + q * 0.55 - 0.02, Y + q * 0.55 + 0.02, 0.35, 0.36, 0x27130b, false); }
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; k.glow.box(...F.p(Math.cos(a) * (R - 0.16), Y + Math.sin(a) * (R - 0.16), 0.42), 0.17, 0.17, 0.12, F.yaw, i % 3 ? 0xffd070 : 0xffb030); }
    for (const [i, c] of [...'BONANZA'].entries()) {
      const a = Math.PI / 2 - (i - 3) * 0.36;
      raised(k, F, turned(words(c, SLAB_FONT, 1.35, 1.5), a - Math.PI / 2, Math.cos(a) * 3.55, Y + Math.sin(a) * 3.55), 0, 0, 0.36, 0.14, NEON, 0x5a120a, k.glow);
    }
    raised(k, F, words('GIFT', SLAB_FONT, 4, 1.6), 0.1, Y + 0.95, 0.36, 0.14, NEON, 0x5a120a, k.glow);
    raised(k, F, words('& SOUVENIR', SLAB_FONT, 5.4, 0.86), 0, Y - 0.62, 0.36, 0.12, NEON, 0x5a120a, k.glow);
    raised(k, F, words('SHOPS', SLAB_FONT, 5, 1.6), 0, Y - 2.15, 0.36, 0.14, NEON, 0x5a120a, k.glow);
  }
  // what holds it on the roof
  for (const u of [-2.6, 2.6]) { box(k.plain, C, u - 0.14, u + 0.14, ROOF, Y - 3, -0.75, -0.45, 0x3a2a20); box(k.plain, C, u - 0.1, u + 0.1, ROOF, ROOF + 0.2, -4, -0.6, 0x3a2a20); }
  b.light(0xff5a30, 14, 26, ...C.p(0, 9, 5), 0);
  yield 'bonanza round sign';
  const at = [[1317.4, -3213.4], [1316.6, -3215], [1319, -3216]].find(([x, z]) => !blocked(x, z, 0.8));
  if (at) {
    const [x, z] = [at[0] - O.x, at[1] - O.z];
    k.plain.post(x, z, 0.24, 0, 6, 0x6a4a2a, 12);
    b.collider(x - 0.26, x + 0.26, z - 0.26, z + 0.26, 0, 6, true);
    for (const s of [0, Math.PI]) {
      const F = new Frame(x, z, 0.35 + s);
      plate(k.plain, F, arc(0, 7.5, 2.7, 1.75, 0, Math.PI * 2, 32).slice(0, 32), 0.22, 0x4a1a10, 0.22, GOLD, false);
      for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2; k.glow.box(...F.p(Math.cos(a) * 2.56, 7.5 + Math.sin(a) * 1.62, 0.27), 0.12, 0.12, 0.1, F.yaw, 0xffd070); }
      raised(k, F, words('BONANZA', SLAB_FONT, 4.1, 1), 0, 8, 0.23, 0.08, 0xffd21e, 0x2a1008, k.glow);
      raised(k, F, words('GIFTS', SLAB_FONT, 2.7, 0.95), 0, 6.8, 0.23, 0.08, 0xffd21e, 0x2a1008, k.glow);
    }
  }
  // the roof: coolers, hatches, a vent or two; doors and a bin behind
  for (const [x, z, w, d, h] of [[1301, -3232, 1.4, 1, 1.2], [1303, -3246, 1, 1, 0.9], [1306, -3264, 1.6, 1.1, 1.3], [1318, -3280, 1.4, 1, 1.2], [1338, -3281, 1.6, 1.2, 1.2], [1356, -3278, 1, 0.9, 0.9], [1374, -3279, 1.6, 1.1, 1.3], [1392, -3277, 1.2, 1, 1]] as const) {
    const F = new Frame(x - O.x, z - O.z, -0.067);
    box(f, F, -w, w, ROOF, ROOF + 0.2, -d, d, 0x8a857c, false);
    box(f, F, -w + 0.1, w - 0.1, ROOF + 0.2, ROOF + h, -d + 0.1, d - 0.1, 0xb4b6b4, false);
  }
  const [N, nl] = side(OUTLINE, 0);
  for (const u of [-nl * 0.36, -nl * 0.1, nl * 0.2, nl * 0.4]) { box(f, N, u - 0.55, u + 0.55, 0, 2.2, 0, 0.06, 0x6a5240); box(f, N, u - 0.7, u + 0.7, 2.25, 2.4, 0, 0.3, 0x5a4636); }
  raised(k, N, words('WORLD’S LARGEST GIFT SHOP', SLAB_FONT, 34, 1.5), 0, 3.9, 0.02, 0.05, 0x8d2f22, 0x8d2f22, k.plain);
  f.mesh(b, washed(b, { roughness: 0.9, vertexColors: true }, 0.2));
  yield 'bonanza roof';
}

function* shop(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  yield* fronts(b, k);
  yield* bonanzaInside(b, k);
  yield* signs(b, k, blocked);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r) || clear.paved(x, z, 0.4);
  return raiseDistrict(tidy, { id: ID, zone: 'Bonanza Gift Shop', origin: O, site: { x0: 1284, x1: 1416, z0: -3298, z1: -3208 }, seenFrom: 600, paving: null, estimate: { vertices: 70000, geometryMB: 5, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => shop(b, blocked)] });
}
