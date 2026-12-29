// Wynn's and Encore's signs at true size: the tall bronze slab bent toward the corner with its portrait screen, Encore's oval of bulbs over two
// screens on the Boulevard, and the two names on the towers, in solid script that stays script at night.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, footprintColliders, glowing, solid, words, type Pt } from './heroNynyKit.ts';
import { SERIF, show } from './ledArt.ts';
import { led } from './ledBoards.ts';
import type { Ctx } from './ledBoards.ts';
import { hang, letterFace, placed, solidShape } from './signLetters.ts';
import type { Letters } from './signLetters.ts';

/** A handwritten name with the long tail and the dot it finishes with. */
const pen = (name: string) => (g: Ctx, w: number, h: number): void => {
  for (let a = 0; a < 8; a++) {
    const o = h * 0.02;
    words(g, name, w * 0.4 + Math.cos((a * Math.PI) / 4) * o, h * 0.5 + Math.sin((a * Math.PI) / 4) * o, w * 0.76, h * 0.94, "italic 700 #px 'Segoe Script', 'Brush Script MT', cursive", '#000');
  }
  g.lineCap = 'round';
  g.lineWidth = h * 0.075;
  g.beginPath();
  g.moveTo(w * 0.73, h * 0.665);
  g.quadraticCurveTo(w * 0.82, h * 0.68, w * 0.91, h * 0.61);
  g.stroke();
  g.beginPath();
  g.arc(w * 0.955, h * 0.6, h * 0.055, 0, Math.PI * 2);
  g.fill();
};
export const written = (name: string, w: number, h: number, depth: number): Letters => solidShape(`pen ${name}`, w, h, depth, pen(name), 560);

export interface Script {
  face: THREE.Material;
  edge: THREE.Material;
}
export const scriptOf = (b: DistrictBuilder): Script => ({
  face: letterFace(b, { color: 0xf6efe0, glow: 0xfff0d2, night: 0.74, day: 0.2 }),
  edge: solid(b, 0x8a7a5e, 0.45, 0.4),
});

/** A corner of a box turned by `yaw`, for the walls that stop you. */
const turned = (x: number, z: number, w: number, d: number, yaw: number): Pt[] =>
  ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => [x + (Math.cos(yaw) * u * w) / 2 + (Math.sin(yaw) * v * d) / 2, z - (Math.sin(yaw) * u * w) / 2 + (Math.cos(yaw) * v * d) / 2]);

