// The decks of the Strip's real pools: loungers in a row with their feet to the water, parasols between them, guests on some, and at the big ones a hut that
// sells drinks. A district for each pool, loaded only near it. The water itself is the map's (the ground districts draw it, realMap/water.ts keeps Lou out).
//
// Where everything stands is worked out from the map by scripts/pool-decks.mjs into data/street/pools.json: only decks Lou can walk to from the Boulevard.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildPeople, Kit, vcMat } from '../world/interiorKit';
import { parasol } from '../world/walkinKit';
import { sitters } from './sitters.ts';
import POOLS from '../../data/street/pools.json';

/** x, z, and the way it looks (0 = south). */
type At = readonly [number, number, number];
interface Pool {
  id: string;
  /** What the map calls it; empty when it has no name there. */
  name: string;
  beds: At[];
  bar?: At;
  /** x, z of the palms round its deck (poolPalms.district.ts). */
  palms?: (readonly [number, number])[];
}

/** Whose pool it is, where the map gives the water no name: the resort whose pools lie nearest. */
const RESORTS: readonly (readonly [name: string, x: number, z: number])[] = [
  ['MGM Grand', 566, 1134], ['The Signature', 632, 1040], ['Elara', 312, 723], ['Luxor', -448, 2116], ['Excalibur', -399, 1721], ['New York-New York', -272, 1455], ['Sahara', 1441, -3009], ['Hard Rock', -401, -612], ['ARIA', -555, 902],
];
const nameOf = (p: Pool): string => {
  if (p.name) return p.name;
  const [x, z] = p.bar ?? p.beds[0];
  const [near, d] = RESORTS.map(([n, rx, rz]) => [n, Math.hypot(rx - x, rz - z)] as const).sort((a, b) => a[1] - b[1])[0];
  return d < 90 ? `${near} Pool` : '';
};

const NEAR = { loadM: 80, keepM: 115 };
/** The canvas of one pool: every resort has its own colour. */
const CANVAS = [0x2a66cc, 0xd8483a, 0xe8b23a, 0x2f8f7f, 0xe07a3a, 0x7a4fa0] as const;
const WHITE = 0xf4f1ea;
const TEAK = 0x7a5232;

function lounger(k: Kit, cloth: number): void {
  const m = vcMat(0.7);
  k.box(m, WHITE, 0, 0.33, 0, 0.72, 0.09, 1.9);
  k.box(m, cloth, 0, 0.395, 0.2, 0.66, 0.05, 1.45);
  // the back stands up at the end away from the water
  k.box(m, cloth, 0, 0.6, -0.78, 0.66, 0.07, 0.72, 0, 0.8);
  for (const x of [-0.3, 0.3]) for (const z of [-0.8, 0.8]) k.box(m, 0xc8ccd0, x, 0.145, z, 0.05, 0.29, 0.05);
}

function hut(b: DistrictBuilder, k: Kit, label: string, [wx, wz, yaw]: At, cloth: number): void {
  const [x, z] = [wx - b.frame.x, wz - b.frame.z];
  const wood = vcMat(0.7);
  k.at(x, 0, z, yaw, () => {
    // the counter goes all round, he orders on the side of the water
    for (const [cx, cz, w, d] of [[0, 1, 4, 0.5], [0, -1, 4, 0.5], [-1.75, 0, 0.5, 1.5], [1.75, 0, 0.5, 1.5]] as const) {
      k.box(wood, TEAK, cx, 0.52, cz, w, 1.04, d);
      k.box(wood, 0xd8c29a, cx, 1.08, cz, w + 0.16, 0.08, d + 0.16);
    }
    for (const px of [-1.85, 1.85]) for (const pz of [-1.1, 1.1]) k.cyl(wood, 0x5a3a22, px, 1.4, pz, 0.07, 0.08, 2.8, 6);
    k.add(new THREE.ConeGeometry(3.5, 1.5, 4), wood, 0xc8a46a, 0, 3.5, 0, Math.PI / 4);
    k.box(wood, cloth, 0, 2.68, 1.22, 4, 0.3, 0.05);
    // bottles on the back counter
    for (let i = 0; i < 9; i++) k.cyl(vcMat(0.7), [0x2f6b3a, 0xc98a2e, 0xe8e2d4, 0x8a2a2a][i % 4], -1.4 + i * 0.35, 1.26, -1, 0.045, 0.05, 0.28, 6);
  });
  const turned = Math.abs(Math.sin(yaw)) > 0.5;
  const [hw, hd] = turned ? [1.3, 2.1] : [2.1, 1.3];
  b.collider(x - hw, x + hw, z - hd, z + hd, 0, 1.12, false);
  b.shopSpots.push({ kind: 'bar', position: new THREE.Vector3(wx + Math.sin(yaw) * 2.1, 0, wz + Math.cos(yaw) * 2.1), radius: 2.3, label, hint: 'drinks by the water' });
  const staff = new THREE.Group();
  buildPeople(staff, 'stand', [{ x, z, rot: yaw, shirt: WHITE }]);
  b.add(staff);
}

