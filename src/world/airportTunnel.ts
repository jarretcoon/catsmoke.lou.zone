// The Airport Connector's two bores under the runways (`?map=real`): where they run, what Lou and the cars stand on in them, what is solid,
// and where the ground over the four open ramps has to be cut away. The road and its traffic come from the map (districts/airportPlan.ts,
// flatRoads, lays the connector's ways at `sunkDepth`); the walls and the ceiling are drawn by districts/airportTunnelShell.ts.
import * as THREE from 'three';
import { SHOULDER_M, SUNK_Z, sunkDepth } from './tunnelLevels.ts';

type Pt = readonly [number, number];

/** Under side of the roof over the bores: 4.8 m over the road. */
export const CEILING_Y = -0.4;
/** Top of the low wall round an open ramp. */
export const PARAPET_Y = 0.9;
/** A wall's collider is this thick (thinner than 0.9 the camera looks through it). */
export const WALL_M = 1;

/** The middle of each carriageway, north to south: the map's own points (ways 1396700935 to 1001776087 northbound, 1392473334 to 1007381971 southbound). */
const NORTHBOUND: readonly Pt[] = [[2651.63, 3813.02], [2654.39, 3849.15], [2656, 3876.69], [2657.35, 3896.54], [2657.85, 3915.61], [2657.74, 3923.85], [2657.86, 3935.24], [2656.55, 3961.09], [2651.67, 4041.76], [2640.6, 4090.25], [2552.87, 4381.55], [2418.68, 4777.71], [2401.47, 4825.85], [2381.86, 4884.23], [2371.98, 4914.92]];
const SOUTHBOUND: readonly Pt[] = [[2625.51, 3843.06], [2628.45, 3887.71], [2629.4, 3904.16], [2630.07, 3925.48], [2630.88, 3944.8], [2630.32, 3959.67], [2626.89, 4027.12], [2620.33, 4059.3], [2598.01, 4143.63], [2525.34, 4374.8], [2393.43, 4769.38], [2372.18, 4826.93], [2358.84, 4866.75], [2345.28, 4907.71]];

export interface Bore {
  line: readonly Pt[];
  /** From the middle to the wall: half the lanes and a shoulder. Northbound opens to a fourth lane at the north mouth. */
  half(z: number): number;
}
const lanes = (n: number): number => (n * 3.66) / 2 + SHOULDER_M;
/** Down to here the northbound bore is four lanes wide: room for whoever is moving over into the fourth before it begins. */
export const WIDE_Z = SUNK_Z[1] + 14;
export const BORES: readonly Bore[] = [
  { line: NORTHBOUND, half: (z) => lanes(z < WIDE_Z ? 4 : 3) },
  { line: SOUTHBOUND, half: () => lanes(3) },
];

/** Where a bore's middle is at z, and how many metres it moves east for one metre south. */
export function middle(bore: Bore, z: number): { x: number; slope: number } {
  const l = bore.line;
  let i = 0;
  while (i < l.length - 2 && z > l[i + 1][1]) i++;
  const [ax, az] = l[i];
  const [bx, bz] = l[i + 1];
  const slope = (bx - ax) / (bz - az);
  return { x: ax + slope * (z - az), slope };
}

/** From the middle to the wall, measured straight east (the bores run a little aslant). */
export function reach(bore: Bore, z: number): number {
  return bore.half(z) * Math.hypot(1, middle(bore, z).slope);
}

/**
 * How high the road is `off` metres east of a bore's middle at z. The road's rows lie square to it and it runs a little aslant, so straight
 * east of the middle it is a little further up or down the ramp than at the middle.
 */
export function roadY(bore: Bore, off: number, z: number): number {
  const { slope } = middle(bore, z);
  return -sunkDepth(z + (slope * off) / (1 + slope * slope));
}

/** How far past the ends of the sunk stretch the slant carries the road's low side. */
export const SKEW_M = 2.5;

/** The bore whose walls (and `margin` metres past them) x, z is between, along the sunk stretch; null anywhere else in the world. */
export function boreAt(x: number, z: number, margin = 0.9): Bore | null {
  if (z <= SUNK_Z[0] - SKEW_M || z >= SUNK_Z[3] + SKEW_M || x < 2340 || x > 2675) return null;
  for (const b of BORES) if (Math.abs(x - middle(b, z).x) <= reach(b, z) + margin) return b;
  return null;
}

/** The floor at x, z: the road's in a bore, the ground's everywhere else. */
export function tunnelGround(x: number, z: number): number {
  const bore = boreAt(x, z);
  return bore ? roadY(bore, x - middle(bore, z).x, z) : 0;
}

/**
 * Whether what is under the roof is to be drawn for a camera at x, y, z: in a bore or down a ramp, or out in front of a mouth. From anywhere
 * else it stays out of the picture, for the ground (pushed back in depth, streets.ts) would let its ceiling and lamps through from far off.
 */
