// Which of the valley's car washes and repair shops can be driven into, and how they lie: found by scripts/car-care.mjs from the outlines of the map (`careOf`), kept in
// data/street/car-care.json, built by carCare.ts. No three.js, no DOM.
import file from '../../data/street/car-care.json' with { type: 'json' };
import { hash32, polyArea } from '../world/buildingGen.ts';
import type { Area } from '../world/buildingGen.ts';

/** A front: its middle, the way it looks (0 is south), how wide it is and how deep the building behind it. World metres. */
export interface CarePlace {
  /** The outline it stands on ("way/…"). */
  id: string;
  kind: 'wash' | 'shop';
  name: string;
  x: number;
  z: number;
  yaw: number;
  wide: number;
  deep: number;
  /** How far there is room for asphalt before it and behind it, metres. */
  before: number;
  behind: number;
  /** A wash: nothing stands along its windows. */
  open: boolean;
}
export const CARE: ReadonlyMap<string, CarePlace> = new Map(
  (file.spots as [number, string, string, number, number, number, number, number, number, number, number][]).map(([k, id, name, x, z, yaw, wide, deep, before, behind, open]) => [id, { id, kind: k ? 'shop' : 'wash', name, x, z, yaw, wide, deep, before, behind, open: open === 1 }])
);
/** How wide a tunnel is, its walls with it; what a car needs before and behind it. */
export const TUNNEL = 5.1;
const RUN_UP = 9;
/** Half the width of the asphalt before a tunnel. */
export const LANE = TUNNEL / 2 + 0.7;
export const BAY = { half: 2.35, deep: 9.5 } as const;

/** The smallest rectangle round an outline: its middle, its long way (a unit vector), length and width. */
function around(o: readonly (readonly [number, number])[]): { x: number; z: number; dx: number; dz: number; l: number; w: number } | null {
  let best: { x: number; z: number; dx: number; dz: number; l: number; w: number } | null = null;
  for (let i = 0; i < o.length; i++) {
    const [p, q] = [o[i], o[(i + 1) % o.length]];
    const n = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (n < 1) continue;
    const [c, s] = [(q[0] - p[0]) / n, (q[1] - p[1]) / n];
    let [u0, u1, v0, v1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, z] of o) {
      const [u, v] = [x * c + z * s, z * c - x * s];
      [u0, u1, v0, v1] = [Math.min(u0, u), Math.max(u1, u), Math.min(v0, v), Math.max(v1, v)];
    }
    const [l, w] = [u1 - u0, v1 - v0];
    if (best && best.l * best.w <= l * w + 1e-6) continue;
    const [um, vm] = [(u0 + u1) / 2, (v0 + v1) / 2];
    const mid = { x: um * c - vm * s, z: um * s + vm * c };
    best = l >= w ? { ...mid, dx: c, dz: s, l, w } : { ...mid, dx: -s, dz: c, l: w, w: l };
  }
  return best;
}

/** A shop's doors: where along its front, how wide each is; the open one. The office takes the left end of a long one. */
export function doorsOf(p: CarePlace): { desk: number; at: number[]; open: number; half: number } {
  const desk = p.wide > 24 ? 6.4 : 0;
  const n = Math.max(2, Math.floor((p.wide - desk - 1.4) / 5));
  const pitch = (p.wide - desk - 1.4) / n;
  const at = Array.from({ length: n }, (_, i) => -p.wide / 2 + desk + 0.7 + (i + 0.5) * pitch);
  return { desk, at, open: at[Math.floor(n / 2)], half: Math.min(3.9, pitch - 0.8) / 2 };
}
/** Where a car drives at the places round here: nothing else may stand there. (x, z) in world metres, `r` the room it needs. */
export function carWays(box: { x0: number; x1: number; z0: number; z1: number }): (x: number, z: number, r: number) => boolean {
  const reach = 90;
  const ways = [...CARE.values()].filter((p) => p.x > box.x0 - reach && p.x < box.x1 + reach && p.z > box.z0 - reach && p.z < box.z1 + reach).map((p) => {
    const [si, co] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    const u = p.kind === 'wash' ? -p.wide / 2 + TUNNEL / 2 : doorsOf(p).open;
    return { x: p.x + u * co, z: p.z - u * si, si, co, half: p.kind === 'wash' ? TUNNEL / 2 : BAY.half, from: p.kind === 'wash' ? -p.deep - 13 : -BAY.deep, to: 13 };
  });
  return (x, z, r) => ways.some((w) => {
    const [dx, dz] = [x - w.x, z - w.z];
    const [along, across] = [dx * w.si + dz * w.co, dx * w.co - dz * w.si];
    return Math.abs(across) < w.half + r && along > w.from - r && along < w.to + r;
  });
}

