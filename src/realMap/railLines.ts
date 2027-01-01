// The lines of the Strip's trains: routes as mapped (© OpenStreetMap contributors, ODbL; data/osm/NOTICE.md), in world metres (x east, z south).
// Pure data and sums: the planting and the street lamps read it too, so nothing stands where a train goes.
import { Track } from './rail.ts';
import type { Pace, XZ } from './rail.ts';
import { NORTHBOUND, SOUTHBOUND } from './monorailRoute.ts';
import type { Space } from '../gameplay/carve.ts';
import type { Inside } from '../gameplay/openings.ts';

/** A train is this wide each side of its track. */
export const CAR = { half: 1.25 } as const;
/** How many cars a train has, how long they are and how far apart (metres). Every train is about as long as a platform. */
export interface Cars {
  readonly count: number;
  readonly long: number;
  readonly gap: number;
}
/** Half a platform, along the track. */
export const PLATFORM_HALF = 18;
/** A platform reaches from beside the train to here, metres from the middle of the track; its screens stand at `SCREEN`. */
export const PLATFORM = { from: 1.36, to: 4.8 } as const;
export const SCREEN = 1.62;

/** Where a train calls: which station, metres along the track, the side its platform is on (1 right, -1 left, the way the track runs), and its stairs. */
export interface Call {
  readonly station: number;
  readonly s: number;
  readonly side: 1 | -1;
  /** Straight on from the platform's end (1: the track's end of it), or from a landing in world metres, down the way given (a unit vector); `long`: metres over the ground, where there is less room than usual. */
  readonly stairs: 1 | -1 | { readonly landing: XZ; readonly down: XZ; readonly long?: number };
  /** From here to there along the track the platform and the train stand inside somebody's building, which opens for them. */
  readonly inside?: readonly [number, number];
}

export interface RailTrack {
  /** 'Local', 'Express': what the train is called. */
  readonly name: string;
  readonly track: Track;
  readonly calls: readonly Call[];
  /** The order of its stops (indices into `calls`). */
  readonly round: readonly number[];
}

export interface RailLine {
  readonly id: string;
  readonly name: string;
  /** What it says under the name on its signs. */
  readonly tag: string;
  /** Top of the running surface; the trains' and platforms' floor is `FLOOR_UP` above it. */
  readonly height: number;
  /** A rise in the way, over something high: `up` metres more at `at`, nothing from `reach` metres round it on. No station stands on it. */
  readonly hill?: { readonly at: XZ; readonly up: number; readonly reach: number };
  /** `look`: 'castle' (battlements), 'stone' or 'stucco'; `wall`: the platform stands behind a wall down to the ground, with a glass door for each car. */
  readonly stations: readonly { readonly name: string; readonly zone: string; readonly look: 'castle' | 'stone' | 'stucco'; readonly wall?: boolean }[];
  readonly tracks: readonly RailTrack[];
  /** A cable train's steel truss, or a monorail's one concrete beam, which its cars reach down round. */
  readonly way: 'truss' | 'beam';
  readonly cars: Cars;
  /** The colours of the cars in turn, or of a monorail's whole trains, and the stripe along their skirts. */
  readonly paint: readonly number[];
  readonly stripe: number;
  /** What the ride is to the game (src/rides.ts), the letter of its stations on the map, and the souvenirs left on its last platforms. */
  readonly ride: 'tram' | 'monorail';
  readonly glyph: string;
  readonly pack: string;
  readonly pace: Pace;
  /** Metres between its columns, and over the ground down a platform's stairs. */
  readonly spacing: number;
  readonly stairs: number;
  /** Where no column may stand: x from, x to, z from, z to. */
  readonly keepOut?: readonly (readonly [number, number, number, number])[];
}
export const FLOOR_UP = 0.5;

/** How much higher than `height` a line runs at (x, z). */
export function lift({ hill }: RailLine, x: number, z: number): number {
  if (!hill) return 0;
  const d = Math.hypot(x - hill.at[0], z - hill.at[1]) / hill.reach;
  return d < 1 ? (hill.up * (1 + Math.cos(Math.PI * d))) / 2 : 0;
}

