// South Point on the Boulevard, after photographs: the long yellow hotel on its foot of red brick, seven rows of big bronze windows between fluted white piers, the dark
// red floor under the crown, the block in the middle with the name and the flag; the casino before it, a village of towers under hip roofs with red panels in lit
// frames; the porch, the road sign, and the pool behind. Numbers: southPointPlan.ts; its rooms: realMap/southPointFacts.ts.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/southPointFacts.ts';
import '../../world/southPointCatalogs';
import { drawn } from '../../districts/boneyardKit.ts';
import type { Cut } from '../../districts/boneyardKit.ts';
import { flagpole, pierced, raised, sash, surround } from '../../districts/civicKit.ts';
import type { Hole } from '../../districts/civicKit.ts';
import { Frame, arc, box, hangCell, plate, sheetOf, solid, solidRing } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2 } from '../../districts/heroFaces.ts';
import { belt } from '../../districts/heroNorthKit.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import { PAVED_Y, forecourt } from '../../districts/hallKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';
import { DATE, FAN, HEDGE, LEAF, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { curtain, shine } from '../../districts/towerGlass.ts';
import type { Panes } from '../../districts/towerGlass.ts';
import { SOUTH_POINT as W } from './southPointPlan.ts';
import { Works, archPane, cornice, deck, flutes, hip, lattice, loungers, near, plantRoom, pool, quoin, sides, smooth, yawOf } from './valleyKit.ts';
import type { Blocked, Uplight } from './valleyKit.ts';

const O = W.origin;
const [YELLOW, FIELD, WHITE, BONE, BRICK, BAND, OCHRE, BROWN, TILE, PORCH] = [0xe6cd92, 0xe3bd78, 0xf1ecdf, 0xd9d0bd, 0x9c4c2c, 0x7d2b21, 0xb78644, 0x6f4a2c, 0x63463a, 0x9a5b3e];
const [RED, WARM, GOLD] = [0x9e1526, 0xffe0a4, 0xffc45e];
const U = W.up;

/** The name as on their signs: slanted capitals from a brush, the two first ones taller, a stroke of the brush under it all. */
const HAND = "italic 900 #px 'Segoe Print', 'Comic Sans MS', 'Chalkboard SE', cursive";
const brush = (big: string, rest: string, w: number, h: number, sweep = false): Cut => drawn(`south-point|${big}${rest}|${sweep}`, w, h, (g, cw, ch) => {
  g.textBaseline = 'alphabetic';
  g.lineJoin = 'round';
  const tall = sweep ? ch * 0.8 : ch;
  const put = (px: number): { a: number; b: number } => {
    g.font = HAND.replace('#', String(px));
    const a = g.measureText(big).width;
    g.font = HAND.replace('#', String(px * 0.74));
    return { a, b: rest ? g.measureText(rest).width : 0 };
  };
  const at = put(100);
  const px = Math.min((tall / 0.86) * 1, (100 * cw * 0.95) / Math.max(1, at.a + at.b));
  const { a, b } = put(px);
  const x = (cw - a - b) / 2;
  for (const [t, size, dx] of [[big, px, 0], [rest, px * 0.74, a]] as const) {
    if (!t) continue;
    g.font = HAND.replace('#', String(size));
    g.lineWidth = size * 0.055;
    g.fillText(t, x + dx, tall * 0.92);
    g.strokeText(t, x + dx, tall * 0.92);
  }
  if (sweep) {
    g.beginPath();
    g.moveTo(cw * 0.04, ch * 0.93);
    g.quadraticCurveTo(cw * 0.5, ch * 0.8, cw * 0.97, ch * 0.84);
    g.quadraticCurveTo(cw * 0.5, ch * 0.88, cw * 0.04, ch * 0.93);
    g.fill();
  }
});
/** Both words side by side on one line, `w` wide in all. */
function name(k: Kit, F: Frame, u: number, y: number, v: number, w: number, h: number, d: number, face: number, edge: number, front: Faces = k.lamp): void {
  raised(k, F, brush('S', 'OUTH', w * 0.51, h, true), u - w * 0.255, y, v, d, face, edge, front);
  raised(k, F, brush('P', 'OINT', w * 0.47, h, true), u + w * 0.262, y, v, d, face, edge, front);
}

// a big window: four bronze panes in a white cross of two bars; after dark some rooms are lit
const day: Panes = {
  cols: 4, rows: 4, w: 256, h: 256,
  paint(g, pw, ph) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const [x, y] = [i * pw, j * ph];
      const c = 40 + ((i * 7 + j * 5) % 4) * 7;
      fill(g, `rgb(${c + 14},${c + 5},${c - 6})`, x, y, pw, ph);
      if ((i + j * 3) % 5 === 0) fill(g, 'rgba(226,206,170,0.3)', x, y, pw, ph * 0.24);
      if ((i * 3 + j) % 7 === 2) fill(g, 'rgba(226,206,170,0.22)', x, y + ph * 0.5, pw * 0.5, ph * 0.5);
      for (const q of [0, 0.955]) fill(g, '#efe8d8', x + pw * q, y, pw * 0.045, ph);
      for (const q of [0, 0.955]) fill(g, '#efe8d8', x, y + ph * q, pw, ph * 0.045);
      for (const q of [0.465, 0.515]) { fill(g, '#efe8d8', x + pw * q, y, pw * 0.022, ph); fill(g, '#efe8d8', x, y + ph * q, pw, ph * 0.022); }
    }
  },
};
const surface: Panes = {
  cols: 4, rows: 4, w: 128, h: 128,
  paint(g, pw, ph) {
    fill(g, shine(0.22, 1), 0, 0, 128, 128);
    for (let i = 0; i <= 8; i++) { fill(g, shine(1, 0), (i * pw) / 2 - 1.2, 0, 2.4, 128); fill(g, shine(1, 0), 0, (i * ph) / 2 - 1.2, 128, 2.4); }
  },
};
const night = (b: DistrictBuilder): Panes => ({
  cols: 16, rows: 16, w: 512, h: 512,
  paint(g, pw, ph) {
    fill(g, '#000', 0, 0, 512, 512);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) for (const s of [0, 1]) for (const q of [0, 1]) {
      const r = b.rand();
      if (r > 0.16) continue;
      g.globalAlpha = 0.45 + r * 3;
      fill(g, ['#ffb870', '#ffcf94', '#ff9f58', '#f0dcc0'][Math.floor(r * 397) % 4], i * pw + 2 + (q * pw) / 2, j * ph + 2 + (s * ph) / 2, pw / 2 - 3, ph / 2 - 3);
      g.globalAlpha = 1;
    }
  },
});

/** The tower's walls: what is lit from the ledge, what is not, the glass. */
interface Skin { w: Works; glass: Faces; base: Faces }

