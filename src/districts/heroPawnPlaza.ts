// Pawn Plaza, over the lot from the Gold & Silver: steel cubes painted white and filled with panels of every colour. Rick's barbecue on the corner of the
// Boulevard with the round bar and its ticker on top, the court under its sail with the candy shop, the stair to the deck, the taqueria at the end.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { clear, pierced, shade, snug, steps } from './civicKit.ts';
import { FLOOR_Y, Frame, box, hangCell, sheetOf, solid, wall } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { picture } from './heroParisKit.ts';
import * as S from './pawnShopPlan.ts';
import { NARROW, SANS, SCRIPT, SERIF, disc, fill, type } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

const { RICK, COURT, END, STOREY, STAIR, BAR, CUBE } = S;
const STEEL = 0xf1f2f0;
const C = { red: 0xd2203c, orange: 0xf0591c, blue: 0x1f5fb4, green: 0x118a4b, purple: 0x47308c, yellow: 0xf4b71f, pink: 0xd93077, sky: 0x2f93d2, lime: 0x9cc53a } as const;
const TOP = STOREY * 2;
const frame = (): Frame => new Frame(S.PLAZA.x - S.PAWN.origin.x, S.PLAZA.z - S.PAWN.origin.z, S.PLAZA.yaw);

/** White steel along a front: a post at each of `us`, a beam at each of `ys`. */
function steel(f: Faces, G: Frame, us: readonly number[], ys: readonly number[], v = 0.09, w = 0.2): void {
  const [a, z, lo, hi] = [us[0], us[us.length - 1], ys[0], ys[ys.length - 1]];
  for (const u of us) box(f, G, u - w / 2, u + w / 2, lo, hi, v - w, v, STEEL, false);
  for (const y of ys) box(f, G, a - w / 2, z + w / 2, y - w / 2, y + w / 2, v - w, v + 0.004, STEEL);
}
/** A cube's side filled with panels: colours from the ground up, each with its height, thin white bars between them. */
function filled(f: Faces, G: Frame, u0: number, u1: number, y0: number, rows: readonly (readonly [number, number])[]): void {
  let y = y0;
  for (const [c, h] of rows) {
    if (c >= 0) wall(f, G, u0, 0, u1, 0, y, y + h, c);
    y += h;
    if (c >= 0) box(f, G, u0, u1, y - 0.05, y + 0.02, 0, 0.05, STEEL);
  }
}

/** A window into a kitchen or a dining room, its name on the glass. */
const window = (words: string, tint: string): Paint => (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#ffdca0' : '#5b7382');
  s.addColorStop(1, dark ? '#a5713c' : '#232d34');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const x = w * (0.14 + i * 0.24);
    fill(g, dark ? '#5a3417' : '#171c20', x - w * 0.07, h * 0.72, w * 0.14, h * 0.04);
    fill(g, dark ? '#5a3417' : '#171c20', x - w * 0.008, h * 0.74, w * 0.016, h * 0.26);
    disc(g, dark ? '#fff2c8' : '#7d8a92', x, h * 0.16, h * 0.05);
  }
  fill(g, tint, 0, 0, w, h * 0.17);
  type(g, words, w / 2, h * 0.088, w * 0.86, h * 0.11, { font: SANS, color: '#ffffff' });
  g.strokeStyle = '#f1f2f0';
  g.lineWidth = Math.max(3, w * 0.02);
  g.strokeRect(0, 0, w, h);
};
const menu = (title: string, back: string, ink: string, lines: readonly string[]): Paint => (g, w, h) => {
  fill(g, back, 0, 0, w, h);
  g.strokeStyle = ink;
  g.lineWidth = 3;
  g.strokeRect(5, 5, w - 10, h - 10);
  type(g, title, w / 2, h * 0.17, w * 0.86, h * 0.2, { font: SCRIPT, color: ink });
  lines.forEach((t, i) => type(g, t, w / 2, h * (0.36 + (i * 0.56) / lines.length), w * 0.82, (h * 0.42) / lines.length, { font: NARROW, color: '#f4efe2' }));
};
/** The barbecue's board: a black sign with two pigs' worth of flames. */
const smoke: Paint = (g, w, h) => {
  fill(g, '#121212', 0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    const x = w * (0.27 + i * 0.058);
    g.fillStyle = i % 2 ? '#f07c1a' : '#d8301c';
    g.beginPath();
    g.moveTo(x - w * 0.04, h * 0.33);
    g.quadraticCurveTo(x - w * 0.03, h * 0.16, x + w * 0.012, h * (0.05 + (i % 3) * 0.035));
    g.quadraticCurveTo(x + w * 0.045, h * 0.2, x + w * 0.04, h * 0.33);
    g.fill();
  }
  type(g, 'Rick’s', w / 2, h * 0.38, w * 0.3, h * 0.16, { font: SCRIPT, color: '#f6d24a' });
  type(g, 'ROLLIN SMOKE', w / 2, h * 0.55, w * 0.62, h * 0.17, { font: SERIF, color: '#ef6a1e' });
  type(g, 'BARBECUE & TAVERN', w / 2, h * 0.73, w * 0.56, h * 0.11, { font: SANS, color: '#f4efe2' });
  type(g, 'Dine In', w * 0.1, h * 0.55, w * 0.15, h * 0.12, { font: SCRIPT, color: '#f6d24a' });
  type(g, 'Take Out', w * 0.9, h * 0.55, w * 0.17, h * 0.12, { font: SCRIPT, color: '#f6d24a' });
  type(g, 'order at the hatch round the corner', w / 2, h * 0.89, w * 0.6, h * 0.08, { font: SANS, color: '#c9c3b4' });
};

const bay = (n: number, a: number, w = CUBE): number[] => Array.from({ length: n + 1 }, (_, i) => a + i * w);

