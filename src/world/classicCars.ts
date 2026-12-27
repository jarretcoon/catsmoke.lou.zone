// Three cars from the sixties for the Shelby museum and for Lou (carShape.ts lofts them, vehicles.ts drives them): the open roadster with its side pipes, the low endurance
// racer, and the fastback. What the plain bodies do not have is here: the round fenders, the mouth, the lamps, the stripes. After photographs and the cars' printed sizes.
import * as THREE from 'three';
import type { BodySpec, Piece } from './carShape.ts';

type P2 = readonly [number, number];
type P3 = readonly [number, number, number];

export interface Classic {
  /** How far the flank draws in between the wheels, as a part of the half width. */
  flare: number;
  /** No roof and no side windows: a low screen, and the seats in the open. */
  roadster?: boolean;
  /** The fenders' round tops (both sides): x, y, z of the middle, and the half sizes. */
  humps: readonly (readonly [number, number, number, number, number, number])[];
  /** The round head lamps (both sides): x, y, z of the glass, radius. The first is the one that is lit. */
  eyes: readonly (readonly [number, number, number, number])[];
  /** The tail lamps (both sides): x, y, half width, half height. */
  tails: readonly (readonly [number, number, number, number])[];
  /** The opening in the nose: its middle's height, half width, half height, and how square it is (2 an oval, 5 nearly a box). */
  mouth: readonly [number, number, number, number];
  /** The stripes over the car: from x, to x, on both sides of the middle; and their colour. */
  stripes: readonly P2[];
  stripe: number;
  /** The bulge on the hood: how wide, how high, how long, and its middle's z. */
  scoop?: readonly [number, number, number, number];
}

