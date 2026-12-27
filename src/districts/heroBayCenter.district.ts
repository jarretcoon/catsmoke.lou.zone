// The Mandalay Bay Convention Center (`?district=heroBayCenter`), after photographs: tan stucco halls with corner piers and a cornice, the curved front over the
// pools with its big windows and the wave on the gable, Shark Reef's portal in the court, the deck where the trucks unload on Russell Road, the slate letters at the
// Boulevard, and the blue fields of solar panels all over the roofs. Where: bayCenterPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import './heroBayCenterMenu.ts';
import { SITE_PAVING, SITE_PAVING_Y } from '../world/buildingKit.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { GROUND_NIGHT, lampLit } from '../world/groundGlow.ts';
import { YARD_TILE_M, paintGroundPictures, yardTexture } from '../world/stripGround.ts';
import { words } from './boneyardKit.ts';
import { clad, pierced, raised, rail, sash, shade, steps } from './civicKit.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, sheetOf, solid, solidRing, urn, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { clearing, lanes } from './laneClear.ts';
import { collector, deck, mat, picture, roof } from './mandalayHeroKit.ts';
import type { Pt } from './mandalayHeroKit.ts';
import { SANS, disc, fill, type } from './placeKit.ts';
import type { Ctx, Paint } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import * as C from './bayCenterPlan.ts';

const ME = C.CENTER;
const O = ME.origin;
const TAN = 0xcbb796;
const CREAM = 0xddcdb0;
const SLATE = 0x39434d;
const TEAL = 0x17707a;
const CUT = '#px Georgia, "Times New Roman", serif';

const made = new WeakMap<DistrictBuilder, Faces>();
const stucco = (b: DistrictBuilder): Faces => {
  let f = made.get(b);
  if (!f) made.set(b, (f = new Faces()));
  return f;
};
/** Wall i's frame, left end to right as somebody outside sees it, and its length. */
function side(ring: readonly C.P[], i: number): [Frame, number] {
  const [a, c] = [ring[(i + 1) % ring.length], ring[i]];
  const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
  return [new Frame(a[0] - O.x, a[1] - O.z, Math.atan2(-dz, dx)), Math.hypot(dx, dz)];
}

// ---- the pictures