/** The shops nobody put a name on: after dark they buy cars and ask nothing. */
export const BUYS = (p: CarePlace): boolean => p.kind === 'shop' && p.name === 'Auto Repair';

/** One name, once: the map has "A;B" and a name typed twice. */
const tidy = (n: string): string => n.split(';')[0].replace(/^(.{4,})\1$/, '$1').replace(/ #\d+$/, '');

/** `clear` (x, z): nobody built there and it is no water; `road` (x, z, r): a street within r metres. */
export function careOf(a: Area, clear: (x: number, z: number) => boolean, road: (x: number, z: number, r: number) => boolean): CarePlace | null {
  const kind = a.tags.amenity === 'car_wash' ? 'wash' : a.tags.shop === 'car_repair' ? 'shop' : null;
  if (!kind || a.k !== 'building' || a.polys.length !== 1) return null;
  const o = a.polys[0].o;
  const r = around(o);
  if (!r) return null;
  const fill = polyArea(a.polys[0]) / (r.l * r.w);
  // a front with room before it: the way out of its middle at `at` metres to the side
  const free = (x: number, z: number, nx: number, nz: number, at = 0): boolean => {
    for (let d = 1.5; d <= RUN_UP; d += 1.5) for (const side of [-1.5, 1.5]) if (!clear(x + nx * d + nz * (at + side), z + nz * d - nx * (at + side))) return false;
    return true;
  };
  const toRoad = (x: number, z: number, nx: number, nz: number): number => {
    for (let d = 3; d < 60; d += 3) if (road(x + nx * d, z + nz * d, 0)) return d;
    return 60;
  };
  // room for asphalt out of a front, as wide as from `a` to `b` along it
  const apron = (x: number, z: number, nx: number, nz: number, a0: number, a1: number, most: number): number => {
    let d = 0.5;
    for (; d <= most; d += 0.5) {
      for (let u = a0; u <= a1 + 0.01; u += Math.min(1.5, (a1 - a0) / 3)) {
        const [px, pz] = [x + nz * u + nx * d, z - nx * u + nz * d];
        if (!clear(px, pz) || road(px, pz, 0.6)) return d < 2.5 ? 0 : d - 0.5;
      }
    }
    return most;
  };
  if (kind === 'wash') {
    if (r.w < TUNNEL || r.l < 11.5 || r.w > 22 || fill < 0.6) return null;
    const ends = [1, -1].map((s) => ({ nx: r.dx * s, nz: r.dz * s, x: r.x + (r.dx * s * r.l) / 2, z: r.z + (r.dz * s * r.l) / 2 }));
    // the tunnel lies along one side: the way through it has to be open at both ends
    const at = -r.w / 2 + TUNNEL / 2;
    // the windows look out on that side: the way round where nothing stands before them, and then the one with its sign to the street
    const airy = (f: (typeof ends)[0]): number => {
      let [n, all] = [0, 0];
      for (let v = 1; v < r.l; v += 1.5) for (const out of [0.9, 2.2]) {
        all++;
        if (clear(f.x - f.nz * (r.w / 2 + out) - f.nx * v, f.z + f.nx * (r.w / 2 + out) - f.nz * v)) n++;
      }
      return n / all;
    };
    const ways = [ends, [ends[1], ends[0]]].map(([front, back]) => ({ front, back, open: airy(front) > 0.75, far: toRoad(front.x, front.z, front.nx, front.nz) }));
    for (const { front, back, open } of ways.sort((p, q) => Number(q.open) - Number(p.open) || p.far - q.far)) {
      if (free(front.x, front.z, front.nx, front.nz, at) && free(back.x, back.z, back.nx, back.nz, -at)) return { id: a.id, kind, name: a.tags.name ?? 'Car Wash', x: front.x, z: front.z, yaw: Math.atan2(front.nx, front.nz), wide: r.w, deep: r.l, before: apron(front.x, front.z, front.nx, front.nz, at - LANE, at + LANE, 14), behind: apron(back.x, back.z, back.nx, back.nz, -at - LANE, -at + LANE, 14), open };
    }
    return null;
  }
  if (r.w < 10 || r.w > 45 || r.l < 16 || r.l > 62 || fill < 0.93) return null;
  const sides = [1, -1].map((s) => ({ nx: -r.dz * s, nz: r.dx * s, x: r.x - (r.dz * s * r.w) / 2, z: r.z + (r.dx * s * r.w) / 2 }));
  sides.sort((p, q) => toRoad(p.x, p.z, p.nx, p.nz) - toRoad(q.x, q.z, q.nx, q.nz));
  for (const s of sides) {
    // (the solids are laid square to the map: a shop that stands far askew to it keeps its plain walls)
    const yaw = Math.atan2(s.nx, s.nz);
    if (Math.abs(Math.sin(2 * yaw)) < 0.22 && free(s.x, s.z, s.nx, s.nz)) return { id: a.id, kind, name: tidy(a.tags.name ?? 'Auto Repair'), x: s.x, z: s.z, yaw, wide: r.l, deep: r.w, before: apron(s.x, s.z, s.nx, s.nz, -r.l / 2, r.l / 2, 12), behind: 0, open: true };
  }
  return null;
}

/** The colours of the chains; the others get one of the last. */
export interface Coat { wall: number; band: number; trim: number; ink: string }
const CHAINS: ReadonlyArray<readonly [RegExp, Coat]> = [
  [/wow/i, { wall: 0xf1f2f0, band: 0x1f4fa8, trim: 0xf5c21a, ink: '#ffffff' }],
  [/luv/i, { wall: 0xf3eef0, band: 0xc8246e, trim: 0x6a2a8c, ink: '#ffffff' }],
  [/tommy/i, { wall: 0xe9ebee, band: 0xc4202c, trim: 0x1c4a9c, ink: '#ffffff' }],
  [/terrible/i, { wall: 0xf0e6cf, band: 0xc8202a, trim: 0xf2b41c, ink: '#fff2c0' }],
  [/ultra/i, { wall: 0xe8edef, band: 0x1787a8, trim: 0x7ac143, ink: '#ffffff' }],
  [/rayski/i, { wall: 0xede6f0, band: 0x5a2a8c, trim: 0xf2c02a, ink: '#ffe27a' }],
  [/firestone/i, { wall: 0xe4ddd0, band: 0xc4202c, trim: 0x2a2a2e, ink: '#ffffff' }],
  [/goodyear/i, { wall: 0xe6e4de, band: 0x1c3f94, trim: 0xf2c41c, ink: '#ffd92a' }],
  [/midas/i, { wall: 0xe8e2d2, band: 0xf0b81c, trim: 0x26262a, ink: '#1c1c20' }],
  [/jiffy/i, { wall: 0xe6e0d4, band: 0xa81c28, trim: 0x2a2a2e, ink: '#ffffff' }],
  [/meineke/i, { wall: 0xe8e4da, band: 0x1c1c20, trim: 0xf2c41c, ink: '#ffd92a' }],
  [/pep boys/i, { wall: 0xe8e4dc, band: 0xc4202c, trim: 0x1c3f94, ink: '#ffffff' }],
  [/sun auto/i, { wall: 0xe6dcc6, band: 0xe87c1c, trim: 0x1c3f7a, ink: '#ffffff' }],
];
const OTHERS: readonly Coat[] = [
  { wall: 0xe4d8c0, band: 0x1f5a9c, trim: 0xe8e4da, ink: '#ffffff' },
  { wall: 0xdccbb0, band: 0xb4342a, trim: 0xf0ead8, ink: '#ffffff' },
  { wall: 0xe8e2d4, band: 0x1f8a80, trim: 0xf2c84a, ink: '#ffffff' },
  { wall: 0xd8c4a4, band: 0x3a6a3a, trim: 0xf0e8d0, ink: '#ffffff' },
];
export const coatOf = (name: string, id: string): Coat => CHAINS.find(([r]) => r.test(name))?.[1] ?? OTHERS[hash32(id) % OTHERS.length];
