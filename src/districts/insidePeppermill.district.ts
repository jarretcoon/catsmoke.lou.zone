// The Peppermill's room, built for the true-size building: booths of purple velvet under blossom trees of neon, mirrors and pink and blue tubes, and at the
// back the Fireside Lounge, where the fire burns out of the water and a couch runs round it. Where it stands: src/gameplay/insides.ts.
import * as THREE from 'three';
import { PEPPERMILL } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { barCounter, basic, mat } from '../world/props';
import '../world/realShopCatalogs';
import { addStool, arcSlots } from '../world/seats';
import { Merger } from '../world/southKit';

const [X0, X1, Z0, Z1, H] = [845.6, 881.4, -2092.2, -2069.2, 3.05];
const CX = (X0 + X1) / 2;
const CZ = (Z0 + Z1) / 2;
/** The wall between the dining room and the lounge. */
const SPLIT = 866.6;

function shell(b: WorldBuilder): void {
  const m = new Merger();
  const wall = mat(0x3a1a52, 0.7);
  const mirror = mat(0x9a86c8, 0.08, 0.9);
  const w = X1 - X0;
  const d = Z1 - Z0;
  const box = (mt: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, solid = true) => {
    m.box(mt, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
    if (solid) b.collider(x0, x1, z0, z1, y0, y1, true);
  };
  // carpet: rings and leaves on deep purple
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#2a1040';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4; i++) {
    g.strokeStyle = ['#d83ab0', '#3a6ae0', '#8a3ad8', '#2aa8b8'][i];
    g.lineWidth = 5;
    g.beginPath();
    g.arc(32 + (i % 2) * 64, 32 + (i >> 1) * 64, 21, 0, Math.PI * 2);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w / 2.6, d / 2.6);
  b.floor(CX, CZ, w, d, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), 0.03);
  b.floor(X0 - 0.7, -2081.1, 1.8, 3.4, mat(0x2a2030, 0.8), 0.03); // the doorway
  // walls inside the glass on three sides only as low sills, so the street shows; full on the kitchen's side
  const [d0, d1] = [-2082.7, -2079.5];
  box(wall, X0, X0 + 0.25, 0, 0.8, Z0, d0);
  box(wall, X0, X0 + 0.25, 0, 0.8, d1, Z1);
  box(wall, X0, X1, 0, 0.8, Z1 - 0.25, Z1);
  box(wall, X0, X1, 0, 0.8, Z0, Z0 + 0.25);
  for (const z of [d0 - 0.15, d1 + 0.15]) box(mat(0x24409c, 0.5), X0 - 0.95, X0 + 0.25, 0, H, z - 0.12, z + 0.12);
  box(wall, X1 - 0.3, X1, 0, H, Z0, Z1);
  // the ceiling: violet, with the tubes' light in it (dull, or each lamp under it burns a white patch)
  m.box(mat(0x6a4a90, 0.95, 0, { emissive: 0x5a2f8c, emissiveIntensity: 0.55 }), CX, H + 0.06, CZ, w, 0.12, d);
  // the tubes light the room pink and blue, the fire the lounge
  b.light(0xffa8e4, 15, 19, X0 + 6, H - 0.6, CZ - 4, 0.9);
  b.light(0xc8a8ff, 15, 19, SPLIT - 6, H - 0.6, CZ + 4, 0.9);
  b.light(0xffb070, 13, 18, 873, H - 0.7, CZ, 0.9);
  // the lounge: a wall with a wide way through, mirrors on it
  for (const [z0, z1] of [[Z0, CZ - 2.4], [CZ + 2.4, Z1]]) {
    box(wall, SPLIT - 0.2, SPLIT + 0.2, 0, H, z0, z1);
    for (const s of [-0.22, 0.22]) m.box(mirror, SPLIT + s, 1.7, (z0 + z1) / 2, 0.03, 1.9, z1 - z0 - 1);
  }
  m.box(wall, SPLIT, H - 0.25, CZ, 0.4, 0.5, 4.8);
  // tubes of pink, violet and blue round the ceiling
  for (const [i, color] of [0xff4fd8, 0xa24dff, 0x3a8bff].entries()) {
    const q = 0.45 + i * 0.4;
    const y = H - 0.08 - i * 0.07;
    for (const z of [Z0 + q, Z1 - q]) m.box(basic(color), CX, y, z, w - q * 2, 0.07, 0.07);
    for (const x of [X0 + q, X1 - q, SPLIT - q, SPLIT + q]) m.box(basic(color), x, y, CZ, 0.07, 0.07, d - q * 2);
  }
  m.flush(b);
}

