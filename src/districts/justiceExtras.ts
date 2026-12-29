// What only the Regional Justice Center and the Marriage License Bureau have: the white roof that flies over the corner, its red posts, the glass hall, the steps,
// four flags and the golden wall with its name; the round roofs, the eaves of slats and the red lights of the tower; the white glass box on the bureau's corner.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { raised, snug, flagpole } from './civicKit.ts';
import { words } from './boneyardKit.ts';
import { Frame, box, hangCell, sheetOf, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import type { P2, P3 } from './heroFaces.ts';
import type { InnExtra } from './innKit.ts';
import type { Inn } from './innPlan.ts';
import { BENT, BUREAU, EAVES, HALL, JE, JN, LANDING, NORTH_WING, ROOF, SOUTH_WING, STOREY, TOWER, TOWER_END } from './justicePlan.ts';
import type { Front } from './motelTownPlan.ts';
import { fill } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

const framed = (q: Front, m: Inn): Frame => { const [x, z] = q.at(0, 0); return new Frame(x - m.at.x, z - m.at.z, q.yaw); };
const [WHITE, METAL, RED, GOLD, STEP] = [0xeeeeea, 0xb4b9bb, 0x9a5648, 0xc79c4e, 0xb3b2ad];

/** A round roof over v0 to v1, its line across them, from `from(v)` to `to(v)` along the front, with the walls under its two ends. */
function vault(k: Kit, F: Frame, v0: number, v1: number, y: number, rise: number, from: (v: number) => number, to: (v: number) => number, c: number, wall: number): void {
  const n = 12;
  const at = (i: number): [number, number] => { const t = i / n; return [v1 + (v0 - v1) * t, y + rise * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2 * 0.94))]; };
  for (let i = 0; i < n; i++) {
    const [[a, ya], [d, yd]] = [at(i), at(i + 1)];
    const [l0, l1, r0, r1] = [from(a), from(d), to(a), to(d)];
    sheetOf(k.plain, F, [l0 - 0.5, ya, a], [r0 + 0.5, ya, a], [r1 + 0.5, yd, d], [l1 - 0.5, yd, d], c);
    sheetOf(k.plain, F, [l1 - 0.5, yd - 0.3, d], [r1 + 0.5, yd - 0.3, d], [r0 + 0.5, ya - 0.3, a], [l0 - 0.5, ya - 0.3, a], c);
    sheetOf(k.plain, F, [l1 - 0.5, yd - 0.3, d], [l0 - 0.5, ya - 0.3, a], [l0 - 0.5, ya, a], [l1 - 0.5, yd, d], c);
    sheetOf(k.plain, F, [r0 + 0.5, ya - 0.3, a], [r1 + 0.5, yd - 0.3, d], [r1 + 0.5, yd, d], [r0 + 0.5, ya, a], c);
    sheetOf(k.plain, F, [l1, y, d], [l0, y, a], [l0, ya - 0.1, a], [l1, yd - 0.1, d], wall);
    sheetOf(k.plain, F, [r0, y, a], [r1, y, d], [r1, yd - 0.1, d], [r0, ya - 0.1, a], wall);
  }
  for (const [v, s] of [[v1, 1], [v0, -1]] as const) { const h = y + rise * 0.245; const [a, c0] = [from(v), to(v)]; if (s > 0) sheetOf(k.plain, F, [a, y, v], [c0, y, v], [c0, h, v], [a, h, v], wall); else sheetOf(k.plain, F, [c0, y, v], [a, y, v], [a, h, v], [c0, h, v], wall); }
}
const bent = (line: readonly (readonly [number, number])[]) => (v: number): number => {
  for (let i = 1; i < line.length; i++) if (v >= line[i][0]) { const [[a, p], [c, q]] = [line[i - 1], line[i]]; return p + ((q - p) * (v - a)) / (c - a); }
  return line[line.length - 1][1];
};

