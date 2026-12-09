/**
 * Crumpling a car body: pure maths over vertex arrays, so it runs under `node scripts/unit.mjs` without three.js.
 * Car space: x = left, y = up, z = forward, in metres, origin on the ground under the middle of the car.
 */
export interface Hit {
  /** Where the other thing touched the body. */
  x: number;
  y: number;
  z: number;
  /** Unit push, in the ground plane, into the car. */
  dx: number;
  dz: number;
  /** 0..1: how hard. */
  s: number;
}

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const smoothstep = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** A smooth 0..1 wobble of the position, so a dent is lumpy and two meshes of one car (paint, chrome, glass) move the same way. */
const wobble = (x: number, y: number, z: number): number => 0.5 + 0.5 * Math.sin(x * 11.7 + y * 7.3 + z * 9.1) * Math.cos(x * 5.1 - z * 8.3 + y * 3.7);

/** The colour the baked body gives its glass (0x1a2330 in linear light), matched tightly so a dark blue or black paint is not taken for it. */
const isGlass = (r: number, g: number, b: number): boolean => Math.abs(r - 0.0103) < 0.0012 && Math.abs(g - 0.0168) < 0.0012 && Math.abs(b - 0.0296) < 0.0012;

export const dentRadius = (s: number): number => 0.85 + 0.9 * s;
export const dentDepth = (s: number): number => 0.12 + 0.5 * s;

/** The hit that a change of velocity (dvx, dvz m/s, world) puts on a car heading `heading` with half-length `hl` and half-width `hw`. The other thing was on the side the car was pushed away from. */
export function hitFromImpulse(dvx: number, dvz: number, heading: number, hl: number, hw: number, impact: number): Hit {
  const sn = Math.sin(heading);
  const cs = Math.cos(heading);
  let pz = dvx * sn + dvz * cs;
  let px = dvx * cs - dvz * sn;
  let len = Math.hypot(px, pz);
  if (len < 1e-3) {
    px = 0;
    pz = -1;
    len = 1;
  }
  px /= len;
  pz /= len;
  const t = Math.min(Math.abs(px) > 1e-6 ? hw / Math.abs(px) : Infinity, Math.abs(pz) > 1e-6 ? hl / Math.abs(pz) : Infinity);
  return { x: -px * t, y: 0.55, z: -pz * t, dx: px, dz: pz, s: clamp((impact - 5) / 20, 0.15, 1) };
}

/**
 * Pushes the vertices near the hit into the car and bulges the top of the dent up (a hood that rides up), then scuffs and chips the
 * paint and whitens glass in the crumple. `col` is the vertex colours (rgb, may be null), `moved` gets 1 for every vertex that moved.
 * Returns how many moved. The same position always moves the same way, so meshes that share a corner stay joined. `proud` (metres) holds a
 * surface out of the dent, so the lamps stay visible on the torn nose instead of sinking behind it.
 */
export function crumple(pos: Float32Array, col: Float32Array | null, hit: Hit, moved?: Uint8Array, proud = 0): number {
  const R = dentRadius(hit.s);
  const depth = dentDepth(hit.s);
  let n = 0;
  for (let i = 0; i < pos.length / 3; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    const ex = x - hit.x;
    const ey = (y - hit.y) * 0.8;
    const ez = z - hit.z;
    const d = Math.sqrt(ex * ex + ey * ey + ez * ez);
    if (d >= R) continue;
    const f = 1 - d / R;
    // low on the car (tyres, sills) hardly moves: the body above them crumples
    const w = f * f * smoothstep(0.12, 0.5, y);
    if (w < 1e-3) continue;
    const wob = wobble(x, y, z);
    const push = Math.max(0, depth * w * (0.6 + 0.4 * wob) - proud * w);
    pos[i * 3] = x + hit.dx * push + (wob - 0.5) * 0.14 * w * hit.s;
    pos[i * 3 + 1] = y + (y > 0.7 ? 0.45 * push : -0.08 * push) + (wob - 0.5) * 0.1 * w * hit.s;
    pos[i * 3 + 2] = z + hit.dz * push;
    if (moved) moved[i] = 1;
    n++;
    if (col) {
      const r = col[i * 3];
      const g = col[i * 3 + 1];
      const b = col[i * 3 + 2];
      if (isGlass(r, g, b)) {
        // glass: milky where it cracked
        const k = Math.min(1, w * hit.s * 2.4);
        col[i * 3] = r + (0.3 - r) * k;
        col[i * 3 + 1] = g + (0.34 - g) * k;
        col[i * 3 + 2] = b + (0.38 - b) * k;
      } else {
        // paint: scuffed dark, with a few flecks of bare metal in the worst of it
        const k = Math.min(1, w * (0.45 + 0.55 * wobble(z, x, y)) * 1.3);
        col[i * 3] = r + (0.05 - r) * k * 0.7;
        col[i * 3 + 1] = g + (0.045 - g) * k * 0.7;
        col[i * 3 + 2] = b + (0.04 - b) * k * 0.7;
        if (w > 0.5 && wob > 0.78) {
          col[i * 3] = 0.2;
          col[i * 3 + 1] = 0.2;
          col[i * 3 + 2] = 0.21;
        }
      }
    }
  }
  return n;
}
