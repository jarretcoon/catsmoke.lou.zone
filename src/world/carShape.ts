// The close-up car bodies: what a parked or passing car looks like from a few metres off, in place of the far extrusion (farCars.ts).
// A body is lofted along the car: a cross-section with a waist line and a rounded shoulder at every station gives a curved hood, flanks and
// deck, the fenders swell over the wheels, and the nose and tail are rounded off. The glasshouse is one smooth shell from the foot of the rear
// window over the roof to the foot of the windscreen: its cells are paint or glass, so pillars, roof rails and panes share one curve.
// Three geometries a kind: the paint (tinted per car), everything else that is solid (tyres, rims, lamps, plates, shut lines) in
// vertex colours, and the glass. The street draws them as one, its glass solid with the sky in it (nearBodies.ts), so there is no cabin.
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
  /** How far in from the flank the glasshouse stands at the waist (1 = flush), how round its corners are, and how wide its rear pillar is. */
  waist: number;
  round: number;
  rear: number;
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
    waist: 0.93,
    round: 0.34,
    rear: 0.36,
  },
  {
    name: 'SUV',
    half: 0.98,
    axles: [1.44, -1.44],
    wheelR: 0.38,
    wheelW: 0.26,
    track: 0.84,
    sill: 0.34,
    top: [[-2.33, 1.12], [-2.2, 1.18], [-1.2, 1.18], [0.0, 1.15], [1.1, 1.15], [1.7, 1.14], [2.16, 1.1], [2.35, 1.02]],
    cab: { rb: [-2.3, 1.14], rt: [-2.02, 1.72], ft: [0.42, 1.74], fb: [1.26, 1.11] },
    roofHalf: 0.72,
    glassFrom: -3,
    pillars: [-0.1, -1.22],
    doors: [1.08, -0.1, -1.16],
    waist: 0.95,
    round: 0.26,
    rear: 0.2,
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
    roofHalf: 0.93,
    glassFrom: 0.62,
    pillars: [],
    doors: [1.78, 0.6, -0.7],
    waist: 0.985,
    round: 0.3,
    rear: 0.1,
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
    waist: 0.94,
    round: 0.16,
    rear: 0.1,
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
  shut: 0x050607,
};
const GLASS_BACK = 0x1c2833; // the small windows in a van's back doors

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

/** Half width in plan at z: full in the middle, the corners rounded off over the last 0.55 m, the flank drawn in a finger between the wheels. */
function halfAt(s: BodySpec, z: number): number {
  const d = Math.min(z - tailZ(s), noseZ(s) - z);
  const t = Math.max(0, 1 - d / 0.55);
  const swell = Math.max(...s.axles.map((a) => Math.max(0, 1 - Math.abs(z - a) / (s.wheelR + 0.34))));
  return s.half * (0.978 + 0.022 * Math.min(1, swell * 1.8) - 0.17 * t * t * t);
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
  const line = top - Math.min(0.2, h * 0.4); // the crease that runs from the head lamp to the tail lamp
  const flank: Array<[number, number]> = [
    [w * 0.8, bot],
    [w * 0.965, bot + Math.min(0.05, h * 0.14)],
    [w * 0.982, bot + (line - bot) * 0.45],
    [w * 0.976, bot + (line - bot) * 0.8],
    [w, line - Math.min(0.012, h * 0.03)],
    [w * 0.996, line + Math.min(0.02, h * 0.05)],
    [w * 0.968, top - Math.min(0.075, h * 0.17)],
  ];
  if (open && s.bed) return [...flank, [w * 0.93, top], [w * 0.86, top - 0.01], [w * 0.84, s.bed.floor], [0, s.bed.floor]];
  return [
    ...flank,
    [w * 0.91, top - 0.022],
    [w * 0.74, top + 0.004],
    [w * 0.5, top + 0.024],
    [0, top + 0.032],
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
  const nor = g.attributes.normal; // where rows meet in a line there is no face to take one from
  for (let i = 0; i < nor.count; i++) if (Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i)) < 0.5) nor.setXYZ(i, 0, 1, 0);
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

