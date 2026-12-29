// The new Tesla Roadster, shown in October 2026: a low white wedge folded out of flat panels, a black lower body, one dark canopy from the hood to the tail,
// a red bar across the back with four nozzles under it, and a wing that comes up. Measured off the photographs of the car on its stand (wheelbase 2.825 m, 2 m wide).
// This file only makes the panels, in the car's own space (+z the nose, y 0 the road); vehicles.ts paints them, hangs the wheels and seats Lou in it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type P2 = readonly [number, number];
type P3 = readonly [number, number, number];

export const ROADSTER = { L: 4.25, W: 2.0, H: 1.2, wheelR: 0.36, wheelW: 0.29, track: 0.845, front: 1.41, rear: -1.41 } as const;

/** Which panels are which. */
export interface RoadsterPanels {
  paint: THREE.BufferGeometry[];
  /** Carbon: the sills, the splitter, the diffuser. */
  dark: THREE.BufferGeometry[];
  glass: THREE.BufferGeometry[];
  /** Unlit black behind the wheels and under the car. */
  hollow: THREE.BufferGeometry[];
  /** The nozzles' rims. */
  copper: THREE.BufferGeometry[];
}

/** A line through points given with z falling: the value at z. */
const at = (line: readonly P2[], z: number): number => {
  if (z >= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) {
    const [z1, v1] = line[i], [z0, v0] = line[i - 1];
    if (z >= z1) return v1 + ((v0 - v1) * (z - z1)) / (z0 - z1);
  }
  return line[line.length - 1][1];
};

// ---- the lines of the car, off the side view and the front view, from the nose (z 2.12) to the tail (z -1.95)
/** Half the width at the widest of the flank. */
const HALF: readonly P2[] = [[2.12, 0.7], [1.98, 0.84], [1.8, 0.93], [1.41, 0.99], [0.95, 0.975], [0.2, 0.945], [-0.7, 0.96], [-1.41, 1.0], [-1.75, 0.97], [-1.95, 0.92]];
/** The foot of the white flank, over the sill. */
const FOOT: readonly P2[] = [[2.12, 0.31], [1.86, 0.27], [0.95, 0.25], [0.3, 0.27], [-0.2, 0.3], [-0.65, 0.35], [-1.0, 0.42], [-1.6, 0.5], [-1.95, 0.62]];
/** The fold along the flank. */
const FOLD: readonly P2[] = [[2.12, 0.46], [1.8, 0.62], [1.5, 0.72], [1.0, 0.7], [0.4, 0.735], [-0.35, 0.8], [-1.0, 0.86], [-1.5, 0.89], [-1.95, 0.87]];
/** The crest over it: the fender in front, the foot of the glass, the hip behind; height and half width. */
const CREST_Y: readonly P2[] = [[2.12, 0.5], [1.8, 0.69], [1.5, 0.795], [1.24, 0.825], [0.62, 0.825], [-0.4, 0.9], [-0.8, 0.96], [-1.0, 1.04], [-1.3, 1.0], [-1.95, 0.935]];
const CREST_X: readonly P2[] = [[2.12, 0.68], [1.8, 0.83], [1.5, 0.87], [1.24, 0.86], [0.62, 0.84], [-0.4, 0.845], [-0.8, 0.82], [-1.0, 0.76], [-1.3, 0.8], [-1.95, 0.86]];
/** The rail: the edge of the hood, the white arch from the windscreen's foot over the door to the tail, the edge of the rear window. */
const RAIL_Y: readonly P2[] = [[2.12, 0.5], [1.7, 0.63], [1.24, 0.8], [0.8, 0.985], [0.35, 1.115], [-0.05, 1.165], [-0.5, 1.145], [-1.0, 1.075], [-1.5, 0.985], [-1.66, 0.955], [-1.95, 0.94]];
const RAIL_X: readonly P2[] = [[2.12, 0.66], [1.7, 0.6], [1.24, 0.73], [0.8, 0.63], [0.35, 0.53], [-0.05, 0.51], [-0.5, 0.5], [-1.0, 0.46], [-1.5, 0.42], [-1.66, 0.5], [-1.95, 0.7]];
/** Along the middle of the car. */
const MID_Y: readonly P2[] = [[2.12, 0.51], [1.7, 0.645], [1.24, 0.815], [0.8, 1.01], [0.35, 1.145], [-0.05, 1.19], [-0.5, 1.17], [-1.0, 1.09], [-1.5, 0.985], [-1.66, 0.955], [-1.95, 0.94]];
const COWL = 1.24, DECK = -1.5;

