// The footbridges over the Strip's corners, from Tropicana Avenue north to Spring Mountain Road, at their true place and height. Positions of the
// walkways, stairs, escalators and lifts are OpenStreetMap's (© OpenStreetMap contributors, ODbL; the footbridge ways and lift nodes of the 12-04
// and 12-21 downloads, in the game's frame). Where the map has a bridge end and no way down, one stair is added (said so beside it).
// The bridges stand 17 ft (5.2 m) over the road (Nevada DOT, on the 2017 refurbishment): silver-grey girders with a line of light along their foot at
// night, and tempered-glass panes about head high along the walkways (the rebuilt bridges' photographs).
//
// The stairs and the escalators' steps are walkable. What moves (the treads, the lift cabs) and the rides are streetBridges.district.ts, near each corner.
// Where they stand, and what they ask of everything else (plain data: the planner of the roads reads it on another core); stripBridges.ts draws them.
import { WALKWAY } from './heroExcaliburPlan.ts';
import { TERRACE as SIXTY_THREE_TERRACE } from './sixtyThreePlan.ts';
import { within } from './rowGeo.ts';
import type { Ring } from './rowGeo.ts';

/** Deck surface and underside, metres over the ground: 17 ft of clearance under a girder about a metre deep. */
export const DECK_TOP = 6.3;
export const DECK_UNDER = 5.2;
/** Lou steps up 0.56 m at most; a stair here rises 0.21 m a step. */
export const RISE = DECK_TOP / 30;
export const PARAPET_H = 1.85;
export const HANDRAIL_H = 1.1;

/** [x0, x1, z0, z1], world metres. */
type Rect = [number, number, number, number];
type XZ = [number, number];

/** A walkway or a landing: from `a` to `b` down its middle, `w` metres across, at any angle. */
export interface Span {
  a: XZ;
  b: XZ;
  w: number;
}

const span = (ax: number, az: number, bx: number, bz: number, w = 5.2): Span => ({ a: [ax, az], b: [bx, bz], w });
/** An axis-aligned one, from its [x0, x1, z0, z1]. */
const rect = (x0: number, x1: number, z0: number, z1: number): Span =>
  x1 - x0 >= z1 - z0 ? span(x0, (z0 + z1) / 2, x1, (z0 + z1) / 2, z1 - z0) : span((x0 + x1) / 2, z0, (x0 + x1) / 2, z1, x1 - x0);

/** Its direction, length and the direction across it. */
export function frameOf(s: Span): { ux: number; uz: number; nx: number; nz: number; len: number } {
  const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
  const ux = (s.b[0] - s.a[0]) / len;
  const uz = (s.b[1] - s.a[1]) / len;
  return { ux, uz, nx: -uz, nz: ux, len };
}

/** The four corners, round it. */
export function cornersOf(s: Span): XZ[] {
  const { nx, nz } = frameOf(s);
  const h = s.w / 2;
  return [
    [s.a[0] + nx * h, s.a[1] + nz * h],
    [s.b[0] + nx * h, s.b[1] + nz * h],
    [s.b[0] - nx * h, s.b[1] - nz * h],
    [s.a[0] - nx * h, s.a[1] - nz * h],
  ];
}

export function boundsOf(s: Span): Rect {
  const c = cornersOf(s);
  return [Math.min(...c.map((p) => p[0])), Math.max(...c.map((p) => p[0])), Math.min(...c.map((p) => p[1])), Math.max(...c.map((p) => p[1]))];
}

export function inSpan(x: number, z: number, s: Span): boolean {
  const { ux, uz, nx, nz, len } = frameOf(s);
  const t = (x - s.a[0]) * ux + (z - s.a[1]) * uz;
  return t >= -1e-6 && t <= len + 1e-6 && Math.abs((x - s.a[0]) * nx + (z - s.a[1]) * nz) <= s.w / 2 + 1e-6;
}

