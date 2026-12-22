// The door the place text leads to (doors.ts), shown where it is on the true-size map: within 60 yards a gold arrow hangs over it, seen through walls too, so
// that he can tell which side of the building it is on, and a soft ring lies on the ground in front of it. Gone when he is at the door or inside the place.
import * as THREE from 'three';
import { INSIDES } from '../gameplay/insides.ts';
import type { Door } from './doors.ts';

/** Metres: where it starts to show, where it is all there, and how near he is when it goes. */
const FAR = 55;
const FULL = 46;
const NEAR = 5;

/** How strongly the door's light shows for Lou at (x, z), 0 to 1. */
export function doorGlow(d: Door | null, x: number, z: number): number {
  if (!d) return 0;
  const inside = INSIDES.find((i) => i.id === d.inside);
  if (inside?.rooms.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1)) return 0;
  const far = Math.hypot(d.x - x, d.z - z);
  return Math.max(0, Math.min(1, (FAR - far) / (FAR - FULL), (far - NEAR) / 3));
}

export class DoorLight {
  private readonly root = new THREE.Group();
  private readonly arrow: THREE.Mesh;
  private readonly arrowMat = new THREE.MeshBasicMaterial({ color: 0xffc845, transparent: true, depthTest: false, depthWrite: false, fog: false });
  private readonly ringMat = new THREE.MeshBasicMaterial({ color: 0xffc845, transparent: true, depthWrite: false, side: THREE.DoubleSide });

  constructor(scene: THREE.Scene) {
    // an arrow head pointing down, four-sided so that it turns visibly
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.75, 4).rotateX(Math.PI), this.arrowMat);
    this.arrow.renderOrder = 900;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.4, 40).rotateX(-Math.PI / 2), this.ringMat);
    ring.position.y = 0.09;
    this.root.add(this.arrow, ring);
    this.root.visible = false;
    this.root.userData.dynamic = true;
    scene.add(this.root);
  }

  update(d: Door | null, x: number, z: number, t: number): void {
    const glow = doorGlow(d, x, z);
    this.root.visible = glow > 0.01;
    if (!d || !this.root.visible) return;
    this.root.position.set(d.x, d.y ?? 0, d.z);
    // from far away it is drawn bigger, or it would be a speck
    this.arrow.scale.setScalar(Math.max(1, Math.hypot(d.x - x, d.z - z) / 16));
    this.arrow.position.y = 3.6 + Math.sin(t * 2.4) * 0.16;
    this.arrow.rotation.y = t * 1.1;
    this.arrowMat.opacity = glow * 0.85;
    this.ringMat.opacity = glow * 0.45;
  }
}
