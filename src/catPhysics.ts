import type { PlatformBox } from './world/builder';

/**
 * How Lou moves through the world's boxes: the one place the walls, steps, floors and ceilings are worked out.
 * main.ts calls it every frame; the walkability check (src/world/walkCheck.ts) calls the very same function,
 * so the check can never disagree with the game about where the cat can go.
 * Nothing here touches three.js, the DOM or the game's state, so it also runs in plain Node.
 */

/** Lou's radius for walls (m). */
export const CAT_RADIUS = 0.28;
/** How tall Lou is for ceilings (m): a box whose underside is lower than this above his feet is in his way. */
export const CAT_HEAD = 0.65;
/** The tallest step he walks up without jumping (m) for walls; floors snap him up 0.58 m. */
export const CAT_STEP = 0.56;
const FLOOR_SNAP = 0.58;
/** On real ground (a slope, not a flat floor) he stays on it down a descent of up to this much a step (m), instead of dropping off it in small hops. */
const GROUND_STICK = 0.3;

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
    if (box.isWall) continue;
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
