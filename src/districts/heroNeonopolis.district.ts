// Neonopolis (`?district=heroNeonopolis`), the three-storey mall at the end of the Fremont Street Experience, after photographs: the high porch with its letters
// and neon ceiling, the Denny's in its basket of yellow bands, the round sign of the Heart Attack Grill, the round tower at Las Vegas Boulevard, and inside, open to
// the sky, the courtyard with its galleries, its stage and the tower of old neon signs. Where: neonopolisPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import './heroNeonopolisMenu.ts';
import { BLOCK_FONT, SLAB_FONT, words } from './boneyardKit.ts';
import { clad, rail, raised, shade, snug, steps } from './civicKit.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, paced, plate, sheetOf, solid, solidRing, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import * as A from './heroNeonopolisArt.ts';
import { dennys as lozenge } from './heroRoyaleArt.ts';
import { clearing, lanes } from './laneClear.ts';
import * as S from './neonopolisPlan.ts';
import type { Cell, Paint } from './placeKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';

const ME = S.NEONOPOLIS;
const L = S.LEVEL;
/** The mall's grid: u east, v south. */
const M = new Frame(0, 0, ME.yaw);
const CREAM = 0xe9d8b4;
const PEACH = 0xdcae80;
const TEAL = 0x2b8b92;
const VIOLET = 0x6a4a9c;
const RED = 0xb02a30;
const YELLOW = 0xf2bf08;
const NEON = { pink: 0xff4fc8, blue: 0x3f7bff, aqua: 0x46f0ff, yellow: 0xffe13a, red: 0xff3a30, green: 0x4dff6a } as const;

const made = new WeakMap<DistrictBuilder, Faces>();
const stucco = (b: DistrictBuilder): Faces => {
  let f = made.get(b);
  if (!f) made.set(b, (f = new Faces()));
  return f;
};
const at = (ring: readonly S.P2[]): P2[] => ring.map(([u, v]) => M.g(u, v));

/** Wall i of an outline, left end to right as somebody before it sees it, and its length (the courtyard's outline runs the other way: its walls look in). */
function side(ring: readonly S.P2[], i: number): [Frame, number] {
  const [a, c] = [ring[(i + 1) % ring.length], ring[i]];
  const [du, dv] = [c[0] - a[0], c[1] - a[1]];
  return [M.at(a[0], a[1], Math.atan2(-dv, du)), Math.hypot(du, dv)];
}
/** A front that looks out from a middle toward `deg` (0 east, 90 south), `r` metres from it. */
function outward(u: number, v: number, r: number, deg: number): Frame {
  const t = (deg * Math.PI) / 180;
  return M.at(u + Math.cos(t) * r, v + Math.sin(t) * r, Math.PI / 2 - t);
}
/** A tube of neon through points of a front. */
function tube(k: Kit, F: Frame, line: readonly P3[], c: number, w = 0.09): void {
  for (let i = 1; i < line.length; i++) k.lamp.bar(F.p(...line[i - 1]), F.p(...line[i]), w, c);
}
const wavy = (u0: number, u1: number, y: number, high: number, turns: number, v: number, n = 22): P3[] => Array.from({ length: n + 1 }, (_, i) => [u0 + ((u1 - u0) * i) / n, y + Math.sin((i / n) * turns * Math.PI * 2) * high, v]);
/** A railing along a front: posts, a top rail and two under it. */
function railing(k: Kit, F: Frame, u0: number, u1: number, y: number, v: number, c = TEAL): void {
  for (const h of [0.34, 0.68, 1.02]) k.metal.bar(F.p(u0, y + h, v), F.p(u1, y + h, v), h > 1 ? 0.09 : 0.05, c);
  const n = Math.max(1, Math.round((u1 - u0) / 1.7));
  for (let i = 0; i <= n; i++) k.metal.bar(F.p(u0 + ((u1 - u0) * i) / n, y, v), F.p(u0 + ((u1 - u0) * i) / n, y + 1.02, v), 0.07, c);
}

// ---- the walls

const onDrum = (p: S.P2): boolean => Math.abs(Math.hypot(p[0] - S.DRUM.u, p[1] - S.DRUM.v) - S.DRUM.r) < 0.02;
const looks = new WeakMap<Kit, Record<string, Cell>>();
/** The pictures several walls share. */
function shared(k: Kit): Record<string, Cell> {
  let c = looks.get(k);
  if (c) return c;
  const cell = (w: number, h: number, p: Paint): Cell => k.art.cell(w, h, p);
  c = {
    warm: cell(150, 104, A.window('#ffcf80')),
    pink: cell(150, 104, A.window('#ff9ad8')),
    tiles: cell(236, 128, A.diamonds),
    lease: cell(170, 144, A.shutter('SPACE|FOR|LEASE', '#2b6f8a')),
    axes: cell(170, 144, A.shutter('AXES|THIS|WAY', '#a8481c')),
    meow: cell(170, 144, A.shutter('SING|YOU|COWARD', '#7a2a8a')),
  };
  looks.set(k, c);
  return c;
}

/** One stretch of a street front above the sidewalk: ribs, a row of windows, the diamonds of the old cinemas over it. */
function street(b: DistrictBuilder, k: Kit, F: Frame, len: number, first: number): void {
  const c = shared(k);
  box(k.plain, F, 0, len, L.one - 0.25, L.one + 0.45, -0.1, 0.22, TEAL);
  box(k.plain, F, 0, len, L.two - 0.1, L.two + 0.3, -0.1, 0.18, VIOLET);
  const n = Math.max(1, Math.round(len / 7.6));
  const w = len / n;
  for (let i = 0; i < n; i++) {
    box(k.plain, F, i * w, i * w + 0.7, L.one + 0.45, L.roof, 0, 0.34, CREAM);
    if (w < 4) continue;
    hangCell(k.art, (i + first) % 3 ? c.warm : c.pink, F, (i + 0.5) * w + 0.35, 6.3, w - 1.7, 3.5, 0.05);
    hangCell(k.art, c.tiles, F, (i + 0.5) * w + 0.35, 11.1, w - 1.1, 4.4, 0.05);
  }
}

