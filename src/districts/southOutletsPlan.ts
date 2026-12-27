// The Las Vegas South Premium Outlets at true size: the outlines of the long mall and of the three houses before it (OpenStreetMap's, straightened where a wall
// has a joint the map drew twice), which shop has which stretch of wall, and where the towers, the tent and the plants stand. World metres.
// Shops: the mall's own directory, December 2026. How it looks: heroSouthOutlets.district.ts.
export type P = readonly [number, number];

export const OUTLETS = {
  id: 'hero-south-outlets',
  zone: 'Las Vegas South Premium Outlets',
  origin: { x: 318, z: 6800 },
  site: { x0: 252, x1: 381, z0: 6508, z1: 7095 },
} as const;

/** The mall itself and the three houses. */
export const IDS = ['way/38358961', 'way/1340539511', 'way/1340539512', 'way/1340539513'] as const;
export const RINGS: Readonly<Record<(typeof IDS)[number], readonly P[]>> = {
  'way/38358961': [[378.55, 7092.07], [261.1, 7092.07], [261.1, 7016.13], [306.2, 7016.13], [306.2, 6803.33], [259.38, 6803.33], [259.38, 6725.32], [305.96, 6725.32], [305.96, 6588.07], [259.94, 6588.07], [259.94, 6511.58], [378.53, 6511.57]],
  'way/1340539511': [[293.95, 6628.54], [299.42, 6628.45], [299.15, 6643.28], [292.82, 6643.43], [292.51, 6647.71], [289.72, 6647.69], [289.53, 6649.56], [281.8, 6649.91], [281.64, 6651.04], [272.3, 6651.05], [272.4, 6641.79], [260.65, 6626.35], [260.9, 6605.5], [271.44, 6605.67], [271.8, 6607.38], [293.96, 6607.17]],
  'way/1340539512': [[270.96, 6661.68], [281.57, 6661.75], [281.78, 6662.96], [291, 6663.1], [297.87, 6663.68], [297.84, 6686.27], [295.01, 6686.33], [295.07, 6703.95], [271.5, 6704.09], [271.62, 6705.98], [260.94, 6706.02], [261.05, 6687.66], [270.74, 6672.89]],
  'way/1340539513': [[259.79, 6838.97], [290.07, 6839.36], [290.21, 6879.72], [297.53, 6880.04], [297.24, 6906.64], [281.46, 6906.59], [281.4, 6908.91], [270.65, 6908.76], [270.86, 6889.55], [266.22, 6882.39], [260.46, 6885.87], [254.92, 6875.76], [263.04, 6871.23], [259.83, 6865.69]],
};

/** The mall's own service lanes between the houses and the long wall: people walk there, nobody drives. */
export const PROMENADE_WAYS: ReadonlySet<number> = new Set([1031571834, 1031571837]);

export const [MUSTARD, OCHRE, BROWN, BRICK, CREAM, TAN] = [0xc4922c, 0xd3a24c, 0x8c6846, 0x8f4c33, 0xe0d1b2, 0xc2a67c];

export interface Shop {
  name: string;
  /** What F opens at its door (southOutletsCatalogs.ts). */
  catalog: string;
  hint: string;
  wall: number;
  /** The parapet's top. */
  top: number;
  /** Letters: white ones are lit, dark ones stand on pale walls. */
  ink?: number;
  /** Its awnings. */
  cloth?: number;
}
const [BLACK, NAVY, WINE] = [0x1b1b1e, 0x1f2d4a, 0x5a1c22];
const shop = (name: string, key: string, hint: string, wall: number, top: number, ink = 0xffffff, cloth = BLACK): Shop => ({ name, catalog: `outlet-${key}`, hint, wall, top, ink, cloth });

/** A stretch of wall: a shop, a way into the mall, or neither (0). */
export type Part = Shop | { entry: string } | 0;
export interface Front {
  /** Its two ends, left and right for somebody looking at it. */
  a: P;
  b: P;
  parts: readonly Part[];
  /** Metres of each part; without them they share the wall evenly. */
  wide?: readonly number[];
}