function dining(b: WorldBuilder): void {
  const m = new Merger();
  const velvet = mat(0x7a1e8a, 0.8);
  const teal = mat(0x1a7a8a, 0.8);
  const top = mat(0x1a1a22, 0.2, 0.4);
  const steel = mat(0xb8bcc6, 0.3, 0.8);
  // booths along both windows: a couch each side of a table, seats that can be sat in
  const booth = (x: number, z: number, out: number, k: number) => {
    const cloth = k % 2 ? teal : velvet;
    for (const s of [-1, 1]) {
      m.box(cloth, x + s * 1.25, 0.24, z, 0.75, 0.48, 1.9);
      m.box(cloth, x + s * 1.62, 0.65, z, 0.22, 1.3, 1.9);
      b.collider(x + s * 1.72 - 0.12, x + s * 1.72 + 0.12, z - 0.95, z + 0.95, 0, 1.3, true);
      b.seat({ kind: 'bench', x: x + s * 1.22, y: 0, z: z - out * 0.45, h: 0.48, yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2, furniture: true });
    }
    m.box(top, x, 0.75, z, 1.25, 0.07, 1.7);
    m.box(steel, x, 0.37, z, 0.12, 0.74, 0.12);
    b.collider(x - 0.6, x + 0.6, z - 0.85, z + 0.85, 0, 0.78, true);
    // two plates, a glass with a straw
    for (const s of [-1, 1]) m.at(mat(0xf4f0e6, 0.4), new THREE.CylinderGeometry(0.16, 0.14, 0.03, 14), x + s * 0.35, 0.8, z + s * 0.2);
    m.at(basic([0xff7ab8, 0x5ad8ff, 0xffc04a][k % 3]), new THREE.CylinderGeometry(0.06, 0.045, 0.2, 10), x + 0.1, 0.88, z - 0.4);
  };
  for (let i = 0; i < 4; i++) {
    booth(X0 + 4.2 + i * 4.3, Z1 - 1.5, 1, i);
    booth(X0 + 4.2 + i * 4.3, Z0 + 1.5, -1, i + 1);
  }
  // round booths' backs down the middle, a blossom tree in each
  const petals = [basic(0xff9ade), basic(0xffd6f0), basic(0xff6ac8)];
  for (const [i, x] of [851.5, 857.6, 862.6].entries()) {
    const z = CZ + (i % 2 ? 3.6 : -3.6);
    m.at(velvet, new THREE.CylinderGeometry(1.15, 1.25, 0.6, 20), x, 0.3, z);
    m.at(mat(0x3f5a2a, 0.9), new THREE.CylinderGeometry(1, 1, 0.12, 20), x, 0.63, z);
    m.at(mat(0x4a3020, 0.9), new THREE.CylinderGeometry(0.09, 0.15, 1.9, 7), x, 1.5, z);
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4;
      const r = 0.35 + ((k * 7) % 10) * 0.09;
      m.at(petals[k % 3], new THREE.SphereGeometry(0.2 + (k % 3) * 0.06, 7, 5), x + Math.cos(a) * r, 2.25 + ((k * 3) % 7) * 0.09, z + Math.sin(a) * r);
    }
    b.collider(x - 1.05, x + 1.05, z - 1.05, z + 1.05, 0, 0.7, true);
  }
  // the desk where a cat is asked how many
  m.box(mat(0x4a2a1a, 0.5), X0 + 4.3, 0.55, CZ, 0.7, 1.1, 1.8);
  m.box(top, X0 + 4.3, 1.13, CZ, 0.85, 0.06, 2);
  b.collider(X0 + 3.95, X0 + 4.65, CZ - 0.9, CZ + 0.9, 0, 1.15, true);
  b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(X0 + 3, 0, CZ), radius: 2, label: 'Peppermill', hint: 'pancakes the size of Lou, at any hour', catalog: 'street-peppermill' });
  m.flush(b);
}