function* walls(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const q = stucco(b);
  const c = shared(k);
  for (const body of S.UPPER) {
    for (let i = 0; i < body.length; i++) {
      const [p, r] = [body[i], body[(i + 1) % body.length]];
      if (S.seam(p, r)) continue;
      const [F, len] = side(body, i);
      wall(q, F, 0, 0, len, 0, L.one - 0.2, L.roof, onDrum(p) && onDrum(r) ? CREAM : PEACH);
    }
    yield 'neonopolis walls';
  }
  for (let i = 7; i < 21; i++) {
    const [F, len] = side(S.RING, i);
    street(b, k, F, len, i);
    if (i === 10 || i === 11) yield 'neonopolis street';
  }
  // the Boulevard's neon, over the windows from one end to the other, and the blade sign
  for (const [i, tone] of [[15, NEON.pink], [19, NEON.aqua]] as const) {
    const [F, len] = side(S.RING, i);
    tube(k, F, wavy(0.8, len - 0.4, L.two + 0.95, 0.28, len / 9, 0.4), tone);
  }
  const E = M.at(39.6, 20, Math.PI / 2);
  box(k.plain, E, -0.35, 0.35, 5.6, 17.6, 0, 1.9, VIOLET);
  const name = k.art.cell(76, 430, A.blade);
  for (const s of [-1, 1]) hangCell(k.art, name, E.at(s * 0.37, 1, (s * Math.PI) / 2), 0, 5.8, 1.7, 11.6, 0.01);
  yield 'neonopolis blade';

  // ---- the ground floor
  const [W, N, B] = [S.GROUND[0], S.GROUND[0], S.GROUND[1]];
  const find = (body: readonly S.P2[], u: number, v: number): number => body.findIndex(([x, y]) => Math.abs(x - u) < 0.05 && Math.abs(y - v) < 0.05);
  for (const body of S.GROUND) for (let i = 0; i < body.length; i++) {
    if (S.seam(body[i], body[(i + 1) % body.length])) continue;
    const [F, len] = side(body, i);
    wall(q, F, 0, 0, len, 0, 0, L.one - 0.2, CREAM);
    if (len > 3) box(k.plain, F, 0, len, 0, 0.5, 0, 0.07, VIOLET);
  }
  yield 'neonopolis ground floor';
  /** Shut shops and lit windows by turns along a wall. */
  const row = (F: Frame, u0: number, u1: number, list: readonly Cell[]): void => {
    const n = Math.max(1, Math.round((u1 - u0) / 6.2));
    const w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) {
      hangCell(k.art, list[i % list.length], F, u0 + (i + 0.5) * w, 0.05, w - 1.1, 4.5, 0.09);
      box(k.plain, F, u0 + i * w - 0.4, u0 + i * w + 0.4, 0, L.one - 0.2, 0, 0.26, i % 2 ? PEACH : 0xc98a92);
    }
  };
  const west = side(W, find(W, S.LINE.west, S.PASSAGE.v1));
  // (4th Street's two driveways end at doors: in at v 0.4, out at v -26.6)
  const drive = (v: number): number => v - S.LINE.north;
  row(west[0], 3, drive(-30), [c.lease, c.warm, c.axes, c.warm]);
  row(west[0], drive(-23), drive(-3), [c.warm, c.lease, c.warm]);
  row(west[0], drive(4), west[1] - 2, [c.meow, c.warm]);
  for (const [v, over, sign] of [[0.4, 'PUBLIC PARKING  •  IN', 'LOT FULL'], [-26.6, 'PUBLIC PARKING  •  OUT', 'NO ENTRY']] as const) {
    hangCell(k.art, k.art.cell(170, 140, A.garage(over, sign)), west[0], drive(v), 0.03, 5.6, 4.6, 0.1);
    for (const s of [-1, 1]) box(k.plain, west[0], drive(v) + s * 3.05 - 0.25, drive(v) + s * 3.05 + 0.25, 0, L.one - 0.2, 0, 0.3, VIOLET);
  }
  const north = side(N, find(N, S.LINE.west, S.LINE.north));
  row(north[0], 3, north[1] - 2, [c.lease, c.warm]);
  const north2 = side(B, 0);
  row(north2[0], 2, north2[1] - 2, [c.warm, c.meow, c.lease]);
  const east = side(B, find(B, S.LINE.east, S.LINE.north));
  row(east[0], 3, east[1] - 3, [c.warm, c.meow, c.warm, c.lease]);
  yield 'neonopolis street shops';
  // the passage: neon along both walls, posters between
  const [P0, p0] = side(W, find(W, S.PASSAGE.u0, S.PASSAGE.v0));
  row(P0, 1, p0 - 1, [c.axes, c.warm, c.meow]);
  const [P1, p1] = side(B, find(B, -18, 34));
  row(P1, 1, p1 - 1, [c.warm, c.lease, c.warm]);
  const [P2F, p2] = side(W, find(W, -22.6, S.PASSAGE.v0));
  row(P2F, 0.6, p2 - 0.4, [c.meow]);
  for (const [F, len] of [[P0, p0], [P1, p1]] as const) {
    tube(k, F, wavy(0.4, len - 0.4, 4.85, 0.12, 3, 0.34), NEON.aqua);
    tube(k, F, [[0.4, 4.62, 0.32], [len - 0.4, 4.62, 0.32]], NEON.pink, 0.07);
  }
  yield 'neonopolis passage';
}

// ---- the porch at 4th Street

/** Where a distance along the porch's edge is, from its west end: the front of that stretch and the place on it. */
function alongPorch(s: number): [Frame, number] {
  let left = s;
  const order = [1, 0, 42, 41, 40, 39, 38];
  for (const i of order) {
    const [F, len] = side(S.RING, i);
    if (left <= len || i === 38) return [F, left];
    left -= len;
  }
  throw new Error('neonopolis: off the porch');
}

