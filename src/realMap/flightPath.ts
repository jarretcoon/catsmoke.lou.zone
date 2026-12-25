// The sightseeing flight on `?map=real`, as numbers: back from Gate A20, off runway 19L to the south, round to the right and up the west side of the Strip past
// the Strat, round downtown, back down the east side and onto 19R. The Strip is out of the right-hand windows both ways. Pure, for the tests: stripFlight.ts
// flies the jet along it.
import { CatmullRomCurve3, Vector3 } from 'three';

/** The stand's line, from where the nose wheel stands back to the taxiway (data/osm/airport.json, stand A20). The nose points at the terminal. */
export const GATE: ReadonlyArray<readonly [number, number]> = [[1761.7, 3092.13], [1763.82, 3046.25], [1767.09, 3040.28], [1769.47, 3034.28], [1770.82, 3027.29], [1770.59, 3021.65]];
/** Runway 19L from its north end, and 19R from its own (the same file). */
const OFF = [[1722.02, 1810.54], [466.83, 4512.34]] as const;
const ON = [[1461.73, 1691.19], [207.37, 4391.72]] as const;

export const FLIGHT = {
  /** Seconds at the gate with the doors closing, then pushed back at PUSH_V until the picture has gone dark. */
  doors: 5,
  push: 9,
  pushV: 2.4,
  /** How long it takes to get dark, and light again on the runway. */
  dark: 0.6,
  /** Standing on the runway before the brakes go off. */
  hold: 2.5,
  /** Metres from the runway's end where it stands. */
  from: 60,
  rotate: 76,
  cruise: 90,
  final: 69,
  /** It is over once it has slowed to this. */
  taxi: 24,
  high: 345,
} as const;

