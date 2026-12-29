// What only one of the small places of smallStripPlan.ts has, after photographs: the IHOP's ribbed walls, its glass corner and its board on a tower, the plaza's arches,
// the chapel's tower and awnings and the summerhouse in its garden, the store's round corner of glass bricks, Bajamar's windows and its sign on a pole.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { P2 } from './heroFaces.ts';
import { Frame, box, hangCell, sheetOf, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import type { InnExtra } from './innKit.ts';
import type { Inn } from './innPlan.ts';
import type { Front } from './motelTownPlan.ts';
import { HEAVY, SANS, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { BN, BW, IA, IB, NJ, OC, PZ, SA, SB, VV } from './smallStripPlan.ts';

const framed = (q: Front, m: Inn): Frame => { const [x, z] = q.at(0, 0); return new Frame(x - m.at.x, z - m.at.z, q.yaw); };

/** A room behind glass: lamps, tables or shelves, the frames before them; a coloured foot and a poster along the bottom if there is one. */
const window = (panes: number, frame: string, poster?: readonly [string, string, string], foot?: string): Paint => (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#ffdf9e' : '#39424a');
  s.addColorStop(1, dark ? '#b8783a' : '#1c2126');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < panes * 2; i++) { const x = ((i + 0.5) * w) / (panes * 2); disc(g, dark ? '#fff6dc' : '#8d9598', x, h * 0.16, h * 0.035); fill(g, dark ? '#5a3820' : '#0f1316', x - w / panes / 6, h * 0.66, w / panes / 3, h * 0.05); fill(g, dark ? '#4a2c18' : '#0c0f12', x - 2, h * 0.7, 4, h * 0.3); }
  if (foot) fill(g, foot, 0, h * 0.76, w, h * 0.24);
  if (poster) { fill(g, poster[1], 0, h * 0.66, w, h * 0.3); type(g, poster[0], w / 2, h * 0.815, w * 0.8, h * 0.2, { font: SANS, color: poster[2] }); }
  for (let i = 0; i <= panes; i++) fill(g, frame, (i * w) / panes - 3, 0, 6, h);
  for (const y of [0, h - 5]) fill(g, frame, 0, y, w, 5);
};
const ihop: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#1f6ad8' : '#1a5cb4', 0, 0, w, h);
  type(g, 'IHOP', w / 2, h * 0.4, w * 0.8, h * 0.44, { font: HEAVY, color: '#ffffff' });
  g.strokeStyle = dark ? '#ff5040' : '#d8302a';
  g.lineWidth = h * 0.06;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(w / 2, h * 0.42, w * 0.32, 0.35 * Math.PI * 0.6, Math.PI - 0.35 * Math.PI * 0.6);
  g.stroke();
};
const bolt = (flip: boolean): Paint => (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  g.save();
  if (flip) { g.translate(w, 0); g.scale(-1, 1); }
  g.fillStyle = dark ? '#ff3a30' : '#d02428';
  g.beginPath();
  for (const [x, y] of [[0.36, 0], [0.86, 0], [0.96, 0.62], [0.62, 0.66], [0.6, 0.46], [0.38, 0.72], [0.52, 0.86], [0.04, 0.98], [0.06, 0.5], [0.2, 0.62], [0.5, 0.28]] as const) g.lineTo(w * x, h * y);
  g.fill();
  g.restore();
};
/** Where the wall over a ground floor stands: what hangs on it hangs before this. */
const OUT = 0.34;
/** Ribbed metal on a wall; the windows hang before it. */
function ribs(k: Kit, F: Frame, u0: number, u1: number, y1: number, c: number): void {
  box(k.plain, F, u0, u1, 0, y1, 0, OUT + 0.04, c);
  for (let y = 0.2; y < y1 - 0.05; y += 0.3) box(k.plain, F, u0, u1, y, y + 0.1, OUT + 0.04, OUT + 0.075, 0xc6ced6, false);
}
function pancakes(b: DistrictBuilder, k: Kit, m: Inn): void {
  const [A, B] = [framed(IA, m), framed(IB, m)];
  const [GREY, RED, NAVY] = [0xa4afbc, 0xc4242c, 0x1c2c58];
  ribs(k, A, 0.8, 13.3, 4.15, GREY);
  ribs(k, B, 4.8, 28.8, 4.15, GREY);
  const glass = window(6, '#e8ecee');
  hangCell(k.art, k.art.cell(500, 110, glass), A, 7.2, 0.9, 10.4, 2.3, OUT + 0.09);
  hangCell(k.art, k.art.cell(500, 110, glass), B, 14.6, 0.9, 10.4, 2.3, OUT + 0.09);
  box(k.plain, A, 1.8, 12.6, 3.2, 3.42, 0.3, 0.75, RED);
  box(k.plain, B, 9.2, 20.6, 3.2, 3.42, 0.3, 0.85, RED);
  box(k.plain, B, 20, 20.6, 0, 3.2, 0.3, 0.85, RED);
  // the round corner: glass to four metres, a blue drum over it whose top is cut askew
  const [cu, cv, r, n] = [IA.l - 1.9, -1.9, 3.1, 24];
  const pane = k.art.cell(70, 260, window(2, '#eef1f3'));
  for (let i = 0; i < n; i++) {
    const at = (j: number): [number, number, number] => { const a = (j / n) * Math.PI * 2; return [cu + Math.sin(a) * r, cv + Math.cos(a) * r, 7.9 + Math.sin(a - 0.6) * 0.7]; };
    const [[u0, v0, t0], [u1, v1, t1]] = [at(i), at(i + 1)];
    sheetOf(k.plain, A, [u0, 4.3, v0], [u1, 4.3, v1], [u1, t1, v1], [u0, t0, v0], NAVY);
    k.plain.tri(A.p(cu, 7.9, cv), A.p(u0, t0, v0), A.p(u1, t1, v1), 0x2c3a5c);
    const [p, q] = [A.g(u0, v0), A.g(u1, v1)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const S = new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]) / l, (q[0] - p[0]) / l));
    if (i < 14 || i > 22) hangCell(k.art, pane, S, 0, 0, l, 4.3, 0.01);
  }
  for (const y of [4.3, 7]) box(k.plain, A, cu - 0.1, cu + 0.1, y, y + 0.12, cv + r, cv + r + 0.03, 0xdfe4ea, false);
  solid(b, A, cu - 2.4, cu + 2.4, cv - 2.4, cv + 2.4, 0, 7.6);
  solid(b, A.turn(cu, cv, 0.5), -2.4, 2.4, -2.4, 2.4, 0, 7.6);
  // the tower with the board, a red arrow bent round to the door
  const [t0, t1] = [13.5, 15.4];
  box(k.plain, A, t0, t1, 0, 8.4, 0, 1.6, GREY);
  for (let y = 0.4; y < 8.3; y += 0.4) box(k.plain, A, t0 - 0.03, t1 + 0.03, y, y + 0.12, 0, 1.63, 0xc6ced6, false);
  solid(b, A, t0, t1, 0, 1.6, 0, 8.4);
  const um = (t0 + t1) / 2;
  box(k.plain, A, um - 0.28, um + 0.28, 8.5, 12.4, -1.1, 3.1, 0x15488e);
  const board = k.art.cell(300, 280, ihop);
  for (const [q, s] of [[1, -1], [3, 1]] as const) {
    const T = A.turn(um, 1, q);
    hangCell(k.art, board, T, 0, 8.6, 4, 3.7, 0.31);
    hangCell(k.art, k.art.cell(180, 200, bolt(s > 0)), T, s * -0.4, 5.6, 2.8, 3, 1.02);
  }
  b.light(0x9ab8ff, 6, 14, ...A.p(cu, 5, 3.4), 0);
  b.light(0xffd8a0, 4, 12, ...B.p(9, 3, 3), 0);
  for (const f of PZ) arcade(b, k, framed(f, m), f.l);
}
/** A walk of white arches under a roof of red tiles before a row of shops. */
function arcade(b: DistrictBuilder, k: Kit, F: Frame, l: number): void {
  const n = Math.round((l - 1) / 4.4);
  const step = (l - 1) / n;
  const [v, top, c] = [2.9, 4.1, 0xf1eee6];
  for (let i = 0; i <= n; i++) {
    const u = 0.5 + i * step;
    box(k.plain, F, u - 0.24, u + 0.24, 0, 2.7, v - 0.24, v + 0.24, c, false);
    solid(b, F, u - 0.24, u + 0.24, v - 0.24, v + 0.24, 0, top);
    if (i === n) continue;
    const [a, r] = [u + 0.24, step - 0.48];
    const arc = Array.from({ length: 9 }, (_, j): P2 => [a + (r * j) / 8, 2.7 + Math.sin((j / 8) * Math.PI) * 0.95]);
    for (const s of [1, -1]) for (let j = 1; j < 9; j++) {
      const [p, q] = s > 0 ? [arc[j - 1], arc[j]] : [arc[j], arc[j - 1]];
      sheetOf(k.plain, F, [p[0], p[1], v + s * 0.24], [q[0], q[1], v + s * 0.24], [q[0], top, v + s * 0.24], [p[0], top, v + s * 0.24], c);
      if (s > 0) sheetOf(k.plain, F, [q[0], q[1], v + 0.24], [p[0], p[1], v + 0.24], [p[0], p[1], v - 0.24], [q[0], q[1], v - 0.24], 0xdcd8ce);
    }
    for (const w of [u - 0.24, u + step - 0.24]) for (const s of [1, -1]) box(k.plain, F, w, w + 0.48, 2.7, top, v + s * 0.24 - 0.01, v + s * 0.24, c, false);
  }
  sheetOf(k.plain, F, [0, top, v + 0.6], [l, top, v + 0.6], [l, 5.1, 0], [0, 5.1, 0], 0xa8452e);
  sheetOf(k.plain, F, [l, top - 0.02, v + 0.6], [0, top - 0.02, v + 0.6], [0, 4.9, 0], [l, 4.9, 0], 0xcfc8ba);
  for (let u = 0.4; u < l; u += 0.8) k.plain.bar(F.p(u, top + 0.03, v + 0.6), F.p(u, 5.13, 0.02), 0.12, 0x963a26);
  box(k.plain, F, 0, l, top - 0.12, top + 0.06, v + 0.5, v + 0.62, 0xe6e1d6);
  solid(b, F, 0, l, 0, v + 0.6, top, 4.5, false);
  for (let i = 1; i < n; i += 2) box(k.lamp, F, 0.5 + i * step - 0.14, 0.5 + i * step + 0.14, 3.7, 3.95, 1.3, 1.58, 0xffe2ae);
  for (const s of [0.25, 0.75]) b.light(0xffdca4, 4, 14, ...F.p(l * s, 3.4, 2), 0);
}

