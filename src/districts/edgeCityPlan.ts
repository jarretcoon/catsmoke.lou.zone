// What stands past the border of the true-size map, read out of data/street/edge.json and shared out over squares of a mile: the block walls and what grows
// before them, the rows of houses, what closes each street, the parked freight cars. Plain numbers in world metres, no three.js, so that the Node tests can
// check every one of them against the map (checks/unit/edge.test.mjs). cityEdge.district.ts draws them.

/** data/street/edge.json, written by scripts/edge-of-town.mjs. */
export interface EdgeFile {
  /** [kind, x, z, x, z, ...]: the houses' side is on the left. */
  walls: number[][];
  /** The middle of the houses' own streets. */
  lanes: number[][];
  /** The walls between two rows of back yards. */
  yards: number[][];
  /** Three numbers a house: x and z in half metres, each from the house before, and the way it faces in degrees (0 = north, 90 = east). */
  houses: number[];
  /** Ground no road tile lies under: x0, z0, x1, z1 in tens of metres. */
  pads: number[];
  /** [kind, x, z, the way out of town in degrees, metres closed to the left, to the right] */
  stops: number[][];
  /** Freight cars on the railroads' last yards: [x, z, degrees, height of the track]. */
  trains: number[][];
  /** The freeways' last bridges: [x, z, the way out of town in degrees, half the room under it, and how far right of the middle its rows of piers stand]. */
  portals: number[][];
  /** x and z of what would grow on a street or against a building, where a wall runs close round a corner: nothing grows there. */
  bare: number[][];
}

/** The kinds of wall. */
export const [TRACT, SOUND, FENCE, NONE] = [0, 1, 2, 3];
/** The kinds of closure: across a big street, a small one, a drive, and a freeway behind its last bridge. */
export const [BIG, SMALL, DRIVE, FREEWAY] = [0, 1, 2, 3];
/** How high each kind of wall is (metres): 6 ft and its cap, 14 ft beside a freeway, 8 ft of screened fence. */
export const WALL_H = [1.93, 4.3, 2.44, 0];
/** Half a block wall's thickness. */
export const WALL_HALF = 0.1;
/** Nobody gets over a wall: Lou jumps 5 ft and pulls himself up another 2, and past it nothing is solid. */
export const SOLID_TOP = 7;
/** A pilaster every 20 ft. */
export const PIER_M = 6.096;

/** The same whole number in, the same fraction out. */
export function roll(seed: number, k = 0): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export type P2 = readonly [number, number];
/** One straight piece of wall: its ends on the middle line, and how far along the wall the first one is. */
export interface WallPiece {
  kind: number;
  /** Which wall it is of: one colour from end to end. */
  wall: number;
  a: P2;
  b: P2;
  from: number;
  len: number;
  /** A step off the line at either end, a metre to the left (to the houses), so that the pieces of a bend meet. */
  na: P2;
  nb: P2;
}

export const pointsOf = (flat: readonly number[], at = 0): P2[] => {
  const out: P2[] = [];
  for (let i = at; i + 1 < flat.length; i += 2) out.push([flat[i], flat[i + 1]]);
  return out;
};
/** For each point of a line, a step of one metre to its left, longer in a bend so that the sides stay straight (no more than 2.2). */
export function lefts(pts: readonly P2[]): P2[] {
  const n = pts.length;
  const closed = n > 3 && Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 0.05;
  const dir = (i: number): P2 => {
    const [p, q] = [pts[i], pts[i + 1]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  };
  return pts.map((_, i) => {
    const u = i ? dir(i - 1) : closed ? dir(n - 2) : dir(0);
    const v = i < n - 1 ? dir(i) : closed ? dir(0) : dir(n - 2);
    const [x, z] = [u[1] + v[1], -u[0] - v[0]];
    const l = Math.hypot(x, z);
    if (l < 1e-6) return [v[1], -v[0]];
    const k = Math.min(2.2, 2 / Math.max(0.01, l)) / l; // half the bend's cosine is l / 2
    return [x * k, z * k];
  });
}

/** Longer pieces than this are cut, so that each lies in one square, or nearly. */
const PIECE_M = 240;
export function wallPieces(file: EdgeFile): WallPiece[] {
  const out: WallPiece[] = [];
  file.walls.forEach((w, wall) => {
    const pts = pointsOf(w, 1);
    const off = lefts(pts);
    let from = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [p, q] = [pts[i], pts[i + 1]];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const n = Math.ceil(len / PIECE_M);
      const u: P2 = [(q[1] - p[1]) / len, -(q[0] - p[0]) / len];
      const at = (k: number): P2 => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      for (let k = 0; k < n; k++) out.push({ kind: w[0], wall, a: at(k), b: at(k + 1), from: from + (len * k) / n, len: len / n, na: k ? u : off[i], nb: k === n - 1 ? off[i + 1] : u });
      from += len;
    }
  });
  return out;
}

