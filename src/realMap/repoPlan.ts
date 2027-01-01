// The repo man's work in numbers, nothing imported (repoMan.ts does it, checks/unit/repo.test.mjs asks it): how the truck goes round Lou's car in its lane,
// how the car comes round behind the truck and up the ramps onto the bed, and what he charges.
export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}
type Flat = Pick<Pose, 'x' | 'z' | 'yaw'>;

/** The truck (world/trucks2.ts buildTowTruck), along its own z: half its length, the top of the bed, its middle and its end, and the ramps down from there. */
export const TRUCK = { half: 5.5, wide: 1.3, bed: 1.46, mid: -1.55, end: -5.5, ramp: 4.2 } as const;
/** His call-out, on top of what was missed. */
export const FEE = 95;
/** How far before a car that stands in the lane he stops, to go round it. */
export const SHORT_M = 22;
/** Past this he gives up till the next month; this far from Lou, for this long, nobody sees him take it. */
export const GIVE_UP_S = 600;
export const AWAY = { m: 240, s: 75 } as const;

const smooth = (t: number): number => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

/** Where the middle of a car stands on the road behind the truck, its nose (or tail) to the ramps: along the truck's z. */
export const waitsAt = (half: number): number => TRUCK.end - TRUCK.ramp - half - 0.3;
/** How high the way up is, along the truck's z. */
const height = (z: number): number => TRUCK.bed * Math.max(0, Math.min(1, (z - TRUCK.end + TRUCK.ramp) / TRUCK.ramp));
/** A car of half this length with its middle at z of the truck: how high it sits there and how steeply, up toward the cab. */
export function onRamp(z: number, half: number): { y: number; up: number } {
  const w = Math.max(0.6, half * 0.6), a = height(z - w), b = height(z + w);
  return { y: (a + b) / 2, up: Math.atan2(b - a, 2 * w) };
}

/** How the truck passes a car in its lane: `s` metres on of `all`, this far to the left and its nose turned this much. It may be on its way round already, `had` metres to the left. */
const TURN_M = 11;
export function around(s: number, all: number, had = 0): { left: number; yaw: number } {
  const on = Math.min(TURN_M, all / 2), left = (q: number): number => (had > 1.5 ? had : had + (3.3 - had) * smooth(q / TURN_M)) * (1 - smooth((q - all + on) / on));
  return { left: left(s), yaw: Math.atan2(left(s + 0.1) - left(s - 0.1), 0.2) };
}
/** All the way from where it stopped, `ahead` metres behind the middle of a car of this half length, to where the car stands right for the ramps (a little further when it is beside the car by now: it has to be past it before it turns in). */
export const wholeWay = (ahead: number, half: number, had = 0): number => ahead - waitsAt(half) + (had > 1.5 ? 6 : 0);

/** What he can do from where he stopped: go round it (the car `ahead` of the middle of the truck and `right` of its line), load it from here, or try again. */
export function plan(truck: Flat, car: Flat, half: number, lane: boolean): 'round' | 'load' | 'no' {
  const dx = car.x - truck.x, dz = car.z - truck.z, [s, c] = [Math.sin(truck.yaw), Math.cos(truck.yaw)], ahead = dx * s + dz * c, right = dz * s - dx * c;
  if (Math.hypot(dx, dz) > 55) return 'no';
  if (lane && right > -1.5 && right < 4 && ahead < 38 && wholeWay(ahead, half) > 3 && (ahead > TRUCK.half + half + 4 || right > TRUCK.wide + 0.7)) return 'round';
  return clears(wayBehind(truck, car, half), truck, half) ? 'load' : 'no';
}
/** Does the car keep off the truck on its way behind it? */
export function clears(w: Way, truck: Flat, half: number): boolean {
  const [s, c] = [Math.sin(truck.yaw), Math.cos(truck.yaw)];
  for (let i = 0; i <= 40; i++) {
    const q = along(w, i / 40);
    for (const k of [-half, 0, half]) {
      const dx = q.x + Math.sin(q.yaw) * k - truck.x, dz = q.z + Math.cos(q.yaw) * k - truck.z, z = dx * s + dz * c, x = dx * c - dz * s;
      if (Math.abs(x) < TRUCK.wide + 1.1 && z > TRUCK.end - 0.5 && z < TRUCK.half + 0.5) return false;
    }
  }
  return true;
}

/** The car's own way from where it stands to behind the truck: it drives forward, or backs up if the truck is behind it. */
export interface Way {
  p: readonly [number, number][];
  back: boolean;
  len: number;
}
export function wayBehind(truck: Flat, car: Flat, half: number): Way {
  const f = [Math.sin(truck.yaw), Math.cos(truck.yaw)], z = waitsAt(half), end: [number, number] = [truck.x + f[0] * z, truck.z + f[1] * z];
  const dx = end[0] - car.x, dz = end[1] - car.z, d = Math.hypot(dx, dz), own = [Math.sin(car.yaw), Math.cos(car.yaw)];
  const back = d < 1 ? own[0] * f[0] + own[1] * f[1] < 0 : own[0] * dx + own[1] * dz < 0, s = back ? -1 : 1, k = d * 0.42;
  const p: [number, number][] = [[car.x, car.z], [car.x + own[0] * s * k, car.z + own[1] * s * k], [end[0] - f[0] * k, end[1] - f[1] * k], end];
  let len = 0;
  for (let i = 0, q = p[0]; i < 24; i++) {
    const n = bend(p, (i + 1) / 24);
    len += Math.hypot(n[0] - q[0], n[1] - q[1]);
    q = [n[0], n[1]];
  }
  return { p, back, len };
}
function bend(p: readonly [number, number][], t: number): [number, number, number, number] {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t, e = 3 * u * u, g = 6 * u * t, h = 3 * t * t;
  const at = (i: 0 | 1): number => a * p[0][i] + b * p[1][i] + c * p[2][i] + d * p[3][i];
  const to = (i: 0 | 1): number => e * (p[1][i] - p[0][i]) + g * (p[2][i] - p[1][i]) + h * (p[3][i] - p[2][i]);
  return [at(0), at(1), to(0), to(1)];
}
/** The car `t` of the way (0 to 1), and which way it points. */
export function along(w: Way, t: number): Flat {
  const [x, z, dx, dz] = bend(w.p, Math.max(0, Math.min(1, t)));
  return { x, z, yaw: Math.atan2(dx, dz) + (w.back ? Math.PI : 0) };
}