function* porch(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const q = stucco(b);
  const c = shared(k);
  k.plain.flat(at(S.PORCH), L.porch, false, 0xc9a273);
  // the edge of its roof: a violet rail, a tall cream band, a cap
  for (const i of [38, 39, 40, 41, 42, 0, 1, 2, 3, 4, 5, 6, 7]) {
    const [F, full] = side(S.RING, i);
    const len = i === 38 ? full - 6.1 : full;
    wall(q, F, 0, 0, len, 0, L.porch, L.roof, CREAM);
    box(k.metal, F, -0.05, len + 0.05, L.porch - 0.1, L.porch + 0.34, -0.3, 0.3, 0x8d83b4);
    box(k.metal, F, -0.05, len + 0.05, L.roof - 0.35, L.roof, -0.2, 0.2, 0x8d83b4);
  }
  yield 'neonopolis porch';
  // NEONOPOLIS, one letter after another round the corner; its last O is a flower
  for (const [i, ch] of [...'NEONOPOLIS'].entries()) {
    const [F, u] = alongPorch(3.4 + i * 3.05);
    if (i === 6) {
      const ring = Array.from({ length: 40 }, (_, j): P2 => {
        const a = (j / 40) * Math.PI * 2;
        const r = 1.28 + Math.cos(a * 5) * 0.34;
        return [u + Math.cos(a) * r, 14.2 + Math.sin(a) * r];
      });
      plate(k.lamp, F, ring, 0.66, 0xff9ab8, 0.2, 0xc04a6a);
      plate(k.lamp, F, Array.from({ length: 14 }, (_, j): P2 => [u + Math.cos((j / 14) * 6.283) * 0.55, 14.2 + Math.sin((j / 14) * 6.283) * 0.55]), 0.74, 0xffe08a, 0.08, 0xd89a3a);
    } else raised(k, F, words(ch, BLOCK_FONT, 2.8, 2.9), u, 14.2, 0.45, 0.2, 0xb79aff, 0x4fae46);
    if (i % 3 === 2) yield 'neonopolis letters';
  }
  // a crown of light poles over the letters
  for (let i = 0; i < 9; i++) {
    const [F, u] = alongPorch(12 + i * 1.7);
    k.lamp.bar(F.p(u, L.top, -0.8), F.p(u + (i - 4) * 0.42, L.top + 2.6 + (i % 2) * 0.9, -0.2), 0.12, i % 2 ? NEON.aqua : NEON.blue);
  }
  yield 'neonopolis crown';
  // the columns, red at the foot and violet above, with hoops of neon
  for (const [i, [u, v]] of S.COLUMNS.entries()) {
    const [x, z] = M.g(u, v);
    k.plain.post(x, z, 0.62, 0, 1.9, RED, 16);
    k.plain.post(x, z, 0.6, 1.9, L.porch, i % 2 ? 0x94588e : 0x7f5aa8, 16);
    b.collider(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0, L.porch, true);
    if (i === 3) continue;
    for (const [y, r, tone] of [[7.2, 1.15, NEON.pink], [8.1, 1.5, NEON.yellow], [9, 1.15, NEON.green]] as const) {
      const hoop = Array.from({ length: 19 }, (_, j): P3 => [x + Math.cos((j / 18) * 6.283) * r, y + Math.sin((j / 18) * 12.566) * 0.12, z + Math.sin((j / 18) * 6.283) * r]);
      for (let j = 1; j < hoop.length; j++) k.lamp.bar(hoop[j - 1], hoop[j], 0.07, tone);
    }
    for (const a of [0.6, 2.2, 3.9]) k.lamp.bar([x + Math.cos(a) * 0.66, 2.1, z + Math.sin(a) * 0.66], [x + Math.cos(a) * 0.66, 6.6, z + Math.sin(a) * 0.66], 0.06, NEON.pink);
  }
  yield 'neonopolis columns';
  // the ceiling's neon: loose triangles, and three long lines that lead to the passage
  const lie = (line: readonly S.P2[], y: number, tone: number): void => {
    for (let i = 1; i < line.length; i++) k.lamp.bar(M.p(line[i - 1][0], y, line[i - 1][1]), M.p(line[i][0], y, line[i][1]), 0.1, tone);
  };
  for (const [u, v, s, turn, tone] of [[-46, 30, 2.6, 0.3, NEON.yellow], [-35, 46, 2.4, 1.2, NEON.red], [-22, 47, 2.6, 2.2, NEON.yellow], [-30, 27, 2.2, 0.9, NEON.red], [-42, 38, 2, 2.6, NEON.yellow], [-24, 37, 1.9, 1.7, NEON.red], [-50, 24, 2.2, 0.1, NEON.red]] as const) {
    lie([0, 1, 2, 3].map((j) => [u + Math.cos(turn + (j * 2.094)) * s * (j % 3 === 1 ? 1.5 : 1), v + Math.sin(turn + (j * 2.094)) * s] as const), L.porch - 0.14, tone);
  }
  const lead = (u: number, bend: number, v0: number, v1: number, n: number): S.P2[] => Array.from({ length: n + 1 }, (_, i) => [u + Math.sin((i / n) * Math.PI * 2.6) * bend, v0 + ((v1 - v0) * i) / n] as const);
  lie(lead(-28, 2.2, 53, 18.4, 26), L.porch - 0.12, NEON.blue);
  lie(lead(-25.6, -1.8, 52, 18.4, 26), L.porch - 0.12, NEON.pink);
  lie(lead(-28, 1.4, 17.6, -3.4, 18), L.one - 0.34, NEON.blue);
  lie(lead(-24.6, -1.2, 17.6, -3.4, 18), L.one - 0.34, NEON.pink);
  yield 'neonopolis ceiling';
  // the bridge over the passage: a walk with a railing and the big board
  const [G, g] = side(S.UPPER[0], S.UPPER[0].findIndex(([u, v]) => u === -18 && v === S.PASSAGE.v1));
  box(k.plain, G, 0, g, L.one - 0.25, L.one + 0.1, 0, 1.3, CREAM);
  box(k.plain, G, 0, g, L.one - 0.6, L.one - 0.25, 0, 1.34, TEAL);
  railing(k, G, 0.1, g - 0.1, L.one + 0.1, 1.22);
  hangCell(k.art, k.art.cell(430, 112, A.board), G, g - 9, 6.3, 14, 3.6, 0.3);
  box(k.metal, G, g - 16.1, g - 1.9, 6.2, 10, 0, 0.27, 0x2a2a34);
  for (const u of [3.4, 9.6, 15.8]) hangCell(k.art, c.pink, G, u, 6.2, 5, 3.6, 0.05);
  yield 'neonopolis bridge';
  // the International Eatery round the inner corner: a violet band, awnings, the counter behind glass
  const e = S.GROUND[1];
  const i0 = e.findIndex(([u, v]) => u === 1.5 && v === 43.5);
  const kinds = [['TERIYAKI', '#2f62ae'], ['STROMBOLIS', '#2f8a4a'], ['SWEETS', '#5a3a8c'], ['GELATO', '#c8372e']] as const;
  for (const [j, [word, tone]] of kinds.entries()) {
    const [F, len] = side(e, i0 + j);
    box(k.plain, F, -0.1, len + 0.1, 4.5, 6.5, 0, 0.7, VIOLET);
    if (j) hangCell(k.art, k.art.cell(130, 120, A.front({ name: ' ', band: '#4a2f74', ink: '#ffffff', glow: '#ffe9a0', inside: 'counter' })), F, len / 2, 0.05, len - 0.5, 4.4, 0.08);
    else hangCell(k.art, k.art.cell(190, 120, A.front({ name: ' ', band: '#4a2f74', ink: '#ffffff', glow: '#ffe9a0', inside: 'counter' })), F, len / 2 - 1.4, 0.05, len - 3.2, 4.4, 0.08);
    const cloth = k.art.cell(100, 46, A.awning(word, tone));
    const [a, z] = [len / 2 - 1.9 - (j ? 0 : 1.4), len / 2 + 1.9 - (j ? 0 : 1.4)];
    k.art.quad(cloth, F.p(a, 4.45, 0.12), F.p(z, 4.45, 0.12), F.p(z, 3.35, 1.4), F.p(a, 3.35, 1.4));
    for (const u of [a, z]) k.metal.bar(F.p(u, 3.35, 1.4), F.p(u, 3.35, 0.1), 0.05, 0x30343a);
    if (!j) hangCell(k.art, k.art.cell(420, 62, A.eatery), F, len / 2 - 0.4, 4.85, 7.8, 1.25, 0.73);
    // little flags of everywhere
    for (let u = 0.5, n = 0; u < len; u += 0.85, n++) {
      k.metal.bar(F.p(u, 6.5, 0.6), F.p(u, 7.5, 1.1), 0.03, 0xe8e4da);
      const y = 7.45;
      k.plain.quad(F.p(u, y - 0.5, 1.07), F.p(u + 0.42, y - 0.56, 1.02), F.p(u + 0.42, y - 0.06, 1.05), F.p(u, y, 1.1), [0xd23a3a, 0x2f7a46, 0x2f55a8, 0xf0c23a, 0xf4f1ea][(n * 3 + j) % 5]);
      k.plain.quad(F.p(u + 0.42, y - 0.56, 1.02), F.p(u, y - 0.5, 1.07), F.p(u, y, 1.1), F.p(u + 0.42, y - 0.06, 1.05), [0xd23a3a, 0x2f7a46, 0x2f55a8, 0xf0c23a, 0xf4f1ea][(n * 3 + j) % 5]);
    }
  }
  yield 'neonopolis eatery';
  // tables under red umbrellas along the passage
  for (const [u, v] of [[-21.3, 32.6], [-21.6, 27.4], [-21.3, 22.2]] as const) {
    const F = M.at(u, v);
    const [x, z] = M.g(u, v);
    k.metal.post(x, z, 0.05, 0, 2.5, 0x3a3c42, 8);
    k.plain.post(x, z, 0.52, 0.7, 0.75, 0xd8d4ca, 16);
    k.metal.post(x, z, 0.3, 0, 0.05, 0x3a3c42, 14);
    for (let j = 0; j < 8; j++) {
      const [p, r] = [j, j + 1].map((n): S.P2 => [Math.cos((n * Math.PI) / 4) * 1.35, Math.sin((n * Math.PI) / 4) * 1.35]);
      k.plain.tri(F.p(0, 2.7, 0), F.p(r[0], 2.2, r[1]), F.p(p[0], 2.2, p[1]), j % 2 ? 0xb8202c : 0xc93038);
      k.plain.tri(F.p(0, 2.7, 0), F.p(p[0], 2.2, p[1]), F.p(r[0], 2.2, r[1]), 0x7c1820);
    }
    for (const s of [-1, 1]) {
      box(k.metal, F, -0.22, 0.22, 0.42, 0.47, s * 0.95 - 0.2, s * 0.95 + 0.2, 0x23262c);
      box(k.metal, F, -0.22, 0.22, 0.47, 0.9, s * 1.15 - 0.02, s * 1.15 + 0.02, 0x23262c);
      for (const d of [-0.19, 0.19]) for (const t of [-0.17, 0.17]) k.metal.bar(F.p(d, 0, s * 0.95 + t), F.p(d, 0.42, s * 0.95 + t), 0.035, 0x23262c);
      const [sx, sz] = F.g(0, s * 0.95);
      b.seat({ kind: 'chair', x: sx, y: 0, z: sz, h: 0.47, yaw: ME.yaw + (s > 0 ? Math.PI : 0) });
    }
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 0.75, false);
  }
  yield 'neonopolis tables';
}

