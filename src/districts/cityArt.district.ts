// Two sculptures of CityCenter (`?district=cityArt`), after photographs: the burst of canoes in the loop of Harmon Avenue before Vdara, and the typewriter eraser on the
// plaza by the Boulevard, nineteen feet of it. Places from OpenStreetMap (© OpenStreetMap contributors, ODbL).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Kit } from './heroChapelKit.ts';
import type { Faces, P3 } from './heroFaces.ts';
import { clearing } from './laneClear.ts';
import { raiseDistrict } from './rowKit.ts';

export const BOATS = { x: -444, z: 660, y: 14.5 } as const;
export const ERASER = { x: -165, z: 929 } as const;

const p3 = (v: THREE.Vector3): P3 => [v.x, v.y, v.z];

/** A canoe: its middle, where its bow points, which way its keel looks. */
function canoe(f: Faces, at: THREE.Vector3, bow: THREE.Vector3, keel: THREE.Vector3, long: number, color: number): void {
  const side = new THREE.Vector3().crossVectors(bow, keel).normalize();
  const down = new THREE.Vector3().crossVectors(side, bow).normalize();
  const n = 6;
  const ribs = Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * 2 - 1;
    const wide = 0.46 * Math.sqrt(Math.max(0, 1 - t * t * t * t)) * (long / 5);
    const deep = 0.36 * (long / 5);
    const lift = t * t * t * t * 0.24;
    const m = at.clone().addScaledVector(bow, (t * long) / 2);
    return [[-1, 0], [-0.62, 0.86], [0.62, 0.86], [1, 0]].map(([s, d]) => p3(m.clone().addScaledVector(side, s * wide).addScaledVector(down, d * deep * (Math.abs(t) > 0.99 ? 0.4 : 1) - lift)));
  });
  const c = new THREE.Color(color);
  const inner = c.clone().multiplyScalar(0.55).getHex();
  const keelC = c.clone().multiplyScalar(0.82).getHex();
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    const [a, b, d, e] = [ribs[i][j], ribs[i + 1][j], ribs[i + 1][j + 1], ribs[i][j + 1]];
    f.quad(a, b, d, e, inner);
    f.quad(b, a, e, d, j === 1 ? keelC : color);
  }
}

function* boats(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const middle = new THREE.Vector3(0, BOATS.y, 0);
  // the bent arm that carries them: up from the ground at one side of the loop, leaning
  const arm = [new THREE.Vector3(5.5, 0, 3.5), new THREE.Vector3(4.2, 5, 2.8), new THREE.Vector3(1.6, 10.4, 1.2), middle.clone()];
  for (let i = 1; i < arm.length; i++) k.metal.bar(p3(arm[i - 1]), p3(arm[i]), 0.95 - i * 0.12, 0xa4aab2);
  k.stone.box(5.5, 0.35, 3.5, 3.4, 0.7, 3.4, 0.4, 0xbdb8ae);
  b.collider(3.7, 7.3, 1.7, 5.3, 0, 5);
  yield 'arm';
  const paints = [0xc4cbd4, 0xaab3be, 0xd4d9de, 0xc4cbd4, 0xaab3be, 0xe8b81c, 0xd02420, 0x1c58b0, 0xe8ecee, 0x1f8a50, 0xc4cbd4, 0xe86a1c];
  const count = 128;
  for (let i = 0; i < count; i++) {
    // spread over a ball that is wider than it is high, every boat pointing away from its middle and leaning on its neighbours
    const h = 1 - (2 * (i + 0.5)) / count;
    const turn = i * 2.39996;
    const out = new THREE.Vector3(Math.cos(turn) * Math.sqrt(1 - h * h), h * 0.72, Math.sin(turn) * Math.sqrt(1 - h * h)).normalize();
    const far = 3.1 + b.rand() * b.rand() * 6.4;
    const spin = new THREE.Vector3(b.rand() - 0.5, b.rand() - 0.5, b.rand() - 0.5).multiplyScalar(0.85);
    const bow = out.clone().add(spin).normalize();
    const keel = new THREE.Vector3(b.rand() - 0.5, b.rand() - 0.7, b.rand() - 0.5).normalize();
    if (Math.abs(keel.dot(bow)) > 0.9) keel.set(bow.z, 0.2, -bow.x);
    canoe(k.metal, middle.clone().add(new THREE.Vector3(out.x * far * 1.12, out.y * far * 0.82, out.z * far * 0.95)), bow, keel, 4.3 + b.rand() * 1.1, paints[Math.floor(b.rand() * paints.length)]);
    if (i % 32 === 31) yield `boats ${i}`;
  }
  b.light(0xdfe8ff, 9, 30, 5, 3, -5, 0);
  yield* k.finish();
}

