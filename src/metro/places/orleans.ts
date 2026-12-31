// The Orleans on Tropicana, after photographs: two towers in an L, cream with columns of windows between green shutters, a band of iron lace under every second floor, corners under
// slate; before them a street of houses out of New Orleans (orleansFronts.ts), in its middle the high slate roof over the glass wall with the doors; round the corner a curved gable
// with a niche, and the roof the cars drive under; the pool among date palms with its orange sails; the arena over the road, and by Tropicana the sign with the two masks.
// Numbers: orleansPlan.ts; its rooms: realMap/orleansFacts.ts.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/orleansFacts.ts';
import '../../world/orleansCatalogs';
import { HAND_FONT, ROMAN_FONT, words } from '../../districts/boneyardKit.ts';
import { flagpole, pierced, raised, shade, slope, surround } from '../../districts/civicKit.ts';
import type { Hole } from '../../districts/civicKit.ts';
import { Frame, arc, box, bulbs, fence, hangCell, plate, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import { forecourt } from '../../districts/hallKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import { BED, DATE, FAN, HEDGE, LEAF, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { C, ball, brick, gallery, lantern, layHouses, loggia, mansard, mask, nameOf, pediment, pictures, plasterHouse, railing, temple, valance } from './orleansFronts.ts';
import { ORLEANS as W } from './orleansPlan.ts';
import { LOT_Y, UNDER_WATER, Works, archPane, deck, driveway, inside, near, once, overLot, plantRoom, pool, sides } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = W.origin;
const X = (x: number): number => x - O.x;
const Z = (z: number): number => z - O.z;
/** Fronts by the way they look: u is local x to the south, minus z to the east, minus x to the north, z to the west. */
const south = (z: number): Frame => new Frame(0, Z(z), 0);
const east = (x: number): Frame => new Frame(X(x), 0, Math.PI / 2);
const north = (z: number): Frame => new Frame(0, Z(z), Math.PI);
const west = (x: number): Frame => new Frame(X(x), 0, -Math.PI / 2);

const [WALL, TRIM, BELT, SHUT, IRON, STONE, BERRY] = [0xe9ddc2, 0xf3ecda, 0x86b5ab, 0x2f6a4c, 0x1f3a2f, 0xd8cbb0, 0xc23a5c];
const P = W.pair;
const EAVE = W.base + W.pairs * P;

// ---- the towers

/** Two floors of a column of windows: a pair of windows on each, a black band of iron between. Three rooms in ten are lit. */
const pairPane = (k: Kit, i: number) => once(k, `pair${i % 6}`, 112, 138, (g, w, h, dark) => {
  fill(g, dark ? '#1b2320' : '#3c5a50', 0, 0, w, h);
  for (const [r, y] of [[0, 4], [1, 70]] as const) for (const s of [0, 1]) {
    const on = dark && (i * 5 + r * 3 + s * 7) % 6 < 2;
    const x = 5 + s * 54;
    fill(g, dark ? '#8f8a78' : '#eee8d6', x, y, 48, r ? 64 : 56);
    const wash = g.createLinearGradient(0, y, 0, y + 60);
    wash.addColorStop(0, on ? '#ffe3a4' : dark ? '#10161a' : '#8b9da3');
    wash.addColorStop(1, on ? '#e8a850' : dark ? '#0b1013' : '#39474c');
    g.fillStyle = wash;
    g.fillRect(x + 3, y + 3, 42, (r ? 64 : 56) - 6);
    fill(g, dark ? '#8f8a78' : '#eee8d6', x + 22.5, y, 3, 60);
    if ((i + s + r) % 3 === 0) fill(g, on ? '#f4e4c4' : dark ? '#1a2024' : '#c9c8bc', x + 3, y + 3, 11, (r ? 64 : 56) - 6);
  }
  fill(g, '#12181a', 0, 61, w, 8);
  for (let x = 2; x < w; x += 6) fill(g, dark ? '#2c3a34' : '#39544a', x, 62, 2, 6);
});
/** The lace of a balcony, its slab, the arched foot under it. */
const balcony = (k: Kit) => once(k, 'balcony', 160, 62, (g, w, h, dark) => {
  const [a, c] = dark ? ['#23493a', '#0c1713'] : ['#3a7a5c', '#1c3a2d'];
  fill(g, c, 0, 0, w, 40);
  g.strokeStyle = g.fillStyle = a;
  g.fillRect(0, 0, w, 5); g.fillRect(0, 36, w, 8);
  g.lineWidth = 2.6;
  for (let i = 0; i < 10; i++) { const x = 8 + i * 16; g.beginPath(); g.ellipse(x, 21, 6, 13, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - 8, 6); g.lineTo(x + 8, 36); g.moveTo(x + 8, 6); g.lineTo(x - 8, 36); g.stroke(); }
  g.beginPath(); g.moveTo(0, 44); g.lineTo(w, 44); g.lineTo(w, h); g.quadraticCurveTo(w * 0.94, 48, w / 2, 48); g.quadraticCurveTo(w * 0.06, 48, 0, h); g.closePath(); g.fill();
});
const leaf = (k: Kit) => once(k, 'leafshut', 34, 130, (g, w, h, dark) => {
  const [a, c] = dark ? ['#2b5c45', '#14301f'] : ['#4a8c69', '#2a5e43'];
  fill(g, a, 0, 0, w, h);
  for (const [y0, y1] of [[5, 60], [70, 125]] as const) { fill(g, c, 5, y0, w - 10, y1 - y0); for (let y = y0 + 1; y < y1; y += 5) fill(g, a, 5, y, w - 10, 3); }
});
const slot = (k: Kit) => once(k, 'slot', 30, 138, (g, w, h, dark) => {
  fill(g, dark ? '#0e1412' : '#33463f', 0, 0, w, h);
  for (let i = 0; i < 4; i++) { fill(g, dark ? '#4e6a5c' : '#5f9a80', 2, i * 34 + 2, w - 4, 30); fill(g, dark ? (i % 2 ? '#c89a50' : '#141b1e') : '#71858a', 5, i * 34 + 5, w - 10, 24); }
});
const great = (k: Kit) => once(k, 'great', 150, 270, (g, w, h, dark) => {
  fill(g, dark ? '#24523e' : '#3f8264', 0, 0, w, h);
  for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) fill(g, dark ? ((r * 3 + c) % 4 === 1 ? '#d8b060' : '#17231f') : ['#5e767c', '#6f888d', '#4c6167'][(r + c) % 3], 10 + c * 33.5, 10 + r * 36.6, 29, 32);
  fill(g, dark ? '#1b3f30' : '#2f6a4c', 0, h * 0.42, w, 6);
});

/** One face of a tower: columns of windows sunk in a cream wall, from the pair of floors `from` up. */
function face(w: Works, F: Frame, u0: number, u1: number, cols: readonly (readonly [u: number, wide: number])[], from: number, seed: number): void {
  const { lit, k, plain } = w;
  const lo = W.base + from * P;
  const foot = from ? 11.8 : 0;
  pierced(lit, F, u0, u1, foot, EAVE, cols.map(([u, wide]): Hole => ({ u, w: wide, y0: lo, y1: EAVE - 0.7 })), 0, WALL, 0.5, 0x5a6a60);
  for (let r = from; r < W.pairs; r++) {
    const y = W.base + r * P;
    box(lit, F, u0, u1, y + 0.18, y + 0.82, 0, 0.09, BELT, false);
    for (const [i, [u, wide]] of cols.entries()) {
      const s = i * 5 + r * 7 + seed;
      const tall = r === W.pairs - 1 ? P - 0.7 : P;
      hangCell(k.art, pairPane(k, s + ((s * s) & 3)), F, u, y, wide, tall, -0.46);
      box(plain, F, u - wide / 2 - 0.3, u + wide / 2 + 0.3, y - 0.12, y + 0.06, -0.46, 0.66, IRON);
      hangCell(k.art, balcony(k), F, u, y - 0.62, wide + 0.6, 1.72, 0.68);
      for (const q of [-1, 1]) {
        const m = u + q * (wide / 2 + 0.5);
        box(plain, F, m - 0.46, m + 0.46, y + 1.24, y + 4.86, 0, 0.13, SHUT, false);
        hangCell(k.art, leaf(k), F, m, y + 1.24, 0.92, 3.62, 0.15);
      }
    }
  }
}

/** The end of a wing, or the block in the middle of the south face: a great window in green on brackets under the eave, a slot of small ones below it. */
function end(w: Works, F: Frame, u0: number, u1: number, m: number, foot: number): void {
  const { lit, k, plain } = w;
  const top = EAVE - 1;
  pierced(lit, F, u0, u1, foot, EAVE, [{ u: m, w: 1.5, y0: Math.max(foot, 1.7), y1: top - 13 }], 0, WALL, 0.45, 0x5a6a60);
  for (let y = top - 13 - P; y > foot - P; y -= P) { const a = Math.max(y, Math.max(foot, 1.7)); if (y + P - a > 0.4) hangCell(k.art, slot(k), F, m, a, 1.5, y + P - a, -0.42); }
  for (let r = 0; r < W.pairs; r++) { const y = W.base + r * P; if (y > foot) box(lit, F, u0, u1, y + 0.18, y + 0.82, 0, 0.09, BELT, false); }
  box(plain, F, m - 3, m + 3, top - 11.2, top, -0.2, 1.1, SHUT);
  hangCell(k.art, great(k), F, m, top - 11, 5.7, 10.8, 1.13);
  box(lit, F, m - 3.4, m + 3.4, top - 11.7, top - 11.2, -0.2, 1.5, TRIM);
  box(lit, F, m - 3.4, m + 3.4, top, top + 0.4, -0.2, 1.5, TRIM);
  for (const q of [-2.6, 2.6]) for (const [a, d] of [[12.4, 1.1], [13, 0.6]] as const) box(lit, F, m + q - 0.3, m + q + 0.3, top - a, top - a + 0.8, 0, d, TRIM);
  for (const q of [-1, 1]) { box(plain, F, m + q * 3.7 - 0.5, m + q * 3.7 + 0.5, top - 11, top - 0.2, 0, 0.16, SHUT, false); for (const y of [top - 11, top - 5.6]) hangCell(k.art, leaf(k), F, m + q * 3.7, y, 1, 5.3, 0.18); }
}

/** Steps of cream under the roof's edge, and over them a plain wall where no slate stands (`high`: from and to). */
function crown(w: Works, F: Frame, u0: number, u1: number, ...high: readonly (readonly [number, number])[]): void {
  const { lit } = w;
  for (const [y, h, d, c] of [[EAVE, 0.7, 0.35, TRIM], [EAVE + 0.7, 0.45, 0.75, TRIM], [EAVE + 1.15, 0.35, 1.15, TRIM]] as const) box(lit, F, u0, u1, y, y + h, -0.6, d, c);
  for (const [a, c] of high) {
    box(lit, F, a, c, EAVE + 1.5, W.crown - 0.5, -0.6, 0.1, WALL, false);
    box(lit, F, a, c, W.crown - 0.5, W.crown, -0.7, 0.35, TRIM);
  }
}

