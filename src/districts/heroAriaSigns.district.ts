// ARIA's screen tower on the Boulevard and its gantry over Frank Sinatra Drive, a district each, after photographs. Numbers: ariaSignsPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { GANTRY, SCRIPT, TOWER } from './ariaSignsPlan.ts';
import { SANS_FONT, words } from './boneyardKit.ts';
import { raised } from './civicKit.ts';
import { Frame, Kit, box, solid } from './heroChapelKit.ts';
import type { Faces, P2 } from './heroFaces.ts';
import { SERIF, show } from './ledArt.ts';
import { led } from './ledBoards.ts';
import type { LedPage } from './ledBoards.ts';
import { clearing } from './laneClear.ts';
import { raiseDistrict } from './rowKit.ts';

const PANEL = 0x23282d;
const EDGE = 0x3a4148;

/** A smooth line through the points of a stroke. */
function smooth(line: readonly P2[], steps = 5): P2[] {
  const out: P2[] = [];
  for (let i = 1; i < line.length; i++) {
    const [a, b, c, d] = [line[Math.max(0, i - 2)], line[i - 1], line[i], line[Math.min(line.length - 1, i + 1)]];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const at = (n: 0 | 1): number => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3);
      out.push([at(0), at(1)]);
    }
  }
  return [...out, line[line.length - 1]];
}

/** The name in thick tubes, `w` wide, its middle at (u, y) on a face. */
function script(f: Faces, F: Frame, u: number, y: number, v: number, w: number, thick: number, c: number): void {
  const s = w / 101;
  for (const [n, stroke] of SCRIPT.entries()) {
    const line = smooth(stroke);
    // (each stroke a hair further out than the last: they cross)
    const at = ([a, d]: P2): readonly [number, number, number] => F.p(u + (a - 50.5) * s, y + (25.5 - d) * s, v + thick * 0.2 + n * 0.012);
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const [ex, ey] = [((q[0] - p[0]) / l) * thick * 0.3 / s, ((q[1] - p[1]) / l) * thick * 0.3 / s]; // the pieces overlap at the bends
      f.bar(at([p[0] - ex, p[1] - ey]), at([q[0] + ex, q[1] + ey]), thick, c);
    }
  }
}

const PAGES: readonly LedPage[] = [
  show({ bg: ['#0a2a4a', '#1a7a86', '#0a2030'], art: 'pool', ink: '#c8f4ff', head: ['POOL', 'SEASON'], sub: 'FOUR POOLS, ONE GARDEN', move: 'water', change: 'push' }),
  show({ bg: ['#2a0a4a', '#8a1a7a', '#1a0626'], art: 'ball', ink: '#ffb0f0', head: ['JEWEL'], sub: 'NIGHTCLUB', move: 'sparkle', change: 'iris' }),
  show({ bg: ['#3a1406', '#a8541a', '#1e0a04'], art: 'plate', ink: '#ffdca0', head: ['DINNER', 'IS SERVED'], font: SERIF, sub: 'SIXTEEN KITCHENS', move: 'flow', change: 'fade' }),
  show({ bg: ['#0a3a2a', '#0f6a48', '#04180f'], art: 'cards', ink: '#ffffff', head: ['PLAY', 'ALL NIGHT'], sub: 'OPEN 24 HOURS', move: 'drift', change: 'blinds' }),
];

function* tower(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const T = TOWER;
  const N = new Frame(T.at[0] - T.origin.x, T.at[1] - T.origin.z, T.yaw);
  const [h, d] = [T.half, T.deep];
  for (const s of [-1, 1]) {
    const [u0, u1] = s < 0 ? [-h, -h + T.leg] : [h - T.leg, h];
    box(k.plain, N, u0, u1, 0, T.screen[0], -d, d, PANEL);
    box(k.plain, N, u0 - 0.3, u1 + 0.3, 0, 0.5, -d - 0.3, d + 0.3, 0x6c6a66);
    solid(b, N, u0 - 0.3, u1 + 0.3, -d - 0.3, d + 0.3, 0, T.screen[0]);
  }
  box(k.plain, N, -h + T.leg, h - T.leg, T.beam[0], T.beam[1], -d * 0.8, d * 0.8, 0x1b1f23);
  box(k.plain, N, -h, h, T.screen[0], T.top, -d, d, PANEL);
  // the seams between its plates, the cap that leans to one side
  for (let y = T.screen[1] + 2.4; y < T.top; y += 2.7) for (const v of [-d, d]) box(k.plain, N, -h, h, y, y + 0.05, v - 0.02, v + 0.02, 0x15181b, false);
  for (const u of [-h, h]) box(k.plain, N, u - 0.12, u + 0.12, T.screen[0], T.top + 0.2, -d - 0.12, d + 0.12, EDGE);
  box(k.plain, N, -h, h, T.top, T.top + 0.35, -d - 0.1, d + 0.1, EDGE);
  solid(b, N, -h, h, -d, d, T.beam[0], T.top);
  yield 'aria tower';
  const [y0, y1] = T.screen;
  const board = led(b, { w: h * 2 - 0.9, h: y1 - y0 - 0.6, px: 11, hold: 8, pages: PAGES });
  for (const back of [false, true]) {
    const F = back ? N.turn(0, 0, 2) : N;
    const [x, z] = F.g(0, d + 0.06);
    board.face(x, (y0 + y1) / 2, z, F.yaw);
    script(k.lamp, F, 0, (y1 + T.top) / 2 + 0.2, d, 15.4, 0.8, 0xf2f5f8);
    script(k.lamp, F, 0, (T.beam[0] + T.beam[1]) / 2, d * 0.8, 6, 0.32, 0xf2f5f8);
  }
  yield 'aria tower screens';
  yield* k.finish();
}

