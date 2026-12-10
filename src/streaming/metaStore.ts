// The meta store (streaming PR 4; plan section 5, section 0.3e, section 9 row 4).
//
// Holds the meta (meta.ts) the game reads for anything that is only a place on a map:
//   - hero meta, ALWAYS on: every hero district's zones, map shapes, stops and markers, loaded or not (about 0.5 MB for thirty);
//   - fine meta, RANGE-loaded: a generated tile's meta, fetched (through `fetchFine`, PR 5 gives it a real one) for the tiles within
//     `fineRadiusM` of a focus point (a mile and a half by default: 113 tiles, 1.8 MB), nearest first, a few at a time, kept in a
//     least-recently-used set of at most `maxFine`. All 10,000 tiles' fine meta at once is 163 MB of JSON, so it never is;
//   - the tile rows (rows.ts, always on, 200 KB for 10,000) say which tiles exist and what they hold.
//
// The ring of tiles that are wanted is recomputed ONLY when a focus point enters another tile (plan section 5: every 402 m, ten seconds at
// 89 mph), not every frame; `setFocus` with the same tiles costs a handful of arithmetic operations. `ensureLoaded` is for a jump (a
// ride, Continue, a map tap): it puts the tiles around a place at the front of the queue and answers when they are in (or failed).
//
// Plan section 0.2: the focus is a SET of points (a server passes every player); no Math.random, no clock, no player singleton; the
// fetcher is injected and so are the rows. Erasable TypeScript only, no import except sibling modules.

import { checkMeta } from './meta.ts';
import type { DistrictMeta, MetaFeature, MetaInput, MetaMarker, MetaStop } from './meta.ts';
import { pathNear } from './paths.ts';
import type { MetaLane, MetaWalkway } from './paths.ts';
import { ROW_GENERATED } from './rows.ts';
import type { PackedRows, TileRow } from './rows.ts';
import { distanceToBounds, tileAt, tileBounds, tileId } from './tiles.ts';
import type { Bounds } from './tiles.ts';

export interface MetaPoint {
  readonly x: number;
  readonly z: number;
}

export interface MetaStoreOptions {
  /** Fetches one generated tile's fine meta (rejects when it has none). Never called twice at once for one tile. Without it nothing is range-loaded. */
  fetchFine?: (id: string, row: TileRow) => Promise<MetaInput>;
  /** How far from a focus point the fine meta is wanted, metres. Default 2,414 (a mile and a half). */
  fineRadiusM?: number;
  /** How many tiles' fine meta are kept. Default 400. A soft limit: tiles that are wanted now, that a caller of `ensureLoaded` is waiting for, or that the latest `ensureLoaded` asked for, are never dropped. */
  maxFine?: number;
  /** How many fetches run at once. Default 4. */
  maxInFlight?: number;
}

export interface EnsureReport {
  /** Generated tiles within the radius. */
  wanted: number;
  loaded: number;
  failed: number;
}

export interface MetaStoreStats {
  heroes: number;
  fine: number;
  loading: number;
  /** Tiles wanted around the focus points (loaded or not). */
  wanted: number;
  /** Times the ring was recomputed (a focus point entering another tile). */
  recomputes: number;
  requests: number;
  loads: number;
  failures: number;
  evictions: number;
}

export interface MetaStore {
  /** Adds (or replaces) a hero district's always-on meta; returns the checked copy. */
  setHero(meta: MetaInput): DistrictMeta;
  removeHero(id: string): boolean;
  hero(id: string): DistrictMeta | undefined;
  /** The tile rows (null = none). Fine meta of a tile whose row is gone or whose version changed is dropped. */
  setRows(rows: PackedRows | null): void;
  readonly rows: PackedRows | null;
  /** Once a frame: the set of places the player(s) are. Cheap unless one of them entered another tile. */
  setFocus(points: ReadonlyArray<MetaPoint>): void;
  /** How many generated tiles within `radiusM` of (x, z) still need their fine meta (not loaded, not failed). */
  needs(x: number, z: number, radiusM: number): number;
  /** Fetches the fine meta of every generated tile within `radiusM` of (x, z), first in the queue, and answers when each is in or failed. */
  ensureLoaded(x: number, z: number, radiusM: number): Promise<EnsureReport>;
  /** The name of the smallest zone that holds (x, z) in the hero meta or the loaded fine meta, or null. */
  zoneAt(x: number, z: number): string | null;
  featuresWithin(b: Bounds): MetaFeature[];
  /** As `featuresWithin`, `markersWithin`, from hero meta only (the fine meta of tiles reaches the map as pyramid tiles, mapPyramid.ts). */
  heroFeaturesWithin(b: Bounds): MetaFeature[];
  heroMarkersWithin(b: Bounds): MetaMarker[];
  /** The rectangle the hero districts cover together, or null if there are none. */
  heroBounds(): Bounds | null;
  stopsNear(x: number, z: number, radiusM: number): MetaStop[];
  markersWithin(b: Bounds): MetaMarker[];
  /** The walkways and lanes of the hero meta and the loaded fine meta that come within `radiusM` of (x, z), as `{ district, path }` (paths.ts, agents.ts). */
  walkwaysNear(x: number, z: number, radiusM: number): Array<{ district: string; walkway: MetaWalkway }>;
  lanesNear(x: number, z: number, radiusM: number): Array<{ district: string; lane: MetaLane }>;
  /** True when there is nothing here at all (no hero meta, no rows): callers skip their work. */
  idle(): boolean;
  /** Replaces the fetcher (the tile-data loader of PR 5 gives it a real one). Tiles already loaded stay. */
  setFetcher(fn: ((id: string, row: TileRow) => Promise<MetaInput>) | undefined): void;
  /** Lets the tiles that failed be fetched again. */
  retryFailed(): void;
  /** Forgets the fine meta, the failures and the focus (hero meta and rows stay). Fetches already running are ignored when they come back. */
  reset(): void;
  stats(): MetaStoreStats;
}

