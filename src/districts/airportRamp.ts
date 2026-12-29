// What stands and lies on the concrete at the airliners' gates (airport.district.ts): the yellow line each jet follows in, the red box nobody parks in, the
// bags on their belt and in their carts, the ground power, chocks and cones, the crew in vests, and the ramp's own vans and pickups (all of them to be had).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { lin } from '../world/buildingGen.ts';
import type { Part } from '../world/buildingGen.ts';
import { meshOf, strip } from './airportField.ts';
import { chance } from './airportPlan.ts';
import type { Airliner, AirportData, Pt } from './airportPlan.ts';
import { plantLotCars } from './s2LotCars.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

const YELLOW = 0xe0ae1c;
const RED = 0xb8322a;
const WHITE = 0xe6e6de;
const BLACK = 0x2a2a2c;

/** From the jet's own numbers (the nose wheel at 0, the nose towards +z, its left side at +x, where the bridge comes) to the world's. */
const place = (p: Airliner, x: number, z: number): Pt => [p.x + p.dz * x + p.dx * z, p.z - p.dx * x + p.dz * z];

/** The paint: every gate's line, taken or not, and round each jet the box its wings need. */
function paint(b: DistrictBuilder, stands: AirportData['stands'], jets: readonly Airliner[], origin: Pt): void {
  const p: Part = { pos: [], nrm: [], uv: [], col: [], idx: [] };
  const [Y, R, W, K] = [lin(YELLOW), lin(RED), lin(WHITE), lin(BLACK)];
  for (const s of stands) {
    for (const [w, col, y] of [[0.62, K, -0.0052], [0.3, Y, -0.005]] as const) for (let i = 1; i < s.pts.length; i++) strip(p, s.pts[i - 1], s.pts[i], w, y, col, origin, 0.1);
  }
  for (const j of jets) {
    const line = (x0: number, z0: number, x1: number, z1: number, w: number, col: [number, number, number], y = -0.0048): void => strip(p, place(j, x0, z0), place(j, x1, z1), w, y, col, origin);
    line(-1.6, 0, 1.6, 0, 0.3, Y); // where the nose wheel stops
    line(-1.2, 3, 1.2, 3, 0.3, Y);
    // the box: red with white beside it, open behind the tail
    const [half, front, back] = [20.5, 6.5, -41];
    for (const [w, col, y] of [[0.4, W, -0.0047], [0.2, R, -0.0046]] as const) {
      for (const s of [-1, 1]) line(s * half, back, s * half, front - 5, w, col, y), line(s * half, front - 5, s * 7, front, w, col, y);
      line(-7, front, 7, front, w, col, y);
    }
    // where the carts wait: a white hatched bay outside the box
    for (const z of [-3, -17]) line(-21.6, z, -25.4, z, 0.14, W);
    for (const x of [-21.6, -25.4]) line(x, -3, x, -17, 0.14, W);
    for (let z = -4.5; z > -17; z -= 2.4) line(-21.6, z, -25.4, z - 2, 0.12, W);
  }
  meshOf(b, p, b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), 'airport/ramp-paint', 1.8);
}

const colour = new THREE.Color();
class Gear {
  private parts: THREE.BufferGeometry[] = [];
  put(g: THREE.BufferGeometry, hex: number): void {
    const n = g.index ? g.toNonIndexed() : g;
    if (n !== g) g.dispose();
    n.deleteAttribute('uv');
    colour.setHex(hex);
    const c = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3) c.set([colour.r, colour.g, colour.b], i);
    n.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.parts.push(n);
  }
  box(hex: number, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, rz = 0): void {
    this.put(new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateY(ry).translate(x, y, z), hex);
  }
  /** A wheel, its axle along x. */
  wheel(x: number, z: number, r = 0.22): void {
    this.put(new THREE.CylinderGeometry(r, r, 0.14, 10).rotateZ(Math.PI / 2).translate(x, r, z), 0x1c1d1f);
  }
  cone(x: number, z: number): void {
    this.put(new THREE.CylinderGeometry(0.03, 0.17, 0.68, 8, 1).translate(x, 0.38, z), 0xf0641e);
    this.put(new THREE.CylinderGeometry(0.075, 0.115, 0.16, 8, 1, true).translate(x, 0.46, z), 0xf4f4f0);
    this.box(0x26272a, x, 0.02, z, 0.42, 0.04, 0.42);
  }
  done(): THREE.BufferGeometry {
    const g = mergeGeometries(this.parts, false) as THREE.BufferGeometry;
    for (const p of this.parts) p.dispose();
    return g;
  }
}
const BAGS = [0x1d2533, 0xa8202c, 0x2d5fb8, 0x15161a, 0x6a2a8a, 0xd8902a, 0x3a3e46, 0x2a7a6a, 0xc8b8a0];