/** The glasshouse's outline seen from the side, from the foot of the rear window over the roof to the foot of the windscreen: [z, y], corners rounded. */
function cabLine(s: BodySpec): P2[] {
  const { rb, rt, ft, fb } = s.cab;
  const mix = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const far = (a: P2, b: P2): number => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const corner = (a: P2, at: P2, b: P2): P2[] => {
    const from = mix(at, a, Math.min(0.45, s.round / far(at, a))), to = mix(at, b, Math.min(0.45, s.round / far(at, b)));
    return [0, 0.25, 0.5, 0.75, 1].map((t) => mix(mix(from, at, t), mix(at, to, t), t));
  };
  const out: P2[] = [rb, mix(rb, rt, 0.12), mix(rb, rt, 0.35), ...corner(rb, rt, ft), mix(rt, ft, 0.5), ...corner(rt, ft, fb), mix(ft, fb, 0.62), mix(ft, fb, 0.86), fb];
  return out.map(([z, y]): P2 => [z, y + 0.015 * Math.sin(Math.PI * Math.min(1, Math.max(0, (z - rt[0]) / (ft[0] - rt[0]))))]).sort((a, b) => a[0] - b[0]);
}

/** Half width of the glasshouse at height y over z: from its waist to the roof's edge, bowed out a little. */
function cabHalf(s: BodySpec, z: number, y: number): number {
  const low = along(s.top, z) - 0.03, high = (s.cab.rt[1] + s.cab.ft[1]) / 2;
  const t = Math.min(1, Math.max(0, (y - low) / (high - low)));
  const foot = halfAt(s, z) * s.waist;
  return foot + (s.roofHalf - foot) * t + 0.03 * Math.sin(Math.PI * t);
}

/** The stations of the glasshouse: its outline's own, and the edges of its side windows, so a pane ends where its pillar begins. */
function cabStations(s: BodySpec): { line: P2[]; zs: number[]; back: number } {
  const line = cabLine(s);
  const back = Math.max(s.glassFrom, s.cab.rb[0] + s.rear); // the side glass runs from here forwards
  const zs = new Set(line.map((p) => p[0]));
  zs.add(back);
  for (const p of s.pillars) zs.add(p - 0.045).add(p + 0.045);
  return { line, zs: [...zs].filter((z) => z >= s.cab.rb[0] && z <= s.cab.fb[0]).sort((a, b) => a - b).filter((z, i, a) => i === 0 || z - a[i - 1] > 0.006), back };
}

