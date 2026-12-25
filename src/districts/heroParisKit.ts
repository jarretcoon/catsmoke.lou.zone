// Shapes the Paris files share: owned pictures and materials, walls and roofs raised on a mapped outline, many steel beams as one mesh, and the
// lines and points of added light that still show from half a mile.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { sharpPicture } from './facadePaint.ts';
import { paintNow } from '../streaming/plainCanvas.ts';
import { ORIGIN } from './heroParisPlan.ts';
import type { Ring } from './heroParisPlan.ts';
import { noteRoof } from './roofTops.ts';
import { skin } from './rowGeo.ts';

export type Ctx = CanvasRenderingContext2D;

/** A picture the district owns (freed on unload). */
export function picture(b: DistrictBuilder, w: number, h: number, paint: (g: Ctx) => void, repeat = true, sharp = 1): THREE.CanvasTexture {
  if (sharp > 1) {
    const fine = sharpPicture(b, w, h, paint, sharp);
    if (repeat) fine.wrapS = fine.wrapT = THREE.RepeatWrapping;
    return fine;
  }
  const c = b.res.canvas(w, h);
  const g = c.getContext('2d') as Ctx;
  paint(g);
  paintNow(g);
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export const std = (b: DistrictBuilder, p: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => b.res.material(new THREE.MeshStandardMaterial(p));

/** A material that glows at night: its picture (or colour) is also its emissive one. */
export function lit(b: DistrictBuilder, p: THREE.MeshStandardMaterialParameters, day: number, night: number): THREE.MeshStandardMaterial {
  const m = std(b, { emissive: 0xffffff, ...p });
  m.emissiveIntensity = day;
  b.nightGlow(m, day, night);
  return m;
}

/** Adds a mesh that casts and takes shadows. */
export function mesh(b: DistrictBuilder, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const o = new THREE.Mesh(b.res.geometry(g), m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  b.root.add(o);
  return o;
}

/** A box given by its edges, in the district's own numbers. */
export function slab(b: DistrictBuilder, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material): THREE.Mesh {
  return mesh(b, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/** A mapped outline in the district's own numbers, turned so that walls raised on it face outward. */
export function local(ring: Ring): THREE.Vector2[] {
  const pts = ring.map(([x, z]) => new THREE.Vector2(x - ORIGIN.x, z - ORIGIN.z));
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    area += a.x * c.y - c.x * a.y;
  }
  return area < 0 ? pts : pts.reverse();
}

/** The outline moved `d` metres inward (a negative d moves it out), corner by corner. */
export function inset(pts: readonly THREE.Vector2[], d: number): THREE.Vector2[] {
  const n = pts.length;
  // for an outline turned as `local` turns it, the inside is to this side of each edge
  const inward = (a: THREE.Vector2, c: THREE.Vector2) => new THREE.Vector2(c.y - a.y, a.x - c.x).normalize();
  return pts.map((p, i) => {
    const n0 = inward(pts[(i + n - 1) % n], p);
    const n1 = inward(p, pts[(i + 1) % n]);
    const mid = n0.clone().add(n1);
    const k = mid.lengthSq() < 0.05 ? 1 : d / Math.max(0.35, 1 + n0.dot(n1));
    return p.clone().addScaledVector(mid, k);
  });
}

/** Upright faces from y0 to y1 between an outline and (optionally) a second outline above it; the picture repeats every `bay` by `floor` metres. */
export function walls(b: DistrictBuilder, pts: readonly THREE.Vector2[], y0: number, y1: number, m: THREE.Material, bay: number, floor: number, top: readonly THREE.Vector2[] = pts): void {
  const pos: number[] = [];
  const uv: number[] = [];
  let run = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    const a = pts[i];
    const c = pts[j];
    const len = a.distanceTo(c);
    if (len < 0.05) continue;
    // whole bays on every face, so no window is cut at a corner
    const bays = Math.max(1, Math.round(len / bay));
    const u0 = run;
    const u1 = run + bays;
    run = u1;
    const v = (y1 - y0) / floor;
    const a1 = top[i];
    const c1 = top[j];
    pos.push(a.x, y0, a.y, c.x, y0, c.y, c1.x, y1, c1.y, a.x, y0, a.y, c1.x, y1, c1.y, a1.x, y1, a1.y);
    uv.push(u0, 0, u1, 0, u1, v, u0, 0, u1, v, u0, v);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  mesh(b, g, m);
}

/** The flat top of an outline at height y. */
export function lid(b: DistrictBuilder, pts: readonly THREE.Vector2[], y: number, m: THREE.Material): void {
  const list = [...pts];
  const pos: number[] = [];
  const uv: number[] = [];
  for (const t of THREE.ShapeUtils.triangulateShape(list, [])) {
    // face up whichever way round the triangulator gave it
    const [a, c, d] = t.map((i) => list[i]);
    const up = (c.y - a.y) * (d.x - a.x) - (c.x - a.x) * (d.y - a.y) > 0;
    for (const p of up ? [a, c, d] : [a, d, c]) {
      pos.push(p.x, y, p.y);
      uv.push(p.x / 8, p.y / 8);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  noteRoof(b, list.map((p) => [p.x, p.y] as const), y, mesh(b, g, m));
}

/** Solid boxes filling an outline on a grid of `cell` metres, neighbouring cells merged: the cat cannot walk into it. */
export function solid(b: DistrictBuilder, pts: readonly THREE.Vector2[], y0: number, y1: number, cell = 6): void {
  const inside = (x: number, z: number) => {
    let hit = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i];
      const c = pts[j];
      if (a.y > z !== c.y > z && x < ((c.x - a.x) * (z - a.y)) / (c.y - a.y) + a.x) hit = !hit;
    }
    return hit;
  };
  const xs = pts.map((p) => p.x);
  const zs = pts.map((p) => p.y);
  const x0 = Math.min(...xs);
  const z0 = Math.min(...zs);
  const nx = Math.ceil((Math.max(...xs) - x0) / cell);
  const nz = Math.ceil((Math.max(...zs) - z0) / cell);
  let open = new Map<string, number>(); // a run of cells "i0:i1" and the row it began on
  for (let k = 0; k <= nz; k++) {
    const runs = new Set<string>();
    for (let i = 0, from = -1; i <= nx; i++) {
      const on = k < nz && i < nx && inside(x0 + (i + 0.5) * cell, z0 + (k + 0.5) * cell);
      if (on && from < 0) from = i;
      if (!on && from >= 0) {
        runs.add(`${from}:${i}`);
        from = -1;
      }
    }
    const next = new Map<string, number>();
    for (const run of runs) next.set(run, open.get(run) ?? k);
    for (const [run, row] of open) {
      if (runs.has(run)) continue;
      const [i0, i1] = run.split(':').map(Number);
      b.collider(x0 + i0 * cell, x0 + i1 * cell, z0 + row * cell, z0 + k * cell, y0, y1, true);
    }
    open = next;
  }
  skin(b, pts.map((p) => [p.x, p.y] as const), { x: 0, z: 0 }, y0, y1); // the squares stop short of the walls
}

/** Steel: square bars between two points, all gathered into one mesh. */
export class Beams {
  private pos: number[] = [];

  add(a: THREE.Vector3, c: THREE.Vector3, w: number): void {
    const along = c.clone().sub(a);
    if (along.lengthSq() < 1e-4) return;
    along.normalize();
    const side = new THREE.Vector3(0, 1, 0).cross(along);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize().multiplyScalar(w / 2);
    const up = along.clone().cross(side).normalize().multiplyScalar(w / 2);
    const q = (p: THREE.Vector3, s: number, u: number) => p.clone().addScaledVector(side, s).addScaledVector(up, u);
    const near = [q(a, -1, -1), q(a, 1, -1), q(a, 1, 1), q(a, -1, 1)];
    const far = [q(c, -1, -1), q(c, 1, -1), q(c, 1, 1), q(c, -1, 1)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      for (const v of [near[i], near[j], far[j], far[i]]) this.pos.push(v.x, v.y, v.z);
    }
  }

  build(b: DistrictBuilder, m: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.pos.length / 3) * 2), 2));
    // four corners to a side, shared by its two triangles
    g.setIndex(Array.from({ length: this.pos.length / 12 }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)).flat());
    g.computeVertexNormals();
    return mesh(b, g, m);
  }
}

