// Sunset Station in Henderson, after photographs: the clock tower on the front corner, two gables like a mission's over the covered drive behind it, turrets with domes of clay
// between them; along the ring road the houses of a small Mediterranean town, a round corner with a roof like a hat, a second tower over a porch; the sand-coloured hotel with its
// name in lamps under half a sun; the lantern on the roof over the Gaudi Bar; the cinema, the garage, the big road sign, the pool among rocks with its lawns and a stage.
// Numbers: sunsetStationPlan.ts; its rooms: realMap/sunsetStationFacts.ts.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/sunsetStationFacts.ts';
import '../../world/sunsetStationCatalogs';
import { ROMAN_FONT, SLAB_FONT, drawn, words } from '../../districts/boneyardKit.ts';
import { flagpole, pierced, raised, shade, slope } from '../../districts/civicKit.ts';
import type { Hole } from '../../districts/civicKit.ts';
import { forecourt } from '../../districts/hallKit.ts';
import { Frame, box, hangCell, plate, sheetOf, solid, urn, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { boulder, gravel, pathLight } from '../../districts/heroNorthKit.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';
import { CYPRESS, DATE, FAN, HEDGE, LEAF, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { wordsPen } from '../../districts/signLetters.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { SUNSET as W, hotelAt } from './sunsetStationPlan.ts';
import { LOT_Y, UNDER_WATER, Works, archPane, deck, driveway, hip, inside, loungers, near, once, overLot, plantRoom, pool, quoin, sides, uplit, yawOf } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = W.origin;
const H = W.walls;
const [SAND, KHAKI, CREAM, OCHRE, PALE] = [0xd6c49c, 0xc4b189, 0xecdcb6, 0xdcb877, 0xf0e9d8];
const [UMBER, CLAY, TILE, RED, IRON] = [0x6b513e, 0xb4634a, 0xc4775c, 0xa8432f, 0x241f1c];
const WARM = 0xffd690;
type Ctx = CanvasRenderingContext2D;

// ---- what is painted

/** A moulding round an opening, as civicKit's `surround`, its bow in few pieces: there are three hundred of them. */
function surround(f: Faces, F: Frame, h: Hole, w: number, v: number, out: number, c: number, sill = 0): void {
  const [a, r] = [h.u - h.w / 2, h.w / 2];
  const m = h.arch ? (h.w > 1.9 ? 7 : h.w > 1.2 ? 5 : 4) : 0;
  const mid = h.y1 - r;
  const line = (d: number): P2[] => [[a - d, h.y0], ...(h.arch ? Array.from({ length: m + 1 }, (_, i): P2 => { const q = Math.PI * (1 - i / m); return [h.u + Math.cos(q) * (r + d), mid + Math.sin(q) * (r + d)]; }) : [[a - d, h.y1 + d], [a + h.w + d, h.y1 + d]] as P2[]), [a + h.w + d, h.y0]];
  const [inner, outer] = [line(0), line(w)];
  for (let i = 1; i < inner.length; i++) {
    const [[pu, py], [qu, qy], [ru, ry], [su, sy]] = [inner[i - 1], inner[i], outer[i], outer[i - 1]];
    f.quad(F.p(pu, py, v + out), F.p(qu, qy, v + out), F.p(ru, ry, v + out), F.p(su, sy, v + out), c, pu, qu, py, qy);
    f.quad(F.p(su, sy, v + out), F.p(ru, ry, v + out), F.p(ru, ry, v), F.p(su, sy, v), c, 0, 0, 0, 0);
  }
  if (sill) box(f, F, a - w, a + h.w + w, h.y0 - 0.14, h.y0, v - 0.02, v + sill, c, false);
}
/** The house's name: broad red letters, a row of small lamps in them. */
const lamps = (text: string): Paint => (g, w, h, dark) => {
  const pen = (): void => wordsPen(text, SLAB_FONT)(g as Ctx, w, h);
  g.fillStyle = dark ? '#ff4a26' : '#9c1f12';
  // (drawn a little wider than the type is: it has to be read from the road)
  for (const [x, y] of [[0, 0], [w * 0.0035, 0], [-w * 0.0035, 0], [0, h * 0.02], [0, -h * 0.02]] as const) { g.save(); g.translate(x, y); pen(); g.restore(); }
  // (the lamps only where a letter is)
  g.globalCompositeOperation = 'source-atop';
  const lines = text.split('\n').length;
  const step = h / lines / 7;
  for (let j = 0; j * step < h; j++) for (let i = 0; i * step < w; i++) { g.fillStyle = dark ? '#ffd48a' : '#d8703a'; g.beginPath(); g.arc((i + (j % 2) / 2) * step, (j + 0.5) * step, step * 0.15, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over';
};
/** Half a sun over a horizon, its rays like flames. */
const sunPen = (g: Ctx, w: number, h: number): void => {
  const [x, y, r] = [w / 2, h, h * 0.42];
  g.beginPath();
  g.arc(x, y, r, Math.PI, 0);
  g.closePath();
  g.fill();
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.02 + (i / 8) * 0.96);
    const long = (i % 2 ? 0.72 : 1) * (i === 0 || i === 8 ? w * 0.47 : h * 0.96);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (d: number, e: number): [number, number] => [x + c * d - s * e, y + s * d + c * e];
    const b = h * 0.075;
    g.beginPath();
    g.moveTo(...at(r * 0.94, -b));
    g.bezierCurveTo(...at(r + (long - r) * 0.35, -b * 1.9), ...at(r + (long - r) * 0.6, b * 0.9), ...at(long, 0));
    g.bezierCurveTo(...at(r + (long - r) * 0.6, b * 2), ...at(r + (long - r) * 0.35, -b * 0.1), ...at(r * 0.94, b));
    g.closePath();
    g.fill();
  }
};
const sun: Paint = (g, w, h, dark) => {
  const s = g.createRadialGradient(w / 2, h, h * 0.1, w / 2, h, h);
  s.addColorStop(0, dark ? '#ffe98a' : '#f2c04a');
  s.addColorStop(0.42, dark ? '#ffc24a' : '#e0982c');
  s.addColorStop(1, dark ? '#ff5a1e' : '#c8501e');
  g.fillStyle = s;
  sunPen(g as Ctx, w, h);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = dark ? '#fff6c8' : '#fbe08a';
  for (let j = 0; j < 13; j++) for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(((i + (j % 2) / 2) * w) / 40, ((j + 0.5) * h) / 13, h * 0.016, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over';
};
/** The name or the sun on a wall: a body of metal, the lamps on its face. */
function lettering(k: Kit, F: Frame, text: string, u: number, y: number, v: number, w: number, h: number, d = 0.3): void {
  raised(k, F, words(text, SLAB_FONT, w, h), u, y, v, d, 0x7a1c12, 0x5c1610, k.plain);
  const px = Math.min(620, text.length * 72);
  hangCell(k.art, once(k, `lamps${text}`, px, Math.round((px * h) / w), lamps(text)), F, u, y - h / 2, w, h, v + d + 0.03);
}
function halfSun(k: Kit, F: Frame, u: number, y: number, v: number, w: number, d = 0.24): void {
  const h = w / 2.1;
  raised(k, F, drawn('sunset-station-sun', w, h, sunPen), u, y + h / 2, v, d, 0xb85a1c, 0x8a3a14, k.plain);
  hangCell(k.art, once(k, 'sun', 252, 120, sun), F, u, y, w, h, v + d + 0.03);
}

/** A window under an arch; `i`: which of them are lit. */
const arched = (k: Kit, i: number) => once(k, `arched${i % 4}`, 76, 120, archPane({ frame: '#4c382a', cols: 3, rows: 4, fan: 4, day: ['#71858c', '#28343a'], lit: i % 4 === 3 ? ['#2a221a', '#1c1712'] : i % 4 ? ['#ffe0a0', '#e0923e'] : ['#ffcf7a', '#c8702c'] }));
/** A shop's window seen from the road: a dark frame, a shelf with goods in the light, or a blind with the word for evening. */
const shop = (k: Kit, i: number) => once(k, `shop${i % 4}`, 120, 110, (g, w, h, dark) => {
  fill(g, '#2c211a', 0, 0, w, h);
  const s = g.createLinearGradient(0, 0, 0, h);
  const c = [['#ffd48a', '#b8662c'], ['#f7c0a0', '#8a4a5a'], ['#d8e4b0', '#6a7a3a'], ['#ffcf90', '#a8542a']][i % 4];
  s.addColorStop(0, dark ? c[0] : '#5f7178'); s.addColorStop(1, dark ? c[1] : '#262f33');
  g.fillStyle = s;
  g.fillRect(6, 6, w - 12, h - 12);
  const hues = ['#c8452e', '#e8b44a', '#3f7a6a', '#f0e4c8', '#5a4a8a'];
  for (let r = 0; r < 2; r++) { fill(g, dark ? '#5a3a20' : '#1c2326', 8, h * (0.56 + r * 0.26), w - 16, 3); for (let j = 0; j < 9; j++) { g.globalAlpha = dark ? 0.95 : 0.4; fill(g, hues[(j * 3 + r + i) % 5], 12 + j * 11, h * (0.56 + r * 0.26) - 8 - ((j * 5 + i) % 4) * 3, 8, 8 + ((j * 5 + i) % 4) * 3); g.globalAlpha = 1; } }
  fill(g, '#2c211a', w / 3 - 2, 0, 4, h); fill(g, '#2c211a', (w * 2) / 3 - 2, 0, 4, h); fill(g, '#2c211a', 0, h * 0.24, w, 4);
});
/** Wrought iron: two rails, bars between them, a scroll in every second gap. The wall shows through. */
const ironwork = (k: Kit) => once(k, 'iron', 128, 48, (g, w, h) => {
  g.strokeStyle = '#1c1816'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, 3); g.lineTo(w, 3); g.moveTo(0, h - 3); g.lineTo(w, h - 3); g.stroke();
  g.lineWidth = 3;
  for (let i = 0; i <= 10; i++) { const x = 2 + (i * (w - 4)) / 10; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); if (i % 2) { g.beginPath(); g.arc(x + (w - 4) / 20, h / 2, 4.6, 0, 7); g.stroke(); } }
});
/** Two floors of the hotel in one frame: a room's window over another, white bars, a sill between them. Some rooms are lit. */
const rooms = (k: Kit, i: number) => once(k, `rooms${i % 7}`, 64, 96, (g, w, h, dark) => {
  fill(g, dark ? '#a89058' : '#e9dfc6', 0, 0, w, h);
  for (let r = 0; r < 2; r++) {
    const y = r * h * 0.5 + 3;
    const on = dark && (i * 5 + r * 3) % 7 < 2;
    const s = g.createLinearGradient(0, y, 0, y + h * 0.42);
    s.addColorStop(0, dark ? (on ? '#ffe2a2' : '#3a3222') : '#93a3a6'); s.addColorStop(1, dark ? (on ? '#d8963e' : '#1e1a12') : '#4a585e');
    g.fillStyle = s;
    g.fillRect(4, y, w - 8, h * 0.43);
    if ((i + r) % 3 === 0) fill(g, dark ? (on ? 'rgba(255,240,200,0.7)' : 'rgba(120,104,70,0.5)') : 'rgba(232,226,208,0.75)', 4, y, (w - 8) * 0.34, h * 0.43);
    for (let c = 1; c < 3; c++) fill(g, dark ? '#a89058' : '#f2ead6', 4 + (c * (w - 8)) / 3 - 1.5, y, 3, h * 0.43);
    fill(g, dark ? '#a89058' : '#f2ead6', 4, y + h * 0.14, w - 8, 2.4);
  }
});

// ---- pieces of a front

interface Bow { readonly u: number; readonly w: number; readonly spring: number; readonly rise: number }
/** A wall with flat bows cut through it from the ground; its top edge may run in any line. Both faces, the soffits and the jambs. */
function bowed(f: Faces, F: Frame, u0: number, u1: number, bows: readonly Bow[], top: number | ((u: number) => number), v: number, d: number, c: number, under: number, cuts: readonly number[] = [], base = 0): void {
  const high = typeof top === 'number' ? () => top : top;
  const us = [...new Set([u0, u1, ...cuts.filter((u) => u > u0 && u < u1), ...bows.flatMap((b) => Array.from({ length: 13 }, (_, i) => b.u - (b.w / 2) * Math.cos((i / 12) * Math.PI)))])].sort((p, q) => p - q);
  for (let i = 1; i < us.length; i++) {
    const [a, e] = [us[i - 1], us[i]];
    if (e - a < 0.002) continue;
    const m = (a + e) / 2;
    const b = bows.find((q) => Math.abs(m - q.u) < q.w / 2);
    const low = (u: number): number => (b ? b.spring + b.rise * Math.sqrt(Math.max(0, 1 - ((u - b.u) / (b.w / 2)) ** 2)) : base);
    f.quad(F.p(a, low(a), v), F.p(e, low(e), v), F.p(e, high(e - 1e-4), v), F.p(a, high(a + 1e-4), v), c, a, e, low(m), high(m));
    f.quad(F.p(e, low(e), v - d), F.p(a, low(a), v - d), F.p(a, high(a + 1e-4), v - d), F.p(e, high(e - 1e-4), v - d), c, a, e, low(m), high(m));
    f.quad(F.p(a, high(a + 1e-4), v), F.p(e, high(e - 1e-4), v), F.p(e, high(e - 1e-4), v - d), F.p(a, high(a + 1e-4), v - d), c);
    if (b) f.quad(F.p(a, low(a), v - d), F.p(e, low(e), v - d), F.p(e, low(e), v), F.p(a, low(a), v), under);
  }
  for (const b of bows) for (const s of [-1, 1]) {
    const u = b.u + (s * b.w) / 2;
    if (s < 0) wall(f, F, u, v, u, v - d, 0, b.spring, under); else wall(f, F, u, v - d, u, v, 0, b.spring, under);
  }
  for (const [u, s] of [[u0, -1], [u1, 1]] as const) if (s < 0) wall(f, F, u, v - d, u, v, base, high(u + 1e-4), c); else wall(f, F, u, v, u, v - d, base, high(u - 1e-4), c);
}
/** The outline of a mission's gable from its shoulders to its crown, as a height for every place; `half` wide each way, `rise` high. */
const mission = (half: number, y: number, rise: number) => (u: number): number => {
  const t = Math.abs(u) / half;
  const hollow = (a: number, b: number, lo: number, hi: number): number => lo + (hi - lo) * (1 - Math.sqrt(Math.max(0, 1 - ((a - t) / (a - b)) ** 2)));
  if (t > 0.84) return y;
  if (t > 0.66) return y + rise * hollow(0.84, 0.66, 0, 0.32);
  if (t > 0.48) return y + rise * 0.42;
  if (t > 0.27) return y + rise * hollow(0.48, 0.27, 0.42, 0.74);
  return y + rise * (0.8 + 0.2 * Math.sqrt(Math.max(0, 1 - (t / 0.27) ** 2)));
};
const missionCuts = (half: number): number[] => [0.84, 0.8, 0.76, 0.72, 0.68, 0.66, 0.48, 0.43, 0.38, 0.33, 0.29, 0.27, 0.25, 0.2, 0.14, 0.07, 0].flatMap((t) => (t ? [-t * half, t * half] : [0]));
/** White moulding along such an edge, `m` wide, `out` before the wall. */
function edging(f: Faces, F: Frame, u0: number, u1: number, top: (u: number) => number, v: number, m: number, out: number, c: number, cuts: readonly number[]): void {
  const us = [...new Set([u0, u1, ...cuts.filter((u) => u > u0 && u < u1)])].sort((p, q) => p - q);
  for (let i = 1; i < us.length; i++) {
    const [a, e] = [us[i - 1], us[i]];
    const [ya, ye] = [top(a + 1e-4), top(e - 1e-4)];
    f.quad(F.p(a, ya - m, v + out), F.p(e, ye - m, v + out), F.p(e, ye + 0.08, v + out), F.p(a, ya + 0.08, v + out), c);
    f.quad(F.p(a, ya + 0.08, v + out), F.p(e, ye + 0.08, v + out), F.p(e, ye + 0.08, v - 0.2), F.p(a, ya + 0.08, v - 0.2), c);
    f.quad(F.p(e, ye - m, v), F.p(a, ya - m, v), F.p(a, ya - m, v + out), F.p(e, ye - m, v + out), c);
    // where the edge steps up, the moulding stands on end
    if (i > 1) { const y0 = top(a - 1e-4); if (Math.abs(y0 - ya) > 0.1) { const s = ya > y0 ? 1 : -1; box(f, F, s > 0 ? a : a - m, s > 0 ? a + m : a, Math.min(y0, ya) - m, Math.max(y0, ya) + 0.08, v - 0.2, v + out + 0.02, c); } }
  }
}
/** A roof of `n` sides from its eave to its point, [distance of a side from the middle, height] row by row: a dome on a square tower with four of them, a hat on a round one with many. */
function crown(w: Works, F: Frame, n: number, rows: readonly P2[], c: number): void {
  const t = Math.tan(Math.PI / n);
  for (let q = 0; q < n; q++) {
    const S = F.at(0, 0, (q / n) * Math.PI * 2);
    for (let i = 1; i < rows.length; i++) { const [[r0, y0], [r1, y1]] = [rows[i - 1], rows[i]]; slope(w.roof, S, [[-r0 * t, y0, r0], [r0 * t, y0, r0]], [[-r1 * t, y1, r1], [r1 * t, y1, r1]], c); }
  }
}
const dome = (half: number, y: number, rise: number, n = 6): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (Math.PI / 2); return [half * Math.cos(a) ** 0.8 + 0.02, y + rise * Math.sin(a)] as const; });
/** A ball and a spike of stone on a roof. */
function finial(f: Faces, x: number, z: number, y: number, h: number, c = PALE): void {
  f.post(x, z, h * 0.2, y - 0.2, y + h * 0.16, c, 10, h * 0.15);
  f.post(x, z, h * 0.16, y + h * 0.16, y + h * 0.34, c, 10, h * 0.2);
  f.post(x, z, h * 0.2, y + h * 0.34, y + h * 0.48, c, 10, h * 0.07);
  f.post(x, z, h * 0.08, y + h * 0.48, y + h, c, 8, 0.01);
}
/** A cornice round all four sides of a square block. */
const ledge = (f: Faces, F: Frame, a: number, c: number, y: number, steps: readonly (readonly [h: number, out: number, c: number])[]): number => { let at = y; for (const [h, o, col] of steps) { box(f, F, -a - o, a + o, at, at + h, -c - o, c + o, col); at += h; } return at; };
/** A small balcony: a slab on two steps, a rail of iron round it. */
function balcony(w: Works, F: Frame, u: number, y: number, v: number, wide: number, deep = 0.75): void {
  const a = wide / 2;
  box(w.lit, F, u - a, u + a, y - 0.16, y, v, v + deep, PALE);
  box(w.lit, F, u - a * 0.7, u + a * 0.7, y - 0.38, y - 0.16, v, v + deep * 0.6, PALE);
  const c = ironwork(w.k);
  const [L, R] = [F.at(u - a + 0.03, v + deep / 2, -Math.PI / 2), F.at(u + a - 0.03, v + deep / 2, Math.PI / 2)];
  hangCell(w.k.art, c, F, u, y, wide, 0.8, v + deep - 0.03);
  for (const S of [L, R]) hangCell(w.k.art, c, S, 0, y, deep, 0.8, 0);
}
/** A lamp of iron on a wall, lit at dusk. */
function lantern(k: Kit, F: Frame, u: number, y: number, v: number): void {
  box(k.metal, F, u - 0.03, u + 0.03, y + 0.42, y + 0.48, v, v + 0.34, IRON);
  box(k.lamp, F, u - 0.12, u + 0.12, y, y + 0.36, v + 0.22, v + 0.46, WARM);
  box(k.metal, F, u - 0.16, u + 0.16, y + 0.36, y + 0.42, v + 0.18, v + 0.5, IRON);
}
/** Turned posts between two rails. */
function balusters(f: Faces, F: Frame, u0: number, u1: number, y: number, v: number, step = 0.78): void {
  box(f, F, u0, u1, y + 0.84, y + 1, v - 0.14, v + 0.14, PALE);
  box(f, F, u0, u1, y, y + 0.12, v - 0.12, v + 0.12, PALE, false);
  const n = Math.max(1, Math.round((u1 - u0) / step));
  for (let i = 0; i <= n; i++) { const [u, r] = [u0 + ((u1 - u0) * i) / n, i % 8 === 0 || i === n ? 0.2 : 0.08]; box(f, F, u - r, u + r, y + 0.12, y + 0.84, v - r * 0.8, v + r * 0.8, PALE, false); }
}
/** A pilaster with a long panel let into it and a round boss in its middle. */
function panelled(f: Faces, F: Frame, u: number, a: number, y0: number, y1: number, v: number, boss = true): void {
  box(f, F, u - a, u + a, y0, y1, v, v + 0.3, PALE, false);
  const m = (y0 + y1) / 2;
  for (const [p, q] of boss ? [[y0 + 0.5, m - 1.3], [m + 1.3, y1 - 0.5]] : [[y0 + 0.4, y1 - 0.4]]) box(f, F, u - a * 0.52, u + a * 0.52, p, q, v + 0.3, v + 0.34, SAND, false);
  if (boss) { const pts = Array.from({ length: 14 }, (_, i): P2 => [u + Math.cos((i / 14) * Math.PI * 2) * a * 0.62, m + Math.sin((i / 14) * Math.PI * 2) * a * 0.62]); plate(f, F, pts, v + 0.42, SAND, 0.12, PALE, false); }
}

