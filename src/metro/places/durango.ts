// Durango, after photographs: the slab of a hotel with bronze glass in white frames, a pier of split stone, and a roof that sweeps up to the north over the name; the low front in
// cream travertine with a restaurant on each side of the door, one in rust-brown steel and one in charcoal; white trellises over the doors and over the hotel's drive; the garage
// behind its screen of white blocks; two road signs on legs of the same blocks; the pool among date palms. Numbers: durangoPlan.ts; its rooms: realMap/durangoFacts.ts.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/durangoFacts.ts';
import '../../world/durangoCatalogs';
import { drawn, words } from '../../districts/boneyardKit.ts';
import { raised } from '../../districts/civicKit.ts';
import { Frame, box, hangCell, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { belt, gravel, pathLight } from '../../districts/heroNorthKit.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import { picture } from '../../districts/heroParisKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Ctx } from '../../districts/placeKit.ts';
import { BED, DATE, FAN, HEDGE, LEAF, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { curtain, shine } from '../../districts/towerGlass.ts';
import type { Panes } from '../../districts/towerGlass.ts';
import { DURANGO as W } from './durangoPlan.ts';
import { LOT_Y, UNDER_WATER, Works, ashlar, deck, driveway, inside, loungers, near, once, overLot, plantRoom, pool, sides, stoneBlock, yawOf } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = W.origin;
const T = W.tower;
const [CREAM, PALE, WHITE, SHADE, CHAR, STEEL, WOOD, DARK] = [0xe2d8c6, 0xeee6d6, 0xf2ede2, 0xc9bda8, 0x34363a, 0x2c2a29, 0xb57a45, 0x1f1c1b];
const SPLIT = [0xe6dac2, 0xdccfb5, 0xeee3cd, 0xd4c6aa, 0xe2d5bb];
const RUST = [0x7d5238, 0x865a3e, 0x744a32, 0x8d6044];
const [WARM, LINE] = [0xffdca4, 0xffd99a];
const NAME_FONT = "bold #px Optima, Candara, 'Palatino Linotype', Georgia, serif";
const PLAIN_FONT = "bold #px 'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif";
const SCRIPT_FONT = "italic bold #px 'Segoe Script', 'Brush Script MT', cursive";

// ---- drawings that come back: the agave, the pierced blocks, the windows

/** The house's mark: an agave of nine leaves. */
const agaveMark = (g: Ctx, w: number, h: number): void => {
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 4) * 1.35;
    const l = h * (0.95 - Math.abs(i - 4) * 0.055);
    const [x0, y0] = [w / 2 + Math.sin(a) * h * 0.1, h * 0.97 - Math.cos(a) * h * 0.05];
    const [tx, ty] = [w / 2 + Math.sin(a) * l * 0.66, h * 0.97 - Math.cos(a) * l * 0.92];
    const [nx, ny] = [Math.cos(a) * h * 0.075, Math.sin(a) * h * 0.075];
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + tx) / 2 + nx, (y0 + ty) / 2 + ny, tx, ty);
    g.quadraticCurveTo((x0 + tx) / 2 - nx, (y0 + ty) / 2 - ny, x0, y0);
    g.fill();
  }
};
const mark = (h: number) => drawn('durango-agave', h * 1.3, h, agaveMark, 220);

/** White blocks with a round eye each, a lamp far behind them after dark: four by four of 0.75 m. */
const blocks = (k: Kit) => once(k, 'blocks', 128, 128, (g, w, _h, dark) => {
  fill(g, dark ? '#a08a68' : '#efe9dc', 0, 0, w, w);
  const s = w / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const [x, y] = [i * s, j * s];
    fill(g, dark ? '#6a5a42' : '#cfc7b6', x, y, s, 1.4); fill(g, dark ? '#6a5a42' : '#cfc7b6', x, y, 1.4, s);
    g.fillStyle = dark ? '#ffd592' : '#7d7666';
    g.beginPath(); g.moveTo(x + s / 2, y + s * 0.14); g.lineTo(x + s * 0.86, y + s / 2); g.lineTo(x + s / 2, y + s * 0.86); g.lineTo(x + s * 0.14, y + s / 2); g.closePath(); g.fill();
    g.fillStyle = dark ? '#c8b088' : '#e2dac9';
    g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.1, 0, 7); g.fill();
  }
});
/** A wall of them: `n` pictures across, `m` up. */
function blockWall(k: Kit, F: Frame, u0: number, u1: number, y0: number, y1: number, v: number): void {
  const [n, m] = [Math.max(1, Math.round((u1 - u0) / 3)), Math.max(1, Math.round((y1 - y0) / 3))];
  const [w, h] = [(u1 - u0) / n, (y1 - y0) / m];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) hangCell(k.art, blocks(k), F, u0 + (i + 0.5) * w, y0 + j * h, w, h, v);
}

/** A restaurant's glass from the floor up: dark steel, warm lamps, heads at the tables. */
const diner = (k: Kit, n: number) => once(k, `diner${n}`, 170, 120, (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#c98544' : '#56636b');
  s.addColorStop(0.6, dark ? '#ffc27a' : '#3a4146');
  s.addColorStop(1, dark ? '#7a4522' : '#211f1e');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) {
    const x = ((i + 0.5) * w) / 6 + ((i * 13 + n * 7) % 9) - 4;
    const y = h * (0.22 + ((i + n) % 3) * 0.05);
    fill(g, dark ? '#6a3c1c' : '#3a332e', x - 0.7, 0, 1.4, y);
    g.fillStyle = dark ? '#fff2cc' : '#a4977e';
    g.beginPath(); g.arc(x, y, n % 2 ? 5 : 4, 0, 7); g.fill();
    if ((i + n) % 3 === 2) continue;
    g.fillStyle = dark ? '#5a3018' : '#181615';
    g.beginPath(); g.arc(x + 4, h * 0.66, 5, 0, 7); g.fill();
    fill(g, dark ? '#5a3018' : '#181615', x - 4, h * 0.7, 15, h * 0.18);
  }
  fill(g, dark ? '#3d2210' : '#151312', 0, h * 0.86, w, h * 0.14);
  // half drawn curtains
  if (n === 2) for (let i = 0; i < 5; i++) fill(g, i % 2 ? (dark ? '#e8bc88' : '#8f918c') : dark ? '#d3a066' : '#7f827e', i * 5, 0, 5, h);
  for (let i = 0; i <= 4; i++) fill(g, '#1c1a19', (i * w) / 4 - 2, 0, 4, h);
  for (const y of [0, 0.3, 0.97]) fill(g, '#1c1a19', 0, h * y, w, 3.4);
});
/** Tall glass before a hall: curtains of light, thin posts. */
const lobby = (k: Kit) => once(k, 'lobby', 150, 120, (g, w, h, dark) => {
  fill(g, dark ? '#e6a65c' : '#5d574f', 0, 0, w, h);
  for (let i = 0; i < 25; i++) fill(g, i % 2 ? (dark ? '#f6c98e' : '#8b7e6b') : dark ? '#d8954e' : '#75695a', (i * w) / 25, h * 0.05, w / 25, h);
  fill(g, dark ? '#6d3d1c' : '#2a2522', 0, h * 0.9, w, h * 0.1);
  for (let i = 0; i <= 5; i++) fill(g, '#3a322c', (i * w) / 5 - 1.4, 0, 2.8, h);
  for (const y of [0, 0.34, 0.975]) fill(g, '#3a322c', 0, h * y, w, 3);
});

// ---- the hotel

const day: Panes = {
  cols: 8, rows: 8, w: 256, h: 256,
  paint(g, pw, ph) {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const c = ((i * 7 + j * 5 + ((i * j) & 3)) % 5) * 5;
      fill(g, `rgb(${104 + c},${76 + c},${48 + c})`, i * pw, j * ph, pw, ph);
      if ((i * 3 + j * 5) % 11 === 0) fill(g, 'rgba(226,190,146,0.2)', i * pw, j * ph, pw, ph * 0.7);
      fill(g, '#2c241e', i * pw, j * ph, 1.6, ph);
      fill(g, '#40332a', i * pw, j * ph + ph * 0.9, pw, ph * 0.1);
    }
  },
};
const surface: Panes = {
  cols: 8, rows: 8, w: 128, h: 128,
  paint(g, pw, ph) {
    fill(g, shine(0.15, 1), 0, 0, 128, 128);
    for (let i = 0; i < 8; i++) { fill(g, shine(0.8, 0.2), i * pw - 0.6, 0, 1.2, 128); fill(g, shine(0.6, 0.4), 0, i * ph + ph * 0.9, 128, ph * 0.1); }
  },
};
const night = (b: DistrictBuilder): Panes => ({
  cols: 16, rows: 16, w: 512, h: 512,
  paint(g, pw, ph) {
    fill(g, '#000', 0, 0, 512, 512);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i += 2) {
      const r = b.rand();
      if (r > 0.24) continue;
      g.globalAlpha = 0.35 + r * 2.2;
      fill(g, ['#ffb870', '#ffd09a', '#ffa860', '#f4dcbc'][Math.floor(r * 397) % 4], i * pw + 2, j * ph + 3, pw * (r < 0.12 ? 2 : 1) - 4, ph * 0.8);
      g.globalAlpha = 1;
    }
  },
});

/** Where the roof's edge is, `s` metres from the hotel's south end: a shallow valley, then the sweep up to the north. */
const roofAt = (s: number): number => (s < 24 ? T.low + 0.5 * (1 - s / 24) ** 2 : T.low + (T.top - T.low) * Math.min(1, Math.max(0, (s - 24) / 36)) ** 1.4);

