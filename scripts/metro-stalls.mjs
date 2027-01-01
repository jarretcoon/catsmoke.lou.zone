// Car parks for the valley's shopping centers and casinos where the map gives the land a use and leaves its stalls out (scripts/metro-map.mjs): the biggest blocks of stalls that
// fit between the walls, the drives and what else is mapped there, squared up with the building they belong to and with a drive left open between them.

/** The grid's step, metres; the smallest block (a row of cars and its aisle deep), the longest, and the drive between two. */
const CARS = { step: 2, least: [16, 24], longest: 104, drive: 6.5 };
/** The same for what a warehouse district keeps outdoors, a trailer and its turning circle deep. */
export const YARDS = { step: 4, least: [40, 48], longest: 120, drive: 16 };
/** And for a school's grounds: a ball field, a car park, courts and lawns, with a walk between. */
export const GROUNDS = { step: 2, least: [20, 34], longest: 112, drive: 5 };

/** What goes on a school's blocks, biggest first, if the map has none of it there: [kind, class, tags, outline]. `has`: what it does have. */
export function schoolGrounds(blocks, has) {
  const out = [];
  const of = (o) => { const [a, b, , d] = o; const [p, q] = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(d[0] - a[0], d[1] - a[1])]; const u = [(b[0] - a[0]) / p, (b[1] - a[1]) / p]; const v = [(d[0] - a[0]) / q, (d[1] - a[1]) / q]; return p >= q ? { long: p, wide: q, u, v } : { long: q, wide: p, u: v, v: u }; };
  const mid = (o) => [(o[0][0] + o[2][0]) / 2, (o[0][1] + o[2][1]) / 2];
  const box = ([x, z], { u, v }, long, wide) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [x + (u[0] * s * long + v[0] * t * wide) / 2, z + (u[1] * s * long + v[1] * t * wide) / 2]);
  let [field, lot, court, lawns] = [has.field, has.lot, has.court, 0];
  for (const o of blocks) {
    const f = of(o);
    const [x, z] = mid(o);
    if (!field && f.long >= 66 && f.wide >= 42) {
      field = true;
      out.push(['grass', 'school', {}, o], ['pitch', 'pitch', { leisure: 'pitch', sport: 'soccer' }, box([x, z], f, Math.min(100, f.long - 6), Math.min(62, f.wide - 6))]);
    } else if (!lot) {
      lot = true;
      out.push(['parking', 'surface', {}, o]);
    } else if (!court && f.long >= 33) {
      court = true;
      const n = Math.min(3, Math.floor((f.long + 2) / 20));
      if (f.wide >= 32) for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * 20; out.push(['pitch', 'pitch', { leisure: 'pitch', sport: 'basketball' }, box([x + f.u[0] * s, z + f.u[1] * s], { u: f.v, v: f.u }, 30, 17)]); }
      else out.push(['pitch', 'pitch', { leisure: 'pitch', sport: 'basketball' }, box([x, z], f, 30, 17)]);
    } else if (lawns++ < 4) out.push(['grass', 'school', {}, o]);
  }
  return out;
}

/**
 * `land`: the outline. `u`: the way its main wall runs, a unit [x, z]. `closed`: [ring, how far stalls keep from it]. `lines`: [points, half its width] of streets and drives.
 * `most` of them at most. `open`: whether a place is free at all, where that is known square by square (back-lots.mjs). Returns the blocks' corners.
 */
