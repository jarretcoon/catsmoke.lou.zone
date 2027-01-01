// The doors Lou can walk through on the true-size map, one line each: on the radar, the whole map (M) and the phone's Map from anywhere, and in the place
// text the nearest one within a quarter of a mile ("Paris Las Vegas • Neon Night • Bellagio door 290 yd west"). Plain data (Node reads it in
// checks/unit/realmap.test.mjs); `inside` is the row in src/gameplay/insides.ts.

import type { MapMarker } from '../minimap';

export interface Door {
  readonly inside: string;
  /** The middle of the doorway, world metres. */
  readonly x: number;
  readonly z: number;
  /** Its floor, where that is not the street. */
  readonly y?: number;
  readonly glyph: string;
  readonly color: string;
  /** What the place text calls it. */
  readonly name: string;
  /** From how far away the place text leads to it, yards (a quarter of a mile, when not set). */
  readonly tells?: number;
  /** Its room is part of the landmark round it (`inside` is that landmark's district), not a row of insides.ts. */
  readonly landmark?: true;
  /** Something else marks it on the maps (a home: src/homes.ts). */
  readonly unmarked?: true;
}

export const DOORS: readonly Door[] = [
  { inside: 'inside-t1-baggage', x: 2114.4, z: 3345.8, glyph: '🧳', color: '#8fd0ff', name: 'Terminal 1 door' },
  { inside: 'inside-lou-house', x: 3930, z: -916, glyph: '🔑', color: '#9fe0a8', name: 'Ottawa Drive house', tells: 200, unmarked: true },
  { inside: 'inside-pet-hospital', x: 2860.03, z: -9.9, glyph: '🐾', color: '#b9e08a', name: 'Paradise Pet Hospital', tells: 160 },
  { inside: 'inside-metro-station', x: -96, z: 3374.5, glyph: '🚓', color: '#7fa8ff', name: 'Metro station door', tells: 200 },
  { inside: 'hero-shelby', x: -633.3, z: 4726, glyph: '🏁', color: '#6f9bff', name: 'Shelby museum door', landmark: true },
  { inside: 'hero-west-air', x: 175.5, z: 3465.6, glyph: '🛩️', color: '#c9b48a', name: 'NetJets lobby door', tells: 260, landmark: true },
  { inside: 'inside-virgin', x: 1703.4, z: 681, glyph: '🎰', color: '#ff5a4d', name: 'Virgin Hotels door' },
  { inside: 'inside-westgate', x: 1846.3, z: -2321.9, glyph: '🏈', color: '#ffd23a', name: 'Westgate door' },
  { inside: 'inside-rio', x: -1387.5, z: -184.1, glyph: '🎭', color: '#ff7ab8', name: 'Rio door' },
  { inside: 'inside-area15', x: -808.3, z: -1875.4, glyph: '🌳', color: '#a98bff', name: 'AREA15 door' },
  { inside: 'inside-stadium', x: -898.8, z: 2554.3, y: 6.5, glyph: '🏈', color: '#d6dbe2', name: 'Stadium north door' },
  { inside: 'inside-ellis-island', x: 798.1, z: 202.8, glyph: '🎰', color: '#ff5a4d', name: 'Ellis Island door' },
  { inside: 'inside-tuscany', x: 1142, z: 172.2, glyph: '🎰', color: '#ff5a4d', name: 'Tuscany door' },
  { inside: 'inside-silver-sevens', x: 1793.5, z: 83.8, glyph: '🎰', color: '#ff5a4d', name: 'Silver Sevens door' },
  { inside: 'hero-bonanza', x: 1311, z: -3235, glyph: '🎁', color: '#ffd24d', name: 'Bonanza Gift Shop door', tells: 260, landmark: true },
  { inside: 'hero-atomic-golf', x: 1619.2, z: -3832.6, glyph: '⛳', color: '#d86aff', name: 'Atomic Golf door', tells: 260, landmark: true },
  { inside: 'hero-sixty-three', x: -84.5, z: 676.5, y: 6.3, glyph: '🖼️', color: '#8fd0ff', name: 'Arte Museum door', tells: 200, landmark: true },
  { inside: 'inside-palace-station', x: -132.4, z: -3143.5, glyph: '🎰', color: '#ff8a3c', name: 'Palace Station door' },
  { inside: 'inside-oyo', x: 447.8, z: 1610.6, glyph: '🎰', color: '#ff4a3c', name: 'OYO casino door' },
  { inside: 'inside-mardi-gras', x: 1630.4, z: -1172.3, glyph: '🎭', color: '#c98bff', name: 'Mardi Gras door' },
  { inside: 'inside-hofbrau', x: 1904, z: 786, glyph: '🍺', color: '#3c7ed0', name: 'Hofbräuhaus door' },
  { inside: 'inside-stage-door', x: 382.2, z: 14.6, glyph: '🍺', color: '#ffd428', name: 'Stage Door door' },
  { inside: 'inside-aztec-inn', x: 1497.7, z: -3474, glyph: '🎰', color: '#5cf2e4', name: 'Aztec Inn door' },
  { inside: 'inside-double-down', x: 2022, z: 1040, glyph: '🎸', color: '#ff5a4d', name: 'Double Down door' },
  { inside: 'inside-gold-spike', x: 2877.4, z: -6209.6, glyph: '🕹️', color: '#ffc84a', name: 'Gold Spike door' },
  { inside: 'inside-wynn-pools', x: 685.6, z: -1278.1, glyph: '🏖️', color: '#ffb066', name: 'Wynn pools door' },
  { inside: 'inside-cabana', x: 703, z: -1139.1, glyph: '🍹', color: '#ff7a5a', name: 'Cabana Bar & Casino' },
  { inside: 'inside-dottys-west', x: -779.3, z: -3209.9, glyph: '☕', color: '#e8c274', name: 'Dotty’s door (Sahara)' },
  { inside: 'inside-dottys-east', x: 4802.8, z: 1441.1, glyph: '☕', color: '#e8c274', name: 'Dotty’s door (Eastern)' },
  { inside: 'inside-south-point', x: -164.6, z: 11491.8, glyph: '🎰', color: '#e8b04a', name: 'South Point door' },
  { inside: 'inside-red-rock', x: -14472.4, z: -4679.9, glyph: '🎰', color: '#e07a38', name: 'Red Rock door' },
  { inside: 'inside-green-valley', x: 7566.23, z: 10414.92, glyph: '🎰', color: '#e8c27a', name: 'Green Valley Ranch door' },
  { inside: 'inside-orleans', x: -2600.9, z: 1424.5, glyph: '🎭', color: '#c88aff', name: 'The Orleans door' },
  { inside: 'inside-gold-coast', x: -1787, z: -151, glyph: '🎳', color: '#ffb84a', name: 'Gold Coast door' },
  { inside: 'inside-silverton', x: -981.7, z: 8192.7, glyph: '🐟', color: '#5ad0ff', name: 'Silverton door' },
  { inside: 'inside-samstown', x: 9892.65, z: 265.8, glyph: '🤠', color: '#ffb04a', name: 'Sam’s Town door' },
  { inside: 'inside-boulderstation', x: 7904.6, z: -1977.6, glyph: '🚂', color: '#ffb04a', name: 'Boulder Station door' },
  { inside: 'inside-durango', x: -9827.6, z: 5714, glyph: '🌵', color: '#f0a860', name: 'Durango door' },
  { inside: 'inside-m-resort', x: 212.2, z: 16712.15, glyph: 'Ⓜ️', color: '#7ec8ff', name: 'M Resort door' },
  { inside: 'inside-sunset-station', x: 11930, z: 5899.4, glyph: '🌅', color: '#ff9a4a', name: 'Sunset Station door' },
  { inside: 'inside-suncoast', x: -10640, z: -5975.5, glyph: '🌞', color: '#ffb84a', name: 'Suncoast door' },
  { inside: 'inside-santa-fe-station', x: -6430.4, z: -15059.2, glyph: '🪶', color: '#ff8a4a', name: 'Santa Fe Station door' },
  { inside: 'inside-aliante', x: -760.2, z: -19694.85, glyph: '🐦', color: '#5ac8f0', name: 'Aliante door' },
  { inside: 'inside-t3', x: 2997, z: 3145.7, glyph: '🧳', color: '#8fd0ff', name: 'Terminal 3, Door 55' },
  { inside: 'inside-abc-fremont', x: 2431, z: -6257, glyph: 'ABC', color: '#5ab4ff', name: 'ABC Store' },
  { inside: 'inside-golden-nugget', x: 2530, z: -6203, glyph: '🎰', color: '#ffd24d', name: 'Golden Nugget door' },
  { inside: 'inside-binions', x: 2545, z: -6222, glyph: '🎰', color: '#ffd24d', name: "Binion's door" },
  { inside: 'inside-circa', x: 2420.5, z: -6286.2, glyph: '🎰', color: '#ffd24d', name: 'Circa door' },
  { inside: 'inside-four-queens', x: 2631.5, z: -6151.1, glyph: '🎰', color: '#ffd24d', name: 'Four Queens door' },
  { inside: 'inside-the-d', x: 2730.5, z: -6098.7, glyph: '🎰', color: '#ffd24d', name: 'The D door' },
  { inside: 'inside-fremont-casino', x: 2617, z: -6182.2, glyph: '🎰', color: '#ffd24d', name: 'Fremont casino door' },
  { inside: 'inside-golden-gate', x: 2398.5, z: -6272.9, glyph: '🎰', color: '#ffd24d', name: 'Golden Gate door' },
  { inside: 'inside-plaza', x: 2357.9, z: -6307.5, glyph: '🎰', color: '#ffd24d', name: 'Plaza door' },
  { inside: 'inside-el-cortez', x: 3016.1, z: -6020.5, glyph: '🎰', color: '#ffd24d', name: 'El Cortez door' },
  { inside: 'inside-downtown-grand', x: 2775.6, z: -6302.5, glyph: '🎰', color: '#ffd24d', name: 'Downtown Grand door' },
  { inside: 'inside-california', x: 2558.9, z: -6433.5, glyph: '🎰', color: '#ffd24d', name: 'California door' },
  { inside: 'inside-main-street', x: 2478.4, z: -6539.5, glyph: '🎰', color: '#ffd24d', name: 'Main Street door' },
  { inside: 'inside-bellagio', x: -258, z: 323, glyph: '🎰', color: '#ffd24d', name: 'Bellagio door' },
  { inside: 'inside-abc-miracle-mile', x: 24, z: 632, glyph: 'ABC', color: '#5ab4ff', name: 'ABC Store' },
  { inside: 'inside-innout-linq', x: 243.7, z: -282.75, glyph: '🍔', color: '#ffc72c', name: 'In-N-Out' },
  { inside: 'inside-innout-blvd', x: 15.4, z: 950.97, y: 14.4, glyph: '🍔', color: '#ffc72c', name: 'In-N-Out on the BLVD roof' },
  { inside: 'inside-innout-deanmartin', x: -874.75, z: 1505.95, glyph: '🍔', color: '#ffc72c', name: 'In-N-Out' },
  { inside: 'inside-innout-unlv', x: 3166, z: 1190.4, glyph: '🍔', color: '#ffc72c', name: 'In-N-Out' },
  { inside: 'inside-sphere', x: 924.2, z: -771.1, glyph: '🔮', color: '#7fc4ff', name: 'Sphere main entry' },
  { inside: 'inside-sphere', x: 982.9, z: -772.7, glyph: '🔮', color: '#7fc4ff', name: 'Sphere plaza entry' },
  { inside: 'inside-sphere', x: 896.4, z: -747.0, glyph: '🔮', color: '#7fc4ff', name: 'Sphere west entry' },
  { inside: 'inside-luxor', x: -171, z: 2156, glyph: '🎰', color: '#ffd24d', name: 'Luxor door' },
  { inside: 'inside-nyny', x: -82.5, z: 1413, glyph: '🎰', color: '#ffd24d', name: 'New York-New York door' },
  { inside: 'inside-mgm', x: 14, z: 1457.5, glyph: '🎰', color: '#ffd24d', name: 'MGM Grand door' },
  { inside: 'inside-linq-casino', x: 52.6, z: -289.7, glyph: '🎰', color: '#ffd24d', name: 'The LINQ casino door' },
  { inside: 'inside-vanderpump', x: 4.7, z: -6.5, glyph: '🎰', color: '#ffd24d', name: 'Vanderpump door' },
  { inside: 'inside-flamingo', x: 8.6, z: -102, glyph: '🎰', color: '#ffd24d', name: 'Flamingo door' },
  { inside: 'inside-caesars', x: -148.4, z: -140, glyph: '🎰', color: '#ffd24d', name: 'Caesars Palace door' },
  { inside: 'inside-harrahs', x: 27, z: -484, glyph: '🎰', color: '#ffd24d', name: "Harrah's door" },
  { inside: 'inside-casino-royale', x: 59, z: -644, glyph: '🎰', color: '#ffd24d', name: 'Casino Royale door' },
  { inside: 'inside-venetian', x: 192, z: -797.3, glyph: '🎰', color: '#ffd24d', name: 'Venetian door' },
  { inside: 'inside-palazzo', x: 322, z: -987, glyph: '🎰', color: '#ffd24d', name: 'Palazzo door' },
  { inside: 'inside-ti', x: 177.4, z: -1067.5, glyph: '🎰', color: '#ffd24d', name: 'Treasure Island door' },
  { inside: 'inside-wynn', x: 569.35, z: -1382.9, glyph: '🎰', color: '#ffd24d', name: 'Wynn door' },
  { inside: 'inside-encore', x: 669.5, z: -1489, glyph: '🎰', color: '#ffd24d', name: 'Encore door' },
  { inside: 'inside-resorts', x: 671, z: -2059.5, glyph: '🎰', color: '#ffd24d', name: 'Resorts World door' },
  { inside: 'inside-slots', x: 899.5, z: -2327.8, glyph: '🎰', color: '#ffd24d', name: 'Slots-A-Fun door' },
  { inside: 'inside-circus', x: 890, z: -2444, glyph: '🎰', color: '#ffd24d', name: 'Circus Circus door' },
  { inside: 'inside-fontainebleau', x: 1046, z: -2489, glyph: '🎰', color: '#ffd24d', name: 'Fontainebleau door' },
  { inside: 'inside-sahara', x: 1363, z: -3018.7, glyph: '🎰', color: '#ffd24d', name: 'Sahara door' },
  { inside: 'inside-strat', x: 1564.5, z: -3596, glyph: '🎰', color: '#ffd24d', name: 'The Strat door' },
  { inside: 'inside-forum-shops', x: -18, z: -502.8, glyph: '🛍️', color: '#e58cff', name: 'Forum Shops door' },
  { inside: 'inside-fashion', x: 357.3, z: -1360, glyph: '🛍️', color: '#e58cff', name: 'Fashion Show door' },
  { inside: 'inside-adventuredome', x: 722, z: -2553, glyph: '🎢', color: '#ff7d5a', name: 'Adventuredome door' },
  { inside: 'inside-brooklyn-bowl', x: 287, z: -294.95, glyph: '🎳', color: '#ff9d3a', name: 'Brooklyn Bowl door' },
  { inside: 'inside-abc-blvd', x: 10.75, z: 907.9, glyph: 'ABC', color: '#5ab4ff', name: 'ABC Store' },
  { inside: 'inside-jd-blvd', x: 10.55, z: 920.3, glyph: '🛍️', color: '#e58cff', name: 'JD Sports at BLVD' },
  { inside: 'inside-hm-blvd', x: 10.52, z: 936.8, glyph: '🛍️', color: '#e58cff', name: 'H&M at BLVD' },
  { inside: 'inside-adidas-blvd', x: 10.71, z: 996.68, glyph: '🛍️', color: '#e58cff', name: 'adidas at BLVD' },
  { inside: 'inside-lululemon-blvd', x: 10.96, z: 1005.4, glyph: '🛍️', color: '#e58cff', name: 'lululemon at BLVD' },
  { inside: 'inside-abercrombie-blvd', x: 11.12, z: 1019.6, glyph: '🛍️', color: '#e58cff', name: 'Abercrombie & Fitch' },
  { inside: 'inside-pandora-blvd', x: 11.1, z: 1026, glyph: '🛍️', color: '#e58cff', name: 'Pandora at BLVD' },
  { inside: 'inside-puma-blvd', x: 7.06, z: 1064.96, glyph: '🛍️', color: '#e58cff', name: 'PUMA at BLVD' },
  { inside: 'inside-howya-blvd', x: 51.2, z: 986.3, glyph: '🍕', color: '#ff9d5a', name: "How Ya Dough'n, BLVD roof" },
  { inside: 'inside-abc-showcase', x: 8, z: 1198.6, glyph: 'ABC', color: '#5ab4ff', name: 'ABC Store' },
  { inside: 'inside-mms-world', x: 8, z: 1285.7, glyph: '🍬', color: '#ff5a5a', name: 'M&M\'S World door' },
  { inside: 'inside-peppermill', x: 844.6, z: -2081.1, glyph: '🍸', color: '#ff7ad8', name: 'Peppermill door' },
  { inside: 'inside-whataburger', x: -71, z: 967.1, glyph: '🍔', color: '#ff8a2a', name: 'Whataburger' },
  { inside: 'inside-excalibur', x: -125, z: 1648, glyph: '🎰', color: '#ffd24d', name: 'Excalibur door' },
  { inside: 'inside-mandalay', x: -165, z: 2512.5, glyph: '🎰', color: '#ffd24d', name: 'Mandalay Bay door' },
  { inside: 'inside-park-mgm', x: -63.5, z: 1120, glyph: '🎰', color: '#ffd24d', name: 'Park MGM door' },
  // (it has a second way in, on CityCenter Place at (-129.5, 858.9): the maps show one door of a place)
  { inside: 'inside-crystals', x: -74.2, z: 774.6, glyph: '🛍️', color: '#e58cff', name: 'Shops at Crystals door' },
  { inside: 'inside-aria', x: -326.5, z: 846.5, glyph: '🎰', color: '#ffd24d', name: 'Aria door' },
  { inside: 'inside-cosmo', x: -65, z: 570, glyph: '🎰', color: '#ffd24d', name: 'Cosmopolitan door' },
  { inside: 'inside-planet-hollywood', x: 17.5, z: 575, glyph: '🎰', color: '#ffd24d', name: 'Planet Hollywood door' },
  { inside: 'inside-paris', x: 28, z: 284, glyph: '🎰', color: '#ffd24d', name: 'Paris door' },
  { inside: 'inside-horseshoe', x: 189.5, z: 89, glyph: '🎰', color: '#ffd24d', name: 'Horseshoe door' },
  { inside: 'inside-miracle-mile-shops', x: 11, z: 514, glyph: '🛍️', color: '#e58cff', name: 'Miracle Mile Shops' },
  { inside: 'inside-grand-bazaar', x: 42.4, z: 119, glyph: '🛍️', color: '#e58cff', name: 'Grand Bazaar Shops' },
  { inside: 'inside-via-bellagio', x: -64, z: 73.5, glyph: '🛍️', color: '#e58cff', name: 'Via Bellagio' },
  { inside: 'inside-category10', x: 3.4, z: -267.2, glyph: '🤠', color: '#ffb45a', name: 'Category 10 door' },
  { inside: 'inside-shark-reef', x: -331, z: 2903, glyph: '🦈', color: '#4fd0e0', name: 'Shark Reef door' },
  { inside: 'inside-flamingo-garden', x: 105.8, z: -274.5, glyph: '🦩', color: '#ff9ecb', name: 'Flamingo garden' },
  { inside: 'inside-wynn-lake', x: 568, z: -1278.2, glyph: '🍸', color: '#8fd0ff', name: 'Lake of Dreams' },
];

