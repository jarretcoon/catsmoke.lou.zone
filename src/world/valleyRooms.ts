import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { Kit, additiveMat, glassMat, glowMat, vcMat } from './interiorKit';
import type { Fitout } from './newFloorKit';
import type { Px } from './themedKit';
import { uvTo } from './themedKit';
import { fixtureSpot } from './walkinFixtures';
import type { SignSheet } from './walkinKit';

/*
 * What the floors of the neighborhood casinos share (southPointInterior.ts and the others): the passage behind a front door, a long vault over the pit, a
 * roof of clay tiles over a bar, round columns, counters with windows, rows of desks for the races, lamps on wrought rings. Each room brings its own colours.
 */

/** The passage through a thick front wall: its sides, its ceiling, the mat, and two leaves of glass standing open. `edge`: the room's edge, an x for a front that
 *  looks east or west, a z for one that looks north or south (`ns`). `lean`: how far the front moves out for
 *  each metre along it, where it does not run straight. */
export function vestibule(b: WorldBuilder, k: Kit, door: { x: number; z: number; half: number; h: number }, edge: number, look: { wall: number; frame: number; mat: number }, ns = false, lean = 0): void {
  const [d, c] = ns ? [door.z, door.x] : [door.x, door.z];
  const [lo, hi] = [Math.min(d, edge), Math.max(d, edge)];
  const [m, len] = [(lo + hi) / 2, hi - lo];
  const out = d > edge ? 1 : -1;
  // (`deep`: a place on the way in, `across`: one from side to side)
  const box = (mt: THREE.Material, col: number, deep: number, y: number, across: number, l: number, h: number, w: number): void => (ns ? k.box(mt, col, across, y, deep, w, h, l) : k.box(mt, col, deep, y, across, l, h, w));
  for (const s of [-1, 1]) {
    const q = c + s * (door.half + 0.1);
    const end = d + s * lean * door.half;
    const [l0, l1] = [Math.min(end, edge), Math.max(end, edge)];
    if (ns) b.collider(q - 0.1, q + 0.1, l0, l1, 0, door.h, true);
    else b.collider(l0, l1, q - 0.1, q + 0.1, 0, door.h, true);
    box(vcMat(0.7), look.wall, (l0 + l1) / 2, door.h / 2, q, l1 - l0, door.h, 0.2);
    box(vcMat(0.35, 0.7), look.frame, end - out * 0.1, door.h / 2, q - s * 0.12, 0.16, door.h, 0.08);
    // a leaf folded back against each side
    box(glassMat(), 0xffffff, m, 1.35, q - s * 0.17, len * 0.86, 2.6, 0.03);
    for (const y of [0.08, 1, 2.66]) box(vcMat(0.35, 0.7), look.frame, m, y, q - s * 0.17, len * 0.88, 0.09, 0.05);
  }
  box(vcMat(0.7), look.wall, m, door.h + 0.06, c, len, 0.12, door.half * 2 + 0.4);
  box(glowMat(), 0xffe6bc, m, door.h - 0.01, c, len * 0.3, 0.02, door.half * 1.6);
  box(vcMat(0.95), look.mat, m, 0.02, c, len + 1.4, 0.03, door.half * 2 - 0.4);
}

/** An oval in the ceiling: its middle, half its length and half its width. */
export interface Oval { x: number; z: number; rx: number; rz: number }

/** A flat ceiling with ovals cut out of it, seen from below. */
export function openCeiling(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, holes: readonly Oval[], color: number): void {
  const s = new THREE.Shape([new THREE.Vector2(x0, z0), new THREE.Vector2(x1, z0), new THREE.Vector2(x1, z1), new THREE.Vector2(x0, z1)]);
  for (const o of holes) s.holes.push(new THREE.Path().absellipse(o.x, o.z, o.rx, o.rz, 0, Math.PI * 2, false, 0));
  // (drawn on the ground plan: a quarter turn puts its y on z, looking down)
  k.add(new THREE.ShapeGeometry(s, 24).rotateX(Math.PI / 2), vcMat(0.92), color, 0, y, 0);
}