/** The roadster with the big engine: 13 ft long, all fender and mouth. */
export const COBRA_BODY: BodySpec = {
  name: 'cobra', half: 0.86, axles: [1.17, -1.12], wheelR: 0.335, wheelW: 0.27, track: 0.71, sill: 0.17,
  top: [[-1.92, 0.6], [-1.84, 0.7], [-1.6, 0.8], [-1.2, 0.85], [-0.7, 0.84], [0.1, 0.83], [0.55, 0.84], [1.0, 0.83], [1.4, 0.76], [1.7, 0.66], [1.86, 0.55], [1.92, 0.47]],
  cab: { rb: [-0.72, 0.84], rt: [-0.52, 1.24], ft: [0.2, 1.21], fb: [0.46, 0.84] },
  roofHalf: 0.56, glassFrom: -3, pillars: [], doors: [0.3, -0.4], waist: 0.83, round: 0.05, rear: 0.2, rim: 0xb9bec6,
  classic: {
    flare: 0.115, roadster: true,
    humps: [[0.6, 0.66, 1.2, 0.22, 0.225, 0.62], [0.62, 0.68, -1.14, 0.22, 0.235, 0.62]],
    eyes: [[0.6, 0.62, 1.755, 0.088], [0.6, 0.45, 1.86, 0.045]],
    tails: [[0.62, 0.62, 0.045, 0.045], [0.62, 0.5, 0.032, 0.032]],
    mouth: [0.4, 0.36, 0.13, 2.3], stripes: [[0.07, 0.29]], stripe: 0xf2f2ee, scoop: [0.5, 0.075, 0.56, 1.0],
  },
};
/** The racer that is forty inches high (three more here, for a cat with ears): the cabin far forward, the engine behind it under louvres. */
export const GT40_BODY: BodySpec = {
  name: 'gt40', half: 0.9, axles: [1.24, -1.18], wheelR: 0.33, wheelW: 0.28, track: 0.7, sill: 0.12,
  top: [[-1.98, 0.66], [-1.9, 0.78], [-1.5, 0.81], [-0.9, 0.78], [-0.2, 0.68], [0.6, 0.64], [1.1, 0.62], [1.5, 0.56], [1.85, 0.44], [2.06, 0.34]],
  cab: { rb: [-1.42, 0.8], rt: [-0.44, 1.11], ft: [0.14, 1.115], fb: [0.98, 0.63] },
  roofHalf: 0.5, glassFrom: -3, pillars: [], doors: [0.72, -0.36], waist: 0.86, round: 0.3, rear: 0.98, rim: 0xb8902e,
  classic: {
    flare: 0.07,
    humps: [[0.68, 0.455, 1.3, 0.25, 0.27, 0.66], [0.66, 0.62, -1.24, 0.25, 0.24, 0.66]],
    eyes: [[0.62, 0.52, 1.83, 0.075], [0.46, 0.4, 1.99, 0.05]],
    tails: [[0.6, 0.62, 0.05, 0.05], [0.46, 0.62, 0.05, 0.05]],
    mouth: [0.27, 0.42, 0.075, 3.5], stripes: [[0.05, 0.2]], stripe: 0xf2f2ee,
  },
};
/** The fastback: a long hood, a grille from lamp to lamp, a tail that kicks up. */
export const GT500_BODY: BodySpec = {
  name: 'gt500', half: 0.92, axles: [1.42, -1.33], wheelR: 0.335, wheelW: 0.25, track: 0.77, sill: 0.21,
  top: [[-2.28, 0.86], [-2.2, 0.99], [-1.8, 0.97], [-1.1, 0.95], [-0.3, 0.93], [0.7, 0.91], [1.4, 0.9], [2.0, 0.86], [2.28, 0.8], [2.33, 0.76]],
  cab: { rb: [-1.92, 0.97], rt: [-0.5, 1.29], ft: [0.12, 1.31], fb: [0.86, 0.91] },
  roofHalf: 0.58, glassFrom: -3, pillars: [], doors: [0.66, -0.62], waist: 0.9, round: 0.32, rear: 1.05, rim: 0xb9bec6,
  classic: {
    flare: 0.03, humps: [],
    eyes: [[0.72, 0.64, 2.375, 0.085], [0.17, 0.6, 2.385, 0.07]],
    tails: [[0.5, 0.74, 0.3, 0.06]],
    mouth: [0.61, 0.82, 0.13, 6], stripes: [[0.07, 0.29]], stripe: 0xf2f2ee, scoop: [0.78, 0.055, 0.9, 1.08],
  },
};
/** The lamps where they show: on the fender's round front, however far that comes. */
export function eyesOf(s: BodySpec): readonly (readonly [number, number, number, number])[] {
  return s.classic!.eyes.map(([x, y, z, r]) => {
    let at = z;
    for (const [hx, hy, hz, rx, ry, rz] of s.classic!.humps) {
      const w = 1 - ((x - hx) / rx) ** 2 - ((y - hy) / ry) ** 2;
      if (hz > 0 && w > 0) at = Math.max(at, hz + rz * Math.sqrt(w) + 0.02);
    }
    return [x, y, at, r] as const;
  });
}
/** How much the hood's bulge adds at x over z. */
export function scoopAt(s: BodySpec, z: number, x: number): number {
  if (!s.classic?.scoop) return 0;
  const [w, h, d, mid] = s.classic.scoop;
  return Math.max(0, h * Math.sqrt(Math.max(0, 1 - (x / (w / 2)) ** 2 - ((z - mid) / (d / 2)) ** 2)) - 0.004);
}
export const CLASSICS: readonly BodySpec[] = [COBRA_BODY, GT40_BODY, GT500_BODY];

/** What carShape.ts lends to build on its bodies. */
export interface Tools {
  /** Half the body's width at z, and its top at x over z (the cabin's roof with `over`). */
  half: (z: number) => number;
  topAt: (z: number, x: number, over?: boolean) => number;
  patch: (k: 1 | -1, z0: number, z1: number, y0: number, y1: number, out: number) => THREE.BufferGeometry;
  sheet: (rows: ReadonlyArray<ReadonlyArray<P3>>, flip?: boolean) => THREE.BufferGeometry;
  nose: number;
  tail: number;
  C: Record<'chrome' | 'shut' | 'head' | 'tail' | 'plastic' | 'plate' | 'ink', number>;
}

