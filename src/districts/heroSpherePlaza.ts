// The ground round the Sphere: the ring of pale paving at its foot with the light bars set in it, the bollards along the ring road, the
// black rounded name stones at the three ways in, tall white light masts, planters with benches of concrete, and the painted stalls of
// the open lots south and east. Placed by the photos (black totem with arrows, white masts, striped lots) and the map's ring road; the
// totems' words are ours.
import { PAVING_Y } from '../world/buildingKit.ts';
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { SHELL, m } from '../world/sphere/spec.ts';
import { Pile, board, canvasTexture, glowing, solid } from './heroNynyKit.ts';

const WALL_R = m(SHELL.baseWallR);
/** The paving's outer edge: just short of the ring road. */
const EDGE = 89.4;
const TAU = Math.PI * 2;

/** The totems: bearing (radians from east toward south), and what each says. */
const TOTEMS: ReadonlyArray<{ a: number; r: number; lines: readonly string[] }> = [
  { a: 1.235 * Math.PI, r: 87, lines: ['WEST ENTRY  ↑', 'BOX OFFICE  ↑', 'PARKING  →'] },
  { a: 1.6 * Math.PI, r: 87, lines: ['PLAZA ENTRY  ↑', '←  WEST ENTRY', 'PARKING  →'] },
  { a: 0.16 * Math.PI, r: 87, lines: ['←  ENTRANCES', 'DROP OFF  ↑', 'PARKING  →'] },
  { a: 0.42 * Math.PI, r: 87, lines: ['ENTRANCES  →', 'PARKING  ↓'] },
];

/** How far east and south of the middle the lots reach (m). */
export const LOTS = [140, 216] as const;

/** Rows of parking stalls: the row's two ends on the ground, [x0, z0, x1, z1]; stalls stand square to it on both sides. */
const ROWS: ReadonlyArray<readonly [number, number, number, number]> = [
  [905, -585, 938, -585],
  [1062, -690, 1062, -640],
  [1088, -790, 1088, -770],
  [985, -548, 1050, -548],
  [990, -522, 1060, -522],
  [1000, -496, 1048, -496],
  [1022, -795, 1060, -795],
  [1040, -776, 1062, -776],
  [846, -796, 880, -796],
  [1062, -604, 1100, -604],
  [1060, -582, 1096, -582],
  [1058, -560, 1084, -560],
  [900, -556, 928, -556],
];

function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

