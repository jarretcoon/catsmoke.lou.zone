// Sam's Town on Boulder Highway, from photographs and the aerial: a hotel of nine floors, tan with brown pilasters and a heavy brown cornice, square round a park under a hipped
// roof of teal glass. Before it a western town: the roof over the drive with its red boards and globes, the Bingo Parlor's four false fronts, a white-columned house, the depot
// with three gables on its tower and a red caboose on a piece of track; on the northwest side another street of old fronts under one porch. The sign by the highway is a scroll of
// red and gold on two square posts, bulbs all round it. Against the casino's south side the cinema. Outlines, heights and what stands where: samsTownPlan.ts; the door and
// the rooms: realMap/samsTownFacts.ts. The photographs are in the notes, never here.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/samsTownFacts.ts';
import { BLOCK_FONT, ROMAN_FONT, SLAB_FONT, words } from '../../districts/boneyardKit.ts';
import { flagpole, pierced, raised, sash, shade, surround } from '../../districts/civicKit.ts';
import { Frame, arc, box, bulbs, fence, grown, hangCell, plate, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { paint } from '../../districts/heroLinqKit.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import { picture } from '../../districts/heroParisKit.ts';
import { PAVED_Y, forecourt } from '../../districts/hallKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Ctx, Paint } from '../../districts/placeKit.ts';
import { FAN, HEDGE, LEAF, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { COLORS, KIND_SHARE, STALL_W_M } from '../../districts/s2LotCarSelect.ts';
import type { LotCar } from '../../districts/s2LotCarSelect.ts';
import { plantLotCars } from '../../districts/s2LotCars.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { SAMSTOWN as W } from './samsTownPlan.ts';
import { beam, boulder, chance, counter, gableWall, lean, rocker, saddle } from './timberKit.ts';
import { Works, archPane, cornice, deck, loungers, near, once, plantRoom, pool, sides, smooth, yawOf } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';
import '../../world/samsTownCatalogs';

const O = W.origin;
const X = (x: number): number => x - O.x;
const Z = (z: number): number => z - O.z;
/** The front: u from the middle of its doors, v out of it, toward the highway. */
const D = new Frame(X(W.front.x), Z(W.front.z), yawOf(W.front.out));
const d = (u0: number, u1: number, v0: number, v1: number): P2[] => [D.g(u0, v0), D.g(u1, v0), D.g(u1, v1), D.g(u0, v1)];
const plan = (r: readonly P2[]): P2[] => near(r, O);
const H = W.hotel;
/** The middle of the hotel's front. */
const MID = (H.u0 + H.u1) / 2;
const [TAN, WARM, BROWN, DARK, PALE, SLATE] = [0xcbab8b, 0xd3b890, 0x7d4a34, 0x5c3a2a, 0xe6dcc8, 0x4b4d50];
const [RED, GOLD, IRON, TIMBER] = [0xa8241f, 0xc9982e, 0x26241f, 0x6a4630];
const TEAL = '#3d6f73';
const RUSTIC = "'Rockwell Extra Bold', Rockwell, Georgia, serif";

// ---- paint

/** Two floors of a room's window in one frame of teal bars, a panel between them. */
const strip = (k: Kit, i: number) => once(k, `strip${i % 6}`, 62, 150, (g, w, h, dark) => {
  fill(g, TEAL, 0, 0, w, h);
  for (let f = 0; f < 2; f++) {
    const [y, a] = [(f * h) / 2 + 3, h / 2 - 7];
    const lit = dark && (i * 2 + f) % 6 === 1;
    const s = g.createLinearGradient(0, y, 0, y + a);
    s.addColorStop(0, lit ? '#ffd998' : dark ? '#1b2430' : '#8296a0');
    s.addColorStop(1, lit ? '#d99b4e' : dark ? '#10151c' : '#35444c');
    g.fillStyle = s;
    g.fillRect(4, y, w - 8, a);
    fill(g, lit ? 'rgba(255,244,216,0.7)' : dark ? 'rgba(96,92,84,0.35)' : 'rgba(222,212,190,0.75)', 4, y, (w - 8) * (0.2 + ((i + f) % 3) * 0.12), a);
    fill(g, TEAL, w / 2 - 1.5, y, 3, a);
    fill(g, TEAL, 4, y + a * 0.3, w - 8, 3);
  }
});
const crown = (k: Kit, i: number) => once(k, `crown${i % 3}`, 62, 122, archPane({ frame: TEAL, cols: 2, rows: 3, fan: 4, day: ['#8296a0', '#35444c'], lit: i % 3 === 1 ? ['#ffd998', '#d99b4e'] : ['#1b2430', '#10151c'] }));
/** A window of an old house: `i` picks whether somebody is in. */
const old = (k: Kit, i: number, frame: string, cols = 2, rows = 2) => once(k, `old${frame}${cols}${rows}${i % 3}`, 56, 84, sash(frame, cols, rows, i % 3 === 1 ? { mid: 0.5, blind: 0.3 } : { mid: 0.5, lit: '#1c1f26', pane: '#6b7a80', blind: i % 3 ? 0.45 : 0.15 }));
const oldArch = (k: Kit, i: number, frame: string) => once(k, `oldarch${frame}${i % 2}`, 60, 104, archPane({ frame, cols: 2, rows: 3, fan: 4, day: ['#74858c', '#2c363c'], lit: i % 2 ? ['#ffdc9c', '#d8944a'] : ['#20242c', '#12151a'] }));
/** Boards nailed over a front with a note on them: the way in is somewhere else. */
const note = (k: Kit, id: string, lines: readonly string[]) => once(k, id, 220, 120, (g, w, h) => {
  fill(g, '#d9c69c', 0, 0, w, h);
  g.strokeStyle = '#6a3a1e'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
  lines.forEach((t, i) => type(g, t, w / 2, h * ((i + 0.62) / (lines.length + 0.25)), w * 0.84, (h / (lines.length + 0.6)) * (i ? 0.5 : 0.78), { color: i ? '#3a2414' : '#8a1f18', font: RUSTIC }));
});
/** Crossed white timbers in a gable, dark boards behind; cut out in its shape. */
const tracery: Paint = (g, w, h, dark) => {
  g.beginPath(); g.moveTo(0, h); g.lineTo(w / 2, 0); g.lineTo(w, h); g.closePath(); g.clip();
  fill(g, dark ? '#1a2028' : '#4a5558', 0, 0, w, h);
  g.strokeStyle = '#eee8da'; g.lineWidth = 7;
  g.beginPath();
  g.moveTo(2, h - 3); g.lineTo(w - 2, h - 3);
  g.moveTo(4, h); g.lineTo(w / 2, 4); g.lineTo(w - 4, h);
  g.moveTo(w / 2, 0); g.lineTo(w / 2, h);
  g.stroke();
  g.lineWidth = 5;
  g.beginPath();
  g.arc(w / 2, h * 0.62, h * 0.17, 0, 7);
  for (const s of [-1, 1]) { g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 + s * w * 0.1, h * 0.72, w / 2 + s * w * 0.27, h * 0.56); g.moveTo(w / 2 + s * w * 0.25, h); g.lineTo(w / 2 + s * w * 0.25, h * 0.52); }
  g.stroke();
};
/** The five doors under the roof: oak, bevelled glass with a horseshoe in it. */
const doors: Paint = (g, w, h, dark) => {
  fill(g, '#4c1f16', 0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const [x, a] = [5 + (i * (w - 6)) / 4, (w - 6) / 4 - 5];
    fill(g, '#6e3222', x, 5, a, h - 8);
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, dark ? '#ffd897' : '#7c8a8c'); s.addColorStop(1, dark ? '#d08a42' : '#2c3436'); g.fillStyle = s;
    g.fillRect(x + a * 0.14, 14, a * 0.72, h * 0.66);
    g.strokeStyle = dark ? '#fff2cc' : '#c8b27a'; g.lineWidth = 4; g.beginPath(); g.arc(x + a / 2, h * 0.34, a * 0.2, Math.PI * 0.86, Math.PI * 2.14); g.stroke();
    fill(g, '#d8ac48', i % 2 ? x + a * 0.05 : x + a * 0.9, h * 0.46, 4, h * 0.14);
    fill(g, '#54241a', x + a * 0.14, h * 0.78, a * 0.72, h * 0.14);
  }
};
/** A red board with a gold line, bulbs on it after dark. */
const plaque = (k: Kit, id: string, lines: readonly string[], w = 260, h = 96) => once(k, id, w, h, (g, x, y, dark) => {
  const cut = (m: number): void => { const r = 13; g.beginPath(); g.moveTo(m + r, m); g.lineTo(x - m - r, m); g.arc(x - m, m, r, Math.PI, Math.PI / 2, true); g.lineTo(x - m, y - m - r); g.arc(x - m, y - m, r, -Math.PI / 2, Math.PI, true); g.lineTo(m + r, y - m); g.arc(m, y - m, r, 0, -Math.PI / 2, true); g.lineTo(m, m + r); g.arc(m, m, r, Math.PI / 2, 0, true); g.closePath(); };
  g.fillStyle = '#5c1210'; cut(0); g.fill();
  g.fillStyle = dark ? '#8f1c18' : '#7a1a18'; cut(5); g.fill();
  g.strokeStyle = dark ? '#ffd67a' : '#d8b05a'; g.lineWidth = 2.5; cut(8); g.stroke();
  lines.forEach((t, i) => type(g, t, x / 2, (y * (i + 0.62)) / (lines.length + 0.24), x * 0.78, (y / (lines.length + 0.5)) * 0.74, { color: dark ? '#fff0c8' : '#f4e8cc', font: "Georgia, 'Times New Roman', serif" }));
});

// ---- the hotel

/** A cornice of brown and dark, brackets under it. */
function brow(f: Faces, F: Frame, a: number, c: number, y: number, v = 0, ends = 1): void {
  cornice(f, F, a, c, y - 2.05, [[0.35, 0.3, BROWN], [0.75, 0.16, DARK], [0.4, 0.75, BROWN], [0.3, 1.05, 0x8c5640], [0.25, 1.25, PALE]], v, ends);
  const n = Math.max(2, Math.round((c - a) / 1.95));
  for (let i = 0; i <= n; i++) { const u = a + 0.3 + ((c - a - 0.6) * i) / n; box(f, F, u - 0.16, u + 0.16, y - 1.68, y - 0.95, v, v + 0.62, BROWN); }
}
/** Two floors' windows three times over each other in a column, a keystone over each. */
function column(w: Works, F: Frame, u: number, seed: number, v = 0): void {
  for (let i = 0; i < 3; i++) {
    const y = 7.4 + i * 5.7;
    hangCell(w.k.art, strip(w.k, seed * 5 + i * 3), F, u, y + 0.55, 1.95, 4.5, v + 0.05);
    box(w.plain, F, u - 1.15, u + 1.15, y + 5.06, y + 5.2, v, v + 0.14, PALE, false);
    box(w.plain, F, u - 0.2, u + 0.2, y + 4.98, y + 5.34, v, v + 0.22, PALE, false);
    box(w.plain, F, u - 1.1, u + 1.1, y + 0.42, y + 0.55, v, v + 0.16, PALE, false);
  }
}
/** The ninth floor's arched window under its brown hood. */
function arched(w: Works, F: Frame, u: number, seed: number, wide = 1.95, v = 0): void {
  const top = 28.5;
  hangCell(w.k.art, crown(w.k, seed), F, u, top - wide * 1.95, wide, wide * 1.95, v + 0.05);
  surround(w.plain, F, { u, w: wide, y0: top - wide / 2 - 0.5, y1: top, arch: true }, 0.34, v, 0.2, BROWN);
  box(w.plain, F, u - 0.16, u + 0.16, top + 0.02, top + 0.5, v, v + 0.3, PALE, false);
}
const stave = (f: Faces, F: Frame, u: number, y0: number, wide = 0.8, v = 0): void => { box(f, F, u - wide / 2, u + wide / 2, y0, 28.95, v, v + 0.3, BROWN, false); box(f, F, u - wide / 2 - 0.12, u + wide / 2 + 0.12, 24.1, 24.8, v, v + 0.42, DARK); box(f, F, u - wide / 2 - 0.12, u + wide / 2 + 0.12, y0, y0 + 0.6, v, v + 0.4, DARK, false); };
/** The bands of brown along a side, over every second floor. */
const courses = (f: Faces, F: Frame, a: number, c: number): void => { for (const y of [13.1, 18.8, 24.5]) box(f, F, a, c, y - 0.2, y + 0.22, 0, 0.13, BROWN, false); };

