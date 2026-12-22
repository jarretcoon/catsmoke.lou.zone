/**
 * The inside of the true-size Sphere as numbers: where every floor, wall, row of seats, rail, counter and flight of moving stairs is. One function,
 * `spansAt`, says what is solid over any point of the ground; the colliders under Lou (field.ts) and the walk check (scripts/sphere-inside-walk.ts) both ask
 * it, and the meshes (shell.ts, bowl.ts, front.ts) are drawn from the same constants. No three.js and no DOM here.
 *
 * Frame: metres, the building's axis at (0, 0), y = 0 at the plaza. `phi` is the bearing round the axis measured from the middle of the atrium, which looks
 * out to the north (a little west) over Sands Avenue: positive is clockwise on the map, toward the Plaza Entry. (t, s) is the same place square to the
 * atrium: s metres out along phi = 0, t metres along the front, positive toward the Plaza Entry. The stage is at phi = 180 degrees.
 *
 * Heights and rows: spec.ts, with the first rows moved a few inches so that the portals meet their floors, and the event floor at the plaza's level (the
 * game has no ground below the street; the real one is 21 ft down).
 */
import { FT, SHELL, m } from '../spec.ts';

const D = Math.PI / 180;
/** Bearing of the middle of the atrium: radians from east toward south. */
export const FRONT = 250 * D;
export const ER = [Math.cos(FRONT), Math.sin(FRONT)] as const;
export const ET = [-Math.sin(FRONT), Math.cos(FRONT)] as const;

/** The floors. L3 and L5 are the suites' balconies over the atrium. */
export const Y = { l1: 0, l2: 6.1, l3: 12.5, l4: 18.9, l5: 25.9, l6: 32.9, l7: 39.6, top: 45.5 } as const;
export const SLAB = 0.5;
/** Higher than anything. */
const SKY = 80;

/** The base wall: its inner face, and the face Lou meets outside. */
export const WALL_IN = m(SHELL.baseWallR) - 0.8;
export const WALL_OUT = m(SHELL.baseWallR);

/** Radii (m): the atrium's and the galleries' outer wall in front, the rings' outer walls on the sides. */
export const R = {
  lobbyIn: 45.7,
  front: 70.7,
  back2: 47.3,
  ring2: 62.5,
  edge3: 53,
  back4: 52.4,
  edge4: 57.9,
  edge5: 55.5,
  back6: 56.86,
  ring6: 65.5,
  back7: 58.8,
  /** The dark wall under the screen's lower edge, round the stage. */
  screen: 54.3,
} as const;

/** Half angles: the atrium, the galleries, the seats, the solid ends of the stands. */
export const ATRIUM_HALF = 46 * D;
export const RING_HALF = 70 * D;
export const SEAT_HALF = 69.5 * D;
export const END_HALF = 77 * D;
export const LOBBY = [-44 * D, 52 * D] as const;

export interface Stand {
  tier: number;
  rows: number;
  /** First row's front edge, row depth, first row's floor, rise of a row (m). */
  r0: number;
  depth: number;
  y0: number;
  rise: number;
  /** The row whose floor is the gallery's, where the portals come out, and that gallery's floor. */
  portal: number;
  floor: number;
  /** The outer face of the wall behind it, which the portals go through. */
  back: number;
}
const stand = (tier: number, rows: number, r0: number, depth: number, y0: number, portal: number, floor: number, back: number): Stand => ({
  tier, rows, r0: r0 * FT, depth: depth * FT, y0, rise: (floor - y0) / portal, portal, floor, back,
});
export const STANDS: readonly Stand[] = [
  stand(100, 37, 66, 2.4, 0.55, 16, Y.l2, R.back2),
  stand(200, 21, 121, 2.4, 15.24, 10, Y.l4, R.back4),
  stand(300, 20, 138, 2.4, 28.94, 10, Y.l6, R.back6),
  stand(400, 25, 150, 1.7, 37.83, 4, Y.l7, R.back7),
];
export const standEnd = (s: Stand): number => s.r0 + s.rows * s.depth;
export const rowFloor = (s: Stand, k: number): number => s.y0 + k * s.rise;
/** How thick the upper stands' stepped slabs are under a row. */
export const STEP_SLAB = 0.9;

