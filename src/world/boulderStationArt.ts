// What is painted at Boulder Station, inside and out: the locomotive, its coaches, the country they run through. Painted here, copied from nobody.
// At the end the way of the little train round the waiting room, for the room and its check.
import { HALL } from '../realMap/boulderStationFacts.ts';

type Ctx = CanvasRenderingContext2D;
const chance = (i: number, j: number): number => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };

/** A steam locomotive from the side, its middle at x, its rail at y. */
export function loco(g: Ctx, x: number, y: number, s: number, body: string, trim: string): void {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = body;
  g.fillRect(-70, -52, 92, 26); g.beginPath(); g.arc(22, -39, 13, -Math.PI / 2, Math.PI / 2); g.fill(); // the boiler
  g.fillRect(-104, -78, 36, 58); g.fillRect(-110, -84, 48, 7); // the cab
  g.beginPath(); g.moveTo(4, -52); g.lineTo(0, -82); g.lineTo(24, -82); g.lineTo(18, -52); g.fill(); // the chimney
  for (const u of [-46, -22]) { g.beginPath(); g.arc(u, -52, 9, Math.PI, 0); g.fill(); g.fillRect(u - 3, -68, 6, 10); }
  g.fillRect(-104, -26, 140, 8); g.beginPath(); g.moveTo(36, -26); g.lineTo(66, -1); g.lineTo(34, -1); g.fill(); // the cowcatcher
  g.fillStyle = trim; g.fillRect(-70, -40, 92, 3); g.fillRect(-98, -70, 22, 18); g.fillRect(30, -64, 12, 12); g.fillRect(-2, -84, 28, 4);
  g.strokeStyle = trim; g.lineWidth = 4;
  for (const [u, r] of [[-78, 18], [-38, 18], [4, 9], [26, 9]] as const) { g.fillStyle = body; g.beginPath(); g.arc(u, -r, r, 0, 7); g.fill(); g.beginPath(); g.arc(u, -r, r - 3, 0, 7); g.stroke(); for (let i = 0; i < 4; i++) { g.save(); g.translate(u, -r); g.rotate((i * Math.PI) / 4); g.fillStyle = trim; g.fillRect(-r + 3, -1, r * 2 - 6, 2); g.restore(); } }
  g.fillStyle = trim; g.fillRect(-80, -20, 46, 5);
  g.restore();
}

