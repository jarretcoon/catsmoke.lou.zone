// The doors Lou can walk through on the true-size map, one line each: on the radar, the whole map (M) and the phone's Map from anywhere, and in the place
// text the nearest one within a quarter of a mile ("Paris Las Vegas • Neon Night • Bellagio door 290 yd west"). Plain data (Node reads it in
// checks/unit/realmap.test.mjs); `inside` is the row in src/gameplay/insides.ts.

import type { MapMarker } from '../minimap';

export interface Door {
  readonly inside: string;
  /** The middle of the doorway, world metres. */
  readonly x: number;
  readonly z: number;
  readonly glyph: string;
  readonly color: string;
  /** What the place text calls it. */
  readonly name: string;
}

export const DOORS: readonly Door[] = [
  { inside: 'inside-bellagio', x: -258, z: 323, glyph: '🎰', color: '#ffd24d', name: 'Bellagio door' },
  { inside: 'inside-abc-miracle-mile', x: 24, z: 632, glyph: 'ABC', color: '#5ab4ff', name: 'ABC Store' },
  { inside: 'inside-innout-linq', x: 243.7, z: -282.75, glyph: '🍔', color: '#ffc72c', name: 'In-N-Out' },
  { inside: 'inside-innout-blvd', x: 15.4, z: 950.97, glyph: '🍔', color: '#ffc72c', name: 'In-N-Out on the BLVD roof' },
  { inside: 'inside-innout-deanmartin', x: -874.75, z: 1505.95, glyph: '🍔', color: '#ffc72c', name: 'In-N-Out' },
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
  { inside: 'inside-aria', x: -326.5, z: 846.5, glyph: '🎰', color: '#ffd24d', name: 'Aria door' },
  { inside: 'inside-cosmo', x: -65, z: 570, glyph: '🎰', color: '#ffd24d', name: 'Cosmopolitan door' },
  { inside: 'inside-planet-hollywood', x: 17.5, z: 575, glyph: '🎰', color: '#ffd24d', name: 'Planet Hollywood door' },
  { inside: 'inside-paris', x: 28, z: 284, glyph: '🎰', color: '#ffd24d', name: 'Paris door' },
  { inside: 'inside-horseshoe', x: 189.5, z: 89, glyph: '🎰', color: '#ffd24d', name: 'Horseshoe door' },
  { inside: 'inside-miracle-mile-shops', x: 11, z: 514, glyph: '🛍️', color: '#e58cff', name: 'Miracle Mile Shops' },
  { inside: 'inside-grand-bazaar', x: 42.4, z: 119, glyph: '🛍️', color: '#e58cff', name: 'Grand Bazaar Shops' },
  { inside: 'inside-via-bellagio', x: -64, z: 73.5, glyph: '🛍️', color: '#e58cff', name: 'Via Bellagio' },
  { inside: 'inside-shark-reef', x: -331, z: 2903, glyph: '🦈', color: '#4fd0e0', name: 'Shark Reef door' },
  { inside: 'inside-flamingo-garden', x: 105.8, z: -274.5, glyph: '🦩', color: '#ff9ecb', name: 'Flamingo garden' },
  { inside: 'inside-wynn-lake', x: 568, z: -1278.2, glyph: '🍸', color: '#8fd0ff', name: 'Lake of Dreams' },
];

/** The markers of the doors that no marker already on the map stands for (a loaded store brings its own). */
export function doorMarkers(shown: readonly MapMarker[]): MapMarker[] {
  return DOORS.filter((d) => !shown.some((m) => m.glyph === d.glyph && Math.hypot(m.x - d.x, m.z - d.z) < 20)).map((d) => ({ x: d.x, z: d.z, color: d.color, glyph: d.glyph, size: 2.6 }));
}

const WAYS = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];

/** The nearest door and where it is, to 10 yards; empty when none is within a quarter of a mile or he is at it. */
export function doorHint(x: number, z: number): string {
  const far = (e: Door): number => Math.hypot(e.x - x, e.z - z) / 0.9144;
  const d = DOORS.reduce((a, b) => (far(b) < far(a) ? b : a));
  const yards = Math.round(far(d) / 10) * 10;
  if (yards < 20 || yards > 440) return '';
  return `${d.name} ${yards} yd ${WAYS[(Math.round(Math.atan2(d.z - z, d.x - x) / (Math.PI / 4)) + 8) % 8]}`;
}
