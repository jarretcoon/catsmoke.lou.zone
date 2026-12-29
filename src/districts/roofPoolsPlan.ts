// The pool gardens on the roofs of the Strip's low buildings: which pool of the map (data/osm/areas) lies on which roof, how high that roof is, how far
// the deck reaches, and what stands on it. World metres (x east, z south), laid out by hand over the US Geological Survey's aerial photographs and
// visitors' pictures. roofPools.district.ts builds all of them; roofTops.ts keeps the air conditioners off them.
// The outlines are © OpenStreetMap contributors, ODbL (data/osm/NOTICE.md).
export type Pt = readonly [x: number, z: number];
export type Ring = readonly Pt[];
/** A place and the way it looks (0 = south, a quarter turn = east). */
export type At = readonly [x: number, z: number, yaw: number];

export interface Water {
  /** The pools of the map it is; none for one the map does not have but the photographs do. */
  ids: readonly string[];
  ring: Ring;
}
/** A low building on the deck: `flat` has a rim round its roof, `hip` tiles, `bays` dark openings in its walls. */
export interface House {
  ring: Ring;
  h: number;
  wall: number;
  roof: number;
  kind: 'flat' | 'hip';
  bays?: boolean;
  /** The rim of a flat one, white if not said. */
  rim?: number;
}
/** A round one: a tent of cloth or tin, or a dome, on posts or on a drum. */
export interface Round {
  x: number;
  z: number;
  r: number;
  h: number;
  color: number;
  kind: 'tent' | 'dome';
  posts?: boolean;
}
/** Pickleball courts on one painted ground, inside a fence. */
export interface Courts {
  ground: Ring;
  /** The paint round the courts and on them. */
  color: number;
  play: number;
  /** Their middles, and which way they run. */
  at: readonly At[];
  /** The fence's lines, and the lamp masts that stand along it. */
  fence: readonly (readonly [Pt, Pt])[];
  masts: readonly Pt[];
}
export interface Look {
  paving: number;
  /** The band of other stone round the water: how far out it begins and ends. */
  band?: readonly [from: number, to: number, color: number];
  coping: number;
  water: number;
  /** Lines of tiles on the pool's floor: how far in, how wide, their colour. */
  tiles?: readonly (readonly [inset: number, wide: number, color: number])[];
  /** The loungers' cloths, turn and turn about. */
  beds: readonly number[];
  parasol: readonly number[];
  cabana: readonly number[];
  hedge: number;
  /** The planters. */
  stone: number;
}
export interface RoofDeck {
  id: string;
  name: string;
  /** The map's building whose roof it is, and how high that roof is. */
  on: string;
  roof: number;
  outline: Ring;
  water: readonly Water[];
  look: Look;
  lawns?: readonly Ring[];
  /** Planted ground: earth and low green under the trees. */
  groves?: readonly Ring[];
  /** Lines of other stone in the paving: from, to, and how wide. */
  lines?: readonly (readonly [Pt, Pt, number])[];
  /** Clipped hedges: from, to, wide and high. */
  hedges?: readonly (readonly [Pt, Pt, number, number])[];
  trees?: readonly (readonly [x: number, z: number, h: number])[];
  /** Small clipped trees in square stone boxes. */
  tubs?: readonly Pt[];
  palms?: readonly (readonly [x: number, z: number, h: number])[];
  /** What a palm stands in. */
  palmPot?: 'round' | 'square';
  cones?: readonly Pt[];
  balls?: readonly Pt[];
  beds: readonly At[];
  parasols?: readonly Pt[];
  cabanas?: readonly At[];
  daybeds?: readonly At[];
  /** Round white beds that stand in the water, each with a parasol. */
  pads?: readonly Pt[];
  /** Big white urns on pedestals at the water's edge. */
  urns?: readonly Pt[];
  /** Arched trellises over a path, their middles, and which way one walks through. */
  arches?: readonly At[];
  houses?: readonly House[];
  rounds?: readonly Round[];
  courts?: Courts;
  /** Cloth stretched flat over four posts: its corners, in a row, and how high. */
  sails?: readonly (readonly [Ring, number])[];
  /** Round spots of red concrete in the paving. */
  spots?: readonly (readonly [x: number, z: number, r: number])[];
  /** A food truck, its window looking `yaw`. */
  truck?: At;
  /** The low wall round the deck, and whether a hedge stands behind it. */
  edge: 'wall' | 'hedge';
}

// ---------------------------------------------------------------- shapes

export const signedArea = (r: Ring): number => r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0) / 2;

export const inside = (r: Ring, x: number, z: number): boolean => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[j];
    const [bx, bz] = r[i];
    if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) hit = !hit;
  }
  return hit;
};

