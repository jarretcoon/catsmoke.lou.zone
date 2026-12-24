// Where everything on The LINQ's street front and its Promenade stands (world metres), and who has which shop in 2026.
//
// The outlines are the map's (heroLinqFacts.ts). The order of the shops is the Promenade's own map, linqpromenade.com/map/ (read 2026-12-22), and a shop's
// two ends are that map's, moved onto the outlines. Heights are read off photographs: nobody publishes them.
//
// Pure data (node reads it in checks/unit/herolinq.test.mjs).

export type Look = 'brick' | 'stone' | 'modern' | 'stucco';
export type Room = 'bar' | 'diner' | 'candy' | 'shop' | 'cafe' | 'bowl' | 'ice' | 'hats' | 'pizza' | 'sweets' | 'pub' | 'casino' | 'tap';

export interface Shop {
  id: string;
  name: string;
  side: 'N' | 'S';
  x0: number;
  x1: number;
  /** The wall it is on. */
  z: number;
  h: number;
  look: Look;
  wall: number;
  trim: number;
  win: Room;
  /** The sign over the door, how tall it is, and how it is hung: on a board, or standing on the roof edge. */
  sign: string;
  signH: number;
  roofSign?: string;
  blade?: string;
  awning?: number;
  /** Tables behind a rail, this deep. */
  patio?: number;
  umbrella?: number;
  /** A steel canopy with a balcony over it. */
  balcony?: boolean;
  /** Flags on poles along the front. */
  flags?: boolean;
  /** What it sells at the door ([F]): a list in shopCatalogs.ts. Without one its doors are shut. */
  sells?: string;
  /** He can go in (src/gameplay/insides.ts): nothing on the door says closed. */
  enter?: boolean;
  /** An end wall: windows only, no door. */
  blind?: boolean;
  hint?: string;
}

const BRICK = 0x8f4a36;
const TAN = 0xb89a78;
const CREAM = 0xe6dcc6;
const STONE = 0xcfc0a2;
const WHITE = 0xe9e7e2;
const SLATE = 0x4b4d55;
const DARK = 0x25262c;

