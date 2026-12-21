// The footbridges over the Strip's corners: the four where Tropicana Avenue crosses Las Vegas Boulevard and the one at Park Avenue, at their true place and height. Positions of the walkways, stairs,
// escalators and lifts are OpenStreetMap's (© OpenStreetMap contributors, ODbL; the footbridge ways and lift nodes of 12-04, in the game's frame).
// The bridges stand 17 ft (5.2 m) over the road (Nevada DOT, on the 2017 refurbishment): silver-grey girders with a line of light along their foot at
// night, and tempered-glass panes about head high along the walkways (the rebuilt bridges' photographs).
//
// The stairs are walkable. The escalators and lifts do not run, so they read as closed: chained off with a sign, the lift doors shut with a sign.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';

/** Deck surface and underside, metres over the ground: 17 ft of clearance under a girder about a metre deep. */
export const DECK_TOP = 6.3;
export const DECK_UNDER = 5.2;
/** Lou steps up 0.56 m at most; a stair here rises 0.21 m a step. */
const RISE = DECK_TOP / 30;
const PARAPET_H = 1.85;
const HANDRAIL_H = 1.1;

/** [x0, x1, z0, z1], world metres: axis-aligned, as the real walkways are to within a metre. */
type Rect = [number, number, number, number];

/** Tropicana's walkways: the north and south ones cross the Boulevard, the west and east ones cross Tropicana. */
const TROPICANA_DECKS: readonly Rect[] = [
  [-68, 16, 1474.4, 1479.6], // north, New York-New York to MGM Grand
  [-64, 10, 1631.9, 1637.1], // south, Excalibur to the Tropicana corner
  [-121, -115.4, 1527, 1642.5], // west, New York-New York to Excalibur
  [83.4, 88.6, 1519, 1599], // east, MGM Grand to the Tropicana corner
  [80, 83.4, 1592, 1596.6], // the landing of the south-east stair
  [88.6, 91.8, 1591.5, 1594.5], // to the south-east lift
];

export interface Flight {
  /** Bottom and top, world [x, z]. */
  from: [number, number];
  to: [number, number];
  kind: 'stairs' | 'escalator';
  width: number;
}

const TROPICANA_FLIGHTS: readonly Flight[] = [
  { from: [-53, 1496], to: [-53, 1479.6], kind: 'stairs', width: 3 },
  { from: [6, 1492], to: [6, 1479.6], kind: 'escalator', width: 1.7 },
  { from: [-99, 1530.7], to: [-115.4, 1530.7], kind: 'stairs', width: 2.2 },
  { from: [-99, 1533.8], to: [-115.4, 1533.8], kind: 'escalator', width: 1.5 },
  { from: [-99, 1588], to: [-115.4, 1588], kind: 'stairs', width: 3 },
  { from: [71, 1531], to: [83.4, 1531], kind: 'escalator', width: 1.7 },
  { from: [73, 1605], to: [81, 1595], kind: 'stairs', width: 2.6 },
  { from: [-50, 1616], to: [-50, 1631.9], kind: 'stairs', width: 3 },
  { from: [20, 1626.5], to: [9, 1632.3], kind: 'stairs', width: 2.6 },
];

/** A lift shaft: [x, z, the face its doors are on]. */
export type Lift = [number, number, '+x' | '-x' | '+z' | '-z'];

/** Lift shafts (OpenStreetMap's lift nodes, set beside the walkway they serve): [x, z, door faces +x | -x | +z | -z]. */
const TROPICANA_LIFTS: readonly Lift[] = [
  [-54, 1473.1, '-x'],
  [6, 1473.1, '+x'],
  [-122.3, 1532, '-x'],
  [-122.3, 1588, '-x'],
  [93.1, 1593, '+x'],
  [1, 1630.6, '-z'],
  [-50, 1638.5, '+z'],
];

/** Columns under the walkways, clear of the roadway. */
const TROPICANA_COLUMNS: ReadonlyArray<[number, number]> = [
  [-63, 1477],
  [11, 1477],
  [-59, 1634.5],
  [5, 1634.5],
  [-118.2, 1537],
  [-118.2, 1592],
  [-118.2, 1638],
  [86, 1523],
  [86, 1596],
];