function* eraser(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  // it stands on the rim of its rubber wheel, the brush thrown up and back
  const G = new THREE.Matrix4().makeRotationY(-0.55).multiply(new THREE.Matrix4().makeRotationZ(0.3));
  const v = (x: number, y: number, z: number): P3 => p3(new THREE.Vector3(x, y, z).applyMatrix4(G));
  const [r, cy] = [1.62, 1.6];
  /** A round plate about (0, cy) in the wheel's own plane, z0 to z1 thick, its rim bent in and out by `wave`. */
  const plate = (rad: number, z0: number, z1: number, color: number, wave = 0): void => {
    const n = 40;
    const at = (i: number, z: number): P3 => {
      const a = (i / n) * Math.PI * 2;
      const q = rad * (1 + wave * Math.sin(a * 9));
      return v(Math.cos(a) * q, cy + Math.sin(a) * q, z);
    };
    for (let i = 0; i < n; i++) {
      k.plain.quad(at(i, z1), at(i, z0), at(i + 1, z0), at(i + 1, z1), color);
      k.plain.tri(at(i, z1), at(i + 1, z1), v(0, cy, z1), color);
      k.plain.tri(at(i + 1, z0), at(i, z0), v(0, cy, z0), color);
    }
  };
  plate(r, -0.24, 0.24, 0xc4342c);
  plate(r * 0.97, -0.27, 0.27, 0xb42c26);
  plate(0.78, -0.31, 0.31, 0xe4ddd0, 0.05);
  plate(0.17, -0.36, 0.36, 0x8c9098);
  yield 'wheel';
  // the two steel arms from the middle of the wheel up to the ferrule
  const arm = (z: number): void => {
    const w = 0.26;
    const [a, c, d, e] = [[-w, cy - 0.1], [w, cy - 0.1], [w * 0.95, cy + 2.35], [-w * 0.95, cy + 2.35]] as const;
    const [z0, z1] = [z - 0.035, z + 0.035];
    k.plain.quad(v(a[0], a[1], z1), v(c[0], c[1], z1), v(d[0], d[1], z1), v(e[0], e[1], z1), 0xd8d6ce);
    k.plain.quad(v(c[0], c[1], z0), v(a[0], a[1], z0), v(e[0], e[1], z0), v(d[0], d[1], z0), 0xd8d6ce);
    k.plain.quad(v(c[0], c[1], z1), v(c[0], c[1], z0), v(d[0], d[1], z0), v(d[0], d[1], z1), 0xa8a69e);
    k.plain.quad(v(a[0], a[1], z0), v(a[0], a[1], z1), v(e[0], e[1], z1), v(e[0], e[1], z0), 0xa8a69e);
  };
  arm(-0.31);
  arm(0.31);
  k.plain.bar(v(0, cy + 2.1, 0), v(0, cy + 2.7, 0), 0.72, 0xeceae2);
  yield 'arms';
  // the bristles: long blue strands that lean away and curl at the tip
  for (let i = 0; i < 64; i++) {
    const a = i * 2.39996;
    const q = Math.sqrt((i + 0.5) / 64);
    const [x, z] = [Math.cos(a) * q * 0.3, Math.sin(a) * q * 0.3];
    const long = 1.75 + 0.35 * Math.sin(i * 1.7);
    let last = v(x, cy + 2.66, z);
    for (let j = 1; j <= 4; j++) {
      const t = j / 4;
      const next = v(x * (1 + t * 1.7) + 0.62 * t * t, cy + 2.66 + long * t * (1 - 0.12 * t), z * (1 + t * 1.7));
      k.plain.bar(last, next, 0.095 - 0.012 * j, i % 5 ? 0x1c4a9c : 0x2c62b8);
      last = next;
    }
  }
  k.stone.box(-0.25, 0.09, 0, 2.7, 0.18, 1.7, -0.55, 0xc4bfb4);
  b.collider(-1.6, 1.2, -1.1, 1.1, 0, 3.6);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const clear = await clearing(registry);
  return [
    ...(await raiseDistrict(clear, { id: 'art-boats', zone: null, origin: BOATS, site: { x0: -458, x1: -430, z0: 646, z1: 674 }, seenFrom: 500, paving: null, estimate: { vertices: 26000, geometryMB: 1.8, canvasMB: 3 }, pieces: [boats] })),
    ...(await raiseDistrict(clear, { id: 'art-eraser', zone: null, origin: ERASER, site: { x0: -170, x1: -160, z0: 924, z1: 934 }, seenFrom: 320, paving: null, estimate: { vertices: 9000, geometryMB: 0.6, canvasMB: 3 }, pieces: [eraser] })),
  ];
}
