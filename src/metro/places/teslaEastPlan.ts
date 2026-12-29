// The Tesla store at 3250 East Sahara Avenue (teslaEast.ts), numbers only: its outline on the map, and the way its front looks (south, to the avenue).
export const TESLA_EAST = {
  origin: { x: 6213.16, z: -3327.77 },
  yaw: 0.2953,
  /** Half the width of the front, how deep the house is behind it, and the wing: from how far behind the front, and how far it stands out on the right. */
  half: 15.22,
  deep: 35.2,
  wing: { from: 13.6, out: 6.8, deep: 32.4 },
  /** The porch: how far the glass stands behind the pillars. */
  porch: 3.2,
  door: 2.4,
} as const;