/** The name on a board with a bow in its top, leaves of plaster at its sides. */
function board(w: Works, F: Frame, u: number): void {
  const { k, lit } = w;
  const y = EAVE + 0.8;
  const ring: P2[] = [[u - 15.5, y], [u + 15.5, y], [u + 15.5, y + 3.9], [u + 10.5, y + 3.9], [u + 10.5, y + 4.6], ...arc(u, y + 4.6, 9, 2.4, 0, Math.PI, 14), [u - 10.5, y + 4.6], [u - 10.5, y + 3.9], [u - 15.5, y + 3.9]];
  plate(lit, F, ring, 1.6, TRIM, 1.7);
  const inner = arc(u, y + 4.3, 8.6, 2.15, 0, Math.PI, 14);
  for (let i = 1; i < inner.length; i++) { const [a, c] = [inner[i - 1], inner[i]]; lit.quad(F.p(c[0], c[1], 1.78), F.p(a[0], a[1], 1.78), F.p(a[0], a[1] + 0.26, 1.78), F.p(c[0], c[1] + 0.26, 1.78), STONE); }
  for (const s of [-1, 1]) hangCell(k.art, once(k, `scroll${s}`, 110, 70, (g, x, h, dark) => {
    g.translate(x / 2, 0); g.scale(s, 1); g.translate(-x / 2, 0);
    for (const [q, c] of [[2, dark ? '#5c5648' : '#b3a688'], [0, dark ? '#a29a84' : '#fffaf0']] as const) { g.strokeStyle = c; g.lineWidth = 5; for (const [cx, cy, r, a] of [[24, 40, 17, 0], [52, 26, 13, 1], [78, 44, 15, 2], [98, 24, 9, 3]] as const) { g.beginPath(); g.arc(cx + q, cy + q, r, a, a + 4.9); g.stroke(); g.beginPath(); g.arc(cx + q, cy + q, r * 0.42, a + 1, a + 5); g.stroke(); } }
  }), F, u + s * 13, y + 0.7, 4.6, 2.9, 1.64);
  nameOf(k, F, u, y + 2.7, 1.66, 21, 0.4, BERRY, 0x541a2c);
  box(k.lamp, F, u - 14, u + 14, y - 0.14, y, 1.3, 1.5, C.warm);
}

function* towers(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const [c, s, n] = [W.cross, W.stem, W.low];
  const [S, N, E, V] = [south(c.z1), north(c.z0), east(s.x1), west(s.x0)];
  const run = (from: number, step: number, count: number, wide = 4.7): [number, number][] => Array.from({ length: count }, (_, i) => [from + i * step, wide]);
  // the long face to the street: seven columns, a block with the great window, six columns
  face(w, S, X(c.x0), 13.6, run(-52.6, 9.8, 7), 2, 0);
  end(w, S, 13.6, 28.6, 21.1, 11.8);
  face(w, S, 28.6, X(c.x1), run(35.4, 10, 6), 2, 40);
  yield 'orleans south face';
  face(w, N, -X(s.x0), -X(c.x0), [...run(-7.4, 9.3, 6), [47.6, 4.7], [55.4, 2.4]], 0, 3);
  face(w, N, -X(c.x1), -X(s.x1), run(-85.6, 10.3, 5), 0, 9);
  yield 'orleans north face';
  face(w, V, Z(s.z0), Z(s.z1), run(-149.4, 9.3, 11), 0, 21);
  yield 'orleans west face';
  face(w, E, -Z(s.z1), -Z(s.z0), run(56.4, 9.3, 11), 0, 33);
  yield 'orleans east face';
  end(w, east(c.x1), -Z(c.z1), -Z(c.z0), 39.25, 0);
  end(w, west(c.x0), Z(c.z0), Z(c.z1), -39.25, 0);
  end(w, north(s.z0), -X(s.x1), -X(s.x0), -25.25, 0);
  // the edge of the roof all round, then slate over the free ends and over the block in the middle
  crown(w, S, X(c.x0), X(c.x1), [X(c.x0) + 10.5, 14.6], [27.6, X(c.x1) - 9.5]);
  crown(w, N, -X(s.x0) + 1.2, -X(c.x0), [-X(s.x0) + 0.6, -X(c.x0) - 10.5]);
  crown(w, N, -X(c.x1), -X(s.x1) - 1.2, [-X(c.x1) + 9.5, -X(s.x1) - 0.6]);
  crown(w, V, Z(s.z0), Z(s.z1) - 1.2, [Z(s.z0) + 10.5, Z(s.z1) - 0.1]);
  crown(w, E, -Z(s.z1) + 1.2, -Z(s.z0), [-Z(s.z1) + 0.1, -Z(s.z0) - 10.5]);
  crown(w, east(c.x1), -Z(c.z1), -Z(c.z0));
  crown(w, west(c.x0), Z(c.z0), Z(c.z1));
  crown(w, north(s.z0), -X(s.x1), -X(s.x0));
  const slate = 0x6d757e;
  const R = new Frame(0, 0, 0);
  const cap = (x0: number, x1: number, z0: number, z1: number, open: readonly [number, number, number, number]): void => mansard(w, R, X(x0), X(x1), Z(z0), Z(z1), EAVE + 1.5, 3.9, 1.5, { sides: open, tile: slate, over: 0.5 });
  cap(c.x0, c.x0 + 10.5, c.z0, c.z1, [1, 0, 1, 1]);
  cap(c.x1 - 9.5, c.x1, c.z0, c.z1, [1, 1, 1, 0]);
  cap(s.x0, s.x1, s.z0, s.z0 + 10.5, [0, 1, 1, 1]);
  cap(-2585.4, -2572.4, c.z1 - 8, c.z1, [1, 0, 0, 0]);
  lit.flat([[X(c.x0), Z(c.z1)], [X(c.x1), Z(c.z1)], [X(c.x1), Z(c.z0)], [X(s.x1), Z(s.z1)], [X(s.x1), Z(s.z0)], [X(s.x0), Z(s.z0)], [X(s.x0), Z(s.z1)], [X(c.x0), Z(c.z0)]], W.crown - 1.4, true, 0xcfcac0);
  board(w, S, -21);
  board(w, N, 27);
  board(w, V, -101);
  board(w, E, 101);
  flagpole(k, S, 33, -7, W.crown - 1, 9, 4.2);
  for (const [q, z0, z1] of [[-2612, 1266, 1272], [-2535, 1266, 1272]] as const) { box(w.plain, R, X(q) - 6, X(q) + 6, W.crown - 1.4, W.crown + 1.6, Z(z0), Z(z1), 0xc9c1ae); }
  plantRoom(w.plain, [[X(s.x0) + 2, Z(s.z0) + 14], [X(s.x1) - 2, Z(s.z0) + 14], [X(s.x1) - 2, Z(s.z1)], [X(s.x0) + 2, Z(s.z1)]], W.crown - 1.4, 7, 5);
  // the low house on its north side, and the wall round the yard beside it
  const low: P2[] = [[X(n.x0), Z(n.z0)], [X(n.x1), Z(n.z0)], [X(n.x1), Z(n.z1)], [X(n.x0), Z(n.z1)]];
  for (const { F, l } of sides(low)) { wall(lit, F, -l / 2, 0, l / 2, 0, 0, 7.4, WALL); box(lit, F, -l / 2, l / 2, 6.7, 7.1, 0, 0.25, TRIM); box(lit, F, -l / 2, l / 2, 7.4, 7.6, -0.4, 0.4, TRIM); box(lit, F, -l / 2, l / 2, 0, 0.9, 0, 0.1, STONE, false); for (let u = -l / 2 + 3; u < l / 2 - 2; u += 6) box(lit, F, u - 0.35, u + 0.35, 0.9, 6.7, 0, 0.16, TRIM, false); }
  lit.flat(low, 7, true, 0xcfcac0);
  plantRoom(w.plain, low, 7, 6, 9);
  for (const [x0, x1, z0, z1] of [[-2612.2, -2586.1, 1102.6, 1103], [-2612.2, -2611.8, 1103, 1145], [-2612.2, -2601, 1144.6, 1145], [-2601.2, -2600.8, 1145, 1153], [-2600.8, -2586.4, 1152.4, 1152.8]] as const) { box(lit, R, X(x0), X(x1), 0, 3.2, Z(z0), Z(z1), WALL); box(lit, R, X(x0) - 0.1, X(x1) + 0.1, 3.2, 3.4, Z(z0) - 0.1, Z(z1) + 0.1, TRIM); b.collider(X(x0), X(x1), Z(z0), Z(z1), 0, 3.4); }
  b.collider(X(c.x0), X(c.x1), Z(c.z0), Z(c.z1), 0, W.crown);
  b.collider(X(s.x0), X(s.x1), Z(s.z0), Z(s.z1), 0, W.crown);
  b.collider(X(n.x0), X(n.x1), Z(n.z0), Z(n.z1), 0, 7.6);
  yield* w.lay({ up: { glow: 0xffe0a8, night: 0.34, y: 0, reach: 42 }, night: 0.2 });
}

// ---- the casino under its flat roof

function* casino(w: Works): Generator<string> {
  const { b, lit, k } = w;
  const ring = near(W.casino, O);
  const H = W.wall;
  footprintColliders(b, ring, 0, H);
  w.plain.flat(ring, H - 0.5, true, 0xddd8cc);
  const V = west(-2744);
  const [z0, z1] = [Z(1271), Z(1431)];
  wall(lit, V, z0, 0, z1, 0, 0, H, WALL);
  box(lit, V, z0, z1, H - 1.4, H - 0.9, 0, 0.4, TRIM);
  box(lit, V, z0, z1, H - 0.2, H + 0.25, -0.4, 0.5, TRIM);
  box(lit, V, z0, z1, 0, 1.2, 0, 0.18, STONE, false);
  box(lit, V, z0, z1, 6.1, 6.5, 0, 0.22, TRIM, false);
  for (let u = z0 + 5; u < z1; u += 10) {
    if (Math.abs(u - Z(1376)) < 13) continue;
    box(lit, V, u - 0.7, u + 0.7, 1.2, H - 1.4, 0, 0.3, TRIM, false);
    lantern(w, V, u, 4, 0.3);
    if (u + 10 < z1) { box(lit, V, u + 2, u + 8, 7.4, 10.4, 0, 0.12, STONE, false); box(w.plain, V, u + 2.3, u + 7.7, 7.7, 10.1, 0.02, 0.15, C.teal, false); box(lit, V, u + 2.6, u + 7.4, 8, 9.8, 0.05, 0.18, WALL, false); }
  }
  // a gable in a bow over the middle of its long side, a mask in it
  const g0 = Z(1376);
  plate(lit, V, [[g0 - 12, 0], [g0 + 12, 0], [g0 + 12, H + 0.6], ...arc(g0, H + 0.6, 9, 3.4, 0, Math.PI, 12), [g0 - 12, H + 0.6]], 0.8, WALL, 1.6);
  const bow = arc(g0, H + 0.6, 9.2, 3.6, 0, Math.PI, 12);
  for (let i = 1; i < bow.length; i++) { const [a, c] = [bow[i - 1], bow[i]]; lit.quad(V.p(c[0], c[1] - 0.45, 1.1), V.p(a[0], a[1] - 0.45, 1.1), V.p(a[0], a[1], 1.1), V.p(c[0], c[1], 1.1), TRIM); lit.quad(V.p(a[0], a[1], 1.1), V.p(a[0], a[1], -0.9), V.p(c[0], c[1], -0.9), V.p(c[0], c[1], 1.1), TRIM); }
  hangCell(k.art, mask(k, 1), V, g0, 8.4, 5.4, 5.4, 0.86);
  for (const [q, i] of [[-7.6, 0], [7.6, 2]] as const) hangCell(k.art, mask(k, i), V, g0 + q, 8.2, 3, 3, 0.86);
  box(lit, V, g0 - 12.2, g0 + 12.2, 6.1, 6.6, 0.8, 1.1, TRIM);
  // the other sides: to the towers, to the garage
  for (const [F, a, c] of [[north(1271), -X(-2679.2), -X(-2744)], [north(1293.2), -X(-2596), -X(-2670.5)], [west(-2670.6), Z(1272), Z(1293.2)], [east(-2596), -Z(1293.2), -Z(1281.9)]] as const) { wall(lit, F, a, 0, c, 0, 0, H, WALL); box(lit, F, a, c, H - 0.2, H + 0.25, -0.4, 0.4, TRIM); }
  // three roofs a little higher than the rest (the picture house, its foyer, the hall for bingo and shows)
  const R = new Frame(0, 0, 0);
  for (const [x0, x1, q0, q1, y] of [[-2743, -2708, 1301, 1429, 2.8], [-2708, -2684.5, 1301, 1428, 1.8], [-2610, -2542, 1295, 1331, 2]] as const) { box(w.plain, R, X(x0), X(x1), H - 0.5, H + y, Z(q0), Z(q1), 0xd6d0c3, false); box(w.plain, R, X(x0) - 0.15, X(x1) + 0.15, H + y, H + y + 0.2, Z(q0) - 0.15, Z(q1) + 0.15, 0xe6e1d6); b.collider(X(x0), X(x1), Z(q0), Z(q1), H, H + y); }
  plantRoom(w.plain, ring, H - 0.5, 46, 23, (x, z) => { const [q, t] = [x + O.x, z + O.z]; return q > -2682 && !(q > -2612 && q < -2540 && t < 1334) && t < 1420 && Math.abs(q - DOOR.x) > 16; });
  yield* w.lay({ up: { glow: 0xffd9a0, night: 0.32, y: 0, reach: 9 }, night: 0.14 });
}