/** One front of the tower between two corners, `n` bays: brick with small windows, big windows between fluted piers, the frieze, the red floor, the crown. */
function* front(s: Skin, F: Frame, u0: number, u1: number, n: number, o: { from?: number; seed: number; small: ReturnType<Kit['art']['cell']>[]; tiny: ReturnType<Kit['art']['cell']>; ends?: number }): Generator<string> {
  const { w: { lit, k }, glass, base } = s;
  const w = (u1 - u0) / n;
  const { from = 0, ends = 0 } = o;
  box(base, F, u0, u1, 0, U.base, -0.6, 0, BRICK, false);
  for (let i = 0; i < n; i++) {
    const u = u0 + w * (i + 0.5);
    for (let r = 0; r < 5; r++) {
      const y = 1.7 + r * 2.8;
      if (y > from) for (const [q, m] of [-w * 0.33, -w * 0.33 + 1.75, w * 0.33 - 1.75, w * 0.33].entries()) hangCell(k.art, o.small[(i * 5 + r * 3 + q + o.seed) % o.small.length], F, u + m, y, 1.5, 1.2, 0.09);
    }
    for (let r = 0; r < U.rows; r++) {
      const y = U.ledge + r * U.row;
      const h: Hole = { u, w: w * 0.62, y0: y + 0.95, y1: y + U.row - 0.35 };
      pierced(lit, F, u - w / 2, u + w / 2, y, y + U.row, [h], 0, FIELD, 0.4, WHITE);
      glass.quad(F.p(u - h.w / 2, h.y0, -0.4), F.p(u + h.w / 2, h.y0, -0.4), F.p(u + h.w / 2, h.y1, -0.4), F.p(u - h.w / 2, h.y1, -0.4), 0xffffff, i * 3 + o.seed, i * 3 + o.seed + 1, r + 1, r + 2);
    }
    // the frieze: a small square window over every half bay, flutes between
    for (const q of [-0.25, 0.25]) hangCell(k.art, o.tiny, F, u + q * w, U.frieze + 1.05, 1.15, 1.15, 0.42);
    for (const q of [-0.5, 0]) for (let j = -2; j <= 2; j++) box(lit, F, u + q * w + j * 0.36 - 0.1, u + q * w + j * 0.36 + 0.1, U.frieze + 0.55, U.strip2 - 0.75, 0.3, 0.42, BONE, false);
    // the red floor: tall windows side by side
    for (let j = 0; j < 4; j++) {
      const m = u - w / 2 + (j + 0.5) * (w / 4);
      box(s.w.plain, F, m - 0.72, m + 0.72, U.band + 0.55, U.glass - 0.5, 0, 0.14, WHITE, false);
      const a = i * 4 + j + o.seed * 3;
      glass.quad(F.p(m - 0.62, U.band + 0.65, 0.2), F.p(m + 0.62, U.band + 0.65, 0.2), F.p(m + 0.62, U.glass - 0.6, 0.2), F.p(m - 0.62, U.glass - 0.6, 0.2), 0xffffff, a + 0.06, a + 0.44, 0, 1);
    }
    for (const [y0, y1, v] of [[U.strip, U.frieze, 0.02], [U.strip2, U.band, 0.02], [U.glass, U.crown, 0.02]] as const) glass.quad(F.p(u - w / 2, y0, v), F.p(u + w / 2, y0, v), F.p(u + w / 2, y1, v), F.p(u - w / 2, y1, v), 0xffffff, i * 4, i * 4 + 4, y0 / 9 + 0.05, y0 / 9 + 0.45);
  }
  for (let i = 0; i <= n; i++) if ((i > 0 && i < n) || !ends) flutes(lit, F, u0 + w * i, 1.5, U.ledge, U.cornice, 0, 0.5, WHITE, BONE);
  yield 'south point bays';
  // what runs along it from end to end
  box(s.w.plain, F, u0, u1, U.band, U.glass, -0.4, 0, BAND, false);
  cornice(base, F, u0, u1, U.base, [[0.35, 0.55, WHITE], [U.ledge - U.base - 0.35, 0.95, WHITE]], 0, ends);
  cornice(lit, F, u0, u1, U.cornice, [[0.4, 0.5, WHITE], [0.4, 0.85, WHITE]], 0, ends);
  box(lit, F, u0 - 0.3 * ends, u1 + 0.3 * ends, U.frieze, U.strip2, -0.4, 0.3, WHITE);
  cornice(lit, F, u0, u1, U.strip2 - 0.45, [[0.45, 0.7, WHITE]], 0, ends);
  cornice(lit, F, u0, u1, U.crown, [[0.9, 0.45, WHITE], [0.8, 0.9, WHITE], [0.8, 1.35, WHITE], [0.6, 1.8, BONE]], 0, ends);
  box(k.lamp, F, u0, u1, U.frieze - 0.06, U.frieze + 0.03, 0.3, 0.55, GOLD, false);
  box(k.lamp, F, u0, u1, U.crown - 0.1, U.crown, 0.02, 0.42, WARM, false);
  // a lamp on the ledge at the foot of every pier
  for (let i = 0; i <= n; i++) { box(base, F, u0 + w * i - 0.22, u0 + w * i + 0.22, U.ledge, U.ledge + 0.3, 0.55, 0.9, 0x4a4640, false); box(k.lamp, F, u0 + w * i - 0.16, u0 + w * i + 0.16, U.ledge + 0.3, U.ledge + 0.33, 0.6, 0.85, 0xfff0c8, false); }
}

/** A corner: a slot of narrow windows and a column of big white blocks. `s`: on which side the corner is. */
function corner(sk: Skin, F: Frame, u: number, s: number): void {
  const { w: { lit, plain }, glass, base } = sk;
  const [a, m, z] = [u - s * 5.9, u - s * 3.2, u];
  const [l, r] = [Math.min(a, m), Math.max(a, m)];
  box(base, F, Math.min(a, z), Math.max(a, z), 0, U.base, -0.6, 0, BRICK, false);
  for (let i = 0; i < U.rows; i++) {
    const y = U.ledge + i * U.row;
    const c = (l + r) / 2;
    pierced(lit, F, l, r, y, y + U.row, [{ u: c, w: 1.3, y0: y + 0.95, y1: y + U.row - 0.35 }], 0, FIELD, 0.3, WHITE);
    glass.quad(F.p(c - 0.65, y + 0.95, -0.3), F.p(c + 0.65, y + 0.95, -0.3), F.p(c + 0.65, y + U.row - 0.35, -0.3), F.p(c - 0.65, y + U.row - 0.35, -0.3), 0xffffff, i, i + 0.5, i + 1, i + 2);
  }
  quoin(lit, F, Math.min(m, z), Math.max(m, z), U.ledge, U.cornice, 0, 0.35, WHITE, BONE);
  const [p, q] = [Math.min(a, z), Math.max(a, z)];
  const [e0, e1] = [s < 0 ? 1 : 0, s > 0 ? 1 : 0];
  const run = (f: Faces, y0: number, y1: number, out: number, c: number): void => box(f, F, p - out * e0, q + out * e1, y0, y1, -0.1, out, c);
  run(base, U.base, U.base + 0.35, 0.55, WHITE);
  run(base, U.base + 0.35, U.ledge, 0.95, WHITE);
  run(lit, U.cornice, U.cornice + 0.4, 0.5, WHITE);
  run(lit, U.cornice + 0.4, U.strip, 0.85, WHITE);
  run(lit, U.frieze, U.strip2, 0.3, WHITE);
  run(lit, U.strip2 - 0.45, U.strip2, 0.7, WHITE);
  run(plain, U.band, U.glass, 0.02, BAND);
  for (const [y, h, out, c] of [[U.crown, 0.9, 0.45, WHITE], [U.crown + 0.9, 0.8, 0.9, WHITE], [U.crown + 1.7, 0.8, 1.35, WHITE], [U.crown + 2.5, 0.6, 1.8, BONE]] as const) run(lit, y, y + h, out, c);
  for (const [y0, y1] of [[U.strip, U.frieze], [U.strip2, U.band], [U.glass, U.crown]] as const) glass.quad(F.p(p, y0, 0.02), F.p(q, y0, 0.02), F.p(q, y1, 0.02), F.p(p, y1, 0.02), 0xffffff, 0, 3, y0 / 9 + 0.05, y0 / 9 + 0.45);
  for (const j of [-1, 0, 1]) {
    const c = (p + q) / 2 + j * 1.9;
    box(plain, F, c - 0.72, c + 0.72, U.band + 0.55, U.glass - 0.5, 0.02, 0.14, WHITE, false);
    glass.quad(F.p(c - 0.62, U.band + 0.65, 0.2), F.p(c + 0.62, U.band + 0.65, 0.2), F.p(c + 0.62, U.glass - 0.6, 0.2), F.p(c - 0.62, U.glass - 0.6, 0.2), 0xffffff, j + 5.06, j + 5.44, 0, 1);
  }
}

/** A narrow end: three slots of dark glass from the ledge to the cornice between fluted piers, a corner of blocks on each side. */
function end(sk: Skin, F: Frame, half: number, sides2: readonly number[] = [-1, 1]): void {
  const { w: { lit, plain, k }, glass, base } = sk;
  const e = half - 3.2;
  box(base, F, -half, half, 0, U.base, -0.6, 0, BRICK, false);
  const holes: Hole[] = [-1, 0, 1].map((i) => ({ u: i * (e * 0.52), w: 2.5, y0: U.ledge + 1.2, y1: U.cornice - 2.2 }));
  pierced(lit, F, -e, e, U.ledge, U.cornice, holes, 0, FIELD, 0.5, WHITE);
  for (const h of holes) {
    glass.quad(F.p(h.u - 1.25, h.y0, -0.5), F.p(h.u + 1.25, h.y0, -0.5), F.p(h.u + 1.25, h.y1, -0.5), F.p(h.u - 1.25, h.y1, -0.5), 0xffffff, h.u + 20, h.u + 20.5, 0, 14);
    surround(lit, F, h, 0.35, 0, 0.18, WHITE, 0.3);
  }
  for (const u of [-e * 0.26, e * 0.26]) flutes(lit, F, u, 1.3, U.ledge, U.cornice, 0, 0.45, WHITE, BONE);
  for (const s of [-1, 1]) if (sides2.includes(s)) quoin(lit, F, Math.min(s * e, s * half), Math.max(s * e, s * half), U.ledge, U.cornice, 0, 0.35, WHITE, BONE);
  cornice(base, F, -half, half, U.base, [[0.35, 0.55, WHITE], [U.ledge - U.base - 0.35, 0.95, WHITE]]);
  cornice(lit, F, -half, half, U.cornice, [[0.4, 0.5, WHITE], [0.4, 0.85, WHITE]]);
  box(lit, F, -half - 0.3, half + 0.3, U.frieze, U.strip2, -0.4, 0.3, WHITE);
  cornice(lit, F, -half, half, U.strip2 - 0.45, [[0.45, 0.7, WHITE]]);
  box(plain, F, -half, half, U.band, U.glass, -0.4, 0.02, BAND, false);
  cornice(lit, F, -half, half, U.crown, [[0.9, 0.45, WHITE], [0.8, 0.9, WHITE], [0.8, 1.35, WHITE], [0.6, 1.8, BONE]]);
  const n = Math.round((half * 2) / 2.15);
  for (let j = 0; j < n; j++) {
    const c = -half + (j + 0.5) * ((half * 2) / n);
    box(plain, F, c - 0.72, c + 0.72, U.band + 0.55, U.glass - 0.5, 0.02, 0.14, WHITE, false);
    glass.quad(F.p(c - 0.62, U.band + 0.65, 0.2), F.p(c + 0.62, U.band + 0.65, 0.2), F.p(c + 0.62, U.glass - 0.6, 0.2), F.p(c - 0.62, U.glass - 0.6, 0.2), 0xffffff, j + 0.06, j + 0.44, 0, 1);
  }
  for (const [y0, y1] of [[U.strip, U.frieze], [U.strip2, U.band], [U.glass, U.crown]] as const) glass.quad(F.p(-half, y0, 0.02), F.p(half, y0, 0.02), F.p(half, y1, 0.02), F.p(-half, y1, 0.02), 0xffffff, 0, 11, y0 / 9 + 0.05, y0 / 9 + 0.45);
  box(k.lamp, F, -half, half, U.frieze - 0.06, U.frieze + 0.03, 0.3, 0.55, GOLD, false);
}

