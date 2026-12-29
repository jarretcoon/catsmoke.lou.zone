// Trees for the valley's parks, golf courses, schools and car parks: the map has hardly any out there, so they stand where such places have them, along the edges and in loose
// clumps on the grass. Arithmetic only.
import { hash32, polyArea, ringsAt } from '../world/buildingGen.ts';
import type { Area } from '../world/buildingGen.ts';

export interface Green { x: number; z: number; palm: boolean; h: number; seed: number }
/** How far apart they stand, by what they stand on, and how many of the places are taken. */
const SPACED: Record<string, readonly [number, number, number]> = { park: [17, 0.55, 0.1], golf: [30, 0.5, 0.25], grass: [15, 0.5, 0.2], school: [26, 0.3, 0.05], cemetery: [20, 0.5, 0.1] };
/** At most this many to a place: a golf course is seen across, not counted. */
const MOST = 420;

export function greens(areas: readonly Area[], free: (x: number, z: number) => boolean): Green[] {
  const out: Green[] = [];
  const played = (a: Area): boolean => a.k === 'golf' && a.cls !== 'golf_course' && a.cls !== 'rough'; // (fairways, greens, tees, bunkers and ponds)
  const bare = ringsAt(areas.filter((a) => a.k === 'pitch' || a.k === 'parking' || a.k === 'water' || played(a)).flatMap((a) => a.polys.map((p) => p.o)));
  for (const a of areas) {
    const kind = played(a) ? undefined : SPACED[a.cls] ?? SPACED[a.k];
    if (!kind) continue;
    const [step, share, palms] = kind;
    let n = 0;
    for (const p of a.polys) {
      if (polyArea(p) < 60) continue;
      const inside = ringsAt([p.o]);
      const xs = p.o.map((q) => q[0]);
      const zs = p.o.map((q) => q[1]);
      for (let i = Math.floor(Math.min(...xs) / step); i <= Math.max(...xs) / step; i++) for (let j = Math.floor(Math.min(...zs) / step); j <= Math.max(...zs) / step; j++) {
        const seed = hash32(`green/${i}/${j}`);
        const u = (k: number): number => ((seed >>> k) % 997) / 997;
        // (clumps: whole patches of the grass are left open)
        if (u(3) > share * (hash32(`clump/${Math.floor(i / 4)}/${Math.floor(j / 4)}`) % 100 < 65 ? 1.3 : 0.25)) continue;
        const [x, z] = [(i + 0.15 + u(7) * 0.7) * step, (j + 0.15 + u(11) * 0.7) * step];
        if (!inside(x, z) || bare(x, z) || !free(x, z) || ++n > MOST) continue;
        const palm = u(13) < palms;
        out.push({ x, z, palm, h: palm ? 8 + u(5) * 5 : 5 + u(5) * 4, seed: seed % 1000 });
      }
    }
  }
  return out;
}
