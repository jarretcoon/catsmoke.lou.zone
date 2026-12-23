// From the sidewalk to a door: what stands in the way. A door is where a shop's F works or where an inside's own walk begins (checks/walk-insides.json);
// the way is the straight line to it from the sidewalk, just behind the curb of the nearest street. Pure, on the solids of lib/districts-headless.mjs.
import fs from 'node:fs';
import { localChunks, oneOwner, stripTiles } from '../../../src/districts/stripTiles.ts';
import { pathsOf } from '../../../src/world/roadgen/paths.ts';

/** Half of what Lou needs to walk through. */
const LOU = 0.35;
/** The wall a door is in, and what stands right beside its F spot, is the shop's own. */
const AT_DOOR = 1.3;
/** What is bigger than this is a building: its walls and doorways are looked at by the walks, not here. */
const SMALL = 4;
/** Farther from a sidewalk than this a door is up a drive, not on a street: the first part of its own walk is held instead. */
const STREET = 45;
/** From the lane's edge to the middle of the walk: the gutter, the curb with its posts, a stride. */
const BEHIND_CURB = 2.4;

/** Every lane of the road tiles' streets (their drives and alleys have no sidewalk), as pieces [ax, az, bx, bz, half the lane]. */
export function streets(edge = 2300) {
  const read = (area) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => /^e.*\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
  const sets = oneOwner(oneOwner(read('south'), read('strip')), read('strat')).map((c) => ({ ...c, ways: c.ways.filter((w) => w.cls !== 'service') }));
  const out = [];
  for (const t of stripTiles(edge)) {
    const { lanes } = pathsOf({ sets: [{ id: 'south', chunks: localChunks(t, sets) }], cut: [t.x0, t.z0, t.x1, t.z1], ground: { y: () => 0 } });
    for (const w of lanes) for (let i = 0; i + 3 < w.points.length; i += 2) out.push([...w.points.slice(i, i + 4), w.width / 2]);
  }
  return out;
}

/** The sidewalks a player comes to (x, z) from, nearest first: a stride behind the curb of each street that is near, one for each side it lies on. */
export function sidewalksBy(lanes, x, z) {
  const near = [];
  for (const [ax, az, bx, bz, half] of lanes) {
    const l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2));
    const [px, pz] = [ax + t * (bx - ax), az + t * (bz - az)];
    const d = Math.hypot(px - x, pz - z);
    // square to the street, or it is only the far end of one that has a nearer piece
    if (Math.abs((px - x) * (bx - ax) + (pz - z) * (bz - az)) > 0.25 * d * Math.sqrt(l2)) continue;
    if (d < STREET && d > half + BEHIND_CURB) near.push({ d, px, pz, half });
  }
  near.sort((p, q) => p.d - q.d);
  const out = [];
  for (const n of near) {
    const [ux, uz] = [(n.px - x) / n.d, (n.pz - z) / n.d];
    if (out.some((o) => o.u[0] * ux + o.u[1] * uz > 0.7)) continue;
    const back = n.half + BEHIND_CURB;
    out.push({ u: [ux, uz], p: [n.px - ux * back, n.pz - uz * back] });
  }
  return out.map((o) => o.p);
}

/** Whether the line a to c, as wide as Lou, meets the box. */
export function meets(c, [ax, az], [bx, bz]) {
  let t0 = 0;
  let t1 = 1;
  for (const [p, d, lo, hi] of [[ax, bx - ax, c.minX - LOU, c.maxX + LOU], [az, bz - az, c.minZ - LOU, c.maxZ + LOU]]) {
    if (Math.abs(d) < 1e-9) {
      if (p < lo || p > hi) return false;
      continue;
    }
    const [q, r] = [(lo - p) / d, (hi - p) / d].sort((m, n) => m - n);
    t0 = Math.max(t0, q);
    t1 = Math.min(t1, r);
  }
  return t0 <= t1;
}

/** The solids of `districts` (id to list) on the way from a to b, all but the last steps to it, that he cannot step over or walk under. */
export function inTheWay(districts, a, b) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len <= AT_DOOR) return [];
  const k = (len - AT_DOOR) / len;
  const end = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const out = [];
  for (const [id, list] of districts) for (const c of list) if (c.maxX - c.minX < SMALL && c.maxZ - c.minZ < SMALL && (c.minY ?? 0) < 0.9 && c.topY > 0.35 && meets(c, a, end)) out.push([id, c]);
  return out;
}

/** Every door of the districts `got` (solidsOf) built, and of the insides' walks. */
export function doorsOf(got, walks) {
  const doors = [];
  for (const b of got.builders.values()) for (const s of b.shopSpots) doors.push({ name: s.label, at: [s.position.x, s.position.z] });
  for (const w of walks) doors.push({ name: w.id, at: w.from, on: w.path[0] });
  return doors;
}

/**
 * What stands before a door. `planted` is held strictly: nothing at all on the straight line from any sidewalk about as near as the nearest. Of the rest
 * (columns, signals, a footbridge's stair) `other` is what bars every line that starts within two strides along the walk.
 */
export function before(got, lanes, door) {
  const planting = [...got].filter(([id]) => id.startsWith('planting-'));
  const others = [...got].filter(([id]) => !id.startsWith('planting-'));
  const ways = sidewalksBy(lanes, ...door.at);
  const far = (p) => Math.hypot(p[0] - door.at[0], p[1] - door.at[1]);
  const planted = ways.filter((p) => far(p) < far(ways[0]) + 3).flatMap((p) => inTheWay(planting, p, door.at));
  if (door.on) planted.push(...inTheWay(planting, door.at, door.on));
  let other = [];
  const [first] = ways;
  if (first) {
    const d = far(first) || 1;
    const [nx, nz] = [-(first[1] - door.at[1]) / d, (first[0] - door.at[0]) / d];
    const tries = [0, 0.7, -0.7, 1.4, -1.4, 2, -2].map((k) => inTheWay(others, [first[0] + nx * k, first[1] + nz * k], door.at));
    if (tries.every((t) => t.length)) other = tries[0];
  }
  return { street: ways.length > 0, planted, other };
}
