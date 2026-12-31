// Green Valley Ranch in Henderson, after photographs: two wings of cream stucco round a garden, tall arches over several floors, an open row of columns under the eaves, bays
// with three arches and a tiled roof each, a round tower with balconies over a terrace; the casino before the shops, its door under a curved gable with CASINO on it, a tower with
// one great arched window over that; the stone pavilion the cars drive under; the pool with its long blue lane, white tents, clipped hedges and date palms.
// Numbers: greenValleyPlan.ts; its rooms: realMap/greenValleyFacts.ts.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/greenValleyFacts.ts';
import '../../world/greenValleyCatalogs';
import { BLOCK_FONT, ROMAN_FONT, words } from '../../districts/boneyardKit.ts';
import { pierced, raised, sash, shade, slope, surround } from '../../districts/civicKit.ts';
import type { Hole } from '../../districts/civicKit.ts';
import { Frame, box, hangCell, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import { forecourt } from '../../districts/hallKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';
import { BED, CYPRESS, DATE, HEDGE, LEAF, POTTED, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { GREEN_VALLEY as W } from './greenValleyPlan.ts';
import { LOT_Y, UNDER_WATER, Works, archPane, ashlar, deck, driveway, hip, inside, loungers, near, once, overLot, plantRoom, pool, sides, smooth, yawOf } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = W.origin;
/** The two pots beside the casino's door. */
const POTS = [-6.2, 6.2].map((u) => new Frame(DOOR.x - O.x, DOOR.z - O.z, yawOf(DOOR.out)).g(u, 1.2));
const FL = W.floor;
const [WALL, TAN, BONE, TILE, BEAM, WHITE] = [0xe3cd9e, 0xcdb084, 0xf1e8d2, 0x9a4f3c, 0x5c4532, 0xf4f1e8];
const STONE = [0xa88a6a, 0x97795a, 0xb99c7b, 0x8b6f54, 0xa58669];
const [WARM, BLUE] = [0xffdc9e, 0x1f3f8c];
const LIGHTS = { glow: 0xffcf88, night: 0.4, y: 0, reach: 15 };

interface Stack { readonly arcade: number; readonly base: number; readonly arch: number; readonly rect: number }
const heights = (s: Stack): { belt: number; ledge: number; eave: number } => {
  const belt = s.base + s.arch * FL;
  const ledge = belt + s.rect * FL;
  return { belt, ledge, eave: ledge + FL + 0.45 };
};

// ---- windows

/** Brown bars; three rooms in ten are lit after dark. */
const win = (k: Kit, i: number) => once(k, `win${i % 5}`, 66, 82, (g, w, h, dark) => {
  if (dark && i % 5 > 1) { fill(g, '#14110e', 0, 0, w, h); return; }
  sash('#6a4630', 3, 4, { lit: i % 5 ? '#c98a4a' : '#ffd691', blind: i % 5 === 1 ? 0.45 : 0 })(g, w, h, dark);
});
const arched = (k: Kit, i: number) => once(k, `arched${i % 3}`, 72, 110, (g, w, h, dark) => archPane({ frame: dark && i % 3 ? '#17130f' : '#6a4630', cols: 3, rows: 4, fan: 4, day: ['#6f8894', '#2b373e'], lit: i % 3 ? ['#1c1712', '#14110e'] : ['#ffdc9c', '#dd9a50'] })(g, w, h, dark));
/** The garden's tall doors of glass under their fans, a room with lamps behind; curtains half drawn. */
const french = (k: Kit) => once(k, 'french', 100, 176, (g, w, h, dark) => {
  archPane({ frame: '#5a3a26', cols: 4, rows: 5, fan: 6, day: ['#76868a', '#2c3234'], lit: ['#ffd998', '#e09a4c'] })(g, w, h, dark);
  for (const x of [0.07, 0.8]) fill(g, dark ? 'rgba(255,238,205,0.55)' : 'rgba(228,220,200,0.55)', w * x, h * 0.34, w * 0.13, h * 0.64);
});

// ---- pieces of the front

/** Modillions under an eave. */
function brackets(f: Faces, F: Frame, u0: number, u1: number, y: number, v: number, deep = 0.8, step = 1.05): void {
  const n = Math.max(1, Math.round((u1 - u0) / step));
  for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; box(f, F, u - 0.09, u + 0.09, y - 0.32, y, v, v + deep, BEAM); }
}
/** A rail of stone on turned posts. */
function balusters(f: Faces, F: Frame, u0: number, u1: number, y: number, v: number, c = BONE): void {
  box(f, F, u0, u1, y + 0.88, y + 1.02, v - 0.1, v + 0.1, c);
  box(f, F, u0, u1, y, y + 0.12, v - 0.09, v + 0.09, c, false);
  const n = Math.max(1, Math.round((u1 - u0) / 0.42));
  for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; const wide = i === 0 || i === n ? 0.13 : 0.06; box(f, F, u - wide, u + wide, y + 0.12, y + 0.88, v - wide, v + wide, c, false); }
}
const pillar = (f: Faces, F: Frame, u: number, v: number, y0: number, y1: number, r: number): void => {
  const [x, z] = F.g(u, v);
  f.post(x, z, r, y0 + r * 1.2, y1 - r * 1.2, BONE, 8);
  for (const [a, c] of [[y0, y0 + r * 1.2], [y1 - r * 1.2, y1]] as const) box(f, F, u - r * 1.4, u + r * 1.4, a, c, v - r * 1.4, v + r * 1.4, BONE);
};

/** A stretch between two bays: arches that take in several floors, plain rows over a belt, columns between the windows of the top row. */
function flat(w: Works, F: Frame, u0: number, u1: number, s: Stack, seed: number): void {
  const { lit, k } = w;
  const { belt, ledge, eave } = heights(s);
  const m = Math.max(1, Math.round((u1 - u0) / 3.5));
  const p = (u1 - u0) / m;
  const at = Array.from({ length: m }, (_, i) => u0 + (i + 0.5) * p);
  if (s.arcade) {
    const a = Math.min(2.6, p - 0.7);
    pierced(lit, F, u0, u1, 0, s.arcade, at.map((u): Hole => ({ u, w: a, y0: 0, y1: 4.35, arch: true })), 0, WALL, 0.7, TAN);
    for (const u of at) { hangCell(k.art, french(k), F, u, 0, a + 0.1, 4.4, -0.68); box(k.lamp, F, u - 0.12, u + 0.12, 3.5, 3.66, -0.5, -0.3, WARM, false); }
    box(lit, F, u0, u1, s.arcade - 0.45, s.arcade, 0, 0.3, BONE);
  }
  const a = Math.min(2.2, p - 0.9);
  const [y0, y1] = [s.base + 0.35, belt - 0.4];
  pierced(lit, F, u0, u1, s.base, belt, at.map((u): Hole => ({ u, w: a, y0, y1, arch: true })), 0, WALL, 0.42, TAN);
  for (const [i, u] of at.entries()) {
    wall(lit, F, u - a / 2 - 0.05, -0.42, u + a / 2 + 0.05, -0.42, y0, y1, TAN);
    hangCell(k.art, arched(k, i * 2 + seed), F, u, y1 - 2.6, a - 0.5, 2.35, -0.38);
    for (let r = 0; r < s.arch - 1; r++) hangCell(k.art, win(k, i * 3 + r * 7 + seed), F, u, s.base + r * FL + 0.75, a - 0.55, 1.75, -0.38);
    if (i) for (const [q, h] of [[0, 0.24], [0.3, 0.14]] as const) box(lit, F, u - p / 2 - (p - a) / 2 - 0.06, u - p / 2 + (p - a) / 2 + 0.06, y1 - a / 2 - 0.62 + q, y1 - a / 2 - 0.62 + q + h, 0, 0.16, BONE);
  }
  box(lit, F, u0, u1, belt - 0.2, belt + 0.12, 0, 0.32, BONE);
  for (let r = 0; r < s.rect; r++) {
    const y = belt + r * FL;
    pierced(lit, F, u0, u1, y, y + FL, at.map((u): Hole => ({ u, w: 1.7, y0: y + 0.75, y1: y + 2.6 })), 0, WALL, 0.26, TAN);
    for (const [i, u] of at.entries()) hangCell(k.art, win(k, i * 5 + r * 3 + seed), F, u, y + 0.72, 1.76, 1.92, -0.24);
  }
  box(lit, F, u0, u1, ledge - 0.12, ledge + 0.16, 0, 0.62, BONE);
  brackets(lit, F, u0 + 0.4, u1 - 0.4, ledge - 0.12, 0, 0.42, p / 2);
  pierced(lit, F, u0, u1, ledge, eave, at.map((u): Hole => ({ u, w: p - 1.25, y0: ledge + 0.7, y1: ledge + 2.85 })), 0, WALL, 0.4, TAN);
  for (const [i, u] of at.entries()) {
    hangCell(k.art, win(k, i * 7 + seed + 2), F, u, ledge + 0.68, p - 1.2, 2.2, -0.38);
    if (i) for (const q of [-0.27, 0.27]) pillar(w.plain, F, u - p / 2 + q, 0.26, ledge + 0.16, ledge + 2.95, 0.13);
  }
  box(lit, F, u0, u1, ledge + 2.95, ledge + 3.2, 0, 0.44, BONE);
  box(k.lamp, F, u0 + 0.3, u1 - 0.3, ledge + 2.86, ledge + 2.94, 0.12, 0.2, WARM);
  brackets(w.plain, F, u0 + 0.3, u1 - 0.3, eave, 0, 0.85);
}

