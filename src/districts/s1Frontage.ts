// S1's frontage as data: which OpenStreetMap areas belong to which Boulevard district, and the building and ground geometry they make (buildingGen.ts).
// Pure (no DOM, no three.js beyond earcut), so checks/unit/frontage.test.mjs and the lab read it too.
//
// One owner per building: a building belongs to the district its centroid is in, so a long building is drawn once. Ground cover (parking, grass, golf,
// sand, water) is drawn by every district it touches, because a golf course is bigger than a district; the polygons are identical, so the overlap shows nothing.
// Ground is emitted in painter's order: layer, then biggest first, then id. A `building:part` stands in for the outline it lies in (OSM's own rule).
import { courseAt, courseOf } from '../world/golfCourses.ts';
import { isHandHome } from './handHomes.ts';
import { HERO_IDS } from './heroIds.ts';
import { addBuilding, addGround, addRibbon, centroid, elongation, footprintBoxes, groundLook, hangs, hash32, inRing, lookOf, polyArea, rng } from '../world/buildingGen.ts';
import type { Area, AreaPoly, Box, Look, Parts } from '../world/buildingGen.ts';
import { minHeightOf } from '../world/realBuildings.ts';
import { addHallmark } from '../world/namedGeometry.ts';
import type { Sign } from '../world/namedPlaces.ts';

/** The Boulevard's centre line (FRAMES.md: the Welcome sign stands on it): the street a named place faces. */
export const BOULEVARD_X = -8;

export interface AreaChunk {
  areas: Area[];
  /** `natural=tree` nodes: [x, z, kind (1 palm, 0 other), height m or 0], world metres. */
  trees?: [number, number, number, number][];
  /** `highway=bus_stop` nodes: [x, z, flags] (1 shelter, 2 bench, 4 bin, 8 lit). */
  stops?: [number, number, number][];
  /** `golf=pin` nodes (a flagstick on a green): [x, z]. */
  pins?: [number, number][];
}

export interface CartPath {
  id: number;
  pts: [number, number][];
}

/** The part of a road chunk this file reads. */
interface WaysChunk {
  ways: { id: number; cls: string; tags: Record<string, string>; pts: [number, number][] }[];
}

/**
 * Golf cart paths are mapped as `highway=service, access=private` ways inside the course. Drawn by the road generator they would be 6 m roads
 * (the service-road width), so they are taken out of the road chunks here and drawn as 2.4 m concrete ribbons by `frontageOf`. A way is a cart path when
 * it is private service and its middle lies in a golf course.
 */
export function splitCartPaths<T extends WaysChunk>(roads: T[], areas: AreaChunk[]): { roads: T[]; paths: CartPath[] } {
  const courses: AreaPoly[] = [];
  for (const c of areas) for (const a of c.areas) if (a.k === 'golf' && a.cls === 'golf_course') courses.push(...a.polys);
  const paths: CartPath[] = [];
  const out = roads.map((c) => ({
    ...c,
    ways: c.ways.filter((w) => {
      if (w.cls !== 'service' || w.tags.access !== 'private') return true;
      const mid = w.pts[Math.floor(w.pts.length / 2)];
      if (!courses.some((p) => inRing(mid, p.o) && !p.h.some((h) => inRing(mid, h)))) return true;
      paths.push({ id: w.id, pts: w.pts });
      return false;
    }),
  }));
  paths.sort((a, b) => a.id - b.id);
  return { roads: out, paths };
}

/** What S1 does not build, and who does. Tested on the area's centroid. */
export interface Exclusion {
  name: string;
  why: string;
  test(a: Area, cx: number, cz: number): boolean;
}

export const SOLID = new Set(['building', 'part', 'parking', 'water', 'golf', 'pitch']);
const NAME = (a: Area): string => (a.tags.name ?? '').toLowerCase();

