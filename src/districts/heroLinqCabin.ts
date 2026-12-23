// The inside of a High Roller cabin, built once and shown only round Lou while he rides: a dark floor with fine white joints, two glossy red
// seats wrapped round the feet of the white arch, a handrail, the frames of the doors at either end, and the ring of screens overhead.
import * as THREE from 'three';
import { Kit } from '../world/interiorKit.ts';
import { CABIN_FLOOR as FLOOR_Y } from './heroLinqFacts.ts';
import { washed, type LinqKit } from './heroLinqKit.ts';

/** The feet of the arch, where the seats are, along the way the wheel turns. */
const SEAT_Z = 2.2;
const ARCH_R = 2.95;
/** The arch stops at the floor. */
const FOOT = Math.asin(-FLOOR_Y / ARCH_R);
const SEAT: [number, number][] = [[0.8, 0.33], [0.95, 0.35], [0.99, 0.41], [0.94, 0.47], [0.62, 0.47], [0.53, 0.52], [0.5, 0.68], [0.52, 0.82], [0.47, 0.89], [0.36, 0.91], [0.29, 0.86]];
const BASE: [number, number][] = [[0.76, 0], [0.82, 0.34]];

/** The same surface, seen from the other side. */
function inward(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const i = g.getIndex()!;
  for (let k = 0; k < i.count; k += 3) {
    const a = i.getX(k);
    i.setX(k, i.getX(k + 1));
    i.setX(k + 1, a);
  }
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k));
  return g;
}

/** A bent bench: half a turn and a little more round the foot of the arch, longer than it is deep. */
function round(profile: [number, number][], side: 1 | -1): THREE.BufferGeometry {
  const MORE = 0.3;
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 16, (side > 0 ? Math.PI / 2 : -Math.PI / 2) - MORE, Math.PI + 2 * MORE);
  g.scale(1.42, 1, 1);
  g.computeVertexNormals();
  return g;
}

export function cabinRoom(q: LinqKit): THREE.Group {
  const { b } = q;
  const soft = washed(b, { roughness: 0.55 }, 0.6);
  const gloss = washed(b, { roughness: 0.18 }, 0.55);
  const k = new Kit();
  const WHITE = 0xe9ebee;
  const LINE = 0xb9bdc4;

  // ---- the floor
  k.cyl(soft, 0x2b2f37, 0, FLOOR_Y - 0.11, 0, 2.85, 2.5, 0.22, 28);
  const flat = (g: THREE.BufferGeometry, color: number, y: number) => k.add(g.rotateX(-Math.PI / 2), soft, color, 0, y, 0);
  flat(new THREE.RingGeometry(1.88, 1.91, 28), LINE, FLOOR_Y + 0.006);
  for (const z of [-0.62, 0.62]) k.box(soft, LINE, 0, FLOOR_Y + 0.002, z, 5.4, 0.008, 0.025);
  for (const s of [-1, 1]) k.box(soft, LINE, s * 1.2, FLOOR_Y + 0.002, 0, 0.025, 0.008, 1.24);

  // ---- the seats, red and glossy, on bases of pierced steel
  for (const s of [-1, 1] as const) {
    k.add(round(SEAT, s), gloss, 0xc01712, 0, FLOOR_Y, s * SEAT_Z);
    k.add(round(BASE, s), soft, 0xa9adb3, 0, FLOOR_Y, s * SEAT_Z);
  }

  // ---- the arch over the middle, broad and white, with a darker pierced lining
  const arc = Math.PI + 2 * FOOT;
  k.add(inward(new THREE.CylinderGeometry(ARCH_R, ARCH_R, 1, 40, 1, true, -FOOT, arc)).rotateZ(Math.PI / 2), soft, 0xb4b8bf);
  for (const s of [-1, 1]) k.add(new THREE.RingGeometry(ARCH_R, ARCH_R + 0.24, 40, 1, -FOOT, arc).rotateY((s * Math.PI) / 2), soft, WHITE, s * 0.5);

  // ---- the rail at the glass, and the frames of the doors
  k.add(new THREE.TorusGeometry(2.93, 0.035, 5, 40).rotateX(Math.PI / 2), soft, WHITE, 0, -0.68, 0);
  for (const s of [-1, 1]) {
    for (const [z, w] of [[-0.98, 0.09], [-0.05, 0.05], [0.05, 0.05], [0.98, 0.09]]) k.box(soft, WHITE, s * Math.sqrt(2.86 * 2.86 - z * z), 0.03, z, 0.07, 3.3, w);
  }

  // ---- overhead: the dark band with its eight screens, the round ceiling, the speaker in its middle
  k.add(inward(new THREE.CylinderGeometry(2.36, 2.5, 0.56, 32, 1, true)), soft, 0x2a1418, 0, 1.98, 0);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const at = (r: number, y: number): [number, number, number] => [Math.sin(a) * r, y, Math.cos(a) * r];
    k.quad(q.mat.glow, 0x0c1a3c, ...at(2.3, 1.97), 0.86, 0.42, a + Math.PI);
    k.add(new THREE.RingGeometry(0.1, 0.125, 16), q.mat.glow, 0x8fc4ff, ...at(2.29, 1.97), a + Math.PI);
    k.quad(q.mat.glow, 0x3f74d8, ...at(2.29, 1.81), 0.5, 0.025, a + Math.PI);
  }
  k.cyl(soft, 0xd9dde4, 0, 2.75, 0, 1.5, 2.3, 0.3, 28);
  k.add(new THREE.CircleGeometry(0.42, 20).rotateX(Math.PI / 2), soft, 0x868b93, 0, 2.59, 0);
  k.add(new THREE.RingGeometry(0.5, 0.56, 24).rotateX(Math.PI / 2), q.mat.glow, 0xbfd8ff, 0, 2.59, 0);

  const room = new THREE.Group();
  room.name = 'high-roller-room';
  room.userData.dynamic = true;
  room.visible = false;
  for (const m of k.flush(room)) m.userData.dynamic = true;
  b.root.add(room);
  return room;
}