/** A bay that stands out of the front: two or three windows a floor, the top one with arches between columns, a hip roof of its own. */
function bay(w: Works, F: Frame, u0: number, u1: number, s: Stack, out: number, seed: number, o: { slabs?: boolean; back?: number } = {}): void {
  const { lit, k } = w;
  const { ledge, eave } = heights(s);
  const top = eave + 1.15;
  const wide = u1 - u0;
  const mid = (u0 + u1) / 2;
  const back = o.back ?? 7;
  const three = wide > 8;
  if (out > 0) { wall(lit, F, u1, out, u1, 0, 0, top, WALL); wall(lit, F, u0, 0, u0, out, 0, top, WALL); }
  wall(lit, F, u1, 0, u1, -back, eave - 0.4, top, WALL);
  wall(lit, F, u0, -back, u0, 0, eave - 0.4, top, WALL);
  if (s.arcade) {
    const n = three ? 2 : 1;
    const at = Array.from({ length: n }, (_, i) => mid + (i - (n - 1) / 2) * 4.2);
    pierced(lit, F, u0, u1, 0, s.arcade, at.map((u): Hole => ({ u, w: 2.6, y0: 0, y1: 4.35, arch: true })), out, WALL, 0.7, TAN);
    for (const u of at) hangCell(k.art, french(k), F, u, 0, 2.7, 4.4, out - 0.68);
    box(lit, F, u0 - 0.1, u1 + 0.1, s.arcade - 0.45, s.arcade, 0, out + 0.3, BONE);
  }
  const rows = s.arch + s.rect;
  const n = o.slabs && three ? 3 : three ? 2 : 1;
  const pitch = o.slabs ? 2.5 : 3.9;
  const at = Array.from({ length: n }, (_, i) => mid + (i - (n - 1) / 2) * pitch);
  for (let r = 0; r < rows; r++) {
    const y = s.base + r * FL;
    const hw = o.slabs && three ? 2.1 : 1.7;
    pierced(lit, F, u0, u1, r || s.arcade ? y : 0, y + FL, at.map((u): Hole => ({ u, w: hw, y0: y + 0.7, y1: y + 2.6 })), out, WALL, 0.3, TAN);
    for (const [i, u] of at.entries()) hangCell(k.art, win(k, i * 3 + r * 4 + seed), F, u, y + 0.68, hw + 0.06, 1.94, out - 0.28);
    if (o.slabs && three && r) box(lit, F, mid - 4.1, mid + 4.1, y + 0.1, y + 0.36, out, out + 0.95, BONE);
    else for (const u of at) box(lit, F, u - hw / 2 - 0.12, u + hw / 2 + 0.12, y + 0.56, y + 0.7, out, out + 0.18, BONE, false);
  }
  // the top: a ledge on brackets, arches with columns, a frame round them
  const half = three ? 3.7 : 1.5;
  box(lit, F, mid - half, mid + half, ledge - 0.06, ledge + 0.2, out, out + 0.8, BONE);
  brackets(lit, F, mid - half + 0.3, mid + half - 0.3, ledge - 0.06, out, 0.55, three ? 2.2 : 1.2);
  const arches = (three ? [-2.2, 0, 2.2] : [0]).map((q): Hole => ({ u: mid + q, w: 1.75, y0: ledge + 0.2, y1: ledge + 3.05, arch: true }));
  pierced(lit, F, u0, u1, ledge, top, arches, out, WALL, 0.75, TAN);
  for (const [i, h] of arches.entries()) {
    hangCell(k.art, arched(k, i + seed), F, h.u, ledge + 0.18, 1.8, 2.92, out - 0.73);
    surround(lit, F, h, 0.2, out, 0.1, BONE);
    box(k.lamp, F, h.u - 0.5, h.u + 0.5, ledge + 0.24, ledge + 0.3, out - 0.6, out - 0.5, WARM);
  }
  for (const q of three ? [-3.3, -1.1, 1.1, 3.3] : [-1.05, 1.05]) pillar(w.plain, F, mid + q, out + 0.24, ledge + 0.2, ledge + 2.25, 0.14);
  balusters(w.plain, F, mid - half + 0.1, mid + half - 0.1, ledge + 0.2, out + 0.66);
  for (const [a, c, e, g] of [[-half, half, 3.6, 3.78], [-half, -half + 0.18, 2.4, 3.6], [half - 0.18, half, 2.4, 3.6]] as const) box(lit, F, mid + a, mid + c, ledge + e, ledge + g, out, out + 0.09, BONE, false);
  brackets(w.plain, F, u0 - 0.2, u1 + 0.2, top - 0.02, out, 1);
  hip(w, F, u0, u1, -back, out, top + 0.98, 2.5, { over: 1.15, tile: TILE, trim: BONE });
}

/** Plain windows over each other in a plain wall (the ends of the wings, the side to the garage). `y1`: its eave. */
function plain(w: Works, F: Frame, u0: number, u1: number, y0: number, y1: number, seed: number): void {
  const { lit, k } = w;
  wall(lit, F, u0, 0, u1, 0, 0, y1, WALL);
  const m = Math.max(1, Math.round((u1 - u0) / 3.7));
  const p = (u1 - u0) / m;
  for (let i = 0; i < m; i++) for (let y = y0, r = 0; y + 2.8 < y1; y += FL, r++) {
    const u = u0 + (i + 0.5) * p;
    hangCell(k.art, win(k, i * 3 + r * 5 + seed), F, u, y + 0.7, 1.6, 1.85, 0.05);
    box(lit, F, u - 0.95, u + 0.95, y + 0.52, y + 0.7, 0, 0.2, BONE, false);
    box(lit, F, u - 0.95, u + 0.95, y + 2.55, y + 2.68, 0, 0.14, BONE, false);
  }
  brackets(w.plain, F, u0 + 0.3, u1 - 0.3, y1, 0, 0.8, 1.3);
}

/** A roof that leans against a higher wall behind it: \`F\` is the front it slopes down to. */
function lean(w: Works, F: Frame, u0: number, u1: number, deep: number, y: number, rise: number, over = 0.9): void {
  const [a, c] = [u0 - over, u1 + over];
  const i = Math.min(deep, (c - a) / 2);
  slope(w.roof, F, [[a, y, over], [c, y, over]], [[a + i, y + rise, -deep], [c - i, y + rise, -deep]], TILE);
  slope(w.roof, F, [[c, y, over], [c, y, -deep]], [[c - i, y + rise, -deep], [c - i, y + rise, -deep]], TILE);
  slope(w.roof, F, [[a, y, -deep], [a, y, over]], [[a + i, y + rise, -deep], [a + i, y + rise, -deep]], TILE);
  box(w.plain, F, a, c, y - 0.22, y, -deep, over, BONE);
}

type Span = readonly [kind: 'flat' | 'up' | 'bay' | 'one' | 'plain' | 'end2' | 'end1', w: number];
function facade(w: Works, F: Frame, l: number, spans: readonly Span[], s: Stack, seed: number, slabs = false): void {
  const all = spans.reduce((t, q) => t + q[1], 0);
  const { eave } = heights(s);
  let u = -l / 2;
  for (const [i, [kind, wide]] of spans.entries()) {
    const e = u + (wide / all) * l;
    if (kind === 'flat') flat(w, F, u, e, s, seed + i * 3);
    // (behind the drive: nothing but wall on the ground)
    else if (kind === 'up') { wall(w.lit, F, u, 0, e, 0, 0, s.base, WALL); flat(w, F, u, e, { ...s, arcade: 0 }, seed + i * 3); }
    else if (kind === 'bay') bay(w, F, u, e, s, 0.9, seed + i * 3, { slabs });
    else if (kind === 'one') bay(w, F, u, e, s, 0.6, seed + i * 3, { back: 5 });
    else plain(w, F, u, e, s.arcade ? 1.4 : s.base, eave - (kind === 'end2' ? 2 : kind === 'end1' ? 1 : 0) * FL, seed + i);
    u = e;
  }
}

// ---- the hotel

