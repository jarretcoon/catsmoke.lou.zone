// Mandalay Bay's roadside sign at its real corner: a stone tower with a deep cornice south of Mandalay Bay Road, the name in two lines, the blue screen
// under it, both faces square to the Boulevard's traffic.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, glowing, solid } from './heroNynyKit.ts';
import { SERIF, show, type } from './ledArt.ts';
import { finishLeds, led } from './ledBoards.ts';
import type { Ctx, LedPage } from './ledBoards.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';

/** World metres. */
export const MANDALAY_SIGN = { x: -56, z: 2423, w: 9.4, d: 3.6, h: 25 } as const;

/** The house's page: the sea with the light coming down into it. */
const sea = (g: Ctx, w: number, h: number): void => {
  const f = g.createLinearGradient(0, 0, 0, h);
  f.addColorStop(0, '#2aa8f0');
  f.addColorStop(0.35, '#0f62d8');
  f.addColorStop(1, '#04185a');
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(160,230,255,0.16)';
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(w * (0.16 + i * 0.16), 0);
    g.lineTo(w * (0.24 + i * 0.16), 0);
    g.lineTo(w * (0.1 + i * 0.26), h * 0.8);
    g.lineTo(w * (-0.06 + i * 0.26), h * 0.8);
    g.fill();
  }
  // a school of fish
  g.fillStyle = '#c8f0ff';
  for (let i = 0; i < 9; i++) {
    const x = w * (0.18 + ((i * 37) % 64) / 100);
    const y = h * (0.6 + ((i * 23) % 26) / 100);
    const s = w * (0.035 + (i % 3) * 0.01);
    g.beginPath();
    g.ellipse(x, y, s, s * 0.42, 0, 0, Math.PI * 2);
    g.moveTo(x - s * 0.7, y);
    g.lineTo(x - s * 1.6, y - s * 0.5);
    g.lineTo(x - s * 1.6, y + s * 0.5);
    g.fill();
  }
  type(g, 'MANDALAY', w / 2, h * 0.24, w * 0.84, h * 0.13, SERIF, '#ffffff');
  type(g, 'BAY', w / 2, h * 0.4, w * 0.5, h * 0.13, SERIF, '#ffffff');
};

const PAGES: LedPage[] = [
  { paint: sea, move: 'water', change: 'rise' },
  show({ bg: ['#1a1420', '#000000'], art: 'dancers', ink: '#ffd36a', head: ['MICHAEL', 'JACKSON'], sub: 'ONE', move: 'rays', change: 'blinds' }),
  show({ bg: ['#12a8d8', '#f0d090'], art: 'pool', ink: '#ffffff', head: ['MANDALAY', 'BAY BEACH'], sub: 'WAVE POOL', move: 'water', change: 'push' }),
  show({ bg: ['#0a2a6a', '#041030'], art: 'singer', ink: '#ffe08a', head: ['MICHELOB', 'ULTRA ARENA'], sub: 'LIVE', move: 'rays', change: 'blocks' }),
];

export function* mandalaySign(b: DistrictBuilder, ox: number, oz: number): Generator<string, void, void> {
  const { w, d, h } = MANDALAY_SIGN;
  const x = MANDALAY_SIGN.x - ox;
  const z = MANDALAY_SIGN.z - oz;
  const stone = new Pile();
  const pale = new Pile();
  const dark = new Pile();
  const box = (p: Pile, bw: number, bh: number, bd: number, y: number, dx = 0, dz = 0): void => {
    p.add(new THREE.BoxGeometry(bw, bh, bd), x + dx, y + bh / 2, z + dz);
  };
  // plinth, shaft, the four corner piers, the bands between them
  box(pale, w + 1.6, 1.5, d + 1.6, 0);
  box(stone, w - 0.6, h - 4.5, d - 0.6, 1.5);
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    box(pale, 1.15, h - 5.2, 1.15, 1.5, (u * (w - 1.15)) / 2, (v * (d - 1.15)) / 2);
    box(pale, 1.5, 0.5, 1.5, h - 4.4, (u * (w - 1.15)) / 2, (v * (d - 1.15)) / 2);
  }
  for (const y of [5.2, 17.3]) box(pale, w - 0.2, 0.45, d - 0.1, y);
  // the cornice: three steps out, a parapet, a low hipped cap
  for (const [out, y, t] of [[0.5, h - 3.7, 0.5], [1.1, h - 3.2, 0.5], [1.8, h - 2.7, 0.55]] as const) box(pale, w + out, t, d + out, y);
  for (let i = -5; i <= 5; i++) for (const v of [-1, 1]) box(stone, 0.36, 0.4, 0.4, h - 3.1, i * 0.86, v * (d / 2 + 0.62));
  box(stone, w - 0.4, 1.3, d - 0.4, h - 2.15);
  box(pale, w, 0.3, d, h - 0.85);
  pale.add(new THREE.CylinderGeometry(0.5, Math.SQRT1_2, 0.7, 4, 1).rotateY(Math.PI / 4).scale(w - 0.8, 1, d - 0.8), x, h - 0.2, z);
  for (const v of [-1, 1]) box(dark, w - 2.4, 11, 0.2, 6, 0, v * (d / 2 - 0.22));
  stone.mesh(b, glowing(b, 0xb9ac96, 0xffca88, 0.2), true); // floodlit from the garden
  pale.mesh(b, glowing(b, 0xd8cdb8, 0xffd49a, 0.28), true);
  dark.mesh(b, glowing(b, 0x14161a, 0x101418, 0.3));
  b.collider(x - w / 2 - 0.8, x + w / 2 + 0.8, z - d / 2 - 0.8, z + d / 2 + 0.8, 0, 1.5, true);
  b.collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 1.5, h, true);
  yield 'Mandalay sign tower';

  const face = letterFace(b, { color: 0x2a2018, glow: 0xffd890, night: 0.88, day: 0 });
  const edge = solid(b, 0x3a2c1c, 0.5);
  const screen = led(b, { w: w - 2.7, h: 10.6, px: 30, hold: 7, pages: PAGES });
  for (const turn of [0, Math.PI]) {
    const out = Math.cos(turn);
    hang(b, placed(solidWords('MANDALAY', SERIF, 7, 1.35, 0.22, 0.05), x, 20.3, z + out * (d / 2 - 0.3), turn), face, edge);
    hang(b, placed(solidWords('BAY', SERIF, 3.2, 1.35, 0.22, 0.05), x, 18.6, z + out * (d / 2 - 0.3), turn), face, edge);
    screen.face(x, 11.5, z + out * (d / 2 - 0.1), turn);
  }
  yield* finishLeds(b);
}
