// Palms down the Boulevard's planted median. Pure: the positions come from the generator's own median bands (pairs of vertices, left and right edge at
// each section), so a palm stands on the middle of the band it is in, never on a carriageway. Seeds come from the way's id, not from a stream.
import type { District } from '../world/roadGen.ts';
import { hash32 } from '../world/hash.ts';
import { roadGrid } from './stripClip.ts';

/** Metres, district-local: no palm stands inside it (a landmark builds its own). */
export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface Palm {
  x: number;
  z: number;
  h: number;
  seed: number;
  /** Unit direction of the band here (the way the next palm lies). */
  tx: number;
  tz: number;
}

/** The turf between two palms of one row: its centre, direction and length (metres, district-local). */
export interface Lawn {
  x: number;
  z: number;
  tx: number;
  tz: number;
  len: number;
  seed: number;
}

/** A low turf mound between each palm and the next in its row (the real median has curved lawn strips in the red crushed rock): only where the next palm is one spacing ahead along the band, so none runs off a band's end. */
export function medianLawns(palms: readonly Palm[], spacing = 16): Lawn[] {
  const out: Lawn[] = [];
  for (const p of palms) {
    const nx = p.x + p.tx * spacing;
    const nz = p.z + p.tz * spacing;
    if (!palms.some((q) => q !== p && Math.hypot(q.x - nx, q.z - nz) < 3)) continue;
    out.push({ x: p.x + p.tx * spacing * 0.5, z: p.z + p.tz * spacing * 0.5, tx: p.tx, tz: p.tz, len: spacing * 0.6, seed: p.seed });
  }
  return out;
}

/** A lawn that has room: half as wide as `half`, and swinging `swing` metres to either side (medianTurf.ts draws it). */
export interface Turf extends Lawn {
  half: number;
  swing: number;
}
/** As wide a swing as the median has room for, and no wedge of turf out over the asphalt. */
export const turfOf = (lawns: readonly Lawn[], free: (x: number, z: number, reach: number) => boolean): Turf[] =>
  lawns.flatMap((l) => {
    const half = 0.8 + (l.seed % 5) * 0.09;
    const swing = [0.55, 0.3, 0].find((s) => [-0.5, -0.25, 0, 0.25, 0.5].every((f) => free(l.x + l.tx * l.len * f, l.z + l.tz * l.len * f, half + s + 0.15)));
    return swing === undefined ? [] : [{ ...l, half, swing }];
  });

/** A median whose top is higher than this lies on a bridge or its ramp (the curb is 0.15 to 0.2 m high). */
const RAISED_M = 0.6;
/** Metres: a deck higher than this passes over the median; and how far from a palm's trunk its crown would touch one. */
const OVERHEAD_M = 2.5;
const CROWN_M = 2;

/** One palm every `spacing` metres of band, starting half a spacing in; bands narrower than `minWidth` are bare (a palm needs a metre of soil either side).
 *  `finished`: the same roads as they are drawn in the end, with their junctions open: where the median went, no palm stands. Nor does one stand on a median
 *  that is up on a bridge or its ramp: a palm grows from the ground, and came up through the deck of Tropicana and of West Flamingo (12-28). */
export function medianPalms(d: District, spacing = 16, minWidth = 3.5, keepOut: readonly Rect[] = [], free: (x: number, z: number) => boolean = () => true, finished?: District): Palm[] {
  const out: Palm[] = [];
  const bricks = finished ? roadGrid(finished, (m) => m === 'median') : () => true;
  // what passes over the street: another road's bridge, the railroad (its deck cut a palm's crown in two on West Twain, 12-28)
  const aloft = (p: District['parts'][number], i: number): boolean => p.positions[p.indices[i - (i % 3)] * 3 + 1] > OVERHEAD_M;
  const over = finished ? roadGrid({ ...finished, parts: finished.parts.filter((p) => !/^(pole|signal)/.test(p.material)).map((p) => ({ ...p, indices: p.indices.filter((_, i) => aloft(p, i)) })) }, () => true) : () => false;
  const open = (x: number, z: number): boolean => ![[0, 0], [CROWN_M, 0], [-CROWN_M, 0], [0, CROWN_M], [0, -CROWN_M]].some(([a, b]) => over(x + a, z + b));
  const bands = d.parts.filter((p) => p.material === 'median').sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const p of bands) {
    const v = p.positions;
    const n = Math.floor(v.length / 6); // sections: 2 vertices each
    let run = 0;
    let next = spacing / 2;
    let k = 0;
    for (let i = 0; i + 1 < n; i++) {
      const ax = (v[i * 6] + v[i * 6 + 3]) / 2;
      const az = (v[i * 6 + 2] + v[i * 6 + 5]) / 2;
      const bx = (v[(i + 1) * 6] + v[(i + 1) * 6 + 3]) / 2;
      const bz = (v[(i + 1) * 6 + 2] + v[(i + 1) * 6 + 5]) / 2;
      const len = Math.hypot(bx - ax, bz - az);
      while (len > 0 && run + len >= next) {
        const f = (next - run) / len;
        const w0 = Math.hypot(v[i * 6] - v[i * 6 + 3], v[i * 6 + 2] - v[i * 6 + 5]);
        const w1 = Math.hypot(v[(i + 1) * 6] - v[(i + 1) * 6 + 3], v[(i + 1) * 6 + 2] - v[(i + 1) * 6 + 5]);
        const mx = ax + (bx - ax) * f;
        const mz = az + (bz - az) * f;
        const width = w0 + (w1 - w0) * f;
        const high = (v[i * 6 + 1] + v[i * 6 + 4] + (v[(i + 1) * 6 + 1] + v[(i + 1) * 6 + 4] - v[i * 6 + 1] - v[i * 6 + 4]) * f) / 2 > RAISED_M;
        // the middle of the band; where another carriageway lies over that, to one side on what is left of the median, or no palm
        const off = width >= minWidth && !high ? [0, 1, -1, 2, -2].find((o) => Math.abs(o) <= width / 2 - 1 && bricks(mx - ((bz - az) / len) * o, mz + ((bx - ax) / len) * o) && free(mx - ((bz - az) / len) * o, mz + ((bx - ax) / len) * o) && open(mx - ((bz - az) / len) * o, mz + ((bx - ax) / len) * o)) : undefined;
        const px = mx - ((bz - az) / len) * (off ?? 0);
        const pz = mz + ((bx - ax) / len) * (off ?? 0);
        if (off !== undefined && !keepOut.some((r) => px >= r.x0 && px <= r.x1 && pz >= r.z0 && pz <= r.z1)) {
          const seed = hash32(`${p.id}#${k}`);
          out.push({ x: px, z: pz, h: 8 + ((seed >>> 8) % 400) / 100, seed: seed % 1000, tx: (bx - ax) / len, tz: (bz - az) / len });
        }
        k++;
        next += spacing;
      }
      run += len;
    }
  }
  return out;
}

