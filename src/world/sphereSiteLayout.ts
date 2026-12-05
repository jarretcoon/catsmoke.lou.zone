// The Sphere's site in numbers: the layout constants sphere.ts and sphereDistrict.ts build from, the three freestanding totems and the
// Venetian Expo's corner wall sign, and the clearance test scripts/unit.mjs runs on them. Plain syntax and no imports (node strips the
// types when the unit tests load this file), so it is the one place the roads, the lots and the signs agree on where things are.
//
// Where the signs come from: Clark County's Zoning Commission staff report for application UC-23-0501 (Venetian Venue Propco, LLC,
// applicant MSG Las Vegas, LLC; agenda 10/4/2023, a comprehensive sign package for Sphere Las Vegas). It gives each freestanding
// sign's size and the general area it stands in, never an x, y: "3 freestanding signs along the northern and eastern portions of the
// property, one in the northwest portion, one in the northern portion and another in the east-central portion", the closest "more
// than 60 feet away from Sands Avenue", "placed to be more accessible to pedestrians within the site" and "orientated to slow speed
// internal drives". So the sizes below are the county's and the exact spots are DERIVED here from the roads, lots and walkways this
// game's site has (the Sphere is 1:3 here; streets and signs stay life size).

export type V2 = [number, number];

export const FT = 0.3048;

// ---------------------------------------------------------------- the site (game metres, x east, z south)
export const CX = 197;
export const CZ = -355;
/** Koval Ln jogs: KOVAL_N down the Sphere's west side, KOVAL_X (back-of-house's Koval Ln) from the Expo south. */
export const KOVAL_X = 186;
export const KOVAL_N = 147;
export const SANDS_Z = -407;
export const SANDS_HALF = 12;
export const MAN_X = 291;
export const WEST_Z = -280;
export const MINOR_HALF = 6;
export const BAY = { x0: 203, x1: 333, z0: -550, z1: -180 };
/** Koval Ln: back-of-house's road takes over at this z. */
export const KOVAL_JOIN_Z = -295;

/** Koval Ln's centreline control points: Sands' south edge, down the Sphere's west side, the jog east north of the Expo, then south. */
export const KOVAL_CTRL: V2[] = [
  [KOVAL_N, SANDS_Z + SANDS_HALF - 1],
  [KOVAL_N, -338],
  [KOVAL_N + 4, -326],
  [KOVAL_N + 14, -317],
  [KOVAL_N + 26, -309],
  [KOVAL_N + 35, -302],
  [KOVAL_X, KOVAL_JOIN_Z],
  [KOVAL_X, -280],
];

/** The Venetian Expo's hall (sphereDistrict.ts buildExpo). */
export const EXPO = { x0: 142, x1: 176, z0: -292, z1: -240, h: 16 };

// ---------------------------------------------------------------- what the county document gives
/** The freestanding sign: "about 18.5 feet tall and 3.8 feet wide", black satin aluminium cabinet with white trim, internally lit. */
export const TOTEM = {
  w: 3.8 * FT, // 1.16 m
  h: 18.5 * FT, // 5.64 m
  d: 0.46, // not in the document: a cabinet this slim is about 1.5 ft deep
  /** the Sphere logo at the top: 0.5 ft tall */
  logoH: 0.5 * FT,
  /** the animated LED video board: 8.5 ft tall and 3.5 ft wide */
  boardH: 8.5 * FT, // 2.59 m
  boardW: 3.5 * FT, // 1.07 m
  /** directions and a map: 2.5 ft tall, 3 to 3.5 ft wide */
  mapH: 2.5 * FT, // 0.76 m
  mapW: 3.25 * FT,
  /** the closest one is "more than 60 feet away from Sands Avenue" */
  minFromSands: 60 * FT, // 18.3 m
};
/** Heights of the parts, bottom to top, in metres (they add up to 18.5 ft: 4.5 base, 2.5 map, 1 gap, 8.5 board, 0.5 gap, 0.5 logo, 1 cap). */
export const TOTEM_Y = {
  mapY0: 4.5 * FT,
  boardY0: 8 * FT,
  logoY0: 17 * FT,
};