function* tower(w: Works): Generator<string> {
  const { b, k } = w;
  const t = W.tower;
  const M = new Frame(t.x - O.x, t.z - O.z, yawOf(t.out));
  const [glass, base] = [new Faces(), new Faces()];
  const s: Skin = { w, glass, base };
  const small = [[0, 0.3], [0.5, 0], [0, 0], [0.3, 0.6], [0, 0.2]].map(([lit, blind], i) => k.art.cell(40, 32, sash('#efe8d8', 1, 1, { pane: '#6a5a48', blind, lit: lit ? ['#ffcf8a', '#ffb566'][i % 2] : '#1c1712' })));
  const tiny = k.art.cell(30, 30, sash('#fffaf0', 1, 1, { pane: '#5a4c3e', lit: '#2a1f14' }));
  const art = { small, tiny };
  const g = t.wing;
  // what the fronts stand before
  const slab = ([[-t.half, t.deep], [t.half, t.deep], [t.half, -t.deep], [-t.half, -t.deep]] as const).map(([u, v]) => M.g(u, v));
  const wing = ([[g.u0, -t.deep], [g.u1, -t.deep], [g.u1, g.v0], [g.mid, g.v0], [g.mid, g.pier], [g.u0, g.pier]] as const).map(([u, v]) => M.g(u, v));
  footprintColliders(b, slab, 0, U.top);
  footprintColliders(b, wing, 0, U.top);
  box(w.plain, M, -t.half + 0.5, t.half - 0.5, U.top - 1.4, U.top - 1.2, -t.deep + 0.5, t.deep - 0.5, 0xb9b2a3, false);
  box(w.plain, M, g.u0 + 0.5, g.u1 - 0.5, U.top - 1.4, U.top - 1.2, g.v0 + 0.5, -t.deep + 0.6, 0xb9b2a3, false);
  // the east front: eight bays, the block in the middle, eight bays
  const F = M.at(0, t.deep);
  const [mid, edge] = [8.6, t.half - 5.9];
  yield* front(s, F, -edge, -mid, 8, { from: W.wall, seed: 1, ...art });
  yield* front(s, F, mid, edge, 8, { from: W.wall, seed: 4, ...art });
  corner(s, F, -t.half, -1);
  corner(s, F, t.half, 1);
  // the west front either side of the wing
  const B = M.turn(0, -t.deep, 2);
  yield* front(s, B, -edge, -g.u1, 8, { from: 0, seed: 7, ...art });
  yield* front(s, B, -g.u0, edge, 8, { from: 4, seed: 2, ...art });
  corner(s, B, -t.half, -1);
  corner(s, B, t.half, 1);
  end(s, M.turn(t.half, 0, 1), t.deep);
  end(s, M.turn(-t.half, 0, 3), t.deep);
  // the wing: its two long fronts, its end, the blank pier with the name down it
  const long = -t.deep - g.v0;
  const N = M.turn(g.u1, -t.deep - long / 2, 1);
  yield* front(s, N, -long / 2, long / 2 - 5.9, 9, { from: 0, seed: 5, ...art });
  corner(s, N, long / 2, 1);
  const S = M.turn(g.u0, -t.deep - long / 2, 3);
  yield* front(s, S, -long / 2 + 5.9, long / 2, 9, { from: 0, seed: 3, ...art });
  corner(s, S, -long / 2, -1);
  const E = M.turn((g.mid + g.u1) / 2, g.v0, 2);
  end(s, E, (g.u1 - g.mid) / 2, [-1]);
  const P = M.turn((g.u0 + g.mid) / 2 - 0.4, g.pier, 2);
  const h = (g.mid - g.u0) / 2;
  box(base, P, -h, h, 0, U.base, -7.4, 0, 0x7a3626, false);
  box(base, P, -h - 0.4, h + 0.4, U.base, U.ledge, -7.6, 0.4, WHITE);
  box(w.lit, P, -h, h, U.ledge, U.crown + 0.4, -7.4, 0, FIELD, false);
  for (const [y, q] of [[U.crown + 0.4, 0.4], [U.crown + 1.2, 0.9], [U.crown + 2, 1.5]] as const) box(w.lit, P, -h - q, h + q, y, y + 0.8, -7.4 - q, q, WHITE);
  // the name down both of its sides, a letter over a letter, each word's first the biggest
  for (const [Q, away] of [[P.turn(h, -3.7, 1), 1], [P.turn(-h, -3.7, 3), -1]] as const) {
    let y = 66.4;
    for (const [i, ch] of [...'SOUTH POINT'].entries()) {
      if (ch === ' ') { y -= 2.6; continue; }
      const big = i === 0 || i === 6;
      const [lw, lh] = big ? [4.9, 5.4] : [3.7, 3.6];
      raised(k, Q, brush(ch, '', lw, lh), 0.25 * away + ((i * 3) % 4) * 0.14 - 0.2, y - lh / 2, 0.05, 0.5, 0xfff0ea, RED, k.lamp);
      raised(k, Q, brush(ch, '', lw * 0.97, lh * 0.97), 0.25 * away + ((i * 3) % 4) * 0.14 - 0.2, y - lh / 2, 0.05, 0.42, RED, RED, w.plain);
      y -= lh + 0.7;
    }
  }
  yield 'south point wing';
  // the block in the middle of the east front: corners of blocks, three slots of glass between fluted piers, the name, a crown of its own with four turrets, the flag
  const out = 2.5;
  const D = F.at(0, out);
  const half = mid;
  box(base, D, -half, half, 0, U.base, -out - 0.2, 0, BRICK, false);
  cornice(base, D, -half, half, U.base, [[0.35, 0.55, WHITE], [U.ledge - U.base - 0.35, 0.95, WHITE]]);
  const [low, high] = [U.ledge, 67.2];
  const holes: Hole[] = [-3.3, 0, 3.3].map((u) => ({ u, w: 1.9, y0: low + 1.4, y1: high - 2.4 }));
  pierced(w.lit, D, -half + 2.4, half - 2.4, low, high, holes, 0, FIELD, 0.5, WHITE);
  for (const q of holes) { glass.quad(D.p(q.u - 0.95, q.y0, -0.5), D.p(q.u + 0.95, q.y0, -0.5), D.p(q.u + 0.95, q.y1, -0.5), D.p(q.u - 0.95, q.y1, -0.5), 0xffffff, q.u + 30, q.u + 30.5, 0, 17); surround(w.lit, D, q, 0.25, 0, 0.16, WHITE, 0.3); }
  for (const u of [-5, -1.65, 1.65, 5]) flutes(w.lit, D, u, 1, low, high, 0, 0.5, WHITE, BONE);
  for (const s2 of [-1, 1]) {
    quoin(w.lit, D, Math.min(s2 * (half - 2.4), s2 * half), Math.max(s2 * (half - 2.4), s2 * half), low, high + 6.6, 0, 0.35, WHITE, BONE);
    const side = D.turn(s2 * half, -out / 2, s2);
    box(w.lit, side, -out / 2, out / 2, low, high + 6.6, -0.2, 0, WHITE, false);
  }
  box(w.lit, D, -half + 2.4, half - 2.4, high, high + 6.6, -0.4, 0, FIELD, false);
  cornice(w.lit, D, -half + 2.2, half - 2.2, high, [[0.5, 0.4, WHITE]]);
  name(k, D, 0, high + 3.7, 0.05, 11.4, 4.2, 0.35, 0xfff0ea, RED);
  name(k, D, 0, high + 3.7, 0.05, 11.1, 4.1, 0.28, RED, RED, w.plain);
  const crown = high + 6.6;
  const R = M.at(0, t.deep - 6.2);
  box(w.lit, R, -half, half, U.top - 1.3, crown, -8.7, 8.7, FIELD, false);
  for (const [i, q] of [0.5, 1, 1.5].entries()) box(w.lit, R, -half - q, half + q, crown + i * 0.7, crown + (i + 1) * 0.7, -8.7 - q, 8.7 + q, WHITE);
  box(k.lamp, D, -half - 0.4, half + 0.4, crown - 0.1, crown, 0.1, 0.5, WARM, false);
  const deckY = crown + 2.1;
  box(w.lit, R, -6.4, 6.4, deckY, deckY + 3.2, -6.4, 6.4, YELLOW, false);
  for (let i = 0; i < 4; i++) { const X = R.turn(0, 0, i); for (let j = 0; j < 5; j++) box(w.lit, X, -5.6 + j * 2.4, -4.4 + j * 2.4, deckY + 0.5, deckY + 2.7, 6.4, 6.5, BROWN, false); }
  for (const a of [-1, 1]) for (const c of [-1, 1]) {
    box(w.lit, R, a * 7.5 - 0.9, a * 7.5 + 0.9, deckY, deckY + 2.3, c * 7.5 - 0.9, c * 7.5 + 0.9, WHITE);
    box(w.lit, R, a * 7.5 - 1.15, a * 7.5 + 1.15, deckY + 2.3, deckY + 2.65, c * 7.5 - 1.15, c * 7.5 + 1.15, WHITE);
    box(k.lamp, R, a * 7.5 - 0.3, a * 7.5 + 0.3, deckY + 2.65, deckY + 2.95, c * 7.5 - 0.3, c * 7.5 + 0.3, WARM);
  }
  for (const [i, q] of [0.4, 0.8].entries()) box(w.lit, R, -6.4 - q, 6.4 + q, deckY + 3.2 + i * 0.6, deckY + 3.8 + i * 0.6, -6.4 - q, 6.4 + q, WHITE);
  box(w.lit, R, -3.2, 3.2, deckY + 4.4, deckY + 6.2, -3.2, 3.2, YELLOW, false);
  box(w.lit, R, -3.6, 3.6, deckY + 6.2, deckY + 6.7, -3.6, 3.6, WHITE);
  flagpole(k, R.turn(0, 0, 0), 0, 0, deckY + 6.7, 12, 5.4);
  plantRoom(w.plain, slab, U.top - 1.2, 16, 77, (x, z) => { const c = Math.cos(M.yaw), q = Math.sin(M.yaw); return Math.abs((x - M.x) * c - (z - M.z) * q) > 14; }, M.yaw);
  plantRoom(w.plain, wing, U.top - 1.2, 8, 31, () => true, M.yaw);
  glass.mesh(b, curtain(b, { day, surface, night: night(b), rough: 0.9, metal: 0.8, lean: 0.012, sky: [1, 0.4], foot: { color: 0x7a5626, y: U.ledge, reach: 16 }, lamp: 0.95 }));
  const up: Uplight = { glow: 0xffc061, night: 0.62, y: U.ledge, reach: 30 };
  yield* w.lay({ up, night: 0.12 });
  w.plain = base;
  yield* w.lay({ night: 0.16 });
  yield 'south point tower';
}

