import { allAtOnce } from './steps.ts';
// Where people walk on the true-size Strip, and how many: thick at the resort fronts, thin between them. It takes the paths a road tile
// works out (roadgen/paths.ts), adds the Boulevard's outer walks where the map gives none, cuts them all at the edges of each front and
// gives each piece its density. Pure function of the paths, no clock and no random stream. Erasable TypeScript only.

// The shapes of a tile's paths, written out again (only the road tiles may import the road builder; TypeScript checks the two against
// each other where the tile hands its paths over).
export interface CrowdWalk {
  id: string;
  kind: 'sidewalk' | 'crosswalk' | 'bridge' | 'plaza' | 'path';
  points: number[];
  width: number;
  y: number;
  density: number;
  flow?: 0 | 1 | -1;
}
export interface CrowdLane {
  id: string;
  points: number[];
  width: number;
  y: number;
}
export interface CrowdPaths {
  walkways: CrowdWalk[];
  lanes: readonly CrowdLane[];
}

/** The middle of the Boulevard, as [z, x] from north to south (the OpenStreetMap ways named Las Vegas Boulevard, averaged by hand). */
const BOULEVARD: ReadonlyArray<readonly [number, number]> = [
  [-2300, 903], [-2100, 805], [-1900, 684], [-1700, 586], [-1500, 468], [-1300, 384], [-1100, 260], [-900, 153], [-700, 72], [-500, 9], [-300, -18], [100, -20], [3200, -22],
];

export const boulevardX = (z: number): number => {
  if (z <= BOULEVARD[0][0]) return BOULEVARD[0][1];
  for (let i = 1; i < BOULEVARD.length; i++) {
    const [z1, x1] = BOULEVARD[i];
    if (z <= z1) {
      const [z0, x0] = BOULEVARD[i - 1];
      return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
    }
  }
  return BOULEVARD[BOULEVARD.length - 1][1];
};

/** A sidewalk within this of the middle of the Boulevard fronts it (the two carriageways, their median and the walks). */
const FRONT_REACH = 75;

/**
 * People per 100 m of one Boulevard sidewalk at the busiest hour, by the z it starts from (estimates from how crowded each frontage
 * photographs: the middle of the Strip, from Flamingo Road to the Bellagio fountains and the Linq, is shoulder to shoulder; the north
 * end past Wynn is nearly empty).
 */
export const FRONTS: ReadonlyArray<readonly [number, number, string]> = [
  [-Infinity, 4, 'Sahara end'],
  [-1650, 14, 'Wynn and Fashion Show'],
  [-1300, 24, 'Treasure Island and Palazzo'],
  [-1100, 32, 'Venetian and the Mirage site'],
  [-650, 48, 'the Linq, Harrah’s and Caesars Forum'],
  [-350, 50, 'Flamingo Road and Caesars'],
  [-100, 44, 'Bellagio fountains and Paris'],
  [500, 28, 'Planet Hollywood and Cosmopolitan'],
  [900, 12, 'Park MGM'],
  [1050, 24, 'MGM Grand'],
  [1400, 40, 'Tropicana Avenue'],
  [1720, 8, 'south of Tropicana'],
];

/** The side streets off the Boulevard carry this share of their class's people. */
const SIDE_STREET = 0.4;
/** A piece of sidewalk shorter than this has nobody of its own. */
const MIN_PIECE_M = 6;

const bandAt = (z: number): number => {
  let i = 0;
  while (i + 1 < FRONTS.length && z >= FRONTS[i + 1][0]) i++;
  return i;
};

const round3 = (v: number): number => Math.round(v * 1000) / 1000;

/** `points` cut where it crosses a front's edge: the pieces, each with the band it lies in. */
function cut(points: readonly number[]): { band: number; points: number[] }[] {
  const out: { band: number; points: number[] }[] = [];
  let band = bandAt(points[1]);
  let run = [points[0], points[1]];
  for (let i = 2; i < points.length; i += 2) {
    const x0 = points[i - 2];
    const z0 = points[i - 1];
    const x1 = points[i];
    const z1 = points[i + 1];
    const down = z1 > z0;
    // the edges this segment crosses, in the order it meets them
    for (;;) {
      const edge = down ? FRONTS[band + 1]?.[0] : band > 0 ? FRONTS[band][0] : undefined;
      if (edge === undefined || (down ? z1 <= edge : z1 >= edge)) break;
      const x = round3(x0 + ((x1 - x0) * (edge - z0)) / (z1 - z0));
      run.push(x, edge);
      out.push({ band, points: run });
      run = [x, edge];
      band += down ? 1 : -1;
    }
    run.push(x1, z1);
  }
  out.push({ band, points: run });
  return out;
}

