// Red Rock at the foot of the mountains, after photographs: the long bowed hotel, floor over floor of brown glass between white ledges that are lines of light after dark, the
// tall block of cream stone with the name at its north end, a shaft of the same stone in the long front, plates of white roof laid in zigzag; the low casino in cream with
// posts of red sandstone; the white canopies with CASINO standing on them; the round house over the pool, and the pool among its date palms.
// Numbers: redRockPlan.ts; its rooms: realMap/redRockFacts.ts.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/redRockFacts.ts';
import '../../world/redRockCatalogs';
import { BLOCK_FONT, words } from '../../districts/boneyardKit.ts';
import { raised } from '../../districts/civicKit.ts';
import { Frame, box, hangCell, sheetOf, solid } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { belt } from '../../districts/heroNorthKit.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import { PAVED_Y, forecourt } from '../../districts/hallKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';
import { BED, DATE, HEDGE, LEAF, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { curtain, shine } from '../../districts/towerGlass.ts';
import type { Panes } from '../../districts/towerGlass.ts';
import { RED_ROCK as W } from './redRockPlan.ts';
import { Walk, Works, ashlar, deck, inside, loungers, near, once, plantRoom, pool, sides, smooth, stoneBlock, yawOf } from './valleyKit.ts';
import type { Blocked, Uplight } from './valleyKit.ts';

const O = W.origin;
const U = W.up;
const [CREAM, SAND, WHITE, SHADE, STEEL, WOOD, DARK] = [0xe2d3ae, 0xcfbd92, 0xefeadd, 0xb9ab8c, 0x3f3b38, 0x9a5c2e, 0x2a2522];
const SPLIT = [0xd9c79c, 0xcebb8e, 0xe0d1aa, 0xc7b484, 0xd5c394];
const RED = [0x98553c, 0x884834, 0xa86149, 0x9e5941, 0x7c4331, 0x915039];
const GREY = [0x9a9486, 0x857f73, 0xaaa394, 0x77716a, 0xb4ac9b];
const [WARM, LEDGE] = [0xffe2ae, 0xffdf9c];
const ROUND_FONT = "bold #px 'Century Gothic', 'Futura', 'Avenir Next', 'Trebuchet MS', Arial, sans-serif";
const THIN_FONT = "#px 'Century Gothic', 'Futura', 'Avenir Next', 'Trebuchet MS', Arial, sans-serif";

// ---- the hotel

const FLOORS = Array.from({ length: U.floors + 1 }, (_, i) => U.foot + i * U.floor);
const CROWN = FLOORS[U.floors];

// brown glass with the evening in it: a pane is 1.5 m wide and a floor high
const day: Panes = {
  cols: 8, rows: 8, w: 256, h: 256,
  paint(g, pw, ph) {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const c = ((i * 7 + j * 5 + ((i * j) & 3)) % 5) * 5;
      fill(g, `rgb(${74 + c},${54 + c},${52 + c})`, i * pw, j * ph, pw, ph);
      if ((i * 3 + j * 5) % 11 === 0) fill(g, 'rgba(214,180,150,0.22)', i * pw, j * ph, pw, ph * 0.7);
      fill(g, '#2e2422', i * pw, j * ph, 1.5, ph);
      fill(g, '#3a2c28', i * pw, j * ph + ph * 0.86, pw, ph * 0.14);
    }
  },
};
const surface: Panes = {
  cols: 8, rows: 8, w: 128, h: 128,
  paint(g, pw, ph) {
    fill(g, shine(0.16, 1), 0, 0, 128, 128);
    for (let i = 0; i < 8; i++) { fill(g, shine(0.8, 0.2), i * pw - 0.6, 0, 1.2, 128); fill(g, shine(0.7, 0.3), 0, i * ph + ph * 0.86, 128, ph * 0.14); }
  },
};
const night = (b: DistrictBuilder): Panes => ({
  cols: 16, rows: 16, w: 512, h: 512,
  paint(g, pw, ph) {
    fill(g, '#000', 0, 0, 512, 512);
    // rooms are three panes wide
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i += 2) {
      const r = b.rand();
      if (r > 0.2) continue;
      g.globalAlpha = 0.35 + r * 2.6;
      fill(g, ['#ffb870', '#ffd09a', '#ffa860', '#f4dcbc'][Math.floor(r * 397) % 4], i * pw + 2, j * ph + 3, pw * (r < 0.1 ? 2 : 1) - 4, ph * 0.76);
      g.globalAlpha = 1;
    }
  },
});

/** A palm on the terrace under the roof, small and made by hand: nothing up there is in the ground. */
function roofPalm(f: Faces, x: number, z: number, y: number, h: number, seed: number): void {
  f.post(x, z, 0.16, y, y + h, 0x8a7150, 6, 0.11);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + seed;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (r: number, d: number, w: number): P3 => [x + c * r - s * w, y + h + d, z + s * r + c * w];
    const col = [0x4c7a3a, 0x5b8a42, 0x3f6a32][i % 3];
    for (const [r0, d0, r1, d1, w0, w1] of [[0, 0, 1.1, 0.42, 0.1, 0.34], [1.1, 0.42, 2.2, -0.5, 0.34, 0.05]] as const) {
      f.quad(at(r0, d0, -w0), at(r1, d1, -w1), at(r1, d1, w1), at(r0, d0, w0), col);
      f.quad(at(r0, d0, w0), at(r1, d1, w1), at(r1, d1, -w1), at(r0, d0, -w0), col);
    }
  }
}

function name(k: Kit, F: Frame, u: number, y: number, w: number): void {
  const h = w * 0.27;
  raised(k, F, words('red rock', ROUND_FONT, w, h), u, y, 0.08, 0.3, 0xfff6ea, 0x7e2f20);
  raised(k, F, words('CASINO', ROUND_FONT, w * 0.52, h * 0.42), u, y - h * 0.86, 0.08, 0.25, 0xfff6ea, 0x7e2f20);
  for (const s of [-1, 1]) box(k.lamp, F, u + s * w * 0.31 - 0.12, u + s * w * 0.31 + 0.12, y - h * 0.86 - 0.12, y - h * 0.86 + 0.12, 0.08, 0.3, 0xfff6ea, false);
}

