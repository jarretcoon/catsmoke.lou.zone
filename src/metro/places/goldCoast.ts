// The Gold Coast on Flamingo Road, beside the Rio and the Palms, from photographs and the aerial: painted brick, white all over, under roofs of orange tile. The front is a row of
// porches on stout columns with ropes round their necks, arches below, balconies with amber windows above; between them stand bay towers with a tall window of colored glass each,
// tulips and lancets, over beams on columns. In the middle three arches with CASINO in gold over them, and a gable with a lily in its round window. East of it the white roof over the
// drive, four blind arches long, and the bridge to the big garage; behind it the hotel, ten floors of rooms in stacks, lit from the casino's roof. In front the low car park, the lot, and by the street the red board
// between yellow scrolls. Outlines, heights and what stands where: goldCoastPlan.ts; the door and the rooms: realMap/goldCoastFacts.ts. The photographs are in the notes, never here.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/goldCoastFacts.ts';
import { SLAB_FONT, words } from '../../districts/boneyardKit.ts';
import { flagpole, pierced, raised, shade, slope, surround } from '../../districts/civicKit.ts';
import type { Hole } from '../../districts/civicKit.ts';
import { Frame, arc, box, fence, hangCell, plate, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import { forecourt } from '../../districts/hallKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Ctx, Paint } from '../../districts/placeKit.ts';
import { BED, FAN, HEDGE, LEAF, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { COLORS, KIND_SHARE, STALL_W_M } from '../../districts/s2LotCarSelect.ts';
import type { LotCar } from '../../districts/s2LotCarSelect.ts';
import { plantLotCars } from '../../districts/s2LotCars.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { GOLD_COAST as W } from './goldCoastPlan.ts';
import { LOT_Y, UNDER_WATER, Works, archPane, deck, hip, inside, loungers, near, once, overLot, paintedBrick, plantRoom, pool } from './valleyKit.ts';
import type { Blocked, Uplight } from './valleyKit.ts';
import '../../world/goldCoastCatalogs';

const O = W.origin;
const X = (x: number): number => x - O.x;
const Z = (z: number): number => z - O.z;
const south = (z: number): Frame => new Frame(0, Z(z), 0);
const east = (x: number): Frame => new Frame(X(x), 0, Math.PI / 2);
const north = (z: number): Frame => new Frame(0, Z(z), Math.PI);
const west = (x: number): Frame => new Frame(X(x), 0, -Math.PI / 2);
const ROOF = new Frame(0, 0, 0);
const [WHITE, CAP, ROPE, TILE, STONE, WOOD, GOLD] = [0xe9e5dc, 0xf4f1ea, 0x8f7074, 0xc4775c, 0x9a9da0, 0x7a4a2c, 0xe0aa3c];
/** Up the columns: the foot of the arches, a balcony's floor, the top of its rail, the eave over it. */
const [SPRING, FLOOR, RAIL, EAVE] = [3.2, 6.3, 7.2, 9.5];
/** How far the porches stand out of the wall behind them. */
const OUT = 4.5;
let brick: Uplight['map'];
const up = (w: Works, glow: number, night: number, y: number, reach: number): Uplight => ({ glow, night, y, reach, map: (brick ??= paintedBrick(w.b)) });

// ---- colored glass

const roll = (i: number, j: number, s: number): number => { const q = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };
/** Panes in lead, `cols` across: every one a shade from `ground`, a border of small ones from `edge`. */
function leaded(g: Ctx, w: number, h: number, dark: boolean, cols: number, ground: readonly string[], edge: readonly string[], s: number): void {
  const a = w / cols;
  const rows = Math.round(h / a);
  const c = h / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const rim = i === 0 || i === cols - 1 || j === rows - 1;
    const list = rim ? edge : ground;
    fill(g, list[Math.floor(roll(i, j, s) * list.length)], i * a, j * c, a, c);
    fill(g, dark ? `rgba(255,240,190,${0.1 + roll(j, i, s) * 0.2})` : `rgba(20,20,30,${0.12 + roll(j, i, s) * 0.2})`, i * a, j * c, a, c);
  }
  g.strokeStyle = '#1c1614';
  g.lineWidth = 1.4;
  g.beginPath();
  for (let i = 1; i < cols; i++) { g.moveTo(i * a, 0); g.lineTo(i * a, h); }
  for (let j = 1; j < rows; j++) { g.moveTo(0, j * c); g.lineTo(w, j * c); }
  g.stroke();
}
const leaf = (g: Ctx, x: number, y: number, r: number, turn: number, thin: number, c: string): void => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.fillStyle = c;
  g.strokeStyle = '#1c1614';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(r * thin, -r * 0.5, 0, -r);
  g.quadraticCurveTo(-r * thin, -r * 0.5, 0, 0);
  g.fill();
  g.stroke();
  g.restore();
};
/** Cuts the picture to an arch and lays the wooden frame and the bars over it when `body` has painted. */
const inArch = (body: Paint, frame = '#3a3230'): Paint => (g, w, h, dark) => {
  const shape = (d: number): void => { g.beginPath(); g.moveTo(d, h - d); g.lineTo(d, w / 2); g.arc(w / 2, w / 2, w / 2 - d, Math.PI, 0); g.lineTo(w - d, h - d); g.closePath(); };
  g.save();
  shape(0);
  g.clip();
  body(g, w, h, dark);
  g.restore();
  g.strokeStyle = frame;
  g.lineWidth = 7;
  shape(3.5);
  g.stroke();
};
const PALETTES = [
  { ground: ['#f0c060', '#e8a040', '#f4d890', '#d8602c', '#efb050'], edge: ['#5a3a78', '#d84a2a', '#2f6a4a'], flower: '#d8283a', heart: '#ffe08a', leaf: '#3f7a3a' },
  { ground: ['#4fa06a', '#8cc890', '#3a7f8a', '#c8dca0', '#5aa8a0'], edge: ['#2a4a9a', '#e0b040', '#3a6a3a'], flower: '#e8a030', heart: '#fff0b0', leaf: '#235c34' },
  { ground: ['#f0a050', '#e07038', '#f6cf80', '#c8d890', '#ecb86a'], edge: ['#3a6a3a', '#8a2a5a', '#d8a030'], flower: '#c03a7a', heart: '#ffe0a0', leaf: '#4a8a3c' },
  { ground: ['#58b06c', '#a8d890', '#3a8a6a', '#e4dc90', '#6ab8a8'], edge: ['#a02a5a', '#d8b040', '#2a5a9a'], flower: '#d84a2a', heart: '#ffe890', leaf: '#1f5a38' },
] as const;
/** A tall window of a bay tower: flowers one over another on a stem, rays in its head. */
const tulips = (k: Kit, i: number) => once(k, `tulips${i % 4}`, 150, 330, inArch((g, w, h, dark) => {
  const p = PALETTES[i % 4];
  leaded(g, w, h, dark, 7, p.ground, p.edge, i);
  for (let q = 1; q < 9; q++) { g.save(); g.translate(w / 2, w / 2); g.rotate(-Math.PI / 2 + (q - 4.5) * 0.36); fill(g, q % 2 ? p.flower : p.heart, 0, -5, w / 2, 10); g.restore(); }
  g.strokeStyle = p.leaf;
  g.lineWidth = 6;
  g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, w * 0.6); g.stroke();
  for (const [y, r] of [[0.36, 34], [0.6, 40], [0.86, 30]] as const) {
    for (const s of [-1, 1]) { leaf(g, w / 2, y * h + 26, r * 1.25, s * 1.15, 0.36, p.leaf); leaf(g, w / 2, y * h + 40, r, s * 1.7, 0.3, p.leaf); }
    for (const t of [-1.1, -0.55, 0, 0.55, 1.1]) leaf(g, w / 2, y * h + 10, r * (1.05 - Math.abs(t) * 0.12), t, 0.5, p.flower);
    leaf(g, w / 2, y * h + 10, r * 0.55, 0, 0.5, p.heart);
  }
  g.fillStyle = 'rgba(30,22,20,0.9)';
  for (const y of [0.24, 0.49, 0.74]) g.fillRect(0, y * h, w, 4);
  for (const x of [1 / 3, 2 / 3]) g.fillRect(x * w - 2, w * 0.3, 4, h);
}));
/** The narrow ones: red above, blue and violet at the foot. */
const lancet = (k: Kit) => once(k, 'lancet', 46, 150, inArch((g, w, h, dark) => {
  leaded(g, w, h, dark, 3, ['#e8402a', '#f07030', '#d02a30', '#f4a040'], ['#c02428', '#e86030'], 5);
  leaded2(g, w, h, dark);
}));
function leaded2(g: Ctx, w: number, h: number, dark: boolean): void {
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) fill(g, ['#3a3ac0', '#8a2ab0', '#c02a70', '#e84a3a'][(i + j) % 4], (i * w) / 3 + 1, h * 0.62 + j * h * 0.095, w / 3 - 2, h * 0.095 - 2);
  if (dark) fill(g, 'rgba(255,220,190,0.18)', 0, 0, w, h);
}
/** Blue and white stars in squares: behind the arches, where one could think of a door. */
const star = (k: Kit, i: number) => once(k, `star${i % 2}`, 128, 96, (g, w, h, dark) => {
  fill(g, '#221c1a', 0, 0, w, h);
  const n = 4;
  const a = w / n;
  for (let j = 0; j < 3; j++) for (let q = 0; q < n; q++) {
    const [x, y] = [(q + 0.5) * a, (j + 0.5) * (h / 3)];
    fill(g, ['#2f58a8', '#3c78c0', '#28468c'][(q + j + i) % 3], q * a + 1, (j * h) / 3 + 1, a - 2, h / 3 - 2);
    for (let t = 0; t < 8; t++) leaf(g, x, y, t % 2 ? 11 : 15, (t * Math.PI) / 4, 0.3, t % 2 ? '#d86a5a' : '#e4eef6');
  }
  if (dark) fill(g, 'rgba(190,220,255,0.12)', 0, 0, w, h);
});
/** Behind the balconies: amber and red panes low and wide. */
const amber = (k: Kit, i: number) => once(k, `amber${i % 3}`, 120, 60, (g, w, h, dark) => {
  leaded(g, w, h, dark, 8, i % 3 === 1 ? ['#e8402a', '#f0602c', '#d02e2a'] : ['#e88a34', '#f0b050', '#d85a2c', '#f4cc78'], ['#a02a24', '#5a3a6a', '#e0a040'], i + 9);
  for (let q = 0; q < 4; q++) leaf(g, (q + 0.5) * (w / 4), h * 0.86, h * 0.62, 0, 0.42, q % 2 ? '#c83a2a' : '#f6d890');
  for (let q = 0; q <= 2; q++) fill(g, '#2a201c', (q * (w - 4)) / 2, 0, 4, h);
  fill(g, '#2a201c', 0, 0, w, 3);
  fill(g, '#2a201c', 0, h - 3, w, 3);
});
/** The round window in the gable: a lily with its leaves on a pond of amber. */
const lily = (k: Kit) => once(k, 'lily', 220, 214, inArch((g, w, h, dark) => {
  leaded(g, w, h, dark, 8, ['#f0b848', '#e8903a', '#f6dc90', '#eca850'], ['#3a5a9a', '#b8405a', '#4a8a4a'], 3);
  for (let q = 1; q < 12; q++) { g.save(); g.translate(w / 2, w / 2); g.rotate(-Math.PI / 2 + (q - 6) * 0.27); fill(g, q % 2 ? '#3f7fae' : '#f4e0a0', w * 0.34, -8, w * 0.17, 16); g.restore(); }
  for (const s of [-1, 1]) { leaf(g, w / 2, h * 0.92, 96, s * 1.32, 0.55, '#3a7a3a'); leaf(g, w / 2, h * 0.8, 84, s * 0.95, 0.45, '#5a9a46'); leaf(g, w / 2 + s * 34, h * 0.96, 60, s * 0.5, 0.5, '#2f6a34'); }
  for (const [t, r] of [[-1.25, 66], [1.25, 66], [-0.8, 78], [0.8, 78], [-0.38, 86], [0.38, 86], [0, 90]] as const) leaf(g, w / 2, h * 0.72, r, t, 0.46, Math.abs(t) < 0.5 ? '#d84a92' : '#b02a70');
  leaf(g, w / 2, h * 0.72, 40, 0, 0.6, '#ffe48a');
  g.fillStyle = 'rgba(30,22,20,0.9)';
  g.fillRect(0, h * 0.5, w, 4);
  g.fillRect(w * 0.27, h * 0.2, 4, h);
  g.fillRect(w * 0.71, h * 0.2, 4, h);
}));
/** Two rooms' windows in white bars; the curtains half drawn in some, the light on in a few. */
const rooms = (k: Kit, i: number) => once(k, `rooms${i % 7}`, 116, 48, (g, w, h, dark) => {
  fill(g, '#e8e4da', 0, 0, w, h);
  for (const [n, x] of [[0, 3], [1, w / 2 + 2]] as const) {
    const lit = dark && (i * 5 + n * 3) % 7 === 0;
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, lit ? '#ffd890' : dark ? '#10131a' : '#56646e');
    wash.addColorStop(1, lit ? '#c88a44' : dark ? '#0a0c11' : '#232a30');
    g.fillStyle = wash;
    g.fillRect(x, 3, w / 2 - 5, h - 6);
    const cloth = lit ? 'rgba(255,236,200,0.7)' : dark ? 'rgba(80,76,74,0.35)' : 'rgba(196,186,170,0.75)';
    const open = 0.16 + ((i * 3 + n) % 4) * 0.09;
    fill(g, cloth, x, 3, (w / 2 - 5) * open, h - 6);
    fill(g, cloth, x + (w / 2 - 5) * (1 - open), 3, (w / 2 - 5) * open, h - 6);
    fill(g, '#dcd8ce', x + (w / 2 - 5) / 2 - 1, 3, 2, h - 6);
  }
});
/** The three glazed doors of dark wood, gold plates at their feet. */
const doors: Paint = (g, w, h, dark) => {
  fill(g, '#4a2a18', 0, 0, w, h);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const [x, a] = [(i * w) / n + 4, w / n - 8];
    fill(g, '#7c4826', x, h * 0.16, a, h * 0.84);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) fill(g, dark ? ['#ffd88a', '#f0b860', '#ffe6a8'][(r + c + i) % 3] : '#3c4a4c', x + 5 + (c * (a - 8)) / 2, h * (0.2 + r * 0.155), (a - 12) / 2, h * 0.135);
    fill(g, '#d8a640', x + 2, h * 0.9, a - 4, h * 0.08);
    fill(g, '#e8c060', i % 2 ? x + 3 : x + a - 7, h * 0.5, 4, h * 0.16);
  }
  fill(g, '#d8a640', 0, h * 0.13, w, h * 0.02);
  type(g, 'WELCOME', w / 2, h * 0.07, w * 0.4, h * 0.075, { color: '#f2cf74' });
};
/** What stands beside the doors under the arches of the middle: wood below, panes above, a plant behind them. No door. */
const panel = (k: Kit) => once(k, 'panel', 150, 96, (g, w, h, dark) => {
  fill(g, '#5a3420', 0, 0, w, h);
  for (let i = 0; i < 3; i++) { const x = 5 + (i * (w - 5)) / 3; const a = (w - 5) / 3 - 5; fill(g, dark ? '#e8a850' : '#46565a', x, 6, a, h * 0.6); fill(g, dark ? '#7a5a2a' : '#2f4a34', x + a * 0.3, h * 0.24, a * 0.4, h * 0.44); fill(g, '#7c4826', x, h * 0.72, a, h * 0.22); fill(g, '#5a3420', x + 5, h * 0.76, a - 10, h * 0.14); }
});

