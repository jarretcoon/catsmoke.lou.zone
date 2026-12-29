// Hangs the names on a tile's ordinary buildings (world/nameSigns.ts): the boxes behind the boards and the motels' poles go into the tile's `gear`
// part, every name into one mesh.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { addBox, cleanRing, inRing, lin, part } from '../world/buildingGen.ts';
import type { Area, Look, Parts, Ring } from '../world/buildingGen.ts';
import { addRail } from '../world/buildingTrim.ts';
import { STREET_SHOPS } from '../world/realShops.ts';
import { sideCatalog } from '../world/sideShopCatalogs.ts';
import { nameSigns } from '../world/nameSigns.ts';
import type { NameSign, Surroundings } from '../world/nameSigns.ts';
import type { Lanes } from './laneClear.ts';

export interface Named {
  a: Area;
  look: Look;
}

type Box = { x0: number; x1: number; z0: number; z1: number };

/** The shops on the Boulevard that have a door already. */
const HAS_DOOR = new Set(STREET_SHOPS.filter((s) => s.catalog).map((s) => s.id));

/** How far from the tile a building can still stand in front of one of its signs. */
const REACH_M = 75;

/** What a tile's signs need to know of the street: `all` is every outline the map holds, `road` is in world metres. */
export function surroundings(all: readonly Area[], box: Box, [ox, oz]: readonly [number, number], road: Pick<Lanes, 'blocks' | 'paved'>, busy: Surroundings['busy']): Surroundings {
  const near: { id: string; x0: number; x1: number; z0: number; z1: number; o: Ring }[] = [];
  for (const a of all) {
    if (a.k !== 'building' && a.k !== 'part') continue;
    for (const p of a.polys) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of p.o) {
        x0 = Math.min(x0, x), x1 = Math.max(x1, x), z0 = Math.min(z0, z), z1 = Math.max(z1, z);
      }
      if (x1 > box.x0 - REACH_M && x0 < box.x1 + REACH_M && z1 > box.z0 - REACH_M && z0 < box.z1 + REACH_M) near.push({ id: a.id, x0, x1, z0, z1, o: p.o });
    }
  }
  return {
    lane: (x, z, r) => road.blocks(x + ox, z + oz, r),
    paved: (x, z, r) => road.paved(x + ox, z + oz, r),
    built: (lx, lz, self) => {
      const x = lx + ox, z = lz + oz;
      return near.some((q) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && q.id !== self && inRing([x, z], q.o));
    },
    busy,
  };
}

/** The signs of a tile's buildings, their boxes and poles already in `parts`. A pole's foot is solid. */
export function* hangNames(b: DistrictBuilder, parts: Parts, list: readonly Named[], [ox, oz]: readonly [number, number], near: Surroundings): Generator<string, NameSign[], void> {
  const out: NameSign[] = [];
  let n = 0;
  for (const { a, look } of list) {
    if (++n % 10 === 0) yield 'names';
    const o = cleanRing(a.polys[0].o.map((p): [number, number] => [p[0] - ox, p[1] - oz]));
    for (const s of nameSigns(a, look, o, near, !HAS_DOOR.has(a.id))) {
      out.push(s);
      if (s.kind === 'door') {
        const position = b.toWorld(s.x + s.nx * 1.1, 0, s.z + s.nz * 1.1);
        if (s.sells === 'bar') b.shopSpots.push({ kind: 'bar', position, radius: 2.4, label: s.shop!, hint: 'a stool and a cold drink' });
        else {
          const { id, hint } = sideCatalog(s.sells!, s.shop!);
          b.shopSpots.push({ kind: 'store', position, radius: 2.4, label: s.shop!, hint, catalog: id });
        }
      }
      if (!s.deep) continue; // letters, a door, or a blade that hangs from the wall
      const frame = lin(parseInt(s.bg, 16)).map((v) => v * (s.kind === 'letters' ? 0.9 : 0.55)) as [number, number, number];
      if (s.kind === 'pole') {
        const steel = lin(0xd9d2c2);
        const yaw = Math.atan2(s.nx, s.nz);
        const [rx, rz] = [s.nz, -s.nx];
        // two legs under the letter column, and the box behind the column
        for (const u of [-0.12, 0.36]) addBox(part(parts, 'gear'), s.x + rx * u * s.w, 0, s.z + rz * u * s.w, 0.2, s.y + s.h * 0.5, 0.2, yaw, steel);
        b.collider(s.x + rx * 0.12 * s.w - 0.9, s.x + rx * 0.12 * s.w + 0.9, s.z + rz * 0.12 * s.w - 0.9, s.z + rz * 0.12 * s.w + 0.9, 0, 3, true);
        continue;
      }
      const back = s.deep + 0.02;
      const [cx, cz] = [s.x - s.nx * back, s.z - s.nz * back];
      const u = s.w / 2 + 0.06;
      addRail(parts, [cx + s.nz * u, cz - s.nx * u], [cx - s.nz * u, cz + s.nx * u], s.y - 0.06, s.y + s.h + 0.06, s.deep, frame, Math.max(-0.3, s.deep - 0.8), true);
    }
  }
  return out;
}

/** Night brightness of the names. */
export const NAMES_GLOW = 0.72;