const G = 9.81;
const DS = 10;
const unit = (r: typeof OFF | typeof ON): [number, number] => {
  const [dx, dz] = [r[1][0] - r[0][0], r[1][1] - r[0][1]];
  const l = Math.hypot(dx, dz);
  return [dx / l, dz / l];
};
const smooth = (a: number, b: number, v: number): number => {
  const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

export type Phase = 'doors' | 'pushback' | 'hold' | 'takeoff' | 'climb' | 'strip' | 'downtown' | 'return' | 'final' | 'landing' | 'over';

export interface Pose {
  /** Where the main wheels are, or would be. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Nose up, and rolled to the right. */
  pitch: number;
  bank: number;
  /** 0 up to 1 down. */
  gear: number;
  thrust: number;
  /** Metres a second. */
  speed: number;
  phase: Phase;
  dark: number;
}

/** The way through the air, looked up by distance: a row every DS metres. */
interface Track {
  n: number;
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  v: Float64Array;
  t: Float64Array;
  yaw: Float64Array;
  bank: Float64Array;
  lift: number;
  touch: number;
  downtown: [number, number];
}

function average(a: Float64Array, by: number, from: number, to: number): Float64Array {
  const sum = new Float64Array(a.length + 1);
  for (let i = 0; i < a.length; i++) sum[i + 1] = sum[i] + a[i];
  return a.map((v, i) => {
    const r = Math.min(by, i - from, to - i); // less and less towards the ends, so they stay where they are
    return r <= 0 ? v : (sum[i + r + 1] - sum[i - r]) / (2 * r + 1);
  });
}

function survey(): Track {
  const [ux, uz] = unit(OFF);
  const [wx, wz] = unit(ON);
  const off = (s: number): [number, number] => [OFF[0][0] + ux * (FLIGHT.from + s), OFF[0][1] + uz * (FLIGHT.from + s)];
  const on = (s: number): [number, number] => [ON[0][0] + wx * s, ON[0][1] + wz * s];
  const points: Array<[number, number]> = [
    off(0), off(700), off(1400), off(2100), off(2700),
    [250, 4760], [-700, 5130], [-1640, 4720], [-1990, 3770], [-1780, 2850], [-1250, 1950], [-880, 1000], [-700, 0], // round to the right, and up past Mandalay Bay and Caesars
    [-430, -1050], [60, -2050], [600, -3000], [1080, -3950], [1420, -4850], [1600, -5700], // along the bend, the Strat on the right
    [1990, -6620], [2880, -7110], [3830, -6820], [4330, -5950], // round Fremont Street
    [4180, -4950], [3680, -3950], [3080, -2900], [2550, -1800], [2190, -750], // back, behind the Sphere
    on(-1500), on(-1000), on(-500), on(0), on(500), on(1000), on(1500), on(2000),
  ];
  const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal');
  curve.arcLengthDivisions = 4000;
  const len = curve.getLength();
  const n = Math.floor(len / DS) + 1;
  let x = new Float64Array(n);
  let z = new Float64Array(n);
  const p = new Vector3();
  for (let i = 0; i < n; i++) {
    curve.getPointAt((i * DS) / len, p);
    x[i] = p.x;
    z[i] = p.z;
  }
  // the bends grow and fade slowly, as they are flown: averaged between the two runways
  const near = (at: readonly [number, number]): number => {
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.hypot(x[i] - at[0], z[i] - at[1]) < Math.hypot(x[best] - at[0], z[best] - at[1])) best = i;
    return best;
  };
  const leaves = near(off(2100));
  const joins = near(on(-600));
  for (let k = 0; k < 3; k++) {
    x = average(x, 32, leaves, joins) as Float64Array<ArrayBuffer>;
    z = average(z, 32, leaves, joins) as Float64Array<ArrayBuffer>;
  }
  const s = new Float64Array(n);
  for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
  const lift = near(off(1180));
  const touch = near(on(330));
  const out: Track = {
    n, x, z, y: new Float64Array(n), v: new Float64Array(n), t: new Float64Array(n), yaw: new Float64Array(n), bank: new Float64Array(n), lift, touch, downtown: [near([1480, -5300]), near([4300, -5400])],
  };
  const { y, v, t, yaw, bank } = out;
  const down = near([3080, -2900]);
  for (let i = 0; i < n; i++) {
    const up = s[i] - s[lift];
    // up at ten degrees, bending into both ends of the climb
    const climb = FLIGHT.high * smooth(0, 3000, up);
    // three degrees down to the runway, and a flare
    const left = s[touch] - s[i];
    const glide = left <= 0 ? 0 : left * 0.0524 * smooth(-160, 420, left);
    const from = s[touch] - s[down];
    const slope = left >= from ? Infinity : glide + (FLIGHT.high - from * 0.0524) * smooth(from * 0.35, from, left);
    y[i] = i <= lift ? 0 : i >= touch ? 0 : Math.max(0, Math.min(climb, slope));
    const taking = Math.sqrt(2 * 2.75 * s[i]);
    const landing = i < touch ? Infinity : Math.sqrt(Math.max(FLIGHT.taxi ** 2 * 0.5, (FLIGHT.final - 3) ** 2 - 2 * 2.3 * (s[i] - s[touch])));
    const air = FLIGHT.rotate + (FLIGHT.cruise - FLIGHT.rotate) * smooth(0, 1800, up) - (FLIGHT.cruise - FLIGHT.final) * (1 - smooth(1300, 4200, left)) - 3 * (1 - smooth(0, 500, left));
    v[i] = Math.min(taking, landing, air);
  }
  y.set(average(y, 12, lift, touch));
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    yaw[i] = Math.atan2(x[b] - x[a], z[b] - z[a]);
    if (i) {
      while (yaw[i] - yaw[i - 1] > Math.PI) yaw[i] -= 2 * Math.PI;
      while (yaw[i] - yaw[i - 1] < -Math.PI) yaw[i] += 2 * Math.PI;
      t[i] = t[i - 1] + (2 * (s[i] - s[i - 1])) / (v[i] + v[i - 1]);
    }
  }
  for (let i = 1; i < n - 1; i++) bank[i] = y[i] < 12 ? 0 : Math.atan((v[i] * v[i] * -(yaw[i + 1] - yaw[i - 1])) / (s[i + 1] - s[i - 1]) / G); // turning right, the yaw grows less
  bank.set(average(average(bank, 14, 0, n - 1), 14, 0, n - 1));
  return out;
}

const track = survey();
/** When it has slowed down on the runway. */
const END = (() => {
  for (let i = track.touch; i < track.n; i++) if (track.v[i] <= FLIGHT.taxi) return track.t[i];
  return track.t[track.n - 1];
})();
const ROLLS = FLIGHT.doors + FLIGHT.push + FLIGHT.hold;
/** How long it all takes, seconds. */
export const FLIGHT_S = ROLLS + END;

