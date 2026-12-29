// The Silverton in numbers, world metres. The outlines are the map's (way/196508099 casino and hotel in one, way/196508094 the Bass Pro Shops, way/1420110079 the roof before the
// door); where the roofs' edges, the gables, the lawn and the fountain lie is read off the aerial. No height is published: the hotel has four floors (its own listings), and the
// photographs give the rest against them, the doors and the people under the gables.
import type { P2 } from '../../districts/heroFaces.ts';

export const SILVERTON = {
  id: 'valley-silverton',
  zone: 'Silverton',
  origin: { x: -960, z: 8190 },
  site: { x0: -1128, x1: -780, z0: 8046, z1: 8316 },
  /** The map's outline of the casino, the hall behind the slanted front and the hotel. */
  whole: [
    [-1017, 8153.6], [-1029, 8164.7], [-1116, 8163], [-1118.3, 8160.1], [-1127.8, 8160.1], [-1127.5, 8137.8], [-1115.8, 8137.5], [-1114.6, 8089.8], [-1075.5, 8091.3], [-1075.5, 8101.2], [-1067, 8101.5],
    [-1066.5, 8075.4], [-1036.8, 8075.4], [-1036.6, 8056.4], [-1017.9, 8057.5], [-1017.9, 8048.5], [-1012.2, 8048.5], [-1012.2, 8068.6], [-1001.6, 8069.2], [-1001.4, 8057.8], [-964, 8059], [-965.2, 8163.9],
    [-960.8, 8164.1], [-958.5, 8076.8], [-893.1, 8077.7], [-893.4, 8098.9], [-937.4, 8098.6], [-938.5, 8143.2], [-882.1, 8145.1], [-882.1, 8164.4], [-938.7, 8164.7], [-939, 8185.7], [-962.1, 8214.4],
  ] as readonly P2[],
  /** Of it the casino with the hall, and the hotel round its court. */
  casino: [
    [-1017, 8153.6], [-1029, 8164.7], [-1116, 8163], [-1118.3, 8160.1], [-1127.8, 8160.1], [-1127.5, 8137.8], [-1115.8, 8137.5], [-1114.6, 8089.8], [-1075.5, 8091.3], [-1075.5, 8101.2], [-1067, 8101.5],
    [-1066.5, 8075.4], [-1036.8, 8075.4], [-1036.6, 8056.4], [-1017.9, 8057.5], [-1017.9, 8048.5], [-1012.2, 8048.5], [-1012.2, 8068.6], [-1001.6, 8069.2], [-1001.4, 8057.8], [-964, 8059], [-965.2, 8163.9],
    [-960.8, 8164.1], [-938.7, 8164.7], [-939, 8185.7], [-962.1, 8214.4],
  ] as readonly P2[],
  hotel: [[-960.8, 8164.1], [-958.5, 8076.8], [-893.1, 8077.7], [-893.4, 8098.9], [-937.4, 8098.6], [-938.5, 8143.2], [-882.1, 8145.1], [-882.1, 8164.4], [-938.7, 8164.7]] as readonly P2[],
  bass: [
    [-939, 8185.7], [-855.9, 8186.5], [-855.2, 8170.4], [-836.5, 8170.9], [-837.2, 8219.1], [-801.1, 8220.3], [-801.8, 8277.5], [-848.3, 8277.3], [-848.3, 8289.7], [-898.9, 8288.3], [-898.7, 8278.1],
    [-933.5, 8277.8], [-933, 8247.2], [-962.1, 8214.4],
  ] as readonly P2[],
  /** The roof over the drive. */
  cover: [[-987.3, 8186.5], [-976.1, 8198.9], [-997.2, 8219.2], [-1008.9, 8207]] as readonly P2[],
  /** The slanted front: the point under the middle of its gable, the way it looks, and how far it runs to the viewer's left and right. */
  front: { x: -981.7, z: 8192.7, out: [-0.7421, 0.6703] as readonly [number, number], left: -52.7, right: 29.2 },
  /** The casino's walls, the eave of the long roofs, the ridge of the gable over the door. */
  top: 9.6,
  eave: 7.7,
  apex: 14.7,
  /** The hotel: its floors, the foot of the green strip round its roof, the strip's upper edge. */
  floors: 4,
  floor: 2.9,
  crown: 13.5,
  /** The shop: its eave, the edge where its slopes end, its flat white middle, the ridge over that. */
  shopEave: 6.6,
  shopTop: 12.4,
  shopRidge: 16,
  /** The corners of the flat middle: from the slanted side round by the south to the north-east wing. */
  flat: [[-948, 8201.9], [-910, 8244.7], [-910, 8258.7], [-822, 8258.7], [-822, 8233.7], [-857, 8233.7]] as readonly P2[],
  /** The middle of the shop's south front, on the outline. */
  shopFront: { x: -873.6, z: 8289 },
  court: { x0: -936.8, x1: -884, z0: 8099, z1: 8143 },
  pool: [[-927.6, 8117.4], [-920.6, 8117.2], [-916, 8112.6], [-909.4, 8109], [-901.6, 8109.2], [-897.6, 8113.6], [-896.8, 8121], [-897.8, 8128], [-902.4, 8132.4], [-910, 8132.2], [-916, 8129], [-920.6, 8124.8], [-927.6, 8124.6]] as readonly P2[],
  /** The fountain on the plaza before the roof, the lawn beyond it. */
  fountain: { x: -1013.4, z: 8221.6 },
  lawn: { x: -1024, z: 8245, rx: 16.5, rz: 12.5 },
  /** The sign for the freeway on its steel legs; the brown one by Blue Diamond Road. */
  pylon: { x: -836, z: 8151 },
  sign: { x: -1018.6, z: 8627 },
} as const;
