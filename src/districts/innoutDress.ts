// What makes an In-N-Out look like one, from photographs of the restaurants in Las Vegas, over the room of src/world/innoutRoom.ts: red lamps with white
// globes over the tables, white partitions with a red cap and two red lines, the drinks counter, old photographs in red frames. The one on the LINQ
// Promenade has more: black and white checks, a line of green neon with a band of old pictures over it, and white columns that open into palm leaves.
import * as THREE from 'three';
import type { WorldBuilder } from '../world/builder';
import type { RoomPlan } from '../world/innoutRoom';
import { basic, mat } from '../world/props';
import { Merger } from '../world/southKit';
import { dice, picture } from './peppermillKit';

type G = CanvasRenderingContext2D;
const TOP = 4.2;

/** A stand by the road some seventy years ago: palms, hills, a car with fins, the arrow. */
function roadside(g: G, x: number, y: number, w: number, h: number, seed: number, dark: string, light: string): void {
  const R = dice(seed);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, light);
  sky.addColorStop(1, '#ffffff');
  g.fillStyle = sky;
  g.fillRect(x, y, w, h);
  const ground = y + h * 0.78;
  g.globalAlpha = 0.45;
  g.fillStyle = dark;
  g.beginPath();
  g.moveTo(x, ground);
  for (let i = 0; i <= 8; i++) g.lineTo(x + (i * w) / 8, ground - h * (0.12 + R() * 0.2));
  g.lineTo(x + w, ground);
  g.fill();
  g.globalAlpha = 0.6;
  g.fillRect(x, ground, w, h);
  g.globalAlpha = 1;
  // the stand and its sign
  const sx = x + w * (0.2 + R() * 0.25);
  g.fillStyle = '#ffffff';
  g.fillRect(sx, ground - h * 0.34, w * 0.3, h * 0.34);
  g.fillStyle = dark;
  g.fillRect(sx - w * 0.03, ground - h * 0.38, w * 0.36, h * 0.07);
  g.fillRect(sx + w * 0.04, ground - h * 0.24, w * 0.1, h * 0.12);
  g.fillRect(sx + w * 0.2, ground - h * 0.24, w * 0.05, h * 0.24);
  g.fillRect(sx + w * 0.34, ground - h * 0.62, w * 0.012, h * 0.62);
  g.fillRect(sx + w * 0.3, ground - h * 0.66, w * 0.14, h * 0.13);
  // a car
  const cx = x + w * (0.66 + R() * 0.08);
  g.beginPath();
  g.roundRect(cx, ground - h * 0.12, w * 0.24, h * 0.1, h * 0.03);
  g.fill();
  g.beginPath();
  g.roundRect(cx + w * 0.06, ground - h * 0.2, w * 0.11, h * 0.1, h * 0.03);
  g.fill();
  for (const q of [0.05, 0.19]) {
    g.beginPath();
    g.arc(cx + w * q, ground - h * 0.01, h * 0.045, 0, Math.PI * 2);
    g.fill();
  }
  // palms
  g.strokeStyle = dark;
  for (const q of [0.08, 0.92]) {
    const [px, tall] = [x + w * q, h * (0.52 + R() * 0.14)];
    g.lineWidth = Math.max(1.5, w * 0.014);
    g.beginPath();
    g.moveTo(px, ground);
    g.lineTo(px + 2, ground - tall);
    g.stroke();
    g.lineWidth = Math.max(1, w * 0.01);
    for (let a = 0; a < 7; a++) {
      const t = Math.PI + (a / 6) * Math.PI;
      g.beginPath();
      g.moveTo(px + 2, ground - tall);
      g.quadraticCurveTo(px + 2 + Math.cos(t) * w * 0.06, ground - tall + Math.sin(t) * h * 0.1, px + 2 + Math.cos(t) * w * 0.09, ground - tall + Math.sin(t) * h * 0.02 + h * 0.06);
      g.stroke();
    }
  }
  g.restore();
}

/** One leaf, cut out of a sheet of white plaster: `long` from the stem, bent down towards its end. */
function leaf(long: number, wide: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const n = 7;
  s.moveTo(0, 0.05);
  for (let i = 0; i < n; i++) {
    const [a, e] = [(i + 0.25) / n, (i + 0.95) / n];
    const w = wide * Math.sin(Math.PI * Math.min(0.96, a * 0.85 + 0.14));
    s.lineTo(a * long, w * 0.45);
    s.lineTo(e * long, w);
  }
  s.lineTo(long, 0);
  for (let i = n - 1; i >= 0; i--) {
    const [a, e] = [(i + 0.25) / n, (i + 0.95) / n];
    const w = wide * Math.sin(Math.PI * Math.min(0.96, a * 0.85 + 0.14));
    s.lineTo(e * long, -w);
    s.lineTo(a * long, -w * 0.45);
  }
  s.lineTo(0, -0.05);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i) / long;
    p.setY(i, p.getY(i) + 0.42 * t - 0.62 * t * t);
  }
  g.computeVertexNormals();
  return g;
}

