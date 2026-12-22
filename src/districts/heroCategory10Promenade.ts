// The side of Category 10 that looks on the LINQ Promenade: shop windows and posters along the walk, tall windows over them, the Hurricane Bar's name
// and teal awning, and up on the roof the terrace's rail with its lamps, its blue sails and the people at it. After photographs of the opening
// (October 2026) and the house's own picture of the terrace. The posters are our own.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { ART, type } from './ledArt.ts';
import type { Ctx } from './ledBoards.ts';
import { Pile, glowing } from './heroNynyKit.ts';
import { mat, picture } from './mandalayHeroKit.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

/** What the front lends to this side: its paints, and how to put a thing `s` metres from the wall's east end, `y` up, `out` in front of it. */
export interface Wall {
  navy: Pile;
  deep: Pile;
  metal: Pile;
  /** The two floors behind the glass: the lower half of the picture is the ground floor. */
  glass: THREE.Material;
  sail: THREE.Material;
  /** Printed board, 0 to 0.5 across the house's name. */
  print: THREE.Material;
  turn: number;
  len: number;
  /** The bar's middle and width. */
  bar: { s: number; w: number };
  box(pile: Pile, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number): void;
  flat(m: THREE.Material, s0: number, s1: number, y0: number, y1: number, out: number, uv?: readonly [number, number, number, number]): void;
  at(s: number, y: number, out: number): THREE.Vector3;
}

const BLOCK = "900 #px 'Arial Narrow', Impact, 'Arial Black', sans-serif";
const SCRIPT = "italic 700 #px 'Segoe Script', 'Brush Script MT', cursive";
const PLAIN = "700 #px 'Segoe UI', Arial, sans-serif";
/** The deck of the terrace, and how far back it goes to the hotel's wall. */
const DECK = 12;
const BACK = -4.3;

/** A cowboy boot, `s` high, its middle at (0, 0). */
function boot(g: Ctx, s: number, color: string, trim: string): void {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-0.2 * s, -0.5 * s);
  g.quadraticCurveTo(-0.05 * s, -0.42 * s, 0.1 * s, -0.5 * s);
  g.lineTo(0.09 * s, 0.1 * s);
  g.quadraticCurveTo(0.2 * s, 0.24 * s, 0.42 * s, 0.3 * s);
  g.quadraticCurveTo(0.5 * s, 0.36 * s, 0.46 * s, 0.42 * s);
  g.lineTo(0.02 * s, 0.4 * s);
  g.lineTo(-0.04 * s, 0.34 * s);
  g.lineTo(-0.05 * s, 0.5 * s);
  g.lineTo(-0.2 * s, 0.5 * s);
  g.closePath();
  g.fill();
  g.strokeStyle = trim;
  g.lineWidth = 0.022 * s;
  for (const k of [0, 0.07]) {
    g.beginPath();
    g.moveTo((-0.15 + k) * s, -0.36 * s);
    g.quadraticCurveTo(-0.05 * s, (-0.1 + k) * s, (0.05 - k) * s, -0.36 * s);
    g.stroke();
  }
}

