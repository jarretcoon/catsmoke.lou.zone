import type { WorldBuilder } from './builder';
import { flushKit } from './frontKit';
import { Kit, vcMat } from './interiorKit';

/*
 * Caesars Palace's roofs (north-b, slice 4). From the High Roller, the skybridges and Bellagio the casino and
 * the Forum Shops were two flat white slabs. They now wear what the real ones do: a cornice and parapet round
 * the edge, a stone balustrade along the roof edge that faces the Strip (the Forum Shops' roofline in
 * reference/caesars-front/21 is the same), the air-handling units in rows, a mechanical penthouse with louvres,
 * vent stacks and skylights. All baked into two meshes (one per material), so no draw calls to speak of.
 */

const STONE = () => vcMat(0.65);
const METAL = () => vcMat(0.4, 0.5);

/** Deterministic pseudo-random in [0, 1) so the rooftops are the same on every load. */
function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface Deck {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number; // the roof surface
  seed: number;
  /** the edge that faces the Strip gets the balustrade: 'E' (+x) or none */
  balustrade?: 'E';
  /** number of air-handling units */
  units: number;
  /** no parapet on the west edge (where the Flamingo's bloom stands on the roof) and the units keep this far in from it */
  openWest?: number;
  /** a flat membrane laid over the slab (the Flamingo's ceiling slab glows purple from above) */
  membrane?: number;
  /** a mechanical penthouse (w, d, h) at (x, z) */
  penthouse?: [number, number, number, number, number];
}

function parapet(k: Kit, d: Deck): void {
  const st = STONE();
  const w = d.x1 - d.x0;
  const l = d.z1 - d.z0;
  const t = 0.55;
  const h = 0.95;
  const cream = 0xe9e0cb;
  k.box(st, cream, (d.x0 + d.x1) / 2, d.y + h / 2, d.z0 + t / 2, w, h, t);
  k.box(st, cream, (d.x0 + d.x1) / 2, d.y + h / 2, d.z1 - t / 2, w, h, t);
  if (!d.openWest) k.box(st, cream, d.x0 + t / 2, d.y + h / 2, (d.z0 + d.z1) / 2, t, h, l);
  if (d.balustrade !== 'E') k.box(st, cream, d.x1 - t / 2, d.y + h / 2, (d.z0 + d.z1) / 2, t, h, l);
  // a cap on top of the parapet (a cornice that overhangs a little)
  const cap = 0xf4ecd8;
  k.box(st, cap, (d.x0 + d.x1) / 2, d.y + h + 0.07, d.z0 + t / 2, w + 0.2, 0.14, t + 0.2);
  k.box(st, cap, (d.x0 + d.x1) / 2, d.y + h + 0.07, d.z1 - t / 2, w + 0.2, 0.14, t + 0.2);
  if (!d.openWest) k.box(st, cap, d.x0 + t / 2, d.y + h + 0.07, (d.z0 + d.z1) / 2, t + 0.2, 0.14, l + 0.2);
  if (d.balustrade !== 'E') k.box(st, cap, d.x1 - t / 2, d.y + h + 0.07, (d.z0 + d.z1) / 2, t + 0.2, 0.14, l + 0.2);
}

/** A row of stone balusters between a base rail and a top rail, with a pier every few metres: the Strip-side roof edge. */
function balustrade(k: Kit, d: Deck): void {
  const st = STONE();
  const x = d.x1 - 0.3;
  const cream = 0xeee5d0;
  const base = 0.28;
  const hh = 1.15;
  k.box(st, cream, x, d.y + base / 2, (d.z0 + d.z1) / 2, 0.6, base, d.z1 - d.z0);
  k.box(st, cream, x, d.y + hh - 0.06, (d.z0 + d.z1) / 2, 0.66, 0.14, d.z1 - d.z0);
  const n = Math.max(2, Math.round((d.z1 - d.z0) / 0.62));
  for (let i = 0; i <= n; i++) {
    const z = d.z0 + ((d.z1 - d.z0) * i) / n;
    k.cyl(st, cream, x, d.y + (base + hh - 0.14) / 2, z, 0.075, 0.1, hh - 0.14 - base, 6);
  }
  // piers with a little cap and an urn on top
  const piers = Math.max(2, Math.round((d.z1 - d.z0) / 8));
  for (let i = 0; i <= piers; i++) {
    const z = d.z0 + ((d.z1 - d.z0) * i) / piers;
    k.box(st, cream, x, d.y + hh / 2 + 0.05, z, 0.8, hh + 0.1, 0.8);
    k.box(st, 0xf4ecd8, x, d.y + hh + 0.16, z, 0.95, 0.12, 0.95);
    k.cyl(st, 0xd8cdb4, x, d.y + hh + 0.55, z, 0.2, 0.3, 0.62, 8);
  }
}

