// Small helpers for this lane's hand-built landmarks: painted pictures the district owns, walls and roofs over a map outline, signs, and materials that
// can keep a tall landmark visible from far off (the skyline rule in world/realBuildingsPaint.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { sharpPicture } from './facadePaint.ts';
import { patch } from '../world/realBuildingsPaint.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import { DECK_TILE_M, deckTexture, rooftopPlant } from '../world/stripGround.ts';

export type Ctx = CanvasRenderingContext2D;
export type Pt = [number, number];

/** A repeating picture the district owns (freed on unload). */
export function picture(b: DistrictBuilder, w: number, h: number, paint: (g: Ctx) => void, sharp = 1): THREE.CanvasTexture {
  if (sharp > 1) {
    const fine = sharpPicture(b, w, h, paint, sharp);
    fine.wrapS = fine.wrapT = THREE.RepeatWrapping;
    return fine;
  }
  const c = b.res.canvas(w, h);
  paint(c.getContext('2d') as Ctx);
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** A material. `night` > 0: its `emissiveMap` (or its `emissive` colour) glows that strongly after dark. `tall`: it follows the skyline rule. */
export function mat(b: DistrictBuilder, p: THREE.MeshStandardMaterialParameters, night = 0, tall = false): THREE.MeshStandardMaterial {
  const m = b.res.material(new THREE.MeshStandardMaterial(p));
  patch(m, tall, false);
  if (night > 0) {
    m.emissiveIntensity = 0;
    b.nightGlow(m, 0, night);
  }
  return m;
}

/** Collects geometry by material; `done` adds one mesh per material to the district. */
export function collector(): { put: (g: THREE.BufferGeometry, m: THREE.Material, cast?: boolean) => void; done: (b: DistrictBuilder) => void } {
  const mg = new Merger();
  return {
    put: (g, m, cast = true) => mg.add(g.index ? g.toNonIndexed() : g, m, cast),
    done: (b) => adopt(b, mg.flush(b)),
  };
}

/** Twice the signed area of a ring in (x, z). */
const turning = (ring: readonly Pt[]): number => ring.reduce((s, [x, z], i) => s + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * z, 0);

/** A wall from p to q, y0 to y1, facing `n`; the picture runs `u0`..`u1` left to right and `v0`..`v1` up. */
export function wall(p: Pt, q: Pt, y0: number, y1: number, n: Pt, u0: number, u1: number, v0: number, v1: number): THREE.BufferGeometry {
  // the end on the viewer's left first, so that the front is the side `n` points to
  const [a, c] = (q[0] - p[0]) * n[1] - (q[1] - p[1]) * n[0] < 0 ? [q, p] : [p, q];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], y0, a[1], c[0], y0, c[1], c[0], y1, c[1], a[0], y0, a[1], c[0], y1, c[1], a[0], y1, a[1]], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 6 }, () => [n[0], 0, n[1]]).flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
}

export interface Edge {
  p: Pt;
  q: Pt;
  /** Outward. */
  n: Pt;
  len: number;
  /** Metres round the ring to `p`. */
  at: number;
}

/** The edges of a ring with their outward normals (slivers under 0.3 m dropped). */
export function edges(ring: readonly Pt[]): Edge[] {
  const out: Edge[] = [];
  const sign = turning(ring) > 0 ? 1 : -1;
  let at = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % ring.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 0.3) continue;
    out.push({ p, q, len, at, n: [(sign * (q[1] - p[1])) / len, (-sign * (q[0] - p[0])) / len] });
    at += len;
  }
  return out;
}

/** Whether a point lies on a ring's outline, within `tol` metres. */
export function onOutline(x: number, z: number, ring: readonly Pt[], tol = 0.6): boolean {
  return ring.some(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) <= tol;
  });
}

const plantPaint = new WeakMap<DistrictBuilder, Map<number, THREE.Material>>();