// ---- the Denny's

function* dennys(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const ring = at(S.DENNYS);
  const loop = [...S.DENNYS, S.DENNYS[0]];
  const inner = S.DENNYS.map(([u, v]): S.P2 => {
    const [cu, cv] = [-46.4, 32.6];
    const d = Math.hypot(u - cu, v - cv);
    return [cu + ((u - cu) * (d - 0.45)) / d, cv + ((v - cv) * (d - 0.45)) / d];
  });
  // the diner: glass all round with its booths behind, a dark yellow wall over it
  const booths = k.art.cell(330, 118, A.diner);
  for (let i = 0; i < inner.length; i++) {
    const [F, len] = side(inner, i);
    const part = (i % 3) / 3;
    k.art.quad({ ...booths, u0: part, u1: part + 1 / 3 }, F.p(0, 4.5, 0), F.p(len, 4.5, 0), F.p(len, 0.1, 0), F.p(0, 0.1, 0));
    wall(k.plain, F, 0, 0, len, 0, 4.5, 9.4, 0xb98c06);
  }
  k.plain.flat(ring, 9.45, true, 0xcf9f08);
  solidRing(b, ring, 0, 9.4);
  yield 'dennys walls';
  // the basket: bands all round, and crossing bars where they part over the windows
  const line = paced(loop as P2[], 1.5);
  const bands = [0.3, 0.62, 0.94, 1.26, 1.62, 4.5, 4.9, 5.3, 5.72, 6.15, 6.58, 7.02, 7.46, 7.9, 8.35, 8.8, 9.25];
  const [DU, DV] = [S.DENNYS_DOOR.u, S.DENNYS_DOOR.v];
  const open = (p: P2, r: P2): boolean => Math.hypot((p[0] + r[0]) / 2 - DU, (p[1] + r[1]) / 2 - DV) < 1.9;
  for (let i = 1; i < line.length; i++) {
    const [p, r] = [line[i - 1] as P2, line[i] as P2];
    for (const [j, y] of bands.entries()) {
      if (y < 2 && open(p, r)) continue;
      const sway = (n: number): number => (j === 0 || j === 16 ? 0 : Math.sin(n * 0.55 + j * 0.9) * 0.1);
      k.plain.bar(M.p(p[0], y + sway(i - 1), p[1]), M.p(r[0], y + sway(i), r[1]), j === 16 || j === 0 ? 0.34 : 0.2, j % 2 ? YELLOW : 0xe0ae06);
    }
    for (const [y0, y1] of [[4.5, 6.1], [5.5, 7.4], ...(open(p, r) ? [] : [[0.3, 1.6]])]) {
      const flip = (i * 7 + Math.round(y0 * 3)) % 3 === 0;
      k.plain.bar(M.p(p[0], flip ? y1 : y0, p[1]), M.p(r[0], flip ? y0 : y1, r[1]), 0.07, 0xffd23a);
    }
    if (i % 12 === 0) yield 'dennys basket';
  }
  // the column that goes on up to the ceiling, the lozenge, the door
  const [x, z] = M.g(-46.4, 32.6);
  k.plain.post(x, z, 0.75, 9.4, L.porch, YELLOW, 18);
  const sign = k.art.cell(230, 138, lozenge);
  for (const [u, v, deg] of [[-43, 44.9, 82], [-37.2, 38.6, 8], [-55.9, 27, 172]] as const) {
    const F = outward(u, v, 0.3, deg);
    box(k.plain, F, -1.7, 1.7, 7.2, 8.6, -0.3, -0.02, 0xc8960a);
    hangCell(k.art, sign, F, 0, 6.6, 4.4, 2.64, 0.04);
  }
  const D = outward(DU, DV, 0.02, 0);
  box(k.metal, D, -1.5, 1.5, 0, 0.06, -0.4, 0.9, 0x4a4440);
  for (const s of [-1, 1]) {
    box(k.plain, D, s * 1.55 - 0.1, s * 1.55 + 0.1, 0, 3.2, -0.5, 0.16, YELLOW);
    sheetOf(k.metal, D, [s < 0 ? -1.42 : 0.04, 0.1, 0.02], [s < 0 ? -0.04 : 1.42, 0.1, 0.02], [s < 0 ? -0.04 : 1.42, 2.7, 0.02], [s < 0 ? -1.42 : 0.04, 2.7, 0.02], 0x5a4a34);
    k.metal.bar(D.p(s * 0.16, 0.8, 0.07), D.p(s * 0.16, 1.6, 0.07), 0.04, 0xe2e4e6);
  }
  box(k.lamp, D, -1.5, 1.5, 2.78, 3.2, -0.3, 0.18, 0xffe9a0);
  raised(k, D, words('OPEN 24 HOURS', BLOCK_FONT, 2.7, 0.28), 0, 2.98, 0.19, 0.03, 0xb01a20, 0x801014, k.plain);
  yield 'dennys door';
}

// ---- the grill