const hall: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#d9a860' : '#2f5a78', 0, 0, w, h);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) fill(g, dark ? `rgba(255,${214 + ((i * 7 + j * 5) % 5) * 7},150,0.32)` : `rgba(${120 + ((i * 5 + j * 3) % 7) * 12},190,215,0.26)`, (i * w) / 9, (j * h) / 7, w / 9, h / 7);
  // behind it: a gallery, lamps on long stems
  fill(g, dark ? '#8a5a30' : '#24465e', 0, h * 0.52, w, h * 0.05);
  for (const x of [0.18, 0.4, 0.62, 0.84]) { fill(g, dark ? '#a8763c' : '#1d3a50', w * x - 1, 0, 3, h * 0.3); fill(g, dark ? '#fff6d8' : '#dfe8ea', w * x - 9, h * 0.3, 20, 34); }
  for (let i = 0; i <= 9; i++) fill(g, dark ? '#6a5236' : '#dfe5e4', Math.min(w - 6, (i * w) / 9 - 3), 0, i % 3 ? 5 : 9, h);
  for (let j = 0; j <= 7; j++) fill(g, dark ? '#6a5236' : '#dfe5e4', 0, Math.min(h - 6, (j * h) / 7 - 3), w, 6);
};
const flying = (k: Kit, m: Inn, ring: readonly (readonly [readonly [number, number], number])[], thick: number): void => {
  const p = ring.map(([[x, z], y]): P3 => [x - m.at.x, y, z - m.at.z]);
  const up = (q: P3): P3 => [q[0], q[1] + thick, q[2]];
  for (let i = 1; i + 1 < p.length; i++) { k.plain.tri(up(p[0]), up(p[i]), up(p[i + 1]), METAL); k.plain.tri(p[0], p[i + 1], p[i], WHITE); }
  for (let i = 0; i < p.length; i++) { const [a, c] = [p[i], p[(i + 1) % p.length]]; k.plain.quad(a, c, up(c), up(a), 0xd9dcdc); }
};