/** Wynn's: 135 ft of bronze, hollow to the street, its face to the corner of Spring Mountain Road. */
function wynn(b: DistrictBuilder, y0: number, s: Script): void {
  const x = 445;
  const z = -1368;
  const yaw = -Math.PI * 0.3;
  const w = 18;
  const H = 41;
  const bend = 1.5; // how deep the hollow is
  const at = (u: number): number => -bend * (1 - (2 * u / w) ** 2);
  const plan = new THREE.Shape();
  const N = 16;
  const depth = 2.7;
  plan.moveTo(-w / 2, -depth);
  for (let i = 0; i <= N; i++) plan.lineTo(-w / 2 + (w * i) / N, at(-w / 2 + (w * i) / N) - 0.02);
  plan.lineTo(w / 2, -depth);
  // (drawn looking down: the plan's y is out of the face)
  const slab = (y: number, h: number, grow: number): THREE.BufferGeometry => {
    const g = new THREE.ExtrudeGeometry(plan, { depth: h, bevelEnabled: false });
    g.scale(1 + grow / w, 1 + grow / w, 1);
    g.rotateX(-Math.PI / 2);
    // now up is y and out of the face is -z: turn it about
    g.scale(1, 1, -1);
    const p = g.toNonIndexed();
    for (const name of ['position', 'normal', 'uv'] as const) {
      const a = p.getAttribute(name) as THREE.BufferAttribute;
      const n = a.itemSize;
      const v = a.array;
      for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) [v[(i + 1) * n + k], v[(i + 2) * n + k]] = [v[(i + 2) * n + k], v[(i + 1) * n + k]];
    }
    p.computeVertexNormals();
    p.rotateY(yaw);
    p.translate(x, y0 + y, z);
    return p;
  };
  const bronze = new Pile();
  const tan = new Pile();
  tan.add(slab(0, 8.8, 0.7));
  bronze.add(slab(8.8, H - 8.8, 0));
  tan.add(slab(H, 0.5, 0.5));
  bronze.mesh(b, solid(b, 0x4e2f1f, 0.35, 0.5), true);
  tan.mesh(b, glowing(b, 0xb08a5c, 0xffc37a, 0.12), true);
  footprintColliders(b, turned(x - Math.sin(yaw) * 1.4, z - Math.cos(yaw) * 1.4, w, depth, yaw), y0, y0 + H, 1);
  const sw = 14.6;
  const sh = 25.5;
  const screen = led(b, {
    w: sw, h: sh, px: 22, hold: 8,
    pages: [
      show({ bg: ['#0a5a5a', '#1a2a6a', '#5a1a6a'], art: 'fountain', ink: '#d8fff4', head: ['LAKE', 'OF DREAMS'], font: SERIF, sub: 'EVERY NIGHT, FREE', move: 'water', change: 'fade' }),
      show({ bg: ['#5a0f2a', '#1c0410'], art: 'singer', ink: '#ffd0a8', head: ['ENCORE', 'THEATER'], font: SERIF, sub: 'LIVE IN CONCERT', move: 'rays', change: 'rise' }),
      show({ bg: ['#b8862a', '#5a2a0c'], art: 'plate', ink: '#fff2d0', head: ['THE BUFFET'], font: SERIF, sub: 'AT WYNN', move: 'drift', change: 'wipe' }),
      show({ bg: ['#8a1a1a', '#2a0606'], art: 'bloom', ink: '#ffd0a0', head: ['WYNN'], font: SERIF, sub: 'LAS VEGAS', move: 'flow', change: 'iris' }),
    ],
  });
  // the picture follows the bend, on both sides
  const pane = new THREE.PlaneGeometry(sw, sh, N, 1);
  const p = pane.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, at(p.getX(i)) + 0.1);
  pane.rotateY(yaw);
  pane.translate(x, y0 + 25.2, z);
  screen.on(pane);
  screen.face(x - Math.sin(yaw) * (depth + 0.1), y0 + 25.2, z - Math.cos(yaw) * (depth + 0.1), yaw + Math.PI);
  hang(b, placed(written('Wynn', 13, 5.4, 0.35), x + Math.sin(yaw) * 0.1, y0 + 4.6, z + Math.cos(yaw) * 0.1, yaw), s.face, s.edge);
  hang(b, placed(written('Wynn', 13, 5.4, 0.35), x - Math.sin(yaw) * (depth + 0.2), y0 + 4.6, z - Math.cos(yaw) * (depth + 0.2), yaw + Math.PI), s.face, s.edge);
}

