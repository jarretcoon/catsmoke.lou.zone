/**
 * Somewhere to sit: the ONE sit verb. A bench, a pool lounger, a cabana daybed, the edge of a pool, a flight of steps.
 *
 * Every seat is a `Rideable` of kind 'seat' (the same thing the Sphere's seats are), so it works with every input
 * the ride verb already has: [G] on a keyboard, the context button on touch (it says "Sit", then "Get up"), B on a
 * controller. Walking off, or jumping, stands Lou back up. Seats are "casual": a real ride, a Deuce stop or a car to
 * steal wins over a bench next to it (main.ts `nearestRideable`).
 *
 * How a prop becomes a seat:
 *  - `bench()` in props.ts tags itself (`userData.seat`); `collectSeats` finds every tagged prop in the world before
 *    the static batch merges them, so every bench built the usual way is sit-able with no per-site code.
 *  - Loungers, cabanas and the benches the interior kits draw themselves call `b.seat({...})` where they are built.
 *  - Pool and fountain edges come from the water zones (`edgeSeats`), with a walkability test.
 * Anything new that invites "sit" must do one of these (the census rule: nothing decoration that pretends to work).
 */
import * as THREE from 'three';
import type { Rideable } from '../rides';
import type { PlatformBox } from './builder';

export type SeatKind = 'bench' | 'lounger' | 'cabana' | 'edge' | 'step';

export interface SeatSpot {
  /** The rideable's id, set by `WorldBuilder.seat` (so a seat that turns out unusable can be taken back out). */
  id?: string;
  kind: SeatKind;
  /** The floor under the seat (world metres; y is the floor, not the cushion). */
  x: number;
  y: number;
  z: number;
  /** Seat height above the floor, metres (the cushion Lou's feet rest on). */
  h: number;
  /** Which way Lou faces: rotation about Y, 0 = south (+z), the same as the prop's own rotation.y. */
  yaw: number;
  /** The seat is a cushion inside a solid piece of furniture (a sofa with its own collider): it is not "buried in a wall". */
  furniture?: boolean;
  /** He gets up behind the seat first, not in front (a couch round a fire pit: the front is the pit's rim). */
  exitBack?: boolean;
  /** How far from the seat Lou can still press [G] (metres); the kind's own reach when not set. A sofa's collider holds him off. */
  reach?: number;
}

/** What `bench()` and friends put in `userData.seat`. */
export interface SeatTag {
  kind: SeatKind;
  h: number;
}

interface SeatWorld {
  colliders: PlatformBox[];
  waterZones: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
}

const TEXT: Record<SeatKind, { label: string; radius: number; boardPrompt: string; ridingPrompt: string; board: string; off: string; state: string }> = {
  bench: {
    label: 'Bench',
    radius: 1.25,
    boardPrompt: 'Press [G] — sit on the bench',
    ridingPrompt: '🪑 Sitting on the bench — [G] or walk off to get up',
    board: 'Lou hops up on the bench. Smoke break.',
    off: 'Lou hops down and stretches.',
    state: 'Loafing on a bench',
  },
  lounger: {
    label: 'Lounger',
    radius: 1.5,
    boardPrompt: 'Press [G] — stretch out on the lounger',
    ridingPrompt: '😎 Stretched out on the lounger — [G] or walk off to get up',
    board: 'Lou stretches out on the lounger. Sunscreen is for people.',
    off: 'Lou rolls off the lounger.',
    state: 'Lounging',
  },
  cabana: {
    label: 'Cabana daybed',
    radius: 2.6, // the daybed's own solid box is 4.4 m across: Lou stands beside it
    boardPrompt: 'Press [G] — flop on the cabana daybed',
    ridingPrompt: '🌴 On the cabana daybed — [G] or walk off to get up',
    board: 'Lou claims the cabana. Somebody will ask for a $400 minimum.',
    off: 'Lou leaves the cabana.',
    state: 'Cabana life',
  },
  edge: {
    label: 'Water’s edge',
    radius: 1.2,
    boardPrompt: 'Press [G] — sit at the water’s edge',
    ridingPrompt: '🌊 Sitting at the water’s edge — [G] or walk off to get up',
    board: 'Lou sits at the edge. Cats don’t swim, they supervise.',
    off: 'Lou gets up from the water’s edge.',
    state: 'Watching the water',
  },
  step: {
    label: 'Steps',
    radius: 1.2,
    boardPrompt: 'Press [G] — sit on the steps',
    ridingPrompt: '🪜 Sitting on the steps — [G] or walk off to get up',
    board: 'Lou sits down on the steps.',
    off: 'Lou gets up off the steps.',
    state: 'Loafing on the steps',
  },
};

