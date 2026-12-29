// What the four wedding chapels are built with (heroChapelsPlan.ts): walls, roofs and boxes given in a front's own numbers, one paint to a material for the
// whole place, one painted sheet for its doors, windows and boards, iron fences, steeples and urns.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { footprintBoxes } from '../world/buildingGen.ts';
import type { Front, P } from './heroChapelsPlan.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { paint, washed } from './heroLinqKit.ts';
import { picture, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { Sheet } from './placeKit.ts';
import type { Cell } from './placeKit.ts';

/** How high a chapel's own paving lies (plazaFloor's `y`): over the concrete the tiles lay round every building, so only where the map has no road or walk. */
export const FLOOR_Y = 0.024;

/** A front in the district's own numbers: u to the right of somebody looking at it, y up, v towards them. */
export class Frame {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  private readonly cos: number;
  private readonly sin: number;
  constructor(x: number, z: number, yaw: number) {
    [this.x, this.z, this.yaw, this.cos, this.sin] = [x, z, yaw, Math.cos(yaw), Math.sin(yaw)];
  }
  static of(f: Front, o: { readonly x: number; readonly z: number }): Frame {
    return new Frame(f.x - o.x, f.z - o.z, f.yaw);
  }
  g(u: number, v: number): P2 {
    return [this.x + u * this.cos + v * this.sin, this.z - u * this.sin + v * this.cos];
  }
  p(u: number, y: number, v: number): P3 {
    const [x, z] = this.g(u, v);
    return [x, y, z];
  }
  /** The front at (u, v) that looks `quarters` turns to the left of this one: 1 is the right side of the house, 2 its back. */
  turn(u: number, v: number, quarters: number): Frame {
    return new Frame(...this.g(u, v), this.yaw + (quarters * Math.PI) / 2);
  }
  /** Any other way of standing there. */
  at(u: number, v: number, yaw = 0): Frame {
    return new Frame(...this.g(u, v), this.yaw + yaw);
  }
}

// ---- drawing in a frame

const len = (a: P3, b: P3): number => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** A flat four-cornered piece, seen from the front: bottom left, bottom right, top right, top left, in the frame's numbers; the picture lies on it in metres. */
export function sheetOf(f: Faces, F: Frame, bl: P3, br: P3, tr: P3, tl: P3, c: number): void {
  const [a, b, d, e] = [bl, br, tr, tl].map((p) => F.p(...p));
  f.quad(a, b, d, e, c, 0, len(a, b), bl[1], bl[1] + len(a, e));
}

/** The leaning back of a chair: from (height, out) at its foot to (height, out) at its top, seen from both sides. */
export function leaning(f: Faces, F: Frame, u0: number, u1: number, [y0, v0]: P2, [y1, v1]: P2, c: number): void {
  sheetOf(f, F, [u0, y0, v0], [u1, y0, v0], [u1, y1, v1], [u0, y1, v1], c);
  sheetOf(f, F, [u1, y0, v0 - 0.05], [u0, y0, v0 - 0.05], [u0, y1, v1 - 0.05], [u1, y1, v1 - 0.05], c);
  sheetOf(f, F, [u0, y1, v1], [u1, y1, v1], [u1, y1, v1 - 0.05], [u0, y1, v1 - 0.05], c);
}

/** An upright wall from (u0, v0), at the viewer's left, to (u1, v1). */
export function wall(f: Faces, F: Frame, u0: number, v0: number, u1: number, v1: number, y0: number, y1: number, c: number): void {
  const along = Math.abs(u1 - u0) > Math.abs(v1 - v0) ? u0 : v0;
  f.quad(F.p(u0, y0, v0), F.p(u1, y0, v1), F.p(u1, y1, v1), F.p(u0, y1, v0), c, along, along + Math.hypot(u1 - u0, v1 - v0), y0, y1);
}

export function box(f: Faces, F: Frame, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, c: number, under = true): void {
  wall(f, F, u0, v1, u1, v1, y0, y1, c);
  wall(f, F, u1, v1, u1, v0, y0, y1, c);
  wall(f, F, u1, v0, u0, v0, y0, y1, c);
  wall(f, F, u0, v0, u0, v1, y0, y1, c);
  sheetOf(f, F, [u0, y1, v1], [u1, y1, v1], [u1, y1, v0], [u0, y1, v0], c);
  if (under) sheetOf(f, F, [u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1], c);
}

/** A flat shape standing upright at depth v, its corners as u and y against the clock; `d` metres thick towards the back, or a face alone. */
export function plate(f: Faces, F: Frame, ring: readonly P2[], v: number, c: number, d = 0, edge = c, back = true): void {
  const pts = ring.map(([x, y]) => new THREE.Vector2(x, y));
  for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) {
    const [p, q, r] = t.map((n) => ring[n]);
    const [i, j, k] = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0 ? t : [t[0], t[2], t[1]];
    f.tri(...([i, j, k].map((n) => F.p(ring[n][0], ring[n][1], v)) as [P3, P3, P3]), c);
    if (d && back) f.tri(...([k, j, i].map((n) => F.p(ring[n][0], ring[n][1], v - d)) as [P3, P3, P3]), c);
  }
  if (!d) return;
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]];
    f.quad(F.p(a[0], a[1], v), F.p(a[0], a[1], v - d), F.p(b[0], b[1], v - d), F.p(b[0], b[1], v), edge, 0, 0, 0, 0);
  }
}

