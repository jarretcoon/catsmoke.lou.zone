// The Las Vegas North Premium Outlets at true size: the outlines of its eighteen houses (OpenStreetMap's), which shop has which stretch of which wall, and what
// stands in the walks between them. World metres. Shops: the mall's own store map, December 2026. How it looks: heroNorthOutlets.district.ts.
export type P = readonly [number, number];

/** Two halves, each a district of its own: the houses south of the food court's tent, and those north of it. */
export const NORTH_OUTLETS = {
  zone: 'Las Vegas North Premium Outlets',
  south: { id: 'hero-north-outlets', origin: { x: 1290, z: -5330 }, site: { x0: 1190, x1: 1400, z0: -5456, z1: -5208 } },
  north: { id: 'hero-north-outlets-2', origin: { x: 1380, z: -5550 }, site: { x0: 1200, x1: 1542, z0: -5718, z1: -5392 } },
} as const;
export type Half = 'south' | 'north';

/** The houses, by the shop everybody finds them by. Their corners run clockwise on the map: wall i goes from corner i to the next, and somebody who looks at it
 *  from outside has corner i on the right. */
export const HOUSES = {
  nike: { id: 'way/180250461', ring: [[1229.3, -5312.99], [1224.9, -5304.68], [1228.78, -5302.65], [1232.57, -5290.42], [1314.09, -5247.61], [1317.87, -5235.47], [1304.86, -5210.93], [1262.39, -5233.22], [1265.35, -5238.82], [1216.25, -5264.61], [1221.44, -5274.4], [1213.22, -5278.71], [1215.73, -5283.45], [1192.06, -5295.88], [1207.25, -5324.57]] },
  polo: { id: 'way/180250473', ring: [[1208.92, -5341.67], [1200.79, -5345.74], [1207.59, -5358.4], [1203.62, -5360.51], [1206.62, -5366.36], [1221.97, -5358.34], [1225.63, -5365.19], [1232.82, -5361.34], [1256.88, -5406.27], [1252.27, -5408.6], [1253.5, -5411.14], [1252.82, -5411.55], [1262.42, -5429.7], [1266.87, -5438.13], [1279.6, -5441.65], [1293.94, -5433.83], [1289.96, -5426.55], [1294.51, -5423.73], [1244.8, -5330.27], [1237.78, -5331.77], [1232.61, -5322.58], [1206.33, -5336.71]] },
  tommy: { id: 'way/180250499', ring: [[1254.03, -5451.33], [1258.42, -5445.32], [1252.87, -5434.76], [1246.55, -5422.72], [1208.25, -5416.38], [1204.3, -5441.79]] },
  skechers: { id: 'way/180250503', ring: [[1304.13, -5424.96], [1313.99, -5420.21], [1360.62, -5396.06], [1298.35, -5275.8], [1289.31, -5270.03], [1241.79, -5294.48], [1240.66, -5302.7]] },
  calvin: { id: 'way/555272425', ring: [[1371.77, -5393.21], [1395.28, -5380.76], [1398.43, -5368.21], [1334.72, -5249.01], [1308.85, -5262.72], [1316.2, -5276.46], [1310.87, -5279.29]] },
  gap: { id: 'way/180250457', ring: [[1278.12, -5580.41], [1281.3, -5570.88], [1227.46, -5470.53], [1216.95, -5467.17], [1211.69, -5470.53], [1204, -5471.28], [1204.56, -5480.06], [1206.81, -5482.3], [1202.12, -5485.66], [1257.46, -5590.31]] },
  coach: { id: 'way/180250501', ring: [[1326.34, -5572.01], [1269.87, -5467.55], [1240.22, -5463.43], [1237.03, -5469.05], [1292, -5571.63], [1322.4, -5577.06]] },
  kate: { id: 'way/180250459', ring: [[1292.32, -5483.68], [1299.25, -5480.13], [1329.25, -5538.19], [1325.22, -5540.25], [1340.17, -5569.18], [1359.48, -5559.29], [1354.83, -5550.28], [1364.38, -5545.39], [1316.21, -5452.2], [1311.27, -5454.73], [1305.78, -5444.11], [1278.97, -5457.85]] },
  levis: { id: 'way/143104890', ring: [[1445.55, -5534.5], [1376.86, -5405.53], [1368.21, -5410.58], [1321.59, -5434.74], [1316.21, -5437.56], [1384.89, -5566.53]] },
  crocs: { id: 'way/180250456', ring: [[1453.94, -5486.22], [1424.37, -5431.25], [1431.49, -5427.46], [1413.77, -5394.51], [1406.76, -5398.23], [1402.9, -5391.03], [1383.76, -5401.24], [1452, -5528.15], [1476.77, -5514.95], [1459.62, -5483.05]] },
  crew: { id: 'way/180250504', ring: [[1311.7, -5609.57], [1311.14, -5613.67], [1345.29, -5619.29], [1350.17, -5617.61], [1341.68, -5601.82], [1334.79, -5589.02], [1298.76, -5582.85], [1290.5, -5587.52], [1288.05, -5605.08]] },
  banana: { id: 'way/180250471', ring: [[1381.29, -5596.12], [1384.07, -5601.36], [1392.89, -5596.73], [1397, -5604.49], [1400.6, -5602.6], [1386.21, -5575.45], [1384.29, -5576.47], [1380.86, -5569.99], [1368.36, -5576.56], [1364.32, -5568.93], [1342.34, -5580.47], [1351.03, -5596.87], [1357.3, -5608.71]] },
  saks: { id: 'way/586125650', ring: [[1403.87, -5633.31], [1413.42, -5628.23], [1403.28, -5609.32], [1388.54, -5617.15], [1387.05, -5614.39], [1374.72, -5620.94], [1381.83, -5634.19], [1367.06, -5642.05], [1383.72, -5673.11], [1416, -5655.93]] },
  cake: { id: 'way/586125854', ring: [[1388.87, -5694.11], [1405.57, -5696.81], [1408.19, -5694.84], [1408.62, -5692.35], [1410.18, -5691.16], [1420.68, -5692.9], [1421.14, -5690.08], [1483.72, -5699.82], [1482.82, -5705.92], [1523.28, -5712.38], [1529.06, -5715], [1528.22, -5707.75], [1532.92, -5676.43], [1435.59, -5661.12], [1433.71, -5659.22], [1432.02, -5658.13], [1430.21, -5657.63], [1428.35, -5657.53], [1426.35, -5657.91], [1424.45, -5659.01], [1423.45, -5664.64], [1421.4, -5665.08], [1419.69, -5665.93], [1418.23, -5667.3], [1417.62, -5668.75], [1412.08, -5670.97], [1406.97, -5673.2], [1403.47, -5675.22], [1400.48, -5677.23], [1390.51, -5682.34], [1388.47, -5681.91], [1386.9, -5691.62]] },
  armani: { id: 'way/586125648', ring: [[1411.19, -5606.32], [1436.22, -5652.65], [1500.57, -5662.51], [1506.04, -5654.84], [1464.49, -5577.63]] },
  burberry: { id: 'way/586125649', ring: [[1516.5, -5656.89], [1517.41, -5658.6], [1519.77, -5657.38], [1539.98, -5646.98], [1537.85, -5636.7], [1533.66, -5623.93], [1527.06, -5609.95], [1500.29, -5560.88], [1490.52, -5565.78], [1491.83, -5568.29], [1474.72, -5577.73]] },
  boss: { id: 'way/586125855', ring: [[1461.12, -5570.46], [1446.69, -5543.55], [1394.85, -5571.13], [1409.24, -5598.14]] },
  eagle: { id: 'way/586125856', ring: [[1491.28, -5561.04], [1478.24, -5537.05], [1466.42, -5533.34], [1454.71, -5539.11], [1471.95, -5571.48]] },
} as const satisfies Record<string, { id: string; ring: readonly P[] }>;
export type House = keyof typeof HOUSES;
export const half = (h: House): Half => (['nike', 'polo', 'tommy', 'skechers', 'calvin'].includes(h) ? 'south' : 'north');
/** Two roofs the map has beside them: the coffee kiosk in the east walk, and the white sail at Polo's corner. */
export const KIOSK = { id: 'way/1426547774', at: [1447.94, -5529.84] as P } as const;
export const SAIL = { id: 'relation/19585595', ring: [[1266.87, -5438.13], [1271.19, -5446.14], [1279.6, -5441.65]] as readonly P[] } as const;