const lengthOf = (p: readonly number[]): number => {
  let l = 0;
  for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return l;
};

/** How far outside the middle of its curb lane a walk without a drawn sidewalk runs, past half the lane (m). */
const OUT_M = 2.2;
/** A walk stops this short of a lane that runs across it (m). */
const CROSS_M = 4;
/** Nobody walks within this of the middle of a lane that runs along the walk (m): the walk steps out past it instead, this far at a time. */
const LANE_M = 2.4;
const ASIDE_M = 3;
/** The steps a new walk is tested at (m). */
const STEP_M = 3;

/** The side of a cell of the lookup below (m): more than any reach asked of it. */
const CELL_M = 16;

/** Stretches `[x0, z0, x1, z1]` filed by the cells they pass, so "is one within `reach` of here" looks at a handful and not at thousands. */
function stretches(list: number[][], reach: number): (x: number, z: number) => boolean {
  const cells = new Map<number, number[][]>();
  for (const s of list) {
    for (let i = Math.floor((Math.min(s[0], s[2]) - reach) / CELL_M); i <= Math.floor((Math.max(s[0], s[2]) + reach) / CELL_M); i++)
      for (let j = Math.floor((Math.min(s[1], s[3]) - reach) / CELL_M); j <= Math.floor((Math.max(s[1], s[3]) + reach) / CELL_M); j++) {
        const key = i * 65536 + j;
        const cell = cells.get(key);
        if (cell) cell.push(s);
        else cells.set(key, [s]);
      }
  }
  return (x, z) =>
    (cells.get(Math.floor(x / CELL_M) * 65536 + Math.floor(z / CELL_M)) ?? []).some((s) => {
      const dx = s[2] - s[0];
      const dz = s[3] - s[1];
      const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) < reach;
    });
}

const stretchesOf = (points: readonly number[]): number[][] => {
  const out: number[][] = [];
  for (let i = 0; i + 3 < points.length; i += 2) out.push(points.slice(i, i + 4));
  return out;
};

/**
 * The Boulevard's sidewalks that the map keeps as separate ways (`sidewalk:right=separate`), which the road builder leaves out: one walk
 * outside the curb lane of each carriageway (lane 0 is the rightmost), wherever there is none already and no cross traffic.
 */
export function outerWalks(paths: CrowdPaths): CrowdWalk[] {
  const curb = paths.lanes.filter((l: CrowdLane) => {
    const n = l.points.length;
    const z = (l.points[1] + l.points[n - 1]) / 2;
    return l.id.endsWith('/lane+0') && Math.abs((l.points[0] + l.points[n - 2]) / 2 - boulevardX(z)) <= 40 && Math.abs(l.points[n - 1] - l.points[1]) > Math.abs(l.points[n - 2] - l.points[0]) * 1.2;
  });
  // every lane, stretch by stretch: the ones that run across a walk end it, the ones that run beside it push it out
  const across: number[][] = [];
  const beside: number[][] = [];
  for (const l of paths.lanes) for (const seg of stretchesOf(l.points)) (Math.abs(seg[2] - seg[0]) > Math.abs(seg[3] - seg[1]) * 1.2 ? across : beside).push(seg);
  const crossing = stretches(across, CROSS_M);
  const onLane = stretches(beside, LANE_M);
  const walked = stretches(paths.walkways.filter((w) => w.kind === 'sidewalk').flatMap((w) => stretchesOf(w.points)), 6);
  const out: CrowdWalk[] = [];
  for (const l of curb) {
    const off = l.width / 2 + OUT_M;
    let run: number[] = [];
    let k = 0;
    const flush = (): void => {
      if (run.length >= 4 && lengthOf(run) >= MIN_PIECE_M) out.push({ id: `${l.id}/outer${k++}`, kind: 'sidewalk', points: run, width: 3, y: l.y, density: 8, flow: 0 });
      run = [];
    };
    for (let i = 0; i + 3 < l.points.length; i += 2) {
      const dx = l.points[i + 2] - l.points[i];
      const dz = l.points[i + 3] - l.points[i + 1];
      const len = Math.hypot(dx, dz);
      if (len < 1e-6) continue;
      // to the right of the way the cars go
      const nx = -dz / len;
      const nz = dx / len;
      const steps = Math.max(1, Math.ceil(len / STEP_M));
      for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
        let out2 = off;
        let x = 0;
        let z = 0;
        let clear = false;
        for (let tries = 0; tries < 4 && !clear; tries++, out2 += ASIDE_M) {
          x = l.points[i] + (dx * s) / steps + nx * out2;
          z = l.points[i + 1] + (dz * s) / steps + nz * out2;
          clear = !onLane(x, z);
        }
        if (!clear || crossing(x, z) || walked(x, z)) flush();
        else run.push(round3(x), round3(z));
      }
    }
    flush();
  }
  return out;
}

