// Bali Hai's clubhouse, built by hand on its real outline after photos: tan walls between stacked-stone piers, big green standing-seam roofs with a
// two-storey pagoda cap, the gabled porte-cochere the driveway runs under, and the terrace over the 18th green with a bar that serves.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { CATALOGS } from '../shopCatalogs.ts';
import { Kit, glowMat } from '../world/interiorKit.ts';
import { canvasTexture, footprintColliders, glowing, words, type Pt } from './heroNynyKit.ts';
import { adopt } from './s1Welcome.ts';
import { standers } from './standers.ts';

/** The house stands turned: `u` runs from its front door to its back, `v` from the lake side to the practice green. World: MID + u*U + v*V. */
const MID = [-248, 3534] as const;
const U = [-0.6425, 0.7663] as const;
const V = [-0.7663, -0.6425] as const;
const TURN = Math.atan2(-U[1], U[0]);

/** The walls (u, v), the porte-cochere left out. */
const WALLS: Pt[] = [[3.1, -35.5], [29, -35.5], [29, -11.1], [37.2, -11.1], [37.2, 14.6], [28.6, 14.6], [28.6, 28.2], [2.6, 28.2], [2.6, 21.1], [-19.7, 21.1], [-19.7, 16.8], [-25.3, 16.8], [-25.3, -16], [-19.3, -16], [-19.3, -22.4], [3.1, -22.4]];
/** The paved forecourt under the porte-cochere, world metres: golf.district.ts lays it with the ground, under the drive. */
export const FORECOURT: [number, number][] = ([[-56, -9.4], [-25, -9.4], [-25, 9.8], [-56, 9.8]] as const).map(([u, v]) => [MID[0] + u * U[0] + v * V[0], MID[1] + u * U[1] + v * V[1]]);
/** The terrace over the 18th green: between the two wings, and out along the lake side. */
const DECK = { u0: -19.3, u1: 3.1, v0: -34.6, v1: -22.4 };
const EAVE = 4.7;
const [TAN, STONE, GREEN, TRIM, WOOD, BRONZE] = [0xcdb28c, 0xa7947f, 0x5f9c80, 0xa9967c, 0x7a5232, 0x2b2622];

CATALOGS['bali-hai-shop'] ??= {
  title: 'Bali Hai Golf Shop',
  sub: 'Balls, visors and tee times',
  greeting: 'You need a collar to play. That one will do.',
  bye: 'Hit them straight',
  items: [
    { id: 'bh-balls', cat: 'Golf', name: 'Sleeve of Balls', desc: 'Three balls. The lake has room for all of them. Collectible.', price: 14, fx: { collect: true } },
    { id: 'bh-visor', cat: 'Golf', name: 'Bali Hai Visor', desc: 'White, with a palm on the front. Collectible.', price: 28, fx: { collect: true }, tag: 'HOUSE' },
    { id: 'bh-tees', cat: 'Golf', name: 'Bag of Tees', desc: 'Bamboo, and a pencil for the honest. Collectible.', price: 5, fx: { collect: true } },
    { id: 'bh-dog', cat: 'At the turn', name: 'Hot Dog at the Turn', desc: 'Mustard, nine holes to go. Tips ×1.15 for 2 min.', price: 9, fx: { tip: 1.15, speed: 1, secs: 120, icon: '🌭' } },
    { id: 'bh-water', cat: 'At the turn', name: 'Cold Water', desc: 'It is a hundred and eight out there. Speed ×1.1 for 90 s.', price: 4, fx: { tip: 1, speed: 1.1, secs: 90, icon: '💧' } },
  ],
};

interface Paints {
  seam: THREE.MeshStandardMaterial;
  ledge: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  flat: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
}

