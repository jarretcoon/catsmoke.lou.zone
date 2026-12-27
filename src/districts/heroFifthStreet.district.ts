// The Historic Fifth Street School: white walls and red clay roofs from 1936. The gymnasium with its curved gable and three arches on Fourth Street, the old
// door under two arches by the Boulevard, walks on wooden posts round the courtyard, brick planters under the trees. Numbers: fifthStreetPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/downtownEastCatalogs.ts';
import { words } from './boneyardKit.ts';
import { boxOf, clad, flagpole, pierced, raised, sash, shade, slope, snug, steps, surround } from './civicKit.ts';
import type { Hole } from './civicKit.ts';
import * as S from './fifthStreetPlan.ts';
import type { Box } from './fifthStreetPlan.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, leafPaint, sheetOf, solid, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { clearing, lanes } from './laneClear.ts';
import { SANS, SCRIPT, SERIF, disc, fill, type } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';
import { LEAF, plant } from './plantingKit.ts';
import { plazaFloor, plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const ME = S.SCHOOL;
const { GYM, PORCH, COURT, EAST, NORTH, SOUTH, BAR, STUB, HALL, WALK, PASS, GAP, OLD_DOOR, STEP } = S;
const [WHITE, CLAY, WOOD, BOARDS] = [0xf3efe6, 0xee8a62, 0x7f5844, 0x63483a];
/** The clay seen on edge: along the eaves, up the gables, on the ridge. */
const EDGE = 0xb4603f;
const frame = (): Frame => new Frame(ME.frame.x - ME.origin.x, ME.frame.z - ME.origin.z, ME.frame.yaw);
/** The way a wall looks: south, east, north, west. */
type Way = 0 | 1 | 2 | 3;

/** Everything of the school while it is built. */
class School {
  readonly F = frame();
  readonly white = new Faces();
  readonly tiles = new Faces();
  readonly brick = new Faces();
  readonly k: Kit;
  readonly b: DistrictBuilder;
  readonly cells: Record<'w' | 's' | 'f' | 'd', Cell>;
  constructor(b: DistrictBuilder) {
    this.b = b;
    this.k = Kit.of(b, 'block');
    const { art } = this.k;
    this.cells = {
      w: art.cell(150, 98, pair),
      s: art.cell(74, 98, sash('#f4f1ea', 3, 4, { pane: '#93a9b4' })),
      f: art.cell(220, 190, french),
      d: art.cell(90, 180, shut),
    };
  }
  /** The frame of a wall that looks `way` at `line`, from a0 to a1 (u for south and north, v for east and west), and where a place on it lies in that frame. */
  side(way: Way, line: number, a0: number, a1: number): { G: Frame; h: number; x: (a: number) => number } {
    const m = (a0 + a1) / 2;
    const G = way % 2 ? this.F.turn(line, m, way) : this.F.turn(m, line, way);
    return { G, h: (a1 - a0) / 2, x: (a) => (way === 0 || way === 3 ? a - m : m - a) };
  }
  /** A white wall with windows (w: a pair, s: one), glass doors (f), plain doors (d) and arches to walk through (a). */
  wall(way: Way, line: number, a0: number, a1: number, top: number, list: readonly (readonly [number, 'w' | 's' | 'f' | 'd' | 'a'])[] = [], y0 = 0): void {
    const { G, h, x } = this.side(way, line, a0, a1);
    const size = { w: [2.3, 0.95, 2.45], s: [1.12, 0.95, 2.45], f: [3.1, 0.06, 2.72], d: [1.1, 0.03, 2.23], a: [PASS.w, 0, 2.72] } as const;
    const holes = list.map(([a, kind]): Hole => ({ u: x(a), w: size[kind][0], y0: size[kind][1], y1: size[kind][2], arch: kind === 'a' }));
    pierced(this.white, G, -h, h, y0, top, holes, 0, WHITE, 0.16, shade(WHITE, 0.94));
    list.forEach(([, kind], i) => {
      if (kind === 'a') return surround(this.white, G, holes[i], 0.16, 0, 0.05, shade(WHITE, 1.03));
      const q = holes[i];
      hangCell(this.k.art, this.cells[kind], G, q.u, q.y0, q.w, q.y1 - q.y0, -0.12);
      if (kind === 'w' || kind === 's') boxOf(this.white, G, q.u - q.w / 2 - 0.08, q.u + q.w / 2 + 0.08, q.y0 - 0.1, q.y0, -0.05, 0.07, shade(WHITE, 0.95));
    });
  }
  /** A roof of clay tiles over a box, its ridge along u or v, its boards seen from below. */
  roof([u0, u1, v0, v1]: Box, along: 'u' | 'v', eave: number, ridge: number, o: { over?: number; low?: boolean; high?: boolean } = {}): void {
    const { F, tiles, k } = this;
    const { over = 0.6 } = o;
    const [a0, a1, c0, c1] = along === 'u' ? [u0, u1, v0, v1] : [v0, v1, u0, u1];
    const mid = (c0 + c1) / 2;
    const half = (c1 - c0) / 2;
    const y = eave - (over * (ridge - eave)) / half;
    const [e0, e1] = [a0 - (o.low ? 0.35 : 0), a1 + (o.high ? 0.35 : 0)];
    const at = (a: number, c: number, h: number): P3 => (along === 'u' ? [a, h, c] : [c, h, a]);
    for (const s of [1, -1]) {
      const c = mid + s * (half + over);
      // (from outside a south slope's left end is the west one, an east slope's the south one)
      const [l, r] = (along === 'u') === s > 0 ? [e0, e1] : [e1, e0];
      const [low, high]: [P3, P3][] = [[at(l, c, y + 0.14), at(r, c, y + 0.14)], [at(l, mid, ridge + 0.14), at(r, mid, ridge + 0.14)]];
      slope(tiles, F, low, high, CLAY);
      k.plain.quad(F.p(...at(r, c, y)), F.p(...at(l, c, y)), F.p(...at(l, mid, ridge)), F.p(...at(r, mid, ridge)), BOARDS, 0, 0, 0, 0);
      k.plain.quad(F.p(...at(l, c, y)), F.p(...at(r, c, y)), F.p(...low[1]), F.p(...low[0]), EDGE, 0, 0, 0, 0);
    }
    k.plain.bar(F.p(...at(e0, mid, ridge + 0.16)), F.p(...at(e1, mid, ridge + 0.16)), 0.24, EDGE);
    // the ends: a white gable, a row of tiles up its edge
    for (const [on, a, e, out] of [[o.low, a0, e0, -1], [o.high, a1, e1, 1]] as const) {
      if (!on) continue;
      const flip = (along === 'u') === out > 0; // does c grow to the viewer's left?
      const pts: P2[] = flip ? [[c1, eave], [c0, eave], [mid, ridge]] : [[c0, eave], [c1, eave], [mid, ridge]];
      this.white.fan(pts.map(([c, h]) => F.p(...at(a, c, h))), pts.map(([c, h]) => [flip ? -c : c, h] as const), WHITE);
      for (const s of [1, -1]) k.plain.bar(F.p(...at(e, mid + s * (half + over), y + 0.08)), F.p(...at(e, mid, ridge + 0.1)), 0.2, EDGE);
    }
  }
  /** The edge of a walk under a roof: posts with their brackets, the beam, the rafters' feet back to the wall `deep` behind. `rise`: how much the roof climbs a metre. */
  walk(way: Way, line: number, a0: number, a1: number, eave: number, rise: number, o: { deep?: number; first?: boolean; last?: boolean } = {}): void {
    const { deep = WALK, first = true, last = true } = o;
    const { G, h } = this.side(way, line, a0, a1);
    const P = this.k.plain;
    const n = Math.max(1, Math.round((h * 2) / 3.1));
    for (let i = first ? 0 : 1; i <= (last ? n : n - 1); i++) {
      const u = Math.max(-h + 0.13, Math.min(h - 0.13, -h + (i * h * 2) / n));
      box(P, G, u - 0.12, u + 0.12, 0.05, eave - 0.46, -0.27, -0.03, WOOD, false);
      box(P, G, u - 0.16, u + 0.16, 0, 0.12, -0.31, 0.01, 0xa39b8e, false);
      box(P, G, u - 0.46, u + 0.46, eave - 0.46, eave - 0.28, -0.25, -0.05, shade(WOOD, 0.9));
      const [x, z] = G.g(u, -0.15);
      this.b.collider(x - 0.13, x + 0.13, z - 0.13, z + 0.13, 0, eave, true);
    }
    box(P, G, -h, h, eave - 0.28, eave - 0.02, -0.26, -0.04, WOOD);
    const m = Math.round((h * 2) / 0.95);
    for (let i = 0; i <= m; i++) {
      const u = -h + 0.05 + (i * (h * 2 - 0.1)) / m;
      P.bar(G.p(u, eave - 0.05 - 0.5 * rise, 0.5), G.p(u, eave - 0.05 + deep * rise, -deep), 0.1, shade(WOOD, 0.85));
    }
  }
}

/** Two windows with white bars in one opening. */
const pair: Paint = (g, w, h, dark) => {
  const one = sash('#f4f1ea', 3, 4, { pane: '#93a9b4' });
  one(g, w / 2, h, dark);
  g.save();
  g.translate(w / 2, 0);
  one(g, w / 2, h, dark);
  g.restore();
};
/** Four glass doors under four lights; a card on the glass says who goes in. */
const french: Paint = (g, w, h, dark) => {
  fill(g, '#f4f1ea', 0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const x = (w * i) / 4;
    g.save();
    g.translate(x, 0);
    sash('#f4f1ea', 2, 2, { pane: '#a5b7bf' })(g, w / 4, h * 0.22, dark);
    g.translate(0, h * 0.23);
    sash('#e9e5dc', 2, 5, { pane: '#8fa3ad' })(g, w / 4, h * 0.77, dark);
    g.restore();
  }
  fill(g, '#fdfbf4', w * 0.29, h * 0.5, w * 0.17, h * 0.17);
  ['CLASS', 'IN SESSION', 'please wait outside'].forEach((t, i) => type(g, t, w * 0.375, h * (0.54 + i * 0.045), w * 0.14, h * 0.034, { font: SANS, color: '#7a2a1c' }));
};
const shut: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#7c5138' : '#7a4a30', 0, 0, w, h);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
    g.strokeStyle = 'rgba(30,14,8,0.55)';
    g.lineWidth = 3;
    g.strokeRect(w * (0.12 + i * 0.4), h * (0.06 + j * 0.31), w * 0.34, h * 0.26);
  }
  fill(g, '#f3efe4', w * 0.2, h * 0.38, w * 0.6, h * 0.12);
  type(g, 'STUDIO', w / 2, h * 0.415, w * 0.44, h * 0.045, { font: SANS, color: '#5a2a1a' });
  type(g, 'ask at the coffee cart', w / 2, h * 0.468, w * 0.54, h * 0.028, { font: SANS, color: '#5a2a1a' });
  disc(g, '#d8b45a', w * 0.88, h * 0.55, w * 0.04);
};