// ---- pieces of the front

/** A stout round column on a swelling foot, two ropes round its neck, a square head. */
function column(w: Works, F: Frame, u: number, v: number, y1: number, r = 0.62): void {
  const { lit, plain, b } = w;
  const [x, z] = F.g(u, v);
  lit.post(x, z, r * 1.32, 0, 0.42, WHITE, 12, r * 1.18);
  lit.post(x, z, r * 1.12, 0.42, y1 - 0.5, WHITE, 12, r * 0.94);
  for (const y of [y1 - 1.1, y1 - 0.62]) plain.post(x, z, r * 1.08, y, y + 0.14, ROPE, 12, r * 1.08);
  box(lit, F, u - r * 1.25, u + r * 1.25, y1 - 0.42, y1, v - r * 1.25, v + r * 1.25, WHITE);
  b.collider(x - r, x + r, z - r, z + r, 0, y1);
}
/** A small grey tile on its corner in the painted brick. */
const chip = (w: Works, F: Frame, u: number, y: number, v: number, r = 0.27): void => plate(w.plain, F, [[u, y - r], [u + r, y], [u, y + r], [u - r, y]], v + 0.03, STONE);
/** Beams' ends under an eave, and the lath between them. */
function brackets(f: Faces, F: Frame, u0: number, u1: number, y: number, v: number, deep = 0.8, step = 1.5): void {
  const n = Math.max(1, Math.round((u1 - u0) / step));
  for (let i = 0; i <= n; i++) { const u = u0 + 0.2 + ((u1 - u0 - 0.4) * i) / n; box(f, F, u - 0.12, u + 0.12, y - 0.34, y, v, v + deep, CAP); }
}
/** A tiled roof that leans on the wall at v 0: its eave at `out`, hips at both ends. */
function pent(w: Works, F: Frame, u0: number, u1: number, out: number, y: number, rise: number, over = 0.85, back = 0): void {
  const [a, c, e] = [u0 - over, u1 + over, out + over];
  const i = Math.min(e - back, (c - a) / 2);
  slope(w.roof, F, [[a, y, e], [c, y, e]], [[a + i, y + rise, back], [c - i, y + rise, back]], TILE);
  slope(w.roof, F, [[c, y, e], [c, y, back]], [[c - i, y + rise, back], [c - i, y + rise, back]], TILE);
  slope(w.roof, F, [[a, y, back], [a, y, e]], [[a + i, y + rise, back], [a + i, y + rise, back]], TILE);
  box(w.plain, F, a, c, y - 0.2, y, back, e, CAP);
}
/** A rail of white balusters between two columns. */
function rail(f: Faces, F: Frame, u0: number, u1: number, y: number, v: number): void {
  box(f, F, u0, u1, y + 0.78, y + 0.92, v - 0.12, v + 0.12, CAP);
  box(f, F, u0, u1, y, y + 0.12, v - 0.1, v + 0.1, CAP, false);
  const n = Math.max(1, Math.round((u1 - u0) / 0.34));
  for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / n; box(f, F, u - 0.07, u + 0.07, y + 0.12, y + 0.78, v - 0.07, v + 0.07, CAP, false); }
}

interface Porch { n: number; out?: number; /** Arches between the columns, or beams. */ arch?: boolean; ends?: readonly [boolean, boolean]; /** What shines behind the balcony. */ glass?: number; /** A second roof under the balcony (the big porch in the middle of the west half). */ apron?: boolean; bare?: boolean }
/** A porch two floors high: columns and arches with blue glass behind them, over them a balcony between square piers, a rail, amber windows, a roof of tile. */
function porch(w: Works, F: Frame, u0: number, u1: number, o: Porch): void {
  const { b, k, lit, plain } = w;
  const { n, out = OUT, arch = true, ends = [true, true], glass = 0, apron = false, bare = false } = o;
  const lift = apron ? 1.9 : 0;
  const [T, bay, mid, half] = [0.9, (u1 - u0 - 1.3) / n, (u0 + u1) / 2, (u1 - u0) / 2];
  const at = (i: number): number => u0 + 0.65 + i * bay;
  const wide = bay - 1.3;
  const spring = arch ? SPRING : 4.3;
  const holes: Hole[] = Array.from({ length: n }, (_, i) => ({ u: at(i + 0.5), w: wide, y0: spring, y1: arch ? spring + wide / 2 : spring + 0.02, arch }));
  const back = F.turn(mid, out - T, 2);
  if (arch) {
    pierced(lit, F, u0, u1, spring, FLOOR, holes, out, WHITE, T);
    pierced(lit, back, -half, half, spring, FLOOR, holes.map((h) => ({ ...h, u: mid - h.u })), 0, WHITE, 0.01);
    for (const h of holes) surround(plain, F, h, 0.24, out, 0.09, ROPE);
    for (let i = 1; i < n; i++) chip(w, F, at(i), spring + 1.5, out);
  } else box(lit, F, u0, u1, spring, FLOOR, out - T, out, WHITE);
  for (let i = 0; i <= n; i++) column(w, F, at(i), out - T / 2, spring);
  for (const [s, open] of ends.entries()) {
    const E = F.turn(s ? u1 : u0, out / 2, s ? 1 : 3);
    const h: Hole = { u: s ? -0.35 : 0.35, w: out - 2.2, y0: spring, y1: arch ? spring + (out - 2.2) / 2 : spring + 0.02, arch };
    if (open) { pierced(lit, E, -out / 2, out / 2, spring, FLOOR, arch ? [h] : [], 0, WHITE, 0.5); if (arch) surround(plain, E, h, 0.24, 0, 0.09, ROPE); }
  }
  // the ceiling of the porch, a lamp in every bay, colored glass behind it
  sheetOf(plain, F, [u0, FLOOR - 0.25, 0], [u1, FLOOR - 0.25, 0], [u1, FLOOR - 0.25, out - T], [u0, FLOOR - 0.25, out - T], 0xd8dcc8);
  for (let i = 0; i < n; i++) {
    const [x, z] = F.g(at(i + 0.5), out * 0.45);
    k.lamp.post(x, z, 0.16, FLOOR - 1.05, FLOOR - 0.7, 0xf4ecc0, 8, 0.22);
    k.metal.post(x, z, 0.03, FLOOR - 0.7, FLOOR - 0.25, 0x4a3a34, 5);
    if (bare) continue;
    const a = Math.min(2.9, wide * 0.7);
    box(lit, F, at(i + 0.5) - a / 2 - 0.2, at(i + 0.5) + a / 2 + 0.2, 0.75, 1, 0, 0.35, CAP);
    hangCell(k.art, star(k, i), F, at(i + 0.5), 1.05, a, a * 0.75, 0.06);
  }
  // the balcony
  const y0 = FLOOR + lift;
  const [rise, eave] = [apron ? 0.3 : 0, EAVE + lift];
  const v = apron ? out - 1.7 : out;
  if (apron) {
    box(lit, F, u0, u1, FLOOR, FLOOR + 0.35, 0, out, WHITE);
    pent(w, F, u0, u1, out, FLOOR + 0.35, 1.75, 0.9, v - 0.6);
    brackets(plain, F, u0 - 0.5, u1 + 0.5, FLOOR + 0.18, out, 0.7);
    box(lit, F, u0 + 0.6, u1 - 0.6, FLOOR, y0 + 0.4, 0, v, WHITE);
  } else {
    box(plain, F, u0 - 0.18, u1 + 0.18, FLOOR - 0.3, FLOOR - 0.12, 0, v + 0.18, CAP);
    box(plain, F, u0 - 0.3, u1 + 0.3, FLOOR - 0.12, FLOOR + 0.12, 0, v + 0.3, CAP);
    for (let u = u0 + 0.2; u < u1; u += 0.7) box(plain, F, u, u + 0.28, FLOOR - 0.46, FLOOR - 0.3, v, v + 0.16, CAP, false);
  }
  const [p0, p1] = apron ? [u0 + 1, u1 - 1] : [u0 + 0.65, u1 - 0.65];
  const pier = (i: number): number => p0 + ((p1 - p0) * i) / n;
  for (let i = 0; i <= n; i++) {
    const u = pier(i);
    box(lit, F, u - 0.5, u + 0.5, y0, eave - 0.1, v - 0.95, v - 0.05, WHITE, false);
    box(lit, F, u - 0.62, u + 0.62, eave - 0.5, eave - 0.1, v - 1.05, v + 0.07, CAP);
    box(plain, F, u - 0.54, u + 0.54, eave - 0.78, eave - 0.64, v - 0.99, v - 0.01, ROPE);
    if (i === n) continue;
    rail(plain, F, u + 0.5, pier(i + 1) - 0.5, y0 + 0.12 + rise, v - 0.5);
    const a = Math.min(3.6, (p1 - p0) / n - 1);
    hangCell(k.art, amber(k, glass), F, (u + pier(i + 1)) / 2, y0 + 1.3, a, a * 0.5, 0.05);
    k.lamp.box(...F.p((u + pier(i + 1)) / 2, eave - 0.28, v * 0.5), 0.34, 0.06, 0.34, F.yaw, 0xffe9b8);
  }
  for (const s of [0, 1]) { const E = F.turn(s ? p1 + 0.5 : p0 - 0.5, 0, s ? 1 : 3); const [a, c] = s ? [-v + 0.95, 0] : [0, v - 0.95]; rail(plain, E, a, c, y0 + 0.12 + rise, -0.5); }
  box(lit, F, p0 - 0.55, p1 + 0.55, eave - 0.1, eave + 0.35, 0, v + 0.05, CAP);
  brackets(plain, F, p0 - 0.4, p1 + 0.4, eave + 0.55, v + 0.05, 0.7);
  pent(w, F, p0 - 0.55, p1 + 0.55, v, eave + 0.55, 1.7);
  solid(b, F, u0, u1, 0, out, FLOOR - 0.6, FLOOR + 0.4);
  solid(b, F, p0 - 0.5, p1 + 0.5, 0, v, FLOOR, eave + 1.6);
}

