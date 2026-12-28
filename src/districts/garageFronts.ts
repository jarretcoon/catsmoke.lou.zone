// The outside of the car parks nobody drew by hand (some hundred of them, on the Strip and downtown): a picture of decks and cars with the real edges of those
// decks and their columns standing out from it, a portal with its name where a driveway of the map runs up to the wall (scripts/garage-doors.mjs), its hall seen
// through a let-down grille, and two stair towers with a blue P. They were flat grey stripes. Pure: it lays into `parts` and gives the boards. Local metres.
import DOORS from '../../data/street/garage-doors.json' with { type: 'json' };
import { cleanRing, hash32, inRing, lin, part } from '../world/buildingGen.ts';
import type { Parts, Ring } from '../world/buildingGen.ts';
import type { NameSign, Surroundings } from '../world/nameSigns.ts';
import { isPlainGarage, ringBlock } from '../world/realBuildings.ts';
import type { Group } from '../world/realBuildings.ts';

type Col = [number, number, number];
type P3 = [number, number, number];
type Span = [number, number];

/** What the picture shows (wallPictures.ts, `garage`): two decks tall, a column every six metres, four to its width. */
const [PIC_M, BAY_M] = [24, 6];
/** How far the decks' edges, the columns, a portal and a stair tower stand out. */
const [EDGE_OUT, COLUMN_OUT, PORTAL_OUT, STAIR_OUT] = [0.22, 0.32, 0.55, 0.75];
const PARAPET_M = 1.1;
/** A portal is as high as the lanes are kept clear (laneBoxes.ts HEADROOM), and a hand more. */
const OPEN_M = 4.55;
const HALL_M = 1.68;

const TONES = [0xe4ddcf, 0xd9cdb4, 0xd2ccc0, 0xe0d2b8, 0xcfc6b6];
const ACCENTS = [0x1f5b8a, 0x2f6b46, 0x9a3a28, 0x3a4450, 0x8a6a2a];
/** The colour of whose it is. */
const HOUSES: readonly [RegExp, number][] = [
  [/mgm/i, 0x1f6b46], [/paris/i, 0x23448a], [/linq/i, 0xc8385a], [/treasure|mirage/i, 0x7a2a20], [/flamingo/i, 0xd8488a], [/harrah/i, 0x5a2a7a], [/bellagio/i, 0x8a7446], [/aria|vdara|mandarin/i, 0x3a4450],
  [/luxor|mandalay/i, 0x9a7420], [/excalibur/i, 0x2a4a9a], [/golden nugget/i, 0xb8862a], [/binion|four queens|plaza/i, 0x8a1c24], [/california/i, 0x1f6b5a], [/city hall|county|federal|court/i, 0x2a3a5a], [/t-mobile/i, 0xb8186a],
  [/circa|mahal/i, 0x1c2a5a], [/zappos/i, 0x1f5b9a], [/outlets/i, 0x2f6a6a],
];
const [STEEL, DARK, FLOOR, INSIDE] = [0x5a5e63, 0x24272a, 0x4a4a4a, 0x9a968c].map(lin);
const hex = (c: number): string => c.toString(16).padStart(6, '0');

/** A ring without the corners that lie on the line from the one before to the one after, a foot to spare: the map bends a wall where a driveway meets it. */
const LOOSE_M = 0.42;
export function straight(r: Ring): Ring {
  const n = r.length;
  const turns = (i: number): boolean => {
    const [p, q, s] = [r[(i + n - 1) % n], r[i], r[(i + 1) % n]];
    return Math.abs((q[0] - p[0]) * (s[1] - q[1]) - (q[1] - p[1]) * (s[0] - q[0])) > 0.05 * Math.hypot(q[0] - p[0], q[1] - p[1]) * Math.hypot(s[0] - q[0], s[1] - q[1]);
  };
  const first = r.findIndex((_, i) => turns(i));
  if (first < 0) return r;
  const out: Ring = [];
  for (let i = 0; i < n;) {
    const p = r[(first + i) % n];
    out.push(p);
    let k = i + 1;
    // as far on as every corner passed over stays on the line
    while (k < n) {
      const s = r[(first + k + 1) % n];
      const [dx, dz] = [s[0] - p[0], s[1] - p[1]];
      const l = Math.hypot(dx, dz) || 1;
      let ok = true;
      for (let m = i + 1; m <= k && ok; m++) {
        const q = r[(first + m) % n];
        const u = ((q[0] - p[0]) * dx + (q[1] - p[1]) * dz) / l;
        ok = u > 0 && u < l && Math.abs((q[0] - p[0]) * dz - (q[1] - p[1]) * dx) / l < LOOSE_M;
      }
      if (!ok) break;
      k++;
    }
    i = k;
  }
  return out.length > 2 ? out : r;
}

