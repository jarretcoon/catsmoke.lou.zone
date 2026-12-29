/** The valley's fire stations where they really are (metres of the true-size map), and who drives out of each. The county's engines are yellow, everybody else's are red here. */
export interface Station {
  unit: string;
  from: string;
  x: number;
  z: number;
  county: boolean;
}
export const STATIONS: readonly Station[] = [
  { unit: 'Engine 32', from: 'CityCenter', x: -416, z: 579, county: true },
  { unit: 'Engine 18', from: 'East Flamingo', x: 1085, z: -20, county: true },
  { unit: 'Engine 12', from: 'Sammy Davis Jr. Drive', x: -470, z: -2560, county: true },
  { unit: 'Engine 11', from: 'the south end of the Boulevard', x: -102, z: 3503, county: true },
  { unit: 'Engine 13', from: 'the airport', x: 1453, z: 3601, county: true },
  { unit: 'Engine 24', from: 'Blue Diamond', x: -1024, z: 6868, county: true },
  { unit: 'Engine 17', from: 'East Flamingo', x: 11006, z: 2031, county: true },
  { unit: 'Engine 39', from: 'Raven Avenue', x: -6521, z: 9996, county: true },
  { unit: 'Engine 80', from: 'the far west side', x: -21207, z: 7382, county: true },
  { unit: 'Engine 1', from: 'North Casino Center', x: 2889, z: -6692, county: false },
  { unit: 'Engine 6', from: 'Torrey Pines', x: -5510, z: -4156, county: false },
  { unit: 'Engine 41', from: 'North Buffalo', x: -7925, z: -19092, county: false },
  { unit: 'Engine 48', from: 'Elkhorn Road', x: -11011, z: -19694, county: false },
  { unit: 'Engine 53', from: 'North Las Vegas', x: 999, z: -11040, county: false },
  { unit: 'Engine 55', from: 'North Las Vegas', x: -1511, z: -16533, county: false },
  { unit: 'Engine 95', from: 'Henderson', x: 7502, z: 9368, county: false },
  { unit: 'Engine 97', from: 'Henderson', x: 10728, z: 11075, county: false },
  { unit: 'Engine 82', from: 'Henderson', x: 13514, z: 6393, county: false },
  { unit: 'Engine 81', from: 'College Drive', x: 18918, z: 11370, county: false },
  { unit: 'Engine 92', from: 'Inspirada', x: 2292, z: 17767, county: false },
];
export const nearestStation = (x: number, z: number): Station => STATIONS.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));

export type What = 'crash' | 'fire' | 'hurt' | 'plane';
export type Unit = 'engine' | 'ambulance' | 'metro';
export const UNITS: readonly Unit[] = ['engine', 'ambulance', 'metro'];
/** Who is sent for what. */
export const WHO: Readonly<Record<What, readonly Unit[]>> = { crash: ['metro', 'ambulance'], fire: ['engine', 'metro'], hurt: ['ambulance', 'engine'], plane: ['engine', 'ambulance', 'metro'] };
/** Seconds from the call until each is on the road. */
export const LEAVES_IN: Readonly<Record<Unit, number>> = { metro: 3, engine: 4, ambulance: 7 };
/** Two calls this near each other are one job, metres. */
export const SAME_M = 70;

export interface Job {
  x: number;
  z: number;
  what: What;
  t: number;
  /** Who has yet to be sent, and who is on it. */
  wants: Unit[];
  on: Unit[];
}
/** A call comes in: a job of its own, or more hands for one that is under way. Returns the job when it is a new one. */
export function takeCall(jobs: Job[], x: number, z: number, what: What): Job | null {
  const same = jobs.find((j) => Math.hypot(j.x - x, j.z - z) < SAME_M);
  if (same) {
    for (const u of WHO[what]) if (!same.wants.includes(u) && !same.on.includes(u)) same.wants.push(u);
    if (what === 'plane' || (what === 'fire' && same.what === 'crash')) same.what = what;
    return null;
  }
  if (jobs.length >= 3) return null; // three at a time is what the valley has crews for
  const job: Job = { x, z, what, t: 0, wants: [...WHO[what]], on: [] };
  jobs.push(job);
  return job;
}
