// The drawing behind the radar and the phone's Map in `?map=real`: public/realmap.json (scripts/real-map-draw.mjs) painted in the world frame.
// Erasable TypeScript only (Node imports this file as it is).
import { StreetNames } from './streetNames.ts';
import { townAt } from './towns.ts';
import type { ValleyMap } from './valleySheet.ts';

export interface RealMapData {
  /** The ground the whole-Strip view shows: [minX, minZ, maxX, maxZ], world metres. */
  box: number[];
  /** How far the drawing goes, the same way: to the edge of the city. */
  reach: number[];
  /** [width in metres, [x0, z0, x1, z1, ...], which of `streets` it is] */
  roads: [number, number[], number?][];
  /** Closed rings, [x0, z0, x1, z1, ...] */
  water: number[][];
  green: number[][];
  lots: number[][];
  buildings: number[][];
  /** The airfield's taxiways and runways, like the roads. */
  taxi: [number, number[]][];
  runways: [number, number[]][];
  /** The fence round it, a ring. */
  airfield: number[];
  streets: string[];
}

export interface MapName {
  x: number;
  z: number;
  label: string;
  /** Which side of the Boulevard the whole-Strip map writes it on. A resort without one stands off the Boulevard: its name goes to the edge of that map. */
  side?: 'w' | 'e';
}