export interface House {
  /** Across the gable, and back from it. */
  w: number;
  d: number;
  /** The walls' top, and how much higher the ridge is. */
  eaves: number;
  rise: number;
  /** How far the roof hangs over: at the sides, over the gable, at the back. */
  over?: number;
  overFront?: number;
  overBack?: number;
  wall: Faces;
  c: number;
  roof: number;
  trim: number;
  under?: number;
  /** The slab of the roof, upright. */
  thick?: number;
  /** Walls from here up. */
  from?: number;
  /** Leaves walls out: a porch has only its gable, a wing that runs into another has no back. */
  sides?: boolean;
  back?: boolean;
  /** The gable's wall only above the eaves. */
  gableOnly?: boolean;
}

/** A house with its gable towards the frame's front, the middle of its front wall at (0, 0). */
export function house(k: Kit, F: Frame, o: House): void {
  const { w, d, eaves, rise, over = 0.35, overFront = 0.4, overBack = 0.2, c, roof, trim, under = 0xf2efe8, thick = 0.2, from = 0, sides = true, back = true } = o;
  const h = w / 2;
  const fall = rise / h;
  const top = eaves + rise;
  if (!o.gableOnly) wall(o.wall, F, -h, 0, h, 0, from, eaves, c);
  gable(o.wall, F, h, 0, eaves, rise, c);
  if (sides) {
    wall(o.wall, F, h, 0, h, -d, from, eaves, c);
    wall(o.wall, F, -h, -d, -h, 0, from, eaves, c);
  }
  if (back) {
    const B = F.turn(0, -d, 2);
    if (!o.gableOnly) wall(o.wall, B, -h, 0, h, 0, from, eaves, c);
    gable(o.wall, B, h, 0, eaves, rise, c);
  }
  const a = h + over;
  const low = eaves - over * fall;
  const [v1, v0] = [overFront, -d - overBack];
  // the two slopes, their undersides, the boards along the eaves and up the gables
  sheetOf(k.roof, F, [a, low + thick, v1], [a, low + thick, v0], [0, top + thick, v0], [0, top + thick, v1], roof);
  sheetOf(k.roof, F, [-a, low + thick, v0], [-a, low + thick, v1], [0, top + thick, v1], [0, top + thick, v0], roof);
  const P = k.plain;
  sheetOf(P, F, [0, top, v1], [0, top, v0], [a, low, v0], [a, low, v1], under);
  sheetOf(P, F, [0, top, v0], [0, top, v1], [-a, low, v1], [-a, low, v0], under);
  wall(P, F, a, v1, a, v0, low, low + thick, trim);
  wall(P, F, -a, v0, -a, v1, low, low + thick, trim);
  for (const [s, v] of [[1, v1], [-1, v0]]) {
    const X = F.at(0, v, s > 0 ? 0 : Math.PI);
    for (const m of [1, -1]) {
      const e: [P3, P3] = m > 0 ? [[0, top, 0], [a, low, 0]] : [[-a, low, 0], [0, top, 0]];
      const up = (p: P3): P3 => [p[0], p[1] + thick, 0];
      sheetOf(P, X, e[0], e[1], up(e[1]), up(e[0]), trim);
    }
  }
}

