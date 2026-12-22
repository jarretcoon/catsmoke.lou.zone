// The close-up car bodies: what a parked or passing car looks like from a few metres off, in place of the far extrusion (farCars.ts).
// A body is lofted along the car: a cross-section with a rounded shoulder at every station gives a curved hood, flanks and deck; the
// glasshouse leans in towards the roof and its glass is see-through over seats and a dash; the arches are cut round real wheels.
// Three geometries a kind, so a whole street of one kind is three instanced draws: the paint (tinted per car), everything else that is
// solid (tyres, rims, lamps, plates, shut lines, the cabin) in vertex colours, and the glass.
// Each faces +z with its wheels on y = 0 and keeps the far model's footprint, so nothing jumps when one is swapped for the other.
// Proportions follow a mid-size saloon, a two-row SUV, a high-roof delivery van and a crew-cab pickup. No badges.
import * as THREE from 'three';
import type { LampSpot } from './lifeMath.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type P2 = readonly [number, number]; // [z, y]

export interface BodySpec {
  name: string;
  /** Widest half width, metres. */
  half: number;
  /** z of the front and rear axles, the tyres' radius and width, and x of a wheel's middle. */
  axles: readonly [number, number];
  wheelR: number;
  wheelW: number;
  track: number;
  /** Underside of the body between the wheels. */
  sill: number;
  /** The top of the lower body from the tail to the nose: deck, waist, cowl, hood, as [z, y] with z rising. */
  top: readonly P2[];
  /** The glasshouse on the waist: rear foot, rear of the roof, front of the roof, foot of the windscreen. */
  cab: { rb: P2; rt: P2; ft: P2; fb: P2 };
  /** Half width of the roof. */
  roofHalf: number;
  /** Side glass runs from here forwards; behind it the glasshouse is painted panel (a van's load space). */
  glassFrom: number;
  /** z of the middle pillars, and of the door shut lines. */
  pillars: readonly number[];
  doors: readonly number[];
  /** An open load bed: everything behind `to` is a rail round a floor at `floor`. */
  bed?: { to: number; floor: number };
}

export const BODIES: readonly BodySpec[] = [
  {
    name: 'saloon',
    half: 0.92,
    axles: [1.4, -1.38],
    wheelR: 0.33,
    wheelW: 0.23,
    track: 0.79,
    sill: 0.24,
    top: [[-2.22, 0.9], [-2.0, 1.01], [-1.45, 1.04], [-0.9, 1.0], [0.0, 0.98], [0.95, 0.96], [1.5, 0.93], [2.05, 0.87], [2.25, 0.76]],
    cab: { rb: [-1.55, 1.0], rt: [-0.78, 1.44], ft: [0.28, 1.46], fb: [1.12, 0.95] },
    roofHalf: 0.6,
    glassFrom: -2,
    pillars: [-0.12],
    doors: [0.98, -0.12, -1.08],
  },
  {
    name: 'SUV',
    half: 0.98,
    axles: [1.44, -1.44],
    wheelR: 0.38,
    wheelW: 0.26,
    track: 0.84,
    sill: 0.34,
    top: [[-2.33, 1.12], [-2.2, 1.18], [-1.2, 1.18], [0.0, 1.14], [1.1, 1.13], [1.7, 1.11], [2.18, 1.05], [2.35, 0.94]],
    cab: { rb: [-2.3, 1.14], rt: [-2.02, 1.72], ft: [0.42, 1.74], fb: [1.26, 1.11] },
    roofHalf: 0.72,
    glassFrom: -3,
    pillars: [-0.1, -1.22],
    doors: [1.08, -0.1, -1.16],
  },
  {
    name: 'van',
    half: 1.01,
    axles: [1.7, -1.55],
    wheelR: 0.37,
    wheelW: 0.25,
    track: 0.88,
    sill: 0.36,
    top: [[-2.66, 1.3], [-2.6, 1.34], [0.0, 1.34], [1.6, 1.34], [2.0, 1.3], [2.48, 1.17], [2.66, 1.0]],
    cab: { rb: [-2.66, 1.32], rt: [-2.6, 2.46], ft: [1.02, 2.47], fb: [2.0, 1.28] },
    roofHalf: 0.9,
    glassFrom: 0.62,
    pillars: [],
    doors: [1.78, 0.6, -0.7],
  },
  {
    name: 'pickup',
    half: 1.02,
    axles: [1.85, -1.75],
    wheelR: 0.42,
    wheelW: 0.28,
    track: 0.87,
    sill: 0.46,
    top: [[-2.75, 1.38], [-0.82, 1.38], [0.0, 1.34], [1.15, 1.37], [1.9, 1.39], [2.6, 1.37], [2.75, 1.3]], // a tall, blunt hood
    cab: { rb: [-0.76, 1.34], rt: [-0.66, 1.94], ft: [0.48, 1.96], fb: [1.24, 1.3] },
    roofHalf: 0.76,
    glassFrom: -3,
    pillars: [0.06],
    doors: [1.12, 0.06, -0.72],
    bed: { to: -0.82, floor: 0.98 },
  },
];

