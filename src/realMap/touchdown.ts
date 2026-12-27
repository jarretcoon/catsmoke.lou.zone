// The run a cat can make on the grass of Allegiant Stadium: out of one end zone, the whole length of the field in bounds, into the other. Pure: the
// inside (insideStadium) tells it where he is and shows what it says, and the tests play it without a browser.
import { FIELD } from './stadiumFacts.ts';

/** The goal line, from the middle. */
export const GOAL_LINE = FIELD.z - FIELD.endZone;
/** How long he has for the hundred yards, in seconds; how long until they pay for one again; and what they pay. */
export const RUN = { secs: 40, again: 180, cash: 75, degen: 100 } as const;
/** Farther than this in one look and he did not run it. */
const JUMP = 6;

export type Play =
  | { readonly kind: 'start'; readonly to: 1 | -1 }
  | { readonly kind: 'out'; readonly yard: number }
  | { readonly kind: 'late'; readonly yard: number }
  | { readonly kind: 'score'; readonly secs: number; readonly pay: boolean; readonly wait: number };

/** The yard line at a spot, as they say it: 1 to 50, counted from the nearer goal line. */
export const yardAt = (z: number): number => Math.min(50, Math.max(0, Math.round((GOAL_LINE - Math.abs(z)) / 0.9144)));
/** Yards still to go for a run towards `to`. */
export const togo = (z: number, to: number): number => Math.min(100, Math.max(0, Math.ceil((GOAL_LINE - z * to) / 0.9144)));

export interface Touchdown {
  /** The way a run is going, and since when; null when nobody runs. */
  readonly run: { readonly to: 1 | -1; readonly since: number } | null;
  /** The best time so far, in seconds. */
  readonly best: number | null;
  /** Where he is now (the stadium's own metres) and whether he stands on the grass on his own four feet. */
  step(now: number, x: number, z: number, onGrass: boolean): Play | null;
}

/** `paid`: when they last paid, kept outside so that walking out and in again does not make them forget. */
export function createTouchdown(paid: { at: number }): Touchdown {
  let run: { to: 1 | -1; since: number } | null = null;
  let best: number | null = null;
  /** The end zone he stands in, or stood in until just now. */
  let home: 1 | -1 | 0 = 0;
  let last: [number, number] | null = null;
  return {
    get run() {
      return run;
    },
    get best() {
      return best;
    },
    step(now, x, z, onGrass) {
      const leapt = last !== null && Math.hypot(x - last[0], z - last[1]) > JUMP;
      last = [x, z];
      const inBounds = onGrass && Math.abs(x) <= FIELD.x && Math.abs(z) <= FIELD.z;
      const end = inBounds && Math.abs(z) >= GOAL_LINE ? (z > 0 ? 1 : -1) : 0;
      if (leapt) {
        run = null;
        home = end;
        return null;
      }
      if (!run) {
        const from = home;
        home = end;
        if (!from || end || !inBounds) return null;
        run = { to: from === 1 ? -1 : 1, since: now };
        return { kind: 'start', to: run.to };
      }
      if (!inBounds) {
        run = null;
        home = 0;
        return { kind: 'out', yard: yardAt(z) };
      }
      if (end === run.to) {
        const secs = now - run.since;
        const pay = now - paid.at >= RUN.again;
        if (pay) paid.at = now;
        best = best === null ? secs : Math.min(best, secs);
        run = null;
        home = end;
        return { kind: 'score', secs, pay, wait: pay ? RUN.again : Math.ceil(RUN.again - (now - paid.at)) };
      }
      if (end) {
        // (back where he came from: he may start again)
        run = null;
        home = end;
        return null;
      }
      if (now - run.since > RUN.secs) {
        run = null;
        home = 0;
        return { kind: 'late', yard: yardAt(z) };
      }
      return null;
    },
  };
}