/** A coach behind it: its middle at x, its rail at y; people at some of the windows. */
export function coach(g: Ctx, x: number, y: number, s: number, body: string, trim: string, glass = '#ffe6a4', cat = -1): void {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = body; g.fillRect(-72, -66, 144, 46); g.fillStyle = trim; g.fillRect(-72, -36, 144, 3); g.fillRect(-72, -64, 144, 3);
  g.fillStyle = '#2a2024'; g.beginPath(); g.moveTo(-76, -66); g.quadraticCurveTo(-70, -80, -56, -80); g.lineTo(56, -80); g.quadraticCurveTo(70, -80, 76, -66); g.fill();
  for (let i = 0; i < 7; i++) { g.fillStyle = glass; g.fillRect(-64 + i * 18.6, -58, 13, 17); if (i === cat) { g.fillStyle = '#d8782c'; g.beginPath(); g.arc(-57.5 + i * 18.6, -46, 5, 0, 7); g.fill(); for (const e of [-5, 1]) { g.beginPath(); g.moveTo(-57.5 + i * 18.6 + e, -48); g.lineTo(-57.5 + i * 18.6 + e + 2, -54.5); g.lineTo(-57.5 + i * 18.6 + e + 4, -48); g.fill(); } } }
  g.fillStyle = '#1c181c'; g.fillRect(-78, -20, 156, 4); for (const u of [-54, -38, 38, 54]) { g.beginPath(); g.arc(u, -8, 8, 0, 7); g.fill(); g.strokeStyle = trim; g.lineWidth = 2; g.beginPath(); g.arc(u, -8, 5.5, 0, 7); g.stroke(); }
  g.restore();
}
/** A pine of colored glass: its foot at x, y. */
export function pine(g: Ctx, x: number, y: number, h: number, hues: readonly string[] = ['#1f5a3a', '#2a7048', '#184a34']): void {
  g.fillStyle = '#4a3020'; g.fillRect(x - h * 0.03, y - h * 0.14, h * 0.06, h * 0.14);
  for (let i = 0; i < 4; i++) { const [t, q] = [y - h * 0.1 - i * h * 0.21, h * (0.26 - i * 0.05)]; for (const s of [-1, 1]) { g.fillStyle = hues[(i + (s > 0 ? 1 : 0)) % hues.length]; g.beginPath(); g.moveTo(x, t - h * 0.3); g.lineTo(x + s * q, t); g.lineTo(x, t); g.fill(); } }
}
/** A range of hills from x0 to x1 with its feet at y; `snow`: the tops are white. */
export function range(g: Ctx, x0: number, x1: number, y: number, h: number, hues: readonly string[], seed: number, snow = ''): void {
  const n = Math.max(3, Math.round((x1 - x0) / (h * 1.1)));
  for (let i = 0; i <= n; i++) {
    const [x, t, q] = [x0 + ((i + chance(i, seed) * 0.5) * (x1 - x0)) / n, h * (0.6 + 0.4 * chance(i, seed + 7)), h * (0.8 + 0.4 * chance(i, seed + 3))];
    for (const s of [-1, 1]) { g.fillStyle = hues[(i + (s > 0 ? 1 : 0)) % hues.length]; g.beginPath(); g.moveTo(x, y - t); g.lineTo(x + s * q, y); g.lineTo(x, y); g.fill(); }
    if (snow) { g.fillStyle = snow; g.beginPath(); g.moveTo(x, y - t); g.lineTo(x + q * 0.32, y - t * 0.68); g.lineTo(x + q * 0.12, y - t * 0.74); g.lineTo(x, y - t * 0.6); g.lineTo(x - q * 0.14, y - t * 0.76); g.lineTo(x - q * 0.32, y - t * 0.68); g.fill(); }
  }
}
/** The sky of an evening over the desert: from violet over red to gold, with long clouds lit from below. */
export function evening(g: Ctx, w: number, h: number, seed = 1, horizon = 1): void {
  const s = g.createLinearGradient(0, 0, 0, h * horizon); for (const [t, c] of [[0, '#2a2452'], [0.3, '#5a3468'], [0.55, '#b0485a'], [0.78, '#e8824a'], [1, '#f8c878']] as const) s.addColorStop(t, c); g.fillStyle = s; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 34; i++) {
    const [x, y, q] = [chance(i, seed) * w * 1.1, h * horizon * (0.12 + chance(i, seed + 1) * 0.8), 30 + chance(i, seed + 2) * w * 0.16];
    for (const [d, c] of [[0, 'rgba(70,36,84,0.32)'], [h * 0.014, 'rgba(255,176,110,0.34)']] as const) { g.fillStyle = c; for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(x + (j - 2) * q * 0.4, y + d + Math.sin(j * 2.1 + i) * h * 0.008, q * 0.42, h * (0.012 + chance(i, j) * 0.016), 0, 0, 7); g.fill(); } }
  }
}

// ---- the little train on its shelf in the waiting room

/** Where its rails lie: straight along the four walls, round at the corners. */
export const LOOP = { x0: HALL.x0 + 0.95, x1: HALL.x1 - 0.95, z0: HALL.z0 + 0.95, z1: HALL.z1 - 0.95, r: 1.3, y: 4.42 } as const;
/** Where the little train is after `s` metres, and which way it looks. */
export function loopAt(s: number): [x: number, z: number, ry: number] {
  const { x0, x1, z0, z1, r } = LOOP;
  const [w, d, q] = [x1 - x0 - 2 * r, z1 - z0 - 2 * r, (Math.PI / 2) * r];
  let t = s % (2 * (w + d + 2 * q)); if (t < 0) t += 2 * (w + d + 2 * q);
  // round it: east along the north wall, south, west, north
  for (const [l, x, z, dx, dz] of [[w, x0 + r, z0, 1, 0], [d, x1, z0 + r, 0, 1], [w, x1 - r, z1, -1, 0], [d, x0, z1 - r, 0, -1]] as const) {
    if (t < l) return [x + dx * t, z + dz * t, Math.atan2(-dz, dx)];
    t -= l;
    if (t < q) { const a = t / r; const [cx, cz] = [x + dx * l - dz * r, z + dz * l + dx * r]; const [ux, uz] = [dz * Math.cos(a) + dx * Math.sin(a), -dx * Math.cos(a) + dz * Math.sin(a)]; return [cx + ux * r, cz + uz * r, Math.atan2(-dz, dx) - a]; }
    t -= q;
  }
  return [x0 + r, z0, 0];
}
