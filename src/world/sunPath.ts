import * as THREE from 'three';

/**
 * Where the sun and the moon are for a game clock `phase` (0..1, the game's own day: 0.28 mid-morning,
 * 0.52 golden hour, 0.82 night; vegasWorld.ts keys its day / sunset / night colours on the same phase).
 *
 * Sun: rises in the east, crosses the southern sky and sets in the west (a Mojave day), and keeps going under the
 * horizon through the north at night, so the dusk and dawn lighting always has a real sun direction to hang on.
 * The noon height is a game height: the camera looks at Lou from a few feet up, so a 70 degree sun would never be in
 * frame; the sun is only ever seen low (morning, evening) and that is when it matters.
 *
 * Moon: real phase from the calendar (synodic month, new moon 2000-01-06 18:14 UTC), and it keeps real company with the
 * sun: it rises later each day (age / 29.53 of a day behind the sun), so a full moon rises at sunset, a crescent hangs in
 * the west after dusk. Its path is flatter than the sun's so it is a thing you see rather than something overhead.
 */

/** Phase at which the sun clears / drops below the horizon (the day is 0.635 of the game day). */
const RISE = 0.93;
const SET = 0.565;
const DAY_LEN = (SET - RISE + 1) % 1; // 0.635
const SUN_MAX = THREE.MathUtils.degToRad(66);
const SUN_MIN = THREE.MathUtils.degToRad(-38);
const MOON_MAX = THREE.MathUtils.degToRad(30);
const MOON_MIN = THREE.MathUtils.degToRad(-30);

export const SYNODIC_DAYS = 29.530588;
const REF_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

/** Moon age in days (0 = new, 14.77 = full) for a real time. */
export function moonAgeAt(ms: number): number {
  const d = (ms - REF_NEW_MOON_MS) / 86400000;
  return ((d % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS;
}

/** 0 new, 1 full (the lit fraction of the disc seen from Earth). */
export function moonLitFraction(age: number): number {
  return (1 - Math.cos((age / SYNODIC_DAYS) * Math.PI * 2)) / 2;
}

export function moonPhaseName(age: number): string {
  const f = age / SYNODIC_DAYS;
  if (f < 0.03 || f > 0.97) return 'New moon';
  if (f < 0.22) return 'Waxing crescent';
  if (f < 0.28) return 'First quarter';
  if (f < 0.47) return 'Waxing gibbous';
  if (f < 0.53) return 'Full moon';
  if (f < 0.72) return 'Waning gibbous';
  if (f < 0.78) return 'Last quarter';
  return 'Waning crescent';
}

const wrap1 = (v: number) => ((v % 1) + 1) % 1;

/** Direction (unit; x east, y up, z south) for an arc: u in 0..1 is the day part (rising → setting), v the night part. */
function arcDir(phase: number, rise: number, dayLen: number, maxEl: number, minEl: number, out: THREE.Vector3): THREE.Vector3 {
  const t = wrap1(phase - rise);
  let el: number;
  let az: number; // degrees, clockwise from north
  if (t < dayLen) {
    const u = t / dayLen;
    el = maxEl * Math.sin(Math.PI * u);
    az = 90 + 180 * u;
  } else {
    const v = (t - dayLen) / (1 - dayLen);
    el = minEl * Math.sin(Math.PI * v);
    az = 270 + 180 * v;
  }
  const a = THREE.MathUtils.degToRad(az);
  const ce = Math.cos(el);
  return out.set(Math.sin(a) * ce, Math.sin(el), -Math.cos(a) * ce);
}

/** The sun's direction at `phase`; negative y once it is under the horizon. */
export function sunDirAt(phase: number, out: THREE.Vector3): THREE.Vector3 {
  return arcDir(phase, RISE, DAY_LEN, SUN_MAX, SUN_MIN, out);
}

/** The moon's direction at `phase` for a moon `age` days old; negative y while it is down. */
export function moonDirAt(phase: number, age: number, out: THREE.Vector3): THREE.Vector3 {
  return arcDir(phase - age / SYNODIC_DAYS, RISE, DAY_LEN, MOON_MAX, MOON_MIN, out);
}