export const SHOPS: readonly Shop[] = [
  // ---- the north side, west to east
  { id: 'squeeze', name: 'Squeeze Bar', side: 'N', x0: 30.7, x1: 45, z: -289.1, h: 9.5, look: 'modern', wall: WHITE, trim: SLATE, win: 'bar', sign: 'squeeze', signH: 1.3, balcony: true, sells: 'breeze', hint: 'frozen drinks to go' },
  { id: 'linq-door', name: 'The LINQ casino', side: 'N', x0: 45, x1: 60.2, z: -289.4, h: 12, look: 'modern', wall: WHITE, trim: 0x6f5cc8, win: 'casino', sign: 'linq', signH: 1.7, enter: true },
  { id: 'sweet-sin', name: 'Sweet Sin', side: 'N', x0: 62.5, x1: 76, z: -292.1, h: 9, look: 'stucco', wall: 0xf1e2ea, trim: 0xd86aa6, win: 'sweets', sign: 'sweetsin', signH: 1.4, awning: 0xe25a9c, sells: 'sweet-sin', hint: 'macarons, cake pops' },
  { id: 'chayo', name: 'Chayo', side: 'N', x0: 76, x1: 91.1, z: -291.7, h: 10.5, look: 'modern', wall: 0x3a2a24, trim: 0xc2562c, win: 'bar', sign: 'chayo', signH: 1.9, balcony: true, umbrella: 0xc8362a, patio: 3, sells: 'chayo', hint: 'margaritas and tacos' },
  { id: 'osheas', name: 'O’Sheas', side: 'N', x0: 113.4, x1: 132, z: -304.9, h: 9.5, look: 'brick', wall: 0x7d3f30, trim: 0x14502e, win: 'casino', sign: 'osheas', signH: 2.3, awning: 0x1d5a34, flags: true, patio: 2.6, sells: 'osheas', hint: 'cheap beer, beer pong' },
  { id: 'offstrip', name: 'Off The Strip', side: 'N', x0: 132, x1: 148, z: -305.3, h: 9, look: 'stone', wall: SLATE, trim: 0x2a2a2e, win: 'diner', sign: 'offstrip', signH: 1.4, awning: 0xa8222c, umbrella: 0xb3262e, patio: 3, sells: 'off-the-strip', hint: 'steak and chops, craft beer' },
  { id: 'hat-loft', name: 'The Hat Loft', side: 'N', x0: 148, x1: 154, z: -305.6, h: 10.5, look: 'brick', wall: BRICK, trim: CREAM, win: 'hats', sign: 'hatloft', signH: 0.9, sells: 'hat-loft', hint: 'cowboy hats, fedoras' },
  { id: 'welcome', name: 'Welcome to Las Vegas', side: 'N', x0: 154, x1: 175, z: -305.8, h: 11, look: 'stucco', wall: 0x24386e, trim: 0xf0c23c, win: 'shop', sign: 'welcome', signH: 3.2, sells: 'linq-souvenirs', hint: 'souvenirs, hats, shades' },
  { id: 'magicians', name: 'The Magicians Room', side: 'N', x0: 175, x1: 185.3, z: -306, h: 9.5, look: 'stucco', wall: 0x3c2348, trim: 0xc9a24a, win: 'bar', sign: 'magicians', signH: 1.5 },
  { id: 'virgils', name: 'Virgil’s Real BBQ', side: 'N', x0: 185.4, x1: 210.7, z: -304.5, h: 11.5, look: 'brick', wall: BRICK, trim: CREAM, win: 'bar', sign: 'virgils', signH: 1.7, blade: 'virgils-blade', awning: 0x7a1c1a, umbrella: 0xb3262e, patio: 3.2, sells: 'virgils', hint: 'brisket and rib tips' },
  { id: 'bojangles', name: 'Bojangles', side: 'N', x0: 210.8, x1: 241, z: -309.1, h: 10.5, look: 'modern', wall: WHITE, trim: 0xc9ccd0, win: 'diner', sign: 'bojangles', signH: 2, balcony: true, patio: 3.6, sells: 'bojangles', hint: 'chicken, biscuits, sweet tea' },
  { id: 'jaburritos', name: 'Jaburritos', side: 'N', x0: 241, x1: 251.4, z: -309.9, h: 8, look: 'modern', wall: 0x2b2024, trim: 0x8c2b34, win: 'diner', sign: 'jaburritos', signH: 1.9, awning: 0x7c2230, umbrella: 0xe0242c, patio: 4, sells: 'jaburritos', hint: 'sushi burritos' },
  { id: 'favorite', name: 'Favorite Bistro', side: 'N', x0: 251.5, x1: 266.3, z: -306, h: 10.5, look: 'brick', wall: 0x7a4a3a, trim: 0x3a2a28, win: 'cafe', sign: 'favorite', signH: 1.2, blade: 'favorite-blade', awning: 0x7c2230, umbrella: 0xc0242c, patio: 3, sells: 'favorite-bistro', hint: 'coffee and croissants' },
  { id: 'ghirardelli', name: 'Ghirardelli', side: 'N', x0: 266.4, x1: 287, z: -307.3, h: 10.5, look: 'brick', wall: TAN, trim: CREAM, win: 'sweets', sign: 'ghirardelli', signH: 1.4, roofSign: 'ghirardelli-roof', blade: 'ghirardelli-blade', sells: 'ghirardelli', hint: 'sundaes and chocolate' },
  { id: 'vr', name: 'VR Adventures', side: 'N', x0: 287, x1: 294, z: -307, h: 9, look: 'modern', wall: 0x2a2c58, trim: 0x47c6e8, win: 'shop', sign: 'vr', signH: 1.2 },
  { id: 'socks', name: 'Socks & Bottoms', side: 'N', x0: 294, x1: 302, z: -306.8, h: 9.5, look: 'stucco', wall: CREAM, trim: 0x3f8f86, win: 'shop', sign: 'socks', signH: 1.1, awning: 0x2f8a80, sells: 'socks-bottoms', hint: 'socks. so many socks' },
  { id: 'kimmel', name: 'Jimmy Kimmel’s Comedy Club', side: 'N', x0: 302, x1: 317.3, z: -306.6, h: 11, look: 'modern', wall: DARK, trim: 0xc2342f, win: 'bar', sign: 'kimmel', signH: 2.2, sells: 'kimmel-club', hint: 'two-drink minimum' },
  { id: 'yard-house', name: 'Yard House', side: 'N', x0: 317.7, x1: 352, z: -315.4, h: 11, look: 'stone', wall: 0x8c7a62, trim: 0x2c2622, win: 'tap', sign: 'yardhouse', signH: 1.8, blade: 'yardhouse-blade', awning: 0x1b1b1e, umbrella: 0x25262a, patio: 3.6, sells: 'yard-house', hint: 'a yard of beer' },
  // ---- the south side, west to east; the first six are shop fronts on the Flamingo's long north wall
  { id: 'tix4', name: 'Tix4 Vegas', side: 'S', x0: 34, x1: 42, z: -279.2, h: 6.2, look: 'modern', wall: 0x15223e, trim: 0xe8b02c, win: 'shop', sign: 'tix4', signH: 1.2 },
  { id: 'starbucks', name: 'Starbucks', side: 'S', x0: 42, x1: 59, z: -279.3, h: 7, look: 'modern', wall: 0x3a3430, trim: 0x1f5d49, win: 'cafe', sign: 'starbucks', signH: 1.2, awning: 0x1f5d49, sells: 'starbucks-linq', hint: 'cold brew, a free puppuccino' },
  { id: 'haute', name: 'Haute Doggery', side: 'S', x0: 59, x1: 69.5, z: -279.4, h: 6.6, look: 'stucco', wall: 0xb3222a, trim: 0xe8b84a, win: 'diner', sign: 'haute', signH: 1.4, awning: 0xb3222a, sells: 'haute-doggery', hint: 'gourmet hot dogs' },
  { id: 'nectar', name: 'Nectar Life', side: 'S', x0: 69.5, x1: 76, z: -279.4, h: 6.2, look: 'stucco', wall: 0xf4e6ee, trim: 0xd86aa0, win: 'sweets', sign: 'nectar', signH: 1.1, sells: 'nectar', hint: 'bath bombs, soaps' },
  { id: 'gordon', name: 'Gordon Ramsay Fish & Chips', side: 'S', x0: 76, x1: 84, z: -279.5, h: 7.2, look: 'modern', wall: 0x14285a, trim: 0xc2282e, win: 'diner', sign: 'gordon', signH: 1.6, sells: 'gordon-ramsay', hint: 'fish and chips' },
  { id: 'breeze', name: 'Breeze Daiquiri Bar', side: 'S', x0: 84, x1: 91.2, z: -279.6, h: 6.4, look: 'modern', wall: 0x1c5668, trim: 0xe86ab0, win: 'bar', sign: 'breeze', signH: 1.2, awning: 0x147a86, sells: 'breeze', hint: 'yard daiquiris' },
  { id: 'i-love-sugar', name: 'I Love Sugar', side: 'S', x0: 112.8, x1: 135.3, z: -291.9, h: 11, look: 'modern', wall: WHITE, trim: 0xe8559c, win: 'candy', sign: 'ilovesugar', signH: 3, sells: 'ilovesugar', hint: 'two floors of candy' },
  { id: 'candy-martini', name: 'Candy Martini Bar', side: 'S', x0: 135.3, x1: 143.5, z: -291.9, h: 11, look: 'modern', wall: 0x3a1230, trim: 0xe8559c, win: 'bar', sign: 'candymartini', signH: 1.7, sells: 'candy-martini-bar', hint: 'giant candy martinis' },
  { id: 'honolulu', name: 'Honolulu Cookie Company', side: 'S', x0: 143.5, x1: 165, z: -292.1, h: 9, look: 'stone', wall: CREAM, trim: 0x8a5a2e, win: 'sweets', sign: 'honolulu', signH: 1.2, awning: 0xa8642c, sells: 'honolulu-cookie', hint: 'pineapple shortbread' },
  { id: 'tilted-kilt', name: 'Tilted Kilt', side: 'S', x0: 165, x1: 193.3, z: -292.2, h: 11.5, look: 'stone', wall: STONE, trim: CREAM, win: 'pub', sign: 'kilt', signH: 1.8, awning: 0x9c2028, umbrella: 0x9c2028, patio: 3, sells: 'tilted-kilt', hint: 'pints and wings' },
  { id: 'flour-barley', name: 'Flour & Barley', side: 'S', x0: 193.6, x1: 237.2, z: -281.7, h: 10.5, look: 'stone', wall: STONE, trim: CREAM, win: 'pizza', sign: 'flour', signH: 1.7, awning: 0xc22630, umbrella: 0xc22630, patio: 3.4, sells: 'flour-barley', hint: 'brick oven pizza' },
  { id: 'brooklyn', name: 'Brooklyn Bowl', side: 'S', x0: 277.3, x1: 296.7, z: -295.2, h: 13.5, look: 'brick', wall: 0x8a3a2c, trim: 0x2a2a30, win: 'bowl', sign: 'brooklyn', signH: 2.8, blade: 'brooklyn-blade', enter: true },
  { id: 'empty-bay', name: 'An empty shop', side: 'S', x0: 296.7, x1: 310.2, z: -295.1, h: 10, look: 'stone', wall: STONE, trim: CREAM, win: 'shop', sign: 'coming', signH: 2.6 },
  { id: 'pier30', name: 'Pier 30', side: 'S', x0: 310.2, x1: 324.8, z: -295, h: 9.5, look: 'stucco', wall: 0xf0f0ea, trim: 0x1d4a7a, win: 'shop', sign: 'pier30', signH: 1.3, awning: 0x1d4a7a, sells: 'pier30', hint: 'board shorts, shades' },
  { id: 'harley', name: 'Harley-Davidson', side: 'S', x0: 324.8, x1: 336, z: -295, h: 10.5, look: 'brick', wall: 0x4a3a34, trim: 0xe07a1c, win: 'shop', sign: 'harley', signH: 1.5, sells: 'harley', hint: 'tees, caps, riding gear' },
  { id: 'maxies', name: 'Maxie’s', side: 'S', x0: 336, x1: 352.2, z: -294.9, h: 10, look: 'stucco', wall: 0xd8c6a4, trim: 0x7a2430, win: 'diner', sign: 'maxies', signH: 1.5, awning: 0x7a2430, umbrella: 0xe8d8b0, patio: 2.8, sells: 'maxies', hint: 'pancakes, bottomless mimosas' },
];