const rolled: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a4640' : '#b3aa9b', 0, 0, w, h);
  for (let i = 0; i < 18; i++) fill(g, 'rgba(30,28,24,0.32)', 0, (h * i) / 18, w, 2);
  fill(g, '#26231f', 0, h * 0.95, w, h * 0.05);
};
/** A door left open on the hall behind it: lamps in rows, crates, a stripe on each side. */
const open: Paint = (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, 0, h);
  deep.addColorStop(0, dark ? '#4a4436' : '#191817');
  deep.addColorStop(1, dark ? '#8a7a58' : '#38332b');
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) fill(g, 'rgba(255,244,210,0.8)', w * (0.12 + i * 0.14) + j * 4, h * (0.12 + j * 0.09), w * (0.07 - j * 0.014), 4 - j);
  g.fillStyle = dark ? '#5b4528' : '#4a3a24';
  for (const [x, y, s] of [[0.12, 0.62, 0.2], [0.36, 0.7, 0.14], [0.62, 0.56, 0.24]]) g.fillRect(w * x, h * y, w * s, h * (1 - y));
  for (const x of [0, w * 0.955]) for (let i = 0; i < 9; i++) fill(g, i % 2 ? '#1c1b19' : '#e2b02a', x, (h * i) / 9, w * 0.045, h / 9 + 1);
};
const glassDoors: Paint = (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of dark ? [[0, '#fff0cc'], [0.6, '#eab96c'], [1, '#8f6536']] as const : [[0, '#8297a2'], [0.5, '#424d54'], [1, '#23292d']] as const) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  g.fillStyle = dark ? 'rgba(70,44,22,0.8)' : 'rgba(14,18,20,0.7)';
  for (let i = 0; i < 6; i++) {
    disc(g, g.fillStyle as string, w * (0.1 + i * 0.16), h * 0.47, h * 0.035);
    g.fillRect(w * (0.075 + i * 0.16), h * 0.51, w * 0.05, h * 0.49);
  }
  const bar = dark ? '#4c3a26' : '#a3957b';
  for (let i = 0; i <= 8; i++) fill(g, bar, Math.min(w - 5, (w * i) / 8 - (i ? 2.5 : 0)), 0, 5, h);
  for (const y of [0, h * 0.27, h - 6]) fill(g, bar, 0, y, w, 6);
  for (let i = 0; i < 8; i++) fill(g, '#e9dfc8', (w * (i + (i % 2 ? 0.1 : 0.84))) / 8, h * 0.52, w * 0.008, h * 0.2);
};
/** The window over Shark Reef's door: a shark going by in blue water. */
const reef: Paint = (g, w, h, dark) => {
  const sea = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of [[0, dark ? '#6fe0f2' : '#4db9d2'], [0.5, '#147a9c'], [1, '#07364f']] as const) sea.addColorStop(t, c);
  g.fillStyle = sea;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.1)';
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(w * (0.1 + i * 0.17), 0);
    g.lineTo(w * (0.17 + i * 0.17), 0);
    g.lineTo(w * (0.02 + i * 0.2), h);
    g.lineTo(w * (-0.1 + i * 0.2), h);
    g.fill();
  }
  const shark = (x: number, y: number, s: number, c: string): void => {
    g.save();
    g.translate(x, y);
    g.scale(s, Math.abs(s));
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(-100, 4);
    g.quadraticCurveTo(-40, -34, 60, -10);
    g.lineTo(104, -42);
    g.lineTo(88, 0);
    g.lineTo(102, 26);
    g.lineTo(58, 8);
    g.quadraticCurveTo(-20, 34, -100, 4);
    g.moveTo(-22, -24);
    g.lineTo(6, -58);
    g.lineTo(18, -20);
    g.moveTo(-34, 16);
    g.lineTo(-6, 52);
    g.lineTo(2, 14);
    g.fill();
    g.fillStyle = '#04141d';
    g.beginPath();
    g.arc(-74, -4, 3.4, 0, 7);
    g.fill();
    g.restore();
  };
  shark(w * 0.72, h * 0.26, w / 620, 'rgba(6,52,74,0.75)');
  shark(w * 0.46, h * 0.56, w / 300, '#d5e2e6');
  for (const [x, y, c] of [[0.2, 0.84, '#ffb23e'], [0.3, 0.9, '#ffd66b'], [0.78, 0.82, '#ff7f50'], [0.88, 0.88, '#ffb23e']] as const) {
    disc(g, c, w * x, h * y, w * 0.022);
    g.fillRect(w * (x + 0.018), h * y - w * 0.014, w * 0.022, w * 0.028);
  }
  const bar = dark ? '#5a4a34' : '#d2c2a2';
  for (let i = 0; i <= 3; i++) fill(g, bar, Math.min(w - 6, (w * i) / 3 - (i ? 3 : 0)), 0, 6, h);
  for (let i = 0; i <= 3; i++) fill(g, bar, 0, Math.min(h - 6, (h * i) / 3 - (i ? 3 : 0)), w, 6);
};
const banner = (top: string, name: readonly string[], foot: string, a: string, c: string): Paint => (g, w, h) => {
  const back = g.createLinearGradient(0, 0, w * 0.6, h);
  back.addColorStop(0, a);
  back.addColorStop(1, c);
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.beginPath();
  g.arc(w * 0.5, h * 0.44, Math.min(w, h) * 0.46, 0, 7);
  g.fill();
  type(g, top, w / 2, h * 0.13, w * 0.84, h * 0.09, { font: SANS, color: '#ffffff' });
  name.forEach((t, i) => type(g, t, w / 2, h * (0.44 + (i - (name.length - 1) / 2) * 0.2), w * 0.88, h * 0.18, { font: SANS, color: '#ffffff' }));
  type(g, foot, w / 2, h * 0.88, w * 0.84, h * 0.08, { font: SANS, color: '#ffffff' });
};
const stone: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a3524' : '#6b4d36', 0, 0, w, h);
  for (let i = 0; i < 60; i++) fill(g, 'rgba(0,0,0,0.05)', (i * 97) % w, (i * 53) % h, 40, 9);
  type(g, 'MANDALAY BAY', w / 2, h * 0.36, w * 0.84, h * 0.3, { font: '100px Georgia, serif', color: dark ? '#ffe2a6' : '#ead9b8' });
  type(g, 'CONVENTION CENTER', w / 2, h * 0.7, w * 0.8, h * 0.17, { font: '100px Georgia, serif', color: dark ? '#ffe2a6' : '#ead9b8' });
};
/** Four metres of the roof's panels: blue cells in pale frames. */
function cells(g: Ctx): void {
  fill(g, '#aeb7c0', 0, 0, 512, 512);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
    const [x, y, w, h] = [i * 256 + 3, j * 128 + 4, 250, 120];
    const blue = g.createLinearGradient(x, y, x + w, y + h);
    blue.addColorStop(0, '#1b2c55');
    blue.addColorStop(0.5, '#22396b');
    blue.addColorStop(1, '#16244a');
    g.fillStyle = blue;
    g.fillRect(x, y, w, h);
    for (let n = 1; n < 12; n++) fill(g, 'rgba(150,170,205,0.28)', x + (w * n) / 12, y, 1.5, h);
    for (let n = 1; n < 6; n++) fill(g, 'rgba(150,170,205,0.28)', x, y + (h * n) / 6, w, 1.5);
  }
}

// ---- pieces of a wall

