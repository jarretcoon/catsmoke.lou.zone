// Excalibur's shared shapes: walls and flat roofs raised on a mapped outline, battlements, turret roofs, and the boxes that make an outline solid.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { mesh } from './heroLuxorKit.ts';
import { ORIGIN } from './heroExcaliburPlan.ts';
import type { Ring } from './heroExcaliburPlan.ts';
import { noteRoof } from './roofTops.ts';
import { skin } from './rowGeo.ts';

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

/** Upright faces round an outline from y0 to y1; the picture repeats every `bay` metres along and `floor` metres up. */
export function walls(b: DistrictBuilder, pts: readonly THREE.Vector2[], y0: number, y1: number, m: THREE.Material, bay: number, floor: number): void {
  const pos: number[] = [];
  const uv: number[] = [];
  let run = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    const len = a.distanceTo(c);
    if (len < 0.05) continue;
    // whole bays on every face, so no window is cut at a corner
    const bays = Math.max(1, Math.round(len / bay));
    const u0 = run;
    const u1 = run + bays;
    run = u1;
    const v = (y1 - y0) / floor;
    pos.push(a.x, y0, a.y, c.x, y0, c.y, c.x, y1, c.y, a.x, y0, a.y, c.x, y1, c.y, a.x, y1, a.y);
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
  const tris = THREE.ShapeUtils.triangulateShape(list, []);
  const pos: number[] = [];
  const uv: number[] = [];
  for (const t of tris) {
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

/** Battlements along the top of an outline: a tooth every `step` metres. */
export function merlons(b: DistrictBuilder, pts: readonly THREE.Vector2[], y: number, m: THREE.Material, step = 3, size = 1.4): void {
  const tooth = new THREE.BoxGeometry(size, size * 1.15, 0.7);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    const len = a.distanceTo(c);
    const n = Math.floor(len / step);
    if (!n) continue;
    const angle = -Math.atan2(c.y - a.y, c.x - a.x);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const o = mesh(b, tooth, m, a.x + (c.x - a.x) * t, y + size * 0.55, a.y + (c.y - a.y) * t);
      o.rotation.y = angle;
    }
  }
}

/** The lit windows and uplit roofs that still show from half a mile: points of added light, out of the haze's reach, night only. */
export type Lights = { pos: number[]; col: number[] };

export function spark(l: Lights, x: number, y: number, z: number, c: THREE.Color): void {
  l.pos.push(x, y, z);
  l.col.push(c.r, c.g, c.b);
}

export function twinkle(b: DistrictBuilder, l: Lights): THREE.Points {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(l.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(l.col, 3));
  const m = b.res.material(new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  b.every((_dt, _t, night) => {
    m.opacity = 0.85 * night;
    m.visible = night > 0.02;
  });
  return new THREE.Points(b.res.geometry(g), m);
}

/** A conical turret roof with its flared eave and gilt finial, its foot at y. */
export function cone(b: DistrictBuilder, x: number, y: number, z: number, r: number, h: number, m: THREE.Material, gilt: THREE.Material, sides = 20, lights?: Lights): void {
  if (lights) {
    const c = (m as THREE.MeshStandardMaterial).color;
    for (let i = 0; i < 8; i++) spark(lights, x + Math.cos((i / 8) * Math.PI * 2) * r * 0.68, y + h * 0.36, z + Math.sin((i / 8) * Math.PI * 2) * r * 0.68, c);
  }
  const profile = [[r * 1.22, 0], [r * 0.98, h * 0.07], [r * 0.62, h * 0.38], [r * 0.3, h * 0.68], [0.02, h]].map(([px, py]) => new THREE.Vector2(px, py));
  mesh(b, new THREE.LatheGeometry(profile, sides), m, x, y, z);
  mesh(b, new THREE.SphereGeometry(Math.max(0.25, r * 0.11), 10, 8), gilt, x, y + h + 0.1, z);
  mesh(b, new THREE.CylinderGeometry(0.05, 0.09, Math.max(1.2, r * 0.5), 6), gilt, x, y + h + Math.max(0.6, r * 0.25), z);
}

/** Solid boxes filling an outline on a grid of `cell` metres, neighbouring cells merged: the cat cannot walk into it. */
export function solid(b: DistrictBuilder, pts: readonly THREE.Vector2[], y0: number, y1: number, cell = 5): void {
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
