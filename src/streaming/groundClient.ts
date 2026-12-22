// The ground client (terrain PR 11b): reads a baked ground folder (scripts/dem-bake.mjs writes it) and fills a ground set (heightField.ts) with the tiles
// a rectangle of the world needs. It knows nothing about the page: `fetch` and the field reader come in as arguments, so the unit test runs it on bytes
// the baker made, in node.
//
//   <base>manifest.json        the grid, the datum, the tiles that exist (the baker's manifest)
//   <base>0/<x>/<z>.hf         one tile's heights (heightField.ts), like the map pyramid's `map/<level>/<x>/<z>.bin`
//
// A tile that the manifest does not list has no ground (it was outside the sources): the set answers flat 0 there, as it does for a tile not loaded yet.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no player singleton, no
// import except sibling modules, erasable TypeScript only.
import type { GroundSet, HeightField } from './heightField.ts';
import { makeGroundSet } from './heightField.ts';

/** What the client needs of `fetch`'s answer. */
export interface GroundResponse {
  ok: boolean;
  status: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}
export type GroundFetch = (url: string) => Promise<GroundResponse>;

/** The part of the baker's manifest the client reads. */
export interface GroundManifest {
  readonly grid: { readonly tileM: number; readonly originX: number; readonly originZ: number };
  readonly datum: number;
  readonly tiles: ReadonlyArray<{ readonly x: number; readonly z: number }>;
}

const fail = (what: string): never => {
  throw new Error(`groundClient: ${what}`);
};

/** The manifest a file says it is, or an error that names what is wrong with it. */
export function parseGroundManifest(text: string): GroundManifest {
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return fail('manifest.json is not JSON');
  }
  if (j === null || typeof j !== 'object' || j.format !== 1) return fail(`manifest format ${String(j?.format)} is not one this build reads (1)`);
  const g = j.grid as { tileM?: unknown; originX?: unknown; originZ?: unknown; level?: unknown } | undefined;
  if (!g || !(typeof g.tileM === 'number' && g.tileM > 0 && typeof g.originX === 'number' && typeof g.originZ === 'number')) return fail('manifest has no usable grid');
  if (g.level !== 0) return fail(`only level 0 tiles exist so far (the manifest says ${String(g.level)})`);
  const datum = (j.datum as { metres?: unknown } | undefined)?.metres;
  if (typeof datum !== 'number' || !Number.isFinite(datum)) return fail('manifest has no datum');
  const tiles = j.tiles;
  if (!Array.isArray(tiles)) return fail('manifest has no tile list');
  const out: Array<{ x: number; z: number }> = [];
  for (const t of tiles as Array<{ x?: unknown; z?: unknown }>) {
    if (!(Number.isInteger(t?.x) && Number.isInteger(t?.z))) return fail('manifest lists a tile that is not whole numbers');
    out.push({ x: t.x as number, z: t.z as number });
  }
  return Object.freeze({ grid: Object.freeze({ tileM: g.tileM, originX: g.originX, originZ: g.originZ }), datum, tiles: Object.freeze(out) });
}

/** The listed tiles that touch the world rectangle [minX, maxX] x [minZ, maxZ], grown by `margin` metres, in a fixed order (rows, then columns). */
export function tilesCovering(m: GroundManifest, minX: number, minZ: number, maxX: number, maxZ: number, margin = 0): Array<{ x: number; z: number }> {
  const g = m.grid;
  const x0 = Math.floor((minX - margin - g.originX) / g.tileM);
  const x1 = Math.floor((maxX + margin - g.originX) / g.tileM);
  const z0 = Math.floor((minZ - margin - g.originZ) / g.tileM);
  const z1 = Math.floor((maxZ + margin - g.originZ) / g.tileM);
  return m.tiles.filter((t) => t.x >= x0 && t.x <= x1 && t.z >= z0 && t.z <= z1).sort((a, b) => a.z - b.z || a.x - b.x);
}

export interface GroundClient {
  /** The loaded tiles; `set.height` is the function R.setGround takes. */
  readonly set: GroundSet;
  /** Height of the datum above sea level, metres (the baker's `datum`): game y 0 is this high. */
  readonly datum: number;
  readonly manifest: GroundManifest;
  /** Loads the tiles the rectangle needs (those not loaded yet), `concurrency` at a time. Answers how many it loaded and how many bytes it fetched. A tile that fails to load throws. */
  load(minX: number, minZ: number, maxX: number, maxZ: number, margin?: number): Promise<{ loaded: number; bytes: number }>;
  /** Loads every listed tile. */
  loadAll(): Promise<{ loaded: number; bytes: number }>;
}

/** `base` is the folder (with its trailing slash). `readField` is `readHeightField` of heightField.ts (async, inflates a deflated payload). */
export async function createGroundClient(base: string, fetchBytes: GroundFetch, readField: (bytes: Uint8Array) => Promise<HeightField>, concurrency = 6): Promise<GroundClient> {
  const folder = base.endsWith('/') ? base : `${base}/`;
  const res = await fetchBytes(`${folder}manifest.json`);
  if (!res.ok) fail(`manifest.json: HTTP ${res.status}`);
  const manifest = parseGroundManifest(new TextDecoder().decode(new Uint8Array(await res.arrayBuffer())));
  const set = makeGroundSet(manifest.grid);
  const inFlight = new Map<string, Promise<number>>();

  const one = (t: { x: number; z: number }): Promise<number> => {
    if (set.has(t.x, t.z)) return Promise.resolve(0);
    const key = `${t.x}/${t.z}`;
    let p = inFlight.get(key);
    if (!p) {
      p = (async () => {
        const r = await fetchBytes(`${folder}0/${t.x}/${t.z}.hf`);
        if (!r.ok) return fail(`tile ${key}: HTTP ${r.status}`);
        const bytes = new Uint8Array(await r.arrayBuffer());
        set.add(t.x, t.z, await readField(bytes));
        return bytes.length;
      })().finally(() => inFlight.delete(key));
      inFlight.set(key, p);
    }
    return p;
  };

  async function loadTiles(list: Array<{ x: number; z: number }>): Promise<{ loaded: number; bytes: number }> {
    const todo = list.filter((t) => !set.has(t.x, t.z));
    let next = 0;
    let bytes = 0;
    const lane = async (): Promise<void> => {
      while (next < todo.length) bytes += await one(todo[next++]);
    };
    await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, todo.length)) }, lane));
    return { loaded: todo.length, bytes };
  }

  return {
    set,
    datum: manifest.datum,
    manifest,
    load: (minX, minZ, maxX, maxZ, margin = 0) => loadTiles(tilesCovering(manifest, minX, minZ, maxX, maxZ, margin)),
    loadAll: () => loadTiles(manifest.tiles.slice() as Array<{ x: number; z: number }>),
  };
}