// ---- the street of houses, from the picture house to the corner

/** The high slate roof over the way in: big piers, a wall of glass far behind them, the name in neon, a scrolled window in the roof. */
function portico(w: Works, F: Frame, u0: number, u1: number): void {
  const { b, k, lit, plain } = w;
  const m = (u0 + u1) / 2;
  const [D, back, Y] = [2, -6.5, 13.4];
  const inner = 10.5;
  for (const s of [-1, 1]) {
    const [a, c] = s > 0 ? [m + inner, u1] : [u0, m - inner];
    for (let y = 0; y < Y - 0.2; y += 0.95) box(lit, F, a, c, y + 0.03, Math.min(Y, y + 0.92), -0.6, D, STONE, false);
    box(lit, F, a + 0.06, c - 0.06, 0, Y, -0.6, D - 0.06, shade(STONE, 0.7), false);
    box(lit, F, a - 0.25, c + 0.25, 0, 1.3, -0.6, D + 0.25, STONE);
    box(lit, F, a - 0.3, c + 0.3, Y - 1.4, Y - 0.9, -0.6, D + 0.3, TRIM);
    solid(b, F, a - 0.25, c + 0.25, -0.6, D + 0.25, 0, Y);
    // the side walls of the recess are of brick
    const G = F.turn(m + s * inner, 0, s > 0 ? 3 : 1);
    wall(brick(w), G, s > 0 ? back : 0.6, 0, s > 0 ? -0.6 : -back, 0, 0, Y, 0xcf917c);
    for (const [q, y] of [[-3.4, 3], [-3.4, 8]] as const) lantern(w, G, s > 0 ? q : -q, y, 0);
    lantern(w, F, (a + c) / 2 - 0.9, 3.4, D); lantern(w, F, (a + c) / 2 + 0.9, 3.4, D);
  }
  // beams in steps, each one farther out; a line of light under every step
  sheetOf(plain, F, [m - inner, Y, back], [m + inner, Y, back], [m + inner, Y, 0], [m - inner, Y, 0], 0xd9d2bd);
  for (const [y, h, d, c] of [[Y, 1.5, D, TRIM], [Y + 1.5, 0.35, D + 0.5, STONE], [Y + 1.85, 1.1, D + 0.25, TRIM], [Y + 2.95, 0.4, D + 0.8, STONE], [Y + 3.35, 0.8, D + 0.55, TRIM], [Y + 4.15, 0.65, D + 1.3, TRIM]] as const) box(lit, F, u0 - (d - D), u1 + (d - D), y, y + h, back, d, c);
  for (const [y, v] of [[Y + 1.5, D + 0.12], [Y + 2.95, D + 0.36], [Y + 4.15, D + 0.66]] as const) box(k.lamp, F, u0 - 0.2, u1 + 0.2, y - 0.09, y, v, v + 0.1, 0xc8f07c);
  for (let i = 0; i < 5; i++) hangCell(k.art, valance(k, C.teal), F, m - inner + (i + 0.5) * (inner * 0.4), Y - 1.5, inner * 0.4, 1.55, 0.1);
  for (let i = 0; i < 12; i++) box(k.lamp, F, m - 8.8 + (i % 4) * 5.87 - 0.16, m - 8.8 + (i % 4) * 5.87 + 0.16, Y - 0.06, Y - 0.01, -5.4 + Math.floor(i / 4) * 2, -5.1 + Math.floor(i / 4) * 2, C.warm);
  const roof = Y + 4.8;
  mansard(w, F, u0 - 0.6, u1 + 0.6, -13, D + 0.9, roof, 5.6, 4.4, { tile: 0x6f767e });
  solid(b, F, u0, u1, -11, D, Y, roof);
  solid(b, F, u0 + 3, u1 - 3, -10, -1.5, roof, roof + 5.4);
  // the window in the roof, between scrolls, under a bowed head
  const v = D + 0.7;
  box(lit, F, m - 1.7, m + 1.7, roof - 0.2, roof + 5.2, v - 4, v, TRIM, false);
  for (const s of [-1, 1]) {
    plate(lit, F, [[m + s * 1.7, roof], [m + s * 3.1, roof], ...arc(m + s * 2.5, roof + 0.95, 0.8, 0.8, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI * 0.6 : Math.PI * 0.4, 5), [m + s * 1.95, roof + 3], ...arc(m + s * 2.05, roof + 3.9, 0.5, 0.5, s > 0 ? -1.2 : Math.PI + 1.2, s > 0 ? Math.PI / 2 : Math.PI / 2, 5), [m + s * 1.7, roof + 4.6]], v - 0.1, TRIM, 0.7);
    for (const [q, y, r] of [[2.5, 0.95, 0.5], [2.1, 3.9, 0.3]] as const) { const [x, z] = F.g(m + s * q, v); plain.box(x, roof + y, z, r, r, 0.14, F.yaw, STONE); }
  }
  const pane: Hole = { u: m, w: 1.7, y0: roof + 0.9, y1: roof + 4.1 };
  hangCell(k.art, k.art.cell(80, 140, (g, x, y, dark) => { fill(g, dark ? '#5a8a74' : '#7cb09c', 0, 0, x, y); for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) fill(g, dark ? '#ffdc58' : '#8ea6aa', 8 + q * 34, 8 + r * 33, 29, 28); }), F, m, pane.y0, pane.w, pane.y1 - pane.y0, v + 0.04);
  surround(lit, F, pane, 0.25, v, 0.16, STONE, 0.3);
  const top = [...arc(m, roof + 5, 3, 1.5, 0, Math.PI, 12)];
  plate(lit, F, [[m - 3.2, roof + 4.7], [m + 3.2, roof + 4.7], ...top], v + 0.35, TRIM, 3.4);
  box(lit, F, m - 3.4, m + 3.4, roof + 4.55, roof + 4.95, v - 3, v + 0.6, TRIM);
  // the wall of glass: a grid of steel, dark by day, the lamps of the hall behind it after dark
  hangCell(k.art, k.art.cell(420, 176, (g, x, y, dark) => {
    const wash = g.createLinearGradient(0, 0, 0, y);
    for (const [q, c] of dark ? [[0, '#14100c'], [0.55, '#33220f'], [1, '#7a5020']] as const : [[0, '#46555c'], [0.45, '#7e939b'], [1, '#2b3438']] as const) wash.addColorStop(q, c);
    g.fillStyle = wash; g.fillRect(0, 0, x, y);
    if (dark) for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? 'rgba(255,214,130,0.8)' : 'rgba(255,120,70,0.7)'; g.beginPath(); g.arc(((i * 83) % 400) + 10, y * 0.62 + ((i * 37) % 60), 2.6, 0, 7); g.fill(); }
    else { g.fillStyle = 'rgba(226,236,240,0.2)'; g.beginPath(); g.moveTo(0, y); g.lineTo(x * 0.42, 0); g.lineTo(x * 0.6, 0); g.lineTo(x * 0.18, y); g.fill(); }
    g.fillStyle = dark ? '#0b0a08' : '#2f3a38';
    for (let i = 0; i <= 10; i++) g.fillRect((i * (x - 4)) / 10, 0, 4, y);
    for (let i = 0; i <= 5; i++) g.fillRect(0, (i * (y - 4)) / 5, x, 4);
  }), F, m, 4.7, inner * 2, Y - 4.7, back + 0.08);
  wall(plain, F, m - inner, back + 0.02, m + inner, back + 0.02, 0, 4.7, 0x4c5a50);
  // the name over the doors: tubes of light on a script of steel
  raised(k, F, words('The Orleans', HAND_FONT, 13.6, 3.6, 0.05), m, 7.7, back + 0.5, 0.18, C.neon, 0x274a34, k.glow);
  // the awning, and under it the doors that open and glass with bills between
  slope(plain, F, [[m - 8.4, 3.75, back + 3], [m + 8.4, 3.75, back + 3]], [[m - 8.4, 5.1, back + 0.1], [m + 8.4, 5.1, back + 0.1]], 0x2c7a56);
  for (const s of [-1, 1]) { const q = [F.p(m + s * 8.4, 3.75, back + 3), F.p(m + s * 8.4, 3.75, back), F.p(m + s * 8.4, 5.1, back + 0.1)] as const; if (s > 0) plain.tri(q[0], q[1], q[2], 0x246248); else plain.tri(q[1], q[0], q[2], 0x246248); }
  sheetOf(plain, F, [m - 8.4, 3.74, back], [m + 8.4, 3.74, back], [m + 8.4, 3.74, back + 3], [m - 8.4, 3.74, back + 3], 0x1f5a40);
  for (let i = 0; i < 6; i++) hangCell(k.art, once(k, 'scallop', 120, 24, (g, x, y, dark) => { g.fillStyle = dark ? '#2a7050' : '#2c7a56'; g.fillRect(0, 0, x, 9); for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(10 + q * 20, 9, 10, 0, Math.PI); g.fill(); } g.fillStyle = '#e6d27a'; g.fillRect(0, 3, x, 2.5); }), F, m - 7 + i * 2.8, 3.24, 2.8, 0.54, back + 3.02);
  for (const q of [-6, -2, 2, 6]) box(k.lamp, F, m + q - 0.2, m + q + 0.2, 3.66, 3.72, back + 1.2, back + 1.6, C.warm);
  const d = X(DOOR.x);
  hangCell(k.art, k.art.cell(170, 146, (g, x, y, dark) => {
    fill(g, dark ? '#e9a850' : '#4d5550', 0, 0, x, y);
    if (dark) for (let i = 0; i < 20; i++) fill(g, ['#fff0b0', '#ff6a5a', '#8af0a0', '#b08aff'][i % 4], (i * 41) % x, y * 0.36 + ((i * 13) % 30), 5, 9);
    for (let i = 0; i <= 4; i++) fill(g, '#274a38', (i * x) / 4 - 4, 0, 8, y);
    for (const q of [0, 0.16, 0.95]) fill(g, '#274a38', 0, y * q, x, 8);
    for (const i of [0.86, 1.14, 2.86, 3.14]) fill(g, '#e2c060', (i * x) / 4 - 2, y * 0.42, 4, y * 0.28);
    type(g, 'CASINO', x / 2, y * 0.105, x * 0.5, y * 0.1, { color: '#f4dc8a' });
  }), F, d, 0.02, DOOR.half * 2 + 0.3, DOOR.h + 0.15, back + 0.08);
  const bills = [['ALLIGATOR BAR', 'OPEN ALL NIGHT', '#1e4a34', '#f0d060'], ['OYSTERS', 'BIG AL’S', '#5a1e30', '#f4e0b0'], ['MARDI GRAS', 'EVERY DAY', '#3a2260', '#e8c04a'], ['LIVE JAZZ', 'SATURDAYS', '#20344e', '#8ad8c0']] as const;
  for (const [i, q] of [-7.2, -3.6, 3.6, 7.2].entries()) {
    const [t, u, ground, ink] = bills[i];
    box(plain, F, m + q - 1.5, m + q + 1.5, 0, 0.7, back, back + 0.3, 0xb06a58, false);
    hangCell(k.art, k.art.cell(110, 104, (g, x, y, dark) => { fill(g, '#274a38', 0, 0, x, y); fill(g, dark ? '#b98a48' : '#66757a', 5, 5, x - 10, y - 10); fill(g, ground, x * 0.2, 12, x * 0.6, y - 24); g.fillStyle = ink; g.beginPath(); g.arc(x / 2, y * 0.36, 14, 0, 7); g.fill(); type(g, t, x / 2, y * 0.64, x * 0.54, 13, { color: ink }); type(g, u, x / 2, y * 0.79, x * 0.5, 9, { color: '#f4ecd8' }); }), F, m + q, 0.7, 2.9, 2.75, back + 0.1);
  }
}

