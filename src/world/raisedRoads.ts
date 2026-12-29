// The roads that leave the ground, for whoever drives or walks on them (`?map=real`): bridges, flyovers and the climbs to them. Whoever makes the roads
// says where their surfaces and walls are, each district brings its own and takes them away again, and this answers two questions:
// what is under his feet or wheels here, and is there a wall in the way. Boxes will not do: a ramp slopes, and hardly a road runs along an axis.

/**
 * What a road is where it has left the ground, in world metres.
 * `floors`: four corners a time, right and left edge at one place, then left and right further on, x, z and y each (12 numbers).
 * `walls`: ax, az, bx, bz, half the thickness, then the heights it starts and ends at, at a and at b (9 numbers).
 */
export interface Raised {
  floors: readonly number[];
  walls: readonly number[];
}

const FLOOR = 12;
const WALL = 9;
const CELL = 16;
/** Bodies wider than this are asked about by several circles. */
const REACH_M = 2.6;
const keyOf = (i: number, j: number): number => i * 65536 + j;

interface Held {
  floors: Float64Array;
  walls: Float64Array;
  floorsAt: Map<number, number[]>;
  wallsAt: Map<number, number[]>;
}

const file = (cells: Map<number, number[]>, i: number, x0: number, x1: number, z0: number, z1: number): void => {
  for (let a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++) {
    for (let b = Math.floor(z0 / CELL); b <= Math.floor(z1 / CELL); b++) {
      const l = cells.get(keyOf(a, b));
      if (l) l.push(i);
      else cells.set(keyOf(a, b), [i]);
    }
  }
};

/** The height of the stretch with these four corners at (x, z), NaN beside it: two triangles, as it is drawn. */
function heightIn(f: Float64Array, at: number, x: number, z: number): number {
  const [ax, az, ay] = [f[at], f[at + 1], f[at + 2]];
  for (let b = at + 3; b <= at + 6; b += 3) {
    const [bx, bz] = [f[b] - ax, f[b + 1] - az];
    const [cx, cz] = [f[b + 3] - ax, f[b + 4] - az];
    const all = bx * cz - bz * cx;
    if (all < 1e-9 && all > -1e-9) continue;
    const v = ((x - ax) * cz - (z - az) * cx) / all;
    const w = (bx * (z - az) - bz * (x - ax)) / all;
    if (v < -1e-6 || w < -1e-6 || v + w > 1 + 1e-6) continue;
    return ay + (f[b + 2] - ay) * v + (f[b + 5] - ay) * w;
  }
  return NaN;
}

export class RaisedRoads {
  private readonly held = new Map<object, Held>();

  add(owner: object, parts: readonly Raised[]): void {
    const floors = new Float64Array(parts.reduce((n, p) => n + p.floors.length, 0));
    const walls = new Float64Array(parts.reduce((n, p) => n + p.walls.length, 0));
    if (!floors.length && !walls.length) return;
    let a = 0;
    let b = 0;
    for (const p of parts) {
      floors.set(p.floors, a);
      walls.set(p.walls, b);
      a += p.floors.length;
      b += p.walls.length;
    }
    const h: Held = { floors, walls, floorsAt: new Map(), wallsAt: new Map() };
    for (let i = 0; i < floors.length; i += FLOOR) {
      const xs = [floors[i], floors[i + 3], floors[i + 6], floors[i + 9]];
      const zs = [floors[i + 1], floors[i + 4], floors[i + 7], floors[i + 10]];
      file(h.floorsAt, i, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs));
    }
    for (let i = 0; i < walls.length; i += WALL) {
      const r = REACH_M + walls[i + 4];
      file(h.wallsAt, i, Math.min(walls[i], walls[i + 2]) - r, Math.max(walls[i], walls[i + 2]) + r, Math.min(walls[i + 1], walls[i + 3]) - r, Math.max(walls[i + 1], walls[i + 3]) + r);
    }
    this.held.set(owner, h);
  }

  drop(owner: object): void {
    this.held.delete(owner);
  }

  /** The highest road surface at (x, z) that is no higher than `top`; minus infinity with none. */
  floor(x: number, z: number, top: number): number {
    const key = keyOf(Math.floor(x / CELL), Math.floor(z / CELL));
    let best = -Infinity;
    for (const h of this.held.values()) {
      const l = h.floorsAt.get(key);
      if (!l) continue;
      for (const i of l) {
        const y = heightIn(h.floors, i, x, z);
        if (y <= top && y > best) best = y;
      }
    }
    return best;
  }

  /** Whether any road off the ground is near (x, z). (Walls alone are no floor: without one the ground is what it is anywhere.) */
  near(x: number, z: number): boolean {
    const key = keyOf(Math.floor(x / CELL), Math.floor(z / CELL));
    for (const h of this.held.values()) if (h.floorsAt.has(key)) return true;
    return false;
  }

  /**
   * How far a round body at (x, z), solid between the heights `from` and `to`, has to move to be out of the walls, into `out`. False when it is in none.
   * Two walls at once (a corner) are taken one after the other.
   */
  push(x: number, z: number, from: number, to: number, radius: number, out: { x: number; z: number }): boolean {
    out.x = 0;
    out.z = 0;
    const key = keyOf(Math.floor(x / CELL), Math.floor(z / CELL));
    let hit = false;
    for (const h of this.held.values()) {
      const l = h.wallsAt.get(key);
      if (!l) continue;
      const w = h.walls;
      for (const i of l) {
        const [px, pz] = [x + out.x, z + out.z];
        const [dx, dz] = [w[i + 2] - w[i], w[i + 3] - w[i + 1]];
        const long = dx * dx + dz * dz;
        const t = long ? Math.max(0, Math.min(1, ((px - w[i]) * dx + (pz - w[i + 1]) * dz) / long)) : 0;
        const [ax, az] = [px - w[i] - dx * t, pz - w[i + 1] - dz * t];
        const r = radius + w[i + 4];
        const d = Math.hypot(ax, az);
        if (d >= r) continue;
        if (from > w[i + 6] + (w[i + 8] - w[i + 6]) * t || to < w[i + 5] + (w[i + 7] - w[i + 5]) * t) continue;
        // dead on the line: out along its own left hand
        const [nx, nz] = d > 1e-6 ? [ax / d, az / d] : long ? [dz / Math.sqrt(long), -dx / Math.sqrt(long)] : [1, 0];
        out.x += nx * (r - d);
        out.z += nz * (r - d);
        hit = true;
      }
    }
    return hit;
  }
}

/** The game's own: filled by the district host. */
export const raisedRoads = new RaisedRoads();