/** A flat roof with its membrane picture (tinted `color`), and the plant that stands on a roof that size. */
export function flatRoof(b: DistrictBuilder, c: ReturnType<typeof collector>, ring: readonly Pt[], y: number, material: THREE.Material): void {
  const g = roof(ring, y);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 8) / DECK_TILE_M, (uv.getY(i) * 8) / DECK_TILE_M);
  c.put(g, material);
  let paints = plantPaint.get(b);
  if (!paints) plantPaint.set(b, (paints = new Map()));
  for (const q of rooftopPlant(ring.map((p): [number, number] => [p[0], p[1]]), [], `${y}:${Math.round(ring[0][0])}:${Math.round(ring[0][1])}`)) {
    let paint = paints.get(q.color);
    if (!paint) paints.set(q.color, (paint = mat(b, { color: q.color, roughness: 0.8 }, 0, y > 30)));
    const box = new THREE.BoxGeometry(q.w, q.h, q.d);
    box.translate(q.x, y + q.h / 2, q.z);
    c.put(box, paint);
  }
}

/** The membrane for `flatRoof`, tinted. */
export function deck(b: DistrictBuilder, color: number, tall = false): THREE.MeshStandardMaterial {
  return mat(b, { map: deckTexture(b.res), color, roughness: 0.95 }, 0, tall);
}

/** A flat roof over a ring at height y. */
export function roof(ring: readonly Pt[], y: number): THREE.BufferGeometry {
  const tris = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const pos: number[] = [];
  const uv: number[] = [];
  for (const t of tris) {
    // wound so that the face looks up
    const [a, c, d] = t.map((i) => ring[i]);
    for (const [x, z] of (c[1] - a[1]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[1] - a[1]) > 0 ? [a, c, d] : [a, d, c]) {
      pos.push(x, y, z);
      uv.push(x / 8, z / 8);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** A round strut from p (radius r0) to q (radius r1). */
export function tube(p: THREE.Vector3, q: THREE.Vector3, r0: number, r1: number, sides: number, open = true): THREE.BufferGeometry {
  const d = q.clone().sub(p);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), sides, 1, open);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
  return g;
}

export interface SignLook {
  day: string;
  night: string;
  /** The board behind the letters; none: the letters stand on the wall. */
  board?: string;
  tall?: boolean;
}

/** A lettered sign, `w` x `h` metres, just off a wall at (x, y, z) and facing `n`. A tall narrow one stacks its letters. */
export function sign(b: DistrictBuilder, text: string, x: number, y: number, z: number, n: Pt, w: number, h: number, look: SignLook): void {
  const stacked = h > w * 1.5;
  const W = stacked ? 64 : 512;
  const H = stacked ? 512 : Math.max(32, Math.min(256, Math.round((512 * h) / w)));
  const paint = (color: string, back: string | undefined) => (g: Ctx) => {
    g.clearRect(0, 0, W, H);
    if (back) {
      g.fillStyle = back;
      g.fillRect(0, 0, W, H);
    }
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (stacked) {
      const chars = [...text];
      const step = (H - 20) / chars.length;
      g.font = `bold ${Math.min(48, step * 0.95)}px Arial`;
      chars.forEach((c, i) => g.fillText(c, W / 2, 10 + step * (i + 0.5)));
    } else {
      g.font = `bold ${H * 0.72}px Arial`;
      const wide = g.measureText(text).width;
      if (wide > W * 0.92) g.font = `bold ${(H * 0.72 * W * 0.92) / wide}px Arial`;
      g.fillText(text, W / 2, H / 2);
    }
  };
  const map = picture(b, W, H, paint(look.day, look.board));
  const glow = picture(b, W, H, paint(look.night, look.board ? '#000000' : undefined));
  const m = mat(b, { map, emissiveMap: glow, emissive: 0xffffff, alphaTest: 0.3, roughness: 0.6 }, 0.88, look.tall);
  const mesh = new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(w, h)), m);
  mesh.position.set(x + n[0] * 0.35, y, z + n[1] * 0.35);
  mesh.rotation.y = Math.atan2(n[0], n[1]);
  b.add(mesh);
}
