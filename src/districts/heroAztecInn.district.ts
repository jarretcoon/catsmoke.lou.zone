// The Aztec Inn (`?district=heroAztecInn`), 2200 Las Vegas Boulevard South, across Bob Stupak Avenue from the Strat: rough white plaster, a round front with
// a frame of four salmon steps, the name in teal neon round it, Thai food and a five-dollar breakfast, sunglasses under a blue tent, and the motel's two
// floors round its car park behind. The doors open on insideAztecInn.district.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { CAFE_DOOR, DOOR } from '../realMap/aztecInnFacts.ts';
import { BLOCK_FONT, HAND_FONT, Stand, Yard, words as glassWords } from './boneyardKit.ts';
import type { Cut } from './boneyardKit.ts';
import { gallery, indent } from './galleryKit.ts';
import { Faces, forecourt, outward, tint } from './hallKit.ts';
import type { P } from './hallKit.ts';
import { breakfast, letter, motelWall, porchWindow, railing, shades, spaced, tiles, tours } from './heroAztecInnArt.ts';
import { BACK, BAY, BAY_ENDS, DRUM, HIGH, HOUSE, MOTEL, ORIGIN, PALMS, PANEL, PILLARS, PORCH, ROCKS, SITE, STALL, TALL, WAITING, WING, onRound, rad } from './heroAztecInnPlan.ts';
import type { Round } from './heroAztecInnPlan.ts';
import { Frame, local, solidRing } from './heroChapelKit.ts';
import { Pile } from './heroNynyKit.ts';
import type { Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import type { Cell, Sheet } from './placeKit.ts';
import { FAN, plant } from './plantingKit.ts';
import { boards, box, doorOf, hang, inset, leaves, stucco, wall } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import '../world/aztecInnCatalogs.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const BULB = new THREE.Color(0xffd890);
const SALMON = 0xc58a72;
const CLAY = 0xb1735e;

const plaster = (b: DistrictBuilder): THREE.MeshStandardMaterial => stucco(b, 'aztec plaster', '#e2dad0', 'rgba(120,104,92,0.05)', '#4c423b', 'rgba(255,186,150,0.34)');

/** Points along a round front, from one angle to another (degrees), `dr` beyond its face. */
const arc = (r: Round, a0: number, a1: number, dr = 0): P[] => {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 5));
  return Array.from({ length: n + 1 }, (_, i) => onRound(r, a0 + ((a1 - a0) * i) / n, dr));
};
/** A flat ring between two radii. */
const shelf = (f: Faces, r: Round, a0: number, a1: number, d0: number, d1: number, y: number, down = false): void => f.deck([...arc(r, a0, a1, d0), ...arc(r, a1, a0, d1)], y, 4, down);

/** A round front: the wall, the stepped frame round its opening, the crown on top. Returns how far back the frame ends and how high it is open. */
function roundFront(plain: Faces, salmon: Faces, clay: Faces, r: Round): { back: number; h: number } {
  const { n, wide, deep } = r.steps;
  const s = (wide / r.r) * (180 / Math.PI);
  const [a, c] = [(i: number): number => r.open[0] + (n - i) * s, (i: number): number => r.open[1] - (n - i) * s];
  const dr = (i: number): number => 0.1 - deep * i;
  const y = (i: number): number => r.frame - wide * i;
  plain.band(arc(r, r.wall[0], a(0)), 0, r.top, 8, 8);
  plain.band(arc(r, c(0), r.wall[1]), 0, r.top, 8, 8);
  plain.band(arc(r, a(0), c(0)), r.frame, r.top, 8, 8, { from: r.frame / 8 });
  shelf(salmon, r, a(0), c(0), dr(0), 0, r.frame);
  salmon.band([onRound(r, a(0)), onRound(r, a(0), dr(0))], 0, r.frame, 4, 4);
  salmon.band([onRound(r, c(0), dr(0)), onRound(r, c(0))], 0, r.frame, 4, 4);
  for (let i = 0; i < n; i++) {
    const f = i % 2 ? clay : salmon;
    f.band(arc(r, a(i), a(i + 1), dr(i)), 0, y(i), 4, 4);
    f.band(arc(r, c(i + 1), c(i), dr(i)), 0, y(i), 4, 4);
    f.band(arc(r, a(i + 1), c(i + 1), dr(i)), y(i + 1), y(i), 4, 4);
    if (i === n - 1) break;
    clay.band([onRound(r, a(i + 1), dr(i)), onRound(r, a(i + 1), dr(i + 1))], 0, y(i + 1), 4, 4);
    clay.band([onRound(r, c(i + 1), dr(i + 1)), onRound(r, c(i + 1), dr(i))], 0, y(i + 1), 4, 4);
    shelf(clay, r, a(i + 1), c(i + 1), dr(i), dr(i + 1), y(i + 1), true);
  }
  // the crown: a broad band, and a narrower one set back on it
  salmon.band(arc(r, r.wall[0], r.wall[1], 0.1), r.top - 0.5, r.top, 4, 4);
  shelf(clay, r, r.wall[0], r.wall[1], 0.1, 0, r.top - 0.5, true);
  shelf(salmon, r, r.wall[0], r.wall[1], 0.1, -0.7, r.top);
  salmon.band(arc(r, r.wall[0] - 6, r.wall[1] + 6, -0.3), r.top, r.top + 0.32, 4, 4);
  shelf(salmon, r, r.wall[0] - 6, r.wall[1] + 6, -0.3, -0.9, r.top + 0.32);
  return { back: dr(n - 1), h: y(n) };
}

