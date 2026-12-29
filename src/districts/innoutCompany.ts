// The In-N-Out Company Store at 4838 Dean Martin Drive, by hand on its real outline after photos: a low white house with a long red canopy, the shop's
// lit windows at its west end, the palm in neon over them, and a patio of round stone tables under two trees. The burgers are next door.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { glassMat, glowMat, Kit } from '../world/interiorKit.ts';
import { canvasTexture, footprintColliders, glowing, words, type Pt } from './heroNynyKit.ts';
import { FAN, LEAF, plant } from './plantingKit.ts';
import { adopt } from './s1Welcome.ts';
import { standers } from './standers.ts';

/** The house stands turned: `s` runs along its front from the west corner, `n` out from the front to the car park. World: CORNER + s*S + n*N. */
const CORNER = [-854.03, 1466.51] as const;
const S = [0.85626, 0.51655] as const;
const N = [-0.51655, 0.85626] as const;
const TURN = Math.atan2(-S[1], S[0]);
/** Where the district's own zero is. */
export const COMPANY_AT = { x: -842, z: 1462 } as const;

const WALLS: Pt[] = [[0, 0], [27.94, 0], [29.13, -17.92], [21.45, -18.4], [23.3, -46.33], [3.08, -47.58], [0.67, -11.38]];
/** The shop's part of the house, behind its glass. */
const ROOM = { s1: 8.7, n0: -7, top: 3.1 } as const;
const [TALL, CANOPY, REACH] = [4.7, 3.35, 3.7];
/** The patio between the front and the painted stalls. */
const PATIO: Pt[] = [[-7.6, -11.4], [-7.6, 3.6], [-12.9, 5.4], [-9.3, 11.5], [-5.5, 13.2], [0.1, 11.8], [-1.4, 7.3], [9.2, 0.9], [27.9, 0.9], [27.9, 0], [0, 0], [0.67, -11.4]];
const TABLES: Pt[] = [[-3.9, 4.9], [-8.2, 6.4], [-3.5, 8.9], [-4.2, -4.6]];
const TREES: Pt[] = [[-10.6, 7], [-6.6, 10.9]];
const [WHITE, RED, STONE] = [0xf1eee6, 0xb5161d, 0xa99a86];

const at = (s: number, n: number): [number, number] => [CORNER[0] - COMPANY_AT.x + s * S[0] + n * N[0], CORNER[1] - COMPANY_AT.z + s * S[1] + n * N[1]];