function* tower(w: Works): Generator<string> {
  const { b, k } = w;
  const [glass, base] = [new Faces(), new Faces()];
  const ring = near(W.tower, O);
  footprintColliders(b, ring, 0, CROWN);
  const east = new Walk(near(W.east, O), 1);
  const west = new Walk(near(W.west, O), -1);
  // ---- the bowed front: ledge over ledge, a shaft of stone two thirds along, a post of it at the south end
  const L = east.length;
  const shaft = [L * 0.655, L * 0.655 + 10.5];
  const runs = [[1.5, shaft[0]], [shaft[1], L - 5]] as const;
  for (const [r, [a, c]] of runs.entries()) {
    const n = Math.round((c - a) / 6);
    const step = (c - a) / n;
    for (let i = 0; i < n; i++) {
      const [s0, s1] = [a + i * step, a + (i + 1) * step];
      const { F, half } = east.seg(s0, s1);
      const [e0, e1] = [-half - 0.03, half + 0.03];
      glass.quad(F.p(-half, U.foot, 0), F.p(half, U.foot, 0), F.p(half, CROWN, 0), F.p(-half, CROWN, 0), 0xffffff, -s1 / 1.5 + r * 3, -s0 / 1.5 + r * 3, 0, U.floors);
      for (const y of FLOORS) {
        box(w.lit, F, e0, e1, y - 0.12, y + 0.14, 0, 1.05, WHITE);
        // the line of light at the back of the ledge, under the next
        box(k.lamp, F, e0, e1, y - 0.2, y - 0.12, 0.78, 0.98, LEDGE);
      }
      // what holds them: a fin on every second joint
      if (i) box(w.lit, F, -half - 0.09, -half + 0.09, U.foot, CROWN, 0, 0.32, SHADE, false);
      // the ground floor: dark glass between posts of red stone
      ashlar(base, F, -half, -half + 1.3, 0, U.foot - 0.12, 0.2, RED, { h: 0.8, w: 1.3, seed: i });
      box(base, F, -half + 1.3, half, 0, 1, -0.2, 0.05, RED[1], false);
      hangCell(k.art, hall(k), F, 0.65, 1, half * 2 - 1.3, 4.6, 0.02);
      box(base, F, -half + 1.3, half, 5.6, U.foot - 0.12, -0.2, 0.1, CREAM, false);
    }
    yield 'red rock ledges';
  }
  const post = (s0: number, s1: number, out: number, top: number, slot: boolean): void => {
    const { F, half } = east.seg(s0, s1);
    for (const [u0, u1] of slot ? [[-half, -1.1], [1.1, half]] : [[-half, half]]) {
      ashlar(w.lit, F, u0, u1, 0, top, out, SPLIT, { h: 1.25, w: 2.2, seed: Math.round(s0) });
      box(w.lit, F, u0, u1, 0, top, -1.2, out - 0.02, SPLIT[0], false);
    }
    if (!slot) return;
    box(w.plain, F, -1.1, 1.1, 0, top - 1, -0.6, out - 1.1, DARK, false);
    for (const y of FLOORS) box(w.lit, F, -1.1, 1.1, y - 0.1, y + 0.12, out - 1.1, out - 0.6, WHITE, false);
  };
  post(shaft[0], shaft[1], 1.5, CROWN + 3, true);
  post(L - 5, L, 1.2, CROWN + 2.6, false);
  // ---- the hollow front: one sheet of glass in a frame of cream
  const M = west.length;
  {
    const [a, c] = [2, M - 6];
    const n = Math.round((c - a) / 7);
    const step = (c - a) / n;
    for (let i = 0; i < n; i++) {
      const [s0, s1] = [a + i * step, a + (i + 1) * step];
      const { F, half } = west.seg(s0, s1);
      glass.quad(F.p(-half, U.foot, 0), F.p(half, U.foot, 0), F.p(half, CROWN - 1.4, 0), F.p(-half, CROWN - 1.4, 0), 0xffffff, s0 / 1.5 + 40, s1 / 1.5 + 40, 0, U.floors - 0.44);
      for (const y of FLOORS.slice(1, -1)) box(w.plain, F, -half, half, y - 0.06, y + 0.06, 0, 0.09, 0xb09a80, false);
      box(w.lit, F, -half - 0.05, half + 0.05, CROWN - 1.4, CROWN + 0.2, 0, 1.1, CREAM);
      box(k.lamp, F, -half, half, CROWN - 1.48, CROWN - 1.4, 0.8, 1, LEDGE);
      box(w.lit, F, -half - 0.05, half + 0.05, U.foot - 1.6, U.foot, 0, 0.7, CREAM);
      ashlar(base, F, -half, -half + 1.6, 0, U.foot - 1.6, 0.5, RED, { h: 0.8, w: 1.6, seed: i + 3 });
      box(base, F, -half + 1.58, -half + 1.6, 0, U.foot - 1.6, 0, 0.5, RED[2], false);
      box(base, F, -half + 1.6, half, 0, 0.6, -0.2, 0.05, RED[1], false);
      hangCell(k.art, hall(k), F, 0.8, 0.6, half * 2 - 1.6, U.foot - 2.3, 0.02);
    }
    for (const [s0, s1] of [[M - 6, M], [0, 2.02]] as const) {
      const { F, half } = west.seg(s0, s1);
      ashlar(w.lit, F, -half, half, 0, CROWN + 2.6, 1.2, SPLIT, { h: 1.25, w: 2.2, seed: 4 });
      box(w.lit, F, -half, half, 0, CROWN + 2.6, -1, 1.18, SPLIT[0], false);
    }
  }
  yield 'red rock pool front';
  // ---- the south end
  const S = near([W.tower[18], W.tower[19]], O);
  const Sf = new Walk(S, 1).seg(0, Math.hypot(S[1][0] - S[0][0], S[1][1] - S[0][1]));
  ashlar(w.lit, Sf.F, -Sf.half, Sf.half, 0, CROWN + 2.6, 0.1, SPLIT, { h: 1.25, w: 2.4, seed: 9 });
  for (const y of FLOORS.slice(0, -1)) hangCell(k.art, small(k), Sf.F, 0, y + 0.7, 1.5, 1.7, 0.14);
  // ---- the block at the north end, taller than the rest; the name on both of its long sides
  const P = near(W.pier, O);
  footprintColliders(b, P, 0, U.top);
  for (let i = 0; i < 4; i++) {
    const [p, q] = [P[i], P[(i + 1) % 4]];
    const { F, half } = new Walk([p, q], 1).seg(0, Math.hypot(q[0] - p[0], q[1] - p[1]));
    const out = i === 3 ? 0.9 : 0.35;
    ashlar(w.lit, F, -half - 0.35, half + 0.35, i === 3 ? CROWN - 2 : 0, U.top, out, SPLIT, { h: 1.2, w: 2.3, seed: i * 3 });
    box(w.lit, F, -half - 0.5, half + 0.5, U.top - 0.2, U.top + 0.25, -0.4, out + 0.15, CREAM);
    if (i === 0) name(k, F, 0, 54.6, 10.4);
    if (i === 2) name(k, F, 0, 54.6, 11.4);
    if (i === 1) for (const y of FLOORS.slice(1, -1)) hangCell(k.art, small(k), F, -7.6, y + 0.8, 1.3, 1.6, out + 0.04);
  }
  // the hotel's own end wall, where it looks out on both sides of that block
  for (const line of [[near(W.east, O)[0], P[3]], [P[0], near(W.west, O)[0]]]) {
    const { F, half } = new Walk(line, -1).seg(0, Math.hypot(line[1][0] - line[0][0], line[1][1] - line[0][1]));
    ashlar(w.lit, F, -half, half, 0, CROWN, 0.02, SPLIT, { h: 1.25, w: 2.2, seed: 5 });
  }
  post(0, 1.52, 0.6, CROWN, false);
  w.plain.prism(P, U.top - 1, U.top - 0.6, 0xb8b1a2);
  // ---- the terrace on top, set back, its glass, and the white plates of the roof over it
  const mid = Array.from({ length: 15 }, (_, i) => { const t = 0.03 + (i / 14) * 0.95; const [p, q] = [east.point(t * L), west.point(t * M)]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as P2; });
  w.plain.prism(ring, CROWN - 0.1, CROWN + 0.1, 0xc9c1b0);
  const core = new Walk(mid, 1);
  for (let i = 0; i < 14; i++) {
    const { F, half } = core.seg((core.length * i) / 14, (core.length * (i + 1)) / 14);
    for (const s of [0, 2]) {
      const X = F.turn(0, 0, s);
      glass.quad(X.p(-half, CROWN + 0.1, 7.4), X.p(half, CROWN + 0.1, 7.4), X.p(half, U.roof - 0.7, 7.4), X.p(-half, U.roof - 0.7, 7.4), 0xffffff, i * 7, i * 7 + 7, 3, 4);
      box(w.plain, X, -half, half, CROWN + 0.1, CROWN + 0.5, 7.3, 7.6, SAND, false);
    }
    // a plate over two bays, turned a little one way, the next the other way
    if (i % 2) continue;
    const Z = core.seg((core.length * i) / 14, (core.length * (i + 2)) / 14);
    const R = Z.F.at(0, 0, i % 4 ? 0.13 : -0.13);
    const lift = i % 4 ? 0 : 0.8;
    box(w.lit, R, -Z.half - 1.2, Z.half + 1.2, U.roof - 0.75 + lift, U.roof + lift, -11.4, 12.8, WHITE);
    box(k.lamp, R, -Z.half, Z.half, U.roof - 0.85 + lift, U.roof - 0.76 + lift, 12, 12.3, LEDGE);
    for (const [u, h] of [[-3.2, 3.1], [4.4, 3.9]] as const) { const [x, z] = R.g(u, 9.4); if (i % 6 !== 2) roofPalm(w.plain, x, z, CROWN + 0.1, h + (i % 4 ? 0 : 3.3), i + u); }
  }
  glass.mesh(b, curtain(b, { day, surface, night: night(b), rough: 0.9, metal: 0.85, lean: 0.014, sky: [1.1, 0.4], lamp: 0.85 }));
  const up: Uplight = { glow: 0xffcf80, night: 0.42, y: 0, reach: 46 };
  yield* w.lay({ up, night: 0.12 });
  [w.lit] = [base];
  yield* w.lay({ up: { glow: 0xffe4c8, night: 0.26, y: 0, reach: 7 } });
}

