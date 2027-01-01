// Santa Fe Station in numbers, world metres. The outlines are the map's (way/961460045 the casino and the hotel in one, way/444169641 the north garage, way/738332453 the cinema);
// the east garage is not in the map, its outline, the drives, the beds, the pool and the signs are taken from the aerial.
// Heights: the hotel has four floors of rooms (AAA's travel page) and the house is about 16 metres high (the USGS lidar survey, as a hotel register gives it): that is the eave of the
// hotel's roof. Everything else is measured in photographs against the doors, the lamps and that eave. The two garages hold 2,900 and 1,600 cars: five decks and four at their size.
import { DOOR } from '../../realMap/santaFeStationFacts.ts';
import type { P2 } from '../../districts/heroFaces.ts';

export const SANTA = {
  id: 'valley-santa-fe-station',
  /** (without the word casino: where a zone has it in its name the game takes the car park for a room, builder.ts INDOOR_ZONE) */
  zone: 'Santa Fe Station',
  origin: { x: -6490, z: -15010 },
  site: { x0: -6626, x1: -6238, z0: -15294, z1: -14796 },
  house: [
    [-6599.78, -15107.07], [-6493.9, -15108.02], [-6475.98, -15088.38], [-6475.19, -15060.24], [-6422.75, -15061.71], [-6391.38, -15022.28], [-6391.85, -14976.84], [-6396.18, -14976.89],
    [-6396.41, -14954.87], [-6391.46, -14954.83], [-6391.76, -14926.01], [-6398.12, -14926], [-6398.22, -14917.02], [-6412.41, -14916.99], [-6411.81, -14846.96], [-6431.94, -14847.03],
    [-6432.93, -14898.99], [-6482.19, -14898.79], [-6482.36, -14881.41], [-6490.75, -14881.12], [-6490.89, -14869.99], [-6496.74, -14869.53], [-6496.88, -14863.56], [-6538.66, -14863.29],
    [-6538.56, -14877.61], [-6574.58, -14877.89], [-6575.44, -14984.77], [-6550.28, -14984.99], [-6550.34, -14991.62], [-6574.56, -14991.4], [-6574.92, -15030.69], [-6583.19, -15030.61],
    [-6585.3, -15023.29], [-6599.05, -15027.22],
  ] as readonly P2[],
  /** The porch before the doors is a hollow in that outline. */
  porch: { x0: DOOR.x - 3.5, x1: DOOR.x + 3.5, back: DOOR.z },
  north: [[-6593.92, -15266.04], [-6583.28, -15285.79], [-6502.78, -15288.53], [-6497.48, -15280.85], [-6497, -15214.13], [-6495.39, -15118.61], [-6495.74, -15108], [-6592.5, -15107.13]] as readonly P2[],
  east: [[-6390.6, -14972.6], [-6282.6, -14972.6], [-6265.6, -14953.6], [-6265.6, -14859.2], [-6390.6, -14859.2]] as readonly P2[],
  cinema: [
    [-6580.86, -14840.46], [-6580.17, -14855.79], [-6574.52, -14855.83], [-6574.13, -14859.21], [-6543.98, -14856.76], [-6544.04, -14854.99], [-6524.77, -14853.54], [-6524.91, -14852.55],
    [-6522.57, -14852.3], [-6521.87, -14861.94], [-6496.75, -14862.19], [-6497.1, -14857.07], [-6495.08, -14857.34], [-6495.02, -14859.14], [-6482.35, -14858.44], [-6482.63, -14855.18],
    [-6469.49, -14854], [-6471.1, -14832.32], [-6466.44, -14832.03], [-6468.54, -14805.16], [-6481.35, -14805.86], [-6481.56, -14804.55], [-6496.16, -14805.8], [-6496.38, -14802.27],
    [-6530.88, -14805.14], [-6530.44, -14812.39], [-6554.68, -14813.96], [-6554.4, -14816.59], [-6565.74, -14817.43], [-6565.8, -14818.74], [-6585.75, -14820.55], [-6584.06, -14840.8],
  ] as readonly P2[],
  walls: { main: 9.8, cinema: 10.6, pitch: 3.1, northDecks: 4, eastDecks: 3 },
  /** The hotel: a slab twenty metres wide that runs on over the casino's roof; rows of windows from `foot` up. */
  hotel: { ring: [[-6412.85, -14966], [-6411.81, -14846.96], [-6431.94, -14847.03], [-6434.2, -14966]] as readonly P2[], foot: 5.2, floors: 4, pitch: 2.8, eave: 16.4, rise: 2.7, bays: 29, tower: { x0: -6430.4, x1: -6415.4, z0: -14966.4, z1: -14947, top: 19.6 } },
  /** The square towers on the two corners by the plaza, the high wall between the second and the garage. */
  towers: [{ x0: -6481.4, x1: -6473.9, z0: -15060.9, z1: -15053.2, eave: 14.4, rise: 1.9 }, { x0: -6483.6, x1: -6475.1, z0: -15089, z1: -15081.4, eave: 16.6, rise: 2.1 }],
  /** The tiled roofs over the casino: round the wing on the plaza, round the block by the west door. */
  rings: [{ x0: -6473.4, x1: -6438.2, z0: -15060.2, z1: -15032.5, eave: 9.9, rise: 3, flat: 0.55 }, { x0: -6560.4, x1: -6528.6, z0: -15040, z1: -14994.4, eave: 12.4, rise: 2.6, flat: 0.62 }],
  /** The road sign on the bank by Rancho Drive looks along the road, the second one by the freeway to the north and south. */
  signs: [{ x: -6399.5, z: -15158, out: [0.541, 0.841] }, { x: -6614.4, z: -14932, out: [0, 1] }] as readonly { readonly x: number; readonly z: number; readonly out: readonly [number, number] }[],
  sign: { half: 4.3, deep: 0.55, legs: 6, board: 15.4, name: 18.2, top: 21.2 },
  /** Private drives: the two carriageways from the light on Rancho Drive past the plaza to the garage, the one round the east garage, the one south of the hotel with the yard for the trucks. */
  drives: [
    { wide: 7, line: [[-6316, -15083.4], [-6335, -15073.7], [-6360, -15063], [-6382.5, -15057.6], [-6397.5, -15057.8], [-6412.5, -15063.4], [-6427, -15072.6], [-6439.4, -15083.6], [-6451.4, -15095.2], [-6462.6, -15104], [-6475, -15110.4], [-6492, -15115]] },
    { wide: 6.4, line: [[-6320, -15092.6], [-6342.5, -15081.6], [-6360, -15076.6], [-6382.5, -15071.4], [-6400, -15072.6], [-6417.5, -15079.6], [-6433.4, -15090.6], [-6446.2, -15102.4], [-6457.4, -15114.6], [-6463.6, -15127]] },
    { wide: 7, line: [[-6383.4, -15059], [-6383, -15040], [-6381, -15018], [-6374, -15003], [-6356, -14992.6], [-6320, -14990.4], [-6290, -14985.6], [-6266.4, -14969], [-6254.4, -14944], [-6249, -14915], [-6246, -14890], [-6246.4, -14862], [-6254, -14850]] },
    { wide: 7, line: [[-6254, -14850], [-6300, -14849.4], [-6360, -14847.6], [-6396, -14839.4], [-6440, -14837.8], [-6460, -14839.6]] },
  ] as readonly { readonly wide: number; readonly line: readonly P2[] }[],
  /** The plaza of dark stone between the three fronts, the patio on it. */
  plaza: [[-6475.9, -15088.2], [-6470, -15091.4], [-6458.6, -15097.2], [-6446, -15085.4], [-6434, -15074.4], [-6422.6, -15067.2], [-6422.6, -15061.4], [-6475.2, -15060.2]] as readonly P2[],
  patio: { x0: -6467, x1: -6446.4, z0: -15077.6, z1: -15061.4 },
  yard: {
    x0: -6462, x1: -6432.6, z0: -14889, z1: -14843.6,
    pool: [[-6446, -14862.6], [-6444.2, -14860.4], [-6444.2, -14857], [-6445.2, -14854.2], [-6447, -14851.6], [-6449.8, -14849.9], [-6452.2, -14850.2], [-6453.2, -14852.2], [-6452.8, -14854.6], [-6451, -14856.6], [-6450, -14859], [-6449.2, -14861.8], [-6447.8, -14863]] as readonly P2[],
    deck: [[-6456.4, -14870], [-6438.6, -14870], [-6438.6, -14848.2], [-6454.4, -14848.2], [-6456.4, -14853]] as readonly P2[],
    /** The low house with the brown roof at its north end: the pool's bar. */
    bar: { x: -6452.8, z: -14876.4, w: 15, d: 7 },
  },
} as const;
