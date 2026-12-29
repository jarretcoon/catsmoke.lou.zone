// Geometry and material helpers for the New York-New York district (heroNyny.district.ts). Everything is made through b.res so the
// district unloads cleanly, and every random number is b.rand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { type FacadeStyle, bareAt, facadeSheets, sheetFor } from './facadePaint.ts';
import { noteRoof } from './roofTops.ts';

export type { FacadeStyle } from './facadePaint.ts';

export type Pt = readonly [number, number];
export type RGB = readonly [number, number, number];
export type Flood = (y: number, nx: number, nz: number) => RGB;

export const box = (p: ReadonlyArray<Pt>) => {
  const xs = p.map((q) => q[0]);
  const zs = p.map((q) => q[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const z0 = Math.min(...zs);
  const z1 = Math.max(...zs);
  return { x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
};

export const rect = (cx: number, cz: number, w: number, d: number): Pt[] => [
  [cx - w / 2, cz - d / 2],
  [cx + w / 2, cz - d / 2],
  [cx + w / 2, cz + d / 2],
  [cx - w / 2, cz + d / 2],
];

/** A footprint's own axes (along its longest wall), its middle and its size in them. Several towers stand at 45 degrees. */
export function frame(p: ReadonlyArray<Pt>) {
  let ux = 1;
  let uz = 0;
  let long = 0;
  for (let i = 0; i < p.length; i++) {
    const c = p[(i + 1) % p.length];
    const len = Math.hypot(c[0] - p[i][0], c[1] - p[i][1]);
    if (len > long) [long, ux, uz] = [len, (c[0] - p[i][0]) / len, (c[1] - p[i][1]) / len];
  }
  // of the four directions of that wall take the one nearest east
  for (let i = 0; i < 4 && !(ux > 0.70 && uz > -0.72); i++) [ux, uz] = [-uz, ux];
  const along = p.map(([x, z]) => x * ux + z * uz);
  const across = p.map(([x, z]) => z * ux - x * uz);
  const a = (Math.min(...along) + Math.max(...along)) / 2;
  const c = (Math.min(...across) + Math.max(...across)) / 2;
  const cx = a * ux - c * uz;
  const cz = a * uz + c * ux;
  /** World point for `u` metres along and `v` across from the middle (or from (ox, oz)). */
  const at = (u: number, v: number, ox = cx, oz = cz): Pt => [ox + u * ux - v * uz, oz + u * uz + v * ux];
  const ring = (w: number, d: number, ox = cx, oz = cz): Pt[] => [at(-w / 2, -d / 2, ox, oz), at(w / 2, -d / 2, ox, oz), at(w / 2, d / 2, ox, oz), at(-w / 2, d / 2, ox, oz)];
  return { cx, cz, w: Math.max(...along) - Math.min(...along), d: Math.max(...across) - Math.min(...across), yaw: Math.atan2(-uz, ux), at, ring };
}

export function inside(p: ReadonlyArray<Pt>, x: number, z: number): boolean {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i];
    const [bx, bz] = p[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}

/** The x spans of a footprint along the line z (for colliders and for where its east face is). */
export function spans(p: ReadonlyArray<Pt>, z: number): Array<[number, number]> {
  const xs: number[] = [];
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i];
    const [bx, bz] = p[j];
    if (az > z !== bz > z) xs.push(((bx - ax) * (z - az)) / (bz - az) + ax);
  }
  xs.sort((a, b) => a - b);
  const out: Array<[number, number]> = [];
  for (let i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], xs[i + 1]]);
  return out;
}

/** Solid walls for a footprint: scanline slices of `step` metres, neighbours with the same span merged. */
export function footprintColliders(b: DistrictBuilder, p: ReadonlyArray<Pt>, y0: number, y1: number, high = 3): void {
  // where Lou can stand beside it, in steps as fine as footprintBoxes' own; `high` is the step of what is up on a roof
  const [step, tol] = y0 < 4 ? [1, 0.35] : [high, 0.6];
  const bb = box(p);
  let open: Array<{ a: number; c: number; z0: number }> = [];
  const close = (o: { a: number; c: number; z0: number }, z1: number) => b.collider(o.a, o.c, o.z0, z1, y0, y1, true);
  for (let z = bb.z0; z < bb.z1; z += step) {
    const next: typeof open = [];
    for (const [a, c] of spans(p, Math.min(z + step / 2, bb.z1 - 0.05))) {
      const same = open.findIndex((o) => Math.abs(o.a - a) < tol && Math.abs(o.c - c) < tol);
      if (same >= 0) next.push(...open.splice(same, 1));
      else next.push({ a, c, z0: z });
    }
    for (const o of open) close(o, z);
    open = next;
  }
  for (const o of open) close(o, bb.z1);
}