// ---- painted glass

/** Tall dark glass with lamps far inside. */
const hall = (k: Kit) => once(k, 'hall', 150, 110, (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#a8662e' : '#6d6a68');
  s.addColorStop(1, dark ? '#e8a45c' : '#2c2624');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  if (dark) for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(255,232,180,0.9)'; g.beginPath(); g.arc(((i + 0.5) * w) / 9, h * (0.18 + (i % 3) * 0.09), 3.2, 0, 7); g.fill(); }
  fill(g, dark ? '#5a2f18' : '#1e1a18', 0, h * 0.8, w, h * 0.2);
  for (let i = 0; i <= 5; i++) fill(g, '#2a2422', (i * w) / 5 - 1.5, 0, 3, h);
  fill(g, '#2a2422', 0, h * 0.28, w, 3);
});
const small = (k: Kit) => once(k, 'small', 36, 40, (g, w, h, dark) => { fill(g, '#5c4a3a', 0, 0, w, h); fill(g, dark ? '#c98a4c' : '#3a2e2c', 3, 3, w - 6, h - 6); fill(g, '#5c4a3a', w / 2 - 1, 0, 2, h); });
/** A restaurant's window: dark steel, warm light, heads at the tables. */
const diner = (k: Kit, n: number) => once(k, `diner${n}`, 150, 96, (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#d98f48' : '#5b6468');
  s.addColorStop(1, dark ? '#ffc67c' : '#272524');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) {
    const x = ((i + 0.5) * w) / 5 + ((i * 13 + n * 7) % 9) - 4;
    fill(g, dark ? '#fff0c4' : '#8a7f6a', x - 5, h * 0.2, 10, 5);
    fill(g, dark ? '#8a5228' : '#3a332e', x - 0.8, 0, 1.6, h * 0.2);
    g.fillStyle = dark ? '#5a3018' : '#1a1817';
    g.beginPath();
    g.arc(x + 4, h * 0.64, 5, 0, 7);
    g.fill();
    fill(g, g.fillStyle, x - 3, h * 0.68, 14, h * 0.2);
  }
  fill(g, dark ? '#4a2612' : '#161413', 0, h * 0.84, w, h * 0.16);
  for (let i = 0; i <= 3; i++) fill(g, '#201c1a', (i * w) / 3 - 2.5, 0, 5, h);
  for (const y of [0, 0.97]) fill(g, '#201c1a', 0, h * y, w, 4);
});
const doors: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#f0a858' : '#4e4a48', 0, 0, w, h);
  if (dark) for (let i = 0; i < 14; i++) fill(g, ['#fff0cc', '#ff8a3a', '#ffd070', '#e8503a'][i % 4], ((i + 0.3) / 14) * w, h * (0.3 + ((i * 7) % 5) * 0.06), w * 0.02, h * 0.08);
  fill(g, dark ? '#7a3f1c' : '#241f1d', 0, h * 0.84, w, h * 0.16);
  for (let i = 0; i <= 6; i++) fill(g, '#2a2422', (w * i) / 6 - 4, 0, 8, h);
  for (const y of [0, 0.2, 0.975]) fill(g, '#2a2422', 0, h * y, w, 8);
  for (let i = 0; i < 6; i++) fill(g, '#c9b898', ((i + (i % 2 ? 0.12 : 0.84)) * w) / 6, h * 0.5, 4, h * 0.2);
};

// ---- the casino