/** The In-N-Out's front (suite L24): the restaurant itself is src/gameplay's; here it is a plain wall behind it. */
export const IN_N_OUT = { x0: 237.3, x1: 250.1, z: -282.6 } as const;

/** The walk's paving: x0, x1, z0, z1. */
export const WALK: readonly (readonly [number, number, number, number])[] = [
  [3, 30.6, -290.2, -277.5],
  [30.6, 62.4, -289.4, -277.7],
  [62.4, 91.3, -292.2, -278],
  [91.3, 101.6, -301, -274],
  [101.6, 113, -307.4, -274],
  [113, 193.4, -306.3, -291.7],
  [193.4, 210.8, -311.4, -281.5],
  [210.8, 251.5, -310.2, -281.4],
  [251.5, 266.3, -306.2, -282.8],
  [266.3, 317.5, -307.5, -294.8],
  [317.5, 352.4, -315.4, -294.8],
  [352.4, 368, -330, -308.3],
  [368, 410.6, -321, -303.3], // on to the wheel's door
];

/** The fountain's ring in the plaza, as mapped (way/402543923). */
export const FOUNTAIN: readonly (readonly [number, number])[] = [
  [227.4, -291], [227.3, -292.8], [228.1, -294.6], [229.7, -296.2], [231.9, -297.6], [234.4, -298.7], [237.1, -299.5], [239.7, -299.9], [241.9, -299.7], [243.7, -299],
  [244.7, -297.7], [244.7, -296], [243.8, -294.2], [242.2, -292.6], [240.1, -291.1], [237.7, -289.9], [235.1, -289.1], [232.6, -288.6], [230.3, -288.8], [228.5, -289.5],
];