const DARK = 0x201c1a;
export const FRONTS: readonly Front[] = [
  // the north wing: its front on the car park, its side on the first court
  { a: [259.94, 6511.58], b: [259.94, 6588.07], parts: [
    shop('Nike', 'nike', 'the clearance store', CREAM, 8.6, DARK), shop('adidas', 'adidas', 'three stripes, two for one', BRICK, 7.6),
    shop('Skechers', 'skechers', 'memory foam by the wall', TAN, 8.2, DARK, NAVY), shop('Famous Footwear', 'famous', 'buy one, get one half off', MUSTARD, 7.6)] },
  { a: [259.94, 6588.07], b: [305.96, 6588.07], parts: [shop('Levi’s', 'levis', 'jeans in every blue', BRICK, 8.4, 0xffffff, WINE), shop('Banana Republic', 'banana', 'the factory store', CREAM, 7.6, DARK)] },
  // the long wall behind the first two houses, and the way in opposite the tent
  { a: [305.96, 6588.07], b: [305.96, 6725.32], wide: [21, 21, 21, 11.25, 21, 21, 21], parts: [
    shop('GUESS', 'guess', 'the red triangle, forty percent off', MUSTARD, 8.8), shop('Steve Madden', 'madden', 'boots with a lot to say', OCHRE, 7.8, DARK), shop('Calvin Klein', 'calvin', 'black, white and grey', CREAM, 8.4, DARK),
    { entry: 'ENTRY C' },
    shop('Tommy Hilfiger', 'tommy', 'red, white and blue', BROWN, 8.8, 0xffffff, NAVY), shop('Polo Ralph Lauren', 'polo', 'the factory store', TAN, 7.8, DARK, NAVY), shop('American Eagle', 'eagle', 'denim and hoodies', BRICK, 8.4)] },
  // the first house, red, and the second with the mall's name on its tower
  { a: [260.9, 6605.5], b: [260.65, 6626.35], parts: [shop('True Religion', 'truereligion', 'the smiling Buddha outlet', BRICK, 7.8)] },
  { a: [260.65, 6626.35], b: [272.4, 6641.79], parts: [shop('Shoe Palace', 'shoepalace', 'the wall of sneakers', BRICK, 8.6)] },
  { a: [293.96, 6607.17], b: [271.8, 6607.38], parts: [shop('Vans', 'vans', 'checkerboard everything', TAN, 7.4, DARK)] },
  { a: [299.15, 6643.28], b: [299.42, 6628.45], parts: [shop('Converse', 'converse', 'the star on the ankle', BRICK, 7.8)] },
  { a: [270.74, 6672.89], b: [261.05, 6687.66], parts: [shop('New Balance', 'newbalance', 'the factory store', MUSTARD, 8.6, 0xc8202c)] },
  { a: [261.05, 6687.66], b: [260.94, 6706.02], parts: [shop('Under Armour', 'underarmour', 'the factory house', OCHRE, 7.8, DARK)] },
  { a: [271.5, 6704.09], b: [295.07, 6703.95], parts: [shop('Gap', 'gap', 'the factory store', CREAM, 7.8, 0x1f2d6a, NAVY)] },
  { a: [297.84, 6686.27], b: [297.87, 6663.68], parts: [shop('Timberland', 'timberland', 'yellow boots, no mud', BROWN, 7.8)] },
  // the middle wing
  { a: [305.96, 6725.32], b: [259.38, 6725.32], parts: [shop('Samsonite', 'samsonite', 'for everything bought here', TAN, 7.8, DARK), shop('Coach', 'coach', 'the outlet, tote bags by the door', CREAM, 8.4, DARK)] },
  { a: [259.38, 6725.32], b: [259.38, 6803.33], parts: [
    shop('Michael Kors', 'kors', 'gold initials on everything', BROWN, 7.8), shop('Vera Bradley', 'vera', 'quilted and full of flowers', CREAM, 8.4, 0x8a2a5c, WINE),
    shop('Columbia', 'columbia', 'jackets, in the desert', OCHRE, 7.6, DARK, NAVY), shop('The North Face', 'northface', 'more jackets, in the desert', BRICK, 8.4)] },
  { a: [259.38, 6803.33], b: [306.2, 6803.33], parts: [shop('Reebok', 'reebok', 'classics in white', TAN, 7.6, DARK), 0] },
  // the long wall of the second court, with the food court's door
  { a: [306.2, 6803.33], b: [306.2, 7016.13], wide: [21, 21, 11, 40, 40, 21, 21, 37.8], parts: [
    shop('PUMA', 'puma', 'the other big cat', MUSTARD, 8.4), shop('Crocs', 'crocs', 'holes on purpose', CREAM, 7.6, 0x3f8a2a), { entry: 'FOOD COURT' }, 0, 0,
    shop('Five Below', 'fivebelow', 'five dollars, mostly', OCHRE, 8.2, 0x1f4fb0, NAVY), shop('Carter’s', 'carters', 'very small clothes', CREAM, 7.6, 0x2a78b8), 0] },
  // the third house
  { a: [259.79, 6838.97], b: [259.83, 6865.69], parts: [shop('Round1', 'round1', 'arcade games and claw machines', BROWN, 8.6)] },
  { a: [270.86, 6889.55], b: [270.65, 6908.76], parts: [shop('Lids', 'lids', 'a hat for every team', TAN, 7.6, DARK)] },
  // the south wing
  { a: [306.2, 7016.13], b: [261.1, 7016.13], parts: [0, shop('Clarks', 'clarks', 'shoes your uncle likes', CREAM, 7.6, DARK)] },
  { a: [261.1, 7016.13], b: [261.1, 7092.07], parts: [
    shop('Perfumania', 'perfumania', 'every smell at once', MUSTARD, 7.8), shop('Viva Vegas Gifts', 'viva', 'magnets, dice and shot glasses', BRICK, 8.4),
    shop('Dickies', 'dickies', 'work clothes for cats without jobs', TAN, 7.6, DARK), shop('Rack Room Shoes', 'rackroom', 'racks, and rooms, of shoes', OCHRE, 8.2, DARK)] },
];

