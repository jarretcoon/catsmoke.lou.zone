// The High Roller: 550 ft (167.6 m) to the top of its highest cabin, 520 ft (158.5 m) across. The axle runs east to west, so the wheel is a full
// circle seen from the Strip: one tube rim on cable spokes, 28 glass ball cabins outside it, four white legs, a boarding hall underneath.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { CABINS, HUB_Y, RADIUS_M } from './heroLinqFacts.ts';
import { collector, mat, tube } from './mandalayHeroKit.ts';

const CABIN_R = 3.35;
const RIM_R = 72.5;
const CABIN_AT = RADIUS_M - CABIN_R;

/** (cx, cz) is the wheel's centre, district-local. */
export function buildWheel(b: DistrictBuilder, cx: number, cz: number): void {
  const c = collector();
  const white = mat(b, { color: 0xeef0f4, roughness: 0.55, metalness: 0.2, emissive: 0x6a7490 }, 0.55, true);
  const cable = mat(b, { color: 0xb8c0cc, roughness: 0.6, metalness: 0.4 }, 0, true);
  const glass = mat(b, { color: 0x24374f, roughness: 0.18, metalness: 0.5, emissive: 0xffd9a0 }, 0.3, true);
  const led = mat(b, { color: 0xdde4ff, roughness: 0.5, emissive: 0x2a48ff }, 1.6, true);
  const hall = mat(b, { color: 0x8fa6bc, roughness: 0.25, metalness: 0.35, emissive: 0xbfe0ff }, 0.5);
  const V = (x: number, y: number, z: number) => new THREE.Vector3(cx + x, y, cz + z);
  const at = (a: number, r: number) => V(0, HUB_Y + Math.sin(a) * r, Math.cos(a) * r);
  const ring = (r: number, t: number, radial: number, m: THREE.Material) => {
    const g = new THREE.TorusGeometry(r, t, radial, 112);
    g.rotateY(Math.PI / 2);
    g.translate(cx, HUB_Y, cz);
    c.put(g, m);
  };
  ring(RIM_R, 1.15, 6, white);
  ring(RIM_R + 1.5, 0.7, 4, led);
  // cables alternate between the two ends of the axle, which makes the crossing fan
  for (let i = 0; i < 56; i++) c.put(tube(V(i % 2 ? 10 : -10, HUB_Y, 0), at((i / 56) * Math.PI * 2, RIM_R - 1), 0.11, 0.11, 3), cable, false);
  for (let i = 0; i < CABINS; i++) {
    const a = (i / CABINS) * Math.PI * 2 + Math.PI / 2;
    const p = at(a, CABIN_AT);
    const ball = new THREE.SphereGeometry(CABIN_R, 14, 10);
    ball.translate(p.x, p.y, p.z);
    c.put(ball, glass);
    for (const [rx, ry] of [[Math.PI / 2, 0], [0, 0], [0, Math.PI / 2]] as const) {
      const band = new THREE.TorusGeometry(CABIN_R + 0.02, 0.2, 3, 18);
      band.rotateX(rx);
      band.rotateY(ry);
      band.translate(p.x, p.y, p.z);
      c.put(band, white, false);
    }
    c.put(tube(at(a, RIM_R), at(a, CABIN_AT - CABIN_R + 0.2), 0.5, 0.5, 6), white);
  }
  c.put(tube(V(-12, HUB_Y, 0), V(12, HUB_Y, 0), 2.6, 2.6, 16, false), white);
  for (const x of [-11, 11]) c.put(tube(V(x - 0.8, HUB_Y, 0), V(x + 0.8, HUB_Y, 0), 4.6, 4.6, 20, false), white);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      c.put(tube(V(sx * 19, 0, sz * 30), V(sx * 12.5, HUB_Y - 1, 0), 1.9, 1.25, 10), white);
      b.collider(cx + sx * 19 - 2.4, cx + sx * 19 + 2.4, cz + sz * 30 - 2.4, cz + sz * 30 + 2.4, 0, 12, true);
    }
  }
  // the boarding hall, under the lowest cabins
  const box = (w: number, y0: number, y1: number, d: number, m: THREE.Material) => {
    const g = new THREE.BoxGeometry(w, y1 - y0, d);
    g.translate(cx, (y0 + y1) / 2, cz);
    c.put(g, m);
  };
  box(20, 0, 6.2, 34, hall);
  box(24, 6.2, 7.2, 40, white);
  b.collider(cx - 10, cx + 10, cz - 17, cz + 17, 0, 7.2, true);
  c.done(b);
}
