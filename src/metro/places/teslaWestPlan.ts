// The Tesla store at 7077 West Sahara Avenue (teslaWest.ts), numbers only: its outline on the map, the way its front looks (north, to the avenue), and what stands out of the front.
export const TESLA_WEST = {
  origin: { x: -6674.62, z: -3191.43 },
  /** The way its front looks. */
  yaw: -3.11155,
  /** Half its width, and how deep it is. */
  half: 26.3,
  deep: 45.4,
  /** The white block with the name, and the dark front with the doors, in metres to the right of the middle and out of the front. */
  block: { u0: -3.8, u1: 4.15, out: 2.85 },
  entry: { u0: 4.15, u1: 12.95, out: 1.15 },
  door: 7.2,
} as const;
