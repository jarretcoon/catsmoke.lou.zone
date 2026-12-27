// What the insides of the northern casinos share (insideCaesars, insideVenetian, insideWynn...): the way from a real door to the old map's rooms, a doorway's
// frame and name, and the raised piece of roof over a room that is taller than the building it stands in. Old map numbers, like the rooms.
import * as THREE from 'three';
import type { WorldBuilder } from '../world/builder';
import { column, gold, Kit } from '../world/grandInteriors';
import { Kit as ColorKit } from '../world/interiorKit';
import { basic, bench, mat, mesh, neonSign } from '../world/props';
import { floorRect } from '../world/walkinKit';

export type Side = 'east' | 'west' | 'north' | 'south';

export interface Hall {
  /** Its name on the screen; the word Casino, Lobby or Shoppes in it says indoors (builder.ts INDOOR_ZONE). */
  name: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h: number;
  /** The sides with no wall. */
  open: readonly Side[];
  floor: THREE.Material;
  wall: number;
  ceiling: number;
  /** Columns down both long sides, this far apart. */
  columns?: number;
  lamp?: number;
  /** A doorway in one of its walls (one a side), to a room beside it or to the street: its middle along that wall. */
  gap?: Gap | readonly Gap[];
}

export interface Gap {
  side: Side;
  at: number;
  width: number;
  h: number;
}

/** A plain fine hall: floor, walls, ceiling, a gilt cornice, columns, lamps in the ceiling. */
export function hall(b: WorldBuilder, o: Hall): void {
  const { x0, x1, z0, z1, h } = o;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const w = x1 - x0;
  const d = z1 - z0;
  const T = 0.4;
  const wall = mat(o.wall, 0.7);
  const gilt = gold();
  const gaps = o.gap ? [o.gap].flat() as Gap[] : [];
  if ((o.floor as THREE.MeshStandardMaterial).vertexColors) {
    // a woven carpet (newFloorKit's): it takes its colour from the corners and repeats every few metres
    const c = new ColorKit();
    floorRect(c, o.floor, x0, x1, z0, z1, 0.028, 4);
    c.flush(b.root);
  } else b.floor(cx, cz, w, d, o.floor, 0.028);
  b.box(cx, h, cz, w, 0.25, d, mat(o.ceiling, 0.85, 0, { emissive: 0xfff0d8, emissiveIntensity: 0.18 }));
  const k = new Kit();
  const side = (s: Side, x: number, z: number, ww: number, dd: number, nx: number, nz: number): void => {
    if (o.open.includes(s)) return;
    const gap = gaps.find((g) => g.side === s);
    if (gap) {
      const [a, e] = [gap.at - gap.width / 2, gap.at + gap.width / 2];
      const across = s === 'north' || s === 'south';
      const put = (p: number, q: number, y0: number, y1: number): void => {
        if (across) b.box((p + q) / 2, y0, z, q - p, y1 - y0, dd, wall, true);
        else b.box(x, y0, (p + q) / 2, ww, y1 - y0, q - p, wall, true);
      };
      put(across ? x0 : z0, a, 0, h);
      put(e, across ? x1 : z1, 0, h);
      put(a, e, gap.h, h);
      return;
    }
    b.box(x, 0, z, ww, h, dd, wall, true);
    k.box(gilt, x + nx * (T / 2 + 0.06), h - 0.35, z + nz * (T / 2 + 0.06), nx ? 0.16 : ww, 0.3, nz ? 0.16 : dd);
    k.box(gilt, x + nx * (T / 2 + 0.03), 0.9, z + nz * (T / 2 + 0.03), nx ? 0.08 : ww, 0.1, nz ? 0.08 : dd);
  };
  side('west', x0 + T / 2, cz, T, d, 1, 0);
  side('east', x1 - T / 2, cz, T, d, -1, 0);
  side('north', cx, z0 + T / 2, w, T, 0, 1);
  side('south', cx, z1 - T / 2, w, T, 0, -1);
  const alongX = w >= d;
  const len = alongX ? w : d;
  const lamp = basic(0xfff1d6);
  for (let u = -len / 2 + 2; u <= len / 2 - 1.5; u += 4) k.box(lamp, alongX ? cx + u : cx, h - 0.03, alongX ? cz : cz + u, alongX ? 0.5 : 1.8, 0.05, alongX ? 1.8 : 0.5);
  if (o.columns) {
    const shaft = mat(0xf0ebe0, 0.25, 0.05);
    const half = (alongX ? d : w) / 2 - 0.95;
    const n = Math.max(1, Math.floor((len - 1.6) / o.columns));
    for (let i = 0; i <= n; i++) {
      const u = -len / 2 + 0.8 + (i * (len - 1.6)) / n;
      for (const s of [-1, 1]) {
        const x = alongX ? cx + u : cx + s * half;
        const z = alongX ? cz + s * half : cz + u;
        column(k, x, z, h, 0.32, shaft, gilt);
        b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, h, true);
      }
    }
  }
  k.flush(b.root);
  b.light(o.lamp ?? 0xffe6bc, 14, Math.max(14, len * 0.9), cx, h - 0.8, cz, 0.9);
  b.zone(o.name, x0, x1, z0, z1);
}