export interface Tower {
  /** Its corners: x and z from, to. */
  box: readonly [x0: number, x1: number, z0: number, z1: number];
  wall: number;
  top: number;
  /** The board near its top, on the sides that look at the car park. */
  says: 'mall' | 'flag' | 'plain';
  sides: readonly ('w' | 'n' | 's')[];
}
export const TOWERS: readonly Tower[] = [
  { box: [272.4, 281.6, 6641.4, 6651.05], wall: BRICK, top: 13.4, says: 'plain', sides: ['w', 's'] },
  { box: [270.9, 281.6, 6661.7, 6672.4], wall: MUSTARD, top: 14.6, says: 'mall', sides: ['w', 'n'] },
  { box: [259.38, 269.8, 6725.32, 6735.7], wall: BROWN, top: 14, says: 'flag', sides: ['w', 'n'] },
  { box: [259.94, 270.3, 6577.7, 6588.07], wall: MUSTARD, top: 14, says: 'flag', sides: ['w', 's'] },
  { box: [259.38, 269.8, 6792.9, 6803.33], wall: OCHRE, top: 13.4, says: 'mall', sides: ['w', 's'] },
  { box: [261.1, 271.5, 7016.13, 7026.5], wall: BRICK, top: 13.4, says: 'mall', sides: ['w', 'n'] },
];

/** The tent over the court between the first two houses: its middle, half its reach towards the car park and along it. */
export const TENT = { x: 263.6, z: 6656.6, hx: 7.4, hz: 13.2 } as const;

/** Paved in warm slabs: [x0, x1, z0, z1]. Nothing here is a road of the map's. */
export const PAVED: readonly (readonly [number, number, number, number])[] = [
  [254.4, 260.2, 6511.6, 6588.1], [254.4, 306.2, 6588.1, 6725.4], [254.4, 259.8, 6725.4, 6803.4], [254.4, 306.4, 6803.4, 6808.4], [299, 306.4, 6808.4, 6986], [301, 306.4, 6986, 7016.2], [255, 261.3, 7016.2, 7092],
];