/** The camera's lid under a ceiling that is open over some places: boxes round them. */
export function lids(b: WorldBuilder, x0: number, x1: number, z0: number, z1: number, y: number, holes: readonly Oval[]): void {
  const xs = [...new Set([x0, x1, ...holes.flatMap((o) => [o.x - o.rx, o.x + o.rx])])].filter((x) => x >= x0 && x <= x1).sort((p, q) => p - q);
  for (let i = 1; i < xs.length; i++) {
    const m = (xs[i - 1] + xs[i]) / 2;
    let at = z0;
    for (const o of holes.filter((q) => Math.abs(m - q.x) < q.rx).sort((p, q) => p.z - q.z)) {
      if (o.z - o.rz > at) b.collider(xs[i - 1], xs[i], at, o.z - o.rz, y, y + 0.4);
      at = Math.max(at, o.z + o.rz);
    }
    if (z1 > at) b.collider(xs[i - 1], xs[i], at, z1, y, y + 0.4);
  }
}

/** A shallow dome over an oval: a lit cove round its foot, then boards that run up to its middle, no two of the same shade. */
export function dome(k: Kit, o: Oval, y: number, rise: number, look: { boards: readonly number[]; cove: number; edge: number }, lamps = 10): void {
  const [N, R] = [56, 7];
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const at = (i: number, r: number): [number, number, number] => {
    const a = (i / N) * Math.PI * 2;
    return [o.x + Math.cos(a) * o.rx * r, y + 0.92 + rise * Math.sqrt(Math.max(0, 1 - r * r)), o.z + Math.sin(a) * o.rz * r];
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) {
    const [r0, r1] = [1 - j / R, 1 - (j + 1) / R];
    c.setHex(look.boards[(i * 7 + ((j * 5 + i) >> 1)) % look.boards.length]);
    // (brighter near the cove)
    const f = 1.12 - (j / R) * 0.42;
    for (const [p, q] of [[i, r0], [i + 1, r0], [i + 1, r1], [i, r0], [i + 1, r1], [i, r1]] as const) {
      pos.push(...at(p, q));
      col.push(c.r * f, c.g * f, c.b * f);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  k.painted(g, glowMat(), 0, 0, 0);
  // the edge that hangs down, the ledge with the lamps on it, the lit band behind
  const hoop = (r0: number, r1: number, y0: number, y1: number, m: THREE.Material, tint: number): void => {
    const p2: number[] = [];
    const ix: number[] = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      for (const [r, h] of [[r0, y0], [r1, y1]]) p2.push(o.x + Math.cos(a) * (o.rx + r), h, o.z + Math.sin(a) * (o.rz + r));
      if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    for (const w of [ix, ix.map((_, t) => ix[t - (t % 3) + [0, 2, 1][t % 3]])]) {
      const h = new THREE.BufferGeometry();
      h.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3));
      h.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p2.length / 3) * 2), 2));
      h.setIndex(w);
      h.computeVertexNormals();
      k.add(h, m, tint);
    }
  };
  hoop(0.02, 0.02, y - 0.24, y + 0.34, vcMat(0.7), look.edge);
  hoop(0.02, -0.55, y - 0.24, y - 0.2, vcMat(0.7), look.edge);
  hoop(-0.55, -0.55, y - 0.2, y + 0.1, vcMat(0.7), look.edge);
  hoop(0, 0, y + 0.12, y + 0.93, glowMat(), look.cove);
  for (let i = 0; i < lamps; i++) { const [lx, ly, lz] = at((i + 0.5) * (N / lamps), 0.58); k.can(lx, ly - 0.04, lz, 0.1, 0xfff0d0); }
}

/** A ball of strung crystal on a fall of threads, lit from within. `tint`: its shades. */
export function crystalBall(k: Kit, x: number, y: number, z: number, r: number, cy: number, tint: readonly number[]): void {
  const g = new THREE.IcosahedronGeometry(r, 2);
  const flat = g.index ? g.toNonIndexed() : g;
  const n = flat.attributes.position.count;
  const col = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    if (i % 3 === 0) c.setHex(tint[(Math.floor(i / 3) * 7 + (Math.floor(i / 9) % 3)) % tint.length]);
    col.set([c.r, c.g, c.b], i * 3);
  }
  flat.setAttribute('color', new THREE.BufferAttribute(col, 3));
  k.painted(flat, glowMat(), x, y, z);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    k.box(glowMat(), tint[i % tint.length], x + Math.cos(a) * r * 0.42, (y + r * 0.9 + cy) / 2, z + Math.sin(a) * r * 0.42, 0.018, cy - y - r * 0.9, 0.018);
  }
}

