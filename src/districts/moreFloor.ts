// The rest of a casino floor on the true-size map. Eight of the old map's casinos and downtown's were small (it had no space for more): here the building behind
// that room is really there and empty, so the floor goes on in a second, far bigger hall: slot islands wall to wall, a pit of tables, a cage, a sports
// book, a bar and a high-limit corner. The two rooms are joined by a wide opening. Everything in it is built by the same code as every other floor
// (world/casinos.ts), so each machine and table can be played.
import * as THREE from 'three';
import type { WorldBuilder } from '../world/builder';
import { buildCasinoFloor } from '../world/casinos';
import type { CasinoSpec, CasinoTable } from '../world/casinos';
import { mat, mesh, neonSign } from '../world/props';

type Side = 'north' | 'south' | 'east' | 'west';
/** The opening in the first room's wall: which wall, where its middle is, how wide. */
export interface WayOn { side: Side; at: number; width: number }

export interface MoreFloor extends Pick<CasinoSpec, 'id' | 'casinoName' | 'carpet' | 'carpetMap' | 'wall' | 'ceiling' | 'ceilingGlow' | 'light' | 'slots' | 'slotLabel' | 'felt' | 'interior'> {
  /** The hall, between the middles of its walls (old map numbers). */
  rect: readonly [x0: number, x1: number, z0: number, z1: number];
  height: number;
  /** The opening, as the first room has it. */
  way: WayOn;
  /** The middle of the pit, and its games, from one end to the other: the first half faces one aisle, the second half the other. */
  pit: { x: number; z: number; along: 'x' | 'z'; games: ReadonlyArray<CasinoTable['game']> };
  /** Over the opening, on the first room's side. */
  sign: { text: string; sub?: string; bg: string; fg: string };
  /** How high it hangs, where the first room's ceiling is low. */
  signY?: number;
}

const ACROSS: Record<Side, Side> = { north: 'south', south: 'north', east: 'west', west: 'east' };
const WORDS: Record<CasinoTable['game'], string> = { blackjack: 'Blackjack', roulette: 'Roulette', craps: 'Craps' } as Record<CasinoTable['game'], string>;
/** From one table of the pit to the next, and from its middle line to each row. */
const PITCH = 6.6;
const ROW = 2.9;

/** The tables of the pit: two rows back to back, the dealers between them. */
function pitTables(name: string, pit: MoreFloor['pit']): CasinoTable[] {
  const half = Math.ceil(pit.games.length / 2);
  const count = new Map<string, number>();
  return pit.games.map((game, i) => {
    const back = i >= half;
    const inRow = back ? pit.games.length - half : half;
    const along = ((back ? i - half : i) - (inRow - 1) / 2) * PITCH;
    const off = back ? -ROW : ROW;
    const n = (count.get(game) ?? 0) + 1;
    count.set(game, n);
    const label = `${name} ${WORDS[game]}, main pit ${n}`;
    // (a table's players sit on its +z side as it is drawn)
    return pit.along === 'x' ? { game, x: pit.x + along, z: pit.z + off, rot: back ? Math.PI : 0, label } : { game, x: pit.x + off, z: pit.z + along, rot: back ? -Math.PI / 2 : Math.PI / 2, label };
  });
}

export function moreFloor(b: WorldBuilder, m: MoreFloor): void {
  const [x0, x1, z0, z1] = m.rect;
  const [w, d] = [x1 - x0, z1 - z0];
  const side = ACROSS[m.way.side];
  const lane = 3.4;
  const loop: Array<[number, number]> = [[x0 + lane, z0 + lane], [x1 - lane, z0 + lane], [x1 - lane, z1 - lane], [x0 + lane, z1 - lane]];
  const upright = side === 'east' || side === 'west';
  const inward = side === 'east' || side === 'south' ? -1 : 1;
  // a clear walk from the opening to the pit
  const reach = Math.min(upright ? w : d, 40) / 2 - 3;
  const wall = side === 'east' ? x1 : side === 'west' ? x0 : side === 'north' ? z0 : z1;
  const [a, c] = [Math.min(wall, wall + inward * reach), Math.max(wall, wall + inward * reach)];
  const half = m.way.width / 2 - 0.4;
  const walk: [number, number, number, number] = upright ? [a, c, m.way.at - half, m.way.at + half] : [m.way.at - half, m.way.at + half, a, c];
  buildCasinoFloor(b, {
    id: m.id, casinoName: m.casinoName, minX: x0, maxX: x1, minZ: z0, maxZ: z1, height: m.height,
    entrance: { side, at: m.way.at, width: m.way.width, inner: true },
    indoors: true, bare: ['north', 'south', 'west', 'east'],
    carpet: m.carpet, carpetMap: m.carpetMap && { map: m.carpetMap.map.clone(), metres: m.carpetMap.metres }, // (its own repeat: the first room lays the same picture)
    wall: m.wall, ceiling: m.ceiling, ceilingGlow: m.ceilingGlow, light: m.light, felt: m.felt,
    slots: m.slots, slotLabel: m.slotLabel,
    tables: pitTables(m.casinoName, m.pit),
    pickups: [],
    tourists: [{ pts: loop, prop: 'yard-drink' }, { pts: [...loop].reverse(), prop: 'bag' }],
    interior: { groups: true, ...m.interior, paths: [walk, ...(m.interior?.paths ?? [])] },
  });
  // between the two walls: the floor under the opening, its jambs and head in the trim's metal, and the sign on the first room's side
  const trim = mat(m.interior?.trim ?? 0xd4a640, 0.3, 0.8);
  const stone = mat(new THREE.Color(m.wall).lerp(new THREE.Color(0xffffff), 0.35).getHex(), 0.35, 0.1);
  const put = (along: number, y: number, long: number, high: number, deep: number, what: THREE.Material, solid = false): void => {
    const mid = wall - inward * 0.6;
    if (upright) b.box(mid, y, along, deep, high, long, what, solid);
    else b.box(along, y, mid, long, high, deep, what, solid);
  };
  put(m.way.at, 0.01, m.way.width, 0.04, 2.5, stone);
  put(m.way.at, 4.08, m.way.width, 0.14, 2.5, trim);
  for (const s of [-1, 1]) put(m.way.at + s * (m.way.width / 2 - 0.07), 0, 0.14, 4.1, 2.5, trim, true);
  const long = Math.min(m.way.width, 4.6);
  const name = neonSign(m.sign.text, m.sign.bg, m.sign.fg, long, long * 0.19, m.sign.sub, 0.1);
  const out = wall - inward * 1.92;
  name.position.set(upright ? out : m.way.at, m.signY ?? 4.85, upright ? m.way.at : out);
  name.rotation.y = side === 'west' ? -Math.PI / 2 : side === 'east' ? Math.PI / 2 : side === 'north' ? Math.PI : 0;
  b.add(name);
  // and the way back, seen from the hall
  const back = mesh(new THREE.BoxGeometry(upright ? 0.12 : m.way.width + 0.5, 0.3, upright ? m.way.width + 0.5 : 0.12), trim, upright ? wall + inward * 0.68 : m.way.at, 4.3, upright ? m.way.at : wall + inward * 0.68);
  b.add(back);
}
