// What is solid inside Allegiant Stadium, and who sits where: the field, three tiers of steps with their aisles, the ways through the first tier out to the
// concourse, the walk behind the second, the club with the torch, the halls and the stairs. Pure: Lou's footing, the drawing (src/world/stadium) and the
// tests all read the same numbers, so what is drawn is what he stands on.
//
// Places are said in the stadium's own frame (stadiumFacts.ts): a bearing `t` and `s`, metres back from the wall round the field.
import {
  BACK, CLUB, CONCOURSE, DEG, FIELD, HALLS, HALL_H, LANAI, LEVEL, bearing, coreR, depthAt, hallBack, hallFront, inHall, outOf, radiusAt, toLocal, wallR,
} from './stadiumFacts.ts';
import type { Hall } from './stadiumFacts.ts';

export type Span = readonly [lo: number, hi: number, wall: boolean];

// ---- the tiers ------------------------------------------------------------------------------------------------------------------

export interface Tier {
  readonly id: 1 | 2 | 3;
  readonly s0: number;
  readonly deep: number;
  readonly y0: number;
  readonly rise: number;
  readonly rows: number;
}
export const TIERS: readonly Tier[] = [
  { id: 1, s0: 1.2, deep: 0.85, y0: 1.2, rise: 0.36, rows: 24 },
  { id: 2, s0: 23.5, deep: 0.9, y0: 12.6, rise: 0.42, rows: 14 },
  { id: 3, s0: 42.4, deep: 0.95, y0: 20.4, rise: 0.58, rows: 24 },
];
export const rowY = (q: Tier, k: number): number => q.y0 + q.rise * k;
export const endOf = (q: Tier, rows = q.rows): number => q.s0 + q.deep * rows;

const TAU = Math.PI * 2;
/** Aisles the same way apart along the first tier's middle, one of them at the glass doors. */
export const AISLES = 36;
export const AISLE = { half: 0.7, seats: 0.95 } as const;
const spin = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const at = (t: number, s: number): [number, number] => outOf(t, radiusAt(t, s));
export const AISLE_T: readonly number[] = (() => {
  const n = 1440;
  const run = [0];
  let [px, pz] = at(0, 12);
  for (let i = 1; i <= n; i++) {
    const [x, z] = at((i / n) * TAU, 12);
    run.push(run[i - 1] + Math.hypot(x - px, z - pz));
    [px, pz] = [x, z];
  }
  const out: number[] = [];
  for (let i = 0, k = 0; i < AISLES; i++) {
    const want = (run[n] * i) / AISLES;
    while (run[k + 1] < want) k++;
    out.push(((k + (want - run[k]) / (run[k + 1] - run[k])) / n) * TAU);
  }
  return out;
})();
/** The aisle nearest to a bearing. */
export function aisleNear(t: number): number {
  const u = ((t % TAU) + TAU) % TAU;
  // (they are nearly even: start from the guess and look at its neighbours)
  let best = 0;
  let d = Infinity;
  const g = Math.round((u / TAU) * AISLES);
  for (let i = g - 4; i <= g + 4; i++) {
    const k = ((i % AISLES) + AISLES) % AISLES;
    const e = Math.abs(spin(u - AISLE_T[k]));
    if (e < d) [best, d] = [k, e];
  }
  return best;
}
/** The two aisles a run of seats lies between, and its middle. Run i starts at aisle i. */
export const runT = (i: number): [number, number] => [AISLE_T[i], i + 1 < AISLES ? AISLE_T[i + 1] : TAU];
/** The run at a bearing. */
export function runAt(t: number): number {
  const k = aisleNear(t);
  return spin(t - AISLE_T[k]) >= 0 ? k : (k + AISLES - 1) % AISLES;
}
/** Rows of the third tier in a run: none over the club, few under the boards. */
const UPPER_ROWS: readonly number[] = Array.from({ length: AISLES }, (_, i) => {
  const [a, b] = runT(i);
  const mid = spin((a + b) / 2);
  const off = Math.abs(mid);
  if (Math.min(Math.abs(spin(a)), Math.abs(spin(b)), off) < CLUB.half - 0.5 * DEG) return 0;
  if (off < 60 * DEG) return 8;
  return Math.abs(spin(mid - Math.PI)) < 24 * DEG ? 10 : 24;
});
export const rowsIn = (q: Tier, run: number): number => (q.id === 3 ? UPPER_ROWS[run] : q.rows);

