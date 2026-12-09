// Jumps (streaming PR 5b): what waiting for a place the player is about to be at looks like. A ride ends, a run starts, the cat is put back at a spawn
// point: `streaming.ensureLoaded(x, z)` is asked for that place, and for as long as the answer is pending it is one more FOCUS POINT (plan section 0.2,
// rule 1: a set of focus points), so the tile source wants the tiles around it exactly as it would if the player stood there. The answer comes when
// `ready` says the tiles are in, or after `timeoutUpdates` updates (the answer is never an error: a jump that cannot finish is the game's to go on from).
//
//   - Time is the update count, and only an update with dt above 0 counts: a paused game (menu open) does not run the clock out.
//   - The same place asked for again while the first is waiting shares the first's answer (a reset right after a ride's end); a larger radius is a new jump.
//   - The focus array is the caller's: points are pushed on `add` and taken out when the jump ends, so the loader and the tile source read one array.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except sibling
// modules, erasable TypeScript only.

import type { FocusPoint } from './loader.ts';

export interface JumpsOptions {
  /** The focus points the loader and the tile source read; jump points are added to it and removed from it. */
  focuses: FocusPoint[];
  /** True when the tiles within `radiusM` of the place are built (or have failed). Asked once per update per waiting jump. */
  ready(x: number, z: number, radiusM: number): boolean;
  /** Updates (with dt above 0) before a jump answers anyway. Default 900 (15 seconds at 60 fps). */
  timeoutUpdates?: number;
}

export interface Jumps {
  /** Starts waiting for a place; answers when it is ready, when the time is out, or when all jumps are released. */
  add(x: number, z: number, radiusM: number): Promise<void>;
  /** Once a frame, after the tile source and the loader have run with the jump points. */
  settle(dt: number): void;
  /** Ends every jump now (new tile data, a reset): their answers resolve. */
  releaseAll(): void;
  /** Jumps waiting. */
  readonly size: number;
}

interface Jump {
  point: FocusPoint;
  radiusM: number;
  updates: number;
  promise: Promise<void>;
  done: () => void;
}

export function createJumps(o: JumpsOptions): Jumps {
  const timeout = o.timeoutUpdates ?? 900;
  if (!(timeout >= 1)) throw new Error('jumps: timeoutUpdates must be 1 or more');
  const jumps: Jump[] = [];
  let no = 0;

  const end = (j: Jump): void => {
    jumps.splice(jumps.indexOf(j), 1);
    o.focuses.splice(o.focuses.indexOf(j.point), 1);
    j.done();
  };

  return {
    add(x, z, radiusM) {
      const same = jumps.find((j) => Math.abs(j.point.x - x) < 1 && Math.abs(j.point.z - z) < 1 && j.radiusM >= radiusM);
      if (same) return same.promise;
      let done!: () => void;
      const promise = new Promise<void>((resolve) => (done = resolve));
      const j: Jump = { point: { id: `jump${++no}`, x, z, vx: 0, vz: 0 }, radiusM, updates: 0, promise, done };
      jumps.push(j);
      o.focuses.push(j.point);
      return promise;
    },
    settle(dt) {
      for (const j of [...jumps]) {
        if (dt > 0) j.updates++;
        if (j.updates >= timeout || o.ready(j.point.x, j.point.z, j.radiusM)) end(j);
      }
    },
    releaseAll() {
      for (const j of [...jumps]) end(j);
    },
    get size() {
      return jumps.length;
    },
  };
}
