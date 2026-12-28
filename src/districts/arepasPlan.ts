// Viva Las Arepas and the little row of shops it belongs to, on Oakey's corner of the Boulevard. Outline from the map (© OpenStreetMap contributors, ODbL), the rest
// after photographs. World metres, x east, z south. Pure numbers.
export type P = readonly [number, number];

export const AREPAS = {
  id: 'hero-viva-arepas', zone: 'Viva Las Arepas', way: 'way/316303731',
  origin: { x: 1812, z: -4078 }, site: { x0: 1792, x1: 1831, z0: -4120, z1: -4035 },
  ring: [[1826.7, -4115.7], [1825.5, -4102.8], [1822.7, -4102.1], [1822.5, -4096.3], [1815.5, -4096.3], [1812.3, -4053.3], [1810, -4039.9], [1795.6, -4039.7], [1800.5, -4116.6]] as readonly P[],
  /** The fronts, each from the viewer's left to the viewer's right: the patio's by the corner, the shops' after the bend, the end on Oakey, the wing's two sides. */
  patio: [[1810, -4039.9], [1812.3, -4053.3]] as readonly [P, P], shops: [[1812.3, -4053.3], [1815.5, -4096.3]] as readonly [P, P], oakey: [[1795.6, -4039.7], [1810, -4039.9]] as readonly [P, P],
  wing: [[1815.5, -4096.3], [1822.5, -4096.3]] as readonly [P, P], wingEast: [[1825.5, -4102.8], [1826.7, -4115.7]] as readonly [P, P],
  /** The white corner: how far it goes on after the bend, how deep the glass stands back under it, its underside and its top; the row's top. */
  past: 6, back: 3.2, under: 3.2, top: 6.3, row: 5,
} as const;