const CREAM = 0xf0ead6;
const BLACK = 0x121315;

/** Everything on such a car that is neither paint nor glass and that the plain cars have in another shape: the face, the tail, the stripes, and what each is known by. */
export function classicPieces(s: BodySpec, t: Tools): Piece[] {
  const q = s.classic!;
  const { C } = t;
  const out: Piece[] = [];
  const put = (color: number, g: THREE.BufferGeometry, own = false): void => void out.push({ color, g, own });
  const box = (color: number, w: number, h: number, d: number, x: number, y: number, z: number, own = false): void => put(color, new THREE.BoxGeometry(w, h, d).translate(x, y, z), own);
  const rod = (color: number, r: number, a: P3, b: P3, seg = 8): void => {
    const [p, e] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    const d = e.clone().sub(p);
    const g = new THREE.CylinderGeometry(r, r, d.length(), seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    put(color, g.translate((p.x + e.x) / 2, (p.y + e.y) / 2, (p.z + e.z) / 2));
  };
  const disc = (color: number, r: number, x: number, y: number, z: number, face: 1 | -1, own = false): void => put(color, new THREE.CircleGeometry(r, 18).rotateY(face > 0 ? 0 : Math.PI).translate(x, y, z), own);
  const front = t.nose + 0.046;
  const back = t.tail - 0.046;

  // the mouth: a dark opening in a bright ring, a fine mesh across it
  const [my, mw, mh, square] = q.mouth;
  const ring = (grow: number, z: number): THREE.BufferGeometry => {
    const pts = Array.from({ length: 28 }, (_, i): THREE.Vector2 => {
      const a = (i * Math.PI) / 14, [c, n] = [Math.cos(a), Math.sin(a)];
      return new THREE.Vector2(Math.sign(c) * Math.abs(c) ** (2 / square) * (mw + grow), my + Math.sign(n) * Math.abs(n) ** (2 / square) * (mh + grow));
    });
    return new THREE.ShapeGeometry(new THREE.Shape(pts)).translate(0, 0, z);
  };
  put(C.chrome, ring(0.016, front));
  put(C.shut, ring(0, front + 0.004));
  for (let i = -3; i <= 3; i++) box(0x4a4e55, mw * 2 * Math.sqrt(Math.max(0.1, 1 - Math.abs(i / 3.6) ** square)) * 0.96, 0.006, 0.006, 0, my + (mh * i) / 3.6, front + 0.007);
  // the lamps: a bright bezel standing off the fender, the glass in it
  for (const k of [1, -1]) {
    for (const [x, y, z, r] of eyesOf(s)) {
      put(C.chrome, new THREE.CylinderGeometry(r + 0.012, r + 0.022, 0.09, 18).rotateX(Math.PI / 2).translate(k * x, y, z - 0.045));
      disc(C.head, r, k * x, y, z + 0.002, 1);
    }
    for (const [x, y, w, h] of q.tails) {
      const wide = w > h * 1.5;
      if (wide) {
        box(C.chrome, w * 2 + 0.03, h * 2 + 0.03, 0.02, k * x, y, back + 0.004);
        for (let i = 0; i < 3; i++) box(C.tail, (w * 2) / 3 - 0.014, h * 2, 0.02, k * x + ((i - 1) * w * 2) / 3, y, back - 0.004);
      } else {
        put(C.chrome, new THREE.CylinderGeometry(w + 0.01, w + 0.014, 0.05, 14).rotateX(Math.PI / 2).translate(k * x, y, back + 0.012));
        disc(C.tail, w, k * x, y, back - 0.015, -1);
      }
    }
  }
  box(C.plate, 0.31, 0.155, 0.012, 0, s.name === 'gt500' ? 0.54 : 0.44, back - 0.012);
  box(C.ink, 0.24, 0.05, 0.006, 0, s.name === 'gt500' ? 0.54 : 0.44, back - 0.02);

  // the stripes, lying on the hood, the roof and the deck
  const { rb, rt, ft, fb } = s.cab;
  const runs: (readonly [number, number, boolean])[] = [[fb[0] + 0.05, t.nose - 0.01, false], [s.name === 'gt500' ? -2.1 : t.tail + 0.01, q.roadster ? rb[0] - 0.16 : rb[0] - 0.02, false]];
  if (!q.roadster) runs.push([rt[0] + 0.03, ft[0] - 0.02, true]);
  for (const [z0, z1, over] of runs) for (const [x0, x1] of q.stripes) for (const k of [1, -1]) {
    const n = Math.max(4, Math.round((z1 - z0) / 0.07));
    const rows = Array.from({ length: n + 1 }, (_, i) => {
      const z = z0 + ((z1 - z0) * i) / n;
      return [x1, (x0 + x1) / 2, x0].map((x): P3 => [k * x, t.topAt(z, x, over) + 0.006, z]);
    });
    put(q.stripe, t.sheet(rows, k < 0), true);
  }

  if (s.name === 'cobra') {
    // the side pipes, four into each; the vents behind the front wheels; the hoop behind the driver; the screen's bright frame
    for (const k of [1, -1]) {
      const x = k * (s.half * (1 - q.flare) + 0.035);
      rod(C.chrome, 0.052, [x, 0.25, 0.62], [x, 0.25, -0.7], 12);
      put(C.shut, new THREE.CircleGeometry(0.04, 10).rotateY(Math.PI).translate(x, 0.25, -0.702));
      for (let i = 0; i < 4; i++) rod(C.chrome, 0.024, [k * (t.half(0.66) - 0.05), 0.5, 0.72 - i * 0.075], [x, 0.27, 0.56 - i * 0.1], 6);
      for (let i = 0; i < 3; i++) put(C.shut, t.patch(k as 1 | -1, 0.62 + i * 0.045, 0.645 + i * 0.045, 0.52, 0.68, 0.006));
      const w = s.roofHalf + 0.02;
      rod(C.chrome, 0.013, [k * w, ft[1] - 0.02, ft[0]], [k * (t.half(fb[0]) * s.waist), fb[1], fb[0]]);
      box(C.plastic, 0.2, 0.012, 0.09, k * 0.3, ft[1] - 0.05, ft[0] - 0.02);
    }
    rod(C.chrome, 0.014, [-s.roofHalf - 0.02, ft[1] - 0.012, ft[0] - 0.004], [s.roofHalf + 0.02, ft[1] - 0.012, ft[0] - 0.004]);
    put(C.chrome, new THREE.TorusGeometry(0.23, 0.022, 8, 16, Math.PI).translate(0.4, 0.98, -0.66));
    for (const x of [0.17, 0.63]) rod(C.chrome, 0.022, [x, 0.98, -0.66], [x, 0.78, -0.66]);
    rod(C.chrome, 0.018, [0.4, 1.18, -0.68], [0.4, 0.8, -1.05]);
    // the scoop on the hood, the fuel cap, the small bumper bars
    box(C.shut, 0.44, 0.07, 0.02, 0, t.topAt(1.24, 0) + 0.03, 1.27);
    put(BLACK, new THREE.CylinderGeometry(0.055, 0.055, 0.03, 14).translate(0.42, t.topAt(-1.42, 0.42) + 0.012, -1.42), true);
    for (const k of [1, -1]) for (const [z, f] of [[front, 1], [back, -1]] as const) rod(C.chrome, 0.018, [k * 0.47, 0.26, z + f * 0.05], [k * 0.47, 0.52, z + f * 0.05]);
  } else if (s.name === 'gt40') {
    // the white circles with the number, the slots in the nose, the scoops, the louvres over the engine
    for (const k of [1, -1] as const) {
      const at = 0.16;
      const [y, r] = [0.44, 0.2];
      const plate = (c: number, rad: number, lift: number): void => {
        const pts = Array.from({ length: 21 }, (_, i): P3 => { const a = (i * Math.PI) / 10; return [0, y + Math.sin(a) * rad, at + Math.cos(a) * rad]; });
        const x = k * (t.half(at) + lift);
        const rows = [pts.map((p): P3 => [x, p[1], p[2]]), pts.map((): P3 => [x, y, at])];
        put(c, t.sheet(rows, k > 0), true);
      };
      plate(BLACK, r + 0.012, 0.006);
      plate(CREAM, r, 0.009);
      box(BLACK, 0.006, 0.22, 0.05, k * (t.half(at) + 0.012), y, at, true);
      box(BLACK, 0.006, 0.035, 0.13, k * (t.half(at) + 0.012), y - 0.11, at, true);
      box(BLACK, 0.006, 0.05, 0.05, k * (t.half(at) + 0.012), y + 0.085, at + k * 0.035, true);
      put(C.shut, new THREE.SphereGeometry(1, 10, 8).scale(0.03, 0.1, 0.17).translate(k * (t.half(-0.52) - 0.01), 0.62, -0.52));
      box(C.shut, 0.3, 0.012, 0.1, k * 0.24, t.topAt(1.42, 0.24) + 0.012, 1.42);
      for (const x of [0.12]) rod(C.chrome, 0.035, [k * x, 0.5, back + 0.12], [k * x, 0.52, back - 0.12], 10);
    }
    for (let i = 0; i < 5; i++) box(C.shut, 0.62 - i * 0.03, 0.01, 0.05, 0, t.topAt(-0.62 - i * 0.12, 0, true) + 0.004, -0.62 - i * 0.12);
  } else {
    // the long stripe on the sills, the scoops behind the doors, the scoop on the hood, the tail that kicks up, the bumpers
    for (const k of [1, -1] as const) {
      put(q.stripe, t.patch(k, s.axles[1] + 0.46, s.axles[0] - 0.46, 0.3, 0.37, 0.007), true);
      put(q.stripe, t.patch(k, s.axles[1] + 0.46, s.axles[0] - 0.46, 0.385, 0.4, 0.007), true);
      put(C.shut, t.patch(k, -0.98, -0.74, 0.6, 0.76, 0.012));
      rod(C.chrome, 0.036, [k * 0.5, 0.27, back + 0.14], [k * 0.5, 0.27, back - 0.03], 10);
    }
    box(C.shut, 0.62, 0.05, 0.02, 0, t.topAt(1.5, 0) + 0.02, 1.52);
    // (the stripes run on over the kicked-up tail)
    for (const [x0, x1] of q.stripes) for (const k of [1, -1]) put(q.stripe, new THREE.BoxGeometry(x1 - x0, 0.062, 0.162).rotateX(0.32).translate((k * (x0 + x1)) / 2, t.topAt(-2.2, 0) + 0.03, -2.2), true);
    box(C.chrome, 1.72, 0.09, 0.07, 0, 0.42, front + 0.01);
    box(C.chrome, 1.7, 0.09, 0.07, 0, 0.44, back + 0.02);
  }
  return out;
}

/** The paint such a car has over its loft: round fenders, scoops, a kicked-up tail. */
export function classicPaint(s: BodySpec, t: Pick<Tools, 'topAt'>): THREE.BufferGeometry[] {
  const q = s.classic!;
  const out: THREE.BufferGeometry[] = [];
  const indexed = (g: THREE.BufferGeometry): void => {
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    out.push(g);
  };
  for (const k of [1, -1]) for (const [x, y, z, rx, ry, rz] of q.humps) indexed(new THREE.SphereGeometry(1, 18, 12).scale(rx, ry, rz).translate(k * x, y, z));
  if (q.scoop) {
    // (it follows the hood under it)
    const [w, h, d, mid] = q.scoop;
    const g = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(w / 2, h, d / 2).translate(0, 0, mid);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.004 + t.topAt(p.getZ(i), Math.abs(p.getX(i))) - scoopAt(s, p.getZ(i), Math.abs(p.getX(i))));
    indexed(g);
  }
  if (s.name === 'gt500') {
    indexed(new THREE.BoxGeometry(1.66, 0.05, 0.16).rotateX(0.32).translate(0, t.topAt(-2.2, 0) + 0.03, -2.2));
  }
  return out;
}
