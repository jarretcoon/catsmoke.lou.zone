// The open top decks of the car parks: painted stalls, parked cars, two stair towers, lamp posts and the inside of the parapet. They had a gravel roof with
// air plant on it, like an office. Nobody gets up there on foot, so the cars are only to be looked at, and are drawn only for a camera above the deck
// (s2LotCars.ts). Pure but for what it lays into `parts`. Local metres out, world metres in.
import { addGround, centroid, groundLook, inRing, lin, polyArea } from '../world/buildingGen.ts';
import type { Area, Parts, Ring } from '../world/buildingGen.ts';
import { TALL_M, isOpenDeck, ringBlock } from '../world/realBuildings.ts';
import type { Group } from '../world/realBuildings.ts';
import { lotCarsIn } from './s2LotCarSelect.ts';
import type { Keepout, LotCar } from './s2LotCarSelect.ts';

/** The stalls lie this far over the deck, so that they win against it from an aeroplane too. */
const PAINT_UP_M = 0.2;
const PARAPET_M = 1.1;
const LAMP_EVERY_M = 27;

const CONCRETE = lin(0xb9b4a8);
const STAIR = lin(0xcfc9bb);
const DOOR = lin(0x3c4348);
const POST = lin(0x4a4d52);
const HEAD = lin(0xf2ead2);

/** The way of the longest wall: the stairs and lamp posts stand square to it. */
function along(o: Ring): [number, number] {
  let best: [number, number] = [1, 0];
  let most = 0;
  for (let i = 0; i < o.length; i++) {
    const [a, b] = [o[i], o[(i + 1) % o.length]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > most) [most, best] = [l, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]];
  }
  return best;
}

const boxAt = (x: number, z: number, [ux, uz]: [number, number], w: number, d: number): Ring => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([p, q]) => [x + (ux * w * p) / 2 - (uz * d * q) / 2, z + (uz * w * p) / 2 + (ux * d * q) / 2]);

/** The deck of each open car park among `groups`, laid into `parts`; gives the cars on them (`y` set). */
export function garageTops(parts: Parts, groups: readonly Group[], origin: [number, number]): LotCar[] {
  const cars: LotCar[] = [];
  const paint: Parts = new Map();
  for (const g of groups) {
    if (!isOpenDeck(g) || g.top >= TALL_M) continue;
    for (const [n, poly] of g.area.polys.entries()) {
      if (polyArea(poly) < 700) continue;
      const y = g.height;
      const here = (x: number, z: number): boolean => inRing([x, z], poly.o) && !poly.h.some((h) => inRing([x, z], h));
      const way = along(poly.o);
      const lot: Area = { id: `top/${g.area.id}/${n}`, k: 'parking', cls: 'surface', tags: {}, polys: [poly] };
      addGround(paint, lot, origin, groundLook(lot)!, y + PAINT_UP_M);
      // the parapet from inside (the walls' own band faces out)
      for (const ring of [poly.o, ...poly.h]) for (let i = 0; i < ring.length; i++) {
        const [a, b] = [ring[i], ring[(i + 1) % ring.length]];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 1) continue;
        const u: [number, number] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const s = here(mx - u[1] * 0.6, mz + u[0] * 0.6) ? 1 : -1;
        ringBlock(parts, 'paint', boxAt(mx - u[1] * 0.12 * s - origin[0], mz + u[0] * 0.12 * s - origin[1], u, l, 0.2), y, PARAPET_M + 0.02, CONCRETE);
      }
      // a stair tower in the corner that has room for one, and one as far from it as there is
      const [cx, cz] = centroid(poly.o);
      const corners = poly.o.flatMap(([x, z]): [number, number][] => {
        const l = Math.hypot(cx - x, cz - z) || 1;
        const q: [number, number] = [x + ((cx - x) / l) * 5.4, z + ((cz - z) / l) * 5.4];
        return boxAt(q[0], q[1], way, 6.4, 4.4).every(([a, b]) => here(a, b)) ? [q] : [];
      });
      const stairs: [number, number][] = corners.length ? [corners[0]] : [];
      if (stairs.length) {
        const far = corners.reduce((p, q) => (Math.hypot(q[0] - stairs[0][0], q[1] - stairs[0][1]) > Math.hypot(p[0] - stairs[0][0], p[1] - stairs[0][1]) ? q : p));
        if (Math.hypot(far[0] - stairs[0][0], far[1] - stairs[0][1]) > 25) stairs.push(far);
      }
      const towers: Area[] = [];
      for (const [i, [x, z]] of stairs.entries()) {
        const [lx, lz] = [x - origin[0], z - origin[1]];
        ringBlock(parts, 'paint', boxAt(lx, lz, way, 6, 4), y, 3.1, STAIR);
        ringBlock(parts, 'paint', boxAt(lx, lz, way, 6.5, 4.5), y + 3.1, 0.25, CONCRETE);
        const s = Math.sign((cx - x) * -way[1] + (cz - z) * way[0]) || 1;
        ringBlock(parts, 'paint', boxAt(lx - way[1] * 2 * s, lz + way[0] * 2 * s, way, 1.1, 0.12), y + PAINT_UP_M, 2.1, DOOR);
        towers.push({ id: `${lot.id}/stair-${i}`, k: 'building', cls: 'yes', tags: {}, polys: [{ o: boxAt(x, z, way, 6, 4), h: [] }] });
      }
      // lamp posts down the middle of the deck, between the rows
      const lamps: Keepout[] = [];
      const reach = Math.max(...poly.o.map(([x, z]) => Math.abs((x - cx) * way[0] + (z - cz) * way[1])));
      for (let t = -Math.floor(reach / LAMP_EVERY_M); t <= reach / LAMP_EVERY_M; t++) {
        const [x, z] = [cx + way[0] * t * LAMP_EVERY_M, cz + way[1] * t * LAMP_EVERY_M];
        if (!here(x, z) || towers.some((q) => inRing([x, z], q.polys[0].o))) continue;
        const [lx, lz] = [x - origin[0], z - origin[1]];
        ringBlock(parts, 'paint', boxAt(lx, lz, way, 0.6, 0.6), y, 0.8, CONCRETE);
        ringBlock(parts, 'paint', boxAt(lx, lz, way, 0.16, 0.16), y + 0.8, 5, POST);
        ringBlock(parts, 'paint', boxAt(lx, lz, way, 0.4, 2.6), y + 5.8, 0.14, HEAD);
        lamps.push({ x: lx, z: lz, radius: 0.7 });
      }
      const everywhere = { x0: -Infinity, x1: Infinity, z0: -Infinity, z1: Infinity };
      for (const c of lotCarsIn(everywhere, { x: origin[0], z: origin[1] }, [{ areas: [lot, ...towers] }], [], [], lamps, () => true)) cars.push({ ...c, y: y + PAINT_UP_M });
    }
  }
  // (not as ground cover: that is pushed away behind what stands on it, and here behind the deck itself)
  const stalls = paint.get('ground/2/asphalt');
  if (stalls) parts.set('top/asphalt', stalls);
  return cars;
}
