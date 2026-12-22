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
const MC = ['#b3141f', '#ffc72c'] as const;
const WAG = ['#f4f2ee', '#e01a33'] as const;
const DIN = ['#c8141e', '#ffd23a'] as const;
const SBUX = ['#00623b', '#ffffff'] as const;
const DARK = ['#17181c', '#f4e6c0'] as const;

export const STREET_SHOPS: readonly StreetShop[] = [
  s('way/816094564', 'Recharge Zone', 'display', ['#1c3f7a', '#ffffff'], 'street-corner', 'cold drinks, chips and lottery talk'),
  s('way/674358786', 'Harley-Davidson', 'gifts', ['#17181c', '#ff7a1a'], 'street-harley', 'the tee that says Las Vegas'),
  s('way/457939126', 'Green Valley Grocery', 'display', ['#0f6a3a', '#ffffff'], 'street-corner', 'cold drinks, chips and lottery talk'),
  s('way/180250509', 'McDonald’s', 'cafe', MC, 'mcdonalds-trop', 'fries, always hot', [36.6, 2761.5]),
  s('way/180250509', 'JF Bakery', 'cafe', ['#5a3420', '#fff0d0'], 'street-bakery', 'warm bread and a box of pastries', [36.3, 2748]),
  s('way/180250509', 'Subway', 'cafe', ['#0a6a3c', '#ffd23a'], 'street-subway', 'a footlong, cut in half', [37, 2724.2]),
  s('way/180250509', 'Panda Express', 'cafe', RED, 'fm-panda', 'orange chicken by the pound', [37.1, 2708.9]),
  s('way/364846548', 'Nirvana Hotel', 'gifts', ['#4a2a6a', '#ffe9b0']),
  s('way/402587340', 'ampm', 'display', ['#1d3f9a', '#ffffff'], 'street-corner', 'cold drinks, chips and lottery talk'),
  s('way/95224290', 'Walgreens', 'display', WAG, 'walgreens-polo', 'sunscreen, smokes and snacks'),
  s('way/133885466', 'CVS Pharmacy', 'display', ['#f6f3ee', '#cc0f1c'], 'cvs-sky', 'aspirin, water and a long receipt'),
  s('way/52134170', 'Starbucks', 'cafe', SBUX, 'tv-starbucks', 'a tall one for a small cat', [-71, 950.2]),
  s('way/52134170', 'Whataburger', 'cafe', ['#f26a1b', '#ffffff'], 'street-whataburger', 'upstairs, all night: the big orange burger', [-71, 967.3]),
  s('way/1421481100', 'Ross Dress for Less', 'fashion', ['#0d4f8c', '#ffffff'], 'showcase-ross', 'four racks deep, dig for it', [-63, 662]),
  s('way/1421481100', 'Arte Museum', 'gifts', DARK),
  s('way/1212809711', 'The Henry', 'cafe', DARK, 'street-henry', 'the short-rib grilled cheese', [-66, 512]),
  s('way/1212809711', 'Starbucks', 'cafe', SBUX, 'tv-starbucks', 'a tall one for a small cat', [-66, 606]),
  s('way/364846540', 'Spanish Steps', 'cafe', ['#7a1f3a', '#ffe9b0'], 'fat-tuesday', 'frozen drinks on the steps'),
  s('way/402543932', 'Carnaval Court', 'cafe', ['#4a1a6a', '#ffd24a'], 'osheas', 'an outdoor bar with a band'),
  s('way/543638212', 'Starbucks', 'cafe', SBUX, 'tv-starbucks', 'a tall one for a small cat'),
  s('way/331347691', 'Tacos el Pastor', 'cafe', ['#0f6a3a', '#fff0d0'], 'cv-tacos-el-pastor', 'al pastor off the spit', [789, -1862]),
  s('way/331347691', 'Luna Lounge', 'cafe', ['#1d1440', '#c9a2ff'], 'cv-luna-lounge', 'cold beer and video poker', [806, -1893]),
  s('way/276427198', 'Tacos El Gordo', 'cafe', RED, 'cv-tacos-el-gordo', 'adobada, no spoons'),
  s('way/1419057375', 'Strip Liquor', 'display', ['#17181c', '#ffd23a'], 'cv-strip-liquor', 'a bottle and a bag of ice'),
  s('way/160585814', 'Walgreens', 'display', WAG, 'walgreens-polo', 'sunscreen, smokes and snacks'),
  s('way/1381561598', 'Denny’s', 'cafe', DIN, 'showcase-dennys', 'pancakes and coffee, all night'),
  s('way/160585820', '7-Eleven', 'display', ['#f4f2ee', '#0f7a4a'], 'street-seven', 'a cold cup the size of Lou'),
  s('way/160585816', 'Ross Dress for Less', 'fashion', ['#0d4f8c', '#ffffff'], 'showcase-ross', 'four racks deep, dig for it'),
  s('way/160585815', 'Peppermill', 'cafe', ['#0f5a34', '#8affb0'], 'street-peppermill', 'the fruit plate for four, eaten by one'),
  s('way/180250447', 'McDonald’s', 'cafe', MC, 'mcdonalds-trop', 'fries, always hot'),
  s('way/364843230', 'Travelodge', 'gifts', ['#1d3f7a', '#ffd23a'], 'travelodge-desk', 'the front desk'),
  s('way/276426488', 'Walgreens', 'display', WAG, 'walgreens-polo', 'sunscreen, smokes and snacks'),
  s('relation/6138875', 'Fun City Motel', 'gifts', ['#1c5a8a', '#ffe066']),
  s('way/160585309', 'Bonanza Gift Shop', 'gifts', ['#7a1218', '#ffe066'], 'linq-souvenirs', 'the world’s largest gift shop, says the sign'),
  s('way/276426491', 'Strip Gun Club', 'display', ['#17181c', '#e03030']),
  s('way/364840690', 'El Mirador Motel', 'gifts', ['#8a3a1a', '#fff0d0']),
  s('way/364840693', 'Holiday Motel', 'gifts', ['#0f5a6a', '#ffe9a0']),
  s('way/284940187', 'Carl’s Jr.', 'cafe', ['#ffd23a', '#b5121b'], 'street-carls', 'a star on a burger'),
  s('way/364845140', 'IHOP', 'cafe', ['#1a4fa0', '#ffffff'], 'street-ihop', 'a stack as tall as the cat'),
  s('way/1265036423', 'Rummel Motel', 'gifts', ['#a83a1a', '#fff0d0']),
  s('way/1213440758', 'Atomic Golf', 'cafe', ['#17181c', '#4adfff']),
  s('way/1236725970', 'Denny’s', 'cafe', DIN, 'showcase-dennys', 'pancakes and coffee, all night'),
  s('way/364846568', 'Tacos Mexico', 'cafe', ['#0f6a3a', '#ffffff'], 'cv-tacos-el-pastor', 'tacos till late'),
  s('way/364845142', 'Oasis Motel', 'gifts', ['#0f7a6a', '#fff0d0']),
  s('way/316303724', 'Native American Jewelry', 'display', ['#1d6a7a', '#ffe9b0'], 'street-jewelry', 'silver and turquoise'),
  s('way/316303726', 'Chapel of the Flowers', 'gifts', ['#f4eef0', '#8a3a5a']),
  s('way/316303727', '7-Eleven', 'display', ['#f4f2ee', '#0f7a4a'], 'street-seven', 'a cold cup the size of Lou'),
  s('way/364845149', 'Luv-It Frozen Custard', 'cafe', ['#1a5aa8', '#ffffff'], 'street-luvit', 'a Western sundae, since 1973'),
  s('way/316303728', 'ampm', 'display', ['#1d3f9a', '#ffffff'], 'street-corner', 'cold drinks, chips and lottery talk'),
  s('way/364845146', 'Bajamar', 'cafe', ['#0f6a9a', '#ffffff'], 'street-bajamar', 'Baja fish tacos'),
  s('way/364845147', 'Tortas Ahogadas', 'cafe', ['#a8321a', '#ffe9b0'], 'street-tortas', 'a torta drowned in red sauce'),
  s('way/316303731', 'Viva Las Arepas', 'cafe', ['#d8281e', '#ffe066'], 'street-arepas', 'an arepa split and stuffed'),
];
