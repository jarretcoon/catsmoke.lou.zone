// Town Square Park as it is in photographs: the lawn with its painted garden chairs, the waterfall behind its white balustrade, the arched footbridge between the two ponds, the
// pizza stand, the bandstand with the blue music panels, the palms, and the children's park with its shade sails, rope climber and ring of mist. The outlines are the map's
// (OpenStreetMap, the ways named below); the rest stands where the photographs show it. World metres, pure data and arithmetic: checks/unit/townsquarepark.test.mjs holds it.
export type Pt = readonly [number, number];

export const PARK = { id: 'hero-town-square-park', zone: 'Town Square Park', origin: { x: -383, z: 5198 }, site: { x0: -410.9, x1: -354.5, z0: 5167.4, z1: 5228.5 } } as const;
/** What the map has here that this place draws itself: the park, its lawn, the children's park, the two ponds, the pizza stand, the restrooms, the bandstand. */
export const PARK_IDS = ['way/206891151', 'way/1254246718', 'way/1254246717', 'relation/18042613', 'way/1254246713', 'way/1254246719', 'way/1254246716', 'way/206895115'] as const;

/** Rounds an outline's corners off, twice over. */
export const rounded = (r: readonly Pt[], times = 2): Pt[] =>
  times ? rounded(r.flatMap(([x, z], i): Pt[] => { const [a, c] = r[(i + 1) % r.length]; return [[x * 0.75 + a * 0.25, z * 0.75 + c * 0.25], [x * 0.25 + a * 0.75, z * 0.25 + c * 0.75]]; }), times - 1) : [...r];

export const POND_A: readonly Pt[] = [
  [-374.5, 5181.6], [-377.1, 5182.9], [-379.7, 5182.7], [-381.7, 5181.6], [-382.8, 5180.8], [-384, 5179.8], [-384.4, 5178], [-384.7, 5175.7], [-384.4, 5174.2], [-383.5, 5172.8], [-382.3, 5171.5],
  [-380.7, 5170.5], [-379.1, 5170.1], [-376.9, 5170.1], [-374.1, 5172.5], [-373.6, 5174.2], [-372.2, 5175.9], [-371, 5177], [-369.4, 5176.4], [-368.4, 5176.9], [-372.1, 5182.3],
];
export const POND_B: readonly Pt[] = [
  [-369.7, 5184.7], [-367.5, 5180.7], [-365.3, 5180.4], [-363.4, 5181.5], [-362.1, 5182.6], [-360.3, 5182.6], [-359.1, 5184.4], [-358.7, 5186.4], [-359.1, 5188.4], [-360.2, 5189.7], [-361.9, 5190.7],
  [-363.8, 5191], [-366.1, 5190.5], [-367.5, 5188.9], [-367.9, 5186.3],
];
/** The strip of water under the bridge, which the map leaves out. */
export const UNDER: readonly Pt[] = [[-372.1, 5182.3], [-368.4, 5176.9], [-367.5, 5180.7], [-369.7, 5184.7]];

export const LAWN: readonly Pt[] = rounded([
  [-380.7, 5186.6], [-381.6, 5189.5], [-383.5, 5193.4], [-385.6, 5196.1], [-388.4, 5197.9], [-391.9, 5199.3], [-395.6, 5200.2], [-399, 5199.7], [-401.8, 5198.5], [-403.8, 5196.2], [-405.4, 5193.2],
  [-406.1, 5191.2], [-406.8, 5188.6], [-406.7, 5186.6], [-406, 5183.6], [-405.3, 5181.4], [-401, 5181.2], [-399.2, 5178.4], [-399, 5175.4], [-397.5, 5174.8], [-393.5, 5174.1], [-389.1, 5174.6],
  [-386.3, 5176.3], [-385.6, 5179.3], [-383.7, 5181.7], [-380.6, 5183.7],
]);
export const PLAY: readonly Pt[] = rounded([
  [-380.9, 5211.9], [-376.9, 5206.8], [-361, 5204.2], [-360, 5205.6], [-359.6, 5207.5], [-360.1, 5208.9], [-361.1, 5210.1], [-362.3, 5212.1], [-362.6, 5214.1], [-361.8, 5215.9], [-361.2, 5217.8],
  [-361.4, 5219.4], [-362.1, 5221.2], [-363.4, 5222.4], [-365.4, 5223.4], [-367.6, 5223.6], [-371, 5222], [-374.2, 5222], [-377.2, 5222], [-379.2, 5221.8], [-381.1, 5220], [-382.1, 5217.5], [-382.1, 5214.8],
], 1);