/** Garages that carry a resort's name but not on the map. */
const UNNAMED: Record<string, string> = { 'way/146612127': 'Palace Station Self Parking', 'relation/19559597': 'Palace Station Self Parking' };

/** What the board over a way in says. */
export function boardLines(name: string): string[] {
  const s = name.split(/;|\s+-\s+/)[0].replace(/\s*(hotel and casino|gambling hall and hotel|hotel & casino|at circa.*|las vegas(?= (self|premium)))/gi, '').trim();
  const m = /^(.*?)\s*((?:self|valet|employee) parking|parking garage|garage|parking)\b.*$/i.exec(s);
  if (!m) return ['PARKING'];
  const kind = /self/i.test(m[2]) ? 'SELF PARKING' : /valet/i.test(m[2]) ? 'VALET PARKING' : /employee/i.test(m[2]) ? 'EMPLOYEE PARKING' : /garage/i.test(m[2]) && m[1] ? 'GARAGE' : 'PARKING';
  return m[1] ? [m[1].toUpperCase(), kind] : [kind];
}

/** One wall from `a` along `u`, its outside to the side of `n`: points and boxes by metres along, up and out. */
class Wall {
  readonly u: [number, number];
  readonly n: [number, number];
  readonly len: number;
  readonly bays: number;
  private readonly a: [number, number];
  private readonly parts: Parts;