/** A strip of picture bent along a line of points: `rail` gives both edges at step i; the cell of the sheet repeats every `every` steps. */
export function strip(k: Kit, sheet: SignSheet, px: Px, n: number, every: number, rail: (i: number) => [THREE.Vector3, THREE.Vector3], tint = 0xffffff, lit = true): void {
  for (let i = 0; i < n; i += every) {
    const pos: number[] = [];
    const uv: number[] = [];
    const ix: number[] = [];
    for (let j = 0; j <= every; j++) {
      const [a, c] = rail(Math.min(n, i + j));
      pos.push(a.x, a.y, a.z, c.x, c.y, c.z);
      uv.push(j / every, 1, j / every, 0);
      if (j < every) ix.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    // seen from both sides: a back of its own, so that a flat stretch keeps its normals (shared corners would add up to none, which is drawn black)
    const back = g.clone().setIndex(ix.map((_, t) => ix[t - (t % 3) + [0, 2, 1][t % 3]]));
    for (const q of [g, back]) {
      q.computeVertexNormals();
      uvTo(q, px, sheet.size);
      k.add(q, lit ? sheet.lit() : sheet.glow(), tint);
    }
  }
}

export interface Vault {
  /** From x0 to x1, its middle line at z, this wide to each side; the coves spring at y and rise to y + r; between them it is flat. */
  x0: number;
  x1: number;
  z: number;
  half: number;
  y: number;
  r: number;
  /** The coves' plaster at the ledge (where the hidden lamps are) and at the top, the flat part, its beams, the dark louvres in the coves. */
  low: number;
  high: number;
  flat: number;
  beam: number;
  louvre: number;
  /** Metres from rib to rib. */
  bay: number;
}

/** The way over it from one ledge to the other, `u` 0 to 1, `d` below the plaster. */
export function vaultAt(v: Vault, u: number, d: number, x: number): THREE.Vector3 {
  const r = v.r - d;
  const arc = (Math.PI / 2) * v.r;
  const flat = 2 * (v.half - v.r);
  const s = u * (2 * arc + flat);
  const c = v.half - v.r;
  if (s < arc) return new THREE.Vector3(x, v.y + Math.sin(s / v.r) * r, v.z - c - Math.cos(s / v.r) * r);
  if (s > arc + flat) {
    const a = (2 * arc + flat - s) / v.r;
    return new THREE.Vector3(x, v.y + Math.sin(a) * r, v.z + c + Math.cos(a) * r);
  }
  return new THREE.Vector3(x, v.y + r, v.z - c + (s - arc));
}

/** A long vault: quarter-round coves lit from a ledge, a flat top with beams across it, dark louvres like eyebrows in every bay. */
export function vault(k: Kit, v: Vault): void {
  const [lo, hi] = [new THREE.Color(v.low), new THREE.Color(v.high)];
  const len = v.x1 - v.x0;
  const mx = (v.x0 + v.x1) / 2;
  const N = 9;
  for (const s of [-1, 1]) {
    const pos: number[] = [];
    const col: number[] = [];
    const ix: number[] = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * (Math.PI / 2);
      const [y, z] = [v.y + Math.sin(a) * v.r, v.z + s * (v.half - v.r + Math.cos(a) * v.r)];
      const c = lo.clone().lerp(hi, Math.min(1, (i / N) * 1.15));
      for (const x of [v.x0, v.x1]) {
        pos.push(x, y, z);
        col.push(c.r, c.g, c.b);
      }
      if (i < N) {
        const q = i * 2;
        ix.push(...(s < 0 ? [q, q + 1, q + 2, q + 1, q + 3, q + 2] : [q, q + 2, q + 1, q + 1, q + 2, q + 3]));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    k.painted(g, glowMat(), 0, 0, 0);
    // the ledge the lamps hide behind, and its cornice under it
    const z = v.z + s * (v.half - 0.16);
    k.box(vcMat(0.6), v.beam, mx, v.y + 0.02, z, len, 0.3, 0.44);
    k.box(vcMat(0.6), v.beam, mx, v.y - 0.24, z + s * 0.14, len, 0.24, 0.3);
    k.box(glowMat(), v.low, mx, v.y + 0.19, z + s * 0.1, len, 0.03, 0.2);
  }
  const flat = 2 * (v.half - v.r);
  const top = v.y + v.r;
  k.box(vcMat(0.8), v.flat, mx, top + 0.06, v.z, len, 0.1, flat + 0.3);
  for (const s of [-1, -0.36, 0.36, 1]) k.box(vcMat(0.6), v.beam, mx, top - 0.12, v.z + (s * flat) / 2, len, 0.28, 0.4);
  const n = Math.round(len / v.bay);
  const step = len / n;
  for (let i = 0; i <= n; i++) {
    const x = v.x0 + i * step;
    k.box(vcMat(0.6), v.beam, x, top - 0.16, v.z, 0.5, 0.34, flat);
    for (let q = 0; q < 2; q++) if (i < n) for (const s of [-0.68, 0, 0.68]) k.can(x + (q + 0.5) * (step / 2), top - 0.01, v.z + (s * flat) / 2, 0.12, 0xfff0d0);
    // the rib down both coves
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) {
      const a = ((j + 0.5) / 5) * (Math.PI / 2);
      const r = v.r - 0.08;
      k.box(vcMat(0.6), v.beam, x, v.y + Math.sin(a) * r, v.z + s * (v.half - v.r + Math.cos(a) * r), 0.46, (Math.PI / 2 / 5) * v.r + 0.06, 0.2, 0, -s * a);
    }
    if (i === n) continue;
    // the louvre in each bay: dark slats on a bow
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) {
      const a = 0.5 + j * 0.21;
      const r = v.r - 0.07;
      const w = (step - 0.9) * Math.sqrt(1 - ((j + 0.35) / 4.4) ** 2);
      for (const q of [-0.05, 0.05]) k.box(vcMat(0.7), v.louvre, x + step / 2, v.y + Math.sin(a + q) * r, v.z + s * (v.half - v.r + Math.cos(a + q) * r), w, 0.19, 0.05, 0, -s * a);
    }
  }
}