/** Lines and points of added light, out of the haze's reach, night only: add the returned objects after the bake. */
export class Glow {
  private lines: number[] = [];
  private lineColors: number[] = [];
  private points: number[] = [];
  private pointColors: number[] = [];

  line(a: THREE.Vector3, c: THREE.Vector3, color: THREE.Color): void {
    this.lines.push(a.x, a.y, a.z, c.x, c.y, c.z);
    this.lineColors.push(color.r, color.g, color.b, color.r, color.g, color.b);
  }

  point(x: number, y: number, z: number, color: THREE.Color): void {
    this.points.push(x, y, z);
    this.pointColors.push(color.r, color.g, color.b);
  }

  build(b: DistrictBuilder): THREE.Object3D[] {
    const geo = (pos: number[], col: number[]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return b.res.geometry(g);
    };
    const shared = { vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false } as const;
    const lm = b.res.material(new THREE.LineBasicMaterial(shared));
    const pm = b.res.material(new THREE.PointsMaterial({ ...shared, size: 2.2, sizeAttenuation: false }));
    const out = [new THREE.LineSegments(geo(this.lines, this.lineColors), lm), new THREE.Points(geo(this.points, this.pointColors), pm)];
    b.every((_dt, _t, night) => {
      lm.opacity = 0.9 * night;
      pm.opacity = 0.85 * night;
      for (const o of out) o.visible = night > 0.02;
    });
    return out;
  }
}
