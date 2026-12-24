// The east end of the Promenade: the High Roller's brick front with its tall sign, the plain concrete hall behind it that the wheel's cabins pass, the
// shade roof beside them, and the ends of the two rows of shops, which face the zipline's landing. From photos of the walk's end by day and by night.
import * as THREE from 'three';
import type { Edge, Pt } from './mandalayHeroKit.ts';
import { edges } from './mandalayHeroKit.ts';
import { block, finish, pic, X, Z } from './heroLinqKit.ts';
import type { LinqKit } from './heroLinqKit.ts';
import type { Shop } from './heroLinqPlan.ts';

const BRICK = 0xc67c64;
const SAND = 0xc08f7a;
const INK = 0x1f2127;
const PANEL = 0xbfc2c6;
/** The brick building's parapet, and the concrete hall's top. */
export const BRICK_M = 9.6;
export const HALL_M = 20;

/** The walls of the south row that are the High Roller's building: heroLinqBlocks leaves them out. */
export const isRollerWall = (e: Edge): boolean => Math.min(e.p[0], e.q[0]) > X(351.9);

/** The ends of the rows, dressed like the fronts round the corner; no doors in them (heroLinqShops draws them with the rest). */
export const ENDS: readonly { shop: Shop; x: number; z: number; w: number; yaw: number }[] = [
  {
    shop: { id: 'yard-house-end', name: 'Yard House', side: 'N', x0: 0, x1: 16, z: 0, h: 11, look: 'stone', wall: 0x8c7a62, trim: 0x2c2622, win: 'tap', sign: 'yardhouse', signH: 1.7, awning: 0x1b1b1e, blind: true },
    x: 352.35, z: -323.6, w: 16.1, yaw: Math.PI / 2,
  },
];

function onWall(q: LinqKit, e: Edge, draw: (w: number) => void): void {
  q.k.at((e.p[0] + e.q[0]) / 2, 0, (e.p[1] + e.q[1]) / 2, Math.atan2(e.n[0], e.n[1]), () => draw(e.len));
}

function brickWall(q: LinqKit, w: number): void {
  const { mat } = q;
  block(q, mat.brick, BRICK, -w / 2 - 0.1, w / 2 + 0.1, 0, BRICK_M, -0.3, 0.12, 2.4);
  block(q, mat.stone, SAND, -w / 2 - 0.14, w / 2 + 0.14, 0, 0.9, -0.1, 0.2, 2);
  for (const [y, h, out] of [[4.7, 0.3, 0.2], [8.6, 0.28, 0.24], [9.1, 0.5, 0.36]]) block(q, mat.plain, SAND, -w / 2 - out, w / 2 + out, y, y + h, -0.1, out);
  const bays = Math.round(w / 5.4);
  if (bays < 2) return;
  for (let i = 0; i <= bays; i++) block(q, mat.brick, BRICK, -w / 2 + (w * i) / bays - 0.45, -w / 2 + (w * i) / bays + 0.45, 0.9, 8.6, 0, 0.3, 2.4);
}