export interface Shop {
  name: string;
  /** What F opens at its door (northOutletsCatalogs.ts). */
  key: string;
  /** Its share of the wall. */
  w: number;
}
const s = (key: string, name: string, w: number): Shop => ({ key, name, w });
/** A stretch of wall: a shop; its show windows only (a number: how wide, as the shops count); or plain wall (a minus number). */
export type Part = Shop | number;

/** What is on the walls people walk past, left to right for somebody looking at them. Every other wall is a back. */
export const WALLS: readonly { house: House; wall: number; parts: readonly Part[] }[] = [
  // the south walk and the way in from the big garage
  { house: 'nike', wall: 3, parts: [s('nike', 'Nike', 175), -30, s('guess', 'GUESS', 63), s('purple', 'purple', 52)] },
  { house: 'nike', wall: 2, parts: [s('whale', 'vineyard vines', 1)] },
  { house: 'nike', wall: 14, parts: [s('brooks', 'BROOKS BROTHERS', 1), s('shake', 'SHAKE SHACK', 1)] },
  { house: 'polo', wall: 20, parts: [s('adidas', 'adidas', 1)] },
  { house: 'polo', wall: 17, parts: [s('sunglass', 'Sunglass Hut', 130), s('chipotle', 'CHIPOTLE', 90), s('cosmetics', 'The Cosmetics Company', 85), s('inspire', 'Inspire Me', 70), s('whbm', 'WHITE HOUSE BLACK MARKET', 90),
    s('bunny', 'Psycho Bunny', 82), s('oliver', 'OLIVER PEOPLES', 80), s('polo', 'POLO RALPH LAUREN', 250)] },
  { house: 'polo', wall: 14, parts: [1] },
  { house: 'tommy', wall: 5, parts: [1, s('tommy', 'TOMMY HILFIGER', 1), 1] },
  { house: 'tommy', wall: 0, parts: [1] },
  { house: 'tommy', wall: 1, parts: [1] },
  // Skechers to Starbucks, and round the corner to the food court
  { house: 'skechers', wall: 6, parts: [s('starbucks', 'STARBUCKS COFFEE', 130), s('clarks', 'Clarks', 88), s('johnston', 'JOHNSTON & MURPHY', 80), s('zwilling', 'ZWILLING', 70), 60, s('reyn', 'Reyn Spooner', 70), s('oakley', 'OAKLEY', 75),
    s('ax', 'A|X ARMANI EXCHANGE', 118), s('lululemon', 'lululemon', 210), s('chicos', 'chico’s', 95), s('kipling', 'kipling', 70), s('skechers', 'SKECHERS', 130)] },
  { house: 'skechers', wall: 5, parts: [1] },
  { house: 'skechers', wall: 4, parts: [90, s('lids', 'Lids', 90), s('welcomegift', 'Welcome to Las Vegas', 130), s('kay', 'KAY JEWELERS', 110)] },
  { house: 'skechers', wall: 3, parts: [1] },
  { house: 'skechers', wall: 2, parts: [40, s('perfume4u', 'Perfumes 4U', 70), s('lovisa', 'Lovisa', 66), s('converse', 'CONVERSE', 74), s('heydude', 'HEYDUDE', 74), s('newbalance', 'new balance', 125), s('viva', 'Viva Vegas Gifts', 80),
    s('famous', 'FAMOUS footwear', 170), s('hurley', 'Hurley', 70), s('boxlunch', 'BOXLUNCH', 70), s('hoka', 'HOKA', 95), s('asics', 'asics', 82), 60] },
  { house: 'skechers', wall: 1, parts: [s('zales', 'ZALES', 80), s('rebag', 'REBAG', 62), s('claires', 'claire’s', 62), s('brics', 'BRIC’S', 66), s('ramyun', 'Ramyun Cafe', 66), s('maje', 'maje', 62)] },
  // the front row, on the parkway
  { house: 'calvin', wall: 6, parts: [s('jd', 'JD', 150), s('uspa', 'U.S. POLO ASSN.', 78), s('oshkosh', 'OSHKOSH B’GOSH', 150), s('retro', 'Retro City Games', 90), s('dkny', 'DKNY', 78), s('bringback', 'Bring It Back', 72), 110, s('calvin', 'Calvin Klein', 200), 110] },
  { house: 'calvin', wall: 4, parts: [s('vans', 'VANS', 1)] },
  { house: 'calvin', wall: 3, parts: [1, -1] },
  { house: 'calvin', wall: 0, parts: [1] },
  { house: 'calvin', wall: 1, parts: [1] },
  // the food court's stalls, and the long block north of it
  { house: 'levis', wall: 2, parts: [60, s('wok', 'KUNG PAO WOK', 70), s('subway', 'SUBWAY', 70), s('villa', 'Villa Italian Kitchen', 70), s('greenleaf', 'Green Leaf’s & Bananas', 76), s('philly', 'South Philly Steaks', 72)] },
  { house: 'levis', wall: 1, parts: [1] },
  { house: 'levis', wall: 0, parts: [s('occitane', 'L’OCCITANE', 95), s('marc', 'MARC JACOBS', 130), -28, s('ferragamo', 'FERRAGAMO', 95), s('zumiez', 'zumiez', 95), s('edge', 'EDGE', 80), s('skims', 'SKIMS', 93), s('docs', 'Dr. Martens', 87),
    s('colehaan', 'COLE HAAN', 78), s('on', 'On', 125), s('vuori', 'vuori', 85), 60] },
  { house: 'levis', wall: 5, parts: [s('victorias', 'VICTORIA’S SECRET', 150), s('luxbeauty', 'LUXURY BEAUTY STORE', 95), s('pacsun', 'PACSUN', 140)] },
  { house: 'levis', wall: 4, parts: [60, s('puma', 'PUMA', 165), s('levis', 'Levi’s', 220), s('anntaylor', 'ANN TAYLOR', 150), s('vercini', 'Vercini', 97), s('racing', 'Racing Miami', 80), s('columbia', 'Columbia', 170), s('perfumania', 'Perfumania', 78), s('vince', 'VINCE', 120)] },
  { house: 'crocs', wall: 6, parts: [s('disney', 'Disney store', 150), s('footlocker', 'Foot Locker', 175), s('aero', 'AÉROPOSTALE', 92), 70, s('crocs', 'crocs', 100), s('funplus', '101 Fun Plus', 87), 70, s('seven', '7 For All Mankind', 92),
    s('shoepalace', 'SHOE PALACE', 92), s('nautica', 'NAUTICA', 100)] },
  { house: 'crocs', wall: 5, parts: [1] },
  { house: 'crocs', wall: 7, parts: [1, 1] },
  // the west side: Gap's row, Coach's, and Michael Kors's
  { house: 'gap', wall: 1, parts: [s('polokids', 'POLO CHILDREN', 85), s('gap', 'GAP', 300), s('fabletics', 'FABLETICS', 90), s('aldo', 'ALDO', 95), -40, s('yurman', 'DAVID YURMAN', 80), s('weitzman', 'STUART WEITZMAN', 85), s('etro', 'ETRO', 70), s('robertgraham', 'Robert Graham', 75), s('ugg', 'UGG', 95)] },
  { house: 'gap', wall: 0, parts: [1] },
  { house: 'gap', wall: 9, parts: [1] },
  { house: 'gap', wall: 2, parts: [1] },
  { house: 'coach', wall: 4, parts: [s('sandro', 'SANDRO', 18), 13] },
  { house: 'coach', wall: 3, parts: [s('coach', 'COACH', 230), s('stjohn', 'St. John', 74), s('gymboree', 'GYMBOREE', 80), s('lucchese', 'LUCCHESE BOOTMAKER', 142), s('popilush', 'Popilush', 80), s('karl', 'KARL LAGERFELD', 78), s('perry', 'PERRY ELLIS', 74),
    s('swarovski', 'SWAROVSKI', 80), s('tumi', 'TUMI', 90)] },
  { house: 'coach', wall: 1, parts: [1, 1] },
  { house: 'coach', wall: 2, parts: [1] },
  { house: 'kate', wall: 10, parts: [s('kalifano', 'KALIFANO', 12), s('kate', 'kate spade', 18)] },
  { house: 'kate', wall: 7, parts: [s('hour', 'HOUR PASSION', 120), s('bahama', 'Tommy Bahama', 130), s('journeys', 'JOURNEYS', 76), s('abercrombie', 'Abercrombie & Fitch', 155), s('madden', 'STEVE MADDEN', 90), s('fragrance', 'The Fragrance Shop', 80),
    s('samsonite', 'Samsonite', 78), s('annes', 'Auntie Anne’s', 80), 50] },
  { house: 'kate', wall: 6, parts: [1] },
  { house: 'kate', wall: 4, parts: [s('kors', 'MICHAEL KORS', 1)] },
  // Diesel's corner, Banana Republic's, Saks and the Cheesecake Factory
  { house: 'crew', wall: 5, parts: [s('diesel', 'DIESEL', 1), s('express', 'EXPRESS', 1), s('jcrew', 'J.CREW', 1)] },
  { house: 'crew', wall: 6, parts: [1] },
  { house: 'banana', wall: 9, parts: [s('banana', 'BANANA REPUBLIC', 1)] },
  { house: 'banana', wall: 7, parts: [1] },
  { house: 'banana', wall: 4, parts: [s('truereligion', 'TRUE RELIGION', 2), 1] },
  { house: 'saks', wall: 1, parts: [s('paige', 'PAIGE', 1), s('clarins', 'CLARINS', 1)] },
  { house: 'saks', wall: 9, parts: [s('saks', 'Saks OFF 5TH', 1)] },
  { house: 'saks', wall: 8, parts: [-1] },
  { house: 'cake', wall: 28, parts: [s('cheesecake', 'The Cheesecake Factory', 1)] },
  { house: 'cake', wall: 30, parts: [1] },
  { house: 'cake', wall: 0, parts: [1, 1] },
  { house: 'cake', wall: 24, parts: [1] },
  { house: 'cake', wall: 25, parts: [1] },
  { house: 'cake', wall: 12, parts: [s('dolce', 'DOLCE & GABBANA', 132), s('canali', 'CANALI', 76), s('choo', 'JIMMY CHOO', 78), s('allsaints', 'ALLSAINTS', 76), s('galmar', 'Galmar', 72), s('longchamp', 'LONGCHAMP', 90), s('aritzia', 'ARITZIA', 200), 60] },
  { house: 'cake', wall: 11, parts: [1, 1] },
  // the middle of the north end
  { house: 'armani', wall: 0, parts: [s('varvatos', 'john varvatos', 80), s('zadig', 'ZADIG & VOLTAIRE', 80), s('theory', 'Theory', 130), s('armani', 'EMPORIO ARMANI', 180)] },
  { house: 'armani', wall: 1, parts: [s('tory', 'TORY BURCH', 170), s('carolina', 'CH CAROLINA HERRERA', 110), s('citizen', 'CITIZEN', 72), s('fontaine', 'ANNE FONTAINE', 80), 90] },
  { house: 'armani', wall: 2, parts: [1] },
  { house: 'armani', wall: 3, parts: [s('lacoste', 'LACOSTE', 140), s('plein', 'PHILIPP PLEIN', 95), s('zimmermann', 'ZIMMERMANN', 95), s('versace', 'VERSACE', 90), -30, s('kenzo', 'KENZO', 85), 150] },
  { house: 'armani', wall: 4, parts: [1, -1, 1] },
  { house: 'boss', wall: 2, parts: [s('vilebrequin', 'VILEBREQUIN', 1), s('banter', 'Banter', 1), s('pandora', 'PANDORA', 1)] },
  { house: 'boss', wall: 1, parts: [50, s('pink', 'PINK', 105), s('creuset', 'LE CREUSET', 85), s('boss', 'BOSS', 210)] },
  { house: 'boss', wall: 3, parts: [1, -1, 1] },
  { house: 'boss', wall: 0, parts: [1, 1] },
  { house: 'eagle', wall: 3, parts: [1, s('eagle', 'AMERICAN EAGLE', 2), 1] },
  { house: 'eagle', wall: 4, parts: [1] },
  { house: 'burberry', wall: 10, parts: [s('burberry', 'BURBERRY', 200), s('bylt', 'BYLT', 78), s('northface', 'THE NORTH FACE', 170), s('underarmour', 'UNDER ARMOUR', 220)] },
  { house: 'burberry', wall: 9, parts: [1] },
  { house: 'burberry', wall: 2, parts: [1, 1] },
];

