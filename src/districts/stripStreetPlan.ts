// Where the street furniture of the true-size Boulevard stands: the curbs' posts and lamps, the street-name signs on the signal arms, the medians' shrubs. Worked out from the road
// generator's own surfaces; plain data (the planner of the roads runs on another core); stripStreet.ts draws it. All coordinates are district-local unless they say world.
import type { Chunk, District } from '../world/roadGen.ts';
import { hash32 } from '../world/hash.ts';
import type { Rect } from './s1Median.ts';
import type { Solid } from '../world/resortFronts.ts';
import { BRIDGE_SETS } from './stripBridgePlan.ts';
import { nearDeck } from './decks.ts';
import { carriageway, roadGrid } from './stripClip.ts';
import type { CurbSpot } from './stripClip.ts';
import { boulevardX } from '../realMap/mapDrawing.ts';

/** Curbs this near a footbridge's end have the rail instead of bollards. */
const RAIL_R = 34;

/**
 * The bollards are the county's, put up along the Strip after 2017 where the crowds walk: from the Welcome sign to Sahara Avenue (in the city, north of it, the
 * curbs are bare), and round the corners a little way into the cross streets. They used to run along Flamingo, Sands and Tropicana for miles.
 */
const BOLLARDS_Z = [-3010, 3760] as const;
const BOLLARDS_OFF_THE_STRIP = 110;
/** Where a cross street goes up over the freeway or the Boulevard it has a guard wall along its edge (roadgen/raised.ts), and none of them. */
const BOLLARDS_UP_TO = 1;
/** Whether a bollard stands at a spot of the curbs (which has no rail). */
export function hasBollard(s: CurbSpot, ox: number, oz: number): boolean {
  const [x, z] = [s.x + ox, s.z + oz];
  return s.k % 2 === 0 && s.y <= BOLLARDS_UP_TO && z > BOLLARDS_Z[0] && z < BOLLARDS_Z[1] && Math.abs(x - boulevardX(z)) < BOLLARDS_OFF_THE_STRIP;
}

/** Whether a district-local point is near a footbridge (district origin (ox, oz) in world metres). */
export function atABridge(x: number, z: number, ox: number, oz: number): boolean {
  const wx = x + ox;
  const wz = z + oz;
  return BRIDGE_SETS.some((s) => s.decks.some((d) => Math.hypot(wx - d.a[0], wz - d.a[1]) < RAIL_R || Math.hypot(wx - d.b[0], wz - d.b[1]) < RAIL_R));
}

/** "West Flamingo Road" as the blue-collar green blade says it: "Flamingo Rd". */
export function bladeName(name: string): string {
  return name
    .replace(/^(North|South|East|West) /, '')
    .replace(/\bRoad$/, 'Rd')
    .replace(/\bAvenue$/, 'Ave')
    .replace(/\bBoulevard$/, 'Blvd')
    .replace(/\bDrive$/, 'Dr')
    .replace(/\bStreet$/, 'St')
    .replace(/\bLane$/, 'Ln')
    .replace('Wilbur Clark D.I. Rd', 'Desert Inn Rd');
}

export interface Blade {
  x: number;
  y: number;
  z: number;
  /** Width, and the unit vector it faces (back along the approach). */
  w: number;
  face: [number, number];
  name: string;
}

/** One street-name blade for each signal mast arm, naming the named road that crosses under it. */
export function blades(d: District, sets: Chunk[], ox: number, oz: number): Blade[] {
  const named = sets.flatMap((c) => c.ways).filter((w) => w.k === 'road' && (w.tags as Record<string, string>).name && /primary|secondary|tertiary/.test(w.cls));
  const out: Blade[] = [];
  for (const e of d.entities) {
    if (e.kind !== 'signal' || !e.heads) continue;
    const at = e.at as [number, number, number];
    const face = e.face as [number, number];
    const far = (e.heads as [number, number, number][])[2];
    const arm = Math.hypot(far[0] - at[0], far[2] - at[2]) / 0.95;
    let best = 45;
    let name = '';
    for (const w of named) {
      for (let i = 0; i + 1 < w.pts.length; i++) {
        const [ax, az] = w.pts[i];
        const dx = w.pts[i + 1][0] - ax;
        const dz = w.pts[i + 1][1] - az;
        const l = Math.hypot(dx, dz) || 1;
        if (Math.abs((dx * face[0] + dz * face[1]) / l) > 0.7) continue; // runs the way the driver is going: not the cross street
        const t = Math.max(0, Math.min(1, ((at[0] - ax) * dx + (at[2] - az) * dz) / (l * l)));
        const dist = Math.hypot(at[0] - ax - dx * t, at[2] - az - dz * t);
        if (dist < best) {
          best = dist;
          name = bladeName((w.tags as Record<string, string>).name);
        }
      }
    }
    const width = Math.min(2.4, arm * 0.27);
    if (!name || width < 1.2) continue;
    const ux = (far[0] - at[0]) / (arm * 0.95);
    const uz = (far[2] - at[2]) / (arm * 0.95);
    // between the first and second heads, hung from the arm
    out.push({ x: at[0] + ux * arm * 0.5 - ox, y: at[1] + 5.62, z: at[2] + uz * arm * 0.5 - oz, w: width, face, name });
  }
  return out;
}

export interface Lamp {
  /** Foot of the pole and the middle of its head, district-local. */
  at: [number, number, number];
  head: [number, number, number];
  height: number;
  /** A curb lamp of this file's own: it needs its solid (the generator's poles have theirs). */
  solid: boolean;
}