export function seesInside(x: number, y: number, z: number): boolean {
  if (y < 0 && boreAt(x, z, 4)) return true;
  const [, north, south] = SUNK_Z;
  return y < 9 && x > 2340 && x < 2700 && ((z > north - 250 && z <= north + 4) || (z >= south - 4 && z < south + 250));
}

/** How many of the tunnel's districts are built: only then has it walls and a roof, and is its floor something to stand on. */
export const tunnel = { open: 0 };

/** The road's floor for whoever is at x, z in or right beside an open bore; undefined everywhere else, where nothing changes. */
export function tunnelFloor(x: number, z: number): ((x: number, z: number) => number) | undefined {
  return tunnel.open > 0 && boreAt(x, z, 4) ? tunnelGround : undefined;
}

/**
 * How high the camera is while it looks at `look` and wants to be `wantY` high at z: nowhere under the ground, unless what it looks at is down
 * in a bore; then down to just over the road there, and under the ceiling once that is deep.
 */
export function cameraY(wantY: number, look: { x: number; y: number; z: number }, z: number): number {
  if (look.y >= 0 || !tunnel.open || !boreAt(look.x, look.z, 4)) return Math.max(0.4, wantY);
  const low = 0.4 - sunkDepth(z);
  return Math.max(low, look.y < -1.5 ? Math.min(wantY, CEILING_Y - 0.35) : wantY);
}

export interface Solid {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  topY: number;
  isWall: boolean;
}

/** The z's between a and b to build from: the ends, the bore's bends, where the depth changes, and no further apart than `step` allows. */
export function stations(bore: Bore, a: number, b: number, step: (slope: number) => number): number[] {
  // (each side of a slanted road changes grade a little to one side of the middle's z)
  const grades = SUNK_Z.flatMap((z) => {
    const { slope } = middle(bore, z);
    const skew = (Math.abs(slope) * reach(bore, z)) / (1 + slope * slope);
    return [z - skew, z, z + skew];
  });
  const marks = [a, b, ...bore.line.map((p) => p[1]), ...grades, WIDE_Z].filter((z) => z >= a && z <= b).sort((p, q) => p - q);
  const out = [a];
  for (const z of marks) {
    const from = out[out.length - 1];
    if (z - from < 0.05) continue;
    const n = Math.ceil((z - from) / step(middle(bore, (from + z) / 2).slope));
    for (let i = 1; i <= n; i++) out.push(from + ((z - from) * i) / n);
  }
  out[out.length - 1] = b;
  return out;
}

/** Where the low walls of the ramps begin and end: where the road is a step or more down. */
export const WALL_Z = [SUNK_Z[0] + 5, SUNK_Z[3] - 3.5] as const;

/** Everything solid in and over the bores, world metres. */
export function tunnelSolids(): Solid[] {
  const out: Solid[] = [];
  const add = (minX: number, maxX: number, minZ: number, maxZ: number, minY: number, topY: number, isWall = true): void => {
    out.push({ minX, maxX, minZ, maxZ, minY, topY, isWall });
  };
  const [, north, south] = SUNK_Z;
  const deep = -sunkDepth(north) - 1;
  for (const bore of BORES) {
    // the walls, in steps short enough that a box stays within 0.35 m of the slanted wall it stands for
    const zs = stations(bore, WALL_Z[0], WALL_Z[1], (slope) => Math.max(1, Math.min(8, 0.35 / (Math.abs(slope) || 1e-3))));
    for (let i = 0; i + 1 < zs.length; i++) {
      const [z0, z1] = [zs[i], zs[i + 1]];
      const [a, b] = [z0 + 0.01, z1 - 0.01];
      const covered = z0 >= north - 0.01 && z1 <= south + 0.01;
      const low = -Math.max(sunkDepth(z0), sunkDepth(z1)) - 1;
      for (const side of [-1, 1]) {
        const [p, q] = [middle(bore, a).x + side * reach(bore, a), middle(bore, b).x + side * reach(bore, b)];
        const face = side > 0 ? Math.max(p, q) : Math.min(p, q);
        add(side > 0 ? face : face - WALL_M, side > 0 ? face + WALL_M : face, z0, z1, low, covered ? CEILING_Y : PARAPET_Y);
      }
    }
    // the wall over each mouth
    for (const z of [north, south]) {
      const x = middle(bore, z).x;
      const r = reach(bore, z - 0.01) + WALL_M;
      add(x - r, x + r, z - 0.45, z + 0.45, CEILING_Y, 1.4);
    }
    // the roof: ground to whoever is up on it
    const roof = stations(bore, north, south, () => 8);
    for (let i = 0; i + 1 < roof.length; i++) {
      const [z0, z1] = [roof[i], roof[i + 1]];
      const [p, q] = [middle(bore, z0).x, middle(bore, z1).x];
      const r = reach(bore, (z0 + z1) / 2) + 1.3;
      add(Math.min(p, q) - r, Math.max(p, q) + r, z0, z1, CEILING_Y, 0, false);
    }
  }
  // where the northbound bore narrows to three lanes, the wall across the step
  const nb = BORES[0];
  const x = middle(nb, WIDE_Z).x;
  const [inner, outer] = [reach(nb, WIDE_Z + 0.01), reach(nb, WIDE_Z - 0.01) + WALL_M];
  for (const side of [-1, 1]) add(Math.min(x + side * inner, x + side * outer), Math.max(x + side * inner, x + side * outer), WIDE_Z, WIDE_Z + 1, deep, CEILING_Y);
  return out;
}

