// Moving a piece of the old map: which old point lands on which new one, and how many quarter turns it makes on the way.
// Quarter turns only: every solid in the game is a box along the axes (builder.ts PlatformBox), and only a quarter turn keeps a box a box. A building
// that stands at an angle takes its inside square to the axes, with a short porch at the door.
// Pure: no import, erasable TypeScript only (checks/unit/gameplay-turn.test.mjs).

export type Quarter = 0 | 1 | 2 | 3;

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Turn {
  readonly quarter: Quarter;
  /** The turn about the vertical, radians (three.js `rotation.y`): +z faces +x after one quarter. */
  readonly yaw: number;
  readonly y: number;
  /** Old map to the world. */
  at(x: number, z: number): [x: number, z: number];
  /** The world to the old map. */
  back(x: number, z: number): [x: number, z: number];
  /** A direction, old to new. */
  dir(x: number, z: number): [x: number, z: number];
  rect<T extends Rect>(r: T): T;
}

const COS = [1, 0, -1, 0] as const;
const SIN = [0, 1, 0, -1] as const;
/** No minus zero: it prints as a difference. */
const nz = (v: number): number => v || 0;

/** The move that puts the old point `from` on the world point `to`, turned by `quarter` quarter turns. */
export function makeTurn(o: { from: readonly [x: number, z: number]; to: readonly [x: number, z: number]; quarter?: Quarter; y?: number }): Turn {
  const quarter = o.quarter ?? 0;
  const c = COS[quarter];
  const s = SIN[quarter];
  if (c === undefined) throw new Error(`turn: a quarter is 0, 1, 2 or 3 (${String(quarter)})`);
  const [fx, fz] = o.from;
  const [tx, tz] = o.to;
  const at = (x: number, z: number): [number, number] => [tx + (x - fx) * c + (z - fz) * s, tz - (x - fx) * s + (z - fz) * c];
  return {
    quarter,
    yaw: (quarter * Math.PI) / 2,
    y: o.y ?? 0,
    at,
    back: (x, z) => [fx + (x - tx) * c - (z - tz) * s, fz + (x - tx) * s + (z - tz) * c],
    dir: (x, z) => [nz(x * c + z * s), nz(z * c - x * s)],
    rect(r) {
      const [ax, az] = at(r.minX, r.minZ);
      const [bx, bz] = at(r.maxX, r.maxZ);
      return { ...r, minX: Math.min(ax, bx), maxX: Math.max(ax, bx), minZ: Math.min(az, bz), maxZ: Math.max(az, bz) };
    },
  };
}