// ---- facade tiles ---------------------------------------------------------------------------------------------------------------

export function canvasTexture(b: DistrictBuilder, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const cv = b.res.canvas(w, h);
  paint(cv.getContext('2d')!);
  const t = b.res.texture(new THREE.CanvasTexture(cv));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function solid(b: DistrictBuilder, color: number, roughness = 0.75, metalness = 0): THREE.MeshStandardMaterial {
  return b.res.material(new THREE.MeshStandardMaterial({ color, roughness, metalness }));
}

/** A material that is `color` by day and glows `glow` after dark. */
export function glowing(b: DistrictBuilder, color: number, glow: number, night = 1, day = 0): THREE.MeshStandardMaterial {
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ color, roughness: 0.5, emissive: glow, emissiveIntensity: day })));
  return b.nightGlow(m, day, night);
}

// ---- walls --------------------------------------------------------------------------------------------------------------------------

const NO_FLOOD: Flood = () => [0, 0, 0];

/** Real lamps and windows stay visible through the haze long after walls have faded: give back part of what the fog took. */
export const carry = (fragment: string): string =>
  fragment.replace('#include <fog_fragment>', '#include <fog_fragment>\n#ifdef USE_FOG\ngl_FragColor.rgb += totalEmissiveRadiance * fogFactor * 0.7;\n#endif');

export function throughHaze<M extends THREE.Material>(m: M): M {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = carry(sh.fragmentShader);
  };
  m.customProgramCacheKey = () => 'nyny-haze';
  return m;
}

/** Stands for the bare corner of the sheet until the sheet's size is known. */
const BARE = -1e6;
/** The part of a wall people on the sidewalk look at. */
const EYE_M = 9;

/** One face of a building as `Skin.wall` drew it: where it runs, and which of its skin's vertices are its own. */
interface Face {
  /** Its plane: the outward normal and the distance along it. */
  nx: number;
  nz: number;
  off: number;
  /** Its two ends along the plane, and its foot and top. */
  s0: number;
  s1: number;
  y0: number;
  y1: number;
  from: number;
  to: number;
  /** How far it was brought out in front of others, metres. */
  proud: number;
}
/** Every face drawn so far in a district, by the way it looks (whole degrees). The map gives neighbouring buildings the same edge, and a tower the edge of its podium. */
const FACES = new WeakMap<DistrictBuilder, Map<number, Face[]>>();
/** How far a face stands out from one already drawn in its plane: enough for the depth buffer to tell them apart from down the street. */
const PROUD_M = 0.12;

/** Brings each face that would lie in the plane of an earlier one, over the same stretch of wall, out in front of it: two walls in one plane flicker. */
function standProud(b: DistrictBuilder, faces: ReadonlyArray<Face>, pos: number[]): void {
  let drawn = FACES.get(b);
  if (!drawn) FACES.set(b, (drawn = new Map()));
  for (const f of faces) {
    const a = Math.round((Math.atan2(f.nz, f.nx) * 180) / Math.PI);
    /** Where the faces behind the same stretch of wall stand, measured outward from this one's own plane. */
    const others: number[] = [];
    for (let i = -1; i <= 1; i++) {
      for (const g of drawn.get((a + i + 360) % 360) ?? []) {
        if (g.nx * f.nx + g.nz * f.nz < 0.99985) continue;
        if (Math.min(f.y1, g.y1) - Math.max(f.y0, g.y0) < 0.3) continue;
        // the other's ends in this one's own frame: how far along they overlap, and how far apart the two stand in the middle of that
        const ends = [g.s0, g.s1].map((q) => [g.nx * g.off - g.nz * q, g.nz * g.off + g.nx * q]);
        const along = ends.map(([x, z]) => z * f.nx - x * f.nz);
        const lo = Math.max(f.s0, Math.min(...along));
        const hi = Math.min(f.s1, Math.max(...along));
        if (hi - lo < 0.3) continue;
        const m = (lo + hi) / 2;
        others.push(g.off + g.proud - (f.nx * f.off - f.nz * m) * g.nx - (f.nz * f.off + f.nx * m) * g.nz);
      }
    }
    others.sort((p, q) => p - q);
    for (const d of others) if (Math.abs(d - f.proud) < 0.1) f.proud = d + PROUD_M;
    for (let i = f.from; f.proud && i < f.to; i += 3) {
      pos[i] += f.nx * f.proud;
      pos[i + 2] += f.nz * f.proud;
    }
    const list = drawn.get((a + 360) % 360);
    if (list) list.push(f);
    else drawn.set((a + 360) % 360, [f]);
  }
}

