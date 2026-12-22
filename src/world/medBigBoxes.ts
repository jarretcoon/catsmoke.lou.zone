// S2-Q: the big boxes of Town Square that were plain grey slabs: the three parking garages and the Guitar Center.
// Pure geometry (vertex colours on the parts buildingKit.ts already has: no DOM, no canvas, no texture, no Math.random), like the rest of the Mediterranean kit.
//
// The garages (notes look/references/S2/south-garage entry, north-garage entry and the photos in them): the street faces are cream-tan horizontal board bands over exposed pale blue-grey
// columns and slab edges, the dark underside of each deck showing in the open bays, with a round-arched cream arcade at the foot like the shops round it and a terracotta tile cap; the
// 2018 aerial (S2/town-square-las-vegas/08) shows the roof decks as light concrete with narrow dark open slots. The Guitar Center (S2/guitar-center/01) has its sign on a tall stone tower
// with a stepped plinth, and the rest of the front is panelled stone.
import { addBox, inRing, lin, part, ringArea } from './buildingGen.ts';
import type { Parts, Ring } from './buildingGen.ts';
import { MED_TILES, MED_TRIM, cornice, edgesOf, fan, quad, shade, tileSkirt } from './mediterranean.ts';
import type { V3 } from './mediterranean.ts';

/** The name prefix of a Town Square garage's look (s2Frontage.ts tells the dressing by it). */
export const GARAGE_PREFIX = 's2-garage';
/** The cream-tan of the garage's board bands, and of its walls between them (the photo S2/south-garage: about #E6D8C0). */
export const GARAGE_WALL = 0xe6d8c0;
/** The roof deck: light concrete warmed by the cream of the aerial. */
export const GARAGE_ROOF = 0xcdc3a8;
/** The exposed pale blue-grey slab edges and columns of the photo S2/south-garage (about #B5B8C4). */
export const GARAGE_SLAB = 0xb5b8c4;
/** The dark of a deck underside seen through an open bay, warm so that it glows a little at night in the shop glass part. */
const GARAGE_BAY = 0x3f3830;
/** The ground floor of a garage is one tall arcade storey; each upper deck is this high floor to floor. */
export const GARAGE_GROUND_M = 3.9;
export const GARAGE_FLOOR_M = 3.0;
/** The arch bays of the arcade, and the column pitch of the open decks above it, m. */
export const GARAGE_ARCH_M = 4.8;
export const GARAGE_COLUMN_M = 5.6;
/** The light wells in a roof deck: one is this long and wide, and the grid they stand on, m. */
export const WELL_LEN_M = 10;
export const WELL_WID_M = 1.1;
const WELL_PITCH_U_M = 14.2;
const WELL_PITCH_V_M = 9.2;
const WELL_CLEAR_M = 3;
const WELL_MAX = 80;
const WELL_COLOUR = 0x45413c;

export interface GarageStats {
  /** Quads made (a fan counts one). */
  quads: number;
  /** Arch bays in the ground arcades. */
  arches: number;
  /** Light wells on the roof. */
  wells: number;
}

/**
 * Dress a parking garage: on every wall of 6 m or more a round-arched arcade (dark openings in the lit glass part, cream piers, a band over them), then the open decks (a pale blue-grey slab
 * edge, a cream board rail, a row of dark open bays between pale columns every 5.6 m) up to a pale parapet band, a terracotta tile skirt and cornice round the roof, and rows of dark light wells
 * in the roof deck. `H` is the wall height. The wall itself is the plain cream paint of the look.
 */
