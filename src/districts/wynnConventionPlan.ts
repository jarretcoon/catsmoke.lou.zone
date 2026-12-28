// The Wynn's convention center beside the golf course, in numbers: a two-story veranda of white columns under red and white awnings, three dark domes along
// it, a round hall where it turns to the hotel, terracotta halls behind, and a round pavilion on the lawn at its east end. Outlines are the map's
// (OpenStreetMap, world metres); heights and trim are read off photographs.
import type { P2 } from './heroFaces.ts';

/** The veranda's face, west to east. */
const [A, B]: readonly [P2, P2] = [[823.6, -1009.9], [953.5, -1002.7]];
/** How deep the veranda is. */
const DEEP = 3.6;

export const WYNN_CONVENTION = {
  id: 'hero-wynn-convention', zone: 'Wynn Convention Center', ways: ['way/1085922690', 'way/1085920802', 'way/1426502733'],
  origin: { x: 890, z: -960 }, site: { x0: 768, x1: 1018, z0: -1062, z1: -856 },
  face: [A, B] as readonly P2[], deep: DEEP, deck: 5.8, eave: 12.4, top: 13.3,
  /** The veranda's bays from the east end: 'a' an awning, 'd' a dome over a red awning; metres. */
  bays: [['a', 7.05], ['d', 13], ['a', 9.6], ['a', 9.6], ['a', 9.6], ['a', 9.6], ['d', 13], ['a', 9.6], ['a', 9.6], ['a', 9.6], ['a', 9.6], ['d', 13], ['a', 7.05]] as readonly (readonly ['a' | 'd', number])[],
  /** What stands behind the veranda. */
  body: [
    [823.8, -1006.3], [953.3, -999.1], [950.6, -951.6], [949.3, -915.8], [976.4, -915.1], [975.5, -877.8], [913.1, -879.5], [912.6, -870.1], [903.4, -870.2], [903, -862], [892.8, -862.3], [893.3, -870.6],
    [814.9, -873.2], [814.5, -858.6], [800.2, -859.1], [800.8, -865.7], [809.4, -865.4], [811, -910.4], [801.7, -910.7], [805, -1014.3],
  ] as readonly P2[],
  hall: [[836, -988], [937, -982.4], [934, -906], [836, -906]] as readonly P2[], hallTop: 20.4,
  /** The wing to the hotel, and the round hall in it. */
  link: [[773, -1050.3], [818.8, -1036.6], [823.6, -1024], [823.6, -1009.9], [805, -1014.3], [793.2, -1017.9], [794.8, -1022.4], [772, -1029.3], [775.2, -1039.3], [770, -1041]] as readonly P2[], linkTop: 10.8,
  drum: { x: 825.4, z: -1032, r: 8.2, top: 14.2 },
  /** The pavilion on the lawn. */
  pavilion: { x: 987.3, z: -1029.6, r: 26, pairs: 14, spring: 6.4, eave: 8.4, top: 15.4 },
} as const;