export function innoutDress(b: WorldBuilder, p: RoomPlan, linq = false): void {
  const m = new Merger();
  const { width: W, depth: D, counter: C } = p;
  const [X, Z] = [(u: number) => p.x + u, (v: number) => p.z + v];
  const white = mat(0xf6f5f1, 0.4);
  const red = mat(0xc4161c, 0.4);
  const steel = mat(0xb9bdc4, 0.28, 0.75);
  const black = mat(0x1b1c1f, 0.5);
  const globe = basic(0xfff4dc);
  const solid = (u0: number, u1: number, v0: number, v1: number, y1: number) => void b.collider(X(u0), X(u1), Z(v0), Z(v1), 0, y1, true);

  // a lamp over every table
  for (const [u, v] of p.tables) {
    m.at(red, new THREE.CylinderGeometry(0.012, 0.012, TOP - 2.62, 6), X(u), (TOP + 2.62) / 2, Z(v));
    m.at(red, new THREE.CylinderGeometry(0.05, 0.13, 0.13, 16), X(u), 2.62, Z(v));
    m.at(globe, new THREE.SphereGeometry(0.15, 16, 10).scale(1, 0.72, 1), X(u), 2.48, Z(v));
    m.at(red, new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12), X(u), TOP - 0.02, Z(v));
  }

  // partitions along the aisle, one to a row of tables, with the walkways left open between them
  const wall = (u: number, v: number, long: number) => {
    m.box(white, X(u), 0.52, Z(v), 0.13, 1.04, long);
    m.box(red, X(u), 1.075, Z(v), 0.2, 0.07, long + 0.07);
    for (const y of [0.78, 0.88]) m.box(red, X(u), y, Z(v), 0.142, 0.035, long + 0.012);
    solid(u - 0.1, u + 0.1, v - long / 2, v + long / 2, 1.1);
  };
  const rows = [...new Set(p.tables.map((t) => t[1]))];
  const inner = ([-1, 1] as const).map((s) => {
    const us = p.tables.filter((t) => t[0] * s > 0).map((t) => Math.abs(t[0]));
    return us.length ? s * (Math.min(...us) - 0.78) : null;
  });
  inner.forEach((u, side) => {
    if (u === null || Math.abs(u - p.aisle) < 1.1) return;
    rows.forEach((v, i) => {
      if (!p.tables.some((t) => t[1] === v && t[0] * (side ? 1 : -1) > 0)) return;
      if (linq && i === 1) column(u, v);
      else wall(u, v, 1.15);
    });
  });

  /** A white column that opens under the ceiling into a crown of leaves, lit from its neck. */
  function column(u: number, v: number): void {
    m.at(white, new THREE.CylinderGeometry(0.25, 0.27, 3.3, 24), X(u), 1.65, Z(v));
    m.at(white, new THREE.CylinderGeometry(0.44, 0.28, 0.4, 24), X(u), 3.42, Z(v));
    m.at(basic(0xffd9a0), new THREE.CylinderGeometry(0.36, 0.36, 0.02, 20), X(u), 3.63, Z(v));
    m.at(red, new THREE.CylinderGeometry(0.29, 0.29, 0.06, 24), X(u), 1.0, Z(v));
    for (let i = 0; i < 9; i++) m.at(white, leaf(1.75 + (i % 3) * 0.18, 0.3), X(u), 3.62 + (i % 2) * 0.1, Z(v), (i * Math.PI * 2) / 9);
    solid(u - 0.27, u + 0.27, v - 0.27, v + 0.27, TOP);
  }

  // the drinks counter on the line's own wall, just inside the front
  const s = Math.sign(p.lineU) || -1;
  const [du, dv, dl] = [s * (W / 2 - 0.5), 2.15, 2.0];
  m.box(white, X(du), 0.47, Z(dv), 0.56, 0.86, dl);
  m.box(mat(0xf2f0ea, 0.2), X(du), 0.92, Z(dv), 0.6, 0.05, dl + 0.04);
  for (const y of [0.84, 0.77]) m.box(red, X(du - s * 0.285), y, Z(dv), 0.008, 0.028, dl);
  for (let i = 0; i < 4; i++) {
    m.box(steel, X(du - s * 0.283), 0.4, Z(dv - dl / 2 + 0.25 + i * 0.5), 0.006, 0.6, 0.46);
    m.box(white, X(du - s * 0.287), 0.4, Z(dv - dl / 2 + 0.25 + i * 0.5), 0.006, 0.58, 0.44);
    m.box(red, X(du - s * 0.297), 0.6, Z(dv - dl / 2 + 0.25 + i * 0.5), 0.02, 0.03, 0.14);
  }
  m.box(steel, X(du + s * 0.1), 1.16, Z(dv - 0.3), 0.3, 0.44, 0.95);
  for (let i = 0; i < 5; i++) {
    m.box(black, X(du - s * 0.07), 1.2, Z(dv - 0.66 + i * 0.18), 0.06, 0.12, 0.05);
    m.box([red, mat(0x2a7a3c, 0.5), mat(0xe8b820, 0.5), mat(0xd86a9c, 0.5), black][i], X(du - s * 0.055), 1.32, Z(dv - 0.66 + i * 0.18), 0.02, 0.09, 0.1);
  }
  for (let i = 0; i < 3; i++) m.at(i % 2 ? red : white, new THREE.CylinderGeometry(0.045, 0.038, 0.34, 12), X(du + s * 0.05), 1.12, Z(dv + 0.4 + i * 0.15));
  m.box(mat(0xf0c838, 0.5), X(du), 0.97, Z(dv + 0.86), 0.2, 0.05, 0.18);
  solid(Math.min(du - 0.29, du + 0.29), Math.max(du - 0.29, du + 0.29), dv - dl / 2, dv + dl / 2, 1.4);

  // old photographs in red frames
  const seen = picture(768, 192, (g) => {
    for (let i = 0; i < 3; i++) roadside(g, i * 256, 0, 256, 192, 21 + i * 7, '#3a3228', '#d8cbb0');
  });
  const photo = mat(0xffffff, 0.6, 0);
  const shown = photo.clone();
  shown.map = seen;
  for (const q of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const v = 2.4 + i * 2.5;
      if (v > C - 1.2) continue;
      m.box(red, X(q * (W / 2 - 0.225)), 2.05, Z(v), 0.03, 0.72, 0.94);
      const g = new THREE.PlaneGeometry(0.86, 0.64);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + ((i + (q > 0 ? 1 : 0)) % 3)) / 3);
      m.at(shown, g, X(q * (W / 2 - 0.245)), 2.05, Z(v), (-q * Math.PI) / 2);
    }

  if (linq) {
    const checks = picture(128, 128, (g, w, h) => {
      g.fillStyle = '#eceae4';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#17181a';
      g.fillRect(0, 0, w / 2, h / 2);
      g.fillRect(w / 2, h / 2, w / 2, h / 2);
      g.strokeStyle = 'rgba(120,120,120,0.5)';
      g.strokeRect(0, 0, w / 2, h / 2);
      g.strokeRect(w / 2, h / 2, w / 2, h / 2);
    });
    const [fw, fd] = [W - 0.4, C - 0.42];
    const floor = new THREE.PlaneGeometry(fw, fd).rotateX(-Math.PI / 2);
    const fu = floor.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < fu.count; i++) fu.setXY(i, (fu.getX(i) * fw) / 0.8, (fu.getY(i) * fd) / 0.8);
    m.at(new THREE.MeshStandardMaterial({ map: checks, roughness: 0.32 }), floor, X(0), 0.042, Z(0.42 + fd / 2));

    // green neon down both sides, the old days above it
    const mural = picture(2048, 192, (g, w, h) => {
      g.fillStyle = '#0c3a22';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) roadside(g, i * (w / 7) + 3, 6, w / 7 - 6, h - 12, 60 + i * 5, '#0a3018', '#58c888');
    });
    const band = new THREE.MeshStandardMaterial({ map: mural, roughness: 0.6, emissive: 0x6a8a74, emissiveMap: mural });
    const neon = basic(0x38f08a);
    for (const q of [-1, 1]) {
      const long = C - 0.8;
      const g = new THREE.PlaneGeometry(long, 0.72);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) * long) / 7.7);
      m.at(band, g, X(q * (W / 2 - 0.23)), 3.62, Z(0.65 + long / 2), (-q * Math.PI) / 2);
      m.box(white, X(q * (W / 2 - 0.3)), 3.17, Z(0.65 + long / 2), 0.2, 0.09, long);
      m.box(neon, X(q * (W / 2 - 0.42)), 3.18, Z(0.65 + long / 2), 0.035, 0.05, long);
      // and round the lower ceiling over the tables
      m.box(white, X(q * (W / 2 - 1.9)), TOP - 0.11, Z(0.65 + long / 2), 0.16, 0.2, long);
      m.box(neon, X(q * (W / 2 - 2.0)), TOP - 0.13, Z(0.65 + long / 2), 0.035, 0.05, long);
      b.light(0x4af09a, 5, 7, X(q * (W / 2 - 1.2)), 3.2, Z(C / 2), 0.9);
    }
  }
  m.flush(b);
}