/** The gable over the way in: an arch of glass, shut doors, and in front of it all the green sign with the ring of cabins. */
function gable(q: LinqKit): void {
  const { mat, art, k } = q;
  block(q, mat.brick, BRICK, -4.1, 4.1, 0, BRICK_M, -0.3, 0.45, 2.4);
  block(q, mat.stone, SAND, -4.2, 4.2, 0, 0.9, 0, 0.55, 2);
  for (const [s, y] of [[3.5, 10.4], [2.8, 11.2]]) {
    block(q, mat.brick, BRICK, -s, s, y - 0.8, y - 0.2, -0.3, 0.45, 2.4);
    block(q, mat.plain, SAND, -s - 0.15, s + 0.15, y - 0.2, y, -0.4, 0.62);
  }
  block(q, mat.plain, SAND, -4.3, 4.3, 9.3, 9.6, -0.3, 0.66);
  // the arch: dark glass, its bars, a ring of stone round it
  const arch = new THREE.Shape();
  arch.moveTo(-2.3, 0.05);
  arch.lineTo(2.3, 0.05);
  arch.lineTo(2.3, 4.9);
  arch.absarc(0, 4.9, 2.3, 0, Math.PI);
  arch.lineTo(-2.3, 0.05);
  k.add(new THREE.ShapeGeometry(arch, 12), mat.metal, 0x2a3440, 0, 0, 0.47);
  const ring = new THREE.Shape();
  ring.absarc(0, 0, 2.85, 0, Math.PI);
  ring.absarc(0, 0, 2.3, Math.PI, 0, true);
  k.add(new THREE.ExtrudeGeometry(ring, { depth: 0.22, bevelEnabled: false, curveSegments: 12 }), mat.plain, SAND, 0, 4.9, 0.42);
  for (const s of [-1, 1]) block(q, mat.plain, SAND, s * 2.575 - 0.275, s * 2.575 + 0.275, 0.05, 4.9, 0.4, 0.64);
  for (const x of [-2.25, -1.15, 1.15, 2.25]) block(q, mat.metal, 0xb9bdc3, x - 0.05, x + 0.05, 0.05, 6.2, 0.47, 0.56);
  // four glass leaves, shut, and over them the way to go
  block(q, mat.metal, 0xb9bdc3, -2.3, 2.3, 2.55, 3.15, 0.47, 0.75);
  block(q, mat.metal, 0xb9bdc3, -0.05, 0.05, 0.05, 2.55, 0.47, 0.58);
  for (const s of [-1, 1]) pic(q, mat.rooms, art.room.shop, s * 1.7, 1.35, 0.5, 1, 2.3);
  for (const s of [-1, 1]) pic(q, mat.rooms, art.room.shop, s * 0.6, 1.35, 0.5, 1, 2.3);
  pic(q, mat.signs, art.spot['roller-way'], 0, 2.85, 0.77, 3.4, 0.5);
  // the sign: a tall frame of green screens, the name across it, a board below and a point at the foot
  const [z, w] = [1.05, 3.3];
  for (const s of [-1, 1]) block(q, mat.metal, 0xc9ccd2, s * (w / 2) - 0.09, s * (w / 2) + 0.09, 3.5, 11.6, z - 0.3, z + 0.06);
  block(q, mat.metal, INK, -w / 2, w / 2, 3.5, 11.5, z - 0.25, z - 0.02);
  pic(q, mat.signs, art.spot['roller-screen'], 0, 7.55, z, w - 0.1, 7.9);
  block(q, mat.metal, 0xc9ccd2, -w / 2 - 0.09, w / 2 + 0.09, 11.5, 11.65, z - 0.3, z + 0.08);
  const foot = new THREE.Shape();
  foot.moveTo(-w / 2, 0);
  foot.lineTo(w / 2, 0);
  foot.lineTo(0, -0.55);
  k.add(new THREE.ExtrudeGeometry(foot, { depth: 0.3, bevelEnabled: false }), mat.metal, 0xb39a62, 0, 3.5, z - 0.26);
  block(q, mat.metal, 0xd9dbdf, -2.45, 2.45, 7.2, 8.3, z + 0.04, z + 0.24);
  pic(q, mat.cut, art.spot['roller-name'], 0, 7.75, z + 0.27, 4.9, 1.96);
  for (const s of [-1, 1]) for (const y of [4.6, 10.2]) k.box(mat.metal, INK, s * 1.2, y, 0.65, 0.12, 0.12, 0.6);
}

/** Blank concrete in big panels, with the joints between them and a cap along the top. */
function hallWall(q: LinqKit, w: number): void {
  const { mat } = q;
  block(q, mat.plain, PANEL, -w / 2, w / 2, 0, HALL_M, -0.2, 0);
  for (let y = 5; y < HALL_M - 1; y += 5) block(q, mat.plain, 0x8d9197, -w / 2, w / 2, y - 0.04, y + 0.04, 0, 0.015);
  const n = Math.max(1, Math.round(w / 4));
  for (let i = 1; i < n; i++) block(q, mat.plain, 0x9a9ea4, -w / 2 + (w * i) / n - 0.03, -w / 2 + (w * i) / n + 0.03, 0, HALL_M, 0, 0.012);
  block(q, mat.metal, 0x7c8188, -w / 2 - 0.12, w / 2 + 0.12, HALL_M - 0.2, HALL_M + 0.25, -0.4, 0.14);
  block(q, mat.plain, 0x5a5e66, -w / 2, w / 2, 0, 0.5, 0, 0.06);
}

