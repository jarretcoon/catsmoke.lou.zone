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
