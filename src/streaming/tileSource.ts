// The tile source (streaming PR 5a-2; plan section 2 "tile-addressed districts", section 5, section 8): keeps the district registry in step with
// the player for GENERATED tiles, the ones that are data (pack.ts) and not code. The loader (loader.ts) builds what the registry holds and is near
// a focus; this decides what the registry holds.
//
//   - Wanted: the tiles of the registry rows (rows.ts) whose bounds come within the budget's light radius of any focus point (budget.ts), nearest
//     first. Within the dense radius a tile is built DENSE (everything), farther out LIGHT (tileShape.ts), nothing beyond. A tile stays until it is
//     `hysteresisM` past its edge and keeps its density until it is `hysteresisM` past that edge too, so walking along a border does not build
//     and drop the same tile every few frames (the plan's +0.15 mile).
//   - The cap: the wanted tiles, nearest first, are counted in dense-tile equivalents and the list stops where the budget's `maxResidentDTE` would
//     be passed (a light tile counts 0.16, a dense one 1).
//   - Fetch: a wanted tile's bytes are asked for nearest first, at most `maxInFlight` at once (the given `blob`, packClient.ts). An answer only
//     stores the bytes: registering happens in `update`, so the loader and the registry never change in the middle of a frame. The bytes stay with
//     the tile while it is wanted (a change of density needs no second fetch); a fetch cannot be called off, so one for a tile nobody wants any
//     more keeps its place in the pipe until it answers, and its answer is dropped.
//   - Register: a tile with its bytes is added to the registry (the given `makeInput` makes the district: tileBuild.ts is the three.js one), at
//     most `addsPerUpdate` a frame (the budget's `uploadPerFrame` unless given; every add makes the loader look again at what it wants). A tile whose density changed is REMOVED and added
//     again, and only once the loader has let go of the old build (`gone(id)`): the loader keys its builds by id and would keep the old density.
//   - A tile that fails (no bytes, or `makeInput` threw) is left alone for `retryAfterUpdates` updates and tried again if it is still wanted.
//   - A new budget (the governor stepped a class) is applied at once and without the hysteresis: a phone that was too slow for its class must not
//     keep the extra dense tiles the margin would let it hold.
//   - Cost: the wanted set is recomputed only when a focus point enters another cell (`cellM`, 64 m), when the budget changes or on reset; a quiet
//     frame costs a comparison of a few numbers.
//
// The loader has to look as far as this does: ask `radii()` for the load and keep distances and give them to `loader.setRadii`.
//
// Rules for everything under src/streaming/* (plan section 0.2): a SET of focus points; deterministic (no Math.random, no clock: time is the
// update count, ties break by tile id, an answer from the network only stores bytes); no player singleton; erasable TypeScript only.

import { densityAt, tileCost } from './budget.ts';
import type { TileBudget } from './budget.ts';
import type { FocusPoint } from './loader.ts';
import type { DistrictInput, DistrictRegistry } from './registry.ts';
import { ROW_GENERATED } from './rows.ts';
import type { PackedRows, TileRow } from './rows.ts';
import { builtCounts } from './tileShape.ts';
import type { BuiltDensity } from './tileShape.ts';
import { distanceToBounds, tileBounds, tileId } from './tiles.ts';

/** The plan's +0.15 mile, in metres. */
export const DEFAULT_HYSTERESIS_M = 241.4;

export interface TileSourceOptions<Ctx> {
  registry: DistrictRegistry<Ctx>;
  rows: PackedRows;
  /** The bytes of a tile's blob (packClient.ts `blob`). A rejection makes the tile fail for a while. */
  blob: (row: TileRow) => Promise<Uint8Array>;
  /** The district for a tile at a density (tileBuild.ts). Must be a pure function of its arguments; may throw. */
  makeInput: (row: TileRow, bytes: Uint8Array, density: BuiltDensity) => DistrictInput<Ctx>;
  budget: TileBudget;
  /** True when the loader holds no build of this district (loader.state(id) === 'unloaded'). Default: always. */
  gone?: (id: string) => boolean;
  hysteresisM?: number;
  /** The wanted set is recomputed when a focus point enters another cell of this size (metres). Default 64. */
  cellM?: number;
  /** Districts added per update. Default: the budget's `uploadPerFrame` (1, 2 or 4 by class), so a class step changes the pace. */
  addsPerUpdate?: number;
  /** Updates before a failed tile is tried again. Default 600 (ten seconds at 60 fps). */
  retryAfterUpdates?: number;
}

export interface TileSourceStats {
  /** Tiles wanted now (the cap applied). */
  wanted: number;
  /** Districts this source has in the registry. */
  registered: number;
  /** Fetches running. */
  inFlight: number;
  /** Dense-tile equivalents of the registered tiles at their density. */
  residentDTE: number;
  /** Times the wanted set was recomputed. */
  recomputes: number;
  fetches: number;
  failures: number;
  /** Answers that arrived for a tile nobody wants any more (ignored). */
  stale: number;
  adds: number;
  removes: number;
  /** Removals that were a density change. */
  swaps: number;
  /** Recomputes that dropped tiles because the cap was reached. */
  capped: number;
}