/** A canopy as both of its drives have it: a thick white slab, boards of wood under it with lamps in rows, the word standing on its front edge. */
function canopy(w: Works, F: Frame, u0: number, u1: number, v0: number, v1: number, y: number, tall: number): void {
  const { k } = w;
  box(w.plain, F, u0, u1, y, y + tall, v0, v1, WHITE);
  sheetOf(w.plain, F, [u0 + 0.5, y - 0.02, v0], [u1 - 0.5, y - 0.02, v0], [u1 - 0.5, y - 0.02, v1 - 0.5], [u0 + 0.5, y - 0.02, v1 - 0.5], WOOD);
  const [n, m] = [Math.max(2, Math.round((u1 - u0) / 5)), Math.max(1, Math.round((v1 - v0) / 5))];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const [u, v] = [u0 + ((i + 0.5) * (u1 - u0)) / n, v0 + ((j + 0.5) * (v1 - v0)) / m]; box(k.lamp, F, u - 0.32, u + 0.32, y - 0.09, y - 0.03, v - 0.32, v + 0.32, 0xffe6bc); }
  for (let i = 1; i < n * 2; i++) box(w.plain, F, u0 + (i * (u1 - u0)) / (n * 2) - 0.04, u0 + (i * (u1 - u0)) / (n * 2) + 0.04, y - 0.05, y - 0.02, v0, v1 - 0.5, 0x7a4420);
}
function casinoWord(k: Kit, F: Frame, u: number, y: number, v: number, w: number): void {
  raised(k, F, words('CASINO', THIN_FONT, w, w * 0.205, 0.012), u, y + w * 0.108, v, 0.5, 0xfff8ec, 0xd8d2c4);
  for (const s of [-0.4, -0.13, 0.13, 0.4]) box(k.plain, F, u + s * w - 0.05, u + s * w + 0.05, y - 0.2, y + 0.4, v + 0.1, v + 0.2, 0xb8b2a4, false);
}
/** A house of red stone that stands up through the roof: a band of dark glass, and a slab of roof far out over it with wood beneath. */
function lantern(w: Works, F: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, seed: number): void {
  stoneBlock(w.lit, F, u0, u1, v0, v1, y0, y1 - 1.9, RED, { h: 0.7, w: 1.8, seed });
  box(w.plain, F, u0 + 0.3, u1 - 0.3, y1 - 1.9, y1, v0 + 0.3, v1 - 0.3, DARK, false);
  for (let u = u0 + 0.3; u <= u1 - 0.2; u += (u1 - u0 - 0.6) / 5) box(w.k.lamp, F, u - 0.03, u + 0.03, y1 - 1.8, y1 - 0.1, v1 - 0.3, v1 - 0.26, 0xffb060, false);
  sheetOf(w.plain, F, [u0 - 2.2, y1 + 0.35, v0 - 1.4], [u1 + 2.2, y1 + 0.35, v0 - 1.4], [u1 + 2.2, y1 + 0.35, v1 + 3.2], [u0 - 2.2, y1 + 0.35, v1 + 3.2], WOOD);
  box(w.plain, F, u0 - 2.4, u1 + 2.4, y1 + 0.36, y1 + 1.2, v0 - 1.6, v1 + 3.4, WHITE, false);
  box(w.k.lamp, F, u0 - 2, u1 + 2, y1 + 0.26, y1 + 0.35, v1 + 2.8, v1 + 3, WARM);
}

function* casino(w: Works): Generator<string> {
  const { b, k } = w;
  const [ring, row] = [near(W.casino, O), near(W.row, O)];
  const [H, h] = [W.wall, W.rowWall];
  w.lit.prism(ring, 0, H, CREAM, false, 0xd8d4c8);
  w.lit.prism(row, 0, h, CREAM, false, 0xd8d4c8);
  footprintColliders(b, ring, 0, H);
  footprintColliders(b, row, 0, h);
  belt(w.lit, ring, H - 0.35, H + 0.35, 0.3, WHITE);
  belt(w.lit, row, h - 0.3, h + 0.35, 0.3, WHITE);
  belt(w.lit, ring, 0, 1.1, 0.12, SAND);
  belt(w.lit, ring, 7.4, 7.7, 0.12, SAND);
  // ---- the plain sides: joints, and here and there a post of red stone that stands up through the edge
  const court = (i: number): boolean => i >= 3 && i <= 18;
  for (const [i, { F, l }] of sides(ring).entries()) {
    if (l < 4 || i === 34 || i === 49) continue;
    const n = Math.max(1, Math.round(l / 6.5));
    for (let j = 1; j < n; j++) box(w.lit, F, -l / 2 + (j * l) / n - 0.06, -l / 2 + (j * l) / n + 0.06, 1.1, H - 0.4, 0, 0.05, SHADE, false);
    if (court(i)) {
      // to the pool: a band of tall windows under a steel shade, smaller ones over it
      for (let j = 0; j < n; j++) {
        const u = -l / 2 + ((j + 0.5) * l) / n;
        hangCell(k.art, diner(k, j % 2), F, u, 0.5, l / n - 1, 3.5, 0.14);
        if (j % 2 === 0) hangCell(k.art, hall(k), F, u, 8.2, l / n - 1.6, 2.5, 0.14);
      }
      box(w.plain, F, -l / 2, l / 2, 4.3, 4.55, 0, 1.9, STEEL);
      box(k.lamp, F, -l / 2 + 0.2, l / 2 - 0.2, 4.24, 4.3, 1.5, 1.7, WARM);
    }
    if (l > 11 || (court(i) && i % 4 === 1)) for (const s of l > 24 ? [-1, 1] : [1]) stoneBlock(w.lit, F, s * (l / 2 - 1.6) - 1.3, s * (l / 2 - 1.6) + 1.3, -0.6, 0.7, 0, H + 2.2, RED, { h: 0.75, w: 1.4, seed: i });
  }
  yield 'red rock casino walls';
  // ---- what stands up through the roof
  for (const t of W.tall) {
    const T = new Frame((t.x0 + t.x1) / 2 - O.x, (t.z0 + t.z1) / 2 - O.z, 0);
    const [a, c] = [(t.x1 - t.x0) / 2, (t.z1 - t.z0) / 2];
    box(w.plain, T, -a, a, H, t.y, -c, c, CREAM, false);
    box(w.plain, T, -a - 0.3, a + 0.3, t.y - 0.1, t.y + 0.6, -c - 0.3, c + 0.3, WHITE);
    for (let i = 0; i < 4; i++) { const [X, q, d] = [T.turn(0, 0, i), i % 2 ? c : a, i % 2 ? a : c]; for (let j = 1; j < Math.round(q / 3.4); j++) box(w.plain, X, -q + (j * 2 * q) / Math.round(q / 3.4) - 0.06, -q + (j * 2 * q) / Math.round(q / 3.4) + 0.06, H + 0.3, t.y - 0.2, d, d + 0.05, SHADE, false); }
    solid(b, T, -a, a, -c, c, H, t.y);
  }
  const D = W.drum;
  const [dx, dz] = [D.x - O.x, D.z - O.z];
  const circle = (r: number, n = 44): P2[] => Array.from({ length: n }, (_, i): P2 => [dx + Math.cos((i / n) * Math.PI * 2) * r, dz + Math.sin((i / n) * Math.PI * 2) * r]);
  const [wallRing, eaves] = [circle(D.r - 0.3), circle(D.r + 4.4)];
  const loop = (r: P2[]): P2[] => [...r, r[0]];
  w.lit.prism(wallRing, H, D.y - 1.6, 0xb8683c, false, WOOD);
  for (let i = 0; i < 44; i++) {
    const [p, q] = [wallRing[i], wallRing[(i + 1) % 44]];
    const { F, half } = new Walk([p, q], 1).seg(0, Math.hypot(q[0] - p[0], q[1] - p[1]));
    // (a round wall is walked with the house on the other hand)
    const X = F.turn(0, 0, Math.sin(F.yaw) * (p[0] - dx) + Math.cos(F.yaw) * (p[1] - dz) > 0 ? 0 : 2);
    box(w.plain, X, -half, half, H + 0.7, D.y - 1.8, 0, 0.08, i % 2 ? DARK : 0x3a302c, false);
    box(w.lit, X, -half - 0.05, -half + 0.05, H + 0.6, D.y - 1.7, 0, 0.2, WOOD, false);
    const [a, c, e, g] = [wallRing[i], wallRing[(i + 1) % 44], eaves[(i + 1) % 44], eaves[i]];
    w.plain.quad([a[0], D.y - 1.6, a[1]], [c[0], D.y - 1.6, c[1]], [e[0], D.y, e[1]], [g[0], D.y, g[1]], i % 2 ? WOOD : 0x8a5026);
    w.plain.quad([g[0], D.y, g[1]], [e[0], D.y, e[1]], [c[0], D.y - 1.6, c[1]], [a[0], D.y - 1.6, a[1]], i % 2 ? WOOD : 0x8a5026);
  }
  w.lit.prism(eaves, D.y, D.y + 0.9, WHITE, false, 0xd8d4c8);
  k.lamp.wall(loop(circle(D.r + 0.2)).reverse(), D.y - 1.72, D.y - 1.6, { c: WARM, m: 1e6 });
  b.collider(dx - D.r * 0.7, dx + D.r * 0.7, dz - D.r * 0.7, dz + D.r * 0.7, H, D.y + 0.9);
  plantRoom(w.plain, ring, H, 54, 11, (x, z) => { const [a, c] = [x + O.x, z + O.z]; return !W.tall.some((t) => a > t.x0 - 4 && a < t.x1 + 4 && c > t.z0 - 4 && c < t.z1 + 4) && Math.hypot(a - D.x, c - D.z) > D.r + 7; });
  plantRoom(w.plain, row, h, 14, 23, (x) => Math.abs(x + O.x - DOOR.x) > 16);
  yield* w.lay({ up: { glow: 0xffcf92, night: 0.5, y: 0, reach: 9 }, night: 0.14 });
  yield* fronts(w);
}