/** A pierced arch right across a vault, its lace painted in `px`. */
export function lace(k: Kit, sheet: SignSheet, px: Px, v: Vault, x: number, deep: number, edge: number): void {
  const n = 48;
  for (const s of [-0.16, 0.16]) strip(k, sheet, px, n, 3, (i) => [vaultAt(v, i / n, 0.05, x + s), vaultAt(v, i / n, deep, x + s)]);
  for (const d of [0.05, deep]) for (let i = 0; i < 30; i++) {
    const [a, c] = [vaultAt(v, i / 30, d, x), vaultAt(v, (i + 1) / 30, d, x)];
    const m = a.clone().add(c).multiplyScalar(0.5);
    k.box(vcMat(0.6), edge, m.x, m.y, m.z, 0.42, 0.09, a.distanceTo(c) + 0.05, 0, -Math.atan2(c.y - a.y, c.z - a.z));
  }
}

/** A skirt of clay tiles round a bar's roof: x, z its middle, w by d the eaves, rising `rise` over `run` metres inward. */
export function tileSkirt(k: Kit, x: number, z: number, w: number, d: number, y: number, run: number, rise: number, tile: number, dark: number): void {
  const slope = Math.hypot(run, rise);
  const tilt = Math.atan2(rise, run);
  for (const [ry, len, off] of [[0, w, d / 2], [Math.PI, w, d / 2], [Math.PI / 2, d, w / 2], [-Math.PI / 2, d, w / 2]] as const) k.at(x, y, z, ry, () => {
    // the slope itself: a four-cornered sheet under the round tiles
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-len / 2, 0, off, len / 2, 0, off, len / 2 - run, rise, off - run, -len / 2 + run, rise, off - run], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    k.add(g, vcMat(0.8), dark);
    const n = Math.round(len / 0.34);
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + ((i + 0.5) * len) / n;
      const l = Math.min(1, (len / 2 - Math.abs(u)) / run) * slope;
      if (l < 0.2) continue;
      const c = i % 3 ? tile : dark;
      k.cyl(vcMat(0.75), c, u, (Math.sin(tilt) * l) / 2 + 0.03, off - (Math.cos(tilt) * l) / 2, 0.1, 0.12, l, 6, 0, -(Math.PI / 2 - tilt));
    }
    k.box(vcMat(0.7), dark, 0, -0.06, off - 0.04, len, 0.12, 0.1);
  });
}

/** A round column on a square base with a flared head. */
export function drum(f: Fitout, x: number, z: number, h: number, r: number, look: { shaft: number; stone: number }): void {
  f.solid(x - r - 0.1, x + r + 0.1, z - r - 0.1, z + r + 0.1, h, (k) => {
    k.box(vcMat(0.6), look.stone, x, 0.12, z, r * 2 + 0.3, 0.24, r * 2 + 0.3);
    k.cyl(vcMat(0.6), look.stone, x, 0.32, z, r + 0.03, r + 0.12, 0.18, 16);
    k.cyl(vcMat(0.25, 0.1), look.shaft, x, (h - 0.5) / 2, z, r, r, h - 0.9, 16);
    k.cyl(vcMat(0.6), look.stone, x, h - 0.86, z, r + 0.06, r + 0.02, 0.14, 16);
    k.cyl(vcMat(0.6), look.stone, x, h - 0.52, z, r + 0.24, r + 0.03, 0.54, 16);
    k.box(vcMat(0.6), look.stone, x, h - 0.14, z, r * 2 + 0.62, 0.26, r * 2 + 0.62);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.box(vcMat(0.6), look.stone, x + Math.cos(a) * (r + 0.16), h - 0.46, z + Math.sin(a) * (r + 0.16), 0.12, 0.34, 0.2, -a, 0, -0.35);
    }
  });
}