export function addGarage(parts: Parts, ring: Ring, H: number): GarageStats {
  const r = ringArea(ring) < 0 ? [...ring].reverse() : ring;
  const edges = edgesOf(r, []).map((e) => ({ ...e, front: true }));
  const paint = part(parts, 'paint');
  const glass = part(parts, 'shopglass');
  const roof = part(parts, 'roof');
  const trim = lin(MED_TRIM);
  const slab = lin(GARAGE_SLAB);
  const board = lin(GARAGE_WALL);
  const rail = shade(board, 0.94);
  const reveal = shade(board, 0.74);
  const bay = lin(GARAGE_BAY);
  const stats: GarageStats = { quads: 0, arches: 0, wells: 0 };
  const nUp = Math.max(1, Math.round((H - GARAGE_GROUND_M) / GARAGE_FLOOR_M));
  const fu = (H - GARAGE_GROUND_M) / nUp;
  for (const e of edges) {
    if (e.len < 6) continue;
    const nrm: V3 = [e.nx, 0, e.nz];
    const pt = (u: number, y: number, o: number): V3 => [e.ax + e.tx * u + e.nx * o, y, e.az + e.tz * u + e.nz * o];
    const strip = (p: typeof paint, u0: number, u1: number, y0: number, y1: number, o: number, col: [number, number, number]): void => {
      quad(p, [pt(u0, y0, o), pt(u1, y0, o), pt(u1, y1, o), pt(u0, y1, o)], nrm, col);
      stats.quads++;
    };
    // the ground arcade: dark round-headed openings between cream piers
    const nb = Math.max(1, Math.floor((e.len - 1.6) / GARAGE_ARCH_M));
    const bw = (e.len - 1.6) / nb;
    const ow = bw * 0.7;
    const spring = Math.max(1.4, GARAGE_GROUND_M - 0.7 - ow / 2);
    for (let k = 0; k < nb; k++) {
      const uc = 0.8 + bw * (k + 0.5);
      strip(glass, uc - ow / 2, uc + ow / 2, 0, spring, 0.06, bay);
      const rim: V3[] = [];
      for (let q = 0; q <= 8; q++) {
        const a = Math.PI * (q / 8);
        rim.push(pt(uc + Math.cos(a) * (ow / 2), spring + Math.sin(a) * (ow / 2), 0.06));
      }
      fan(glass, pt(uc, spring, 0.06), rim, nrm, bay);
      stats.quads++;
      stats.arches++;
      // the pier between the last opening (or the corner) and this one
      const prev = k === 0 ? 0.25 : uc - bw + ow / 2;
      strip(paint, prev, uc - ow / 2, 0, GARAGE_GROUND_M - 0.45, 0.11, trim);
    }
    strip(paint, 0.8 + bw * (nb - 0.5) + ow / 2, e.len - 0.25, 0, GARAGE_GROUND_M - 0.45, 0.11, trim);
    strip(paint, 0, e.len, GARAGE_GROUND_M - 0.45, GARAGE_GROUND_M, 0.15, trim);
    // the open decks above it
    const nc = Math.max(1, Math.round((e.len - 1.6) / GARAGE_COLUMN_M));
    const cw = (e.len - 1.6) / nc;
    for (let i = 0; i < nUp; i++) {
      const y0 = GARAGE_GROUND_M + i * fu;
      const last = i === nUp - 1;
      const y1 = last ? H - 0.45 : y0 + fu;
      strip(paint, 0, e.len, y0, y0 + 0.5, 0.1, slab);
      strip(paint, 0, e.len, y0 + 0.5, y0 + 1.05, 0.08, rail);
      strip(paint, 0, e.len, y0 + 0.76, y0 + 0.8, 0.085, reveal);
      for (let j = 0; j < nc; j++) {
        const c0 = 0.8 + cw * j;
        strip(glass, c0 + 0.3, c0 + cw - 0.3, y0 + 1.05, y1, 0.04, bay);
      }
      for (let j = 0; j <= nc; j++) {
        const cu = 0.8 + cw * j;
        strip(paint, cu - 0.25, cu + 0.25, y0 + 0.5, y1, 0.12, slab);
      }
    }
    // the top slab edge of the highest deck, and the cream parapet above it
    strip(paint, 0, e.len, H - 0.45, H - 0.05, 0.1, slab);
    strip(paint, 0, e.len, H - 0.05, H + 0.8, 0.1, trim);
  }
  // the roof: a terracotta tile skirt and a cream cornice, and the light wells
  tileSkirt(parts, edges, H, lin(MED_TILES[0]));
  cornice(parts, edges, H, trim);
  stats.wells = addLightWells(roof, r, H, stats);
  return stats;
}