function* tower(w: Works): Generator<string> {
  const { b, k } = w;
  const glass = new Faces();
  const [x0, x1, z0, z1] = [T.x0 - O.x, T.x1 - O.x, T.z0 - O.z, T.z1 - O.z];
  const [cx, cz, L, half] = [(x0 + x1) / 2, (z0 + z1) / 2, z1 - z0, (x1 - x0) / 2];
  const ring: P2[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  footprintColliders(b, ring, 0, T.low);
  const E = T.body;
  // ---- the two long sides, alike: the west one is the east one in a mirror
  for (const side of [1, -1]) {
    const F = new Frame(side > 0 ? x1 : x0, cz, (side * Math.PI) / 2);
    const U = (s0: number, s1: number): [number, number] => (side > 0 ? [s0 - L / 2, s1 - L / 2] : [L / 2 - s1, L / 2 - s0]);
    const bar = (s0: number, s1: number, y0: number, y1: number, v0: number, v1: number, c = WHITE, f = w.lit): void => box(f, F, ...U(s0, s1), y0, y1, v0, v1, c);
    const pane = (s0: number, s1: number, y0: number, y1: number, v: number): void => { const [a, c] = U(s0, s1); glass.quad(F.p(a, y0, v), F.p(c, y0, v), F.p(c, y1, v), F.p(a, y1, v), 0xffffff, a / 1.5 + 40, c / 1.5 + 40, y0 / T.floor, y1 / T.floor); };
    const stone = (s0: number, s1: number, y0: number, y1: number, v: number): void => {
      ashlar(w.lit, F, ...U(s0, s1), y0, y1, v, SPLIT, { h: 0.85, w: 1.9, seed: Math.round(s0) });
      box(w.lit, F, ...U(s0, s1), y0, y1, -0.6, v - 0.02, SPLIT[1], false);
    };
    // its foot, where no roof is before it: cream, tall windows to the hotel's drive
    bar(0, 14.2, 0, T.foot, -0.3, 0.02, CREAM);
    for (const s of [3.4, 7, 10.6]) hangCell(k.art, lobby(k), F, side * (s - L / 2), 0.5, 2.9, 5.2, 0.06);
    // the south edge, set back: split stone with a slit of glass
    stone(0, 2.5, T.foot, E, 0.05);
    pane(1, 1.7, T.foot + 1, E - 1, 0.08);
    // the grid of white frames, no two rows alike
    pane(4.6, 25.6, T.foot, E, 0.03);
    bar(2.5, 4.7, T.foot - 0.5, E, 0, 0.5);
    bar(25.5, 26.8, T.foot - 0.5, E, 0, 0.5);
    bar(4.7, 25.5, T.foot - 0.5, T.foot, 0, 0.42);
    for (let i = 0; i < 7; i++) {
      const top = 52.4 - 6.2 * i;
      const foot = Math.max(T.foot, top - 5.2);
      bar(4.7, 25.5, top, i ? top + 1 : E, 0, 0.42);
      for (const [a, c] of i % 2 ? [[12.9, 14], [17.5, 18.7]] : [[6.9, 8.4], [16.4, 17.6], [22, 23.3]]) bar(a, c, foot, top, 0, 0.42);
      if (i) continue;
      // the loggia in the top row, open to the wind
      const [a, c] = U(8.4, 16.4);
      box(w.plain, F, a, c, foot, top, 0.04, 0.06, 0x2a211c, false);
      box(k.lamp, F, a + 0.3, c - 0.3, top - 0.3, top - 0.2, 0.08, 0.2, LINE, false);
      box(w.plain, F, a, c, foot, foot + 1.1, 0.07, 0.3, 0x4a3a30, false);
      for (let q = 1; q < 4; q++) box(w.plain, F, a + (q * (c - a)) / 4 - 0.15, a + (q * (c - a)) / 4 + 0.15, foot, top, 0.07, 0.36, WHITE, false);
    }
    // glass, a thin line of stone, glass, the pier that runs up into the crown, glass round the north end
    pane(26.8, 40.5, T.foot, E, 0.16);
    stone(40.5, 41.7, T.foot, E, 0.6);
    pane(41.7, 45.2, T.foot, E, 0.16);
    stone(45.2, 49.8, T.foot, T.band + 0.3, 1);
    pane(49.8, L + 0.16, T.foot, E, 0.16);
    for (let y = 14.6; y < E; y += T.floor) for (const [a, c] of [[26.8, 40.5], [49.8, L + 0.16]]) bar(a, c, y - 0.05, y + 0.05, 0.16, 0.24, 0x4a3b2e, w.plain);
    // the white band over it all, and the line of light it hides
    bar(-0.2, 45.2, E, T.band, -0.4, 0.55);
    bar(49.8, L + 0.4, E, T.band, -0.4, 0.55);
    bar(2, L - 1, T.band, T.band + 0.12, -0.5, -0.3, LINE, k.lamp);
    yield 'durango hotel side';
  }
  // ---- the north end is glass, the south end split stone with one slit of light in it
  const N = new Frame(cx, z0, Math.PI);
  glass.quad(N.p(-half - 0.16, T.foot, 0.16), N.p(half + 0.16, T.foot, 0.16), N.p(half + 0.16, E, 0.16), N.p(-half - 0.16, E, 0.16), 0xffffff, 0, (half * 2) / 1.5, T.foot / T.floor, E / T.floor);
  for (let y = 14.6; y < E; y += T.floor) box(w.plain, N, -half - 0.16, half + 0.16, y - 0.05, y + 0.05, 0.16, 0.24, 0x4a3b2e, false);
  box(w.lit, N, -half - 0.55, half + 0.55, E, T.band, -0.4, 0.55, WHITE);
  const S = new Frame(cx, z1, 0);
  for (const [a, c] of [[-half, 2], [3.3, half]]) { ashlar(w.lit, S, a, c, 0, E, 0.06, SPLIT, { h: 0.95, w: 2.2, seed: 9 }); box(w.lit, S, a, c, 0, E, -0.5, 0.04, SPLIT[1], false); }
  glass.quad(S.p(2, 8, -0.3), S.p(3.3, 8, -0.3), S.p(3.3, E, -0.3), S.p(2, E, -0.3), 0xffffff, 0, 1, 8 / T.floor, E / T.floor);
  box(k.lamp, S, 2.1, 2.25, 9, E - 1, -0.28, -0.2, LINE, false);
  box(w.lit, S, 2, 3.3, 0, 8, -0.4, 0.04, SPLIT[0], false);
  box(w.lit, S, -half - 0.55, half + 0.55, E, T.band, -0.4, 0.55, WHITE);
  w.plain.flat(ring, T.band - 0.05, true, 0xb8b0a2);
  glass.mesh(b, curtain(b, { day, surface, night: night(b), rough: 0.9, metal: 0.85, lean: 0.014, sky: [1.15, 0.4], lamp: 0.85 }));
  yield* w.lay({ up: { glow: 0xffc98a, night: 0.36, y: 0, reach: 52 }, night: 0.14 });

  // ---- the crown: a wall of split stone set back from the edge, the thin roof over it with boards beneath, far out at both ends
  const C = 1.1;
  const long = L - C * 2;
  const n = 18;
  for (const side of [1, -1]) {
    const F = new Frame(side > 0 ? x1 - C : x0 + C, cz, (side * Math.PI) / 2);
    for (let i = 0; i < n; i++) {
      const [s0, s1] = [(i * long) / n, ((i + 1) * long) / n];
      const [a, c] = side > 0 ? [s0 - long / 2, s1 - long / 2] : [long / 2 - s1, long / 2 - s0];
      ashlar(w.lit, F, a, c, T.band, Math.max(roofAt(s0 + C), roofAt(s1 + C)) - 1.3, 0, SPLIT, { h: 0.62, w: 1.6, seed: i });
    }
    // the pier goes on up to the roof
    const [a, c] = side > 0 ? [45.2 - L / 2, 49.8 - L / 2] : [L / 2 - 49.8, L / 2 - 45.2];
    ashlar(w.lit, F, a, c, T.band, roofAt(47.5) - 1, C + 1, SPLIT, { h: 0.7, w: 1.6, seed: 3 });
    box(w.lit, F, a, c, T.band, roofAt(47.5) - 1, 0, C + 0.98, SPLIT[1], false);
    const u = side * (41.6 - L / 2);
    const wide = 16.8;
    raised(k, F, words('DURANGO', NAME_FONT, wide, 2.5), u - side * 3.6, 58.35, 0.06, 0.4, 0x33261f, 0x2a1f1a, k.plain);
  }
  for (const [F, s] of [[new Frame(cx, z0 + C, Math.PI), L], [new Frame(cx, z1 - C, 0), 0]] as const) {
    ashlar(w.lit, F, -half + C, half - C, T.band, roofAt(s) - 1.2, 0, SPLIT, { h: 0.62, w: 1.6, seed: 5 });
    if (s) raised(k, F, mark(4), 0, 59.7, 0.06, 0.35, 0x33261f, 0x2a1f1a, k.plain);
  }
  const over = 1.9;
  const m = 26;
  const [a0, a1] = [-3, L + 3.4];
  for (let i = 0; i < m; i++) {
    const [s0, s1] = [a0 + ((a1 - a0) * i) / m, a0 + ((a1 - a0) * (i + 1)) / m];
    const [zs, ze] = [z1 - s0, z1 - s1];
    const [h0, h1] = [roofAt(Math.max(0, s0)), roofAt(s1)];
    const [e, g] = [x0 - over, x1 + over];
    w.plain.quad([e, h0, zs], [g, h0, zs], [g, h1, ze], [e, h1, ze], WHITE);
    w.plain.quad([e, h1 - 1.2, ze], [g, h1 - 1.2, ze], [g, h0 - 1.2, zs], [e, h0 - 1.2, zs], WOOD);
    w.lit.quad([g, h0 - 1.2, zs], [g, h1 - 1.2, ze], [g, h1, ze], [g, h0, zs], WHITE, 0, 0, 0, 0);
    w.lit.quad([e, h1 - 1.2, ze], [e, h0 - 1.2, zs], [e, h0, zs], [e, h1, ze], WHITE, 0, 0, 0, 0);
  }
  for (const [F, s] of [[new Frame(cx, z1 - a1, Math.PI), a1], [new Frame(cx, z1 - a0, 0), 0]] as const) wall(w.lit, F, -half - over, 0, half + over, 0, roofAt(s) - 1.2, roofAt(s), WHITE);
  b.collider(x0, x1, z0, z1, T.low, T.top);
  yield* w.lay({ up: { glow: 0xffcf92, night: 0.72, y: T.band, reach: 7 }, night: 0.36 });
}

// ---- the garage

function* garage(w: Works): Generator<string> {
  const { b, k } = w;
  const ring = near(W.garage, O);
  const H = W.walls.garage;
  footprintColliders(b, ring, 0, H);
  w.plain.flat(ring, 12.2, true, 0x77746e);
  const bay = once(k, 'bay', 128, 192, (g, x, y, dark) => {
    for (let i = 0; i < 4; i++) {
      const [top, h] = [(i * y) / 4, y / 4];
      const s = g.createLinearGradient(0, top, 0, top + h);
      s.addColorStop(0, dark ? '#c9a46a' : '#4b4843'); s.addColorStop(0.5, dark ? '#7a6242' : '#302e2b'); s.addColorStop(1, '#1d1b19');
      g.fillStyle = s; g.fillRect(0, top, x, h);
      for (let j = 0; j < 2; j++) { fill(g, dark ? '#fff0cc' : '#8f8a7e', x * (0.2 + j * 0.5), top + h * 0.12, x * 0.12, 3); g.fillStyle = ['#8d2f2a', '#c9ccd0', '#34455a', '#e4e2dc', '#2b2c2e'][(i * 3 + j) % 5]; g.beginPath(); g.ellipse(x * (0.28 + j * 0.45), top + h * 0.6, x * 0.16, h * 0.16, 0, Math.PI, 0); g.fill(); }
    }
  });
  const shut = once(k, 'shut', 96, 64, (g, x, y, dark) => { for (let i = 0; i < 12; i++) fill(g, i % 2 ? (dark ? '#4c4238' : '#8d877c') : dark ? '#3f362d' : '#7e786e', 0, (i * y) / 12, x, y / 12); });
  for (const { F, l } of sides(ring)) {
    if (l < 3) { for (const y of [0, 3, 6, 9, 12]) box(w.lit, F, -l / 2, l / 2, y - (y ? 0.5 : 0), y + (y === 12 ? 3 : 1.05), -0.3, 0.3, CREAM, false); continue; }
    const n = Math.max(1, Math.round(l / 9));
    const step = l / n;
    for (let j = 0; j < n; j++) hangCell(k.art, bay, F, -l / 2 + (j + 0.5) * step, 0, step, 12, 0.02);
    for (let j = 0; j <= n; j++) box(w.lit, F, Math.max(-l / 2, -l / 2 + j * step - 0.35), Math.min(l / 2, -l / 2 + j * step + 0.35), 0, H - 0.6, 0.02, 0.26, SHADE, false);
    for (const y of [0, 3, 6, 9]) box(w.lit, F, -l / 2, l / 2, y ? y - 0.5 : 0, y + 1.05, 0.02, 0.4, y % 2 ? CREAM : PALE);
    box(w.lit, F, -l / 2, l / 2, 11.5, H, -0.3, 0.42, CREAM);
  }
  // the stairs in the corner by the front, and a second one far off
  for (const [x, z, a, h] of [[-9938.4, 5609.4, 5.6, 19.4], [-10023.4, 5518, 5.2, 18.6]] as const) { const X = new Frame(x - O.x, z - O.z, 0); box(w.lit, X, -a, a, 0, h, -8.4, 8.4, PALE, false); box(w.lit, X, -a - 0.2, a + 0.2, h, h + 0.5, -8.6, 8.6, WHITE); solid(b, X, -a, a, -8.4, 8.4, 0, h, true); }
  // ---- the screen of white blocks with the name, a gate that is down on each side of it
  const S = new Frame(-9932.95 - O.x, W.screen.z - O.z, Math.PI / 2);
  const q = W.screen.half;
  box(w.plain, S, -q, q, 4.4, W.screen.h, 0.5, 1.4, WHITE);
  blockWall(k, S, -q, q, 4.4, W.screen.h, 1.42);
  for (const u of [-q + 0.4, q - 0.4]) box(w.plain, S, u - 0.4, u + 0.4, 0, 4.4, 0.5, 1.4, WHITE, false);
  solid(b, S, -q, q, 0, 1.4, 0, W.screen.h, true);
  const plate = k.art.cell(300, 150, (g, x, y, dark) => {
    fill(g, dark ? '#d8c39a' : '#f1ecdf', 0, 0, x, y);
    g.save(); g.translate(x * 0.41, y * 0.05); g.fillStyle = '#4a3828'; agaveMark(g, x * 0.18, y * 0.36); g.restore();
    type(g, 'DURANGO', x / 2, y * 0.62, x * 0.84, y * 0.3, { font: "bold 100px Optima, Candara, Georgia, serif", color: '#3a2a20' });
    type(g, 'CASINO & RESORT', x / 2, y * 0.86, x * 0.6, y * 0.12, { font: "bold 100px 'Century Gothic', Arial", color: '#5a4636' });
  });
  hangCell(k.art, plate, S, 0, 9, 11, 5.5, 1.5);
  for (const [u, t] of [[-q - 5, 'EXIT ONLY'], [q + 5, 'GARAGE FULL']] as const) {
    hangCell(k.art, shut, S, u, 0, 7.6, 3.2, 0.46);
    hangCell(k.art, k.art.cell(170, 26, (g, x, y, dark) => { fill(g, dark ? '#1c1712' : '#2c2824', 0, 0, x, y); type(g, t, x / 2, y / 2, x * 0.8, y * 0.66, { color: t === 'GARAGE FULL' ? '#ff7a5a' : '#ffe2b0' }); }), S, u, 3.3, 5.6, 0.86, 0.5);
  }
  hangCell(k.art, once(k, 'valet', 170, 26, (g, x, y) => { fill(g, '#2c2824', 0, 0, x, y); type(g, 'VALET: HOTEL DRIVE, SOUTH SIDE', x / 2, y / 2, x * 0.94, y * 0.6, { color: '#ffe2b0' }); }), S, 0, 3.4, 9.6, 0.9, 0.62);
  hangCell(k.art, shut, S, 0, 0, q * 2 - 1.6, 4.4, 0.56);
  yield* w.lay({ up: { glow: 0xffd29a, night: 0.34, y: 0, reach: 10 }, night: 0.3 });
}

// ---- the casino

/** Slabs of travertine, 1.6 m by 0.6: the picture lies in metres. */
const slabs = (b: DistrictBuilder) => {
  const map = picture(b, 256, 256, (g) => {
    fill(g, '#d8d2c6', 0, 0, 256, 256);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 3; i++) {
      const v = 232 + ((i * 7 + j * 11 + 44) % 6) * 4;
      const [x, y] = [i * 85.4 + ((j * 37) % 85), j * 32];
      fill(g, `rgb(${v},${v - 1},${v - 4})`, x + 0.8, y + 0.8, 83.8, 30.4);
      for (let q = 0; q < 4; q++) fill(g, 'rgba(120,100,74,0.07)', x + 2, y + 4 + ((q * 13 + i * 5 + j * 3) % 24), 80, 1.4);
    }
  }, true);
  map.repeat.set(1 / 4.8, 1 / 4.8);
  return map;
};

