// How a house stands on its lot, for the two scripts that put the mapped houses on the map: scripts/metro-map.mjs (the valley) and scripts/hand-homes.mjs (the blocks round the Strip and downtown).
/** The narrowest box round an outline: its middle, the way of its first side, how far it goes along that and across. */
export function tight(ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1) continue;
    const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    let [s0, s1, t0, t1] = [1e9, -1e9, 1e9, -1e9];
    for (const [x, z] of ring) { const s = x * ux + z * uz; const t = -x * uz + z * ux; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    const size = (s1 - s0) * (t1 - t0);
    if (!best || size < best.size) { const [s, t] = [(s0 + s1) / 2, (t0 + t1) / 2]; best = { size, x: s * ux - t * uz, z: s * uz + t * ux, u: [ux, uz], a: s1 - s0, b: t1 - t0 }; }
  }
  return best;
}
/** How far out of one side of a house the way is free: the least distance along `u` from (x, z) to what lies within `half` of that line, up to `far`. */
function outTo(x, z, u, half, far, things) {
  let free = far;
  let what = null;
  const [rx, rz] = [-u[1], u[0]];
  for (const t of things) {
    // its corners in the ray's own terms, clipped to the band
    let r = t.ring.map(([px, pz]) => [(px - x) * u[0] + (pz - z) * u[1], (px - x) * rx + (pz - z) * rz]);
    for (const [v, s] of [[-half, 1], [half, -1]]) {
      const out = [];
      for (let i = 0; i < r.length; i++) {
        const [a, b] = [r[i], r[(i + 1) % r.length]]; const [ia, ib] = [(a[1] - v) * s >= 0, (b[1] - v) * s >= 0];
        if (ia) out.push(a);
        if (ia !== ib) out.push([a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]), v]);
      }
      r = out;
      if (!r.length) break;
    }
    if (!r.length) continue;
    const near0 = Math.min(...r.map((p) => p[0]));
    const far0 = Math.max(...r.map((p) => p[0]));
    if (far0 < 0.4) continue; // behind him
    const d = Math.max(0, near0);
    if (d < free) { free = d; what = t; }
  }
  return { free, what };
}
/** What stands or runs near a place, by squares of 60 m: houses, buildings, and the streets as wide as they are with their walks. */
export function nearThings() {
  const around = new Map();
  const file = (t) => {
    const xs = t.ring.map((p) => p[0]); const zs = t.ring.map((p) => p[1]);
    for (let i = Math.floor(Math.min(...xs) / 60); i <= Math.floor(Math.max(...xs) / 60); i++) for (let j = Math.floor(Math.min(...zs) / 60); j <= Math.floor(Math.max(...zs) / 60); j++) { const k = `${i} ${j}`; const l = around.get(k); if (l) l.push(t); else around.set(k, [t]); }
  };
  const nearBy = (x, z) => { const out = new Set(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of around.get(`${Math.floor(x / 60) + i} ${Math.floor(z / 60) + j}`) ?? []) out.add(t); return [...out]; };
  return { file, nearBy };
}
/** A house turned to the street it fronts on (`by`: what lies nearest, or null), from its outline. */
export function homeOf(ring, by, storeys) {
  const t = tight(ring);
  const dirs = [[...t.u, t.b, t.a], [-t.u[0], -t.u[1], t.b, t.a], [-t.u[1], t.u[0], t.a, t.b], [t.u[1], -t.u[0], t.a, t.b]];
  const face = dirs.reduce((p, q) => { const s = (d) => (by ? d[0] * by.u[0] + d[1] * by.u[1] : -d[1]); return s(q) > s(p) ? q : p; });
  const deg = Math.round((Math.atan2(face[0], -face[1]) * 180) / Math.PI + 360) % 360;
  return { kind: 'home', x: t.x, z: t.z, u: [face[0], face[1]], wide: face[2], deep: face[3], deg, storeys, ring };
}
/** Ten whole numbers for a house and its lot, as src/metro/cells.ts reads them. The lot goes halfway to the next house, all the way to a street's walk, a step short of anything else. */
export function lotOf(h, nearBy) {
  const things = nearBy(h.x, h.z).filter((t) => t !== h);
  const look = (u, from, half, far, none) => {
    const { free, what } = outTo(h.x, h.z, u, half, from + far, things);
    if (!what) return none;
    const room = Math.max(0, free - from);
    return what.kind === 'street' ? room : what.kind === 'home' ? room / 2 : Math.max(0, room - 0.6);
  };
  const [fx, fz] = h.u; // out of its front door
  const front = look([fx, fz], h.deep / 2, Math.min(3, h.wide / 3), 30, 7);
  const back = look([-fx, -fz], h.deep / 2, h.wide / 2 - 0.5, 28, 9);
  const left = look([fz, -fx], h.wide / 2, h.deep / 2 - 0.5, 16, 3.5);
  const right = look([-fz, fx], h.wide / 2, h.deep / 2 - 0.5, 16, 3.5);
  const dm = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)) * 10);
  return [Math.round(h.x * 10), Math.round(h.z * 10), h.deg, Math.round(h.wide * 10), Math.round(h.deep * 10), h.storeys, dm(front, 0, 30), dm(back - 0.05, 0.4, 14), dm(left, 0.3, 9), dm(right, 0.3, 9)];
}
