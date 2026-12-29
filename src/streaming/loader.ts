// The district loader (streaming PR 2; plan section 2, section 3, section 5 "How the light pool and the loader work", section 0.2).
//
// The loader decides WHICH districts are in the world and runs their builds; it does not know what a district is made of. It is
// given a registry (what exists), a host (how a district is opened, finished, taken out of the world and thrown away: districtBuilder.ts
// is the three.js one, the unit tests use a fake) and, every frame, a SET of focus points (plan rule 0.2.1: the single-player game passes
// the cat, a server later passes every player).
//
//   - Wanted: a district is wanted when its bounds come within `loadM` of any focus point or of the path that point travels in the next
//     `lookAheadS` seconds (position plus velocity times time: the plan's 8 s of look-ahead; PR 6 swaps the straight line for the road
//     ahead). It is KEPT, once loaded, until it is farther than `keepM` (hysteresis, the plan's +0.15 mile), so walking along an edge does
//     not load and unload the same district every few frames.
//   - Order: what `ensureLoaded` asked for, then the ground (roads) within `groundFirstM`, then everything else nearest first (ties by id), one build at a time. A build is a generator the loader steps until the update's `budgetMs` is
//     spent (PR 3; the plan's 4 ms) or `stepsPerUpdate` steps have run, whichever comes first, and always at least one step so a build
//     cannot starve. The time comes from a `clock` the caller injects (performance.now): this file reads no clock itself, so with no clock
//     only the step count limits an update and every unit test is deterministic. A host step may answer 'wait' (the GPU is compiling):
//     the loader stops stepping for this update and asks again on the next. A district that is no longer kept is aborted.
//   - Budget: the loaded districts' measured cost may not pass `cap` (vertices, geometry MB, canvas MB: plan section 8). To make room the
//     loader unloads the least recently needed district that is not wanted right now. When every loaded one is wanted (the real map wants 3
//     miles), the farthest go instead, but only ones beyond `nearM` and clearly farther than the district that is waiting (a quarter again plus
//     `swapM`), so two never change places back and forth. If that is still not enough, the build waits (and `deferred` counts).
//   - Cost: the wanted set is recomputed only when a focus point (or the end of its look-ahead path) enters another `cellM` cell, when
//     the registry changes, or when something asks (plan section 5: 66 microseconds at 1.5 miles, 6 ms at 16 focus points when it runs
//     on every frame, so it must not).
//   - `ensureLoaded(x, z)` returns a promise for the districts that hold a point (teleports, rides, Continue): they are demanded ahead of
//     everything else and held for `demandHoldTicks` updates once loaded so the focus can arrive.
//
// Rules for everything under src/streaming/* (plan section 0.2): a SET of focus points; deterministic (no Math.random, no clock: time is
// the update count, ties break by id); no player singleton; erasable TypeScript only.

import type { DistrictDef, DistrictRegistry, ResidentCost } from './registry.ts';
import { distanceToBounds } from './tiles.ts';

/** Where somebody is and where they are going, world metres and metres per second (z grows south). The loader reads these every update. */
export interface FocusPoint {
  id: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  /** In a car or on a ride. Only such a one can be "going past" a district with a top speed (`near.maxSpeed`): on foot he can walk in at any speed. */
  vehicle?: boolean;
}

/** How districts get in and out of the world. The loader owns the order and the timing; the host owns the objects. */
export interface DistrictHost<Ctx> {
  /** A fresh, empty build context for this district (not yet in the world). */
  open(def: DistrictDef<Ctx>): Ctx;
  /** The build finished: put the district in the world and report what it really costs. */
  finish(def: DistrictDef<Ctx>, ctx: Ctx): ResidentCost;
  /** The build did not finish (aborted or threw): throw the half-made district away. */
  abort(def: DistrictDef<Ctx>, ctx: Ctx): void;
  /**
   * Optional: run one resumption of the build and say whether it is done (the three.js host keeps the world's random stream out of it).
   * `true` = done, `false` = more to do, `'wait'` = nothing to do until something outside finishes (the GPU linking a shader): the
   * loader goes on with the next district while fewer than `waitingBuilds` wait, ends this update's stepping otherwise, and asks again on the next update.
   */
  step?(def: DistrictDef<Ctx>, ctx: Ctx, gen: Generator<unknown, void, void>): boolean | 'wait';
  /** Take a loaded district out of the world and free everything it made. */
  unload(def: DistrictDef<Ctx>, ctx: Ctx): void;
}