/** Date palms by the walk and in the court, with what grows at their feet. */
export const PALMS: readonly P[] = [
  [256.6, 6521], [256.6, 6540], [256.6, 6559], [256.6, 6596], [256.6, 6612], [257, 6630], [263, 6636.5], [288, 6594], [276, 6597], [264, 6596],
  [262.4, 6676.8], [257, 6684], [256.6, 6700], [264, 6716], [277, 6715], [290, 6716], [256.6, 6722], [256.6, 6744], [256.6, 6763], [256.6, 6782], [285, 6654.2], [285, 6659.2],
  [258, 7030], [258, 7049], [258, 7068], [258, 7086], [302.4, 6850], [302.4, 6872], [302.4, 6930], [302.4, 6955], [302.4, 6980],
];
/** Beds of stone, boulders and low plants: middle, and half their length each way. */
export const BEDS: readonly (readonly [x: number, z: number, hx: number, hz: number])[] = [
  [270, 6596, 8.5, 1.5], [286, 6594.4, 4.6, 1.3], [270.5, 6715.5, 8.5, 1.5], [287, 6716, 6, 1.4], [257, 6620, 1.1, 8], [257, 6693, 1.1, 9],
];
/** The grey posts with a disc of light on top. */
export const LAMPS: readonly P[] = [
  [255.6, 6530], [255.6, 6550], [255.6, 6570], [255.6, 6603], [255.8, 6638], [255.8, 6676], [255.6, 6711], [255.6, 6735], [255.6, 6754], [255.6, 6773], [255.6, 6793],
  [302.6, 6601], [302.6, 6622], [302.6, 6694], [302.6, 6714], [302.4, 6840], [302.4, 6861], [302.4, 6917], [302.4, 6942], [302.4, 6967], [302.4, 6995], [256.4, 7040], [256.4, 7059], [256.4, 7077],
];
/** Who shops here: the way each one strolls, and what they carry. */
export const SHOPPERS: readonly { pts: readonly P[]; prop: 'bag' | 'yard-drink' | 'none' }[] = [
  { pts: [[258, 6516], [258.2, 6550], [258, 6584]], prop: 'bag' }, { pts: [[258.4, 6574], [258.2, 6538], [258.4, 6520]], prop: 'none' }, { pts: [[258, 6590], [272, 6591], [300, 6591.6], [303.6, 6600]], prop: 'bag' },
  { pts: [[303.8, 6596], [303.6, 6628], [303.8, 6648]], prop: 'yard-drink' }, { pts: [[301.6, 6646], [301.4, 6618], [301.6, 6603]], prop: 'bag' }, { pts: [[257.6, 6660.4], [270, 6658.2], [283, 6657.4], [303, 6657]], prop: 'bag' },
  { pts: [[302, 6655.6], [287, 6656.4], [268, 6654.4], [257.6, 6650]], prop: 'none' }, { pts: [[303.8, 6664], [303.6, 6690], [303.8, 6720]], prop: 'bag' }, { pts: [[301.4, 6718], [301.6, 6688], [301.4, 6668]], prop: 'yard-drink' },
  { pts: [[300, 6720.6], [280, 6720.4], [262, 6720.8]], prop: 'bag' }, { pts: [[258.2, 6730], [258, 6762], [258.2, 6798]], prop: 'none' }, { pts: [[258, 6796], [258.2, 6768], [258, 6738]], prop: 'bag' },
  { pts: [[262, 6805.6], [284, 6805.8], [303, 6806], [304.4, 6830], [304.2, 6848]], prop: 'bag' }, { pts: [[304.4, 6886], [304.2, 6858], [304.4, 6838]], prop: 'none' }, { pts: [[259, 7020], [259.2, 7052], [259, 7086]], prop: 'bag' },
];
/** Benches, each looking south or north. */
export const BENCHES: readonly P[] = [[281, 6599], [294, 6599], [276, 6711], [296, 6711]];

/** The sign on the Boulevard, between the two halves of the drive in. */
export const PYLON: P = [52, 6655.8];
