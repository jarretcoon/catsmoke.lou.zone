// The Silverton on Blue Diamond Road, from photographs and the aerial: a mountain lodge in the desert. Its front stands slanted between the casino and the shop: a tall gable with
// the green name over the doors, a long roof on stone piers before it for the cars, two gables of logs to the left, the shop's to the right. Behind it the casino under a white roof
// and the hotel, four floors of wooden galleries round a court with palms and the Swimmin' Hole. South of it all the Bass Pro Shops: green slopes down to a porch on stone and
// logs, Outdoor World in letters over the bridge. Before the front a plaza with a fountain, a lawn, olive trees; by the freeway the sign on steel legs. Outlines, heights and what
// stands where: silvertonPlan.ts; the door and the rooms: realMap/silvertonFacts.ts. The photographs are in the notes, never here.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/silvertonFacts.ts';
import { HAND_FONT, ROMAN_FONT, SLAB_FONT, words } from '../../districts/boneyardKit.ts';
import { flagpole, raised, slope } from '../../districts/civicKit.ts';
import { Frame, arc, box, fence, grown, hangCell, plate, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import { PAVED_Y, forecourt } from '../../districts/hallKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Ctx, Paint } from '../../districts/placeKit.ts';
import { BED, DATE, FAN, LEAF, PINE, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { COLORS, KIND_SHARE, STALL_W_M } from '../../districts/s2LotCarSelect.ts';
import type { LotCar } from '../../districts/s2LotCarSelect.ts';
import { plantLotCars } from '../../districts/s2LotCars.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { SILVERTON as W } from './silvertonPlan.ts';
import { beam, boulder, chance, dormer, gableWall, lantern, lean, ledge, logs, pier, pole, saddle, truss } from './timberKit.ts';
import { Works, deck, hip, loungers, near, once, plantRoom, pool, sides, smooth, yawOf } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';
import '../../world/silvertonCatalogs';

const O = W.origin;
const X = (x: number): number => x - O.x;
const Z = (z: number): number => z - O.z;
const ROOF = new Frame(0, 0, 0);
/** The slanted front: u from the middle of the gable over the door, v out of the wall. */
const D = new Frame(X(W.front.x), Z(W.front.z), yawOf(W.front.out));
const [L, R] = [W.front.left, W.front.right];
const [SAGE, COURT, TRIM, CREAM, SIDING, BOARDS] = [0x98a182, 0x7d9b8f, 0xe6dcc0, 0xdac9a4, 0x8a4c3a, 0x7c5434];
const [LOG, HONEY, DARK, RUST, ORANGE] = [0xa8743e, 0xb98548, 0x5c3a28, 0x8c4526, 0xb4552c];
const BROWNS = [0x6e482e, 0x7a5236, 0x643f28, 0x744c30];
const DARKS = [0x543626, 0x5e3d2a, 0x4a2f22, 0x583828];
const STONES = [0x9c6450, 0x7f4e40, 0xb27e62, 0x6e463c, 0xa58468, 0x8c6c5c, 0xb8947a, 0x7a5a4e];
const plan = (r: readonly P2[]): P2[] => near(r, O);

// ---- paint

/** Three firs, the lodge's sign. */
const firs = (g: Ctx, x: number, y: number, s: number, c: string): void => {
  g.fillStyle = c;
  for (const [dx, h, w] of [[-0.62, 0.78, 0.5], [0, 1.1, 0.62], [0.62, 0.78, 0.5]] as const) for (let i = 0; i < 4; i++) { const t = y - s * h + (i * s * h) / 4.6; const q = (s * w * (i + 1.3)) / 9; g.beginPath(); g.moveTo(x + dx * s * 0.62, t); g.lineTo(x + dx * s * 0.62 + q, t + (s * h) / 3); g.lineTo(x + dx * s * 0.62 - q, t + (s * h) / 3); g.fill(); }
};
const script = (g: Ctx, t: string, x: number, y: number, w: number, size: number, c: string): void => { g.font = `italic bold ${size}px 'Brush Script MT', 'Segoe Script', cursive`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y, w); };
/** The cream field in the big gable, lit from its lower edge. */
const field: Paint = (g, w, h, dark) => {
  g.beginPath(); g.moveTo(0, h); g.lineTo(w / 2, 0); g.lineTo(w, h); g.closePath(); g.clip();
  const s = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of dark ? ([[0, '#8a6430'], [0.55, '#dcae5c'], [1, '#ffe9ae']] as const) : ([[0, '#ddd0ac'], [1, '#eadfc2']] as const)) s.addColorStop(t, c);
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  firs(g, w / 2, h * 0.6, h * 0.25, dark ? '#fff6da' : '#3a4a42');
  script(g, 'Casino • Lodge', w / 2, h * 0.895, w * 0.4, h * 0.15, dark ? '#2a1a10' : '#33291f');
};
/** The shop's sign: a bass jumps out of a yellow oval. */
const bass = (k: Kit) => once(k, 'bass', 300, 212, (g, w, h, dark) => {
  g.fillStyle = '#17130f'; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); g.fill();
  g.fillStyle = dark ? '#ffd52e' : '#f2c21c'; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 11, h / 2 - 11, 0, 0, 7); g.fill();
  g.font = `italic bold ${h * 0.29}px Georgia, 'Times New Roman', serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#b3201c';
  for (const [i, t] of ['Bass', 'Pro', 'Shops'].entries()) g.fillText(t, w * (0.47 - i * 0.012), h * (0.27 + i * 0.235), w * 0.44);
  g.save(); g.translate(w * 0.26, h * 0.52); g.rotate(-0.5);
  const body = g.createLinearGradient(0, -h * 0.17, 0, h * 0.17); body.addColorStop(0, '#24391f'); body.addColorStop(0.55, '#7d9a4c'); body.addColorStop(1, '#f0ecd4');
  g.fillStyle = body; g.beginPath(); g.moveTo(-w * 0.27, h * 0.02); g.quadraticCurveTo(-w * 0.06, -h * 0.28, w * 0.15, -h * 0.1); g.lineTo(w * 0.09, h * 0.01); g.lineTo(w * 0.16, h * 0.13); g.quadraticCurveTo(-w * 0.04, h * 0.22, -w * 0.27, h * 0.02); g.fill();
  g.beginPath(); g.moveTo(-w * 0.24, h * 0.02); g.lineTo(-w * 0.34, -h * 0.15); g.lineTo(-w * 0.31, h * 0.02); g.lineTo(-w * 0.36, h * 0.17); g.fill();
  g.fillStyle = '#31492a'; for (const [x, y] of [[-0.11, -0.13], [-0.03, -0.17], [0.03, 0.15]] as const) { g.beginPath(); g.moveTo(x * w, y * h); g.lineTo((x - 0.07) * w, (y + (y < 0 ? -0.13 : 0.12)) * h); g.lineTo((x + 0.05) * w, y * h); g.fill(); }
  g.fillStyle = '#c8402c'; g.beginPath(); g.moveTo(w * 0.15, -h * 0.1); g.lineTo(w * 0.09, h * 0.01); g.lineTo(w * 0.16, h * 0.13); g.quadraticCurveTo(w * 0.1, h * 0.02, w * 0.15, -h * 0.1); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(w * 0.075, -h * 0.075, 6, 0, 7); g.fill(); g.fillStyle = '#101010'; g.beginPath(); g.arc(w * 0.08, -h * 0.075, 3.4, 0, 7); g.fill();
  g.restore();
});
const redhead = (k: Kit) => once(k, 'redhead', 210, 150, (g, w, h, dark) => {
  fill(g, '#e8dcc0', 0, h * 0.3, w, h * 0.7); fill(g, dark ? '#1f7a4c' : '#1d5c3c', 6, h * 0.3 + 6, w - 12, h * 0.7 - 12);
  g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(w / 2, h * 0.34, h * 0.33, Math.PI, 0); g.fill();
  g.fillStyle = dark ? '#1f7a4c' : '#1d5c3c'; g.beginPath(); g.arc(w / 2, h * 0.36, h * 0.29, Math.PI, 0); g.fill();
  g.fillStyle = '#c03a26'; g.beginPath(); g.ellipse(w * 0.48, h * 0.24, h * 0.13, h * 0.11, 0, 0, 7); g.fill(); g.fillRect(w * 0.44, h * 0.26, h * 0.13, h * 0.12);
  g.fillStyle = '#e9e4d6'; g.beginPath(); g.moveTo(w * 0.56, h * 0.18); g.quadraticCurveTo(w * 0.7, h * 0.25, w * 0.72, h * 0.31); g.lineTo(w * 0.55, h * 0.31); g.fill();
  type(g, 'REDHEAD', w / 2, h * 0.6, w * 0.8, h * 0.27, { color: '#fff6e0', font: "'Rockwell Extra Bold', Rockwell, Georgia, serif" });
  type(g, 'BRAND  •  SINCE 1856', w / 2, h * 0.85, w * 0.7, h * 0.1, { color: '#e8dcc0' });
});
const board = (k: Kit, i: number) => once(k, `board${i}`, 260, 160, (g, w, h, dark) => {
  const [t, s, foot, c0, c1] = ([['TWIN CREEKS', 'Steakhouse', 'PRIME, DRY AGED, 4 TO 10', '#8c1c18', '#2a1210'], ['MI CASA', 'Grill Cantina', 'TABLESIDE GUACAMOLE', '#d8642a', '#7a1f3a'], ['SUNDANCE GRILL', 'Breakfast all day', '7 AM TO 11 PM', '#3a5a4a', '#1c2f28'], ['MERMAIDS', 'swim Thu to Sun', 'THE BIG AQUARIUM, FREE', '#146a8a', '#0a2c4a']] as const)[i];
  const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(0, 0, w, h);
  if (i === 0) { g.fillStyle = '#5a2418'; g.beginPath(); g.ellipse(w * 0.76, h * 0.66, w * 0.19, h * 0.2, -0.3, 0, 7); g.fill(); g.strokeStyle = '#2a0f0a'; g.lineWidth = 5; for (let j = 0; j < 5; j++) { g.beginPath(); g.moveTo(w * (0.62 + j * 0.06), h * 0.8); g.lineTo(w * (0.7 + j * 0.05), h * 0.52); g.stroke(); } }
  if (i === 1) for (let j = 0; j < 9; j++) { g.fillStyle = ['#ffd23c', '#e83a6a', '#3ac0a0', '#ffffff'][j % 4]; g.beginPath(); g.moveTo((j * w) / 9, 0); g.lineTo(((j + 1) * w) / 9, 0); g.lineTo(((j + 0.5) * w) / 9, h * 0.15); g.fill(); }
  if (i === 2) for (let j = 0; j < 12; j++) { g.save(); g.translate(w * 0.8, h * 0.76); g.rotate((j / 12) * Math.PI * 2); fill(g, '#ffc23c', 20, -3, 16, 6); g.restore(); } 
  if (i === 2) { g.fillStyle = '#ffc23c'; g.beginPath(); g.arc(w * 0.8, h * 0.76, 16, 0, 7); g.fill(); }
  if (i === 3) for (let j = 0; j < 22; j++) { g.fillStyle = 'rgba(190,236,250,0.35)'; g.beginPath(); g.arc((j * 61) % w, h * (0.98 - ((j * 37) % 60) / 100), 2 + (j % 4) * 2, 0, 7); g.fill(); }
  type(g, t, w / 2, h * 0.26, w * 0.88, h * 0.2, { color: '#fff4dc', font: "'Rockwell Extra Bold', Rockwell, Georgia, serif" });
  script(g, s, w * 0.42, h * 0.56, w * 0.6, h * 0.2, '#ffd890');
  type(g, foot, w * 0.42, h * 0.84, w * 0.64, h * 0.09, { color: '#fff4dc' });
  if (dark) fill(g, 'rgba(255,240,210,0.08)', 0, 0, w, h);
});
/** A wide window of the lodge: small panes, a lamp and somebody's hat behind. */
const lodgeWin = (k: Kit, i: number) => once(k, `lodge${i % 4}`, 140, 84, (g, w, h, dark) => {
  fill(g, '#5a3a24', 0, 0, w, h);
  for (let j = 0; j < 3; j++) {
    const [x, a] = [6 + (j * (w - 6)) / 3, (w - 6) / 3 - 6];
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, dark ? '#ffcf80' : '#5e6e70'); s.addColorStop(1, dark ? '#c07a34' : '#26302e'); g.fillStyle = s; g.fillRect(x, 6, a, h - 12);
    g.fillStyle = dark ? 'rgba(90,40,16,0.7)' : 'rgba(16,14,12,0.6)';
    if ((i + j) % 3 === 0) { g.fillRect(x + a * 0.3, h * 0.46, a * 0.4, h * 0.5); g.beginPath(); g.arc(x + a * 0.5, h * 0.4, a * 0.17, 0, 7); g.fill(); } else { g.fillRect(x, h * 0.72, a, h * 0.22); if (dark) { g.fillStyle = '#fff0c0'; g.beginPath(); g.moveTo(x + a * 0.34, h * 0.3); g.lineTo(x + a * 0.66, h * 0.3); g.lineTo(x + a * 0.8, h * 0.46); g.lineTo(x + a * 0.2, h * 0.46); g.fill(); } }
    fill(g, '#5a3a24', x + a / 2 - 1.5, 6, 3, h - 12); fill(g, '#5a3a24', x, h * 0.35, a, 3);
  }
});
/** The band of windows under the shop's eave. */
const shopWin = (k: Kit, i: number) => once(k, `shopwin${i % 3}`, 130, 76, (g, w, h, dark) => {
  fill(g, '#7a4024', 0, 0, w, h);
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, dark ? '#ffdf9a' : '#6a7c82'); s.addColorStop(1, dark ? '#d8923c' : '#2c363a'); g.fillStyle = s; g.fillRect(5, 5, w - 10, h - 10);
  g.strokeStyle = dark ? '#7a4418' : '#1c2224'; g.lineWidth = 3.4;
  if (i % 3 === 0) for (const q of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, h * 0.95); g.quadraticCurveTo(w / 2 + q * 34, h * 0.8, w / 2 + q * 30, h * 0.3); for (const [a, c] of [[27, 0.62], [33, 0.48]] as const) { g.moveTo(w / 2 + q * a, h * c); g.lineTo(w / 2 + q * (a - 13), h * (c - 0.22)); } g.stroke(); }
  if (i % 3 === 1) { g.beginPath(); g.ellipse(w * 0.5, h * 0.62, w * 0.36, h * 0.09, -0.06, 0, 7); g.stroke(); }
  fill(g, '#7a4024', w / 2 - 2, 5, 4, h - 10);
});
/** A room's window and its door to the gallery, the curtain drawn; and the plain pair of windows outside. */
const room = (k: Kit, i: number) => once(k, `room${i % 6}`, 128, 80, (g, w, h, dark) => {
  fill(g, '#b89c78', 0, 0, w, h);
  const lit = dark && (i % 6) % 4 === 1;
  for (const [x, y, a, c] of [[8, 14, 50, 44], [72, 10, 30, 70]] as const) {
    fill(g, '#4a3022', x - 3, y - 3, a + 6, c + 6);
    fill(g, lit ? '#ffce82' : dark ? '#14161a' : '#4c5a5e', x, y, a, c);
    fill(g, lit ? 'rgba(255,238,204,0.75)' : dark ? 'rgba(90,82,72,0.4)' : 'rgba(206,192,166,0.8)', x, y, a * (0.3 + (i % 3) * 0.12), c);
    fill(g, lit ? 'rgba(255,238,204,0.75)' : dark ? 'rgba(90,82,72,0.4)' : 'rgba(206,192,166,0.8)', x + a * 0.76, y, a * 0.24, c);
  }
  if (dark) { fill(g, '#ffdc9c', 110, 16, 7, 11); }
});
const pair = (k: Kit, i: number) => once(k, `pair${i % 5}`, 84, 52, (g, w, h, dark) => {
  fill(g, '#5a3826', 0, 0, w, h);
  const lit = dark && i % 5 === 2;
  for (const x of [4, w / 2 + 2]) { fill(g, lit ? '#ffcf86' : dark ? '#12141a' : '#50606a', x, 4, w / 2 - 6, h - 8); fill(g, lit ? 'rgba(255,240,206,0.7)' : dark ? 'rgba(90,84,76,0.4)' : 'rgba(208,196,172,0.8)', x, 4, (w / 2 - 6) * (0.2 + (i % 3) * 0.16), h - 8); }
});
/** Pickets between two rails; air between them. */
const pickets = (k: Kit) => once(k, 'pickets', 128, 48, (g, w, h) => { g.fillStyle = '#4c3020'; for (let i = 0; i < 8; i++) g.fillRect((i * w) / 8 + 5, 0, 6, h); g.fillRect(0, 0, w, 7); g.fillRect(0, h - 9, w, 6); });
/** The doors of the lodge: oak and glass under a low arch, two pairs in the middle, a light on each side. */
const portal: Paint = (g, w, h, dark) => {
  const top = (d: number): void => { g.beginPath(); g.moveTo(d, h); g.lineTo(d, h * 0.3 + d); g.quadraticCurveTo(w / 2, -h * 0.26 + d * 1.6, w - d, h * 0.3 + d); g.lineTo(w - d, h); g.closePath(); };
  g.fillStyle = '#8a5a30'; top(0); g.fill();
  g.save(); top(9); g.clip();
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, dark ? '#ffd890' : '#76868a'); s.addColorStop(1, dark ? '#d8964a' : '#38423e'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.fillStyle = dark ? 'rgba(120,60,20,0.45)' : 'rgba(20,16,12,0.4)'; for (let i = 0; i < 12; i++) g.fillRect((i * w) / 12, h * (0.55 + (i % 3) * 0.08), w / 24, h);
  fill(g, '#8a5a30', 0, h * 0.33, w, 9);
  for (let i = 1; i < 12; i++) fill(g, '#a87440', (i * w) / 12 - 2, 0, 4, h * 0.33);
  for (let i = 0; i <= 8; i++) { const x = (i * w) / 8; if (i < 3 || i > 5) fill(g, '#8a5a30', x - 3, h * 0.33, 6, h); }
  for (const x of [0, 0.735]) fill(g, '#6e4524', x * w, h * 0.84, w * 0.265, h * 0.16);
  const q = w * 0.1175;
  for (let i = 0; i < 4; i++) { const x = w * 0.265 + i * q; fill(g, '#9c6836', x + 1, h * 0.32, q - 2, h * 0.68); fill(g, dark ? '#ffe0a0' : '#4e5c5a', x + 8, h * 0.36, q - 16, h * 0.47); fill(g, '#d8a850', i % 2 ? x + 4 : x + q - 8, h * 0.56, 4, h * 0.18); fill(g, '#d8a850', x + 5, h * 0.94, q - 10, h * 0.045); }
  g.restore();
};

// ---- pieces

/** The triangle between a wall and the end of a leaning roof. `side`: 1 the viewer's right end. */
function end(f: Faces, F: Frame, u: number, [v1, y1]: P2, [v0, y0]: P2, c: number, side: 1 | -1): void {
  const p: [P3, P3, P3] = [F.p(u, y1, v1), F.p(u, y1, v0), F.p(u, y0, v0)];
  f.tri(...(side > 0 ? p : ([p[1], p[0], p[2]] as [P3, P3, P3])), c);
}

interface LogGable { half: number; eave: number; apex: number; v?: number; ground: number; log: number; trim: number; foot?: number; sign: ReturnType<Kit['art']['cell']>; w: number; h: number; y: number; frame?: boolean; low?: number; seed?: number }
/** A gable that stands out of the front on two stone piers: logs crossed over boards, a sign in the middle, an arch of bent logs below. */
function logGable(w: Works, F: Frame, u: number, o: LogGable): void {
  const { b, k, plain } = w;
  const { half, eave, apex, v = 0.6, ground, log, trim, foot = 4.7, low = 2.1, seed = 3 } = o;
  const g = (apex - eave) / half;
  const inner = half - 1;
  const e = apex - inner * g;
  gableWall(k.boards, F, u, v, inner, e, apex - 0.05, ground, foot);
  gableWall(plain, F, u, v + 0.02, inner, e, apex - 0.05, CREAM, apex - Math.min(2.4, (apex - eave) * 0.36));
  for (const s of [-1, 1]) { const S = F.turn(u + s * inner, v, s > 0 ? 1 : 3); wall(k.boards, S, s > 0 ? 0 : -5, 0, s > 0 ? 5 : 0, 0, foot, e + 0.2, ground); }
  sheetOf(plain, F, [u - inner, foot, 0], [u + inner, foot, 0], [u + inner, foot, v], [u - inner, foot, v], BOARDS);
  saddle(k, F, u, { half, eave, apex, v1: v + 1.7, v0: -7, tile: SAGE, trim, under: trim === TRIM ? 0xd2c39c : 0x8a5430, thick: 0.42 });
  const q = v + 0.24;
  beam(plain, F, [u - inner - 0.3, foot + 0.15, q], [u + inner + 0.3, foot + 0.15, q], 0.2, log);
  for (const t of [-0.94, -0.52, 0.52, 0.94]) beam(plain, F, [u + t * inner, foot, q], [u + t * inner, Math.min(apex - Math.abs(t) * inner * g - 0.3, o.y + o.h + 0.5), q], 0.16, log);
  beam(plain, F, [u - Math.min(inner, (apex - o.y - o.h - 0.4) / g), o.y + o.h + 0.42, q], [u + Math.min(inner, (apex - o.y - o.h - 0.4) / g), o.y + o.h + 0.42, q], 0.17, log);
  for (const s of [-1, 1]) {
    beam(plain, F, [u + s * (half - 0.25), eave + 0.02, v + 1.1], [u, apex - 0.2, v + 1.1], 0.19, log);
    pier(b, plain, F, u + s * (half - 1.3), v + 0.9, 1.5, 1.15, low, STONES, seed + s);
    beam(plain, F, [u + s * (half - 1.3), low, v + 0.9], [u + s * (half - 1.3), apex - (half - 1.3) * g - 0.05, v + 0.9], 0.24, log, 8);
    beam(plain, F, [u + s * (half - 1.4), foot - 1.1, v + 0.9], [u + s * (half - 2.9), foot + 0.1, q], 0.13, log);
    lantern(k, F, u + s * (half - 1.3), low + 0.75, v + 1.45, 1.1);
  }
  const bow = arc(u, 2.2, half - 1.5, foot - 2.7, 0.24, Math.PI - 0.24, 10);
  for (const d of [0, 0.42]) for (let i = 1; i < bow.length; i++) beam(plain, F, [bow[i - 1][0], bow[i - 1][1] - d, v + 0.5], [bow[i][0], bow[i][1] - d, v + 0.5], 0.13, log, 6);
  hangCell(k.art, o.sign, F, u, o.y, o.w, o.h, v + 0.16);
  if (o.frame) for (const s of [-1, 1]) { beam(plain, F, [u + s * (o.w / 2 + 0.1), o.y - 0.25, q], [u + s * (o.w / 2 + 0.1), o.y + o.h + 0.25, q], 0.13, log); beam(plain, F, [u - o.w / 2 - 0.3, s > 0 ? o.y + o.h + 0.08 : o.y - 0.08, q], [u + o.w / 2 + 0.3, s > 0 ? o.y + o.h + 0.08 : o.y - 0.08, q], 0.13, log); }
  for (const t of [-0.3, 0.3]) k.lamp.box(...F.p(u + t * o.w, o.y - 0.5, v + 0.75), 0.36, 0.1, 0.2, F.yaw, 0xffe0a4);
  solid(b, F, u - half, u + half, -4, v + 1.7, foot, apex - 1);
}
/** A log post on a low stone foot, at a porch's edge. */
function post(w: Works, F: Frame, u: number, v: number, y1: number, log: number, seed: number, foot = 1.15): void {
  pier(w.b, w.plain, F, u, v, 0.95, 0.72, foot, STONES, seed);
  beam(w.plain, F, [u, foot, v], [u, y1, v], 0.2, log, 8);
  for (const s of [-1, 1]) beam(w.plain, F, [u, y1 - 0.95, v], [u + s * 0.85, y1 - 0.08, v], 0.09, log, 5);
}
/** A counter under a roof: wood in front, bottles behind, its keeper, a board with its name; what it sells is one of the shops. */
function counter(w: Works, F: Frame, u: number, wide: number, o: { front: number; top: number; name: string; sub: string; bg: string; catalog: string; label: string; hint: string; y?: number; stools?: number; v?: number }): void {
  const { b, k, plain } = w;
  const v = o.v ?? 1.1;
  const h = wide / 2;
  box(plain, F, u - h, u + h, 0, 1.02, v, v + 0.5, o.front);
  for (let i = 0; i < wide * 2; i++) box(plain, F, u - h + 0.06 + i * 0.5, u - h + 0.44 + i * 0.5, 0.12, 0.92, v + 0.5, v + 0.53, i % 2 ? o.front : (o.front & 0xfefefe) >> 1, false);
  box(plain, F, u - h - 0.14, u + h + 0.14, 1.02, 1.1, v - 0.08, v + 0.7, o.top);
  solid(b, F, u - h, u + h, v, v + 0.52, 0, 1.08);
  for (const y of [1.25, 1.75]) box(plain, F, u - h * 0.7, u + h * 0.7, y, y + 0.05, 0.02, 0.28, o.top);
  for (let i = 0; i < 18; i++) { const x = u - h * 0.66 + (i % 9) * h * 0.165; const y = i < 9 ? 1.3 : 1.8; box(plain, F, x - 0.05, x + 0.05, y, y + 0.24 + (i % 3) * 0.05, 0.1, 0.2, [0x3f7a4a, 0xb8862c, 0x8c2f2a, 0xd8d4c4, 0x2a5a8a][(i * 3) % 5], false); }
  hangCell(k.art, k.art.cell(230, 50, (g, x, y, dark) => { fill(g, '#2a1a10', 0, 0, x, y); fill(g, o.bg, 4, 4, x - 8, y - 8); type(g, o.name, x / 2, y * 0.38, x * 0.84, y * 0.44, { color: dark ? '#fff2c8' : '#ffe6ae', font: "'Rockwell Extra Bold', Rockwell, Georgia, serif" }); type(g, o.sub, x / 2, y * 0.78, x * 0.84, y * 0.19, { color: '#ffe6ae' }); }), F, u, o.y ?? 2.45, Math.min(wide * 0.86, 3.6), Math.min(wide * 0.86, 3.6) / 4.6, v + 0.1);
  for (let i = 0; i < (o.stools ?? 0); i++) {
    const [x, z] = F.g(u - h + (wide * (i + 0.5)) / o.stools!, v + 1.02);
    plain.post(x, z, 0.05, 0, 0.72, 0x4a3a30, 6);
    plain.post(x, z, 0.2, 0.72, 0.8, o.top, 12);
    b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: F.yaw + Math.PI, furniture: true, reach: 1.4 });
  }
  const at = (p: number, q: number): [number, number, number] => { const [x, z] = F.g(p, q); return [x, 0, z]; };
  b.shopSpots.push({ kind: 'bar', catalog: o.catalog, position: b.toWorld(...at(u - h * 0.6, v + 1.7)), end: b.toWorld(...at(u + h * 0.6, v + 1.7)), radius: 2, label: o.label, hint: o.hint });
  const [x, y, z] = at(u + 0.4, v - 0.5);
  standers(b, o.catalog, [{ x, y, z, yaw: F.yaw, pose: 'talk' }]);
}
/** A rocking chair of bent wood; he may have it. */
function rocker(w: Works, F: Frame, u: number, v: number, turn: number, c = 0x7a4c2c): void {
  const G = F.at(u, v, turn);
  const p = w.plain;
  box(p, G, -0.27, 0.27, 0.42, 0.48, -0.25, 0.27, c);
  for (let i = 0; i < 5; i++) box(p, G, -0.24 + i * 0.105, -0.18 + i * 0.105, 0.48, 1.2, -0.3 - 0.02 * (i % 2), -0.25, c, false);
  box(p, G, -0.29, 0.29, 1.14, 1.26, -0.33, -0.25, c);
  for (const s of [-0.27, 0.27]) { beam(p, G, [s, 0.07, -0.5], [s, 0.03, 0], 0.03, c, 4); beam(p, G, [s, 0.03, 0], [s, 0.08, 0.45], 0.03, c, 4); for (const q of [-0.24, 0.24]) beam(p, G, [s, 0.05, q], [s, 0.68, q], 0.028, c, 4); box(p, G, s - 0.05, s + 0.05, 0.66, 0.7, -0.28, 0.32, c, false); }
  w.b.seat({ kind: 'chair', x: G.x, y: 0, z: G.z, h: 0.48, yaw: G.yaw, furniture: true });
}

// ---- the slanted front

function* front(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  // the walls: stone, cream, a log along them, red boards up to the eaves
  for (const [a, c, s] of [[L, -9.6, 11], [9.6, R, 12]] as const) {
    ledge(plain, D, a, c, 0, 1.05, 0.02, STONES, { seed: s, cap: 0xa58a74 });
    wall(lit, D, a, 0, c, 0, 0, 5.1, CREAM);
    wall(k.boards, D, a, 0, c, 0, 5.1, W.eave + 0.2, SIDING);
    beam(plain, D, [a, 5.1, 0.1], [c, 5.1, 0.1], 0.17, LOG);
    lean(k, D, a, c, [0.9, W.eave], [-9, 11.3], { tile: SAGE, trim: TRIM, under: 0xd2c39c, thick: 0.3 });
    const B = D.turn(0, -9, 2);
    wall(k.boards, B, -c, 0, -a, 0, 8, 11.6, SIDING);
    solid(b, D, a, c, -9, 0.9, W.eave, 9.6);
  }
  end(k.boards, D, L, [0, W.eave], [-9, 11.3], SIDING, -1);
  // behind the big gable a house of red boards, its ridge along the front
  box(k.boards, D, -11.6, 11.6, 5, 10.7, -13.8, -2.2, SIDING, false);
  for (const [s, q] of [[1, 1], [-1, 3]] as const) {
    const E = D.turn(s * 11.6, -8, q);
    gableWall(k.boards, E, 0, 0, 5.8, 10.7, 14, SIDING);
    if (s > 0) saddle(k, E, 0, { half: 6.7, eave: 10.2, apex: 14.05, v1: 0.9, v0: -24.1, tile: SAGE, trim: TRIM, under: 0xd2c39c, both: true });
    for (const y of [7.4, 9.4]) box(plain, E, -5.8, 5.8, y, y + 0.14, 0, 0.07, 0x6e3a2c, false);
  }
  solid(b, D, -11.6, 11.6, -13.8, -2.2, 9, 13);
  yield 'silverton walls';
  // the gable with the name: a wall of dark logs round the doors, the lit field over it
  const m = 9.1;
  const g = (W.apex - 5.75) / 10.3;
  wall(lit, D, -9.6, 0, 9.6, 0, 0, 6.2, CREAM);
  for (const s of [-1, 1]) {
    logs(plain, D, Math.min(s * 4.9, s * m), Math.max(s * 4.9, s * m), 0.9, 4.4, 0.12, BROWNS, { seed: 4 + s });
    ledge(plain, D, Math.min(s * 4.3, s * m), Math.max(s * 4.3, s * m), 0, 0.95, 0.2, STONES, { seed: 20 + s, cap: 0xa58a74 });
    pier(b, plain, D, s * 4.65, 0.5, 0.86, 0.7, 3.1, STONES, 40 + s);
    lantern(k, D, s * 4.65, 3.9, 0.7, 1.2);
    const S = D.turn(s * m, 0.8, s > 0 ? 1 : 3);
    wall(k.boards, S, s > 0 ? 0 : -3, 0, s > 0 ? 3 : 0, 0, 0, 7.2, SIDING);
    pier(b, plain, D, s * (m - 0.1), 0.95, 1.2, 0.95, 5.6, STONES, 50 + s);
  }
  logs(plain, D, -m, m, 4.4, 8.35, 0.86, BROWNS, { seed: 9, clip: (y) => { const q = (W.apex - y) / g - 0.6; return [-q, q]; } });
  gableWall(k.boards, D, 0, 0.84, m, W.apex - m * g, W.apex - 0.05, SIDING, 5.9);
  sheetOf(plain, D, [-m, 4.4, 0], [m, 4.4, 0], [m, 4.4, 0.95], [-m, 4.4, 0.95], BOARDS);
  hangCell(k.art, k.art.cell(500, 212, field), D, 0, 8.5, 13.6, 5.8, 1);
  for (const s of [-1, 1]) beam(plain, D, [s * 7, 8.45, 1.08], [0, 14.4, 1.08], 0.14, LOG);
  beam(plain, D, [-7.4, 8.42, 1.1], [7.4, 8.42, 1.1], 0.2, LOG);
  raised(k, D, words('SILVERTON', ROMAN_FONT, 7.6, 1.3, 0.06), 0, 9.95, 1.2, 0.2, 0x3fd070, 0x1f5a34);
  saddle(k, D, 0, { half: 10.3, eave: 5.75, apex: W.apex, v1: 2.6, v0: -8, tile: SAGE, trim: TRIM, under: 0xd2c39c, thick: 0.52 });
  for (const s of [-1, 1]) beam(plain, D, [s * 10, 5.9, 2], [0, W.apex - 0.24, 2], 0.24, HONEY);
  solid(b, D, -10.3, 10.3, -4, 2.6, 5.75, 12.6);
  flagpole(k, D, 0, 0.6, W.apex, 6, 2.6);
  // the doors
  hangCell(k.art, k.art.cell(430, 210, portal), D, 0, 0.02, 8.5, 4.15, 0.3);
  yield 'silverton gable';
  logGable(w, D, -41.5, { half: 6.9, eave: 4.7, apex: 12.2, ground: SIDING, log: HONEY, trim: TRIM, sign: board(k, 0), w: 4.5, h: 2.7, y: 5.7, frame: true, seed: 60 });
  logGable(w, D, -26.6, { half: 6.9, eave: 4.7, apex: 12.2, ground: SIDING, log: HONEY, trim: TRIM, sign: board(k, 1), w: 4.5, h: 2.7, y: 5.7, frame: true, seed: 70 });
  logGable(w, D, 20.8, { half: 6.6, eave: 4.6, apex: 11.6, v: 0.8, ground: ORANGE, log: HONEY, trim: 0xb98a58, sign: bass(k), w: 4.3, h: 3.05, y: 5.4, seed: 80 });
  // trees in tubs by the shop's gable, flags on the two others
  for (const u of [18.2, 23.4]) { const [x, z] = D.g(u, 1.5); plain.post(x, z, 0.36, 0, 0.72, 0x2c2a2a, 10, 0.5); for (let i = 0; i < 4; i++) k.plain.post(x, z, 0.62 - i * 0.12, 0.9 + i * 0.5, 1.5 + i * 0.5, [0x4f7038, 0x587a3e, 0x486832, 0x5f8244][i], 8, 0.3 - i * 0.07); b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 2.4, true); }
  for (const u of [-41.5, -26.6]) flagpole(k, D, u, 1.6, 12.2, 3.6, 1.7);
  for (const u of [-34, -17.6, 12.4]) hangCell(k.art, lodgeWin(k, Math.round(Math.abs(u))), D, u, 1.5, 3.2, 1.92, 0.06);
  for (const u of [-48.6, -34, -17.6, 12.4]) lantern(k, D, u, 4.3, 0.45);
  yield 'silverton gables';
}

/** The long roof for the cars: piers of stone where the drive leaves room, trusses, bowls of amber light. */
function* cover(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const [half, eave, apex, v1] = [9.4, 4.78, 7.75, 30.6];
  const g = (apex - eave) / half;
  saddle(k, D, 0, { half, eave, apex, v1, v0: 0.4, tile: SAGE, trim: TRIM, under: BOARDS, thick: 0.55 });
  const S = 7.4;
  for (const s of [-1, 1]) {
    for (const [v, i] of [[1.4, 0], [29, 1]] as const) {
      pier(b, plain, D, s * S, v, i ? 1.7 : 1.3, i ? 1.35 : 1.05, 2.7, STONES, 90 + s + i * 4);
      beam(plain, D, [s * S, 2.7, v], [s * S, 5.1, v], 0.3, HONEY, 9);
      lantern(k, D, s * S, 2.1, v + (i ? 0.95 : 0.75), 1.1);
      for (const t of i ? [-1] : [1]) beam(plain, D, [s * S, 3.7, v], [s * S, 5.2, v + t * 1.7], 0.15, HONEY);
    }
    beam(plain, D, [s * S, 5.2, 0.4], [s * S, 5.2, v1 - 0.6], 0.27, HONEY, 8);
    for (let v = 1.4; v < 29; v += 2.3) beam(plain, D, [s * S, 5.2, v], [0, apex - 0.16, v], 0.1, LOG, 5);
    // the boards along the eave say where the car goes
    const E = D.turn(s * half, 0, s > 0 ? 1 : 3);
    for (const v of [6, 12.5, 19, 25.5]) { const u = s > 0 ? -v : v; box(plain, E, u - 0.95, u + 0.95, eave + 0.04, eave + 0.52, 0, 0.06, 0x3a1410, false); hangCell(k.art, once(k, 'valet', 96, 24, (q, x, y) => { fill(q, '#b0241c', 0, 0, x, y); type(q, '• VALET •', x / 2, y / 2, x * 0.86, y * 0.62, { color: '#fff2d8' }); }), E, u, eave + 0.07, 1.76, 0.42, 0.08); }
  }
  for (const v of [1.4, 8.3, 15.2, 22.1, 29]) truss(plain, D, 0, S, v, 5.2, apex - 0.1, 0.2, HONEY);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const [u, v] = [s * 3.8, 4.4 + i * 5.3];
    const [x, z] = D.g(u, v);
    k.lamp.post(x, z, 0.3, 4.82, 5.24, 0xffb95c, 12, 0.72);
    k.metal.post(x, z, 0.75, 5.24, 5.31, 0x5a3a24, 12);
    k.metal.post(x, z, 0.03, 5.3, apex - 3.8 * g, 0x3a2a20, 5);
  }
  // its front: boards above a bent beam, the firs in the middle
  gableWall(k.boards, D, 0, v1 - 0.7, half - 0.6, eave + 0.2, apex - 0.02, SIDING, 6.4);
  const bow = arc(0, 4.2, S, 1.9, 0.52, Math.PI - 0.52, 10);
  for (let i = 1; i < bow.length; i++) beam(plain, D, [bow[i - 1][0], bow[i - 1][1], v1 - 0.6], [bow[i][0], bow[i][1], v1 - 0.6], 0.2, HONEY);
  hangCell(k.art, k.art.cell(110, 60, (q, x, y, dark) => { firs(q, x / 2, y * 0.95, y * 0.82, dark ? '#ffe9b8' : '#f0e4c4'); }), D, 0, 6.5, 1.7, 0.93, v1 - 0.6);
  solid(b, D, -half, half, 0.4, v1, eave, apex);
  for (const v of [8, 21]) { const [x, z] = D.g(0, v); b.light(0xffc070, 6, 20, x, 4.9, z, 0); }
  yield 'silverton cover';
}

// ---- the restaurants' side, the casino's walls and roofs

function* west(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const F = new Frame(X(-1072.5), Z(8163.85), yawOf([-0.0195, 0.9998]));
  const [a, c] = [-36.3, 43.52];
  ledge(plain, F, -43.5, c, 0, 1, 0.02, STONES, { w: 0.8, seed: 31, cap: 0xa58a74 });
  wall(lit, F, -43.5, 0, c, 0, 0, 5.4, CREAM);
  wall(k.boards, F, -43.5, 0, c, 0, 5.4, W.top, SIDING);
  box(plain, F, -43.5, c, W.top, W.top + 0.35, -0.4, 0.3, TRIM);
  lean(k, F, a, c, [9.7, 3.75], [0, 7.4], { tile: SAGE, trim: TRIM, under: BOARDS, thick: 0.3, hips: [3.6, 0] });
  end(k.boards, F, c, [9.4, 3.8], [0, 7.4], SIDING, 1);
  beam(plain, F, [a + 0.5, 3.72, 8.5], [c - 0.2, 3.72, 8.5], 0.2, HONEY);
  const n = 11;
  for (let i = 0; i <= n; i++) { const u = a + 1.4 + ((c - a - 2.6) * i) / n; post(w, F, u, 8.5, 3.7, HONEY, 100 + i); if (i < n) for (let q = 1; q < 3; q++) beam(plain, F, [u + (q * (c - a - 2.6)) / n / 3, 3.92, 8.5], [u + (q * (c - a - 2.6)) / n / 3, 6.9, 0.3], 0.08, LOG, 5); }
  for (let i = 0; i < 10; i++) { const u = -31 + i * 7.6; hangCell(k.art, lodgeWin(k, i), F, u, 1.3, 3.6, 2.16, 0.06); box(plain, F, u - 2, u + 2, 1.12, 1.3, 0, 0.16, HONEY); lantern(k, F, u + 3.8, 2.8, 0.4, 0.9); }
  for (const [u, i] of [[-13.4, 2], [25.4, 3]] as const) {
    // small gables that stand on the long roof, one for a restaurant, one for the big tank
    saddle(k, F, u, { half: 4.6, eave: 4, apex: 8.7, v1: 10.5, v0: 1.6, tile: SAGE, trim: TRIM, under: 0xd2c39c, thick: 0.34 });
    gableWall(k.boards, F, u, 9.4, 4.1, 4.5, 8.6, SIDING, 4.1);
    hangCell(k.art, board(k, i), F, u, 4.55, 3.1, 1.9, 9.5);
    for (const s of [-1, 1]) beam(plain, F, [u + s * 4.3, 4.2, 10], [u, 8.5, 10], 0.15, HONEY);
    beam(plain, F, [u - 4, 4.35, 9.7], [u + 4, 4.35, 9.7], 0.16, HONEY);
    solid(b, F, u - 4.6, u + 4.6, 4, 10.5, 4, 7.6);
  }
  // chairs on the porch, in the shade
  for (const [i, u] of [-27, -24.6, -8.4, -6, 6, 8.4, 14.4, 32.4, 34.8].entries()) rocker(w, F, u, 2.2, (i % 2 ? -0.2 : 0.2) + 0.05 * (i % 3), i % 3 ? 0x7a4c2c : 0x8f5c34);
  solid(b, F, a, c, 0, 9.7, 3.9, 5.2);
  yield 'silverton porch';
}

function* casino(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const ring = plan(W.casino);
  footprintColliders(b, ring, 0, W.top);
  // (the flat roof ends behind the slope over the slanted front)
  plain.flat([...ring.slice(1, -1), [X(-957.4), Z(8208.6)], [X(-1011.4), Z(8148.4)]], W.top - 0.4, true, 0xe9e8e4);
  // the plain sides: stone, cream, a band of boards, a cap
  for (const [i, { F, l }] of sides(ring).entries()) {
    if (i === ring.length - 1 || i === 1) continue; // (the slanted front and the porch have walls of their own)
    const h = l / 2;
    box(plain, F, -h, h, 0, 1, 0, 0.12, STONES[i % 5], false);
    wall(lit, F, -h, 0, h, 0, 0, 7.6, CREAM);
    wall(k.boards, F, -h, 0, h, 0, 7.6, W.top, SIDING);
    box(plain, F, -h - 0.1, h + 0.1, W.top, W.top + 0.35, -0.4, 0.3, TRIM);
    box(plain, F, -h, h, 7.5, 7.7, 0, 0.12, HONEY, false);
    for (let u = -h + 6; u < h - 3; u += 9) { box(lit, F, u - 0.4, u + 0.4, 0, 7.5, 0, 0.22, CREAM, false); if (l > 20 && Math.round(u) % 2) k.lamp.box(...F.p(u + 4.5, 5.6, 0.2), 0.4, 0.2, 0.3, F.yaw, 0xffd9a0); }
  }
  // a shut steel gate at the back where the trucks come
  for (const [x, z] of [[-1052, 8075.4], [-985, 8058.4]] as const) { const N = new Frame(X(x), Z(z), Math.PI); box(plain, N, -2.6, 2.6, 0, 4, 0, 0.1, 0x8d8a82, false); for (let i = 1; i < 10; i++) box(plain, N, -2.5, 2.5, i * 0.4, i * 0.4 + 0.05, 0.1, 0.14, 0x6f6c66, false); for (const s of [-3, 3]) box(plain, N, s - 0.15, s + 0.15, 0, 1.1, 0.4, 0.7, 0xe0b830, false); }
  yield 'silverton casino';
  // the roof: the grey half over the restaurants, a tower with a green cap over the floor, a box, pipes and machines
  const f = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, c: number): void => box(plain, ROOF, X(x0), X(x1), y0, y1, Z(z0), Z(z1), c, false);
  plain.flat([[X(-1112), Z(8138.6)], [X(-1019), Z(8138.6)], [X(-1019), Z(8154.4)], [X(-1029.4), Z(8163.6)], [X(-1112), Z(8162)]], W.top - 0.3, true, 0xa9aba8);
  for (let x = -1110; x < -1020; x += 3.4) f(x, x + 0.12, 8138.8, x > -1029 ? 8152.6 : 8161.6, W.top - 0.3, W.top - 0.16, 0x8f918e);
  f(-1027, -1018, 8124, 8136, W.top - 0.4, 11.6, 0xb9b4a4);
  const T = D.at(0, -52);
  const C = new Frame(X(-975), Z(8140), T.yaw);
  box(k.boards, C, -6.2, 6.2, W.top - 0.5, 13, -6.2, 6.2, SIDING, false);
  for (let q = 0; q < 4; q++) for (const u of [-3.6, 0, 3.6]) hangCell(k.art, pair(k, q + 1), C.turn(0, 0, q), u, 10.8, 2, 1.24, 6.25);
  hip(w, C, -6.2, 6.2, -6.2, 6.2, 13, 3.4, { over: 1.1, tile: COURT, trim: TRIM });
  solid(b, C, -6.2, 6.2, -6.2, 6.2, W.top, 15);
  for (const [x0, x1, z0, z1] of [[-1072, -966, 8122.4, 8123.2], [-1033.4, -1032.6, 8078, 8122], [-1095, -1064, 8096.6, 8097.6], [-1090, -1089, 8097, 8118], [-1022, -1021, 8076, 8096]] as const) f(x0, x1, z0, z1, W.top - 0.2, W.top + 0.5, 0xc8c9c6);
  const zone = (x0: number, x1: number, z0: number, z1: number): P2[] => [[X(x0), Z(z0)], [X(x1), Z(z0)], [X(x1), Z(z1)], [X(x0), Z(z1)]];
  plantRoom(plain, zone(-1064, -968, 8078, 8120), W.top - 0.4, 24, 17, (x, z) => Math.abs(z - Z(8122.8)) > 2 && Math.abs(x - X(-1033)) > 3 && Math.abs(x - X(-1021.5)) > 3);
  plantRoom(plain, zone(-1112, -1070, 8104, 8132), W.top - 0.4, 9, 41);
  yield 'silverton roofs';
}

// ---- the hotel round its court

/** A green strip round a flat roof: from its low edge outside the wall to its upper edge inside. */
function crown(k: Kit, ring: readonly P2[], y0: number, y1: number, tile: number): void {
  const [low, high] = [grown(ring, 0.8), grown(ring, -1.9)];
  for (const [i, { F }] of sides(ring).entries()) {
    const j = (i + 1) % ring.length;
    const [a, c] = F.g(-1, 0)[0] === F.g(1, 0)[0] || Math.hypot(ring[i][0] - F.g(-1, 0)[0], ring[i][1] - F.g(-1, 0)[1]) < Math.hypot(ring[i][0] - F.g(1, 0)[0], ring[i][1] - F.g(1, 0)[1]) ? [i, j] : [j, i];
    const at = (r: readonly P2[], q: number, y: number): P3 => [r[q][0], y, r[q][1]];
    const l = Math.hypot(low[a][0] - low[c][0], low[a][1] - low[c][1]);
    k.roof.quad(at(low, a, y0), at(low, c, y0), at(high, c, y1), at(high, a, y1), tile, 0, l, 0, 3.2);
    k.plain.quad(at(low, a, y0 - 0.3), at(low, c, y0 - 0.3), at(low, c, y0), at(low, a, y0), TRIM);
    k.plain.quad(at(ring, a, y0 - 0.3), at(ring, c, y0 - 0.3), at(low, c, y0 - 0.3), at(low, a, y0 - 0.3), BOARDS);
    k.plain.quad(at(high, c, y0), at(high, a, y0), at(high, a, y1), at(high, c, y1), 0xb8b4a8);
  }
}

function* hotel(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const ring = plan(W.hotel);
  const h = W.floor;
  const top = W.floors * h;
  footprintColliders(b, ring, 0, top + 1);
  plain.flat(ring, top + 0.6, true, 0xd9d3c4);
  crown(k, ring, top, W.crown, COURT);
  let n = 0;
  for (const [i, { F, l }] of sides(ring).entries()) {
    const q = l / 2;
    const [mx, mz] = [F.x + O.x, F.z + O.z];
    const inner = mx > -938.6 && mx < -884 && mz > 8098 && mz < 8146 && l > 30;
    wall(lit, F, -q, 0, q, 0, 0, inner ? h : 1.1, inner ? 0xb89c78 : 0x9a7a62);
    wall(k.boards, F, -q, 0, q, 0, inner ? h : 1.1, top, inner ? 0xc2a680 : 0x96694c);
    const bays = Math.round(l / (inner ? 4 : 4.3));
    const step = l / bays;
    for (let j = 0; j < bays; j++) for (let y = 0; y < W.floors; y++) {
      const u = -q + (j + 0.5) * step;
      n++;
      if (inner) hangCell(k.art, y ? room(k, n * 7 + j) : pair(k, n * 3 + j), F, u, y * h + (y ? 0.08 : 0.9), y ? 3.7 : 2.6, y ? 2.3 : 1.6, 0.05);
      else hangCell(k.art, pair(k, n * 3 + j * 2), F, u, y * h + 0.95, 2.3, 1.42, 0.05);
    }
    if (!inner) { for (let y = 1; y < W.floors; y++) box(plain, F, -q, q, y * h - 0.1, y * h + 0.1, 0, 0.1, DARK, false); for (const u of [-q + 0.2, q - 0.2]) box(plain, F, u - 0.2, u + 0.2, 0, top, 0, 0.16, DARK, false); continue; }
    // the galleries of dark wood
    for (let y = 1; y <= W.floors; y++) box(plain, F, -q + (i % 2 ? 0 : 1.7), q - 0.02, y * h - 0.24, y * h, 0, 1.7, y === W.floors ? DARK : 0x6a4632);
    for (let j = 0; j <= bays; j++) { const u = Math.max(-q + 1.75, Math.min(q - 0.15, -q + j * step)); box(plain, F, u - 0.12, u + 0.12, 0, top, 1.46, 1.7, DARK, false); if (j < bays) for (let y = 1; y < W.floors; y++) { const c = Math.min(q, -q + (j + 1) * step); const a = Math.max(-q + 1.7, -q + j * step); hangCell(k.art, pickets(k), F, (a + c) / 2, y * h, c - a, 1.05, 1.62); if ((j + y) % 3 === 0) k.lamp.box(...F.p((a + c) / 2, y * h + h - 0.34, 0.9), 0.24, 0.1, 0.24, F.yaw, 0xffd89a); } }
    solid(b, F, -q, q, 0, 1.7, h - 0.24, top);
    for (let j = 0; j <= bays; j++) { const [x, z] = F.g(Math.max(-q + 1.75, Math.min(q - 0.15, -q + j * step)), 1.58); b.collider(x - 0.14, x + 0.14, z - 0.14, z + 0.14, 0, h, true); }
  }
  yield 'silverton hotel';
}

/** The Swimmin' Hole: the lagoon between date palms, tents along both sides, the bar with the big screen on its roof, the red script over the way in. */
function* court(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const C = W.court;
  deck(b, [[X(C.x0), Z(C.z0)], [X(C.x1 + 3), Z(C.z0)], [X(C.x1 + 3), Z(C.z1)], [X(C.x0), Z(C.z1)]], 0.03, '#d3b48a', '#a8825e', 2.1);
  pool(b, 'the Swimmin’ Hole', [smooth(plan(W.pool), 4)], { rim: 0xe8d8b8 });
  yield 'silverton pool';
  // the bar: a flat roof on tan posts, beams under it, a second roof higher in the middle, the screen on top
  const B = new Frame(X(-886.4), Z(8121), -Math.PI / 2);
  box(lit, B, -8.4, 8.4, 0, 3.4, -1.4, 0, 0xb08a5c, false);
  for (const [half, v0, v1, y] of [[10.6, -2, 5, 3.4], [6.2, -2, 6, 4.3]] as const) {
    box(plain, B, -half, half, y, y + 0.3, v0, v1, 0xc09a68);
    box(plain, B, -half - 0.12, half + 0.12, y + 0.3, y + 0.5, v0 - 0.1, v1 + 0.12, COURT);
    for (let i = 0; i <= half * 1.6; i++) { const u = -half + 0.2 + (i * (half * 2 - 0.4)) / Math.round(half * 1.6); box(plain, B, u - 0.09, u + 0.09, y - 0.26, y, 0, v1 + 0.3, 0xa87c4c, false); }
  }
  for (const s of [-1, 1]) for (const [u, v, y] of [[10.1, 4.5, 3.4], [5.6, 5.4, 4.3]] as const) { box(lit, B, s * u - 0.3, s * u + 0.3, 0, y - 0.2, v - 0.3, v + 0.3, 0xc09a68, false); solid(b, B, s * u - 0.3, s * u + 0.3, v - 0.3, v + 0.3, 0, y); }
  solid(b, B, -8.4, 8.4, -1.4, 0, 0, 3.4);
  solid(b, B, -10.6, 10.6, -2, 6, 3.4, 4.8);
  counter(w, B, 0, 8, { front: 0x9a7048, top: 0x4a3a30, name: 'THE SWIMMIN’ HOLE', sub: 'POOL BAR', bg: '#7a3a1c', catalog: 'sil-pool', label: 'The Swimmin’ Hole (Silverton)', hint: 'a frozen huckleberry thing, a bucket on ice, a basket of catfish', stools: 7, y: 2.3, v: 1.3 });
  box(plain, B, -4.9, 4.9, 4.9, 10.6, 1.2, 1.7, 0x22201e);
  for (const u of [-3.6, 0, 3.6]) box(plain, B, u - 0.12, u + 0.12, 4.8, 5.1, 1.2, 1.7, 0x3a3634, false);
  hangCell(k.art, k.art.cell(360, 208, (g, x, y, dark) => {
    const s = g.createLinearGradient(0, 0, 0, y); s.addColorStop(0, '#1a2c4a'); s.addColorStop(0.6, '#c05a3a'); s.addColorStop(1, '#f0b060'); g.fillStyle = s; g.fillRect(0, 0, x, y);
    g.fillStyle = '#2a1c26'; g.beginPath(); g.moveTo(0, y * 0.78); for (let i = 0; i <= 9; i++) g.lineTo((i * x) / 9, y * (0.72 - 0.16 * Math.abs(Math.sin(i * 2.3)))); g.lineTo(x, y); g.lineTo(0, y); g.fill();
    firs(g, x / 2, y * 0.4, y * 0.27, '#ffffff'); type(g, 'SILVERTON', x / 2, y * 0.55, x * 0.72, y * 0.2, { color: '#ffffff', font: "Georgia, 'Times New Roman', serif" }); script(g, 'Casino • Lodge • Las Vegas', x / 2, y * 0.75, x * 0.7, y * 0.12, '#ffe9c0');
    if (!dark) fill(g, 'rgba(200,206,214,0.14)', 0, 0, x, y);
  }), B, 0, 5.2, 9.3, 5.2, 1.74);
  yield 'silverton pool bar';
  // tents with white cloth, a bed in each
  const beds: [number, number, number, boolean][] = [];
  for (const [z, yaw] of [[8104.2, 0], [8138.4, Math.PI]] as const) for (let i = 0; i < 5; i++) {
    const x = -927 + i * 6.6;
    const T = new Frame(X(x), Z(z), yaw);
    for (const [u, v] of [[-1.8, -1.5], [1.8, -1.5], [-1.8, 1.5], [1.8, 1.5]] as const) { box(plain, T, u - 0.07, u + 0.07, 0, 2.5, v - 0.07, v + 0.07, 0x8a6844, false); for (let j = 0; j < 3; j++) box(k.plain, T, u - Math.sign(u) * (0.1 + j * 0.13) - 0.06, u - Math.sign(u) * (0.1 + j * 0.13) + 0.06, 0.06, 2.45, v - 0.05 - (j % 2) * 0.05, v + 0.03, j % 2 ? 0xe9e4d8 : 0xf4f0e6, false); solid(b, T, u - 0.12, u + 0.12, v - 0.12, v + 0.12, 0, 2.4); }
    wall(k.plain, T, 1.7, -1.46, -1.7, -1.46, 0.05, 2.45, 0xe6e0d2);
    wall(k.plain, T, -1.7, -1.44, 1.7, -1.44, 0.05, 2.45, 0xf0ebdf);
    box(plain, T, -2.1, 2.1, 2.5, 2.7, -1.8, 1.8, i % 2 ? COURT : 0x89a79a);
    box(k.plain, T, -1.1, 1.1, 0.18, 0.44, -1.2, 0.5, 0xf2eee4);
    for (const u of [-0.6, 0, 0.6]) box(k.plain, T, u - 0.26, u + 0.26, 0.44, 0.78, -1.2, -0.96, [0xc06a3a, 0xe8dcc0, 0x5a8a86][i % 3], false);
    const [sx, sz] = T.g(0, 0);
    b.seat({ kind: 'lounger', x: sx, y: 0, z: sz, h: 0.44, yaw, furniture: true, reach: 1.8 });
  }
  for (const [x, z, yaw, over] of [[-930.4, 8109.6, Math.PI / 2, true], [-930.4, 8132.6, Math.PI / 2, true], [-921.6, 8110.6, 0, false], [-913.4, 8106.2, 0, true], [-904.6, 8106, 0, false], [-921.4, 8130, Math.PI, true], [-905, 8135, Math.PI, true], [-913.2, 8134.4, Math.PI, false]] as const) beds.push([X(x), Z(z), yaw, over]);
  loungers(w, beds, 0xf0ece2, 0xf4f0e6);
  // the script over the way in from the hotel, a wooden gate; it reads from the rooms' side
  const G = new Frame(X(-931.6), Z(8121), -Math.PI / 2);
  for (const s of [-1, 1]) { box(plain, G, s * 5.4 - 0.2, s * 5.4 + 0.2, 0, 3.4, -0.2, 0.2, 0x3a2418, false); solid(b, G, s * 5.4 - 0.22, s * 5.4 + 0.22, -0.22, 0.22, 0, 3.4); }
  box(plain, G, -5.9, 5.9, 3.1, 3.45, -0.24, 0.24, 0x3a2418);
  for (const [Q, v] of [[G, 0.1], [G.turn(0, 0, 2), 0.1]] as const) raised(k, Q, words('The Swimmin’ Hole', HAND_FONT, 9.6, 1.45), 0, 4.2, v, 0.1, 0xff5a34, 0x4a1c12, k.glow);
  // the fence to the parking, open in its south half; lamps
  const o = { h: 1.7, gap: 0.17, bar: 0.03, c: 0x3a2a20 };
  fence(b, k.metal, [[X(-882.6), Z(8099.4)], [X(-882.6), Z(8110)]], o);
  fence(b, k.metal, [[X(-882.6), Z(8132)], [X(-882.6), Z(8135)]], o);
  fence(b, k.metal, [[X(-882.6), Z(8138.6)], [X(-882.6), Z(8144.6)]], o);
  hangCell(k.art, k.art.cell(100, 60, (g, x, y) => { fill(g, '#3a2418', 0, 0, x, y); type(g, 'POOL', x / 2, y * 0.36, x * 0.7, y * 0.38, { color: '#ffcf7a' }); type(g, 'NO GLASS  NO DOGS', x / 2, y * 0.74, x * 0.8, y * 0.16, { color: '#f0e4cc' }); }), new Frame(X(-882.5), Z(8133.5), Math.PI / 2), 0, 1, 1.3, 0.78, 0.02);
  for (const [x, z] of [[-929.6, 8104], [-929.6, 8138.6], [-897, 8106], [-897, 8136.4]] as const) { k.metal.post(X(x), Z(z), 0.06, 0, 4.2, 0x2e2622, 6); k.metal.post(X(x), Z(z), 0.42, 4.3, 4.4, 0x2e2622, 10, 0.1); k.lamp.post(X(x), Z(z), 0.13, 4.02, 4.3, 0xffd890, 8); b.collider(X(x) - 0.15, X(x) + 0.15, Z(z) - 0.15, Z(z) + 0.15, 0, 4.3); }
  yield* w.lay({ up: { glow: 0xffd093, night: 0.3, y: 0, reach: 4 }, night: 0.2 });
  yield 'silverton court';
}

// ---- the shop

/** One side of the shop: stone below, a low roof on piers, a band of windows, the big eave over it. */
function shopWall(w: Works, F: Frame, l: number, seed: number, porch = true): void {
  const { k, lit, plain } = w;
  const h = l / 2;
  ledge(plain, F, -h, h, 0, 0.95, 0.02, STONES, { w: 0.75, seed, cap: 0xa58a74 });
  wall(lit, F, -h, 0, h, 0, 0, porch ? 4.4 : W.shopEave, CREAM);
  if (porch) {
    lean(k, F, -h, h, [2.7, 3.05], [0, 4.45], { tile: SAGE, trim: RUST, under: BOARDS, thick: 0.22 });
    beam(plain, F, [-h, 3.02, 2.1], [h, 3.02, 2.1], 0.15, 0xb0622c);
    const n = Math.max(1, Math.round((l - 1.4) / 5.8));
    for (let i = 0; i <= n; i++) { const u = -h + 0.7 + ((l - 1.4) * i) / n; pier(w.b, plain, F, u, 2.1, 1, 0.8, 1.9, STONES, seed + i); beam(plain, F, [u, 1.9, 2.1], [u, 3, 2.1], 0.17, 0xb0622c); }
    solid(w.b, F, -h, h, 0, 2.7, 3.05, 4.6);
    wall(plain, F, -h, 0, h, 0, 4.4, W.shopEave + 0.2, 0x5a2f1e);
    const m = Math.max(1, Math.round(l / 3));
    for (let i = 0; i < m; i++) hangCell(k.art, shopWin(k, i + seed), F, -h + (l * (i + 0.5)) / m, 4.75, Math.min(2.7, l / m - 0.3), 1.58, 0.05);
  }
  beam(plain, F, [-h, W.shopEave - 0.1, 0.2], [h, W.shopEave - 0.1, 0.2], 0.18, 0xb0622c);
}

function* shop(w: Works): Generator<string> {
  const { b, k, lit, plain } = w;
  const ring = plan(W.bass);
  const flat = plan(W.flat);
  // (the porch in the south is inside the map's line: he walks on it)
  footprintColliders(b, plan(W.bass.map(([x, z]): P2 => [x, z > 8288 ? 8281.9 : z])), 0, W.shopEave);
  footprintColliders(b, [...flat, [X(-857), Z(8187)], [X(-938), Z(8187)]], W.shopEave, W.shopTop);
  const S = sides(ring);
  for (const i of [6, 10, 11, 12]) shopWall(w, S[i].F, S[i].l, 120 + i * 9);
  shopWall(w, S[5].F, S[5].l, 190);
  // (the yard's sides, the north-east wing, the back: plain)
  for (const i of [1, 2, 3, 4]) shopWall(w, S[i].F, S[i].l, 200 + i, false);
  const [, last] = [S[0], S[13]];
  wall(lit, S[0].F, -S[0].l / 2, 0, S[0].l / 2, 0, 0, 9, CREAM);
  wall(k.boards, S[0].F, -S[0].l / 2, 0, S[0].l / 2, 0, 9, W.shopTop + 0.3, 0x6e4630);
  for (let u = -36; u < 40; u += 9) box(lit, S[0].F, u - 0.4, u + 0.4, 0, 9, 0, 0.24, CREAM, false);
  // (over the casino's hall: the slope's own end)
  void last;
  yield 'bass pro walls';
  // the slopes: their low edge a step outside the walls, their upper one the edge of the flat roof
  const low = grown(ring, 1.1);
  const [y0, y1] = [W.shopEave, W.shopTop];
  const face = (a: number, c: number, q: P2, r: P2): void => {
    const [p, s] = [low[a], low[c]];
    slope(k.roof, ROOF, [[p[0], y0 + 0.24, p[1]], [s[0], y0 + 0.24, s[1]]], [[q[0], y1, q[1]], [r[0], y1, r[1]]], SAGE);
    k.plain.quad([p[0], y0, p[1]], [s[0], y0, s[1]], [s[0], y0 + 0.24, s[1]], [p[0], y0 + 0.24, p[1]], RUST);
    const [m, n] = [ring[a], ring[c]];
    k.plain.quad([m[0], y0, m[1]], [n[0], y0, n[1]], [s[0], y0, s[1]], [p[0], y0, p[1]], BOARDS);
  };
  const [Q0, Q1, Q2, Q3, Q4, Q5] = flat;
  face(13, 12, Q0, Q1);
  face(12, 11, Q1, Q2);
  slope(k.roof, ROOF, [[low[11][0], y0 + 0.24, low[11][1]], [low[6][0], y0 + 0.24, low[6][1]]], [[Q2[0], y1, Q2[1]], [Q3[0], y1, Q3[1]]], SAGE);
  for (const [a, c] of [[11, 10], [7, 6]] as const) { k.plain.quad([low[a][0], y0, low[a][1]], [low[c][0], y0, low[c][1]], [low[c][0], y0 + 0.24, low[c][1]], [low[a][0], y0 + 0.24, low[a][1]], RUST); k.plain.quad([ring[a][0], y0, ring[a][1]], [ring[c][0], y0, ring[c][1]], [low[c][0], y0, low[c][1]], [low[a][0], y0, low[a][1]], BOARDS); }
  face(6, 5, Q3, Q4);
  face(5, 4, Q4, Q5);
  // the end of the slanted slope over the hall, the inner lip, the white middle with its skylights
  const endWall = (p: P2, q: P2, h0: number, h1: number, h2: number): void => { k.boards.quad([p[0], h0, p[1]], [q[0], h0, q[1]], [q[0], h2, q[1]], [p[0], h1, p[1]], 0x8a4c3a, 0, Math.hypot(q[0] - p[0], q[1] - p[1]), h0, h2); };
  endWall(Q0, low[13], 6, y1, y0 + 0.3);
  endWall([X(-939), Z(8185.7)], Q0, 6, y1, y1);
  const inner: P2[] = [Q0, Q1, Q2, Q3, Q4, Q5];
  for (let i = 1; i < inner.length; i++) k.plain.quad([inner[i][0], y1 - 0.6, inner[i][1]], [inner[i - 1][0], y1 - 0.6, inner[i - 1][1]], [inner[i - 1][0], y1, inner[i - 1][1]], [inner[i][0], y1, inner[i][1]], TRIM);
  plain.flat([...flat, [X(-857), Z(8187)], [X(-938), Z(8187)]], y1 - 0.5, true, 0xefeeea);
  const on = (x0: number, x1: number, z0: number, z1: number, h: number, c: number): void => box(plain, ROOF, X(x0), X(x1), y1 - 0.5, y1 - 0.5 + h, Z(z0), Z(z1), c, false);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const [x, z] = [-935 + i * 8.7 + (j % 2) * 1.2, 8191 + j * 7.8]; if (x > -890 && x < -864) continue; const edge = x < -910 && z > 8201.9 + (x + 948) * 1.126 - 2.5; if (edge || (x > -858 && z < 8237) || x > -825 || z > 8256) continue; on(x, x + 1.3, z, z + 1.3, 0.5, 0x6c7478); }
  plantRoom(plain, [[X(-905), Z(8190)], [X(-890), Z(8190)], [X(-890), Z(8256)], [X(-905), Z(8256)]], y1 - 0.5, 5, 71);
  // the long ridge over the middle
  const M = new Frame(X(-877), Z(8258), 0);
  saddle(k, M, 0, { half: 10.6, eave: y1 + 0.2, apex: W.shopRidge, v1: 0.6, v0: -62.6, tile: SAGE, trim: RUST, under: BOARDS, both: true });
  gableWall(k.boards, M, 0, 0, 10, y1 + 0.3, W.shopRidge, 0x8a4c3a, y1 - 0.5);
  gableWall(k.boards, M.turn(0, -62, 2), 0, 0, 10, y1 + 0.3, W.shopRidge, 0x8a4c3a, y1 - 0.5);
  for (const s of [-1, 1]) wall(k.boards, M.turn(s * 10, 0, s > 0 ? 1 : 3), s > 0 ? 0 : -62, 0, s > 0 ? 62 : 0, 0, y1 - 0.5, y1 + 0.4, 0x8a4c3a);
  // the north-east wing
  const N = new Frame(X(-846), Z(8170.6), Math.PI);
  saddle(k, N, 0, { half: 10.7, eave: y0, apex: 12.2, v1: 1.1, v0: -64, tile: SAGE, trim: RUST, under: BOARDS });
  gableWall(k.boards, N, 0, 0.02, 9.4, y0 + 0.5, 12.1, 0x8a4c3a, y0 - 0.1);
  solid(b, N, -9.4, 9.4, -60, 0, y0, 11);
  wall(k.boards, new Frame(X(-855.4), Z(8210), -Math.PI / 2), -23.5, 0, 24, 0, 6, y1, 0x8a4c3a);
  // small vents in the slopes
  const south = new Frame(0, Z(8277.5), 0);
  for (const x of [-908, -902, -842, -834]) dormer(k, south, X(x), 8.4, -6.2, 1.5, 1.2, 4, SAGE, RUST, 0x5a2f1e);
  const slant = S[12].F;
  for (const u of [-10, 10]) dormer(k, slant, u, 9, -8.4, 1.9, 1.5, 5, SAGE, RUST, 0x5a2f1e);
  yield 'bass pro roofs';
}

/** The shop's south front: a porch, a gable over the bridge, Outdoor World on logs, five gables, two chimneys. */
function* outdoorWorld(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const F = new Frame(X(W.shopFront.x), Z(W.shopFront.z), 0);
  const red = 0xb0622c;
  // the wall behind the porch and its windows
  logs(plain, F, -24.8, 24.8, 0.9, 4.9, -7.3, DARKS, { seed: 5 });
  ledge(plain, F, -24.8, 24.8, 0, 0.95, -7.2, STONES, { seed: 6, cap: 0xa58a74 });
  for (const s of [-1, 1]) { const E = F.turn(s * 24.9, 0, s > 0 ? 1 : 3); wall(w.lit, E, s > 0 ? 7.2 : -11.6, 0, s > 0 ? 11.6 : -7.2, 0, 0, 5.2, CREAM); }
  for (const u of [-19.8, -14.2, -8.6, 8.6, 20.4]) { hangCell(k.art, lodgeWin(k, Math.round(u + 30)), F, u, 1.25, 3.6, 2.2, -7); box(plain, F, u - 1.95, u + 1.95, 1.08, 1.24, -7.1, -6.9, red); }
  // the doors, shut, and the sign that hangs on them
  box(plain, F, -2.5, 2.5, 0, 3.4, -7.1, -6.95, red);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) box(plain, F, s * 1.18 - 1.08 + i * 0.36, s * 1.18 - 0.76 + i * 0.36, 0.05, 2.95, -6.95, -6.9, DARKS[i % 4], false); for (const y of [0.5, 1.5, 2.5]) box(plain, F, s * 1.18 - 1.1, s * 1.18 + 1.1, y, y + 0.2, -6.9, -6.84, 0x2a1a12, false); }
  hangCell(k.art, k.art.cell(210, 110, (g, x, y) => { fill(g, '#d8c39a', 0, 0, x, y); g.strokeStyle = '#5a3018'; g.lineWidth = 7; g.strokeRect(5, 5, x - 10, y - 10); script(g, 'Gone fishin’', x / 2, y * 0.38, x * 0.84, y * 0.36, '#8a1f18'); type(g, 'BACK WHEN THEY STOP BITING', x / 2, y * 0.73, x * 0.8, y * 0.12, { color: '#3a2414' }); }), F, 0, 1.3, 1.9, 1, -6.8);
  counter(w, F, 14.6, 4.4, { front: 0x7a4526, top: 0x4a2c1c, name: 'BAIT & SNACKS', sub: 'WORMS IN FRONT, FUDGE BEHIND', bg: '#1d5c3c', catalog: 'sil-bait', label: 'Bait & Snacks (Bass Pro Shops)', hint: 'a cup of nightcrawlers, huckleberry fudge, jerky', y: 2.35, v: -6.1 });
  // the porch roof on its posts
  lean(k, F, -25.4, 25.4, [0.5, 3.35], [-7.2, 5.3], { tile: SAGE, trim: RUST, under: BOARDS, thick: 0.26 });
  for (const s of [-1, 1] as const) end(k.boards, F, s * 25.3, [0.4, 3.4], [-7.2, 5.4], ORANGE, s);
  beam(plain, F, [-25, 3.3, -0.3], [25, 3.3, -0.3], 0.19, red);
  for (const u of [-24.4, -18.6, -12.8, 12.8, 18.6, 24.4]) post(w, F, u, -0.3, 3.3, red, 300 + Math.round(u), 0.9);
  solid(b, F, -25.4, 25.4, -7.2, 0.5, 3.35, 5.2);
  yield 'outdoor world porch';
  // the gable over the bridge
  const [half, eave, apex] = [7.6, 3.75, 6.9];
  saddle(k, F, 0, { half, eave, apex, v1: 2.2, v0: -7, tile: SAGE, trim: RUST, under: BOARDS, thick: 0.4 });
  truss(plain, F, 0, 6, 1.5, 4.5, apex - 0.2, 0.22, red);
  for (const s of [-1, 1]) { pier(b, plain, F, s * 5.6, 0.9, 1.5, 1.2, 2.3, STONES, 330 + s); beam(plain, F, [s * 5.6, 2.3, 0.9], [s * 5.6, 4.7, 0.9], 0.27, red, 9); beam(plain, F, [s * 7.4, 3.9, 1.7], [0, apex - 0.15, 1.7], 0.2, red); lantern(k, F, s * 5.6, 2.9, 1.65, 1.3); }
  hangCell(k.art, k.art.cell(420, 60, (g, x, y) => { g.fillStyle = '#8a1c1c'; g.beginPath(); g.moveTo(0, y * 0.62); g.quadraticCurveTo(x / 2, -y * 0.5, x, y * 0.62); g.lineTo(x - 14, y * 0.98); g.quadraticCurveTo(x / 2, -y * 0.02, 14, y * 0.98); g.closePath(); g.fill(); g.font = `bold ${y * 0.27}px Georgia, serif`; g.fillStyle = '#ffeccc'; g.textAlign = 'center'; const t = 'NEVADA’S GREAT AMERICAN OUTDOOR STORE'; for (let i = 0; i < t.length; i++) { const u = (i + 0.5) / t.length - 0.5; g.save(); g.translate(x / 2 + u * x * 0.84, y * (0.27 + u * u * 1.5)); g.rotate(u * 0.33); g.fillText(t[i], 0, y * 0.12); g.restore(); } }), F, 0, 4.75, 7.4, 1.06, 1.75);
  solid(b, F, -half, half, -7, 2.2, eave, apex - 0.4);
  // the word on its wall of logs
  logs(plain, F, -14.8, 14.8, 5, 11, -6.6, DARKS, { seed: 8 });
  raised(k, F, words('Outdoor World', ROMAN_FONT, 19, 2.5, 0.05, 280), 0, 8.5, -6.4, 0.35, 0xd6c8b4, 0x9a2a1e);
  for (const s of [-1, 1]) { const rack: P3[] = [[0, 9.6, -6], [s * 0.7, 9.9, -5.9], [s * 1.25, 10.6, -5.7], [s * 1.15, 11.3, -5.6]]; for (let i = 1; i < rack.length; i++) beam(plain, F, rack[i - 1], rack[i], 0.09 - i * 0.015, 0xe6dcc4, 5); for (const [a, c] of [[1, [s * 0.75, 10.7, -5.7]], [2, [s * 1.75, 11, -5.6]]] as const) beam(plain, F, rack[a], c as P3, 0.05, 0xe6dcc4, 5); }
  // the roof over it, its ridge along the front; the three gables
  const E = F.turn(17.4, -13.4, 1);
  saddle(k, E, 0, { half: 7.8, eave: 10.6, apex: 15.4, v1: 0.5, v0: -35.3, tile: SAGE, trim: RUST, under: BOARDS, both: true });
  gableWall(k.boards, E, 0, 0, 6.9, 11.1, 15.3, ORANGE, 6);
  gableWall(k.boards, F.turn(-17.4, -13.4, 3), 0, 0, 6.9, 11.1, 15.3, ORANGE, 6);
  for (const s of [-1, 1]) wall(k.boards, F, Math.min(s * 14.8, s * 17.4), -6.7, Math.max(s * 14.8, s * 17.4), -6.7, 5, 11, ORANGE);
  wall(k.boards, F.turn(0, -20.2, 2), -17.4, 0, 17.4, 0, 11, 11.8, ORANGE);
  solid(b, F, -17.4, 17.4, -20.2, -6.6, 6, 13.4);
  for (const u of [-8.8, 0, 8.8]) {
    saddle(k, F, u, { half: 4.7, eave: 10, apex: 13.9, v1: -4.4, v0: -13, tile: SAGE, trim: RUST, under: 0x9a4a28, thick: 0.3 });
    gableWall(k.boards, F, u, -5.6, 4.2, 10.4, 13.8, ORANGE, 10.2);
    hangCell(k.art, once(k, 'attic', 150, 64, (g, x, y, dark) => { g.beginPath(); g.moveTo(0, y); g.lineTo(x / 2, 0); g.lineTo(x, y); g.closePath(); g.clip(); fill(g, dark ? '#ffce7c' : '#33474e', 0, 0, x, y); g.fillStyle = dark ? '#c0752c' : '#1c2a30'; g.fillRect(0, y * 0.7, x, y); }), F, u, 10.45, 5.6, 2.3, -5.5);
    beam(plain, F, [u - 4.2, 10.4, -5.2], [u + 4.2, 10.4, -5.2], 0.18, red);
    beam(plain, F, [u, 10.4, -5.2], [u, 13.6, -5.2], 0.13, red);
    for (const s of [-1, 1]) { beam(plain, F, [u + s * 4.5, 10.2, -4.8], [u, 13.75, -4.8], 0.16, red); beam(plain, F, [u, 10.6, -5.2], [u + s * 2, 12, -5.2], 0.1, red, 5); }
    solid(b, F, u - 4.4, u + 4.4, -13, -4.6, 10, 13);
  }
  flagpole(k, F, 0, -5, 14.1, 6.4, 3.2);
  for (const [u, c, d] of [[-8.8, 0xc23a26, 0xf0c040], [8.8, 0x2a5a9c, 0xe8e4d8]] as const) { pole(k.metal, F.p(u, 14.1, -5), F.p(u, 19.4, -5), 0.05, 0xd8dade, 6); for (const back of [false, true]) { const [p, q]: P3[] = back ? [F.p(u + 2.2, 17.9, -4.8), F.p(u + 0.06, 18, -5)] : [F.p(u + 0.06, 18, -5), F.p(u + 2.2, 17.9, -4.8)]; k.plain.quad(p, q, [q[0], q[1] + 1.3, q[2]], [p[0], p[1] + 1.3, p[2]], c); } k.plain.box(...F.p(u + 1.1, 18.6, -4.85), 0.5, 0.5, 0.06, 0, d, false); }
  for (const s of [-1, 1]) { pier(b, plain, F, s * 15.2, -13.4, 2, 1.8, 5.6, STONES, 350 + s, 12.6); box(plain, F, s * 15.2 - 0.6, s * 15.2 + 0.6, 18.3, 18.9, -14, -12.8, 0x3a3230); }
  yield 'outdoor world roof';
  // the gables at both ends, each with a sign
  for (const [s, c, a, h] of [[-1, bass(k), 5, 3.5], [1, redhead(k), 4, 2.86]] as const) {
    const u = s * 20.6;
    saddle(k, F, u, { half: 6.2, eave: 5, apex: 11.2, v1: -1.6, v0: -16, tile: SAGE, trim: RUST, under: 0x9a4a28, thick: 0.36 });
    gableWall(k.boards, F, u, -3.2, 5.4, 5.7, 11.1, ORANGE, 4.6);
    for (const q of [-1, 1]) { const T = F.turn(u + q * 5.4, -3.2, q > 0 ? 1 : 3); wall(k.boards, T, q > 0 ? 0 : -9, 0, q > 0 ? 9 : 0, 0, 4.6, 6, ORANGE); beam(plain, F, [u + q * 6, 5.2, -2], [u, 11, -2], 0.2, red); beam(plain, F, [u + q * 5, 4.6, -2.9], [u + q * 5, 6, -2.9], 0.18, red); }
    beam(plain, F, [u - 5.4, 4.9, -2.9], [u + 5.4, 4.9, -2.9], 0.2, red);
    beam(plain, F, [u - 2.4, 9, -2.8], [u + 2.4, 9, -2.8], 0.15, red);
    hangCell(k.art, c, F, u, 5.35, a, h, -2.95);
    k.lamp.box(...F.p(u, 9.3, -2), 1.2, 0.1, 0.3, 0, 0xffe0a4);
    solid(b, F, u - 6, u + 6, -16, -1.8, 5, 10);
  }
  // the bridge: planks between two rails of logs, stones and water on both sides, the ram on his red rock
  for (let i = 0; i < 34; i++) box(plain, F, -2.7, 2.7, 0.06, 0.13 + (i % 3) * 0.004, 0.6 + i * 0.32, 0.9 + i * 0.32, [0x7a5a40, 0x866548, 0x6e5038][i % 3], false);
  solid(b, F, -2.7, 2.7, 0.6, 11.5, 0, 0.13, false);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) { const v = 2.4 + i * 1.75; beam(plain, F, [s * 2.7, 0, v], [s * 2.7, 1.2, v], 0.13, 0x6e4a30, 7); if (i) for (const y of [0.5, 1.02]) beam(plain, F, [s * 2.7, y, v - 1.75], [s * 2.7, y, v], 0.09, 0x7a5236, 6); }
    solid(b, F, s * 2.7 - 0.14, s * 2.7 + 0.14, 2.4, 11.2, 0, 1.2);
    pool(b, s < 0 ? 'the trout pond' : 'the catfish pond', [smooth([[s * 3.6, 3], [s * 7, 2.4], [s * 11, 3.4], [s * 13.6, 5.6], [s * 11.4, 8], [s * 7, 8.8], [s * 3.8, 8.2]].map(([u, v]) => F.g(u, v)), 3)], { water: 0x4a8a86, rim: 0x8a7462, y: 0.12 });
    for (let i = 0; i < 17; i++) { const t = (i / 17) * Math.PI * 2; const [u, v] = [s * 8.6 + Math.cos(t) * 6.6, 5.7 + Math.sin(t) * 4.4]; if (Math.abs(u) < 3.7) continue; boulder(null, plain, ...F.g(u, v), 0.5 + chance(i, s, 4) * 0.7, 0.4 + chance(i, s, 5) * 0.8, [0xb08a6c, 0xa07a60, 0xbe9c80, 0x94705a][i % 4], i); solid(b, F, u - 0.5, u + 0.5, v - 0.5, v + 0.5, 0, 0.55, false); }
  }
  const G = F.at(0, 15.4, 0.5);
  boulder(b, plain, G.x, G.z, 2.1, 1, 0xa8543a, 3);
  const [br, y] = [0x5a4632, 1];
  const bronze = k.metal;
  pole(bronze, G.p(-0.75, y + 1.02, 0), G.p(0.6, y + 1.2, 0), 0.36, br, 9, 0.4);
  pole(bronze, G.p(0.5, y + 1.3, 0), G.p(1.15, y + 1.95, 0), 0.3, br, 8, 0.2);
  pole(bronze, G.p(1.05, y + 2, 0), G.p(1.6, y + 1.72, 0), 0.2, br, 7, 0.1);
  for (const [u, v, e] of [[0.55, 0.2, 0.75], [0.5, -0.2, 0.35], [-0.6, 0.2, -0.8], [-0.7, -0.2, -0.45]] as const) pole(bronze, G.p(u, y + 1, v), G.p(e, y - 0.06, v * 1.2), 0.12, br, 6, 0.07);
  for (const s of [-1, 1]) for (let i = 1; i < 10; i++) { const p = (t: number): P3 => { const a = 1.2 + t * 0.6; const r = 0.42 - t * 0.022; return G.p(1 - Math.cos(a) * r - 0.1, y + 2 + Math.sin(a) * r - 0.06, s * (0.18 + t * 0.045)); }; pole(bronze, p(i - 1), p(i), 0.12 - i * 0.008, 0x6e5a40, 6, 0.115 - i * 0.008); }
  yield 'outdoor world bridge';
}

// ---- the plaza, the signs, the ground

function* plaza(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const [fx, fz] = [X(W.fountain.x), Z(W.fountain.z)];
  const A = new Frame(fx, fz, D.yaw);
  // six-sided, a wall of ledgestone round it, jets that are red and blue after dark
  const ring = Array.from({ length: 8 }, (_, i): P2 => { const t = (i / 8) * Math.PI * 2 + 0.39; return A.g(Math.cos(t) * 4.6, Math.sin(t) * 3.3); });
  pool(b, 'the lodge fountain', [ring], { water: 0x6ab0b8, rim: 0xb08a6e, y: 0.42 });
  for (const { F, l } of sides(ring)) { ledge(plain, F, -l / 2 - 0.2, l / 2 + 0.2, 0, 0.44, 0.44, STONES, { w: 0.5, seed: 8 }); solid(b, F, -l / 2, l / 2, -0.1, 0.45, 0, 0.5, false); }
  for (const [i, u] of [-2.4, -1.2, 0, 1.2, 2.4].entries()) { const [x, z] = A.g(u, 0); const h = 1.5 - Math.abs(u) * 0.28; k.lamp.post(x, z, 0.05, 0.42, 0.42 + h, [0xff8a9c, 0xd0e8f4, 0xff7ac0, 0xd0e8f4, 0xff8a9c][i], 6, 0.09); for (let j = 0; j < 6; j++) { const t = j * 1.05; k.lamp.box(x + Math.cos(t) * 0.16, 0.42 + h * (0.92 - (j % 3) * 0.12), z + Math.sin(t) * 0.16, 0.06, 0.16, 0.06, t, 0xe6f2f6, false); } }
  for (const t of [-0.9, 0.9, 2.3, -2.3]) { const [x, z] = A.g(Math.sin(t) * 7.4, Math.cos(t) * 6.2); bench(w, new Frame(x, z, A.yaw + t + Math.PI)); }
  // lamps of iron and amber round the lawn, strings of bulbs between them
  const lamps: P2[] = [];
  for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2 + 0.2; lamps.push([X(W.lawn.x) + Math.cos(t) * (W.lawn.rx + 1.6), Z(W.lawn.z) + Math.sin(t) * (W.lawn.rz + 1.6)]); }
  for (const [x, z] of lamps) { k.metal.post(x, z, 0.16, 0, 0.3, 0x2a2420, 8); k.metal.post(x, z, 0.055, 0.3, 3.5, 0x2a2420, 6); lantern(k, new Frame(x, z, 0), 0, 3.8, 0, 1.4); b.collider(x - 0.17, x + 0.17, z - 0.17, z + 0.17, 0, 4); }
  yield 'silverton plaza';
}
/** A bench of half logs. */
function bench(w: Works, F: Frame): void {
  for (const s of [-0.7, 0.7]) box(w.plain, F, s - 0.12, s + 0.12, 0, 0.4, -0.2, 0.2, 0x6e4a30, false);
  beam(w.plain, F, [-1.05, 0.36, 0], [1.05, 0.36, 0], 0.17, HONEY, 8);
  box(w.plain, F, -1.05, 1.05, 0.42, 0.5, -0.24, 0.24, 0xb98a58, false);
  for (const s of [-0.5, 0.5]) { const [x, z] = F.g(s, 0); w.b.seat({ kind: 'bench', x, y: 0, z, h: 0.5, yaw: F.yaw, furniture: true }); }
}

function* signs(w: Works): Generator<string> {
  const { b, k, plain } = w;
  const P = W.pylon;
  // for the freeway: two pairs of steel legs crossed with bars, the oval in a bent skirt, a screen, the cream board with the name
  const top = arc(0, 27.8, 6.1, 1.5, 0.62, Math.PI - 0.62, 8);
  const cream = k.art.cell(420, 170, (g, x, y, dark) => {
    fill(g, dark ? '#fff0c4' : '#e9dcb8', 0, 0, x, y);
    firs(g, x / 2, y * 0.36, y * 0.32, dark ? '#1f7a4a' : '#2c5a44');
    type(g, 'SILVERTON', x / 2, y * 0.56, x * 0.9, y * 0.35, { color: dark ? '#128a4c' : '#24523c', font: "Georgia, 'Times New Roman', serif" });
    script(g, 'Casino • Lodge', x / 2, y * 0.86, x * 0.66, y * 0.2, '#2a2018');
  });
  const screen = k.art.cell(400, 210, (g, x, y, dark) => {
    fill(g, '#0a0c10', 0, 0, x, y);
    const s = g.createLinearGradient(0, 0, x, y); s.addColorStop(0, '#0b3a5c'); s.addColorStop(1, '#0a8a9a'); g.fillStyle = s; g.fillRect(8, 8, x - 16, y - 16);
    for (let i = 0; i < 12; i++) { g.fillStyle = ['#ffd24a', '#ff8a4a', '#e8f4f8'][i % 3]; const [px, py] = [30 + ((i * 87) % (x - 60)), 30 + ((i * 53) % (y - 60))]; g.beginPath(); g.ellipse(px, py, 9, 5, 0, 0, 7); g.moveTo(px - 8, py); g.lineTo(px - 16, py - 5); g.lineTo(px - 16, py + 5); g.fill(); }
    type(g, 'FREE FISH', x / 2, y * 0.34, x * 0.78, y * 0.27, { color: '#ffffff' });
    type(g, 'TO LOOK AT', x / 2, y * 0.6, x * 0.56, y * 0.15, { color: '#ffe27a' });
    type(g, '117,000 GALLONS. NO CATS IN THE TANK.', x / 2, y * 0.82, x * 0.86, y * 0.09, { color: '#e8f4f8' });
    if (!dark) fill(g, 'rgba(206,210,216,0.16)', 8, 8, x - 16, y - 16);
  });
  const N = new Frame(X(P.x), Z(P.z), 0);
  const steel = 0x6e4028;
  for (const s of [-1, 1]) for (const v of [-1.1, 1.1]) { beam(k.metal, N, [s * 5.4, 0, v], [s * 5, 18, v], 0.24, steel, 6); beam(k.metal, N, [s * 2.2, 0, v], [s * 2.6, 17, v], 0.2, steel, 6); const [x, z] = N.g(s * 3.8, v); b.collider(x - 2, x + 2, z - 0.35, z + 0.35, 0, 18); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const v of [-1.1, 1.1]) { const [a, c] = [i * 4.2 + 0.2, i * 4.2 + 4.2]; beam(k.metal, N, [s * (5.4 - a * 0.022), a, v], [s * (2.2 + c * 0.022), c, v], 0.1, steel, 5); beam(k.metal, N, [s * (2.2 + a * 0.022), a, v], [s * (5.4 - c * 0.022), c, v], 0.1, steel, 5); beam(k.metal, N, [s * 5.3, c, v], [s * 2.3, c, v], 0.12, steel, 5); }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) beam(k.metal, N, [s * 5.2, 4.2 + i * 4.2, -1.1], [s * 5.2, 4.2 + i * 4.2, 1.1], 0.1, steel, 5);
  const skirt: P2[] = [[-6.6, 21.2], [-6.6, 19.6], ...arc(0, 19.6, 6.4, 3.4, Math.PI * 1.06, Math.PI * 1.94, 10), [6.6, 19.6], [6.6, 21.2]];
  plate(plain, N, skirt, 1.4, 0x9a6644, 2.8, 0x7a4c30);
  box(plain, N, -6.1, 6.1, 21.2, 27.8, -1.3, 1.3, 0x3a2c26);
  plate(plain, N, [[-6.1, 27.8], [6.1, 27.8], [6.1, 31.4], ...top.map(([u, y]) => [u * 0.94, y + 3.2] as P2), [-6.1, 31.4]], 1.3, 0xe9dcb8, 2.6, 0xcdbd92);
  for (const Q of [N, N.turn(0, 0, 2)]) {
    hangCell(k.art, bass(k), Q, 0, 16.9, 5.6, 3.95, 1.46);
    hangCell(k.art, screen, Q, 0, 21.6, 11.4, 5.9, 1.36);
    hangCell(k.art, cream, Q, 0, 27.9, 10.6, 4.3, 1.36);
  }
  b.collider(X(P.x) - 6.6, X(P.x) + 6.6, Z(P.z) - 1.4, Z(P.z) + 1.4, 16.4, 32);
  // by Blue Diamond Road: a brown wall with three boards, a wing on bent steel over it, the name standing on that
  const M = new Frame(X(W.sign.x), Z(W.sign.z), -0.62);
  box(plain, M, -6, 6, 0.3, 4.2, -0.6, 0.6, 0x7a4636);
  ledge(plain, M, -6.3, 6.3, 0, 0.5, 0.75, STONES, { seed: 77 });
  plate(plain, M, [[-9.2, 4.2], [7, 5], [7, 5.35], [-9.2, 4.7]], 1.3, 0x8a5240, 2.6, 0x6a3c2e);
  for (const u of [-8.4, -7.6]) beam(k.metal, M, [u + (u < -8 ? -0.3 : 0.4), 0, 0], [-8, 4.4, 0], 0.1, 0xb8babc, 6);
  raised(k, M, words('SILVERTON', SLAB_FONT, 9.4, 1.7, 0.08), 0.4, 6.15, 0.2, 0.5, 0xeef0f0, 0x8a8e90);
  for (const [u, c, a, h] of [[-4.1, bass(k), 2.6, 1.84], [0, screen, 4.2, 2.2], [4.1, board(k, 0), 2.7, 1.66]] as const) { box(plain, M, u - a / 2 - 0.12, u + a / 2 + 0.12, 2.1 - h / 2 - 0.12, 2.1 + h / 2 + 0.12, 0.6, 0.68, 0x3a241c, false); hangCell(k.art, c, M, u, 2.1 - h / 2, a, h, 0.7); }
  hangCell(k.art, k.art.cell(300, 34, (g, x, y) => { script(g, 'Casino', x * 0.18, y / 2, x * 0.3, y * 0.9, '#f4ecd8'); script(g, 'Lodge', x * 0.84, y / 2, x * 0.26, y * 0.9, '#f4ecd8'); }), M, 0, 3.42, 10.6, 0.72, 0.64);
  solid(b, M, -6.3, 6.3, -0.7, 0.8, 0, 5);
  solid(b, M, -9.2, 7, -1.3, 1.3, 4.6, 7);
  yield 'silverton signs';
}

/** The white lines between stalls, the cars in some of them. */
function row(f: Faces, cars: LotCar[], x0: number, x1: number, z0: number, z1: number, yaw: number, seed: number, blocked: Blocked): void {
  const n = Math.floor((x1 - x0) / STALL_W_M);
  for (let i = 0; i <= n; i++) { const x = X(x0 + i * STALL_W_M); f.flat([[x - 0.06, Z(z0)], [x + 0.06, Z(z0)], [x + 0.06, Z(z1)], [x - 0.06, Z(z1)]], 0.012, true, 0xffffff); }
  for (let i = 0; i < n; i++) {
    const [a, c, d] = [chance(i, seed, 1), chance(i, seed, 2), chance(i, seed, 3)];
    if (a > 0.7) continue;
    const [x, z] = [x0 + (i + 0.5) * STALL_W_M, (z0 + z1) / 2 + (d - 0.5) * 0.35];
    if (blocked(x, z, 2.4)) continue;
    cars.push({ x: X(x), z: Z(z), yaw: yaw + (c > 0.82 ? Math.PI : 0) + (d - 0.5) * 0.03, kind: c < KIND_SHARE[0] ? 0 : c < 0.92 ? 1 : 3, color: COLORS[Math.floor(chance(seed, i, 7) * COLORS.length)] });
  }
}

function* grounds(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  const s = (x0: number, x1: number, z0: number, z1: number): P2[] => [[X(x0), Z(z0)], [X(x1), Z(z0)], [X(x1), Z(z1)], [X(x0), Z(z1)]];
  const d = (u0: number, u1: number, v0: number, v1: number): P2[] => [D.g(u0, v0), D.g(u1, v0), D.g(u1, v1), D.g(u0, v1)];
  const [road, walk, stone, soil, lawn, red, mark] = [new Faces(), new Faces(), new Faces(), new Faces(), new Faces(), new Faces(), new Faces()];
  for (const r of [d(L - 2, R + 4, 2.6, 27.2), s(-1128, -1012, 8173.8, 8187.6), s(-1079.4, -1072.6, 8187.6, 8219.6), s(-1072.6, -1018, 8197, 8219.6), s(-1128, -1114, 8164, 8262)]) road.flat(r, PAVED_Y, true, 0xffffff, 0.7);
  road.mesh(b, forecourt(b, '#48484b', '#434346'), false);
  // walks: under the porch, along the front, between the olive trees; slabs of stone on the plaza
  for (const r of [d(L, R + 1, 0, 2.6), s(-1118, -1020, 8163, 8173.8), s(-1113, -1046, 8226.4, 8229.6)]) walk.flat(r, 0.02, true, 0xffffff, 1.6);
  walk.mesh(b, forecourt(b, '#b59d84', '#9c856e'), false);
  stone.flat(d(-9.4, 10.6, 27.2, 53), 0.02, true, 0xffffff, 1.2);
  stone.flat(s(-1047, -1018, 8224, 8231), 0.018, true, 0xffffff, 1.2);
  stone.mesh(b, forecourt(b, '#a89078', '#8c7660'), false);
  const oval = (rx: number, rz: number): P2[] => Array.from({ length: 30 }, (_, i): P2 => { const t = (i / 30) * Math.PI * 2; return [X(W.lawn.x) + Math.cos(t) * rx, Z(W.lawn.z) + Math.sin(t) * rz]; });
  lawn.flat(oval(W.lawn.rx, W.lawn.rz), 0.05, true, 0x4f7d38);
  lawn.mesh(b, forecourt(b, '#577f3b', '#4f7636'), false);
  // the desert between the drives, with its shrubs; the red walks before the shop
  for (const r of [s(-1112.6, -1080.6, 8189, 8226), s(-1071.4, -1021, 8188.6, 8195.6), s(-1112.6, -1050, 8221, 8226.4), s(-1112.6, -1050, 8229.6, 8234)]) soil.flat(r, 0.012, true, 0xffffff, 3);
  soil.mesh(b, forecourt(b, '#ab8d6c', '#a18463'), false);
  red.flat([[X(-932), Z(8281)], [X(-899), Z(8281)], [X(-899), Z(8289.6)], [X(-848), Z(8289.6)], [X(-846), Z(8281)], [X(-808), Z(8290)], [X(-806), Z(8308.6)], [X(-904), Z(8308.6)], [X(-910), Z(8299)], [X(-932), Z(8290.5)]], 0.014, true, 0xffffff, 2.4);
  red.flat(s(-898.6, -848.6, 8281.8, 8289.6), 0.02, true, 0xffffff, 2.4);
  red.mesh(b, forecourt(b, '#a9705c', '#93604e'), false);
  const cars: LotCar[] = [];
  row(mark, cars, -1070.6, -1035, 8198, 8203.2, 0, 5, blocked);
  row(mark, cars, -1067, -1035, 8213.2, 8218.4, Math.PI, 6, blocked);
  mark.mesh(b, forecourt(b, '#e8e6de', '#e8e6de'), false);
  plantLotCars(b, cars);
  yield 'silverton paving';
  const rows: number[] = [];
  const dry = (x: number, z: number): boolean => Math.hypot((x - W.lawn.x) / (W.lawn.rx + 0.8), (z - W.lawn.z) / (W.lawn.rz + 0.8)) > 1;
  // two rows of olive trees with a walk between them
  for (let i = 0; i < 8; i++) for (const z of [8224.4, 8231.6]) rows.push(LEAF, -1104 + i * 7.4, z, 3.9 + chance(i, z, 1) * 0.7);
  // the desert beds: mesquite and shrubs as they come
  for (let i = 0; i < 64; i++) {
    const [x, z] = i < 44 ? [-1111 + chance(i, 1, 8) * 29, 8190.6 + chance(i, 2, 8) * 29] : [-1069.6 + (i - 44) * 2.45, 8190.4 + chance(i, 3, 8) * 3.8];
    rows.push(i % 9 === 0 ? LEAF : SHRUB, x, z, i % 9 === 0 ? 3.8 + chance(i, 4, 8) : 0.5 + chance(i, 5, 8) * 0.5);
  }
  // round the lawn: pines and olives, shrubs under them, gaps for the walks
  for (let i = 0; i < 26; i++) { const t = (i / 26) * Math.PI * 2; const [x, z] = [W.lawn.x + Math.cos(t) * (W.lawn.rx + 4), W.lawn.z + Math.sin(t) * (W.lawn.rz + 4)]; if (z < 8232.4 && x < -1008) continue; rows.push(i % 3 === 0 ? PINE : i % 3 === 1 ? LEAF : SHRUB, x, z, i % 3 === 0 ? 7 + chance(i, 1, 2) * 3 : i % 3 === 1 ? 4.2 : 0.9); }
  // both sides of the plaza, and beside the long roof
  for (const q of [-1, 1]) for (let i = 0; i < 6; i++) { const [x, z] = D.g(q * (12.4 + (i % 2) * 2.6), 30 + i * 3.6); if (dry(x + O.x, z + O.z)) rows.push([PINE, SHRUB, LEAF][i % 3], x + O.x, z + O.z, [8.4, 0.9, 4.4][i % 3]); }
  // a few firs in tubs' stead at the corners of the front
  for (const [u, v, h] of [[-14.6, 1.5, 0.8], [-20, 1.5, 0.7], [-33.8, 1.5, 0.8], [-50.6, 1.5, 0.8], [13, 1.6, 0.7]] as const) { const [x, z] = D.g(u, v); rows.push(SHRUB, x + O.x, z + O.z, h); }
  // the shop's garden: palms, pines and brush among the rocks
  for (const [x, z, h] of [[-912, 8283.6, 9.5], [-906, 8286, 11], [-922, 8286.4, 10], [-838, 8285, 10.6], [-828, 8287.6, 9.4], [-818, 8286.6, 11.2]] as const) rows.push(FAN, x, z, h);
  for (let i = 0; i < 20; i++) { const x = -896 + i * 2.5; if (Math.abs(x + 873.6) < 5.4 || (x > -864 && x < -855)) continue; rows.push(i % 5 === 2 ? LEAF : SHRUB, x, 8299.6 + (i % 3) * 0.9, i % 5 === 2 ? 3.4 : 0.8); }
  for (let i = 0; i < 18; i++) rows.push(i % 6 === 3 ? PINE : SHRUB, -930 + i * 6.8, 8280.2 + (i % 2) * 0.7, i % 6 === 3 ? 7 : 0.85);
  // the court: date palms in round beds
  for (const [x, z] of [[-924.6, 8112.8], [-924.6, 8129.4], [-900.6, 8104.4], [-900.6, 8137.4], [-893.4, 8103.6], [-893.4, 8139.4], [-916.8, 8133.8], [-934.6, 8101.4]] as const) { rows.push(DATE, x, z, 6.6 + chance(x, z, 2) * 1.6); w.plain.post(X(x), Z(z), 1.15, 0, 0.36, 0xc09a68, 14, 1.05); b.collider(X(x) - 0.9, X(x) + 0.9, Z(z) - 0.9, Z(z) + 0.9, 0, 0.36, false); }
  // by the brown sign, and at the pylon's foot
  for (let i = 0; i < 9; i++) { const M = new Frame(W.sign.x, W.sign.z, -0.62); const [x, z] = M.g(-8 + i * 2, i % 2 ? 2.2 : -2.6); rows.push(i % 2 ? SHRUB : i % 4 ? LEAF : FAN, x, z, i % 2 ? 0.7 : i % 4 ? 4 : 9); }
  yield* plant(b, rows, O, blocked);
  // the shop's walk lights: green iron with two white globes
  for (const [x, z] of [[-884, 8306.4], [-863.6, 8306.4], [-900, 8303.4], [-842, 8306.4], [-822, 8305]] as const) { if (blocked(x, z, 0.5)) continue; const [p, q] = [X(x), Z(z)]; k.metal.post(p, q, 0.2, 0, 0.7, 0x1f4a38, 8, 0.12); k.metal.post(p, q, 0.07, 0.7, 4.3, 0x1f4a38, 6); for (const t of [-1, 1]) { beam(k.metal, new Frame(p, q, 0), [0, 4.1, 0], [t * 0.55, 4.35, 0], 0.035, 0x1f4a38, 5); k.lamp.post(p + t * 0.55, q, 0.1, 3.72, 4.08, 0xfff0cc, 8, 0.2); k.lamp.post(p + t * 0.55, q, 0.2, 4.08, 4.24, 0xfff0cc, 8, 0.1); } b.collider(p - 0.2, p + 0.2, q - 0.2, q + 0.2, 0, 4.4); }
  const at = (u: number, v: number, yaw: number): { x: number; y: number; z: number; yaw: number; pose: 'talk' } => { const [x, z] = D.g(u, v); return { x, y: 0, z, yaw: D.yaw + yaw, pose: 'talk' }; };
  standers(b, 'sil-front', [at(-6, 2, 0.4), at(6.2, 2.1, -0.5), at(5.4, 2.2, 1.2), at(-8.6, 32, 2.2), at(-7.8, 32.6, -1), at(4.4, 40, 2.8), at(-30, 2, 0.8), at(-29.2, 2.2, -1.9), at(19.8, 3.4 - 1.2, 0.2)]);
  sitters(b, (q) => q.kind === 'lounger' || q.kind === 'chair' || q.kind === 'bench', (i) => i % 5 === 2);
  b.light(0xffcf8a, 7, 20, ...D.p(0, 3.6, 3.4), 0);
  yield 'silverton grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  const up = { glow: 0xffcd8c, night: 0.3, y: 0, reach: 4.5 };
  yield* front(w);
  yield* cover(w);
  yield* west(w);
  yield* casino(w);
  yield* w.lay({ up, night: 0.24 });
  yield* hotel(w);
  yield* court(w);
  yield* shop(w);
  yield* outdoorWorld(w);
  yield* w.lay({ up, night: 0.24 });
  yield* plaza(w);
  yield* signs(w);
  yield* grounds(w, blocked);
  yield* w.lay({ up, night: 0.24 });
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 330000, geometryMB: 15, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
