// What only the places of innsStripPlan.ts have: the red wall across the conference center's corner, the white tent's roof over the Caesars studios, the red windows of
// the Ahern, SpringHill's upright name, the columns under Club 36's corner and the blade with its name. Every sign is drawn here, after photographs.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import type { P2, P3 } from './heroFaces.ts';
import { Frame, arc, box, hangCell, plate, sheetOf, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import type { InnExtra } from './innKit.ts';
import type { Inn } from './innPlan.ts';
import { AS, AW, CA, CN, CORNER, K36, MR, MS, SE, TENT } from './innsStripPlan.ts';
import type { Front } from './motelTownPlan.ts';
import { HEAVY, SANS, SERIF, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

const framed = (q: Front, m: Inn): Frame => { const [x, z] = q.at(0, 0); return new Frame(x - m.at.x, z - m.at.z, q.yaw); };
/** A front between two places of a district, seen from the right of whoever walks from the first to the second. */
const between = (a: P2, c: P2): [Frame, number] => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [new Frame(a[0], a[1], Math.atan2(-(c[1] - a[1]) / l, (c[0] - a[0]) / l)), l]; };

/** A lion that walks to the left, and the name under it. */
const conference: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const ink = dark ? '#fff4e2' : '#f4f1ea';
  g.save();
  g.translate(w / 2, h * 0.2);
  g.scale(h * 0.0019, h * 0.0019);
  g.fillStyle = ink;
  g.beginPath();
  // back, tail, legs, belly
  g.moveTo(-40, -62);
  g.bezierCurveTo(0, -46, 50, -58, 86, -44);
  g.bezierCurveTo(120, -52, 128, -84, 158, -78);
  g.bezierCurveTo(140, -66, 136, -30, 100, -26);
  g.bezierCurveTo(110, 0, 100, 26, 118, 62);
  g.lineTo(96, 62);
  g.bezierCurveTo(86, 40, 74, 26, 70, 12);
  g.bezierCurveTo(66, 34, 52, 44, 46, 62);
  g.lineTo(24, 62);
  g.bezierCurveTo(38, 36, 38, 20, 34, 8);
  g.bezierCurveTo(4, 18, -30, 16, -44, 8);
  g.bezierCurveTo(-42, 30, -36, 44, -40, 62);
  g.lineTo(-62, 62);
  g.bezierCurveTo(-60, 44, -72, 26, -76, 4);
  g.bezierCurveTo(-88, 26, -104, 34, -112, 54);
  g.lineTo(-132, 48);
  g.bezierCurveTo(-116, 26, -104, 4, -100, -22);
  g.closePath();
  g.fill();
  // the mane, a face looking ahead
  for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2; g.beginPath(); g.ellipse(-86 + Math.cos(a) * 26, -46 + Math.sin(a) * 28, 20, 11, a, 0, Math.PI * 2); g.fill(); }
  g.beginPath();
  g.moveTo(-116, -64);
  g.lineTo(-146, -48);
  g.lineTo(-142, -34);
  g.lineTo(-112, -26);
  g.closePath();
  g.fill();
  g.restore();
  type(g, 'MGM GRAND', w / 2, h * 0.5, w * 0.98, h * 0.2, { font: SERIF, color: ink });
  fill(g, ink, w * 0.04, h * 0.61, w * 0.92, h * 0.012);
  type(g, 'CONFERENCE', w / 2, h * 0.72, w * 0.8, h * 0.15, { font: SERIF, color: ink });
  type(g, 'CENTER', w / 2, h * 0.89, w * 0.46, h * 0.15, { font: SERIF, color: ink });
};
function mgm(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(MR, m);
  const S = framed(MS, m);
  const L = MR.l;
  const [N, bulge, high, rows] = [16, 5, 15.8, 9];
  const at = (i: number, more = 0): P2 => [(i / N) * L, 0.4 + Math.sin((i / N) * Math.PI) * (bulge - 0.4) + more];
  const r = makeRng(hashString('red wall'));
  for (let i = 0; i < N; i++) {
    const [[u0, v0], [u1, v1]] = [at(i), at(i + 1)];
    // plates like scales: each hangs out a little over the one below it
    for (let j = 0; j < rows; j++) {
      const [y0, y1] = [(j * high) / rows, ((j + 1) * high) / rows];
      const c = [0xa52a30, 0x9c262c, 0xb03036, 0x94232a][Math.floor(r() * 4)];
      sheetOf(k.plain, F, [u0, y0, v0 + 0.13], [u1, y0, v1 + 0.13], [u1, y1, v1], [u0, y1, v0], c);
      if (j) sheetOf(k.plain, F, [u0, y0, v0], [u1, y0, v1], [u1, y0, v1 + 0.13], [u0, y0, v0 + 0.13], 0x6a1a1e);
    }
    sheetOf(k.plain, F, [u0, high, v0], [u1, high, v1], [u1, high, v1 - 0.6], [u0, high, v0 - 0.6], 0x8c2228);
    sheetOf(k.plain, F, [u1, 14.4, v1 - 0.6], [u0, 14.4, v0 - 0.6], [u0, high, v0 - 0.6], [u1, high, v1 - 0.6], 0x8c2228);
    box(k.lamp, F, u0 + 0.5, u1 - 0.5, 0.05, 0.16, Math.max(v0, v1) + 0.5, Math.max(v0, v1) + 0.6, 0xff3a2a, false);
    const [G, l] = between(F.g(u0, v0), F.g(u1, v1));
    solid(b, G, 0, l, -0.5, 0.15, 0, high);
  }
  hangCell(k.art, k.art.cell(620, 520, conference), F, L / 2, 6.2, 9.4, 7.9, bulge + 0.26);
  b.light(0xff4030, 9, 22, ...F.p(L * 0.3, 1.2, bulge + 2), 0);
  b.light(0xff4030, 9, 22, ...F.p(L * 0.72, 1.2, bulge + 1.6), 0);
  // short black posts along the curb
  for (let u = -4; u < 34; u += 2.4) { const v = 4.3; box(k.plain, S, u - 0.1, u + 0.1, 0, 0.95, v - 0.1, v + 0.1, 0x1c1c1e); solid(b, S, u - 0.1, u + 0.1, v - 0.1, v + 0.1, 0, 0.95); }
}

