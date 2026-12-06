import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { releaseAfterUpload } from './textureKeep';

/*
 * Truck kit: the helpers every shaped truck (box truck, semi, garbage, tow, food truck, shuttle) is built from.
 *
 * Same idea as the cars in vehicles.ts: every truck is a handful of meshes, one per role (paint, trim, glass, tyres ...),
 * each a merged geometry cached per truck type. Roles are plain coloured MeshStandardMaterials, so `bakeGroup` / `bakeStatic`
 * fold them into the shared vertex-coloured meshes (a truck costs the same two draw calls as a car). The painted-on names
 * (liveries) sample ONE shared atlas, so all the trucks in a view share a single extra draw call.
 * Every geometry keeps exactly position / normal / uv so the static batcher can fold parked trucks.
 * Trucks face +z, wheels sit on y = 0, x is across.
 */

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();

/** Strip to position / normal / uv (adding a dummy uv if missing) and drop the index. */
export function norm(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  for (const name of Object.keys(out.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') out.deleteAttribute(name);
  if (!out.attributes.normal) out.computeVertexNormals();
  if (!out.attributes.uv) out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  out.clearGroups();
  return out;
}

// ---------------------------------------------------------------- roles and materials
const matCache = new Map<string, THREE.MeshStandardMaterial>();
export function std(color: number, roughness = 0.5, metalness = 0): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}|${metalness}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    matCache.set(key, m);
  }
  return m;
}

/** The roles every truck uses besides its own paint colours. */
const FIXED: Record<string, [number, number, number]> = {
  steel: [0x8a9097, 0.42, 0.7], // galvanised / aluminium
  chrome: [0xc9cdd4, 0.25, 0.85],
  dark: [0x1b1c20, 0.8, 0.15], // chassis, bumpers, trim
  rubber: [0x131417, 0.92, 0],
  glass: [0x3d5a78, 0.12, 0.2], // tinted, not black: a lighter blue-grey that still reads as glass
  tint: [0x182231, 0.1, 0.8], // dark opaque glass (a sleeper window over a solid wall)
  seat: [0x4a4d57, 0.9, 0], // the driver's seat: a shade up from the dark trim, so it shows through the glass
  lampW: [0xf4f1e6, 0.3, 0],
  lampR: [0xb01418, 0.4, 0],
  lampA: [0xe9a21a, 0.4, 0],
  plate: [0xe9eef2, 0.5, 0],
  rim: [0xc3c7ce, 0.3, 0.8],
};
export type Palette = Record<string, THREE.Material>;

let clearGlassMat: THREE.MeshStandardMaterial | null = null;
/** See-through tinted glass (one shared transparent material) for the cab of a truck Lou is driving. */
export function clearGlass(): THREE.MeshStandardMaterial {
  return (clearGlassMat ??= new THREE.MeshStandardMaterial({ color: 0x4a6078, roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.42, depthWrite: false }));
}

/** Fixed roles plus the paint roles of this truck: `paint: { box: 0xdcdad4, band: 0xd8352b }`. With `open` the glass is see-through (the cab has to be built with `cabShell`). */
export function palette(paint: Record<string, number>, rough = 0.4, metal = 0.1, open = false): Palette {
  const p: Palette = {};
  for (const [role, [c, r, m]] of Object.entries(FIXED)) p[role] = std(c, r, m);
  for (const [role, c] of Object.entries(paint)) p[role] = std(c, rough, metal);
  if (open) p.glass = clearGlass();
  return p;
}

