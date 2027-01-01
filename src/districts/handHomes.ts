// The houses of the blocks round the Strip, the airport and downtown (scripts/hand-homes.mjs): each where it stands, as big as it is and turned to its street, with the lot it has. They
// are drawn with the valley's houses (handHomes.district.ts), so what draws the other mapped buildings there leaves these out.
import FILE from '../../data/street/hand-homes.json' with { type: 'json' };
import { homesOf } from '../metro/cells.ts';
import type { CellFile, Home } from '../metro/cells.ts';
import { inTheWay } from '../metro/houseSolids.ts';

const ids = new Set<string>();
let id = 0;
for (const step of FILE.ids) {
  id += step;
  ids.add(id < 0 ? `lost/home-${-1 - id}` : `way/${id}`); // (under nought: lostGround.ts has them)
}

/** Whether a mapped building is one of these houses. */
export const isHandHome = (way: string): boolean => ids.has(way);
let homes: Home[] | null = null;
export const handHomes = (): readonly Home[] => (homes ??= homesOf(FILE as unknown as CellFile));

/** The houses by squares of this many metres: no lot reaches further than one from its house. */
const SQUARE = 50;
let squares: Map<string, Home[]> | null = null;
/** Whether a bush that reaches `r` from (x, z) would stand in one of these houses, its walls or its driveway. */
export function atHandHome(x: number, z: number, r: number): boolean {
  if (!squares) {
    squares = new Map();
    for (const h of handHomes()) {
      const k = `${Math.floor(h.x / SQUARE)} ${Math.floor(h.z / SQUARE)}`;
      const l = squares.get(k);
      if (l) l.push(h);
      else squares.set(k, [h]);
    }
  }
  const [i, j] = [Math.floor(x / SQUARE), Math.floor(z / SQUARE)];
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const h of squares.get(`${a} ${b}`) ?? []) if (inTheWay(h, x, z, r)) return true;
  return false;
}