function* ricks(b: DistrictBuilder, k: Kit, F: Frame): Generator<string> {
  const P = k.plain;
  const [w0, d] = [RICK.u0, RICK.v1 - RICK.v0];
  const N = F.at(0, RICK.v1); // over the lot
  const W = F.turn(0, (RICK.v0 + RICK.v1) / 2, 1); // on the Boulevard
  const B = F.turn(w0 / 2, RICK.v0, 2);
  const third = d / 3;
  // ---- the ground floor. To the Boulevard: blue with 725, orange with the tall door, green with the barbecue's board
  const [l, m, r, e] = [-d / 2, -d / 2 + third, -d / 2 + third * 2, d / 2];
  filled(P, W, r, e, 0.15, [[C.blue, 1], [-1, 1.4], [C.blue, 0.75]]);
  filled(P, W, m, r, 0.15, [[C.orange, 3.15]]);
  filled(P, W, l, m, 0.15, [[C.green, 1.05], [-1, 1.4], [C.green, 0.7]]);
  hangCell(k.art, k.art.cell(190, 80, window('RICK’S ROLLIN SMOKE', '#1f5fb4')), W, (r + e) / 2, 1.15, third - 0.2, 1.4, 0.03);
  hangCell(k.art, k.art.cell(210, 88, smoke), W, (l + m) / 2, 1.2, third - 0.24, 1.4, 0.06);
  hangCell(k.art, k.art.cell(60, 30, (g, w, h) => type(g, '725', w / 2, h / 2, w * 0.9, h * 0.8, { font: SANS, color: '#ffffff' })), W, r + 0.8, 2.72, 1, 0.5, 0.02);
  hangCell(k.art, k.art.cell(56, 150, (g, w, h, dark) => {
    fill(g, '#e9ebe8', 0, 0, w, h);
    fill(g, dark ? '#8f6a3c' : '#2b4038', w * 0.1, h * 0.03, w * 0.8, h * 0.94);
    fill(g, '#f4f1ea', w * 0.16, h * 0.4, w * 0.68, h * 0.15);
    ['PLEASE ORDER', 'AT THE HATCH', 'ROUND THE CORNER'].forEach((t, i) => type(g, t, w / 2, h * (0.432 + i * 0.042), w * 0.6, h * 0.032, { font: SANS, color: '#23262a' }));
  }), W, (m + r) / 2, 0.15, 0.95, 2.5, 0.03);
  // over the lot: red with a window, the hatch, blue, green
  const us = bay(4, w0);
  const hatch = { u: S.HATCH.smoke[0], w: 2.9, y0: 1, y1: 2.35 };
  filled(P, N, us[3], us[4], 0.15, [[C.red, 0.85], [-1, 1.6], [C.red, 0.7]]);
  pierced(P, N, us[2], us[3], 0.15, 3.3, [hatch], 0, C.orange, 0.12, STEEL);
  filled(P, N, us[1], us[2], 0.15, [[C.sky, 0.85], [-1, 1.6], [C.sky, 0.7]]);
  filled(P, N, us[0], us[1], 0.15, [[C.green, 3.15]]);
  hangCell(k.art, k.art.cell(170, 65, window('DINE IN', '#c8202c')), N, us[3] + 2.1, 1, 4, 1.6, 0.03);
  hangCell(k.art, k.art.cell(170, 65, window('CATERING • BY THE POUND', '#c8202c')), N, us[1] + 2.1, 1, 4, 1.6, 0.03);
  hangCell(k.art, k.art.cell(108, 108, menu('Smoke', '#1a1512', '#f0a030', ['Brisket   18', 'Ribs   21', 'Pulled Pork   13', 'Mac and Cheese   6'])), N, us[0] + 1.25, 0.85, 1.7, 1.7, 0.04);
  hangCell(k.art, k.art.cell(70, 116, (g, w, h, dark) => {
    fill(g, dark ? '#3f7a55' : '#0f6e3d', 0, 0, w, h);
    g.strokeStyle = '#e9ebe8';
    g.lineWidth = 4;
    g.strokeRect(2, 2, w - 4, h - 4);
    fill(g, '#f4f1ea', w * 0.18, h * 0.3, w * 0.64, h * 0.16);
    type(g, 'KITCHEN', w / 2, h * 0.345, w * 0.5, h * 0.05, { font: SANS, color: '#23262a' });
    type(g, 'staff and ribs only', w / 2, h * 0.41, w * 0.56, h * 0.04, { font: SANS, color: '#23262a' });
    disc(g, '#c9ccd0', w * 0.86, h * 0.55, w * 0.04);
  }), N, us[0] + 3.2, 0.15, 1.05, 2.15, 0.04);
  yield 'pawn plaza corner';
  // the kitchen behind the hatch: a smoker, a shelf of trays, a man with a knife
  const [ka, kb] = [hatch.u - 1.9, hatch.u + 1.9];
  for (const [a, c, p, q] of [[ka, -2.6, kb, -2.6], [ka, -0.12, ka, -2.6], [kb, -2.6, kb, -0.12]]) wall(k.lamp, N, a, c, p, q, 0.1, 2.9, 0x8a8178);
  sheetOf(k.lamp, N, [ka, 2.9, -2.6], [kb, 2.9, -2.6], [kb, 2.9, -0.12], [ka, 2.9, -0.12], 0xcfc8b8);
  sheetOf(P, N, [ka, 0.1, -0.12], [kb, 0.1, -0.12], [kb, 0.1, -2.6], [ka, 0.1, -2.6], 0x6a625a);
  box(P, N, ka + 0.1, ka + 1.5, 0.1, 2.1, -2.55, -1.9, 0x2a2a2c);
  box(k.lamp, N, ka + 0.3, ka + 1.3, 0.95, 1.05, -1.9, -1.89, 0xff7a26);
  hangCell(k.art, k.art.cell(120, 90, (g, w, h, dark) => {
    fill(g, dark ? '#d8c39a' : '#a59a86', 0, 0, w, h);
    for (let j = 0; j < 3; j++) {
      fill(g, '#5d5046', 0, h * (0.3 + j * 0.33), w, h * 0.03);
      for (let i = 0; i < 6; i++) fill(g, ['#8c3b1c', '#c9ccd0', '#b5442a', '#e6d7b0'][(i + j) % 4], w * (0.03 + i * 0.165), h * (0.18 + j * 0.33), w * 0.13, h * 0.12);
    }
  }), N, hatch.u + 0.75, 1.1, 2, 1.5, -2.56);
  box(P, N, hatch.u - hatch.w / 2 - 0.1, hatch.u + hatch.w / 2 + 0.1, 0.93, 1, -0.45, 0.32, 0xc9ccd0);
  const awn = N.at(hatch.u, 0);
  sheetOf(P, awn, [-1.75, 2.35, 0.95], [1.75, 2.35, 0.95], [1.75, 2.8, 0.02], [-1.75, 2.8, 0.02], C.red);
  sheetOf(P, awn, [-1.75, 2.79, 0.02], [1.75, 2.79, 0.02], [1.75, 2.34, 0.95], [-1.75, 2.34, 0.95], shade(C.red, 0.7));
  hangCell(k.art, k.art.cell(190, 26, (g, w, h) => {
    fill(g, '#f4f1ea', 0, 0, w, h);
    type(g, 'ORDER HERE', w / 2, h / 2, w * 0.7, h * 0.7, { font: SANS, color: '#c8202c' });
  }), awn, 0, 2.12, 3.5, 0.24, 0.96);
  solid(b, F, kb, RICK.u1, RICK.v0, RICK.v1, 0, STOREY - 0.05);
  solid(b, F, w0, ka, RICK.v0, RICK.v1, 0, STOREY - 0.05);
  solid(b, F, ka, kb, RICK.v0, RICK.v1 - 2.6, 0, STOREY - 0.05);
  solid(b, F, ka, kb, RICK.v1 - 0.45, RICK.v1, 0, 1);
  // its back and what shows of its side to the court
  const back = bay(4, w0 / 2);
  back.slice(0, -1).forEach((u, i) => filled(P, B, u, u + CUBE, 0.15, [[[C.purple, C.green, C.orange, C.blue][i], 3.15]]));
  steel(P, W, [l, m, r, e], [0.1, STOREY]);
  steel(P, N, us, [0.1, STOREY]);
  steel(P, B, back, [0.1, STOREY]);
  yield 'pawn plaza kitchen';

  // ---- upstairs: the bar, a box behind and a round front of glass over the corner
  const Y = STOREY + 0.04;
  sheetOf(P, F, [w0, Y, RICK.v1], [0, Y, RICK.v1], [0, Y, RICK.v0], [w0, Y, RICK.v0], 0x9b8a74);
  snug(b, F, w0, 0, RICK.v0, RICK.v1, STOREY - 0.3, Y);
  const box1 = BAR.u; // where the box ends and the round begins
  const pane = [[w0, w0 + (box1 - w0) / 2], [w0 + (box1 - w0) / 2, box1]] as const;
  pane.forEach(([a, c], i) => filled(P, N, a, c, STOREY, [[i ? C.yellow : C.blue, STOREY]]));
  const bw = (box1 - w0) / 2;
  filled(P, B, w0 / 2 - w0 - bw, w0 / 2 - w0, STOREY, [[C.red, STOREY]]);
  filled(P, B, w0 / 2 - w0 - bw * 2, w0 / 2 - w0 - bw, STOREY, [[C.pink, STOREY]]);
  steel(P, N, [w0, w0 + bw, box1], [STOREY, TOP]);
  steel(P, B, [-box1 + w0 / 2, -box1 + w0 / 2 + bw, w0 / 2 - w0], [STOREY, TOP]);
  // inside walls, a ceiling that is lit
  for (const [a, c, p, q] of [[box1, RICK.v1 - 0.12, w0, RICK.v1 - 0.12], [w0, RICK.v0 + 0.12, box1, RICK.v0 + 0.12]]) wall(k.lamp, F, a, c, p, q, Y, TOP, 0x6d5240);
  solid(b, F, w0, box1, RICK.v1 - 0.3, RICK.v1 + 0.05, STOREY, TOP);
  solid(b, F, w0, box1, RICK.v0 - 0.05, RICK.v0 + 0.3, STOREY, TOP);
  const round = (r0: number, n = 28): P2[] => Array.from({ length: n + 1 }, (_, i) => {
    const t = -Math.PI / 2 + (Math.PI * i) / n;
    return [BAR.u + Math.cos(t) * r0, BAR.v - Math.sin(t) * r0] as const;
  }); // from the lot's side round to the back
  const H = STOREY + BAR.h;
  const [glassLine, brim] = [round(BAR.r), round(BAR.r + 0.7)];
  const at = ([u, v]: P2, y: number): P3 => F.p(u, y, v);
  const g = new Faces();
  const N1 = glassLine.length - 1;
  const doorway = (i: number): boolean => i >= 21 && i <= 24;
  for (let i = 0; i < N1; i++) {
    const [p, q] = [glassLine[i], glassLine[i + 1]];
    const span = (f: Faces, c: number, y0: number, y1: number, both: boolean): void => {
      f.quad(at(q, y0), at(p, y0), at(p, y1), at(q, y1), c, 0, 0, 0, 0);
      if (both) f.quad(at(p, y0), at(q, y0), at(q, y1), at(p, y1), c, 0, 0, 0, 0);
    };
    if (!doorway(i)) {
      span(g, 0xffffff, Y + 0.95, H, false);
      span(P, 0xe4e6e3, Y, Y + 0.95, true);
      const [x0, z0] = F.g(...p);
      const [x1, z1] = F.g(...q);
      b.collider(Math.min(x0, x1) - 0.06, Math.max(x0, x1) + 0.06, Math.min(z0, z1) - 0.06, Math.max(z0, z1) + 0.06, STOREY, H, true);
    }
    span(P, STEEL, H - 0.1, H, true);
    if (i % 4 === 0) k.metal.bar(at(p, Y), at(p, H), 0.09, STEEL);
  }
  // the brim and the roof over it
  const roofY = H + 0.95;
  const wide: P2[] = [...brim, [w0 + 0.05, RICK.v0], [w0 + 0.05, RICK.v1]];
  const ground = wide.map(([u, v]) => F.g(u, v));
  P.flat(ground, roofY - 0.02, true, 0xd8d6cf);
  P.flat(ground, H, false, 0xeadfc8);
  for (let i = 0; i < N1; i++) {
    const [p, q] = [brim[i], brim[i + 1]];
    for (const [y0, y1] of [[H - 0.02, H + 0.12], [roofY - 0.14, roofY]]) P.quad(at(p, y0), at(q, y0), at(q, y1), at(p, y1), STEEL, 0, 0, 0, 0);
  }
  ticker(b, F, brim, H + 0.12, roofY - 0.14);
  g.mesh(b, clear(b, 0x86a2ac, 0.34), false);
  yield 'pawn plaza bar';
  // the bar itself, stools, lamps, bottles
  const bar = { u0: w0 + 1.1, u1: box1 - 0.6, v: -9.1 };
  box(P, F, bar.u0, bar.u1, Y, Y + 1, bar.v - 0.5, bar.v, 0x4c2f1e);
  box(P, F, bar.u0 - 0.08, bar.u1 + 0.08, Y + 1, Y + 1.06, bar.v - 0.55, bar.v + 0.14, 0xc9a26a);
  solid(b, F, bar.u0, bar.u1, bar.v - 0.5, bar.v + 0.1, STOREY, STOREY + 1.1);
  hangCell(k.art, k.art.cell(260, 78, (q, w, h, dark) => {
    fill(q, dark ? '#a86a30' : '#4b3527', 0, 0, w, h);
    for (let j = 0; j < 2; j++) {
      fill(q, '#2a1a10', 0, h * (0.52 + j * 0.42), w, h * 0.04);
      for (let i = 0; i < 34; i++) {
        const [x, t] = [w * (0.02 + i * 0.0285), h * (0.18 + ((i * 7 + j * 3) % 5) * 0.03)];
        fill(q, ['#2f6d3c', '#c9922e', '#8f2a22', '#d8dde0', '#3a4f8c'][(i * 3 + j) % 5], x, h * (0.52 + j * 0.42) - t, w * 0.016, t);
        fill(q, 'rgba(255,255,255,0.35)', x + 1, h * (0.52 + j * 0.42) - t + 3, 1.2, t * 0.6);
      }
    }
  }), F, (bar.u0 + bar.u1) / 2, Y + 1.15, bar.u1 - bar.u0, 1.7, RICK.v0 + 0.14);
  for (let i = 0; i < 5; i++) stool(k, F, bar.u0 + 0.6 + i * 1.2, bar.v + 0.6, Y);
  for (const [u, v] of [[-14.5, -4], [-11, -4], [-6.6, -6]]) {
    const [x, z] = F.g(u, v);
    k.metal.bar([x, H, z], [x, H - 0.7, z], 0.02, 0x2a2a2c);
    k.lamp.post(x, z, 0.2, H - 0.95, H - 0.7, 0xffc870, 10, 0.08);
  }
  high(b, k, F, -13.4, -3.2, Y);
  high(b, k, F, -6.3, -5.6, Y);
  const [lx, lz] = F.g(-11, -5.6);
  b.light(0xffcf8a, 7, 11, lx, STOREY + 2.4, lz, 0.2);
  // the terrace: cable rails on the edges, high tables along them
  const G = [[box1 + 0.05, RICK.v1 - 0.06], [-0.06, RICK.v1 - 0.06], [-0.06, RICK.v0 + 0.06], [box1 + 0.05, RICK.v0 + 0.06]] as const;
  cables(b, k, F, G, Y);
  for (const [u, v] of [[-1.1, -1.5], [-1.1, -10.3], [-4.4, -1.3]]) high(b, k, F, u, v, Y, true);
  yield 'pawn plaza terrace';

  // ---- the screen over the lot, and the sign on its pole
  const V = N.at(w0 + bw, 0);
  box(P, V, -3.05, 3.05, STOREY + 0.5, STOREY + 3.75, 0.1, 0.42, 0x17181c);
  hangCell(k.art, k.art.cell(264, 134, (q, w, h, dark) => {
    const s = q.createLinearGradient(0, 0, w, h);
    s.addColorStop(0, dark ? '#e0141c' : '#b9141c');
    s.addColorStop(1, dark ? '#7a0a10' : '#5e0a10');
    q.fillStyle = s;
    q.fillRect(0, 0, w, h);
    for (let i = 0; i < 11; i++) disc(q, 'rgba(255,190,70,0.22)', w * (0.04 + i * 0.1), h * (0.92 - (i % 3) * 0.06), h * 0.09);
    welcome(q, w * 0.02, h * 0.06, w * 0.26, h * 0.88);
    type(q, 'WELCOME TO', w * 0.63, h * 0.16, w * 0.4, h * 0.11, { font: SANS, color: '#ffe9a8' });
    type(q, 'RICK HARRISON’S', w * 0.63, h * 0.36, w * 0.64, h * 0.18, { font: SANS, color: '#ffffff' });
    type(q, 'PAWN PLAZA', w * 0.63, h * 0.6, w * 0.64, h * 0.24, { font: SANS, color: '#ffffff' });
    type(q, 'EAT • DRINK • BUY IT BACK', w * 0.63, h * 0.83, w * 0.56, h * 0.09, { font: SANS, color: '#ffe9a8' });
  }), V, 0, STOREY + 0.6, 5.9, 3.05, 0.43);
  const O = F.at(-6.2, -1.1);
  const [ox, oz] = O.g(0, 0);
  k.metal.post(ox, oz, 0.11, STOREY, TOP + 4.7, STEEL, 10);
  const sign: Cell = k.art.cell(124, 250, (q, w, h) => welcome(q, 0, 0, w, h));
  for (const t of [1, 3]) hangCell(k.art, sign, O.turn(0, 0, t), t === 1 ? 0.1 : -0.1, TOP + 0.5, 2.1, 4.4, 0.16);
  yield 'pawn plaza sign';
}