/** One of the long sides: `n` columns of windows, a pilaster at every second, the middle pair under a parapet of its own. */
function flank(w: Works, F: Frame, half: number, foot: number, n: number, seed: number): void {
  const { lit, plain } = w;
  const s = 3.9;
  wall(lit, F, -half, 0, half, 0, foot, H.eave - 1.8, TAN);
  courses(plain, F, -half, half);
  for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * s; column(w, F, u, i + seed); arched(w, F, u, i * 2 + seed); if (i % 2 === 0) disc(plain, F, u + s / 2, 28, 0.42, 0.16, PALE); }
  for (let i = 0; i <= n; i += 2) stave(plain, F, (i - n / 2) * s, foot);
  for (const q of [-1, 1]) stave(plain, F, q * (half - 0.55), foot, 1.1);
  brow(plain, F, -half, half, H.eave);
  // the parapet over the middle pair
  box(plain, F, -4.4, 4.4, H.eave, H.eave + 1.5, -0.7, 0.55, TAN);
  cornice(plain, F, -4.4, 4.4, H.eave + 1.5, [[0.3, 0.35, BROWN], [0.4, 0.6, DARK], [0.25, 0.85, PALE]], 0.55);
  box(plain, F, -4.8, 4.8, H.eave + 1.5, H.eave + 2.45, -0.8, 0.5, BROWN);
  for (const q of [-1, 1]) for (let i = 0; i < 5; i++) box(plain, F, q * (5.2 + i * 0.7) - 0.07, q * (5.2 + i * 0.7) + 0.07, H.eave, H.eave + 1, 0, 0.14, BROWN, false);
  for (const q of [-1, 1]) box(plain, F, Math.min(q * 4.6, q * 8.4), Math.max(q * 4.6, q * 8.4), H.eave + 1, H.eave + 1.16, -0.05, 0.2, BROWN);
}
function disc(f: Faces, F: Frame, u: number, y: number, r: number, v: number, c: number): void { plate(f, F, arc(u, y, r, r, 0, Math.PI * 2, 14).slice(0, -1), v, c, 0.2, BROWN, false); }

/** The side to the highway: blank panels, pairs of windows, and in its middle two windows as high as the house under a gable with the name. */
function face(w: Works, F: Frame, half: number): void {
  const { b, k, lit, plain } = w;
  wall(lit, F, -half, 0, half, 0, 8, H.eave - 1.8, TAN);
  courses(plain, F, -half, half);
  brow(plain, F, -half, half, H.eave);
  for (const s of [-1, 1]) {
    for (const [i, u] of [9.4, 13].entries()) { column(w, F, s * u, i + s + 2); arched(w, F, s * u, i + 1 + s); }
    for (const [i, u] of [29.6, 33.2].entries()) { column(w, F, s * u, i + s + 5); arched(w, F, s * u, i + s + 3); }
    for (const [i, u] of [17.9, 21.3, 24.7].entries()) arched(w, F, s * u, i + s + 4, 1.5);
    for (const u of [15.4, 27.2, 35.6]) stave(plain, F, s * u, 8);
    stave(plain, F, s * (half - 0.55), 8, 1.1);
  }
  // the middle
  const [m, v] = [6.6, 1.4];
  box(lit, F, -m, m, 8, 31, -0.2, v, TAN, false);
  const tall = once(k, 'tall', 90, 470, archPane({ frame: TEAL, cols: 3, rows: 15, fan: 5, day: ['#7d939c', '#2e3d45'], lit: ['#c99a5a', '#2a2622'] }));
  for (const u of [-2.55, 2.55]) {
    hangCell(k.art, tall, F, u, 8.2, 3.5, 18.6, v + 0.05);
    surround(plain, F, { u, w: 3.5, y0: 24.4, y1: 26.8, arch: true }, 0.45, v, 0.3, BROWN);
    box(plain, F, u - 0.25, u + 0.25, 26.8, 27.7, v, v + 0.45, PALE, false);
  }
  for (const [u, wide] of [[-5.6, 1.7], [0, 1.2], [5.6, 1.7]] as const) {
    const n = wide > 1.5 ? 3 : 2;
    for (let i = 0; i < n; i++) { const q = u - wide / 2 + ((i + 0.5) * wide) / n; box(plain, F, q - 0.2, q + 0.2, 8, 25.2, v, v + 0.34, [0x9c5a40, BROWN, 0x9c5a40][i], false); }
    box(plain, F, u - wide / 2 - 0.1, u + wide / 2 + 0.1, 25.2, 26, v, v + 0.5, PALE);
  }
  // white lace under the cornice, the cornice, the board and its curved gable
  for (let i = 0; i < 17; i++) { const u = -5.6 + i * 0.7; box(plain, F, u - 0.13, u + 0.13, 27.95, 28.75, v, v + 0.2, PALE, false); }
  box(plain, F, -6, 6, 28.7, 28.95, v, v + 0.26, PALE);
  brow(plain, F, -m, m, 31, v);
  box(lit, F, -m + 0.2, m - 0.2, 31, 35.2, -1.8, v, TAN, false);
  const curve = arc(0, 35.1, m + 0.5, 3, 0, Math.PI, 16);
  plate(lit, F, arc(0, 35.1, m - 0.2, 2.6, 0, Math.PI, 16), v, TAN, 3.2, DARK);
  for (let i = 1; i < curve.length; i++) {
    const [p, q] = [curve[i - 1], curve[i]];
    const low = (t: P2): P2 => [t[0] * 0.93, 35.1 + (t[1] - 35.1) * 0.8];
    const [r, t] = [low(p), low(q)];
    plate(plain, F, [r, p, q, t], v + 0.55, BROWN, 0.9, DARK);
  }
  for (const s of [-1, 1]) { box(plain, F, s * m - 0.7, s * m + 0.7, 34.5, 35.15, -1.9, v + 0.6, DARK); box(plain, F, s * (m - 0.5) - 0.45, s * (m - 0.5) + 0.45, 31, 34.5, v, v + 0.3, BROWN, false); }
  const name = k.art.cell(330, 120, (g, x, y, dark) => {
    fill(g, dark ? '#e8cfa0' : '#d9c3a0', 0, 0, x, y);
    g.strokeStyle = '#6a3a28'; g.lineWidth = 5; g.strokeRect(5, 5, x - 10, y - 10);
    type(g, 'SAM’S TOWN', x / 2, y * 0.42, x * 0.8, y * 0.4, { color: '#4a2418', font: RUSTIC });
    type(g, 'HOTEL & GAMBLING HALL', x / 2, y * 0.77, x * 0.8, y * 0.15, { color: '#4a2418', font: RUSTIC });
  });
  hangCell(k.art, name, F, 0, 31.7, 9.6, 3.5, v + 0.06);
  solid(b, F, -m, m, -1.8, v + 1, 8, 37);
}

function* hotel(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const v = (H.v0 + H.v1) / 2;
  const [side, half] = [(H.v1 - H.v0) / 2, (H.u1 - H.u0) / 2];
  face(w, D.at(MID, H.v1), half);
  yield 'sams town hotel front';
  flank(w, D.turn(H.u1, v, 1), side, 0, 18, 1);
  yield 'sams town hotel, southeast';
  flank(w, D.turn(H.u0, v, 3), side, 8, 18, 4);
  yield 'sams town hotel, northwest';
  flank(w, D.turn(MID, H.v0, 2), half, 0, 16, 2);
  yield 'sams town hotel, northeast';
  // the flat round the glass, a curb, machines
  const G = W.glass;
  const y = H.eave - 0.4;
  for (const r of [d(H.u0, H.u1, G.v1, H.v1), d(H.u0, H.u1, H.v0, G.v0), d(H.u0, G.u0, G.v0, G.v1), d(G.u1, H.u1, G.v0, G.v1)]) plain.flat(r, y, true, 0xb7ae9e);
  for (const r of [d(H.u0 + 3, G.u0 - 2, H.v0 + 6, H.v1 - 8), d(G.u1 + 2, H.u1 - 3, H.v0 + 6, H.v1 - 8)]) plantRoom(plain, r, y, 7, 61, () => true, D.yaw);
  for (const { F, l } of sides(d(G.u0, G.u1, G.v0, G.v1))) { wall(plain, F, -l / 2, 0, l / 2, 0, y, G.y0, WARM); box(plain, F, -l / 2 - 0.3, l / 2 + 0.3, G.y0 - 0.35, G.y0, -0.1, 0.3, BROWN); }
  yield* w.lay({ up: { glow: 0xfff0d8, night: 0.52, y: 7.6, reach: 24 }, night: 0.2 });
  // the glass: teal, hipped at both ends, bulbs along every edge
  const map = picture(b, 128, 128, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, '#4a939b'); s.addColorStop(1, '#2f747c'); g.fillStyle = s; g.fillRect(0, 0, 128, 128);
    for (const x of [0, 32, 64, 96]) fill(g, '#8fb9b8', x, 0, 3, 128);
    fill(g, '#7aa6a6', 0, 0, 128, 4); fill(g, 'rgba(120,170,172,0.7)', 0, 64, 128, 2);
  });
  map.repeat.set(1 / 5.2, 1 / 5.2);
  const f = new Faces();
  const c = (G.u0 + G.u1) / 2;
  const [A, B, C, E]: P3[] = [[G.u0, G.y0, G.v1], [G.u1, G.y0, G.v1], [G.u1, G.y0, G.v0], [G.u0, G.y0, G.v0]];
  const [S, N]: P3[] = [[c, G.y1, G.v1 - G.hip], [c, G.y1, G.v0 + G.hip]];
  const p = (q: P3): P3 => D.p(...q);
  const [wide, long, rise] = [G.u1 - G.u0, G.v1 - G.v0, G.y1 - G.y0];
  const [endUp, sideUp] = [Math.hypot(G.hip, rise), Math.hypot(wide / 2, rise)];
  for (const [q, r, t] of [[A, B, S], [C, E, N]]) f.fan([p(q), p(r), p(t)], [[0, 0], [wide, 0], [wide / 2, endUp]]);
  for (const [q, r, t, o] of [[B, C, N, S], [E, A, S, N]]) f.fan([p(q), p(r), p(t), p(o)], [[0, 0], [long, 0], [long - G.hip, sideUp], [G.hip, sideUp]]);
  f.mesh(b, paint(b, { map, roughness: 0.22, metalness: 0.35, emissive: 0xffe2b0 }, 0, 0.16, 1));
  for (const [q, r] of [[A, B], [B, C], [C, E], [E, A], [A, S], [B, S], [C, N], [E, N], [S, N]] as const) {
    const n = Math.round(Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]) / 2.1);
    k.plain.bar(p([q[0], q[1] + 0.08, q[2]]), p([r[0], r[1] + 0.08, r[2]]), 0.3, 0x56868a);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.lamp.box(...D.p(q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t + 0.34, q[2] + (r[2] - q[2]) * t), 0.17, 0.17, 0.17, 0, 0xffeec4, false); }
  }
  footprintColliders(b, d(H.u0, H.u1, H.v0, H.v1), 0, H.eave + 1);
  solid(b, D, G.u0 + 7, G.u1 - 7, G.v0 + 7, G.v1 - 7, H.eave, 36.5);
  solid(b, D, c - 9, c + 9, G.v0 + 14, G.v1 - 14, 36.5, 40);
  yield 'sams town glass';
}

// ---- the casino

/** A tan wall with a brown foot, a band and a cap, pilasters along a long one. */
function tanWall(w: Works, F: Frame, l: number, top: number, c = WARM): void {
  const h = l / 2;
  wall(w.lit, F, -h, 0, h, 0, 0, top, c);
  box(w.plain, F, -h, h, 0, 0.9, 0, 0.1, 0x8a6148, false);
  box(w.plain, F, -h, h, top * 0.62, top * 0.62 + 0.3, 0, 0.09, BROWN, false);
  box(w.plain, F, -h, h, top - 0.75, top - 0.4, 0, 0.2, 0xa47a54);
  box(w.plain, F, -h, h, top - 0.4, top + 0.05, -0.3, 0.38, 0xb58a60);
  const n = Math.floor(l / 7.4);
  for (let i = 1; i < n; i++) { const u = -h + (i * l) / n; box(w.plain, F, u - 0.35, u + 0.35, 0.9, top - 0.75, 0, 0.16, 0xb8926c, false); }
}

function* casino(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const ring = plan(W.casino);
  // which pieces of the outline are plain wall: not the old street, not the hotel's own side, not where the cinema stands against it, not the front from the depot to the Bingo Parlor
  const own = new Set([1, 5, 23, 24, 25, 26, 27, 41, 42, 43, 44, 45, 48, 50, 52, 53]);
  for (const [i, { F, l }] of sides(ring).entries()) if (!own.has(i)) tanWall(w, F, l, i >= 55 && i <= 60 ? W.block : W.top, i >= 55 && i <= 60 ? 0xdcc49a : WARM);
  footprintColliders(b, ring, 0, W.top + 0.2);
  yield 'sams town walls';
  // the roofs: the low one round the hotel, the block at the west corner, two rooms that stand higher
  const low: P2[] = [...ring.slice(0, 24), D.g(H.u0, H.v0), D.g(H.u0, H.v1), D.g(H.u1, H.v1), ...ring.slice(28)];
  plain.flat(low, W.top - 0.25, true, 0xbcb4a4);
  const higher = (r: readonly P2[], y: number, c: number, cap: number): void => {
    for (const { F, l } of sides(r)) { wall(plain, F, -l / 2, 0, l / 2, 0, W.top - 0.3, y, c); box(plain, F, -l / 2 - 0.1, l / 2 + 0.1, y - 0.35, y + 0.05, -0.25, 0.15, cap); }
    plain.flat(r, y - 0.2, true, 0xb0a48c);
    footprintColliders(b, r, W.top, y);
  };
  const block: P2[] = [D.g(-60.4, 3.1), ...[56, 57, 58, 59, 60, 61].map((i) => ring[i]), D.g(-121.6, 3.1)];
  higher([D.g(-45.4, -1.4), ring[55], ...block], W.block, 0xdcc49a, 0xa47a54);
  higher(d(-120, -62, -53, -37), 11, 0xc4ab86, BROWN);
  higher(plan([[10014, 232], [10040, 252], [10050, 248], [10051, 262], [10012, 264], [10002, 252]]), 12.4, WARM, 0xa47a54);
  const free = (x: number, z: number): boolean => { const [p, q] = [x - D.x, z - D.z]; const [cos, sin] = [Math.cos(D.yaw), Math.sin(D.yaw)]; const [u, v] = [p * cos - q * sin, p * sin + q * cos]; return !(u > H.u0 - 4 && u < H.u1 + 4 && v < H.v1 + 4) && !(u > -123 && u < -59 && v > -56 && v < -34) && !(u < -58 && v > -1) && !(u > 50 && v > -80 && v < -20 && u < 96) && !(u > 60 && v < -84); };
  plantRoom(plain, low, W.top - 0.2, 34, 19, free, D.yaw);
  yield 'sams town roofs';
  // the northwest entrance under the bridge: its doors are behind boards, the note says where to go
  const E = sides(ring)[1];
  wall(k.stone, E.F, -E.l / 2, 0, E.l / 2, 0, 0, W.top, 0x8a4c3e);
  for (let i = 0; i < 5; i++) { const u = -2.2 + i * 1.1; box(plain, E.F, u - 0.5, u + 0.5, 0.1, 3, 0, 0.1, [0x6a4630, 0x5c3c28, 0x74503a][i % 3], false); }
  for (const s of [-1, 1]) beam(plain, E.F, [-2.4 * s, 0.4, 0.16], [2.4 * s, 2.8, 0.16], 0.09, 0x4a3020, 5);
  hangCell(k.art, plaque(k, 'nwcasino', ['CASINO'], 260, 64), E.F, 0, 3.4, 4.4, 1.1, 0.2);
  hangCell(k.art, note(k, 'nwnote', ['ROUND THE CORNER', 'THE DOORS ARE ON THE', 'HIGHWAY SIDE  →']), E.F, 0, 1, 1.9, 1.05, 0.28);
}