/** The shell of the glasshouse, its cells sorted: paint, glass, and the black of the pillars between two panes. */
function shell(s: BodySpec): { paint: THREE.BufferGeometry; glass: THREE.BufferGeometry; black: THREE.BufferGeometry } {
  const { line, zs, back } = cabStations(s);
  const rows = zs.map((z) => {
    const low = along(s.top, z) - 0.03, high = Math.max(low + 0.004, along(line, z) - 0.05);
    const sill = Math.min(high, low + 0.045), head = Math.max(sill, high - 0.06);
    const side = [low, sill, (sill + head) / 2, head, high].map((y) => [cabHalf(s, z, y), y, z] as [number, number, number]);
    const edge = side[4][0], y = high + 0.05;
    const over: [number, number, number][] = [[edge - 0.022, y - 0.02, z], [edge - 0.07, y - 0.004, z], [edge * 0.55, y + 0.016, z], [0, y + 0.024, z]];
    const half = [...side, ...over];
    return [...half, ...half.slice(0, -1).reverse().map(([x, yy, zz]) => [-x, yy, zz] as [number, number, number])];
  });
  const whole = sheet(rows);
  const n = rows[0].length;
  const lists: Record<'paint' | 'glass' | 'black', number[]> = { paint: [], glass: [], black: [] };
  const idx = whole.index!;
  const { rb, rt, ft, fb } = s.cab;
  for (let r = 0; r + 1 < rows.length; r++) {
    const z = (zs[r] + zs[r + 1]) / 2;
    const tall = Math.min(rows[r][4][1] - rows[r][0][1], rows[r + 1][4][1] - rows[r + 1][0][1]);
    for (let i = 0; i + 1 < n; i++) {
      const cell = Math.min(i, n - 2 - i); // 0 the belt, 1 and 2 the side panes, 3 the rail, 4 and 5 the rounded edge, 6 and 7 the top
      let to: keyof typeof lists = 'paint';
      if (cell === 1 || cell === 2) {
        if (z > back && tall > 0.1) to = s.pillars.some((p) => Math.abs(z - p) < 0.045) ? 'black' : 'glass';
      } else if (cell >= 6) {
        const y = (along(line, zs[r]) + along(line, zs[r + 1])) / 2;
        if (z > (ft[0] + fb[0]) / 2 || (z > ft[0] - 0.05 && y < ft[1] - 0.035)) to = 'glass';
        else if (s.glassFrom < rb[0] && z < (rt[0] + ft[0]) / 2 && y < rt[1] - 0.05 && y > rb[1] + (rt[1] - rb[1]) * 0.09) to = 'glass';
      }
      const at = (r * (n - 1) + i) * 6;
      for (let k = 0; k < 6; k++) lists[to].push(idx.getX(at + k));
    }
  }
  const part = (list: number[]): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    // only the corners this part uses
    const used = new Map<number, number>(), pos: number[] = [], nor: number[] = [], own: number[] = [];
    const p = whole.attributes.position, q = whole.attributes.normal;
    for (const i of list) {
      if (!used.has(i)) {
        used.set(i, used.size);
        pos.push(p.getX(i), p.getY(i), p.getZ(i));
        nor.push(q.getX(i), q.getY(i), q.getZ(i));
      }
      own.push(used.get(i)!);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(own);
    return g;
  };
  const out = { paint: part(lists.paint), glass: part(lists.glass), black: part(lists.black) };
  whole.dispose();
  return out;
}

/** A nose or a tail: the section at the car's end, drawn in and rounded over the last few centimetres, then closed. */
function endCap(s: BodySpec, face: 1 | -1): THREE.BufferGeometry[] {
  const z = face > 0 ? noseZ(s) : tailZ(s);
  const half = section(s, z, false); // the tailgate closes the bed
  const mid = (half[0][1] + half[half.length - 1][1]) / 2;
  const ring = (by: number, out: number): Array<readonly [number, number, number]> =>
    [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y] as [number, number])].map(([x, y]) => [x * (1 - by * 0.6), mid + (y - mid) * (1 - by), z + face * out] as const);
  const rows = [ring(0, 0), ring(0.03, 0.022), ring(0.1, 0.04)];
  const last = rows[2];
  return [sheet(rows, face < 0), fan(face > 0 ? last : [...last].reverse())];
}

