// Allegiant Stadium: the shell (stadiumShell.ts) and what stands round it. The north plaza with its two flights of steps either side of the team store, up to
// the doors on the main concourse; the long curved roof over the north gates; the canopies of the east and west entries; the gates in the south-east and the
// south-west; the ticket house; the tray the grass lies in when it is out in the sun. Behind the doors: insideStadium.district.ts.
//
// Everything here is in the stadium's own frame (stadiumFacts.ts), which the map shows the whole place was laid out in: x to the freeway, z to the south.
import * as THREE from 'three';
import { DEG, HALLS, HALL_H, LEVEL, STADIUM_AT, STADIUM_YAW, fromHall, hallFront, outOf, paleR, shellR, toWorld, wallR } from '../realMap/stadiumFacts.ts';
import type { Hall } from '../realMap/stadiumFacts.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import '../world/stadiumCatalogs';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { flagpole } from './civicKit.ts';
import { FLOOR_Y, Frame, Kit, box, fence, hangCell, sheetOf, solid, wall as panel } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { lit, picture } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { SANS, fill, shop, type } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';
import { BED, DATE, LEAF, SHRUB, plant } from './plantingKit.ts';
import { plazaFloor, plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { ROOF, lanai, lights, names, roof, wall } from './stadiumShell.ts';

const ORIGIN = { x: STADIUM_AT[0], z: STADIUM_AT[1] };
/** The stadium's frame in the district's numbers: u is x, v is z. And the one of somebody who stands on the north plaza and looks at the doors: u to his right (west), v towards him. */
const L = new Frame(0, 0, STADIUM_YAW);
const N = L.turn(0, 0, 2);
const [DARK, STEEL, STONE, PALE] = [0x23262c, 0x9aa1aa, 0xa9a69e, 0xc9c6bd];

// ---- the north steps ------------------------------------------------------------------------------------------------------------

/** The landing before the doors: how far each way, where it ends towards the plaza; the steps from there down; the store under the middle of it. */
export const STEPS = { half: 46, v0: 150, n: 22, run: 0.6, store: 14, front: 160 } as const;
const FOOT = STEPS.v0 + STEPS.n * STEPS.run;
const TOP = LEVEL.concourse;
const PAVERS = { base: '#b7b3aa', joint: '#8b877e', along: [Math.cos(-STADIUM_YAW), Math.sin(-STADIUM_YAW)] as const, slabs: 5, metres: 6, pattern: 'band' as const };

/** World metres of a spot in a frame of the district, with a height: a corner of a raised floor. */
const corner = (F: Frame, u: number, v: number, y: number): number[] => {
  const [x, z] = F.g(u, v);
  return [x + ORIGIN.x, z + ORIGIN.z, y];
};
const floorOf = (F: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1 = y0): number[] => [...corner(F, u1, v0, y0), ...corner(F, u0, v0, y0), ...corner(F, u0, v1, y1), ...corner(F, u1, v1, y1)];
const wallOf = (F: Frame, a: P2, c: P2, half: number, y: readonly [number, number, number, number]): number[] => {
  const [ax, az] = corner(F, ...a, 0);
  const [cx, cz] = corner(F, ...c, 0);
  return [ax, az, cx, cz, half, ...y];
};

interface Signs {
  k: Kit;
  sign: (text: string, w?: number, color?: string, bg?: string) => Cell;
}
function signs(b: DistrictBuilder): Signs {
  const k = Kit.of(b, 'block');
  return {
    k,
    sign: (text, w = 380, color = '#f4f6fa', bg = '#14161b') => k.art.cell(w, 44, (g, cw, ch, dark) => {
      fill(g, dark ? '#0c0d11' : bg, 0, 0, cw, ch);
      type(g, text, cw / 2, ch / 2, cw * 0.93, ch * 0.74, { font: SANS, color });
    }),
  };
}

function* steps(b: DistrictBuilder): Generator<string> {
  const { k, sign } = signs(b);
  const S = k.stone;
  const P = k.plain;
  const { half, v0, n, run, store, front } = STEPS;
  const rise = TOP / n;
  // the landing: from the wall's foot out, in strips that follow the bend of the shell
  const base = (u: number): number => {
    let r = 138;
    for (let i = 0; i < 4; i++) r = wallR(Math.asin(Math.min(1, Math.abs(u) / r)), TOP);
    return Math.sqrt(r * r - u * u) - 0.8;
  };
  const cut = Array.from({ length: 24 }, (_, i) => -half + (half * 2 * i) / 23);
  // (the same slabs as the plaza's, 12 mm of air under them)
  const deck: P2[] = [[-half, v0], [-store, v0], [-store, front], [store, front], [store, v0], [half, v0], ...cut.map((_, i): P2 => [cut[23 - i], base(cut[23 - i])])];
  plazaFloor(b, deck.map(([u, v]) => corner(N, u, v, 0) as unknown as P2), PAVERS, TOP + 0.012);
  b.raised.push({
    floors: [
      ...floorOf(N, -half, half, 128, v0, TOP), ...floorOf(N, -store, store, v0, front, TOP),
      ...[-1, 1].flatMap((s) => floorOf(N, s > 0 ? store : -half, s > 0 ? half : -store, v0, FOOT, TOP, 0)),
    ],
    walls: [
      ...[-1, 1].flatMap((s) => [
        ...wallOf(N, [s * half, 126], [s * half, v0], 0.15, [0, TOP + 1.05, 0, TOP + 1.05]),
        ...wallOf(N, [s * (half + 0.2), v0], [s * (half + 0.2), FOOT], 0.3, [0, TOP + 0.75, 0, 0.75]),
        ...wallOf(N, [s * store, v0], [s * store, front], 0.12, [0, TOP + 1.05, 0, TOP + 1.05]),
      ]),
      ...wallOf(N, [-store, front], [store, front], 0.12, [0, TOP + 1.05, 0, TOP + 1.05]),
    ],
  });
  // (what is under the landing is no place to be: solid, a hand below its floor)
  solid(b, N, -half + 0.6, half - 0.6, 130, v0 - 0.6, 0, TOP - 0.7);
  solid(b, N, -store + 0.5, store - 0.5, v0 - 0.6, front - 0.5, 0, TOP - 0.7);
  yield 'stadium landing';
  for (const s of [-1, 1]) {
    const [u0, u1] = s > 0 ? [store, half] : [-half, -store];
    for (let i = 0; i < n; i++) {
      const [y, v] = [TOP - rise * i, v0 + run * i];
      panel(P, N, u0, v, u1, v, y - rise, y, 0x9f9b92);
      sheetOf(P, N, [u0, y - rise, v + run], [u1, y - rise, v + run], [u1, y - rise, v], [u0, y - rise, v], i % 2 ? 0xb4b0a7 : 0xb9b5ac);
      // the pale edge of the tread, to see it by
      sheetOf(P, N, [u0, y - rise + 0.004, v + run], [u1, y - rise + 0.004, v + run], [u1, y - rise + 0.004, v + run - 0.05], [u0, y - rise + 0.004, v + run - 0.05], 0x5c5a55);
    }
    // handrails down the flight, 8 m apart
    for (let q = 0; q <= 4; q++) {
      const u = u0 + ((u1 - u0) * q) / 4 + (q === 0 ? 0.5 : q === 4 ? -0.5 : 0);
      k.metal.bar(N.p(u, TOP + 0.95, v0 + 0.1), N.p(u, 0.95, FOOT + 0.1), 0.06, STEEL);
      for (let i = 0; i <= 4; i++) {
        const t = i / 4;
        k.metal.bar(N.p(u, TOP * (1 - t), v0 + 0.1 + (FOOT - v0) * t), N.p(u, TOP * (1 - t) + 0.95, v0 + 0.1 + (FOOT - v0) * t), 0.05, STEEL);
      }
    }
    // the outer cheek: a wall that comes down with the steps, a strip of light along it
    const e = s * half;
    const [i0, i1] = s > 0 ? [e, e + 0.45] : [e - 0.45, e];
    const cheek = (u: number, flip: boolean): void => {
      const ring: [P3, P3, P3, P3] = [[u, 0, v0], [u, 0, FOOT], [u, 0.8, FOOT], [u, TOP + 0.8, v0]];
      const [a, c, d, f] = flip ? [ring[1], ring[0], ring[3], ring[2]] : ring;
      sheetOf(P, N, a, c, d, f, DARK);
    };
    cheek(i0, false);
    cheek(i1, true);
    sheetOf(P, N, [i0, 0.8, FOOT], [i1, 0.8, FOOT], [i1, TOP + 0.8, v0], [i0, TOP + 0.8, v0], STONE);
    panel(P, N, i0, FOOT, i1, FOOT, 0, 0.8, DARK);
    const out = s > 0 ? i1 + 0.02 : i0 - 0.02;
    const glow: [P3, P3, P3, P3] = [[out, 0.45, FOOT], [out, TOP + 0.45, v0], [out, TOP + 0.62, v0], [out, 0.62, FOOT]];
    sheetOf(k.lamp, N, ...(s > 0 ? glow : [glow[1], glow[0], glow[3], glow[2]] as [P3, P3, P3, P3]), 0xffffff);
    // the landing's side
    if (s > 0) panel(S, N, i1, v0, i1, base(half), 0, TOP + 0.8, STONE);
    else panel(S, N, i0, base(half), i0, v0, 0, TOP + 0.8, STONE);
    box(P, N, i0, i1, TOP, TOP + 0.8, base(half), v0, STONE);
    yield 'stadium steps';
  }
  // ---- the store under the landing: glass from post to post, its name on a dark band, a white line under the terrace
  const goods = k.art.cell(300, 190, shopWindow);
  panel(P, N, -store, front, store, front, 4.05, TOP + 0.9, DARK);
  panel(P, N, -store, front, store, front, 0, 0.35, DARK);
  for (let i = 0; i < 7; i++) {
    const u = -store + 2 + i * 4;
    if (i !== 3) hangCell(k.art, goods, N, u, 0.35, 3.9, 3.7, front + 0.01);
    box(P, N, u - 2.06, u - 1.94, 0, 4.05, front, front + 0.16, STEEL);
  }
  hangCell(k.art, k.art.cell(120, 120, storeDoors), N, 0, 0, 3.9, 4.05, front + 0.01);
  box(k.lamp, N, -store, store, 4, 4.14, front, front + 0.12, 0xffffff);
  hangCell(k.art, sign('TEAM STORE', 420), N, 0, 4.55, 10.5, 1.1, front + 0.04);
  for (const s of [-1, 1]) {
    // its flanks beside the flights
    if (s > 0) panel(P, N, store, front, store, v0, 0, TOP + 0.9, DARK);
    else panel(P, N, -store, v0, -store, front, 0, TOP + 0.9, DARK);
    box(k.lamp, N, s * store - 0.08, s * store + 0.08, 4, 4.14, front - 6, front, 0xffffff);
  }
  // a rail along the edge of the terrace over it
  const rails: Array<[P2, P2]> = [[[-store, front - 0.1], [store, front - 0.1]], [[-store + 0.1, v0], [-store + 0.1, front]], [[store - 0.1, v0], [store - 0.1, front]]];
  for (const [a, c] of rails) k.metal.bar(N.p(a[0], TOP + 1.05, a[1]), N.p(c[0], TOP + 1.05, c[1]), 0.07, STEEL);
  const [sx, sz] = toWorld(...local(N, 0, front + 1));
  shop(b, ORIGIN, sx, sz, 'Team store', 'silver, black and cat sizes', 'stadium-store');
  yield 'stadium store';
  // the doors' own light on the landing, and two flags
  for (const s of [-1, 1]) flagpole(k, N, s * 20, v0 - 1.2, TOP, 11, 2.6);
  b.light(0xfff0d8, 11, 30, ...N.p(0, 10, 150));
}
/** A frame's spot in the stadium's numbers. */
const local = (F: Frame, u: number, v: number): P2 => {
  const [x, z] = F.g(u, v);
  const [c, s] = [Math.cos(-STADIUM_YAW), Math.sin(-STADIUM_YAW)];
  return [x * c + z * s, z * c - x * s];
};
/** Black and silver shirts on stands, caps on a shelf, and a very small one at the front. */
const shopWindow: Paint = (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#d9cdb4' : '#4a4d53');
  s.addColorStop(1, dark ? '#7d7460' : '#24262b');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  fill(g, dark ? '#5e574a' : '#1b1c20', 0, h * 0.28, w, 3);
  for (let i = 0; i < 9; i++) {
    const x = w * (0.07 + i * 0.107);
    fill(g, ['#e6e9ee', '#15161a', '#8d939c'][i % 3], x - 8, h * 0.2, 16, h * 0.075);
  }
  for (let i = 0; i < 5; i++) {
    const [x, k] = [w * (0.12 + i * 0.19), i === 3 ? 0.45 : 1];
    const y = h * 0.95;
    g.fillStyle = ['#101114', '#c9ced6', '#101114', '#f2f4f8', '#6d737c'][i];
    g.beginPath();
    g.moveTo(x - 24 * k, y - 96 * k);
    g.lineTo(x + 24 * k, y - 96 * k);
    g.lineTo(x + 34 * k, y - 66 * k);
    g.lineTo(x + 20 * k, y - 62 * k);
    g.lineTo(x + 20 * k, y - 26 * k);
    g.lineTo(x - 20 * k, y - 26 * k);
    g.lineTo(x - 20 * k, y - 62 * k);
    g.lineTo(x - 34 * k, y - 66 * k);
    g.fill();
    fill(g, '#9aa1aa', x - 2 * k, y - 26 * k, 4 * k, 26 * k);
  }
};
const storeDoors: Paint = (g, w, h, dark) => {
  fill(g, '#16181d', 0, 0, w, h);
  for (const x of [0.05, 0.52]) {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, dark ? '#e2d3b2' : '#58626e');
    s.addColorStop(1, dark ? '#6f6552' : '#2a3038');
    g.fillStyle = s;
    g.fillRect(w * x, h * 0.05, w * 0.43, h * 0.93);
  }
  fill(g, '#c9ced6', w * 0.445, h * 0.42, 3, h * 0.24);
  fill(g, '#c9ced6', w * 0.545, h * 0.42, 3, h * 0.24);
  type(g, 'OPEN', w * 0.27, h * 0.2, w * 0.3, h * 0.08, { font: SANS, color: dark ? '#7a1420' : '#e8ebf0' });
};

