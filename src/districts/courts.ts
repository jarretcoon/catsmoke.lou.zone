// Tennis, pickleball and basketball courts: the map has a hundred of them as bare outlines, drawn to the lines. Each gets its own paint with the run-off
// round it, and a net or two hoops. Playing fields are grass (stripGround.ts) with their lines on it. One picture and two meshes a tile, whatever it holds.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Area } from '../world/buildingGen.ts';
import { GROUND_NIGHT, lampLit } from '../world/groundGlow.ts';
import { glowing, Pile } from './heroNynyKit.ts';
import { picture } from './heroParisKit.ts';
import { courtOf, type Court } from './courtPlan.ts';

/** Pixels a metre in the picture, and each kind's place on it (left, top) with its size in metres, run-off included. */
const PX = 14;
const SHEET = { tennis: { x: 0, y: 0, w: 36, h: 18 }, basketball: { x: 0, y: 18, w: 32, h: 18 }, pickleball: { x: 32, y: 18, w: 18, h: 10 } } as const;
const [SHEET_W, SHEET_H] = [50 * PX, 36 * PX];

type G = CanvasRenderingContext2D;

function paint(g: G): void {
  const court = (k: keyof typeof SHEET, round: string, body: string, l: number, w: number, lines: (box: (x0: number, z0: number, x1: number, z1: number, fill?: string) => void) => void): void => {
    const s = SHEET[k];
    g.save();
    g.beginPath();
    g.rect(s.x * PX, s.y * PX, s.w * PX, s.h * PX);
    g.clip();
    g.translate((s.x + s.w / 2) * PX, (s.y + s.h / 2) * PX);
    g.scale(PX, PX);
    g.fillStyle = round;
    g.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
    g.fillStyle = body;
    g.fillRect(-l / 2, -w / 2, l, w);
    g.strokeStyle = '#f2f3ee';
    g.lineWidth = 0.1;
    g.strokeRect(-l / 2, -w / 2, l, w);
    lines((x0, z0, x1, z1, fill) => {
      if (fill) {
        g.fillStyle = fill;
        g.fillRect(x0, z0, x1 - x0, z1 - z0);
      }
      g.strokeRect(x0, z0, x1 - x0, z1 - z0);
    });
    // worn and dusty in patches
    let r = 9;
    const rnd = (): number => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,240,214,0.05)' : 'rgba(20,20,24,0.05)';
      g.fillRect((rnd() - 0.5) * s.w, (rnd() - 0.5) * s.h, 0.4 + rnd() * 1.6, 0.3 + rnd());
    }
    g.restore();
  };
  court('tennis', '#4a7a5c', '#33639a', 23.77, 10.97, (box) => {
    box(-23.77 / 2, -4.115, 23.77 / 2, 4.115);
    box(-6.4, -4.115, 6.4, 4.115);
    box(-6.4, 0, 6.4, 0);
  });
  court('pickleball', '#3f6f86', '#2f8a63', 13.41, 6.1, (box) => {
    box(-2.13, -3.05, 2.13, 3.05, '#c9803e');
    box(-6.7, 0, -2.13, 0);
    box(2.13, 0, 6.7, 0);
  });
  court('basketball', '#6d7278', '#9c5b3c', 28, 15, (box) => {
    box(0, -7.5, 0, 7.5);
    for (const s of [-1, 1]) {
      box(Math.min(s * 14, s * 8.2), -2.45, Math.max(s * 14, s * 8.2), 2.45, '#2f4f7a');
      g.beginPath();
      g.arc(s * 8.2, 0, 1.8, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(s * 12.4, 0, 6.75, s < 0 ? -1.38 : Math.PI - 1.38, s < 0 ? 1.38 : Math.PI + 1.38);
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 0, 1.8, 0, Math.PI * 2);
    g.stroke();
  });
}