export interface Alcove {
  name: string;
  /** The casino's wall the old door is in: its side, where it stands across, and the middle and width of the door. */
  side: Side;
  at: number;
  mid: number;
  width: number;
  depth?: number;
  floor: THREE.Material;
  wall: number;
  ceiling: number;
  flowers?: number;
}

/**
 * A door of an old casino that gave onto a street the real building does not have there: behind it lies a small sitting room, flowers against the far wall
 * and a bench either side, so no door is a dead one.
 */
export function alcove(b: WorldBuilder, o: Alcove): void {
  const depth = o.depth ?? 6.5;
  const half = o.width / 2 + 1;
  const out = o.side === 'east' || o.side === 'south' ? 1 : -1;
  const alongX = o.side === 'east' || o.side === 'west';
  const near = o.at + out * 0.6;
  const far = near + out * depth;
  const [n0, n1] = near < far ? [near, far] : [far, near];
  const back: Record<Side, Side> = { east: 'west', west: 'east', north: 'south', south: 'north' };
  hall(b, {
    name: o.name,
    ...(alongX ? { x0: n0, x1: n1, z0: o.mid - half, z1: o.mid + half } : { x0: o.mid - half, x1: o.mid + half, z0: n0, z1: n1 }),
    h: 5.4,
    open: [back[o.side]],
    floor: o.floor,
    wall: o.wall,
    ceiling: o.ceiling,
  });
  const at = (u: number, n: number): [number, number] => (alongX ? [far - out * n, o.mid + u] : [o.mid + u, far - out * n]);
  // a stone bowl of flowers on a plinth in front of a tall mirror
  const k = new Kit();
  const gilt = gold();
  const slab = (m: THREE.Material, u: number, y: number, n: number, w: number, h: number, d: number): void => {
    const [x, z] = at(u, n);
    k.box(m, x, y, z, alongX ? d : w, h, alongX ? w : d);
  };
  slab(gilt, 0, 2.5, 0.45, 2.5, 3.4, 0.06);
  slab(mat(0xaab4bc, 0.08, 0.92), 0, 2.5, 0.49, 2.26, 3.16, 0.06);
  const [px, pz] = at(0, 1.3);
  k.cyl(mat(0xe9e2d4, 0.35), px, 0, pz, 0.42, 0.5, 0.95, 16);
  k.cyl(gilt, px, 0.95, pz, 0.62, 0.3, 0.4, 16);
  b.collider(px - 0.5, px + 0.5, pz - 0.5, pz + 0.5, 0, 1.4, true);
  const leaf = mat(0x2f6b36, 0.9);
  const petal = mat(o.flowers ?? 0xd8274e, 0.8);
  k.at(leaf, new THREE.SphereGeometry(0.62, 10, 7), px, 1.62, pz);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996;
    const v = 1 - (i + 0.5) / 20;
    const r = Math.sqrt(Math.max(0, 1 - v * v)) * 0.64;
    k.at(petal, new THREE.IcosahedronGeometry(0.13, 0), px + Math.cos(a) * r, 1.64 + v * 0.62, pz + Math.sin(a) * r);
  }
  k.flush(b.root);
  for (const s of [-1, 1]) {
    const [x, z] = at(s * (half - 0.95), depth * 0.55);
    const seat = bench();
    seat.position.set(x, 0, z);
    seat.rotation.y = Math.atan2(alongX ? 0 : -s, alongX ? -s : 0);
    b.add(seat);
  }
}