export function* spherePlaza(b: DistrictBuilder, cx: number, cz: number, y0: number, blocked: (x: number, z: number, r: number) => boolean): Generator<string, void, void> {
  const at = (a: number, r: number) => ({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, yaw: Math.atan2(Math.cos(a), Math.sin(a)) });

  // ---- the paving: pale slabs laid round the dome, a dark joint every slab
  const slabs = canvasTexture(b, 256, 256, (c) => {
    c.fillStyle = '#b3b1ab';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        const s = 168 + Math.floor(b.rand() * 26);
        c.fillStyle = `rgb(${s},${s - 2},${s - 7})`;
        c.fillRect(i * 64 + (j % 2) * 32 - 32, j * 64, 63, 62);
      }
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = b.rand() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(30,28,24,0.06)';
      c.fillRect(b.rand() * 256, b.rand() * 256, 2, 2);
    }
    c.fillStyle = 'rgba(58,56,52,0.55)';
    for (let j = 0; j < 4; j++) {
      c.fillRect(0, j * 64 + 62, 256, 2);
      for (let i = 0; i < 5; i++) c.fillRect(i * 64 + (j % 2) * 32 - 1, j * 64, 2, 63);
    }
  });
  slabs.wrapS = slabs.wrapT = THREE.RepeatWrapping;
  slabs.anisotropy = 8;
  const seg = 160;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * TAU;
    for (const r of [WALL_R - 0.2, EDGE]) {
      pos.push(cx + Math.cos(a) * r, y0 + PAVING_Y / 3, cz + Math.sin(a) * r);
      uv.push((i / seg) * 108, (r - WALL_R) / 4.8);
    }
    if (i < seg) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const ring = new THREE.BufferGeometry();
  ring.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  ring.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  ring.setIndex(idx);
  ring.computeVertexNormals();
  const paving = new THREE.Mesh(ring, b.res.material(new THREE.MeshStandardMaterial({ map: slabs, roughness: 0.82 })));
  paving.receiveShadow = true;
  b.add(paving);
  // the walk outside the bollards, under the strip map's own kerb pieces, which leave wedges of bare earth between them
  const walk = new THREE.Mesh(new THREE.RingGeometry(EDGE - 0.1, 92.2, seg), solid(b, 0xbdb6a6, 0.95));
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(cx, y0 + PAVING_Y / 2, cz);
  walk.receiveShadow = true;
  b.add(walk);
  yield 'paving';

  // ---- light bars set flush in the paving, running out from the wall like the lines of a dial
  const bars = new Pile();
  const post = new Pile();
  const cap = new Pile();
  const mast = new Pile();
  const lamp = new Pile();
  const tub = new Pile();
  const green = new Pile();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU;
    const p = at(a, i % 3 === 0 ? 82 : 86.4);
    bars.add(new THREE.BoxGeometry(0.09, 0.03, i % 3 === 0 ? 13 : 4), p.x, y0 + 0.001, p.z, 0, p.yaw);
  }
  // bollards along the ring road
  for (let i = 0; i < 150; i++) {
    const a = ((i + 0.5) / 150) * TAU;
    const p = at(a, EDGE - 0.6);
    if (blocked(p.x, p.z, 0.3)) continue;
    post.add(new THREE.CylinderGeometry(0.11, 0.11, 0.95, 10), p.x, y0 + 0.47, p.z);
    cap.add(new THREE.CylinderGeometry(0.115, 0.115, 0.07, 10), p.x, y0 + 0.86, p.z);
    b.collider(p.x - 0.12, p.x + 0.12, p.z - 0.12, p.z + 0.12, y0, y0 + 0.95, true);
  }
  // masts: a white pole with two arms, outside the ring road where the lots begin
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.3) / 14) * TAU;
    const p = at(a, 101);
    if (blocked(p.x, p.z, 0.5) || (p.x < 880 && p.z > -690)) continue;
    mast.add(new THREE.CylinderGeometry(0.09, 0.16, 11, 10), p.x, y0 + 5.5, p.z);
    mast.add(new THREE.CylinderGeometry(0.34, 0.34, 0.6, 12), p.x, y0 + 0.3, p.z);
    for (const s of [-1, 1]) {
      const ox = Math.cos(p.yaw) * 1.3 * s;
      const oz = -Math.sin(p.yaw) * 1.3 * s;
      mast.add(new THREE.BoxGeometry(1.5, 0.1, 0.12), p.x + ox * 0.55, y0 + 10.9, p.z + oz * 0.55, 0, p.yaw);
      mast.add(new THREE.BoxGeometry(0.95, 0.12, 0.36), p.x + ox, y0 + 10.95, p.z + oz, 0, p.yaw);
      lamp.add(new THREE.BoxGeometry(0.8, 0.04, 0.28), p.x + ox, y0 + 10.87, p.z + oz, 0, p.yaw);
    }
    b.collider(p.x - 0.3, p.x + 0.3, p.z - 0.3, p.z + 0.3, y0, y0 + 11, true);
  }
  // long low planters of concrete with desert grass, between the doors
  for (const t of [0.06, 0.3, 0.52, 0.76, 0.92, 1.12, 1.42, 1.5, 1.74, 1.9]) {
    const p = at(t * Math.PI, 82.6);
    tub.add(new THREE.BoxGeometry(6.4, 0.5, 1.7), p.x, y0 + 0.25, p.z, 0, p.yaw);
    for (let k = 0; k < 22; k++) {
      const u = -2.9 + (k / 21) * 5.8;
      const v = (b.rand() - 0.5) * 1.1;
      const h = 0.5 + b.rand() * 0.7;
      for (let q = 0; q < 3; q++) {
        const turn = b.rand() * Math.PI;
        const lean = (b.rand() - 0.5) * 0.7;
        green.add(new THREE.ConeGeometry(0.07, h, 3, 1, true), p.x + Math.cos(p.yaw) * u + Math.sin(p.yaw) * v, y0 + 0.5 + h / 2, p.z - Math.sin(p.yaw) * u + Math.cos(p.yaw) * v, lean, turn, lean * 0.6);
      }
    }
    // the box is square to the world, so a turned planter gets a row of small ones
    for (let k = 0; k <= 4; k++) {
      const u = -2.4 + k * 1.2;
      const x = p.x + Math.cos(p.yaw) * u;
      const z = p.z - Math.sin(p.yaw) * u;
      b.collider(x - 0.8, x + 0.8, z - 0.8, z + 0.8, y0, y0 + 0.5);
    }
  }
  yield 'plaza';

  // ---- the name stones
  const stone = new Pile();
  for (const [i, t] of TOTEMS.entries()) {
    const p = at(t.a, t.r);
    const s = new THREE.Shape();
    const w = 1.35;
    const r = 0.5;
    s.moveTo(-w + r, 0);
    s.lineTo(w - r, 0);
    s.quadraticCurveTo(w, 0, w, r);
    s.lineTo(w, 4.4 - r);
    s.quadraticCurveTo(w, 4.4, w - r, 4.4);
    s.lineTo(-w + r, 4.4);
    s.quadraticCurveTo(-w, 4.4, -w, 4.4 - r);
    s.lineTo(-w, r);
    s.quadraticCurveTo(-w, 0, -w + r, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: false, curveSegments: 6 });
    g.translate(0, 0, -0.21);
    stone.add(g, p.x, y0 - 0.006, p.z, 0, p.yaw);
    for (const back of [0, 1]) {
      const yaw = p.yaw + back * Math.PI;
      board(
        b,
        2.3,
        3.7,
        p.x + Math.sin(yaw) * 0.222,
        y0 + 2.25,
        p.z + Math.cos(yaw) * 0.222,
        yaw,
        110,
        (c, W, H) => {
          c.fillStyle = '#08090b';
          c.fillRect(0, 0, W, H);
          c.fillStyle = '#ffffff';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = '700 58px Arial, sans-serif';
          c.fillText('SPHERE', W / 2, H * 0.14);
          c.fillStyle = '#3fb8ff';
          rounded(c, W * 0.1, H * 0.24, W * 0.8, 5, 2);
          c.fillStyle = '#ffffff';
          c.font = '600 30px Arial, sans-serif';
          // read from behind, the arrows point the other way
          const flip: Record<string, string> = { '←': '→', '→': '←', '↑': '↓', '↓': '↑' };
          t.lines.forEach((l, k) => c.fillText(back ? l.replace(/[←→↑↓]/g, (x) => flip[x]) : l, W / 2, H * (0.36 + k * 0.13), W * 0.86));
        },
        0.95,
      ).name = `sphere-totem-${i}`;
    }
    b.collider(p.x - 1, p.x + 1, p.z - 1, p.z + 1, y0, y0 + 4.4, true);
  }

  // ---- the lots: painted stalls, and cones where a lane is held shut
  const paint = new Pile();
  const cone = new Pile();
  const band = new Pile();
  for (const [ax, az, bx, bz] of ROWS) {
    const len = Math.hypot(bx - ax, bz - az);
    const yaw = Math.atan2(-(bz - az), bx - ax);
    const n = Math.round(len / 2.75);
    paint.add(new THREE.BoxGeometry(len, 0.012, 0.11), (ax + bx) / 2, y0 + 0.006, (az + bz) / 2, 0, yaw);
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n;
      const z = az + ((bz - az) * k) / n;
      if (blocked(x, z, 5)) continue;
      paint.add(new THREE.BoxGeometry(0.11, 0.012, 10.4), x, y0 + 0.006, z, 0, yaw);
    }
  }
  const cones: Array<[number, number]> = [];
  for (let i = 0; i < 11; i++) cones.push([1018 + i * 2.4, -606 + i * 1.1]);
  for (let i = 0; i < 9; i++) cones.push([895 + i * 2.2, -603 - i * 0.6]);
  for (const [x, z] of cones) {
    if (blocked(x, z, 0.4)) continue;
    cone.add(new THREE.ConeGeometry(0.17, 0.72, 12, 1, true), x, y0 + 0.35, z);
    cone.add(new THREE.BoxGeometry(0.44, 0.05, 0.44), x, y0 + 0.015, z);
    band.add(new THREE.CylinderGeometry(0.088, 0.118, 0.13, 12, 1, true), x, y0 + 0.39, z);
  }

  bars.mesh(b, glowing(b, 0x6f8894, 0x49b4ff, 2.4, 0.05));
  post.mesh(b, solid(b, 0x2a2c30, 0.5, 0.5));
  cap.mesh(b, glowing(b, 0xc8d4dc, 0x9fd8ff, 1.8));
  mast.mesh(b, solid(b, 0xe9eaec, 0.5, 0.2), true);
  lamp.mesh(b, glowing(b, 0xf4f1e6, 0xfff0d2, 3));
  tub.mesh(b, solid(b, 0xc9c6bf, 0.9), true);
  green.mesh(b, solid(b, 0x8c9a5c, 0.95));
  stone.mesh(b, solid(b, 0x0b0c0f, 0.35, 0.3), true);
  paint.mesh(b, solid(b, 0xe4e2da, 0.9));
  cone.mesh(b, solid(b, 0xe8541c, 0.7));
  band.mesh(b, solid(b, 0xf2f2f2, 0.5));
  yield 'lots';
}
