import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { spawnVehicle } from './rig';
import { cached, done } from './trucks';
import type { Kit } from './truckKit';
import { V, palette, profile } from './truckKit';

/*
 * The machines on the construction sites: a crawler excavator and a crawler crane. Both are real vehicles (rig.ts spawnVehicle):
 * part of the baked site until Lou takes one, then a moving model with the 'tracked' drive spec (8 mph, turns on the spot
 * more than a wheeled thing does). Built like the trucks (truckKit.ts), facing +z, tracks on y = 0.
 */

const SIDES = [-1, 1] as const;
const UP = new THREE.Vector3(0, 1, 0);

/** A round bar from a to b. */
function rod(k: Kit, role: string, a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 6): void {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  k.raw(role, g);
}

/** One track unit (a rubber belt round a frame, with its rollers and sprockets), centred at x. */
function trackUnit(k: Kit, x: number, s: number, len: number, w: number, h: number): void {
  k.rbox('rubber', w, h, len, x, h / 2 + 0.02, 0, 0.12, 2);
  k.box('dark', w * 0.7, h * 0.55, len * 0.86, x, h * 0.55, 0);
  for (const z of [-0.36, -0.12, 0.12, 0.36]) k.cylX('dark', h * 0.2, 0.1, x + s * (w / 2 + 0.01), h * 0.36, z * len, 10);
  for (const z of [-0.43, 0.43]) k.cylX('steel', h * 0.36, 0.14, x + s * (w / 2 + 0.01), h * 0.5, z * len, 12);
  // grousers (cleats) round the belt
  for (let i = -5; i <= 5; i++) k.box('dark', w * 1.04, 0.03, 0.09, x, h + 0.03, (i / 5.2) * len * 0.42);
}