/** The footbridge: over the middle of the water, `half` wide each way, `L` long each way, up to `rise` in the middle; its arch opens `arch` each way. */
export const BRIDGE = { x: -369.4, z: 5181.2, dx: 0.559, dz: -0.829, L: 7, half: 1.3, rise: 1.15, arch: 2.05 } as const;
/** How high its deck is `s` metres from the middle. */
export const deckY = (s: number): number => (Math.abs(s) >= BRIDGE.L ? 0 : BRIDGE.rise * Math.cos((Math.PI * s) / (2 * BRIDGE.L)) ** 2);
/** A spot on it: `s` along (north-east is up), `v` across. */
export const onBridge = (s: number, v: number): Pt => [BRIDGE.x + BRIDGE.dx * s - BRIDGE.dz * v, BRIDGE.z + BRIDGE.dz * s + BRIDGE.dx * v];

/** A line moved `d` metres to its left as one walks it. */
export const beside = (line: readonly Pt[], d: number): Pt[] =>
  line.map(([x, z], i) => {
    const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [x + ((q[1] - p[1]) / l) * d, z - ((q[0] - p[0]) / l) * d] as const;
  });
/** Spots along a line every `step` metres, from `from` on, with the way it runs there. */
export function along(line: readonly Pt[], step: number, from = 0): { x: number; z: number; tx: number; tz: number }[] {
  const out: { x: number; z: number; tx: number; tz: number }[] = [];
  let left = from;
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    const l = Math.hypot(bx - ax, bz - az);
    for (; left <= l; left += step) out.push({ x: ax + ((bx - ax) * left) / l, z: az + ((bz - az) * left) / l, tx: (bx - ax) / l, tz: (bz - az) / l });
    left -= l;
  }
  return out;
}

/** The white balustrades: before the waterfall on the lawn's side, and round the far side of the second pond. */
export const RAIL_A: readonly Pt[] = beside([POND_A[20], POND_A[0], ...POND_A.slice(1, 9)], 0.55);
export const RAIL_B: readonly Pt[] = beside(POND_B.slice(6, 15), 0.55);
/** The iron fences on the sides nobody stands at. */
export const IRON: readonly (readonly Pt[])[] = [beside(POND_A.slice(8, 19), 0.5), beside(POND_B.slice(1, 7), 0.5)];

/** The rocks of the waterfall: x, z, foot, wide, high, deep. */
export const ROCKS: readonly (readonly [number, number, number, number, number, number])[] = [
  [-376.6, 5174.2, 0, 3.4, 1.9, 2.6], [-379.3, 5172.9, 0, 3.2, 1.6, 2.4], [-374.4, 5176.7, 0, 2.6, 1.35, 2.3], [-381.6, 5174, 0, 2.2, 1.1, 1.9], [-378.4, 5175.9, 0, 3, 0.95, 2.2], [-375.9, 5178, 0, 2.5, 0.8, 1.9],
  [-380.9, 5176, 0, 2.3, 0.7, 1.8], [-377.9, 5178.3, 0, 1.9, 0.5, 1.5], [-373.2, 5178.9, 0, 1.9, 0.8, 1.6], [-377.8, 5171.6, 0, 2.6, 1.2, 1.7], [-382.7, 5176.3, 0, 1.4, 0.5, 1.2], [-379.8, 5178.1, 0, 1.3, 0.34, 1.1],
  [-361.4, 5185.4, 0, 1.9, 0.75, 1.5], [-362.9, 5184.3, 0, 1.3, 0.5, 1.2], [-364.3, 5188.8, 0, 1.5, 0.55, 1.2],
];
/** Falling water: the lip, its foot and head, how wide, which way it falls. */
export const FALLS: readonly { x: number; z: number; y0: number; y1: number; w: number; yaw: number; out: number }[] = [
  { x: -377.5, z: 5175.1, y0: 0.9, y1: 1.62, w: 1.5, yaw: -0.8, out: 0.3 }, { x: -379.6, z: 5174.2, y0: 0.9, y1: 1.4, w: 1.1, yaw: -0.5, out: 0.25 },
  { x: -379.1, z: 5177.05, y0: 0.06, y1: 0.86, w: 2, yaw: -0.65, out: 0.3 }, { x: -376.7, z: 5178.95, y0: 0.06, y1: 0.7, w: 1.5, yaw: -0.4, out: 0.25 },
];
/** The bronze figure on its rock. */
export const STATUE = { x: -381.3, z: 5174.2, y: 0.98, yaw: -0.9 } as const;

