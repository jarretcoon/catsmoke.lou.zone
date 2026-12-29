import type { PlatformBox } from './world/builder';

/**
 * How Lou moves through the world's boxes: the one place the walls, steps, floors and ceilings are worked out.
 * main.ts calls it every frame; the walkability check (src/world/walkCheck.ts) calls the very same function,
 * so the check can never disagree with the game about where the cat can go.
 * Nothing here touches three.js, the DOM or the game's state, so it also runs in plain Node.
 */

/** Lou's radius for walls (m). */
export const CAT_RADIUS = 0.28;
/** His head is this far in front of his middle, and this big round (m): his body's radius alone let it into whatever he walked up to. */
export const HEAD_AHEAD = 0.62;
export const HEAD_RADIUS = 0.16;
/** How tall Lou is for ceilings (m): a box whose underside is lower than this above his feet is in his way. */
export const CAT_HEAD = 0.65;
/** The tallest step he walks up without jumping (m) for walls; floors snap him up 0.58 m. */
export const CAT_STEP = 0.56;
const FLOOR_SNAP = 0.58;
/** On real ground (a slope, not a flat floor) he stays on it down a descent of up to this much a step (m), instead of dropping off it in small hops. */
const GROUND_STICK = 0.3;
/** A closed building's box is no floor for him, but what is this broad and this high (m) he can only have come down on from the air (realMap/flying.ts): that is a roof. */
const ROOF_BROAD_M = 2.5;
const ROOF_HIGH_M = 4;
const isRoof = (y: number, b: PlatformBox): boolean => y >= b.topY - 0.05 && b.topY > ROOF_HIGH_M && b.maxX - b.minX > ROOF_BROAD_M && b.maxZ - b.minZ > ROOF_BROAD_M;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const overlapsXZ = (x: number, z: number, r: number, b: PlatformBox) => x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ;

/**
 * Moves `pos` by `vel * dt` against `cols` and returns the height of the floor under Lou afterwards
 * (0 = street level, or `ground` when a ground is given); the caller lands him when `pos.y <= floor`.
 *   - walls and boxes taller than a step stop him sideways (x, then z), and cancel that axis' speed;
 *   - he stands on any non-wall box whose top is within 0.58 m above his feet;
 *   - a box overhead stops a jump at his head (he used to be shoved out sideways through whatever was next to it,
 *     which could throw him over a wall and onto a roof he could not leave: the Sphere atrium ceiling, 12-03).
 *   - `ground` answers the height of the bare ground at a point (terrain PR 11b-2, `?terrain=`): it is asked where he ends up after the sideways moves, the
 *     floor is at least that, and walking downhill he stays on it (GROUND_STICK). Leave it out for the flat world (every district today), and nothing here changes.
 */
export function moveCat(pos: Vec3, vel: Vec3, dt: number, cols: readonly PlatformBox[], ground?: (x: number, z: number) => number): number {
  const radius = CAT_RADIUS;
  pos.x += vel.x * dt;
  for (const box of cols) {
    if (pos.y + CAT_HEAD <= box.minY || box.minY > pos.y + 3) continue;
    if (overlapsXZ(pos.x, pos.z, radius, box)) {
      const canStep = box.topY <= pos.y + CAT_STEP && !box.isWall;
      if (!canStep && pos.y < box.topY - 0.05) {
        if (vel.x > 0) pos.x = box.minX - radius - 0.001;
        else if (vel.x < 0) pos.x = box.maxX + radius + 0.001;
        vel.x = 0;
      }
    }
  }
  pos.z += vel.z * dt;
  for (const box of cols) {
    if (pos.y + CAT_HEAD <= box.minY || box.minY > pos.y + 3) continue;
    if (overlapsXZ(pos.x, pos.z, radius, box)) {
      const canStep = box.topY <= pos.y + CAT_STEP && !box.isWall;
      if (!canStep && pos.y < box.topY - 0.05) {
        if (vel.z > 0) pos.z = box.minZ - radius - 0.001;
        else if (vel.z < 0) pos.z = box.maxZ + radius + 0.001;
        vel.z = 0;
      }
    }
  }
  const gy = ground ? ground(pos.x, pos.z) : undefined;
  let floorY = gy ?? 0;
  for (const box of cols) {
    if (box.isWall && !isRoof(pos.y, box)) continue;
    if (overlapsXZ(pos.x, pos.z, radius * 0.85, box) && pos.y >= box.topY - FLOOR_SNAP && box.topY > floorY) floorY = box.topY;
  }
  if (gy !== undefined && floorY === gy && vel.y <= 0 && pos.y > gy && pos.y - gy < GROUND_STICK) pos.y = gy;
  const headBefore = pos.y + CAT_HEAD;
  pos.y += vel.y * dt;
  if (vel.y > 0) {
    // A box that was wholly above his head and that his head now reaches: stop the rise at its underside.
    for (const box of cols) {
      if (box.minY >= headBefore - 0.001 && box.minY < pos.y + CAT_HEAD && overlapsXZ(pos.x, pos.z, radius, box)) {
        pos.y = box.minY - CAT_HEAD;
        vel.y = 0;
      }
    }
  }
  return floorY;
}