/** A bay that stands out of the wall on a stepped foot: its tall window of colored glass in two mouldings, tile on its head. */
function bayTower(w: Works, F: Frame, u: number, glass: number, y0 = 4.4, y1 = 13.3, wide = 5.2, out = 1.5): void {
  const { b, k, lit, plain } = w;
  const h: Hole = { u, w: 2.9, y0: y0 + 1.2, y1: y0 + 7.6, arch: true };
  for (const [d, y, t] of [[0.55, -0.55, 0.3], [0.25, -0.25, 0.25]] as const) box(lit, F, u - wide / 2 - 0.3 + d, u + wide / 2 + 0.3 - d, y0 + y, y0 + y + t, 0, out + 0.3 - d, CAP);
  pierced(lit, F, u - wide / 2, u + wide / 2, y0, y1, [h], out, WHITE, 0.32);
  wall(lit, F, u + wide / 2, out, u + wide / 2, -0.4, y0, y1, WHITE);
  wall(lit, F, u - wide / 2, -0.4, u - wide / 2, out, y0, y1, WHITE);
  box(plain, F, u - wide / 2 - 0.12, u + wide / 2 + 0.12, y0 + 0.05, y0 + 0.4, 0, out + 0.14, CAP);
  hangCell(k.art, tulips(k, glass), F, u, h.y0, h.w, h.y1 - h.y0, out - 0.3);
  surround(lit, F, h, 0.5, out, 0.18, CAP, 0.4);
  surround(plain, F, h, 0.14, out, 0.24, ROPE);
  for (const s of [-1, 1]) { box(plain, F, u + s * 2.25 - 0.32, u + s * 2.25 + 0.32, h.y1 - 1.45, h.y1 - 1.2, out, out + 0.2, CAP); chip(w, F, u + s * 2.1, y1 - 1.5, out, 0.2); }
  hip(w, F, u - wide / 2, u + wide / 2, -1.6, out, y1 + 0.6, 1.35, { over: 1.05, tile: TILE, trim: CAP });
  k.lamp.box(...F.p(u, y0 - 0.62, out * 0.6), 0.7, 0.08, 0.3, F.yaw, 0xffe9b8);
  solid(b, F, u - wide / 2, u + wide / 2, 0, out, y0 - 0.5, y1);
}
/** A narrow arched window with a sill. */
function slit(w: Works, F: Frame, u: number, y: number, v = 0): void {
  const h: Hole = { u, w: 1.15, y0: y, y1: y + 3.7, arch: true };
  hangCell(w.k.art, lancet(w.k), F, u, y, h.w, 3.7, v + 0.04);
  surround(w.lit, F, h, 0.2, v, 0.14, CAP);
  box(w.plain, F, u - 0.95, u + 0.95, y - 0.35, y - 0.05, v, v + 0.45, CAP);
  w.k.lamp.box(...F.p(u, y - 0.4, v + 0.25), 0.4, 0.06, 0.2, F.yaw, 0xffe9b8);
}
/** Brown beams across two long ones, on three columns: the roof over the walk between two porches. */
function pergola(w: Works, F: Frame, u0: number, u1: number, v = 2.9, n = 2): void {
  for (let i = 0; i <= n; i++) column(w, F, u0 + 0.7 + ((u1 - u0 - 1.4) * i) / n, v, 3, 0.55);
  for (const q of [v - 0.35, v + 0.35]) box(w.plain, F, u0, u1, 3, 3.26, q - 0.09, q + 0.09, 0x6e4a44);
  const m = Math.round((u1 - u0) / 0.62);
  for (let i = 0; i <= m; i++) { const u = u0 + 0.1 + ((u1 - u0 - 0.2) * i) / m; box(w.plain, F, u - 0.07, u + 0.07, 3.26, 3.48, 0, v + 1, 0x7a544c); }
  solid(w.b, F, u0, u1, v - 0.5, v + 0.5, 3, 3.5);
}

/** The way in: three high arches, the word in gold over them, a long roof; over that a gable with the lily, and a wing with red windows on both sides of it. */
function middle(w: Works, F: Frame, m: number): void {
  const { b, k, lit, plain } = w;
  const [out, T, half, bay, spring, top] = [5.6, 1, 10.1, 6.2, 3.3, 8.9];
  const holes: Hole[] = [-1, 0, 1].map((i) => ({ u: m + i * bay, w: 5.1, y0: spring, y1: spring + 2.55, arch: true }));
  pierced(lit, F, m - half, m + half, spring, top, holes, out, WHITE, T);
  pierced(lit, F.turn(m, out - T, 2), -half, half, spring, top - 0.4, holes.map((h) => ({ ...h, u: m - h.u })), 0, WHITE, 0.01);
  for (const h of holes) { surround(plain, F, h, 0.3, out, 0.1, ROPE); surround(plain, F, { ...h, w: h.w + 0.95, y1: h.y1 + 0.475 }, 0.1, out, 0.06, 0xb7a3a4); }
  for (const q of [-1.5, -0.5, 0.5, 1.5]) { column(w, F, m + q * bay, out - T / 2, spring, 0.7); if (Math.abs(q) < 1) chip(w, F, m + q * bay, 5.5, out); }
  for (const s of [-1, 1]) {
    chip(w, F, m + s * 9.3, 6.6, out);
    const E = F.turn(m + s * half, out / 2, s > 0 ? 1 : 3);
    const h: Hole = { u: -s * 0.4, w: 2.9, y0: spring, y1: spring + 1.45, arch: true };
    pierced(lit, E, -out / 2, out / 2, spring, top, [h], 0, WHITE, 0.6);
    surround(plain, E, h, 0.24, 0, 0.09, ROPE);
    // wood and glass beside the doors
    hangCell(k.art, panel(k), F, m + s * bay, 0.02, 5, 2.9, 0.06);
    box(lit, F, m + s * bay - 2.6, m + s * bay + 2.6, 2.95, 3.2, 0, 0.3, CAP);
  }
  hangCell(k.art, k.art.cell(190, 170, doors), F, m, 0.02, DOOR.half * 2 + 0.5, DOOR.h + 0.15, 0.08);
  box(lit, F, m - 2.1, m + 2.1, DOOR.h + 0.2, DOOR.h + 0.5, 0, 0.35, CAP);
  sheetOf(plain, F, [m - half, top - 0.4, 0], [m + half, top - 0.4, 0], [m + half, top - 0.4, out - T], [m - half, top - 0.4, out - T], 0xd9d5c4);
  for (const h of holes) { const [x, z] = F.g(h.u, 2.4); k.metal.post(x, z, 0.03, 6.3, top - 0.4, 0x4a3a34, 5); k.lamp.post(x, z, 0.3, 5.5, 6.2, 0xffe6ac, 8, 0.36); k.metal.post(x, z, 0.4, 6.2, 6.4, 0x6a4a34, 8, 0.05); }
  // CASINO between scrolls, tubes of gold
  raised(k, F, words('CASINO', SLAB_FONT, 5.9, 1.15, 0.12), m, 7, out + 0.12, 0.16, 0xffc048, 0x8a5a1a, k.glow);
  for (const s of [-1, 1]) {
    const curl = (q: number, y: number, r: number, a0: number, a1: number): void => { const l = arc(m + s * q, y, r, r, a0, a1, 7).map(([u, t]) => (s > 0 ? [u, t] : [2 * (m - q) - u, t]) as P2); for (let i = 1; i < l.length; i++) k.glow.bar(F.p(l[i - 1][0], l[i - 1][1], out + 0.2), F.p(l[i][0], l[i][1], out + 0.2), 0.1, 0xffb840); };
    curl(3.9, 6.85, 0.42, -0.6, 3.6);
    curl(4.6, 6.7, 0.3, 2.6, 6.6);
    curl(3.6, 6.4, 0.3, 0.4, 4.2);
  }
  box(plain, F, m - half - 0.2, m + half + 0.2, top, top + 0.25, 0, out + 0.2, CAP);
  brackets(plain, F, m - half, m + half, top + 0.6, out, 0.9, 1.25);
  pent(w, F, m - half, m + half, out, top + 0.6, 1.8, 1.1, 1.4);
  solid(b, F, m - half, m + half, 0, out, spring + 2.6, top + 1.2);
  // the upper house
  const v = 2.6;
  const [y0, wing] = [10.4, 13.4];
  for (const s of [-1, 1]) {
    const [a, c] = s > 0 ? [m + 3.4, m + 8.9] : [m - 8.9, m - 3.4];
    box(lit, F, a, c, y0 - 1.4, wing, -3, v - 1.5, WHITE);
    for (const q of [4.3, 8.3]) { box(lit, F, m + s * q - 0.6, m + s * q + 0.6, y0 - 0.6, wing, v - 1.6, v - 0.2, WHITE, false); box(lit, F, m + s * q - 0.75, m + s * q + 0.75, wing - 0.5, wing - 0.1, v - 1.7, v - 0.05, CAP); }
    for (const [y, i] of [[y0 + 0.6, 1], [y0 + 1.7, 1]] as const) hangCell(k.art, amber(k, i), F, m + s * 6.3, y, 1.9, 0.92, v - 1.46);
    box(lit, F, a - 0.2, c + 0.2, wing - 0.1, wing + 0.3, -3, v, CAP);
    pent(w, F, a, c, v, wing + 0.3, 2, 0.8, -1);
  }
  const g: Hole = { u: m, w: 4.4, y0: 11.1, y1: 15.4, arch: true };
  pierced(lit, F, m - 3.5, m + 3.5, y0 - 0.8, 16.4, [g], v + 0.6, WHITE, 0.4);
  hangCell(k.art, lily(k), F, m, g.y0, g.w, g.y1 - g.y0, v + 0.24);
  surround(lit, F, g, 0.42, v + 0.6, 0.16, CAP, 0.4);
  surround(plain, F, g, 0.13, v + 0.6, 0.22, ROPE);
  for (const s of [-1, 1]) { wall(lit, F, s > 0 ? m + 3.5 : m - 3.5, s > 0 ? v + 0.6 : -3, s > 0 ? m + 3.5 : m - 3.5, s > 0 ? -3 : v + 0.6, y0 - 0.8, 16.4, WHITE); chip(w, F, m + s * 2.7, 15.6, v + 0.6, 0.22); }
  plate(lit, F, [[m - 3.5, 16.4], [m + 3.5, 16.4], [m, 18]], v + 0.6, WHITE);
  plate(lit, F.turn(m, -3, 2), [[-3.5, 13], [3.5, 13], [3.5, 16.4], [0, 18], [-3.5, 16.4]], 0, WHITE);
  for (const s of [-1, 1]) {
    const [e, r]: [number, number] = [m + s * 4.2, 16.08];
    const [lo, hi]: [readonly [P3, P3], readonly [P3, P3]] = s > 0 ? [[[e, r, v + 1.2], [e, r, -3.3]], [[m, 18.25, v + 1.2], [m, 18.25, -3.3]]] : [[[e, r, -3.3], [e, r, v + 1.2]], [[m, 18.25, -3.3], [m, 18.25, v + 1.2]]];
    slope(w.roof, F, lo, hi, TILE);
    const [p, q] = [F.p(e, r, v + 1.2), F.p(m, 18.25, v + 1.2)];
    const [t, d] = [F.p(e, r - 0.32, v + 1.2), F.p(m, 17.93, v + 1.2)];
    if (s > 0) plain.quad(t, p, q, d, CAP, 0, 0, 0, 0); else plain.quad(p, t, d, q, CAP, 0, 0, 0, 0);
    sheetOf(plain, F, s > 0 ? [m, 17.93, -3.3] : [e, r - 0.2, -3.3], s > 0 ? [e, r - 0.2, -3.3] : [m, 17.93, -3.3], s > 0 ? [e, r - 0.2, v + 1.2] : [m, 17.93, v + 1.2], s > 0 ? [m, 17.93, v + 1.2] : [e, r - 0.2, v + 1.2], CAP);
  }
  for (const q of [-5.6, 0, 5.6]) k.lamp.box(...F.p(m + q, y0 + 0.5, v + 1.2), 0.5, 0.12, 0.3, F.yaw, 0xffe2a0);
  solid(b, F, m - 3.5, m + 3.5, -3, v + 0.6, 9, 17);
  solid(b, F, m - 8.9, m + 8.9, -3, v, 9, wing + 0.6);
}

