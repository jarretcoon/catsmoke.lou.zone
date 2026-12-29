// The ground round the valley's shops, works and blocks of flats where the map says nothing of it (scripts/metro-map.mjs): asphalt as far as a lot goes, that ends at the streets' walks, at
// the neighbours' walls and at whatever else lies there. Worked out on a grid two metres fine, a district's square at a time, and drawn round as polygons that end on the square's border.

/** The grid's step, metres, and how far past the square it looks for buildings whose ground reaches in. */
export const GRID_M = 2;
const PAST_M = 34;
/** Bare patches in the middle of a lot smaller than this (square metres) are paved too, and lots smaller than the other are left alone. */
const HOLE_M2 = 700;
const LEAST_M2 = 160;

/**
 * `box`: the square. `bare`: what stands without ground, [its outline, the corners of the lot it may have]. `closed`: outlines nothing is paved in. `shut(x, z)`: the same, asked place by place.
 * Returns polygons {o, h}, outer rings one way round (positive area as scripts/metro-map.mjs counts it), holes the other.
 */
export function aprons(box, bare, closed, shut = () => false) {
  if (!bare.length) return [];
  const [gx, gz] = [box.x0 - PAST_M, box.z0 - PAST_M];
  const [nx, nz] = [Math.round((box.x1 - box.x0 + PAST_M * 2) / GRID_M), Math.round((box.z1 - box.z0 + PAST_M * 2) / GRID_M)];
  const [CLOSED, HOUSE, PAVED] = [1, 2, 4];
  const cells = new Uint8Array(nx * nz);
  /** Every cell whose middle is in the ring. */
  const each = (ring, f) => {
    const zs = ring.map((p) => p[1]);
    for (let j = Math.max(0, Math.floor((Math.min(...zs) - gz) / GRID_M)); j <= Math.min(nz - 1, Math.floor((Math.max(...zs) - gz) / GRID_M)); j++) {
      const z = gz + (j + 0.5) * GRID_M;
      const cuts = [];
      for (let i = 0; i < ring.length; i++) {
        const [a, b] = [ring[i], ring[(i + 1) % ring.length]];
        if (a[1] > z !== b[1] > z) cuts.push(a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]));
      }
      cuts.sort((p, q) => p - q);
      for (let k = 0; k + 1 < cuts.length; k += 2) for (let i = Math.max(0, Math.ceil((cuts[k] - gx) / GRID_M - 0.5)); i <= Math.min(nx - 1, Math.floor((cuts[k + 1] - gx) / GRID_M - 0.5)); i++) f(j * nx + i);
    }
  };
  for (const ring of closed) each(ring, (c) => { cells[c] |= CLOSED; });
  for (const [ring] of bare) each(ring, (c) => { cells[c] |= HOUSE; });
  // each building's lot, but only what can be reached from its walls without crossing a street or a neighbour
  const mark = new Int32Array(nx * nz).fill(-1);
  bare.forEach(([ring, lot], n) => {
    each(lot, (c) => { if (!(cells[c] & CLOSED)) mark[c] = n; });
    const queue = [];
    const go = (c) => { if (mark[c] === n) { mark[c] = -2 - n; cells[c] |= PAVED; queue.push(c); } };
    each(ring, go);
    while (queue.length) {
      const c = queue.pop();
      const i = c % nx;
      if (i > 0) go(c - 1);
      if (i < nx - 1) go(c + 1);
      if (c >= nx) go(c - nx);
      if (c < nx * (nz - 1)) go(c + nx);
    }
  });
  if (shut) for (let c = 0; c < cells.length; c++) if (cells[c] & PAVED && shut(gx + ((c % nx) + 0.5) * GRID_M, gz + (Math.floor(c / nx) + 0.5) * GRID_M)) cells[c] = CLOSED;
  // holes in it that are nobody's
  const seen = new Uint8Array(nx * nz);
  for (let s = 0; s < cells.length; s++) {
    if (seen[s] || cells[s] & (PAVED | CLOSED)) continue;
    const part = [s];
    seen[s] = 1;
    let edge = false;
    for (let k = 0; k < part.length; k++) {
      const c = part[k];
      const [i, j] = [c % nx, Math.floor(c / nx)];
      if (!i || !j || i === nx - 1 || j === nz - 1) edge = true;
      for (const [d, ok] of [[-1, i > 0], [1, i < nx - 1], [-nx, j > 0], [nx, j < nz - 1]]) if (ok && !seen[c + d] && !(cells[c + d] & (PAVED | CLOSED))) { seen[c + d] = 1; part.push(c + d); }
    }
    if (!edge && part.length * GRID_M * GRID_M < HOLE_M2 && part.some((c) => cells[c - 1] & PAVED || cells[c + 1] & PAVED || cells[c - nx] & PAVED || cells[c + nx] & PAVED)) for (const c of part) cells[c] |= PAVED;
  }
  // round it: along the edges of the cells inside the square, paved on the left hand
  const [i0, j0] = [PAST_M / GRID_M, PAST_M / GRID_M];
  const [i1, j1] = [nx - i0, nz - j0];
  const on = (i, j) => i >= i0 && i < i1 && j >= j0 && j < j1 && (cells[j * nx + i] & PAVED) !== 0;
  const next = new Map();
  const step = (i, j, k, l) => { const a = `${i} ${j}`; const q = next.get(a); if (q) q.push([k, l]); else next.set(a, [[k, l]]); };
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    if (!on(i, j)) continue;
    if (!on(i, j - 1)) step(i, j, i + 1, j);
    if (!on(i + 1, j)) step(i + 1, j, i + 1, j + 1);
    if (!on(i, j + 1)) step(i + 1, j + 1, i, j + 1);
    if (!on(i - 1, j)) step(i, j + 1, i, j);
  }
  const rings = [];
  for (const [from] of next) {
    while (next.get(from)?.length) {
      const ring = [];
      let [i, j] = from.split(' ').map(Number);
      let way = null;
      for (;;) {
        const l = next.get(`${i} ${j}`);
        if (!l?.length) break;
        // where two corners touch: the sharpest turn that keeps to this piece
        let k = 0;
        if (way && l.length > 1) k = l.findIndex(([x, z]) => (x - i) * -way[1] + (z - j) * way[0] > 0);
        const [[x, z]] = l.splice(Math.max(0, k), 1);
        ring.push([i, j]);
        way = [x - i, z - j];
        [i, j] = [x, z];
        if (`${i} ${j}` === from) break;
      }
      if (ring.length > 3) rings.push(ring.map(([x, z]) => [gx + x * GRID_M, gz + z * GRID_M]));
    }
  }
  const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const onBorder = (p) => p[0] === box.x0 || p[0] === box.x1 || p[1] === box.z0 || p[1] === box.z1;
  const smooth = rings.map((r) => ({ r: straighten(r, onBorder), a: area(r) })).filter((q) => q.r.length > 2);
  const inside = (p, r) => { let v = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) v = !v; return v; };
  const outer = smooth.filter((q) => q.a >= LEAST_M2 && area(q.r) > 0).map((q) => ({ o: q.r, h: [], a: q.a }));
  for (const q of smooth) if (q.a < -60 && area(q.r) < 0) {
    const p = q.r[0];
    outer.filter((o) => inside([p[0] + 0.01, p[1] + 0.01], o.o)).sort((a, b) => a.a - b.a)[0]?.h.push(q.r);
  }
  return outer.map(({ o, h }) => ({ o, h }));
}