/** The ways through the first tier to the concourse: at every third aisle, from this row back. */
export const VOMS = { every: 3, row: 15, half: 1.6, cheek: 0.25, beam: 9.7 } as const;
export const isVom = (aisle: number): boolean => aisle % VOMS.every === 0;
export const VOM_S = TIERS[0].s0 + VOMS.row * TIERS[0].deep;
/** The walk behind the second tier, and the short stairs from it up to the third at every aisle. */
export const WALK = { s0: endOf(TIERS[1]), s1: TIERS[2].s0, stair: 40, y: LEVEL.club } as const;
const WALK_STEPS = 8;
/** The low walls in front of the tiers. */
export const FRONT = { wall: 0.3, y1: 2.1, up: 0.9, lip: 0.3 } as const;

// ---- the north end --------------------------------------------------------------------------------------------------------------

/** The lobby of the north doors: this far each way, from the concourse out to the wall. */
export const LOBBY = { half: 26 } as const;
/** The two flights from the lobby up to the club: how far from the middle, and from where to where (z). */
export const FLIGHTS = { x0: 15, x1: 20, foot: -97, head: -121, n: 38, open: -100.5 } as const;
export const flightY = (z: number): number => {
  const run = (FLIGHTS.foot - FLIGHTS.head) / FLIGHTS.n;
  const i = Math.min(FLIGHTS.n, Math.max(0, Math.ceil((FLIGHTS.foot - z) / run)));
  return LEVEL.concourse + ((LEVEL.club - LEVEL.concourse) * i) / FLIGHTS.n;
};
/** The torch and the round bar at its foot. */
export const TORCH_AT = { z: -(coreR(0) - 10), r: 2.7, bar0: 4.6, bar1: 5.3, h: 1.05 } as const;
/** The slab between the concourse's ceiling and the club. */
const CEIL = CONCOURSE.h + LEVEL.concourse;
/** The wall behind the first tier stands this much over that ceiling. */
export const LEDGE = 0.3;
export const TOP = 46;

/** The stairs of the halls at the street: from the landing (this far out from the concourse) down to their doors. */
export const HALL_STEPS = { land: 8, run: 0.6, n: 22 } as const;
export function hallY(h: Hall, d: number): number {
  if (h.y) return h.y;
  const i = Math.floor((d - hallBack(h) - HALL_STEPS.land) / HALL_STEPS.run);
  return i < 0 ? LEVEL.concourse : i >= HALL_STEPS.n ? 0.05 : (LEVEL.concourse * (HALL_STEPS.n - 1 - i)) / HALL_STEPS.n + 0.05;
}
/** The ceiling of a hall over a spot: low where it goes through the shell. */
export const hallTop = (h: Hall, d: number): number => (d > coreR(h.t) - 1.2 ? h.y + HALL_H.door : Math.min(CEIL, hallY(h, d) + HALL_H.room));

/** The doors stand open on an event day: posts this many to a hall (two more in the north), their leaves folded against them, from and to this far behind the front. */
export const DOOR_POSTS = { n: 4, from: 1.65, to: 0.4 } as const;
const postNear = (h: Hall, c: number): number => {
  const w = (2 * h.half) / (h.half > 6 ? DOOR_POSTS.n + 2 : DOOR_POSTS.n);
  return Math.abs(c + h.half - Math.round((c + h.half) / w) * w);
};

// ---- the counters on the concourse ------------------------------------------------------------------------------------------------

