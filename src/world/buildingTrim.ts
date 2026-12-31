// What an everyday building has besides its walls and a flat roof: a coping round the parapet, a foot, a band between two floors, and by what it is:
// a strip mall's raised sign bays and awnings, a motel's outside walkway with its railing and doors' shade, an office's entrance slab, a warehouse's
// painted stripe. The map gives footprints only (buildingGen.ts), so without this a street of them is a row of beige boxes. All of it goes into the
// `gear` part (plain painted, a colour per vertex), which every district draws already: no extra draw call. A pure function of the building's id.
import { addFlat, lin, part, ringArea } from './buildingGen.ts';
import type { Look, Parts, Ring } from './buildingGen.ts';

type Rgb = [number, number, number];

/** Trim colours seen on the side streets round the Strip: rust, sage, brown, slate, cream, brick, teal, mustard. */
const ACCENTS = [0x8a4a30, 0x66745c, 0x6b5442, 0x4b5a66, 0xe9e0cd, 0x93392b, 0x2f6f73, 0xc0913a];

/** A straight piece laid along the wall from `a` to `b` (which faces out to its right, as addWalls has it), `out` metres proud of it: its face, top and underside. */
export function addRail(parts: Parts, a: readonly number[], b: readonly number[], y0: number, y1: number, out: number, col: Rgb, inner = 0, ends = false, under = ends): void {
  const p = part(parts, 'gear');
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  if (len < 0.05) return;
  const ux = dx / len, uz = dz / len, nx = uz, nz = -ux;
  const at = (along: number, off: number, y: number): [number, number, number] => [a[0] + ux * along + nx * off, y, a[1] + uz * along + nz * off];
  const quad = (c: [number, number, number][], n: Rgb): void => {
    const base = p.pos.length / 3;
    for (const q of c) {
      p.pos.push(...q);
      p.nrm.push(...n);
      p.uv.push(0, 0);
      p.col.push(...col);
    }
    p.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  };
  const s = ends ? 0 : -out, e = ends ? len : len + out; // a run closes its corners; a loose piece has ends of its own
  quad([at(s, out, y0), at(e, out, y0), at(e, out, y1), at(s, out, y1)], [nx, 0, nz]);
  if (y1 > 1.2 && out - inner > 0.1) quad([at(s, out, y1), at(e, out, y1), at(e, inner, y1), at(s, inner, y1)], [0, 1, 0]);
  if (under && y0 > 1.7) quad([at(s, inner, y0), at(e, inner, y0), at(e, out, y0), at(s, out, y0)], [0, -1, 0]);
  if (ends) {
    quad([at(s, inner, y0), at(s, out, y0), at(s, out, y1), at(s, inner, y1)], [-ux, 0, -uz]);
    quad([at(e, out, y0), at(e, inner, y0), at(e, inner, y1), at(e, out, y1)], [ux, 0, uz]);
  }
}

/** A sloped awning over the walk: its cloth and its valance. */
function awning(parts: Parts, a: readonly number[], b: readonly number[], y: number, out: number, col: Rgb): void {
  const p = part(parts, 'gear');
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), nx = dz / len, nz = -dx / len;
  const pt = (q: readonly number[], off: number, h: number): [number, number, number] => [q[0] + nx * off, h, q[1] + nz * off];
  const drop = 0.62, n: Rgb = [nx * 0.5, 0.86, nz * 0.5];
  for (const [c, m] of [
    [[pt(a, out, y - drop), pt(b, out, y - drop), pt(b, 0.02, y), pt(a, 0.02, y)], n],
    [[pt(a, out, y - drop - 0.24), pt(b, out, y - drop - 0.24), pt(b, out, y - drop), pt(a, out, y - drop)], [nx, 0, nz]],
  ] as [[number, number, number][], Rgb][]) {
    const base = p.pos.length / 3;
    for (const q of c) {
      p.pos.push(...q);
      p.nrm.push(...m);
      p.uv.push(0, 0);
      p.col.push(...col);
    }
    p.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
}

