// The map's pavement as thick lines (roadgen/build.ts, pavedLines), filed so that a point can ask for them. Two questions are asked of it: whether a post
// would stand on a road or close to one, and whether there is asphalt at a point, so that the brick or the curb there is cut away. Plain arithmetic (no
// three, no page), so that the Node tests can check it.

export interface Pavement {
  /** Lines in the order a road goes: the end of one is the start of the next. */
  add(lines: readonly (readonly number[])[]): void;
  /** Whether pavement comes within `reach` of a point; with less than nothing, whether the point lies that far inside it. */
  near(x: number, z: number, reach: number): boolean;
}

const CELL = 40;
/** The thick line and whether the same road goes on past its start and its end. */
type Line = readonly [ax: number, az: number, bx: number, bz: number, half: number, before: boolean, after: boolean];

/** Thick lines filed under the squares they can reach (no road is wider than a square). */
export function createPavement(): Pavement {
  const cells = new Map<number, Line[]>();
  const key = (i: number, j: number): number => i * 65536 + j;
  const joins = (p: readonly number[] | undefined, q: readonly number[] | undefined): boolean => !!p && !!q && p[2] === q[0] && p[3] === q[1];
  return {
    add(lines) {
      lines.forEach((l, n) => {
        const s: Line = [l[0], l[1], l[2], l[3], l[4], joins(lines[n - 1], l), joins(l, lines[n + 1])];
        const [ax, az, bx, bz, half] = s;
        for (let i = Math.floor((Math.min(ax, bx) - half - 2) / CELL); i <= Math.floor((Math.max(ax, bx) + half + 2) / CELL); i++) {
          for (let j = Math.floor((Math.min(az, bz) - half - 2) / CELL); j <= Math.floor((Math.max(az, bz) + half + 2) / CELL); j++) {
            const list = cells.get(key(i, j));
            if (list) list.push(s);
            else cells.set(key(i, j), [s]);
          }
        }
      });
    },
    near(x, z, reach) {
      return !!cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))?.some((s) => {
        const [ax, az, bx, bz, half, before, after] = s;
        const r = half + reach;
        if ((ax < x - r && bx < x - r) || (ax > x + r && bx > x + r) || (az < z - r && bz < z - r) || (az > z + r && bz > z + r)) return false; // well off it
        const dx = bx - ax;
        const dz = bz - az;
        const f = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
        // a road ends square. Round, a wide one had asphalt for fifteen feet past its end, the median was cut away there, and bare sand lay in the junction (Russell Road at Landing Strip Avenue, 12-28)
        if (reach < 0 && ((f < 0 && !before) || (f > 1 && !after))) return false;
        const t = Math.max(0, Math.min(1, f));
        return Math.hypot(x - ax - dx * t, z - az - dz * t) < half + reach;
      });
    },
  };
}