function ocha(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(OC, m);
  const pic = k.art.cell(240, 210, window(2, '#26262a', ['THAI FOOD', '#c8332c', '#ffffff']));
  for (const [u, w] of [[4.4, 3.4], [16.2, 3.2], [20.4, 2.4]] as const) { hangCell(k.art, pic, F, u, 0.8, w, 2.7, 0.04); box(k.plain, F, u - w / 2 - 0.1, u + w / 2 + 0.1, 0.66, 0.8, 0, 0.14, 0xa87e46); }
  box(k.plain, F, 9.5, 12.9, 4, 4.5, 0, OUT + 0.08, 0x1f5a5a);
  hangCell(k.art, k.art.cell(300, 44, (g, w, h) => { fill(g, '#1f5a5a', 0, 0, w, h); type(g, 'THAI CUISINE', w / 2, h / 2, w * 0.9, h * 0.8, { font: SANS, color: '#dff0e4' }); }), F, 11.2, 4.02, 3.3, 0.46, OUT + 0.1);
  box(k.lamp, F, 7.9, 8.1, 3.1, 3.4, 0, 0.16, 0xffe0a8);
  b.light(0xff9ab0, 3, 9, ...F.p(11.2, 4.6, 2.2), 0);
}

const oak: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#3a2614' : '#5a3e26', 0, 0, w, h);
  for (const i of [0, 1]) for (const j of [0, 1, 2]) { fill(g, dark ? '#2a1a0c' : '#46301c', w * (0.06 + i * 0.48), h * (0.05 + j * 0.31), w * 0.4, h * 0.27); fill(g, dark ? '#4a3018' : '#6a4a2e', w * (0.1 + i * 0.48), h * (0.08 + j * 0.31), w * 0.32, h * 0.21); }
  for (const s of [-1, 1]) disc(g, '#c8a050', w / 2 + s * w * 0.05, h * 0.52, w * 0.018);
};
function chapel(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(VV, m);
  // the tower's front comes down to the ground
  for (const [u0, u1, y] of [[1, 2.4, 1.5], [2.4, 4.8, 2.7], [4.8, 6.2, 1.5]] as const) box(k.plain, F, u0, u1, y, 3.8, 0, 0.3, 0xcba468, false);
  box(k.plain, F, 2.7, 4.5, 7.4, 8.4, 0.3, OUT, 0x2a1e14, false);
  for (let i = 0; i < 6; i++) { const [a, c] = [(i / 6) * Math.PI, ((i + 1) / 6) * Math.PI]; k.plain.tri(F.p(3.6, 8.4, OUT), F.p(3.6 + Math.cos(a) * 0.9, 8.4 + Math.sin(a) * 0.8, OUT), F.p(3.6 + Math.cos(c) * 0.9, 8.4 + Math.sin(c) * 0.8, OUT), 0x2a1e14); }
  const wood = k.art.cell(150, 200, oak);
  for (const u of [3.6, 11]) {
    hangCell(k.art, wood, F, u, 0.02, 1.9, 2.5, 0.14);
    box(k.plain, F, u - 1.15, u + 1.15, 2.52, 2.66, 0, 0.2, 0x4a3420);
    // a round black awning
    for (let i = 0; i < 5; i++) {
      const p = (j: number): P2 => { const a = (j / 5) * (Math.PI / 2); return [2.75 + Math.sin(a) * 0.75, Math.cos(a) * 1.1]; };
      const [[y0, v0], [y1, v1]] = [p(i), p(i + 1)];
      sheetOf(k.plain, F, [u - 1.4, y0, v0], [u + 1.4, y0, v0], [u + 1.4, y1, v1], [u - 1.4, y1, v1], 0x1e1d20);
      sheetOf(k.plain, F, [u + 1.4, y0 - 0.02, v0], [u - 1.4, y0 - 0.02, v0], [u - 1.4, y1 - 0.02, v1], [u + 1.4, y1 - 0.02, v1], 0x2c2a2c);
      for (const s of [-1, 1]) k.plain.tri(F.p(u + s * 1.4, 2.75, 0), s > 0 ? F.p(u + 1.4, y0, v0) : F.p(u - 1.4, y1, v1), s > 0 ? F.p(u + 1.4, y1, v1) : F.p(u - 1.4, y0, v0), 0x1e1d20);
    }
  }
  // the ends of the roof beams
  for (const [u0, u1, y] of [[1.6, 6, 10.1], [13.6, VV.l - 0.3, 6.45]] as const) for (let u = u0; u < u1; u += 0.9) box(k.plain, F, u - 0.11, u + 0.11, y, y + 0.22, 0, 0.62, 0x5a3e26);
  // the summerhouse in the garden: six white posts and a pointed roof
  const [cx, cz, r] = [2189.4 - m.at.x, -4605.4 - m.at.z, 2.2];
  for (let i = 0; i < 6; i++) {
    const at = (j: number, q = r): P2 => [cx + Math.sin((j / 6) * Math.PI * 2) * q, cz + Math.cos((j / 6) * Math.PI * 2) * q];
    const [p, q] = [at(i), at(i + 1)];
    k.plain.box(p[0], 1.35, p[1], 0.14, 2.7, 0.14, (i / 6) * Math.PI * 2, 0xf4f2ec);
    if (i !== 1) b.collider(p[0] - 0.1, p[0] + 0.1, p[1] - 0.1, p[1] + 0.1, 0, 2.7, true);
    const [o, s] = [at(i, r + 0.35), at(i + 1, r + 0.35)];
    k.plain.tri([o[0], 2.7, o[1]], [s[0], 2.7, s[1]], [cx, 4.2, cz], i % 2 ? 0xefece4 : 0xe4e0d6);
    k.plain.tri([s[0], 2.68, s[1]], [o[0], 2.68, o[1]], [cx, 4.18, cz], 0xd8d4c8);
    if (i !== 0) for (const y of [0.5, 0.9]) k.plain.bar([p[0], y, p[1]], [q[0], y, q[1]], 0.06, 0xf4f2ec);
  }
  k.lamp.box(cx, 2.9, cz, 0.24, 0.24, 0.24, 0, 0xffe6b4);
  b.light(0xffd8a0, 4, 10, cx, 2.6, cz, 0);
  b.light(0xffc890, 4, 12, ...F.p(8, 4, 3), 0);
}

