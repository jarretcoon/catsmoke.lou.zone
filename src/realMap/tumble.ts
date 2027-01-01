// A car against the people who walk in the road without being part of the crowd: the 911 crews (rescue.ts) and Repo Ray (repoMan.ts). They go down on their back, lie there and get up.

/** What Lou drives, as far as somebody in front of it is concerned. */
export interface Hitting {
  readonly mesh: { readonly position: { readonly x: number; readonly y: number; readonly z: number }; readonly rotation: { readonly y: number } };
  readonly speed: number;
  readonly halfLen: number;
  readonly halfWidth?: number;
}
/** Seconds from the hit until he is back on his feet. */
export const DOWN_S = 5;
/** Slower than this a car only pushes, metres a second. */
const HARD = 3.5;

/** Whether the car is upon somebody who stands at `at`. */
export function upon(car: Hitting | null | undefined, at: { x: number; y: number; z: number }): boolean {
  if (!car || Math.abs(car.speed) <= HARD) return false;
  const p = car.mesh.position, yaw = car.mesh.rotation.y, dx = at.x - p.x, dz = at.z - p.z;
  return Math.abs(at.y - p.y) < 1.5 && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) < car.halfLen + 0.3 && Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < (car.halfWidth ?? 0.95) + 0.35;
}

/** How far down he is, 0 standing to 1 flat, with `left` seconds to go of DOWN_S. */
export const lying = (left: number): number => Math.max(0, Math.min(1, (DOWN_S - left) * 4, left * 1.6));