function* hotel(w: Works): Generator<string> {
  const { b, k } = w;
  const [E, V] = [W.up.east, W.up.west];
  const [he, hw] = [heights(E).eave, heights(V).eave];
  const [east, west] = [near(W.east, O), near(W.west, O)];
  footprintColliders(b, east, 0, he - 2 * FL);
  footprintColliders(b, west, 0, hw - 2 * FL);
  // ---- the east wing
  const A = new Frame(W.axis.x - O.x, W.axis.z - O.z, yawOf(W.axis.out));
  const spans: Record<number, readonly Span[]> = {
    23: [['end2', 6], ['end1', 6], ['flat', 8], ['bay', 10.6], ['flat', 10.4], ['one', 5], ['flat', 10.4], ['bay', 10.6], ['flat', 5.4]],
    19: [['flat', 5], ['bay', 10.6], ['flat', 10.4], ['one', 5], ['flat', 10.4], ['bay', 10.6], ['flat', 11.4]],
    25: [['flat', 5.3], ['end1', 6], ['end2', 6]],
    24: [['end2', 25.4]],
    1: [['bay', 13]], 5: [['bay', 8.3]], 7: [['flat', 8], ['one', 5], ['flat', 14.5]], 11: [['bay', 10], ['flat', 7.2], ['bay', 10]], 13: [['flat', 19.2]], 15: [['bay', 12.4]],
  };
  const rear = (i: number): boolean => i < 18 || i === 25;
  for (const [i, { F, l }] of sides(east).entries()) {
    if (i === 21) continue;
    const row = spans[i] ?? [];
    if (!row.length) wall(w.lit, F, -l / 2, 0, l / 2, 0, 0, he, WALL);
    // (the garage stands before the other side, eleven yards off: windows on the wall, no more)
    else if (rear(i)) facade(w, F, l, row.map(([q, n]): Span => [q === 'flat' || q === 'bay' || q === 'one' ? 'plain' : q, n]), E, i);
    else facade(w, F, l, row, E, i, true);
    yield 'green valley east wing';
  }
  // the block in the middle of its court side: balconies on every floor
  const mid = sides(east)[21];
  tower(w, mid.F, mid.l, E, he + 2.2);
  const roofs = (F: Frame, u0: number, u1: number, v0: number, v1: number, y: number): void => hip(w, F, u0, u1, v0, v1, y + 0.5, 3, { over: 0.95, tile: TILE, trim: BONE, flat: 1 - 5.6 / (Math.min(u1 - u0, v1 - v0) / 2) });
  roofs(A, 12, 79, -26, 0, he);
  roofs(A, 75.6, 145.4, -30.6, -5.3, he);
  const N = A.turn(0, -12.7, 3);
  box(w.lit, A, 6, 6.4, he - 2 * FL, he - FL, -25.4, 0, WALL);
  box(w.lit, A, 12, 12.4, he - FL, he, -25.4, 0, WALL);
  lean(w, N, -12.7, 12.7, 6, he - 2 * FL, 2.1);
  lean(w, N.turn(0, -6, 0), -12.7, 12.7, 6, he - FL, 2.1);
  solid(b, A, 12, 145, -25, -5.6, he - 2 * FL, he + 2);
  for (const u of [22, 41, 62, 96, 118, 136]) hip(w, A.turn(u, -21, 2), -4.6, 4.6, -6, 5.4, he + 1.5, 2.6, { over: 1, tile: TILE, trim: BONE });
  yield* w.lay({ up: LIGHTS, night: 0.2 });
  // ---- the west wing
  const rows: Record<number, readonly Span[]> = {
    44: [['flat', 18]], 42: [['bay', 13.6]], 40: [['flat', 13.3]], 38: [['bay', 13.5]], 30: [['flat', 3.4], ['bay', 9.8], ['flat', 4.6]], 28: [['bay', 8.5]], 26: [['flat', 5.7]], 24: [['one', 7.9]],
    22: [['flat', 7], ['end1', 5.8], ['end2', 5.9]], 21: [['end2', 24.8]], 20: [['end2', 5.9], ['end1', 5.8], ['flat', 6.1]], 18: [['bay', 12.9]], 16: [['flat', 15.5]], 14: [['one', 11.5]],
    5: [['bay', 9]], 10: [['up', 9]], 11: [['up', 10.4]], 12: [['up', 6.2]], 3: [['flat', 15.6]], 1: [['bay', 13.1]], 46: [['flat', 17.8]],
  };
  for (const [i, { F, l }] of sides(west).entries()) {
    if (i >= 32 && i <= 36) continue;
    const row = rows[i];
    if (row) facade(w, F, l, row, V, i + 40);
    else wall(w.lit, F, -l / 2, 0, l / 2, 0, 0, hw, WALL);
    yield 'green valley west wing';
  }
  const [L1, L2] = W.legs.map((q) => new Frame(q.x - O.x, q.z - O.z, yawOf(q.out)));
  roofs(L1, 0, W.legs[0].l, -24.6, 0.3, hw);
  roofs(L2, -7, W.legs[1].l - 12, -25, 0, hw);
  for (const [u, up] of [[W.legs[1].l - 12, 1], [W.legs[1].l - 6, 2]] as const) {
    box(w.lit, L2, u - 0.4, u, hw - up * FL, hw - (up - 1) * FL, -25, 0, WALL);
    lean(w, L2.turn(u + 6, -12.5, 1), -12.5, 12.5, 6, hw - up * FL, 2.1);
  }
  solid(b, L1, 2, W.legs[0].l, -23, -2, hw - 2 * FL, hw + 2);
  solid(b, L2, -4, W.legs[1].l - 12, -23, -2, hw - 2 * FL, hw + 2);
  // (the wall behind the round tower)
  const R = new Frame(7357 - O.x, 10388.2 - O.z, Math.PI);
  wall(w.lit, R, -8.4, 0, 8.4, 0, 0, hw, WALL);
  round(w, hw);
  bulge(w, W.bulge, Math.PI * 1.02, Math.PI * 1.98, 9);
  bulge(w, W.corner, Math.PI * 0.62, Math.PI * 1.36, 8);
  yield* w.lay({ up: LIGHTS, night: 0.2 });
  void k;
}

/** A block with an open balcony on every floor and three arches under the eaves, a roof higher than the rest. */
function tower(w: Works, F: Frame, l: number, s: Stack, top: number): void {
  const { lit, k } = w;
  const { ledge } = heights(s);
  const h = l / 2;
  const rows = s.arch + s.rect;
  for (let r = 0; r <= rows; r++) {
    const y = r === rows ? ledge : s.base + r * FL;
    const up = r === rows ? top - 0.5 : y + FL;
    pierced(lit, F, -h, h, r ? y : 0, up, [-2.7, 0, 2.7].map((u): Hole => ({ u, w: 2.2, y0: y + 0.12, y1: y + (r === rows ? 3.1 : 2.6), arch: r === rows })), 0, WALL, 1.2, TAN);
    wall(lit, F, -h + 0.4, -1.2, h - 0.4, -1.2, y, up, TAN);
    for (const [i, u] of [-2.7, 0, 2.7].entries()) hangCell(k.art, r === rows ? arched(k, i) : win(k, r * 3 + i), F, u, y + 0.14, 1.7, 2.3, -1.16);
    box(lit, F, -h + 0.3, h - 0.3, y - 0.12, y + 0.14, 0, 0.9, BONE);
    balusters(w.plain, F, -h + 0.4, h - 0.4, y + 0.14, 0.74);
    box(k.lamp, F, -0.2, 0.2, y + 2.5, y + 2.62, -0.7, -0.5, WARM);
  }
  brackets(w.plain, F, -h, h, top - 0.5, 0, 1);
  hip(w, F, -h, h, -9, 0, top + 0.5, 3, { over: 1.2, tile: TILE, trim: BONE });
}

/** The round tower on the west wing: eight-sided, balconies between piers, a pole on its roof. */
function round(w: Works, eave: number): void {
  const { b, lit, k } = { b: w.b, lit: w.lit, k: w.k };
  const s = W.up.west;
  const [x, z] = [W.bulge.x - O.x, W.bulge.z - O.z + 1.4];
  const R = 5.6;
  const top = eave + 2.6;
  const corner = (i: number, r: number): P2 => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; };
  const ring = Array.from({ length: 8 }, (_, i) => corner(i, R));
  for (const { F, l } of sides(ring)) {
    if (Math.cos(F.yaw) > 0.3) { wall(lit, F, -l / 2, 0, l / 2, 0, eave - 1, top, WALL); continue; }
    for (let r = 0; r < 4; r++) {
      const y = s.base + r * FL;
      const last = r === 3;
      pierced(lit, F, -l / 2, l / 2, y, last ? top : y + FL, [{ u: 0, w: 2.9, y0: y + 0.14, y1: y + (last ? 3.3 : 2.65), arch: last }], 0, WALL, 0.9, TAN);
      hangCell(k.art, last ? arched(k, 0) : win(k, r + Math.round(F.yaw * 3)), F, 0, y + 0.14, 3, last ? 3.2 : 2.55, -0.88);
      box(lit, F, -l / 2 + 0.2, l / 2 - 0.2, y - 0.1, y + 0.14, -0.1, 0.7, BONE);
      if (r) balusters(w.plain, F, -1.6, 1.6, y + 0.14, 0.52);
      box(k.lamp, F, -0.16, 0.16, y + 2.5, y + 2.62, -0.6, -0.44, WARM);
    }
    brackets(w.plain, F, -l / 2, l / 2, top, 0, 1.1);
  }
  const eaves = Array.from({ length: 8 }, (_, i) => corner(i, R + 1.5));
  w.plain.prism(eaves, top, top + 0.35, BONE, true);
  const tip: P3 = [x, top + 4, z];
  for (let i = 0; i < 8; i++) { const [p, q] = [eaves[(i + 1) % 8], eaves[i]]; w.roof.tri([p[0], top + 0.35, p[1]], [q[0], top + 0.35, q[1]], tip, TILE); w.roof.place([[0, 0], [5.4, 0], [2.7, 7.6]]); }
  k.metal.bar([x, top + 3.8, z], [x, top + 11, z], 0.09, 0xd8dade);
  b.collider(x - 4, x + 4, z - 4, z + 4, eave - 2 * FL, top + 2);
}