/** The plaza's sign after the one out on the Strip: a red star, WELCOME in seven coins, PAWN on a black lozenge, PLAZA down a white post with a gilt edge. */
function welcome(g: Parameters<Paint>[0], x: number, y: number, w: number, h: number): void {
  const cx = x + w / 2;
  g.fillStyle = '#e02a2a';
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 ? w * 0.05 : w * 0.17;
    g.lineTo(cx + Math.sin((i * Math.PI) / 8) * r, y + h * 0.075 - Math.cos((i * Math.PI) / 8) * r);
  }
  g.fill();
  [...'WELCOME'].forEach((c, i) => {
    const px = x + w * (0.11 + i * 0.13);
    disc(g, '#f6f3ea', px, y + h * 0.185, w * 0.062);
    type(g, c, px, y + h * 0.186, w * 0.08, h * 0.04, { font: SANS, color: '#d02030' });
  });
  const lozenge = (k: number, c: string): void => {
    g.fillStyle = c;
    g.beginPath();
    for (const [a, q] of [[-0.5, 0], [-0.34, -0.5], [0.34, -0.5], [0.5, 0], [0.2, 0.5], [-0.2, 0.5]]) g.lineTo(cx + a * w * k, y + h * 0.305 + q * h * 0.19 * k);
    g.fill();
  };
  lozenge(1, '#c79a3a');
  lozenge(0.88, '#14151a');
  type(g, 'PAWN', cx, y + h * 0.295, w * 0.62, h * 0.09, { font: SERIF, color: '#f7f6f2' });
  fill(g, '#c79a3a', cx - w * 0.19, y + h * 0.4, w * 0.38, h * 0.6);
  fill(g, '#f7f6f2', cx - w * 0.14, y + h * 0.4, w * 0.28, h * 0.58);
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) disc(g, '#ffe9a0', cx + s * w * 0.165, y + h * (0.42 + i * 0.046), w * 0.014);
  [...'PLAZA'].forEach((c, i) => type(g, c, cx, y + h * (0.465 + i * 0.105), w * 0.2, h * 0.088, { font: SERIF, color: '#17181d' }));
}

