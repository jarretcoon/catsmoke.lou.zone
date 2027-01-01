// Where Las Vegas Boulevard runs, for whoever asks how far from it something stands.
/** Las Vegas Boulevard's centre line, south to north, traced from the road data (x, z). */
export const BOULEVARD: [number, number][] = [
  [-7, 3700], [-13, 3400], [-18, 3100], [-18, 2800], [-20, 2350], [-23, 2050], [-25, 1600], [-24, 1450], [-26, 1150], [-27, 850], [-26, 550], [-23, 250], [-18, -50], [-15, -350], [5, -500], [45, -650], [104, -800],
  [186, -950], [264, -1100], [427, -1400], [587, -1700], [744, -2000], [903, -2300], [1062, -2600], [1219, -2900], [1379, -3200], [1460, -3350], [1519, -3449], [1571, -3578], [1665, -3706], [1792, -3961], [1880, -4140], [1990, -4370],
];

/** The nearest point of the Boulevard's centre line to (x, z), and how far it is. */
export function nearestBoulevard(x: number, z: number): { d: number; x: number; z: number } {
  let best = { d: Infinity, x: 0, z: 0 };
  for (let i = 0; i + 1 < BOULEVARD.length; i++) {
    const [ax, az] = BOULEVARD[i];
    const dx = BOULEVARD[i + 1][0] - ax;
    const dz = BOULEVARD[i + 1][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const px = ax + dx * t;
    const pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, x: px, z: pz };
  }
  return best;
}

/** A property's box as far as the Boulevard, in world metres: the road runs slantwise north of the Venetian, and the plain box of a place beside it lay under its neighbors across the street. */
export function thisSideOfTheStrip(s: { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number }, origin: { readonly x: number; readonly z: number }): [number, number][] {
  const middle = (z: number): number => {
    const i = Math.max(0, Math.min(BOULEVARD.length - 2, BOULEVARD.findIndex((p) => p[1] <= z) - 1));
    const [a, c] = [BOULEVARD[i], BOULEVARD[i + 1]];
    return a[0] + ((c[0] - a[0]) * (z - a[1])) / (c[1] - a[1]);
  };
  if (s.z1 > BOULEVARD[0][1] || s.z0 < BOULEVARD[BOULEVARD.length - 1][1]) return [[s.x0, s.z0], [s.x1, s.z0], [s.x1, s.z1], [s.x0, s.z1]];
  const east = origin.x > middle(origin.z);
  const zs = [s.z0, ...BOULEVARD.map((p) => p[1]).filter((z) => z > s.z0 && z < s.z1).sort((p, q) => p - q), s.z1];
  // (every two metres where the line may cross the box's side, so the cut is no more than a step off)
  const edge = zs.slice(1).flatMap((z1, i) => { const n = Math.ceil((z1 - zs[i]) / 2); return Array.from({ length: n }, (_, k): number => zs[i] + ((z1 - zs[i]) * k) / n); }).concat(s.z1);
  const cut = edge.map((z): [number, number] => [east ? Math.min(s.x1, Math.max(s.x0, middle(z))) : Math.max(s.x0, Math.min(s.x1, middle(z))), z]);
  const kept = cut.filter((p, i) => !i || i === cut.length - 1 || Math.abs((cut[i - 1][0] + cut[i + 1][0]) / 2 - p[0]) > 1e-6);
  return east ? [[s.x1, s.z1], [s.x1, s.z0], ...kept] : [[s.x0, s.z1], [s.x0, s.z0], ...kept];
}