function justice(b: DistrictBuilder, k: Kit, m: Inn): void {
  const [H, N, E] = [framed(HALL, m), framed(JN, m), framed(JE, m)];
  const { up, risers, run, u: U, v: V } = LANDING;
  const rise = up / risers;
  const L = HALL.l;
  // the hall's glass, the doors in it (innKit.ts), a frame of stone
  hangCell(k.art, k.art.cell(880, 640, hall), H, L / 2, up, L - 0.5, 11, 0.06);
  for (const u of [0.12, L - 0.12]) box(k.plain, H, u - 0.2, u + 0.2, 0, 12.6, 0, 0.3, 0xdfe5e4);
  // the landing and its steps, round the corner to Lewis Avenue; the bed behind the golden wall
  for (let i = 0; i < risers; i++) {
    const [y, s] = [up - i * rise, i * run];
    box(k.plain, H, 7, U + s, 0, y, -17.5, V + s, i % 2 ? STEP : 0xbdbcb7, false);
    if (!i) continue;
    snug(b, H, 7, U + s, V + s - run, V + s, 0, y, 0.45);
    snug(b, H, U + s - run, U + s, -17.5, V + s - run, 0, y, 0.45);
  }
  box(k.plain, H, 0, 7.02, 0, up, 0, V, 0xbdbcb7, false);
  solid(b, H, 0, U, 0, V, 0, up, false);
  solid(b, H, L, U, -17.5, 0, 0, up, false);
  box(k.plain, H, 0, 7, 0, 1.2, V, 12.1, 0x8f7a5c, false);
  solid(b, H, 0, 7, V, 12.1, 0, 1.2, false);
  box(k.plain, H, -0.2, 9.8, 0, 1.55, 12.1, 12.6, GOLD);
  solid(b, H, -0.2, 9.8, 12.1, 12.6, 0, 1.55);
  raised(k, H, words('REGIONAL JUSTICE CENTER', "bold #px Georgia, 'Times New Roman', serif", 8.8, 0.46), 4.8, 0.95, 12.62, 0.05, 0x5a4220, 0x3a2a12, k.plain);
  box(k.lamp, H, 0.2, 9.4, 0.04, 0.12, 12.9, 13, 0xffc46a, false);
  for (const u of [0.9, 2.7, 4.5, 6.3]) flagpole(k, H, u, 10.4, 1.2, 11.4, 1.9);
  // rails down the steps
  for (const u of [11.5, 16]) {
    const line: P3[] = [[u, up, V - 0.9], [u, up, V - 0.1], [u, 0, V + risers * run + 0.1]];
    for (let i = 1; i < 3; i++) k.metal.bar(H.p(line[i - 1][0], line[i - 1][1] + 0.92, line[i - 1][2]), H.p(line[i][0], line[i][1] + 0.92, line[i][2]), 0.05, 0xc9cccc);
    for (const p of line) k.metal.bar(H.p(...p), H.p(p[0], p[1] + 0.92, p[2]), 0.05, 0xc9cccc);
  }
  // the red posts along Lewis Avenue, wide at the foot
  for (const u of [2.6, 8.4, 14.2, 20, 25.8]) {
    const [a, y1] = [0.5, 13.2 - u * 0.03];
    const [v0, v1, w1] = [-1.9, -0.1, -0.9];
    sheetOf(k.plain, N, [u - a, 0, v1], [u + a, 0, v1], [u + a, y1, w1 + 0.4], [u - a, y1, w1 + 0.4], RED);
    sheetOf(k.plain, N, [u + a, 0, v0], [u - a, 0, v0], [u - a, y1, w1 - 0.4], [u + a, y1, w1 - 0.4], RED);
    sheetOf(k.plain, N, [u + a, 0, v1], [u + a, 0, v0], [u + a, y1, w1 - 0.4], [u + a, y1, w1 + 0.4], RED);
    sheetOf(k.plain, N, [u - a, 0, v0], [u - a, 0, v1], [u - a, y1, w1 + 0.4], [u - a, y1, w1 - 0.4], RED);
    snug(b, N, u - a, u + a, v0, v1, 0, 6, 0.45, true);
  }
  // the roof that flies over them all to a point on the corner
  flying(k, m, [[JN.at(-3.4, 1.8), 15.4], [JN.at(31.4, 1.2), 12.5], [JN.at(31.4, -4.2), 12.4], [JN.at(14, -20), 12.4], [HALL.at(-0.3, 9.8), 13.2]].map(([p, y]) => [p, y] as [readonly [number, number], number]), 0.75);
  for (const [u, v] of [[4, 3], [9, 3], [14, 3], [4, 7], [9, 7], [14, 7], [18, -5], [18, -11]] as const) box(k.lamp, H, u - 0.25, u + 0.25, 12.2, 12.28, v - 0.25, v + 0.25, 0xffe9c4, false);
  b.light(0xffe2b4, 7, 24, ...H.p(9, 8.5, 6), 0);
  b.light(0xffb860, 5, 14, ...H.p(4.8, 1.2, 14.4), 0);
  b.light(0xffcf94, 5, 20, ...E.p(20, 3, 6), 0);

  // the wings' round roofs
  const wing = framed(NORTH_WING, m);
  vault(k, wing, -24, 0, 13, 3.8, bent([[0, 0], [-14.4, 0], [-24, 7.7]]), bent([[0, 32.5], [-11.2, 32.5], [-11.3, 29.6], [-24, 29.6]]), METAL, 0xa26c5e);
  vault(k, framed(SOUTH_WING, m), -24.4, 0, 13, 3.8, () => 0, bent([[0, 32.5], [-15.6, 30.8], [-24.4, 23.6]]), METAL, 0xa26c5e);
  // the tower's: a long bow from end to end, held over the roof
  const T = framed(TOWER_END, m);
  vault(k, T, -61, -4, ROOF + 1.2, 5.2, () => 1.5, () => 19.5, 0xc3c8ca, 0x9aa0a2);
  // slats that reach out over the bent glass, to a point at the north end
  const loc = (i: number): P2 => [TOWER[i][0] - m.at.x, TOWER[i][1] - m.at.z];
  const y = ROOF + 1.1;
  for (const i of BENT) {
    const [a, c] = [loc(i), loc(i + 1)];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const S = new Frame(a[0], a[1], Math.atan2(-(c[1] - a[1]) / l, (c[0] - a[0]) / l));
    const out = 3;
    for (const v of [0.4, out - 0.1]) k.plain.bar(S.p(-0.3, y, v), S.p(l + 0.3 + (i === 9 ? 3 : 0.5), y, v), 0.3, 0xd5d8d6);
    const n = Math.max(2, Math.round(l / 1.1));
    for (let j = 0; j <= n; j++) k.plain.bar(S.p((j / n) * l, y, 0.2), S.p((j / n) * l, y, out), 0.16, 0xc3c8ca);
  }
  // a mast, red lights for the aeroplanes
  const top = EAVES + STOREY * 15 + 1.2;
  k.metal.bar(E.p(18, top, -30), E.p(18, top + 9, -30), 0.22, 0xb9bcbc);
  for (const [u, h, v] of [[18, top + 9, -30], [13, top + 0.2, -23.6], [36, ROOF + 4, -27]] as const) k.lamp.box(...E.p(u, h, v), 0.4, 0.4, 0.4, 0, 0xff2a1c);
}