const studios: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#e8e4dc' : '#f7f7f5', 0, 0, w, h);
  const c = '#5a1c2c';
  // squares like a strip of film
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (!(i === 1 && j === 1)) fill(g, c, w * (0.05 + i * 0.105), h * (0.14 + j * 0.25), w * 0.085, h * 0.2);
  fill(g, c, w * 0.4, h * 0.12, w * 0.008, h * 0.74);
  for (const [s, y, t] of [['CAESARS', 0.27, 0.24], ['ENTERTAINMENT', 0.52, 0.17], ['STUDIOS', 0.75, 0.24]] as const) type(g, s, w * 0.69, h * y, w * 0.54, h * t, { font: SERIF, color: c });
};
const doorsTo = (says: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#e9e4d8' : '#e6e8e7', 0, 0, w, h);
  for (const i of [0, 1]) { fill(g, dark ? '#c9c2b2' : '#cfd3d2', w * (0.05 + i * 0.46), h * 0.05, w * 0.44, h * 0.93); fill(g, dark ? '#fff0c8' : '#4a565e', w * (0.13 + i * 0.46), h * 0.16, w * 0.28, h * 0.3); }
  fill(g, '#6a6e70', w * 0.44, h * 0.54, w * 0.02, h * 0.12);
  fill(g, '#6a6e70', w * 0.54, h * 0.54, w * 0.02, h * 0.12);
  type(g, says, w / 2, h * 0.1, w * 0.8, h * 0.05, { font: SANS, color: '#5a1c2c' });
};
function tent(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(CN, m);
  const [L, D, y0, y1] = [CN.l, TENT.deep, TENT.eaves, TENT.ridge];
  const C = 0xf1f2f0;
  sheetOf(k.plain, F, [-0.3, y0, 0.3], [L / 2, y1, 0.3], [L / 2, y1, -D - 0.3], [-0.3, y0, -D - 0.3], C);
  sheetOf(k.plain, F, [L / 2, y1, 0.3], [L + 0.3, y0, 0.3], [L + 0.3, y0, -D - 0.3], [L / 2, y1, -D - 0.3], 0xe9ebea);
  k.plain.tri(F.p(0, y0, 0), F.p(L, y0, 0), F.p(L / 2, y1, 0), C);
  k.plain.tri(F.p(L, y0, -D), F.p(0, y0, -D), F.p(L / 2, y1, -D), C);
  // its frames show through the cloth
  for (let i = 0; i <= 17; i++) { const v = -(i * D) / 17; for (const s of [0, 1]) k.plain.bar(F.p(s * L, y0 + 0.02, v), F.p(L / 2, y1 + 0.04, v), 0.13, 0xd9dcdb); }
  for (const u of [L * 0.2, L * 0.4, L * 0.6, L * 0.8]) for (const v of [0.05, -D - 0.05]) k.plain.bar(F.p(u, 0, v), F.p(u, y0 + (y1 - y0) * (1 - Math.abs(u / (L / 2) - 1)), v), 0.1, 0xd9dcdb);
  // the roof carries him too: steps of slabs under the cloth
  for (let i = 0; i < 6; i++) solid(b, F, (i * L) / 12, L - (i * L) / 12, -D, 0, y0, y0 + ((i + 0.4) * (y1 - y0)) / 6);
  // the way in: a low white box, a ramp with white rails, the doors
  box(k.plain, F, 10, 44, 0, 3.7, 0, 3.6, 0xe7e9e8);
  solid(b, F, 10, 44, 0, 3.6, 0, 3.7);
  for (let u = 13.4; u < 44; u += 3.4) box(k.plain, F, u - 0.05, u + 0.05, 0, 3.7, 3.6, 3.66, 0xc9cccb, false);
  hangCell(k.art, k.art.cell(300, 240, doorsTo('AUDIENCE')), F, 27, 0.02, 3.2, 2.6, 3.7);
  hangCell(k.art, k.art.cell(170, 240, doorsTo('CREW')), F, 38, 0.02, 1.8, 2.6, 3.7);
  const line = (a: P2, c: P2): void => {
    const [R, l] = between(F.g(...a), F.g(...c));
    for (const y of [0.45, 0.95]) k.metal.bar(R.p(0, y, 0), R.p(l, y, 0), 0.05, 0xf4f5f4);
    const n = Math.max(1, Math.round(l / 1.6));
    for (let i = 0; i <= n; i++) k.metal.bar(R.p((l * i) / n, 0, 0), R.p((l * i) / n, 0.97, 0), 0.05, 0xf4f5f4);
    solid(b, R, 0, l, -0.05, 0.05, 0, 0.95);
  };
  line([12, 6.2], [23.4, 6.2]);
  line([30.6, 6.2], [36, 6.2]);
  line([12, 6.2], [12, 3.7]);
  hangCell(k.art, k.art.cell(560, 240, studios), F, 9.4, 4.4, 7.6, 3.26, 0.14);
  for (const u of [6.6, 12.2]) box(k.lamp, F, u - 0.2, u + 0.2, 7.86, 7.96, 0.6, 0.75, 0xfff0d0, false);
  b.light(0xfff0d4, 4, 12, ...F.p(9.4, 6, 3.6), 0);
  // cold air: a machine at every second frame along the east side, its duct into the cloth
  const E = F.turn(0, -D, 3);
  for (let i = 0; i < 9; i++) {
    const u = 5 + i * 9.4;
    box(k.plain, E, u - 1.1, u + 1.1, 0.1, 2.1, 1.1, 2.9, 0xb9bcba);
    box(k.plain, E, u - 0.5, u + 0.5, 0.6, 1.5, 0, 1.1, 0xe2e4e3);
    box(k.plain, E, u - 0.9, u + 0.9, 2.1, 2.2, 1.3, 2.7, 0x5a5e60, false);
    solid(b, E, u - 1.1, u + 1.1, 0, 2.9, 0, 2.2);
  }
}