/** Where two rows of galleries meet: floors and posts round the outer corner. */
function corner(w: Works, x: number, z: number, deep: number, floors: number, fh: number, iron: number, trim: number): void {
  const F = new Frame(X(x), Z(z), 0);
  for (let r = 1; r <= floors; r++) {
    const ring: P2[] = [[0, 0], [deep, 0], ...arc(0, 0, deep, deep, 0, Math.PI / 2, 5)].map(([a, c]) => F.g(a, c));
    w.plain.prism(ring, r * fh - 0.24, r * fh, trim, true);
    for (const y of r === floors ? [(r - 1) * fh + fh - 1.16] : [r * fh, r * fh - 1.16]) for (let i = 0; i < 3; i++) {
      const a = (i + 0.5) * (Math.PI / 6);
      const G = new Frame(...F.g(Math.sin(a) * deep * 0.966, Math.cos(a) * deep * 0.966), a);
      hangCell(w.k.art, y === r * fh ? railing(w.k, iron) : valance(w.k, iron), G, 0, y, deep * 0.52, y === r * fh ? 1 : 0.94, 0);
    }
  }
  const top = floors * fh;
  const tip = F.p(-2.6, top + 1.5, -2.6);
  const eave = arc(0, 0, deep + 0.5, deep + 0.5, 0, Math.PI / 2, 5).map(([a, c]) => F.p(a, top + 0.16, c));
  for (let i = 1; i < eave.length; i++) { w.k.roof.tri(eave[i], eave[i - 1], tip, C.pink); w.plain.tri(eave[i - 1], eave[i], F.p(0, top + 0.15, 0), trim); }
  for (const a of [Math.PI / 4]) { const [q, t] = F.g(Math.cos(a) * (deep - 0.06), Math.sin(a) * (deep - 0.06)); w.plain.post(q, t, 0.09, 0, top, iron, 6); w.b.collider(q - 0.14, q + 0.14, t - 0.14, t + 0.14, 0, top); }
}

function* street(w: Works): Generator<string> {
  const { b } = w;
  const F = south(1431);
  const U = (x: number): number => X(x);
  pictures(w, F, U(-2744.1), U(-2712));
  plasterHouse(w, F, U(-2712), U(-2696.2));
  temple(w, F, U(-2696.2), U(-2680));
  // a gap in the row: a teal awning over a window, a wall of plaster
  const G = south(1423.6);
  wall(w.lit, G, U(-2680), 0, U(-2668.3), 0, 0, 13.4, C.yellow);
  wall(w.lit, F.turn(U(-2680), 0, 1), 0, 0, 7.5, 0, 0, 13.4, C.white);
  wall(brick(w), F.turn(U(-2668.3), 0, 3), -7.5, 0, 0, 0, 0, 13.4, 0xc88670);
  box(w.plain, G, U(-2680), U(-2668.3), 13.4, 13.9, -0.4, 0.5, C.white);
  slope(w.plain, G, [[U(-2679), 3.4, 2.6], [U(-2669.4), 3.4, 2.6]], [[U(-2679), 4.7, 0], [U(-2669.4), 4.7, 0]], C.teal);
  hangCell(w.k.art, once(w.k, 'shopglass', 190, 62, (g, x, y, dark) => { fill(g, '#3f7d6a', 0, 0, x, y); for (let i = 0; i < 6; i++) { fill(g, dark ? '#f0c878' : '#7f9298', 4 + i * 31, 5, 27, y - 10); fill(g, dark ? '#a05a3a' : '#4c5a5c', 8 + i * 31, 30 + (i % 3) * 5, 18, y - 36 - (i % 3) * 5); } }), G, U(-2674.2), 0.7, 8.4, 2.6, 0.06);
  for (const y of [6.4, 9.6]) for (const x of [-2677, -2674.2, -2671.4]) hangCell(w.k.art, once(w.k, 'sea', 60, 130, archPane({ frame: '#2f8a84', cols: 2, rows: 5, fan: 4 })), G, U(x), y, 1.4, 2.7, 0.06);
  yield* layHouses(w, 0xffe6b8, 0.42, 9);
  gallery(w, F, U(-2668), U(-2657), { brick: 0xc88670, iron: C.teal, trim: C.white, shutter: C.teal, tile: C.slate, bays: 3, ends: [true, false] });
  gallery(w, F, U(-2657), U(-2645.4), { wall: C.lilac, iron: 0x9a7fb8, trim: C.white, shutter: C.white, tile: C.slate, bays: 3, floors: 3, fh: 4.9, blank: true, ends: [false, true] });
  yield 'orleans galleries';
  loggia(w, F, U(-2645.4), U(-2615.1), 4);
  loggia(w, F, U(-2586.6), U(-2573), 2);
  yield* layHouses(w, 0xffd860, 0.5, 11);
  portico(w, F, U(-2614.9), U(-2586.9));
  yield* layHouses(w, 0xffe0a0, 0.42, 9);
  gallery(w, F, U(-2573), U(-2553), { wall: C.pink, iron: C.rose, trim: C.rose, shutter: C.white, tile: 0x5f8f7c, bays: 3, ends: [true, false] });
  yield* layHouses(w, 0xff7a62, 0.55, 9);
  pediment(w, F, U(-2553), U(-2539.6));
  yield* layHouses(w, 0xd8f58a, 0.5, 11);
  gallery(w, F, U(-2539.6), U(-2530.2), { brick: 0xd09480, iron: C.pink, trim: C.rose, shutter: 0xb9a7c9, tile: C.pink, bays: 2 });
  const E = east(-2530.2);
  gallery(w, E, -Z(1431), -Z(1421.4), { brick: 0xd09480, iron: C.pink, trim: C.rose, shutter: 0xb9a7c9, tile: C.pink, bays: 2, ends: [false, true] });
  corner(w, -2530.2, 1431, 2.1, 3, 5.05, C.pink, C.rose);
  yield* layHouses(w, 0xffa070, 0.55, 10);
  eastSide(w);
  yield* layHouses(w, 0xffbe7a, 0.5, 11);
  void b;
}

/** Round the corner: plaster with masks and a curved gable over a niche, the gates before it; a red house of galleries; the slate wing behind the roof the cars drive under. */
function eastSide(w: Works): void {
  const { b, k, lit, plain } = w;
  const E = east(-2530.2);
  const at = (z: number): number => -Z(z);
  const [a, c] = [at(1421.4), at(1392.4)];
  const PLASTER = 0xe8d9b8;
  const T = 13.6;
  wall(lit, E, a, 0, c, 0, 0, T, PLASTER);
  box(lit, E, a, c, T, T + 0.6, -0.5, 0.5, TRIM);
  box(lit, E, a, c, 0, 1.1, 0, 0.2, STONE, false);
  const m = (a + c) / 2;
  // the gable of blue plaster
  const BLUE = 0x9fb0b8;
  const g: P2[] = [[m - 5, 0], [m + 5, 0], [m + 5, 12.6], [m + 4.2, 13], [m + 3.4, 14.4], ...arc(m, 15.4, 2.6, 2.1, 0, Math.PI, 10), [m - 3.4, 14.4], [m - 4.2, 13], [m - 5, 12.6]];
  plate(lit, E, g, 1.4, BLUE, 2.4);
  const rim = g.slice(2);
  for (let i = 1; i < rim.length; i++) { const [p, q] = [rim[i - 1], rim[i]]; lit.quad(E.p(q[0], q[1] - 0.34, 1.62), E.p(p[0], p[1] - 0.34, 1.62), E.p(p[0], p[1] + 0.06, 1.62), E.p(q[0], q[1] + 0.06, 1.62), TRIM); lit.quad(E.p(p[0], p[1] + 0.06, 1.62), E.p(p[0], p[1] + 0.06, 0.9), E.p(q[0], q[1] + 0.06, 0.9), E.p(q[0], q[1] + 0.06, 1.62), TRIM); }
  const niche: Hole = { u: m, w: 3.6, y0: 0.9, y1: 7.4, arch: true };
  hangCell(k.art, k.art.cell(120, 210, (q, x, y, dark) => {
    const r = x / 2;
    q.beginPath(); q.moveTo(0, y); q.lineTo(0, r); q.arc(r, r, r, Math.PI, 0); q.lineTo(x, y); q.closePath();
    const wash = q.createLinearGradient(0, 0, x, 0);
    for (const [s, v] of dark ? [[0, '#5a4a34'], [0.5, '#ffe2a8'], [1, '#6a563a']] as const : [[0, '#6f7f88'], [0.5, '#c6d2d4'], [1, '#7d8d95']] as const) wash.addColorStop(s, v);
    q.fillStyle = wash; q.fill();
    q.strokeStyle = 'rgba(40,40,40,0.35)'; q.lineWidth = 2; for (let i = -4; i <= 4; i++) { q.beginPath(); q.moveTo(r, r); q.lineTo(r + Math.sin(i * 0.36) * r, r - Math.cos(i * 0.36) * r); q.stroke(); }
  }), E, m, niche.y0, 3.6, 6.5, 1.43);
  surround(lit, E, niche, 0.5, 1.4, 0.35, TRIM);
  hangCell(k.art, k.art.cell(90, 90, (q, x, y, dark) => { q.fillStyle = dark ? '#fff4d8' : '#f4ecdc'; q.beginPath(); for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; q.ellipse(x / 2 + Math.cos(t) * 20, y / 2 + Math.sin(t) * 20, 17, 8, t, 0, 7); } q.fill(); q.fillStyle = dark ? '#c8a860' : '#b9a88a'; q.beginPath(); q.arc(x / 2, y / 2, 9, 0, 7); q.fill(); }), E, m, 12.6, 2.2, 2.2, 1.45);
  // a fountain in it: three bowls, one over the other, water over their rims
  const [x, z] = E.g(m, 2.5);
  for (const [y0, y1, r] of [[0, 0.7, 1.7], [0.7, 1.5, 0.34], [1.5, 1.7, 1.05], [1.7, 2.6, 0.24], [2.6, 2.76, 0.62], [2.76, 3.5, 0.16]] as const) plain.post(x, z, r * 0.86, y0, y1, r > 0.5 ? 0xd8d2c4 : 0xc4bdae, 16, r);
  k.plain.post(x, z, 1.5, 0.7, 0.72, 0x6fb8c8, 16);
  for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; k.plain.bar([x + Math.cos(t) * 1.0, 1.7, z + Math.sin(t) * 1.0], [x + Math.cos(t) * 1.16, 0.72, z + Math.sin(t) * 1.16], 0.05, 0xd4ecf0); k.plain.bar([x + Math.cos(t) * 0.58, 2.76, z + Math.sin(t) * 0.58], [x + Math.cos(t) * 0.7, 1.7, z + Math.sin(t) * 0.7], 0.04, 0xd4ecf0); }
  b.collider(x - 1.5, x + 1.5, z - 1.5, z + 1.5, 0, 2.7);
  // on each side of it masks between small balconies, gates of iron on piers of stone below
  for (const s of [-1, 1]) {
    for (const [i, q] of [6.9, 11.6].entries()) hangCell(k.art, mask(k, i + (s > 0 ? 1 : 0)), E, m + s * q, 9.7, 2.8, 2.8, 0.05);
    const u = m + s * 9.4;
    box(lit, E, u - 3.4, u + 3.4, 7.9, 8.15, 0, 0.8, TRIM);
    for (let i = 0; i <= 12; i++) { const [px, pz] = E.g(u - 3.3 + i * 0.55, 0.66); plain.post(px, pz, 0.08, 8.15, 8.95, TRIM, 6); }
    box(plain, E, u - 3.4, u + 3.4, 8.95, 9.12, 0.52, 0.8, TRIM);
    for (const q of [2.6, 9, 14.1]) { const o = m + s * (q + 3.2); box(lit, E, o - 0.5, o + 0.5, 0, 4.1, 2.4, 3.4, STONE, false); box(lit, E, o - 0.65, o + 0.65, 4.1, 4.4, 2.25, 3.55, TRIM); ball(plain, E, o, 4.4, 2.9, 0.42, TRIM); if (o > a + 0.4 && o < c + 0.4) solid(b, E, o - 0.5, o + 0.5, 2.4, 3.4, 0, 4.4); }
    const bars = [E.g(m + s * 6.3, 2.9), E.g(m + s * 11.7, 2.9)];
    fence(b, k.metal, bars, { h: 3.1, gap: 0.26, bar: 0.034, c: 0x1c1b1a, spikes: true });
    plain.flat(([[m + s * 6.2, 0.2], [m + s * 11.8, 0.2], [m + s * 11.8, 2.4], [m + s * 6.2, 2.4]] as const).map(([p, q]) => E.g(p, q)).sort(() => 0), 0.05, true, 0x6f5a44);
  }
  // the red house, then the slate wing with the hotel's doors
  gallery(w, E, at(1392.4), at(1377), { brick: 0xc06a58, iron: 0x7a2c2c, trim: 0xb86a5a, shutter: C.white, tile: C.slate, bays: 3, ends: [true, true] });
  const E2 = east(-2527.6);
  wall(lit, E.turn(at(1377), 0, 3), 0, 0, 2.6, 0, 0, 14, PLASTER);
  loggia(w, E2, at(1375.3), at(1309.5), 8, { ends: [true, true], blank: true });
  wall(lit, east(-2528.4), at(1309.5), 0, at(1293.6), 0, 0, 13.4, PLASTER);
  box(lit, east(-2528.4), at(1309.5), at(1293.6), 13.4, 13.9, -0.4, 0.5, TRIM);
  wall(lit, north(1293.6), 71.6, 0, 74.5, 0, 0, 13.4, PLASTER);
}