/** The row before `t` seconds of flying, and how far on to the next. */
function row(t: number): [number, number] {
  let a = 0;
  let b = track.n - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (track.t[m] <= t) a = m;
    else b = m;
  }
  return [a, Math.min(1, Math.max(0, (t - track.t[a]) / (track.t[b] - track.t[a])))];
}

/** How far the main wheels stand behind the nose wheel. */
export const WHEELBASE_M = 15.6;

function atGate(back: number, out: Pose): void {
  // the nose wheel follows the line; the jet looks along it
  let left = back;
  let i = 0;
  let len = 0;
  for (; i < GATE.length - 1; i++) {
    len = Math.hypot(GATE[i + 1][0] - GATE[i][0], GATE[i + 1][1] - GATE[i][1]);
    if (left <= len) break;
    left -= len;
  }
  i = Math.min(i, GATE.length - 2);
  const [dx, dz] = [(GATE[i + 1][0] - GATE[i][0]) / len, (GATE[i + 1][1] - GATE[i][1]) / len];
  out.x = GATE[i][0] + dx * (left + WHEELBASE_M);
  out.z = GATE[i][1] + dz * (left + WHEELBASE_M);
  out.y = 0;
  out.yaw = Math.atan2(-dx, -dz);
  out.pitch = out.bank = 0;
  out.gear = 1;
  out.speed = back > 0 ? FLIGHT.pushV : 0;
}

/** Where the jet is `s` seconds after he sat down. */
export function flightAt(s: number, out: Pose): Pose {
  const { doors, push, hold, dark } = FLIGHT;
  out.dark = Math.max(0, 1 - Math.abs(s - (doors + push)) / dark);
  if (s < doors + push) {
    const back = Math.max(0, s - doors);
    atGate(back < 2 ? (back * back * FLIGHT.pushV) / 4 : (back - 1) * FLIGHT.pushV, out);
    out.thrust = 0.06;
    out.phase = s < doors ? 'doors' : 'pushback';
    return out;
  }
  const t = Math.min(END, Math.max(0, s - ROLLS));
  const [i, f] = row(t);
  const at = (a: Float64Array): number => a[i] + (a[i + 1] - a[i]) * f;
  out.x = at(track.x);
  out.y = at(track.y);
  out.z = at(track.z);
  out.yaw = at(track.yaw);
  out.speed = t > 0 ? at(track.v) : 0;
  out.bank = at(track.bank);
  const run = (i + f - track.lift) * DS;
  const left = (track.touch - i - f) * DS;
  const slope = Math.atan2(track.y[Math.min(track.n - 1, i + 2)] - track.y[Math.max(0, i - 1)], 3 * DS);
  // what the nose is over the way it goes: eight degrees as it lifts off, three in the air, five on the way down
  const nose = 0.14 * smooth(-190, 30, run) - 0.09 * smooth(300, 1500, run) + 0.03 * smooth(4200, 2600, left);
  out.pitch = left < 0 ? 0.08 * (1 - smooth(0, 300, -left)) : slope * Math.min(1, left / 90) + nose;
  out.gear = 1 - smooth(260, 620, run) + smooth(4300, 3700, left);
  out.gear = Math.min(1, out.gear);
  const last = smooth(5200, 3000, left);
  out.thrust = s < ROLLS ? 0.25 + 0.75 * smooth(ROLLS - 1.5, ROLLS, s) : left < 0 ? 0.35 * (1 - smooth(60, 500, -left)) + 0.12 : 1 - 0.45 * smooth(1200, 3200, run) - 0.25 * last;
  out.phase =
    s < ROLLS ? 'hold'
    : run < 0 ? 'takeoff'
    : left <= 0 ? (t >= END ? 'over' : 'landing')
    : left < 2600 ? 'final'
    : i < track.downtown[0] ? (out.z > 2600 || run < 4000 ? 'climb' : 'strip')
    : i < track.downtown[1] ? 'downtown'
    : 'return';
  return out;
}

export const newPose = (): Pose => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, bank: 0, gear: 1, thrust: 0, speed: 0, phase: 'doors', dark: 0 });
