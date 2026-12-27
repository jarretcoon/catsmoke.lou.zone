// Allegiant Stadium in numbers: its place and axis, the oval of its shell and of its pale roof, how the shell leans, the ways in, the levels inside, and the
// space its inside takes out of the solid building. Pure: the outside (heroStadium), the inside (insideStadium), the table of insides and the tests read it.
//
// Its own frame: x towards Interstate 15, z towards the south end (so the big glass doors that look at the Strip are at -z), y up from the plaza. The oval is
// written as the few waves the mapped outline (way/691478555, 78 points) comes down to, 12 cm off it on average: the building is the same left and right.

/** The middle of the mapped oval (world metres), and its long axis: this far east of north. */
export const STADIUM_AT: readonly [number, number] = [-958.8, 2681.3];
const AXIS = (25.3 * Math.PI) / 180;
const [C, S] = [Math.cos(AXIS), Math.sin(AXIS)];
/** What turns the stadium's frame into the world's, for three.js (rotation.y). */
export const STADIUM_YAW = -AXIS;
export const toWorld = (x: number, z: number): [number, number] => [STADIUM_AT[0] + x * C - z * S, STADIUM_AT[1] + x * S + z * C];
export const toLocal = (wx: number, wz: number): [number, number] => {
  const [dx, dz] = [wx - STADIUM_AT[0], wz - STADIUM_AT[1]];
  return [dx * C + dz * S, dz * C - dx * S];
};
/** A direction round the building, clockwise from the glass doors (radians): 0 looks at the Strip, a quarter at the freeway. */
export const bearing = (x: number, z: number): number => Math.atan2(x, -z);
export const outOf = (t: number, r: number): [number, number] => [Math.sin(t) * r, -Math.cos(t) * r];
export const DEG = Math.PI / 180;

/** The rim, seen from straight above. */
export const shellR = (t: number): number => 134.16 - 0.18 * Math.cos(t) + 11.44 * Math.cos(2 * t) + 1.29 * Math.cos(4 * t) - 0.13 * Math.cos(8 * t);
/** The pale roof (way/1249542290). */
export const paleR = (t: number): number => 95.17 - 0.23 * Math.cos(t) + 10.54 * Math.cos(2 * t) + 0.9 * Math.cos(4 * t);

/** The rim's height over the plaza. (The map's 69 m is over the pit the field lies in, with the masts: six photos measured with the map's own marks give 46 to 53.) */
export const RIM = 50;
/** How far inside the rim the wall stands at a height: it leans out nearly all the way up, and its brow comes back in. */
export const leanIn = (y: number): number => (y < 45 ? 10 * (1 - Math.max(0, y) / 45) ** 1.35 : 1.5 * ((y - 45) / 5) ** 2);
export const wallR = (t: number, y: number): number => shellR(t) - leanIn(y);

// ---- inside ----------------------------------------------------------------------------------------------------------------------

/** The grass: 120 by 53 1/3 yards with its end zones, as half lengths. */
export const FIELD = { x: 24.38, z: 54.86, endZone: 9.14 } as const;
/** The levels: grass, the main concourse (the landing of the north steps), the club by the torch with the walk round behind the second tier. */
export const LEVEL = { field: 0.05, concourse: 6.5, club: 18 } as const;

/** Where the stands begin: a box round the sidelines with round corners. */
const PIT = { x: 36, z: 64, round: 24 } as const;
export function pitR(t: number): number {
  const [sx, cz] = [Math.abs(Math.sin(t)), Math.abs(Math.cos(t))];
  const flat = Math.min(PIT.x / Math.max(sx, 1e-9), PIT.z / Math.max(cz, 1e-9));
  const [ax, az] = [PIT.x - PIT.round, PIT.z - PIT.round];
  if (flat * sx <= ax || flat * cz <= az) return flat;
  const m = sx * ax + cz * az;
  return m + Math.sqrt(m * m - (ax * ax + az * az - PIT.round * PIT.round));
}
/** The wall round everything inside, upright. */
export const coreR = (t: number): number => shellR(t) - 16;
/** How far back from the grass a spot is, in the plan's metres: 0 at the wall round the field, BACK at the wall behind everything (and true metres beyond it). */
export const BACK = 70;
export const depthAt = (t: number, r: number): number => {
  const [a, z] = [pitR(t), coreR(t)];
  return r > z ? BACK + r - z : ((r - a) / (z - a)) * BACK;
};
export const radiusAt = (t: number, s: number): number => {
  const [a, z] = [pitR(t), coreR(t)];
  return s > BACK ? z + s - BACK : a + ((z - a) * s) / BACK;
};

/** The big glass doors: how far each way they go, their foot and their head. */
export const LANAI = { half: 16.5 * DEG, y0: 18, y1: 40.4 } as const;
/** The club floor behind them reaches this far each way. */
export const CLUB = { half: 26 * DEG } as const;