export interface LoaderConfig {
  /** A district within this many metres of a focus (or its path) is wanted. */
  loadM: number;
  /** A loaded district stays until it is farther than this: loadM plus the hysteresis. */
  keepM: number;
  /** Seconds of travel along each focus point's velocity that count as "where it is going". */
  lookAheadS: number;
  /** The most build steps (generator resumptions) one update runs, however fast they are. */
  stepsPerUpdate: number;
  /**
   * Milliseconds of work per update (a step that starts before the budget is spent runs to its end, so one atomic step can overshoot).
   * Counted with the injected clock; ignored without one. Infinity = only `stepsPerUpdate` limits an update.
   */
  budgetMs: number;
  /** How many builds may stand waiting for the GPU (`'wait'`) while the next one is worked on; 0 = the one that waits holds up the rest. */
  waitingBuilds: number;
  /** Districts taken out of the world per update (disposing is not free). */
  unloadsPerUpdate: number;
  /** The wanted set is recomputed when a focus point enters another cell of this size (metres). */
  cellM: number;
  /** The most the loaded districts may cost together. */
  cap: ResidentCost;
  /** A wanted district within this many metres of a focus (or its path) is never put out to make room. */
  nearM: number;
  /** Ground (roads) within this many metres of a focus is built before anything else; farther ground takes its turn by distance like the rest. */
  groundFirstM: number;
  /** A wanted district is put out only for one at least this much nearer (and a quarter nearer on top of it). */
  swapM: number;
  /** How many updates a district asked for by `ensureLoaded` is held after it loads. */
  demandHoldTicks: number;
}

export type DistrictState = 'unloaded' | 'building' | 'loaded' | 'failed';

export interface LoaderStats {
  loads: number;
  unloads: number;
  /** Unloads made to fit the budget (a subset of `unloads`). */
  evictions: number;
  aborts: number;
  failures: number;
  /** Generator resumptions run. */
  steps: number;
  /** Updates on which the next district could not start because the budget had no room. */
  deferred: number;
  /** Times the wanted set was recomputed. */
  recomputes: number;
  /** Steps that answered 'wait'. */
  waits: number;
  /** With a clock: milliseconds spent inside build steps (all districts), the longest single step, and the longest whole update. */
  buildMs: number;
  longestStepMs: number;
  longestUpdateMs: number;
}