/** The markers of the doors that no marker already on the map stands for (a loaded store brings its own). */
export function doorMarkers(shown: readonly MapMarker[]): MapMarker[] {
  return DOORS.filter((d) => !d.unmarked).filter((d) => !shown.some((m) => m.glyph === d.glyph && Math.hypot(m.x - d.x, m.z - d.z) < 20)).map((d) => ({ x: d.x, z: d.z, color: d.color, glyph: d.glyph, size: 2.6 }));
}

const WAYS = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];

/** How far the place text tells of a door, in yards. */
const TELLS = 440;
const yardsTo = (d: Door, x: number, z: number): number => Math.hypot(d.x - x, d.z - z) / 0.9144;
const nearest = (doors: readonly Door[], x: number, z: number): Door => doors.reduce((a, b) => (yardsTo(b, x, z) < yardsTo(a, x, z) ? b : a));

/** Whether a door is that of the place whose name he reads ("Excalibur" and the Excalibur door). */
export function isDoorOf(d: Door, zone: string): boolean {
  const place = d.name.replace(/^The /, '').replace(/( casino)? door$/, '').toLowerCase();
  return zone.toLowerCase().includes(place);
}

/**
 * The door the place text leads him to: that of the place whose name it shows, else the nearest. It stays with `now` until another is clearly nearer (a fifth
 * of the way, or 30 yards), or it would flip to and fro half way between two. Null when none is within a quarter of a mile.
 */