/** Three posters side by side, each two thirds as wide as high. */
function posters(g: Ctx): void {
  const W = 256;
  const H = 384;
  const ground = (i: number, top: string, foot: string): void => {
    const f = g.createLinearGradient(0, 0, 0, H);
    f.addColorStop(0, top);
    f.addColorStop(1, foot);
    g.fillStyle = f;
    g.fillRect(i * W, 0, W, H);
  };
  ground(0, '#e8a23c', '#a8481c');
  g.save();
  g.translate(W * 0.36, H * 0.56);
  boot(g, 190, '#4a1c10', '#ffd890');
  g.translate(W * 0.26, -14);
  boot(g, 190, '#7a2c16', '#ffe8b8');
  g.restore();
  type(g, 'LINE DANCING', W * 0.5, 52, 224, 60, BLOCK, '#fff6e0');
  type(g, 'free lessons every day', W * 0.5, 92, 210, 24, PLAIN, '#3a1408');
  type(g, 'COME ON IN', W * 0.5, 350, 200, 40, BLOCK, '#fff6e0');

  ground(1, '#0a1c4c', '#1c7cc0');
  g.strokeStyle = '#bfeaff';
  for (let i = 0; i < 26; i++) {
    g.globalAlpha = 0.3 + 0.7 * (1 - i / 26);
    g.lineWidth = 9 - i * 0.24;
    g.beginPath();
    g.ellipse(W * 1.5, 196, 22 + i * 4.2, 15 + i * 3.4, 0.2, i * 0.62, i * 0.62 + 2.6);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = '#04102c';
  g.beginPath();
  g.ellipse(W * 1.5, 196, 20, 14, 0.2, 0, Math.PI * 2);
  g.fill();
  type(g, 'The Eye', W * 1.5, 48, 200, 62, SCRIPT, '#8af0ff');
  type(g, 'ROOFTOP BAR', W * 1.5, 332, 222, 52, BLOCK, '#ffffff');
  type(g, 'up the stairs, over the Strip', W * 1.5, 364, 222, 20, PLAIN, '#e9b949');

  ground(2, '#123c86', '#071a40');
  g.save();
  g.translate(W * 2.5, 200);
  ART.cocktail(g, 250, '#e8fbff');
  g.restore();
  type(g, 'HURRICANES', W * 2.5, 48, 226, 60, BLOCK, '#ffffff');
  type(g, 'FROZEN', W * 2.5, 334, 200, 52, BLOCK, '#e9b949');
  type(g, 'at the window next door', W * 2.5, 366, 220, 20, PLAIN, '#8af0ff');
}

export function promenadeSide(b: DistrictBuilder, wall: Wall): void {
  const { navy: N, deep: D, metal: M, box, flat, at, bar } = wall;
  const paper = picture(b, 768, 384, posters);
  const print = mat(b, { map: paper, emissiveMap: paper, emissive: 0xffffff, roughness: 0.6 }, 0.66);
  const lamps = new Pile();
  const shades = new Pile();

  /** Glass in a frame: `n` panes, the sill standing out; `floor` 0 is the ground floor's half of the picture. */
  const window = (s0: number, s1: number, y0: number, y1: number, n: number, floor: 0 | 1, u: number): void => {
    flat(wall.glass, s0, s1, y0, y1, 0.32, floor ? [u, 0.55, u + 0.12, 0.98] : [u, 0.02, u + 0.14, 0.5]);
    for (let i = 0; i <= n; i++) {
      const s = s0 + ((s1 - s0) * i) / n;
      box(M, s - 0.05, s + 0.05, y0, y1, 0.3, 0.44);
    }
    box(M, s0 - 0.05, s1 + 0.05, y1 - 0.06, y1 + 0.08, 0.3, 0.46);
    box(M, s0 - 0.05, s1 + 0.05, y0 + (y1 - y0) * 0.68, y0 + (y1 - y0) * 0.68 + 0.08, 0.3, 0.42);
    box(D, s0 - 0.15, s1 + 0.15, y0 - 0.14, y0, 0.3, 0.6);
  };
  const poster = (i: 0 | 1 | 2, s0: number, y0: number, w: number): void => {
    const h = w * 1.5;
    box(M, s0 - 0.09, s0 + w + 0.09, y0 - 0.09, y0 + h + 0.09, 0.3, 0.4);
    flat(print, s0, s0 + w, y0, y0 + h, 0.41, [i / 3 + 0.002, 0, (i + 1) / 3 - 0.002, 1]);
    // a picture lamp on an arm over it
    const mid = s0 + w / 2;
    M.bar(at(mid, y0 + h + 0.35, 0.3), at(mid, y0 + h + 0.42, 0.85), 0.03, 4);
    box(M, mid - 0.45, mid + 0.45, y0 + h + 0.36, y0 + h + 0.46, 0.8, 0.95);
    box(lamps, mid - 0.4, mid + 0.4, y0 + h + 0.33, y0 + h + 0.36, 0.81, 0.94);
  };

  // ---- the walk: windows and posters; the piers and the band between the floors give the wall its depth
  const [bar0, bar1] = [bar.s - bar.w / 2, bar.s + bar.w / 2];
  for (const s of [0.75, 6.8, 12.95, 21.2, 24.6]) box(N, s - 0.28, s + 0.28, 0.7, 11.5, 0.3, 0.5);
  box(N, 0.5, wall.len, 5.98, 6.3, 0.3, 0.62);
  window(1.35, 4, 1, 4.6, 3, 0, 0.1);
  poster(0, 4.35, 1.1, 2);
  window(7.4, 10, 1, 4.6, 3, 0, 0.34);
  poster(1, 10.4, 1.1, 2);
  poster(2, 21.75, 0.95, 1.7);
  // ---- over it: the tall windows of the second floor, and the house's name printed large above the bar
  for (const [i, s] of [1.4, 4.35, 7.45, 10.2].entries()) window(s, s + 2.2, 6.9, 10.7, 2, 1, 0.08 + i * 0.13);
  box(M, 14.7, 19.3, 6.65, 11.25, 0.3, 0.44);
  flat(wall.print, 14.8, 19.2, 6.75, 11.15, 0.46, [0, 0, 0.5, 1]);
  window(21.8, 23, 6.9, 10.7, 1, 1, 0.66);

  // ---- the bar's awning: ribbed teal metal on brackets, a row of bulbs along its edge
  const [a0, a1, inner, outer] = [bar0 - 0.7, bar1 + 0.7, 4.85, 3.85];
  const slope = Math.atan2(inner - outer, 2.5);
  const teal = new Pile();
  const middle = at((a0 + a1) / 2, (inner + outer) / 2, 1.6);
  teal.add(new THREE.BoxGeometry(a1 - a0, 0.07, 2.75), middle.x, middle.y, middle.z, slope, wall.turn);
  for (let s = a0; s <= a1 + 0.01; s += (a1 - a0) / 18) teal.bar(at(s, inner + 0.05, 0.34), at(s, outer + 0.05, 2.86), 0.035, 4);
  teal.mesh(b, glowing(b, 0x1d6f74, 0x1a5a60, 0.42), true);
  box(M, a0, a1, outer - 0.16, outer + 0.04, 2.82, 2.92);
  for (const s of [a0 + 0.15, bar.s, a1 - 0.15]) {
    M.bar(at(s, inner - 0.05, 0.3), at(s, outer - 0.05, 2.86), 0.045, 5);
    M.bar(at(s, 5.9, 0.4), at(s, outer + 0.1, 2.8), 0.025, 4);
  }
  for (let s = a0 + 0.2; s < a1; s += 0.42) {
    const p = at(s, outer - 0.24, 2.87);
    lamps.add(new THREE.OctahedronGeometry(0.06), p.x, p.y, p.z);
  }

  // ---- the terrace over it all: a solid edge, the rail, posts with the sails and strings of bulbs, and the people
  box(D, 0, wall.len + 0.3, DECK, DECK + 0.42, 0.02, 0.24);
  for (const y of [0.78, 1.14]) M.bar(at(0.1, DECK + y, 0.13), at(wall.len + 0.2, DECK + y, 0.13), y > 1 ? 0.045 : 0.025, 5);
  const posts = [0.4, 6.4, 12.4, 18.4, 24.4];
  const swag = (p: THREE.Vector3, q: THREE.Vector3, drop: number, n: number): void => {
    let last = p;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const c = p.clone().lerp(q, t);
      c.y -= drop * 4 * t * (1 - t);
      M.bar(last, c, 0.014, 3);
      if (i < n) lamps.add(new THREE.OctahedronGeometry(0.075), c.x, c.y - 0.09, c.z);
      last = c;
    }
  };
  const cloth: number[] = [];
  for (const [i, s] of posts.entries()) {
    M.bar(at(s, DECK, -0.12), at(s, DECK + 3.1, -0.12), 0.06, 6);
    M.bar(at(s, DECK + 3, -0.12), at(s, DECK + 3.7, BACK), 0.05, 4);
    if (!i) continue;
    const from = posts[i - 1];
    M.bar(at(from, DECK + 3, -0.12), at(s, DECK + 3, -0.12), 0.05, 4);
    swag(at(from, DECK + 2.9, -0.1), at(s, DECK + 2.9, -0.1), 0.45, 12);
    // a sail over every bay, one corner lower than the next
    const [p, q, r, t] = [at(from + 0.2, DECK + 3.02, -0.3), at(s - 0.2, DECK + 2.8, -0.3), at(s - 0.2, DECK + 3.75, BACK + 0.2), at(from + 0.2, DECK + 3.45, BACK + 0.2)];
    const mid = p.clone().add(q).add(r).add(t).multiplyScalar(0.25);
    mid.y -= 0.3;
    for (const [u, v] of [[p, q], [q, r], [r, t], [t, p]]) cloth.push(...u.toArray(), ...v.toArray(), ...mid.toArray());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(cloth, 3));
  g.computeVertexNormals();
  b.add(new THREE.Mesh(g, wall.sail));
  // high tables behind the rail, each with a small shaded lamp
  for (const s of [3.4, 9.2, 15.6, 21.6]) {
    box(M, s - 0.5, s + 0.5, DECK + 1.02, DECK + 1.08, -1.75, -0.95);
    box(M, s - 0.05, s + 0.05, DECK, DECK + 1.02, -1.4, -1.3);
    const p = at(s, DECK + 1.24, -1.35);
    shades.add(new THREE.CylinderGeometry(0.09, 0.13, 0.26, 8, 1, false), p.x, p.y, p.z);
  }
  lamps.mesh(b, glowing(b, 0xfff0cc, 0xffd890, 0.95, 0.12));
  shades.mesh(b, glowing(b, 0xffe2b0, 0xffa850, 0.9, 0.15));

  // at the rail, looking down on the Promenade, or turned to each other
  const out = wall.turn;
  const spots: readonly (readonly [number, number, number, Stander['pose']])[] = [
    [1.9, -0.45, 0, 'lean'], [2.6, -0.5, 1.1, 'sip'], [4.6, -0.5, -0.9, 'talk'], [5.5, -0.42, 0, 'photo'],
    [7.9, -0.5, 0.2, 'gawk'], [8.5, -0.5, 1.4, 'talk'], [10.1, -0.55, -1.3, 'sip'], [11.6, -0.42, 0, 'lean'],
    [13.4, -0.5, 0.5, 'cheer'], [14.2, -0.48, -0.3, 'wave'], [16.6, -0.55, 1, 'talk'], [17.4, -0.6, -1.2, 'sip'],
    [19.5, -0.42, 0, 'film'], [20.6, -0.5, 0.9, 'talk'], [22.6, -0.5, -1, 'talk'], [23.6, -0.45, -0.2, 'sip'],
  ];
  standers(b, 'eye-north', spots.map(([s, o, turned, pose]) => {
    const p = at(s, DECK, o);
    return { x: p.x, y: p.y, z: p.z, yaw: out + turned, pose };
  }));
}