/** A tower of the casino's front: a block with a hip roof, its walls' color, how far it stands out of the wall behind it. */
function block(w: Works, F: Frame, u0: number, u1: number, back: number, out: number, h: number, c: number, rise: number, foot = BROWN): void {
  box(w.lit, F, u0, u1, 0, h, -back, out, c, false);
  box(w.lit, F, u0 - 0.12, u1 + 0.12, 0, 1.1, -back, out + 0.12, foot, false);
  hip(w, F, u0, u1, -back, out, h, rise, { tile: TILE, trim: WHITE, over: 1.1, lamp: WARM });
}

/** The little lit house on top of a tower: a drum with windows on every side, a pointed roof. */
function lantern(w: Works, F: Frame, u: number, v: number, y: number, r: number, h: number): void {
  const X = F.at(u, v);
  box(w.lit, X, -r * 1.35, r * 1.35, y, y + 1.1, -r * 1.35, r * 1.35, WHITE);
  box(w.lit, X, -r, r, y + 1.1, y + h, -r, r, YELLOW, false);
  const pane = w.k.art.cell(56, 80, archPane({ frame: '#f4efe2', cols: 2, rows: 3, lit: ['#ffe6b0', '#ffc870'] }));
  for (let i = 0; i < 4; i++) {
    const Q = X.turn([0, r, 0, -r][i], [r, 0, -r, 0][i], [0, 1, 2, 3][i]);
    hangCell(w.k.art, pane, Q, 0, y + 1.7, r * 0.9, h - 2.6, 0.06);
    for (const s of [-1, 1]) box(w.lit, Q, s * r - 0.28, s * r + 0.28, y + 1.1, y + h, -0.2, 0.16, WHITE, false);
  }
  hip(w, X, -r, r, -r, r, y + h + 0.6, r * 0.75, { tile: TILE, trim: WHITE, over: 0.8, lamp: WARM });
  w.k.metal.bar(X.p(0, y + h + 0.8 + r * 0.75, 0), X.p(0, y + h + 2.4 + r * 0.75, 0), 0.09, 0xd9c27a);
}

