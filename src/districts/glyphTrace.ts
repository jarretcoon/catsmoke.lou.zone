// Letters as outlines: a picture of the words goes in, closed loops come out, so a sign's letters can be real solids (signLetters.ts) in any type the
// browser has. No three.js and no canvas here, so checks/unit/ledboards.test.mjs can feed it a small picture.

export type P2 = [number, number];
export interface Outline {
  outer: P2[];
  holes: P2[][];
}

const area = (p: readonly P2[]): number => {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return s / 2;
};

const inside = ([x, y]: P2, p: readonly P2[]): boolean => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
};

/** Douglas-Peucker on an open run. */
function thin(p: readonly P2[], eps: number): P2[] {
  if (p.length < 3) return [...p];
  const [ax, ay] = p[0];
  const [bx, by] = p[p.length - 1];
  const len = Math.hypot(bx - ax, by - ay) || 1;
  let far = 0;
  let at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs((bx - ax) * (p[i][1] - ay) - (by - ay) * (p[i][0] - ax)) / len;
    if (d > far) [far, at] = [d, i];
  }
  if (far <= eps) return [p[0], p[p.length - 1]];
  return [...thin(p.slice(0, at + 1), eps).slice(0, -1), ...thin(p.slice(at), eps)];
}

/** The loops of `alpha` (0 to 255, w by h) at half strength, thinned to `eps` texels: outer edges with the holes that lie in them. Y runs down. */
export function trace(alpha: ArrayLike<number>, w: number, h: number, eps = 0.45): Outline[] {
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : alpha[y * w + x]);
  // marching squares: each cell gives segments between points on its edges, inside kept on the same hand, so every point has one way on
  const next = new Map<number, number>();
  const where = new Map<number, P2>();
  const wide = w + 2;
  const cut = 127.5;
  /** Edge ids: 2 * cell for the edge going right from (x, y), + 1 for the one going down. */
  const right = (x: number, y: number): number => {
    const id = ((y + 1) * wide + x + 1) * 2;
    if (!where.has(id)) where.set(id, [x + (cut - at(x, y)) / (at(x + 1, y) - at(x, y)), y]);
    return id;
  };
  const down = (x: number, y: number): number => {
    const id = ((y + 1) * wide + x + 1) * 2 + 1;
    if (!where.has(id)) where.set(id, [x, y + (cut - at(x, y)) / (at(x, y + 1) - at(x, y))]);
    return id;
  };
  // which texels are ink, with an empty border: most of a picture of words is nothing, and is walked past quickly
  const ink = new Uint8Array(wide * (h + 2));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (alpha[y * w + x] > cut) ink[(y + 1) * wide + x + 1] = 1;
  for (let y = -1; y < h; y++) {
    for (let x = -1; x < w; x++) {
      const c = (y + 1) * wide + x + 1;
      const k = (ink[c] << 3) | (ink[c + 1] << 2) | (ink[c + wide + 1] << 1) | ink[c + wide];
      if (k === 0 || k === 15) continue;
      const T = () => right(x, y);
      const B = () => right(x, y + 1);
      const L = () => down(x, y);
      const R = () => down(x + 1, y);
      const go = (a: number, c: number) => next.set(a, c);
      switch (k) {
        case 1: go(L(), B()); break;
        case 2: go(B(), R()); break;
        case 3: go(L(), R()); break;
        case 4: go(R(), T()); break;
        case 5: go(L(), T()); go(R(), B()); break;
        case 6: go(B(), T()); break;
        case 7: go(L(), T()); break;
        case 8: go(T(), L()); break;
        case 9: go(T(), B()); break;
        case 10: go(T(), R()); go(B(), L()); break;
        case 11: go(T(), R()); break;
        case 12: go(R(), L()); break;
        case 13: go(R(), B()); break;
        case 14: go(B(), L()); break;
      }
    }
  }
  const loops: P2[][] = [];
  while (next.size) {
    const first = next.keys().next().value as number;
    const loop: P2[] = [];
    for (let id = first; next.has(id); ) {
      loop.push(where.get(id)!);
      const to = next.get(id)!;
      next.delete(id);
      id = to;
    }
    if (loop.length < 4) continue;
    // cut the ring at two far points, so that neither end is thinned away
    const half = Math.floor(loop.length / 2);
    const ring = [...thin(loop.slice(0, half + 1), eps).slice(0, -1), ...thin([...loop.slice(half), loop[0]], eps).slice(0, -1)];
    if (ring.length >= 3 && Math.abs(area(ring)) > 2) loops.push(ring);
  }
  // loops with the letter on the same hand as the largest one are outer edges
  loops.sort((a, c) => Math.abs(area(c)) - Math.abs(area(a)));
  const sign = loops.length ? Math.sign(area(loops[0])) : 1;
  const out: Outline[] = loops.filter((l) => Math.sign(area(l)) === sign).map((outer) => ({ outer, holes: [] }));
  for (const l of loops) {
    if (Math.sign(area(l)) === sign) continue;
    // the smallest outer loop round it
    const home = [...out].reverse().find((o) => inside(l[0], o.outer));
    home?.holes.push(l);
  }
  return out;
}
