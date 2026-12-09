// The map tile pyramid (streaming PR 4; plan section 0.1 "Borders: minimap and map", section 0.3e).
//
// The phone map cannot hold every building of the valley (all the fine meta of 10,000 tiles is 163 MB of JSON), so what it draws far from the
// Strip comes from a PRE-BAKED PYRAMID of vector tiles, loaded by view: the same tile ids and the same grid as everything else
// (`level/x/z`, tiles.ts), and each level keeps only what is still readable when the map is zoomed out that far (a mile-wide tile keeps the
// buildings you can see at 12 metres a pixel, a 16-mile tile only the roads, the water and the big blocks).
//
//   levelFor(mpp)   which level a zoom (metres per screen pixel) reads: the finest whose tile is at least `minTilePx` wide on screen, so a
//                   view never needs more than (screen / minTilePx + 1)^2 tiles whatever the zoom;
//   query(view)     the tiles of that level that cover the view, nearest the centre first; the ones not in yet are asked for (`fetchTile`,
//                   which PR 5's tile-data loader supplies) four at a time and the rest of the queue is thrown away when the view moves;
//   features(view)  the shapes of the loaded tiles, each once (a road that crosses four tiles is in all four), built only when a tile
//                   arrives or the view crosses into other tiles, so the map can ask every frame;
//   bakeLevel / bakePyramid   the bake itself, pure: the same function the offline tool and the unit tests run, so the format is one thing.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except
// sibling modules, erasable TypeScript only.

import { checkMeta } from './meta.ts';
import type { MetaFeature, MetaMarker } from './meta.ts';
import { parseTileId, tileAt, tileBounds, tileId, tileSize } from './tiles.ts';
import type { Bounds, TileGrid } from './tiles.ts';

/** What a tile on the wire or in a bake holds: its shapes and its markers (both optional). */
export interface MapTileInput {
  features?: ReadonlyArray<MetaFeature>;
  markers?: ReadonlyArray<MetaMarker>;
}

export interface MapTile {
  readonly id: string;
  readonly level: number;
  readonly bounds: Bounds;
  readonly features: ReadonlyArray<MetaFeature>;
  readonly markers: ReadonlyArray<MetaMarker>;
}

/** The part of the world the map shows, and how zoomed it is (metres per CSS pixel, as `StripMap.mpp`). */
export interface MapView {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly mpp: number;
}

/** What a level keeps. Level 0 keeps everything. */
export interface LodRule {
  /** Buildings smaller than this (square metres) are left out. */
  readonly minBuildingM2: number;
  /** Roads narrower than this (metres) are left out. */
  readonly minRoadWidthM: number;
  /** Water, parks and plazas smaller than this (square metres) are left out. */
  readonly minOtherM2: number;
  /** Markers (dots) are kept at this level. */
  readonly markers: boolean;
}

export const LOD: ReadonlyArray<LodRule> = Object.freeze([
  Object.freeze({ minBuildingM2: 0, minRoadWidthM: 0, minOtherM2: 0, markers: true }),
  Object.freeze({ minBuildingM2: 300, minRoadWidthM: 0, minOtherM2: 0, markers: true }),
  Object.freeze({ minBuildingM2: 4000, minRoadWidthM: 8, minOtherM2: 2000, markers: false }),
  Object.freeze({ minBuildingM2: 40000, minRoadWidthM: 14, minOtherM2: 40000, markers: false }),
]);

/** Does a coarser level still show this shape? A road's width is its short side. */
export function keepAtLevel(f: MetaFeature, level: number): boolean {
  const r = LOD[Math.min(Math.max(0, Math.floor(level)), LOD.length - 1)];
  if (f.kind === 'building') return f.w * f.d >= r.minBuildingM2;
  if (f.kind === 'road') return Math.min(f.w, f.d) >= r.minRoadWidthM;
  return f.w * f.d >= r.minOtherM2;
}

const overlaps = (f: MetaFeature, b: Bounds): boolean => f.x + f.w / 2 > b.minX && f.x - f.w / 2 < b.maxX && f.z + f.d / 2 > b.minZ && f.z - f.d / 2 < b.maxZ;

/** The tiles of `level` that a rectangle touches (its edge counts as inside the tile it ends in, not the next). */
function tilesTouching(grid: TileGrid, level: number, minX: number, maxX: number, minZ: number, maxZ: number): { x: number; z: number }[] {
  const a = tileAt(grid, level, minX, minZ);
  const e = 1e-9;
  const b = tileAt(grid, level, maxX - e, maxZ - e);
  const out: { x: number; z: number }[] = [];
  for (let z = a.z; z <= Math.max(a.z, b.z); z++) for (let x = a.x; x <= Math.max(a.x, b.x); x++) out.push({ x, z });
  return out;
}

