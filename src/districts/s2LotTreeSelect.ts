// S2 car-park trees, the choosing half (pure: no three.js). Every Town Square car park has rows of landscape islands with a shade tree (the 2018 and 2025 aerials, notes references
// S2/town-square-las-vegas 07 and 08: dotted rows of tree crowns down the car parks), and the independent look checks of 12-10 named the bare grey car parks as the reason five views
// were OFF. OpenStreetMap has no tree nodes in the lots, so the islands come by rule from the stall rows the lot is already painted with (world/buildingGen.ts `addGround`: the stalls run
// along the lot's longest edge in repeats of PARKING_TILE = 5.4 m x 18 m, and the back-to-back line of each double row is at v = 0 of the repeat): an island on that line every
// ISLAND_STEP_U_M along the row, the next row's islands half a step along, so the trees stand in a staggered rows.
// Kept 3.5 m inside the lot's edge, 4 m off any building, 9 m off any road and 4.5 m off a lot lamp. Deterministic: the order is the lots' ids, then the rows, then along the row.
import { inRing } from '../world/buildingGen.ts';
import type { Area, Ring } from '../world/buildingGen.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { LOT_MIN_M2 } from './s1LotSelect.ts';
import type { Lamp } from './s1LotSelect.ts';
import { mayReach } from './ringBox.ts';

/** One stall pair along the row (the asphalt picture's repeat, buildingGen PARKING_TILE[0]) and one double row with its aisle across it (PARKING_TILE[1]). */
export const STALL_PAIR_M = 5.4;
export const ROW_PITCH_M = 18;
/** An island every this many metres along a row: four stall pairs, a tree for every eight stalls. */
export const ISLAND_STEP_U_M = STALL_PAIR_M * 4;
/** The landscape island a tree stands in: its long side along the stall rows. */
export const ISLAND_LEN_M = 5.4;
export const ISLAND_WID_M = 2.6;
export const TREE_EDGE_M = 3.5;
export const TREE_BUILDING_M = 4;
export const TREE_ROAD_M = 9;
export const TREE_LAMP_M = 4.5;

export interface LotTree {
  /** District-local metres. */
  x: number;
  z: number;
  /** The direction the stall rows run (radians, atan2 of the lot's longest edge): the island's long side lies along it. */
  yaw: number;
  /** 0 to 999, from the position: height and tint. */
  seed: number;
}

/** Anything with road ways in world metres (the district's road chunks). */
export interface RoadChunk {
  ways: readonly { pts: readonly (readonly [number, number])[] }[];
}

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
};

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

const ringArea = (r: Ring): number => {
  let s = 0;
  for (let i = 0; i < r.length; i++) s += r[i][0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * r[i][1];
  return Math.abs(s) / 2;
};

/** The distance from a point to the nearest road centreline (Infinity with none, or with none within `reach`). */
export function roadDistance(roads: readonly RoadChunk[], x: number, z: number, reach = Infinity): number {
  let best = Infinity;
  for (const c of roads) {
    for (const w of c.ways) {
      if (!mayReach(w.pts, x, z, Math.min(best, reach))) continue;
      for (let i = 0; i + 1 < w.pts.length; i++) {
        const [ax, az] = w.pts[i];
        const [bx, bz] = w.pts[i + 1];
        const dx = bx - ax;
        const dz = bz - az;
        const len2 = dx * dx + dz * dz;
        const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2)) : 0;
        const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
        if (d < best) best = d;
      }
    }
  }
  return best;
}

/**
 * The lot trees of the tile (world metres, half-open) around `origin`. `lamps` are the lot lamps of the same tile (district-local), `keep` says which lots are this district's (the
 * lamps' own test). A lot belongs to the tile that holds its first vertex, like a building.
 */
export function lotTreesIn(
  tile: { x0: number; x1: number; z0: number; z1: number },
  origin: { x: number; z: number },
  chunks: readonly AreaChunk[],
  roads: readonly RoadChunk[],
  lamps: readonly Lamp[],
  keep: (a: Area, cx: number, cz: number) => boolean,
): LotTree[] {
  const all = new Map<string, Area>();
  for (const c of chunks) for (const a of c.areas) all.set(a.id, a);
  const areas = [...all.values()].sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
  const solids: Ring[] = [];
  for (const a of areas) if (a.k === 'building' || a.k === 'part') for (const p of a.polys) solids.push(p.o);
  const out: LotTree[] = [];
  for (const a of areas) {
    if (a.k !== 'parking' || a.cls !== 'surface') continue;
    for (const p of a.polys) {
      const [fx, fz] = p.o[0];
      if (fx < tile.x0 || fx >= tile.x1 || fz < tile.z0 || fz >= tile.z1) continue;
      if (ringArea(p.o) < LOT_MIN_M2) continue;
      let sx = 0;
      let sz = 0;
      for (const [x, z] of p.o) {
        sx += x;
        sz += z;
      }
      if (!keep(a, sx / p.o.length, sz / p.o.length)) continue;
      // the stall rows run along the lot's longest edge (buildingGen addGround: the same choice, so an island lands on a painted double-row line)
      let best = 0;
      let ang = 0;
      for (let i = 0; i < p.o.length; i++) {
        const q = p.o[i];
        const r = p.o[(i + 1) % p.o.length];
        const l = Math.hypot(r[0] - q[0], r[1] - q[1]);
        if (l > best) {
          best = l;
          ang = Math.atan2(r[1] - q[1], r[0] - q[0]);
        }
      }
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      // the lot in the rows' frame (u along a row, v across), measured from the district origin like the picture's UV
      let u0 = Infinity;
      let u1 = -Infinity;
      let v0 = Infinity;
      let v1 = -Infinity;
      for (const [wx, wz] of p.o) {
        const x = wx - origin.x;
        const z = wz - origin.z;
        const u = x * c + z * s;
        const v = -x * s + z * c;
        u0 = Math.min(u0, u);
        u1 = Math.max(u1, u);
        v0 = Math.min(v0, v);
        v1 = Math.max(v1, v);
      }
      for (let j = Math.ceil(v0 / ROW_PITCH_M); j * ROW_PITCH_M <= v1; j++) {
        const v = j * ROW_PITCH_M;
        const phase = (j & 1) * (ISLAND_STEP_U_M / 2) + STALL_PAIR_M / 2;
        for (let i = Math.ceil((u0 - phase) / ISLAND_STEP_U_M); phase + i * ISLAND_STEP_U_M <= u1; i++) {
          const u = phase + i * ISLAND_STEP_U_M;
          const lx = u * c - v * s;
          const lz = u * s + v * c;
          const wx = lx + origin.x;
          const wz = lz + origin.z;
          if (!inRing([wx, wz], p.o) || p.h.some((h) => inRing([wx, wz], h))) continue;
          if (edgeDistance(p.o, wx, wz) < TREE_EDGE_M) continue;
          if (solids.some((r) => mayReach(r, wx, wz, TREE_BUILDING_M) && (inRing([wx, wz], r) || edgeDistance(r, wx, wz) < TREE_BUILDING_M))) continue;
          if (lamps.some((l) => Math.hypot(l.x - lx, l.z - lz) < TREE_LAMP_M)) continue;
          if (roadDistance(roads, wx, wz, TREE_ROAD_M) < TREE_ROAD_M) continue;
          out.push({ x: lx, z: lz, yaw: ang, seed: hash(`lt${Math.round(wx)},${Math.round(wz)}`) % 1000 });
        }
      }
    }
  }
  return out;
}