/** How far a wanted tile has come: `registered` (the district is in the registry), `failed` (given up on for now) or `pending` (still being fetched or waiting to be added). */
export interface TileNear {
  id: string;
  state: 'registered' | 'failed' | 'pending';
}

export interface TileSource {
  /** Once a frame with the focus points. */
  update(focuses: ReadonlyArray<FocusPoint>): void;
  /** A new class budget (the governor stepped): the next update recomputes. */
  setBudget(b: TileBudget): void;
  readonly budget: TileBudget;
  /** The distances the loader must use to build what this registers: the light radius, and that plus the hysteresis. */
  radii(): { loadM: number; keepM: number };
  /** Ids of the districts this source has registered, sorted. */
  ids(): string[];
  /** The density a registered tile is built at, or undefined. */
  densityOf(id: string): BuiltDensity | undefined;
  /**
   * The WANTED tiles (the cap applied) whose bounds come within `radiusM` of world (x, z), in the order they are wanted (nearest a focus point first), and how far each has come: what a jump
   * (`streaming.ensureLoaded`) waits on. A tile the cap left out is not here; a point with no tiles near it gives an empty list.
   */
  near(x: number, z: number, radiusM: number): TileNear[];
  /** True when it holds no tile and has no fetch running (the caller may skip `update` when nothing else needs it). */
  idle(): boolean;
  stats(): TileSourceStats;
  /** Takes every district it registered out of the registry and forgets everything; answers still in the air are ignored. */
  reset(): void;
}

type Status = 'wanted' | 'fetching' | 'ready' | 'registered' | 'failed';

interface Tile {
  id: string;
  row: TileRow;
  density: BuiltDensity;
  dte: number;
  bytes: Uint8Array | null;
  status: Status;
  /** The density of the district in the registry, or null. */
  registered: BuiltDensity | null;
  failedAt: number;
}