/** What is drawn further out than what is solid (streaming/drawnWalls.ts). */
export interface Drawn {
  facing(x: number, z: number, dx: number, dz: number, ahead: number, out: { x: number; z: number; nx: number; nz: number }): boolean;
}
/** Upright walls at any slant (world/raisedRoads.ts). */
export interface Slants {
  push(x: number, z: number, from: number, to: number, radius: number, out: { x: number; z: number }): boolean;
}
const shove = { x: 0, z: 0 };
/** A pilaster or a plinth reaches at most this far out of the box it stands on (m). */
const PROUD_M = 1;
const face = { x: 0, z: 0, nx: 0, nz: 0 };

/** Would his body stand in this box (one he can't step on)? */
const blocks = (x: number, y: number, z: number, r: number, b: PlatformBox) =>
  y + CAT_HEAD > b.minY && y < b.topY - 0.05 && (b.isWall || b.topY > y + CAT_STEP) && overlapsXZ(x, z, r, b);

/**
 * The first of `spots` that he gets to from `from` in a straight line with nothing solid on the way; the first of all when every one is walled off.
 * For where he hops out of a car: beside a wall that is only as thick as a line, the wrong side of the car is the wrong side of the wall.
 */
export function openSpot<T extends Vec3>(from: Vec3, spots: readonly T[], cols: readonly PlatformBox[], slants?: Slants): T {
  const free = (to: Vec3): boolean => {
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.25);
    for (let i = 0; i <= steps; i++) {
      const x = from.x + ((to.x - from.x) * i) / steps;
      const z = from.z + ((to.z - from.z) * i) / steps;
      if (cols.some((b) => blocks(x, from.y, z, CAT_RADIUS, b)) || slants?.push(x, z, from.y + CAT_STEP, from.y + CAT_HEAD, CAT_RADIUS, shove)) return false;
    }
    return true;
  };
  return spots.find(free) ?? spots[0];
}

/** The highest box top under his feet (minus infinity with none). */
function footing(x: number, y: number, z: number, cols: readonly PlatformBox[]): number {
  let top = -Infinity;
  for (const b of cols) if (!b.isWall && y >= b.topY - FLOOR_SNAP && b.topY > top && overlapsXZ(x, z, CAT_RADIUS * 0.85, b)) top = b.topY;
  return top;
}

/**
 * How far back (x and z, m) Lou has to be drawn for his head to stay out of what he faces, into `out`; zeros with nothing in the way.
 * Only the drawing: where he is and where he can go stay `moveCat`'s alone, so no corner, stair or gap can hold him by his nose.
 * As far as there is room: not into something behind him, and not over the edge of what he stands on.
 */
