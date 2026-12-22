// Resorts World's screens and roadside sign: what the giant screen on the west wing plays, the names along the roof, and the dark red blade that
// stands where Resorts World Avenue leaves the Boulevard, square to the traffic of both ways.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, footprintColliders, glowing, type Pt } from './heroNynyKit.ts';
import { SERIF, show, type } from './ledArt.ts';
import { led } from './ledBoards.ts';
import type { Ctx, LedPage } from './ledBoards.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';

export const HAND = "italic 700 #px 'Segoe Script', 'Brush Script MT', cursive";

/** The house's own page: rings of light round the name. */
const rings = (g: Ctx, w: number, h: number): void => {
  const f = g.createLinearGradient(0, 0, 0, h);
  f.addColorStop(0, '#c81420');
  f.addColorStop(1, '#5a0612');
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,170,90,0.5)';
  g.lineWidth = w * 0.012;
  for (let r = 0.16; r < 0.9; r += 0.12) {
    g.beginPath();
    g.arc(w / 2, h * 0.45, w * r, 0, Math.PI * 2);
    g.stroke();
  }
  type(g, 'Resorts World', w / 2, h * 0.45, w * 0.92, h * 0.17, HAND, '#ffffff');
  type(g, 'LAS VEGAS', w / 2, h * 0.6, w * 0.6, h * 0.06, SERIF, '#ffe6c0');
};

const PAGES: LedPage[] = [
  { paint: rings, move: 'flow', change: 'iris' },
  show({ bg: ['#0d1a6a', '#c81e7a'], art: 'ball', ink: '#9ae0ff', head: ['ZOUK'], sub: 'NIGHTCLUB', move: 'sparkle', change: 'blocks' }),
  show({ bg: ['#0f9ac8', '#0a3a6a'], art: 'pool', ink: '#fff0a8', head: ['AYU'], sub: 'DAYCLUB', move: 'water', change: 'push' }),
  show({ bg: ['#3a0f6a', '#10041e'], art: 'singer', ink: '#ffc0e8', head: ['RESORTS', 'WORLD LIVE'], sub: 'IN CONCERT', move: 'rays', change: 'rise' }),
  show({ bg: ['#8a1a10', '#2a0604'], art: 'plate', ink: '#ffe0a0', head: ['FUHU'], sub: 'ASIAN KITCHEN', move: 'drift', change: 'wipe' }),
];

/** What each page fades to at its foot. */
const FOOT = ['#5a0612', '#c81e7a', '#0a3a6a', '#10041e', '#2a0604'];

/** The giant screen, 420 ft by 330: `g` is the wing's own curve, its uv running over the picture. The casino hides the lowest third from the street, so
 * the pages keep to what is above it. */
export function giantScreen(b: DistrictBuilder, g: THREE.BufferGeometry, wide: number, high: number): void {
  led(b, { w: wide, h: high, px: 640 / Math.max(wide, high), hold: 8, pages: PAGES.map((p, i): LedPage => ({
    ...p,
    paint: (c, w, h) => {
      p.paint(c, w, h * 0.72);
      c.fillStyle = FOOT[i];
      c.fillRect(0, h * 0.72, w, h * 0.28);
    },
  })) }).on(g);
}

/** White names cut from sheet: script or capitals. */
export function roofNames(b: DistrictBuilder): (text: string, font: string, x: number, y: number, z: number, yaw: number, w: number, h: number) => void {
  const face = letterFace(b, { color: 0xffffff, glow: 0xfff4ee, night: 0.88, day: 0.3 });
  const edge = glowing(b, 0xb8b2b0, 0xffd0c8, 0.2);
  return (text, font, x, y, z, yaw, w, h) => hang(b, placed(solidWords(text, font, w, h, 0.7, font === HAND ? 0 : 0.08), x, y, z, yaw), face, edge);
}

/** The blade: middle, and the way the Boulevard runs there. */
const AT = { x: 792, z: -2154, yaw: Math.atan2(0.46, -0.89), w: 15, d: 3.6, h: 60 } as const;