const ARCH = 0.415;
/** The flank's foot, risen over the wheels. */
function foot(z: number): number {
  let y = at(FOOT, z);
  for (const a of [ROADSTER.front, ROADSTER.rear]) {
    const d = Math.abs(z - a);
    if (d < ARCH) y = Math.max(y, ROADSTER.wheelR + Math.sqrt(ARCH * ARCH - d * d));
  }
  return y;
}
/** How far out the flank is at z and height y: widest over the hubs, tucked in at the foot and the fold. */
export function flankX(z: number, y: number): number {
  const h = at(HALF, z), t = (y - 0.52) / 0.38;
  return h * (1 - 0.035 * t * t);
}

/** A strip of panels between two lines of points: flat ones when `flat`, one smooth sheet when not. */
function sheet(a: readonly P3[], b: readonly P3[], flat: boolean): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i < a.length; i++) pos.push(...a[i], ...b[i]);
  for (let i = 0; i + 1 < a.length; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (flat) g = g.toNonIndexed();
  g.computeVertexNormals();
  return g;
}
/** The same on the other side of the car, its faces turned round again. */
function mirror(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const m = (g.index ? g.toNonIndexed() : g.clone()), p = m.attributes.position, n = m.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    for (const q of [p, n]) {
      const v = [0, 1, 2].map((k) => [-q.getX(i + k), q.getY(i + k), q.getZ(i + k)]);
      [v[0], v[2], v[1]].forEach(([x, y, z], k) => q.setXYZ(i + k, x, y, z));
    }
  }
  return m;
}
/** Turned so that its faces look out to the side, or (`up`) at the sky: the slope from a fender down to the hood looks at the sky and at the middle of the car. */
function outward(g: THREE.BufferGeometry, up: boolean): THREE.BufferGeometry {
  const one = g.index ? g.toNonIndexed() : g, p = one.attributes.position, n = one.attributes.normal;
  const [a, b, c, f] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let away = 0;
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i), b.fromBufferAttribute(p, i + 1), c.fromBufferAttribute(p, i + 2);
    f.crossVectors(b.clone().sub(a), c.clone().sub(a));
    away += up ? f.y : f.x;
  }
  if (away >= 0) return one;
  for (let i = 0; i < p.count; i += 3) for (const q of [p, n]) {
    const [x, y, z] = [q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)];
    q.setXYZ(i + 1, q.getX(i + 2), q.getY(i + 2), q.getZ(i + 2));
    q.setXYZ(i + 2, x, y, z);
  }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return one;
}
/** Both sides of what is given for the left one (+x). */
function both(g: THREE.BufferGeometry, out: THREE.BufferGeometry[], up = false): void {
  const one = outward(g, up);
  out.push(one, mirror(one));
}
/** One flat panel through its corners, seen from the side `n` points to. */
function panel(pts: readonly P3[], n: P3): THREE.BufferGeometry {
  const v = pts.map((p) => new THREE.Vector3(...p)), way = new THREE.Vector3(...n), pos: number[] = [];
  const face = new THREE.Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0]));
  const turned = face.dot(way) < 0;
  for (let i = 1; i + 1 < v.length; i++) for (const p of turned ? [v[0], v[i + 1], v[i]] : [v[0], v[i], v[i + 1]]) pos.push(p.x, p.y, p.z);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0): THREE.BufferGeometry => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  g.translate(x, y, z);
  return g;
};

/** Every z a line bends at, close together round the wheels. */
function stops(from: number, to: number): number[] {
  const s = new Set<number>([from, to]);
  for (const l of [HALF, FOOT, FOLD, CREST_Y, RAIL_Y]) for (const [z] of l) if (z < from && z > to) s.add(z);
  for (const a of [ROADSTER.front, ROADSTER.rear]) for (let i = 0; i <= 18; i++) s.add(a + ARCH * 0.999 * Math.cos((i / 18) * Math.PI));
  return [...s].filter((z) => z <= from + 1e-9 && z >= to - 1e-9).sort((p, q) => q - p);
}