export interface Counter {
  readonly id: string;
  readonly t: number;
  /** Metres along the wall. */
  readonly w: number;
}
/** Along the outer wall of the concourse, between the halls. `s`: the counter's front; the kitchen behind it goes back to the wall. */
export const COUNTER = { front: 40.6, deep: 0.9, back: CONCOURSE.s1, h: 1.08 } as const;
export const COUNTERS: readonly Counter[] = [
  { id: 'grill', t: 32 * DEG, w: 13 },
  { id: 'beer', t: 47 * DEG, w: 10 },
  { id: 'tacos', t: 66 * DEG, w: 12 },
  { id: 'smokes', t: 110 * DEG, w: 9 },
  { id: 'swag', t: 128 * DEG, w: 14 },
  { id: 'pizza', t: 146 * DEG, w: 11 },
  { id: 'beer', t: 180 * DEG, w: 10 },
  { id: 'grill', t: 197 * DEG, w: 13 },
  { id: 'tacos', t: 236 * DEG, w: 12 },
  { id: 'swag', t: 256 * DEG, w: 12 },
  { id: 'pizza', t: 303 * DEG, w: 11 },
  { id: 'smokes', t: 322 * DEG, w: 9 },
];
/** Round columns down the middle of the concourse. */
export const COLUMNS: ReadonlyArray<readonly [number, number]> = Array.from({ length: AISLES }, (_, i) => i).filter((i) => i % 3 !== 0).map((i) => at(AISLE_T[i], 33.2))
  .filter(([x, z]) => !(Math.abs(x) < 24 && z < 0));
const COLUMN_R = 0.55;

// ---- on the field ---------------------------------------------------------------------------------------------------------------

/** Goal posts: a padded post behind each end line, the bar, the uprights (feet and inches of the rule book in metres). */
export const GOAL = { z: FIELD.z + 2, r: 0.32, bar: 3.05, half: 2.82, top: 13.7 } as const;
/** The benches along both sidelines, and what stands behind them. */
export const BENCH = { x: 31.4, half: 0.25, h: 0.46, runs: [[-20, -8], [-5, 5], [8, 20]] } as const;

// ---- the seats --------------------------------------------------------------------------------------------------------------------

/** How far apart seats are, where in its row one stands (from the row's back edge), and how high it is. */
export const SEAT = { w: 0.56, from: 0.29, to: 0.05, h: 0.44, head: 1.16 } as const;
/** The faces a crowd is made of: 4 rows of 32 places; 0 is an empty seat, else who sits there. */
export const FACES = { across: 32, rows: 4, looks: 8 } as const;
const mix = (n: number): number => {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};
export const WHO: readonly number[] = Array.from({ length: FACES.across * FACES.rows }, (_, i) => (mix(i * 7 + 3) % 100 < 22 ? 0 : 1 + (mix(i * 13 + 5) % FACES.looks)));

/** One stretch of seats from aisle to aisle. */
export interface Row {
  readonly tier: Tier;
  readonly run: number;
  readonly k: number;
  readonly n: number;
  /** The bearings of its two ends. */
  readonly a: number;
  readonly b: number;
  /** Where in the crowd's picture it starts, and which row of it. */
  readonly col: number;
  readonly face: number;
}
/** How far from the middle of an aisle the first seat of a row stands. */
const sideOf = (q: Tier, k: number, aisle: number): number => (q.id === 1 && k >= VOMS.row - 1 && isVom(aisle) ? VOMS.half + 0.45 : AISLE.seats);
const seatS = (q: Tier, k: number): number => q.s0 + q.deep * (k + 1) - (SEAT.from + SEAT.to) / 2;
export const ROWS: readonly Row[] = TIERS.flatMap((tier) => Array.from({ length: AISLES }, (_, run) => run).flatMap((run) => Array.from({ length: rowsIn(tier, run) }, (_, k): Row => {
  const s = seatS(tier, k);
  const [t0, t1] = runT(run);
  const next = (run + 1) % AISLES;
  const a = t0 + Math.asin(sideOf(tier, k, run) / radiusAt(t0, s));
  const b = t1 - Math.asin(sideOf(tier, k, next) / radiusAt(t1, s));
  let long = 0;
  let [px, pz] = at(a, s);
  for (let i = 1; i <= 6; i++) {
    const [x, z] = at(a + ((b - a) * i) / 6, s);
    long += Math.hypot(x - px, z - pz);
    [px, pz] = [x, z];
  }
  const h = mix(tier.id * 100003 + run * 977 + k * 31);
  return { tier, run, k, n: Math.max(1, Math.floor(long / SEAT.w)), a, b, col: h % FACES.across, face: (h >>> 8) % FACES.rows };
})));
const FIRST: ReadonlyMap<string, Row> = new Map(ROWS.map((r) => [`${r.tier.id}|${r.run}|${r.k}`, r]));
export const rowOf = (tier: number, run: number, k: number): Row | undefined => FIRST.get(`${tier}|${run}|${k}`);
/** Who sits on seat `i` of a row: 0 is nobody. */
export const whoIn = (r: Row, i: number): number => WHO[r.face * FACES.across + ((r.col + i) % FACES.across)];
export interface Seat {
  readonly row: Row;
  readonly i: number;
  readonly t: number;
  readonly x: number;
  readonly z: number;
  /** The floor under it. */
  readonly y: number;
}
export function seatOf(row: Row, i: number): Seat {
  const t = row.a + ((row.b - row.a) * (i + 0.5)) / row.n;
  const [x, z] = at(t, seatS(row.tier, row.k));
  return { row, i, t, x, z, y: rowY(row.tier, row.k) };
}
export const SEATS_ALL = ROWS.reduce((n, r) => n + r.n, 0);