export function chooseDoor(x: number, z: number, zone: string, now: Door | null): Door | null {
  const near = DOORS.filter((d) => yardsTo(d, x, z) <= (d.tells ?? TELLS));
  const named = near.filter((d) => isDoorOf(d, zone));
  const from = named.length ? named : near;
  if (!from.length) return null;
  const best = nearest(from, x, z);
  if (!now || !from.includes(now)) return best;
  const [a, b] = [yardsTo(now, x, z), yardsTo(best, x, z)];
  return b < a * 0.8 || b < a - 30 ? best : now;
}

/** That door on the radar and the maps: ringed, and held at the radar's edge while it is out of range. */
export const doorPin = (d: Door): MapMarker => ({ x: d.x, z: d.z, color: d.color, glyph: d.glyph, size: 3, pin: true });

/** Where a door is, to 10 yards (without one, the nearest); empty when it is over a quarter of a mile away or he is at it. */
export function doorHint(x: number, z: number, d: Door | null = nearest(DOORS, x, z)): string {
  if (!d) return '';
  const yards = Math.round(yardsTo(d, x, z) / 10) * 10;
  if (yards < 20 || yards > (d.tells ?? TELLS)) return '';
  return `${d.name} ${yards} yd ${WAYS[(Math.round(Math.atan2(d.z - z, d.x - x) / (Math.PI / 4)) + 8) % 8]}`;
}