/** One facade style's walls, gathered into one mesh: position, normal, uv and `flood` (the light thrown up the wall at night). */
export class Skin {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private flood: number[] = [];
  readonly style: FacadeStyle;
  /** Square metres of wall, and of the part a passer-by looks at. */
  private area = 0;
  private low = 0;
  private faces: Face[] = [];
  constructor(style: FacadeStyle) {
    this.style = style;
  }

  private vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, f: RGB): void {
    this.pos.push(x, y, z);
    this.nor.push(nx, ny, nz);
    this.uv.push(u, v);
    this.flood.push(f[0], f[1], f[2]);
  }

  /** A wall from a to b (seen from the side the normal points to), y0..y1. `plain` paints it in the bare wall colour (piers, parapets). */
  wall(a: Pt, c: Pt, nx: number, nz: number, y0: number, y1: number, flood: Flood = NO_FLOOD, base = 0, plain = false): void {
    let p0 = a;
    let p1 = c;
    // triangles below wind for a normal of (dz, -dx)
    if ((p1[1] - p0[1]) * nx - (p1[0] - p0[0]) * nz < 0) [p0, p1] = [p1, p0];
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    if (len < 0.05 || y1 - y0 < 0.05) return;
    const bays = plain ? 0 : Math.max(len < this.style.bayW * 0.7 ? 0 : 1, Math.round(len / this.style.bayW));
    // u counts bays and v floors until the sheet is cut (`mesh`); a piece without bays reads the sheet's bare corner
    const bare = !bays;
    const u0 = bare ? BARE : 0;
    const u1 = bare ? BARE : bays;
    const vOf = (y: number) => (bare ? BARE : (y - base) / this.style.floorH);
    if (!bare) {
      this.area += len * (y1 - y0);
      this.low += len * Math.max(0, Math.min(y1, EYE_M) - Math.max(y0, 0));
    }
    const from = this.pos.length;
    const along = [p0[1] * nx - p0[0] * nz, p1[1] * nx - p1[0] * nz];
    const rows = Math.max(1, Math.ceil((y1 - y0) / 12));
    for (let i = 0; i < rows; i++) {
      const lo = y0 + ((y1 - y0) * i) / rows;
      const hi = y0 + ((y1 - y0) * (i + 1)) / rows;
      const fl = flood(lo, nx, nz);
      const fh = flood(hi, nx, nz);
      this.vert(p0[0], lo, p0[1], nx, 0, nz, u0, vOf(lo), fl);
      this.vert(p1[0], hi, p1[1], nx, 0, nz, u1, vOf(hi), fh);
      this.vert(p1[0], lo, p1[1], nx, 0, nz, u1, vOf(lo), fl);
      this.vert(p0[0], lo, p0[1], nx, 0, nz, u0, vOf(lo), fl);
      this.vert(p0[0], hi, p0[1], nx, 0, nz, u0, vOf(hi), fh);
      this.vert(p1[0], hi, p1[1], nx, 0, nz, u1, vOf(hi), fh);
    }
    this.faces.push({ nx, nz, off: (p0[0] + p1[0]) / 2 * nx + (p0[1] + p1[1]) / 2 * nz, s0: Math.min(...along), s1: Math.max(...along), y0, y1, from, to: this.pos.length, proud: 0 });
  }

  /** All the walls of a footprint. `only` picks faces by their outward normal (for a building with two skins). */
  prism(ring: ReadonlyArray<Pt>, y0: number, y1: number, flood: Flood = NO_FLOOD, base = 0, only?: (nx: number, nz: number) => boolean): void {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const c = ring[(i + 1) % ring.length];
      const dx = c[0] - a[0];
      const dz = c[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      let nx = dz / len;
      let nz = -dx / len;
      if (inside(ring, (a[0] + c[0]) / 2 + nx * 0.2, (a[1] + c[1]) / 2 + nz * 0.2)) {
        nx = -nx;
        nz = -nz;
      }
      if (!only || only(nx, nz)) this.wall(a, c, nx, nz, y0, y1, flood, base);
    }
  }

  /** Shallow vertical piers standing off each wall of a footprint, about every `every` metres. */
  piers(ring: ReadonlyArray<Pt>, y0: number, y1: number, every: number, out: number, wide: number, flood: Flood = NO_FLOOD): void {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const c = ring[(i + 1) % ring.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len < wide * 2) continue;
      const tx = (c[0] - a[0]) / len;
      const tz = (c[1] - a[1]) / len;
      let nx = tz;
      let nz = -tx;
      if (inside(ring, (a[0] + c[0]) / 2 + nx * 0.2, (a[1] + c[1]) / 2 + nz * 0.2)) [nx, nz] = [-nx, -nz];
      const n = Math.max(1, Math.round(len / every));
      for (let k = 0; k <= n; k++) {
        const s = Math.min(len - wide / 2, Math.max(wide / 2, (len * k) / n));
        const l: Pt = [a[0] + tx * (s - wide / 2), a[1] + tz * (s - wide / 2)];
        const r: Pt = [a[0] + tx * (s + wide / 2), a[1] + tz * (s + wide / 2)];
        const lo: Pt = [l[0] + nx * out, l[1] + nz * out];
        const ro: Pt = [r[0] + nx * out, r[1] + nz * out];
        this.wall(lo, ro, nx, nz, y0, y1, flood, 0, true);
        this.wall(l, lo, -tx, -tz, y0, y1, flood, 0, true);
        this.wall(r, ro, tx, tz, y0, y1, flood, 0, true);
      }
    }
  }

  mesh(b: DistrictBuilder): void {
    if (!this.pos.length) return;
    standProud(b, this.faces, this.pos);
    const s = this.style;
    const sheet = sheetFor(this.low > 60 && this.low > this.area * 0.2);
    const corner = bareAt(sheet.night);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv.map((q) => (q === BARE ? corner : q / sheet.cells)), 2));
    g.setAttribute('flood', new THREE.Float32BufferAttribute(this.flood, 3));
    const tex = facadeSheets(b, s, sheet);
    const m = b.res.material(
      new THREE.MeshStandardMaterial({ map: tex[0], emissiveMap: tex[1], emissive: 0xffffff, emissiveIntensity: 0, roughness: s.rough ?? 0.75, metalness: s.metal ?? 0 }),
    );
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = `attribute vec3 flood;\nvarying vec3 vFlood;\n${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlood = flood;')}`;
      // `emissive` is white times the night factor, so it doubles as the switch for the floodlights
      sh.fragmentShader = `varying vec3 vFlood;\n${sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vFlood * diffuseColor.rgb * emissive.r;',
      )}`;
      sh.fragmentShader = carry(sh.fragmentShader);
    };
    m.customProgramCacheKey = () => 'nyny-flood';
    b.nightGlow(m, 0, 1);
    b.add(new THREE.Mesh(g, m));
  }
}