// ---- old fronts

interface Old { on: 'boards' | 'stone' | 'plain'; c: number; trim: number; cap: 'flat' | 'step' | 'arch' | 'gable'; frame: string; rows: readonly (readonly [y: number, h: number, w: number, n: number])[]; arched?: boolean; from?: number }
/** A false front as they stood along a western street: a wall, corner boards, rows of windows, and its own idea of a top. */
function oldFront(w: Works, F: Frame, a: number, c: number, top: number, o: Old, seed: number): void {
  const { k, plain } = w;
  const f = o.on === 'plain' ? plain : k[o.on];
  const [m, half, from] = [(a + c) / 2, (c - a) / 2, o.from ?? 0];
  wall(f, F, a, 0, c, 0, from, top, o.c);
  for (const s of [a, c]) wall(f, F.turn(s, -0.25, s === c ? 1 : 3), -0.25, 0, 0.25, 0, from, top, o.c);
  const B = F.turn(m, -0.5, 2);
  wall(plain, B, -half, 0, half, 0, W.top - 0.4, top, 0x8d7c68);
  sheetOf(plain, F, [a, top, 0], [c, top, 0], [c, top, -0.5], [a, top, -0.5], o.trim);
  for (const u of [a, c - 0.26]) box(plain, F, u, u + 0.26, from, top, 0, 0.09, o.trim, false);
  const capAt = (p: number, q: number, y: number): void => { cornice(plain, F, p, q, y, [[0.16, 0.16, o.trim], [0.22, 0.36, shade(o.trim, 0.85)], [0.12, 0.5, o.trim]], 0, 0.2); };
  if (o.cap === 'flat' || o.cap === 'step') { capAt(a, c, top - 0.36); for (let i = 0; i < half * 2; i++) box(plain, F, a + 0.4 + i, a + 0.58 + i, top - 0.72, top - 0.36, 0, 0.26, o.trim, false); }
  if (o.cap === 'step') { box(f, F, m - half * 0.5, m + half * 0.5, top + 0.12, top + 1.1, -0.45, 0, o.c, false); capAt(m - half * 0.52, m + half * 0.52, top + 1); }
  if (o.cap === 'arch') { const r = arc(m, top + 0.1, half * 0.42, half * 0.42, 0, Math.PI, 12); capAt(a, c, top - 0.36); plate(f, F, r, 0, o.c, 0.4, o.trim); for (let i = 1; i < r.length; i++) k.plain.bar(F.p(r[i - 1][0], r[i - 1][1], 0.05), F.p(r[i][0], r[i][1], 0.05), 0.24, o.trim); }
  if (o.cap === 'gable') { gableWall(f, F, m, 0, half, top, top + half * 0.62, o.c); gableWall(f, B, 0, 0, half, top, top + half * 0.62, o.c); for (const s of [-1, 1]) beam(plain, F, [m + s * (half + 0.2), top - 0.1, -0.2], [m, top + half * 0.64, -0.2], 0.2, o.trim, 5); }
  for (const [j, [y, h, wd, n]] of o.rows.entries()) for (let i = 0; i < n; i++) {
    const u = a + ((i + 0.5) * (c - a)) / n;
    hangCell(k.art, o.arched ? oldArch(k, i + j + seed, o.frame) : old(k, i * 2 + j + seed, o.frame), F, u, y, wd, h, 0.05);
    box(plain, F, u - wd / 2 - 0.12, u + wd / 2 + 0.12, y - 0.14, y, 0, 0.2, o.trim, false);
    if (!o.arched) box(plain, F, u - wd / 2 - 0.12, u + wd / 2 + 0.12, y + h, y + h + 0.18, 0, 0.24, o.trim, false);
  }
}
/** A porch along a street: a roof that leans on posts with braces. */
function porch(w: Works, F: Frame, a: number, c: number, deep: number, y: number, o: { post: number; tile: number; n: number; under?: number }): void {
  const { b, k, plain } = w;
  lean(k, F, a, c, [deep, y], [0, y + 0.75], { tile: o.tile, trim: o.post, under: o.under ?? 0x7a5a40, thick: 0.18 });
  beam(plain, F, [a, y - 0.12, deep - 0.3], [c, y - 0.12, deep - 0.3], 0.13, o.post, 5);
  for (let i = 0; i <= o.n; i++) {
    const u = a + 0.3 + ((c - a - 0.6) * i) / o.n;
    box(plain, F, u - 0.11, u + 0.11, 0, y - 0.1, deep - 0.41, deep - 0.19, o.post, false);
    box(plain, F, u - 0.18, u + 0.18, 0, 0.3, deep - 0.48, deep - 0.12, o.post);
    for (const s of [-1, 1]) if ((i || s > 0) && (i < o.n || s < 0)) beam(plain, F, [u, y - 0.95, deep - 0.3], [u + s * 0.8, y - 0.15, deep - 0.3], 0.07, o.post, 5);
    solid(b, F, u - 0.14, u + 0.14, deep - 0.44, deep - 0.16, 0, y);
  }
  solid(b, F, a, c, 0, deep, y, y + 0.9);
}
/** A gallery with turned rails before the upper windows. */
function balcony(w: Works, F: Frame, a: number, c: number, y: number, col: number): void {
  const { b, plain } = w;
  box(plain, F, a, c, y - 0.2, y, 0, 1.15, col);
  for (const u of [a + 0.3, (a + c) / 2, c - 0.3]) beam(plain, F, [u, y - 0.9, 0], [u, y - 0.2, 0.9], 0.06, col, 4);
  box(plain, F, a, c, y + 0.86, y + 0.96, 1.05, 1.15, col);
  const n = Math.round((c - a) / 0.24);
  for (let i = 0; i <= n; i++) { const u = a + 0.03 + ((c - a - 0.06) * i) / n; box(plain, F, u - 0.025, u + 0.025, y, y + 0.88, 1.08, 1.13, col, false); }
  solid(b, F, a, c, 0, 1.15, y - 0.2, y + 0.9);
}
/** What stands on a covered walk: barrels, crates, a wheel, a trough. */
function goods(w: Works, F: Frame, u: number, v: number, kind: number): void {
  const { b, plain } = w;
  const [x, z] = F.g(u, v);
  if (kind === 0) { for (const [q, h] of [[0, 0.95], [0.75, 0.95]] as const) { const [p, r] = F.g(u + q, v); plain.post(p, r, 0.27, 0, h / 2, 0x7a5232, 10, 0.34); plain.post(p, r, 0.34, h / 2, h, 0x7a5232, 10, 0.27); for (const y of [0.2, 0.72]) plain.post(p, r, 0.335, y, y + 0.06, 0x3a3430, 10); } solid(b, F, u - 0.35, u + 1.1, v - 0.35, v + 0.35, 0, 0.95); }
  if (kind === 1) { for (const [q, y, s, t] of [[0, 0, 0.9, 0.1], [0.96, 0, 0.8, -0.1], [0.4, 0.9, 0.7, 0.3]] as const) { const G = F.at(u + q, v, t); box(plain, G, -s / 2, s / 2, y, y + s, -s / 2, s / 2, 0x9a7444); for (const e of [y + 0.06, y + s - 0.12]) box(plain, G, -s / 2 - 0.02, s / 2 + 0.02, e, e + 0.08, -s / 2 - 0.02, s / 2 + 0.02, 0x7a5630); } solid(b, F, u - 0.5, u + 1.4, v - 0.5, v + 0.5, 0, 0.95); }
  if (kind === 2) { const G = F.at(u, v - 0.1, 0); for (let i = 0; i < 14; i++) { const [p, q] = [(i / 14) * Math.PI * 2, ((i + 1) / 14) * Math.PI * 2]; plain.bar(G.p(Math.cos(p) * 0.75, 0.78 + Math.sin(p) * 0.75, 0), G.p(Math.cos(q) * 0.75, 0.78 + Math.sin(q) * 0.75, 0), 0.09, 0x5c3c28); if (i % 2 === 0) plain.bar(G.p(0, 0.78, 0), G.p(Math.cos(p) * 0.72, 0.78 + Math.sin(p) * 0.72, 0), 0.05, 0x6e4a30); } box(plain, G, -0.1, 0.1, 0.68, 0.88, -0.1, 0.14, 0x3a2a20); solid(b, F, u - 0.7, u + 0.7, v - 0.2, v + 0.1, 0, 1.4); }
  if (kind === 3) { box(plain, F, u - 1, u + 1, 0.2, 0.7, v - 0.32, v + 0.32, 0x6e4a30); box(plain, F, u - 0.92, u + 0.92, 0.66, 0.705, v - 0.25, v + 0.25, 0x3a5a5c, false); for (const s of [-0.7, 0.7]) box(plain, F, u + s - 0.12, u + s + 0.12, 0, 0.2, v - 0.3, v + 0.3, 0x5c3c28); solid(b, F, u - 1, u + 1, v - 0.32, v + 0.32, 0, 0.7); }
}
function bench(w: Works, F: Frame, u: number, v: number, c = 0x6e4a30): void {
  const G = F.at(u, v);
  for (const y of [0.44, 0.7, 0.86]) box(w.plain, G, -1, 1, y, y + (y < 0.5 ? 0.06 : 0.11), y < 0.5 ? -0.24 : -0.3, y < 0.5 ? 0.24 : -0.25, c);
  for (const s of [-0.9, 0.9]) { box(w.plain, G, s - 0.05, s + 0.05, 0, 0.96, -0.3, -0.22, IRON, false); box(w.plain, G, s - 0.05, s + 0.05, 0, 0.44, 0.14, 0.22, IRON, false); }
  for (const s of [-0.5, 0.5]) { const [x, z] = G.g(s, 0); w.b.seat({ kind: 'bench', x, y: 0, z, h: 0.5, yaw: G.yaw, furniture: true }); }
}

