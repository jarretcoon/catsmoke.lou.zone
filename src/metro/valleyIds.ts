// The outlines of the valley's map (data/metro) that a hand-made landmark has taken over: metroTown.ts raises everything else as plain buildings and leaves these, with the
// building:parts inside them, to the landmark's own file (landmarks.ts). The hand-built map has a list of its own (districts/heroIds.ts), which the scripts that make its data read.
export const VALLEY_IDS: ReadonlySet<string> = new Set<string>([
  'way/472813789', 'way/747285316', // South Point: the casino and the hotel's tower
  'way/615298643', // the Paradise Pet Hospital
  'way/822370127', 'way/370646056', 'way/1165138626', // Tesla on West Sahara; Tesla on East Sahara and the roof over its service lane
  'way/316302064', 'way/316302063', 'way/316302058', 'way/1554621443', // Red Rock: the casino, the row on its north side, the hotel, the roof over the drive
  // Green Valley Ranch: the casino, the hotel's two wings (and the pair of them as one), the pavilion over the drive, the grill by the pool
  'way/341326765', 'way/341326766', 'way/341326770', 'relation/23150239', 'way/341326772', 'way/341343465',
  // The Orleans: the hotel and casino in one, its towers, the covered way by the garage and its bridge, the arena, the small houses by the pools
  'relation/7651719', 'way/532572299', 'way/532600879', 'way/1524454141', 'way/1524454142', 'way/27504103', 'way/532552145', 'way/532552146', 'way/532552147',
  'way/27523549', 'way/27523551', // Gold Coast: the hotel and casino in one, the low car park by Flamingo
  'way/196508099', 'way/196508094', 'way/1420110079', // Silverton: the casino and hotel in one, the Bass Pro Shops, the roof over the drive
  'way/1165210719', 'way/248977618', 'way/89471737', // Sam's Town: the casino, hotel and depot in one, the cinema, the bridge to the car park
  'way/88930441', 'way/744194783', 'way/319325693', 'way/88952511', // Boulder Station: the casino and hotel in one, the cinema, the roof over the drive, the car park
  'way/543633658', 'way/662891628', 'way/662891626', 'way/662891627', 'way/662891625', // Chinatown Plaza: the gate, the long house, the market, the west corner, the house by the road
  'way/1170364751', 'way/1221586029', // Durango: the casino, hotel and garage in one, the roof over the hotel's drive
  // M Resort: the casino and hotel in one, the steel roof over the drive, the garage, the pool's bar, the spa's house and the roof beside it, two shade roofs by the car park
  'way/501940847', 'way/746962793', 'way/172583717', 'way/746982065', 'way/746982066', 'way/749389056', 'way/749389059', 'way/749389060',
  'way/27738460', 'way/736787379', 'way/736787380', 'way/544697544', // Sunset Station: the casino and hotel in one, the cinema, the low parking deck, the garage
  'way/444666222', 'way/447147188', 'way/737960573', 'way/444666221', 'way/1424718151', // Suncoast: the casino and hotel in one, the roof over the drive, the cinema, the two garages
  'way/961460045', 'way/444169641', 'way/738332453', // Santa Fe Station: the casino and hotel in one, the north garage, the cinema
  'way/747408645', 'way/747408646', 'way/747407316', // Aliante: the casino and hotel in one, the garage, the cinema
]);

/** Ground of a mapped car park that a landmark uses itself (its drives, its walks, the foot of its sign), x0, x1, z0, z1 in world metres: the plain town parks no cars there and
 *  stands no lamps and trees on it. */