/** The north side: restaurants in stone and steel, and in the notch between them the casino's door. */
function* fronts(w: Works): Generator<string> {
  const { b, k } = w;
  const h = W.rowWall;
  for (const [i, { F, l }] of sides(near(W.row, O)).entries()) {
    if (l < 4.2 || i === 27 || i === 26 || i === 10 || i === 11 || i === 12) continue;
    const yard = i >= 13 && i <= 17;
    const stone = yard ? GREY : i >= 5 && i <= 7 ? RED : SPLIT;
    const n = Math.max(1, Math.round(l / 4.8));
    for (let j = 0; j <= n; j++) { const u = -l / 2 + (j * l) / n; ashlar(w.lit, F, Math.max(-l / 2, u - 0.7), Math.min(l / 2, u + 0.7), 0, j % 2 ? 4.4 : h + 0.9, 0.3, stone, { h: 0.55, w: 1.4, seed: i + j }); }
    for (let j = 0; j < n; j++) {
      const u = -l / 2 + ((j + 0.5) * l) / n;
      hangCell(k.art, diner(k, (i + j) % 2), F, u, 0.75, l / n - 1.5, 2.9, 0.1);
      box(w.lit, F, u - l / n / 2 + 0.7, u + l / n / 2 - 0.7, 0, 0.75, 0, 0.32, stone[1], false);
      box(k.glow, F, u - 0.1, u + 0.1, 5.2, 5.75, 0.05, 0.3, 0xffd890);
      box(w.lit, F, u - l / n / 2 + 0.9, u + l / n / 2 - 0.9, 5, h - 0.8, 0, 0.06, (i + j) % 2 ? SAND : 0xd6c49a, false);
    }
    box(w.plain, F, -l / 2 - 0.2, l / 2 + 0.2, 3.9, 4.12, 0, 1.6, STEEL);
    box(k.lamp, F, -l / 2, l / 2, 3.84, 3.9, 1.3, 1.45, WARM);
  }
  // Yard House's own tower at the corner: ledges of grey stone under a dark slab, the name in a ring
  const Y = new Frame(-14427.8 - O.x, -4693.4 - O.z, Math.PI);
  stoneBlock(w.lit, Y, -3.4, 3.4, -3, 3.4, 0, 10.2, GREY, { h: 0.5, w: 1.7, seed: 2 });
  box(w.plain, Y, -4.9, 4.9, 10.2, 10.75, -4.4, 5, STEEL);
  solid(b, Y, -3.4, 3.4, -3, 3.4, 0, 10.7);
  hangCell(k.art, diner(k, 1), Y, 0, 0.8, 4.4, 3, 3.45);
  const badge = k.art.cell(200, 110, (g, x, y, dark) => {
    g.fillStyle = '#14110f'; g.beginPath(); g.ellipse(x / 2, y / 2, x / 2, y / 2, 0, 0, 7); g.fill();
    g.strokeStyle = dark ? '#ff5a3a' : '#c8402a'; g.lineWidth = 6; g.beginPath(); g.ellipse(x / 2, y / 2, x / 2 - 8, y / 2 - 8, 0, 0, 7); g.stroke();
    type(g, 'Yard House', x / 2, y / 2, x * 0.74, y * 0.36, { font: 'italic bold 100px Georgia, serif', color: '#fff4e0' });
  });
  hangCell(k.art, badge, Y, 0, 6.4, 4.6, 2.5, 3.5);
  yield 'red rock restaurants';

  // ---- the door: two posts of red stone, the white canopy between them, the house of red stone over it
  const F = new Frame(DOOR.x - O.x, DOOR.z - O.z, Math.PI);
  hangCell(k.art, k.art.cell(300, 150, doors), F, 0, 0.02, DOOR.half * 2 + 0.6, DOOR.h + 0.1, 0.12);
  hangCell(k.art, hall(k), F, 0, DOOR.h + 0.1, 12.4, 1.7, 0.1);
  for (const s of [-1, 1]) { hangCell(k.art, hall(k), F, s * 4.95, 0.1, 2.9, DOOR.h, 0.1); box(k.glow, F, s * 3.62 - 0.08, s * 3.62 + 0.08, 1.7, 2.7, 0.12, 0.3, 0xffd890); }
  for (const s of [-1, 1]) {
    stoneBlock(w.lit, F, s * 8.4 - 2, s * 8.4 + 2, 9.4, 17.4, 0, 9.4, RED, { h: 0.7, w: 1.7, seed: s + 4 });
    solid(b, F, s * 8.4 - 2, s * 8.4 + 2, 9.4, 17.4, 0, 9.4);
    // the sides of the way in
    ashlar(w.lit, F.turn(s * 6.4, 6, -s), -6, 6, 0, 5, 0.12, RED, { h: 0.7, w: 1.8, seed: 7 + s });
  }
  canopy(w, F, -9.6, 12.6, 0.2, 21.6, 5, 1.7);
  casinoWord(k, F, 0.6, 6.7, 21, 11.6);
  lantern(w, F, -6.2, 6.8, 3, 13.4, 6.7, 13.4, 5);
  b.light(0xffc070, 10, 26, ...F.p(0, 4.2, 8), 0);
  const plate = k.art.cell(120, 40, (g, x, y) => { fill(g, '#7e3821', 0, 0, x, y); type(g, 'red rock', x / 2, y / 2, x * 0.8, y * 0.7, { font: "bold 100px 'Century Gothic', Arial", color: '#f4e4cc' }); });
  hangCell(k.art, plate, F, 8.4, 2.2, 2.6, 0.8, 17.48);
  yield* w.lay({ up: { glow: 0xffe4c8, night: 0.28, y: 0, reach: 8 }, night: 0.2 });
  const paved = new Faces();
  paved.flat(([[-10.4, 0.1], [12.8, 0.1], [12.8, 26], [-10.4, 26]] as const).map(([u, v]) => F.g(u, v)), PAVED_Y, true, 0xffffff, 0.7);
  paved.mesh(b, forecourt(b, '#c4a487', '#9a7a5e'), false);
  // two benches, two stone bowls, the smokers
  for (const s of [-1, 1]) {
    box(k.plain, F, s * 5.2 - 0.95, s * 5.2 + 0.95, 0.38, 0.48, 12, 12.55, WOOD);
    for (const q of [-0.75, 0.75]) box(k.plain, F, s * 5.2 + q - 0.12, s * 5.2 + q + 0.12, 0, 0.38, 12, 12.55, RED[1], false);
    solid(b, F, s * 5.2 - 0.95, s * 5.2 + 0.95, 12, 12.55, 0, 0.48);
    b.seat({ kind: 'bench', x: F.g(s * 5.2, 12.3)[0], y: 0, z: F.g(s * 5.2, 12.3)[1], h: 0.48, yaw: F.yaw, furniture: true, reach: 1.5 });
  }
  const at = (u: number, v: number, yaw: number) => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose: 'talk' as const });
  standers(b, 'rr-door', [at(4.6, 16, 1), at(5.6, 16.9, -2), at(-4.8, 19, 0.6)]);
  yield 'red rock door';
}

