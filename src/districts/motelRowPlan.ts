// The old motels of Las Vegas Boulevard between Wyoming and Charleston, in numbers: thirteen of them, after the map's outlines (OpenStreetMap, metres east and
// south), an aerial photograph and photographs from the street. Each is a few blocks; a block is an outline, its floors, and what every side of it is.
// Pure numbers: motelRow.district.ts builds them, motelRowSigns.ts makes their signs.
export type P = readonly [number, number];

/** What a side is. `.` a bare wall; `w` windows; `b` windows with small balconies; `d` rooms with their doors at the ground; `g` rooms behind a gallery, every
 * floor; `u` a gallery from the first floor up over arched windows; `a` arched windows between stone piers; `o` an office all of glass; `k` black glass;
 * `s` shops under dark arches; `x` nothing: another block stands there; `v` a gallery from the first floor up over a screen of pierced blocks; `q` such a
 * screen alone; `l` a lobby's glass with windows over it; `h` a gallery every floor, all glass behind the lowest. */
export type Side = '.' | 'w' | 'b' | 'd' | 'g' | 'u' | 'a' | 'o' | 'k' | 's' | 'x' | 'v' | 'q' | 'l' | 'h';

export interface Block {
  /** World metres, the outside on the right of whoever walks it; a letter for the side from each corner to the next. */
  readonly ring: readonly P[];
  readonly sides: string;
  readonly floors: readonly number[];
  readonly eaves: number;
  /** Which of the motel's paints. */
  readonly skin: number;
  /** How far the roof hangs over, and a roof of tiles instead of a flat one: how far it leans in, how high. */
  readonly over?: number;
  readonly hip?: readonly [number, number];
  /** A box of four corners under a ridge roof this much higher than its eaves; its first side is a gable. */
  readonly gable?: number;
  /** Floors whose posts carry arches. */
  readonly arched?: readonly number[];
  /** A stair up to the gallery of this side, along its front from this many metres on. */
  readonly stairs?: readonly (readonly [number, number])[];
}

export interface Skin {
  readonly wall: readonly [string, string];
  /** What lamps throw up it at night. */
  readonly wash: string;
  readonly brick?: boolean;
  /** Brown brick up to this height, by day and by night. */
  readonly base?: readonly [number, string, string];
  readonly door: readonly [string, string];
  readonly frame: string;
}

/** Painted on a wall, or a board hung there. */
export interface WallBoard {
  /** Its block, the side of it, metres along that side to its middle, its foot. */
  readonly on: readonly [number, number, number, number];
  readonly w: number;
  readonly h: number;
  readonly lines?: readonly string[];
  readonly back?: string;
  readonly ink?: string;
  readonly font?: string;
  readonly paint?: 'hibiscus' | 'cactus' | 'doodles';
}

/** Letters that stand off a wall: block, side, metres along it to their middle, the height of their middle. */
export interface Letters {
  readonly on: readonly [number, number, number, number];
  readonly text: string;
  readonly w: number;
  readonly h: number;
  readonly c: number;
  readonly font?: string;
  readonly out?: number;
  /** Dark after sunset. */
  readonly dead?: boolean;
  /** The colour of a line round every letter. */
  readonly rim?: number;
}
/** A flat roof over a way in: block, side, from and to along it; its under side, how thick, how far out, its colour, posts of another at its front. */
export interface Canopy {
  readonly on: readonly [number, number, number, number];
  readonly y: number;
  readonly thick: number;
  readonly out: number;
  readonly c: number;
  readonly posts?: number;
}