/** The walkways with the crowd where it gathers: fronts and footbridges thick, the rest thin. */
export function atResortFronts(paths: CrowdPaths): CrowdWalk[] {
  const out: CrowdWalk[] = [];
  for (const w of [...paths.walkways, ...outerWalks(paths)]) {
    const n = w.points.length;
    const midX = (w.points[0] + w.points[n - 2]) / 2;
    const midZ = (w.points[1] + w.points[n - 1]) / 2;
    const fronting = Math.abs(midX - boulevardX(midZ)) <= FRONT_REACH;
    if (w.kind === 'bridge') {
      // everyone crosses by the footbridges: as busy as the front they land on, and never quiet
      out.push({ ...w, density: Math.max(w.density, FRONTS[bandAt(midZ)][1]) });
      continue;
    }
    if (!fronting) {
      out.push({ ...w, density: round3(w.density * SIDE_STREET) });
      continue;
    }
    cut(w.points).forEach((piece, i, all) => {
      if (all.length > 1 && lengthOf(piece.points) < MIN_PIECE_M) return;
      out.push({ ...w, id: all.length > 1 ? `${w.id}~${i}` : w.id, points: piece.points, density: FRONTS[piece.band][1] });
    });
  }
  return out;
}

/** Something standing on the pavement, as a circle. */
export interface Solid {
  x: number;
  z: number;
  r: number;
}

/**
 * What stands of a planting plan's quadruples (kind, x, z, height, radius or heading; src/districts/plantingPlan.ts): a trunk for a
 * tree, the clump for shrubs, and circles along a planter or a hedge.
 */
export function plantSolids(plan: ReadonlyArray<number>): Solid[] {
  const out: Solid[] = [];
  for (let i = 0; i + 3 < plan.length; i += 4) {
    const [kind, x, z, size] = plan.slice(i, i + 4);
    if (kind === 5 || kind === 6) {
      const [reach, r] = kind === 5 ? [0.85, 0.7] : [0.65, 0.4];
      for (const k of [-1, 0, 1]) out.push({ x: x + Math.sin(size) * reach * k, z: z + Math.cos(size) * reach * k, r });
    } else out.push({ x, z, r: kind === 7 ? size * 0.7 : kind === 3 ? 0.55 : kind === 1 ? 0.4 : 0.3 });
  }
  return out;
}

/** The room a walker takes each side of their middle (m), and `walkerPose`'s margin at a walk's edges (agents.ts EDGE_M). */
const BODY_M = 0.25;
const EDGE_M = 0.4;
/** The widest a walk that has to thread between things stays (m): two abreast no more. */
const NARROW_M = 2 * EDGE_M + 0.8;
/** Whether something of this radius would stand in the way of the people on these walks, wherever across it they go. */
export function inTheWalk(walks: readonly CrowdWalk[], radius: number): (x: number, z: number) => boolean {
  const byWidth = new Map<number, number[][]>();
  for (const w of walks) {
    if (w.kind === 'bridge') continue;
    const half = Math.ceil(Math.max(0, w.width / 2 - EDGE_M) * 10) / 10;
    const list = byWidth.get(half);
    if (list) list.push(...stretchesOf(w.points));
    else byWidth.set(half, stretchesOf(w.points));
  }
  const all = [...byWidth].map(([half, list]) => stretches(list, half + BODY_M + radius));
  return (x, z) => all.some((on) => on(x, z));
}

/** How far aside a walk steps to pass something, at most, and the sizes of the steps (m). */
const STEER_M = 6;
const SHIFT_M = 0.5;
const SAMPLE_M = 1;

