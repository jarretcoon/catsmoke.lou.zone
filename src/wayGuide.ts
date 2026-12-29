// The way there, for whoever has to be somewhere: an arrow over Lou's car (or over Lou), a ring on the ground where he is wanted, and a panel at the top with three lines.
// The cab game (cabFares.ts) and the delivery job (deliveries.ts) each have one.
import * as THREE from 'three';

/** Lit by nothing and drawn bright they would glow white at night: these sit under the bloom. */
export const GUIDE = { go: 0x35b862, hail: 0xd9a520, soon: 0xd07a10, hurry: 0xd02c20 } as const;

export const awayText = (metres: number): string => (metres / 1609.344 > 0.19 ? `${(metres / 1609.344).toFixed(1)} mi` : `${Math.round((metres * 1.09361) / 10) * 10} yd`);

export class WayGuide {
  /** A plate leaned toward the camera behind him, so that ahead reads up and back reads down. The arrow turns on it. */
  private readonly plate = new THREE.Group();
  private readonly arrow: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly zone = new THREE.Group();
  private readonly hud: HTMLElement;
  private readonly parts: Record<'clock' | 'to' | 'pay', HTMLElement>;

  constructor(scene: THREE.Scene, look = '') {
    const s = new THREE.Shape();
    for (const [i, [x, y]] of ([[0, 1.15], [0.78, 0.2], [0.32, 0.2], [0.32, -0.85], [-0.32, -0.85], [-0.32, 0.2], [-0.78, 0.2]] as const).entries()) i ? s.lineTo(x, y) : s.moveTo(x, y);
    // drawn standing, laid down so that its tip looks along +z
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }).rotateX(Math.PI / 2);
    this.arrow = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: GUIDE.go }));
    const edge = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.11, bevelThickness: 0.02, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, -0.1, 0), new THREE.MeshBasicMaterial({ color: 0x15180f }));
    this.arrow.add(edge);
    this.arrow.scale.setScalar(0.6);
    this.plate.add(this.arrow);
    this.plate.visible = false;
    this.plate.rotation.order = 'YXZ';
    const green = new THREE.MeshBasicMaterial({ color: GUIDE.go });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.13, 6, 48).rotateX(Math.PI / 2), green);
    ring.position.y = 0.2;
    this.zone.add(ring);
    for (let i = 0; i < 8; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), green);
      post.position.set(Math.cos((i * Math.PI) / 4) * 6.5, 1.2, Math.sin((i * Math.PI) / 4) * 6.5);
      this.zone.add(post);
    }
    this.zone.visible = false;
    scene.add(this.plate, this.zone);
    this.hud = document.createElement('div');
    this.hud.className = `cab-hud ${look}`.trim();
    this.hud.hidden = true;
    this.hud.setAttribute('aria-hidden', 'true'); // the toasts say it all aloud; a clock read out every second would drown them
    const part = (tag: string, c: string) => this.hud.appendChild(Object.assign(document.createElement(tag), { className: c }));
    this.parts = { clock: part('b', 'cab-clock'), to: part('span', 'cab-to'), pay: part('span', 'cab-pay') };
    document.getElementById('game-root')!.append(this.hud);
  }

  /** The ring on the ground at (x, y, z), or none. */
  ring(at: { x: number; y?: number; z: number } | null): void {
    this.zone.visible = !!at;
    if (at) this.zone.position.set(at.x, at.y ?? 0, at.z);
  }

  /** The arrow `up` metres over `at`, on a plate turned to `heading`, at `to`; none when he is nearly there or looks out from under it. `size`: 1 over a car. */
  point(at: THREE.Vector3, up: number, heading: number, to: { x: number; z: number } | null, camera: THREE.Camera, color: number, size = 1): void {
    this.plate.visible = !!to && Math.hypot(to.x - at.x, to.z - at.z) > 12;
    if (!to) return;
    this.plate.position.set(at.x, at.y + up, at.z);
    this.plate.scale.setScalar(size);
    this.plate.rotation.set(-0.95, heading, 0);
    this.arrow.rotation.y = Math.atan2(to.x - at.x, to.z - at.z) - heading;
    // reversing or against a wall the camera comes over the roof: never look through the arrow
    if (this.plate.position.distanceTo(camera.position) < up + 0.85) this.plate.visible = false;
    this.arrow.material.color.setHex(color);
  }

  panel(show: boolean): void {
    this.hud.hidden = !show;
    if (!show) this.plate.visible = this.zone.visible = false;
  }
  say(clock: string, to: string, pay: string, late: boolean): void {
    for (const [k, text] of [['clock', clock], ['to', to], ['pay', pay]] as const) if (this.parts[k].textContent !== text) this.parts[k].textContent = text;
    this.hud.classList.toggle('is-late', late);
  }
}