/** The portals' bearings, the same on every level, and half their width; the aisles run in line with them and half-way between. */
export const PORTALS = [-55 * D, -27.5 * D, 0, 27.5 * D, 55 * D] as const;
export const PORTAL_HALF = 1.35;
export const PORTAL_H = 2.7;
export const AISLES = [...PORTALS, -41.25 * D, -13.75 * D, 13.75 * D, 41.25 * D] as const;
export const AISLE_HALF = 0.62;
export const RAIL_H = 1.05;

/** A seat's width along its row, how high its cushion is, and from what share of the row's depth the cushion starts. */
export const SEAT_W = 0.505;
export const SEAT_H = 0.42;
export const SEAT_FROM = 0.4;
/** The seats of row k: runs between the aisles and portals, each [bearing of the first seat, radians a seat, how many]. */
export function seatRuns(st: Stand, k: number): Array<[number, number, number]> {
  const r = st.r0 + (k + 0.62) * st.depth;
  const cuts = AISLES.map((phi) => {
    const mouth = PORTALS.includes(phi as (typeof PORTALS)[number]) && k >= st.portal && rowFloor(st, k) - STEP_SLAB < st.floor + PORTAL_H;
    return { phi, half: (mouth ? PORTAL_HALF + 0.3 : AISLE_HALF + 0.06) / r };
  }).sort((a, b) => a.phi - b.phi);
  const out: Array<[number, number, number]> = [];
  let from = -SEAT_HALF + 0.3 / r;
  for (const c of [...cuts, { phi: SEAT_HALF - 0.3 / r, half: 0 }]) {
    const to = c.phi - c.half;
    const n = Math.floor(((to - from) * r) / SEAT_W);
    if (n > 0) out.push([(from + to) / 2 - ((n - 1) / 2) * (SEAT_W / r), SEAT_W / r, n]);
    from = c.phi + c.half;
  }
  return out;
}
/** Every seat's row runs, worked out once. */
const runs = new Map<Stand, Array<Array<[number, number, number]>>>();
export function runsOf(st: Stand): Array<Array<[number, number, number]>> {
  let r = runs.get(st);
  if (!r) runs.set(st, (r = Array.from({ length: st.rows }, (_, k) => seatRuns(st, k))));
  return r;
}
/** A seat: its stand, row, run and number in it, its bearing and the radius of its cushion's middle. */
export interface Seat {
  st: Stand;
  k: number;
  run: number;
  i: number;
  phi: number;
  r: number;
  y: number;
}
/** Radius of the middle of row k's cushions. */
export const seatR = (st: Stand, k: number): number => st.r0 + (k + (1 + SEAT_FROM) / 2) * st.depth;
/** The nearest free seat within `reach` metres of (t, y, s), or null. */
export function freeSeat(t: number, y: number, s: number, reach: number): Seat | null {
  const r = Math.hypot(t, s);
  const phi = Math.atan2(t, s);
  let best: Seat | null = null;
  let bestD = reach;
  for (const st of STANDS) {
    const mid = Math.floor((r - st.r0) / st.depth);
    for (let k = Math.max(0, mid - 1); k <= Math.min(st.rows - 1, mid + 1); k++) {
      const fy = rowFloor(st, k);
      if (y < fy - 0.5 || y > fy + SEAT_H + 0.5) continue;
      const rs = seatR(st, k);
      runsOf(st)[k].forEach(([from, step, n], run) => {
        const at = Math.round((phi - from) / step);
        for (let i = Math.max(0, at - 3); i <= Math.min(n - 1, at + 3); i++) {
          if (taken(st.tier, k, run, i)) continue;
          const p = from + i * step;
          const d = Math.hypot(Math.sin(p) * rs - t, Math.cos(p) * rs - s, (fy + 0.2 - y) * 0.5);
          if (d < bestD) {
            bestD = d;
            best = { st, k, run, i, phi: p, r: rs, y: fy };
          }
        }
      });
    }
  }
  return best;
}
/** Whether somebody sits there tonight (about four in ten seats; the best rows are fuller). */
export function taken(tier: number, k: number, run: number, i: number): boolean {
  // people come in groups: three neighbours share most of their luck
  const h = (a: number): number => {
    const x = Math.sin(a) * 43758.5453;
    return x - Math.floor(x);
  };
  const group = h(tier * 1.7 + k * 12.9898 + run * 78.233 + Math.floor((i + k) / 3) * 37.719);
  const own = h(tier * 3.1 + k * 4.898 + run * 7.23 + i * 23.17);
  return group < (tier === 100 ? 0.52 : tier === 200 ? 0.46 : 0.4) && own < 0.86;
}