/** The highest solid floor under (x, z) that Lou can stand on from `probeY`; `fallback` when there's none. */
export function groundAt(colliders: readonly PlatformBox[], x: number, z: number, probeY: number, fallback: number): number {
  let best = -Infinity;
  for (const c of colliders) {
    if (c.isWall || x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue;
    if (c.topY <= probeY + 0.5 && c.topY > best) best = c.topY;
  }
  return best === -Infinity ? fallback : best;
}

/** Is a cat-sized column standing at (x, y, z) clear of walls, solid boxes and water? */
export function standable(w: SeatWorld, x: number, y: number, z: number, r = 0.3): boolean {
  for (const c of w.colliders) {
    if (x + r < c.minX || x - r > c.maxX || z + r < c.minZ || z - r > c.maxZ) continue;
    // a box Lou would have to walk through: it reaches above his knees and starts below his head
    if (c.topY > y + 0.45 && c.minY < y + 0.7) return false;
  }
  for (const wz of w.waterZones) if (x > wz.minX - 0.1 && x < wz.maxX + 0.1 && z > wz.minZ - 0.1 && z < wz.maxZ + 0.1) return false;
  return true;
}

/**
 * Where Lou lands when he gets up: in front first (the way he's looking), then the sides, then behind, at the first
 * spot nobody built a wall, a rail or water on. A cabana daybed is four metres wide, so those try farther out.
 */
export function exitFor(s: SeatSpot, world: SeatWorld): { x: number; z: number; clear: boolean } {
  const lie = s.kind === 'lounger' || s.kind === 'cabana';
  const fx = Math.sin(s.yaw);
  const fz = Math.cos(s.yaw);
  const reach = lie ? 1.35 : s.kind === 'edge' ? 0.9 : 1.05;
  const sideReach = lie ? 1.0 : 0.95;
  const front: [number, number] = [fx * reach, fz * reach];
  const left: [number, number] = [fz * sideReach, -fx * sideReach];
  const right: [number, number] = [-fz * sideReach, fx * sideReach];
  const rear: [number, number] = [-fx * reach, -fz * reach];
  // a pool's edge looks at the water: step off to the side first
  const tries = s.kind === 'edge' ? [left, right, rear, front] : s.exitBack ? [rear, left, right, front] : [front, left, right, rear];
  const steps = s.kind === 'cabana' ? [1, 1.7, 2.3] : [1, 1.6];
  for (const k of steps) {
    for (const [dx, dz] of tries) {
      const x = s.x + dx * k;
      const z = s.z + dz * k;
      // not on a ledge: the floor out there has to be about the floor he got up from
      if (standable(world, x, s.y, z) && Math.abs(groundAt(world.colliders, x, z, s.y + 0.2, s.y) - s.y) <= 0.7) return { x, z, clear: true };
    }
  }
  return { x: s.x + tries[0][0], z: s.z + tries[0][1], clear: false };
}

/**
 * Where along a sofa a cat can sit: offsets from the sofa's centre (metres, along its length), clear of the arms and at
 * least 0.8 m from anyone already on it (`taken`, the same offsets), spread about 1.4 m apart, three at most.
 */
export function sofaSlots(len: number, taken: readonly number[] = []): number[] {
  const half = len / 2 - 0.45;
  let spans: Array<[number, number]> = half > 0 ? [[-half, half]] : [];
  for (const t of taken) {
    const next: Array<[number, number]> = [];
    for (const [a, b] of spans) {
      if (Math.min(b, t - 0.8) > a) next.push([a, Math.min(b, t - 0.8)]);
      if (Math.max(a, t + 0.8) < b) next.push([Math.max(a, t + 0.8), b]);
    }
    spans = next;
  }
  const out: number[] = [];
  for (const [a, b] of spans) {
    const n = Math.min(3, Math.floor((b - a) / 1.4) + 1);
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? (a + b) / 2 : a + ((b - a) * i) / (n - 1);
      out.push(Math.sign(u) * Math.round(Math.abs(u) * 100) / 100 || 0); // to the centimetre, the same either side of the middle
    }
  }
  return out;
}