/** Lays the courts and field lines whose outlines are among `areas`; `y` is the ground they lie on. */
export function layCourts(b: DistrictBuilder, areas: readonly Area[], origin: readonly [number, number], y: number): void {
  const all = areas.map(courtOf).filter((c): c is Court => c !== null);
  if (!all.length) return;
  const [pos, uv, linePos]: number[][] = [[], [], []];
  const [dark, white, orange, steel] = Array.from({ length: 4 }, () => new Pile());
  for (const c of all) {
    const at = (u: number, v: number, up = 0): [number, number, number] => [c.x + c.dx * u - c.dz * v - origin[0], y + up, c.z + c.dz * u + c.dx * v - origin[1]];
    const ry = Math.atan2(-c.dz, c.dx);
    if (c.kind === 'field') {
      // white lines on the grass, four inches wide (drawn wider, or they are gone from across the road)
      const line = (u0: number, v0: number, u1: number, v1: number): void => {
        const w = 0.09;
        const [a, d] = [Math.abs(u1 - u0) > Math.abs(v1 - v0) ? [0, w] : [w, 0], [Math.min(u0, u1), Math.max(u0, u1), Math.min(v0, v1), Math.max(v0, v1)]];
        const [p, q, r, s] = [at(d[0] - a[0], d[3] + a[1], 0.02), at(d[1] + a[0], d[3] + a[1], 0.02), at(d[1] + a[0], d[2] - a[1], 0.02), at(d[0] - a[0], d[2] - a[1], 0.02)];
        linePos.push(...p, ...q, ...r, ...p, ...r, ...s);
      };
      const [l, w] = [c.long / 2, c.wide / 2];
      for (const s of [-1, 1]) {
        line(-l, s * w, l, s * w);
        line(s * l, -w, s * l, w);
      }
      if (c.sport === 'american_football') for (let k = -10; k <= 10; k++) line((k * (l - 9.1)) / 10, -w, (k * (l - 9.1)) / 10, w);
      else {
        line(0, -w, 0, w);
        const r = Math.min(9.15, w * 0.3);
        for (let i = 0; i < 24; i++) {
          const [a0, a1] = [(i * Math.PI) / 12, ((i + 1) * Math.PI) / 12];
          line(Math.cos(a0) * r, Math.sin(a0) * r, Math.cos(a1) * r, Math.sin(a1) * r);
        }
      }
      continue;
    }
    const s = SHEET[c.kind];
    const [hu, hv] = [(s.w / 2) * c.scaleLong, (s.h / 2) * c.scaleWide];
    const [u0, u1, v0, v1] = [(s.x * PX + 1) / SHEET_W, ((s.x + s.w) * PX - 1) / SHEET_W, 1 - ((s.y + s.h) * PX - 1) / SHEET_H, 1 - (s.y * PX + 1) / SHEET_H];
    const [p, q, r, t] = [at(-hu, hv, 0.012), at(hu, hv, 0.012), at(hu, -hv, 0.012), at(-hu, -hv, 0.012)];
    pos.push(...p, ...q, ...r, ...p, ...r, ...t);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    if (c.kind === 'basketball') {
      for (const e of [-1, 1]) {
        const end = e * 14 * c.scaleLong;
        const [px, , pz] = at(end + e * 1.1, 0);
        steel.add(new THREE.CylinderGeometry(0.08, 0.1, 3.5, 8), px, y + 1.75, pz);
        const [bx, , bz] = at(end - e * 1.1, 0);
        steel.bar(new THREE.Vector3(px, y + 3.4, pz), new THREE.Vector3(bx, y + 3.3, bz), 0.06, 5);
        white.add(new THREE.BoxGeometry(0.05, 1.05, 1.8), bx, y + 3.4, bz, 0, ry);
        const [ox, , oz] = at(end - e * 1.42, 0);
        orange.add(new THREE.TorusGeometry(0.24, 0.02, 5, 14).rotateX(Math.PI / 2), ox, y + 3.05, oz);
        const [sx, , sz] = at(end - e * 1.14, 0);
        orange.add(new THREE.BoxGeometry(0.02, 0.05, 0.6), sx, y + 3.5, sz, 0, ry);
        b.collider(px - 0.15, px + 0.15, pz - 0.15, pz + 0.15, 0, 3.4, true);
      }
      continue;
    }
    const half = (c.kind === 'tennis' ? 6.4 : 3.35) * c.scaleWide;
    const tall = c.kind === 'tennis' ? 0.99 : 0.89;
    for (const e of [-1, 1]) {
      const [px, , pz] = at(0, e * half);
      steel.add(new THREE.CylinderGeometry(0.045, 0.045, tall + 0.08, 7), px, y + (tall + 0.08) / 2, pz);
    }
    const [nx, , nz] = at(0, 0);
    dark.add(new THREE.BoxGeometry(0.015, tall - 0.16, half * 2), nx, y + 0.1 + (tall - 0.16) / 2, nz, 0, ry);
    white.add(new THREE.BoxGeometry(0.03, 0.07, half * 2), nx, y + tall, nz, 0, ry);
  }
  const add = (p: number[], m: THREE.Material, t?: number[]): void => {
    if (!p.length) return;
    const g = b.res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    if (t) g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2));
    g.computeVertexNormals();
    const o = new THREE.Mesh(g, m);
    o.receiveShadow = true;
    b.add(o);
  };
  // (over every other cover, which is pushed back by up to three)
  const over = { polygonOffset: true, polygonOffsetFactor: -3.4, polygonOffsetUnits: -3.4 } as const;
  if (pos.length) {
    const map = picture(b, SHEET_W, SHEET_H, paint, false);
    add(pos, b.nightGlow(b.res.material(lampLit(new THREE.MeshStandardMaterial({ map, roughness: 0.92, ...over }))), 0, GROUND_NIGHT), uv);
  }
  add(linePos, b.nightGlow(b.res.material(lampLit(new THREE.MeshStandardMaterial({ color: 0xe9ece4, roughness: 1, ...over }))), 0, GROUND_NIGHT));
  dark.mesh(b, glowing(b, 0x1d2622, 0x1d2622, 0.2));
  white.mesh(b, glowing(b, 0xf0f1ec, 0xd8cdb8, 0.25));
  orange.mesh(b, glowing(b, 0xe2622a, 0xe2622a, 0.3));
  steel.mesh(b, glowing(b, 0x4a5058, 0x4a4238, 0.25));
}