export interface Seat { readonly x: number; readonly z: number; readonly yaw: number }
const facing = (x: number, z: number, tx: number, tz: number): Seat => ({ x, z, yaw: Math.atan2(tx - x, tz - z) });
const MID: Pt = [-393.4, 5187.4];
/** Slatted benches along the road's side of the lawn, each with its umbrella behind it. */
export const BENCHES: readonly Seat[] = ([[-408.2, 5185.6], [-408.1, 5192.4], [-405.8, 5197.3], [-402.3, 5200.9], [-397.6, 5202]] as const).map(([x, z]) => facing(x, z, ...MID));
const PAINT = [0xe9a099, 0xe58f86, 0xf2f1ec, 0xf0efe9, 0xb7bcb8, 0xe8c640, 0x3a72c4, 0xf2f1ec] as const;
/** The painted wooden chairs: before the balustrade, along the lawn's north side, along its south side, and three out on the grass turned to the bandstand. */
export const CHAIRS: readonly (Seat & { color: number })[] = [
  ...along(beside(RAIL_A, 0.95), 1.32, 7.1).slice(0, 6).map((p) => ({ x: p.x, z: p.z, yaw: Math.atan2(p.tz, -p.tx) })),
  ...[-387.6, -389, -390.4, -391.8, -394.4, -395.8].map((x, i) => ({ x, z: 5175.7 + (i > 3 ? 0.1 : 0), yaw: 0.05 * ((i % 3) - 1) })),
  ...[-387.7, -389.1, -390.6, -392.1].map((x, i) => ({ x, z: 5196.7 + i * 0.42, yaw: Math.PI - 0.3 })),
  ...[[-396.4, 5187.6], [-395.2, 5188.7], [-394.1, 5190]].map(([x, z]) => facing(x, z, -403.6, 5177.4)),
].map((s, i) => ({ ...s, color: i >= 16 ? [0x2f5fb4, 0x2f5fb4, 0xe8c640][i - 16] : i >= 12 ? [0xf2f1ec, 0xe8c640][i % 2] : PAINT[(i * 3) % PAINT.length] }));

/** White tables with an umbrella and four chairs. */
export const TABLES: readonly (readonly [number, number, number])[] = [
  [-386.9, 5200.7, 0.1], [-383, 5198.3, 0.3], [-379.7, 5194.7, 0.2], [-379.2, 5199, 0], [-378.6, 5190.9, 0.4], [-395.6, 5205.7, 0], [-391.6, 5205.5, 0.15], [-386.4, 5205.8, 0], [-381.4, 5205, 0.25],
  [-387.4, 5212.6, 0], [-387.4, 5216.4, 0.1], [-387.4, 5220.2, 0],
];
export const PALMS: readonly (readonly [number, number, number])[] = [
  ...[-394.4, -389.1, -383.8, -378.4, -373, -367.6, -362.2].map((x, i): [number, number, number] => [x, 5202.7, 10.4 + ((i * 7) % 4) * 0.7]), [-391.2, 5209, 11.2], [-385.6, 5209.2, 10.6],
];
/** The thick ones by the bandstand, and the clump of fans where the bridge begins. */
export const FAT: readonly (readonly [number, number, number])[] = [[-397, 5171.2, 5.2], [-390.6, 5171, 4.6]];
export const FANS: readonly (readonly [number, number, number])[] = [[-376.4, 5185.2, 3.6], [-377.5, 5184.7, 2.7], [-376.9, 5186.1, 3.1]];
export const SAGOS: readonly (readonly [number, number, number])[] = [[-380.7, 5171.9, 1.5], [-375, 5173.3, 1.7], [-382.9, 5173.8, 1.1], [-373.6, 5175.8, 1.2], [-377.4, 5170.9, 1.3], [-360.4, 5186.8, 1.2]];