const schools = new WeakMap<DistrictBuilder, School>();
const school = (b: DistrictBuilder): School => {
  let s = schools.get(b);
  if (!s) schools.set(b, (s = new School(b)));
  return s;
};
/** Every `step` metres from a to c, leaving out what `skip` says. */
const every = (a: number, c: number, step: number, skip: (x: number) => boolean = () => false): number[] => {
  const n = Math.max(1, Math.floor((c - a) / step));
  return Array.from({ length: n }, (_, i) => a + ((c - a) * (i + 0.5)) / n).filter((x) => !skip(x));
};

/** The line of the gymnasium's gable from left to right round its middle: shoulders, then a long low curve. */
const curve = (half: number): P2[] => [[-half, 7], [-half + 2.2, 7], [-half + 2.2, 7.3], ...Array.from({ length: 19 }, (_, i): P2 => {
  const t = (i / 18) * 2 - 1;
  return [t * (half - 2.4), 7.45 + 2.45 * (1 - t * t)];
}), [half - 2.2, 7.3], [half - 2.2, 7], [half, 7]];

function* gym(b: DistrictBuilder): Generator<string> {
  const q = school(b);
  const { F, k, white, tiles } = q;
  const [u0, u1, v0, v1] = GYM;
  const vm = (v0 + v1) / 2;
  const half = (v1 - v0) / 2;
  const line = curve(half);
  const [top, back] = [q.side(3, u0, v0, v1), q.side(1, u1, v0, v1)];
  const gable = (G: Frame, holes: readonly Hole[]): void => {
    pierced(white, G, -half, half, 0, 7, holes, 0, WHITE, 0.16);
    const up = line.filter(([, y]) => y > 7);
    for (let i = 1; i < up.length; i++) {
      const [p, r] = [up[i - 1], up[i]];
      if (r[0] - p[0] < 0.01) continue;
      white.quad(G.p(p[0], 7, 0), G.p(r[0], 7, 0), G.p(r[0], r[1], 0), G.p(p[0], p[1], 0), WHITE);
      white.place([[p[0], 7], [r[0], 7], [r[0], r[1]], [p[0], p[1]]]);
      white.quad(G.p(r[0], 7, -0.45), G.p(p[0], 7, -0.45), G.p(p[0], p[1], -0.45), G.p(r[0], r[1], -0.45), shade(WHITE, 0.9), 0, 1, 0, 1);
    }
    // its coping, a moulding under it
    for (let i = 1; i < line.length; i++) {
      const [p, r] = [line[i - 1], line[i]];
      const l = Math.hypot(r[0] - p[0], r[1] - p[1]);
      if (l < 0.01) continue;
      const n: P2 = [-(r[1] - p[1]) / l, (r[0] - p[0]) / l];
      const g = (s: P2, o: number, v: number): P3 => G.p(s[0] + n[0] * o, s[1] + n[1] * o, v);
      white.quad(g(p, -0.14, 0.12), g(r, -0.14, 0.12), g(r, 0.1, 0.12), g(p, 0.1, 0.12), shade(WHITE, 1.03), 0, l, 0, 0.24);
      white.quad(g(p, 0.1, 0.12), g(r, 0.1, 0.12), g(r, 0.1, -0.5), g(p, 0.1, -0.5), WHITE, 0, l, 0, 0.6);
      white.quad(g(r, -0.14, 0.12), g(p, -0.14, 0.12), g(p, -0.14, 0), g(r, -0.14, 0), shade(WHITE, 0.8), 0, l, 0, 0.12);
    }
    const sun = k.art.cell(120, 120, vent);
    hangCell(k.art, sun, G, 0, 7.82, 1.7, 1.7, 0.02);
  };
  gable(top.G, [-13.4, -10.2, 11.2, 13.9].map((u) => ({ u, w: 1.1, y0: 1.3, y1: 3.1 })));
  for (const u of [-13.4, -10.2, 11.2, 13.9]) hangCell(k.art, q.cells.s, top.G, u, 1.3, 1.1, 1.8, -0.12);
  gable(back.G, []);
  yield 'school gymnasium gables';
  // GYMNASIUM in its sunk frieze over the porch
  const T = top.G;
  const mid = top.x((PORCH[2] + PORCH[3]) / 2);
  boxOf(white, T, mid - 4.3, mid + 4.3, 7.62, 7.69, 0, 0.09, WHITE);
  boxOf(white, T, mid - 4.3, mid + 4.3, 6.62, 6.69, 0, 0.09, WHITE);
  raised(k, T, words('GYMNASIUM', '400 #px Georgia, serif', 6.8, 0.58, 0.32, 300), mid, 7.14, 0.01, 0.07, 0xb3a993, 0x82796a, k.plain);
  const scroll = k.art.cell(60, 80, (g, w, h) => {
    g.strokeStyle = '#b9b0a0';
    g.lineCap = 'round';
    for (const [c, d] of [['#b9b0a0', 0], ['#f8f5ee', -2.5]] as const) {
      g.strokeStyle = c;
      g.lineWidth = 6;
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 3.2;
        const r = w * (0.36 - i * 0.0075);
        g.lineTo(w * 0.52 + Math.cos(a + 1) * r + d, h * 0.45 + Math.sin(a + 1) * r * 1.15 + d);
      }
      g.stroke();
    }
  });
  for (const s of [-1, 1]) hangCell(k.art, scroll, T, mid + s * 5.2, 6.6, 0.85, 1.1, 0.03);
  // stepped finials at the four corners
  for (const u of [u0 + 0.75, u1 - 0.75]) for (const v of [v0 + 0.7, v1 - 0.7]) {
    const at = F.at(u, v);
    for (const [r, y0, y1] of [[0.95, 6.2, 7.75], [1.08, 7.75, 7.95], [0.72, 7.95, 8.25], [0.5, 8.25, 8.5], [0.3, 8.5, 8.75]]) {
      boxOf(white, at, -r, r, y0, y1, -r, r, WHITE);
      wall(white, at, r, -r, -r, -r, y0, y1, WHITE);
    }
    k.plain.post(at.x, at.z, 0.24, 8.75, 9.25, WHITE, 8, 0.04);
  }
  // the long sides: high windows, an iron balcony in the middle of the south one; clay tiles over them, a white vault between
  for (const [way, line2] of [[0, v1], [2, v0]] as const) {
    const s = q.side(way, line2, u0, u1);
    const holes: Hole[] = [-8.6, -6, 5.6, 8.2].map((u) => ({ u, w: 1.5, y0: 3.4, y1: 5.2 }));
    if (way === 0) holes.push({ u: 0, w: 1.7, y0: 2.7, y1: 5.2, arch: true });
    pierced(white, s.G, -s.h, s.h, 0, 6.3, holes, 0, WHITE, 0.18);
    for (const o of holes) hangCell(k.art, o.arch ? q.cells.f : q.cells.s, s.G, o.u, o.y0, o.w, o.y1 - o.y0, -0.14);
    if (way === 0) {
      box(k.plain, s.G, -1.4, 1.4, 2.5, 2.62, 0, 0.8, WOOD);
      for (let i = 0; i <= 16; i++) k.metal.bar(s.G.p(-1.35 + i * 0.169, 2.62, 0.75), s.G.p(-1.35 + i * 0.169, 3.45, 0.75), 0.03, 0x26221f);
      k.metal.bar(s.G.p(-1.38, 3.47, 0.75), s.G.p(1.38, 3.47, 0.75), 0.05, 0x26221f);
      for (const e of [-1.38, 1.38]) k.metal.bar(s.G.p(e, 3.47, 0), s.G.p(e, 3.47, 0.75), 0.05, 0x26221f);
      surround(white, s.G, holes[4], 0.2, 0, 0.06, shade(WHITE, 1.03));
    }
    slope(tiles, s.G, [[-s.h + 0.4, 6.15, 0.6], [s.h - 0.4, 6.15, 0.6]], [[-s.h + 0.4, 8.1, -4.6], [s.h - 0.4, 8.1, -4.6]], CLAY);
    k.plain.quad(s.G.p(s.h - 0.4, 6.0, 0.6), s.G.p(-s.h + 0.4, 6.0, 0.6), s.G.p(-s.h + 0.4, 6.3, -0.1), s.G.p(s.h - 0.4, 6.3, -0.1), BOARDS, 0, 0, 0, 0);
    k.plain.quad(s.G.p(-s.h + 0.4, 6, 0.6), s.G.p(s.h - 0.4, 6, 0.6), s.G.p(s.h - 0.4, 6.15, 0.6), s.G.p(-s.h + 0.4, 6.15, 0.6), EDGE, 0, 0, 0, 0);
  }
  const vault = (t: number): P3 => [0, 7.7 + 1.1 * (1 - t * t), vm + t * (half - 4.4)];
  for (let i = 0; i < 10; i++) {
    const [p, r] = [vault((i / 10) * 2 - 1), vault(((i + 1) / 10) * 2 - 1)];
    sheetOf(k.plain, F, [u0 + 0.4, r[1], r[2]], [u1 - 0.4, r[1], r[2]], [u1 - 0.4, p[1], p[2]], [u0 + 0.4, p[1], p[2]], 0xe6e3dc);
  }
  solid(b, F, u0, u1, v0, v1, 0, 7);
  yield 'school gymnasium';

  // ---- the porch: three steps, three arches on slim columns, tiles over it
  const W = q.side(3, PORCH[0], PORCH[2], PORCH[3]);
  const h = W.h;
  const spring = 2.95;
  const arches: Hole[] = [-4, 0, 4].map((u) => ({ u, w: 3.55, y0: spring, y1: spring + 1.775, arch: true }));
  pierced(white, W.G, -h, h, spring, 5.35, arches, 0, WHITE, 0.45);
  for (const a of arches) surround(white, W.G, a, 0.2, 0, 0.06, shade(WHITE, 1.03));
  const inner = W.G.turn(0, -0.45, 2);
  pierced(white, inner, -h, h, spring, 5.35, arches, 0, shade(WHITE, 0.95), 0);
  for (const s of [-1, 1]) {
    boxOf(white, W.G, s > 0 ? 5.775 : -h, s > 0 ? h : -5.775, 0, spring, -0.45, 0, WHITE);
    wall(white, W.G, s * 5.775 + (s > 0 ? 0 : 0.0), s > 0 ? -0.45 : 0, s * 5.775, s > 0 ? 0 : -0.45, 0, spring, WHITE);
    boxOf(white, W.G, s > 0 ? 5.7 : -h - 0.05, s > 0 ? h + 0.05 : -5.7, spring - 0.14, spring + 0.04, -0.5, 0.05, shade(WHITE, 1.03));
    const [x, z] = W.G.g(s * 2, -0.22);
    k.plain.post(x, z, 0.26, STEP, STEP + 0.16, WHITE, 14);
    k.plain.post(x, z, 0.17, STEP + 0.16, spring - 0.36, WHITE, 14, 0.15);
    k.plain.post(x, z, 0.16, spring - 0.36, spring - 0.1, shade(WHITE, 0.92), 10, 0.29);
    box(k.plain, W.G, s * 2 - 0.3, s * 2 + 0.3, spring - 0.1, spring + 0.02, -0.5, 0.05, WHITE);
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, spring, true);
  }
  // its two ends, each with an arch of its own, and what is inside
  for (const [way, v] of [[2, PORCH[2]], [0, PORCH[3]]] as const) {
    const E = q.side(way, v, PORCH[0], PORCH[1]);
    const a: Hole = { u: 0, w: 2, y0: STEP, y1: 3.4, arch: true };
    const [lo, hi] = [5.35, 6.05]; // the shed roof's slope over the end wall
    pierced(white, E.G, -E.h, E.h, 0, lo, [a], 0, WHITE, 0.4);
    pierced(white, E.G.turn(0, -0.4, 2), -E.h, E.h, 0, lo, [a], 0, shade(WHITE, 0.95), 0);
    const west = way === 0 ? -E.h : E.h;
    const tri: P2[] = way === 0 ? [[west, lo], [-west, lo], [-west, hi]] : [[-west, lo], [west, lo], [-west, hi]];
    white.fan(tri.map(([u, y]) => E.G.p(u, y, 0)), tri, WHITE);
  }
  const doors = k.art.cell(170, 150, (g, w, hh) => {
    fill(g, '#d8cfbd', 0, 0, w, hh);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) {
      g.strokeStyle = '#a99e8a';
      g.lineWidth = 3;
      g.strokeRect(w * (0.05 + i * 0.48), hh * (0.04 + j * 0.24), w * 0.42, hh * 0.2);
    }
    fill(g, '#8a7f6c', w * 0.494, 0, w * 0.012, hh);
  });
  const Q = q.side(3, u0, PORCH[2], PORCH[3]);
  for (const u of [-4, 0, 4]) hangCell(k.art, doors, Q.G, u, STEP, 2.6, 2.5, 0.03);
  hangCell(k.art, k.art.cell(150, 90, (g, w, hh) => {
    fill(g, '#fdfbf4', 0, 0, w, hh);
    g.strokeStyle = '#a5402a';
    g.lineWidth = 4;
    g.strokeRect(5, 5, w - 10, hh - 10);
    ['REHEARSAL', 'doors locked until the dancers are done', 'the courtyard is open: Las Vegas Blvd side,', 'or the brick plaza to your left'].forEach((t, i) => type(g, t, w / 2, hh * (0.25 + i * 0.19), w * 0.84, hh * (i ? 0.1 : 0.2), { font: SANS, color: i ? '#3a2c26' : '#a5402a' }));
  }), Q.G, 0, STEP + 1.05, 1.35, 0.8, 0.05);
  sheetOf(k.plain, F, [PORCH[0], STEP, PORCH[3]], [PORCH[1], STEP, PORCH[3]], [PORCH[1], STEP, PORCH[2]], [PORCH[0], STEP, PORCH[2]], 0xa96d55);
  sheetOf(k.plain, W.G, [-h, 5.3, -4.3], [h, 5.3, -4.3], [h, 5.3, -0.45], [-h, 5.3, -0.45], BOARDS);
  snug(b, F, PORCH[0], PORCH[1], PORCH[2], PORCH[3], 0, STEP);
  steps(b, k.plain, W.G, { u0: -5.8, u1: 5.8, v: 0.02, n: 3, rise: STEP / 3, run: 0.34, c: 0xb9a692 });
  for (const s of [-1, 1]) solid(b, W.G, s > 0 ? 5.775 : -h, s > 0 ? h : -5.775, -0.45, 0, 0, 5.3);
  for (const v of [PORCH[2], PORCH[3] - 0.4]) for (const [a, c] of [[PORCH[0], PORCH[0] + 1.15], [PORCH[1] - 1.15, PORCH[1]]]) solid(b, F, a, c, v, v + 0.4, 0, 5.3);
  const over = 0.7;
  slope(tiles, W.G, [[-h - 0.4, 5.02, over], [h + 0.4, 5.02, over]], [[-h - 0.4, 6.1, -4.3], [h + 0.4, 6.1, -4.3]], CLAY);
  k.plain.quad(W.G.p(-h - 0.4, 4.88, over), W.G.p(h + 0.4, 4.88, over), W.G.p(h + 0.4, 5.02, over), W.G.p(-h - 0.4, 5.02, over), EDGE, 0, 0, 0, 0);
  k.plain.quad(W.G.p(h + 0.4, 4.88, over), W.G.p(-h - 0.4, 4.88, over), W.G.p(-h - 0.4, 5.05, -0.02), W.G.p(h + 0.4, 5.05, -0.02), BOARDS, 0, 0, 0, 0);
  for (const s of [-1, 1]) k.plain.bar(W.G.p(s * (h + 0.4), 4.98, over), W.G.p(s * (h + 0.4), 6.08, -4.3), 0.2, EDGE);
  for (const u of [-2, 2]) {
    box(k.metal, Q.G, u - 0.09, u + 0.09, 2.5, 2.9, 0.02, 0.2, 0x2b241f);
    box(k.lamp, Q.G, u - 0.07, u + 0.07, 2.53, 2.82, 0.2, 0.21, 0xffd79a);
  }
  const [px, pz] = W.G.g(0, -2);
  b.light(0xffd6a0, 6, 11, px, 3.4, pz, 0.15);
  yield 'school porch';

  // the little house over the side door
  const [a0, a1, c0, c1] = S.SIDE_DOOR;
  q.roof([a0, a1, c0, c1], 'v', 2.9, 4.4, { low: true });
  const N = q.side(2, c0, a0, a1);
  pierced(white, N.G, -N.h, N.h, 0, 2.9, [{ u: 0, w: 2.2, y0: 0, y1: 2.5, arch: true }], 0, WHITE, 0.9);
  hangCell(k.art, q.cells.d, N.G, 0, 0, 2.2, 2.55, -0.88);
  q.wall(3, a0, c0, c1, 2.9);
  q.wall(1, a1, c0, c1, 2.9);
  solid(b, F, a0, a1, c0 + 0.9, c1, 0, 4);
  for (const [a, c] of [[a0, a0 + 2.95], [a1 - 2.95, a1]]) solid(b, F, a, c, c0, c0 + 0.9, 0, 4);
  yield 'school side door';
}