function* casino(w: Works): Generator<string> {
  const { b, k } = w;
  const ring = near(W.casino, O);
  const H = W.wall;
  w.lit.prism(ring, 0, H, YELLOW, false, 0xc2b9a6);
  footprintColliders(b, ring, 0, H);
  belt(w.lit, ring, 0, 1.1, 0.12, OCHRE);
  belt(w.lit, ring, H - 0.9, H - 0.4, 0.3, WHITE);
  belt(w.lit, ring, H - 0.4, H + 0.5, 0.65, WHITE, BONE);
  for (const y of [4.6, 8.4]) belt(w.lit, ring, y, y + 0.12, 0.05, 0xcbb079);
  const S = sides(ring);
  const red = k.art.cell(80, 190, lattice('#6e1512', '#9c3a24', '#d9b98a', '#ffb347'));
  const sand = k.art.cell(170, 170, (g, x, y, dark) => {
    fill(g, dark ? '#ffd768' : '#efe2bd', 0, 0, x, y);
    fill(g, dark ? '#c99a35' : '#cfa558', 9, 9, x - 18, y - 18);
    if (dark) { const c = g.createRadialGradient(x / 2, y / 2, 8, x / 2, y / 2, x * 0.7); c.addColorStop(0, 'rgba(255,220,120,0.05)'); c.addColorStop(1, 'rgba(255,214,110,0.75)'); g.fillStyle = c; g.fillRect(9, 9, x - 18, y - 18); }
  });
  const tall = k.art.cell(150, 240, archPane({ frame: '#efe6d0', cols: 4, rows: 5, fan: 7 }));
  const slim = k.art.cell(70, 130, archPane({ frame: '#efe6d0', cols: 2, rows: 4 }));
  const panel = (F: Frame, u: number, y: number, ww: number, h: number, v = 0.12, cell = red): void => { box(w.lit, F, u - ww / 2 - 0.2, u + ww / 2 + 0.2, y - 0.2, y + h + 0.2, 0, v - 0.03, WHITE, false); hangCell(k.art, cell, F, u, y, ww, h, v); };
  /** An arched window in a white moulding with a block for its keystone. */
  const window = (F: Frame, u: number, y: number, ww: number, h: number, v: number, cell = tall): void => {
    hangCell(k.art, cell, F, u, y, ww, h, v + 0.06);
    surround(w.lit, F, { u, w: ww, y0: y, y1: y + h, arch: true }, ww * 0.1 + 0.12, v, 0.3, WHITE, 0.5);
    plate(w.lit, F, [[u - 0.3, y + h - 0.2], [u + 0.3, y + h - 0.2], [u + 0.55, y + h + ww * 0.1 + 0.7], [u - 0.55, y + h + ww * 0.1 + 0.7]], v + 0.42, WHITE, 0.4);
  };
  yield 'south point walls';

  // the bell tower in the corner by the garage, dark ochre, a lit lantern on it
  const T = new Frame(-171.6 - O.x, 11388.1 - O.z, S[1].F.yaw);
  box(w.lit, T, -7.4, 7.4, 0, 17.2, -8.6, 8.6, OCHRE, false);
  box(w.lit, T, -7.6, 7.6, 0, 1.2, -8.8, 8.8, BROWN, false);
  for (const [y, o, c] of [[17.2, 0.4, WHITE], [17.8, 0.9, WHITE], [18.4, 1.3, BONE]] as const) box(w.lit, T, -7.4 - o, 7.4 + o, y, y + 0.6, -8.6 - o, 8.6 + o, c);
  for (const [q, v] of [[0, 8.6], [1, 7.4], [3, 7.4]] as const) { const Q = T.turn(q === 1 ? v : q === 3 ? -v : 0, q ? 0 : v, q); for (const u of [-4.6, 0, 4.6]) { box(w.lit, Q, u - 0.55, u + 0.55, 11.6, 13, 0, 0.1, WHITE, false); hangCell(k.art, k.art.cell(24, 30, sash('#f4efe2', 1, 1, { lit: '#ffd48a' })), Q, u, 11.75, 0.85, 1.1, 0.13); } panel(Q, 0, 2.4, 2.1, 6.6); }
  lantern(w, T, 0, 0, 19, 3.6, 6.4);
  solidRing(b, [T.g(-7.4, -8.6), T.g(7.4, -8.6), T.g(7.4, 8.6), T.g(-7.4, 8.6)], 0, 19);

  // north of the porch: the great arched window under its own gable, red panels either side
  const A = S[1].F;
  const big: P2[] = [[-9.4, H - 1], [9.4, H - 1], [9.4, H + 1.4], ...arc(0, H + 1.4, 7, 4.6, 0, Math.PI, 14), [-9.4, H + 1.4]];
  box(w.lit, A, -9.4, 9.4, 0, H - 1, 0, 1.5, YELLOW, false);
  plate(w.lit, A, big, 1.5, YELLOW, 2.2, WHITE);
  const rim = arc(0, H + 1.4, 7.5, 5.1, Math.PI, 0, 14);
  for (let i = 1; i < rim.length; i++) w.lit.bar(A.p(rim[i - 1][0], rim[i - 1][1], 1.55), A.p(rim[i][0], rim[i][1], 1.55), 0.9, WHITE);
  for (const s of [-1, 1]) box(w.lit, A, s * 8.4 - 1.5, s * 8.4 + 1.5, H + 1, H + 1.8, -0.5, 2.1, WHITE);
  window(A, 0, 1.6, 6.2, 12.2, 1.5);
  for (const s of [-1, 1]) { panel(A, s * 6, 2.2, 2.3, 7.4, 1.65); panel(A, s * 12.4, 2.2, 2.1, 7.4); }
  // the tower with CASINO on it, eight sides, white columns up its corners
  const C = S[3].F;
  const oct = (r: number): P2[] => Array.from({ length: 8 }, (_, i) => C.g(-4.4 + Math.cos((i + 0.5) * (Math.PI / 4)) * r, -2 + Math.sin((i + 0.5) * (Math.PI / 4)) * r));
  w.lit.prism(oct(5.9), 0, 16.6, YELLOW, false);
  belt(w.lit, oct(5.9), 0, 1.1, 0.15, BROWN);
  for (const p of oct(5.95)) { w.lit.post(p[0], p[1], 0.42, 1.1, 15.6, WHITE, 8); w.lit.post(p[0], p[1], 0.6, 15.6, 16.4, WHITE, 8); }
  for (const [y, o] of [[16.4, 0.5], [16.9, 1]] as const) belt(w.lit, oct(5.9), y, y + 0.5, o, WHITE);
  w.lit.prism(oct(6.4), 16.9, 17.4, WHITE, false);
  const [cx, cz] = C.g(-4.4, -2);
  for (const [i, p] of oct(7.3).entries()) { const q = oct(7.3)[(i + 1) % 8]; w.roof.tri([q[0], 17.4, q[1]], [p[0], 17.4, p[1]], [cx, 20.2, cz], TILE); w.roof.tri([p[0], 17.4, p[1]], [q[0], 17.4, q[1]], [cx, 20.2, cz], TILE); }
  solidRing(b, oct(5.9), 0, 17.4);
  const Cf = C.at(-4.4, 3.45);
  box(k.plain, Cf, -2.3, 2.3, 4.2, 5.8, 0, 0.35, 0x5a1412);
  raised(k, Cf, drawn('sp-casino', 4, 1.05, (g, x, y) => type(g, 'CASINO', x / 2, y / 2, x * 0.96, y, { font: 'bold 100px Georgia, serif', color: '#000' })), 0, 5, 0.35, 0.08, 0xffd9a0, 0x8a5a30, k.glow);
  for (const y of [7.2, 9.6, 12]) box(w.lit, Cf, -1.5, 1.5, y, y + 1.7, 0, 0.14, OCHRE, false);
  for (const s of [-1, 1]) panel(C, s * 7.6 + (s < 0 ? -2.6 : 0.4), 2.2, 2.1, 7.4);
  yield 'south point north front';
  // the house with the clock
  const K = S[5].F;
  block(w, K, -10.6, 7.4, 14, 0.9, 15.4, YELLOW, 3.6);
  solid(b, K, -10.6, 7.4, -14, 0.9, 0, 15.4);
  for (const u of [-10, -5.4, 2.2, 6.8]) flutes(w.lit, K, u, 1.1, 1.1, 13.9, 0.9, 0.45, WHITE, BONE);
  const face = k.art.cell(170, 170, (g, x, y, dark) => {
    const ring2 = (c: string, r: number): void => { g.fillStyle = c; g.beginPath(); g.arc(x / 2, y / 2, x * r, 0, Math.PI * 2); g.fill(); };
    ring2('#6f4a2c', 0.49); ring2('#c39a5a', 0.44); ring2(dark ? '#ffe9b8' : '#f3ead2', 0.37);
    for (let i = 0; i < 12; i++) { g.save(); g.translate(x / 2, y / 2); g.rotate((i * Math.PI) / 6); fill(g, '#3a2a1c', -2.4, -x * 0.355, 4.8, x * (i % 3 ? 0.05 : 0.085)); g.restore(); }
    for (const [a, l, t2] of [[0.9, 0.2, 7], [5.1, 0.3, 5]] as const) { g.save(); g.translate(x / 2, y / 2); g.rotate(a); fill(g, '#2a1d14', -t2 / 2, -x * l, t2, x * (l + 0.05)); g.restore(); }
  });
  hangCell(k.art, face, K, -1.6, 8.2, 4.6, 4.6, 1.05);
  panel(K, -1.6, 2.2, 3.4, 4.6, 1.05, sand);
  for (const u of [-7.7, 4.5]) panel(K, u, 2.6, 1.9, 7.8, 1.05);
  // south of the porch: the house with three arched windows, white below
  const P = S[9].F;
  block(w, P, -12.6, 12.6, 20, 0.8, 13.8, YELLOW, 4.4, BONE);
  solid(b, P, -12.6, 12.6, -20, 0.8, 0, 13.8);
  box(w.lit, P, -12.6, 12.6, 1.1, 5, 0.8, 1, WHITE, false);
  for (const u of [-7, 0, 7]) { window(P, u, 5.6, 3.5, 6.3, 0.8, slim); box(w.lit, P, u - 2, u + 2, 1.3, 4.6, 1, 1.12, BONE, false); hangCell(k.art, sandwich(k), P, u, 1.6, 3.4, 2.7, 1.16); }
  for (const u of [-11.4, -3.5, 3.5, 11.4]) flutes(w.lit, P, u, 1, 5, 12.4, 0.8, 0.4, WHITE, BONE);
  yield 'south point south front';
  // the dark tower with three narrow windows, and the wall with panels of yellow and red light either side of it
  const Q = S[11].F;
  const Q2 = S[12].F;
  block(w, Q, -11.8, 1.6, 12.6, 1.2, 16.8, OCHRE, 2.9);
  solid(b, Q, -11.8, 1.6, -12.6, 1.2, 0, 16.8);
  for (const u of [-7.6, -5.1, -2.6]) hangCell(k.art, slim, Q, u, 10.6, 1.5, 4.2, 1.28);
  box(w.lit, Q, -9.1, -1.1, 9.7, 10.2, 1.2, 1.6, WHITE);
  panel(Q, -5.1, 2.2, 2.4, 6.4, 1.35);
  for (const u of [-10.9, 0.7]) box(w.lit, Q, u - 0.7, u + 0.7, 1.1, 15.2, 1.2, 1.7, BROWN, false);
  panel(Q, 5.6, 2.2, 2.1, 7.2);
  panel(Q2, 9.6, 2.2, 2.1, 7.2);
  panel(Q2, 2.6, 2.6, 7.4, 6.8, 0.14, sand);
  panel(Q2, -4.6, 2.2, 2.1, 7.2);
  panel(Q2, -9.4, 5, 2, 3, 0.14, sand);
  // the end house by the avenue: a round-headed window over a shady arcade
  const G = S[16].F;
  const gl = S[16].l / 2;
  plate(w.lit, G, [[-gl, 0], [gl, 0], [gl, H], [gl - 2.4, H], ...arc(0, H, gl - 2.4, 4.8, 0, Math.PI, 16), [-gl, H]], 0.7, YELLOW, 3, WHITE);
  const gr = arc(0, H, gl - 2, 5.2, Math.PI, 0, 16);
  for (let i = 1; i < gr.length; i++) w.lit.bar(G.p(gr[i - 1][0], gr[i - 1][1], 0.8), G.p(gr[i][0], gr[i][1], 0.8), 0.9, WHITE);
  window(G, 0, 6.6, 7.2, 7.4, 0.7);
  box(w.lit, G, -gl, gl, 5.4, 6, 0.6, 1.4, WHITE);
  const warm = k.art.cell(110, 120, archPane({ frame: '#efe6d0', cols: 3, rows: 3, fan: 5, lit: ['#ffd890', '#ff9a40'] }));
  for (const s of [-1, 1]) window(G, s * 3.4, 0.6, 3.8, 4.2, 0.7, warm);
  for (const s of [-1, 1]) { box(w.lit, G, s * 8.1 - 1.3, s * 8.1 + 1.3, 0, 5.4, 0.6, 1.2, WHITE, false); panel(G, s * 7.4, 7.4, 1.9, 2.9, 0.86, sand); }
  // the lantern on the avenue corner
  const L = new Frame(-172 - O.x, 11609.6 - O.z, G.yaw);
  box(w.lit, L, -5.6, 5.6, H - 0.5, H + 3.2, -5.6, 5.6, YELLOW, false);
  box(w.lit, L, -6.2, 6.2, H + 3.2, H + 3.8, -6.2, 6.2, WHITE);
  lantern(w, L, 0, 0, H + 3.8, 3.3, 5.6);
  yield 'south point end house';
  // toward the garage: the north porch's hip roof on four piers, an arch over a dark red panel, two more small roofs
  const V = S[43].F;
  block(w, V, -8.6, 8.6, 14, 0.4, 13.6, YELLOW, 3.4);
  solid(b, V, -8.6, 8.6, -14, 0.4, 0, 13.6);
  window(V, 0, 1.4, 6, 9.6, 0.4);
  for (const s of [-1, 1]) { flutes(w.lit, V, s * 6.6, 1.2, 1.1, 12.2, 0.4, 0.45, WHITE, BONE); }
  for (const [i, q] of [[39, 0]] as const) { block(w, S[i].F, -5.2, 5.2, 9, 0.3, 14.2, OCHRE, 2.6); solid(b, S[i].F, -5.2, 5.2, -9, 0.3, 0, 14.2); panel(S[i].F, q, 2.2, 2.4, 7.4, 0.45); }
  for (const i of [41, 45]) { const n = Math.floor(S[i].l / 6.4); for (let j = 0; j < n; j++) panel(S[i].F, (j - (n - 1) / 2) * 6.4, 2.4, j % 2 ? 4 : 2, 6.6, 0.12, j % 2 ? sand : red); }
  // the back and the south side: flat piers and quiet panels, so no wall is a blank sheet
  for (const i of [22, 23, 24, 25, 26, 27, 28, 32, 34, 36, 37]) {
    const { F, l } = S[i];
    const n = Math.floor(l / 8);
    for (let j = 0; j < n; j++) { const u = (j - (n - 1) / 2) * 8; box(w.lit, F, u - 2.9, u + 2.9, 1.8, H - 2, 0, 0.1, (i + j) % 3 ? 0xd9b878 : OCHRE, false); }
    for (let j = 0; j <= n; j++) box(w.lit, F, (j - n / 2) * 8 - 0.45, (j - n / 2) * 8 + 0.45, 0, H - 0.9, 0, 0.3, WHITE, false);
  }
  plantRoom(w.plain, ring, H, 58, 5, (x, z) => x + O.x < -188 || z + O.z > 11566, 0.04);
  yield* w.lay({ up: { glow: 0xffc97a, night: 0.6, y: 0, reach: 11 }, night: 0.14 });
}