/** Encore's: an oval of bulbs with the name, two screens under it, square to the Boulevard for the traffic of both ways. */
function encore(b: DistrictBuilder, y0: number, s: Script): void {
  const x = 608.5;
  const z = -1681;
  const yaw = Math.atan2(0.485, -0.875); // up the Boulevard
  const frame = new Pile();
  const tan = new Pile();
  const put = (p: Pile, g: THREE.BufferGeometry, u: number, y: number, o: number): void => p.add(g, x + Math.cos(yaw) * u + Math.sin(yaw) * o, y0 + y, z - Math.sin(yaw) * u + Math.cos(yaw) * o, 0, yaw);
  put(tan, new THREE.BoxGeometry(12.4, 3.2, 2.6), 0, 1.6, 0);
  put(tan, new THREE.BoxGeometry(13, 0.4, 3.1), 0, 3.4, 0);
  put(frame, new THREE.BoxGeometry(11.6, 18.6, 1.7), 0, 12.9, 0);
  for (const e of [-1, 1]) put(frame, new THREE.BoxGeometry(0.7, 21, 2.1), e * 5.9, 13.6, 0);
  footprintColliders(b, turned(x, z, 13, 3.1, yaw), y0, y0 + 32, 1);
  // the oval
  const egg = (r: number, d: number): THREE.BufferGeometry => new THREE.CylinderGeometry(r, r, d, 48).rotateX(Math.PI / 2).scale(1.62, 1, 1);
  put(frame, egg(4.7, 1.9), 0, 27, 0);
  frame.mesh(b, solid(b, 0x3c2418, 0.35, 0.5), true);
  tan.mesh(b, glowing(b, 0xc2a27a, 0xffc37a, 0.12), true);
  const bulbs = letterFace(b, { color: 0xd8b070, glow: 0xffc266, night: 0.62, day: 0.12, bulbs: 0.42 });
  const rim = letterFace(b, { color: 0xffe2a8, glow: 0xffd68a, night: 0.95, day: 0.2 });
  const oval = (g: Ctx, w: number, h: number, inner: number): void => {
    g.beginPath();
    g.ellipse(w / 2, h / 2, w * 0.49, h * 0.49, 0, 0, Math.PI * 2);
    if (inner) g.ellipse(w / 2, h / 2, w * inner, h * inner, 0, 0, Math.PI * 2, true);
    g.fill();
  };
  const hi = led(b, {
    w: 10.4, h: 8.2, px: 28, hold: 7,
    pages: [
      show({ bg: ['#12a8c8', '#0a3a7a'], art: 'pool', ink: '#fff0b0', head: ['ENCORE', 'BEACH CLUB'], sub: 'SUN AND MUSIC', move: 'water', change: 'push' }),
      show({ bg: ['#4a1a8a', '#10042a'], art: 'singer', ink: '#ffc8f0', head: ['ENCORE', 'THEATER'], sub: 'LIVE IN CONCERT', move: 'rays', change: 'wipe' }),
    ],
  });
  const lo = led(b, {
    w: 10.4, h: 7.2, px: 28, hold: 6,
    pages: [
      show({ bg: ['#0d2a8a', '#060c30'], art: 'fountain', ink: '#d0f0ff', head: ['LAKE', 'OF DREAMS'], sub: 'EVERY NIGHT AT WYNN', move: 'sparkle', change: 'fade' }),
      show({ bg: ['#a8641c', '#3a1606'], art: 'plate', ink: '#fff0c8', head: ['DINE', 'AT ENCORE'], sub: 'OPEN LATE', move: 'drift', change: 'blinds' }),
    ],
  });
  for (const e of [1, -1]) {
    const turn = yaw + (e > 0 ? 0 : Math.PI);
    const p = (y: number, o: number): [number, number, number] => [x + Math.sin(turn) * o, y0 + y, z + Math.cos(turn) * o];
    hi.face(...p(17.7, 0.9), turn);
    lo.face(...p(8.9, 0.9), turn);
    hang(b, placed(solidShape('oval', 14.6, 8.9, 0.12, (g, w, h) => oval(g, w, h, 0), 256), ...p(27, 0.92), turn), bulbs, s.edge);
    hang(b, placed(solidShape('oval rim', 15.6, 9.7, 0.4, (g, w, h) => oval(g, w, h, 0.46), 300), ...p(27, 0.86), turn), rim, s.edge);
    hang(b, placed(written('Encore', 12.6, 4.6, 0.3), ...p(27, 1.12), turn), s.face, s.edge);
  }
}

export function wynnSigns(b: DistrictBuilder, y0: number, s: Script): void {
  wynn(b, y0, s);
  encore(b, y0, s);
}