// ---- the roof the cars drive under

function* carriage(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const p = W.porch;
  const F = new Frame(X((p.x0 + p.x1) / 2), Z((p.z0 + p.z1) / 2), Math.PI / 2);
  const [h, d] = [(p.z1 - p.z0) / 2, (p.x1 - p.x0) / 2];
  const Y = 5.6;
  for (const s of [-1, 0, 1]) for (const v of s ? [d - 1.4, -d + 3.4] : [d - 1.4]) {
    const u = s * (h - 1.4);
    for (let y = 0; y < Y - 0.3; y += 0.8) box(lit, F, u - 1, u + 1, y + 0.03, Math.min(Y, y + 0.77), v - 1, v + 1, C.cream, false);
    box(lit, F, u - 0.95, u + 0.95, 0, Y, v - 0.95, v + 0.95, shade(C.cream, 0.7), false);
    solid(b, F, u - 1, u + 1, v - 1, v + 1, 0, Y);
    for (let q = 0; q < 4; q++) lantern(w, F.turn(u, v, q), 0, 3, 1);
  }
  box(lit, F, -h, h, Y, Y + 0.9, -d, d, TRIM);
  box(plain, F, -h - 0.6, h + 0.6, Y + 0.9, Y + 1.25, -d, d + 0.6, TRIM);
  const eave: P2[] = [[-h - 0.6, -d], [-h - 0.6, d + 0.6], [h + 0.6, d + 0.6], [h + 0.6, -d]];
  for (let i = 1; i < 4; i++) { const [q, r] = [eave[i - 1], eave[i]]; const l = Math.hypot(r[0] - q[0], r[1] - q[1]); for (let t = 0.3; t < l; t += 0.6) { const [u, v] = [q[0] + ((r[0] - q[0]) * t) / l, q[1] + ((r[1] - q[1]) * t) / l]; const [x, z] = F.g(u, v); k.lamp.box(x, Y + 0.86, z, 0.1, 0.1, 0.1, 0, C.warm); } }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const [u, v] = [-h + 3.5 + i * ((2 * h - 7) / 3), -d + 3.5 + j * ((2 * d - 7) / 3)]; box(k.lamp, F, u - 0.35, u + 0.35, Y - 0.06, Y - 0.01, v - 0.35, v + 0.35, C.warm); }
  // slate up to a flat top with a skylight
  mansard(w, F, -h, h, -d, d, Y + 1.25, 4.4, 7.4, { sides: [1, 1, 0, 1], tile: 0x6f767e, fence: false, over: 0.7 });
  const pane = k.art.cell(120, 100, (g, x, y, dark) => { fill(g, '#e6e2d6', 0, 0, x, y); for (let r = 0; r < 4; r++) for (let q = 0; q < 5; q++) fill(g, dark ? '#d8b868' : '#9ec0d0', 3 + q * 23.4, 3 + r * 24.4, 20, 21); });
  const y = Y + 5.75;
  box(plain, F, -4, 4, Y + 5.6, y, -5.2, 1.6, TRIM);
  k.art.quad(pane, F.p(-3.8, y + 0.03, -5), F.p(3.8, y + 0.03, -5), F.p(3.8, y + 0.03, 1.4), F.p(-3.8, y + 0.03, 1.4));
  solid(b, F, -h, h, -d, d, Y, Y + 1.25);
  solid(b, F, -h + 5, h - 5, -d, d - 5, Y + 1.25, Y + 5.6);
  // the hotel's doors: panelled wood, shut; the board says where he gets in
  const D = east(-2527.6);
  const m = -Z(1348.5);
  const oak = k.art.cell(150, 116, (g, x, q) => { fill(g, '#2f6a54', 0, 0, x, q); for (let i = 0; i < 4; i++) for (const [r, t] of [[0.07, 0.44], [0.57, 0.36]] as const) { fill(g, '#1f4c3b', (i + 0.12) * (x / 4), q * r, (x / 4) * 0.76, q * t); fill(g, '#3a7c63', (i + 0.2) * (x / 4), q * (r + 0.03), (x / 4) * 0.6, q * (t - 0.06)); } fill(g, '#132c22', x / 2 - 1.5, 0, 3, q); });
  hangCell(k.art, oak, D, m, 0.05, 4, 3.2, 0.1);
  box(plain, D, m - 2.3, m + 2.3, 3.25, 3.7, 0, 0.5, C.white);
  const says = k.art.cell(190, 104, (g, x, q) => { fill(g, '#3a2260', 0, 0, x, q); g.strokeStyle = '#e0b84a'; g.lineWidth = 4; g.strokeRect(5, 5, x - 10, q - 10); type(g, 'CASINO DOORS', x / 2, q * 0.33, x * 0.8, q * 0.24, { font: 'bold 100px Georgia, serif', color: '#ffe9a8' }); type(g, 'ROUND THE CORNER, ON THE STREET SIDE', x / 2, q * 0.68, x * 0.84, q * 0.13, { font: 'bold 100px Georgia, serif', color: '#d8f0c0' }); });
  box(plain, D, m + 3.4, m + 6.4, 0, 2.5, 2.6, 2.9, 0x6a4a30, false);
  solid(b, D, m + 3.4, m + 6.4, 2.6, 2.9, 0, 2.5);
  hangCell(k.art, says, D, m + 4.9, 0.85, 2.7, 1.48, 2.93);
  box(plain, D, m - 6.2, m - 4.2, 0, 1.1, 2.8, 3.4, 0x2f6a54);
  box(plain, D, m - 6.3, m - 4.1, 1.1, 1.17, 2.7, 3.5, 0x2a2420);
  solid(b, D, m - 6.3, m - 4.1, 2.7, 3.5, 0, 1.17);
  const [x, z] = D.g(m - 5.2, 2.2);
  standers(b, 'orl-drive', [{ x, y: 0, z, yaw: D.yaw, pose: 'talk' }]);
  b.light(0xffc478, 9, 26, ...F.p(0, 4.8, 0), 0);
  yield* w.lay({ up: { glow: 0xffd48a, night: 0.45, y: 0, reach: 9 }, night: 0.3 });
}

// ---- the covered way beside the garage, and the arena it leads to

function* arena(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  // ---- the way: cream piers, flat arches between, brick over them
  const way = near(W.passage, O);
  footprintColliders(b, way, 0, 10.6);
  lit.flat(way, 10.4, true, 0xcfcac0);
  for (const { F, l } of sides(way)) {
    wall(lit, F, -l / 2, 0, l / 2, 0, 0, 10.6, WALL);
    box(lit, F, -l / 2, l / 2, 10.3, 10.75, -0.3, 0.3, TRIM);
    if (l < 12 || F.yaw < 0) continue;
    const n = Math.max(1, Math.round(l / 7));
    for (let i = 0; i < n; i++) {
      const u = -l / 2 + ((i + 0.5) * l) / n;
      const q = l / n / 2;
      box(lit, F, u - q - 0.4, u - q + 0.4, 0, 10.3, 0, 0.35, TRIM, false);
      box(lit, F, u - q + 0.4, u + q - 0.4, 5.2, 5.6, 0, 0.3, TRIM, false);
      wall(brick(w), F, u - q + 0.8, 0.06, u + q - 0.8, 0.06, 6.4, 9.4, 0xd08c76);
      box(lit, F, u - 0.55, u + 0.55, 6.2, 9.6, 0, 0.22, TRIM, false);
      plate(plain, F, [[u - q + 0.9, 0.5], [u + q - 0.9, 0.5], ...arc(u, 3.4, q - 0.9, 1.2, 0, Math.PI, 8)], 0.05, 0x8aa39a);
      lantern(w, F, u - q, 3, 0.35);
    }
  }
  const R = new Frame(0, 0, 0);
  const g = W.bridge;
  for (const [G, a, c] of [[R.turn(X(g.x1), 0, 1), -Z(g.z1), -Z(g.z0)], [R.turn(X(g.x0), 0, 3), Z(g.z0), Z(g.z1)]] as const) {
    wall(lit, G, a, 0, c, 0, 5.8, 13, WALL);
    box(lit, G, a, c, 5.8, 6.5, 0, 0.3, TRIM);
    box(lit, G, a, c, 12.4, 13.2, -0.3, 0.45, TRIM);
    for (let i = 0; i < 3; i++) { const u = a + (i + 0.5) * ((c - a) / 3); hangCell(k.art, arenaPane(k), G, u, 7.4, 3, 4.2, 0.06); surround(lit, G, { u, w: 3, y0: 7.4, y1: 11.6, arch: true }, 0.3, 0, 0.16, TRIM); }
  }
  lit.flat([[X(g.x0), Z(g.z0)], [X(g.x1), Z(g.z0)], [X(g.x1), Z(g.z1)], [X(g.x0), Z(g.z1)]], 12.8, true, 0xcfcac0);
  lit.flat([[X(g.x0), Z(g.z0)], [X(g.x1), Z(g.z0)], [X(g.x1), Z(g.z1)], [X(g.x0), Z(g.z1)]], 5.8, false, STONE);
  b.collider(X(g.x0), X(g.x1), Z(g.z0), Z(g.z1), 5.8, 13.2);
  yield 'orleans arena bridge';
  // ---- the arena
  const ring = near(W.arena, O);
  const H = 15.4;
  footprintColliders(b, ring, 0, H);
  lit.flat(ring, H - 0.5, true, 0xd8d4ca);
  for (const [n, { F, l }] of sides(ring).entries()) {
    wall(lit, F, -l / 2, 0, l / 2, 0, 0, H, WALL);
    for (const [y, h, d] of [[0, 1.2, 0.2], [H - 2.1, 0.35, 0.3], [H - 0.7, 0.4, 0.5], [H - 0.3, 0.55, 0.9]] as const) box(lit, F, -l / 2 - (d > 0.4 ? d : 0), l / 2 + (d > 0.4 ? d : 0), y, y + h, -0.3, d, y ? TRIM : STONE);
    // joints of big blocks
    for (let y = 2.6; y < H - 2.4; y += 1.4) box(lit, F, -l / 2, l / 2, y, y + 0.05, 0, 0.012, 0xb9ac8f, false);
    if (l < 18) continue;
    const m = Math.max(1, Math.round((l - 6) / 9.4));
    const p = (l - 6) / m;
    for (let i = 0; i < m; i++) {
      const u = -l / 2 + 3 + (i + 0.5) * p;
      const hole: Hole = { u, w: 3.4, y0: 6.4, y1: 11.2, arch: true };
      hangCell(k.art, arenaPane(k), F, u, 6.4, 3.4, 4.8, 0.06);
      surround(lit, F, hole, 0.32, 0, 0.18, TRIM, 0.4);
      for (const s of [-1, 1]) { box(plain, F, u + s * 2.45 - 0.6, u + s * 2.45 + 0.6, 6.4, 10, 0, 0.14, C.teal, false); hangCell(k.art, once(k, 'tealshut', 44, 128, (q, x, y, dark) => { fill(q, dark ? '#466e64' : '#7fb0a2', 0, 0, x, y); fill(q, dark ? '#27453d' : '#568a7b', 6, 6, x - 12, y - 12); for (let t = 9; t < y - 10; t += 5) fill(q, dark ? '#466e64' : '#7fb0a2', 6, t, x - 12, 3); }), F, u + s * 2.45, 6.4, 1.2, 3.6, 0.16); }
      lantern(w, F, u - p / 2, 7.6, 0.02);
      const [x, z] = F.g(u - p / 2, 0);
      box(lit, F, u - p / 2 - 0.5, u - p / 2 + 0.5, H - 1.75, H - 0.7, 0, 0.45, TRIM, false);
      void x; void z;
      hangCell(k.art, once(k, 'rosette', 60, 60, (q, x2, y, dark) => { for (const [r, c] of [[29, dark ? '#4f7a6e' : '#7fb0a2'], [21, dark ? '#7a7460' : '#e6dcc2'], [14, dark ? '#4f7a6e' : '#6b9c8e']] as const) { q.fillStyle = c; q.beginPath(); q.arc(x2 / 2, y / 2, r, 0, 7); q.fill(); } q.fillStyle = '#efe6d0'; q.fillRect(x2 / 2 - 1.5, 14, 3, y - 28); q.fillRect(14, y / 2 - 1.5, x2 - 28, 3); }), F, u, 4, 1.3, 1.3, 0.05);
    }
    box(lit, F, -l / 2 + 3, l / 2 - 3, 5.3, 5.6, 0, 0.5, TRIM);
    // the long side to the lot and the side to the road have the name
    if (n === 3 || n === 0) { raised(k, F, words('Orleans', HAND_FONT, 13, 3.2, 0.03), -5, 12.9, 0.3, 0.24, 0x3fae74, 0x174a30); raised(k, F, words('ARENA', ROMAN_FONT, 8.4, 1.6), 7, 12.2, 0.3, 0.24, BERRY, 0x541a2c); }
    if (n === 3 || n === 9) {
      // doors of steel, shut: they open on show nights
      for (const u of [-l * 0.2, l * 0.2]) { hangCell(k.art, once(k, 'steel', 150, 84, (q, x, y, dark) => { fill(q, dark ? '#2c4a42' : '#4f7f72', 0, 0, x, y); for (let i = 0; i < 6; i++) { fill(q, dark ? '#1e352f' : '#3d6a5e', 3 + i * 25, 4, 20, y - 6); } fill(q, '#e8dfc4', x * 0.24, y * 0.3, x * 0.52, y * 0.24); type(q, 'OPEN ON SHOW NIGHTS', x / 2, y * 0.42, x * 0.48, y * 0.12, { color: '#6a2a34' }); }), F, u, 0.05, 6, 3.3, 0.07); box(lit, F, u - 3.5, u + 3.5, 3.4, 3.9, 0, 1.5, TRIM); }
    }
    yield 'orleans arena';
  }
  // the hall itself stands higher in the middle
  const hall: P2[] = [[-2712, 944], [-2622, 944], [-2622, 1052], [-2712, 1052]];
  const box2 = near(hall, O);
  const T = 21.5;
  for (const { F, l } of sides(box2)) { wall(lit, F, -l / 2, 0, l / 2, 0, H - 0.6, T, 0xdccfb2); box(lit, F, -l / 2, l / 2, T - 0.4, T + 0.3, -0.4, 0.4, TRIM); for (let u = -l / 2 + 4.5; u < l / 2; u += 9) box(lit, F, u - 0.4, u + 0.4, H, T - 0.4, 0, 0.25, TRIM, false); }
  lit.flat(box2, T - 0.1, true, 0xe2ded4);
  footprintColliders(b, box2, H - 0.5, T);
  plantRoom(plain, box2, T - 0.1, 16, 31);
  yield* layHouses(w, 0xffe0b0, 0.36, 12, 0.18);
}
const arenaPane = (k: Kit) => once(k, 'arenapane', 96, 134, archPane({ frame: '#eee6d2', cols: 4, rows: 4, fan: 4, day: ['#6f93b8', '#3c5878'], lit: ['#ffdf9c', '#d89a48'] }));