  constructor(parts: Parts, a: [number, number], b: [number, number]) {
    this.parts = parts;
    this.a = a;
    this.len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.u = [(b[0] - a[0]) / this.len, (b[1] - a[1]) / this.len];
    this.n = [this.u[1], -this.u[0]];
    this.bays = this.len > BAY_M * 0.7 ? Math.round(this.len / BAY_M) : 0;
  }
  at(s: number, out: number): [number, number] {
    return [this.a[0] + this.u[0] * s + this.n[0] * out, this.a[1] + this.u[1] * s + this.n[1] * out];
  }
  p(s: number, y: number, out: number): P3 {
    const [x, z] = this.at(s, out);
    return [x, y, z];
  }
  /** Four corners seen from the front, from the lower left on, anticlockwise. */
  quad(key: string, q: readonly [P3, P3, P3, P3], n: P3, col: Col, uv: readonly [number, number][] = [[0, 0], [0, 0], [0, 0], [0, 0]]): void {
    const p = part(this.parts, key);
    const base = p.pos.length / 3;
    for (const [i, v] of q.entries()) {
      p.pos.push(...v);
      p.nrm.push(...n);
      p.col.push(...col);
      p.uv.push(...uv[i]);
    }
    p.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  /** (the reader's left is where the wall ends: its outside is on the right hand of whoever walks it) */
  face(key: string, s0: number, s1: number, y0: number, y1: number, out: number, col: Col, uv?: readonly [number, number][]): void {
    this.quad(key, [this.p(s1, y0, out), this.p(s0, y0, out), this.p(s0, y1, out), this.p(s1, y1, out)], [this.n[0], 0, this.n[1]], col, uv);
  }
  /** The painted wall. `deck`: how tall one of its storeys is. */
  picture(s0: number, s1: number, y0: number, y1: number, deck: number, col: Col): void {
    const u = (s: number): number => (this.bays ? (s / this.len) * this.bays * BAY_M : 0.5 + (s / this.len) * 4) / PIC_M;
    const v = (y: number): number => y / (2 * deck);
    this.face('wall/garage', s0, s1, y0, y1, 0, col, [[u(s1), v(y0)], [u(s0), v(y0)], [u(s0), v(y1)], [u(s1), v(y1)]]);
  }
  /** A box against the wall: front, both ends, and its top and underside unless `post`. */
  box(key: string, s0: number, s1: number, y0: number, y1: number, out0: number, out1: number, col: Col, post = false): void {
    const [n, u] = [this.n, this.u];
    this.face(key, s0, s1, y0, y1, out1, col);
    this.quad(key, [this.p(s0, y0, out1), this.p(s0, y0, out0), this.p(s0, y1, out0), this.p(s0, y1, out1)], [-u[0], 0, -u[1]], col);
    this.quad(key, [this.p(s1, y0, out0), this.p(s1, y0, out1), this.p(s1, y1, out1), this.p(s1, y1, out0)], [u[0], 0, u[1]], col);
    if (post) return;
    this.quad(key, [this.p(s1, y1, out1), this.p(s0, y1, out1), this.p(s0, y1, out0), this.p(s1, y1, out0)], [0, 1, 0], col);
    if (y0 > 0.1) this.quad(key, [this.p(s1, y0, out0), this.p(s0, y0, out0), this.p(s0, y0, out1), this.p(s1, y0, out1)], [0, -1, 0], col);
    void n;
  }
  board(kind: NameSign['kind'], lines: string[], s: number, y: number, out: number, w: number, h: number, bg: string, fg: string): NameSign {
    const [x, z] = this.at(s, out);
    return { kind, lines, bg, fg, font: 0, x, y, z, nx: this.n[0], nz: this.n[1], w, h, deep: 0 };
  }
}

/** `spans` without what `cuts` take. */
function without(spans: readonly Span[], cuts: readonly Span[]): Span[] {
  let out = [...spans];
  for (const [c0, c1] of cuts) out = out.flatMap(([a, b]): Span[] => (c1 <= a || c0 >= b ? [[a, b]] : ([[a, c0], [c1, b]] as Span[]).filter(([p, q]) => q - p > 0.05)));
  return out;
}

/** A way in: piers and a lintel with the name, the hall behind, and the grille that is down. */
function portal(w: Wall, s: number, half: number, open: boolean, top: number, accent: number, tone: Col, lines: string[], signs: NameSign[]): void {
  const [s0, s1] = [s - half, s + half];
  const paint = lin(accent);
  for (const [a, b] of [[s0 - 0.75, s0], [s1, s1 + 0.75]]) w.box('paint', a, b, 0, top, -0.1, PORTAL_OUT, tone);
  w.box('paint', s0 - 0.75, s1 + 0.75, OPEN_M, top, -0.1, PORTAL_OUT + 0.04, paint);
  signs.push(w.board('board', lines, s, OPEN_M + 0.12, PORTAL_OUT + 0.06, Math.min(6.4, half * 2 + 1.2), top - OPEN_M - 0.24, hex(accent), 'fff6dc'));
  if (open) return; // (the lane's own lining is its hall: laneLining.ts)
  // the hall
  const deep = HALL_M;
  const lampAt = [0.3, 0.7];
  w.quad('paint', [w.p(s0, 0.02, 0), w.p(s1, 0.02, 0), w.p(s1, 0.02, -deep), w.p(s0, 0.02, -deep)], [0, 1, 0], FLOOR);
  w.quad('paint', [w.p(s0, OPEN_M, 0), w.p(s0, OPEN_M, -deep), w.p(s1, OPEN_M, -deep), w.p(s1, OPEN_M, 0)], [0, -1, 0], INSIDE);
  for (const [e, k] of [[s0, 1], [s1, -1]] as const) w.quad('paint', k > 0 ? [w.p(e, 0, 0), w.p(e, 0, -deep), w.p(e, OPEN_M, -deep), w.p(e, OPEN_M, 0)] : [w.p(e, 0, -deep), w.p(e, 0, 0), w.p(e, OPEN_M, 0), w.p(e, OPEN_M, -deep)], [w.u[0] * k, 0, w.u[1] * k], INSIDE);
  // (the end of the driveway's own lining stands just behind: what is seen of the deck is the picture's, between two of its columns)
  const [u0, u1, v0, v1] = [0.32 / PIC_M, 5.68 / PIC_M, 1.12 / 6.8, 2.96 / 6.8];
  w.face('wall/garage', s0, s1, 0, OPEN_M, -deep, INSIDE, [[u1, v0], [u0, v0], [u0, v1], [u1, v1]]);
  for (const f of lampAt) w.quad('underside', [w.p(s - 1.1, OPEN_M - 0.05, -deep * f + 0.15), w.p(s - 1.1, OPEN_M - 0.05, -deep * f - 0.15), w.p(s + 1.1, OPEN_M - 0.05, -deep * f - 0.15), w.p(s + 1.1, OPEN_M - 0.05, -deep * f + 0.15)], [0, -1, 0], tone);
  // the grille
  const n = Math.max(4, Math.round((half * 2) / 0.55));
  for (let i = 1; i < n; i++) w.box('steel', s0 + ((s1 - s0) * i) / n - 0.025, s0 + ((s1 - s0) * i) / n + 0.025, 0, OPEN_M, -1.42, -1.36, STEEL, true);
  for (let y = 0.1; y < OPEN_M; y += 0.72) w.box('steel', s0, s1, y, y + 0.06, -1.4, -1.33, STEEL);
  w.box('steel', s - 1.35, s + 1.35, 2.05, 2.85, -1.34, -1.24, DARK);
  signs.push(w.board('board', ['LOT FULL'], s, 2.12, -1.22, 2.5, 0.66, '1a1a1c', 'ff4a34'));
}

/** The walls and all that stands on them of every plain car park among `groups`; `near` knows the street (streetNames.ts, `surroundings`). */
export function garageFronts(parts: Parts, groups: readonly Group[], [ox, oz]: readonly [number, number], near: Surroundings): NameSign[] {
  const signs: NameSign[] = [];
  for (const g of groups) {
    if (!isPlainGarage(g)) continue;
    const name = g.area.tags.name ?? UNNAMED[g.area.id] ?? '';
    const seed = hash32(`garage:${g.area.id}`);
    const tone = lin(TONES[seed % TONES.length]);
    const accent = HOUSES.find(([re]) => re.test(name))?.[1] ?? ACCENTS[(seed >>> 6) % ACCENTS.length];
    const lines = boardLines(name);
    const H = g.height;
    const decks = Math.max(1, Math.round(H / 3.3));
    const deck = H / decks;
    const doors = (DOORS as unknown as Record<string, number[][]>)[g.area.id] ?? [];
    const towers: { w: Wall; s: number }[] = [];
    let best: { w: Wall; free: Span } | null = null;
    for (const poly of g.area.polys) for (const [r, raw] of [poly.o, ...poly.h].entries()) {
      let ring: Ring = straight(cleanRing(raw.map((p): [number, number] => [p[0] - ox, p[1] - oz])));
      if (ring.length < 3) continue;
      const solid = (x: number, z: number): boolean => inRing([x + ox, z + oz], poly.o) && !poly.h.some((h) => inRing([x + ox, z + oz], h));
      // every wall with its outside on the right
      const first = ring.findIndex((a, i) => Math.hypot(ring[(i + 1) % ring.length][0] - a[0], ring[(i + 1) % ring.length][1] - a[1]) > 1.5);
      if (first < 0) continue;
      const probe = new Wall(parts, ring[first], ring[(first + 1) % ring.length]);
      if (solid(...probe.at(probe.len / 2, 0.3))) ring = [...ring].reverse();
      for (let i = 0; i < ring.length; i++) {
        const [a, b] = [ring[i], ring[(i + 1) % ring.length]];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05) continue;
        const w = new Wall(parts, a, b);
        // the ways in on this wall
        const here = r ? [] : doors.flatMap(([x, z, , , half, open]) => {
          const [dx, dz] = [x - ox - a[0], z - oz - a[1]];
          const s = dx * w.u[0] + dz * w.u[1];
          return Math.abs(dx * w.n[0] + dz * w.n[1]) < 0.3 && s > half && s < w.len - half ? [{ s, half, open: !!open }] : [];
        });
        const holes = here.map(({ s, half }): Span => [s - half, s + half]);
        const frames = here.map(({ s, half }): Span => [s - half - 0.75, s + half + 0.75]);
        for (const [s0, s1] of without([[0, w.len]], holes)) w.picture(s0, s1, 0, H, deck, tone);
        for (const [s0, s1] of holes) if (H > OPEN_M) w.picture(s0, s1, OPEN_M, H, deck, tone);
        const top = Math.min(deck * 2 - 0.42, H + PARAPET_M);
        const lintel = Math.max(top, OPEN_M + 1.1);
        for (const { s, half, open } of here) {
          portal(w, s, half, open, lintel, accent, tone, lines, signs);
        }
        if (w.len < 1.2) continue;
        // where something else stands against the wall, nothing sticks out
        const n = Math.max(1, w.bays);
        const free: Span[] = [];
        for (let k = 0; k < n; k++) {
          const [s0, s1] = [(k * w.len) / n, ((k + 1) * w.len) / n];
          if ([0.1, 0.5, 0.9].some((f) => near.built(...w.at(s0 + (s1 - s0) * f, 0.7), g.area.id))) continue;
          const last = free[free.length - 1];
          if (last && last[1] === s0) last[1] = s1;
          else free.push([s0, s1]);
        }
        // (round a corner the edges meet)
        const round = ([s0, s1]: Span): Span => [s0 < 0.01 ? -EDGE_OUT : s0, s1 > w.len - 0.01 ? w.len + EDGE_OUT : s1];
        for (let k = 0; k <= decks; k++) {
          const [y0, y1] = [k ? k * deck - 0.4 : 0, k === decks ? H + PARAPET_M + 0.04 : k * deck + 1.06];
          for (const span of without(free, y0 < lintel ? frames : [])) w.box('paint', ...round(span), y0, y1, k === decks ? -LOOSE_M - 0.05 : -0.05, EDGE_OUT, tone);
        }
        if (w.bays) for (let k = 0; k <= w.bays; k++) {
          const s = Math.min(Math.max((k * w.len) / w.bays, 0.28), w.len - 0.28);
          if (!free.some(([p, q]) => s >= p - 0.3 && s <= q + 0.3)) continue;
          const shut = frames.some(([p, q]) => s > p - 0.35 && s < q + 0.35);
          w.box('paint', s - 0.28, s + 0.28, shut ? lintel : 0, H + PARAPET_M + 0.02, -0.05, COLUMN_OUT, tone, true);
        }
        for (const span of without(free, frames)) {
          if (span[1] - span[0] > (best ? best.free[1] - best.free[0] : 9)) best = { w, free: span };
          if (span[1] - span[0] < 13) continue;
          const s = span[0] + (span[1] - span[0]) * 0.36;
          if (![-2.6, 0, 2.6].some((d) => near.lane(...w.at(s + d, 0.9), 0.4) || near.paved(...w.at(s + d, 0.6), 0))) towers.push({ w, s });
        }
      }
    }
    // two stair towers as far apart as there are walls for them, each with its P
    const middle = ({ w, s }: { w: Wall; s: number }): [number, number] => w.at(s, 0);
    if (towers.length) {
      const [x, z] = middle(towers[0]);
      const far = towers.reduce((p, q) => (Math.hypot(middle(q)[0] - x, middle(q)[1] - z) > Math.hypot(middle(p)[0] - x, middle(p)[1] - z) ? q : p));
      for (const { w, s } of far === towers[0] ? [far] : [towers[0], far]) {
        const up = H + 3.7;
        ringBlock(parts, 'paint', [w.at(s - 2.6, -0.35), w.at(s + 2.6, -0.35), w.at(s + 2.6, STAIR_OUT), w.at(s - 2.6, STAIR_OUT)], 0, up, lin(accent));
        // glass from landing to landing, lit at night
        w.face('wall/glass', s - 1.5, s + 1.5, 3.4, H + 0.9, STAIR_OUT + 0.02, tone, [[3 / 24, 3.4 / 6.8], [0, 3.4 / 6.8], [0, (H + 0.9) / 6.8], [3 / 24, (H + 0.9) / 6.8]]);
        for (let y = 3.4; y < H + 0.8; y += deck) w.box('steel', s - 1.6, s + 1.6, y - 0.09, y + 0.09, STAIR_OUT, STAIR_OUT + 0.1, STEEL);
        w.face('steel', s - 0.6, s + 0.6, 0, 2.2, STAIR_OUT + 0.02, DARK);
        w.box('paint', s - 1.1, s + 1.1, 2.45, 2.6, STAIR_OUT, STAIR_OUT + 0.7, tone);
        signs.push(w.board('board', ['P'], s, H + 1.35, STAIR_OUT + 0.04, 1.9, 1.9, '1b4fa0', 'ffffff'));
      }
    }
    // a car park without a mapped way in still says what it is, where no lane runs along the wall
    if (!doors.length && best && H > 5) {
      const { w, free: [s0, s1] } = best;
      const wide = Math.min(9, s1 - s0 - 1);
      const s = [0.5, 0.36, 0.64, 0.22, 0.78].map((f) => s0 + wide / 2 + 0.3 + (s1 - s0 - wide - 0.6) * f).find((q) => ![-0.5, 0, 0.5].some((d) => near.lane(...w.at(q + d * wide, COLUMN_OUT), 0.1)));
      if (s !== undefined) signs.push(w.board('board', lines, s, deck - 0.36, COLUMN_OUT + 0.02, wide, 1.36, hex(accent), 'fff6dc'));
      else if (H > 4.6 + 1.5) signs.push(w.board('board', lines, (s0 + s1) / 2, 4.6, COLUMN_OUT + 0.02, wide, 1.36, hex(accent), 'fff6dc'));
    }
  }
  return signs;
}