// ---------------------------------------------------------------- the house

function* house(b: DistrictBuilder): Generator<string> {
  const [plain, salmon, clay, roof, soffit, trim, panes, tile, lintel] = Array.from({ length: 9 }, () => new Faces(O));
  // the walls down to the ground, walked with the outside on the right
  for (const [line, top] of [
    [[[1492.53, -3478.9], [1491.32, -3480.65]], DRUM.top],
    [[[1491.32, -3480.65], [1488.01, -3479.18], [1472.48, -3480.15], [1471.91, -3471.84], [1477.99, -3471.48]], HIGH.low],
    [[[1477.99, -3471.48], [1476.73, -3449.06], [1483.63, -3448.44]], HIGH.tall],
    [[[1483.63, -3448.44], [1483.17, -3442.52], [1490.2, -3441.99]], HIGH.south],
    [[[1490.99, -3457.39], [1499.95, -3464.64]], HIGH.under],
  ] as const) plain.band(line, 0, top, 8, 8);
  wall(plain, [1490.2, -3441.99], [1490.99, -3457.39], 0, HIGH.south, 8, 8, [CAFE_DOOR]);
  // the tall middle over them; its south-east side hangs over the wall below
  TALL.forEach((p, i) => {
    const q = TALL[(i + 1) % TALL.length];
    const y0 = [4.5, HIGH.under, HIGH.under, 7, 7, 7, 7, 4.5][i];
    plain.band([q, p], y0, HIGH.tall, 8, 8, { from: y0 / 8 });
  });
  soffit.deck([[1500.97, -3462.66], [1490.99, -3457.39], [1499.95, -3464.64]], HIGH.under, 4, true);
  yield 'walls';
  // copings and roofs
  const [south, low]: P[][] = [
    [[1490.99, -3457.39], [1490.2, -3441.99], [1483.17, -3442.52], [1483.63, -3448.44], [1487.5, -3448.1], [1487.5, -3455.5]],
    [[1472.48, -3480.15], [1488.01, -3479.18], [1491.32, -3480.65], [1478.05, -3472.5], [1477.99, -3471.48], [1471.91, -3471.84]],
  ];
  for (const [ring, y] of [[TALL, HIGH.tall], [south, HIGH.south], [low, HIGH.low]] as const) {
    const out = outward(ring);
    const rim = inset(out, -0.1);
    salmon.band(rim, y - HIGH.coping, y + 0.06, 4, 4, { closed: true });
    clay.deck(rim, y - HIGH.coping, 4, true);
    const inner = inset(out, 0.28);
    for (let i = 0; i < rim.length; i++) {
      const j = (i + 1) % rim.length;
      salmon.deck([rim[i], rim[j], inner[j], inner[i]], y + 0.06, 4);
    }
    salmon.band([...inner].reverse(), y - 0.5, y + 0.06, 4, 4, { closed: true });
    roof.deck(inner, y - 0.5, 4);
  }
  // machines on the roof
  for (const [x, z, w, d, h] of [[1484, -3468, 1.6, 1.2, 1], [1488.4, -3471.6, 2, 1.4, 1.2], [1481.6, -3461, 1.4, 1.4, 0.9], [1486, -3459.6, 1.1, 1.1, 0.8], [1493.4, -3466.4, 1.8, 1.3, 1.1]]) box(roof, x - w / 2, x + w / 2, z - d / 2, z + d / 2, HIGH.tall - 0.5, HIGH.tall - 0.5 + h);
  // the thick blank panel on the south wall
  const p = PANEL;
  box(plain, 1489.6, 1490.6 + p.out, p.z0, p.z1, p.y0, p.y1, 8);
  box(salmon, 1489.5, 1490.7 + p.out, p.z0 - 0.08, p.z1 + 0.06, p.y1, p.y1 + 0.3);
  yield 'copings';
  // the two round fronts
  const drum = roundFront(plain, salmon, clay, DRUM);
  const bay = roundFront(plain, salmon, clay, BAY);
  yield 'round fronts';
  // under the drum: the wall with the shop windows, the pillars, the porch behind two of the bays
  const [a0, a1] = DRUM.open;
  shelf(soffit, DRUM, a0, a1, drum.back, -BACK, drum.h, true);
  plain.band([onRound(DRUM, a0, drum.back), onRound(DRUM, a0, -BACK)], 0, drum.h, 8, 8);
  plain.band([onRound(DRUM, a1, -BACK), onRound(DRUM, a1, drum.back)], 0, drum.h, 8, 8);
  lintel.band(arc(DRUM, PILLARS[0], PILLARS[2], -BACK), PORCH.h, drum.h, 8, 8);
  lintel.band(arc(DRUM, PILLARS[2], PILLARS[0], -BACK - 0.25), PORCH.h, drum.h, 8, 8);
  shelf(soffit, DRUM, PILLARS[0], PILLARS[2], -BACK, -BACK - 0.25, PORCH.h, true);
  soffit.deck([...arc(DRUM, PILLARS[0], PILLARS[2], -BACK - 0.25), [PORCH.x, PORCH.z0], [PORCH.x, PORCH.z1]], drum.h - 0.3, 4, true);
  wall(plain, [PORCH.x, PORCH.z1], [PORCH.x, PORCH.z0], 0, drum.h, 8, 8, [DOOR]);
  plain.band([onRound(DRUM, PILLARS[0], -BACK), [PORCH.x, PORCH.z1]], 0, drum.h, 8, 8);
  plain.band([[PORCH.x, PORCH.z0], onRound(DRUM, PILLARS[2], -BACK)], 0, drum.h, 8, 8);
  for (const a of PILLARS) {
    const [x, z] = onRound(DRUM, a, -BACK + 0.12);
    const [ux, uz] = [Math.sin(rad(a)), -Math.cos(rad(a))];
    tile.bar(x, z, ux, uz, 0.24, 0.2, 0, drum.h, 1);
    b.collider(X(x) - 0.26, X(x) + 0.26, Z(z) - 0.26, Z(z) + 0.26, 0, drum.h, true);
  }
  doorOf(DOOR, panes, trim);
  // the small one: open to the flat wall behind it
  const [s0, s1] = [onRound(BAY, BAY.open[0], bay.back), onRound(BAY, BAY.open[1], bay.back)];
  const [w0, w1]: P[] = [[1490.77, s0[1]], [1490.97, s1[1]]];
  plain.band([s0, w0], 0, bay.h, 8, 8);
  plain.band([w1, s1], 0, bay.h, 8, 8);
  soffit.deck([...arc(BAY, BAY.open[0], BAY.open[1], bay.back), w1, w0], bay.h, 4, true);
  box(plain, 1490.8, 1491.02, -3456.95, -3455.05, 0, 3, 8);
  doorOf(CAFE_DOOR, panes, trim);
  plain.mesh(b, plaster(b));
  lintel.mesh(b, plaster(b));
  tint(b, salmon, SALMON);
  tint(b, clay, CLAY);
  tint(b, roof, 0xcfc6b8);
  tint(b, soffit, 'soffit');
  tint(b, trim, 0x1c1d20);
  tile.mesh(b, tiles(b));
  panes.mesh(b, leaves(b, 'aztec doors', '#1a1b1e', '#d8a050'), false);
  yield 'fronts';
  solidRing(b, local(HOUSE, O), 0, HIGH.south);
  solidRing(b, local(TALL, O), HIGH.under, HIGH.tall);
  for (const e of BAY_ENDS) solidRing(b, local(e, O), 0, BAY.top);
  solidRing(b, local([...arc(BAY, BAY.wall[0], BAY.wall[1]), [1490.9, -3457.4], [1490.68, -3451.4]], O), bay.h, BAY.top);
  solidRing(b, local([...arc(DRUM, DRUM.wall[0], DRUM.wall[1]), [1490, -3470]], O), drum.h, DRUM.top);
  b.building(X(1484), Z(-3461), 26, 38, '#e2dad0', 'Aztec Inn Casino');
  yield 'solid house';
}