/** The free seat nearest to a spot on the stands, no farther than `reach`. */
export function freeSeat(x: number, y: number, z: number, reach: number): Seat | null {
  const [t, r] = [bearing(x, z), Math.hypot(x, z)];
  const s = depthAt(t, r);
  const run = runAt(t);
  let best: Seat | null = null;
  let d = reach;
  for (const q of TIERS) {
    const k0 = Math.floor((s - q.s0) / q.deep);
    for (let k = k0 - 1; k <= k0 + 1; k++) for (const u of [run, (run + 1) % AISLES, (run + AISLES - 1) % AISLES]) {
      const row = rowOf(q.id, u, k);
      if (!row || Math.abs(rowY(q, k) - y) > 0.7) continue;
      const mid = ((((t - row.a) % TAU) + TAU + Math.PI) % TAU) - Math.PI;
      const j = Math.round((mid / (row.b - row.a)) * row.n - 0.5);
      for (let i = Math.max(0, j - 2); i <= Math.min(row.n - 1, j + 2); i++) {
        if (whoIn(row, i)) continue;
        const seat = seatOf(row, i);
        const e = Math.hypot(seat.x - x, seat.z - z);
        if (e < d) [best, d] = [seat, e];
      }
    }
  }
  return best;
}

/** Where he stands when he gets up: on the floor before the seat (the third tier's first row has its wall there). */
export function legroom(q: Seat): [number, number] {
  const d = q.row.tier.id === 3 && !q.row.k ? 0.24 : 0.42;
  return [q.x - Math.sin(q.t) * d, q.z + Math.cos(q.t) * d];
}

// ---- what is solid ----------------------------------------------------------------------------------------------------------------