/** The sign tower at the mouth of the walk: 130 ft, three sides, rebuilt in May 2026. */
export const PYLON = { x: 1, z: -284, r: 3.2, top: 39.6, screens: 9 } as const;

/** Fly LINQ: twelve storeys up at the Strip, 1,121 ft of wire, down at the wheel's end. */
export const FLY = { x0: 4.6, x1: 32.4, z0: -303, z1: -290.9, deck: 33.4, roof: 39.5, land: { x: 356.5, z: -312, y: 12.4 }, lines: 10 } as const;

/** Where people stroll here [x, z, ...], clear of the patios, planters and lamps: the whole way from the Strip to the wheel, and rounds of the square and the fountain. The Strip's own crowd walks them (stripRoads). */
export const PROMENADE_ROUNDS: readonly { points: readonly number[]; width: number; density: number }[] = [
  { points: [15, -284.7, 106, -284.7, 108, -299.4, 208, -299.5, 222, -302, 283, -302, 300, -301.3, 350, -301.3, 350.3, -310.4, 356.5, -310.4, 356.5, -317.4, 364.4, -317.4, 366.2, -319, 386, -319], width: 1.9, density: 15 },
  { points: [199, -298.6, 223.6, -298.6, 223.6, -288.2, 199, -288.2, 199, -298.6], width: 1.4, density: 14 },
  { points: [225, -286.8, 247.2, -286.8, 247.2, -301.6, 225, -301.6, 225, -286.8], width: 1.2, density: 14 },
];

const FLY_MID = (FLY.z0 + FLY.z1) / 2;
/** Where line `i` of the zipline is at `t` of its way (world metres; the wire sags a little). Who hangs on it is 2.6 m lower. */
export function lineAt(i: number, t: number): [number, number, number] {
  const [y0, y1] = [FLY.deck + 3.2, FLY.land.y + 3.2];
  return [FLY.x1 + (FLY.land.x - FLY.x1) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 3.4, FLY_MID + (FLY.land.z - FLY_MID) * t + (i - (FLY.lines - 1) / 2) * 1.05];
}
