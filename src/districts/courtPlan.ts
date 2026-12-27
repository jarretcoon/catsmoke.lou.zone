// Which outlines on the map are courts, and how each lies: plain numbers, so the tests and the ground's own painters read it too (courts.ts draws them).
import type { Area } from '../world/buildingGen.ts';

/** A court's lines, metres: how long and how wide. */
export const LINES = { tennis: [23.77, 10.97], pickleball: [13.41, 6.1], basketball: [28, 15] } as const;
export type CourtKind = keyof typeof LINES;

export interface Court {
  readonly kind: CourtKind | 'field';
  readonly sport: string;
  /** Its middle, and the way its long side runs. */
  readonly x: number;
  readonly z: number;
  readonly dx: number;
  readonly dz: number;
  readonly long: number;
  readonly wide: number;
  /** The drawn court against the real one's size: 1, or less for a short half-size one. */
  readonly scaleLong: number;
  readonly scaleWide: number;
}

/** Fields with lines on their grass. (The stadium's own field has its own builder, and an outline of many corners.) */
const FIELDS = new Set(['american_football', 'soccer']);

export const isCourt = (a: Area): boolean => a.k === 'pitch' && (a.tags.sport ?? '') in LINES && a.polys[0].o.length <= 8; // (two have their corners cut)

export function courtOf(a: Area): Court | null {
  if (a.k !== 'pitch') return null;
  const o = a.polys[0].o;
  const sport = a.tags.sport ?? '';
  const hard = isCourt(a);
  if (!hard && !(FIELDS.has(sport) && o.length <= 6)) return null;
  let [best, dx, dz] = [0, 1, 0];
  for (let i = 0; i < o.length; i++) {
    const [p, q] = [o[i], o[(i + 1) % o.length]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l > best) [best, dx, dz] = [l, (q[0] - p[0]) / l, (q[1] - p[1]) / l];
  }
  const [us, vs] = [o.map(([x, z]) => x * dx + z * dz), o.map(([x, z]) => -x * dz + z * dx)];
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const [u, v] = [(u0 + u1) / 2, (v0 + v1) / 2];
  const at = { x: u * dx - v * dz, z: u * dz + v * dx, dx, dz, long: u1 - u0, wide: v1 - v0, sport };
  if (!hard) return { kind: 'field', ...at, scaleLong: 1, scaleWide: 1 };
  const kind = sport as CourtKind;
  const [l, w] = LINES[kind];
  // an outline a good deal bigger than the lines is the whole surface, with the lines inside it
  const [sl, sw] = [Math.min(1, at.long / l), Math.min(1, at.wide / w)];
  return { kind, ...at, scaleLong: sl > 0.9 ? 1 : sl, scaleWide: sw > 0.9 ? 1 : sw };
}