/** The doors from the plaza: the bearing they stand on, half their width, what the sign over them says. */
export interface Door {
  phi: number;
  half: number;
  sign: string;
}
export const DOORS: readonly Door[] = [
  { phi: -34 * D, half: 4.2, sign: 'WEST ENTRY' },
  { phi: -5.2 * D, half: 4.2, sign: 'MAIN ENTRY' },
  { phi: 41.6 * D, half: 4.2, sign: 'PLAZA ENTRY' },
];
export const DOOR_H = 2.8;

/** The bridge from the Venetian comes in on the atrium's floor here. */
export const BRIDGE = { phi: -40.2 * D, half: 2.5, h: 3.1 } as const;

/** A pair of moving stairs: straight along t, from (t0, y0) up to (t1, y1), between s0 and s1. The lane nearer the axis goes up. */
export interface Flight {
  id: string;
  t0: number;
  t1: number;
  s0: number;
  s1: number;
  y0: number;
  y1: number;
}
export const FLIGHTS: readonly Flight[] = [
  { id: 'west', t0: -22, t1: -9.8, s0: 62, s1: 64.8, y0: Y.l1, y1: Y.l2 },
  { id: 'east', t0: 22, t1: 9.8, s0: 62, s1: 64.8, y0: Y.l1, y1: Y.l2 },
  { id: 'atrium', t0: -13, t1: 13, s0: 58.2, s1: 61, y0: Y.l2, y1: Y.l4 },
  { id: 'high', t0: 13, t1: -15, s0: 62.2, s1: 65, y0: Y.l4, y1: Y.l6 },
  { id: 'gallery', t0: -6, t1: 7.4, s0: 66, s1: 68.8, y0: Y.l6, y1: Y.l7 },
];
/** The platform at the head of the atrium's flight, out from the fourth floor's balcony. */
export const LANDING = { t0: 13, t1: 18.4, s0: 53, s1: 65.2 } as const;
export const RISER = 0.2;
export const HANDRAIL = 0.95;

/** Openings in the floors over the flights: [floor, t from, t to, s0, s1, the side that stays open: the end Lou steps off at]. */
interface Hole {
  y: number;
  t0: number;
  t1: number;
  s0: number;
  s1: number;
  open: number;
}
export const HOLES: readonly Hole[] = [
  { y: Y.l2, t0: -22, t1: -9.8, s0: 62, s1: 64.8, open: -9.8 },
  { y: Y.l2, t0: 9.8, t1: 22, s0: 62, s1: 64.8, open: 9.8 },
  { y: Y.l6, t0: -15, t1: -7, s0: 62.2, s1: 65, open: -15 },
  { y: Y.l7, t0: 0.4, t1: 7.4, s0: 66, s1: 68.8, open: 7.4 },
];

/** Round white columns: (t, s) and radius, from the lobby's floor to the atrium's ceiling. */
export const COLUMN_R = 1.2;
export const COLUMNS: ReadonlyArray<readonly [number, number]> = [[-10.7, 67.2], [10.7, 67.2], [-26.6, 57.6], [26.6, 57.6], [-39.5, 47.6], [39.5, 47.6]];