/** The ground a map shows, world metres. */
export interface MapView {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** What a map view needs from the drawing: how far it reaches, its names, and a painter that works in world metres. */
export interface MapBase {
  readonly bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** How far a map that follows Lou may go: the whole valley. */
  readonly world: MapView;
  /** What the whole-Strip view frames: downtown to Town Square. */
  readonly frame: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Most important first: a map that has no room for all of them draws the first ones. */
  readonly labels: ReadonlyArray<MapName>;
  /** Names of the big streets, each at a point on the street; the ones with a side are for the whole-Strip map too. */
  readonly streets: ReadonlyArray<MapName>;
  /** A round distance for the scale at the map's foot, [metres, in words]. */
  scale(mpp: number): readonly [number, string];
  /** The valley's names, for a map so far out (`k` pixels per metre) that the Strip is a finger wide; null for any other. */
  farNames(k: number): ReadonlyArray<MapName> | null;
  /** What the ground at (x, z) is called where no place there has a name: its street. */
  nameAt(x: number, z: number): string;
  /** Paint the ground, roads and buildings that touch `view` (all of them without one). The context's transform is already world metres; `k` is canvas pixels per metre. */
  paint(g: CanvasRenderingContext2D, k: number, view?: MapView): void;
}

/** Floor plans of insides that are loaded, painted over the drawing in world metres: a district adds its own and takes it away again. */
export const roomPlans = new Set<(g: CanvasRenderingContext2D) => void>();

/** What the drawing has of the valley round the hand-built map: the squares at hand (src/metro/metroMap.ts puts them here and takes them out again). */
export interface ValleySquare extends Pick<RealMapData, 'roads' | 'streets' | 'water' | 'green' | 'lots' | 'buildings'> {
  box: MapView;
}
export const valleySquares = new Map<string, ValleySquare>();
/** The whole valley as a map (valleySheet.ts), fetched the first time a map goes far enough out to show more than the hand-built part. */
export const valley: { map: ValleyMap | null; want(): void } = {
  map: null,
  want() {
    if (this.map || asking) return;
    asking = true;
    void import('./valleySheet.ts').then((m) => m.loadValley()).then((v) => { this.map = v; }, () => setTimeout(() => { asking = false; }, 20000)); // (asked for again in a while)
  },
};
let asking = false;
/** Pixels per metre: further out than the first the valley's picture lies under the streets, and further out than the second there is only the picture, the freeways and the names. */
const UNDER_K = 0.2;
const FAR_K = 0.03;
/** A square's paths and names, made when it is first looked at. */
const drawn = new WeakMap<ValleySquare, { fills: { squares: Squares; color: string }[]; roads: Map<number, Squares>; names: StreetNames }>();
function drawnOf(s: ValleySquare): NonNullable<ReturnType<typeof drawn.get>> {
  let d = drawn.get(s);
  if (!d) drawn.set(s, (d = { ...layersOf(s), names: new StreetNames({ roads: s.roads, streets: s.streets, airfield: [] }) }));
  return d;
}

const NAMES: [string, number, number, ('w' | 'e')?][] = [
  ['Welcome Sign', -8, 3644, 'e'],
  ['Bellagio', -350, 290, 'w'],
  ['Caesars Palace', -318, -121, 'w'],
  ['The Strat', 1488, -3613, 'w'],
  ['Sphere', 956, -704],
  ['Mandalay Bay', -256, 2503, 'w'],
  ['Wynn', 635, -1304, 'e'],
  ['Town Square', -300, 5300, 'w'],
  ['MGM Grand', 255, 1352, 'e'],
  ['Venetian', 362, -837, 'e'],
  ['Resorts World', 510, -2189, 'w'],
  ['Allegiant Stadium', -959, 2681],
  ['Luxor', -425, 2164, 'w'],
  ['Circus Circus', 712, -2520, 'w'],
  ['Sahara', 1446, -3015, 'e'],
  ['Fontainebleau', 1203, -2544, 'e'],
  ['Excalibur', -310, 1774, 'w'],
  ['New York-New York', -229, 1414, 'w'],
  ['Park MGM', -350, 1105, 'w'],
  ['Aria', -383, 800, 'w'],
  ['BLVD', 48, 980, 'e'],
  ['Cosmopolitan', -245, 544, 'w'],
  ['Planet Hollywood', 268, 536, 'e'],
  ['Paris', 239, 301, 'e'],
  ['Horseshoe', 368, 160, 'e'],
  ['Flamingo', 131, -136, 'e'],
  ['The LINQ', 138, -383, 'e'],
  ["Harrah's", 182, -508, 'e'],
  ['Guitar Hotel', -28, -693, 'w'],
  ['Treasure Island', 54, -1086, 'w'],
  ['Fashion Show', 98, -1369, 'w'],
  ['Encore', 716, -1615, 'e'],
  ['Vanderpump', 53, -11, 'e'],
  ['Casino Royale', 88, -622, 'e'],
  ['Palazzo', 346, -1033, 'e'],
  ['T-Mobile Arena', -493, 1350],
  ['Convention Center', 1882, -1731],
  ['Harry Reid Airport', 1900, 3900],
  ['Circa', 2432, -6330, 'w'],
  ['Golden Nugget', 2453, -6121, 'w'],
];

/** Where the Boulevard runs, [z, x] from north to south: it is straight as far as Spring Mountain Road, then bends away to the northeast. */
const BOULEVARD: [number, number][] = [[-6060, 2889], [-4886, 2277], [-4200, 1865], [-3400, 1494], [-3000, 1266], [-2600, 1063], [-2200, 847], [-1800, 641], [-1400, 427], [-1000, 191], [-600, 27], [-200, -21], [4200, -4], [5000, 26], [6200, 34]];

export function boulevardX(z: number): number {
  const next = BOULEVARD.findIndex(([to]) => to >= z);
  const i = next < 0 ? BOULEVARD.length - 1 : Math.max(1, next);
  const [z0, x0] = BOULEVARD[i - 1];
  const [z1, x1] = BOULEVARD[i];
  return x0 + (x1 - x0) * Math.min(1, Math.max(0, (z - z0) / (z1 - z0)));
}

const STREETS: [string, number, number, 'w'?][] = [
  ['Sahara Ave', -500, -3254, 'w'],
  ['Desert Inn Rd', -464, -1673, 'w'],
  ['Spring Mountain Rd', -492, -1251, 'w'],
  ['Flamingo Rd', -477, 6, 'w'],
  ['Harmon Ave', -499, 745, 'w'],
  ['Tropicana Ave', -502, 1582, 'w'],
  ['Russell Rd', -530, 3204, 'w'],
  ['Sunset Rd', -510, 4880, 'w'],
  ['Sahara Ave', 1371, -3183],
  ['Elvis Presley Blvd', 974, -2373],
  ['Convention Center Dr', 1011, -1934],
  ['Desert Inn Rd', 1008, -1637],
  ['Sands Ave', 500, -1080],
  ['Koval Ln', 767, -840],
  ['Flamingo Rd', 500, 32],
  ['Harmon Ave', 500, 757],
  ['Tropicana Ave', 500, 1545],
  ['Reno Ave', 281, 1955],
  ['Mandalay Bay Rd', 342, 2372],
  ['Sunset Rd', 364, 4853],
  ['Charleston Blvd', 1750, -4886],
  ['Fremont St', 2700, -6131],
  ...[-5500, -4600, -3900, -3300, -2750, -2150, -1250, -900, -330, 420, 1230, 1850, 2500, 3400, 4300, 5150].map((z): [string, number, number] => ['Las Vegas Blvd', Math.round(boulevardX(z)), z]),
];

/** Rows of names at least `gap` apart, each as near its own place as that allows: `want` from top to bottom, the answer in the same order. */
export function spread(want: readonly number[], gap: number): number[] {
  // names that would touch become one block, centred on where its names want to be
  const blocks: { n: number; sum: number }[] = [];
  want.forEach((y, i) => {
    let b = { n: 1, sum: y - i * gap };
    for (let last = blocks[blocks.length - 1]; last && last.sum / last.n > b.sum / b.n; last = blocks[blocks.length - 1]) {
      blocks.pop();
      b = { n: b.n + last.n, sum: b.sum + last.sum };
    }
    blocks.push(b);
  });
  return blocks.flatMap((b) => Array<number>(b.n).fill(b.sum / b.n)).map((y, i) => y + i * gap);
}

/** Draw order and colour of the filled layers. */
const FILLS: ['lots' | 'green' | 'water' | 'buildings', string][] = [
  ['lots', '#413a2f'],
  ['green', '#34492b'],
  ['water', '#2d5f7d'],
  ['buildings', '#7d705c'],
];

/** The open ground, laid thin over what is there so the phone map's grid still shows: dark, but not the black of nothing. */
const GROUND = 'rgba(255,236,200,0.12)';

/** Roads this wide or wider are the ones to steer by. */
const MAIN_M = 11;

/** The drawing is kept in squares this wide (m): a map paints those it can see, and the radar sees one or two of the hundreds. */
const SQUARE_M = 500;

/** One layer's lines or rings, a path for each square; a shape goes with the square its middle is in, and that square knows how far its shapes reach. */
export class Squares {
  private readonly all = new Map<string, MapView & { path: Path2D }>();

