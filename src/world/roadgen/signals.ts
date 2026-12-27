// Which street has the green (roadKit.ts signalState: two phases that take turns). The lamps (build.ts) and the cars (streaming/laneGraph.ts, through the
// districts) ask here, so they always agree.
//
// The streets of the Strip do not all run north-south or east-west: Harmon Avenue meets the Boulevard at a slant. So the phase is not a compass
// direction but a side of the junction: the approaches of all its lights are split into the two streets that cross, and only the names of the two are
// given by the compass (0 = the one nearer to east-west).
//
// Rules of this folder: pure, no global, imports from here only.

/**
 * A signal head, metres: its box (`deep` along the street), how high the lenses' middles are over its foot, and how far from the head's middle they
 * stand. The box is drawn by build.ts and the lenses by roadKit.ts: at 0.17 m they were inside a box 0.175 m deep, and every light was black.
 */
export const SIGNAL_HEAD = { deep: 0.36, wide: 0.36, high: 1.1, g: 0.19, y: 0.55, r: 0.91, face: 0.21, lens: 0.15 } as const;
/** The black plate behind a head: its width, height, and how far below the head's foot it starts. */
export const SIGNAL_PLATE = { wide: 0.74, high: 1.48, drop: 0.19 } as const;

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
export interface Signals {
  /** Which of the junction's two streets a road that runs (dx, dz) through the light at `node` belongs to. */
  phase(node: number, dx: number, dz: number): 0 | 1;
  /** Which part of that street's green the lanes that run (dx, dz) have there (signalTime.ts); `left`: those that only turn left. */
  stage(node: number, dx: number, dz: number, left: boolean): 0 | 1 | 2 | 3 | 4;
}

/** The lights of one junction stand this close to each other: at the stop line of each approach, or where the carriageways cross. */
const SAME_JUNCTION_M = 55;
/** Two stop lines that face each other over a wide junction can be this far apart (Harmon Avenue at the Boulevard: 90 m). */
const FACING_M = 100;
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
  dx: number;
  dz: number;
  name: string;
  main: boolean;
  oneway: boolean;
  left: boolean;
}
/** The cosine of 25 degrees: less of a slant than that is a lane that merges. */
const SLANT = 0.906;
const LEFT_ONLY = /^(slight_|sharp_)?left$/;
/** Is this what the paint of a lane says that only turns left? */
export const leftOnly = (arrow: string | null | undefined): boolean => !!arrow && LEFT_ONLY.test(arrow.trim());
const leftLanes = (w: SignalWay): boolean => w.tags?.oneway === 'yes' && !!w.tags['turn:lanes']?.split('|').some(leftOnly);
const MAIN = /^(trunk|primary|secondary|tertiary)$/;
const sorted = (list: Array<{ a: number }>): number[] => list.map((r) => r.a).sort((a, b) => a - b);
/** The gaps before each direction on the ring, the widest first. */
const gapsOf = (s: number[]): Array<{ i: number; gap: number }> => s.map((a, i) => ({ i, gap: i ? a - s[i - 1] : a + Math.PI - s[s.length - 1] })).sort((p, q) => q.gap - p.gap || p.i - q.i);
const twoOf = (s: number[]): boolean => s.length > 1 && Math.PI - gapsOf(s)[0].gap >= ONE_STREET;

