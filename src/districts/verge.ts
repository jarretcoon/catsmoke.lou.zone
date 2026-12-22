// Where a post may stand by a road. One that has no legal spot where the rules put it is moved, not dropped: a street keeps its light.
import type { District } from '../world/roadGen.ts';

export type At = (x: number, z: number) => boolean;

const AROUND = Array.from({ length: 16 }, (_, k) => [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)] as const);

/** The nearest spot within `reach` of (x, z) that `clear` takes: a walk or a median (`raised`) if one is hardly further, else open ground. */
export function nearestSpot(x: number, z: number, clear: At, raised: At = () => false, reach = 8): [number, number] | null {
  if (clear(x, z)) return [x, z];
  let open: [number, number] | null = null;
  let openAt = Infinity;
  for (let r = 0.5; r <= reach && r <= openAt + 2; r += 0.5) {
    for (const [cx, cz] of AROUND) {
      const [px, pz] = [x + cx * r, z + cz * r];
      if (!clear(px, pz)) continue;
      if (raised(px, pz)) return [px, pz];
      if (!open) [open, openAt] = [[px, pz], r];
    }
  }
  return open;
}

/** The district with each lamp post that `clear` (district-local) refuses moved to the nearest spot it takes, pole, lamp and collider together.
 *  One with nowhere to go is left out. */
export function movePosts(d: District, origin: { x: number; z: number }, clear: At, raised: At): District {
  const moved = new Map<string, [number, number]>();
  const gone = new Set<string>();
  for (const e of d.entities) {
    const at = e.at as [number, number, number] | undefined;
    if (!at || e.kind !== 'pole') continue;
    const [x, z] = [at[0] - origin.x, at[2] - origin.z];
    const spot = nearestSpot(x, z, clear, raised);
    if (!spot) gone.add(e.id as string);
    else if (spot[0] !== x || spot[1] !== z) moved.set(e.id as string, [spot[0] - x, spot[1] - z]);
  }
  if (!gone.size && !moved.size) return d;
  const by = (p: number[], [dx, dz]: [number, number]) => [p[0] + dx, p[1], p[2] + dz];
  return {
    ...d,
    entities: d.entities.filter((e) => !gone.has(e.id as string)).map((e) => {
      const m = moved.get(e.id as string);
      return m ? { ...e, at: by(e.at as number[], m), ...(e.lamp ? { lamp: by(e.lamp as number[], m) } : {}) } : e;
    }),
    parts: d.parts.filter((p) => !(p.entity && gone.has(p.entity))).map((p) => {
      const m = p.entity ? moved.get(p.entity) : undefined;
      return m ? { ...p, positions: p.positions.map((v, i) => v + (i % 3 === 0 ? m[0] : i % 3 === 2 ? m[1] : 0)) } : p;
    }),
    colliders: d.colliders.filter((c) => !gone.has(c.entity)).map((c) => {
      const m = moved.get(c.entity);
      return m && c.box ? { ...c, box: [c.box[0] + m[0], c.box[1], c.box[2] + m[1], c.box[3], c.box[4], c.box[5]] as typeof c.box } : c;
    }),
  };
}
