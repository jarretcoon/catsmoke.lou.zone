// The skin of Allegiant Stadium: where its white lines run round the shell, and what is between them (black glass, silver slats, the screen on the freeway
// side, dark panels). Read off six photographs whose cameras were worked out from the map's own marks, as heights over the plaza by the way they look.
//
// Angles here are degrees clockwise from the building's own long axis (the glass doors, stadiumFacts.ts). Pure data and arithmetic: the tests read it.
import { DEG, HALLS, LANAI, RIM, bearing, leanIn, shellR, wallR } from '../realMap/stadiumFacts.ts';

type Knot = readonly [deg: number, y: number];

/** A smooth line through its knots that never swings past one (Fritsch and Carlson). Outside its knots: undefined. */
export interface Line {
  readonly from: number;
  readonly to: number;
  at(deg: number): number;
}
function line(knots: readonly Knot[]): Line {
  const n = knots.length;
  const d = knots.slice(1).map(([x, y], i) => (y - knots[i][1]) / (x - knots[i][0]));
  const m = knots.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return {
    from: knots[0][0],
    to: knots[n - 1][0],
    at(x) {
      let i = 0;
      while (i < n - 2 && x > knots[i + 1][0]) i++;
      const [[a, ya], [b, yb]] = [knots[i], knots[i + 1]];
      const h = b - a;
      const u = Math.min(1, Math.max(0, (x - a) / h));
      return ya * (1 + 2 * u) * (1 - u) ** 2 + m[i] * h * u * (1 - u) ** 2 + yb * u * u * (3 - 2 * u) + m[i + 1] * h * u * u * (u - 1);
    },
  };
}
/** The knots were read from the mapped axis, 2.7 degrees east of the building's own. */
const read = (...k: Knot[]): Line => line(k.map(([d, y]) => [d + 2.7, y]));

/** The upper line: from its end in the south-west over the west crest, down round the west slats, over the glass doors, down in the north-east, over the name on the freeway side, down in the south-east, up to its point in the south. */
export const UPPER = read(
  [-117, 45], [-110, 47], [-99, 48], [-94, 45], [-90, 37], [-85, 25], [-81, 17.5], [-77, 14.6], [-62, 14.9], [-58, 18], [-52, 28], [-47, 37], [-40, 41], [-30, 42.4], [14, 42.4], [20, 39.5],
  [25, 33], [30, 25.5], [33.5, 19.8], [37, 18.8], [41.7, 20], [46, 25.5], [54, 33], [60.8, 37.5], [68, 42.5], [73, 45], [84, 45.6], [103, 45.6], [107, 43.4], [113, 39], [118, 35], [122, 31],
  [127, 25], [131, 20.6], [135, 19.6], [139, 20], [144, 26], [149, 33], [154, 39.5], [158, 41.7], [174, 42],
);
/** The lower line, all the way round. */
export const LOWER = read(
  [-60, 7.5], [-47, 7.5], [-42, 10], [-37, 13], [-32, 14], [14, 14], [17, 12.8], [20, 9.2], [23, 6.8], [26, 6.4], [30, 9], [35, 13], [42, 15.4], [48, 17], [55, 18], [60, 15.5], [65, 12.8], [70, 12],
  [108, 12], [112, 13], [116, 15], [122, 17.6], [130, 18], [140, 17.5], [155, 16.5], [170, 15], [190, 13], [210, 11], [230, 9], [250, 8], [300, 7.5],
);
/** The line between: it leaves the lower one in the east, runs over the screen, comes down to it, rises again in the south and ends in the west valley. */
export const MIDDLE = read(
  [48, 17], [55, 23], [64, 28.5], [72, 33.5], [78, 36], [100, 36], [108, 34], [114, 30], [120, 21.5], [126, 18], [155, 16.8], [165, 17.4], [170, 20.5], [175, 26], [180, 35.5], [186, 41.6], [200, 44], [246, 44.5],
  [252, 41], [257, 31.5], [260, 19], [265, 14.6], [287, 14.6],
);
/** An angle put where a line has it. */
export const on = (l: Line, deg: number): number => {
  let d = deg;
  while (d < l.from) d += 360;
  while (d > l.to + 1e-9) d -= 360;
  return d;
};
export const covers = (l: Line, deg: number): boolean => {
  const d = on(l, deg);
  return d >= l.from - 1e-9 && d <= l.to + 1e-9;
};
export const lower = (deg: number): number => LOWER.at(on(LOWER, deg));

/** The heads of the two fields of slats. */
const WEST_SLATS = read([-97.5, 45.6], [-93, 48.2], [-73, 48.8], [-60, 48.4], [-50, 47.6], [-41, 45], [-36.5, 42.9]);
const EAST_SLATS = read([13, 43.6], [20, 43.9], [38, 44.6], [42, 41.5], [45, 36.5], [47.6, 28.6]);
/** The foot of the glass in the south-south-east: it ends in a slant. */
const SLANT = read([136, 19], [166, 20.5], [170, 25.5], [177, 41]);

/** Its foot in the north-east valley, before the line between begins. */
const VALLEY = read([36.5, 17.95], [42, 17.4], [48.1, 17.95]);

