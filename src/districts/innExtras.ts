// What only one of the houses of heroInns.district.ts has: the Bunkhouse's roof of split logs, its porch, its fan windows and the lamps over its yard.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import type { P2, P3 } from './heroFaces.ts';
import { Frame, box, bulbs, hangCell, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import type { InnExtra } from './innKit.ts';
import type { Inn } from './innPlan.ts';
import type { Front } from './motelTownPlan.ts';
import { STRIP_EXTRA } from './innStripExtras.ts';
import { JUSTICE_EXTRA } from './justiceExtras.ts';
import { HEAVY, SERIF, SLAB, fill } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { PARADISE_EXTRA } from './innParadiseExtras.ts';
import { PARK_EXTRA } from './innParkExtras.ts';
import { TOWN_PLACE_EXTRA } from './innTownExtras.ts';
import { SMALL_EXTRA } from './smallStripExtras.ts';
import { BK } from './townHousesPlan.ts';

/** A front of the plan in a district's own metres. */
const framed = (q: Front, m: Inn): Frame => {
  const [x, z] = q.at(0, 0);
  return new Frame(x - m.at.x, z - m.at.z, q.yaw);
};
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, font: string, c: string, wide = Infinity): void => {
  g.font = font.replace('100px', `${Math.round(px)}px`);
  g.fillStyle = c;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x, y, wide);
};