// ---- the plaza ------------------------------------------------------------------------------------------------------------------

/** The gates' roof on the north side is an arc round this spot (z), between these radii: way out there the map has two halves of it with a gap in the middle. */
const ARC = { z: -105, in: 75.8, out: 83.6, half: 46 * DEG, gap: 1.4 * DEG, y: 4.3 } as const;
const arcAt = (a: number, r: number): P2 => [Math.sin(a) * r, ARC.z - Math.cos(a) * r];

function* plaza(b: DistrictBuilder): Generator<string> {
  const { k, sign } = signs(b);
  const P = k.plain;
  // ---- pavers: the north plaza out to the kerb, and a walk all round the shell; and the two plazas before the south gates
  const ring: P2[] = [];
  for (let a = -58; a <= 58; a += 4) ring.push(arcAt(a * DEG, 88.5));
  for (let d = 34; d <= 326; d += 4) ring.push(outOf(d * DEG, wallR(d * DEG, 0) + 11 + 3 * Math.sin(d * DEG) ** 2) as P2);
  const world = (r: readonly P2[]): P2[] => r.map(([x, z]) => toWorld(x, z));
  plazaFloor(b, world(ring), PAVERS, FLOOR_Y);
  plazaFloors(b, [
    world([[36, 128], [84, 104], [101, 128], [97, 151], [86, 219], [71, 217], [62, 178], [44, 146]]),
    world([[-40, 131], [-44, 190], [-58, 208], [-72, 213], [-105, 152], [-101, 128], [-88, 88]]),
  ], PAVERS, FLOOR_Y - 0.002);
  yield 'stadium pavers';
  // ---- the long roof over the north gates: a thin dark wing on round columns, light under its edge, scanners between the posts
  const roofC = 0x3a3f47;
  for (const s of [-1, 1]) {
    const n = 14;
    const at = (i: number): number => s * (ARC.gap + ((ARC.half - ARC.gap) * i) / n);
    for (let i = 0; i < n; i++) {
      const [a, c] = s > 0 ? [at(i + 1), at(i)] : [at(i), at(i + 1)];
      const q = (t: number, r: number, y: number): P3 => {
        const [x, z] = arcAt(t, r);
        return L.p(x, y, z);
      };
      const [lo, hi] = [ARC.y, ARC.y + 0.4];
      // (seen from the street, the greater angle is on the left)
      P.quad(q(a, ARC.out, lo), q(c, ARC.out, lo), q(c, ARC.out, hi), q(a, ARC.out, hi), roofC, 0, 0, 0, 0);
      P.quad(q(c, ARC.in, lo), q(a, ARC.in, lo), q(a, ARC.in, hi + 0.25), q(c, ARC.in, hi + 0.25), roofC, 0, 0, 0, 0);
      P.quad(q(a, ARC.out, hi), q(c, ARC.out, hi), q(c, ARC.in, hi + 0.25), q(a, ARC.in, hi + 0.25), 0x4b515a, 0, 0, 0, 0);
      P.quad(q(c, ARC.out, lo), q(a, ARC.out, lo), q(a, ARC.in, lo), q(c, ARC.in, lo), 0x8f959e, 0, 0, 0, 0);
      k.lamp.quad(q(a, ARC.out - 0.5, lo - 0.02), q(a, ARC.out - 0.3, lo - 0.02), q(c, ARC.out - 0.3, lo - 0.02), q(c, ARC.out - 0.5, lo - 0.02), 0xffffff);
      const [x0, z0] = arcAt((a + c) / 2, ARC.out);
      const [x1, z1] = arcAt((a + c) / 2, ARC.in);
      solid(b, L.at((x0 + x1) / 2, (z0 + z1) / 2, -(a + c) / 2), -2.4, 2.4, -3.8, 3.8, ARC.y, ARC.y + 0.5);
    }
    for (const [i, a] of Array.from({ length: 8 }, (_, j) => [j, s * (ARC.gap + 0.012 + ((ARC.half - ARC.gap - 0.024) * j) / 7)] as const)) {
      for (const r of [ARC.in + 0.7, ARC.out - 0.9]) {
        const [x, z] = L.g(...arcAt(a, r));
        k.metal.post(x, z, 0.16, 0, ARC.y, 0x6f7680, 10);
        b.collider(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 0, ARC.y, true);
      }
      if (i === 7) continue;
      // the ways through: scanners in pairs, a cat's width and a person's apart
      const [m, span] = [a + (s * (ARC.half - ARC.gap)) / 14, 7.6];
      const G = L.at(...arcAt(m, ARC.in + 3.4), -m);
      scanners(b, k, G, span);
    }
    yield 'stadium north gates';
  }
  hangCell(k.art, sign('NORTH ENTRY', 330), L.at(...arcAt(5 * DEG, ARC.out + 0.06), Math.PI - 5 * DEG), 0, ARC.y - 0.28, 6.4, 0.86, 0);
  hangCell(k.art, sign('NORTH ENTRY', 330), L.at(...arcAt(-5 * DEG, ARC.out + 0.06), Math.PI + 5 * DEG), 0, ARC.y - 0.28, 6.4, 0.86, 0);
  // ---- beds before the store, as the drawings of the plaza have them: dark walls in a zigzag, red and orange desert plants
  const list: number[] = [];
  const bed = (ringN: readonly P2[], h: number): void => {
    const r = ringN.map(([u, v]) => N.g(u, v));
    k.stone.prism(r, 0, h, 0x54575e, false, 0x54575e);
    const mid: P2 = [r.reduce((q, p) => q + p[0], 0) / r.length, r.reduce((q, p) => q + p[1], 0) / r.length];
    k.plain.flat(r.map(([x, z]) => [mid[0] + (x - mid[0]) * 0.93, mid[1] + (z - mid[1]) * 0.93] as const), h + 0.012, true, 0x8a6f55);
    for (let i = 0; i < r.length; i++) {
      const [p, q] = [r[i], r[(i + 1) % r.length]];
      k.lamp.bar([p[0], h - 0.08, p[1]], [q[0], h - 0.08, q[1]], 0.05, 0xffffff);
    }
    const at = ([x, z]: P2): number[] => [x + ORIGIN.x, z + ORIGIN.z, h];
    b.raised.push({ floors: r.flatMap((p, i) => [...at(mid), ...at(p), ...at(r[(i + 1) % r.length]), ...at(mid)]), walls: r.flatMap((p, i) => {
      const q = r[(i + 1) % r.length];
      return [p[0] + ORIGIN.x, p[1] + ORIGIN.z, q[0] + ORIGIN.x, q[1] + ORIGIN.z, 0.1, 0, h, 0, h];
    }) });
    let seed = Math.round(Math.abs(ringN[0][0]) * 31 + ringN[0][1]);
    const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9; i++) {
      const [p, w] = [r[i % r.length], 0.25 + rnd() * 0.5];
      list.push(i % 3 ? SHRUB : BED, mid[0] + (p[0] - mid[0]) * w + ORIGIN.x, mid[1] + (p[1] - mid[1]) * w + ORIGIN.z, 0.7 + rnd() * 0.5);
    }
  };
  for (const s of [-1, 1]) {
    bed([[s * 15.5, 165.5], [s * 27, 165.5], [s * 31, 170], [s * 24, 172.5], [s * 15.5, 169]], 0.75);
    bed([[s * 50, 140], [s * 58, 143], [s * 60, 160], [s * 52, 166], [s * 48.5, 158]], 0.6);
  }
  yield 'stadium beds';
  // ---- palms at both ends of the plaza, low trees before them, posts along the kerb, benches
  const put = (kind: number, u: number, v: number, size: number): void => {
    const [x, z] = N.g(u, v);
    list.push(kind, x + ORIGIN.x, z + ORIGIN.z, size);
  };
  for (const s of [-1, 1]) {
    for (const [u, v] of [[54, 148], [56.5, 155], [51.5, 161.5], [64, 150]] as const) put(DATE, s * u, v, 8.6 + ((u * 7) % 3) * 0.6);
    for (const [u, v] of [[36, 176], [44, 171.5], [28, 179.5]] as const) put(LEAF, s * u, v, 4.6);
  }
  for (let a = -44; a <= 44; a += 2) {
    const [x, z] = L.g(...arcAt(a * DEG, 86.4));
    k.metal.post(x, z, 0.1, 0, 0.95, 0xb6bcc4, 10);
    k.lamp.post(x, z, 0.102, 0.8, 0.86, 0xffffff, 10);
    b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 0.95, true);
  }
  for (const s of [-1, 1]) for (const [u, v] of [[20, 176.5], [9, 169]] as const) {
    box(k.stone, N, s * u - 1.4, s * u + 1.4, 0, 0.45, v - 0.3, v + 0.3, 0x6b6f76);
    solid(b, N, s * u - 1.4, s * u + 1.4, v - 0.3, v + 0.3, 0, 0.45, false);
  }
  yield 'stadium posts';
  yield* plant(b, list, ORIGIN);
  b.light(0xfff0d8, 22, 36, ...N.p(0, 7.5, 170));
  for (const s of [-1, 1]) b.light(0xffe9c4, 20, 34, ...N.p(s * 34, 5.5, 176));
}