export interface Doorway {
  /** The wall's outer face: across it, and the middle of the door along it. */
  side: Side;
  at: number;
  mid: number;
  width: number;
  h: number;
  /** The name over it, and the smaller line. */
  sign?: { text: string; sub?: string; w: number; bg: string; fg: string; /** Its middle's height and how far it stands out, where the building has something over the door. */ y?: number; out?: number };
  trim?: number;
}

/** What a doorway shows to the street: jambs, a lintel with a lit underside, the name over it (the wall itself is the real building's). */
export function doorway(b: WorldBuilder, o: Doorway): void {
  const gilt = o.trim === undefined ? gold() : mat(o.trim, 0.35, 0.6);
  const along = o.side === 'east' || o.side === 'west' ? 'z' : 'x';
  const out = o.side === 'east' || o.side === 'south' ? 1 : -1;
  const put = (m: THREE.Material, u: number, y: number, n: number, len: number, h: number, thick: number): void => {
    b.add(mesh(new THREE.BoxGeometry(along === 'z' ? thick : len, h, along === 'z' ? len : thick), m, along === 'z' ? o.at + out * n : u, y, along === 'z' ? u : o.at + out * n));
  };
  for (const s of [-1, 1]) put(gilt, o.mid + s * (o.width / 2 + 0.2), o.h / 2, 0.1, 0.4, o.h, 0.34);
  put(gilt, o.mid, o.h + 0.17, 0.1, o.width + 0.8, 0.34, 0.34);
  put(basic(0xfff0c8), o.mid, o.h - 0.05, 0.05, o.width, 0.08, 0.24);
  if (o.sign) {
    const s = neonSign(o.sign.text, o.sign.bg, o.sign.fg, o.sign.w, o.sign.w * 0.19, o.sign.sub, 0.12);
    const n = o.at + out * (o.sign.out ?? 0.2);
    b.add(s, along === 'z' ? n : o.mid, o.sign.y ?? o.h + 0.45 + o.sign.w * 0.095, along === 'z' ? o.mid : n, along === 'z' ? (out * Math.PI) / 2 : out > 0 ? 0 : Math.PI);
  }
}

/** A room taller than the roof it stands under: a raised piece of roof in the building's own colours closes over it, so from the air nothing of the room shows. */
export function raisedRoof(b: WorldBuilder, x0: number, x1: number, z0: number, z1: number, from: number, to: number, wall: number, top: number): void {
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const w = mat(wall, 0.9);
  b.box(cx, to, cz, x1 - x0, 0.25, z1 - z0, mat(top, 0.95));
  for (const x of [x0 + 0.1, x1 - 0.1]) b.box(x, from, cz, 0.2, to - from, z1 - z0, w);
  for (const z of [z0 + 0.1, z1 - 0.1]) b.box(cx, from, z, x1 - x0, to - from, 0.2, w);
}

/** The guards of an inside walk Lou out to here: a clear spot in front of the real door. */
export const kickTo = (x: number, z: number) => (b: WorldBuilder): void => {
  for (const g of b.crowd.guards) g.kick = [x, z];
};