// ---- the whole front, from Valley View to the drive

function* front(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const S = south(W.wall);
  const V = south(W.westWall);
  // the walls behind it all, a band of moulding along their top
  const u = (x: number): number => X(x);
  pierced(lit, S, u(-1907.7), u(-1727.2), 0, W.top, [], 0, WHITE);
  wall(lit, V, u(-1959.6), 0, u(-1907.7), 0, 0, W.top, WHITE);
  const back = west(-1907.7);
  wall(lit, back, Z(W.westWall), 0, Z(W.wall), 0, 0, W.top, WHITE);
  for (const [F, a, c] of [[S, u(-1907.7), u(-1727.2)], [V, u(-1959.6), u(-1907.7)], [back, Z(W.westWall), Z(W.wall)], [west(-1959.6), Z(-228), Z(W.westWall)]] as const) {
    box(plain, F, a, c, W.top - 0.7, W.top - 0.45, 0, 0.16, CAP);
    box(plain, F, a, c, W.top - 0.1, W.top + 0.15, -0.35, 0.28, CAP);
  }
  yield 'gold coast front walls';
  // the western stretch
  porch(w, V, u(-1964), u(-1949.5), { n: 2, arch: false, glass: 0, out: 4.4, ends: [true, true] });
  bayTower(w, V, u(-1935.5), 0);
  porch(w, V, u(-1925), u(-1909.4), { n: 2, arch: false, glass: 0, out: 4.4, ends: [true, true] });
  pergola(w, V, u(-1947.6), u(-1940.4), 2.2, 1);
  yield* w.lay({ up: up(w, 0xffe2b4, 0.36, 0, 9), night: 0.22 });
  // the front proper
  bayTower(w, S, u(-1895), 1);
  pergola(w, S, u(-1905.6), u(-1898.4), 2.9, 1);
  slit(w, S, u(-1885), 7);
  slit(w, S, u(-1878), 7);
  pergola(w, S, u(-1889), u(-1874.4));
  bayTower(w, S, u(-1869.8), 2);
  yield 'gold coast bays';
  porch(w, S, u(-1859), u(-1837), { n: 4, glass: 1, apron: true });
  bayTower(w, S, u(-1826.4), 3);
  slit(w, S, u(-1821.4), 7);
  pergola(w, S, u(-1835.4), u(-1821), 2.9, 2);
  yield* w.lay({ up: up(w, 0xffe6c0, 0.36, 0, 9), night: 0.22 });
  porch(w, S, u(-1819), u(-1798.4), { n: 4, ends: [true, false] });
  middle(w, S, u(DOOR.x));
  yield* w.lay({ up: up(w, 0xffdca8, 0.42, 0, 11), night: 0.24 });
  porch(w, S, u(-1775.6), u(-1757), { n: 4, ends: [false, true] });
  bayTower(w, S, u(-1749.8), 1);
  slit(w, S, u(-1755.2), 7);
  slit(w, S, u(-1744.6), 7);
  pergola(w, S, u(-1756.4), u(-1743.6), 2.9, 2);
  yield 'gold coast east half';
  // the corner: three wide arches to the street, three up the side to the drive
  porch(w, S, u(-1742.8), u(-1722.7), { n: 3, ends: [true, false] });
  const E = east(-1727.2);
  wall(lit, E, -Z(-152), 0, -Z(-170.3), 0, 0, W.top, WHITE);
  porch(w, E, -Z(-152), -Z(-170.2), { n: 3, ends: [false, true] });
  yield* w.lay({ up: up(w, 0xffd2a4, 0.42, 0, 9), night: 0.22 });
  // the walls that no porch hides: the side to Wynn Road, with its own small porch and bay
  const Q = west(-1959.6);
  wall(lit, Q, Z(-228), 0, Z(W.westWall), 0, 0, W.top, WHITE);
  porch(w, Q, Z(-194), Z(-180), { n: 2, arch: false, out: 4.2 });
  bayTower(w, Q, Z(-210), 2);
  for (const z of [-222, -200.5, -174]) slit(w, Q, Z(z), 6.4);
  const N = north(-228);
  wall(lit, N, -X(-1881), 0, -X(-1959.6), 0, 0, W.top, WHITE);
  box(plain, N, -X(-1881), -X(-1959.6), W.top - 0.1, W.top + 0.15, -0.35, 0.28, CAP);
  yield* w.lay({ up: up(w, 0xffe2b4, 0.3, 0, 9), night: 0.2 });
}

// ---- the low roofs behind it

function* roofs(w: Works): Generator<string> {
  const { b, lit, plain } = w;
  const ring = near(W.casino, O);
  footprintColliders(b, ring, 0, W.top);
  plain.flat(ring, W.top - 0.6, true, 0xcfc6b4);
  // the parapet from inside
  for (const [x0, x1, z0, z1] of [[-1959.6, -1907.7, -167, -166.6], [-1907.7, -1727.2, -152.4, -152], [-1959.6, -1959.2, -228, -166.6], [-1908.1, -1907.7, -166.6, -152]] as const) box(plain, ROOF, X(x0), X(x1), W.top - 0.6, W.top + 0.1, Z(z0), Z(z1), 0xddd8cc, false);
  // the east half stands a little higher and is white; a tan hall in the west half; the plant along the north edge
  for (const [x0, x1, z0, z1, y, c] of [[-1829, -1731, -227.6, -156.6, W.topEast, 0xe6e3dc], [-1957, -1831, -214, -181, W.topWest, 0xc9bda8], [-1902, -1878, -181, -160, W.top + 1.4, 0xc4b9a6]] as const) {
    box(lit, ROOF, X(x0), X(x1), W.top - 0.6, y, Z(z0), Z(z1), WHITE, false);
    box(plain, ROOF, X(x0), X(x1), y + 0.01, y + 0.03, Z(z0), Z(z1), c, false);
    for (const [a, q, r, t] of [[x0, x1, z0, z0 + 0.35], [x0, x1, z1 - 0.35, z1], [x0, x0 + 0.35, z0, z1], [x1 - 0.35, x1, z0, z1]] as const) box(plain, ROOF, X(a), X(q), y, y + 0.5, Z(r), Z(t), CAP, false);
    b.collider(X(x0), X(x1), Z(z0), Z(z1), W.top, y);
  }
  // rows of cooling machines, where the aerial has them
  for (let i = 0; i < 13; i++) { const x = -1953 + i * 9.4; box(plain, ROOF, X(x), X(x) + 5.4, W.top - 0.4, W.top + 1.9, Z(-225.6), Z(-218.4), i % 3 ? 0x9da3a6 : 0x868c90, false); box(plain, ROOF, X(x) + 0.7, X(x) + 4.7, W.top + 1.9, W.top + 2.3, Z(-224.4), Z(-219.6), 0x6c7276, false); }
  const hall = (x0: number, x1: number, z0: number, z1: number): P2[] => [[X(x0), Z(z0)], [X(x1), Z(z0)], [X(x1), Z(z1)], [X(x0), Z(z1)]];
  plantRoom(plain, hall(-1827, -1733, -225, -159), W.topEast, 34, 11);
  plantRoom(plain, hall(-1900, -1880, -179, -162), W.top + 1.4, 3, 5);
  plantRoom(plain, hall(-1876, -1834, -179, -156), W.top - 0.6, 3, 29);
  plantRoom(plain, hall(-1955, -1912, -180, -169), W.top - 0.6, 5, 17);
  // pipes over the roofs
  for (const [x0, x1, z0, z1, y] of [[-1950, -1834, -197.2, -196.9, W.topWest], [-1893.2, -1892.9, -213, -183, W.topWest], [-1816, -1760, -190.2, -189.9, W.topEast], [-1791.2, -1790.9, -224, -170, W.topEast]] as const) box(plain, ROOF, X(x0), X(x1), y + 0.12, y + 0.4, Z(z0), Z(z1), 0xb4b0a6);
  yield* w.lay({ up: up(w, 0xffe2b4, 0.12, 0, 9), night: 0.12 });
}

// ---- the hotel