/** A band whose lower and upper edge slope from its left end to its right: [y at the left, y at the right]. */
function sloped(f: Faces, F: Frame, u0: number, u1: number, lo: P2, hi: P2, v0: number, v1: number, c: number, under = c): void {
  f.quad(F.p(u0, lo[0], v1), F.p(u1, lo[1], v1), F.p(u1, hi[1], v1), F.p(u0, hi[0], v1), c, 0, 0, 0, 0);
  f.quad(F.p(u1, lo[1], v0), F.p(u0, lo[0], v0), F.p(u0, hi[0], v0), F.p(u1, hi[1], v0), c, 0, 0, 0, 0);
  f.quad(F.p(u0, hi[0], v1), F.p(u1, hi[1], v1), F.p(u1, hi[1], v0), F.p(u0, hi[0], v0), c, 0, 0, 0, 0);
  f.quad(F.p(u0, lo[0], v0), F.p(u1, lo[1], v0), F.p(u1, lo[1], v1), F.p(u0, lo[0], v1), under, 0, 0, 0, 0);
  f.quad(F.p(u1, lo[1], v1), F.p(u1, lo[1], v0), F.p(u1, hi[1], v0), F.p(u1, hi[1], v1), c, 0, 0, 0, 0);
  f.quad(F.p(u0, lo[0], v0), F.p(u0, lo[0], v1), F.p(u0, hi[0], v1), F.p(u0, hi[0], v0), c, 0, 0, 0, 0);
}
/** Glass to the floor in a frame of dark steel. */
function windows(w: Works, F: Frame, u0: number, u1: number, y0: number, y1: number, v = 0.1, seed = 0): void {
  const n = Math.max(1, Math.round((u1 - u0) / 4.4));
  const s = (u1 - u0) / n;
  for (let i = 0; i < n; i++) hangCell(w.k.art, diner(w.k, (i + seed) % 3), F, u0 + (i + 0.5) * s, y0, s, y1 - y0, v);
  for (let i = 0; i <= n; i++) box(w.plain, F, u0 + i * s - 0.08, u0 + i * s + 0.08, y0, y1, v, v + 0.16, STEEL, false);
}
/** Lines from the wall outwards, short laths between every two of them, one row half a step on from the next: the white roofs of this house. `reach`: from where to where a line runs. */
function trellis(f: Faces, F: Frame, us: readonly number[], reach: (u: number) => P2 | null, y0: number, y1: number, open: (u: number, v: number) => boolean = () => false): void {
  const [pitch, lath] = [0.9, 0.5];
  let last: { u: number; r: P2 } | null = null;
  for (const [i, u] of us.entries()) {
    const r = reach(u);
    if (!r) { last = null; continue; }
    box(f, F, u - 0.09, u + 0.09, y0, y1, r[0], r[1], WHITE);
    if (last) {
      const [a, c] = [Math.max(r[0], last.r[0]), Math.min(r[1], last.r[1])];
      const [p, q] = [Math.min(u, last.u) + 0.09, Math.max(u, last.u) - 0.09];
      for (let v = a + (i % 2 ? pitch / 2 : 0); v + lath < c; v += pitch) {
        if (open((p + q) / 2, v + lath / 2)) continue;
        const [e, g] = [y0 + 0.08, y1 - 0.06];
        sheetOf(f, F, [p, e, v], [q, e, v], [q, e, v + lath], [p, e, v + lath], PALE);
        sheetOf(f, F, [p, g, v + lath], [q, g, v + lath], [q, g, v], [p, g, v], WHITE);
        wall(f, F, p, v + lath, q, v + lath, e, g, WHITE);
        wall(f, F, q, v, p, v, e, g, WHITE);
      }
    }
    last = { u, r };
  }
}
/** A mirror-bright round post. */
const bright = (k: Kit, x: number, z: number, r: number, y: number): void => { k.metal.post(x, z, r, 0.12, y, 0xc9ccd0, 14); k.metal.post(x, z, r * 1.5, 0, 0.12, 0x9a9da0, 14); };

