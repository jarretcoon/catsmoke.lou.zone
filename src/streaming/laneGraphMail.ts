// A tile's lane graph (laneGraph.ts) as flat lists, and back. Its stretches point at each other from one end of the tile to the other, and what a browser hands from one core to
// another it copies by going down every such pointer: far too deep. So they go as numbers in the lists.
import type { Foot, Lane, Seg, TileGraph } from './laneGraph.ts';

const LINKS = ['next', 'prev', 'conflicts', 'forks', 'joins'] as const;
type Links = (typeof LINKS)[number];
type FlatSeg = Omit<Seg, 'lane' | 'feet' | Links> & Record<Links, number[]> & { lane: number; feet: Array<Omit<Foot, 'seg'> & { seg: number }> };
type FlatLane = Omit<Lane, 'right' | 'left' | 'segs'> & { right: number; left: number; segs: number[] };
export type FlatGraph = Omit<TileGraph, 'lanes' | 'segs' | 'edgeEnds' | 'edgeStarts'> & { lanes: FlatLane[]; segs: FlatSeg[]; edgeEnds: number[]; edgeStarts: number[] };

/** Where each thing is in its list; -1 for none. One that is in no list cannot be sent. */
function numbers<T>(list: readonly T[], what: string): (one: T | null) => number {
  const at = new Map(list.map((one, i) => [one, i]));
  return (one) => {
    if (one === null) return -1;
    const i = at.get(one);
    if (i === undefined) throw new Error(`a ${what} that is not in its tile`);
    return i;
  };
}

export function flatten(g: TileGraph): FlatGraph {
  const lane = numbers(g.lanes, 'lane');
  const seg = numbers(g.segs, 'stretch');
  return {
    ...g,
    lanes: g.lanes.map((l) => ({ ...l, right: lane(l.right), left: lane(l.left), segs: l.segs.map(seg) })),
    segs: g.segs.map((s) => ({ ...s, lane: lane(s.lane), next: s.next.map(seg), prev: s.prev.map(seg), conflicts: s.conflicts.map(seg), forks: s.forks.map(seg), joins: s.joins.map(seg), feet: s.feet.map((f) => ({ ...f, seg: seg(f.seg) })) })),
    edgeEnds: g.edgeEnds.map(seg),
    edgeStarts: g.edgeStarts.map(seg),
  };
}

export function relink(f: FlatGraph): TileGraph {
  // each becomes the real thing where it lies, first with numbers in it, then with what they stand for
  const lanes = f.lanes as unknown as Lane[];
  const segs = f.segs as unknown as Seg[];
  const lane = (i: number): Lane | null => (i < 0 ? null : lanes[i]);
  const seg = (i: number): Seg => segs[i];
  f.lanes.forEach((l, i) => Object.assign(lanes[i], { right: lane(l.right), left: lane(l.left), segs: l.segs.map(seg) }));
  f.segs.forEach((s, i) => {
    segs[i].lane = lane(s.lane);
    for (const k of LINKS) segs[i][k] = s[k].map(seg);
    s.feet.forEach((foot, n) => (segs[i].feet[n].seg = seg(foot.seg)));
  });
  return { ...f, lanes, segs, edgeEnds: f.edgeEnds.map(seg), edgeStarts: f.edgeStarts.map(seg) };
}
