// The low planting of a gravel bed in the Mojave: round shrubs, agaves and bunch grass, written straight into a vertex-coloured part. 36 to 64
// vertices each. They stand in the ground (nothing hangs over it), are lit as round things and are darker at the foot. All of it comes from the seed.
import { lin, part } from './buildingGen.ts';
import type { Parts } from './buildingGen.ts';

const SHRUBS = [0x5a6f3c, 0x6d7f45, 0x7f8757, 0x506542];
const AGAVES = [0x7c9385, 0x6f8a78, 0x8b9c84];
const GRASSES = [0xa39c62, 0x93955a, 0xb3a670];
/** How many of the plants are shrubs. */
const SHRUB_SHARE = 0.5;
/** A shrub's sprigs. */
const SPRIGS = 13;
/** How far a plant goes into the ground. */
const FOOT_M = 0.08;

const GOLD = (1 + Math.sqrt(5)) / 2;
/** An icosahedron's corners, on the unit ball, and its faces (seen from outside, counter-clockwise). */
const CORNERS = [[-1, GOLD, 0], [1, GOLD, 0], [-1, -GOLD, 0], [1, -GOLD, 0], [0, -1, GOLD], [0, 1, GOLD], [0, -1, -GOLD], [0, 1, -GOLD], [GOLD, 0, -1], [GOLD, 0, 1], [-GOLD, 0, -1], [-GOLD, 0, 1]].map((c) => c.map((v) => v / Math.hypot(1, GOLD)));
const FACES = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];

/** 0 to 1, the k-th number of a seed. */
const roll = (seed: number, k: number): number => {
  let h = Math.imul(seed ^ Math.imul(k + 1, 0x9e3779b1), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

/** The color of the shrub that a seed grows into, or null: it is an agave or a tuft of grass. */
export const shrubColor = (seed: number): number | null => (roll(seed, 0) < SHRUB_SHARE ? SHRUBS[Math.floor(roll(seed, 1) * SHRUBS.length)] : null);

export interface DesertPlant {
  x: number;
  y: number;
  z: number;
  r: number;
  seed: number;
}

/** One plant about (x, z) that reaches `r` from its middle, standing on `y`. */
export function addDesertPlant(parts: Parts, key: string, x: number, y: number, z: number, r: number, seed: number): void {
  const p = part(parts, key);
  const kind = roll(seed, 0);
  const pick = (list: readonly number[]): [number, number, number] => lin(list[Math.floor(roll(seed, 1) * list.length)]);
  const corner = (px: number, py: number, pz: number, n: readonly number[], c: readonly number[], shade: number): void => {
    p.pos.push(px, py, pz);
    p.nrm.push(n[0], n[1], n[2]);
    p.uv.push(0, 0);
    p.col.push(c[0] * shade, c[1] * shade, c[2] * shade);
  };
  if (kind < SHRUB_SHARE) {
    // a dark heart, and sprigs that stick out of it all round and upwards: leaves, not a boulder
    const c = pick(SHRUBS);
    const heart = p.pos.length / 3;
    CORNERS.forEach((n, k) => {
      const push = (0.8 + roll(seed, 10 + k) * 0.4) * 0.62 * r;
      const up = (n[1] + 0.85) / 1.7; // 0 at the foot, 1 at the top
      corner(x + n[0] * push, y - FOOT_M + Math.max(0, up) * r * 1.05, z + n[2] * push, n, c, 0.35 + 0.35 * Math.max(0, up));
    });
    for (const f of FACES) p.idx.push(heart + f);
    const turn = roll(seed, 2) * Math.PI * 2;
    for (let i = 0; i < SPRIGS; i++) {
      // evenly over the dome, by the golden angle, each a little off
      const rise = 0.12 + (0.85 * (i + roll(seed, 30 + i) * 0.8)) / SPRIGS;
      const a = turn + i * 2.39996 + (roll(seed, 60 + i) - 0.5) * 0.6;
      const level = Math.sqrt(1 - rise * rise);
      const [dx, dz] = [Math.cos(a) * level, Math.sin(a) * level];
      const long = r * (0.78 + roll(seed, 90 + i) * 0.22);
      const wide = r * 0.2;
      const n = [dx, rise, dz];
      const from = [x + dx * r * 0.3, y + rise * r * 0.45, z + dz * r * 0.3];
      const [sx, sz] = [-Math.sin(a) * wide, Math.cos(a) * wide];
      const base = p.pos.length / 3;
      const shade = 0.8 + roll(seed, 120 + i) * 0.45;
      corner(from[0] + sx, from[1], from[2] + sz, n, c, shade * 0.6);
      corner(from[0] - sx, from[1], from[2] - sz, n, c, shade * 0.6);
      corner(from[0] + dx * wide * -0.6, from[1] + wide * 1.1, from[2] + dz * wide * -0.6, n, c, shade * 0.8);
      corner(x + dx * long, y + rise * long * 1.25, z + dz * long, n, c, shade * 1.2);
      p.idx.push(base, base + 3, base + 2, base + 2, base + 3, base + 1, base, base + 1, base + 3);
    }
    return;
  }
  // a rosette of leaves: an agave's are broad and few, a bunch of grass has many thin ones that stand up
  const agave = kind < 0.78;
  const c = pick(agave ? AGAVES : GRASSES);
  const leaves = agave ? 9 : 9 + Math.floor(roll(seed, 3) * 4);
  const turn = roll(seed, 2) * Math.PI * 2;
  for (let i = 0; i < leaves; i++) {
    const a = turn + ((i + (roll(seed, 20 + i) - 0.5) * 0.5) / leaves) * Math.PI * 2 * (agave ? 1 : 2.4);
    const [ux, uz] = [Math.cos(a), Math.sin(a)];
    const inner = i % 2 === 1;
    const reach = r * (agave ? (inner ? 0.62 : 0.95) : 0.35 + roll(seed, 40 + i) * 0.6);
    const top = r * (agave ? (inner ? 0.95 : 0.55) : 0.8 + roll(seed, 60 + i) * 0.5);
    const half = agave ? r * 0.13 : r * 0.055;
    const root = r * 0.12;
    const base = p.pos.length / 3;
    const up = [ux * -0.35, 0.94, uz * -0.35];
    corner(x + ux * root - uz * half, y - FOOT_M, z + uz * root + ux * half, [-uz * 0.7, 0.7, ux * 0.7], c, 0.55);
    corner(x + ux * root + uz * half, y - FOOT_M, z + uz * root - ux * half, [uz * 0.7, 0.7, -ux * 0.7], c, 0.55);
    corner(x + ux * (root + half * 1.6), y - FOOT_M, z + uz * (root + half * 1.6), [ux, 0.2, uz], c, 0.45); // the keel under the leaf, so it has a back
    corner(x + ux * reach, y + top, z + uz * reach, up, c, 1.15);
    p.idx.push(base, base + 3, base + 1, base, base + 2, base + 3, base + 2, base + 1, base + 3);
  }
}
