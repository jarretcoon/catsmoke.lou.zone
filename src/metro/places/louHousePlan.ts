// The house Lou can buy in Paradise Palms (louHouse.ts, src/world/louHouseRooms.ts), numbers only: one of the neighborhood's own 1962 plans (three bedrooms in the drawing, two baths, a
// carport), on a lot of Ottawa Drive. u: metres to the right of the middle of its front, seen from the street; v: out of the front, toward the street.
export const HOUSE = {
  origin: { x: 3934.3, z: -916 },
  /** The lot, world metres: x0, x1, z0, z1. */
  lot: [3921.8, 3946.2, -945.6, -905.4],
  u0: -10.4,
  u1: 2.6,
  back: -11.4,
  thick: 0.16,
  /** The top of the walls, the roof's height at its side edges and at the ridge, how thick it is. */
  wall: 2.3,
  eave: 2.75,
  ridge: { u: -3.9, y: 3.85 },
  reach: 7.5,
  roof: 0.2,
  front: 1.2,
  behind: 1.8,
  door: { u: -4.3, half: 0.5, h: 2.1 },
  /** The big glass at the back, and the pane of it that slides. */
  glass: { u0: -2.5, u1: 2.1, slide: [-2.5, -0.9], h: 2.15 },
  carport: { u0: 2.6, u1: 9.9, v0: -0.8, v1: -6.9, h: 2.42 },
  /** Where his cars stand under it. */
  bays: [[4.9, -3.7], [8.2, -3.7]],
  sign: { u: -7.6, v: 8.2 },
  /** The line in the middle of the house that the bedrooms lie left of, the hall between them, the bath. */
  rooms: { left: -5.4, great: -3, hall: [-4.6, -6.4] },
} as const;
/** The top of the roof at u. */
export const roofAt = (u: number): number => HOUSE.ridge.y - (Math.abs(u - HOUSE.ridge.u) / HOUSE.reach) * (HOUSE.ridge.y - HOUSE.eave);
