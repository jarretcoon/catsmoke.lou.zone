// The Montgolfier balloon over the Paris sign, drawn from the sign maker's own photos: a ribbed blue balloon with a band of gilt
// animals, a red and gold valance, sun faces, the lattice band, lion heads holding red swags over gilt eagles, and the name raised
// off it in neon script on the side that faces the Strip and the side that faces back.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, glowing } from './heroNynyKit.ts';
import { lit, mesh, picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';

/** The balloon's outline, bottom to top: [height, width], both in radiuses, 0 at its middle. */
const SHAPE: ReadonlyArray<[number, number]> = [
  [-1.45, 0.22], [-1.3, 0.34], [-1, 0.6], [-0.6, 0.87], [-0.15, 1], [0.25, 0.985], [0.6, 0.86], [0.84, 0.62], [0.97, 0.32], [1, 0.01],
];
const PROFILE = new THREE.SplineCurve(SHAPE.map(([h, w]) => new THREE.Vector2(w, h))).getPoints(45);
const LOW = -1.45;
const TALL = 2.45;

/** How wide the balloon is (in radiuses) at a height. */
function widthAt(h: number): number {
  for (let i = 1; i < PROFILE.length; i++) {
    const a = PROFILE[i - 1];
    const c = PROFILE[i];
    if (h <= c.y) return a.x + (c.x - a.x) * Math.max(0, Math.min(1, (h - a.y) / (c.y - a.y || 1)));
  }
  return PROFILE[PROFILE.length - 1].x;
}

const W = 2048;
const H = 800;
const row = (h: number): number => (1 - (h - LOW) / TALL) * H;
const GOLD = '#e8b73c';
const PALE = '#ffdf7a';
const RED = '#c2222c';

/** The painted skin. Across is once round the balloon; the name's two faces are at a quarter and three quarters. */
function skin(g: Ctx): void {
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2b6cc0');
  sky.addColorStop(0.55, '#1f56a8');
  sky.addColorStop(1, '#17438a');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const band = (top: number, foot: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(0, row(top), W, row(foot) - row(top));
  };
  const disc = (x: number, y: number, r: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  // the crown: gilt scrolls under the top
  band(1, 0.93, GOLD);
  g.strokeStyle = GOLD;
  g.lineWidth = 5;
  for (let i = 0; i < 40; i++) {
    g.beginPath();
    g.arc(i * (W / 40) + W / 80, row(0.9), W / 90, 0, Math.PI);
    g.stroke();
  }
  band(0.86, 0.835, GOLD);
  // twelve gilt beasts round it, each a body, a head, legs and a tail
  g.fillStyle = GOLD;
  g.strokeStyle = GOLD;
  for (let i = 0; i < 12; i++) {
    const x = (i + 0.5) * (W / 12);
    const y = row(0.73);
    const way = i % 2 ? 1 : -1;
    g.beginPath();
    g.ellipse(x, y, 26, 11, 0, 0, Math.PI * 2);
    g.fill();
    disc(x + way * 28, y - 10, 9, GOLD);
    g.lineWidth = 5;
    g.beginPath();
    for (const dx of [-17, -7, 9, 19]) {
      g.moveTo(x + dx, y + 6);
      g.lineTo(x + dx + way * 3, y + 24);
    }
    g.moveTo(x - way * 24, y - 2);
    g.quadraticCurveTo(x - way * 44, y - 22, x - way * 34, y - 26);
    g.stroke();
  }
  band(0.65, 0.615, GOLD);
  // the valance: a red band with gold studs over a gold fringe hanging in scallops
  band(0.56, 0.47, RED);
  for (let i = 0; i < 32; i++) {
    const x = i * (W / 32);
    const y = row(0.47);
    g.fillStyle = GOLD;
    g.beginPath();
    g.ellipse(x + W / 64, y, W / 64, 30, 0, 0, Math.PI);
    g.fill();
    g.strokeStyle = '#a87a1c';
    g.lineWidth = 3;
    for (let k = 1; k < 6; k++) {
      g.beginPath();
      g.moveTo(x + (k * W) / 192, y);
      g.lineTo(x + (k * W) / 192, y + 22);
      g.stroke();
    }
    g.fillStyle = RED;
    g.beginPath();
    g.ellipse(x + W / 64, y, W / 96, 15, 0, 0, Math.PI);
    g.fill();
    disc(x + W / 64, row(0.515), 7, PALE);
  }
  band(0.575, 0.56, PALE);
  // two sun faces beside each name
  for (const u of [0.11, 0.39, 0.61, 0.89]) {
    const x = u * W;
    const y = row(0.03);
    const r = 92;
    disc(x, y, r, GOLD);
    g.strokeStyle = '#9b6e14';
    g.lineWidth = 4;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      g.beginPath();
      g.moveTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46);
      g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      g.stroke();
    }
    disc(x, y, 46, '#b07c20');
    disc(x, y + 3, 40, '#f0c976');
    // hair, eyes, nose, mouth
    g.strokeStyle = '#8a5a14';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(x, y, 38, Math.PI * 1.02, Math.PI * 1.98);
    g.stroke();
    for (const dx of [-13, 13]) disc(x + dx, y - 4, 4.5, '#5a3a0e');
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x + 2, y - 2);
    g.lineTo(x - 3, y + 12);
    g.lineTo(x + 3, y + 13);
    g.moveTo(x - 12, y + 23);
    g.quadraticCurveTo(x, y + 30, x + 12, y + 23);
    g.stroke();
  }
  // the lattice band
  band(-0.29, -0.56, GOLD);
  band(-0.325, -0.525, RED);
  const top = row(-0.325);
  const foot = row(-0.525);
  g.strokeStyle = PALE;
  g.lineWidth = 7;
  const step = W / 32;
  for (let i = 0; i < 32; i++) {
    g.beginPath();
    g.moveTo(i * step, top);
    g.lineTo((i + 1) * step, foot);
    g.moveTo((i + 1) * step, top);
    g.lineTo(i * step, foot);
    g.stroke();
    disc(i * step + step / 2, (top + foot) / 2, 6, PALE);
    disc(i * step, (top + foot) / 2, 9, GOLD);
  }
  // ten lions holding red swags, an eagle under each swag
  const ten = W / 10;
  for (let i = 0; i < 10; i++) {
    const x = i * ten + ten / 2;
    const y = row(-0.69);
    g.strokeStyle = RED;
    g.lineWidth = 17;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + ten / 2, y + 70, x + ten, y);
    g.stroke();
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(x, y + 10);
    g.lineTo(x - 3, y + 70);
    g.stroke();
  }
  for (let i = 0; i < 10; i++) {
    const x = i * ten + ten / 2;
    const y = row(-0.69);
    // mane, face
    for (let k = 0; k < 14; k++) disc(x + Math.cos((k / 14) * Math.PI * 2) * 24, y + Math.sin((k / 14) * Math.PI * 2) * 25, 9, GOLD);
    disc(x, y, 23, GOLD);
    disc(x, y + 2, 15, PALE);
    for (const dx of [-7, 7]) disc(x + dx, y - 3, 3, '#6a4610');
    disc(x, y + 8, 4, '#6a4610');
    // the eagle: two raised wings, a body, a head turned aside
    const ex = x + ten / 2;
    const ey = row(-1.0);
    g.fillStyle = GOLD;
    for (const way of [-1, 1]) {
      g.beginPath();
      g.moveTo(ex, ey);
      g.quadraticCurveTo(ex + way * 30, ey - 46, ex + way * 76, ey - 40);
      for (let k = 0; k < 4; k++) {
        g.lineTo(ex + way * (68 - k * 16), ey - 14 + k * 8);
        g.lineTo(ex + way * (60 - k * 16), ey - 20 + k * 8);
      }
      g.closePath();
      g.fill();
    }
    g.beginPath();
    g.ellipse(ex, ey + 10, 13, 24, 0, 0, Math.PI * 2);
    g.fill();
    disc(ex + 5, ey - 20, 10, GOLD);
  }
  // the fan at the foot
  band(-1.2, -1.24, GOLD);
  g.strokeStyle = GOLD;
  g.lineWidth = 6;
  for (let i = 0; i < 48; i++) {
    g.beginPath();
    g.moveTo(i * (W / 48), row(-1.24));
    g.lineTo(i * (W / 48) + W / 96, row(-1.42));
    g.lineTo((i + 1) * (W / 48), row(-1.24));
    g.stroke();
  }
  band(-1.42, -1.45, GOLD);
}

