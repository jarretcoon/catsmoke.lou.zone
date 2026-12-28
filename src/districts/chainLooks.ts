// How the chains along the side streets look (chains.district.ts builds them, chainNames.ts finds them): their walls, roofs and towers after the buildings
// such places have in Las Vegas, and their signs, drawn here. Every one sells what it sells: `catalog` is the menu [F] opens at its door.
import { disc, fill, type } from './placeKit.ts';
import type { Ctx, Paint } from './placeKit.ts';

export type Room = 'dining' | 'counter' | 'aisles' | 'coffee';
export interface ChainLook {
  readonly name: string;
  /** Top of the walls, metres, and their colour; brick walls are drawn in courses. */
  readonly h: number;
  readonly wall: number;
  readonly brick?: boolean;
  /** The band at the foot: colour, height. */
  readonly foot: readonly [number, number];
  /** The band at the top: colour, height; a second, thinner one under it. */
  readonly head: readonly [number, number];
  readonly line?: number;
  /** Stripes round the band at the top, from the top down. */
  readonly stripes?: readonly number[];
  /** A sloped roof all round, in place of a flat one behind the band. */
  readonly roof?: number;
  /** Over the windows: one colour, or two in stripes. */
  readonly awning?: readonly number[];
  /** What stands up over the door: width, top, colour. */
  readonly tower?: readonly [w: number, top: number, color: number];
  readonly room: Room;
  /** The seats or shelves one sees inside. */
  readonly inside: string;
  /** The board over the door (and, smaller, on the other walls), and the one on the post by the street: metres. */
  readonly board: readonly [w: number, h: number, Paint];
  readonly post: readonly [w: number, h: number, Paint];
  readonly catalog: string;
  readonly hint: string;
}

const COOPER = "900 100px 'Cooper Black', Georgia, serif";
const BLACK = "900 100px 'Arial Black', Arial, sans-serif";
const ARIAL = '900 100px Arial, sans-serif';
const IMPACT = "bold 100px Impact, 'Arial Narrow', sans-serif";
const HAND = "italic bold 100px 'Brush Script MT', 'Segoe Script', cursive";
const TREBUCHET = "900 100px 'Trebuchet MS', Arial, sans-serif";
const GEORGIA = 'bold 100px Georgia, serif';

// ---- small drawings

const poly = (g: Ctx, color: string, pts: readonly (readonly [number, number])[]): void => {
  g.fillStyle = color;
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.closePath();
  g.fill();
};
const oval = (g: Ctx, color: string, x: number, y: number, rx: number, ry: number, turn = 0): void => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
};
const arcs = (g: Ctx, cx: number, foot: number, w: number, h: number, thick: number, color: string): void => {
  g.strokeStyle = color;
  g.lineWidth = thick;
  g.lineCap = 'butt';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + s * w * 0.5, foot);
    g.bezierCurveTo(cx + s * w * 0.47, foot - h * 1.32, cx + s * w * 0.04, foot - h * 1.32, cx, foot - h * 0.16);
    g.stroke();
  }
};
const star = (g: Ctx, color: string, x: number, y: number, r: number, n = 5, inner = 0.5, turn = -Math.PI / 2): void =>
  poly(g, color, Array.from({ length: n * 2 }, (_, i) => [x + Math.cos(turn + (i * Math.PI) / n) * r * (i % 2 ? inner : 1), y + Math.sin(turn + (i * Math.PI) / n) * r * (i % 2 ? inner : 1)] as const));
const smile = (g: Ctx, color: string, x: number, y: number, r: number, thick: number, a = 0.5): void => {
  g.strokeStyle = color;
  g.lineWidth = thick;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(x, y, r, a, Math.PI - a);
  g.stroke();
};
/** A plain board with a name on it. */
const named = (text: string, bg: string, fg: string, font: string): Paint => (g, w, h) => {
  fill(g, bg, 0, 0, w, h);
  type(g, text, w / 2, h * 0.52, w * 0.88, h * 0.62, { font, color: fg });
};

// ---- the signs