const swing: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#5a1c16' : '#7a231c', 0, 0, w, h);
  for (const i of [0, 1]) {
    const x = (i * w) / 2;
    fill(g, dark ? '#38100c' : '#5a1812', x + 3, 3, w / 2 - 6, h - 6);
    fill(g, dark ? '#6a2018' : '#8a2a20', x + 8, 8, w / 2 - 16, h - 16);
    // black glass with gold scrolls
    fill(g, '#15110e', x + w * 0.09, h * 0.14, w * 0.32, h * 0.36);
    g.strokeStyle = dark ? '#ffcf6a' : '#c8a04a';
    g.lineWidth = 3;
    g.strokeRect(x + w * 0.105, h * 0.155, w * 0.29, h * 0.33);
    text(g, 'BUNKHOUSE', x + w * 0.25, h * 0.25, 13, SERIF, g.strokeStyle as string, w * 0.26);
    text(g, 'SALOON', x + w * 0.25, h * 0.35, 11, SERIF, g.strokeStyle as string, w * 0.24);
    fill(g, '#c9c4b8', x + 10, h * 0.86, w / 2 - 20, h * 0.1);
  }
  for (const s of [-1, 1]) fill(g, '#d9d4c8', w / 2 + s * 9 - 3, h * 0.5, 6, h * 0.14);
};
/** A half-round fan over a painted board. */
const fan = (says: readonly string[], ink: string): Paint => (g, w, h, dark) => {
  const [cx, cy, r] = [w / 2, h * 0.55, w * 0.46];
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#efe2c4';
  g.beginPath();
  g.arc(cx, cy, w * 0.5, Math.PI, 0);
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.fill();
  for (let i = 0; i < 8; i++) {
    const [a, c] = [Math.PI + (i * Math.PI) / 8 + 0.05, Math.PI + ((i + 1) * Math.PI) / 8 - 0.05];
    g.fillStyle = dark ? '#d99a4e' : '#7b5a45';
    g.beginPath();
    g.arc(cx, cy, r, a, c);
    g.arc(cx, cy, r * 0.32, c, a, true);
    g.fill();
  }
  fill(g, dark ? '#1a1512' : '#f2e6cc', w * 0.05, h * 0.6, w * 0.9, h * 0.35);
  says.forEach((s, i) => text(g, s, w / 2, h * (0.6 + (0.35 * (i + 0.5)) / says.length), (h * 0.27) / says.length, SLAB, dark ? '#f0e0b8' : ink, w * 0.84));
};
const marquee: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = dark ? '#b8501e' : '#c8622c';
  g.beginPath();
  g.moveTo(w * 0.02, h * 0.3);
  g.quadraticCurveTo(w * 0.5, -h * 0.04, w * 0.98, h * 0.1);
  g.lineTo(w * 0.97, h * 0.92);
  g.quadraticCurveTo(w * 0.5, h * 0.98, w * 0.03, h * 0.98);
  g.fill();
  g.save();
  g.translate(w / 2, h * 0.42);
  g.rotate(-0.05);
  g.lineJoin = 'round';
  g.lineWidth = 16;
  g.strokeStyle = '#5a2412';
  g.font = `900 ${Math.round(h * 0.4)}px 'Rockwell Extra Bold', Rockwell, Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.strokeText('BUNKHOUSE', 0, 0, w * 0.88);
  g.fillStyle = '#ffd98c';
  g.fillText('BUNKHOUSE', 0, 0, w * 0.88);
  g.restore();
  text(g, 'SALOON', w * 0.5, h * 0.71, h * 0.18, SERIF, '#ffe9bc', w * 0.4);
  text(g, 'DOWNTOWN LAS VEGAS', w * 0.5, h * 0.87, h * 0.1, HEAVY, '#ffe9bc', w * 0.6);
};
const bill: Paint = (g, w, h, dark) => {
  fill(g, '#121212', 0, 0, w, h);
  const ink = dark ? '#fff6dc' : '#e6e2d6';
  text(g, 'BUNKHOUSE LIVE', w / 2, h * 0.13, h * 0.15, SLAB, ink, w * 0.9);
  ['THU  OPEN MIC, NO CATS ON THE MIC', 'FRI  THE FREMONT ALLEY FIVE', 'SAT  DUSTY AND THE BOOTS', 'SUN  SLOW BANJO, FAST FEET', 'POKER ALL NIGHT · KITCHEN TILL TWO'].forEach((s, i) => text(g, s, w / 2, h * (0.32 + i * 0.145), h * 0.092, HEAVY, ink, w * 0.92));
};

/** A plant of thick blue leaves. */
function agave(k: Kit, x: number, z: number, s: number): void {
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const [out, up] = [s * (0.5 + (i % 3) * 0.2), s * (0.95 - (i % 3) * 0.28)];
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const w = s * 0.13;
    k.plain.tri([x - dz * w, 0.02, z + dx * w], [x + dz * w, 0.02, z - dx * w], [x + dx * out, up, z + dz * out], 0x7f9c86);
    k.plain.tri([x + dz * w, 0.02, z - dx * w], [x - dz * w, 0.02, z + dx * w], [x + dx * out, up, z + dz * out], 0x6d8a76);
  }
}

function bunkhouse(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(BK, m);
  const r = makeRng(hashString('bunkhouse'));
  const wood = (): number => [0x8a7862, 0x7a6a56, 0x9a8a72, 0x6e5e4c][Math.floor(r() * 4)];
  const [L, D] = [BK.l, 26.1];
  // split logs all round the roof's edge, leaning in
  const row = (E: Frame, l: number): void => {
    const n = Math.round(l / 0.34);
    for (let i = 0; i <= n; i++) { const u = (i / n) * l; k.plain.bar(E.p(u, 3.42 + r() * 0.08, 0.42), E.p(u + (r() - 0.5) * 0.06, 5.05 + r() * 0.3, -0.62), 0.33, wood()); }
    box(k.plain, E, 0.75, l - 0.75, 3.5, 4.9, -1, -0.34, 0x4a3b2c);
  };
  row(F, L);
  row(F.turn(L, 0, 1), D);
  row(F.turn(0, -D, 3), D);
  box(k.plain, F, -0.1, L + 0.1, 3.5, 4.9, -D, -D + 0.3, 0xb8593c);
  // the sign on the logs, on two iron legs
  hangCell(k.art, k.art.cell(560, 230, marquee), F, 4.2, 3.95, 4.6, 1.95, 0.62);
  box(k.plain, F, 2.3, 6.1, 4.1, 5.5, 0.46, 0.6, 0x7a3a1c);
  for (const u of [2.8, 5.6]) k.metal.bar(F.p(u, 4.2, 0.5), F.p(u, 4.7, -0.5), 0.06, 0x2a2622);
  for (const u of [3, 4.2, 5.4]) box(k.lamp, F, u - 0.1, u + 0.1, 3.84, 3.92, 0.9, 1.05, 0xffe6b0, false);
  b.light(0xffd9a0, 2.6, 9, ...F.p(4.2, 3.7, 2.4), 0);
  // the porch: a boarded floor, log posts with braces, a roof of split logs that falls to the street
  const [u0, u1, v1] = [1.6, 8.4, 2.1];
  for (const u of [u0 + 0.2, 5.9, u1 - 0.2]) {
    k.plain.bar(F.p(u, 0, v1 - 0.2), F.p(u, 2.75, v1 - 0.2), 0.2, 0x8a5a34);
    solid(b, F, u - 0.12, u + 0.12, v1 - 0.32, v1 - 0.08, 0, 2.7);
    for (const s of [-1, 1]) if (u + s * 0.7 > u0 && u + s * 0.7 < u1) k.plain.bar(F.p(u, 2.1, v1 - 0.2), F.p(u + s * 0.62, 2.72, v1 - 0.2), 0.12, 0x8a5a34);
  }
  k.plain.bar(F.p(u0 - 0.3, 2.78, v1 - 0.2), F.p(u1 + 0.3, 2.78, v1 - 0.2), 0.2, 0x7a4e2c);
  for (let u = u0 - 0.2; u <= u1 + 0.25; u += 0.3) k.plain.bar(F.p(u, 3.32, 0), F.p(u, 2.88, v1 + 0.25), 0.27, wood());
  solid(b, F, u0 - 0.3, u1 + 0.3, 0, v1 + 0.2, 2.72, 3.3);
  box(k.plain, F, u0 - 0.1, u1 + 0.1, 0, 0.05, 0, v1, 0x9a8468, false);
  box(k.lamp, F, 4.8, 5.1, 2.5, 2.62, 0.9, 1.2, 0xffd9a0);
  b.light(0xffcf90, 3, 8, ...F.p(4.9, 2.4, 1.3), 0);
  // the red doors, a poster box beside them, an OPEN tube
  hangCell(k.art, k.art.cell(260, 300, swing), F, 4.1, 0.06, 2, 2.35, 0.06);
  for (const [a, c] of [[3, 3.1], [5.1, 5.2]] as const) box(k.plain, F, a, c, 0, 2.5, 0, 0.12, 0x5a3a24);
  box(k.plain, F, 3, 5.2, 2.41, 2.55, 0, 0.12, 0x5a3a24);
  hangCell(k.art, k.art.cell(200, 220, (g, w, h, dark) => { fill(g, dark ? '#3a332a' : '#d9d2c0', 0, 0, w, h); for (let i = 0; i < 6; i++) fill(g, ['#7a2c22', '#2c4a5a', '#c8a04a', '#4a5a34', '#8a4a6a', '#30302e'][i], 10 + (i % 3) * 62, 12 + Math.floor(i / 3) * 104, 54, 92); }), F, 6.7, 1, 1.3, 1.4, 0.06);
  // an iron rail before the porch, open at its right end; a wagon wheel leans on it
  const rail: P2[] = [[u0 - 0.6, 0.2], [u0 - 0.6, v1 + 0.55], [7.1, v1 + 0.55]];
  for (let i = 1; i < rail.length; i++) {
    const [p, q] = [rail[i - 1], rail[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.round(l / 0.16);
    for (let j = 0; j <= n; j++) { const [u, v] = [p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]; k.metal.bar(F.p(u, 0, v), F.p(u, 1.05, v), 0.022, 0x2a2622); }
    for (const y of [0.12, 1.05]) k.metal.bar(F.p(p[0], y, p[1]), F.p(q[0], y, q[1]), 0.045, 0x2a2622);
    solid(b, F, Math.min(p[0], q[0]) - 0.05, Math.max(p[0], q[0]) + 0.05, Math.min(p[1], q[1]) - 0.05, Math.max(p[1], q[1]) + 0.05, 0, 1.05);
  }
  for (let i = 0; i < 16; i++) {
    const [a, c] = [(i * Math.PI) / 8, ((i + 1) * Math.PI) / 8];
    const at = (t: number, s: number): P3 => F.p(2 + Math.cos(t) * s, 0.52 + Math.sin(t) * s, v1 + 0.68);
    k.plain.bar(at(a, 0.5), at(c, 0.5), 0.07, 0x5a4634);
    if (i % 2 === 0) k.plain.bar(at(a, 0.06), at(a, 0.48), 0.04, 0x5a4634);
  }
  // fan windows: one each side of the porch, five along the yard, four on the other side
  const N = F.turn(L, 0, 1);
  const S = F.turn(0, -D, 3);
  const cells = [['LIVE', 'MUSIC'], ['BATTLE', 'BORN'], ['COLD', 'BEER'], ['VIDEO', 'POKER'], ['EST. 1953']].map((t, i) => k.art.cell(230, 250, fan(t, ['#7a231c', '#1c1a18', '#2c4a5a', '#7a231c', '#5a3a24'][i])));
  const pane = (E: Frame, u: number, i: number): void => {
    hangCell(k.art, cells[i % cells.length], E, u, 0.85, 1.9, 2.05, 0.05);
    box(k.plain, E, u - 1, u + 1, 0.72, 0.86, 0, 0.16, 0xe8dcc0);
  };
  pane(F, 10.6, 1);
  text0(k, F, 10.6);
  for (const [i, u] of [5.4, 9.6, 13.8, 18, 22.2].entries()) pane(N, u, i);
  for (const [i, u] of [4, 9.4, 15, 20.6].entries()) pane(S, u, i + 2);
  for (const [E, us] of [[N, [3.2, 7.5, 11.7, 15.9, 20.1]], [S, [6.7, 17.8]]] as const) for (const u of us) { box(k.lamp, E, u - 0.12, u + 0.12, 3.02, 3.14, 0.12, 0.34, 0xffe2b0); box(k.plain, E, u - 0.16, u + 0.16, 3.14, 3.2, 0, 0.38, 0x2a2622); }
  b.light(0xffd8a0, 6, 12, ...N.p(9.6, 2.9, 2.4), 0);
  // the yard to the right of it: lamps on wires, a tree in a box of boards, tables to stand at, barrels
  const Y = F.turn(L, 0, 1);
  const poles: P2[] = [[1.4, 9.6], [9.4, 10], [17.4, 9.8], [25, 9.4]];
  for (const [u, v] of poles) { k.plain.bar(Y.p(u, 0, v), Y.p(u, 4.4, v), 0.14, 0x6a4a30); solid(b, Y, u - 0.1, u + 0.1, v - 0.1, v + 0.1, 0, 4.4); }
  poles.forEach(([u, v], i) => {
    for (const to of [u - 1, u + 6.6]) if (to > 0 && to < D) {
      const [p, q] = [Y.g(u, v), Y.g(to, 0.3)];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const W = new Frame(p[0], p[1], Math.atan2(-(q[1] - p[1]) / l, (q[0] - p[0]) / l));
      const line = Array.from({ length: 11 }, (_, j): P2 => [(j / 10) * l, 4.3 - Math.sin((j / 10) * Math.PI) * 0.55]);
      for (let j = 1; j < line.length; j++) k.metal.bar(W.p(...line[j - 1], 0), W.p(...line[j], 0), 0.015, 0x1c1c1e);
      bulbs(k.lamp, W, line, 0, 0.8, 0.055);
    }
    if (i) for (let j = 1; j <= 8; j++) k.lamp.box(...Y.p(poles[i - 1][0] + ((u - poles[i - 1][0]) * j) / 9, 4.35 - Math.sin((j / 9) * Math.PI) * 0.4, (v + poles[i - 1][1]) / 2), 0.11, 0.11, 0.11, 0, 0xffe2a0);
  });
  b.light(0xffd8a0, 5, 13, ...Y.p(13, 4, 6), 0);
  for (const [u, v] of [[6, 5], [14.6, 6.6], [19.6, 4.4]] as const) {
    k.plain.bar(Y.p(u, 0, v), Y.p(u, 1.02, v), 0.16, 0x5a4634);
    box(k.plain, Y, u - 0.45, u + 0.45, 1.02, 1.1, v - 0.45, v + 0.45, 0x8a6a48);
    solid(b, Y, u - 0.4, u + 0.4, v - 0.4, v + 0.4, 0, 1.1);
  }
  for (const [u, v] of [[2.2, 1], [3, 1.2], [23.6, 1.1]] as const) {
    const [x, z] = Y.g(u, v);
    k.plain.post(x, z, 0.3, 0, 0.45, 0x6a4a30, 10, 0.34);
    k.plain.post(x, z, 0.34, 0.45, 0.9, 0x6a4a30, 10, 0.3);
    b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 0.9, true);
  }
  for (const [s, e] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) box(k.plain, Y, 10.6 + s * 0.9 - (e ? 0.94 : 0.05), 10.6 + s * 0.9 + (e ? 0.94 : 0.05), 0, 0.5, 5.6 + e * 0.9 - (s ? 0.94 : 0.05), 5.6 + e * 0.9 + (s ? 0.94 : 0.05), 0x7a5a3c);
  solid(b, Y, 9.65, 11.55, 4.65, 6.55, 0, 0.5, false);
  // the bill of the week on a black wall by the pavement, on the other side
  box(k.plain, F, -7.6, -1.6, 0, 2.2, -1.2, -1, 0x141414);
  solid(b, F, -7.6, -1.6, -1.2, -1, 0, 2.2);
  hangCell(k.art, k.art.cell(560, 200, bill), F, -4.6, 0.12, 5.7, 2, -0.98);
  box(k.lamp, F, -7, -2.2, 0.04, 0.1, -0.8, -0.7, 0xffe6b0, false);
  for (const [u, v, s] of [[0.2, 3.2, 0.6], [1.4, 3.4, 0.5], [2.8, 3.3, 0.62], [9.6, 1.2, 0.5], [11.8, 1.3, 0.62], [-1, 1.4, 0.5]] as const) agave(k, ...F.g(u, v), s);
  for (let i = 0; i < 11; i++) { const [x, z] = F.g(8.9 + r() * 3.8, 1.9 + r() * 0.8); const s = 0.22 + r() * 0.24; k.plain.box(x, s * 0.4, z, s * 1.6, s, s * 1.3, r() * 3, [0x8a6a50, 0x9a7a5c, 0x7a5c46][i % 3]); }
}
/** The number over the window. */
function text0(k: Kit, F: Frame, u: number): void {
  for (const [i, n] of ['1', '2', '4'].entries()) hangCell(k.art, k.art.cell(40, 60, (g, w, h) => { g.clearRect(0, 0, w, h); text(g, n, w / 2, h / 2, 54, SLAB, '#d8d2c4'); }), F, u - 0.5 + i * 0.5, 3.02, 0.28, 0.4, 0.05);
}

export const INN_EXTRA: Readonly<Record<string, InnExtra>> = { bunkhouse, ...JUSTICE_EXTRA, ...STRIP_EXTRA, ...SMALL_EXTRA, ...PARK_EXTRA, ...PARADISE_EXTRA, ...TOWN_PLACE_EXTRA };
