// Which street has the green (roadKit.ts signalState: two phases that take turns). The lamps (build.ts) and the cars (streaming/laneGraph.ts, through the
// districts) ask here, so they always agree.
//
// The streets of the Strip do not all run north-south or east-west: Harmon Avenue meets the Boulevard at a slant. So the phase is not a compass
// direction but a side of the junction: the approaches of all its lights are split into the two streets that cross, and only the names of the two are
// given by the compass (0 = the one nearer to east-west).
//
// Rules of this folder: pure, no global, imports from here only.

export interface SignalWay {
  k: string;
  cls: string;
  tags?: Record<string, string | undefined>;
  nodes: ReadonlyArray<number>;
  pts: ReadonlyArray<readonly [number, number]>;
}
export interface SignalNode {
  id: number;
  x: number;
  z: number;
  tags: Record<string, string | undefined>;
}
export type PhaseOf = (node: number, dx: number, dz: number) => 0 | 1;

/** The lights of one junction stand this close to each other: at the stop line of each approach, or where the carriageways cross. */
const SAME_JUNCTION_M = 45;
/** Approaches closer in direction than this are one street (a light in the middle of a block, or one that bends). */
const ONE_STREET = (25 * Math.PI) / 180;

/** The direction a road runs, either way along it: 0..PI, 0 = east-west. */
const axis = (dx: number, dz: number): number => {
  const a = Math.atan2(dz, dx);
  return ((a % Math.PI) + Math.PI) % Math.PI;
};
const between = (a: number, b: number): number => {
  const d = Math.abs(a - b) % Math.PI;
  return Math.min(d, Math.PI - d);
};
const compass = (a: number): 0 | 1 => (between(a, 0) <= Math.PI / 4 + 1e-9 ? 0 : 1);

/** The mean of directions that lie within a right angle or so. */
const mean = (list: number[]): number => {
  let x = 0;
  let y = 0;
  for (const a of list) {
    x += Math.cos(2 * a);
    y += Math.sin(2 * a);
  }
  return axis(Math.cos(Math.atan2(y, x) / 2), Math.sin(Math.atan2(y, x) / 2));
};

interface Run {
  a: number;
  name: string;
  main: boolean;
}
const MAIN = /^(trunk|primary|secondary|tertiary)$/;
const sorted = (list: Array<{ a: number }>): number[] => list.map((r) => r.a).sort((a, b) => a - b);
/** The gaps before each direction on the ring, the widest first. */
const gapsOf = (s: number[]): Array<{ i: number; gap: number }> => s.map((a, i) => ({ i, gap: i ? a - s[i - 1] : a + Math.PI - s[s.length - 1] })).sort((p, q) => q.gap - p.gap || p.i - q.i);
const twoOf = (s: number[]): boolean => s.length > 1 && Math.PI - gapsOf(s)[0].gap >= ONE_STREET;

export function signalPhases(ways: Iterable<SignalWay>, nodes: Iterable<SignalNode>): PhaseOf {
  const lit = [...nodes].filter((n) => n.tags.highway === 'traffic_signals').sort((a, b) => a.id - b.id);
  const at = new Map(lit.map((n, i) => [n.id, i]));
  // the directions of the roads at each light
  const runs: Run[][] = lit.map(() => []);
  for (const w of ways) {
    if (w.k !== 'road' || w.cls.endsWith('_link')) continue;
    for (let i = 0; i < w.nodes.length; i++) {
      const n = at.get(w.nodes[i]);
      if (n === undefined) continue;
      for (const j of [i - 1, i + 1]) if (w.pts[j]) runs[n].push({ a: axis(w.pts[j][0] - w.pts[i][0], w.pts[j][1] - w.pts[i][1]), name: w.tags?.name ?? '', main: MAIN.test(w.cls) });
    }
  }
  // lights that stand together are one junction
  const root = lit.map((_, i) => i);
  const top = (i: number): number => (root[i] === i ? i : (root[i] = top(root[i])));
  for (let i = 0; i < lit.length; i++) for (let j = i + 1; j < lit.length; j++) if (Math.hypot(lit[i].x - lit[j].x, lit[i].z - lit[j].z) < SAME_JUNCTION_M) root[top(j)] = top(i);
  const all = new Map<number, Run[]>();
  lit.forEach((_, i) => {
    const list = all.get(top(i)) ?? [];
    list.push(...runs[i]);
    all.set(top(i), list);
  });
  // two streets: the ring of directions is cut at its two widest gaps
  const streets = new Map<number, readonly [number, number] | null>();
  for (const [r, list] of all) {
    // where three streets meet, the two bigger ones decide, and the side street goes with the one it is nearer to
    let s = sorted(list);
    const main = list.filter((r) => r.main);
    if (s.length > 2 && gapsOf(s)[2].gap >= ONE_STREET && new Set(main.map((r) => r.name)).size > 1 && twoOf(sorted(main))) s = sorted(main);
    const gaps = gapsOf(s);
    if (!twoOf(s)) {
      streets.set(r, null);
      continue;
    }
    const [lo, hi] = [gaps[0].i, gaps[1].i].sort((a, b) => a - b);
    const a = mean(s.slice(lo, hi));
    const b = mean([...s.slice(hi), ...s.slice(0, lo)]);
    streets.set(r, between(a, 0) <= between(b, 0) ? [a, b] : [b, a]);
  }
  return (node, dx, dz) => {
    const a = axis(dx, dz);
    const i = at.get(node);
    const two = i === undefined ? null : streets.get(top(i));
    return !two ? compass(a) : between(a, two[0]) <= between(a, two[1]) ? 0 : 1;
  };
}