function gable(f: Faces, F: Frame, h: number, v: number, eaves: number, rise: number, c: number): void {
  f.fan([F.p(-h, eaves, v), F.p(h, eaves, v), F.p(0, eaves + rise, v)], [[-h, eaves], [h, eaves], [0, eaves + rise]], c);
}

/** A pointed steeple on a square foot. */
export function spire(f: Faces, F: Frame, u: number, v: number, half: number, y0: number, y1: number, c: number, blunt = 0): void {
  const ring = (r: number, y: number): P3[] => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => F.p(u + a * r, y, v + b * r));
  const [low, high] = [ring(half, y0), ring(blunt, y1)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    if (blunt) f.quad(low[i], low[j], high[j], high[i], c, 0, 0, 0, 0);
    else f.tri(low[i], low[j], high[i], c);
  }
}

/** A garden urn: a foot, a stem, a wide bowl; `h` metres high. */
export function urn(f: Faces, x: number, z: number, h: number, c: number, y = 0): void {
  f.box(x, y + h * 0.05, z, h * 0.52, h * 0.1, h * 0.52, 0, c, false);
  f.post(x, z, h * 0.2, y + h * 0.1, y + h * 0.34, c, 8, h * 0.09);
  f.post(x, z, h * 0.09, y + h * 0.34, y + h * 0.46, c, 8, h * 0.2);
  f.post(x, z, h * 0.2, y + h * 0.46, y + h * 0.72, c, 14, h * 0.4);
  f.post(x, z, h * 0.4, y + h * 0.72, y + h * 0.98, c, 14, h * 0.36);
  f.post(x, z, h * 0.44, y + h * 0.95, y + h, c, 14);
}

/** Points along a line every `step` metres or so, both ends kept. */
export function paced(line: readonly P2[], step: number): P2[] {
  const lens = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
  const whole = lens.reduce((s, l) => s + l, 0);
  const n = Math.max(1, Math.round(whole / step));
  return Array.from({ length: n + 1 }, (_, k) => {
    let s = (whole * k) / n;
    let i = 0;
    while (i < lens.length - 1 && s > lens[i]) s -= lens[i++];
    const t = Math.min(1, s / lens[i]);
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t] as const;
  });
}

export interface Fence {
  h: number;
  /** Between two bars, and their thickness. */
  gap?: number;
  bar?: number;
  c: number;
  y?: number;
  /** The tops rise and fall by this much from post to post. */
  wave?: number;
  /** Metres between posts. */
  span?: number;
  /** Spikes on the bars. */
  spikes?: boolean;
  solid?: boolean;
}

/** An iron fence along a line (the district's own numbers): posts, two rails, upright bars. Gives back where its posts stand. */
export function fence(b: DistrictBuilder, f: Faces, line: readonly P2[], o: Fence): P2[] {
  const { h, gap = 0.13, bar = 0.022, c, y = 0, wave = 0, span = 2.2, spikes = false, solid: shut = true } = o;
  const posts: P2[] = [];
  for (let i = 1; i < line.length; i++) {
    const leg = paced([line[i - 1], line[i]], span);
    posts.push(...(i === 1 ? leg : leg.slice(1)));
    for (let j = 1; j < leg.length; j++) {
      const [p, q] = [leg[j - 1], leg[j]];
      for (const r of [0.16, h - 0.2 - wave]) f.bar([p[0], y + r, p[1]], [q[0], y + r, q[1]], bar * 1.7, c);
      const bars = paced([p, q], gap);
      bars.slice(1, -1).forEach(([x, z], n) => {
        const t = (n + 1) / (bars.length - 1);
        const tall = h - 0.06 - wave * Math.sin(t * Math.PI);
        stick(f, x, z, bar, y + 0.06, y + tall, c, spikes);
      });
      if (shut) for (const [x, z] of paced([p, q], 0.7)) b.collider(x - 0.12, x + 0.12, z - 0.12, z + 0.12, y, y + h, true);
    }
  }
  for (const [x, z] of posts) f.box(x, y + h / 2, z, 0.075, h, 0.075, 0, c, false);
  return posts;
}
/** A thin upright bar: three sides are enough for it. */
function stick(f: Faces, x: number, z: number, w: number, y0: number, y1: number, c: number, spike: boolean): void {
  const at = (i: number): P2 => [x + Math.cos(i * 2.0944) * w * 0.62, z + Math.sin(i * 2.0944) * w * 0.62];
  for (let i = 0; i < 3; i++) {
    const [a, d] = [at(i), at(i + 1)];
    f.quad([d[0], y0, d[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [d[0], y1, d[1]], c, 0, 0, 0, 0);
    if (spike) f.tri([d[0], y1, d[1]], [a[0], y1, a[1]], [x, y1 + 0.1, z], c);
  }
}

/** Solid boxes under a rectangle of a front. */
export function solid(b: DistrictBuilder, F: Frame, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, shut = true): void {
  solidRing(b, [F.g(u0, v0), F.g(u1, v0), F.g(u1, v1), F.g(u0, v1)], y0, y1, shut);
}
export function solidRing(b: DistrictBuilder, ring: readonly P2[], y0: number, y1: number, shut = true): void {
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring as [number, number][], h: [] })) b.collider(x0, x1, z0, z1, y0, y1, shut);
}