/** The cornice, the band under it, the foot, and piers with a head of their own every fifteen metres or so, but none where the wall is to stay `bare` (from, to). */
function dress(k: Kit, q: Faces, F: Frame, len: number, H: number, y0 = 0, piers = 17, bare: readonly P2[] = []): void {
  box(k.plain, F, -0.3, len + 0.3, H - 0.35, H + 0.15, -0.5, 0.62, shade(CREAM, 1.06));
  box(k.plain, F, -0.15, len + 0.15, H - 0.8, H - 0.35, 0, 0.34, CREAM);
  if (y0 === 0) {
    box(k.plain, F, 0, len, 0, 1.2, 0, 0.14, shade(TAN, 0.72));
    if (H > 15) box(k.plain, F, 0, len, H * 0.5, H * 0.5 + 0.35, 0, 0.16, CREAM);
  }
  if (len < 6 || !piers) return;
  const n = Math.max(1, Math.round(len / piers));
  for (let j = 0; j <= n; j++) {
    const u = Math.min(len - 0.95, Math.max(0.95, (len * j) / n));
    if (bare.some(([a, c]) => u > a - 1.3 && u < c + 1.3)) continue;
    box(q, F, u - 0.95, u + 0.95, y0, H - 0.2, 0, 0.5, shade(TAN, 1.03));
    box(k.plain, F, u - 1.25, u + 1.25, H - 0.9, H + 0.55, -0.6, 0.95, shade(CREAM, 1.06));
  }
}
/** The wave over the name: three strokes, each thick in the middle and curled at its end. */
function wave(k: Kit, F: Frame, u: number, y: number, s: number, v: number, c: number): void {
  const stroke = (line: readonly P2[], thick: number): void => {
    const n = line.length - 1;
    const edge = (i: number, e: number): P2 => {
      const [p, r] = [line[Math.max(0, i - 1)], line[Math.min(n, i + 1)]];
      const l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1;
      const t = thick * Math.sin(Math.PI * Math.min(1, (i + 0.4) / (n + 0.4))) * e;
      return [u + (line[i][0] - ((r[1] - p[1]) / l) * t) * s, y + (line[i][1] + ((r[0] - p[0]) / l) * t) * s];
    };
    for (let i = 0; i < n; i++) {
      const [a, d, e, f] = [edge(i, -1), edge(i + 1, -1), edge(i + 1, 1), edge(i, 1)];
      k.plain.quad(F.p(a[0], a[1], v), F.p(d[0], d[1], v), F.p(e[0], e[1], v), F.p(f[0], f[1], v), c, 0, 0, 0, 0);
      k.plain.quad(F.p(f[0], f[1], v), F.p(e[0], e[1], v), F.p(e[0], e[1], v - 0.12), F.p(f[0], f[1], v - 0.12), shade(c, 0.7), 0, 0, 0, 0);
    }
  };
  const curl = (x: number, r: number, from: number): P2[] => Array.from({ length: 22 }, (_, i): P2 => {
    const t = i / 21;
    if (t < 0.5) return [from + (x - from) * (t * 2), r * 1.9 * (t * 2) ** 1.8];
    const a = Math.PI / 2 - (t - 0.5) * 2 * 4.1;
    const q = r * (1 - (t - 0.5) * 1.15);
    return [x + Math.cos(a) * q, r * 0.9 + Math.sin(a) * q];
  });
  stroke(curl(-0.1, 0.42, -2.3), 0.13);
  stroke(curl(1.15, 0.3, -0.5), 0.1);
  stroke(Array.from({ length: 12 }, (_, i): P2 => [0.4 + i * 0.17, 0.02 + Math.sin(i * 0.42) * 0.13]), 0.07);
}
function named(k: Kit, F: Frame, u: number, y: number, wide: number, c: number, v = 0.05): void {
  raised(k, F, words('MANDALAY BAY', CUT, wide, wide * 0.115), u, y, v, 0.16, c, shade(c, 0.7), k.plain);
  raised(k, F, words('CONVENTION CENTER', CUT, wide * 0.92, wide * 0.062), u, y - wide * 0.115, v, 0.14, c, shade(c, 0.7), k.plain);
}

// ---- the building

