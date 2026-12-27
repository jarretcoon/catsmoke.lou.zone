// What the two outlet malls share (heroSouthOutlets, heroNorthOutlets): the pictures of their doors, and the white tents over their courts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Frame, Kit } from './heroChapelKit.ts';
import { mat } from './mandalayHeroKit.ts';
import { fill } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

const WHITE = 0xf2efe8;

/** Glass doors with the shop's light behind them. */
export const glassDoors = (leaves: number): Paint => (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of dark ? [[0, '#fff0cc'], [0.55, '#e8c890'], [1, '#a88858']] as const : [[0, '#c9c2ae'], [0.35, '#6f6a5e'], [1, '#3b3833']] as const) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  // racks and a lamp or two inside
  for (let i = 0; i < leaves * 3; i++) fill(g, dark ? ['#8a4a3a', '#3f5a86', '#c9a04c'][i % 3] : ['#5a3a34', '#38465c', '#7a6a44'][i % 3], (w * (i + 0.2)) / (leaves * 3), h * (0.52 + (i % 2) * 0.05), (w * 0.62) / (leaves * 3), h * 0.26);
  for (let i = 0; i < leaves; i++) fill(g, dark ? '#fffbe8' : '#e6e0cc', (w * (i + 0.36)) / leaves, h * 0.1, (w * 0.28) / leaves, h * 0.022);
  if (!dark) {
    const sky = g.createLinearGradient(0, 0, w * 0.5, h);
    sky.addColorStop(0, 'rgba(186,210,236,0.5)');
    sky.addColorStop(0.6, 'rgba(150,178,210,0.12)');
    sky.addColorStop(1, 'rgba(150,178,210,0)');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
  }
  const frame = dark ? '#4a4a48' : '#33363a';
  fill(g, frame, 0, 0, w, 7);
  fill(g, frame, 0, h * 0.2, w, 5);
  fill(g, frame, 0, h - 16, w, 16);
  for (let i = 0; i <= leaves; i++) fill(g, frame, Math.min(w - 7, Math.max(0, (w * i) / leaves - 4)), 0, 7, h);
  for (let i = 0; i < leaves; i++) fill(g, dark ? '#d8d2c0' : '#c4c8ca', (w * (i + (i % 2 ? 0.14 : 0.82))) / leaves, h * 0.5, 4, h * 0.2);
};
export const clerestory: Paint = (g, w, h, dark) => {
  const sky = g.createLinearGradient(0, 0, w * 0.6, h);
  for (const [t, c] of dark ? [[0, '#fbe7b4'], [1, '#d8b878']] as const : [[0, '#b9d2df'], [0.5, '#7fa3b6'], [1, '#54788c']] as const) sky.addColorStop(t, c);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const bar = dark ? '#a89c80' : '#e8e8e4';
  for (let i = 0; i <= 5; i++) fill(g, bar, Math.min(w - 4, (w * i) / 5), 0, 4, h);
  fill(g, bar, 0, h * 0.46, w, 3);
};
export const rollUp: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#1c1a17' : '#b9b2a2', 0, 0, w, h);
  for (let y = 4; y < h; y += 9) fill(g, dark ? '#141210' : '#9d9686', 0, y, w, 2);
  fill(g, dark ? '#0c0b0a' : '#3a3a3a', 0, h - 12, w, 12);
};
const cloths = new WeakMap<DistrictBuilder, THREE.MeshStandardMaterial>();
/** White cloth that glows a little after dark: one material for all of a mall's. */
export function tentCloth(b: DistrictBuilder): THREE.MeshStandardMaterial {
  let m = cloths.get(b);
  if (!m) cloths.set(b, (m = mat(b, { color: 0xf1ead8, emissive: 0xffdfa6, roughness: 0.85, side: THREE.DoubleSide }, 0.55)));
  return m;
}

/** The tent: white cloth drawn up to two peaks, its edges swinging down to eight posts. */
export function tent(b: DistrictBuilder, k: Kit, F: Frame, hx: number, hz: number, low = 4.3, rise = 5): void {
  const [NX, NZ] = [14, 26];
  const peaks = [-hz * 0.5, hz * 0.5];
  const at = (i: number, j: number): [number, number, number] => {
    const [s, t] = [(i / NX) * 2 - 1, (j / NZ) * 2 - 1];
    // the edges are drawn in between the corners
    const [u, v] = [s * hx * (1 - 0.16 * (1 - Math.min(1, Math.abs(((t + 1) % 1) * 2 - 1)) ** 2)), t * hz * (1 - 0.09 * (1 - s * s))];
    const near = Math.min(...peaks.map((p) => Math.hypot(u, v - p)));
    const lift = 0.9 * Math.max(s * s, t * t) ** 3;
    return [u, low + rise * Math.exp(-near / 3.1) + 0.8 * Math.exp(-((near / 7) ** 2)) + lift, v];
  };
  const pos: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) pos.push(...F.p(...at(i, j)));
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const n = j * (NX + 1) + i;
    index.push(n, n + NX + 1, n + 1, n + 1, n + NX + 1, n + NX + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const cloth = tentCloth(b);
  const m = new THREE.Mesh(b.res.geometry(g), cloth);
  m.castShadow = m.receiveShadow = true;
  b.add(m);
  for (const i of [0, NX]) for (const j of [0, NZ / 2, NZ]) {
    const [u, y, v] = at(i, j);
    const [px, pz] = F.g(u * 1.06, v * 1.03);
    k.metal.bar([px, 0, pz], F.p(u, y + 0.25, v), 0.2, WHITE);
    b.collider(px - 0.14, px + 0.14, pz - 0.14, pz + 0.14, 0, y, true);
  }
  for (const v of peaks) {
    const [px, pz] = F.g(0, v);
    k.metal.post(px, pz, 0.16, 0, low + rise + 0.75, WHITE, 12);
    k.metal.post(px, pz, 0.6, low + rise + 0.62, low + rise + 0.74, WHITE, 16);
    b.collider(px - 0.16, px + 0.16, pz - 0.16, pz + 0.16, 0, low + rise, true);
  }
  b.light(0xffe0a8, 26, 26, ...F.p(0, 5.2, 0), 0.05);
}