export interface Motel {
  readonly key: string;
  /** The map's building, and others that go with it. */
  readonly ids: readonly string[];
  readonly name: string;
  readonly hint: string;
  readonly at: { readonly x: number; readonly z: number };
  readonly skins: readonly Skin[];
  readonly blocks: readonly Block[];
  /** The gallery's floors and roof edge, its posts, its rail, the roof. */
  readonly slab: number;
  readonly post: number;
  readonly rail: 'bars' | 'crossed' | 'boards' | 'lattice' | 'lines';
  readonly iron: string;
  readonly roof: number;
  /** The office door: its middle on the wall, the way it looks. */
  readonly door: readonly [number, number, number];
  /** Its sign: where it stands, the way its front looks (its back is the same). */
  readonly sign: readonly [number, number, number];
  /** More signs of its own: where, the way they look, which (motelRowSigns.ts). */
  readonly more?: readonly (readonly [number, number, number, string])[];
  readonly boards?: readonly WallBoard[];
  readonly letters?: readonly Letters[];
  /** Belts: block, side, foot, top, how far out, colour, and from and to along the side if not all of it. */
  readonly bands?: readonly (readonly [number, number, number, number, number, number, number?, number?])[];
  /** Piers: block, side, metres along it to the first, the step to the next, how many, width, foot, top, how far out, colour. */
  readonly piers?: readonly (readonly [number, number, number, number, number, number, number, number, number, number])[];
  readonly canopies?: readonly Canopy[];
  /** Low walls and iron fences: the line, the height, the colour. */
  readonly lows?: readonly (readonly [readonly P[], number, number])[];
  readonly fences?: readonly (readonly [readonly P[], number, number])[];
  readonly hedges?: readonly (readonly P[])[];
  /** Tall cactus: x, z, height. */
  readonly cacti?: readonly (readonly [number, number, number])[];
  /** Rows of bulbs along the eaves: block, side. */
  readonly bulbs?: readonly (readonly [number, number])[];
  /** The colour of the tiles along the edge of its high roofs. */
  readonly cap?: number;
  /** Cars in a row: the middle of the first, the step to the next, how many, the way they look. */
  readonly cars?: readonly (readonly [number, number, number, number, number, number])[];
  /** Paved yards and lawns. */
  readonly yards?: readonly (readonly P[])[];
  readonly lawns?: readonly (readonly P[])[];
  /** Palms: x, z, height. */
  readonly palms?: readonly (readonly [number, number, number])[];
  readonly shrubs?: readonly (readonly [number, number, number])[];
  /** Who hangs about: x, z, the way they look. */
  readonly folk?: readonly (readonly [number, number, number])[];
}

/** How deep a gallery is, how wide a room, how wide a stair, a riser and a tread. */
export const DEEP = 1.45;
export const BAY = 4;
export const STAIR = { wide: 1.15, rise: 0.19, run: 0.27, landing: 1.7 } as const;

/** A box of the map: its south, east, north and west sides, in that order. */
export const rect = (x0: number, x1: number, z0: number, z1: number): P[] => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];

/** The way the Boulevard's traffic looks here: a sign turned so faces those who come up from the Strip. */
export const DOWN_THE_ROAD = -0.453;