function* halls(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const q = stucco(b);
  const H = C.HIGH.south;
  for (let i = 0; i < C.SOUTH.length; i++) {
    const [F, len] = side(C.SOUTH, i);
    const from = i === C.ON.shared ? C.HIGH.north - 0.6 : 0;
    wall(q, F, 0, 0, len, 0, from, H - 0.35, TAN);
    // (names, posters and the plant room hang on bare wall)
    const [x0, x1] = [C.SOUTH[(i + 1) % C.SOUTH.length][0], C.SOUTH[i][0]];
    const clear = C.BARE.filter(([w]) => w === i).map(([, a, c]): P2 => [((a - x0) / (x1 - x0)) * len, ((c - x0) / (x1 - x0)) * len]);
    dress(k, q, F, len, H, from, 19.5, clear);
    yield 'center hall';
  }
  // the two notches the ramps run into
  const roll = k.art.cell(150, 130, rolled);
  const gap = k.art.cell(300, 200, open);
  for (const i of [C.ON.notchSouth, C.ON.notchNorth]) {
    const [F, len] = side(C.SOUTH, i);
    hangCell(k.art, gap, F, len / 2, 0.05, 9.2, 5.4, 0.2);
    box(k.metal, F, len / 2 - 5, len / 2 + 5, 5.45, 5.9, 0, 0.5, SLATE);
  }
  // ---- Russell Road, left half: the stair tower with its open floors, the deck's doors, the wave and the name
  const [W, wl] = side(C.SOUTH, C.ON.russellWest);
  const at = (x: number): number => ((x - C.SOUTH[C.ON.russellWest + 1][0]) / (C.SOUTH[C.ON.russellWest][0] - C.SOUTH[C.ON.russellWest + 1][0])) * wl;
  const [t0, t1] = [at(-497), at(-462)];
  box(q, W, t0 - 0.6, t0, 0, 17.6, 0, 3.4, TAN);
  box(q, W, t1, t1 + 0.6, 0, 17.6, 0, 3.4, TAN);
  for (let f = 0; f < 5; f++) {
    const y = f * 3.4;
    if (f) box(k.plain, W, t0, t1, y - 0.3, y, 0, 3.4, 0xb9ac94);
    box(q, W, t0, t1, y, y + 1.15, 3.1, 3.4, shade(TAN, 1.02), false);
    sheetOf(k.plain, W, [t0, y, 0.06], [t1, y, 0.06], [t1, y + 3.1, 0.06], [t0, y + 3.1, 0.06], 0x4b443a);
    for (let u = t0 + 7; u < t1 - 3; u += 7) box(k.plain, W, u - 0.25, u + 0.25, y, y + 3.1, 2.7, 3.15, 0xc6b89c);
    if (f < 4) for (let u = t0 + 3.5; u < t1; u += 7) sheetOf(k.lamp, W, [u - 0.6, y + 3.08, 1.4], [u + 0.6, y + 3.08, 1.4], [u + 0.6, y + 3.08, 1.7], [u - 0.6, y + 3.08, 1.7], 0xfff1cf);
  }
  solid(b, W, t0 - 0.6, t1 + 0.6, 0, 3.4, 0, 17);
  for (const x of C.UPPER_DOORS) {
    hangCell(k.art, x === C.UPPER_DOORS[1] ? gap : roll, W, at(x), C.DECK.y, 6.4, 5.2, 0.2);
    box(k.metal, W, at(x) - 3.5, at(x) + 3.5, C.DECK.y + 5.2, C.DECK.y + 5.5, 0, 0.9, SLATE);
  }
  for (const x of C.TRAILERS) hangCell(k.art, roll, W, at(x), 1.1, 3.6, 4.2, 0.2);
  const label = at(-392);
  wave(k, W, label, H - 4.6, 3.1, 0.24, TEAL);
  named(k, W, label, H - 7.4, 46, TEAL, 0.1);
  b.light(0xffe6bf, 70, 40, ...W.p(label, 11, 12), 0.05);
  yield 'center russell west';
  // the right half: the plant room with its louvres, two posters, and the slate letters for the crossing
  const [E, el] = side(C.SOUTH, C.ON.russellEast);
  const x0 = C.SOUTH[C.ON.russellEast + 1][0];
  const to = (x: number): number => ((x - x0) / (C.SOUTH[C.ON.russellEast][0] - x0)) * el;
  box(q, E, to(-262), to(-226), 0, 19, 0, 2.6, shade(TAN, 1.04));
  box(k.plain, E, to(-262) - 0.3, to(-226) + 0.3, 19, 19.5, 0, 3, CREAM);
  for (const x of [-255, -244, -233]) {
    box(k.plain, E, to(x) - 3.6, to(x) + 3.6, 11, 16.6, 2.6, 2.62, 0x3b3731, false);
    for (let y = 11.2; y < 16.4; y += 0.62) box(k.metal, E, to(x) - 3.6, to(x) + 3.6, y, y + 0.16, 2.62, 2.84, 0x9b917e);
  }
  solid(b, E, to(-262), to(-226), 0, 2.6, 0, 19);
  const bills = [
    banner('NOVEMBER 3 TO 6', ['TUNA', 'EXPO'], '2,400 EXHIBITORS, ONE CAN OPENER', '#2f9b3a', '#0c5a34'),
    banner('MANDALAY BAY', ['LASER', 'POINTER', 'SUMMIT'], 'YOU WILL NOT CATCH IT', '#a01e63', '#4b1050'),
  ].map((p) => k.art.cell(250, 300, p));
  for (const [i, x] of [-196, -170].entries()) {
    box(k.plain, E, to(x) - 4.6, to(x) + 4.6, 9.8, 21, 0.05, 0.2, CREAM);
    hangCell(k.art, bills[i], E, to(x), 10.2, 8.6, 10.4, 0.23);
  }
  named(k, E, to(-111), H - 5.4, 34, SLATE, 0.1);
  for (const x of [-196, -170, -111]) b.light(0xffe6bf, 45, 30, ...E.p(to(x), 7, 10), 0.05);
  yield 'center russell east';
  // the freeway's side: two dark billboards
  const [M, ml] = side(C.SOUTH, C.ON.freeway);
  const wide = [
    banner('EXIT NOW FOR', ['SHARK REEF'], '2,000 ANIMALS • ONE OF THEM IS LOOKING AT YOU', '#0e4a66', '#06202f'),
    banner('MANDALAY BAY', ['2 MILLION SQ FT'], 'COMFORTABLE SHOES SOLD INSIDE', '#3a2a18', '#120c08'),
  ].map((p) => k.art.cell(400, 170, p));
  for (const [i, t] of [0.32, 0.7].entries()) {
    box(k.plain, M, ml * t - 11.4, ml * t + 11.4, 12.6, 22.6, 0.05, 0.3, SLATE);
    hangCell(k.art, wide[i], M, ml * t, 13, 22, 9.2, 0.33);
  }
  // the Boulevard's side: the parapet steps up twice in the middle
  const [V, vl] = side(C.SOUTH, C.ON.boulevard);
  for (const [half, up] of [[24, 1.7], [13, 3.4]] as const) {
    box(q, V, vl / 2 - half, vl / 2 + half, H - 0.2, H + up - 0.4, -0.6, 0.12, TAN);
    box(k.plain, V, vl / 2 - half - 0.3, vl / 2 + half + 0.3, H + up - 0.4, H + up, -0.8, 0.5, shade(CREAM, 1.06));
  }
  for (const s of [-1, 1]) for (const [d, up] of [[24, 1.7], [13, 3.4]] as const) urn(k.plain, ...V.g(vl / 2 + s * (d - 0.8), -0.2), 1.5, CREAM, H + up);
  yield 'center boulevard';
}