/** Things that stand on a floor: a turned box (`w` along its front, `d` deep) with its front facing `yaw` in the (t, s) frame: 0 looks inward to the axis. */
export interface Stood {
  id: string;
  phi: number;
  r: number;
  y: number;
  w: number;
  d: number;
  h: number;
  /** Turn from facing the axis (radians). */
  turn?: number;
}
export const COUNTERS: readonly Stood[] = [
  { id: 'box-office', phi: 25 * D, r: 71.6, y: Y.l1, w: 9, d: 1, h: 1.1 },
  { id: 'lobby-bar', phi: -20 * D, r: 71.6, y: Y.l1, w: 8, d: 1, h: 1.1 },
  { id: 'store', phi: 34 * D, r: 66.2, y: Y.l2, w: 8, d: 1.1, h: 1.1 },
  { id: 'atrium-bar', phi: -30.5 * D, r: 67.6, y: Y.l2, w: 9, d: 1.1, h: 1.1 },
  { id: 'west-bar', phi: -61 * D, r: 60.4, y: Y.l2, w: 9, d: 1, h: 1.1 },
  { id: 'east-bar', phi: 61 * D, r: 60.4, y: Y.l2, w: 9, d: 1, h: 1.1 },
  { id: 'west-200', phi: -60 * D, r: 60.4, y: Y.l4, w: 9, d: 1, h: 1.1 },
  { id: 'east-200', phi: 60 * D, r: 60.4, y: Y.l4, w: 9, d: 1, h: 1.1 },
  { id: 'west-300', phi: -58 * D, r: 63.4, y: Y.l6, w: 9, d: 1, h: 1.1 },
  { id: 'east-300', phi: 58 * D, r: 63.4, y: Y.l6, w: 9, d: 1, h: 1.1 },
  { id: 'gallery-bar', phi: -24 * D, r: 68.4, y: Y.l7, w: 9, d: 1, h: 1.1 },
];
/** How far behind a counter's back edge the middle of the wall of shelves, ovens and coolers stands; the staff work in the lane between. */
export const BACK_OFF = 1.2;
/** The walls of equipment behind the counters (the box office has its windows there). */
export const BACKS: readonly Stood[] = COUNTERS.filter((c) => c.id !== 'box-office').map((c) => ({ id: `${c.id}-back`, phi: c.phi, r: c.r + c.d / 2 + BACK_OFF, y: c.y, w: c.w, d: 0.6, h: 3 }));
/** Small round tables to stand at, near the bars: [bearing in degrees, radius, floor]. */
export const TABLE_R = 0.36;
export const TABLES: readonly Stood[] = (
  [
    [-27.5, 68.3, Y.l1], [-12.5, 70, Y.l1], [16, 68, Y.l1], [-34.5, 63.4, Y.l2], [-26, 66, Y.l2], [-66, 56.8, Y.l2], [-56.5, 57.2, Y.l2], [66, 56.8, Y.l2], [56.5, 57.2, Y.l2],
    [-54.5, 58.4, Y.l4], [-65.5, 58.4, Y.l4], [54.5, 58.4, Y.l4], [65.5, 58.4, Y.l4], [-51.5, 61.8, Y.l6], [-64.5, 61.8, Y.l6], [51.5, 61.8, Y.l6], [64.5, 61.8, Y.l6],
    [-17, 66.4, Y.l7], [-31, 66.4, Y.l7],
  ] as const
).map(([deg, r, y], i) => ({ id: `table-${i + 1}`, phi: deg * D, r, y, w: 0.56, d: 0.56, h: 1.08 }));
/** Shelves and tables of the store: solid, not counters. */
export const FIXTURES: readonly Stood[] = [
  { id: 'store-table-1', phi: 29.5 * D, r: 60.6, y: Y.l2, w: 2.6, d: 1.3, h: 0.8 },
  { id: 'store-table-2', phi: 35.5 * D, r: 60.6, y: Y.l2, w: 2.6, d: 1.3, h: 0.8 },
  { id: 'desk', phi: 0, r: 11.5, y: 0, w: 7, d: 2.4, h: 1.1 },
];
/** The talking robots on their round plinths. */
export const ROBOTS: ReadonlyArray<{ t: number; s: number; y: number }> = [
  { t: -3.4, s: 53.4, y: Y.l2 }, { t: 3.4, s: 53.4, y: Y.l2 }, { t: -20.5, s: 54.4, y: Y.l2 }, { t: 20.5, s: 54.4, y: Y.l2 }, { t: 0, s: 68.1, y: Y.l2 },
];
export const PLINTH_R = 0.95;