export function headRoom(pos: Vec3, yaw: number, cols: readonly PlatformBox[], out: { x: number; z: number }, drawn?: Drawn, slants?: Slants): { x: number; z: number } {
  out.x = 0;
  out.z = 0;
  const dirX = Math.sin(yaw);
  const dirZ = Math.cos(yaw);
  const ax = dirX * HEAD_AHEAD;
  const az = dirZ * HEAD_AHEAD;
  // his head, or his neck: a thin wall can be between the two
  const inside = (dx: number, dz: number, b: PlatformBox) =>
    blocks(pos.x + dx + ax, pos.y, pos.z + dz + az, HEAD_RADIUS, b) || blocks(pos.x + dx + ax / 2, pos.y, pos.z + dz + az / 2, HEAD_RADIUS, b);
  const met = cols.some((b) => inside(0, 0, b));
  // the stone in front of a solid wall: only with something solid behind it, or he would hang back from what he can walk through
  const [px, pz] = [pos.x + ax + dirX * PROUD_M * 0.5, pos.z + az + dirZ * PROUD_M * 0.5];
  const near = HEAD_RADIUS + PROUD_M * 0.5;
  const proud = !!drawn && Math.abs(pos.y) < 0.5 && (cols.some((b) => blocks(px, pos.y, pz, near, b)) || !!slants?.push(px, pz, pos.y + CAT_STEP, pos.y + CAT_HEAD, near, shove));
  if (!met && !proud) return out;
  // on a stair the steps ahead are higher than his head's place now, and he goes up with them
  const stands = footing(pos.x, pos.y, pos.z, cols);
  if (footing(pos.x + dirX * CAT_RADIUS, pos.y, pos.z + dirZ * CAT_RADIUS, cols) > Math.max(stands, pos.y) + 0.05) return out;
  let backX = 0;
  let backZ = 0;
  for (const b of cols) {
    if (!inside(backX, backZ, b)) continue;
    const hx = pos.x + ax + backX;
    const hz = pos.z + az + backZ;
    // back to the side of the box that his body is on; round a corner, whichever way is shorter
    const dx = pos.x <= b.minX ? b.minX - HEAD_RADIUS - hx : pos.x >= b.maxX ? b.maxX + HEAD_RADIUS - hx : 0;
    const dz = pos.z <= b.minZ ? b.minZ - HEAD_RADIUS - hz : pos.z >= b.maxZ ? b.maxZ + HEAD_RADIUS - hz : 0;
    if (dx && (!dz || Math.abs(dx) <= Math.abs(dz))) backX += dx;
    else backZ += dz;
  }
  if (proud) {
    for (let i = 0; i < 2; i++) {
      if (!drawn!.facing(pos.x + backX, pos.z + backZ, dirX, dirZ, HEAD_AHEAD + HEAD_RADIUS, face)) break;
      const deep = HEAD_RADIUS - ((pos.x + ax + backX - face.x) * face.nx + (pos.z + az + backZ - face.z) * face.nz);
      if (deep <= 0.001) break;
      backX += face.nx * deep;
      backZ += face.nz * deep;
    }
  }
  for (const part of [1, 0.75, 0.5, 0.25]) {
    const x = pos.x + backX * part;
    const z = pos.z + backZ * part;
    if (cols.some((b) => blocks(x, pos.y, z, CAT_RADIUS - 0.02, b)) || footing(x, pos.y, z, cols) < stands - 0.05) continue;
    out.x = backX * part;
    out.z = backZ * part;
    break;
  }
  return out;
}

/** How far round its middle a `NearSolids` list reaches (m), and how far from it something may be asked about. */
const NEAR_REACH_M = 48;
const NEAR_ASK_M = 32;
/** Boxes come, go and move: the list is made afresh after this many questions (a few frames). */
const NEAR_ASKS = 12;
/** The list is picked from a wider one, which reaches this far (m) and is made afresh from the whole map only after so many pickings, or when boxes come or go. */
const WIDE_REACH_M = 200;
const WIDE_PICKS = 60;

/** The boxes of `from` within `reach` of a place, into `to`. */
function pick(from: readonly PlatformBox[], x: number, z: number, reach: number, to: PlatformBox[]): void {
  to.length = 0;
  for (const c of from) if (c.maxX >= x - reach && c.minX <= x + reach && c.maxZ >= z - reach && c.minZ <= z + reach) to.push(c);
}

/** The solid boxes around one place. The whole map has tens of thousands, and Lou and his camera ask about them several times a frame. */
export class NearSolids {
  private readonly near: PlatformBox[] = [];
  private readonly wide: PlatformBox[] = [];
  private wideX = Infinity;
  private wideZ = Infinity;
  private picks = 0;
  private from: readonly PlatformBox[] | null = null;
  private count = -1;
  private x = 0;
  private z = 0;
  private asks = 0;

  /** Every box of `all` that can touch the way from a to b (and some more); `all` itself when that way is too long for the list. */
  along(all: readonly PlatformBox[], ax: number, az: number, bx = ax, bz = az): readonly PlatformBox[] {
    if (Math.max(Math.abs(bx - ax), Math.abs(bz - az)) > NEAR_ASK_M) return all;
    const { x, z } = this;
    const far = Math.max(Math.abs(ax - x), Math.abs(az - z), Math.abs(bx - x), Math.abs(bz - z));
    if (this.from !== all || this.count !== all.length || ++this.asks > NEAR_ASKS || !(far <= NEAR_ASK_M)) this.gather(all, ax, az);
    return this.near;
  }

  private gather(all: readonly PlatformBox[], x: number, z: number): void {
    // (a box that moves goes far less than the wide list's margin before it is made again)
    const room = (WIDE_REACH_M - NEAR_REACH_M) / 2;
    if (this.from !== all || this.count !== all.length || ++this.picks > WIDE_PICKS || !(Math.max(Math.abs(x - this.wideX), Math.abs(z - this.wideZ)) <= room)) {
      pick(all, x, z, WIDE_REACH_M, this.wide);
      this.wideX = x;
      this.wideZ = z;
      this.picks = 0;
    }
    this.from = all;
    this.count = all.length;
    this.x = x;
    this.z = z;
    this.asks = 0;
    pick(this.wide, x, z, NEAR_REACH_M, this.near);
  }
}