function* bay(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const q = stucco(b);
  const H = C.HIGH.north;
  const big = k.art.cell(190, 190, sash('#d9caa9', 4, 4, { lit: '#ffd691', pane: '#5d7f86' }));
  for (let i = 0; i < C.NORTH.length; i++) {
    const [F, len] = side(C.NORTH, i);
    const glazed = (C.BAY.windows as readonly number[]).includes(i);
    wall(q, F, 0, 0, len, 0, 0, H - 0.35, TAN);
    // (short walls of the curve share a pier at each corner)
    dress(k, q, F, len, H, 0, glazed ? (len > 40 ? 9.4 : 40) : 18);
    if (glazed) {
      const n = Math.max(1, Math.round(len / 9.4));
      for (let j = 0; j < n; j++) {
        const u = (len * (j + 0.5)) / n;
        const w = Math.min(5, len / n - 3.4);
        if (w < 2) continue;
        for (const [y, h] of [[2.4, 5.4], [11.6, 5.2]] as const) {
          box(k.plain, F, u - w / 2 - 0.4, u + w / 2 + 0.4, y - 0.4, y, 0, 0.5, CREAM);
          for (const s of [-1, 1]) box(k.plain, F, u + s * (w / 2 + 0.2) - 0.2, u + s * (w / 2 + 0.2) + 0.2, y, y + h, 0, 0.3, CREAM);
          box(k.plain, F, u - w / 2 - 0.55, u + w / 2 + 0.55, y + h, y + h + 0.45, 0, 0.55, CREAM);
          hangCell(k.art, big, F, u, y, w, h, 0.06);
        }
      }
    }
    yield 'center bay wall';
  }
  // the gable over the pools: two steps, a finial on each, the wave and the name
  const [G, len] = side(C.NORTH, C.BAY.mid);
  const mid = len / 2;
  box(q, G, mid - 9.6, mid + 9.6, H - 0.3, H + 3, -0.7, 0.3, TAN);
  box(k.plain, G, mid - 9.9, mid + 9.9, H + 3, H + 3.45, -0.9, 0.6, shade(CREAM, 1.06));
  box(q, G, mid - 6, mid + 6, H + 3.4, H + 5, -0.7, 0.3, TAN);
  box(k.plain, G, mid - 6.3, mid + 6.3, H + 5, H + 5.45, -0.9, 0.6, shade(CREAM, 1.06));
  for (const s of [-1, 1]) {
    urn(k.plain, ...G.g(mid + s * 8.9, -0.15), 1.8, CREAM, H + 3.45);
    urn(k.plain, ...G.g(mid + s * 12.9, -0.1), 1.8, CREAM, H + 0.55);
  }
  wave(k, G, mid, H + 1.5, 1.35, 0.5, TEAL);
  named(k, G, mid, H - 0.3 - 0.9, 15, TEAL, 0.66);
  b.light(0xffe6bf, 50, 28, ...G.p(mid, H - 6, 9), 0.05);
  yield 'center gable';
  // ---- the doors on the court: a flat roof on square columns, the lobby lit behind them
  const [D, dl] = side(C.NORTH, C.BAY.doors);
  const c = dl / 2;
  const way = k.art.cell(420, 190, glassDoors);
  for (const s of [-1, 1]) hangCell(k.art, way, D, c + s * 4.3, 0.02, 8.4, 3.9, 0.55);
  box(k.plain, D, c - 9.4, c - 8.6, 0, 4.6, 0, 0.75, CREAM);
  box(k.plain, D, c + 8.6, c + 9.4, 0, 4.6, 0, 0.75, CREAM);
  box(k.plain, D, c - 9.4, c + 9.4, 3.94, 4.6, 0, 0.75, CREAM);
  box(k.plain, D, c - 11, c + 11, 4.9, 5.9, 0, 6.2, CREAM);
  sheetOf(k.lamp, D, [c - 10.4, 4.88, 0.8], [c + 10.4, 4.88, 0.8], [c + 10.4, 4.88, 5.6], [c - 10.4, 4.88, 5.6], 0xffedc4);
  raised(k, D, words('CONVENTION CENTER', CUT, 15, 0.86), c, 5.4, 6.2, 0.1, SLATE, shade(SLATE, 0.7), k.plain);
  for (const u of [c - 10, c - 3.4, c + 3.4, c + 10]) {
    box(k.plain, D, u - 0.4, u + 0.4, 0, 4.9, 5.1, 5.9, TAN);
    solid(b, D, u - 0.4, u + 0.4, 5.1, 5.9, 0, 4.9);
  }
  sheetOf(k.plain, D, [c - 9, FLOOR_Y + 0.012, 3.4], [c + 9, FLOOR_Y + 0.012, 3.4], [c + 9, FLOOR_Y + 0.012, 0.6], [c - 9, FLOOR_Y + 0.012, 0.6], 0x4a4038);
  const [x, z] = D.g(c, 2);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(x, 0, z), radius: 3, label: 'Mandalay Bay Convention Center', hint: 'the registration desk', catalog: 'bay-center' });
  b.light(0xffe0ac, 13, 18, ...D.p(c, 3.1, 3.2), 0.05);
  for (const s of [-1, 1]) b.crowd.tourists.push({ pts: [[2, 1.5], [6, 2.2], [9, 4.2]].map(([u, v]): [number, number] => { const [px, pz] = D.g(c + s * u, v); return [px + O.x, pz + O.z]; }), prop: s > 0 ? 'bag' : 'camera', y: FLOOR_Y });
  yield 'center doors';
  // ---- Shark Reef's portal
  for (const i of C.REEF_FREE) {
    const [F, l] = side(C.REEF, i);
    const top = C.HIGH.reef;
    if (i !== C.REEF_FRONT) {
      wall(q, F, 0, 0, l, 0, 0, top - 0.35, TAN);
      dress(k, q, F, l, top);
      continue;
    }
    const u = l - (-331 - C.REEF[0][0]);
    pierced(q, F, 0, l, 0, top - 0.35, [{ u, w: 6.4, y0: 0, y1: 3.5 }], 0, TAN, 0.6, shade(TAN, 0.7));
    dress(k, q, F, l, top, 0, 0);
    box(k.plain, F, u - 3.2, u + 3.2, 0, 1.25, -0.55, 0.2, shade(TAN, 0.7), false);
    hangCell(k.art, way, F, u, 0.02, 6.4, 3.46, 0.24);
    hangCell(k.art, k.art.cell(300, 210, reef), F, u, 5.7, 6.4, 4.5, 0.1);
    box(k.plain, F, u - 3.7, u + 3.7, 5.2, 5.7, 0, 0.75, CREAM);
    for (const s of [-2.6, -0.9, 0.9, 2.6]) box(k.plain, F, u + s - 0.16, u + s + 0.16, 4.7, 5.2, 0, 0.55, CREAM);
    raised(k, F, words('SHARK REEF', CUT, 5.4, 0.66), u, 4.2, 0.02, 0.09, SLATE, shade(SLATE, 0.7), k.plain);
    for (const s of [-1, 1]) {
      box(q, F, u + s * 4.5 - 0.8, u + s * 4.5 + 0.8, 0, top + 0.6, 0, 0.9, shade(TAN, 1.03));
      box(k.plain, F, u + s * 4.5 - 1.05, u + s * 4.5 + 1.05, top + 0.6, top + 1.1, -0.4, 1.15, CREAM);
      box(k.plain, F, u + s * 4.5 - 0.95, u + s * 4.5 + 0.95, 5.2, 5.7, 0, 1.05, CREAM);
    }
    box(q, F, u - 4.5, u + 4.5, top - 0.35, top + 1.6, -0.5, 0.3, TAN);
    box(k.plain, F, u - 4.7, u + 4.7, top + 1.6, top + 2.05, -0.7, 0.6, shade(CREAM, 1.06));
    sheetOf(k.plain, F, [u - 2.6, FLOOR_Y + 0.014, 6], [u + 2.6, FLOOR_Y + 0.014, 6], [u + 2.6, FLOOR_Y + 0.014, 0.3], [u - 2.6, FLOOR_Y + 0.014, 0.3], 0xb3161c);
    b.light(0x9fe6ff, 24, 16, ...F.p(u, 5, 3), 0.05);
  }
  yield 'center reef';
}

