// THROWAWAY STUB for prod's `src/world/realScale.ts` (streaming PR 7), same exports, so the OSM tool and its tests run before
// PR 7 lands. Delete this file, the fallback line in scripts/osm-frame.mjs and checks/unit/fixtures/realScale-names.json in the
// PR that lands realScale.ts. Nothing else imports it. The numbers are FRAMES.md (lead ruling 12-04):
//   x = -8 + E * 1,609.34 m, z = 3,644 - N * 1,609.34 m; E and N are miles east / north of the Welcome sign.
//   -8 and 3,644 are the game's own x and z for the Welcome sign (OSM node 1485974042, lat 36.0820593, lon -115.1727735).
//   `project(lon, lat)` is a local east/north/up projection about that node on the WGS84 ellipsoid (not equirectangular).
//   `y(x, z)` is the one ground function: flat until the DEM lands.

export const WELCOME_X = -8;
export const WELCOME_Z = 3644;
export const MILE_M = 1609.34;
export const ORIGIN_LAT = 36.0820593;
export const ORIGIN_LON = -115.1727735;

const A = 6378137;
const F = 1 / 298.257223563;
const E2 = F * (2 - F);
const RAD = Math.PI / 180;

function ecef(latDeg, lonDeg) {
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
export function project(lon, lat) {
  const p = ecef(lat, lon);
  const dx = p[0] - O[0];
  const dy = p[1] - O[1];
  const dz = p[2] - O[2];
  const e = -sLon * dx + cLon * dy;
  const n = -sLat * cLon * dx - sLat * sLon * dy + cLat * dz;
  return [e / MILE_M, n / MILE_M];
}

/** Ground height in metres. Flat (0) until the DEM lands. */
export function y(_x, _z) {
  return 0;
}
