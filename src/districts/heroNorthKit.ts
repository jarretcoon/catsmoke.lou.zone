// What Hilton Grand Vacations Club and Sky Las Vegas are both built with: painted walls (heroNynyKit's Skin) given in a front's own numbers, belts round an
// outline, gravel with stones on it, low lights along a path.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import { FLOOR_Y, grown } from './heroChapelKit.ts';
import type { Frame, Kit } from './heroChapelKit.ts';
import type { P } from './heroChapelsPlan.ts';
import type { Faces, P2 } from './heroFaces.ts';
import type { Flood, Skin } from './heroNynyKit.ts';
import { mesh, picture } from './heroParisKit.ts';
import { lampGround } from '../world/groundGlow.ts';

export interface Lie {
  /** The light thrown up the wall after dark. */
  flood?: Flood;
  /** Where the floors are counted from. */
  base?: number;
  /** The bare wall, without windows. */
  plain?: boolean;
}

/** A wall of a skin from (u0, v0), at the viewer's left, to (u1, v1). */
export function skinWall(s: Skin, F: Frame, u0: number, v0: number, u1: number, v1: number, y0: number, y1: number, o: Lie = {}): void {
  const [a, c] = [F.g(u0, v0), F.g(u1, v1)];
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
  s.wall(a, c, (a[1] - c[1]) / l, (c[0] - a[0]) / l, y0, y1, o.flood, o.base, o.plain);
}

/** The walls of an outline given in a front's numbers, along the front from left to right and on round it. `only`: which of its sides. */
export function around(s: Skin, F: Frame, ring: readonly P[], y0: number, y1: number, o: Lie = {}, only: (len: number, i: number) => boolean = () => true): void {
  ring.forEach(([u, v], i) => {
    const [p, q] = ring[(i + 1) % ring.length];
    if (only(Math.hypot(p - u, q - v), i)) skinWall(s, F, u, v, p, q, y0, y1, o);
  });
}

/** A band round an outline (the district's own numbers), standing `d` off it, open neither above nor below. */
export function belt(f: Faces, ring: readonly P2[], y0: number, y1: number, d: number, c: number, under = c): void {
  const wide = grown(ring, d);
  let area = 0;
  wide.forEach((p, i) => (area += p[0] * wide[(i + 1) % wide.length][1] - wide[(i + 1) % wide.length][0] * p[1]));
  const loop = area > 0 ? wide : [...wide].reverse();
  const inner = area > 0 ? ring : [...ring].reverse();
  const shut = <T>(l: readonly T[]): T[] => [...l, l[0]];
  f.wall(shut(loop), y0, y1, { c, m: 1e6 });
  f.shelf(shut(inner), shut(loop), y0, false, under);
  f.shelf(shut(inner), shut(loop), y1, true, c);
}

/** Desert gravel over a ring of the map, or over several in one drawing, on the block's concrete and under its roads (plazaFloor's height). `over`: its level and depth
 *  offset where it lies on a mapped car park or yard and has to win from that from far off too. */
export function gravel(b: DistrictBuilder, ring: readonly P[] | readonly (readonly P[])[], o: { readonly x: number; readonly z: number }, over?: { readonly y: number; readonly offset: number }): void {
  const map = picture(b, 256, 256, (g) => {
    g.fillStyle = '#b59a86';
    g.fillRect(0, 0, 256, 256);
    let s = 11;
    const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) {
      const [x, y, w, t] = [r() * 256, r() * 256, 1.6 + r() * 3.4, r()];
      g.fillStyle = t < 0.34 ? `rgba(96,74,62,${0.25 + r() * 0.4})` : t < 0.72 ? `rgba(214,192,174,${0.3 + r() * 0.5})` : `rgba(168,122,100,${0.4 + r() * 0.4})`;
      g.fillRect(x, y, w, w * (0.6 + r() * 0.5));
    }
  }, true);
  const rings = (typeof ring[0][0] === 'number' ? [ring] : ring) as readonly (readonly P[])[];
  const g = b.res.geometry(new THREE.ShapeGeometry(rings.map((r) => new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x - o.x, o.z - z))))).rotateX(-Math.PI / 2));
  const [at, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 2.6, at.getZ(i) / 2.6);
  const floor = mesh(b, g, lampGround(b, b.res.material(new THREE.MeshStandardMaterial({ map, roughness: 0.95, ...SITE_PAVING, ...(over ? { polygonOffsetFactor: over.offset, polygonOffsetUnits: over.offset } : {}) }))));
  floor.position.y = over?.y ?? FLOOR_Y - 0.012;
  floor.castShadow = false;
}

/** A red desert boulder about `r` across, half sunk. */
export function boulder(f: Faces, x: number, z: number, r: number, seed: number, c: number): void {
  const n = 7;
  const at = (i: number, y: number, w: number): readonly [number, number, number] => {
    const k = (i % n) + n;
    const q = r * w * (0.82 + 0.3 * Math.abs(Math.sin(k * 2.4 + seed * 1.7 + y)));
    const a = (i / n) * Math.PI * 2 + seed;
    return [x + Math.cos(a) * q, y * r * (0.86 + 0.2 * Math.sin(k * 1.9 + seed)), z + Math.sin(a) * q * 0.82];
  };
  for (let i = 0; i < n; i++) {
    const [a, b, d, e] = [at(i, 0, 1), at(i + 1, 0, 1), at(i, 0.5, 0.94), at(i + 1, 0.5, 0.94)];
    const [p, q] = [at(i, 0.82, 0.52), at(i + 1, 0.82, 0.52)];
    f.quad([b[0], -0.05, b[2]], [a[0], -0.05, a[2]], d, e, c, 0, 0, 0, 0);
    f.quad(e, d, p, q, c, 0, 0, 0, 0);
    f.tri([x, r * 0.88, z], q, p, c);
  }
}

/** A light post as high as one's knee or one's head, its lamp under a flat hat. */
export function pathLight(b: DistrictBuilder, k: Kit, x: number, z: number, h: number, c: number): void {
  k.metal.post(x, z, 0.06, 0, h - 0.16, c, 8);
  k.lamp.post(x, z, 0.09, h - 0.16, h - 0.03, 0xffe6b4, 8);
  k.metal.post(x, z, 0.17, h - 0.03, h + 0.02, c, 10);
  b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, h, true);
}