/** A round opening with bars and rays. */
const vent: Paint = (g, w, h) => {
  const c = w / 2;
  g.strokeStyle = '#8f8676';
  g.lineWidth = w * 0.035;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath();
    g.moveTo(c + Math.cos(a) * w * 0.33, h / 2 + Math.sin(a) * w * 0.33);
    g.lineTo(c + Math.cos(a) * w * 0.47, h / 2 + Math.sin(a) * w * 0.47);
    g.stroke();
  }
  disc(g, '#cfc7b6', c, h / 2, w * 0.34);
  disc(g, '#3a342c', c, h / 2, w * 0.28);
  for (let i = -3; i <= 3; i++) fill(g, '#a89f8d', c - w * 0.28, h / 2 + i * w * 0.08 - w * 0.012, w * 0.56, w * 0.024);
  for (let i = -1; i <= 1; i++) fill(g, '#a89f8d', c + i * w * 0.14 - w * 0.012, h / 2 - w * 0.27, w * 0.024, w * 0.54);
};

function* houses(b: DistrictBuilder): Generator<string> {
  const q = school(b);
  const { F, k, white } = q;
  const [EAVE, RIDGE] = [3, 5.4];
  // ---- the long house by the Boulevard
  const [eu0, eu1, ev0, ev1] = EAST;
  const riseE = (RIDGE - EAVE) / ((eu1 - eu0) / 2);
  const in1 = eu0 + WALK; // its rooms begin here
  const wallTop = EAVE + WALK * riseE + 0.05;
  q.roof([eu0, eu1, ev0, ev1], 'v', EAVE, RIDGE, { high: true });
  yield 'school long roof';
  const away = (v: number): boolean => v > HALL[2] - 1.6 && v < HALL[3] + 1.8;
  q.wall(1, eu1, HALL[3], ev1, EAVE, [[10.4, 'f'], [14.6, 'f'], ...every(17.4, ev1 - 0.6, 3.7).map((v) => [v, 'w'] as const)]);
  q.wall(1, eu1, BAR[3], HALL[2], EAVE, every(BAR[3] + 0.4, HALL[2] - 0.4, 3.7, away).map((v) => [v, 'w'] as const));
  q.wall(0, ev1, in1, eu1, EAVE, [[14.6, 'w'], [18.6, 'w']]);
  sheetOf(white, F, [eu0, EAVE - 0.02, ev1], [in1, EAVE - 0.02, ev1], [in1, EAVE, ev1], [eu0, EAVE, ev1], WHITE);
  const rooms = (a: number, c: number): (readonly [number, 'w' | 'f' | 'd'])[] => every(a, c, 4.1).map((v, i) => [v, i % 3 === 1 ? 'd' : 'w'] as const);
  q.wall(3, in1, SOUTH[3] - WALK, ev1, wallTop, rooms(SOUTH[3], ev1 - 0.6));
  q.wall(3, in1, BAR[3], NORTH[2] + WALK, wallTop, rooms(BAR[3] + 0.6, NORTH[2] - 0.4));
  q.walk(3, eu0, SOUTH[3], ev1, EAVE, riseE);
  q.walk(3, eu0, BAR[3], STUB[2], EAVE, riseE, { first: false });
  q.walk(3, eu0, STUB[3], NORTH[2], EAVE, riseE);
  yield 'school long house';
  // ---- the north house: a walk to the plaza, a walk to the courtyard, a way through
  const [nu0, , nv0, nv1] = NORTH;
  const riseN = (RIDGE - 0.1 - EAVE) / ((nv1 - nv0) / 2);
  const topN = EAVE + WALK * riseN + 0.05;
  q.roof(NORTH, 'u', EAVE, RIDGE - 0.1);
  const [r0, r1] = [nv0 + WALK, nv1 - WALK];
  const near = (u: number): boolean => Math.abs(u - GAP.u) < 3.1;
  q.wall(2, r0, nu0, in1, topN, [[GAP.u, 'a'], ...every(nu0 + 0.4, in1 - 0.4, 4.1, near).map((u, i) => [u, i % 4 === 1 ? 'd' : 'w'] as const)]);
  q.wall(0, r1, COURT[0], in1, topN, [[GAP.u, 'a'], ...every(COURT[0] + 0.2, in1 - 0.4, 3.6, near).map((u, i) => [u, i % 3 === 2 ? 'd' : 'w'] as const)]);
  for (const s of [-1, 1]) wall(white, F, GAP.u + (s * GAP.w) / 2, s > 0 ? r0 : r1, GAP.u + (s * GAP.w) / 2, s > 0 ? r1 : r0, 0, 2.8, shade(WHITE, 0.96));
  sheetOf(k.plain, F, [GAP.u - GAP.w / 2, 2.75, r0], [GAP.u + GAP.w / 2, 2.75, r0], [GAP.u + GAP.w / 2, 2.75, r1], [GAP.u - GAP.w / 2, 2.75, r1], BOARDS);
  q.walk(2, nv0, nu0, eu0, EAVE, riseN, { first: false });
  q.walk(0, nv1, COURT[0], COURT[1], EAVE, riseN);
  yield 'school north house';
  // ---- the south one: glass doors to the courtyard, a walk to the parking lot
  const [su0, , sv0, sv1] = SOUTH;
  const riseS = (RIDGE - 0.2 - EAVE) / ((sv1 - sv0) / 2);
  q.roof(SOUTH, 'u', EAVE, RIDGE - 0.2, { low: true });
  q.wall(2, sv0, COURT[0], in1, EAVE, [[-17.6, 's'], [-12.6, 'f'], [-7.6, 'f'], [-2.6, 'f'], [2.4, 'f'], [7.2, 'w']]);
  q.wall(0, sv1 - WALK, su0, in1, EAVE + WALK * riseS + 0.05, every(su0 + 0.6, in1 - 0.6, 4.1).map((u, i) => [u, i % 4 === 2 ? 'd' : 'w'] as const));
  q.wall(3, su0, GYM[3], sv1 - WALK, EAVE);
  q.walk(0, sv1, su0, eu0, EAVE, riseS);
  yield 'school south house';
  // ---- the courtyard's east walk and its corners, its west wall with the fountain
  q.walk(3, COURT[1], COURT[2], COURT[3], EAVE, riseE, { first: false });
  q.wall(3, in1, r1, COURT[3], wallTop, [[-5.4, 's'], [-1.4, 'w'], [PASS.v, 'a']]);
  q.wall(1, COURT[0], COURT[2] - WALK, COURT[3], 3.5, [[-7.4, 's'], [-4, 'w'], [4.3, 'w']]);
  k.plain.flat([[GYM[1], COURT[2] - WALK], [COURT[0], COURT[2] - WALK], [COURT[0], COURT[3]], [GYM[1], COURT[3]]].map(([u, v]) => F.g(u, v)), 3.4, true, 0xd9d4ca);
  tilesOn(q, 1, COURT[0], COURT[2] - WALK, COURT[3], 3.5);
  const W = q.side(1, COURT[0], COURT[2], COURT[3]);
  const niche: Hole = { u: 0, w: 1.7, y0: 0.55, y1: 2.6, arch: true };
  surround(white, W.G, niche, 0.22, 0, 0.12, shade(WHITE, 1.02));
  hangCell(k.art, k.art.cell(120, 150, (g, w, h, dark) => {
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(0, h * 0.42);
    g.arc(w / 2, h * 0.42, w / 2, Math.PI, 0);
    g.lineTo(w, h);
    g.fillStyle = '#2f6a52';
    g.fill();
    g.save();
    g.clip();
    for (let j = 0; j < 14; j++) for (let i = 0; i < 11; i++) fill(g, [['#2c6b50', '#3b8263', '#246048', '#4a9170'], ['#3c7d62', '#57a07f', '#347358', '#66ad8c']][dark ? 1 : 0][(i * 7 + j * 5) % 4], (w * i) / 11 + 1, (h * j) / 14 + 1, w / 11 - 2, h / 14 - 2);
    g.fillStyle = '#cfe3da';
    g.beginPath();
    g.ellipse(w / 2, h * 0.6, w * 0.24, h * 0.09, 0, 0, Math.PI);
    g.fill();
    fill(g, 'rgba(210,240,240,0.7)', w * 0.48, h * 0.62, w * 0.04, h * 0.38);
    disc(g, '#cfe3da', w / 2, h * 0.38, w * 0.08);
    g.restore();
  }), W.G, 0, 0.55, 1.7, 2.05, 0.02);
  box(k.plain, W.G, -1.25, 1.25, 0, 0.55, 0, 0.62, 0xd9cfbf);
  sheetOf(k.lamp, W.G, [-1.05, 0.555, 0.5], [1.05, 0.555, 0.5], [1.05, 0.555, 0.06], [-1.05, 0.555, 0.06], 0x4fa0a0);
  solid(b, W.G, -1.25, 1.25, 0, 0.62, 0, 0.55);
  yield 'school courtyard walls';

  // ---- the house at the north end and its short neighbour
  q.roof(BAR, 'u', EAVE, RIDGE, { low: true, high: true });
  const riseB = (RIDGE - EAVE) / ((BAR[3] - BAR[2]) / 2);
  q.wall(2, BAR[2], BAR[0], BAR[1], EAVE, every(BAR[0] + 0.4, BAR[1] - 0.4, 3.7).map((u) => [u, 'w'] as const));
  q.wall(1, BAR[1], BAR[2], BAR[3], EAVE, [[-62, 'w'], [-59, 's'], [-56, 'w']]);
  q.wall(3, BAR[0], BAR[2], BAR[3] - WALK, EAVE, [[-62.5, 'w'], [-58.4, 'w']]);
  q.wall(0, BAR[3], eu1, BAR[1], EAVE, [[24.5, 'w']]);
  q.wall(0, BAR[3] - WALK, BAR[0], in1, EAVE + WALK * riseB + 0.05, rooms(BAR[0] + 0.6, in1 - 0.5));
  q.walk(0, BAR[3], BAR[0], eu0, EAVE, riseB);
  q.roof(STUB, 'u', EAVE + 0.2, RIDGE - 0.25, { low: true });
  q.wall(3, STUB[0], STUB[2], STUB[3], EAVE + 0.2, [[-38.8, 'w'], [-35.9, 's'], [-33, 'w']]);
  q.wall(2, STUB[2], STUB[0], eu0, EAVE + 0.2, [[1.4, 'w'], [5.6, 'w']]);
  q.wall(0, STUB[3], STUB[0], eu0, EAVE + 0.2, [[1.4, 'w'], [5.6, 'd']]);
  q.wall(1, eu0, STUB[2], STUB[3], EAVE);
  yield 'school north end';

  // ---- what is solid: the rooms between the walks
  const T = 3.4;
  const Z = (u0: number, u1: number, v0: number, v1: number, y0 = 0): void => solid(b, F, u0, u1, v0, v1, y0, T);
  Z(in1, eu1, BAR[3], PASS.v - PASS.w / 2);
  Z(in1, eu1, PASS.v + PASS.w / 2, ev1);
  Z(in1, eu1, PASS.v - PASS.w / 2, PASS.v + PASS.w / 2, 2.8);
  Z(nu0, GAP.u - GAP.w / 2, r0, r1);
  Z(GAP.u + GAP.w / 2, in1, r0, r1);
  Z(GAP.u - GAP.w / 2, GAP.u + GAP.w / 2, r0, r1, 2.8);
  Z(su0, in1, sv0, sv1 - WALK);
  Z(GYM[1], COURT[0], COURT[2] - WALK, COURT[3]);
  Z(BAR[0], BAR[1], BAR[2], BAR[3] - WALK);
  Z(in1, BAR[1], BAR[3] - WALK, BAR[3]);
  Z(STUB[0], eu0, STUB[2], STUB[3]);
  yield 'school rooms';
}

