// The helicopter tour on `?map=real`, as numbers: up from Maverick's pad beside the private terminal, over the Welcome sign and up the west side of the Strip,
// round the Strat, once about downtown, and back down the east side past the Sphere, the High Roller and the MGM. Pure, for the tests (heliTour.ts flies it).
import { CatmullRomCurve3, Vector3 } from 'three';
import { TOUR_PAD } from './airportHallFacts.ts';

/** What the pilot says on the way, from the point it is written beside. */
const WAY: ReadonlyArray<readonly [number, number, number, string?]> = [
  [124, 14, 3991], [96, 24, 3978], [40, 52, 3890, 'the Welcome to Las Vegas sign, under us'], [-60, 96, 3680], [-150, 136, 3400],
  [-190, 172, 2950, 'Mandalay Bay and the Luxor pyramid, on the left'], [-120, 190, 2400], [-90, 200, 1950, 'Excalibur, and New York-New York with its coaster'], [-80, 206, 1450],
  [-75, 212, 950, 'the Eiffel Tower at Paris, on the right'], [-90, 216, 450, 'the Bellagio fountains, below us'], [-60, 222, 0, 'Caesars Palace, on the left'], [-90, 232, -500, 'the Guitar Hotel, 660 feet of it'],
  [30, 240, -1000, 'Treasure Island and its ships'], [230, 242, -1500, 'the Wynn and Encore, on the right'], [520, 246, -2050, 'Resorts World, on the left'], [860, 262, -2700, 'Circus Circus and the Fontainebleau, on the right'],
  [1120, 300, -3250, 'the Strat, 1,149 feet: we go round it'], [1330, 330, -3780], [1620, 300, -4120], [2000, 230, -4600, 'downtown, straight ahead'], [2280, 200, -5250], [2350, 192, -5850, 'Fremont Street and its canopy'],
  [2390, 190, -6390], [2690, 188, -6740], [3130, 184, -6740], [3440, 180, -6420], [3480, 178, -5920, 'the Fremont East side'], [3280, 180, -5350], [2860, 186, -4600, 'back down the other side'], [2250, 200, -3500], [1900, 190, -2600, 'the Convention Center and its tunnels'],
  [1560, 178, -1700], [1330, 168, -1120, 'the Sphere, on the right'], [1210, 160, -620], [900, 176, -180, 'the High Roller, 550 feet across'], [620, 184, 350], [520, 180, 900], [500, 172, 1450, 'the MGM Grand, on the right'],
  [470, 150, 2050], [420, 118, 2650, 'the airport on the left: we stay low'], [360, 92, 3200], [270, 60, 3640, 'the base, straight ahead'], [190, 30, 3880], [140, 16, 3975], [124, 13, 3991],
];

export const TOUR = {
  /** Belts on, the rotor winding up; then straight up for this long. */
  belts: 7,
  rise: 5,
  cruise: 58,
  /** Metres it takes to get to that, and to lose it again. */
  gain: 420,
  lose: 620,
  down: 8,
} as const;

const curve = new CatmullRomCurve3(WAY.map(([x, y, z]) => new Vector3(x, y, z)), false, 'centripetal');
const N = 4000;
const at: Vector3[] = [];
/** Metres along it, and seconds, at each of the N + 1 points. */
const metres = new Float64Array(N + 1);
const seconds = new Float64Array(N + 1);
for (let i = 0; i <= N; i++) at.push(curve.getPoint(i / N));
for (let i = 1; i <= N; i++) metres[i] = metres[i - 1] + at[i].distanceTo(at[i - 1]);
export const TOUR_M = metres[N];
const speedAt = (m: number): number => {
  const ease = (u: number): number => Math.sqrt(Math.min(1, Math.max(0, u)));
  return Math.max(2.2, TOUR.cruise * Math.min(ease(m / TOUR.gain), ease((TOUR_M - m) / TOUR.lose)));
};
for (let i = 1; i <= N; i++) seconds[i] = seconds[i - 1] + (metres[i] - metres[i - 1]) / speedAt((metres[i] + metres[i - 1]) / 2);
const FLY_S = seconds[N];
/** All of it (s). */
export const TOUR_S = TOUR.belts + TOUR.rise + FLY_S + TOUR.down;

