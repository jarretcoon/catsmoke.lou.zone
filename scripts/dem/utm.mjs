// UTM (transverse Mercator on the GRS80 / WGS84 ellipsoid, the series of Krueger) both ways, and the game's own frame both ways.
//
//   utmForward(latDeg, lonDeg, zone)  -> [easting, northing] metres, northern hemisphere
//   utmInverse(easting, northing, zone) -> [latDeg, lonDeg]
//   gameToLonLat(x, z)  the inverse of realScale's `project` (iterated on `project` itself, so the frame stays defined in ONE place)
//
// The series is the third-order one of the Krueger formulas: within a few millimetres 2 degrees of longitude from the zone's central meridian
// (the Strip is 1.8 degrees from the zone 11 meridian), far finer than the 3DEP product's own accuracy. The USGS DEM is on NAD83, which differs
// from WGS84 by about a metre in the horizontal: the baker does not shift it (the OSM frame has the same tolerance), and says so in its manifest.
import { MILE_M, ORIGIN_LAT, ORIGIN_LON, WELCOME_X, WELCOME_Z, project } from '../../src/world/realScale.ts';

const A = 6378137;
const F = 1 / 298.257222101; // GRS80
const K0 = 0.9996;
const E0 = 500000;
const N = F / (2 - F);
const N2 = N * N;
const N3 = N2 * N;
const AA = (A / (1 + N)) * (1 + N2 / 4 + (N2 * N2) / 64);
const ALPHA = [N / 2 - (2 * N2) / 3 + (5 * N3) / 16, (13 * N2) / 48 - (3 * N3) / 5, (61 * N3) / 240];
const BETA = [N / 2 - (2 * N2) / 3 + (37 * N3) / 96, N2 / 48 + N3 / 15, (17 * N3) / 480];
const DELTA = [2 * N - (2 * N2) / 3 - 2 * N3, (7 * N2) / 3 - (8 * N3) / 5, (56 * N3) / 15];
const RAD = Math.PI / 180;

export const centralMeridian = (zone) => zone * 6 - 183;

export function utmForward(latDeg, lonDeg, zone) {
  const lat = latDeg * RAD;
  const dl = (lonDeg - centralMeridian(zone)) * RAD;
  const c = (2 * Math.sqrt(N)) / (1 + N);
  const t = Math.sinh(Math.atanh(Math.sin(lat)) - c * Math.atanh(c * Math.sin(lat)));
  const xi = Math.atan2(t, Math.cos(dl));
  const eta = Math.atanh(Math.sin(dl) / Math.sqrt(1 + t * t));
  let e = eta;
  let n = xi;
  for (let j = 1; j <= 3; j++) {
    e += ALPHA[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
    n += ALPHA[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
  }
  return [E0 + K0 * AA * e, K0 * AA * n];
}

export function utmInverse(easting, northing, zone) {
  const xi = northing / (K0 * AA);
  const eta = (easting - E0) / (K0 * AA);
  let xp = xi;
  let ep = eta;
  for (let j = 1; j <= 3; j++) {
    xp -= BETA[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
    ep -= BETA[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
  }
  const chi = Math.asin(Math.sin(xp) / Math.cosh(ep));
  let lat = chi;
  for (let j = 1; j <= 3; j++) lat += DELTA[j - 1] * Math.sin(2 * j * chi);
  const lon = centralMeridian(zone) * RAD + Math.atan2(Math.sinh(ep), Math.cos(xp));
  return [lat / RAD, lon / RAD];
}

/** The longitude and latitude of game world (x, z), by iterating `project` (miles east and north of the Welcome sign) until it lands within a tenth of a millimetre. */
export function gameToLonLat(x, z) {
  const eM = (x - WELCOME_X); // metres east of the sign (the frame: x = WELCOME_X + E * MILE_M, with E in miles; here x is already metres)
  const nM = WELCOME_Z - z;
  const wantE = eM / MILE_M;
  const wantN = nM / MILE_M;
  const mPerDegLat = 111320;
  const mPerDegLon = 111320 * Math.cos(ORIGIN_LAT * RAD);
  let lon = ORIGIN_LON + eM / mPerDegLon;
  let lat = ORIGIN_LAT + nM / mPerDegLat;
  for (let i = 0; i < 8; i++) {
    const [e, n] = project(lon, lat);
    const dE = (wantE - e) * MILE_M;
    const dN = (wantN - n) * MILE_M;
    if (Math.abs(dE) < 1e-4 && Math.abs(dN) < 1e-4) break;
    lon += dE / mPerDegLon;
    lat += dN / mPerDegLat;
  }
  return [lon, lat];
}

/** Game world (x, z) of a longitude and latitude. */
export function lonLatToGame(lon, lat) {
  const [e, n] = project(lon, lat);
  return [WELCOME_X + e * MILE_M, WELCOME_Z - n * MILE_M];
}