type Pts = Array<[number, number]>;
/** Sutherland-Hodgman: the part of a closed outline [z, y] on one side of a cut at height `y` (axis 1) or at z (axis 0). */
function clipAxis(pts: Pts, axis: 0 | 1, keep: 'below' | 'above', v: number): Pts {
  const inside = (p: [number, number]) => (keep === 'below' ? p[axis] <= v : p[axis] >= v);
  const cut = (a: [number, number], b: [number, number]): [number, number] => {
    const t = (v - a[axis]) / (b[axis] - a[axis]);
    const o: [number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    o[axis] = v;
    return o;
  };
  const out: Pts = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if (inside(a) && inside(b)) out.push(b);
    else if (inside(a)) out.push(cut(a, b));
    else if (inside(b)) out.push(cut(a, b), b);
  }
  return out;
}
/** The part of an outline [z, y] at or below (or at or above) height `y`. */
export const clipY = (pts: Pts, keep: 'below' | 'above', y: number): Pts => clipAxis(pts, 1, keep, y);
/** The part of an outline [z, y] behind (below) or ahead of (above) `z`. */
export const clipZ = (pts: Pts, keep: 'below' | 'above', z: number): Pts => clipAxis(pts, 0, keep, z);
/** The furthest forward (max) or rearmost (min) z of an outline at height `y`. */
export function edgeZ(pts: Pts, y: number, pick: 'max' | 'min'): number {
  let best = pick === 'max' ? -Infinity : Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if ((a[1] - y) * (b[1] - y) > 0 || a[1] === b[1]) continue;
    const z = a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
    best = pick === 'max' ? Math.max(best, z) : Math.min(best, z);
  }
  return best;
}

