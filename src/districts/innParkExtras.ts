// What only the places of innsParkPlan.ts have, after photographs: the grey arch over Siegel Select's two drives with its orange pillar, the fans on the Alexis
// Park's brick posts, the green leaf in the Elysian's name and the painted wall beside it (a pattern of our own, not the artist's).
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import { Frame, box, hangCell, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import type { InnExtra } from './innKit.ts';
import type { Inn } from './innPlan.ts';
import { DRIVES, EL, SG } from './innsParkPlan.ts';
import type { Front } from './motelTownPlan.ts';
import { HEAVY, SANS, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

const framed = (q: Front, m: Inn): Frame => { const [x, z] = q.at(0, 0); return new Frame(x - m.at.x, z - m.at.z, q.yaw); };

const select: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  type(g, 'SIEGEL', w * 0.27, h * 0.34, w * 0.5, h * 0.52, { font: HEAVY, color: dark ? '#fff6e8' : '#f4f3ef' });
  type(g, 'SELECT', w * 0.76, h * 0.34, w * 0.44, h * 0.52, { font: HEAVY, color: dark ? '#ff5a34' : '#d8401e' });
  type(g, 'Extended-Stay', w * 0.6, h * 0.82, w * 0.6, h * 0.3, { font: SANS, color: dark ? '#fff6e8' : '#f4f3ef' });
};
function siegel(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(SG, m);
  const [GREY, l, out] = [0x85888e, SG.l, 4.2];
  // the thick walls beside the lobby carry the floor over both drives (the game's drives are wider than the real ones and leave no room for a wall at the ends)
  for (const [u0, u1] of [[DRIVES[0] - 1.2, DRIVES[0]], [DRIVES[1], DRIVES[1] + 1.9]] as const) { box(k.plain, F, u0, u1, 0, 5, -21.4, 0.3, GREY); solid(b, F, u0, u1, -21.4, 0.3, 0, 5); }
  box(k.plain, F, 0, l, 4.6, 6, 0, out, GREY);
  solid(b, F, 0, l, 0, out, 4.6, 6);
  box(k.plain, F, -0.06, l + 0.06, 5.94, 6.04, -0.02, out + 0.06, 0x6c6f75, false);
  // the pillar beside the door, orange from the ground to the arch
  box(k.plain, F, 17, 17.9, 0, 4.6, 0, 0.36, 0xe8642a);
  solid(b, F, 17, 17.9, 0, 0.36, 0, 4.6);
  hangCell(k.art, k.art.cell(440, 120, select), F, 17.4, 4.7, 5, 1.24, out + 0.03);
  for (const u of [3.4, 10.5, 15.2, 20, l - 3.4]) { box(k.lamp, F, u - 0.7, u + 0.7, 4.55, 4.6, 1.8, 2, 0xfff2d8); b.light(0xffe6c0, 3, 9, ...F.p(u, 4, 2), 0); }
}

/** Seven petals of a palm leaf in a white ring. */
const fan: Paint = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  disc(g, '#e9dcc4', w / 2, h / 2, w * 0.48);
  disc(g, '#8a3e30', w / 2, h / 2, w * 0.42);
  g.fillStyle = '#e9dcc4';
  for (let i = 0; i < 7; i++) { const a = ((i - 3) / 3) * 1.35; g.save(); g.translate(w / 2, h * 0.74); g.rotate(a); g.beginPath(); g.ellipse(0, -h * 0.25, w * 0.055, h * 0.24, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
};
function alexis(b: DistrictBuilder, k: Kit, m: Inn): void {
  const [x, z, yaw] = m.pylons![0].at;
  const S = new Frame(x - m.at.x, z - m.at.z, yaw);
  const c = k.art.cell(128, 128, fan);
  for (const u of [-2.7, 2.7]) for (const q of [0, 2]) hangCell(k.art, c, S.turn(u, 0, q), 0, 2.9, 0.9, 0.9, 0.52);
  // a crest of the same leaf over the name
  for (const q of [0, 2]) hangCell(k.art, c, S.turn(0.3, 0, q), q ? 0.9 : -0.9, 9.05, 1.5, 1.5, 0.2);
  b.light(0xffcf8a, 5, 16, 1490.6 - m.at.x, 4, 804 - m.at.z, 0);
}

/** Broad bands that swing and cross, one colour over another. */
const mural: Paint = (g, w, h, dark) => {
  const rnd = makeRng(hashString('elysian-wall'));
  const ink = ['#e2486a', '#2a9ad2', '#f2b632', '#6a3a9a', '#38b48a', '#f0783a', '#1f2a5a', '#f4ece0'];
  fill(g, '#241f3c', 0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = ink[i % ink.length];
    g.lineWidth = w * (0.05 + rnd() * 0.13);
    g.beginPath();
    const y = h * rnd();
    g.moveTo(-w * 0.2, y);
    g.bezierCurveTo(w * 0.3, y - h * (0.3 * rnd()), w * 0.5, y + h * 0.36 * rnd(), w * 1.2, y + h * (rnd() - 0.5) * 0.5);
    g.stroke();
  }
  for (let i = 0; i < 5; i++) { const [x, y, r] = [w * rnd(), h * rnd(), w * (0.1 + rnd() * 0.14)]; for (let j = 0; j < 4; j++) disc(g, ink[(i + j * 3) % ink.length], x, y, r * (1 - j * 0.24)); }
  if (dark) fill(g, 'rgba(14,12,30,0.5)', 0, 0, w, h);
};
function elysian(b: DistrictBuilder, k: Kit, m: Inn): void {
  const F = framed(EL, m);
  // the leaf that stands for the dot of its i
  for (const [a, c, d] of [[[4.62, 21.55], [4.86, 21.7], [5.22, 23]], [[4.86, 21.7], [5.02, 21.9], [5.22, 23]]] as const) k.lamp.tri(F.p(a[0], a[1], 0.9), F.p(c[0], c[1], 0.9), F.p(d[0], d[1], 0.9), 0x7ac83a);
  hangCell(k.art, k.art.cell(152, 488, mural), F, 9.9, 5, 4.7, 15.4, 0.36);
  // a flat roof over the door, wine red
  box(k.plain, F, 9.6, 14.4, 3.2, 3.5, 0, 2, 0x5e2426);
  solid(b, F, 9.6, 14.4, 0, 2, 3.2, 3.5);
  b.light(0xffe0b0, 4, 11, ...F.p(12, 2.9, 1.8), 0);
  b.light(0xffd8f0, 3, 14, ...F.p(9.8, 8, 4), 0);
}

export const PARK_EXTRA: Readonly<Record<string, InnExtra>> = { 'siegel-convention': siegel, 'alexis-park': alexis, elysian };