/** Lamps like tulips on a wrought ring, hung from the ceiling. */
export function ringLamps(k: Kit, x: number, y: number, z: number, r: number, n: number, cy: number, iron: number, glow: number): void {
  k.cyl(vcMat(0.4, 0.6), iron, x, (y + cy) / 2 + 0.3, z, 0.03, 0.03, cy - y - 0.5, 6);
  k.cyl(vcMat(0.4, 0.6), iron, x, y + 0.42, z, 0.1, 0.05, 0.3, 8);
  k.add(new THREE.TorusGeometry(r, 0.03, 5, 24).rotateX(Math.PI / 2), vcMat(0.4, 0.6), iron, x, y, z);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    // an arm that bows out of the stem, and the lamp hanging from its end
    for (const [r0, y0, r1, y1] of [[0.05, 0.4, r * 0.5, 0.56], [r * 0.5, 0.56, r, 0.02]] as const) k.box(vcMat(0.4, 0.6), iron, x + (c * (r0 + r1)) / 2, y + (y0 + y1) / 2, z + (s * (r0 + r1)) / 2, Math.hypot(r1 - r0, y1 - y0), 0.035, 0.035, -a, 0, Math.atan2(y1 - y0, r1 - r0));
    k.cyl(vcMat(0.4, 0.6), iron, x + c * r, y - 0.06, z + s * r, 0.05, 0.03, 0.12, 6);
    k.cyl(glowMat(), glow, x + c * r, y - 0.25, z + s * r, 0.06, 0.1, 0.26, 8);
  }
  const halo = new THREE.CircleGeometry(r * 2, 16).rotateX(Math.PI / 2);
  k.add(halo, additiveMat(), 0x3a2a14, x, cy - 0.04, z);
}

/** A counter with windows against a wall: `w` wide, looking out along `rot` (quarter turns), a keeper behind every second window, the name over it. */
export function windows(f: Fitout, x: number, z: number, rot: number, w: number, look: { wood: number; top: number; trim: number; glow: number; shirt: number; vest: number }, sign: { text: string; sub?: string; fg: string; bg: string; family?: string }, spot: { catalog: string; label: string; hint: string }, h = 3.4): void {
  const [sx, sz] = [Math.round(Math.sin(rot)), Math.round(Math.cos(rot))];
  const at = (u: number, n: number): [number, number] => [x + sx * n + sz * u, z + sz * n - sx * u];
  const [[ax, az], [cx, cz]] = [at(-w / 2, 0), at(w / 2, 1.5)];
  f.b.collider(Math.min(ax, cx), Math.max(ax, cx), Math.min(az, cz), Math.max(az, cz), 0, 2.6, true);
  const [[px0, pz0], [px1, pz1]] = [at(-w / 2 + 0.7, 2.1), at(w / 2 - 0.7, 2.1)];
  fixtureSpot(f.b, { ...spot, x: px0, z: pz0, ex: px1, ez: pz1, radius: 1.5 });
  const px = f.sheet.text(512, 72, sign.text, sign.fg, sign.bg, sign.family, sign.sub);
  const n = Math.max(2, Math.round(w / 1.7));
  f.draw((k, ppl, sheet) => k.at(x, 0, z, rot, () => {
    k.box(vcMat(0.8), look.wood, 0, h / 2, 0.06, w, h, 0.1);
    k.box(glowMat(), look.glow, 0, 2.5, 0.14, w - 0.4, 0.05, 0.04);
    k.box(vcMat(0.5), look.wood, 0, 0.53, 1.2, w, 1.06, 0.6);
    k.box(vcMat(0.25, 0.1), look.top, 0, 1.09, 1.22, w + 0.1, 0.07, 0.72);
    k.box(vcMat(0.35, 0.7), look.trim, 0, 0.16, 1.52, w, 0.05, 0.03);
    // the board with the name, over the windows
    k.box(vcMat(0.5), look.wood, 0, h - 0.42, 1.15, w + 0.2, 0.84, 0.5);
    k.box(vcMat(0.35, 0.7), look.trim, 0, h - 0.86, 1.2, w + 0.24, 0.06, 0.62);
    k.box(vcMat(0.35, 0.7), look.trim, 0, h, 1.2, w + 0.3, 0.08, 0.66);
    const sw = Math.min(w - 0.6, 5.6);
    sheet.quad(k, px, 0, h - 0.42, 1.406, sw, sw * 0.1406 > 0.72 ? 0.72 : sw * 0.1406);
    k.box(glowMat(), look.glow, 0, h - 0.87, 0.92, w - 0.4, 0.02, 0.1);
    for (let i = 0; i <= n; i++) k.box(vcMat(0.35, 0.7), look.trim, -w / 2 + (i * w) / n, (1.12 + h - 0.86) / 2, 1.3, 0.08, h - 0.86 - 1.12, 0.1);
    for (let i = 0; i < n; i++) {
      const u = -w / 2 + ((i + 0.5) * w) / n;
      for (let q = -2; q <= 2; q++) k.box(vcMat(0.35, 0.7), look.trim, u + (q * w) / n / 6, 1.9, 1.3, 0.02, 0.66, 0.02);
      k.box(vcMat(0.35, 0.7), look.trim, u, 1.56, 1.3, w / n - 0.1, 0.04, 0.04);
      k.box(vcMat(0.4), 0x18181c, u + 0.3, 1.28, 0.95, 0.42, 0.3, 0.05);
      if (i % 2 === 0) {
        const [qx, qz] = at(u, 0.6);
        ppl.standing.push({ x: qx, z: qz, rot, shirt: look.shirt, vest: look.vest });
      }
    }
  }));
}