const bricks: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a2ad8' : '#8a7ac8', 0, 0, w, h);
  const [nx, ny] = [4, 16];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { fill(g, dark ? ((i + j) % 3 ? '#7a58ff' : '#9a80ff') : (i + j) % 3 ? '#a89cd8' : '#bcb4e0', (i * w) / nx + 1.5, (j * h) / ny + 1.5, w / nx - 3, h / ny - 3); fill(g, dark ? '#c4b4ff' : '#d8d4ee', (i * w) / nx + 3, (j * h) / ny + 3, w / nx - 9, 2); }
};
/** Milky panes: light, and nothing to be seen behind them. */
const milky = (n: number): Paint => (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#e8dcff' : '#b8c8d2');
  s.addColorStop(1, dark ? '#9a86d8' : '#93a9b6');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i <= n; i++) fill(g, '#35505f', (i * w) / n - 3, 0, 6, h);
  for (const y of [0, h * 0.32, h - 6]) fill(g, '#35505f', 0, y, w, 6);
};
function corner(b: DistrictBuilder, k: Kit, m: Inn): void {
  const [W, S] = [framed(SA, m), framed(SB, m)];
  const [WALL, TRIM] = [0xa9c3ce, 0x5a86a0];
  // two belts round the front part, the upper story set back over it
  for (const [y0, y1, out] of [[3.9, 4.3, 0.55], [6.05, 6.4, 0.3]] as const) { box(k.plain, S, 1.2, 13.9, y0, y1, 0, out, TRIM); box(k.plain, W, 0, SA.l - 1.2, y0, y1, 0, out, TRIM); }
  box(k.plain, S, 1.4, 8, 6.2, 7.9, -6.2, -0.4, WALL);
  box(k.plain, S, 1.2, 8.2, 7.9, 8.2, -6.4, -0.2, TRIM);
  solid(b, S, 1.4, 8, -6.2, -0.4, 6.2, 8.2);
  // the round corner: glass bricks below, plaster and belts above
  const [cu, cv, r, n] = [1.9, -1.9, 2, 20];
  const pane = k.art.cell(64, 300, bricks);
  for (let i = 0; i < n; i++) {
    const at = (j: number, q: number): P2 => { const a = (j / n) * Math.PI * 2; return [cu + Math.sin(a) * q, cv + Math.cos(a) * q]; };
    const ring = (q: number, y0: number, y1: number, c: number): void => { const [p, s] = [at(i, q), at(i + 1, q)]; sheetOf(k.plain, S, [p[0], y0, p[1]], [s[0], y0, s[1]], [s[0], y1, s[1]], [p[0], y1, p[1]], c); };
    const lid = (q: number, y: number, c: number): void => { const [p, s] = [at(i, q), at(i + 1, q)]; k.plain.tri(S.p(cu, y, cv), S.p(p[0], y, p[1]), S.p(s[0], y, s[1]), c); k.plain.tri(S.p(cu, y - 0.3, cv), S.p(s[0], y - 0.3, s[1]), S.p(p[0], y - 0.3, p[1]), c); };
    ring(r, 4.3, 8.4, WALL);
    for (const [y, q] of [[3.9, 0.55], [6.05, 0.3], [8.2, 0.3]] as const) { ring(r + q, y, y + 0.36, TRIM); lid(r + q, y + 0.36, TRIM); }
    ring(r + 0.12, 0, 0.4, TRIM);
    const [p, s] = [S.g(...at(i, r)), S.g(...at(i + 1, r))];
    const l = Math.hypot(s[0] - p[0], s[1] - p[1]);
    if (i < 7 || i > 12) hangCell(k.art, pane, new Frame((p[0] + s[0]) / 2, (p[1] + s[1]) / 2, Math.atan2(-(s[1] - p[1]) / l, (s[0] - p[0]) / l)), 0, 0.4, l, 3.5, 0.01);
  }
  solid(b, S, 0.2, 3.6, -3.6, -0.2, 0, 8.4);
  solid(b, S.turn(cu, cv, 0.5), -1.6, 1.6, -1.6, 1.6, 0, 8.4);
  const pic = k.art.cell(280, 200, milky(5));
  for (const u of [6.6, 11.4]) hangCell(k.art, pic, S, u, 0.6, 4.2, 3, 0.04);
  hangCell(k.art, pic, W, 2.4, 0.6, 3.6, 3, 0.04);
  // the way in: a flat porch between two ribbed piers
  for (const u of [25.4, 28.6]) { box(k.plain, S, u - 0.35, u + 0.35, 0, 5.2, 0, 0.55, TRIM); box(k.plain, S, u - 0.12, u + 0.12, 0, 5.4, 0.55, 0.66, WALL); solid(b, S, u - 0.35, u + 0.35, 0, 0.6, 0, 5.2); }
  box(k.plain, S, 25.7, 28.3, 0, 4.9, 0, 0.42, WALL);
  box(k.plain, S, 24.8, 29.2, 3.1, 3.4, 0, 1.5, TRIM);
  solid(b, S, 24.8, 29.2, 0.6, 1.5, 3.1, 3.4);
  box(k.plain, S, 13.9, 56.6, 3.9, 4.15, 0, OUT + 0.06, TRIM);
  for (const u of [36, 41.6, 47.2, 52.8]) hangCell(k.art, k.art.cell(150, 130, milky(3)), S, u, 1, 2.8, 2.1, 0.04);
  b.light(0x8a6aff, 9, 14, ...S.p(-0.6, 2.4, 2.4), 0);
  b.light(0xffe2c0, 3, 10, ...S.p(27, 2.8, 2.6), 0);
}