function fireside(b: WorldBuilder): void {
  const m = new Merger();
  const [fx, fz] = [872.6, CZ + 3.6];
  m.at(mat(0x2a2a30, 0.4, 0.3), new THREE.CylinderGeometry(1.9, 1.9, 0.42, 32), fx, 0.21, fz);
  m.at(mat(0x3a3a40, 0.5, 0.3), new THREE.CylinderGeometry(0.6, 0.7, 0.5, 16), fx, 0.48, fz);
  const couch = new THREE.TorusGeometry(3.1, 0.42, 8, 40, Math.PI * 1.7);
  couch.rotateX(Math.PI / 2);
  couch.rotateY(-0.85 * Math.PI);
  m.at(mat(0x5a1a72, 0.8), couch, fx, 0.42, fz);
  // the couch's gap is to the west, where he comes in
  for (const s of arcSlots(fx, fz, 3.1, -0.85 * Math.PI, 0.85 * Math.PI, 1.9)) b.seat({ kind: 'bench', x: s.x, y: 0, z: s.z, h: 0.84, yaw: s.yaw, furniture: true, exitBack: true });
  b.collider(fx - 1.9, fx + 1.9, fz - 1.9, fz + 1.9, 0, 0.42);
  const pool = new THREE.MeshBasicMaterial({ color: 0x0d2a55 });
  b.add(new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.02, 32).translate(fx, 0.44, fz), pool));
  const flames: THREE.Mesh[] = [];
  const hot = [0xff7a1a, 0xffd04a].map((color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false }));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1, 6), hot[i % 2]);
    f.position.set(fx + Math.cos(a) * 0.34, 1, fz + Math.sin(a) * 0.34);
    b.scene.add(f);
    flames.push(f);
  }
  b.every((_dt, t) => {
    flames.forEach((f, i) => {
      const s = 0.65 + 0.4 * Math.abs(Math.sin(t * 9 + i * 1.7));
      f.scale.set(1, s, 1);
      f.position.y = 0.62 + 0.5 * s;
    });
    pool.color.setRGB(0.05 + 0.08 * Math.abs(Math.sin(t * 5)), 0.12, 0.33);
  });
  // the bar at the back, bottles behind it
  const [bx, bz] = [874, Z0 + 1.7];
  b.add(barCounter(9, 0x1a1a22, 0x3a1640), bx, 0, bz);
  b.collider(bx - 4.5, bx + 4.5, bz - 0.45, bz + 0.45, 0, 1.15, true);
  for (let i = 0; i < 8; i++) addStool({ x: bx - 3.9 + i * 1.1, y: 0, z: bz + 0.85, h: 0.82, yaw: Math.PI }); // the stools barCounter draws
  m.box(basic(0x7a3aff), bx, 1.75, Z0 + 0.32, 9, 1.5, 0.05);
  for (let i = 0; i < 34; i++) m.at(mat([0x2f7a5a, 0xc8762a, 0xb8c8d8, 0x7a2430][i % 4], 0.2, 0.1), new THREE.CylinderGeometry(0.045, 0.05, 0.32, 7), bx - 4.2 + (i % 17) * 0.52, i < 17 ? 1.4 : 1.95, Z0 + 0.5);
  for (const y of [1.22, 1.77]) m.box(mat(0x1a1a22, 0.3, 0.4), bx, y, Z0 + 0.5, 9, 0.04, 0.34);
  b.shopSpots.push({ kind: 'bar', position: new THREE.Vector3(bx, 0, bz + 1.7), radius: 2.6, label: 'Peppermill Fireside Lounge', hint: 'the Scorpion, six straws', catalog: 'street-peppermill' });
  // small tables between
  for (const [x, z] of [[868.6, CZ - 5.4], [872.2, CZ - 4.4], [877.4, CZ - 5]]) {
    m.at(mat(0x1a1a22, 0.2, 0.4), new THREE.CylinderGeometry(0.45, 0.45, 0.05, 18), x, 0.6, z);
    m.box(mat(0xb8bcc6, 0.3, 0.8), x, 0.3, z, 0.08, 0.6, 0.08);
    m.at(basic(0xffa040), new THREE.SphereGeometry(0.07, 8, 6), x, 0.7, z);
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 0.62, true);
  }
  m.flush(b);
  b.pickup(fx - 4.6, 0.3, fz, 4, 'Fireside Lounge Couch-Cushion Pack', true);
  b.zone('Peppermill Fireside Lounge', SPLIT, X1, Z0, Z1);
  b.crowd.tourists.push({ pts: [[X0 + 7, CZ], [SPLIT + 2, CZ]], prop: 'yard-drink' });
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, PEPPERMILL, [shell, dining, fireside], { vertices: 30000, geometryMB: 1.5, canvasMB: 1 });
}