// ---------------------------------------------------------------- kit: parts per role, merged
export class Kit {
  readonly lists = new Map<string, THREE.BufferGeometry[]>();
  add(role: string, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): void {
    const g = norm(geo.clone());
    tmpM.compose(V(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), V(sx, sy, sz));
    g.applyMatrix4(tmpM);
    this.raw(role, g);
  }
  raw(role: string, g: THREE.BufferGeometry): void {
    let l = this.lists.get(role);
    if (!l) this.lists.set(role, (l = []));
    l.push(norm(g));
  }
  box(role: string, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): void {
    this.add(role, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
  }
  /** Box with rounded edges (radius r), `seg` segments per corner. */
  rbox(role: string, w: number, h: number, d: number, x: number, y: number, z: number, r = 0.06, seg = 2): void {
    this.add(role, new RoundedBoxGeometry(w, h, d, seg, r), x, y, z);
  }
  /** Cylinder along y (rx/rz tip it). */
  cyl(role: string, rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 10, rx = 0, ry = 0, rz = 0): void {
    this.add(role, new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, rx, ry, rz);
  }
  /** Cylinder lying along z. */
  cylZ(role: string, r: number, len: number, x: number, y: number, z: number, seg = 10): void {
    this.add(role, new THREE.CylinderGeometry(r, r, len, seg), x, y, z, Math.PI / 2, 0, 0);
  }
  /** Cylinder lying across (along x). */
  cylX(role: string, r: number, len: number, x: number, y: number, z: number, seg = 10): void {
    this.add(role, new THREE.CylinderGeometry(r, r, len, seg), x, y, z, 0, 0, Math.PI / 2);
  }
  /** Flat quad (a, b, c, d counter-clockwise seen from outside); optional atlas rect [x0, y0, x1, y1] in px of a `W x H` atlas. */
  quad(role: string, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, rect?: Rect): void {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    let uv: number[];
    if (rect) {
      const u0 = (rect[0] + 1) / LIVERY_W;
      const u1 = (rect[2] - 1) / LIVERY_W;
      const v1 = 1 - (rect[1] + 1) / LIVERY_H;
      const v0 = 1 - (rect[3] - 1) / LIVERY_H;
      uv = [u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1];
    } else uv = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((p) => [p.x, p.y, p.z]), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.raw(role, g);
  }
  /** A quad on a side wall (s = +1 is the +x wall): z0..z1 along, y0..y1 up, at x. Text on a livery rect reads left to right from outside. */
  sideQuad(role: string, s: number, x: number, z0: number, z1: number, y0: number, y1: number, rect?: Rect): void {
    if (s > 0) this.quad(role, V(x, y0, z1), V(x, y0, z0), V(x, y1, z0), V(x, y1, z1), rect);
    else this.quad(role, V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0), rect);
  }
  /** A bar of cross-section w (x) by d (y) from a to b. */
  strut(role: string, a: THREE.Vector3, b: THREE.Vector3, w: number, d: number): void {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const g = norm(new THREE.BoxGeometry(w, d, len));
    tmpQ.setFromUnitVectors(V(0, 0, 1), dir.normalize());
    tmpM.compose(a.clone().add(b).multiplyScalar(0.5), tmpQ, V(1, 1, 1));
    g.applyMatrix4(tmpM);
    this.raw(role, g);
  }
  /**
   * A cab Lou can be seen in. The closed model's cab is one solid block, so a driver and a seat inside it can never show. Here
   * the outline is cut at the sill (belt line) and at the head of the glass: below the sill are two thin door panels, ahead of
   * `cowlFrom` a solid cowl up to `cowlTop` (the bonnet and the base of the windscreen), a bulkhead behind the seat at `from`
   * and a floor (the seat and the wheel stand inside); above the head is the roof slab; between them are the pillars and the
   * tinted side glass. Behind `from` (a sleeper) the cab stays one solid block. Built only for the truck Lou has taken; the
   * windscreen is the caller's.
   */
  cabShell(role: string, pts: Pts, width: number, bevel: number, sill: number, head: number, o: { posts?: number[]; floor?: number; from?: number; cowlFrom: number; cowlTop?: number }): void {
    const floor = o.floor ?? 1.1;
    const cowlTop = o.cowlTop ?? sill;
    const from = o.from ?? Math.min(...pts.map((p) => p[0]));
    const zLen = (g: Pts) => (g.length > 2 ? Math.max(...g.map((p) => p[0])) - Math.min(...g.map((p) => p[0])) : 0);
    const body = clipZ(pts, 'above', from);
    const solid = clipZ(pts, 'below', from);
    if (zLen(solid) > 0.15) this.add(role, profile(solid, width, bevel));
    const hw = width / 2;
    const mid = (sill + head) / 2;
    const zf = (y: number) => edgeZ(pts, y, 'max');
    const sides = clipY(clipZ(body, 'below', o.cowlFrom), 'below', sill);
    for (const s of [-1, 1]) this.add(role, profile(sides, 0.1, 0.03), s * (hw - 0.05));
    this.add(role, profile(clipY(clipZ(body, 'above', o.cowlFrom), 'below', cowlTop), width, bevel)); // the bonnet and cowl
    this.box(role, width - 0.16, head - floor, 0.1, 0, (head + floor) / 2, from + 0.07); // the bulkhead behind the seat
    this.box('dark', width - 0.16, 0.05, o.cowlFrom - from - 0.1, 0, floor - 0.025, (o.cowlFrom + from) / 2); // the floor
    this.add(role, profile(clipY(body, 'above', head), width, Math.min(bevel, 0.03)));
    const gx = hw + 0.008;
    for (const s of [-1, 1]) {
      const yz = Math.max(sill, cowlTop);
      this.strut(role, V(s * (hw - 0.09), yz, zf(yz) - 0.05), V(s * (hw - 0.09), head, zf(head) - 0.05), 0.14, 0.1);
      for (const z of [from + 0.08, ...(o.posts ?? [])]) this.box(role, 0.08, head - sill, 0.08, s * (hw - 0.03), mid, z);
      // the side glass: one pane, or (a cowl higher than the sill) the door pane and a smaller one ahead of it
      if (cowlTop <= sill + 0.001) this.sideTrap('glass', s, s * gx, from + 0.12, zf(sill) - 0.12, zf(head) - 0.12, sill, head);
      else {
        this.sideTrap('glass', s, s * gx, from + 0.12, o.cowlFrom, o.cowlFrom, sill, head);
        this.sideTrap('glass', s, s * gx, o.cowlFrom, zf(cowlTop) - 0.12, zf(head) - 0.12, cowlTop, head);
      }
    }
  }
  /** A trapezoid on a side wall: z0 at the rear edge, z1lo / z1hi the front edge at y0 / y1 (a raked A-pillar). */
  sideTrap(role: string, s: number, x: number, z0: number, z1lo: number, z1hi: number, y0: number, y1: number): void {
    if (s > 0) this.quad(role, V(x, y0, z1lo), V(x, y0, z0), V(x, y1, z0), V(x, y1, z1hi));
    else this.quad(role, V(x, y0, z0), V(x, y0, z1lo), V(x, y1, z1hi), V(x, y1, z0));
  }
  /** A quad on the front (+z) wall: x0..x1, y0..y1, at z. */
  frontQuad(role: string, z: number, x0: number, x1: number, y0: number, y1: number, rect?: Rect): void {
    this.quad(role, V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z), rect);
  }
  /** A quad on the rear (-z) wall. */
  rearQuad(role: string, z: number, x0: number, x1: number, y0: number, y1: number, rect?: Rect): void {
    this.quad(role, V(x1, y0, z), V(x0, y0, z), V(x0, y1, z), V(x1, y1, z), rect);
  }
  /** Tyre (rounded section) with a rim disc, axle along x, centred at (x, r, z). */
  wheel(x: number, z: number, r: number, w: number, outward: number, seg = 14): void {
    this.add('rubber', tyreGeo(r, w, seg), x, r, z);
    this.add('rim', new THREE.CylinderGeometry(r * 0.62, r * 0.62, w * 0.9, seg), x + outward * w * 0.06, r, z, 0, 0, Math.PI / 2);
    this.add('dark', new THREE.CylinderGeometry(r * 0.2, r * 0.2, w * 0.98, 8), x + outward * w * 0.08, r, z, 0, 0, Math.PI / 2);
  }
  merged(): Map<string, THREE.BufferGeometry> {
    const out = new Map<string, THREE.BufferGeometry>();
    for (const [role, l] of this.lists) {
      const g = l.length === 1 ? l[0] : mergeGeometries(l, false);
      if (!g) continue;
      g.computeBoundingSphere();
      out.set(role, g);
    }
    return out;
  }
}

