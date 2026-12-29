// Which of the valley's squares are at hand. The hand-built map's districts are all registered at the start; the valley round it is some two hundred files of streets and houses
// (cells.ts), so a square's file is fetched when somebody comes near it and its districts are registered then, and both go again when everybody is well away. Fetching is the only
// thing that waits here: once a square's rows are in the registry they are built like any other district's.
import type { DistrictInput, DistrictRegistry } from '../streaming/registry.ts';
import { CELL_M, cellAt, cellName } from './cells.ts';
import type { CellFile, MetroIndex } from './cells.ts';

/** A square is fetched this near to anybody, and dropped this far away: its nearest streets are built from a mile off (metroRoads.ts), and a jet does two miles in half a minute. */
export const OPEN_M = 3400;
export const CLOSE_M = 5600;

export interface Metro {
  /** Once a frame: where somebody is and how fast they go. Fetches what comes near; cheap while nobody crosses a line. */
  update(x: number, z: number, vx?: number, vz?: number): void;
  /** For a jump: the squares round a point, fetched and registered. */
  open(x: number, z: number): Promise<void>;
  /** The squares registered now, by name. */
  readonly cells: ReadonlySet<string>;
}

export interface MetroParts<Ctx> {
  registry: DistrictRegistry<Ctx>;
  index: MetroIndex;
  /** Fetches a square's file. */
  read(name: string): Promise<CellFile>;
  /** The districts of a square. */
  rows(file: CellFile, index: MetroIndex): DistrictInput<Ctx>[];
  /** A square everybody has left. */
  gone?(name: string): void;
  /** A file that could not be fetched (it is asked for again when somebody is near and has moved on). */
  failed?(name: string, e: unknown): void;
}

/** How far a point is from a square (0 inside). */
export function cellDistance(i: number, j: number, x: number, z: number): number {
  const dx = Math.max(i * CELL_M - x, x - (i + 1) * CELL_M, 0);
  const dz = Math.max(j * CELL_M - z, z - (j + 1) * CELL_M, 0);
  return Math.hypot(dx, dz);
}

export function createMetro<Ctx>({ registry, index, read, rows, gone, failed }: MetroParts<Ctx>): Metro {
  const there = new Set(index.cells.map(([i, j]) => cellName(i, j)));
  const opened = new Map<string, { i: number; j: number; ids: string[] }>();
  const names = new Set<string>();
  const pending = new Map<string, Promise<void>>();
  let at = { x: 0, z: 0 };
  const load = (i: number, j: number): Promise<void> => {
    const name = cellName(i, j);
    const had = pending.get(name);
    if (had) return had;
    if (opened.has(name) || !there.has(name)) return Promise.resolve();
    const p = read(name)
      .then((file) => {
        if (cellDistance(i, j, at.x, at.z) > CLOSE_M) return; // everybody has gone since
        const ids: string[] = [];
        for (const row of rows(file, index)) if (!registry.has(row.id)) ids.push(registry.add(row).id);
        opened.set(name, { i, j, ids });
        names.add(name);
      })
      .catch((e: unknown) => failed?.(name, e))
      .finally(() => pending.delete(name));
    pending.set(name, p);
    return p;
  };
  /** The squares within `m` of a point, nearest first. */
  const round = (x: number, z: number, m: number): [number, number][] => {
    const [a, c] = cellAt(x - m, z - m);
    const [d, e] = cellAt(x + m, z + m);
    const out: [number, number][] = [];
    for (let i = a; i <= d; i++) for (let j = c; j <= e; j++) if (cellDistance(i, j, x, z) <= m) out.push([i, j]);
    return out.sort((p, q) => cellDistance(p[0], p[1], x, z) - cellDistance(q[0], q[1], x, z));
  };
  let last = '';
  return {
    cells: names,
    update(x, z, vx = 0, vz = 0) {
      at = { x, z };
      // (looked at again every hundred metres, and where he will be in ten seconds counts too)
      const [ax, az] = [x + vx * 10, z + vz * 10];
      const sign = `${Math.round(x / 100)},${Math.round(z / 100)},${Math.round(ax / 400)},${Math.round(az / 400)}`;
      if (sign === last) return;
      last = sign;
      for (const [i, j] of round(x, z, OPEN_M)) void load(i, j);
      for (const [i, j] of round(ax, az, OPEN_M / 2)) void load(i, j);
      for (const [name, c] of opened) {
        if (cellDistance(c.i, c.j, x, z) <= CLOSE_M) continue;
        for (const id of c.ids) registry.remove(id);
        opened.delete(name);
        names.delete(name);
        gone?.(name);
      }
    },
    async open(x, z) {
      at = { x, z };
      last = '';
      await Promise.all(round(x, z, 1700).map(([i, j]) => load(i, j)));
    },
  };
}