/** A ball of `n` by `2n` faces. */
function ball(f: Faces, x: number, y: number, z: number, r: number, c: (lat: number) => number, n = 8): void {
  const p = (i: number, j: number): P3 => {
    const [a, t] = [(i / n) * Math.PI - Math.PI / 2, (j / n) * Math.PI];
    return [x + Math.cos(a) * Math.cos(t) * r, y + Math.sin(a) * r, z + Math.cos(a) * Math.sin(t) * r];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < 2 * n; j++) f.quad(p(i, j + 1), p(i, j), p(i + 1, j), p(i + 1, j + 1), c(i), 0, 0, 0, 0);
}
const WIDE: Readonly<Record<string, number>> = { ' ': 0.6, i: 0.5, l: 0.5, r: 0.8, t: 0.7, H: 1.25, A: 1.25, G: 1.25, I: 0.55 };
/** Letters round a curved band, read from outside. */
function* curved(k: Kit, text: string, font: string, r: number, y: number, h: number, spread: number, face: number, edge: number): Generator<string> {
  const { u, v } = S.HEART;
  const w = [...text].map((ch) => WIDE[ch] ?? 1);
  const all = w.reduce((s, n) => s + n, 0);
  let t = 0;
  for (const [i, ch] of [...text].entries()) {
    const deg = 90 + spread - ((t + w[i] / 2) / all) * spread * 2;
    t += w[i];
    if (ch !== ' ') {
      const room = (((w[i] / all) * spread * 2 * Math.PI) / 180) * r * 0.8;
      raised(k, outward(u, v, r, deg), words(ch, font, room, h), 0, y, 0.02, 0.12, face, edge);
    }
    if (i % 5 === 4) yield 'grill letters';
  }
}
function* heart(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const { u, v, r } = S.HEART;
  const c = shared(k);
  // the galleries before the wall, and the wall itself
  const deckRing: S.P2[] = [[-2, 48.7], [-2, 43.8], [1.5, 43.5], [7.2, 42.5], [14, 42.7], S.RING[35], S.RING[36], S.RING[37]];
  for (const y of [L.one, L.two]) {
    k.plain.prism(at(deckRing), y - 0.3, y, CREAM, true);
    solidRing(b, at(deckRing), y - 0.3, y, false);
    for (const i of [35, 36]) {
      const [F, len] = side(S.RING, i);
      box(k.plain, F, 0, len, y - 0.75, y - 0.3, -0.25, 0.04, y === L.one ? RED : TEAL);
      railing(k, F, 0.05, len - 0.05, y, -0.08);
    }
    const [F, len] = side([S.RING[37], [-2, 48.7]], 0);
    railing(k, F, 0.05, len, y, -0.08);
  }
  const e = S.UPPER[1];
  const j = e.findIndex(([p, q]) => p === 14 && q === 42.7);
  for (const i of [j, j + 1]) {
    const [F, len] = side(e, i);
    for (const y of [L.one + 0.3, L.two + 0.5]) hangCell(k.art, y > 8 ? c.warm : c.pink, F, len / 2, y, len - 1, 3.6, 0.06);
  }
  const g = S.GROUND[1];
  const [D, d] = side(g, g.findIndex(([p, q]) => p === 14 && q === 42.7));
  hangCell(k.art, k.art.cell(300, 138, A.grill), D, d / 2, 0.03, d - 0.2, 4.7, 0.08);
  yield 'grill doors';
  // the two dark bands, bent round the same middle
  const bend = (f: Faces, rr: number, y0: number, y1: number, spread: number, tone: number): void => {
    const n = 14;
    const p = (i: number, q: number): S.P2 => {
      const a = ((90 + spread - (i / n) * spread * 2) * Math.PI) / 180;
      return [u + Math.cos(a) * q, v + Math.sin(a) * q];
    };
    for (let i = 0; i < n; i++) {
      const [a0, a1, b0, b1] = [p(i, rr), p(i + 1, rr), p(i, rr - 0.7), p(i + 1, rr - 0.7)];
      const at3 = (q: S.P2, y: number): P3 => M.p(q[0], y, q[1]);
      f.quad(at3(a0, y0), at3(a1, y0), at3(a1, y1), at3(a0, y1), tone, 0, 0, 0, 0);
      f.quad(at3(b1, y0), at3(b0, y0), at3(b0, y1), at3(b1, y1), tone, 0, 0, 0, 0);
      f.quad(at3(a0, y1), at3(a1, y1), at3(b1, y1), at3(b0, y1), tone, 0, 0, 0, 0);
      f.quad(at3(b0, y0), at3(b1, y0), at3(a1, y0), at3(a0, y0), tone, 0, 0, 0, 0);
    }
    for (const i of [0, n]) {
      const [a0, b0] = [p(i, rr), p(i, rr - 0.7)];
      for (const [s, t] of [[a0, b0], [b0, a0]]) f.quad(M.p(s[0], y0, s[1]), M.p(t[0], y0, t[1]), M.p(t[0], y1, t[1]), M.p(s[0], y1, s[1]), tone, 0, 0, 0, 0);
    }
  };
  bend(k.plain, r + 0.4, 4, 5.7, 72, 0x2a1416);
  bend(k.lamp, r + 0.46, 3.84, 3.98, 72, NEON.blue);
  bend(k.plain, r + 0.2, 10.9, 12.6, 78, 0x26141a);
  bend(k.lamp, r + 0.26, 12.62, 12.74, 78, NEON.red);
  yield* curved(k, 'OVER 350 LBS EATS FREE', BLOCK_FONT, r + 0.4, 4.85, 1.0, 69, 0xff3a2a, 0x8a1418);
  yield* curved(k, 'Heart Attack Grill', SLAB_FONT, r + 0.2, 11.75, 1.2, 75, 0xff4a30, 0x8a1418);
  // the torch between them, of gold hoops, with the moon on top and stars all round
  const hoops = [[5.9, 0.62], [6.8, 0.7], [7.7, 0.88], [8.6, 1.25], [9.5, 1.85], [10.3, 2.6], [10.85, 3.1]] as const;
  const on = (y: number, rr: number, a: number): P3 => M.p(u + Math.cos(a) * rr, y, v + 0.4 + Math.sin(a) * rr);
  for (const [i, [y, rr]] of hoops.entries()) for (let a = 0; a < 14; a++) (i % 2 ? k.lamp : k.metal).bar(on(y, rr, (a / 14) * 6.283), on(y, rr, ((a + 1) / 14) * 6.283), 0.08, i % 2 ? NEON.red : 0xc99a34);
  for (let a = 0; a < 12; a++) for (let i = 1; i < hoops.length; i++) k.metal.bar(on(hoops[i - 1][0], hoops[i - 1][1], (a / 12) * 6.283), on(hoops[i][0], hoops[i][1], (a / 12) * 6.283), 0.05, 0xd8a83a);
  yield 'grill torch';
  const [mx, mz] = M.g(u, v + 0.2);
  ball(k.lamp, mx, 13.5, mz, 1.75, (i) => (i > 5 ? 0xffffff : i > 3 ? 0xe9eef6 : 0xc9d2e4), 8);
  const star = Array.from({ length: 10 }, (_, i): P2 => [Math.sin((i * Math.PI) / 5) * (i % 2 ? 0.16 : 0.4), Math.cos((i * Math.PI) / 5) * (i % 2 ? 0.16 : 0.4)]);
  for (const [deg, rr, y] of [[150, 2.6, 13.6], [128, 2.9, 14.7], [108, 2.4, 15.5], [72, 2.4, 15.5], [52, 2.9, 14.7], [30, 2.6, 13.6], [135, 1.9, 8.9], [90, 1.6, 8.1], [48, 1.9, 8.9], [110, 1.3, 7], [66, 1.3, 6.6]] as const) {
    const F = outward(u, v + 0.4, rr, deg);
    plate(k.lamp, F, star.map(([p, q]): P2 => [p, y + q]), 0.08, 0xffc93a, 0.08, 0xb07a1a);
  }
  for (const du of [-2.9, 2.9]) {
    k.metal.bar(M.p(u + du, 5.7, v + 1.9), M.p(u + du * 0.96, 10.9, v + 1.5), 0.16, 0xe6e4de);
    const [px, pz] = M.g(u + du * 1.1, v + 1.7);
    k.metal.post(px, pz, 0.11, 0, 4.1, 0xe6e4de, 10);
    b.collider(px - 0.14, px + 0.14, pz - 0.14, pz + 0.14, 0, 4, true);
  }
  yield 'grill stars';
  // the last box of gowns, on a folding table, and the big scale
  const T = M.at(9.2, 43.9);
  box(k.plain, T, -1, 1, 0.72, 0.77, -0.35, 0.35, 0xd8d4ca);
  for (const p of [-0.9, 0.9]) for (const s of [-0.28, 0.28]) k.metal.bar(T.p(p, 0, s), T.p(p, 0.72, s), 0.04, 0x8d9298);
  box(k.plain, T, -0.8, -0.1, 0.77, 1.12, -0.25, 0.25, 0xb08a5a);
  for (const [i, p] of [0.1, 0.42, 0.74].entries()) box(k.plain, T, p, p + 0.26, 0.77, 0.86 + i * 0.03, -0.2, 0.2, 0x9ad0dc);
  solid(b, T, -1, 1, -0.35, 0.35, 0, 0.8, false);
  const C = M.at(3.2, 45.4);
  box(k.metal, C, -0.9, 0.9, 0, 0.16, -0.7, 0.7, 0x9aa0a6);
  box(k.metal, C, -0.12, 0.12, 0.16, 2.1, -0.85, -0.7, 0xb02a30);
  box(k.lamp, C, -0.5, 0.5, 2.1, 2.7, -0.86, -0.68, 0x3a0a0c);
  raised(k, C, words('11 LB', SLAB_FONT, 0.8, 0.34), 0, 2.4, -0.67, 0.02, 0xff4a30, 0x8a1418);
  solid(b, C, -0.9, 0.9, -0.7, 0.7, 0, 0.16, false);
  solid(b, C, -0.12, 0.12, -0.86, -0.7, 0, 2.7, false);
  yield 'grill souvenirs';
}

// ---- the round tower at the Boulevard