/** Red letters running round the brim. */
function ticker(b: DistrictBuilder, F: Frame, line: readonly P2[], y0: number, y1: number): void {
  const [W, H] = [1024, 48];
  const map = picture(b, W, H, (g) => {
    fill(g, '#120707', 0, 0, W, H);
    type(g, 'PAWN PLAZA  -  NOW OPEN DAILY  -  CATS EAT FREE IF THEY PAY', W / 2 - 14, H / 2, W * 0.95, H * 0.74, { font: SANS, color: '#ff3b22' });
    g.fillStyle = 'rgba(10,2,2,0.5)';
    for (let x = 0; x < W; x += 4) g.fillRect(x, 0, 1, H);
    for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
  });
  map.wrapT = THREE.ClampToEdgeWrapping;
  const f = new Faces();
  const metres = ((y1 - y0) * W) / H;
  let s = 0;
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    f.quad(F.p(p[0], y0, p[1]), F.p(q[0], y0, q[1]), F.p(q[0], y1, q[1]), F.p(p[0], y1, p[1]), 0xffffff, s / metres, (s + l) / metres, 0, 1);
    s += l;
  }
  f.mesh(b, b.res.material(new THREE.MeshBasicMaterial({ map })), false);
  b.every((dt) => {
    map.offset.x = (map.offset.x + dt * 0.035) % 1;
  });
}