const mcd = (sub: boolean): Paint => (g, w, h) => {
  fill(g, '#c0141c', 0, 0, w, h);
  arcs(g, w / 2, h * (sub ? 0.66 : 0.84), Math.min(w * 0.62, h * 0.8), h * (sub ? 0.5 : 0.66), h * 0.1, '#ffc72c');
  if (sub) type(g, 'McDonald’s', w / 2, h * 0.84, w * 0.8, h * 0.17, { font: ARIAL, color: '#ffffff' });
};
const dennys: Paint = (g, w, h) => {
  fill(g, '#a3141c', 0, 0, w, h);
  const [cx, cy, a, c] = [w / 2, h / 2, w * 0.46, h * 0.46];
  poly(g, '#ffd23a', [[cx - a, cy - c * 0.55], [cx, cy - c], [cx + a, cy - c * 0.55], [cx + a, cy + c * 0.55], [cx, cy + c], [cx - a, cy + c * 0.55]]);
  type(g, 'Denny’s', cx, cy, w * 0.76, h * 0.46, { font: COOPER, color: '#d01820' });
};
const ihop: Paint = (g, w, h) => {
  fill(g, '#1553a5', 0, 0, w, h);
  type(g, 'IHOP', w / 2, h * 0.44, w * 0.78, h * 0.56, { font: BLACK, color: '#ffffff' });
  smile(g, '#e23a2e', w / 2, h * 0.36, h * 0.46, h * 0.08, 0.7);
};
const carls: Paint = (g, w, h) => {
  fill(g, '#c8141e', 0, 0, w, h);
  star(g, '#ffd12a', h * 0.55, h * 0.52, h * 0.44);
  for (const s of [-1, 1]) oval(g, '#1c1410', h * 0.55 + s * h * 0.07, h * 0.47, h * 0.02, h * 0.05);
  smile(g, '#1c1410', h * 0.55, h * 0.52, h * 0.12, h * 0.025);
  type(g, 'Carl’s Jr.', h + (w - h) * 0.48, h * 0.53, (w - h) * 0.86, h * 0.5, { font: HAND, color: '#ffffff' });
};
const wendys: Paint = (g, w, h) => {
  fill(g, '#f6f3ee', 0, 0, w, h);
  type(g, 'Wendy’s', w / 2, h * 0.53, w * 0.86, h * 0.66, { font: HAND, color: '#d31426' });
};
const jack: Paint = (g, w, h) => {
  fill(g, '#e01a22', 0, 0, w, h);
  g.strokeStyle = '#ffffff';
  g.lineWidth = h * 0.05;
  g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
  type(g, 'Jack', w / 2, h * 0.38, w * 0.66, h * 0.44, { font: HAND, color: '#ffffff' });
  type(g, 'IN THE BOX', w / 2, h * 0.75, w * 0.7, h * 0.18, { font: ARIAL, color: '#ffffff' });
};
const bell = (g: Ctx, x: number, y: number, r: number, color: string): void => {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x - r, y + r * 0.62);
  g.bezierCurveTo(x - r * 0.5, y + r * 0.2, x - r * 0.75, y - r, x, y - r);
  g.bezierCurveTo(x + r * 0.75, y - r, x + r * 0.5, y + r * 0.2, x + r, y + r * 0.62);
  g.closePath();
  g.fill();
  disc(g, color, x, y + r * 0.78, r * 0.22);
};
const tacobell: Paint = (g, w, h) => {
  fill(g, '#5a2690', 0, 0, w, h);
  const wide = w > h * 1.6;
  bell(g, wide ? h * 0.55 : w / 2, h * (wide ? 0.5 : 0.36), h * (wide ? 0.34 : 0.24), '#e88be0');
  type(g, 'TACO BELL', wide ? h + (w - h) * 0.46 : w / 2, h * (wide ? 0.53 : 0.8), wide ? (w - h) * 0.86 : w * 0.84, h * (wide ? 0.36 : 0.2), { font: BLACK, color: '#ffffff' });
};
const deltaco: Paint = (g, w, h) => {
  fill(g, '#1f7a3c', 0, 0, w, h);
  oval(g, '#ffc62a', w / 2, h * 0.5, h * 0.42, h * 0.42);
  star(g, '#ffc62a', w / 2, h * 0.5, h * 0.52, 14, 0.8);
  fill(g, '#d3202a', w * 0.05, h * 0.3, w * 0.9, h * 0.42);
  type(g, 'DEL TACO', w / 2, h * 0.52, w * 0.82, h * 0.34, { font: BLACK, color: '#ffffff' });
};
const chickfila: Paint = (g, w, h) => {
  fill(g, '#f7f4ef', 0, 0, w, h);
  type(g, 'Chick-fil-A', w / 2, h * 0.53, w * 0.9, h * 0.7, { font: HAND, color: '#dd0a2f' });
};
const chipotle: Paint = (g, w, h) => {
  fill(g, '#3a2018', 0, 0, w, h);
  const wide = w > h * 1.6;
  const [x, y, r] = wide ? [h * 0.55, h * 0.5, h * 0.36] : [w / 2, h * 0.4, h * 0.27];
  disc(g, '#a81612', x, y, r);
  oval(g, '#f4ede2', x, y, r * 0.24, r * 0.66, 0.5);
  oval(g, '#a81612', x + r * 0.08, y, r * 0.1, r * 0.44, 0.5);
  type(g, 'CHIPOTLE', wide ? h + (w - h) * 0.46 : w / 2, h * (wide ? 0.53 : 0.84), wide ? (w - h) * 0.86 : w * 0.8, h * (wide ? 0.32 : 0.16), { font: BLACK, color: '#f4ede2' });
};
const panda: Paint = (g, w, h) => {
  fill(g, '#c8161e', 0, 0, w, h);
  const wide = w > h * 1.6;
  const [x, y, r] = wide ? [h * 0.55, h * 0.5, h * 0.38] : [w / 2, h * 0.38, h * 0.28];
  disc(g, '#ffffff', x, y, r);
  for (const s of [-1, 1]) { disc(g, '#17120f', x + s * r * 0.55, y - r * 0.5, r * 0.24); oval(g, '#17120f', x + s * r * 0.3, y - r * 0.02, r * 0.16, r * 0.22, s * 0.5); disc(g, '#ffffff', x + s * r * 0.28, y - r * 0.05, r * 0.06); }
  oval(g, '#ffffff', x, y + r * 0.18, r * 0.6, r * 0.5);
  for (const s of [-1, 1]) oval(g, '#17120f', x + s * r * 0.3, y - r * 0.02, r * 0.16, r * 0.22, s * 0.5);
  oval(g, '#17120f', x, y + r * 0.22, r * 0.11, r * 0.07);
  type(g, 'PANDA', wide ? h + (w - h) * 0.46 : w / 2, h * (wide ? 0.38 : 0.76), wide ? (w - h) * 0.8 : w * 0.7, h * (wide ? 0.38 : 0.15), { font: BLACK, color: '#ffffff' });
  type(g, 'EXPRESS', wide ? h + (w - h) * 0.46 : w / 2, h * (wide ? 0.74 : 0.9), wide ? (w - h) * 0.7 : w * 0.6, h * (wide ? 0.2 : 0.1), { font: ARIAL, color: '#ffffff' });
};
const starbucks: Paint = (g, w, h) => {
  const wide = w > h * 1.6;
  fill(g, wide ? '#2b211c' : '#e9e4da', 0, 0, w, h);
  const [x, y, r] = wide ? [h * 0.56, h * 0.5, h * 0.42] : [w / 2, h * 0.5, Math.min(w, h) * 0.45];
  disc(g, '#00704a', x, y, r);
  disc(g, '#ffffff', x, y, r * 0.9);
  disc(g, '#00704a', x, y, r * 0.84);
  // a cat with a crown and two tails, in white
  poly(g, '#ffffff', [[x - r * 0.3, y - r * 0.42], [x - r * 0.22, y - r * 0.7], [x - r * 0.08, y - r * 0.5], [x, y - r * 0.74], [x + r * 0.08, y - r * 0.5], [x + r * 0.22, y - r * 0.7], [x + r * 0.3, y - r * 0.42]]);
  oval(g, '#ffffff', x, y - r * 0.12, r * 0.3, r * 0.32);
  for (const s of [-1, 1]) { disc(g, '#00704a', x + s * r * 0.12, y - r * 0.15, r * 0.045); g.strokeStyle = '#ffffff'; g.lineWidth = r * 0.1; g.beginPath(); g.moveTo(x + s * r * 0.12, y + r * 0.62); g.bezierCurveTo(x + s * r * 0.3, y + r * 0.2, x + s * r * 0.62, y + r * 0.4, x + s * r * 0.56, y - r * 0.3); g.stroke(); }
  oval(g, '#ffffff', x, y + r * 0.42, r * 0.26, r * 0.3);
  if (wide) type(g, 'STARBUCKS', h + (w - h) * 0.47, h * 0.53, (w - h) * 0.84, h * 0.34, { font: ARIAL, color: '#ffffff' });
};
const subway: Paint = (g, w, h) => {
  fill(g, '#0a7a3c', 0, 0, w, h);
  type(g, 'SUB', w * 0.29, h * 0.53, w * 0.38, h * 0.58, { font: BLACK, color: '#ffffff' });
  type(g, 'WAY', w * 0.71, h * 0.53, w * 0.4, h * 0.58, { font: BLACK, color: '#ffc60a' });
  poly(g, '#ffffff', [[w * 0.03, h * 0.5], [w * 0.09, h * 0.3], [w * 0.09, h * 0.7]]);
  poly(g, '#ffc60a', [[w * 0.97, h * 0.5], [w * 0.92, h * 0.3], [w * 0.92, h * 0.7]]);
};
const dunkin: Paint = (g, w, h) => {
  fill(g, '#f6f2ec', 0, 0, w, h);
  type(g, 'DUNKIN’', w / 2, h * 0.52, w * 0.86, h * 0.6, { font: "900 100px 'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif", color: '#ff671f' });
  fill(g, '#e6007e', 0, h * 0.9, w, h * 0.1);
};
const dutch: Paint = (g, w, h) => {
  fill(g, '#12488c', 0, 0, w, h);
  type(g, 'DUTCH BROS', w / 2, h * 0.42, w * 0.86, h * 0.42, { font: IMPACT, color: '#ffffff' });
  type(g, 'COFFEE', w / 2, h * 0.79, w * 0.44, h * 0.2, { font: ARIAL, color: '#e8b23a' });
};
const dq: Paint = (g, w, h) => {
  fill(g, '#f4f4f2', 0, 0, w, h);
  oval(g, '#e0142c', w / 2, h * 0.5, Math.min(w * 0.42, h * 0.72), h * 0.36, -0.12);
  type(g, 'DQ', w / 2, h * 0.52, w * 0.5, h * 0.46, { font: "italic 900 100px 'Arial Black', Arial, sans-serif", color: '#ffffff' });
  g.strokeStyle = '#f08a1a'; g.lineWidth = h * 0.05; g.beginPath(); g.arc(w / 2, h * 1.5, h * 0.66 * 1.05, -2, -1.1); g.stroke();
  g.strokeStyle = '#1a62b0'; g.beginPath(); g.arc(w / 2, h * -0.42, h * 0.62, 1.1, 2); g.stroke();
};
const outback: Paint = (g, w, h) => {
  fill(g, '#2a1a12', 0, 0, w, h);
  poly(g, '#c8301e', [[0, h * 0.42], [w * 0.16, h * 0.16], [w * 0.36, h * 0.12], [w * 0.52, h * 0.22], [w * 0.7, h * 0.08], [w * 0.86, h * 0.2], [w, h * 0.42]]);
  type(g, 'OUTBACK', w / 2, h * 0.58, w * 0.86, h * 0.34, { font: IMPACT, color: '#f6ead2' });
  type(g, 'STEAKHOUSE', w / 2, h * 0.86, w * 0.66, h * 0.16, { font: ARIAL, color: '#f6ead2' });
};
const panera: Paint = (g, w, h) => {
  fill(g, '#4c5a2c', 0, 0, w, h);
  type(g, 'Panera', w / 2, h * 0.4, w * 0.7, h * 0.44, { font: GEORGIA, color: '#fff6e0' });
  type(g, 'BREAD', w / 2, h * 0.78, w * 0.42, h * 0.2, { font: GEORGIA, color: '#f2cf7a' });
};
const dominos: Paint = (g, w, h) => {
  fill(g, '#0b648f', 0, 0, w, h);
  g.save();
  g.translate(h * 0.52, h * 0.5);
  g.rotate(Math.PI / 4);
  const q = h * 0.24;
  fill(g, '#e31837', -q, -q * 1.9, q * 2, q * 1.8);
  fill(g, '#ffffff', -q, 0, q * 2, q * 1.8);
  disc(g, '#ffffff', 0, -q, q * 0.32);
  for (const [x, y] of [[-0.45, 0.55], [0.45, 1.25]]) disc(g, '#0b648f', x * q, y * q, q * 0.32);
  g.restore();
  type(g, 'Domino’s', h + (w - h) * 0.46, h * 0.53, (w - h) * 0.84, h * 0.46, { font: ARIAL, color: '#ffffff' });
};
const mikes: Paint = (g, w, h) => {
  fill(g, '#f6f4ee', 0, 0, w, h);
  fill(g, '#1c3f8c', 0, h * 0.7, w, h * 0.3);
  type(g, 'Jersey Mike’s', w / 2, h * 0.37, w * 0.88, h * 0.52, { font: "italic 900 100px 'Arial Black', Arial, sans-serif", color: '#d8202c' });
  type(g, 'SUBS', w / 2, h * 0.86, w * 0.34, h * 0.2, { font: BLACK, color: '#ffffff' });
};
const robertos: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#cfc9bd' : '#f1ece2', 0, 0, w, h);
  // the man under the sombrero
  const [x, y, r] = [h * 0.56, h * 0.42, h * 0.36];
  poly(g, '#17120f', [[x - r * 0.42, y - r * 0.02], [x - r * 0.3, y - r * 0.94], [x, y - r * 1.02], [x + r * 0.3, y - r * 0.94], [x + r * 0.42, y - r * 0.02]]);
  poly(g, '#f1ece2', [[x - r * 0.3, y - r * 0.12], [x - r * 0.22, y - r * 0.82], [x + r * 0.22, y - r * 0.82], [x + r * 0.3, y - r * 0.12]]);
  oval(g, '#17120f', x, y + r * 0.02, r * 1.26, r * 0.3);
  oval(g, '#f1ece2', x, y - r * 0.02, r * 1.12, r * 0.18);
  oval(g, '#17120f', x, y + r * 0.62, r * 0.46, r * 0.56);
  oval(g, '#f1ece2', x, y + r * 0.44, r * 0.34, r * 0.3);
  for (const s of [-1, 1]) { fill(g, '#17120f', x + s * r * 0.17 - r * 0.11, y + r * 0.34, r * 0.22, r * 0.13); oval(g, '#17120f', x + s * r * 0.17, y + r * 0.66, r * 0.2, r * 0.08, s * 0.3); }
  type(g, 'Roberto’s', h * 1.1 + (w - h * 1.1) * 0.47, h * 0.28, (w - h * 1.1) * 0.86, h * 0.46, { font: HAND, color: '#b8161e' });
  type(g, 'TACO SHOP', h * 1.1 + (w - h * 1.1) * 0.5, h * 0.6, (w - h * 1.1) * 0.74, h * 0.22, { font: BLACK, color: '#b8161e' });
  type(g, 'OPEN 24 HRS', h * 1.1 + (w - h * 1.1) * 0.5, h * 0.85, (w - h * 1.1) * 0.62, h * 0.16, { font: ARIAL, color: '#1f7a3c' });
};
const capriottis: Paint = (g, w, h) => {
  fill(g, '#15161a', 0, 0, w, h);
  type(g, 'Capriotti’s', w / 2, h * 0.41, w * 0.84, h * 0.62, { font: COOPER, color: '#f4eecb' });
  poly(g, '#c8242c', [[w * 0.32, h * 0.68], [w * 0.95, h * 0.68], [w * 0.92, h * 0.79], [w * 0.95, h * 0.9], [w * 0.32, h * 0.9], [w * 0.35, h * 0.79]]);
  type(g, 'SANDWICH SHOP', w * 0.64, h * 0.8, w * 0.52, h * 0.15, { font: GEORGIA, color: '#f8f2e4' });
};
const rebel: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#c4bba6' : '#eadfc8', 0, 0, w, h);
  oval(g, '#1c1f4a', w / 2, h / 2, w * 0.47, h * 0.47);
  oval(g, '#d8262c', w / 2, h / 2, w * 0.42, h * 0.4);
  oval(g, '#1c1f4a', w * 0.51, h * 0.49, w * 0.395, h * 0.34);
  type(g, 'Rebel', w / 2, h * 0.5, w * 0.66, h * 0.52, { font: "italic 900 100px Georgia, 'Times New Roman', serif", color: '#ffffff' });
};
const walgreens: Paint = (g, w, h) => {
  fill(g, '#f7f3ea', 0, 0, w, h);
  type(g, 'Walgreens', w / 2, h * 0.52, w * 0.9, h * 0.72, { font: HAND, color: '#e31837' });
};
const cvs: Paint = (g, w, h) => {
  fill(g, '#f6f2ea', 0, 0, w, h);
  type(g, 'CVS', w * 0.29, h * 0.53, w * 0.42, h * 0.56, { font: BLACK, color: '#cc0000' });
  type(g, 'pharmacy', w * 0.735, h * 0.55, w * 0.42, h * 0.44, { font: TREBUCHET, color: '#cc0000' });
};
const seven: Paint = (g, w, h) => {
  fill(g, '#f7f5ef', 0, 0, w, h);
  const wide = w > h * 1.6;
  if (wide) for (const [y, c] of [[0.1, '#f07a1c'], [0.4, '#e01a22'], [0.7, '#0f7a46']] as const) fill(g, c, 0, h * y, w, h * 0.2);
  const [x, s] = [w / 2, h * 0.92];
  fill(g, '#f7f5ef', x - s * 0.52, 0, s * 1.04, h);
  poly(g, '#f07a1c', [[x - s * 0.36, h * 0.1], [x + s * 0.36, h * 0.1], [x + s * 0.36, h * 0.28], [x + s * 0.02, h * 0.28], [x - s * 0.36, h * 0.28]]);
  poly(g, '#e01a22', [[x + s * 0.12, h * 0.28], [x + s * 0.36, h * 0.28], [x + s * 0.08, h * 0.94], [x - s * 0.16, h * 0.94]]);
  fill(g, '#f7f5ef', x - s * 0.5, h * 0.44, s, h * 0.24);
  type(g, 'ELEVEn', x, h * 0.565, s * 0.92, h * 0.19, { font: BLACK, color: '#0f7a46' });
};
const ampm: Paint = (g, w, h) => {
  fill(g, '#1d3f9a', 0, 0, w, h);
  oval(g, '#f08a1a', w / 2, h * 0.5, Math.min(w * 0.44, h * 0.95), h * 0.38, -0.1);
  type(g, 'ampm', w / 2, h * 0.52, Math.min(w * 0.7, h * 1.5), h * 0.44, { font: "900 100px 'Arial Rounded MT Bold', 'Trebuchet MS', Arial, sans-serif", color: '#ffffff' });
};
const circlek: Paint = (g, w, h) => {
  fill(g, '#da291c', 0, 0, w, h);
  const [x, y, r] = [h * 0.55, h * 0.5, h * 0.36];
  if (w > h * 1.6) {
    disc(g, '#ffffff', x, y, r);
    disc(g, '#ff8a1f', x, y, r * 0.86);
    type(g, 'K', x, y + r * 0.04, r * 1.2, r * 1.2, { font: BLACK, color: '#ffffff' });
    type(g, 'CIRCLE K', h + (w - h) * 0.46, h * 0.53, (w - h) * 0.84, h * 0.4, { font: BLACK, color: '#ffffff' });
  } else {
    disc(g, '#ffffff', w / 2, h * 0.42, h * 0.32);
    disc(g, '#ff8a1f', w / 2, h * 0.42, h * 0.27);
    type(g, 'K', w / 2, h * 0.43, h * 0.4, h * 0.38, { font: BLACK, color: '#ffffff' });
    type(g, 'CIRCLE K', w / 2, h * 0.87, w * 0.84, h * 0.13, { font: BLACK, color: '#ffffff' });
  }
};
const terribles: Paint = (g, w, h) => {
  fill(g, '#d3202c', 0, 0, w, h);
  for (const y of [0, 0.89]) { fill(g, '#1f4f9e', 0, h * y, w, h * 0.11); fill(g, '#f4f2ee', 0, h * (y ? 0.86 : 0.11), w, h * 0.03); }
  // the bad guy: a black hat, a mustache
  const [x, y, r] = [h * 0.56, h * 0.54, h * 0.34];
  oval(g, '#f0c49a', x, y + r * 0.1, r * 0.56, r * 0.62);
  fill(g, '#17120f', x - r * 0.5, y - r * 1.12, r, r * 0.68);
  oval(g, '#17120f', x, y - r * 0.4, r * 1.32, r * 0.17);
  fill(g, '#d3202c', x - r * 0.5, y - r * 0.6, r, r * 0.1);
  for (const s of [-1, 1]) { poly(g, '#17120f', [[x, y + r * 0.2], [x + s * r * 0.42, y + r * 0.24], [x + s * r * 0.74, y + r * 0.06], [x + s * r * 0.46, y + r * 0.42], [x, y + r * 0.36]]); disc(g, '#17120f', x + s * r * 0.22, y - r * 0.08, r * 0.08); }
  type(g, 'TERRIBLE’S', h + (w - h) * 0.47, h * 0.52, (w - h) * 0.9, h * 0.56, { font: "900 100px 'Trebuchet MS', 'Arial Black', Arial, sans-serif", color: '#ffffff', edge: '#1f4f9e', edgeW: 0.09 });
};
const arco: Paint = (g, w, h) => {
  fill(g, '#f5f6f7', 0, 0, w, h);
  poly(g, '#d8202c', [[0, 0], [w, 0], [w, h * 0.12], [0, h * 0.12]]);
  poly(g, '#1d4f9e', [[h * 0.2, h * 0.8], [h * 0.56, h * 0.26], [h * 0.92, h * 0.8], [h * 0.7, h * 0.8], [h * 0.56, h * 0.56], [h * 0.42, h * 0.8]]);
  type(g, 'ARCO', h + (w - h) * 0.46, h * 0.55, (w - h) * 0.8, h * 0.46, { font: BLACK, color: '#1d4f9e' });
};

