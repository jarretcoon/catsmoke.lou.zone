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
      const [a, b, c] = [ix[n] * 3, ix[n + 1] * 3, ix[n + 2] * 3];
      const t = [v[a], v[a + 2], v[b], v[b + 2], v[c], v[c + 2]];
      for (let i = Math.floor(Math.min(t[0], t[2], t[4]) / CELL); i <= Math.floor(Math.max(t[0], t[2], t[4]) / CELL); i++) {
        for (let j = Math.floor(Math.min(t[1], t[3], t[5]) / CELL); j <= Math.floor(Math.max(t[1], t[3], t[5]) / CELL); j++) {
          const list = cells.get(key(i, j));
          if (list) list.push(t);
          else cells.set(key(i, j), [t]);
        }
      }
    }
  }
  const on = (x: number, z: number): boolean => {
    const list = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return false;
    for (let n = 0; n < list.length; n++) {
      const t = list[n]; // [ax, az, bx, bz, cx, cz] (read by number: this is asked hundreds of thousands of times)
      const d1 = (x - t[2]) * (t[1] - t[3]) - (t[0] - t[2]) * (z - t[3]);
      const d2 = (x - t[4]) * (t[3] - t[5]) - (t[2] - t[4]) * (z - t[5]);
      const d3 = (x - t[0]) * (t[5] - t[1]) - (t[4] - t[0]) * (z - t[1]);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
    }
    return false;
  };
  return (x, z, reach = 0) => on(x, z) || (reach > 0 && AROUND.some(([cx, cz]) => on(x + cx * reach, z + cz * reach) || on(x + (cx * reach) / 2, z + (cz * reach) / 2)));
}
