// The address type (streaming PR 2a; plan: catsmoke-notes production-12-02/streaming-plan.md section 0.1 row 1, section 0.3 a-c, section 9).
//
// The world is going to be about 25 miles across (the whole valley is the target), but a float32, which is what the graphics
// chip holds a world position in, steps by 3.9 mm between neighbouring numbers at 40 miles. The 12-04 probes (plan section 0.3)
// measured what that does: shadows and baked geometry are fine out to 40 miles, but anything a shader derives from float32
// WORLD position (a world-space texture coordinate) swims by up to 2.8 px, and local position plus an offset is exact
// everywhere. So the rules for the real map, which this module makes cheap to follow, are:
//
//   1. A position outside a district is kept in DOUBLES (every JS number is one; nothing here narrows to float32).
//   2. A district has an ORIGIN, a point in the world. Its group sits at that origin and its geometry is baked RELATIVE to it, so
//      every vertex the chip holds is a small number (a district stays under `LOCAL_LIMIT_M` from its origin, where a float32
//      steps by at most 0.12 mm).
//   3. A position inside a district is an `Address`: the district's id plus an offset from its origin. World = origin + offset,
//      added in doubles, only when a world position is really needed (the camera, the focus points of the loader, a save file).
//   4. A floating origin (re-centring the whole world on the player) stays the FALLBACK: needed only if the camera itself proves
//      to lose precision, which the probe did not show out to 40 miles.
//
// Frame (FRAMES.md, lead ruling 12-04): world x grows east, z grows south, y is up, all in metres; the Welcome sign is at
// (-8, 3644). The numbers of that frame live once, in `src/world/realScale.ts` (PR 7); this module does not know them, it only
// does arithmetic on whatever frame it is given.
//
// What is NOT here (later PRs): tile ids and the registry (PR 2), the loader and its focus points (PR 2), the builder that bakes
// geometry relative to a frame (PR 2), the real ground function (PR 7 `R.y`, PR 11 terrain). A SAVED position is a world
// position (`Vec3`), never an address, so that a re-cut of the districts (plan rule 0.2.3) cannot break a save.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no
// player singleton, no import. Erasable TypeScript only (node strips the types, so the unit test imports this file directly).

/** A district's id: a hero district keeps its name ('mandalay-bay'); a generated tile is 'level/x/z' (PR 2). */
export type DistrictId = string;

