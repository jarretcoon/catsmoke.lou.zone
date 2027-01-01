// The Suncoast in Summerlin, after photographs of it as it stands since its renovation: white plaster with trims of taupe and roofs of red clay. The long hotel of golden glass in bays
// under flat bows, its name on the higher middle; before it the roof over the drive with its three arches, a red dome behind that, two pavilions with loggias, square towers with a lit
// niche, the round room on the corner with a roof like half a hat; a porch and a wing on the east side, the cinema and two garages, the pool behind the hotel, the road sign.
// Numbers: suncoastPlan.ts; its rooms: realMap/suncoastFacts.ts.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/suncoastFacts.ts';
import '../../world/suncoastCatalogs';
import { ROMAN_FONT, words } from '../../districts/boneyardKit.ts';
import { flagpole, raised, shade, slope } from '../../districts/civicKit.ts';
import type { Hole } from '../../districts/civicKit.ts';
import { forecourt } from '../../districts/hallKit.ts';
import { Frame, box, hangCell, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { boulder, gravel } from '../../districts/heroNorthKit.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';
import { CYPRESS, DATE, FAN, HEDGE, LEAF, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { balusters, bowed, crown, dome, edging, surround, vase } from './missionKit.ts';
import type { Bow } from './missionKit.ts';
import { DRUM, SUNCOAST as W } from './suncoastPlan.ts';
import { UNDER_WATER, Works, archPane, deck, driveway, hip, inside, loungers, near, once, plantRoom, pool, quoin, sides, yawOf } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = W.origin;
const H = W.walls;
const T = W.hotel;
const [WHITE, CREAM, LIME] = [0xe8e2d6, 0xf3efe6, 0xd6cfc1];
const [TAUPE, STONE, UMBER] = [0x86715f, 0xa08d7c, 0x4e4038];
const [TILE, RED, NAVY, IRON] = [0xc06a4c, 0xa9382c, 0x1b2d4c, 0x262220];
const WARM = 0xffd089;
type Ctx = CanvasRenderingContext2D;

// ---- blocks of wall by their sides

interface Block { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number }
const frame = (x: number, z: number, yaw = 0): Frame => new Frame(x - O.x, z - O.z, yaw);
const ringOf = (B: Block): P2[] => near([[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1]], O);
/** Side `q` of a block (0 south, 1 east, 2 north, 3 west): a front in its middle that looks out, and half its length. */
function face(B: Block, q: number): { F: Frame; a: number } {
  const [cx, cz] = [(B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2];
  const a = (q % 2 ? B.z1 - B.z0 : B.x1 - B.x0) / 2;
  return { F: q === 0 ? frame(cx, B.z1) : q === 1 ? frame(B.x1, cz, Math.PI / 2) : q === 2 ? frame(cx, B.z0, Math.PI) : frame(B.x0, cz, -Math.PI / 2), a };
}
const middle = (B: Block): Frame => frame((B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2);

// ---- what is painted

/** A window under an arch; `i`: which of them are lit. */
const arched = (k: Kit, i: number) => once(k, `arched${i % 3}`, 100, 160, archPane({ frame: '#43362d', cols: 4, rows: 5, fan: 6, day: ['#8d9a94', '#363f40'], lit: i % 3 === 2 ? ['#4a3a22', '#2a2116'] : i % 3 ? ['#ffe0a0', '#e0923e'] : ['#ffd384', '#c97a30'] }));
const square = (k: Kit, i: number) => once(k, `square${i % 2}`, 110, 130, (g, w, h, dark) => {
  fill(g, '#43362d', 0, 0, w, h);
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? (i % 2 ? '#ffdf9c' : '#6a5230') : '#8d9a94'); s.addColorStop(1, dark ? (i % 2 ? '#d98f3c' : '#30261a') : '#363f40');
  g.fillStyle = s;
  g.fillRect(5, 5, w - 10, h - 10);
  for (let c = 1; c < 4; c++) fill(g, '#43362d', (c * w) / 4 - 1.5, 0, 3, h);
  for (const q of [0.22, 0.61]) fill(g, '#43362d', 0, h * q, w, 3);
});
/** Glass of the hotel, one bay of it: thin bars, the sky in it by day, a room lit here and there at night. */
const glass = (k: Kit, i: number, up: boolean) => once(k, `glass${up ? 'u' : 'l'}${i % 5}`, 116, up ? 126 : 210, (g, w, h, dark) => {
  const rows = up ? 5 : 8;
  const s = g.createLinearGradient(0, 0, w * 0.5, h);
  if (dark) { s.addColorStop(0, '#3a3420'); s.addColorStop(1, '#6b5324'); } else { s.addColorStop(0, up ? '#b9bd8c' : '#a3a878'); s.addColorStop(0.55, '#7f8a62'); s.addColorStop(1, '#666f50'); }
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  // (clouds and hills in it, never the same twice)
  for (let j = 0; j < 9; j++) { const [x, y] = [((j * 47 + i * 31) % 100) / 100, ((j * 29 + i * 17) % 100) / 100]; g.fillStyle = dark ? 'rgba(255,200,110,0.07)' : j % 3 ? 'rgba(226,226,180,0.2)' : 'rgba(58,70,50,0.22)'; g.beginPath(); g.ellipse(x * w, y * h, w * (0.2 + (j % 3) * 0.12), h * 0.035, 0.12, 0, 7); g.fill(); }
  if (dark) for (let r = 0; r < rows; r += 1) for (let c = 0; c < 4; c += 2) if ((r * 7 + c * 3 + i * 5) % 11 < 3) { g.fillStyle = (r + c + i) % 2 ? '#ffd68a' : '#e8a94e'; g.fillRect((c * w) / 4 + 2, (r * h) / rows + 2, w / 2 - 4, h / rows - 4); }
  g.fillStyle = dark ? '#1f1a10' : '#4d5040';
  for (let c = 1; c < 4; c++) g.fillRect((c * w) / 4 - 1, 0, 2, h);
  for (let r = 1; r < rows; r++) g.fillRect(0, (r * h) / rows - 1, w, r % 2 ? 1.4 : 2.6);
});
/** A belt under a cornice: squares with a cross in them and rings, turn about. The wall shows through. */
const motifs = (k: Kit) => once(k, 'motifs', 250, 34, (g, w, h) => {
  g.strokeStyle = '#7c6858'; g.lineWidth = 3.4;
  for (let i = 0; i < 4; i++) {
    const x = ((i + 0.5) * w) / 4;
    g.beginPath();
    if (i % 2) { g.arc(x, h / 2, h * 0.34, 0, 7); } else { const q = h * 0.36; g.rect(x - q * 1.2, h / 2 - q, q * 2.4, q * 2); g.moveTo(x - q * 1.2, h / 2 - q); g.lineTo(x + q * 1.2, h / 2 + q); g.moveTo(x + q * 1.2, h / 2 - q); g.lineTo(x - q * 1.2, h / 2 + q); }
    g.stroke();
  }
});
/** A belt of upright grooves, and one of small round arches hung from a beam. */
const grooves = (k: Kit) => once(k, 'grooves', 256, 34, (g, w, h) => { for (let i = 0; i < 32; i++) { g.fillStyle = '#8b7767'; g.beginPath(); g.roundRect((i * w) / 32 + 2.4, 3, 3.6, h - 6, 1.8); g.fill(); } });
const corbels = (k: Kit) => once(k, 'corbels', 256, 40, (g, w, h) => { g.fillStyle = '#7c6858'; for (let i = 0; i < 16; i++) { const [x, q] = [((i + 0.5) * w) / 16, w / 42]; g.beginPath(); g.moveTo(x - q, h); g.lineTo(x - q, h * 0.42); g.arc(x, h * 0.42, q, Math.PI, 0); g.lineTo(x + q, h); g.closePath(); g.fill(); } });
/** A tall pane of amber glass full of bubbles, with a sun at its head: the niches of the towers are lit from behind. */
const bubbles: Paint = (g, w, h, dark) => {
  const r = w / 2;
  g.beginPath(); g.moveTo(0, h); g.lineTo(0, r); g.arc(r, r, r, Math.PI, 0); g.lineTo(w, h); g.closePath();
  g.save();
  g.clip();
  const s = g.createLinearGradient(0, 0, 0, h);
  if (dark) { s.addColorStop(0, '#ffd45e'); s.addColorStop(0.6, '#ffbb3a'); s.addColorStop(1, '#e8952a'); } else { s.addColorStop(0, '#bfae8c'); s.addColorStop(1, '#8f7a5e'); }
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  g.fillStyle = dark ? 'rgba(150,84,20,0.55)' : 'rgba(92,72,52,0.5)';
  for (let i = 0; i < h * 0.9; i++) { const [x, y] = [(i * 37.7) % w, h * (0.16 + 0.84 * ((i * 0.6180339) % 1))]; g.beginPath(); g.arc(x, y, 0.8 + ((i * 7) % 5) * 0.35, 0, 7); g.fill(); }
  g.fillStyle = dark ? '#fff2b8' : '#e2d3ac';
  g.beginPath(); g.arc(r, r, w * 0.17, 0, 7); g.fill();
  g.restore();
};
/** The name in raised navy letters: at night they stand dark before the lit wall, as letters do that are lit from behind. */
function lettering(k: Kit, F: Frame, text: string, u: number, y: number, v: number, w: number, h: number, d = 0.25): void {
  raised(k, F, words(text, ROMAN_FONT, w, h), u, y, v, d, NAVY, shade(NAVY, 0.7), k.plain);
}
/** A board with a line of type. */
const board = (k: Kit, F: Frame, text: string, u: number, y: number, v: number, w: number, h: number, ground = '#4a3a30', ink = '#f6ecd8'): void => hangCell(k.art, once(k, `board${text}`, Math.round(w * 44), Math.round(h * 44), (g, x, q, dark) => { fill(g, '#2c2320', 0, 0, x, q); fill(g, ground, 2, 2, x - 4, q - 4); text.split('\n').forEach((l, i, all) => type(g, l, x / 2, (q * (i + 0.52)) / all.length, x * 0.9, (q * 0.62) / all.length, { font: 'bold 100px Arial', color: dark ? '#fff2cc' : ink })); }), F, u, y, w, h, v);

/** A row of cells along a wall, each about `each` metres long. */
function belt(k: Kit, c: ReturnType<typeof motifs>, F: Frame, u0: number, u1: number, y: number, h: number, v: number, each = 8): void {
  const n = Math.max(1, Math.round((u1 - u0) / each));
  for (let i = 0; i < n; i++) hangCell(k.art, c, F, u0 + ((i + 0.5) * (u1 - u0)) / n, y, (u1 - u0) / n, h, v);
}
/** A lantern as large as a man, of iron and milky glass, on an arm. */
function lantern(k: Kit, F: Frame, u: number, y: number, v: number, s = 1): void {
  const S = F.at(u, v + 0.42 * s, 0);
  k.metal.bar(F.p(u, y + 1.25 * s, v), F.p(u, y + 1.25 * s, v + 0.42 * s), 0.07, IRON);
  k.lamp.post(S.x, S.z, 0.2 * s, y, y + 0.9 * s, 0xffe2a8, 6, 0.27 * s);
  k.metal.post(S.x, S.z, 0.33 * s, y + 0.9 * s, y + 1.3 * s, IRON, 6, 0.05);
  k.metal.post(S.x, S.z, 0.1 * s, y - 0.2 * s, y, IRON, 6, 0.22 * s);
}
/** A sloping piece of wall `d` thick, from height [a, b] at u0 to [p, q] at u1. */
function rake(f: Faces, F: Frame, u0: number, [a, b]: P2, u1: number, [p, q]: P2, v: number, d: number, c: number, under = c): void {
  sheetOf(f, F, [u0, a, v], [u1, p, v], [u1, q, v], [u0, b, v], c);
  sheetOf(f, F, [u1, p, v - d], [u0, a, v - d], [u0, b, v - d], [u1, q, v - d], c);
  sheetOf(f, F, [u0, b, v], [u1, q, v], [u1, q, v - d], [u0, b, v - d], c);
  sheetOf(f, F, [u0, a, v - d], [u1, p, v - d], [u1, p, v], [u0, a, v], under);
}

// ---- the hotel

/** Bays of golden glass between `lines`: piers up to a belt, over it columns and flat bows with a moulding. */
function bays(w: Works, F: Frame, lines: readonly number[], seed: number): void {
  const { k, lit } = w;
  const [u0, u1] = [lines[0], lines[lines.length - 1]];
  const bows: Bow[] = lines.slice(1).map((e, i) => ({ u: (lines[i] + e) / 2, w: e - lines[i] - 1.5, spring: T.spring, rise: T.bow - T.spring }));
  for (const [i, q] of bows.entries()) {
    hangCell(k.art, glass(k, i * 3 + seed, false), F, q.u, T.foot + 0.5, q.w + 0.2, T.belt - T.foot - 0.5, 0.06);
    hangCell(k.art, glass(k, i * 2 + seed, true), F, q.u, T.belt + 0.6, q.w + 0.2, T.bow - T.belt - 0.55, 0.06);
    edging(lit, F, q.u - q.w / 2, q.u + q.w / 2, (u) => T.spring + (T.bow - T.spring) * Math.sqrt(Math.max(0, 1 - ((u - q.u) / (q.w / 2)) ** 2)) + 0.34, 0.45, 0.36, 0.2, TAUPE, [-0.92, -0.6, 0, 0.6, 0.92].map((t) => q.u + (t * q.w) / 2));
  }
  bowed(lit, F, u0, u1, bows, T.eave - 1, 0.45, 0.45, WHITE, CREAM, [], T.belt + 0.5);
  for (const u of lines) {
    const [a, e] = [Math.max(u0, u - 0.75), Math.min(u1, u + 0.75)];
    box(lit, F, a, e, T.foot, T.belt - 0.1, 0, 0.45, WHITE, false);
    if (a > u0 && e < u1) { box(lit, F, u - 0.34, u + 0.34, T.foot + 0.4, T.belt - 0.1, 0.45, 0.62, CREAM, false); const [x, z] = F.g(u, 0.62); lit.post(x, z, 0.26, T.belt + 0.6, T.spring, TAUPE, 7); }
    box(lit, F, Math.max(u0, u - 0.9), Math.min(u1, u + 0.9), T.spring - 0.1, T.spring + 0.25, 0.4, 0.98, CREAM);
  }
  for (const [y, h, o, c] of [[T.foot - 0.3, 0.7, 0.8, TAUPE], [T.belt - 0.1, 0.3, 0.86, TAUPE], [T.belt + 0.2, 0.36, 0.66, CREAM], [T.eave - 1, 0.35, 0.66, TAUPE]] as const) box(lit, F, u0, u1, y, y + h, 0, o, c);
}

function* hotel(w: Works): Generator<string> {
  const { b, k, lit } = w;
  footprintColliders(b, ringOf(T), 0, T.eave + 0.2);
  const cx = (T.x0 + T.x1) / 2;
  const half = (T.x1 - T.x0) / 2;
  const [m0, m1] = [T.mid[0] - cx, T.mid[1] - cx];
  const west = Array.from({ length: 12 }, (_, i) => -half + (i * (m0 + half)) / 11);
  const east = Array.from({ length: 11 }, (_, i) => m1 + (i * (half - m1)) / 10);
  for (const q of [0, 1, 2, 3]) {
    const { F, a } = face(T, q);
    wall(w.plain, F, -a, 0, a, 0, T.foot, T.eave, UMBER);
    if (q % 2) bays(w, F, [-a, -a / 3, a / 3, a], q);
    else for (const [i, run] of [west, east].entries()) bays(w, F, q ? run.map((u) => -u).reverse() : run, q + i * 3);
    yield 'suncoast rooms';
  }
  const C = middle(T);
  const d = (T.z1 - T.z0) / 2;
  for (const [a, e] of [[-half, m0 + 0.6], [m1 - 0.6, half]] as const) hip(w, C, a, e, -d, d, T.eave, T.tile - T.eave, { over: 1, tile: TILE, trim: TAUPE, lamp: WARM, flat: 0.62 });
  for (let i = 0; i < 26; i++) { const u = -half + 9 + i * 6.2; if (u < m0 - 2 || u > m1 + 4) box(w.plain, C, u, u + 1.1, T.tile + 0.2, T.tile + 0.9, (i % 2 ? -3.4 : 2.4), (i % 2 ? -2.6 : 3.2), 0xb9bcbd, false); }
  // ---- the higher middle: a blind niche with a keystone, the name on a white field, its own small roof, the flag
  const M: Block = { x0: T.mid[0], x1: T.mid[1], z0: T.z0 - 1, z1: T.z1 + 1 };
  footprintColliders(b, ringOf(M), T.eave - 3, T.top);
  for (const q of [0, 1, 2, 3]) {
    const { F, a } = face(M, q);
    wall(lit, F, -a, 0, a, 0, q % 2 ? T.foot : T.foot - 1, 43.4, WHITE);
    for (const [y, h, o] of [[35, 0.45, 0.4], [35.45, 0.3, 0.6], [42.5, 0.5, 0.5]] as const) box(lit, F, -a - o, a + o, y, y + h, 0, o, TAUPE);
    if (q % 2) continue;
    for (const s of [-1, 1]) quoin(lit, F, s > 0 ? a - 1.7 : -a, s > 0 ? a : -a + 1.7, T.foot, 34.8, 0, 0.3, CREAM, LIME, 1.27);
    const niche: Hole = { u: 0, w: 8.6, y0: 19.4, y1: 32.4 };
    box(lit, F, -4.3, 4.3, niche.y0, niche.y1, 0, 0.05, LIME, false);
    surround(lit, F, niche, 0.6, 0, 0.3, TAUPE, 0.5);
    box(lit, F, -0.7, 0.7, 32.2, 33.8, 0, 0.6, TAUPE);
    box(lit, F, -6.6, 6.6, 36.4, 42.1, 0, 0.2, TAUPE, false); box(lit, F, -6.3, 6.3, 36.7, 41.8, 0.2, 0.34, CREAM, false);
    lettering(k, F, 'SUNCOAST', 0, 39.9, 0.36, 11.6, 2.3);
    lettering(k, F, 'HOTEL  •  CASINO', 0, 37.6, 0.36, 7.4, 0.8, 0.12);
  }
  hip(w, middle(M), -8.5, 8.5, -12.7, 12.7, 43.5, T.top - 43.7, { over: 0.9, tile: TILE, trim: TAUPE, lamp: WARM, flat: 0.45 });
  flagpole(k, middle(M), 0, 0, T.top, 8.6, 4.4);
  yield* w.lay({ up: { glow: 0xffb12e, night: 0.66, y: T.foot, reach: 11 }, night: 0.3 });
  // ---- under the glass: the three floors behind the casino's roof, bare on the north side; the stairs at the west end
  for (const q of [0, 1, 2, 3]) {
    const { F, a } = face(T, q);
    wall(lit, F, -a, 0, a, 0, 0, T.foot - 0.3, q === 2 ? LIME : WHITE);
    if (q === 0 || q === 3) continue;
    box(lit, F, -a, a, 0, 1.5, 0, 0.2, STONE, false);
    for (const y of [5.6, 11]) { box(lit, F, -a, a, y, y + 0.4, 0, 0.45, TAUPE); box(lit, F, -a, a, y + 0.4, y + 0.65, 0, 0.3, CREAM); }
    const n = Math.round((a * 2) / 7.6);
    for (let i = 0; i < n; i++) {
      const u = -a + ((i + 0.5) * a * 2) / n;
      for (const [r, y] of [7.3, 12.7].entries()) { hangCell(k.art, square(k, i * 3 + r), F, u, y, 2.3, 2.3, 0.05); box(lit, F, u - 1.3, u + 1.3, y - 0.22, y, 0, 0.22, CREAM, false); }
      if (i % 2) box(k.metal, F, u - 1.4, u + 1.4, 2.4, 4.2, 0.02, 0.12, 0x6a5b4e, false);
    }
  }
  const S = W.stair;
  footprintColliders(b, ringOf(S), 0, S.h);
  for (const q of [0, 2, 3]) { const { F, a } = face(S, q); wall(lit, F, -a, 0, a, 0, 0, S.h, WHITE); box(lit, F, -a, a, 0, 1.5, 0, 0.2, STONE, false); box(lit, F, -a - 0.4, a + 0.4, S.h - 0.5, S.h + 0.3, -0.2, 0.4, TAUPE); if (q === 3) for (const u of [-6, 0, 6]) for (const y of [3, 8, 13]) hangCell(k.art, square(k, y), F, u, y, 1.1, 2, 0.05); }
  w.plain.flat(ringOf(S), S.h, true, 0xddd7cb);
}

// ---- the long front

/** The body of the casino behind everything that stands before it. */
function* house(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const ring = near(W.main, O);
  footprintColliders(b, ring, 0, H.main);
  for (const { F, l } of sides(ring)) {
    const a = l / 2;
    // (the wall with the doors is drawn with the roof over the drive)
    const porch = Math.abs(F.z + O.z - DOOR.z) < 0.2 && l > 20;
    wall(lit, F, -a, 0, a, 0, porch ? H.ceiling : 0, H.main, WHITE);
    if (l < 0.6) continue;
    if (!porch) box(lit, F, -a, a, 0, 1.3, 0, 0.2, STONE, false);
    box(lit, F, -a, a, 12.4, 12.75, 0, 0.3, TAUPE);
    belt(k, motifs(k), F, -a, a, 13, 1.05, 0.04);
    box(lit, F, -a, a, H.main - 0.8, H.main - 0.35, -0.3, 0.45, TAUPE); box(lit, F, -a, a, H.main - 0.35, H.main, -0.3, 0.75, CREAM);
  }
  w.plain.flat(ring, H.main - 0.7, true, 0xe2ddd2);
  // (nothing on the roof stands where the dome, the pavilions or the towers are)
  plantRoom(w.plain, near([[-10724, -6055], [-10575, -6055], [-10575, -6012], [-10590, -5994], [-10724, -5994]], O), H.main - 0.7, 34, 11);
  yield 'suncoast house';
}

/** A pavilion: three windows behind short columns, a balcony on them, three arches over that, a hip roof of clay. */
function pavilion(w: Works, B: Block): void {
  const { b, k, lit } = w;
  footprintColliders(b, ringOf(B), 0, H.eave);
  for (const q of [0, 1, 2, 3]) {
    const { F, a } = face(B, q);
    wall(lit, F, -a, 0, a, 0, q === 2 ? H.main - 1 : 0, H.eave - 0.4, WHITE);
    if (q === 2) continue;
    box(lit, F, -a, a, 0, 1.3, 0, 0.22, STONE, false);
    box(lit, F, -a - 0.1, a + 0.1, 13.7, 14.1, 0, 0.34, TAUPE);
    belt(k, grooves(k), F, -a + 0.4, a - 0.4, 14.3, 1.05, 0.05);
    for (const s of q ? [q === 1 ? -1 : 1] : [-1, 1]) quoin(lit, F, s > 0 ? a - 1.7 : -a, s > 0 ? a : -a + 1.7, 1.4, 13.6, 0, 0.26, CREAM, LIME, 1.1);
  }
  const { F, a } = face(B, 0);
  for (const [i, u] of [-4.7, 0, 4.7].entries()) {
    hangCell(k.art, square(k, i + 1), F, u, 0.5, 3.4, 4.3, 0.06);
    const h: Hole = { u, w: 3, y0: 7.1, y1: 12, arch: true };
    hangCell(k.art, arched(k, i), F, u, h.y0, h.w, h.y1 - h.y0, 0.06);
    surround(lit, F, h, 0.62, 0, 0.5, TAUPE, 0.4);
    box(lit, F, u - 0.32, u + 0.32, 11.9, 13, 0, 0.72, CREAM);
  }
  for (const u of [-7.05, -2.35, 2.35, 7.05]) {
    // below: a block and a short column that carries the balcony; above: a column between the arches
    const [x, z] = F.g(u, 1.75);
    box(lit, F, u - 0.75, u + 0.75, 0, 1.6, 1, 2.5, STONE); lit.post(x, z, 0.42, 1.6, 5.2, TAUPE, 10, 0.36); box(lit, F, u - 0.6, u + 0.6, 5.2, 5.75, 0, 2.3, CREAM);
    solid(b, F, u - 0.75, u + 0.75, 1, 2.5, 0, 5.6, true);
    const [p, r] = F.g(u, 0.75);
    lit.post(p, r, 0.36, 6.7, 10.2, TAUPE, 10, 0.31); box(lit, F, u - 0.6, u + 0.6, 10.2, 10.8, 0, 1.2, STONE);
  }
  box(lit, F, -8.2, 8.2, 5.75, 6.4, 0, 2.6, CREAM); belt(k, corbels(k), F, -8, 8, 5.2, 0.55, 2.32, 8);
  solid(b, F, -8.2, 8.2, 0, 2.6, 5.75, 7.4, true);
  balusters(lit, F, -8.1, 8.1, 6.4, 2.4, 0.72, CREAM);
  for (const s of [-1, 1]) balusters(lit, F.at(s * 8.05, 1.2, (s * Math.PI) / 2), -1.1, 1.1, 6.4, 0, 0.72, CREAM);
  for (const s of [-1, 1]) { const u = s * 9.8; box(lit, F, u - 0.7, u + 0.7, 0, 1, 1.4, 2.8, STONE); const [x, z] = F.g(u, 2.1); w.plain.post(x, z, 0.3, 1, 1.5, CREAM, 8, 0.24); w.plain.post(x, z, 0.3, 1.5, 2.1, CREAM, 12, 1); w.plain.flat(Array.from({ length: 10 }, (_, i): P2 => [x + Math.cos((-i / 10) * Math.PI * 2) * 0.9, z + Math.sin((-i / 10) * Math.PI * 2) * 0.9]), 2.06, true, 0x5a7a3c); solid(b, F, u - 0.8, u + 0.8, 1.3, 2.9, 0, 2.1, true); }
  const d = (B.z1 - B.z0) / 2;
  hip(w, middle(B), -a, a, -d, d, H.eave, 4, { over: 1, tile: TILE, trim: TAUPE, lamp: WARM });
}

/** A square tower: a tall niche with lit glass on the sides in `out`, two belts, a round crown on every side. */
function tower(w: Works, B: Block & { readonly out: readonly number[] }): void {
  const { b, k, lit } = w;
  footprintColliders(b, ringOf(B), 0, H.tower - 1);
  for (const q of [0, 1, 2, 3]) {
    const { F, a } = face(B, q);
    wall(lit, F, -a, 0, a, 0, 0, 15.8, WHITE);
    box(lit, F, -a, a, 0, 1.5, 0, 0.24, STONE, false);
    for (const [y, h, o, c] of [[12.6, 0.4, 0.4, TAUPE], [13, 0.3, 0.55, CREAM], [15.2, 0.4, 0.45, TAUPE], [15.6, 0.3, 0.7, TAUPE]] as const) box(lit, F, -a - o, a + o, y, y + h, 0, o, c);
    belt(k, motifs(k), F, -a + 0.3, a - 0.3, 13.7, 1.2, 0.05, 7);
    const top = (u: number): number => 17.3 + (Math.abs(u) < 2.7 ? 0.45 + Math.sqrt(Math.max(0, 2.7 * 2.7 - u * u)) * 0.72 : 0);
    const cuts = [0, 0.5, 1, 1.5, 1.9, 2.3, 2.55, 2.7].flatMap((t) => (t ? [-t, t] : [0]));
    bowed(lit, F, -a, a, [], top, 0.05, 0.7, WHITE, WHITE, cuts, 15.8);
    edging(lit, F, -a, a, top, 0.05, 0.42, 0.34, TAUPE, cuts);
    if (!B.out.includes(q)) continue;
    const h: Hole = { u: 0, w: 2.5, y0: 2.8, y1: 11.6, arch: true };
    hangCell(k.art, once(k, 'niche', 64, 226, bubbles), F, 0, h.y0, h.w, h.y1 - h.y0, 0.06);
    surround(lit, F, h, 0.55, 0, 0.36, TAUPE, 0.6);
    box(lit, F, -1.9, 1.9, 2.1, 2.66, 0, 0.44, TAUPE);
  }
  w.plain.flat(ringOf(B), 16.4, true, 0xddd7cb);
}

/** The round room on the corner: nine arches between columns, half a hat of clay over them, the round wall that rises out of it. */
function drum(w: Works): void {
  const { b, k, lit } = w;
  const ring = near(W.arcade, O);
  footprintColliders(b, ring, 0, H.arcade);
  const n = 9;
  const step = (Math.PI * 179.8) / 180 / n;
  const r = DRUM.r * Math.cos(step / 2);
  const a = DRUM.r * Math.sin(step / 2);
  const [out, up] = [(r + 0.8) * Math.tan(step / 2), (DRUM.wall - 0.1) * Math.tan(step / 2)];
  for (let i = 0; i < n; i++) {
    const q = (-54.8 * Math.PI) / 180 + (i + 0.5) * step;
    const F = frame(DRUM.x + Math.sin(q) * r, DRUM.z + Math.cos(q) * r, q);
    wall(lit, F, -a, 0, a, 0, 0, H.arcade, WHITE);
    box(lit, F, -a, a, 0, 1, 0, 0.3, STONE, false);
    const h: Hole = { u: 0, w: 2.5, y0: 1.2, y1: 5.3, arch: true };
    hangCell(k.art, arched(k, i), F, 0, h.y0, h.w, h.y1 - h.y0, 0.05);
    surround(lit, F, h, 0.5, 0, 0.34, TAUPE, 0.34);
    for (const s of i ? [1] : [-1, 1]) { const [x, z] = F.g(s * a, 0.1); lit.post(x, z, 0.4, 1, 3.9, TAUPE, 8, 0.34); box(lit, F, s * a - 0.52, s * a + 0.52, 3.9, 4.35, -0.2, 0.62, CREAM); }
    for (const [y, t, o, c] of [[6, 0.3, 0.3, TAUPE], [6.3, 0.6, 0.62, CREAM]] as const) { const e = (r + o) * Math.tan(step / 2); box(lit, F, -e, e, y, y + t, -0.3, o, c); }
    slope(w.roof, F, [[-out, 6.92, 0.8], [out, 6.92, 0.8]], [[-up, 12.3, DRUM.wall - 0.1 - r], [up, 12.3, DRUM.wall - 0.1 - r]], TILE);
  }
  // the short straight wall that runs on to the next tower
  for (const { F, l } of sides(ring)) if (l > 5 && F.x + O.x > -10568) { wall(lit, F, -l / 2, 0, l / 2, 0, 0, H.arcade, WHITE); box(lit, F, -l / 2, l / 2, 0, 1, 0, 0.3, STONE, false); box(lit, F, -l / 2, l / 2, 6.3, 6.9, -0.3, 0.5, CREAM); }
  w.plain.flat(near([[-10571, -5999.7], [-10567.2, -5999.7], [-10567.2, -5991], [-10571, -5991]], O), H.arcade - 0.02, true, 0xddd7cb);
}

/** West of the middle: a house under a gable with one great arch, a bit of wall with small arches, the low passage to the garage with a small tower at its end. */
function* west(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const G = W.gabled;
  footprintColliders(b, ringOf(G), 0, G.eave);
  const { F, a } = face(G, 0);
  const gable = (u: number): number => G.eave + (G.peak - G.eave) * (1 - Math.abs(u) / a);
  const arch: Bow = { u: 0, w: 8.8, spring: 4.4, rise: 4.1 };
  bowed(lit, F, -a, a, [arch], gable, 0, 0.7, WHITE, CREAM, [0]);
  wall(lit, F, -a, -0.7, a, -0.7, 0, 9, WHITE);
  hangCell(k.art, once(k, 'greatarch', 210, 205, (g, x, y, dark) => {
    bubbles(g, x, y, dark);
    g.fillStyle = '#43362d';
    for (const q of [0.25, 0.5, 0.75]) g.fillRect(x * q - 2, y * 0.02, 4, y);
    for (const q of [0.36, 0.52, 0.68]) g.fillRect(0, y * q, x, 4);
    fill(g, '#43362d', 0, y * 0.68, x, y * 0.32);
    for (let i = 0; i < 6; i++) fill(g, dark ? '#d99a4a' : '#5c6562', x * (0.04 + i * 0.158), y * 0.7, x * 0.13, y * 0.27);
  }), F, 0, 0, 8.7, 8.5, -0.62);
  surround(lit, F, { u: 0, w: 8.8, y0: 4.4, y1: 8.5 }, 0.01, 0, 0.01, TAUPE);
  edging(lit, F, -4.4, 4.4, (u) => arch.spring + arch.rise * Math.sqrt(Math.max(0, 1 - (u / 4.4) ** 2)) + 0.6, 0, 0.6, 0.3, TAUPE, [-4.3, -3.9, -3, -1.6, 0, 1.6, 3, 3.9, 4.3]);
  for (const s of [-1, 1]) {
    rake(lit, F, s > 0 ? 0 : -a - 0.5, s > 0 ? [G.peak - 0.1, G.peak + 0.5] : [G.eave - 0.36, G.eave + 0.24], s > 0 ? a + 0.5 : 0, s > 0 ? [G.eave - 0.36, G.eave + 0.24] : [G.peak - 0.1, G.peak + 0.5], 0.5, 0.6, CREAM);
    box(lit, F, s * 5.8 - 1, s * 5.8 + 1, 0, 4.3, 0, 0.5, STONE, false); box(lit, F, s * 5.8 - 1.2, s * 5.8 + 1.2, 4.3, 4.8, 0, 0.7, CREAM); box(lit, F, s * 5.8 - 0.6, s * 5.8 + 0.6, 1.2, 3.8, 0.5, 0.56, TAUPE, false);
    lantern(k, F, s * 5.8, 2.2, 0.56, 0.9);
    const S = F.turn(0, 0, 0);
    const z = G.z1 - G.z0;
    // (its roof: two slopes back to the casino)
    const [p, q] = s > 0 ? [[a + 0.6, G.eave + 0.05, 0.2], [a + 0.6, G.eave + 0.05, -z]] as const : [[-a - 0.6, G.eave + 0.05, -z], [-a - 0.6, G.eave + 0.05, 0.2]] as const;
    slope(w.roof, S, [[...p], [...q]], [[0, G.peak + 0.2, s > 0 ? 0.2 : -z], [0, G.peak + 0.2, s > 0 ? -z : 0.2]], TILE);
    const side = face(G, s > 0 ? 1 : 3);
    wall(lit, side.F, -side.a, 0, side.a, 0, 0, G.eave, WHITE);
  }
    // ---- small arches high in the wall between it and the tower
  const L: Block = { x0: -10696.7, x1: -10692, z0: -5980, z1: -5968.6 };
  footprintColliders(b, ringOf(L), 0, 11);
  const loggia = face(L, 0);
  wall(lit, loggia.F, -loggia.a, 0, loggia.a, 0, 0, 11, WHITE);
  box(lit, loggia.F, -loggia.a, loggia.a, 0, 1.3, 0, 0.2, STONE, false); box(lit, loggia.F, -loggia.a, loggia.a, 10.4, 11, -0.2, 0.5, TAUPE);
  for (const u of [-1.5, -0.5, 0.5, 1.5]) hangCell(k.art, arched(k, 2), loggia.F, u, 6.6, 0.8, 2.6, 0.05);
  box(lit, loggia.F, -2.2, 2.2, 6.2, 6.55, 0, 0.4, TAUPE);
  w.plain.flat(ringOf(L), 10.9, true, 0xddd7cb);
  // ---- the passage
  const P = W.passage;
  footprintColliders(b, ringOf(P), 0, H.low);
  for (const q of [0, 1, 3]) {
    const s = face(P, q);
    wall(lit, s.F, -s.a, 0, s.a, 0, 0, H.low, WHITE);
    box(lit, s.F, -s.a, s.a, 0, 1.2, 0, 0.2, STONE, false);
    box(lit, s.F, -s.a, s.a, H.low - 0.7, H.low - 0.35, -0.2, 0.4, TAUPE); box(lit, s.F, -s.a, s.a, H.low - 0.35, H.low + 0.1, -0.2, 0.65, CREAM);
    if (q) continue;
    for (let i = 0; i < 9; i++) {
      const h: Hole = { u: -30.4 + i * 7.9, w: 3.2, y0: 1.3, y1: 6, arch: true };
      hangCell(k.art, arched(k, i + 1), s.F, h.u, h.y0, h.w, h.y1 - h.y0, 0.05);
      surround(lit, s.F, h, 0.45, 0, 0.3, TAUPE, 0.36);
      if (i < 8) box(lit, s.F, h.u + 3.5, h.u + 4.4, 1.2, H.low - 0.7, 0, 0.3, CREAM, false);
    }
  }
  w.plain.flat(ringOf(P), H.low, true, 0xddd7cb);
  const E: Block = { x0: P.x0, x1: P.x0 + 7.6, z0: P.z0 + 0.6, z1: P.z1 + 0.2 };
  for (const q of [0, 1, 2, 3]) { const s = face(E, q); wall(lit, s.F, -s.a, 0, s.a, 0, q ? H.low - 0.2 : 0, 10.8, WHITE); if (!q) { box(lit, s.F, -s.a, s.a, 0, 1.2, 0, 0.24, STONE, false); hangCell(k.art, arched(k, 0), s.F, 0, 1.4, 3, 5, 0.05); surround(lit, s.F, { u: 0, w: 3, y0: 1.4, y1: 6.4, arch: true }, 0.45, 0, 0.3, TAUPE, 0.36); } }
  hip(w, middle(E), -3.8, 3.8, -4.85, 4.85, 11.2, 2.3, { over: 0.7, tile: TILE, trim: TAUPE, lamp: WARM });
  solid(b, middle(E), -3.8, 3.8, -4.85, 4.85, 0, 11.2, true);
  yield 'suncoast west';
}

/** The east side: the wing with the round awnings, the porch under a gable before the doors that are being done up. */
function* eastSide(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const B = W.wing;
  footprintColliders(b, ringOf(B), 0, B.eave);
  for (const q of [0, 1, 2]) {
    const { F, a } = face(B, q);
    wall(lit, F, -a, 0, a, 0, 0, B.eave - 0.4, WHITE);
    box(lit, F, -a, a, 0, 1.3, 0, 0.22, STONE, false);
    box(lit, F, -a - 0.1, a + 0.1, 11.9, 12.25, 0, 0.32, TAUPE);
    belt(k, grooves(k), F, -a + 0.4, a - 0.4, 12.4, 0.9, 0.05);
    for (const s of [-1, 1]) quoin(lit, F, s > 0 ? a - 1.6 : -a, s > 0 ? a : -a + 1.6, 1.4, 11.8, 0, 0.26, CREAM, LIME, 1.05);
  }
  const { F, a } = face(B, 1);
  // a terrace behind a white wall with cypresses before it, three arches with awnings, a long balcony, small windows over it
  for (const [p, q, r, s] of [[-a + 0.4, a - 0.4, 3, 3.3], [-a + 0.4, -a + 0.7, 0, 3], [a - 0.7, a - 0.4, 0, 3]] as const) { box(lit, F, p, q, 0, 1.5, r, s, CREAM); solid(b, F, p, q, r, s, 0, 1.6, true); }
  for (const [i, u] of [-5.6, 0, 5.6].entries()) {
    const h: Hole = { u, w: 3.4, y0: 1.3, y1: 5.7, arch: true };
    hangCell(k.art, arched(k, i), F, u, h.y0, h.w, h.y1 - h.y0, 0.05);
    surround(lit, F, h, 0.4, 0, 0.26, TAUPE);
    // an awning like a quarter of a ball, navy, a number on it
    const m = 8;
    for (let j = 0; j < m; j++) {
      const [c, e] = [(j / m) * Math.PI, ((j + 1) / m) * Math.PI];
      const at = (t: number, d: number, y: number, v: number): [number, number, number] => [u - Math.cos(t) * d, y + Math.sin(t) * d * 0.94, v];
      sheetOf(w.plain, F, at(e, 1.95, 3.7, 1.35), at(c, 1.95, 3.7, 1.35), at(c, 2, 4, 0.1), at(e, 2, 4, 0.1), 0x24407a);
      w.plain.tri(F.p(...at(c, 1.95, 3.7, 1.35)), F.p(...at(e, 1.95, 3.7, 1.35)), F.p(u, 3.7, 1.35), NAVY);
    }
    hangCell(k.art, once(k, 'ninety', 90, 56, (g, x, y, dark) => type(g, '90', x / 2, y * 0.55, x * 0.8, y * 0.9, { font: ROMAN_FONT.replace('#', '100'), color: dark ? '#fff2cc' : '#f2ecdc' })), F, u, 3.9, 1.6, 1, 1.4);
  }
  box(lit, F, -a + 2, a - 2, 6.6, 7.1, 0, 1.3, CREAM); belt(k, corbels(k), F, -a + 2.2, a - 2.2, 6.1, 0.5, 1.02, 8);
  solid(b, F, -a + 2, a - 2, 0, 1.3, 6.6, 8.1, true);
  balusters(lit, F, -a + 2.1, a - 2.1, 7.1, 1.12, 0.72, CREAM);
  for (const [i, u] of [-9, 9].entries()) { hangCell(k.art, square(k, i), F, u, 8.2, 1.9, 2.9, 0.05); box(lit, F, u - 1.1, u + 1.1, 11.1, 11.35, 0, 0.24, TAUPE); }
  for (const m of [-3.6, 3.6]) for (let j = 0; j < 4; j++) { const u = m + (j - 1.5) * 1.05; hangCell(k.art, arched(k, j + (m > 0 ? 1 : 0)), F, u, 8.2, 0.75, 2.9, 0.05); if (j) { const [x, z] = F.g(u - 0.52, 0.14); lit.post(x, z, 0.09, 8.2, 10.7, CREAM, 6); } }
  hip(w, middle(B), -(B.x1 - B.x0) / 2, (B.x1 - B.x0) / 2, -a, a, B.eave, 3.6, { over: 0.9, tile: TILE, trim: TAUPE, lamp: WARM });
  // ---- the porch: two great piers under a gable, lanterns, boards on its ceiling
  const E = W.eastPorch;
  const { F: P, a: c } = face(E, 1);
  const deep = E.x1 - E.x0;
  const top = (u: number): number => E.eave + (E.peak - E.eave) * (1 - Math.abs(u) / c);
  for (const s of [-1, 1]) {
    const [p, q] = s > 0 ? [5.2, c] : [-c, -5.2];
    box(lit, P, p, q, 0, 1.3, -2.6, 0.12, STONE, false); box(lit, P, p, q, 1.3, 6.2, -2.5, 0, WHITE, false); box(lit, P, p + 0.5, q - 0.5, 1.8, 5.8, 0, 0.07, STONE, false);
    box(lit, P, p - 0.2, q + 0.2, 6.2, 6.8, -2.7, 0.2, TAUPE);
    solid(b, P, p, q, -2.6, 0.1, 0, 7, true);
    rake(lit, P, p, [6.8, top(p)], q, [6.8, top(q)], 0, 2.5, WHITE);
    const [e, g] = s > 0 ? [0, 5.2] : [-5.2, 0];
    rake(lit, P, e, [s > 0 ? 10.9 : 8, top(e)], g, [s > 0 ? 8 : 10.9, top(g)], 0, 1.2, WHITE, CREAM);
    rake(lit, P, e, [s > 0 ? 10.7 : 7.8, s > 0 ? 11.3 : 8.4], g, [s > 0 ? 7.8 : 10.7, s > 0 ? 8.4 : 11.3], 0.2, 0.4, TAUPE);
    // the edge of the roof, then the roof itself
    const [i, j] = s > 0 ? [0, c + 0.7] : [-c - 0.7, 0];
    const line = (u: number): P2 => [top(u) - 0.05, top(u) + 0.6];
    rake(lit, P, i, line(i), j, line(j), 0.7, 0.9, CREAM);
    const [lo, hi] = [top(c + 0.7) + 0.4, E.peak + 0.5];
    slope(w.roof, P, s > 0 ? [[c + 0.75, lo, 0.4], [c + 0.75, lo, -deep]] : [[-c - 0.75, lo, -deep], [-c - 0.75, lo, 0.4]], s > 0 ? [[0, hi, 0.4], [0, hi, -deep]] : [[0, hi, -deep], [0, hi, 0.4]], TILE);
    sheetOf(w.plain, P, s > 0 ? [0, E.peak - 0.6, -deep] : [-c, E.eave - 0.6, -deep], s > 0 ? [c, E.eave - 0.6, -deep] : [0, E.peak - 0.6, -deep], s > 0 ? [c, E.eave - 0.6, -0.4] : [0, E.peak - 0.6, -0.4], s > 0 ? [0, E.peak - 0.6, -0.4] : [-c, E.eave - 0.6, -0.4], 0x6a5546);
    for (let v = -2; v > -deep; v -= 2.6) rake(w.plain, P, i ? -c : 0, i ? [E.eave - 0.9, E.eave - 0.6] : [E.peak - 0.9, E.peak - 0.6], i ? 0 : c, i ? [E.peak - 0.9, E.peak - 0.6] : [E.eave - 0.9, E.eave - 0.6], v, 0.3, UMBER);
    const beam = P.at(s * (c - 0.3), -deep / 2, 0);
    box(lit, beam, -0.3, 0.3, 7.6, E.eave, -deep / 2, deep / 2 - 2.5, WHITE);
    lantern(k, P, s * 6.45, 3, 0.07, 1.5);
  }
  solid(b, P, -c, c, -deep, 0, 8, E.peak, true);
  // the wall at its back: glass over glass, and boards where the doors were
  const D = P.at(0, -deep + 0.02, 0);
  hangCell(k.art, once(k, 'eastglass', 260, 190, (g, x, y, dark) => {
    fill(g, '#43362d', 0, 0, x, y);
    for (let i = 0; i < 4; i++) { g.save(); g.translate(x * (0.02 + i * 0.245), y * 0.34); g.beginPath(); g.rect(0, 0, x * 0.225, y * 0.63); g.clip(); g.translate(0, -y * 0.2); bubbles(g, x * 0.225, y * 0.9, dark); g.restore(); }
    const s = g.createLinearGradient(0, 0, 0, y * 0.3); s.addColorStop(0, dark ? '#ffdf9c' : '#8d9a94'); s.addColorStop(1, dark ? '#d98f3c' : '#4a5352'); g.fillStyle = s; g.beginPath(); g.moveTo(x * 0.02, y * 0.31); g.lineTo(x * 0.02, y * 0.24); g.lineTo(x * 0.5, y * 0.02); g.lineTo(x * 0.98, y * 0.24); g.lineTo(x * 0.98, y * 0.31); g.closePath(); g.fill();
    for (let i = 1; i < 8; i++) fill(g, '#43362d', (x * i) / 8 - 1.5, 0, 3, y * 0.33);
  }), D, 0, 3.5, 10.2, 7.4, 0.06);
  box(lit, D, -5.4, 5.4, 3.1, 3.5, 0, 0.7, TAUPE);
  hangCell(k.art, once(k, 'hoarding', 420, 130, (g, x, y, dark) => {
    fill(g, dark ? '#20365a' : '#1b2d4c', 0, 0, x, y);
    for (let i = 1; i < 5; i++) fill(g, 'rgba(0,0,0,0.3)', (x * i) / 5, 0, 2, y);
    g.fillStyle = '#c9a15a'; g.fillRect(0, y * 0.05, x, 3); g.fillRect(0, y * 0.93, x, 3);
    type(g, 'THESE DOORS ARE HAVING THEIR CLAWS DONE', x / 2, y * 0.36, x * 0.9, y * 0.2, { font: 'bold 100px Arial', color: '#f6ecd8' });
    type(g, 'THE WAY IN IS ON THE SOUTH SIDE, UNDER THE BIG ROOF', x / 2, y * 0.66, x * 0.86, y * 0.14, { font: 'bold 100px Arial', color: '#e8c078' });
  }), D, 0, 0, 10, 3.1, 0.08);
  yield 'suncoast east';
}

// ---- the dome

function* cupola(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const D = W.dome;
  const F = frame(D.x, D.z);
  const B: Block = { x0: D.x - D.a, x1: D.x + D.a, z0: D.z - D.c, z1: D.z + D.c };
  footprintColliders(b, ringOf(B), H.main - 2, D.block);
  for (const q of [0, 1, 2, 3]) { const s = face(B, q); wall(lit, s.F, -s.a, 0, s.a, 0, H.main - 2, D.block, WHITE); box(lit, s.F, -s.a - 0.4, s.a + 0.4, D.block - 0.75, D.block - 0.35, 0, 0.4, TAUPE); box(lit, s.F, -s.a - 0.65, s.a + 0.65, D.block - 0.35, D.block, 0, 0.65, CREAM); }
  w.plain.flat(ringOf(B), D.block - 0.02, true, 0xddd7cb);
  const t = Math.tan(Math.PI / 8);
  const [r, foot, eave] = [D.r, D.block, D.eave];
  const rows = dome(r + 0.15, eave + 0.7, D.rise, 7);
  solid(b, F, -r, r, -r, r, foot, eave + 3, true);
  for (let q = 0; q < 8; q++) {
    const S = F.at(0, 0, (q / 8) * Math.PI * 2);
    const a = r * t;
    wall(lit, S, -a, r, a, r, foot, eave, WHITE);
    box(lit, S, -a - 0.2, a + 0.2, foot, foot + 1, r - 0.2, r + 0.3, STONE, false);
    hangCell(k.art, square(k, q % 2), S, 0, foot + 2.4, 1.9, 2.9, r + 0.05);
    for (const y of [foot + 2.15, foot + 5.3]) box(lit, S, -1.2, 1.2, y, y + 0.25, r, r + 0.24, TAUPE);
    const [x, z] = S.g(-a, r);
    lit.post(x, z, 0.42, foot + 1, eave - 0.6, TAUPE, 8, 0.36); lit.post(x, z, 0.55, eave - 0.6, eave - 0.2, CREAM, 8);
    for (const [y, h, o, c] of [[eave - 0.3, 0.45, 0.35, TAUPE], [eave + 0.15, 0.55, 0.7, CREAM]] as const) box(lit, S, -(r + o) * t, (r + o) * t, y, y + h, r - 0.4, r + o, c);
    // ribs along its eight edges, a line of light on each
    for (let i = 1; i < rows.length; i++) { const at = ([d, y]: P2, e: number): P3 => S.p(-(d + e) * t, y + e * 0.4, d + e); w.plain.bar(at(rows[i - 1], 0.04), at(rows[i], 0.04), 0.3, TAUPE); k.lamp.bar(at(rows[i - 1], 0.22), at(rows[i], 0.22), 0.07, 0xffeec4); }
    // on every second side a small arch stands out of it
    if (q % 2) continue;
    const y = eave + 0.7;
    const head = (u: number): number => y + 2.5 + Math.sqrt(Math.max(0, 1.6 * 1.6 - u * u));
    const cuts = [-1.55, -1.3, -0.8, 0, 0.8, 1.3, 1.55];
    bowed(lit, S, -1.6, 1.6, [{ u: 0, w: 2, spring: y + 2.3, rise: 1 }], (u) => Math.max(y + 2.6, head(u)), r + 0.3, 2.6, CREAM, TAUPE, cuts, y);
    edging(lit, S, -1.6, 1.6, (u) => Math.max(y + 2.6, head(u)), r + 0.3, 0.3, 0.16, TAUPE, cuts);
    hangCell(k.art, once(k, 'niche', 64, 226, bubbles), S, 0, y, 2, 3.3, r - 0.5);
  }
  crown(w, F, 8, rows, RED);
  const y = eave + 0.7 + D.rise;
  for (const [r0, y0, y1, r1, c] of [[1.3, -0.2, 0.3, 1.2, TAUPE], [0.8, 0.3, 1.2, 0.8, CREAM], [1.1, 1.2, 1.5, 1, TAUPE], [0.9, 1.5, 2.2, 0.25, 0x5f6a64], [0.12, 2.2, D.top - y, 0.03, 0x5f6a64]] as const) w.plain.post(F.x, F.z, r0, y + y0, y + y1, c, 10, r1);
  yield 'suncoast dome';
}

// ---- the roof over the drive

function* porch(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const [x0, x1, z0, z1] = [-10655.1, -10625.2, DOOR.z, -5939.2];
  const F = frame((x0 + x1) / 2, z1);
  const a = (x1 - x0) / 2;
  const deep = z1 - z0;
  const top = (u: number): number => H.porch + (H.ridge - H.porch) * (1 - Math.abs(u) / a);
  const bows: Bow[] = [{ u: 0, w: 10.6, spring: 5.5, rise: 5.2 }, { u: -10.2, w: 5.8, spring: 5.5, rise: 2.9 }, { u: 10.2, w: 5.8, spring: 5.5, rise: 2.9 }];
  bowed(lit, F, -a, a, bows, top, 0, 1.4, WHITE, CREAM, [0]);
  for (const q of bows) { const r = q.w / 2; edging(lit, F, q.u - r, q.u + r, (u) => q.spring + q.rise * Math.sqrt(Math.max(0, 1 - ((u - q.u) / r) ** 2)) + 0.5, 0, 0.5, 0.28, TAUPE, [-0.98, -0.9, -0.74, -0.5, -0.2, 0.2, 0.5, 0.74, 0.9, 0.98].map((t) => q.u + t * r)); }
  // its piers: a block of stone, a panel, a cap; the front ones carry lanterns
  const pier = (P: Frame, hu: number, hv: number, lamps: readonly number[]): void => {
    box(lit, P, -hu - 0.14, hu + 0.14, 0, 1.4, -hv - 0.14, hv + 0.14, STONE, false); box(lit, P, -hu, hu, 1.4, 5, -hv, hv, WHITE, false);
    for (let q = 0; q < 4; q++) { const S = P.turn(0, 0, q); const [m, v] = q % 2 ? [hv, hu] : [hu, hv]; box(lit, S, -m + 0.4, m - 0.4, 1.8, 4.6, v, v + 0.06, STONE, false); }
    box(lit, P, -hu - 0.3, hu + 0.3, 5, 5.55, -hv - 0.3, hv + 0.3, TAUPE);
    for (const q of lamps) lantern(k, P.turn(0, 0, q), 0, 2.5, q % 2 ? hu : hv, 1.1);
    solid(b, P, -hu - 0.14, hu + 0.14, -hv - 0.14, hv + 0.14, 0, 5.5, true);
  };
  for (const u of [-14, -6.3, 6.3, 14]) pier(F.at(u, -0.7, 0), Math.abs(u) > 10 ? 0.95 : 0.98, 1, [0]);
  for (const s of [-1, 1]) {
    for (const v of [-13.4, -25.4, -36.2]) pier(F.at(s * 14, v, 0), 0.8, 0.85, v < -30 ? [] : [s > 0 ? 3 : 1]);
    // the long beam on each side, small arches along it, boards for the lanes, the edge of the roof
    const S = F.at(s * a, -deep / 2, (s * Math.PI) / 2);
    const half = deep / 2;
    box(lit, S, -half, half, 7, H.porch, -1.6, 0, WHITE); box(lit, S, -half, half, 7, 7.3, -1.7, 0.16, TAUPE); belt(k, corbels(k), S, -half + 0.4, half - 0.4, 8.2, 0.9, 0.05, 7);
    for (const v of [-13.4, -25.4]) { const Q = F.at(s * 14, v, 0); box(lit, Q, -0.8, 0.8, 5.5, 7, -0.85, 0.85, WHITE, false); }
    solid(b, S, -half, half, -1.6, 0.1, 7, H.porch, true);
    for (const [v, t] of [[-6.8, 'VALET'], [-19.4, 'THRU TRAFFIC'], [-31, 'FRONT DESK']] as const) board(k, F.at(s * a, v, (s * Math.PI) / 2), t, 0, 7.35, 0.18, 4.4, 0.75);
    const [lo, hi] = [H.porch - 0.1, H.ridge + 0.45];
    slope(w.roof, F, s > 0 ? [[a + 0.9, lo, 0.4], [a + 0.9, lo, -deep - 4.4]] : [[-a - 0.9, lo, -deep - 4.4], [-a - 0.9, lo, 0.4]], s > 0 ? [[0, hi, 0.4], [0, hi, -deep - 4.4]] : [[0, hi, -deep - 4.4], [0, hi, 0.4]], TILE);
    const [i, j] = s > 0 ? [0, a + 0.9] : [-a - 0.9, 0];
    rake(lit, F, i, [top(i) - 0.15, top(i) + 0.55], j, [top(j) - 0.15, top(j) + 0.55], 0.6, 0.7, TAUPE);
    // boards under the roof, a rafter every two and a half metres
    const [e, g] = s > 0 ? [0, a - 0.2] : [-a + 0.2, 0];
    const under = (u: number): number => top(u) - 0.35;
    sheetOf(w.plain, F, [e, under(e), -deep], [g, under(g), -deep], [g, under(g), -1.4], [e, under(e), -1.4], 0x7a6656);
    for (let v = -3; v > -deep; v -= 2.4) rake(w.plain, F, e, [under(e) - 0.5, under(e)], g, [under(g) - 0.5, under(g)], v, 0.34, UMBER);
  }
  box(w.plain, F, -0.3, 0.3, H.ridge - 1.1, H.ridge - 0.4, -deep, -1.4, UMBER);
  solid(b, F, -a, a, -deep, 0, 11.4, H.ridge, true);
  // three lamps like bells of milk glass down its middle
  for (const v of [-9, -19.4, -30]) { const [x, z] = F.g(0, v); k.metal.post(x, z, 0.05, 9.6, H.ridge - 1, IRON, 5); k.lamp.post(x, z, 0.95, 8.4, 9.6, 0xffe6b4, 12, 0.5); k.metal.post(x, z, 1, 8.3, 8.42, IRON, 12); }
  yield 'suncoast porch';
  // ---- the wall with the doors: the way in under a flat bow of wood and glass, a window on each side of it, planters, the desk for the keys
  const D = frame(DOOR.x, DOOR.z);
  wall(lit, D, -13.1, 0, 12.9, 0, 0, H.ceiling + 0.1, CREAM);
  box(lit, D, -13.1, 12.9, 0, 1.2, 0, 0.16, STONE, false);
  hangCell(k.art, once(k, 'doors', 260, 140, (g, x, y, dark) => {
    fill(g, dark ? '#f2bc6c' : '#5c5850', 0, 0, x, y);
    if (dark) for (let i = 0; i < 16; i++) fill(g, ['#fff0cc', '#3fb0b0', '#ffd070', '#ff8a5a'][i % 4], ((i + 0.3) / 16) * x, y * (0.3 + ((i * 7) % 5) * 0.07), x * 0.02, y * 0.08);
    for (let i = 0; i <= 6; i++) fill(g, '#3c3029', (x * i) / 6 - 5, 0, 10, y);
    for (const q of [0, 0.2, 0.965]) fill(g, '#3c3029', 0, y * q, x, 7);
    for (let i = 0; i < 6; i++) fill(g, '#d8b878', ((i + (i % 2 ? 0.14 : 0.82)) * x) / 6, y * 0.46, 5, y * 0.22);
  }), D, 0, 0.02, DOOR.half * 2 + 0.3, DOOR.h + 0.1, 0.08);
  for (const s of [-1, 1]) {
    box(lit, D, s * 3.9 - 0.5, s * 3.9 + 0.5, 0, 5.2, 0, 0.6, STONE, false); lantern(k, D, s * 3.9, 2.3, 0.6, 0.9);
    for (const [i, u] of [7.2, 10.6].entries()) { const h: Hole = { u: s * u - 0.1, w: 2.6, y0: 1.2, y1: 5, arch: true }; hangCell(k.art, arched(k, i), D, h.u, h.y0, h.w, h.y1 - h.y0, 0.05); surround(lit, D, h, 0.36, 0, 0.26, TAUPE, 0.3); }
    const [x, z] = D.g(s * 5.6, 1.5);
    w.plain.post(x, z, 0.5, 0, 0.9, STONE, 10, 0.66); w.plain.post(x, z, 0.62, 0.86, 0.92, 0x3a2a1c, 10); b.collider(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0, 1, true);
  }
  box(lit, D, -4.6, 4.6, 3.45, 5.3, 0, 0.7, WHITE); box(lit, D, -4.8, 4.8, 5.3, 5.7, 0, 0.9, TAUPE);
  lettering(k, D, 'SUNCOAST', 0, 4.42, 0.72, 6.4, 1.05, 0.14);
  const M = D.at(-9, 3.4, 0);
  box(k.plain, M, -1.2, 1.2, 0, 1.06, -0.35, 0.35, NAVY); box(k.plain, M, -1.3, 1.3, 1.06, 1.14, -0.45, 0.45, CREAM); solid(b, M, -1.3, 1.3, -0.45, 0.45, 0, 1.14, true);
  board(k, M, 'VALET', 0, 0.35, 0.37, 1.7, 0.42, '#1b2d4c');
  for (const u of [7.4, 10.6]) {
    box(k.plain, D, u - 1, u + 1, 0.38, 0.48, 0.7, 1.25, 0x7a5a42);
    for (const q of [-0.8, 0.8]) box(k.plain, D, u + q - 0.1, u + q + 0.1, 0, 0.38, 0.75, 1.2, IRON, false);
    solid(b, D, u - 1, u + 1, 0.7, 1.25, 0, 0.48);
    const [x, z] = D.g(u, 1);
    b.seat({ kind: 'bench', x, y: 0, z, h: 0.48, yaw: D.yaw, furniture: true, reach: 1.5 });
  }
  const who = (u: number, v: number, yaw: number) => ({ x: D.g(u, v)[0], y: 0, z: D.g(u, v)[1], yaw: D.yaw + yaw, pose: 'talk' as const });
  standers(b, 'suncoast-door', [who(-8.6, 2.6, 0), who(-9.6, 4.8, Math.PI), who(5.2, 5, 1.2), who(6.2, 5.6, -1.9)]);
  for (const [u, v] of [[0, 7], [-8, 18], [8, 18]] as const) b.light(0xffc98a, 9, 24, ...D.p(u, 5.4, v), 0);
  yield* w.lay({ up: { glow: 0xffae34, night: 0.52, y: 0, reach: 15 }, night: 0.3 });
  // ---- its floor: stamped stone in two shades, a paler walk along the doors
  const ring = (u0: number, u1: number, v0: number, v1: number): P2[] => [D.g(u0, v0), D.g(u1, v0), D.g(u1, v1), D.g(u0, v1)];
  deck(b, ring(-15, 14.8, 0, 9.4), 0.024, '#cbbfae', '#a99b88', 1.5);
  deck(b, ring(-15, 14.8, 9.4, 36.8), 0.012, '#6f5f55', '#5c4e46', 1.1);
  yield 'suncoast doors';
}

// ---- the cinema and the garages

function* cinema(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const ring = near(W.cinema, O);
  footprintColliders(b, ring, 0, H.cinema);
  for (const { F, l } of sides(ring)) {
    const a = l / 2;
    wall(lit, F, -a, 0, a, 0, 0, H.cinema, WHITE);
    if (l < 0.6) continue;
    box(lit, F, -a, a, 0, 1.3, 0, 0.2, STONE, false);
    box(lit, F, -a, a, 9.6, 10, 0, 0.26, TAUPE); box(lit, F, -a, a, H.cinema - 0.7, H.cinema - 0.3, -0.3, 0.4, TAUPE); box(lit, F, -a, a, H.cinema - 0.3, H.cinema + 0.1, -0.3, 0.65, CREAM);
    if (l < 5) continue;
    belt(k, motifs(k), F, -a, a, 11.2, 1.1, 0.04);
    const n = Math.max(1, Math.round(l / 9));
    for (let i = 0; i <= n; i++) { const u = -a + (i * l) / n; box(lit, F, Math.max(-a, u - 0.55), Math.min(a, u + 0.55), 1.3, 9.6, 0, 0.26, CREAM, false); }
  }
  // (its name over the low passage on the south side and on the north)
  for (const F of [frame(-10756.6, -5970), frame(-10756.6, -6084.4, Math.PI)]) { box(lit, F, -8.4, 8.4, F.yaw ? 5.6 : 9.7, F.yaw ? 9.2 : 13, 0, 0.3, CREAM); lettering(k, F, 'CINEMAS', 0, F.yaw ? 7.4 : 11.4, 0.32, 13, 1.9); }
  w.plain.flat(ring, H.cinema - 0.6, true, 0xddd7cb);
  plantRoom(w.plain, ring, H.cinema - 0.6, 16, 7);
  yield 'suncoast cinema';
}

/** A garage: bays of open arches with parked cars behind them, floor by floor, cars on its roof, a square tower with a hat at two corners. */
function* garage(w: Works, ringW: readonly P2[], high: number, floors: number, towers: readonly P2[], out: (x: number, z: number) => boolean): Generator<string> {
  const { b, k, lit } = w;
  const ring = near(ringW, O);
  footprintColliders(b, ring, 0, high);
  const h = (high - 1) / floors;
  // (two bays with noses of parked cars over the parapet: roof, windscreen, hood, headlamps)
  const bays = [0, 1].map((v) => once(k, `bay${v}`, 160, 74, (g, x, y, dark) => {
    const s = g.createLinearGradient(0, 0, 0, y);
    s.addColorStop(0, dark ? '#c9a46a' : '#4e4a45'); s.addColorStop(0.5, dark ? '#7a6242' : '#33302d'); s.addColorStop(1, '#1f1d1b');
    g.fillStyle = s; g.fillRect(0, 0, x, y);
    for (let j = 0; j < 2; j++) fill(g, dark ? '#fff0cc' : '#8f8a7e', x * (0.2 + j * 0.5), y * 0.12, x * 0.12, 3);
    for (let j = 0; j < 3; j++) {
      if ((j + v) % 3 === 2) continue;
      const [c, p, q, r] = [x * (0.18 + j * 0.32), y * 0.44, y * 0.68, x * 0.13];
      g.fillStyle = ['#7d2c28', '#a9adb2', '#33435a', '#d6d2c8', '#2a2b2d'][(j * 2 + v * 3) % 5];
      g.beginPath(); g.moveTo(c - r * 0.7, p + 4); g.quadraticCurveTo(c, p - 4, c + r * 0.7, p + 4); g.lineTo(c + r * 0.92, q); g.quadraticCurveTo(c + r * 1.12, q + 2, c + r * 1.12, y); g.lineTo(c - r * 1.12, y); g.quadraticCurveTo(c - r * 1.12, q + 2, c - r * 0.92, q); g.closePath(); g.fill();
      g.fillStyle = dark ? '#3a3226' : '#1c2228';
      g.beginPath(); g.moveTo(c - r * 0.6, p + 7); g.quadraticCurveTo(c, p, c + r * 0.6, p + 7); g.lineTo(c + r * 0.8, q - 1); g.lineTo(c - r * 0.8, q - 1); g.closePath(); g.fill();
      for (const s of [-1, 1]) fill(g, '#e8e2d0', c + s * r * 0.84 - r * 0.17, q + y * 0.1, r * 0.34, y * 0.055);
      fill(g, '#141414', c - r * 0.5, q + y * 0.12, r, y * 0.05);
    }
  }));
  for (const { F, l } of sides(ring)) {
    const a = l / 2;
    const n = Math.max(1, Math.round(l / 9));
    const step = l / n;
    const seen = l > 6;
    for (let r = 0; r < floors; r++) {
      const y = r * h;
      if (seen) for (let j = 0; j < n; j++) hangCell(k.art, bays[(j + r) % 2], F, -a + (j + 0.5) * step, y + 1, step, h - 1, 0.02);
      box(lit, F, -a, a, y, y + 1.1, -0.2, 0.36, WHITE);
      if (seen && r === floors - 1) { const bows: Bow[] = Array.from({ length: n }, (_, j) => ({ u: -a + (j + 0.5) * step, w: step - 1.1, spring: y + h * 0.62, rise: h * 0.2 })); bowed(lit, F, -a, a, bows, y + h, 0.36, 0.3, WHITE, CREAM, [], y + 1.1); }
    }
    if (seen) for (let j = 0; j <= n; j++) box(lit, F, Math.max(-a, -a + j * step - 0.55), Math.min(a, -a + j * step + 0.55), 0, high - h - 0.9, 0.02, 0.3, WHITE, false);
    box(lit, F, -a, a, high - 1, high - 0.3, -0.3, 0.4, WHITE); box(lit, F, -a, a, high - 0.3, high, -0.3, 0.6, TAUPE);
  }
  w.plain.flat(ring, high - 1, true, 0xa9a49b);
  // cars on the roof: rows with white lines
  const cars = new Faces();
  const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
  const [x0, x1, z0, z1] = [Math.min(...xs) + 5, Math.max(...xs) - 5, Math.min(...zs) + 6, Math.max(...zs) - 6];
  const rows = Math.max(1, Math.floor((z1 - z0) / 17));
  for (let r = 0; r <= rows; r++) for (let i = 0; x0 + i * 2.8 < x1; i++) {
    const [x, z] = [x0 + i * 2.8, z0 + (r * (z1 - z0)) / rows];
    if (!inside(x, z, ring) || !inside(x + 1.6, z, ring) || out(x + O.x, z + O.z)) continue;
    cars.flat([[x - 1.45, z - 2.6], [x - 1.35, z - 2.6], [x - 1.35, z + 2.6], [x - 1.45, z + 2.6]], high - 0.98, true, 0xd8d4c8);
    if ((i * 7 + r * 5) % 11 > 2) continue;
    const C = new Frame(x, z, r % 2 ? 0 : Math.PI);
    const c = [0x8d2f2a, 0xc9ccd0, 0x34455a, 0xe4e2dc, 0x2b2c2e, 0x9a8a6a][(i * 5 + r) % 6];
    const y = high - 1;
    box(cars, C, -0.88, 0.88, y + 0.22, y + 0.88, -2.15, 2.15, c, false); box(cars, C, -0.76, 0.76, y + 0.88, y + 1.38, -1.35, 0.95, shade(c, 0.45), false); box(cars, C, -0.72, 0.72, y + 1.38, y + 1.44, -1.15, 0.7, c, false);
  }
  cars.mesh(b, forecourt(b), false);
  for (const [x, z] of towers) { const S = frame(x, z); box(lit, S, -4.2, 4.2, 0, high + 3, -4.2, 4.2, WHITE, false); box(lit, S, -4.4, 4.4, 0, 1.4, -4.4, 4.4, STONE, false); hip(w, S, -4.2, 4.2, -4.2, 4.2, high + 3.8, 2.4, { over: 0.8, tile: TILE, trim: TAUPE, lamp: WARM }); solid(b, S, -4.4, 4.4, -4.4, 4.4, 0, high + 3.8, true); }
  yield 'suncoast garage';
}

// ---- the road sign

function* sign(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const S = W.sign;
  const F = frame(S.x, S.z, yawOf(S.out));
  const [a, d] = [S.half, S.deep];
  // two legs with a flat bow between them, a shelf, the screen on all four sides, the head with the name
  bowed(lit, F, -a, a, [{ u: 0, w: 7.4, spring: 1.6, rise: 2.7 }], S.foot - 0.5, d, d * 2, WHITE, CREAM);
  for (const s of [-1, 1]) { const X = F.turn(0, 0, s > 0 ? 0 : 2); edging(lit, X, -3.7, 3.7, (u) => 1.6 + 2.7 * Math.sqrt(Math.max(0, 1 - (u / 3.7) ** 2)) + 0.45, d, 0.45, 0.2, STONE, [-3.6, -3.2, -2.4, -1.2, 0, 1.2, 2.4, 3.2, 3.6]); box(lit, X, -0.5, 0.5, 4, S.foot - 0.5, d, d + 0.34, STONE); }
  for (const s of [-1, 1]) { box(lit, F, s * (a - 0.55) - 0.6, s * (a - 0.55) + 0.6, 0, S.foot - 0.5, -d - 0.16, d + 0.16, STONE, false); solid(b, F, s > 0 ? 3.7 : -a, s > 0 ? a : -3.7, -d - 0.16, d + 0.16, 0, S.foot, true); }
  box(lit, F, -a - 0.4, a + 0.4, S.foot - 0.5, S.foot, -d - 0.4, d + 0.4, STONE);
  box(w.plain, F, -a, a, S.foot, S.screen, -d, d, 0x10141c, false); box(lit, F, -a - 0.1, a + 0.1, S.screen, S.top, -d - 0.1, d + 0.1, CREAM);
  solid(b, F, -a - 0.4, a + 0.4, -d - 0.4, d + 0.4, S.foot - 0.5, S.top, true);
  const screen = k.art.cell(320, 300, (g, x, y, dark) => {
    const s = g.createLinearGradient(0, 0, x, y); s.addColorStop(0, dark ? '#0f2f6a' : '#173a70'); s.addColorStop(1, dark ? '#0a1a3c' : '#12264a'); g.fillStyle = s; g.fillRect(0, 0, x, y);
    g.fillStyle = 'rgba(80,140,220,0.22)'; g.beginPath(); g.moveTo(x * 0.55, 0); g.lineTo(x, y * 0.42); g.lineTo(x, 0); g.closePath(); g.fill();
    const line = (t: string, at: number, size: number, c: string): void => type(g, t, x / 2, y * at, x * 0.88, y * size, { font: 'bold 100px Arial', color: c });
    line('THE FLOOR IS NEW', 0.16, 0.085, '#ffffff'); line('THE NAPS ARE OLD', 0.27, 0.085, '#ffffff');
    line('PIE', 0.47, 0.19, '#ffd36a'); line('UNTIL MIDNIGHT', 0.63, 0.085, '#8fd8e8'); line('SLOTS  •  TABLES  •  STOOLS', 0.77, 0.07, '#ffffff'); line('CATS PLAY FREE. THEY NEVER PAY ANYWAY.', 0.9, 0.05, '#b8c8e0');
  });
  const strip = k.art.cell(60, 240, (g, x, y, dark) => { fill(g, dark ? '#0d2550' : '#152f5c', 0, 0, x, y); for (let i = 0; i < 4; i++) type(g, ['SLOTS', 'PIE', 'STOOLS', 'NAPS'][i], x / 2, y * (0.14 + i * 0.24), x * 0.8, y * 0.08, { font: 'bold 100px Arial', color: i % 2 ? '#ffd36a' : '#ffffff' }); });
  for (const q of [0, 1, 2, 3]) {
    const X = F.turn(0, 0, q);
    const [m, v] = q % 2 ? [d, a] : [a, d];
    hangCell(k.art, q % 2 ? strip : screen, X, 0, S.foot + 0.05, m * 2 - 0.1, S.screen - S.foot - 0.1, v + 0.05);
    if (!(q % 2)) lettering(k, X, 'SUNCOAST', 0, (S.screen + S.top) / 2, d + 0.12, 11.4, 2.4, 0.3);
  }
  yield* w.lay({ up: { glow: 0xffd9a0, night: 0.5, y: 0, reach: 40 }, night: 0.3 });
  yield 'suncoast sign';
}

// ---- behind the hotel: the pool, and the yard with the machines

function* yard(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const Y = W.yard;
  const run = (p: P2, q: P2, y: number): void => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const F = frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]));
    box(lit, F, -l / 2, l / 2, 0, y, -0.18, 0.18, WHITE); box(lit, F, -l / 2, l / 2, y, y + 0.2, -0.3, 0.3, TAUPE);
    const n = Math.max(1, Math.round(l / 8));
    for (let j = 0; j <= n; j++) box(lit, F, -l / 2 + (j * l) / n - 0.35, -l / 2 + (j * l) / n + 0.35, 0, y + 0.45, -0.35, 0.35, CREAM);
    solid(b, F, -l / 2, l / 2, -0.25, 0.25, 0, y + 0.2, true);
  };
  // the wall round it, open on the east side by the hotel
  run([Y.x0, Y.z1 - 0.4], [Y.x0, Y.z0], 2.2); run([Y.x0, Y.z0], [Y.x1, Y.z0], 2.2); run([Y.x1, Y.z0], [Y.x1, Y.z1 - 5.2], 2.2);
  deck(b, near([[Y.x0, Y.z0], [Y.x1, Y.z0], [Y.x1, Y.z1 + 1], [Y.x0, Y.z1 + 1]], O), 0.03, '#d6cab6', '#bcae98', 1.6, UNDER_WATER);
  pool(b, 'Suncoast pool', [near(Y.pool, O)], { rim: 0xe2d8c6 });
  yield 'suncoast pool';
  // ---- the round pavilion: six columns, a ring, a cage of iron like half a ball
  const R = frame(Y.rotunda.x, Y.rotunda.z);
  const r = Y.rotunda.r;
  for (let i = 0; i < 6; i++) { const t = ((i + 0.5) / 6) * Math.PI * 2; const [x, z] = R.g(Math.sin(t) * r, Math.cos(t) * r); lit.post(x, z, 0.3, 0, 3.4, CREAM, 10, 0.25); b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 3.4, true); }
  lit.post(R.x, R.z, r + 0.5, 3.4, 4, WHITE, 18); lit.post(R.x, R.z, r + 0.75, 4, 4.25, TAUPE, 18);
  for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; for (let j = 0; j < 4; j++) { const p = (q: number): [number, number, number] => { const e = (q / 4) * (Math.PI / 2); return [R.x + Math.sin(t) * Math.cos(e) * (r - 0.2), 4.2 + Math.sin(e) * 2.4, R.z + Math.cos(t) * Math.cos(e) * (r - 0.2)]; }; k.metal.bar(p(j), p(j + 1), 0.08, 0x5a4c40); } }
  solid(b, R, -r - 0.4, r + 0.4, -r - 0.4, r + 0.4, 3.4, 5.6, true);
  // ---- the bar under a roof of clay
  const B = frame(Y.bar.x, Y.bar.z, -Math.PI / 2);
  const [a, c] = [Y.bar.w / 2, Y.bar.d / 2];
  for (const u of [-a + 0.3, a - 0.3]) for (const v of [-c + 0.3, c - 0.2]) { const [x, z] = B.g(u, v); lit.post(x, z, 0.24, 0, 2.9, CREAM, 10); b.collider(x - 0.24, x + 0.24, z - 0.24, z + 0.24, 0, 2.9, true); }
  box(lit, B, -a, a, 2.5, 2.9, c - 0.4, c, WHITE); box(lit, B, -a + 0.4, a - 0.4, 0, 2.9, -c, -c + 0.4, WHITE, false); solid(b, B, -a + 0.4, a - 0.4, -c, -c + 0.4, 0, 2.9, true);
  { const X = new Frame(...B.g(0, -c), B.yaw + Math.PI); box(lit, X, -a + 0.4, a - 0.4, 0, 0.9, 0, 0.12, TAUPE, false); board(k, X, 'THE POOL\nHOT DOGS  •  LEMONADE  •  TOWELS', 0, 1.15, 0.05, 4.6, 1.15, '#1b2d4c'); for (const s of [-1, 1]) lantern(k, X, s * 3.4, 1.35, 0.1); }
  hip(w, B, -a, a, -c, c, 3.4, 1.5, { over: 0.7, tile: TILE, trim: TAUPE, lamp: WARM });
  hangCell(k.art, k.art.cell(280, 74, (g, x, y, dark) => { fill(g, dark ? '#f0b45c' : '#a88c68', 0, 0, x, y); for (let i = 0; i < 48; i++) fill(g, ['#2a5a8a', '#2f8a86', '#f0e4c8', '#e2803a', '#c8502a'][(i * 7) % 5], 6 + (i % 24) * 11.2, 9 + Math.floor(i / 24) * 25, 5, 16); for (const s of [25, 50]) fill(g, '#5a3c20', 0, s, x, 4); fill(g, '#3a2818', 0, y * 0.82, x, y * 0.18); }), B, 0, 1, Y.bar.w - 1.4, 1.45, -c + 0.44);
  box(w.plain, B, -a + 0.8, a - 0.8, 0, 1.05, 0.4, 0.9, STONE, false); box(k.plain, B, -a + 0.6, a - 0.6, 1.05, 1.13, 0.3, 1.3, CREAM); solid(b, B, -a + 0.6, a - 0.6, 0.3, 1.3, 0, 1.13, true);
  for (let i = 0; i < 6; i++) { const [x, z] = B.g(-a + 1.5 + i * ((Y.bar.w - 3) / 5), 1.9); k.metal.post(x, z, 0.05, 0, 0.72, IRON, 6); k.plain.post(x, z, 0.21, 0.72, 0.8, 0x2f6f86, 10); b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: B.yaw + Math.PI, furniture: true, reach: 1.4 }); }
  standers(b, 'suncoast-pool-bar', [{ x: B.g(-1.6, -0.6)[0], y: 0, z: B.g(-1.6, -0.6)[1], yaw: B.yaw, pose: 'talk' }]);
  const [t0, t1] = [B.g(-a + 1.2, 2.6), B.g(a - 1.2, 2.6)];
  b.shopSpots.push({ kind: 'bar', catalog: 'coast-pool', position: b.toWorld(t0[0], 0, t0[1]), end: b.toWorld(t1[0], 0, t1[1]), radius: 1.8, label: 'Pool Bar (Suncoast)', hint: 'a frozen lemonade, a hot dog, a towel' });
  const beds: [number, number, number, boolean?][] = [];
  for (let i = 0; i < 9; i++) beds.push([-10717 + i * 4.4, -6091.4, 0, i % 3 === 1]);
  for (let i = 0; i < 4; i++) beds.push([-10716 + i * 9, -6108.2, Math.PI, i % 2 === 0]);
  loungers(w, beds.map(([x, z, yaw, s]) => [x - O.x, z - O.z, yaw, s] as const), 0x2f6f86, 0xd8583c);
  sitters(b, (s) => s.kind === 'lounger' || s.kind === 'stool', (i) => i % 6 === 1);
  // ---- the machines: a yard behind walls, a house, four cooling towers with their fans
  const P = W.plant;
  const Q: Block = P;
  footprintColliders(b, ringOf({ ...P, x1: P.x0 + 20 }), 0, P.h);
  for (const q of [0, 1, 2, 3]) { const s = face(Q, q); wall(lit, s.F, -s.a, 0, s.a, 0, 0, P.h, WHITE); wall(w.plain, s.F.turn(0, -0.3, 2), -s.a, 0, s.a, 0, 0, P.h, LIME); box(lit, s.F, -s.a, s.a, 0, 1.3, 0, 0.2, STONE, false); box(lit, s.F, -s.a, s.a, P.h - 0.4, P.h, -0.35, 0.35, TAUPE); solid(b, s.F, -s.a, s.a, -0.3, 0.2, 0, P.h, true); }
  w.plain.flat(ringOf({ ...P, x1: P.x0 + 20 }), P.h - 0.1, true, 0xddd7cb);
  w.plain.flat(ringOf({ ...P, x0: P.x0 + 20 }), 0.05, true, 0x9a958c);
  for (let i = 0; i < 4; i++) { const C = frame(P.x0 + 27, P.z0 + 4 + i * 6.6); box(w.plain, C, -3, 3, 0, 5.6, -2.8, 2.8, 0xa9adad, false); w.plain.post(C.x, C.z, 2.2, 5.6, 6.6, 0x8d9293, 14); w.plain.post(C.x, C.z, 1.9, 6.6, 6.62, 0x2c2f30, 14); }
  yield* w.lay({ up: { glow: 0xffb544, night: 0.4, y: 0, reach: 8 }, night: 0.26 });
  yield 'suncoast yard';
}

