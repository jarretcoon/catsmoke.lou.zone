// What the checks of a casino off the Boulevard share (ellis.test.mjs, tuscany.test.mjs, silversevens.test.mjs): its outlines on the map, the streets round it,
// the hero and its inside built without a browser, and where a cat can walk with the rooms there and without them.
import fs from 'node:fs';
import { splitSolid } from '../../../src/gameplay/carve.ts';
import { solidsOf } from './districts-headless.mjs';
import { eastRoadsIn, pavement, roadsIn } from './paved.mjs';
import { reach } from './reach.mjs';

const dir = 'data/osm/areas';
let areas = null;
/** The outline the map gives a building. */
export function mapped(id) {
  areas ??= new Map(['south', 'strip'].flatMap((d) => fs.readdirSync(`${dir}/${d}`).filter((f) => /^e.*json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(`${dir}/${d}/${f}`, 'utf8')).areas ?? [])).map((a) => [a.id, a]));
  return areas.get(id)?.polys[0].o;
}
/** The corners of an outline that the map does not have. */
export const offMap = (ring, id) => ring.filter(([x, z]) => !mapped(id)?.some(([a, c]) => Math.hypot(a - x, c - z) < 0.1));

export const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
};

/** Is there asphalt within `r` metres of a place? */
export function streets(x0, x1, z0, z1) {
  const at = pavement([...roadsIn(x0, x1, z0, z1), ...eastRoadsIn(x0, x1, z0, z1)]);
  return (x, z, r) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => at(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length);
}

/** A casino and its inside, built, and the ground a cat reaches from `start` in `box` [x0, x1, z0, z1]. `more`: solids to put in the way. */
export async function casino({ hero, room, row, box }) {
  const built = await solidsOf([hero, room], '?district=strip&map=real', ['shopCatalogs.ts']);
  const [h, r] = [...built.builders.values()];
  const shut = h.colliders;
  const open = [...h.colliders.flatMap((c) => splitSolid(c, row.rooms)?.out ?? [c]), ...r.colliders];
  return {
    hero: h,
    room: r,
    catalogs: built.game.CATALOGS,
    /** With the rooms not there yet, and with them. */
    before: (start) => reach(shut, ...start, box),
    after: (start, more = []) => reach([...open, ...more], ...start, box),
  };
}

/** What nobody can get to, or that has nothing to give: a line each. `up`: things on a floor above, which the flat walk does not know. */
export function dead(place, now, up = () => false) {
  const out = [];
  for (const s of [...place.room.shopSpots, ...place.hero.shopSpots]) {
    if (!(place.catalogs[s.catalog]?.items.length > 1)) out.push(`${s.label} has no menu`);
    if (!up(s.position.y) && now.from(s.position.x, s.position.z) > 0.6) out.push(`${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  }
  // (a table's spot is its middle)
  for (const s of place.room.gamblingSpots) if (now.from(s.position.x, s.position.z) > 1.8) out.push(`${s.label} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  for (const s of [...place.room.seats, ...place.hero.seats]) if (!up(s.y) && now.from(s.x, s.z) > 1.3) out.push(`a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  return out;
}

/** Boxes across a doorway, `n` metres in from it. */
export function doorstep(d, n = 0.2) {
  const [ox, oz] = d.out;
  return Array.from({ length: 24 }, (_, i) => {
    const s = -d.half - 0.4 + (i * (2 * d.half + 0.8)) / 23;
    const [x, z] = [d.x - oz * s - ox * n, d.z + ox * s - oz * n];
    return { minX: x - 0.2, maxX: x + 0.2, minZ: z - 0.2, maxZ: z + 0.2, minY: 0, topY: 3 };
  });
}

/** A lot's edge, a point a metre: where it lies on a street. */
export function lotOnStreet(lot, street) {
  const o = lot.polys[0].o;
  const out = [];
  for (const [i, [x, z]] of o.entries()) for (let [k, [a, c]] = [0, o[(i + 1) % o.length]]; k <= 1; k += 1 / Math.hypot(a - x, c - z)) if (street(x + (a - x) * k, z + (c - z) * k, 0.5)) out.push(`${lot.id} at ${(x + (a - x) * k).toFixed(1)}, ${(z + (c - z) * k).toFixed(1)}`);
  return out;
}
