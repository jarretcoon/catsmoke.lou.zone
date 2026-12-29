// A street that splits. Where a two-way road becomes a pair of one-way ones with a median between them, the map draws the first yards of each as a slant
// from the one node all three share. Swept at full width such a slant kicked the curb out into the road and back, tore the sidewalk, and led the cars in a
// zigzag (Main Street at Chicago Avenue, Paradise Road at Sierra Vista, 12-27). Here each half starts where its lanes are: beside the middle of the two-way
// road, its outer curb in line with that road's. Pure functions, no state.
import { dir, dist } from './geom.ts';
import { asphaltOf } from './section.ts';
import type { ChunkWay, XZ } from './types.ts';

/** A half that leaves the shared node at more than this off the road's own direction is a street that turns away there. */
const AHEAD_DEG = 60;
/** The first stretch of a half is a slant to its place, not a street of its own, up to this long. */
const SLANT_M = 45;
/** So short a slant only gets across to its place, round the nose of an island no wider than a median: it may do so more steeply (Paradise Road at the Virgin Hotels, 12-28). */
const SHORT_M = 12;
const STEEP_DEG = 78;
const ISLAND_M = 4;
/** Beside such an island a half goes out no faster than this, metres for each one along: the map's line jumps out by a car's width within one, and the sidewalk had a hole on each side. */
const LEAN = 0.25;

interface Half {
  w: ChunkWay;
  /** Whether the shared node is the way's last. */
  last: boolean;
  here: XZ;
  next: XZ;
}

const isStreet = (w: ChunkWay): boolean => w.k === 'road' && w.pts.length > 1 && w.cls !== 'service' && !w.cls.endsWith('_link') && !/^(motorway|trunk)/.test(w.cls);

/** One such place: the two-way road, the way it runs as it reaches the node, how far from its middle the outer curbs of its halves are, and the halves. */
export interface Split {
  road: number;
  roadLast: boolean;
  along: XZ;
  out: number;
  halves: { way: number; last: boolean }[];
}

/** The ways, with the shared end of each such half moved to its own place (the rest are the same objects as before), and where that was. */
export function splitsApart(ways: ChunkWay[]): { ways: ChunkWay[]; splits: Split[] } {
  const ends = new Map<number, Half[]>();
  for (const w of ways) {
    if (!isStreet(w)) continue;
    const n = w.pts.length;
    for (const last of [false, true]) {
      const node = w.nodes[last ? n - 1 : 0];
      (ends.get(node) ?? ends.set(node, []).get(node)!).push({ w, last, here: w.pts[last ? n - 1 : 0], next: w.pts[last ? n - 2 : 1] });
    }
  }
  const moved = new Map<number, ChunkWay>();
  const pulled = new Map<number, XZ>();
  const splits: Split[] = [];
  for (const at of ends.values()) {
    if (at.length < 3) continue;
    const both = at.filter((e) => e.w.tags.oneway === undefined || e.w.tags.oneway === 'no');
    const away = at.filter((e) => e.w.tags.oneway === 'yes' && !e.last);
    const toward = at.filter((e) => e.w.tags.oneway === 'yes' && e.last);
    if (away.length !== 1 || toward.length !== 1) continue;
    const [a, b] = [away[0], toward[0]];
    if (a.w === b.w) continue;
    // the road they are the halves of comes in from behind them, and lies nearest to the middle of the two
    const [da, db] = [dir(a.here, a.next), dir(b.here, b.next)];
    const ahead = dir([0, 0], [da[0] + db[0], da[1] + db[1]]);
    const off = (e: Half): number => dir(e.next, e.here)[0] * ahead[0] + dir(e.next, e.here)[1] * ahead[1];
    const road = both.filter((e) => off(e) > Math.cos((40 * Math.PI) / 180)).sort((p, q) => off(q) - off(p) || p.w.id - q.w.id)[0];
    if (!road) continue;
    const u = dir(road.next, road.here);
    // the traffic that goes on ahead keeps to the right of the traffic that comes
    const right: XZ = [-u[1], u[0]];
    const side = (e: Half): number => (e.next[0] - e.here[0]) * right[0] + (e.next[1] - e.here[1]) * right[1];
    const [whole, one, other] = [asphaltOf(road.w), asphaltOf(a.w), asphaltOf(b.w)];
    const nose = dist(a.here, a.next) < SHORT_M && dist(b.here, b.next) < SHORT_M && side(a) - side(b) - (one + other) / 2 < ISLAND_M;
    const least = Math.cos(((nose ? STEEP_DEG : AHEAD_DEG) * Math.PI) / 180);
    if (da[0] * u[0] + da[1] * u[1] < least || db[0] * u[0] + db[1] * u[1] < least) continue;
    if (dist(a.here, a.next) > SLANT_M || dist(b.here, b.next) > SLANT_M) continue;
    if (side(a) - side(b) < 1) continue;
    const out = Math.max(whole, one + other) / 2; // where the outer curbs run
    for (const [e, far, hand] of [[a, out - one / 2, 1], [b, out - other / 2, -1]] as const) {
      const from = moved.get(e.w.id) ?? e.w;
      const pts = from.pts.map((p): XZ => [p[0], p[1]]);
      const nth = (k: number): number => (e.last ? pts.length - 1 - k : k);
      const aside = (p: XZ): number => ((p[0] - e.here[0]) * right[0] + (p[1] - e.here[1]) * right[1]) * hand;
      const on = (p: XZ): number => (p[0] - e.here[0]) * u[0] + (p[1] - e.here[1]) * u[1];
      // the slant ends where the half is as far out as it starts now, or as far out as it gets; its points before that go out with the start
      let end = 1;
      for (let k = 1; k < pts.length && aside(pts[nth(end)]) < far && (k === 1 || on(pts[nth(k)]) < SLANT_M); k++) if (aside(pts[nth(k)]) > aside(pts[nth(end)])) end = k;
      const [long, wide] = [Math.max(1, on(pts[nth(end)])), aside(pts[nth(end)])];
      for (let k = 0; k < end; k++) {
        const p = pts[nth(k)];
        const more = far + ((wide - far) * Math.min(1, Math.max(0, on(p) / long))) - aside(p);
        if (more > 0) pts[nth(k)] = [p[0] + right[0] * more * hand, p[1] + right[1] * more * hand];
      }
      const p = pts[nth(end)];
      const over = nose ? aside(p) - far - LEAN * Math.max(1, on(p)) : 0;
      if (over > 0) {
        pts[nth(end)] = [p[0] - right[0] * over * hand, p[1] - right[1] * over * hand];
        pulled.set(e.w.nodes[nth(end)], pts[nth(end)]);
      }
      moved.set(e.w.id, { ...from, pts });
    }
    splits.push({ road: road.w.id, roadLast: road.last, along: u, out, halves: [{ way: a.w.id, last: a.last }, { way: b.w.id, last: b.last }] });
  }
  // (the next stretch of the same half begins at the point that was pulled in)
  const drawn = (w: ChunkWay): ChunkWay => {
    const own = moved.get(w.id) ?? w;
    if (!pulled.size || !isStreet(w) || w.tags.oneway !== 'yes' || !w.nodes.some((n) => pulled.has(n))) return own;
    return { ...own, pts: own.pts.map((p, i) => pulled.get(w.nodes[i]) ?? p) };
  };
  return { ways: moved.size ? ways.map(drawn) : ways, splits };
}
