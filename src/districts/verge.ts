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
  return shifted(d, moved, gone);
}

/** The district with these posts moved by so much (metres along x and z) and those left out: pole, lamp and collider together. */
function shifted(d: District, moved: ReadonlyMap<string, [number, number]>, gone: ReadonlySet<string>): District {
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

/** Two street lamps closer than this (m) are one too many. */
const PAIR_M = 12;
/**
 * Every road plants its own lamps: a divided street has two rows of them down one median, and where a road ends and the next begins two posts stood side by side. Two
 * that light away from each other become one post with an arm to either side, as medians have them; of two that light the same way one is left. The lamps of the two
 * curbs of a narrow street, which look at each other, stay. `masts` are the lamps on the signals' masts, which stay where they are: a post beside one goes.
 */
export function pairPosts(d: District, masts: District['entities'] = []): District {
  const moved = new Map<string, [number, number]>();
  const gone = new Set<string>();
  const kept: { x: number; y: number; z: number; ax: number; az: number; high: number; twin: boolean }[] = [];
  const lamps = d.entities.filter((e) => e.kind === 'pole' && e.lamp && e.at && !e.curb).sort((p, q) => ((p.id as string) < (q.id as string) ? -1 : 1));
  for (const e of [...masts, ...lamps]) {
    const [x, y, z] = e.at as [number, number, number];
    const head = e.lamp as [number, number, number];
    const reach = Math.hypot(head[0] - x, head[2] - z) || 1;
    const [ax, az] = [(head[0] - x) / reach, (head[2] - z) / reach];
    const high = (e.height as number) ?? 0;
    if (masts.includes(e)) {
      kept.push({ x, y, z, ax, az, high, twin: true });
      continue;
    }
    let near: (typeof kept)[number] | null = null;
    let best = PAIR_M;
    for (const k of kept) {
      const m = Math.hypot(k.x - x, k.z - z);
      if (m >= best || Math.abs(k.y - y) > 2.5 || Math.abs(k.high - high) > 3.5) continue;
      if (k.ax * ax + k.az * az < -0.5 && (x - k.x) * ax + (z - k.z) * az < -2) continue; // (across the street from each other)
      [near, best] = [k, m];
    }
    if (!near) kept.push({ x, y, z, ax, az, high, twin: false });
    else if (!near.twin && near.ax * ax + near.az * az < -0.5) {
      near.twin = true;
      moved.set(e.id as string, [near.x - x, near.z - z]);
    } else gone.add(e.id as string);
  }
  return shifted(d, moved, gone);
}