/** What a walkway covers, as axis-aligned boxes: one if it runs along x or z, else slices half a metre thick. */
export function slicesOf(s: Span): Rect[] {
  const all = boundsOf(s);
  const { ux, uz } = frameOf(s);
  if (Math.abs(ux) < 0.01 || Math.abs(uz) < 0.01) return [all];
  const alongX = Math.abs(ux) >= Math.abs(uz);
  const c = cornersOf(s);
  const [lo, hi] = alongX ? [all[0], all[1]] : [all[2], all[3]];
  const n = Math.ceil((hi - lo) / 0.5);
  const out: Rect[] = [];
  for (let i = 0; i < n; i++) {
    const at = lo + ((i + 0.5) * (hi - lo)) / n;
    const cuts: number[] = [];
    for (let k = 0; k < 4; k++) {
      const [p, q] = [c[k], c[(k + 1) % 4]];
      const [pa, qa, pc, qc] = alongX ? [p[0], q[0], p[1], q[1]] : [p[1], q[1], p[0], q[0]];
      if ((pa - at) * (qa - at) <= 0 && pa !== qa) cuts.push(pc + ((qc - pc) * (at - pa)) / (qa - pa));
    }
    if (cuts.length < 2) continue;
    const [a0, a1] = [lo + (i * (hi - lo)) / n, lo + ((i + 1) * (hi - lo)) / n];
    out.push(alongX ? [a0, a1, Math.min(...cuts), Math.max(...cuts)] : [Math.min(...cuts), Math.max(...cuts), a0, a1]);
  }
  return out;
}

/** Tropicana's walkways: the north and south ones cross the Boulevard, the west and east ones cross Tropicana. */
export const TROPICANA_DECKS: readonly Span[] = [
  rect(-67.6, 16, 1474.4, 1479.6), // north, New York-New York to MGM Grand
  rect(-66, 10, 1631.9, 1637.1), // south, Excalibur's walkway to the Tropicana corner
  rect(-121, -115.4, 1527, 1594.5), // west, New York-New York to Excalibur's walkway
  rect(83.4, 88.6, 1520.3, 1599), // east, MGM Grand to the Tropicana corner
  rect(80, 83.4, 1592, 1596.6), // the landing of the south-east stair
  rect(88.6, 91.8, 1591.5, 1594.5), // to the south-east lift
];

export interface Flight {
  /** Bottom and top, world [x, z]. */
  from: [number, number];
  to: [number, number];
  kind: 'stairs' | 'escalator';
  width: number;
  /** No stone tower beside its head: a lane or a building is too close. */
  bare?: boolean;
}

const TROPICANA_FLIGHTS: readonly Flight[] = [
  { from: [-53, 1496], to: [-53, 1479.6], kind: 'stairs', width: 3 },
  { from: [6, 1492], to: [6, 1479.6], kind: 'escalator', width: 1.7 },
  { from: [-99, 1530.7], to: [-115.4, 1530.7], kind: 'stairs', width: 2.2 },
  { from: [-99, 1533.8], to: [-115.4, 1533.8], kind: 'escalator', width: 1.5 },
  { from: [-99, 1588], to: [-115.4, 1588], kind: 'stairs', width: 3 },
  { from: [71, 1531], to: [83.4, 1531], kind: 'escalator', width: 1.7 },
  { from: [73, 1605], to: [81, 1595], kind: 'stairs', width: 2.6 },
  { from: [-50, 1616], to: [-50, 1631.9], kind: 'stairs', width: 3 },
  { from: [20, 1626.5], to: [9, 1632.3], kind: 'stairs', width: 2.6 },
];

/** A lift shaft: [x, z, the face its doors are on]. */
export type Lift = [number, number, '+x' | '-x' | '+z' | '-z'];

/** Lift shafts (OpenStreetMap's lift nodes, set beside the walkway they serve): [x, z, door faces +x | -x | +z | -z]. */
const TROPICANA_LIFTS: readonly Lift[] = [
  [-54, 1473.1, '-x'],
  [6, 1473.1, '+x'],
  [-122.3, 1532, '-x'],
  [-122.3, 1588, '-x'],
  [93.1, 1593, '+x'],
  [1, 1630.6, '-z'],
  [-50, 1638.5, '+z'],
];

/** Columns under the walkways, clear of the roadway. */
const TROPICANA_COLUMNS: ReadonlyArray<[number, number]> = [
  [-63, 1477],
  [11, 1477],
  [-59, 1634.5],
  [5, 1634.5],
  [-118.2, 1537],
  [-118.2, 1592],
  [86, 1523],
  [86, 1596],
];