const LOCAL: readonly XZ[] = [
  [-79.3, 1660.0], [-89.9, 1678.8], [-94.5, 1686.7], [-97.0, 1692.4], [-100.2, 1699.9], [-106.6, 1714.2], [-113.5, 1727.2], [-120.1, 1739.5], [-126.9, 1754.2],
  [-132.6, 1771.2], [-135.9, 1785.3], [-137.4, 1797.2], [-137.8, 1810.0], [-138.4, 1835.4], [-138.0, 1889.6], [-137.1, 1903.6], [-135.6, 1912.1], [-133.1, 1923.1],
  [-130.8, 1932.3], [-112.3, 2003.3], [-96.0, 2066.9], [-93.5, 2079.8], [-92.4, 2090.4], [-92.4, 2108.7], [-92.3, 2155.1], [-92.1, 2172.1], [-92.0, 2188.0],
  [-91.6, 2205.2], [-92.0, 2252.0], [-92.5, 2261.6], [-93.6, 2271.0], [-96.8, 2287.2], [-102.1, 2303.8], [-108.8, 2318.7], [-115.0, 2329.2], [-120.0, 2336.8],
  [-149.5, 2377.2], [-164.2, 2394.9], [-170.0, 2401.5], [-173.9, 2406.1], [-184.8, 2420.6],
]; // way 567108261, 242420009, 1419276048, 1419276047, 1281965884
const EXPRESS: readonly XZ[] = [
  [-72.0, 1663.6], [-82.5, 1683.0], [-90.5, 1696.1], [-100.0, 1709.7], [-112.7, 1732.1], [-122.4, 1750.6], [-126.8, 1762.1], [-129.8, 1772.9], [-132.1, 1782.3],
  [-134.4, 1796.9], [-134.7, 1813.7], [-134.9, 1830.7], [-135.2, 1855.5], [-135.4, 1887.9], [-134.1, 1905.1], [-132.0, 1916.7], [-120.4, 1966.9], [-113.7, 1991.3],
  [-106.1, 2018.2], [-97.0, 2051.4], [-91.4, 2075.6], [-89.4, 2091.4], [-89.3, 2103.9], [-89.1, 2107.5], [-89.1, 2138.0], [-88.9, 2174.4], [-88.8, 2187.6],
  [-89.3, 2215.5], [-88.9, 2239.2], [-89.0, 2253.6], [-90.3, 2268.4], [-91.8, 2278.1], [-93.8, 2287.4], [-97.9, 2301.0], [-103.0, 2313.2], [-109.8, 2326.7],
  [-120.7, 2343.5], [-143.6, 2375.6], [-151.5, 2387.9], [-157.8, 2398.0], [-161.7, 2403.9], [-166.9, 2411.2], [-177.8, 2426.1],
]; // way 567108260, 29713313, 1419276050, 1419276049, 1281965883

/** Both tracks end inside the castle's corner tower in the north (way 114977810) and inside Mandalay Bay in the south, as mapped. */
const local = new Track(LOCAL);
/** The map draws the two tracks closer than two trains can pass (1.7 m at the least), so the Express keeps `MIN_APART` metres off the Local's. */
const MIN_APART = 3;
const mapped = new Track(EXPRESS);
const express = new Track(Array.from({ length: Math.ceil(mapped.length / 4) + 1 }, (_, i): XZ => {
  const p = mapped.at(Math.min(mapped.length, i * 4));
  const near = local.nearest(p.x, p.z);
  const q = local.at(near.s);
  const by = Math.max(0, MIN_APART - near.d);
  return [p.x + q.uz * by, p.z - q.ux * by]; // to the Local's left, where it runs
}));
const NOSE = PLATFORM_HALF + 1.4;

