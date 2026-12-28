// Where Neonopolis stands (450 Fremont Street), in the mall's own grid: u metres east along Fremont, v metres south across it, from the middle of the block. The
// outline and the courtyard are OpenStreetMap's (relation/18772105). What stands inside them is read off photographs: the high porch at the corner of 4th Street
// with the yellow basket of the Denny's under it, the way through to the courtyard, the round tower at Las Vegas Boulevard, the galleries, the tower of old signs.
export type P2 = readonly [number, number];

export const NEONOPOLIS = {
  id: 'hero-neonopolis',
  zone: 'Neonopolis',
  origin: { x: 2865, z: -6110 },
  /** The mall's angle (fremontPlan.ts). */
  yaw: Math.atan2(-0.4678, 0.8838),
  site: { x0: 2796, x1: 2933, z0: -6202, z1: -6046 },
} as const;

/** Floors: the galleries, the porch's ceiling, the roof and the top of the wall round it. */
export const LEVEL = { one: 5.4, two: 10.4, porch: 12.2, roof: 16, top: 16.9 } as const;

/** The outline, from the porch round by 4th Street, Ogden Avenue and the Boulevard. */
export const RING: readonly P2[] = [
  [-47, 46.7], [-50.2, 42.3], [-52.9, 37.9], [-54.2, 33.6], [-55.3, 33.2], [-56.3, 32.9], [-60.3, 31.6], [-60.3, 15.1], [-57.1, 11], [-57.2, -2.5], [-57.5, -23.9], [-58, -71.8], [38.9, -70.2],
  [39.4, -47.1], [36.9, -40.5], [39.3, -33.1], [39.8, -10.8], [38, -10.6], [38.1, 0.7], [39.1, 13.7], [38.9, 24.4], [38.8, 31.8], [39.1, 35.4], [40, 37.7], [40.5, 40.2], [40.4, 43],
  [39.8, 45.7], [38.6, 48.2], [37, 50.5], [35, 52.3], [32.7, 53.7], [30.1, 54.7], [27.4, 55.1], [22.9, 54.6], [18.7, 52.6], [13.7, 48.7], [6.8, 46.3], [1.1, 47.3], [-7.6, 51.2],
  [-16.4, 54], [-28.7, 54.7], [-37.1, 52.3], [-43.5, 49.4],
];
/** The courtyard, open to the sky: its walls look inward. */
export const COURT: readonly P2[] = [
  [9.2, 27.8], [8.7, -24.5], [0.9, -32.9], [-5.5, -30.6], [-11.8, -26.6], [-17.3, -21], [-20.1, -15.4], [-22.3, -8.7], [-22.5, -2], [-21.4, 4.6], [-17.9, 11.8], [-14.4, 16.8], [-9.9, 21],
  [-4.7, 23.7], [2, 26.1],
];
/** The passage from the porch to the courtyard, under the upper floors. */
export const PASSAGE = { u0: -34, u1: -18, v0: -4, v1: 18 } as const;
/** The Boulevard's sidewalk runs under the upper floors: the shops' line. */
export const LINE = { west: -55, east: 35.5, north: -69 } as const;
export const DRUM = { u: 27.6, v: 40.9, r: 10.4 } as const;

const round = (u: number, v: number, r: number, a0: number, a1: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i) => {
  const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
  return [u + Math.cos(a) * r, v + Math.sin(a) * r] as const;
});
/** The walls toward Fremont Street, from the round tower to the passage. */
const FRONT: readonly P2[] = [[LINE.east, 34.2], ...round(DRUM.u, DRUM.v, DRUM.r, -36, 170, 20), [14, 42.7], [7.2, 42.5], [1.5, 43.5], [-7, 44], [-12.5, 42.5], [-16.3, 39], [-18, 34]];
const SPLIT = 0.3;