/** The dark open slots in a garage roof deck, in the frame of the longest wall; returns how many. */
function addLightWells(roof: ReturnType<typeof part>, r: Ring, H: number, stats: GarageStats): number {
  let best = 0;
  let yaw = 0;
  for (let i = 0; i < r.length; i++) {
    const a = r[i];
    const b = r[(i + 1) % r.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len > best) {
      best = len;
      yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    }
  }
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (const q of r) {
    const u = q[0] * c + q[1] * s;
    const v = -q[0] * s + q[1] * c;
    minU = Math.min(minU, u);
    maxU = Math.max(maxU, u);
    minV = Math.min(minV, v);
    maxV = Math.max(maxV, v);
  }
  const col = lin(WELL_COLOUR);
  const at = (u: number, v: number): [number, number] => [u * c - v * s, u * s + v * c];
  let n = 0;
  for (let v = minV + 6.5; v < maxV - 3 && n < WELL_MAX; v += WELL_PITCH_V_M) {
    for (let u = minU + 5; u + WELL_LEN_M < maxU - 3 && n < WELL_MAX; u += WELL_PITCH_U_M) {
      const hu = WELL_LEN_M / 2 + WELL_CLEAR_M;
      const hv = WELL_WID_M / 2 + WELL_CLEAR_M;
      const cu = u + WELL_LEN_M / 2;
      if (![[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv], [0, -hv], [0, hv], [-hu, 0], [hu, 0]].every(([du, dv]) => inRing(at(cu + du, v + dv), r))) continue;
      const p = (du: number, dv: number): V3 => {
        const [x, z] = at(cu + du, v + dv);
        return [x, H + 0.04, z];
      };
      quad(roof, [p(-WELL_LEN_M / 2, -WELL_WID_M / 2), p(WELL_LEN_M / 2, -WELL_WID_M / 2), p(WELL_LEN_M / 2, WELL_WID_M / 2), p(-WELL_LEN_M / 2, WELL_WID_M / 2)], [0, 1, 0], col);
      stats.quads++;
      n++;
    }
  }
  return n;
}

// ---------------------------------------------------------------- the Guitar Center

/** The entrance tower of the Guitar Center (photo S2/guitar-center/01): this wide and this far above the roof, on the north wall where the shop's fascia sign hangs (s2TenantSigns puts it at world x -557.5, 12.3 m from the block's west end). */
export const TOWER_W_M = 9.6;
export const TOWER_RISE_M = 3.8;
export const TOWER_FROM_WEST_M = 12.3;
/** A pilaster of the stone front: every 9.6 m along it (four panel widths), 0.7 m wide and 0.28 m proud. */
export const PILASTER_EVERY_M = 9.6;
export const PILASTER_W_M = 0.7;
export const PILASTER_PROUD_M = 0.28;

export interface StoneStats {
  pilasters: number;
  tower: boolean;
}

/**
 * The extra stone of the Guitar Center over `addStoneBlock`'s panelled wall, in the north `northM` metres of the block `ring` (wall height `H`, stone colour `wall`): a stone coping on the
 * parapet, a pilaster every 9.6 m with a plinth block and a capital, and the entrance tower on the north wall, rising 3.8 m above the roof with its face flush with the panels (the sign hangs
 * on it) and three steps of plinth at its foot. Boxes and flat quads on the paint part.
 */
