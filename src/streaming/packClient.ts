// The pack client (streaming PR 5; plan section 0.1 row 3): fetches the tile registry, a generated tile's blob and a map tile from a pack
// (pack.ts) and hands them to the rest of the streaming code as the two fetchers `TileData` wants. It holds no clock and no network of its
// own: `fetch` and `sleep` are given, so the unit tests run it against a fake server and the game gives it the browser's.
//
//   loadIndex()      GET index.bin once: the tile rows (200 KB for 10,000 tiles).
//   blob(row)        ONE range request into tiles.bin for the row's offset and length (1 to 5 KB). Kept in a small LRU, and a second ask while
//                    the first is in the air shares it, so a tile whose meta was fetched first is not fetched again when it is built.
//   fetchMeta        a tile's fine meta, read from the same blob (what metaStore.ts calls).
//   fetchMapTile     GET map/<level>/<x>/<z>.bin (what mapPyramid.ts calls). A tile that is not there is an empty tile: the bake writes only
//                    tiles that hold something.
//
// What it will not do: parse a body that is not what was asked for. A server or a CDN that ignores `Range` answers 200 with the whole pack
// (20 MB for one 5 KB tile): that is refused, by name, before the body is read when `Content-Length` shows it. A 206 whose `Content-Range`
// is not the range asked for, or whose body is not the row's length, is refused. A 404 on a blob is "the pack does not have it".
// Retried (with the injected `sleep` between, doubling): network errors, 408, 429 and 5xx. Never retried: anything the server answered
// firmly (404, a refused body, an index that is not an index), so a wrong address fails at once instead of three times.
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except
// sibling modules, erasable TypeScript only.

import type { MapTileInput } from './mapPyramid.ts';
import type { MetaInput } from './meta.ts';
import { decodeIndex, decodeMapTile, decodeTileMeta } from './pack.ts';
import type { PackedRows, TileRow } from './rows.ts';
import { parseTileId, tileBounds, tileId } from './tiles.ts';

/** The part of a fetch Response the client reads (the browser's Response has it; so does a fake). */
export interface PackResponse {
  readonly status: number;
  readonly headers: { get(name: string): string | null };
  arrayBuffer(): Promise<ArrayBuffer>;
}
export type PackFetch = (url: string, init: { headers?: Record<string, string> }) => Promise<PackResponse>;

export interface PackClientOptions {
  /** Where the pack's files are, for example `https://catsmoke-tiles.lou.zone/v1/` (a missing trailing slash is added). */
  base: string;
  fetch: PackFetch;
  /** Tries after the first one for a network error, 408, 429 or 5xx. Default 2. */
  retries?: number;
  /** Waits `ms` between tries; without it the next try follows at once. */
  sleep?: (ms: number) => Promise<void>;
  /** The wait before the first retry; it doubles each time. Default 250. */
  backoffMs?: number;
  /** Blobs kept. Default 8. */
  blobCache?: number;
}

export interface PackClientStats {
  /** Requests sent, retries included. */
  requests: number;
  retries: number;
  /** Fetches that gave up (the caller saw a rejection). */
  failures: number;
  /** Body bytes accepted. */
  bytes: number;
  /** Blobs answered from the cache or from a request already in the air. */
  cacheHits: number;
  /** Map tiles the pack does not have (empty tiles). */
  missing: number;
  /** Blobs held now. */
  cached: number;
}

/** What `streaming.setTileData` takes (streaming.ts `TileData`), without importing three.js. */
export interface PackTileData {
  rows: PackedRows;
  fetchMeta: (id: string, row: TileRow) => Promise<MetaInput>;
  fetchMapTile: (id: string) => Promise<MapTileInput>;
}

export interface PackClient {
  loadIndex(): Promise<PackedRows>;
  /** Loads the index and answers with the tile data to give the streaming code. */
  open(): Promise<PackTileData>;
  blob(row: TileRow): Promise<Uint8Array>;
  fetchMeta(id: string, row: TileRow): Promise<MetaInput>;
  fetchMapTile(id: string): Promise<MapTileInput>;
  stats(): PackClientStats;
}

/** An answer the client will not retry. */
class Firm extends Error {}

const retryable = (status: number): boolean => status === 408 || status === 429 || status >= 500;