function stool(k: Kit, F: Frame, u: number, v: number, y: number): void {
  const [x, z] = F.g(u, v);
  k.metal.post(x, z, 0.17, y, y + 0.03, 0xb9bcc0, 8);
  k.metal.post(x, z, 0.03, y, y + 0.7, 0xb9bcc0, 6);
  k.plain.post(x, z, 0.17, y + 0.7, y + 0.78, 0x8f2430, 10);
}
/** A high table; outdoors with a gas heater's hat over one of them. */
function high(b: DistrictBuilder, k: Kit, F: Frame, u: number, v: number, y: number, out = false): void {
  const [x, z] = F.g(u, v);
  k.metal.post(x, z, 0.24, y, y + 0.03, 0x8f9296, 10);
  k.metal.post(x, z, 0.035, y, y + 1.02, 0x8f9296, 6);
  k.plain.post(x, z, 0.36, y + 1.02, y + 1.06, out ? 0xe4e6e3 : 0xc9a26a, 14);
  b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, y - 0.04, y + 1.06, true);
  for (const s of [-1, 1]) stool(k, F, u, v + s * 0.62, y);
}

/** Steel posts with a rail and seven cables between them, solid. */
function cables(b: DistrictBuilder, k: Kit, F: Frame, line: readonly P2[], y: number): void {
  const at = ([u, v]: P2, h: number): P3 => F.p(u, y + h, v);
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.max(1, Math.round(l / 2.1));
    const on = (t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    for (let j = 0; j <= n; j++) k.plain.box(...at(on(j / n), 0.53), 0.09, 1.06, 0.09, F.yaw, STEEL);
    k.plain.bar(at(p, 1.06), at(q, 1.06), 0.09, STEEL);
    for (let c = 1; c <= 6; c++) k.metal.bar(at(p, c * 0.15), at(q, c * 0.15), 0.018, 0x9da1a5);
    const m = Math.ceil(l / 0.5);
    for (let j = 0; j < m; j++) {
      const [x, z] = F.g(...on((j + 0.5) / m));
      b.collider(x - 0.24, x + 0.24, z - 0.24, z + 0.24, y - 0.04, y + 1.1, true);
    }
  }
}

