// Close up, the three instanced far models are swapped for whole bodies (nearBodies.ts). The box-built parked cars stay, and get
// what they lack up close: door lines and handles, a chrome surround on the glass, mirrors, plates, lamps and hubs.
// The plain models are the far ones (farCars.ts: every lot, the Boulevard's stream, district traffic) and the box-built parked cars
// (backOfHouse.parkedCar). Their geometry is shared by thousands of instances or baked into districts, so the detail is its own
// instanced mesh per look, drawn only over the cars within NEAR_M of the camera. At most one extra draw per look, none when no car
// of that look is near.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FarCar } from './carPool';
import { ABOVE_POOLS } from './drawOrder.ts';
import { BODY_M, createNearBodies, hasBody, nearestByKind } from './nearBodies.ts';
import type { ShapedBodies } from './nearBodies.ts';
import { BODIES } from './carShape.ts';

export const NEAR_M = 35;
/** The most cars of one look that get the detail at once (a garage holds hundreds). */
export const PER_LOOK = 32;
/** A taxi's roof sign reads from farther off than the rest, so it goes on every taxi this close. */
export const SIGN_M = 90;
/** One look's surfaces, metres in the car's own frame: it faces +z with its wheels on y = 0. */
interface Spec {
  /** x of the body's side wall and of the glass's. */
  side: number;
  glass: number;
  /** z of the front and rear faces (the bumpers'), and the height of the plates. */
  nose: number;
  tail: number;
  plateY: number;
  /** The side glass: bottom (belt) and top, and the z of its four corners. */
  belt: number;
  roof: number;
  rb: number;
  rt: number;
  ft: number;
  fb: number;
  /** z of the door shut lines, and their bottom. */
  doors: number[];
  sill: number;
  wheel: { x: number; r: number; z: number };
  /** Lamp lenses, for the models that have none of their own: head [z, y], tail [z, y]. */
  head?: [number, number];
  rear?: [number, number];
}

/** 0 far sedan, 1 far SUV, 2 far van, 3 far pickup (farCars.ts), 4 box sedan, 5 box SUV, 6 box pickup (backOfHouse.parkedCar). */
export const SPECS: readonly Spec[] = [
  { side: 0.91, glass: 0.788, nose: 2.29, tail: -2.27, plateY: 0.45, belt: 1.04, roof: 1.4, rb: -1.12, rt: -0.82, ft: 0.52, fb: 1.0, doors: [0.95, -0.1, -0.98], sill: 0.45, wheel: { x: 0.92, r: 0.31, z: 1.38 }, head: [2.226, 0.62], rear: [-2.206, 0.78] },
  { side: 0.96, glass: 0.88, nose: 2.42, tail: -2.4, plateY: 0.5, belt: 1.16, roof: 1.68, rb: -2.0, rt: -1.85, ft: 0.65, fb: 1.22, doors: [0.98, -0.1, -0.98], sill: 0.48, wheel: { x: 0.99, r: 0.34, z: 1.4 }, head: [2.326, 0.72], rear: [-2.306, 0.9] },
  { side: 1.0, glass: 1.008, nose: 2.76, tail: -2.76, plateY: 0.55, belt: 1.58, roof: 2.4, rb: 0.55, rt: 0.55, ft: 1.0, fb: 1.75, doors: [1.7, 0.45], sill: 0.55, wheel: { x: 1.03, r: 0.34, z: 1.6 }, head: [2.656, 0.8], rear: [-2.656, 1.1] },
  { side: 1.02, glass: 0.9, nose: 2.8, tail: -2.8, plateY: 0.62, belt: 1.38, roof: 1.9, rb: -0.66, rt: -0.58, ft: 0.42, fb: 1.06, doors: [1.12, 0.06, -0.72], sill: 0.55, wheel: { x: 1.05, r: 0.41, z: 1.85 } },
  { side: 0.9, glass: 0.8, nose: 2.28, tail: -2.28, plateY: 0.42, belt: 0.95, roof: 1.4, rb: -1.45, rt: -0.82, ft: 0.22, fb: 0.9, doors: [0.92, -0.25, -1.02], sill: 0.42, wheel: { x: 0.98, r: 0.34, z: 1.395 } },
  { side: 0.93, glass: 0.84, nose: 2.43, tail: -2.43, plateY: 0.48, belt: 1.15, roof: 1.71, rb: -2.24, rt: -2.05, ft: 0.55, fb: 1.16, doors: [1.08, 0, -1.1], sill: 0.48, wheel: { x: 0.98, r: 0.34, z: 1.488 } },
  { side: 0.92, glass: 0.85, nose: 2.73, tail: -2.73, plateY: 0.5, belt: 1.13, roof: 1.68, rb: -0.38, rt: -0.34, ft: 0.75, fb: 1.27, doors: [1.3, 0.3, -0.38], sill: 0.5, wheel: { x: 0.98, r: 0.34, z: 1.674 } },
];
export const LOOKS = SPECS.length;

