// S2 parked cars, the choosing half (pure: no three.js). The car parks of Town Square are painted with stalls (world/buildingGen.ts `addGround`: the rows run along the lot's longest
// edge, a repeat of PARKING_TILE = 5.4 m x 18 m holds two stalls of 2.7 m across and one double row of two stalls 5.2 m deep with its aisle between, and the back-to-back line of the
// double row is at v = 0 of the repeat), and the independent look checks of 12-10 named the empty car parks as one of the reasons views were OFF. OpenStreetMap has no cars, so a car
// stands in a stall by rule: in the stalls of the painted rows, in the real mix of bodies (sedan, SUV, cargo van: the three the game's own car kit has) and colours, thickest by the
// shops and thin out in the far corners of a lot, the way the aerials show them (notes references S2/town-square-las-vegas 07 and 08).
// A car is kept inside its lot with all four corners, off the buildings, the lot lamps, whatever the district asks to keep clear (the landscape islands) and the roads.
// Deterministic: the order is the lots' ids, then the double rows, then the stalls along the row, and every choice is a hash of its place.
import { inRing, rowStart } from '../world/buildingGen.ts';
import type { Area, Ring } from '../world/buildingGen.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { LOT_MIN_M2 } from './s1LotSelect.ts';
import type { Lamp } from './s1LotSelect.ts';
import { ISLAND_LEN_M, ISLAND_WID_M, roadDistance } from './s2LotTreeSelect.ts';
import type { LotTree, RoadChunk } from './s2LotTreeSelect.ts';

export { roadDistance };
export type { RoadChunk };

/** The painted stalls: 2.7 m across, 5.2 m deep, a double row of them either side of the line at v = 0, one double row every 18 m across the lot. */
export const STALL_W_M = 2.7;
export const ROW_PITCH_M = 18;
/** Where a car's middle stands in its stall, from the back-to-back line (the stall runs 0.1 to 5.2 m, a 4.7 m car with its nose to the line sits 0.4 m off it). */
export const STALL_MID_M = 2.75;
/** Kept this far from the lot's edge (a car's corner), from a building, and from a road's centreline (the middle of the car). */
export const CAR_EDGE_M = 0.5;
export const CAR_BUILDING_M = 2.5;
export const CAR_ROAD_M = 5;
/** A lot drawn to fit its rows (forecourts.ts) has cars from this size up. */
const FITTED_MIN_M2 = 190;
/** The car body kinds the game's car kit has (westKit.ts getCarGeos: 0 sedan, 1 SUV, 2 cargo van, 3 pickup) with their length and width in metres. */
export const KIND_LEN_M = [4.4, 4.6, 5.3, 5.6] as const;
export const KIND_WID_M = [1.85, 1.95, 2.0, 2.0] as const;
/** How many of each kind turn up in a car park (the Strip's traffic mix, districtLife westCarKit, is 47 / 39 / 14: a lot has fewer cargo vans than the road has delivery ones), and the body colours of the kit with how many of each (most cars are white, black or grey). */
export const KIND_SHARE = [0.5, 0.45, 0.05] as const;
export const COLORS = [0xe8eaed, 0x48505c, 0x7b828c, 0xa8242c, 0x244e86, 0xc9b48a, 0xd8a828, 0x3b6e52] as const;
export const COLOR_SHARE = [0.27, 0.23, 0.21, 0.09, 0.1, 0.05, 0.01, 0.04] as const;
export const VAN_COLOR = 0xe6e4de;
/** How full the busiest stalls are (by a shop on a normal day) and how far out the cars thin to the emptiest corner of a lot. */
export const FILL_NEAR = 0.62;
export const FILL_FAR_FACTOR = 0.3;
export const FILL_FAR_M = 150;

export interface LotCar {
  /** District-local metres: where the middle of the car stands on the ground. */
  x: number;
  z: number;
  /** `rotation.y` of the car: 0 faces +z (the car kit's front). */
  yaw: number;
  /** 0 sedan, 1 SUV, 2 cargo van, 3 pickup (none turns up by chance: only where a place asks for one). */
  kind: number;
  /** 0xrrggbb. */
  color: number;
  /** Up on the open deck of a car park, this high: only to be looked at, from above (garageTops.ts). */
  y?: number;
}

/** A thing the cars keep clear of (district-local): a disc, or a box turned by `yaw` when `len` is given (the landscape islands). */
export interface Keepout {
  x: number;
  z: number;
  radius?: number;
  len?: number;
  wid?: number;
  yaw?: number;
}

