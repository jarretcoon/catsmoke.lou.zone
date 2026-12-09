// `?tilepack=<url>` (streaming PR 5b): gives the streaming code a tile pack to build generated tiles from. Without the flag nothing here is loaded, nothing
// is fetched and nothing changes (vegasWorld.ts imports this file only when the flag is there, so it is a chunk a normal visit never downloads).
//
//   ?tilepack=https://catsmoke-tiles.lou.zone/tiles/synth-1/     the pack's folder (the files index.bin and tiles.bin are in it)
//   ?tilepack=synth                                               the same, short enough to type on a phone: the current synthetic pack
//   &tilecls=low|mid|high                                         hold the tile layer to one class (no governor), for comparable phone runs
//
// Where a pack may come from: the page's own origin, https://catsmoke-tiles.lou.zone, or this computer (localhost, 127.0.0.1, [::1], any port: a pack
// being tried out). A link to the game must not be able to make it read a pack from anywhere else. A pack is only data and the decoder refuses what
// is not one (pack.ts), but a page should not be a way to point a visitor's browser at a stranger's server.
//
// This file is not under the purity rule (it reads the browser's fetch and clock); the parts that are pure are tested in checks/unit/streaming-packflag.test.mjs.
import { createPackClient } from './packClient.ts';
import type { PackClient, PackFetch } from './packClient.ts';
import type { Streaming, TileData } from './streaming.ts';

/** The host that serves the tile packs (the R2 bucket's custom domain). */
export const TILE_HOST = 'catsmoke-tiles.lou.zone';
/** What `?tilepack=synth` means: the synthetic pack (scripts/make-synth-pack.mjs). A pack in a version folder is never changed, so a new one is a new name here. */
export const SYNTH_PACK = `https://${TILE_HOST}/tiles/synth-1/`;

export interface PackFlag {
  /** The pack's folder, with a trailing slash. */
  base: string;
  /** Tile layer settings from `tilecls`, or undefined. */
  tiles?: TileData['tiles'];
}

/** What `?tilepack=` says: null when the flag is absent, an `error` when it is there and wrong, else the folder and the settings. */
export function parseTilePackFlag(search: string, here: { origin: string }): PackFlag | { error: string } | null {
  const q = new URLSearchParams(search);
  const flag = q.get('tilepack');
  if (flag === null) return null;
  if (flag === '') return { error: 'tilepack needs a folder (or "synth")' };
  const raw = flag === 'synth' ? SYNTH_PACK : flag;
  let url: URL;
  try {
    url = new URL(raw, `${here.origin}/`);
  } catch {
    return { error: `tilepack "${raw}" is not an address` };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return { error: `tilepack must be an http or https address (${url.protocol})` };
  if (url.search !== '' || url.hash !== '' || url.username !== '' || url.password !== '') return { error: 'tilepack is a folder: no query, no fragment, no sign-in in it' };
  const loopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
  const own = url.origin === here.origin;
  const tileHost = url.protocol === 'https:' && url.hostname === TILE_HOST;
  if (!(own || tileHost || loopback)) return { error: `tilepack may come from this page, ${TILE_HOST} or this computer, not ${url.hostname}` };
  const base = url.href.endsWith('/') ? url.href : `${url.href}/`;
  const cls = q.get('tilecls');
  if (cls === null || cls === '') return { base };
  if (cls !== 'low' && cls !== 'mid' && cls !== 'high') return { error: `tilecls is low, mid or high (${cls})` };
  return { base, tiles: { cls, ceiling: cls, governor: false } };
}

/**
 * Tile blobs the client keeps. The meta layer reads a tile's fine meta from the tile's blob for every tile within a mile and a half (about 136 tiles, in
 * a few seconds), and the tile source asks for the same blobs again when it builds them, which on a slow phone is minutes later: with the client's
 * default of 8 nearly every blob in range was fetched twice (252 range requests for 132 tiles in the browser check). 192 holds the whole ring. A blob
 * is 1 to 5 KB in a real pack (65,535 B at the most the format allows), so this is about a megabyte in practice.
 */
export const BLOB_CACHE = 192;

export interface StartOptions {
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

/**
 * Reads the pack's index and gives the streaming code the tile data: from then on tiles around the player are fetched (one range request each),
 * decoded and built. Rejects when the index cannot be read (the game goes on without tiles). Does not hand over the map tiles: the synthetic pack has
 * none, and the real pack's arrive with it.
 */
export async function startTilePack(streaming: Pick<Streaming, 'setTileData'>, flag: PackFlag, o: StartOptions = {}): Promise<PackClient> {
  const doFetch = o.fetch ?? globalThis.fetch.bind(globalThis);
  const client = createPackClient({
    base: flag.base,
    fetch: ((url, init) => doFetch(url, init)) as PackFetch,
    sleep: o.sleep ?? ((ms) => new Promise<void>((resolve) => setTimeout(resolve, ms))),
    blobCache: BLOB_CACHE,
  });
  const data = await client.open();
  streaming.setTileData({ rows: data.rows, fetchMeta: data.fetchMeta, blob: client.blob, tiles: flag.tiles });
  return client;
}
