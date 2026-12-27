// What is solid of an aircraft that stands somewhere (airportParked.ts), as boxes. Pure: the ramp's test drives a jet between them.
import type { AircraftKind } from '../world/parkedAircraft.ts';

/** A solid part in the aircraft's own metres: x0, x1, z0, z1, bottom, top. */
type Part = readonly [number, number, number, number, number, number];
const LINER: readonly Part[] = [
  ...[2, -6, -14, -22, -30].map((z): Part => [-1.9, 1.9, z - 4, z + 2, 0, 5.4]),
  ...[1, -1].flatMap((s): Part[] => [[s * 4.9 - 1.1, s * 4.9 + 1.1, -11.6, -7.6, 0.6, 2.9], [s * 9 - 2.4, s * 9 + 2.4, -17.5, -12.5, 2.4, 3.3], [s * 14 - 2.6, s * 14 + 2.6, -20, -16, 2.9, 3.9]]),
];
const JET: readonly Part[] = [[-1.2, 1.2, -9.6, 8.4, 0, 3.3], [-8.3, 8.3, -3.4, 0.4, 1, 1.9]];
const HELI: readonly Part[] = [[-1.25, 1.25, -2.2, 3, 0, 3.4], [-0.4, 0.4, -7.9, -2.2, 1.2, 3.9]];

const PARTS: Readonly<Record<AircraftKind, readonly Part[]>> = { liner: LINER, jet: JET, heli: HELI };
/** The boxes round an aircraft that stands at (x, z): x0, x1, z0, z1, bottom, top. */
export function boxesAt(kind: AircraftKind, x0: number, z0: number, yaw: number, scale: number): Array<[number, number, number, number, number, number]> {
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
  return PARTS[kind].map(([a, b, d, e, y0, y1]) => {
    const at = [[a, d], [b, d], [b, e], [a, e]].map(([x, z]) => [x0 + (x * c + z * n) * scale, z0 + (z * c - x * n) * scale]);
    const [xs, zs] = [at.map((p) => p[0]), at.map((p) => p[1])];
    return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), y0 * scale, y1 * scale];
  });
}