/**
 * One level of the pyramid: every shape that level still shows, in every tile it touches, and every marker in the tile that holds it.
 * Only tiles that hold something are returned. Deterministic: tiles in id order, shapes in the order given.
 */
export function bakeLevel(grid: TileGrid, features: ReadonlyArray<MetaFeature>, markers: ReadonlyArray<MetaMarker>, level: number): Map<string, MapTileInput> {
  if (!(Number.isInteger(level) && level >= 0 && level < grid.levels)) throw new Error(`mapPyramid: the grid has no level ${level}`);
  const out = new Map<string, { features: MetaFeature[]; markers: MetaMarker[] }>();
  const slot = (x: number, z: number) => {
    const id = tileId(level, x, z);
    let s = out.get(id);
    if (!s) out.set(id, (s = { features: [], markers: [] }));
    return s;
  };
  for (const f of features) {
    if (!keepAtLevel(f, level)) continue;
    for (const t of tilesTouching(grid, level, f.x - f.w / 2, f.x + f.w / 2, f.z - f.d / 2, f.z + f.d / 2)) slot(t.x, t.z).features.push(f);
  }
  const lod = LOD[Math.min(level, LOD.length - 1)];
  if (lod.markers) {
    for (const m of markers) {
      const t = tileAt(grid, level, m.x, m.z);
      slot(t.x, t.z).markers.push(m);
    }
  }
  const ids = [...out.keys()].sort();
  return new Map(ids.map((id) => [id, out.get(id)!]));
}

/** Every level of the grid: the whole pyramid, keyed by tile id. */
export function bakePyramid(grid: TileGrid, features: ReadonlyArray<MetaFeature>, markers: ReadonlyArray<MetaMarker>): Map<string, MapTileInput> {
  const all = new Map<string, MapTileInput>();
  for (let l = 0; l < grid.levels; l++) for (const [id, t] of bakeLevel(grid, features, markers, l)) all.set(id, t);
  return all;
}

export interface MapPyramidOptions {
  /** The tiling (the tile rows' own grid). Without one the pyramid is idle until `setGrid`. */
  grid?: TileGrid | null;
  /** Fetches one tile (rejects when the tile has nothing: an empty tile may also simply be an empty answer). Never twice at once for one tile. */
  fetchTile?: (id: string) => Promise<MapTileInput>;
  /** How many tiles are kept. Default 300. Tiles of the latest view are never dropped, so this is a soft limit. */
  maxTiles?: number;
  /** How many fetches run at once. Default 4. */
  maxInFlight?: number;
  /** How wide a tile must be on screen for its level to be read (CSS pixels). Default 96. */
  minTilePx?: number;
}

export interface MapQuery {
  level: number;
  /** The tiles of the view that are in, nearest the centre first. */
  tiles: ReadonlyArray<MapTile>;
  /** Tiles of the view not in yet (asked for, or waiting for a slot). */
  loading: number;
  failed: number;
}

export interface MapPyramidStats {
  tiles: number;
  loading: number;
  queued: number;
  failed: number;
  requests: number;
  loads: number;
  failures: number;
  evictions: number;
}

export interface MapPyramid {
  /** True when there is nothing to show or ask for: no grid, or no tile and no fetcher. */
  idle(): boolean;
  /** Gives the pyramid its grid (or none) and forgets every tile: tile ids mean nothing in another grid. */
  setGrid(grid: TileGrid | null): void;
  levelFor(mpp: number): number;
  /** The ids of the tiles that cover the view at its level, nearest the centre first (none when the view is not a view). */
  tilesIn(view: MapView): string[];
  query(view: MapView): MapQuery;
  /** The shapes of the loaded tiles of the view, each once. The same array comes back while nothing changed: do not edit it. */
  features(view: MapView): ReadonlyArray<MetaFeature>;
  markers(view: MapView): ReadonlyArray<MetaMarker>;
  /** Puts a tile in by hand (a tile baked in memory, or fetched somewhere else). */
  put(id: string, input: MapTileInput): MapTile;
  setFetcher(fn: ((id: string) => Promise<MapTileInput>) | undefined): void;
  retryFailed(): void;
  /** Forgets every tile and every failure; fetches still running are ignored when they come back. */
  reset(): void;
  stats(): MapPyramidStats;
}

/** The most tiles one view may ask for; a view needing more is not a view (a zoom of 0, a NaN) and gets none. */
const MAX_VIEW_TILES = 1024;