/** A terrace on a curved row of arches. The angles go round by the east, as the compass on the map does. */
function bulge(w: Works, at: { x: number; z: number; r: number }, a0: number, a1: number, n: number): void {
  const { lit, k, b } = w;
  const [x, z] = [at.x - O.x, at.z - O.z];
  const y = W.up.west.arcade;
  const p = (i: number, r = at.r): P2 => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; };
  const rim = Array.from({ length: n + 1 }, (_, i) => p(i));
  for (let i = 0; i < n; i++) {
    const [q, t] = [p(i), p(i + 1)];
    const l = Math.hypot(t[0] - q[0], t[1] - q[1]);
    const m = a0 + ((a1 - a0) * (i + 0.5)) / n;
    const F = new Frame((q[0] + t[0]) / 2, (q[1] + t[1]) / 2, yawOf([Math.cos(m), Math.sin(m)]));
    pierced(lit, F, -l / 2, l / 2, 0, y, [{ u: 0, w: Math.min(2.3, l - 0.7), y0: 0, y1: 4.1, arch: true }], 0, WALL, 0.6, TAN);
    hangCell(k.art, french(k), F, 0, 0, Math.min(2.4, l - 0.6), 4.15, -0.58);
    pillar(w.plain, F, -l / 2, 0.16, 0, 2.95, 0.19);
    box(lit, F, -l / 2 - 0.1, l / 2 + 0.1, y - 0.42, y + 0.12, -0.4, 0.4, BONE);
    balusters(w.plain, F, -l / 2, l / 2, y + 0.12, 0.05);
    b.collider(...([Math.min(q[0], t[0]) - 0.2, Math.max(q[0], t[0]) + 0.2, Math.min(q[1], t[1]) - 0.2, Math.max(q[1], t[1]) + 0.2] as const), 0, y + 1, true);
  }
  w.plain.flat([...rim, [x, z]], y + 0.02, true, TAN);
  // tables under umbrellas up there
  for (let i = 1; i < n; i += 2) {
    const [q, t] = p(i, at.r - 2.4);
    k.plain.post(q, t, 0.5, y + 0.7, y + 0.76, 0x3a332c, 10);
    k.plain.post(q, t, 0.04, y, y + 2.5, 0xd8d0c0, 5);
    for (let j = 0; j < 6; j++) { const [c, e] = [(j / 6) * Math.PI * 2, ((j + 1) / 6) * Math.PI * 2]; const [g, h]: P3[] = [[q + Math.cos(c) * 1.5, y + 2.2, t + Math.sin(c) * 1.5], [q + Math.cos(e) * 1.5, y + 2.2, t + Math.sin(e) * 1.5]]; k.plain.tri(h, g, [q, y + 2.7, t], WHITE); k.plain.tri(g, h, [q, y + 2.7, t], 0xd8d2c4); }
  }
}

// ---- the casino

const niche = (k: Kit, i: number) => once(k, `niche${i % 2}`, 84, 96, archPane({ frame: '#4a3a2c', cols: 3, rows: 3, fan: 4, day: ['#6d7c80', '#2c3335'], lit: i % 2 ? ['#d9924c', '#a8622c'] : ['#ffd08a', '#cf8a48'] }));

function* casino(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const H = W.wall;
  const ring = near(W.casino, O);
  const all = sides(ring);
  footprintColliders(b, ring, 0, H);
  w.plain.flat(ring, H - 0.6, true, 0xe8e4da);
  // (the wings and the garage stand against these)
  const hidden = (i: number): boolean => (i >= 47 && i <= 52) || (i >= 14 && i <= 20);
  for (const [i, { F, l }] of all.entries()) {
    wall(lit, F, -l / 2, 0, l / 2, 0, 0, H, WALL);
    wall(w.plain, F.turn(0, -0.35, 2), -l / 2, 0, l / 2, 0, H - 0.6, H, BONE);
    box(lit, F, -l / 2 - 0.1, l / 2 + 0.1, H - 0.1, H + 0.12, -0.35, 0.12, BONE);
    if (hidden(i)) continue;
    box(lit, F, -l / 2 - 0.1, l / 2 + 0.1, H - 1.5, H - 1.1, 0, 0.3, BONE);
    ashlar(lit, F, -l / 2, l / 2, 0, 1.3, 0.1, STONE, { h: 0.33, w: 0.9, seed: i });
    box(lit, F, -l / 2, l / 2, 1.3, 1.46, 0, 0.2, BONE);
    if (l < 4.5 || i === 71) continue;
    const n = Math.max(1, Math.round(l / 5.4));
    const p = l / n;
    // a roof of tiles along the top edge, a shorter one over the ground floor
    slope(w.roof, F, [[-l / 2 - 0.3, H - 1.05, 1.25], [l / 2 + 0.3, H - 1.05, 1.25]], [[-l / 2 - 0.3, H - 0.1, 0], [l / 2 + 0.3, H - 0.1, 0]], TILE);
    sheetOf(w.plain, F, [-l / 2 - 0.3, H - 1.06, 0], [l / 2 + 0.3, H - 1.06, 0], [l / 2 + 0.3, H - 1.06, 1.25], [-l / 2 - 0.3, H - 1.06, 1.25], BEAM);
    brackets(w.plain, F, -l / 2 + 0.2, l / 2 - 0.2, H - 1.08, 0, 1.05, 1.3);
    for (let j = 0; j < n; j++) {
      const u = -l / 2 + (j + 0.5) * p;
      // upstairs a pair of small arched windows between white corners, downstairs one wide arch
      for (const q of p > 4.6 ? [-0.95, 0.95] : [0]) {
        hangCell(k.art, arched(k, i + j * 2 + (q > 0 ? 1 : 0)), F, u + q, 7.6, 1, 1.9, 0.06);
        box(lit, F, u + q - 0.72, u + q + 0.72, 7.3, 7.6, 0, 0.26, BONE);
        for (const t of [-0.62, 0.62]) box(lit, F, u + q + t - 0.1, u + q + t + 0.1, 7.6, 8.9, 0, 0.12, BONE, false);
      }
      const arch: Hole = { u, w: Math.min(3.1, p - 1.4), y0: 1.46, y1: 4.3, arch: true };
      hangCell(k.art, niche(k, i + j), F, u, 1.46, arch.w, 2.84, 0.06);
      surround(lit, F, arch, 0.26, 0, 0.16, BONE);
      if ((i + j) % 2 === 0) { lean(w, F.turn(u, 1.5, 0), -p / 2 + 0.2, p / 2 - 0.2, 1.5, 4.95, 1, 0.5); brackets(w.plain, F, u - p / 2 + 0.3, u + p / 2 - 0.3, 4.75, 0, 1.6, 1.1); }
      box(k.glow, F, u - p / 2 - 0.1, u - p / 2 + 0.1, 3.3, 3.75, 0.12, 0.34, 0xffd68c);
    }
    if (i % 6 === 3) yield 'green valley casino';
  }
  // where the walls stand out, small houses with roofs of their own
  for (const [i, u0, u1, y] of [[84, -3, 3, 2.2], [64, -5, 5, 1.6], [73, -6, 6, 1.4], [79, -5, 5, 1.4], [4, -5, 5, 1.8], [10, -4, 4, 1.6], [0, -5, 5, 1.6], [37, -6, 6, 1.6], [30, -6, 6, 1.6], [26, -5, 5, 2], [43, -3, 3, 1.4]] as const) {
    const { F, l } = all[i];
    const [a, c] = [Math.max(u0, -l / 2), Math.min(u1, l / 2)];
    box(lit, F, a, c, H - 1, H + y, -7, 0.35, WALL, false);
    hangCell(k.art, niche(k, 0), F, (a + c) / 2, H - 0.6, Math.min(2.4, c - a - 1.4), y + 0.1, 0.4);
    hip(w, F, a, c, -7, 0.35, H + y + 0.98, 2.3, { over: 1, tile: TILE, trim: BONE });
  }
  plantRoom(w.plain, ring, H - 0.6, 60, 17, (x, z) => { const q = x + O.x; const t = z + O.z; return Math.hypot(q - DOOR.x, t - DOOR.z) > 22 && !inside(q, t, W.east) && !inside(q, t, W.west); }, 0.27);
  yield* w.lay({ up: { ...LIGHTS, reach: 11 }, night: 0.16 });
  yield* front(w);
}

