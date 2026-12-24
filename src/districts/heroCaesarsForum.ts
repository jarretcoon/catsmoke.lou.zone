// The Forum Shops' front on the Boulevard: the copy of Rome's Trevi Fountain, with its giant columns, the coffered niche behind
// Oceanus, the lit name over it and the statues along the top. Its spot along the mall's front is judged from photos.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Roman } from './heroCaesarsKit.ts';
import { people, type Stand } from './heroCaesarsPorch.ts';
import { Pile, board, solid, throughHaze, words } from './heroNynyKit.ts';

const W = 42; // the whole front, north to south

/** The niche: an arch with a coffered half dome and a gilded shell. */
const niche = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.clearRect(0, 0, w, h);
  const arch = () => {
    c.beginPath();
    c.arc(w / 2, w / 2, w / 2 - 3, Math.PI, 0);
    c.lineTo(w - 3, h);
    c.lineTo(3, h);
    c.closePath();
  };
  arch();
  c.fillStyle = '#5a4a36';
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = '#cbbd9d';
  c.fillRect(0, 0, w, w * 0.62);
  c.strokeStyle = '#8d7a58';
  c.lineWidth = w * 0.012;
  for (let i = -8; i <= 8; i++) {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(w / 2 + i * w * 0.11, 0);
      c.lineTo(w / 2 + i * w * 0.11 + s * w * 0.4, w * 0.62);
      c.stroke();
    }
  }
  // gold shell at the crown
  c.fillStyle = '#d9a934';
  c.beginPath();
  c.moveTo(w / 2, w * 0.2);
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    c.lineTo(w / 2 + Math.cos(a) * w * 0.17, w * 0.14 + Math.sin(a) * w * 0.09);
  }
  c.fill();
  c.fillStyle = '#d3c5a4';
  c.fillRect(0, w * 0.62, w, w * 0.04);
  for (const u of [0.14, 0.32, 0.68, 0.86]) c.fillRect(w * u - w * 0.03, w * 0.66, w * 0.06, h);
  c.restore();
  arch();
  c.strokeStyle = '#ece2c8';
  c.lineWidth = w * 0.05;
  c.stroke();
};

/** The dark glazing under the attic with the name on it. */
const sign = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = '#17233a';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#33476a';
  c.lineWidth = h * 0.012;
  for (let i = 0; i <= 12; i++) {
    c.strokeRect((w * i) / 12, 0, w / 12, h / 2);
    c.strokeRect((w * i) / 12, h / 2, w / 12, h / 2);
  }
  c.strokeStyle = '#c99b3c';
  c.lineWidth = h * 0.02;
  c.beginPath();
  c.arc(w / 2, h * 0.42, h * 0.3, 0.3 * Math.PI, 0.7 * Math.PI, true);
  c.stroke();
  const font = "700 #px 'Trebuchet MS', Arial, sans-serif";
  words(c, 'THE', w / 2, h * 0.17, w * 0.3, h * 0.19, font, '#ffffff');
  words(c, 'FORUM SHOPS', w / 2, h * 0.4, w * 0.62, h * 0.23, font, '#ffffff');
  words(c, 'CAESARS PALACE', w / 2, h * 0.72, w * 0.42, h * 0.17, font, '#ffffff');
};