function* court(b: DistrictBuilder, k: Kit, F: Frame): Generator<string> {
  const P = k.plain;
  const Y = STOREY + 0.04;
  const { u0, u1, v0, shops } = COURT;
  // ---- the candy shop: open to the court over a counter of jars, its walls every colour
  const [ca, cb] = [-27.4, -18.8];
  const N = F.at(0, shops);
  const open = { u: (ca + cb) / 2, w: cb - ca - 0.8, y0: 0.95, y1: 2.6 };
  pierced(P, N, ca, cb, 0.1, 3.3, [open], 0, C.pink, 0.15, STEEL);
  filled(P, N, STAIR.u1 + 0.1, ca, 0.1, [[C.lime, 1], [-1, 1.6], [C.lime, 0.6]]);
  filled(P, N, cb, u1, 0.1, [[C.purple, 3.2]]);
  hangCell(k.art, k.art.cell(230, 84, window('GIFTS NEXT DOOR AT THE SHOP', '#5f8a1e')), N, (STAIR.u1 + 0.1 + ca) / 2, 1.1, ca - STAIR.u1 - 0.3, 1.6, 0.03);
  hangCell(k.art, k.art.cell(90, 110, menu('Rules', '#2a1a4a', '#ffd23a', ['TAKE A BAG', 'TAKE A SCOOP', 'PAY BY WEIGHT', 'THE BAG’S, NOT YOURS'])), N, (cb + u1) / 2, 0.95, 1.4, 1.7, 0.03);
  const rear = -5.4;
  for (const [a, c, p, q] of [[ca, rear, cb, rear], [ca, shops - 0.15, ca, rear], [cb, rear, cb, shops - 0.15]]) wall(k.lamp, F, a, c, p, q, 0.1, 3.2, 0xb9a6b4);
  sheetOf(k.lamp, F, [ca, 3.2, rear], [cb, 3.2, rear], [cb, 3.2, shops], [ca, 3.2, shops], 0xe8dcd8);
  sheetOf(P, F, [ca, 0.1, shops], [cb, 0.1, shops], [cb, 0.1, rear], [ca, 0.1, rear], 0xd8c9c0);
  hangCell(k.art, k.art.cell(360, 104, (g, w, h, dark) => {
    fill(g, dark ? '#cdb4be' : '#d8c8d0', 0, 0, w, h);
    for (let j = 0; j < 4; j++) {
      const y = h * (0.235 + j * 0.25);
      fill(g, '#8c7a84', 0, y, w, h * 0.018);
      for (let i = 0; i < 20; i++) {
        const x = w * (0.012 + i * 0.0495);
        const c = ['#e23a52', '#f4b71f', '#3a9ad8', '#8a3fa8', '#5fb53a', '#f07c1a', '#f6f0e4', '#d93077'][(i * 5 + j * 3) % 8];
        fill(g, 'rgba(255,255,255,0.7)', x, y - h * 0.19, w * 0.038, h * 0.19);
        for (let n = 0; n < 22; n++) disc(g, c, x + w * (0.004 + ((n * 37) % 30) / 1000), y - h * (0.012 + ((n * 53) % 140) / 1000), h * 0.016);
        fill(g, '#c9ccd0', x, y - h * 0.205, w * 0.038, h * 0.02);
      }
    }
  }), F, open.u, 0.75, cb - ca - 0.3, 2.3, rear + 0.03);
  box(P, F, ca + 0.4, cb - 0.4, 0.88, 0.95, shops - 0.5, shops + 0.32, 0xf4efe6);
  for (let i = 0; i < 9; i++) {
    const [x, z] = F.g(ca + 0.9 + i * 0.86, shops - 0.12);
    k.lamp.post(x, z, 0.13, 0.95, 1.22, [0xe23a52, 0xf4b71f, 0x3a9ad8, 0x8a3fa8, 0x5fb53a, 0xf07c1a, 0xd93077, 0xf6f0e4, 0xe23a52][i], 10);
    P.post(x, z, 0.11, 1.22, 1.27, 0xc9ccd0, 10);
  }
  hangCell(k.art, k.art.cell(300, 34, (g, w, h) => {
    fill(g, '#f6d24a', 0, 0, w, h);
    type(g, 'CHUMLEE’S CANDY ON THE BLVD', w / 2, h / 2, w * 0.92, h * 0.7, { font: SANS, color: '#c22668' });
  }), N, open.u, 2.68, 6.4, 0.6, 0.06);
  const [lx, lz] = F.g(open.u, shops - 1.2);
  b.light(0xffe6ee, 2.6, 8, lx, 2.5, lz, 0.2);
  solid(b, F, u0, ca, v0, shops, 0, STOREY - 0.05);
  solid(b, F, cb, u1, v0, shops, 0, STOREY - 0.05);
  solid(b, F, ca, cb, v0, rear, 0, STOREY - 0.05);
  solid(b, F, ca, cb, shops - 0.5, shops + 0.15, 0, 0.95);
  const back = F.turn((u0 + u1) / 2, v0, 2);
  const bu = bay(4, -(u1 - u0) / 2);
  bu.slice(0, -1).forEach((u, i) => filled(P, back, u, u + CUBE, 0.1, [[[C.yellow, C.red, C.sky, C.green][i], 3.25]]));
  steel(P, back, bu, [0.1, STOREY]);
  steel(P, N, [STAIR.u1 + 0.1, ca, cb, u1], [0.1, STOREY], 0.12, 0.18);
  yield 'pawn plaza candy';

  // ---- the stair and the deck over the shops
  const st = { ...STAIR, c: 0xb9bab6 };
  const foot = steps(b, P, F, st);
  for (let i = 0; i < STAIR.n; i++) {
    const y = STAIR.rise * (STAIR.n - i);
    const v = STAIR.v + i * STAIR.run;
    wall(P, F, STAIR.u1, v, STAIR.u1, v - STAIR.run, 0, y, C.purple);
  }
  for (const u of [STAIR.u1 - 0.05, STAIR.u0 + 0.06]) {
    P.bar(F.p(u, STOREY + 0.95, STAIR.v), F.p(u, 0.95, foot), 0.07, STEEL);
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      P.bar(F.p(u, STOREY * (1 - t), STAIR.v + (foot - STAIR.v) * t), F.p(u, STOREY * (1 - t) + 0.95, STAIR.v + (foot - STAIR.v) * t), 0.06, STEEL);
    }
  }
  sheetOf(P, F, [u0, Y, shops], [u1, Y, shops], [u1, Y, v0], [u0, Y, v0], 0xa9977f);
  box(P, F, STAIR.u1, u1, STOREY - 0.16, Y, shops - 0.02, shops + 0.1, STEEL);
  snug(b, F, u0, u1, v0, shops + 0.02, STOREY - 0.3, Y);
  cables(b, k, F, [[STAIR.u1 + 0.05, shops - 0.06], [u1 - 0.05, shops - 0.06]], Y);
  cables(b, k, F, [[u0 + 0.05, v0 + 0.06], [u1 - 0.05, v0 + 0.06]], Y);
  for (const [u, v] of [[-29.6, -4.4], [-25.4, -4.4], [-21.4, -4.4], [-27.4, -9.6], [-20.4, -9.6]]) high(b, k, F, u, v, Y, true);
  // the wall to the bar, open where one goes in
  const E = F.turn(u1, (RICK.v0 + RICK.v1) / 2, 3); // seen from the deck
  const door = { u: 1.6, w: 1.9, y0: STOREY, y1: STOREY + 2.4 }; // (v = -4.4)
  const h2 = (RICK.v1 - RICK.v0) / 2;
  pierced(P, E, -h2, h2, STOREY, TOP, [door], 0, C.orange, 0.2, STEEL);
  const inner = E.turn(0, -0.2, 2);
  pierced(k.lamp, inner, -h2, h2, STOREY, TOP, [{ ...door, u: -door.u }], 0, 0x6d5240, 0);
  steel(P, E, [-h2, 0, h2], [STOREY, TOP]);
  hangCell(k.art, k.art.cell(170, 50, (g, w, h) => {
    fill(g, '#121212', 0, 0, w, h);
    type(g, 'THE BAR  →', w / 2, h * 0.34, w * 0.7, h * 0.4, { font: SANS, color: '#f6d24a' });
    type(g, 'cats welcome, dogs on a leash', w / 2, h * 0.74, w * 0.8, h * 0.22, { font: SANS, color: '#f4efe2' });
  }), E, -2.6, STOREY + 1.5, 2.4, 0.7, 0.05);
  solid(b, E, -h2, door.u - door.w / 2, -0.3, 0.05, STOREY, TOP);
  solid(b, E, door.u + door.w / 2, h2, -0.3, 0.05, STOREY, TOP);
  yield 'pawn plaza deck';

  // ---- the sail: a tent pulled to four masts and held up by two
  const mast: readonly P3[] = [[u0 + 1.2, 7.6, COURT.v1 + 0.2], [u1 - 0.6, 7.9, COURT.v1 + 0.2], [u1 - 0.6, 7.4, v0 + 1], [u0 + 1.2, 7.2, v0 + 1]];
  for (const [u, y, v] of mast) P.bar(F.p(u, 0, v), F.p(u, y + 0.15, v), 0.16, STEEL);
  for (const [u, , v] of mast.slice(0, 2)) {
    const [x, z] = F.g(u, v);
    b.collider(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 0, 7, true);
  }
  const [nu, nv] = [14, 10];
  const cloth = (i: number, j: number): P3 => {
    const [s, t] = [i / nu, j / nv];
    const mix = (n: 0 | 1 | 2): number => (mast[0][n] * (1 - s) + mast[1][n] * s) * (1 - t) + (mast[3][n] * (1 - s) + mast[2][n] * s) * t;
    // the edges curve in between the masts; two poles lift the middle
    const pull = 0.1;
    const [ds, dt2] = [Math.sin(s * Math.PI), Math.sin(t * Math.PI)];
    const u = mix(0) + dt2 * pull * (0.5 - s) * 2 * 9;
    const v = mix(2) + ds * pull * (t - 0.5) * 2 * 9;
    const peak = (a: number): number => Math.max(0, 1 - Math.hypot((s - a) * 2.3, (t - 0.5) * 1.5)) ** 1.6;
    return F.p(u, mix(1) + (peak(0.3) + peak(0.7)) * 3.1 - ds * dt2 * 0.2, v);
  };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const q: P3[] = [cloth(i, j), cloth(i + 1, j), cloth(i + 1, j + 1), cloth(i, j + 1)];
    P.quad(q[0], q[1], q[2], q[3], 0xefe3cb, 0, 0, 0, 0);
    P.quad(q[3], q[2], q[1], q[0], 0xf8efdc, 0, 0, 0, 0);
  }
  yield 'pawn plaza sail';
  for (const [u, v] of S.TABLES) picnic(b, k, F, u, v);
}

