// The district registry (streaming PR 2; plan section 0.1 row 2, section 2, section 5).
//
// Every place the loader can bring in is one row here: a hero district under its name ('mandalay-bay') or a generated tile under its id
// ('0/12/-7'). The row says where the district is (bounds, and the origin its group sits at), which data it was made from (version, seed),
// what it is expected to cost once loaded (the loader keeps the resident total under a cap, section 8) and how to build it: a generator
// function that makes the district's meshes, colliders, light anchors and the rest into the context the host gives it, one step at a
// time, so the loader can spread the work over frames (PR 3 makes that a time budget).
//
// The registry is data only: it never builds, loads or touches the scene. It is generic over the build context (`Ctx`), so this module
// knows nothing about three.js; the three.js side is districtBuilder.ts.
//
// Plan section 0.2: a district is a pure function of (id, version, seed); no Math.random, no clock. Rows are returned in id order, so two
// runs agree.

import type { DistrictFrame } from './address.ts';
import { makeFrame } from './address.ts';
import { checkMeta } from './meta.ts';
import type { DistrictMeta, MetaInput } from './meta.ts';
import { parseTileId, distanceToBounds } from './tiles.ts';
import type { Bounds } from './tiles.ts';

/** What a loaded district holds: the three numbers the resident budget counts (plan section 8). */
export interface ResidentCost {
  readonly vertices: number;
  readonly geometryMB: number;
  readonly canvasMB: number;
}

/** A build step's report; the loader ignores the value and only counts the steps. */
export type BuildStepResult = unknown;

/** One district, as the registry keeps it. */
export interface DistrictDef<Ctx = unknown> {
  readonly id: string;
  readonly kind: 'hero' | 'tile';
  /** The ground the district covers; the loader measures distances to this rectangle. */
  readonly bounds: Bounds;
  /** Where its group sits in the world (doubles); everything in the district is built relative to it (address.ts). */
  readonly frame: DistrictFrame;
  /** Version of the data the district is made from; part of what the build is a function of. */
  readonly version: number;
  readonly seed: number;
  /** It lays road or pavement someone drives on: the loader builds it first when it is near (loader.ts). */
  readonly ground?: boolean;
  /**
   * Its own distances, in place of the loader's: loaded within `loadM` metres of where a player IS (not of where he is going) and kept to `keepM`.
   * For what is only worth its memory close by: the inside of a building (src/gameplay/). With `maxSpeed` (metres a second) it is not started while
   * everybody within `loadM` is in a car or on a ride faster than that: nobody walks into a building from there. `ensureLoaded` starts it at any speed.
   * `among`: of all the districts of that group only the nearest `most` are loaded at once (a row of shops, each with its own room).
   * `thin`: like the big ones it goes without its small parts while nobody is near (farLite.ts): streets and planting. Its builder keeps no geometry to move later.
   * `batched`: its far half is drawn in batches as well (farBatch.ts), for a building with many materials.
   */
  readonly near?: { readonly loadM: number; readonly keepM: number; readonly maxSpeed?: number; readonly thin?: boolean; readonly batched?: boolean; readonly among?: { readonly group: string; readonly most: number } };
  /** What the district is expected to cost resident; the host measures the real cost when the build finishes. */
  readonly estimate: ResidentCost;
  /** Makes the district into `ctx`, yielding between steps (one building, one texture). Must be a pure function of (id, version, seed). */
  readonly build: (ctx: Ctx) => Generator<BuildStepResult, void, void>;
  /** The district's always-on meta (zones, map shapes, stops, markers; meta.ts): read by the map and the zone name whether it is built or not. */
  readonly meta?: DistrictMeta;
}

/** What `add` takes: only `id`, `bounds` and `build` are required. */
export interface DistrictInput<Ctx = unknown> {
  id: string;
  bounds: Bounds;
  build: (ctx: Ctx) => Generator<BuildStepResult, void, void>;
  /** 'tile' needs a tile id (`level/x/z`); the default is 'tile' for a tile id and 'hero' for any other name. */
  kind?: 'hero' | 'tile';
  /** The origin of the district's group: the middle of its bounds on flat ground unless given. */
  origin?: { x: number; y?: number; z: number };
  version?: number;
  seed?: number;
  ground?: boolean;
  near?: { loadM: number; keepM: number; maxSpeed?: number; thin?: boolean; batched?: boolean; among?: { group: string; most: number } };
  estimate?: Partial<ResidentCost>;
  /** Its meta; the id and the bounds default to the district's (the id has to be the district's if given). */
  meta?: Omit<MetaInput, 'id' | 'bounds'> & { id?: string; bounds?: Bounds };
}

export interface DistrictRegistry<Ctx = unknown> {
  /** Adds a district; throws on a bad row or an id already there. */
  add(input: DistrictInput<Ctx>): DistrictDef<Ctx>;
  remove(id: string): boolean;
  get(id: string): DistrictDef<Ctx> | undefined;
  has(id: string): boolean;
  readonly size: number;
  /** Changes whenever a district is added or removed (the loader recomputes what it wants when it changes). */
  readonly version: number;
  /** Every district, in id order. */
  all(): ReadonlyArray<DistrictDef<Ctx>>;
  /** The districts whose bounds come within `radius` metres of world (x, z), in id order. */
  within(x: number, z: number, radius: number): DistrictDef<Ctx>[];
  /** The districts whose bounds contain world (x, z) (min edge in, max edge out), in id order. */
  at(x: number, z: number): DistrictDef<Ctx>[];
}