/** The back wall of the shop: shirts on their hangers, caps, folded stacks, mugs, all under lamps. */
function goods(c: CanvasRenderingContext2D): void {
  const [W, H] = [1024, 384];
  c.fillStyle = '#efe9dc';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#b5161d';
  c.fillRect(0, 0, W, 34);
  words(c, 'SHIRTS  •  CAPS  •  MUGS  •  KEYCHAINS', W / 2, 18, W - 60, 22, "700 #px Georgia, 'Times New Roman', serif", '#ffe9a8');
  const cloth = ['#ffffff', '#1d1e22', '#b5161d', '#f3d9a0', '#27405f', '#e9e6df', '#8d1218', '#cfd6dc'];
  const shirt = (x: number, y: number, w: number, color: string, print: number): void => {
    c.fillStyle = color;
    c.beginPath();
    for (const [i, [px, py]] of ([[0.3, 0], [0.7, 0], [1, 0.2], [0.88, 0.4], [0.78, 0.33], [0.78, 1.1], [0.22, 1.1], [0.22, 0.33], [0.12, 0.4], [0, 0.2]] as const).entries()) c[i ? 'lineTo' : 'moveTo'](x + px * w, y + py * w);
    c.fill();
    c.strokeStyle = 'rgba(40,30,20,0.25)';
    c.stroke();
    const dark = color === '#ffffff' || color === '#f3d9a0' || color === '#e9e6df' || color === '#cfd6dc';
    // the arrow, or two palms crossed, on its chest
    c.strokeStyle = print % 2 ? '#f2b41c' : dark ? '#b5161d' : '#f2b41c';
    c.lineWidth = w * 0.05;
    c.beginPath();
    if (print % 3 === 0) {
      c.moveTo(x + w * 0.36, y + w * 0.7);
      c.lineTo(x + w * 0.32, y + w * 0.42);
      c.lineTo(x + w * 0.66, y + w * 0.42);
      c.moveTo(x + w * 0.58, y + w * 0.35);
      c.lineTo(x + w * 0.68, y + w * 0.42);
      c.lineTo(x + w * 0.58, y + w * 0.5);
    } else {
      c.moveTo(x + w * 0.36, y + w * 0.78);
      c.lineTo(x + w * 0.62, y + w * 0.36);
      c.moveTo(x + w * 0.64, y + w * 0.78);
      c.lineTo(x + w * 0.38, y + w * 0.36);
      for (const [px, d] of [[0.62, 1], [0.38, -1]]) for (const [dx, dy] of [[0.1, 0.04], [-0.1, 0.02], [0.06, 0.1], [0.04, -0.06]]) {
        c.moveTo(x + w * px, y + w * 0.36);
        c.lineTo(x + w * (px + dx * d), y + w * (0.36 + dy));
      }
    }
    c.stroke();
    c.lineWidth = 1;
  };
  for (let i = 0; i < 11; i++) {
    c.strokeStyle = '#8b8e93';
    c.strokeRect(16 + i * 91, 50, 84, 0.5);
    shirt(20 + i * 91, 54, 76, cloth[(i * 3) % cloth.length], i);
  }
  // cubby holes: folded shirts, caps, mugs
  for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) {
    const [x, y] = [14 + i * 62.5, 158 + r * 74];
    c.fillStyle = '#c8bfae';
    c.fillRect(x, y, 58, 68);
    c.fillStyle = '#a79d8b';
    c.fillRect(x, y, 58, 5);
    if (r === 0 || (r === 2 && i % 4 !== 1)) for (let j = 0; j < 6; j++) {
      c.fillStyle = cloth[(i * 5 + (j >> 1)) % cloth.length];
      c.fillRect(x + 6, y + 60 - j * 8, 46, 7);
    }
    else if (r === 1 && i % 2) for (const dx of [6, 32]) {
      c.fillStyle = i % 4 === 1 ? '#ffffff' : '#b5161d';
      c.fillRect(x + dx, y + 36, 18, 24);
      c.fillStyle = i % 4 === 1 ? '#b5161d' : '#f2b41c';
      c.fillRect(x + dx, y + 44, 18, 6);
    }
    else {
      c.fillStyle = ['#b5161d', '#ffffff', '#1d1e22'][i % 3];
      c.beginPath();
      c.ellipse(x + 28, y + 48, 19, 17, 0, Math.PI, 0);
      c.fill();
      c.fillRect(x + 26, y + 46, 28, 5);
    }
  }
}

/** The sign over the canopy, bent out of neon: a green palm, the name in red across a yellow ring. `day`: the unlit tubes. */
function neon(c: CanvasRenderingContext2D): void {
  const tube = (color: string, w: number, draw: () => void): void => {
    for (const [lw, a, k] of [[w * 3.2, 0.16, color], [w * 1.7, 0.4, color], [w, 1, color], [w * 0.36, 0.9, '#ffffff']] as const) {
      c.strokeStyle = k;
      c.globalAlpha = a;
      c.lineWidth = lw;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      draw();
      c.stroke();
    }
    c.globalAlpha = 1;
  };
  tube('#ffb21c', 9, () => c.arc(256, 372, 158, -0.32, Math.PI + 0.32));
  tube('#ffb21c', 9, () => {
    c.moveTo(108, 316);
    c.quadraticCurveTo(150, 214, 256, 212);
    c.quadraticCurveTo(362, 214, 404, 316);
  });
  tube('#23d35b', 9, () => {
    c.moveTo(262, 330);
    c.quadraticCurveTo(250, 220, 262, 132);
    for (const [x, y, cx, cy] of [[128, 150, 176, 74], [96, 92, 170, 40], [178, 28, 214, 40], [268, 14, 268, 60], [356, 30, 322, 38], [432, 96, 366, 40], [400, 156, 356, 78]]) {
      c.moveTo(262, 130);
      c.quadraticCurveTo(cx, cy, x, y);
    }
  });
  const text = (t: string, y: number, px: number, color: string, font: string, w: number): void => {
    c.shadowColor = color;
    c.shadowBlur = 16;
    words(c, t, 256, y, w, px, font, color);
    c.shadowBlur = 0;
  };
  text('In-N-Out', 344, 92, '#ff3a32', "italic 900 #px 'Brush Script MT', Georgia, serif", 330);
  text('Burger', 410, 60, '#ff3a32', "italic 900 #px 'Brush Script MT', Georgia, serif", 220);
  text('COMPANY STORE', 474, 38, '#ffd24a', "800 #px 'Arial Narrow', Arial, sans-serif", 236);
}

