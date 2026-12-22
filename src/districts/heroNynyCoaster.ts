// The Big Apple Coaster's red track, along the map's track lines (heroNynyMap.ts), with heights set from the published ride: the
// highest point is 203 ft (62 m), at the top of the lift hill. No train stands on it: nothing here can be ridden yet, so it is
// only the structure.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { NYNY_OSM, NYNY_TRACK } from './heroNynyMap.ts';
import { Pile, glowing, inside, solid } from './heroNynyKit.ts';

// heights in metres at each point of the map's circuit, in its order
// prettier-ignore
const H = [
  10, 10, 10, 11, 12, 42, 54, 58, 62, 18, 20, 25, 30, 33, 34, 30, 28, 26, 28, 30,
  33, 36, 38, 36, 34, 34, 30, 24, 30, 36, 41, 41, 37, 28, 24, 26, 28, 27, 26, 25,
  24, 23, 20, 22, 28, 31, 33, 35, 33, 28, 24, 22, 21, 22, 23, 23, 22, 21, 21, 20,
  19, 18, 18, 17, 17, 16, 16, 15, 15, 15, 14, 14, 14, 13, 13, 12, 10, 9, 8, 8,
  9, 10, 10,
];

export function* buildCoaster(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const red = glowing(b, 0xb3233c, 0xff2440, 0.16); // the rails are picked out faintly at night
  const post = solid(b, 0xd8cba6, 0.6, 0.25);
  const pts: THREE.Vector3[] = [];
  NYNY_TRACK.forEach(([x, z, way], i) => {
    const p = new THREE.Vector3(x, y0 + (H[i] ?? 12), z);
    if (i && pts[pts.length - 1].distanceTo(p) < 0.6) return;
    pts.push(p);
    // the vertical loop on the long south straight, between its two map points
    const next = NYNY_TRACK[i + 1];
    if (way === 'w1035252211' && next && next[2] === way && Math.abs(next[0] - x) > 90) {
      const base = y0 + (H[i] ?? 30);
      const dir = Math.sign(next[0] - x);
      const cx = x + (next[0] - x) * 0.45;
      const R = 9.5;
      pts.push(new THREE.Vector3(cx - dir * 24, base, z - 1));
      for (let k = 0; k <= 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        pts.push(new THREE.Vector3(cx + dir * (Math.sin(a) * R + (k - 4) * 0.6), base + R - Math.cos(a) * R, z - 1 + k * 0.4));
      }
      pts.push(new THREE.Vector3(cx + dir * 24, base, z + 1));
    }
  });
  if (pts[pts.length - 1].distanceTo(pts[0]) < 0.6) pts.pop();
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5);
  const length = curve.getLength();
  const SEG = Math.round(length / 1.5);
  const up = new THREE.Vector3(0, 1, 0);
  const left: THREE.Vector3[] = [];
  const right: THREE.Vector3[] = [];
  const spine: THREE.Vector3[] = [];
  const ties = new Pile();
  for (let i = 0; i < SEG; i++) {
    if (i % 200 === 199) yield 'track';
    const t = i / SEG;
    const p = curve.getPointAt(t);
    const d = curve.getTangentAt(t);
    const side = new THREE.Vector3().crossVectors(d, up);
    if (side.lengthSq() < 0.04) side.set(0, 0, 1);
    side.normalize();
    const down = new THREE.Vector3().crossVectors(d, side).normalize();
    if (down.y > 0 && Math.abs(d.y) < 0.7) down.negate();
    const l = p.clone().addScaledVector(side, 0.6);
    const r = p.clone().addScaledVector(side, -0.6);
    const s = p.clone().addScaledVector(down, 0.75);
    left.push(l);
    right.push(r);
    spine.push(s);
    ties.bar(l, s, 0.07, 4);
    ties.bar(r, s, 0.07, 4);
    ties.bar(l, r, 0.07, 4);
  }
  yield 'track frame';
  for (const [line, r] of [
    [left, 0.16],
    [right, 0.16],
    [spine, 0.3],
  ] as const) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, true), SEG, r, 6, true);
    b.add(new THREE.Mesh(g, red));
    yield 'rail';
  }
  ties.mesh(b, red);
  yield 'rails';

  // a column about every twelve metres, braced to the one before it
  const posts = new Pile();
  const block = NYNY_OSM['way/115661793'];
  const every = Math.round(12 / (length / SEG));
  let prev: { foot: THREE.Vector3; head: THREE.Vector3 } | null = null;
  for (let i = 0; i < SEG; i += every) {
    const head = spine[i];
    const roofed = inside(block, head.x, head.z);
    const ground = roofed ? y0 + 15 : y0;
    if (head.y - ground < 1.5) {
      prev = null;
      continue;
    }
    const foot = new THREE.Vector3(head.x, ground, head.z);
    posts.bar(foot, head, 0.34, 6);
    if (!roofed) b.collider(head.x - 0.35, head.x + 0.35, head.z - 0.35, head.z + 0.35, y0, head.y - 0.5, true);
    if (prev && prev.head.distanceTo(head) < 20) {
      posts.bar(prev.foot, head, 0.13, 4);
      posts.bar(foot, prev.head, 0.13, 4);
      if (head.y - ground > 14) {
        const h = Math.min(prev.head.y, head.y) - ground;
        posts.bar(new THREE.Vector3(prev.foot.x, ground + h / 2, prev.foot.z), new THREE.Vector3(foot.x, ground + h / 2, foot.z), 0.13, 4);
      }
    }
    prev = { foot, head };
  }
  posts.mesh(b, post);
  yield 'supports';
}