function* drum(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const c = shared(k);
  const e = S.GROUND[1];
  const first = e.findIndex(onDrum);
  const arc = e.filter(onDrum);
  // the ground floor: shutters between red posts; windows over it; a picture to every two faces of the curve
  for (let i = 0; i < arc.length - 1; i++) {
    const [F, len] = side(e, first + i);
    const half = (cell: Cell): Cell => ({ ...cell, u0: i % 2 ? 0 : 0.5, u1: i % 2 ? 0.5 : 1 });
    const put = (cell: Cell, y0: number, y1: number): void => k.art.quad(half(cell), F.p(0, y1, 0.05), F.p(len, y1, 0.05), F.p(len, y0, 0.05), F.p(0, y0, 0.05));
    put([c.lease, c.meow, c.axes][(i >> 1) % 3], 0.05, 4.2);
    put(c.warm, 6, 9.4);
    put(c.pink, 11.4, 14.4);
    if (i % 2 === 0) box(k.plain, F, len - 0.3, len + 0.3, 0, 4.4, 0, 0.4, RED);
  }
  yield 'tower curve';
  const edge = S.RING.slice(21, 36);
  const floor: S.P2[] = [...edge, [14, 42.7], ...[...arc].reverse(), [S.LINE.east, 34.2]];
  for (const [y, h, tones] of [[4.5, 1.7, [RED, 0xf2efe8, CREAM]], [9.7, 1.5, [CREAM, 0xf2efe8, TEAL]], [14.6, 1.4, [CREAM, 0xc98a92, CREAM]]] as const) {
    for (let i = 21; i < 35; i++) {
      const [F, len] = side(S.RING, i);
      for (const [j, tone] of tones.entries()) box(k.plain, F, -0.03, len + 0.03, y + (h * j) / 3, y + (h * (j + 1)) / 3, -0.3, j === 1 ? 0.1 : 0.03, tone);
      if (y < 12) railing(k, F, 0, len, y + h, -0.12);
    }
    k.plain.flat(at(floor), y, false, 0xd2b48a);
    if (y < 12) k.plain.flat(at(floor), y + 0.8, true, 0xb9b2a6);
    solidRing(b, at(floor), y, y + 0.8, false);
    yield 'tower band';
  }
  // the neon round it, and the rings on top
  for (const [y, tone] of [[6.32, NEON.aqua], [11.32, NEON.pink]] as const) for (let i = 21; i < 35; i++) {
    const [F, len] = side(S.RING, i);
    tube(k, F, [[0, y, 0.1], [len, y, 0.1]], tone, 0.1);
  }
  const disc = (r: number): S.P2[] => Array.from({ length: 28 }, (_, i) => [27 + Math.cos((i / 28) * 6.283) * r, 41.2 + Math.sin((i / 28) * 6.283) * r] as const);
  for (const [i, r] of [12.4, 11.1, 9.8].entries()) {
    k.plain.prism(at(disc(r)), L.top + i * 0.85 - (i ? 0 : 0.9), L.top + 0.7 + i * 0.85, i % 2 ? PEACH : CREAM);
    k.plain.prism(at(disc(r + 0.12)), L.top + 0.7 + i * 0.85, L.top + 0.85 + i * 0.85, VIOLET, true);
  }
  solidRing(b, at(disc(12.4)), L.roof, L.top + 2.5);
  yield 'tower rings';
}

// ---- the courtyard

