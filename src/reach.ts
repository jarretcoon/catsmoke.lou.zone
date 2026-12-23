// What [G] takes when more than one thing is in reach: the nearest, or the one Lou faces when two are about equally near. Pure, for the tests; main.ts asks
// it for the key and for the prompt alike, so the prompt always names what the key does.

/** Something in reach: a point, or the body of a car or a bus (`hl`, `hw`: half its length and width) that points along `yaw`. */
export interface InReach {
  x: number;
  z: number;
  yaw?: number;
  hl?: number;
  hw?: number;
}

/** Nearer than this to each other, metres, the way he faces decides. */
const ABOUT = 0.8;
const spot = { d: 0.5, cos: 0.5 };

/** How far Lou stands from it (from the bodywork, not from its middle), and how much he faces that spot: 1 straight at it, -1 away. */
function measure(lou: { x: number; z: number; yaw: number }, o: InReach): typeof spot {
  const s = Math.sin(o.yaw ?? 0);
  const c = Math.cos(o.yaw ?? 0);
  const dx = lou.x - o.x;
  const dz = lou.z - o.z;
  const on = Math.max(-(o.hl ?? 0), Math.min(o.hl ?? 0, dx * s + dz * c));
  const side = Math.max(-(o.hw ?? 0), Math.min(o.hw ?? 0, dx * c - dz * s));
  const tx = o.x + s * on + c * side - lou.x;
  const tz = o.z + c * on - s * side - lou.z;
  spot.d = Math.hypot(tx, tz);
  spot.cos = spot.d < 0.01 ? 1 : (tx * Math.sin(lou.yaw) + tz * Math.cos(lou.yaw)) / spot.d;
  return spot;
}

/** Does Lou mean `b` rather than `a`? */
export function means(lou: { x: number; z: number; yaw: number }, a: InReach, b: InReach): boolean {
  const { d, cos } = measure(lou, a);
  const o = measure(lou, b);
  return Math.abs(d - o.d) < ABOUT ? o.cos > cos + 0.1 : o.d < d;
}
