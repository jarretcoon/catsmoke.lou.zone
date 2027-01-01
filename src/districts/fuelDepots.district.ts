// The two fuel depots on the true-size map (`?district=fuelDepots`), after the aerial photographs: the white tanks by the airport's north side that the jets are filled from, and the
// three on the railway behind Valley View Boulevard. Each tank has its stair, its rail and its pipes; round all of them a bank of earth, as the law has it. Where: lostGround.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Kit, vcMat } from '../world/interiorKit';
import { clearing, lanes } from './laneClear.ts';
import { DEPOTS, TANKS } from './lostGround.ts';
import { PLANTING_NEAR } from './seenFrom.ts';

const WHITE = 0xeeece6;
const STEEL = 0x8f959a;
const PIPE = 0xc9ccc8;
const BANK = 0xa58f70;
const BANK_H = 1.1;

/** Slabs that fill a circle, for Lou to walk into: [x0, x1, z0, z1]. */
export function discBoxes(x: number, z: number, r: number, n = 7): [number, number, number, number][] {
  return Array.from({ length: n }, (_, i): [number, number, number, number] => {
    const [a, b] = [-r + (2 * r * i) / n, -r + (2 * r * (i + 1)) / n];
    const half = Math.sqrt(Math.max(0, r * r - Math.max(0, Math.min(Math.abs(a), Math.abs(b))) ** 2)) * 0.97;
    return [x + a, x + b, z - half, z + half];
  });
}