/** A point, in metres. Used for world positions (the frame's x east, y up, z south) and for local offsets alike. */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Where a district sits in the world, in doubles. `y` is the ground height at the origin (0 while the world is flat). */
export interface DistrictFrame {
  readonly id: DistrictId;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A position as a district id plus an offset (metres) from that district's origin. Small numbers: see `isLocal`. */
export interface Address {
  readonly district: DistrictId;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Ground height in metres at world (x, z). `R.y` of PR 7 has this shape; until the terrain lands it is `flatGround`. */
export type GroundHeight = (x: number, z: number) => number;

/**
 * How far a district's content may reach from its origin, per axis, in metres (strictly under): 2,048 m = 2^11, so below it a
 * float32 steps by 2^-13 m (0.12 mm) or less, 32 times finer than at 40 miles (2^-8 m = 3.9 mm).
 * A quarter-mile tile reaches 202 m from its centre and the longest hero district about 650 m.
 */
export const LOCAL_LIMIT_M = 2048;

/** The ground until the terrain lands (PR 7 `R.y` flat in the compressed map, PR 11 a real DEM elsewhere). */
export const flatGround: GroundHeight = () => 0;

const finite = (what: string, v: number): number => {
  if (!Number.isFinite(v)) throw new Error(`address: ${what} is not a finite number (${v})`);
  return v;
};

/** The district at world (x, y, z). Throws on an empty id or a number that is not finite. */
export function makeFrame(id: DistrictId, x: number, y: number, z: number): DistrictFrame {
  if (typeof id !== 'string' || id === '') throw new Error('address: a district needs an id');
  return Object.freeze({ id, x: finite('x', x), y: finite('y', y), z: finite('z', z) });
}

/** The district at world (x, z), its origin standing on the ground there (y = `ground(x, z)`). */
export function frameOnGround(id: DistrictId, x: number, z: number, ground: GroundHeight = flatGround): DistrictFrame {
  return makeFrame(id, x, ground(x, z), z);
}

/** World position -> offset from the district's origin. Writes into `out` when given (so a per-frame caller allocates nothing). */
export function toLocal(frame: DistrictFrame, x: number, y: number, z: number, out: Vec3 = { x: 0, y: 0, z: 0 }): Vec3 {
  out.x = x - frame.x;
  out.y = y - frame.y;
  out.z = z - frame.z;
  return out;
}

/** Offset from the district's origin -> world position, added in doubles. */
export function toWorld(frame: DistrictFrame, x: number, y: number, z: number, out: Vec3 = { x: 0, y: 0, z: 0 }): Vec3 {
  out.x = frame.x + x;
  out.y = frame.y + y;
  out.z = frame.z + z;
  return out;
}

/** The address of world position (x, y, z) in this district. */
export function addressOf(frame: DistrictFrame, x: number, y: number, z: number): Address {
  return { district: frame.id, x: x - frame.x, y: y - frame.y, z: z - frame.z };
}

/** The world position of an address in its district. Throws if the address belongs to another district. */
export function worldOf(frame: DistrictFrame, a: Address, out: Vec3 = { x: 0, y: 0, z: 0 }): Vec3 {
  if (a.district !== frame.id) throw new Error(`address: ${a.district} is not in district ${frame.id}`);
  return toWorld(frame, a.x, a.y, a.z, out);
}

/**
 * The same place, addressed from another district. The two origins are subtracted first and the offset added to that, so the
 * result is as exact as doubles allow even when the districts are 40 miles apart and the offsets are millimetres.
 */
export function rebase(a: Address, from: DistrictFrame, to: DistrictFrame): Address {
  if (a.district !== from.id) throw new Error(`address: ${a.district} is not in district ${from.id}`);
  return { district: to.id, x: from.x - to.x + a.x, y: from.y - to.y + a.y, z: from.z - to.z + a.z };
}

/** Straight-line distance in metres between two addresses, each in its own district (one district or two, near or far). */
export function distanceBetween(fa: DistrictFrame, a: Address, fb: DistrictFrame, b: Address): number {
  if (a.district !== fa.id) throw new Error(`address: ${a.district} is not in district ${fa.id}`);
  if (b.district !== fb.id) throw new Error(`address: ${b.district} is not in district ${fb.id}`);
  const dx = fa.x - fb.x + (a.x - b.x);
  const dy = fa.y - fb.y + (a.y - b.y);
  const dz = fa.z - fb.z + (a.z - b.z);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/** Whether an offset is small enough for a float32 to step by 0.12 mm or less: every axis strictly inside `limit` metres. */
export function isLocal(a: Vec3, limit: number = LOCAL_LIMIT_M): boolean {
  return Math.abs(a.x) < limit && Math.abs(a.y) < limit && Math.abs(a.z) < limit;
}

/**
 * The spacing between two neighbouring float32 numbers near magnitude `m` (metres), i.e. the finest step the chip can hold a
 * coordinate of that size in: 2^-8 (3.9 mm) at 40 miles, 2^-13 (0.12 mm) just under the 2,048 m local limit.
 */
export function float32Step(m: number): number {
  const a = Math.abs(m);
  if (!(a >= 1.1754943508222875e-38)) return 2 ** -149; // zero and the subnormals: the step no longer scales with the exponent
  let e = Math.floor(Math.log2(a));
  if (2 ** e > a) e--; // log2 can round up at the edge of a power of two
  else if (2 ** (e + 1) <= a) e++;
  return 2 ** (e - 23);
}