// ---- odds and ends -------------------------------------------------------------------------------------------------------------------

/** A flat roof over a footprint. */
export function roof(b: DistrictBuilder, ring: ReadonlyArray<Pt>, y: number, m: THREE.Material, hole?: ReadonlyArray<Pt>): void {
  const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  if (hole) shape.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  const top = new THREE.Mesh(g, m);
  b.add(top);
  noteRoof(b, ring, y, top, hole);
}

/** Many copies of simple shapes merged into one mesh (bulbs, ties, crown windows). */
export class Pile {
  private geos: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): void {
    const flat = g.index ? g.toNonIndexed() : g;
    if (flat !== g) g.dispose();
    flat.clearGroups();
    flat.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    this.geos.push(flat);
  }
  /** A straight round bar from a to c. */
  bar(a: THREE.Vector3, c: THREE.Vector3, r: number, sides = 5): void {
    const d = c.clone().sub(a);
    const len = d.length();
    if (len < 0.05) return;
    const g = new THREE.CylinderGeometry(r, r, len, sides, 1, true);
    const flat = g.toNonIndexed();
    g.dispose();
    flat.clearGroups();
    flat.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    flat.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
    this.geos.push(flat);
  }
  mesh(b: DistrictBuilder, m: THREE.Material, cast = false): void {
    if (!this.geos.length) return;
    const g = mergeGeometries(this.geos, false)!;
    for (const x of this.geos) x.dispose();
    this.geos = [];
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    b.add(mesh);
  }
}

