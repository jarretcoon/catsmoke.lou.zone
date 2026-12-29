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
 * Stools and table chairs (a slot cabinet's stool, a bar stool, a gaming-table chair) are drawn by the thousand, so they
 * do not go in `rideables`: the kit that draws one calls `addStool` and the game finds the nearest in a small grid
 * (`nearestStool`). A stool with a drawn guest on it is taken (`occupyStools`).
 * Anything new that invites "sit" must do one of these (the census rule: nothing decoration that pretends to work).
 */
import * as THREE from 'three';
import type { Rideable } from '../rides';
import type { PlatformBox } from './builder';
import { movedFrame, placedFrame, withMovedFrame } from './movedFrame.ts';

export type SeatKind = 'bench' | 'lounger' | 'cabana' | 'edge' | 'step' | 'stool' | 'chair';
/** What the furniture of a room is called: a seat of its kind, in other words. */
export type RoomSeat = 'bed' | 'sofa' | 'armchair' | 'tree';

export interface SeatSpot {
  /** The rideable's id, set by `WorldBuilder.seat` (so a seat that turns out unusable can be taken back out). */
  id?: string;
  kind: SeatKind;
  as?: RoomSeat;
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
  /** The label of the shop spot this seat belongs to (a stool on a revolving bar): [F] reaches it from the seat wherever it has gone. */
  serves?: string;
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

const ROOM_TEXT: Record<RoomSeat, { label: string; boardPrompt: string; ridingPrompt: string; board: string; off: string; state: string }> = {
  bed: {
    label: 'Bed', boardPrompt: 'Press [G] — flop on the bed', ridingPrompt: '🛏️ On the bed — [G] or walk off to get up',
    board: 'Lou turns around three times and flops down.', off: 'Lou leaves a warm spot and some hair.', state: 'Flat out on a bed',
  },
  sofa: {
    label: 'Sofa', boardPrompt: 'Press [G] — take the sofa', ridingPrompt: '🛋️ On the sofa — [G] or walk off to get up',
    board: 'Lou takes the middle cushion. All of it.', off: 'Lou stretches, claws and all. Sorry, sofa.', state: 'Loafing on the sofa',
  },
  armchair: {
    label: 'Armchair', boardPrompt: 'Press [G] — curl up in the armchair', ridingPrompt: '🪑 In the armchair — [G] or walk off to get up',
    board: 'Lou curls up in the armchair. It was made for one cat.', off: 'Lou hops down and stretches.', state: 'Loafing in an armchair',
  },
  tree: {
    label: 'Cat tree', boardPrompt: 'Press [G] — climb the cat tree', ridingPrompt: '🐈 Top of the cat tree — [G] or walk off to get down',
    board: 'Top board. Everything down there is his.', off: 'Lou hops down the way he came up.', state: 'On top of his tree',
  },
};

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
  stool: {
    label: 'Stool',
    radius: 1.2,
    boardPrompt: 'Press [G] — sit on the stool',
    ridingPrompt: '🪑 Sitting on the stool — [G] or walk off to get down',
    board: 'Lou hops up on the stool and gives it a spin.',
    off: 'Lou hops down off the stool.',
    state: 'Perched on a stool',
  },
  chair: {
    label: 'Chair',
    radius: 1.2,
    boardPrompt: 'Press [G] — sit in the chair',
    ridingPrompt: '🪑 Sitting in the chair — [G] or walk off to get up',
    board: 'Lou takes the chair. Deal him in.',
    off: 'Lou pushes the chair back and stands.',
    state: 'Seated at the table',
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
    if (c.topY < -500) continue; // (a box put away far below the map, as a building's own is where a room was cut into it: no floor)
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
  // a stool or chair in a crowded floor: the diagonals too, last
  if (s.kind === 'stool' || s.kind === 'chair') {
    const d = 0.72;
    tries.push([(-fx + fz) * d, (-fz - fx) * d], [(-fx - fz) * d, (-fz + fx) * d], [(fx + fz) * d, (fz - fx) * d], [(fx - fz) * d, (fz + fx) * d]);
  }
  const steps = s.kind === 'cabana' ? [1, 1.7, 2.3] : s.kind === 'stool' || s.kind === 'chair' ? [1, 1.6, 2.4] : [1, 1.6]; // a stool wedged between a bar and a wall gets up a little farther out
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

// ---------------------------------------------------------------- stools and chairs
// A casino has a slot stool for every cabinet and the world has a thousand cabinets: one Rideable each, searched every frame, is too many.
// Seats are kept in a grid of CELL-metre squares instead, and a Rideable is made for the one Lou reaches for.

const CELL = 4; // wider than any seat's reach (1.2 m), so the 3 x 3 cells round Lou hold every seat he can sit on
const cellOf = (v: number): number => Math.floor(v / CELL);
const cellKey = (cx: number, cz: number): number => (cx + 2048) * 4096 + (cz + 2048);
const grid = new Map<number, SeatSpot[]>();
const rides = new WeakMap<SeatSpot, Rideable>();
/** The stools a streamed piece of the old map brought (movedFrame.ts): they leave with it. */
const owned = new Map<object, SeatSpot[]>();
let stoolsMade = 0;

/** Who wants to know when a stool is registered or taken (the world builder hooks the usable check up to it: seats.ts stays free of it). */
export interface StoolWatch {
  added(x: number, z: number): void;
  taken(x: number, z: number): void;
}
let watch: StoolWatch | null = null;
export function watchStools(w: StoolWatch | null): void {
  watch = w;
}

/** The world is being built again from nothing (the WorldBuilder constructor calls this). */
export function resetStools(): void {
  grid.clear();
  owned.clear();
  stoolsMade = 0;
}

/** The stools `owner` brought are gone (its district unloaded). Returns how many. */
export function dropStools(owner: object): number {
  const mine = owned.get(owner);
  if (!mine) return 0;
  owned.delete(owner);
  for (const s of mine) {
    const list = grid.get(cellKey(cellOf(s.x), cellOf(s.z)));
    const i = list ? list.indexOf(s) : -1;
    if (i >= 0) list!.splice(i, 1);
  }
  return mine.length;
}

export interface StoolSpec {
  kind?: 'stool' | 'chair';
  /** The floor under the seat (x, y, z), world metres. */
  x: number;
  y: number;
  z: number;
  /** The top of the seat above the floor, metres. */
  h: number;
  /** Which way Lou faces, rotation about Y (0 = south, +z). */
  yaw: number;
}

/** A stool or chair Lou can sit on (the watch hears of it: one that looks sittable has to be). Returns the seat; a second call at the same spot returns the first. */
export function addStool(spec: StoolSpec): SeatSpot {
  const f = movedFrame();
  if (f) {
    const [x, z] = f.at(spec.x, spec.z);
    const s = withMovedFrame(placedFrame(f.owner), () => putStool({ ...spec, x, y: spec.y + f.y, z, yaw: spec.yaw + f.yaw }));
    const mine = owned.get(f.owner);
    if (!mine) owned.set(f.owner, [s]);
    else if (!mine.includes(s)) mine.push(s);
    return s;
  }
  return putStool(spec);
}

function putStool(spec: StoolSpec): SeatSpot {
  const cx = cellOf(spec.x);
  const cz = cellOf(spec.z);
  const key = cellKey(cx, cz);
  let list = grid.get(key);
  if (!list) grid.set(key, (list = []));
  for (const o of list) if (Math.abs(o.x - spec.x) < 0.05 && Math.abs(o.z - spec.z) < 0.05 && Math.abs(o.y - spec.y) < 0.3) return o;
  const kind = spec.kind ?? 'stool';
  const s: SeatSpot = { id: `seat-${kind}-${++stoolsMade}`, kind, x: spec.x, y: spec.y, z: spec.z, h: spec.h, yaw: spec.yaw, furniture: true, exitBack: true };
  list.push(s);
  watch?.added(s.x, s.z);
  return s;
}

/** The stool or chair nearest to (x, y, z) that Lou can reach with [G], and how far it is; null when there is none. */
export function nearestStool(x: number, y: number, z: number): { seat: SeatSpot; d: number } | null {
  const cx = cellOf(x);
  const cz = cellOf(z);
  let best: SeatSpot | null = null;
  let bestD = Infinity;
  for (let i = cx - 1; i <= cx + 1; i++) {
    for (let j = cz - 1; j <= cz + 1; j++) {
      const list = grid.get(cellKey(i, j));
      if (!list) continue;
      for (const s of list) {
        const d = Math.hypot(s.x - x, s.y - y, s.z - z);
        if (d < TEXT[s.kind].radius && d < bestD) {
          bestD = d;
          best = s;
        }
      }
    }
  }
  return best ? { seat: best, d: bestD } : null;
}

/** Is there a registered stool or chair within `r` metres of (x, z) (floor ignored)? */
export function stoolAt(x: number, z: number, r = 0.3): boolean {
  const cx = cellOf(x);
  const cz = cellOf(z);
  for (let i = cx - 1; i <= cx + 1; i++) {
    for (let j = cz - 1; j <= cz + 1; j++) {
      const list = grid.get(cellKey(i, j));
      if (list) for (const s of list) if (Math.hypot(s.x - x, s.z - z) <= r) return true;
    }
  }
  return false;
}

/** Puts every stool and chair away and starts with none; what it returns puts them back and forgets the ones made meanwhile (the check counts a place by itself). */
export function setStoolsAside(): () => void {
  const lists = [...grid];
  const owners = [...owned];
  grid.clear();
  owned.clear();
  return () => {
    grid.clear();
    owned.clear();
    for (const [k, v] of lists) grid.set(k, v);
    for (const [k, v] of owners) owned.set(k, v);
  };
}

/** Every stool and chair registered so far (tests, the check). */
export function allStools(): SeatSpot[] {
  const out: SeatSpot[] = [];
  for (const list of grid.values()) out.push(...list);
  return out;
}

/**
 * Drawn guests are sitting on these spots (x, z, world metres): their stools are taken. Each is counted as scenery on purpose,
 * not as a seat that looks usable and is not. Returns how many seats were taken.
 */
export function occupyStools(guests: ReadonlyArray<{ x: number; z: number }>, r = 0.4): number {
  let n = 0;
  const f = movedFrame();
  if (f) {
    const moved = guests.map((g) => {
      const [x, z] = f.at(g.x, g.z);
      return { x, z };
    });
    return withMovedFrame(placedFrame(f.owner), () => takeStools(moved, r));
  }
  return takeStools(guests, r);
}

function takeStools(guests: ReadonlyArray<{ x: number; z: number }>, r: number): number {
  let n = 0;
  for (const g of guests) {
    const cx = cellOf(g.x);
    const cz = cellOf(g.z);
    for (let i = cx - 1; i <= cx + 1; i++) {
      for (let j = cz - 1; j <= cz + 1; j++) {
        const list = grid.get(cellKey(i, j));
        if (!list) continue;
        for (let k = list.length - 1; k >= 0; k--) {
          const s = list[k];
          if (Math.hypot(s.x - g.x, s.z - g.z) > r) continue;
          list.splice(k, 1);
          watch?.taken(s.x, s.z);
          n++;
        }
      }
    }
  }
  return n;
}

/** The Rideable for a stool or chair, made the first time Lou reaches for it. */
export function stoolRideable(s: SeatSpot, world: SeatWorld): Rideable {
  let r = rides.get(s);
  if (!r) rides.set(s, (r = seatRideable(s, s.id ?? 'seat-stool', world)));
  return r;
}

export function seatRideable(s: SeatSpot, id: string, world: SeatWorld): Rideable {
  const t = { ...TEXT[s.kind], ...(s.as && ROOM_TEXT[s.as]) };
  const lie = s.as === 'bed' || s.kind === 'lounger' || s.kind === 'cabana';
  // a lounger is long: Lou lies on it a little toward the head end, looking out over the pool
  // (read from `s` each time: a seat on a revolving bar has x, z and yaw that move)
  const back = lie ? 0.12 : 0;
  return {
    id,
    kind: 'seat',
    casual: true,
    serves: s.serves,
    pose: lie ? 'lounge' : 'sit',
    getUpOnMove: true,
    label: t.label,
    boardRadius: s.reach ?? t.radius,
    boardPoint: (out) => out.set(s.x, s.y, s.z),
    seat: (out) => out.set(s.x - Math.sin(s.yaw) * back, s.y + s.h, s.z - Math.cos(s.yaw) * back),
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