/** An urn as one sees it from the street, `h` high. */
function vase(f: Faces, x: number, z: number, h: number, c: number, y: number): void {
  f.post(x, z, h * 0.2, y, y + h * 0.16, c, 6);
  f.post(x, z, h * 0.1, y + h * 0.16, y + h * 0.8, c, 6, h * 0.3);
  f.post(x, z, h * 0.22, y + h * 0.8, y + h, c, 6, h * 0.05);
}

// ---- the hotel

function* hotel(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const T = W.hotel;
  const [hx, hz] = hotelAt(0, 0);
  const B = new Frame(hx - O.x, hz - O.z, yawOf([-0.6859, 0.7276]));
  const ring = (u: readonly [number, number], v: readonly [number, number]): P2[] => [B.g(u[0], v[0]), B.g(u[1], v[0]), B.g(u[1], v[1]), B.g(u[0], v[1])];
  for (const [u, v, top] of [[T.end.u, T.end.v, T.attic], [T.slab.u, T.slab.v, T.roof], [T.tiled.u, T.tiled.v, T.tiled.eave], [T.plain.u, T.plain.v, T.plain.top]] as const) footprintColliders(b, ring(u, v), 0, top);
  // ---- the slab: ten bays on each long side, eight rows of windows of two floors each, a row of tall arches, the frieze with the name
  const [s0, s1] = T.slab.u;
  const half = (s1 - s0) / 2;
  const pitch = (half * 2) / 10;
  const crest = mission(9.4, T.roof + 0.3, 3.1);
  for (const [n, F] of [B.turn((s0 + s1) / 2, T.slab.v[0], 2), B.turn((s0 + s1) / 2, T.slab.v[1], 0)].entries()) {
    wall(lit, F, -half, 0, half, 0, 0, T.roof, SAND);
    for (let i = 0; i < 10; i++) {
      const u = -half + (i + 0.5) * pitch;
      for (let r = 0; r < T.rows; r++) hangCell(k.art, rooms(k, i * 3 + r * 5 + n), F, u, T.foot + 0.55 + r * T.pitch, 3.1, 4.75, 0.05);
      const arch: Hole = { u, w: 2.7, y0: T.arches + 0.5, y1: T.frieze - 0.7, arch: true };
      hangCell(k.art, arched(k, i * 2 + n), F, u, arch.y0, arch.w, arch.y1 - arch.y0, 0.05);
      surround(lit, F, arch, 0.22, 0, 0.22, PALE, 0.4);
    }
    for (let i = 0; i <= 10; i++) { const u = -half + i * pitch; box(lit, F, Math.max(-half, u - 0.3), Math.min(half, u + 0.3), T.foot, T.frieze, 0, 0.32, PALE, false); }
    for (let r = 1; r < T.rows; r++) box(lit, F, -half, half, T.foot + r * T.pitch - 0.12, T.foot + r * T.pitch + 0.16, 0, 0.2, PALE);
    for (const [y, h, o] of [[T.arches - 0.3, 0.5, 0.5], [T.frieze, 0.5, 0.55], [T.roof - 0.5, 0.45, 0.6], [T.roof - 0.05, 0.4, 0.95]] as const) box(lit, F, -half, half, y, y + h, 0, o, PALE);
    // the curved gable over the middle, the name with half a sun between its words
    bowed(lit, F, -9.4, 9.4, [], (u) => crest(u), 0.4, 0.8, SAND, SAND, missionCuts(9.4), T.roof - 0.1);
    edging(lit, F, -9.4, 9.4, crest, 0.4, 0.4, 0.2, PALE, missionCuts(9.4));
    lettering(k, F, 'SUNSET', -9.6, 61.1, 0.1, 13.6, 2.7);
    halfSun(k, F, 0, 59.9, 0.1, 5.2);
    lettering(k, F, 'STATION', 9.9, 61.1, 0.1, 14.2, 2.7);
    finial(w.plain, ...F.g(0, 0), T.roof + 3.3, 2.6);
  }
  // its short end over the lower blocks
  const Q = B.turn(s0, (T.slab.v[0] + T.slab.v[1]) / 2, 3);
  wall(lit, Q, -8.9, 0, 8.9, 0, 0, T.roof, SAND);
  for (const u of [-7.6, 7.6]) panelled(lit, Q, u, 1, 50, T.roof - 0.8, 0, false);
  box(lit, Q, -8.9, 8.9, T.roof - 0.5, T.roof + 0.35, 0, 0.6, PALE);
  w.plain.flat(ring(T.slab.u, T.slab.v), T.roof, true, 0xe2dccd);
  yield 'sunset station rooms';
  // ---- the end block: a plain face between two tall piers, the name in two lines, towers on its corners
  const E = B.turn(0, 11.35, 1);
  const [ea, ed] = [11.35, 5.5];
  for (const [q, F, a] of [[0, E, ea], [1, B.turn(-ed, 0, 2), ed], [2, B.turn(-11, 11.35, 3), ea], [3, B.turn(-ed, 22.7, 0), ed]] as const) {
    wall(lit, F, -a, 0, a, 0, q === 2 ? T.roof - 1 : 0, T.attic, SAND);
    if (q === 2) { box(lit, F, -a, a, T.attic - 0.5, T.attic + 0.4, 0, 0.5, PALE); continue; }
    for (const u of [-a + 1.35, a - 1.35]) for (const [y0, y1] of [[T.foot + 0.4, 20.6], [21.2, 35.4], [36, 50.2]] as const) panelled(lit, F, u, 1.15, y0, y1, 0);
    // open joints in the plain wall, a belt of flat panels, then the attic
    for (let y = 13; y < 50; y += 6.2) box(lit, F, -a + 2.6, a - 2.6, y, y + 0.09, 0, 0.04, shade(SAND, 0.84), false);
    for (const [y, h, o] of [[50.4, 0.45, 0.6], [53.4, 0.5, 0.75], [T.attic - 0.9, 0.5, 0.7], [T.attic - 0.4, 0.5, 1.1]] as const) box(lit, F, -a - 0.1, a + 0.1, y, y + h, 0, o, PALE);
    const m = q ? 3 : 7;
    for (let i = 0; i < m; i++) { const [l, u] = [(a * 2 - 1.2) / m, -a + 0.6 + ((i + 0.5) * (a * 2 - 1.2)) / m]; box(lit, F, u - l / 2 + 0.25, u + l / 2 - 0.25, 51.3, 53, 0, 0.16, PALE, false); box(lit, F, u - l / 2 + 0.5, u + l / 2 - 0.5, 51.55, 52.75, 0.16, 0.2, SAND, false); }
    if (q) for (const u of [-2.7, 0, 2.7]) { const h: Hole = { u, w: 1.3, y0: 56, y1: 63.6, arch: true }; hangCell(k.art, arched(k, 3), F, u, h.y0, h.w, h.y1 - h.y0, 0.05); surround(lit, F, h, 0.24, 0, 0.2, PALE, 0.3); }
    if (q) balusters(lit, F, -a + 1.4, a - 1.4, T.attic + 0.1, 0.5, 1.1);
  }
  const brow = mission(8.6, T.attic + 0.1, 3.4);
  bowed(lit, E, -8.6, 8.6, [], brow, 0.5, 0.9, SAND, SAND, missionCuts(8.6), T.attic - 0.1);
  edging(lit, E, -8.6, 8.6, brow, 0.5, 0.42, 0.22, PALE, missionCuts(8.6));
  lettering(k, E, 'SUNSET', 0, 61.4, 0.1, 15.4, 3, 0.4);
  lettering(k, E, 'STATION', 0, 57, 0.1, 16.8, 3, 0.4);
  halfSun(k, E, 0, 63.5, 0.56, 8.4, 0.3);
  for (const [u, v] of [[-1.2, 1.2], [-1.2, 21.5], [-9.8, 1.2], [-9.8, 21.5]] as const) {
    const C = B.at(u, v, 0);
    box(lit, C, -1.35, 1.35, T.attic - 3, T.attic + 1.9, -1.35, 1.35, SAND, false);
    ledge(lit, C, 1.35, 1.35, T.attic + 1.9, [[0.3, 0.3, PALE], [0.25, 0.5, PALE]]);
    crown(w, C, 4, dome(1.5, T.attic + 2.45, 1.1, 4), CLAY);
    finial(w.plain, C.x, C.z, T.attic + 3.4, 0.75);
  }
  w.plain.flat(ring(T.end.u, T.end.v), T.attic - 0.1, true, 0xe2dccd);
  flagpole(k, B, -5.5, 11.35, T.attic - 0.1, 7.4, 3.4);
  // ---- the two lower blocks at the far end: one under a hip roof of clay, one with a flat roof behind a rail
  const C = B.at((T.tiled.u[0] + T.tiled.u[1]) / 2, 12, 0);
  for (const [q, a, d] of [[1, 9, 6], [0, 6, 9], [3, 9, 6], [2, 6, 9]] as const) {
    if (q === 1) continue;
    const F = C.turn(0, 0, q).at(0, d, 0);
    wall(lit, F, -a, 0, a, 0, 0, T.tiled.eave, SAND);
    for (const u of [-a + 0.9, a - 0.9]) box(lit, F, u - 0.55, u + 0.55, T.foot, T.tiled.eave - 1, 0, 0.26, PALE, false);
    for (let r = 0; r < 14; r++) for (const u of q === 3 ? [-3.4, 3.4] : [0]) { hangCell(k.art, arched(k, r % 3 ? 3 : 0), F, u, 8.6 + r * 2.85, 0.9, 1.5, 0.05); box(lit, F, u - 0.6, u + 0.6, 8.42 + r * 2.85, 8.6 + r * 2.85, 0, 0.16, PALE, false); }
    box(lit, F, -a - 0.4, a + 0.4, T.tiled.eave - 1, T.tiled.eave, 0, 0.5, PALE);
  }
  {
    const [a, c, y] = [7.1, 10.1, T.tiled.eave];
    box(w.plain, C, -a, a, y, y + 0.24, -c, c, PALE);
    const [d, hi] = [5.6, y + 2.9];
    const [p, q, r, s]: P3[] = [[-a, y + 0.24, c], [a, y + 0.24, c], [a, y + 0.24, -c], [-a, y + 0.24, -c]];
    const [e, f, g, h]: P3[] = [[-a + d, hi, c - d], [a - d, hi, c - d], [a - d, hi, -c + d], [-a + d, hi, -c + d]];
    for (const [l0, l1, h0, h1] of [[p, q, e, f], [q, r, f, g], [r, s, g, h], [s, p, h, e]] as const) slope(w.roof, C, [l0, l1], [h0, h1], TILE);
    box(w.plain, C, -a + d, a - d, hi - 0.05, hi + 0.12, -c + d, c - d, TILE, false);
  }
  const D = B.at((T.plain.u[0] + T.plain.u[1]) / 2, -1, 0);
  for (const [q, a, d] of [[1, 4, 6.2], [2, 6.2, 4], [3, 4, 6.2], [0, 6.2, 4]] as const) {
    const F = D.turn(0, 0, q).at(0, d, 0);
    wall(lit, F, -a, 0, a, 0, 0, T.plain.top, SAND);
    if (q === 0) continue;
    for (const u of [-a + 0.8, a - 0.8]) box(lit, F, u - 0.5, u + 0.5, T.foot, T.plain.top - 1, 0, 0.24, PALE, false);
    if (q === 2) for (let r = 0; r < 8; r++) { hangCell(k.art, arched(k, r % 3 ? 3 : 1), F, 0, 8.4 + r * 2.85, 0.9, 1.5, 0.05); box(lit, F, -0.6, 0.6, 8.22 + r * 2.85, 8.4 + r * 2.85, 0, 0.16, PALE, false); }
    box(lit, F, -a - 0.35, a + 0.35, T.plain.top - 1, T.plain.top, 0, 0.45, PALE);
    balusters(lit, F, -a, a, T.plain.top, 0, 1.1);
    const small = mission(2.6, T.plain.top + 0.2, 1.7);
    bowed(lit, F, -2.6, 2.6, [], small, 0.3, 0.5, SAND, SAND, missionCuts(2.6), T.plain.top - 0.1);
    edging(lit, F, -2.6, 2.6, small, 0.3, 0.2, 0.14, PALE, missionCuts(2.6));
  }
  w.plain.flat(ring(T.plain.u, T.plain.v), T.plain.top - 0.02, true, 0xe2dccd);
  yield* w.lay({ up: { glow: 0xffbe48, night: 0.62, y: T.foot, reach: 24 }, night: 0.34 });
}

// ---- the front corner