/** A painted board standing upright, facing `ry` (0 = facing south, +z). It glows after dark. */
export function board(
  b: DistrictBuilder,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  ry: number,
  px: number,
  paint: (c: CanvasRenderingContext2D, w: number, h: number) => void,
  night = 1,
  cut = false,
): THREE.Mesh {
  const cw = Math.round(w * px);
  const ch = Math.round(h * px);
  const t = canvasTexture(b, cw, ch, (c) => paint(c, cw, ch));
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.55 })));
  if (cut) m.alphaTest = 0.5;
  b.nightGlow(m, 0.12, night);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  b.add(mesh);
  return mesh;
}

/** Lettering that fits a box: shrinks the type until it does. */
export function words(c: CanvasRenderingContext2D, text: string, cx: number, cy: number, maxW: number, px: number, font: string, color: string): void {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = font.replace('#', String(Math.round(px)));
  const wide = c.measureText(text).width;
  // measured once and scaled: trying size after size makes the browser build a font for each one
  if (wide > maxW) c.font = font.replace('#', String(Math.max(6, Math.floor((px * maxW) / wide))));
  c.fillStyle = color;
  c.fillText(text, cx, cy);
}

/**
 * The host does not batch a district's meshes, so the district does it as its last step: one mesh for each material, and every plain colour folded
 * into one vertex-coloured material for each surface finish. The landmark is compact, so merging across all of it costs no useful culling.
 */
export function* merge(b: DistrictBuilder): Generator<string, void, void> {
  b.root.updateMatrixWorld(true);
  const night = new Set<THREE.Material>(b.nightMaterials.map((n) => n.mat));
  const finishes = new Map<string, THREE.Material>();
  const buckets = new Map<string, { material: THREE.Material; receive: boolean; cast: boolean; geos: THREE.BufferGeometry[] }>();
  const old: THREE.Mesh[] = [];
  b.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.dynamic || (m as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material)) return; // what moves stays its own
    const src = m.geometry;
    const geo = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(src.attributes)) geo.setAttribute(name, a.clone());
    geo.setIndex(src.index ? src.index.clone() : Array.from({ length: src.getAttribute('position').count }, (_, i) => i));
    geo.applyMatrix4(m.matrixWorld);
    let material: THREE.Material = m.material;
    const s = material as THREE.MeshStandardMaterial;
    if (s.type === 'MeshStandardMaterial' && !s.map && !s.transparent && !s.vertexColors && s.side === THREE.FrontSide && !night.has(s) && s.emissive.getHex() === 0) {
      const key = `${s.roughness}|${s.metalness}`;
      let shared = finishes.get(key);
      if (!shared) finishes.set(key, (shared = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: s.roughness, metalness: s.metalness }))));
      const n = geo.getAttribute('position').count;
      const colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) s.color.toArray(colors, i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      material = shared;
    }
    const key = `${material.uuid}|${m.castShadow}|${m.receiveShadow}|${Object.keys(geo.attributes).sort().join()}`;
    let bucket = buckets.get(key);
    if (!bucket) buckets.set(key, (bucket = { material, receive: m.receiveShadow, cast: m.castShadow, geos: [] }));
    bucket.geos.push(geo);
    old.push(m);
  });
  for (const m of old) {
    m.removeFromParent();
    m.geometry.dispose();
  }
  for (const bucket of buckets.values()) {
    yield 'merge';
    const merged = mergeGeometries(bucket.geos, false);
    if (!merged) throw new Error('nyny: two meshes of one material would not merge');
    for (const g of bucket.geos) g.dispose();
    const mesh = new THREE.Mesh(merged, bucket.material);
    mesh.castShadow = bucket.cast;
    mesh.receiveShadow = bucket.receive;
    b.root.add(mesh);
  }
}