/** One corner's footbridges. */
export interface BridgeSet {
  /** The place's name, shown when Lou arrives, and the ground it covers. */
  name: string;
  zone: Rect;
  /** The first `walks` decks are walkways people use; the rest are landings. */
  decks: readonly Span[];
  walks: number;
  flights: readonly Flight[];
  lifts: readonly Lift[];
  columns: ReadonlyArray<[number, number]>;
  /** Cream stone with balustrades, as at Flamingo Road; without it the grey steel and glass of the Tropicana bridges. */
  stone?: boolean;
  /** Another walkway at the same height that these run into (its outline): no parapet between them. */
  joins?: Ring;
  /** A building's terrace level with the deck that runs onto it. */
  terrace?: Ring;
  /** Tan stone towers beside the stair heads, as at Treasure Island and Spring Mountain Road. */
  towers?: boolean;
}

/** New York-New York's terrace before the general's tomb (heroNynyCorner.ts): where the west walkway lands. */
export const NYNY_TERRACE = { x0: -126.1, x1: -107.6, z0: 1505.1, z1: 1527.35 } as const;
const terraceRing = ({ x0, x1, z0, z1 }: typeof NYNY_TERRACE): Ring => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export const TROPICANA: BridgeSet = { name: 'Tropicana Avenue', terrace: terraceRing(NYNY_TERRACE), zone: [-130, 100, 1470, 1645], decks: TROPICANA_DECKS, walks: 4, flights: TROPICANA_FLIGHTS, lifts: TROPICANA_LIFTS, columns: TROPICANA_COLUMNS, joins: WALKWAY };

/** Park MGM to the east side, over the Boulevard: two escalators and a stair down to the west, one escalator down to the east. */
const PARK_AVENUE: BridgeSet = {
  name: 'Park Avenue',
  zone: [-75, 15, 1160, 1205],
  decks: [
    rect(-63, 5, 1173.6, 1179.2),
  ],
  walks: 1,
  flights: [
    { from: [-68, 1187.6], to: [-62.4, 1179.2], kind: 'escalator', width: 1.5 },
    { from: [-65.8, 1188], to: [-60, 1179.2], kind: 'stairs', width: 2 },
    { from: [-63.2, 1189], to: [-57.6, 1179.2], kind: 'escalator', width: 1.5 },
    { from: [4, 1198], to: [4, 1179.2], kind: 'escalator', width: 1.7 },
  ],
  // the lift stands against the deck, south of where OpenStreetMap has it (1165.8): there it covered EATALY on Park MGM's front
  lifts: [[-59, 1172.4, '-z']],
  columns: [
    [-54, 1176.4],
    [1.8, 1176.4],
  ],
};

/** Harmon Avenue: the diagonal bridge over the Boulevard, the one over Harmon and the walkway in from the west. */
export const HARMON: BridgeSet = {
  name: 'Harmon Avenue',
  zone: [-170, 20, 610, 714],
  terrace: SIXTY_THREE_TERRACE,
  decks: [
    span(-61, 616, 1, 653),
    span(-77, 616, -70.5, 666),
    span(-104, 653, -71, 660, 4),
    span(-148, 667, -104, 653, 4),
    rect(-79.6, -59, 613.4, 618.6), // where the two meet
  ],
  walks: 4,
  flights: [
    { from: [6.6, 633], to: [2.4, 650.7], kind: 'escalator', width: 1.6 },
    { from: [5.8, 674], to: [0, 655.4], kind: 'escalator', width: 1.6 },
    { from: [15.5, 653], to: [1, 653], kind: 'stairs', width: 2.4 },
    { from: [-68.5, 682], to: [-70.5, 666], kind: 'stairs', width: 2.6 },
    { from: [-164, 670], to: [-148, 667], kind: 'stairs', width: 2.6 }, // added: the walkway goes on indoors here
  ],
  lifts: [],
  columns: [
    [-58, 617.5],
    [-2, 651],
    [-76.8, 635],
    [-70, 666],
    [-110, 655],
  ],
};

/** The CityCenter bridge, over Harmon Avenue on the Boulevard's east side. */
const CITY_CENTER: BridgeSet = {
  name: 'CityCenter',
  zone: [14, 66, 700, 775],
  decks: [span(39.5, 765, 47, 710), rect(33.5, 41.5, 761.8, 768.9)],
  walks: 1,
  flights: [
    { from: [16, 763], to: [33.5, 763], kind: 'escalator', width: 1.4 },
    { from: [16, 765.3], to: [33.5, 765.3], kind: 'stairs', width: 1.8 },
    { from: [16, 767.7], to: [33.5, 767.7], kind: 'escalator', width: 1.4 },
    { from: [33.3, 700.5], to: [44.6, 711.2], kind: 'stairs', width: 2 }, // along the front of Harmon Corner, where the map takes the walkway indoors,
  ],
  lifts: [[39, 770.3, '+z']],
  columns: [
    [46.3, 715],
    [39.3, 761.5],
  ],
};