export function createMapPyramid(o: MapPyramidOptions): MapPyramid {
  let grid: TileGrid | null = o.grid ?? null;
  let fetchTile = o.fetchTile;
  const maxTiles = o.maxTiles ?? 300;
  const maxInFlight = o.maxInFlight ?? 4;
  const minTilePx = o.minTilePx ?? 96;
  if (!(Number.isInteger(maxTiles) && maxTiles >= 1)) throw new Error('mapPyramid: maxTiles must be a whole number of at least 1');
  if (!(Number.isInteger(maxInFlight) && maxInFlight >= 1)) throw new Error('mapPyramid: maxInFlight must be a whole number of at least 1');
  if (!(minTilePx > 0 && Number.isFinite(minTilePx))) throw new Error('mapPyramid: minTilePx must be a positive number of pixels');

  /** Least recently used first. */
  const tiles = new Map<string, MapTile>();
  const loading = new Map<string, true>();
  const failed = new Set<string>();
  let queue: string[] = [];
  let viewIds = new Set<string>();
  let generation = 0;
  /** Bumped whenever the set of loaded tiles changes. */
  let version = 0;
  let memo: { key: string; features: MetaFeature[]; markers: MetaMarker[] } | null = null;
  const counters = { requests: 0, loads: 0, failures: 0, evictions: 0 };

  const levelFor = (mpp: number): number => {
    if (!grid || !(mpp > 0 && Number.isFinite(mpp))) return 0;
    for (let l = 0; l < grid.levels; l++) if (tileSize(grid, l) / mpp >= minTilePx) return l;
    return grid.levels - 1;
  };

  const tilesIn = (v: MapView): string[] => {
    if (!grid) return [];
    const level = levelFor(v.mpp);
    if (!(v.maxX > v.minX && v.maxZ > v.minZ) || ![v.minX, v.maxX, v.minZ, v.maxZ].every(Number.isFinite)) return [];
    const a = tileAt(grid, level, v.minX, v.minZ);
    const b = tileAt(grid, level, v.maxX, v.maxZ);
    if ((b.x - a.x + 1) * (b.z - a.z + 1) > MAX_VIEW_TILES) return [];
    const cx = (v.minX + v.maxX) / 2;
    const cz = (v.minZ + v.maxZ) / 2;
    const out: { id: string; d: number }[] = [];
    for (let z = a.z; z <= b.z; z++) {
      for (let x = a.x; x <= b.x; x++) {
        const tb = tileBounds(grid, { level, x, z });
        const d = Math.hypot((tb.minX + tb.maxX) / 2 - cx, (tb.minZ + tb.maxZ) / 2 - cz);
        out.push({ id: tileId(level, x, z), d });
      }
    }
    out.sort((p, q) => p.d - q.d || (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
    return out.map((e) => e.id);
  };

  const evict = (): void => {
    if (tiles.size <= maxTiles) return;
    for (const id of [...tiles.keys()]) {
      if (tiles.size <= maxTiles) break;
      if (viewIds.has(id)) continue;
      tiles.delete(id);
      counters.evictions++;
      version++;
    }
  };

  const make = (id: string, input: MapTileInput): MapTile => {
    if (!grid) throw new Error('mapPyramid: no grid yet');
    const p = parseTileId(id);
    if (!p || p.level >= grid.levels) throw new Error(`mapPyramid: ${JSON.stringify(id)} is not a tile of this grid`);
    const b = tileBounds(grid, p);
    const m = checkMeta({ id, bounds: b, features: input?.features, markers: input?.markers }, id);
    return Object.freeze({ id, level: p.level, bounds: m.bounds, features: m.features, markers: m.markers });
  };

  const start = (id: string): void => {
    const gen = generation;
    counters.requests++;
    loading.set(id, true);
    let p: Promise<MapTileInput>;
    try {
      p = Promise.resolve(fetchTile!(id));
    } catch (e) {
      p = Promise.reject(e);
    }
    p.then((input) => {
      if (gen !== generation) return;
      tiles.set(id, make(id, input));
      version++;
      counters.loads++;
    })
      .catch(() => {
        if (gen !== generation) return;
        failed.add(id);
        counters.failures++;
      })
      .then(() => {
        if (gen !== generation) return;
        loading.delete(id);
        evict();
        pump();
      });
  };

  const pump = (): void => {
    if (!fetchTile) return;
    while (loading.size < maxInFlight && queue.length > 0) {
      const id = queue.shift()!;
      if (tiles.has(id) || loading.has(id)) continue; // (query never queues a failed tile)
      start(id);
    }
  };

  const query = (v: MapView): MapQuery => {
    const ids = tilesIn(v);
    const level = levelFor(v.mpp);
    viewIds = new Set(ids);
    const have: MapTile[] = [];
    let waiting = 0;
    let bad = 0;
    const missing: string[] = [];
    for (const id of ids) {
      const t = tiles.get(id);
      if (t) {
        tiles.delete(id);
        tiles.set(id, t);
        have.push(t);
      } else if (failed.has(id)) {
        bad++;
      } else {
        waiting++;
        if (!loading.has(id)) missing.push(id);
      }
    }
    queue = missing;
    pump();
    return { level, tiles: have, loading: waiting, failed: bad };
  };

  const gather = (v: MapView): { features: MetaFeature[]; markers: MetaMarker[] } => {
    const q = query(v);
    // the same tiles in another order (the view moved a little) are the same answer
    const key = `${q.level}|${q.tiles.map((t) => t.id).sort().join(',')}|${version}`;
    if (memo && memo.key === key) return memo;
    const seen = new Set<string>();
    const features: MetaFeature[] = [];
    const markers: MetaMarker[] = [];
    for (const t of q.tiles) {
      for (const f of t.features) {
        const k = `${f.kind}|${f.x}|${f.z}|${f.w}|${f.d}`;
        if (seen.has(k)) continue;
        seen.add(k);
        features.push(f);
      }
      for (const m of t.markers) markers.push(m);
    }
    memo = { key, features, markers };
    return memo;
  };

  const clear = (): void => {
    generation++;
    tiles.clear();
    loading.clear();
    failed.clear();
    queue = [];
    viewIds = new Set();
    memo = null;
    version++;
  };

  return {
    idle: () => !grid || (tiles.size === 0 && loading.size === 0 && !fetchTile),
    setGrid(g) {
      grid = g;
      clear();
    },
    levelFor,
    tilesIn,
    query,
    features: (v) => gather(v).features,
    markers: (v) => gather(v).markers,
    put(id, input) {
      const t = make(id, input);
      tiles.delete(id);
      tiles.set(id, t);
      failed.delete(id);
      version++;
      evict();
      return t;
    },
    setFetcher(fn) {
      fetchTile = fn;
    },
    retryFailed() {
      failed.clear();
    },
    reset: clear,
    stats: () => ({ tiles: tiles.size, loading: loading.size, queued: queue.length, failed: failed.size, ...counters }),
  };
}

/** What the phone map reads for the places it has no built shapes for (StripMap's `layer`): hero meta always, the pyramid's tiles by view. */
export interface MapLayer {
  /** True when there is nothing to draw: the map skips the layer entirely and is the map it always was. */
  idle(): boolean;
  features(view: MapView): ReadonlyArray<MetaFeature>;
  markers(view: MapView): ReadonlyArray<MetaMarker>;
  /** Where the map may pan and zoom out to beyond the Strip's own shapes: the valley's tiles and the hero districts together, or null. */
  bounds(): Bounds | null;
}

export interface MapLayerSources {
  pyramid: MapPyramid;
  heroFeatures(b: Bounds): ReadonlyArray<MetaFeature>;
  heroMarkers(b: Bounds): ReadonlyArray<MetaMarker>;
  /** True when there is no hero meta at all. */
  noHeroes(): boolean;
  /** The extent of everything there is (rows and hero districts), or null. */
  extent(): Bounds | null;
}

const NONE: ReadonlyArray<never> = Object.freeze([]);

/** Joins the always-on hero meta and the pyramid into the one thing the map asks. */
export function createMapLayer(src: MapLayerSources): MapLayer {
  const box = (v: MapView): Bounds => ({ minX: v.minX, maxX: v.maxX, minZ: v.minZ, maxZ: v.maxZ });
  return {
    idle: () => src.noHeroes() && src.pyramid.idle(),
    features(v) {
      const heroes = src.noHeroes() ? NONE : src.heroFeatures(box(v));
      const tiles = src.pyramid.idle() ? NONE : src.pyramid.features(v);
      if (heroes.length === 0) return tiles;
      if (tiles.length === 0) return heroes;
      return [...tiles, ...heroes];
    },
    markers(v) {
      const heroes = src.noHeroes() ? NONE : src.heroMarkers(box(v));
      const tiles = src.pyramid.idle() ? NONE : src.pyramid.markers(v);
      if (heroes.length === 0) return tiles;
      if (tiles.length === 0) return heroes;
      return [...tiles, ...heroes];
    },
    bounds: () => src.extent(),
  };
}
