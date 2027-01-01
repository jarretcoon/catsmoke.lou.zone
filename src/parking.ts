/**
 * Parking tickets, the rules of it: how long Lou's own car may stand where it must not, what that costs, and the yellow boot for who does not pay.
 * Nothing here knows about the page or three.js (the tests run it in Node): parkingWatch.ts looks at the street and hangs the boot on the wheel.
 */
export type Wrong = 'hydrant' | 'lane';
export interface Ticket {
  /** The car it is for (garage.ts). */
  car: string;
  why: Wrong;
  owed: number;
  /** Seconds of play until it doubles and the boot goes on. */
  left: number;
  boot: boolean;
}
/** Nevada: 15 feet from a hydrant. */
export const HYDRANT_M = 4.57;
/** Nearer than this to the middle of a lane it stands in it; at the curb it is further over. */
export const LANE_M = 0.6;
/** He is off and it stands there: this far, this long. */
export const OFF_M = 20;
export const PATIENCE_S = 75;
export const PAY_S = 1200;
export const FINES: Readonly<Record<Wrong, number>> = { hydrant: 150, lane: 100 };
/** A car gets no more than this many. */
const MOST = 3;

/** One of his cars this frame: where it is, how far he is from it (Infinity when it is not in the street near him), and what is wrong with where it stands. */
export interface Parked {
  id: string;
  x: number;
  z: number;
  off: number;
  driven: boolean;
  /** The valet left it there: he minds it. */
  minded?: boolean;
  wrong: () => Wrong | null;
}
/** How long each has stood where it is. */
export type Stands = Map<string, { x: number; z: number; t: number; had: boolean; why?: Wrong | null }>;
export type Event = { kind: 'ticket' | 'boot'; car: string; why: Wrong; n: number };

export function tickParking(all: Ticket[], stands: Stands, cars: readonly Parked[], dt: number): Event[] {
  const out: Event[] = [];
  for (const c of cars) {
    const s = stands.get(c.id);
    if (c.driven || !s || Math.hypot(s.x - c.x, s.z - c.z) > 1) {
      stands.set(c.id, { x: c.x, z: c.z, t: 0, had: false });
      continue;
    }
    if (s.had || c.minded || c.off < OFF_M) continue;
    // (looked at as he walks off: later the street may not be there any more)
    if (s.why === undefined && c.off < Infinity) s.why = c.wrong();
    const why = s.why;
    if (!why) continue;
    s.t += dt;
    if (s.t < PATIENCE_S) continue;
    s.had = true;
    if ( all.filter((t) => t.car === c.id).length >= MOST) continue;
    all.push({ car: c.id, why, owed: FINES[why], left: PAY_S, boot: false });
    out.push({ kind: 'ticket', car: c.id, why, n: FINES[why] });
  }
  for (const t of all) {
    if (t.boot) continue;
    t.left = Math.max(0, t.left - dt);
    const c = cars.find((q) => q.id === t.car);
    // (nobody hangs a boot on a car he sits in, or while he stands next to it)
    if (t.left || !c || c.driven || c.off < OFF_M) continue;
    t.boot = true;
    t.owed *= 2;
    out.push({ kind: 'boot', car: t.car, why: t.why, n: owedFor(all, t.car) });
  }
  return out;
}
export const owedFor = (all: readonly Ticket[], car: string): number => all.reduce((n, t) => n + (t.car === car ? t.owed : 0), 0);
export const booted = (all: readonly Ticket[], car: string): boolean => all.some((t) => t.boot && t.car === car);
/** Paid (or the car is not his any more): its tickets are gone, and the boot with them. */
export function clearTickets(all: Ticket[], gone: (car: string) => boolean): void {
  for (let i = all.length - 1; i >= 0; i--) if (gone(all[i].car)) all.splice(i, 1);
}

/** Tickets out of a save, every field checked; those of cars he does not have are dropped. */
export function readTickets(v: unknown, cars: ReadonlyArray<{ id: string }>): Ticket[] {
  const out: Ticket[] = [];
  if (!Array.isArray(v)) return out;
  for (const q of v.slice(0, 40) as Array<Record<string, unknown> | null>) {
    const owed = Math.floor(Number(q?.owed)), left = Number(q?.left), car = cars.find((c) => c.id === q?.car)?.id;
    if (!q || !car || !(owed > 0) || owed > 1e5 || out.filter((t) => t.car === car).length >= MOST) continue;
    out.push({ car, why: q.why === 'lane' ? 'lane' : 'hydrant', owed, left: Number.isFinite(left) ? Math.min(PAY_S, Math.max(0, left)) : PAY_S, boot: q.boot === true });
  }
  return out;
}