/** The off-site animated wall sign on the Venetian Expo, where the pedestrian bridge meets it: wraps the corner, 32 ft along one wall and
 *  36 ft along the other, 18.5 ft tall, its bottom 12.3 ft above the ground (its top 30.8 ft), over a ground-level Expo entrance. */
export const EXPO_SIGN = {
  /** the hall's north-west corner: its north wall faces the Koval jog, its west wall the back-of-house side */
  corner: [EXPO.x0, EXPO.z0] as V2,
  bottom: 12.3 * FT, // 3.75 m
  h: 18.5 * FT, // 5.64 m
  /** along the north wall, from the corner east */
  northLen: 36 * FT, // 10.97 m
  /** along the west wall, from the corner south */
  westLen: 32 * FT, // 9.75 m
};

// ---------------------------------------------------------------- the three totems
export interface Totem {
  id: string;
  /** which portion of the property the county puts it in */
  area: 'northwest' | 'north' | 'east-central';
  /** where it stands (cabinet centre) */
  x: number;
  z: number;
  /** the face's yaw (0 faces south, Math.PI north): they all face along a walkway */
  yaw: number;
  /** what it stands on, for the notes */
  on: string;
}

export const TOTEMS: Totem[] = [
  // north-west: the walkway between Wynn's employee garage and the Sphere's west plaza, inside from Sands and the Koval crosswalk
  { id: 'northwest', area: 'northwest', x: 173, z: -374, yaw: Math.PI, on: 'the walkway between the Wynn garage and the Sphere plaza' },
  // north: the middle of the Sands frontage, set well back, on the dark paving that leads to the Plaza Entry
  { id: 'north', area: 'north', x: 226, z: -374, yaw: Math.PI, on: 'the Plaza Entry approach, north of the security tents' },
  // east-central: the pedestrian path between the Plaza Entry, Lot A and the rideshare lot
  { id: 'east-central', area: 'east-central', x: 247, z: -333, yaw: 0, on: 'the walkway between Lot A and the rideshare lot' },
];

// ---------------------------------------------------------------- what the totems must stay clear of
/** A road: centreline points and half the asphalt width (Koval's real curve stays within a metre or two of its control polyline). */
export interface Lane {
  name: string;
  pts: V2[];
  half: number;
}
export const LANES: Lane[] = [
  { name: 'Koval Ln', pts: KOVAL_CTRL, half: MINOR_HALF },
  { name: 'Sands Ave', pts: [[40, SANDS_Z], [BAY.x1 + 80, SANDS_Z]], half: SANDS_HALF },
  { name: 'Manhattan St', pts: [[MAN_X, SANDS_Z + SANDS_HALF], [MAN_X, BAY.z1]], half: MINOR_HALF },
  { name: 'Westchester Dr', pts: [[KOVAL_X + 4.6, WEST_Z], [MAN_X - MINOR_HALF, WEST_Z]], half: MINOR_HALF },
];

