// What a phone can hold: the cost of a generated tile, the budget of a device class, and a governor that steps the class down when frames get slow.
// Pure (rule 0.2): no clock, no Math.random, no player, no browser; a caller hands in the facts and the frame times. Nothing here is used until the
// tile loader (a later PR) asks for it, so adding it changes nothing in the game.
//
// Where the numbers come from: probes/tile on Jarret's oldest phone (Brave, Android 10, 4 GB, 4 cores, 1.75 dpr), 12-09 (notes: probes-12-09).
//   - a dense tile (400 buildings, 120 roads) is 315 KB of GPU memory and 4,684 bytes on the wire, a light tile (60 buildings, 40 roads) 50 KB and 904 bytes;
//     that fits 0.75 KB of GPU per building and 0.125 KB per road, and 9 wire bytes per shape (plus 4);
//   - the probe's "frame that adds a dense tile" (14.1 ms median, limit 8) is the WHOLE frame with about 60 dense tiles already drawn plus the upload, not
//     the cost of adding one: the 113- and 400-tile frames (13.6 and 35.9 ms) give about 0.078 ms of EVERY frame per resident dense tile on an empty
//     frame of about 4.8 ms, so the one-off add is roughly 4 to 5 ms. What costs is how many dense tiles are resident, not that one arrives;
//   - 2 and 4 dense tiles a frame while streaming peaked at 20.4 and 19.0 ms; the 58.4 ms at 1 a frame was the first use of the material (compile it ahead).
// So the budget counts tiles in dense-tile equivalents (DTE: a dense tile is 1, a light tile 0.16) and keeps a phone's total near a fifth of its frame.
// The class numbers below are first guesses, to be tuned on the phones; the governor corrects a wrong first guess while the game runs.

/** How many bytes of GPU memory a building and a road cost in a tile mesh (fitted to the two probe tiles above). */
export const GPU_KB_PER_BUILDING = 0.75;
export const GPU_KB_PER_ROAD = 0.125;
/** A tile on the wire: 4 bytes of header and 9 bytes a shape. */
export const WIRE_BYTES_PER_SHAPE = 9;
export const WIRE_BYTES_HEADER = 4;
/** The probe's dense tile in KB of GPU memory: 400 buildings and 120 roads. One dense-tile equivalent. */
export const DENSE_TILE_KB = 400 * GPU_KB_PER_BUILDING + 120 * GPU_KB_PER_ROAD;

export interface TileCost {
  /** GPU memory in KB. */
  gpuKB: number;
  /** Bytes on the wire. */
  wireBytes: number;
  /** In dense-tile equivalents: 1 is the probe's dense tile; this is what the resident cap counts. */
  dte: number;
}

/** What a tile with this many buildings and roads costs (a row of the tile table carries both counts, so nothing has to be fetched to know). */
export function tileCost(buildings: number, roads: number): TileCost {
  if (!(buildings >= 0) || !(roads >= 0)) throw new Error(`tileCost: ${buildings} buildings and ${roads} roads`);
  const gpuKB = buildings * GPU_KB_PER_BUILDING + roads * GPU_KB_PER_ROAD;
  return { gpuKB, wireBytes: WIRE_BYTES_HEADER + (buildings + roads) * WIRE_BYTES_PER_SHAPE, dte: gpuKB / DENSE_TILE_KB };
}

export type DeviceClass = 'low' | 'mid' | 'high';
/** Slowest first: stepping down is one place to the left. */
export const DEVICE_CLASSES: readonly DeviceClass[] = Object.freeze(['low', 'mid', 'high'] as const);

/** What the browser says about the device; any of it may be hidden (Safari hides memory, Chrome rounds it and stops at 8). */
export interface DeviceFacts {
  cores?: number;
  memoryGB?: number;
}

/** The class a phone STARTS in. Facts mislead (an iPhone reports 4 cores and no memory and is fast), so the governor moves it from there. */
export function classify(facts: DeviceFacts): DeviceClass {
  const { cores, memoryGB } = facts;
  const known = (v: number | undefined): v is number => typeof v === 'number' && v > 0;
  if (known(memoryGB) && memoryGB <= 4) return 'low';
  if (known(cores) && cores <= 2) return 'low';
  if (known(cores) && cores <= 4) return 'mid';
  if (!known(memoryGB) && !known(cores)) return 'mid';
  if (!known(memoryGB) && known(cores) && cores <= 6) return 'mid';
  return 'high';
}

export interface TileBudget {
  readonly cls: DeviceClass;
  /** Dense tiles only within this distance of the player (metres). */
  readonly denseRadiusM: number;
  /** Light tiles out to this distance. */
  readonly lightRadiusM: number;
  /** The most that may be resident, in dense-tile equivalents (the least recently used go first). */
  readonly maxResidentDTE: number;
  /** Tiles built and uploaded in one frame: the drip, like the sliced district build. */
  readonly uploadPerFrame: number;
  /** Tile fetches in flight. */
  readonly maxInFlight: number;
}