/** A row of clay tiles on top of a wall. */
function tilesOn(q: School, way: Way, line: number, a0: number, a1: number, y: number): void {
  const { G, h } = q.side(way, line, a0, a1);
  slope(q.tiles, G, [[-h, y - 0.02, 0.22], [h, y - 0.02, 0.22]], [[-h, y + 0.22, -0.3], [h, y + 0.22, -0.3]], CLAY);
}

function* hall(b: DistrictBuilder): Generator<string> {
  const q = school(b);
  const { F, k, white } = q;
  const [u0, u1, v0, v1] = HALL;
  const [eave, ridge] = [6, 7.9];
  q.roof(HALL, 'u', eave, ridge, { low: true, high: true, over: 0.45 });
  const O = OLD_DOOR;
  const face = q.side(0, v1, EAST[1], u1);
  const [small, big]: Hole[] = [{ u: face.x(22.35), w: 1.75, y0: 0, y1: 3.15, arch: true }, { u: face.x(25.1), w: 3, y0: 0, y1: 3.95, arch: true }];
  const grille: Hole = { u: face.x(27.75), w: 1.1, y0: 1, y1: 3 };
  pierced(white, face.G, -face.h, face.h, 0, eave, [small, big, grille], 0, WHITE, 0.45);
  pierced(white, face.G.turn(0, -0.45, 2), -face.h, face.h, 0, 4.2, [{ ...small, u: -small.u }, { ...big, u: -big.u }], 0, shade(WHITE, 0.95), 0);
  for (const a of [small, big]) surround(white, face.G, a, 0.2, 0, 0.07, shade(WHITE, 1.03));
  // the slim column between the arches, a half one on either side
  for (const u of [23.42, 21.42, 26.72]) {
    const [x, z] = F.g(u, v1 + 0.02);
    k.plain.post(x, z, 0.23, 0, 0.16, WHITE, 12);
    k.plain.post(x, z, 0.15, 0.16, 2, WHITE, 12, 0.13);
    k.plain.post(x, z, 0.14, 2, 2.26, shade(WHITE, 0.92), 10, 0.27);
    box(k.plain, face.G, face.x(u) - 0.28, face.x(u) + 0.28, 2.26, 2.38, -0.2, 0.27, WHITE);
  }
  hangCell(k.art, q.cells.s, face.G, grille.u, 1, 1.1, 2, -0.2);
  for (let i = 0; i <= 8; i++) k.metal.bar(face.G.p(grille.u - 0.6 + i * 0.15, 0.85, 0.14), face.G.p(grille.u - 0.6 + i * 0.15, 3.15 + Math.sin((i / 8) * Math.PI) * 0.35, 0.14), 0.028, 0x231f1c);
  for (const y of [0.95, 3.1]) k.metal.bar(face.G.p(grille.u - 0.62, y, 0.14), face.G.p(grille.u + 0.62, y, 0.14), 0.045, 0x231f1c);
  hangCell(k.art, k.art.cell(330, 90, (g, w, h) => {
    fill(g, '#e2dacb', w * 0.12, h * 0.06, w * 0.76, h * 0.88);
    g.strokeStyle = '#b7ae9d';
    g.lineWidth = 3;
    g.strokeRect(w * 0.125, h * 0.09, w * 0.75, h * 0.82);
    type(g, 'LAS VEGAS', w / 2, h * 0.32, w * 0.44, h * 0.26, { font: SERIF, color: '#8d8474' });
    type(g, 'GRAMMAR SCHOOL', w / 2, h * 0.68, w * 0.62, h * 0.26, { font: SERIF, color: '#8d8474' });
    for (const s of [0.06, 0.94]) for (const y of [0.24, 0.5, 0.76]) {
      disc(g, '#cbc2b1', w * s, h * y, h * 0.15);
      disc(g, '#f1ede4', w * s - 1.5, h * y - 1.5, h * 0.09);
    }
  }), face.G, face.x(25), 4.55, 4.4, 1.15, 0.03);
  q.wall(1, u1, v0, v1, eave, [[1.2, 'w']]);
  q.wall(2, v0, EAST[1], u1, eave, [[25, 'w']]);
  // the walls above the long house's roof
  q.wall(3, u0, v0, v1, eave, [], 4.4);
  q.wall(2, v0, u0, EAST[1], eave, [], 2.8);
  q.wall(0, v1, u0, EAST[1], eave, [], 2.8);
  yield 'school old front';
  // inside the porch: its walls, the arch into the way to the courtyard, a board with what goes on here
  q.wall(0, O[2], O[0], O[1], 4.2, [[24.3, 'd']]);
  q.wall(3, O[1], O[2], O[3] - 0.45, 4.2);
  const E = q.side(1, O[0], O[2], O[3]);
  pierced(white, E.G, -E.h, E.h, 0, 4.2, [{ u: E.x(PASS.v), w: PASS.w, y0: 0, y1: 2.72, arch: true }], 0, WHITE, 0.3);
  const in1 = EAST[0] + WALK;
  for (const s of [-1, 1]) wall(white, F, s > 0 ? EAST[1] : in1, PASS.v - (s * PASS.w) / 2, s > 0 ? in1 : EAST[1], PASS.v - (s * PASS.w) / 2, 0, 2.8, shade(WHITE, 0.96));
  sheetOf(k.plain, F, [in1, 2.76, PASS.v - PASS.w / 2], [EAST[1], 2.76, PASS.v - PASS.w / 2], [EAST[1], 2.76, PASS.v + PASS.w / 2], [in1, 2.76, PASS.v + PASS.w / 2], BOARDS);
  sheetOf(k.plain, F, [O[0], 4.15, O[2]], [O[1], 4.15, O[2]], [O[1], 4.15, O[3]], [O[0], 4.15, O[3]], BOARDS);
  // school photographs along the passage, and the board
  const photo = (seed: number): Paint => (g, w, h) => {
    fill(g, '#2b241d', 0, 0, w, h);
    fill(g, '#e9e0cc', w * 0.04, h * 0.06, w * 0.92, h * 0.88);
    fill(g, '#b7a98e', w * 0.09, h * 0.14, w * 0.82, h * 0.62);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) {
      const [x, y] = [w * (0.14 + i * 0.072 + (j % 2) * 0.03), h * (0.3 + j * 0.16)];
      fill(g, ['#f1ead8', '#5f5545', '#8c7f69'][(i * 5 + j * 3 + seed) % 3], x - w * 0.026, y + h * 0.03, w * 0.052, h * 0.13);
      disc(g, '#d9c8aa', x, y, h * 0.036);
      disc(g, '#3a3128', x, y - h * 0.018, h * 0.028);
    }
    type(g, `Class of 19${36 + seed * 5}`, w / 2, h * 0.86, w * 0.5, h * 0.09, { font: SCRIPT, color: '#3a3128' });
  };
  const L = q.side(0, PASS.v - PASS.w / 2, in1, EAST[1]);
  const R = q.side(2, PASS.v + PASS.w / 2, in1, EAST[1]);
  for (let i = 0; i < 4; i++) {
    const c = k.art.cell(130, 96, photo(i));
    hangCell(k.art, c, i % 2 ? L.G : R.G, -3 + i * 2, 1.05, 1.25, 0.92, 0.03);
  }
  hangCell(k.art, k.art.cell(130, 160, (g, w, h) => {
    fill(g, '#5a3a24', 0, 0, w, h);
    fill(g, '#c9a878', w * 0.05, h * 0.04, w * 0.9, h * 0.92);
    const card = (x: number, y: number, cw: number, ch: number, c: string, t: readonly string[]): void => {
      fill(g, c, w * x, h * y, w * cw, h * ch);
      t.forEach((s, i) => type(g, s, w * (x + cw / 2), h * (y + (ch * (i + 0.6)) / (t.length + 0.2)), w * cw * 0.86, (h * ch) / (t.length + 1.6), { font: SANS, color: '#2a2320' }));
      disc(g, '#c0392b', w * (x + cw / 2), h * (y + 0.012), w * 0.016);
    };
    card(0.1, 0.07, 0.8, 0.18, '#f6f0df', ['WELCOME', 'courtyard straight ahead']);
    card(0.1, 0.29, 0.38, 0.28, '#f6e08c', ['BALLET', 'TAP', 'MON WED', 'ROOM 4']);
    card(0.53, 0.29, 0.37, 0.28, '#bfe0ea', ['ARCHITECTS', 'LUNCH TALK', 'BRING A CHAIR']);
    card(0.1, 0.61, 0.8, 0.3, '#ffffff', ['LOST', 'one recorder, one left shoe,', 'one frog (name: Kevin)']);
  }), q.side(3, O[1], O[2], O[3]).G, -0.2, 0.75, 1.5, 1.85, 0.03);
  const T = 5.8;
  solid(b, F, EAST[1], u1, v0, O[2], 0, T);
  solid(b, F, O[1], u1, O[2], v1, 0, T);
  solid(b, F, EAST[1], u1, O[2], v1, 4.1, T);
  for (const [a, c] of [[21.2, 21.48], [23.22, 23.62], [26.58, 27]]) solid(b, F, a, c, v1 - 0.45, v1 + 0.1, 0, 4);
  const [lx, lz] = F.g(24.2, 5.2);
  b.light(0xffd6a0, 5, 9, lx, 3.3, lz, 0.15);
  // lamps on the arches, and the pole in the yard
  const sconce = (G: Frame, u: number, y: number): void => {
    box(k.metal, G, u - 0.1, u + 0.1, y, y + 0.42, 0.02, 0.2, 0x2b241f);
    box(k.lamp, G, u - 0.075, u + 0.075, y + 0.04, y + 0.34, 0.2, 0.21, 0xffd79a);
  };
  sconce(face.G, face.x(23.42), 3.35);
  sconce(face.G, face.x(27), 3.35);
  for (const v of [-4, 2.2]) sconce(q.side(3, in1, COURT[2], COURT[3]).G, v, 2.1);
  for (const u of [-10.1, -5.1, 0]) sconce(q.side(2, SOUTH[2], COURT[0], in1).G, q.side(2, SOUTH[2], COURT[0], in1).x(u), 2.2);
  const [fx, fz] = F.g(25.2, 13.6);
  k.plain.post(fx, fz, 0.75, 0, 0.42, 0xe3dccd, 14);
  b.collider(fx - 0.6, fx + 0.6, fz - 0.6, fz + 0.6, 0, 0.42, true);
  flagpole(k, F, 25.2, 13.6, 0.42, 9.4, 2.3);
  yield 'school old door';
  clad(b, white, 'stucco', 0xffe3bc, 0.3);
  yield 'school plaster';
  clad(b, q.tiles, 'tiles', 0xffd0a0, 0.05);
}