/** Flamingo Road: four walkways, the north one crossing the Boulevard at a slant. */
const FLAMINGO: BridgeSet = {
  name: 'Flamingo Road',
  stone: true,
  zone: [-115, 60, -75, 100],
  decks: [
    span(-36.5, -58.2, 0.5, -30.7),
    rect(-65, 8.4, 69.4, 74.6), // south
    rect(40.2, 45.4, 9, 46), // east
    rect(-99.6, -94.4, -0.4, 51.6), // west
    rect(-55, -35, -59.8, -54.4), // the north one's west end
    rect(-1.2, 5.2, -37, -28), // and its east end
    rect(39, 45.4, 1.2, 9.4), // the east one's north end
    rect(-101, -99.6, 0.5, 3.6), // to the north-west lift
  ],
  walks: 4,
  flights: [
    { from: [-44.4, -37], to: [-44.4, -54.4], kind: 'escalator', width: 1.5 },
    { from: [-42, -37], to: [-42, -54.4], kind: 'stairs', width: 2 },
    { from: [-39.6, -37], to: [-39.6, -54.4], kind: 'escalator', width: 1.5 },
    { from: [-71, -57], to: [-55, -57], kind: 'stairs', width: 2.2 },
    { from: [0, -11], to: [0, -28], kind: 'escalator', width: 1.5 },
    { from: [2.3, -11], to: [2.3, -28], kind: 'stairs', width: 1.8 },
    { from: [4.5, -11], to: [4.5, -28], kind: 'escalator', width: 1.4 },
    { from: [2.6, 87.4], to: [2.6, 74.6], kind: 'escalator', width: 1.5 },
    { from: [4.9, 87.4], to: [4.9, 74.6], kind: 'stairs', width: 1.8 },
    { from: [7.2, 87.4], to: [7.2, 74.6], kind: 'escalator', width: 1.4 },
    { from: [-62, 90], to: [-62, 74.6], kind: 'stairs', width: 2.6 }, // added: the walkway goes on into Bellagio here
    // under the Vanderpump's upper floors (heroCromwell's GROUND), with room to walk past behind them
    { from: [23.4, 2.35], to: [39, 2.35], kind: 'escalator', width: 1.25 },
    { from: [23.4, 3.71], to: [39, 3.71], kind: 'stairs', width: 1.3 },
    { from: [23.4, 5.07], to: [39, 5.07], kind: 'escalator', width: 1.25 },
    { from: [25, 44.8], to: [40.2, 44.8], kind: 'stairs', width: 2.4 },
    { from: [-81, 0.6], to: [-94.4, 0.6], kind: 'escalator', width: 1.5 },
    { from: [-81, 2.9], to: [-94.4, 2.9], kind: 'stairs', width: 1.8 },
    { from: [-81, 5.3], to: [-94.4, 5.3], kind: 'escalator', width: 1.5 },
    { from: [-112, 49], to: [-99.6, 49], kind: 'stairs', width: 2.4 },
  ],
  lifts: [
    [-45, -61.3, '-z'],
    [3, -38.3, '-z'],
    [46.8, 5, '+x'],
    [44, 47.7, '+z'],
    [3.5, 66.8, '-z'],
    [-61, 68.1, '-z'], // the map has it indoors, in Via Bellagio
    [-102.3, 2, '-x'],
  ],
  columns: [
    [-2, -32.3],
    [-52, -57],
    [-60, 72],
    [3.2, 72],
    [42.5, 9.3],
    [43.2, 41.3],
    [-97, 2],
    [-97, 46],
  ],
};

/** Treasure Island to the Venetian, over the Boulevard at a slant. */
const TREASURE_ISLAND: BridgeSet = {
  name: 'Treasure Island',
  towers: true,
  zone: [125, 190, -945, -865],
  decks: [span(128, -914, 177, -892)],
  walks: 1,
  flights: [
    { from: [139, -931.5], to: [130.2, -915.9], kind: 'stairs', width: 2.6 },
    { from: [165.8, -874.8], to: [174.7, -890.1], kind: 'stairs', width: 2.4 }, // added: the map ends the walkway indoors
  ],
  lifts: [],
  columns: [
    [133.5, -911.5],
    [172.5, -894],
  ],
};