/** A way in: which way it looks, half its width, and the floor at its doors. The hall behind it goes straight in to the concourse. */
export interface Hall {
  readonly id: 'north' | 'east' | 'southeast' | 'southwest' | 'west';
  readonly t: number;
  readonly half: number;
  readonly y: number;
}
export const HALLS: readonly Hall[] = [
  { id: 'north', t: 0, half: 8, y: LEVEL.concourse },
  { id: 'east', t: 87 * DEG, half: 5, y: 0 },
  { id: 'southeast', t: 160 * DEG, half: 5, y: 0 },
  { id: 'southwest', t: 214 * DEG, half: 5, y: 0 },
  { id: 'west', t: 280 * DEG, half: 5, y: 0 },
];
/** How high the doors are, and the halls behind them. */
export const HALL_H = { door: 3.4, room: 4.4 } as const;
/** Where the concourse ends and the halls begin. */
export const CONCOURSE = { s0: 22.4, s1: 44, h: 4.7 } as const;
/** From the middle, along a hall: its doors, and where it meets the concourse. */
export const hallFront = (h: Hall): number => wallR(h.t, h.y);
export const hallBack = (h: Hall): number => radiusAt(h.t, CONCOURSE.s1);
/** A spot in a hall's own numbers: how far out along it, and how far to the right of its middle (looking out). */
export const inHall = (h: Hall, x: number, z: number): [number, number] => [x * Math.sin(h.t) - z * Math.cos(h.t), x * Math.cos(h.t) + z * Math.sin(h.t)];
export const fromHall = (h: Hall, d: number, c: number): [number, number] => [d * Math.sin(h.t) + c * Math.cos(h.t), -d * Math.cos(h.t) + c * Math.sin(h.t)];

// ---- the space it takes (insides.ts) ------------------------------------------------------------------------------------------------

type Room = readonly [x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, solids?: 'solids'];
type Pt = readonly [number, number];
/** The top of the rooms: the roof over them is the outside's. */
export const ROOM_TOP = 47.2;

/** An outline as strips of the map's own directions, each `deep` from north to south (the building lies askew to them): west, east, north and south end of each, from the middle. */
function strips(local: readonly Pt[], deep: number): Array<[number, number, number, number]> {
  const p = local.map(([x, z]): Pt => [x * C - z * S, x * S + z * C]);
  const [from, to] = [Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
  const n = Math.max(1, Math.round((to - from) / deep));
  const out: Array<[number, number, number, number]> = [];
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
    let [a, b] = [Infinity, -Infinity];
    const seen = (x: number): void => {
      a = Math.min(a, x);
      b = Math.max(b, x);
    };
    p.forEach(([x, z], k) => {
      const [u, w] = p[(k + 1) % p.length];
      if (z >= z0 && z <= z1) seen(x);
      for (const e of [z0, z1]) if (z > e !== w > e) seen(x + ((u - x) * (e - z)) / (w - z));
    });
    out.push([a, b, z0, z1]);
  }
  return out;
}

/** Every room of the stadium as boxes round its middle: the bowl with all that is behind it, the club out to its glass, and the five halls. */
export function stadiumRooms(): Room[] {
  const arc = (from: number, to: number, n: number, r: (t: number) => number): Pt[] => Array.from({ length: n + 1 }, (_, i) => outOf(from + ((to - from) * i) / n, r(from + ((to - from) * i) / n)));
  const rooms: Room[] = strips(arc(0, 2 * Math.PI, 180, (t) => coreR(t) + 0.4), 4).map(([a, b, z0, z1]) => [a, b, z0, z1, -0.3, ROOM_TOP]);
  const { half } = CLUB;
  const club = [...arc(-half, half, 24, (t) => wallR(t, LANAI.y0) - 0.5), ...arc(half, -half, 24, (t) => coreR(t) - 3)];
  for (const [a, b, z0, z1] of strips(club, 2.5)) rooms.push([a, b, z0, z1, LANAI.y0 - 0.6, LANAI.y1 + 1]);
  for (const h of HALLS) {
    const [front, core] = [hallFront(h), coreR(h.t) - 1.5];
    const box = (to: number): Pt[] => [fromHall(h, core, -h.half), fromHall(h, core, h.half), fromHall(h, to, h.half), fromHall(h, to, -h.half)];
    for (const [a, b, z0, z1] of strips(box(front + 0.05), 1)) rooms.push([a, b, z0, z1, h.y ? h.y - 0.3 : 0.02, h.y + HALL_H.door]);
    // (the wall's solids are a stair of boxes: a little more of them goes, or their corners stand in the doorway)
    for (const [a, b, z0, z1] of strips(box(front + 1.6), 1)) rooms.push([a, b, z0, z1, h.y + 0.02, h.y + HALL_H.door, 'solids']);
  }
  return rooms;
}
