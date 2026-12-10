// The one place the world frame lives (streaming PR 7a; plan section 4 "The single transform helper").
//
// This file is what every coordinate of the game and of the OSM tool goes through. Today it only gathers what already existed, so nothing a
// player sees moves:
//   * the frame (FRAMES.md, lead ruling 12-04): x = WELCOME_X + E * MILE_M, z = WELCOME_Z - N * MILE_M, with E and N the miles east and north of
//     the Welcome sign. -8 and 3644 are the game's own x and z for the sign (OSM node 1485974042);
//   * `project(lon, lat)`: a local east/north projection about that node on the WGS84 ellipsoid (not equirectangular), in miles. It is what the
//     OSM tool (scripts/osm-frame.mjs) uses, moved here byte for byte from the throwaway stub it ran on until now;
//   * `zFromS` and `xFromO`: the compressed Strip's two squeezes, moved here byte for byte from strip.ts (which still exports them, so no call
//     site changes);
//   * `y(x, z)`: the one ground function. Flat (0) unless a ground is plugged in with `setGround` (terrain PR 11: the loaded height fields of
//     streaming/heightField.ts), so nothing moves until a tile of real ground is loaded;
//   * `mode`: 'compressed', the only mode there is until the real map exists (`?map=real`, PR 9).
//
// Rules (so the OSM tool can import this file in Node and the game can import it in the bundle): no import of any kind, plain data and pure
// functions, no Math.random, no clock, no browser global, erasable TypeScript only. The test checks them (checks/unit/realscale.test.mjs).
//
// What it does NOT do yet: `R.len` / `R.h` (real length and height to authored size), the real `y`, and the tile grid's size and origin
// (streaming/tiles.ts still takes those as arguments).

/** Game x of the Welcome sign. */
export const WELCOME_X = -8;
/** Game z of the Welcome sign. */
export const WELCOME_Z = 3644;
/** Metres in a mile, as the frame uses it. */
export const MILE_M = 1609.34;
/** The Welcome sign's latitude and longitude (OSM node 1485974042). */
export const ORIGIN_LAT = 36.0820593;
export const ORIGIN_LON = -115.1727735;

/** The map the game shows. Only the compressed Strip exists until PR 9. */
export const mode = 'compressed' as const;

const A = 6378137;
const F = 1 / 298.257223563;
const E2 = F * (2 - F);
const RAD = Math.PI / 180;

function ecef(latDeg: number, lonDeg: number): [number, number, number] {
  const lat = latDeg * RAD;
  const lon = lonDeg * RAD;
  const s = Math.sin(lat);
  const n = A / Math.sqrt(1 - E2 * s * s);
  return [n * Math.cos(lat) * Math.cos(lon), n * Math.cos(lat) * Math.sin(lon), n * (1 - E2) * s];
}

const O = ecef(ORIGIN_LAT, ORIGIN_LON);
const sLat = Math.sin(ORIGIN_LAT * RAD);
const cLat = Math.cos(ORIGIN_LAT * RAD);
const sLon = Math.sin(ORIGIN_LON * RAD);
const cLon = Math.cos(ORIGIN_LON * RAD);

/** (lon, lat) in degrees to [E, N] in miles from the Welcome sign. */
export function project(lon: number, lat: number): [number, number] {
  const p = ecef(lat, lon);
  const dx = p[0] - O[0];
  const dy = p[1] - O[1];
  const dz = p[2] - O[2];
  const e = -sLon * dx + cLon * dy;
  const n = -sLat * cLon * dx - sLat * sLon * dy + cLat * dz;
  return [e / MILE_M, n / MILE_M];
}

/** A ground: height in metres at world (x, z). `makeGroundSet(...).height` of streaming/heightField.ts has this shape. */
type Ground = (x: number, z: number) => number;

let ground: Ground | null = null;

/**
 * Plugs a ground in (or takes it out with null). Until one is plugged in, `y` is flat 0 and the compressed map is unchanged. The ground
 * is read by whoever asks `y`, so a district built after this call stands on it and one built before does not move.
 */
export function setGround(g: Ground | null): void {
  ground = g;
}

/** Ground height in metres at world (x, z). Flat (0) unless a ground is plugged in (`setGround`); a ground that answers with a number that is not finite counts as flat there. */
export function y(x: number, z: number): number {
  if (ground === null) return 0;
  const v = ground(x, z);
  return Number.isFinite(v) ? v : 0;
}

/**
 * Real Strip position → game z. `s` = real meters NORTH of Flamingo along the Blvd.
 * Core (Park MGM → TI) is compressed 1:3.2; the far south (to the Welcome sign) and the far
 * north (to Circus Circus) are compressed 1:4.5 so the whole Strip stays explorable.
 */
export function zFromS(s: number): number {
  if (s >= 1265) return -(412 + (s - 1265) / 4.5);
  if (s <= -1100) return 344 + (-1100 - s) / 4.5;
  return -s / 3.2;
}

/** Real lateral offset (meters east of the Blvd centreline) → game x for the extension districts. */
export function xFromO(o: number): number {
  const a = Math.abs(o);
  return Math.sign(o) * (a <= 19 ? a : 19 + (a - 19) / 4.5);
}