export function stallBlocks(land, u, closed, lines, most = 60, { step: STEP, least: LEAST, longest: MOST, drive: DRIVE } = CARS, open = null) {
  const [ux, uz] = u;
  const into = ([x, z]) => [x * ux + z * uz, z * ux - x * uz];
  const back = ([s, t]) => [s * ux - t * uz, s * uz + t * ux];
  const own = land.map(into);
  const [s0, t0] = [Math.min(...own.map((p) => p[0])), Math.min(...own.map((p) => p[1]))];
  const nx = Math.ceil((Math.max(...own.map((p) => p[0])) - s0) / STEP);
  const nz = Math.ceil((Math.max(...own.map((p) => p[1])) - t0) / STEP);
  if (nx * STEP < LEAST[0] || nz * STEP < LEAST[0]) return [];
  const free = new Uint8Array(nx * nz);
  const fill = (ring, v) => {
    const ts = ring.map((p) => p[1]);
    for (let j = Math.max(0, Math.floor((Math.min(...ts) - t0) / STEP)); j <= Math.min(nz - 1, Math.floor((Math.max(...ts) - t0) / STEP)); j++) {
      const t = t0 + (j + 0.5) * STEP;
      const cuts = [];
      for (let i = 0; i < ring.length; i++) { const [a, b] = [ring[i], ring[(i + 1) % ring.length]]; if (a[1] > t !== b[1] > t) cuts.push(a[0] + ((b[0] - a[0]) * (t - a[1])) / (b[1] - a[1])); }
      cuts.sort((p, q) => p - q);
      for (let k = 0; k + 1 < cuts.length; k += 2) for (let i = Math.max(0, Math.ceil((cuts[k] - s0) / STEP - 0.5)); i <= Math.min(nx - 1, Math.floor((cuts[k + 1] - s0) / STEP - 0.5)); i++) free[j * nx + i] = v;
    }
  };
  const shut = (pts, half) => {
    for (let k = 0; k + 1 < pts.length; k++) {
      const [[ax, az], [bx, bz]] = [pts[k], pts[k + 1]];
      const [dx, dz] = [bx - ax, bz - az];
      const l2 = dx * dx + dz * dz || 1;
      for (let j = Math.max(0, Math.floor((Math.min(az, bz) - half - t0) / STEP)); j <= Math.min(nz - 1, Math.floor((Math.max(az, bz) + half - t0) / STEP)); j++) for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - half - s0) / STEP)); i <= Math.min(nx - 1, Math.floor((Math.max(ax, bx) + half - s0) / STEP)); i++) {
        const [x, z] = [s0 + (i + 0.5) * STEP, t0 + (j + 0.5) * STEP];
        const w = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        if ((x - ax - dx * w) ** 2 + (z - az - dz * w) ** 2 < half * half) free[j * nx + i] = 0;
      }
    }
  };
  fill(own, 1);
  shut([...own, own[0]], 2.4);
  for (const [ring, keep] of closed) { const r = ring.map(into); fill(r, 0); shut([...r, r[0]], keep); }
  for (const [pts, half] of lines) shut(pts.map(into), half);
  if (open) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (free[j * nx + i] && !open(...back([s0 + (i + 0.5) * STEP, t0 + (j + 0.5) * STEP]))) free[j * nx + i] = 0;

  const blocks = [];
  const [lo, hi, cap] = [LEAST[0] / STEP, LEAST[1] / STEP, MOST / STEP];
  const up = new Int32Array(nx);
  while (blocks.length < most) {
    let best = null;
    up.fill(0);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) up[i] = free[j * nx + i] ? up[i] + 1 : 0;
      const stack = [];
      for (let i = 0; i <= nx; i++) {
        const h = i < nx ? up[i] : 0;
        let from = i;
        while (stack.length && stack[stack.length - 1][1] >= h) {
          const [at, tall] = stack.pop();
          from = at;
          const wide = i - at;
          if (Math.min(wide, tall) < lo || Math.max(wide, tall) < hi) continue;
          const score = Math.min(wide, cap) * Math.min(tall, cap);
          if (!best || score > best.score) best = { score, i: at, j: j - tall + 1, w: Math.min(wide, cap), h: Math.min(tall, cap) };
        }
        stack.push([from, h]);
      }
    }
    if (!best) break;
    const [a, b, c, d] = [s0 + best.i * STEP, s0 + (best.i + best.w) * STEP, t0 + best.j * STEP, t0 + (best.j + best.h) * STEP];
    blocks.push([[a, c], [b, c], [b, d], [a, d]].map(back));
    const past = Math.ceil(DRIVE / STEP);
    for (let j = Math.max(0, best.j - past); j < Math.min(nz, best.j + best.h + past); j++) for (let i = Math.max(0, best.i - past); i < Math.min(nx, best.i + best.w + past); i++) free[j * nx + i] = 0;
  }
  return blocks;
}