/** A shop window behind the arcade: warm light, dark bars. */
const cells = new WeakMap<Kit, ReturnType<Kit['art']['cell']>>();
function sandwich(k: Kit): ReturnType<Kit['art']['cell']> {
  let c = cells.get(k);
  if (!c) cells.set(k, (c = k.art.cell(120, 96, (g, w, h, dark) => {
    fill(g, dark ? '#ffcf86' : '#55636a', 0, 0, w, h);
    fill(g, dark ? '#c07a34' : '#2a343a', 0, h * 0.7, w, h * 0.3);
    for (let i = 0; i <= 4; i++) fill(g, '#efe6d0', (i * w) / 4 - 3, 0, 6, h);
    for (const y of [0, 0.34, 0.95]) fill(g, '#efe6d0', 0, h * y, w, 5);
  })));
  return c;
}

/** The glass doors and the panes beside them, as they look from outside while the rooms are not there. */
const doors: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#f6cd8e' : '#4d5a5e', 0, 0, w, h);
  if (dark) for (let i = 0; i < 16; i++) fill(g, ['#fff0cc', '#ff9a4a', '#7ad0f0', '#f0508a'][i % 4], ((i + 0.3) / 16) * w, h * (0.34 + ((i * 7) % 5) * 0.06), w * 0.018, h * 0.08);
  fill(g, dark ? '#8a5a34' : '#26302f', 0, h * 0.82, w, h * 0.18);
  for (let i = 0; i <= 6; i++) fill(g, '#7a5a34', (w * i) / 6 - 4, 0, 8, h);
  for (const y of [0, 0.18, 0.975]) fill(g, '#7a5a34', 0, h * y, w, 8);
  for (let i = 0; i < 6; i++) fill(g, '#e0c890', ((i + (i % 2 ? 0.12 : 0.84)) * w) / 6, h * 0.5, 4, h * 0.2);
};

function* porch(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  const p = W.porch;
  const F = new Frame(DOOR.x - O.x, DOOR.z - O.z, yawOf(DOOR.out));
  // the wall behind the drive: the doors, a fan of glass over them, lamps and red panels beside
  const wall = k.art.cell(300, 150, doors);
  hangCell(k.art, wall, F, 0, 0.02, DOOR.half * 2 + 0.6, DOOR.h + 0.1, 0.1);
  const fan = k.art.cell(260, 130, (g, x, y, dark) => {
    g.fillStyle = '#efe6d0'; g.beginPath(); g.arc(x / 2, y, x / 2, Math.PI, 0); g.fill();
    g.fillStyle = dark ? '#ffdf94' : '#7f9298'; g.beginPath(); g.arc(x / 2, y, x / 2 - 7, Math.PI, 0); g.fill();
    g.strokeStyle = '#8a6a3c'; g.lineWidth = 4; g.beginPath();
    for (let i = 1; i < 11; i++) { const a = Math.PI * (1 + i / 11); g.moveTo(x / 2 + Math.cos(a) * x * 0.14, y + Math.sin(a) * x * 0.14); g.lineTo(x / 2 + Math.cos(a) * (x / 2 - 7), y + Math.sin(a) * (x / 2 - 7)); }
    for (const r of [0.14, 0.32]) { g.moveTo(x / 2 - x * r, y); g.arc(x / 2, y, x * r, Math.PI, 0); }
    g.stroke();
  });
  hangCell(k.art, fan, F, 0, DOOR.h + 0.1, 5.9, 2.95, 0.12);
  const red = k.art.cell(80, 140, lattice('#6e1512', '#9c3a24', '#d9b98a', '#ffb347'));
  const side = k.art.cell(140, 110, doors);
  for (const s of [-1, 1]) {
    box(w.lit, F, s * 4.3 - 0.6, s * 4.3 + 0.6, 0, p.eaves, 0, 0.5, WHITE, false);
    hangCell(k.art, side, F, s * 7.4, 0.5, 4.2, 3.4, 0.1);
    hangCell(k.art, red, F, s * 11.6, 1, 2, 4, 0.12);
    box(w.lit, F, s * 14.6 - 0.7, s * 14.6 + 0.7, 0, p.eaves, 0, 0.6, OCHRE, false);
    box(k.glow, F, s * 4.3 - 0.14, s * 4.3 + 0.14, 3.2, 3.9, 0.55, 0.8, 0xffd890);
  }
  // the roof on its columns: gable to the Boulevard, boards under it, light along every edge
  const [h, d, e, top] = [p.half, p.deep, p.eaves, p.eaves + p.rise];
  for (const s of [-1, 1]) {
    const [l0, l1, t1, t0] = s > 0 ? [[h + 0.9, e, d + 0.8], [h + 0.9, e, -0.4], [0, top, -0.4], [0, top, d + 0.8]] as const : [[-h - 0.9, e, -0.4], [-h - 0.9, e, d + 0.8], [0, top, d + 0.8], [0, top, -0.4]] as const;
    sheetOf(w.roof, F, [...l0], [...l1], [...t1], [...t0], PORCH);
    box(w.plain, F, Math.min(s * h, s * (h + 0.9)), Math.max(s * h, s * (h + 0.9)), e - 0.7, e - 0.02, 0, d + 0.6, WHITE);
    box(k.lamp, F, Math.min(s * (h + 0.9), s * (h + 0.96)), Math.max(s * (h + 0.9), s * (h + 0.96)), e - 0.2, e - 0.08, 0, d + 0.6, WARM, false);
  }
  plate(w.lit, F, [[-h, e - 0.1], [h, e - 0.1], [0, top - 0.5]], d, 0x9aa386, 0.3);
  box(w.plain, F, -h - 0.9, h + 0.9, e - 0.7, e, d - 0.3, d + 0.5, WHITE);
  for (const s of [-1, 1]) for (const [q, f, c] of [[0, w.plain, WHITE], [0.42, k.lamp, WARM]] as const) f.bar(F.p(s * (h + 0.9), e + 0.1 - q * 0.6, d + 0.75 + q * 0.2), F.p(0, top + 0.1 - q * 0.6, d + 0.75 + q * 0.2), q ? 0.1 : 0.7, c);
  box(k.lamp, F, -h, h, e - 0.78, e - 0.7, d + 0.42, d + 0.5, WARM);
  // its ceiling: cream boards, three rows of square lamps
  sheetOf(w.plain, F, [-h, e - 0.35, 0], [h, e - 0.35, 0], [h, e - 0.35, d], [-h, e - 0.35, d], 0xefe0ba);
  for (let i = 0; i < 6; i++) for (const u of [-11.4, 0, 11.4]) { box(w.plain, F, u - 1.3, u + 1.3, e - 0.5, e - 0.36, 4 + i * 6.4 - 1.3, 4 + i * 6.4 + 1.3, OCHRE); box(k.lamp, F, u - 0.95, u + 0.95, e - 0.54, e - 0.5, 4 + i * 6.4 - 0.95, 4 + i * 6.4 + 0.95, 0xffe6b4); }
  for (const u of [-6, 6]) box(w.plain, F, u - 0.35, u + 0.35, e - 0.75, e - 0.35, 0, d, WHITE);
  // columns in pairs on brick feet, clear of the lanes
  for (const u of [-h + 0.8, -6, 6, h - 0.8]) for (const v of [9.4, 24.4, d - 1.2]) {
    const [x, z] = F.g(u, v);
    if (blocked(x + O.x, z + O.z, 1.3)) continue;
    box(w.plain, F, u - 1, u + 1, 0, 1.3, v - 1, v + 1, BRICK, false);
    box(w.plain, F, u - 1.1, u + 1.1, 1.3, 1.5, v - 1.1, v + 1.1, WHITE);
    for (const a of [-0.45, 0.45]) { const [px, pz] = F.g(u + a, v); w.plain.post(px, pz, 0.36, 1.5, e - 1.1, WHITE, 10, 0.3); }
    box(w.plain, F, u - 1, u + 1, e - 1.1, e - 0.7, v - 0.7, v + 0.7, WHITE);
    solid(b, F, u - 1.05, u + 1.05, v - 1.05, v + 1.05, 0, e);
  }
  yield* w.lay({ up: { glow: 0xffd48a, night: 0.52, y: 0, reach: 14 }, night: 0.28 });
  const paved = new Faces();
  paved.flat(([[-h - 1, 0.1], [h + 1, 0.1], [h + 1, d + 3], [-h - 1, d + 3]] as const).map(([u, v]) => F.g(u, v)), PAVED_Y, true, 0xffffff, 0.7);
  paved.mesh(b, forecourt(b, '#b98f6c', '#8f6a4c'), false);
  // the valets' stand, two benches, box trees in pots
  box(k.plain, F, 9, 10.7, 0, 1.12, 2.6, 3.2, 0x6b4426);
  box(k.plain, F, 8.9, 10.8, 1.12, 1.18, 2.5, 3.3, 0x2a211b);
  solid(b, F, 8.9, 10.8, 2.5, 3.3, 0, 1.18);
  for (const u of [-9.6, 14]) {
    box(k.plain, F, u - 0.9, u + 0.9, 0.42, 0.5, 1.2, 1.7, 0x5a3b26);
    box(k.plain, F, u - 0.9, u + 0.9, 0.52, 0.98, 1.08, 1.16, 0x5a3b26);
    for (const s of [-0.75, 0.75]) box(k.plain, F, u + s - 0.05, u + s + 0.05, 0, 0.42, 1.2, 1.7, 0x2a2624);
    solid(b, F, u - 0.95, u + 0.95, 1.05, 1.75, 0, 0.5);
    b.seat({ kind: 'bench', x: F.g(u, 1.45)[0], y: 0, z: F.g(u, 1.45)[1], h: 0.5, yaw: F.yaw, furniture: true, reach: 1.5 });
  }
  for (const u of [-5.4, 5.4]) {
    const [x, z] = F.g(u, 1.6);
    k.plain.post(x, z, 0.34, 0, 0.7, 0x9c4c2c, 14, 0.46);
    for (let q = 0; q < 6; q++) { const [a, c] = [(q / 6) * Math.PI - Math.PI / 2, ((q + 1) / 6) * Math.PI - Math.PI / 2]; k.plain.post(x, z, Math.max(0.01, Math.cos(a) * 0.5), 1.2 + Math.sin(a) * 0.55, 1.2 + Math.sin(c) * 0.55, [0x3f7436, 0x4a8040, 0x447a3b][q % 3], 12, Math.max(0.01, Math.cos(c) * 0.5)); }
    b.collider(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 1.6, true);
  }
  const talks = (u: number, v: number, yaw: number) => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose: 'talk' as const });
  standers(b, 'sp-drive', [talks(9.8, 1.9, 0), talks(8, 3.4, -0.9), talks(-7.4, 2.6, 0.4), talks(-6.6, 3.2, -2.6), talks(-12.4, 6, 1.2)]);
  b.light(0xffc87a, 11, 30, ...F.p(0, 5.2, 9), 0);
  yield 'south point porch';
}