/** The casino's door, at the end of the street of shops: three arches between white columns under a curved gable, the tower with the great window over it. */
function* front(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const F = new Frame(DOOR.x - O.x, DOOR.z - O.z, yawOf(DOOR.out));
  // ---- the tower, from over the porch up
  const top = 15.6;
  const [T, C, V] = [6.8, 3.7, 1.7];
  const big: Hole = { u: 0, w: 4.4, y0: 8.4, y1: 13.2, arch: true };
  pierced(lit, F, -C, C, 5, top, [big], V, WALL, 0.8, TAN);
  hangCell(k.art, k.art.cell(220, 250, archPane({ frame: '#7d8f92', cols: 4, rows: 4, fan: 6, day: ['#a8c0cc', '#5c7480'], lit: ['#ffe0a4', '#d8984e'] })), F, 0, 8.4, 4.5, 4.85, V - 0.78);
  surround(lit, F, big, 0.4, V, 0.18, BONE);
  // its round balcony on steps of stone
  for (const [y, r] of [[8.1, 2.9], [7.75, 2.4], [7.4, 1.8]] as const) { const [x, z] = F.g(0, V); lit.post(x, z, r, y - 0.35, y, BONE, 20); }
  for (let i = 0; i < 13; i++) {
    const at = (t: number, y: number): P3 => F.p(Math.cos(t) * 2.75, y, V + Math.sin(t) * 2.75);
    const [q, p] = [Math.PI * (i / 12), Math.PI * ((i - 1) / 12)];
    k.metal.bar(at(q, 8.1), at(q, 9.05), 0.05, 0x2c2522);
    if (i) k.metal.bar(at(p, 9.05), at(q, 9.05), 0.07, 0x2c2522);
  }
  // the faces beside it look a little away, a small window with a rail in each; then the sides, back into the roof
  const eaves: P2[] = [];
  const [run, drop] = [T - C, V + 0.6];
  const slant = Math.hypot(run, drop);
  for (const s of [-1, 1]) {
    const S = F.turn(s * (C + run / 2), V - drop / 2, 0);
    const L = new Frame(S.g(0, 0)[0], S.g(0, 0)[1], F.yaw + s * Math.atan2(drop, run));
    const w1: Hole = { u: 0, w: 1.3, y0: 7, y1: 9.6, arch: true };
    pierced(lit, L, -slant / 2, slant / 2, 5, top, [w1], 0, WALL, 0.4, TAN);
    hangCell(k.art, arched(k, 0), L, 0, 7, 1.34, 2.64, -0.38);
    surround(lit, L, w1, 0.16, 0, 0.12, BONE);
    for (const q of [-0.6, -0.2, 0.2, 0.6]) k.metal.bar(L.p(q, 7, 0.34), L.p(q, 7.75, 0.34), 0.04, 0x2c2522);
    k.metal.bar(L.p(-0.7, 7.75, 0.34), L.p(0.7, 7.75, 0.34), 0.05, 0x2c2522);
    box(lit, L, -0.85, 0.85, 6.82, 7, 0, 0.42, BONE);
    wall(lit, F, s * T, s > 0 ? V - drop : -9, s * T, s > 0 ? -9 : V - drop, 5, top, WALL);
    for (const [y, out] of [[top - 1.3, 0.2], [top - 0.5, 0.35]] as const) {
      box(lit, L, -slant / 2 - 0.14, slant / 2 + 0.14, y, y + 0.4, -0.3, out, BONE);
      box(lit, F, s > 0 ? T - 0.3 : -T - out, s > 0 ? T + out : -T + 0.3, y, y + 0.4, -9, V - drop, BONE);
    }
  }
  for (const [y, out] of [[top - 1.3, 0.2], [top - 0.5, 0.35]] as const) box(lit, F, -C - 0.1, C + 0.1, y, y + 0.4, V - 0.3, V + out, BONE);
  sheetOf(lit, F, [-T, 5, -0.6], [T, 5, -0.6], [C, 5, V], [-C, 5, V], BEAM);
  const G = 1.1;
  eaves.push([-T - G, -9 - G], [T + G, -9 - G], [T + G, V - drop + G * 0.5], [C + G * 0.45, V + G], [-C - G * 0.45, V + G], [-T - G, V - drop + G * 0.5]);
  const ringUp = eaves.map(([u, v]) => F.g(u, v)).reverse();
  w.plain.prism(ringUp, top, top + 0.34, BONE, true);
  for (const [i, q] of ringUp.entries()) {
    const p = ringUp[(i + 1) % ringUp.length];
    const l = Math.hypot(p[0] - q[0], p[1] - q[1]);
    w.roof.tri([p[0], top + 0.34, p[1]], [q[0], top + 0.34, q[1]], F.p(0, top + 3.6, -3.6), TILE);
    w.roof.place([[0, 0], [l, 0], [l / 2, 7.5]]);
  }
  k.metal.bar(F.p(0, top + 3.5, -3.6), F.p(0, top + 4.6, -3.6), 0.07, 0xc9a24a);
  // ---- the porch
  const cols = [-4.7, -1.95, 1.95, 4.7];
  for (const u of cols) {
    pillar(w.plain, F, u, 3, 0, 3.25, 0.27);
    solid(b, F, u - 0.34, u + 0.34, 2.66, 3.34, 0, 3.4);
    pillar(w.plain, F, Math.sign(u) * Math.max(2.35, Math.abs(u)), 0.5, 0, 3.25, 0.2);
  }
  // the gable: its foot straight over the side arches, a bow over the middle one; the edge of the roof follows the bow
  const N = 16;
  const curve = (u: number): number => 4.5 + 2.35 * Math.sqrt(Math.max(0, 1 - (u / 5.2) ** 2));
  const under = (u: number): number => (Math.abs(u) < 1.62 ? 3.35 + 0.62 * Math.sqrt(1 - (u / 1.62) ** 2) : Math.abs(u) < 4.4 && Math.abs(u) > 2.25 ? 3.35 + 0.3 * Math.sqrt(Math.max(0, 1 - ((Math.abs(u) - 3.32) / 1.08) ** 2)) : 3.25);
  const xs = [...new Set([...Array.from({ length: N + 1 }, (_, i) => -5.2 + (10.4 * i) / N), -4.4, -3.9, -3.32, -2.8, -2.25, -1.62, -1.2, -0.6, 0.6, 1.2, 1.62, 2.25, 2.8, 3.32, 3.9, 4.4])].sort((p, q) => p - q);
  for (let i = 1; i < xs.length; i++) {
    const [a, c] = [xs[i - 1], xs[i]];
    for (const v of [3.3, 0.2]) {
      const quad: [P3, P3, P3, P3] = [F.p(a, under(a), v), F.p(c, under(c), v), F.p(c, curve(c), v), F.p(a, curve(a), v)];
      if (v > 1) lit.quad(...quad, 0xdcbf8c); else lit.quad(quad[1], quad[0], quad[3], quad[2], TAN);
    }
    lit.quad(F.p(a, under(a), 0), F.p(c, under(c), 0), F.p(c, under(c), 3.3), F.p(a, under(a), 3.3), BONE);
    // white moulding along the bow, then tiles
    const m = 0.34;
    lit.quad(F.p(a, curve(a) - m, 3.55), F.p(c, curve(c) - m, 3.55), F.p(c, curve(c), 3.55), F.p(a, curve(a), 3.55), BONE);
    lit.quad(F.p(c, curve(c) - m, 3.3), F.p(a, curve(a) - m, 3.3), F.p(a, curve(a) - m, 3.55), F.p(c, curve(c) - m, 3.55), BONE);
    slope(w.roof, F, [[a, curve(a), 3.75], [c, curve(c), 3.75]], [[a, curve(a) + 0.5, 0], [c, curve(c) + 0.5, 0]], TILE);
    lit.quad(F.p(a, under(a) + 0.02, 3.42), F.p(c, under(c) + 0.02, 3.42), F.p(c, under(c) + 0.26, 3.42), F.p(a, under(a) + 0.26, 3.42), BONE);
  }
  for (const s of [-1, 1]) wall(lit, F, s * 5.2, s > 0 ? 3.3 : 0, s * 5.2, s > 0 ? 0 : 3.3, 3.25, 4.6, 0xdcbf8c);
  const word = words('CASINO', ROMAN_FONT, 4.7, 1.02, 0.04);
  hangCell(k.art, k.art.cell(320, 96, (g, x, y, dark) => {
    g.fillStyle = dark ? '#8a5a30' : '#7a5c44';
    g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(x * 0.06, y * 0.3, x * 0.24, y * 0.2); g.quadraticCurveTo(x / 2, -y * 0.1, x * 0.76, y * 0.2); g.quadraticCurveTo(x * 0.94, y * 0.3, x, y); g.closePath(); g.fill();
    g.strokeStyle = '#d8b070'; g.lineWidth = 4; g.stroke();
    for (const s of [-1, 1]) { g.lineWidth = 2; g.beginPath(); g.moveTo(x / 2, y * 0.2); g.bezierCurveTo(x / 2 + s * 26, y * 0.02, x / 2 + s * 44, y * 0.3, x / 2 + s * 60, y * 0.16); g.stroke(); }
  }), F, 0, 4.36, 6, 1.9, 3.34);
  raised(k, F, word, 0, 5.08, 3.38, 0.2, 0xffd9a0, 0x7a2c1c);
  // the doors: painted glass that opens when the rooms are there; beside them windows over a low wall
  hangCell(k.art, k.art.cell(260, 150, (g, x, y, dark) => {
    fill(g, dark ? '#f2b060' : '#54493e', 0, 0, x, y);
    if (dark) for (let i = 0; i < 16; i++) fill(g, ['#fff0cc', '#ffb04a', '#ffe08a', '#d8603a'][i % 4], ((i + 0.3) / 16) * x, y * (0.3 + ((i * 7) % 5) * 0.06), x * 0.018, y * 0.08);
    for (let i = 0; i <= 6; i++) fill(g, '#5a3520', (x * i) / 6 - 5, 0, 10, y);
    for (const q of [0, 0.2, 0.965]) fill(g, '#5a3520', 0, y * q, x, 7);
    for (let i = 0; i < 6; i++) fill(g, '#d8b060', ((i + (i % 2 ? 0.14 : 0.8)) * x) / 6, y * 0.48, 5, y * 0.2);
  }), F, 0, 0.02, DOOR.half * 2 + 0.3, DOOR.h + 0.1, 0.08);
  for (const s of [-1, 1]) {
    hangCell(k.art, once(k, 'side', 90, 110, sash('#5a3520', 3, 3, { lit: '#e8a85a' })), F, s * 3.95, 0.9, 1.5, 2.3, 0.08);
    box(lit, F, s * 3.95 - 0.85, s * 3.95 + 0.85, 0, 0.9, 0, 0.24, STONE[0], false);
    // pots, and a bench each for the smokers
    const [x, z] = POTS[s > 0 ? 1 : 0];
    k.plain.post(x, z, 0.38, 0, 0.7, 0xa8542e, 14, 0.48);
    k.plain.post(x, z, 0.52, 0.6, 0.7, 0xb8653e, 14);
    b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 0.8);
    box(k.plain, F, s * 8.6 - 0.95, s * 8.6 + 0.95, 0.38, 0.48, 1, 1.55, 0x6a4630);
    for (const q of [-0.75, 0.75]) box(k.plain, F, s * 8.6 + q - 0.1, s * 8.6 + q + 0.1, 0, 0.38, 1.05, 1.5, STONE[1], false);
    solid(b, F, s * 8.6 - 0.95, s * 8.6 + 0.95, 1, 1.55, 0, 0.48);
    b.seat({ kind: 'bench', x: F.g(s * 8.6, 1.3)[0], y: 0, z: F.g(s * 8.6, 1.3)[1], h: 0.48, yaw: F.yaw, furniture: true, reach: 1.5 });
    // CINEMAS on its bracket of iron, reading down
    const blade = once(k, 'cinemas', 44, 200, (g, xx, yy, dark) => {
      g.fillStyle = '#4c4038'; g.beginPath(); g.ellipse(xx / 2, yy / 2, xx / 2, yy / 2, 0, 0, 7); g.fill();
      fill(g, dark ? '#e8c890' : '#cdbb98', xx * 0.16, yy * 0.1, xx * 0.68, yy * 0.8);
      for (const [i, c] of [...'CINEMAS'].entries()) type(g, c, xx / 2, yy * (0.17 + i * 0.11), xx * 0.5, yy * 0.095, { font: 'bold 100px Georgia, serif', color: dark ? '#8a2c14' : '#6a2a1a' });
    });
    hangCell(k.art, blade, F, s * 8.9, 6.1, 1, 3.9, 0.34);
    box(k.plain, F, s * 8.9 - 0.05, s * 8.9 + 0.05, 6.3, 9.9, 0, 0.3, 0x2c2522);
  }
  b.light(0xffc478, 9, 24, ...F.p(0, 4.4, 7), 0);
  yield* w.lay({ up: { ...LIGHTS, reach: 12 }, night: 0.18 });
  const paved = new Faces();
  paved.flat(([[-13, 0.1], [13, 0.1], [13, 18], [-13, 18]] as const).map(([u, v]) => F.g(u, v)), LOT_Y, true, 0xffffff, 0.7);
  paved.mesh(b, overLot(b, '#b09a86', '#7f6a5a'), false);
  const at = (u: number, v: number, yaw: number) => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose: 'talk' as const });
  standers(b, 'gvr-door', [at(5.4, 6, 1), at(6.4, 6.8, -2), at(-5.8, 8, 0.6)]);
  yield 'green valley door';
}

