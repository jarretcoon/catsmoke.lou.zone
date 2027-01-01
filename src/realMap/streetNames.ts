// What the corner of the screen calls the ground Lou is on where no place has a name of its own (`?map=real`): the street under him, the airfield, or the
// street he is off. Its lines are the map's (public/realmap.json, scripts/real-map-draw.mjs). Pure: checks/unit/streetnames.test.mjs.
import type { RealMapData } from './mapDrawing.ts';

/** Squares the streets are kept in, how far past its curb a street still has the name, and how far off it anybody would still name it, metres. */
const [CELL_M, WALK_M, OFF_M] = [100, 9, 260];
/** A street he is told already keeps the name until another is this much nearer. */
const KEEP_M = 7;

/** What the big squares of the hand-built map are called, half a mile wide each: no name for a street four blocks off. */
const WIDE = new Set(['Las Vegas Strip', 'Paradise Road', 'Russell Road', 'Sunset Road', 'Valley View Boulevard', 'Las Vegas Boulevard', 'Las Vegas Boulevard South']);

/** The place's own name, or in one of those squares the street's (`street`, asked only then). On the Boulevard and beside it he is on the Strip. */
export function groundName(zone: string, street: () => string): string {
  if (!WIDE.has(zone)) return zone;
  const name = street();
  if (name === 'Las Vegas') return zone;
  return zone === 'Las Vegas Strip' && /^(Off )?Las Vegas Boulevard$/.test(name) ? zone : name;
}

type Line = readonly [ax: number, az: number, bx: number, bz: number, half: number, name: number];

export class StreetNames {
  private readonly cells = new Map<string, Line[]>();
  private last = -1;
  private readonly data: Pick<RealMapData, 'roads' | 'streets' | 'airfield'>;

  constructor(data: Pick<RealMapData, 'roads' | 'streets' | 'airfield'>) {
    this.data = data;
    for (const [width, pts, name] of data.roads) {
      if (name === undefined) continue;
      for (let i = 2; i < pts.length; i += 2) {
        const line: Line = [pts[i - 2], pts[i - 1], pts[i], pts[i + 1], width / 2, name];
        const [x0, x1] = [Math.min(line[0], line[2]), Math.max(line[0], line[2])];
        const [z0, z1] = [Math.min(line[1], line[3]), Math.max(line[1], line[3])];
        for (let cx = Math.floor(x0 / CELL_M); cx <= Math.floor(x1 / CELL_M); cx++) for (let cz = Math.floor(z0 / CELL_M); cz <= Math.floor(z1 / CELL_M); cz++) {
          const key = `${cx} ${cz}`;
          const all = this.cells.get(key);
          if (all) all.push(line);
          else this.cells.set(key, [line]);
        }
      }
    }
  }

  /** The name to show at (x, z). */
  at(x: number, z: number): string {
    const near = this.nearest(x, z, 1);
    if (near && near.far < WALK_M) return this.data.streets[(this.last = near.name)];
    if (this.onField(x, z)) return 'Harry Reid International Airport';
    const off = near ?? this.nearest(x, z, Math.ceil(OFF_M / CELL_M));
    if (!off || off.far > OFF_M) return 'Las Vegas';
    return `Off ${this.data.streets[(this.last = off.name)]}`;
  }

  /** The street whose curb is nearest, among the squares up to `reach` away. */
  private nearest(x: number, z: number, reach: number): { name: number; far: number } | null {
    const [cx, cz] = [Math.floor(x / CELL_M), Math.floor(z / CELL_M)];
    let best: { name: number; far: number } | null = null;
    let kept = Infinity;
    for (let i = cx - reach; i <= cx + reach; i++) for (let j = cz - reach; j <= cz + reach; j++) for (const [ax, az, bx, bz, half, name] of this.cells.get(`${i} ${j}`) ?? []) {
      const [dx, dz] = [bx - ax, bz - az];
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const far = Math.max(0, Math.hypot(x - ax - dx * t, z - az - dz * t) - half);
      if (!best || far < best.far) best = { name, far };
      if (name === this.last) kept = Math.min(kept, far);
    }
    return best && best.name !== this.last && kept < best.far + KEEP_M ? { name: this.last, far: kept } : best;
  }

  private onField(x: number, z: number): boolean {
    const r = this.data.airfield;
    let hit = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit;
    return hit;
  }
}
