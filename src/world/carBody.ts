/**
 * Oriented boxes for car-against-car contact. Every car, full or far, is a box `hl` long and `hw` wide (half
 * extents) at (x, z), turned by `yaw` (0 = nose toward +z, the same turn as `mesh.rotation.y`).
 */
export interface Obb {
  x: number;
  z: number;
  yaw: number;
  hl: number;
  hw: number;
}

/** The push that separates two overlapping boxes: `n` points from the second box to the first. */
export interface Hit {
  nx: number;
  nz: number;
  depth: number;
}

/** Half the body width of any car. */
export const CAR_HALF_WIDTH = 0.96;

/** Separating-axis test. On a hit, `out` is the shortest way to move `a` clear of `b`. */
export function obbHit(a: Obb, b: Obb, out: Hit): boolean {
  const asn = Math.sin(a.yaw);
  const acs = Math.cos(a.yaw);
  const bsn = Math.sin(b.yaw);
  const bcs = Math.cos(b.yaw);
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  let best = Infinity;
  let bnx = 0;
  let bnz = 0;
  const axis = (ax: number, az: number): boolean => {
    const ra = a.hl * Math.abs(ax * asn + az * acs) + a.hw * Math.abs(ax * acs - az * asn);
    const rb = b.hl * Math.abs(ax * bsn + az * bcs) + b.hw * Math.abs(ax * bcs - az * bsn);
    const d = dx * ax + dz * az;
    const pen = ra + rb - Math.abs(d);
    if (pen <= 0) return false;
    if (pen < best) {
      best = pen;
      const s = d >= 0 ? 1 : -1;
      bnx = ax * s;
      bnz = az * s;
    }
    return true;
  };
  if (!axis(asn, acs) || !axis(acs, -asn) || !axis(bsn, bcs) || !axis(bcs, -bsn)) return false;
  out.nx = bnx;
  out.nz = bnz;
  out.depth = best;
  return true;
}