const cube: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a5a5c' : '#cfe0dd', 0, 0, w, h);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 12; j++) if ((i * 5 + j * 3) % 4 === 0) fill(g, dark ? 'rgba(210,235,235,0.16)' : 'rgba(255,255,255,0.4)', (i * w) / 14, (j * h) / 12, w / 14, h / 12);
  for (const y of [0.2, 0.47, 0.74]) {
    fill(g, dark ? '#1b2a30' : '#2c4450', w * 0.03, h * y, w * 0.94, h * 0.115);
    if (dark) for (const i of [1, 2, 5, 8, 9, 12]) fill(g, '#ffdf9c', (i * w) / 14 + 2, h * y + 2, w / 14 - 4, h * 0.1);
  }
  g.globalAlpha = 0.6;
  for (let i = 0; i <= 14; i++) fill(g, dark ? '#26363a' : '#a9bfbd', Math.min(w - 2, (i * w) / 14 - 1), 0, 2, h);
  for (let j = 0; j <= 12; j++) fill(g, dark ? '#26363a' : '#a9bfbd', 0, Math.min(h - 2, (j * h) / 12 - 1), w, 2);
  g.globalAlpha = 1;
};
function bureau(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(BUREAU, m);
  const [y0, y1] = [5.7, 19.2];
  // it leans out a little towards both streets
  const low = [[-1.4, 1.5], [13.2, 1.5], [13.2, -14], [-1.4, -14]] as const;
  const high = [[-2.2, 2.3], [13.2, 2.3], [13.2, -14], [-2.2, -14]] as const;
  const c = k.art.cell(620, 560, cube);
  for (let i = 0; i < 4; i++) {
    const n = (i + 1) % 4;
    k.art.quad(c, F.p(low[i][0], y0, low[i][1]), F.p(low[n][0], y0, low[n][1]), F.p(high[n][0], y1, high[n][1]), F.p(high[i][0], y1, high[i][1]));
  }
  sheetOf(k.plain, F, [high[0][0], y1, high[0][1]], [high[1][0], y1, high[1][1]], [high[2][0], y1, high[2][1]], [high[3][0], y1, high[3][1]], 0xd9dedb);
  sheetOf(k.plain, F, [low[3][0], y0, low[3][1]], [low[2][0], y0, low[2][1]], [low[1][0], y0, low[1][1]], [low[0][0], y0, low[0][1]], 0xc3cac8);
  solid(b, F, -1.4, 13.2, -14, 1.5, y0, y1);
  // two cases of little lights by the door, one with a pair of rings
  const D = new Frame(m.door[0] - m.at.x, m.door[1] - m.at.z, m.door[2]);
  const rings: Paint = (g, w, h, dark) => {
    fill(g, dark ? '#5a1c34' : '#8a2c50', 0, 0, w, h);
    g.lineWidth = 7;
    for (const [x, s] of [[0.4, '#ffd98c'], [0.6, '#fff0cc']] as const) { g.strokeStyle = s; g.beginPath(); g.arc(w * x, h * 0.5, h * 0.24, 0, Math.PI * 2); g.stroke(); }
  };
  for (const s of [-1, 1]) hangCell(k.art, k.art.cell(150, 150, rings), D, s * 3.6, 1, 1.4, 1.4, 0.08);
  for (const u of [-3, 0, 3]) box(k.lamp, D, u - 0.25, u + 0.25, y0 - 0.06, y0 - 0.01, 1.4, 1.9, 0xffeccc, false);
  b.light(0xffe6c4, 5, 12, ...D.p(0, 4.6, 2.4), 0);
}

export const JUSTICE_EXTRA: Readonly<Record<string, InnExtra>> = { 'justice-center': justice, 'marriage-bureau': bureau };