export interface Rect {
  name: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
const EX = CX + 26; // the east Plaza Entry
const AX0 = EX + 28;
const AX1 = MAN_X - MINOR_HALF - 4.5;
const RX0 = CX + 22;
const RZ1 = WEST_Z - MINOR_HALF - 3.5;
/** Drive surfaces inside the site: the lots' aisles and the rideshare lanes (cars come and go over the whole rectangle). */
export const DRIVES: Rect[] = [
  { name: 'Lot A', x0: AX0, x1: AX1, z0: -387, z1: -326 },
  { name: 'rideshare lanes', x0: RX0, x1: AX1, z0: -322, z1: RZ1 },
  { name: 'service yard', x0: KOVAL_X + 9, x1: RX0 - 2, z0: CZ + 41, z1: RZ1 },
  { name: 'Lot D', x0: KOVAL_X + 12, x1: MAN_X - MINOR_HALF - 26, z0: WEST_Z + MINOR_HALF + 4, z1: -245 },
];
/** The big things on the site the totems must not touch: the garage, the Plaza Entry's pavilion, the screening tents, the Sphere's foot. */
export const BLOCKS: Rect[] = [
  { name: 'Wynn garage', x0: KOVAL_N + 9, x1: CX - 28, z0: SANDS_Z + SANDS_HALF + 4.5, z1: CZ - 10 },
  { name: 'Plaza Entry pavilion and canopy', x0: EX - 5.5, x1: EX + 8, z0: CZ - 11, z1: CZ + 11 },
  { name: 'north screening tent', x0: EX + 14 - 3, x1: EX + 14 + 3, z0: CZ - 14 - 3, z1: CZ - 14 + 3 },
  { name: 'south screening tent', x0: EX + 14 - 3, x1: EX + 14 + 3, z0: CZ + 14 - 3, z1: CZ + 14 + 3 },
  { name: 'security queue', x0: EX + 17, x1: EX + 28, z0: CZ - 7, z1: CZ + 5 },
  { name: 'Venetian Expo', x0: EXPO.x0, x1: EXPO.x1, z0: EXPO.z0, z1: EXPO.z1 },
];
/** The Sphere's skin where it leaves the ground floor (sphere.ts SKIN_R0): above 5 m it bulges out over the plaza, so a sign keeps 3 m off
 *  this line; the violet ring on the paving is at 33.6. */
export const SPHERE_FOOT = 25.2;

// ---------------------------------------------------------------- crosswalks and street lamps (no lamp pole stands on a road or a crosswalk)
/** back-of-house's Koval Ln, from the jog (KOVAL_JOIN_Z) south, is a 9 m service road: its asphalt is this far either side of x KOVAL_X. */
export const BOH_KOVAL_HALF = 4.5;
export const LANES_SOUTH: Lane[] = [{ name: 'Koval Ln (back-of-house run)', pts: [[KOVAL_X, KOVAL_JOIN_Z - 1], [KOVAL_X, -180]], half: BOH_KOVAL_HALF }];

/** A zebra crossing: bars 0.6 m wide, 1.2 m apart, `span` metres of them, each 3.2 m long (sphereDistrict.ts bars()). */
export interface Crosswalk {
  name: string;
  x: number;
  z: number;
  /** the way the bars are laid side by side */
  along: 'x' | 'z';
  span: number;
}
export const CROSSWALKS: Crosswalk[] = [
  { name: 'Koval at Sands', x: KOVAL_N, z: SANDS_Z + SANDS_HALF + 2.5, along: 'x', span: 8.4 },
  { name: 'Sands, west leg', x: KOVAL_N - 7.5, z: SANDS_Z - 1.6, along: 'z', span: 22 },
  { name: 'Manhattan at Sands', x: MAN_X, z: SANDS_Z + SANDS_HALF + 2.5, along: 'x', span: 10.8 },
  { name: 'Sands, east leg', x: MAN_X + 9.5, z: SANDS_Z, along: 'z', span: 22 },
  { name: 'Westchester at Koval', x: KOVAL_X + 7.4, z: WEST_Z, along: 'z', span: 10.8 },
  { name: 'Westchester at Manhattan', x: MAN_X - 9.5, z: WEST_Z, along: 'z', span: 10.8 },
];
/** The ground a crossing's bars cover. */
export function crosswalkRect(c: Crosswalk): Rect {
  const long = Math.floor(c.span / 1.2) * 0.6 + 0.3;
  return c.along === 'x'
    ? { name: c.name, x0: c.x - long, x1: c.x + long, z0: c.z - 1.6, z1: c.z + 1.6 }
    : { name: c.name, x0: c.x - 1.6, x1: c.x + 1.6, z0: c.z - long, z1: c.z + long };
}

/** Where a street lamp stands (the pole's foot) and which way its arm points (a rotation about y; cobra heads reach +x at 0). */
export interface Lamp {
  /** which road it lights, for the notes */
  on: string;
  x: number;
  z: number;
  rot: number;
}
/** How far a cobra pole's foot may reach from its centre (the lot light's 0.6 m plinth is the widest). */
export const LAMP_FOOT = 0.3;
/** Sands Ave's lamps stand this far from its centreline: a metre outside the asphalt. */
export const SANDS_LAMP_OFFSET = SANDS_HALF + 1.0;

/** Sands Ave's lamps: every 34 m along both sides from d 50 (d = metres from the Strip crossing, x 40), skipping 10 m either side of the two side streets. */
export function sandsLamps(dKoval: number, dMan: number, dEnd: number): Lamp[] {
  const out: Lamp[] = [];
  for (let d = 50; d < dEnd; d += 34) {
    if (Math.abs(d - dKoval) < 10 || Math.abs(d - dMan) < 10) continue;
    for (const side of [-1, 1]) out.push({ on: 'Sands Ave', x: 40 + d + side * 8, z: SANDS_Z + side * SANDS_LAMP_OFFSET, rot: side * (Math.PI / 2) });
  }
  return out;
}
/** Manhattan St's lamps: its east verge, every 34 m from 30 m south of Sands. */
export function manhattanLamps(): Lamp[] {
  const out: Lamp[] = [];
  for (let z = SANDS_Z + 30; z < BAY.z1 - 5; z += 34) out.push({ on: 'Manhattan St', x: MAN_X + MINOR_HALF + 0.8, z, rot: Math.PI });
  return out;
}
/** Koval Ln beside the Wynn garage (two on its east verge) and the one at the jog, on the west sidewalk (the Expo's apron), its arm reaching over the road. */
export function kovalLamps(): Lamp[] {
  const east = KOVAL_N + MINOR_HALF + 0.8;
  return [
    { on: 'Koval Ln', x: east, z: SANDS_Z + 34, rot: Math.PI },
    { on: 'Koval Ln', x: east, z: SANDS_Z + 68, rot: Math.PI },
    { on: 'Koval Ln (jog)', x: KOVAL_X - BOH_KOVAL_HALF - 1.9, z: KOVAL_JOIN_Z + 6, rot: 0 },
  ];
}
/** Westchester Dr's lamps: its south verge, every 34 m from 20 m east of Koval. */
export function westchesterLamps(): Lamp[] {
  const out: Lamp[] = [];
  for (let x = KOVAL_X + 20; x < MAN_X - 10; x += 34) out.push({ on: 'Westchester Dr', x, z: WEST_Z + MINOR_HALF + 0.8, rot: Math.PI / 2 });
  return out;
}
/** Back-of-house's Koval Ln lamps (backOfHouse.ts): its east verge every 36 m from z -282 to the south end, none within 14 m of z 0. Westchester Dr crosses the
 *  road at z -280, so the lamp that fell at z -282 stood in its lane, just past the crossing; it now stands on the corner, on Westchester's south footway
 *  (clear of the asphalt, the crossing and the kerbs), its arm still reaching over Koval Ln, so the junction keeps its light. */
export const KOVAL_EAST_LAMP_X = KOVAL_X + 5.4;
export function kovalEastLampBlocked(z: number): boolean {
  return Math.abs(z - WEST_Z) < MINOR_HALF + 3.5;
}
export function kovalEastLamps(zEnd = 430): Lamp[] {
  const out: Lamp[] = [];
  for (let z = -282; z < zEnd; z += 36) {
    if (Math.abs(z) < 14) continue;
    out.push({ on: 'Koval Ln (back-of-house run)', x: KOVAL_EAST_LAMP_X, z: kovalEastLampBlocked(z) ? WEST_Z + MINOR_HALF + 0.8 : z, rot: Math.PI });
  }
  return out;
}
/** The Venetian Expo's apron lights on Koval's west kerb: lot lights every 8 m. */
export function expoApronLamps(): Lamp[] {
  const out: Lamp[] = [];
  for (let z = -276; z < -244; z += 8) out.push({ on: 'Expo apron', x: EXPO.x1 + 2.6, z, rot: 0 });
  return out;
}
/** Every street lamp the district's roads own (the roads run from Sands Ave to the south end of the bay). */
export function streetLamps(): Lamp[] {
  const dK = KOVAL_N - 40;
  const dM = MAN_X - 40;
  const dEnd = BAY.x1 + 2 - 40;
  return [...sandsLamps(dK, dM, dEnd), ...manhattanLamps(), ...kovalLamps(), ...westchesterLamps(), ...kovalEastLamps(BAY.z1), ...expoApronLamps()];
}
/** What a lamp's foot stands on, if anything bad: a road lane (its asphalt) or a crossing. Null when it stands clear. */
export function lampConflict(l: Lamp): string | null {
  for (const lane of [...LANES, ...LANES_SOUTH]) {
    if (laneGap(lane, l.x, l.z) < LAMP_FOOT) return lane.name;
  }
  const foot: Rect = { name: 'lamp', x0: l.x - LAMP_FOOT, x1: l.x + LAMP_FOOT, z0: l.z - LAMP_FOOT, z1: l.z + LAMP_FOOT };
  for (const c of CROSSWALKS) if (rectGap(foot, crosswalkRect(c)) <= 0) return `the crossing ${c.name}`;
  return null;
}

// ---------------------------------------------------------------- the clearance test
function segDist(px: number, pz: number, a: V2, b: V2): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2));
  return Math.hypot(a[0] + dx * t - px, a[1] + dz * t - pz);
}
/** Distance from a point to the nearest asphalt edge of a lane (negative inside it). */
export function laneGap(l: Lane, x: number, z: number): number {
  let m = Infinity;
  for (let i = 0; i < l.pts.length - 1; i++) m = Math.min(m, segDist(x, z, l.pts[i], l.pts[i + 1]));
  return m - l.half;
}
/** Gap between two axis-aligned rectangles (0 when they touch or overlap). */
export function rectGap(a: Rect, b: Rect): number {
  const dx = Math.max(a.x0 - b.x1, b.x0 - a.x1, 0);
  const dz = Math.max(a.z0 - b.z1, b.z0 - a.z1, 0);
  return Math.hypot(dx, dz);
}
/** The cabinet's footprint on the ground (its faces point along z, so it is w wide in x and d deep in z). */
export function totemRect(t: Totem): Rect {
  return { name: `totem ${t.id}`, x0: t.x - TOTEM.w / 2, x1: t.x + TOTEM.w / 2, z0: t.z - TOTEM.d / 2, z1: t.z + TOTEM.d / 2 };
}
/** The smallest gap from the cabinet to anything it must keep clear of, and what that is. */
export function totemClearance(t: Totem): { gap: number; what: string } {
  const r = totemRect(t);
  let best = { gap: Infinity, what: '' };
  const take = (gap: number, what: string) => {
    if (gap < best.gap) best = { gap, what };
  };
  // the cabinet's corners stand in for the cabinet against the roads
  for (const l of LANES) take(Math.min(...[[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]].map(([x, z]) => laneGap(l, x, z))), l.name);
  for (const d of DRIVES) take(rectGap(r, d), d.name);
  for (const k of BLOCKS) take(rectGap(r, k), k.name);
  take(Math.hypot(t.x - CX, t.z - CZ) - SPHERE_FOOT - Math.hypot(TOTEM.w, TOTEM.d) / 2, 'the Sphere');
  return best;
}