/** One corner's footbridges. */
export interface BridgeSet {
  /** The place's name, shown when Lou arrives, and the ground it covers. */
  name: string;
  zone: Rect;
  /** The first `walks` decks are walkways people use; the rest are landings. */
  decks: readonly Rect[];
  walks: number;
  flights: readonly Flight[];
  lifts: readonly Lift[];
  columns: ReadonlyArray<[number, number]>;
}

const TROPICANA: BridgeSet = { name: 'Tropicana Avenue', zone: [-130, 100, 1470, 1645], decks: TROPICANA_DECKS, walks: 4, flights: TROPICANA_FLIGHTS, lifts: TROPICANA_LIFTS, columns: TROPICANA_COLUMNS };

/** Park MGM to the east side, over the Boulevard: two escalators and a stair down to the west, one escalator down to the east. */
const PARK_AVENUE: BridgeSet = {
  name: 'Park Avenue',
  zone: [-75, 15, 1160, 1205],
  decks: [
    [-63, 5, 1173.6, 1179.2],
    [-60.6, -57.4, 1167.4, 1173.6], // to the lift
  ],
  walks: 1,
  flights: [
    { from: [-68, 1187.6], to: [-62.4, 1179.2], kind: 'escalator', width: 1.5 },
    { from: [-65.8, 1188], to: [-60, 1179.2], kind: 'stairs', width: 2 },
    { from: [-63.2, 1189], to: [-57.6, 1179.2], kind: 'escalator', width: 1.5 },
    { from: [4, 1198], to: [4, 1179.2], kind: 'escalator', width: 1.7 },
  ],
  lifts: [[-59, 1165.8, '-z']],
  columns: [
    [-54, 1176.4],
    [1.8, 1176.4],
  ],
};

export const BRIDGE_SETS: readonly BridgeSet[] = [TROPICANA, PARK_AVENUE];

/** Ground a palm or a lamp must not stand on: the columns, the stairs and the lifts, with room round them. */
export function bridgeKeepOut(set: BridgeSet, originX: number, originZ: number): { x0: number; x1: number; z0: number; z1: number }[] {
  const out: { x0: number; x1: number; z0: number; z1: number }[] = [];
  const add = (x0: number, x1: number, z0: number, z1: number) => out.push({ x0: x0 - originX - 2, x1: x1 - originX + 2, z0: z0 - originZ - 2, z1: z1 - originZ + 2 });
  for (const d of set.decks) add(d[0], d[1], d[2], d[3]);
  for (const f of set.flights) add(Math.min(f.from[0], f.to[0]), Math.max(f.from[0], f.to[0]), Math.min(f.from[1], f.to[1]), Math.max(f.from[1], f.to[1]));
  for (const [x, z] of set.lifts) add(x - 1.2, x + 1.2, z - 1.2, z + 1.2);
  return out;
}

const inRect = (x: number, z: number, r: Rect) => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3];

/** Whether the parapet is left open here: the walkway goes on (another deck), or a stair or an escalator arrives. */
function open(set: BridgeSet, x: number, z: number): boolean {
  if (set.decks.some((d) => inRect(x, z, d))) return true;
  return set.flights.some((f) => Math.hypot(x - f.to[0], z - f.to[1]) < f.width / 2 + 0.2);
}