function* sign(w: Works): Generator<string> {
  const { b, k } = w;
  const { x, z, half, deep, h } = W.pylon;
  const F = new Frame(x - O.x, z - O.z, 0);
  const f = w.plain;
  const red = k.art.cell(70, 130, lattice('#6e1512', '#9c3a24', '#d9b98a', '#ffb347'));
  const screen = k.art.cell(400, 230, (g, x2, y2, dark) => {
    fill(g, dark ? '#0a0d1c' : '#151a2a', 0, 0, x2, y2);
    fill(g, '#7a0f1e', 0, 0, x2, y2 * 0.3);
    type(g, 'TONIGHT IN THE SHOWROOM', x2 / 2, y2 * 0.15, x2 * 0.88, y2 * 0.16, { color: '#ffd890' });
    type(g, 'THE NINE LIVES BAND', x2 / 2, y2 * 0.48, x2 * 0.9, y2 * 0.24, { font: "900 100px 'Arial Black', Arial", color: '#ff5a5a' });
    type(g, 'BINGO EVERY 2 HOURS', x2 / 2, y2 * 0.72, x2 * 0.8, y2 * 0.15, { color: '#ffffff' });
    type(g, 'BOWLING UPSTAIRS', x2 / 2, y2 * 0.89, x2 * 0.7, y2 * 0.13, { color: '#8ad0ff' });
  });
  const letters = k.art.cell(360, 160, (g, x2, y2, dark) => {
    fill(g, dark ? '#fff4d8' : '#f2ecdc', 0, 0, x2, y2);
    for (const [i, t] of ['PRIME RIB DINNER', 'ALL SHRIMP  ALL NIGHT', 'HORSES WELCOME'].entries()) { fill(g, '#b9ae98', 0, ((i + 1) * y2) / 3 - 2, x2, 3); type(g, t, x2 / 2, y2 * (0.17 + i * 0.333), x2 * 0.92, y2 * 0.22, { font: "bold 100px 'Arial Narrow', Arial", color: '#16161a' }); }
  });
  // the foot: a gate of brown stone, a red panel in each leg
  for (const s of [-1, 1]) { box(f, F, Math.min(s * 2.4, s * half), Math.max(s * 2.4, s * half), 0, 9.8, -deep, deep, BROWN, false); solid(b, F, Math.min(s * 2.4, s * half), Math.max(s * 2.4, s * half), -deep, deep, 0, 9.8); }
  const gate: P2[] = [[-2.4, 9.8], [-2.4, 4.6], ...arc(0, 4.6, 2.4, 2.4, Math.PI, 0, 12), [2.4, 9.8]];
  for (let i = 2; i < gate.length - 1; i++) { const [p, q] = [gate[i - 1], gate[i]]; f.quad(F.p(p[0], p[1], deep), F.p(q[0], q[1], deep), F.p(q[0], 9.8, deep), F.p(p[0], 9.8, deep), BROWN, 0, 0, 0, 0); f.quad(F.p(q[0], q[1], -deep), F.p(p[0], p[1], -deep), F.p(p[0], 9.8, -deep), F.p(q[0], 9.8, -deep), BROWN, 0, 0, 0, 0); f.quad(F.p(p[0], p[1], -deep), F.p(q[0], q[1], -deep), F.p(q[0], q[1], deep), F.p(p[0], p[1], deep), OCHRE, 0, 0, 0, 0); }
  box(f, F, -half - 0.2, half + 0.2, 0, 1.2, -deep - 0.2, -deep, OCHRE, false);
  box(f, F, -half - 0.4, half + 0.4, 9.8, 10.6, -deep - 0.4, deep + 0.4, WHITE);
  box(f, F, -half + 0.5, half - 0.5, 10.6, 23, -deep + 0.1, deep - 0.1, 0x33251c, false);
  box(f, F, -half - 0.1, half + 0.1, 23, 23.7, -deep - 0.3, deep + 0.3, WHITE);
  box(f, F, -half, half, 23.7, 28.2, -deep, deep, 0x5b2a1c, false);
  box(f, F, -half - 0.4, half + 0.4, 28.2, h, -deep - 0.4, deep + 0.4, WHITE);
  solid(b, F, -half, half, -deep, deep, 9.8, h);
  for (const q of [0, 2]) {
    const X = F.turn(0, 0, q);
    for (const s of [-1, 1]) hangCell(k.art, red, X, s * 5.1, 2.4, 2.5, 5.4, deep + 0.06);
    hangCell(k.art, letters, X, 0, 11.2, 12.4, 4.4, deep);
    hangCell(k.art, screen, X, 0, 16.2, 12.6, 6.3, deep);
    name(k, X, 0, 25.9, deep, 13.6, 3.9, 0.25, 0xfff6e8, RED, k.glow);
    for (const [y, o] of [[10.7, 0.45], [23.8, 0.35], [28.1, 0.45]] as const) box(k.lamp, X, -half, half, y, y + 0.1, deep + o - 0.08, deep + o, WARM, false);
  }
  yield* w.lay({ night: 0.34 });
  yield 'south point sign';
}