const SHUT = 0x07080a; // the gap round a door
const CHROME = 0xb9bec6;
const PLASTIC = 0x14161a;
const PLATE = 0xe9ebee;
const INK = 0x1d3f7a;
const LENS = 0xdfe6ee;
const TAIL = 0xb3121a;
const ALLOY = 0x9aa0a8;

function coloured(g: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}

/** The detail of one look as one geometry with vertex colours. */
export function detailGeometry(look: number): THREE.BufferGeometry {
  const s = SPECS[look];
  const parts: THREE.BufferGeometry[] = [];
  const box = (color: number, w: number, h: number, d: number, x: number, y: number, z: number): void => {
    parts.push(coloured(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color));
  };
  /** A flat strip on the wall at x (its sign is the side it faces), from (z0, y0) to (z1, y1), `w` wide. */
  const strip = (color: number, x: number, z0: number, y0: number, z1: number, y1: number, w: number): void => {
    const len = Math.hypot(z1 - z0, y1 - y0);
    if (len < 0.02) return;
    const g = new THREE.PlaneGeometry(len, w);
    // the plane faces +z with its length along x: turn it to face ±x, then lean it along the strip
    g.rotateY((Math.sign(x) * Math.PI) / 2);
    g.rotateX(Math.atan2(y1 - y0, z1 - z0) * -1);
    g.translate(x, (y0 + y1) / 2, (z0 + z1) / 2);
    parts.push(coloured(g, color));
  };
  for (const k of [-1, 1]) {
    const wall = k * (s.side + 0.006);
    const pane = k * (s.glass + 0.008);
    for (const z of s.doors) strip(SHUT, wall, z, s.sill, z, s.belt - 0.06, 0.018);
    strip(SHUT, wall, s.doors[s.doors.length - 1], s.sill, s.doors[0], s.sill, 0.018);
    for (let i = 1; i < s.doors.length; i++) strip(CHROME, wall, s.doors[i] + 0.08, s.belt - 0.16, s.doors[i] + 0.26, s.belt - 0.16, 0.035);
    // chrome round the glass, and a dark pillar between the doors
    strip(CHROME, pane, s.rb, s.belt, s.fb, s.belt, 0.03);
    strip(CHROME, pane, s.rb, s.belt, s.rt, s.roof, 0.03);
    strip(CHROME, pane, s.rt, s.roof, s.ft, s.roof, 0.03);
    strip(CHROME, pane, s.ft, s.roof, s.fb, s.belt, 0.03);
    if (s.doors.length > 2) strip(PLASTIC, pane, s.doors[1], s.belt, s.doors[1], s.roof, 0.09);
    // mirror on a short stalk at the foot of the front glass
    box(PLASTIC, 0.12, 0.04, 0.05, k * (s.side + 0.03), s.belt + 0.05, s.fb - 0.12);
    box(PLASTIC, 0.14, 0.13, 0.11, k * (s.side + 0.14), s.belt + 0.1, s.fb - 0.12);
    for (const z of [-s.wheel.z, s.wheel.z]) {
      for (const [color, r, out] of [[ALLOY, s.wheel.r * 0.62, 0.004], [PLASTIC, s.wheel.r * 0.16, 0.008]] as const) {
        parts.push(coloured(new THREE.CircleGeometry(r, 10).rotateY((k * Math.PI) / 2).translate(k * (s.wheel.x + out), s.wheel.r, z), color));
      }
    }
    for (const [lamp, color, w] of [[s.head, LENS, 0.36], [s.rear, TAIL, 0.3]] as const) {
      if (lamp) box(color, w, 0.11, 0.012, k * (s.side - 0.3), lamp[1], lamp[0]);
    }
  }
  // plates, front and rear: white, with the lettering as one dark bar
  for (const [z, face] of [[s.nose, 1], [s.tail, -1]] as const) {
    box(PLATE, 0.36, 0.17, 0.01, 0, s.plateY, z + face * 0.006);
    box(INK, 0.28, 0.055, 0.004, 0, s.plateY - 0.005, z + face * 0.012);
  }
  const g = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return g;
}

type Car = Pick<FarCar, 'x' | 'y' | 'z' | 'look' | 'hidden' | 'taken' | 'src'>;

/** The cars that get the detail this frame, per look, the nearest first; where a look has too many, the nearest of them. */
export function pickNear<T extends Car>(cars: readonly T[], eye: { x: number; y: number; z: number }, into = nearestByKind<T>(SPECS.length, PER_LOOK)) {
  into.clear();
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.look === undefined || c.hidden || c.taken || !c.src.live) continue;
    const d = (c.x - eye.x) ** 2 + (c.y - eye.y) ** 2 + (c.z - eye.z) ** 2;
    if (d <= NEAR_M * NEAR_M) into.add(c.look, d, c);
  }
  for (let k = 0; k < SPECS.length; k++) if (into.n[k] > PER_LOOK) into.n[k] = PER_LOOK;
  return into;
}