/** Wall i of a house: its left and its right end for somebody looking at it from outside. */
export function wallOf(h: House, i: number): readonly [P, P] {
  const r: readonly P[] = HOUSES[h].ring;
  return [r[(i + 1) % r.length], r[i]];
}

export interface Walk {
  half: Half;
  /** Its middle line, and half its width. */
  a: P;
  b: P;
  wide: number;
}
/** The walk between two walls that face each other: the middle of the stretch they share. */
function between(where: Half, h: House, i: number, g: House, j: number, cut0 = 0, cut1 = 0): Walk {
  const [l, r] = wallOf(h, i);
  const [p, q] = wallOf(g, j);
  const len = Math.hypot(r[0] - l[0], r[1] - l[1]);
  const [ux, uz] = [(r[0] - l[0]) / len, (r[1] - l[1]) / len];
  const along = (c: P): number => (c[0] - l[0]) * ux + (c[1] - l[1]) * uz;
  // out of the first wall: a quarter turn from its way left to right
  const out = (c: P): number => -(c[0] - l[0]) * uz + (c[1] - l[1]) * ux;
  const [t0, t1] = [along(p), along(q)];
  const at = (t: number): number => out(p) + ((out(q) - out(p)) * (t - t0)) / (t1 - t0);
  const [s0, s1] = [Math.max(0, Math.min(t0, t1)) + cut0, Math.min(len, Math.max(t0, t1)) - cut1];
  const mid = (t: number): P => [l[0] + ux * t - (uz * at(t)) / 2, l[1] + uz * t + (ux * at(t)) / 2];
  return { half: where, a: mid(s0), b: mid(s1), wide: Math.min(at(s0), at(s1)) / 2 };
}
/** From one end to the other: where shoppers stroll, and the planters, lamps and benches stand down the middle. */
export const WALKS: readonly Walk[] = [
  between('south', 'polo', 17, 'skechers', 6),
  between('south', 'skechers', 2, 'calvin', 6),
  between('south', 'nike', 3, 'skechers', 4),
  between('north', 'kate', 7, 'levis', 4),
  between('north', 'levis', 0, 'crocs', 6, 0, 14),
  between('north', 'gap', 1, 'coach', 3),
  between('north', 'levis', 5, 'boss', 1),
  between('north', 'boss', 3, 'armani', 4),
  between('north', 'armani', 3, 'burberry', 10),
  between('north', 'armani', 1, 'cake', 12),
  between('north', 'saks', 1, 'armani', 0),
];
/** The court between the two long blocks, under the big tent. */
export const COURT = between('north', 'levis', 2, 'skechers', 1);