export function createTileSource<Ctx>(o: TileSourceOptions<Ctx>): TileSource {
  const H = o.hysteresisM ?? DEFAULT_HYSTERESIS_M;
  const retryAfter = o.retryAfterUpdates ?? 600;
  const cellM = o.cellM ?? 64;
  if (!(H >= 0 && (o.addsPerUpdate === undefined || o.addsPerUpdate >= 1) && retryAfter >= 1 && cellM > 0)) throw new Error('tileSource: hysteresisM must be 0 or more, cellM above 0, addsPerUpdate and retryAfterUpdates at least 1');
  const addsPerUpdate = (): number => o.addsPerUpdate ?? budget.uploadPerFrame;
  const gone = o.gone ?? (() => true);
  const grid = o.rows.grid;
  const tiles = new Map<string, Tile>();
  let order: Tile[] = []; // nearest first
  let budget = o.budget;
  let signature: number[] = [];
  let dirty = true;
  /** The budget changed since the last recompute: that one ignores the hysteresis. */
  let fresh = false;
  let settled = true;
  let tick = 0;
  let inFlight = 0;
  const st = { recomputes: 0, fetches: 0, failures: 0, stale: 0, adds: 0, removes: 0, swaps: 0, capped: 0 };

  const dteOf = (row: TileRow, density: BuiltDensity): number => {
    const c = builtCounts(row.buildings, row.roads, density);
    return tileCost(c.buildings, c.roads).dte;
  };

  const sign = (focuses: ReadonlyArray<FocusPoint>): number[] => {
    const out: number[] = [focuses.length];
    for (const f of focuses) out.push(Math.floor(f.x / cellM), Math.floor(f.z / cellM));
    return out;
  };

  const unregister = (t: Tile): void => {
    if (t.registered === null) return;
    o.registry.remove(t.id);
    t.registered = null;
    st.removes++;
  };

  const recompute = (focuses: ReadonlyArray<FocusPoint>): void => {
    st.recomputes++;
    const sticky = !fresh;
    fresh = false;
    const found = new Map<number, number>(); // row position -> distance to the nearest focus
    for (const f of focuses) {
      for (const i of o.rows.within(f.x, f.z, budget.lightRadiusM + H, 0)) {
        const row = o.rows.row(i);
        if (row.kind !== ROW_GENERATED) continue;
        const d = distanceToBounds(tileBounds(grid, row), f.x, f.z);
        const prev = found.get(i);
        if (prev === undefined || d < prev) found.set(i, d);
      }
    }
    const cand = [...found].map(([i, d]) => {
      const row = o.rows.row(i);
      return { row, d, id: tileId(row.level, row.x, row.z) };
    });
    cand.sort((a, b) => a.d - b.d || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const next: Tile[] = [];
    let total = 0;
    let capped = false;
    for (const c of cand) {
      const have = tiles.get(c.id);
      const here = densityAt(c.d, budget);
      const stays = sticky && have !== undefined; // already wanted: it keeps what it has until the hysteresis is used up
      const dense = here === 'dense' || (stays && have.density === 'dense' && c.d <= budget.denseRadiusM + H);
      if (!dense && here === 'none' && !(stays && c.d <= budget.lightRadiusM + H)) continue;
      const density: BuiltDensity = dense ? 'dense' : 'light';
      const dte = dteOf(c.row, density);
      if (total + dte > budget.maxResidentDTE) {
        capped = true;
        break;
      }
      total += dte;
      const t = have ?? { id: c.id, row: c.row, density, dte, bytes: null, status: 'wanted' as Status, registered: null, failedAt: 0 };
      t.row = c.row;
      t.density = density;
      t.dte = dte;
      next.push(t);
    }
    if (capped) st.capped++;
    const keep = new Set(next.map((t) => t.id));
    for (const [id, t] of tiles) {
      if (keep.has(id)) continue;
      unregister(t);
      tiles.delete(id);
    }
    for (const t of next) tiles.set(t.id, t);
    order = next;
    settled = false;
  };

  const startFetch = (t: Tile): void => {
    t.status = 'fetching';
    inFlight++;
    st.fetches++;
    // a promise made from the call, so a blob() that throws at once fails this tile and nothing else
    new Promise<Uint8Array>((resolve) => resolve(o.blob(t.row))).then(
      (bytes) => {
        inFlight--;
        if (tiles.get(t.id) !== t) {
          st.stale++;
          return;
        }
        t.bytes = bytes;
        t.status = 'ready';
        settled = false;
      },
      () => {
        inFlight--;
        if (tiles.get(t.id) !== t) {
          st.stale++;
          return;
        }
        t.status = 'failed';
        t.failedAt = tick;
        st.failures++;
        settled = false;
      },
    );
  };

  const pump = (): void => {
    let adds = 0;
    let allIn = true;
    for (const t of order) {
      if (t.status === 'failed') {
        if (tick - t.failedAt < retryAfter) {
          allIn = false;
          continue;
        }
        t.status = 'wanted';
      }
      if (t.status === 'registered' && t.registered !== t.density) {
        // the density changed: the old build goes first (below it is added again once the loader has let go of it)
        unregister(t);
        st.swaps++;
        t.status = 'ready';
      }
      if (t.status === 'wanted') {
        if (inFlight >= budget.maxInFlight) {
          allIn = false;
          continue;
        }
        startFetch(t);
      }
      if (t.status === 'fetching') {
        allIn = false;
        continue;
      }
      if (t.status === 'ready') {
        if (adds >= addsPerUpdate() || !gone(t.id)) {
          allIn = false;
          continue;
        }
        try {
          const input = o.makeInput(t.row, t.bytes as Uint8Array, t.density);
          if (input.id !== t.id) throw new Error(`tileSource: makeInput made ${input.id} for tile ${t.id}`);
          o.registry.add(input);
        } catch {
          t.status = 'failed';
          t.failedAt = tick;
          t.bytes = null;
          st.failures++;
          allIn = false;
          continue;
        }
        t.registered = t.density;
        t.status = 'registered';
        st.adds++;
        adds++;
      }
    }
    settled = allIn;
  };

  return {
    update(focuses) {
      tick++;
      const sig = sign(focuses);
      if (dirty || sig.length !== signature.length || sig.some((v, i) => v !== signature[i])) {
        signature = sig;
        dirty = false;
        recompute(focuses);
      }
      if (!settled) pump();
    },
    setBudget(b) {
      if (b === budget) return;
      budget = b;
      dirty = true;
      fresh = true;
    },
    get budget() {
      return budget;
    },
    radii: () => ({ loadM: budget.lightRadiusM, keepM: budget.lightRadiusM + H }),
    ids: () => [...tiles.values()].filter((t) => t.registered !== null).map((t) => t.id).sort(),
    densityOf: (id) => tiles.get(id)?.registered ?? undefined,
    near(x, z, radiusM) {
      const out: TileNear[] = [];
      for (const t of order) {
        if (distanceToBounds(tileBounds(grid, t.row), x, z) > radiusM) continue;
        out.push({ id: t.id, state: t.status === 'registered' ? 'registered' : t.status === 'failed' ? 'failed' : 'pending' });
      }
      return out;
    },
    idle: () => tiles.size === 0 && inFlight === 0,
    stats() {
      let registered = 0;
      let dte = 0;
      for (const t of tiles.values()) {
        if (t.registered === null) continue;
        registered++;
        dte += dteOf(t.row, t.registered);
      }
      return { wanted: order.length, registered, inFlight, residentDTE: dte, ...st };
    },
    reset() {
      for (const t of tiles.values()) unregister(t);
      tiles.clear();
      order = [];
      dirty = true;
      settled = true;
    },
  };
}