/** The stage: a platform out from the screen, with a step along its front. (t, s) again, s negative. */
export const STAGE = { half: 15, front: -27, back: -46, h: 1.1, step: 0.55 } as const;

const STOOD: readonly Stood[] = [...COUNTERS, ...BACKS, ...TABLES, ...FIXTURES];
const GROUND = STOOD.filter((c) => c.y === 0);

/** One solid over a point: from, to, and whether it is only a wall (no standing on it). */
export type Span = [y0: number, y1: number, wall: boolean];

/** The step of a flight at t, or null beside it. */
export function flightY(f: Flight, t: number): number | null {
  const u = (t - f.t0) / (f.t1 - f.t0);
  if (u < 0 || u > 1) return null;
  const n = Math.round((f.y1 - f.y0) / RISER);
  return f.y0 + ((f.y1 - f.y0) * Math.min(n, Math.floor(u * n) + 1)) / n;
}

function inStood(b: Stood, t: number, s: number): boolean {
  const a = b.phi + (b.turn ?? 0);
  const dt = t - Math.sin(b.phi) * b.r;
  const ds = s - Math.cos(b.phi) * b.r;
  const across = dt * Math.cos(a) - ds * Math.sin(a);
  const out = dt * Math.sin(a) + ds * Math.cos(a);
  return Math.abs(across) <= b.w / 2 && Math.abs(out) <= b.d / 2;
}

/** The rows and portals of the stands over a point of the bowl (r inside the back walls). */
function standSpans(out: Span[], r: number, phi: number): void {
  const a = Math.abs(phi);
  for (const st of STANDS) {
    const end = standEnd(st);
    const low = st.tier === 100;
    if (a > SEAT_HALF + 0.25 / r) continue;
    if (r < st.r0 - (low ? 0 : 0.25) || r >= st.back) continue;
    if (r < st.r0) {
      // the parapet along the front of an upper stand
      out.push([st.y0 - 1.3, st.y0 + 0.95, true]);
      continue;
    }
    const k = Math.min(st.rows - 1, Math.floor((r - st.r0) / st.depth));
    const top = rowFloor(st, k);
    let off = Infinity;
    for (const p of PORTALS) off = Math.min(off, Math.abs(phi - p) * r);
    const base = low ? -1 : 0;
    if (k >= st.portal && off < PORTAL_HALF + 0.2) {
      const over = top - STEP_SLAB;
      const covered = over >= st.floor + PORTAL_H;
      if (off < PORTAL_HALF) {
        out.push([low ? base : st.floor - SLAB, st.floor, false]);
        if (r >= end) out.push([st.floor + PORTAL_H, wallTop(st), true]);
        else if (covered) out.push([over, top, false]);
      } else if (r >= end) out.push([low ? base : st.floor - SLAB, wallTop(st), true]);
      // the cheeks of the opening, a hand higher than the seats beside it
      else out.push([low ? base : st.floor - SLAB, covered ? top : top + 0.85, !covered]);
      continue;
    }
    if (r >= end) {
      out.push([low ? base : st.floor - SLAB, wallTop(st), true]);
      continue;
    }
    // a closed end at both sides of an upper stand
    // (behind the portals the rows stand on solid ground: nobody gets in under them)
    const foot = low ? base : k >= st.portal ? st.floor - SLAB : top - STEP_SLAB;
    if (a > SEAT_HALF - 0.12 / r) out.push([foot, top + 0.95, true]);
    else out.push([foot, top + bump(st, k, r, phi), false]);
  }
}
/** What stands on a row's floor here: a seat's cushion, or the half step of an aisle. */
function bump(st: Stand, k: number, r: number, phi: number): number {
  const u = (r - st.r0) / st.depth - k;
  if (u < SEAT_FROM) return 0;
  for (const p of AISLES) if (Math.abs(phi - p) * r < AISLE_HALF) return u > 0.5 && k < st.rows - 1 ? st.rise / 2 : 0;
  for (const [from, step, n] of runsOf(st)[k]) if (phi > from - step / 2 && phi < from + (n - 0.5) * step) return SEAT_H;
  return 0;
}
/** The wall behind a stand goes up to the stand above it. */
const wallTop = (st: Stand): number => (st.tier === 100 ? 19.6 : st.tier === 200 ? 32.6 : st.tier === 300 ? 39.2 : SKY);