const MILE_M = 1609.34;
const BUDGETS: Readonly<Record<DeviceClass, TileBudget>> = Object.freeze({
  // The oldest phone: dense tiles around the player only (about 13 of them), light tiles out to a mile and a half (about 100, 0.16 each): about 30 DTE,
  // a fifth of the cap, about 2.3 ms of every frame measured on that phone.
  low: Object.freeze({ cls: 'low', denseRadiusM: 0.5 * MILE_M, lightRadiusM: 1.5 * MILE_M, maxResidentDTE: 60, uploadPerFrame: 1, maxInFlight: 2 }),
  mid: Object.freeze({ cls: 'mid', denseRadiusM: 1 * MILE_M, lightRadiusM: 1.5 * MILE_M, maxResidentDTE: 150, uploadPerFrame: 2, maxInFlight: 4 }),
  // Today's meta numbers: the whole ring dense, 400 resident (123 MB of GPU memory).
  high: Object.freeze({ cls: 'high', denseRadiusM: 1.5 * MILE_M, lightRadiusM: 3 * MILE_M, maxResidentDTE: 400, uploadPerFrame: 4, maxInFlight: 4 }),
});

export function budgetFor(cls: DeviceClass): TileBudget {
  const b = BUDGETS[cls];
  if (!b) throw new Error(`budgetFor: no class ${String(cls)}`);
  return b;
}

export type TileDensity = 'dense' | 'light' | 'none';

/** How detailed a tile at this distance is built under a budget. */
export function densityAt(distanceM: number, budget: TileBudget): TileDensity {
  if (!(distanceM >= 0)) throw new Error(`densityAt: distance ${distanceM}`);
  if (distanceM <= budget.denseRadiusM) return 'dense';
  if (distanceM <= budget.lightRadiusM) return 'light';
  return 'none';
}

export interface GovernorOptions {
  /** Frames the median is taken over (3 s at 60 fps). */
  span?: number;
  /** Median over the window above this steps the class down (ms): under 50 fps. */
  slowMs?: number;
  /** Median under this for `upFrames` frames (after a full span) steps it up (ms): only a display faster than 60 Hz with room to spare gets there. */
  fastMs?: number;
  upFrames?: number;
  /** After a step down, no step up for this many frames (about a minute). */
  holdFrames?: number;
  /** The class it may never go above (the start class unless told otherwise). */
  ceiling?: DeviceClass;
}

export interface Governor {
  readonly cls: DeviceClass;
  readonly ceiling: DeviceClass;
  /** One frame's time in milliseconds. Returns the new class when it changed on this frame, else null. */
  frame(ms: number): DeviceClass | null;
}

const rank = (c: DeviceClass): number => DEVICE_CLASSES.indexOf(c);

/**
 * Steps a class down when the frames are slow and up when they are fast, with a hold and a ceiling so that it cannot flap: a step up that is taken back
 * (a step down within the hold) lowers the ceiling for good, so a phone that cannot hold a class settles one below it.
 */
export function createGovernor(start: DeviceClass, options: GovernorOptions = {}): Governor {
  const span = options.span ?? 180;
  const slowMs = options.slowMs ?? 20;
  const fastMs = options.fastMs ?? 13;
  const upFrames = options.upFrames ?? 600;
  const holdFrames = options.holdFrames ?? 3600;
  if (!(span >= 3) || !(slowMs > fastMs) || !(upFrames >= span) || !(holdFrames >= 0)) throw new Error('createGovernor: bad options');
  let cls = start;
  let ceiling: DeviceClass = options.ceiling ?? start;
  if (rank(ceiling) < rank(cls)) ceiling = cls;
  const ring = new Float64Array(span);
  let filled = 0;
  let at = 0;
  let sinceStep = holdFrames; // a fresh governor may step down at once; it may step up only after `holdFrames` of its own
  let fastRun = 0;
  let lastWasUpAt = -1; // frames since the last step up, -1 when the last step was down or there was none
  const median = (): number => {
    const a = Array.from(ring.subarray(0, filled)).sort((p, q) => p - q);
    return a[a.length >> 1];
  };
  const reset = (): void => {
    filled = 0;
    at = 0;
    fastRun = 0;
  };
  return {
    get cls() {
      return cls;
    },
    get ceiling() {
      return ceiling;
    },
    frame(ms: number): DeviceClass | null {
      if (!(ms >= 0) || !Number.isFinite(ms)) return null; // a bad sample is no evidence either way
      ring[at] = ms;
      at = (at + 1) % span;
      if (filled < span) filled++;
      sinceStep++;
      if (lastWasUpAt >= 0) lastWasUpAt++;
      if (filled < span) return null;
      const med = median();
      if (med > slowMs && rank(cls) > 0) {
        if (lastWasUpAt >= 0 && lastWasUpAt <= holdFrames) ceiling = DEVICE_CLASSES[rank(cls) - 1]; // it went up and could not stay: that class is out
        cls = DEVICE_CLASSES[rank(cls) - 1];
        sinceStep = 0;
        lastWasUpAt = -1;
        reset();
        return cls;
      }
      if (med < fastMs) fastRun++;
      else fastRun = 0;
      if (fastRun >= upFrames && sinceStep >= holdFrames && rank(cls) < rank(ceiling)) {
        cls = DEVICE_CLASSES[rank(cls) + 1];
        sinceStep = 0;
        lastWasUpAt = 0;
        reset();
        return cls;
      }
      return null;
    },
  };
}
