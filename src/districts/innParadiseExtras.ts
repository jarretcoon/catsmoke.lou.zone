// What only the hotels of innsParadisePlan.ts have, after photographs: gables across the Courtyard's and the Residence Inn's roofs, the octagon over the Hilton's
// drive, the Desert Rose's arch and its wall with the rose, the TownePlace's roofs that tilt, the Staybridge's round stone corner and its garden wall.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import { Frame, arc, box, hangCell, house, local, lowWall, plate, sheetOf, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import type { P2 } from './heroFaces.ts';
import type { InnExtra } from './innKit.ts';
import type { Inn } from './innPlan.ts';
import { CYW, DOME, DR, RG, RV, SBE, SHINGLE, TAUPE } from './innsParadisePlan.ts';
import type { Front } from './motelTownPlan.ts';
import { SERIF, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

const framed = (q: Front, m: Inn): Frame => { const [x, z] = q.at(0, 0); return new Frame(x - m.at.x, z - m.at.z, q.yaw); };
const TRIM = 0xf0ebe0;
/** A gable that stands across the eaves: its middle, its foot, width, rise, how far it runs back, its colours. */
const gable = (k: Kit, F: Frame, u: number, y: number, w: number, rise: number, d: number, c: number, roof: number, out = 0.3): void =>
  house(k, F.at(u, out), { w, d, eaves: y, rise, over: 0.4, overFront: 0.45, overBack: 0, wall: k.plain, c, roof, trim: TRIM, sides: false, back: false, gableOnly: true });

const pane: Paint = (g, w, h, dark) => {
  fill(g, '#f4f0e8', 0, 0, w, h);
  fill(g, dark ? '#f2cf90' : '#3e4a54', w * 0.08, h * 0.06, w * 0.84, h * 0.88);
  for (const u of [0.36, 0.64]) fill(g, '#f4f0e8', w * u - 3, 0, 6, h);
  fill(g, '#f4f0e8', 0, h * 0.34, w, 6);
};

function courtyard(b: DistrictBuilder, k: Kit, m: Inn): void {
  for (const [q, l] of CYW) { const F = framed(q, m); for (const t of [0.16, 0.5, 0.84]) gable(k, F, l * t, 8.7, 7.4, 2.3, 8, 0xdcc6ac, 0xa07468, 0.36); }
}

function residence(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(RG, m);
  // the big gable toward the road, a smaller one before it over the door, two over the windows on the right
  gable(k, F, 8.2, 3.2, 15.4, 6.2, 12, TAUPE, SHINGLE, 0.2);
  gable(k, F, 6.2, 3.2, 10.6, 3.6, 3.4, 0xc6bbae, SHINGLE, 1.6);
  box(k.plain, F, 1.2, 4.6, 0, 3.2, -0.2, 1.6, TAUPE);
  solid(b, F, 1.2, 4.6, -0.2, 1.6, 0, 3.2);
  hangCell(k.art, k.art.cell(120, 110, pane), F, 2.9, 0.9, 1.6, 1.5, 1.64);
  // the porch: a gable on four white posts
  gable(k, F, 8.2, 3, 5.4, 1.5, 3.2, 0xc6bbae, SHINGLE, 4.4);
  box(k.plain, F, 5.5, 10.9, 2.7, 3, 0.2, 4.4, TRIM);
  solid(b, F, 5.5, 10.9, 0.2, 4.4, 2.7, 3);
  for (const u of [5.8, 10.6]) for (const v of [4.1, 2.9]) { box(k.plain, F, u - 0.13, u + 0.13, 0, 2.7, v - 0.13, v + 0.13, TRIM); solid(b, F, u - 0.15, u + 0.15, v - 0.15, v + 0.15, 0, 2.7); }
  b.light(0xffd9a0, 5, 11, ...F.p(8.2, 2.4, 2.6), 0);
  const c = k.art.cell(150, 150, pane);
  for (const u of [20, 24.8]) { gable(k, F, u, 2.9, 3.6, 1.9, 3.4, TAUPE, SHINGLE, 0.7); box(k.plain, F, u - 1.6, u + 1.6, 0, 2.95, 0, 0.7, TAUPE); solid(b, F, u - 1.6, u + 1.6, 0, 0.7, 0, 3); hangCell(k.art, c, F, u, 0.9, 1.9, 1.9, 0.74); }
  // its chimney
  box(k.plain, F, 17, 18.2, 3.2, 8.4, -5, -3.8, TAUPE);
  box(k.plain, F, 16.9, 18.3, 8.4, 8.6, -5.1, -3.7, TRIM);
  b.light(0xffcf90, 3, 8, ...F.p(15.3, 1.2, 1.8), 0);
  // the houses: a pair of gables on each long side
  for (const f of RV.flat()) { const G = framed(f, m); for (const t of [0.2, 0.8]) gable(k, G, f.l * t, 5.6, 6.4, 2.9, 6, TAUPE, SHINGLE); }
}

const rail: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  type(g, 'Hilton Grand Vacations', w / 2, h / 2, w * 0.96, h * 0.8, { font: SERIF, color: dark ? '#fff2d8' : '#2a4a72' });
};
function hilton(b: DistrictBuilder, k: Kit, m: Inn): void {
  const ring = local(DOME, m.at);
  const [cx, cz] = [ring.reduce((s, p) => s + p[0], 0) / 8, ring.reduce((s, p) => s + p[1], 0) / 8];
  // eight pale walls hang between the posts over the drive, two small square holes in each, a low blue roof on them
  for (let i = 0; i < 8; i++) {
    const [a, c] = [ring[i], ring[(i + 1) % 8]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const F = new Frame(a[0], a[1], Math.atan2(-(c[1] - a[1]) / l, (c[0] - a[0]) / l));
    box(k.plain, F, 0, l, 4.7, 7.1, -0.5, 0, 0xddd4c6);
    box(k.plain, F, -0.1, l + 0.1, 7.1, 7.4, -0.6, 0.18, 0xece6da);
    for (const u of [l * 0.3, l * 0.7]) box(k.plain, F, u - 0.32, u + 0.32, 5.6, 6.24, 0.01, 0.03, 0x4a4640, false);
    k.roof.tri([a[0], 7.35, a[1]], [c[0], 7.35, c[1]], [cx, 9.5, cz], 0x5c7488);
    k.plain.tri([c[0], 4.75, c[1]], [a[0], 4.75, a[1]], [cx, 4.75, cz], 0xe8e2d6);
    if (i === 4) hangCell(k.art, k.art.cell(420, 60, rail), F, l / 2, 6.36, 5.4, 0.66, 0.05);
  }
  b.collider(cx - 5.2, cx + 5.2, cz - 5.2, cz + 5.2, 4.7, 8.4, true);
  // the traffic keeps to its west half: the posts there would stand in it
  const T = new Frame(cx, cz, 0);
  for (const [u, v] of [[0.4, -7], [0.4, 7], [6.9, -3], [6.9, 3]] as const) { box(k.plain, T, u - 0.55, u + 0.55, 0, 4.7, v - 0.55, v + 0.55, 0xddd4c6); box(k.plain, T, u - 0.7, u + 0.7, 0, 1.4, v - 0.7, v + 0.7, 0x9fb0b4); solid(b, T, u - 0.7, u + 0.7, v - 0.7, v + 0.7, 0, 4.7); }
  for (const [u, v] of [[2.5, -3], [2.5, 3]] as const) box(k.lamp, T, u - 0.4, u + 0.4, 4.66, 4.7, v - 0.4, v + 0.4, 0xffeccc, false);
  b.light(0xffe2b8, 9, 17, cx + 2, 4.2, cz, 0);
}

const wallName: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  type(g, 'DESERT ROSE RESORT', w / 2, h * 0.68, w * 0.94, h * 0.42, { font: SERIF, color: dark ? '#2a201c' : '#3a3430' });
  disc(g, dark ? '#e83a3a' : '#c4262e', w / 2, h * 0.2, h * 0.13);
  disc(g, dark ? '#a01c22' : '#8a1820', w / 2 + h * 0.03, h * 0.2, h * 0.06);
  fill(g, '#3c6a34', w / 2 - h * 0.015, h * 0.32, h * 0.03, h * 0.14);
};
function desertRose(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(DR, m);
  // on the island between the two drives: an arch on four piers under a little tiled roof
  const A = F.at(7.36, 13.4);
  for (const u of [-3.2, -1.7, 1.7, 3.2]) { box(k.plain, A, u - 0.42, u + 0.42, 0, 1.3, -0.5, 0.5, 0x6f6965); box(k.plain, A, u - 0.36, u + 0.36, 1.3, 3.5, -0.42, 0.42, 0xb7aea4); solid(b, A, u - 0.42, u + 0.42, -0.5, 0.5, 0, 3.5); }
  const curve = arc(0, 3.5, 1.34, 1.1, 0, Math.PI, 10);
  plate(k.plain, A, [[-3.7, 3.5], ...[...curve].reverse(), [3.7, 3.5], [3.7, 4.7], [0, 5.9], [-3.7, 4.7]] as P2[], 0.45, 0xb7aea4, 0.9, 0xefe9de);
  for (const v of [0.45, -0.6]) box(k.plain, A, -3.9, 3.9, 4.55, 4.8, v, v + 0.15, 0xefe9de);
  for (const s of [-1, 1]) sheetOf(k.roof, A, s > 0 ? [4.2, 4.9, 1] : [-4.2, 4.9, -1], s > 0 ? [4.2, 4.9, -1] : [-4.2, 4.9, 1], s > 0 ? [0, 6.25, -1] : [0, 6.25, 1], s > 0 ? [0, 6.25, 1] : [0, 6.25, -1], 0x9a5a50);
  solid(b, A, -3.7, 3.7, -0.45, 0.45, 3.5, 5.6);
  // before it the long wall with the name, a bed of flowers at its foot
  const S = F.at(7.36, 19.6);
  box(k.plain, S, -4.1, 4.1, 0, 2.3, -0.3, 0.3, 0xb7aea4);
  box(k.plain, S, -4.25, 4.25, 2.3, 2.5, -0.42, 0.42, 0xefe9de);
  for (const s of [-1, 1]) { box(k.plain, S, s * 4.5 - 0.5, s * 4.5 + 0.5, 0, 2.7, -0.5, 0.5, 0x6f6965); box(k.plain, S, s * 4.5 - 0.62, s * 4.5 + 0.62, 2.7, 2.9, -0.62, 0.62, 0xefe9de); k.plain.post(...((p) => [p[0], p[1]] as const)(S.g(s * 4.5, 0)), 0.5, 2.9, 3.5, 0xb7aea4, 10, 0.7); }
  solid(b, S, -5, 5, -0.5, 0.5, 0, 2.7);
  hangCell(k.art, k.art.cell(520, 130, wallName), S, 0, 0.5, 6.8, 1.7, 0.32);
  box(k.plain, S, -4, 4, 0, 0.6, 0.3, 1.5, 0x8d8782);
  box(k.plain, S, -4.1, 4.1, 0.6, 0.72, 0.3, 1.6, 0xefe9de);
  solid(b, S, -4.1, 4.1, 0.3, 1.6, 0, 0.72, false);
  const r = makeRng(hashString('desert-rose-bed'));
  for (let i = 0; i < 46; i++) { const [x, z] = S.g(-3.8 + r() * 7.6, 0.5 + r() * 0.9); k.plain.box(x, 0.82, z, 0.16, 0.18, 0.16, r() * 3, [0xc42a5a, 0xf2f0ea, 0x8a2a8a, 0xd84a6a, 0x3c6a34][i % 5]); }
  b.light(0xffd48a, 5, 12, ...S.p(0, 1.6, 2.6), 0);
  b.light(0xffd48a, 3, 10, ...A.p(0, 3, 0), 0);
}