function* yard(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  deck(b, near(W.yard, O));
  // the low houses between tower and pool: a white cornice, glass to the deck
  for (const r of W.low) {
    const ring = near(r, O);
    w.lit.prism(ring, 0, 6.2, YELLOW, false, 0xc2b9a6);
    footprintColliders(b, ring, 0, 6.2);
    belt(w.lit, ring, 0, 0.8, 0.08, OCHRE);
    belt(w.lit, ring, 5.6, 6.6, 0.4, WHITE);
    for (const { F, l } of sides(ring)) for (let j = 0; j < Math.floor(l / 5); j++) hangCell(k.art, sandwich(k), F, (j - (Math.floor(l / 5) - 1) / 2) * 5, 1, 3.8, 3.2, 0.1);
  }
  const rings = W.pools.map((r) => smooth(near(r, O), 5));
  pool(b, 'South Point pool', rings);
  yield 'south point pool';
  // the spa: a round step up, warm water
  const spa = Array.from({ length: 20 }, (_, i): P2 => [-388.6 - O.x + Math.cos((i / 20) * Math.PI * 2) * 2.5, 11513.6 - O.z + Math.sin((i / 20) * Math.PI * 2) * 2.5]);
  pool(b, 'South Point spa', [spa], { water: 0x62d2dc, rim: 0xc9a77a, y: 0.42 });
  // the round bar under its pointed tile roof
  const { x, z, r } = W.bar;
  const [bx, bz] = [x - O.x, z - O.z];
  w.plain.post(bx, bz, 2.7, 0, 1.12, BRICK, 20);
  w.plain.post(bx, bz, 2.95, 1.12, 1.2, 0x4a3524, 20);
  k.plain.post(bx, bz, 0.9, 1.2, 2.6, 0x6b4a30, 12);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.plain.post(bx + Math.cos(a) * 0.98, bz + Math.sin(a) * 0.98, 0.06, 1.5 + (i % 2) * 0.5, 1.8 + (i % 2) * 0.5, [0xc87a2a, 0x3a7a4a, 0xd8d0c0, 0x8a2a2a][i % 4], 6); }
  b.collider(bx - 2.4, bx + 2.4, bz - 2.4, bz + 2.4, 0, 1.2, true);
  for (let i = 0; i < 10; i++) {
    const [a, c] = [(i / 10) * Math.PI * 2, ((i + 1) / 10) * Math.PI * 2];
    const at = (q: number, R: number): P2 => [bx + Math.cos(q) * R, bz + Math.sin(q) * R];
    const [p, q] = [at(a, r), at(c, r)];
    w.roof.tri([q[0], 3, q[1]], [p[0], 3, p[1]], [bx, 5.9, bz], PORCH);
    w.roof.tri([p[0], 3, p[1]], [q[0], 3, q[1]], [bx, 5.9, bz], 0x8a6a4c);
    if (i % 2) continue;
    const [px, pz] = at(a, r - 0.9);
    w.plain.post(px, pz, 0.12, 0, 3.4, 0x6b4a30, 8);
    b.collider(px - 0.14, px + 0.14, pz - 0.14, pz + 0.14, 0, 3, true);
    const [sx, sz] = at(a + 0.32, 3.6);
    k.plain.post(sx, sz, 0.05, 0, 0.72, 0x3a3532, 6);
    k.plain.post(sx, sz, 0.2, 0.72, 0.8, 0x8a2a22, 12);
    b.seat({ kind: 'stool', x: sx, y: 0, z: sz, h: 0.8, yaw: Math.atan2(bx - sx, bz - sz), furniture: true, reach: 1.4 });
  }
  b.shopSpots.push({ kind: 'bar', catalog: 'spt-pool', position: b.toWorld(bx - 2.2, 0, bz - 3.5), end: b.toWorld(bx + 2.2, 0, bz - 3.5), radius: 1.8, label: 'The Pool Bar (South Point)', hint: 'a piña colada, two fish tacos' });
  yield 'south point pool bar';
  // cabanas along the south wall: white frames, striped cloth, a sofa each
  const cab = new Frame(-385 - O.x, 11574.8 - O.z, Math.PI + 0.036);
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) * 5.6;
    if (Math.abs(cab.g(u, 0)[0] + O.x + 413) < 6) continue;
    for (const [a, c] of [[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]]) { const [px, pz] = cab.g(u + a, c); w.plain.post(px, pz, 0.09, 0, 2.7, WHITE, 6); b.collider(px - 0.1, px + 0.1, pz - 0.1, pz + 0.1, 0, 2.7, true); }
    box(w.plain, cab, u - 2.2, u + 2.2, 2.7, 2.95, -1.8, 1.8, WHITE);
    for (let j = 0; j < 8; j++) box(w.plain, cab, u - 2.2 + j * 0.55, u - 1.65 + j * 0.55, 2.35, 2.7, 1.72, 1.8, j % 2 ? WHITE : 0xa3322a, false);
    box(w.plain, cab, u - 2.05, u + 2.05, 0.2, 2.7, -1.7, -1.62, 0xe6d6b4);
    box(w.plain, cab, u - 1.4, u + 1.4, 0.05, 0.42, -1.4, -0.5, 0xd9c6a0);
    box(w.plain, cab, u - 1.4, u + 1.4, 0.42, 0.85, -1.5, -1.25, 0xd9c6a0);
    const [sx, sz] = cab.g(u, -0.85);
    b.seat({ kind: 'lounger', x: sx, y: 0, z: sz, h: 0.42, yaw: cab.yaw, furniture: true, reach: 1.6 });
  }
  const beds: [number, number, number, boolean?][] = [];
  for (let i = 0; i < 9; i++) beds.push([-397 + i * 5.2 - O.x, 11518.8 - O.z + (i % 2) * 0.4, 0, i % 2 === 0]);
  for (let i = 0; i < 5; i++) beds.push([-392 + i * 5 - O.x, 11560.4 - O.z - (i % 2) * 0.5, Math.PI, i % 2 === 1]);
  for (let i = 0; i < 4; i++) beds.push([-349.6 - O.x, 11529 + i * 4.6 - O.z, -Math.PI / 2, i % 2 === 0]);
  for (let i = 0; i < 3; i++) beds.push([-400.6 - O.x, 11527 + i * 4.4 - O.z, Math.PI / 2, i === 1]);
  loungers(w, beds, 0xf0e8d6, 0xa3322a);
  sitters(b, (s) => s.kind === 'lounger' || s.kind === 'stool', (i) => i % 3 === 1);
  // a wall round it all, white on ochre, with a hedge inside
  const wall: P2[] = [[-425, 11512], [-424, 11581.6], [-346.4, 11579.6]];
  for (let i = 1; i < wall.length; i++) {
    const [p, q] = [wall[i - 1], wall[i]].map(([a, c]) => [a - O.x, c - O.z] as const);
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const X = new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[0] - p[0], q[1] - p[1]) + Math.PI / 2);
    box(w.plain, X, -l / 2, l / 2, 0, 2.5, -0.15, 0.15, YELLOW, false);
    box(w.plain, X, -l / 2, l / 2, 2.5, 2.7, -0.25, 0.25, WHITE);
    for (let u = -l / 2; u <= l / 2 + 0.1; u += l / Math.round(l / 6)) box(w.plain, X, u - 0.3, u + 0.3, 0, 2.95, -0.3, 0.3, WHITE);
    solid(b, X, -l / 2, l / 2, -0.2, 0.2, 0, 2.7);
  }
  yield* w.lay({ up: { glow: 0xffc97a, night: 0.4, y: 0, reach: 6 }, night: 0.22 });
  // what grows: date palms in the yard, palms and trees before the casino, a bed round the road sign
  const rows: number[] = [];
  for (const [px, pz, h] of [[-400, 11514, 7.4], [-385, 11513.4, 6.8], [-372, 11512.8, 7.6], [-356, 11512.4, 7], [-341, 11516.6, 6.2], [-347.6, 11523, 7.2], [-421, 11520, 7], [-421.4, 11534, 7.6], [-420.6, 11546, 6.6], [-399, 11545, 7.8], [-389, 11551.6, 7], [-358, 11550, 7.4], [-362, 11561, 6.8], [-403, 11566, 6.6]] as const) rows.push(DATE, px, pz, h);
  for (let i = 0; i < 24; i++) rows.push(SHRUB, -423, 11514.6 + i * 2.7, 0.7);
  for (let i = 0; i < 26; i++) rows.push(SHRUB, -409 + i * 2.9, 11510.7, 0.55);
  const D = new Frame(DOOR.x, DOOR.z, yawOf(DOOR.out));
  for (const s of [-1, 1]) for (const v of [8, 17, 26, 35, 44]) { const [px, pz] = D.g(s * 21, v); rows.push(FAN, px, pz, 10 + ((v * 7) % 5) * 0.6); }
  for (const pz of [11396, 11403, 11417, 11421]) rows.push(LEAF, -156.4, pz, 4.4);
  for (const pz of [11428, 11434, 11446]) rows.push(LEAF, -157, pz, 4.2);
  for (let i = 0; i < 10; i++) rows.push(i % 3 ? SHRUB : LEAF, -157.6, 11541.4 + i * 4.3, i % 3 ? 0.8 : 4.4);
  for (let i = 0; i < 22; i++) rows.push(HEDGE, -155.4, 11394.6 + i * 1.35, 0);
  for (const [px, pz] of [[-33, 11444.6], [-9.6, 11450], [-36, 11450.4], [-7.4, 11444.4]] as const) rows.push(FAN, px, pz, 8.6);
  for (let i = 0; i < 12; i++) rows.push(SHRUB, -31.4 + i * 1.95, 11444.6 + (i % 2) * 6.2, 0.62);
  yield* plant(b, rows, O, blocked);
  yield 'south point grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* tower(w);
  yield* casino(w);
  yield* porch(w, blocked);
  yield* sign(w);
  yield* yard(w, blocked);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 176000, geometryMB: 10, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