function face(w: Works, F: Frame, u0: number, u1: number, s: 1 | -1, seed: number): void {
  const { k, lit, plain } = w;
  const { stacks: q, stair, floors, floor, foot, eave } = W;
  // the middles of the stacks, from the stair outwards; one narrow one on either side of it
  const mids: [number, number][] = [
    ...Array.from({ length: q.nWest }, (_, i): [number, number] => [X(q.west - i * q.stepWest), 4.2]), [X(stair.x0 - 2), 2.1],
    ...Array.from({ length: q.nEast }, (_, i): [number, number] => [X(q.east + i * q.step * 0.985), 4.2]), [X(stair.x1 + 2), 2.1],
  ];
  const cols = mids.map(([m, a]): [number, number] => [s * m, a]).sort((a, c) => a[0] - c[0]);
  const DEEP = 0.35;
  let at = u0;
  for (const [i, [m, a]] of [...cols, [u1 + 1, 2] as [number, number]].entries()) {
    const end = i === cols.length ? u1 : m - a / 2;
    wall(lit, F, at, 0, end, 0, 0, eave, WHITE);
    if (i === cols.length) break;
    wall(lit, F, end, 0, end, -DEEP, 0, eave, WHITE);
    wall(lit, F, m + a / 2, -DEEP, m + a / 2, 0, 0, eave, WHITE);
    for (let f = 0; f < floors; f++) {
      const y = foot + f * floor;
      const c = rooms(k, Math.floor(roll(i, f, seed) * 7));
      const cell = a > 3 ? c : { ...c, u1: (c.u0 + c.u1) / 2 };
      hangCell(k.art, cell, F, m, y + 0.85, a, 1.62, -DEEP + 0.02);
      wall(lit, F, m - a / 2, -DEEP + 0.12, m + a / 2, -DEEP + 0.12, y - (f ? floor - 2.47 : 2.1), y + 0.85, shade(WHITE, 0.95));
    }
    wall(lit, F, m - a / 2, -DEEP + 0.12, m + a / 2, -DEEP + 0.12, foot + floors * floor - 0.45, eave, shade(WHITE, 0.95));
    at = m + a / 2;
  }
}
function* hotel(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const { tower: T, stair: Q, eave, stairEave, floors, floor, foot } = W;
  face(w, south(T.z1), X(T.x0), X(T.x1), 1, 3);
  yield 'gold coast hotel, south';
  face(w, north(T.z0), -X(T.x1), -X(T.x0), -1, 8);
  yield 'gold coast hotel, north';
  // the blank ends, a column of small windows up the stairs in each, louvres beside them
  for (const [F, a, c, s] of [[west(T.x0), Z(T.z0), Z(T.z1), 1], [east(T.x1), -Z(T.z1), -Z(T.z0), -1]] as const) {
    wall(lit, F, a, 0, c, 0, 0, eave, WHITE);
    const m = (a + c) / 2 + s * 4.6;
    for (let f = 0; f < floors; f++) {
      const y = foot + f * floor;
      box(plain, F, m - 0.62, m + 0.62, y + 0.7, y + 1.95, 0, 0.05, 0x23282c, false);
      box(plain, F, m - 0.75, m + 0.75, y + 0.55, y + 0.7, 0, 0.14, CAP);
      for (const q of [0.4, 0.95, 1.5]) box(plain, F, m - s * 1.9 - 0.45, m - s * 1.9 + 0.45, y + q, y + q + 0.34, 0, 0.04, 0xc9c3b6, false);
    }
    box(plain, F, a, c, eave - 1.2, eave - 0.95, 0, 0.14, CAP);
  }
  const [x0, x1, z0, z1] = [X(T.x0), X(T.x1), Z(T.z0), Z(T.z1)];
  hip(w, ROOF, x0, x1, z0, z1, eave, 1.5, { over: 0.9, tile: TILE, trim: CAP, flat: 0.8 });
  // the stair tower through it
  const [s0, s1] = [X(Q.x0), X(Q.x1)];
  const mid = (s0 + s1) / 2;
  for (const [F, m] of [[south(T.z1), mid], [north(T.z0), -mid]] as const) {
    const half = (s1 - s0) / 2;
    box(lit, F, m - half, m + half, 0, stairEave, -1, 1.1, WHITE, false);
    for (let f = 0; f < floors + 2; f++) {
      const y = foot + f * floor;
      if (y + 2.4 > stairEave - 1) break;
      hangCell(k.art, rooms(k, f * 3 + 1), F, m, y + 0.85, 2.9, 1.5, 1.14);
      box(plain, F, m - 1.7, m + 1.7, y + 0.65, y + 0.85, 1.1, 1.26, CAP);
    }
    for (const q of [-1, 1]) box(plain, F, m + q * 2.2 - 0.2, m + q * 2.2 + 0.2, foot, stairEave - 1.2, 1.1, 1.25, CAP, false);
  }
  box(lit, ROOF, s0, s1, eave, stairEave, z0 - 1.1, z1 + 1.1, WHITE, false);
  hip(w, ROOF, s0, s1, z0 - 1.1, z1 + 1.1, stairEave, 1.7, { over: 1, tile: TILE, trim: CAP, flat: 0.45 });
  k.metal.post(mid, Z(-240), 0.14, stairEave + 1.7, stairEave + 14, 0xd8d8d4, 6, 0.05);
  k.glow.post(mid, Z(-240), 0.16, stairEave + 14, stairEave + 14.3, 0xff4030, 6);
  // the plant on its roof, and the letters above the eave that photographs from the air show, lying down on the frame behind the edge
  plantRoom(plain, [[x0 + 5, z0 + 5], [s0 - 3, z0 + 5], [s0 - 3, z1 - 5], [x0 + 5, z1 - 5]], eave + 1.7, 5, 41);
  plantRoom(plain, [[s1 + 3, z0 + 5], [x1 - 5, z0 + 5], [x1 - 5, z1 - 5], [s1 + 3, z1 - 5]], eave + 1.7, 4, 43);
  b.collider(x0, x1, z0, z1, 0, eave + 1.6);
  b.collider(s0, s1, z0 - 1.1, z1 + 1.1, 0, stairEave + 1.5);
  yield* w.lay({ up: up(w, 0xfff0dc, 0.4, 12.6, 26), night: 0.2 });
}

// ---- the roof over the drive, the bridge to the garage

function* cover(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const [C, L, B] = [W.cover, W.lantern, W.bridge];
  const [x0, x1, z0, z1] = [X(C.x0), X(C.x1), Z(C.z0), Z(C.z1)];
  box(lit, ROOF, x0, x1, C.y0, C.y1, z0, z1, WHITE, false);
  sheetOf(plain, ROOF, [x0, C.y0, z0], [x1, C.y0, z0], [x1, C.y0, z1], [x0, C.y0, z1], 0xd9d5c8);
  // four blind arches along the street side, three on the outer one
  for (const [F, a, c, n] of [[south(C.z1), x0, x1, 4], [east(C.x1), -z1, -z0, 4]] as const) for (let i = 0; i < n; i++) {
    const s = (c - a) / n;
    const h: Hole = { u: a + (i + 0.5) * s, w: s - 1.2, y0: C.y0 + 0.9, y1: C.y0 + 0.9 + (s - 1.2) * 0.5, arch: true };
    const rim = arc(h.u, h.y0, h.w / 2, h.w / 2, 0, Math.PI, 12);
    plate(lit, F, rim, 0.03, shade(WHITE, 0.9));
    surround(plain, F, { ...h, y0: h.y0 }, 0.26, 0, 0.12, ROPE);
    chip(w, F, a + i * s + (i ? 0 : 0.5), C.y0 + 3.4, 0);
    k.lamp.box(...F.p(h.u, C.y0 + 0.75, 0.35), 0.8, 0.1, 0.3, F.yaw, 0xffc890);
    box(plain, F, h.u - 0.7, h.u + 0.7, C.y0 + 0.5, C.y0 + 0.7, 0, 0.5, CAP);
  }
  for (const F of [south(C.z1), east(C.x1), north(C.z0)]) { const [a, c] = F.yaw === 0 ? [x0, x1] : F.yaw > 3 ? [-x1, -x0] : [-z1, -z0]; box(plain, F, a, c, C.y0, C.y0 + 0.4, 0, 0.18, CAP); }
  hip(w, ROOF, x0 + 0.4, x1, z0, z1, C.y1, 1.3, { over: 0.8, tile: TILE, trim: CAP, flat: 0.82 });
  // the lantern: a row of yellow windows under its own tile
  const [l0, l1, m0, m1] = [X(L.x0), X(L.x1), Z(L.z0), Z(L.z1)];
  box(lit, ROOF, l0, l1, C.y1, 14, m0, m1, WHITE, false);
  const yellow = once(k, 'lantern', 200, 34, (g, u, h, dark) => { fill(g, '#efe9da', 0, 0, u, h); for (let i = 0; i < 10; i++) { fill(g, dark ? (i % 4 ? '#ffd23c' : '#ffe88a') : '#c8b878', (i * u) / 10 + 2, 3, u / 10 - 4, h - 6); fill(g, '#efe9da', (i * u) / 10 + u / 20 - 0.8, 3, 1.6, h - 6); } });
  for (const [F, m, l] of [[south(L.z1), (l0 + l1) / 2, l1 - l0], [north(L.z0), -(l0 + l1) / 2, l1 - l0], [east(L.x1), -(m0 + m1) / 2, m1 - m0], [west(L.x0), (m0 + m1) / 2, m1 - m0]] as const) hangCell(k.art, yellow, F, m, 12.2, l - 0.8, 1.3, 0.05);
  hip(w, ROOF, l0, l1, m0, m1, 14.2, 1.7, { over: 1, tile: TILE, trim: CAP, flat: 0.5 });
  b.collider(x0, x1, z0, z1, C.y0, C.y1 + 1);
  b.collider(l0, l1, m0, m1, C.y1, 15.6);
  // columns along its outer side, half ones on the casino's wall, lamps in the ceiling
  const E = east(C.x1);
  for (let i = 0; i < 4; i++) column(w, E, -z1 + 1.4 + (i * (z1 - z0 - 2.8)) / 3, -1.2, C.y0, 0.75);
  const K = east(-1721.4);
  wall(lit, K, -Z(-170.3), 0, -Z(-227.8), 0, 0, W.top, WHITE);
  box(plain, K, -Z(-198), -Z(-227.8), W.top - 0.1, W.top + 0.15, -0.35, 0.28, CAP);
  wall(lit, south(-170.3), X(-1727.2), 0, X(-1721.4), 0, 0, W.top, WHITE);
  for (const z of [-174.4, -181.2, -188, -194.6]) {
    box(lit, K, -Z(z) - 1.9, -Z(z) + 1.9, 0.6, 0.85, 0, 0.3, CAP);
    hangCell(k.art, star(k, 1), K, -Z(z), 0.95, 3.4, 2.5, 0.06);
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) k.lamp.box(x0 + 4 + i * 6.4, C.y0 - 0.04, z0 + 4 + j * 6.6, 1.1, 0.06, 1.1, 0, i % 2 ? 0xffe0a8 : 0xffedcc);
  b.light(0xffd8a0, 9, 26, (x0 + x1) / 2, C.y0 - 0.6, (z0 + z1) / 2, 0);
  yield 'gold coast drive roof';
  // the bridge: on two pairs of columns, a row of windows, tile
  const [g0, g1, h0, h1] = [X(B.x0), X(B.x1), Z(B.z0), Z(B.z1)];
  box(lit, ROOF, g0, g1, 5.4, 9.4, h0, h1, WHITE);
  for (const [F, s] of [[north(B.z0), -1], [south(B.z1), 1]] as const) for (let i = 0; i < 6; i++) {
    const u = s * (g0 + 4 + i * 6.7);
    if (s > 0 && u < x1) continue;
    hangCell(k.art, amber(k, 0), F, u, 6.5, 3.4, 1.6, 0.05);
    box(plain, F, u - 1.95, u + 1.95, 6.2, 6.42, 0, 0.2, CAP);
  }
  hip(w, ROOF, g0, g1 - 0.4, h0, h1, 9.4, 1.8, { over: 0.8, tile: TILE, trim: CAP, flat: 0.3 });
  b.collider(g0, g1, h0, h1, 5.4, 10.6);
  for (const z of [B.z0 + 1.2, B.z1 - 1.2]) column(w, ROOF, X(-1684), Z(z), 5.4, 0.7);
  yield* w.lay({ up: up(w, 0xffcf9c, 0.36, 0, 12), night: 0.2 });
}

// ---- the low car park, the lot, the cars