/** Origin at the middle of the tracks; the boom reaches to z +6.1, the counterweight to z -2.75; 3.1 m wide, 4.5 m high. */
export function buildExcavator(o: { body?: number } = {}): THREE.Group {
  const body = o.body ?? 0xe8b21e;
  const kit = cached(`excavator|${body}`, (k) => {
    for (const s of SIDES) trackUnit(k, s * 1.1, s, 3.9, 0.85, 0.95);
    k.rbox('dark', 1.5, 0.5, 2.9, 0, 0.75, 0, 0.04, 1); // the lower frame between the tracks
    k.cyl('dark', 1.0, 1.0, 0.16, 0, 1.08, 0, 18); // slew ring
    k.rbox('body', 2.6, 0.3, 3.4, 0, 1.3, -0.1, 0.05, 1); // the deck
    k.rbox('body', 2.5, 1.0, 1.7, 0, 2.0, -1.2, 0.1, 2); // engine cover
    for (let i = 0; i < 6; i++) for (const s of SIDES) k.box('dark', 0.03, 0.5, 0.05, s * 1.262, 2.0, -0.7 - i * 0.25); // louvres
    k.rbox('counter', 2.5, 1.0, 0.8, 0, 1.85, -2.35, 0.1, 2); // counterweight
    k.cyl('steel', 0.07, 0.07, 0.55, 0.9, 2.78, -1.6, 8); // exhaust
    k.box('lampA', 0.22, 0.14, 0.22, -0.9, 2.55, -2.35); // beacon
    // ---- the cab, on the left: an open frame with a roof and a windscreen, so Lou can be seen in it
    k.box('dark', 1.1, 0.06, 1.25, 0.7, 1.48, 0.42);
    for (const px of [0.18, 1.22]) for (const pz of [-0.2, 1.1]) k.box('dark', 0.07, 1.6, 0.07, px, 2.3, pz);
    k.rbox('body', 1.3, 0.09, 1.55, 0.7, 3.12, 0.45, 0.03, 1);
    k.frontQuad('glass', 1.1, 0.2, 1.2, 1.9, 3.05);
    k.rbox('rubber', 0.55, 0.15, 0.55, 0.7, 1.74, 0.38, 0.04, 1); // seat
    k.rbox('rubber', 0.55, 0.7, 0.12, 0.7, 2.15, 0.08, 0.04, 1);
    for (const x of [0.38, 1.02]) k.cyl('dark', 0.025, 0.025, 0.4, x, 1.95, 0.72, 6);
    k.box('lampW', 0.3, 0.12, 0.12, 0.7, 3.2, 1.2);
    // ---- boom, stick and bucket, in the travelling pose (boom up, stick curled in, bucket tucked)
    const bx = -0.4;
    const boom = profile(
      [
        [0.8, 1.35],
        [2.2, 2.55],
        [3.5, 3.45],
        [4.0, 3.7],
        [4.15, 4.15],
        [3.6, 4.45],
        [2.3, 3.75],
        [1.0, 2.45],
        [0.65, 1.8],
      ],
      0.55,
      0.05,
    );
    k.add('body', boom, bx, 0, 0);
    const stick = profile(
      [
        [3.8, 4.1],
        [4.6, 3.95],
        [5.5, 2.75],
        [5.45, 2.2],
        [5.0, 2.3],
        [4.45, 3.4],
        [3.8, 3.65],
      ],
      0.35,
      0.04,
    );
    k.add('body', stick, bx, 0, 0);
    const bucket = profile(
      [
        [5.0, 2.2],
        [5.6, 2.45],
        [6.1, 2.0],
        [6.0, 1.2],
        [5.4, 0.85],
        [5.0, 1.2],
        [4.9, 1.7],
      ],
      1.05,
      0.05,
    );
    k.add('counter', bucket, bx, 0, 0);
    for (let i = 0; i < 4; i++) k.box('steel', 0.11, 0.2, 0.2, bx - 0.4 + i * 0.27, 0.88, 5.62, -0.5); // teeth
    // hydraulic rams: boom (two), stick, bucket
    for (const s of [-0.28, 0.28]) {
      rod(k, 'steel', V(bx + s, 1.45, 0.5), V(bx + s, 3.2, 2.35), 0.09, 8);
      rod(k, 'chrome', V(bx + s, 2.4, 1.45), V(bx + s, 3.2, 2.35), 0.05, 6);
    }
    rod(k, 'steel', V(bx, 4.5, 3.4), V(bx, 4.2, 4.6), 0.08, 8);
    rod(k, 'chrome', V(bx, 4.35, 4.2), V(bx, 4.2, 4.6), 0.045, 6);
    rod(k, 'steel', V(bx + 0.05, 4.25, 4.3), V(bx + 0.05, 2.2, 5.1), 0.06, 6);
    k.cylX('dark', 0.13, 0.7, bx, 3.95, 4.0, 10); // knuckle pin
    k.cylX('dark', 0.1, 0.5, bx, 2.45, 5.5, 8);
  });
  return done(kit, palette({ body, counter: 0x3a3b40 }, 0.55, 0.15));
}