export type Skin = 'glass' | 'slats' | 'screen' | 'street';
/** One field of the shell: which part of the round it is in, its foot and its head. Where they meet, it ends. */
export interface Field {
  readonly skin: Skin;
  readonly name: string;
  readonly from: number;
  readonly to: number;
  lo(deg: number): number;
  hi(deg: number): number;
}
const field = (skin: Skin, name: string, from: number, to: number, lo: (d: number) => number, hi: (d: number) => number): Field => ({
  skin, name, from: from + 2.7, to: to + 2.7,
  lo,
  hi: (d) => Math.max(lo(d), hi(d)),
});
const up = (d: number): number => UPPER.at(on(UPPER, d));
const mid = (d: number): number => MIDDLE.at(on(MIDDLE, d));
export const FIELDS: readonly Field[] = [
  field('street', 'street', -180, 180, () => 0.7, (d) => lower(d) - 1.3),
  field('glass', 'north glass', -59, 34.4, () => 18, (d) => up(d) - 0.9),
  field('slats', 'west slats', -97.5, -36.5, (d) => up(d) + 1.6, (d) => WEST_SLATS.at(d)),
  field('slats', 'east slats', 13, 47.6, (d) => up(d) + 1.6, (d) => EAST_SLATS.at(d)),
  field('glass', 'under the name', 36.5, 132, (d) => (covers(MIDDLE, d) ? mid(d) + 0.9 : VALLEY.at(d)), (d) => up(d) - 0.9),
  field('screen', 'screen', 53, 121, (d) => lower(d) + 2.6, (d) => mid(d) - 1.6),
  field('glass', 'south-east glass', 136, 177, (d) => SLANT.at(on(SLANT, d)), (d) => (covers(UPPER, d) ? up(d) : 42) - 0.9),
  field('glass', 'south glass', 166, 268, (d) => lower(d) + 3 + 3.2 * Math.max(0, (on(MIDDLE, d) - 262) / 9), (d) => mid(d) - 0.9),
  field('glass', 'south-west glass', 243, 283, (d) => mid(d) + 0.9, (d) => up(d) - 0.9),
];
/** The fields at an angle, from the ground up, with their feet and heads there. */
export function fieldsAt(deg: number): Array<{ f: Field; lo: number; hi: number }> {
  const out: Array<{ f: Field; lo: number; hi: number }> = [];
  for (const f of FIELDS) {
    let d = deg;
    while (d < f.from - 1e-9) d += 360;
    while (d > f.to + 1e-9) d -= 360;
    if (d < f.from - 1e-9) continue;
    const [lo, hi] = [f.lo(d), f.hi(d)];
    if (hi - lo > 0.02) out.push({ f, lo, hi });
  }
  return out.sort((p, q) => p.lo - q.lo);
}

// ---- along the wall -------------------------------------------------------------------------------------------------------------

const STEP = 0.5;
/** Metres along the rim from the north, by half degrees. */
const ALONG = ((): Float64Array => {
  const a = new Float64Array(360 / STEP + 1);
  for (let i = 1; i < a.length; i++) {
    const [p, q] = [(i - 1) * STEP * DEG, i * STEP * DEG];
    a[i] = a[i - 1] + Math.hypot(shellR(q) * Math.sin(q) - shellR(p) * Math.sin(p), shellR(q) * Math.cos(q) - shellR(p) * Math.cos(p));
  }
  return a;
})();
export const ROUND_M = ALONG[ALONG.length - 1];
/** How far along the rim an angle is (metres, on past a full round), and back. */
export function along(deg: number): number {
  const rounds = Math.floor(deg / 360);
  const u = (deg - rounds * 360) / STEP;
  const i = Math.min(ALONG.length - 2, Math.floor(u));
  return rounds * ROUND_M + ALONG[i] + (ALONG[i + 1] - ALONG[i]) * (u - i);
}
export function degAt(m: number): number {
  const rounds = Math.floor(m / ROUND_M);
  const u = m - rounds * ROUND_M;
  let [a, b] = [0, ALONG.length - 1];
  while (b - a > 1) {
    const c = (a + b) >> 1;
    if (ALONG[c] <= u) a = c;
    else b = c;
  }
  return rounds * 360 + (a + (u - ALONG[a]) / (ALONG[b] - ALONG[a])) * STEP;
}

/** A spot on the shell, `out` metres off it, and which way the shell looks there. */
export function skinAt(deg: number, y: number, out = 0): { p: readonly [number, number, number]; n: readonly [number, number, number] } {
  const t = deg * DEG;
  const r = wallR(t, y);
  const e = 0.004;
  const turn = (wallR(t + e, y) - wallR(t - e, y)) / (2 * e);
  const lean = (leanIn(Math.min(RIM, y + 0.1)) - leanIn(Math.max(0, y - 0.1))) / (Math.min(RIM, y + 0.1) - Math.max(0, y - 0.1));
  // the wall as r(t) - in(y): out along the radius, back along the turn, and down as far as it leans out
  const [s, c] = [Math.sin(t), Math.cos(t)];
  const [nx, nz] = [s - (turn / r) * c, -c - (turn / r) * s];
  const l = Math.hypot(nx, lean, nz);
  const n = [nx / l, lean / l, nz / l] as const;
  return { p: [s * r + n[0] * out, y + n[1] * out, -c * r + n[2] * out], n };
}

/** Where the ways in are cut out of the wall: the angles of their two sides at the doors' foot, and their heads. */
export const GATES = HALLS.map((h) => {
  const half = Math.asin((h.half + 0.35) / wallR(h.t, h.y)) / DEG;
  return { id: h.id, from: h.t / DEG - half, to: h.t / DEG + half, y0: h.y, y1: h.y + 3.4 };
});
export const GLASS_DOORS = { from: -LANAI.half / DEG, to: LANAI.half / DEG, y0: LANAI.y0, y1: LANAI.y1 } as const;
export { bearing };