/**
 * The walks moved aside where something stands in them, and ended where there is no way past (a hedge across the way), so that
 * nobody walks through the planting or the street furniture. A walk with nothing in it is handed back as it came. Bridges are left.
 */
export const steerClear = (walks: readonly CrowdWalk[], solids: readonly Solid[], lanes: readonly CrowdLane[] = []): CrowdWalk[] => allAtOnce(steerSteps(walks, solids, lanes));

/** The same, a few walks a step. */
export function* steerSteps(walks: readonly CrowdWalk[], solids: readonly Solid[], lanes: readonly CrowdLane[] = []): Generator<string, CrowdWalk[], void> {
  const cells = new Map<number, Solid[]>();
  // filed by every cell somebody in it could touch them from, and no further
  const widest = walks.reduce((m, w) => Math.max(m, w.width - 2 * EDGE_M), NARROW_M) / 2 + BODY_M;
  for (const s of solids) {
    const reach = s.r + widest;
    for (let i = Math.floor((s.x - reach) / CELL_M); i <= Math.floor((s.x + reach) / CELL_M); i++)
      for (let j = Math.floor((s.z - reach) / CELL_M); j <= Math.floor((s.z + reach) / CELL_M); j++) {
        const key = i * 65536 + j;
        const cell = cells.get(key);
        if (cell) cell.push(s);
        else cells.set(key, [s]);
      }
  }
  const none: readonly Solid[] = [];
  const near = (x: number, z: number): readonly Solid[] => cells.get(Math.floor(x / CELL_M) * 65536 + Math.floor(z / CELL_M)) ?? none;
  const onLane = stretches(lanes.flatMap((l) => stretchesOf(l.points)), LANE_M);
  const out: CrowdWalk[] = [];
  yield 'walks steered';
  let work = 0;
  for (const w of walks) {
    if (work > 150) {
      work = 0;
      yield 'walks steered';
    }
    // the walk sampled finely, with the direction it runs at each sample
    const samples: { x: number; z: number; nx: number; nz: number; corner: boolean }[] = [];
    for (let i = 0; i + 3 < w.points.length; i += 2) {
      const [x0, z0, x1, z1] = w.points.slice(i, i + 4);
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 1e-6) continue;
      const steps = Math.max(1, Math.ceil(len / SAMPLE_M));
      for (let k = samples.length === 0 ? 0 : 1; k <= steps; k++)
        samples.push({ x: x0 + ((x1 - x0) * k) / steps, z: z0 + ((z1 - z0) * k) / steps, nx: -(z1 - z0) / len, nz: (x1 - x0) / len, corner: k === steps });
    }
    const hit = (x: number, z: number, half: number): boolean => near(x, z).some((s) => Math.abs(x - s.x) < s.r + half + BODY_M && Math.hypot(x - s.x, z - s.z) < s.r + half + BODY_M);
    const half = Math.max(0, w.width - 2 * EDGE_M) / 2;
    if (w.kind === 'bridge' || !samples.some((p) => hit(p.x, p.z, half))) {
      out.push(w);
      continue;
    }
    work += samples.length;
    const width = Math.min(w.width, NARROW_M);
    const slim = Math.max(0, width - 2 * EDGE_M) / 2;
    const runs: number[][] = [];
    let run: { x: number; z: number; off: number; corner: boolean }[] = [];
    let last = 0;
    const flush = (): void => {
      // only where the walk turns, steps aside or ends
      const kept = run.filter((p, i) => i === 0 || i === run.length - 1 || p.corner || run[i - 1].corner || p.off !== run[i - 1].off || p.off !== run[i + 1].off);
      const points = kept.flatMap((p) => [round3(p.x), round3(p.z)]);
      if (points.length >= 4 && lengthOf(points) >= MIN_PIECE_M) runs.push(points);
      run = [];
    };
    // the step from one sample to the next must be clear too, or a walk would hop a hedge
    const stepClear = (a: { x: number; z: number }, x: number, z: number): boolean => {
      const steps = Math.ceil(Math.hypot(x - a.x, z - a.z) / 0.25);
      for (let k = 1; k < steps; k++) if (hit(a.x + ((x - a.x) * k) / steps, a.z + ((z - a.z) * k) / steps, slim)) return false;
      return true;
    };
    for (const p of samples) {
      let best: number | null = null;
      // first a place reachable from the last one; failing that the walk ends here and starts again past it
      for (let again = 0; again < 2 && best === null; again++) {
        if (again === 1) flush();
        const from = run[run.length - 1];
        let cost = Infinity;
        for (let off = -STEER_M; off <= STEER_M; off += SHIFT_M) {
          const c = Math.abs(off - last) + Math.abs(off) * 0.4;
          if (c >= cost) continue;
          const x = p.x + p.nx * off;
          const z = p.z + p.nz * off;
          if (hit(x, z, slim) || (off !== 0 && onLane(x, z)) || (from && !stepClear(from, x, z))) continue;
          best = off;
          cost = c;
        }
      }
      if (best === null) continue;
      last = best;
      run.push({ x: p.x + p.nx * best, z: p.z + p.nz * best, off: best, corner: p.corner });
    }
    flush();
    runs.forEach((points, i) => out.push({ ...w, id: runs.length > 1 ? `${w.id}^${i}` : w.id, points, width }));
  }
  return out;
}