const spanned = (a: number, c: number, step: number): number[] => { const n = Math.max(1, Math.round((c - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + ((c - a) * i) / n); };

function* casino(w: Works): Generator<string> {
  const { b, k } = w;
  const [main, north, south] = [near(W.main, O), near(W.north, O), near(W.south, O)];
  const { main: H, wing: h } = W.walls;
  footprintColliders(b, near(W.house, O), 0, h);
  footprintColliders(b, main, h, H);
  // ---- the high house: slabs of travertine, a white edge, here and there a deep joint
  for (const { F, l } of sides(main)) {
    if (l < 0.6) continue;
    wall(w.lit, F, -l / 2, 0, l / 2, 0, 0, H, CREAM);
    box(w.lit, F, -l / 2 - 0.3, l / 2 + 0.3, H - 0.5, H + 0.5, -0.4, 0.3, WHITE);
    if (l < 9) continue;
    const n = Math.max(1, Math.round(l / 11));
    for (let i = 1; i < n; i++) box(w.plain, F, -l / 2 + (i * l) / n - 0.07, -l / 2 + (i * l) / n + 0.07, 0.3, H - 0.5, 0, 0.03, 0x9a8f7e, false);
  }
  w.plain.flat(main, H - 0.02, true, 0xd2ccc0);
  for (const ring of [north, south]) {
    w.plain.flat(ring, h - 0.02, true, 0xcfc8bb);
    for (const { F, l } of sides(ring)) {
      // (the two wings meet over the hall: no wall there; nor where they lean on the high house)
      if (l < 0.6 || Math.abs(F.x - (-9833.2 - O.x)) < 0.5 || (Math.abs(F.x - (-9839.42 - O.x)) < 0.4 && F.z + O.z > 5641)) continue;
      wall(w.lit, F, -l / 2, 0, l / 2, 0, 0, h, PALE);
      box(w.lit, F, -l / 2 - 0.2, l / 2 + 0.2, h - 0.3, h + 0.35, -0.4, 0.25, WHITE);
    }
  }
  plantRoom(w.plain, main, H, 46, 11, (x, z) => { const [a, c] = [x + O.x, z + O.z]; return !(a > T.x0 - 4 && a < T.x1 + 4 && c > T.z0 - 4) && a < -9843; });
  yield 'durango walls';
  yield* fronts(w);
  yield* w.lay({ up: { glow: 0xffd6a0, night: 0.46, y: 0, reach: 8, map: slabs(b) }, night: 0.2 });
  yield* door(w);
}

/** What the sides of the two wings look like, by where they are. */
function* fronts(w: Works): Generator<string> {
  const { b, k } = w;
  const h = W.walls.wing;
  const at = (ring: readonly P2[], i: number): { F: Frame; l: number } => sides(near(ring, O))[i];
  // ---- The George, on the northeast corner: lattice windows, a striped awning, a yard with a lawn
  {
    const { F, l } = at(W.north, 3);
    windows(w, F, -l / 2 + 1.2, l / 2 - 1.2, 0.3, 4.6, 0.1);
    const n = 24;
    for (let i = 0; i < n; i++) sloped(w.plain, F, -l / 2 + 1 + (i * (l - 2)) / n, -l / 2 + 1 + ((i + 1) * (l - 2)) / n, [4.7, 4.7], [4.85, 4.85], 0, 2.2, i % 2 ? 0xf2ede2 : 0x2b3a36);
    box(w.plain, F, -l / 2 + 1, l / 2 - 1, 4.45, 4.72, 2.12, 2.2, 0x2b3a36, false);
    box(k.lamp, F, -l / 2 + 1.2, l / 2 - 1.2, 4.6, 4.68, 1.7, 1.85, WARM, false);
    raised(k, F, words('THE GEORGE', NAME_FONT, 8.6, 1.05), 0, 6.55, 0.06, 0.16, 0xfff0d4, 0x6a5038);
    raised(k, F, words("SPORTSMEN'S LOUNGE", PLAIN_FONT, 6, 0.4), 0, 5.55, 0.06, 0.1, 0xfff0d4, 0x6a5038);
    // its yard: a lawn that needs no water, hedges, four tables with chairs in yellow and teal
    const lawn = new Faces();
    lawn.flat(([[-12, 2.4], [6, 2.4], [6, 6.2], [-12, 6.2]] as const).map(([u, v]) => F.g(u, v)), LOT_Y, true, 0xffffff, 0.8);
    lawn.mesh(b, overLot(b, '#6f8a4a', '#667f44'), false);
    for (const [i, u] of [-10, -5.6, -1.2, 3.2].entries()) {
      const [x, z] = F.g(u, 4.3);
      k.plain.post(x, z, 0.42, 0.68, 0.74, 0xf2ede2, 18); k.metal.post(x, z, 0.04, 0, 0.68, 0x4a4540, 8); b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 0.74, true);
      for (const s of [-1, 1]) {
        const C = F.at(u + s * 0.95, 4.3, (-s * Math.PI) / 2);
        const c = (i + (s > 0 ? 1 : 0)) % 2 ? 0xe2b23a : 0x2f8a86;
        box(k.plain, C, -0.24, 0.24, 0.42, 0.48, -0.24, 0.24, c); box(k.plain, C, -0.24, 0.24, 0.48, 0.9, -0.26, -0.2, c);
        for (const [p, q] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) box(k.metal, C, p - 0.02, p + 0.02, 0, 0.42, q - 0.02, q + 0.02, 0x4a4540, false);
        b.seat({ kind: 'chair', x: C.x, y: 0, z: C.z, h: 0.48, yaw: C.yaw, furniture: true, reach: 1.4 });
      }
    }
  }
  // ---- Nicco's: rust-brown steel that slopes down from the door, a wall of it that leans, tall glass
  {
    const { F, l } = at(W.north, 9);
    const { F: G, l: m } = at(W.north, 7);
    const [a, c] = [-l / 2, l / 2];
    windows(w, F, a + 2.4, c, 0.5, 5.4, 0.1, 2);
    box(w.plain, F, a + 2.4, c, 0, 0.5, 0, 0.3, RUST[2], false);
    sloped(w.lit, F, a - 0.4, c + 1.2, [6.9, 5.4], [8.5, 6.9], -0.6, 2.6, RUST[0], WOOD);
    // the leaning end beside the door
    for (const [y0, y1] of [[0, 6.9]]) {
      const [p, q, r, s]: P2[] = [[a + 0.6, 0], [a + 2.6, 0], [a + 1.1, y1], [a - 0.6, y1]];
      for (const v of [2.4, -0.2]) {
        const loop: P3[] = [p, q, r, s].map(([u, y]) => F.p(u, y + y0, v));
        if (v > 0) w.lit.quad(loop[0], loop[1], loop[2], loop[3], RUST[1], 0, 0, 0, 0); else w.lit.quad(loop[1], loop[0], loop[3], loop[2], RUST[1], 0, 0, 0, 0);
      }
      w.lit.quad(F.p(p[0], 0, -0.2), F.p(p[0], 0, 2.4), F.p(s[0], y1, 2.4), F.p(s[0], y1, -0.2), RUST[2], 0, 0, 0, 0);
      w.lit.quad(F.p(q[0], 0, 2.4), F.p(q[0], 0, -0.2), F.p(r[0], y1, -0.2), F.p(r[0], y1, 2.4), RUST[3], 0, 0, 0, 0);
      solid(b, F, a + 0.2, a + 2.5, 0, 2.4, 0, 6);
    }
    box(k.lamp, F, a + 2.8, c, 5.42, 5.5, 0.4, 0.55, WARM, false);
    windows(w, G, -m / 2 + 0.3, m / 2 - 0.3, 0.5, 4.9, 0.1, 1);
    sloped(w.lit, G, -m / 2, m / 2, [5.4, 5], [6.7, 6.3], -0.4, 1.2, RUST[2], WOOD);
    // the house of glass that stands up through its roof, a long blade of the same steel over it with boards beneath
    const X = F.at(-1, -13, 0);
    box(w.plain, X, -8, 9, h, 11.6, -5, 5, DARK, false);
    for (const u of spanned(-8, 9, 2.1)) box(w.plain, X, u - 0.08, u + 0.08, h, 11.6, 5, 5.12, WOOD, false);
    box(k.lamp, X, -7.6, 8.6, 11.3, 11.5, 5.05, 5.2, WARM, false);
    sloped(w.lit, X, -12, 13, [12.5, 11.4], [13.8, 12.6], -7.4, 9.4, RUST[1], WOOD);
    solid(b, X, -8, 9, -5, 5, h, 12);
    // before it: a basin of the same steel, water that falls from a higher one, stone troughs with aloes, the name in the hedge
    const B = F.at(1.6, 7.4, 0);
    const basin: P2[] = ([[-4.6, 1.6], [-2.4, 2.9], [3, 2.2], [3.8, -0.6], [1.6, -2.2], [-3.6, -1.4]] as const).map(([u, v]) => B.g(u, v));
    pool(b, "Nicco's fountain", [basin], { water: 0x6f9aa0, rim: 0x7c4730, y: 0.5 });
    const up: P2[] = ([[-0.6, 0.5], [2, 0.2], [2.4, -1.4], [-0.8, -1.3]] as const).map(([u, v]) => B.g(u, v));
    w.lit.prism(up, 0.4, 2.5, RUST[1], false, 0x3f6a72);
    const [fx, fz] = B.g(0.8, -0.5);
    b.collider(fx - 1.3, fx + 1.3, fz - 0.9, fz + 0.9, 0, 2.5);
    for (let i = 0; i < 8; i++) { const [p, q] = [-0.1 + i * 0.2, 0.1 + i * 0.2]; sheetOf(k.plain, B, [p, 0.52, 0.95], [q, 0.52, 0.94], [q, 2.44, 0.46], [p, 2.44, 0.48], [0x7fb0ba, 0x9cc7cd, 0x8ab9c2, 0xb4d6da][i % 4]); }
    for (const [u, v] of [[-5.2, -1.6], [2.3, 3.5], [-3.6, 4]] as const) { stoneBlock(w.lit, B, u - 0.9, u + 0.9, v - 0.6, v + 0.6, 0, 0.9, SPLIT, { h: 0.9, w: 1.8 }); solid(b, B, u - 0.9, u + 0.9, v - 0.6, v + 0.6, 0, 0.9, true); agave(w.plain, ...B.g(u, v), 1, 0.88); }
    const N = F.at(7.4, 7.4, 0.1);
    box(w.plain, N, -2.6, 2.6, 0, 1.9, -0.35, 0.35, 0x4c6b34, false); box(w.plain, N, -2.6, 2.6, 1.9, 1.94, -0.35, 0.35, 0x5b7d3e, false);
    solid(b, N, -2.6, 2.6, -0.35, 0.35, 0, 1.9, true);
    raised(k, N, words("Nicco's", SCRIPT_FONT, 3.8, 1.05), 0, 1.25, 0.37, 0.08, 0xffd98a, 0xa87a34, k.glow);
    raised(k, N, words('PRIME CUTS & FRESH FISH', PLAIN_FONT, 3.2, 0.2), 0, 0.5, 0.37, 0.05, 0xffd98a, 0xa87a34, k.glow);
  }
  yield "durango Nicco's";
  // ---- Mijo: charcoal over dark glass, gold letters
  {
    const { F, l } = at(W.south, 4);
    windows(w, F, -l / 2 + 0.6, l / 2 - 2.4, 0.4, 5.6, 0.1, 1);
    box(w.plain, F, -l / 2 + 0.6, l / 2 - 2.4, 0, 0.4, 0, 0.3, CHAR, false);
    box(w.plain, F, -l / 2 - 1.2, l / 2 + 0.6, 6.2, 8.6, -0.6, 3, CHAR);
    sheetOf(w.plain, F, [-l / 2 - 1.1, 6.17, 0], [l / 2 + 0.5, 6.17, 0], [l / 2 + 0.5, 6.17, 2.9], [-l / 2 - 1.1, 6.17, 2.9], WOOD);
    for (let y = 6.5; y < 8.5; y += 0.4) box(w.plain, F, -l / 2 - 1.2, l / 2 + 0.6, y, y + 0.05, 3, 3.05, 0x44474c, false);
    box(k.lamp, F, -l / 2, l / 2, 6.1, 6.16, 2.3, 2.45, WARM, false);
    raised(k, F, words('MIJO', NAME_FONT, 4.6, 1.3), 3.2, 7.4, 3.06, 0.2, 0xffc65a, 0x8a5c1e);
    raised(k, F, words('MODERN MEXICAN RESTAURANT', PLAIN_FONT, 5.4, 0.34), -3, 7.3, 3.06, 0.1, 0xffc65a, 0x8a5c1e);
    box(w.lit, F, l / 2 - 2.4, l / 2, 0, 6.2, 0, 0.5, PALE, false);
    for (const u of [-l / 2 - 0.6, 0.6]) { box(w.plain, F, u - 0.16, u + 0.16, 0, 6.2, 2.4, 2.72, CHAR, false); solid(b, F, u - 0.16, u + 0.16, 2.4, 2.72, 0, 6.2, true); }
  }
  // ---- Summer House, on the southeast corner: glass and charcoal to the east, a long wall with boards to the lawn
  {
    const { F, l } = at(W.south, 8);
    windows(w, F, -l / 2 + 1, l / 2 - 1, 0.4, 4.8, 0.1);
    box(w.plain, F, -l / 2 - 2, l / 2 + 0.4, 5.4, 7, -0.4, 4.4, CHAR);
    sheetOf(w.plain, F, [-l / 2 - 1.9, 5.37, 0], [l / 2 + 0.3, 5.37, 0], [l / 2 + 0.3, 5.37, 4.3], [-l / 2 - 1.9, 5.37, 4.3], WOOD);
    box(k.lamp, F, -l / 2, l / 2, 5.3, 5.36, 3.6, 3.75, WARM, false);
    raised(k, F, words('SUMMER HOUSE', NAME_FONT, 8, 0.95), 0, 6.3, 4.42, 0.14, 0xfff2dc, 0x8a7a62);
    for (const u of spanned(-l / 2 - 1.4, l / 2 - 0.2, 7)) { box(w.plain, F, u - 0.16, u + 0.16, 0, 5.4, 3.7, 4.02, CHAR, false); solid(b, F, u - 0.16, u + 0.16, 3.7, 4.02, 0, 5.4, true); }
    const { F: G, l: m } = at(W.south, 9);
    for (const [a, c] of [[-m / 2 + 1.6, -m / 2 + 7], [2.4, 7.4]] as const) { box(w.plain, G, a, c, 0.4, h - 0.6, 0, 0.1, 0x6e4a34, false); for (const u of spanned(a + 0.2, c - 0.2, 0.42)) box(w.plain, G, u - 0.09, u + 0.09, 0.4, h - 0.6, 0.1, 0.24, 0x8a5c3e, false); }
    raised(k, G, words('SUMMER', NAME_FONT, 3, 0.6), m / 2 - 3.6, 4.7, 0.06, 0.12, 0xfff2dc, 0x8a7a62);
    raised(k, G, words('HOUSE', NAME_FONT, 2.5, 0.6), m / 2 - 3.6, 3.9, 0.06, 0.12, 0xfff2dc, 0x8a7a62);
  }
  // ---- the high wall to the lawn: windows under a charcoal shade, a white trellis over a way in that is not used
  {
    const { F, l } = sides(near(W.main, O))[7];
    windows(w, F, -l / 2 + 20, l / 2 - 2, 0.5, 4.4, 0.1, 1);
    box(w.plain, F, -l / 2 + 19, l / 2 - 1, 4.6, 5.3, 0, 2.6, CHAR);
    trellis(w.plain, F, spanned(-l / 2 + 5, -l / 2 + 14.6, 1.2), () => [0, 9], 5, 5.4);
    for (const u of [-l / 2 + 5.4, -l / 2 + 14.2]) { bright(k, ...F.g(u, 8.4), 0.16, 5); const [x, z] = F.g(u, 8.4); b.collider(x - 0.16, x + 0.16, z - 0.16, z + 0.16, 0, 5, true); }
    hangCell(k.art, lobby(k), F, -l / 2 + 9.8, 0.1, 6, 4, 0.06);
    // (planted up: the way in is on the east side)
    box(w.lit, F, -l / 2 + 6.6, -l / 2 + 13, 0, 0.8, 0.7, 1.7, PALE); solid(b, F, -l / 2 + 6.6, -l / 2 + 13, 0.7, 1.7, 0, 0.8, true);
    for (let i = 0; i < 5; i++) agave(w.plain, ...F.g(-l / 2 + 7.4 + i * 1.2, 1.2), 0.7, 0.8);
  }
  yield 'durango restaurants';
}

/** The door at the back of its notch, and the white trellis over the way to it. */
function* door(w: Works): Generator<string> {
  const { b, k } = w;
  const F = new Frame(DOOR.x - O.x, DOOR.z - O.z, Math.PI / 2);
  // travertine round three bays of glass; the doors are the middle one
  hangCell(k.art, k.art.cell(300, 150, (g, x, y, dark) => {
    fill(g, dark ? '#f0b064' : '#54504b', 0, 0, x, y);
    if (dark) for (let i = 0; i < 14; i++) fill(g, ['#fff0cc', '#ff9a4a', '#ffd070', '#d8e08a'][i % 4], ((i + 0.3) / 14) * x, y * (0.28 + ((i * 7) % 5) * 0.06), x * 0.022, y * 0.09);
    fill(g, dark ? '#7a4a24' : '#24201e', 0, y * 0.84, x, y * 0.16);
    for (let i = 0; i <= 6; i++) fill(g, '#5a4634', (x * i) / 6 - 4, 0, 8, y);
    for (const q of [0, 0.2, 0.975]) fill(g, '#5a4634', 0, y * q, x, 8);
    for (let i = 0; i < 6; i++) fill(g, '#d8b878', ((i + (i % 2 ? 0.12 : 0.84)) * x) / 6, y * 0.48, 4, y * 0.24);
  }), F, 0, 0.02, DOOR.half * 2 + 0.5, DOOR.h + 0.1, 0.1);
  hangCell(k.art, lobby(k), F, 0, DOOR.h + 0.12, DOOR.half * 2 + 0.5, 2.3, 0.1);
  for (const s of [-1, 1]) {
    hangCell(k.art, lobby(k), F, s * 6, 0.1, 3.6, 5.4, 0.1);
    box(w.lit, F, s * 3.85 - 0.45, s * 3.85 + 0.45, 0, 5.7, 0, 0.7, PALE, false);
    box(k.lamp, F, s * 3.85 - 0.1, s * 3.85 + 0.1, 2.1, 3, 0.7, 0.82, WARM, false);
  }
  box(w.lit, F, -9.2, 9.2, 5.6, 6.6, 0, 0.6, WHITE);
  // ---- the trellis fills the notch: its front edge leans as the fronts do
  const front = (u: number): number => 24.6 + u * 0.262; // (u to the north; metres from the door)
  const reach = (u: number): P2 | null => {
    const z = DOOR.z - u;
    // the notch's two walls: metres from the door to each of them at this z
    const wallN = (z - 5704.58 - 0.5) / 0.2635;
    const wallS = z < 5723 ? 99 : (z - 5723.34) / 0.268 + 6.3;
    const [a, c] = [z > 5722.8 ? wallS + 0.6 : 0.7, Math.min(front(u), wallN)];
    return c - a > 2 ? [a, c] : null;
  };
  const palm = { u: -4.9, v: 15.6 };
  trellis(w.lit, F, spanned(-13.2, 8, 1.18), reach, 6.9, 7.5, (u, v) => Math.hypot(u - palm.u, v - palm.v) < 1.2);
  // its front beam, and the word on it
  const [p, q] = [F.p(-13.6, 0, front(-13.6)), F.p(2.6, 0, front(2.6))];
  const edge = new Frame((p[0] + q[0]) / 2, (p[2] + q[2]) / 2, Math.PI / 2 - Math.atan(0.262));
  const wide = Math.hypot(q[0] - p[0], q[2] - p[2]) / 2;
  box(w.lit, edge, -wide, wide, 6.75, 7.6, -0.1, 0.2, WHITE);
  const word = 7.4;
  raised(k, edge, words('CASINO', PLAIN_FONT, word, 1.36, 0.012), 0.6, 7.55, 0.24, 0.3, 0xfff4e0, 0xd8cfbe);
  // small lamps in it, posts like mirrors
  for (const u of [-10.6, -6.2, -1.8, 2.6]) for (let v = 3; v < Math.min(front(u) - 1, (DOOR.z - u - 5705.6) / 0.2635); v += 4.2) if (reach(u) && v > reach(u)![0]) box(k.lamp, F, u - 0.14, u + 0.14, 6.76, 6.88, v - 0.14, v + 0.14, WARM);
  for (const [u, v] of [[-9.6, 21.2], [0.9, 23.2], [-7.6, 9.4]] as const) { const [x, z] = F.g(u, v); bright(k, x, z, 0.24, 6.9); b.collider(x - 0.24, x + 0.24, z - 0.24, z + 0.24, 0, 6.9, true); }
  b.light(0xffc890, 9, 26, ...F.p(-1, 5.6, 10), 0);
  // paving of thin grey bricks, two benches, people
  const paved = new Faces();
  const zone = ([[-9828 + 1, 5704.7], [-9801.6, 5711.4], [-9796.6, 5692.9], [-9790.8, 5692], [-9793.6, 5706], [-9794.6, 5726], [-9793.4, 5744], [-9808, 5748.4], [-9803.1, 5728.1], [-9820.9, 5723.4], [-9827, 5723.4]] as const).map(([x, z]): P2 => [x - O.x, z - O.z]);
  paved.flat(zone, LOT_Y, true, 0xffffff, 0.5);
  paved.mesh(b, overLot(b, '#98938b', '#74706a'), false);
  for (const v of [6, 11]) {
    const X = F.at(-7.4, v, Math.PI / 2);
    box(k.plain, X, -1, 1, 0.38, 0.48, -0.3, 0.3, WOOD);
    for (const u of [-0.8, 0.8]) box(k.plain, X, u - 0.12, u + 0.12, 0, 0.38, -0.3, 0.3, CHAR, false);
    solid(b, X, -1, 1, -0.3, 0.3, 0, 0.48);
    b.seat({ kind: 'bench', x: X.x, y: 0, z: X.z, h: 0.48, yaw: X.yaw, furniture: true, reach: 1.5 });
  }
  const who = (u: number, v: number, yaw: number) => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose: 'talk' as const });
  standers(b, 'durango-door', [who(3.4, 14, 1), who(4.2, 15, -2), who(-6.2, 18.6, 0.6)]);
  // a sign at the path, for whoever comes on foot
  const stone = F.at(-15.6, 31.4, 0.2);
  stoneBlock(w.lit, stone, -1.5, 1.5, -0.3, 0.3, 0, 2.3, SPLIT, { h: 0.58, w: 1.5 });
  solid(b, stone, -1.5, 1.5, -0.3, 0.3, 0, 2.3, true);
  hangCell(k.art, k.art.cell(140, 100, (g, x, y, dark) => { fill(g, dark ? '#d8c39a' : '#efe8da', 0, 0, x, y); for (const [i, t] of ['CASINO', 'EAT YOUR HEART OUT', 'STN SPORTS', 'HOTEL: SOUTH SIDE'].entries()) type(g, t, x / 2, y * (0.17 + i * 0.22), x * 0.84, y * 0.13, { font: "bold 100px 'Century Gothic', Arial", color: '#4a3828' }); }), stone, 0, 0.35, 2.4, 1.7, 0.33);
  yield* w.lay({ up: { glow: 0xffd9a6, night: 0.5, y: 0, reach: 12 }, night: 0.3 });
  yield 'durango door';
}