/** A table with its two benches, in one frame. */
function picnic(b: DistrictBuilder, k: Kit, F: Frame, u: number, v: number): void {
  const P = k.plain;
  const T = F.at(u, v, Math.PI / 2);
  const wood = 0x3b7fb8;
  for (let i = -2; i <= 2; i++) box(P, T, -0.95, 0.95, 0.72, 0.76, i * 0.15 - 0.065, i * 0.15 + 0.065, wood);
  for (const s of [-1, 1]) {
    for (const o of [-0.075, 0.075]) box(P, T, -0.95, 0.95, 0.42, 0.46, s * 0.68 + o - 0.065, s * 0.68 + o + 0.065, wood);
    k.metal.bar(T.p(s * 0.7, 0, -0.62), T.p(s * 0.7, 0.72, 0.2), 0.05, 0x26262a);
    k.metal.bar(T.p(s * 0.7, 0, 0.62), T.p(s * 0.7, 0.72, -0.2), 0.05, 0x26262a);
    k.metal.bar(T.p(s * 0.7, 0.4, -0.75), T.p(s * 0.7, 0.4, 0.75), 0.05, 0x26262a);
    const B = T.at(0, s * 0.68, s > 0 ? Math.PI : 0);
    b.seat({ kind: 'bench', x: B.x, y: 0, z: B.z, h: 0.46, yaw: B.yaw });
  }
  solid(b, T, -0.95, 0.95, -0.38, 0.38, 0, 0.76);
  for (const s of [-0.68, 0.68]) solid(b, T, -0.95, 0.95, s - 0.14, s + 0.14, 0, 0.46, false);
}

function* tacos(b: DistrictBuilder, k: Kit, F: Frame): Generator<string> {
  const P = k.plain;
  const { u0, u1, v0, v1 } = END;
  const mid = (u0 + u1) / 2;
  const [N, E, B, W] = [F.at(mid, v1), F.turn(u0, (v0 + v1) / 2, 3), F.turn(mid, v0, 2), F.turn(u1, (v0 + v1) / 2, 1)];
  const [h, d] = [(u1 - u0) / 2, (v1 - v0) / 2];
  const win = { u: 0, w: 3.4, y0: 1, y1: 2.35 };
  pierced(P, N, -h, h, 0.1, STOREY, [win], 0, C.yellow, 0.12, STEEL);
  for (const [a, c, p, q] of [[-2.2, -2.2, 2.2, -2.2], [-2.2, -0.12, -2.2, -2.2], [2.2, -2.2, 2.2, -0.12]]) wall(k.lamp, N, a, c, p, q, 0.1, 2.9, 0x9fb4a4);
  sheetOf(k.lamp, N, [-2.2, 2.9, -2.2], [2.2, 2.9, -2.2], [2.2, 2.9, -0.12], [-2.2, 2.9, -0.12], 0xd8d2c0);
  sheetOf(P, N, [-2.2, 0.1, -0.12], [2.2, 0.1, -0.12], [2.2, 0.1, -2.2], [-2.2, 0.1, -2.2], 0x6a625a);
  box(k.metal, N, -1.9, 0.4, 0.1, 1.05, -2.1, -1.5, 0xb9bcc0);
  box(k.metal, N, -2, 0.5, 2.1, 2.6, -2.15, -1.4, 0xb9bcc0);
  box(P, N, -1.8, 1.8, 0.93, 1, -0.4, 0.34, 0xc9ccd0);
  hangCell(k.art, k.art.cell(210, 45, (g, w, q) => {
    fill(g, '#0f6e3d', 0, 0, w, q);
    for (let i = 0; i < 25; i++) fill(g, ['#f6d24a', '#e23a52', '#f4efe2', '#3a9ad8', '#f07c1a'][i % 5], (w * i) / 25, 0, w / 25 - 2, q * 0.13);
    type(g, 'TAQUERIA KTRINA', w / 2, q * 0.58, w * 0.9, q * 0.6, { font: SANS, color: '#f6d24a' });
  }), N, 0, 2.5, 4.4, 0.9, 0.05);
  hangCell(k.art, k.art.cell(88, 114, menu('Tacos', '#7a1f1c', '#f6d24a', ['Carne Asada   8', 'Pescado   6', 'Elote   5', 'Horchata   4'])), N, 2.85, 0.95, 1.35, 1.75, 0.04);
  hangCell(k.art, k.art.cell(80, 104, (g, w, q) => {
    fill(g, '#2b8ed6', 0, 0, w, q);
    // a skull with flowers in its hair, as on every bag here
    disc(g, '#f6f3ea', w / 2, q * 0.52, w * 0.32);
    fill(g, '#f6f3ea', w * 0.33, q * 0.62, w * 0.34, q * 0.2);
    for (const s of [-1, 1]) {
      disc(g, '#d93077', w * (0.5 + s * 0.13), q * 0.51, w * 0.1);
      disc(g, '#17181d', w * (0.5 + s * 0.13), q * 0.51, w * 0.06);
    }
    for (let i = 0; i < 5; i++) {
      fill(g, '#17181d', w * (0.36 + i * 0.065), q * 0.72, w * 0.012, q * 0.08);
      disc(g, ['#e23a52', '#f6d24a', '#e23a52', '#f07c1a', '#e23a52'][i], w * (0.26 + i * 0.12), q * (0.27 - Math.sin((i / 4) * Math.PI) * 0.08), w * 0.075);
    }
  }), N, -2.85, 0.95, 1.35, 1.75, 0.04);
  const cols = [C.purple, C.lime, C.red, C.sky, C.orange, C.pink];
  const side = bay(4, -d, (d * 2) / 4);
  for (const G of [E, W]) side.slice(0, -1).forEach((u, i) => {
    filled(P, G, u, u + (d * 2) / 4, 0.1, [[cols[(i + 1) % 6], STOREY - 0.1]]);
    filled(P, G, u, u + (d * 2) / 4, STOREY, [[cols[(i + 4) % 6], STOREY]]);
  });
  for (const [G, y0] of [[N, STOREY], [B, 0.1], [B, STOREY]] as const) [-h, 0].forEach((u, i) => filled(P, G, u, u + h, y0, G === N ? [[i ? C.sky : C.red, 0.9], [-1, 1.7], [i ? C.sky : C.red, 0.85]] : [[cols[(i + (y0 > 1 ? 2 : 0)) % 6], 3.3]]));
  hangCell(k.art, k.art.cell(130, 60, window('PAWN STARS MOTORS', '#2f93d2')), N, h / 2, STOREY + 0.9, h - 0.1, 1.7, 0.03);
  hangCell(k.art, k.art.cell(130, 60, window('OFFICE • UP THE BACK STAIRS', '#d2203c')), N, -h / 2, STOREY + 0.9, h - 0.1, 1.7, 0.03);
  steel(P, N, [-h, 0, h], [STOREY, TOP]);
  steel(P, N, [-h, h], [0.1, STOREY]);
  steel(P, B, [-h, 0, h], [0.1, STOREY, TOP]);
  for (const G of [E, W]) steel(P, G, side, [0.1, STOREY, TOP]);
  P.flat([F.g(u0, v0), F.g(u1, v0), F.g(u1, v1), F.g(u0, v1)], TOP, true, 0xd8d6cf);
  solid(b, F, u0, u1, v0, v1 - 2.2, 0, TOP);
  solid(b, F, u0, mid - 2.2, v1 - 2.2, v1, 0, TOP);
  solid(b, F, mid + 2.2, u1, v1 - 2.2, v1, 0, TOP);
  solid(b, F, mid - 2.2, mid + 2.2, v1 - 2.2, v1, 2.9, TOP);
  solid(b, F, mid - 2.2, mid + 2.2, v1 - 0.4, v1 + 0.2, 0, 1);
  const [lx, lz] = N.g(0, -0.9);
  b.light(0xffe2ae, 4, 8, lx, 2.6, lz, 0.2);
  yield 'pawn plaza tacos';
}

