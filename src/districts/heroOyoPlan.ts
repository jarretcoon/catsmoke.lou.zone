// The numbers of the OYO Las Vegas (heroOyo.district.ts): the outlines are the map's own, the heights its floors (ten and nineteen) and photographs of 2024
// to 2026. World metres.
import type { P } from './hallKit.ts';

export const ORIGIN = { x: 468, z: 1660 } as const;
export const SITE = { x0: 385, x1: 514, z0: 1576, z1: 1766 } as const;

/** The casino's house, one storey (way/118361200). */
export const PODIUM: readonly P[] = [
  [437.43, 1611.36], [447.36, 1611.35], [458.17, 1611.34], [463.97, 1611.32], [463.99, 1618.24], [494.66, 1618.04], [494.34, 1636.45], [501.59, 1636.47], [501.55, 1638.25], [511.18, 1638.29], [511.08, 1657.58],
  [501.46, 1657.52], [501.45, 1659.24], [496.67, 1659.2], [498.2, 1683.64], [501.54, 1683.63], [508.68, 1683.59], [508.86, 1678.67], [512.38, 1678.76], [512.67, 1701.93], [501.56, 1701.76], [492.45, 1701.77],
  [492.46, 1703.58], [488.86, 1703.55], [488.83, 1706.41], [487.25, 1706.46], [487.33, 1708.11], [507.98, 1707.99], [508.39, 1756.19], [487.93, 1756.1], [487.32, 1714], [461.7, 1714.14], [461.68, 1709.55],
  [453.25, 1709.4], [453.34, 1721.14], [450.49, 1724.12], [448.63, 1724.17], [448.63, 1763.68], [444.9, 1763.63], [427.05, 1763.38], [427.12, 1760.08], [425.06, 1760.01], [425.16, 1703.85], [429.89, 1703.84],
  [429.76, 1683.74], [429.75, 1682.16], [429.39, 1611.34],
];
export const PODIUM_Y = 7;
/** The roof over the drive, with the kitchen's pavilion under its north end (way/118353929). */
export const PORCH: readonly P[] = [[437.4, 1584.5], [458.2, 1584.5], [458.2, 1611.4], [437.4, 1611.4]];
/** The underside of that roof, the top of its band with the red lines, the top of its slope. */
export const PORCH_Y = { under: 5.65, band: 7.1, top: 10.3, lean: 3.4 } as const;
/** The ten floors to Tropicana Avenue (way/118376294). */
export const NORTH: readonly P[] = [
  [501.56, 1701.76], [492.45, 1701.77], [492.46, 1703.58], [488.86, 1703.55], [486.44, 1703.57], [486.44, 1701.41], [445.28, 1701.4], [445.35, 1697.62], [441.45, 1697.56], [441.28, 1703.92], [429.89, 1703.84],
  [429.76, 1683.74], [501.54, 1683.63],
];
/** The nineteen behind them (way/118376296). */
export const SOUTH: readonly P[] = [[444.9, 1763.63], [427.05, 1763.38], [427.12, 1760.08], [425.06, 1760.01], [425.16, 1703.85], [429.89, 1703.84], [441.28, 1703.92], [441.45, 1697.56], [445.35, 1697.62], [445.28, 1701.4]];
/** The top of each tower's rooms and of the grey roof over them. */
export const NORTH_Y = { rooms: 31.2, roof: 34.4 } as const;
export const SOUTH_Y = { rooms: 57.2, roof: 60.4 } as const;
/** Tropicana's side of the ten floors from its east end to its west one: a blind wall with a palm on it, a shaft, the rooms, a shaft, a second palm. */
export const FRONT_Z = 1683.68;
export const FRONT = { east: 501.54, shaftE: [486.5, 482.9], shaftW: [444.5, 440.9], west: 429.76 } as const;

/** Where people wait for a car: x, z, the way they look. */
export const WAITING: readonly (readonly [number, number, number])[] = [[441.6, 1603.6, 2.8], [442.6, 1604, -2.6], [454.6, 1603.2, 3.1], [460.6, 1608.6, 0.8], [471.8, 1616.2, 2.4], [488.2, 1615.6, -2.2]];
/** Palms: x, z, how tall. None on a road, a walk or in the way of a door (checks/unit/oyo.test.mjs). */
export const PALMS: readonly (readonly [number, number, number])[] = [
  [424.6, 1585.6, 11], [429.6, 1587.4, 9], [434.2, 1585.4, 12], [424.4, 1591.6, 10], [433.4, 1592.2, 8], [461.2, 1585.8, 11], [462.2, 1592.4, 9], [389.4, 1581, 12], [396.4, 1581.6, 10], [411.4, 1580.6, 11],
  [425.6, 1605.6, 9], [462, 1604.8, 8], [468.4, 1613.6, 10], [482.4, 1613.4, 9], [489.6, 1613.6, 11],
];
/** Beds of gravel and desert plants: the middle, half the length east and north. */
export const BEDS: readonly (readonly [number, number, number, number])[] = [[429.6, 1588.8, 6.4, 4.2], [461.2, 1589, 1.7, 4.4], [397, 1581.3, 9.4, 1.7], [426.2, 1605.4, 3, 2.6], [472, 1613.6, 5, 0.9], [486, 1613.6, 5, 0.9]];
/** The black sign by the avenue: across the traffic, so that both ways read it. */
export const MAST = { x: 408, z: 1581, wide: 4, thick: 1.1, top: 18 } as const;
/** The pools the map lays, and the deck round them in strips: x0, x1, z0, z1. */
export const DECK: readonly (readonly [number, number, number, number])[] = [[449, 459.9, 1724.4, 1757.4], [453.6, 487.2, 1714.4, 1726.6], [482.6, 487.6, 1726.6, 1757.4], [459.9, 482.6, 1741.4, 1742.3], [478.6, 482.6, 1726.6, 1741.4], [459.9, 460.6, 1726.6, 1741.4]];
export const LOUNGERS: readonly (readonly [number, number, number, number])[] = [
  ...[1728.4, 1730.6, 1732.8, 1736.4, 1738.6].map((z) => [451.6, z, -1, 0] as const), ...[1744.6, 1746.8, 1750.4, 1752.6].map((z) => [451.6, z, -1, 0] as const),
  ...[1744.6, 1746.8, 1750.4, 1752.6].map((z) => [485.6, z, 1, 0] as const), ...[463, 465.4, 469, 471.4, 475, 477.4].map((x) => [x, 1723.4, 0, -1] as const),
];
/** Yellow cabanas along the north wall of the court: their middles. */
export const CABANAS = { z: 1716.4, xs: [457.4, 462.2, 467, 471.8, 476.6, 481.4], wide: 3.9, deep: 2.9, h: 2.8 } as const;
