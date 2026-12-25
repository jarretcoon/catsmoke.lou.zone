// The gondolas' way round the canal before the Venetian (heroVenetianGondolas.ts), world metres: plain numbers, for the ride and for its test.
/** The loop's middle line: two straights and two half circles. */
export const LOOP = { west: 160.5, east: 172.5, south: -800, north: -834 } as const;
const R = (LOOP.east - LOOP.west) / 2;
const SIDE = LOOP.south - LOOP.north;
const TURN = Math.PI * R;
export const LOOP_M = 2 * SIDE + 2 * TURN;
/** Where the landing is along it. */
export const DOCK_Z = -818;
const DOCK_S = LOOP.south - DOCK_Z;
/** Seconds a boat lies still at either end of its half, and seconds it takes from one to the other. */
const REST = 9;
const ROW = 31;

/** A place on the loop, `s` metres from the south end of the west side, northward. `yaw`: the way the bow looks (0 is +z). */
export function onLoop(s: number): { x: number; z: number; yaw: number } {
  s = ((s % LOOP_M) + LOOP_M) % LOOP_M;
  if (s < SIDE) return { x: LOOP.west, z: LOOP.south - s, yaw: Math.PI };
  s -= SIDE;
  if (s < TURN) {
    const a = s / R;
    return { x: LOOP.west + R - Math.cos(a) * R, z: LOOP.north - Math.sin(a) * R, yaw: Math.PI - a };
  }
  s -= TURN;
  if (s < SIDE) return { x: LOOP.east, z: LOOP.north + s, yaw: 0 };
  s -= SIDE;
  const a = s / R;
  return { x: LOOP.east - R + Math.cos(a) * R, z: LOOP.south + Math.sin(a) * R, yaw: -a };
}

/** Where the first boat is after `t` seconds, and how hard it is being rowed. The second is half a loop on. */
export function boatAt(t: number): { s: number; going: number; docked: 0 | 1 | null; left: number } {
  const half = REST + ROW;
  const n = Math.floor(t / half);
  const u = t - n * half;
  const k = Math.max(0, (u - REST) / ROW);
  // off gently, on gently
  const e = 0.12;
  const go = k < e ? (k * k) / (2 * e) : k > 1 - e ? 1 - e - ((1 - k) * (1 - k)) / (2 * e) : k - e / 2;
  return {
    s: DOCK_S + (n + go / (1 - e)) * (LOOP_M / 2),
    going: u < REST ? 0 : Math.min(1, k / e, (1 - k) / e),
    docked: u < REST ? ((((n % 2) + 2) % 2) as 0 | 1) : null,
    left: Math.max(0, REST - u),
  };
}