/** A closure, its middle on the line it closes. */
export interface Stop {
  kind: number;
  x: number;
  z: number;
  /** The way out of town, and to the right of one who drives out. */
  u: P2;
  r: P2;
  left: number;
  right: number;
}
export const stopsOf = (file: EdgeFile): Stop[] =>
  file.stops.map(([kind, x, z, deg, left, right]) => {
    const a = (deg * Math.PI) / 180;
    return { kind, x, z, u: [Math.sin(a), -Math.cos(a)] as const, r: [Math.cos(a), Math.sin(a)] as const, left, right };
  });

/** What a piece of a closure is; the numbers are bits, for the shader that shows one of them (edgeKit.ts). */
export const [BOARD, SIGN, DRUM, RAIL, AHEAD, DIRT] = [1, 2, 4, 8, 16, 32];
export interface StopPart {
  what: number;
  x: number;
  z: number;
  /** Turned so that its face looks into town: the way it faces out, in radians the way three.js turns things. */
  yaw: number;
  size: number;
}
/** How far apart the 8 ft barricades stand, and the 20 ft concrete rails behind them. */
const BOARD_M = 2.75;
const RAIL_M = 6.1;
/** Where the row of concrete rail stands behind the barricades. */
export const RAIL_BACK_M = 1.5;
export function stopParts(s: Stop, seed: number): StopPart[] {
  const out: StopPart[] = [];
  const yaw = Math.atan2(s.u[0], s.u[1]) + Math.PI;
  const mid = (s.right - s.left) / 2;
  const width = s.left + s.right;
  const put = (what: number, along: number, across: number, turn = 0, size = 1): void => {
    out.push({ what, x: s.x + s.u[0] * along + s.r[0] * (mid + across), z: s.z + s.u[1] * along + s.r[1] * (mid + across), yaw: yaw + turn, size });
  };
  const row = (step: number, half: number): number[] => {
    const n = Math.max(1, Math.round((width - half) / step));
    return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * Math.min(step, (width - half * 2) / Math.max(1, n - 1) || step));
  };
  const jog = (k: number, m: number): number => (roll(seed, k) - 0.5) * 2 * m;
  if (s.kind === DRIVE) {
    for (const x of row(3.1, 1.5)) put(RAIL, 0, x, 0, 0.5);
    return out;
  }
  const boards = row(BOARD_M, 1.3);
  boards.forEach((x, i) => put(BOARD, jog(i, 0.12), x, jog(i + 40, 0.05)));
  // a sign over the middle of each way: on a wide street one to a carriageway
  const signs = width > 17 ? [-width / 4, width / 4] : [0];
  for (const at of signs) put(SIGN, -0.1, boards.reduce((m, x) => (Math.abs(x - at) < Math.abs(m - at) ? x : m), boards[0]));
  if (s.kind === SMALL) {
    for (const e of [-1, 1]) put(DRUM, -2.6, e * (width / 2 - 1), 0);
    return out;
  }
  for (const x of row(RAIL_M, 3.05)) put(RAIL, RAIL_BACK_M, x);
  // drums that lead the lanes off, in a line from the right curb across
  const n = Math.max(4, Math.round(width / 3.6));
  for (let i = 0; i < n; i++) put(DRUM, -4.5 - 3.2 * Math.abs(i - (n - 1) / 2) + jog(i + 80, 0.25), (i - (n - 1) / 2) * ((width - 2.4) / (n - 1)) + jog(i + 90, 0.2), 0);
  if (s.kind === BIG) {
    put(AHEAD, -52, width / 2 - 1.6);
    // what the street is dug up for
    for (let i = 0; i < 3; i++) put(DIRT, 5.4 + jog(i + 20, 0.7), (i - 1) * width * 0.31 + jog(i + 24, 1.2), roll(seed, i + 28) * 6.28, 0.8 + roll(seed, i + 32) * 0.5);
  }
  return out;
}