/**
 * Make a sofa a place to sit: a seat for each free slot along it (sofa at (x, z), turned `ry` and facing local +z like
 * every sofa the kits draw, `len` long, cushion top `h`). `taken` is where the drawn guests already sit.
 */
export function sofaSeats(b: { seat(s: SeatSpot): void }, x: number, z: number, ry: number, len: number, h: number, taken: readonly number[] = []): number {
  const slots = sofaSlots(len, taken);
  for (const u of slots) b.seat({ kind: 'bench', x: x + Math.cos(ry) * u, y: 0, z: z - Math.sin(ry) * u, h, yaw: ry, furniture: true, reach: 1.75 });
  return slots.length;
}

/**
 * Where to sit on a curved couch: slots evenly along the arc of `radius` round (cx, cz) from angle a0 to a1 (radians; an angle a is the point
 * (cx + r cos a, cz + r sin a)), about `spacing` metres apart, `margin` metres in from each end, each facing the centre. Pure.
 */
export function arcSlots(cx: number, cz: number, radius: number, a0: number, a1: number, spacing: number, margin = 0.5): Array<{ x: number; z: number; yaw: number }> {
  const lo = Math.min(a0, a1) + margin / radius;
  const hi = Math.max(a0, a1) - margin / radius;
  const len = (hi - lo) * radius;
  if (len < 0) return [];
  const n = Math.max(1, Math.floor(len / spacing) + 1);
  const out: Array<{ x: number; z: number; yaw: number }> = [];
  for (let i = 0; i < n; i++) {
    const a = n === 1 ? (lo + hi) / 2 : lo + ((hi - lo) * i) / (n - 1);
    out.push({ x: cx + radius * Math.cos(a), z: cz + radius * Math.sin(a), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) });
  }
  return out;
}

/** Is the seat itself buried in a wall? (Cabana daybeds and the like are low, solid boxes that are meant to be lain on.) */
function buriedInWall(world: SeatWorld, s: SeatSpot): boolean {
  if (s.furniture) return false;
  const y = s.y + s.h + 0.1;
  for (const c of world.colliders) {
    if (c.isWall && s.x >= c.minX && s.x <= c.maxX && s.z >= c.minZ && s.z <= c.maxZ && y > c.minY && y < c.topY) return true;
  }
  return false;
}

/**
 * Take back out every seat that turned out unusable once the whole world was built: nowhere clear to stand up
 * (Lou would be stuck on it) or inside a wall. Run it after every seat is registered, before the static batch.
 */
export function pruneSeats(w: SeatWorld & { seats: SeatSpot[]; rideables: Rideable[] }): number {
  const bad = new Set<SeatSpot>();
  for (const s of w.seats) if (buriedInWall(w, s) || !exitFor(s, w).clear) bad.add(s);
  if (!bad.size) return 0;
  const ids = new Set<string>();
  for (const s of bad) if (s.id) ids.add(s.id);
  for (let i = w.seats.length - 1; i >= 0; i--) if (bad.has(w.seats[i])) w.seats.splice(i, 1);
  for (let i = w.rideables.length - 1; i >= 0; i--) if (ids.has(w.rideables[i].id)) w.rideables.splice(i, 1);
  return bad.size;
}