/** How far a walk is moved sideways to find its sidewalk again (m), and the shortest stretch on asphalt worth it: less is a driveway crossed. */
const WIDEN_M = 6;
const STRAY_M = 1.5;

/**
 * Back onto the sidewalk where the road widens. A way's walk is a line beside that way; where the next carriageway or a turn pocket is wider,
 * its asphalt covers that line and the drawn sidewalk runs farther out, so people walked along in the road for twenty metres. Each such
 * point moves straight sideways to the nearest spot with sidewalk under it; where there is none within reach (a driveway, a mouth) it
 * stays. `asphalt` and `sidewalk` say what is drawn at a point, in world metres. Before `offLanes`.
 */
export function ontoSidewalks(walks: readonly CrowdWalk[], asphalt: (x: number, z: number) => boolean, sidewalk: (x: number, z: number) => boolean): CrowdWalk[] {
  return walks.map((w) => {
    if (w.kind !== 'sidewalk') return w;
    const at: { x: number; z: number; nx: number; nz: number; corner: boolean; to: number }[] = [];
    for (let i = 0; i + 3 < w.points.length; i += 2) {
      const [x0, z0, x1, z1] = w.points.slice(i, i + 4);
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 0.01) continue;
      const steps = Math.max(1, Math.ceil(len));
      for (let k = at.length ? 1 : 0; k <= steps; k++) at.push({ x: x0 + ((x1 - x0) * k) / steps, z: z0 + ((z1 - z0) * k) / steps, nx: -(z1 - z0) / len, nz: (x1 - x0) / len, corner: k === 0 || k === steps, to: 0 });
    }
    let moved = false;
    for (const p of at) {
      if (!asphalt(p.x, p.z) || sidewalk(p.x, p.z)) continue;
      for (let d = 0.5; d <= WIDEN_M && !p.to; d += 0.5)
        for (const s of [d, -d]) {
          // and half a metre more: on the walk, not on its edge
          const more = s + Math.sign(s) * 0.5;
          if (sidewalk(p.x + p.nx * s, p.z + p.nz * s) && sidewalk(p.x + p.nx * more, p.z + p.nz * more)) {
            p.to = more;
            break;
          }
        }
    }
    // a single point aside is the edge of a mouth, not a walk that lost its sidewalk
    for (let i = 0; i < at.length; ) {
      let j = i;
      while (j < at.length && at[j].to) j++;
      if (j > i) {
        const [a, b] = [at[i], at[j - 1]];
        if (Math.hypot(b.x - a.x, b.z - a.z) < STRAY_M) for (let k = i; k < j; k++) at[k].to = 0;
        else moved = true;
      }
      i = Math.max(j, i + 1);
    }
    if (!moved) return w;
    const points: number[] = [];
    at.forEach((p, i) => {
      if (p.corner || p.to || at[i - 1]?.to || at[i + 1]?.to) points.push(round3(p.x + p.nx * p.to), round3(p.z + p.nz * p.to));
    });
    return { ...w, points };
  });
}

/** The steps a walk is looked at for traffic (m), and the shortest piece worth keeping. */
const LOOK_M = 0.5;
const KEEP_M = 3;

/**
 * Nobody in a traffic lane except on a painted crossing: a walk ends before the lane and starts again past it, and one that runs beside a
 * lane is narrowed until its people (spread across `width - 2 * EDGE_M`) stay out. `zebras` are the crossings' bars in world metres, each
 * `w` wide. A lane more than 2 m above or below the walk is not in its way; footbridges are left; an untouched walk comes back as it was.
 * Run it last: whatever else moves a walk must happen before.
 */