function* yard(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const ground = collector();
  const flat = roof(C.YARD.map(([x, z]): Pt => [x - O.x, z - O.z]), SITE_PAVING_Y);
  const uv = flat.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 8) / YARD_TILE_M, (uv.getY(i) * 8) / YARD_TILE_M);
  yield* paintGroundPictures(); // (a band at a time, if nobody has yet)
  const asphalt = b.res.material(lampLit(addGroundDetail(new THREE.MeshStandardMaterial({ map: yardTexture(b.res), color: 0xb9b9bd, roughness: 1, ...SITE_PAVING }), { kind: 'asphalt', wear: 0.9 })));
  ground.put(flat, b.nightGlow(asphalt, 0, GROUND_NIGHT), false);
  ground.done(b);
  const F = new Frame(-O.x, -O.z, 0); // (world metres)
  const { x0, x1, z0, z1, y, thick } = C.DECK;
  const WHITE = 0xe6e1d6;
  box(k.plain, F, x0, x1, y - thick, y, z0, z1, 0xa9a397);
  for (let x = x0 + 7; x < x1 - 1; x += 7) box(k.plain, F, x - 0.02, x + 0.02, y, y + 0.006, z0, z1, 0x827c71, false);
  for (let z = z0 + 7.3; z < z1 - 1; z += 7.3) box(k.plain, F, x0, x1, y, y + 0.006, z - 0.02, z + 0.02, 0x827c71, false);
  b.collider(x0 - O.x, x1 - O.x, z0 - O.z, z1 - O.z, y - thick, y, false);
  for (const [x, z] of C.COLUMNS) {
    box(k.plain, F, x - 0.3, x + 0.3, 0, y - thick, z - 0.3, z + 0.3, WHITE);
    solid(b, F, x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, y - thick);
  }
  // the truss along the front, and braces to the columns
  const xs = [...new Set(C.COLUMNS.map((p) => p[0]))];
  for (const h of [y - thick - 0.2, y - thick - 1.4]) k.metal.bar(F.p(x0, h, z1 - 0.7), F.p(x1, h, z1 - 0.7), 0.1, WHITE);
  for (let i = 1; i < xs.length; i++) for (let j = 0; j < 4; j++) {
    const [a, c] = [xs[i - 1] + ((xs[i] - xs[i - 1]) * j) / 4, xs[i - 1] + ((xs[i] - xs[i - 1]) * (j + 1)) / 4];
    const [lo, hi] = [y - thick - 1.4, y - thick - 0.2];
    k.metal.bar(F.p(a, j % 2 ? hi : lo, z1 - 0.7), F.p(c, j % 2 ? lo : hi, z1 - 0.7), 0.07, WHITE);
  }
  yield 'center deck';
  // the stair along the front, and the rail round the deck, open where it lands
  const T = C.STAIR;
  const up = new Frame(T.x - O.x, (T.z0 + T.z1) / 2 - O.z, -Math.PI / 2); // (out is west)
  const half = (T.z1 - T.z0) / 2;
  const flight = { u0: -half, u1: half, v: 0, n: T.n, rise: T.rise, run: T.run, c: 0xb7afa0 };
  steps(b, k.stone, up, flight);
  for (let i = 0; i < T.n - 1; i++) for (const s of [-1, 1]) {
    // (the sides of the steps)
    const [v0, v1, h] = [i * T.run, (i + 1) * T.run, T.rise * (T.n - 1 - i)];
    if (s > 0) wall(k.stone, up, half, v1, half, v0, 0, h, 0xa39b8c);
    else wall(k.stone, up, -half, v0, -half, v1, 0, h, 0xa39b8c);
  }
  for (const s of [-1, 1]) rail(k.metal, up, s * (half - 0.06), flight, SLATE);
  box(k.stone, F, T.x, T.x + 1.8, y - thick, y, T.z0, T.z1, 0xb7afa0);
  b.collider(T.x - O.x, T.x + 1.8 - O.x, T.z0 - O.z, T.z1 - O.z, y - thick, y, false);
  for (const x of [T.x + 1.6]) box(k.plain, F, x - 0.12, x + 0.12, 0, y - thick, T.z1 - 0.3, T.z1 - 0.06, WHITE);
  const fence = (ax: number, az: number, bx: number, bz: number): void => {
    for (const h of [0.5, 1.02]) k.metal.bar(F.p(ax, y + h, az), F.p(bx, y + h, bz), 0.05, 0xe0b335);
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2));
    for (let i = 0; i <= n; i++) k.metal.bar(F.p(ax + ((bx - ax) * i) / n, y, az + ((bz - az) * i) / n), F.p(ax + ((bx - ax) * i) / n, y + 1.02, az + ((bz - az) * i) / n), 0.05, 0xe0b335);
    solid(b, F, Math.min(ax, bx) - 0.06, Math.max(ax, bx) + 0.06, Math.min(az, bz) - 0.06, Math.max(az, bz) + 0.06, y, y + 1.05);
  };
  fence(x0 + 0.1, z0 + 0.4, x0 + 0.1, z1 - 0.1);
  fence(x1 - 0.1, z0 + 0.4, x1 - 0.1, z1 - 0.1);
  fence(x0 + 0.1, z1 - 0.1, T.x - 0.1, z1 - 0.1);
  fence(T.x + 1.75, z1 - 0.1, x1 - 0.1, z1 - 0.1);
  fence(T.x + 1.75, T.z0, T.x + 1.75, T.z1 - 0.06);
  fence(T.x + 0.1, T.z1 - 0.06, T.x + 1.75, T.z1 - 0.06);
  yield 'center stair';
  // crates on the deck, and the forklift that never quite finishes
  const WOOD = [0xb58a55, 0xa77c49, 0xc09a66];
  for (const [i, [x, z, n]] of C.CRATES.entries()) {
    const f = new Frame(x - O.x, z - O.z, ((i * 37) % 11) * 0.05 - 0.25);
    const [w, d, h] = [0.75 + (i % 3) * 0.12, 0.62 + (i % 2) * 0.14, 1.05];
    for (let j = 0; j < n; j++) {
      const low = y + j * (h + 0.14);
      box(k.plain, f, -w, w, low + 0.03, low + 0.14, -d, d, 0x8a6a42, false);
      box(k.plain, f, -w, w, low + 0.14, low + 0.14 + h, -d, d, WOOD[(i + j) % 3], false);
      for (const s of [-1, 1]) box(k.plain, f, s * (w - 0.08) - 0.07, s * (w - 0.08) + 0.07, low + 0.14, low + 0.14 + h, d, d + 0.03, shade(WOOD[(i + j) % 3], 0.75), false);
    }
    solid(b, f, -w, w, -d, d, y, y + n * (h + 0.14));
  }
  // trailers backed up to the doors under the deck, standing on their legs
  for (const [i, x] of C.TRAILERS.entries()) {
    const f = new Frame(x - O.x, z0 + 0.5 - O.z, 0);
    const [w, long] = [1.28, 13.4];
    box(k.plain, f, -w, w, 1.12, 3.95, 0, long, [0xe9e8e4, 0xd8dde2, 0xefe6d2][i]);
    box(k.metal, f, -w + 0.1, w - 0.1, 0.86, 1.12, 0, long, 0x35383c);
    for (const v of [1.5, 2.8]) for (const s of [-1, 1]) {
      const [cx, cz] = f.g(s * 0.98, v);
      for (let a = 0; a < 10; a++) {
        const [p, q] = [(a / 10) * Math.PI * 2, ((a + 1) / 10) * Math.PI * 2];
        const at = (t: number, o: number): [number, number, number] => [cx + o, 0.52 + Math.sin(t) * 0.52, cz + Math.cos(t) * 0.52];
        k.plain.quad(at(p, -0.24), at(p, 0.24), at(q, 0.24), at(q, -0.24), 0x1b1c1e, 0, 0, 0, 0);
        k.plain.tri([cx + s * 0.24, 0.52, cz], at(s > 0 ? q : p, s * 0.24), at(s > 0 ? p : q, s * 0.24), 0x2a2c2f);
      }
    }
    for (const s of [-1, 1]) box(k.metal, f, s * 0.8 - 0.07, s * 0.8 + 0.07, 0, 0.9, 10.6, 10.75, 0x55585c);
    solid(b, f, -w, w, 0, long, 0, 3.95);
  }
  // lamps under the deck
  for (const x of [-437, -427, -417, -407]) for (const z of [3122, 3134]) box(k.lamp, F, x - 0.7, x + 0.7, y - thick - 0.1, y - thick - 0.02, z - 0.12, z + 0.12, 0xfff2d2);
  b.light(0xffe9c4, 40, 26, -422 - O.x, 5.4, 3130 - O.z, 0.05);
  yield 'center crates';
  // the stone at the crossing
  const m = new Frame(C.MONUMENT.x - O.x, C.MONUMENT.z - O.z, C.MONUMENT.yaw);
  box(k.stone, m, -4.3, 4.3, 0, 0.5, -0.8, 0.8, 0xbfae90);
  box(k.plain, m, -3.9, 3.9, 0.5, 3, -0.45, 0.45, 0x6b4d36);
  box(k.stone, m, -4.1, 4.1, 3, 3.3, -0.6, 0.6, 0xbfae90);
  hangCell(k.art, k.art.cell(360, 120, stone), m, 0, 0.62, 7.4, 2.3, 0.47);
  solid(b, m, -4.3, 4.3, -0.8, 0.8, 0, 3.3);
  yield 'center stone';
}