// ---- the garden behind the towers

/** A stone nobody cut. */
function boulder(f: Faces, x: number, y: number, z: number, r: number, c: number, seed: number): void {
  const n = 7;
  const at = (i: number, j: number): P3 => {
    const a = ((i % n) / n) * Math.PI * 2 + seed;
    const e = [-0.5, 0.25, 0.95][j];
    const k = 0.78 + (((i % n) * 7 + j * 5 + seed * 13) % 5) * 0.09;
    return [x + Math.cos(a) * Math.cos(e) * r * k * 1.15, y + (0.45 + Math.sin(e) * 0.75) * r * k, z + Math.sin(a) * Math.cos(e) * r * k];
  };
  const top: P3 = [x, y + r * 1.12, z];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 2; j++) f.quad(at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1), shade(c, 0.8 + ((i + j * 3) % 4) * 0.09), 0, 0, 0, 0);
    f.tri(top, at(i + 1, 2), at(i, 2), shade(c, 1.08));
  }
}
const inOval = (x: number, z: number, cx: number, cz: number, rx: number, rz: number): boolean => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1;
const LAWN = { x: -2631.6, z: 1187, rx: 8.4, rz: 13 };
const ISLE = { x: -2617.4, z: 1172 };

function* garden(w: Works, blocked: Blocked): Generator<string> {
  const { b, k, lit, plain } = w;
  const R = new Frame(0, 0, 0);
  const G = W.garden;
  deck(b, ([[G.x0, G.z0], [G.x1, G.z0], [G.x1, G.z1], [G.x0, G.z1]] as const).map(([x, z]) => [X(x), Z(z)] as const), 0.03, '#d6cdbd', '#bdb29e', 2.4, UNDER_WATER);
  // the big water and the round one; at the north end a ring of water round a heap of rocks
  const rocks = Array.from({ length: 20 }, (_, i): P2 => { const a = (i / 20) * Math.PI * 2; const r = 5 + Math.sin(a * 3) * 0.35; return [ISLE.x + Math.cos(a) * r, ISLE.z + Math.sin(a) * r]; });
  pool(b, 'The Orleans pool', [...W.pools, rocks].map((r) => near(r, O)), { rim: 0xeae4d6, water: 0x4cc0dc });
  const [ix, iz] = [X(ISLE.x), Z(ISLE.z)];
  for (const [i, [q, t, r, y]] of ([[0, 0, 1.5, 0], [1.3, 0.6, 1.1, 0], [-1.2, 0.8, 1.2, 0], [0.4, -1.3, 1.15, 0], [-0.7, -1, 1, 0], [0.2, 0.3, 1, 1.2], [-0.3, -0.2, 0.7, 1.9], [1.7, -0.7, 0.7, 0], [-1.9, -0.3, 0.7, 0]] as const).entries()) boulder(plain, ix + q, y, iz + t, r, 0x9a8672, i * 1.7);
  for (let i = 0; i < 3; i++) k.plain.quad([ix + 0.5 + i * 0.3, 0.2, iz + 1.9], [ix + 0.8 + i * 0.3, 0.2, iz + 1.9], [ix + 0.6 + i * 0.24, 2.1, iz + 0.7], [ix + 0.36 + i * 0.24, 2.1, iz + 0.7], 0xd4eef4);
  b.collider(ix - 1.9, ix + 1.9, iz - 1.7, iz + 1.7, 0, 2.6);
  yield 'orleans pools';
  // the lawn, an oval with a low hedge round it
  const lawn = new Faces();
  lawn.flat(Array.from({ length: 28 }, (_, i): P2 => { const a = (i / 28) * Math.PI * 2; return [X(LAWN.x) + Math.cos(a) * LAWN.rx, Z(LAWN.z) + Math.sin(a) * LAWN.rz]; }), 0.05, true, 0x5f9240);
  lawn.mesh(b, forecourt(b, '#5f9240', '#578839'), false);
  // ---- orange sails on white posts: two slopes of slats that meet in a valley, each bent like a wing
  const sail = (x: number, z: number, yaw: number): void => {
    if (blocked(x, z, 1)) return;
    const S = new Frame(X(x), Z(z), yaw);
    for (const u of [-1.6, 1.6]) { const [px, pz] = S.g(u, 0); plain.post(px, pz, 0.09, 0, 2.6, 0xf4f0e6, 8); b.collider(px - 0.14, px + 0.14, pz - 0.14, pz + 0.14, 0, 2.6); }
    box(plain, S, -2.7, 2.7, 2.5, 2.64, -0.1, 0.1, 0xf4f0e6);
    const n = 15;
    const at = (i: number): [number, number] => { const v = -1.9 + (i / n) * 3.8; return [v, 2.66 + Math.abs(v) ** 1.6 * 0.24]; };
    for (let i = 0; i < n; i++) { const [[v0, y0], [v1, y1]] = [at(i), at(i + 0.72)]; for (const up of [true, false]) { const q = [S.p(-2.7, y0, v0), S.p(2.7, y0, v0), S.p(2.7, y1, v1), S.p(-2.7, y1, v1)] as const; if (up) plain.quad(q[1], q[0], q[3], q[2], 0xe0662a); else plain.quad(q[0], q[1], q[2], q[3], 0xc4541f); } }
    for (const u of [-1.6, 1.6]) for (const s of [-1, 1]) plain.bar(S.p(u, 2.5, 0), S.p(u, 2.66 + 1.8 ** 1.6 * 0.24 - 0.05, s * 1.8), 0.08, 0xf4f0e6);
  };
  const lounge = (x: number, z: number, yaw: number): void => {
    const L = new Frame(X(x), Z(z), yaw);
    for (const s of [-0.42, 0.42]) {
      box(k.plain, L, s - 0.3, s + 0.3, 0.29, 0.35, -0.5, 1, 0xe0762e);
      const q: P3[] = [L.p(s - 0.3, 0.35, -0.5), L.p(s + 0.3, 0.35, -0.5), L.p(s + 0.3, 0.88, -1.02), L.p(s - 0.3, 0.88, -1.02)];
      k.plain.quad(q[0], q[1], q[2], q[3], 0xe0762e); k.plain.quad(q[1], q[0], q[3], q[2], 0xb85a1e);
      for (const e of [-0.31, 0.31]) for (const v of [-0.44, 0.9]) box(k.plain, L, s + e - 0.03, s + e + 0.03, 0, 0.32, v - 0.03, v + 0.03, 0xd8d2c6, false);
      const [sx, sz] = L.g(s, 0.2);
      b.seat({ kind: 'lounger', x: sx, y: 0, z: sz, h: 0.35, yaw, furniture: true, reach: 1.4 });
    }
  };
  // rows of loungers that look at the water, the sails over some of them
  const spots: [number, number, number][] = [];
  for (let i = 0; i < 9; i++) spots.push([-2592.6, 1202 + i * 3.1, -Math.PI / 2]);
  for (let i = 0; i < 6; i++) spots.push([-2616.4 + i * 3, 1234.4, Math.PI]);
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.42; spots.push([-2613.9 + Math.cos(a) * 9.2, 1189 + Math.sin(a) * 9.2, -a - Math.PI / 2]); }
  for (let i = 0; i < 4; i++) { const a = -0.8 + i * 0.5; spots.push([ISLE.x + Math.cos(a) * 9, ISLE.z + Math.sin(a) * 9, -a - Math.PI / 2]); }
  for (const [x, z, yaw] of spots) if (!blocked(x, z, 1)) lounge(x, z, yaw);
  for (const [x, z, yaw] of [[-2591.4, 1206.6, Math.PI / 2], [-2591.4, 1219, Math.PI / 2], [-2611.8, 1235.8, 0], [-2602.6, 1187.4, 1.4], [-2607, 1168.4, 1.9]] as const) sail(x, z, yaw);
  yield 'orleans sails';
  // ---- the bar under its green roof with six sides
  const [bx, bz] = [X(W.bar.x), Z(W.bar.z)];
  const six = (r: number): P2[] => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [bx + Math.cos(a) * r, bz + Math.sin(a) * r] as const; });
  const BARS = 0x2f7a58;
  for (const [i, [q, t]] of six(4.5).entries()) { plain.post(q, t, 0.13, 0, 3.1, 0xf0eadc, 8); b.collider(q - 0.16, q + 0.16, t - 0.16, t + 0.16, 0, 3.1); void i; }
  plain.prism(six(5.2), 3.1, 3.3, 0xf0eadc, true);
  const [lo, mid] = [six(5.4), six(2.3)];
  for (let i = 0; i < 6; i++) {
    const [p, q, r, s] = [lo[i], lo[(i + 1) % 6], mid[(i + 1) % 6], mid[i]];
    k.roof.quad([q[0], 3.3, q[1]], [p[0], 3.3, p[1]], [s[0], 4.7, s[1]], [r[0], 4.7, r[1]], BARS);
    k.roof.tri([r[0], 4.7, r[1]], [s[0], 4.7, s[1]], [bx, 6.4, bz], shade(BARS, 1.1));
  }
  plain.post(bx, bz, 0.12, 6.3, 7, 0xe0b84a, 8, 0.02);
  for (const { F, l } of sides(six(2.7))) { box(plain, F, -l / 2, l / 2, 0, 1.02, -0.3, 0, 0xf0eadc, false); for (let u = -l / 2 + 0.2; u < l / 2; u += 0.4) box(plain, F, u - 0.05, u + 0.05, 0.1, 0.95, 0, 0.03, BARS, false); }
  plain.prism(six(3), 1.02, 1.1, 0x6a4630, true);
  b.collider(bx - 2.5, bx + 2.5, bz - 2.3, bz + 2.3, 0, 1.1);
  for (const [i, c] of [0x3a8ab0, 0xc8502a, 0xe8d090, 0x5a8a5a, 0xb03a6a, 0xd8d8d0].entries()) for (let j = 0; j < 2; j++) { const a = i + j * 0.5; k.plain.post(bx + Math.cos(a) * 0.5, bz + Math.sin(a) * 0.5, 0.05, 1.5, 1.82, c, 6); }
  plain.post(bx, bz, 0.7, 0, 1.5, 0x8a6a4a, 12);
  for (let i = 0; i < 10; i++) {
    const a = 0.3 + (i / 10) * Math.PI * 2;
    const [x, z] = [bx + Math.cos(a) * 3.6, bz + Math.sin(a) * 3.6];
    k.plain.post(x, z, 0.05, 0, 0.72, 0xb8b2a6, 6); k.plain.post(x, z, 0.19, 0.72, 0.8, 0xe0762e, 12);
    b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: -a - Math.PI / 2, furniture: true, reach: 1.4 });
  }
  b.shopSpots.push({ kind: 'bar', catalog: 'orl-pool', position: b.toWorld(bx - 1.4, 0, bz - 3.4), end: b.toWorld(bx + 1.4, 0, bz - 3.4), radius: 2, label: 'The pool bar (The Orleans)', hint: 'a hurricane in a tall glass, a shrimp po’boy, an orange towel' });
  standers(b, 'orl-pool', [{ x: bx, y: 0, z: bz - 1.4, yaw: Math.PI, pose: 'talk' }]);
  // ---- the house for the changing rooms, the shed by the gate
  const hut = near(W.hut, O);
  const shed: P2[] = [[W.shed.x0, W.shed.z0], [W.shed.x1, W.shed.z0], [W.shed.x1, W.shed.z1], [W.shed.x0, W.shed.z1]].map(([x, z]) => [X(x), Z(z)] as const);
  for (const [ring, tall, says] of [[hut, 3.5, 'POOL HOUSE'], [shed, 3.2, 'TOWELS']] as const) {
    footprintColliders(b, ring, 0, tall);
    const [cx, cz] = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
    let named = false;
    for (const { F, l } of sides(ring)) {
      wall(lit, F, -l / 2, 0, l / 2, 0, 0, tall, C.yellow);
      box(lit, F, -l / 2 - 0.3, l / 2 + 0.3, tall - 0.2, tall, -0.2, 0.5, C.white);
      for (let u = -l / 2 + 1.6; u < l / 2 - 1; u += 2.8) { box(plain, F, u - 0.75, u + 0.75, 0.9, 2.5, 0, 0.1, C.white, false); box(plain, F, u - 0.62, u + 0.62, 1, 2.4, 0.02, 0.13, SHUT, false); }
      k.roof.tri(F.p(-l / 2, tall, 0.5), F.p(l / 2, tall, 0.5), [cx, tall + 2, cz], BARS);
      if (!named && l > 8 && Math.cos(F.yaw) < 0.8) { raised(k, F, words(says, ROMAN_FONT, 3.6, 0.42), 0, 2.86, 0.03, 0.06, 0xfff0c8, 0x2f6a4c); named = true; }
    }
  }
  yield 'orleans pool houses';
  // ---- iron round it all: he comes in from the lot on the north side, through the gap between two piers
  const gate = -2630;
  for (const line of [[[-2659.2, 1162], [-2648.6, 1162]], [[-2638.6, 1162], [gate - 1.9, 1162]], [[gate + 1.9, 1162], [-2601, 1162], [-2601, 1153]]] as const) fence(b, k.metal, line.map(([x, z]) => [X(x), Z(z)] as const), { h: 2.1, gap: 0.2, bar: 0.026, c: 0x24302a, spikes: true });
  for (const s of [-1, 1]) { const x = X(gate) + s * 2.3; box(lit, R, x - 0.4, x + 0.4, 0, 2.7, Z(1161.6), Z(1162.4), STONE, false); box(lit, R, x - 0.5, x + 0.5, 2.7, 2.9, Z(1161.5), Z(1162.5), TRIM); ball(plain, R, x, 2.9, Z(1162), 0.32, TRIM); b.collider(x - 0.4, x + 0.4, Z(1161.6), Z(1162.4), 0, 2.9); }
  yield* w.lay({ up: { glow: 0xffdca0, night: 0.4, y: 0, reach: 4 }, night: 0.24 });
  sitters(b, (s) => s.kind === 'lounger' || s.kind === 'stool', (i) => i % 6 === 1);
}