/** A row of desks for the races: `n` places side by side along x, all looking to -z (`rot` 0) or to +z; a lamp, a little screen and a chair at each. Some taken. */
export function deskRow(f: Fitout, x: number, z: number, n: number, south: boolean, look: { wood: number; top: number; cloth: number; glow: number }, taken: (i: number) => boolean): void {
  const s = south ? 1 : -1;
  const pitch = 1.24;
  const w = n * pitch;
  f.solid(x - w / 2, x + w / 2, z - 0.32, z + 0.32, 0.78, (k) => {
    k.box(vcMat(0.5), look.wood, x, 0.36, z + s * 0.24, w, 0.72, 0.06);
    k.box(vcMat(0.35), look.top, x, 0.75, z, w, 0.05, 0.66);
    k.box(vcMat(0.5), look.wood, x, 0.92, z + s * 0.31, w, 0.3, 0.04);
    k.box(glowMat(), look.glow, x, 1.08, z + s * 0.31, w, 0.02, 0.05);
    for (let i = 0; i <= n; i++) k.box(vcMat(0.5), look.wood, x - w / 2 + i * pitch, 0.6, z + s * 0.02, 0.04, 1.1, 0.6);
    for (let i = 0; i < n; i++) {
      const u = x - w / 2 + (i + 0.5) * pitch;
      k.box(vcMat(0.4), 0x141418, u, 0.95, z + s * 0.2, 0.44, 0.3, 0.05);
      k.box(glowMat(), [0x2a5a8a, 0x3a7a4a, 0x8a6a2a][Math.abs(i * 5 + Math.round(z)) % 3], u, 0.95, z + s * 0.172, 0.38, 0.24, 0.006);
      k.box(vcMat(0.8), 0xf4efe6, u - 0.3, 0.782, z - s * 0.12, 0.22, 0.008, 0.3, 0.2);
    }
  });
  for (let i = 0; i < n; i++) f.chair(x - w / 2 + (i + 0.5) * pitch, z - s * 0.82, south ? 0 : Math.PI, look.cloth, 0x2a2620, taken(i));
}

/** A board of dark wood on two short chains, pointing the ways: a line each, painted. */
export function wayBoard(f: Fitout, x: number, y: number, z: number, rot: number, w: number, lines: readonly string[], cy: number, look: { wood: number; fg: string; bg: string }): void {
  const h = lines.length * 0.3 + 0.24;
  const px = f.sheet.add(Math.round(w * 150), Math.round(h * 150), (g, pw, ph) => {
    g.fillStyle = look.bg;
    g.fillRect(0, 0, pw, ph);
    g.strokeStyle = look.fg;
    g.lineWidth = 3;
    g.strokeRect(6, 6, pw - 12, ph - 12);
    g.fillStyle = look.fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 30px Georgia, "Times New Roman", serif';
    lines.forEach((t, i) => g.fillText(t, pw / 2, 18 + ((i + 0.5) * (ph - 36)) / lines.length, pw - 40));
  });
  f.draw((k, _p, sheet) => k.at(x, y, z, rot, () => {
    k.box(vcMat(0.6), look.wood, 0, 0, 0, w + 0.2, h + 0.2, 0.18);
    k.box(vcMat(0.6), look.wood, 0, h / 2 + 0.16, 0, w + 0.44, 0.12, 0.34);
    for (const s of [0, Math.PI]) k.at(0, 0, 0, s, () => sheet.quad(k, px, 0, 0, 0.1, w, h));
    for (const s of [-1, 1]) k.cyl(vcMat(0.4, 0.6), 0x2a241c, s * (w / 2 - 0.2), (h / 2 + cy - y) / 2, 0, 0.02, 0.02, cy - y - h / 2, 5);
  }));
}

