// A few letters and digits as strokes, for what is written on a car without a texture: the cabs' doors and roof signs (carShape.ts,
// nearCarDetail.ts). Each stroke is [x, y, x, y] in a letter 1 wide and 1 tall, its middle at 0.
export type Stroke = readonly [number, number, number, number];

const L = -0.5, R = 0.5, T = 0.5, B = -0.5;
const FONT: Record<string, readonly Stroke[]> = {
  A: [[L, B, 0, T], [0, T, R, B], [-0.27, -0.12, 0.27, -0.12]],
  B: [[L, B, L, T], [L, T, R, 0.26], [R, 0.26, L, 0], [L, 0, R, -0.26], [R, -0.26, L, B]],
  C: [[R, T, L, T], [L, T, L, B], [L, B, R, B]],
  E: [[R, T, L, T], [L, T, L, B], [L, B, R, B], [L, 0, 0.3, 0]],
  G: [[R, T, L, T], [L, T, L, B], [L, B, R, B], [R, B, R, 0], [R, 0, 0, 0]],
  I: [[0, T, 0, B]],
  L: [[L, T, L, B], [L, B, R, B]],
  O: [[L, T, R, T], [R, T, R, B], [R, B, L, B], [L, B, L, T]],
  U: [[L, T, L, B], [L, B, R, B], [R, B, R, T]],
  V: [[L, T, 0, B], [0, B, R, T]],
  S: [[R, T, L, T], [L, T, L, 0], [L, 0, R, 0], [R, 0, R, B], [R, B, L, B]],
  T: [[L, T, R, T], [0, T, 0, B]],
  X: [[L, T, R, B], [L, B, R, T]],
  '1': [[-0.2, 0.25, 0.1, T], [0.1, T, 0.1, B]],
  '2': [[L, T, R, T], [R, T, R, 0], [R, 0, L, B], [L, B, R, B]],
  '4': [[L, T, L, -0.1], [L, -0.1, R, -0.1], [0.2, T, 0.2, B]],
};

/**
 * Every stroke of `text`, centred on 0: `u` runs the way it is read, `v` up, in metres. Letters are `w` wide and `h` tall with
 * `gap` between them; a space takes a letter's room.
 */
export function strokes(text: string, w: number, h: number, gap = w * 0.35): Stroke[] {
  const step = w + gap, from = -((text.length - 1) * step) / 2;
  return [...text].flatMap((ch, i) => (FONT[ch] ?? []).map(([ax, ay, bx, by]): Stroke => [from + i * step + ax * w, ay * h, from + i * step + bx * w, by * h]));
}
