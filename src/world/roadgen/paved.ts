// Where the pavement is: the generator's own carriageway polygons. A post or a palm that is clear of every lane's middle can still stand in a turn
// pocket, a junction mouth, a shoulder, or where two carriageways lie over each other, so what stands by a road asks here.
//
// Rules of this folder: pure, no global, imports from here only.

/** Asphalt a car can be on. Not 'deck': a bridge's whole slab, its walks included; its lanes are road and shoulder parts of their own. */
export const isPaved = (material: string): boolean => material === 'shoulder' || material === 'corner' || material.startsWith('road/');

export interface PavedPart {
  material: string;
  /** x, y, z per vertex. */
  positions: ArrayLike<number>;
  indices: ArrayLike<number>;
}

const CELL = 6;
const AROUND = Array.from({ length: 16 }, (_, k) => [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)] as const);

/** `near(x, z, reach)`: pavement comes within `reach` of (x, z), in the parts' own coordinates. */
export function pavedNear(parts: Iterable<PavedPart>): (x: number, z: number, reach?: number) => boolean {
  const cells = new Map<number, number[][]>();
  const key = (i: number, j: number) => i * 100_000 + j;
  for (const p of parts) {
    if (!isPaved(p.material)) continue;
    const v = p.positions;
    const ix = p.indices;
    for (let n = 0; n + 2 < ix.length; n += 3) {
      const t = [0, 1, 2].flatMap((c) => [v[ix[n + c] * 3], v[ix[n + c] * 3 + 2]]);
      for (let i = Math.floor(Math.min(t[0], t[2], t[4]) / CELL); i <= Math.floor(Math.max(t[0], t[2], t[4]) / CELL); i++) {
        for (let j = Math.floor(Math.min(t[1], t[3], t[5]) / CELL); j <= Math.floor(Math.max(t[1], t[3], t[5]) / CELL); j++) {
          const list = cells.get(key(i, j));
          if (list) list.push(t);
          else cells.set(key(i, j), [t]);
        }
      }
    }
  }
  const on = (x: number, z: number): boolean =>
    !!cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))?.some(([ax, az, bx, bz, cx, cz]) => {
      const d1 = (x - bx) * (az - bz) - (ax - bx) * (z - bz);
      const d2 = (x - cx) * (bz - cz) - (bx - cx) * (z - cz);
      const d3 = (x - ax) * (cz - az) - (cx - ax) * (z - az);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    });
  return (x, z, reach = 0) => on(x, z) || (reach > 0 && AROUND.some(([cx, cz]) => on(x + cx * reach, z + cz * reach) || on(x + (cx * reach) / 2, z + (cz * reach) / 2)));
}