/** Everything solid over (t, s), lowest first is not promised. Nothing outside the base wall. */
export function spansAt(t: number, s: number, out: Span[] = []): Span[] {
  out.length = 0;
  const r = Math.hypot(t, s);
  if (r > WALL_OUT) return out;
  const phi = Math.atan2(t, s);
  const a = Math.abs(phi);

  if (r > R.front) {
    // the lobby reaches the base wall; over it the building's own thickness
    const inLobby = phi > LOBBY[0] && phi < LOBBY[1];
    const door = DOORS.some((d) => Math.abs(phi - d.phi) * r < d.half);
    const walk = Math.abs(phi - BRIDGE.phi) * r < BRIDGE.half;
    if (walk) {
      // (the bridge's hall runs over the lobby's end)
      out.push([inLobby && r < WALL_IN ? Y.l2 - SLAB : -1, Y.l2, false], [Y.l2 + BRIDGE.h, SKY, true]);
      return out;
    }
    if (r > WALL_IN) out.push([door ? DOOR_H : -1, SKY, true]);
    else if (inLobby) out.push([Y.l2 - SLAB, SKY, true]);
    else out.push([-1, SKY, true]);
    for (const c of GROUND) if (inStood(c, t, s)) out.push([0, c.h, false]);
    return out;
  }

  if (a > END_HALF) {
    // round the stage: open floor out to the dark wall under the screen
    if (r > R.screen) out.push([-1, SKY, true]);
    else stageSpans(out, t, s);
    return out;
  }
  const inBowl = r < R.back2;
  if (a > RING_HALF && r > standEnd(STANDS[0])) {
    out.push([-1, SKY, true]);
    return out;
  }
  standSpans(out, r, phi);
  if (inBowl) {
    if (r < STANDS[0].r0 || a > SEAT_HALF + 0.25 / r) stageSpans(out, t, s);
    // under the lobby's inner wall the first stand is solid; the lobby starts behind it
    if (r > R.lobbyIn && phi > LOBBY[0] && phi < LOBBY[1]) openLobby(out);
    return out;
  }

  // ---- in front of the stands: the lobby, the atrium and the galleries, floor by floor
  const atrium = a < ATRIUM_HALF;
  const lobby = phi > LOBBY[0] && phi < LOBBY[1];
  const hole = (y: number): boolean => HOLES.some((h) => h.y === y && t > h.t0 && t < h.t1 && s > h.s0 && s < h.s1);
  const outer2 = atrium ? R.front : R.ring2;
  const outer6 = atrium ? R.front : R.ring6;

  if (r > outer2) {
    // behind the rings' outer wall: solid, except the lobby below and the sixth and seventh floors, which are wider
    out.push([lobby ? Y.l2 - SLAB : -1, r < outer6 ? Y.l6 : SKY, r >= outer6]);
    if (r >= outer6) return out;
  } else {
    if (!hole(Y.l2)) out.push([lobby ? Y.l2 - SLAB : -1, Y.l2, false]);
    // third floor: a balcony in the atrium, the ring's ceiling on the sides
    if (!atrium) out.push([Y.l3 - SLAB, Y.l4, false]);
    else if (r < R.edge3) out.push([Y.l3 - SLAB, Y.l3, false]);
    if (!atrium && a < ATRIUM_HALF + 0.2 / r && r > R.edge4) out.push([Y.l4, Y.l4 + RAIL_H, true]); // the side galleries' end, over the atrium
    // fourth floor
    const landing = t > LANDING.t0 && t < LANDING.t1 && s > LANDING.s0 && s < LANDING.s1;
    if (atrium && (r < R.edge4 || landing) && r > R.back4) out.push([Y.l4 - SLAB, Y.l4, false]);
    else if (atrium && r <= R.back4) out.push([Y.l4 - SLAB, Y.l4, false]);
    // fifth: again a balcony, and the ceiling of the sides
    if (r > R.back4) {
      if (!atrium) out.push([Y.l5 - SLAB, Y.l6, false]);
      else if (r < R.edge5) out.push([Y.l5 - SLAB, Y.l5, false]);
    }
    rails(out, r, phi, t, s, atrium, landing);
  }
  if (r > R.back6) {
    if (r <= outer2 && atrium && !hole(Y.l6)) out.push([Y.l6 - SLAB, Y.l6, false]);
  }
  if (r > R.back7) {
    if (!hole(Y.l7)) out.push([Y.l7 - SLAB, Y.l7, false]);
    out.push([Y.top, SKY, true]);
  } else if (r > R.back6) out.push([Y.l7 - SLAB, Y.l7, false]); // (under the top stand's last rows)

  for (const f of FLIGHTS) {
    if (s < f.s0 - 0.14 || s > f.s1 + 0.14) continue;
    const y = flightY(f, t);
    if (y === null) continue;
    const side = s < f.s0 + 0.12 || s > f.s1 - 0.12 || Math.abs(s - (f.s0 + f.s1) / 2) < 0.16;
    out.push([Math.max(f.y0 - 0.4, y - 1.1), side ? y + HANDRAIL : y, side]);
  }
  for (const h of HOLES) {
    if (t < h.t0 - 0.2 || t > h.t1 + 0.2 || s < h.s0 - 0.2 || s > h.s1 + 0.2) continue;
    if (t > h.t0 && t < h.t1 && s > h.s0 && s < h.s1) continue;
    if (Math.abs(t - h.open) < 0.21 && s > h.s0 && s < h.s1) continue;
    out.push([h.y, h.y + RAIL_H, true]);
  }
  for (const [ct, cs] of COLUMNS) if (Math.hypot(t - ct, s - cs) < COLUMN_R) out.push([-1, Y.l6 - SLAB, true]);
  for (const c of STOOD) if (inStood(c, t, s)) out.push([c.y, c.y + c.h, false]);
  for (const p of ROBOTS) if (Math.hypot(t - p.t, s - p.s) < PLINTH_R) out.push([p.y, p.y + 2.3, true]);
  return out;
}

