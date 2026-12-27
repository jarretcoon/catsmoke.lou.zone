import * as THREE from 'three';
import type { WorldBuilder } from './builder';

interface Door {
  readonly x: number;
  readonly z: number;
  readonly out: readonly [number, number];
}
interface Room {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly h: number;
}

/** The z of a door's line at x, for doors that stand askew and look more south or north than anywhere else. */
export const doorLine = (d: Door, x: number): number => d.z - ((x - d.x) * d.out[0]) / d.out[1];

/** The short way from doors that stand askew into rooms that do not (`z0`: the room's wall): two walls, a floor and a ceiling that all end at the slant. */
export function askewPassage(b: WorldBuilder, door: Door, room: Room, look: { wall: THREE.Material; floor: THREE.Material; ceiling: THREE.Material }): void {
  const { x0, x1, z0, h } = room;
  const south = door.out[1] > 0;
  for (const [x, s] of [[x0, -1], [x1, 1]] as const) b.box(x + s * 0.12, 0, (z0 + doorLine(door, x)) / 2, 0.24, h, Math.abs(doorLine(door, x) - z0), look.wall, true);
  const flat = (y: number, m: THREE.Material, up: boolean): void => {
    const g = new THREE.BufferGeometry();
    const p = [[x0, y, z0], [x1, y, z0], [x1, y, doorLine(door, x1)], [x0, y, doorLine(door, x0)]];
    const order = up === south ? [0, 3, 2, 0, 2, 1] : [0, 2, 3, 0, 1, 2];
    g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => p[i]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(order.flatMap((i) => [p[i][0] / 4, p[i][2] / 4]), 2));
    g.computeVertexNormals();
    b.add(new THREE.Mesh(g, m));
  };
  flat(0.026, look.floor, true);
  flat(h, look.ceiling, false);
}

/** The x of a door's line at z, for doors that stand askew and look more west than anywhere else. */
export const doorLineX = (d: Door, z: number): number => d.x - ((z - d.z) * d.out[1]) / d.out[0];

/** The same short way for doors that look west: from the slant to the room's `x1`, between `z0` and `z1`. */
export function askewPassageWest(b: WorldBuilder, door: Door, room: { x1: number; z0: number; z1: number; h: number }, look: { wall: THREE.Material; floor: THREE.Material; ceiling: THREE.Material }): void {
  const { x1, z0, z1, h } = room;
  for (const [z, s] of [[z0, -1], [z1, 1]] as const) b.box((x1 + doorLineX(door, z)) / 2, 0, z + s * 0.12, x1 - doorLineX(door, z), h, 0.24, look.wall, true);
  const flat = (y: number, m: THREE.Material, up: boolean): void => {
    const g = new THREE.BufferGeometry();
    const p = [[doorLineX(door, z0), y, z0], [x1, y, z0], [x1, y, z1], [doorLineX(door, z1), y, z1]];
    const order = up ? [0, 3, 2, 0, 2, 1] : [0, 2, 3, 0, 1, 2];
    g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => p[i]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(order.flatMap((i) => [p[i][0] / 4, p[i][2] / 4]), 2));
    g.computeVertexNormals();
    b.add(new THREE.Mesh(g, m));
  };
  flat(0.026, look.floor, true);
  flat(h, look.ceiling, false);
}