function* depot(b: DistrictBuilder, d: (typeof DEPOTS)[number], open: (x: number, z: number) => boolean): Generator<string> {
  const { x: ox, z: oz } = b.frame;
  const k = new Kit();
  const paint = vcMat(0.55);
  const metal = vcMat(0.45, 0.5);
  const earth = vcMat(0.95);
  const mine = TANKS.filter(([x, z]) => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1);
  // the header all of them run to, down the middle of the yard
  const head = (d.x0 + d.x1) / 2 + (d.id === 'fuel-depot-rail' ? 14 : 2);
  for (const [x, z, r, h] of mine) {
    const [cx, cz] = [x - ox, z - oz];
    k.cyl(paint, WHITE, cx, h / 2, cz, r, r, h, 44);
    k.cyl(paint, 0xdedbd2, cx, h + r * 0.035, cz, r * 0.12, r * 0.995, r * 0.07, 44);
    for (const y of [2.4, 4.9, 7.3, 9.8]) if (y < h - 0.6) k.cyl(paint, 0xdcd9d0, cx, y, cz, r + 0.025, r + 0.025, 0.07, 44);
    k.cyl(metal, STEEL, cx, h - 0.25, cz, r + 0.16, r + 0.16, 0.14, 44);
    k.cyl(earth, 0x8d8a84, cx, 0.14, cz, r + 0.7, r + 0.9, 0.28, 44);
    // the rail round the roof, and the stair that winds a quarter of the way round
    const posts = Math.round(r * 1.6);
    for (let i = 0; i < posts; i++) {
      const [a, c] = [(i / posts) * Math.PI * 2, ((i + 1) / posts) * Math.PI * 2];
      const at = (t: number): [number, number] => [cx + Math.cos(t) * (r - 0.15), cz + Math.sin(t) * (r - 0.15)];
      const [p, q] = [at(a), at(c)];
      k.cyl(metal, STEEL, p[0], h + 0.55, p[1], 0.03, 0.03, 1.1, 5);
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      k.box(metal, STEEL, (p[0] + q[0]) / 2, h + 1.08, (p[1] + q[1]) / 2, long, 0.05, 0.05, -Math.atan2(q[1] - p[1], q[0] - p[0]));
    }
    const steps = Math.round(h / 0.3);
    const turn = (steps * 0.34) / (r + 0.5);
    for (let i = 0; i < steps; i++) {
      const a = 0.6 + (turn * i) / steps;
      const y = ((i + 1) * h) / steps;
      const [sx, sz] = [cx + Math.cos(a) * (r + 0.5), cz + Math.sin(a) * (r + 0.5)];
      k.box(metal, STEEL, sx, y, sz, 0.34, 0.05, 0.85, -a - Math.PI / 2);
      if (i % 3 === 0) k.cyl(metal, STEEL, cx + Math.cos(a) * (r + 0.92), y + 0.5, cz + Math.sin(a) * (r + 0.92), 0.025, 0.025, 1, 5);
    }
    // its pipe to the header, on sleepers
    const side = head > x ? 1 : -1;
    const [from, to] = [x + side * (r - 0.1), head];
    if (Math.abs(to - from) > 1 && (to - from) * side > 0) {
      for (const dz of [-0.35, 0.35]) k.cyl(metal, PIPE, (from + to) / 2 - ox, 0.6, cz + dz, 0.2, 0.2, Math.abs(to - from), 10, 0, 0, Math.PI / 2);
      k.cyl(metal, 0xb03028, from + side * 1.6 - ox, 1.15, cz - 0.35, 0.3, 0.3, 0.06, 12);
      for (let s = 2; s < Math.abs(to - from); s += 5) k.box(earth, 0x8d8a84, from + side * s - ox, 0.2, cz, 0.35, 0.4, 1.4);
    }
    for (const [x0, x1, z0, z1] of discBoxes(cx, cz, r + 0.3)) b.collider(x0, x1, z0, z1, 0, h, true);
    yield 'fuel tanks';
  }
  const zs = mine.map((t) => t[1]);
  for (const dx of [-0.4, 0.4]) k.cyl(metal, PIPE, head + dx - ox, 0.62, (Math.min(...zs) + Math.max(...zs)) / 2 - oz, 0.24, 0.24, Math.max(...zs) - Math.min(...zs) + 3, 10, 0, Math.PI / 2);
  // the bank, left open where a drive comes in
  for (const [x0, z0, x1, z1] of [[d.x0, d.z0, d.x1, d.z0], [d.x1, d.z0, d.x1, d.z1], [d.x1, d.z1, d.x0, d.z1], [d.x0, d.z1, d.x0, d.z0]]) {
    const long = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.round(long / 4);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const [x, z] = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
      if (!open(x, z) || (x1 === x0 && Math.abs(z - (d.z0 + d.z1) / 2) < 5 && x1 === d.x1)) continue;
      const [w, e] = x1 === x0 ? [2.2, long / n] : [long / n, 2.2];
      k.box(earth, BANK, x - ox, BANK_H / 2, z - oz, w, BANK_H, e);
      b.collider(x - ox - w / 2, x - ox + w / 2, z - oz - e / 2, z - oz + e / 2, 0, BANK_H, true);
    }
  }
  if (d.hut) {
    const [x0, z0, x1, z1] = d.hut;
    k.box(paint, 0xd8d2c4, (x0 + x1) / 2 - ox, 2.1, (z0 + z1) / 2 - oz, x1 - x0, 4.2, z1 - z0);
    k.box(paint, 0xa9a59b, (x0 + x1) / 2 - ox, 4.3, (z0 + z1) / 2 - oz, x1 - x0 + 0.5, 0.25, z1 - z0 + 0.5);
    k.box(metal, 0x5f666c, x1 + 0.03 - ox, 1.35, (z0 + z1) / 2 - oz, 0.08, 2.7, 2.4);
    b.collider(x0 - ox, x1 - ox, z0 - oz, z1 - oz, 0, 4.3, true);
  }
  const group = new THREE.Group();
  group.name = d.id;
  k.flush(group);
  b.add(group);
  yield 'fuel depot';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, road] = await Promise.all([clearing(registry), lanes()]);
  for (const d of DEPOTS) {
    const origin = { x: (d.x0 + d.x1) / 2, z: (d.z0 + d.z1) / 2 };
    clear.add({ id: d.id, bounds: { minX: d.x0 - 2, maxX: d.x1 + 2, minZ: d.z0 - 2, maxZ: d.z1 + 2 }, origin, version: 1, near: PLANTING_NEAR, estimate: { vertices: 30000, geometryMB: 2, canvasMB: 0 }, build: (b) => depot(b, d, (x, z) => !road.paved(x, z, 2.4) && !road.blocks(x, z, 2)) });
  }
  return DEPOTS.map((d) => d.id);
}