/** Two giant games of four in a row, two pairs of boards to throw bean bags at, hoops on the grass. */
export const FOURS: readonly Seat[] = [{ x: -391.2, z: 5191.6, yaw: 0.35 }, { x: -386.3, z: 5188.4, yaw: 0.9 }];
export const BOARDS: readonly (Seat & { color: number })[] = [{ x: -391.8, z: 5181.4, yaw: 1.2, color: 0xc4262e }, { x: -385.9, z: 5183.6, yaw: 1.2 + Math.PI, color: 0xc4262e }, { x: -398.6, z: 5192.4, yaw: 0.2, color: 0xe8c640 }, { x: -397.4, z: 5197.4, yaw: 0.2 + Math.PI, color: 0xe8c640 }];
export const HOOPS: readonly (readonly [number, number, number])[] = [[-388.6, 5192.8, 0xe4742c], [-387, 5191.6, 0x2f8fd0], [-389.4, 5185.6, 0xe8c640], [-387.7, 5185, 0x3da35a], [-393.6, 5194.6, 0xe8c640], [-402.4, 5188.2, 0x2f8fd0], [-401.2, 5189.6, 0xc4262e]];
/** Where somebody keeps the bean bags. */
export const GAMES: Pt = [-392.8, 5193];

/** The lamps with five lanterns, and the tall ones with a hanging lantern that hold the strings of bulbs. */
export const CANDLES: readonly Pt[] = [onBridge(-7.3, 1.75), onBridge(-7.3, -1.75), onBridge(7.3, 1.75), onBridge(7.3, -1.75), [-385.9, 5172.6], [-386.1, 5181.4], [-357.6, 5189.8]];
export const MASTS: readonly Pt[] = [[-408.9, 5195], [-399.3, 5203.4], [-381.4, 5201.4], [-376.2, 5188.2], [-387.7, 5170.6]];
export const STRINGS: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4], [1, 4], [2, 4]];
/** The red-brown posts along the road. */
export const BOLLARDS: readonly Pt[] = Array.from({ length: 19 }, (_, i): Pt => [-410.35, 5183.2 + i * 2.35]);

/** The pizza stand: its front's left end as one stands before it, which way it looks, how wide, how deep, how high. */
export const PIZZA = { x: -374.2, z: 5194.5, yaw: Math.atan2(-0.9815, 0.1915), wide: 4.18, deep: 9.9, h: 3.35 } as const;
/** The potato stand: eight sides under a copper roof. */
export const POTATO = { x: -401.7, z: 5207.2, r: 2.35 } as const;
export const WASH = { x0: -404.5, x1: -391.75, z0: 5212.2, z1: 5227.3, h: 4 } as const;
export const BAND = { x: -403.6, z: 5177.4, r: 3.35, floor: 0.3, h: 3.4 } as const;