/** (one piece: nothing is a mesh before the last of them) */
function* walls(b: DistrictBuilder): Generator<string> {
  yield* gym(b);
  yield* houses(b);
  yield* hall(b);
}

const DANCER = ['A dancer, stretching: “They danced here on wood floors in 1936 too. The wood is the same wood. My knees are the same knees.”', 'A dancer: “He walks on his toes already. That takes us eleven years.”', 'A dancer: “The city closed the school, the county put offices in it, the city got it back. In between it was mostly pigeons.”'];

function* grounds(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const q = school(b);
  const { F, k, brick } = q;
  const w = S.world;
  const along: S.P = [Math.cos(ME.frame.yaw), -Math.sin(ME.frame.yaw)];
  const red = { base: '#a87f6b', joint: '#7b5b4c', along, slabs: 10, metres: 4.4, pattern: 'running' } as const;
  // brick under the walks: the south side, the long house, the north end; then the plaza and its path; then the courtyard's big reddish slabs
  const walks: S.P[][] = [
    [w(-29.8, 13.6), w(-29.8, 18), w(9, 18), w(9, 54), w(21, 54), w(21, 13.6)],
    [w(21, 3), w(21, 16.4), w(28.8, 16.4), w(32.4, 13), w(32.4, 7.4), w(28.9, 7.2), w(28.9, 3)],
    [w(-12, -53.4), w(9.7, -53.4), w(9.7, -17), w(12.2, -17), w(12.2, -56), w(-12, -56)],
    [w(-57.6, -6.6), w(-57.6, 8.2), w(-51, 8.2), w(-51, -6.6)],
  ];
  plazaFloors(b, walks, red, FLOOR_Y);
  yield 'school bricks';
  plazaFloor(b, S.PLAZA.map(([u, v]) => w(u, v)), { base: '#b5917c', joint: '#8d6d5c', along, slabs: 8, metres: 7.2, pattern: 'band' }, FLOOR_Y);
  plazaFloor(b, [w(COURT[0] - 1, NORTH[2] - 0.1), w(COURT[0] - 1, 6.4), w(21.4, 6.4), w(21.4, NORTH[2] - 0.1)], { base: '#b48a74', joint: '#8f6b59', along, slabs: 4, metres: 5.6 }, FLOOR_Y);
  yield 'school paving';
  // ---- the beds of the courtyard: trees with tufts of grass round them, a lamp in the ground
  const leaf = new Faces();
  let s = 7;
  const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  const tuft = (u: number, v: number, big: number, y = 0.03): void => {
    const [x, z] = F.g(u, v);
    for (let i = 0; i < 22; i++) {
      const a = r() * Math.PI * 2;
      const [lean, h] = [big * (0.25 + r() * 0.45), big * (0.75 + r() * 0.45)];
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const [p, m]: P3[] = [[x + c * 0.05, y, z + d * 0.05], [x + c * lean * 0.5, y + h * 0.72, z + d * lean * 0.5]];
      const tone = [0x8d9a5c, 0xa3a869, 0x76864c, 0xb9b57c][i % 4];
      leaf.quad([p[0] - d * 0.016, p[1], p[2] + c * 0.016], [p[0] + d * 0.016, p[1], p[2] - c * 0.016], [m[0] + d * 0.012, m[1], m[2] - c * 0.012], [m[0] - d * 0.012, m[1], m[2] + c * 0.012], tone);
      leaf.tri([m[0] - d * 0.012, m[1], m[2] + c * 0.012], [m[0] + d * 0.012, m[1], m[2] - c * 0.012], [x + c * lean, y + h, z + d * lean], tone);
    }
  };
  for (const [u, v] of S.TREES) {
    sheetOf(k.plain, F, [u - 1.25, FLOOR_Y + 0.02, v + 1.1], [u + 1.25, FLOOR_Y + 0.02, v + 1.1], [u + 1.25, FLOOR_Y + 0.02, v - 1.1], [u - 1.25, FLOOR_Y + 0.02, v - 1.1], 0x8a7258);
    for (const [a, c, g] of [[-0.9, 0.7, 0.75], [0.85, 0.6, 0.65], [-0.75, -0.75, 0.6], [0.9, -0.7, 0.8]]) tuft(u + a, v + c, g);
    const [x, z] = F.g(u + 0.35, v + 0.9);
    k.metal.post(x, z, 0.08, 0, 0.16, 0x2a2622, 8);
    k.lamp.post(x, z, 0.06, 0.16, 0.18, 0xffe0a8, 8);
  }
  for (const [u, v] of [[-19.2, 5.4], [-18.4, 5.5], [8.6, 5.5], [-19.3, -4.9]]) tuft(u, v, 0.8);
  // ---- planters of brick with red caps
  const ring = (n: number, rad: number, u: number, v: number): P2[] => Array.from({ length: n }, (_, i) => F.g(u + Math.cos(((i + 0.5) / n) * Math.PI * 2) * rad, v + Math.sin(((i + 0.5) / n) * Math.PI * 2) * rad));
  for (const [i, [u, v]] of S.PLANTERS.entries()) {
    const [out, mid] = [ring(8, 1.55, u, v), ring(8, 1.12, u, v)];
    const loop = [...out, out[0]].reverse();
    brick.wall(loop, 0, 0.62, { c: 0xb98a78, m: 1, v0: 0, v1: 0.62 });
    const cap = [...ring(8, 1.64, u, v)];
    k.plain.wall([...cap, cap[0]].reverse(), 0.62, 0.74, { c: 0xb4553c });
    k.plain.shelf([...mid, mid[0]], [...cap, cap[0]], 0.74, true, 0xbd6046);
    k.plain.wall([...mid, mid[0]], 0.5, 0.74, { c: 0x9d4b35 });
    k.plain.flat(mid, 0.6, true, 0x6d5842);
    for (let t = 0; t < 4; t++) tuft(u + Math.cos(t * 1.57 + i) * 0.7, v + Math.sin(t * 1.57 + i) * 0.7, 0.42, 0.6);
    solid(b, F.at(u, v), -1.45, 1.45, -1.45, 1.45, 0, 0.74, false);
  }
  leaf.mesh(b, leafPaint(b));
  clad(b, brick, 'bricks', 0xffe2bd, 0.08);
  yield 'school beds';
  const tree = (u: number, v: number, size: number): number[] => [LEAF, ...w(u, v), size];
  yield* plant(b, [...S.TREES.flatMap(([u, v], i) => tree(u, v, 4.3 + (i % 3) * 0.5)), ...S.PLANTERS.flatMap(([u, v], i) => tree(u, v, 5 + (i % 3) * 0.6)), ...tree(-54, 11, 5.4), ...tree(-54.4, -10.6, 5.2), ...tree(-54.2, -15.2, 5), ...tree(24.6, 21, 5), ...tree(24.6, 29.4, 5.2), ...tree(24.6, 37.8, 4.9), ...tree(24.6, -14, 5.1), ...tree(24.6, -22.4, 5), ...tree(24.6, -30.8, 5.2)], ME.origin, blocked);
  // ---- the sign on Fourth Street
  const M = F.turn(-57.2, -24.6, 3);
  box(k.plain, M, -1.75, 1.75, 0, 0.35, -0.42, 0.42, 0xcfc4ae);
  box(k.plain, M, -1.5, 1.5, 0.35, 1.7, -0.3, 0.3, 0xe5dccb);
  const curveTop: P2[] = [[-1.3, 1.7], [1.3, 1.7], ...Array.from({ length: 9 }, (_, i): P2 => [1.3 - (i / 8) * 2.6, 1.95 + 0.34 * Math.sin((i / 8) * Math.PI)])];
  for (const G of [M, M.turn(0, 0, 2)]) {
    k.plain.fan(curveTop.map(([u, y]) => G.p(u, y, 0.24)), curveTop, 0xe5dccb);
    hangCell(k.art, k.art.cell(260, 110, (g, cw, ch) => {
      fill(g, '#efe8da', 0, 0, cw, ch);
      g.strokeStyle = '#bdb19b';
      g.lineWidth = 4;
      g.strokeRect(5, 5, cw - 10, ch - 10);
      type(g, 'HISTORIC FIFTH STREET SCHOOL', cw / 2, ch * 0.36, cw * 0.86, ch * 0.2, { font: SERIF, color: '#20201e' });
      type(g, '401 SOUTH FOURTH STREET', cw / 2, ch * 0.66, cw * 0.66, ch * 0.17, { font: SERIF, color: '#20201e' });
    }), G, 0, 0.62, 2.6, 0.98, 0.32);
  }
  for (let i = 2; i < curveTop.length - 1; i++) k.plain.quad(M.p(curveTop[i + 1][0], curveTop[i + 1][1], 0.24), M.p(curveTop[i][0], curveTop[i][1], 0.24), M.p(curveTop[i][0], curveTop[i][1], -0.24), M.p(curveTop[i + 1][0], curveTop[i + 1][1], -0.24), 0xeee6d6, 0, 0, 0, 0);
  solid(b, M, -1.75, 1.75, -0.42, 0.42, 0, 2);
  yield 'school sign';
  yield* cart(b, q);
}