/** The Bingo Parlor beside the drive: four fronts over one porch, the name in white on its edge. */
function* bingo(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const { F, l } = sides(plan(W.casino))[53];
  const h = l / 2;
  const cuts = [-h, -h + 5.4, -h + 13, -h + 20.4, h];
  const fronts: readonly [number, Old][] = [
    [9.2, { on: 'boards', c: 0x6a4a3a, trim: 0x4a3428, cap: 'flat', frame: '#cbb48a', rows: [[5.6, 1.7, 1, 2]], from: 0 }],
    [10.6, { on: 'plain', c: 0xe2cb93, trim: 0xc9ac6c, cap: 'arch', frame: '#a8603a', rows: [[5.5, 2, 1.7, 2]] }],
    [10.9, { on: 'boards', c: 0x77736a, trim: 0x55524c, cap: 'flat', frame: '#c8a47a', rows: [[5.4, 2, 1.05, 3], [8, 1.4, 1, 2]] }],
    [10.7, { on: 'plain', c: 0x9c2440, trim: 0xe4dccc, cap: 'step', frame: '#e8d8ae', rows: [[5.1, 1.8, 1, 4], [7.7, 1.8, 1, 3]] }],
  ];
  for (const [i, [top, o]] of fronts.entries()) oldFront(w, F, cuts[i], cuts[i + 1], top, o, i * 2 + 1);
  balcony(w, F, cuts[3] + 2.4, cuts[4] - 2.4, 7.6, 0xe4dccc);
  hangCell(k.art, once(k, 'fan', 150, 76, (g, x, y) => { g.fillStyle = '#e6ddc8'; g.beginPath(); g.arc(x / 2, y, y - 2, Math.PI, 0); g.fill(); g.strokeStyle = '#5a3a28'; g.lineWidth = 4; g.stroke(); type(g, 'OLD TOWN HALL', x / 2, y * 0.62, x * 0.62, y * 0.2, { color: '#5a2a1c', font: RUSTIC }); type(g, '1979', x / 2, y * 0.86, x * 0.3, y * 0.18, { color: '#5a2a1c', font: RUSTIC }); }), F, (cuts[0] + cuts[1]) / 2, 7.55, 2.6, 1.3, 0.1);
  porch(w, F, -h, h, 3.5, 3.7, { post: 0xe6e0d0, tile: 0x5a3c2a, n: 7 });
  raised(k, F, words('BINGO PARLOR', SLAB_FONT, 15, 1.15, 0.1), 3, 4.5, 3.25, 0.16, 0xfff0d0, 0x8a7a60);
  box(plain, F, -5, 11, 3.86, 3.98, 3.1, 3.3, 0x4a3428);
  // on the walk under it: windows full of things, seats, a counter
  for (const [i, u] of [-12.4, -7.6, 8.6, 12.8].entries()) { hangCell(k.art, shopWindow(k, i), F, u, 0.75, 3, 1.9, 0.06); box(plain, F, u - 1.65, u + 1.65, 0.55, 0.75, 0, 0.22, 0x4a3428); }
  hangCell(k.art, note(k, 'bingonote', ['BINGO UPSTAIRS', '7 SESSIONS A DAY', 'NO CATS NEAR THE BALLS']), F, -2.9, 1.1, 1.9, 1.05, 0.1);
  rocker(w, F, -10, 1.2, 0.3); rocker(w, F, -5.2, 1.2, -0.3, 0x9c2440);
  goods(w, F, -14.2, 0.7, 0); goods(w, F, 5.6, 0.7, 1);
  counter(w, F, 1.6, 4, { front: 0x7a4a30, top: 0x3a2418, name: 'DAUBERS & DOGS', sub: 'BINGO SNACKS', bg: '#7a1a18', catalog: 'sam-bingo', label: 'Daubers & Dogs (Sam’s Town)', hint: 'a lucky dauber, a corn dog, coffee in a tin cup', y: 2.45, v: 0.45 });
  yield 'bingo parlor';
}
/** A shop window of the old street. */
const shopWindow = (k: Kit, i: number) => once(k, `store${i % 4}`, 150, 96, (g, w, h, dark) => {
  fill(g, '#4a2c1c', 0, 0, w, h);
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, dark ? '#ffd99a' : '#6e7c7c'); s.addColorStop(1, dark ? '#c8843c' : '#2c3432'); g.fillStyle = s; g.fillRect(6, 6, w - 12, h - 12);
  const ink = dark ? 'rgba(60,26,12,0.85)' : 'rgba(18,14,12,0.75)';
  for (let j = 0; j < 5; j++) {
    const x = 22 + j * ((w - 44) / 4);
    if (i % 4 === 0) { g.fillStyle = ['#8a4a2a', '#2a2018', '#c8a060', '#5a2a1a', '#e0d8c0'][j]; g.beginPath(); g.ellipse(x, h * 0.7, 14, 4, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, h * 0.63, 7, 7, 0, 0, 7); g.fill(); }
    if (i % 4 === 1) { g.fillStyle = ink; g.fillRect(x - 5, h * 0.42, 8, h * 0.32); g.fillRect(x - 5, h * 0.68, 15, 7); }
    if (i % 4 === 2) { g.fillStyle = ['#c83a2a', '#e8c04a', '#3a8a5a', '#d8d0c0', '#3a5aa0'][j]; g.beginPath(); g.arc(x, h * 0.66, 9, 0, 7); g.fill(); type(g, `${7 + j * 13}`, x, h * 0.66, 12, 9, { color: '#ffffff' }); }
    if (i % 4 === 3) { g.strokeStyle = '#c8a060'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, h * 0.55, 9, 12, 0, 0, 7); g.stroke(); g.fillStyle = ink; g.fillRect(x - 1, h * 0.2, 2, h * 0.24); }
  }
  fill(g, ink, 6, h * 0.8, w - 12, 5);
  fill(g, '#4a2c1c', w / 2 - 2, 6, 4, h - 12); fill(g, '#4a2c1c', 6, h * 0.24, w - 12, 3);
});

/** The house with the white columns between the drive and the depot. */
function* manor(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const { F, l } = sides(plan(W.casino))[50];
  const h = l / 2;
  const [cream, white, gold] = [0xdccb98, 0xe8e2d2, 0xcfae62];
  const top = 10.2;
  wall(lit, F, -h, 0, h, 0, 0, top - 1, cream);
  const B = F.turn(0, -0.5, 2);
  wall(plain, B, -h, 0, h, 0, W.top - 0.4, top + 0.4, 0xb8a880);
  // the lower floor white with stone at its corner, the gallery over it
  wall(lit, F, -h, 0.12, 2, 0.12, 0, 4.1, white);
  box(plain, F, -h, 2.2, 4.1, 4.4, 0, 1.6, white);
  for (let i = 0; i <= 52; i++) { const u = -h + 0.1 + (i * (2 + h)) / 52; box(plain, F, u - 0.035, u + 0.035, 4.4, 5.3, 1.44, 1.52, white, false); }
  box(plain, F, -h, 2.2, 5.3, 5.42, 1.38, 1.58, white);
  solid(b, F, -h, 2.2, 0, 1.6, 4.1, 5.4);
  for (let i = 0; i < 6; i++) { const [x, z] = F.g(-h + 0.5 + i * 3.1, 1.35); plain.post(x, z, 0.17, 0, 4.1, white, 10, 0.14); b.collider(x - 0.17, x + 0.17, z - 0.17, z + 0.17, 0, 4.1); }
  for (let i = 0; i < 6; i++) { const u = -h + 1.6 + i * 2.55; hangCell(k.art, oldArch(k, i, '#f0ead8'), F, u, 4.7, 1.35, 2.75, 0.06); surround(plain, F, { u, w: 1.35, y0: 5.8, y1: 7.45, arch: true }, 0.2, 0, 0.16, white); }
  for (let i = 0; i < 4; i++) { const u = -h + 2.8 + i * 3.8; hangCell(k.art, old(k, i * 2, '#5a2c1c', 1, 4), F, u, 0.9, 1.5, 2.2, 0.18); }
  // the right part comes forward under a pediment, four columns before it
  const [a, c] = [3.4, h];
  const m = (a + c) / 2;
  box(lit, F, a, c, 0, top, 0, 1.1, cream, false);
  for (const u of [a + 0.4, m - 1.7, m + 1.7, c - 0.4]) { box(plain, F, u - 0.36, u + 0.36, 0, 0.5, 1.1, 1.66, white); const [x, z] = F.g(u, 1.36); plain.post(x, z, 0.27, 0.5, 8.6, white, 12, 0.22); box(plain, F, u - 0.36, u + 0.36, 8.6, 9.1, 1.1, 1.66, gold); }
  for (const [j, y] of [1.1, 5.2].entries()) for (const [i, u] of [a + 2.2, m, c - 2.2].entries()) { hangCell(k.art, old(k, i + j, '#f0ead8', 2, 3), F, u, y, 1.4, 2.5, 1.16); box(plain, F, u - 0.9, u + 0.9, y + 2.5, y + 2.72, 1.1, 1.36, white); box(plain, F, u - 0.85, u + 0.85, y - 0.16, y, 1.1, 1.32, white); }
  solid(b, F, a, c, 0, 1.7, 0, top + 1);
  cornice(plain, F, -h, a, top - 1.1, [[0.3, 0.2, white], [0.35, 0.5, gold], [0.25, 0.75, white]], 0, 0);
  cornice(plain, F, a, c, top - 1.1, [[0.3, 0.3, white], [0.35, 0.7, gold], [0.25, 0.95, white]], 1.1);
  for (let i = 0; i < 26; i++) { const u = -h + 0.4 + i * 0.62; if (u < a - 0.4) box(plain, F, u - 0.1, u + 0.1, top - 1.1, top - 0.8, 0.1, 0.42, white, false); }
  box(plain, F, -h, a, top - 0.2, top + 0.4, -0.5, 0.1, cream);
  plate(lit, F, [[a - 0.6, top - 0.2], [c + 0.6, top - 0.2], [m, top + 2]], 1.5, gold, 2, 0xb8a880);
  for (const s of [-1, 1]) beam(plain, F, [m + s * (h - 3), top - 0.1, 1.7], [m, top + 2.1, 1.7], 0.2, white, 5);
  // somewhere to sit in its shade
  bench(w, F, -h + 7, 2.4); bench(w, F, -h + 11, 2.4);
  yield 'sams town manor';
}

// ---- the roof over the drive

