// Luv-It Frozen Custard: the blue clapboard kitchen with its two walk-up windows, the porch of low arches round it, the lit yellow sign with the red lips.
// After photographs; numbers in luvitPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/realShopCatalogs.ts';
import { shade } from './civicKit.ts';
import { Frame, Kit, box, hangCell, local, plate, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { LUVIT } from './luvitPlan.ts';
import type { P } from './luvitPlan.ts';
import { HEAVY, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { clockwise } from './towerGlass.ts';

const O = LUVIT.origin;
const [BLUE, TAUPE, WHITE] = [0x2f45b4, 0x5d5a62, 0xe8e8ea];
function front([l, r]: readonly [P, P]): [Frame, number] {
  return [new Frame((l[0] + r[0]) / 2 - O.x, (l[1] + r[1]) / 2 - O.z, Math.atan2(l[1] - r[1], r[0] - l[0])), Math.hypot(r[0] - l[0], r[1] - l[1])];
}

const sign: Paint = (g, w, h, dark) => {
  const s = g.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.6);
  for (const [q, c] of dark ? [[0, '#fff3b8'], [1, '#f8d868']] as const : [[0, '#fbf6e2'], [1, '#efe6c4']] as const) s.addColorStop(q, c);
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  const red = dark ? '#a8141c' : '#b8181e';
  type(g, 'Luv', w * 0.28, h * 0.34, w * 0.42, h * 0.5, { font: '900 #px Cooper Black, Georgia, serif', color: red });
  type(g, 'it', w * 0.82, h * 0.32, w * 0.2, h * 0.5, { font: '900 #px Cooper Black, Georgia, serif', color: red });
  // the lips
  g.fillStyle = red;
  g.beginPath(); g.moveTo(w * 0.545, h * 0.32);
  g.bezierCurveTo(w * 0.57, h * 0.22, w * 0.6, h * 0.24, w * 0.612, h * 0.3); g.bezierCurveTo(w * 0.625, h * 0.22, w * 0.66, h * 0.2, w * 0.685, h * 0.29);
  g.bezierCurveTo(w * 0.66, h * 0.46, w * 0.57, h * 0.47, w * 0.545, h * 0.32); g.fill();
  type(g, 'FROZEN CUSTARD', w * 0.5, h * 0.79, w * 0.88, h * 0.26, { font: '700 #px Optima, Candara, Arial', color: red });
};
const menu: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#c9c4b8' : '#f2f0ea', 0, 0, w, h);
  type(g, 'THE CUSTARD WE SERVE IS MADE FRESH DAILY FROM FRESH CREAM & EGGS', w * 0.55, h * 0.2, w * 0.84, h * 0.17, { font: 'italic 900 #px Arial', color: '#c8202a' });
  fill(g, '#c8202a', w * 0.14, h * 0.32, w * 0.83, h * 0.02);
  disc(g, '#f2d9a0', w * 0.06, h * 0.2, h * 0.12);
  for (const [i, t] of ['LUV-IT SPECIAL', 'BANANA SPLIT', 'WESTERN SPECIAL', 'SCOTCH JIMMIE', 'SPRINKLE SPECIAL'].entries()) {
    const x = w * (0.11 + i * 0.195);
    type(g, t, x, h * 0.45, w * 0.17, h * 0.1, { font: '700 #px Arial', color: '#c8202a' });
    for (let j = 0; j < 4; j++) fill(g, '#6a6a6a', x - w * 0.08, h * (0.56 + j * 0.09), w * (0.16 - (j % 3) * 0.02), h * 0.035);
  }
};
/** The two walk-up windows in their white frames, notes taped to the glass, the kitchen behind. */
const windows: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#a8a69e' : '#eeeeee', 0, 0, w, h);
  for (const [i, x] of [0.03, 0.53].entries()) {
    fill(g, dark ? '#ffe7b0' : '#6d7274', w * x, h * 0.07, w * 0.44, h * 0.84);
    fill(g, dark ? '#d8c8a0' : '#565b5e', w * x, h * 0.55, w * 0.44, h * 0.1);
    fill(g, dark ? '#b8bcc0' : '#7c8184', w * (x + 0.25), h * 0.3, w * 0.13, h * 0.32);
    disc(g, dark ? '#7a4a34' : '#3a2a22', w * (x + 0.31), h * 0.4, h * 0.07); fill(g, '#f4f4f4', w * (x + 0.27), h * 0.48, w * 0.08, h * 0.26);
    fill(g, '#eeeeee', w * (x + 0.215), h * 0.07, w * 0.014, h * 0.84);
    for (const [px, py, pw, ph, c] of [[0.02, 0.14, 0.08, 0.3, i ? '#f6f2e2' : '#c8303a'], [0.12, 0.2, 0.08, 0.24, '#f2e8a8'], [0.03, 0.56, 0.09, 0.28, '#f6f6f2'], [0.13, 0.6, 0.07, 0.26, i ? '#38b06a' : '#f2d878'], [0.24, 0.68, 0.06, 0.18, '#fafafa']] as const) fill(g, c, w * (x + px), h * py, w * pw, h * ph);
    if (!i) { fill(g, '#ffffff', w * 0.13, h * 0.42, w * 0.11, h * 0.13); type(g, 'OPEN', w * 0.185, h * 0.487, w * 0.1, h * 0.1, { font: HEAVY, color: '#e03a1c' }); }
  }
};
const walkUp: Paint = (g, w, h) => { fill(g, '#f8f8f6', 0, 0, w, h); type(g, 'Walk Up', w / 2, h * 0.3, w * 0.7, h * 0.4, { font: 'italic 900 #px Georgia', color: '#1c1c1c' }); type(g, 'WINDOW', w / 2, h * 0.72, w * 0.84, h * 0.36, { font: HEAVY, color: '#1c1c1c' }); };