function* cart(b: DistrictBuilder, q: School): Generator<string> {
  const { F, k } = q;
  const C = F.at(...S.CART, 0);
  const P = k.plain;
  box(P, C, -0.95, 0.95, 0.34, 1.02, -0.4, 0.4, 0x2f6a52);
  box(P, C, -1.05, 1.05, 1.02, 1.08, -0.48, 0.5, 0xc9a26a);
  for (const u of [-0.7, 0.7]) {
    const wheel = Array.from({ length: 14 }, (_, i): P2 => [u + Math.cos((i / 14) * Math.PI * 2) * 0.3, 0.3 + Math.sin((i / 14) * Math.PI * 2) * 0.3]);
    P.fan(wheel.map(([a, y]) => C.p(a, y, 0.44)), wheel, 0x3a2a1e);
    P.fan(wheel.map(([a, y]) => C.p(u + (a - u) * 0.7, 0.3 + (y - 0.3) * 0.7, 0.45)), wheel, 0xc9a26a);
  }
  hangCell(k.art, k.art.cell(190, 64, (g, w, h) => {
    fill(g, '#2f6a52', 0, 0, w, h);
    type(g, 'Courtyard Coffee', w / 2, h * 0.42, w * 0.86, h * 0.5, { font: SCRIPT, color: '#f6ead0' });
    type(g, 'MILK 2   LATTE 5   COOKIE 2', w / 2, h * 0.82, w * 0.8, h * 0.17, { font: SANS, color: '#f6ead0' });
  }), C, 0, 0.4, 1.8, 0.6, 0.415);
  box(k.metal, C, -0.85, -0.2, 1.08, 1.5, -0.3, 0.12, 0xb9bcc0);
  box(k.metal, C, -0.72, -0.34, 1.2, 1.26, 0.12, 0.22, 0x26262a);
  for (let i = 0; i < 4; i++) {
    const [x, z] = C.g(0.15 + i * 0.13, 0.16);
    P.post(x, z, 0.045, 1.08, 1.2, 0xf6f2e8, 8, 0.055);
  }
  const [jx, jz] = C.g(0.78, 0.05);
  k.lamp.post(jx, jz, 0.11, 1.08, 1.34, 0xd9a860, 10);
  for (const u of [-0.98, 0.98]) k.metal.bar(C.p(u, 1.05, -0.42), C.p(u, 2.25, -0.42), 0.04, 0x26262a);
  for (let i = 0; i < 8; i++) {
    const c = i % 2 ? 0xf6ead0 : 0x2f6a52;
    const [a, d] = [-1.15 + i * 0.2875, -1.15 + (i + 1) * 0.2875];
    sheetOf(P, C, [a, 2.05, 0.75], [d, 2.05, 0.75], [d, 2.4, -0.6], [a, 2.4, -0.6], c);
    sheetOf(P, C, [d, 2.04, 0.75], [a, 2.04, 0.75], [a, 2.39, -0.6], [d, 2.39, -0.6], c);
    wall(P, C, a, 0.75, d, 0.75, 1.85, 2.05, c);
  }
  for (const u of [-1.1, 1.1]) k.metal.bar(C.p(u, 2.25, -0.42), C.p(u, 2.07, 0.72), 0.03, 0x26262a);
  solid(b, C, -1, 1, -0.42, 0.42, 0, 1.08);
  // ---- benches of brown slats
  for (const [[u, v], yaw] of S.BENCHES) {
    const B = F.at(u, v, yaw);
    for (const s of [-1, 0, 1]) box(P, B, -0.85, 0.85, 0.41, 0.46, s * 0.14 - 0.06, s * 0.14 + 0.06, WOOD);
    for (const s of [0, 1]) box(P, B, -0.85, 0.85, 0.62 + s * 0.17, 0.75 + s * 0.17, -0.3, -0.25, WOOD);
    for (const s of [-0.7, 0.7]) {
      box(k.metal, B, s - 0.03, s + 0.03, 0, 0.41, -0.2, 0.2, 0x26262a);
      k.metal.bar(B.p(s, 0.4, -0.2), B.p(s, 0.94, -0.3), 0.05, 0x26262a);
    }
    b.seat({ kind: 'bench', x: B.x, y: 0, z: B.z, h: 0.46, yaw: B.yaw });
    solid(b, B, -0.85, 0.85, -0.3, 0.2, 0, 0.45);
  }
  yield 'school cart';
  const who = (u: number, v: number, yaw: number, pose: Stander['pose'], look?: Stander['look']): Stander => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose, look });
  const [cu, cv] = S.CART;
  standers(b, 'school', [who(cu + 0.2, cv - 0.85, 0, 'free', { top: 0x2f6a52 }), who(cu - 0.5, cv + 1.5, Math.PI, 'phone'), who(-9.6, 1.2, 0.5, 'cheer', { top: 0x2a2a30 }), who(-10.9, 0.2, 1.4, 'talk', { top: 0xe7a9b8 }), who(4.8, 3.9, -2.4, 'talk'), who(5.7, 3.3, 0.9, 'talk'), who(-21.4, -27.4, 0.6, 'photo'), who(22.4, 10.8, 2.6, 'gawk')]);
  yield 'school people';
  const at = (u: number, v: number): readonly [number, number, number] => ((p) => [p[0], 0, p[1]] as const)(F.g(u, v));
  b.shopSpots.push({ kind: 'store', position: b.toWorld(...at(cu, cv + 0.75)), radius: 1.7, label: 'Courtyard Coffee', hint: 'see what is in the jar', catalog: 'fifth-street-coffee' });
  let [told, seen] = [0, 0];
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(...at(-10.2, 0.9)), radius: 1.5, label: 'The dancers', hint: 'watch them stretch', say: () => DANCER[told++ % DANCER.length] });
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(...at(COURT[0] + 0.95, 0.05)), radius: 1.2, label: 'The wall fountain', hint: 'have a drink', say: () => ['Lou drinks from a fountain built for second graders. It is exactly the right height.', 'The water tastes of 1936 and green tile.'][seen++ % 2] });
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(...at(17, PASS.v)), end: b.toWorld(...at(20, PASS.v)), radius: 1.1, label: 'Class photographs', hint: 'look at them', say: () => 'Four rows of children squinting into the sun of Fifth Street. In every one of them, bottom left, there is a cat.' });
  const [lx, lz] = F.g(-4, 0.4);
  b.light(0xffdca6, 9, 17, lx, 2.8, lz, 0.1);
  const [mx, mz] = F.g(-15, 0.4);
  b.light(0xffdca6, 6, 13, mx, 2.8, mz, 0.1);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [road, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: ME.id,
    zone: ME.zone,
    origin: ME.origin,
    site: ME.site,
    seenFrom: 340, near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 45000, geometryMB: 3, canvasMB: 12 },
    pieces: [walls, (b) => grounds(b, (x, z, r) => road.blocks(x, z, r))],
  });
}