/**
 * The district with the generator's poles and signal posts inside `rect` left out (a landmark that stands where the generator put a lamp, like the Welcome sign's
 * walk). `rect` is district-local; entities carry world metres, so `origin` (the district's) converts. The parts of a removed entity go with it, and so do their
 * colliders (the district only builds colliders for parts it still has).
 */
export function withoutPolesIn(d: District, rect: Rect, origin: { x: number; z: number }): District {
  const gone = new Set<string>();
  for (const e of d.entities) {
    const at = e.at as [number, number, number] | undefined;
    if (!at || (e.kind !== 'pole' && e.kind !== 'signal')) continue;
    const x = at[0] - origin.x;
    const z = at[2] - origin.z;
    if (x >= rect.x0 && x <= rect.x1 && z >= rect.z0 && z <= rect.z1) gone.add(e.id as string);
  }
  if (!gone.size) return d;
  return { ...d, entities: d.entities.filter((e) => !gone.has(e.id as string)), parts: d.parts.filter((p) => !(p.entity && gone.has(p.entity))) };
}

/** Whether a district-local point lies within `reach` of a railroad track on the ground (its ballast is 2.3 m either side of the middle). */
export function nearTracks(d: District, origin: { x: number; z: number }): (x: number, z: number, reach: number) => boolean {
  const lines = d.entities.filter((e) => e.kind === 'rail' && !e.deck).map((e) => e.centre as Array<[number, number, number]>);
  return (x, z, reach) =>
    lines.some((line) => line.some((q, i) => {
      if (!i) return false;
      const [ax, az, bx, bz] = [line[i - 1][0] - origin.x, line[i - 1][2] - origin.z, q[0] - origin.x, q[2] - origin.z];
      const [dx, dz] = [bx - ax, bz - az];
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - ax - dx * t, z - az - dz * t) < 2.5 + reach;
    }));
}

/** Parts a mapped tree must not stand on: the planted median (the road data plants its own palms there), the carriageways, shoulders and bridge decks. */
const surfaceOf = (material: string): boolean => material === 'median' || material.startsWith('road/') || material === 'shoulder' || material === 'deck';

/**
 * A test of whether a district-local point lies on one of those surfaces (point in triangle over the generator's own parts). Built once per district; a part whose box
 * misses the point is skipped, so a few hundred trees cost a few thousand triangle tests.
 */
export function onRoadSurface(d: District): (x: number, z: number) => boolean {
  const tris: { x0: number; x1: number; z0: number; z1: number; t: number[] }[] = [];
  for (const p of d.parts) {
    if (!surfaceOf(p.material)) continue;
    const v = p.positions;
    const ix = p.indices;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < v.length; i += 3) {
      x0 = Math.min(x0, v[i]); x1 = Math.max(x1, v[i]);
      z0 = Math.min(z0, v[i + 2]); z1 = Math.max(z1, v[i + 2]);
    }
    const t: number[] = [];
    for (let i = 0; i + 2 < ix.length; i += 3) for (let k = 0; k < 3; k++) t.push(v[ix[i + k] * 3], v[ix[i + k] * 3 + 2]);
    tris.push({ x0, x1, z0, z1, t });
  }
  return (x, z) => {
    for (const p of tris) {
      if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue;
      for (let i = 0; i < p.t.length; i += 6) {
        const ax = p.t[i], az = p.t[i + 1], bx = p.t[i + 2], bz = p.t[i + 3], cx = p.t[i + 4], cz = p.t[i + 5];
        const d1 = (x - bx) * (az - bz) - (ax - bx) * (z - bz);
        const d2 = (x - cx) * (bz - cz) - (bx - cx) * (z - cz);
        const d3 = (x - ax) * (cz - az) - (cx - ax) * (z - az);
        if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
      }
    }
    return false;
  };
}