const byId = <T extends { id: string }>(a: T, b: T): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const num = (what: string, v: unknown, min = -Infinity): number => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min) throw new Error(`registry: ${what} must be a finite number${min > -Infinity ? ` of at least ${min}` : ''} (${String(v)})`);
  return v;
};

/** The row a registry keeps for `input`, checked and frozen. */
export function makeDef<Ctx>(input: DistrictInput<Ctx>): DistrictDef<Ctx> {
  const id = input.id;
  if (typeof id !== 'string' || id === '' || /[\s\u0000-\u001f]/.test(id)) throw new Error(`registry: a district id is a name without spaces (${JSON.stringify(id)})`);
  if (typeof input.build !== 'function') throw new Error(`registry: ${id} has no build function`);
  const b = input.bounds;
  const bounds: Bounds = Object.freeze({ minX: num(`${id} minX`, b?.minX), maxX: num(`${id} maxX`, b?.maxX), minZ: num(`${id} minZ`, b?.minZ), maxZ: num(`${id} maxZ`, b?.maxZ) });
  if (!(bounds.maxX > bounds.minX && bounds.maxZ > bounds.minZ)) throw new Error(`registry: ${id} has empty bounds`);
  const isTile = parseTileId(id) !== null;
  const kind = input.kind ?? (isTile ? 'tile' : 'hero');
  if (kind === 'tile' && !isTile) throw new Error(`registry: ${id} is not a tile id (level/x/z)`);
  if (kind === 'hero' && isTile) throw new Error(`registry: ${id} looks like a tile id, so it must be a tile`);
  const version = num(`${id} version`, input.version ?? 1, 0);
  if (!Number.isInteger(version)) throw new Error(`registry: ${id} version must be a whole number`);
  const seed = num(`${id} seed`, input.seed ?? 0);
  const o = input.origin;
  const frame = makeFrame(id, num(`${id} origin x`, o ? o.x : (bounds.minX + bounds.maxX) / 2), num(`${id} origin y`, o?.y ?? 0), num(`${id} origin z`, o ? o.z : (bounds.minZ + bounds.maxZ) / 2));
  const e = input.estimate ?? {};
  const estimate: ResidentCost = Object.freeze({ vertices: num(`${id} estimate vertices`, e.vertices ?? 0, 0), geometryMB: num(`${id} estimate geometryMB`, e.geometryMB ?? 0, 0), canvasMB: num(`${id} estimate canvasMB`, e.canvasMB ?? 0, 0) });
  const top = input.near?.maxSpeed === undefined ? {} : { maxSpeed: num(`${id} near maxSpeed`, input.near.maxSpeed, 0) };
  const among = input.near?.among && { among: Object.freeze({ group: input.near.among.group, most: num(`${id} near among most`, input.near.among.most, 1) }) };
  const near = input.near ? Object.freeze({ loadM: num(`${id} near loadM`, input.near.loadM, 0), keepM: num(`${id} near keepM`, input.near.keepM, 0), ...top, ...(input.near.thin ? { thin: true } : {}), ...(input.near.batched ? { batched: true } : {}), ...among }) : undefined;
  if (near && !(near.loadM > 0 && near.keepM >= near.loadM)) throw new Error(`registry: ${id} near needs loadM above 0 and keepM at least loadM`);
  const meta = input.meta ? checkMeta({ ...input.meta, id: input.meta.id ?? id, bounds: input.meta.bounds ?? bounds }, id) : undefined;
  return Object.freeze({ id, kind, bounds, frame, version, seed, estimate, build: input.build, ...(meta ? { meta } : {}), ...(input.ground ? { ground: true } : {}), ...(near ? { near } : {}) });
}

export function createRegistry<Ctx = unknown>(): DistrictRegistry<Ctx> {
  const rows = new Map<string, DistrictDef<Ctx>>();
  let sorted: DistrictDef<Ctx>[] | null = [];
  let version = 0;
  const list = (): DistrictDef<Ctx>[] => (sorted ??= [...rows.values()].sort(byId));
  return {
    add(input) {
      const def = makeDef(input);
      if (rows.has(def.id)) throw new Error(`registry: ${def.id} is already registered`);
      rows.set(def.id, def);
      sorted = null;
      version++;
      return def;
    },
    remove(id) {
      const had = rows.delete(id);
      if (had) {
        sorted = null;
        version++;
      }
      return had;
    },
    get: (id) => rows.get(id),
    has: (id) => rows.has(id),
    get size() {
      return rows.size;
    },
    get version() {
      return version;
    },
    all: list,
    within(x, z, radius) {
      const out: DistrictDef<Ctx>[] = [];
      for (const d of list()) if (distanceToBounds(d.bounds, x, z) <= radius) out.push(d);
      return out;
    },
    at(x, z) {
      const out: DistrictDef<Ctx>[] = [];
      for (const d of list()) if (x >= d.bounds.minX && x < d.bounds.maxX && z >= d.bounds.minZ && z < d.bounds.maxZ) out.push(d);
      return out;
    },
  };
}