export function resortsSign(b: DistrictBuilder, y0: number): void {
  const { x, z, yaw, w, d, h } = AT;
  const red = new Pile();
  const dark = new Pile();
  const line = new Pile();
  const put = (p: Pile, g: THREE.BufferGeometry, u: number, y: number, o: number): void => p.add(g, x + Math.cos(yaw) * u + Math.sin(yaw) * o, y0 + y, z - Math.sin(yaw) * u + Math.cos(yaw) * o, 0, yaw);
  put(red, new THREE.BoxGeometry(w, h, d), 0, h / 2, 0);
  put(red, new THREE.BoxGeometry(w + 1.4, 1.2, d + 1.4), 0, 0.6, 0);
  put(dark, new THREE.BoxGeometry(w - 1.4, 34.6, d + 0.24), 0, 27.6, 0);
  put(dark, new THREE.BoxGeometry(w - 1.4, 6.4, d + 0.24), 0, 6.2, 0);
  // the lamp line up its edges and over the top
  for (const u of [-1, 1]) for (const o of [-1, 1]) put(line, new THREE.BoxGeometry(0.22, h, 0.22), u * (w / 2 + 0.05), h / 2, o * (d / 2 + 0.05));
  for (const o of [-1, 1]) put(line, new THREE.BoxGeometry(w + 0.3, 0.22, 0.22), 0, h + 0.05, o * (d / 2 + 0.05));
  const corner = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]): Pt => [x + (Math.cos(yaw) * u * w + Math.sin(yaw) * v * d) / 2, z + (-Math.sin(yaw) * u * w + Math.cos(yaw) * v * d) / 2]);
  footprintColliders(b, corner, y0, y0 + h, 1);
  red.mesh(b, glowing(b, 0x9c1220, 0xc01020, 0.42, 0.03), true);
  dark.mesh(b, glowing(b, 0x1c1012, 0x200808, 0.4));
  line.mesh(b, glowing(b, 0xd83038, 0xff3a40, 0.95, 0.1));
  const face = letterFace(b, { color: 0xffffff, glow: 0xfff4ee, night: 0.88, day: 0.25 });
  const edge = glowing(b, 0xb8b2b0, 0xffd0c8, 0.2);
  const screen = led(b, { w: w - 2, h: 33.8, px: 20, hold: 7, pages: PAGES });
  const up = led(b, {
    w: d - 0.6, h: 40, px: 20, hold: 8,
    pages: (['RESORTS WORLD', 'ZOUK', 'AYU DAYCLUB'] as const).map((t, i): LedPage => ({
      change: (['rise', 'wipe', 'push'] as const)[i],
      move: 'flow',
      paint: (g, cw, ch) => {
        const f = g.createLinearGradient(0, 0, 0, ch);
        f.addColorStop(0, ['#c81420', '#0d1a6a', '#0f9ac8'][i]);
        f.addColorStop(1, ['#5a0612', '#c81e7a', '#0a3a6a'][i]);
        g.fillStyle = f;
        g.fillRect(0, 0, cw, ch);
        g.save();
        g.translate(cw / 2, ch / 2);
        g.rotate(-Math.PI / 2);
        type(g, t, 0, 0, ch * 0.88, cw * 0.72, "900 #px 'Arial Black', 'Segoe UI', sans-serif", '#ffffff');
        g.restore();
      },
    })),
  });
  for (const s of [1, -1]) {
    const turn = yaw + (s > 0 ? 0 : Math.PI);
    const p = (u: number, y: number, o: number): [number, number, number] => [x + Math.cos(turn) * u + Math.sin(turn) * o, y0 + y, z - Math.sin(turn) * u + Math.cos(turn) * o];
    screen.face(...p(0, 27.6, d / 2 + 0.18), turn);
    hang(b, placed(solidWords('Resorts World', HAND, 14, 4.6, 0.4), ...p(0, 49.4, d / 2), turn), face, edge);
    hang(b, placed(solidWords('RW', "italic 700 #px Georgia, serif", 5, 3.4, 0.4), ...p(0, 55.4, d / 2), turn), face, edge);
    hang(b, placed(solidWords('Hilton', "700 #px Georgia, serif", 8, 2, 0.25), ...p(0, 7.9, d / 2 + 0.12), turn), face, edge);
    hang(b, placed(solidWords('CONRAD', "600 #px Georgia, serif", 9.4, 1.5, 0.25, 0.12), ...p(0, 4.9, d / 2 + 0.12), turn), face, edge);
    const side = yaw + (s * Math.PI) / 2;
    up.face(x + (Math.sin(side) * (w + 0.16)) / 2, y0 + 30, z + (Math.cos(side) * (w + 0.16)) / 2, side);
  }
}