function ahern(_b: DistrictBuilder, k: Kit, m: Inn): void {
  // red light behind some of the panes, more of them low down
  const r = makeRng(hashString('ahern red'));
  for (const [q, n] of [[AW, 16], [AS, 6]] as const) {
    const F = framed(q, m);
    const step = (q.l - 0.8) / n;
    for (let i = 0; i < n; i++) for (let f = 0; f < (q === AS ? 7 : 8); f++) if (r() < 0.24) {
      const u = 0.4 + (i + 0.5) * step;
      box(k.lamp, F, u - 0.75, u + 0.75, 5.75 + f * 3.3, 7.2 + f * 3.3, 0.02, 0.07, 0xc81e22, false);
    }
  }
}

/** A name that reads from the foot up, as a line turned on its side. */
const upright = (says: string, ink: string, night: string): Paint => (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, h / 2);
  g.rotate(-Math.PI / 2);
  type(g, says, 0, 0, h * 0.98, w * 0.8, { font: HEAVY, color: dark ? night : ink });
  g.restore();
};
function springhill(b: DistrictBuilder, k: Kit, m: Inn): void {
  const E = framed(SE, m);
  hangCell(k.art, k.art.cell(90, 960, upright('SPRINGHILL SUITES', '#3a5f9e', '#dbe8ff')), E, 1.2, 40, 1.9, 21, 0.36);
  b.light(0xffe2b8, 5, 18, ...E.p(6, 3, 8), 0);
}