function* cover(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const C = W.cover;
  const { u, v, y0, y1 } = C;
  // the wall with the doors: timber and stone, lamps, the name over it
  pierced(plain, D, -15.4, 15.4, 0, W.top + 0.1, [{ u: 0, w: DOOR.half * 2, y0: 0, y1: DOOR.h + 0.02 }], 0, 0x74402e, 0.35, 0x4a2c20);
  for (const s of [-1, 1]) {
    for (const [i, q] of [5.4, 9.6, 13.4].entries()) { hangCell(k.art, shopWindow(k, i + (s > 0 ? 1 : 0)), D, s * q, 1, 3, 1.95, 0.06); box(plain, D, s * q - 1.7, s * q + 1.7, 0.78, 1, 0, 0.25, 0x4a2c20); box(plain, D, s * q - 1.7, s * q + 1.7, 2.95, 3.15, 0, 0.25, 0x4a2c20); }
    for (const q of [3.35, 7.5, 11.6]) { box(plain, D, s * q - 0.32, s * q + 0.32, 0, 4.7, 0, 0.4, 0x8a5a40); box(plain, D, s * q - 0.42, s * q + 0.42, 0, 0.7, 0, 0.5, 0x5a5550); globe(k, D, s * q, 3.6, 0.62); }
    bench(w, D, s * 5.5, 1.25);
  }
  hangCell(k.art, k.art.cell(170, 104, doors), D, 0, 0.02, DOOR.half * 2 + 0.3, DOOR.h + 0.06, 0.08);
  box(plain, D, -3.2, 3.2, DOOR.h + 0.06, DOOR.h + 0.36, 0, 0.5, 0x5a3424);
  hangCell(k.art, plaque(k, 'over', ['SAM’S TOWN', 'HOTEL & GAMBLING HALL'], 300, 84), D, 0, 3.5, 4.8, 1.34, 0.2);
  yield 'sams town doors';
  // the roof: flat, three small domes of glass, a soffit of planks full of bulbs
  sheetOf(plain, D, [-u, y0, 0], [u, y0, 0], [u, y0, v], [-u, y0, v], 0x6a4a36);
  plain.flat(d(-u, u, 0, v), y1, true, 0x9aa0a2);
  for (const q of [-8, 0, 8]) k.lamp.box(...D.p(q, y1 + 0.3, 14), 2, 0.5, 2, D.yaw, 0xcfe0dc);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) k.glow.box(...D.p(-13 + i * 4.33, y0 - 0.05, 2.6 + j * 4.7), 0.34, 0.08, 0.34, D.yaw, 0xffdca0);
  for (let i = 0; i < 7; i++) box(plain, D, -13 + i * 4.33 - 1.9, -13 + i * 4.33 - 1.7, y0 - 0.22, y0, 0.3, v - 0.3, 0x4a3224);
  solid(b, D, -u, u, 0, v, y0, y1 + 0.2);
  // its piers, stone below and brick above
  for (const pu of [-13.6, 0, 13.6]) for (const pv of [9.4, 27.2]) {
    box(k.stone, D, pu - 0.75, pu + 0.75, 0, 1.4, pv - 0.75, pv + 0.75, 0xa08c74);
    box(k.stone, D, pu - 0.6, pu + 0.6, 1.4, y0, pv - 0.6, pv + 0.6, 0x8a4c3a, false);
    box(plain, D, pu - 0.85, pu + 0.85, 1.4, 1.55, pv - 0.85, pv + 0.85, 0x5a5048);
    box(plain, D, pu - 0.78, pu + 0.78, y0 - 0.5, y0, pv - 0.78, pv + 0.78, 0x4a3224);
    solid(b, D, pu - 0.75, pu + 0.75, pv - 0.75, pv + 0.75, 0, y0);
  }
  yield 'sams town roof over the drive';
  // round its edge a dark band with copper panels; over that red boards and copper roofs, two piers with globes in the middle
  for (const [F, half, n] of [[D.at(0, v), u, 7], [D.turn(u, v / 2, 1), v / 2, 6], [D.turn(-u, v / 2, 3), v / 2, 6]] as const) {
    box(plain, F, -half, half, y0 - 0.15, y1 + 1.7, -0.3, 0.12, SLATE);
    for (let i = 0; i < n; i++) {
      const p = -half + ((i + 0.5) * half * 2) / n;
      const q = half / n - 0.32;
      box(lit, F, p - q, p + q, y0 + 0.2, y1 + 0.95, 0.12, 0.2, i % 2 ? 0xb8652e : 0xa8562a, false);
      for (let j = 1; j < 6; j++) box(plain, F, p - q + (j * q) / 3 - 0.03, p - q + (j * q) / 3 + 0.03, y0 + 0.2, y1 + 0.95, 0.2, 0.25, 0x84431f, false);
    }
    for (let i = 0; i <= n; i++) { const p = -half + (i * half * 2) / n; box(plain, F, p - 0.24, p + 0.24, y0 - 0.15, y1 + 2, 0.1, 0.34, 0x38393c); }
    box(plain, F, -half, half, y1 + 1.35, y1 + 1.7, -0.35, 0.4, 0x6a6c6e);
    bulbs(k.lamp, F, [[-half, y0 - 0.02], [half, y0 - 0.02]], 0.26, 0.6, 0.06, 0xffdf9a);
    solid(b, F, -half, half, -0.35, 0.4, y0 - 0.1, y1 + 1.8);
  }
  const S = D.at(0, v);
  for (const s of [-1, 1]) {
    box(k.stone, S, s * 2.6 - 0.7, s * 2.6 + 0.7, y0 - 0.15, y1 + 3.4, -0.9, 0.5, 0x5a5b5e);
    box(plain, S, s * 2.6 - 0.85, s * 2.6 + 0.85, y1 + 3.4, y1 + 3.65, -1.05, 0.65, 0x77797a);
    k.metal.post(...S.g(s * 2.6, -0.2), 0.09, y1 + 3.65, y1 + 4.9, IRON, 8);
    for (const [q, r] of [[-0.55, 0], [0.55, 0], [0, 0.5], [0, -0.5]] as const) { k.metal.bar(S.p(s * 2.6, y1 + 4.3, -0.2), S.p(s * 2.6 + q, y1 + 4.3, r - 0.2), 0.06, IRON); ball(k, S.p(s * 2.6 + q, y1 + 4.62, r - 0.2), 0.3); }
    ball(k, S.p(s * 2.6, y1 + 5.2, -0.2), 0.36);
    // a red board and a roof of copper on each side of them
    const at = s < 0 ? -7.6 : 7.6;
    lean(k, S, at - 3.9, at + 3.9, [0.3, y1 + 1.7], [-3.4, y1 + 3.6], { tile: s < 0 ? 0x8a2a22 : 0xb0663a, trim: s < 0 ? 0xd8b05a : 0x7a3c1c, under: 0x3a2a22, thick: 0.2, hips: [0.8, 0.8] });
    box(plain, S, at - 3.4, at + 3.4, y1 + 1.7, y1 + 3.2, 0.32, 0.46, 0x5c1210);
    hangCell(k.art, s < 0 ? plaque(k, 'coverA', ['SAM’S TOWN', 'GAMBLING HALL'], 300, 72) : plaque(k, 'coverB', ['LIVE POKER', 'MYSTIC FALLS PARK'], 300, 72), S, at, y1 + 1.72, 6.7, 1.5, 0.5);
    solid(b, S, at - 3.9, at + 3.9, -3.4, 0.5, y1 + 1.6, y1 + 3.6);
  }
  box(k.stone, S, -u, -u + 3, y0 - 0.15, y1 + 3.6, -3.6, 0.3, SLATE, false);
  box(plain, S, -u - 0.2, -u + 3.2, y1 + 3.6, y1 + 3.95, -3.8, 0.5, 0x6a6c6e);
  hangCell(k.art, k.art.cell(120, 120, (g, x, y, dark) => { fill(g, '#2a2b2e', 0, 0, x, y); g.strokeStyle = dark ? '#ffcf6a' : '#d8b05a'; g.lineWidth = 13; g.beginPath(); g.arc(x / 2, y * 0.42, x * 0.27, Math.PI * 0.8, Math.PI * 2.2); g.stroke(); type(g, 'LUCKY YOU', x / 2, y * 0.85, x * 0.76, y * 0.13, { color: '#f4e8cc' }); }), S, -u + 1.5, y1 + 1, 2.3, 2.3, 0.34);
  for (const [q, t] of [[D.turn(u, v / 2, 1), 'HOTEL REGISTRATION'], [D.turn(-u, v / 2, 3), 'CASINO ENTRANCE']] as const) { box(plain, q, -4.6, 4.6, y1 + 1.7, y1 + 2.8, -0.1, 0.12, 0x5c1210); hangCell(k.art, plaque(k, t, [t], 340, 40), q, 0, y1 + 1.74, 9, 1.04, 0.16); }
  flagpole(k, D, 0, 32.4, 0, 14.5, 3.6);
  { const [x, z] = D.g(0, 32.4); b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 14); }
  b.light(0xffcf8a, 7, 22, ...D.p(0, 4.4, 8), 0);
  yield 'sams town boards';
}
/** A white globe with a hint of its shape. */
const ball = (k: Kit, [x, y, z]: P3, r: number): void => { k.lamp.post(x, z, r * 0.55, y - r, y - r * 0.45, 0xf4ecd8, 8, r); k.lamp.post(x, z, r, y - r * 0.45, y + r * 0.35, 0xfaf4e4, 8, r); k.lamp.post(x, z, r, y + r * 0.35, y + r, 0xf4ecd8, 8, r * 0.4); };
const globe = (k: Kit, F: Frame, u: number, y: number, v: number): void => { k.metal.bar(F.p(u, y - 0.35, v - 0.3), F.p(u, y - 0.3, v), 0.06, IRON); ball(k, F.p(u, y, v), 0.2); };
/** A black iron lamp with white globes. */
function lampPost(w: Works, x: number, z: number, blocked: Blocked): void {
  if (blocked(x + O.x, z + O.z, 0.5)) return;
  const { b, k } = w;
  k.metal.post(x, z, 0.24, 0, 0.8, IRON, 8, 0.12); k.metal.post(x, z, 0.075, 0.8, 3.3, IRON, 8);
  for (const s of [-1, 1]) for (const [dx, dz] of [[s, 0], [0, s]]) { k.metal.bar([x, 2.95, z], [x + dx * 0.5, 3.1, z + dz * 0.5], 0.05, IRON); ball(k, [x + dx * 0.5, 3.3, z + dz * 0.5], 0.2); }
  ball(k, [x, 3.6, z], 0.25);
  b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 4);
}

// ---- the depot

function* depot(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const P = W.depot;
  const [brick, trim, tile, bark] = [0x9c7460, 0x3f3934, 0x4a4a4c, 0x4a3428];
  // the wall under the porch: brick, arched windows, boards with what the kitchens have, a big door for freight that nobody opens any more
  const F = D.at(0, P.wall);
  wall(lit, F, P.u0, 0, P.u1, 0, 0, 6.4, 0xa98670);
  box(plain, F, P.u0, P.u1, 0, 1, 0, 0.12, 0x6a5448, false);
  for (const [i, u] of [42.6, 46.6, 57, 69.4, 73.4, 84.8, 88.8].entries()) { hangCell(k.art, oldArch(k, i, '#2c2824'), F, u, 1.15, 1.7, 2.95, 0.06); surround(plain, F, { u, w: 1.7, y0: 3, y1: 4.1, arch: true }, 0.2, 0, 0.14, 0x6a4838); box(plain, F, u - 1, u + 1, 1, 1.15, 0, 0.24, bark); }
  box(plain, F, 76.4, 82.4, 0, 3.6, 0, 0.14, bark);
  for (let i = 0; i < 12; i++) box(plain, F, 76.6 + i * 0.475, 77.02 + i * 0.475, 0.1, 3.4, 0.14, 0.18, [0x7a2a22, 0x842e26, 0x70261e][i % 3], false);
  for (const s of [-1, 1]) for (const q of [-1, 1]) beam(plain, F, [79.4 + s * 1.5 - 1.25 * q, 0.25, 0.24], [79.4 + s * 1.5 + 1.25 * q, 3.25, 0.24], 0.06, 0xd8ccb0, 4);
  hangCell(k.art, note(k, 'freight', ['FREIGHT', 'NAILED SHUT SINCE 1979', 'TRAINS: ALSO NO']), F, 79.4, 1.25, 1.9, 1.05, 0.3);
  yield 'sams town depot wall';
  counter(w, F, 63.2, 5, { front: 0x7a2a22, top: 0x2c2420, name: 'TICKETS', sub: 'THE 3:10 IS LATE', bg: '#7a1a18', catalog: 'sam-depot', label: 'The Depot Window (Sam’s Town)', hint: 'a ticket on a train that never leaves, coffee, a conductor’s cap', y: 2.5, v: 0.4 });
  hangCell(k.art, once(k, 'times', 190, 150, (g, x, y, dark) => {
    fill(g, '#17191a', 0, 0, x, y); g.strokeStyle = '#7a5a34'; g.lineWidth = 7; g.strokeRect(3, 3, x - 6, y - 6);
    type(g, 'DEPARTURES', x / 2, y * 0.13, x * 0.7, y * 0.12, { color: '#ffd98a' });
    ['WACO           LATE', 'TOMBSTONE      LATER', 'DODGE CITY     GONE', 'THE BUFFET     NOW', 'MYSTIC FALLS   INSIDE'].forEach((t, i) => type(g, t, x / 2, y * (0.3 + i * 0.145), x * 0.84, y * 0.09, { color: dark ? '#ffe9b0' : '#e8dcb8', font: "bold 100px 'Courier New', monospace" }));
  }), F, 67, 1.15, 2.1, 1.66, 0.1);
  for (const [u, kind] of [[44, 0], [52.8, 1], [59.4, 2], [71, 0], [87, 1]] as const) goods(w, F, u, 0.7, kind);
  for (const u of [48.6, 70.6, 75]) bench(w, F, u + (u < 50 ? 1 : 0), 4.4);
  for (const [u, t] of [[54.6, 0.3], [56.4, -0.3], [91 - 2.6, 0.2]] as const) rocker(w, F, u, 1.5, t);
  // the porch: a long dark roof on posts with braces
  const front = P.v1 - P.wall;
  lean(k, F, P.u0, P.u1, [front, 3.7], [0, 5.9], { tile, trim, under: 0x6a5040, thick: 0.2 });
  beam(plain, F, [P.u0, 3.55, front - 0.4], [P.u1, 3.55, front - 0.4], 0.16, bark, 6);
  for (let i = 0; i <= 10; i++) {
    const u = P.u0 + 0.4 + i * 5.17;
    if (Math.abs(u - P.tower.u) < 3) continue;
    box(plain, F, u - 0.14, u + 0.14, 0, 3.5, front - 0.54, front - 0.26, bark, false);
    for (const s of [-1, 1]) beam(plain, F, [u, 2.5, front - 0.4], [u + s * 1, 3.45, front - 0.4], 0.09, bark, 5);
    solid(b, F, u - 0.16, u + 0.16, front - 0.56, front - 0.24, 0, 3.6);
    if (i % 2 === 0) k.lamp.box(...F.p(u + 2.4, 4.1, 5), 0.3, 0.14, 0.3, D.yaw, 0xffd694);
  }
  solid(b, F, P.u0, P.u1, 0, front, 3.7, 5);
  yield 'sams town porch';
  // the long upper room: arched windows, brackets, a hipped roof that hangs far over
  const U = P.upper;
  const [um, vm, uh, vh] = [(U.u0 + U.u1) / 2, (U.v0 + U.v1) / 2, (U.u1 - U.u0) / 2, (U.v1 - U.v0) / 2];
  for (const [G, half, n] of [[D.at(um, U.v1), uh, 8], [D.turn(U.u1, vm, 1), vh, 7], [D.turn(um, U.v0, 2), uh, 8], [D.turn(U.u0, vm, 3), vh, 7]] as const) {
    wall(lit, G, -half, 0, half, 0, 5, U.y, 0xb89880);
    box(plain, G, -half, half, U.y - 1.35, U.y - 1.15, 0, 0.12, brick, false);
    for (let i = 0; i < n; i++) { const u = -half + ((i + 0.5) * half * 2) / n; hangCell(k.art, oldArch(k, i * 3 + n, '#2c2824'), G, u, 6.35, 1.2, 2.05, 0.05); surround(plain, G, { u, w: 1.2, y0: 7.3, y1: 8.4, arch: true }, 0.16, 0, 0.12, 0x6a4838); }
    for (let i = 0; i <= n; i++) { const u = -half + (i * half * 2) / n; box(plain, G, u - 0.14, u + 0.14, 5, U.y, 0, 0.14, 0xa68670, false); beam(plain, G, [u, U.y - 1.7, 0.1], [u, U.y - 0.35, 1.5], 0.09, trim, 5); beam(plain, G, [u, U.y - 0.3, 0], [u, U.y - 0.3, 1.8], 0.08, trim, 4); }
    lean(k, G, -half - 2.1, half + 2.1, [2.1, U.y - 0.2], [-6, U.y + 2], { tile, trim, under: 0x6a5040, thick: 0.22, hips: [8.1, 8.1] });
  }
  plain.flat(d(U.u0 + 6, U.u1 - 6, U.v0 + 6, U.v1 - 6), U.y + 2.2, true, 0x9a948a);
  solid(b, D, U.u0, U.u1, U.v0, U.v1, 0, U.y);
  solid(b, D, U.u0 + 3, U.u1 - 3, U.v0 + 3, U.v1 - 3, U.y, U.y + 2.2);
  yield 'sams town depot';
  // the tower with three gables, white timbers crossed in each, a gallery round it
  const T = P.tower;
  const [cu, cv, q] = [T.u, T.v, T.half];
  const [cream, white] = [0xdcccaa, 0xece6d6];
  for (const [i, G] of [D.at(cu, cv + q), D.turn(cu + q, cv, 1), D.turn(cu - q, cv, 3), D.turn(cu, cv - q, 2)].entries()) {
    wall(lit, G, -q, 0, q, 0, 4.4, T.eave, cream);
    if (i < 3) {
      for (const u of [-1.55, 0, 1.55]) { hangCell(k.art, oldArch(k, i, '#2c3438'), G, u, 6.1, 1.15, 3.4, 0.06); surround(plain, G, { u, w: 1.15, y0: 6.1, y1: 9.5, arch: true }, 0.13, 0, 0.13, white); }
      hangCell(k.art, once(k, 'tracery', 170, 96, tracery), G, 0, T.eave - 0.25, 8.9, 5, 1.35);
      for (const s of [-1, 1]) { beam(plain, G, [s * (q + 0.85), T.eave - 0.2, 1.42], [0, T.apex - 0.15, 1.42], 0.2, white, 5); beam(plain, G, [s * (q - 0.3), T.eave - 1.9, 0], [s * (q - 0.3), T.eave - 0.3, 1.2], 0.12, white, 5); }
      // the gallery
      box(plain, G, -q - 1.5, q + 1.5, 4.9, 5.2, 0, 1.5, white);
      box(plain, G, -q - 1.5, q + 1.5, 6.05, 6.17, 1.36, 1.5, white);
      for (let j = 0; j <= 34; j++) { const u = -q - 1.4 + (j * (q * 2 + 2.8)) / 34; box(plain, G, u - 0.035, u + 0.035, 5.2, 6.05, 1.4, 1.47, white, false); }
      for (const u of [-q - 1.4, 0, q + 1.4]) box(plain, G, u - 0.1, u + 0.1, 5.2, 6.3, 1.34, 1.52, white, false);
    }
    saddle(k, G, 0, { half: q + 1.05, eave: T.eave - 0.35, apex: T.apex, v1: 1.6, v0: -q, tile, trim: white, under: 0x6a5040, thick: 0.18 });
  }
  for (const s of [-1, 1]) { box(plain, D, cu + s * (q + 1) - 0.2, cu + s * (q + 1) + 0.2, 0, 4.9, cv + q + 0.9, cv + q + 1.3, white, false); solid(b, D, cu + s * (q + 1) - 0.22, cu + s * (q + 1) + 0.22, cv + q + 0.88, cv + q + 1.32, 0, 4.9); }
  solid(b, D, cu - q - 1.5, cu + q + 1.5, cv - q, cv + q + 1.5, 4.9, 6);
  solid(b, D, cu - q, cu + q, cv - q, cv + q, 5, T.eave + 2);
  hangCell(k.art, plaque(k, 'depot', ['SAM’S TOWN', 'DEPOT'], 220, 84), D, cu, 3.55, 3.4, 1.28, cv + q + 1.55);
  box(plain, D, cu - 1.8, cu + 1.8, 3.5, 4.9, cv + q + 1.42, cv + q + 1.5, bark);
  yield 'sams town depot tower';
}