/** How far along each walk something stands, every STEP metres from its middle outwards. */
const STEP = 17;
export interface Spot {
  half: Half;
  x: number;
  z: number;
  /** The walk's way there. */
  ux: number;
  uz: number;
}
function spots(from: number): Spot[] {
  return WALKS.flatMap((w) => {
    const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
    const [ux, uz] = [(w.b[0] - w.a[0]) / len, (w.b[1] - w.a[1]) / len];
    const n = Math.floor((len / 2 - 6) / STEP);
    const list: Spot[] = [];
    for (let i = -n - 1; i <= n + 1; i++) {
      const t = len / 2 + (i + from) * STEP;
      if (t > 5.5 && t < len - 5.5) list.push({ half: w.half, x: w.a[0] + ux * t, z: w.a[1] + uz * t, ux, uz });
    }
    return list;
  });
}
/** Long planters with palms, grasses and a bench at either end; between them the lamps with two lights. */
export const PLANTER = { long: 5.4, wide: 1.5, high: 0.4 } as const;
export const PLANTERS = spots(0);
export const LAMPS = spots(0.5);
/** The bench at each end of a planter: its middle; people sit across the walk. */
export const BENCHES: readonly Spot[] = PLANTERS.flatMap((p) => [-1, 1].map((m) => ({ ...p, x: p.x + p.ux * m * (PLANTER.long / 2 + 0.75), z: p.z + p.uz * m * (PLANTER.long / 2 + 0.75) })));