// ---- drives, beds, trees

function* grounds(w: Works, blocked: Blocked): Generator<string> {
  const { b } = w;
  for (const d of W.drives) driveway(b, near(d.line, O), d.wide);
  const around = (r0: number, r1: number, a: number, e: number): P2[] => { const at = (r: number, q: number): P2 => [DRUM.x + Math.sin((q * Math.PI) / 180) * r, DRUM.z + Math.cos((q * Math.PI) / 180) * r]; const n = 12; return [...Array.from({ length: n + 1 }, (_, i) => at(r1, a + ((e - a) * i) / n)), ...Array.from({ length: n + 1 }, (_, i) => at(r0, e + ((a - e) * i) / n))]; };
  gravel(b, [
    // round the drum, along the east side, before the two pavilions, the strips along the private road, the corner with the sign
    around(13.2, 21, -48, 116), [[-10561, -5999], [-10550, -5999], [-10550, -6014.6], [-10561, -6011]],
    [[-10554, -6034], [-10548.6, -6034], [-10548.6, -6078], [-10554, -6078]],
    [[-10605, -5942.6], [-10560, -5942.6], [-10558, -5939.6], [-10560, -5937.6], [-10602, -5937.6]], [[-10678, -5937.6], [-10675, -5942.6], [-10720, -5942.6], [-10720, -5937.6]],
    [[-10783, -5937.8], [-10783, -5943], [-10724, -5943], [-10724, -5937.8]],
    [[-10411, -5836], [-10402, -5838], [-10389, -5836], [-10383, -5828], [-10384, -5818], [-10391, -5806], [-10400, -5811], [-10412, -5820]],
  ], O);
  // the walks: along the pavilions and round the corner to the east side
  const strip = (x0: number, x1: number, z0: number, z1: number): void => deck(b, near([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], O), 0.02, '#cbbfae', '#a99b88', 1.5);
  strip(-10696.6, -10655, -5970.9, -5964.6); strip(-10625.2, -10588.6, -5971.1, -5964.6); strip(-10573, -10550.4, -6032, -6016.8); strip(-10550.4, -10546, -6078, -5999);
  strip(-10711, -10696.6, -5959.4, -5955.4);
  // low white walls in bows round the sign's bed
  const F = frame(W.sign.x, W.sign.z, yawOf(W.sign.out));
  for (const [r, h] of [[9.4, 0.5], [11.6, 0.35]] as const) for (let i = 0; i < 10; i++) { const t = (((i + 0.5) / 10) * 150 - 75) * (Math.PI / 180); const S = F.at(Math.sin(t) * r, Math.cos(t) * r * 0.72, t); const l = r * 0.135; box(w.plain, S, -l, l, 0, h, -0.16, 0.16, WHITE); box(w.plain, S, -l, l, h, h + 0.09, -0.22, 0.22, STONE); }
  for (const [i, [x, z, r]] of ([[-10571, -5965, 0.8], [-10560.6, -5976, 0.7], [-10558.8, -5984, 0.9], [-10600, -5940.4, 0.7], [-10580, -5940, 0.8], [-10700, -5940.2, 0.8], [-10390, -5815, 0.9]] as const).entries()) { boulder(w.plain, x - O.x, z - O.z, r, i * 1.3, [0xb79a78, 0xa98c6c, 0xc2a784][i % 3]); b.collider(x - O.x - r * 0.7, x - O.x + r * 0.7, z - O.z - r * 0.6, z - O.z + r * 0.6, 0, r * 0.7, true); }
  for (const s of [-1, 1]) for (const v of [2.2, 4.4]) vase(w.plain, ...frame(DOOR.x, -5939.2).g(s * (15.6 + v * 0.4), -v * 3), 1, STONE, 0);
  yield* w.lay({ night: 0.26 });
  // ---- what is planted
  const rows: number[] = [];
  const add = (kind: number, x: number, z: number, h: number): void => { rows.push(kind, x, z, h); };
  const ring = (kind: number, r: number, from: number, to: number, n: number, h: number, wild = 0): void => { for (let i = 0; i < n; i++) { const q = ((from + ((to - from) * i) / Math.max(1, n - 1)) * Math.PI) / 180; const d = r + (wild ? ((i * 7) % 5) * wild : 0); add(kind, DRUM.x + Math.sin(q) * d, DRUM.z + Math.cos(q) * d, h + (i % 3) * h * 0.08); } };
  ring(HEDGE, 14.6, -46, 114, 13, 0); ring(SHRUB, 16.4, -44, 112, 15, 0.6, 0.7); ring(LEAF, 18.2, -30, 100, 5, 4.4); ring(FAN, 17, -12, 84, 3, 6.4);
  for (const q of [-42, -38, 104, 109]) ring(CYPRESS, 15, q, q, 1, 5.6);
  for (let i = 0; i < 7; i++) add(LEAF, -10600.6 + i * 6.4, -5940.2, 4.6 + (i % 3) * 0.5);
  for (let i = 0; i < 7; i++) add(LEAF, -10680 - i * 6.2, -5940.2, 4.6 + (i % 3) * 0.5);
  for (let i = 0; i < 8; i++) add(LEAF, -10780 + i * 7.4, -5940.6, 4.8 + (i % 3) * 0.4);
  for (let i = 0; i < 10; i++) { if (i < 8) add(SHRUB, -10602 + i * 5.2, -5941.4 + (i % 2) * 2.6, 0.6); if (i < 8) add(SHRUB, -10680 - i * 5.2, -5941.4 + (i % 2) * 2.6, 0.6); }
  for (let i = 0; i < 7; i++) add(CYPRESS, -10550.4, -6035 - i * 3.1, 4.6 + (i % 2) * 0.5);
  for (let i = 0; i < 8; i++) add(HEDGE, -10550, -6057 - i * 2.8, 0.5);
  for (const [x, z] of [[-10556, -6003], [-10553, -6010]] as const) add(FAN, x, z, 6.2);
  // round the sign: date palms, fan palms, low fans
  for (const [x, z, h] of [[-10408, -5829, 8.4], [-10389.6, -5829.4, 9], [-10386.4, -5814.6, 7.8]] as const) add(DATE, x, z, h);
  for (const [x, z, h] of [[-10404, -5834, 5.4], [-10385.6, -5822, 6.2], [-10392, -5834, 5.6], [-10407, -5817, 6.6]] as const) add(FAN, x, z, h);
  for (let i = 0; i < 16; i++) { const q = i * 2.4; const d = 7.6 + (i % 4) * 1.5; add(SHRUB, W.sign.x + Math.cos(q) * d, W.sign.z + Math.sin(q) * d * 0.8, 0.7 + (i % 3) * 0.14); }
  // the pool: date palms along the hotel and by the water, a hedge of trees before the golf course
  for (const [x, z, h] of [[-10716, -6087.4, 9], [-10704, -6087.2, 9.6], [-10692, -6087.2, 9.2], [-10680, -6087.4, 9.6], [-10672.4, -6104.6, 8.6]] as const) add(DATE, x, z, h);
  for (let i = 0; i < 13; i++) add(LEAF, -10730.6 + i * 6.3, -6108.8, 4 + (i % 4) * 0.4);
  for (let i = 0; i < 10; i++) add(SHRUB, -10728 + i * 7.6, -6083.6, 0.7);
  const Y = W.yard;
  yield* plant(b, rows.flatMap((_, i) => {
    if (i % 4) return [];
    const [x, z] = [rows[i + 1], rows[i + 2]];
    const wet = inside(x, z, Y.pool) || Y.pool.some(([p, q]) => Math.hypot(p - x, q - z) < 1.2);
    const bar = Math.abs(x - Y.bar.x) < 5 && Math.abs(z - Y.bar.z) < 7;
    const foot = Math.hypot(x - W.sign.x, z - W.sign.z) < 7;
    return wet || bar || foot ? [] : rows.slice(i, i + 4);
  }), O, blocked);
  yield 'suncoast grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* hotel(w);
  yield* house(w);
  for (const p of W.pavilions) pavilion(w, p);
  yield 'suncoast pavilions';
  for (const t of W.towers) tower(w, t);
  drum(w);
  yield 'suncoast towers';
  yield* w.lay({ up: { glow: 0xffae34, night: 0.6, y: 0, reach: 17 }, night: 0.3 });
  yield* cupola(w);
  yield* w.lay({ up: { glow: 0xffb544, night: 0.62, y: H.main, reach: 14 }, night: 0.34 });
  yield* west(w);
  yield* eastSide(w);
  yield* porch(w);
  yield* cinema(w);
  yield* garage(w, W.westGarage, H.westGarage, 4, [[-10794.6, -5946], [-10881, -5948]], () => false);
  yield* garage(w, W.southGarage, H.southGarage, 3, [[-10675, -5913.6]], () => false);
  yield* w.lay({ up: { glow: 0xffbe64, night: 0.4, y: 0, reach: 12 }, night: 0.26 });
  yield* sign(w);
  yield* yard(w);
  yield* grounds(w, blocked);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 240000, geometryMB: 11, canvasMB: 22 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