// ---------------------------------------------------------------- the neon

const facing = (a: number): number => Math.atan2(Math.cos(rad(a)), Math.sin(rad(a)));
/** A stand on a round front, looking out along the angle. */
const stand = (r: Round, a: number, dr: number): Stand => {
  const [x, z] = onRound(r, a, dr);
  return new Stand(new Frame(X(x), Z(z), facing(a)), 0, 0);
};

function* neon(b: DistrictBuilder, glow: Glow): Generator<string> {
  const y = new Yard(b, true);
  const TEAL = 0x5cf2e4;
  const line = (r: Round, mid: number, text: string, h: number, at: number): void => {
    for (const [ch, u] of spaced(text, h).at) {
      const S = stand(r, mid - (u / r.r) * (180 / Math.PI), 0.04);
      const { cut } = letter(ch, h);
      y.lit({ c: TEAL, power: 0.75, reach: 400 }).cut(S, cut, { face: 0x2b9d9f, edge: 0x11393b, d: h * 0.13, pan: h * 0.05 }, 0, at, 0);
      y.outline(S, cut, h * 0.13 + 0.02, h * 0.02, TEAL, h * 0.05, 0, at);
    }
  };
  line(DRUM, (DRUM.open[0] + DRUM.open[1]) / 2, 'AZTEC INN CASINO', 1.2, 5.86);
  yield 'the name';
  line(BAY, 12.6, 'AZTEC INN', 0.8, 5.98);
  line(BAY, 12.6, 'CASINO', 0.58, 5.02);
  const glass = (S: Stand, cut: Cut, face: number, tube: number, u: number, at: number, power = 0.9): void => {
    y.lit({ c: tube, power, reach: 400 }).cut(S, cut, { face, edge: 0x18204a, d: 0.09 }, u, at, 0);
    y.outline(S, cut, 0.105, 0.014, tube, 0.03, u, at);
  };
  const food = (PILLARS[0] + PILLARS[1]) / 2;
  glass(stand(DRUM, food, -BACK + 0.05), glassWords('THAI FOOD', BLOCK_FONT, 2.6, 0.46), 0x2b50c0, 0x8fb4ff, 0, 3.42);
  const eggs = stand(DRUM, (PILLARS[2] + DRUM.open[1]) / 2, -BACK + 0.05);
  glass(eggs, glassWords('BREAKFAST', BLOCK_FONT, 2, 0.4), 0x2b50c0, 0x8fb4ff, -0.42, 3.42);
  glass(eggs, glassWords('$5', BLOCK_FONT, 0.74, 0.56), 0xc02a20, 0xff6a50, 1.12, 3.42);
  const back = new Stand(new Frame(X(PORCH.x + 0.06), Z(DOOR.z), Math.PI / 2), 0, 0);
  glass(back, glassWords('OPEN 24 HOURS', BLOCK_FONT, 2.3, 0.26), 0x1c7a3a, 0x6aff90, 0, 2.86);
  yield 'the menu';
  // the red script on the tall corner, climbing, and the number of the house under it
  const [p, q]: P[] = [[1490.99, -3457.39], [1500.97, -3462.66]];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const out = Math.atan2((p[1] - q[1]) / l, (q[0] - p[0]) / l);
  const on = (s: number): P => [p[0] + ((q[0] - p[0]) * s) / l, p[1] + ((q[1] - p[1]) * s) / l];
  const [sx, sz] = on(8);
  glass(new Stand(new Frame(X(sx), Z(sz), out), 0, 0, { tip: 0.2, y: 7.3 }), glassWords('Restaurant', HAND_FONT, 3.4, 0.95), 0xe8402c, 0xff5a40, 0, 0);
  const [lx, lz] = [1497.4, -3462.58];
  const low = Math.atan2(7.25 / 11.53, 8.96 / 11.53);
  y.lit({ c: 0xffffff, power: 0.12, reach: 400 }).cut(new Stand(new Frame(X(lx), Z(lz), low), 0, 0), glassWords('2200', BLOCK_FONT, 1.05, 0.36), { face: 0x3f9aa6, d: 0.03 }, 0, 4.3, 0.02);
  yield 'the script';
  yield* y.finish();
  // strings of bulbs under the porch, the light the letters throw
  const bulbs = new Pile();
  for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) {
    const a = PILLARS[0] - 2 - j * 5.5;
    const [x, z] = onRound(DRUM, a, -BACK - 0.35 - i * 0.75);
    if (x < PORCH.x + 0.2) continue;
    bulbs.add(new THREE.SphereGeometry(0.03, 5, 4), X(x), 3.36 - Math.sin((j / 8) * Math.PI) * 0.1, Z(z));
    glow.point(X(x), 3.32, Z(z), BULB);
  }
  tint(b, bulbs, 'lamp');
  for (const a of [10, -23, -56]) {
    const [x, z] = onRound(DRUM, a, 1.6);
    b.light(0x7af0e6, 2.4, 13, X(x), 4.6, Z(z), 0);
  }
  b.light(0xffd9a0, 2.2, 8, X(1498.9), 2.9, Z(-3472.6), 0.3);
  const [bx, bz] = onRound(BAY, 13, 1.2);
  b.light(0x7af0e6, 1.9, 11, X(bx), 4.4, Z(bz), 0);
  yield 'light';
}