// ---- the hotel's drive

function* drive(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const P = new Frame(W.pavilion.x - O.x, W.pavilion.z - O.z, 0);
  const [a, d, h, wing, y] = [6.6, 15, 8.4, 13.3, 5.4];
  // the middle: four corner piers of stone and stucco, an arch to the south and one to the north, a big roof of tiles
  for (const s of [-1, 1]) for (const [v0, v1] of [[-2.2, 0], [-d, -d + 2.2]] as const) {
    const [u0, u1] = s > 0 ? [a - 2.6, a] : [-a, -a + 2.6];
    box(lit, P, u0, u1, 0, h, v0, v1, WALL, false);
    solid(b, P, u0, u1, v0, v1, 0, h);
    box(lit, P, u0 - 0.2, u1 + 0.2, 0, 1, v0 - 0.2, v1 + 0.2, BONE, false);
    for (const [q, e] of [[h - 1.5, 0.25], [h - 1.1, 0.4]] as const) box(lit, P, u0 - e, u1 + e, q, q + 0.35, v0 - e, v1 + e, BONE);
  }
  for (const [G, sign] of [[P, true], [P.turn(0, -d, 2), false]] as const) {
    const arch: Hole = { u: 0, w: 3.6, y0: 0, y1: 4.6 };
    pierced(lit, G, -a + 2.6, a - 2.6, 0, h, [arch], -0.5, WALL, 0.7, BONE);
    wall(lit, G.turn(0, -1.2, 2), -a + 2.6, 0, a - 2.6, 0, 4.6, h, WALL);
    for (const s of [-1, 1]) solid(b, G, s > 0 ? 1.8 : -a + 2.6, s > 0 ? a - 2.6 : -1.8, -1.2, -0.5, 0, h);
    surround(lit, G, { u: 0, w: 4.7, y0: 4.6, y1: 7.15, arch: true }, 0.5, -0.5, 0.3, BONE);
    // over the arch split stone; under it the name
    ashlar(lit, G, -a + 2.6, a - 2.6, 7.2, h - 0.2, -0.42, STONE, { h: 0.2, w: 0.7 });
    if (!sign) continue;
    for (const s of [-1, 1]) {
      const [x, z] = G.g(s * 1.75, -0.2);
      for (const [r, q] of [[0.42, 4.3], [0.28, 3.75]] as const) k.plain.box(x, q, z, r, r, 0.5, 0, BONE);
      box(k.metal, G, s * 5.3 - 0.05, s * 5.3 + 0.05, 5.2, 6.9, 0.3, 0.5, 0x2c2420);
      box(k.glow, G, s * 5.3 - 0.2, s * 5.3 + 0.2, 4.4, 5.1, 0.2, 0.62, 0xffd27c);
      box(k.metal, G, s * 5.3 - 0.27, s * 5.3 + 0.27, 5.1, 5.25, 0.14, 0.68, 0x2c2420);
    }
    raised(k, G, words('GREEN', "bold #px 'Trajan Pro', Cinzel, Optima, 'Gill Sans MT', Arial", 2.1, 0.62, 0.02), -0.1, 5.95, -0.48, 0.14, 0xfff0cc, 0x2a2420);
    raised(k, G, words('VALLEY RANCH', "bold #px 'Trajan Pro', Cinzel, Optima, 'Gill Sans MT', Arial", 3.7, 0.62, 0.02), 0, 5.2, -0.48, 0.14, 0xfff0cc, 0x2a2420);
  }
  hip(w, P, -a, a, -d, 0, h + 1, 3.4, { over: 1.6, tile: TILE, trim: BEAM, lamp: WARM });
  for (let i = 0; i < 4; i++) { const G = P.turn(0, -d / 2, i); const [q, e] = i % 2 ? [d / 2, a] : [a, d / 2]; brackets(w.plain, G, -q, q, h + 0.95, e, 1.4, 1.2); }
  sheetOf(w.plain, P, [-a, 7.3, -d], [a, 7.3, -d], [a, 7.3, 0], [-a, 7.3, 0], 0x7a5434);
  // the wings: lower, an arch on every side
  for (const s of [-1, 1]) {
    const [u0, u1] = s > 0 ? [a, wing] : [-wing, -a];
    const M = P.turn((u0 + u1) / 2, -3.2, 0);
    for (const G of [M, M.turn(0, -8.8, 2)]) { pierced(lit, G, -3.35, 3.35, 0, y, [{ u: 0, w: 3.9, y0: 0, y1: 4.5, arch: true }], 0, WALL, 0.7, TAN); wall(lit, G.turn(0, -0.7, 2), -3.35, 0, 3.35, 0, 4.5, y, WALL); for (const q of [-1, 1]) { ashlar(lit, G, q > 0 ? 2 : -3.35, q > 0 ? 3.35 : -2, 0, 1.6, 0.08, STONE, { h: 0.27, w: 0.7 }); solid(b, G, q > 0 ? 1.95 : -3.35, q > 0 ? 3.35 : -1.95, -0.7, 0, 0, y); } }
    const S = P.turn(s * wing, -7.6, s);
    pierced(lit, S, -4.4, 4.4, 0, y, [{ u: 0, w: 5.4, y0: 0, y1: 4.7, arch: true }], 0, WALL, 0.7, TAN);
    for (const q of [-1, 1]) solid(b, S, q > 0 ? 2.7 : -4.4, q > 0 ? 4.4 : -2.7, -0.7, 0, 0, y);
    sheetOf(w.plain, P, [u0, y - 0.1, -12], [u1, y - 0.1, -12], [u1, y - 0.1, -3.2], [u0, y - 0.1, -3.2], 0x7a5434);
    hip(w, P, u0, u1, -12, -3.2, y + 1, 2.4, { over: 0.9, tile: TILE, trim: BONE, lamp: WARM });
    for (const v of [-5.6, -9.6]) box(k.lamp, P, (u0 + u1) / 2 - 0.25, (u0 + u1) / 2 + 0.25, y - 0.24, y - 0.12, v - 0.25, v + 0.25, WARM);
  }
  for (const v of [-4, -7.5, -11]) { box(k.metal, P, -0.03, 0.03, 5.9, 7.3, v - 0.03, v + 0.03, 0x2c2420); box(k.lamp, P, -0.4, 0.4, 5.3, 5.9, v - 0.4, v + 0.4, 0xffd890); }
  // the roof between it and the hotel, and the hotel's own doors: of wood, shut; a sign beside them says where the way in is
  box(w.plain, P, -8, 8, 4.7, 5.2, -24.4, -d, BONE);
  sheetOf(w.plain, P, [-8, 4.68, -24.4], [8, 4.68, -24.4], [8, 4.68, -d], [-8, 4.68, -d], 0x7a5434);
  for (const u of [-7.4, 7.4]) for (const v of [-16.2, -20]) { pillar(w.plain, P, u, v, 0, 4.7, 0.26); solid(b, P, u - 0.35, u + 0.35, v - 0.35, v + 0.35, 0, 4.7); }
  for (let i = 0; i < 3; i++) box(k.lamp, P, -4.4 + i * 4.4 - 0.25, -4.4 + i * 4.4 + 0.25, 4.6, 4.68, -19.3, -18.8, WARM);
  const D = new Frame(7352.8 - O.x, 10416.86 - O.z, 0.2);
  const oak = k.art.cell(150, 130, (g, x, h2, dark) => {
    fill(g, dark ? '#6a3f20' : '#6b4426', 0, 0, x, h2);
    for (let i = 0; i < 4; i++) for (const [q, t] of [[0.06, 0.42], [0.52, 0.42]] as const) { fill(g, '#4c2c16', (i + 0.12) * (x / 4), h2 * q, (x / 4) * 0.76, h2 * t); fill(g, dark ? '#80502c' : '#7d5230', (i + 0.2) * (x / 4), h2 * (q + 0.03), (x / 4) * 0.6, h2 * (t - 0.06)); }
    fill(g, '#2c1a0e', x / 2 - 1.5, 0, 3, h2);
  });
  hangCell(k.art, oak, D, 0, 0.02, 3.8, 3.3, 0.12);
  const post = k.art.cell(190, 104, (g, x, q) => { fill(g, '#4c3526', 0, 0, x, q); g.strokeStyle = '#d8b070'; g.lineWidth = 3; g.strokeRect(5, 5, x - 10, q - 10); type(g, 'CASINO DOORS', x / 2, q * 0.33, x * 0.8, q * 0.24, { font: 'bold 100px Georgia, serif', color: '#ffe9c4' }); type(g, 'EAST SIDE, BY THE SHOPS', x / 2, q * 0.68, x * 0.82, q * 0.15, { font: 'bold 100px Georgia, serif', color: '#f0d2a0' }); });
  box(lit, P, 3.6, 6.4, 0, 2.4, -22, -21.5, STONE[0], false);
  solid(b, P, 3.6, 6.4, -22, -21.5, 0, 2.4);
  hangCell(k.art, post, P, 5, 0.75, 2.6, 1.42, -21.46);
  box(k.plain, P, -6.4, -4.4, 0, 1.1, -21.6, -21, 0x6a4630); box(k.plain, P, -6.5, -4.3, 1.1, 1.17, -21.7, -20.9, 0x2c2420); solid(b, P, -6.5, -4.3, -21.7, -20.9, 0, 1.17);
  standers(b, 'gvr-drive', [{ x: P.g(-5.4, -22.3)[0], y: 0, z: P.g(-5.4, -22.3)[1], yaw: 0, pose: 'talk' }]);
  b.light(0xffc478, 10, 26, ...P.p(0, 5, -8), 0);
  yield* w.lay({ up: { ...LIGHTS, night: 0.5, reach: 10 }, night: 0.22 });
  const paved = new Faces();
  paved.flat(([[-16, -23.4], [22, -23.4], [22, 14], [-16, 14]] as const).map(([u, v]) => P.g(u, v)), LOT_Y, true, 0xffffff, 0.7);
  paved.mesh(b, overLot(b, '#a08d7c', '#776456'), false);
  // gravel under the wood by the street and in the drive's loop (the map has one great car park there, stalls and all)
  const soil = new Faces();
  soil.flat(near([...W.drive.slice(1, 10), ...W.loop.slice(1, 4), [7333, 10447], [7333, 10430], [7287, 10430], [7337, 10552]], O), LOT_Y - 0.002, true, 0xffffff, 3);
  soil.mesh(b, overLot(b, '#b09878', '#a48c6c'), false);
  driveway(b, smooth(near(W.drive, O), 4).slice(0, -8), 8.4, 0.03);
  driveway(b, smooth(near(W.loop, O), 4).slice(0, -4), 6.4, 0.034);
  yield 'green valley drive';
}

