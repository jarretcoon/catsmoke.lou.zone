// The numbers of the Las Vegas Golf Center's houses (golfCenter.district.ts): the clubhouse on the map's outline, the two decks of bays, the net and the paving as
// the USGS aerial (NAIP, public domain) has them, the heights from photographs of 2010 to 2024. World metres. No imports that cost: scripts/golf.mjs reads it.
type P = readonly [number, number];

export const ORIGIN = { x: 200, z: 5300 } as const;
export const SITE = { x0: 50, x1: 358, z0: 5038, z1: 5342 } as const;

/** The clubhouse (way/764238488 without its porch and its bins). */
export const HOUSE: readonly P[] = [[153.9, 5299], [171.65, 5296.7], [184.34, 5299.46], [192.8, 5306.21], [191.9, 5323.5], [191.2, 5336.4], [153.89, 5335.53]];
export const EAVES = 4.1;
export const RIDGE = 7.4;
/** The porch the drive runs under: north-west, north-east, south-east, south-west. */
export const PORCH: readonly P[] = [[133.23, 5312.45], [148.57, 5308.37], [152.6, 5323.4], [137.94, 5327.61]];
export const PORCH_Y = { under: 4.85, eaves: 5.7, top: 8 } as const;
/** The way in, under the porch; the bar's window on the patio. */
export const DOOR = { x: 153.89, z: 5316, out: [-1, 0], half: 1.2, h: 2.7 } as const;
export const WINDOW = { x: 192.55, z: 5312.5 } as const;
/** The grey board with the name, before the wall by the porch. */
export const PANEL = { x: 153.4, z0: 5299.6, z1: 5307.6, y0: 2.9, y1: 7 } as const;

/** The two wings of bays: where they start and end (from the east: the field is on the left hand of whoever walks west... and so before them), and how many bays. */
export const WINGS = [
  { from: [198, 5299.4], to: [124.8, 5256.6], bays: 23 },
  { from: [256, 5317.7], to: [198, 5299.4], bays: 17 },
] as const;
export const DEEP = 6.4;
/** The upper deck's top and the slab under it. */
export const DECK = { y: 3.3, thick: 0.3 } as const;
/** Flights of steps down behind the wings: how far along, and which wing. */
export const FLIGHTS = [{ wing: 0, u: 80 }, { wing: 1, u: 3.4 }] as const;
export const FLIGHT = { w: 2, n: 18, run: 0.3 } as const;

/** The net round the range, from the west end of the bays by way of the north back to their east end. */
export const NET: readonly P[] = [[131.2, 5250.6], [139.6, 5237.6], [131, 5192.5], [152, 5154], [180, 5105], [212, 5060], [234, 5042.2], [332, 5042.2], [349.5, 5068], [354.4, 5134], [348, 5174], [330, 5233], [319, 5253], [317.4, 5286], [264, 5287], [258, 5312]];
export const NET_TOP = 13;
export const FENCE: readonly P[] = [...NET, [256, 5317.7], [198, 5299.4], [124.8, 5256.6]];

/** Concrete: behind the bays and round the clubhouse. */
export const PAVED: readonly P[][] = [
  [[121.4, 5262.2], [126, 5254.6], [199.2, 5297.6], [257, 5315.8], [253.4, 5331], [205, 5333.4], [191.4, 5333.4], [191.9, 5323.5], [192.8, 5306.21], [184.34, 5299.46], [171.65, 5296.7], [153.9, 5299], [153.4, 5304], [138, 5296]],
];
/** The island with the car on it, out on the range; the boards that say how far it is. */
export const ISLAND = { x: 240, z: 5221, rx: 9, rz: 7 } as const;
export const YARDS = [50, 100, 150, 200, 250] as const;
/** The sign beside the drive: its middle, half its width, its foot and its top. */
export const ROAD_SIGN = { x: 55.5, z: 5194.5, half: 2.1, y0: 1.2, y1: 3.9 } as const;

/** The carts wait in two rows behind the first bays: x, z. */
export const CARTS: readonly P[] = [[141, 5276.6], [143.4, 5278], [145.8, 5279.4], [148.2, 5280.8], [150.6, 5282.2], [153, 5283.6]];
/** Steel arbours on the patio, each over two tables. */
export const ARBOURS: readonly P[] = [[212, 5316.4], [231, 5322.6]];
/** Lamp posts over the short holes, twenty-six feet tall. */
export const LAMPS: readonly P[] = [[97, 5243], [143, 5087], [196, 5052], [106, 4967], [173, 4930], [236, 5011], [259, 4929], [340, 5003], [382, 5124], [128, 5226], [106, 5194], [76, 5186], [71, 5075], [84, 5051], [70, 5028], [182, 4987], [206, 4999], [76, 4904], [98, 4919], [124, 4919], [149, 4903], [207, 4889], [208, 4916], [224, 4938], [284, 5025], [311, 5026], [298, 4897], [300, 4923], [327, 4925], [352, 4960], [363, 4985], [365, 5012], [439, 5136], [423, 5157], [147, 5118], [166, 5056], [367, 5236], [405, 5094], [310, 4989], [79, 5221], [241, 4981], [283, 4947], [121, 4989], [186, 5016], [368, 5173]];
export const LAMP_M = 8;