/** The landscape islands as things the cars keep clear of. */
export const islandKeepouts = (trees: readonly LotTree[]): Keepout[] => trees.map((t) => ({ x: t.x, z: t.z, len: ISLAND_LEN_M, wid: ISLAND_WID_M, yaw: t.yaw }));

/** Longer than any car (m): nothing farther than this outside a lot is in the way of a car in it. */
const BESIDE_M = 8;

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

/** The four corners of a car (a box `len` x `wid` about (x, z), its length along heading `yaw`), world metres. */
export function carCorners(x: number, z: number, yaw: number, len: number, wid: number): Array<[number, number]> {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const rx = fz;
  const rz = -fx;
  const out: Array<[number, number]> = [];
  for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) out.push([x + (fx * len * a) / 2 + (rx * wid * b) / 2, z + (fz * len * a) / 2 + (rz * wid * b) / 2]);
  return out;
}

const hit = (k: Keepout, x: number, z: number, yaw: number, len: number, wid: number): boolean => {
  // further apart than the two could reach however they were turned: nearly always
  const reach = (Math.hypot(len, wid) + (k.len === undefined || k.wid === undefined ? 2 * (k.radius ?? 0.5) : Math.hypot(k.len, k.wid))) / 2 + 1e-6;
  if (Math.abs(k.x - x) > reach || Math.abs(k.z - z) > reach) return false;
  if (k.len === undefined || k.wid === undefined) {
    // a disc: does it touch the car's box? (the nearest point of the box to the disc's middle)
    const dx = k.x - x;
    const dz = k.z - z;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const a = dx * fx + dz * fz;
    const b = dx * fz - dz * fx;
    const ex = Math.max(0, Math.abs(a) - len / 2);
    const ez = Math.max(0, Math.abs(b) - wid / 2);
    return Math.hypot(ex, ez) < (k.radius ?? 0.5);
  }
  // a box against the car's box: the corners of each inside the other, or the middles close (boxes this small and this regular: a separating-axis test on the two frames)
  const ky = k.yaw ?? 0;
  const axes = [[Math.cos(ky), Math.sin(ky)], [-Math.sin(ky), Math.cos(ky)], [Math.sin(yaw), Math.cos(yaw)], [Math.cos(yaw), -Math.sin(yaw)]];
  const kc = carCorners(k.x, k.z, Math.PI / 2 - ky, k.len, k.wid);
  const cc = carCorners(x, z, yaw, len, wid);
  for (const [ax, az] of axes) {
    let a0 = Infinity;
    let a1 = -Infinity;
    let b0 = Infinity;
    let b1 = -Infinity;
    for (const [px, pz] of kc) {
      const d = px * ax + pz * az;
      a0 = Math.min(a0, d);
      a1 = Math.max(a1, d);
    }
    for (const [px, pz] of cc) {
      const d = px * ax + pz * az;
      b0 = Math.min(b0, d);
      b1 = Math.max(b1, d);
    }
    if (a1 < b0 || b1 < a0) return false;
  }
  return true;
};

/**
 * The parked cars of the tile (world metres, half-open) around `origin`. `lamps` are the lot lamps of the same tile (district-local), `keepClear` whatever else stands in the lots (district-local),
 * `keep` says which lots are this district's (the lamps' own test). A lot belongs to the tile that holds its first vertex, like a building.
 */
