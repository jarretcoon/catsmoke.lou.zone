// The golf courses beside the Strip: Bali Hai, between the freeway and the Welcome sign, the Wynn's, behind the hotel, and the nine short holes and the range of
// the Las Vegas Golf Center across from Town Square. Their outlines (OpenStreetMap way/134048326, way/27910587 and way/1201568404, to a metre and a half), and the question everybody who lays ground asks: is this piece theirs? golf.district.ts lays
// it then; what stands where is worked out by scripts/golf.mjs. Erasable TypeScript, no imports with a cost: the script and the tests read it too.

type Pt = readonly [number, number];
export interface Course {
  readonly id: 'bali-hai' | 'wynn' | 'las-vegas';
  readonly name: string;
  readonly ring: readonly Pt[];
}

const pairs = (v: readonly number[]): Pt[] => Array.from({ length: v.length / 2 }, (_, i): Pt => [v[2 * i], v[2 * i + 1]]);

export const COURSES: readonly Course[] = [
  {
    id: 'bali-hai',
    name: 'Bali Hai Golf Club',
    ring: pairs([
      -235.8, 3421.1, -232.7, 3434.9, -224.9, 3447.8, -208, 3459.1, -177.1, 3462.6, -150, 3462.2, -149, 3537.7, -35.1, 3538.6, -34.5, 3615.1, -140.8, 3635, -86.3, 3735, -59.5, 3746.7, -50.9, 3746,
      -52.1, 3918.1, -42.3, 4443.6, -117.3, 4454.7, -232.7, 4453.7, -261.6, 4412.8, -295.5, 4380, -326.9, 4355, -389.7, 4322.3, -465.5, 4298.2, -677.7, 4234.7, -672.8, 3906.2, -633.2, 3697.4,
      -615.8, 3627.3, -584.8, 3547.5, -567.9, 3517, -546.2, 3497.9, -529.3, 3497.7, -513.3, 3492, -495, 3482.4, -452, 3451.6, -438.4, 3447.9, -373.2, 3448.4, -349.5, 3446, -323.5, 3439.1,
      -294.7, 3418.5, -282, 3405.7, -235.5, 3406.3,
    ]),
  },
  {
    id: 'wynn',
    name: 'Wynn Golf Club',
    ring: pairs([
      963.7, -1597.9, 1073.3, -1600, 1127.6, -1590.6, 1129.1, -1607.3, 1329.2, -1607.2, 1343, -1605.3, 1471.7, -1605.6, 1546.8, -1591.7, 1560, -1471.3, 1571.1, -1469.3, 1571, -1443.4, 1543.9, -1441.6,
      1541.5, -1389.4, 1543.7, -1381.3, 1540.5, -1169.3, 1555.5, -1160.1, 1554.3, -1064.7, 1533.5, -1065.2, 1533.9, -1019.9, 1540.7, -1019.9, 1540.9, -1003.1, 1574.3, -1003.3, 1573.8, -884.5,
      1518.7, -851.7, 1494.4, -829, 1428.6, -830.4, 1428.8, -845.8, 1050.1, -849.9, 1021.9, -854.3, 809.4, -865.4, 797.7, -884.3, 794.2, -919.9, 779.4, -931.7, 779.5, -962.4, 747.7, -963.9,
      766.1, -1022.4, 771.3, -1020.9, 775.2, -1039.3, 770, -1040.9, 801.7, -1134.9, 829.2, -1236.9, 846.2, -1285.4, 836.7, -1310.6, 841.8, -1338, 870, -1425.7, 891.9, -1418, 905.3, -1422.8,
      917.5, -1444.9, 930.3, -1483.7, 943.5, -1485, 950.4, -1490.5, 964.4, -1539.9, 959.2, -1551.9, 961, -1563.6,
    ]),
  },
  {
    // (without its two car parks and the drive along its south side)
    id: 'las-vegas',
    name: 'Las Vegas Golf Center',
    ring: pairs([
      58, 5174, 58, 4909, 74, 4872, 317, 4870, 336, 4888, 336, 4931, 341, 4931, 342, 4938, 355, 4938, 461, 5129, 467, 5129, 418, 5308, 396, 5306, 384, 5304.5, 329, 5305, 325.5, 5310, 324, 5336, 160, 5339,
      146, 5338, 132, 5333, 111, 5319, 118.5, 5301, 116.7, 5286.7, 97.2, 5279.2, 86.1, 5276.8, 72.5, 5276.4, 72.5, 5205, 58, 5196,
    ]),
  },
];

export function inside(x: number, z: number, r: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
}

/** The course (x, z) lies on. */
export const courseAt = (x: number, z: number): Course | null => COURSES.find((c) => inside(x, z, c.ring)) ?? null;

/** What a course is made of. Water stays with whoever draws the Strip's water, houses with whoever builds them. */
const ITS_OWN = new Set(['golf', 'scrub', 'sand', 'grass', 'dirt']);
const WATER = /water_hazard/;

/** The course a piece of mapped ground belongs to: the outline itself, or a piece whose middle lies on it. Null: lay it as ever. */
export function courseOf(a: { k: string; cls: string; polys: ReadonlyArray<{ o: ReadonlyArray<Pt> }> }): Course | null {
  if (!ITS_OWN.has(a.k) || WATER.test(a.cls)) return null;
  const o = a.polys[0].o;
  if (a.cls === 'golf_course') return COURSES.find((c) => o.some(([x, z]) => Math.hypot(x - c.ring[0][0], z - c.ring[0][1]) < 3)) ?? null;
  let [x, z] = [0, 0];
  for (const p of o) {
    x += p[0] / o.length;
    z += p[1] / o.length;
  }
  return courseAt(x, z) ?? courseAt(o[0][0], o[0][1]);
}

/** The clubhouse terrace at Bali Hai (golfClub.ts): the map does not have it, and no tree may stand on it. */
export const TERRACE: readonly Pt[] = [[-209.1, 3541.4], [-223.5, 3558.6], [-232.9, 3550.7], [-218.5, 3533.5]];

/** Whether a mapped way is one of a course's cart paths: private service ways without a name. They are eight feet of concrete, no road for the road generator. */
export function isCartPath(w: { cls: string; tags?: Record<string, string>; pts: ReadonlyArray<Pt> }): boolean {
  if (w.cls !== 'service' || w.tags?.access !== 'private' || w.tags.name) return false;
  const [x, z] = w.pts[Math.floor(w.pts.length / 2)];
  return courseAt(x, z) !== null;
}