// ---- the hotel's drive

function* drive(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  const Q = W.canopy;
  const F = new Frame(-9912.6 - O.x, 5786.5 - O.z, 0);
  // the wall it is before: travertine, bronze doors behind their curtains
  for (const u of [-7.6, 0, 7.6]) hangCell(k.art, lobby(k), F, u, 0.1, 5.4, 5.4, 0.12);
  for (const u of [-11.6, -3.8, 3.8, 11.6]) box(w.lit, F, u - 1, u + 1, 0, 6.2, 0, 0.9, PALE, false);
  // a white trellis on bright posts, one thick white leg, the dark band set back on top
  const [u0, u1] = [-11.4, 11.2];
  trellis(w.lit, F, spanned(u0, u1, 1.4), () => [0.9, 29.4], Q.y, Q.y + Q.thick);
  for (const [a, c, p, q] of [[u0 - 0.2, u1 + 0.2, 29.3, 29.7], [u0 - 0.3, u0 + 0.1, 0.9, 29.7], [u1 - 0.1, u1 + 0.3, 0.9, 29.7]] as const) box(w.lit, F, a, c, Q.y - 0.15, Q.y + Q.thick + 0.15, p, q, WHITE);
  box(w.plain, F, u0 + 2.4, u1 - 2.4, Q.y + Q.thick, Q.y + Q.thick + Q.band, 1, 26, 0x262b36, false);
  box(w.lit, F, u0 - 0.3, u0 + 0.7, 0, Q.y, 25.4, 29.7, WHITE, false);
  solid(b, F, u0 - 0.3, u0 + 0.7, 25.4, 29.7, 0, Q.y, true);
  for (const [u, v] of [[u1 - 1, 28], [u1 - 1, 9], [u0 + 1.4, 9], [-0.2, 28]] as const) {
    const [x, z] = F.g(u, v);
    if (blocked(x + O.x, z + O.z, 0.6)) continue;
    bright(k, x, z, 0.32, Q.y);
    b.collider(x - 0.32, x + 0.32, z - 0.32, z + 0.32, 0, Q.y, true);
  }
  for (const u of [-7, 0, 7]) for (let v = 4; v < 28; v += 5) box(k.lamp, F, u - 0.16, u + 0.16, Q.y - 0.12, Q.y, v - 0.16, v + 0.16, WARM);
  b.light(0xffc890, 11, 32, ...F.p(0, 5.2, 14), 0);
  const paved = new Faces();
  paved.flat(([[-9948, 5787.2], [-9884, 5787.2], [-9884, 5799], [-9888, 5799.4], [-9900.4, 5800.6], [-9925.6, 5800.6], [-9934, 5802.6], [-9939, 5806.6], [-9948, 5806.6]] as const).map(([x, z]): P2 => [x - O.x, z - O.z]), LOT_Y, true, 0xffffff, 0.45);
  paved.mesh(b, overLot(b, '#a8a196', '#8b857b'), false);
  // a bell stand, a trolley, and where the casino's door is
  box(k.plain, F, 5.4, 7.2, 0, 1.1, 2.4, 3, WOOD); box(k.plain, F, 5.3, 7.3, 1.1, 1.17, 2.3, 3.1, PALE); solid(b, F, 5.3, 7.3, 2.3, 3.1, 0, 1.17, true);
  const [gx, gz] = [-5.4, 3.4];
  box(k.plain, F, gx - 0.75, gx + 0.75, 0.2, 0.28, gz - 0.35, gz + 0.35, 0x2f5a4c);
  for (const a of [-0.7, 0.7]) k.metal.bar(F.p(gx + a, 0.2, gz), F.p(gx + a, 1.75, gz), 0.05, 0xd8b060);
  k.metal.bar(F.p(gx - 0.7, 1.75, gz), F.p(gx + 0.7, 1.75, gz), 0.05, 0xd8b060);
  for (const [a, h, c] of [[-0.35, 0.75, 0x7a4730], [0.3, 0.55, 0x34455a]] as const) box(k.plain, F, gx + a - 0.26, gx + a + 0.26, 0.28, 0.28 + h, gz - 0.18, gz + 0.18, c);
  solid(b, F, gx - 0.8, gx + 0.8, gz - 0.4, gz + 0.4, 0, 1, true);
  const post = k.art.cell(170, 100, (g, x, y, dark) => { fill(g, dark ? '#d8c39a' : '#efe8da', 0, 0, x, y); type(g, 'CASINO DOORS', x / 2, y * 0.32, x * 0.86, y * 0.24, { font: 'bold 100px Optima, Candara, Georgia, serif', color: '#3a2a20' }); type(g, 'EAST SIDE, BETWEEN', x / 2, y * 0.58, x * 0.8, y * 0.14, { color: '#5a4636' }); type(g, "NICCO'S AND MIJO", x / 2, y * 0.78, x * 0.8, y * 0.14, { color: '#5a4636' }); });
  const S = F.at(15.6, 6, 0);
  stoneBlock(w.lit, S, -1.6, 1.6, -0.3, 0.3, 0, 2.4, SPLIT, { h: 0.6, w: 1.6 });
  solid(b, S, -1.6, 1.6, -0.3, 0.3, 0, 2.4, true);
  hangCell(k.art, post, S, 0, 0.5, 2.7, 1.6, 0.33);
  const who = (u: number, v: number, yaw: number) => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose: 'talk' as const });
  standers(b, 'durango-drive', [who(6.2, 1.9, 0), who(3.8, 4, 0.8), who(-4.2, 3, -0.6)]);
  yield* w.lay({ up: { glow: 0xffd9a6, night: 0.5, y: 0, reach: 12 }, night: 0.3 });
  yield 'durango drive';
}