/** A niche beside the great one: a shell over a lamp-lit hollow, and a carved panel of figures above it. */
const sideNiche = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = '#cbbd9f';
  c.fillRect(0, 0, w, h);
  const u = w / 100;
  const frame = (x: number, y: number, fw: number, fh: number) => {
    c.fillStyle = '#efe5cd';
    c.fillRect(x, y, fw, fh);
    c.fillStyle = '#9c8c6c';
    c.fillRect(x + 3 * u, y + 3 * u, fw - 6 * u, fh - 6 * u);
  };
  frame(8 * u, h * 0.05, 84 * u, h * 0.24);
  // the panel: people side by side in low relief, lit from the left
  for (let i = 0; i < 6; i++) {
    const x = (20 + i * 12) * u;
    const y = h * 0.265;
    const tall = h * (0.165 + 0.012 * ((i * 7) % 3));
    for (const [off, tone] of [[1.6, '#6f6046'], [0, '#e2d6b8']] as const) {
      c.fillStyle = tone;
      c.beginPath();
      c.arc(x + off * u, y - tall, 3 * u, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(x + (off - 4) * u, y - tall + 4 * u);
      c.lineTo(x + (off + 4) * u, y - tall + 4 * u);
      c.lineTo(x + (off + 5.5) * u, y);
      c.lineTo(x + (off - 5.5) * u, y);
      c.fill();
      c.lineWidth = 2.2 * u;
      c.strokeStyle = tone;
      c.beginPath();
      c.moveTo(x + (off + 3) * u, y - tall + 7 * u);
      c.lineTo(x + (off + (i % 2 ? 9 : 6)) * u, y - tall + (i % 2 ? 1 : 14) * u);
      c.stroke();
    }
    c.strokeStyle = 'rgba(90,75,50,0.6)';
    c.lineWidth = 0.7 * u;
    for (const d of [-2, 0.4, 2.6]) {
      c.beginPath();
      c.moveTo(x + d * u, y - tall * 0.6);
      c.lineTo(x + d * 1.5 * u, y);
      c.stroke();
    }
  }
  // the hollow
  const hollow = (r: number) => {
    c.beginPath();
    c.arc(w / 2, h * 0.5, r * u, Math.PI, 0);
    c.lineTo(w / 2 + r * u, h);
    c.lineTo(w / 2 - r * u, h);
    c.closePath();
  };
  c.fillStyle = '#efe5cd';
  hollow(42);
  c.fill();
  const deep = c.createLinearGradient(0, h * 0.35, 0, h);
  deep.addColorStop(0, '#6d5f49');
  deep.addColorStop(0.55, '#a48a5e');
  deep.addColorStop(1, '#f0c078');
  c.fillStyle = deep;
  hollow(35);
  c.fill();
  const side = c.createLinearGradient(w / 2 - 35 * u, 0, w / 2 + 35 * u, 0);
  side.addColorStop(0, 'rgba(40,28,12,0.6)');
  side.addColorStop(0.4, 'rgba(40,28,12,0)');
  side.addColorStop(1, 'rgba(40,28,12,0.4)');
  c.fillStyle = side;
  hollow(35);
  c.fill();
  c.strokeStyle = '#d8c8a4';
  c.lineWidth = 1.4 * u;
  for (let i = 1; i < 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    c.beginPath();
    c.moveTo(w / 2, h * 0.5);
    c.lineTo(w / 2 + Math.cos(a) * 34 * u, h * 0.5 + Math.sin(a) * 34 * u);
    c.stroke();
  }
  c.fillStyle = '#efe5cd';
  c.fillRect(w / 2 - 44 * u, h * 0.495, 88 * u, 3.4 * u);
};

/**
 * Stands with its back to the mall at `x` and faces the Boulevard (east), centred on `z`.
 * `water` is the court's pool material.
 */
