// `?terrain=<folder>` (terrain PR 11b): puts the real ground under the streamed districts. Without the flag nothing here is loaded, nothing is fetched and
// nothing changes: `ensureTerrain` answers false at once, `R.y` stays flat 0, and every district builds exactly as before.
//
//   ?terrain=http://127.0.0.1:5219/ground/     a folder made by scripts/dem-bake.mjs (manifest.json and 0/<x>/<z>.hf in it)
//
// Where a ground may come from: the page's own origin, https://catsmoke-tiles.lou.zone, or this computer (localhost, 127.0.0.1, [::1], any port: a bake
// being tried out). The same rule as `?tilepack=` (packFlag.ts): a link to the game must not point a visitor's browser at a stranger's server.
//
// A district file asks for the ground under its area in its `register` (before its districts exist, so a build never sees half a ground):
// `await ensureTerrain({ minX, minZ, maxX, maxZ })`. The first call reads the manifest and plugs the ground into realScale (`R.setGround`); each call loads
// the tiles its area needs, with a margin so the edge of a district is not the edge of the data. A tile that cannot be read leaves that ground flat (a
// warning on the console, once) rather than failing the district. The tiles stay loaded; unloading them with the districts belongs to the far field (11c).
//
// This file is not under the purity rule (it reads the browser's fetch); the parts that are pure are groundClient.ts and heightField.ts.
import * as R from '../world/realScale.ts';
import { createGroundClient } from './groundClient.ts';
import type { GroundClient } from './groundClient.ts';
import { readHeightField } from './heightField.ts';
import { setTerrainActive, terrainActive } from './terrainState.ts';

export { terrainActive };

/** The host that serves the tile packs and, later, the ground (the R2 bucket's custom domain). */
export const TERRAIN_HOST = 'catsmoke-tiles.lou.zone';

export interface TerrainFlag {
  /** The ground's folder, with a trailing slash. */
  base: string;
}

/** What `?terrain=` says: null when the flag is absent, an `error` when it is there and wrong, else the folder. */
export function parseTerrainFlag(search: string, here: { origin: string }): TerrainFlag | { error: string } | null {
  const flag = new URLSearchParams(search).get('terrain');
  if (flag === null) return null;
  if (flag === '') return { error: 'terrain needs a folder' };
  let url: URL;
  try {
    url = new URL(flag, `${here.origin}/`);
  } catch {
    return { error: `terrain "${flag}" is not an address` };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return { error: `terrain must be an http or https address (${url.protocol})` };
  if (url.search !== '' || url.hash !== '' || url.username !== '' || url.password !== '') return { error: 'terrain is a folder: no query, no fragment, no sign-in in it' };
  const loopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
  const own = url.origin === here.origin;
  const host = url.protocol === 'https:' && url.hostname === TERRAIN_HOST;
  if (!(own || host || loopback)) return { error: `terrain may come from this page, ${TERRAIN_HOST} or this computer, not ${url.hostname}` };
  return { base: url.href.endsWith('/') ? url.href : `${url.href}/` };
}

export interface TerrainRect {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

let client: Promise<GroundClient | null> | null = null;

async function open(base: string): Promise<GroundClient | null> {
  try {
    const c = await createGroundClient(base, (url) => fetch(url), readHeightField);
    R.setGround((x, z) => c.set.height(x, z));
    setTerrainActive(true);
    return c;
  } catch (e) {
    console.warn('Terrain: the ground could not be opened, so the districts stay flat:', e);
    return null;
  }
}

/** Loads the ground under `rect` (grown by `margin` m) when `?terrain=` is on; answers whether the ground is in. Never rejects. */
export async function ensureTerrain(rect: TerrainRect, margin = 300): Promise<boolean> {
  const search = typeof location === 'undefined' ? '' : location.search;
  const here = typeof location === 'undefined' ? { origin: '' } : location;
  const flag = parseTerrainFlag(search, here);
  if (flag === null) return false;
  if ('error' in flag) {
    if (client === null) console.warn(`Terrain: ${flag.error}`);
    client = client ?? Promise.resolve(null);
    return false;
  }
  client = client ?? open(flag.base);
  const c = await client;
  if (!c) return false;
  try {
    await c.load(rect.minX, rect.minZ, rect.maxX, rect.maxZ, margin);
    return true;
  } catch (e) {
    console.warn('Terrain: a tile could not be read, so that ground stays flat:', e);
    return true;
  }
}