export function addStoneTower(parts: Parts, ring: Ring, H: number, northM: number, wall: number): StoneStats {
  const r = ringArea(ring) < 0 ? [...ring].reverse() : ring;
  const p = part(parts, 'paint');
  const col = lin(wall);
  const joint = shade(col, 0.8);
  const ledge = shade(col, 0.93);
  const lighter = shade(col, 1.04);
  const minZ = Math.min(...r.map((q) => q[1]));
  const minX = Math.min(...r.map((q) => q[0]));
  const limit = minZ + northM;
  const stats: StoneStats = { pilasters: 0, tower: false };
  const edges = edgesOf(r, []).filter((e) => e.len >= 8);
  // the north wall: the long edge along the top of the map (outward normal -z), where the shop's sign hangs; the tower stands TOWER_FROM_WEST_M from the block's west end
  const north = edges.filter((e) => Math.abs(e.tz) < 0.2 && e.nz < -0.9 && Math.min(e.az, e.bz) < minZ + 1).sort((a, b) => b.len - a.len)[0];
  let towerU = NaN;
  if (north && north.len > TOWER_W_M + 4) {
    const along = (minX + TOWER_FROM_WEST_M - north.ax) * north.tx;
    towerU = Math.min(north.len - TOWER_W_M / 2 - 0.8, Math.max(TOWER_W_M / 2 + 0.8, along));
  }
  for (const e of edges) {
    // the part of the edge inside the north zone (the same cut as addStoneBlock)
    let u0 = 0;
    let u1 = e.len;
    if (Math.abs(e.tz) < 1e-6) {
      if (e.az > limit) continue;
    } else {
      const uc = (limit - e.az) / e.tz;
      if (e.tz > 0) u1 = Math.min(e.len, uc);
      else u0 = Math.max(0, uc);
    }
    if (u1 - u0 < 3) continue;
    const yaw = Math.atan2(e.bz - e.az, e.bx - e.ax);
    const at = (u: number, o: number): [number, number] => [e.ax + e.tx * u + e.nx * o, e.az + e.tz * u + e.nz * o];
    // a stone coping along the top of the parapet
    const mid = at((u0 + u1) / 2, 0.05);
    addBox(p, mid[0], H + 0.55, mid[1], u1 - u0, 0.3, 0.5, yaw, ledge);
    // pilasters, kept clear of the tower and the sign on it
    for (let u = u0 + PILASTER_EVERY_M / 2; u < u1 - 1; u += PILASTER_EVERY_M) {
      if (e === north && Number.isFinite(towerU) && Math.abs(u - towerU) < TOWER_W_M / 2 + 2.4) continue;
      const q = at(u, PILASTER_PROUD_M / 2);
      addBox(p, q[0], 0.3, q[1], PILASTER_W_M, H - 0.2, PILASTER_PROUD_M, yaw, lighter);
      const base = at(u, 0.2);
      addBox(p, base[0], 0.3, base[1], PILASTER_W_M + 0.5, 0.5, 0.4, yaw, ledge);
      const cap = at(u, 0.2);
      addBox(p, cap[0], H - 0.7, cap[1], PILASTER_W_M + 0.5, 0.4, 0.4, yaw, ledge);
      stats.pilasters++;
    }
    if (e === north && Number.isFinite(towerU)) {
      stats.tower = true;
      const depth = 2.2;
      const c0 = at(towerU, 0.07 - depth / 2);
      // the tower body: from just under the parapet up 3.8 m, its front 7 cm proud of the wall like the panels
      addBox(p, c0[0], H - 0.2, c0[1], TOWER_W_M, TOWER_RISE_M + 0.2 + 0.8, depth, yaw, col);
      const top = at(towerU, 0.07 - depth / 2);
      addBox(p, top[0], H + 0.8 + TOWER_RISE_M, top[1], TOWER_W_M + 0.5, 0.3, depth + 0.5, yaw, ledge);
      // its panel joints above the roof (the lower ones are addStoneBlock's)
      const pt = (u: number, y: number): V3 => [e.ax + e.tx * (towerU + u) + e.nx * 0.075, y, e.az + e.tz * (towerU + u) + e.nz * 0.075];
      const nrm: V3 = [e.nx, 0, e.nz];
      for (let y = Math.ceil(H); y < H + 0.8 + TOWER_RISE_M - 0.1; y += 1) {
        quad(p, [pt(-TOWER_W_M / 2, y), pt(TOWER_W_M / 2, y), pt(TOWER_W_M / 2, y + 0.035), pt(-TOWER_W_M / 2, y + 0.035)], nrm, joint);
      }
      for (let u = -TOWER_W_M / 2 + 2.4; u < TOWER_W_M / 2 - 0.5; u += 2.4) {
        quad(p, [pt(u, H - 0.1), pt(u + 0.035, H - 0.1), pt(u + 0.035, H + 0.8 + TOWER_RISE_M), pt(u, H + 0.8 + TOWER_RISE_M)], nrm, joint);
      }
      // the stepped plinth: three slabs, each narrower and shallower than the one under it (the photo's ledges)
      for (let k = 0; k < 3; k++) {
        const proud = 0.9 - 0.3 * k;
        const w = TOWER_W_M + 1.8 - 0.6 * k;
        const q = at(towerU, proud / 2);
        addBox(p, q[0], 0.3 + 0.55 * k, q[1], w, 0.5, proud, yaw, k % 2 ? lighter : ledge);
      }
    }
  }
  return stats;
}