export const VALLEY_KEPT: readonly (readonly [x0: number, x1: number, z0: number, z1: number])[] = [
  // The Orleans: the street along its houses, the drive from Tropicana with its two strips of green, the drive under the roof on the east side, the walk on the west side, the sign, the garden
  [-2794, -2488, 1420, 1451.5], [-2614.5, -2587.5, 1451.5, 1546], [-2531, -2502, 1288, 1420], [-2752, -2743, 1270, 1420], [-2645, -2623, 1525, 1542], [-2662, -2586, 1100, 1262],
  // Green Valley Ranch: the plaza before the casino's door, the hotel's drive with its roof, its loop and the wood beside it
  [7562, 7586, 10390, 10429], [7584, 7592, 10474, 10484], [7328, 7384, 10410, 10425.1], [7290, 7384, 10425, 10558],
  // Gold Coast: all of its own ground from Wynn Road to the big garage (its own cars stand in its lots), the pool behind the hotel
  [-1980, -1682, -266, -86],
  // Silverton: the plaza, the olive trees and the rows of stalls before the front, the walk and the bridge south of the shop, the hotel's court
  [-1120, -1064, 8160, 8236], [-1064, -946, 8160, 8292], [-946, -780, 8160, 8316], [-938, -880, 8099, 8146],
  // Sam's Town: the drives, the sign and the gate before the front, the street of old fronts and the bridge on the northwest side, the pool behind the cinema
  [9812, 9992, 236, 368], [9992, 10034, 330, 372], [9790, 9836, 108, 246], [9836, 9886, 92, 140], [10052, 10092, 268, 304],
  // Boulder Station: the drives and the strip of gravel before the front, the drive before the drum, the pool behind the hotel, the foot of the sign, the posts of the porches
  [7862, 7966, -1979, -1932], [7812, 7862, -2030, -1968], [7846, 7902, -2180, -2143], [7794, 7820, -1988, -1967],
  [7864, 7871, -1994, -1987], [7904, 7913, -2180, -2173], [7810, 7817, -2053, -2047], [7797, 7806, -2132, -2125], [7955, 7968, -2094, -2046],
  // Durango: the front drive with its walks and its north part, the drives from Durango Drive, the walk along the north side, the lawn on the south side, the hotel's drive and its stem,
  // the pool, the feet of the two signs
  [-9830, -9765, 5628, 5880], [-9786, -9771, 5534, 5640], [-9772, -9630, 5636, 5657], [-9790, -9630, 5741, 5777], [-9932, -9785, 5609, 5641], [-9886, -9790, 5778, 5823],
  [-9950, -9884, 5786, 5870], [-9925, -9915, 5866, 5955], [-10043, -9966, 5786, 5884], [-9774, -9752, 5526, 5553], [-9657, -9634, 5731, 5743],
  // M Resort: the road along the front and the car park's edge beside it, the porch with its loop, the road on to the southeast, the lane down the west car park, the way in from
  // St. Rose Parkway, the garden and the pool, the ground round the road sign
  [2, 345, 16744, 16791], [125, 345, 16712, 16744], [345, 373, 16742, 16790], [373, 400, 16764, 16800], [395, 428, 16780, 16898], [107, 125, 16540, 16745], [66, 107, 16726, 16745],
  [124, 262, 16450, 16632], [124, 151, 16632, 16712], [88, 124, 16500, 16548],
  // Sunset Station: the walk along the houses, the beds before the clock tower and the drives beside it, the strip with the road sign, the pool with its lawns and the stage
  [11812, 12004, 5852, 5930], [11905, 12004, 5826, 5852], [11934, 11957.5, 5690, 5826], [11994, 12176, 6019, 6111],
  // Suncoast: the drives under the roof and the beds along the private road, the beds and walks round the corner to the east side, the pool, the yard with the machines, the corner with the sign
  [-10784, -10553, -5972, -5936.6], [-10600, -10544, -6080, -5958], [-10735, -10650, -6112, -6080], [-10598, -10549, -6112, -6080], [-10414, -10380, -5840, -5804],
  // Santa Fe Station: the plaza with the two drives and their beds, the east garage with the drive round it (the map has neither), the garden and the pool, the two road signs, the ramp of the north garage
  [-6495, -6312, -15122, -15052], [-6394, -6240, -15052, -14844], [-6466, -6391, -14890, -14834], [-6408, -6391, -15167, -15149], [-6623, -6606, -14938, -14926], [-6495, -6457, -15222, -15122], [-6592, -6575, -14986, -14877],
  // Aliante: the drive round its front with the brick court, the hotel's drive and the pool, the beds and the ramp by the garage, the feet of the two road signs, the east entrance, the beds before the cinema
  [-800, -742, -19884, -19590], [-770, -683, -19662, -19545], [-742, -678, -19900, -19792], [-683, -634, -19616, -19572], [-888, -858, -19672, -19642], [-529, -492, -19824, -19758], [-558, -412, -19712, -19694],
  // The two Tesla stores: the walk and the row of cars before each
  [-6702, -6647, -3216, -3190], [6181, 6236, -3344, -3310],
  // Chinatown Plaza: the drive from the gate with its strips of green, the statue's bed, the walk before the fronts
  [-2115, -2101, -1272, -1264], [-2123, -2095, -1266, -1184], [-2162, -2050, -1184, -1170], [-2037, -2010, -1248, -1212],
  // The lot of Lou's house on Ottawa Drive: the town builds no house of its own there
  [3921.8, 3946.2, -945.6, -905.4],
  // South Point: the pool's yard, the porch over the drive, the planting along the front, the foot of the sign
  [-426, -324, 11505, 11582], [-154, -110, 11474, 11511], [-166, -151.5, 11384, 11610], [-31, -10, 11442, 11453],
  // Red Rock: the pool's yard in the hollow of the hotel, the hotel's drive with its roof and the fountain
  [-14534, -14385, -4570, -4409], [-14353, -14304, -4558, -4491],
];
/** Roofs over drives (x0, x1, z0, z1, world metres): the street under one gets no lamp post, it would go through the roof (src/districts/roadPlan.ts). */
export const VALLEY_ROOFS: readonly (readonly [x0: number, x1: number, z0: number, z1: number])[] = [
  [-1013, -973, 8184, 8222], // Silverton
  [7880, 7929, -1980, -1949], // Boulder Station
];
/** Whether a landmark keeps the ground at x, z for itself. */
export const keptGround = (x: number, z: number): boolean => near.has(square(x, z)) && VALLEY_KEPT.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
/** The squares of 256 m any of those boxes touches: each of the valley's houses asks, and few are near one. */
const square = (x: number, z: number): number => (Math.floor(x / 256) + 4096) * 8192 + Math.floor(z / 256) + 4096;
const near = new Set<number>();
for (const [x0, x1, z0, z1] of VALLEY_KEPT) for (let x = Math.floor(x0 / 256); x <= Math.floor(x1 / 256); x++) for (let z = Math.floor(z0 / 256); z <= Math.floor(z1 / 256); z++) near.add(square(x * 256, z * 256));