function* place(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const f = new Faces();
  const { porch, run, spring, crown, top } = LUVIT;
  const ring = clockwise(local(LUVIT.ring, O));
  const [E, le] = front(LUVIT.east);
  const [S, ls] = front(LUVIT.south);
  const [e0, e1] = [-le / 2, -le / 2 + run];
  // the kitchen under the porch, and the back of the house at its full width
  const inner = clockwise([E.g(e1, -ls), E.g(e0 + porch, -ls), E.g(e0 + porch, -porch), E.g(e1, -porch)]);
  const rest = clockwise([E.g(e1, 0), E.g(le / 2, 0), E.g(le / 2, -ls), E.g(e1, -ls)]);
  f.prism(inner, 0, top - 0.3, BLUE);
  f.prism(rest, 0, top - 0.3, BLUE);
  footprintColliders(b, inner, 0, top);
  footprintColliders(b, rest, 0, top);
  for (let y = 0.24; y < top - 0.5; y += 0.24) for (const r of [inner, rest]) belt(f, r, y, y + 0.028, 0.022, shade(BLUE, 0.55));
  // the flat roof over all of it, its underside white, its broad dark edge; the red floor of the porch
  f.prism(ring, top - 0.95, top, TAUPE, true, 0x8f8f90);
  belt(f, ring, top - 0.06, top + 0.1, 0.07, shade(TAUPE, 1.25));
  f.prism(clockwise([E.g(e0, 0), E.g(e1, 0), E.g(e1, -porch), E.g(e0 + porch, -porch), E.g(e0 + porch, -ls), E.g(e0, -ls)]), 0, 0.05, 0xa9a49c);
  yield 'luv-it house';
  /** An arch of the porch from post to post: the dark edge above comes down round it, white underneath. */
  const arch = (F: Frame, u0: number, u1: number): void => {
    const pts: P2[] = [[u0, top - 0.95], [u0, spring]];
    for (let i = 1; i < 10; i++) { const q = (i / 10) * Math.PI; pts.push([(u0 + u1) / 2 - Math.cos(q) * ((u1 - u0) / 2 - 0.02), spring + Math.sin(q) * (crown - spring)]); }
    pts.push([u1, spring], [u1, top - 0.95]);
    plate(f, F, pts, 0, TAUPE, 0.2, WHITE);
  };
  const post = (F: Frame, u: number): void => {
    box(f, F, u - 0.13, u + 0.13, 0, spring + 0.02, -0.24, 0.02, WHITE, false);
    for (const s of [-0.07, 0, 0.07]) box(f, F, u + s - 0.012, u + s + 0.012, 0.1, spring - 0.1, 0.02, 0.028, shade(WHITE, 0.72), false);
    box(f, F, u - 0.17, u + 0.17, 0, 0.12, -0.28, 0.06, WHITE, false);
    solid(b, F, u - 0.15, u + 0.15, -0.26, 0.04, 0, spring);
  };
  // two along the sign's side with nothing but a drop where they meet, three along Oakey
  const mid = (e0 + e1) / 2;
  arch(E, e0 + 0.13, mid);
  arch(E, mid, e1);
  box(f, E, mid - 0.12, mid + 0.12, spring - 0.1, spring + 0.06, -0.22, 0.02, WHITE);
  post(E, e0 + 0.13);
  post(E, e1 - 0.02);
  for (let i = 0; i < 3; i++) { const [p, q] = [-ls / 2 + (i * ls) / 3, -ls / 2 + ((i + 1) * ls) / 3]; arch(S, p, q); if (i) post(S, p); }
  post(S, -ls / 2 + 0.14);
  // the sign in its box, the menu, the windows on their shelf, the lamps
  const u = e0 + 2.75;
  box(f, E, u - 2.55, u + 2.55, top - 0.95, top + 0.85, 0.02, 0.5, 0x46444c);
  hangCell(k.art, k.art.cell(620, 210, sign), E, u, top - 0.85, 4.9, 1.6, 0.51);
  const I = E.turn((e0 + porch + e1) / 2, -porch, 0);
  const wide = run - porch;
  hangCell(k.art, k.art.cell(620, 100, menu), I, 0.1, 2.28, 4.4, 0.72, 0.05);
  hangCell(k.art, k.art.cell(560, 230, windows), I, 0.1, 0.98, 4.3, 1.28, 0.045);
  hangCell(k.art, k.art.cell(120, 44, walkUp), I, 0.1, 2.14, 0.85, 0.3, 0.09);
  box(f, I, -2.15, 2.35, 0.9, 0.98, 0, 0.3, 0xf0f0f0);
  for (const s of [-1.6, 1.4]) box(k.lamp, I, s - 0.6, s + 0.6, 3, 3.04, 0.7, 0.8, 0xf4f8ff);
  // pots along the porch, a bin, a bench on Oakey's side
  for (const v of [e0 - 0.1, mid, e1 + 1]) { const [x, z] = E.g(v, 0.75); f.post(x, z, 0.24, 0, 0.42, 0x6a3a2a, 9, 0.31); for (let i = 0; i < 7; i++) { const q = i * 0.9; f.bar([x, 0.42, z], [x + Math.cos(q) * 0.26, 0.82 - (i % 2) * 0.12, z + Math.sin(q) * 0.26], 0.04, i % 3 ? 0x5a8a46 : 0xe25a7a); } solid(b, E, v - 0.3, v + 0.3, 0.45, 1.05, 0, 0.6); }
  box(k.metal, E, e1 + 1.8, e1 + 2.4, 0, 1.05, 0.15, 0.75, 0x3a4ab0);
  solid(b, E, e1 + 1.78, e1 + 2.42, 0.13, 0.77, 0, 1.05);
  yield 'luv-it porch';
  const [x, z] = I.g(1, 1.05);
  b.shopSpots.push({ kind: 'store', catalog: 'street-luvit', hint: 'a Western sundae, since 1973', position: b.toWorld(x, 0, z), radius: 2, label: 'Luv-It Frozen Custard' });
  const at = (p: number, q: number, turn: number, pose: 'free' | 'talk' | 'phone' | 'sip' | 'pockets') => { const [px, pz] = E.g(p, q); return { x: px, y: 0, z: pz, yaw: E.yaw + turn, pose }; };
  standers(b, 'luv-it', [at(e0 + wide * 0.32, 1.1, Math.PI, 'pockets'), at(e0 + wide * 0.3, 2.2, Math.PI, 'phone'), at(e1 + 0.4, 1.9, 0.5, 'sip'), at(e1 + 1.3, 2.1, -0.9, 'sip')]);
  f.mesh(b, washed(b, { roughness: 0.85, vertexColors: true }, 0.2));
  const [lx, lz] = I.g(0, 0.9);
  b.light(0xeaf2ff, 3.6, 9, lx, 2.5, lz, 0.05);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const tidy = await clearing(registry);
  return raiseDistrict(tidy, { id: LUVIT.id, zone: LUVIT.zone, origin: O, site: LUVIT.site, seenFrom: 260, paving: null, estimate: { vertices: 9000, geometryMB: 1, canvasMB: 10 }, pieces: [place] });
}