/** Cars in a row of stalls, about two in three taken: nose to `yaw`. */
function row(cars: LotCar[], x0: number, x1: number, z: number, yaw: number, seed: number, o: { y?: number; full?: number; blocked?: Blocked } = {}): void {
  const n = Math.floor((x1 - x0) / STALL_W_M);
  for (let i = 0; i < n; i++) {
    const [a, c, d] = [roll(i, seed, 1), roll(i, seed, 2), roll(i, seed, 3)];
    if (a > (o.full ?? 0.68)) continue;
    const [x, q] = [x0 + (i + 0.5) * STALL_W_M, z + (d - 0.5) * 0.35];
    if (o.blocked?.(x, q, 2.4)) continue;
    cars.push({ x: X(x), z: Z(q), yaw: yaw + (c > 0.82 ? Math.PI : 0) + (d - 0.5) * 0.03, kind: c < KIND_SHARE[0] ? 0 : c < 0.92 ? 1 : 3, color: COLORS[Math.floor(roll(seed, i, 7) * COLORS.length)], ...(o.y === undefined ? {} : { y: o.y }) });
  }
}
/** The white lines between the stalls of a row, `deep` metres long. */
function stalls(f: Faces, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const n = Math.floor((x1 - x0) / STALL_W_M);
  for (let i = 0; i <= n; i++) { const x = X(x0 + i * STALL_W_M); f.flat([[x - 0.06, Z(z0)], [x + 0.06, Z(z0)], [x + 0.06, Z(z1)], [x - 0.06, Z(z1)]], y, true, 0xffffff); }
}
/** A lamp of the lot: two flat heads on a square pole in a round foot. */
function pole(w: Works, x: number, z: number, y0 = 0, tall = 8.4): void {
  const { k, b } = w;
  k.plain.post(X(x), Z(z), 0.34, y0, y0 + 0.85, 0xd8d4ca, 10);
  k.metal.post(X(x), Z(z), 0.09, y0 + 0.85, y0 + tall, 0x5a4c44, 4);
  for (const s of [-1, 1]) { k.metal.box(X(x) + s * 0.75, y0 + tall, Z(z), 1.1, 0.24, 0.6, 0, 0x5a4c44); k.lamp.box(X(x) + s * 0.8, y0 + tall - 0.14, Z(z), 0.8, 0.04, 0.44, 0, 0xffd9a0); }
  b.collider(X(x) - 0.3, X(x) + 0.3, Z(z) - 0.3, Z(z) + 0.3, y0, y0 + tall);
}

function* parking(w: Works, blocked: Blocked): Generator<string> {
  const { b, k, lit, plain } = w;
  const D = W.deck;
  const [x0, x1, z0, z1] = [-1963.8, -1808.1, -130.4, -92.3];
  const cars: LotCar[] = [];
  // the deck on its columns, the dark floor under it seen between them, a white wall round the top
  b.collider(X(x0), X(x1), Z(z0), Z(z1), 0, D);
  for (const [F, a, c, open] of [[south(z1), X(x0), X(x1), true], [east(x1), -Z(z1), -Z(z0), true], [north(z0), -X(x1), -X(x0), false], [west(x0), Z(z0), Z(z1), false]] as const) {
    wall(lit, F, a, 0, c, 0, D - 0.45, D + 1, WHITE);
    box(plain, F, a, c, D + 1, D + 1.12, -0.24, 0.06, CAP);
    wall(plain, F.at((a + c) / 2, -0.24), (c - a) / 2, 0, -(c - a) / 2, 0, D, D + 1, 0xd8d4c8);
    if (open) {
      const n = Math.round((c - a) / 8.2);
      box(lit, F, a, c, 0, 0.9, -0.2, 0, WHITE, false);
      for (let i = 0; i < n; i++) {
        const u = a + ((c - a) * i) / n;
        const s = (c - a) / n;
        box(lit, F, u - 0.35, u + 0.35, 0, D - 0.45, -0.3, 0.12, WHITE, false);
        hangCell(k.art, once(k, `under${i % 3}`, 160, 34, (g, q, h, dark) => {
          const wash = g.createLinearGradient(0, 0, 0, h);
          wash.addColorStop(0, dark ? '#4a3a24' : '#17181a');
          wash.addColorStop(1, dark ? '#6a5230' : '#34363a');
          g.fillStyle = wash;
          g.fillRect(0, 0, q, h);
          for (let j = 0; j < 4; j++) { const t = 12 + j * 38 + (i % 3) * 5; fill(g, dark ? '#2a2118' : ['#5a6068', '#6a4a44', '#4a5a6a', '#74726c'][(i + j) % 4], t, h * 0.42, 27, h * 0.4); fill(g, dark ? '#171310' : '#23282c', t + 5, h * 0.24, 16, h * 0.22); }
          if (dark) for (let j = 0; j < 4; j++) fill(g, '#ffe6b0', 20 + j * 38, 1, 16, 2.4);
        }), F, u + s / 2, 0.9, s - 0.7, D - 1.35, -0.14);
        if (F.yaw === 0 && i % 4 === 1) hangCell(k.art, once(k, `banner${(i >> 2) % 3}`, 150, 40, (g, q, h) => { const [t, r, c1, c2] = ([['70 LANES', 'BOWL ALL NIGHT', '#8a1f24', '#ffd35a'], ['PING PANG PONG', 'DIM SUM 10 TO 3', '#b03a20', '#fff0c0'], ['BINGO', 'EVERY 2 HOURS', '#20487a', '#ffe08a']] as const)[(i >> 2) % 3]; fill(g, c1, 0, 0, q, h); fill(g, c2, 3, 3, q - 6, 1.6); fill(g, c2, 3, h - 4.6, q - 6, 1.6); type(g, t, q / 2, h * 0.38, q * 0.84, h * 0.42, { color: c2 }); type(g, r, q / 2, h * 0.75, q * 0.7, h * 0.2, { color: '#ffffff' }); }), F, u + s / 2, 1.05, s - 1.6, 1.8, 0.06);
      }
    }
  }
  const floor = new Faces();
  floor.flat([[X(x0), Z(z0)], [X(x1), Z(z0)], [X(x1), Z(z1)], [X(x0), Z(z1)]], D, true, 0xffffff, 0.9);
  floor.mesh(b, forecourt(b, '#8d8a84', '#7c7973'), false);
  // the way up at the west end, a wall beside it, the arm down: the deck is full
  const N = west(x0);
  box(plain, N, Z(-128.6), Z(-121.4), 0, 2.9, 0, 0.05, 0x1a1a1c, false);
  hangCell(k.art, k.art.cell(170, 34, (g, q, h, dark) => { fill(g, '#efeade', 0, 0, q, h); type(g, 'FULL', q * 0.24, h / 2, q * 0.4, h * 0.7, { color: dark ? '#ff4a3a' : '#c02a22' }); type(g, 'USE VALLEY VIEW GARAGE', q * 0.71, h / 2, q * 0.5, h * 0.3, { color: '#3a3430' }); }), N, Z(-125), 2.95, 7.2, 1.45, 0.08);
  box(plain, N, Z(-128.4), Z(-121.8), 1, 1.14, 0.5, 0.6, 0xf2f0ea);
  for (let i = 0; i < 5; i++) box(plain, N, Z(-128 + i * 1.3), Z(-127.4 + i * 1.3), 0.99, 1.15, 0.49, 0.61, 0xd03a2a);
  box(plain, N, Z(-121.8), Z(-121.2), 0, 1.3, 0.3, 0.8, 0xe8c040);
  solid(b, N, Z(-128.6), Z(-121.2), 0, 0.8, 0, 1.3);
  // the stair in its white house on the hotel's side
  const S = north(z0);
  const m = -X(-1877);
  box(lit, S, m - 1.9, m + 1.9, 0, D + 3.4, -3.4, 0.5, WHITE, false);
  hip(w, S, m - 1.9, m + 1.9, -3.4, 0.5, D + 3.4, 0.9, { over: 0.55, tile: TILE, trim: CAP });
  hangCell(k.art, archCell(k), S, m, 0.5, 1.5, 2.6, 0.56);
  solid(b, S, m - 1.9, m + 1.9, -0.1, 0.5, 0, D + 3.4);
  const lines = new Faces();
  for (const [a, c, y] of [[-129.6, -124.6, 0], [-114.6, -109.6, 1], [-109.6, -104.6, 2], [-98.2, -93.2, 3]] as const) {
    const [p, q] = y === 0 || y === 3 ? [-1950, -1811] : [-1948, -1818];
    stalls(lines, p, q, a, c, D + 0.02);
    row(cars, p, q, (a + c) / 2, y % 2 ? 0 : Math.PI, 31 + y, { y: D, full: 0.6 });
  }
  for (const x of [-1934, -1902, -1870, -1838]) pole(w, x, -109.6, D, 7);
  yield 'gold coast deck';
  // the lot between the drive to the door and the garage, the one beyond the sign
  for (const [L, s] of [[W.lot, 50], [W.lotEast, 70]] as const) {
    const [a, c] = [L.x0 + 5.6, L.x1 - 3.4];
    // (the loop round the eastern lot bends in at its west end: that row stands closer to the kerb)
    const near = s === 70 ? 0.8 : 0;
    for (const [p, q, i] of [[-130 - near, -125 - near, 0], [-117, -112, 1], [-112, -107, 2], [-96, -91, 3]] as const) {
      if (s === 70 && i === 1) continue;
      stalls(lines, a, c, p, q, 0.012);
      row(cars, s === 70 ? a + 15 : a, c, (p + q) / 2, i % 2 ? 0 : Math.PI, s + i, { blocked, full: s === 70 ? 0.24 : 0.7 });
    }
  }
  for (const [x, z] of [[-1764, -112], [-1738, -112], [-1712, -112], [-1640, -112], [-1614, -112]] as const) if (!blocked(x, z, 0.6)) pole(w, x, z);
  lines.mesh(b, forecourt(b, '#e8e6de', '#e8e6de'), false);
  plantLotCars(b, cars);
  yield 'gold coast cars';
}
/** The bar at the wall of the pool house: a counter of blue tile under a striped awning, its keeper, five stools. */
function poolBar(w: Works, H: Frame, m: number): void {
  const { b, k, plain } = w;
  box(plain, H, m - 2.1, m + 2.1, 0, 1.04, 1.1, 1.6, 0x3c7f92);
  for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) box(plain, H, m - 2.05 + i * 0.375, m - 1.72 + i * 0.375, 0.08 + j * 0.32, 0.36 + j * 0.32, 1.6, 1.62, [0x4f9aae, 0x2f6d86, 0x74b4c0, 0xd8cda8][(i * 3 + j * 5) % 4], false);
  box(plain, H, m - 2.25, m + 2.25, 1.04, 1.12, 1, 1.78, 0x6e4a30);
  solid(b, H, m - 2.1, m + 2.1, 1.1, 1.6, 0, 1.1);
  for (const y of [1.3, 1.8]) box(plain, H, m - 1.2, m + 1.2, y, y + 0.05, 0, 0.26, 0x6e4a30);
  for (let i = 0; i < 16; i++) box(plain, H, m - 1.1 + (i % 8) * 0.31, m - 1.01 + (i % 8) * 0.31, i < 8 ? 1.35 : 1.85, (i < 8 ? 1.35 : 1.85) + 0.26 + (i % 3) * 0.05, 0.08, 0.17, [0x3f7a4a, 0xb8862c, 0x8c2f2a, 0xd8d4c4, 0x2a5a8a][i % 5], false);
  for (let i = 0; i < 10; i++) { const u = m - 2.5 + i * 0.5; for (const back of [false, true]) slope(plain, H, back ? [[u + 0.5, 2.42, 2.3], [u, 2.42, 2.3]] : [[u, 2.42, 2.3], [u + 0.5, 2.42, 2.3]], back ? [[u + 0.5, 3, 0.05], [u, 3, 0.05]] : [[u, 3, 0.05], [u + 0.5, 3, 0.05]], i % 2 ? 0xf2efe6 : 0xc85a3c); box(plain, H, u, u + 0.5, 2.2, 2.42, 2.28, 2.31, i % 2 ? 0xf2efe6 : 0xc85a3c, false); }
  for (const u of [m - 2.44, m + 2.44]) { box(plain, H, u - 0.04, u + 0.04, 0, 2.42, 2.2, 2.28, 0xe8e4da); solid(b, H, u - 0.06, u + 0.06, 2.18, 2.3, 0, 2.4); }
  hangCell(k.art, k.art.cell(200, 40, (g, x, y, dark) => { fill(g, dark ? '#123a48' : '#1f5a70', 0, 0, x, y); type(g, 'POOL BAR', x / 2, y / 2, x * 0.84, y * 0.62, { color: '#ffe2a0' }); }), H, m, 2.52, 2.6, 0.5, 1.96);
  for (let i = 0; i < 5; i++) {
    const [x, z] = H.g(m - 1.7 + i * 0.85, 2.05);
    plain.post(x, z, 0.05, 0, 0.72, 0xd8d4c8, 6);
    plain.post(x, z, 0.19, 0.72, 0.8, 0xc85a3c, 12);
    b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: H.yaw + Math.PI, furniture: true, reach: 1.4 });
  }
  const at = (u: number, v: number): [number, number, number] => { const [x, z] = H.g(u, v); return [x, 0, z]; };
  b.shopSpots.push({ kind: 'bar', catalog: 'gc-pool', position: b.toWorld(...at(m - 1.4, 2.7)), end: b.toWorld(...at(m + 1.4, 2.7)), radius: 2, label: 'The pool bar (Gold Coast)', hint: 'a piña colada with its umbrella, a bucket of lagers, two fish tacos' });
  const [x, y, z] = at(m + 0.5, 0.62);
  standers(b, 'gc-pool', [{ x, y, z, yaw: H.yaw, pose: 'talk' }]);
}

