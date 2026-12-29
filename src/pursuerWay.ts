// How somebody on foot runs after Lou: straight at him, and along whatever stands in the way until it can go straight again. Numbers only.
export interface Way {
  /** The side it goes round things on (1 = left), and how long it sticks to that (s). */
  side: number;
  keep: number;
}
const TURNS = [0.6, 1.1, 1.6, 2.1];

/** The way to step from (x, z) for somebody who wants to go (dx, dz), a unit vector; `out` gets it. False: shut in on all sides. */
export function wayRound(w: Way, dt: number, x: number, y: number, z: number, dx: number, dz: number, solid: (x: number, y: number, z: number) => boolean, out: { x: number; z: number }): boolean {
  w.keep -= dt;
  const free = (ax: number, az: number): boolean => !solid(x + ax * 0.13, y, z + az * 0.13) && !solid(x + ax * 0.55, y, z + az * 0.55) && !solid(x + ax * 1.15, y, z + az * 1.15);
  if (free(dx, dz)) {
    if (w.keep <= 0) w.side = 0;
    out.x = dx;
    out.z = dz;
    return true;
  }
  const first = w.side || (Math.random() < 0.5 ? 1 : -1);
  for (const s of [first, -first])
    for (const a of TURNS) {
      const [sn, cs] = [Math.sin(a * s), Math.cos(a * s)];
      const [ax, az] = [dx * cs + dz * sn, dz * cs - dx * sn];
      if (!free(ax, az)) continue;
      if (w.side !== s) w.side = s;
      w.keep = 2.5;
      out.x = ax;
      out.z = az;
      return true;
    }
  return false;
}