const intersects = (a: Bounds, b: Bounds): boolean => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
const byId = <T extends { id: string }>(a: T, b: T): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** (The tiling is the rows' own: `rows.grid`, so the store never disagrees with the rows it was given.) */
export function createMetaStore(o: MetaStoreOptions): MetaStore {
  let fetchFine = o.fetchFine;
  const fineRadiusM = o.fineRadiusM ?? 2414;
  const maxFine = o.maxFine ?? 400;
  const maxInFlight = o.maxInFlight ?? 4;
  if (!(fineRadiusM >= 0 && Number.isFinite(fineRadiusM))) throw new Error('metaStore: fineRadiusM must be a number of metres from 0');
  if (!(Number.isInteger(maxFine) && maxFine >= 1)) throw new Error('metaStore: maxFine must be a whole number of at least 1');
  if (!(Number.isInteger(maxInFlight) && maxInFlight >= 1)) throw new Error('metaStore: maxInFlight must be a whole number of at least 1');

  const heroes = new Map<string, DistrictMeta>();
  let heroList: DistrictMeta[] | null = [];
  /** Insertion order is least-recently-used first (a touch deletes and sets again). */
  const fine = new Map<string, DistrictMeta>();
  const fineVersion = new Map<string, number>();
  const loading = new Map<string, Promise<void>>();
  const failed = new Set<string>();
  let rows: PackedRows | null = null;
  let rowsEpoch = 0;
  let generation = 0;
  let focusSig = '';
  let wantedIds: string[] = [];
  let keep = new Set<string>();
  let cursor = 0;
  let priority: string[] = [];
  const pins = new Map<string, number>();
  /** The tiles the latest `ensureLoaded` calls asked for: kept (past `maxFine`) until the next call, so the caller can read what it was told is in. */
  let recent = new Set<string>();
  const waiters: { ids: Set<string>; all: string[]; resolve: (r: EnsureReport) => void }[] = [];
  const counters = { recomputes: 0, requests: 0, loads: 0, failures: 0, evictions: 0 };

  const heroesSorted = (): DistrictMeta[] => (heroList ??= [...heroes.values()].sort(byId));
  const settled = (id: string): boolean => fine.has(id) || failed.has(id);
  const touch = (id: string): DistrictMeta | undefined => {
    const m = fine.get(id);
    if (m) {
      fine.delete(id);
      fine.set(id, m);
    }
    return m;
  };

  const report = (all: string[]): EnsureReport => {
    let loaded = 0;
    let bad = 0;
    for (const id of all) {
      if (fine.has(id)) loaded++;
      else if (failed.has(id)) bad++;
    }
    return { wanted: all.length, loaded, failed: bad };
  };

  const settleWaiters = (): void => {
    for (let i = waiters.length - 1; i >= 0; i--) {
      const w = waiters[i];
      for (const id of [...w.ids]) if (settled(id)) w.ids.delete(id);
      if (w.ids.size === 0) {
        waiters.splice(i, 1);
        for (const id of w.all) {
          const n = (pins.get(id) ?? 0) - 1;
          if (n > 0) pins.set(id, n);
          else pins.delete(id);
        }
        for (const id of w.all) recent.add(id);
        w.resolve(report(w.all));
      }
    }
  };

  const evict = (): void => {
    if (fine.size <= maxFine) return;
    for (const id of [...fine.keys()]) {
      if (fine.size <= maxFine) break;
      if (keep.has(id) || pins.has(id) || recent.has(id)) continue;
      fine.delete(id);
      fineVersion.delete(id);
      counters.evictions++;
    }
  };

  const start = (id: string): void => {
    const row = rows?.find(id);
    if (!row || !fetchFine) {
      failed.add(id);
      counters.failures++;
      return;
    }
    const gen = generation;
    counters.requests++;
    let p: Promise<MetaInput>;
    try {
      p = Promise.resolve(fetchFine(id, row));
    } catch (e) {
      p = Promise.reject(e);
    }
    const done = p
      .then(
        (input) => {
          if (gen !== generation) return;
          fine.set(id, checkMeta(input, id));
          fineVersion.set(id, row.version);
          counters.loads++;
        },
        () => {
          if (gen !== generation) return;
          failed.add(id);
          counters.failures++;
        },
      )
      .catch(() => {
        // checkMeta threw: a tile whose meta is not meta counts as failed
        if (gen !== generation) return;
        failed.add(id);
        counters.failures++;
      })
      .then(() => {
        if (gen !== generation) return;
        loading.delete(id);
        evict();
        settleWaiters();
        pump();
      });
    loading.set(id, done);
  };

  const next = (): string | undefined => {
    while (priority.length > 0) {
      const id = priority[0];
      if (settled(id) || loading.has(id)) priority.shift();
      else return priority.shift();
    }
    while (cursor < wantedIds.length) {
      const id = wantedIds[cursor++];
      if (!settled(id) && !loading.has(id)) return id;
    }
    return undefined;
  };

  const pump = (): void => {
    while (loading.size < maxInFlight) {
      const id = next();
      if (id === undefined) break;
      start(id);
    }
  };

  /** The ids of the generated tiles within `radiusM` of (x, z), nearest first. */
  const idsWithin = (x: number, z: number, radiusM: number): string[] => {
    if (!rows) return [];
    const out: string[] = [];
    for (const i of rows.within(x, z, radiusM, 0)) {
      const r = rows.row(i);
      if (r.kind === ROW_GENERATED) out.push(tileId(0, r.x, r.z));
    }
    return out;
  };

  return {
    setHero(input) {
      const m = checkMeta(input);
      heroes.set(m.id, m);
      heroList = null;
      return m;
    },
    removeHero(id) {
      const had = heroes.delete(id);
      if (had) heroList = null;
      return had;
    },
    hero: (id) => heroes.get(id),
    setRows(packed) {
      rows = packed;
      rowsEpoch++;
      failed.clear();
      for (const id of [...fine.keys()]) {
        const r = packed?.find(id);
        if (!r || r.version !== fineVersion.get(id)) {
          fine.delete(id);
          fineVersion.delete(id);
        }
      }
      focusSig = '';
      wantedIds = [];
      keep = new Set();
      cursor = 0;
    },
    get rows() {
      return rows;
    },
    setFocus(points) {
      if (!rows || !fetchFine) return;
      const tiles: string[] = [];
      for (const p of points) {
        const k = tileAt(rows.grid, 0, p.x, p.z);
        const key = `${k.x},${k.z}`;
        if (!tiles.includes(key)) tiles.push(key);
      }
      tiles.sort();
      const sig = `${rowsEpoch}|${tiles.join(';')}`;
      if (sig === focusSig) return;
      focusSig = sig;
      counters.recomputes++;
      const best = new Map<string, number>();
      for (const p of points) {
        for (const id of idsWithin(p.x, p.z, fineRadiusM)) {
          const row = rows.find(id)!;
          const d = distanceToBounds(tileBounds(rows.grid, row), p.x, p.z);
          const prev = best.get(id);
          if (prev === undefined || d < prev) best.set(id, d);
        }
      }
      wantedIds = [...best.entries()].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map((e) => e[0]);
      keep = new Set(wantedIds);
      cursor = 0;
      pump();
    },
    needs(x, z, radiusM) {
      let n = 0;
      for (const id of idsWithin(x, z, radiusM)) if (!settled(id)) n++;
      return n;
    },
    ensureLoaded(x, z, radiusM) {
      const all = idsWithin(x, z, radiusM);
      recent = new Set(all);
      for (const id of all) touch(id);
      const need = all.filter((id) => !settled(id));
      if (need.length === 0 || !fetchFine) return Promise.resolve(report(all));
      return new Promise<EnsureReport>((resolve) => {
        waiters.push({ ids: new Set(need), all, resolve });
        for (const id of all) pins.set(id, (pins.get(id) ?? 0) + 1);
        priority = need.concat(priority);
        pump();
      });
    },
    zoneAt(x, z) {
      let name: string | null = null;
      let area = Infinity;
      const look = (m: DistrictMeta): void => {
        for (const zn of m.zones) {
          if (x < zn.minX || x > zn.maxX || z < zn.minZ || z > zn.maxZ) continue;
          const a = (zn.maxX - zn.minX) * (zn.maxZ - zn.minZ);
          if (a < area) {
            area = a;
            name = zn.name;
          }
        }
      };
      for (const m of heroesSorted()) if (x >= m.bounds.minX && x <= m.bounds.maxX && z >= m.bounds.minZ && z <= m.bounds.maxZ) look(m);
      if (fine.size > 0 && rows) {
        const k = tileAt(rows.grid, 0, x, z);
        const m = touch(tileId(0, k.x, k.z));
        if (m) look(m);
      }
      return name;
    },
    featuresWithin(b) {
      const out: MetaFeature[] = [];
      const take = (m: DistrictMeta): void => {
        if (!intersects(m.bounds, b)) return;
        for (const f of m.features) if (f.x + f.w / 2 > b.minX && f.x - f.w / 2 < b.maxX && f.z + f.d / 2 > b.minZ && f.z - f.d / 2 < b.maxZ) out.push(f);
      };
      for (const m of heroesSorted()) take(m);
      for (const m of [...fine.values()].sort(byId)) take(m);
      return out;
    },
    heroFeaturesWithin(b) {
      const out: MetaFeature[] = [];
      for (const m of heroesSorted()) {
        if (!intersects(m.bounds, b)) continue;
        for (const f of m.features) if (f.x + f.w / 2 > b.minX && f.x - f.w / 2 < b.maxX && f.z + f.d / 2 > b.minZ && f.z - f.d / 2 < b.maxZ) out.push(f);
      }
      return out;
    },
    heroMarkersWithin(b) {
      const out: MetaMarker[] = [];
      for (const m of heroesSorted()) {
        if (!intersects(m.bounds, b)) continue;
        for (const k of m.markers) if (k.x >= b.minX && k.x < b.maxX && k.z >= b.minZ && k.z < b.maxZ) out.push(k);
      }
      return out;
    },
    heroBounds() {
      let r: Bounds | null = null;
      for (const m of heroesSorted()) {
        r = r ? { minX: Math.min(r.minX, m.bounds.minX), maxX: Math.max(r.maxX, m.bounds.maxX), minZ: Math.min(r.minZ, m.bounds.minZ), maxZ: Math.max(r.maxZ, m.bounds.maxZ) } : m.bounds;
      }
      return r;
    },
    stopsNear(x, z, radiusM) {
      const out: MetaStop[] = [];
      const take = (m: DistrictMeta): void => {
        if (distanceToBounds(m.bounds, x, z) > radiusM) return;
        for (const s of m.stops) if (Math.hypot(s.x - x, s.z - z) <= radiusM) out.push(s);
      };
      for (const m of heroesSorted()) take(m);
      for (const m of [...fine.values()].sort(byId)) take(m);
      return out;
    },
    markersWithin(b) {
      const out: MetaMarker[] = [];
      const take = (m: DistrictMeta): void => {
        if (!intersects(m.bounds, b)) return;
        for (const k of m.markers) if (k.x >= b.minX && k.x < b.maxX && k.z >= b.minZ && k.z < b.maxZ) out.push(k);
      };
      for (const m of heroesSorted()) take(m);
      for (const m of [...fine.values()].sort(byId)) take(m);
      return out;
    },
    walkwaysNear(x, z, radiusM) {
      const out: Array<{ district: string; walkway: MetaWalkway }> = [];
      const take = (m: DistrictMeta): void => {
        if (m.walkways.length === 0) return; // (no early-out on the district's bounds: a path can run past them, over a seam)
        for (const walkway of m.walkways) if (pathNear(walkway, x, z, radiusM)) out.push({ district: m.id, walkway });
      };
      for (const m of heroesSorted()) take(m);
      for (const m of [...fine.values()].sort(byId)) take(m);
      return out;
    },
    lanesNear(x, z, radiusM) {
      const out: Array<{ district: string; lane: MetaLane }> = [];
      const take = (m: DistrictMeta): void => {
        if (m.lanes.length === 0) return;
        for (const lane of m.lanes) if (pathNear(lane, x, z, radiusM)) out.push({ district: m.id, lane });
      };
      for (const m of heroesSorted()) take(m);
      for (const m of [...fine.values()].sort(byId)) take(m);
      return out;
    },
    idle: () => heroes.size === 0 && rows === null,
    setFetcher(fn) {
      fetchFine = fn;
      focusSig = '';
    },
    retryFailed() {
      failed.clear();
      cursor = 0;
      pump();
    },
    reset() {
      generation++;
      fine.clear();
      fineVersion.clear();
      loading.clear();
      failed.clear();
      priority = [];
      pins.clear();
      recent = new Set();
      focusSig = '';
      wantedIds = [];
      keep = new Set();
      cursor = 0;
      for (const w of waiters.splice(0)) w.resolve(report(w.all));
    },
    stats: () => ({ heroes: heroes.size, fine: fine.size, loading: loading.size, wanted: wantedIds.length, ...counters }),
  };
}