// ---- the sign by Tropicana

function* sign(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const [GOLD, RED] = [0xd8a63a, 0xc03a34];
  const A = new Frame(X(W.sign.x), Z(W.sign.z), W.sign.yaw);
  box(brick(w), A, -2.4, 2.4, 0, 5, -1, 1, 0xd08c76);
  box(plain, A, -2.7, 2.7, 0, 0.6, -1.3, 1.3, STONE);
  solid(b, A, -2.5, 2.5, -1.1, 1.1, 0, 5);
  // the frame it all hangs in, the boards' boxes
  box(plain, A, -3.6, 3.6, 5, 24, -0.5, 0.5, 0x2c2a2c);
  box(plain, A, -5.1, 5.1, 9.9, 15.9, -0.95, 0.95, 0x2f7a58);
  for (const s of [-1, 1]) box(plain, A, s * 5.1 - 0.12, s * 5.1 + 0.12, 9.9, 15.9, -1.1, 1.1, 0x3a9068);
  solid(b, A, -5.1, 5.1, -1, 1, 5, 25);
  const ears = drawnBoard();
  for (const [side, F] of [A, A.turn(0, 0, 2)].entries()) {
    // staves of gold with red notes, bowed out on both sides, from the foot to the masks
    for (const s of [-1, 1]) for (let line = 0; line < 5; line++) {
      const at = (t: number): P3 => { const out = 3.4 + line * 0.42; const bow = t < 0.36 ? Math.sin((t / 0.36) * Math.PI) * 2 : Math.sin(((t - 0.36) / 0.64) * Math.PI) * 2.6; return F.p(s * (out + bow + (t > 0.36 ? 0.4 : 0)), 3.4 + t * 21, 0.5); };
      for (let i = 0; i < 14; i++) k.glow.bar(at(i / 14), at((i + 1) / 14), 0.07, line % 2 ? 0xffc24a : 0xff5a3c);
      for (const t of [0.1 + line * 0.05, 0.55 + line * 0.07]) { const [x, y, z] = at(t); k.glow.box(x, y, z, 0.42, 0.32, 0.12, F.yaw, 0xff4a38); k.glow.bar([x, y, z], [x, y + 0.95, z], 0.07, 0xff4a38); }
    }
    // the readerboard: round lobes at its ends, bulbs along its edge
    plate(plain, F, ears.map(([u, y]) => [u * 1.05, (y - 7.1) * 1.08 + 7.1] as const), 1.02, 0xb8883a, 0.5);
    plate(plain, F, ears, 1.06, 0xf0ece0, 0.05);
    bulbs(k.glow, F, [...ears, ears[0]], 1.12, 0.34, 0.06, 0xffe6a0);
    hangCell(k.art, k.art.cell(300, 120, (g, x, y, dark) => {
      fill(g, dark ? '#fff4d8' : '#f4f0e4', 0, 0, x, y);
      for (let q = 0; q < 4; q++) fill(g, 'rgba(90,80,60,0.35)', 0, 29 + q * 30, x, 1.5);
      const lines = side ? ['CRAWFISH BOIL FRIDAYS', 'BINGO AT NINE', '18 SCREENS OF PICTURES'] : ['LIVE JAZZ SATURDAY', 'OYSTERS A DOLLAR EACH', 'BOWLING ALL NIGHT'];
      for (const [i, t] of lines.entries()) type(g, t, x / 2, 21 + i * 36, x * 0.9, 25, { color: i === 1 ? '#a8203c' : '#22201e' });
    }), F, 0, 5.75, 7, 2.75, 1.13);
    // the lit board: pictures of what is inside
    hangCell(k.art, k.art.cell(330, 200, (g, x, y) => {
      const wash = g.createLinearGradient(0, 0, x, y);
      for (const [q, c] of side ? [[0, '#103a2c'], [1, '#2a8a5a']] as const : [[0, '#3a1666'], [0.6, '#7a2a9a'], [1, '#c8963a']] as const) wash.addColorStop(q, c);
      g.fillStyle = wash; g.fillRect(0, 0, x, y);
      for (let i = 0; i < 60; i++) { g.fillStyle = ['#ffd84a', '#4ae08a', '#c88aff', '#ff6a8a'][i % 4]; g.beginPath(); g.arc((i * 97) % x, (i * 61) % y, 2 + (i % 3), 0, 7); g.fill(); }
      type(g, side ? 'THE ALLIGATOR BAR' : 'EVERY DAY IS', x / 2, y * 0.26, x * 0.84, y * 0.15, { color: '#ffffff' });
      type(g, side ? 'OPEN ALL NIGHT' : 'MARDI GRAS', x / 2, y * 0.54, x * 0.88, y * 0.27, { color: '#ffe05a' });
      type(g, side ? 'BY THE FRONT DOORS' : 'IN HERE', x / 2, y * 0.82, x * 0.6, y * 0.13, { color: '#ffffff' });
    }), F, 0, 10.2, 9.4, 5.4, 0.99);
    // the name: white bulbs in letters edged in raspberry
    plate(plain, F, [[-6.4, 16], [6.4, 16], [6.6, 19.4], [3.4, 20.6], [-1, 21.4], [-6, 20.9], [-6.6, 18]], 0.8, 0x2a1c22, 0.4);
    const font = "900 #px 'Cooper Black', 'Rockwell Extra Bold', Rockwell, 'Roboto Slab', Georgia, serif";
    for (const [t, u, y, wide, h] of [['The', -2.6, 20.1, 3.4, 1.9], ['O', -5, 17.7, 2.9, 3.1], ['RLEAN', 0.6, 17.7, 7.6, 2], ['S', 5.6, 17.6, 2, 2.9]] as const) { raised(k, F, words(t, font, wide * 1.05, h * 1.07, 0.03), u, y, 0.8, 0.16, BERRY, 0x541a2c, k.plain); raised(k, F, words(t, font, wide * 0.94, h * 0.93), u, y, 0.96, 0.12, 0xfff2d0, 0xc8963a, k.glow); }
    // two masks with feathers behind them
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.2 + i * 0.075);
      const [u0, y0, l] = [Math.cos(a) * 1.4, 22.6, 4.2 + (i % 2) * 0.8];
      const tip: P2 = [u0 + Math.cos(a) * l, y0 + Math.sin(a) * l];
      const n: P2 = [-Math.sin(a) * 0.42, Math.cos(a) * 0.42];
      plate(k.plain, F, [[u0, y0], [u0 + Math.cos(a) * l * 0.6 - n[0], y0 + Math.sin(a) * l * 0.6 - n[1]], tip, [u0 + Math.cos(a) * l * 0.6 + n[0], y0 + Math.sin(a) * l * 0.6 + n[1]]], 0.6 + i * 0.012, i % 2 ? RED : 0xe05a3a);
      k.glow.bar(F.p(u0, y0, 0.72), F.p(tip[0], tip[1], 0.72), 0.06, 0xff6a4a);
    }
    for (const [i, u] of [-2.9, 2.9].entries()) {
      const [face, edge, lid] = i ? [0x3aa06a, 0xf09030, 0xffc24a] : [0x3a62c8, 0xe0b040, 0xff8ad0];
      const M = F.at(u, 0.95, i ? 0.12 : -0.12);
      const half = [[0.2, 0], [0.9, -0.95], [2.1, -1.05], [3, 0], [3.5, 1.5], [2.3, 1.2], [1.1, 1.1], [0, 0.65]] as const;
      const whole: P2[] = [...half.map(([p, q]) => [p, 23 + q] as const), ...[...half].reverse().slice(1, -1).map(([p, q]) => [-p, 23 + q] as const), [-0.2, 23]];
      plate(plain, M, whole, 0, face, 0.25, edge);
      for (let q = 0; q < whole.length; q++) k.glow.bar(M.p(whole[q][0], whole[q][1], 0.05), M.p(whole[(q + 1) % whole.length][0], whole[(q + 1) % whole.length][1], 0.05), 0.1, edge);
      for (const s of [-1, 1]) { plate(plain, M, arc(s * 1.6, 23.15, 0.92, 0.5, 0, Math.PI * 2, 12).slice(0, -1), 0.04, 0x141014); const eye = arc(s * 1.6, 23.15, 1.05, 0.62, 0, Math.PI * 2, 12); for (let q = 1; q < eye.length; q++) k.glow.bar(M.p(eye[q - 1][0], eye[q - 1][1], 0.08), M.p(eye[q][0], eye[q][1], 0.08), 0.08, lid); }
      for (let q = 0; q < 5; q++) k.glow.bar(M.p((i ? 1 : -1) * 3.1, 24, 0.05), M.p((i ? 1 : -1) * (4.6 + q * 0.12), 25.4 - q * 0.9, 0.05), 0.05, GOLD);
    }
  }
  yield* layHouses(w, 0xffd090, 0.3, 6);
}
/** The outline of the readerboard: straight in the middle, a lobe at each end. */
const drawnBoard = (): P2[] => [[-3, 5.4], [3, 5.4], ...arc(3.4, 6.3, 0.95, 0.9, -Math.PI / 2, Math.PI / 4, 4), ...arc(3.7, 7.7, 0.95, 0.95, -0.6, 1.5, 5), [2.6, 8.9], [0, 9.2], [-2.6, 8.9], ...arc(-3.7, 7.7, 0.95, 0.95, Math.PI - 1.5, Math.PI + 0.6, 5), ...arc(-3.4, 6.3, 0.95, 0.9, (Math.PI * 3) / 4, Math.PI * 1.5, 4)];