function paintParts(s: BodySpec): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const zs = stations(s);
  for (const k of [1, -1]) {
    const rows = zs.map((z) => section(s, z).map(([x, y]) => [k * x, y, z] as const));
    parts.push(sheet(rows, k < 0));
  }
  parts.push(...endCap(s, 1), ...endCap(s, -1));
  // the inside of the tailgate, seen over the rail
  if (s.bed) {
    const x = halfAt(s, tailZ(s) + 0.08) * 0.86, z = tailZ(s) + 0.08, top = along(s.top, z);
    parts.push(fan([[-x, s.bed.floor, z], [x, s.bed.floor, z], [x, top, z], [-x, top, z]]));
  }
  const { paint, glass, black } = shell(s);
  glass.dispose();
  black.dispose();
  parts.push(paint);
  const { rb, rt, fb } = s.cab;
  if (s.glassFrom > rb[0]) {
    // a van's back doors, up to the roof
    const low = halfAt(s, rb[0]) * s.waist, high = along(cabLine(s), rb[0]) - 0.05;
    if (rt[0] - rb[0] < 0.12) parts.push(fan([[-low, rb[1] - 0.06, rb[0] + 0.004], [-low, high, rb[0] + 0.004], [low, high, rb[0] + 0.004], [low, rb[1] - 0.06, rb[0] + 0.004]]));
  }
  // the mirrors' shells, and a fin of an aerial on the roof
  const mz = fb[0] - 0.16;
  for (const k of [1, -1]) parts.push(indexed(new THREE.SphereGeometry(1, 8, 5).scale(0.115, s.name === 'saloon' || s.name === 'SUV' ? 0.072 : 0.1, 0.06).translate(k * (s.half + 0.075), along(s.top, mz) + 0.1, mz)));
  if (!s.bed && s.glassFrom < rb[0]) parts.push(indexed(new THREE.ConeGeometry(0.05, 0.07, 4).scale(0.35, 1, 1.5).translate(0, along(cabLine(s), rt[0] + 0.22) + 0.045, rt[0] + 0.22)));
  return parts;
}

const indexed = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  return g;
};

/** A point of the glasshouse's side: at the waist, on its outside. */
function belt(s: BodySpec, k: number, z: number): THREE.Vector3 {
  const y = along(s.top, z) + 0.012;
  return new THREE.Vector3(k * (cabHalf(s, z, y) + 0.004), y, z);
}