export function offLanes(walks: readonly CrowdWalk[], lanes: readonly CrowdLane[], zebras: ReadonlyArray<{ x: number; z: number; w: number }> = []): CrowdWalk[] {
  const cellOf = (i: number, j: number): number => i * 65536 + j;
  const cells = new Map<number, { s: number[]; half: number; y: number }[]>();
  for (const l of lanes)
    for (const s of stretchesOf(l.points)) {
      const reach = l.width / 2 + CELL_M / 2;
      for (let i = Math.floor((Math.min(s[0], s[2]) - reach) / CELL_M); i <= Math.floor((Math.max(s[0], s[2]) + reach) / CELL_M); i++)
        for (let j = Math.floor((Math.min(s[1], s[3]) - reach) / CELL_M); j <= Math.floor((Math.max(s[1], s[3]) + reach) / CELL_M); j++) {
          const key = cellOf(i, j);
          const cell = cells.get(key);
          if (cell) cell.push({ s, half: l.width / 2, y: l.y });
          else cells.set(key, [{ s, half: l.width / 2, y: l.y }]);
        }
    }
  const bars = new Map<number, { x: number; z: number; w: number }[]>();
  for (const bar of zebras)
    for (let i = Math.floor((bar.x - 4) / CELL_M); i <= Math.floor((bar.x + 4) / CELL_M); i++)
      for (let j = Math.floor((bar.z - 4) / CELL_M); j <= Math.floor((bar.z + 4) / CELL_M); j++) {
        const key = cellOf(i, j);
        const cell = bars.get(key);
        if (cell) cell.push(bar);
        else bars.set(key, [bar]);
      }
  /** How far a walker here may stand from the walk's line before being in a lane; below 0, the line itself is in one. */
  const room = (x: number, z: number, y: number): number => {
    const key = cellOf(Math.floor(x / CELL_M), Math.floor(z / CELL_M));
    let paint = -Infinity; // how far a walker here may stand from the line and still be on a crossing's bars
    for (const b of bars.get(key) ?? []) paint = Math.max(paint, b.w / 2 + 0.4 - Math.hypot(x - b.x, z - b.z));
    let least = Infinity;
    for (const { s, half, y: ly } of cells.get(key) ?? []) {
      if (Math.abs(ly - y) > 2) continue;
      const dx = s[2] - s[0];
      const dz = s[3] - s[1];
      const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1)));
      least = Math.min(least, Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) - half - BODY_M);
    }
    return Math.max(least, paint);
  };
  const out: CrowdWalk[] = [];
  for (const w of walks) {
    if (w.kind === 'bridge') {
      out.push(w);
      continue;
    }
    const runs: { points: number[]; least: number }[] = [];
    let points: number[] = [];
    let least = Infinity;
    let last: [number, number] | null = null; // the last clear sample, not yet a point of the run
    let cut = false;
    const flush = (): void => {
      if (last) points.push(round3(last[0]), round3(last[1]));
      if (points.length >= 4 && lengthOf(points) >= KEEP_M) runs.push({ points, least });
      points = [];
      least = Infinity;
      last = null;
    };
    for (let i = 0; i + 3 < w.points.length; i += 2) {
      const [x0, z0, x1, z1] = w.points.slice(i, i + 4);
      const len = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.ceil(len / LOOK_M));
      for (let k = i === 0 ? 0 : 1; k <= steps; k++) {
        const x = x0 + ((x1 - x0) * k) / steps;
        const z = z0 + ((z1 - z0) * k) / steps;
        const free = room(x, z, w.y);
        if (free < 0) {
          cut = true;
          flush();
          continue;
        }
        least = Math.min(least, free);
        // a run's points are its two ends and the walk's own corners
        if (!points.length || k === steps) {
          points.push(round3(x), round3(z));
          last = null;
        } else last = [x, z];
      }
    }
    flush();
    if (!cut && runs.length === 1 && runs[0].least >= Math.max(0, w.width - 2 * EDGE_M) / 2) out.push(w);
    else runs.forEach((r, i) => out.push({ ...w, id: runs.length > 1 ? `${w.id}|${i}` : w.id, points: r.points, width: round3(Math.min(w.width, 2 * EDGE_M + 2 * r.least)) }));
  }
  return out;
}
