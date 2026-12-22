// Whether (x, z), world metres, is in the way of a car in one of a set of lanes (where two carriageways run close, one's lamp or palm
// stands in the other's lane). A road tile asks for every post and palm it has, so each stretch of lane is filed under the squares it
// can reach and a question looks only at its own.

/** A car's half width and a post: nothing solid stands closer than this to a lane's middle. */
export const LANE_CLEAR = 1.4;
const CELL_M = 16;

export function inALane(lanes: ReadonlyArray<{ points: readonly number[] }>): (x: number, z: number) => boolean {
  const cells = new Map<number, number[]>(); // ax, az, bx, bz, four numbers a stretch
  const cell = (v: number): number => Math.floor(v / CELL_M);
  const key = (i: number, j: number): number => (i + 32768) * 65536 + (j + 32768);
  for (const { points: p } of lanes) {
    for (let k = 0; k + 3 < p.length; k += 2) {
      const [ax, az, bx, bz] = [p[k], p[k + 1], p[k + 2], p[k + 3]];
      for (let i = cell(Math.min(ax, bx) - LANE_CLEAR); i <= cell(Math.max(ax, bx) + LANE_CLEAR); i++) {
        for (let j = cell(Math.min(az, bz) - LANE_CLEAR); j <= cell(Math.max(az, bz) + LANE_CLEAR); j++) {
          const list = cells.get(key(i, j));
          if (list) list.push(ax, az, bx, bz);
          else cells.set(key(i, j), [ax, az, bx, bz]);
        }
      }
    }
  }
  return (x, z) => {
    const s = cells.get(key(cell(x), cell(z)));
    if (!s) return false;
    for (let k = 0; k < s.length; k += 4) {
      const dx = s[k + 2] - s[k];
      const dz = s[k + 3] - s[k + 1];
      const t = Math.max(0, Math.min(1, ((x - s[k]) * dx + (z - s[k + 1]) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - s[k] - dx * t, z - s[k + 1] - dz * t) < LANE_CLEAR) return true;
    }
    return false;
  };
}
