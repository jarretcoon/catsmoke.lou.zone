import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * One burger in its paper, as a single geometry with vertex colours (food.ts draws it as one mesh on one shared material, for Lou's
 * burger and every diner's tray): a paper wrapper, a bun with a rounded edge, two patties, a cheese slice drooping at its corners,
 * a ruffled lettuce leaf, a tomato slice, and a domed top bun with sesame seeds. About 1,100 triangles. The base is at y = 0, the top at 0.205.
 */
export function burgerGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, hex: number) => {
    const c = new THREE.Color(hex);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = c.r;
      a[i * 3 + 1] = c.g;
      a[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g.index ? g.toNonIndexed() : g);
  };
  const lathe = (pts: Array<[number, number]>, seg = 14) =>
    new THREE.LatheGeometry(
      pts.map(([r, y]) => new THREE.Vector2(r, y)),
      seg
    );

  // the paper: a short open cone the bun sits in
  add(new THREE.CylinderGeometry(0.12, 0.098, 0.064, 14, 1, true).translate(0, 0.031, 0), 0xf1e5c6);
  // bottom bun: flat underneath, a rounded edge
  add(lathe([[0, 0.014], [0.07, 0.012], [0.097, 0.02], [0.104, 0.034], [0.1, 0.048], [0, 0.05]]), 0xd29a47);
  // two patties with a slightly ragged edge
  for (const y0 of [0.05, 0.076]) {
    const p = lathe([[0, y0], [0.098, y0], [0.108, y0 + 0.008], [0.105, y0 + 0.02], [0, y0 + 0.022]], 16);
    const pos = p.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getX(i), pos.getZ(i));
      const k = 1 + 0.02 * Math.sin(a * 7 + y0 * 90) * (Math.hypot(pos.getX(i), pos.getZ(i)) > 0.09 ? 1 : 0);
      pos.setX(i, pos.getX(i) * k);
      pos.setZ(i, pos.getZ(i) * k);
    }
    p.computeVertexNormals();
    add(p, 0x4b2713);
  }
  // cheese: a square set on its corner, the corners drooping over the patty
  const cheese = new THREE.BoxGeometry(0.17, 0.004, 0.17, 6, 1, 6);
  cheese.rotateY(Math.PI / 4);
  const cp = cheese.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setY(i, cp.getY(i) + 0.073 - Math.max(0, Math.hypot(cp.getX(i), cp.getZ(i)) - 0.08) * 0.7);
  cheese.computeVertexNormals();
  add(cheese, 0xffc72e);
  // lettuce: a wide ruffled leaf
  const leaf = lathe([[0, 0.097], [0.09, 0.097], [0.112, 0.102], [0.118, 0.106], [0.112, 0.109], [0.09, 0.103], [0, 0.103]], 22);
  const lp = leaf.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const r = Math.hypot(lp.getX(i), lp.getZ(i));
    if (r < 0.09) continue;
    const a = Math.atan2(lp.getX(i), lp.getZ(i));
    const k = 1 + 0.05 * Math.sin(a * 6);
    lp.setXYZ(i, lp.getX(i) * k, lp.getY(i) + 0.007 * Math.sin(a * 11), lp.getZ(i) * k);
  }
  leaf.computeVertexNormals();
  add(leaf, 0x63b83a);
  // tomato
  add(lathe([[0, 0.106], [0.086, 0.106], [0.092, 0.111], [0.088, 0.116], [0, 0.117]], 14), 0xc93a2a);
  // top bun: a dome
  const dome: Array<[number, number]> = [[0, 0.116], [0.104, 0.119], [0.106, 0.13], [0.1, 0.15], [0.086, 0.174], [0.062, 0.193], [0.03, 0.203], [0, 0.205]];
  add(lathe(dome, 14), 0xcf9340);
  // sesame seeds, set on the dome and tipped to follow it
  const seeds: Array<[number, number, number]> = [[0.03, 0, 0], [0.03, 2.1, 0], [0.03, 4.2, 0], [0.06, 0.4, 1], [0.06, 1.5, 1], [0.06, 2.6, 1], [0.06, 3.7, 1], [0.06, 4.9, 1], [0.086, 0.9, 2], [0.086, 2.4, 2], [0.086, 4.0, 2]];
  for (const [r, a, k] of seeds) {
    const y = k === 0 ? 0.2 : k === 1 ? 0.192 : 0.173;
    const s = new THREE.IcosahedronGeometry(0.0075, 0);
    s.scale(1, 0.45, 0.65);
    s.rotateY(a * 2);
    const n = new THREE.Vector3(Math.sin(a) * r * 0.8, 1, Math.cos(a) * r * 0.8).normalize();
    s.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
    s.translate(Math.sin(a) * r, y + 0.002, Math.cos(a) * r);
    add(s, 0xf5e7b8);
  }
  for (const p of parts) {
    if (!p.getAttribute('uv')) p.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.attributes.position.count * 2), 2));
    if (!p.getAttribute('normal')) p.computeVertexNormals();
  }
  return mergeGeometries(parts, false)!;
}
