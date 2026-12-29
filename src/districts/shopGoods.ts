// What stands and hangs in a small shop's window, drawn on its picture (placeKit.ts, `Paint`): shirts on hangers, caps, mugs, bottles, boxes, bags, a clock of dice.
// `rack` lays rows of them over a shelf each.
export type Goods = 'shirt' | 'cap' | 'mug' | 'bottle' | 'box' | 'bag' | 'dice' | 'tub' | 'frame';
type G = CanvasRenderingContext2D;

const tone = (c: string, k: number): string => {
  const n = parseInt(c.slice(1), 16);
  const q = (s: number): number => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k)));
  return `rgb(${q(16)},${q(8)},${q(0)})`;
};
/** One thing in the box (x, y, w, h), standing on its lower edge. */
export function thing(g: G, kind: Goods, x: number, y: number, w: number, h: number, c: string, dim: number): void {
  const [a, b] = [tone(c, dim), tone(c, dim * 0.72)];
  const shape = (pts: readonly (readonly [number, number])[], f: string): void => { g.beginPath(); for (const [u, v] of pts) g.lineTo(x + u * w, y + v * h); g.closePath(); g.fillStyle = f; g.fill(); };
  const bar = (u: number, v: number, p: number, q: number, f: string): void => { g.fillStyle = f; g.fillRect(x + u * w, y + v * h, p * w, q * h); };
  const pale = tone('#f4f0e6', dim);
  if (kind === 'shirt') {
    shape([[0.3, 0.08], [0.42, 0.14], [0.58, 0.14], [0.7, 0.08], [1, 0.26], [0.88, 0.44], [0.77, 0.38], [0.78, 0.98], [0.22, 0.98], [0.23, 0.38], [0.12, 0.44], [0, 0.26]], a);
    shape([[0.77, 0.38], [0.78, 0.98], [0.68, 0.98], [0.7, 0.2]], b);
    bar(0.34, 0.36, 0.32, 0.12, pale); bar(0.38, 0.52, 0.24, 0.05, pale);
  } else if (kind === 'cap') {
    g.beginPath(); g.ellipse(x + w * 0.45, y + h * 0.72, w * 0.36, h * 0.42, 0, Math.PI, 0); g.closePath(); g.fillStyle = a; g.fill();
    shape([[0.45, 0.72], [0.98, 0.78], [0.94, 0.88], [0.09, 0.82], [0.09, 0.72]], b); bar(0.32, 0.46, 0.24, 0.15, pale);
  } else if (kind === 'mug') {
    bar(0.16, 0.36, 0.52, 0.62, a); bar(0.16, 0.36, 0.52, 0.08, pale); bar(0.56, 0.44, 0.12, 0.54, b);
    g.strokeStyle = a; g.lineWidth = Math.max(1.5, w * 0.09); g.beginPath(); g.ellipse(x + w * 0.72, y + h * 0.64, w * 0.14, h * 0.17, 0, -1.4, 1.4); g.stroke();
  } else if (kind === 'bottle') {
    for (const u of [0.04, 0.38, 0.7]) { bar(u, 0.34, 0.26, 0.64, u === 0.38 ? b : a); bar(u + 0.08, 0.08, 0.1, 0.28, u === 0.38 ? b : a); bar(u + 0.07, 0.04, 0.12, 0.06, pale); bar(u, 0.54, 0.26, 0.2, pale); }
  } else if (kind === 'box') {
    bar(0.06, 0.2, 0.86, 0.78, a); bar(0.06, 0.2, 0.86, 0.14, b); bar(0.2, 0.46, 0.56, 0.3, pale); bar(0.28, 0.54, 0.4, 0.07, a);
  } else if (kind === 'bag') {
    shape([[0.1, 0.36], [0.9, 0.36], [0.98, 0.98], [0.02, 0.98]], a); shape([[0.1, 0.36], [0.9, 0.36], [0.92, 0.52], [0.08, 0.52]], b);
    g.strokeStyle = b; g.lineWidth = Math.max(1.5, w * 0.07); g.beginPath(); g.ellipse(x + w / 2, y + h * 0.38, w * 0.2, h * 0.26, 0, Math.PI, 0); g.stroke();
  } else if (kind === 'dice') {
    g.beginPath(); g.ellipse(x + w / 2, y + h * 0.56, w * 0.42, h * 0.42, 0, 0, Math.PI * 2); g.fillStyle = a; g.fill();
    for (let i = 0; i < 6; i++) { const q = (i / 6) * Math.PI * 2; bar(0.5 + Math.cos(q) * 0.33 - 0.07, 0.56 + Math.sin(q) * 0.33 - 0.07, 0.14, 0.14, pale); }
    bar(0.48, 0.32, 0.05, 0.26, pale); bar(0.48, 0.54, 0.2, 0.05, pale);
  } else if (kind === 'tub') {
    shape([[0.04, 0.44], [0.96, 0.44], [0.86, 0.98], [0.14, 0.98]], pale); g.beginPath(); g.ellipse(x + w / 2, y + h * 0.44, w * 0.46, h * 0.24, 0, 0, Math.PI * 2); g.fillStyle = a; g.fill();
    g.beginPath(); g.ellipse(x + w * 0.4, y + h * 0.36, w * 0.2, h * 0.12, 0, 0, Math.PI * 2); g.fillStyle = tone(c, dim * 1.15); g.fill();
  } else {
    bar(0.04, 0.1, 0.92, 0.86, tone('#6a4a2a', dim)); bar(0.12, 0.19, 0.76, 0.68, a); shape([[0.12, 0.87], [0.4, 0.45], [0.6, 0.66], [0.72, 0.52], [0.88, 0.87]], b);
  }
}
/** Shelves of goods in the box (x0, y0, x1, y1): a row for every kind given, each on its board; `skip` a stretch of the width left free for a door. */
export function rack(g: G, kinds: readonly Goods[], colors: readonly string[], x0: number, y0: number, x1: number, y1: number, dark: boolean, skip?: readonly [number, number]): void {
  const row = (y1 - y0) / kinds.length;
  const dim = dark ? 1 : 0.6;
  kinds.forEach((kind, r) => {
    const w = row * (kind === 'shirt' ? 0.86 : kind === 'box' || kind === 'frame' ? 0.8 : 0.66);
    const n = Math.max(1, Math.floor((x1 - x0) / (w * 1.14)));
    const step = (x1 - x0) / n;
    const y = y0 + r * row;
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * step - w / 2;
      if (skip && x + w > skip[0] && x < skip[1]) continue;
      thing(g, kind, x, y + row * 0.05, w, row * 0.88, colors[(i * 3 + r * 5 + (i >> 2)) % colors.length], dim);
    }
    g.fillStyle = dark ? '#8a6a48' : '#4a3c2e';
    if (kind !== 'shirt') { if (skip) { g.fillRect(x0, y + row * 0.93, skip[0] - x0, row * 0.05); g.fillRect(skip[1], y + row * 0.93, x1 - skip[1], row * 0.05); } else g.fillRect(x0, y + row * 0.93, x1 - x0, row * 0.05); }
    else { g.fillRect(x0, y + row * 0.03, (skip ? skip[0] : x1) - x0, row * 0.025); if (skip) g.fillRect(skip[1], y + row * 0.03, x1 - skip[1], row * 0.025); }
  });
}