/** Metres from a point to the nearest edge of a ring. */
export const toEdge = (r: Ring, x: number, z: number): number => {
  let best = Infinity;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[j];
    const [dx, dz] = [r[i][0] - ax, r[i][1] - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};

/** The same ring `d` metres further out (in, if below zero): as many corners, in the same order. */
export function offset(r: Ring, d: number): Pt[] {
  const s = signedArea(r) > 0 ? 1 : -1;
  const n = r.map(([x, z], i) => {
    const [bx, bz] = r[(i + 1) % r.length];
    const l = Math.hypot(bx - x, bz - z) || 1;
    return [(s * (bz - z)) / l, (-s * (bx - x)) / l] as const;
  });
  return r.map(([x, z], i) => {
    const [a, b] = [n[(i + r.length - 1) % r.length], n[i]];
    // a sharp corner is cut short, or it would run away
    const k = d / Math.max(0.45, 1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k] as const;
  });
}

/** Loungers all round a pool with their feet to it, `out` metres from the water and `step` apart, wherever `keep` lets them stand. */
function around(ring: Ring, out: number, step: number, keep: (x: number, z: number) => boolean = () => true): At[] {
  const far = offset(ring, out);
  const s = signedArea(ring) > 0 ? 1 : -1;
  const at: At[] = [];
  for (let i = 0; i < far.length; i++) {
    const [a, b] = [far[i], far[(i + 1) % far.length]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.floor((len - 0.9) / step) + 1;
    if (len < 0.9 || n < 1) continue;
    const yaw = Math.atan2(-s * (b[1] - a[1]), s * (b[0] - a[0]));
    for (let k = 0; k < n; k++) {
      const t = 0.5 + ((k - (n - 1) / 2) * step) / len;
      const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      if (keep(x, z) && !inside(ring, x, z) && toEdge(ring, x, z) > out - 0.35 && at.every(([p, q]) => Math.hypot(p - x, q - z) > step * 0.92)) at.push([x, z, yaw]);
    }
  }
  return at;
}

/** `n` places from one to another, both ends taken. */
const line = (a: Pt, b: Pt, n: number): Pt[] => Array.from({ length: n }, (_v, i) => [a[0] + ((b[0] - a[0]) * i) / Math.max(1, n - 1), a[1] + ((b[1] - a[1]) * i) / Math.max(1, n - 1)]);
/** The same, all looking one way. */
const row = (a: Pt, b: Pt, n: number, yaw: number): At[] => line(a, b, n).map(([x, z]) => [x, z, yaw]);
/** Trees that are not all one height. */
const tall = (at: readonly Pt[], h: number, more = 1.6): [number, number, number][] => at.map(([x, z], i) => [x, z, h + ((i * 7) % 5) * 0.25 * more]);
const rect = (x0: number, z0: number, x1: number, z1: number): Ring => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A clipped hedge all round a bed, `gap` metres open in the middle of its two long sides. */
const boxed = (x0: number, z0: number, x1: number, z1: number, w: number, h: number, gap = 0): [Pt, Pt, number, number][] => {
  const m = (x0 + x1) / 2;
  const long = (z: number): [Pt, Pt, number, number][] => (gap ? [[[x0, z], [m - gap / 2, z], w, h], [[m + gap / 2, z], [x1, z], w, h]] : [[[x0, z], [x1, z], w, h]]);
  return [...long(z0), ...long(z1), [[x0, z0], [x0, z1], w, h], [[x1, z0], [x1, z1], w, h]];
};
/** Points `along` a line from a to b and `off` to its left (seen from above, going from a to b). */
const beside = (a: Pt, b: Pt, along: number, off: number): Pt => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return [a[0] + ux * along + uz * off, a[1] + uz * along - ux * off];
};
/** A parasol at the head of every `each`th lounger. */
const shades = (beds: readonly At[], each: number, back = 1.35): Pt[] => beds.filter((_b, i) => i % each === 1).map(([x, z, yaw]) => [x - Math.sin(yaw) * back + Math.cos(yaw) * 0.7, z - Math.cos(yaw) * back - Math.sin(yaw) * 0.7]);
/** Is a place at least `r` metres from all of these? */
const clear = (at: readonly (readonly number[])[], r: number) => (x: number, z: number): boolean => at.every((p) => Math.hypot(p[0] - x, p[1] - z) > r);
/** A ring of `n` corners about a middle, `rx` by `rz`. */
const oval = (x: number, z: number, rx: number, rz: number, n: number, turn = 0): Pt[] => Array.from({ length: n }, (_v, i) => [x + Math.cos((i / n) * Math.PI * 2 + turn) * rx, z + Math.sin((i / n) * Math.PI * 2 + turn) * rz]);
const NORTH = Math.PI;
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

// ---------------------------------------------------------------- Paris: the pool behind the Eiffel Tower

const PARIS_POOL: Ring = [[120.53, 254.07], [122.92, 254.93], [124.55, 253.49], [131.46, 260.35], [130.08, 261.67], [130.92, 264.31], [133.21, 264.31], [133.39, 273.93], [131.01, 274.05], [130.02, 276.52], [131.38, 278.05], [124.25, 284.84], [122.95, 283.55], [120.57, 284.52], [120.62, 286.61], [110.76, 286.58], [110.69, 284.18], [107.7, 283.7], [106.68, 284.78], [100.1, 277.93], [101.4, 276.37], [100.61, 274.09], [98.53, 274.02], [98.44, 264.41], [100.61, 264.13], [101.3, 261.49], [99.92, 260.32], [106.8, 253.58], [108.4, 255.06], [110.69, 253.95], [110.82, 251.82], [120.33, 251.84]];
/** The same pool without its eight notches. */
const OCTAGON: Ring = [[108.6, 251.8], [122.85, 251.8], [133.3, 262.2], [133.3, 276.2], [122.4, 286.6], [108.4, 286.6], [98.45, 276.2], [98.45, 261.8]];
const MIDDLE: Pt = [115.9, 269.2];
/** Something at each corner of the octagon, `r` metres from its middle. */
const corners = (r: number): Pt[] => OCTAGON.map(([x, z]) => {
  const l = Math.hypot(x - MIDDLE[0], z - MIDDLE[1]);
  return [MIDDLE[0] + ((x - MIDDLE[0]) / l) * r, MIDDLE[1] + ((z - MIDDLE[1]) / l) * r];
});
/** The four ways to the water, from each side, stay open. */
const parisWays = (x: number, z: number): boolean => Math.abs(x - MIDDLE[0]) > 1.7 && Math.abs(z - MIDDLE[1]) > 1.7;
const PARIS_DAYBEDS: readonly At[] = corners(25.4).flatMap(([x, z], i): At[] => (i > 5 ? [] : [[x, z, Math.atan2(MIDDLE[0] - x, MIDDLE[1] - z)]]));
const byDaybed = clear(PARIS_DAYBEDS, 2.2);
const PARIS_BEDS: readonly At[] = [
  ...around(OCTAGON, 3.4, 1.42, (x, z) => parisWays(x, z) && byDaybed(x, z)), ...around(OCTAGON, 6.4, 1.42, (x, z) => parisWays(x, z) && byDaybed(x, z) && x > 96),
  ...row([92, 231], [81, 242], 8, Math.PI / 4), ...row([88.6, 227.6], [77.6, 238.6], 8, Math.PI / 4), ...row([141.6, 288.6], [149.6, 280.8], 7, -2.4),
  ...row([146.5, 266.4], [156, 266.4], 6, NORTH), ...row([146.5, 272.8], [156, 272.8], 6, 0), ...row([90, 288.4], [97, 295], 6, 2.4),
];
/** The hotel's two wings make a V round the garden; these run along its walls. */
const [NW_A, NW_B]: [Pt, Pt] = [[180, 267], [137, 223]];
const [SW_A, SW_B]: [Pt, Pt] = [[137, 318], [180, 276]];
/** Flower beds south of the pool, turn about with cabanas. */
const PARTERRES = [94.5, 113.5, 132.5];

const PARIS: RoofDeck = {
  id: 'roof-pool-paris',
  name: 'Soleil Pool',
  on: 'way/33974140',
  roof: 14,
  outline: [[61.5, 211.5], [131.5, 211.8], [135, 223], [178, 267.4], [178, 275.4], [135, 317.4], [130, 327], [123.5, 322], [112.4, 317], [100, 314], [87.6, 315], [75, 320.7], [69, 324.8], [62.5, 326.5], [62, 301], [87.5, 276.5], [87.5, 263.5], [62, 238.5]],
  water: [{ ids: ['way/470413985'], ring: PARIS_POOL }],
  look: {
    paving: 0xe3d7bf, band: [1.5, 1.95, 0x56606e], coping: 0xf3ecdd, water: 0x3cc3cf, tiles: [[1.1, 0.35, 0x2d7f9e]],
    beds: [0x2f68c4, 0x2f68c4, 0xf1efe8], parasol: [0xf6f3ea, 0x2f5fb4], cabana: [0xf7f5ef], hedge: 0x5f8c3c, stone: 0xd9cbb0,
  },
  lawns: [rect(143.8, 263, 158.6, 276), [beside(NW_A, NW_B, 14, 4), beside(NW_A, NW_B, 52, 4), beside(NW_A, NW_B, 47, 12), beside(NW_A, NW_B, 22, 12)]],
  groves: [
    rect(63.5, 213.5, 96, 219), [[63.5, 219], [68, 219], [68, 226], [63.5, 237]],
    [beside(NW_A, NW_B, 6, 1.6), beside(NW_A, NW_B, 57, 1.6), beside(NW_A, NW_B, 54, 4), beside(NW_A, NW_B, 9, 4)],
    [beside(SW_A, SW_B, 30, 1.6), beside(SW_A, SW_B, 55, 1.6), beside(SW_A, SW_B, 50, 9), beside(SW_A, SW_B, 32, 9)],
    [[64, 302], [81, 289], [83, 303], [78, 317], [69, 322.5], [64.5, 324]], [[163.6, 262], [170.6, 262.4], [175.4, 268.4], [175.4, 274.4], [167.4, 282], [162.6, 278]],
  ],
  lines: [
    [[115.9, 232], [115.9, 249.6], 0.5], [[115.9, 288.8], [115.9, 313], 0.5], [[88.6, 269.2], [96.2, 269.2], 0.5], [[135.6, 269.2], [142.6, 269.2], 0.5],
    [[98, 240.6], [133.5, 240.6], 0.35], [[98, 236], [133.5, 236], 0.35], [[84, 297.8], [138, 297.8], 0.35], [[84, 302], [138, 302], 0.35],
  ],
  hedges: [
    [[99.5, 243.2], [113.2, 243.2], 1.5, 1.2], [[118.6, 243.2], [132, 243.2], 1.5, 1.2], [[98, 233.4], [132, 233.4], 1.2, 1.5],
    [[99.5, 295.4], [113.2, 295.4], 1.5, 1.2], [[118.6, 295.4], [134, 295.4], 1.5, 1.2],
    [[70, 220.4], [96.5, 214.2], 1, 1.1],
    ...boxed(143.2, 262.4, 159.2, 276.6, 0.9, 1), ...PARTERRES.flatMap((x) => boxed(x - 3.4, 303.4, x + 3.4, 310.2, 0.7, 0.7, 1.6)),
    [[89, 258], [89, 263], 1.2, 1.3], [[89, 275.5], [89, 281], 1.2, 1.3],
  ],
  trees: [
    ...tall(line([66, 214.6], [94, 214.6], 7), 6.4), ...tall(line([68.5, 217.6], [91.5, 217.6], 6), 5.6), ...tall([[65.6, 221.6], [65.4, 226.6], [65.2, 232]], 5.6),
    ...tall([14, 21, 28, 35, 42, 49, 55].map((s) => beside(NW_A, NW_B, s, 2.9)), 5.6), ...tall([32, 38, 44, 50].map((s) => beside(SW_A, SW_B, s, 3)), 6), ...tall([35, 41.5, 48].map((s) => beside(SW_A, SW_B, s, 7)), 5.4),
    ...tall([[67, 304], [72, 299], [77, 294.4], [79.6, 299.4], [75, 304.4], [70, 309.6], [79.6, 306], [74.6, 311.4], [67, 316], [72.6, 317], [67.4, 321.4]], 6),
    ...tall([[87, 286], [83.6, 290.4], [88, 253.4], [83.6, 252]], 6), ...tall(line([85, 313.4], [101, 312], 3), 5), ...tall([[121, 318.4], [128, 322.4], [131.4, 317]], 5), ...tall([[167.4, 264.4], [171.6, 269.4], [171.6, 275], [165.6, 270.6]], 5.6),
  ],
  tubs: [
    ...line([101, 238.3], [131, 238.3], 6), ...line([101, 299.9], [135, 299.9], 6), ...line([95.4, 235.4], [83.4, 247.4], 4), [142.6, 256], [146.6, 292.6], [141, 297.6],
  ],
  cones: [...PARTERRES.map((x): Pt => [x, 306.8]), [145.4, 264.6], [157, 264.6], [145.4, 274.4], [157, 274.4]],
  balls: [...PARTERRES.flatMap((x): Pt[] => [[x - 2.2, 304.6], [x + 2.2, 304.6], [x - 2.2, 309], [x + 2.2, 309]]), [113.4, 233.4], [118.4, 233.4]],
  beds: PARIS_BEDS,
  parasols: [...shades(PARIS_BEDS.slice(0, 60), 5), ...shades(PARIS_BEDS.slice(-41, -12), 4), [151.3, 268.2], [151.3, 271]],
  cabanas: [...row([89, 221.6], [68.6, 239.4], 6, Math.PI / 4), ...row([91.2, 264.2], [91.2, 274.2], 3, EAST), ...[104, 123].map((x): At => [x, 307.2, NORTH]), [85.4, 307, NORTH], ...[23, 30.4, 37.8, 45.2].map((s): At => [...beside(NW_A, NW_B, s, 7.6), -Math.PI / 4 - 0.8])],
  daybeds: PARIS_DAYBEDS,
  urns: corners(18.2),
  arches: [[115.9, 243.2, 0], [115.9, 295.4, 0], [91, 260, EAST], [91, 278.6, EAST], [141.6, 269.2, EAST]],
  houses: [{ ring: rect(97.5, 212, 131.5, 231), h: 3.6, wall: 0xdccba6, roof: 0xcbbfa6, kind: 'flat', bays: true }],
  edge: 'hedge',
};


// ---------------------------------------------------------------- Encore Beach Club, by the Boulevard

/** Three pools of the map with a line between them: one long bent one, as people swim in it. */
const BEACH_POOL: Ring = [[611.35, -1633.42], [609.18, -1630.05], [607.01, -1625.49], [608.21, -1620.69], [607.97, -1616.36], [607.25, -1611.07], [603.38, -1600.72], [600.25, -1596.41], [597.11, -1591.11], [589.86, -1585.82], [585.04, -1581.49], [580.45, -1578.13], [577.31, -1577.89], [575.38, -1580.77], [573.93, -1586.31], [575.86, -1588.47], [579, -1591.59], [581.42, -1595.2], [585.52, -1598.08], [590.83, -1603.61], [594.94, -1610.59], [595.66, -1617.31], [595.9, -1624.05], [598.55, -1628.13], [598.8, -1631.74], [601.7, -1635.1], [606.76, -1635.34]];
/** The two floors of cabanas that bend round the club (way/156626862), and the stage house on its north side. */
const BUNGALOWS: Ring = [[616.3, -1667.8], [629.4, -1662.2], [634, -1653.8], [637.2, -1645.5], [628.5, -1630.5], [621.6, -1633], [622, -1637.6], [619.8, -1639], [621.2, -1644], [623.8, -1647.6], [619, -1650.5], [613.6, -1657.6], [604, -1655.7], [599, -1655.6], [592.4, -1647.6], [586.6, -1637], [582, -1627.4], [590, -1622], [588, -1615], [585, -1609], [580, -1602.4], [570, -1606], [559.4, -1584], [557.4, -1579], [559, -1573.4], [563, -1568], [567, -1566], [572, -1570], [576.6, -1568.2], [580.2, -1572.8], [586, -1571], [592.6, -1567], [582.8, -1550], [560, -1562.4], [552, -1572.8], [552, -1580.8], [555, -1588.2], [564.8, -1607.2], [578.7, -1634.2], [590.3, -1655.7], [600.4, -1660], [611, -1660]];
const BEACH_PALMS: readonly (readonly [number, number, number])[] = [
  [614.6, -1626, 9], [614, -1614, 8.4], [611, -1602.4, 9], [604.6, -1592.4, 8.6], [596.6, -1583.4, 9.2], [589.6, -1576, 8.4], [567, -1578.6, 9], [569, -1589, 8.4], [573, -1597.4, 9.2],
  [593.6, -1634.6, 9], [599, -1643.4, 8.6], [609.6, -1650.6, 9.2], [591.6, -1613, 8], [585.4, -1602.6, 8], [616.6, -1636, 8.6], [605, -1641.4, 8.8],
];
const BEACH_BEDS: readonly At[] = [
  ...around(BEACH_POOL, 3.6, 1.55, (x, z) => clear(BEACH_PALMS, 2.6)(x, z) && !inside(BUNGALOWS, x, z) && toEdge(BUNGALOWS, x, z) > 1.8 && clear([[613.4, -1642.6], [571.6, -1573.4], [578, -1572.2], [584.8, -1575]], 5.4)(x, z)),
  ...row([622.6, -1622], [611.4, -1595], 14, WEST + 0.36), ...row([606.8, -1584], [601.4, -1571.4], 7, WEST + 0.36),
  ...row([591.6, -1639.6], [596, -1647.6], 5, EAST - 0.5), ...row([561.6, -1580], [566.4, -1593], 7, EAST - 0.36),
];
const ENCORE_BEACH: RoofDeck = {
  id: 'roof-pool-encore-beach',
  name: 'Encore Beach Club',
  on: 'way/135291730',
  roof: 15.05,
  outline: [[611, -1661], [600.3, -1661], [590, -1656.4], [578.2, -1634.6], [564.2, -1607.6], [554.3, -1588.6], [551.3, -1581], [551.3, -1572.4], [559.8, -1561.6], [583.3, -1549.2], [593.4, -1566.6], [602.4, -1562.2], [610.4, -1579], [620.4, -1603], [629.6, -1629.6], [638, -1645.4], [634.6, -1654.2], [630, -1662.8], [616.2, -1668.6]],
  water: [{ ids: ['way/142896419', 'way/142896416', 'way/142896417'], ring: BEACH_POOL }],
  look: {
    paving: 0xd9c8a8, band: [1.2, 3, 0xc07f5c], coping: 0xf1ebdf, water: 0x46bcdc,
    beds: [0xd8402c, 0xf4f1ea, 0xee9a34], parasol: [0xf7f4ec, 0xf7f4ec, 0xf7f4ec, 0xd23a2a], cabana: [0xd23a2a], hedge: 0x5a8a3c, stone: 0xe9dfca,
  },
  palms: BEACH_PALMS,
  palmPot: 'round',
  beds: BEACH_BEDS,
  parasols: shades(BEACH_BEDS, 4, 1.5).filter(([x, z]) => clear(BEACH_PALMS, 1.6)(x, z) && clear([[613.4, -1642.6]], 6)(x, z)),
  daybeds: [[586.6, -1630, EAST], [570, -1601.6, 0.6], [605, -1647.4, 0], [600.6, -1650.8, 0.2], [563.4, -1574.6, EAST], [578, -1572.2, NORTH], [584.8, -1575, NORTH]],
  pads: [[603.6, -1629.6], [600.8, -1622], [604.4, -1613.4], [598.6, -1604.4], [594.4, -1598], [588.4, -1592.2], [580.6, -1584.4]],
  hedges: [[[609.6, -1581], [618.8, -1603], 1, 1.3], [[619.4, -1604.6], [627.4, -1625.6], 1, 1.3]],
  houses: [
    { ring: BUNGALOWS, h: 5.6, wall: 0xead9bd, roof: 0xd8c9ab, kind: 'flat', bays: true },
    { ring: [[640, -1644], [650, -1624.6], [621, -1553.4], [606, -1560.4], [634, -1628]], h: 4, wall: 0xcfc8bb, roof: 0x9b9d9c, kind: 'flat' },
  ],
  rounds: [{ x: 613.4, z: -1642.6, r: 4.6, h: 3.6, color: 0xc8452f, kind: 'tent', posts: true }, { x: 571.6, z: -1573.4, r: 2.6, h: 3.4, color: 0xc8452f, kind: 'tent', posts: true }],
  edge: 'wall',
};

// ---------------------------------------------------------------- Encore's own two pools

const ENCORE_LONG: Ring = [[718.8, -1548.92], [751.2, -1531.45], [751.37, -1528.09], [749.85, -1524.39], [744.79, -1520.53], [712.72, -1537.5], [713.39, -1542.54], [715.42, -1545.73]];
const ENCORE_ROUND: Ring = [[729.42, -1461.84], [732.3, -1462.01], [733.3, -1464.36], [735.5, -1464.87], [737.36, -1465.71], [737.53, -1470.58], [739.55, -1475.29], [743.6, -1478.31], [747.32, -1480.33], [751.03, -1479.49], [754.4, -1478.64], [754.91, -1474.95], [749.17, -1472.43], [746.3, -1468.9], [746.13, -1464.53], [750.02, -1459.99], [754.07, -1459.16], [759.81, -1460.34], [761.66, -1455.45], [756.26, -1452.1], [750.53, -1450.93], [745.63, -1451.92], [741.75, -1454.28], [738.2, -1458.15], [735.67, -1457.14], [732.8, -1458.31], [730.44, -1457.3]];
const ENCORE_PALMS: readonly (readonly [number, number, number])[] = [
  [711, -1549.6, 9], [724, -1553.6, 8.4], [735.4, -1547.4, 9], [746.4, -1541.4, 8.6], [757, -1534.4, 9], [756.4, -1521.4, 8.4], [736.4, -1518, 8.6], [724.4, -1524.4, 9], [711.4, -1531.4, 8.4],
  [731.6, -1476, 9], [738, -1485.4, 8.6], [750.6, -1487.4, 9], [763, -1482.4, 8.6], [768.4, -1469, 9], [768.4, -1455, 8.4], [758.4, -1444.8, 9], [743.6, -1444.4, 8.6], [731.4, -1449.4, 9],
];
const ENCORE_BEDS: readonly At[] = [
  ...around(ENCORE_LONG, 3.4, 1.5, (x, z) => clear(ENCORE_PALMS, 2.4)(x, z)), ...around(ENCORE_LONG, 6.3, 1.5, (x, z) => clear(ENCORE_PALMS, 2.4)(x, z) && z < -1531),
  ...around(ENCORE_ROUND, 3.4, 1.5, (x, z) => clear(ENCORE_PALMS, 2.4)(x, z) && clear([[754.6, -1467]], 9.6)(x, z) && x > 733),
];
const ENCORE: RoofDeck = {
  id: 'roof-pool-encore',
  name: 'Encore Pools',
  on: 'way/135291730',
  roof: 15.05,
  outline: [[696, -1548], [709, -1562.6], [722, -1573], [744, -1564], [766, -1555.2], [780.6, -1550], [790.4, -1540.6], [788, -1494], [779, -1471], [772, -1440], [734, -1440], [726, -1452], [721, -1470], [722.4, -1488], [713, -1492], [711.4, -1517], [706, -1524], [692, -1535]],
  water: [{ ids: ['way/128266114'], ring: ENCORE_LONG }, { ids: ['way/128266113'], ring: ENCORE_ROUND }],
  look: {
    paving: 0xd6c3a0, band: [1, 2.2, 0xba9372], coping: 0xefe7d8, water: 0x49bfd0, tiles: [[0.7, 0.45, 0x2c5f9c], [1.6, 0.3, 0x7f9a3c]],
    beds: [0xf6f3ec, 0xf6f3ec, 0xf0d9a0], parasol: [0xf7f4ec, 0xf7f4ec, 0xf7f4ec, 0xb8332a], cabana: [0xf3ead8, 0xb8332a], hedge: 0x557f38, stone: 0xddceb4,
  },
  groves: [
    [[697.6, -1547.4], [709.6, -1560.4], [721.6, -1570.4], [735, -1565], [727, -1558], [712.4, -1556], [705.6, -1546], [702, -1532.4], [694.4, -1535.6]],
    [[740.6, -1503], [745, -1516], [755.4, -1514], [756.4, -1497], [748, -1493]],
    [[723.4, -1487.6], [729.6, -1486], [727.4, -1470], [727.4, -1455], [734, -1445], [733.8, -1441.6], [727.4, -1452.6], [722.6, -1470]],
    [[773.4, -1482], [778, -1472], [774, -1455], [772.4, -1446]],
  ],
  trees: [
    ...tall([[699.4, -1546], [703.4, -1551], [708, -1555.6], [713, -1560], [718, -1564.6], [723, -1567], [729, -1564], [721, -1560], [698.6, -1538.6], [702.4, -1543], [705.6, -1550.6], [711, -1557.6]], 6.4),
    ...tall([[744.6, -1507], [748.6, -1512], [752.6, -1508], [747, -1500.6], [752, -1502], [753.4, -1497.6], [746.6, -1496]], 6),
    ...tall([[726, -1484], [725, -1477.6], [724.6, -1470.6], [725, -1463.4], [727, -1456], [730, -1450]], 5.8),
    ...tall([[772.6, -1488.6], [776.4, -1481.4], [775.8, -1472.6], [774.4, -1464], [773, -1456.4], [772.4, -1448.4], [782, -1489.4], [764.6, -1490.4]], 6),
    ...tall([[737, -1557.4], [744.4, -1554], [752, -1551], [759.6, -1550.4], [767, -1550.4]], 5.4), ...tall([[750, -1442.4], [765, -1442.6], [737.6, -1442.6]], 5),
  ],
  hedges: [
    [[727.4, -1556.4], [762, -1539.4], 1.2, 1.4], [[704.6, -1530], [711.6, -1523], 1.2, 1.4], [[742, -1514], [733, -1518.6], 1.2, 1.2], [[742, -1490.4], [762, -1490.4], 1.2, 1.4],
    [[770.4, -1484], [770.4, -1447], 1.2, 1.4], [[737, -1443.4], [769, -1443.4], 1.2, 1.4],
  ],
  palms: ENCORE_PALMS,
  palmPot: 'square',
  beds: ENCORE_BEDS,
  parasols: shades(ENCORE_BEDS, 4, 1.5),
  pads: [[741.4, -1467.4], [741.8, -1458.6], [748, -1475.4], [754.4, -1455], [721.4, -1541.6], [742.4, -1526.4]],
  cabanas: [...row([734, -1553.6], [756, -1542.6], 5, 0.46), ...row([765, -1478], [765, -1472.6], 2, WEST)],
  houses: [{ ring: [[760, -1545.6], [788.6, -1538.4], [786.6, -1497], [759.4, -1501]], h: 4, wall: 0xe2d6bf, roof: 0xddd2ba, kind: 'flat', bays: true }],
  rounds: [{ x: 728, z: -1503.6, r: 10.6, h: 2.6, color: 0x7a7270, kind: 'dome' }, { x: 754.6, z: -1467, r: 5, h: 3.6, color: 0xb36a3c, kind: 'dome', posts: true }],
  edge: 'wall',
};

// ---------------------------------------------------------------- the Palazzo

const PALAZZO_NORTH: Ring = [[392.18, -1091.41], [392.18, -1093.91], [393.34, -1096.6], [395.28, -1099.49], [398.37, -1100.45], [401.27, -1100.45], [411.5, -1095.06], [412.46, -1092.94], [413.44, -1089.29], [412.66, -1086.61], [409.76, -1084.11], [406.86, -1082.94], [404.56, -1082.94], [392.97, -1089.09]];
const PALAZZO_LONG: Ring = [[393.34, -1050.82], [396.64, -1051.22], [398.94, -1051.03], [401.07, -1050.07], [403.4, -1047.56], [404.74, -1045.05], [388.1, -1014.3], [385.02, -1012.94], [382.53, -1013.53], [380.03, -1015.05], [378.1, -1017.37], [376.74, -1020.45]];
const PALAZZO_LAP: Ring = [[342.16, -981.98], [344.49, -982.94], [346.02, -982.94], [347.19, -981.98], [347.19, -979.87], [324.78, -938.71], [323.05, -937.56], [320.91, -937.56], [319.38, -940.23], [319.76, -942.55]];
const PALAZZO_SMALL: Ring = [[351.05, -1002.95], [353.95, -1002.55], [358.01, -1000.62], [359.75, -998.51], [357.61, -994.48], [355.68, -994.48], [351.82, -996.01], [349.52, -997.18], [348.54, -998.89]];
const PALAZZO_PALMS: readonly (readonly [number, number, number])[] = [
  [389, -1053.6, 9.4], [407.4, -1052.4, 9], [373.4, -1012.6, 9.4], [391.4, -1008.6, 9], [385, -1043.6, 9], [377.6, -1030.4, 9.2], [408.6, -1036.6, 9], [401.4, -1023.4, 9.2],
  [388.4, -1099.6, 9], [388, -1086, 9], [416.6, -1099.4, 9.2], [417.6, -1083.4, 9], [402.4, -1077.4, 9], [403, -1106.4, 9.2],
  [338, -987.4, 9], [351.6, -984.6, 9], [315.4, -934.6, 8.6], [329, -934.6, 8.6], [331.4, -969.6, 9], [323.4, -954.6, 9], [364, -1003.4, 9], [345, -1007, 9],
];
const PALAZZO_CONES: readonly Pt[] = [[405.6, -1055.6], [391.4, -1056.6], [376, -1011], [396.6, -1009.6], [317.4, -937.4], [326.6, -935]];
const byPalazzoPalm = (x: number, z: number): boolean => clear(PALAZZO_PALMS, 2.3)(x, z) && clear(PALAZZO_CONES, 1.5)(x, z);
const PALAZZO_BEDS: readonly At[] = [
  ...around(PALAZZO_LONG, 3.2, 1.3, byPalazzoPalm), ...around(PALAZZO_LONG, 5.6, 1.4, byPalazzoPalm),
  ...around(PALAZZO_NORTH, 3.2, 1.4, byPalazzoPalm), ...around(PALAZZO_LAP, 3, 1.4, (x, z) => byPalazzoPalm(x, z) && clear([[350, -951.6]], 13.4)(x, z)), ...around(PALAZZO_SMALL, 2.8, 1.5, byPalazzoPalm),
];
const PALAZZO: RoofDeck = {
  id: 'roof-pool-palazzo',
  name: 'Palazzo Pools',
  on: 'way/180584269',
  roof: 18.05,
  outline: [[372, -1127], [395, -1114.6], [402, -1124.6], [433.6, -1108], [434.6, -1031.6], [414.4, -997.4], [366.4, -965], [373.4, -953.6], [363, -937], [342, -928], [312.4, -928.4], [311, -951.4], [328.4, -987], [321.6, -1010], [340, -1010.6], [361, -1016], [361, -1062], [346, -1068], [346, -1100], [355, -1123]],
  water: [{ ids: ['way/543638213'], ring: PALAZZO_NORTH }, { ids: ['way/543638214'], ring: PALAZZO_LONG }, { ids: ['way/543638157'], ring: PALAZZO_LAP }, { ids: ['way/543638211'], ring: PALAZZO_SMALL }],
  look: {
    paving: 0xd8c0a0, band: [0.95, 1.35, 0x7d8a5a], coping: 0xc99a7c, water: 0x3fb9cb, tiles: [[0.8, 0.22, 0x2f6b4c], [1.5, 0.22, 0x2f6b4c]],
    beds: [0xd98a4a, 0xe3a160, 0xcf7a3c], parasol: [0xf0e7d4], cabana: [0xf4efe2], hedge: 0x587f3c, stone: 0xd6b894,
  },
  groves: [
    [[375, -1120], [394, -1109.6], [384.6, -1093.6], [380.6, -1080], [366, -1075], [349, -1082], [350, -1100], [358, -1118.6]],
    [[383, -1073], [398.6, -1070.4], [414, -1074], [430.4, -1078], [431.4, -1060], [416, -1059], [402, -1060.4], [384, -1062.4]],
    [[421, -1103], [431, -1098], [431, -1084], [424, -1084]],
    [[363.4, -1054], [380.6, -1055], [376, -1043], [366.4, -1027], [363.4, -1030]],
    [[420.6, -1050], [431.4, -1050], [431.4, -1032.6], [424.6, -1030.4]],
    [[366, -1010.6], [380, -1006], [404.6, -1001.4], [386, -981.6], [370, -972.4], [362.6, -970], [360.6, -987], [364, -996]],
    [[312.6, -950], [328, -983.4], [331.4, -978.6], [317.4, -951.6]], [[324, -1008.4], [340.4, -1008.6], [342.6, -993.4], [334, -989.6], [330, -988.6]],
  ],
  trees: [
    ...tall([[378, -1114], [386, -1110], [390, -1105.6], [372, -1106], [380.6, -1103.6], [365, -1113], [366, -1098.6], [374.6, -1095.4], [381, -1088.4], [355, -1100.6], [363, -1088], [371.6, -1083.4], [354.6, -1087]], 6.6),
    ...tall([[387, -1068], [393.6, -1064.4], [400.6, -1067], [407.4, -1070.4], [413.6, -1064.4], [420, -1070], [426.4, -1074], [427.4, -1064.4], [421, -1062.4]], 6.4),
    ...tall([[425, -1098.4], [428, -1092], [427.4, -1086.6]], 6), ...tall([[366.4, -1051.6], [373, -1051], [371, -1044], [366.4, -1039], [371.4, -1036.4], [366, -1031]], 6),
    ...tall([[425.4, -1047], [428.6, -1041], [426.6, -1035.4]], 6), ...tall([[371, -1005.6], [378, -1002], [385.6, -1003], [393.4, -1000.6], [391, -993.6], [384, -989.4], [376, -993], [369, -989], [376.4, -981], [366.4, -977]], 6.4),
    ...tall([[317.6, -955.6], [320.6, -962.4], [324, -969.4], [327.4, -976.6]], 5), ...tall([[329, -1003.6], [335.4, -1004], [335.6, -996.4], [330, -995]], 6),
  ],
  hedges: [
    [[399.6, -1007.6], [417.4, -1040], 1.1, 1.2], [[370.4, -1024.4], [383.4, -1048.6], 1.1, 1.2], [[384.6, -1078.4], [390, -1080.6], 1.1, 1.2],
    ...oval(412.6, -1016, 6, 6, 12).map((a, i, r): readonly [Pt, Pt, number, number] => [a, r[(i + 1) % r.length], 0.9, 1]).filter((_h, i) => i % 6 !== 4),
    [[335, -932.4], [345, -932.4], 1, 1.2],
  ],
  cones: PALAZZO_CONES,
  tubs: [[412.6, -1016], [424, -1027], [348.6, -989], [340.6, -990.4]],
  palms: PALAZZO_PALMS,
  palmPot: 'round',
  beds: PALAZZO_BEDS,
  parasols: shades(PALAZZO_BEDS, 7, 1.3),
  cabanas: [...row([411.4, -1108.4], [421.4, -1106], 2, 0.4), ...row([368, -1062.6], [377.6, -1062.4], 2, 0)],
  urns: [[392, -1052.6], [406, -1047.6], [375.6, -1017], [389.6, -1012.4]],
  houses: [{ ring: [[327, -1056], [343.6, -1062.6], [358.6, -1052], [358.6, -1018], [340, -1012.6], [324, -1016]], h: 4, wall: 0xdcc9ac, roof: 0xe6e2da, kind: 'flat' }],
  rounds: [{ x: 350, z: -951.6, r: 9.4, h: 3, color: 0x8f9a9e, kind: 'dome' }],
  edge: 'wall',
};

// ---------------------------------------------------------------- the Venetian

const VENETIAN_WEST: Ring = [[262.43, -858.26], [279.46, -857.74], [279.46, -855.06], [282.17, -854.97], [281.81, -836.76], [278.74, -836.84], [278.48, -823.42], [261.81, -823.68], [262.29, -837.02], [259.34, -837.08], [259.89, -855.53], [262.36, -855.46]];
const VENETIAN_EAST: Ring = [[319.63, -821.8], [331.52, -821.45], [331.43, -819.1], [334.26, -819.01], [333.74, -800.52], [330.82, -800.57], [330.72, -797.7], [318.9, -797.95], [318.95, -800.93], [316.54, -801], [317.06, -819.49], [319.49, -819.42]];
const VENETIAN_SMALL: Ring = [[272.95, -804.06], [272.51, -790.39], [265.94, -790.6], [266.39, -804.27]];
const VENETIAN_PALMS: readonly (readonly [number, number, number])[] = [
  [257.4, -860.4, 9], [284, -860, 9.4], [256.8, -833, 9], [284.6, -832.4, 9], [257, -818.6, 9.4], [283, -818.8, 9], [314.6, -824.4, 9.2], [336.8, -823.6, 9], [313.6, -795.6, 9], [336, -795.6, 9.4],
  [261.6, -808.6, 9], [277.6, -808.4, 9], [261.4, -786.4, 9], [277.4, -786.4, 9.2],
];
const byVenetianPalm = clear(VENETIAN_PALMS, 2.3);
const VENETIAN_BEDS: readonly At[] = [
  ...around(VENETIAN_WEST, 3, 1.5, byVenetianPalm), ...around(VENETIAN_WEST, 5.8, 1.5, (x, z) => byVenetianPalm(x, z) && z < -838),
  ...around(VENETIAN_EAST, 3, 1.5, byVenetianPalm), ...around(VENETIAN_EAST, 5.8, 1.5, (x, z) => byVenetianPalm(x, z) && x > 322 && z > -820), ...around(VENETIAN_SMALL, 2.8, 1.5, byVenetianPalm),
  ...row([340, -778], [327, -767.4], 9, NORTH + 0.6), ...row([250.4, -806], [250.4, -788.6], 9, EAST), ...row([254, -806], [254, -788.6], 9, WEST),
  ...row([290.4, -776], [310.4, -776], 10, NORTH),
];
const TILES = 0xa65a42;
const VENETIAN: RoofDeck = {
  id: 'roof-pool-venetian',
  name: 'Venetian Pools',
  on: 'relation/7770314',
  roof: 13.05,
  outline: [[230, -888], [304, -888], [304, -837], [340, -837], [356, -834], [358, -785], [331, -759], [321, -755.6], [240, -757], [230, -768]],
  water: [{ ids: ['way/115774708'], ring: VENETIAN_WEST }, { ids: ['way/115774709'], ring: VENETIAN_EAST }, { ids: ['way/180831027'], ring: VENETIAN_SMALL }],
  look: {
    paving: 0xd6c5a8, band: [1, 1.5, 0x9c8a72], coping: 0xf2ece0, water: 0x4cc6cc, tiles: [[0.9, 0.25, 0x3f7f6c]],
    beds: [0xf6f4ee, 0xe9dcc2], parasol: [0xf6f4ee, 0x9db9cc], cabana: [0xf1ead9], hedge: 0x587f3c, stone: 0xe0d4bf,
  },
  groves: [[[232, -848], [238, -848], [238, -800], [232, -800]], [[232, -797], [238, -797], [242, -782], [232, -782]], [[288.6, -864], [302.4, -864], [302.4, -838], [292.4, -838], [292.4, -846], [288.6, -850]], [[340, -781], [354.6, -787], [355.6, -800], [349, -800]]],
  trees: [
    ...tall(line([235, -845], [235, -803], 9), 5.6), ...tall([[235, -793], [235, -787]], 5.4), ...tall([[296, -861], [300, -855], [294.4, -853.6], [299, -848], [296, -842]], 5.8), ...tall([[347, -786.6], [352, -790], [352.6, -796.4]], 5.6),
    ...tall([[339.6, -833.4], [346, -833.4], [352.6, -830], [353.4, -820], [353.4, -810]], 5.6), ...tall([[292, -769], [298, -762], [305, -768], [312, -762], [321, -761]], 5.8),
  ],
  lines: [[[243, -862.6], [288, -862.6], 0.4], [[243, -816.4], [286, -816.4], 0.4], [[243, -784], [286, -784], 0.4], [[243, -862.6], [243, -784], 0.4], [[325.4, -833], [325.4, -825], 0.4], [[309, -793], [343, -793], 0.4]],
  hedges: [
    [[288, -834], [288, -800], 1.3, 2.2], [[309.4, -823], [309.4, -800], 1.3, 2.2], [[291.6, -830], [306, -830], 1.2, 1.4], [[291.6, -798], [306, -798], 1.2, 1.4], [[343.6, -826], [343.6, -797], 1.2, 1.4],
    ...boxed(293.6, -826, 304, -802.4, 0.8, 0.8, 2.4), [[242, -780.6], [288, -780.6], 1.2, 1.4], [[248, -865], [259, -865], 1.1, 1.2],
  ],
  cones: [[295.4, -823.8], [302.2, -823.8], [295.4, -804.6], [302.2, -804.6]],
  tubs: [...line([245.6, -858], [245.6, -822], 6), ...line([347.6, -824], [347.6, -800], 4), [247, -812], [285, -796], [285, -788]],
  palms: VENETIAN_PALMS,
  palmPot: 'square',
  beds: VENETIAN_BEDS,
  parasols: shades(VENETIAN_BEDS, 5, 1.4),
  cabanas: [...row([250.4, -851], [250.4, -829], 5, EAST), ...row([294.6, -790], [306, -790], 3, 0), ...row([298.8, -819.6], [298.8, -808.8], 3, EAST), ...row([314, -775], [322, -770.4], 2, NORTH + 0.5)],
  arches: [[288, -836, 0], [298.8, -799.4, 0], [298.8, -828.6, 0]],
  houses: [
    { ring: [[261, -886], [293, -886], [293, -868.4], [261, -868.4]], h: 3.4, wall: 0xe6d6ba, roof: TILES, kind: 'hip' },
    { ring: [[232.4, -884], [250.6, -884], [250.6, -861.6], [232.4, -861.6]], h: 3.4, wall: 0xe0c7a0, roof: 0xb0784e, kind: 'hip' },
    { ring: [[249, -777.6], [286, -777.6], [286, -762], [249, -762]], h: 3.6, wall: 0xe0c7a0, roof: 0xb0784e, kind: 'hip' },
    { ring: [[306.6, -886], [368, -884], [368, -839], [306.6, -839]], h: 4, wall: 0xe2d6c0, roof: 0xe8e5df, kind: 'flat' },
    { ring: [[302, -834.6], [336, -834.6], [336, -827.6], [302, -827.6]], h: 3.2, wall: 0xf0e8d6, roof: 0xe4dac4, kind: 'flat', bays: true },
  ],
  edge: 'wall',
};

/** The small pool in the court of the Venezia tower. */
const VENEZIA_POOL: Ring = [[290.73, -652.43], [290.81, -642.3], [288.33, -642.28], [288.36, -638.21], [283.34, -638.17], [283.32, -641.6], [280.97, -641.58], [280.89, -652.35]];
const VENEZIA_PALMS: readonly (readonly [number, number, number])[] = [[276.4, -657.4, 8.4], [295.4, -657.4, 8.4], [276.4, -633.6, 8.4], [295.4, -633.6, 8.4]];
const byVeneziaPalm = clear(VENEZIA_PALMS, 2.3);
const VENEZIA_BEDS: readonly At[] = [...around(VENEZIA_POOL, 3, 1.5, byVeneziaPalm), ...around(VENEZIA_POOL, 5.8, 1.5, (x, z) => byVeneziaPalm(x, z) && (z < -650 || z > -634.5))];
const VENEZIA: RoofDeck = {
  id: 'roof-pool-venezia',
  name: 'Venezia Garden Pool',
  on: 'relation/7770314',
  roof: 13.05,
  outline: [[252.4, -672], [321.4, -671], [321.4, -625.6], [252, -626.6]],
  water: [{ ids: ['way/543638221'], ring: VENEZIA_POOL }],
  look: {
    paving: 0xd6c5a8, band: [1, 1.4, 0xa87c5c], coping: 0xf2ece0, water: 0x4cc6cc,
    beds: [0xf6f4ee, 0xe9dcc2], parasol: [0xf6f4ee, 0xc9b184], cabana: [0xf1ead9], hedge: 0x5c8640, stone: 0xe0d4bf,
  },
  lawns: [rect(256.4, -667, 270, -650), rect(256.4, -646, 270, -631), rect(302.6, -667, 317, -650), rect(302.6, -646, 317, -631)],
  lines: [[[254.6, -648], [276, -648], 0.4], [[295.4, -648], [319, -648], 0.4], [[285.8, -670], [285.8, -657], 0.4]],
  hedges: [...boxed(255.8, -667.6, 270.6, -649.4, 0.8, 0.9, 2), ...boxed(255.8, -646.6, 270.6, -630.4, 0.8, 0.9, 2), ...boxed(302, -667.6, 317.6, -649.4, 0.8, 0.9, 2), ...boxed(302, -646.6, 317.6, -630.4, 0.8, 0.9, 2)],
  trees: tall([[259.6, -663.6], [266.6, -663.6], [259.6, -634.4], [266.6, -634.4], [305.6, -663.6], [313.6, -663.6], [305.6, -634.4], [313.6, -634.4], [313.6, -641.6], [306, -641.8]], 5.6),
  cones: [[258, -652], [268.4, -652], [258, -644], [268.4, -644], [304.4, -652], [315, -652], [304.4, -644], [315, -644]],
  tubs: [...line([275, -667.4], [297, -667.4], 4), ...line([275, -629.6], [297, -629.6], 4)],
  palms: VENEZIA_PALMS,
  palmPot: 'square',
  beds: VENEZIA_BEDS,
  parasols: shades(VENEZIA_BEDS, 5, 1.4).filter(([x, z]) => Math.abs(z + 638) > 1),
  edge: 'hedge',
};

// ---------------------------------------------------------------- Harrah's

const HARRAHS_POOL: Ring = [[168.93, -469.63], [168.79, -458.93], [143.56, -459.28], [143.71, -469.98]];
/** The round one west of it is on every photograph and not yet on the map. */
const HARRAHS_ROUND: Ring = oval(106.4, -466.4, 6.6, 5.6, 14);
const HARRAHS_PALMS: readonly (readonly [number, number, number])[] = [...line([108, -453.6], [134.6, -453.6], 5).map(([x, z], i): [number, number, number] => [x, z, 6 + (i % 2) * 0.8]), [139.6, -457, 7], [173.4, -472, 7], [173.4, -455.8, 7], [199, -471, 7], [199, -458.4, 7]];
const byHarrahsPalm = clear(HARRAHS_PALMS, 2.2);
const HARRAHS_BEDS: readonly At[] = [
  ...around(HARRAHS_POOL, 2.8, 1.4, byHarrahsPalm), ...around(HARRAHS_ROUND, 2.6, 1.5, (x, z) => z > -470 && x > 98.6),
  ...row([177, -470], [177, -458], 8, WEST), ...row([184, -470], [184, -457.6], 8, WEST), ...row([192, -470], [192, -457.6], 8, WEST),
];
const HARRAHS: RoofDeck = {
  id: 'roof-pool-harrahs',
  name: "Harrah's Pool",
  on: 'way/128622185',
  roof: 13.05,
  outline: [[96.6, -477], [204, -476.6], [211.4, -470.4], [218, -462.4], [206, -453], [139.6, -454], [139.4, -442.8], [103, -443.4], [96.6, -449]],
  water: [{ ids: ['way/115772754'], ring: HARRAHS_POOL }, { ids: [], ring: HARRAHS_ROUND }],
  look: {
    paving: 0xd9c7a4, band: [0.75, 1.7, 0xa9583e], coping: 0xefe6d2, water: 0x55bcd2,
    beds: [0x6a4a9c, 0xf4f1ea, 0xe0b040], parasol: [0xf4f1ea, 0x6a4a9c], cabana: [0xf2ead8, 0x6a4a9c], hedge: 0x5c8640, stone: 0xb9745a,
  },
  groves: [[[98, -455.6], [104, -455.6], [104, -445], [98, -449.4]], rect(140.6, -475.8, 172, -474)],
  trees: tall([[101, -452.4], [101.4, -448.4]], 4.6),
  hedges: [[[98.4, -475.6], [114, -475.6], 1, 1.4], [[146, -455.4], [203, -455], 0.9, 1.1], [[173, -474.8], [203, -474.8], 0.9, 1.1]],
  palms: HARRAHS_PALMS,
  palmPot: 'square',
  tubs: [[208, -466], [208, -460], [187.8, -472], [180, -472]],
  beds: HARRAHS_BEDS,
  parasols: [...shades(HARRAHS_BEDS, 4, 1.4), ...line([111, -448.6], [131, -448.6], 5)],
  houses: [{ ring: [[116.4, -475.6], [135.6, -475.6], [135.6, -461.6], [129, -461.6], [129, -467], [116.4, -467]], h: 3.4, wall: 0xdcc8a2, roof: 0xcfc3aa, kind: 'flat', bays: true }],
  edge: 'wall',
};

// ---------------------------------------------------------------- the Bellagio

// The real garden lies on the ground in a court of the casino; the game roofs that court over, so its pools lie on the roof.
const BELLAGIO_EAST: Ring = [[-390.79, 280.69], [-403.18, 280.69], [-403.18, 282.26], [-409.58, 282.27], [-409.7, 280.68], [-422.78, 280.67], [-422.76, 264.45], [-410.49, 264.45], [-410.49, 262.92], [-402.93, 262.93], [-402.93, 264.51], [-390.78, 264.53]];
const BELLAGIO_LONG: Ring = [[-456.53, 296.09], [-456.44, 294.29], [-447.1, 294.14], [-447, 296.1], [-445.16, 296.1], [-445.21, 346.11], [-447.18, 346.11], [-447.09, 348.36], [-456.38, 348.46], [-456.42, 346.1], [-458.37, 346.1], [-458.32, 296.09]];
const BELLAGIO_SPA: Ring = [[-446.27, 245.23], [-446.35, 249.86], [-450.42, 249.81], [-450.35, 245.16]];
const BELLAGIO_WALK = [...line([-438, 259], [-438, 343], 11), ...line([-430.4, 263], [-430.4, 341], 10)];
const BELLAGIO_PALMS: [number, number, number][] = [[-425.8, 260], [-425.8, 285], [-387.4, 260], [-387.4, 285], [-442.4, 291.4], [-461, 291.4]].map(([x, z], i) => [x, z, 6.4 + (i % 3) * 0.5]);
const BELLAGIO_BEDS: At[] = [
  ...around(BELLAGIO_EAST, 2.6, 1.15, clear(BELLAGIO_PALMS, 2.2)), ...around(BELLAGIO_LONG, 2.4, 1.2, (x, z) => x < -441.8 && z < 349 && clear(BELLAGIO_PALMS, 2.2)(x, z)),
  ...row([-411.4, 298.4], [-411.4, 307.6], 7, -EAST), ...row([-412.4, 333], [-412.4, 343], 7, -EAST),
];
const BELLAGIO: RoofDeck = {
  id: 'roof-pool-bellagio',
  name: 'Bellagio Pools',
  on: 'relation/1599958',
  roof: 11,
  outline: [[-482, 215.4], [-364, 215.4], [-362.6, 262], [-374.4, 298], [-378, 352], [-482, 352]],
  water: [{ ids: ['way/114717155'], ring: BELLAGIO_EAST }, { ids: ['way/114717159'], ring: BELLAGIO_LONG }, { ids: ['way/699002633'], ring: BELLAGIO_SPA }, { ids: [], ring: rect(-421.4, 299.4, -414.4, 306.4) }, { ids: [], ring: rect(-423, 334, -415.4, 342) }],
  look: {
    paving: 0xd8c8a8, band: [1, 1.5, 0xb08a64], coping: 0xf0e7d4, water: 0x52bccb,
    beds: [0xf4f1ea, 0xe6d8b6], parasol: [0xf3e9d0], cabana: [0xf3e9d0, 0xd8bf94], hedge: 0x557f3a, stone: 0xcbb994,
  },
  groves: [
    rect(-440.4, 256, -435.8, 346), rect(-432.6, 256, -428.4, 346), rect(-480.4, 233, -453.6, 251), rect(-480.4, 257, -472.6, 289), rect(-480.4, 302, -464.6, 350),
    rect(-446, 217, -429, 228), rect(-414, 217, -393, 224.6), rect(-376.4, 217.4, -366, 236), rect(-425, 234, -407, 240.6),
    rect(-471, 280.6, -462.6, 290), rect(-398, 306, -389.4, 330), rect(-396.4, 238.6, -372, 244.6),
  ],
  trees: tall([
    ...BELLAGIO_WALK, [-476, 237], [-469, 241], [-476, 246], [-462, 236.6], [-458, 246], [-476, 263], [-476.6, 273], [-476, 284], [-476, 307], [-470, 313], [-475.6, 321], [-469, 328], [-476, 335], [-470, 343],
    [-441, 222], [-433.6, 222.4], [-409, 220.4], [-398, 220.6], [-371, 222], [-371, 231.6], [-420, 237.4], [-412, 237.4],
    [-467, 285.4], [-394, 310], [-393.4, 317.4], [-394, 325], [-392, 241.6], [-384, 241.6], [-376.4, 241.6],
  ], 4.6, 1.4),
  lawns: [rect(-383, 262, -374.6, 284), rect(-425, 218, -417, 229)],
  hedges: [
    [[-415, 252.6], [-383, 252.6], 1.5, 1.6], [[-415, 290], [-383, 290], 1.5, 1.6], ...boxed(-383, 262, -374.6, 284, 0.7, 0.8, 2.4), ...boxed(-425, 218, -417, 229, 0.7, 0.8, 2.4),
    ...boxed(-411, 312, -399, 326, 0.7, 0.8, 3), [[-425, 312], [-425, 330], 0.9, 1.1],
  ],
  cones: [[-381, 264.4], [-376.6, 264.4], [-381, 281.6], [-376.6, 281.6], [-409, 314], [-401, 314], [-409, 324], [-401, 324]],
  tubs: [...line([-413, 256], [-385, 256], 5), ...line([-413, 294], [-385, 294], 5), ...line([-384, 304], [-384, 344], 5)],
  palms: BELLAGIO_PALMS,
  palmPot: 'square',
  beds: BELLAGIO_BEDS,
  parasols: shades(BELLAGIO_BEDS, 5, 1.4).filter(([, z]) => z < 348),
  cabanas: [...row([-411, 248.4], [-387, 248.4], 5, 0), ...row([-405, 299.6], [-393, 299.6], 3, NORTH), [-460.6, 254.6, 0]],
  houses: [
    { ring: rect(-404, 227, -394, 237), h: 3.4, wall: 0xdcc8a2, roof: 0xb0784e, kind: 'hip', bays: true }, { ring: rect(-404.4, 333, -390.4, 346), h: 3.6, wall: 0xdcc8a2, roof: 0xa65a42, kind: 'hip', bays: true },
    { ring: rect(-470, 265.4, -456, 277.4), h: 3.4, wall: 0xe4d6b8, roof: 0xe9dfca, kind: 'hip', bays: true }, { ring: rect(-444, 236, -429, 243.4), h: 3.2, wall: 0xe4d6b8, roof: 0xe9dfca, kind: 'hip', bays: true },
  ],
  edge: 'wall',
};

// ---------------------------------------------------------------- the Plaza, downtown

/** The Plaza stands askew: metres east along its towers and south along Main Street, from the corner of its south tower over the street. */
const PLAZA_TURN = -0.4785;
const plaza = (e: number, s: number): Pt => [2303.7 + e * Math.cos(PLAZA_TURN) + s * Math.sin(PLAZA_TURN), -6207.3 - e * Math.sin(PLAZA_TURN) + s * Math.cos(PLAZA_TURN)];
const plazaRect = (e0: number, s0: number, e1: number, s1: number): Ring => [plaza(e0, s0), plaza(e1, s0), plaza(e1, s1), plaza(e0, s1)];
const plazaRow = (a: Pt, b: Pt, n: number, yaw: number): At[] => row(plaza(...a), plaza(...b), n, yaw + PLAZA_TURN);
const PLAZA_POOL: Ring = plazaRect(-13.9, -60, -5.3, -42);
const PLAZA_SPA: Ring = Array.from({ length: 12 }, (_v, i) => plaza(-6.4 + Math.cos((i / 12) * Math.PI * 2) * 1.8, -36.6 + Math.sin((i / 12) * Math.PI * 2) * 1.8));
const PLAZA_SPOTS = ([[-17, -39.4], [-11.6, -37.4], [-17.6, -34], [-5, -30], [-11.4, -31.4], [-17.4, -64.4], [-4.6, -64], [-11.4, -73]] as const).map(([e, s], i): [number, number, number] => [...plaza(e, s), 1.6 + (i % 3) * 0.25]);
const PLAZA_PARASOLS: Pt[] = [[-17.4, -28.4], [-13, -28.4], [-17.4, -24], [-13, -24], [-3.6, -61.8], [-3.6, -40]].map(([e, s]) => plaza(e, s));
const PLAZA_BEDS: readonly At[] = [
  ...plazaRow([-15.9, -59.6], [-15.9, -42.4], 11, EAST), ...plazaRow([-3.3, -58.8], [-3.3, -43], 11, WEST),
  ...plazaRow([-13.6, -62.2], [-5.6, -62.2], 6, 0), ...plazaRow([-15.8, -68], [-5.2, -68], 8, 0), ...plazaRow([-15.8, -71], [-5.2, -71], 8, 0), ...plazaRow([-15.8, -76.4], [-5.2, -76.4], 8, NORTH),
];
const PLAZA_COURTS = { e0: -62, e1: -21, s0: -77.4, s1: -20.4 };
const PLAZA: RoofDeck = {
  id: 'roof-pool-plaza',
  name: 'The Pool at the Plaza',
  on: 'way/33967431',
  roof: 17,
  outline: plazaRect(-63.4, -79, -1, -1.4),
  water: [{ ids: [], ring: PLAZA_POOL }, { ids: [], ring: PLAZA_SPA }],
  look: {
    paving: 0xcfc3b2, band: [0.75, 1.15, 0x3fa7a6], coping: 0xf1ece2, water: 0x3fb4d6,
    beds: [0xbfd63a, 0xdedbd3, 0xdedbd3, 0xdedbd3], parasol: [0xbfd63a], cabana: [0x35b3ad], hedge: 0x5c8640, stone: 0xc9a487,
  },
  courts: {
    ground: plazaRect(PLAZA_COURTS.e0, PLAZA_COURTS.s0, PLAZA_COURTS.e1, PLAZA_COURTS.s1),
    color: 0x2f66a8,
    play: 0x23385f,
    at: [0, 1, 2].flatMap((i) => [0, 1, 2, 3].map((k): At => [...plaza(-56.9 + k * 10.27, -67.9 + i * 19), PLAZA_TURN])),
    fence: [
      [plaza(PLAZA_COURTS.e0, PLAZA_COURTS.s0), plaza(PLAZA_COURTS.e1, PLAZA_COURTS.s0)], [plaza(PLAZA_COURTS.e1, PLAZA_COURTS.s0), plaza(PLAZA_COURTS.e1, PLAZA_COURTS.s1)],
      [plaza(PLAZA_COURTS.e1, PLAZA_COURTS.s1), plaza(PLAZA_COURTS.e0, PLAZA_COURTS.s1)], [plaza(PLAZA_COURTS.e0, PLAZA_COURTS.s1), plaza(PLAZA_COURTS.e0, PLAZA_COURTS.s0)],
      [plaza(-41.5, PLAZA_COURTS.s0), plaza(-41.5, PLAZA_COURTS.s1)],
    ],
    masts: [-77.4, -58.4, -39.4, -20.4].flatMap((s) => [plaza(-21, s), plaza(-41.5, s), plaza(-62, s)]),
  },
  sails: [[plazaRect(-18.4, -78, -11.5, -65.6), 4.1], [plazaRect(-11, -78, -4, -65.6), 4.1]],
  spots: PLAZA_SPOTS,
  truck: [...plaza(-9.6, -17.4), Math.PI + PLAZA_TURN],
  tubs: [[-19, -37], [-3, -34], [-19, -20.6], [-3, -20.4], [-19, -62.6]].map(([e, s]) => plaza(e, s)),
  beds: PLAZA_BEDS,
  parasols: PLAZA_PARASOLS,
  houses: [
    // the cabanas of slatted wood under flat turquoise roofs, between the water and the courts
    ...[-57.4, -51, -44.6].map((s): House => ({ ring: plazaRect(-20.2, s - 2.5, -17, s + 2.5), h: 2.9, wall: 0x8d5a36, roof: 0x35b3ad, rim: 0x35b3ad, kind: 'flat', bays: true })),
    { ring: plazaRect(-8.4, -28.6, -2.4, -22.6), h: 3.2, wall: 0xd0622e, roof: 0x35b3ad, rim: 0x35b3ad, kind: 'flat', bays: true },
    { ring: plazaRect(-19.6, -12.4, -8, -5), h: 3.4, wall: 0xe2d4bd, roof: 0x9c2f34, rim: 0x9c2f34, kind: 'flat', bays: true },
  ],
  edge: 'wall',
};

export const ROOF_DECKS: readonly RoofDeck[] = [PARIS, ENCORE_BEACH, ENCORE, PALAZZO, VENETIAN, VENEZIA, HARRAHS, BELLAGIO, PLAZA];