/** The red caboose on its bit of track. */
function* caboose(w: Works, blocked: Blocked): Generator<string> {
  const { b, k, plain } = w;
  const F = D.at(W.caboose.u, W.caboose.v);
  const [red, dark, h] = [0xa32420, 0x2a2624, 5.1];
  for (let i = 0; i < 26; i++) box(plain, F, -8.1 + i * 0.64, -7.82 + i * 0.64, 0, 0.12, -1.25, 1.25, i % 3 ? 0x5a4434 : 0x4a382c, false);
  for (const s of [-0.72, 0.72]) box(plain, F, -8.2, 8.2, 0.12, 0.27, s - 0.05, s + 0.05, 0x6a5a50);
  for (const t of [-3.4, 3.4]) {
    for (const q of [-0.8, 0.8]) for (const s of [-1, 1]) { const G = s > 0 ? F.at(0, 0) : F.turn(0, 0, 2); plate(plain, G, arc((t + q) * s, 0.68, 0.42, 0.42, 0, Math.PI * 2, 14).slice(0, -1), 0.84, 0x4a4440, 0.14, dark, false); }
    for (const s of [-1, 1]) box(plain, F, t - 1.15, t + 1.15, 0.5, 0.86, s * 0.95 - 0.08, s * 0.95 + 0.08, dark);
  }
  box(plain, F, -h - 1, h + 1, 1.05, 1.25, -1.45, 1.45, dark);
  box(k.boards, F, -h, h, 1.25, 3.5, -1.42, 1.42, red);
  lean(k, F, -h - 0.9, h + 0.9, [1.62, 3.45], [0, 3.85], { tile: 0x6a1a16, trim: 0x5a1612, under: dark, thick: 0.08 });
  lean(k, F.turn(0, 0, 2), -h - 0.9, h + 0.9, [1.62, 3.45], [0, 3.85], { tile: 0x6a1a16, trim: 0x5a1612, under: dark, thick: 0.08 });
  box(k.boards, F, -1.7, 1.7, 3.6, 4.75, -1.12, 1.12, red);
  box(plain, F, -2, 2, 4.75, 4.87, -1.36, 1.36, 0x6a1a16);
  const name = once(k, 'caboose', 130, 96, (g, x, y) => { fill(g, '#a32420', 0, 0, x, y); fill(g, '#f2ead8', 8, 6, x - 16, 4); fill(g, '#f2ead8', 8, y - 10, x - 16, 4); type(g, 'SAM’S', x / 2, y * 0.33, x * 0.78, y * 0.34, { color: '#f2ead8', font: RUSTIC }); type(g, 'TOWN', x / 2, y * 0.69, x * 0.78, y * 0.34, { color: '#f2ead8', font: RUSTIC }); });
  const pane = once(k, 'pane', 40, 50, (g, x, y, on) => { fill(g, '#1c1a1a', 0, 0, x, y); fill(g, on ? '#ffc870' : '#59686c', 4, 4, x - 8, y - 8); fill(g, '#1c1a1a', 4, y / 2 - 1.5, x - 8, 3); });
  for (const G of [F, F.turn(0, 0, 2)]) {
    hangCell(k.art, name, G, 0, 1.55, 2.3, 1.7, 1.47);
    for (const u of [-4, -2.4, 2.4, 4]) hangCell(k.art, pane, G, u, 2.05, 0.6, 0.76, 1.46);
    for (const u of [-0.9, 0.9]) hangCell(k.art, pane, G, u, 3.95, 0.66, 0.6, 1.16);
  }
  // the ends: a platform with a brake wheel, a ladder to the roof; its door has a chain across it
  for (const s of [-1, 1]) {
    const G = F.turn(s * h, 0, s > 0 ? 1 : 3);
    box(plain, G, -0.42, 0.42, 1.3, 3.2, 0, 0.05, 0x7a1a16, false);
    hangCell(k.art, note(k, 'riders', ['NO RIDERS', 'EXCEPT THE PIGEONS']), G, 0, 2.1, 0.76, 0.42, 0.1);
    for (const u of [-1.35, -0.62, 0.62, 1.35]) box(plain, G, u - 0.03, u + 0.03, 1.25, 2.2, 0.86, 0.92, dark, false);
    for (const y of [1.7, 2.18]) for (const [p, q] of [[-1.38, -0.6], [0.6, 1.38]] as const) box(plain, G, p, q, y, y + 0.05, 0.86, 0.92, dark);
    for (const u of [1.05, 1.38]) box(plain, G, u - 0.025, u + 0.025, 1.25, 4.2, 0.98, 1.02, dark, false);
    for (let i = 0; i < 8; i++) box(plain, G, 1.05, 1.38, 1.5 + i * 0.36, 1.54 + i * 0.36, 0.97, 1.03, dark, false);
    for (const u of [-1.38, 1.38]) box(plain, G, u - 0.04, u + 0.04, 2.2, 3.5, 0.84, 0.9, dark, false);
    for (const [y, v] of [[0.45, 1.35], [0.8, 1.15]] as const) box(plain, G, -1.3, -0.6, y, y + 0.06, v - 0.2, v + 0.08, dark);
  }
  solid(b, F, -h - 1, h + 1, -1.5, 1.5, 0, 3.9);
  solid(b, F, -2, 2, -1.3, 1.3, 3.9, 4.9);
  // round bushes along the walk, a low rail, lamps with globes
  for (const u of [58, 70.4, 91]) lampPost(w, ...D.g(u, -3.9), blocked);
  yield 'sams town caboose';
}

// ---- the signs

/** The board by the highway: a scroll of red in a gold edge, both ways; a screen and a reader board under it. */
function* sign(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const S = D.turn(W.sign.u, W.sign.v, 1);
  const right: P2[] = [[0, -6.1], [4.6, -5.5], [9.2, -5.9], [13, -6.7], [16.6, -6.2], [17.7, -4.7], [17, -3.3], [18.3, -1.7], [18.8, 0.3], [18, 2.2], [17.1, 3.3], [17.7, 4.7], [16.5, 6.1], [13.4, 6.4], [9, 5.7], [5, 6], [2.6, 6.8], [1.1, 7.9], [0, 9.4]];
  const scroll = smooth([...right, ...right.slice(1, -1).reverse().map(([u, y]) => [-u, y] as P2)], 3);
  const Y = 27;
  const up = (r: readonly P2[]): P2[] => r.map(([u, y]) => [u, y + Y]);
  const rim = up(grown(scroll, 0.75));
  plate(plain, S, rim, 1.15, GOLD, 2.3, 0xa87a22);
  for (const [i, F] of [S, D.turn(W.sign.u, W.sign.v, 3)].entries()) {
    plate(plain, F, up(scroll), 1.2, RED);
    plate(plain, F, up(grown(scroll, -0.9)), 1.24, 0xb42a22);
    raised(k, F, words('SAM’S TOWN', SLAB_FONT, 30, 5.4, 0.04), 0, Y + 1.5, 1.24, 0.35, 0xffe8b8, 0x8a5a20);
    raised(k, F, words('HOTEL & GAMBLING HALL', ROMAN_FONT, 26, 2, 0.04), 0, Y - 3.1, 1.24, 0.25, 0xffe8b8, 0x8a5a20);
    bulbs(k.lamp, F, [...rim, rim[0]], 1.22, 0.95, 0.11, 0xfff0c0);
    yield `sams town sign ${i}`;
  }
  // the fleur on top
  plate(plain, S, [[-1.2, Y + 9.2], [1.2, Y + 9.2], [0.6, Y + 10.2], [1, Y + 10.9], [0, Y + 12], [-1, Y + 10.9], [-0.6, Y + 10.2]], 0.6, GOLD, 1.2, 0xa87a22);
  const screen = k.art.cell(400, 156, (g, x, y, dark) => {
    const s = g.createLinearGradient(0, 0, x, y); s.addColorStop(0, '#0a1a5c'); s.addColorStop(0.55, '#1c4ac0'); s.addColorStop(1, '#0a1240'); g.fillStyle = s; g.fillRect(0, 0, x, y);
    g.strokeStyle = 'rgba(130,190,255,0.55)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(x * 0.5, y * 1.15); g.lineTo((x * i) / 8, 0); g.stroke(); }
    type(g, 'MYSTIC FALLS PARK', x / 2, y * 0.27, x * 0.9, y * 0.27, { color: '#ffffff', font: RUSTIC });
    type(g, 'LASER, LIGHT & WATER', x / 2, y * 0.56, x * 0.74, y * 0.14, { color: '#d8e8ff' });
    type(g, 'FREE. BRING A TOWEL', x / 2, y * 0.8, x * 0.6, y * 0.13, { color: '#ffe27a' });
    if (!dark) fill(g, 'rgba(206,210,216,0.12)', 0, 0, x, y);
  });
  const reader = k.art.cell(400, 100, (g, x, y, dark) => {
    fill(g, dark ? '#fff6dc' : '#f2efe6', 0, 0, x, y);
    for (let i = 1; i < 5; i++) fill(g, 'rgba(120,116,104,0.35)', 0, (i * y) / 5, x, 1);
    type(g, 'WHEN YOU’RE HERE,', x / 2, y * 0.32, x * 0.88, y * 0.36, { color: '#141414', font: "900 100px 'Arial Black', Arial, sans-serif" });
    type(g, 'YOU’RE HOME!', x / 2, y * 0.72, x * 0.62, y * 0.36, { color: '#141414', font: "900 100px 'Arial Black', Arial, sans-serif" });
  });
  box(plain, S, -11.9, 11.9, 10.7, 20.1, -0.8, 0.8, 0x26282c);
  box(plain, S, -11.6, 11.6, 4.7, 10.2, -0.7, 0.7, 0xd8c288);
  for (const F of [S, S.turn(0, 0, 2)]) { hangCell(k.art, screen, F, 0, 11.05, 23.2, 8.7, 0.86); hangCell(k.art, reader, F, 0, 4.95, 22.7, 5, 0.76); }
  for (const u of [-7.6, 7.6]) {
    box(plain, S, u - 0.95, u + 0.95, 0, 22, -0.66, 0.66, 0x55423a);
    for (const F of [S, S.turn(0, 0, 2)]) for (const y of [2.6, 10.3, 20.3]) { const q = F === S ? u : -u; box(k.lamp, F, q - 0.62, q + 0.62, y - (y < 5 ? 0.8 : 0.1), y + (y > 15 ? 1.2 : y < 5 ? 0.8 : 0.25), 0.66, 0.72, 0xc8281e, false); }
    box(k.stone, S, u - 1.3, u + 1.3, 0, 1.3, -1, 1, 0xb09a80);
    solid(b, S, u - 1.3, u + 1.3, -1, 1, 0, 1.3);
    solid(b, S, u - 0.95, u + 0.95, -0.66, 0.66, 1.3, 20);
  }
  solid(b, S, -11.9, 11.9, -0.8, 0.8, 4.7, 20.1);
  solid(b, S, -18, 18, -1.1, 1.1, 20.4, 34);
  yield 'sams town screens';
}

