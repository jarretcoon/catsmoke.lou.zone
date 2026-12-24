// The aircraft that stand on the private ramp and the helipads: a business jet (rear engines, T-tail) and a sightseeing helicopter (enclosed tail
// rotor, the silver and red of the tour fleet). One geometry each per district, drawn instanced. Nose +z, wheels or skids on y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const colour = new THREE.Color();
function tint(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g;
  if (n !== g) g.dispose();
  for (const name of Object.keys(n.attributes)) if (name !== 'position' && name !== 'normal') n.deleteAttribute(name);
  colour.setHex(hex);
  const c = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) c.set([colour.r, colour.g, colour.b], i);
  n.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return n;
}
const join = (list: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const out = mergeGeometries(list, false)!;
  for (const g of list) g.dispose();
  return out;
};

/** About 19 m long and 17 m across. `body` is white and `accent` takes the owner's colour; `fixed` has its own colours. */
export function bizJetGeometry(): { body: THREE.BufferGeometry; accent: THREE.BufferGeometry; fixed: THREE.BufferGeometry } {
  const Y = 2.1;
  const R = 1.05;
  const body = [
    tint(new THREE.CylinderGeometry(R, R, 10.5, 14, 1, true).rotateX(Math.PI / 2).translate(0, Y, 0.3), 0xffffff),
    tint(new THREE.SphereGeometry(R, 14, 10).scale(1, 0.95, 3.1).translate(0, Y - 0.05, 5.5), 0xffffff),
    tint(new THREE.CylinderGeometry(R, 0.22, 5.4, 14, 1, true).rotateX(Math.PI / 2).translate(0, Y + 0.18, -7.6).rotateX(0), 0xffffff),
  ];
  const accent: THREE.BufferGeometry[] = [];
  const fixed: THREE.BufferGeometry[] = [];
  for (const s of [1, -1]) {
    fixed.push(tint(new THREE.BoxGeometry(8.2, 0.18, 2.1).rotateY(s * 0.42).translate(s * 4.4, Y - 0.6, -1.4), 0xc9ced4));
    accent.push(tint(new THREE.BoxGeometry(0.12, 1.15, 0.8).translate(s * 8.15, Y - 0.05, -3.2), 0xffffff));
    fixed.push(tint(new THREE.CylinderGeometry(0.6, 0.52, 3.1, 12).rotateX(Math.PI / 2).translate(s * 1.75, Y + 0.45, -4.6), 0xd3d7dc));
    fixed.push(tint(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 12).rotateX(Math.PI / 2).translate(s * 1.75, Y + 0.45, -3.02), 0x1c1e22));
    accent.push(tint(new THREE.CylinderGeometry(0.62, 0.62, 0.35, 12, 1, true).rotateX(Math.PI / 2).translate(s * 1.75, Y + 0.45, -3.3), 0xffffff));
    fixed.push(tint(new THREE.BoxGeometry(3.6, 0.13, 1.3).rotateY(s * 0.4).translate(s * 1.8, Y + 3.95, -9.9), 0xd9dde1));
    accent.push(tint(new THREE.BoxGeometry(0.05, 0.22, 11).translate(s * (R - 0.015), Y - 0.25, 0.4), 0xffffff));
    for (let i = 0; i < 6; i++) fixed.push(tint(new THREE.BoxGeometry(0.05, 0.34, 0.5).translate(s * (R - 0.01), Y + 0.3, 3.4 - i * 1.15), 0x1a222c));
    fixed.push(tint(new THREE.CylinderGeometry(0.09, 0.09, 1.3, 6).translate(s * 1.5, 0.75, -0.9), 0x9aa0a8));
    fixed.push(tint(new THREE.CylinderGeometry(0.34, 0.34, 0.42, 10).rotateZ(Math.PI / 2).translate(s * 1.5, 0.34, -0.9), 0x141518));
  }
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-6.6, 0), new THREE.Vector2(-9.6, 0), new THREE.Vector2(-11.0, 3.4), new THREE.Vector2(-9.4, 3.4)]), { depth: 0.24, bevelEnabled: false });
  fin.rotateY(-Math.PI / 2);
  fin.translate(0.12, Y + R - 0.35, 0);
  accent.push(tint(fin, 0xffffff));
  fixed.push(tint(new THREE.BoxGeometry(1.25, 0.34, 0.8).rotateX(-0.45).translate(0, Y + 0.66, 7.0), 0x12161c));
  fixed.push(tint(new THREE.CylinderGeometry(0.07, 0.07, 1.0, 6).translate(0, 0.8, 6.2), 0x9aa0a8));
  fixed.push(tint(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 10).rotateZ(Math.PI / 2).translate(0, 0.28, 6.2), 0x141518));
  return { body: join(body), accent: join(accent), fixed: join(fixed) };
}

/** About 12.5 m from nose to tail, the rotor 10.7 m across (it stands still). */
export function helicopterGeometry(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [
    tint(new THREE.SphereGeometry(1, 16, 12).scale(1.15, 1.05, 2.3).translate(0, 1.75, 0.6), 0xb9bec6),
    tint(new THREE.SphereGeometry(1, 14, 10).scale(0.98, 0.72, 1.35).translate(0, 1.98, 1.75), 0x1b2633),
    tint(new THREE.BoxGeometry(1.5, 0.75, 2.6).translate(0, 2.75, -0.2), 0xc3c8cf),
    tint(new THREE.CylinderGeometry(0.2, 0.48, 4.8, 10).rotateX(Math.PI / 2).translate(0, 2.0, -3.7), 0x9298a1),
    tint(new THREE.TorusGeometry(0.72, 0.17, 8, 20).rotateY(Math.PI / 2).translate(0, 2.05, -6.6), 0x8d939c),
    tint(new THREE.BoxGeometry(0.14, 1.5, 0.9).rotateX(-0.4).translate(0, 3.2, -6.9), 0xb9bec6),
    tint(new THREE.BoxGeometry(0.16, 0.24, 0.9).translate(0, 3.05, -6.6), 0xb02a2e),
    tint(new THREE.BoxGeometry(2.6, 0.1, 0.55).translate(0, 2.0, -5.0), 0x9298a1),
    tint(new THREE.CylinderGeometry(0.11, 0.14, 0.6, 8).translate(0, 3.35, 0.2), 0x55595f),
  ];
  for (let i = 0; i < 3; i++) list.push(tint(new THREE.BoxGeometry(0.28, 0.05, 5.35).translate(0, 0, 2.7).rotateY((i * Math.PI * 2) / 3 + 0.5).translate(0, 3.65, 0.2), 0x2b2e33));
  for (let k = 0; k < 12; k++) list.push(tint(new THREE.BoxGeometry(0.06, 1.3, 0.04).translate(0, 0, 0).rotateX((k * Math.PI) / 12).translate(0, 2.05, -6.6), 0x2b2e33));
  for (const s of [1, -1]) {
    list.push(tint(new THREE.BoxGeometry(0.05, 0.14, 3.1).translate(s * 1.13, 1.72, 0.7), 0xb02a2e));
    list.push(tint(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 8).rotateX(Math.PI / 2).translate(s * 1.05, 0.08, 0.5), 0x3a3d42));
    for (const z of [-0.4, 1.4]) list.push(tint(new THREE.CylinderGeometry(0.055, 0.055, 1.1, 6).rotateZ(s * 0.42).translate(s * 0.82, 0.55, z), 0x3a3d42));
  }
  return join(list);
}