/** Walls nobody drives through: [ax, az, bx, bz, half the thickness, foot and top at a, foot and top at b] (world/raisedRoads.ts). */
export function stopSolid(s: Stop): number[] {
  const at = (across: number, along: number): number[] => [s.x + s.r[0] * across + s.u[0] * along, s.z + s.r[1] * across + s.u[1] * along];
  const deep = s.kind === BIG || s.kind === FREEWAY ? 0.95 : 0.3; // (the barricades and the concrete rail behind them, in one)
  return [...at(-s.left, deep - 0.3), ...at(s.right, deep - 0.3), deep, 0, 1.5, 0, 1.5];
}

export interface Plant { x: number; z: number; r: number; seed: number }
export interface Palm { x: number; z: number; h: number; seed: number }
export interface Pier { x: number; z: number; yaw: number; wall: number }

/** The strip of gravel before a wall, from its face (metres), and how far out what grows in it stands. */
export const GRAVEL_M = 2.1;
const PLANT_AT = 1.15;
/** Out of the way of what closes a street: that is where the street came through. */
function nearStop(stops: readonly Stop[]): (x: number, z: number, room: number) => boolean {
  const cells = new Map<string, Stop[]>();
  for (const s of stops) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const k = `${Math.floor(s.x / 80) + i},${Math.floor(s.z / 80) + j}`;
    cells.set(k, [...(cells.get(k) ?? []), s]);
  }
  return (x, z, room) => !!cells.get(`${Math.floor(x / 80)},${Math.floor(z / 80)}`)?.some((s) => {
    const [dx, dz] = [x - s.x, z - s.z];
    const along = dx * s.u[0] + dz * s.u[1];
    const across = dx * s.r[0] + dz * s.r[1];
    return along > -14 && along < 22 && across > -s.left - room && across < s.right + room;
  });
}

/** What grows in the gravel before the walls: a bush, an agave or a tuft every 20 ft or so, a palm every 80 to 100. */
export function planting(pieces: readonly WallPiece[], stops: readonly Stop[], bare: readonly number[][] = []): { plants: Plant[]; palms: Palm[]; piers: Pier[] } {
  const plants: Plant[] = [];
  const palms: Palm[] = [];
  const piers: Pier[] = [];
  const closed = nearStop(stops);
  let n = 0;
  for (const p of pieces) {
    if (p.kind === FENCE || p.kind === NONE) continue;
    const [dx, dz] = [(p.b[0] - p.a[0]) / p.len, (p.b[1] - p.a[1]) / p.len];
    const at = (s: number, out: number): P2 => [p.a[0] + dx * s - dz * out, p.a[1] + dz * s + dx * out]; // (the street is on the right)
    if (p.kind === TRACT) {
      for (let k = Math.ceil(p.from / PIER_M - 1e-6); k * PIER_M < p.from + p.len; k++) {
        const [x, z] = at(k * PIER_M - p.from, 0);
        piers.push({ x, z, yaw: Math.atan2(-dz, dx), wall: p.wall });
      }
    }
    // (not in a bend: what is a yard from this piece of the wall could stand in the next one)
    for (let s = 1.6 + roll(++n, 1) * 3; s < p.len - 1.6; s += 4.2 + roll(n, 2) * 4.6) {
      n++;
      const seed = Math.floor(roll(n, 3) * 1e6);
      const big = p.kind === TRACT && roll(n, 4) < 0.21;
      const [x, z] = at(s, big ? PLANT_AT + 0.1 : PLANT_AT - 0.25 + roll(n, 5) * 0.5);
      if (closed(x, z, 1.2) || bare.some((q) => Math.abs(q[0] - x) < 0.6 && Math.abs(q[1] - z) < 0.6)) continue;
      if (big) palms.push({ x, z, h: 8 + roll(n, 6) * 6.5, seed });
      else if (p.kind === TRACT || roll(n, 7) < 0.45) plants.push({ x, z, r: 0.42 + roll(n, 8) * 0.42, seed });
    }
  }
  return { plants, palms, piers };
}