/** The runs of parapet round the walkways, as [x0, z0, x1, z1] along each open-air edge. */
export function parapetRuns(set: BridgeSet): [number, number, number, number][] {
  const runs: [number, number, number, number][] = [];
  const STEP = 0.4;
  for (const [x0, x1, z0, z1] of set.decks) {
    // each edge: a start, a unit direction, a length, and the outward normal
    const edges: [number, number, number, number, number, number, number][] = [
      [x0, z0, 1, 0, x1 - x0, 0, -1],
      [x0, z1, 1, 0, x1 - x0, 0, 1],
      [x0, z0, 0, 1, z1 - z0, -1, 0],
      [x1, z0, 0, 1, z1 - z0, 1, 0],
    ];
    for (const [sx, sz, dx, dz, len, nx, nz] of edges) {
      const n = Math.max(1, Math.round(len / STEP));
      let from = -1;
      for (let i = 0; i <= n; i++) {
        const mid = (i + 0.5) * (len / n);
        const shut = i < n && !open(set, sx + dx * mid + nx * 0.3, sz + dz * mid + nz * 0.3);
        if (shut && from < 0) from = i;
        if (!shut && from >= 0) {
          const a = from * (len / n);
          const c = i * (len / n);
          runs.push([sx + dx * a, sz + dz * a, sx + dx * c, sz + dz * c]);
          from = -1;
        }
      }
    }
  }
  return runs;
}