// ---- the hotel's drive and its fountain

function* drive(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  const p = W.drive;
  const F = new Frame(p.x - O.x, p.z - O.z, yawOf(p.out));
  // the hotel's front hall: a wall of glass in dark steel; its curtains are drawn, the way in is on the north side
  hangCell(k.art, k.art.cell(420, 150, (g, x, y, dark) => {
    fill(g, dark ? '#e0a058' : '#5a5450', 0, 0, x, y);
    for (let i = 0; i < 42; i++) fill(g, i % 2 ? (dark ? '#f2c284' : '#8a7c6a') : dark ? '#d8964e' : '#75695c', (i * x) / 42, y * 0.06, x / 42, y);
    for (let i = 0; i <= 8; i++) fill(g, '#2a2422', (i * x) / 8 - 3, 0, 6, y);
    for (const q of [0, 0.5, 0.97]) fill(g, '#2a2422', 0, y * q, x, 5);
  }), F, 0, 0.3, 21, 6.6, 0.14);
  const [mu, y] = [(p.u0 + p.u1) / 2, p.y];
  canopy(w, F, p.u0, p.u1, 0.2, p.v1, y, 1.7);
  casinoWord(k, F, mu + 4, y + 1.7, p.v1 - 0.7, 15);
  lantern(w, F, mu - 9, mu + 9, 12, 26, y + 1.7, y + 7.6, 8);
  for (const u of [p.u0 + 3.4, mu, p.u1 - 3.4]) for (const v of [15, p.v1 - 4.4]) {
    const [x, z] = F.g(u, v);
    if (blocked(x + O.x, z + O.z, 2.4) || (u === mu && v < 20)) continue;
    stoneBlock(w.lit, F, u - 1.7, u + 1.7, v - 1.7, v + 1.7, 0, y, RED, { h: 0.7, w: 1.7, seed: Math.round(u + v) });
    solid(b, F, u - 1.7, u + 1.7, v - 1.7, v + 1.7, 0, y);
  }
  const paved = new Faces();
  paved.flat(([[p.u0 - 2, 0.1], [p.u1 + 2, 0.1], [p.u1 + 2, p.v1 + 12], [p.u0 - 2, p.v1 + 12]] as const).map(([u, v]) => F.g(u, v)), PAVED_Y, true, 0xffffff, 0.7);
  paved.mesh(b, forecourt(b, '#c4a487', '#9a7a5e'), false);
  // a bell stand and a trolley, and the sign that says where the door is
  box(k.plain, F, 5.4, 7.2, 0, 1.1, 2.4, 3, WOOD); box(k.plain, F, 5.3, 7.3, 1.1, 1.17, 2.3, 3.1, DARK); solid(b, F, 5.3, 7.3, 2.3, 3.1, 0, 1.17);
  const [gx, gz] = [-5.4, 3.4];
  box(k.plain, F, gx - 0.75, gx + 0.75, 0.2, 0.28, gz - 0.35, gz + 0.35, 0x7a1f1a);
  for (const a of [-0.7, 0.7]) k.metal.bar(F.p(gx + a, 0.2, gz), F.p(gx + a, 1.75, gz), 0.05, 0xd8b060);
  k.metal.bar(F.p(gx - 0.7, 1.75, gz), F.p(gx + 0.7, 1.75, gz), 0.05, 0xd8b060);
  for (const [a, h, c] of [[-0.35, 0.75, 0x2a3a5a], [0.3, 0.55, 0x7a4a2a]] as const) box(k.plain, F, gx + a - 0.26, gx + a + 0.26, 0.28, 0.28 + h, gz - 0.18, gz + 0.18, c);
  solid(b, F, gx - 0.8, gx + 0.8, gz - 0.4, gz + 0.4, 0, 1);
  const post = k.art.cell(170, 100, (g, x, h) => { fill(g, '#7e3821', 0, 0, x, h); type(g, 'CASINO DOORS', x / 2, h * 0.3, x * 0.86, h * 0.26, { color: '#ffe9c4' }); type(g, 'NORTH SIDE, BY YARD HOUSE', x / 2, h * 0.68, x * 0.88, h * 0.17, { color: '#f4d8a8' }); });
  stoneBlock(w.lit, F, 9.2, 12.6, 5.4, 6.1, 0, 2.5, RED, { h: 0.6, w: 1.1, seed: 3 });
  solid(b, F, 9.2, 12.6, 5.4, 6.1, 0, 2.5);
  hangCell(k.art, post, F, 10.9, 0.7, 2.7, 1.55, 6.14);
  const at = (u: number, v: number, yaw: number) => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose: 'talk' as const });
  standers(b, 'rr-drive', [at(6.2, 1.9, 0), at(3.8, 4, 0.8), at(-4.2, 3, -0.6)]);
  b.light(0xffc070, 12, 34, ...F.p(mu, 5.4, 22), 0);
  yield 'red rock drive';
  // the fountain: a wide basin, a higher one in it, blocks of red stone thrown together, water on them
  const f = W.fountain;
  const [x, z] = [f.x - O.x, f.z - O.z];
  const ringOf = (r: number, n = 30): P2[] => Array.from({ length: n }, (_, i): P2 => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r]);
  pool(b, 'Red Rock fountain', [ringOf(8)], { water: 0x7ab8c0, rim: 0xb08a68, y: 0.5 });
  w.lit.post(x, z, 5.2, 0.4, 1.35, 0x8b3e25, 30);
  b.collider(x - 3.8, x + 3.8, z - 3.8, z + 3.8, 0, 1.35);
  const R = new Frame(x, z, yawOf(p.out));
  for (const [i, [u, v, a, c, h, y0]] of ([[-2.6, -1.4, 1.7, 1.4, 3.6, 1.3], [0.6, -1.9, 2, 1.2, 4.4, 1.3], [3, -0.6, 1.2, 1.4, 3.1, 1.3], [0.2, 1.7, 1.6, 0.9, 1.2, 1.3], [-3.4, 1.2, 1, 0.8, 1.4, 1.3]] as const).entries()) {
    stoneBlock(w.lit, R, u - a, u + a, v - c, v + c, y0, y0 + h, RED.slice(i % 3), { h: h / 2, w: 3, seed: i });
  }
  box(w.lit, R, -2.9, 2.9, 2.6, 4, -0.6, 0.5, 0xd8a888);
  hangCell(k.art, k.art.cell(220, 54, (g, q, h) => { fill(g, '#d8a888', 0, 0, q, h); type(g, 'red rock', q / 2, h / 2, q * 0.5, h * 0.7, { font: "bold 100px 'Century Gothic', Arial", color: '#6a2f1e' }); }), R, 0, 2.65, 5.6, 1.3, 0.52);
  const water = [0xe8f4f4, 0xd4ecee];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; const [q, s] = [x + Math.cos(a) * 5.24, z + Math.sin(a) * 5.24]; if (i % 5 !== 4) k.plain.box(q, 0.92, s, 1.3, 0.86, 0.05, Math.PI / 2 - a, water[i % 2]); }
  for (const [u, v, top] of [[0.2, 1.7, 3.6], [-3.4, 1.2, 3.3], [3.2, 1.8, 2.4]] as const) { const [q, s] = R.g(u, v); k.plain.post(q, s, 0.34, 1.3, top, water[0], 8, 0.08); }
  yield* w.lay({ up: { glow: 0xffe4c8, night: 0.28, y: 0, reach: 8 }, night: 0.22 });
}

