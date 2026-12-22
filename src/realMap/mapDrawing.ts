// The drawing behind the radar and the phone's Map in `?map=real`: public/realmap.json (scripts/real-map-draw.mjs) painted in the world frame.
// Erasable TypeScript only (Node imports this file as it is).

export interface RealMapData {
  /** The ground the map shows: [minX, minZ, maxX, maxZ], world metres. */
  box: number[];
  /** [width in metres, x0, z0, x1, z1, ...] */
  roads: [number, number[]][];
  /** Closed rings, [x0, z0, x1, z1, ...] */
  water: number[][];
  green: number[][];
  lots: number[][];
  buildings: number[][];
}

/** What a map view needs from the drawing: how far it reaches, its names, and a painter that works in world metres. */
export interface MapBase {
  readonly bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Most important first: a map that has no room for all of them draws the first ones. */
  readonly labels: ReadonlyArray<{ x: number; z: number; label: string }>;
  /** Paint the ground, roads and buildings. The context's transform is already world metres; `k` is canvas pixels per metre. */
  paint(g: CanvasRenderingContext2D, k: number): void;
}

const NAMES: [string, number, number][] = [
  ['Welcome Sign', -8, 3644],
  ['Bellagio', -350, 290],
  ['Caesars Palace', -318, -121],
  ['Sphere', 956, -704],
  ['Mandalay Bay', -256, 2503],
  ['Wynn', 635, -1304],
  ['Town Square', -300, 5300],
  ['MGM Grand', 255, 1352],
  ['Venetian', 362, -837],
  ['Resorts World', 510, -2189],
  ['The Strat', 1545, -3596],
  ['Allegiant Stadium', -959, 2681],
  ['Luxor', -425, 2164],
  ['Excalibur', -310, 1774],
  ['New York-New York', -229, 1414],
  ['Park MGM', -350, 1105],
  ['Aria', -383, 800],
  ['BLVD', 48, 980],
  ['Cosmopolitan', -245, 544],
  ['Planet Hollywood', 268, 536],
  ['Paris', 239, 301],
  ['Flamingo', 131, -136],
  ['The LINQ', 138, -383],
  ["Harrah's", 182, -508],
  ['Guitar Hotel', -28, -693],
  ['Treasure Island', 54, -1086],
  ['Fashion Show', 98, -1369],
  ['Encore', 716, -1615],
  ['Sahara', 1363, -3019],
  ['Circus Circus', 890, -2444],
  ['Fontainebleau', 1046, -2489],
];

/** Draw order and colour of the filled layers. */
const FILLS: [Exclude<keyof RealMapData, 'box' | 'roads'>, string][] = [
  ['lots', '#2b2721'],
  ['green', '#27351f'],
  ['water', '#2d5f7d'],
  ['buildings', '#7d705c'],
];

/** Roads this wide or wider are the ones to steer by. */
const MAIN_M = 11;

export function mapBase(data: RealMapData): MapBase {
  const trace = (path: Path2D, pts: number[], from = 0): void => {
    path.moveTo(pts[from], pts[from + 1]);
    for (let i = from + 2; i < pts.length; i += 2) path.lineTo(pts[i], pts[i + 1]);
  };
  const fills = FILLS.map(([layer, color]) => {
    const path = new Path2D();
    for (const ring of data[layer]) {
      trace(path, ring);
      path.closePath();
    }
    return { path, color };
  });
  const roads = new Map<number, Path2D>();
  const [minX, minZ, maxX, maxZ] = data.box; // (a road that leaves the box is drawn on, but the map does not zoom out to follow it)
  for (const [width, pts] of data.roads) {
    let path = roads.get(width);
    if (!path) roads.set(width, (path = new Path2D()));
    trace(path, pts);
  }
  return {
    bounds: { minX, maxX, minZ, maxZ },
    labels: NAMES.map(([label, x, z]) => ({ x, z, label })),
    paint(g, k) {
      for (const { path, color } of fills) {
        g.fillStyle = color;
        g.fill(path);
      }
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const [width, path] of roads) {
        g.strokeStyle = width >= MAIN_M ? '#b9ad94' : '#6a6255'; // the Boulevard and the other big roads stand out of the side streets
        g.lineWidth = Math.max(width, 1.2 / k); // never thinner than a hairline, however far out
        g.stroke(path);
      }
    },
  };
}

let asked: Promise<RealMapData> | null = null;

/** The drawing's data, downloaded once for the radar and for the city's lights (cityLights.ts). */
export function loadRealMap(): Promise<RealMapData> {
  asked ??= fetch('/realmap.json').then((res) => {
    if (!res.ok) throw new Error(`realmap.json: ${res.status}`);
    return res.json() as Promise<RealMapData>;
  });
  return asked;
}

export async function loadMapBase(): Promise<MapBase> {
  return mapBase(await loadRealMap());
}
