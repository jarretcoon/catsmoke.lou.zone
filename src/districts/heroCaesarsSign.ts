// The 210 ft marquee Caesars Palace put up at Flamingo Road in 2026, at true size: a stone plinth with the gold laurel, 148 ft of LED on both
// faces and round the edges, the white crown with the red name, and the round screen in its gable. World metres.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { SERIF, show, type } from './ledArt.ts';
import { led } from './ledBoards.ts';
import type { Ctx, LedPage } from './ledBoards.ts';
import { Pile, footprintColliders, glowing, solid } from './heroNynyKit.ts';
import { hang, letterFace, placed, solidShape, solidWords } from './signLetters.ts';

const ROMAN = "700 #px 'Times New Roman', Georgia, serif";

/** A laurel wreath, open at the top. */
function laurel(g: Ctx, w: number, h: number): void {
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const a = Math.PI / 2 + s * (0.16 + i * 0.3);
      for (const r of [0.33, 0.43]) {
        g.beginPath();
        g.ellipse(w / 2 + Math.cos(a) * w * r, h / 2 + Math.sin(a) * h * r, w * 0.085, h * 0.035, a + s * (r > 0.4 ? 1.15 : 2), 0, Math.PI * 2);
        g.fill();
      }
    }
}

/** What the sign plays: head, foot, the two colours of the ground, the drawing, and what runs up the narrow edges. */
interface Bill {
  head: string[];
  sub: string;
  bg: string[];
  art: Parameters<typeof show>[0]['art'];
  ink: string;
  edge: string;
  move: LedPage['move'];
  change: LedPage['change'];
  subColor?: string;
  font?: string;
}
const BILL: Bill[] = [
  { head: ['THE', 'COLOSSEUM'], sub: 'LIVE IN CONCERT', bg: ['#5a1a9a', '#160428'], art: 'singer', ink: '#ffc8f0', edge: 'THE COLOSSEUM', move: 'rays', change: 'rise', font: SERIF },
  { head: ['BRASSERIE B'], sub: 'BY BOBBY FLAY', bg: ['#e01418', '#a80a10'], art: 'plate', ink: '#ffffff', edge: 'BRASSERIE B', move: 'still', change: 'wipe', subColor: '#ffffff' },
  { head: ['ABSINTHE'], sub: 'ON THE ROMAN PLAZA', bg: ['#0f7a3c', '#04200f'], art: 'acrobat', ink: '#d8ff9a', edge: 'ABSINTHE', move: 'flow', change: 'iris', font: SERIF },
  { head: ['BACCHANAL', 'BUFFET'], sub: 'AT CAESARS PALACE', bg: ['#d8901c', '#6a2408'], art: 'plate', ink: '#fff0c8', edge: 'BACCHANAL', move: 'drift', change: 'push' },
  { head: ['OMNIA'], sub: 'NIGHTCLUB', bg: ['#1436c8', '#05082a'], art: 'ball', ink: '#a8d8ff', edge: 'OMNIA', move: 'sparkle', change: 'blocks' },
  { head: ['THE FORUM', 'SHOPS'], sub: 'NEXT DOOR', bg: ['#0f8a8a', '#052a34'], art: 'fashion', ink: '#ffe2b0', edge: 'THE FORUM SHOPS', move: 'water', change: 'blinds', font: SERIF },
];

/** Where it stands: on the corner lawn, west of the temple, clear of the bridge's stairs. */
export const MARQUEE = { x: -66, z: -45, w: 18.9, d: 4, top: 64 } as const;