/** Tyre with a rounded section, axle along x, centred at the origin. */
export function tyreGeo(r: number, w: number, seg = 14): THREE.BufferGeometry {
  const hw = w / 2;
  const pts = [[r * 0.6, -hw], [r - 0.03, -hw], [r, -hw + 0.06], [r, hw - 0.06], [r - 0.03, hw], [r * 0.6, hw]].map(([a, b]) => new THREE.Vector2(a, b));
  const g = new THREE.LatheGeometry(pts, seg);
  g.rotateZ(Math.PI / 2);
  return g;
}

/**
 * Side-profile extrusion: shape x = truck z, shape y = height; extruded across `width` (centred on x = 0) with a rounded edge
 * (bevel) and creased normals, so a cab, hood or body has a real silhouette instead of stacked boxes.
 */
export function profile(pts: Array<[number, number]>, width: number, bevel = 0.06, bevelSegments = 2): THREE.BufferGeometry {
  const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const depth = Math.max(0.01, width - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments, curveSegments: 3, steps: 1 });
  g.rotateY(-Math.PI / 2);
  g.translate(depth / 2, 0, 0);
  return toCreasedNormals(norm(g), 0.75);
}

/** A closed outline for `profile`, starting rear-bottom, with round wheel arches cut in the bottom edge. */
export function archPoints(bottomY: number, arches: Array<{ z: number; r: number }>, z0: number, z1: number, seg = 7): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  // bottom edge, front (z1) to rear (z0), arches sorted front to rear
  const sorted = [...arches].sort((a, b) => b.z - a.z);
  pts.push([z1, bottomY]);
  for (const a of sorted) {
    pts.push([a.z + a.r, bottomY]);
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * Math.PI;
      pts.push([a.z + Math.cos(t) * a.r, bottomY + Math.sin(t) * a.r]);
    }
    pts.push([a.z - a.r, bottomY]);
  }
  pts.push([z0, bottomY]);
  return pts;
}