const blade: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#8a9a2a' : '#7a8a2e');
  s.addColorStop(0.5, dark ? '#ffd84a' : '#d8b63a');
  s.addColorStop(1, dark ? '#ffb02a' : '#d89a2a');
  g.fillStyle = s;
  g.beginPath();
  g.moveTo(w * 0.16, h * 0.1);
  g.quadraticCurveTo(w * 0.5, -h * 0.03, w * 0.84, h * 0.02);
  g.lineTo(w * 0.8, h * 0.99);
  g.lineTo(w * 0.2, h * 0.99);
  g.fill();
  'CLUB'.split('').forEach((c, i) => type(g, c, w / 2, h * (0.13 + i * 0.155), w * 0.5, h * 0.13, { font: HEAVY, color: dark ? '#ff5a30' : '#a82c22', edge: '#fff0c0', edgeW: 0.07 }));
  type(g, '36', w / 2, h * 0.79, w * 0.98, h * 0.18, { font: HEAVY, color: dark ? '#ff8a2a' : '#d8562a', edge: '#5a1c12', edgeW: 0.08 });
  fill(g, dark ? '#fffbe8' : '#f4f3ec', w * 0.04, h * 0.9, w * 0.92, h * 0.07);
  type(g, 'bluegreen vacations', w / 2, h * 0.936, w * 0.84, h * 0.04, { font: SANS, color: '#2a5a7a' });
};
function club(b: DistrictBuilder, k: Kit, m: Inn): void {
  const ring = CORNER.ring.map(([x, z]): P2 => [x - m.at.x, z - m.at.z]);
  // the ceiling over the drive, lamps in it
  for (let i = 1; i + 1 < ring.length; i++) k.plain.tri([ring[0][0], CORNER.up, ring[0][1]], [ring[i + 1][0], CORNER.up, ring[i + 1][1]], [ring[i][0], CORNER.up, ring[i][1]], 0xe9e2d2);
  for (let i = 0; i < ring.length; i++) { const [F, l] = between(ring[i], ring[(i + 1) % ring.length]); box(k.plain, F, 0, l, CORNER.up - 0.3, CORNER.up + 0.3, -0.3, 0.44, 0xdfae38); }
  for (const x of [1414, 1421, 1428]) for (const z of [1288, 1296.5]) k.lamp.box(x - m.at.x, CORNER.up - 0.06, z - m.at.z, 0.7, 0.08, 0.7, 0, 0xffe2ac);
  b.light(0xffc870, 10, 20, 1421 - m.at.x, 4.2, 1294 - m.at.z, 0);
  for (const [x, z] of CORNER.posts) {
    const P = new Frame(x - m.at.x, z - m.at.z, 0);
    box(k.plain, P, -0.4, 0.4, 0, CORNER.up, -0.4, 0.4, 0xdad3c5, false);
    box(k.plain, P, -0.5, 0.5, 0, 1.1, -0.5, 0.5, 0xdfae38);
    solid(b, P, -0.5, 0.5, -0.5, 0.5, 0, CORNER.up);
  }
  // the blade on the west side, both its faces painted
  const W = framed(K36, m);
  const cell = k.art.cell(230, 1000, blade);
  for (const [T, s] of [[W.turn(7, 0, 3), -1], [W.turn(7, 0, 1), 1]] as const) hangCell(k.art, cell, T, s * -1.7, 7.4, 2.8, 12.2, 0.32);
  box(k.plain, W, 6.72, 7.28, 7.8, 19, 0.75, 2.6, 0xb8902c);
  for (const y of [9, 13, 17.6]) box(k.metal, W, 6.94, 7.06, y, y + 0.12, 0, 0.8, 0x6a5a34);
  b.light(0xffb040, 5, 14, ...W.p(7, 9, 4.4), 0);
}