/** The ring moved `d` metres in (out if negative) along the corners' bisectors; it runs the way addWalls wants it. */
export function inset(o: Ring, d: number): Ring {
  return o.map((p, i): [number, number] => {
    const a = o[(i + o.length - 1) % o.length], b = o[(i + 1) % o.length];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2];
    const k = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] - ((n1[0] + n2[0]) / k) * d, p[1] - ((n1[1] + n2[1]) / k) * d];
  });
}

const crosses = (p: readonly number[], q: readonly number[], r: readonly number[], s: readonly number[]): boolean => {
  const side = (u: readonly number[], v: readonly number[], w: readonly number[]): number => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
  return side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0;
};
/** No wall of the ring crosses another. */
function simple(o: Ring): boolean {
  for (let i = 0; i < o.length; i++) for (let j = i + 2; j < o.length; j++) {
    if (i === 0 && j === o.length - 1) continue;
    if (crosses(o[i], o[i + 1], o[j], o[(j + 1) % o.length])) return false;
  }
  return true;
}
/** How far the ring can move in before one of its walls has shrunk to nothing. */
function room(o: Ring): number {
  const one = inset(o, 0.01);
  let best = Infinity;
  for (let i = 0; i < o.length; i++) {
    const j = (i + 1) % o.length, dx = o[j][0] - o[i][0], dz = o[j][1] - o[i][1], len = Math.hypot(dx, dz) || 1e-6;
    const lost = len - ((one[j][0] - one[i][0]) * dx + (one[j][1] - one[i][1]) * dz) / len;
    if (lost > 1e-6) best = Math.min(best, (len / lost) * 0.01);
  }
  return best;
}

/** When the first corner that points into the ring runs into a wall across from it, as the ring moves in: how far that is, the corner, and the wall (by its first corner). */
function parting(o: Ring): { d: number; corner: number; edge: number } {
  const one = inset(o, 1);
  const best = { d: Infinity, corner: 0, edge: 0 };
  for (let i = 0; i < o.length; i++) {
    const h = (i + o.length - 1) % o.length, k = (i + 1) % o.length;
    if ((o[i][0] - o[h][0]) * (o[k][1] - o[i][1]) - (o[i][1] - o[h][1]) * (o[k][0] - o[i][0]) >= 0) continue; // points out
    const v = [one[i][0] - o[i][0], one[i][1] - o[i][1]];
    for (let e = 0; e < o.length; e++) {
      const f = (e + 1) % o.length;
      if (e === i || f === i) continue;
      const len = Math.hypot(o[f][0] - o[e][0], o[f][1] - o[e][1]) || 1, u = [(o[f][0] - o[e][0]) / len, (o[f][1] - o[e][1]) / len], n = [u[1], -u[0]];
      const d = -((o[i][0] - o[e][0]) * n[0] + (o[i][1] - o[e][1]) * n[1]) / (v[0] * n[0] + v[1] * n[1] + 1);
      if (!(d > 1e-4) || d >= best.d) continue;
      // on the wall itself, not on its line beyond its ends
      const along = (q: readonly number[]): number => q[0] * u[0] + q[1] * u[1], at = along(o[i]) + along(v) * d;
      const [s, t] = [e, f].map((c) => along(o[c]) + (along(one[c]) - along(o[c])) * d);
      if (at > s - 1e-3 && at < t + 1e-3) Object.assign(best, { d, corner: i, edge: e });
    }
  }
  return best;
}
/** The ring without walls that have shrunk away and without wings that have closed (out along a line and back along it). */
function tidy(o: Ring): Ring {
  const r = [...o];
  for (let i = 0, still = 0; r.length > 2 && still < r.length; i = (i + 1) % r.length) {
    const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const back = l1 > 0.05 && l2 > 0.05 && ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (l1 * l2) < -0.98 && Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) / Math.max(l1, l2) < 0.12;
    if (l2 <= 0.05 || back) {
      r.splice(i, 1);
      i = (i + r.length - 2) % r.length;
      still = 0;
    } else still++;
  }
  return r.length > 2 ? r : [];
}