/** The roofs that tilt outward from the tower: from and to (east positive), how high at each end over the ground. */
const TILTS = [[-1, 14.6, 18.5, 20.9, 0.6, 0xa2602f], [-18.4, -10.4, 19.2, 17.5, 0.5, 0x403c42], [-36, -20, 19.8, 17.3, 0.4, 0xdcdee1], [22, 38.4, 17.4, 20, 0.4, 0xa2602f]] as const;
function towneplace(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = new Frame(0, 0, 0.014);
  for (const [u0, u1, y0, y1, out, c] of TILTS) {
    const [v, d] = [u1 < 0 ? 9.3 : u0 > 20 ? 7.6 : 8.9 + out, u0 > 20 || u1 < -19 ? 15 : 17.4];
    plate(k.plain, F, [[u0 + 0.6, 16], [u1 - 0.6, 16], [u1 - 0.6, y1], [u0 + 0.6, y0]], v, c, d, c);
    plate(k.plain, F, [[u0 - 0.6, y0 - 0.1], [u1 + 0.6, y1 + 0.1], [u1 + 0.6, y1 + 0.42], [u0 - 0.6, y0 + 0.22]], v + 1, 0x4a3a30, d + 2, 0xc9ccd0);
    solid(b, F, u0, u1, v - d, v, 16, Math.max(y0, y1));
  }
  // the tower's white cap, lit from within
  box(k.plain, F, -5.4, -1.1, 17.4, 19.6, 4, 12.7, 0xf0eeea);
  b.light(0xfff0d8, 4, 12, ...F.p(-3.2, 20.4, 13.4), 0);
  // the terrace's roof of thin beams beside the drive, strings of bulbs under it
  const [u0, u1, v0, v1] = [6, 14.4, 9.2, 13];
  for (const u of [u0, u1]) for (const v of [v0 + 0.3, v1]) { box(k.plain, F, u - 0.1, u + 0.1, 0, 3.2, v - 0.1, v + 0.1, 0x4a3a30); solid(b, F, u - 0.12, u + 0.12, v - 0.12, v + 0.12, 0, 3.2); }
  for (const v of [v0 + 0.3, v1]) box(k.plain, F, u0 - 0.3, u1 + 0.3, 3.2, 3.42, v - 0.09, v + 0.09, 0x4a3a30);
  for (let i = 0; i <= 12; i++) { const u = u0 + ((u1 - u0) * i) / 12; box(k.plain, F, u - 0.05, u + 0.05, 3.42, 3.56, v0, v1 + 0.3, 0x4a3a30); }
  for (let i = 0; i < 24; i++) { const t = (i % 12) / 11; k.lamp.box(...F.p(u0 + (u1 - u0) * t, 3.1 - 0.5 * Math.sin(Math.PI * t), v0 + (i < 12 ? 1 : 2.8)), 0.08, 0.1, 0.08, 0, 0xffe2a0); }
  b.light(0xffcf8a, 4, 10, ...F.p(10, 2.8, 11), 0);
}