/** An outline of the map in the district's own numbers. */
export const local = (ring: readonly P[], o: { readonly x: number; readonly z: number }): P2[] => ring.map(([x, z]) => [x - o.x, z - o.z] as const);

/** The points of an arc in a front's u and y, from angle `a0` to `a1` (0 is right, a quarter up), `ry` high. */
export function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): P2[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as const;
  });
}

/** A low wall along a line, `t` thick, its height given for each share of the way. */
export function lowWall(b: DistrictBuilder, f: Faces, line: readonly P2[], t: number, high: (s: number) => number, c: number): void {
  const n = line.length - 1;
  const side = (i: number, s: number): P2 => {
    const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(n, i + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [line[i][0] + ((q[1] - p[1]) / l) * s, line[i][1] - ((q[0] - p[0]) / l) * s];
  };
  const [near, far] = [line.map((_, i) => side(i, t / 2)), line.map((_, i) => side(i, -t / 2))];
  let run = 0;
  for (let i = 1; i <= n; i++) {
    const [h0, h1] = [high((i - 1) / n), high(i / n)];
    const l = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    const up = (p: P2, y: number): P3 => [p[0], y, p[1]];
    f.fan([up(near[i], 0), up(near[i - 1], 0), up(near[i - 1], h0), up(near[i], h1)], [[-run - l, 0], [-run, 0], [-run, h0], [-run - l, h1]], c);
    f.fan([up(far[i - 1], 0), up(far[i], 0), up(far[i], h1), up(far[i - 1], h0)], [[run, 0], [run + l, 0], [run + l, h1], [run, h0]], c);
    f.fan([up(near[i], h1), up(near[i - 1], h0), up(far[i - 1], h0), up(far[i], h1)], [[-run - l, 0], [-run, 0], [-run, t], [-run - l, t]], c);
    for (const [x, z] of paced([line[i - 1], line[i]], 0.5)) b.collider(x - t / 2, x + t / 2, z - t / 2, z + t / 2, 0, Math.max(h0, h1), false);
    run += l;
  }
  for (const [i, h] of [[0, high(0)], [n, high(1)]] as const) {
    const [p, q] = i ? [far[i], near[i]] : [near[i], far[i]];
    f.fan([[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]], [[0, 0], [t, 0], [t, h], [0, h]], c);
  }
}

/** Bulbs along a line given in a frame, `step` metres apart, `r` big. */
export function bulbs(f: Faces, F: Frame, line: readonly P2[], v: number, step: number, r = 0.045, c = 0xffe2a0): void {
  for (const [u, y] of paced(line, step)) f.box(...F.p(u, y, v), r * 2, r * 2, r * 2, F.yaw, c);
}

/** A piece of the painted sheet, upright in a frame, its middle at u and its foot at y. */
export function hangCell(s: Sheet, c: Cell, F: Frame, u: number, y: number, w: number, h: number, v: number): void {
  const [l, r] = [u - w / 2, u + w / 2];
  s.quad(c, F.p(l, y + h, v), F.p(r, y + h, v), F.p(r, y, v), F.p(l, y, v));
}

/** An outline a little wider all round (its corners pushed out). */
export function grown(r: readonly P2[], d: number): P2[] {
  let area = 0;
  r.forEach((p, i) => (area += p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1]));
  const s = area > 0 ? 1 : -1;
  return r.map((p, i) => {
    const [a, c] = [r[(i + r.length - 1) % r.length], r[(i + 1) % r.length]];
    const n = (u: P2, v: P2): P2 => {
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
      return [((v[1] - u[1]) / l) * s, (-(v[0] - u[0]) / l) * s];
    };
    const [m, q] = [n(a, p), n(p, c)];
    const t = d / (1 + m[0] * q[0] + m[1] * q[1]);
    return [p[0] + (m[0] + q[0]) * t, p[1] + (m[1] + q[1]) * t] as const;
  });
}