function paints(b: DistrictBuilder): Paints {
  let s = 77;
  const r = (): number => (s = (s * 9301 + 49297) % 233280) / 233280;
  const repeat = (t: THREE.CanvasTexture): THREE.CanvasTexture => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  // four ribs to a repeat of 1.8 m
  const seam = repeat(canvasTexture(b, 128, 128, (c) => {
    c.fillStyle = '#e6e8e4';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(60,80,70,0.07)' : 'rgba(255,255,255,0.12)';
      c.fillRect(r() * 128, r() * 128, 1 + r() * 3, 12 + r() * 50);
    }
    for (let i = 0; i < 4; i++) {
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.fillRect(i * 32 + 2, 0, 3, 128);
      c.fillStyle = 'rgba(20,40,34,0.55)';
      c.fillRect(i * 32 + 5, 0, 3, 128);
    }
  }));
  // stacked stone, two metres a repeat
  const ledge = repeat(canvasTexture(b, 256, 256, (c) => {
    c.fillStyle = '#4a413a';
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256;) {
      const h = Math.min(256 - y, 9 + Math.floor(r() * 13));
      const first = -r() * 40;
      for (let x = first; x < 256;) {
        const w = 18 + r() * 46;
        const v = 150 + r() * 85;
        c.fillStyle = `rgb(${v + 14},${v + r() * 8 - 4},${v - 16 - r() * 14})`;
        c.fillRect(x + 1, y + 1, Math.min(w, 256 - x) - 2, h - 2);
        c.fillStyle = 'rgba(255,250,235,0.22)';
        c.fillRect(x + 1, y + 1, Math.min(w, 256 - x) - 2, 2);
        x += w;
      }
      y += h;
    }
  }));
  // after dark the lamps under its eaves wash the house
  const lit = (rough: number): THREE.MeshStandardMaterial => b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, emissive: 0x7a5a38 })), 0, 0.16);
  return {
    seam: b.res.material(new THREE.MeshStandardMaterial({ map: seam, vertexColors: true, roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide })),
    ledge: b.res.material(new THREE.MeshStandardMaterial({ map: ledge, vertexColors: true, roughness: 0.95 })),
    glass: glowing(b, 0x2a3336, 0xffc27a, 0.55),
    flat: lit(0.9),
    wood: lit(0.7),
  };
}

/** A box whose picture lies on it in metres, `tile` a repeat. */
function tiled(w: number, h: number, d: number, tile: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const f = Math.floor(i / 4);
    const [a, e] = f < 2 ? [d, h] : f < 4 ? [w, d] : [w, h];
    uv.setXY(i, (uv.getX(i) * a) / tile, (uv.getY(i) * e) / tile);
  }
  return g;
}

/** One flat face of a roof, its ribs running up the slope: corners in order, `along` the unit vector of its eave. */
function slope(k: Kit, m: THREE.Material, p: readonly (readonly [number, number, number])[], along: readonly [number, number]): void {
  const g = new THREE.BufferGeometry();
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 1; i + 1 < p.length; i++) for (const j of [0, i, i + 1]) {
    pos.push(...p[j]);
    uv.push((p[j][0] * along[0] + p[j][2] * along[1]) / 1.8, p[j][1] / 1.8);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  k.add(g, m, GREEN);
}