const reef: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const soft = (q: number, c: string): void => {
    g.fillStyle = c;
    g.beginPath();
    const pts = [[0.5, 0.02], [0.98, 0.86], [0.02, 0.86]].map(([x, y]) => [w * (0.5 + (x - 0.5) * q), h * (0.5 + (y - 0.5) * q)] as const);
    const mid = (a: number, c2: number): readonly [number, number] => [(pts[a][0] + pts[c2][0]) / 2, (pts[a][1] + pts[c2][1]) / 2];
    g.moveTo(...mid(0, 1));
    for (const [i, j] of [[1, 2], [2, 0], [0, 1]] as const) g.bezierCurveTo(pts[i][0], pts[i][1], pts[i][0], pts[i][1], ...mid(i, j));
    g.fill();
  };
  soft(1.16, '#1a4a46');
  soft(1.08, dark ? '#fff0c4' : '#efe0b8');
  disc(g, dark ? '#24b0a0' : '#1e8a80', w / 2, h * 0.55, w * 0.27);
  // an octopus: a round head, eight arms
  g.strokeStyle = '#123a38';
  g.lineCap = 'round';
  for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1; const q = i % 4; g.lineWidth = w * 0.02; g.beginPath(); g.moveTo(w / 2 + s * w * 0.03, h * 0.5); g.bezierCurveTo(w / 2 + s * w * (0.1 + q * 0.05), h * (0.44 + q * 0.06), w / 2 + s * w * (0.26 - q * 0.05), h * (0.5 + q * 0.07), w / 2 + s * w * (0.2 - q * 0.04), h * (0.4 + q * 0.11)); g.stroke(); }
  disc(g, '#123a38', w / 2, h * 0.42, w * 0.075);
  fill(g, dark ? '#fff0c4' : '#efe0b8', w * 0.2, h * 0.6, w * 0.6, h * 0.13);
  type(g, 'BAJAMAR', w / 2, h * 0.665, w * 0.56, h * 0.1, { font: HEAVY, color: '#143c3a' });
};
const roofName: Paint = (g, w, h, dark) => { fill(g, dark ? '#dff4ee' : '#eceeea', 0, 0, w, h); type(g, 'BAJAMAR', w / 2, h * 0.42, w * 0.86, h * 0.56, { font: HEAVY, color: '#1c3c50' }); type(g, 'SEAFOOD & TACOS', w / 2, h * 0.82, w * 0.5, h * 0.18, { font: SANS, color: '#1c3c50' }); };
function tacos(b: DistrictBuilder, k: Kit, m: Inn): void {
  const [N, W] = [framed(BN, m), framed(BW, m)];
  const [TEAL, CREAM] = [0x1fa49a, 0xeeece2];
  // glass from a blue foot up to the band, all along the lot and round the end on the Boulevard
  const glass = k.art.cell(420, 220, window(5, '#e8ecea', undefined, '#2a7fae'));
  for (const [u, w] of [[4.2, 3.7], [12.95, 9.8]] as const) hangCell(k.art, glass, N, u, 0.04, w, 2.9, 0.04);
  hangCell(k.art, glass, W, BW.l / 2, 0.04, BW.l - 0.4, 2.9, 0.04);
  for (const [F, l] of [[N, BN.l], [W, BW.l]] as const) {
    // a band that rolls over the edge of the roof
    const line = Array.from({ length: 6 }, (_, i): P2 => { const a = (i / 5) * (Math.PI / 2); return [2.95 + Math.sin(a) * 0.95, Math.cos(a) * 0.95]; });
    for (let i = 1; i < line.length; i++) sheetOf(k.plain, F, [-0.6, line[i - 1][0], line[i - 1][1]], [l + 0.6, line[i - 1][0], line[i - 1][1]], [l + 0.6, line[i][0], line[i][1]], [-0.6, line[i][0], line[i][1]], CREAM);
    sheetOf(k.plain, F, [l + 0.6, 2.95, 0.95], [-0.6, 2.95, 0.95], [-0.6, 2.95, 0], [l + 0.6, 2.95, 0], 0xcfd2cc);
    box(k.plain, F, -0.6, l + 0.6, 3.86, 4.12, -0.1, OUT + 0.04, TEAL);
    solid(b, F, 0, l, 0, 0.9, 2.95, 3.9);
    for (let u = 2; u < l; u += 3.6) box(k.lamp, F, u - 0.3, u + 0.3, 2.9, 2.94, 0.35, 0.55, 0xfff0d0);
  }
  // its name on the roof
  for (const [T, u, w] of [[N, 14.6, 5], [W, 3.2, 3.8]] as const) { box(k.plain, T, u - w / 2, u + w / 2, 4.3, 5.7, -0.9, -0.7, 0xd8dad6); hangCell(k.art, k.art.cell(420, 118, roofName), T, u, 4.3, w, 1.4, -0.68); }
  // the sign on a pole
  const [pu, pv] = [13.4, 2.7];
  box(k.plain, N, pu - 0.2, pu + 0.2, 0, 7.4, pv - 0.2, pv + 0.2, TEAL);
  box(k.plain, N, pu - 0.45, pu + 0.45, 0, 1.3, pv - 0.45, pv + 0.45, 0x1a8f88);
  solid(b, N, pu - 0.45, pu + 0.45, pv - 0.45, pv + 0.45, 0, 7.4);
  const sign = k.art.cell(300, 280, reef);
  for (const q of [1, 3]) hangCell(k.art, sign, N.turn(pu, pv, q), 0, 7, 3.7, 3.4, 0.16);
  // an octopus on the blind end
  hangCell(k.art, k.art.cell(300, 280, reef), N.turn(0, 0, 3), -3, 0.4, 2.6, 2.4, 0.05);
  b.light(0x9af0e0, 4, 12, ...N.p(12, 3.4, 3), 0);
  b.light(0xffe0b0, 1.4, 9, ...N.p(6, 2.6, 3), 0);
}

function jewels(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(NJ, m);
  box(k.plain, F, 0, NJ.l, 3.4, 3.66, 0, 1.7, 0x8a6a48);
  solid(b, F, 0, NJ.l, 0, 1.7, 3.4, 3.66);
  for (let u = 3; u < NJ.l; u += 5.3) box(k.lamp, F, u - 0.2, u + 0.2, 3.34, 3.4, 0.8, 1.2, 0xffe6bc);
  b.light(0xffdcaa, 1.4, 14, ...F.p(NJ.l / 2, 3, 4), 0);
}

export const SMALL_EXTRA: Readonly<Record<string, InnExtra>> = { 'ihop-boulevard': pancakes, 'ocha-thai': ocha, 'viva-chapel': chapel, 'corner-superstore': corner, bajamar: tacos, 'native-jewelry': jewels };