// ---- the paints

/** Everything one chapel is made of, gathered while it is built, one mesh to a paint at the end. */
export class Kit {
  /** White lap boards, stone, roofs with a picture; the colour is the corners'. */
  readonly boards = new Faces();
  readonly stone = new Faces();
  readonly roof = new Faces();
  readonly plain = new Faces();
  readonly metal = new Faces();
  /** Bulbs and tubes: on by day too, and those that come on at dusk. */
  readonly glow = new Faces();
  readonly lamp = new Faces();
  /** Doors, windows, boards, scrolls: painted by day and by night, cut out where nothing is painted. */
  readonly art: Sheet;
  private readonly b: DistrictBuilder;
  private readonly rock: 'river' | 'block';

  /** The one of this district: the garden and the house share its paints. */
  static of(b: DistrictBuilder, rock: 'river' | 'block'): Kit {
    let k = kits.get(b);
    if (!k) kits.set(b, (k = new Kit(b, rock)));
    return k;
  }

  private constructor(b: DistrictBuilder, rock: 'river' | 'block') {
    this.b = b;
    this.rock = rock;
    this.art = new Sheet(b, 1024, true);
  }

  /** Once, at the end of the last piece. */
  *finish(): Generator<string> {
    const { b } = this;
    if (this.boards.corners) this.boards.mesh(b, washed(b, { map: repeating(b, 1 / 3.2, 1, lapBoards), roughness: 0.8 }, 0.42));
    if (this.stone.corners) this.stone.mesh(b, washed(b, { map: this.rock === 'river' ? repeating(b, 0.5, 0.5, riverStone) : repeating(b, 1 / 1.6, 1 / 1.2, blocks), roughness: 0.92 }, 0.3));
    yield 'chapel walls';
    if (this.roof.corners) this.roof.mesh(b, washed(b, { map: repeating(b, 0.5, 1 / 1.2, shingles), roughness: 0.92 }, 0.1));
    this.plain.mesh(b, washed(b, { roughness: 0.75 }, 0.34));
    if (this.metal.corners) this.metal.mesh(b, washed(b, { roughness: 0.4, metalness: 0.5 }, 0.12));
    yield 'chapel roofs';
    this.glow.mesh(b, b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true })), false);
    this.lamp.mesh(b, paint(b, { roughness: 0.6 }, 0.06, 1, 1), false);
    yield 'chapel lights';
    yield* this.art.build(0, 0.64, { alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55 });
  }
}

const kits = new WeakMap<DistrictBuilder, Kit>();

/** Leaves and flowers with a colour at every corner. */
export const leafPaint = (b: DistrictBuilder): THREE.Material => std(b, { vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });

function repeating(b: DistrictBuilder, across: number, up: number, draw: (g: Ctx) => void): THREE.CanvasTexture {
  const t = picture(b, PIC, PIC, draw, true);
  t.repeat.set(across, up);
  return t;
}
const PIC = 256;
const grey = (v: number): string => `rgb(${v | 0},${v | 0},${v | 0})`;