export function signalPhases(ways: Iterable<SignalWay>, nodes: Iterable<SignalNode>): Signals {
  const lit = [...nodes].filter((n) => n.tags.highway === 'traffic_signals').sort((a, b) => a.id - b.id);
  const at = new Map(lit.map((n, i) => [n.id, i]));
  // the directions of the roads at each light
  const runs: Run[][] = lit.map(() => []);
  // and the turning lanes with a road of their own that end at one (unit vectors)
  const slips = new Map<number, Array<[number, number]>>();
  for (const w of ways) {
    if (w.k !== 'road') continue;
    if (w.cls.endsWith('_link')) {
      const n = at.get(w.nodes[w.nodes.length - 1]);
      const [p, q] = [w.pts[w.pts.length - 2], w.pts[w.pts.length - 1]];
      const l = p && q ? Math.hypot(q[0] - p[0], q[1] - p[1]) : 0;
      if (n !== undefined && l > 0 && w.tags?.oneway === 'yes') slips.set(n, [...(slips.get(n) ?? []), [(q[0] - p[0]) / l, (q[1] - p[1]) / l]]);
      continue;
    }
    for (let i = 0; i < w.nodes.length; i++) {
      const n = at.get(w.nodes[i]);
      if (n === undefined) continue;
      for (const j of [i, i + 1]) {
        if (!w.pts[j] || !w.pts[j - 1]) continue;
        const dx = w.pts[j][0] - w.pts[j - 1][0];
        const dz = w.pts[j][1] - w.pts[j - 1][1];
        runs[n].push({ a: axis(dx, dz), dx, dz, name: w.tags?.name ?? '', main: MAIN.test(w.cls), oneway: w.tags?.oneway === 'yes', left: leftLanes(w) });
      }
    }
  }
  // lights that stand together are one junction
  const root = lit.map((_, i) => i);
  const top = (i: number): number => (root[i] === i ? i : (root[i] = top(root[i])));
  const faces = (i: number, x: number, z: number): boolean => runs[i].some((r) => r.main && r.oneway && r.dx * x + r.dz * z > 0.95 * Math.hypot(r.dx, r.dz) * Math.hypot(x, z));
  for (let i = 0; i < lit.length; i++)
    for (let j = i + 1; j < lit.length; j++) {
      const x = lit[j].x - lit[i].x;
      const z = lit[j].z - lit[i].z;
      const d = Math.hypot(x, z);
      if (d < SAME_JUNCTION_M || (d < FACING_M && faces(i, x, z) && faces(j, -x, -z))) root[top(j)] = top(i);
    }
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
  const side = (i: number | undefined, a: number): 0 | 1 => {
    const two = i === undefined ? null : streets.get(top(i));
    return !two ? compass(a) : between(a, two[0]) <= between(a, two[1]) ? 0 : 1;
  };
  // one that comes in at a slant lies nearer to the street it turns into than to the one it leaves, but goes when that street stands
  const cuts = (i: number | undefined, dx: number, dz: number): boolean => {
    const l = Math.hypot(dx, dz) || 1;
    const slip = i === undefined ? undefined : slips.get(i)?.find((s) => Math.abs(s[0] * dx + s[1] * dz) > 0.985 * l);
    if (i === undefined || !slip) return false;
    return runs[i].some((r) => {
      const along = (r.dx * slip[0] + r.dz * slip[1]) / (Math.hypot(r.dx, r.dz) || 1);
      return r.main && r.oneway && along > 0 && along < SLANT && side(i, r.a) === side(i, axis(slip[0], slip[1]));
    });
  };
  const arrowed = new Set<number>();
  // the street's lanes that run one way, and those that come toward them
  const flow = (i: number, dx: number, dz: number): number => {
    const a = axis(dx, dz);
    const s = side(i, a);
    const along = streets.get(top(i))?.[s] ?? (s ? Math.PI / 2 : 0);
    return top(i) * 4 + s * 2 + (dx * Math.cos(along) + dz * Math.sin(along) >= 0 ? 0 : 1);
  };
  runs.forEach((list, i) => {
    for (const r of list) if (r.left) arrowed.add(flow(i, r.dx, r.dz));
  });
  return {
    phase(node, dx, dz) {
      const s = side(at.get(node), axis(dx, dz));
      return cuts(at.get(node), dx, dz) ? (s ? 0 : 1) : s;
    },
    stage(node, dx, dz, left) {
      const i = at.get(node);
      if (i === undefined || cuts(i, dx, dz)) return 0;
      const f = flow(i, dx, dz);
      if (left && arrowed.has(f)) return f % 2 ? 3 : 1;
      return arrowed.has(f ^ 1) ? (f % 2 ? 2 : 4) : 0;
    },
  };
}