const C = {
  tyre: 0x0e0f11,
  rim: 0xb9bec6,
  plastic: 0x15171a,
  chrome: 0xcfd3d8,
  head: 0xeef3f8,
  tail: 0xb5121a,
  amber: 0xd8861c,
  plate: 0xeceef0,
  ink: 0x1d3f7a,
  seat: 0x34373d,
  shut: 0x050607,
};

/** y of a rising-z polyline at z (clamped to its ends). */
function along(line: readonly P2[], z: number): number {
  if (z <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) {
    const [az, ay] = line[i - 1];
    const [bz, by] = line[i];
    if (z <= bz) return ay + ((by - ay) * (z - az)) / (bz - az || 1);
  }
  return line[line.length - 1][1];
}

const tailZ = (s: BodySpec): number => s.top[0][0];
const noseZ = (s: BodySpec): number => s.top[s.top.length - 1][0];

/** Half width in plan at z: full in the middle, the corners rounded off over the last 0.45 m. */
function halfAt(s: BodySpec, z: number): number {
  const d = Math.min(z - tailZ(s), noseZ(s) - z);
  const t = Math.max(0, 1 - d / 0.45);
  return s.half * (1 - 0.14 * t * t);
}

/** The underside at z: the sill, lifted over each wheel in an arch a little bigger than the tyre. */
function bottomAt(s: BodySpec, z: number): number {
  let y = s.sill;
  const r = s.wheelR + 0.07;
  for (const za of s.axles) {
    const dz = z - za;
    if (Math.abs(dz) < r) y = Math.max(y, s.wheelR + Math.sqrt(r * r - dz * dz));
  }
  // the bumpers tuck under at the two ends
  const end = Math.min(z - tailZ(s), noseZ(s) - z);
  return end < 0.18 ? Math.max(y, s.sill + (0.18 - end) * 0.7) : y;
}

function stations(s: BodySpec): number[] {
  const zs = new Set<number>(s.top.map((p) => p[0]));
  for (const za of s.axles) for (let k = -6; k <= 6; k++) zs.add(za + (s.wheelR + 0.07) * Math.sin((k * Math.PI) / 12));
  for (const d of [0.05, 0.12, 0.2, 0.32]) zs.add(tailZ(s) + d).add(noseZ(s) - d);
  if (s.bed) zs.add(s.bed.to - 0.02).add(s.bed.to + 0.02); // the step where the bed ends
  return [...zs].filter((z) => z >= tailZ(s) && z <= noseZ(s)).sort((a, b) => a - b).filter((z, i, a) => i === 0 || z - a[i - 1] > 0.015);
}

/**
 * The right half of the cross-section at z, from under the car round the flank to the middle of the hood: [x, y]. In a load bed the
 * last points go over the rail and down to the floor instead.
 */
