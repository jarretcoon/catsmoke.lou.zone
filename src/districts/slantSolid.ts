import type { DistrictBuilder } from '../streaming/districtBuilder.ts';

/** The solid of a block that stands askew, as a run of small boxes along it: its middle in the district's own numbers, half its length along (ux, uz), half its thickness. */
export function slantSolid(b: DistrictBuilder, x: number, z: number, ux: number, uz: number, half: number, thick: number, y1: number, y0 = 0): void {
  const n = Math.max(1, Math.ceil((half * 2) / 0.7));
  const step = (half * 2) / n;
  for (let i = 0; i < n; i++) {
    const s = -half + step * (i + 0.5);
    const [cx, cz] = [x + ux * s, z + uz * s];
    const [hx, hz] = [Math.abs(ux) * step * 0.5 + Math.abs(uz) * thick, Math.abs(uz) * step * 0.5 + Math.abs(ux) * thick];
    b.collider(cx - hx, cx + hx, cz - hz, cz + hz, y0, y1, true);
  }
}