function* gantry(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const { board: B, screen: S, columns, r, origin } = GANTRY;
  const G = new Frame((columns[0][0] + columns[1][0]) / 2 - origin.x, columns[0][1] - origin.z, 0);
  for (const [x, z] of columns) {
    const [cx, cz] = [x - origin.x, z - origin.z];
    k.metal.post(cx, cz, r, 0, B.y1 - 1, 0x9a9da0, 18);
    k.plain.post(cx, cz, r + 0.5, 0, 0.9, 0xb9b4aa, 18, r + 0.35);
    b.collider(cx - r, cx + r, cz - r, cz + r, 0, B.y1, true);
  }
  // two boards back to back, the truss between them open at the sides and the top
  for (const s of [-1, 1]) box(k.plain, G, -B.half, B.half, B.y0, B.y1, s > 0 ? B.deep - 0.3 : -B.deep, s > 0 ? B.deep : -B.deep + 0.3, PANEL);
  for (const u of [-B.half + 0.2, B.half - 0.2]) for (let y = B.y0; y < B.y1 - 2; y += 4) {
    const [lo, hi] = [B.deep - 0.4, 0.4 - B.deep];
    k.metal.bar(G.p(u, y, lo), G.p(u, y, hi), 0.14, 0xb0b4b8);
    k.metal.bar(G.p(u, y, lo), G.p(u, y + 4, hi), 0.12, 0xb0b4b8);
  }
  for (let i = 0; i < 8; i++) {
    const [p, q] = [-B.half + 0.2 + (i * (B.half * 2 - 0.4)) / 8, -B.half + 0.2 + ((i + 1) * (B.half * 2 - 0.4)) / 8];
    k.metal.bar(G.p(p, B.y1 - 0.1, i % 2 ? B.deep - 0.4 : 0.4 - B.deep), G.p(q, B.y1 - 0.1, i % 2 ? 0.4 - B.deep : B.deep - 0.4), 0.14, 0xb0b4b8);
  }
  k.metal.bar(G.p(-B.half + 1.4, B.y0 - 0.5, 0), G.p(B.half - 1.4, B.y0 - 0.5, 0), 0.9, 0x9a9da0);
  solid(b, G, -B.half, B.half, -B.deep, B.deep, B.y0 - 1, B.y1);
  yield 'aria gantry';
  const screen = led(b, { w: S.w, h: S.y1 - S.y0, px: 14, hold: 8, pages: PAGES });
  const line = words('RESORT & CASINO', SANS_FONT, 12.4, 1.35);
  for (const back of [false, true]) {
    const F = back ? G.turn(0, 0, 2) : G;
    const [x, z] = F.g(S.u, B.deep + 0.06);
    screen.face(x, (S.y0 + S.y1) / 2, z, F.yaw);
    script(k.lamp, F, S.u - 1.6, 43.6, B.deep, 13.4, 0.72, 0xf6f8fa);
    raised(k, F, line, S.u - 1.6, 38, B.deep, 0.14, 0xf6f8fa, 0xb8bec4);
  }
  yield 'aria gantry screens';
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const tidy = await clearing(registry);
  const ids: string[] = [];
  for (const [t, zone, seenFrom, piece] of [[TOWER, 'Las Vegas Strip', 1500, tower], [GANTRY, 'Las Vegas Strip', 900, gantry]] as const) {
    ids.push(...await raiseDistrict(tidy, { id: t.id, zone, origin: t.origin, site: t.site, seenFrom, paving: null, estimate: { vertices: 14000, geometryMB: 0.8, canvasMB: 16 }, pieces: [piece] }));
  }
  return ids;
}