/** A ring of the grid's little steps with straight sides: what lies within `off` metres of a side is on it. Corners on the square's border stay where they are. */
export function straighten(steps, keep = () => false, off = 1.5) {
  // (halfway along each little step: a slanting side's steps lie within a metre of it there)
  const ring = steps.flatMap((p, i) => {
    const q = steps[(i + 1) % steps.length];
    return keep(p) ? (keep(q) ? [p] : [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]]) : [[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]];
  });
  const n = ring.length;
  const fixed = ring.map((p, i) => {
    if (!keep(p)) return false;
    const [a, b] = [ring[(i + n - 1) % n], ring[(i + 1) % n]];
    return !(keep(a) && keep(b) && ((a[0] === p[0] && b[0] === p[0]) || (a[1] === p[1] && b[1] === p[1])));
  });
  // the two corners farthest from each other to begin with, if the border gives none
  if (fixed.filter(Boolean).length < 2) {
    let [far, at] = [-1, 0];
    const first = fixed.findIndex(Boolean) < 0 ? 0 : fixed.findIndex(Boolean);
    ring.forEach((p, i) => { const d = Math.hypot(p[0] - ring[first][0], p[1] - ring[first][1]); if (d > far) [far, at] = [d, i]; });
    fixed[first] = fixed[at] = true;
  }
  const run = (a, b) => {
    const [p, q] = [ring[a % n], ring[b % n]];
    const [dx, dz] = [q[0] - p[0], q[1] - p[1]];
    const l2 = dx * dx + dz * dz || 1;
    let [far, k] = [off, -1];
    for (let i = a + 1; i < b; i++) {
      const c = ring[i % n];
      const t = Math.max(0, Math.min(1, ((c[0] - p[0]) * dx + (c[1] - p[1]) * dz) / l2));
      const d = Math.hypot(c[0] - p[0] - dx * t, c[1] - p[1] - dz * t);
      if (d > far) [far, k] = [d, i];
    }
    if (k < 0) return;
    fixed[k % n] = true;
    run(a, k);
    run(k, b);
  };
  const ends = fixed.flatMap((v, i) => (v ? [i] : []));
  ends.forEach((a, i) => run(a, i + 1 < ends.length ? ends[i + 1] : ends[0] + n));
  return ring.filter((_, i) => fixed[i]);
}
