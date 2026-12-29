// The Wynn's convention center beside the golf course, in numbers: a two-story veranda of white columns under red and white awnings, three dark domes along
// it, a round hall where it turns to the hotel, terracotta halls behind, and a round pavilion on the lawn at its east end. Outlines are the map's
// (OpenStreetMap, world metres); heights and trim are read off photographs.
import type { P2 } from './heroFaces.ts';

/** The veranda's face, west to east. */
const [A, B]: readonly [P2, P2] = [[823.6, -1009.9], [953.5, -1002.7]];
/** How deep the veranda is. */
const DEEP = 3.6;

export const WYNN_CONVENTION = {
  id: 'hero-wynn-convention', zone: 'Wynn Convention Center', ways: ['way/1085922690', 'way/1085920802', 'way/1426502733', 'way/111413431'],
  origin: { x: 890, z: -960 }, site: { x0: 590, x1: 1018, z0: -1440, z1: -856 },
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
  /** The older halls between the pools and the golf course, and the wing that runs north along the fairway. */
  old: [
    [695.7, -909.4], [669.6, -917.4], [667.4, -909], [645.9, -915.9], [670.1, -994.5], [595, -1016.2], [615, -1086.3], [616.7, -1091.7], [618.4, -1096.2], [647.4, -1087.9], [670.1, -1080.4], [673.5, -1090.9],
    [679.8, -1088.9], [695.5, -1083.8], [699.5, -1082.5], [697.1, -1072.9], [710.9, -1068.1], [722.2, -1104.3], [737.9, -1098.3], [743.5, -1115.3], [727.5, -1119.9], [734, -1140.6], [729.1, -1141.9], [738, -1169.9],
    [742.2, -1168.8], [749.4, -1190.4], [764.6, -1186], [769.2, -1202.5], [754.8, -1206.8], [763.3, -1236.9], [765.4, -1244.4], [767.4, -1251.3], [758.9, -1253.8], [754.6, -1255.1], [747.3, -1257.3], [748.5, -1262.1],
    [728, -1268.4], [725.4, -1263.3], [716.7, -1266.5], [708.5, -1269.6], [713.7, -1286.7], [721.2, -1313.3], [758, -1301.9], [796.1, -1291.1], [804.7, -1318.6], [842, -1437.1], [861.5, -1430.9], [823.6, -1302.7],
    [840.3, -1297.2], [838.6, -1291.9], [829.4, -1262.3], [826.8, -1253.9], [829.2, -1250.9], [788.1, -1124.9], [781.8, -1126.7], [779.7, -1121], [783.1, -1120], [782.1, -1116.2], [793.5, -1112.9], [781.8, -1080.5],
    [773, -1050.3], [770, -1041], [775.2, -1039.3], [772, -1029.3], [773.4, -1028.8], [771.3, -1020.9], [766.1, -1022.5], [750, -969.3], [698.8, -984.5], [688.9, -948.9], [706.8, -942.1],
  ] as readonly P2[], oldTop: 11.6,
  /** The pavilion on the lawn. */
  pavilion: { x: 987.3, z: -1029.6, r: 26, pairs: 14, spring: 6.4, eave: 8.4, top: 15.4 },
} as const;
