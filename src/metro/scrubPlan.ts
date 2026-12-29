// What grows on the bare ground of the valley: where nobody has built, paved or watered there are bursage, creosote and dry grass, thick in some places and thin in others, and stones
// between them. Where each stands, and what counts as bare. Arithmetic only: metroScrub.ts draws them.
import { groundLook, hash32, ringsAt } from '../world/buildingGen.ts';
import type { Area, Ring } from '../world/buildingGen.ts';
import { CELL_M } from './cells.ts';
import type { Home } from './cells.ts';
import { BASE_SIDES, fromHouse, houseLook } from './houseKit.ts';

/** Kinds: gray bursage, green creosote, dry bunch grass, a stone. */
export const [BURSAGE, CREOSOTE, GRASS, STONE] = [0, 1, 2, 3];
/** x, z (world metres), size (m from its middle), kind, the way it is turned, and how light it is: six numbers each. */
export const NUMBERS = 6;
/** One place for a plant in every square of so many metres. */
export const STEP_M = 4.4;
/** They keep this far from a wall, a lot or a lawn, and from the walk beside a street. */
const [OFF_LOT, OFF_STREET] = [1.6, 3.6];
/** Nothing stands this near a file's own edge: what the next file has there it does not know. */
const OFF_EDGE = 5;

export interface Box { x0: number; x1: number; z0: number; z1: number }
export interface Bare {
  /** Whether a plant that reaches `r` metres could stand here. */
  (x: number, z: number, r: number): boolean;
}

/** A house's lot, from the street's walk to its back wall. */
export function lotOf(h: Home): Ring {
  const l = houseLook(h);
  const side = BASE_SIDES.half + l.ex;
  const [w, e, n, s] = [-side - l.left, side + l.right, BASE_SIDES.door - l.ez - l.front, BASE_SIDES.back + l.ez + l.back];
  return [[w, n], [e, n], [e, s], [w, s]].map(([x, z]) => fromHouse(h, x, z) as [number, number]);
}

/** Desert the map has a name for is desert all the same. */
const desert = (a: Area): boolean => ['sand', 'scrub', 'dirt'].includes(a.k) && a.cls !== 'bunker';
export function bareOf(areas: readonly Area[], homes: readonly Home[], street: (x: number, z: number, reach: number) => boolean, kept: (x: number, z: number) => boolean): Bare {
  const taken = ringsAt([
    ...areas.filter((a) => !desert(a) && (a.k === 'building' || a.k === 'part' || a.k === 'water' || groundLook(a))).flatMap((a) => a.polys.map((p) => p.o)),
    ...homes.map(lotOf),
  ]);
  const inside = (v: number): boolean => { const d = ((v % CELL_M) + CELL_M) % CELL_M; return d > OFF_EDGE && d < CELL_M - OFF_EDGE; };
  return (x, z, r) => {
    if (!inside(x) || !inside(z) || kept(x, z) || taken(x, z)) return false;
    const m = r + OFF_LOT;
    for (const [dx, dz] of [[m, 0], [-m, 0], [0, m], [0, -m]]) if (taken(x + dx, z + dz)) return false;
    return !street(x, z, r + OFF_STREET);
  };
}

/** The plants of a box, in rows from north to south. */
export function* scrubIn(box: Box, bare: Bare): Generator<string, number[], void> {
  const out: number[] = [];
  const [i0, i1, j0, j1] = [Math.ceil(box.x0 / STEP_M), Math.ceil(box.x1 / STEP_M), Math.ceil(box.z0 / STEP_M), Math.ceil(box.z1 / STEP_M)];
  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      const seed = hash32(`scrub/${i}/${j}`);
      const u = (k: number): number => ((seed >>> k) % 1009) / 1009;
      // (thickets forty yards across, and open places between them)
      const thick = hash32(`thick/${Math.floor((i + (j % 3)) / 8)}/${Math.floor((j + (i % 2)) / 8)}`) % 100;
      if (u(0) > (thick < 22 ? 0.12 : thick < 70 ? 0.42 : 0.78)) continue;
      const [x, z] = [(i + 0.08 + u(5) * 0.84) * STEP_M, (j + 0.08 + u(9) * 0.84) * STEP_M];
      if (x < box.x0 || x >= box.x1 || z < box.z0 || z >= box.z1) continue;
      const roll = u(13);
      const kind = roll < 0.4 ? BURSAGE : roll < 0.68 ? CREOSOTE : roll < 0.88 ? GRASS : STONE;
      const r = kind === CREOSOTE ? 0.55 + u(3) * 0.6 : kind === BURSAGE ? 0.3 + u(3) * 0.35 : kind === GRASS ? 0.25 + u(3) * 0.25 : 0.1 + u(3) ** 3 * 0.32;
      if (bare(x, z, r)) out.push(x, z, r, kind, u(7) * Math.PI * 2, 0.8 + u(11) * 0.4);
    }
    if ((j - j0) % 12 === 11) yield 'scrub';
  }
  return out;
}