/** Who shops here: up one side of each walk and down the other. */
export const SHOPPERS: readonly { half: Half; pts: readonly P[]; prop: 'bag' | 'yard-drink' | 'none' }[] = WALKS.flatMap((w, i) => {
  const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
  const [ux, uz] = [(w.b[0] - w.a[0]) / len, (w.b[1] - w.a[1]) / len];
  const side = w.wide * 0.56;
  const at = (t: number, m: number): P => [w.a[0] + ux * t - uz * side * m, w.a[1] + uz * t + ux * side * m];
  const n = Math.max(1, Math.round(len / 28));
  const cuts = Array.from({ length: n }, (_, k) => [Math.max(2, (len * k) / n - 3), Math.min(len - 2, (len * (k + 1)) / n + 3)] as const);
  return cuts.flatMap(([p, q], k) => [1, -1].map((m) => ({ half: w.half, pts: m > 0 ? [at(p, m), at(q, m)] : [at(q, m), at(p, m)], prop: (['bag', 'bag', 'none', 'yard-drink'] as const)[(i + k * 2 + (m > 0 ? 0 : 1)) % 4] })));
});

/** The slabs between the houses, by the corners round the outside (they lie on under the houses, so only the walks show). */
const ROUND: Readonly<Record<Half, readonly (readonly [House, ...number[]] | P)[]>> = {
  south: [['nike', 8, 9, 10, 11, 12, 13, 14], ['polo', 21, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], ['tommy', 3, 4, 5], [1203.7, -5456], [1392, -5398], ['calvin', 1, 2, 3], ['nike', 5, 6, 7]],
  north: [[1203.7, -5456], ['gap', 4, 5, 6, 7, 8, 9, 0], ['crew', 7, 8, 0, 1, 2], ['banana', 11, 12, 0, 1, 2, 3, 4], ['saks', 2, 3, 4, 5, 6, 7, 8], ['cake', 29, 30, 31, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], ['burberry', 2, 3, 4, 5, 6, 7], ['eagle', 0, 1, 2],
    ['crocs', 8, 9, 0, 1, 2, 3], [1392, -5398]],
};
export const PAVED: Readonly<Record<Half, readonly P[]>> = { south: around('south'), north: around('north') };
function around(h: Half): P[] {
  return ROUND[h].flatMap((c): P[] => {
    if (typeof c[0] === 'number') return [c as P];
    const [house, ...corners] = c as readonly [House, ...number[]];
    const r: readonly P[] = HOUSES[house].ring;
    return corners.map((i) => r[i]);
  });
}
/** The mall's name in stone at the corner of its drive and the parkway, read from up and down the road. */
export const MONUMENT = { at: [1324.5, -5214.6] as P, yaw: 2.65 } as const;
/** The tower at the corner of Saks, seen from the freeway: how far along that wall it stands. */
export const TOWER = { house: 'saks', wall: 8, from: 26.5, to: 33.5, deep: 2.6, top: 25 } as const;