/** Everything solid over and under a spot, into `out`: from, to, and whether it is a wall (nothing to step up on). */
export function solidAt(x: number, z: number, out: Span[]): void {
  out.length = 0;
  const r = Math.hypot(x, z);
  const t = bearing(x, z);
  const core = coreR(t);
  // ---- the halls, from the concourse out to the doors
  let hall = false;
  for (const h of HALLS) {
    const [d, c] = inHall(h, x, z);
    const front = hallFront(h);
    if (d < hallBack(h) || d > front + 0.4 || Math.abs(c) > h.half + 1.4) continue;
    if (h.id === 'north' && r < core) break; // (the lobby is wider than its doors)
    if (Math.abs(c) > h.half) {
      out.push([-0.3, CEIL, true]);
    } else {
      const y = hallY(h, d);
      out.push([y - 0.4, y, false]);
      out.push([hallTop(h, d), CEIL + 2, true]);
      if (d > front - DOOR_POSTS.from && d < front - DOOR_POSTS.to && postNear(h, c) < 0.13) out.push([y, y + 2.75, true]);
    }
    hall = true;
    if (h.id === 'north' || r < core) break; // (the third tier goes on over it)
    out.push([CEIL, TOP, true]);
    return;
  }
  const club = Math.abs(t) < CLUB.half;
  if (r > core) {
    if (club && r < wallR(t, LANAI.y0) - 0.5) out.push([LANAI.y0 - 0.5, LEVEL.club, false], [LANAI.y1 + 0.9, TOP, true]);
    else if (club && r < wallR(t, LANAI.y0) + 0.5) out.push([LANAI.y0 - 0.5, LANAI.y1 + 1, true]);
    else if (r < core + 3) out.push([LEVEL.club - 0.4, TOP, true]);
    if (!out.some(([a]) => a < LEVEL.club - 1) && r < core + 3) out.push([-0.3, LEVEL.club - 0.4, true]);
    return;
  }
  const s = depthAt(t, r);
  if (s < 0) return field(x, z, t, r, s, out);
  const a = aisleNear(t);
  const c = Math.abs(r * Math.sin(t - AISLE_T[a]));
  if (s < TIERS[1].s0) {
    // ---- the first tier, and the wall behind it
    const [q] = TIERS;
    const way = isVom(a) && s > VOM_S;
    if (way && c < VOMS.half) {
      out.push([LEVEL.concourse - 0.4, LEVEL.concourse, false]);
      if (s > endOf(q)) out.push([VOMS.beam, CEIL, true]);
    } else if (s < q.s0) {
      const y = c < AISLE.half ? (s < 0.3 ? 0.65 : 0.95) : q.y0;
      if (s < FRONT.wall && c >= AISLE.half) out.push([0, FRONT.y1, true]);
      else out.push([0, y, false]);
    } else if (s < endOf(q)) {
      const y = tread(q, s, c);
      if (way && c < VOMS.half + VOMS.cheek) out.push([0, y + 0.95, true]);
      else {
        out.push([0, y, false]);
        seats(q, s, t, c, y, out);
      }
    } else if (s < CONCOURSE.s0) out.push([0, CEIL + LEDGE, true]);
    else out.push([LEVEL.concourse - 0.4, LEVEL.concourse, false]);
    if (s > TIERS[1].s0 - FRONT.lip) out.push([CEIL, TIERS[1].y0 + FRONT.up, true]);
    else if (s >= CONCOURSE.s0) out.push([CEIL, CEIL + LEDGE, true]);
    return;
  }
  if (!hall) concourse(x, z, t, r, s, out);
  // ---- over it: the second tier, the walk, the third
  const [, two, three] = TIERS;
  if (s < endOf(two)) {
    const y = tread(two, s, c);
    out.push([CEIL, y, false]);
    seats(two, s, t, c, y, out);
    return;
  }
  const well = z < FLIGHTS.open + 0.15 && z > FLIGHTS.head && Math.abs(x) > FLIGHTS.x0 - 0.15 && Math.abs(x) < FLIGHTS.x1 + 0.15;
  if (well && club) {
    const rail = Math.abs(x) < FLIGHTS.x0 + 0.1 || Math.abs(x) > FLIGHTS.x1 - 0.1 || z > FLIGHTS.open - 0.1;
    if (rail) out.push([CEIL, LEVEL.club + 0.95, true]);
    return;
  }
  if (s < three.s0 || club) {
    const low = s < WALK.s0 + 0.2 && c > AISLE.half;
    const y = !club && s > WALK.stair && c < AISLE.half ? LEVEL.club + ((three.y0 - LEVEL.club) * (Math.floor(((s - WALK.stair) / (three.s0 - WALK.stair)) * WALK_STEPS) + 1)) / WALK_STEPS : LEVEL.club;
    out.push([CEIL, y, false]);
    if (low) out.push([LEVEL.club, LEVEL.club + 0.95, true]);
    // (beside the short stairs)
    if (!club && s > WALK.stair && c >= AISLE.half && c < AISLE.half + 0.25) out.push([LEVEL.club, three.y0 + 0.6, true]);
    if (club) theClub(x, z, t, r, s, out);
    return;
  }
  const rows = rowsIn(three, runAt(t));
  if (s < endOf(three, rows)) {
    const y = tread(three, s, c);
    if (s < three.s0 + FRONT.wall && c > AISLE.half) out.push([CEIL, three.y0 + FRONT.up, true]);
    else {
      out.push([CEIL, y, false]);
      seats(three, s, t, c, y, out);
    }
    return;
  }
  out.push([CEIL, TOP, true]);
}
/** The height of a step, with the half step of the aisle. */
function tread(q: Tier, s: number, c: number): number {
  const u = (s - q.s0) / q.deep;
  const k = Math.max(0, Math.min(q.rows - 1, Math.floor(u)));
  return rowY(q, k) + (c < AISLE.half && u - k > 0.5 && k < q.rows - 1 ? q.rise / 2 : 0);
}
/** The seat at a spot of a row: with somebody on it a wall, free a thing to step on. */
function seats(q: Tier, s: number, t: number, c: number, y: number, out: Span[]): void {
  if (c < AISLE.half) return;
  const k = Math.floor((s - q.s0) / q.deep);
  const back = q.deep - (s - q.s0 - k * q.deep);
  if (back > SEAT.from || back < SEAT.to) return;
  const row = rowOf(q.id, runAt(t), k);
  if (!row) return;
  const u = ((((t - row.a) % TAU) + TAU + Math.PI) % TAU) - Math.PI;
  const i = Math.floor((u / (row.b - row.a)) * row.n);
  if (i < 0 || i >= row.n) return;
  if (whoIn(row, i)) out.push([y, y + SEAT.head, true]);
  else out.push([y, y + SEAT.h, false]);
}
function field(x: number, z: number, t: number, r: number, s: number, out: Span[]): void {
  out.push([-0.4, LEVEL.field, false]);
  // two steps up to every aisle's gate
  if (s > -0.6 && Math.abs(r * Math.sin(t - AISLE_T[aisleNear(t)])) < AISLE.half) out.push([0, 0.35, false]);
  if (Math.abs(x) < GOAL.r + 0.1 && Math.abs(Math.abs(z) - GOAL.z) < GOAL.r + 0.1) out.push([0, GOAL.bar, true]);
  if (Math.abs(Math.abs(x) - BENCH.x) < BENCH.half && BENCH.runs.some(([a, b]) => z > a && z < b)) out.push([0, BENCH.h, false]);
}
/** The concourse level: its floor, the counters with their kitchens, columns, the lobby and the flights up out of it. */
function concourse(x: number, z: number, t: number, r: number, s: number, out: Span[]): void {
  const y = LEVEL.concourse;
  const lobby = z < 0 && Math.abs(x) < LOBBY.half;
  if (s > CONCOURSE.s1 && !lobby) {
    out.push([-0.3, CEIL, true]);
    return;
  }
  out.push([y - 0.4, y, false]);
  const up = Math.abs(x) - FLIGHTS.x0;
  if (z < FLIGHTS.foot && z > FLIGHTS.head && up > -0.15 && up < FLIGHTS.x1 - FLIGHTS.x0 + 0.15) {
    const h = flightY(z);
    out.push([y, h, false]);
    if (up < 0.1 || up > FLIGHTS.x1 - FLIGHTS.x0 - 0.1) out.push([y, Math.max(h + 0.95, z < FLIGHTS.open ? CEIL : 0), true]);
  }
  if (lobby) return;
  if (s > COUNTER.front) for (const q of COUNTERS) {
    const c = Math.abs(r * Math.sin(t - q.t));
    if (Math.cos(t - q.t) < 0 || c > q.w / 2) continue;
    if (s < COUNTER.front + COUNTER.deep) out.push([y, y + COUNTER.h, true]);
    else if (c > q.w / 2 - 0.3) out.push([y, CEIL, true]);
    break;
  }
  if (Math.abs(s - 33.2) < 1.5) for (const [cx, cz] of COLUMNS) if (Math.hypot(x - cx, z - cz) < COLUMN_R) {
    out.push([y, CEIL, true]);
    break;
  }
}
function theClub(x: number, z: number, t: number, r: number, s: number, out: Span[]): void {
  const y = LEVEL.club;
  const e = Math.hypot(x, z - TORCH_AT.z);
  if (e < TORCH_AT.r) out.push([y, y + 21, true]);
  else if (e > TORCH_AT.bar0 && e < TORCH_AT.bar1) out.push([y, y + TORCH_AT.h, true]);
  // the wall at both sides, from the walk to the glass
  if (s > WALK.s1 && Math.abs(Math.abs(t) - CLUB.half) * r < 0.35) out.push([y, TOP, true]);
}
/** The same, asked from the world's side: metres from the building's middle, east and south. */
export const solidFrom = (at0: readonly [number, number]) => (dx: number, dz: number, out: Span[]): void => solidAt(...toLocal(at0[0] + dx, at0[1] + dz), out);
export { BACK };