const archCell = (k: Kit) => once(k, 'kioskarch', 60, 104, archPane({ frame: '#7a4a2c', cols: 2, rows: 3, fan: 4, day: ['#6b7a80', '#2c3438'], lit: ['#ffdc9c', '#c88a48'] }));

// ---- the pool behind the hotel's west end

function* garden(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const G = W.garden;
  const s = (x0: number, x1: number, z0: number, z1: number): P2[] => [[X(x0), Z(z0)], [X(x1), Z(z0)], [X(x1), Z(z1)], [X(x0), Z(z1)]];
  deck(b, s(G.x0, G.x1, G.z0, G.z1), 0.03, '#d6c6ac', '#b9a78c', 2.4, UNDER_WATER);
  pool(b, 'the Gold Coast pool', [near(W.pool, O)], { rim: 0xeae4d6 });
  yield 'gold coast pool';
  // the house at the foot of the hotel, the white pavilion with its round corner
  const H = west(-1887.4);
  box(lit, H, Z(-249.4), Z(-236.6), 0, 3.1, -6.4, 0, WHITE, false);
  hip(w, H, Z(-249.4), Z(-236.6), -6.4, 0, 3.4, 1.5, { over: 0.8, tile: TILE, trim: CAP });
  for (const z of [-246, -240.2]) { hangCell(k.art, amber(k, 0), H, Z(z), 1.1, 2.4, 1.2, 0.05); box(plain, H, Z(z) - 1.4, Z(z) + 1.4, 0.85, 1.05, 0, 0.18, CAP); }
  solid(b, H, Z(-249.4), Z(-236.6), -6.4, 0, 0, 3.4);
  poolBar(w, H, Z(-243.1));
  const pav: P2[] = [[X(-1944), Z(-246)], [X(-1930), Z(-246)], ...arc(X(-1938), Z(-240), 9, 9, -0.7, 1.45, 8), [X(-1944), Z(-231)]];
  w.lit.prism(pav, 0, 3.5, WHITE);
  plain.prism(pav.map(([x, z]) => [x + (x > X(-1938) ? 0.4 : -0.4), z + (z > Z(-240) ? 0.4 : -0.4)] as P2), 3.5, 3.8, CAP, true);
  footprintColliders(b, pav, 0, 3.8);
  // beams on columns along the wall of the casino, chairs and tables under them
  const S = north(-228);
  for (let i = 0; i < 6; i++) column(w, S, -X(-1893 - i * 4.4), 3.4, 2.8, 0.34);
  for (const v of [3.2, 3.6]) box(plain, S, -X(-1892), -X(-1916), 2.8, 3.02, v - 0.07, v + 0.07, 0x6e4a44);
  for (let i = 0; i < 36; i++) box(plain, S, -X(-1892.2 - i * 0.67) - 0.05, -X(-1892.2 - i * 0.67) + 0.05, 3.02, 3.2, 0.1, 4.2, 0x7a544c);
  for (let i = 0; i < 4; i++) {
    const [x, z] = [X(-1896.4 - i * 5), Z(-230.6)];
    plain.post(x, z, 0.55, 0.72, 0.78, 0xf2efe6, 12);
    plain.post(x, z, 0.05, 0, 0.72, 0xd8d4c8, 6);
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 0.78, true);
    for (const a of [0.2, 2.3, 4.4]) {
      const F = new Frame(x + Math.sin(a) * 1.05, z + Math.cos(a) * 1.05, a + Math.PI);
      box(plain, F, -0.24, 0.24, 0.4, 0.46, -0.24, 0.24, 0xf2efe6);
      box(plain, F, -0.24, 0.24, 0.46, 0.95, -0.28, -0.22, 0xf2efe6);
      for (const [p, q] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) plain.box(F.g(p, q)[0], 0.2, F.g(p, q)[1], 0.04, 0.4, 0.04, F.yaw, 0xd8d4c8, false);
      b.seat({ kind: 'chair', x: F.x, y: 0, z: F.z, h: 0.46, yaw: F.yaw, furniture: true });
    }
  }
  yield 'gold coast pavilion';
  const beds: [number, number, number, boolean][] = [];
  for (let i = 0; i < 6; i++) beds.push([X(-1922 + i * 3.4), Z(-247.4), 0, i % 2 === 0]);
  for (let i = 0; i < 3; i++) beds.push([X(-1899.4), Z(-243 + i * 3.4), -Math.PI / 2, i === 1]);
  for (let i = 0; i < 2; i++) beds.push([X(-1925.4), Z(-238 + i * 3.4), Math.PI / 2, i === 0]);
  loungers(w, beds, 0xf0ede4, 0xc85a3c);
  // white bars round it; the gate stands open on the walk from the west side
  const o = { h: 1.6, gap: 0.16, bar: 0.03, c: 0xf0eee8 };
  fence(b, k.metal, [[X(-1957), Z(-229.2)], [X(-1957), Z(-234)]], o);
  fence(b, k.metal, [[X(-1957), Z(-237.4)], [X(-1957), Z(-251.6)], [X(-1882.4), Z(-251.6)]], o);
  for (const z of [-234, -237.4]) { box(lit, ROOF, X(-1957) - 0.3, X(-1957) + 0.3, 0, 2.1, Z(z) - 0.3, Z(z) + 0.3, WHITE, false); box(plain, ROOF, X(-1957) - 0.4, X(-1957) + 0.4, 2.1, 2.25, Z(z) - 0.4, Z(z) + 0.4, CAP); b.collider(X(-1957) - 0.3, X(-1957) + 0.3, Z(z) - 0.3, Z(z) + 0.3, 0, 2.2); }
  hangCell(k.art, k.art.cell(90, 60, (g, x, y) => { fill(g, '#f4f1ea', 0, 0, x, y); type(g, 'POOL', x / 2, y * 0.34, x * 0.7, y * 0.4, { color: '#2a6a9a' }); type(g, 'NO DIVING', x / 2, y * 0.72, x * 0.7, y * 0.18, { color: '#b0382a' }); }), west(-1957.3), Z(-233.4) - 1.2, 1.7, 0.9, 0.6, 0.02);
  yield* w.lay({ up: up(w, 0xffdca8, 0.34, 0, 5), night: 0.22 });
  sitters(b, (q) => q.kind === 'lounger' || q.kind === 'chair', (i) => i % 6 === 1);
}

// ---- the board by the street

const FIELD: P2[] = [[-9.4, 0.9], ...arc(-8.4, 0.95, 1, 0.95, Math.PI, Math.PI * 1.5, 4), ...arc(8.4, 0.95, 1, 0.95, -Math.PI / 2, 0, 4), ...arc(8.4, 6.05, 1, 0.95, 0, Math.PI / 2, 4), ...arc(-8.4, 6.05, 1, 0.95, Math.PI / 2, Math.PI, 4)];
function* sign(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const [cx, cz] = [X(W.sign.x), Z(W.sign.z)];
  const [y0, y1, y2] = [16.6, 8.7, 4.6];
  /** Scrolls that grow in from the edge over a red board of ribs. */
  const face = k.art.cell(520, 190, (g, u, h, dark) => {
    fill(g, dark ? '#d8301e' : '#8e2a34', 0, 0, u, h);
    for (let x = 0; x < u; x += 5) fill(g, dark ? 'rgba(255,120,70,0.35)' : 'rgba(40,8,14,0.3)', x, 0, 2, h);
    const ink = dark ? '#ffd23c' : '#e2b0a6';
    const curl = (x: number, y: number, r: number, a: number, turn: number): void => { g.beginPath(); for (let i = 0; i <= 16; i++) { const t = i / 16; const q = a + turn * t * 4.2; const d = r * (1 - t * 0.8); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * d, y + Math.sin(q) * d); } g.stroke(); };
    g.strokeStyle = g.fillStyle = ink;
    g.lineCap = 'round';
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
      g.save();
      g.translate(sx > 0 ? 0 : u, sy > 0 ? 0 : h);
      g.scale(sx, sy);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(u / 2, 0); g.quadraticCurveTo(u * 0.44, 15, u * 0.36, 11); g.quadraticCurveTo(u * 0.24, 6, u * 0.14, 24); g.quadraticCurveTo(u * 0.1, 40, 40, 36); g.quadraticCurveTo(22, 50, 26, h * 0.34); g.quadraticCurveTo(24, h * 0.46, 0, h / 2); g.fill();
      g.lineWidth = 9;
      curl(60, 40, 20, 3.6, 1);
      curl(118, 22, 15, 2.8, 1);
      curl(182, 16, 11, 2.6, 1);
      curl(27, 66, 14, 4.4, -1);
      curl(u * 0.44, 14, 12, 0.6, -1);
      g.restore();
    }
  });
  const bill = k.art.cell(380, 214, (g, u, h, dark) => {
    fill(g, '#0c0c10', 0, 0, u, h);
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, '#2a1a5a'); wash.addColorStop(0.55, '#a02a5a'); wash.addColorStop(1, '#f08a3a');
    g.fillStyle = wash;
    g.fillRect(8, 8, u - 16, h - 16);
    for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(255,220,150,0.1)'; g.beginPath(); g.moveTo(u / 2, h); g.lineTo(i * 36 - 20, 8); g.lineTo(i * 36 - 4, 8); g.fill(); }
    // ten pins and the ball
    for (const [i, x] of [-2, -1, 0, 1, 2].entries()) { const [px, py] = [u * 0.74 + x * 21, h * 0.72 - Math.abs(x) * 5]; g.fillStyle = '#fbf8f0'; g.beginPath(); g.ellipse(px, py, 8.5, 21, 0, 0, 7); g.ellipse(px, py - 25, 5.4, 9, 0, 0, 7); g.fill(); fill(g, '#d02a2a', px - 4.4, py - 20, 8.8, 3); void i; }
    g.fillStyle = '#1c2a6a'; g.beginPath(); g.arc(u * 0.55, h * 0.78, 25, 0, 7); g.fill();
    g.fillStyle = '#0c1030'; for (const [x, y] of [[-6, -9], [3, -11], [-1, -2]]) { g.beginPath(); g.arc(u * 0.55 + x, h * 0.78 + y, 3, 0, 7); g.fill(); }
    type(g, '70', u * 0.24, h * 0.42, u * 0.36, h * 0.46, { color: '#ffe27a' });
    type(g, 'LANES', u * 0.24, h * 0.76, u * 0.34, h * 0.17, { color: '#ffffff' });
    type(g, 'BOWLING CENTER', u * 0.68, h * 0.18, u * 0.5, h * 0.12, { color: '#ffffff' });
    if (!dark) fill(g, 'rgba(210,214,220,0.16)', 8, 8, u - 16, h - 16);
  });
  const letters = k.art.cell(460, 104, (g, u, h, dark) => {
    fill(g, dark ? '#fff6dc' : '#eceae2', 0, 0, u, h);
    for (let i = 1; i < 4; i++) fill(g, 'rgba(90,90,90,0.35)', 0, (i * h) / 4, u, 1.4);
    type(g, 'PRIME RIB & ALL THE GAMES YOU LIKE', u / 2, h * 0.29, u * 0.92, h * 0.3, { color: '#b02424' });
    type(g, 'BINGO  *  70 LANES  *  LOOSE CATS WELCOME', u / 2, h * 0.7, u * 0.92, h * 0.24, { color: '#1c1a1a' });
  });
  for (const s of [-1, 1]) box(lit, ROOF, cx - 0.75, cx + 0.75, 0, y0, cz + s * 5.4 - 0.75, cz + s * 5.4 + 0.75, WHITE, false);
  for (const F of [east(W.sign.x), west(W.sign.x)]) {
    const m = F.yaw > 0 ? -cz : cz;
    const at = (r: readonly P2[], d: number): P2[] => r.map(([u, y]) => [m + u * d, y0 + 3.5 + (y - 3.5) * (d > 1 ? 1.07 : 1)] as const);
    plate(lit, F, at(FIELD, 1.03), 1, CAP, 1.02, CAP, false);
    plate(plain, F, at(FIELD, 1.055), 0.8, 0xd8d2c6, 0.4, 0xd8d2c6, false);
    hangCell(k.art, face, F, m, y0 + 0.25, 18.4, 6.5, 1.04);
    raised(k, F, words('GOLD COAST', SLAB_FONT, 13.6, 2.7, 0.1, 200), m, y0 + 3.45, 1.1, 0.35, 0xffd23c, 0x9a4a3a);
    // arms from the posts to the board, the screen, the board of loose letters
    for (const q of [-1, 1]) { box(lit, F, m + q * 5.4 - 1.05, m + q * 5.4 + 1.05, y0 - 0.9, y0 - 0.45, -0.1, 0.95, CAP); box(lit, F, m + q * 5.4 - 0.95, m + q * 5.4 + 0.95, y1 - 1, y1 - 0.6, 0, 0.9, CAP); }
    box(plain, F, m - 6.2, m + 6.2, y1, y1 + 7.1, 0, 1, 0x3a2422);
    hangCell(k.art, bill, F, m, y1 + 0.3, 11.8, 6.5, 1.04);
    box(plain, F, m - 7.9, m + 7.9, y2, y2 + 3.8, 0, 1.05, 0xb06a4a);
    hangCell(k.art, letters, F, m, y2 + 0.28, 15.2, 3.24, 1.1);
  }
  for (const s of [-1, 1]) b.collider(cx - 0.8, cx + 0.8, cz + s * 5.4 - 0.8, cz + s * 5.4 + 0.8, 0, y0);
  b.collider(cx - 1.1, cx + 1.1, cz - 9.6, cz + 9.6, y2, y0 + 7.2);
  yield* w.lay({ up: up(w, 0xffd9a0, 0.3, 0, 12), night: 0.3 });
}