/** The children's park: the ring of mist with its pergola, the rope climber, the green hills with the slides, the white posts and what hangs between them. */
export const MIST = { x: -366.3, z: 5213.6, r: 5, from: -1.95, to: 1.95 } as const;
export const CLIMBER = { x: -374, z: 5211.4, half: 2.35 } as const;
export const HILLS: readonly (readonly [number, number, number, number])[] = [[-375.6, 5218.4, 3, 1.45], [-379.3, 5216.4, 1.8, 0.8]];
export const POSTS: readonly (readonly [number, number, number])[] = [
  [-380.6, 5208.6, 8.2], [-383, 5213.4, 7.6], [-374.8, 5205.6, 7.4], [-368.4, 5204.4, 6.8], [-382.4, 5220.6, 7], [-374.6, 5223.4, 7.6], [-366.8, 5224.7, 6.6], [-370.4, 5209.4, 8], [-370.4, 5217.8, 7.8],
];
/** The two with the turquoise mosaic feet. */
export const MOSAIC = [7, 8] as const;
/** Each sail: its corners (a post, and how high on it), and its colour. */
export const SAILS: readonly { at: readonly (readonly [number, number])[]; color: number }[] = [
  { at: [[0, 7.7], [2, 5], [7, 7.3], [1, 4.9]], color: 0x5b6655 }, { at: [[1, 6.9], [7, 4.9], [8, 7.1], [5, 5]], color: 0x68705f }, { at: [[2, 6.7], [4, 6.3], [8, 4.9]], color: 0x7cc61e },
  { at: [[3, 6.1], [7, 6.2], [8, 6.1], [6, 5.4]], color: 0xc9c08c },
];
/** Its walls: low stone to sit on along the walk, and the green slats round the other side; the way in is between the first two posts. */
export const SITTING: readonly Pt[] = [[-377.6, 5206.7], [-374, 5206.1], [-368, 5205.1], [-363.6, 5206.2]];
export const SLATS: readonly Pt[] = [[-382.5, 5214.6], [-382.4, 5217.6], [-381.4, 5220.2], [-379.2, 5221.9], [-374.2, 5222.2], [-370.8, 5222.2], [-368, 5221.2]];
export const GATES: readonly (readonly [Pt, Pt])[] = [[[-382.3, 5213.8], [-381.7, 5212.4]], [[-379.2, 5208.6], [-378, 5207.2]]];
/** Beds with agaves round the ring. */
export const BEDS: readonly (readonly [number, number, number])[] = [[-361.4, 5206.2, 1], [-359.9, 5208.6, 0.8], [-361.2, 5221.4, 1.1], [-363.6, 5223.4, 1], [-366.2, 5223.4, 0.8], [-371.4, 5224.4, 0.9], [-377.6, 5224.3, 0.9], [-384, 5217, 0.8]];

export const PEOPLE: readonly { pts: readonly Pt[]; prop: 'yard-drink' | 'camera' | 'cig' | 'bag' | 'none' }[] = [
  { pts: [[-404.4, 5176.2], [-404.3, 5176.3]], prop: 'none' }, { pts: [[-402.2, 5178.2], [-402.1, 5178.1]], prop: 'none' }, { pts: [[-398.4, 5184.6], [-396.2, 5183.8]], prop: 'camera' },
  { pts: [[-389.6, 5189.4], [-388, 5187.6]], prop: 'none' }, { pts: [[-389.8, 5194.8], [-392.4, 5196.2]], prop: 'none' }, { pts: [[-375.9, 5199.8], [-376.1, 5203.9], [-370, 5201]], prop: 'bag' },
  { pts: [[-389.4, 5203.9], [-383.4, 5204.1], [-377.6, 5204.6]], prop: 'yard-drink' }, { pts: [[-378.6, 5209.9], [-377.4, 5213.8]], prop: 'none' }, { pts: [[-371.8, 5213.4], [-368.4, 5213]], prop: 'none' },
  { pts: [[-388.8, 5172.6], [-382, 5169]], prop: 'bag' }, { pts: [[-403.4, 5203.2], [-399, 5209.4]], prop: 'none' }, { pts: [[-356.4, 5193], [-356.4, 5203], [-356.6, 5211]], prop: 'bag' },
  { pts: [[-389, 5213.8], [-389.2, 5223]], prop: 'none' }, { pts: [[-366.2, 5214.6], [-364.4, 5212.4]], prop: 'none' },
];