/** What every parked jet has round it. */
function always(g: Gear): void {
  for (const [x, z] of [[0, 0.55], [0, -0.55], [-2.6, -14.9], [-2.6, -16.1], [2.6, -14.9], [2.6, -16.1]]) g.box(0xe0ae1c, x, 0.09, z, 0.7, 0.18, 0.16);
  for (const [x, z] of [[-18.4, -20.4], [18.4, -20.4], [-18.4, -23.6], [18.4, -23.6], [-7.2, -8.4], [7.2, -8.4], [-7.6, -36], [7.6, -36], [0, -39], [-1.6, 5.2]]) g.cone(x, z);
  // the ground power by the nose, its cable up to the belly
  g.box(0xd9a520, -3.4, 0.86, 2.2, 1.5, 1.05, 2.5);
  g.box(0x3a3d42, -3.4, 0.3, 2.2, 1.3, 0.14, 2.6);
  g.box(0x26282c, -3.4, 0.92, 3.47, 1.1, 0.62, 0.04);
  g.box(0x26282c, -2.63, 0.98, 1.7, 0.03, 0.5, 1);
  for (const x of [-4.05, -2.75]) for (const z of [1.4, 3]) g.wheel(x, z);
  g.box(0x1a1b1d, -2, 0.06, 1.1, 1.7, 0.07, 0.07, 0.35);
  g.box(0x1a1b1d, -1.05, 0.9, 0.8, 0.07, 1.7, 0.07);
}

/** The bags: a belt up to the forward hold, and three covered carts beside it. */
function bags(g: Gear): void {
  // (its foot 7.6 m out from the middle of the jet, its head at the hold's sill)
  const [x0, y0, x1, y1, z] = [-7.6, 0.75, -2.1, 2.5, -6.2];
  const [len, tilt] = [Math.hypot(x1 - x0, y1 - y0), Math.atan2(y1 - y0, x1 - x0)];
  g.box(0xe8e9e6, (x0 + x1) / 2, (y0 + y1) / 2 - 0.1, z, len, 0.2, 0.95, 0, tilt);
  g.box(0x1e1f22, (x0 + x1) / 2, (y0 + y1) / 2 + 0.02, z, len - 0.1, 0.06, 0.74, 0, tilt);
  for (const s of [-1, 1]) g.box(0x9da3a8, (x0 + x1) / 2, (y0 + y1) / 2 + 0.12, z + s * 0.46, len, 0.08, 0.05, 0, tilt);
  g.box(0xd9a520, -5.6, 0.48, z, 3.1, 0.34, 1.3);
  g.box(0x6d7277, -4.3, 1.05, z, 0.12, 1, 0.7);
  for (const x of [-6.7, -4.5]) for (const s of [-1, 1]) g.wheel(x, z + s * 0.62, 0.26);
  for (let i = 0; i < 4; i++) {
    const t = 0.16 + i * 0.22;
    g.box(BAGS[i * 2], x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 0.22, z + (i % 2 ? 0.08 : -0.06), 0.66, 0.34, 0.46, 0, tilt);
  }
  for (let c = 0; c < 3; c++) {
    const cz = -4.4 - c * 3.5;
    const x = -10.2;
    g.box(0x5d6267, x, 0.46, cz, 1.6, 0.12, 2.8);
    g.box(0x5d6267, x, 0.4, cz + 1.75, 0.09, 0.07, 0.8);
    for (const [px, pz] of [[-0.75, -1.35], [0.75, -1.35], [-0.75, 1.35], [0.75, 1.35]]) g.box(0x8a9096, x + px, 1.25, cz + pz, 0.07, 1.5, 0.07);
    g.box(c === 1 ? 0x2e4ea8 : 0xdfe1df, x, 2.03, cz, 1.72, 0.09, 2.92);
    for (const s of [-1, 1]) g.box(c === 1 ? 0x2e4ea8 : 0xc9ccc9, x, 1.28, cz + s * 1.38, 1.5, 1.42, 0.04);
    for (const px of [-0.68, 0.68]) for (const pz of [-0.95, 0.95]) g.wheel(x + px, cz + pz, 0.2);
    for (let i = 0; i < (c === 2 ? 4 : 9); i++) g.box(BAGS[(i * 5 + c * 2) % BAGS.length], x + ((i % 3) - 1) * 0.46, 0.7 + Math.floor(i / 6) * 0.4 + (i % 2) * 0.02, cz + ((Math.floor(i / 3) % 2) - 0.5) * 1.1, 0.42, 0.38, 0.72 + ((i * 7) % 3) * 0.1, ((i * 11) % 7) * 0.03);
  }
  // two dropped beside the belt
  g.box(BAGS[1], -8.5, 0.18, -7.6, 0.7, 0.34, 0.46, 0.5);
  g.box(BAGS[5], -8.3, 0.18, -4.7, 0.62, 0.3, 0.42, -0.4);
}