/** The four open ramps, as strips of ground to leave out: [z, west edge, east edge] down each. */
export const HOLES: readonly (readonly (readonly [number, number, number])[])[] = BORES.flatMap((bore) =>
  [[SUNK_Z[0] - SKEW_M, SUNK_Z[1]], [SUNK_Z[2], SUNK_Z[3] + SKEW_M]].map(([a, b]) =>
    stations(bore, a, b, () => 60).map((z) => {
      const at = Math.min(b - 0.01, Math.max(a + 0.01, z));
      const [x, r] = [middle(bore, at).x, reach(bore, at) + 0.3];
      return [z, x - r, x + r] as const;
    }),
  ),
);

/** A hole's edges at z, or null when it does not reach there. */
function edges(hole: (typeof HOLES)[number], z: number): [number, number] | null {
  for (let i = 0; i + 1 < hole.length; i++) {
    const [a, b] = [hole[i], hole[i + 1]];
    if (z < a[0] || z > b[0]) continue;
    const t = (z - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  return null;
}

/** The ground of a rectangle without the holes, as trapezoids: [west at za, east at za, west at zb, east at zb, za, zb]. Null when no hole touches it. */
export function around(x0: number, x1: number, z0: number, z1: number): number[][] | null {
  const hit = HOLES.filter((h) => h[0][0] < z1 && h[h.length - 1][0] > z0 && h.some((p) => p[2] > x0 - 20 && p[1] < x1 + 20));
  if (!hit.length) return null;
  const marks = [z0, z1, ...hit.flatMap((h) => h.map((p) => p[0]))].filter((z) => z >= z0 && z <= z1).sort((a, b) => a - b);
  const clamp = (x: number): number => Math.max(x0, Math.min(x1, x));
  const out: number[][] = [];
  for (let i = 0; i + 1 < marks.length; i++) {
    const [za, zb] = [marks[i], marks[i + 1]];
    if (zb - za < 1e-3) continue;
    const mid = (za + zb) / 2;
    const open = hit.filter((h) => edges(h, mid)).map((h) => [edges(h, za)!, edges(h, zb)!] as const).sort((a, b) => a[0][0] - b[0][0]);
    let [wa, wb] = [x0, x0];
    for (const [a, b] of [...open, [[x1, x1], [x1, x1]] as const]) {
      const [ea, eb] = [clamp(a[0]), clamp(b[0])];
      if (ea - wa > 1e-3 || eb - wb > 1e-3) out.push([wa, ea, wb, eb, za, zb]);
      [wa, wb] = [Math.max(wa, clamp(a[1])), Math.max(wb, clamp(b[1]))];
    }
  }
  return out;
}

/** Cuts the holes out of a floor: a PlaneGeometry laid flat (turned -90 degrees about x) with its middle at (cx, cz) world. Cells no hole touches stay as they are. */
export function openFloor(g: THREE.PlaneGeometry, cx: number, cz: number): void {
  const { width, height, widthSegments, heightSegments } = g.parameters;
  const pos = Array.from(g.getAttribute('position').array);
  const uv = Array.from(g.getAttribute('uv').array);
  const normal = Array.from(g.getAttribute('normal').array);
  const index = Array.from(g.index!.array);
  const [cw, ch] = [width / widthSegments, height / heightSegments];
  const kept: number[] = [];
  let cut = false;
  const corner = (x: number, z: number): number => {
    const [lx, ly] = [x - cx, cz - z];
    pos.push(lx, ly, 0);
    uv.push(lx / width + 0.5, ly / height + 0.5);
    normal.push(0, 0, 1);
    return pos.length / 3 - 1;
  };
  for (let cell = 0; cell < widthSegments * heightSegments; cell++) {
    const [i, j] = [cell % widthSegments, Math.floor(cell / widthSegments)];
    const [x0, z0] = [cx - width / 2 + i * cw, cz - height / 2 + j * ch];
    const quads = around(x0, x0 + cw, z0, z0 + ch);
    if (!quads) {
      for (let k = 0; k < 6; k++) kept.push(index[cell * 6 + k]);
      continue;
    }
    cut = true;
    for (const [wa, ea, wb, eb, za, zb] of quads) {
      const [a, b, c, d] = [corner(wb, zb), corner(eb, zb), corner(ea, za), corner(wa, za)];
      kept.push(a, b, c, a, c, d);
    }
  }
  if (!cut) return;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(kept);
  g.computeBoundingSphere();
  g.computeBoundingBox();
}
