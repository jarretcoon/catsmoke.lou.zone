// S2 festoon lighting, the choosing half (s2Strings.ts draws it). Photo notes look/references/S2/town-square-las-vegas/11: strings of small round bulbs are slung across the
// shopping streets on thin cables, with a dark bronze bell lamp hung from the middle of some. The iron lamp posts (s2Frontage.ts `lanternsOf`) stand on both sides of each street,
// so a string goes from the top of a post to the post that faces it across the street. Pure: lanterns in, spans out, no random stream.
import type { Lantern } from './s2Frontage.ts';

/** Where a string leaves a post: just under its spike finial (the post is 5.4 m: LANTERN_POLE_H). */
export const STRING_Y_M = 5.1;
/** How far the middle of a span hangs below its ends, m. */
export const STRING_SAG_M = 0.75;
/** A string spans 9 to 34 m across the street. */
export const STRING_MIN_M = 9;
export const STRING_MAX_M = 34;
/** How squarely a post's arm must point at the post it is paired with (cosine of the angle: 0.7 is about 45 degrees; the posts on the two sides of a street do not stand opposite each other). */
export const FACE_MIN = 0.7;
/** How far the bulbs are apart along a string, m. */
export const BULB_STEP_M = 0.9;

export interface StringSpan {
  /** District-local metres, both ends. */
  ax: number;
  az: number;
  bx: number;
  bz: number;
  /** A bell lamp hangs from the middle. */
  bell: boolean;
}

/** The arm of a lantern points `yaw` radians toward the street: world (cos, sin) in (x, z), the way s2Lanterns.ts turns the post. */
const facing = (l: Lantern): [number, number] => [Math.cos(l.yaw), Math.sin(l.yaw)];

/**
 * One string for each pair of facing posts: a post pairs with the post across the street when each one's arm points toward the other (within about 45 degrees) and they are 9 to 34 m apart;
 * the nearest pairs go first and a post is used once. Every second span has a bell lamp. Sorted by position so the same lanterns always give the same spans.
 */
export function stringSpans(lanterns: readonly Lantern[]): StringSpan[] {
  const cands: { i: number; j: number; d: number }[] = [];
  for (let i = 0; i < lanterns.length; i++) {
    const fi = facing(lanterns[i]);
    for (let j = i + 1; j < lanterns.length; j++) {
      const dx = lanterns[j].x - lanterns[i].x;
      const dz = lanterns[j].z - lanterns[i].z;
      const d = Math.hypot(dx, dz);
      if (d < STRING_MIN_M || d > STRING_MAX_M) continue;
      const ux = dx / d;
      const uz = dz / d;
      const fj = facing(lanterns[j]);
      if (ux * fi[0] + uz * fi[1] < FACE_MIN) continue;
      if (ux * fj[0] + uz * fj[1] > -FACE_MIN) continue;
      cands.push({ i, j, d });
    }
  }
  cands.sort((p, q) => p.d - q.d || p.i - q.i || p.j - q.j);
  const used = new Set<number>();
  const out: StringSpan[] = [];
  for (const c of cands) {
    if (used.has(c.i) || used.has(c.j)) continue;
    used.add(c.i);
    used.add(c.j);
    // the end with the smaller z (then x) is always A, so the order the lanterns come in does not change a span
    const [p, q] = lanterns[c.i].z < lanterns[c.j].z || (lanterns[c.i].z === lanterns[c.j].z && lanterns[c.i].x <= lanterns[c.j].x) ? [lanterns[c.i], lanterns[c.j]] : [lanterns[c.j], lanterns[c.i]];
    out.push({ ax: p.x, az: p.z, bx: q.x, bz: q.z, bell: false });
  }
  out.sort((p, q) => p.az - q.az || p.ax - q.ax || p.bz - q.bz || p.bx - q.bx);
  out.forEach((s, k) => {
    s.bell = k % 2 === 0;
  });
  return out;
}

/** The height of a string at a fraction t along it (a parabola: both ends at STRING_Y_M, the middle STRING_SAG_M lower). */
export const stringHeight = (t: number): number => STRING_Y_M - STRING_SAG_M * 4 * t * (1 - t);

/** Half the width of the cable ribbons (m). 6 cm wide: still a thin dark line close up, and about a pixel at 40 m so the string reads from the far end of a street (the photos show a dark line through the lights). */
export const CABLE_HALF_WIDTH_M = 0.03;