const VEST = { look: { top: 0x2f3f58, vest: 0xc6e52a } } as const;
/** Half of the jets have their bags moved; the rest are waiting for people. */
const loading = (j: Airliner): boolean => chance(j.x, j.z, 5) < 0.62;

export function* buildRamp(b: DistrictBuilder, stands: AirportData['stands'], jets: readonly Airliner[], origin: Pt, name: string): Generator<string, void, void> {
  paint(b, stands, jets, origin);
  yield 'ramp paint';
  const skin = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1 }));
  const up = new THREE.Vector3(0, 1, 0);
  for (const [list, make] of [[jets, always], [jets.filter(loading), bags]] as const) {
    if (!list.length) continue;
    const g = new Gear();
    make(g);
    const mesh = new THREE.InstancedMesh(b.res.geometry(g.done()), skin, list.length);
    list.forEach((j, i) => mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(j.x - origin[0], 0, j.z - origin[1]), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(j.dx, j.dz)), new THREE.Vector3(1, 1, 1))));
    mesh.name = 'airport/ramp-gear';
    mesh.castShadow = true;
    mesh.computeBoundingSphere();
    b.add(mesh);
    yield 'ramp gear';
  }
  const crew: Stander[] = [];
  const cars: LotCar[] = [];
  for (const j of jets) {
    const yaw = Math.atan2(j.dx, j.dz);
    const solid = (x: number, z: number, r: number, h: number): void => {
      const [wx, wz] = place(j, x, z);
      b.collider(wx - origin[0] - r, wx - origin[0] + r, wz - origin[1] - r, wz - origin[1] + r, 0, h, true);
    };
    const stand = (x: number, z: number, turn: number, pose: Stander['pose']): void => {
      const [wx, wz] = place(j, x, z);
      crew.push({ x: wx - origin[0], y: 0, z: wz - origin[1], yaw: yaw + turn, pose, ...VEST });
    };
    solid(-3.4, 1.5, 0.75, 1.4);
    solid(-3.4, 2.9, 0.75, 1.4);
    stand(-4.9, 3.4, 2.2, 'talk');
    if (loading(j)) {
      for (let i = 0; i < 4; i++) solid(-7 + i * 1.2, -6.2, 0.65, 1 + i * 0.45);
      for (let c = 0; c < 6; c++) solid(-10.2, -3.7 - c * 1.75, 0.85, 2.1);
      stand(-8.9, -6.3, 1.4, 'hold');
      stand(-9, -9.4, -1.5, 'pockets');
    }
    const u = chance(j.x, j.z, 7);
    if (u < 0.55) {
      const [wx, wz] = place(j, -23.5, u < 0.3 ? -7 : -12.5);
      cars.push({ x: wx - origin[0], z: wz - origin[1], yaw: yaw + (u < 0.15 ? Math.PI : 0), kind: u < 0.35 ? 2 : 3, color: 0xe8e8e2 });
    }
  }
  plantLotCars(b, cars);
  yield 'ramp cars';
  // (gates far apart: each few jets' people come and go on their own)
  const PER = 9;
  for (let i = 0; i < crew.length; i += PER) standers(b, `${name}-${i / PER}`, crew.slice(i, i + PER));
  yield 'ramp crew';
}