function machinery(k: Kit, d: Deck): void {
  const st = STONE();
  const me = METAL();
  const r = rng(d.seed);
  const inset = 2.2;
  const px0 = d.x0 + inset + (d.openWest ?? 0);
  const px1 = d.x1 - inset - (d.balustrade ? 0.8 : 0);
  const pz0 = d.z0 + inset;
  const pz1 = d.z1 - inset;
  const placed: [number, number, number, number][] = [];
  if (d.penthouse) {
    const [px, pz, w, dd, h] = d.penthouse;
    k.box(st, 0xd9d0bb, px, d.y + h / 2, pz, w, h, dd);
    k.box(st, 0xece4d0, px, d.y + h + 0.1, pz, w + 0.5, 0.2, dd + 0.5);
    // louvre bands on the long faces
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(me, 0x7c8087, px, d.y + 0.9 + i * 0.7, pz + s * (dd / 2 + 0.03), w * 0.8, 0.28, 0.06);
    placed.push([px - w / 2 - 1, px + w / 2 + 1, pz - dd / 2 - 1, pz + dd / 2 + 1]);
  }
  let made = 0;
  let tries = 0;
  while (made < d.units && tries++ < d.units * 12) {
    const w = 2.2 + r() * 1.4;
    const dd = 1.4 + r() * 0.8;
    const h = 1.1 + r() * 0.9;
    const x = px0 + w / 2 + r() * Math.max(0.1, px1 - px0 - w);
    const z = pz0 + dd / 2 + r() * Math.max(0.1, pz1 - pz0 - dd);
    if (placed.some(([a, b, c, e]) => x + w / 2 > a && x - w / 2 < b && z + dd / 2 > c && z - dd / 2 < e)) continue;
    placed.push([x - w / 2 - 0.6, x + w / 2 + 0.6, z - dd / 2 - 0.6, z + dd / 2 + 0.6]);
    made++;
    k.box(me, 0xb9bdc2, x, d.y + h / 2, z, w, h, dd);
    k.box(me, 0x9a9ea5, x, d.y + h + 0.05, z, w + 0.1, 0.1, dd + 0.1);
    // a fan housing on the top, a vent pipe on some
    k.cyl(me, 0x70747b, x - w * 0.18, d.y + h + 0.2, z, 0.5, 0.55, 0.3, 10);
    if (r() < 0.45) k.cyl(me, 0x8c9096, x + w * 0.28, d.y + h + 0.55, z, 0.12, 0.12, 1.0, 6);
  }
  // two or three vent stacks and a couple of skylight pyramids
  for (let i = 0; i < 3; i++) {
    const x = px0 + r() * (px1 - px0);
    const z = pz0 + r() * (pz1 - pz0);
    if (placed.some(([a, b, c, e]) => x > a && x < b && z > c && z < e)) continue;
    k.cyl(me, 0x8c9096, x, d.y + 1.6, z, 0.18, 0.22, 3.2, 8);
    k.cyl(me, 0x6c7077, x, d.y + 3.3, z, 0.34, 0.2, 0.22, 8);
  }
}

function deck(k: Kit, d: Deck): void {
  if (d.membrane !== undefined) k.box(STONE(), d.membrane, (d.x0 + d.x1) / 2, d.y - 0.01, (d.z0 + d.z1) / 2, d.x1 - d.x0, 0.05, d.z1 - d.z0);
  parapet(k, d);
  if (d.balustrade) balustrade(k, d);
  machinery(k, d);
}

export function buildCaesarsRoofs(b: WorldBuilder): void {
  const k = new Kit();
  // the casino's roof (the slab's top is y 13.15): HVAC rows and a penthouse; the Strip edge has the balustrade
  deck(k, { x0: -100.6, x1: -56.4, z0: -80.6, z1: -23.4, y: 13.15, seed: 7, balustrade: 'E', units: 16, penthouse: [-86, -52, 10, 6, 3.2] });
  // the Forum Shops' blocks (y 15): the west block, and the east block either side of the lobby cross street
  deck(k, { x0: -90, x1: -77, z0: -180, z1: -120, y: 15, seed: 11, units: 14, penthouse: [-83.5, -150, 7, 8, 3] });
  deck(k, { x0: -61, x1: -46, z0: -180, z1: -156, y: 15, seed: 13, balustrade: 'E', units: 7 });
  deck(k, { x0: -61, x1: -46, z0: -144, z1: -120, y: 15, seed: 17, balustrade: 'E', units: 7 });
  // the Flamingo's roof (slab top y 12.8): a grey membrane over the glowing purple slab, units behind the bloom
  deck(k, { x0: 26, x1: 66, z0: -94, z1: -38, y: 12.83, seed: 23, units: 12, openWest: 9, membrane: 0x84878c });
  flushKit(b, k);
}