export const MOTELS: readonly Motel[] = [
  {
    key: 'shalimar',
    ids: ['way/276427192'],
    name: 'Shalimar Hotel',
    hint: 'arches, a pool, a chapel of its own',
    at: { x: 2088, z: -4434 },
    skins: [{ wall: ['#e6e3de', '#4a4440'], wash: 'rgba(255,214,150,0.34)', door: ['#4c4a50', '#1c1c22'], frame: '#8a8890' }],
    blocks: [
      { ring: [[2064.6, -4428.6], [2085.6, -4428.6], [2085.6, -4458.4], [2068.8, -4458.4], [2068.8, -4450.4], [2064.6, -4450.4]], sides: '.gwu.u', floors: [0, 3.9, 6.9], eaves: 9.7, skin: 0, arched: [2], over: 0.35 },
      { ring: [[2064.6, -4428.6], [2064.6, -4441], [2061, -4436.2], [2058, -4434.6], [2051.6, -4434.4], [2049.6, -4431], [2043.2, -4418.8], [2041, -4416], [2040.9, -4412], [2083.7, -4412.5], [2088, -4416.8], [2088, -4428.6]], sides: 'xa..aa...w.x', floors: [0], eaves: 3.9, skin: 0, over: 0.4 },
      { ring: [[2088, -4416.8], [2136.5, -4417.1], [2135.6, -4456.2], [2119.5, -4456], [2119.8, -4426.5], [2088, -4426.3]], sides: 'ww.gg.', floors: [0, 3.9, 6.9], eaves: 9.7, skin: 0, arched: [2], over: 0.35 },
    ],
    slab: 0xd8d4cc, post: 0xe2dfd8, rail: 'lattice', iron: '#a8ccc0', roof: 0xc9c4ba,
    cap: 0xb4664a,
    bulbs: [[1, 1], [1, 4], [1, 5]],
    boards: [{ on: [1, 4, 4.4, 3.98], w: 5.2, h: 0.86, lines: ['The Shalimar'], back: '#f6f3ee', ink: '#c4202a', font: "italic bold 100px 'Brush Script MT', 'Segoe Script', cursive" }],
    door: [2054.8, -4434.5, Math.PI],
    sign: [2055.9, -4450.5, DOWN_THE_ROAD],
    palms: [[2109.5, -4433.6, 9], [2112.6, -4449.4, 11], [2090.4, -4431.4, 8]],
    shrubs: [[2059.6, -4436.6, 0.6], [2050.1, -4433.4, 0.6], [2047, -4427.8, 0.6], [2044.4, -4422.6, 0.6]],
    folk: [[2053.2, -4436, 2.7], [2110.2, -4441, -1.2], [2111, -4442.1, 0.4]],
  },
  {
    key: 'high-hat',
    ids: ['way/364845199'],
    name: 'High Hat Regency',
    hint: 'a top hat on the sign, ice in the office',
    at: { x: 2022, z: -4489 },
    skins: [{ wall: ['#efe2b8', '#4b4230'], wash: 'rgba(120,170,255,0.30)', brick: true, door: ['#8a2f26', '#34110e'], frame: '#f4efe0' }],
    blocks: [{
      ring: [[1999.11, -4504.63], [1998.98, -4496.15], [2040.8, -4496], [2035.26, -4483.84], [1985.92, -4484.45], [1985.27, -4474.2], [2039.19, -4474.29], [2056.88, -4504.56]],
      sides: '.ggg.wgw', floors: [0, 2.9], eaves: 5.7, skin: 0, over: 0.5, stairs: [[1, 6]],
    }],
    slab: 0x8e2f28, post: 0xf0ead8, rail: 'bars', iron: '#9c342b', roof: 0xb9b2a4,
    door: [2035.05, -4474.25, 0],
    sign: [2040.4, -4470.9, DOWN_THE_ROAD],
    cars: [[2001, -4487.9, 2.95, 0, 10, 0]],
    // (its pool lies at the open end of the court)
    yards: [[[1997.6, -4484.4], [2035.2, -4484], [2040.6, -4496], [1997.6, -4496.1]]],
    palms: [[2031.4, -4471.6, 8.5]],
    folk: [[2033.6, -4472.4, 0.8], [2010, -4493.4, 2.2]],
  },
  {
    key: 'thunderbird',
    ids: ['way/364845195'],
    name: 'Thunderbird Hotel',
    hint: 'the lounge, retro on purpose',
    at: { x: 2170, z: -4538 },
    skins: [
      { wall: ['#eceae4', '#49443e'], wash: 'rgba(120,220,230,0.28)', door: ['#e0762a', '#4c2508'], frame: '#4a5a60' },
      { wall: ['#f3d324', '#5a4a0c'], wash: 'rgba(255,220,110,0.40)', door: ['#e0762a', '#4c2508'], frame: '#3a3c40' },
      { wall: ['#8cc4d4', '#26434c'], wash: 'rgba(120,220,240,0.34)', door: ['#e0762a', '#4c2508'], frame: '#f0f0ec' },
    ],
    blocks: [
      { ring: [[2107.2, -4541.5], [2168, -4541.6], [2168, -4550.2], [2113.4, -4550.1]], sides: '.xw.', floors: [0, 2.9], eaves: 5.8, skin: 0 },
      { ring: rect(2168, 2252.2, -4550.3, -4541.7), sides: 'g.wx', floors: [0, 2.9], eaves: 5.8, skin: 0, stairs: [[0, 34]] },
      { ring: [[2101.6, -4536.2], [2104.2, -4526.9], [2126, -4526.9], [2126, -4541.5], [2107.2, -4541.5]], sides: 'o..x.', floors: [0], eaves: 4.3, skin: 1, over: 0.15 },
      { ring: rect(2145, 2164.1, -4541.6, -4526.9), sides: 'www.', floors: [0], eaves: 4.4, skin: 2 },
    ],
    slab: 0x3f9fae, post: 0xf0eee8, rail: 'bars', iron: '#3f9fae', roof: 0xc9c5bc,
    door: [2102.9, -4531.55, -1.843],
    sign: [2104.4, -4538.9, -2.33],
    cars: [[2172.5, -4538.4, 2.95, 0, 9, 0], [2215, -4538.4, 2.95, 0, 11, 0]],
    palms: [[2131.4, -4531.6, 9], [2139.8, -4530.4, 8]],
    shrubs: [[2130, -4537, 0.9], [2134, -4538.4, 0.8], [2138.4, -4537.4, 0.9]],
    lawns: [[[2126.3, -4541.2], [2144.7, -4541.2], [2144.7, -4527.4], [2126.3, -4527.4]]],
    folk: [[2100.6, -4533.4, -1.2], [2135.4, -4533.8, 0.5], [2136.4, -4533, -2.4]],
  },
  {
    key: 'super-8',
    ids: ['way/364845194'],
    name: 'Super 8',
    hint: 'waffles till ten',
    at: { x: 2193, z: -4568 },
    skins: [{ wall: ['#eeebe7', '#4c4744'], wash: 'rgba(255,220,170,0.30)', door: ['#5a6468', '#1c2022'], frame: '#8b979b' }],
    blocks: [{ ring: rect(2135.2, 2251, -4577.8, -4558.6), sides: 'bwb.', floors: [0, 3, 6], eaves: 9, skin: 0 }],
    slab: 0xe4e0da, post: 0xe4e0da, rail: 'bars', iron: '#8b979b', roof: 0xd4d0c8,
    door: [2135.2, -4575, -Math.PI / 2],
    sign: [2133.3, -4568.7, -Math.PI / 2],
    lawns: [[[2127.4, -4566.2], [2135.1, -4566.2], [2135.1, -4559.4], [2127.4, -4559.4]]],
    palms: [[2131.8, -4573, 10], [2134.2, -4564.8, 6.5], [2132.4, -4561.2, 6]],
    folk: [[2133.2, -4573.4, -1.4], [2129.8, -4561.4, 1.9]],
  },
  {
    key: 'desert-star',
    ids: ['way/364845200', 'way/1504610219'],
    name: 'Desert Star Motel',
    hint: 'free local calls',
    at: { x: 2084, z: -4598 },
    skins: [{ wall: ['#ead0b0', '#4c3d2e'], wash: 'rgba(255,170,130,0.32)', door: ['#b45a38', '#3e1b0e'], frame: '#f2e8d8' }],
    blocks: [
      { ring: [[2100.31, -4589.2], [2114.8, -4619.68], [2067.66, -4621.05], [2049.38, -4583.78], [2061.02, -4585.16], [2074.6, -4611.66], [2102.6, -4611.67], [2095.44, -4597.78]], sides: 'ww..ggg.', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.55, stairs: [[5, 4]] },
      { ring: [[2073.68, -4577.9], [2088.87, -4569.82], [2096.32, -4584.52], [2077.1, -4584.06]], sides: '.w..', floors: [0], eaves: 3.4, skin: 0, over: 0.7 },
    ],
    slab: 0xb4623e, post: 0xf0e2cc, rail: 'crossed', iron: '#e8dcc8', roof: 0xc4b8a4,
    more: [[2098.6, -4590.8, DOWN_THE_ROAD, 'desert-star-way-in']],
    boards: [{ on: [1, 1, 8.2, 3.42], w: 6.4, h: 0.5, lines: ['1210 SO LAS VEGAS BLVD'], back: '#ead0b0', ink: '#2a2420' }],
    door: [2092.6, -4577.2, 1.102],
    sign: [2101.7, -4585.6, DOWN_THE_ROAD],
    cars: [[2087, -4608.8, 2.95, 0, 5, 0]], // (clear of the stair)
    yards: [[[2063, -4588.5], [2095.2, -4588.5], [2102.4, -4611.6], [2074.7, -4611.6]]],
    palms: [[2098.4, -4581.4, 5]],
    shrubs: [[2098.9, -4583.4, 0.8], [2096.9, -4579.2, 0.8], [2094.8, -4571.9, 0.7]],
    folk: [[2095, -4576.2, 1.6], [2080, -4606, 2.9]],
  },
  {
    key: 'sin-city',
    ids: ['way/295292594'],
    name: 'Sin City Hostel',
    hint: 'a bunk, a pub crawl at nine',
    at: { x: 2102, z: -4633 },
    skins: [{ wall: ['#edebe6', '#4a4643'], wash: 'rgba(255,210,150,0.30)', brick: true, door: ['#b02a24', '#3c0e0c'], frame: '#a8302a' }],
    blocks: [{ ring: [[2079.1, -4629.03], [2122.79, -4628.44], [2124.36, -4631.32], [2122.06, -4637.57], [2079.35, -4637.56]], sides: 'w.ww.', floors: [0, 2.9], eaves: 5.8, skin: 0, over: 0.5, hip: [3.7, 1.7] }],
    slab: 0xe8e4dc, post: 0xe8e4dc, rail: 'bars', iron: '#3a3a3e', roof: 0x7b4030,
    boards: [{ on: [0, 2, 4.9, 2.95], w: 2.6, h: 0.8, lines: ['SIN CITY HOSTEL'], back: '#c4242a', ink: '#ffffff' }],
    door: [2123.21, -4634.45, 1.921],
    sign: [2125.6, -4640.2, DOWN_THE_ROAD],
    folk: [[2126, -4633.2, 1.2], [2125.7, -4635.6, 2.4], [2125.2, -4636.9, 0.8]],
  },
  {
    key: 'bungalows',
    ids: ['way/234895887'],
    name: 'Bungalows Hostel',
    hint: 'a hammock, a grill, somebody’s guitar',
    at: { x: 2038, z: -4558 },
    skins: [{ wall: ['#eeebe4', '#4b4742'], wash: 'rgba(255,200,130,0.30)', brick: true, door: ['#e07a30', '#4a240a'], frame: '#4f6a54' }],
    blocks: [
      { ring: [[1998.74, -4547.46], [2048.27, -4548.06], [2062.5, -4544.1], [2065.4, -4554.2], [2051.49, -4557.83], [2005.86, -4556.38], [1998.3, -4556.2]], sides: 'wwxddx.', floors: [0], eaves: 2.9, skin: 0, over: 0.75 },
      { ring: rect(1997.9, 2005.8, -4565.2, -4556.3), sides: 'x.x.', floors: [0], eaves: 2.9, skin: 0, over: 0.2 },
      { ring: [[2003.6, -4565.25], [2054.14, -4566.48], [2067.02, -4563.52], [2068.78, -4571.4], [2057.94, -4574.62], [2003.72, -4574.02]], sides: 'dd....', floors: [0], eaves: 2.9, skin: 0, over: 0.75 },
      { ring: [[2062.5, -4544.1], [2073.57, -4541.04], [2077.85, -4550.05], [2065.4, -4554.2]], sides: 'ooox', floors: [0], eaves: 3.1, skin: 0, over: 1.2 },
    ],
    slab: 0x86a07c, post: 0xeeebe4, rail: 'bars', iron: '#4f6a54', roof: 0x8fa586,
    boards: [
      { on: [3, 0, 6.2, 0.55], w: 9.4, h: 1.05, paint: 'cactus' },
      { on: [3, 1, 7.6, 2.15], w: 1.5, h: 0.6, lines: ['1236'], back: '#1c1c20', ink: '#ffffff' },
    ],
    door: [2075.15, -4544.37, 1.127],
    sign: [2080.4, -4549.6, DOWN_THE_ROAD],
    lawns: [[[2007, -4564.4], [2052, -4565.4], [2056.6, -4564], [2055.2, -4557.8], [2051.6, -4558.8], [2007, -4557.4]]],
    palms: [[2014, -4561.2, 7], [2043.4, -4561.4, 8.5]],
    shrubs: [[2008.6, -4560.6, 0.9], [2027, -4561.2, 0.8], [2050.6, -4561.6, 0.9]],
    folk: [[2030.6, -4561.4, 0.4], [2031.6, -4560.4, -2.4], [2032.2, -4561.8, -1.4], [2077.4, -4543.6, 1.4]],
  },
  {
    key: 'on-the-boulevard',
    ids: ['way/234895890'],
    name: 'On The Vegas Boulevard Hotel',
    hint: 'a pool chair, a key on a stick',
    at: { x: 2112, z: -4714 },
    skins: [
      { wall: ['#d9c3a0', '#46392a'], wash: 'rgba(255,190,120,0.32)', door: ['#a8482a', '#3a160a'], frame: '#f0e8d8' },
      { wall: ['#a58c74', '#3a3028'], wash: 'rgba(255,200,140,0.20)', brick: true, door: ['#2a2a2e', '#101014'], frame: '#2a2a2e' },
    ],
    blocks: [
      {
        ring: [[2143.6, -4700.35], [2102.16, -4699.22], [2094.54, -4685.79], [2059.96, -4686.07], [2092.18, -4744.73], [2125.59, -4745.03], [2112.7, -4714.39], [2157.6, -4713.6], [2157.6, -4722.57], [2124.43, -4722.56], [2135.89, -4753.35], [2087.49, -4754.06], [2047.07, -4676.14], [2098.06, -4675.87], [2107.14, -4691.34], [2143.2, -4691.35]],
        sides: 'gggggggxwwwwwwwx', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.6, stairs: [[3, 24], [6, 22]],
      },
      { ring: [[2143.2, -4691.35], [2154.61, -4691.35], [2156.66, -4700.68], [2143.6, -4700.35]], sides: 'kkkx', floors: [0, 2.8], eaves: 6.7, skin: 1 },
      { ring: [[2157.6, -4713.6], [2160.47, -4713.52], [2160.18, -4710.6], [2165.75, -4708.56], [2171.6, -4722.57], [2157.6, -4722.57]], sides: '...kkx', floors: [0, 2.8], eaves: 6.7, skin: 1 },
    ],
    slab: 0xe6dfd2, post: 0x8a5a3a, rail: 'boards', iron: '#8a5434', roof: 0xc8bfae,
    door: [2162.96, -4709.58, -0.351],
    sign: [2164.4, -4707, DOWN_THE_ROAD],
    cars: [[2066.8, -4690.6, 1.36, -2.62, 7, -2.073], [2080.8, -4717, 1.36, -2.62, 8, -2.073]],
    palms: [[2103.2, -4724.4, 11], [2106.4, -4731.4, 12.5], [2101.9, -4710.6, 10]],
    shrubs: [[2158.9, -4697.4, 0.7], [2168.9, -4712.4, 0.7], [2170.6, -4716.4, 0.7]],
    folk: [[2161.4, -4707.9, -0.2], [2101.6, -4720.4, 1.2], [2150, -4711.6, 0.4]],
  },
  {
    key: 'star',
    ids: ['way/364846580'],
    name: 'Star Motel',
    hint: 'since 1947, the same name all along',
    at: { x: 1890, z: -4336 },
    skins: [{ wall: ['#e9e7df', '#46433e'], wash: 'rgba(120,200,255,0.30)', brick: true, door: ['#dcd8cc', '#3c3a34'], frame: '#f6f4ee' }],
    blocks: [{ ring: [[1870.27, -4333.59], [1902.28, -4331.38], [1907.6, -4332.4], [1908.3, -4341.4], [1903.41, -4339.89], [1870.86, -4342.13]], sides: 'd.w...', floors: [0], eaves: 2.9, skin: 0, over: 0.95 }],
    slab: 0x8c3a38, post: 0xe9e7df, rail: 'bars', iron: '#8c3a38', roof: 0xc6c0b4,
    door: [1904.94, -4331.89, 0.189],
    sign: [1905.6, -4327.6, 0],
    shrubs: [[1886.4, -4331.4, 0.5], [1898, -4330.6, 0.5]],
    folk: [[1903, -4329.8, 0.5], [1880.4, -4331.6, 0.2]],
  },
  {
    key: 'travelers',
    ids: ['way/364846574'],
    name: 'Travelers Bed & Breakfast Hostel',
    hint: 'breakfast is a banana',
    at: { x: 1890, z: -4243 },
    skins: [{ wall: ['#dfe3e4', '#414748'], wash: 'rgba(150,200,255,0.28)', door: ['#2f6a94', '#0e2432'], frame: '#f2f2ee' }],
    blocks: [{ ring: [[1875.6, -4247.77], [1889.24, -4247.2], [1888.42, -4227.86], [1901.24, -4227.32], [1902.47, -4256.59], [1876.02, -4257.69]], sides: 'gg.w..', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.5 }],
    slab: 0x3b6f96, post: 0xf0f0ea, rail: 'bars', iron: '#3b6f96', roof: 0xc4c2ba,
    boards: [{ on: [0, 3, 6.4, 2.95], w: 6.8, h: 0.8, lines: ['TRAVELERS BED & BREAKFAST'], back: '#2f6a94', ink: '#ffffff' }],
    door: [1901.74, -4239.2, 1.613],
    sign: [1904.4, -4246.4, DOWN_THE_ROAD],
    cars: [[1878.2, -4238.6, 2.95, 0, 3, 0]],
    yards: [[[1875.4, -4247.6], [1889, -4247], [1888.2, -4228.6], [1875, -4229]]],
    folk: [[1903.8, -4238, 1.4], [1903.6, -4240.4, 2]],
  },
  {
    key: 'tod',
    ids: ['way/364846570'],
    name: 'Tod Motor Motel',
    hint: 'the sign alone is worth the night',
    at: { x: 1879, z: -4213 },
    skins: [{ wall: ['#f0e6c6', '#4a4330'], wash: 'rgba(255,150,200,0.32)', door: ['#3f9270', '#122c20'], frame: '#f6f2e2' }],
    blocks: [{ ring: [[1857.57, -4197.91], [1865.72, -4197.53], [1866.85, -4221.46], [1895.7, -4220.1], [1895.15, -4208.64], [1899.6, -4208.44], [1900.6, -4225.86], [1859, -4227.85]], sides: '.gg.....', floors: [0, 2.8], eaves: 5.6, skin: 0, over: 0.45 }],
    slab: 0x3f9270, post: 0xf6f2e2, rail: 'crossed', iron: '#f0ece0', roof: 0xc2bba8,
    boards: [{ on: [0, 5, 6, 0.25], w: 5.2, h: 5, paint: 'hibiscus' }, { on: [0, 5, 13, 3.9], w: 5.4, h: 1, lines: ['TOD MOTEL'], back: '#f0e6c6', ink: '#3f9270' }],
    door: [1895.42, -4214.4, -1.523],
    sign: [1890.6, -4199.3, DOWN_THE_ROAD],
    cars: [[1870.6, -4217.4, 2.95, 0, 6, 0]],
    yards: [[[1866, -4198], [1889, -4198], [1895, -4209], [1895.5, -4220], [1867, -4221.4]]],
    palms: [[1873, -4200.6, 9]],
    folk: [[1893.4, -4213.2, -1.2], [1892.8, -4215.6, -1.9]],
  },
  {
    key: 'oasis',
    ids: ['way/364845142'],
    name: 'Oasis Motel',
    hint: 'a key, a pack, no questions',
    at: { x: 1806, z: -3892 },
    skins: [
      { wall: ['#e9e4d8', '#48433a'], wash: 'rgba(120,230,220,0.28)', door: ['#4a5a78', '#161c28'], frame: '#4a5a78' },
      { wall: ['#d98a22', '#4f300a'], wash: 'rgba(255,190,90,0.40)', door: ['#f0ece2', '#4a463c'], frame: '#7a4a10' },
    ],
    blocks: [
      { ring: [[1764.38, -3894.92], [1781.5, -3886], [1789.07, -3900.61], [1778.37, -3906.28], [1774.81, -3906.94], [1771.21, -3900.06], [1767.96, -3901.76]], sides: '.x..s.s', floors: [0, 3.5], eaves: 6.6, skin: 1, over: 0.2 },
      { ring: [[1781.5, -3886], [1846.78, -3852.09], [1860.5, -3878.6], [1856.9, -3880.4], [1846.99, -3860.55], [1785.2, -3893.3]], sides: '...ddx', floors: [0], eaves: 2.9, skin: 0, over: 0.7 },
      { ring: [[1776.14, -3915.03], [1828.21, -3887.45], [1832.27, -3895.04], [1780.15, -3922.64]], sides: 'd..w', floors: [0], eaves: 2.9, skin: 0, over: 0.7 },
    ],
    slab: 0x5a5e66, post: 0xf0ece2, rail: 'bars', iron: '#5a5e66', roof: 0xc6c0b2,
    door: [1778.6, -3919.7, -2.056],
    sign: [1777.6, -3915.6, DOWN_THE_ROAD],
    boards: [
      { on: [0, 4, 3.9, 2.72], w: 7.2, h: 0.62, lines: ['SWEETHEARTS CHAPEL • TUX • GOWN'], back: '#f4f1ea', ink: '#b8283c' },
      { on: [0, 6, 3.9, 2.72], w: 6.6, h: 0.62, lines: ['RENT A SCOOTER • 1735'], back: '#f4f1ea', ink: '#3a3a44' },
      { on: [2, 3, 7.6, 2.3], w: 4.4, h: 0.5, lines: ['SMOKE SHOP'], back: '#f5d32a', ink: '#c0221c' },
    ],
    palms: [[1812.1, -3887.6, 9], [1826.4, -3879.4, 10.5], [1840.4, -3871.6, 9.5], [1846.2, -3884, 11]],
    folk: [[1774.8, -3916.4, -2], [1766.2, -3900, -2.2]],
  },
  {
    key: 'gateway',
    ids: ['way/364845184'],
    name: 'Gateway Motel',
    hint: 'the oldest motel in town',
    at: { x: 2249, z: -4911 },
    skins: [{ wall: ['#e8dcb8', '#484030'], wash: 'rgba(130,190,255,0.28)', door: ['#e6e2d6', '#403d36'], frame: '#6a4a34' }],
    blocks: [{ ring: [[2232.35, -4925.84], [2227.93, -4917.62], [2261.28, -4899.87], [2268.15, -4912.67], [2260.37, -4916.81], [2257.4, -4911.28], [2236.89, -4922.19], [2237.6, -4923.1]], sides: '.wwd.d..', floors: [0], eaves: 3, skin: 0, over: 0.6 }],
    slab: 0x6e4a36, post: 0xe8dcb8, rail: 'bars', iron: '#6e4a36', roof: 0xb8a68c,
    boards: [{ on: [0, 2, 4, 1.7], w: 2.6, h: 0.95, lines: ['GATEWAY', 'MOTEL'], back: '#e8dcb8', ink: '#4a3a2c' }],
    door: [2265.2, -4907.17, 1.078],
    sign: [2261.2, -4895.9, DOWN_THE_ROAD],
    shrubs: [[2259.4, -4897.4, 0.7], [2263, -4897.9, 0.6]],
    folk: [[2267.8, -4906.4, 1.3]],
  },
];

export const districtId = (m: { readonly key: string }): string => `motel-${m.key}`;