/** Ticket scanners across a way through, `span` metres of it, one every 1.9 m. */
function scanners(b: DistrictBuilder, k: Kit, F: Frame, span: number): void {
  const n = Math.floor(span / 1.9);
  for (let i = 0; i <= n; i++) {
    const u = -((n * 1.9) / 2) + i * 1.9;
    box(k.plain, F, u - 0.13, u + 0.13, 0, 1, -0.55, 0.55, 0x2d3138);
    box(k.metal, F, u - 0.15, u + 0.15, 1, 1.05, -0.58, 0.58, 0xb6bcc4);
    sheetOf(k.lamp, F, [u - 0.08, 1.056, 0.5], [u + 0.08, 1.056, 0.5], [u + 0.08, 1.056, 0.2], [u - 0.08, 1.056, 0.2], 0x6dff9c);
    solid(b, F, u - 0.13, u + 0.13, -0.55, 0.55, 0, 1.05);
  }
}

// ---- the other ways in ----------------------------------------------------------------------------------------------------------

const SAY: Readonly<Record<Hall['id'], string>> = { north: 'NORTH ENTRY', east: 'EAST VIP ENTRY', southeast: 'SOUTHEAST ENTRY', southwest: 'SOUTHWEST ENTRY', west: 'WEST VIP ENTRY' };
/** Looking at a hall's doors from outside: u to the right, v towards one. */
const doorFrame = (h: Hall): Frame => L.at(...fromHall(h, hallFront(h), 0), Math.PI - h.t);