function* above(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const c = collector();
  const white = deck(b, 0xd6d1c6);
  for (const [ring, top] of [[C.SOUTH, C.HIGH.south], [C.NORTH, C.HIGH.north], [C.REEF, C.HIGH.reef]] as const) {
    const l = ring.map(([x, z]): Pt => [x - O.x, z - O.z]);
    c.put(roof(l, top - 0.5), white);
    solidRing(b, l, 0, top - 0.5);
    yield 'center roof';
  }
  const map = picture(b, 512, 512, cells);
  map.repeat.set(1 / 4, 1 / 4);
  const blue = mat(b, { map, roughness: 0.34, metalness: 0.25 });
  const { long, deep, lane } = C.SLAB;
  let n = 0;
  for (const [x0, x1, z0, z1, on] of C.SOLAR) {
    const y = C.HIGH[on] - 0.5;
    const [cols, rows] = [Math.max(1, Math.floor((x1 - x0 + lane) / (long + lane))), Math.max(1, Math.floor((z1 - z0 + lane) / (deep + lane)))];
    const [w, d] = [(x1 - x0 + lane) / cols - lane, (z1 - z0 + lane) / rows - lane];
    const pos: number[] = [];
    const uv: number[] = [];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const [a, e] = [x0 + i * (w + lane), z0 + j * (d + lane)];
      // here and there a hatch or a machine stands where panels would
      const cut = (i * 7 + j * 5 + n) % 6 === 0 ? w * 0.42 : 0;
      const [l, r, f, s] = [a + cut - O.x, a + w - O.x, e - O.z, e + d - O.z];
      pos.push(l, y + 0.42, s, r, y + 0.42, s, r, y + 0.42, f, l, y + 0.42, s, r, y + 0.42, f, l, y + 0.42, f);
      uv.push(l, -s, r, -s, r, -f, l, -s, r, -f, l, -f);
      const F = new Frame(0, 0, 0);
      wall(k.metal, F, l, s, r, s, y, y + 0.42, 0x5d646c);
      wall(k.metal, F, r, s, r, f, y, y + 0.42, 0x5d646c);
      wall(k.metal, F, r, f, l, f, y, y + 0.42, 0x5d646c);
      wall(k.metal, F, l, f, l, s, y, y + 0.42, 0x5d646c);
      if (cut) box(k.plain, F, l - cut * 0.72, l - cut * 0.3, y, y + 1.5 + (i % 2) * 0.7, f + d * 0.3, f + d * 0.65, 0xc4c2ba);
    }
    n++;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    c.put(g, blue, false);
    yield 'center panels';
  }
  c.done(b);
  clad(b, stucco(b), 'stucco', 0xffd9a4, 0.2, 9);
  yield 'center stucco';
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
    seenFrom: 1000,
    paving: null,
    estimate: { vertices: 46000, geometryMB: 3.4, canvasMB: 18 },
    pieces: [halls, bay, yard, above],
  });
}