const ashlar: Paint = (g, w, h, dark) => {
  const r = makeRng(hashString('staybridge-stone'));
  const ink = dark ? ['#3e372b', '#463d2f', '#352f25', '#4a4234'] : ['#b7a78c', '#8f7f68', '#c9bda6', '#a3937a', '#79695a', '#bcae97'];
  fill(g, dark ? '#2c271f' : '#8a7e6c', 0, 0, w, h);
  for (let y = 0, n = 0; y < h; n++) { const t = 7 + Math.floor(r() * 9); for (let x = -r() * 16; x < w; ) { const l = 12 + r() * 24; fill(g, ink[Math.floor(r() * ink.length)], x, y, l - 1.4, t - 1.4); x += l; } y += t; }
};
function staybridge(b: DistrictBuilder, k: Kit, m: Inn): void {
  // the corner toward the freeway bulges out in stone, small windows down its middle
  const F = framed(SBE, m);
  const [c, n] = [k.art.cell(150, 220, ashlar), 7];
  const line = arc(15.9, 0, 3.7, 1.7, Math.PI, 0, n);
  for (let i = 0; i < n; i++) {
    const [p, q] = [line[i], line[i + 1]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const H = F.at(p[0], p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0]));
    for (let y = 0; y < 5; y++) hangCell(k.art, c, H, l / 2, y * 3.76, l, 3.76, 0);
  }
  plate(k.plain, F, [[12.2, 0], [19.6, 0], [19.6, 18.8], [12.2, 18.8]], 0.02, 0xa39278, 0.6, 0xe4dbca);
  k.plain.fan(line.map(([u, v]) => F.p(u, 18.8, v)), line.map(([u, v]) => [u, v] as const), 0xe4dbca);
  solid(b, F, 12.8, 19, 0, 1.4, 0, 18.8);
  for (let y = 0; y < 4; y++) box(k.plain, F, 15.45, 16.35, 5.4 + y * 3.1, 6.7 + y * 3.1, 1.6, 1.76, 0x2e3438, false);
  // the wall round the pool's garden, stone posts along it, a way in at its corner
  const walls: readonly P2[][] = [[[-1001, 3288], [-998.6, 3317]], [[-995.8, 3317.6], [-957.4, 3309.4]]].map((r) => r.map(([x, z]) => [x - m.at.x, z - m.at.z] as const));
  for (const r of walls) {
    lowWall(b, k.plain, r, 0.26, () => 1.9, 0xcdb994);
    const l = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]);
    for (let i = 0, s = Math.round(l / 6); i <= s; i++) { const [x, z] = [r[0][0] + ((r[1][0] - r[0][0]) * i) / s, r[0][1] + ((r[1][1] - r[0][1]) * i) / s]; const P = new Frame(x, z, Math.atan2(-(r[1][1] - r[0][1]), r[1][0] - r[0][0])); box(k.plain, P, -0.3, 0.3, 0, 2.05, -0.3, 0.3, 0xa39278); box(k.plain, P, -0.38, 0.38, 2.05, 2.15, -0.38, 0.38, 0xe4dbca); solid(b, P, -0.3, 0.3, -0.3, 0.3, 0, 2.1); }
  }
}

export const PARADISE_EXTRA: Readonly<Record<string, InnExtra>> = {
  'courtyard-convention': courtyard, 'residence-convention': residence, 'hilton-karen': hilton, 'desert-rose': desertRose, 'towneplace-stadium': towneplace, 'staybridge-stadium': staybridge,
};