/** The Candlewood's blue arch: two piers and a peak, three metres before the wall; through it you see the wall and its windows. */
function candlewood(b: DistrictBuilder, k: Kit, m: Inn): void {
  const [F, u, d] = [framed(CA, m).at(20.2, 0), 6.3, 3];
  const [blue, trim] = [0x7da2bc, 0xf2eee4];
  plate(k.plain, F, [[-u, 0], [-4.15, 0], ...arc(0, 8, 4.15, 4.15, Math.PI, 0, 14), [4.15, 0], [u, 0], [u, 13.2], [0, 16.2], [-u, 13.2]], d, blue, d + 0.4, 0x6a8fab);
  for (const s of [-1, 1]) {
    solid(b, F, s > 0 ? 4.15 : -u, s > 0 ? u : -4.15, 0, d, 0, 13);
    const [a, y] = [s * (u + 0.35), 13.05];
    // the peak's pale edge, and the roof behind it
    for (const [v0, v1, h, c] of [[d + 0.3, d - 0.1, 0.45, trim], [d - 0.1, -4, 0.2, 0x7d8082]] as const) {
      const [p, q] = [[a, y] as const, [0, 16.22] as const];
      const top: P3[] = s > 0 ? [[p[0], p[1] + h, v0], [p[0], p[1] + h, v1], [q[0], q[1] + h, v1], [q[0], q[1] + h, v0]] : [[q[0], q[1] + h, v0], [q[0], q[1] + h, v1], [p[0], p[1] + h, v1], [p[0], p[1] + h, v0]];
      sheetOf(c === trim ? k.plain : k.roof, F, ...(top as [P3, P3, P3, P3]), c);
      if (c === trim) sheetOf(k.plain, F, ...(((s > 0 ? [[q[0], q[1], v0], [p[0], p[1], v0], [p[0], p[1] + h, v0], [q[0], q[1] + h, v0]] : [[p[0], p[1], v0], [q[0], q[1], v0], [q[0], q[1] + h, v0], [p[0], p[1] + h, v0]]) as P3[]) as [P3, P3, P3, P3]), c);
    }
    box(k.plain, F, s * u - 0.25, s * u + 0.25, 12.9, 13.3, -0.4, d + 0.2, trim);
  }
  plate(k.plain, F, arc(0, 14.4, 0.62, 0.62, 0, Math.PI * 2, 16).slice(0, 16), d + 0.05, 0x54748c, 0.04, trim);
  b.light(0xbfdcff, 5, 12, ...F.p(0, 9, 2), 0);
}

export const STRIP_EXTRA: Readonly<Record<string, InnExtra>> = { 'mgm-conference': mgm, 'caesars-studios': tent, ahern, 'springhill-convention': springhill, 'club-36': club, 'candlewood-convention': candlewood };