export function* forumFront(b: DistrictBuilder, x: number, y0: number, z: number, water: THREE.Material): Generator<string, void, void> {
  // one stone of its own, so it can take the purple floodlight the real one wears at night
  const lit = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ color: 0xcfc3a6, roughness: 0.75, emissive: 0x6d3aa8, emissiveIntensity: 0 })));
  b.nightGlow(lit, 0, 0.42);
  const wall = new Pile();
  const box = (pile: Pile, w: number, h: number, d: number, px: number, py: number, pz: number) => pile.add(new THREE.BoxGeometry(w, h, d), px, py, pz);
  box(wall, 4, 20, W, x - 2, y0 + 10, z);
  box(wall, 4, 6, W * 0.72, x - 2, y0 + 23, z);
  box(wall, 5.4, 1.2, W + 1.6, x - 1.6, y0 + 19, z); // cornice
  box(wall, 5.4, 0.9, W * 0.74, x - 1.6, y0 + 26.4, z);
  for (let u = -W * 0.36; u <= W * 0.36; u += 1.1) box(wall, 0.3, 0.9, 0.3, x + 0.7, y0 + 27.3, z + u);
  box(wall, 0.5, 0.25, W * 0.73, x + 0.7, y0 + 27.9, z);
  b.collider(x - 4, x, z - W / 2, z + W / 2, y0, y0 + 20, true);
  wall.mesh(b, lit, true);

  const t = new Roman(b);
  for (const u of [-19, -12, -6.4, 6.4, 12, 19]) {
    box(t.stone, 2.6, 3.4, 2.6, x + 1.6, y0 + 1.7, z + u);
    t.column(x + 1.6, y0 + 3.4, z + u, 14.2, 0.85);
    box(t.stone, 3.4, 1.6, 3.4, x + 1.2, y0 + 18.4, z + u);
    b.collider(x + 0.3, x + 2.9, z + u - 1.3, z + u + 1.3, y0, y0 + 19, true);
  }
  t.mesh();

  // the marble: four along the top, one in each side niche, and the sea god with his two horses over the water
  const east = Math.PI / 2;
  const row = (kinds: readonly Stand['kind'][], u: readonly number[], out: number, h: number, on: number): Stand[] => kinds.map((kind, i) => ({ kind, x: x + out, z: z + u[i], h, yaw: east, on }));
  yield* people(b, y0 + 19.2, row(['goddess', 'senator', 'goddess', 'senator'], [-12, -6.4, 6.4, 12], 1.2, 3.6, 0.7), false);
  yield* people(b, y0 + 3.4, row(['goddess', 'senator'], [-9.2, 9.2], 1, 3.6, 1.1));
  yield* people(b, y0 + 0.6, [...row(['oceanus'], [0], 3, 5.4, 2.3), { kind: 'seahorse', x: x + 4, z: z - 5.6, h: 3.1, yaw: east + 0.55, on: 0.9 }, { kind: 'seahorse', x: x + 4, z: z + 5.6, h: 3.1, yaw: east - 0.55, on: 0.9 }], true, false);
  yield 'forum marble';

  const rock = new Pile();
  for (let i = 0; i < 26; i++) {
    const u = (b.rand() - 0.5) * 20;
    const out = 1.5 + b.rand() * 3.5;
    const r = 0.7 + b.rand() * 1.1;
    const g = new THREE.IcosahedronGeometry(r, 0);
    g.scale(1, 0.65 + 0.4 * (1 - Math.abs(u) / 10), 1);
    rock.add(g, x + out, y0 + 0.5, z + u, b.rand(), b.rand() * 3, 0);
  }
  rock.mesh(b, solid(b, 0xb7aa90, 0.95), true);

  const pool = new THREE.PlaneGeometry(6, 30); // shallow: the Boulevard is close
  pool.rotateX(-Math.PI / 2);
  const surface = new Pile();
  surface.add(pool, x + 3.6, y0 + 0.55, z);
  surface.mesh(b, water);
  const rim = new Pile();
  box(rim, 0.7, 0.9, 31, x + 6.8, y0 + 0.45, z);
  for (const s of [-1, 1]) box(rim, 6.6, 0.9, 0.7, x + 3.5, y0 + 0.45, z + s * 15.2);
  rim.mesh(b, solid(b, 0xd6cfbd, 0.8));
  b.collider(x, x + 7.2, z - 15.6, z + 15.6, y0, y0 + 0.9, true);

  board(b, 9.8, 15.6, x + 0.12, y0 + 9.2, z, Math.PI / 2, 26, niche, 0.55, true);
  for (const s of [-1, 1]) {
    board(b, 4.2, 12.6, x + 0.13, y0 + 9.6, z + s * 9.2, Math.PI / 2, 30, sideNiche, 0.5, true);
    board(b, 4.6, 12.6, x + 0.13, y0 + 9.6, z + s * 15.5, Math.PI / 2, 30, sideNiche, 0.5, true);
  }
  board(b, 27, 7.4, x + 0.14, y0 + 22.7, z, Math.PI / 2, 24, sign, 0.88);
}
