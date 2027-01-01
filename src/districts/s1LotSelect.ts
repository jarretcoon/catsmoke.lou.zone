// S1 parking-lot lamps, the choosing half (pure: no three.js). Surface lots in OpenStreetMap carry no lamp nodes, but every Las Vegas lot is lit by a grid of tall poles
// (a double "cobra" head on a 30 ft pole every 90 to 100 ft), so a lot of at least 600 m2 gets one pole per 30 m of a grid laid on the lot's own bounding box, kept 4 m inside
// its edge and out of any building. Deterministic: the grid is anchored at the lot's box, the order is the lots' ids.
import { inRing, ringsAt } from '../world/buildingGen.ts';
import type { Area, Ring } from '../world/buildingGen.ts';
import { S1_EXCLUDE } from './s1Frontage.ts';
import type { AreaChunk } from './s1Frontage.ts';

export const LOT_MIN_M2 = 600;
export const LOT_SPACING_M = 30;
export const LOT_INSET_M = 4;

export interface Lamp {
  /** District-local metres. */
  x: number;
  z: number;
  /** Which way the double head's arms run (radians), from the lot's box. */
  yaw: number;
}

const edgeDistance = (ring: Ring, x: number, z: number): number => {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz;
    const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2)) : 0;
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return best;
};

const areaOf = (r: Ring): number => {
  let s = 0;
  for (let i = 0; i < r.length; i++) s += r[i][0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * r[i][1];
  return Math.abs(s) / 2;
};

/** The middle of a lot's corners: the tile that holds it parks the lot's cars and lights it. (By its first corner a lot on the edge of the map was nobody's, and stood empty.) */
export function lotMiddle(r: Ring): [number, number] {
  let sx = 0;
  let sz = 0;
  for (const [x, z] of r) { sx += x; sz += z; }
  return [sx / r.length, sz / r.length];
}

/** The lot lamps of the tile (world metres, half-open) around `origin`. A lot belongs to the tile that holds its middle. */
export function lotLampsIn(
  tile: { x0: number; x1: number; z0: number; z1: number },
  origin: { x: number; z: number },
  chunks: readonly AreaChunk[],
  /** Which lots to light (the lot's centroid): the default is every lot S1 builds; S2 passes the Town Square test to light exactly the lots S1 leaves out. */
  keep?: (a: Area, cx: number, cz: number) => boolean,
): Lamp[] {
  const all = new Map<string, Area>();
  for (const c of chunks) for (const a of c.areas) all.set(a.id, a);
  const areas = [...all.values()].sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
  const solids: Ring[] = [];
  for (const a of areas) if (a.k === 'building' || a.k === 'part') for (const p of a.polys) solids.push(p.o);
  const built = ringsAt(solids);
  const out: Lamp[] = [];
  for (const a of areas) {
    if (a.k !== 'parking' || a.cls !== 'surface') continue;
    for (const p of a.polys) {
      const [cx, cz] = lotMiddle(p.o);
      if (cx < tile.x0 || cx >= tile.x1 || cz < tile.z0 || cz >= tile.z1) continue;
      if (areaOf(p.o) < LOT_MIN_M2) continue;
      if (keep ? !keep(a, cx, cz) : S1_EXCLUDE.some((e) => e.test(a, cx, cz))) continue;
      const x0 = Math.min(...p.o.map((q) => q[0]));
      const x1 = Math.max(...p.o.map((q) => q[0]));
      const z0 = Math.min(...p.o.map((q) => q[1]));
      const z1 = Math.max(...p.o.map((q) => q[1]));
      const yaw = x1 - x0 >= z1 - z0 ? 0 : Math.PI / 2;
      for (let gx = x0 + LOT_SPACING_M / 2; gx < x1; gx += LOT_SPACING_M) {
        for (let gz = z0 + LOT_SPACING_M / 2; gz < z1; gz += LOT_SPACING_M) {
          if (!inRing([gx, gz], p.o) || p.h.some((h) => inRing([gx, gz], h))) continue;
          if (edgeDistance(p.o, gx, gz) < LOT_INSET_M) continue;
          if (built(gx, gz)) continue;
          out.push({ x: gx - origin.x, z: gz - origin.z, yaw });
        }
      }
    }
  }
  return out;
}