export interface TourPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** As three.js turns them: nose down, and left side up, are more than 0. */
  pitch: number;
  roll: number;
  speed: number;
  /** The rotor, 0 to 1. */
  power: number;
  says: string;
  phase: 'pad' | 'belts' | 'up' | 'tour' | 'down' | 'over';
}
export const newTourPose = (): TourPose => ({ x: TOUR_PAD.x, y: 0, z: TOUR_PAD.z, yaw: TOUR_PAD.yaw, pitch: 0, roll: 0, speed: 0, power: 0.2, says: '', phase: 'pad' });

const smooth = (u: number): number => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};
/** Which point of the line it is at after `t` seconds of flying. */
function indexAt(t: number): number {
  let [lo, hi] = [0, N];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (seconds[mid] <= t) lo = mid;
    else hi = mid;
  }
  return lo + Math.min(1, Math.max(0, (t - seconds[lo]) / Math.max(1e-6, seconds[hi] - seconds[lo])));
}
const read = (i: number, out: Vector3): Vector3 => {
  const k = Math.min(N - 1, Math.max(0, Math.floor(i)));
  return out.lerpVectors(at[k], at[k + 1], Math.min(1, Math.max(0, i - k)));
};
const [here, ahead, behind] = [new Vector3(), new Vector3(), new Vector3()];
const yawAt = (t: number): number => {
  read(indexAt(t + 1.2), ahead);
  read(indexAt(Math.max(0, t - 0.6)), behind);
  return Math.atan2(ahead.x - behind.x, ahead.z - behind.z);
};
const turnBetween = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** Which of WAY it has come past: the sentences go by it. */
const wayMetres = WAY.map((_, k) => metres[Math.round((k / (WAY.length - 1)) * N)]);

/** Where it is `s` seconds after he got in (less than 0: it waits on its pad). */
export function tourAt(s: number, out: TourPose): TourPose {
  const t = s - TOUR.belts - TOUR.rise;
  const first = WAY[0];
  out.pitch = out.roll = out.speed = 0;
  out.says = '';
  out.power = s < 0 ? 0.2 : 0.2 + 0.8 * smooth(s / (TOUR.belts - 1));
  if (t < 0) {
    const u = smooth((s - TOUR.belts) / TOUR.rise);
    [out.x, out.y, out.z] = [first[0], s < TOUR.belts ? 0 : first[1] * u, first[2]];
    out.yaw = TOUR_PAD.yaw + turnBetween(TOUR_PAD.yaw, yawAt(0)) * smooth((s - TOUR.belts - 1) / (TOUR.rise - 1));
    out.phase = s < 0 ? 'pad' : s < TOUR.belts ? 'belts' : 'up';
    return out;
  }
  if (t >= FLY_S) {
    const last = WAY[WAY.length - 1];
    const u = Math.min(1, (t - FLY_S) / (TOUR.down - 2));
    [out.x, out.y, out.z] = [last[0], last[1] * (1 - u * (2 - u)), last[2]];
    out.yaw = yawAt(FLY_S) + turnBetween(yawAt(FLY_S), TOUR_PAD.yaw) * smooth((t - FLY_S) / (TOUR.down - 3));
    out.phase = s >= TOUR_S ? 'over' : 'down';
    return out;
  }
  const i = indexAt(t);
  read(i, here);
  [out.x, out.y, out.z] = [here.x, here.y, here.z];
  const k = Math.min(N - 1, Math.floor(i));
  const m = metres[k] + (metres[k + 1] - metres[k]) * (i - k);
  out.speed = speedAt(m);
  out.yaw = yawAt(t);
  // it leans into its turns, and nose down as it gains speed
  const turning = turnBetween(yawAt(t - 0.5), yawAt(t + 0.5));
  out.roll = -Math.atan((out.speed * turning) / 9.81) * 0.8;
  out.pitch = 0.05 * (out.speed / TOUR.cruise) + (speedAt(m + 15) - speedAt(Math.max(0, m - 15))) * 0.012;
  for (let q = 0; q < WAY.length; q++) if (WAY[q][3] && m > wayMetres[q] - 220 && m < wayMetres[q] + 330) out.says = WAY[q][3]!;
  out.phase = 'tour';
  return out;
}