// ---- the road signs

function* signs(w: Works): Generator<string> {
  const { b, k } = w;
  for (const [i, { x, z, out, s }] of W.signs.entries()) {
    const F = new Frame(x - O.x, z - O.z, yawOf(out));
    const [a, d] = [9.6 * s, 1.35 * s];
    const y = (v: number): number => v * s;
    // the tall slab at one end, bent over the top into the head; the screen under it; a leg of pierced blocks under the screen
    box(w.lit, F, 5 * s, a, 0, y(38), -d, d, PALE, false);
    box(w.lit, F, -a, 5 * s, y(29.4), y(38), -d, d, PALE);
    box(w.lit, F, -a - 0.1, a + 0.1, y(38), y(38) + 0.25, -d - 0.1, d + 0.1, WHITE);
    box(w.plain, F, -8.9 * s, 4.9 * s, y(9.6), y(29.2), -d * 0.7, d * 0.7, DARK, false);
    box(w.plain, F, -8.6 * s, -1.6 * s, 0, y(9.6), -d * 0.75, d * 0.75, WHITE, false);
    box(w.plain, F, -9 * s, 5 * s, y(9.3), y(9.7), -d * 0.8, d * 0.8, CHAR);
    solid(b, F, 5 * s, a, -d, d, 0, y(38));
    solid(b, F, -8.6 * s, -1.6 * s, -d * 0.75, d * 0.75, 0, y(9.6));
    solid(b, F, -a, 5 * s, -d, d, y(9.3), y(38));
    const screen = k.art.cell(300, 420, (g, w2, h2, dark) => {
      const c = i ? ['#c65a34', '#ffe9c8', '#ffd070'] : ['#1f6a3c', '#f3efd8', '#cfe48a'];
      fill(g, c[0], 0, 0, w2, h2);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.save(); g.translate(w2 * 0.12, h2 * 0.42); agaveMark(g, w2 * 0.76, h2 * 0.52); g.restore();
      const line = (t: string, at: number, size: number, col: string, font = 'bold 100px Optima, Candara, Georgia, serif'): void => type(g, t, w2 / 2, h2 * at, w2 * 0.86, h2 * size, { font, color: col });
      if (i) { line('SUNDAY', 0.14, 0.09, c[1]); line('TACOS', 0.32, 0.17, c[2]); line('& TOE BEANS', 0.48, 0.09, c[1]); line('MIJO PATIO', 0.74, 0.07, c[1]); line('CATS EAT FREE', 0.86, 0.08, c[2]); }
      else { line('EAT YOUR', 0.13, 0.09, c[1]); line('HEART OUT', 0.27, 0.13, c[2]); line('ELEVEN KITCHENS', 0.42, 0.06, c[1]); line('ONE VERY', 0.57, 0.07, c[1]); line('SMALL CAT', 0.69, 0.1, c[2]); line('OPEN LATE', 0.88, 0.07, c[1]); }
      fill(g, dark ? '#0d0f0c' : '#1c1d1a', 0, 0, w2, 4); fill(g, dark ? '#0d0f0c' : '#1c1d1a', 0, h2 - 4, w2, 4);
    });
    for (const q of [0, 2]) {
      const X = F.turn(0, 0, q);
      const m = q ? -1 : 1;
      hangCell(k.art, screen, X, m * -2 * s, y(9.9), 13.4 * s, y(19.1), d * 0.7 + 0.03);
      const [p, r] = q ? [1.6 * s, 8.6 * s] : [-8.6 * s, -1.6 * s];
      blockWall(k, X, p, r, 0.3, y(9.3), d * 0.75 + 0.03);
      raised(k, X, mark(2.6 * s), 0, y(36), d, 0.2, 0x3f2f22, 0x5a4636, k.plain);
      raised(k, X, words('DURANGO', NAME_FONT, 15.6 * s, 2.7 * s), 0, y(32.9), d, 0.28, 0x3f2f22, 0x5a4636, k.plain);
      raised(k, X, words('CASINO & RESORT', PLAIN_FONT, 9.6 * s, 0.85 * s), 0, y(30.6), d, 0.16, 0x3f2f22, 0x5a4636, k.plain);
      box(k.lamp, X, -a + 0.4, a - 0.4, y(29.4) - 0.14, y(29.4) - 0.04, d - 0.4, d - 0.2, WARM, false);
      // lamps in the ground
      for (const u of [-a + 1, a - 1]) box(k.lamp, X, u - 0.3, u + 0.3, 0.05, 0.3, d + 1.6, d + 2, WARM);
    }
    yield 'durango sign';
  }
  yield* w.lay({ up: { glow: 0xffdcae, night: 0.6, y: 0, reach: 60 }, night: 0.3 });
}