function rails(out: Span[], r: number, phi: number, t: number, s: number, atrium: boolean, landing: boolean): void {
  if (!atrium) return;
  const at = (edge: number, y: number): void => {
    if (r < edge && r > edge - 0.2) out.push([y, y + RAIL_H, true]);
  };
  at(R.edge3, Y.l3);
  at(R.edge5, Y.l5);
  if (!landing) at(R.edge4, Y.l4);
  else if (r > R.edge4 - 0.2) {
    // round the platform, open where the two flights meet it
    const left = t < LANDING.t0 + 0.2;
    const mouth = FLIGHTS.some((f) => (f.id === 'atrium' || f.id === 'high') && s > f.s0 && s < f.s1);
    if ((left && !mouth) || t > LANDING.t1 - 0.2 || s > LANDING.s1 - 0.2) out.push([Y.l4, Y.l4 + RAIL_H, true]);
  }
  void phi;
}

function stageSpans(out: Span[], t: number, s: number): void {
  if (Math.abs(t) < STAGE.half + 0.7 && s < STAGE.front + 0.7 && s > STAGE.back) {
    const on = Math.abs(t) < STAGE.half && s < STAGE.front;
    out.push([-1, on ? STAGE.h : STAGE.step, false]);
  }
  for (const c of FIXTURES) if (c.y === 0 && inStood(c, t, s)) out.push([c.y, c.y + c.h, false]);
}

/** The first stand's solid mass over the lobby's back strip starts at the lobby's ceiling. */
function openLobby(out: Span[]): void {
  for (const x of out) if (x[0] === -1) x[0] = Math.min(x[1] - 0.2, Y.l2 - SLAB);
}

/** World offset from the axis for (t, s), and back. */
export const toXZ = (t: number, s: number): [number, number] => [ER[0] * s + ET[0] * t, ER[1] * s + ET[1] * t];
export const toTS = (x: number, z: number): [number, number] => [x * ET[0] + z * ET[1], x * ER[0] + z * ER[1]];