function* entries(b: DistrictBuilder): Generator<string> {
  const { k, sign } = signs(b);
  const P = k.plain;
  for (const h of HALLS) {
    // a dark frame round the doorway, proud of the wall that leans out over it
    const F = doorFrame(h);
    const w = h.half;
    const [y0, y1] = [h.y, h.y + HALL_H.door];
    for (const s of [-1, 1]) {
      const [a, c] = s > 0 ? [w, w + 0.7] : [-w - 0.7, -w];
      box(P, F, a, c, y0, y1 + 0.75, -1.2, 1.9, DARK);
      solid(b, F, a, c, -1.2, 1.9, y0, y1 + 0.75);
    }
    box(P, F, -w - 0.7, w + 0.7, y1, y1 + 0.75, -1.2, 1.9, DARK);
    box(k.lamp, F, -w, w, y1 - 0.05, y1, 1.5, 1.62, 0xffffff);
    hangCell(k.art, sign(SAY[h.id]), F, 0, y1 + 0.08, Math.min(9, w * 1.5), 0.62, 1.92);
  }
  yield 'stadium doorways';
  // ---- the doors as they are while nobody is near: shut, the lobby's light behind them. They stand in the inside's own rooms and go when it comes.
  const shut = new Faces();
  const cols = 8;
  for (const h of HALLS) {
    const F = doorFrame(h);
    shut.quad(F.p(-h.half, h.y + 0.03, -0.35), F.p(h.half, h.y + 0.03, -0.35), F.p(h.half, h.y + HALL_H.door - 0.02, -0.35), F.p(-h.half, h.y + HALL_H.door - 0.02, -0.35), 0xffffff, 0, (h.half * 2) / cols, 0, 1);
  }
  const leaf = (dark: boolean) => (g: CanvasRenderingContext2D): void => {
    fill(g, dark ? '#08090c' : '#1d2026', 0, 0, 512, 256);
    for (let i = 0; i < 8; i++) {
      const s = g.createLinearGradient(0, 0, 0, 256);
      s.addColorStop(0, dark ? '#e8dcc0' : '#6b7786');
      s.addColorStop(0.7, dark ? '#a39677' : '#39424e');
      s.addColorStop(1, dark ? '#5d5544' : '#282e37');
      g.fillStyle = s;
      g.fillRect(i * 64 + 4, 8, 56, 244);
      fill(g, '#cfd4db', i * 64 + (i % 2 ? 10 : 50), 110, 4, 62);
    }
  };
  const leaves = lit(b, { map: picture(b, 512, 256, leaf(false)), emissiveMap: picture(b, 512, 256, leaf(true)), roughness: 0.2, metalness: 0.4 }, 0, 0.85);
  leaves.userData.shut = true;
  shut.mesh(b, leaves, false);
  yield 'stadium doors';
  // ---- the canopies of the VIP entries, where the map has them: a curved white shell on four legs, glass under it, two scanners
  const canopy = (x: number, z: number, yaw: number, across: number, deep: number, text: string): void => {
    const F = L.at(x, z, yaw);
    const n = 10;
    const [w, y, up] = [across / 2, 3.1, 1.3];
    const at = (i: number, t: number): [number, number] => {
      const a = Math.PI * (i / n);
      return [-Math.cos(a) * (w + t), y + Math.sin(a) * (up + t)];
    };
    for (let i = 0; i < n; i++) {
      const [[a0, h0], [a1, h1]] = [at(i, 0.14), at(i + 1, 0.14)];
      const [[c0, l0], [c1, l1]] = [at(i, 0), at(i + 1, 0)];
      sheetOf(P, F, [a0, h0, deep / 2], [a1, h1, deep / 2], [a1, h1, -deep / 2], [a0, h0, -deep / 2], 0xd9dce0);
      sheetOf(P, F, [c0, l0, -deep / 2], [c1, l1, -deep / 2], [c1, l1, deep / 2], [c0, l0, deep / 2], 0xb9bdc4);
      for (const s of [1, -1]) {
        const v = (s * deep) / 2;
        const edge: [P3, P3, P3, P3] = [[c0, l0, v], [c1, l1, v], [a1, h1, v], [a0, h0, v]];
        sheetOf(P, F, ...(s > 0 ? edge : [edge[1], edge[0], edge[3], edge[2]] as [P3, P3, P3, P3]), 0x8f959e);
      }
    }
    for (const s of [-1, 1]) for (const v of [-deep / 2 + 0.3, deep / 2 - 0.3]) {
      const [px, pz] = F.g(s * w, v);
      k.metal.post(px, pz, 0.1, 0, y + 0.1, 0x7d848d, 8);
      b.collider(px - 0.1, px + 0.1, pz - 0.1, pz + 0.1, 0, y, true);
    }
    solid(b, F, -w * 0.7, w * 0.7, -deep / 2, deep / 2, y + up * 0.75, y + up);
    box(k.lamp, F, -w * 0.6, w * 0.6, y + up - 0.12, y + up - 0.06, -0.12, 0.12, 0xffffff);
    hangCell(k.art, sign(text, 300), F, 0, y - 0.25, 3.8, 0.56, deep / 2 + 0.05);
    scanners(b, k, F, Math.min(4, across - 1));
  };
  canopy(136.6, -12, Math.PI / 2, 7.2, 9.2, 'EAST VIP');
  canopy(127.6, -52, Math.PI / 2 + 0.28, 7.2, 8.6, 'EAST VIP');
  canopy(-134.4, -28, -Math.PI / 2 - 0.14, 7.2, 8.8, 'WEST VIP');
  canopy(-121.4, -71.6, -Math.PI / 2 - 0.46, 7.2, 8.6, 'WEST VIP');
  canopy(-93.6, 137, Math.PI * 1.31, 7, 9.4, 'SOUTHWEST');
  yield 'stadium canopies';
  // ---- the long gate roofs of the south-east and the south-west: flat, on posts down their middle, scanners in the bays
  const gate = (a: P2, c: P2, wide: number, text: string): void => {
    const long = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const F = L.at((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, -Math.atan2(c[1] - a[1], c[0] - a[0]));
    const [h, y] = [long / 2, 3.9];
    box(P, F, -h, h, y, y + 0.35, -wide / 2, wide / 2, 0x3a3f47);
    sheetOf(k.lamp, F, [-h + 1, y - 0.01, -0.12], [h - 1, y - 0.01, -0.12], [h - 1, y - 0.01, 0.12], [-h + 1, y - 0.01, 0.12], 0xffffff);
    solid(b, F, -h, h, -wide / 2, wide / 2, y, y + 0.35);
    const n = Math.round(long / 9);
    for (let i = 0; i <= n; i++) {
      const u = -h + 0.6 + ((long - 1.2) * i) / n;
      const [x, z] = F.g(u, 0);
      k.metal.post(x, z, 0.17, 0, y, 0x6f7680, 10);
      b.collider(x - 0.17, x + 0.17, z - 0.17, z + 0.17, 0, y, true);
      if (i < n) scanners(b, k, F.at(u + (long - 1.2) / n / 2, 0), (long - 1.2) / n - 1.2);
    }
    for (const s of [0, Math.PI]) hangCell(k.art, sign(text), F.at(0, 0, s), 0, y - 0.2, 7, 0.72, wide / 2 + 0.05);
  };
  gate([93, 127.5], [77.4, 214.6], 7.8, SAY.southeast);
  gate([-97.6, 149], [-61.8, 206.6], 7.4, SAY.southwest);
  yield 'stadium south gates';
}

// ---- the ticket house, the grass, the fences --------------------------------------------------------------------------------------

function* yard(b: DistrictBuilder): Generator<string> {
  const { k, sign } = signs(b);
  const P = k.plain;
  // way/1245945508: one dark storey, its windows on the side of the plaza, its little porch at the south end (way/1245945509)
  const [a, c]: [P2, P2] = [[59.5, -146.1], [82, -127.2]];
  const long = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const T = L.at((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, -Math.atan2(c[1] - a[1], c[0] - a[0]));
  const [h, high, deep] = [long / 2, 4.4, 8.8];
  box(k.stone, T, -h, h, 0, high, -deep, 0, 0x3c4047);
  box(P, T, -h - 0.4, h + 0.4, high, high + 0.35, -deep - 0.4, 1.6, DARK);
  box(k.lamp, T, -h, h, high - 0.06, high, 1.3, 1.42, 0xffffff);
  solid(b, T, -h, h, -deep, 0, 0, high + 0.35);
  hangCell(k.art, sign('TICKETS', 260), T, 0, high - 0.98, 5.4, 0.86, 0.03);
  const window = k.art.cell(110, 130, ticketWindow);
  for (let i = 0; i < 8; i++) {
    const u = -h + 2.2 + i * ((long - 4.4) / 7);
    hangCell(k.art, window, T, u, 0.95, 1.7, 2, 0.02);
    box(k.metal, T, u - 0.95, u + 0.95, 0.88, 0.95, 0, 0.34, STEEL);
  }
  const porch = T.at(h, 0);
  box(P, porch, 0, 5.6, 3.5, 3.8, -5.6, 0.2, DARK);
  for (const v of [-5.2, -0.2]) {
    const [x, z] = porch.g(5.2, v);
    k.metal.post(x, z, 0.11, 0, 3.5, 0x6f7680, 8);
    b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 3.5, true);
  }
  const [tx, tz] = T.g(-h + 2.2 + 3 * ((long - 4.4) / 7), 1.3);
  b.shopSpots.push({
    kind: 'talk', position: new THREE.Vector3(tx + ORIGIN.x, 0, tz + ORIGIN.z), radius: 2.2, label: 'Ticket window', hint: 'ask about seats',
    say: () => TICKETS[Math.floor(Math.random() * TICKETS.length)],
  });
  yield 'stadium tickets';
  // ---- the tray: when the grass is out it lies here in the sun. A concrete lip, mown stripes, the chalk, and rails it rolls in on
  const [tw, z0, z1] = [33.6, 185.4, 307];
  for (let i = 0; i < 12; i++) {
    const [s0, s1] = [z0 + ((z1 - z0) * i) / 12, z0 + ((z1 - z0) * (i + 1)) / 12];
    sheetOf(P, L, [-tw + 0.8, 0.3, s1], [tw - 0.8, 0.3, s1], [tw - 0.8, 0.3, s0], [-tw + 0.8, 0.3, s0], i % 2 ? 0x3f7a2c : 0x4a8834);
  }
  box(k.stone, L, -tw, tw, 0, 0.42, z0 - 0.8, z0, PALE);
  box(k.stone, L, -tw, tw, 0, 0.42, z1, z1 + 0.8, PALE);
  for (const s of [-1, 1]) box(k.stone, L, s * tw - 0.4, s * tw + 0.4, 0, 0.42, z0, z1, PALE);
  solid(b, L, -tw, tw, z0 - 0.8, z1 + 0.8, 0, 0.3, false);
  const mid = (z0 + z1) / 2;
  const chalk = (u0: number, u1: number, v0: number, v1: number): void => sheetOf(P, L, [u0, 0.312, v1], [u1, 0.312, v1], [u1, 0.312, v0], [u0, 0.312, v0], 0xe9ede6);
  for (let i = -10; i <= 10; i++) chalk(-24.4, 24.4, mid + i * 4.572 - 0.07, mid + i * 4.572 + 0.07);
  for (const s of [-1, 1]) {
    chalk(s * 24.4 - (s > 0 ? 0 : 1.2), s * 24.4 + (s > 0 ? 1.2 : 0), mid - 56, mid + 56);
    chalk(-24.4, 24.4, mid + s * 54.86 - 0.2, mid + s * 54.86 + 0.2);
  }
  for (let r = -4; r <= 4; r++) for (const o of [-0.35, 0.35]) box(k.metal, L, r * 7.2 + o - 0.05, r * 7.2 + o + 0.05, 0.02, 0.1, 149, z0 - 0.8, 0x8d939c, false);
  hangCell(k.art, sign('PLEASE LET THE GRASS REST', 420), L.at(-tw + 6, z0 - 1.3, Math.PI), 0, 0.75, 4.4, 0.62, 0);
  for (const u of [-tw + 4.2, -tw + 7.8]) k.metal.bar(L.p(u, 0, z0 - 1.25), L.p(u, 0.8, z0 - 1.25), 0.08, STEEL);
  yield 'stadium tray';
  // ---- fences: between the gates' roofs and the walls, with room to walk round each end
  const line = (...p: P2[]): P2[] => p.map(([x, z]) => L.g(x, z) as P2);
  fence(b, k.metal, line([98, 125], [104, 108]), { h: 2.4, gap: 0.16, c: 0x1f2226, span: 2.6 });
  fence(b, k.metal, line([-101, 146], [-107, 128]), { h: 2.4, gap: 0.16, c: 0x1f2226, span: 2.6 });
  fence(b, k.metal, line([-42, 178], [-58, 204]), { h: 2.4, gap: 0.16, c: 0x1f2226, span: 2.6 });
  yield 'stadium fences';
  yield* k.finish();
  // (only what stands in the inside's rooms on purpose is cut out of them: the shut doors and the view through the glass)
  b.root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (m && !Array.isArray(m) && !m.userData.shut) m.userData.over = true;
  });
}
const TICKETS: readonly string[] = [
  '"Cats under twelve pounds sit free. You are fine. Barely."',
  '"Sixty-five thousand seats and you will still sit on somebody\'s jacket."',
  '"No bags. No umbrellas. Nobody said anything about cats."',
  '"North doors, up the steps. Follow the smell of nachos."',
];
const ticketWindow: Paint = (g, w, h, dark) => {
  fill(g, '#15171b', 0, 0, w, h);
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#f0e2c2' : '#6a7683');
  s.addColorStop(1, dark ? '#8c7f63' : '#39424d');
  g.fillStyle = s;
  g.fillRect(5, 5, w - 10, h - 10);
  // somebody behind the counter
  g.fillStyle = dark ? '#3a2f2a' : '#1d2127';
  g.beginPath();
  g.arc(w / 2, h * 0.42, w * 0.1, 0, Math.PI * 2);
  g.fill();
  fill(g, dark ? '#22252c' : '#14171c', w * 0.32, h * 0.52, w * 0.36, h * 0.44);
  fill(g, '#c9ced6', w * 0.36, h * 0.86, w * 0.28, 5);
};