// ---- the houses

export const LOOKS: Readonly<Record<string, ChainLook>> = {
  mcdonalds: { name: 'McDonald’s', h: 5.1, wall: 0x7a736c, brick: true, foot: [0x4c4742, 0.7], head: [0x3c3835, 0.9], line: 0xffc72c, tower: [5.4, 6.3, 0xb28d62], room: 'dining', inside: '#d8a02a', board: [2.6, 2.1, mcd(false)], post: [3.2, 3.4, mcd(true)], catalog: 'mcdonalds-trop', hint: 'fries, always hot' },
  dennys: { name: 'Denny’s', h: 5, wall: 0xe0cfae, foot: [0x6a5244, 0.9], head: [0xa3202e, 0.8], line: 0xe39a26, tower: [5.6, 6.8, 0xb9ab9c], awning: [0xa3202e], room: 'dining', inside: '#a02a2c', board: [3.9, 1.9, dennys], post: [3.6, 2.2, dennys], catalog: 'showcase-dennys', hint: 'pancakes and coffee, all night' },
  ihop: { name: 'IHOP', h: 3.7, wall: 0xe6d6b8, foot: [0x7a5a44, 0.8], head: [0xf0ece2, 0.35], roof: 0x1d56a8, tower: [5, 6.4, 0xe6d6b8], room: 'dining', inside: '#2a5aa8', board: [3.5, 1.6, ihop], post: [3.2, 2.2, ihop], catalog: 'street-ihop', hint: 'a stack as tall as the cat' },
  carlsjr: { name: 'Carl’s Jr.', h: 4.9, wall: 0xead9b8, foot: [0x8a5a3c, 0.9], head: [0xc8141e, 0.6], line: 0xffd12a, awning: [0xc8141e, 0xf4efe4], tower: [5, 6.4, 0xc8141e], room: 'dining', inside: '#c8141e', board: [4.4, 1.4, carls], post: [3.8, 1.7, carls], catalog: 'street-carls', hint: 'a star on a burger' },
  wendys: { name: 'Wendy’s', h: 5, wall: 0x8c7b6c, brick: true, foot: [0x4a4039, 0.7], head: [0x2e2a28, 0.7], tower: [3.6, 7.1, 0xd31426], room: 'dining', inside: '#c02030', board: [3.2, 1.3, wendys], post: [3.2, 1.9, wendys], catalog: 'chain-wendys', hint: 'square patties, no corners cut' },
  jackbox: { name: 'Jack in the Box', h: 4.8, wall: 0xd4c6ac, foot: [0x7a4a3a, 0.9], head: [0xe01a22, 0.55], line: 0xffffff, awning: [0xe01a22], tower: [4.4, 6.5, 0x9a2a2a], room: 'dining', inside: '#d02a2a', board: [2.6, 2.1, jack], post: [2.8, 2.7, jack], catalog: 'chain-jack', hint: 'two tacos, any hour' },
  tacobell: { name: 'Taco Bell', h: 4.9, wall: 0xa38b72, foot: [0x5c4a3e, 0.8], head: [0x5a2690, 0.5], line: 0xe88be0, tower: [4.2, 6.6, 0x5a2690], room: 'dining', inside: '#7a3ab0', board: [2.4, 2, tacobell], post: [2.9, 2.6, tacobell], catalog: 'chain-tacobell', hint: 'something crunchy in something soft' },
  deltaco: { name: 'Del Taco', h: 4.8, wall: 0xe6ddc8, foot: [0x8a6a4c, 0.8], head: [0x1f7a3c, 0.55], line: 0xd3202a, awning: [0xd3202a, 0xffc62a], tower: [4.4, 6.3, 0xd8b06a], room: 'dining', inside: '#2a8a48', board: [3.4, 1.7, deltaco], post: [3.2, 2.1, deltaco], catalog: 'chain-deltaco', hint: 'a taco and a burger on one tray' },
  chickfila: { name: 'Chick-fil-A', h: 5, wall: 0x9a4e38, brick: true, foot: [0x7c7268, 0.6], head: [0xf2eee4, 0.9], awning: [0x2c2a28], tower: [5.4, 6.4, 0xf2eee4], room: 'dining', inside: '#c02a3a', board: [4.4, 1.6, chickfila], post: [3.6, 1.7, chickfila], catalog: 'chain-chickfila', hint: 'a sandwich, a pickle, my pleasure' },
  chipotle: { name: 'Chipotle', h: 5, wall: 0x8c8078, brick: true, foot: [0x4a3a30, 0.6], head: [0x3a2018, 0.8], tower: [4.4, 6, 0x6a4a36], room: 'counter', inside: '#a87848', board: [3.8, 1.2, chipotle], post: [2.4, 2.6, chipotle], catalog: 'chain-chipotle', hint: 'a burrito the size of Lou' },
  panda: { name: 'Panda Express', h: 5, wall: 0xd8c49c, foot: [0x6a3a2a, 0.9], head: [0xc8161e, 0.5], awning: [0xc8161e], tower: [5, 6.6, 0xb03028], room: 'counter', inside: '#c8362a', board: [4.2, 1.5, panda], post: [2.6, 3, panda], catalog: 'chain-panda', hint: 'orange chicken by the scoop' },
  panera: { name: 'Panera Bread', h: 5, wall: 0xc8ad80, foot: [0x7a5a40, 0.9], head: [0x6a5a3a, 0.5], awning: [0x5c6b35], tower: [5.4, 6.4, 0xd8c29a], room: 'coffee', inside: '#8a6a3a', board: [3.6, 1.6, panera], post: [3, 1.8, panera], catalog: 'chain-panera', hint: 'soup in a bowl you can eat' },
  outback: { name: 'Outback Steakhouse', h: 3.9, wall: 0xa8845a, foot: [0x7a6a58, 1], head: [0x4a3626, 0.35], roof: 0x44604c, tower: [6, 6.6, 0x8a6a48], room: 'dining', inside: '#6a3a22', board: [4.4, 1.7, outback], post: [3.8, 2, outback], catalog: 'chain-outback', hint: 'an onion that blooms' },
  dairyqueen: { name: 'Dairy Queen', h: 3.8, wall: 0xeceae2, foot: [0xa8705a, 0.9], head: [0xf4f4f2, 0.3], roof: 0xc02030, tower: [4, 5.6, 0xeceae2], room: 'counter', inside: '#2a6ab0', board: [2.6, 1.5, dq], post: [3, 2, dq], catalog: 'chain-dq', hint: 'a cone, upside down' },
  dunkin: { name: 'Dunkin’', h: 4.7, wall: 0xe6dfd2, foot: [0x8a7a6c, 0.7], head: [0xff671f, 0.5], line: 0xe6007e, awning: [0xff671f, 0xe6007e], tower: [4.6, 5.8, 0x5a4a44], room: 'coffee', inside: '#ff8a3a', board: [3.8, 1.3, dunkin], post: [3, 1.6, dunkin], catalog: 'chain-dunkin', hint: 'a dozen, one with a bite' },
  dutchbros: { name: 'Dutch Bros. Coffee', h: 4.4, wall: 0x8a9094, foot: [0x5c6266, 1], head: [0x12488c, 0.8], line: 0xffffff, awning: [0x12488c], tower: [3.2, 7.4, 0x12488c], room: 'coffee', inside: '#1d5aa8', board: [2.8, 1.2, dutch], post: [2.8, 1.7, dutch], catalog: 'chain-dutch', hint: 'something blue and very awake' },
  starbucks: { name: 'Starbucks', h: 4.9, wall: 0xb49a7c, foot: [0x5a4a40, 0.9], head: [0x2b211c, 0.6], awning: [0x1f4a38], tower: [4.6, 6, 0x5c4636], room: 'coffee', inside: '#6a4a32', board: [4.4, 1.3, starbucks], post: [2.2, 2.2, starbucks], catalog: 'tv-starbucks', hint: 'a tall one for a small cat' },
  subway: { name: 'Subway', h: 4.6, wall: 0xe2d6b8, foot: [0x8a7a60, 0.8], head: [0x0a7a3c, 0.6], line: 0xffc60a, room: 'counter', inside: '#2a8a48', board: [4, 1.1, subway], post: [3, 1.2, subway], catalog: 'street-subway', hint: 'a footlong, half for later' },
  robertos: { name: 'Roberto’s Taco Shop', h: 3.7, wall: 0xe8dcc4, foot: [0x8a4636, 0.9], head: [0xf0e4c8, 0.3], roof: 0xc08a62, room: 'counter', inside: '#c8642a', board: [4.2, 1.45, robertos], post: [3.4, 1.3, robertos], catalog: 'chain-robertos', hint: 'carne asada fries at any hour' },
  dominos: { name: 'Domino’s', h: 4.6, wall: 0xdcd8d0, foot: [0x5a6068, 0.8], head: [0x0b648f, 0.6], line: 0xe31837, awning: [0x0b648f], room: 'counter', inside: '#d02a3a', board: [4, 1.2, dominos], post: [3, 1.3, dominos], catalog: 'chain-dominos', hint: 'a large, to carry' },
  jerseymikes: { name: 'Jersey Mike’s Subs', h: 4.7, wall: 0xd8cbb0, foot: [0x7a6a58, 0.8], head: [0x1c3f8c, 0.5], awning: [0xd8202c, 0xf6f4ee], room: 'counter', inside: '#2a4a98', board: [4, 1.2, mikes], post: [3, 1.4, mikes], catalog: 'chain-mikes', hint: 'number thirteen, Mike’s way' },
  capriottis: { name: 'Capriotti’s', h: 4.6, wall: 0xdedbd4, foot: [0x9a9690, 0.8], head: [0xa8262c, 0.4], line: 0x2c4a3a, awning: [0x4c4a46], room: 'counter', inside: '#a83a2a', board: [4.2, 1.35, capriottis], post: [3, 1.2, capriottis], catalog: 'chain-capriottis', hint: 'Thanksgiving on a roll' },
  walgreens: { name: 'Walgreens', h: 6, wall: 0xe0cda8, foot: [0xa8684a, 1.1], head: [0xb87a56, 0.6], tower: [7.4, 8.4, 0xe8dac0], room: 'aisles', inside: '#d8202c', board: [5.8, 1.7, walgreens], post: [4, 1.9, walgreens], catalog: 'walgreens-polo', hint: 'sunscreen, smokes and snacks' },
  cvs: { name: 'CVS Pharmacy', h: 6, wall: 0xe2d6c0, foot: [0x9a8a78, 1.1], head: [0xcc1a1a, 0.5], line: 0xffffff, tower: [7, 7.8, 0xd2bf9c], room: 'aisles', inside: '#c82020', board: [6, 1.3, cvs], post: [4, 1.4, cvs], catalog: 'cvs-parkmgm', hint: 'aspirin, water and a long receipt' },
  seveneleven: { name: '7-Eleven', h: 4.4, wall: 0xe8e0d2, foot: [0x8a8a86, 0.6], head: [0xf4f2ec, 1], stripes: [0xf07a1c, 0xe01a22, 0x0f7a46], room: 'aisles', inside: '#f07a1c', board: [4.6, 1.15, seven], post: [2.3, 2.3, seven], catalog: 'street-seven', hint: 'a cold cup the size of Lou' },
  ampm: { name: 'ampm', h: 4.5, wall: 0xdcd6ca, foot: [0x7a7c80, 0.7], head: [0x1d3f9a, 0.9], line: 0xf08a1a, room: 'aisles', inside: '#f08a1a', board: [3.4, 1.4, ampm], post: [2.8, 1.8, ampm], catalog: 'street-corner', hint: 'cold drinks, chips and lottery talk' },
  circlek: { name: 'Circle K', h: 4.4, wall: 0xe0d8c8, foot: [0x7a6a60, 0.7], head: [0xda291c, 0.9], line: 0xff8a1f, room: 'aisles', inside: '#da291c', board: [4.4, 1.1, circlek], post: [2.4, 2.8, circlek], catalog: 'chain-circlek', hint: 'a cold one and a hot dog that has seen things' },
  rebel: { name: 'Rebel', h: 4.5, wall: 0xeadfc8, foot: [0xb8242c, 0.7], head: [0xd8ccb2, 0.5], line: 0xb8242c, tower: [5.2, 6, 0xf0e8d6], room: 'aisles', inside: '#b8141c', board: [3.2, 1.7, rebel], post: [3, 1.7, rebel], catalog: 'chain-rebel', hint: 'ice, jerky, a video poker machine' },
  terribles: { name: 'Terrible’s', h: 4.6, wall: 0xe4d8bc, foot: [0xa8927a, 0.9], head: [0xc8202c, 0.7], line: 0x1f4f9e, tower: [6, 6.2, 0xeadfc6], room: 'aisles', inside: '#d3202c', board: [4.9, 1.4, terribles], post: [4.2, 1.35, terribles], catalog: 'chain-terribles', hint: 'the best bad guy in the West' },
  arco: { name: 'ARCO', h: 4.4, wall: 0xe0dcd2, foot: [0x7a7c80, 0.7], head: [0x1d4f9e, 0.8], line: 0xe8742a, room: 'aisles', inside: '#1d4f9e', board: [3.8, 1.1, arco], post: [3, 1.4, arco], catalog: 'street-corner', hint: 'cold drinks, chips and lottery talk' },
  dollartree: { name: 'Dollar Tree', h: 5.6, wall: 0xdccfb4, foot: [0x7a6c5a, 0.9], head: [0x5a4a3a, 0.5], tower: [9, 7.4, 0xe8dcc2], room: 'aisles', inside: '#1f8a4c', board: [6.4, 1.5, named('DOLLAR TREE', '#168048', '#ffffff', BLACK)], post: [3.6, 1.6, named('DOLLAR TREE', '#168048', '#ffffff', BLACK)], catalog: 'chain-dollar', hint: 'everything is about a dollar' },
};