/** Origin at the middle of the tracks; the boom (30 m up, at 66 degrees) points to +z, the counterweight sits at z -3.7; 4.6 m wide. */
export function buildCrawlerCrane(o: { body?: number } = {}): THREE.Group {
  const body = o.body ?? 0xe86a1a;
  const kit = cached(`crawler|${body}`, (k) => {
    for (const s of SIDES) trackUnit(k, s * 1.7, s, 6.4, 1.2, 1.3);
    k.rbox('dark', 3.0, 0.8, 5.0, 0, 1.2, 0, 0.05, 1); // the carbody
    k.cyl('dark', 1.5, 1.5, 0.2, 0, 1.7, 0, 20);
    k.rbox('body', 3.6, 1.5, 4.8, 0, 2.3, -0.3, 0.1, 2); // the house
    k.rbox('counter', 3.4, 1.4, 1.2, 0, 2.2, -3.1, 0.1, 2); // counterweight
    k.box('lampA', 0.24, 0.16, 0.24, 1.2, 3.1, -3.2);
    // the operator's cab, on the left, open on the sides so Lou shows in it
    k.box('dark', 1.2, 0.06, 1.4, 1.0, 3.1, 1.2);
    for (const px of [0.42, 1.58]) for (const pz of [0.5, 1.9]) k.box('dark', 0.07, 1.6, 0.07, px, 3.9, pz);
    k.rbox('body', 1.4, 0.09, 1.7, 1.0, 4.74, 1.2, 0.03, 1);
    k.frontQuad('glass', 1.95, 0.42, 1.58, 3.2, 4.7);
    k.rbox('rubber', 0.55, 0.15, 0.55, 1.0, 3.4, 1.05, 0.04, 1); // seat
    k.rbox('rubber', 0.55, 0.7, 0.12, 1.0, 3.8, 0.75, 0.04, 1);
    k.box('lampW', 0.3, 0.12, 0.12, 1.0, 4.84, 2.0);
    // the A-frame and the boom, a lattice of chords and braces
    const a = V(0, 3.15, 1.9);
    const t = V(0, 30, 13.6);
    const dir = t.clone().sub(a).normalize();
    const side = V(1, 0, 0);
    const up = dir.clone().cross(side).normalize();
    const corner = (u: number, s: number, f: number) => a.clone().lerp(t, f).addScaledVector(side, s * (0.75 - 0.5 * f)).addScaledVector(up, u * (0.75 - 0.5 * f));
    for (const u of [-1, 1]) for (const s of [-1, 1]) rod(k, 'body', corner(u, s, 0), corner(u, s, 1), 0.1, 6);
    const N = 14;
    for (let i = 0; i < N; i++) {
      const f0 = i / N;
      const f1 = (i + 1) / N;
      const flip = i % 2 ? 1 : -1;
      for (const u of [-1, 1]) rod(k, 'body', corner(u, flip, f0), corner(u, -flip, f1), 0.04, 4);
      for (const s of [-1, 1]) rod(k, 'body', corner(flip, s, f0), corner(-flip, s, f1), 0.04, 4);
    }
    const mast = V(0, 8.2, -0.9);
    rod(k, 'steel', V(-0.9, 3.05, 0.3), mast, 0.12, 6);
    rod(k, 'steel', V(0.9, 3.05, 0.3), mast, 0.12, 6);
    rod(k, 'dark', mast, t, 0.035, 4); // the pendant to the boom tip
    // the hook block hangs from the boom tip
    rod(k, 'dark', t, V(0, 9.5, 13.6), 0.03, 4);
    k.rbox('dark', 0.6, 0.9, 0.6, 0, 9.0, 13.6, 0.05, 1);
    k.cyl('steel', 0.12, 0.12, 0.5, 0, 8.3, 13.6, 8);
  });
  return done(kit, palette({ body, counter: 0x3a3b40 }, 0.5, 0.2));
}

/** A crawler excavator Lou can take; (x, z) is the middle of its tracks, the boom toward `yaw`. */
export function spawnExcavator(b: WorldBuilder, x: number, z: number, yaw: number): void {
  spawnVehicle(b, {
    build: () => buildExcavator(),
    x,
    z,
    yaw,
    cz: 1.67,
    halfLen: 4.73,
    halfWidth: 1.55,
    height: 4.5,
    spec: 'tracked',
    label: 'excavator',
    seat: new THREE.Vector3(0.7, 1.86, 0.38),
  });
}

/** A crawler crane Lou can take; (x, z) is the middle of its tracks, the boom toward `yaw`. */
export function spawnCrawlerCrane(b: WorldBuilder, x: number, z: number, yaw: number): void {
  spawnVehicle(b, {
    build: () => buildCrawlerCrane(),
    x,
    z,
    yaw,
    cz: -0.25,
    halfLen: 3.75,
    halfWidth: 2.3,
    height: 4.8,
    spec: 'tracked',
    label: 'crawler crane',
    seat: new THREE.Vector3(1.0, 3.5, 1.05),
  });
}