/** The roof sign of a taxi: a lit box with TAXI in dark strokes on its front and back, its foot on y = 0. */
export function taxiSignGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const paint = (color: number, g: THREE.BufferGeometry): void => {
    const c = new THREE.Color(color);
    const a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
  };
  paint(0xffe27a, new THREE.BoxGeometry(0.68, 0.2, 0.22).translate(0, 0.14, 0));
  paint(0x15171a, new THREE.BoxGeometry(0.5, 0.05, 0.16).translate(0, 0.025, 0)); // the foot it is clamped on by
  // strokes as [x, y, x, y] from the middle of a letter 0.1 wide and 0.12 tall
  const letters: Array<Array<[number, number, number, number]>> = [
    [[-0.05, 0.06, 0.05, 0.06], [0, 0.06, 0, -0.06]], // T
    [[-0.05, -0.06, 0, 0.06], [0, 0.06, 0.05, -0.06], [-0.028, -0.015, 0.028, -0.015]], // A
    [[-0.045, 0.06, 0.045, -0.06], [-0.045, -0.06, 0.045, 0.06]], // X
    [[0, 0.06, 0, -0.06]], // I
  ];
  for (const face of [1, -1]) {
    letters.forEach((strokes, n) => {
      const mid = -0.21 + n * 0.14;
      for (const [ax, ay, bx, by] of strokes) {
        const g = new THREE.BoxGeometry(Math.hypot(bx - ax, by - ay) + 0.02, 0.024, 0.008).rotateZ(Math.atan2(by - ay, bx - ax));
        // read from the front the letters run along +x, from behind along -x
        paint(0x15171a, g.translate(mid + (ax + bx) / 2, 0.14 + (ay + by) / 2, 0).translate(0, 0, 0.114).rotateY(face > 0 ? 0 : Math.PI));
      }
    });
  }
  for (const g of parts) g.deleteAttribute('uv');
  const g = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return g;
}

/** The instanced meshes, added to `scene`; call `update` once a frame after the cars have moved. */
export function createNearCars(scene: THREE.Scene, shaped: ShapedBodies = {}): { update(eye: THREE.Vector3, cars: readonly FarCar[]): void } {
  const bodies = createNearBodies(scene, shaped);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.25 });
  const meshes = SPECS.map((_, look) => {
    if (hasBody(look)) return null; // these have a whole close-up body instead
    const m = new THREE.InstancedMesh(detailGeometry(look), material, PER_LOOK);
    m.name = `near-car-detail-${look}`;
    m.frustumCulled = false; // its instances are all around the camera
    m.count = 0; // nothing near: nothing drawn
    m.renderOrder = ABOVE_POOLS;
    scene.add(m);
    return m;
  });
  const sign = new THREE.InstancedMesh(taxiSignGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true }), PER_LOOK);
  sign.name = 'car-taxi-sign';
  sign.frustumCulled = false;
  sign.count = 0;
  scene.add(sign);
  const signed = nearestByKind<FarCar>(1, PER_LOOK);
  const at = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  const m4 = new THREE.Matrix4();
  const picked = nearestByKind<FarCar>(SPECS.length, PER_LOOK);
  return {
    update(eye, cars) {
      bodies.update(eye, cars);
      pickNear(cars, eye, picked);
      signed.clear();
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i];
        // the whole-body far kinds only: a box-built parked taxi carries its own sign
        if (c.kind !== 'taxi' || c.look === undefined || !hasBody(c.look) || c.hidden || c.taken || !c.src.live) continue;
        const d = (c.x - eye.x) ** 2 + (c.z - eye.z) ** 2;
        // a cab with its own close body has its roof box on it
        if (d <= SIGN_M * SIGN_M && !(shaped.cab && c.look === 0 && d < BODY_M * BODY_M)) signed.add(0, d, c);
      }
      sign.count = Math.min(signed.n[0], PER_LOOK);
      for (let i = 0; i < sign.count; i++) {
        const c = signed.lists[0][i];
        const { rt, ft } = BODIES[c.look!].cab;
        const along = (rt[0] + ft[0]) / 2;
        at.set(c.x + Math.sin(c.yaw) * along, c.y + (rt[1] + ft[1]) / 2 + 0.015, c.z + Math.cos(c.yaw) * along);
        sign.setMatrixAt(i, m4.compose(at, turn.setFromAxisAngle(up, c.yaw), one));
      }
      if (sign.count) sign.instanceMatrix.needsUpdate = true;
      for (let look = 0; look < LOOKS; look++) {
        const mesh = meshes[look];
        if (!mesh) continue;
        const list = picked.lists[look], count = picked.n[look];
        mesh.count = count;
        if (!count) continue;
        for (let i = 0; i < count; i++) {
          const c = list[i];
          mesh.setMatrixAt(i, m4.compose(at.set(c.x, c.y, c.z), turn.setFromAxisAngle(up, c.yaw), one));
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