// ---- streets of its own, lamps, palms

function* grounds(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  // the street along the houses, the drive from Tropicana to the door with a strip of green on both sides, the drive past the hotel's doors
  const s = (x0: number, x1: number, z0: number, z1: number): P2[] => [[X(x0), Z(z0)], [X(x1), Z(z0)], [X(x1), Z(z1)], [X(x0), Z(z1)]];
  driveway(b, [[X(-2792), Z(1443.4)], [X(-2700), Z(1443.4)], [X(-2600), Z(1443.4)], [X(-2491), Z(1443.4)]], 15, 0.03);
  driveway(b, [[X(W.drive), Z(1450.6)], [X(W.drive), Z(1500)], [X(W.drive), Z(1544)]], 13.4, 0.034);
  driveway(b, [[X(-2517), Z(1436.4)], [X(-2517), Z(1360)], [X(-2517), Z(1290)]], 17, 0.032);
  const [walk, green] = [new Faces(), new Faces()];
  walk.flat(s(-2747.6, -2526, 1431, 1435.6), LOT_Y, true, 0xffffff, 0.7);
  walk.flat(s(-2611.4, -2590.4, 1424.5, 1431), LOT_Y, true, 0xffffff, 0.7);
  walk.flat(s(-2680, -2668.3, 1423.6, 1431), LOT_Y, true, 0xffffff, 0.7);
  walk.flat(s(-2530, -2526, 1293, 1431), LOT_Y, true, 0xffffff, 0.7);
  walk.flat(s(-2751, -2744, 1271, 1435.6), LOT_Y, true, 0xffffff, 0.7);
  for (const q of [-10.2, 10.2]) green.flat(s(W.drive + q - 2.6, W.drive + q + 2.6, 1452.4, 1541), 0.04, true, 0xb09a78);
  walk.mesh(b, overLot(b, '#c9bfae', '#a89d8a'), false);
  green.mesh(b, overLot(b, '#b09a78', '#a8926f'), false);
  // lamps of iron with three globes along the houses and the drive
  const post = (x: number, z: number): void => {
    if (blocked(x, z, 0.4)) return;
    const [q, t] = [X(x), Z(z)];
    k.metal.post(q, t, 0.2, 0, 0.8, 0x23302a, 8, 0.12);
    k.metal.post(q, t, 0.07, 0.8, 4.4, 0x23302a, 6);
    k.metal.bar([q - 0.6, 4, t], [q + 0.6, 4, t], 0.07, 0x23302a);
    for (const [dx, y] of [[-0.6, 4.05], [0.6, 4.05], [0, 4.4]] as const) { k.lamp.post(q + dx, t, 0.12, y, y + 0.4, 0xffe2a4, 7, 0.17); k.metal.post(q + dx, t, 0.2, y + 0.4, y + 0.55, 0x23302a, 7, 0.02); }
    b.collider(q - 0.18, q + 0.18, t - 0.18, t + 0.18, 0, 4.4);
  };
  for (const x of [-2738, -2722, -2704, -2688, -2663, -2651, -2630, -2618, -2584, -2577, -2563, -2546, -2533]) post(x, 1434.9);
  for (let z = 1456; z < 1540; z += 14) for (const q of [-10.2, 10.2]) post(W.drive + q, z);
  for (const z of [1424, 1407, 1390, 1376]) post(-2527, z);
  const rows: number[] = [];
  const palm = (x: number, z: number, h: number, kind = FAN): void => { rows.push(kind, x, z, h); };
  // palms before the houses and down the drive, small trees in the walk between them
  for (const x of [-2741, -2727, -2713.4, -2641, -2624, -2616.6, -2585, -2573.6, -2541, -2527.6]) palm(x, 1434.6, 8.6 + (Math.abs(x * 7) % 4) * 0.8);
  for (const x of [-2707, -2699, -2692, -2684, -2660, -2568, -2558, -2549]) rows.push(LEAF, x, 1434.7, 3.6);
  for (let i = 0; i < 7; i++) for (const q of [-10.2, 10.2]) { const z = 1460 + i * 12.6; if (i % 2) palm(W.drive + q, z, 9.4 + (i % 3) * 0.7, DATE); else rows.push(LEAF, W.drive + q, z, 4.2); rows.push(SHRUB, W.drive + q - 1, z + 5, 0.8, SHRUB, W.drive + q + 1, z + 7.4, 0.7, BED, W.drive + q, z + 2.6, 1.1); }
  for (const z of [1428, 1412, 1398]) palm(-2526.4, z, 9);
  // round the sign: fan palms, stones, flowers
  for (const [x, z] of [[-6, -2], [6.4, 1.2], [-8.6, 1], [9, -1.6], [2.6, 3.4]] as const) palm(W.sign.x + x, W.sign.z + z, 4.6 + Math.abs(x) * 0.22);
  for (let i = 0; i < 12; i++) rows.push(i % 3 ? SHRUB : BED, W.sign.x + Math.cos(i * 0.52) * 4.4, W.sign.z + Math.sin(i * 0.52) * 3.6, i % 3 ? 0.7 : 1);
  // the garden: date palms round the lawn and by the water, a hedge round the lawn, shrubs along the walls
  const wet = [...W.pools, Array.from({ length: 12 }, (_, i): P2 => [ISLE.x + Math.cos(i * 0.5236) * 6, ISLE.z + Math.sin(i * 0.5236) * 6])];
  const dry = (x: number, z: number): boolean => !wet.some((r) => inside(x, z, r)) && !inside(x, z, W.hut) && Math.hypot(x - W.bar.x, z - W.bar.z) > 7;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const [x, z] = [LAWN.x + Math.cos(a) * (LAWN.rx - 1.4), LAWN.z + Math.sin(a) * (LAWN.rz - 1.6)]; if (dry(x, z)) palm(x, z, 7.4 + (i % 4) * 0.7, DATE); }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; if (Math.abs(a - 4.9) < 0.3 || Math.abs(a - 1.3) < 0.3) continue; const [x, z] = [LAWN.x + Math.cos(a) * (LAWN.rx + 0.5), LAWN.z + Math.sin(a) * (LAWN.rz + 0.5)]; if (dry(x, z)) rows.push(HEDGE, x, z, 0); }
  for (let i = 0; i < 11; i++) { palm(-2589, 1168 + i * 8.2, 8 + (i % 3) * 0.8, DATE); rows.push(SHRUB, -2588.4, 1171 + i * 8.2, 0.9, SHRUB, -2588.4, 1174 + i * 8.2, 0.8); }
  for (const [x, z] of [[-2604, 1200], [-2621, 1198], [-2623.6, 1213], [-2605.6, 1180.6], [-2625, 1164.6], [-2610.6, 1163.8], [-2600.4, 1164.4], [-2634, 1246], [-2645, 1240], [-2612, 1244], [-2602, 1246], [-2650.6, 1196], [-2650.6, 1181]] as const) palm(x, z, 7.6 + (Math.abs(x) % 3) * 0.7, DATE);
  for (let i = 0; i < 20; i++) rows.push(i % 4 ? SHRUB : BED, -2652, 1172 + i * 4.2, i % 4 ? 0.8 : 1.1);
  for (let i = 0; i < 18; i++) rows.push(i % 5 ? SHRUB : LEAF, -2650 + i * 3.3, 1254 + (i % 2) * 1.6, i % 5 ? 0.9 : 4);
  // along the arena: pines that are leaves here, clipped small
  for (let i = 0; i < 14; i++) rows.push(LEAF, -2607, 942 + i * 8.6, 4.4 + (i % 3) * 0.5);
  yield* plant(b, rows, O, (x, z, r) => blocked(x, z, r) || !inside(x, z, [[W.site.x0, W.site.z0], [W.site.x1, W.site.z0], [W.site.x1, W.site.z1], [W.site.x0, W.site.z1]]));
  const at = (x: number, z: number, yaw: number): { x: number; y: number; z: number; yaw: number; pose: 'talk' } => ({ x: X(x), y: 0, z: Z(z), yaw, pose: 'talk' });
  standers(b, 'orl-front', [at(-2607.6, 1428, 0.6), at(-2606.8, 1429, -2.4), at(-2594.2, 1429.4, -0.4), at(-2631, 1433.8, 1.4), at(-2630, 1434, -1.6), at(-2563, 1433.9, 0.3), at(-2706, 1434.4, 1.8), at(-2704.8, 1434.2, -1.4)]);
  b.light(0xffcf7a, 8, 24, X(DOOR.x), 5, Z(1429), 0);
  yield 'orleans grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* towers(w);
  yield* casino(w);
  yield* street(w);
  yield* carriage(w);
  yield* arena(w);
  yield* garden(w, blocked);
  yield* sign(w);
  yield* grounds(w, blocked);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 410000, geometryMB: 18, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