// ---- the pool

function* yard(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  deck(b, near(W.deck, O), 0.03, '#d3c4a8', '#b8a88a', 2.4);
  const rings = W.pools.map((r, i) => (i ? near(r, O) : smooth(near(r, O), 4)));
  pool(b, 'Red Rock pool', rings, { rim: 0xc99a78 });
  // the round stone in the big one, water over its edge
  const [cx, cz] = [-14475.6 - O.x, -4519.6 - O.z];
  w.plain.post(cx, cz, 2.3, 0, 1.15, 0x9c9484, 24);
  w.plain.post(cx, cz, 2.5, 1.15, 1.3, 0xb8b0a0, 24);
  k.plain.post(cx, cz, 0.3, 1.3, 3, 0xe8f4f4, 8, 0.08);
  b.collider(cx - 1.9, cx + 1.9, cz - 1.9, cz + 1.9, 0, 1.3);
  yield 'red rock pool';
  // the Sandbar: a low house of stone with a counter to the water, wood under its roof
  const g = W.grill;
  const G = new Frame(g.x - O.x, g.z - O.z, Math.PI / 2);
  const [a, c] = [g.w / 2, g.d / 2];
  stoneBlock(w.lit, G, -a, a, -c, -c + 5.4, 0, 3.4, SPLIT, { h: 0.6, w: 1.7 });
  solid(b, G, -a, a, -c, -c + 5.4, 0, 3.4);
  box(w.plain, G, -a - 1.4, a + 1.4, 3.4, 4, -c - 1, c + 1.6, WHITE);
  sheetOf(w.plain, G, [-a - 1.2, 3.38, -c], [a + 1.2, 3.38, -c], [a + 1.2, 3.38, c + 1.4], [-a - 1.2, 3.38, c + 1.4], WOOD);
  for (const u of [-a, a]) { stoneBlock(w.lit, G, u - 0.45, u + 0.45, c + 0.4, c + 1.3, 0, 3.4, RED, { h: 0.6, w: 0.9 }); solid(b, G, u - 0.45, u + 0.45, c + 0.4, c + 1.3, 0, 3.4); }
  const front = -c + 5.4;
  hangCell(k.art, k.art.cell(300, 90, (q, x, y, dark) => {
    fill(q, dark ? '#e8a050' : '#7a5a3a', 0, 0, x, y);
    for (let i = 0; i < 46; i++) fill(q, ['#c8502a', '#3a7a4a', '#d8d0c0', '#c89a3a', '#5a8ab0'][(i * 7) % 5], 6 + (i % 23) * 12.6, 12 + Math.floor(i / 23) * 28, 6, 18);
    for (const s of [31, 59]) fill(q, '#3a2414', 0, s, x, 4);
    fill(q, '#2a1a10', 0, y * 0.8, x, y * 0.2);
  }), G, 0, 1.2, g.w - 1.4, 1.9, front + 0.04);
  box(w.plain, G, -a + 0.6, a - 0.6, 0, 1.08, front + 1.2, front + 1.7, RED[3], false);
  box(k.plain, G, -a + 0.4, a - 0.4, 1.08, 1.16, front + 1.05, front + 2, 0x4a2c1a);
  solid(b, G, -a + 0.4, a - 0.4, front, front + 2, 0, 1.16, true);
  for (let i = 0; i < 6; i++) {
    const u = -a + 1.6 + i * ((g.w - 3.2) / 5);
    const [x, z] = G.g(u, front + 2.7);
    k.plain.post(x, z, 0.05, 0, 0.72, 0x3a3532, 6);
    k.plain.post(x, z, 0.2, 0.72, 0.8, 0xe0662a, 12);
    b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: G.yaw + Math.PI, furniture: true, reach: 1.4 });
    box(k.lamp, G, u - 0.12, u + 0.12, 2.6, 2.85, front + 1.5, front + 1.74, 0xffd08a);
  }
  raised(k, G, words('SANDBAR', BLOCK_FONT, 4.6, 0.72), 0, 3.7, c + 1.62, 0.12, 0xfff0dc, 0xb0502a);
  standers(b, 'rr-sandbar', [{ x: G.g(-1.4, front + 0.6)[0], y: 0, z: G.g(-1.4, front + 0.6)[1], yaw: G.yaw, pose: 'talk' }]);
  const [s0, s1] = [G.g(-a + 1, front + 3), G.g(a - 1, front + 3)];
  b.shopSpots.push({ kind: 'bar', catalog: 'rrk-sand', position: b.toWorld(s0[0], 0, s0[1]), end: b.toWorld(s1[0], 0, s1[1]), radius: 1.8, label: 'Sandbar (Red Rock)', hint: 'a frozen thing, fish tacos, a towel' });
  // cabanas under the curved wall and beside the grill: white cloth on dark frames, an orange couch
  const cabana = (x: number, z: number, yaw: number): void => {
    const C = new Frame(x - O.x, z - O.z, yaw);
    for (const [p, q] of [[-1.9, -1.5], [1.9, -1.5], [-1.9, 1.5], [1.9, 1.5]] as const) { const [px, pz] = C.g(p, q); box(w.plain, C, p - 0.07, p + 0.07, 0, 2.7, q - 0.07, q + 0.07, 0x4a3a2c, false); box(w.plain, C, p - Math.sign(p) * 0.42 - 0.3, p - Math.sign(p) * 0.42 + 0.3, 0.1, 2.6, q - 0.05, q + 0.05, 0xf4efe2, false); b.collider(px - 0.12, px + 0.12, pz - 0.12, pz + 0.12, 0, 2.7, true); }
    box(w.plain, C, -2.1, 2.1, 2.7, 2.95, -1.7, 1.7, 0xf4efe2);
    box(w.plain, C, -1.9, 1.9, 0.1, 2.65, -1.55, -1.5, 0xe8e0ce);
    box(w.plain, C, -1.4, 1.4, 0.05, 0.42, -1.3, -0.35, 0xe0662a);
    box(w.plain, C, -1.4, 1.4, 0.42, 0.88, -1.42, -1.15, 0xc8531f);
    const [sx, sz] = C.g(0, -0.8);
    b.seat({ kind: 'lounger', x: sx, y: 0, z: sz, h: 0.42, yaw, furniture: true, reach: 1.6 });
  };
  for (const [x, z, yaw] of [[-14444, -4547, -2.3], [-14448.6, -4551.4, -2.3], [-14438.8, -4542, -2.3], [-14455, -4556.6, -2.4], [-14421.4, -4529, -1.8], [-14414.6, -4486, -1.72], [-14416.2, -4479.6, -1.8], [-14418.4, -4473.4, -1.88], [-14528.6, -4482, 1.57], [-14528.6, -4476, 1.57], [-14528.6, -4470, 1.57]] as const) cabana(x, z, yaw);
  // loungers: orange, in rings round the big pool and in rows between the long ones
  const beds: [number, number, number, boolean?][] = [];
  const mid: P2 = [-14476, -4519];
  for (let i = 0; i < 22; i++) {
    const t = (i / 22) * Math.PI * 2;
    const [x, z] = [mid[0] + Math.cos(t) * 21.4, mid[1] + Math.sin(t) * 23.4];
    if (!inside(x, z, W.deck) || W.pools.some((r) => inside(x, z, r)) || Math.abs(x - g.x) < 8 || (Math.cos(t) < -0.6 && Math.abs(z - g.z) < 9)) continue;
    beds.push([x - O.x, z - O.z, Math.atan2(mid[0] - x, mid[1] - z), i % 2 === 0]);
  }
  for (const [x, z, yaw] of [[-14484, -4470, 0.2], [-14484.4, -4464.6, 0.2], [-14466.4, -4470.6, 0], [-14466, -4465, 0], [-14505.6, -4470, 0.4], [-14507.6, -4465, 0.4], [-14446, -4470, -0.4], [-14444, -4465, -0.4], [-14432.6, -4496, -1.2], [-14430, -4503, -1.2], [-14412.8, -4499, 1.7], [-14411.4, -4506, 1.7]] as const) beds.push([x - O.x, z - O.z, yaw, true]);
  loungers(w, beds, 0xe0662a, 0xf0e8d8);
  sitters(b, (s) => s.kind === 'lounger' || s.kind === 'stool', (i) => i % 7 === 1);
  yield* w.lay({ up: { glow: 0xffc890, night: 0.42, y: 0, reach: 6 }, night: 0.24 });
  // ---- what grows: date palms over it all
  const rows: number[] = [];
  const palm = (x: number, z: number, h: number): void => { rows.push(DATE, x, z, h); };
  for (let i = 0; i < 19; i++) {
    const t = (i / 19) * Math.PI * 2;
    const [x, z] = [mid[0] + Math.cos(t) * 26.6, mid[1] + Math.sin(t) * 27.6];
    if (inside(x, z, W.deck) && !W.pools.some((r) => inside(x, z, r)) && !(x < -14498 && Math.abs(z - g.z) < 9)) palm(x, z, 7 + ((i * 5) % 4) * 0.8);
  }
  for (const [x, z] of [[-14488, -4458], [-14476, -4456], [-14463, -4458], [-14502, -4460], [-14447, -4459], [-14516, -4460], [-14524, -4452], [-14506, -4448], [-14490, -4446], [-14472, -4446], [-14456, -4448], [-14441, -4438], [-14432, -4447], [-14422, -4462], [-14425, -4478], [-14410, -4517]] as const) palm(x, z, 7.2 + (Math.abs(x) % 3) * 0.7);
  for (let i = 0; i < 40; i++) if (i % 14 < 10) rows.push(SHRUB, -14532 + i * 2.05, -4442.6, 0.7);
  // before the hotel: beds along the bowed front, palms by the drive and round the fountain
  const east = new Walk(W.east, 1);
  for (let s = 22; s < east.length - 8; s += 4.6) { const { F } = east.seg(s, s + 1); const [x, z] = F.g(0, 4.4); rows.push(BED, x, z, 1.5); if (Math.round(s / 4.6) % 3 === 0) { const [q, t] = F.g(0, 7.6); palm(q, t, 8); } }
  const D = new Frame(W.drive.x, W.drive.z, yawOf(W.drive.out));
  for (const [u, v] of [[16, 12], [16, 22], [16, 32], [16, 42], [-31, 20], [-31, 30], [-31, 40]] as const) palm(...D.g(u, v), 8.4);
  for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; const [x, z] = [W.fountain.x + Math.cos(t) * 11.4, W.fountain.z + Math.sin(t) * 11.4]; rows.push(i % 3 ? BED : DATE, x, z, i % 3 ? 1.3 : 8); }
  // along the north side: trees and hedges before the restaurants, tall palms by the canopy
  for (const x of [-14596, -14589, -14582, -14526, -14519, -14457, -14449, -14441]) rows.push(LEAF, x, -4699.6 + (x % 2) * 0.6, 4.6);
  for (let i = 0; i < 16; i++) rows.push(HEDGE, -14463 + i * 1.6, -4697.2, 0);
  for (let i = 0; i < 12; i++) rows.push(SHRUB, -14511 + i * 2, -4699.4, 0.65);
  for (const x of [-14491, -14487, -14456, -14452, -14408, -14412]) palm(x, -4704.6, 9);
  yield* plant(b, rows, O, blocked);
  yield 'red rock grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* tower(w);
  yield* casino(w);
  yield* drive(w, blocked);
  yield* yard(w, blocked);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 400000, geometryMB: 17, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