const railAt = (z: number): P3 => [at(RAIL_X, z), at(RAIL_Y, z), z];
/** On the slope between the hood's crease and the fender's crest, `t` of the way up it, `lift` over the paint. */
function onSlope(z: number, t: number, lift: number): P3 {
  const [rx, ry] = railAt(z);
  return [rx + (at(CREST_X, z) - rx) * t, ry + (at(CREST_Y, z) - ry) * t + lift, z];
}
/** The headlamps: a dark pane that starts as wide as the slope and runs to a point at the front corner. */
const LAMP_Z = [1.74, 1.8, 1.86, 1.92, 1.98, 2.07] as const;
const lampWide = (z: number): number => (0.94 * (2.09 - z)) / 0.35;
/** Where the light in the left one lies: its middle and its two half sides. */
export function roadsterLamp(): [P3, P3, P3] {
  const z = 1.84, a = onSlope(z, 0.12, 0.011), b = onSlope(z, lampWide(z) * 0.82, 0.011), c = onSlope(1.9, 0.12, 0.011), d = onSlope(1.78, 0.12, 0.011);
  return [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2, 0], [0, (d[1] - c[1]) * 0.22, (d[2] - c[2]) * 0.22]];
}

export function roadsterPanels(open: boolean): RoadsterPanels {
  const out: RoadsterPanels = { paint: [], dark: [], glass: [], hollow: [], copper: [] };
  const all = stops(2.12, -1.95), n = all.length;
  const crest = (z: number): P3 => [at(CREST_X, z), at(CREST_Y, z), z];
  const rail = (z: number): P3 => [at(RAIL_X, z), at(RAIL_Y, z), z];
  const mid = (z: number): P3 => [0, at(MID_Y, z), z];
  const foldY = (z: number): number => Math.max(at(FOLD, z), foot(z) + 0.012); // (it runs over the top of the wheel's arch)
  const fold = (z: number): P3 => [flankX(z, foldY(z)), foldY(z), z];

  // the flank, in rows from its foot (or the wheel's arch) up to the fold
  const rows = 6, flank: number[] = [], idx: number[] = [];
  for (const z of all) {
    const y0 = foot(z), y1 = foldY(z);
    for (let r = 0; r <= rows; r++) {
      const y = y0 + ((y1 - y0) * r) / rows;
      flank.push(flankX(z, y), y, z);
    }
  }
  for (let i = 0; i + 1 < n; i++) for (let r = 0; r < rows; r++) {
    const a = i * (rows + 1) + r, b = a + rows + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const side = new THREE.BufferGeometry();
  side.setAttribute('position', new THREE.Float32BufferAttribute(flank, 3));
  side.setIndex(idx);
  side.computeVertexNormals();
  both(side, out.paint);
  // over the fold: the shoulder, up to the crest
  both(sheet(all.map(fold), all.map(crest), false), out.paint);
  // the front: the fender's inner slope down to the hood, and the hood
  const nose = all.filter((z) => z >= COWL);
  both(sheet(nose.map(crest), nose.map(rail), true), out.paint, true);
  both(sheet(nose.map(rail), nose.map(mid), true), out.paint, true);
  both(sheet(LAMP_Z.map((z) => onSlope(z, lampWide(z), 0.005)), LAMP_Z.map((z) => onSlope(z, 0.02, 0.005)), true), out.dark, true);
  // the shut line round the hood: along both creases and across under the windshield
  const shut = nose.filter((z) => z > COWL + 0.05);
  both(sheet(shut.map((z) => onSlope(z, 0.014, 0.003)), shut.map((z): P3 => [rail(z)[0] - 0.006, rail(z)[1] + 0.003, z]), true), out.dark, true);
  // the canopy: side glass between the crest and the white arch, the dark roof between the arches
  const cabin = all.filter((z) => z <= COWL && z >= -1.0);
  // the arch itself is a band as wide as a hand: its lower edge is where the side glass ends
  const low = (z: number): P3 => {
    const [cx, cy] = crest(z), [rx, ry] = rail(z), h = Math.max(0.001, Math.hypot(cx - rx, cy - ry)), k = Math.min(0.62, 0.075 / h);
    return [rx + (cx - rx) * k + 0.004, ry + (cy - ry) * k, z];
  };
  both(sheet(cabin.map(crest), cabin.map(low), false), out.glass);
  both(sheet(cabin.map(low), cabin.map(rail), false), out.paint, true);
  const roof = all.filter((z) => z <= COWL && z >= DECK);
  both(sheet(roof.map(rail), roof.map(mid), false), out.glass, true);
  // behind the doors: the white sails from the hip up to the rear window, and the deck
  const tail = all.filter((z) => z <= -1.0);
  both(sheet(tail.map(crest), tail.map(rail), true), out.paint, true);
  const deck = all.filter((z) => z <= DECK);
  both(sheet(deck.map(rail), deck.map(mid), true), out.paint, true);

  // the nose: the edge of the hood, the black bumper under it, and the splitter
  const [fx, , fz] = fold(2.12);
  out.paint.push(panel([[-fx, 0.5, fz], [fx, 0.5, fz], [fx, 0.482, fz + 0.012], [-fx, 0.482, fz + 0.012]], [0, 0, 1]));
  out.dark.push(panel([[-fx * 0.98, 0.474, fz], [fx * 0.98, 0.474, fz], [fx * 0.96, 0.375, fz + 0.022], [-fx * 0.96, 0.375, fz + 0.022]], [0, 0, 1]));
  out.dark.push(panel([[-fx * 0.96, 0.375, fz + 0.022], [fx * 0.96, 0.375, fz + 0.022], [fx * 0.9, 0.36, fz - 0.14], [-fx * 0.9, 0.36, fz - 0.14]], [0, -1, 0]));
  out.hollow.push(panel([[-fx * 0.96, 0.375, fz - 0.14], [fx * 0.96, 0.375, fz - 0.14], [fx * 0.96, 0.2, fz - 0.1], [-fx * 0.96, 0.2, fz - 0.1]], [0, 0, 1]));
  // the mouth: two slats in it, and the lip of the splitter, which rises to the corners
  for (const y of [0.33, 0.28]) out.dark.push(box(1.3, 0.012, 0.05, 0, y, 2.05));
  out.dark.push(box(1.36, 0.035, 0.3, 0, 0.185, 2.03));
  for (const k of [1, -1]) out.dark.push(panel([[k * 0.68, 0.2, 2.18], [k * 0.9, 0.235, 1.98], [k * 0.93, 0.2, 1.8], [k * 0.68, 0.17, 1.88]], [0, 1, 0]), panel([[k * 0.68, 0.2, 2.18], [k * 0.9, 0.235, 1.98], [k * 0.9, 0.2, 1.98], [k * 0.68, 0.165, 2.18]], [k * 0.7, 0, 0.7]));
  // the flat panel ahead of each wheel, and the black corner of the splitter under it
  for (const k of [1, -1]) out.dark.push(panel([[k * fx * 0.98, 0.31, fz], [k * 0.93, 0.275, 1.8], [k * 0.95, 0.16, 1.82], [k * 0.72, 0.16, 2.16]], [k, 0, 0.6]));
  // the sills: carbon, from arch to arch, with a blade along the foot
  const sill = [0.99, 0.6, 0.2, -0.2, -0.6, -0.985];
  both(sheet(sill.map((z): P3 => [at(HALF, z) * 0.93, 0.12, z]), sill.map((z): P3 => [flankX(z, at(FOOT, z)) - 0.012, at(FOOT, z) + 0.02, z]), false), out.dark);
  for (const k of [1, -1]) out.dark.push(box(0.1, 0.02, 2.0, k * 0.93, 0.115, 0));
  // the air that leaves the front wheel comes out behind a flat plate
  for (const k of [1, -1]) out.hollow.push(panel([[k * 0.982, 0.62, 0.93], [k * 0.985, 0.28, 0.98], [k * 0.979, 0.28, 0.9], [k * 0.976, 0.56, 0.86]], [k, 0, 0]));
  // the floor, and the wells round the wheels
  out.hollow.push(box(1.62, 0.04, 3.7, 0, 0.14, 0.05));
  for (const z of [ROADSTER.front, ROADSTER.rear]) for (const k of [1, -1]) {
    const well = new THREE.CylinderGeometry(ARCH, ARCH, 0.36, 18, 1, true, 0, Math.PI);
    well.rotateZ(Math.PI / 2);
    well.rotateX(Math.PI / 2);
    const inside = well.toNonIndexed(), p = inside.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      const a = [p.getX(i), p.getY(i), p.getZ(i)], b = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
      p.setXYZ(i, b[0], b[1], b[2]);
      p.setXYZ(i + 1, a[0], a[1], a[2]);
    }
    inside.computeVertexNormals();
    inside.translate(k * (0.98 - 0.18), ROADSTER.wheelR, z);
    out.hollow.push(inside);
  }
  // the tail: a dark face set in under the deck for the red bar, the white band with the plate, the black end with its nozzles
  const tz = -1.95, tx = 0.86;
  out.dark.push(panel([[-tx, 0.93, tz + 0.02], [tx, 0.93, tz + 0.02], [tx, 0.8, tz - 0.0], [-tx, 0.8, tz - 0.0]], [0, 0, -1]));
  out.paint.push(panel([[-0.9, 0.8, tz - 0.075], [0.9, 0.8, tz - 0.075], [0.86, 0.79, tz + 0.01], [-0.86, 0.79, tz + 0.01]], [0, 1, 0]));
  out.paint.push(panel([[-0.9, 0.8, tz - 0.075], [0.9, 0.8, tz - 0.075], [0.8, 0.63, tz - 0.02], [-0.8, 0.63, tz - 0.02]], [0, 0, -1]));
  for (const k of [1, -1]) {
    out.paint.push(panel([[k * 0.9, 0.8, tz - 0.075], [k * 0.91, 0.87, tz], [k * 0.92, 0.62, tz]], [k, 0, -0.4]));
    // the black corner behind the wheel
    out.dark.push(panel([[k * 0.905, 0.63, tz - 0.01], [k * 0.955, 0.5, -1.79], [k * 0.9, 0.18, -1.78], [k * 0.82, 0.24, -2.02], [k * 0.86, 0.5, -2.07]], [k, 0, -0.5]));
  }
  out.hollow.push(box(1.7, 0.42, 0.04, 0, 0.42, -1.93));
  // the frame round the nozzles, a black shelf over it, and the fins under the car
  const bar = (x0: number, y0: number, x1: number, y1: number, t: number): THREE.BufferGeometry => {
    const g = new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), t, 0.1);
    g.rotateZ(Math.atan2(y1 - y0, x1 - x0));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, -2.03);
    return g;
  };
  out.dark.push(box(1.66, 0.03, 0.12, 0, 0.615, -2.0));
  out.dark.push(bar(-0.5, 0.57, 0.5, 0.57, 0.03), bar(-0.5, 0.57, -0.68, 0.48, 0.03), bar(0.5, 0.57, 0.68, 0.48, 0.03), bar(-0.68, 0.48, -0.62, 0.22, 0.03), bar(0.68, 0.48, 0.62, 0.22, 0.03), bar(-0.66, 0.42, 0.66, 0.42, 0.03), bar(-0.62, 0.22, 0.62, 0.22, 0.04));
  for (const x of [-0.42, -0.14, 0.14, 0.42]) out.dark.push(box(0.025, 0.2, 0.34, x, 0.23, -1.9, -0.22));
  for (const x of ROADSTER_NOZZLES) {
    const pipe = new THREE.CylinderGeometry(0.052, 0.046, 0.13, 16, 1, true);
    pipe.rotateX(Math.PI / 2);
    pipe.translate(x, 0.495, -2.05);
    out.dark.push(pipe);
    const rim = new THREE.TorusGeometry(0.052, 0.009, 6, 18);
    rim.translate(x, 0.495, -2.115);
    out.copper.push(rim);
    const deep = new THREE.CircleGeometry(0.046, 14);
    deep.rotateY(Math.PI);
    deep.translate(x, 0.495, -2.03);
    out.hollow.push(deep);
  }
  // the door's shut line, the split between the door and the quarter glass, and the pillar of the windscreen, drawn as thin dark strips
  const seam = (line: readonly P2[], w: number): void => {
    for (const k of [1, -1]) for (let i = 0; i + 1 < line.length; i++) {
      const [z0, y0] = line[i], [z1, y1] = line[i + 1];
      const e = 0.004;
      out.hollow.push(panel([[k * (flankX(z0, y0) + e), y0, z0 - w], [k * (flankX(z0, y0) + e), y0, z0 + w], [k * (flankX(z1, y1) + e), y1, z1 + w], [k * (flankX(z1, y1) + e), y1, z1 - w]], [k, 0, 0]));
    }
  };
  seam([[-0.4, 0.79], [-0.32, 0.6], [-0.24, 0.42], [-0.19, 0.31]], 0.0035);
  seam([[0.88, 0.7], [0.92, 0.55], [0.95, 0.4], [0.96, 0.27]], 0.0035);
  for (const [z, w] of [[-0.46, 0.022], [0.55, 0.03]] as const) for (const k of [1, -1]) {
    const [cx, cy] = crest(z), [lx, ly] = low(z);
    out.hollow.push(panel([[k * (cx + 0.003), cy, z - w], [k * (cx + 0.003), cy, z + w], [k * (lx + 0.003), ly, z + w * 0.8], [k * (lx + 0.003), ly, z - w * 0.8]], [k, 0.4, 0]));
  }
  // a camera blade on each front fender, where a mirror would be: black, with an amber lamp at its front (the lamp is vehicles.ts's)
  for (const k of [1, -1]) out.dark.push(box(0.05, 0.05, 0.2, k * 0.962, 0.665, 0.77));
  if (!open) out.hollow.push(box(1.5, 0.3, 1.9, 0, 0.7, 0.1)); // (nothing to see through: the floor would show at the foot of the glass)
  return out;
}
/** What shows through the glass: two white shells of seats with black in the middle, a slab of a dash with a screen on it, the console, the yoke. `light` is the seats', `dark` the rest. */
export function roadsterCabin(): { light: THREE.BufferGeometry[]; dark: THREE.BufferGeometry[] } {
  const light: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [];
  for (const x of [0.42, -0.42]) {
    light.push(box(0.5, 0.12, 0.52, x, 0.27, -0.02, -0.14), box(0.5, 0.62, 0.1, x, 0.58, -0.42, -0.46), box(0.28, 0.16, 0.07, x, 0.93, -0.6, -0.4));
    dark.push(box(0.3, 0.125, 0.5, x, 0.275, -0.015, -0.14), box(0.26, 0.54, 0.104, x, 0.57, -0.413, -0.46));
    for (const k of [1, -1]) light.push(box(0.07, 0.42, 0.14, x + k * 0.235, 0.55, -0.35, -0.46), box(0.07, 0.1, 0.44, x + k * 0.235, 0.33, 0, -0.14));
  }
  dark.push(box(1.52, 0.05, 0.42, 0, 0.75, 0.92, 0.1), box(1.5, 0.3, 0.08, 0, 0.62, 1.05), box(0.2, 0.26, 1.2, 0, 0.3, 0.2));
  for (const k of [1, -1]) dark.push(box(0.05, 0.4, 1.5, k * 0.84, 0.56, 0.2));
  // the yoke, squared off, on its column
  const [yx, yy, yz] = [0.42, 0.69, 0.45];
  dark.push(box(0.3, 0.028, 0.03, yx, yy + 0.09, yz, 0.35), box(0.3, 0.028, 0.03, yx, yy - 0.09, yz + 0.03, 0.35), box(0.16, 0.07, 0.03, yx, yy, yz + 0.015, 0.35), box(0.05, 0.05, 0.4, yx, yy - 0.01, yz + 0.22));
  for (const k of [1, -1]) dark.push(box(0.03, 0.2, 0.03, yx + k * 0.15, yy, yz + 0.015, 0.35));
  return { light, dark };
}
export const ROADSTER_NOZZLES = [-0.42, -0.14, 0.14, 0.42] as const;