/** A square bar from a to b, `w` thick. */
function bar(a: THREE.Vector3, b: THREE.Vector3, w: number): THREE.BufferGeometry {
  const d = b.clone().sub(a);
  const g = new THREE.BoxGeometry(w * 0.55, w, d.length() + w * 0.5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

function glassParts(s: BodySpec): THREE.BufferGeometry[] {
  const { paint, glass, black } = shell(s);
  paint.dispose();
  black.dispose();
  return [glass];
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

/** How far the rounded nose and tail reach past the last station (endCap). */
const CAP = 0.04;

/**
 * The outline of a corner in plan, from `back` metres along the flank round the end to `inner` (a part of the half width), a hair outside the paint:
 * lamps, bumpers and lips lie on it, so they wrap round the car.
 */
function corner(s: BodySpec, face: 1 | -1, back: number, inner: number, out = 0.008): Array<[x: number, z: number]> {
  const end = face > 0 ? noseZ(s) : tailZ(s), w = halfAt(s, end);
  const flank = [back, back * 0.5, back * 0.18].map((d): [number, number] => [halfAt(s, end - face * d) + out, end - face * d]);
  return [...flank, [w * 0.985 + out, end + face * 0.02], [w * 0.945 + out * 0.5, end + face * (CAP + out)], [w * inner, end + face * (CAP + out)]];
}

/** A band laid along such an outline: at each of its points from one height to another. */
function band(path: ReadonlyArray<readonly [number, number]>, k: number, face: number, low: (i: number) => number, high: (i: number) => number): THREE.BufferGeometry {
  return sheet(path.map(([x, z], i) => [[k * x, low(i), z], [k * x, high(i), z]] as const), k * face < 0);
}

function detailParts(s: BodySpec): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const put = (color: number, g: THREE.BufferGeometry): void => void parts.push(coloured(g, color));
  const box = (color: number, w: number, h: number, d: number, x: number, y: number, z: number): void => put(color, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const R = s.wheelR;
  const W = s.wheelW;
  const tough = s.name === 'SUV' || s.name === 'pickup'; // dark trim round the arches, rails or a bright bumper

  // wheels: a rounded tyre, a dished alloy with five pairs of spokes and a hub; the well behind each is lined, so no daylight shows over the tyre
  const tread = [[R * 0.7, -W / 2], [R * 0.93, -W / 2], [R, -W * 0.3], [R, W * 0.3], [R * 0.93, W / 2], [R * 0.7, W / 2]].map(([r, x]) => new THREE.Vector2(r, x));
  for (const za of s.axles) {
    for (const k of [1, -1]) {
      const side = (k * Math.PI) / 2;
      put(C.tyre, new THREE.LatheGeometry(tread, 16).rotateZ(-Math.PI / 2).translate(k * s.track, R, za));
      put(C.shut, new THREE.CircleGeometry(R * 0.72, 12).rotateY(-side).translate(k * (s.track - W / 2 + 0.01), R, za)); // the wheel's back, seen under the car
      const face = k * (s.track + W / 2 - 0.03);
      put(C.shut, new THREE.CircleGeometry(R * 0.72, 16).rotateY(side).translate(face - k * 0.012, R, za));
      put(C.rim, new THREE.RingGeometry(R * 0.62, R * 0.72, 16).rotateY(side).translate(face + k * 0.012, R, za));
      for (let i = 0; i < 10; i++) {
        const a = Math.floor(i / 2) * ((2 * Math.PI) / 5) + (i % 2 ? 0.2 : -0.2);
        const spoke = new THREE.PlaneGeometry(R * 0.1, R * 0.52).translate(0, R * 0.38, 0).rotateZ(a + (i % 2 ? -0.06 : 0.06));
        put(C.rim, spoke.rotateY(side).translate(face + k * 0.008, R, za));
      }
      put(C.rim, new THREE.CircleGeometry(R * 0.17, 8).rotateY(side).translate(face + k * 0.014, R, za));
      put(C.plastic, new THREE.CircleGeometry(R * 0.08, 6).rotateY(side).translate(face + k * 0.017, R, za));
      const r = R + 0.069;
      put(C.shut, new THREE.BoxGeometry(0.06, R + r - s.sill, R * 2.1).translate(k * (s.track - W / 2 - 0.05), (R + r + s.sill) / 2, za));
      const lining = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
        const a = (i * Math.PI) / 8;
        const [y, z] = [Math.max(s.sill, R + r * Math.sin(a)), za + r * Math.cos(a)];
        return [[k * (halfAt(s, za) * 0.97), y, z], [k * (s.track - W / 2 - 0.05), y, z]] as const;
      });
      put(C.shut, sheet(lining, k < 0));
      if (tough) {
        const wide = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
          const a = (i * Math.PI) / 8;
          return [r - 0.006, r + 0.055].map((q) => [k * (halfAt(s, za) + 0.012), Math.max(s.sill, R + q * Math.sin(a)), za + q * Math.cos(a)] as const);
        });
        put(C.plastic, sheet(wide, k < 0));
      }
    }
  }
  // the floor, and the dark skirt along the sills
  const floor = s.sill + 0.04;
  box(C.plastic, s.half * 1.55, 0.04, noseZ(s) - tailZ(s) - 0.5, 0, floor, (noseZ(s) + tailZ(s)) / 2);
  const between = [s.axles[1] + R + 0.08, s.axles[0] - R - 0.08];
  for (const k of [1, -1]) box(C.plastic, 0.03, tough ? 0.13 : 0.08, between[1] - between[0], k * (s.half * 0.955), s.sill + 0.06, (between[0] + between[1]) / 2);

  const { rb, rt, ft, fb } = s.cab;
  // the black between two side panes
  const { paint, glass, black } = shell(s);
  paint.dispose();
  glass.dispose();
  if (black.index!.count) put(C.plastic, black);
  else black.dispose();

  // shut lines down each flank, a handle a door, and the strip under the side glass
  const back = Math.max(rb[0] + s.rear, s.glassFrom);
  for (const k of [1, -1]) {
    for (const z of s.doors) {
      put(C.shut, sheet([z - 0.006, z + 0.006].map((q) => section(s, z).slice(1, 8).map(([x, y]) => [k * (x + 0.004), y, q] as const)), k < 0));
    }
    for (const z of s.doors.slice(1)) box(C.chrome, 0.028, 0.03, 0.18, k * (halfAt(s, z + 0.2) - 0.002), along(s.top, z + 0.2) - 0.13, z + 0.2);
    put(tough ? C.plastic : C.chrome, bar(belt(s, k, back), belt(s, k, fb[0] - 0.08), 0.02));
    box(C.plastic, 0.12, 0.035, 0.05, k * (s.half + 0.01), along(s.top, fb[0] - 0.16) + 0.07, fb[0] - 0.16); // the mirror's stalk
    // the edges of the hood
    const h0 = fb[0] + 0.06, h1 = noseZ(s) - 0.14;
    const seam = (z: number): THREE.Vector3 => new THREE.Vector3(k * halfAt(s, z) * 0.78, along(s.top, z) + 0.003, z);
    for (let i = 0; i < 3; i++) put(C.shut, bar(seam(h0 + ((h1 - h0) * i) / 3), seam(h0 + ((h1 - h0) * (i + 1)) / 3), 0.01));
    if (s.name === 'SUV') put(C.chrome, bar(new THREE.Vector3(k * s.roofHalf * 0.86, rt[1] + 0.045, rt[0] + 0.12), new THREE.Vector3(k * s.roofHalf * 0.86, ft[1] + 0.045, ft[0] - 0.2), 0.035)); // roof rails
    // a wiper, at rest along the foot of the windscreen
    put(C.shut, bar(new THREE.Vector3(k * 0.08, fb[1] + 0.05, fb[0] + 0.005), new THREE.Vector3(k * 0.08 + 0.5 * k, fb[1] + 0.035, fb[0] - 0.02), 0.014));
  }

  // the face and the tail: lamps wrapped round the corners in black bezels, grille, bumpers, plates
  for (const [end, face] of [[noseZ(s), 1], [tailZ(s), -1]] as const) {
    const top = along(s.top, end), w = halfAt(s, end), z = end + face * (CAP + 0.004);
    const y = top - (face > 0 ? 0.09 : 0.14);
    for (const k of [1, -1]) {
      const wrap = (c: number, reach: number, inner: number, up: number, down: number, slim: number, out: number): void => {
        const path = corner(s, face, reach, inner, out);
        const part = (i: number): number => slim + (1 - slim) * Math.min(1, i / 3);
        put(c, band(path, k, face, (i) => y - down * part(i), (i) => y + up * part(i)));
      };
      if (face > 0) {
        wrap(C.shut, 0.4, 0.55, 0.056, 0.092, 0.3, 0.006);
        wrap(C.head, 0.34, 0.6, 0.045, 0.045, 0.25, 0.011);
        wrap(C.plastic, 0.3, 0.7, -0.002, 0.012, 0.5, 0.013); // the line between its two rows
        const amber = corner(s, 1, 0.2, 0.86, 0.011);
        put(C.amber, band(amber, k, 1, () => y - 0.076, () => y - 0.05));
      } else {
        wrap(C.shut, 0.4, 0.46, 0.08, 0.08, 0.4, 0.006);
        wrap(C.tail, 0.34, 0.5, 0.07, 0.07, 0.35, 0.011);
        wrap(C.shut, 0.3, 0.56, 0.006, 0.006, 1, 0.013);
      }
      // the lip under the bumper, round the corner
      const lip = corner(s, face, Math.min(0.42, Math.abs(end - s.axles[face > 0 ? 0 : 1]) - R - 0.1), 0, 0.006);
      put(s.name === 'pickup' ? C.chrome : C.plastic, band(lip, k, face, () => s.sill + 0.03, () => s.sill + (s.name === 'pickup' ? 0.24 : 0.17)));
      if (face > 0) put(C.head, new THREE.CircleGeometry(0.045, 8).translate(k * w * 0.72, s.sill + 0.12, z + 0.012)); // fog lamps
      else if (!tough && s.glassFrom < rb[0]) put(C.chrome, new THREE.CylinderGeometry(0.038, 0.038, 0.1, 8).rotateX(Math.PI / 2).translate(k * w * 0.62, s.sill + 0.02, end)); // tail pipes
    }
    const low = s.sill + 0.2;
    if (face > 0) {
      // the grille: a dark mesh in a bright frame, wider at the top, with bars across it
      const high = top - 0.15, foot = Math.min(high - 0.12, low + (tough ? 0.08 : 0.12));
      const [a, b] = [w * (tough ? 0.5 : 0.46), w * (tough ? 0.44 : 0.36)];
      const grille = (m: number, dz: number, c: number): void => put(c, fan([[-b - m, foot - m, z + dz], [b + m, foot - m, z + dz], [a + m, high + m, z + dz], [-a - m, high + m, z + dz]]));
      grille(0.018, 0.002, C.chrome);
      grille(0, 0.006, C.shut);
      const bars = Math.max(2, Math.round((high - foot) / 0.055));
      for (let i = 1; i < bars; i++) {
        const q = i / bars;
        box(tough && i === Math.round(bars / 2) ? C.chrome : 0x4a4e55, 2 * (b + (a - b) * q), tough && i === Math.round(bars / 2) ? 0.035 : 0.01, 0.012, 0, foot + (high - foot) * q, z + 0.01);
      }
      put(C.chrome, new THREE.CircleGeometry(0.05, 10).translate(0, (foot + high) / 2 + 0.01, z + 0.02));
      // the air intake in the bumper
      box(C.shut, w * 1.1, 0.07, 0.01, 0, s.sill + 0.1, z + 0.008);
    } else {
      put(C.shut, bar(new THREE.Vector3(-w * 0.82, low + 0.02, z - 0.002), new THREE.Vector3(w * 0.82, low + 0.02, z - 0.002), 0.012)); // the foot of the lid
      if (s.name === 'saloon' || s.name === 'SUV') box(0x8a0f16, w * 1.02, 0.022, 0.01, 0, y + 0.03, z - 0.004); // a light bar from lamp to lamp
      if (s.glassFrom > rb[0]) {
        // the van's two doors: the gap between them, their windows, a handle
        const up = rt[1] - 0.1;
        box(C.shut, 0.014, up - low, 0.01, 0, (up + low) / 2, rb[0] - CAP - 0.004);
        for (const k of [1, -1]) box(GLASS_BACK, 0.56, 0.5, 0.012, k * 0.42, rt[1] - 0.5, rb[0] - 0.006);
        box(C.chrome, 0.05, 0.16, 0.02, 0.1, low + 0.42, rb[0] - CAP - 0.012);
      }
    }
    const py = face > 0 ? s.sill + 0.17 : top - 0.34;
    box(C.plate, 0.31, 0.155, 0.014, 0, py, z + face * 0.016);
    box(C.ink, 0.24, 0.05, 0.006, 0, py - 0.005, z + face * 0.026);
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
    turnFront: { from: turn, to: [wn * 0.94, yn - 0.063, nose + 0.026], scale: [0.4, 0.17, 0.5] },
    turnRear: { from: turn, to: [wt * 0.88, yt, tail - 0.028], scale: [0.4, 0.97, 0.56] },
    head: { from: pair, to: [0, yn, nose + 0.028], scale: [(wn - 0.06) / 0.79, 0.64, 0.7] },
    tail: { from: pair, to: [0, yt, -tail + 0.028], scale: [(wt - 0.05) / 0.79, 1, 0.7] },
  };
}

/** The three geometries of one body (an index into BODIES). The caller owns them. */
export function carShape(look: number): { paint: THREE.BufferGeometry; detail: THREE.BufferGeometry; glass: THREE.BufferGeometry } {
  const s = BODIES[look];
  return { paint: merged(paintParts(s)), detail: merged(detailParts(s)), glass: merged(glassParts(s)) };
}
