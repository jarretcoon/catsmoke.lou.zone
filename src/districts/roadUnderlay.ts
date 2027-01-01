// Plain asphalt an inch or two under the streets of a tile. What is drawn of a street is cut to fit at every junction, every border between two tiles and every median that was opened, and where two
// pieces miss each other by a hand the desert floor showed: a light line across the middle of the crossing (Warm Springs Road, 01-01). With this under it a slit is asphalt. Only drawn: nothing asks it where
// the road is. Plain geometry (no three, no page).
import type { District } from '../world/roadGen.ts';

/** Under the lowest the asphalt itself lies (a shoulder, -0.014; what fills a cut median, -0.02), and over the desert floor (-0.08). */
const UNDER_Y = -0.05;
/** It goes this far on past the edge of the asphalt, under the curb: most slits are between two streets that run side by side. */
const PAST_M = 0.4;
/** No corner of it reaches further out than this times half the width. */
const LONGEST = 1.5;

/** `lines`: the pavement as thick lines (roadgen/build.ts, pavedLines), a road's pieces one after the other; (cx, cz) is the tile's middle. */
export function roadUnderlay(lines: readonly (readonly number[])[], cx: number, cz: number): District['parts'][number] {
  const pos: number[] = [], index: number[] = [];
  const dir = (l: readonly number[] | undefined): [number, number] | null => {
    if (!l) return null;
    const [dx, dz] = [l[2] - l[0], l[3] - l[1]], len = Math.hypot(dx, dz);
    return len > 1e-6 ? [dx / len, dz / len] : null;
  };
  const meets = (p: readonly number[] | undefined, q: readonly number[] | undefined): boolean => !!p && !!q && p[2] === q[0] && p[3] === q[1];
  lines.forEach((l, i) => {
    const d = dir(l), half = l[4] + PAST_M;
    if (!d || half <= 0) return;
    /** Half the width across the road at one of its ends, along the line it shares there with the piece beside it. */
    const across = (o: [number, number] | null): [number, number] => {
      const [nx, nz] = o ? [-d[1] - o[1], d[0] + o[0]] : [-d[1], d[0]], len = Math.hypot(nx, nz);
      if (len < 0.2) return [-d[1] * half, d[0] * half];
      const long = Math.min(LONGEST, 1 / Math.max(1e-6, (nx * -d[1] + nz * d[0]) / len));
      return [(nx / len) * half * long, (nz / len) * half * long];
    };
    const a = across(meets(lines[i - 1], l) ? dir(lines[i - 1]) : null), b = across(meets(l, lines[i + 1]) ? dir(lines[i + 1]) : null);
    const at = pos.length / 3, [ax, az, bx, bz] = [l[0] - cx, l[1] - cz, l[2] - cx, l[3] - cz];
    pos.push(ax + a[0], UNDER_Y, az + a[1], ax - a[0], UNDER_Y, az - a[1], bx + b[0], UNDER_Y, bz + b[1], bx - b[0], UNDER_Y, bz - b[1]);
    index.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
  });
  return { id: 'underlay', entity: 'underlay', material: 'shoulder', positions: new Float32Array(pos), uvs: new Float32Array((pos.length / 3) * 2), indices: Uint32Array.from(index) } as District['parts'][number];
}