// ---------------------------------------------------------------- windows, the stall, the ground

/** A painted piece along a round front, bent with it. */
function bent(s: Sheet, c: Cell, r: Round, a0: number, a1: number, dr: number, y0: number, y1: number): void {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const [p, q] = [onRound(r, a0 + ((a1 - a0) * i) / n, dr), onRound(r, a0 + ((a1 - a0) * (i + 1)) / n, dr)];
    const cell = { ...c, u0: i / n, u1: (i + 1) / n };
    s.quad(cell, [X(p[0]), y1, Z(p[1])], [X(q[0]), y1, Z(q[1])], [X(q[0]), y0, Z(q[1])], [X(p[0]), y0, Z(p[1])]);
  }
}

function* street(b: DistrictBuilder): Generator<string> {
  const sheet = boards(b);
  const h = DRUM.frame - DRUM.steps.n * DRUM.steps.wide;
  bent(sheet, sheet.cell(330, 360, tours), DRUM, DRUM.open[0], PILLARS[0], -BACK, 0, h);
  bent(sheet, sheet.cell(330, 360, breakfast), DRUM, PILLARS[2], DRUM.open[1], -BACK, 0, h);
  hang(sheet, O, sheet.cell(280, 280, porchWindow), [PORCH.x + 0.04, 1.4, -3470.98], 0, -1, 2.9, 2.75);
  yield 'windows';
  // the stall: its niche, a tin roof over it, the tent and two tables of glasses
  const t = STALL;
  const mid = (t.z0 + t.z1) / 2;
  hang(sheet, O, sheet.cell(320, 250, shades), [t.x + 0.12, t.h / 2, mid], 0, -1, t.z1 - t.z0, t.h);
  const [tin, blue, post, table, cloth] = Array.from({ length: 5 }, () => new Faces(O));
  tin.quad([t.x + 1, t.h - 0.05, t.z1 + 0.25], [t.x + 1, t.h - 0.05, t.z0 - 0.25], [t.x, t.h + 0.5, t.z0 - 0.25], [t.x, t.h + 0.5, t.z1 + 0.25]);
  tin.quad([t.x + 1, t.h - 0.06, t.z0 - 0.25], [t.x + 1, t.h - 0.06, t.z1 + 0.25], [t.x, t.h + 0.49, t.z1 + 0.25], [t.x, t.h + 0.49, t.z0 - 0.25]);
  const e = t.tent;
  const top: readonly [number, number, number] = [(e.x0 + e.x1) / 2, 3.15, (e.z0 + e.z1) / 2];
  const at = [[e.x0, e.z0], [e.x1, e.z0], [e.x1, e.z1], [e.x0, e.z1]] as const;
  at.forEach(([x, z], i) => {
    const [u, v] = at[(i + 1) % 4];
    blue.tri([u, 2.25, v], [x, 2.25, z], top);
    blue.tri([x, 2.25, z], [u, 2.25, v], [top[0], top[1] - 0.03, top[2]]);
    blue.band([[u, v], [x, z]], 2.02, 2.25, 4, 4);
    blue.band([[x, z], [u, v]], 2.02, 2.25, 4, 4);
    box(post, x - 0.03, x + 0.03, z - 0.03, z + 0.03, 0, 2.2);
    b.collider(X(x) - 0.05, X(x) + 0.05, Z(z) - 0.05, Z(z) + 0.05, 0, 2.2, true);
  });
  const colors = [0xe8432c, 0xf0c02c, 0x2f8de0, 0x141416];
  const pairs = colors.map(() => new Faces(O));
  for (const z of [e.z0 + 0.62, e.z1 - 0.62]) {
    box(cloth, 1492.1, 1493.9, z - 0.36, z + 0.36, 0.72, 0.78);
    for (const [dx, dz] of [[0.1, -0.3], [1.7, -0.3], [0.1, 0.3], [1.7, 0.3]]) box(post, 1492.1 + dx - 0.02, 1492.1 + dx + 0.02, z + dz - 0.02, z + dz + 0.02, 0, 0.72);
    b.collider(X(1492.1), X(1493.9), Z(z - 0.36), Z(z + 0.36), 0, 0.8, true);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) box(pairs[(i * 3 + j) % 4], 1492.2 + i * 0.17, 1492.32 + i * 0.17, z - 0.29 + j * 0.17, z - 0.24 + j * 0.17, 0.78, 0.81);
  }
  b.shopSpots.push({ kind: 'store', catalog: 'az-shades', hint: 'two for ten dollars', position: b.toWorld(X(t.stand[0]), 0, Z(t.stand[1])), radius: 2, label: 'Sunglasses Under the Blue Tent' });
  tint(b, tin, 0x8d8a72);
  tint(b, blue, 0x2458c8);
  tint(b, post, 0xe6e8ea);
  tint(b, table, 0x3a3a3e);
  tint(b, cloth, 0x3c3e44);
  pairs.forEach((f, i) => tint(b, f, colors[i]));
  yield 'stall';
  // brown stamped concrete round the corner, as far as under the sidewalk, gravel and rocks along the walls
  const [paved, gravel, rock] = [new Faces(O), new Faces(O), new Pile()];
  paved.deck([[1471, -3483.2], [1489.6, -3482.6], [1507.6, -3481.7], [1511.2, -3479], [1510.9, -3474], [1508.3, -3468], [1504.7, -3460.6], [1500.9, -3453], [1497, -3446], [1494.5, -3441.4], [1483, -3441.6], [1483.4, -3448.6], [1472, -3449.4]], 0.02, 4);
  for (const bed of [
    [[1499.9, -3464.5], [1501.6, -3465.4], [1503, -3463.6], [1494.6, -3457.9], [1492.6, -3458.3]],
    [[1490.35, -3447.2], [1491.9, -3447.2], [1491.7, -3442.2], [1490.1, -3442.2]],
    [[1493.4, -3479.1], [1497.6, -3478], [1499.2, -3479.6], [1494.6, -3481.4], [1491.8, -3481]],
  ] as P[][]) gravel.deck(outward(bed), 0.045, 4);
  ROCKS.forEach(([x, z, r], i) => {
    const g = new THREE.IcosahedronGeometry(r, 1).scale(1, 0.62, 0.8);
    const pos = g.getAttribute('position');
    for (let k = 0; k < pos.count; k++) {
      const s = 1 + Math.sin(pos.getX(k) * 7 + i) * 0.07 + Math.sin(pos.getZ(k) * 9 + i * 2) * 0.06;
      pos.setXYZ(k, pos.getX(k) * s, pos.getY(k) * s, pos.getZ(k) * s);
    }
    g.computeVertexNormals();
    rock.add(g, X(x), r * 0.28, Z(z), 0, i * 1.9);
    b.collider(X(x) - r * 0.75, X(x) + r * 0.75, Z(z) - r * 0.6, Z(z) + r * 0.6, 0, r * 0.85, true);
  });
  paved.mesh(b, forecourt(b, '#a08a78', '#83705f'));
  tint(b, gravel, 0xb8917e);
  tint(b, rock, 0xa8735c);
  yield 'ground';
  yield* plant(b, PALMS.flatMap(([x, z, tall]) => [FAN, x, z, tall]), O);
  const poses = ['talk', 'free', 'phone', 'talk', 'pockets', 'phone'] as const;
  standers(b, 'aztec-inn', [...WAITING, [t.seller[0], t.seller[1], Math.PI / 2] as const].map(([x, z, yaw], i) => ({ x: X(x), y: 0, z: Z(z), yaw, pose: poses[i % poses.length] })));
  yield 'people';
  yield* boards(b).build(0.12, 0.95, { roughness: 0.45, alphaTest: 0.4 });
}

