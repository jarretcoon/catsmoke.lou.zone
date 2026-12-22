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
  const cells = new Map<string, number[][]>();
  for (const s of list) {
    for (let i = Math.floor((Math.min(s[0], s[2]) - reach) / CELL_M); i <= Math.floor((Math.max(s[0], s[2]) + reach) / CELL_M); i++)
      for (let j = Math.floor((Math.min(s[1], s[3]) - reach) / CELL_M); j <= Math.floor((Math.max(s[1], s[3]) + reach) / CELL_M); j++) {
        const key = `${i},${j}`;
        const cell = cells.get(key);
        if (cell) cell.push(s);
        else cells.set(key, [s]);
      }
  }
  return (x, z) =>
    (cells.get(`${Math.floor(x / CELL_M)},${Math.floor(z / CELL_M)}`) ?? []).some((s) => {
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
