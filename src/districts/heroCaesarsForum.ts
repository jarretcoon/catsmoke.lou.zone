// The Forum Shops' front on the Boulevard: the copy of Rome's Trevi Fountain, with its giant columns, the coffered niche behind
// Oceanus, the lit name over it and the statues along the top. Its spot along the mall's front is judged from photos.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Roman, statue } from './heroCaesarsKit.ts';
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

/**
 * Stands with its back to the mall at `x` and faces the Boulevard (east), centred on `z`.
 * `water` is the court's pool material.
 */
export function forumFront(b: DistrictBuilder, x: number, y0: number, z: number, water: THREE.Material): void {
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

  const white = new Pile();
  for (const u of [-12, -6.4, 6.4, 12]) statue(white, x + 0.9, y0 + 19.6, z + u, 4.6);
  for (const u of [-9.2, 9.2]) statue(white, x + 0.6, y0 + 4, z + u, 5);
  statue(white, x + 3.4, y0 + 2.6, z, 6.2); // Oceanus
  for (const s of [-1, 1]) {
    // a sea horse rearing on each side of him
    const body = new THREE.SphereGeometry(1, 10, 8);
    body.scale(1, 0.8, 1.5);
    white.add(body, x + 6.2, y0 + 2.1, z + s * 7, s * 0.5, 0, 0);
    white.bar(new THREE.Vector3(x + 6.2, y0 + 2.3, z + s * 7.7), new THREE.Vector3(x + 6.4, y0 + 4.3, z + s * 8.8), 0.42, 7);
    white.add(new THREE.BoxGeometry(0.6, 0.65, 1.4), x + 6.5, y0 + 4.5, z + s * 9.2, s * 0.6, 0, 0);
  }
  white.mesh(b, solid(b, 0xe4ded0, 0.6), true);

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
  board(b, 27, 7.4, x + 0.14, y0 + 22.7, z, Math.PI / 2, 24, sign, 0.88);
}