function* build(b: DistrictBuilder, p: Pool): Generator<string> {
  const n = Number(p.id.slice(12));
  const cloth = CANVAS[n % CANVAS.length];
  const k = new Kit();
  p.beds.forEach(([wx, wz, yaw], i) => {
    const [x, z] = [wx - b.frame.x, wz - b.frame.z];
    k.at(x, 0, z, yaw, () => {
      lounger(k, i % 2 ? cloth : WHITE);
      if (i % 3 === 0) parasol(k, 1.05, 2.45, -0.6, 1.25, i % 2 ? WHITE : cloth);
      if (i % 3 === 0) k.cyl(vcMat(0.7), 0x8a9096, 1.05, 0.65, -0.6, 0.03, 0.05, 1.3, 6);
      else if (i % 3 === 1) k.cyl(vcMat(0.7), WHITE, 0.62, 0.22, -0.5, 0.2, 0.16, 0.44, 8);
    });
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 0.42, false);
    b.seat({ kind: 'lounger', x, y: 0, z, h: 0.42, yaw });
  });
  const name = nameOf(p);
  if (p.bar) hut(b, k, name ? `${name} Bar` : 'Pool Bar', p.bar, cloth);
  const group = new THREE.Group();
  k.flush(group);
  b.add(group);
  yield 'deck';
  // most loungers are Lou's to take
  sitters(b, (s) => s.kind === 'lounger', (i) => (i + n) % 4 === 1);
  // guests with something in their hand, standing behind the row
  p.beds.forEach(([x, z, yaw], i) => {
    if (i % 6 !== 2) return;
    const [px, pz] = [x - Math.sin(yaw) * 1.6, z - Math.cos(yaw) * 1.6];
    b.crowd.tourists.push({ pts: [[px, pz], [px + Math.cos(yaw) * 0.3, pz - Math.sin(yaw) * 0.3]], prop: i % 4 ? 'yard-drink' : 'cig', y: 0 });
  });
  const [bx, bz, by] = p.beds[n % p.beds.length];
  b.pickup(bx - b.frame.x + Math.cos(by) * 0.6, 0.45, bz - b.frame.z - Math.sin(by) * 0.6, 2, 'Poolside Pack', false);
  if (name) {
    const xs = p.beds.map((q) => q[0] - b.frame.x);
    const zs = p.beds.map((q) => q[1] - b.frame.z);
    b.zone(name, Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...zs) - 1, Math.max(...zs) + 1);
  }
  yield 'guests';
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const estimate = { vertices: 30000, geometryMB: 2, canvasMB: 1 };
  const ids: string[] = [];
  for (const p of POOLS as unknown as Pool[]) {
    ids.push(p.id);
    if (registry.has(p.id)) continue;
    const at = [...p.beds, ...(p.bar ? [p.bar] : [])];
    const bounds = { minX: Math.min(...at.map((q) => q[0])) - 2, maxX: Math.max(...at.map((q) => q[0])) + 2, minZ: Math.min(...at.map((q) => q[1])) - 2, maxZ: Math.max(...at.map((q) => q[1])) + 2 };
    registry.add({ id: p.id, bounds, origin: { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 }, near: NEAR, estimate, build: (b) => build(b, p) });
  }
  return ids;
}