/** Town Square and the free-standing buildings south of it: S2's (src/districts/s2TownSquare.district.ts draws exactly the areas S1 leaves out here). Tested on the centroid. */
export const isTownSquare = (a: Area, cx: number, cz: number): boolean => cx < 5 && cz > 4880 && cz < 5760 && SOLID.has(a.k);

export const S1_EXCLUDE: Exclusion[] = [
  {
    name: 'bali-hai-clubhouse',
    why: 'The golf clubhouse is built by hand (golfClub.ts).',
    test: (a) => a.id === 'way/133903810',
  },
  {
    name: 'strip-resorts',
    why: 'Mandalay Bay, Four Seasons, W, the convention centre and the beach club are Strip resorts: the Phase 2 re-lay of the Strip builds them (plan section 2). The landscaped strip along the Boulevard stays.',
    test: (a, cx, cz) => cx < -45 && cz < 3150 && SOLID.has(a.k),
  },
  {
    name: 'town-square-s2',
    why: 'Town Square and the free-standing buildings south of it (Broken Yolk, Total Wine, Sleep Number) are S2.',
    test: isTownSquare,
  },
  {
    name: 'airport-east-fence-s12',
    why: 'Signature Aviation and its porch, Maverick Helicopters and the hangars on the airport fence are airport.district.ts (S12).',
    test: (a) => a.cls === 'hangar' || a.id === 'way/276437575' || /signature aviation|maverick helicopters/.test(NAME(a)),
  },
  {
    name: 'gas-stations',
    why: 'The roofs of the Shell beside Mandalay Bay, the Chevron at Russell Road and the Arco further south are built with their pumps (gasStations.district.ts).',
    test: (a) => a.id === 'way/457939125' || a.id === 'way/626439201' || a.id === 'way/1417944975',
  },
  {
    name: 'metro-station',
    why: 'The police station south of Mandalay Bay is built by hand (heroMetroStation.district.ts).',
    test: (a) => a.id === 'way/364846560',
  },
];

export interface FrontageTile {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface Frontage {
  parts: Parts;
  /** Local metres, ready for `b.collider`. */
  colliders: { box: Box; top: number; from?: number }[];
  /** Wall and pole signs of the named places, local metres (the kit paints them: buildingKit.signMeshes). */
  signs: Sign[];
  /** The buildings with a name and no hallmark of their own: streetNames.ts hangs it. */
  named: { a: Area; look: Look }[];
  stats: { buildings: number; ground: number; cartPaths: number; excluded: number; superseded: number; byLook: Record<string, number> };
}

const bboxOf = (a: Area): [number, number, number, number] => {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const p of a.polys) for (const q of p.o) {
    x0 = Math.min(x0, q[0]);
    x1 = Math.max(x1, q[0]);
    z0 = Math.min(z0, q[1]);
    z1 = Math.max(z1, q[1]);
  }
  return [x0, z0, x1, z1];
};

/** y of the ground cover: just above the district floor (-0.04), below the road (0); layers separate by polygon offset, not by height. */
export const GROUND_Y = -0.02;
/** A golf cart path: 8 ft of concrete (estimate, from the golf-center photos). */
export const CART_PATH_M = 2.4;

/** Ground cover that is mapped under the road (a garden polygon traced over the median): the road covers it, and the sliver that shows through a gap is a stray line. */
const COVER_KINDS = new Set(['grass', 'scrub', 'dirt', 'sand']);
export const ROAD_COVER_SHARE = 0.75;