/** A round stone table with its four curved benches: Lou sits on any of them. */
function table(b: DistrictBuilder, k: Kit, m: THREE.Material, s: number, n: number): void {
  k.cyl(m, STONE, s, 0.74, n, 0.62, 0.62, 0.09, 22);
  k.cyl(m, 0x8f8272, s, 0.36, n, 0.2, 0.3, 0.7, 12);
  const [x, z] = at(s, n);
  b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 0.78, true);
  for (let i = 0; i < 4; i++) {
    const a = 0.4 + (i * Math.PI) / 2;
    const bench = new THREE.TorusGeometry(1.12, 0.17, 6, 9, 1.05);
    bench.rotateX(-Math.PI / 2);
    bench.rotateY(a - 0.525);
    bench.scale(1, 0.42, 1);
    k.add(bench, m, STONE, s, 0.45, n);
    const [u, v] = [Math.cos(a), -Math.sin(a)];
    k.cyl(m, 0x8f8272, s + u * 1.12, 0.2, n + v * 1.12, 0.09, 0.12, 0.4, 8);
    const [bx, bz] = at(s + u * 1.12, n + v * 1.12);
    b.seat({ kind: 'bench', x: bx, y: 0, z: bz, h: 0.5, yaw: Math.atan2(u * S[0] + v * N[0], u * S[1] + v * N[1]) });
  }
}