/** A house: a hipped tile roof with eaves (as steep all round, up to a short ridge), a garage door and a front door. */
export function addHouse(parts: Parts, o: Ring, H: number, look: Look, rnd: () => number): void {
  hipRoof(parts, o, H, look.roof);
  // the garage takes the first wall wide enough, the front door the next one
  const doors: [number, number, number, Rgb][] = [[4.7, 5.6, 2.25, lin(rnd() < 0.7 ? 0xe8e4da : 0xb9a78e)], [0.95, 2.4, 2.08, lin([0x5a3a28, 0x2f4a5c, 0x7a2a22, 0x3d4a38][Math.floor(rnd() * 4)])]];
  for (let i = 0; i < o.length && doors.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), [w, need, h, col] = doors[0];
    if (len < need) continue;
    const t = (0.5 * w + 0.35 + rnd() * Math.max(0, len - w - 0.7) * 0.4) / len, s = w / 2 / len;
    addRail(parts, [a[0] + (b[0] - a[0]) * (t - s), a[1] + (b[1] - a[1]) * (t - s)], [a[0] + (b[0] - a[0]) * (t + s), a[1] + (b[1] - a[1]) * (t + s)], 0, h, 0.06, col, 0, true);
    doors.shift();
  }
}

/** A tiled roof hipped on every side, whatever the outline: a house's, and a block of flats'. */
export function hipRoof(parts: Parts, o: Ring, H: number, color: number): void {
  const tile = lin(color), p = part(parts, 'tiles');
  const PITCH = 0.38, EAVE = 0.5, RISE = 2.6; // slope, overhang, and the highest a ridge stands over the walls
  const low = H - EAVE * PITCH + 0.04, SLANT = Math.hypot(1, PITCH) / PITCH; // the picture lies in metres: along the eave, and up the slope from it
  // up the slope, all walls at once: a wall that has shrunk to nothing drops out, a wing that has closed is a ridge, and where a corner between two wings runs
  // into the wall across from it the roof goes on as two
  const top = H + RISE;
  const rest: [Ring, number][] = [[tidy(inset(o, -EAVE)), low]];
  for (let step = 0; rest.length && step < 40; step++) {
    const [ring, y] = rest.pop()!;
    if (ring.length < 3 || ringArea(ring) < 0.02) continue; // closed: a ridge
    const split = parting(ring), d = Math.min(room(ring), split.d, (top - y) / PITCH), next = inset(ring, d);
    if (!(d > 1e-3) || !simple(ring)) {
      addFlat(p, ring, [], y, tile, (x, z) => [x, z]);
      continue;
    }
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length, a = ring[i], b = ring[j], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const n: Rgb = [((b[1] - a[1]) / len) * 0.355, 0.935, (-(b[0] - a[0]) / len) * 0.355], base = p.pos.length / 3;
      for (const [q, h] of [[a, y], [b, y], [next[j], y + d * PITCH], [next[i], y + d * PITCH]] as const) {
        p.pos.push(q[0], h, q[1]);
        p.nrm.push(...n);
        p.uv.push(((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / len, (h - low) * SLANT);
        p.col.push(...tile);
      }
      p.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
    const up = y + d * PITCH, N = next.length;
    if (up > top - 1e-3) addFlat(p, tidy(next), [], up, tile, (x, z) => [x, z]);
    else if (split.d > d + 1e-6) rest.push([tidy(next), up]);
    else {
      const from = (i: number, j: number): Ring => Array.from({ length: ((j - i + N) % N) + 1 }, (_, k) => next[(i + k) % N]);
      rest.push([tidy(from(split.edge + 1, split.corner)), up], [tidy(from(split.corner, split.edge)), up]);
    }
  }
}

/**
 * The trim of one outline (`o` runs the way addWalls wants it, so its walls face out). `H` is the roof, `top` the parapet's edge.
 * `busy` says where a wall already has a shop front of its own (streetFront.ts, up to 4.7 m): only the parts above that are added there.
 */
export function addTrim(parts: Parts, o: Ring, H: number, top: number, look: Look, rnd: () => number, busy: (x: number, z: number) => boolean): void {
  const accent = lin(ACCENTS[Math.floor(rnd() * ACCENTS.length)]);
  const wall = lin(look.wall);
  const shade = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
  const cap: Rgb = rnd() < 0.55 ? accent : shade(wall, 0.62);
  const kind = look.facade;
  const stripes = rnd() < 0.4;
  const towers = rnd();
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.6) continue;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const at = (t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const front = busy(mx, mz);
    addRail(parts, a, b, top - 0.34, top + 0.07, 0.16, cap, -0.3);
    if (len < 3.5) continue;
    if (kind === 'panel') {
      if (H > 5) addRail(parts, a, b, top - 1.5, top - 0.95, 0.05, accent);
      if (!front) addRail(parts, a, b, 0, 0.7, 0.06, shade(wall, 0.55));
      continue;
    }
    if (kind === 'garage') continue;
    if (kind !== 'shop' && !front) addRail(parts, a, b, 0, 0.55, 0.07, shade(wall, 0.5));
    if (kind === 'shop') {
      // steps in the parapet and awnings between them; a name brings its own board (nameSigns.ts)
      const n = Math.max(1, Math.round(len / 19));
      if (len > 9 && towers < 0.8) for (let k = 0; k < n; k++) {
        const half = Math.min(3.2, len * 0.22) / len, mid = (k + 0.5) / n;
        addRail(parts, at(mid - half), at(mid + half), top, top + 0.55, 0.12, shade(wall, 0.96), -0.35, true);
        addRail(parts, at(mid - half), at(mid + half), top + 0.45, top + 0.62, 0.2, cap, -0.4, true);
        if (!front && len / n > 11) for (const s of [-1, 1]) {
          const c = mid + (s * len) / n / 3.3 / len, w = Math.min(4.4, len / n / 4) / 2 / len;
          awning(parts, at(c - w), at(c + w), 3.3, 1.15, accent);
        }
      } else if (!front && len > 6) awning(parts, at(0.5 - Math.min(0.42, 4 / len)), at(0.5 + Math.min(0.42, 4 / len)), 3.3, 1.15, accent);
      continue;
    }
    if (kind === 'stucco' && (look.name === 'motel' || look.name === 'motel-closed') && H > 5 && len > 9 && !front) {
      // the outside walkway of a two-floor motel, its railing, and the eave over it
      const c0 = at(0.4 / len), c1 = at(1 - 0.4 / len);
      addRail(parts, c0, c1, 3.18, 3.4, 1.35, shade(wall, 0.8), 0, true);
      for (const y of [3.66, 4.04]) addRail(parts, c0, c1, y, y + 0.06, 1.33, shade(accent, 0.8), 1.29);
      addRail(parts, c0, c1, 4.44, 4.52, 1.36, accent, 1.27, true);
      addRail(parts, c0, c1, H - 0.12, H + 0.12, 1.5, cap, 0, true);
      const posts = Math.max(2, Math.round(len / 5));
      for (let k = 0; k <= posts; k++) {
        const t = Math.min(1 - 0.5 / len, Math.max(0.5 / len, k / posts));
        const w = 0.06 / len;
        addRail(parts, at(t - w), at(t + w), 3.4, H - 0.12, 1.33, shade(wall, 0.9), 1.21, true);
      }
      continue;
    }
    // offices, hotels, schools: a band at every other floor, and a slab over the way in on the longest walls
    for (let y = 3.4; y < H - 1.6; y += 6.8) if (!front || y > 5) addRail(parts, a, b, y - 0.14, y + 0.14, 0.08, stripes ? accent : shade(wall, 1.15));
    if (kind === 'glass' && len > 14 && !front) {
      const half = Math.min(3, len * 0.2) / len;
      addRail(parts, at(0.5 - half), at(0.5 + half), 2.95, 3.3, 1.9, accent, 0, true);
      addRail(parts, at(0.5 - half * 0.8), at(0.5 + half * 0.8), 3.3, top + 0.8, 0.3, shade(wall, 0.86), -0.3, true);
    }
  }
}