/** The wing on its two arms, about the point it turns on; down it lies flush in the deck. */
export const WING_AT: P3 = [0, 0.94, -1.72];
export function roadsterWing(): { paint: THREE.BufferGeometry; dark: THREE.BufferGeometry } {
  // a plank as wide as the car, its ends folded down
  const plan: Array<[number, number, number, number]> = [[-0.93, -0.13, -0.42, -0.2], [-0.66, 0.02, -0.36, -0.06], [-0.3, 0.045, -0.33, 0.0], [0.3, 0.045, -0.33, 0.0], [0.66, 0.02, -0.36, -0.06], [0.93, -0.13, -0.42, -0.2]]; // x, y, z of the back edge, z of the front one
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i + 1 < plan.length; i++) {
    const [x0, y0, b0, f0] = plan[i], [x1, y1, b1, f1] = plan[i + 1], t = 0.022;
    parts.push(panel([[x0, y0 + 0.02, b0], [x1, y1 + 0.02, b1], [x1, y1, f1], [x0, y0, f0]], [0, 1, 0]));
    parts.push(panel([[x0, y0 + 0.02 - t, b0], [x1, y1 + 0.02 - t, b1], [x1, y1 - t, f1], [x0, y0 - t, f0]], [0, -1, 0]));
    parts.push(panel([[x0, y0 + 0.02, b0], [x1, y1 + 0.02, b1], [x1, y1 + 0.02 - t, b1], [x0, y0 + 0.02 - t, b0]], [0, 0, -1]));
    parts.push(panel([[x0, y0, f0], [x1, y1, f1], [x1, y1 - t, f1], [x0, y0 - t, f0]], [0, 0, 1]));
  }
  const arms = [1, -1].map((k) => box(0.035, 0.05, 0.3, k * 0.36, -0.06, -0.12, 0.42));
  const bare = (l: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(l.map((g) => {
    const m = g.index ? g.toNonIndexed() : g;
    m.deleteAttribute('uv');
    return m;
  }), false)!;
  return { paint: bare(parts), dark: bare(arms) };
}