/** True when at least ROAD_COVER_SHARE of a grid of points (about 600 over the part of the area inside `tile`, 0.75 to 6 m apart) lie on the road (`onRoad` takes district-local metres, and knows only this district's roads, so the part of a long garden in the next district is not asked about). */
export function mostlyOnRoad(a: Area, o: [number, number], onRoad: (x: number, z: number) => boolean, tile?: FrontageTile): boolean {
  if (!COVER_KINDS.has(a.k)) return false;
  let n = 0;
  let on = 0;
  for (const p of a.polys) {
    let [bx0, bz0, bx1, bz1] = bboxOf({ ...a, polys: [p] });
    if (tile) {
      bx0 = Math.max(bx0, tile.x0);
      bx1 = Math.min(bx1, tile.x1);
      bz0 = Math.max(bz0, tile.z0);
      bz1 = Math.min(bz1, tile.z1);
    }
    if (bx1 <= bx0 || bz1 <= bz0) continue;
    const step = Math.min(6, Math.max(0.75, Math.sqrt(((bx1 - bx0) * (bz1 - bz0)) / 600)));
    for (let x = bx0 + step / 2; x < bx1; x += step) {
      for (let z = bz0 + step / 2; z < bz1; z += step) {
        if (tile && (x < tile.x0 || x >= tile.x1 || z < tile.z0 || z >= tile.z1)) continue;
        if (!inRing([x, z], p.o) || p.h.some((h) => inRing([x, z], h))) continue;
        n++;
        if (onRoad(x - o[0], z - o[1])) on++;
      }
    }
  }
  return n >= 3 && on / n >= ROAD_COVER_SHARE;
}

/** How a district other than the Boulevard's dresses its frontage (S2: the Mediterranean kit). Every hook is optional; S1 passes none. */
export interface FrontageStyle {
  /** Draws only the areas this says yes to (centroid in world metres), on top of `exclude`. */
  include?(a: Area, cx: number, cz: number): boolean;
  /** The look of a building that has no hallmark of its own, from the generic archetype `base`. */
  look?(a: Area, base: Look, rnd: () => number, area: number): Look;
  /** Extra geometry for a building the style dressed: `ring` is the outline in district-local metres. */
  dress?(parts: Parts, ring: [number, number][], look: Look, area: number, rnd: () => number): void;
}

