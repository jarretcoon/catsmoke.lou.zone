// Luv-It Frozen Custard on Oakey, half a block off the Boulevard: a blue clapboard kitchen under a porch with arches, since 1973. Outline from the map
// (© OpenStreetMap contributors, ODbL), the rest after photographs. World metres, x east, z south. Pure numbers.
export type P = readonly [number, number];

export const LUVIT = {
  id: 'hero-luv-it', zone: 'Luv-It Frozen Custard', way: 'way/364845149',
  origin: { x: 1902, z: -4060 }, site: { x0: 1896, x1: 1914, z0: -4071, z1: -4048 },
  ring: [[1898.8, -4068.6], [1906.1, -4068.9], [1906.6, -4052.7], [1899.3, -4052.4]] as readonly P[],
  /** Its fronts, each from the viewer's left to the viewer's right: the sign's over the lot, and the side on Oakey. */
  east: [[1906.6, -4052.7], [1906.1, -4068.9]] as readonly [P, P], south: [[1899.3, -4052.4], [1906.6, -4052.7]] as readonly [P, P],
  /** The porch: how deep, how far it runs along the lot, where its arches spring, their crown, the roof's edge. */
  porch: 1.55, run: 7.6, spring: 2.35, crown: 2.85, top: 4,
} as const;
