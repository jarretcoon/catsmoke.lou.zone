// Atlantic Aviation, the private terminal on Tropicana Avenue: the outline is the map's (way/297836711); the curved glass lobby, the block tower with the city's name, the
// wall with the big blue name over the way through, and the steel canopy on the ramp side are after photographs. World metres. How it looks: heroAtlantic.district.ts.
export type P = readonly [number, number];
export const ATLANTIC = { id: 'hero-atlantic', zone: 'Atlantic Aviation', origin: { x: 1110, z: 1625 }, site: { x0: 1034, x1: 1156, z0: 1575, z1: 1680 } } as const;
/** The house, the same house as a part, and the roof over its drive. */
export const ATLANTIC_IDS = ['way/297836711', 'way/1459549405', 'way/1377339098'] as const;
/** The street wall with the name: from the tower, at the left as one sees it from Tropicana, to the hangar next door. */
export const NAME_WALL: readonly [P, P] = [[1090.5, 1624.9], [1074.3, 1641.1]];
export const TOWER: readonly P[] = [[1095.4, 1619.3], [1093.9, 1617.3], [1088.2, 1622.6], [1090.5, 1624.9]];
/** The curved glass of the lobby, from the tower round to the low wing. */
export const LOBBY: readonly P[] = [[1101.5, 1613.6], [1108.6, 1606.1], [1114.9, 1604.4], [1122.6, 1604.6], [1129.8, 1606.8], [1135, 1611.4]];
/** The ramp side, left to right as one sees it from the airplanes: the long wall, the bay of dark glass, the block with the bird, the doors under the canopy. */
export const RAMP_WALL: readonly [P, P] = [[1095.5, 1662], [1111.4, 1646.2]];
export const RAMP_GLASS: readonly [P, P] = [[1111.4, 1646.2], [1117.4, 1639.4]];
export const RAMP_DOORS: readonly [P, P] = [[1117.4, 1639.4], [1127.5, 1633.1]];
export const RAMP_WING: readonly [P, P] = [[1127.5, 1633.1], [1148.1, 1615.3]];
/** The two-storey house and the low wing at its east end. */
export const MAIN: readonly P[] = [[1127.5, 1633.1], [1117.4, 1639.4], [1111.4, 1646.2], [1095.5, 1662], [1074.3, 1641.1], [1090.5, 1624.9], [1095.4, 1619.3], ...LOBBY];
export const WING: readonly P[] = [[1135, 1611.4], [1140.4, 1614.5], [1144.1, 1611.1], [1148.1, 1615.3], [1127.5, 1633.1]];
export const HIGH = { main: 8.8, tower: 10.8, lobby: 7.6, wing: 5.2 } as const;
/** The way through the house under the name: from u, to u along that wall, how deep and how high it is drawn. */
export const THROUGH = { u0: 1.6, u1: 9.4, deep: 6, h: 4 } as const;
/** The canopy over the drive before the lobby, on slim white posts; high enough for the road under it. */
export const PORTE: { readonly ring: readonly P[]; readonly posts: readonly P[]; readonly y: number } = {
  ring: [[1106.8, 1607.9], [1091.4, 1603.2], [1098.4, 1596.1], [1112.6, 1605]], posts: [[1092.1, 1603.1], [1097.9, 1597.2]], y: 5.1,
};
/** The two big columns of the ramp's canopy: along the doors' wall and out from it. */
export const COLUMNS: readonly P[] = [[-2.6, 7.4], [11.4, 7.4]];
export const ASPHALT: readonly P[] = [[1036, 1586.6], [1090, 1586.6], [1096, 1590], [1106, 1596], [1112, 1603], [1101.5, 1613.6], [1093.9, 1616.6], [1074, 1639], [1066, 1640], [1052, 1628], [1036, 1618]];
/** Beds of pink gravel: outlines. */
export const BEDS: readonly (readonly P[])[] = [
  [[1036, 1575.6], [1092.6, 1575.6], [1092.6, 1584], [1088, 1586], [1036, 1586]], [[1105.6, 1575.6], [1152, 1575.6], [1152, 1592], [1118, 1600.6], [1110, 1598], [1105.6, 1590]],
];
export const STALL = { w: 2.75, d: 5.2 } as const;
export const ROWS: readonly (readonly [number, number, number, 1 | -1])[] = [[1040, 1078.5, 1587.4, 1], [1038, 1071, 1608, -1]];
export const PALMS: readonly (readonly [number, number, number])[] = [
  [1042, 1580.5, 10], [1050.5, 1579.4, 11], [1059, 1581, 10.4], [1068, 1579.6, 11.4], [1077, 1581, 10.2], [1085.6, 1579.8, 11], [1111, 1580.6, 10.6], [1121, 1582, 11.2], [1131, 1580.4, 10.3], [1141, 1582, 11],
];
export const LAMPS: readonly P[] = [[1058, 1585], [1081.6, 1590.4], [1056, 1609.6]];
export const PEOPLE: readonly { readonly pts: readonly P[]; readonly prop: 'none' | 'bag' }[] = [
  { pts: [[1112, 1602.4], [1119, 1602.6]], prop: 'bag' }, { pts: [[1125.4, 1639.4], [1132, 1645]], prop: 'none' }, { pts: [[1084.6, 1587.6], [1093, 1594]], prop: 'bag' },
];