export function createPackClient(o: PackClientOptions): PackClient {
  const base = o.base.endsWith('/') ? o.base : `${o.base}/`;
  const retries = o.retries ?? 2;
  const backoff = o.backoffMs ?? 250;
  const capacity = Math.max(1, o.blobCache ?? 8);
  if (!(Number.isInteger(retries) && retries >= 0)) throw new Error('packClient: retries must be a whole number from 0');
  const st: PackClientStats = { requests: 0, retries: 0, failures: 0, bytes: 0, cacheHits: 0, missing: 0, cached: 0 };
  let rows: PackedRows | null = null;

  /** One GET with the retry rule; `accept` turns a response into bytes (or throws Firm) and may answer null for "not there". */
  const get = async (url: string, headers: Record<string, string> | undefined, accept: (r: PackResponse) => Promise<Uint8Array | null>): Promise<Uint8Array | null> => {
    let wait = backoff;
    for (let attempt = 0; ; attempt++) {
      let res: PackResponse | null = null;
      let why = '';
      st.requests++;
      try {
        res = await o.fetch(url, headers ? { headers } : {});
      } catch (e) {
        why = `the request failed (${e instanceof Error ? e.message : String(e)})`;
      }
      if (res && retryable(res.status)) {
        why = `the server answered ${res.status}`;
        res = null;
      }
      if (res) {
        try {
          return await accept(res);
        } catch (e) {
          if (e instanceof Firm) {
            st.failures++;
            throw new Error(`packClient: ${url}: ${e.message}`);
          }
          why = `the body could not be read (${e instanceof Error ? e.message : String(e)})`;
        }
      }
      if (attempt >= retries) {
        st.failures++;
        throw new Error(`packClient: ${url}: ${why}, ${attempt + 1} tries`);
      }
      st.retries++;
      if (o.sleep) await o.sleep(wait);
      wait *= 2;
    }
  };

  const whole = async (res: PackResponse, what: string): Promise<Uint8Array> => {
    if (res.status !== 200) throw new Firm(`${what} answered ${res.status}`);
    const b = new Uint8Array(await res.arrayBuffer());
    st.bytes += b.length;
    return b;
  };

  const blobs = new Map<string, Promise<Uint8Array>>();
  const blobKey = (r: TileRow): string => `${tileId(r.level, r.x, r.z)}@${r.version}`;

  const range = async (r: TileRow): Promise<Uint8Array> => {
    const first = r.packOffset;
    const last = r.packOffset + r.packLength - 1;
    if (r.packLength === 0) throw new Error(`packClient: the tile ${tileId(r.level, r.x, r.z)} has no data in the pack`);
    const b = await get(`${base}tiles.bin`, { Range: `bytes=${first}-${last}` }, async (res) => {
      if (res.status === 404) throw new Firm('the pack file is not there (404)');
      if (res.status === 200) {
        const len = Number(res.headers.get('content-length'));
        if (!(first === 0 && len === r.packLength)) throw new Firm(`the server ignored the Range header and sent the whole file${Number.isFinite(len) && len > 0 ? ` (${len} bytes)` : ''}`);
      } else if (res.status === 206) {
        const cr = res.headers.get('content-range');
        if (cr !== null) {
          const m = /^bytes (\d+)-(\d+)\/(\d+|\*)$/.exec(cr.trim());
          if (!m || Number(m[1]) !== first || Number(m[2]) !== last) throw new Firm(`the server answered ${cr}, not bytes ${first}-${last}`);
        }
      } else {
        throw new Firm(`the server answered ${res.status}`);
      }
      const body = new Uint8Array(await res.arrayBuffer());
      if (body.length !== r.packLength) throw new Firm(`the body is ${body.length} bytes, the row says ${r.packLength}`);
      st.bytes += body.length;
      return body;
    });
    return b as Uint8Array;
  };

  const blob = (r: TileRow): Promise<Uint8Array> => {
    const key = blobKey(r);
    const have = blobs.get(key);
    if (have) {
      st.cacheHits++;
      blobs.delete(key); // most recently used goes to the back
      blobs.set(key, have);
      return have;
    }
    const p = range(r);
    blobs.set(key, p);
    p.then(
      () => {
        st.cached = blobs.size;
      },
      () => {
        if (blobs.get(key) === p) blobs.delete(key); // a failure is not remembered: the next ask tries again
        st.cached = blobs.size;
      },
    );
    while (blobs.size > capacity) blobs.delete(blobs.keys().next().value as string);
    st.cached = blobs.size;
    return p;
  };

  const need = (): PackedRows => {
    if (!rows) throw new Error('packClient: the index is not loaded yet');
    return rows;
  };

  const loadIndex = async (): Promise<PackedRows> => {
    const b = await get(`${base}index.bin`, undefined, (res) => whole(res, 'the index'));
    try {
      rows = decodeIndex(b as Uint8Array);
    } catch (e) {
      st.failures++;
      throw new Error(`packClient: ${base}index.bin: ${e instanceof Error ? e.message : String(e)}`);
    }
    return rows;
  };

  const fetchMeta = async (id: string, row: TileRow): Promise<MetaInput> => {
    const grid = need().grid;
    const k = parseTileId(id);
    if (!k || k.level !== row.level || k.x !== row.x || k.z !== row.z) throw new Error(`packClient: the row is not the tile ${id}`);
    const part = decodeTileMeta(await blob(row));
    return { ...(part ?? {}), id, bounds: tileBounds(grid, k) };
  };

  const fetchMapTile = async (id: string): Promise<MapTileInput> => {
    const k = parseTileId(id);
    if (!k) throw new Error(`packClient: ${id} is not a tile id`);
    const b = await get(`${base}map/${k.level}/${k.x}/${k.z}.bin`, undefined, async (res) => {
      if (res.status === 404) return null;
      return whole(res, 'the map tile');
    });
    if (b === null) {
      st.missing++;
      return { features: [], markers: [] };
    }
    try {
      return decodeMapTile(b);
    } catch (e) {
      st.failures++;
      throw new Error(`packClient: map tile ${id}: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  return {
    loadIndex,
    open: async () => ({ rows: await loadIndex(), fetchMeta, fetchMapTile }),
    blob,
    fetchMeta,
    fetchMapTile,
    stats: () => ({ ...st }),
  };
}