/** "Paris" in the casino's hand, metres across and up from the middle of the name. Each stroke is drawn without lifting. */
const STROKES: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  // the P: up from a long tail, over and back round to the left
  [[-4.4, -4.2], [-4.25, -2.2], [-3.9, 0.4], [-3.2, 2.6], [-2.1, 3.7], [-0.8, 3.85], [-0.25, 3.0], [-0.75, 1.75], [-2.0, 0.8], [-3.2, 0.45]],
  // a
  [[0.05, 0.1], [-0.75, 0.45], [-1.55, -0.05], [-1.95, -0.95], [-1.6, -1.6], [-0.9, -1.45], [-0.25, -0.6], [0.1, 0.25], [-0.1, -0.85], [0.15, -1.55], [0.7, -1.35], [1.15, -0.5], [1.35, 0.45]],
  // r
  [[1.35, 0.45], [1.75, 0.05], [2.5, 0.2], [2.4, -0.6], [2.25, -1.35], [2.65, -1.6]],
  // i and its dot
  [[2.65, -1.6], [3.05, -0.7], [3.4, 0.25], [3.15, -0.8], [3.1, -1.45], [3.5, -1.6], [4.0, -1.15]],
  [[3.85, 1.45], [3.65, 0.9]],
  // s
  [[4.0, -1.15], [4.45, -0.35], [4.85, 0.35], [4.95, -0.25], [5.55, -0.75], [5.55, -1.45], [5.0, -1.8], [4.3, -1.65]],
];