// ---- what grows here, and the pool

/** Thick blue leaves round a heart, `s` wide, on ground or in a trough `y` high. */
function agave(f: Faces, x: number, z: number, s: number, y = 0.02): void {
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const [out, up] = [s * (0.5 + (i % 3) * 0.2), s * (0.95 - (i % 3) * 0.28)];
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const w = s * 0.13;
    f.tri([x - dz * w, y, z + dx * w], [x + dz * w, y, z - dx * w], [x + dx * out, y + up, z + dz * out], 0x86a692);
    f.tri([x + dz * w, y, z - dx * w], [x - dz * w, y, z + dx * w], [x + dx * out, y + up, z + dz * out], 0x6f8f7e);
  }
}
/** A saguaro with two arms, `h` high. */
function saguaro(b: DistrictBuilder, f: Faces, x: number, z: number, h: number, seed: number): void {
  const [c, d] = [0x5c7a4a, 0x6b8a54];
  f.post(x, z, 0.24, 0, h, c, 9, 0.17);
  const a = seed * 1.9;
  for (const [s, y, r] of [[1, h * 0.42, h * 0.34], [-1, h * 0.55, h * 0.24]] as const) {
    const [dx, dz] = [Math.cos(a) * s, Math.sin(a) * s];
    f.bar([x, y, z], [x + dx * 0.62, y + 0.1, z + dz * 0.62], 0.26, d);
    f.post(x + dx * 0.62, z + dz * 0.62, 0.15, y, y + r, d, 8, 0.11);
  }
  b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, h, true);
}