/** The ground floor, two bodies with the passage between them. */
export const GROUND: readonly (readonly P2[])[] = [
  [[SPLIT, -33], ...COURT.slice(3, 8), [-22.6, PASSAGE.v0], [PASSAGE.u0, PASSAGE.v0], [PASSAGE.u0, PASSAGE.v1], [LINE.west, PASSAGE.v1], [LINE.west, LINE.north], [SPLIT, LINE.north]],
  [[SPLIT, LINE.north], [LINE.east, LINE.north], ...FRONT, [-18, 12], ...COURT.slice(11), ...COURT.slice(0, 2), [SPLIT, -33]],
];
/** The two floors over it: over the passage too, and out over the sidewalks. */
export const UPPER: readonly (readonly P2[])[] = [
  [[SPLIT, -33], ...COURT.slice(3, 11), [-18, PASSAGE.v1], [-57.1, PASSAGE.v1], ...RING.slice(8, 12), [SPLIT, -71.1]],
  [[SPLIT, -71.1], ...RING.slice(12, 22), ...FRONT, [-18, PASSAGE.v1], ...COURT.slice(10), ...COURT.slice(0, 2), [SPLIT, -33]],
];
/** What the porch's roof covers. */
export const PORCH: readonly P2[] = [[-57.1, PASSAGE.v1], [-18, PASSAGE.v1], [-18, 34], [-16.3, 39], [-12.5, 42.5], [-7, 44], [-2, 43.8], [-2, 49], ...RING.slice(38), ...RING.slice(0, 8)];
/** Is a wall of a body only the seam to the other one? */
export const seam = (p: P2, q: P2): boolean => p[0] === SPLIT && q[0] === SPLIT;

/** The Denny's: a basket of yellow bands. */
export const DENNYS: readonly P2[] = [
  [-55.4, 21.4], [-46, 21], [-38.4, 21.4], [-37.6, 26], [-38.8, 31], [-37.4, 36], [-37.8, 40.6], [-40.8, 44], [-45, 44.2], [-49.2, 40.6], [-52.2, 36], [-54.6, 31], [-55.8, 26],
];
export const DENNYS_DOOR = { u: -37.4, v: 33.4 } as const;
/** The porch's columns. */
export const COLUMNS: readonly P2[] = [[-25, 50.4], [-39.6, 48.4], [-11, 48.4], [-57.6, 25], [-29.5, 33]];

/** The tower of old signs in the courtyard, the stage before it, the stair to the gallery (its top edge at v, going down to the south) and the galleries' width. */
export const TOWER = { u: -0.4, v: -22.6, r: 4.5, top: 24 } as const;
export const STAGE = { u: -3.4, v: -11.6, w: 7.6, d: 5, h: 0.72 } as const;
export const STAIR = { u: 7.45, half: 1.05, v: 2, n: 30, rise: LEVEL.one / 30, run: 0.3 } as const;
export const GALLERY = 2.3;
/** The sign of the Heart Attack Grill: its middle, and how far its bands stand out. */
export const HEART = { u: 5.4, v: 47.4, r: 3.5 } as const;

/** Where Lou can buy something: the door (u, v, y) and who sells. */
export const DOORS = {
  dennys: { u: -36.4, v: 33.4, y: 0, label: 'Denny’s (Neonopolis)', hint: 'pancakes, and a wedding chapel by the booths', catalog: 'neo-dennys' },
  heart: { u: 9.2, v: 45, y: 0, label: 'Heart Attack Grill souvenirs', hint: 'the grill is closed, the gowns are not', catalog: 'neo-heart' },
  eatery: { u: -10.6, v: 45.4, y: 0, label: 'International Eatery', hint: 'four countries, one counter', catalog: 'neo-eatery' },
  meow: { u: -13.9, v: -22.6, y: 0, label: 'Cat’s Meow', hint: 'karaoke. The name is a coincidence', catalog: 'neo-meow' },
  toys: { u: -20.4, v: -10.9, y: 0, label: 'The Toy Shack', hint: 'little cars nobody may steal', catalog: 'neo-toys' },
  axes: { u: 7.4, v: 19.6, y: 0, label: 'Axehole', hint: 'throwing axes, on purpose', catalog: 'neo-axes' },
  nerd: { u: 7.2, v: -8, y: LEVEL.one, label: 'The Nerd', hint: 'the bar upstairs: comics and bowling', catalog: 'neo-nerd' },
} as const;