/** The free tram between the south Strip's three resorts: two trains, each on its own track. The Express passes Luxor by. */
export const MANDALAY_TRAM: RailLine = {
  id: 'mandalay-tram',
  name: 'Mandalay Bay Tram',
  tag: 'MANDALAY BAY TRAM • FREE',
  height: 6.6,
  way: 'truss',
  cars: { count: 5, long: 7.2, gap: 0.45 }, // about 120 feet
  paint: [0x2f8fd0, 0xf2f3f0, 0xe9964a, 0x35607a, 0x5fc4c9],
  stripe: 0x23282d,
  ride: 'tram',
  glyph: 'T',
  pack: 'Tram Platform Pack',
  pace: {},
  spacing: 24,
  stairs: 11.8,
  keepOut: [[-96, -69, 2138.5, 2140.5], [-96, -69, 2171.5, 2173.5]], // the walls of the Luxor's garden
  stations: [
    { name: 'Excalibur North', zone: 'Excalibur North Tram Station', look: 'castle' },
    { name: 'Excalibur', zone: 'Excalibur Tram Station', look: 'castle', wall: true },
    { name: 'Luxor', zone: 'Luxor Tram Station', look: 'stone', wall: true },
    { name: 'Mandalay Bay', zone: 'Mandalay Bay Tram Station', look: 'stucco' },
  ],
  tracks: [
    {
      name: 'Local',
      track: local,
      calls: [
        { station: 0, s: NOSE, side: 1, stairs: { landing: [-98.1, 1682.1], down: [0, -1] }, inside: [-1.6, 23.4] },
        { station: 1, s: local.nearest(-142.4, 1835.4).s, side: 1, stairs: 1 }, // way 567108265
        { station: 2, s: local.nearest(-92.3, 2152).s, side: 1, stairs: 1 },
        { station: 3, s: local.length - NOSE, side: 1, stairs: { landing: [-172.4, 2395.2], down: [-1, 0] }, inside: [local.length - 24, local.length + 1.6] }, // clear of the hotel's drives
      ],
      round: [0, 1, 2, 3, 2, 1],
    },
    {
      name: 'Express',
      track: express,
      calls: [
        { station: 0, s: NOSE, side: -1, stairs: 1, inside: [-1.6, 25.4] },
        { station: 3, s: express.length - NOSE, side: -1, stairs: { landing: [-157.35, 2408.0], down: [0.546, -0.838], long: 9.5 }, inside: [express.length - 24, express.length + 1.6] },
      ],
      round: [0, 1],
    },
  ],
};

const [north, south] = [new Track(NORTHBOUND), new Track(SOUTHBOUND)];
/** Its stations, south to north: a point between the two tracks, abreast of the middle of the platforms. */
const MONORAIL_STOPS: readonly { readonly name: string; readonly at: XZ }[] = [
  { name: 'MGM Grand', at: [440, 1372] },
  { name: 'Horseshoe and Paris', at: [471, 297] },
  { name: 'Flamingo and Caesars Palace', at: [370, -124] },
  { name: "Harrah's and The LINQ", at: [375, -432] },
  { name: 'Convention Center', at: [1640, -1602] },
  { name: 'Westgate', at: [1782.5, -2453] },
  { name: 'Sahara', at: [1625.7, -3054] },
];
const LAST = MONORAIL_STOPS.length - 1;
/** Which end of the platforms the stairs are at, for each track: down to the pavement, not into a lane. */
const EAST_STAIRS: readonly (1 | -1)[] = [1, 1, 1, 1, -1, -1, 1];
const WEST_STAIRS: readonly (1 | -1)[] = [-1, -1, -1, 1, -1, -1];
const EAST_ROUND = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
const WEST_ROUND = [5, 4, 3, 2, 1, 0, 1, 2, 3, 4];

/** The Las Vegas Monorail: 3.6 miles behind the east side's resorts, from the MGM Grand to the Sahara. */
export const MONORAIL: RailLine = {
  id: 'monorail',
  name: 'Las Vegas Monorail',
  tag: 'LAS VEGAS MONORAIL',
  height: 10.6,
  hill: { at: [780, -807], up: 3.7, reach: 170 }, // over the Sphere's footbridge
  way: 'beam',
  cars: { count: 4, long: 9.1, gap: 0.45 },
  paint: [0xc23a34, 0x2b74b8], // a train each
  stripe: 0xf4f6f7,
  ride: 'monorail',
  glyph: 'M',
  pack: 'Monorail Platform Pack',
  pace: { cruise: 18, unseen: 700 },
  spacing: 30,
  stairs: 18,
  keepOut: [[1619, 1641, -1960, -1948]], // the ribbon roof between the Convention Center's two halls goes under the beams here (heroWestHallPlan.ts)
  stations: MONORAIL_STOPS.map(({ name }) => ({ name, zone: `Monorail • ${name} Station`, look: 'stucco' })),
  // The platforms are between the tracks, but at the Sahara, where the tracks run side by side: the west one's platform there hangs over Paradise Road,
  // with no pavement for its stairs, so the Blue Train turns round at the Westgate.
  tracks: [
    { name: 'Red', track: north, calls: MONORAIL_STOPS.map(({ at }, i) => ({ station: i, s: north.nearest(...at).s, side: i === LAST ? 1 : -1, stairs: EAST_STAIRS[i] })), round: EAST_ROUND },
    { name: 'Blue', track: south, calls: MONORAIL_STOPS.slice(0, LAST).map(({ at }, i) => ({ station: i, s: south.nearest(...at).s, side: 1, stairs: WEST_STAIRS[i] })), round: WEST_ROUND },
  ],
};