// ---- what is solid --------------------------------------------------------------------------------------------------------------

/** The shell from below, and the roof to land on: the wall's foot as it is drawn, boxes behind it, wider ones the higher they are. */
function* solids(b: DistrictBuilder): Generator<string> {
  const ring = (r: (t: number) => number, step = 2): THREE.Vector2[] => Array.from({ length: 360 / step }, (_, i) => {
    const [x, z] = L.g(...outOf(i * step * DEG, r(i * step * DEG)));
    return new THREE.Vector2(x, z);
  });
  const pts = (r: (t: number) => number): Array<[number, number]> => ring(r).map((p) => [p.x, p.y]);
  footprintColliders(b, pts((t) => wallR(t, 1) - 0.3) as never, -0.3, 9);
  yield 'stadium solids';
  footprintColliders(b, pts((t) => wallR(t, 14)) as never, 9, 20);
  footprintColliders(b, pts((t) => wallR(t, 27)) as never, 20, 33);
  footprintColliders(b, pts((t) => shellR(t) - 1.2) as never, 33, ROOF.deck);
  footprintColliders(b, pts((t) => paleR(t) * 0.86) as never, ROOF.deck, ROOF.deck + 0.4);
  footprintColliders(b, pts((t) => paleR(t) * 0.55) as never, ROOF.deck, ROOF.deck + 0.95);
  yield 'stadium roof solids';
  const walls: number[] = [];
  const foot = ring((t) => wallR(t, 0.6) - 0.12, 3);
  foot.forEach((p, i) => {
    const q = foot[(i + 1) % foot.length];
    walls.push(p.x + ORIGIN.x, p.y + ORIGIN.z, q.x + ORIGIN.x, q.y + ORIGIN.z, 0.12, 0, 6, 0, 6);
  });
  b.raised.push({ floors: [], walls });
  yield 'stadium foot';
}
/** The lines of light and the names: one piece (the letters are meshes of their own, and a piece must have something to bake). */
function* shines(b: DistrictBuilder): Generator<string> {
  yield* lights(b);
  yield* names(b);
}
/** All that stands round the shell, as one piece: most of it is one kit's, put up at the end of the yard. */
function* round(b: DistrictBuilder, glow: Glow): Generator<string> {
  // a line of light along the head of the steps, either side of the store
  for (const s of [-1, 1]) glow.line(new THREE.Vector3(...N.p(s * (STEPS.store + 0.6), TOP + 0.03, STEPS.v0)), new THREE.Vector3(...N.p(s * (STEPS.half - 0.4), TOP + 0.03, STEPS.v0)), new THREE.Color(0xfff2dc));
  yield* steps(b);
  yield* plaza(b);
  yield* entries(b);
  yield* yard(b);
  yield* solids(b);
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: 'hero-stadium',
    zone: 'Allegiant Stadium',
    origin: ORIGIN,
    site: { x0: ORIGIN.x - 190, x1: ORIGIN.x + 190, z0: ORIGIN.z - 200, z1: ORIGIN.z + 330 },
    seenFrom: 0,
    paving: null,
    estimate: { vertices: 140000, geometryMB: 7, canvasMB: 22 },
    pieces: [wall, shines, roof, lanai, round],
  });
}