// ---------------------------------------------------------------- the Element hotel

/** The graphite of the Element's entrance frame and canopy (photo S2/element-las-vegas-airport/09), and the warm wood of its soffit. */
const HOTEL_GRAPHITE = 0x626266;
const HOTEL_CANOPY = 0x46464a;
const HOTEL_WOOD = 0x8a6a45;
export const PORTAL_W_M = 12;
export const PORTAL_PROUD_M = 0.9;
export const CANOPY_OUT_M = 3.2;
export const CANOPY_Y_M = 3.9;

/**
 * The entrance of the Element hotel (photo S2/element-las-vegas-airport/09: a three-storey graphite frame standing out of the white front over a flat canopy with a timber soffit, on two
 * slim columns): on the long south wall (outward +z), centred on it, a 12 m frame 0.9 m proud from the canopy up to 2 m under the roof, and the canopy 3.2 m out at 3.9 m. Boxes and one
 * flat quad. Returns whether a wall was found.
 */
export function addHotelPortal(parts: Parts, ring: Ring, H: number): boolean {
  const r = ringArea(ring) < 0 ? [...ring].reverse() : ring;
  const p = part(parts, 'paint');
  const south = edgesOf(r, []).filter((e) => Math.abs(e.tz) < 0.2 && e.nz > 0.9 && e.len >= 20).sort((a, b) => b.az - a.az || b.len - a.len)[0];
  if (!south) return false;
  const yaw = Math.atan2(south.bz - south.az, south.bx - south.ax);
  const mid = (o: number, u = south.len / 2): [number, number] => [south.ax + south.tx * u + south.nx * o, south.az + south.tz * u + south.nz * o];
  const top = Math.min(H - 2, 15.6);
  const f = mid(PORTAL_PROUD_M / 2);
  addBox(p, f[0], CANOPY_Y_M + 0.3, f[1], PORTAL_W_M, top - CANOPY_Y_M - 0.3, PORTAL_PROUD_M, yaw, lin(HOTEL_GRAPHITE));
  const c = mid(CANOPY_OUT_M / 2);
  addBox(p, c[0], CANOPY_Y_M, c[1], PORTAL_W_M - 0.6, 0.3, CANOPY_OUT_M, yaw, lin(HOTEL_CANOPY));
  const nrm: V3 = [0, -1, 0];
  const pt = (u: number, o: number): V3 => {
    const q = mid(o, south.len / 2 + u);
    return [q[0], CANOPY_Y_M - 0.01, q[1]];
  };
  const w = (PORTAL_W_M - 0.6) / 2;
  quad(p, [pt(-w, 0.05), pt(w, 0.05), pt(w, CANOPY_OUT_M), pt(-w, CANOPY_OUT_M)], nrm, lin(HOTEL_WOOD));
  for (const u of [-w + 0.4, w - 0.4]) {
    const q = mid(CANOPY_OUT_M - 0.4, south.len / 2 + u);
    addBox(p, q[0], 0, q[1], 0.3, CANOPY_Y_M, 0.3, yaw, lin(HOTEL_CANOPY));
  }
  return true;
}