// ---- the garden

function* garden(w: Works, blocked: Blocked): Generator<string> {
  const { b, k, lit } = w;
  deck(b, near(W.deck, O), 0.03, '#d9cfbd', '#c0b49e', 2.4, UNDER_WATER);
  pool(b, 'Green Valley Ranch pool', W.pools.map((r) => near(r, O)), { rim: 0xe8e2d4, water: 0x3fb4dc });
  // between the long lane and the round water a wall of dark blue tile, a white wing over its end
  const L = new Frame(7361.6 - O.x, 10286 - O.z, yawOf([-0.968, 0.25]));
  void L;
  const B = new Frame(7375.4 - O.x, 10311 - O.z, yawOf([-0.968, 0.25]));
  box(w.plain, B, -7, 8, 0, 1.5, -2.6, 2.6, BLUE, false);
  box(w.plain, B, -7.3, 8.3, 1.5, 1.72, -2.9, 2.9, WHITE);
  solid(b, B, -7.3, 8.3, -2.9, 2.9, 0, 1.72);
  const S = 14;
  const wingAt = (t: number): [number, number, number] => [-9 + t * 17, 1.7 + Math.sin(Math.PI * (0.08 + t * 0.86)) * 2.6, 2.5 - t * 1.1];
  for (let i = 0; i < S; i++) {
    const [[a, y0, c], [d, y1, e]] = [wingAt(i / S), wingAt((i + 1) / S)];
    const [p, q, r, s]: P3[] = [B.p(a, y0, c), B.p(d, y1, e), B.p(d, y1, -e), B.p(a, y0, -c)];
    w.plain.quad(p, q, r, s, WHITE);
    w.plain.quad(...([[a, y0 - 0.35, -c], [d, y1 - 0.35, -e], [d, y1 - 0.35, e], [a, y0 - 0.35, c]] as const).map((t) => B.p(...t)) as [P3, P3, P3, P3], 0xdcd8cc);
    w.plain.quad(B.p(a, y0 - 0.35, c), B.p(d, y1 - 0.35, e), B.p(d, y1, e), B.p(a, y0, c), WHITE);
    w.plain.quad(B.p(d, y1 - 0.35, -e), B.p(a, y0 - 0.35, -c), B.p(a, y0, -c), B.p(d, y1, -e), WHITE);
  }
  yield 'green valley pool';
  // ---- the grill: a low white house, its counter to the water
  const G = new Frame((7355.98 + 7320.82) / 2 - O.x, (10255.09 + 10265.11) / 2 - O.z, yawOf([0.274, 0.962]));
  const ring = near(W.grill, O);
  w.lit.prism(ring, 0, 4.1, WHITE, false, 0xe4e0d6);
  footprintColliders(b, ring, 0, 4.1);
  box(w.plain, G, -18, 18, 3.5, 3.9, -0.4, 4.4, WHITE);
  for (const u of [-17.4, -8.7, 0, 8.7, 17.4]) { box(w.plain, G, u - 0.2, u + 0.2, 0, 3.5, 3.8, 4.2, WHITE, false); solid(b, G, u - 0.25, u + 0.25, 3.75, 4.25, 0, 3.5); }
  hangCell(k.art, k.art.cell(300, 80, (g, x, y, dark) => {
    fill(g, dark ? '#e8b060' : '#8a7a62', 0, 0, x, y);
    for (let i = 0; i < 52; i++) fill(g, ['#3a8ab0', '#c8502a', '#e8e0d0', '#c89a3a', '#5a8a5a'][(i * 7) % 5], 5 + (i % 26) * 11.2, 10 + Math.floor(i / 26) * 26, 5, 17);
    for (const s of [28, 54]) fill(g, '#5a4634', 0, s, x, 3);
    fill(g, '#2c2420', 0, y * 0.8, x, y * 0.2);
  }), G, -4, 1.2, 12, 1.9, 0.06);
  box(w.plain, G, -10.4, 2.4, 0, 1.06, 1.1, 1.6, BLUE, false);
  box(k.plain, G, -10.6, 2.6, 1.06, 1.14, 0.95, 1.95, WHITE);
  solid(b, G, -10.6, 2.6, 0, 1.95, 0, 1.14, true);
  for (let i = 0; i < 6; i++) {
    const u = -9.6 + i * 2.2;
    const [x, z] = G.g(u, 2.6);
    k.plain.post(x, z, 0.05, 0, 0.72, 0xb8b2a6, 6);
    k.plain.post(x, z, 0.2, 0.72, 0.8, 0x2f8a9a, 12);
    b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: G.yaw + Math.PI, furniture: true, reach: 1.4 });
  }
  raised(k, G, words('THE BACKYARD', BLOCK_FONT, 7.4, 0.7), -4, 3.9, 4, 0.12, 0xfff4dc, BLUE);
  const [s0, s1] = [G.g(-10, 2.9), G.g(1.8, 2.9)];
  b.shopSpots.push({ kind: 'bar', catalog: 'gvr-pool', position: b.toWorld(s0[0], 0, s0[1]), end: b.toWorld(s1[0], 0, s1[1]), radius: 1.8, label: 'The Backyard (Green Valley Ranch)', hint: 'a frozen lemonade, sliders, a blue towel' });
  standers(b, 'gvr-grill', [{ x: G.g(-5, 0.5)[0], y: 0, z: G.g(-5, 0.5)[1], yaw: G.yaw, pose: 'talk' }]);
  for (const u of [-14, 12]) hangCell(k.art, niche(k, 1), G, u, 0.4, 3, 2.8, 0.05);
  // ---- tents: blue ones along the lane, white ones on the lawn, a couch in each
  const tent = (x: number, z: number, yaw: number, cloth: number, couch: number): void => {
    const C = new Frame(x - O.x, z - O.z, yaw);
    if (blocked(x, z, 2)) return;
    for (const [p, q] of [[-1.7, -1.5], [1.7, -1.5], [-1.7, 1.5], [1.7, 1.5]] as const) { const [px, pz] = C.g(p, q); box(w.plain, C, p - 0.08, p + 0.08, 0, 2.5, q - 0.08, q + 0.08, cloth, false); b.collider(px - 0.12, px + 0.12, pz - 0.12, pz + 0.12, 0, 2.5, true); }
    box(w.plain, C, -1.85, 1.85, 2.5, 2.7, -1.65, 1.65, cloth);
    if (cloth !== WHITE) { const t = C.p(0, 3.5, 0); const e = ([[-1.85, 1.65], [1.85, 1.65], [1.85, -1.65], [-1.85, -1.65]] as const).map(([p, q]) => C.p(p, 2.7, q)); for (let i = 0; i < 4; i++) w.plain.tri(e[i], e[(i + 1) % 4], t, cloth); }
    box(w.plain, C, -1.7, 1.7, 0.1, 2.5, -1.56, -1.5, shade(cloth, 0.9));
    box(w.plain, C, -1.35, 1.35, 0.05, 0.42, -1.3, -0.35, couch);
    box(w.plain, C, -1.35, 1.35, 0.42, 0.86, -1.42, -1.15, shade(couch, 0.85));
    const [sx, sz] = C.g(0, -0.8);
    b.seat({ kind: 'lounger', x: sx, y: 0, z: sz, h: 0.42, yaw, furniture: true, reach: 1.6 });
  };
  const court = yawOf(W.axis.out);
  const run = (x: number, z: number, n: number, step: number): P2[] => Array.from({ length: n }, (_, i) => [x + i * step * 0.2707, z + i * step * 0.9627] as const);
  for (const [x, z] of run(7374.6, 10262, 8, 4.7)) tent(x, z, court, 0x35607a, 0x2f8a9a);
  for (const [x, z] of run(7383.4, 10332.6, 5, 7)) tent(x, z, court, WHITE, 0xe8e2d4);
  yield 'green valley tents';
  const beds: [number, number, number, boolean?][] = [];
  for (const [i, [x, z]] of run(7334.6, 10271, 8, 4.4).entries()) if (z < 10301) beds.push([x - O.x, z - O.z, 1.3, i % 2 === 0]);
  for (const [i, [x, z]] of run(7343, 10270, 5, 5).entries()) beds.push([x - O.x, z - O.z, -1.84, i % 2 === 1]);
  for (const [i, [x, z]] of run(7352, 10268.4, 4, 5).entries()) beds.push([x - O.x, z - O.z, 1.3, i % 2 === 0]);
  for (const [x, z, yaw] of [[7364.6, 10322.6, -1.8], [7365.8, 10327.4, -1.8], [7349, 10334.6, 2.9], [7354.6, 10333, 2.9]] as const) beds.push([x - O.x, z - O.z, yaw, true]);
  loungers(w, beds, 0x2f9aa4, 0xf4f0e4);
  // ---- the lawn with clipped hedges in squares, laid out before the arcade
  const lawn = new Faces();
  const H = new Frame(7356 - O.x, 10356 - O.z, court - Math.PI / 2);
  const rows: number[] = POTS.flatMap(([x, z]) => [POTTED, x + O.x, z + O.z, 1.1]);
  const world = (u: number, v: number): P2 => { const [x, z] = H.g(u, v); return [x + O.x, z + O.z]; };
  for (const u of [-7.4, 7.4]) for (const v of [-14, -6.6, 0.8, 8.2]) {
    lawn.flat(([[u - 4.6, v - 3], [u + 4.6, v - 3], [u + 4.6, v + 3], [u - 4.6, v + 3]] as const).map(([p, q]) => H.g(p, q)), 0.05, true, 0x5d8a3c);
    for (let i = 0; i <= 5; i++) for (const s of [-2.7, 2.7]) rows.push(HEDGE, ...world(u - 4 + i * 1.6, v + s), 0);
    for (const s of [-4.3, 4.3]) for (const q of [-1.2, 1.2]) rows.push(HEDGE, ...world(u + s, v + q), 0);
    rows.push(CYPRESS, ...world(u, v), 2.4);
    for (const q of [-2.4, 2.4]) rows.push(SHRUB, ...world(u + q, v), 0.7);
  }
  lawn.mesh(b, forecourt(b, '#5d8a3c', '#558036'), false);
  yield* w.lay({ up: { ...LIGHTS, reach: 5 }, night: 0.22 });
  sitters(b, (s) => s.kind === 'lounger' || s.kind === 'stool', (i) => i % 7 === 2);
  // ---- date palms in a grove along the east wing, in rows by the water, before both doors
  const palm = (x: number, z: number, h: number): void => { rows.push(DATE, x, z, h); };
  for (let i = 0; i < 9; i++) for (const t of [10, 16]) { const s = 20 + i * 7; const [x, z] = [W.axis.x + s * 0.2707 - t * 0.9627, W.axis.z + s * 0.9627 + t * 0.2707]; if (!W.pools.some((r) => inside(x, z, r)) && !(t === 16 && i < 7)) palm(x, z, 7 + ((i * 5 + t) % 4) * 0.7); }
  for (const [x, z] of [...run(7338.4, 10276, 4, 8), ...run(7348, 10273, 3, 8), ...run(7333.6, 10310, 5, 9), ...run(7379.4, 10329, 5, 8.6), ...run(7391.6, 10340, 3, 9)]) palm(x, z, 7.4 + (Math.abs(x) % 3) * 0.6);
  // a bed of shrubs along the wings' feet
  for (const [r, from] of [[W.east, [19, 23]], [W.west, [22, 30, 40, 44]]] as const) for (const i of from) { const { F, l } = sides(near(r, O))[i]; for (let u = -l / 2 + 1.5; u < l / 2 - 1; u += 3.4) { const [x, z] = F.g(u, 2.6); rows.push(SHRUB, x + O.x, z + O.z, 0.7); } }
  const D = new Frame(DOOR.x, DOOR.z, yawOf(DOOR.out));
  for (const s of [-1, 1]) {
    palm(...D.g(s * 4.4, 8.4), 8.6); palm(...D.g(s * 6, 9.4), 7.8); palm(...D.g(s * 11, 5), 8.2);
    for (let i = 0; i < 4; i++) rows.push(HEDGE, ...D.g(s * (3.6 + i * 1.1), 6.9), 0);
    for (let i = 0; i < 3; i++) rows.push(BED, ...D.g(s * (12.4 + i * 3.2), 3), 1.2);
    rows.push(LEAF, ...D.g(s * 14, 2.6), 3.6);
  }
  const P = new Frame(W.pavilion.x, W.pavilion.z, 0);
  for (const s of [-1, 1]) {
    for (const [i, q] of [2.5, 3.2, 3.9].entries()) rows.push(CYPRESS, ...P.g(s * q, 1.4 - i * 0.2), 5.4 - i * 0.5);
    palm(...P.g(s * 7, 3.6), 9); palm(...P.g(s * 12, 5), 9.4); palm(...P.g(s * 4.6, 6.4), 3.4);
    rows.push(BED, ...P.g(s * 6.6, 4.8), 1.4, BED, ...P.g(s * 9.4, 2.6), 1.4);
  }
  for (let i = 0; i < 6; i++) rows.push(SHRUB, ...P.g(-5 + i * 2, 3.4), 0.7);
  // between the hotel's drive and the street: a wood of small trees and palms over shrubs; a round bed in the drive's loop
  const paths = [W.drive, W.loop].map((l) => smooth(l, 4).slice(0, -4));
  const onDrive = (x: number, z: number): boolean => paths.some((l) => l.some(([p, q], i) => { const [e, f] = l[Math.min(l.length - 1, i + 1)]; const t = Math.max(0, Math.min(1, ((x - p) * (e - p) + (z - q) * (f - q)) / ((e - p) ** 2 + (f - q) ** 2 || 1))); return Math.hypot(x - p - (e - p) * t, z - q - (f - q) * t) < 6.4; }));
  for (let i = 0; i < 15; i++) for (let j = 0; j < 9; j++) {
    const [x, z] = [7300 + j * 8.4 + ((i * 7 + j * 3) % 5) * 0.8, 10428 + i * 8.2 + ((i * 3 + j * 5) % 4) * 0.9];
    const street = 7253 + (z - 10380) * 0.42 + 13;
    if (x < street || x > 7374 || onDrive(x, z) || inside(x, z, W.porch) || (x > 7336 && z < 10447)) continue;
    const q = (i * 5 + j * 3) % 7;
    if (q < 3) rows.push(LEAF, x, z, 4 + (q + (i % 2)) * 0.5);
    else if (q < 4) palm(x, z, 8 + (j % 3) * 0.7);
    else rows.push(SHRUB, x, z, 0.8);
  }
  for (let i = 0; i < 7; i++) rows.push(SHRUB, 7353 + Math.cos(i * 0.9) * 4.4, 10463.6 + Math.sin(i * 0.9) * 4.4, 0.8);
  rows.push(BED, 7353, 10463.6, 1.6); palm(7351, 10462, 9); palm(7355, 10465, 8);
  // along the casino's street front: small trees and palms between the arches
  for (const [i, u] of [[79, 0], [83, -8], [83, 2], [83, 9], [66, 0], [61, -8], [61, 6]] as const) { const { F } = sides(near(W.casino, O))[i]; const [x, z] = F.g(u, 4.2); palm(x + O.x, z + O.z, 8); }
  for (const i of [3, 5, 9, 11, 13]) { const { F, l } = sides(near(W.casino, O))[i]; for (let u = -l / 2 + 2; u < l / 2 - 1; u += 5) { const [x, z] = F.g(u, 2.6); rows.push(BED, x + O.x, z + O.z, 1.2); } }
  yield* plant(b, rows, O, blocked);
  yield 'green valley grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* hotel(w);
  yield* casino(w);
  yield* drive(w);
  yield* garden(w, blocked);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1300, paving: null, estimate: { vertices: 450000, geometryMB: 19, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