/**
 * Roles whose shadow nobody can tell (glass, chrome, rims, lamps, plates, rails and steps): they do not cast one. A parked
 * truck is baked into the street by 64 m cell, material and shadow flag, and each of these small roles would otherwise add a
 * shadow-casting mesh to every cell a truck stands in (two draw calls each, with the shadow pass).
 */
const NO_SHADOW = new Set(['glass', 'chrome', 'rim', 'plate', 'lampW', 'lampR', 'lampA', 'steel']);
/** Build the meshes of a merged kit with a palette: one mesh per role. */
export function assemble(kit: Map<string, THREE.BufferGeometry>, pal: Palette, shadowRoles: string[] = []): THREE.Group {
  const g = new THREE.Group();
  for (const [role, geo] of kit) {
    const m = pal[role];
    if (!m) throw new Error(`truck role without a material: ${role}`);
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = shadowRoles.length ? shadowRoles.includes(role) : !(m as THREE.MeshBasicMaterial).isMeshBasicMaterial && !NO_SHADOW.has(role);
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

// ---------------------------------------------------------------- liveries: the painted-on names (one shared atlas)
export type Rect = readonly [number, number, number, number];
export const LIVERY_W = 1024;
export const LIVERY_H = 1280;
/** Six box-truck side panels (3.2 : 1). */
export const BOX_PANELS: Rect[] = [[0, 0, 512, 160], [512, 0, 1024, 160], [0, 160, 512, 320], [512, 160, 1024, 320], [0, 320, 512, 480], [512, 320, 1024, 480]];
/** Two food-truck side panels. */
export const FOOD_PANELS: Rect[] = [[0, 480, 512, 680], [512, 480, 1024, 680]];
/** Three trailer bands (10 : 1). */
export const TRAILER_PANELS: Rect[] = [[0, 680, 1024, 780], [0, 780, 1024, 880], [0, 880, 1024, 980]];
export const GARBAGE_PANEL: Rect = [0, 980, 512, 1140];
export const SHUTTLE_PANEL: Rect = [512, 980, 1024, 1140];
export const TOW_PANEL: Rect = [0, 1140, 512, 1280];
export const SOLID_WHITE: Rect = [512, 1140, 1024, 1280];

let atlasTex: THREE.CanvasTexture | null = null;
function liveryAtlas(): THREE.CanvasTexture {
  if (atlasTex) return atlasTex;
  const c = document.createElement('canvas');
  c.width = LIVERY_W;
  c.height = LIVERY_H;
  const draw = (cv: HTMLCanvasElement): void => {
    const ctx = cv.getContext('2d')!;
    const fill = (r: Rect, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    };
    const text = (s: string, x: number, y: number, size: number, col: string, w: number, align: CanvasTextAlign = 'left', font = 'system-ui, Segoe UI, sans-serif', weight = 'bold') => {
      ctx.fillStyle = col;
      ctx.font = `${weight} ${size}px ${font}`;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(s, x, y, w);
    };
    fill([0, 0, LIVERY_W, LIVERY_H], '#eeece6');
    const [b0, b1, b2, b3, b4, b5] = BOX_PANELS;
    // 0 Silver State Linen: white box, blue swoosh
    fill(b0, '#f1f1ee');
    ctx.fillStyle = '#1f4f9a';
    ctx.beginPath();
    ctx.moveTo(b0[0], b0[1] + 118);
    ctx.quadraticCurveTo(b0[0] + 250, b0[1] + 70, b0[2], b0[1] + 110);
    ctx.lineTo(b0[2], b0[3]);
    ctx.lineTo(b0[0], b0[3]);
    ctx.fill();
    text('SILVER STATE', b0[0] + 26, b0[1] + 46, 54, '#1f4f9a', 330, 'left', 'Georgia, serif');
    text('LINEN SUPPLY', b0[0] + 26, b0[1] + 100, 34, '#3a3d44', 300);
    text('Hotel • Casino • Hospital', b0[0] + 256, b0[1] + 140, 22, '#ffffff', 300, 'center', undefined, '600');
    // 1 Desert Bloom Produce: green
    fill(b1, '#fbfaf0');
    fill([b1[0], b1[1], b1[2], b1[1] + 34], '#2e7d3a');
    fill([b1[0], b1[3] - 30, b1[2], b1[3]], '#2e7d3a');
    ctx.fillStyle = '#e6572a';
    ctx.beginPath();
    ctx.arc(b1[0] + 70, b1[1] + 88, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b9a48';
    ctx.fillRect(b1[0] + 62, b1[1] + 38, 16, 20);
    text('DESERT BLOOM', b1[0] + 130, b1[1] + 78, 52, '#2e7d3a', 360, 'left', 'Georgia, serif');
    text('FRESH PRODUCE • DAILY', b1[0] + 130, b1[1] + 120, 26, '#444', 360, 'left', undefined, '600');
    // 2 Neon City Beverage: purple / pink
    fill(b2, '#1c1233');
    fill([b2[0], b2[1] + 110, b2[2], b2[1] + 122], '#ff3d9a');
    fill([b2[0], b2[1] + 126, b2[2], b2[1] + 134], '#2de2ff');
    text('NEON CITY', b2[0] + 256, b2[1] + 52, 62, '#ff7ac0', 460, 'center');
    text('BEVERAGE CO.', b2[0] + 256, b2[1] + 98, 38, '#ffffff', 420, 'center');
    text('Cold • Local • Loud', b2[0] + 256, b2[1] + 148, 22, '#2de2ff', 400, 'center', undefined, '600');
    // 3 Lucky Seven Foodservice: red / gold
    fill(b3, '#f6efe0');
    fill([b3[0], b3[1], b3[0] + 120, b3[3]], '#b3261e');
    text('7', b3[0] + 60, b3[1] + 84, 118, '#ffd24d', 100, 'center', 'Georgia, serif');
    text('LUCKY SEVEN', b3[0] + 140, b3[1] + 56, 56, '#b3261e', 360, 'left', 'Georgia, serif');
    text('FOODSERVICE', b3[0] + 142, b3[1] + 106, 40, '#3a3d44', 350);
    text('Strip kitchens since 1987', b3[0] + 142, b3[1] + 142, 22, '#7a5a1a', 350, 'left', undefined, '600');
    // 4 Red Rock Ice: teal / white
    fill(b4, '#e8f4f6');
    fill([b4[0], b4[1] + 120, b4[2], b4[3]], '#157a8a');
    text('RED ROCK ICE', b4[0] + 256, b4[1] + 56, 66, '#157a8a', 470, 'center');
    text('& COLD STORAGE', b4[0] + 256, b4[1] + 108, 34, '#3a3d44', 400, 'center');
    text('PACKAGED ICE • 24/7', b4[0] + 256, b4[1] + 142, 24, '#ffffff', 400, 'center', undefined, '600');
    // 5 Mojave Fresh Bakery: cream / brown
    fill(b5, '#f7ecd2');
    fill([b5[0], b5[1], b5[2], b5[1] + 26], '#7a4a24');
    fill([b5[0], b5[3] - 26, b5[2], b5[3]], '#7a4a24');
    text('MOJAVE FRESH', b5[0] + 256, b5[1] + 70, 60, '#7a4a24', 460, 'center', 'Georgia, serif');
    text('BAKERY & BREADS', b5[0] + 256, b5[1] + 116, 34, '#a8672f', 420, 'center');
    // food trucks
    const [f0, f1] = FOOD_PANELS;
    fill(f0, '#ff7a1a');
    fill([f0[0], f0[1], f0[2], f0[1] + 36], '#1b7f6b');
    fill([f0[0], f0[3] - 30, f0[2], f0[3]], '#1b7f6b');
    text('EL GATO', f0[0] + 256, f0[1] + 92, 80, '#ffffff', 470, 'center');
    text('TACOS', f0[0] + 256, f0[1] + 150, 56, '#1b1c20', 400, 'center');
    fill(f1, '#1b1c20');
    fill([f1[0], f1[1], f1[2], f1[1] + 30], '#d9302a');
    fill([f1[0], f1[3] - 30, f1[2], f1[3]], '#d9302a');
    text('SMOKEHOUSE', f1[0] + 256, f1[1] + 88, 66, '#ffd24d', 470, 'center');
    text('BBQ', f1[0] + 256, f1[1] + 152, 62, '#ffffff', 300, 'center');
    // trailers
    const [t0, t1, t2] = TRAILER_PANELS;
    fill(t0, '#f4f4f1');
    fill([t0[0], t0[3] - 22, t0[2], t0[3]], '#c8202c');
    text('SILVER STATE FREIGHT LINES', t0[0] + 512, t0[1] + 44, 64, '#1f4f9a', 960, 'center');
    fill(t1, '#15161a');
    fill([t1[0], t1[3] - 18, t1[2], t1[3]], '#e5b54a');
    text('NEON LIGHT PRODUCTIONS', t1[0] + 512, t1[1] + 40, 60, '#e5b54a', 900, 'center');
    text('TOUR LOGISTICS • LIVE EVENTS', t1[0] + 512, t1[1] + 80, 22, '#ffffff', 700, 'center', undefined, '600');
    fill(t2, '#f4f4f1');
    fill([t2[0], t2[3] - 22, t2[2], t2[3]], '#2e7d3a');
    text('HIGH DESERT TRANSPORT', t2[0] + 512, t2[1] + 44, 64, '#2e7d3a', 960, 'center');
    // garbage truck: Silver State Disposal
    fill(GARBAGE_PANEL, '#f1f1ee');
    fill([GARBAGE_PANEL[0], GARBAGE_PANEL[1], GARBAGE_PANEL[2], GARBAGE_PANEL[1] + 24], '#1f7a3a');
    text('SILVER STATE', GARBAGE_PANEL[0] + 256, GARBAGE_PANEL[1] + 76, 62, '#1f7a3a', 460, 'center', 'Georgia, serif');
    text('DISPOSAL', GARBAGE_PANEL[0] + 256, GARBAGE_PANEL[1] + 124, 42, '#3a3d44', 400, 'center');
    // shuttle
    fill(SHUTTLE_PANEL, '#f1f1ee');
    fill([SHUTTLE_PANEL[0], SHUTTLE_PANEL[1] + 58, SHUTTLE_PANEL[2], SHUTTLE_PANEL[1] + 100], '#1f4a8a');
    text('RENTAL CAR SHUTTLE', SHUTTLE_PANEL[0] + 256, SHUTTLE_PANEL[1] + 30, 40, '#1f4a8a', 470, 'center');
    text('TERMINAL 1 • EVERY 10 MIN', SHUTTLE_PANEL[0] + 256, SHUTTLE_PANEL[1] + 80, 30, '#ffffff', 470, 'center');
    text('FREE', SHUTTLE_PANEL[0] + 256, SHUTTLE_PANEL[1] + 130, 34, '#1f4a8a', 200, 'center');
    // tow truck door decal
    fill(TOW_PANEL, '#15161a');
    text('STRIP TOWING', TOW_PANEL[0] + 256, TOW_PANEL[1] + 52, 56, '#ffd24d', 460, 'center');
    text('24 HR • (702) 555-0142', TOW_PANEL[0] + 256, TOW_PANEL[1] + 104, 30, '#ffffff', 460, 'center', undefined, '600');
    fill(SOLID_WHITE, '#f0eee8');
  };
  draw(c);
  atlasTex = new THREE.CanvasTexture(c);
  atlasTex.colorSpace = THREE.SRGBColorSpace;
  atlasTex.anisotropy = 4;
  return releaseAfterUpload(atlasTex, draw, 'truck liveries');
}
let liveryMatShared: THREE.MeshStandardMaterial | null = null;
/** Lit atlas material for the painted-on names (shared by every truck). */
export function liveryMat(): THREE.MeshStandardMaterial {
  return (liveryMatShared ??= new THREE.MeshStandardMaterial({ map: liveryAtlas(), roughness: 0.45, metalness: 0.05 }));
}