/** The courtyard's outline moved `d` metres in. */
function inward(d: number): S.P2[] {
  const r = S.COURT;
  const n = r.length;
  const out = (i: number): S.P2 => {
    const [a, c] = [r[(i + 1) % n], r[i % n]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
  };
  return r.map((p, i): S.P2 => {
    const [m, q] = [out(i + n - 1), out(i)];
    const t = d / (1 + m[0] * q[0] + m[1] * q[1]);
    return [p[0] + (m[0] + q[0]) * t, p[1] + (m[1] + q[1]) * t];
  });
}
/** The galleries' pieces: [wall side from, to, edge side to, from]. The stair leaves its gap in the lower one. */
export function gallery(low: boolean): S.P2[][] {
  const [wallLine, edge] = [S.COURT, inward(S.GALLERY)];
  const n = wallLine.length;
  const mix = (p: S.P2, q: S.P2, t: number): S.P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const pieces: S.P2[][] = [];
  for (let i = 0; i < n; i++) {
    const [p, q, e0, e1] = [wallLine[i], wallLine[(i + 1) % n], edge[i], edge[(i + 1) % n]];
    if (i || !low) {
      pieces.push([p, q, e1, e0]);
      continue;
    }
    // the long east wall runs from the south (27.8) to the north (-24.5)
    const cut = (line: readonly [S.P2, S.P2], v: number): S.P2 => mix(line[0], line[1], (v - line[0][1]) / (line[1][1] - line[0][1]));
    const foot = S.STAIR.v + S.STAIR.n * S.STAIR.run + 0.6;
    pieces.push([p, cut([p, q], foot), cut([e0, e1], foot), e0], [cut([p, q], S.STAIR.v), q, e1, cut([e0, e1], S.STAIR.v)]);
  }
  return pieces;
}

function* court(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const c = shared(k);
  for (const y of [L.one, L.two]) {
    for (const piece of gallery(y === L.one)) {
      k.plain.prism(at(piece), y - 0.28, y, 0xd9c9a4, true);
      if (y === L.one) solidRing(b, at(piece), y - 0.28, y, false);
      const [F, len] = side([piece[3], piece[2]], 0);
      box(k.plain, F, 0, len, y - 0.62, y + 0.02, -0.06, 0.06, y === L.one ? TEAL : 0xc98a92);
      railing(k, F, 0, len, y, -0.02);
      if (y === L.one) snug(b, F, 0, len, -0.1, 0.06, y, y + 1.02, 0.25);
    }
    yield 'court gallery';
  }
  // (the short end of the southern stretch, at the stair's foot)
  {
    const [p] = gallery(true);
    const [F, len] = side([p[2], p[1]], 0);
    railing(k, F, 0, len, L.one, 0.02);
    snug(b, F, 0, len, -0.06, 0.06, L.one, L.one + 1.02, 0.25);
  }
  // the stair
  const F = M.at(S.STAIR.u, 0);
  const { half, v, n, rise, run } = S.STAIR;
  const flight = { u0: -half, u1: half, v, n, rise, run, c: 0xc9c2b4 };
  const foot = steps(b, k.plain, F, flight);
  snug(b, F, -half - 0.1, half + 0.1, v - 1, v, L.one - 0.28, L.one, 0.15); // (no crack between the top step and the gallery)
  for (const s of [-1, 1]) {
    const [near, far]: P3[] = [[s * half, L.one, v], [s * half, 0, foot]];
    const [p, q] = s > 0 ? [far, near] : [near, far];
    k.plain.fan([F.p(p[0], 0, p[2]), F.p(q[0], 0, q[2]), F.p(q[0], q[1], q[2]), F.p(p[0], p[1], p[2])], [[0, 0], [1, 0], [1, 1], [0, 1]], 0xb8a07c);
    k.metal.bar(F.p(s * (half + 0.03), L.one - 0.1, v), F.p(s * (half + 0.03), 0.1, foot), 0.3, TEAL);
    rail(k.metal, F, s * (half - 0.05), flight, TEAL);
  }
  yield 'court stair';
  // the walls: shops below, shops along the gallery, the diamonds and squiggles of neon on top
  for (let i = 0; i < S.COURT.length; i++) {
    const [W, len] = side(S.COURT, i);
    const m = Math.max(1, Math.round(len / 7));
    for (let j = 0; j < m; j++) {
      const w = len / m;
      hangCell(k.art, (i + j) % 2 ? c.pink : c.warm, W, (j + 0.5) * w, L.one + 0.12, w - 0.7, 3.7, 0.06);
      hangCell(k.art, c.tiles, W, (j + 0.5) * w, L.two + 0.9, w - 0.25, 4.5, 0.05);
      if ((i + j) % 2 === 0 && w > 4.5) tube(k, W, wavy(w * j + 0.8, w * (j + 1) - 0.8, 13.6, 0.5, 1, 0.24, 14), [NEON.red, NEON.yellow, NEON.pink, NEON.green][(i + j) % 4], 0.12);
      else if (w > 4.5) for (let a = 0; a < 6; a++) k.lamp.bar(W.p((j + 0.5) * w, 13.6, 0.24), W.p((j + 0.5) * w + Math.cos(a * 1.047) * 1.2, 13.6 + Math.sin(a * 1.047) * 1.2, 0.3), 0.1, i % 2 ? NEON.green : NEON.aqua);
    }
    box(k.plain, W, 0, len, L.roof - 0.4, L.top, -0.3, 0.1, 0xc98a92);
    if (i % 3 === 2) yield 'court walls';
  }
  const below = (i: number, list: readonly Cell[]): void => {
    const [W, len] = side(S.COURT, i);
    const m = Math.max(1, Math.round(len / 6.4));
    for (let j = 0; j < m; j++) hangCell(k.art, list[(i + j) % list.length], W, ((j + 0.5) * len) / m, 0.05, len / m - 0.6, 4.4, 0.08);
  };
  for (const i of [1, 2, 3, 5, 11, 12, 13, 14]) below(i, [c.lease, c.warm, c.meow, c.axes]);
  yield 'court shops';
  const shopfront = (W: Frame, u: number, y: number, w: number, h: number, look: Paint, px: number): void => hangCell(k.art, k.art.cell(px, (px * h) / w, look), W, u, y, w, h, 0.1);
  const [K, kl] = side(S.COURT, 4);
  shopfront(K, kl / 2, 0.03, kl - 0.3, 4.5, A.front({ name: 'CAT’S MEOW', sub: 'KARAOKE  •  NO TALENT REQUIRED', band: '#4a1a6a', ink: '#ffd8f4', glow: '#ff7ae0', inside: 'bar' }), 290);
  hangCell(k.art, k.art.cell(150, 150, A.singer), K, kl / 2, 5.5, 3.4, 3.4, S.GALLERY + 0.12);
  const [Y, yl] = side(S.COURT, 6);
  shopfront(Y, yl / 2, 0.03, yl - 0.3, 4.5, A.front({ name: 'THE TOY SHACK', sub: 'VINTAGE TOYS  •  LITTLE CARS', band: '#c8322a', ink: '#fff2c0', glow: '#ffe88a', frame: '#2f55a8', inside: 'toys' }), 270);
  const [R, rl] = side(S.COURT, 0);
  const onEast = (vv: number): number => rl - (27.8 - vv);
  shopfront(R, onEast(S.DOORS.axes.v), 0.03, 9, 4.5, A.front({ name: 'AXEHOLE', sub: 'AXE THROWING  •  CLOSED SHOES ONLY', band: '#22262c', ink: '#ff9a3a', glow: '#ff9a3a', inside: 'lanes' }), 320);
  shopfront(R, onEast(S.DOORS.nerd.v), L.one + 0.02, 9, 4.5, A.front({ name: 'THE NERD', sub: 'BAR  •  COMICS  •  BOWLING', band: '#1d4a2a', ink: '#8aff9a', glow: '#8aff9a', inside: 'bar' }), 300);
  for (const vv of [24.4, 0.4, -5, -18.6]) hangCell(k.art, [c.lease, c.meow, c.warm, c.axes][Math.abs(Math.round(vv)) % 4], R, onEast(vv) - (vv === 24.4 ? -1 : 0), 0.05, 4.4, 4.4, 0.08);
  yield 'court names';
}

function* tower(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const { u, v, r, top } = S.TOWER;
  const pane = k.art.cell(120, 210, A.glass);
  const N = 10;
  const half = r * Math.tan(Math.PI / N);
  for (let i = 0; i < N; i++) {
    const F = outward(u, v, r, 90 + (i * 360) / N);
    for (const [y0, y1] of [[0.4, 5], [5.8, 10.1], [10.9, 15.7], [16.7, 21.4]]) hangCell(k.art, pane, F, 0, y0, half * 2, y1 - y0, 0);
    for (const [y0, y1] of [[0, 0.4], [5, 5.8], [10.1, 10.9], [15.7, 16.7], [21.4, 23]]) box(k.plain, F, -half - 0.02, half + 0.02, y0, y1, -0.3, 0.12, 0xb98088);
    const G = outward(u, v, r + 0.12, 72 + (i * 360) / N);
    box(k.plain, G, -0.34, 0.34, 0, 23.3, -0.4, 0.34, 0xb5ab9d);
    box(k.metal, F, -half - 0.1, half + 0.1, 23, 23.6, -0.4, 0.42, 0xc99aa0);
  }
  const lid = Array.from({ length: N }, (_, i): S.P2 => [u + Math.cos(((i + 0.5) / N) * 6.283) * (r + 0.4), v + Math.sin(((i + 0.5) / N) * 6.283) * (r + 0.4)]);
  k.plain.flat(at(lid), 23.4, true, 0xa9a297);
  solidRing(b, at(lid), 0, top - 0.5);
  yield 'signs tower';
  // the old signs, each on two arms
  const signs: readonly (readonly [Paint, number, number, number, number, number])[] = [
    [A.strand, 128, 6.6, 2.3, 8.4, 92], [A.bowl, 84, 10.6, 3.4, 3.7, 140], [A.motel, 134, 16.2, 4.4, 4, 160], [A.chef, 82, 16.4, 3, 4.2, 116], [A.dance, 34, 9.8, 2.5, 5, 92],
    [A.cocktail, 38, 16.4, 2.3, 3.6, 88], [A.shoes, 84, 6.4, 3, 2.3, 120], [A.supper, 34, 6, 3.4, 2, 130], [A.liquor, 178, 11.4, 3.2, 2.4, 124], [A.car, 180, 16.6, 4.4, 2.3, 170],
  ];
  for (const [look, deg, y, w, h, px] of signs) {
    const F = outward(u, v, r + 0.95, deg);
    hangCell(k.art, k.art.cell(px, (px * h) / w, look), F, 0, y, w, h, 0);
    for (const t of [0.25, 0.75]) k.metal.bar(F.p(0, y + h * t, -0.04), F.p(0, y + h * t, -1), 0.08, 0x3a3c44);
  }
  yield 'signs';
  // the stage under its truss
  const Q = M.at(S.STAGE.u, S.STAGE.v);
  const [w, d, h] = [S.STAGE.w / 2, S.STAGE.d / 2, S.STAGE.h];
  box(k.plain, Q, -w, w, 0, h, -d, d, 0x2c2a30);
  box(k.metal, Q, -w - 0.04, w + 0.04, h - 0.1, h, -d - 0.04, d + 0.04, 0x8d9298);
  solid(b, Q, -w, w, -d, d, 0, h, false);
  box(k.plain, Q, w, w + 0.7, 0, h / 2, -0.8, 0.8, 0x3a3840);
  solid(b, Q, w, w + 0.7, -0.8, 0.8, 0, h / 2, false);
  for (const a of [-w - 0.25, w + 0.25]) for (const t of [-d, d]) {
    for (const [p, q] of [[-0.14, -0.14], [0.14, -0.14], [0.14, 0.14], [-0.14, 0.14]]) k.metal.bar(Q.p(a + p, 0, t + q), Q.p(a + p, 4.7, t + q), 0.05, 0xc4c8cc);
    for (let y = 0.3, i = 0; y < 4.5; y += 0.55, i++) k.metal.bar(Q.p(a + (i % 2 ? 0.14 : -0.14), y, t + 0.14), Q.p(a + (i % 2 ? -0.14 : 0.14), y + 0.55, t + 0.14), 0.03, 0xb4b8bc);
    const [px, pz] = Q.g(a, t);
    b.collider(px - 0.18, px + 0.18, pz - 0.18, pz + 0.18, 0, 4.7, true);
  }
  for (const t of [-d, d]) for (const y of [4.45, 4.75]) k.metal.bar(Q.p(-w - 0.3, y, t), Q.p(w + 0.3, y, t), 0.06, 0xc4c8cc);
  for (const s of [-1, 1]) {
    sheetOf(k.plain, Q, [-w - 0.5, 4.8, s * (d + 0.3)], [w + 0.5, 4.8, s * (d + 0.3)], [w + 0.5, 5.7, 0], [-w - 0.5, 5.7, 0], 0xf0ece2);
    sheetOf(k.plain, Q, [w + 0.5, 4.78, s * (d + 0.3)], [-w - 0.5, 4.78, s * (d + 0.3)], [-w - 0.5, 5.68, 0], [w + 0.5, 5.68, 0], 0xd9d4c8);
  }
  const banner = k.art.cell(360, 44, A.truss);
  hangCell(k.art, banner, Q, 0, 3.75, 6.6, 0.8, d + 0.12);
  hangCell(k.art, banner, Q.at(0, d + 0.06, Math.PI), 0, 3.75, 6.6, 0.8, 0);
  for (const a of [-2.7, -0.9, 0.9, 2.7]) k.lamp.box(...Q.p(a, 4.25, d - 0.3), 0.26, 0.3, 0.26, ME.yaw, [NEON.pink, NEON.aqua, NEON.yellow, NEON.pink][Math.round((a + 2.7) / 1.8)]);
  for (const a of [-w + 0.5, w - 0.5]) {
    box(k.plain, Q, a - 0.4, a + 0.4, h, h + 1.5, d - 1, d - 0.4, 0x17171b);
    solid(b, Q, a - 0.4, a + 0.4, d - 1, d - 0.4, h, h + 1.5, false);
  }
  k.metal.bar(Q.p(0, h, d - 0.7), Q.p(0, h + 1.35, d - 0.7), 0.04, 0xc4c8cc);
  k.plain.post(...Q.g(0, d - 0.7), 0.05, h + 1.32, h + 1.46, 0x1a1a1e, 8);
  yield 'court stage';
}

// ---- roofs, floors, people

function* above(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  for (const body of S.UPPER) {
    k.plain.flat(at(body), L.one - 0.2, false, 0xd6b88e);
    k.plain.flat(at(body), L.roof, true, 0xbdb6aa);
    solidRing(b, at(body), L.one - 0.2, L.roof);
    yield 'neonopolis roof';
  }
  for (const body of S.GROUND) solidRing(b, at(body), 0, L.one - 0.2);
  k.plain.flat(at(S.PORCH), L.roof, true, 0xbdb6aa);
  solidRing(b, at(S.PORCH), L.porch, L.roof);
  yield 'neonopolis solid';
  const cap = (F: Frame, len: number): void => box(k.plain, F, -0.02, len + 0.02, L.roof, L.top, -0.35, 0.05, CREAM);
  for (let i = 0; i < S.RING.length; i++) if (i < 35 || i > 37) {
    const [F, len] = side(S.RING, i);
    cap(F, i === 38 ? len - 6.1 : len);
  }
  const e = S.UPPER[1];
  const j = e.findIndex(([p, q]) => p === 14 && q === 42.7);
  for (const i of [j, j + 1, j + 2]) cap(...side(e, i));
  yield 'neonopolis caps';
  for (const [u, v, w, d] of [[-46, -8, 5, 3], [-46, -30, 5, 3], [-34, -52, 6, 3.4], [-12, -52, 6, 3.4], [12, -54, 6, 3.4], [25, -30, 4, 5], [25, -8, 4, 5], [25, 12, 4, 5], [-40, 8, 4, 3]] as const) {
    const F = M.at(u, v);
    box(k.plain, F, -w / 2, w / 2, L.roof, L.roof + 1.9, -d / 2, d / 2, 0xaeb2b4);
    for (const s of [-0.25, 0.25]) k.metal.post(...F.g(w * s, 0), 0.8, L.roof + 1.9, L.roof + 2.2, 0x5c6166, 14);
    solid(b, F, -w / 2, w / 2, -d / 2, d / 2, L.roof, L.roof + 2.1, false);
  }
  yield 'neonopolis machines';
}

function* life(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const { x: X, z: Z } = ME.origin;
  const world = (u: number, v: number): [number, number] => {
    const [x, z] = M.g(u, v);
    return [X + x, Z + z];
  };
  plazaFloors(b, [S.RING.map(([u, v]) => world(u, v))], { base: '#a7a39b', joint: '#837f78', along: [Math.cos(ME.yaw), -Math.sin(ME.yaw)], slabs: 4, metres: 6, pattern: 'grid' }, FLOOR_Y);
  yield 'neonopolis paving';
  // the arrow to the cars, over 4th Street's sidewalk
  const P = M.at(-60.2, 6, -Math.PI / 2);
  box(k.plain, P, -0.12, 0.12, 5.9, 11.2, 0.05, 1.7, 0x1f6f7c);
  const arrow = k.art.cell(100, 330, A.parking);
  for (const s of [-1, 1]) hangCell(k.art, arrow, P.at(s * 0.14, 0.9, (s * Math.PI) / 2), 0, 5.4, 1.75, 5.9, 0.01);
  for (const d of Object.values(S.DOORS)) {
    const [x, z] = M.g(d.u, d.v);
    b.shopSpots.push({ kind: 'store', position: b.toWorld(x, d.y, z), radius: 2.4, label: d.label, hint: d.hint, catalog: d.catalog });
  }
  for (const [tone, power, reach, u, y, v] of [[0xffd08a, 40, 28, -30, 10.6, 40], [0xff8ad8, 22, 17, -26, 4.4, 8], [0xc89aff, 34, 27, -7, 9, 6], [0xff5a48, 24, 15, 5.4, 6.4, 52], [0xffcf4a, 16, 13, -43, 6, 48]] as const) b.light(tone, power, reach, ...M.p(u, y, v), 0.05);
  const ways: readonly (readonly S.P2[])[] = [
    [[-31, 53], [-30, 38], [-28, 22], [-27, 4], [-14, 4], [-6, 14]], [[-6, 16], [-18, 2], [-25.4, 8], [-25.6, 30], [-26, 46], [-20, 56]], [[-34, 50], [-34.6, 40], [-33, 28], [-31, 20]],
    [[-15, 50], [-6, 48.6], [6, 53], [16, 54], [24, 57]], [[24, 58.4], [10, 55.2], [-8, 55], [-30, 57]], [[3, 6], [-2, 0], [-10, -2], [-14, -12], [-12, -19]], [[-9, 14], [0, 20], [4, 14], [3, -2]],
    [[-15.4, -16], [-16.6, -6], [-14, 6], [-6, 8]],
  ];
  const carry = ['bag', 'none', 'yard-drink', 'camera', 'none', 'yard-drink', 'bag', 'none'] as const;
  for (const [i, pts] of ways.entries()) b.crowd.tourists.push({ pts: pts.map(([u, v]) => world(u, v)), prop: carry[i], y: FLOOR_Y });
  // somebody sings, somebody sells gowns
  const [a, c] = [world(S.STAGE.u, S.STAGE.v + S.STAGE.d / 2 - 1.15), world(9.2, 43.3)];
  b.crowd.tourists.push({ pts: [a, [a[0] + 0.02, a[1] + 0.05]], prop: 'none', y: S.STAGE.h }, { pts: [c, [c[0] - 0.02, c[1] + 0.05]], prop: 'none', y: FLOOR_Y });
  yield 'neonopolis people';
  clad(b, stucco(b), 'stucco', 0xffd6a0, 0.24);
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
    seenFrom: 500,
    paving: null,
    estimate: { vertices: 90000, geometryMB: 6, canvasMB: 26 },
    pieces: [walls, porch, dennys, heart, drum, court, tower, above, life],
  });
}
