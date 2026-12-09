// S1 bus stops and golf flags, the choosing half (pure: no three.js, so the unit tests and the lab read it). The building is s1Stops.ts.
//
// Both are OpenStreetMap nodes committed with the area chunks (scripts/osm-areas.mjs): `highway=bus_stop` (RTC stops: the Deuce and the 104, 117, 212 routes) with what the mapper
// wrote of its furniture (shelter, bench, bin, lit), and `golf=pin` (the flagstick on a green). Nothing is invented: a stop has a shelter only where OSM says `shelter=yes`.
// A stop faces the nearest road, so a shelter's open side is on the street and its back is on the walk.
import type { AreaChunk } from './s1Frontage.ts';
import type { Sign } from '../world/namedPlaces.ts';
import { hash32 } from '../world/buildingGen.ts';

export const SHELTER = 1;
export const BENCH = 2;
export const BIN = 4;
export const LIT = 8;

export interface Stop {
  /** District-local metres. */
  x: number;
  z: number;
  /** Unit vector from the stop to the nearest road: the side the shelter opens on. */
  nx: number;
  nz: number;
  flags: number;
  seed: number;
}

export interface Pin {
  x: number;
  z: number;
  seed: number;
}

/** The road classes a bus can stop at the kerb of (not a motorway, a ramp, a rail line or a service lane). */
const KERB_ROADS = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'trunk']);

interface WaysChunk {
  ways: { cls: string; pts: [number, number][] }[];
}

/** The nearest point on a road a bus could stop at, from (x, z), within `maxM`; null when there is none. */
export function nearestKerbRoad(roads: readonly WaysChunk[], x: number, z: number, maxM = 60): { x: number; z: number; d: number } | null {
  let best: { x: number; z: number; d: number } | null = null;
  for (const c of roads) {
    for (const w of c.ways) {
      if (!KERB_ROADS.has(w.cls)) continue;
      for (let i = 0; i + 1 < w.pts.length; i++) {
        const [ax, az] = w.pts[i];
        const [bx, bz] = w.pts[i + 1];
        if (Math.min(ax, bx) - maxM > x || Math.max(ax, bx) + maxM < x || Math.min(az, bz) - maxM > z || Math.max(az, bz) + maxM < z) continue;
        const dx = bx - ax;
        const dz = bz - az;
        const len2 = dx * dx + dz * dz;
        const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2)) : 0;
        const px = ax + dx * t;
        const pz = az + dz * t;
        const d = Math.hypot(px - x, pz - z);
        if (d <= maxM && (!best || d < best.d)) best = { x: px, z: pz, d };
      }
    }
  }
  return best;
}

type Tile = { x0: number; x1: number; z0: number; z1: number };
const inTile = (t: Tile, x: number, z: number): boolean => x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1;

/** The bus stops of the tile (world metres, half-open), as district-local stops that face the nearest road; sorted by z then x. */
export function stopsIn(tile: Tile, origin: { x: number; z: number }, chunks: readonly AreaChunk[], roads: readonly WaysChunk[]): Stop[] {
  const rows: [number, number, number][] = [];
  for (const c of chunks) for (const s of c.stops ?? []) if (inTile(tile, s[0], s[1])) rows.push(s);
  rows.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return rows.map(([wx, wz, flags]) => {
    const r = nearestKerbRoad(roads, wx, wz);
    // no kerb road within 60 m (a stop on a ramp's frontage road): face the Boulevard's line, which every S1 stop has on one side
    const tx = r ? r.x - wx : -8 - wx;
    const tz = r ? r.z - wz : 0;
    const len = Math.hypot(tx, tz) || 1;
    return { x: wx - origin.x, z: wz - origin.z, nx: tx / len, nz: tz / len, flags, seed: hash32(`stop@${wx},${wz}`) % 1000 };
  });
}

/** The golf flags of the tile. */
export function pinsIn(tile: Tile, origin: { x: number; z: number }, chunks: readonly AreaChunk[]): Pin[] {
  const rows: [number, number][] = [];
  for (const c of chunks) for (const p of c.pins ?? []) if (inTile(tile, p[0], p[1])) rows.push(p);
  rows.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return rows.map(([wx, wz]) => ({ x: wx - origin.x, z: wz - origin.z, seed: hash32(`pin@${wx},${wz}`) % 1000 }));
}

/** Along the road at a stop: the shelter's local +x axis, with the facing normal as local +z (what a rotation about y by atan2(nx, nz) does to the unit axes). */
export const tangentOf = (s: Stop): [number, number] => [s.nz, -s.nx];

/** The RTC sign plate on its pole: white with a blue border, both faces, facing along the road so it reads to a rider walking up. */
export function stopSigns(stops: readonly Stop[]): Sign[] {
  return stops.map((s) => {
    const [tx, tz] = tangentOf(s);
    // the pole stands at the front corner of the shelter (2.2 m along the road from the node, 0.45 m toward the street); the plate faces up and down the road
    return { art: 'text:ffffff:1b4f9c:RTC/BUS/STOP', x: s.x + tx * 2.2 + s.nx * 0.45, y: 2.45, z: s.z + tz * 2.2 + s.nz * 0.45, nx: tx, nz: tz, w: 0.46, h: 0.66, sides: 2, glow: 0 } as Sign;
  });
}