/** Its wheel: a Pirelli, a white disc set deep, six black double spokes, black hub. Axle along x, outer face to `side`; coloured by the corner. */
export function roadsterWheel(side: 1 | -1): THREE.BufferGeometry {
  const r = ROADSTER.wheelR, w = ROADSTER.wheelW, parts: THREE.BufferGeometry[] = [];
  const tint = (g: THREE.BufferGeometry, hex: number): void => {
    const m = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex), a = new Float32Array(m.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
    m.deleteAttribute('uv');
    m.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(m);
  };
  const lathe = (pts: readonly P2[], seg: number): THREE.BufferGeometry => {
    const g = new THREE.LatheGeometry(pts.map(([rad, x]) => new THREE.Vector2(rad, x)), seg);
    g.rotateZ(-Math.PI / 2);
    return g;
  };
  const rim = r * 0.76;
  tint(lathe([[rim, w / 2 - 0.02], [rim + 0.02, w / 2 - 0.004], [r - 0.02, w / 2 - 0.012], [r, w / 2 - 0.04], [r, -w / 2 + 0.04], [r - 0.02, -w / 2 + 0.012], [rim, -w / 2]].map(([a, b]): P2 => [a, b]).reverse(), 30), 0x131417);
  tint(lathe([[0.001, w / 2 - 0.075], [rim * 0.55, w / 2 - 0.07], [rim * 0.94, w / 2 - 0.035], [rim, w / 2 - 0.02]].map(([a, b]): P2 => [a, b]).reverse(), 30), 0xe2e4e8);
  const back = new THREE.CircleGeometry(rim, 20);
  back.rotateY(-Math.PI / 2);
  back.translate(-w / 2 + 0.03, 0, 0);
  tint(back, 0x2a2c30);
  for (let i = 0; i < 6; i++) for (const k of [1, -1]) {
    const s = new THREE.BoxGeometry(0.03, rim * 0.94, 0.026);
    s.translate(0, rim * 0.5, k * 0.022);
    s.rotateX((i / 6) * Math.PI * 2);
    s.translate(w / 2 - 0.036, 0, 0);
    tint(s, 0x101115);
  }
  const hub = new THREE.CylinderGeometry(0.05, 0.05, 0.05, 14);
  hub.rotateZ(Math.PI / 2);
  hub.translate(w / 2 - 0.035, 0, 0);
  tint(hub, 0x101115);
  const g = mergeGeometries(parts, false)!;
  if (side < 0) g.rotateY(Math.PI);
  return g;
}

/** Where the gas comes out, in the car's space, and the way it blows: four behind, four down behind the wheels, two at the nose. */
export const THRUSTERS: ReadonlyArray<{ at: P3; way: P3; kind: 'push' | 'lift' | 'yaw' }> = [
  ...ROADSTER_NOZZLES.map((x) => ({ at: [x, 0.495, -2.12] as P3, way: [0, 0, -1] as P3, kind: 'push' as const })),
  ...[[0.82, 0.9], [-0.82, 0.9], [0.82, -1.92], [-0.82, -1.92]].map(([x, z]) => ({ at: [x, 0.16, z] as P3, way: [0, -1, 0] as P3, kind: 'lift' as const })),
  { at: [0.8, 0.36, 1.98], way: [1, 0, 0], kind: 'yaw' }, { at: [-0.8, 0.36, 1.98], way: [-1, 0, 0], kind: 'yaw' },
];