export interface DistrictLoader {
  /** One frame: `focuses` is where the players are now. */
  update(focuses: ReadonlyArray<FocusPoint>): void;
  /** Resolves when every district holding world (x, z) is loaded; rejects if one fails to build. Resolves at once if none holds it. */
  ensureLoaded(x: number, z: number): Promise<void>;
  /**
   * The same for districts named by id: the core set (coreSet.ts) is the districts whose footprint comes near the start, and the start need not be
   * inside one. An id the registry does not hold is skipped; resolves at once when none is left; rejects if one fails to build.
   */
  ensureIds(ids: ReadonlyArray<string>): Promise<void>;
  state(id: string): DistrictState;
  /** The loaded districts, in id order. */
  loadedIds(): string[];
  /** The district being built right now, or null. */
  buildingId(): string | null;
  /** The measured cost of everything loaded. */
  resident(): ResidentCost;
  /** The same plus the estimate of the build in progress: what the budget compares with `cap`. */
  committed(): ResidentCost;
  /** The ids the last recompute wanted, nearest first. */
  wantedIds(): string[];
  /** The reason the last build of this district failed, if it did. */
  error(id: string): string | null;
  stats(): LoaderStats;
  /** True when nothing is loaded, building, waited for or held. With an empty registry `update` then does nothing, so the caller may skip it. */
  idle(): boolean;
  /** Forget what was computed: the next update recomputes (call it after changing the config in place). */
  invalidate(): void;
  /** Zero the timing numbers in `stats()` (buildMs, longestStepMs, longestUpdateMs): a gate measures one stretch of play at a time. */
  resetTimings(): void;
  /** Change how much work an update does (the hitch gate runs the same field with no limit to show the gate can fail). Validated like the config. */
  setBudget(b: Partial<Pick<LoaderConfig, 'budgetMs' | 'stepsPerUpdate'>>): void;
  /** Whether a district within `m` metres of somebody (or of where they are going) is still to be built or being built: a host can take its time over the rest. */
  waitingWithin(m: number): boolean;
  /**
   * The distances GENERATED TILE districts (kind 'tile') are loaded and kept at, in place of `loadM` and `keepM`, which keep applying to every other district
   * (the street band stays 0.3 mile; the tiles reach out to the light radius of the device class). A tile's distance is measured from the focus points
   * only, not along their look-ahead path (the tile source registers only what it wants, and a path of samples over a thousand tiles would cost milliseconds).
   * `null` puts tiles back under `loadM` and `keepM`, which is how a loader starts. Validated like the config; the next update recomputes.
   */
  setTileRadii(r: { loadM: number; keepM: number } | null): void;
  /** Abort the build and unload everything (the PR check's reset, a flag turned off). */
  unloadAll(): void;
}

/** A foot in metres, exactly (the definition of the international foot); distances below are written in feet so no mile constant is copied here. */
const FOOT_M = 0.3048;

export const DEFAULT_LOADER: LoaderConfig = Object.freeze({
  loadM: 1584 * FOOT_M, // 0.3 mile: the street band (plan section 5)
  keepM: 2376 * FOOT_M, // 0.45 mile: loadM + the 0.15 mile hysteresis
  lookAheadS: 8,
  stepsPerUpdate: 64,
  budgetMs: 4, // the plan's build budget per frame (section 3, PR 3)
  waitingBuilds: 0,
  unloadsPerUpdate: 1,
  cellM: 128,
  cap: Object.freeze({ vertices: 6.5e6, geometryMB: 330, canvasMB: 1500 }), // no more than today's whole Strip (plan section 8)
  demandHoldTicks: 600,
  nearM: 800, // half a mile: more than loadM above, so the old map never puts out a district it wants
  groundFirstM: 800,
  swapM: 400,
});

interface Entry<Ctx> {
  state: DistrictState;
  def: DistrictDef<Ctx>;
  ctx: Ctx | null;
  cost: ResidentCost;
  lastNeeded: number;
  error: string | null;
}

interface Current<Ctx> {
  def: DistrictDef<Ctx>;
  ctx: Ctx;
  gen: Generator<unknown, void, void>;
  reserved: ResidentCost;
}

interface Waiter {
  ids: string[];
  resolve: () => void;
  reject: (e: Error) => void;
}

const ZERO: ResidentCost = Object.freeze({ vertices: 0, geometryMB: 0, canvasMB: 0 });
const add = (a: ResidentCost, b: ResidentCost): ResidentCost => ({ vertices: a.vertices + b.vertices, geometryMB: a.geometryMB + b.geometryMB, canvasMB: a.canvasMB + b.canvasMB });
const sub = (a: ResidentCost, b: ResidentCost): ResidentCost => ({ vertices: a.vertices - b.vertices, geometryMB: a.geometryMB - b.geometryMB, canvasMB: a.canvasMB - b.canvasMB });
const fits = (c: ResidentCost, cap: ResidentCost): boolean => c.vertices <= cap.vertices && c.geometryMB <= cap.geometryMB && c.canvasMB <= cap.canvasMB;
const messageOf = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Milliseconds, from any monotonic source (performance.now). Injected so this file reads no clock. */
export type LoaderClock = () => number;