// ---- asphalt, walks, palms

function* grounds(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  const s = (x0: number, x1: number, z0: number, z1: number): P2[] => [[X(x0), Z(z0)], [X(x1), Z(z0)], [X(x1), Z(z1)], [X(x0), Z(z1)]];
  const [road, walk, soil, mark] = [new Faces(), new Faces(), new Faces(), new Faces()];
  const kerb = w.plain;
  for (const r of [s(-1978, -1682.6, -146.6, -88), s(-1964, -1907.7, -161.4, -146.6), s(-1978, -1964, -266, -146.6), s(-1721.4, -1682.6, -266, -146.6), s(-1964, -1721.4, -266, -253), s(-1684, -1592.5, -131.6, -88)]) road.flat(r, LOT_Y - 0.004, true, 0xffffff, 0.7);
  road.mesh(b, overLot(b, '#4b4b4e', '#464649'), false);
  // red pavers under the porches, a red kerb before them
  for (const r of [s(-1907.7, -1722.7, -152, -146.6), s(-1964, -1907.7, -166.6, -161.4), s(-1727.2, -1722, -170.3, -146.6), s(-1964, -1959.6, -228, -161.4)]) walk.flat(r, 0.02, true, 0xffffff, 1.2);
  walk.mesh(b, overLot(b, '#9c6a5c', '#7e5248'), false);
  const edge = (x0: number, x1: number, z0: number, z1: number, c = 0xb8584a): void => { box(kerb, ROOF, X(x0), X(x1), 0, 0.1, Z(z0), Z(z1), c, false); };
  for (const [a, c] of [[-1906, -1800], [-1774, -1724]] as const) edge(a, c, -146.7, -146.45);
  edge(-1963, -1909, -161.5, -161.25);
  // arrows in the drive to the door
  for (const [x, z] of [[-1792.6, -120], [-1785.4, -132]] as const) { mark.flat([[X(x) - 0.12, Z(z)], [X(x) + 0.12, Z(z)], [X(x) + 0.12, Z(z) + 2.6], [X(x) - 0.12, Z(z) + 2.6]], 0.02, true, 0xe8e6de); mark.flat([[X(x) - 0.55, Z(z)], [X(x), Z(z) - 1.2], [X(x) + 0.55, Z(z)]], 0.02, true, 0xe8e6de); }
  mark.mesh(b, overLot(b, '#ffffff', '#ffffff'), false);
  const rows: number[] = [];
  /** A bed between kerbs of white stone: earth, palms, shrubs. */
  const island = (x0: number, x1: number, z0: number, z1: number, h = 0.32): void => {
    if (blocked((x0 + x1) / 2, (z0 + z1) / 2, 0.8)) return;
    for (const [a, c, p, q] of [[x0, x1, z0, z0 + 0.25], [x0, x1, z1 - 0.25, z1], [x0, x0 + 0.25, z0, z1], [x1 - 0.25, x1, z0, z1]] as const) box(kerb, ROOF, X(a), X(c), 0, h, Z(p), Z(q), CAP, false);
    soil.flat(s(x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2), h - 0.06, true, 0xffffff, 2.2);
    b.collider(X(x0), X(x1), Z(z0), Z(z1), 0, h, false);
  };
  /** Fan palms in a crowd, every one its own height, as they stand before the front. */
  const crowd = (x: number, z: number, n: number, rx: number, rz: number, tall: number, sd: number): void => {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + sd; const [px, pz] = [x + Math.cos(a) * rx * (0.45 + roll(i, sd, 4) * 0.55), z + Math.sin(a) * rz * (0.45 + roll(i, sd, 5) * 0.55)]; rows.push(FAN, px, pz, tall * (0.72 + roll(i, sd, 6) * 0.42)); }
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + sd; rows.push(i % 2 ? BED : SHRUB, x + Math.cos(a) * rx * 0.8, z + Math.sin(a) * rz * 0.8, i % 2 ? 0.8 : 0.6); }
  };
  for (const [x, half, n, t, sd] of [[-1908.6, 3.2, 5, 10.5, 1], [-1864.4, 3, 5, 10, 2], [-1831.6, 3.4, 6, 10.5, 3], [-1798.6, 2.4, 5, 11.4, 4], [-1775.4, 2.4, 5, 11, 5], [-1739, 2.6, 4, 10, 6], [-1719.6, 2.6, 5, 10.6, 7]] as const) {
    const z = x === -1719.6 ? -146.4 : -145.2;
    island(x - half, x + half, z - 1.5, z + 1.5);
    crowd(x, z, n, half - 0.9, 0.8, t, sd);
  }
  // the beds between the drives and the lots, along Flamingo, round the sign
  for (const [x0, x1, z0, z1] of [[-1806.6, -1799.4, -132, -90.6], [-1783.4, -1779.4, -131.6, -90], [-1700.4, -1696.4, -131.6, -90], [-1684.4, -1680.6, -131.4, -89.6], [-1700.8, -1693.6, -172, -147]] as const) {
    island(x0, x1, z0, z1, 0.18);
    const m = (x0 + x1) / 2;
    const n = Math.round((z1 - z0) / 5.2);
    for (let i = 0; i < n; i++) { const z = z0 + 2.4 + (i * (z1 - z0 - 4.8)) / Math.max(1, n - 1); if (i % 3 === 1) rows.push(FAN, m, z, 7.6 + roll(i, x0, 2) * 2.4); else rows.push(i % 3 ? BED : SHRUB, m + (i % 2 ? 0.8 : -0.8), z, 0.9); }
  }
  for (let i = 0; i < 6; i++) rows.push(FAN, -1773 + i * 14.6, -90, 6.8 + (i % 3) * 0.9);
  // small trees and a clipped hedge before the western stretch, shrubs at the foot of the deck
  for (const x of [-1945.6, -1931, -1927.4]) rows.push(LEAF, x, -160.4, 4.4);
  for (let i = 0; i < 9; i++) rows.push(HEDGE, -1947.6 + i * 2.4, -163.6, 0);
  for (let i = 0; i < 24; i++) rows.push(i % 4 ? SHRUB : LEAF, -1961 + i * 6.6, -90.6, i % 4 ? 0.8 : 3.6);
  // along Wynn Road, and round the pool: the row of tall palms before the hotel's end
  for (let i = 0; i < 7; i++) rows.push(FAN, -1971, -222 + i * 9.4, 9 + (i % 3) * 1.1, SHRUB, -1971, -217.6 + i * 9.4, 0.8);
  for (let i = 0; i < 9; i++) rows.push(FAN, -1889.4 - (i % 2) * 1.7, -250 + i * 2.2, 10.4 + roll(i, 9, 1) * 2.6);
  for (let i = 0; i < 9; i++) rows.push(i % 3 ? SHRUB : LEAF, -1953.6 + i * 1.2, -249.8 + (i % 2), i % 3 ? 0.9 : 3.8);
  for (const [x, z] of [[-1902.4, -249.6], [-1926.6, -232], [-1949, -233], [-1951, -243]] as const) rows.push(FAN, x, z, 9.4);
  for (let i = 0; i < 10; i++) rows.push(HEDGE, -1904 - i * 2, -250.6, 0);
  soil.mesh(b, overLot(b, '#a58a68', '#9a8060'), false);
  yield 'gold coast paving';
  yield* plant(b, rows, O, (x, z, r) => blocked(x, z, r) || !inside(x, z, [[W.site.x0, W.site.z0], [W.site.x1, W.site.z0], [W.site.x1, W.site.z1], [W.site.x0, W.site.z1]]));
  flagpole(k, south(-134), X(-1803), 0, 0, 13, 3.4);
  for (const [x, z] of [[-1950, -137], [-1890, -137], [-1850, -137], [-1815, -137], [-1760, -134], [-1715, -134]] as const) if (!blocked(x, z, 0.6)) pole(w, x, z);
  const at = (x: number, z: number, yaw: number): { x: number; y: number; z: number; yaw: number; pose: 'talk' } => ({ x: X(x), y: 0, z: Z(z), yaw, pose: 'talk' });
  standers(b, 'gc-front', [at(-1793.2, -148.8, 0.6), at(-1792.4, -147.9, -2.4), at(-1781.4, -149, -0.4), at(-1810, -148.6, 1.4), at(-1808.9, -148.8, -1.6), at(-1849, -148.9, 0.3), at(-1732, -148.6, 1.8), at(-1712, -183, 1.2), at(-1711, -182.4, -1.9)]);
  b.light(0xffcf8a, 7, 22, X(DOOR.x), 5.4, Z(-148.6), 0);
  yield 'gold coast grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  brick = undefined;
  const w = new Works(b);
  yield* front(w);
  yield* roofs(w);
  yield* hotel(w);
  yield* cover(w);
  yield* parking(w, blocked);
  yield* w.lay({ up: up(w, 0xffdca8, 0.24, 0, 5), night: 0.2 });
  yield* garden(w);
  yield* sign(w);
  yield* grounds(w, blocked);
  yield* w.lay({ night: 0.2 });
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 330000, geometryMB: 15, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