export const RAIL_LINES: readonly RailLine[] = [MANDALAY_TRAM, MONORAIL];

/** The box round a line, for the quick no. */
const boxes = RAIL_LINES.map((l) => {
  const box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const t of l.tracks) for (let s = 0; s <= t.track.length; s += 10) {
    const p = t.track.at(s);
    box.x0 = Math.min(box.x0, p.x - 12);
    box.x1 = Math.max(box.x1, p.x + 12);
    box.z0 = Math.min(box.z0, p.z - 12);
    box.z1 = Math.max(box.z1, p.z + 12);
  }
  return box;
});

/** The squares of the ground, `SQUARE` metres wide, within `ROUND` metres of a line. Streets are planted by asking about every few inches of them, and nearly all of it is nowhere near one. */
const SQUARE = 16;
const ROUND = 16;
const square = (x: number, z: number): number => Math.floor(x / SQUARE) * 65536 + Math.floor(z / SQUARE);
const close = RAIL_LINES.map((l) => {
  const all = new Set<number>();
  for (const { track } of l.tracks) for (let s = 0; s < track.length + 2; s += 2) {
    const p = track.at(Math.min(s, track.length));
    for (const dx of [-ROUND, 0, ROUND]) for (const dz of [-ROUND, 0, ROUND]) all.add(square(p.x + dx, p.z + dz));
  }
  return all;
});

/** Whether something `tall` metres high at (x, z), reaching `r` metres round itself up there, would be in the way of a train or a platform. */
export function underRail(x: number, z: number, tall: number, r = 0.4): boolean {
  const near = PLATFORM.to + 0.5 + r < ROUND - 2 ? square(x, z) : null;
  return RAIL_LINES.some((line, i) => {
    const b = boxes[i];
    if (tall < line.height - 1.2 || x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || (near !== null && !close[i].has(near))) return false;
    return line.tracks.some(({ track, calls }) => {
      const { s, d } = track.nearest(x, z);
      if (d < CAR.half + 0.3 + r) return true;
      if (d > PLATFORM.to + 0.5 + r) return false;
      const p = track.at(s);
      const side = p.ux * (z - p.z) - p.uz * (x - p.x) > 0 ? 1 : -1;
      return calls.some((c) => c.side === side && Math.abs(c.s - s) < PLATFORM_HALF + 0.5 + r);
    });
  });
}

/** Where the columns stand: one for both tracks where they run close, else one each. `beam` is the heading of its crossbeam and how far it reaches each way. */
export interface Column {
  readonly x: number;
  readonly z: number;
  readonly ux: number;
  readonly uz: number;
  readonly reach: number;
}