/** `south` and `hall` are the mapped outlines in local numbers, `shade` the roof's. */
export function buildStation(q: LinqKit, south: readonly Pt[], hall: readonly Pt[], shade: readonly Pt[]): void {
  const { b, k, mat, art } = q;
  for (const e of edges(south)) if (isRollerWall(e)) onWall(q, e, (w) => brickWall(q, w));
  // the front faces the walk, where the shelter is mapped before it; the zipline's landing stands over that today
  k.at(X(357), 0, Z(-308.4), Math.PI, () => gable(q));
  b.collider(X(352.6), X(361.1), Z(-309.1), Z(-308.4), 0, BRICK_M, true);
  // on the part that comes forward, two blind arches over the Sky Shop, the wheel's souvenirs
  k.at(X(364.4), 0, Z(-314.95), Math.PI, () => {
    for (const s of [-1, 1]) {
      const pane = new THREE.Shape();
      pane.moveTo(-0.75, 0);
      pane.lineTo(0.75, 0);
      pane.lineTo(0.75, 2.1);
      pane.absarc(0, 2.1, 0.75, 0, Math.PI);
      k.add(new THREE.ShapeGeometry(pane, 8), mat.metal, 0x2a3440, s * 1.55, 5.3, 0.14);
      const rim = new THREE.Shape();
      rim.absarc(0, 0, 1.02, 0, Math.PI);
      rim.absarc(0, 0, 0.75, Math.PI, 0, true);
      k.add(new THREE.ExtrudeGeometry(rim, { depth: 0.12, bevelEnabled: false, curveSegments: 8 }), mat.plain, SAND, s * 1.55, 7.4, 0.12);
      block(q, mat.plain, SAND, s * 1.55 - 1.05, s * 1.55 + 1.05, 5.14, 5.32, 0.1, 0.32);
      for (const y of [6.2, 7.35]) block(q, mat.metal, INK, s * 1.55 - 0.74, s * 1.55 + 0.74, y - 0.03, y + 0.03, 0.14, 0.19);
      block(q, mat.metal, INK, s * 1.55 - 0.03, s * 1.55 + 0.03, 5.3, 8.1, 0.14, 0.19);
    }
    block(q, mat.metal, INK, -2.75, 2.75, 0, 2.95, 0.1, 0.3);
    for (const x of [-1.85, 1.85]) pic(q, mat.rooms, art.room.shop, x, 1.55, 0.32, 1.6, 2.5);
    for (const s of [-1, 1]) {
      pic(q, mat.rooms, art.room.shop, s * 0.5, 1.4, 0.34, 0.92, 2.6);
      block(q, mat.metal, 0xb9bdc3, s * 0.5 - 0.5, s * 0.5 - 0.46, 0.05, 2.75, 0.3, 0.4);
      block(q, mat.metal, 0xb9bdc3, s * 0.08 - 0.02, s * 0.08 + 0.02, 0.9, 1.5, 0.34, 0.42);
    }
    block(q, mat.metal, INK, -2.75, 2.75, 3.1, 4.3, 0.1, 0.42);
    pic(q, mat.signs, art.spot.skyshop, 0, 3.7, 0.44, 5.2, 1.05);
    k.box(mat.glow, 0x35e0ff, 0, 3.04, 0.5, 5.4, 0.05, 0.08);
  });
  b.shopSpots.push({ kind: 'store', position: b.toWorld(X(364.4), 0, Z(-316.5)), radius: 2.6, label: 'Sky Shop', catalog: 'sky-shop', hint: 'High Roller souvenirs' });
  // the painted wall beside it, and the wheel's own along the side the station sees
  k.at(X(352.36), 0, Z(-301.6), -Math.PI / 2, () => {
    block(q, mat.plain, 0xe9e4da, -5.2, 5.2, 1.1, 8.3, 0.1, 0.34);
    pic(q, mat.signs, art.spot['roller-mural'], 0, 4.7, 0.36, 10.2, 7);
  });
  k.at(X(367.8), 0, Z(-299), Math.PI / 2, () => {
    block(q, mat.metal, INK, -9.2, 9.2, 5.05, 8.55, 0.1, 0.42);
    pic(q, mat.signs, art.spot.rollermural, 0, 6.8, 0.44, 15, 3.28);
  });
  for (const e of edges(hall)) onWall(q, e, (w) => hallWall(q, w));
  // the stair up its west side, for those who look after the wheel: a gate shuts it
  for (let i = 0; i < 2; i++) {
    const z0 = Z(-268 - i * 9);
    k.box(mat.metal, 0x6d727a, X(375.9), 4.5 + i * 4.5, z0 - 4.5, 1.2, 0.14, 1.6);
    for (let s = 0; s < 14; s++) k.box(mat.metal, 0x7d828a, X(375.9), 0.2 + i * 4.5 + s * 0.32, z0 + 3.4 - s * 0.52, 1.1, 0.07, 0.34);
    const rail = new THREE.BoxGeometry(0.06, 0.06, 8.6);
    rail.rotateX(Math.atan2(4.5, 7.3));
    for (const y of [0.1, 1.05]) k.add(rail.clone(), mat.metal, 0x565b63, X(375.3), 2.3 + i * 4.5 + y, z0);
  }
  k.box(mat.metal, INK, X(375.9), 1.05, Z(-264.4), 1.2, 2.1, 0.08);
  b.collider(X(375.2), X(376.9), Z(-282), Z(-264.3), 0, 9.5, true);

  // the shade roof: white steel on eight posts, open slats, a line of light down each side
  const xs = shade.map((p) => p[0]);
  const zs = shade.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  for (const x of [x0 + 0.6, x1 - 0.6]) {
    for (let i = 0; i < 4; i++) {
      const z = z0 + 0.8 + ((z1 - z0 - 1.6) * i) / 3;
      k.box(mat.metal, 0xe4e6ea, x, 2.4, z, 0.26, 4.8, 0.26);
      k.box(mat.stone, 0x9a9da2, x, 0.2, z, 0.6, 0.4, 0.6);
      b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 4.8, true);
    }
    k.box(mat.metal, 0xe4e6ea, x, 4.85, (z0 + z1) / 2, 0.22, 0.36, z1 - z0);
    k.box(mat.glow, 0xffe6bc, x, 4.64, (z0 + z1) / 2, 0.08, 0.05, z1 - z0 - 1);
  }
  for (let z = z0 + 0.3; z <= z1; z += 0.9) k.box(mat.metal, 0xd6d9de, (x0 + x1) / 2, 5.1, z, x1 - x0, 0.2, 0.09);
  finish(q);
}