function signTexture(b: DistrictBuilder, lines: readonly string[], bg: string, fg: string): THREE.Texture {
  const canvas = b.res.canvas(512, 160);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = fg;
  g.lineWidth = 8;
  g.strokeRect(10, 10, 492, 140);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 52px Arial, sans-serif';
  lines.forEach((s, i) => g.fillText(s, 256, 80 + (i - (lines.length - 1) / 2) * 60));
  const t = b.res.texture(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Builds one corner's bridges into `b`, whose origin is (ox, oz) in world metres. */
export function plantBridges(b: DistrictBuilder, set: BridgeSet, ox: number, oz: number): void {
  const std = (o: THREE.MeshStandardMaterialParameters) => b.res.material(new THREE.MeshStandardMaterial(o));
  const concrete = std({ color: 0xcfd1d0, roughness: 0.7, metalness: 0.1 });
  const floor = std({ color: 0x8d8579, roughness: 0.9 });
  const steel = std({ color: 0xb9bec4, roughness: 0.35, metalness: 0.7 });
  const dark = std({ color: 0x2a2c30, roughness: 0.7, metalness: 0.3 });
  const glass = std({ color: 0xaac8d6, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.3 });
  const rail = std({ color: 0x9a9ea4, roughness: 0.4, metalness: 0.6, emissive: 0xffe2b0, emissiveIntensity: 0.02 });
  const strip = std({ color: 0x8f959c, roughness: 0.4, emissive: 0xdfeaff, emissiveIntensity: 0.02 }); // the light along the girder's foot
  const chain = std({ color: 0xf2c230, roughness: 0.5 });
  const closed = b.res.material(new THREE.MeshStandardMaterial({ map: signTexture(b, ['ESCALATOR', 'CLOSED'], '#f2c230', '#141414'), roughness: 0.6 }));
  const liftSign = b.res.material(new THREE.MeshStandardMaterial({ map: signTexture(b, ['ELEVATOR', 'OUT OF SERVICE'], '#8c1d18', '#ffffff'), roughness: 0.6 }));
  const mg = new Merger();
  const box = (m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, cast = false) => mg.box(m, x - ox, y, z - oz, w, h, d, ry, cast);
  const solid = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, wall: boolean) => void b.collider(x0 - ox, x1 - ox, z0 - oz, z1 - oz, y0, y1, wall);

  // walkways: the girder, its floor, and what Lou stands on
  for (const [x0, x1, z0, z1] of set.decks) {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    box(concrete, cx, (DECK_UNDER + DECK_TOP - 0.06) / 2, cz, x1 - x0, DECK_TOP - 0.06 - DECK_UNDER, z1 - z0, 0, true);
    box(floor, cx, DECK_TOP - 0.03, cz, x1 - x0, 0.06, z1 - z0);
    solid(x0, x1, z0, z1, DECK_UNDER, DECK_TOP, false);
  }
  // the freeway guide signs on the west Tropicana bridge's east face, over the westbound lanes (in the 2018 photograph)
  for (const [lines, z] of set !== TROPICANA ? [] : ([
    [['I-15  NORTH  \u2193'], 1549],
    [['Tropicana Ave', 'WEST  \u2193'], 1554.4],
    [['SOUTH  I-15  \u2193'], 1559.8], // a westbound driver has south on the left
  ] as const)) {
    box(std({ map: signTexture(b, lines, '#0b6b43', '#ffffff'), roughness: 0.55 }), TROPICANA_DECKS[2][1] + 0.12, 5.75, z, 0.1, 1.5, 4.8);
  }
  // parapets: a concrete kick plate, glass panes, a handrail that is lit at night, a post every 2.4 m
  for (const [ax, az, cx2, cz2] of parapetRuns(set)) {
    const len = Math.hypot(cx2 - ax, cz2 - az);
    const along = Math.abs(cx2 - ax) > Math.abs(cz2 - az);
    const mx = (ax + cx2) / 2;
    const mz = (az + cz2) / 2;
    const w = (t: number) => (along ? len : t);
    const d = (t: number) => (along ? t : len);
    box(concrete, mx, DECK_TOP + 0.12, mz, w(0.18), 0.24, d(0.18));
    box(glass, mx, DECK_TOP + (0.24 + PARAPET_H) / 2, mz, w(0.04), PARAPET_H - 0.24, d(0.04));
    box(steel, mx, DECK_TOP + PARAPET_H, mz, w(0.06), 0.05, d(0.06));
    box(rail, mx, DECK_TOP + HANDRAIL_H, mz, w(0.1), 0.08, d(0.1));
    box(strip, mx, DECK_UNDER + 0.14, mz, w(0.24), 0.07, d(0.24)); // on the girder's face, under this run of glass
    const posts = Math.max(1, Math.round(len / 2.4));
    for (let i = 0; i <= posts; i++) {
      const k = i / posts;
      box(steel, ax + (cx2 - ax) * k, DECK_TOP + PARAPET_H / 2, az + (cz2 - az) * k, 0.07, PARAPET_H, 0.07);
    }
    solid(Math.min(ax, cx2) - 0.1, Math.max(ax, cx2) + 0.1, Math.min(az, cz2) - 0.1, Math.max(az, cz2) + 0.1, DECK_TOP, DECK_TOP + PARAPET_H, true);
  }
  // columns
  for (const [x, z] of set.columns) {
    box(concrete, x, DECK_UNDER / 2, z, 1.1, DECK_UNDER, 1.1, 0, true);
    box(concrete, x, DECK_UNDER - 0.2, z, 2.2, 0.4, 2.2);
    solid(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0, DECK_UNDER, true);
  }
  // stairs and escalators
  for (const f of set.flights) {
    const dx = f.to[0] - f.from[0];
    const dz = f.to[1] - f.from[1];
    const run = Math.hypot(dx, dz);
    const ux = dx / run;
    const uz = dz / run;
    const yaw = Math.atan2(ux, uz); // rotation.y that turns +z onto the flight
    const px = -uz; // across the flight
    const pz = ux;
    const axis = Math.abs(ux) > 0.999 || Math.abs(uz) > 0.999;
    const pitch = Math.atan2(DECK_TOP, run);
    const slope = Math.hypot(DECK_TOP, run);
    /** A bar parallel to the flight, `side` m across it and `up` m over its slope. */
    const slanted = (m: THREE.Material, side: number, up: number, w: number, h: number) => {
      const g = new THREE.BoxGeometry(w, h, slope);
      g.rotateX(-pitch);
      g.rotateY(yaw);
      g.translate((f.from[0] + f.to[0]) / 2 + px * side - ox, DECK_TOP / 2 + up, (f.from[1] + f.to[1]) / 2 + pz * side - oz);
      mg.add(g, m, false);
    };
    const half = f.width / 2;
    if (f.kind === 'stairs') {
      const n = 30;
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        const top = (i + 1) * RISE;
        const x = f.from[0] + dx * k;
        const z = f.from[1] + dz * k;
        box(concrete, x, top - 0.09, z, f.width, 0.18, run / n + 0.04, yaw);
        // what Lou stands on: straight flights step by step, a flight at an angle as small squares down its middle and both sides
        if (axis) {
          const w = Math.abs(ux) > 0.5 ? run / n : f.width;
          const d = Math.abs(ux) > 0.5 ? f.width : run / n;
          solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2, Math.max(0, top - 0.3), top, false);
        } else {
          for (const s of [-half / 2, 0, half / 2]) {
            const sx = x + px * s;
            const sz = z + pz * s;
            solid(sx - 0.4, sx + 0.4, sz - 0.4, sz + 0.4, Math.max(0, top - 0.3), top, false);
          }
        }
      }
      slanted(concrete, 0, -0.35, f.width, 0.3); // the stringer slab under the steps
      for (const s of [-half, half]) {
        slanted(glass, s, 0.62, 0.04, 0.8);
        slanted(rail, s, 1.08, 0.1, 0.08);
      }
    } else {
      // the escalator: still steel steps between pale sides, glass and black handrails, chained off at both ends, with a sign
      for (let i = 0; i < 30; i++) {
        const k = (i + 0.5) / 30;
        box(steel, f.from[0] + dx * k, (i + 1) * RISE - 0.1, f.from[1] + dz * k, f.width - 0.5, 0.08, (run / 30) * 0.9, yaw);
      }
      slanted(dark, 0, -0.34, f.width - 0.5, 0.2);
      for (const s of [-half + 0.14, half - 0.14]) {
        slanted(concrete, s, 0, 0.24, 0.7);
        slanted(glass, s, 0.7, 0.04, 0.7);
        slanted(dark, s, 1.08, 0.14, 0.09);
        slanted(strip, s, 0.38, 0.06, 0.05); // the light under the glass
      }
      for (const [at, sgn] of [[f.from, 1], [f.to, -1]] as const) {
        const y = at === f.from ? 0 : DECK_TOP;
        const x = at[0] + ux * sgn * 0.3;
        const z = at[1] + uz * sgn * 0.3;
        box(chain, x, y + 0.85, z, f.width, 0.07, 0.07, yaw);
        box(chain, x, y + 0.5, z, f.width, 0.07, 0.07, yaw);
        const sg = new THREE.PlaneGeometry(1.2, 0.38);
        sg.rotateY(sgn > 0 ? yaw + Math.PI : yaw);
        sg.translate(x - ux * sgn * 0.06 - ox, y + 0.9, z - uz * sgn * 0.06 - oz);
        mg.add(sg, closed, false);
        solid(x - Math.abs(px) * half - 0.15, x + Math.abs(px) * half + 0.15, z - Math.abs(pz) * half - 0.15, z + Math.abs(pz) * half + 0.15, y, y + 2.4, true);
      }
    }
  }
  // lift shafts: a glazed tower with shut doors and a sign at street level
  for (const [x, z, face] of set.lifts) {
    const fx = face === '+x' ? 1 : face === '-x' ? -1 : 0;
    const fz = face === '+z' ? 1 : face === '-z' ? -1 : 0;
    const H = DECK_TOP + 2.8;
    for (const [cx, cz] of [[-1.15, -1.15], [1.15, -1.15], [1.15, 1.15], [-1.15, 1.15]]) box(concrete, x + cx, H / 2, z + cz, 0.22, H, 0.22);
    box(glass, x, H / 2, z, 2.3, H, 2.3);
    box(concrete, x, H + 0.15, z, 2.7, 0.3, 2.7, 0, true);
    const yaw = Math.atan2(fx, fz);
    for (const s of [-0.48, 0.48]) box(steel, x + fx * 1.18 + fz * s, 1.1, z + fz * 1.18 - fx * s, 0.94, 2.2, 0.06, yaw);
    const sg = new THREE.PlaneGeometry(1.5, 0.47);
    sg.rotateY(yaw);
    sg.translate(x + fx * 1.24 - ox, 2.55, z + fz * 1.24 - oz);
    mg.add(sg, liftSign, false);
    solid(x - 1.2, x + 1.2, z - 1.2, z + 1.2, 0, H, true);
  }
  adopt(b, mg.flush(b));
  b.nightGlow(rail, 0.02, 1.1);
  b.nightGlow(strip, 0.02, 2);
}