/** A hipped roof over a box, its eaves `out` past the walls: ribs, a soffit of boards, the fascia, and caps on the ridge and hips. */
function hip(k: Kit, m: Paints, u0: number, u1: number, v0: number, v1: number, y: number, rise: number, out = 1.3): void {
  [u0, u1, v0, v1] = [u0 - out, u1 + out, v0 - out, v1 + out];
  const half = Math.min(u1 - u0, v1 - v0) / 2;
  const along = v1 - v0 >= u1 - u0;
  const top = y + rise;
  const [um, vm] = [(u0 + u1) / 2, (v0 + v1) / 2];
  const a: [number, number, number] = along ? [um, top, v0 + half] : [u0 + half, top, vm];
  const e: [number, number, number] = along ? [um, top, v1 - half] : [u1 - half, top, vm];
  const [p, q, r, s]: [number, number, number][] = [[u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1]];
  if (along) {
    slope(k, m.seam, [p, a, q], [1, 0]);
    slope(k, m.seam, [q, a, e, r], [0, 1]);
    slope(k, m.seam, [r, e, s], [1, 0]);
    slope(k, m.seam, [s, e, a, p], [0, 1]);
  } else {
    slope(k, m.seam, [p, a, e, q], [1, 0]);
    slope(k, m.seam, [q, e, r], [0, 1]);
    slope(k, m.seam, [r, e, a, s], [1, 0]);
    slope(k, m.seam, [s, a, p], [0, 1]);
  }
  k.box(m.wood, 0x8b7050, um, y - 0.02, vm, u1 - u0 - 0.1, 0.06, v1 - v0 - 0.1);
  for (const z of [v0, v1]) k.box(m.flat, TRIM, um, y - 0.12, z, u1 - u0 + 0.16, 0.34, 0.14);
  for (const x of [u0, u1]) k.box(m.flat, TRIM, x, y - 0.12, vm, 0.14, 0.34, v1 - v0 + 0.16);
  const cap = (f: readonly number[], t: readonly number[]): void => {
    const d = new THREE.Vector3(t[0] - f[0], t[1] - f[1], t[2] - f[2]);
    const len = d.length();
    const g = new THREE.CylinderGeometry(0.13, 0.13, len, 5);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    k.add(g, m.flat, 0x4d8469, (f[0] + t[0]) / 2, (f[1] + t[1]) / 2, (f[2] + t[2]) / 2);
  };
  if (along ? v1 - v0 > half * 2 + 0.1 : u1 - u0 > half * 2 + 0.1) cap(a, e);
  cap(p, a);
  cap(q, along ? a : e);
  cap(r, e);
  cap(s, along ? e : a);
}

/** The walls: a stone foot, tan stucco, and between stone piers the tall windows. No windows where `blind` says so. */
function walls(k: Kit, m: Paints, blind: (u: number, v: number) => boolean): void {
  WALLS.forEach((p, i) => {
    const q = WALLS[(i + 1) % WALLS.length];
    const [du, dv] = [q[0] - p[0], q[1] - p[1]];
    const len = Math.hypot(du, dv);
    // (the outline runs so that outside is to its right)
    k.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(-dv, du), () => {
      k.box(m.flat, TAN, 0, EAVE / 2, 0.15, len, EAVE, 0.3);
      k.add(tiled(len + 0.12, 0.95, 0.42, 2), m.ledge, STONE, 0, 0.475, 0.12);
      k.box(m.flat, TRIM, 0, 0.99, 0.1, len + 0.16, 0.08, 0.5);
      const bays = Math.floor((len - 0.9) / 3.5);
      const step = bays ? (len - 0.9) / bays : 0;
      const covered = (x: number): boolean => blind((p[0] + q[0]) / 2 + (du / len) * x, (p[1] + q[1]) / 2 + (dv / len) * x);
      for (let n = 0; n <= bays; n++) {
        const x = -len / 2 + 0.45 + n * step;
        if (!covered(x)) k.add(tiled(0.62, EAVE, 0.5, 2), m.ledge, STONE, x, EAVE / 2, 0.05);
      }
      for (let n = 0; n < bays; n++) {
        const x = -len / 2 + 0.45 + (n + 0.5) * step;
        if (covered(x)) continue;
        const w = step - 1.1;
        k.add(new THREE.PlaneGeometry(w, 2.9), m.glass, 0xffffff, x, 2.55, -0.012, Math.PI);
        for (const y of [1.08, 3.05, 4.02]) k.box(m.flat, BRONZE, x, y, -0.03, w + 0.1, 0.08, 0.1);
        for (let c = 0; c <= 3; c++) k.box(m.flat, BRONZE, x - w / 2 + (w * c) / 3, 2.55, -0.03, 0.07, 2.95, 0.1);
        for (let c = 1; c < 9; c++) k.box(m.flat, BRONZE, x - w / 2 + (w * c) / 9, 3.54, -0.025, 0.03, 0.95, 0.05);
      }
    });
  });
}