export function lotCarsIn(
  tile: { x0: number; x1: number; z0: number; z1: number },
  origin: { x: number; z: number },
  chunks: readonly AreaChunk[],
  roads: readonly RoadChunk[],
  lamps: readonly Lamp[],
  keepClear: readonly Keepout[],
  keep: (a: Area, cx: number, cz: number) => boolean,
): LotCar[] {
  const all = new Map<string, Area>();
  for (const c of chunks) for (const a of c.areas) all.set(a.id, a);
  const areas = [...all.values()].sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
  const solids: Ring[] = [];
  for (const a of areas) if (a.k === 'building' || a.k === 'part') for (const p of a.polys) solids.push(p.o);
  // the nearest building edge, with a cheap box reject: a stall far from every building does not walk every ring
  const boxes = solids.map((r) => {
    let x0 = Infinity;
    let x1 = -Infinity;
    let z0 = Infinity;
    let z1 = -Infinity;
    for (const [x, z] of r) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
    return [x0, x1, z0, z1] as const;
  });
  // the buildings that can matter to the lot being filled (within FILL_FAR_M of its box), and its road segments: set once a lot, so a stall walks tens of rings, not hundreds
  let lotSolids: number[] = [];
  let lotSegs: Array<readonly [number, number, number, number]> = [];
  const buildingDistance = (x: number, z: number): number => {
    let best = Infinity;
    for (const i of lotSolids) {
      const [x0, x1, z0, z1] = boxes[i];
      const dx = Math.max(x0 - x, 0, x - x1);
      const dz = Math.max(z0 - z, 0, z - z1);
      if (Math.hypot(dx, dz) >= Math.min(best, FILL_FAR_M)) continue;
      best = Math.min(best, edgeDistance(solids[i], x, z));
    }
    return best;
  };
  /** A car at (wx, wz) with these corners is in a building, or its middle is within CAR_BUILDING_M of one. */
  const nearBuilding = (corners: ReadonlyArray<readonly [number, number]>, wx: number, wz: number): boolean => {
    const m = CAR_BUILDING_M + 3;
    for (const k of lotSolids) {
      const [x0, x1, z0, z1] = boxes[k];
      if (wx < x0 - m || wx > x1 + m || wz < z0 - m || wz > z1 + m) continue;
      if (corners.some(([qx, qz]) => inRing([qx, qz], solids[k])) || edgeDistance(solids[k], wx, wz) < CAR_BUILDING_M) return true;
    }
    return false;
  };
  // every road segment once
  const segs: Array<readonly [number, number, number, number]> = [];
  for (const rc of roads) for (const w of rc.ways) for (let i = 0; i + 1 < w.pts.length; i++) segs.push([w.pts[i][0], w.pts[i][1], w.pts[i + 1][0], w.pts[i + 1][1]]);
  const roadNear = (wx: number, wz: number): boolean => {
    for (const [ax, az, bx, bz] of lotSegs) {
      const dx = bx - ax;
      const dz = bz - az;
      const len2 = dx * dx + dz * dz;
      const t = len2 > 0 ? Math.max(0, Math.min(1, ((wx - ax) * dx + (wz - az) * dz) / len2)) : 0;
      if (Math.hypot(ax + dx * t - wx, az + dz * t - wz) < CAR_ROAD_M) return true;
    }
    return false;
  };
  const out: LotCar[] = [];
  for (const a of areas) {
    if (a.k !== 'parking' || a.cls !== 'surface') continue;
    const lotSeed = hashString(a.id);
    // how full this lot is: a lot of its own, between a third and nearly all of the busy fill
    const lotFill = 0.45 + 0.55 * makeRng(lotSeed)();
    /** `tags.full`: this share of its stalls, near a building or not (where people leave their cars and fly away). */
    const full = Number(a.tags?.full ?? 0);
    for (const p of a.polys) {
      const [fx, fz] = p.o[0];
      if (fx < tile.x0 || fx >= tile.x1 || fz < tile.z0 || fz >= tile.z1) continue;
      if (ringArea(p.o) < (a.tags?.row ? FITTED_MIN_M2 : LOT_MIN_M2)) continue;
      let sx = 0;
      let sz = 0;
      for (const [x, z] of p.o) {
        sx += x;
        sz += z;
      }
      if (!keep(a, sx / p.o.length, sz / p.o.length)) continue;
      // the stall rows run along the lot's longest edge (buildingGen addGround: the same choice, so a car lands in a painted stall)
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
      const [rowU, rowV] = rowStart(a, [origin.x, origin.z], c, s);
      let u0 = Infinity;
      let u1 = -Infinity;
      let v0 = Infinity;
      let v1 = -Infinity;
      for (const [wx, wz] of p.o) {
        const x = wx - origin.x;
        const z = wz - origin.z;
        const u = x * c + z * s - rowU;
        const v = -x * s + z * c - rowV;
        u0 = Math.min(u0, u);
        u1 = Math.max(u1, u);
        v0 = Math.min(v0, v);
        v1 = Math.max(v1, v);
      }
      let wx0 = Infinity;
      let wx1 = -Infinity;
      let wz0 = Infinity;
      let wz1 = -Infinity;
      for (const [x, z] of p.o) {
        wx0 = Math.min(wx0, x);
        wx1 = Math.max(wx1, x);
        wz0 = Math.min(wz0, z);
        wz1 = Math.max(wz1, z);
      }
      lotSolids = [];
      for (let k = 0; k < solids.length; k++) {
        const [x0, x1, z0, z1] = boxes[k];
        if (x1 >= wx0 - FILL_FAR_M && x0 <= wx1 + FILL_FAR_M && z1 >= wz0 - FILL_FAR_M && z0 <= wz1 + FILL_FAR_M) lotSolids.push(k);
      }
      lotSegs = segs.filter(([ax, az, bx, bz]) => Math.max(ax, bx) >= wx0 - CAR_ROAD_M && Math.min(ax, bx) <= wx1 + CAR_ROAD_M && Math.max(az, bz) >= wz0 - CAR_ROAD_M && Math.min(az, bz) <= wz1 + CAR_ROAD_M);
      // what stands in or beside this lot, for a stall to ask: a street's planting has thousands
      const beside = (x: number, z: number, r: number): boolean => x > wx0 - origin.x - r && x < wx1 - origin.x + r && z > wz0 - origin.z - r && z < wz1 - origin.z + r;
      const lotLamps = lamps.filter((l) => beside(l.x, l.z, BESIDE_M));
      const lotKeepClear = keepClear.filter((k) => beside(k.x, k.z, BESIDE_M + (k.len === undefined || k.wid === undefined ? (k.radius ?? 0.5) : k.len + k.wid)));
      const inside = (wx: number, wz: number): boolean => inRing([wx, wz], p.o) && !p.h.some((h) => inRing([wx, wz], h));
      for (let j = Math.floor((v0 - ROW_PITCH_M / 2) / ROW_PITCH_M); j * ROW_PITCH_M <= v1 + ROW_PITCH_M / 2; j++) {
        // a double row: the back-to-back line at v = j * 18, a stall either side, a stall every 2.7 m along u (the separators of the picture are at u = 0 mod 2.7, so a stall's middle is at 1.35 mod 2.7)
        for (let i = Math.floor(u0 / STALL_W_M); i * STALL_W_M <= u1; i++) {
          const u = (i + 0.5) * STALL_W_M;
          for (const side of [-1, 1] as const) {
            const rnd = makeRng(hashString(`${a.id}|${j}|${i}|${side}`));
            const draw = rnd();
            const kindDraw = rnd();
            const colorDraw = rnd();
            const noseIn = rnd() < 0.72;
            const jitterU = (rnd() - 0.5) * 0.24;
            const jitterV = (rnd() - 0.5) * 0.3;
            const jitterYaw = (rnd() - 0.5) * 0.05;
            let kind = 0;
            let kd = kindDraw;
            while (kind < 2 && kd >= KIND_SHARE[kind]) kd -= KIND_SHARE[kind++];
            const v = j * ROW_PITCH_M + side * (STALL_MID_M + (kind === 2 ? 0.05 : 0)) + jitterV;
            const lx = (u + rowU + jitterU) * c - (v + rowV) * s;
            const lz = (u + rowU + jitterU) * s + (v + rowV) * c;
            const wx = lx + origin.x;
            const wz = lz + origin.z;
            // thickest by a shop, thinning to the far corner of the lot
            if (draw >= (full || FILL_NEAR * lotFill) || !inside(wx, wz)) continue;
            if (!full && draw >= FILL_NEAR * lotFill * (FILL_FAR_FACTOR + (1 - FILL_FAR_FACTOR) * Math.max(0, 1 - buildingDistance(wx, wz) / FILL_FAR_M))) continue;
            // the nose points at the back-to-back line (pulled in nose first) or away from it (backed in)
            // (the line is at -side along the row frame's v axis, (-s, c) in x, z: its heading is atan2(x, z) = atan2(side * s, -side * c))
            const heading = Math.atan2(side * s, -side * c) + (noseIn ? 0 : Math.PI) + jitterYaw;
            const yaw = Math.atan2(Math.sin(heading), Math.cos(heading));
            const len = KIND_LEN_M[kind];
            const wid = KIND_WID_M[kind];
            const corners = carCorners(wx, wz, yaw, len, wid);
            if (!corners.every(([qx, qz]) => inside(qx, qz) && edgeDistance(p.o, qx, qz) >= CAR_EDGE_M)) continue;
            if (nearBuilding(corners, wx, wz)) continue;
            if (roadNear(wx, wz)) continue;
            if (lotLamps.some((l) => hit({ x: l.x, z: l.z, radius: 0.6 }, lx, lz, yaw, len, wid))) continue;
            if (lotKeepClear.some((k) => hit(k, lx, lz, yaw, len, wid))) continue;
            let color = VAN_COLOR;
            if (kind !== 2) {
              let cd = colorDraw;
              let ci = 0;
              while (ci < COLORS.length - 1 && cd >= COLOR_SHARE[ci]) cd -= COLOR_SHARE[ci++];
              color = COLORS[ci];
            }
            out.push({ x: lx, z: lz, yaw, kind, color });
          }
        }
      }
    }
  }
  return out;
}