/** The whole balloon, its middle at (x, y, z) in the district's numbers. */
export function balloon(b: DistrictBuilder, x: number, y: number, z: number, r: number, gilt: THREE.Material): void {
  const art = picture(b, W, H, skin, false);
  const painted = lit(b, { map: art, emissiveMap: art, roughness: 0.45 }, 0.06, 0.07);
  const body = new THREE.LatheGeometry(PROFILE.map((p) => new THREE.Vector2(p.x * r, p.y * r)), 48);
  const at = body.getAttribute('position');
  const uv = body.getAttribute('uv');
  // lay the picture by height, not by point, so a band painted level is level
  for (let i = 0; i < at.count; i++) uv.setY(i, (at.getY(i) / r - LOW) / TALL);
  mesh(b, body, painted, x, y, z);
  mesh(b, new THREE.SphereGeometry(0.8, 10, 8), gilt, x, y + r + 0.6, z);

  /** A point on the skin: `az` round (0 south), `h` up in radiuses, `out` metres proud of it. */
  const on = (az: number, h: number, out: number) => {
    const rr = widthAt(h) * r + out;
    return new THREE.Vector3(x + Math.sin(az) * rr, y + h * r, z + Math.cos(az) * rr);
  };
  const tube = (into: Pile, pts: THREE.Vector3[], thick: number, sides = 5) => {
    into.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(4, pts.length * 2), thick, sides, false));
  };

  // the ribs, and after dark the neon that runs down them
  const ribs = new Pile();
  for (let i = 0; i < 24; i++) {
    const az = (i / 24) * Math.PI * 2;
    tube(ribs, Array.from({ length: 20 }, (_, k) => on(az, -1.43 + (k / 19) * 2.36, 0.07)), 0.07, 4);
  }
  for (const h of [-1.45, -1.32]) tube(ribs, Array.from({ length: 49 }, (_, k) => on((k / 48) * Math.PI * 2, h, 0.12)), 0.11, 4);
  ribs.mesh(b, glowing(b, 0xd2a640, 0x1c4cff, 0.95, 0)); // gilt by day, blue neon by night

  const yellow = new Pile();
  for (const h of [-0.3, -0.55, 0.93]) tube(yellow, Array.from({ length: 65 }, (_, k) => on((k / 64) * Math.PI * 2, h, 0.14)), 0.09, 4);
  for (const way of [0, 1])
    tube(yellow, Array.from({ length: 65 }, (_, k) => on((k / 64) * Math.PI * 2, (k + way) % 2 ? -0.31 : -0.54, 0.14)), 0.07, 4);
  yellow.mesh(b, glowing(b, 0xd9a83a, 0xffb400, 0.65, 0.04));

  const red = new Pile();
  tube(red, Array.from({ length: 193 }, (_, k) => on((k / 192) * Math.PI * 2, 0.45 - 0.035 * Math.abs(Math.sin((k / 6) * Math.PI)), 0.16)), 0.09, 4);
  red.mesh(b, glowing(b, 0xc8202c, 0xff1424, 0.75, 0.04));

  // the name, standing off the skin to the west and to the east: a red box letter with its lit face in front
  const box = new Pile();
  const face = new Pile();
  for (const a0 of [-Math.PI / 2, Math.PI / 2])
    for (const stroke of STROKES) {
      const flat = new THREE.SplineCurve(stroke.map(([px, py]) => new THREE.Vector2(px * 0.95, py * 1.2))).getPoints(stroke.length * 7);
      const path = (out: number) =>
        flat.map((p) => {
          const h = 0.13 + p.y / r;
          return on(a0 + (p.x - 0.55) / (widthAt(h) * r), h, out);
        });
      const dot = stroke.length === 2;
      tube(box, path(0.55), dot ? 0.5 : 0.36, 7);
      tube(face, path(0.92), dot ? 0.28 : 0.15, 6);
    }
  box.mesh(b, glowing(b, 0xc11a28, 0xff1420, 0.55, 0.08), true);
  face.mesh(b, glowing(b, 0xfff0cf, 0xffe6bc, 0.9, 0.2));
}