/** Everything of the plaza, its people and what one can buy there. */
export function* plaza(b: DistrictBuilder, k: Kit): Generator<string> {
  const F = frame();
  const on = (u: number, v: number): S.P => S.on(S.PLAZA, u, v);
  const along: S.P = [Math.cos(S.PLAZA.yaw), -Math.sin(S.PLAZA.yaw)];
  plazaFloor(b, [on(0, RICK.v0), on(0, 0.4), on(COURT.u1, 0.4), on(COURT.u1, COURT.v1 + 0.5), on(END.u0, COURT.v1 + 0.5), on(END.u0, RICK.v0)], { base: '#a59e92', joint: '#79736a', along, slabs: 6, metres: 7.2 }, FLOOR_Y);
  yield 'pawn plaza floor';
  yield* ricks(b, k, F);
  yield* court(b, k, F);
  yield* tacos(b, k, F);
  const Y = STOREY + 0.04;
  const who = (u: number, v: number, yaw: number, pose: Stander['pose'], y = 0, look?: Stander['look']): Stander => ({ x: F.g(u, v)[0], y, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose, look });
  standers(b, 'plaza', [
    who(S.HATCH.smoke[0], RICK.v1 - 1.1, 0, 'free', 0.1, { top: 0x17181c }),
    who(-22.4, COURT.shops - 1.2, 0, 'free', 0.1, { top: 0xd93077 }),
    who(-37.6, COURT.v1 - 1, 0, 'free', 0.1, { top: 0xf4efe2 }),
    who(-13, -10.4, 0, 'free', Y, { top: 0x17181c }),
    who(-8.3, 1.3, Math.PI, 'phone'), who(-36.3, 5.4, Math.PI - 0.5, 'talk'), who(-35.6, 4.7, -1.9, 'talk'), who(-24.9, 0.2, 2.6, 'gawk'),
    who(-14.2, -8.1, Math.PI, 'free', Y), who(-20.7, -3.7, -2.2, 'talk', Y), who(-22, -4.3, 0.9, 'talk', Y), who(-0.75, -9.4, 1.4, 'gawk', Y),
  ]);
  yield 'pawn plaza people';
  const at = (u: number, v: number, y = 0): THREE.Vector3 => ((q) => b.toWorld(q[0], y, q[1]))(F.g(u, v));
  const sell = (id: string, label: string, hint: string, p: S.P, y = 0): void => void b.shopSpots.push({ kind: 'store', position: at(p[0], p[1], y), radius: 1.9, label, hint, catalog: id });
  sell('rick-smoke', 'Rick’s Rollin Smoke', 'order at the hatch', [S.HATCH.smoke[0], 0.6]);
  sell('rick-smoke', 'The bar under the ticker', 'have something', [-12.6, -8.3], Y);
  sell('pawn-candy', 'Chumlee’s Candy', 'fill a bag', S.HATCH.candy);
  sell('pawn-tacos', 'Taqueria Ktrina', 'order at the window', S.HATCH.tacos);
  let n = 0;
  b.shopSpots.push({ kind: 'talk', position: at(-21.4, -3.8, Y), radius: 1.5, label: 'Two on the deck', hint: 'listen', say: () => ['“We stood in line an hour and bought a key ring.” “Two key rings.”', '“These are not real containers, you know. They made the whole thing new, and then they painted it to look stacked.”', '“From up here you can see the line. Look at them. Look at them all.”'][n++ % 3] });
}