/** A shop open along its whole front: shelves of goods up the wall, a keeper before them, a counter with a glass case; it answers F all along. `goods`: the colours of what it sells. */
export function store(f: Fitout, x: number, z: number, rot: number, w: number, h: number, look: { wood: number; back: number; top: number; trim: number; glow: number; shirt: number; vest: number; goods: readonly number[] }, sign: { text: string; sub?: string; fg: string; bg: string; family?: string }, spot: { catalog: string; label: string; hint: string }): void {
  const [sx, sz] = [Math.round(Math.sin(rot)), Math.round(Math.cos(rot))];
  const at = (u: number, n: number): [number, number] => [x + sx * n + sz * u, z + sz * n - sx * u];
  const [[ax, az], [cx, cz]] = [at(-w / 2, 0), at(w / 2, 1.75)];
  f.b.collider(Math.min(ax, cx), Math.max(ax, cx), Math.min(az, cz), Math.max(az, cz), 0, 2.4, true);
  const [[px0, pz0], [px1, pz1]] = [at(-w / 2 + 0.9, 2.4), at(w / 2 - 0.9, 2.4)];
  fixtureSpot(f.b, { ...spot, x: px0, z: pz0, ex: px1, ez: pz1, radius: 1.5 });
  const px = f.sheet.text(440, 66, sign.text, sign.fg, sign.bg, sign.family, sign.sub);
  /** One thing on a shelf, `s` high at most: a mug, a box, a cap, a bottle, a cat of plush, folded shirts, a ball of glass. */
  const thing = (k: Kit, i: number, u: number, y: number, n: number): void => {
    const c = look.goods[(i * 5 + (i >> 2)) % look.goods.length];
    const d = look.goods[(i * 3 + 1) % look.goods.length];
    switch ((i * 7 + (i >> 3)) % 7) {
      case 0: k.cyl(vcMat(0.35), c, u, y + 0.07, n, 0.055, 0.05, 0.14, 10); k.add(new THREE.TorusGeometry(0.04, 0.011, 5, 10), vcMat(0.35), c, u + 0.07, y + 0.07, n); break;
      case 1: k.box(vcMat(0.7), c, u, y + 0.11, n, 0.2, 0.22, 0.12, 0.12); k.box(vcMat(0.7), 0xf0e8d6, u + 0.008, y + 0.12, n + 0.056, 0.13, 0.09, 0.02, 0.12); break;
      case 2: k.cyl(vcMat(0.9), c, u, y + 0.07, n, 0.085, 0.1, 0.12, 12); k.box(vcMat(0.9), c, u, y + 0.03, n + 0.12, 0.15, 0.02, 0.12); break;
      case 3: k.cyl(vcMat(0.2, 0.2), c, u, y + 0.09, n, 0.042, 0.046, 0.18, 10); k.cyl(vcMat(0.2, 0.2), c, u, y + 0.22, n, 0.016, 0.024, 0.1, 8); k.cyl(vcMat(0.6), 0xf0e8d6, u, y + 0.09, n, 0.047, 0.047, 0.07, 10); break;
      case 4: k.add(new THREE.SphereGeometry(0.085, 10, 8), vcMat(0.95), d, u, y + 0.08, n); k.add(new THREE.SphereGeometry(0.06, 10, 8), vcMat(0.95), d, u, y + 0.2, n + 0.02); for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.022, 0.05, 4), vcMat(0.95), d, u + s * 0.032, y + 0.265, n + 0.02); break;
      case 5: for (let q = 0; q < 4; q++) k.box(vcMat(0.95), q % 2 ? c : d, u, y + 0.025 + q * 0.048, n, 0.26, 0.044, 0.2); break;
      default: k.add(new THREE.SphereGeometry(0.075, 12, 8), vcMat(0.12, 0.2), c, u, y + 0.12, n); k.cyl(vcMat(0.6), look.wood, u, y + 0.025, n, 0.06, 0.07, 0.05, 10);
    }
  };
  f.draw((k, ppl, sheet) => k.at(x, 0, z, rot, () => {
    k.box(vcMat(0.85), look.back, 0, h / 2, 0.06, w, h, 0.1);
    // the shelves between their cheeks, a lamp under each board
    const bays = Math.max(2, Math.round(w / 2));
    for (let i = 0; i <= bays; i++) k.box(vcMat(0.55), look.wood, -w / 2 + (i * w) / bays, (h - 0.7) / 2, 0.26, 0.1, h - 0.7, 0.36);
    for (const [r, y] of [1.02, 1.5, 1.98, 2.44].entries()) {
      if (y > h - 0.95) continue;
      k.box(vcMat(0.55), look.wood, 0, y, 0.26, w, 0.04, 0.36);
      k.box(glowMat(), look.glow, 0, y - 0.03, 0.4, w - 0.2, 0.015, 0.02);
      const n = Math.round(w / 0.36);
      for (let i = 0; i < n; i++) { const u = -w / 2 + ((i + 0.5) * w) / n; if (Math.abs(((u + w / 2) % (w / bays)) - w / bays / 2) < w / bays / 2 - 0.16) thing(k, i + r * 17, u, y + 0.02, 0.27); }
    }
    // the counter: a case of glass on two thirds of it, wood and the till on the rest
    const cut = w / 6;
    k.box(vcMat(0.5), look.wood, 0, 0.14, 1.45, w, 0.28, 0.58);
    k.box(vcMat(0.5), look.wood, (cut + w / 2) / 2, 0.6, 1.45, w / 2 - cut, 0.76, 0.58);
    for (const y of [0.3, 0.64]) k.box(vcMat(0.7), 0xe8dcc4, (cut - w / 2) / 2, y, 1.42, cut + w / 2, 0.03, 0.5);
    k.box(glowMat(), look.glow, (cut - w / 2) / 2, 0.94, 1.68, cut + w / 2 - 0.1, 0.02, 0.03);
    k.box(vcMat(0.5), look.wood, (cut - w / 2) / 2, 0.6, 1.17, cut + w / 2, 0.76, 0.03);
    for (const [r, y] of [0.32, 0.66].entries()) { const n = Math.round((cut + w / 2) / 0.42); for (let i = 0; i < n; i++) thing(k, i * 2 + r * 11 + 5, -w / 2 + ((i + 0.5) * (cut + w / 2)) / n, y, 1.44); }
    k.box(glassMat(), 0xffffff, (cut - w / 2) / 2, 0.62, 1.735, cut + w / 2, 0.68, 0.015);
    k.box(vcMat(0.25, 0.1), look.top, 0, 1, 1.46, w + 0.06, 0.05, 0.66);
    for (const u of [-w / 2 + 0.03, cut, w / 2 - 0.03]) k.box(vcMat(0.35, 0.7), look.trim, u, 0.6, 1.74, 0.05, 0.8, 0.04);
    k.box(vcMat(0.4), 0x1c1a1c, w * 0.3, 1.12, 1.4, 0.36, 0.18, 0.3); k.box(glowMat(), 0x9ad0c0, w * 0.3, 1.3, 1.32, 0.3, 0.18, 0.03, Math.PI);
    // a rack that turns, with cards
    k.cyl(vcMat(0.35, 0.7), look.trim, -w * 0.36, 1.3, 1.46, 0.012, 0.012, 0.56, 6);
    for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) { const a = (q * Math.PI) / 2 + 0.4; k.box(vcMat(0.7), look.goods[(r * 4 + q) % look.goods.length], -w * 0.36 + Math.sin(a) * 0.09, 1.14 + r * 0.17, 1.46 + Math.cos(a) * 0.09, 0.12, 0.13, 0.012, a); }
    // the name over it
    k.box(vcMat(0.5), look.wood, 0, h - 0.4, 0.5, w + 0.1, 0.8, 0.9);
    for (const y of [h - 0.8, h]) k.box(vcMat(0.35, 0.7), look.trim, 0, y, 0.52, w + 0.16, 0.06, 0.98);
    sheet.quad(k, px, 0, h - 0.4, 0.96, Math.min(w - 0.5, 4.6), Math.min(0.69, Math.min(w - 0.5, 4.6) * 0.15));
    k.box(glowMat(), look.glow, 0, h - 0.84, 0.7, w - 0.4, 0.02, 0.12);
    const [qx, qz] = at(w * 0.12, 0.84);
    ppl.standing.push({ x: qx, z: qz, rot, shirt: look.shirt, vest: look.vest });
  }));
}