/** A clock's face: numerals round a sun, the hands at ten past ten. */
const clockFace: Paint = (g, w, h, dark) => {
  const r = w / 2;
  const disc = (q: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.arc(r, h / 2, q, 0, 7); g.fill(); };
  disc(r, '#4a3424'); disc(r * 0.93, dark ? '#fff0c4' : '#efe6cf'); disc(r * 0.6, dark ? '#ffd88a' : '#e2d2a8'); disc(r * 0.57, dark ? '#fff0c4' : '#efe6cf');
  g.fillStyle = dark ? '#e8a03a' : '#c98f3c';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(r + Math.cos(a - 0.2) * r * 0.16, h / 2 + Math.sin(a - 0.2) * r * 0.16); g.lineTo(r + Math.cos(a) * r * 0.5, h / 2 + Math.sin(a) * r * 0.5); g.lineTo(r + Math.cos(a + 0.2) * r * 0.16, h / 2 + Math.sin(a + 0.2) * r * 0.16); g.fill(); }
  g.fillStyle = '#2c2018'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${Math.round(w * 0.12)}px Georgia, serif`;
  for (const [i, t] of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].entries()) { const a = (i / 12) * Math.PI * 2; g.save(); g.translate(r + Math.sin(a) * r * 0.76, h / 2 - Math.cos(a) * r * 0.76); g.rotate(a); g.fillText(t, 0, 0); g.restore(); }
  g.strokeStyle = '#1c140e'; g.lineCap = 'round';
  for (const [a, l, t] of [[-1.05, 0.44, 0.07], [1.05, 0.66, 0.045]] as const) { g.lineWidth = w * t; g.beginPath(); g.moveTo(r, h / 2); g.lineTo(r + Math.sin(a) * r * l, h / 2 - Math.cos(a) * r * l); g.stroke(); }
};

/** The clock tower. One walks through its foot: it stands on four piers, a bow between them on every side. */
function clockTower(w: Works, green: Faces): void {
  const { b, k, lit } = w;
  const C = W.clock;
  const F = new Frame(C.x - O.x, C.z - O.z, Math.PI);
  const { a, c } = C;
  const top = C.block - 1.8;
  for (let q = 0; q < 4; q++) {
    const [hw, v] = q % 2 ? [c, a] : [a, c];
    const S = F.turn(0, 0, q);
    const way: Bow = q % 2 ? { u: 0, w: 5.2, spring: 3.6, rise: 0.9 } : { u: 0, w: 8.2, spring: 4, rise: 0.8 };
    // (green lamps on the two faces beside the front, as it is there)
    const f = q % 2 ? green : lit;
    bowed(f, S, -hw, hw, [way], top, v, 1.5, KHAKI, PALE);
    edging(lit, S, -way.w / 2 - 0.3, way.w / 2 + 0.3, (u) => way.spring + (Math.abs(u) < way.w / 2 ? way.rise * Math.sqrt(1 - (u / (way.w / 2)) ** 2) : 0) + 0.4, v, 0.4, 0.2, PALE, Array.from({ length: 13 }, (_, i) => -(way.w / 2) * Math.cos((i / 12) * Math.PI) * 0.999));
    for (const s of [-1, 1]) {
      const u = s * (hw - 1.15);
      // a pier with a long panel as high as two floors, an urn on it, corner stones over that
      box(lit, S, u - 1.15, u + 1.15, 0, 1, v, v + 0.66, PALE, false);
      panelled(lit, S, u, 0.95, 1, 10.4, v + 0.2, false);
      box(lit, S, u - 1.25, u + 1.25, 10.4, 10.9, v, v + 0.7, PALE); box(lit, S, u - 1.05, u + 1.05, 10.9, 12.4, v, v + 0.56, KHAKI, false); box(lit, S, u - 1.2, u + 1.2, 12.4, 12.7, v, v + 0.7, PALE);
      vase(w.plain, ...S.g(u, v + 0.2), 1.5, PALE, 12.7);
      quoin(lit, S, s > 0 ? hw - 1.5 : -hw, s > 0 ? hw : -hw + 1.5, 13, top, v, 0.2, PALE, shade(PALE, 0.82), 1.1);
    }
    box(w.plain, S, -hw - 0.1, hw + 0.1, top, C.block - 0.9, v - 0.3, v + 0.14, UMBER);
    if (q % 2) {
      // three narrow windows together over a round balcony
      for (const u of [-1.5, 0, 1.5]) { const g: Hole = { u, w: 1.15, y0: 8.6, y1: u ? 12 : 12.9, arch: true }; hangCell(k.art, arched(k, u ? 1 : 0), S, u, g.y0, g.w, g.y1 - g.y0, v + 0.05); surround(green, S, g, 0.2, v, 0.2, PALE); }
      balcony(w, S, 0, 8.5, v, 4.6, 1);
      green.post(...S.g(0, v), 1.4, 7.2, 8.1, PALE, 14, 2);
    }
  }
  // the front's own gable: a flat relief with a white edge, the sun and the name in it
  const relief = mission(4.9, 12, 3.7);
  const R = F.at(0, c + 0.02, 0);
  bowed(lit, R, -4.9, 4.9, [{ u: 0, w: 8.4, spring: 4.2, rise: 0.8 }], relief, 0.2, 0.2, shade(KHAKI, 1.05), PALE, missionCuts(4.9));
  edging(lit, R, -4.9, 4.9, relief, 0.2, 0.42, 0.18, PALE, missionCuts(4.9));
  halfSun(k, R, 0, 10.8, 0.24, 5);
  lettering(k, R, 'SUNSET', 0, 9.6, 0.24, 7.6, 1.6);
  lettering(k, R, 'STATION', 0, 7.5, 0.24, 8.3, 1.6);
  // ceiling of the way through, a lamp under it
  w.plain.flat([F.g(-a, -c), F.g(a, -c), F.g(a, c), F.g(-a, c)], 5.5, false, UMBER);
  box(k.lamp, F, -0.35, 0.35, 4.7, 5.2, -0.35, 0.35, WARM); box(k.metal, F, -0.42, 0.42, 5.2, 5.3, -0.42, 0.42, IRON);
  // ---- the cornice and the terrace on it
  ledge(w.plain, F, a, c, C.block - 0.9, [[0.3, 0.5, UMBER], [0.3, 0.9, UMBER], [0.3, 1.2, UMBER]]);
  const iron = ironwork(k);
  for (let q = 0; q < 4; q++) {
    const [hw, v] = q % 2 ? [c, a] : [a, c];
    const S = F.turn(0, 0, q);
    for (const m of [-0.5, 0.5]) for (const T of [S.at(m * hw, v + 0.6, 0), S.at(m * hw, v + 0.58, Math.PI)]) hangCell(k.art, iron, T, 0, C.block, hw - 0.4, 1, 0);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const [x, z] = F.g(s * (a + 0.5), t * (c + 0.5)); w.plain.box(x, C.block + 0.6, z, 1, 1.2, 1, 0, PALE); vase(w.plain, x, z, 1.5, PALE, C.block + 1.2); }
  // ---- the room with the clocks: two arches a side, a column on each corner, a small pediment over each clock
  const [r, y0, eave] = [4.5, C.block, C.stage - 2.4];
  for (let q = 0; q < 4; q++) {
    const S = F.turn(0, 0, q);
    pierced(lit, S, -r, r, y0, eave, [-1.3, 1.3].map((u): Hole => ({ u, w: 2.1, y0: y0 + 0.5, y1: y0 + 4, arch: true })), r, KHAKI, 0.6, shade(KHAKI, 0.9));
    for (const u of [-1.3, 1.3]) surround(w.plain, S, { u, w: 2.1, y0: y0 + 0.5, y1: y0 + 4, arch: true }, 0.24, r, 0.1, UMBER);
    hangCell(k.art, once(k, 'clock', 150, 150, clockFace), S, 0, y0 + 4.55, 2.7, 2.7, r + 0.12);
    plate(lit, S, [[-3.1, eave - 0.1], [3.1, eave - 0.1], [0, eave + 2.3]], r + 0.05, KHAKI, 0.3);
    for (const s of [-1, 1]) {
      const [p, e]: P2[] = [[s * 3.5, eave - 0.2], [0, eave + 2.5]];
      const l = s > 0 ? [e, p] : [p, e];
      sheetOf(w.plain, S, [l[0][0], l[0][1], r + 0.7], [l[1][0], l[1][1], r + 0.7], [l[1][0], l[1][1] + 0.5, r + 0.7], [l[0][0], l[0][1] + 0.5, r + 0.7], UMBER);
      sheetOf(w.plain, S, [l[0][0], l[0][1] + 0.5, r + 0.7], [l[1][0], l[1][1] + 0.5, r + 0.7], [l[1][0], l[1][1] + 0.5, r - 1.8], [l[0][0], l[0][1] + 0.5, r - 1.8], UMBER);
      sheetOf(w.plain, S, [l[1][0], l[1][1], r + 0.7], [l[0][0], l[0][1], r + 0.7], [l[0][0], l[0][1], r], [l[1][0], l[1][1], r], UMBER);
      box(w.plain, S, s > 0 ? 3 : -r - 0.7, s > 0 ? r + 0.7 : -3, eave - 0.3, eave + 0.3, r, r + 0.7, UMBER);
    }
    const [x, z] = S.g(r + 0.1, r + 0.1);
    lit.post(x, z, 0.52, y0 + 0.5, eave - 1.1, PALE, 14, 0.44);
    lit.post(x, z, 0.72, y0, y0 + 0.5, PALE, 14); lit.post(x, z, 0.46, eave - 1.1, eave - 0.3, PALE, 14, 0.8);
    vase(w.plain, ...S.g(r - 0.2, r - 0.2), 1.5, PALE, C.stage - 1.2);
  }
  box(w.plain, F, -r, r, y0 + 4.2, y0 + 4.3, -r, r, UMBER);
  box(k.lamp, F, -1.4, 1.4, y0 + 4.1, y0 + 4.2, -1.4, 1.4, 0xffa050);
  ledge(w.plain, F, r - 0.2, r - 0.2, eave + 0.3, [[0.5, 0, UMBER], [0.4, 0.5, UMBER]]);
  // ---- the small room over it and the dome
  const h = 2.7;
  const u0 = eave + 1.2;
  box(lit, F, -h, h, u0, u0 + 3.1, -h, h, KHAKI, false);
  for (let q = 0; q < 4; q++) { const S = F.turn(0, 0, q); for (const [p, e, y1, y2] of [[-1.8, 1.8, u0 + 2.4, u0 + 2.7], [-1.8, 1.8, u0 + 0.6, u0 + 0.9], [-1.8, -1.5, u0 + 0.9, u0 + 2.4], [1.5, 1.8, u0 + 0.9, u0 + 2.4]] as const) box(w.plain, S, p, e, y1, y2, h, h + 0.1, UMBER, false); }
  const roof = ledge(w.plain, F, h, h, u0 + 3.1, [[0.3, 0.4, UMBER], [0.3, 0.8, UMBER], [0.3, 1.2, UMBER]]);
  crown(w, F, 4, [[h + 1, roof], ...dome(h + 0.3, roof + 0.25, 4)], CLAY);
  finial(w.plain, F.x, F.z, roof + 4.1, C.top - roof - 4.1);
  // ---- what is solid of it
  for (const s of [-1, 1]) for (const t of [-1, 1]) solid(b, F, s > 0 ? 4.1 : -a, s > 0 ? a : -4.1, t > 0 ? 2.6 : -c - 0.6, t > 0 ? c + 0.6 : -2.6, 0, 5.4, true);
  solid(b, F, -a, a, -c, c, 5.4, C.block, true);
  solid(b, F, -r, r, -r, r, C.block, C.top - 3, true);
}

/** A turret with a lantern of glass under a dome, turned an eighth. `s`: its size against the large ones. */
function turret(w: Works, x: number, z: number, h: number, s: number, yaw: number): void {
  const { b, k, lit } = w;
  const F = new Frame(x - O.x, z - O.z, yaw);
  const y = (v: number): number => v * s;
  for (let q = 0; q < 4; q++) {
    const S = F.turn(0, 0, q);
    wall(lit, S, -h, h, h, h, 0, y(14.6), KHAKI);
    for (const e of [-1, 1]) quoin(lit, S, e > 0 ? h - 0.9 * s : -h, e > 0 ? h : -h + 0.9 * s, 0.2, y(14.4), h, 0.18, PALE, shade(PALE, 0.82), 2 * s);
    // a niche with a lamp in it on the ground, a belt on small teeth, a window with a ledge, another higher up
    const n: Hole = { u: 0, w: 2 * s, y0: 0.5, y1: 3.4 * s, arch: true };
    hangCell(k.art, arched(k, 0), S, 0, n.y0, n.w, n.y1 - n.y0, h + 0.04);
    surround(lit, S, n, 0.3, h, 0.24, PALE);
    box(w.plain, S, -h, h, y(6), y(6.7), h, h + 0.2, UMBER);
    for (let i = 0; i < 6; i++) { const u = -h + 1.2 * s + (i * (h * 2 - 2.4 * s)) / 5; box(w.plain, S, u - 0.14, u + 0.14, y(5.6), y(6), h, h + 0.18, UMBER); }
    for (const [v, hi] of [[8, 1.9], [11.2, 1.6]] as const) { hangCell(k.art, arched(k, v > 9 ? 3 : 1), S, 0, y(v), 1.1 * s, hi * s, h + 0.04); box(w.plain, S, -0.95 * s, 0.95 * s, y(v) - 0.3, y(v), h, h + 0.34, UMBER); }
    lantern(k, S, 1.5 * s, 2.6 * s, h);
  }
  const eave = ledge(w.plain, F, h, h, y(14.6), [[0.28, 0.25, UMBER], [0.28, 0.6, UMBER]]);
  const a = h * 0.78;
  const up = eave + 5.2 * s;
  for (let q = 0; q < 4; q++) {
    const S = F.turn(0, 0, q);
    wall(lit, S, -a, a, a, a, eave, up, KHAKI);
    for (const u of [-a * 0.44, a * 0.44]) { const g: Hole = { u, w: a * 0.62, y0: eave + 1.1 * s, y1: up - 0.7 * s, arch: true }; hangCell(k.art, arched(k, 0), S, u, g.y0, g.w, g.y1 - g.y0, a + 0.05); surround(lit, S, g, 0.13, a, 0.16, PALE); }
    for (const u of [-a, 0, a]) lit.post(...S.g(u, a + 0.06), 0.17 * s, eave + 0.8 * s, up - 0.3, PALE, 8);
    balusters(lit, S, -a - 0.2, a + 0.2, eave, a + 0.42, 0.85);
  }
  const roof = ledge(w.plain, F, a, a, up, [[0.25, 0.3, UMBER], [0.25, 0.75, UMBER]]);
  crown(w, F, 4, [[a + 0.7, roof], ...dome(a + 0.1, roof + 0.2, 2.9 * s)], CLAY);
  finial(w.plain, F.x, F.z, roof + 3 * s, 1.9 * s);
  solid(b, F, -h, h, -h, h, 0, eave, true);
  solid(b, F, -a, a, -a, a, eave, roof + 2 * s, true);
}

/** The covered drive: gables, turrets, the wooden ceiling, its lamps, the wall with the doors. */
function* corner(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const green = new Faces();
  clockTower(w, green);
  yield 'sunset station clock';
  const gab = W.gables.map((g) => new Frame(g.x - O.x, g.z - O.z, yawOf(g.out)));
  for (const [i, [x, z, h, s]] of W.turrets.entries()) turret(w, x, z, h, s, gab[i % 2].yaw);
  for (const [i, G] of gab.entries()) {
    const a = W.gables[i].half;
    const top = mission(a, 9.6, 4.9);
    const way: Bow = { u: 0, w: a * 2 - 1.8, spring: 4.5, rise: 0.75 };
    bowed(lit, G, -a, a, [way], top, 0.6, 1.2, KHAKI, PALE, missionCuts(a));
    edging(lit, G, -a, a, top, 0.6, 0.5, 0.24, PALE, missionCuts(a));
    edging(lit, G, -way.w / 2, way.w / 2, (u) => way.spring + way.rise * Math.sqrt(Math.max(0, 1 - (u / (way.w / 2)) ** 2)) + 0.42, 0.6, 0.42, 0.2, PALE, Array.from({ length: 17 }, (_, j) => -(way.w / 2) * Math.cos((j / 16) * Math.PI)));
    const s = i ? 1.12 : 0.94;
    lettering(k, G, 'SUNSET', -4.6 * s, 7.1, 0.64, 8.2 * s, 1.7 * s, 0.34);
    lettering(k, G, 'STATION', 5 * s, 7.1, 0.64, 9 * s, 1.7 * s, 0.34);
    halfSun(k, G, 0, 8.7, 0.64, 7 * s);
    const [ux, uz] = G.g(0, 0.2);
    w.plain.post(ux, uz, 0.9, 14.3, 15, PALE, 12, 0.5); vase(w.plain, ux, uz, 2, PALE, 14.9);
    for (const e of [-1, 1]) { solid(b, G, e > 0 ? a - 0.95 : -a, e > 0 ? a : -a + 0.95, -0.7, 0.7, 0, 5, true); box(lit, G, e * (a - 0.45) - 0.55, e * (a - 0.45) + 0.55, 0, 0.9, -0.7, 0.8, PALE, false); }
    solid(b, G, -a, a, -0.7, 0.7, 5.3, 12, true);
    // roofs of clay that lean on it from behind
    for (const e of [-1, 1]) { const [p, q] = [e * a * 0.34, e * a * 0.94]; slope(w.roof, G.turn(0, 0, 2), [[-Math.max(p, q), H.main + 0.1, 5.4], [-Math.min(p, q), H.main + 0.1, 5.4]], [[-Math.max(p, q), H.main + 1.9, 0.8], [-Math.min(p, q), H.main + 1.9, 0.8]], TILE); }
    hangCell(k.art, k.art.cell(190, 40, (g, x, y, dark) => { fill(g, '#c9973a', 0, 0, x, y); fill(g, dark ? '#24407c' : '#1f3464', 4, 4, x - 8, y - 8); type(g, i ? 'EXIT ONLY' : 'HOTEL & VALET', x / 2, y * 0.53, x * 0.84, y * 0.62, { font: SLAB_FONT.replace('#', '100'), color: '#fff2cc' }); }), G, 0, 4.55, i ? 4.4 : 4.8, 0.95, 0.92);
  }
  // ---- the roof over all that, a ceiling of dark boards with beams both ways
  const ring = near(W.porch, O);
  footprintColliders(b, ring, H.ceiling, H.main);
  w.plain.flat(ring, H.main, true, 0xe4dfd3);
  w.plain.flat(ring, H.ceiling, false, 0x5e4330);
  const across = (at: number, by: 0 | 1): [number, number] | null => {
    const hit = ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length]; return p[by] > at !== q[by] > at ? [p[1 - by] + ((q[1 - by] - p[1 - by]) * (at - p[by])) / (q[by] - p[by])] : []; });
    return hit.length > 1 ? [Math.min(...hit) + 0.6, Math.max(...hit) - 0.6] : null;
  };
  for (let x = 13; x < 81; x += 3.7) { const r = across(x, 0); if (r && r[1] - r[0] > 2) w.plain.box(x, H.ceiling - 0.22, (r[0] + r[1]) / 2, 0.4, 0.44, r[1] - r[0], 0, 0x43301f); }
  for (let z = -84; z < -50; z += 3.7) { const r = across(z, 1); if (r && r[1] - r[0] > 2) w.plain.box((r[0] + r[1]) / 2, H.ceiling - 0.14, z, r[1] - r[0], 0.28, 0.34, 0, 0x4c3724); }
  /** A wheel of iron with lamps on it, hung from the beams. */
  const wheel = (x: number, z: number): void => {
    k.metal.post(x, z, 0.05, 5.2, H.ceiling, IRON, 6);
    k.metal.post(x, z, 1.1, 5.14, 5.24, IRON, 16);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.lamp.post(x + Math.cos(a) * 1.05, z + Math.sin(a) * 1.05, 0.1, 5.24, 5.52, WARM, 6, 0.06); }
  };
  for (const [x, z] of [[11930, 5880], [11944.6, 5874], [11958, 5877], [11944.6, 5890], [11966, 5889]] as const) wheel(x - O.x, z - O.z);
  // piers of plaster between the lanes, a lamp on each side
  for (const [x, z] of [[11921.4, 5889.6], [11940.6, 5881.6], [11954.6, 5872.4], [11957, 5889.8], [11970.4, 5889.8]] as const) {
    const P = new Frame(x - O.x, z - O.z, 0);
    box(lit, P, -0.6, 0.6, 0, H.ceiling, -0.6, 0.6, KHAKI, false);
    ledge(lit, P, 0.6, 0.6, 0, [[0.9, 0.18, PALE], [0.14, 0.26, PALE]]); ledge(lit, P, 0.6, 0.6, H.ceiling - 1, [[0.22, 0.12, PALE], [0.28, 0.3, PALE]]);
    for (let q = 0; q < 4; q++) lantern(k, P.turn(0, 0, q), 0, 2.5, 0.6);
    b.collider(P.x - 0.8, P.x + 0.8, P.z - 0.8, P.z + 0.8, 0, H.ceiling, true);
  }
  yield 'sunset station gables';
  // ---- the wall at the back: the doors, arches with lit windows, the boards over the desks for the cars
  const F = new Frame(11945.8 - O.x, 5900 - O.z, Math.PI);
  wall(lit, F, -34.92, 0, 34.92, 0, 0, H.ceiling, CREAM);
  box(lit, F, -34.9, 34.9, 0, 0.8, 0, 0.14, UMBER);
  const at = 11945.8 - DOOR.x;
  const doors = k.art.cell(260, 140, (g, x, y, dark) => {
    fill(g, dark ? '#f4b45c' : '#5a4c3c', 0, 0, x, y);
    if (dark) for (let i = 0; i < 18; i++) fill(g, ['#fff0cc', '#ff8a4a', '#ffd070', '#6ab0c8'][i % 4], ((i + 0.3) / 18) * x, y * (0.3 + ((i * 7) % 5) * 0.07), x * 0.018, y * 0.09);
    for (let i = 0; i <= 6; i++) fill(g, '#5a3822', (x * i) / 6 - 5, 0, 10, y);
    for (const q of [0, 0.2, 0.965]) fill(g, '#5a3822', 0, y * q, x, 7);
    for (let i = 0; i < 6; i++) fill(g, '#d8b060', ((i + (i % 2 ? 0.14 : 0.82)) * x) / 6, y * 0.46, 5, y * 0.22);
  });
  hangCell(k.art, doors, F, at, 0.02, DOOR.half * 2 + 0.3, DOOR.h + 0.1, 0.08);
  for (const s of [-1, 1]) { box(lit, F, at + s * 3.75 - 0.4, at + s * 3.75 + 0.4, 0, 4.6, 0, 0.5, PALE, false); lantern(k, F, at + s * 3.75, 2.4, 0.5); }
  box(lit, F, at - 4.5, at + 4.5, 3.4, 4.7, 0, 0.45, PALE);
  hangCell(k.art, once(k, 'casino', 300, 60, (g, x, y, dark) => { fill(g, '#5c1610', 0, 0, x, y); fill(g, dark ? '#8a1f14' : '#7a1c12', 4, 4, x - 8, y - 8); g.save(); g.translate(x * 0.2, y * 0.14); g.beginPath(); g.rect(0, 0, x * 0.6, y * 0.72); g.clip(); g.fillStyle = dark ? '#ffd890' : '#f4e6c8'; wordsPen('CASINO', SLAB_FONT)(g as Ctx, x * 0.6, y * 0.72); g.restore(); }), F, at, 3.6, 5.2, 1, 0.48);
  for (const u of [-31, -24, -17, -10, -3, 5, 24.4, 31]) {
    const n: Hole = { u, w: 3, y0: 0.8, y1: 4.2, arch: true };
    hangCell(k.art, shop(k, Math.round(u + 40)), F, u, 0.8, 3, 1.95, 0.05);
    hangCell(k.art, arched(k, 0), F, u, 2.7, 3, 1.5, 0.045);
    surround(lit, F, n, 0.3, 0, 0.22, PALE);
    if (Math.abs(u + 13) > 5) box(lit, F, u - 1.5, u + 1.5, 0.3, 0.8, 0, 0.4, PALE);
    lantern(k, F, u + 3.4 * (u > 20 ? -0.8 : 1), 2.6, 0.02);
  }
  for (const [u, t, wide] of [[-13.6, 'HOTEL REGISTRATION\nVALET PARKING', 8.6], [-27.6, 'TAXI', 3.4], [28, 'CINEMAS  •  BINGO', 6]] as const) hangCell(k.art, k.art.cell(Math.round(wide * 34), 40, (g, x, y, dark) => { fill(g, '#c9973a', 0, 0, x, y); fill(g, dark ? '#8e1f16' : '#7a1c14', 3, 3, x - 6, y - 6); t.split('\n').forEach((l, i, all) => type(g, l, x / 2, (y * (i + 0.5)) / all.length + 1, x * 0.9, (y * 0.62) / all.length, { font: SLAB_FONT.replace('#', '100'), color: '#ffeec0' })); }), F, u, 4.7, wide, 1.1, 0.12);
  // the desk for the keys, a trolley, benches, people who wait
  const M = F.at(-13.6, 2.2, 0);
  box(k.plain, M, -1.2, 1.2, 0, 1.08, -0.35, 0.35, 0x5a3822); box(k.plain, M, -1.3, 1.3, 1.08, 1.16, -0.45, 0.45, PALE); solid(b, M, -1.3, 1.3, -0.45, 0.45, 0, 1.16, true);
  const [gx, gz] = [-7.4, 2];
  box(k.plain, F, gx - 0.75, gx + 0.75, 0.2, 0.28, gz - 0.35, gz + 0.35, 0x8a2418);
  for (const a of [-0.7, 0.7]) k.metal.bar(F.p(gx + a, 0.2, gz), F.p(gx + a, 1.75, gz), 0.05, 0xd8b060);
  k.metal.bar(F.p(gx - 0.7, 1.75, gz), F.p(gx + 0.7, 1.75, gz), 0.05, 0xd8b060);
  for (const [a, h, c] of [[-0.35, 0.75, 0x7a4730], [0.3, 0.55, 0x34455a]] as const) box(k.plain, F, gx + a - 0.26, gx + a + 0.26, 0.28, 0.28 + h, gz - 0.18, gz + 0.18, c);
  solid(b, F, gx - 0.8, gx + 0.8, gz - 0.4, gz + 0.4, 0, 1, true);
  for (const u of [0.8, 9, 21.6]) {
    box(k.plain, F, u - 1, u + 1, 0.38, 0.48, 0.6, 1.15, 0x7a4a2c);
    for (const q of [-0.8, 0.8]) box(k.plain, F, u + q - 0.1, u + q + 0.1, 0, 0.38, 0.65, 1.1, IRON, false);
    solid(b, F, u - 1, u + 1, 0.6, 1.15, 0, 0.48);
    b.seat({ kind: 'bench', x: F.g(u, 0.9)[0], y: 0, z: F.g(u, 0.9)[1], h: 0.48, yaw: F.yaw, furniture: true, reach: 1.5 });
  }
  const who = (u: number, v: number, yaw: number) => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose: 'talk' as const });
  standers(b, 'sunset-door', [who(-12.8, 1.4, 0), who(-14.6, 3.6, Math.PI), who(-4, 4.4, 1), who(-3, 5.2, -2), who(20.4, 3.8, 0.6)]);
  for (const [u, v] of [[at, 9], [-6, 14], [-20, 12]] as const) b.light(0xffc07a, 9, 24, ...F.p(u, 5, v), 0);
  uplit(b, green, { glow: 0x7dff94, night: 0.3, y: 3.6, reach: 8 });
  yield* w.lay({ up: { glow: 0xffb45e, night: 0.42, y: 0, reach: 15 }, night: 0.3 });
  // ---- its floor: stamped bricks, a walk of paler ones along the doors
  const paved = new Faces();
  paved.flat(ring, LOT_Y, true, 0xffffff, 0.5);
  paved.mesh(b, overLot(b, '#8d6f5b', '#73594a'), false);
  deck(b, [[10.9, -56.6], [80.6, -56.6], [80.7, -50], [10.9, -50]], 0.02, '#cbb596', '#ad9676', 1.4);
  yield 'sunset station doors';
}

// ---- the houses along the ring road

interface TownHouse { readonly u0: number; readonly u1: number; readonly h: number; readonly c: number; readonly n: number; readonly top: 'tile' | 'stone' | 'mission'; readonly out?: number; readonly band?: boolean; readonly seed: number }
/** One house of the row: shop windows under bows on the ground, a belt, arched windows with ledges or balconies, a roof of clay, a cornice or a curved gable. */
function townHouse(w: Works, F: Frame, o: TownHouse): void {
  const { k, lit } = w;
  const { u0, u1, h, c, n, seed } = o;
  const v = o.out ?? 0;
  const step = (u1 - u0) / n;
  const top = mission((u1 - u0) / 2, h - 0.6, 3.2);
  if (v) { wall(lit, F, u1, v, u1, 0, 0, h, c); wall(lit, F, u0, 0, u0, v, 0, h, c); }
  wall(lit, F, u0, v, u1, v, 0, o.top === 'tile' ? h - 0.9 : h - 0.6, c);
  // (over the flat roof behind it: its back and its sides)
  box(lit, F, u0, u1, H.main - 0.3, h - 0.62, v - (o.top === 'tile' ? 6.4 : 0.6), v - 0.01, c, false);
  box(lit, F, u0, u1, 0, 0.7, v, v + 0.14, UMBER, false);
  if (o.band) box(lit, F, u0, u1, 5.5, 6.5, v, v + 0.05, RED, false);
  box(lit, F, u0 - 0.05, u1 + 0.05, 4.9, 5.2, v, v + 0.34, PALE); box(lit, F, u0, u1, 5.2, 5.5, v, v + 0.18, PALE);
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + 0.5) * step;
    const wide = Math.min(3.1, step - 1.1);
    const low: Hole = { u, w: wide, y0: 0.7, y1: 4.2, arch: (i + seed) % 3 !== 2 };
    if (low.arch) { const spring = 4.2 - wide / 2; hangCell(k.art, shop(k, i + seed), F, u, 0.7, wide, spring - 0.7, v + 0.05); hangCell(k.art, arched(k, 0), F, u, spring, wide, wide / 2 + 0.02, v + 0.045); } else hangCell(k.art, shop(k, i + seed), F, u, 0.7, wide, 3.5, v + 0.05);
    surround(lit, F, low, 0.26, v, 0.2, PALE, 0.36);
    if (!low.arch) { const S = F.at(u, v, 0); slope(w.plain, S, [[-wide / 2 - 0.3, 3.7, 1.3], [wide / 2 + 0.3, 3.7, 1.3]], [[-wide / 2 - 0.3, 4.6, 0.1], [wide / 2 + 0.3, 4.6, 0.1]], (i + seed) % 2 ? 0x9c3a2c : 0x3f6a58); sheetOf(w.plain, S, [wide / 2 + 0.3, 3.7, 1.3], [-wide / 2 - 0.3, 3.7, 1.3], [-wide / 2 - 0.3, 4.6, 0.1], [wide / 2 + 0.3, 4.6, 0.1], 0x6a3a2c); }
    const up = (i + seed) % 2 === 0;
    const pair = step > 4.6 ? [-0.95, 0.95] : [0];
    for (const q of pair) { const g: Hole = { u: u + q, w: 1.2, y0: 7.1, y1: 9.7, arch: true }; hangCell(k.art, arched(k, i * 2 + seed + (q > 0 ? 1 : 0)), F, g.u, g.y0, g.w, g.y1 - g.y0, v + 0.05); surround(lit, F, g, 0.2, v, 0.16, PALE, up ? 0 : 0.4); }
    if (up) balcony(w, F, u, 7.05, v, pair.length > 1 ? 3.6 : 2);
    else for (const q of pair) for (let j = 0; j < 5; j++) box(w.plain, F, u + q - 0.5 + j * 0.22, u + q - 0.32 + j * 0.22, 7.1, 7.34, v + 0.12, v + 0.4, [0xc83a5a, 0x4a7a3a, 0xe0803a][(j + i) % 3], false);
    lantern(k, F, u - step / 2 + 0.35, 3.1, v);
  }
  if (o.top === 'tile') hip(w, F, u0 + 0.3, u1 - 0.3, v - 6, v, h, 2, { over: 0.8, tile: TILE, trim: PALE, lamp: WARM });
  else if (o.top === 'mission') { const m = (u0 + u1) / 2; const S = F.at(m, 0, 0); const a = (u1 - u0) / 2; const cuts = missionCuts(a); const us = [...new Set([-a, a, ...cuts])].sort((p, q) => p - q); for (let i = 1; i < us.length; i++) { const [p, q] = [us[i - 1], us[i]]; const [yp, yq] = [top(p + 1e-4), top(q - 1e-4)]; lit.quad(S.p(p, h - 0.62, v), S.p(q, h - 0.62, v), S.p(q, yq, v), S.p(p, yp, v), c, p, q, h, yq); lit.quad(S.p(q, h - 0.62, v - 0.6), S.p(p, h - 0.62, v - 0.6), S.p(p, yp, v - 0.6), S.p(q, yq, v - 0.6), c, p, q, h, yq); lit.quad(S.p(p, yp, v), S.p(q, yq, v), S.p(q, yq, v - 0.6), S.p(p, yp, v - 0.6), PALE); } edging(lit, S, -a, a, top, v, 0.36, 0.2, PALE, cuts); finial(w.plain, ...S.g(0, v - 0.3), h + 2.7, 1.5); const g: Hole = { u: m, w: 1.5, y0: h - 0.2, y1: h + 1.4, arch: true }; hangCell(k.art, arched(k, 1), F, m, g.y0, g.w, g.y1 - g.y0, v + 0.05); surround(lit, F, g, 0.18, v, 0.14, PALE); }
  else { for (const [y, t, e] of [[h - 1.3, 0.4, 0.25], [h - 0.9, 0.3, 0.5], [h - 0.6, 0.35, 0.8]] as const) box(lit, F, u0 - 0.05, u1 + 0.05, y, y + t, v - 0.6, v + e, PALE); box(lit, F, u0, u1, h - 0.3, h + 0.5, v - 0.5, v + 0.1, c); for (let i = 0; i <= n; i++) vase(w.plain, ...F.g(u0 + 0.5 + (i * (u1 - u0 - 1)) / n, v - 0.2), 1, PALE, h + 0.5); }
}

/** A square tower on the roof with a lantern of arches and a dome; `y`: where it starts. */
function belfry(w: Works, x: number, z: number, a: number, y: number, body: number, light: number, c = KHAKI): void {
  const { k, lit } = w;
  const F = new Frame(x - O.x, z - O.z, 0);
  box(lit, F, -a, a, y, y + body, -a, a, c, false);
  const eave = ledge(lit, F, a, a, y + body, [[0.3, 0.3, PALE], [0.2, 0.5, PALE]]);
  const r = a * 0.84;
  for (let q = 0; q < 4; q++) {
    const S = F.turn(0, 0, q);
    wall(lit, S, -r, r, r, r, eave, eave + light, c);
    for (const u of [-r * 0.45, r * 0.45]) { const g: Hole = { u, w: r * 0.6, y0: eave + 0.5, y1: eave + light - 0.5, arch: true }; hangCell(k.art, arched(k, 0), S, u, g.y0, g.w, g.y1 - g.y0, r + 0.05); surround(lit, S, g, 0.14, r, 0.14, PALE); }
    for (const e of [-1, 1]) quoin(lit, S, e > 0 ? a - 0.7 : -a, e > 0 ? a : -a + 0.7, y, y + body, a, 0.12, PALE, shade(PALE, 0.82), 0.9);
  }
  const roof = ledge(w.plain, F, r, r, eave + light, [[0.25, 0.3, UMBER], [0.25, 0.7, UMBER]]);
  crown(w, F, 4, [[r + 0.6, roof], ...dome(r + 0.05, roof + 0.15, r * 1.15)], CLAY);
  finial(w.plain, F.x, F.z, roof + r * 1.2, 1.8);
}

function* town(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const ring = near(W.main, O);
  footprintColliders(b, ring, 0, H.main);
  w.plain.flat(ring, H.main - 0.02, true, 0xe9e5da);
  const all = sides(ring);
  const [W0, N0] = [11816.87, 5872.95];
  const N = new Frame(11859.64 - O.x, N0 - O.z, Math.PI);
  const at = (x: number): number => 11859.64 - x;
  const street = (x0: number, x1: number, o: Omit<TownHouse, 'u0' | 'u1'>): void => townHouse(w, N, { u0: at(x1), u1: at(x0), ...o });
  street(11826.2, 11837.6, { h: 12.8, c: CREAM, n: 2, top: 'stone', band: true, seed: 0 });
  street(11837.6, 11849.2, { h: 13.6, c: OCHRE, n: 2, top: 'tile', out: 0.7, seed: 3 });
  street(11849.2, 11866.2, { h: 12.6, c: CREAM, n: 4, top: 'mission', band: true, seed: 2 });
  street(11875.6, 11889.4, { h: 13, c: 0xe6c79a, n: 3, top: 'tile', out: 0.6, seed: 1 });
  street(11889.4, 11902.3, { h: 12.4, c: CREAM, n: 3, top: 'stone', band: true, seed: 4 });
  yield 'sunset station street';
  // ---- the tower over the porch: a bow one walks under, benches behind it in the shade, tiles in colours on the wall
  const P = N.at(at(11870.9), 0, 0);
  const pa = 4.7;
  wall(lit, P, -pa, 0, pa, 0, 0, H.main + 0.4, KHAKI);
  bowed(lit, P, -pa, pa, [{ u: 0, w: 5.6, spring: 3.6, rise: 1.5 }], 8.4, 2.9, 0.9, KHAKI, PALE);
  for (const s of [-1, 1]) { wall(lit, P, s * pa, s > 0 ? 2.9 : 0, s * pa, s > 0 ? 0 : 2.9, 0, 8.4, KHAKI); quoin(lit, P, s > 0 ? pa - 1.1 : -pa, s > 0 ? pa : -pa + 1.1, 0.2, 7.2, 2.9, 0.16, PALE, shade(PALE, 0.82), 1); solid(b, P, s > 0 ? 2.8 : -pa, s > 0 ? pa : -2.8, 0, 3, 0, 8.4, true); lantern(k, P, s * 3.4, 3.2, 2.9); }
  edging(lit, P, -2.8, 2.8, (u) => 3.6 + 1.5 * Math.sqrt(Math.max(0, 1 - (u / 2.8) ** 2)) + 0.4, 2.9, 0.4, 0.2, PALE, Array.from({ length: 13 }, (_, i) => -2.8 * Math.cos((i / 12) * Math.PI)));
  solid(b, P, -2.8, 2.8, 0, 2.9, 5.2, 8.4, true);
  w.plain.flat([P.g(-pa, 0), P.g(pa, 0), P.g(pa, 2.9), P.g(-pa, 2.9)], 5.15, false, UMBER);
  hip(w, P, -pa, pa, 0, 2.9, 8.4, 1.5, { over: 0.6, tile: TILE, trim: PALE, lamp: WARM });
  halfSun(k, P, 0, 5.7, 2.92, 3.4, 0.16);
  hangCell(k.art, k.art.cell(300, 190, (g, x, y, dark) => {
    // a picture of glazed tiles: the clock tower before a low sun
    const s = g.createLinearGradient(0, 0, 0, y); s.addColorStop(0, dark ? '#4a5aa0' : '#5a78b0'); s.addColorStop(0.55, dark ? '#f08a50' : '#e8a070'); s.addColorStop(1, dark ? '#c8502a' : '#b86038');
    g.fillStyle = s; g.fillRect(0, 0, x, y);
    g.save(); g.translate(x * 0.2, y * 0.2); g.fillStyle = '#ffd36a'; sunPen(g as Ctx, x * 0.62, y * 0.44); g.restore();
    for (const [p, q, h2, c] of [[0, 0.16, 0.3, '#8a5a3c'], [0.14, 0.12, 0.42, '#a8714a'], [0.24, 0.2, 0.26, '#7a4c34'], [0.42, 0.13, 0.66, '#9a6644'], [0.55, 0.2, 0.3, '#86543a'], [0.74, 0.1, 0.46, '#a8714a'], [0.83, 0.17, 0.28, '#7a4c34']] as const) { fill(g, c, x * p, y * (1 - h2), x * q, y * h2); g.fillStyle = '#5a2c20'; g.beginPath(); g.moveTo(x * (p - 0.01), y * (1 - h2)); g.quadraticCurveTo(x * (p + q / 2), y * (1 - h2 - 0.2), x * (p + q + 0.01), y * (1 - h2)); g.fill(); for (let i = 0; i < 3; i++) fill(g, dark ? '#ffe09a' : '#4a2c20', x * (p + q * (0.2 + i * 0.25)), y * (1.08 - h2), x * 0.016, y * 0.09); }
    g.strokeStyle = 'rgba(255,248,230,0.35)'; g.lineWidth = 1.5; for (let i = 1; i < 15; i++) { g.beginPath(); g.moveTo((i * x) / 15, 0); g.lineTo((i * x) / 15, y); g.stroke(); } for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(0, (i * y) / 10); g.lineTo(x, (i * y) / 10); g.stroke(); }
    g.strokeStyle = '#2f6a7a'; g.lineWidth = 9; g.strokeRect(4, 4, x - 8, y - 8);
  }), P, 0, 1, 5.2, 3.3, 0.06);
  for (const s of [-1, 1]) { const S = P.at(s * 2.3, 1.1, (-s * Math.PI) / 2); box(k.plain, S, -0.9, 0.9, 0.4, 0.48, -0.28, 0.28, 0x7a4a2c); for (const u of [-0.7, 0.7]) box(k.plain, S, u - 0.08, u + 0.08, 0, 0.4, -0.24, 0.24, IRON, false); solid(b, S, -0.9, 0.9, -0.28, 0.28, 0, 0.48); b.seat({ kind: 'bench', x: S.x, y: 0, z: S.z, h: 0.48, yaw: S.yaw, furniture: true, reach: 1.4 }); }
  belfry(w, 11870.9, 5876.6, 3.5, H.main, 5, 3.4);
  // ---- small towers over the corners of the row
  belfry(w, 11900.6, 5877.4, 1.7, H.main, 2.2, 2.4, CREAM);
  belfry(w, 11821.4, 5906.8, 2.2, H.main, 2.4, 2.6, CREAM);
  hip(w, N, at(11848.4), at(11838.6), -15.5, -7.5, H.main + 3.4, 2.6, { over: 0.9, tile: TILE, trim: PALE });
  box(lit, N, at(11848.4), at(11838.6), H.main - 0.1, H.main + 2.6, -15.5, -7.5, OCHRE, false);
  // ---- the round corner: a balcony all the way round, a roof like a hat
  const [cx, cz, r] = [W0 + 4.7 - O.x, N0 + 4.7 - O.z, 5];
  lit.post(cx, cz, r, 0, 12.6, CREAM, 28); lit.post(cx, cz, r + 0.05, 5.6, 6.6, RED, 28); lit.post(cx, cz, r + 0.12, 0, 0.7, UMBER, 28);
  for (const [y, t, o] of [[4.9, 0.3, 0.35], [6.7, 0.22, 0.9], [6.5, 0.2, 0.5], [11.6, 0.35, 0.3], [11.95, 0.35, 0.6]] as const) lit.post(cx, cz, r + o, y, y + t, PALE, 28);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.52 + (i / 8) * Math.PI * 1.02;
    const S = new Frame(cx, cz, a);
    const g: Hole = { u: 0, w: 1.15, y0: 7.1, y1: 10.2, arch: true };
    hangCell(k.art, arched(k, i), S, 0, g.y0, g.w, g.y1 - g.y0, r + 0.02); surround(lit, S, g, 0.18, r - 0.05, 0.2, PALE);
    if (i % 2 === 0) { hangCell(k.art, shop(k, i / 2), S, 0, 0.8, 2.2, 3.1, r - 0.02); surround(lit, S, { u: 0, w: 2.2, y0: 0.8, y1: 3.9 }, 0.22, r - 0.12, 0.24, PALE); }
    hangCell(k.art, ironwork(k), S, 0, 6.92, 2 * (r + 0.86) * Math.tan((Math.PI * 1.02) / 16), 0.95, r + 0.86);
  }
  crown(w, new Frame(cx, cz, 0), 24, [[r + 1.1, 12.3], [r - 0.4, 13.5], [r - 1.9, 15.1], [r - 3.1, 17.2], [r - 4, 19.6], [0.3, 21.8]], TILE);
  finial(w.plain, cx, cz, 21.6, 2.2);
  solid(b, new Frame(cx, cz, Math.PI / 4), -r * 0.92, r * 0.92, -r * 0.92, r * 0.92, 0, 12.6, true);
  solid(b, new Frame(cx, cz, 0), -r * 0.92, r * 0.92, -r * 0.92, r * 0.92, 0, 12.6, true);
  // ---- the rest of the walls: plaster in tall panels, a cornice, a rail on it
  const done = (F: Frame): boolean => Math.abs(F.z - (N0 - O.z)) < 0.8 || Math.abs(F.z - (5900 - O.z)) < 0.1;
  for (const [i, { F, l }] of all.entries()) {
    if (l < 0.5 || done(F)) continue;
    const [x, z] = [F.x + O.x, F.z + O.z];
    // (no wall where the cinema and the garage lean on it)
    if (x < 11787 && z > 5930 && z < 6029.3) { wall(lit, F, -l / 2, 0, l / 2, 0, H.main - 0.6, H.main + 0.5, SAND); continue; }
    if (x < 11818 && z < 5931 && l > 14) { const n = Math.max(1, Math.round(l / 12)); for (let j = 0; j < n; j++) townHouse(w, F, { u0: -l / 2 + (j * l) / n, u1: -l / 2 + ((j + 1) * l) / n, h: 12.4 + (j % 2) * 0.8, c: (j + i) % 2 ? CREAM : OCHRE, n: Math.max(2, Math.round(l / n / 4.6)), top: (j + i) % 2 ? 'stone' : 'tile', band: (j + i) % 2 === 1, seed: i + j * 3 }); continue; }
    const fine = x > 11975 && z < 5960;
    wall(lit, F, -l / 2, 0, l / 2, 0, 0, H.main, SAND);
    box(lit, F, -l / 2, l / 2, 0, 0.9, 0, 0.12, UMBER, false);
    for (const [y, t, o] of [[4.6, 0.3, 0.2], [H.main - 1.1, 0.35, 0.3], [H.main - 0.75, 0.35, 0.55]] as const) box(lit, F, -l / 2 - 0.05, l / 2 + 0.05, y, y + t, 0, o, PALE);
    box(lit, F, -l / 2, l / 2, H.main - 0.4, H.main + 0.7, -0.4, 0.06, SAND);
    if (l < 5) continue;
    const n = Math.max(1, Math.round(l / 6.6));
    const s = l / n;
    for (let j = 0; j <= n; j++) box(lit, F, Math.max(-l / 2, -l / 2 + j * s - 0.4), Math.min(l / 2, -l / 2 + j * s + 0.4), 0.9, H.main - 1.1, 0, 0.24, PALE, false);
    for (let j = 0; j < n; j++) {
      const u = -l / 2 + (j + 0.5) * s;
      box(lit, F, u - s / 2 + 0.9, u + s / 2 - 0.9, 5.6, H.main - 1.7, 0, 0.08, CREAM, false);
      if (fine) { const g: Hole = { u, w: 2, y0: 1.2, y1: 4.1, arch: true }; hangCell(k.art, arched(k, j), F, u, g.y0, g.w, g.y1 - g.y0, 0.05); surround(lit, F, g, 0.2, 0, 0.16, PALE, 0.3); lantern(k, F, u + s / 2, 3, 0.24); }
    }
    if (i % 5 === 4) yield 'sunset station walls';
  }
  // machines on the roof, away from the lantern, the towers and the hotel
  const L = W.lantern;
  plantRoom(w.plain, ring, H.main, 40, 23, (x, z) => { const [a, c] = [x + O.x, z + O.z]; return Math.hypot(a - L.x, c - L.z) > 15 && c > 5894 && a - 11900 + (c - 5950) * 0.9 < 74; }, 0);
  // ---- the lantern over the Gaudi Bar: eight sides of coloured glass under a white roof
  const G = new Frame(L.x - O.x, L.z - O.z, Math.PI / 8);
  const glass = k.art.cell(220, 66, (g, x, y, dark) => {
    fill(g, '#e8e0cc', 0, 0, x, y);
    for (let i = 0; i < 3; i++) {
      g.save(); g.beginPath(); g.ellipse((x * (i + 0.5)) / 3, y * 0.98, x * 0.145, y * 0.88, 0, Math.PI, 0); g.clip();
      fill(g, dark ? '#c82a14' : '#7a2c22', 0, 0, x, y);
      for (let r = 0; r < 12; r++) { const a = Math.PI + (r / 11) * Math.PI; g.strokeStyle = dark ? (r % 3 ? '#ffc83a' : '#3a9ad8') : r % 3 ? '#b08a3a' : '#3a5a70'; g.lineWidth = 5; g.beginPath(); g.moveTo((x * (i + 0.5)) / 3, y); g.lineTo((x * (i + 0.5)) / 3 + Math.cos(a) * 60, y + Math.sin(a) * 60); g.stroke(); }
      g.restore();
    }
  });
  const half = L.r * Math.tan(Math.PI / 8);
  for (let q = 0; q < 8; q++) {
    const S = G.at(0, 0, (q / 8) * Math.PI * 2);
    wall(w.plain, S, -half, L.r, half, L.r, H.main, H.main + L.h, PALE);
    hangCell(k.art, glass, S, 0, H.main + 0.4, half * 2 - 0.5, L.h - 0.7, L.r + 0.04);
    box(w.plain, S, -half - 0.1, half + 0.1, H.main + L.h, H.main + L.h + 0.4, L.r - 0.4, L.r + 0.3, PALE);
    box(w.plain, S, half - 0.2, half + 0.2, H.main, H.main + L.h, L.r - 0.3, L.r + 0.14, PALE, false);
  }
  crown(w, G, 8, [[L.r + 0.2, H.main + L.h + 0.4], [L.r * 0.5, H.main + L.h + 1.7], [0.3, H.main + L.h + 2.2]], 0xb8644a);
  b.collider(G.x - 8, G.x + 8, G.z - 8, G.z + 8, H.main, H.main + L.h + 1, true);
  yield* w.lay({ up: { glow: 0xffc064, night: 0.46, y: 0, reach: 11 }, night: 0.26 });
  // ---- the low rooms round the hotel's foot: tall windows, a rail on the roof
  const low = near(W.low, O);
  footprintColliders(b, low, 0, H.low);
  w.plain.flat(low, H.low - 0.02, true, 0xd8d0be);
  for (const [i, { F, l }] of sides(low).entries()) {
    if (i === 6 || i === 5 || l < 0.5) continue;
    wall(lit, F, -l / 2, 0, l / 2, 0, 0, H.low, SAND);
    box(lit, F, -l / 2, l / 2, 0, 0.8, 0, 0.14, UMBER, false);
    for (const [y, t, o] of [[H.low - 0.9, 0.35, 0.25], [H.low - 0.55, 0.55, 0.5]] as const) box(lit, F, -l / 2 - 0.1, l / 2 + 0.1, y, y + t, 0, o, PALE);
    if (l < 5) continue;
    balusters(lit, F, -l / 2, l / 2, H.low, -0.1, 1.15);
    const n = Math.round(l / 5.2);
    for (let j = 0; j <= n; j++) box(lit, F, Math.max(-l / 2, -l / 2 + (j * l) / n - 0.35), Math.min(l / 2, -l / 2 + (j * l) / n + 0.35), 0.8, H.low - 0.9, 0, 0.22, PALE, false);
    for (let j = 0; j < n; j++) { const g: Hole = { u: -l / 2 + ((j + 0.5) * l) / n, w: 2.2, y0: 0.9, y1: 4.8, arch: true }; hangCell(k.art, arched(k, j + i), F, g.u, g.y0, g.w, g.y1 - g.y0, 0.05); surround(lit, F, g, 0.22, 0, 0.18, PALE, 0.3); }
  }
  yield* w.lay({ up: { glow: 0xffc064, night: 0.5, y: 0, reach: 9 }, night: 0.26 });
}

// ---- the cinema, the parking deck beside it, the garage

function* west(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const hall = near(W.cinema, O);
  footprintColliders(b, hall, 0, H.cinema);
  w.plain.flat(hall, H.cinema - 0.02, true, 0xe6e1d4);
  const poster = (i: number) => once(k, `film${i}`, 80, 118, (g, x, y, dark) => {
    const [bg, fg, a, t] = [['#24386a', '#ffd98a', 'THE BIG', 'MEOW'], ['#7a1f2a', '#ffe9c8', 'FURY', 'ROAD TRIP'], ['#1f5a4a', '#e8f4b0', 'NINE', 'LIVES'], ['#5a2f6a', '#ffc4e0', 'PURR', 'FICTION']][i % 4];
    fill(g, '#c9a24a', 0, 0, x, y); fill(g, bg, 4, 4, x - 8, y - 8);
    if (dark) { const s = g.createRadialGradient(x / 2, y * 0.42, 4, x / 2, y * 0.42, y * 0.6); s.addColorStop(0, 'rgba(255,240,200,0.55)'); s.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = s; g.fillRect(4, 4, x - 8, y - 8); }
    // a cat's head before a moon
    g.fillStyle = fg; g.beginPath(); g.arc(x / 2, y * 0.42, x * 0.3, 0, 7); g.fill();
    g.fillStyle = '#17120f'; g.beginPath(); g.arc(x / 2, y * 0.5, x * 0.19, 0, 7); g.fill();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x / 2 + s * x * 0.19, y * 0.5); g.lineTo(x / 2 + s * x * 0.17, y * 0.3); g.lineTo(x / 2 + s * x * 0.02, y * 0.4); g.fill(); }
    g.fillStyle = fg; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x / 2 + s * x * 0.08, y * 0.48, 3.4, 2, s * 0.3, 0, 7); g.fill(); }
    type(g, a, x / 2, y * 0.1, x * 0.8, y * 0.09, { font: SLAB_FONT.replace('#', '100'), color: fg }); type(g, t, x / 2, y * 0.8, x * 0.84, y * 0.12, { font: SLAB_FONT.replace('#', '100'), color: fg }); type(g, 'NOW SHOWING', x / 2, y * 0.92, x * 0.7, y * 0.05, { color: fg });
  });
  for (const [i, { F, l }] of sides(hall).entries()) {
    const [x, z] = [F.x + O.x, F.z + O.z];
    // (where it leans on the casino the casino's wall is enough; behind that an alley runs up between the two)
    if (l < 0.5 || (x > 11776.9 && z < 6029.4)) continue;
    wall(lit, F, -l / 2, 0, l / 2, 0, 0, H.cinema, i % 2 ? SAND : CREAM);
    box(lit, F, -l / 2, l / 2, 0, 1, 0, 0.12, UMBER, false);
    box(lit, F, -l / 2, l / 2, 6.6, 7.8, 0, 0.06, RED, false);
    for (const [y, t, o] of [[6.3, 0.3, 0.16], [7.8, 0.25, 0.16], [H.cinema - 0.9, 0.35, 0.3], [H.cinema - 0.55, 1, 0.5]] as const) box(lit, F, -l / 2 - 0.05, l / 2 + 0.05, y, y + t, -0.2, o, PALE);
    if (l < 5) continue;
    const n = Math.max(1, Math.round(l / 6));
    for (let j = 0; j < n; j++) {
      const u = -l / 2 + ((j + 0.5) * l) / n;
      const north = z < 5936;
      const g: Hole = { u, w: 2.6, y0: 1.2, y1: 5.6, arch: true };
      box(lit, F, u - 1.3, u + 1.3, 1.2, 4.3, 0, 0.05, shade(SAND, 0.92), false);
      surround(lit, F, g, 0.26, 0, 0.22, PALE, 0.3);
      if (north || i % 3 === 0) { hangCell(k.art, poster(i + j), F, u, 1.4, 1.95, 2.9, 0.1); box(k.lamp, F, u - 0.8, u + 0.8, 4.45, 4.53, 0.2, 0.3, WARM, false); }
      lantern(k, F, u + l / n / 2 - 0.3, 3.2, 0);
    }
    if (z < 5936 && l > 15) {
      // its name over the corner by the ring road, and how one gets in
      bowed(lit, F, -8, 8, [], mission(8, H.cinema + 0.3, 3.8), 0.3, 0.6, OCHRE, OCHRE, missionCuts(8), 8.2);
      edging(lit, F, -8, 8, mission(8, H.cinema + 0.3, 3.8), 0.3, 0.4, 0.2, PALE, missionCuts(8));
      lettering(k, F, 'CINEMAS', 0, 9.2, 0.34, 11, 2, 0.3);
      halfSun(k, F, 0, 10.7, 0.34, 5.6);
      hangCell(k.art, k.art.cell(280, 34, (g, xx, yy, dark) => { fill(g, dark ? '#f4e6c0' : '#efe8d8', 0, 0, xx, yy); type(g, 'TICKETS AND SHOWS: THROUGH THE CASINO', xx / 2, yy * 0.54, xx * 0.94, yy * 0.6, { color: '#5c1610', font: 'bold 100px Arial' }); }), F, 0, 5.75, 8.4, 0.5, 0.2);
    }
  }
  plantRoom(w.plain, hall, H.cinema, 22, 5);
  yield* w.lay({ up: { glow: 0xffc064, night: 0.44, y: 0, reach: 10 }, night: 0.26 });
  yield 'sunset station cinema';
  // ---- the low deck: one floor of cars under open sky, one below it behind a grille
  const parked = (f: Faces, x: number, z: number, y: number, turn: number, i: number): void => {
    const C = new Frame(x, z, turn);
    const c = [0x8d2f2a, 0xc9ccd0, 0x34455a, 0xe4e2dc, 0x2b2c2e, 0x5a6a4a, 0x9a8a6a][(i * 5) % 7];
    box(f, C, -0.88, 0.88, y + 0.22, y + 0.88, -2.15, 2.15, c, false); box(f, C, -0.76, 0.76, y + 0.88, y + 1.38, -1.35, 0.95, shade(c, 0.45), false); box(f, C, -0.72, 0.72, y + 1.38, y + 1.44, -1.15, 0.7, c, false);
  };
  const stripe = (f: Faces, x0: number, x1: number, z0: number, z1: number, y: number): void => f.flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, true, 0xd8d4c8);
  const low = near(W.deck, O);
  footprintColliders(b, low, 0, H.deck);
  w.plain.flat(low, H.deck - 0.02, true, 0x87837c);
  const grille = once(k, 'grille', 128, 48, (g, x, y, dark) => { fill(g, dark ? '#6e5634' : '#2c2a27', 0, 0, x, y); for (let j = 0; j < 2; j++) { g.fillStyle = ['#8d2f2a', '#c9ccd0', '#34455a'][j]; g.beginPath(); g.ellipse(x * (0.28 + j * 0.44), y * 0.8, x * 0.15, y * 0.3, 0, Math.PI, 0); g.fill(); } if (dark) for (const q of [0.25, 0.7]) fill(g, '#ffeab8', x * q, y * 0.1, x * 0.12, 3); });
  for (const { F, l } of sides(low)) {
    if (F.x + O.x > 11735) continue;
    const n = Math.max(1, Math.round(l / 7));
    if (l > 3) for (let j = 0; j < n; j++) hangCell(k.art, grille, F, -l / 2 + ((j + 0.5) * l) / n, 1, l / n, 2.4, 0.02);
    box(lit, F, -l / 2, l / 2, 0, 1.1, 0, 0.3, CREAM); box(lit, F, -l / 2, l / 2, 3.3, H.deck + 1, -0.3, 0.3, CREAM);
    if (l > 3) for (let j = 0; j <= n; j++) box(lit, F, Math.max(-l / 2, -l / 2 + (j * l) / n - 0.3), Math.min(l / 2, -l / 2 + (j * l) / n + 0.3), 1.1, 3.3, 0, 0.26, SAND, false);
  }
  const cars = new Faces();
  for (let i = 0; i < 26; i++) { const z = 8.4 + i * 2.75; stripe(cars, -206.6, -201.8, z - 1.4, z - 1.3, H.deck); stripe(cars, -180, -175.2, z - 1.4, z - 1.3, H.deck); if ((i * 7) % 5 < 2) parked(cars, -204.2, z, H.deck, Math.PI / 2, i); if ((i * 3) % 7 < 3 && z < 52) parked(cars, -177.6, z, H.deck, -Math.PI / 2, i + 3); }
  // ---- the garage: five decks open to the air, cars on the topmost
  const ring = near(W.garage, O);
  footprintColliders(b, ring, 0, H.garage);
  w.plain.flat(ring, 12.2, true, 0x83807a);
  const bay = once(k, 'bay', 128, 192, (g, x, y, dark) => {
    for (let i = 0; i < 4; i++) {
      const [top, h] = [(i * y) / 4, y / 4];
      const s = g.createLinearGradient(0, top, 0, top + h);
      s.addColorStop(0, dark ? '#c9a46a' : '#4b4843'); s.addColorStop(0.5, dark ? '#7a6242' : '#302e2b'); s.addColorStop(1, '#1d1b19');
      g.fillStyle = s; g.fillRect(0, top, x, h);
      for (let j = 0; j < 2; j++) { fill(g, dark ? '#fff0cc' : '#8f8a7e', x * (0.2 + j * 0.5), top + h * 0.12, x * 0.12, 3); g.fillStyle = ['#8d2f2a', '#c9ccd0', '#34455a', '#e4e2dc', '#2b2c2e'][(i * 3 + j) % 5]; g.beginPath(); g.ellipse(x * (0.28 + j * 0.45), top + h * 0.6, x * 0.16, h * 0.16, 0, Math.PI, 0); g.fill(); }
    }
  });
  for (const { F, l } of sides(ring)) {
    const n = Math.max(1, Math.round(l / 9));
    const step = l / n;
    if (l > 3) for (let j = 0; j < n; j++) hangCell(k.art, bay, F, -l / 2 + (j + 0.5) * step, 0, step, 12, 0.02);
    for (let j = 0; j <= n; j++) box(lit, F, Math.max(-l / 2, -l / 2 + j * step - 0.4), Math.min(l / 2, -l / 2 + j * step + 0.4), 0, H.garage - 0.6, 0.02, 0.3, SAND, false);
    for (const y of [0, 3, 6, 9]) box(lit, F, -l / 2, l / 2, y ? y - 0.5 : 0, y + 1.05, 0.02, 0.42, CREAM);
    box(lit, F, -l / 2, l / 2, 11.5, H.garage - 1.2, -0.3, 0.44, CREAM); box(lit, F, -l / 2, l / 2, H.garage - 1.2, H.garage - 0.9, -0.3, 0.6, PALE);
  }
  for (const [x, z] of [[-201.6, 124.6], [-78.6, 249]] as const) { const T = new Frame(x, z, 0); box(lit, T, -4.6, 4.6, 0, 17.4, -4.6, 4.6, OCHRE, false); hip(w, T, -4.6, 4.6, -4.6, 4.6, 18.4, 2.6, { over: 0.9, tile: TILE, trim: PALE, lamp: WARM }); solid(b, T, -4.6, 4.6, -4.6, 4.6, 0, 18, true); }
  for (let r = 0; r < 4; r++) for (let i = 0; i < 40; i++) { const x = -196 + i * 2.8; const z = 140 + r * 31; stripe(cars, x - 1.45, x - 1.35, z - 2.6, z + 2.6, 12.21); if ((i * 7 + r * 5) % 9 < 3) parked(cars, x, z, 12.21, r % 2 ? 0 : Math.PI, i + r * 3); }
  cars.mesh(b, w.b === b ? forecourt(b, '#ffffff', '#ffffff') : forecourt(b), false);
  yield* w.lay({ up: { glow: 0xffd29a, night: 0.34, y: 0, reach: 10 }, night: 0.26 });
  yield 'sunset station garage';
}

// ---- the road sign

function* sign(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const S = W.sign;
  const F = new Frame(S.x - O.x, S.z - O.z, Math.PI / 2);
  const [a, d] = [S.half, S.deep];
  const [NAVY, ORANGE] = [0x1d2f5e, 0xd8772c];
  // two legs in a frame of cream, the screen, a neck of tiles, the head
  for (const s of [-1, 1]) { box(lit, F, s * (a - 1) - 1, s * (a - 1) + 1, 0, 28.4, -d, d, CREAM, false); box(w.plain, F, s * (a - 1) - 0.55, s * (a - 1) + 0.55, 1.6, 27, -d - 0.06, d + 0.06, NAVY, false); box(lit, F, s * (a - 1) - 1.3, s * (a - 1) + 1.3, 0, 1.2, -d - 0.3, d + 0.3, PALE, false); solid(b, F, s * (a - 1) - 1.3, s * (a - 1) + 1.3, -d - 0.3, d + 0.3, 0, 10, true); }
  box(lit, F, -a, a, 8.4, 9.6, -d, d, CREAM); box(lit, F, -a - 0.2, a + 0.2, 27.6, 28.6, -d - 0.15, d + 0.15, CREAM);
  box(w.plain, F, -a + 2, a - 2, 9.6, 27.6, -d + 0.2, d - 0.2, 0x14161c, false);
  for (const s of [-1, 1]) box(w.plain, F, s * 5 - 1.1, s * 5 + 1.1, 28.6, 29.8, -0.7, 0.7, 0xb8c8e0, false);
  solid(b, F, -a, a, -d, d, 8.4, 47, true);
  const screen = k.art.cell(280, 380, (g, x, y, dark) => {
    fill(g, dark ? '#0c0e14' : '#14171f', 0, 0, x, y);
    const line = (t: string, at: number, size: number, c: string): void => type(g, t, x / 2, y * at, x * 0.88, y * size, { font: 'bold 100px Arial', color: c });
    g.save(); g.translate(x * 0.16, y * 0.02); g.fillStyle = '#ff9a2e'; sunPen(g as Ctx, x * 0.68, y * 0.22); g.restore();
    line('GAUDI BAR', 0.33, 0.1, '#ffd36a'); line('RED GLASS, BLUE GLASS', 0.42, 0.05, '#8ac8ff'); line('ONE CLEAN GLASS', 0.48, 0.05, '#8ac8ff');
    fill(g, '#ff6a3a', x * 0.1, y * 0.545, x * 0.8, 3);
    line('BINGO', 0.63, 0.1, '#9af08a'); line('EVERY TWO HOURS', 0.71, 0.05, '#ffffff'); line('OYSTERS', 0.82, 0.09, '#ffd36a'); line('CATS SIT AT THE BAR', 0.92, 0.05, '#ffffff');
  });
  /** Navy with an edge of orange and a row of lamps along it. */
  const panel = (g: Ctx, x: number, y: number, dark: boolean, shape: (m: number) => void): void => {
    for (const [m, c] of [[0, dark ? '#d8571c' : '#8a7a4a'], [x * 0.008, dark ? '#ff8a34' : '#d8772c'], [x * 0.024, dark ? '#20397c' : '#1d2f5e']] as const) { g.fillStyle = c; shape(m); g.fill(); }
    shape(x * 0.013); g.setLineDash([0.1, x * 0.016]); g.lineCap = 'round'; g.lineWidth = x * 0.008; g.strokeStyle = dark ? '#fff2b0' : '#f2d08a'; g.stroke(); g.setLineDash([]);
  };
  const hood = mission(8.4, 37.6, 9.6);
  const cuts = missionCuts(8.4);
  const back = k.art.cell(420, 240, (g, x, y, dark) => {
    const [u, v] = [(q: number): number => ((q + 8.4) / 16.8) * x, (q: number): number => y - ((q - 37.6) / 9.6) * y];
    panel(g as Ctx, x, y, dark, (m) => { g.beginPath(); g.moveTo(m, y); const us = [...new Set([-8.4, 8.4, ...cuts])].sort((p, q) => p - q); for (let i = 1; i < us.length; i++) { const [p, q] = [us[i - 1], us[i]]; const inn = (e: number): number => x / 2 + (e - x / 2) * (1 - (m * 2) / x); g.lineTo(inn(u(p)), Math.max(v(hood(p + 1e-4)), 0) + m + 2); g.lineTo(inn(u(q)), Math.max(v(hood(q - 1e-4)), 0) + m + 2); } g.lineTo(x - m, y); g.closePath(); });
  });
  const name = k.art.cell(520, 116, (g, x, y, dark) => {
    panel(g as Ctx, x, y, dark, (m) => { g.beginPath(); g.roundRect(m, m, x - m * 2, y - m * 2, 14); });
    for (const [c, dx, s] of [[dark ? '#ff3a1c' : '#a83420', 3, 0], [dark ? '#fff8e4' : '#f2ecdc', 0, 0]] as const) { g.save(); g.translate(x * 0.04 + dx + s, y * 0.17 + dx); g.fillStyle = c; wordsPen('SUNSET STATION', SLAB_FONT)(g as Ctx, x * 0.92, y * 0.66); g.restore(); }
  });
  const arrow = k.art.cell(420, 78, (g, x, y, dark) => {
    panel(g as Ctx, x, y, dark, (m) => { g.beginPath(); g.moveTo(m * 1.6, y / 2); g.lineTo(y * 0.42, m); g.lineTo(x - y * 0.42, m); g.lineTo(x - m * 1.6, y / 2); g.lineTo(x - y * 0.42, y - m); g.lineTo(y * 0.42, y - m); g.closePath(); });
    g.save(); g.translate(x * 0.12, y * 0.22); g.fillStyle = dark ? '#fff8e4' : '#f2ecdc'; wordsPen('HOTEL • CASINO', SLAB_FONT)(g as Ctx, x * 0.76, y * 0.56); g.restore();
  });
  for (const q of [0, 2]) {
    const X = F.turn(0, 0, q);
    hangCell(k.art, screen, X, 0, 9.7, a * 2 - 4.1, 17.8, d - 0.15);
    hangCell(k.art, back, X, 0, 37.6, 16.8, 9.7, 1.02);
    hangCell(k.art, name, X, 0, 33.2, 19.6, 4.5, 1.72);
    hangCell(k.art, arrow, X, 0, 29.8, 15, 3.1, 1.32);
    halfSun(k, X, 0, 37.6, 1.04, 14.4, 0.4);
    for (const u of [-5, 0, 5]) { box(k.metal, X, u - 0.3, u + 0.3, 0.02, 0.3, d + 2.2, d + 2.6, IRON); box(k.lamp, X, u - 0.24, u + 0.24, 0.3, 0.36, d + 2.2, d + 2.56, WARM); }
  }
  // the bodies behind those faces
  const us = [...new Set([-8.4, 8.4, ...cuts])].sort((p, q) => p - q);
  for (let i = 1; i < us.length; i++) { const [p, q] = [us[i - 1], us[i]]; const [yp, yq] = [hood(p + 1e-4), hood(q - 1e-4)]; w.plain.quad(F.p(p, yp, 1), F.p(q, yq, 1), F.p(q, yq, -1), F.p(p, yp, -1), ORANGE); for (const [G, e, f, ye, yf] of [[F, p, q, yp, yq], [F.turn(0, 0, 2), -q, -p, yq, yp]] as const) w.plain.quad(G.p(e, 37.6, 0.98), G.p(f, 37.6, 0.98), G.p(f, yf, 0.98), G.p(e, ye, 0.98), NAVY); if (i > 1) { const y0 = hood(p - 1e-4); if (Math.abs(y0 - yp) > 0.1) { const s = Math.sign(yp - y0); wall(w.plain, F, p, s > 0 ? -1 : 1, p, s > 0 ? 1 : -1, Math.min(y0, yp), Math.max(y0, yp), ORANGE); } } }
  box(w.plain, F, -9.8, 9.8, 33.2, 37.7, -1.7, 1.7, ORANGE); box(w.plain, F, -6.2, 6.2, 29.8, 32.9, -1.3, 1.3, ORANGE);
  yield* w.lay({ up: { glow: 0xffc878, night: 0.6, y: 0, reach: 40 }, night: 0.3 });
  yield 'sunset station sign';
}

// ---- the pool among its rocks, the lawns, the stage

function* yard(w: Works, blocked: Blocked): Generator<string> {
  const { b, k, lit } = w;
  const Y = W.yard;
  // the fence: a low wall with a rail of iron, piers every few steps; open at the gate by the hotel's corner
  const line = near(Y.fence, O);
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const F = new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]));
    box(lit, F, -l / 2, l / 2, 0, 1.5, -0.14, 0.14, SAND); box(lit, F, -l / 2, l / 2, 1.5, 1.62, -0.2, 0.2, PALE);
    const n = Math.max(1, Math.round(l / 7.5));
    for (let j = 0; j <= n; j++) { const u = -l / 2 + (j * l) / n; box(lit, F, u - 0.24, u + 0.24, 0, 2.2, -0.24, 0.24, CREAM, false); box(lit, F, u - 0.32, u + 0.32, 2.2, 2.34, -0.32, 0.32, PALE); }
    for (const T of [F, F.turn(0, 0, 2)]) for (let j = 0; j < n; j++) hangCell(k.art, ironwork(k), T, -l / 2 + ((j + 0.5) * l) / n, 1.62, l / n - 0.5, 0.55, 0);
    solid(b, F, -l / 2, l / 2, -0.2, 0.2, 0, 2.2, true);
  }
  // the gate: two piers with urns, a bow of iron with the name of the place
  const G = new Frame(12078.6 - O.x, 6019.4 - O.z, Math.atan2(0.6, -0.8));
  for (const s of [-1, 1]) { box(lit, G, s * 3.4 - 0.5, s * 3.4 + 0.5, 0, 3.4, -0.5, 0.5, CREAM, false); ledge(lit, G.at(s * 3.4, 0), 0.5, 0.5, 3.4, [[0.2, 0.15, PALE]]); vase(w.plain, ...G.g(s * 3.4, 0), 1, PALE, 3.6); solid(b, G, s * 3.4 - 0.5, s * 3.4 + 0.5, -0.5, 0.5, 0, 3.6, true); lantern(k, G, s * 3.4, 2.2, 0.5); }
  for (let i = 1; i <= 10; i++) { const y = (t: number): number => 3.5 + Math.sin((t / 10) * Math.PI) * 1.1; const u = (t: number): number => -2.9 + t * 0.58; k.metal.bar(G.p(u(i - 1), y(i - 1), 0), G.p(u(i), y(i), 0), 0.09, IRON); }
  hangCell(k.art, k.art.cell(200, 44, (g, x, y, dark) => { fill(g, '#241f1c', 0, 0, x, y); fill(g, dark ? '#e8c078' : '#e8dcc0', 3, 3, x - 6, y - 6); type(g, 'THE POOL  •  THE LAWN', x / 2, y * 0.54, x * 0.88, y * 0.5, { font: ROMAN_FONT.replace('#', '100'), color: '#7a1c14' }); }), G, 0, 3.3, 3.8, 0.84, 0.08);
  // ---- lawns, the path, the deck, the water
  const green = new Faces();
  for (const l of Y.lawns) green.flat(near(l, O), LOT_Y, true, 0xffffff, 0.8);
  green.mesh(b, overLot(b, '#5f8a3e', '#59813a'), false);
  const path = near(Y.path, O);
  const edge = (d: number): P2[] => path.map((p, i) => { const [a, c] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]]; const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [p[0] - ((c[1] - a[1]) / l) * d, p[1] + ((c[0] - a[0]) / l) * d] as const; });
  deck(b, [...edge(-1.3), ...edge(1.3).reverse()], 0.022, '#d3c4a6', '#b9a988', 1.4);
  deck(b, ([[-6, -5], [6, -5], [6, 5], [-6, 5]] as const).map(([x, z]): P2 => [12101.6 + x - O.x, 6057.4 + z - O.z]), 0.03, '#d8c9ab', '#b9a988', 1.4);
  deck(b, near(Y.deck, O), 0.03, '#d2b58c', '#bb9d76', 2, UNDER_WATER);
  pool(b, 'Sunset Station pool', [near(Y.pool, O)], { rim: 0xd9bf98 });
  // rocks of tan stone round the far side, a fall of water between them
  const rock = [0xb08a62, 0xa57f58, 0xbd9870];
  const stones: readonly (readonly [number, number, number])[] = [[12068.4, 6071, 1.5], [12070.6, 6074.4, 2.1], [12071.4, 6079, 2.5], [12071, 6084, 2.1], [12068.6, 6088.2, 1.7], [12074.4, 6068, 1.8], [12077.6, 6063.6, 1.5], [12066, 6067.6, 1.2], [12074.6, 6081.6, 1.7], [12022.4, 6083.6, 1.3], [12021.4, 6092.4, 1.5], [12024, 6096.8, 1.2], [12031, 6099.2, 1.3], [12046.6, 6068.4, 1.1]];
  for (const [i, [x, z, r]] of stones.entries()) { boulder(w.plain, x - O.x, z - O.z, r, i * 1.3, rock[i % 3]); b.collider(x - O.x - r * 0.7, x - O.x + r * 0.7, z - O.z - r * 0.62, z - O.z + r * 0.62, 0, r * 0.74, true); }
  for (const [y0, y1, v] of [[1.6, 0.3, 0]] as const) { const T = new Frame(12068 - O.x, 6079.4 - O.z, -Math.PI / 2); sheetOf(k.plain, T, [-0.7, y0, v - 1.6], [0.7, y0, v - 1.6], [0.6, y0 + 0.14, v - 2.6], [-0.6, y0 + 0.14, v - 2.6], 0xd8f0f4); sheetOf(k.plain, T, [-0.8, y1, v + 0.2], [0.8, y1, v + 0.2], [0.7, y0, v - 1.6], [-0.7, y0, v - 1.6], 0xc8ecf2); }
  yield 'sunset station pool';
  // ---- the bar: a curved canopy of tan canvas on the west side, open to the water
  const B = new Frame(Y.bar.x - O.x, Y.bar.z - O.z, Math.PI / 2);
  const [a, c] = [Y.bar.w / 2, Y.bar.d / 2];
  for (let i = 0; i < 8; i++) { const y = (t: number): number => 3.2 + Math.sin((t / 8) * Math.PI) * 0.9; const v = (t: number): number => -c + (t / 8) * c * 2; sheetOf(w.plain, B, [-a, y(i), v(i)], [a, y(i), v(i)], [a, y(i + 1), v(i + 1)], [-a, y(i + 1), v(i + 1)], 0x8a6a48); sheetOf(w.plain, B, [-a, y(i + 1), v(i + 1)], [a, y(i + 1), v(i + 1)], [a, y(i), v(i)], [-a, y(i), v(i)], i % 2 ? 0xe0c89a : 0xd8bd8c); }
  for (const u of [-a + 0.3, 0, a - 0.3]) for (const v of [-c + 0.2, c - 0.2]) { if (v > 0 && !u) continue; const [x, z] = B.g(u, v); lit.post(x, z, 0.16, 0, 3.3, CREAM, 10); b.collider(x - 0.16, x + 0.16, z - 0.16, z + 0.16, 0, 3.2, true); }
  box(lit, B, -a + 0.6, a - 0.6, 0, 3, -c + 0.3, -c + 0.7, SAND, false); solid(b, B, -a + 0.6, a - 0.6, -c + 0.3, -c + 0.7, 0, 3, true);
  hangCell(k.art, k.art.cell(300, 80, (q, x, y, dark) => { fill(q, dark ? '#f0b45c' : '#94703f', 0, 0, x, y); for (let i = 0; i < 50; i++) fill(q, ['#c8502a', '#2f8a86', '#f0e4c8', '#e2b23a', '#5a8a4a'][(i * 7) % 5], 6 + (i % 25) * 11.6, 10 + Math.floor(i / 25) * 27, 5, 17); for (const s of [28, 55]) fill(q, '#5a3c20', 0, s, x, 4); fill(q, '#3a2818', 0, y * 0.82, x, y * 0.18); }), B, 0, 1.1, Y.bar.w - 1.8, 1.7, -c + 0.74);
  box(w.plain, B, -a + 1, a - 1, 0, 1.05, 0.6, 1, 0xa8432f, false); box(k.plain, B, -a + 0.8, a - 0.8, 1.05, 1.13, 0.5, 1.4, PALE); solid(b, B, -a + 0.8, a - 0.8, 0.5, 1.4, 0, 1.13, true);
  for (let i = 0; i < 6; i++) { const [x, z] = B.g(-a + 1.7 + i * ((Y.bar.w - 3.4) / 5), 2); k.metal.post(x, z, 0.05, 0, 0.72, IRON, 6); k.plain.post(x, z, 0.21, 0.72, 0.8, 0xd8772c, 12); b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: B.yaw + Math.PI, furniture: true, reach: 1.4 }); }
  for (const u of [-4, 0, 4]) { k.metal.post(...B.g(u, 0.95), 0.02, 2.7, 3.6, IRON, 5); k.lamp.post(...B.g(u, 0.95), 0.2, 2.4, 2.7, WARM, 10, 0.1); }
  standers(b, 'sunset-pool-bar', [{ x: B.g(-2, -0.4)[0], y: 0, z: B.g(-2, -0.4)[1], yaw: B.yaw, pose: 'talk' }]);
  const [t0, t1] = [B.g(-a + 1.4, 2.7), B.g(a - 1.4, 2.7)];
  b.shopSpots.push({ kind: 'bar', catalog: 'sun-pool', position: b.toWorld(t0[0], 0, t0[1]), end: b.toWorld(t1[0], 0, t1[1]), radius: 1.8, label: 'Pool Bar (Sunset Station)', hint: 'a tequila sunrise, a cold slice, a towel' });
  // ---- cabanas in red and orange, loungers in orange
  const cabana = (x: number, z: number, yaw: number, cloth: number): void => {
    const C = new Frame(x - O.x, z - O.z, yaw);
    for (const [p, q] of [[-1.6, -1.4], [1.6, -1.4], [-1.6, 1.4], [1.6, 1.4]] as const) { const [px, pz] = C.g(p, q); box(w.plain, C, p - 0.07, p + 0.07, 0, 2.5, q - 0.07, q + 0.07, PALE, false); box(w.plain, C, p - Math.sign(p) * 0.4 - 0.26, p - Math.sign(p) * 0.4 + 0.26, 0.1, 2.45, q - 0.05, q + 0.05, cloth, false); b.collider(px - 0.1, px + 0.1, pz - 0.1, pz + 0.1, 0, 2.5, true); }
    box(w.plain, C, -1.8, 1.8, 2.5, 2.7, -1.6, 1.6, cloth); box(w.plain, C, -1.6, 1.6, 0.1, 2.45, -1.42, -1.38, cloth);
    const top = C.p(0, 3.5, 0);
    for (let q = 0; q < 4; q++) { const [h, d] = q % 2 ? [1.6, 1.8] : [1.8, 1.6]; const S = C.turn(0, 0, q); w.plain.tri(S.p(-h, 2.7, d), S.p(h, 2.7, d), top, cloth); }
    box(w.plain, C, -1.1, 1.1, 0.08, 0.42, -1.2, 0.2, 0xf0e4cc); box(w.plain, C, -1.1, 1.1, 0.42, 0.84, -1.3, -1.05, shade(cloth, 1.1));
    const [sx, sz] = C.g(0, -0.4);
    b.collider(sx - 0.8, sx + 0.8, sz - 0.6, sz + 0.6, 0, 0.42, true);
    b.seat({ kind: 'lounger', x: sx, y: 0, z: sz, h: 0.42, yaw: C.yaw, furniture: true, reach: 1.7 });
  };
  for (const [i, [x, z, yaw]] of ([[12019.6, 6078.4, 0.9], [12032, 6070, 0.25], [12054, 6068.4, 0], [12037.6, 6103.4, Math.PI], [12048.4, 6103, Math.PI * 0.94], [12076.6, 6088.6, -2.2]] as const).entries()) cabana(x, z, yaw, [0xc8452e, 0xd8772c][i % 2]);
  const beds: [number, number, number, boolean?][] = [[12026.6, 6074.6, 0.6, true], [12039.4, 6068.6, 0.1], [12043.6, 6068.2, 0], [12049.6, 6070.6, 0, true], [12060, 6068.6, -0.2], [12019.6, 6087.6, Math.PI / 2, true], [12027.6, 6101.4, Math.PI * 0.86], [12043, 6103, Math.PI, true], [12060.4, 6096, -2.6]];
  loungers(w, beds.map(([x, z, yaw, s]) => [x - O.x, z - O.z, yaw, s] as const), 0xe08a3a, 0xf0e0c0);
  sitters(b, (s) => s.kind === 'lounger' || s.kind === 'stool', (i) => i % 6 === 1);
  // ---- on the lawn by the hotel: an awning of stripes, rows of white chairs for a wedding
  const V = new Frame(12037.4 - O.x, 6047 - O.z, Math.atan2(-0.69, 0.73));
  const flag = (x: number, z: number): boolean => inside(x + O.x, z + O.z, Y.lawns[0]);
  for (let r = 0; r < 4; r++) for (const u of [-3.4, -2.6, -1.8, 1.8, 2.6, 3.4]) {
    const [x, z] = hotelAt(8.4 + r * 1.3, 27.4 + 4 + u).map((q, i) => q - (i ? O.z : O.x)) as unknown as P2;
    if (!flag(x, z)) continue;
    const S = new Frame(x, z, V.yaw + Math.PI / 2);
    box(k.plain, S, -0.2, 0.2, 0.42, 0.47, -0.2, 0.2, 0xf4f0e6); box(k.plain, S, -0.2, 0.2, 0.47, 0.92, -0.22, -0.18, 0xf4f0e6, false);
    for (const p of [-0.17, 0.17]) box(k.plain, S, p - 0.02, p + 0.02, 0, 0.42, -0.19, 0.19, 0xe2dccd, false);
    b.seat({ kind: 'chair', x, y: 0, z, h: 0.47, yaw: S.yaw, furniture: true, reach: 1.2 });
  }
  yield 'sunset station loungers';
  // ---- the stage at the end of the big lawn: a dark house open to the west, its deck low enough for a cat, lamps on a truss
  const T = new Frame(Y.stage.x - O.x, Y.stage.z - O.z, -Math.PI / 2);
  const [sa, sd, sh] = [Y.stage.w / 2, Y.stage.d / 2, Y.stage.h];
  box(w.plain, T, -sa, sa, 0, 0.5, -sd, sd, 0x3a342e); solid(b, T, -sa, sa, -sd, sd, 0, 0.5, false);
  box(w.plain, T, -sa, sa, 0.5, sh, -sd, -sd + 0.4, 0x2a2624, false); solid(b, T, -sa, sa, -sd, -sd + 0.4, 0, sh, true);
  for (const s of [-1, 1]) { box(w.plain, T, s * (sa - 0.2) - 0.2, s * (sa - 0.2) + 0.2, 0.5, sh, -sd, sd - 2, 0x2e2a27, false); solid(b, T, s * (sa - 0.2) - 0.2, s * (sa - 0.2) + 0.2, -sd, sd - 2, 0, sh, true); box(lit, T, s * (sa + 0.6) - 0.6, s * (sa + 0.6) + 0.6, 0, sh + 0.6, sd - 2, sd - 0.8, CREAM, false); solid(b, T, s * (sa + 0.6) - 0.6, s * (sa + 0.6) + 0.6, sd - 2, sd - 0.8, 0, sh, true); }
  box(w.plain, T, -sa - 0.2, sa + 0.2, sh, sh + 0.5, -sd - 0.2, sd - 0.6, 0x4a443c); solid(b, T, -sa, sa, -sd, sd - 0.6, sh, sh + 0.5, true);
  box(lit, T, -sa - 1.2, sa + 1.2, sh - 0.9, sh + 1.3, sd - 0.9, sd - 0.4, OCHRE);
  lettering(k, T, 'SUNSET AMPHITHEATER', 0, sh + 0.2, sd - 0.38, 13.4, 1.05, 0.16);
  hangCell(k.art, k.art.cell(320, 130, (g, x, y, dark) => { const s = g.createLinearGradient(0, 0, 0, y); s.addColorStop(0, '#2a1a4a'); s.addColorStop(0.6, dark ? '#c8402a' : '#8a3a2a'); s.addColorStop(1, dark ? '#ffb04a' : '#c8843a'); g.fillStyle = s; g.fillRect(0, 0, x, y); g.save(); g.translate(x * 0.24, y * 0.24); g.fillStyle = '#ffd36a'; sunPen(g as Ctx, x * 0.52, y * 0.76); g.restore(); }), T, 0, 1.1, 14, 5, -sd + 0.43);
  for (let i = 0; i < 9; i++) { const u = -7 + i * 1.75; box(k.metal, T, u - 0.14, u + 0.14, sh - 1.5, sh - 1, sd - 2, sd - 1.6, IRON); box(k.lamp, T, u - 0.12, u + 0.12, sh - 1.56, sh - 1.5, sd - 2, sd - 1.6, [0xff6a4a, 0xffd36a, 0x6ab8ff][i % 3]); }
  k.metal.bar(T.p(-sa, sh - 0.95, sd - 1.8), T.p(sa, sh - 0.95, sd - 1.8), 0.12, IRON);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box(k.plain, T, s * (sa - 1.6) - 0.7, s * (sa - 1.6) + 0.7, 0.52 + i * 0.62, 1.08 + i * 0.62, sd - 2.6 - i * 0.05, sd - 1.8, 0x1c1a19);
  solid(b, T, -sa + 0.9, -sa + 2.3, sd - 2.8, sd - 1.8, 0.5, 3.6, true); solid(b, T, sa - 2.3, sa - 0.9, sd - 2.8, sd - 1.8, 0.5, 3.6, true);
  yield* w.lay({ up: { glow: 0xffc06a, night: 0.42, y: 0, reach: 7 }, night: 0.28 });
  yield 'sunset station yard';
  void blocked;
}

// ---- the drives, the lamps, what grows here

function* grounds(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  for (const d of W.drives) driveway(b, near(d.line, O), d.wide);
  gravel(b, [
    // the island before the clock tower, the one between the two lanes, the beds along the houses, the strip with the sign, round the pool and along the hotel
    [[11921, 5856.6], [11933, 5851], [11950, 5843.4], [11964, 5837], [11969.6, 5842], [11972.6, 5852], [11969.4, 5862], [11964.6, 5863.8], [11957.3, 5857.2], [11952.4, 5861.6], [11937, 5862], [11933, 5858], [11927, 5863.6]],
    [[11981, 5842], [11981.6, 5852], [11978.4, 5863], [11972, 5870.4], [11973.4, 5872.6], [11980, 5866], [11982.2, 5856], [11982.4, 5846]],
    // between the second lane and the third, the strip before the car park, what lies about the lawn, the long bed under the hotel
    [[11980.4, 5827.4], [11986.4, 5826], [11990, 5834.4], [11991.6, 5844], [11990.8, 5854], [11987.4, 5861], [11983, 5865.4], [11981.6, 5866], [11987.6, 5860.6], [11988.6, 5848], [11985, 5835.4]],
    [[11994.4, 5825.6], [12003, 5828], [12003, 5867], [11998.6, 5866], [11990.6, 5868.8], [11994, 5864.6], [11998, 5856], [11999, 5844], [11997, 5832]],
    [[11996, 5924.6], [12004.4, 5919.4], [12011.6, 5932.6], [12011.6, 5939.6], [12092.4, 6016.6], [12084, 6022], [12070, 6006.4], [12000, 5941]],
    [[11982, 5876], [11986.6, 5871.4], [11990.6, 5868.8], [11989.4, 5876], [11985.4, 5882], [11984, 5890], [11985, 5916], [11988, 5929.6], [11983.4, 5924.4], [11981.6, 5888]],
    [[11818, 5866.4], [11865, 5866.4], [11865, 5872.6], [11828, 5872.8], [11818, 5872.8]], [[11876.4, 5866.4], [11902, 5863.4], [11908.6, 5866.6], [11912, 5877], [11903.4, 5872], [11876.4, 5872.4]],
    [[11939.6, 5694], [11953.6, 5694], [11953.6, 5760], [11939.6, 5760]], [[11939.6, 5760], [11944, 5760], [11944, 5822], [11939.6, 5826]],
    [[12066, 6010.6], [12079, 6024], [12088, 6042], [12098, 6050], [12104, 6054], [12138, 6056.4], [12138, 6060.6], [12092, 6060], [12092, 6071], [12086, 6080], [12083, 6090.6], [12076, 6092.6], [12083, 6080], [12089.4, 6070], [12089, 6054], [12074, 6040], [12062, 6031], [12073, 6034], [12079, 6024]],
    [[12138, 6026], [12167.6, 6024.6], [12167.6, 6057], [12164, 6066.4], [12157, 6075.4], [12147.4, 6082.2], [12138, 6085]],
  ], O);
  // the lawn between the wall and the car park, bricks at its end
  const turf = new Faces();
  turf.flat(near([[11990.6, 5868.8], [11998.6, 5866], [12001.6, 5868], [12001.6, 5911.6], [11990, 5919.6], [11986, 5919.6], [11985, 5911], [11984, 5890], [11985.4, 5882], [11989.4, 5876]], O), LOT_Y, true, 0xffffff, 0.8);
  turf.mesh(b, overLot(b, '#5f8a3e', '#59813a'), false);
  deck(b, near([[11986, 5919.6], [11990, 5919.6], [12001.6, 5911.6], [12004.4, 5919.4], [11996, 5924.6], [12000, 5941], [11988, 5929.6]], O), 0.02, '#a5644c', '#8c5240', 0.9);
  // ---- lamps of iron with five globes, along the houses and before the tower
  const globes = (x: number, z: number): void => {
    if (blocked(x, z, 0.4)) return;
    const [u, v] = [x - O.x, z - O.z];
    k.metal.post(u, v, 0.3, 0, 0.5, IRON, 7, 0.2); k.metal.post(u, v, 0.09, 0.5, 3.6, IRON, 6, 0.07);
    for (let i = 0; i < 5; i++) { const a = (i / 4) * Math.PI * 2; const [p, q, y] = i === 4 ? [u, v, 4] : [u + Math.cos(a) * 0.62, v + Math.sin(a) * 0.62, 3.5]; if (i < 4) k.metal.bar([u, 3.2, v], [p, y - 0.05, q], 0.05, IRON); k.lamp.post(p, q, 0.12, y - 0.05, y + 0.4, 0xfff0d0, 5, 0.2); k.metal.post(p, q, 0.22, y + 0.4, y + 0.6, IRON, 5, 0.04); }
    b.collider(u - 0.3, u + 0.3, v - 0.3, v + 0.3, 0, 4, true);
  };
  for (const [x, z] of [[11828, 5868], [11846, 5868], [11864.8, 5865.6], [11877, 5865.6], [11893, 5866.6], [11929, 5854.6], [11944.6, 5848.2], [11960.6, 5842.4], [12000.8, 5846], [12001, 5915.4], [12036, 5964]] as const) globes(x, z);
  // the walk along the houses, a crossing to the north lot
  deck(b, ([[11817, 5863.6], [11866, 5863.6], [11866, 5866.4], [11817, 5866.4]] as const).map(([x, z]): P2 => [x - O.x, z - O.z]), 0.02, '#cdb99a', '#b09c7c', 1.4);
  deck(b, ([[11865, 5863.6], [11876.6, 5863.6], [11876.6, 5872.8], [11865, 5872.8]] as const).map(([x, z]): P2 => [x - O.x, z - O.z]), 0.02, '#cdb99a', '#b09c7c', 1.4);
  deck(b, ([[11876.6, 5863.6], [11896, 5861], [11910, 5856.6], [11911, 5864], [11902, 5863.4], [11876.6, 5866.4]] as const).map(([x, z]): P2 => [x - O.x, z - O.z]), 0.02, '#cdb99a', '#b09c7c', 1.4);
  for (const [x, z] of [[12086.6, 6035], [12093.4, 6046], [12108, 6055.6], [12122, 6056.2], [12134, 6056.6]] as const) pathLight(b, k, x - O.x, z - O.z, 0.9, IRON);
  yield* w.lay({ night: 0.26 });
  // ---- what is planted
  const rows: number[] = [];
  const add = (kind: number, x: number, z: number, h: number): void => { rows.push(kind, x, z, h); };
  for (const [x, z, h] of [[11927, 5857.4, 9.4], [11937.4, 5852, 10.2], [11953, 5846, 10.4], [11965.6, 5850, 9.4], [11989, 5852, 9.6]] as const) add(DATE, x, z, h);
  for (const [x, z] of [[11942, 5698], [11942, 5724], [11942, 5748], [11941.8, 5778], [11897, 5868.6], [11860.6, 5869.4], [11835, 5869.4]] as const) add(FAN, x, z, x < 11900 ? 9 : 10.4 + (z % 5) * 0.3);
  for (let i = 0; i < 5; i++) add(FAN, 12012 + i * 16, 5929.6 + i * 15.1, 9.4 + (i % 3) * 0.8);
  for (let i = 0; i < 12; i++) { add(LEAF, 12006 + i * 6.8, 5928.6 + i * 6.4, 4.2 + (i % 4) * 0.5); }
  for (const [x, z] of [[11931, 5855.6], [11942, 5849.6], [11958, 5852.6], [11965, 5860.4], [11998, 5871], [11996, 5884], [11990.4, 5897], [11997.4, 5903], [11855, 5869.6], [11888, 5869.4]] as const) add(LEAF, x, z, 3.8 + (x % 3) * 0.3);
  for (const [x, z] of [[11938.4, 5849], [11950.6, 5847.8], [11864, 5870.6], [11877.8, 5870.6], [11826.6, 5870.6], [11903.6, 5870]] as const) add(CYPRESS, x, z, 5.4);
  for (let i = 0; i < 30; i += 2) add(SHRUB, 11924 + (i % 15) * 2.7, 5856.4 - (i % 15) * 1.16 + (i < 15 ? 0 : 3.6), 0.6 + (i % 3) * 0.12);
  for (let i = 0; i < 9; i++) add(SHRUB, i % 2 ? 12000.6 : 11984.6 + Math.sin(i) * 0.8, i % 2 ? 5832 + i * 4 : 5884 + i * 4.6, 0.6 + (i % 3) * 0.1);
  for (let i = 0; i < 5; i++) add(SHRUB, 11985.4 + i * 0.9 + (i === 4 ? -1 : 0), 5831 + i * 6.4, 0.7);
  for (let i = 0; i < 34; i += 3) { const x = 11820 + i * 2.5; if (x < 11864 || x > 11878) add(SHRUB, x, 5871.4 - (i % 4) * 1.3, 0.55 + (i % 3) * 0.1); }
  for (let i = 0; i < 12; i++) add(SHRUB, i % 2 ? 11941.4 : 11951.6, 5696 + i * 5.2, 0.6);
  // hedges along the fence, palms and trees round the water and on the lawns
  for (let i = 0; i < 16; i++) add(HEDGE, 12088 + i * 5, 6025.2, 0);
  for (let i = 0; i < 9; i++) add(HEDGE, 12081 + i * 6, 6091.4 - i * 0.68, 0.11);
  for (const [x, z, h] of [[12034.6, 6070.4, 8.4], [12076, 6077, 8.8], [12066, 6094.4, 8.2], [12022.6, 6079.6, 8]] as const) add(DATE, x, z, h);
  for (const [x, z] of [[12001, 6078.6], [12006, 6074], [12013, 6067], [12021, 6060], [12028, 6054], [12000.6, 6098], [12009, 6104.4], [12018, 6104.8], [12071.6, 6065], [12079.4, 6072.6], [12080.6, 6081.4], [12062, 6035.4], [12068, 6041], [12075, 6048], [12069.6, 6052.6], [12055, 6036.6], [12047, 6041.4], [12142, 6030], [12152, 6031], [12162, 6033], [12162, 6046]] as const) add(LEAF, x, z, 3.6 + (x % 4) * 0.4);
  for (const [x, z] of [[12060, 6051], [12047.4, 6065.6], [12012, 6097]] as const) add(FAN, x, z, 9.6);
  for (let i = 0; i < 40; i += 4) { const a = i * 2.4; const r = 3 + (i % 5) * 1.6; add(SHRUB, 12074 + Math.cos(a) * r * 0.8, 6074 + Math.sin(a) * r * 2, 0.5 + (i % 3) * 0.12); }
  for (let i = 0; i < 18; i += 3) add(SHRUB, 12000 + i * 2.2, 6105.6 - (i % 2) * 0.9, 0.6);
  const Y = W.yard;
  const [bx, bz] = [Y.bar.x, Y.bar.z];
  yield* plant(b, rows.flatMap((_, i) => {
    if (i % 4) return [];
    const [x, z] = [rows[i + 1], rows[i + 2]];
    const wet = inside(x, z, Y.pool) || Y.pool.some(([p, q]) => Math.hypot(p - x, q - z) < 1.1);
    const bar = x > bx - 5 && x < bx + 6 && Math.abs(z - bz) < 7.6;
    const foot = Math.hypot(x - W.sign.x, (z - W.sign.z) * 0.6) < 4.4;
    return wet || bar || foot ? [] : rows.slice(i, i + 4);
  }), O, blocked);
  yield 'sunset station grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* hotel(w);
  yield* corner(w);
  yield* town(w);
  yield* west(w);
  yield* sign(w);
  yield* yard(w, blocked);
  yield* grounds(w, blocked);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 245000, geometryMB: 11, canvasMB: 22 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