/** Spring Mountain Road: Wynn to Fashion Show over the Boulevard, and the walkways over Spring Mountain and Sands. */
const SPRING_MOUNTAIN: BridgeSet = {
  name: 'Spring Mountain Road',
  towers: true,
  zone: [195, 405, -1295, -1125],
  decks: [
    span(331, -1284, 380, -1254),
    span(218.5, -1159.6, 248, -1198),
    span(360.4, -1136.8, 392, -1179),
    span(392, -1179, 394, -1188.5),
    rect(243, 251, -1205, -1196.5), // the north end of the walkway over Spring Mountain
    rect(217, 226.8, -1159.4, -1154.7), // and its south end, along Treasure Island
  ],
  walks: 4,
  flights: [
    { from: [321.6, -1267], to: [330, -1281.6], kind: 'escalator', width: 1.6 },
    { from: [324.9, -1265], to: [333, -1279.7], kind: 'stairs', width: 2 },
    { from: [387.5, -1273], to: [380, -1257], kind: 'stairs', width: 2.4 },
    { from: [266, -1201], to: [251, -1201], kind: 'escalator', width: 1.7 },
    { from: [201, -1158.6], to: [217, -1158.6], kind: 'stairs', width: 1.6, bare: true },
    { from: [201, -1157.1], to: [217, -1157.1], kind: 'escalator', width: 1.3 }, // the map has it indoors,
    { from: [342, -1139.6], to: [360, -1137.4], kind: 'stairs', width: 2.2 },
    { from: [374, -1191.5], to: [391.4, -1188], kind: 'stairs', width: 2.6 },
  ],
  lifts: [
    [335.2, -1286.2, '-z'],
    [245, -1206.5, '-z'],
    [228.1, -1155.8, '+x'],
    [398.8, -1185, '+x'],
  ],
  columns: [
    [334, -1282],
    [377, -1256],
    [221.5, -1158],
    [246.5, -1196],
    [361.5, -1137.5],
    [392, -1180],
  ],
};

/** The district of a corner's lifts and escalators (streetBridges.district.ts). */
export const bridgeId = (set: BridgeSet): string => `street-bridge-${set.name.toLowerCase().replace(/[^a-z]+/g, '-')}`;

export const BRIDGE_SETS: readonly BridgeSet[] = [TROPICANA, PARK_AVENUE, HARMON, CITY_CENTER, FLAMINGO, TREASURE_ISLAND, SPRING_MOUNTAIN];

/** The point of the walkways nearest to (x, z), and the nearest one `inset` metres in from every edge, where he can stand. */
export function onDeck(set: BridgeSet, x: number, z: number, inset = 1.1): { edge: XZ; stand: XZ } {
  let edge: XZ = [x, z];
  let stand: XZ = [x, z];
  let best = Infinity;
  const clamp = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  for (const d of set.decks) {
    const { ux, uz, nx, nz, len } = frameOf(d);
    const t = (x - d.a[0]) * ux + (z - d.a[1]) * uz;
    const s = (x - d.a[0]) * nx + (z - d.a[1]) * nz;
    const at = (tt: number, ss: number): XZ => [d.a[0] + ux * tt + nx * ss, d.a[1] + uz * tt + nz * ss];
    const e = at(clamp(t, 0, len), clamp(s, -d.w / 2, d.w / 2));
    const off = Math.hypot(e[0] - x, e[1] - z);
    if (off >= best - 0.01) continue;
    best = off;
    edge = e;
    stand = at(clamp(t, inset, len - inset), clamp(s, inset - d.w / 2, d.w / 2 - inset));
  }
  return { edge, stand };
}

/** Where a lift opens: the pavement in front of its street door, the point of the walkway's edge beside the shaft, and where he stands on the walkway. */
export function liftDoors(set: BridgeSet, [x, z, face]: Lift): { street: XZ; edge: XZ; deck: XZ } {
  const { edge, stand } = onDeck(set, x, z);
  const out = 2.2;
  return { street: [x + (face === '+x' ? out : face === '-x' ? -out : 0), z + (face === '+z' ? out : face === '-z' ? -out : 0)], edge, deck: stand };
}