export function* companyStore(b: DistrictBuilder): Generator<string> {
  const k = new Kit();
  const g = new THREE.Group();
  g.name = 'innout-company';
  const [ox, oz] = at(0, 0);
  // after dark the lamps under the canopy wash the front
  const wall = b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, emissive: 0x8a7a62 })), 0, 0.2);
  const satin = b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, emissive: 0x6a0c10 })), 0, 0.5);
  const flat = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  const lamp = glowing(b, 0xf6f2e6, 0xfff0d0, 1.1);
  const shop = b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: 0xfff0d8, emissiveIntensity: 0.12 })), 0.12, 0.34);
  // the canopy's ceiling: white paint, lit by what the paving throws back at it, and by its lamps after dark
  const under = b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: 0xdfe4ea, emissiveIntensity: 0.3 })), 0.3, 0.2);
  yield 'company paint';

  k.at(ox, 0, oz, TURN, () => {
    // ---- the walls. The front's west end is glass, and so is the side to the covered patio
    const run = (s0: number, n0: number, s1: number, n1: number, y0 = 0, y1 = TALL): void => {
      const len = Math.hypot(s1 - s0, n1 - n0);
      k.box(wall, WHITE, (s0 + s1) / 2, (y0 + y1) / 2, (n0 + n1) / 2, len + 0.24, y1 - y0, 0.26, Math.atan2(-(n1 - n0), s1 - s0));
    };
    const GLASS = { s0: 0.55, s1: 7.9, top: 2.75, n0: -6.2, n1: -0.6 };
    run(0, 0, 0.45, 0);
    run(GLASS.s1 + 0.1, 0, 27.94, 0);
    run(0, 0, GLASS.s1, 0, GLASS.top, TALL);
    run(0, 0, 0, GLASS.n1 + 0.1);
    run(0.02, GLASS.n0 - 0.1, 0.67, -11.38);
    run(0, 0, 0.2, GLASS.n0, GLASS.top, TALL);
    for (let i = 1; i < WALLS.length - 1; i++) run(...WALLS[i], ...WALLS[i + 1]);
    // a coping all round, and the red line the restaurants have on the sides one drives past
    WALLS.forEach((p, i) => {
      const q = WALLS[(i + 1) % WALLS.length];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const ry = Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
      k.box(flat, 0xdad5c9, (p[0] + q[0]) / 2, TALL + 0.05, (p[1] + q[1]) / 2, len + 0.4, 0.12, 0.42, ry);
      if (i > 0 && i < 6) k.box(satin, RED, (p[0] + q[0]) / 2, 1.05, (p[1] + q[1]) / 2, len + 0.3, 0.28, 0.32, ry);
    });
    const roof = new THREE.ShapeGeometry(new THREE.Shape(WALLS.map(([s, n]) => new THREE.Vector2(s, -n))));
    roof.rotateX(-Math.PI / 2);
    k.add(roof, flat, 0xbcb7ab, 0, TALL - 0.35, 0);
    for (const [s, n, w] of [[14, -9, 2.6], [20.5, -12, 2.2], [9.5, -27, 2.8], [16, -36, 2.4]]) {
      k.box(flat, 0xc9ccce, s, TALL + 0.35, n, w, 1.3, 1.7);
      k.cyl(flat, 0x6f7478, s, TALL + 1.03, n, 0.6, 0.6, 0.08, 16);
    }
    // doors and high windows on the other sides
    for (const [s, n, ry] of [[24.5, -18.33, 0.06], [22.2, -30, -1.505], [2.2, -34, -1.504]] as const) {
      k.box(flat, 0x8a8f94, s, 1.08, n, 1.1, 2.16, 0.36, ry);
      k.box(flat, 0x5c6166, s, 2.2, n, 1.3, 0.1, 0.4, ry);
    }

    // ---- the windows: steel posts, the glass, two leaves of the door
    const POST = 0x2b2e33;
    const glass = glassMat();
    for (const s of [GLASS.s0, 2.35, 4.15, 5.95, 6.93, GLASS.s1]) k.box(flat, POST, s, GLASS.top / 2, 0, 0.09, GLASS.top, 0.14);
    for (const y of [0.05, 2.35, GLASS.top - 0.04]) k.box(flat, POST, (GLASS.s0 + GLASS.s1) / 2, y, 0, GLASS.s1 - GLASS.s0, 0.08, 0.14);
    k.add(new THREE.PlaneGeometry(GLASS.s1 - GLASS.s0, GLASS.top), glass, 0xffffff, (GLASS.s0 + GLASS.s1) / 2, GLASS.top / 2, 0);
    for (const s of [6.82, 7.04]) k.box(flat, 0xd4d7da, s, 1.1, 0.12, 0.03, 0.9, 0.04);
    for (let i = 0; i < 4; i++) k.box(flat, POST, 0.1, GLASS.top / 2, GLASS.n1 - (i * (GLASS.n1 - GLASS.n0)) / 3, 0.14, GLASS.top, 0.09);
    for (const y of [0.05, GLASS.top - 0.04]) k.box(flat, POST, 0.1, y, (GLASS.n0 + GLASS.n1) / 2, 0.14, 0.08, GLASS.n1 - GLASS.n0);
    k.add(new THREE.PlaneGeometry(GLASS.n1 - GLASS.n0, GLASS.top), glass, 0xffffff, 0.1, GLASS.top / 2, (GLASS.n0 + GLASS.n1) / 2, -Math.PI / 2);

    // ---- the shop behind them
    const { s1, n0, top } = ROOM;
    k.box(shop, 0x5b6650, (0.3 + s1) / 2, 0.02, n0 / 2, s1 - 0.3, 0.04, -n0 - 0.3);
    k.box(shop, 0xf4f0e6, (0.3 + s1) / 2, top, n0 / 2, s1 - 0.3, 0.06, -n0 - 0.3);
    k.box(shop, 0xefe9dc, s1, top / 2, n0 / 2, 0.1, top, -n0);
    k.box(shop, 0xefe9dc, s1 / 2 + 0.2, top / 2, n0, s1, top, 0.1);
    for (const s of [2.2, 4.8, 7.2]) for (const n of [-1.9, -4.9]) k.box(lamp, 0xffffff, s, top - 0.05, n, 1.3, 0.05, 0.5);
    // racks of shirts, a table of folded ones, the till
    const cloth = [0xffffff, 0x1d1e22, RED, 0xe9d3a0, 0x27405f, 0xcfd6dc];
    for (const [s, n] of [[1.9, -1.8], [4.4, -3.9]]) {
      for (const d of [-0.75, 0.75]) k.box(shop, 0x9a9da1, s + d, 0.75, n, 0.04, 1.5, 0.04);
      k.box(shop, 0x9a9da1, s, 1.5, n, 1.6, 0.04, 0.04);
      for (let i = 0; i < 15; i++) k.box(shop, cloth[(i * 7 + (s > 3 ? 2 : 0)) % 6], s - 0.7 + i * 0.1, 1.1, n, 0.06, 0.72, 0.5);
    }
    k.box(shop, 0x8a5f3c, 4.5, 0.78, -1.6, 1.7, 0.08, 0.9);
    for (const d of [-0.75, 0.75]) k.box(shop, 0x6a4529, 4.5 + d, 0.38, -1.6, 0.08, 0.74, 0.8);
    for (let i = 0; i < 4; i++) for (const n of [-1.82, -1.38]) for (let j = 0; j < 3 + (i % 2); j++) k.box(shop, cloth[(i * 2 + j + (n < -1.5 ? 1 : 0)) % 6], 3.9 + i * 0.4, 0.85 + j * 0.05, n, 0.33, 0.045, 0.36);
    k.box(shop, RED, 7.4, 0.52, -4.4, 0.7, 1.04, 2.6);
    k.box(shop, 0xeeeae0, 7.4, 1.07, -4.4, 0.8, 0.06, 2.7);
    k.box(shop, 0x22252a, 7.35, 1.25, -3.8, 0.3, 0.3, 0.36);
    for (let i = 0; i < 5; i++) k.cyl(shop, i % 2 ? RED : 0xffffff, 7.3, 1.16, -4.4 - i * 0.2, 0.045, 0.045, 0.11, 10);

    // ---- the canopy: a white ceiling, the deep red edge, lamps in it, posts at its ends. Over the covered patio it goes round the corner
    for (const [s0, s2, a, c] of [[-7.6, 28.2, 0, REACH], [-7.6, 0.3, -11.4, 0]]) {
      k.box(under, 0xf4f3ee, (s0 + s2) / 2, CANOPY + 0.04, (a + c) / 2, s2 - s0, 0.08, c - a);
      k.box(flat, 0x9b958a, (s0 + s2) / 2, CANOPY + 0.42, (a + c) / 2, s2 - s0 - 0.1, 0.06, c - a - 0.1);
    }
    const edge = (s0: number, a: number, s2: number, c: number): void => k.box(satin, RED, (s0 + s2) / 2, CANOPY + 0.24, (a + c) / 2, Math.max(s2 - s0, 0.12), 0.56, Math.max(c - a, 0.12));
    edge(-7.7, REACH, 28.3, REACH);
    edge(28.3, 0, 28.3, REACH);
    edge(-7.7, -11.5, -7.7, REACH);
    edge(-7.7, -11.5, 0.6, -11.5);
    for (const s of [-6, -3, 0.6, 3.6, 6.8, 11, 15.2, 19.4, 23.6]) k.cyl(lamp, 0xffffff, s, CANOPY - 0.02, 1.8, 0.17, 0.17, 0.05, 14);
    for (const n of [-2, -5.5, -9]) k.cyl(lamp, 0xffffff, -3.8, CANOPY - 0.02, n, 0.17, 0.17, 0.05, 14);
    for (const [s, n] of [[-7.3, 3.3], [-7.3, -3.8], [-7.3, -11.1]]) k.box(wall, WHITE, s, CANOPY / 2, n, 0.42, CANOPY, 0.42);

    // ---- the wash rooms, and posts to keep the cars off the wall
    for (const [s, round] of [[10.6, true], [13.4, false]] as const) {
      k.box(flat, 0xb9bcc0, s, 1.1, 0.06, 1.16, 2.24, 0.2);
      k.box(flat, 0xf4f2ec, s, 1.08, 0.13, 1, 2.12, 0.12);
      k.box(flat, 0xa9adb2, s + 0.38, 1.02, 0.21, 0.05, 0.16, 0.06);
      k.cyl(flat, 0x23508f, s, 1.62, 0.2, 0.15, 0.15, 0.02, round ? 20 : 3, 0, Math.PI / 2);
    }
    for (let i = 0; i < 8; i++) {
      const s = 10 + i * 2.4;
      k.cyl(flat, 0xf4f2ec, s + 1.4, 0.5, 0.62, 0.08, 0.08, 1, 10);
      k.cyl(flat, RED, s + 1.4, 0.84, 0.62, 0.084, 0.084, 0.1, 10);
      k.cyl(flat, RED, s + 1.4, 0.66, 0.62, 0.084, 0.084, 0.05, 10);
    }
    for (const [s, n] of TABLES) table(b, k, flat, s, n);
    // the bin with its red lid
    k.box(flat, 0xb7a58c, 8.7, 0.55, 0.55, 0.6, 1.1, 0.6);
    k.box(satin, RED, 8.7, 1.13, 0.55, 0.64, 0.08, 0.64);
    const patio = new THREE.ShapeGeometry(new THREE.Shape(PATIO.map(([s, n]) => new THREE.Vector2(s, -n))));
    patio.rotateX(-Math.PI / 2);
    k.add(patio, flat, 0xb1aa9d, 0, 0.05, 0);
    // beds of gravel round the trees
    for (const [s, n] of TREES) {
      k.cyl(flat, 0x8b6f58, s, 0.05, n, 1.15, 1.15, 0.05, 20);
      const rim = new THREE.TorusGeometry(1.18, 0.07, 6, 22);
      rim.rotateX(Math.PI / 2);
      k.add(rim, flat, 0xc4bcae, s, 0.08, n);
    }
    // what holds the neon up
    for (const d of [-0.6, 0.6]) k.box(flat, 0x3a3d42, 4.4 + d, TALL + 0.5, -0.35, 0.07, 1.1, 0.07);
    k.cyl(glowMat(), 0xff5a4a, 4.4, TALL + 0.14, -0.2, 0.03, 0.03, 1.6, 6, 0, 0, Math.PI / 2);
  });
  adopt(b, k.flush(g));
  b.root.add(g);
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material !== glowMat()) o.castShadow = o.receiveShadow = true;
  });
  yield 'company house';

  // ---- pictures: the wall of goods, the neon
  const pic = (w: number, h: number, m: THREE.Material, s: number, y: number, n: number): void => {
    const mesh = new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(w, h)), m);
    const [x, z] = at(s, n);
    mesh.position.set(x, y, z);
    mesh.rotation.y = TURN;
    b.root.add(mesh);
  };
  const t = canvasTexture(b, 1024, 384, goods);
  pic(8, 2.95, b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.2 })), 0.2, 0.62), 4.5, 1.53, ROOM.n0 + 0.07);
  const sign = canvasTexture(b, 512, 560, neon);
  pic(3.3, 3.6, b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ map: sign, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: 0.25, roughness: 0.5, transparent: true, depthWrite: false, side: THREE.DoubleSide })), 0.25, 1.5), 4.4, TALL + 1.95, -0.2);
  yield 'company pictures';

  // ---- solid, the till, people
  footprintColliders(b, WALLS.map(([s, n]) => at(s, n)), 0, TALL);
  for (const [s, n] of [[-7.3, 3.3], [-7.3, -3.8], [-7.3, -11.1]]) {
    const [x, z] = at(s, n);
    b.collider(x - 0.28, x + 0.28, z - 0.28, z + 0.28, 0, CANOPY, true);
  }
  const [dx, dz] = at(6.9, 1.1);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(dx, 0, dz, new THREE.Vector3()), radius: 2.4, label: 'In-N-Out Company Store', hint: 'shirts, caps and mugs', catalog: 'in-n-out-store' });
  const who = (s: number, n: number, ds: number, dn: number, pose: 'hold' | 'free' | 'gawk' | 'pockets') => {
    const [x, z] = at(s, n);
    return { x, y: 0.05, z, yaw: Math.atan2(ds * S[0] + dn * N[0], ds * S[1] + dn * N[1]), pose };
  };
  standers(b, 'company', [who(8.15, -4.2, -1, 0, 'free'), who(3.1, -2.6, -0.6, 0.5, 'hold'), who(5.6, -5.2, -0.3, -1, 'gawk'), who(1.5, 2.1, 0.5, -1, 'gawk'), who(-1.4, 1.2, 1, 0.2, 'hold'), who(-0.9, 2.3, 0.4, -1, 'pockets')]);
  yield 'company people';
  const origin = { x: COMPANY_AT.x, z: COMPANY_AT.z };
  yield* plant(b, TREES.flatMap(([s, n], i) => {
    const [x, z] = at(s, n);
    return [LEAF, x + origin.x, z + origin.z, 6.4 + i * 0.8];
  }), origin);
  const [px, pz] = at(-11.4, 9.2);
  yield* plant(b, [FAN, px + origin.x, pz + origin.z, 10.5], origin);
}