/** A stone pier with a carved timber head, under a beam at `y`. */
function pier(k: Kit, m: Paints, u: number, v: number, y: number, w = 0.95): void {
  k.add(tiled(w, y - 1.15, w, 2), m.ledge, STONE, u, (y - 1.15) / 2, v);
  k.box(m.flat, TRIM, u, y - 1.1, v, w + 0.22, 0.14, w + 0.22);
  k.box(m.wood, WOOD, u, y - 0.55, v, w * 0.6, 1, w * 0.6);
  for (const s of [-1, 1]) {
    k.box(m.wood, 0x5e3d24, u + s * w * 0.34, y - 0.5, v, 0.09, 0.8, w * 0.72);
    k.box(m.wood, 0x5e3d24, u, y - 0.5, v + s * w * 0.34, w * 0.72, 0.8, 0.09);
  }
}

export function* clubhouse(b: DistrictBuilder, ox: number, oz: number): Generator<string> {
  const m = paints(b);
  const k = new Kit();
  const g = new THREE.Group();
  g.name = 'bali-hai-clubhouse';
  const at = (u: number, v: number): [number, number] => [MID[0] - ox + u * U[0] + v * V[0], MID[1] - oz + u * U[1] + v * V[1]];
  const ring = (u0: number, u1: number, v0: number, v1: number): Pt[] => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  yield 'club paint';
  const door = (u: number, v: number): boolean => u < -24.8 && v > -4 && v < 4.6;
  const bar = (u: number, v: number): boolean => v > -23.5 && v < -21.5 && u > -16 && u < -3;
  k.at(MID[0] - ox, 0, MID[1] - oz, TURN, () => {
    walls(k, m, (u, v) => door(u, v) || bar(u, v));
    hip(k, m, 2.8, 28.9, -35.5, 28.2, EAVE, 6);
    hip(k, m, -19.6, 3.4, -22.4, 21.1, EAVE + 0.02, 5.3);
    hip(k, m, 22, 37.2, -11.1, 14.6, EAVE - 0.03, 3.6);
    hip(k, m, -25.3, -10, -16, 16.8, EAVE + 0.05, 3.5);
    // the pagoda cap over the hall: a louvred drum, a skirt of roof, a smaller drum and its point
    k.box(m.flat, TAN, -8.1, 10.2, 0, 8.4, 3.4, 8.4);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
      k.box(m.wood, WOOD, -8.1 + s * 4.24, 10.55 + i * 0.12, 0, 0.1, 0.05, 7.4);
      k.box(m.wood, WOOD, -8.1, 10.55 + i * 0.12, s * 4.24, 7.4, 0.05, 0.1);
    }
    hip(k, m, -12.3, -3.9, -4.2, 4.2, 11.9, 2.1, 1.5);
    k.box(m.flat, TAN, -8.1, 13.7, 0, 3.6, 1.6, 3.6);
    hip(k, m, -9.9, -6.3, -1.8, 1.8, 14.4, 2.2, 1.1);
    k.cyl(m.flat, 0xb08a3c, -8.1, 17.1, 0, 0.03, 0.12, 1.5, 8);
  });
  yield 'club house';
  k.at(MID[0] - ox, 0, MID[1] - oz, TURN, () => {
    // the porte-cochere: a gable to the drive over eight piers, open rafters, and a lattice in its peak
    const [u0, u1, v0, v1, y] = [-54.6, -24.4, -7.9, 8.3, 5.1];
    const vm = (v0 + v1) / 2;
    const top = y + 4.1;
    slope(k, m.seam, [[u0, y, v0], [u0, top, vm], [u1 + 6, top, vm], [u1 + 6, y, v0]], [1, 0]);
    slope(k, m.seam, [[u1 + 6, y, v1], [u1 + 6, top, vm], [u0, top, vm], [u0, y, v1]], [1, 0]);
    k.cyl(m.flat, 0x4d8469, (u0 + u1) / 2 + 3, top, vm, 0.14, 0.14, u1 - u0 + 6, 5, 0, 0, Math.PI / 2);
    k.box(m.wood, 0x6d4f34, (u0 + u1) / 2 + 0.6, y - 0.02, vm, u1 - u0 - 1.4, 0.06, v1 - v0 - 0.1);
    for (const v of [v0, v1]) k.box(m.flat, TRIM, (u0 + u1) / 2, y - 0.14, v, u1 - u0, 0.42, 0.18);
    const lean = Math.atan2(4.1, (v1 - v0) / 2);
    const run = Math.hypot(4.1, (v1 - v0) / 2);
    for (const s of [-1, 1]) k.box(m.flat, TRIM, u0, (y + top) / 2, vm + (s * (v1 - v0)) / 4, 0.22, 0.5, run + 0.3, 0, s * lean);
    k.box(m.flat, TRIM, u0 + 0.6, y - 0.1, vm, 0.4, 0.6, v1 - v0);
    k.add(gable(v1 - v0 - 0.9, 3.65), m.flat, 0x6b5a45, u0 + 0.75, y + 0.18, vm, -Math.PI / 2);
    for (let i = -7; i <= 7; i++) {
      const h = 3.6 * (1 - Math.abs(i) / 7.9);
      if (h > 0.2) k.box(m.flat, 0xd9cbb0, u0 + 0.66, y + 0.2 + h / 2, vm + i, 0.09, h, 0.12);
    }
    for (let j = 1; j < 5; j++) k.box(m.flat, 0xd9cbb0, u0 + 0.62, y + 0.2 + j * 0.68, vm, 0.09, 0.12, (v1 - v0 - 1) * (1 - (j * 0.68) / 3.75));
    for (const v of [-5.7, 6.1]) {
      for (const u of [-52.4, -46.2, -34.6, -28.6]) pier(k, m, u, v, y - 0.2, 1.05);
      k.box(m.wood, WOOD, (u0 + u1) / 2, y - 0.3, v, u1 - u0 - 2, 0.42, 0.36);
    }
    for (const u of [-52.4, -46.2, -34.6, -28.6]) k.box(m.wood, WOOD, u, y - 0.3, vm, 0.36, 0.42, 12.4);
    for (const u of [-49.3, -40.4, -31.6]) for (const v of [-2.6, 3]) {
      k.cyl(m.flat, BRONZE, u, y - 0.72, v, 0.02, 0.02, 0.9, 6);
      k.cyl(glowMat(), 0xffd9a0, u, y - 1.34, v, 0.2, 0.15, 0.36, 10);
      k.cyl(m.flat, BRONZE, u, y - 1.14, v, 0.09, 0.24, 0.1, 10);
    }
    // the way in: timber doors that stand open against the wall, and the shop's counter in the porch
    k.box(m.flat, BRONZE, -25.36, 1.75, 0.3, 0.1, 3.5, 7.4);
    k.add(new THREE.PlaneGeometry(6.9, 3.2), m.glass, 0xffffff, -25.43, 1.72, 0.3, -Math.PI / 2);
    for (let i = 0; i <= 6; i++) k.box(m.wood, WOOD, -25.47, 1.75, -3.15 + i * 1.15, 0.09, 3.4, 0.12);
    for (const y1 of [0.12, 2.5, 3.4]) k.box(m.wood, WOOD, -25.47, y1, 0.3, 0.09, 0.14, 7);
    k.box(m.wood, 0x6a4529, -27.7, 0.53, 0.3, 0.8, 1.06, 3.4);
    k.box(m.flat, 0xd8cdb8, -27.7, 1.09, 0.3, 0.95, 0.06, 3.6);
    for (let i = 0; i < 5; i++) k.box(m.wood, 0x4d301b, -28.12, 0.55, -1.05 + i * 0.68, 0.04, 0.9, 0.5);
    for (let i = 0; i < 6; i++) k.box(m.flat, [0xf4f4f0, 0x2f62b8, 0xf2d22e, 0x1f5a30][i % 4], -27.65 + (i % 2) * 0.2, 1.17, -0.9 + i * 0.13, 0.16, 0.09, 0.09);
    for (let i = 0; i < 3; i++) k.add(new THREE.SphereGeometry(0.13, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), m.flat, [0xf4f4f0, 0x1f5a30, 0xe9dcc0][i], -27.7, 1.12, 0.7 + i * 0.34);
    // golf bags waiting on their stand
    for (let i = 0; i < 6; i++) {
      const v = -5 + (i % 3) * 0.55;
      const u = -31.2 + Math.floor(i / 3) * 0.6;
      const c = [0x1d1f24, 0x8a1f2a, 0x24508a, 0xe8e4da, 0x2e5e3c, 0x555a60][i];
      k.cyl(m.flat, c, u, 0.52, v, 0.15, 0.13, 0.88, 10, 0, 0.12);
      for (let j = 0; j < 4; j++) k.cyl(m.flat, 0xb9bdc2, u + (j % 2) * 0.09 - 0.045, 1.08, v + 0.06 + Math.floor(j / 2) * 0.09 - 0.045, 0.009, 0.009, 0.36, 5, 0, 0.12);
    }
  });
  yield 'club porch';
  k.at(MID[0] - ox, 0, MID[1] - oz, TURN, () => {
    // the terrace: slate underfoot, stone piers along the edge, a timber ceiling with fans, a rail toward the lake
    const { u0, u1, v0, v1 } = DECK;
    const [um, vm] = [(u0 + u1) / 2, (v0 + v1) / 2];
    k.box(m.flat, 0x8d7f70, um, 0.035, vm, u1 - u0, 0.07, v1 - v0);
    for (let i = 1; i < 12; i++) k.box(m.flat, 0x6f6458, u0 + ((u1 - u0) * i) / 12, 0.072, vm, 0.03, 0.006, v1 - v0);
    for (let i = 1; i < 7; i++) k.box(m.flat, 0x6f6458, um, 0.073, v0 + ((v1 - v0) * i) / 7, u1 - u0, 0.006, 0.03);
    slope(k, m.seam, [[u0 - 0.9, 3.95, v0 - 1.1], [u0 - 0.9, 5.5, v1 - 0.4], [u1 + 0.1, 5.5, v1 - 0.4], [u1 + 0.1, 3.95, v0 - 1.1]], [1, 0]);
    k.box(m.flat, TRIM, um, 3.84, v0 - 1.05, u1 - u0 + 1.1, 0.34, 0.16);
    for (let i = 0; i <= 14; i++) k.box(m.wood, WOOD, u0 + 0.1 + ((u1 - u0 - 0.3) * i) / 14, 4.52, vm - 0.3, 0.12, 0.24, v1 - v0 + 0.4, 0, -0.121);
    const posts = [-18.8, -11.6, -4.6, 2.4];
    for (const u of posts) pier(k, m, u, v0 + 0.5, 3.85, 0.85);
    k.box(m.wood, WOOD, um, 3.62, v0 + 0.5, u1 - u0, 0.3, 0.3);
    for (let i = 0; i + 1 < posts.length; i++) {
      const [a, c] = [posts[i] + 0.45, posts[i + 1] - 0.45];
      for (const y of [0.35, 0.65, 0.98]) k.box(m.flat, BRONZE, (a + c) / 2, y, v0 + 0.3, c - a, y > 0.9 ? 0.07 : 0.03, 0.06);
      const n = 5;
      for (let j = 0; j <= n; j++) k.box(m.flat, BRONZE, a + ((c - a) * j) / n, 0.5, v0 + 0.3, 0.04, 1, 0.04);
    }
    for (const u of [-13, -3]) {
      k.cyl(m.flat, BRONZE, u, 4.1, vm, 0.03, 0.03, 0.7, 6);
      k.cyl(m.flat, BRONZE, u, 3.72, vm, 0.12, 0.12, 0.16, 10);
      for (let i = 0; i < 5; i++) k.box(m.wood, 0xb98d5b, u + Math.cos(i * 1.2566) * 0.5, 3.7, vm + Math.sin(i * 1.2566) * 0.5, 0.85, 0.02, 0.2, -i * 1.2566);
    }
    // strings of small lamps from pier to wall
    for (const u of posts) for (let i = 0; i <= 12; i++) k.add(new THREE.SphereGeometry(0.045, 6, 4), glowMat(), 0xffdca6, Math.min(2.6, u + 0.3), 3.6 - Math.sin((i / 12) * Math.PI) * 0.4, v0 + 0.7 + ((v1 - v0 - 1.2) * i) / 12);
    // the bar against the house: bamboo front, a thatched lip, bottles on three shelves
    const [b0, b1, bv] = [-14.6, -4.6, v1 - 3];
    const bm = (b0 + b1) / 2;
    k.box(m.wood, 0x4d301b, bm, 0.52, bv, b1 - b0, 1.04, 0.6);
    for (let i = 0; i < 66; i++) k.cyl(m.wood, i % 5 ? 0xc79a56 : 0xa87a3c, b0 + 0.08 + ((b1 - b0 - 0.16) * i) / 65, 0.52, bv - 0.32, 0.07, 0.07, 1, 6);
    k.box(m.wood, 0x8a5a30, bm, 1.08, bv - 0.08, b1 - b0 + 0.3, 0.08, 0.95);
    for (let i = 0; i < 40; i++) k.box(m.wood, i % 3 ? 0xcaa869 : 0xb08d50, b0 + ((b1 - b0) * i) / 39, 3.02 - (i % 2) * 0.05, bv - 0.55, 0.27, 0.62, 0.05, 0, 0.35);
    k.box(m.wood, WOOD, bm, 3.32, bv - 0.35, b1 - b0 + 0.4, 0.12, 0.7);
    for (const u of [b0, b1]) k.cyl(m.wood, 0xa87a3c, u, 1.66, bv - 0.35, 0.09, 0.09, 3.3, 8);
    k.box(m.wood, 0x3a2415, bm, 1.35, v1 - 0.25, b1 - b0, 2.7, 0.3);
    for (const y of [1.25, 1.68, 2.11]) {
      k.box(m.wood, 0x8a5a30, bm, y, v1 - 0.52, b1 - b0 - 0.4, 0.04, 0.3);
      k.box(glowMat(), 0xffb765, bm, y + 0.03, v1 - 0.42, b1 - b0 - 0.5, 0.02, 0.03);
      for (let i = 0; i < 34; i++) {
        const u = b0 + 0.4 + i * 0.275;
        k.cyl(m.flat, [0x7a3a1c, 0xe8e4da, 0x2e5e3c, 0xc9862e, 0x24508a, 0xb3202a][(i * 5 + Math.round(y * 9)) % 6], u, y + 0.14, v1 - 0.55, 0.036, 0.04, 0.22, 7);
        k.cyl(m.flat, 0x1c1c1e, u, y + 0.29, v1 - 0.55, 0.014, 0.02, 0.1, 5);
      }
    }
    for (let i = 0; i < 7; i++) {
      const u = b0 + 0.8 + i * 1.4;
      k.cyl(m.flat, BRONZE, u, 0.38, bv - 1.05, 0.03, 0.03, 0.76, 6);
      k.cyl(m.flat, BRONZE, u, 0.09, bv - 1.05, 0.22, 0.24, 0.04, 12);
      k.cyl(m.wood, 0xc79a56, u, 0.79, bv - 1.05, 0.2, 0.18, 0.08, 12);
    }
    // round tables along the rail
    for (const [u, v] of [[-16.4, -31.6], [-9.2, -31.9], [-2, -31.6], [0.6, -27]] as const) {
      k.cyl(m.wood, 0x8a5a30, u, 0.75, v, 0.5, 0.5, 0.05, 18);
      k.cyl(m.flat, BRONZE, u, 0.4, v, 0.04, 0.05, 0.7, 8);
      k.cyl(m.flat, BRONZE, u, 0.09, v, 0.3, 0.32, 0.04, 14);
      for (let i = 0; i < 3; i++) k.at(u, 0, v, 0.6 + i * 2.094, () => {
        k.box(m.wood, 0xf0eadc, 0, 0.45, 0.85, 0.46, 0.05, 0.44);
        k.box(m.wood, 0xf0eadc, 0, 0.74, 1.06, 0.44, 0.42, 0.04, 0, 0.12);
        for (const [x, z] of [[-0.19, 0.67], [0.19, 0.67], [-0.19, 1.03], [0.19, 1.03]]) k.box(m.wood, 0xd8d0be, x, 0.25, z, 0.04, 0.36, 0.04);
      });
      const [wx, wz] = at(u, v);
      b.collider(wx - 0.4, wx + 0.4, wz - 0.4, wz + 0.4, 0, 0.78, false);
    }
  });
  adopt(b, k.flush(g));
  b.root.add(g);
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material !== glowMat()) o.castShadow = o.receiveShadow = true;
  });
  yield 'club terrace';
  // the name over the drive
  const [sx, sz] = at(-54.75, 0.2);
  const sign = new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(6.4, 0.62)), glowing(b, 0xffffff, 0xffe6bd, 0.9));
  const t = canvasTexture(b, 768, 74, (c) => words(c, 'BALI HAI GOLF CLUB', 384, 40, 750, 62, "700 #px Georgia, 'Times New Roman', serif", '#ffffff'));
  const sm = sign.material as THREE.MeshStandardMaterial;
  sm.map = sm.emissiveMap = sm.alphaMap = t;
  sm.alphaTest = 0.4;
  sm.color.set(0x3a2415);
  sign.position.set(sx, 4.92, sz);
  sign.rotation.y = TURN - Math.PI / 2;
  b.root.add(sign);
  // solid: the house, the piers, the bar, the counter
  footprintColliders(b, WALLS.map(([u, v]) => at(u, v)), 0, EAVE + 2.5);
  footprintColliders(b, ring(-12.3, -3.9, -4.2, 4.2), EAVE + 2.5, 16);
  for (const v of [-5.7, 6.1]) for (const u of [-52.4, -46.2, -34.6, -28.6]) {
    const [x, z] = at(u, v);
    b.collider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, 5, true);
  }
  for (const u of [-18.8, -11.6, -4.6, 2.4]) {
    const [x, z] = at(u, DECK.v0 + 0.5);
    b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 3.8, true);
  }
  for (let i = 0; i < 22; i++) {
    const [x, z] = at(DECK.u0 + 0.5 + i, DECK.v0 + 0.3);
    b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 1, false);
  }
  footprintColliders(b, ring(-14.8, -4.4, DECK.v1 - 3.4, DECK.v1 - 2.6), 0, 1.12);
  footprintColliders(b, ring(-28.2, -27.2, -1.5, 2.1), 0, 1.12);
  const [p0, p1] = [at(-13, DECK.v1 - 4.1), at(-6, DECK.v1 - 4.1)];
  b.shopSpots.push({ kind: 'bar', position: b.toWorld(p0[0], 0, p0[1], new THREE.Vector3()), end: b.toWorld(p1[0], 0, p1[1], new THREE.Vector3()), radius: 1.9, label: 'Bali Hai Tiki Bar' });
  const s0 = at(-29, 0.3);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(s0[0], 0, s0[1], new THREE.Vector3()), radius: 2.2, label: 'Bali Hai Golf Shop', catalog: 'bali-hai-shop' });
  const look = (u: number, v: number, du: number, dv: number, pose: 'hold' | 'free' | 'gawk' | 'pockets'): { x: number; y: number; z: number; yaw: number; pose: typeof pose } => {
    const [x, z] = at(u, v);
    return { x, y: 0.02, z, yaw: Math.atan2(du * U[0] + dv * V[0], du * U[1] + dv * V[1]), pose };
  };
  standers(b, 'club', [look(-9, DECK.v1 - 1.5, 0, -1, 'hold'), look(-6.6, DECK.v1 - 1.6, 0.4, -1, 'free'), look(-26.4, 0.3, -1, 0, 'free'), look(-12.6, DECK.v0 + 1.6, 0.2, -1, 'gawk'), look(-11.8, DECK.v0 + 1.7, -0.3, -1, 'hold'), look(-1.4, DECK.v0 + 5.6, -1, -0.4, 'pockets')]);
  yield 'club people';
}

/** A triangle standing up, `w` wide at y 0 and `h` high, facing +z. */
function gable(w: number, h: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, h, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  return g;
}