/**
 * Which way each flight of `set` carries him: an escalator that stands alone goes up; of two side by side the right-hand one (as he looks up it) goes up and
 * the other comes down, as OpenStreetMap has them at Flamingo Road and Spring Mountain Road. Stairs are null.
 */
export function escalatorWays(set: BridgeSet): ('up' | 'down' | null)[] {
  return set.flights.map((f) => {
    if (f.kind !== 'escalator') return null;
    const run = Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1]);
    const [ux, uz] = [(f.to[0] - f.from[0]) / run, (f.to[1] - f.from[1]) / run];
    const partner = set.flights.find((o) => {
      if (o === f || o.kind !== 'escalator' || Math.hypot(o.to[0] - f.to[0], o.to[1] - f.to[1]) > 6) return false;
      return ((o.to[0] - o.from[0]) * ux + (o.to[1] - o.from[1]) * uz) / Math.hypot(o.to[0] - o.from[0], o.to[1] - o.from[1]) > 0.9;
    });
    // how far the partner is to his right
    return partner && (partner.to[0] - f.to[0]) * -uz + (partner.to[1] - f.to[1]) * ux > 0 ? 'down' : 'up';
  });
}

/** Ground a palm or a lamp must not stand on: the columns, the stairs and the lifts, with room round them. */
export function bridgeKeepOut(set: BridgeSet, originX: number, originZ: number): { x0: number; x1: number; z0: number; z1: number }[] {
  const out: { x0: number; x1: number; z0: number; z1: number }[] = [];
  const add = (x0: number, x1: number, z0: number, z1: number) => out.push({ x0: x0 - originX - 2, x1: x1 - originX + 2, z0: z0 - originZ - 2, z1: z1 - originZ + 2 });
  for (const d of set.decks) for (const r of slicesOf(d)) add(r[0], r[1], r[2], r[3]);
  for (const f of set.flights) add(Math.min(f.from[0], f.to[0]), Math.max(f.from[0], f.to[0]), Math.min(f.from[1], f.to[1]), Math.max(f.from[1], f.to[1]));
  for (const [x, z] of set.lifts) add(x - 1.2, x + 1.2, z - 1.2, z + 1.2);
  return out;
}

/** Whether the parapet is left open here: the walkway goes on (another deck), or a stair, an escalator or a lift arrives. */
function open(set: BridgeSet, x: number, z: number): boolean {
  if (set.decks.some((d) => inSpan(x, z, d))) return true;
  if (set.joins && within(set.joins, x, z)) return true;
  if (set.terrace && within(set.terrace, x, z)) return true;
  if (set.lifts.some((l) => ((e) => Math.hypot(x - e[0], z - e[1]) < 0.95)(liftDoors(set, l).edge))) return true;
  return set.flights.some((f) => Math.hypot(x - f.to[0], z - f.to[1]) < f.width / 2 + 0.2 || inSpan(x, z, { a: f.from, b: f.to, w: f.width + 0.2 }));
}

/** The runs of parapet round the walkways, as [x0, z0, x1, z1] along each open-air edge. */
export function parapetRuns(set: BridgeSet): [number, number, number, number][] {
  const runs: [number, number, number, number][] = [];
  const STEP = 0.4;
  for (const d of set.decks) {
    const { nx, nz, ux, uz } = frameOf(d);
    const c = cornersOf(d);
    // each edge: its two ends and the way out of the deck
    const edges: [XZ, XZ, number, number][] = [
      [c[0], c[1], nx, nz],
      [c[3], c[2], -nx, -nz],
      [c[3], c[0], -ux, -uz],
      [c[2], c[1], ux, uz],
    ];
    for (const [p, q, ox, oz] of edges) {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const dx = (q[0] - p[0]) / len;
      const dz = (q[1] - p[1]) / len;
      const n = Math.max(1, Math.round(len / STEP));
      let from = -1;
      for (let i = 0; i <= n; i++) {
        const mid = (i + 0.5) * (len / n);
        const shut = i < n && !open(set, p[0] + dx * mid + ox * 0.3, p[1] + dz * mid + oz * 0.3);
        if (shut && from < 0) from = i;
        if (!shut && from >= 0) {
          const a = from * (len / n);
          const e = i * (len / n);
          runs.push([p[0] + dx * a, p[1] + dz * a, p[0] + dx * e, p[1] + dz * e]);
          from = -1;
        }
      }
    }
  }
  return runs;
}