/** The boards over the drive to the front, WELCOME standing on them. */
function* gate(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const Q = W.gate;
  const F = D.turn(Q.u, (Q.v0 + Q.v1) / 2, 1);
  const h = (Q.v1 - Q.v0) / 2;
  const bow = (u: number): number => 0.55 * (1 - (u / h) ** 2);
  for (const s of [-1, 1]) {
    box(plain, F, s * h - 0.24, s * h + 0.24, 0, 8.2, -0.24, 0.24, 0xb09a72);
    box(k.stone, F, s * h - 0.45, s * h + 0.45, 0, 1, -0.45, 0.45, 0xa08c74);
    box(plain, F, s * h - 0.34, s * h + 0.34, 8.2, 8.4, -0.34, 0.34, GOLD);
    const [x, , z] = F.p(s * h, 0, 0);
    k.plain.post(x, z, 0.3, 8.4, 8.95, GOLD, 10, 0.2);
    solid(b, F, s * h - 0.45, s * h + 0.45, -0.45, 0.45, 0, 8.6);
  }
  const at = [-5.1, 0, 5.1];
  for (let i = 0; i < 12; i++) for (const y of [4.85, 7.15]) { const [p, q] = [-h + (i * h) / 6, -h + ((i + 1) * h) / 6]; k.plain.bar(F.p(p, y + bow(p), 0), F.p(q, y + bow(q), 0), 0.2, GOLD); }
  const says = [['VALET PARKING', 'THRU TRAFFIC'], ['SAM’S TOWN'], ['VALET PARKING', 'HOTEL', 'REGISTRATION']];
  for (const [j, G] of [F, F.turn(0, 0, 2)].entries()) for (const [i, u] of at.entries()) { const y = 4.98 + bow(u); if (!j) box(plain, F, u - 2.35, u + 2.35, y, y + 2, -0.1, 0.1, 0x5c1210); hangCell(k.art, plaque(k, `gate${j ? 2 - i : i}`, j ? [['HAPPY', 'TRAILS'], ['SAM’S TOWN'], ['MIND', 'THE CAT']][i] : says[i], 230, 100), G, u, y - 0.04, 4.8, 2.08, 0.14); }
  raised(k, F, words('WELCOME', BLOCK_FONT, 6.6, 1.3, 0.1), 0, 8.55, -0.08, 0.2, 0xe0281e, 0x7a1612);
  for (const u of [-2.6, -0.9, 0.9, 2.6]) box(plain, F, u - 0.04, u + 0.04, 7.5, 8, -0.04, 0.04, GOLD, false);
  hangCell(k.art, plaque(k, 'clear', ['CLEARANCE 15 FT', 'CATS WALK UNDER'], 180, 60), F, 0, 4.72 - 0.02, 1.9, 0.62, 0.16);
  bulbs(k.lamp, F, [[-h, 7.36], [0, 7.92], [h, 7.36]], 0.06, 0.7, 0.07, 0xffe6a4);
  solid(b, F, -h, h, -0.3, 0.3, 4.75, 9);
  yield 'sams town gate';
}

// ---- the old street on the northwest side

function* street(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const { F, l } = sides(plan(W.casino))[5];
  const h = l / 2;
  const cuts = [-h, -h + 9.4, -h + 18.6, -h + 27, -h + 37, h];
  const list: readonly [number, Old][] = [
    [9.4, { on: 'stone', c: 0x8c4a38, trim: 0xd2bb94, cap: 'step', frame: '#d9c69c', rows: [[5.3, 2.1, 1.1, 4]], arched: true }],
    [9, { on: 'boards', c: 0xdccb9e, trim: 0x5a7a8c, cap: 'flat', frame: '#5a7a8c', rows: [[5.6, 1.9, 1.05, 3]] }],
    [9.9, { on: 'stone', c: 0xc09a70, trim: 0x9a7650, cap: 'arch', frame: '#6a4630', rows: [[5.4, 2.2, 1.2, 3]], arched: true }],
    [8.9, { on: 'boards', c: 0x8c8172, trim: 0x5e564c, cap: 'flat', frame: '#4a4038', rows: [[5.5, 1.9, 1.1, 3]], arched: true }],
    [7.8, { on: 'boards', c: 0x8a2a22, trim: 0xe4dccc, cap: 'gable', frame: '#e4dccc', rows: [[5.3, 1.5, 1.1, 3]] }],
  ];
  for (const [i, [top, o]] of list.entries()) { oldFront(w, F, cuts[i], cuts[i + 1], top, o, i * 3 + 2); yield 'sams town street'; }
  balcony(w, F, cuts[1] + 0.6, cuts[2] - 0.6, 5.35, 0x5a7a8c);
  const post = [0xe6e0d0, 0x5a7a8c, 0xc0a47c, 0xe6e0d0, 0xe4dccc];
  for (let i = 0; i < 5; i++) porch(w, F, cuts[i], cuts[i + 1], 3.3, 3.55, { post: post[i], tile: [0x5a3c2a, 0x44525a, 0x6a4a34, 0x5a5248, 0x7a2a22][i], n: 2 });
  for (const [i, t] of ['SALOON', 'DRY GOODS', 'ASSAY OFFICE', 'SADDLES & TACK', 'RACE & SPORTS BOOK'].entries()) { const m = (cuts[i] + cuts[i + 1]) / 2; box(plain, F, m - 2.7, m + 2.7, 3.98, 4.72, 3.18, 3.28, 0x3a2418); hangCell(k.art, plaque(k, t, [t], 300, 42), F, m, 3.99, 5.2, 0.72, 3.32); }
  // the ground floors: windows of goods, boards, what stands before them
  for (let i = 0; i < 5; i++) {
    const m = (cuts[i] + cuts[i + 1]) / 2;
    for (const s of [-1, 1]) { hangCell(k.art, shopWindow(k, i + (s > 0 ? 2 : 0)), F, m + s * 2.5, 0.8, 2.7, 1.75, 0.06); box(plain, F, m + s * 2.5 - 1.5, m + s * 2.5 + 1.5, 0.6, 0.8, 0, 0.2, 0x4a3428); }
    goods(w, F, m - 0.4, 0.55, [0, 3, 1, 2, 0][i]);
  }
  bench(w, F, cuts[1] + 4.6, 1.9); bench(w, F, cuts[3] + 5, 1.9); rocker(w, F, cuts[2] + 3, 1.6, 0.3); rocker(w, F, cuts[2] + 5.4, 1.6, -0.3);
  hangCell(k.art, note(k, 'street', ['THE TOWN IS INSIDE', 'DOORS ROUND THE CORNER,', 'HIGHWAY SIDE']), F, cuts[4] + 2.2 - 2.2, 1.2, 1.7, 0.92, 0.1);
  yield 'sams town street';
}

/** The bridge from the car park: brown steel over the drive, a rail of slats. */
function* bridge(w: Works): Generator<string> {
  const { b, plain } = w;
  const [a, p, q, c] = plan(W.bridge);
  const [m0, m1]: P2[] = [[(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]];
  const l = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]);
  const F = new Frame((m0[0] + m1[0]) / 2, (m0[1] + m1[1]) / 2, yawOf([(m1[0] - m0[0]) / l, (m1[1] - m0[1]) / l]));
  const hw = 2.9;
  // (F looks along the bridge, away from the casino)
  box(plain, F, -hw, hw, 5, 5.5, -l / 2, l / 2, 0x7d4a34);
  for (const s of [-1, 1]) {
    const G = F.turn(s * hw, 0, s > 0 ? 1 : 3);
    box(plain, G, -l / 2, l / 2, 4.7, 5.7, 0, 0.22, 0x6a3c2a);
    for (let i = 0; i <= 60; i++) { const u = -l / 2 + (i * l) / 60; box(plain, G, u - 0.05, u + 0.05, 5.7, 6.7, 0.04, 0.12, i % 10 ? 0x8a5a40 : 0x4a3226, false); }
    box(plain, G, -l / 2, l / 2, 6.7, 6.85, -0.02, 0.2, 0x6a3c2a);
    const R = F.at(0, 0);
    for (let i = 0; i <= 4; i++) { const v = -l / 2 + 1 + (i * (l - 2)) / 4; box(plain, R, s * (hw - 0.3) - 0.12, s * (hw - 0.3) + 0.12, 5.5, 8.2, v - 0.12, v + 0.12, 0x4a3226, false); }
    sheetOf(plain, G, [-l / 2, 8.1, 0.6], [l / 2, 8.1, 0.6], [l / 2, 8.9, -hw], [-l / 2, 8.9, -hw], 0xa8683c);
    sheetOf(plain, G, [-l / 2, 8.86, -hw], [l / 2, 8.86, -hw], [l / 2, 8.06, 0.6], [-l / 2, 8.06, 0.6], 0x6a4430);
  }
  for (const v of [-l / 6, l / 3]) for (const s of [-1, 1]) { box(plain, F, s * (hw - 0.5) - 0.35, s * (hw - 0.5) + 0.35, 0, 5, v - 0.35, v + 0.35, 0x8a6148, false); solid(b, F, s * (hw - 0.5) - 0.35, s * (hw - 0.5) + 0.35, v - 0.35, v + 0.35, 0, 5); }
  solid(b, F, -hw, hw, -l / 2, l / 2, 4.7, 8.9);
  yield 'sams town bridge';
}

// ---- the cinema, the pool

function* cinema(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const ring = plan(W.cinema);
  const top = 16.6;
  const [clay, cream] = [0xb27c5c, 0xd9c5a0];
  const hidden = new Set([0, 1, 2, 3, 4]);
  for (const [i, { F, l }] of sides(ring).entries()) {
    const h = l / 2;
    const foot = hidden.has(i) ? 8 : 0;
    wall(lit, F, -h, 0, h, 0, foot, top - 1, clay);
    if (!foot) box(plain, F, -h, h, 0, 2.6, 0, 0.12, 0x8a5a44, false);
    for (const y of [2.6, 10.4]) if (y > foot) box(plain, F, -h, h, y, y + 0.35, 0, 0.18, cream, false);
    cornice(plain, F, -h, h, top - 1.4, [[0.4, 0.2, cream], [0.5, 0.45, 0xcdb48c], [0.5, 0.85, cream]], 0, 0.6);
    const n = Math.max(1, Math.round(l / 7));
    for (let j = 0; j <= n; j++) { const u = Math.max(-h + 0.5, Math.min(h - 0.5, -h + (j * l) / n)); box(plain, F, u - 0.5, u + 0.5, foot, top - 1.4, 0, 0.3, 0xc08c6a, false); box(plain, F, u - 0.65, u + 0.65, top - 2.5, top - 1.4, 0, 0.42, cream); }
  }
  plain.flat(ring, top - 0.6, true, 0xc2bbad);
  plantRoom(plain, ring, top - 0.6, 12, 88, () => true, D.yaw);
  footprintColliders(b, ring, 0, top);
  yield 'sams town cinema';
  // the side to the highway: the name, posters, the window where the tickets are
  const { F } = sides(ring)[11];
  raised(k, F, words('CENTURY', ROMAN_FONT, 12, 2.5, 0.05), -4, 12.6, 0.1, 0.3, 0xfff4dc, 0x8a7a60);
  raised(k, F, words('THEATRES', ROMAN_FONT, 8, 1, 0.2), -4, 11.35 - 0.2, 0.18, 0.2, 0xfff4dc, 0x8a7a60);
  box(plain, F, -15, 9, 3.7, 4.3, 0, 2.4, cream);
  box(k.lamp, F, -14.6, 8.6, 3.64, 3.7, 0.3, 2.1, 0xffe2ac);
  solid(b, F, -15, 9, 0, 2.4, 3.7, 4.4);
  const films = [['LOW NOON', '#c8642a'], ['THE GOOD, THE CAT', '#7a2a5a'], ['NINE LIVES', '#1f4a7a'], ['WET PAWS', '#1a6a6a'], ['TRUE GRIT LITTER', '#8a6a1a'], ['FIST OF FUR', '#7a1a1a']];
  for (const [i, u] of [-13, -10.6, -8.2, 2.2, 4.6, 7].entries()) hangCell(k.art, once(k, `film${i}`, 90, 134, (g, x, y, dark) => {
    fill(g, '#1a1614', 0, 0, x, y); fill(g, dark ? '#fff0cc' : '#c8c0b0', 4, 4, x - 8, y - 8); const s = g.createLinearGradient(0, 0, 0, y); s.addColorStop(0, films[i][1]); s.addColorStop(1, '#140f14'); g.fillStyle = s; g.fillRect(8, 8, x - 16, y - 16);
    g.fillStyle = '#ffe2a0'; g.beginPath(); g.arc(x * (0.3 + (i % 3) * 0.2), y * 0.34, 12, 0, 7); g.fill();
    g.fillStyle = '#0c090c'; g.beginPath(); g.ellipse(x / 2, y * 0.62, 17, 12, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x / 2 + 12, y * 0.5, 9, 0, 7); g.fill(); for (const e of [6, 16]) { g.beginPath(); g.moveTo(x / 2 + e, y * 0.47); g.lineTo(x / 2 + e + 3, y * 0.39); g.lineTo(x / 2 + e + 6, y * 0.47); g.fill(); }
    type(g, films[i][0], x / 2, y * 0.85, x * 0.74, y * 0.1, { color: '#fff4d8' });
  }), F, u, 0.75, 1.7, 2.55, 0.16);
  counter(w, F, -3, 5, { front: 0x7a1a1c, top: 0x2a2220, name: 'BOX OFFICE', sub: '18 SCREENS, ALL SOLD OUT', bg: '#7a1a1c', catalog: 'sam-century', label: 'Century 18 Box Office (Sam’s Town)', hint: 'popcorn, a ticket for a film that is full, 3-D glasses', y: 2.5, v: 0.4 });
  yield 'sams town box office';
}