export function seatRideable(s: SeatSpot, id: string, world: SeatWorld): Rideable {
  const t = TEXT[s.kind];
  const lie = s.kind === 'lounger' || s.kind === 'cabana';
  const fx = Math.sin(s.yaw);
  const fz = Math.cos(s.yaw);
  // a lounger is long: Lou lies on it a little toward the head end, looking out over the pool
  const back = lie ? 0.12 : 0;
  const sx = s.x - fx * back;
  const sz = s.z - fz * back;
  return {
    id,
    kind: 'seat',
    casual: true,
    pose: lie ? 'lounge' : 'sit',
    getUpOnMove: true,
    label: t.label,
    boardRadius: s.reach ?? t.radius,
    boardPoint: (out) => out.set(s.x, s.y, s.z),
    seat: (out) => out.set(sx, s.y + s.h, sz),
    yaw: () => s.yaw,
    exitPoint: (out) => {
      const e = exitFor(s, world);
      return out.set(e.x, s.y + 0.02, e.z);
    },
    canBoard: () => ({ ok: true }),
    boardPrompt: t.boardPrompt,
    ridingPrompt: t.ridingPrompt,
    boardMessage: t.board,
    exitMessage: () => t.off,
    stateText: t.state,
  };
}

const tmpP = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const tmpD = new THREE.Vector3();

/**
 * Register every prop tagged with `userData.seat` anywhere under `root`. Call once the world is assembled and before
 * the static batch merges (and so forgets) the groups.
 */
export function collectSeats(root: THREE.Object3D, add: (s: SeatSpot) => void): number {
  root.updateMatrixWorld(true);
  let n = 0;
  root.traverse((o) => {
    const tag = o.userData.seat as SeatTag | undefined;
    if (!tag || o.userData.seatTaken) return;
    o.userData.seatTaken = true;
    o.getWorldPosition(tmpP);
    o.getWorldQuaternion(tmpQ);
    tmpD.set(0, 0, 1).applyQuaternion(tmpQ);
    add({ kind: tag.kind, x: tmpP.x, y: tmpP.y, z: tmpP.z, h: tag.h, yaw: Math.atan2(tmpD.x, tmpD.z) });
    n++;
  });
  return n;
}

/**
 * Seats at the edge of the water: a pool, a canal, a fountain basin. A few per zone along the longest sides, facing
 * the water, only where a cat-sized column is clear (no wall, no other water) and the floor is level with the zone.
 */
export function edgeSeats(world: SeatWorld & { waterZones: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; y: number }> }, add: (s: SeatSpot) => void): number {
  let n = 0;
  for (const z of world.waterZones) {
    const w = z.maxX - z.minX;
    const d = z.maxZ - z.minZ;
    if (w < 3 || d < 3 || w * d > 30000) continue; // puddles and the lake: nobody sits on those
    const off = 0.75;
    const sides: Array<{ along: 'x' | 'z'; at: number; len: number; lo: number; yaw: number }> = [
      { along: 'x', at: z.minZ - off, len: w, lo: z.minX, yaw: 0 }, // north bank, looking south at the water
      { along: 'x', at: z.maxZ + off, len: w, lo: z.minX, yaw: Math.PI }, // south bank, looking north
      { along: 'z', at: z.minX - off, len: d, lo: z.minZ, yaw: Math.PI / 2 }, // west bank, looking east
      { along: 'z', at: z.maxX + off, len: d, lo: z.minZ, yaw: -Math.PI / 2 }, // east bank, looking west
    ];
    let perZone = 0;
    for (const sd of sides) {
      if (sd.len < 4) continue;
      const count = Math.min(3, Math.max(1, Math.floor(sd.len / 9)));
      for (let i = 0; i < count && perZone < 8; i++) {
        const u = sd.lo + ((i + 0.5) / count) * sd.len;
        const x = sd.along === 'x' ? u : sd.at;
        const zz = sd.along === 'x' ? sd.at : u;
        const floor = groundAt(world.colliders, x, zz, z.y + 0.3, z.y);
        if (Math.abs(floor - z.y) > 0.6) continue; // a wall, a bridge or a balcony, not the pool deck
        if (!standable(world, x, floor, zz)) continue;
        add({ kind: 'edge', x, y: floor, z: zz, h: 0.03, yaw: sd.yaw });
        perZone++;
        n++;
      }
    }
  }
  return n;
}