/** `taken`: whether a column of that radius would stand in a lane or in something else. Moves one along the track until it stands free. `near`: leaves out every place it says no to, before asking. */
export function columns(line: RailLine, taken: (x: number, z: number, r: number) => boolean, near: (x: number, z: number) => boolean = () => true): Column[] {
  const out: Column[] = [];
  const [a, ...rest] = line.tracks;
  const find = (track: Track, s: number, at: (s: number) => Column): void => {
    for (const by of [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10, 12, -12]) {
      const t = s + by;
      if (t < 1 || t > track.length - 1) continue;
      const c = at(t);
      if (taken(c.x, c.z, 0.9) || indoors(line, c.x, c.z) || line.keepOut?.some(([x0, x1, z0, z1]) => c.x > x0 - 0.8 && c.x < x1 + 0.8 && c.z > z0 - 0.8 && c.z < z1 + 0.8)) continue;
      out.push(c);
      return;
    }
  };
  const single = (track: Track) => (s: number): Column => {
    const p = track.at(s);
    return { x: p.x, z: p.z, ux: -p.uz, uz: p.ux, reach: 1.2 };
  };
  for (let s = 2; s < a.track.length; s += line.spacing) {
    const p = a.track.at(s);
    if (!near(p.x, p.z)) continue;
    const pair = rest.map((r) => ({ r, ...r.track.nearest(p.x, p.z) })).find((n) => n.d < 6);
    if (!pair) {
      find(a.track, s, single(a.track));
      continue;
    }
    find(a.track, s, (t) => {
      const q = a.track.at(t);
      const o = pair.r.track.at(pair.r.track.nearest(q.x, q.z).s);
      const d = Math.hypot(o.x - q.x, o.z - q.z) || 1;
      return { x: (q.x + o.x) / 2, z: (q.z + o.z) / 2, ux: (o.x - q.x) / d, uz: (o.z - q.z) / d, reach: d / 2 + 1.1 };
    });
  }
  for (const r of rest) for (let s = 2; s < r.track.length; s += line.spacing) {
    const p = r.track.at(s);
    if (near(p.x, p.z) && a.track.nearest(p.x, p.z).d >= 6) find(r.track, s, single(r.track));
  }
  return out;
}

/** A point `side` metres right of a track (left when negative), `s` metres along it; before its start and past its end it runs on straight. */
export function onward(track: Track, s: number, side: number): XZ {
  const c = Math.max(0, Math.min(track.length, s));
  const p = track.at(c);
  return [p.x + p.ux * (s - c) - p.uz * side, p.z + p.uz * (s - c) + p.ux * side];
}

/** How far a hall reaches past the track's middle, away from its platform and over it, and how high it is. */
export const HALL = { off: 1.85, over: 5.05, down: 1.1, up: FLOOR_UP + 4 } as const;
const CELL = 0.5;

/** The space a station's hall takes out of the building it is in: boxes along the axes, a row for every half metre. */
function hall(line: RailLine, { track }: RailTrack, call: Call): Space[] {
  if (!call.inside) return [];
  const [a, c] = call.inside;
  const ends = [a, (a + c) / 2, c].flatMap((s) => [onward(track, s, -HALL.over - 1), onward(track, s, HALL.over + 1)]);
  const [x0, x1] = [Math.min(...ends.map((p) => p[0])), Math.max(...ends.map((p) => p[0]))];
  const [z0, z1] = [Math.min(...ends.map((p) => p[1])), Math.max(...ends.map((p) => p[1]))];
  const inIt = (x: number, z: number): boolean => {
    const s = track.nearest(x, z).s;
    const p = track.at(s);
    const m = s + (x - p.x) * p.ux + (z - p.z) * p.uz;
    const q = ((z - p.z) * p.ux - (x - p.x) * p.uz) * call.side;
    return m > a && m < c && q > -HALL.off && q < HALL.over;
  };
  const out: Space[] = [];
  for (let z = z0; z < z1; z += CELL) {
    let from: number | null = null;
    for (let x = x0; x <= x1 + CELL; x += CELL) {
      const is = inIt(x + CELL / 2, z + CELL / 2);
      if (is && from === null) from = x;
      if (!is && from !== null) {
        out.push({ x0: from, x1: x, z0: z, z1: z + CELL, y0: line.height - HALL.down, y1: line.height + HALL.up });
        from = null;
      }
    }
  }
  return out;
}

/** A platform's district. */
export const stationId = (line: RailLine, t: RailTrack, call: Call): string => `${line.id}-${t.name.toLowerCase()}-${line.stations[call.station].name.toLowerCase().replace(/[^a-z]+/g, '-')}`;

/** The buildings open for the stations inside them, as they do for a casino's rooms (src/gameplay/openings.ts). */
export const RAIL_OPENINGS: readonly Inside[] = RAIL_LINES.flatMap((line) => line.tracks.flatMap((t) => t.calls.filter((c) => c.inside).map((c) => ({ id: stationId(line, t, c), rooms: hall(line, t, c) }))));

/** Whether a place under a track is inside a station's building. */
const indoors = (line: RailLine, x: number, z: number): boolean => line.tracks.some((t) => {
  const { s, d } = t.track.nearest(x, z);
  return d < 8 && t.calls.some((c) => c.inside && s > c.inside[0] - 1.5 && s < c.inside[1] + 1.5);
});
