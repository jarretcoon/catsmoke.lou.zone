// What the landmarks west of Main Street share: the Lou Ruvo Center, the Smith Center, City Hall and the County Government Center (heroRuvo, heroSmith,
// heroCityHall, heroCounty). Beds of desert plants, tufts of grass, walks, and doors that say who they are for.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Parts } from '../world/buildingGen.ts';
import { addDesertPlant } from '../world/desertPlants.ts';
import type { DesertPlant } from '../world/desertPlants.ts';
import { desertLeaves } from './desertLeaves.ts';
import type { Faces, P, V } from './hallKit.ts';
import { picture } from './heroParisKit.ts';
import { fill, SANS, Sheet, type } from './placeKit.ts';
import type { Cell } from './placeKit.ts';
import type { Place } from './rowGeo.ts';

/** A fixed number from 0 to 1 for a pair of numbers: what is crooked is crooked in the same way on every visit. */
export const wob = (i: number, j: number): number => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export const inside = (r: readonly P[], x: number, z: number): boolean => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
};

const sheets = new WeakMap<DistrictBuilder, Sheet>();
/** The one sheet of signs, doors and windows of a district; its last piece builds it. */
export function boards(b: DistrictBuilder): Sheet {
  let s = sheets.get(b);
  if (!s) sheets.set(b, (s = new Sheet(b, 1024, true)));
  return s;
}

/** Shrubs, agaves and bunch grass at places in world metres, each with how far it reaches. */
export function scrub(b: DistrictBuilder, o: Place, at: readonly (readonly [number, number, number])[]): void {
  const parts: Parts = new Map();
  const plants: DesertPlant[] = at.map(([x, z, r], i) => ({ x: x - o.x, y: 0, z: z - o.z, r, seed: i * 31 + 7 }));
  for (const p of plants) addDesertPlant(parts, 'bed', p.x, p.y, p.z, p.r, p.seed);
  const m = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }));
  for (const p of parts.values()) {
    if (!p.idx.length) continue;
    const g = b.res.geometry(new THREE.BufferGeometry());
    for (const [name, list, size] of [['position', p.pos, 3], ['normal', p.nrm, 3], ['uv', p.uv, 2], ['color', p.col, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    g.setIndex(p.idx);
    b.add(new THREE.Mesh(g, m));
  }
  desertLeaves(b, plants);
}

/** Decomposed granite or gravel, 5 m of it: a ground and four colours of grain. */
export function gravel(b: DistrictBuilder, ground: string, grains: readonly string[], count = 5200): THREE.Texture {
  return picture(b, 256, 256, (g) => {
    fill(g, ground, 0, 0, 256, 256);
    for (let i = 0; i < count; i++) {
      const r = 0.7 + b.rand() * 1.3;
      fill(g, grains[Math.floor(b.rand() * grains.length)], b.rand() * 256, b.rand() * 256, r, r);
    }
  });
}

/** A tuft of grass, five blades of it, seen from both sides. */
export function tuft(f: Faces, x: number, z: number, i: number, tall = 0.44): void {
  for (let k = 0; k < 5; k++) {
    const a = i + k * 1.257;
    const [cx, cz, h] = [Math.cos(a), Math.sin(a), tall * (0.9 + wob(i, k) * 0.7)];
    const [p, q, t]: [V, V, V] = [[x - cz * 0.05, 0, z + cx * 0.05], [x + cz * 0.05, 0, z - cx * 0.05], [x + cx * 0.24, h, z + cz * 0.24]];
    f.tri(p, q, t);
    f.tri(q, p, t);
  }
}

/** A walk of one width along a line, laid at `y`. */
export function walkway(f: Faces, line: readonly P[], wide: number, y: number, closed = false): void {
  const n = line.length;
  const side = (i: number, s: number): V => {
    const [a, c] = closed ? [line[(i + n - 1) % n], line[(i + 1) % n]] : [line[Math.max(0, i - 1)], line[Math.min(n - 1, i + 1)]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [line[i][0] - ((c[1] - a[1]) / l) * wide * 0.5 * s, y, line[i][1] + ((c[0] - a[0]) / l) * wide * 0.5 * s];
  };
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const k = (i + 1) % n;
    f.quad(side(i, 1), side(k, 1), side(k, -1), side(i, -1));
  }
}

/** A round or longish patch: its middle, half its length and width, and how it is turned. */
export const patch = (x: number, z: number, a: number, c: number, turn = 0, n = 20): P[] => Array.from({ length: n }, (_, i): P => {
  const [p, q] = [Math.cos((i / n) * Math.PI * 2) * a, Math.sin((i / n) * Math.PI * 2) * c];
  return [x + p * Math.cos(turn) - q * Math.sin(turn), z + p * Math.sin(turn) + q * Math.cos(turn)];
});

/** The picture of a pair of glass doors under a dark head with two lines on it, 3.2 by 3.3 metres. */
export function way(sheet: Sheet, says: string, small: string, look: { room?: string; bar?: string; head?: string } = {}): Cell {
  return sheet.cell(160, 165, (g, w, h, dark) => {
    fill(g, dark ? (look.room ?? '#e4d6b0') : '#4f6b74', 0, 0, w, h);
    fill(g, dark ? 'rgba(90,64,30,0.45)' : '#31444b', 0, h * 0.6, w, h * 0.4);
    const bar = look.bar ?? '#262c30';
    fill(g, look.head ?? bar, 0, 0, w, 40);
    type(g, says, w / 2, 14, w * 0.92, 15, { font: SANS, color: '#ffffff' });
    type(g, small, w / 2, 30, w * 0.7, 9, { font: SANS, color: '#c9d2d6' });
    for (const x of [0, w / 2 - 3, w - 6]) fill(g, bar, x, 40, 6, h - 40);
    fill(g, bar, 0, h - 14, w, 14);
    for (const x of [w / 2 - 14, w / 2 + 8]) fill(g, '#dfe5e8', x, h * 0.52, 5, 36);
  });
}

/** Hangs a flat picture on a wall that runs from p to q (left to right for who looks at it): its middle `s` metres along, its width, its foot and its top. */
export function hang(sheet: Sheet, o: Place, cell: Cell, p: P, q: P, s: number, wide: number, y0: number, y1: number, out = 0.08): void {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [ux, uz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  const e = (k: number, y: number): [number, number, number] => [p[0] + ux * (s + k) - uz * out - o.x, y, p[1] + uz * (s + k) + ux * out - o.z];
  sheet.quad(cell, e(-wide / 2, y1), e(wide / 2, y1), e(wide / 2, y0), e(-wide / 2, y0));
}