/** A curb lamp every LAMP_EVERY curb points (36 m), this high. */
const LAMP_EVERY = 30;
const LAMP_H = 10.5;

/**
 * Lamps along the curbs, behind the bollards, their arms over the road: the generator stands its lamps in the median, where on a paired road most
 * land in the other side's lane and are left out, so long stretches had none. As entities for the generator's furniture (which gives them their glow,
 * light and pool of light on the road); `lamps` then draws them. None beside or under a footbridge deck.
 */
export function curbLamps(spots: readonly CurbSpot[], ox: number, oz: number): District['entities'] {
  return spots
    .filter((s) => s.post && s.w >= 1.6 && s.k % LAMP_EVERY === LAMP_EVERY / 2)
    .filter((s) => !nearDeck(s.x + ox, s.z + oz))
    .map((s) => {
      const x = s.x + ox + s.nx * 0.9;
      const z = s.z + oz + s.nz * 0.9;
      return {
        id: `${s.run}/curblamp#${s.k}`,
        kind: 'pole',
        prim: 'P16',
        role: 'solid',
        lit: true,
        curb: true,
        height: LAMP_H,
        yaw: Math.atan2(s.uz, s.ux),
        lamp: [x - s.nx * 2.6, s.y + LAMP_H - 0.45, z - s.nz * 2.6],
        at: [x, s.y, z],
      } as District['entities'][number];
    });
}

/** Where the generator stood its street lamps: plantStreet draws them again, in place of its square-armed ones. */
export function lamps(d: District, ox: number, oz: number): Lamp[] {
  return d.entities
    .filter((e) => e.kind === 'pole' && e.lamp)
    .map((e) => {
      const at = e.at as [number, number, number];
      const head = e.lamp as [number, number, number];
      return { at: [at[0] - ox, at[1], at[2] - oz], head: [head[0] - ox, head[1], head[2] - oz], height: e.height as number, solid: !!e.curb };
    });
}

export interface Shrub {
  x: number;
  y: number;
  z: number;
  r: number;
  seed: number;
}

/** Low planting down the median bands, staggered about their middle, never over a carriageway (where two run close, one's median can lie under the other). */
export function medianShrubs(d: District, keepOut: readonly Rect[], spacing = 1.6, finished: District = d): Shrub[] {
  const out: Shrub[] = [];
  const onCar = roadGrid(d, carriageway);
  const bricks = roadGrid(finished, (m) => m === 'median'); // (its junctions open: nothing grows where the median went)
  for (const p of d.parts) {
    if (p.material !== 'median') continue;
    const v = p.positions;
    const n = Math.floor(v.length / 6);
    let walked = 0;
    let k = 0;
    for (let i = 0; i + 1 < n; i++) {
      const mid = (j: number) => ({ x: (v[j * 6] + v[j * 6 + 3]) / 2, y: (v[j * 6 + 1] + v[j * 6 + 4]) / 2, z: (v[j * 6 + 2] + v[j * 6 + 5]) / 2, w: Math.hypot(v[j * 6] - v[j * 6 + 3], v[j * 6 + 2] - v[j * 6 + 5]) });
      const a = mid(i);
      const c = mid(i + 1);
      const run = Math.hypot(c.x - a.x, c.z - a.z);
      while (run > 0 && (k + 0.5) * spacing <= walked + run) {
        const f = Math.max(0, ((k + 0.5) * spacing - walked) / run);
        const seed = hash32(`${p.id}~${k}`);
        const w = a.w + (c.w - a.w) * f;
        const r = 0.22 + (seed % 100) / 600;
        const off = (((seed >>> 8) % 100) / 100 - 0.5) * Math.max(0, w - 2 * r - 0.3);
        const x = a.x + (c.x - a.x) * f - ((c.z - a.z) / run) * off;
        const z = a.z + (c.z - a.z) * f + ((c.x - a.x) / run) * off;
        k++;
        if (w < 1.3 || (seed >>> 16) % 5 === 0 || !bricks(x, z) || [-r, 0, r].some((q) => onCar(x + q, z) || onCar(x, z + q)) || keepOut.some((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1)) continue;
        out.push({ x, y: a.y + (c.y - a.y) * f, z, r, seed });
      }
      walked += run;
    }
  }
  return out;
}

/** What of the curbs stands in a walker's way, in world metres (spots are local to the district at (ox, oz)): the posts plantStreet stands, and circles along its bridge rails. */
export function curbSolids(spots: readonly CurbSpot[], ox: number, oz: number): Solid[] {
  const rail = spots.map((s) => atABridge(s.x, s.z, ox, oz));
  const out: Solid[] = [];
  spots.forEach((s, i) => {
    if (!s.post) return;
    if (!rail[i]) {
      if (hasBollard(s, ox, oz)) out.push({ x: s.x + ox, z: s.z + oz, r: 0.13 });
      return;
    }
    const next = spots[i + 1];
    const joined = next && next.post && rail[i + 1] && next.run === s.run && next.k === s.k + 1;
    for (const f of joined ? [0, 0.25, 0.5, 0.75] : [0]) out.push({ x: s.x + (next ? (next.x - s.x) * f : 0) + ox, z: s.z + (next ? (next.z - s.z) * f : 0) + oz, r: 0.08 });
  });
  return out;
}