function section(s: BodySpec, z: number, open = !!s.bed && z < s.bed.to): Array<[number, number]> {
  const w = halfAt(s, z);
  const top = along(s.top, z);
  const bot = Math.min(bottomAt(s, z), top - 0.1);
  const h = top - bot;
  const flank: Array<[number, number]> = [
    [w * 0.8, bot],
    [w * 0.965, bot + Math.min(0.05, h * 0.2)],
    [w, bot + h * 0.45],
    [w * 0.985, top - Math.min(0.14, h * 0.35)],
  ];
  if (open && s.bed) return [...flank, [w * 0.93, top], [w * 0.84, s.bed.floor], [0, s.bed.floor]];
  return [
    ...flank,
    [w * 0.92, top - 0.025],
    [w * 0.6, top + 0.012],
    [0, top + 0.03],
  ];
}

/** An indexed surface through rows of points (each row the same length); `flip` turns it to face the other way. */
function sheet(rows: ReadonlyArray<ReadonlyArray<readonly [number, number, number]>>, flip = false): THREE.BufferGeometry {
  const n = rows[0].length;
  const pos: number[] = [];
  for (const row of rows) for (const p of row) pos.push(...p);
  const idx: number[] = [];
  for (let r = 0; r + 1 < rows.length; r++) {
    for (let i = 0; i + 1 < n; i++) {
      const a = r * n + i;
      const b = a + 1;
      const c = a + n;
      const d = c + 1;
      if (flip) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A flat polygon (a fan from its middle) facing the way its points run counter-clockwise. */
function fan(pts: ReadonlyArray<readonly [number, number, number]>): THREE.BufferGeometry {
  const mid: [number, number, number] = [0, 0, 0];
  for (const p of pts) for (let k = 0; k < 3; k++) mid[k] += p[k] / pts.length;
  const pos: number[] = [...mid];
  for (const p of pts) pos.push(...p);
  const idx: number[] = [];
  for (let i = 0; i < pts.length; i++) idx.push(0, i + 1, ((i + 1) % pts.length) + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function paintParts(s: BodySpec): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const zs = stations(s);
  for (const k of [1, -1]) {
    const rows = zs.map((z) => section(s, z).map(([x, y]) => [k * x, y, z] as const));
    parts.push(sheet(rows, k < 0));
  }
  // nose and tail faces
  for (const [z, face] of [[noseZ(s), 1], [tailZ(s), -1]] as const) {
    const half = section(s, z, false); // the tailgate closes the bed
    const ring = [...half.map(([x, y]) => [x, y, z] as const), ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y, z] as const)];
    parts.push(fan(face > 0 ? ring : [...ring].reverse()));
  }
  // the inside of the tailgate, seen over the rail
  if (s.bed) {
    const x = halfAt(s, tailZ(s) + 0.08) * 0.86, z = tailZ(s) + 0.08, top = along(s.top, z);
    parts.push(fan([[-x, s.bed.floor, z], [x, s.bed.floor, z], [x, top, z], [-x, top, z]]));
  }
  // the roof, crowned
  const { rt, ft } = s.cab;
  const roof = [0, 0.15, 0.5, 0.85, 1].map((t) => {
    const z = rt[0] + (ft[0] - rt[0]) * t;
    const y = rt[1] + (ft[1] - rt[1]) * t + Math.sin(Math.PI * t) * 0.02;
    const r = s.roofHalf;
    return [[r, y - 0.045], [r * 0.9, y - 0.005], [r * 0.5, y + 0.012], [0, y + 0.018], [-r * 0.5, y + 0.012], [-r * 0.9, y - 0.005], [-r, y - 0.045]].map(([x, yy]) => [x, yy, z] as const);
  });
  parts.push(sheet(roof));
  if (s.glassFrom > s.cab.rb[0]) {
    // a van's back doors, up to the roof
    const { rb } = s.cab;
    const low = halfAt(s, rb[0]) * 0.9;
    parts.push(fan([[-low, rb[1] - 0.03, rb[0]], [-s.roofHalf, rt[1] - 0.045, rt[0]], [s.roofHalf, rt[1] - 0.045, rt[0]], [low, rb[1] - 0.03, rb[0]]]));
  }
  // pillars, the painted rear quarter of a van, and the mirrors' shells
  const { rb, fb } = s.cab;
  for (const k of [1, -1]) {
    parts.push(bar(wall(s, k, fb[0], 0), wall(s, k, ft[0], 1), 0.065));
    parts.push(bar(wall(s, k, rb[0], 0), wall(s, k, rt[0], 1), 0.09));
    parts.push(bar(wall(s, k, rt[0], 1), wall(s, k, ft[0], 1), 0.06));
    if (s.glassFrom > rb[0]) {
      const q = [wall(s, k, rb[0], 0), wall(s, k, s.glassFrom, 0), wall(s, k, s.glassFrom, 1), wall(s, k, rt[0], 1)].map((p) => [p.x, p.y, p.z] as const);
      parts.push(fan(k > 0 ? [...q].reverse() : q));
    }
    parts.push(new THREE.BoxGeometry(0.22, 0.13, 0.085).translate(k * (s.half + 0.1), along(s.top, fb[0] - 0.14) + 0.11, fb[0] - 0.14));
  }
  return parts;
}

/** A point of the glasshouse's side wall: at the waist (up = 0) or the roof edge (up = 1). */
function wall(s: BodySpec, k: number, z: number, up: 0 | 1): THREE.Vector3 {
  if (up) {
    const { rt, ft } = s.cab;
    const t = Math.min(1, Math.max(0, (z - rt[0]) / (ft[0] - rt[0])));
    return new THREE.Vector3(k * s.roofHalf, rt[1] + (ft[1] - rt[1]) * t - 0.045, z);
  }
  return new THREE.Vector3(k * (halfAt(s, z) * 0.9), along(s.top, z) - 0.03, z);
}

/** A square bar from a to b, `w` thick. */
function bar(a: THREE.Vector3, b: THREE.Vector3, w: number): THREE.BufferGeometry {
  const d = b.clone().sub(a);
  const g = new THREE.BoxGeometry(w * 0.55, w, d.length() + w * 0.5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

function glassParts(s: BodySpec): THREE.BufferGeometry[] {
  const { rb, rt, ft, fb } = s.cab;
  const parts: THREE.BufferGeometry[] = [];
  for (const k of [1, -1]) {
    const front = Math.max(rb[0], s.glassFrom);
    const q = [wall(s, k, front, 0), wall(s, k, fb[0], 0), wall(s, k, ft[0], 1), wall(s, k, Math.max(rt[0], s.glassFrom), 1)].map((p) => [p.x - k * 0.012, p.y, p.z] as const);
    parts.push(fan(k > 0 ? [...q].reverse() : q));
  }
  // the windscreen and the rear window, bowed out a little
  const pane = (low: P2, high: P2, lowHalf: number, face: number): THREE.BufferGeometry =>
    sheet(
      [0, 0.5, 1].map((t) => {
        const z = low[0] + (high[0] - low[0]) * t + face * Math.sin(Math.PI * t) * 0.025;
        const y = low[1] - 0.03 + (high[1] - 0.045 - (low[1] - 0.03)) * t;
        const w = lowHalf + (s.roofHalf - lowHalf) * t;
        return [-1, -0.5, 0, 0.5, 1].map((u) => [u * w, y, z + face * (1 - u * u) * 0.035] as const);
      }),
      face < 0,
    );
  parts.push(pane(fb, ft, halfAt(s, fb[0]) * 0.9, 1));
  if (s.glassFrom < rb[0]) parts.push(pane(rb, rt, halfAt(s, rb[0]) * 0.9, -1)); // a van's back is doors
  return parts;
}

function coloured(g: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  const n = out.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(a, 3));
  out.deleteAttribute('uv');
  return out;
}

function detailParts(s: BodySpec): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const put = (color: number, g: THREE.BufferGeometry): void => void parts.push(coloured(g, color));
  const box = (color: number, w: number, h: number, d: number, x: number, y: number, z: number): void => put(color, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const R = s.wheelR;
  const W = s.wheelW;

  // wheels: a rounded tyre, a dished alloy with five spokes and a hub; the dark well behind each
  const tread = [[R * 0.6, -W / 2], [R * 0.9, -W / 2], [R, -W * 0.28], [R, W * 0.28], [R * 0.9, W / 2], [R * 0.6, W / 2]].map(([r, x]) => new THREE.Vector2(r, x));
  for (const za of s.axles) {
    for (const k of [1, -1]) {
      put(C.tyre, new THREE.LatheGeometry(tread, 16).rotateZ(-Math.PI / 2).translate(k * s.track, R, za));
      const face = k * (s.track + W / 2 - 0.035);
      put(C.plastic, new THREE.CircleGeometry(R * 0.62, 16).rotateY((k * Math.PI) / 2).translate(face, R, za));
      put(C.rim, new THREE.RingGeometry(R * 0.5, R * 0.62, 16).rotateY((k * Math.PI) / 2).translate(face + k * 0.012, R, za));
      for (let i = 0; i < 5; i++) {
        const spoke = new THREE.BoxGeometry(0.014, R * 0.52, R * 0.13).translate(0, R * 0.27, 0).rotateX((i * 2 * Math.PI) / 5);
        put(C.rim, spoke.translate(face + k * 0.012, R, za));
      }
      put(C.chrome, new THREE.CylinderGeometry(R * 0.13, R * 0.13, 0.03, 8).rotateZ(Math.PI / 2).translate(face + k * 0.02, R, za));
      put(C.shut, new THREE.BoxGeometry(0.06, R * 1.9 - s.sill, R * 2.1).translate(k * (s.track - W / 2 - 0.05), (R * 1.9 + s.sill) / 2, za));
    }
  }
  // the floor, and the dark skirt along the sills
  const floor = s.sill + 0.04;
  box(C.plastic, s.half * 1.55, 0.04, noseZ(s) - tailZ(s) - 0.5, 0, floor, (noseZ(s) + tailZ(s)) / 2);
  const between = [s.axles[1] + R + 0.08, s.axles[0] - R - 0.08];
  for (const k of [1, -1]) box(C.plastic, 0.03, 0.11, between[1] - between[0], k * (s.half * 0.975), s.sill + 0.08, (between[0] + between[1]) / 2);

  // the cabin: a dash under the windscreen, a wheel, two seats with headrests and a bench behind
  const { fb, ft } = s.cab;
  const waist = along(s.top, 0);
  box(C.plastic, s.half * 1.6, 0.12, 0.28, 0, waist - 0.05, fb[0] - 0.22);
  put(C.plastic, new THREE.TorusGeometry(0.17, 0.022, 5, 12).rotateX(-0.45).translate(0.38, waist + 0.07, fb[0] - 0.5));
  for (const x of [-0.4, 0.4]) {
    const z = Math.min(ft[0] - 0.35, fb[0] - 1.05);
    box(C.seat, 0.46, 0.55, 0.14, x, waist + 0.06, z);
    box(C.seat, 0.24, 0.16, 0.1, x, waist + 0.42, z);
  }
  if (s.glassFrom < s.cab.rb[0]) box(C.seat, s.half * 1.5, 0.45, 0.16, 0, waist + 0.02, s.cab.rt[0] + 0.3);
  else box(C.seat, s.half * 1.7, s.cab.rt[1] - floor - 0.3, 0.05, 0, (s.cab.rt[1] + floor) / 2, s.glassFrom - 0.05); // the van's bulkhead

  // shut lines down each flank, a handle a door, and the chrome under the side glass
  for (const k of [1, -1]) {
    for (const z of s.doors) {
      const pts = section(s, z).slice(1, 5);
      for (let i = 0; i + 1 < pts.length; i++) {
        put(C.shut, bar(new THREE.Vector3(k * (pts[i][0] + 0.004), pts[i][1], z), new THREE.Vector3(k * (pts[i + 1][0] + 0.004), pts[i + 1][1], z), 0.014));
      }
    }
    for (const z of s.pillars) put(C.plastic, bar(wall(s, k, z, 0), wall(s, k, z, 1), 0.085));
    // the dark trim round each wheel arch
    for (const za of s.axles) put(C.plastic, new THREE.TorusGeometry(R + 0.085, 0.028, 4, 14, Math.PI).rotateY(Math.PI / 2).translate(k * (halfAt(s, za) - 0.012), R, za));
    for (const z of s.doors.slice(1)) box(C.chrome, 0.03, 0.035, 0.17, k * (halfAt(s, z + 0.2) + 0.004), along(s.top, z + 0.2) - 0.17, z + 0.2);
    put(C.chrome, bar(wall(s, k, Math.max(s.cab.rb[0], s.glassFrom), 0), wall(s, k, s.cab.fb[0], 0), 0.022));
    box(C.plastic, 0.12, 0.035, 0.05, k * (s.half + 0.015), along(s.top, fb[0] - 0.14) + 0.07, fb[0] - 0.14); // the mirror's stalk
  }

  // the face and the tail: lamps wrapped to the corners, grille, bumpers, plates
  for (const [z, face] of [[noseZ(s), 1], [tailZ(s), -1]] as const) {
    const top = along(s.top, z);
    const w = halfAt(s, z);
    const low = s.sill + 0.2;
    box(C.plastic, w * 1.92, 0.17, 0.07, 0, low - 0.02, z - face * 0.012);
    for (const k of [1, -1]) {
      if (face > 0) {
        box(C.head, 0.38, 0.085, 0.05, k * (w - 0.25), top - 0.09, z - 0.006);
        box(C.amber, 0.07, 0.085, 0.05, k * (w - 0.03), top - 0.09, z - 0.02);
      } else {
        box(C.tail, 0.3, 0.14, 0.05, k * (w - 0.2), top - 0.14, z + 0.008);
      }
    }
    if (face > 0) {
      const gh = Math.max(0.16, top - low - 0.2);
      box(C.shut, w * 1.02, gh, 0.03, 0, top - 0.14 - gh / 2, z + 0.002);
      for (let i = 0; i < 3; i++) box(C.chrome, w * (0.98 - i * 0.08), 0.016, 0.036, 0, top - 0.15 - (gh * i) / 3, z + 0.004);
    }
    const py = face > 0 ? low : top - 0.34;
    box(C.plate, 0.36, 0.17, 0.02, 0, py, z + face * 0.03);
    box(C.ink, 0.28, 0.055, 0.008, 0, py - 0.005, z + face * 0.044);
  }
  return parts;
}

function merged(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  for (const p of parts) p.deleteAttribute('uv');
  const g = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return g;
}

/**
 * Where traffic's lit lamps go on one close body (realTraffic.ts): the turn signal's shape (0.2 by 0.15 by 0.1 m, at the origin) on
 * the left side, front and rear, and the two-lamp shape of westKit.ts getCarGeos (0.34 by 0.14 by 0.08 m at x 0.62, y 0.62, z 2.26)
 * for the headlamps and, turned round, the tail lamps. Each sits on the body's own lamp (detailParts).
 */
export function lampSpots(look: number): { turnFront: LampSpot; turnRear: LampSpot; head: LampSpot; tail: LampSpot } {
  const s = BODIES[look];
  const nose = noseZ(s), tail = tailZ(s);
  const wn = halfAt(s, nose), wt = halfAt(s, tail);
  const yn = along(s.top, nose) - 0.09, yt = along(s.top, tail) - 0.14;
  const turn = [0, 0, 0] as const, pair = [0, 0.62, 2.26] as const;
  return {
    turnFront: { from: turn, to: [wn - 0.033, yn, nose - 0.02], scale: [0.38, 0.6, 0.56] },
    turnRear: { from: turn, to: [wt - 0.092, yt, tail + 0.008], scale: [0.4, 0.97, 0.56] },
    head: { from: pair, to: [0, yn, nose - 0.006], scale: [(wn - 0.06) / 0.79, 0.64, 0.7] },
    tail: { from: pair, to: [0, yt, -tail - 0.008], scale: [(wt - 0.05) / 0.79, 1, 0.7] },
  };
}

/** The three geometries of one body (an index into BODIES). The caller owns them. */
export function carShape(look: number): { paint: THREE.BufferGeometry; detail: THREE.BufferGeometry; glass: THREE.BufferGeometry } {
  const s = BODIES[look];
  return { paint: merged(paintParts(s)), detail: merged(detailParts(s)), glass: merged(glassParts(s)) };
}
