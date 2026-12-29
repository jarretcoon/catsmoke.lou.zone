// A low clipped bush of a building's own (namedGeometry.ts): a lumpy round of leaves, light on top and dark at its foot. The planting's own shrubs are plantingKit.ts's.
import { lin } from './buildingGen.ts';
import type { Part } from './buildingGen.ts';

const AROUND = 9;
/** Its rings from the ground up: how high, how wide, how light. */
const RINGS = [[0, 0.86, 0.5], [0.3, 1.06, 0.72], [0.66, 0.94, 0.95], [0.92, 0.52, 1.12]] as const;
const noise = (i: number, seed: number): number => { const q = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return q - Math.floor(q); };

/** One at (x, z), `r` across half of it and `h` high; `hex` its green. */
export function bush(p: Part, x: number, z: number, r: number, h: number, hex = 0x4a7a3a, stretch = 1): void {
  const seed = x * 1.37 + z * 2.11;
  const c = lin(hex);
  const put = (dx: number, y: number, dz: number, n: readonly [number, number, number], k: number): number => {
    const l = Math.hypot(...n) || 1;
    p.pos.push(x + dx * stretch, y, z + dz); p.nrm.push(n[0] / l, n[1] / l, n[2] / l); p.uv.push(0, 0); p.col.push(c[0] * k, c[1] * k, c[2] * k * 0.92);
    return p.pos.length / 3 - 1;
  };
  const ids = RINGS.map(([up, wide, light], j) => Array.from({ length: AROUND }, (_, i) => {
    const a = ((i + (j % 2) * 0.5) / AROUND) * Math.PI * 2;
    const q = r * wide * (0.88 + 0.26 * noise(i + j * AROUND, seed));
    return put(Math.cos(a) * q, up ? h * (up + 0.09 * (noise(i * 3 + j, seed + 5) - 0.5)) : 0, Math.sin(a) * q, [Math.cos(a), 0.25 + up * 1.4, Math.sin(a)], light * (0.86 + 0.3 * noise(i * 7 + j, seed + 9)));
  }));
  const top = put(0, h * 1.04, 0, [0, 1, 0], 1.2);
  for (let j = 0; j + 1 < ids.length; j++) for (let i = 0; i < AROUND; i++) {
    const m = (i + 1) % AROUND;
    const [a, b, d, e] = [ids[j][i], ids[j][m], ids[j + 1][i], ids[j + 1][m]];
    // (the rings stand half a step apart, turn about)
    if (j % 2) p.idx.push(a, d, e, a, e, b); else p.idx.push(a, d, b, b, d, e);
  }
  for (let i = 0; i < AROUND; i++) p.idx.push(ids[3][i], top, ids[3][(i + 1) % AROUND]);
}