function* pools(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const y = 0.03;
  const yard = plan([[10056.4, 276.2], [10066.6, 270.4], [10090, 291.4], [10077.4, 302.6]]);
  deck(b, yard, y, '#d8cbb4', '#bfb097', 2.4);
  pool(b, 'the pool at Sam’s Town', [smooth(plan(W.pool), 3)], { water: 0x58c4d4, rim: 0xe8e0d0, y: 0.2 });
  const beds: [number, number, number, boolean][] = [[10064.4, 278.6, -0.75, true], [10067.6, 275.4, -0.75, false], [10071.4, 276.6, -0.6, true], [10078.4, 283, -0.9, false], [10082, 286.2, -0.9, true], [10085.4, 289.4, -0.9, false], [10070.2, 292.4, 2.3, true], [10073.6, 296, 2.3, false], [10066.6, 288.8, 2.3, false]];
  loungers(w, beds.map(([x, z, yaw, s]) => [X(x), Z(z), yaw, s] as const), 0xf0eadc, 0x2f7a4c);
  // the bar in a hut against the wall
  const B = new Frame(X(10064.4), Z(291.8), yawOf([0.7457, -0.6663]));
  counter(w, B, 0, 5, { front: 0x7a5232, top: 0x3a2a20, name: 'THE WATERING HOLE', sub: 'FOR THIRSTY STOCK', bg: '#2f6a44', catalog: 'sam-pool', label: 'The Watering Hole (Sam’s Town)', hint: 'a cactus cooler, a bucket, a frozen thing', stools: 5, y: 2.5, v: 0.6 });
  box(plain, B, -3, 3, 0, 3.2, -1.6, -1.45, 0x8c6a48);
  for (const s of [-1, 1]) { box(plain, B, s * 2.9 - 0.12, s * 2.9 + 0.12, 0, 3.2, 1.3, 1.54, 0x6e4a30, false); solid(b, B, s * 2.9 - 0.12, s * 2.9 + 0.12, 1.3, 1.54, 0, 3.2); box(plain, B, Math.min(s * 2.85, s * 3), Math.max(s * 2.85, s * 3), 0, 3.2, -1.5, 0.2, 0x8c6a48); solid(b, B, Math.min(s * 2.85, s * 3), Math.max(s * 2.85, s * 3), -1.6, 0.4, 0, 3.2); }
  solid(b, B, -3, 3, -1.7, -1.4, 0, 3.2);
  lean(k, B, -3.4, 3.4, [2, 2.95], [-1.9, 4], { tile: 0x4a6a4a, trim: 0x3a2a20, under: 0x7a5a40 });
  solid(b, B, -3.4, 3.4, -1.9, 2, 2.95, 4);
  const o = { h: 1.6, gap: 0.2, bar: 0.03, c: 0x2a2624 };
  const [, q, r, t] = yard;
  const on = (a: P2, c: P2, s: number): P2 => [a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s];
  fence(b, k.metal, [q, on(q, r, 0.4)], o);
  fence(b, k.metal, [on(q, r, 0.5), r, t], o);
  yield 'sams town pool';
}

// ---- the ground

/** The white lines between stalls along the front's own line, the cars in some of them. */
function stalls(f: Faces, cars: LotCar[], u0: number, u1: number, v0: number, v1: number, back: boolean, seed: number, blocked: Blocked): void {
  const n = Math.floor((u1 - u0) / STALL_W_M);
  for (let i = 0; i <= n; i++) f.flat(d(u0 + i * STALL_W_M - 0.06, u0 + i * STALL_W_M + 0.06, v0, v1), 0.012, true, 0xffffff);
  for (let i = 0; i < n; i++) {
    const [a, c, e] = [chance(i, seed, 1), chance(i, seed, 2), chance(i, seed, 3)];
    if (a > 0.72) continue;
    const [x, z] = D.g(u0 + (i + 0.5) * STALL_W_M, (v0 + v1) / 2 + (e - 0.5) * 0.3);
    if (blocked(x + O.x, z + O.z, 2.4)) continue;
    cars.push({ x, z, yaw: D.yaw + (back !== c > 0.84 ? Math.PI : 0) + (e - 0.5) * 0.03, kind: c < KIND_SHARE[0] ? 0 : c < 0.92 ? 1 : 3, color: COLORS[Math.floor(chance(seed, i, 7) * COLORS.length)] });
  }
}

function* grounds(w: Works, blocked: Blocked): Generator<string> {
  const { b, plain } = w;
  const [road, walk, brick, planks, soil, lawn, mark] = [new Faces(), new Faces(), new Faces(), new Faces(), new Faces(), new Faces(), new Faces()];
  // the drives: before the front from the gate to the west corner, and the lane along the highway
  for (const r of [d(-44, 126, -2.2, 29.6), d(-76, 126, 36, 50.4), d(47, 108, 29.6, 36), d(-76, -44, 24, 36)]) road.flat(r, PAVED_Y, true, 0xffffff, 0.7);
  road.mesh(b, forecourt(b, '#46464a', '#414145'), false);
  for (const r of [d(-45.4, 17, 0, 3.6), d(39.4, 100, -4.6, -2.4), d(39.4, 41.6, -13.9, -4.6), d(-45, 47, 29.6, 31), d(101, 144, -31, -25.6)]) walk.flat(r, 0.02, true, 0xffffff, 1.6);
  walk.flat([D.g(17, 0.6), D.g(39.4, -20.2), D.g(39.4, -13), D.g(24, 1.4), D.g(17, 3.6)], 0.02, true, 0xffffff, 1.6);
  { const { F, l } = sides(plan(W.casino))[5]; walk.flat([F.g(-l / 2, 0), F.g(l / 2, 0), F.g(l / 2, 4.2), F.g(-l / 2, 4.2)], 0.02, true, 0xffffff, 1.6); }
  walk.mesh(b, forecourt(b, '#b8ab98', '#a09380'), false);
  brick.flat(d(-14.8, 14.8, 3.6, 28.4), 0.012, true, 0xffffff, 1);
  brick.mesh(b, forecourt(b, '#8c6450', '#74503f'), false);
  planks.flat(d(39.4, 91.9, -23.6, -13.9), 0.05, true, 0xffffff, 2.4);
  planks.mesh(b, forecourt(b, '#7a5e48', '#5e4636'), false);
  // beds of gravel round the caboose, the island of the sign, the strip along the drive
  for (const r of [d(41.6, 100, -13.9, -4.6), d(48.4, 54.2, -1, 36.4), d(-44, 47, 31, 36)]) soil.flat(r, 0.016, true, 0xffffff, 3);
  soil.mesh(b, forecourt(b, '#a8906f', '#9c8465'), false);
  for (const r of [d(56, 90, 25.4, 33.4), d(112, 126, 4, 26)]) lawn.flat(r, 0.04, true, 0xffffff, 3);
  lawn.mesh(b, forecourt(b, '#587f3b', '#507637'), false);
  // the kerb painted yellow, stones round the sign's island
  for (const [p, q] of [[39.4, 97]] as const) { box(plain, D, p, q, 0, 0.13, -2.4, -2.2, 0xd8a81e); solid(b, D, p, q, -2.4, -2.2, 0, 0.13, false); }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; const [x, z] = D.g(51.3 + s * 2.8 + chance(i, 1, 3) * 0.4, 0.6 + i * 1.36); if (!blocked(x + O.x, z + O.z, 0.8)) boulder(null, plain, x, z, 0.35 + chance(i, 2, 3) * 0.3, 0.3 + chance(i, 3, 3) * 0.3, [0xb89a7c, 0xa8866a, 0xc4a88c][i % 3], i); }
  const cars: LotCar[] = [];
  stalls(mark, cars, 20.6, 46.4, 18.6, 23.8, false, 3, blocked);
  stalls(mark, cars, 20.6, 46.4, 5.6, 10.8, true, 5, blocked);
  stalls(mark, cars, -30, 46, 44.8, 50, true, 8, blocked);
  stalls(mark, cars, 57, 90, 19.8, 25, false, 9, blocked);
  mark.mesh(b, forecourt(b, '#e8e6de', '#e8e6de'), false);
  plantLotCars(b, cars);
  yield 'sams town paving';
  const rows: number[] = [];
  const put = (kind: number, u: number, v: number, h: number): void => { const [x, z] = D.g(u, v); rows.push(kind, x + O.x, z + O.z, h); };
  // desert trees along the strip, brush and grasses between them
  for (let i = 0; i < 10; i++) if (Math.abs(-40 + i * 9 - 0) > 4) put(LEAF, -40 + i * 9, 33.6, 4.6 + chance(i, 1, 4) * 1.4);
  for (let i = 0; i < 44; i++) { const u = -43 + i * 2; if (Math.abs(u) > 1.6) put(SHRUB, u, 32 + (i % 3) * 1.4, 0.6 + chance(i, 2, 4) * 0.6); }
  // round bushes along the caboose, palms and yuccas behind them, trees at both ends
  for (let i = 0; i < 24; i++) { const u = 57.6 + i * 1.72; if (Math.abs(u - 70.4) < 1 || Math.abs(u - 58) < 1) continue; put(SHRUB, u, -5.5, 1.15); }
  for (const [u, v, h] of [[92.6, -8.4, 5.4], [95.4, -11, 7.6], [97.6, -7.4, 4.6]] as const) put(FAN, u, v, h);
  for (const [u, v] of [[44.6, -9.4], [57, -9.6], [64.4, -10.4], [68.6, -8.6]] as const) put(LEAF, u, v, 4.4 + chance(u, v, 2));
  for (let i = 0; i < 12; i++) put(SHRUB, 43 + (i % 6) * 4.4, i < 6 ? -11.8 : -7.4, 0.8);
  // the island of the sign, the lawns by the drive with square hedges and flowers
  for (let i = 0; i < 12; i++) put(i % 4 === 1 ? HEDGE : SHRUB, 50.4 + (i % 3) * 0.9, 2.5 + i * 2.9, i % 4 === 1 ? 1.1 : 0.9);
  for (const [u, v, h] of [[59, 31.6, 4.6], [73, 31.4, 5], [87, 31.4, 4.6], [119, 9, 4.6], [121, 20, 5]] as const) put(LEAF, u, v, h);
  for (let i = 0; i < 14; i++) { put(i % 5 === 2 ? HEDGE : SHRUB, 58 + i * 2.3, 27, i % 5 === 2 ? 1.2 : 0.8); }
  put(FAN, 104, -12, 9); put(FAN, 108, -16, 10.4); put(FAN, 47, 33.6, 8.6);
  // the white house's garden, the street's side, the pool's palms
  for (let i = 0; i < 9; i++) { const t = i / 8; put(i % 3 === 1 ? LEAF : SHRUB, 25 + t * 13, 0.2 - t * 15.4, i % 3 === 1 ? 3.6 : 0.9); }
  for (const [x, z, h] of [[10065, 273.6, 8.4], [10073.4, 278.2, 9.6], [10084.8, 287, 8.8], [10076.6, 300, 9.2], [10061.6, 279.4, 7.6]] as const) rows.push(FAN, x, z, h);
  for (let i = 0; i < 8; i++) rows.push(SHRUB, 10067.4 + i * 2.7, 271.8 + i * 2.42, 0.7);
  yield* plant(b, rows, O, blocked);
  for (const [u, v] of [[-16.6, 4], [16.8, 4.4], [-30.6, 4.4], [44, -4], [100.8, -4]] as const) lampPost(w, ...D.g(u, v), blocked);
  const at = (u: number, v: number, yaw: number): { x: number; y: number; z: number; yaw: number; pose: 'talk' } => { const [x, z] = D.g(u, v); return { x, y: 0, z, yaw: D.yaw + yaw, pose: 'talk' }; };
  standers(b, 'sam-front', [at(-6.6, 3, 0.4), at(-7.4, 3.6, 2.6), at(6.4, 3.1, -0.5), at(3.9, 2.4, 0.1), at(-24, 4.6, 2.2), at(-23, 4.8, -1.2), at(60.6, -17, 2.6), at(66.4, -16.4, -1.4), at(67.6, -16.6, 1.5), at(74, -3.4, 0.4), at(29, 0.6, 0.7)]);
  sitters(b, (q) => q.kind === 'lounger' || q.kind === 'chair' || q.kind === 'bench', (i) => i % 6 === 2);
  yield 'sams town grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  const up = { glow: 0xffd09a, night: 0.34, y: 0, reach: 6 };
  yield* hotel(w);
  yield* casino(w);
  yield* bingo(w);
  yield* manor(w);
  yield* w.lay({ up, night: 0.24 });
  yield* cover(w);
  yield* depot(w);
  yield* caboose(w, blocked);
  yield* w.lay({ up, night: 0.24 });
  yield* street(w);
  yield* bridge(w);
  yield* cinema(w);
  yield* w.lay({ up, night: 0.24 });
  yield* sign(w);
  yield* gate(w);
  yield* pools(w);
  yield* grounds(w, blocked);
  yield* w.lay({ up, night: 0.24 });
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 330000, geometryMB: 15, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
