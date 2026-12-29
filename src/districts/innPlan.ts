// How a hotel of a few to a dozen floors is written down (innKit.ts builds it): its houses with what stands on each side, the bays and gables before them, the roof
// over its drive, its letters and its sign. The hotels themselves: innsPlan.ts, innsStripPlan.ts and townHousesPlan.ts.
import type { Flats } from './flatsKit.ts';
import type { P, Skin } from './motelRowPlan.ts';
import type { Grounds } from './motelYard.ts';

/** One house. */
export interface Mass {
  /** Its outline, walked with its outside on the right. */
  readonly ring: readonly P[];
  /** Where its ground floor ends, how high each floor over it is, and its eaves. */
  readonly foot: number;
  readonly floor: number;
  readonly top: number;
  /** What the floors show on each side (or on all of them), read from the left: P plain, W a window, G a strip of glass, B balconies; metres; `/` a colour.
   *  What is in brackets comes as often as the side is long. */
  readonly walls: string | readonly string[];
  /** The ground floor, a letter a side: '.' bare, w windows, l lobby, h hall, s shops, o office, k black glass, a arches, x nothing; 'w' all round if left out. */
  readonly low?: string;
  readonly skin?: number;
  /** Cornices: foot and top over the eaves, how far out, colour. */
  readonly caps?: readonly (readonly [number, number, number, number])[];
  readonly roof?: number;
  /** Tiles that lean in from the eaves: how far in, how high, their colour. */
  readonly hip?: readonly [number, number, number];
  /** It stands on another one's roof: from here up. */
  readonly from?: number;
  /** No machines on its roof. */
  readonly clean?: boolean;
}
/** A bay before a wall: house, side, from and to along it; its foot, its top, how far out, its colour; a strip of glass in it; a hat over it (how far out, how high, colour, and whether it leans). */
export interface Bay {
  readonly on: readonly [number, number, number, number];
  readonly y: readonly [number, number];
  readonly out: number;
  readonly c: number;
  /** Panes: how wide, from, to. */
  readonly glass?: readonly [number, number, number];
  readonly hat?: readonly [number, number, number, boolean?];
  /** Bulges out like a drum, all glass, a belt of its colour every so many metres. */
  readonly drum?: number;
}
/** A shaped piece of wall over the eaves: house, side, metres along it to its middle, its foot. */
export interface Crest {
  readonly on: readonly [number, number, number, number];
  readonly shape: 'peak' | 'arch' | 'step' | 'flat';
  readonly w: number;
  readonly h: number;
  readonly c: number;
  readonly out?: number;
  readonly deep?: number;
  readonly edge?: number;
}
/** A roof over the drive before the door: from and to out of the wall, its width, the under side, its thickness, its colours, how its roof stands. */
export interface Porch {
  readonly v: readonly [number, number];
  readonly w: number;
  readonly y: number;
  readonly thick: number;
  readonly c: number;
  readonly post: number;
  /** How thick its posts are; how many pairs. */
  readonly posts?: readonly [number, number];
  /** How far behind its edge the outer pair stands (a lane runs under the rest). */
  readonly inset?: number;
  readonly gable?: readonly [number, number];
  readonly hip?: readonly [number, number, number];
  /** A round roof on it: how high, its colour. */
  readonly vault?: readonly [number, number];
  /** Metres to the side of the door. */
  readonly u?: number;
}
/** Where its posts stand, in the door's own front: metres to the right, metres out. */
export function postsOf(q: Porch): (readonly [number, number])[] {
  const [t, pairs] = q.posts ?? [0.5, 1];
  const [v0, v1] = q.v;
  return Array.from({ length: pairs }, (_, i) => [-1, 1].map((s) => [s * (q.w / 2 - t), v1 - t - (q.inset ?? 0) - (i * (v1 - v0 - t * 2 - (q.inset ?? 0))) / Math.max(1, pairs - 1)] as const)).flat();
}
const within = (r: readonly P[], x: number, z: number): boolean => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
};
/** Where machines stand on a flat roof: up to six spots in rows along its first side, each with roof round it on every side. */
export function machines(q: Mass): readonly P[] {
  const [a, c] = q.ring;
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const [dx, dz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  const spots: P[] = [];
  for (let i = -24; i <= 24; i++) for (let j = 0; j <= 24; j++) {
    const [u, v] = [l / 2 + i * 6.5, 5 + j * 6.5];
    const at = (s: number, t: number): P => [a[0] + dx * (u + s) + dz * (v + t), a[1] + dz * (u + s) - dx * (v + t)];
    if ([-2.6, 2.6].every((s) => [-2.6, 2.6].every((t) => within(q.ring, ...at(s, t))))) spots.push(at(0, 0));
  }
  const step = Math.max(1, Math.ceil(spots.length / 6));
  return spots.filter((_, i) => i % step === 0);
}
/** A line on a board: text, how high (of the board), how tall, its colour, its type. */
export type Line = readonly [string, number, number, string, string?];
export interface Pylon {
  readonly at: readonly [number, number, number];
  /** Posts: metres to the side, width, top, colour. */
  readonly posts: readonly (readonly [number, number, number, number])[];
  /** Boards: metres to the side, middle, width, height, colour by day, by night, lines. */
  readonly boards: readonly (readonly [number, number, number, number, string, string, readonly Line[]])[];
  readonly light?: number;
}
export interface Inn extends Grounds {
  readonly name: string;
  readonly zone?: string;
  /** The buildings of the map it takes the place of. */
  readonly ids: readonly string[];
  readonly blocks: readonly Mass[];
  readonly paint: Flats['paint'];
  /** Plain walls, balconies' slabs, their rails, how deep they are. */
  readonly pier: number;
  readonly slab?: number;
  readonly rail?: number;
  readonly deep?: number;
  readonly skins: readonly Skin[];
  readonly bays?: readonly Bay[];
  readonly crests?: readonly Crest[];
  /** Lit lines along the walls at night: house, side, how high, colour. */
  readonly glow?: readonly (readonly [number, number, number, number])[];
  readonly door: readonly [number, number, number];
  readonly wide?: number;
  /** Its door stands on a landing this high over the pavement; the steps up to it are in what only this house has. */
  readonly up?: number;
  /** Its door is made with what only this house has (innExtras.ts). */
  readonly ownDoor?: boolean;
  readonly porch?: Porch;
  readonly pylons?: readonly Pylon[];
  /** A pool: its outline, the ground round it. */
  readonly pool?: readonly [readonly P[], readonly P[]];
  /** What its door sells, by the sorts of mallCatalogs.ts ('front' if left out), or a menu of its own. */
  readonly sells?: string;
  readonly menu?: string;
  readonly hint?: string;
  /** Vertices, in thousands, for the loader. */
  readonly size?: number;
}

/** A pattern as long as its side: what is in brackets as often as it fits. A side too short for one of them is plain. */
export function laid(len: number, pattern: string): string {
  const m = /^(.*?)\[(.+?)\](.*)$/.exec(pattern);
  if (!m) return pattern;
  const long = (s: string): number => s.trim().split(/\s+/).filter(Boolean).reduce((a, p) => a + Number(p.slice(1).split('/')[0]), 0);
  const [head, unit, tail] = [m[1].trim(), m[2].trim(), m[3].trim()];
  const n = Math.round((len - long(head) - long(tail)) / long(unit));
  if (n < 1) { const [, own] = (head || unit).split(' ')[0].split('/'); return `P1${own ? `/${own}` : ''}`; }
  return [head, ...Array.from({ length: n }, () => unit), tail].filter(Boolean).join(' ');
}
/** What a side of a house shows, read from the left. */
export const shown = (q: Mass, i: number): string => {
  const [a, c] = [q.ring[i], q.ring[(i + 1) % q.ring.length]];
  return laid(Math.hypot(c[0] - a[0], c[1] - a[1]), typeof q.walls === 'string' ? q.walls : q.walls[i]);
};
