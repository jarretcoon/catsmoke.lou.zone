// Who really trades in the plain buildings along the true-size Boulevard (everything that is not a hand-made landmark): names and places from
// OpenStreetMap (© OpenStreetMap contributors, ODbL) as edited up to December 2026, the doubtful ones looked up again. South to north. A building that is
// not here gets blinds, posters and a steel door: no made-up shop, and nothing that looks like a way in.

/** Which street window a shop gets (streetFront.ts CELL). */
export type ShopLook = 'display' | 'cafe' | 'gifts' | 'fashion';

export interface StreetShop {
  /** The building's outline. */
  readonly id: string;
  readonly name: string;
  readonly look: ShopLook;
  /** Where in the building it is, when it shares it; else the middle of its best wall. */
  readonly at?: readonly [x: number, z: number];
  /** What F opens at its door; a name without one is only a name (a motel, a chapel). */
  readonly catalog?: string;
  readonly hint?: string;
  /** The board's ground and letters. */
  readonly colors: readonly [ground: string, letters: string];
}

const s = (id: string, name: string, look: ShopLook, colors: readonly [string, string], catalog?: string, hint?: string, at?: readonly [number, number]): StreetShop => ({ id, name, look, colors, catalog, hint, at });
const RED = ['#b5121b', '#ffffff'] as const;
const SBUX = ['#00623b', '#ffffff'] as const;
const DARK = ['#17181c', '#f4e6c0'] as const;

export const STREET_SHOPS: readonly StreetShop[] = [
  s('way/364846548', 'Nirvana Hotel', 'gifts', ['#4a2a6a', '#ffe9b0']),
  s('way/1421481100', 'Ross Dress for Less', 'fashion', ['#0d4f8c', '#ffffff'], 'showcase-ross', 'four racks deep, dig for it', [-63, 662]),
  s('way/1421481100', 'Arte Museum', 'gifts', DARK),
  s('way/1212809711', 'The Henry', 'cafe', DARK, 'street-henry', 'the short-rib grilled cheese', [-66, 512]),
  s('way/1212809711', 'Starbucks', 'cafe', SBUX, 'tv-starbucks', 'a tall one for a small cat', [-66, 606]),
  s('way/364846540', 'Spanish Steps', 'cafe', ['#7a1f3a', '#ffe9b0'], 'fat-tuesday', 'frozen drinks on the steps'),
  s('way/402543932', 'Carnaval Court', 'cafe', ['#4a1a6a', '#ffd24a'], 'osheas', 'an outdoor bar with a band'),
  s('way/1419057375', 'Strip Liquor', 'display', ['#17181c', '#ffd23a'], 'cv-strip-liquor', 'a bottle and a bag of ice'),
  s('way/364843230', 'Travelodge', 'gifts', ['#1d3f7a', '#ffd23a'], 'travelodge-desk', 'the front desk'),
  s('relation/6138875', 'Fun City Motel', 'gifts', ['#1c5a8a', '#ffe066']),
  s('way/276426491', 'Strip Gun Club', 'display', ['#17181c', '#e03030']),
  s('way/364840690', 'El Mirador Motel', 'gifts', ['#8a3a1a', '#fff0d0']),
  s('way/364840693', 'Holiday Motel', 'gifts', ['#0f5a6a', '#ffe9a0']),
  s('way/364845140', 'IHOP', 'cafe', ['#1a4fa0', '#ffffff'], 'street-ihop', 'a stack as tall as the cat'),
  s('way/1265036423', 'Rummel Motel', 'gifts', ['#a83a1a', '#fff0d0']),
  s('way/1213440758', 'Atomic Golf', 'cafe', ['#17181c', '#4adfff']),
  s('way/364846568', 'Tacos Mexico', 'cafe', ['#0f6a3a', '#ffffff'], 'cv-tacos-el-pastor', 'tacos till late'),
  s('way/364845142', 'Oasis Motel', 'gifts', ['#0f7a6a', '#fff0d0']),
  s('way/316303724', 'Native American Jewelry', 'display', ['#1d6a7a', '#ffe9b0'], 'street-jewelry', 'silver and turquoise'),
  s('way/364845146', 'Bajamar', 'cafe', ['#0f6a9a', '#ffffff'], 'street-bajamar', 'Baja fish tacos'),
  s('way/364845147', 'Tortas Ahogadas', 'cafe', ['#a8321a', '#ffe9b0'], 'street-tortas', 'a torta drowned in red sauce'),
];