// ---------------------------------------------------------------- the motel

function* motel(b: DistrictBuilder): Generator<string> {
  const [rooms, slab, post, under, plain, roof] = Array.from({ length: 6 }, () => new Faces(O));
  const sheet = boards(b);
  const rail = sheet.cell(330, 90, railing);
  const { eaves, floors, deep, bay } = WING;
  const open = [1, 2];
  MOTEL.forEach((p, i) => {
    const q = MOTEL[(i + 1) % MOTEL.length];
    if (!open.includes(i)) {
      plain.band([q, p], 0, eaves + 0.3, 8, 8);
      return;
    }
    for (const [x, z] of gallery({ wall: rooms, slab, post, under, sheet, rail, o: O }, q, p, { deep, bay, floors, eaves, arched: [], rise: 0, ends: [0.3, 0.3] })) b.collider(X(x) - 0.14, X(x) + 0.14, Z(z) - 0.14, Z(z) + 0.14, 0, eaves, true);
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const on = (s: number): P => [q[0] + ((p[0] - q[0]) * s) / l, q[1] + ((p[1] - q[1]) * s) / l];
    plain.band([q, on(0.3)], 0, eaves + 0.3, 8, 8);
    plain.band([on(l - 0.3), p], 0, eaves + 0.3, 8, 8);
  });
  yield 'galleries';
  const rim = inset(outward(MOTEL), -0.12);
  slab.band(rim, eaves + 0.05, eaves + 0.42, 4, 4, { closed: true });
  under.deck(rim, eaves + 0.05, 4, true);
  roof.deck(rim, eaves + 0.42, 4);
  for (let x = 1430; x < 1474; x += 8.4) box(roof, x - 0.5, x + 0.5, -3449.4 - 0.5, -3449.4 + 0.5, eaves + 0.4, eaves + 1.1);
  rooms.mesh(b, motelWall(b, floors, eaves));
  plain.mesh(b, stucco(b, 'aztec motel', '#dcc9ac', 'rgba(110,92,70,0.16)', '#43382f', 'rgba(255,200,140,0.3)'));
  tint(b, slab, SALMON);
  tint(b, post, 0xefe6d6);
  tint(b, under, 'soffit');
  tint(b, roof, 0xc9b79c);
  yield 'motel colours';
  solidRing(b, local(indent(MOTEL, MOTEL.map((_, i) => (open.includes(i) ? deep : 0))), O), 0, eaves + 0.4);
  solidRing(b, local(MOTEL, O), eaves, eaves + 0.4);
  b.building(X(1446), Z(-3451), 64, 9, '#dcc9ac', 'Aztec Inn');
  yield 'solid motel';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-aztec-inn',
    zone: 'Aztec Inn Casino',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 260,
    paving: null,
    estimate: { vertices: 26000, geometryMB: 2, canvasMB: 18 },
    pieces: [house, neon, motel, street],
  });
}
