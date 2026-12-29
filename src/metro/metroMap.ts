// The valley on the radar and the phone's map: each square's streets, lots, grass, water and buildings, drawn while the square is at hand (metro.ts puts them into
// realMap/mapDrawing.ts's list and takes them out again), and what its streets are called.
import type { Chunk } from '../world/roadGen.ts';
import type { ValleySquare } from '../realMap/mapDrawing.ts';
import { CELL_M, areasOf, homesOf } from './cells.ts';
import type { CellFile } from './cells.ts';

const WIDTH: Record<string, number> = { motorway: 14, trunk: 14, primary: 11, secondary: 9, tertiary: 8, residential: 7, living_street: 7, unclassified: 7 };
const flat = (ring: readonly (readonly [number, number])[]): number[] => ring.flatMap(([x, z]) => [Math.round(x), Math.round(z)]);
/** What people call it: a street without its side of town, a freeway by its number (scripts/real-map-draw.mjs does the same). */
export function called(cls: string, tags: Record<string, string>): string | undefined {
  if (/^motorway/.test(cls)) return tags.ref ? tags.ref.split(';')[0].trim().replace(' ', '-') : tags.name;
  return tags.name?.replace(/^(North|South|East|West) (?=.+ )/, '');
}

export function squareOf(file: CellFile, streets: Chunk): ValleySquare {
  const [x0, z0] = [file.cell[0] * CELL_M, file.cell[1] * CELL_M];
  const names = new Map<string, number>();
  const roads = streets.ways.flatMap((w): ValleySquare['roads'] => {
    const width = w.k === 'road' ? WIDTH[w.cls.replace(/_link$/, '')] : 0;
    if (!width) return [];
    const wide = Number(w.tags.lanes) ? Math.min(28, Math.round(3.6 * Number(w.tags.lanes))) : width;
    const name = called(w.cls, w.tags);
    if (!name) return [[wide, flat(w.pts)]];
    if (!names.has(name)) names.set(name, names.size);
    return [[wide, flat(w.pts), names.get(name)!]];
  });
  const areas = areasOf(file);
  const rings = (...kinds: string[]): number[][] => areas.filter((a) => kinds.includes(a.k)).flatMap((a) => a.polys.map((p) => flat(p.o)));
  // (a house is a dot on a map: its four corners)
  const homes = homesOf(file).map((h) => {
    const a = (h.deg * Math.PI) / 180;
    const [c, s, w, d] = [Math.cos(a), Math.sin(a), h.wide / 2, h.deep / 2];
    return [[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([x, z]) => [Math.round(h.x + x * c - z * s), Math.round(h.z + x * s + z * c)]);
  });
  return { box: { minX: x0, maxX: x0 + CELL_M, minZ: z0, maxZ: z0 + CELL_M }, roads, streets: [...names.keys()], water: rings('water'), green: rings('grass', 'golf', 'pitch'), lots: rings('parking'), buildings: [...rings('building'), ...homes] };
}