function* grounds(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  for (const d of W.drives) driveway(b, near(d.line, O), d.wide);
  // ---- beds of gravel along the drives and before the fronts
  const beds: (readonly P2[])[] = W.strips.map(([x0, x1, z0, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const);
  const front: readonly P2[][] = [
    [[-9795.4, 5631.4], [-9785, 5631.4], [-9783.4, 5661], [-9787.6, 5682], [-9791.6, 5692], [-9796.4, 5692], [-9802, 5690.6], [-9799.4, 5678.8], [-9793.8, 5679.8], [-9790, 5662.8], [-9786.6, 5661.4]],
    [[-9793.6, 5744.6], [-9790.4, 5768], [-9787, 5790], [-9800, 5790], [-9806.6, 5779], [-9806.4, 5755.8], [-9812, 5749.6]],
    [[-9930, 5611], [-9925.4, 5611], [-9925.4, 5625], [-9905, 5625], [-9890.4, 5639], [-9840, 5639.8], [-9840, 5633.6], [-9812, 5633.6], [-9797, 5629.6], [-9797, 5611]],
    [[-9772.4, 5528], [-9754, 5528], [-9754, 5552], [-9772.4, 5552]],
    [[-9656, 5732.6], [-9636, 5732.6], [-9636, 5741.4], [-9656, 5741.4]],
    // between the lawn and the house; round the yard with the pool
    [[-9883.3, 5778.6], [-9812, 5778.7], [-9807.2, 5779.4], [-9801, 5790.8], [-9883.6, 5788.5]],
    [[-10042, 5790], [-9969, 5790], [-9969, 5798.6], [-10042, 5798.6]],
    [[-10042, 5798.6], [-10038, 5798.6], [-10038, 5852.4], [-10042, 5852.4]],
    [[-9974, 5798.6], [-9969, 5798.6], [-9969, 5852.4], [-9974, 5852.4]],
    [[-10042, 5852.4], [-9969, 5852.4], [-9969, 5853.4], [-10042, 5853.4]],
    [[-10042, 5853.4], [-10022, 5853.4], [-10022, 5877.6], [-10042, 5877.6]],
    [[-9986, 5853.4], [-9969, 5853.4], [-9969, 5877.6], [-9986, 5877.6]],
    [[-10042, 5877.6], [-9969, 5877.6], [-9969, 5882], [-10042, 5882]],
  ];
  gravel(b, [...beds, ...front], O);
  const { x: ix, z: iz, a: ia, c: ic } = W.island;
  const oval = Array.from({ length: 28 }, (_, i): P2 => [ix + Math.cos((i / 28) * Math.PI * 2) * ia, iz + Math.sin((i / 28) * Math.PI * 2) * ic]);
  gravel(b, oval, O);
  // ---- the lawn on the south side, a path through it, lamps at one's knee along it
  const green = new Faces();
  green.flat(([[-9884, 5788.6], [-9801, 5791], [-9792, 5800], [-9792, 5822], [-9884, 5822]] as const).map(([x, z]): P2 => [x - O.x, z - O.z]), LOT_Y, true, 0xffffff, 0.8);
  green.mesh(b, overLot(b, '#6c8747', '#667f44'), false);
  const path: P2[] = [[-9791, 5795], [-9808, 5800], [-9828, 5799], [-9846, 5795.6], [-9862, 5797.6], [-9884, 5800.6]];
  deck(b, [...path.map(([x, z]): P2 => [x - O.x, z - 1.5 - O.z]), ...[...path].reverse().map(([x, z]): P2 => [x - O.x, z + 1.5 - O.z])], 0.02, '#c9bfae', '#b3a998', 1.6);
  // from the path to the trellis
  deck(b, ([[-9876, 5779], [-9871, 5779], [-9871, 5796.6], [-9876, 5797.4]] as const).map(([x, z]): P2 => [x - O.x, z - O.z]), 0.02, '#c9bfae', '#b3a998', 1.6);
  for (let i = 0; i < path.length - 1; i++) { const [p, q] = [path[i], path[i + 1]]; pathLight(b, k, (p[0] + q[0]) / 2 - O.x, (p[1] + q[1]) / 2 + 2.1 - O.z, 0.9, 0x2c2a29); }
  // ---- cactus and agave in the beds
  const free = (x: number, z: number, r: number): boolean => !blocked(x, z, r);
  for (const [i, [x, z, h]] of ([[-9791.6, 5636.6, 3.4], [-9788.6, 5645, 2.7], [-9786.4, 5653, 3.9], [-9793.6, 5686, 2.6], [-9797.4, 5760, 3.2], [-9796, 5774, 4], [-9803, 5786.6, 2.8], [-9831, 5782.4, 3.6], [-9838, 5781.4, 2.7], [-9826, 5781.6, 4.2], [-9904, 5822.6, 3], [-9927, 5826, 3.6], [-9930, 5838, 2.8], [-9860, 5636, 3.4], [-9846, 5630, 2.8]] as const).entries()) if (free(x, z, 0.5)) saguaro(b, w.plain, x - O.x, z - O.z, h, i);
  for (let i = 0; i < 64; i++) {
    const [x, z] = i < 22 ? [-9764 + i * 5.6, 5757.6 + (i % 3) * 1.6] : i < 34 ? [-9792 + ((i * 5) % 7), 5634 + (i - 22) * 2.2] : i < 46 ? [-9798 + ((i * 3) % 7), 5757 + (i - 34) * 2.6] : [-9917 + Math.cos(i * 2.4) * (4 + (i % 5) * 2.4), 5834 + Math.sin(i * 2.4) * (4 + (i % 5) * 2.4)];
    if (free(x, z, 0.4)) agave(w.plain, x - O.x, z - O.z, 0.55 + (i % 4) * 0.13);
  }
  yield 'durango beds';
  yield* yard(w);
  // ---- what is planted
  const rows: number[] = [];
  const palm = (x: number, z: number, h: number, kind = DATE): void => { if (!W.signs.some((s) => Math.hypot(s.x - x, s.z - z) < 12)) rows.push(kind, x, z, h); };
  for (let i = 0; i < 6; i++) palm(-9760 + i * 22, 5759.2, 8 + (i % 3) * 0.5);
  for (let i = 0; i < 6; i++) { palm(-9760 + i * 20, 5744.7, 10 + (i % 3) * 0.7, FAN); palm(-9760 + i * 21, 5773.8, 10 + ((i + 1) % 3) * 0.7, FAN); }
  for (let i = 0; i < 6; i++) { palm(-9758 + i * 21, 5639.9, 9.6 + (i % 3) * 0.6, FAN); palm(-9750 + i * 21, 5654.3, 9.6 + ((i + 1) % 3) * 0.6, FAN); }
  for (const [x, z] of [[-9767, 5666], [-9771, 5688], [-9775, 5708], [-9775.4, 5729]] as const) palm(x, z, 8.4);
  // the one that grows through the trellis, those before the fronts, round the loop, along the north walk
  palm(DOOR.x + 15.6, DOOR.z + 4.9, 10.4);
  for (const [x, z, h] of [[-9786.4, 5640, 8], [-9791, 5688, 7.4], [-9797.6, 5749, 8.2], [-9794, 5757.6, 8.8], [-9791, 5780, 8.4], [-9811, 5784, 8.2], [-9845, 5783, 8.6], [-9856, 5786, 8], [-9886, 5793, 8.2]] as const) palm(x, z, h);
  for (let i = 0; i < 6; i++) palm(-9917.6 + Math.cos(i * 1.05) * 12.4, 5834.4 + Math.sin(i * 1.05) * 12.8, 8.4);
  for (let i = 0; i < 4; i++) palm(-9910 + i * 29, 5614, 8.6);
  for (const [x, z] of [[-9911, 5828], [-9922, 5838], [-9914, 5840], [-9789, 5650], [-9800, 5768], [-9796, 5786], [-9820, 5620], [-9852, 5622], [-9886, 5622], [-9866, 5808], [-9836, 5811], [-9806, 5812]] as const) rows.push(LEAF, x, z, 4.4 + (Math.abs(x) % 3) * 0.4);
  for (let i = 0; i < 26; i++) rows.push(SHRUB, -9764 + (i % 13) * 9.6, i < 13 ? 5757 : 5761.4, 0.6);
  for (let i = 0; i < 10; i++) { rows.push(SHRUB, -9786.8 - (i % 2), 5634 + i * 2.7, 0.65); rows.push(SHRUB, -9801 + (i % 3), 5757 + i * 2.3, 0.65); }
  for (let i = 0; i < 12; i++) rows.push(SHRUB, -9809 - i * 2.2, 5780.4 + (i % 2) * 0.7, 0.6);
  // green before the two restaurants, along the house by the lawn, round the yard
  for (const [x, z] of [[-9796.4, 5748.6], [-9798.8, 5753.4], [-9792.6, 5752], [-9789.6, 5773], [-9793, 5684.6], [-9789.8, 5670], [-9787.2, 5658.6], [-9820, 5786.6], [-9850, 5782], [-9874, 5785.4], [-9976, 5794.4], [-9998, 5793.6], [-10020, 5794.4], [-10030, 5864], [-9977, 5868]] as const) rows.push(LEAF, x, z, 3.6 + (Math.abs(x) % 3) * 0.5);
  for (let i = 0; i < 34; i++) rows.push(SHRUB, -9806 - i * 2.25, 5782.6 + ((i * 7) % 5) * 1.1, 0.55 + (i % 3) * 0.1);
  for (let i = 0; i < 22; i++) { rows.push(SHRUB, -10040 + i * 3.2, 5792 + (i % 3) * 2, 0.6); rows.push(SHRUB, i % 2 ? -10026 - (i % 4) * 3 : -9972 - (i % 5) * 2.4, 5855 + i * 1.1, 0.6); }
  for (let i = 0; i < 16; i++) rows.push(SHRUB, -9792.4 - ((i * 3) % 5), 5746.4 + i * 1.5, 0.6);
  for (let i = 0; i < 11; i++) rows.push(HEDGE, -9970.4, 5800 + i * 4.8, Math.PI / 2);
  for (let i = 0; i < 10; i++) rows.push(HEDGE, -10040, 5800 + i * 5.2, Math.PI / 2);
  // round the pool
  const Y = W.yard;
  for (let i = 0; i < 4; i++) { palm(-10012.4, 5807 + i * 12.4, 8.2 + (i % 2) * 0.6); palm(-9986.6, 5804 + i * 11, 8.2 + ((i + 1) % 2) * 0.6); if (i % 2) palm(-10026, 5808 + i * 12.6, 7.6); }
  for (const x of [-10020, -10006, -9992]) palm(x, 5880.4, 8);
  for (const z of [5859, 5873]) { palm(-10024.4, z, 7.8); palm(-9983.6, z, 7.8); }
  yield* plant(b, rows.flatMap((_, i) => (i % 4 ? [] : inside(rows[i + 1], rows[i + 2], Y.pool) ? [] : rows.slice(i, i + 4))), O, blocked);
  yield 'durango grounds';
}

/** The Bel-Aire Backyard: the pool with its shallow ledge, two white pavilions, cabanas in rows, a lawn. */
function* yard(w: Works): Generator<string> {
  const { b, k } = w;
  const Y = W.yard;
  deck(b, near(Y.deck, O), 0.03, '#d6c4a8', '#c2b093', 2, UNDER_WATER);
  const lawn = new Faces();
  lawn.flat(near(Y.lawn, O), LOT_Y, true, 0xffffff, 0.8);
  lawn.mesh(b, overLot(b, '#668547', '#5f7c42'), false);
  pool(b, 'Bel-Aire Backyard pool', [near(Y.pool, O), near(Y.spa, O)], { rim: 0xe8dfcd });
  // the fountain in its middle: a white block, water over it
  const [cx, cz] = [-10000.8 - O.x, 5829 - O.z];
  w.plain.box(cx - 2.4, 0.3, cz, 2.6, 0.5, 6, 0, WHITE);
  k.plain.post(cx - 2.4, cz, 0.3, 0.5, 2.1, 0xe8f4f4, 8, 0.07);
  b.collider(cx - 3.7, cx - 1.1, cz - 3, cz + 3, 0, 0.55, true);
  /** A white pavilion: four posts, a slab, boards under it. */
  const roof = (F: Frame, a: number, c: number, y: number): void => {
    for (const u of [-a + 0.3, a - 0.3]) for (const v of [-c + 0.3, c - 0.3]) { box(w.lit, F, u - 0.24, u + 0.24, 0, y, v - 0.24, v + 0.24, WHITE, false); solid(b, F, u - 0.24, u + 0.24, v - 0.24, v + 0.24, 0, y, true); }
    box(w.lit, F, -a, a, y, y + 0.6, -c, c, WHITE);
    sheetOf(w.plain, F, [-a + 0.3, y - 0.02, -c + 0.3], [a - 0.3, y - 0.02, -c + 0.3], [a - 0.3, y - 0.02, c - 0.3], [-a + 0.3, y - 0.02, c - 0.3], WOOD);
    for (const u of [-a / 2, a / 2]) box(k.lamp, F, u - 0.14, u + 0.14, y - 0.1, y - 0.03, -0.14, 0.14, WARM);
  };
  // ---- the bar: it looks at the water, north
  const G = new Frame(Y.bar.x - O.x, Y.bar.z - O.z, Math.PI);
  const [a, c] = [Y.bar.w / 2, Y.bar.d / 2];
  roof(G, a, c, 3.3);
  box(w.lit, G, -a + 0.6, a - 0.6, 0, 3.3, -c + 0.5, -c + 1.1, PALE, false);
  for (let u = -a + 1; u < a - 0.9; u += 0.34) box(k.plain, G, u, u + 0.2, 0.12, 3.16, -c + 0.42, -c + 0.5, WOOD, false);
  solid(b, G, -a + 0.6, a - 0.6, -c + 0.5, -c + 1.1, 0, 3.3, true);
  hangCell(k.art, k.art.cell(300, 90, (q, x, y, dark) => {
    fill(q, dark ? '#e8b868' : '#8a6a44', 0, 0, x, y);
    for (let i = 0; i < 46; i++) fill(q, ['#c8502a', '#2f8a86', '#d8d0c0', '#e2b23a', '#5a8a4a'][(i * 7) % 5], 6 + (i % 23) * 12.6, 12 + Math.floor(i / 23) * 28, 6, 18);
    for (const s of [31, 59]) fill(q, '#5a3c20', 0, s, x, 4);
    fill(q, '#3a2818', 0, y * 0.8, x, y * 0.2);
  }), G, 0, 1.1, Y.bar.w - 1.8, 1.9, -c + 1.14);
  box(w.plain, G, -a + 1.2, a - 1.2, 0, 1.06, c - 2.9, c - 2.5, 0x2f8a86, false);
  box(k.plain, G, -a + 1, a - 1, 1.06, 1.14, c - 3, c - 2.1, 0xf2ede2);
  solid(b, G, -a + 1, a - 1, c - 3, c - 2.1, 0, 1.14, true);
  for (let i = 0; i < 5; i++) {
    const [x, z] = G.g(-a + 1.8 + i * ((Y.bar.w - 3.6) / 4), c - 1.5);
    k.metal.post(x, z, 0.05, 0, 0.72, 0x8a6a40, 6);
    k.plain.post(x, z, 0.21, 0.72, 0.8, 0xe8dcc4, 12);
    b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: G.yaw + Math.PI, furniture: true, reach: 1.4 });
  }
  raised(k, G, words('BEL-AIRE BACKYARD', NAME_FONT, 6.4, 0.44), 0, 3.6, c + 0.02, 0.1, 0xfff0d4, 0x8a7a62);
  standers(b, 'durango-pool-bar', [{ x: G.g(-1.4, c - 3.8)[0], y: 0, z: G.g(-1.4, c - 3.8)[1], yaw: G.yaw, pose: 'talk' }]);
  const [s0, s1] = [G.g(-a + 1.4, c - 0.9), G.g(a - 1.4, c - 0.9)];
  b.shopSpots.push({ kind: 'bar', catalog: 'dur-pool', position: b.toWorld(s0[0], 0, s0[1]), end: b.toWorld(s1[0], 0, s1[1]), radius: 1.8, label: 'Bel-Aire Backyard (Durango)', hint: 'a frozen thing, fish tacos, a towel' });
  // ---- the other pavilion: big couches in its shade
  const Hq = new Frame(Y.hut.x - O.x, Y.hut.z - O.z, 0);
  roof(Hq, Y.hut.w / 2, Y.hut.d / 2, 3.3);
  const bed = (F: Frame): void => {
    box(w.plain, F, -1.2, 1.2, 0.08, 0.42, -0.8, 0.8, 0xf0e8d8); box(w.plain, F, -1.2, 1.2, 0.42, 0.86, -0.86, -0.6, 0x9cc4ba);
    b.collider(F.x - 0.8, F.x + 0.8, F.z - 0.8, F.z + 0.8, 0, 0.42, true);
    b.seat({ kind: 'lounger', x: F.g(0, 0.1)[0], y: 0, z: F.g(0, 0.1)[1], h: 0.42, yaw: F.yaw, furniture: true, reach: 1.7 });
  };
  for (const u of [-2.4, 1.2]) bed(Hq.at(u, -1.6, 0));
  // ---- cabanas: white frames, half drawn cloth
  const cabana = (x: number, z: number, yaw: number): void => {
    const C = new Frame(x - O.x, z - O.z, yaw);
    for (const [p, q] of [[-1.8, -1.6], [1.8, -1.6], [-1.8, 1.6], [1.8, 1.6]] as const) { const [px, pz] = C.g(p, q); box(w.plain, C, p - 0.08, p + 0.08, 0, 2.7, q - 0.08, q + 0.08, WHITE, false); box(w.plain, C, p - Math.sign(p) * 0.42 - 0.3, p - Math.sign(p) * 0.42 + 0.3, 0.1, 2.6, q - 0.05, q + 0.05, 0xf4efe2, false); b.collider(px - 0.12, px + 0.12, pz - 0.12, pz + 0.12, 0, 2.7, true); }
    box(w.plain, C, -2, 2, 2.7, 2.96, -1.8, 1.8, WHITE);
    box(w.plain, C, -1.8, 1.8, 0.1, 2.65, -1.62, -1.57, 0xe6ddca);
    bed(C.at(0, -0.6, 0));
  };
  for (let i = 0; i < 6; i++) cabana(-9979.6, 5804 + i * 8.2, -Math.PI / 2);
  for (const x of [-10033, -10028, -10021.4]) cabana(x, 5801.8, 0);
  for (let i = 0; i < 5; i++) cabana(-10034.6, 5812 + i * 8.4, Math.PI / 2);
  // ---- loungers along the water
  const beds: [number, number, number, boolean?][] = [];
  for (let i = 0; i < 6; i++) { beds.push([-9989.4 - O.x, 5809 + i * 5 - O.z, -Math.PI / 2, i % 2 === 0]); beds.push([-10012.2 - O.x, 5818 + i * 5.2 - O.z, Math.PI / 2, i % 2 === 1]); }
  for (const x of [-10018, -10011, -10004]) beds.push([x - O.x, 5856.6 - O.z, Math.PI, true]);
  loungers(w, beds, 0xf0e8d8, 0xa9cdc4);
  sitters(b, (s) => s.kind === 'lounger' || s.kind === 'stool', (i) => i % 7 === 1);
  yield* w.lay({ up: { glow: 0xffd29a, night: 0.4, y: 0, reach: 6 }, night: 0.26 });
  yield 'durango pool';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* tower(w);
  yield* garage(w);
  yield* casino(w);
  yield* drive(w, blocked);
  yield* signs(w);
  yield* grounds(w, blocked);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 245000, geometryMB: 11, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