/** Six boards to the metre, each with the shadow of the one over it. */
function lapBoards(g: Ctx): void {
  const h = PIC / 6;
  for (let i = 0; i < 6; i++) {
    const y = i * h;
    const sun = g.createLinearGradient(0, y, 0, y + h);
    sun.addColorStop(0, '#9d9fa3');
    sun.addColorStop(0.12, '#dfe0e0');
    sun.addColorStop(0.3, '#f6f6f4');
    sun.addColorStop(1, '#ffffff');
    g.fillStyle = sun;
    g.fillRect(0, y, PIC, h + 1);
    g.fillStyle = 'rgba(90,92,96,0.5)';
    g.fillRect((i * 97) % PIC, y + 3, 1.2, h - 3);
  }
}

/** Courses of three-tab shingles. */
function shingles(g: Ctx): void {
  const rows = 6;
  const h = PIC / rows;
  let s = 7;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < 8; j++) {
      s = (s * 16807) % 2147483647;
      const w = PIC / 8;
      const x = j * w + (i % 2 ? w / 2 : 0);
      g.fillStyle = grey(188 + (s % 60));
      for (const o of [0, -PIC]) g.fillRect(x + o, i * h, w, h);
      g.fillStyle = 'rgba(30,32,36,0.55)';
      for (const o of [0, -PIC]) g.fillRect(x + o, i * h, 1.6, h);
    }
    g.fillStyle = 'rgba(25,27,31,0.6)';
    g.fillRect(0, (i + 1) * h - 3.4, PIC, 3.4);
  }
}

/** Round river stones in pale mortar, four metres square of them to a picture of two. */
function riverStone(g: Ctx): void {
  g.fillStyle = '#d9d6cc';
  g.fillRect(0, 0, PIC, PIC);
  let s = 3;
  const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  const n = 7;
  const w = PIC / n;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const [x, y] = [(i + (j % 2 ? 0.5 : 0) + (r() - 0.5) * 0.24) * w, (j + 0.5 + (r() - 0.5) * 0.2) * w];
      const [rx, ry, t, v] = [w * (0.44 + r() * 0.12), w * (0.4 + r() * 0.12), r() * 3, 128 + r() * 80];
      const warm = r() * 16;
      for (const ox of [-PIC, 0, PIC]) {
        for (const oy of [-PIC, 0, PIC]) {
          if (x + ox < -w || x + ox > PIC + w || y + oy < -w || y + oy > PIC + w) continue;
          g.beginPath();
          g.ellipse(x + ox, y + oy, rx, ry, t, 0, Math.PI * 2);
          g.fillStyle = 'rgba(60,56,50,0.75)';
          g.fill();
          g.beginPath();
          g.ellipse(x + ox - 1, y + oy - 1.6, rx * 0.88, ry * 0.86, t, 0, Math.PI * 2);
          g.fillStyle = `rgb(${(v + warm) | 0},${(v + warm * 0.4) | 0},${(v - warm * 0.4) | 0})`;
          g.fill();
          g.beginPath();
          g.ellipse(x + ox - 3, y + oy - 4, rx * 0.5, ry * 0.42, t, 0, Math.PI * 2);
          g.fillStyle = 'rgba(255,255,255,0.16)';
          g.fill();
        }
      }
    }
  }
}

/** Split-faced blocks, 40 by 20 cm. */
function blocks(g: Ctx): void {
  g.fillStyle = '#8d8a84';
  g.fillRect(0, 0, PIC, PIC);
  let s = 5;
  const [w, h] = [PIC / 4, PIC / 6];
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 4; i++) {
      s = (s * 16807) % 2147483647;
      const x = i * w + (j % 2 ? w / 2 : 0);
      for (const o of [0, -PIC]) {
        g.fillStyle = grey(176 + (s % 62));
        g.fillRect(x + o + 1.2, j * h + 1.2, w - 2.4, h - 2.4);
        g.fillStyle = 'rgba(255,255,255,0.18)';
        g.fillRect(x + o + 1.2, j * h + 1.2, w - 2.4, 3);
        for (let q = 0; q < 14; q++) {
          s = (s * 16807) % 2147483647;
          g.fillStyle = s % 2 ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.1)';
          g.fillRect(x + o + 3 + (s % (w - 12)), j * h + 4 + ((s >> 8) % (h - 12)), 7, 5);
        }
      }
    }
  }
}
