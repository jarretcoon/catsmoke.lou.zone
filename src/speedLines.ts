/** The picture's size in pixels; it is stretched over the window. */
const W = 960;
const H = 540;
/** The middle the streaks run out from: a little under the middle of the window, where the car is. */
const CX = W * 0.5;
const CY = H * 0.52;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** How strong the white is at (x, y), 0 to 1: a thin ray every 11 degrees, clear round the car and full at the corners. */
export function streakAlpha(x: number, y: number): number {
  const turn = ((Math.atan2(x - CX, CY - y) * 180) / Math.PI + 360) % 360;
  const a = turn % 11;
  const ray = clamp01(Math.min((a - 5.4) / 0.3, (6.4 - a) / 0.3));
  if (ray === 0) return 0;
  const out = Math.hypot((x - CX) / (CX * Math.SQRT2), (y - CY) / (CY * Math.SQRT2));
  return 0.34 * ray * clamp01((out - 0.34) / 0.48);
}

/**
 * The speed streaks as a finished picture, painted once while the game loads.
 * As CSS (a repeating conic gradient under a radial mask) the browser had to prepare the drawing the first time they showed,
 * and the game stopped for 0.1 to 0.3 s just as the car got up to speed.
 */
export function speedLinesPicture(): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = W;
  el.height = H;
  const g = el.getContext('2d', { willReadFrequently: true });
  if (!g) return el;
  const d = g.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const v = streakAlpha(x + 0.5, y + 0.5);
      if (v > 0) d.data.set([255, 255, 255, Math.round(255 * v)], (y * W + x) * 4);
    }
  }
  g.putImageData(d, 0, 0);
  return el;
}