  add(pts: readonly number[], closed: boolean): void {
    let [minX, maxX, minZ, maxZ] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < pts.length; i += 2) {
      minX = Math.min(minX, pts[i]);
      maxX = Math.max(maxX, pts[i]);
      minZ = Math.min(minZ, pts[i + 1]);
      maxZ = Math.max(maxZ, pts[i + 1]);
    }
    const key = `${Math.floor((minX + maxX) / 2 / SQUARE_M)} ${Math.floor((minZ + maxZ) / 2 / SQUARE_M)}`;
    let s = this.all.get(key);
    if (!s) this.all.set(key, (s = { minX, maxX, minZ, maxZ, path: new Path2D() }));
    s.minX = Math.min(s.minX, minX);
    s.maxX = Math.max(s.maxX, maxX);
    s.minZ = Math.min(s.minZ, minZ);
    s.maxZ = Math.max(s.maxZ, maxZ);
    s.path.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) s.path.lineTo(pts[i], pts[i + 1]);
    if (closed) s.path.closePath();
  }

  /** The paths a map of `view` needs; `past` metres round it count too (a road is wider than its line). */
  *seen(view: MapView | undefined, past = 0): Generator<Path2D> {
    for (const s of this.all.values()) {
      if (view && (s.maxX + past < view.minX || s.minX - past > view.maxX || s.maxZ + past < view.minZ || s.minZ - past > view.maxZ)) continue;
      yield s.path;
    }
  }
}

const TAXI_M = 18;
/** The runways: nearly black, with the dashes down their middle. */
function runways(g: CanvasRenderingContext2D, k: number, all: RealMapData['runways']): void {
  g.save();
  g.lineCap = 'butt';
  for (const [width, [ax, az, bx, bz]] of all) for (const [color, wide, dash] of [['#17140f', Math.max(width, 2 / k), []], ['#d8cfba', Math.max(1.6, 1 / k), [36, 24]]] as const) {
    g.strokeStyle = color;
    g.lineWidth = wide;
    g.setLineDash([...dash]);
    g.beginPath();
    g.moveTo(ax, az);
    g.lineTo(bx, bz);
    g.stroke();
  }
  g.restore();
}

type Layers = { fills: { squares: Squares; color: string }[]; roads: Map<number, Squares> };
function layersOf(data: Pick<RealMapData, 'roads' | 'water' | 'green' | 'lots' | 'buildings'>): Layers {
  const fills = FILLS.map(([layer, color]) => {
    const squares = new Squares();
    for (const ring of data[layer]) squares.add(ring, true);
    return { squares, color };
  });
  const roads = new Map<number, Squares>();
  for (const [width, pts] of data.roads) {
    let squares = roads.get(width);
    if (!squares) roads.set(width, (squares = new Squares()));
    squares.add(pts, false);
  }
  return { fills, roads };
}
function paintFills(g: CanvasRenderingContext2D, { fills }: Layers, view?: MapView): void {
  for (const { squares, color } of fills) {
    g.fillStyle = color;
    for (const path of squares.seen(view)) g.fill(path);
  }
}
function paintRoads(g: CanvasRenderingContext2D, k: number, { roads }: Layers, view?: MapView): void {
  for (const [width, squares] of roads) {
    g.strokeStyle = width >= MAIN_M ? '#b9ad94' : '#6a6255'; // the Boulevard and the other big roads stand out of the side streets
    g.lineWidth = Math.max(width, 1.2 / k); // never thinner than a hairline, however far out
    for (const path of squares.seen(view, width)) g.stroke(path);
  }
}