export function* caesarsMarquee(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const { x, z, w, d } = MARQUEE;
  const stone = new Pile();
  const white = new Pile();
  const gold = new Pile();
  // the plinth
  stone.add(new THREE.BoxGeometry(12.6, 1, d + 1.6), x, y0 + 0.5, z);
  stone.add(new THREE.BoxGeometry(11, 9.4, d - 0.4), x, y0 + 5.2, z);
  stone.add(new THREE.BoxGeometry(11.8, 0.6, d + 0.4), x, y0 + 1.5, z);
  footprintColliders(b, [[x - 6.3, z - d / 2 - 0.8], [x + 6.3, z - d / 2 - 0.8], [x + 6.3, z + d / 2 + 0.8], [x - 6.3, z + d / 2 + 0.8]], y0, y0 + 10, 1);
  // the slab in its thin white frame
  const foot = y0 + 9.9;
  const screenH = 44.6;
  const mid = foot + 0.45 + screenH / 2;
  const head = foot + 0.9 + screenH;
  white.add(new THREE.BoxGeometry(w, screenH + 0.9, d), x, mid, z);
  // the crown: architrave, frieze, dentils, cornice, gable
  white.add(new THREE.BoxGeometry(w + 0.8, 0.7, d + 0.8), x, head + 0.35, z);
  white.add(new THREE.BoxGeometry(w + 0.2, 3.1, d + 0.2), x, head + 2.2, z);
  const top = head + 3.75;
  for (const s of [-1, 1])
    for (let i = 0; i < 27; i++) white.add(new THREE.BoxGeometry(0.38, 0.42, 0.4), x - 9.1 + i * 0.7, top - 0.1, z + s * (d / 2 + 0.3));
  white.add(new THREE.BoxGeometry(w + 2, 0.55, d + 1.8), x, top + 0.35, z);
  const gable = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.8, 0), new THREE.Vector2(w / 2 + 0.8, 0), new THREE.Vector2(0, 5)]);
  const ped = new THREE.ExtrudeGeometry(gable, { depth: d + 0.4, bevelEnabled: false });
  ped.translate(0, 0, -(d + 0.4) / 2);
  white.add(ped, x, top + 0.6, z);
  const slope = Math.atan2(5, w / 2 + 0.8);
  for (const s of [-1, 1]) white.add(new THREE.BoxGeometry(Math.hypot(5, w / 2 + 0.8) + 0.5, 0.45, d + 1.6), x + s * (w / 4 + 0.4), top + 3.25, z, 0, 0, -s * slope);
  // the round screen's drum
  const cy = top + 3.6;
  white.add(new THREE.CylinderGeometry(3, 3, d + 1, 40), x, cy, z, Math.PI / 2);
  for (const s of [-1, 1]) gold.add(new THREE.TorusGeometry(2.86, 0.16, 6, 44), x, cy, z + s * (d / 2 + 0.52));
  stone.mesh(b, solid(b, 0xc9c5bb, 0.8), true);
  white.mesh(b, glowing(b, 0xf3f0e8, 0xfff0d8, 0.16), true);
  gold.mesh(b, glowing(b, 0xd9a93e, 0xffb84a, 0.5));
  yield 'marquee frame';

  const red = letterFace(b, { color: 0xc4161c, glow: 0xff2418, night: 0.92, day: 0.2 });
  const deep = solid(b, 0x7a0e12, 0.5);
  const leaf = letterFace(b, { color: 0xd9a93e, glow: 0xffb84a, night: 0.6, day: 0.12 });
  const plays = led(b, { w: w - 0.7, h: screenH, px: 15, hold: 7, ahead: 0, pages: BILL.map((p) => show(p)) });
  const edges = led(b, {
    w: d - 0.5,
    h: screenH,
    px: 15,
    hold: 7,
    ahead: 0,
    pages: BILL.map((p) => ({
      move: p.move,
      change: p.change,
      paint: (g, cw, ch) => {
        const f = g.createLinearGradient(0, 0, 0, ch);
        f.addColorStop(0, p.bg[0]);
        f.addColorStop(1, p.bg[p.bg.length - 1]);
        g.fillStyle = f;
        g.fillRect(0, 0, cw, ch);
        g.save();
        g.translate(cw / 2, ch / 2);
        g.rotate(Math.PI / 2);
        type(g, p.edge, 0, 0, ch * 0.86, cw * 0.78, p.font ?? "900 #px 'Arial Black', 'Segoe UI', sans-serif", '#ffffff');
        g.restore();
      },
    })),
  });
  const disc = led(b, {
    w: 5.4,
    h: 5.4,
    px: 24,
    hold: 7,
    ahead: 0,
    pages: [
      { change: 'iris', paint: (g, cw, ch) => badge(g, cw, ch, '#7a0f1c', '#ffd98a', 'C') },
      { change: 'fade', paint: (g, cw, ch) => badge(g, cw, ch, '#e8e2d2', '#b8861e', 'C') },
      { change: 'iris', paint: (g, cw, ch) => badge(g, cw, ch, '#0f8a8a', '#ffffff', 'C') },
    ],
  });
  for (const s of [1, -1]) {
    const turn = s > 0 ? 0 : Math.PI;
    plays.face(x, mid, z + s * (d / 2 + 0.06), turn);
    disc.on(new THREE.CircleGeometry(2.7, 40).rotateY(turn).translate(x, cy, z + s * (d / 2 + 0.56)));
    hang(b, placed(solidWords('CAESARS PALACE', ROMAN, 17.6, 2.1, 0.35, 0.04), x, head + 2.25, z + s * (d / 2 + 0.1), turn), red, deep);
    yield 'marquee name';
    hang(b, placed(solidShape('laurel', 5, 5, 0.18, laurel, 256), x, y0 + 5.4, z + s * (d / 2 - 0.2), turn), leaf, leaf);
    yield 'marquee laurel';
    hang(b, placed(solidWords('C', ROMAN, 1.8, 1.8, 0.18), x, y0 + 5.4, z + s * (d / 2 - 0.2), turn), leaf, leaf);
    edges.face(x + s * (w / 2 + 0.06), mid, z, (s * Math.PI) / 2);
  }
}

function badge(g: Ctx, w: number, h: number, ground: string, ink: string, letter: string): void {
  g.fillStyle = ground;
  g.fillRect(0, 0, w, h);
  g.fillStyle = ink;
  laurel(g, w, h);
  type(g, letter, w / 2, h / 2, w * 0.4, h * 0.42, ROMAN, ink);
}