export interface House {
  x: number;
  z: number;
  deg: number;
  seed: number;
}
export function housesOf(file: EdgeFile): House[] {
  const out: House[] = [];
  let [x, z] = [0, 0];
  for (let i = 0; i < file.houses.length; i += 3) {
    x += file.houses[i];
    z += file.houses[i + 1];
    out.push({ x: x / 2, z: z / 2, deg: file.houses[i + 2], seed: i / 3 + 1 });
  }
  return out;
}

/** Everything is shared out over squares this wide: near enough a mile. Each is a district of its own. */
export const SQUARE_M = 1600;
export interface Square {
  id: string;
  i: number;
  j: number;
  /** The middle, world metres. */
  x: number;
  z: number;
  walls: WallPiece[];
  lanes: P2[][];
  yards: P2[][];
  houses: House[];
  palms: Palm[];
  pads: number[][];
  trains: number[][];
  portals: number[][];
  stops: Stop[];
}
export interface EdgeCity {
  squares: Square[];
  plants: Plant[];
  palms: Palm[];
  piers: Pier[];
  stops: Stop[];
  houses: House[];
}
/** The pieces of a line that lie in one square, by the middles of its stretches. */
function shareOut(line: readonly number[], to: (x: number, z: number) => P2[][]): void {
  const pts = pointsOf(line);
  let list: P2[][] | null = null;
  let run: P2[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const mine = to((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    if (mine !== list) {
      run = [pts[i]];
      mine.push(run);
      list = mine;
    }
    run.push(pts[i + 1]);
  }
}
export function edgeCity(file: EdgeFile): EdgeCity {
  const squares = new Map<string, Square>();
  const at = (x: number, z: number): Square => {
    const [i, j] = [Math.floor(x / SQUARE_M), Math.floor(z / SQUARE_M)];
    const id = `edge-city-${i}-${j}`;
    let s = squares.get(id);
    if (!s) squares.set(id, (s = { id, i, j, x: (i + 0.5) * SQUARE_M, z: (j + 0.5) * SQUARE_M, walls: [], lanes: [], yards: [], houses: [], palms: [], pads: [], trains: [], portals: [], stops: [] }));
    return s;
  };
  const pieces = wallPieces(file);
  for (const p of pieces) at((p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2).walls.push(p);
  for (const l of file.lanes) shareOut(l, (x, z) => at(x, z).lanes);
  for (const l of file.yards) shareOut(l, (x, z) => at(x, z).yards);
  const houses = housesOf(file);
  for (const h of houses) at(h.x, h.z).houses.push(h);
  for (let i = 0; i < file.pads.length; i += 4) {
    const p = file.pads.slice(i, i + 4).map((v) => v * 10);
    at((p[0] + p[2]) / 2, (p[1] + p[3]) / 2).pads.push(p);
  }
  for (const t of file.trains) at(t[0], t[1]).trains.push(t);
  for (const p of file.portals) at(p[0], p[1]).portals.push(p);
  const stops = stopsOf(file);
  for (const s of stops) at(s.x, s.z).stops.push(s);
  const grown = planting(pieces, stops, file.bare);
  for (const p of grown.palms) at(p.x, p.z).palms.push(p);
  return { squares: [...squares.values()].sort((a, b) => (a.id < b.id ? -1 : 1)), ...grown, stops, houses };
}