/** The true-size map's scale: the longest round distance that is no more than 90 pixels long there, [metres, in words]. */
export function scaleBar(mpp: number): [number, string] {
  const FEET = 0.3048, MILE = 1609.344;
  const all: [number, string][] = [...[20, 50, 100, 200, 500, 1000].map((n): [number, string] => [n * FEET, `${n} ft`]), ...[0.5, 1, 2, 5, 10].map((n): [number, string] => [n * MILE, n === 0.5 ? '½ mi' : `${n} mi`])];
  return all.filter(([m]) => m <= mpp * 90).pop() ?? all[0];
}

export function mapBase(data: RealMapData): MapBase {
  const layers = layersOf(data);
  let names: StreetNames | null = null;
  const taxi = new Squares();
  for (const [, pts] of data.taxi) taxi.add(pts, false);
  const [minX, minZ, maxX, maxZ] = data.box;
  const [x0, z0, x1, z1] = data.reach;
  const inside = (x: number, z: number): boolean => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  return {
    bounds: { minX: x0, maxX: x1, minZ: z0, maxZ: z1 },
    world: { minX: -24000, maxX: 24000, minZ: -27000, maxZ: 21000 },
    frame: { minX, maxX, minZ, maxZ },
    labels: NAMES.map(([label, x, z, side]) => ({ x, z, label, side })),
    streets: STREETS.map(([label, x, z, side]) => ({ x, z, label, side })),
    scale: scaleBar,
    farNames: (k) => (k < FAR_K && valley.map ? valley.map.names : null),
    nameAt(x, z) {
      const here = inside(x, z) ? (names ??= new StreetNames(data)).at(x, z) : 'Las Vegas';
      if (here !== 'Las Vegas') return here;
      // (past the hand-built map, and in the corners it leaves blank)
      for (const s of valleySquares.values()) if (x >= s.box.minX && x < s.box.maxX && z >= s.box.minZ && z < s.box.maxZ) {
        const there = drawnOf(s).names.at(x, z);
        return there === 'Las Vegas' ? townAt(x, z) : there;
      }
      return townAt(x, z);
    },
    paint(g, k, view) {
      g.lineCap = 'round';
      g.lineJoin = 'round';
      if (k < UNDER_K) {
        valley.want();
        valley.map?.paint(g, k, k < FAR_K);
        if (valley.map && k < FAR_K) return runways(g, k, data.runways);
      }
      const veil = !(valley.map && k < UNDER_K);
      const round = [...valleySquares.values()].filter(({ box: q }) => !view || (q.maxX > view.minX && q.minX < view.maxX && q.maxZ > view.minZ && q.minZ < view.maxZ));
      g.fillStyle = GROUND;
      if (veil) g.fillRect(x0, z0, x1 - x0, z1 - z0);
      if (round.length) {
        // (the ground is a thin veil: never two of it over each other)
        g.save();
        g.beginPath();
        g.rect(-1e5, -1e5, 2e5, 2e5);
        g.rect(x0, z0, x1 - x0, z1 - z0);
        g.clip('evenodd');
        if (veil) for (const { box: q } of round) g.fillRect(q.minX, q.minZ, q.maxX - q.minX, q.maxZ - q.minZ);
        g.restore();
        for (const s of round) paintFills(g, drawnOf(s), view);
        for (const s of round) paintRoads(g, k, drawnOf(s), view);
      }
      paintFills(g, layers, view);
      g.strokeStyle = '#5b5343';
      g.lineWidth = Math.max(TAXI_M, 1 / k);
      for (const path of taxi.seen(view, TAXI_M)) g.stroke(path);
      runways(g, k, data.runways);
      paintRoads(g, k, layers, view);
      for (const plan of roomPlans) plan(g);
    },
  };
}

export async function loadMapBase(): Promise<MapBase> {
  const res = await fetch('/realmap.json');
  if (!res.ok) throw new Error(`realmap.json: ${res.status}`);
  return mapBase((await res.json()) as RealMapData);
}