export function createLoader<Ctx>(registry: DistrictRegistry<Ctx>, host: DistrictHost<Ctx>, config: Partial<LoaderConfig> = {}, clock?: LoaderClock): DistrictLoader {
  const cfg: LoaderConfig = { ...DEFAULT_LOADER, ...config };
  if (!(cfg.keepM >= cfg.loadM && cfg.loadM > 0)) throw new Error('loader: keepM must be at least loadM, and loadM above 0');
  if (!(cfg.stepsPerUpdate >= 1 && cfg.unloadsPerUpdate >= 1 && cfg.cellM > 0 && cfg.lookAheadS >= 0)) throw new Error('loader: stepsPerUpdate, unloadsPerUpdate and cellM must be positive');
  if (!(cfg.nearM >= 0 && cfg.swapM >= 0 && cfg.groundFirstM >= 0)) throw new Error('loader: nearM, groundFirstM and swapM must be 0 or more');
  if (!(cfg.waitingBuilds >= 0)) throw new Error('loader: waitingBuilds must be 0 or more');
  if (!(cfg.budgetMs >= 0)) throw new Error('loader: budgetMs must be 0 or more (Infinity for no time limit)');

  const entries = new Map<string, Entry<Ctx>>();
  const demanded = new Map<string, number>(); // id -> update number it expires at (Infinity until loaded)
  const waiters: Waiter[] = [];
  let current: Current<Ctx> | null = null;
  /** Builds that wait for the GPU, oldest first: at most `waitingBuilds`. */
  let parked: Current<Ctx>[] = [];
  /** What the builds on their way are expected to cost. */
  const reserved = (): ResidentCost => parked.reduce((sum, c) => add(sum, c.reserved), current?.reserved ?? ZERO);
  let resident: ResidentCost = ZERO;
  let wanted: string[] = [];
  let wantedSet = new Set<string>();
  let keepSet = new Set<string>();
  let distOf = new Map<string, number>(); // the last recompute's distances; -1 = asked for
  let signature: number[] = [];
  let seenVersion = -1;
  let tileRadii: { loadM: number; keepM: number } | null = null;
  let dirty = true;
  let tick = 0;
  const stats: LoaderStats = { loads: 0, unloads: 0, evictions: 0, aborts: 0, failures: 0, steps: 0, deferred: 0, recomputes: 0, waits: 0, buildMs: 0, longestStepMs: 0, longestUpdateMs: 0 };

  /** How many points to test along a focus point's path: one every half load distance at most, so even a fast mover cannot step over a district. */
  const samplesFor = (f: FocusPoint): number => {
    const len = Math.hypot(f.vx, f.vz) * cfg.lookAheadS;
    return Math.min(65, Math.max(2, Math.ceil(len / (cfg.loadM * 0.5)) + 1));
  };

  /** The cells the focus points and the ends of their paths are in: the wanted set only changes when one of these does. */
  const sign = (focuses: ReadonlyArray<FocusPoint>): number[] => {
    const s: number[] = [focuses.length];
    for (const f of focuses) {
      s.push(Math.floor(f.x / cfg.cellM), Math.floor(f.z / cfg.cellM), Math.floor((f.x + f.vx * cfg.lookAheadS) / cfg.cellM), Math.floor((f.z + f.vz * cfg.lookAheadS) / cfg.cellM));
    }
    return s;
  };

  /** How much nearer another of its group (`near.among`) has to be before a loaded one makes way, metres. */
  const GROUP_SWAP_M = 2;
  /** The districts with distances of their own (`near`), and which ring each is in: 0 out of both, 1 kept, 2 wanted. */
  let nearDefs: DistrictDef<Ctx>[] = [];
  let nearRing: number[] = [];
  const nearDist = (d: DistrictDef<Ctx>, focuses: ReadonlyArray<FocusPoint>): number => focuses.reduce((m, f) => Math.min(m, distanceToBounds(d.bounds, f.x, f.z)), Infinity);
  /** True when one of them changed ring: the cells of `sign` are too coarse for a district that loads within a hundred metres. */
  const nearMoved = (focuses: ReadonlyArray<FocusPoint>): boolean => {
    let moved = false;
    const rings: number[] = [];
    const groups = new Map<string, Array<{ i: number; d: number; most: number }>>();
    for (let i = 0; i < nearDefs.length; i++) {
      const own = nearDefs[i].near as NonNullable<DistrictDef<Ctx>['near']>;
      const dd = nearDist(nearDefs[i], focuses);
      rings[i] = dd <= own.loadM ? 2 : dd <= own.keepM ? 1 : 0;
      if (!own.among || rings[i] === 0) continue;
      const row = groups.get(own.among.group) ?? [];
      groups.set(own.among.group, row);
      // (one that is there already gives way only to one that is clearly nearer)
      row.push({ i, d: dd - (entries.has(nearDefs[i].id) ? GROUP_SWAP_M : 0), most: own.among.most });
    }
    // of a group only the nearest few stay in the running
    for (const row of groups.values()) {
      row.sort((a, b) => a.d - b.d || a.i - b.i);
      for (const [n, { i, most }] of row.entries()) if (n >= most) rings[i] = 0;
    }
    for (let i = 0; i < rings.length; i++) {
      if (rings[i] === nearRing[i]) continue;
      nearRing[i] = rings[i];
      moved = true;
    }
    return moved;
  };

  const recompute = (focuses: ReadonlyArray<FocusPoint>): void => {
    stats.recomputes++;
    const dist = new Map<string, number>();
    for (const f of focuses) {
      const samples = samplesFor(f);
      for (let i = 0; i < samples; i++) {
        const t = (i / (samples - 1)) * cfg.lookAheadS;
        const x = f.x + f.vx * t;
        const z = f.z + f.vz * t;
        for (const d of registry.within(x, z, cfg.keepM)) {
          if (d.near || (tileRadii && d.kind === 'tile')) continue; // measured below, with their own radii
          const dd = distanceToBounds(d.bounds, x, z);
          const old = dist.get(d.id);
          if (old === undefined || dd < old) dist.set(d.id, dd);
        }
      }
    }
    if (tileRadii) {
      for (const f of focuses) {
        for (const d of registry.within(f.x, f.z, tileRadii.keepM)) {
          if (d.kind !== 'tile' || d.near) continue;
          const dd = distanceToBounds(d.bounds, f.x, f.z);
          const old = dist.get(d.id);
          if (old === undefined || dd < old) dist.set(d.id, dd);
        }
      }
    }
    for (let i = 0; i < nearDefs.length; i++) if (nearRing[i] > 0) dist.set(nearDefs[i].id, nearDist(nearDefs[i], focuses));
    let ahead = demanded.size;
    for (const id of demanded.keys()) if (registry.has(id)) dist.set(id, -ahead--); // asked for by ensureLoaded: first in line (the first asked for first), and kept
    const keep: string[] = [];
    const want: Array<[string, number]> = [];
    for (const [id, d] of dist) {
      keep.push(id);
      const def = registry.get(id);
      if (d <= (def?.near ? def.near.loadM : tileRadii && def?.kind === 'tile' ? tileRadii.loadM : cfg.loadM)) want.push([id, d]);
    }
    // asked for, then the road at hand, then the rest; each nearest first
    const rank = (id: string, d: number): number => (d < 0 ? 0 : d <= cfg.groundFirstM && registry.get(id)?.ground ? 1 : 2);
    want.sort((a, b) => rank(a[0], a[1]) - rank(b[0], b[1]) || a[1] - b[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    distOf = dist;
    wanted = want.map((w) => w[0]);
    wantedSet = new Set(wanted);
    keepSet = new Set(keep);
  };

  const failEntry = (def: DistrictDef<Ctx>, error: string): void => {
    const e = entries.get(def.id);
    entries.set(def.id, { state: 'failed', def, ctx: null, cost: ZERO, lastNeeded: e?.lastNeeded ?? tick, error });
    stats.failures++;
  };

  const unload = (e: Entry<Ctx>, eviction: boolean): void => {
    try {
      host.unload(e.def, e.ctx as Ctx);
    } finally {
      resident = sub(resident, e.cost);
      entries.delete(e.def.id);
      stats.unloads++;
      if (eviction) stats.evictions++;
      dirty = true; // what it frees may let a deferred build start
    }
  };

  const abortBuild = (c: Current<Ctx>): void => {
    if (c === current) current = null;
    else parked = parked.filter((q) => q !== c);
    try {
      c.gen.return();
    } catch {
      // a generator that throws while being closed has nothing left to free that the host does not
    }
    host.abort(c.def, c.ctx);
    stats.aborts++;
  };

  const settleWaiters = (): void => {
    for (let i = waiters.length - 1; i >= 0; i--) {
      const w = waiters[i];
      let failed: string | null = null;
      let all = true;
      for (const id of w.ids) {
        const e = entries.get(id);
        if (!registry.has(id)) continue; // removed meanwhile: nothing to wait for
        if (e?.state === 'failed') failed = id;
        else if (e?.state !== 'loaded') all = false;
      }
      if (failed !== null) {
        waiters.splice(i, 1);
        w.reject(new Error(`loader: ${failed} failed to build: ${entries.get(failed)?.error}`));
      } else if (all) {
        waiters.splice(i, 1);
        w.resolve();
      }
    }
  };

  /**
   * Make room for `need`, a district `from` metres away: unload the least recently wanted districts that are not wanted now, then the farthest
   * wanted ones that are beyond `nearM` and clearly farther than it. False when that is not enough (and then no wanted one is touched).
   */
  const makeRoom = (need: ResidentCost, from: number): boolean => {
    const short = (freed: ResidentCost): boolean => !fits(sub(add(add(resident, reserved()), need), freed), cfg.cap);
    while (short(ZERO)) {
      let victim: Entry<Ctx> | null = null;
      for (const e of entries.values()) {
        if (e.state !== 'loaded' || wantedSet.has(e.def.id) || demanded.has(e.def.id)) continue;
        if (!victim || e.lastNeeded < victim.lastNeeded || (e.lastNeeded === victim.lastNeeded && e.def.id < victim.def.id)) victim = e;
      }
      if (!victim) break;
      unload(victim, true);
    }
    if (!short(ZERO)) return true;
    const beyond = Math.max(cfg.nearM, Math.max(0, from) * 1.25 + cfg.swapM);
    const dist = (e: Entry<Ctx>): number => distOf.get(e.def.id) ?? 0;
    const far = [...entries.values()].filter((e) => e.state === 'loaded' && !demanded.has(e.def.id) && dist(e) > beyond);
    far.sort((a, b) => dist(b) - dist(a) || (a.def.id < b.def.id ? -1 : 1));
    let freed: ResidentCost = ZERO;
    let n = 0;
    while (n < far.length && short(freed)) freed = add(freed, far[n++].cost);
    if (short(freed)) return false;
    for (let i = 0; i < n; i++) unload(far[i], true);
    return true;
  };

  /** A district with a top speed (`near.maxSpeed`) waits while everybody near enough to want it is in a car or on a ride that is faster: going past. */
  let players: ReadonlyArray<FocusPoint> = [];
  const goingPast = (def: DistrictDef<Ctx>): boolean => {
    const own = def.near;
    if (own?.maxSpeed === undefined || demanded.has(def.id)) return false;
    return !players.some((f) => (!f.vehicle || Math.hypot(f.vx, f.vz) <= (own.maxSpeed as number)) && distanceToBounds(def.bounds, f.x, f.z) <= own.loadM);
  };

  const startNext = (): boolean => {
    for (const id of wanted) {
      const e = entries.get(id);
      if (e) continue; // loaded, or failed (stays failed until asked for again)
      const def = registry.get(id);
      if (!def) continue;
      if (goingPast(def)) continue; // asked again every update: it starts on the first one in which somebody near it is slow
      if (!fits(def.estimate, cfg.cap)) {
        failEntry(def, 'its estimated cost alone is over the resident cap'); // waiting would never help
        continue;
      }
      if (!makeRoom(def.estimate, distOf.get(id) ?? 0)) {
        stats.deferred++;
        return false;
      }
      let ctx: Ctx;
      try {
        ctx = host.open(def);
      } catch (err) {
        failEntry(def, messageOf(err));
        continue;
      }
      let gen: Generator<unknown, void, void>;
      try {
        gen = def.build(ctx);
      } catch (err) {
        host.abort(def, ctx);
        failEntry(def, messageOf(err));
        continue;
      }
      entries.set(id, { state: 'building', def, ctx, cost: ZERO, lastNeeded: tick, error: null });
      current = { def, ctx, gen, reserved: def.estimate };
      return true;
    }
    return false;
  };

  /** One step of a build (and, when it ends, the host's `finish`). True when it is over (in the world, or failed), 'wait' when the host asked to. */
  const step = (c: Current<Ctx>): boolean | 'wait' => {
    const over = (): void => {
      if (c === current) current = null;
      else parked = parked.filter((q) => q !== c);
    };
    stats.steps++;
    let done: boolean | 'wait' = false;
    try {
      done = host.step ? host.step(c.def, c.ctx, c.gen) : c.gen.next().done === true;
    } catch (err) {
      over();
      host.abort(c.def, c.ctx);
      failEntry(c.def, messageOf(err));
      return true;
    }
    if (done === 'wait') {
      stats.waits++;
      return 'wait';
    }
    if (!done) return false;
    over();
    let cost: ResidentCost;
    try {
      cost = host.finish(c.def, c.ctx);
    } catch (err) {
      host.abort(c.def, c.ctx);
      failEntry(c.def, messageOf(err));
      return true;
    }
    entries.set(c.def.id, { state: 'loaded', def: c.def, ctx: c.ctx, cost, lastNeeded: tick, error: null });
    resident = add(resident, cost);
    stats.loads++;
    if (demanded.has(c.def.id)) demanded.set(c.def.id, tick + cfg.demandHoldTicks);
    return true;
  };

  /** Demands the districts (first in line, held once loaded) and answers when each is loaded; see `ensureLoaded`. */
  const demand = (ids: string[]): Promise<void> => {
    if (ids.length === 0) return Promise.resolve();
    for (const id of ids) {
      const e = entries.get(id);
      if (e?.state === 'failed') entries.delete(id); // asking again is a retry
      demanded.set(id, e?.state === 'loaded' ? tick + cfg.demandHoldTicks : Infinity);
    }
    dirty = true;
    if (ids.every((id) => entries.get(id)?.state === 'loaded')) return Promise.resolve();
    return new Promise<void>((resolve, reject) => waiters.push({ ids, resolve, reject }));
  };

  return {
    update(focuses) {
      tick++;
      players = focuses;
      const t0 = clock ? clock() : 0;
      for (const [id, until] of demanded) {
        if (until < tick) {
          demanded.delete(id);
          dirty = true;
        }
      }
      if (registry.version !== seenVersion) {
        seenVersion = registry.version;
        nearDefs = registry.all().filter((d) => d.near);
        nearRing = nearDefs.map(() => -1);
        dirty = true;
      }
      if (nearDefs.length && nearMoved(focuses)) dirty = true;
      const sig = sign(focuses);
      if (dirty || sig.length !== signature.length || sig.some((v, i) => v !== signature[i])) {
        signature = sig;
        dirty = false;
        recompute(focuses);
      }
      // "needed" means wanted (inside the load distance): a district that is only kept by the hysteresis does not get younger
      for (const id of wantedSet) {
        const e = entries.get(id);
        if (e) e.lastNeeded = tick;
      }

      // districts that were removed from the registry, or are no longer kept, leave (a few per update)
      let budget = cfg.unloadsPerUpdate;
      const leaving: Entry<Ctx>[] = [];
      for (const e of entries.values()) if (e.state === 'loaded' && (!registry.has(e.def.id) || !keepSet.has(e.def.id))) leaving.push(e);
      leaving.sort((a, b) => a.lastNeeded - b.lastNeeded || (a.def.id < b.def.id ? -1 : 1));
      for (const e of leaving) {
        if (budget-- <= 0) break;
        unload(e, false);
      }
      for (const [id, e] of [...entries]) if (e.state === 'failed' && !keepSet.has(id)) entries.delete(id); // forget a failure once nobody is near
      for (const c of current ? [current, ...parked] : [...parked]) {
        if (registry.has(c.def.id) && keepSet.has(c.def.id)) continue;
        entries.delete(c.def.id);
        abortBuild(c);
      }

      // builds: until the budget is spent, the step cap is reached, or the host says wait. The budget is checked AFTER a step, so every
      // update that has a build to run runs at least one step (a long unload or recompute above cannot starve the build).
      let steps = cfg.stepsPerUpdate;
      const run = (c: Current<Ctx>): boolean | 'wait' => {
        const s0 = clock ? clock() : 0;
        const r = step(c);
        steps--;
        if (clock) {
          const now = clock();
          const took = now - s0;
          stats.buildMs += took;
          if (took > stats.longestStepMs) stats.longestStepMs = took;
          if (now - t0 >= cfg.budgetMs) steps = 0;
        }
        return r;
      };
      // those that waited come first, each as far as it goes; then the one being worked on, and the next while there is room to wait
      for (const c of [...parked]) while (steps > 0 && run(c) === false);
      while (steps > 0) {
        if (!current && !startNext()) break;
        const c = current as unknown as Current<Ctx>;
        if (run(c) !== 'wait') continue;
        if (parked.length >= cfg.waitingBuilds) break;
        parked.push(c);
        current = null;
      }
      settleWaiters();
      if (clock) {
        const took = clock() - t0;
        if (took > stats.longestUpdateMs) stats.longestUpdateMs = took;
      }
    },

    ensureLoaded(x, z) {
      return demand(registry.at(x, z).map((d) => d.id));
    },

    ensureIds(ids) {
      return demand(ids.filter((id) => registry.has(id)));
    },

    state: (id) => entries.get(id)?.state ?? 'unloaded',
    loadedIds: () => [...entries.values()].filter((e) => e.state === 'loaded').map((e) => e.def.id).sort(),
    buildingId: () => (current ?? parked[0])?.def.id ?? null,
    waitingWithin(m) {
      for (const id of wanted) {
        if ((distOf.get(id) ?? 0) > m) continue;
        const e = entries.get(id);
        if (e?.state === 'building') return true;
        if (e) continue; // loaded, or failed
        const def = registry.get(id);
        if (def && !goingPast(def)) return true;
      }
      return false;
    },
    resident: () => resident,
    committed: () => add(resident, reserved()),
    wantedIds: () => [...wanted],
    error: (id) => entries.get(id)?.error ?? null,
    stats: () => ({ ...stats }),
    idle: () => entries.size === 0 && current === null && parked.length === 0 && waiters.length === 0 && demanded.size === 0,
    invalidate() {
      dirty = true;
    },
    setBudget(b) {
      const next = { budgetMs: b.budgetMs ?? cfg.budgetMs, stepsPerUpdate: b.stepsPerUpdate ?? cfg.stepsPerUpdate };
      if (!(next.budgetMs >= 0) || !(next.stepsPerUpdate >= 1)) throw new Error('loader: budgetMs must be 0 or more and stepsPerUpdate 1 or more');
      cfg.budgetMs = next.budgetMs;
      cfg.stepsPerUpdate = next.stepsPerUpdate;
    },
    setTileRadii(r) {
      if (r !== null && !(r.loadM > 0 && r.keepM >= r.loadM && Number.isFinite(r.keepM))) throw new Error('loader: tile radii need loadM above 0 and keepM at least loadM');
      tileRadii = r ? { loadM: r.loadM, keepM: r.keepM } : null;
      dirty = true;
    },
    resetTimings() {
      stats.buildMs = 0;
      stats.longestStepMs = 0;
      stats.longestUpdateMs = 0;
    },
    unloadAll() {
      for (const c of current ? [current, ...parked] : [...parked]) abortBuild(c);
      for (const e of [...entries.values()]) {
        if (e.state === 'loaded') unload(e, false);
        else entries.delete(e.def.id);
      }
      demanded.clear();
      for (const w of waiters.splice(0)) w.reject(new Error('loader: everything was unloaded'));
      dirty = true;
    },
  };
}