export function frontageOf(tile: FrontageTile, origin: { x: number; z: number }, chunks: AreaChunk[], paths: CartPath[] = [], exclude: Exclusion[] = S1_EXCLUDE, onRoad?: (x: number, z: number) => boolean, style?: FrontageStyle): Frontage {
  const all = new Map<string, Area>();
  for (const c of chunks) for (const a of c.areas) all.set(a.id, a);
  const areas = [...all.values()].sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
  const parts: Parts = new Map();
  const colliders: Frontage['colliders'] = [];
  const signs: Sign[] = [];
  const named: Frontage['named'] = [];
  const stats: Frontage['stats'] = { buildings: 0, ground: 0, cartPaths: 0, excluded: 0, superseded: 0, byLook: {} };
  const o: [number, number] = [origin.x, origin.z];

  // an outline whose area holds a part's centre is replaced by its parts, wherever the district edge is
  const partCentres = areas.filter((a) => a.k === 'part').map((a) => centroid(a.polys[0].o));
  const superseded = (a: Area): boolean => a.k === 'building' && partCentres.some((c) => a.polys.some((p: AreaPoly) => inRing(c, p.o)));

  // the small house by the Diamond Inn Motel's pool is as pink as the motel, and no shop of its own
  const motels = areas.filter((a) => a.k === 'building' && /diamond inn/i.test(a.tags.name ?? '')).map((a) => centroid(a.polys[0].o));
  const atMotel = (a: Area, cx: number, cz: number, area: number): boolean => area < 400 && !a.tags.name && motels.some(([x, z]) => Math.hypot(cx - x, cz - z) < 60);

  const ground: { a: Area; area: number }[] = [];
  for (const a of areas) {
    const [cx, cz] = centroid(a.polys[0].o);
    if (exclude.some((e) => e.test(a, cx, cz))) {
      if (cx >= tile.x0 && cx < tile.x1 && cz >= tile.z0 && cz < tile.z1) stats.excluded++;
      continue;
    }
    if (style?.include && !style.include(a, cx, cz)) continue;
    if (a.k === 'building' || a.k === 'part') {
      if (HERO_IDS.has(a.id) || isHandHome(a.id)) continue; // (a landmark of its own stands there, or one of the houses)
      if (cx < tile.x0 || cx >= tile.x1 || cz < tile.z0 || cz >= tile.z1) continue;
      if (superseded(a)) {
        stats.superseded++;
        continue;
      }
      const rnd = rng(hash32(a.id));
      const area = a.polys.reduce((s, p) => s + polyArea(p), 0);
      const base = { ...lookOf(a, area, elongation(a.polys[0].o), rnd), base: minHeightOf(a.tags) };
      const plain = atMotel(a, cx, cz, area) ? { ...base, name: 'motel-house', facade: 'stucco' as const, wall: 0xd98f8a, lit: 0.2, gear: 0 } : base;
      const look = style?.look && !plain.hallmark ? style.look(a, plain, rnd, area) : plain;
      const posts = addBuilding(parts, a, o, look, rnd);
      if (look.hallmark) {
        const ring = a.polys[0].o.map(([x, z]): [number, number] => [x - o[0], z - o[1]]);
        const hm = addHallmark(look.hallmark, parts, ring, look, BOULEVARD_X - o[0]);
        signs.push(...hm.signs);
        colliders.push(...hm.colliders);
      } else if (style?.dress && look !== plain) {
        style.dress(parts, a.polys[0].o.map(([x, z]): [number, number] => [x - o[0], z - o[1]]), look, area, rnd);
      }
      if (a.tags.name && !look.hallmark && look === plain) named.push({ a, look });
      stats.buildings++;
      stats.byLook[look.name] = (stats.byLook[look.name] ?? 0) + 1;
      if (look.canopy) {
        for (const [px, pz] of posts) colliders.push({ box: [px - 0.3, px + 0.3, pz - 0.3, pz + 0.3], top: look.height - 0.7 });
      } else {
        for (const [px, pz] of posts) colliders.push({ box: [px - 0.3, px + 0.3, pz - 0.3, pz + 0.3], top: 3 });
        for (const p of a.polys) {
          const local: AreaPoly = { o: p.o.map(([x, z]) => [x - o[0], z - o[1]]), h: p.h.map((h) => h.map(([x, z]) => [x - o[0], z - o[1]])) };
          for (const box of footprintBoxes(local)) colliders.push({ box, top: look.height + 0.8, from: hangs(look) });
        }
      }
      continue;
    }
    const g = groundLook(a);
    if (!g || courseOf(a) || HERO_IDS.has(a.id)) continue; // (golf.district.ts lays the course by the Welcome sign; a landmark lays its own site)
    const [bx0, bz0, bx1, bz1] = bboxOf(a);
    if (bx1 < tile.x0 || bx0 > tile.x1 || bz1 < tile.z0 || bz0 > tile.z1) continue;
    if (onRoad && mostlyOnRoad(a, o, onRoad, tile)) continue;
    ground.push({ a, area: a.polys.reduce((s, p) => s + polyArea(p), 0) });
  }
  ground.sort((p, q) => groundLook(p.a)!.layer - groundLook(q.a)!.layer || q.area - p.area || (p.a.id < q.a.id ? -1 : 1));
  for (const { a } of ground) {
    addGround(parts, a, o, groundLook(a)!, GROUND_Y);
    stats.ground++;
  }
  // cart paths lie on the fairways (layer 2) and under the greens and bunkers (layer 3)
  for (const p of paths) {
    if (courseAt(...p.pts[Math.floor(p.pts.length / 2)])) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of p.pts) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
    if (x1 < tile.x0 || x0 > tile.x1 || z1 < tile.z0 || z0 > tile.z1) continue;
    addRibbon(parts, 'ground/2', p.pts, o, CART_PATH_M / 2, GROUND_Y, 0xb9b4a8);
    stats.cartPaths++;
  }
  return { parts, colliders, signs, named, stats };
}
