import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { mat } from './props';
import { L2, Merger, palmInto, paving } from './southKit';
import { signBoard } from './westKit';

/**
 * The Strip gate of the Mandalay Bay plaza. The south-Strip souvenir row (streetShops.ts) used to run unbroken from
 * z 724 to z 782 and hid the plaza, the arena and the convention centre from the Boulevard. It is split in two now
 * and the 14 m gap (z 757…771) is the way in: two stone gate piers with gold caps and lanterns, a lintel with the
 * MANDALAY BAY PLAZA board hung under it (readable from the Strip and from inside), a terracotta paved walk that
 * runs through the gap and on into the plaza, planters and palms either side.
 */
export function buildMandalayGate(b: WorldBuilder): void {
  const Z0 = 757;
  const Z1 = 771;
  const ZC = (Z0 + Z1) / 2;
  const PX = -21.7;
  const mg = new Merger();
  const stone = mat(0xe3d6b8, 0.75);
  const gold = mat(0xd9a93a, 0.4, 0.5);
  const lantern = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffb54a, emissiveIntensity: 0.45, roughness: 0.4 });
  b.nightGlow(lantern, 0.45, 2.4);

  // the processional walk, from the Strip's own sidewalk into the plaza
  paving(b, -52, -19.7, ZC - 2.6, ZC + 2.6, '#c98a5a', '#a2693f', 2, L2);

  // gate piers at the two row ends
  for (const z of [Z0 + 0.9, Z1 - 0.9]) {
    mg.box(stone, PX, 3.4, z, 1.5, 6.8, 1.5, 0, true);
    mg.box(gold, PX, 6.95, z, 1.9, 0.3, 1.9);
    mg.box(gold, PX, 0.3, z, 1.9, 0.6, 1.9);
    mg.box(lantern, PX, 7.55, z, 0.7, 0.9, 0.7);
    mg.add(new THREE.ConeGeometry(0.55, 0.6, 4).rotateY(Math.PI / 4).translate(PX, 8.3, z), gold);
    b.collider(PX - 0.75, PX + 0.75, z - 0.75, z + 0.75, 0, 8.6, true);
  }
  // lintel across the top, and the board hung under it
  mg.box(stone, PX, 6.5, ZC, 1.1, 0.6, Z1 - Z0 - 1.6, 0);
  signBoard(b, 'MANDALAY BAY PLAZA', '#10141c', '#f4e9cf', 10.4, 1.15, PX, 5.55, ZC, Math.PI / 2, 'SHARK REEF • MICHELOB ULTRA ARENA • CONVENTION CENTER', 0.14);
  signBoard(b, 'MANDALAY BAY PLAZA', '#10141c', '#f4e9cf', 10.4, 1.15, PX, 5.55, ZC, -Math.PI / 2, 'LAS VEGAS BLVD • SOUTH STRIP', 0.14);

  // planters and palms either side of the walk, inside the gate
  for (const z of [ZC - 4.2, ZC + 4.2]) {
    mg.box(stone, -24.6, 0.3, z, 2.4, 0.6, 2.0, 0, true);
    b.collider(-25.8, -23.4, z - 1, z + 1, 0, 0.6, true);
    palmInto(mg, -24.6, z, 6.4 + (z > ZC ? 0.5 : 0), 300 + (z > ZC ? 1 : 0), 0.6);
  }
  mg.flush(b);
}
