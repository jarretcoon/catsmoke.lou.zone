// S2-D8: the entrance monuments of Town Square, as a plan (pure data: no THREE, no canvas). Photo: references S2/town-square-las-vegas/13-entrance-monument-sign-dusk: a low cream stucco wall with
// the raised words TOWN SQUARE LAS VEGAS shopping - dining - entertainment, a hedge and a row of golden barrel cacti in front, a lawn in front of that, two Canary palms behind, and at one end a
// stepped bell tower with an arched passage and a dark bronze dome. The map has the two lawns that flank the entrance road (way/1255478527 north of it, way/1255478533 south of it); the monuments stand
// on their west edges and face the Boulevard (east). Positions are the lawns' (map), the rest is by rule (estimates).
import { hash32 } from '../world/buildingGen.ts';
import type { Tree } from './s1TreeSelect.ts';
import type { PlacedSign } from './s2Places.ts';

export interface MonumentArea {
  id: string;
  polys: { o: readonly (readonly [number, number])[] }[];
}

export interface Monument {
  id: string;
  /** The lawn (world metres). */
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** The wall: its east face plane x, its span in z, the thickness and height. */
  wallX: number;
  wallZ0: number;
  wallZ1: number;
  /** The tower: its centre (the wall's outer end) and the side it is on ('N' = low z). */
  tower: { x: number; z: number; side: 'N' | 'S' };
  /** The far end pier, and the palms behind the wall (x, z, height). */
  pier: { x: number; z: number };
  palms: { x: number; z: number; h: number }[];
}

export const MONUMENT_LAWNS: { id: string; side: 'N' | 'S' }[] = [
  { id: 'way/1255478527', side: 'N' },
  { id: 'way/1255478533', side: 'S' },
];
export const WALL_T_M = 0.6;
export const WALL_H_M = 2.9;
export const TOWER_HALF_M = 1.7;

/** The monuments the map's lawns hold (none where the areas lack them: the other district), sorted by id. Deterministic. */
export function monumentsOf(areas: readonly MonumentArea[]): Monument[] {
  const out: Monument[] = [];
  for (const spec of MONUMENT_LAWNS) {
    const a = areas.find((q) => q.id === spec.id);
    if (!a) continue;
    let x0 = Infinity;
    let x1 = -Infinity;
    let z0 = Infinity;
    let z1 = -Infinity;
    for (const p of a.polys) {
      for (const [x, z] of p.o) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z);
      }
    }
    const wallX = x0 + 1.1;
    const towerZ = spec.side === 'N' ? z0 + TOWER_HALF_M + 0.4 : z1 - TOWER_HALF_M - 0.4;
    const farZ = spec.side === 'N' ? z1 - 0.7 : z0 + 0.7;
    const wallZ0 = Math.min(towerZ + (spec.side === 'N' ? TOWER_HALF_M : -TOWER_HALF_M), farZ);
    const wallZ1 = Math.max(towerZ + (spec.side === 'N' ? TOWER_HALF_M : -TOWER_HALF_M), farZ);
    const dir = spec.side === 'N' ? 1 : -1;
    out.push({
      id: a.id,
      x0,
      x1,
      z0,
      z1,
      wallX,
      wallZ0,
      wallZ1,
      tower: { x: wallX - 0.1, z: towerZ, side: spec.side },
      pier: { x: wallX - 0.1, z: farZ },
      palms: [
        { x: wallX - 2.4, z: farZ - dir * 4.5, h: 10.5 },
        { x: wallX - 2.2, z: farZ - dir * 7.5, h: 12 },
      ],
    });
  }
  return out.sort((p, q) => (p.id < q.id ? -1 : 1));
}

/** The two Canary palms behind each wall, as trees in district-local metres (the street-tree planting draws and blocks them). */
export function monumentPalms(ms: readonly Monument[], origin: { x: number; z: number }): (Tree & { canary: true })[] {
  return ms.flatMap((m) => m.palms.map((p) => ({ x: p.x - origin.x, z: p.z - origin.z, palm: true, canary: true as const, h: p.h, seed: hash32(`monument-palm@${Math.round(p.x)},${Math.round(p.z)}`) % 1000 })));
}

/** Where the raised title stands: its cell's bottom is this far above the wall top, on short steel posts (the photo S2/town-square-las-vegas/13 has TOWN SQUARE standing proud of the wall). */
export const TITLE_RISE_M = 0.45;

/**
 * The lettering of a monument as two placed signs (world metres, facing east), both 4:1 cells of the sign atlas, centred on the wall between the tower and the far pier:
 * the title (art `townsquare`, white serif TOWN SQUARE) standing above the wall top, and the wall lettering (art `townsquarewall`, LAS VEGAS and the tagline) on the wall face.
 */
export function monumentSigns(m: Monument): PlacedSign[] {
  const mid = (m.wallZ0 + m.wallZ1) / 2;
  const len = m.wallZ1 - m.wallZ0;
  const wt = Math.min(8.4, Math.max(6, len - 2.6));
  const ww = Math.min(7.6, Math.max(6, len - 4.2));
  return [
    { id: `monument/${m.id}/title`, art: 'townsquare', x: m.wallX + 0.02, y: WALL_H_M + TITLE_RISE_M, z: mid, nx: 1, nz: 0, w: wt, h: wt / 4 },
    { id: `monument/${m.id}/wall`, art: 'townsquarewall', x: m.wallX + 0.02, y: 0.85, z: mid, nx: 1, nz: 0, w: ww, h: ww / 4 },
  ];
}
