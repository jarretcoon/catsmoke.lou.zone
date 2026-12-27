// The airliners on the true-size map (airport.district.ts): a single-aisle jet (a 737's size), parked at the gates, Southwest's blue with its red and
// yellow belly at the C gates, and two in the air over the field, one landing and one taking off. No names or badges are painted on any.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Airliner, AirportData, Pt } from './airportPlan.ts';

interface Livery {
  body: number;
  belly: number;
  tail: number;
  stripe: number;
}
const LIVERIES: readonly Livery[] = [
  { body: 0x2e4ea8, belly: 0xc8202f, tail: 0x2e4ea8, stripe: 0xf5b82e },
  { body: 0xf0f0ee, belly: 0xd7d8da, tail: 0x1f2f52, stripe: 0x8c1f24 },
  { body: 0xf0f0ee, belly: 0xd7d8da, tail: 0x8c1f24, stripe: 0x1f2f52 },
  { body: 0xf0f0ee, belly: 0xcfd2d6, tail: 0x17726f, stripe: 0x17726f },
  { body: 0xe9eaec, belly: 0x9aa0a8, tail: 0x3a4a78, stripe: 0x9aa0a8 },
];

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

/** A flat shape of (x, z) points, `t` thick, its underside at y. */
function slab(points: readonly [number, number][], y: number, t: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z))), { depth: t, bevelEnabled: false });
  g.rotateX(Math.PI / 2);
  g.translate(0, y + t, 0);
  return g;
}

/** The nose wheel at the origin, the nose towards +z, wheels on y = 0. */
function airliner(l: Livery): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const along = (g: THREE.BufferGeometry, y: number, z: number, x = 0): THREE.BufferGeometry => g.rotateX(Math.PI / 2).translate(x, y, z);
  // the fuselage: the upper half one colour, the lower another
  parts.push(tint(along(new THREE.CylinderGeometry(1.9, 1.9, 27, 14, 1, true, Math.PI / 2, Math.PI), 3.5, -13.5), l.body));
  parts.push(tint(along(new THREE.CylinderGeometry(1.9, 1.9, 27, 14, 1, true, -Math.PI / 2, Math.PI), 3.5, -13.5), l.belly));
  parts.push(tint(new THREE.SphereGeometry(1.9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 2.1).translate(0, 3.5, 0), l.body));
  // the tail cone, its top nearly level and its belly swept up
  const tail = along(new THREE.CylinderGeometry(1.9, 0.35, 10, 14), 3.5, -32);
  const at = tail.getAttribute('position');
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + (-27 - at.getZ(i)) * 0.125);
  tail.computeVertexNormals();
  parts.push(tint(tail, l.body));
  parts.push(tint(new THREE.BoxGeometry(3.86, 0.32, 27).translate(0, 3.3, -13.5), l.stripe));
  // the windscreen, lying on the nose, with its middle post
  for (const s of [-1, 1]) parts.push(tint(new THREE.SphereGeometry(1.925, 5, 3, Math.PI * 1.5 + (s > 0 ? 0.03 : -0.93), 0.9, 0.62, 0.3).rotateX(Math.PI / 2).scale(1, 1, 2.1).translate(0, 3.5, 0), 0x10161e));
  // a window to every row, and the doors: outlines on the skin, the two over the wing smaller
  const skinAt = (y: number): number => Math.sqrt(1.9 * 1.9 - (y - 3.5) ** 2) + 0.012;
  const lean = (y: number): number => Math.asin((y - 3.5) / 1.9);
  for (const s of [-1, 1]) {
    const pane = (w: number, h: number, y: number, z: number, hex: number, out = 0): void => {
      parts.push(tint(new THREE.PlaneGeometry(w, h).rotateX(-lean(y)).rotateY((s * Math.PI) / 2).translate(s * (skinAt(y) + out), y, z), hex));
    };
    for (let i = 0; i < 38; i++) if (i !== 1) pane(0.26, 0.36, 4.12, -1.9 - i * 0.66, 0x1b2430);
    for (const [z, h, w] of [[-1.15, 1.5, 0.9], [-26.4, 1.5, 0.82], [-12.9, 0.95, 0.6], [-13.9, 0.95, 0.6]] as const) {
      const y = h > 1 ? 3.72 : 4.12;
      for (const e of [-1, 1]) pane(0.05, h, y, z + (e * w) / 2, 0x7c848c, 0.02);
      for (const e of [-1, 1]) pane(w, 0.05, y + (e * h) / 2, z, 0x7c848c, 0.02);
    }
    // the winglet
    parts.push(tint(new THREE.BoxGeometry(0.12, 2.1, 1.1).rotateX(0.35).rotateZ(-s * 0.18).translate(s * 18.05, 3.8, -22.5), l.tail));
  }
  for (const s of [-1, 1]) {
    parts.push(tint(slab([[s * 1.6, -10], [s * 17.9, -21], [s * 17.9, -23], [s * 1.6, -18]], 2.6, 0.35), 0xb9bec4));
    parts.push(tint(slab([[s * 0.8, -30], [s * 7, -35.5], [s * 7, -37], [s * 0.8, -34.5]], 4.2, 0.2), 0xb9bec4));
    parts.push(tint(along(new THREE.CylinderGeometry(1.1, 0.85, 4, 12), 1.8, -12.5, s * 5.7), l.body));
    parts.push(tint(along(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 12), 1.8, -10.4, s * 5.7), 0x1b1d20));
    parts.push(tint(new THREE.BoxGeometry(0.5, 1.6, 0.8).translate(s * 2.6, 0.8, -15.5), 0x2a2d31));
  }
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape([[-27.5, 5], [-33.5, 12.6], [-36.5, 12.6], [-35.5, 5]].map(([z, y]) => new THREE.Vector2(z, y))), { depth: 0.3, bevelEnabled: false });
  parts.push(tint(fin.rotateY(-Math.PI / 2).translate(0.15, 0, 0), l.tail));
  // two bands swept across the fin
  for (const [y, h, hex] of [[9.3, 0.7, l.stripe], [8.2, 0.34, l.belly]] as const) {
    const z = (up: number): [number, number] => [-27.5 - (up - 5) * 0.79, -35.5 - (up - 5) * 0.132];
    const [a, c] = [z(y), z(y + h)];
    const band = new THREE.ExtrudeGeometry(new THREE.Shape([[a[0] - 0.05, y], [c[0] - 0.05, y + h], [c[1] + 0.05, y + h], [a[1] + 0.05, y]].map(([q, up]) => new THREE.Vector2(q, up))), { depth: 0.33, bevelEnabled: false });
    parts.push(tint(band.rotateY(-Math.PI / 2).translate(0.165, 0, 0), hex));
  }
  parts.push(tint(new THREE.BoxGeometry(0.35, 1.7, 0.6).translate(0, 0.85, 0), 0x2a2d31));
  const g = mergeGeometries(parts, false) as THREE.BufferGeometry;
  for (const p of parts) p.dispose();
  return g;
}

const skin = (b: DistrictBuilder): THREE.MeshStandardMaterial => b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide }));

export function parkAirliners(b: DistrictBuilder, list: readonly Airliner[], origin: Pt): void {
  const m = skin(b);
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  LIVERIES.forEach((livery, paint) => {
    const mine = list.filter((p) => p.paint === paint);
    if (!mine.length) return;
    const mesh = new THREE.InstancedMesh(b.res.geometry(airliner(livery)), m, mine.length);
    mine.forEach((p, i) => {
      q.setFromAxisAngle(up, Math.atan2(p.dx, p.dz));
      mesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(p.x - origin[0], 0, p.z - origin[1]), q, new THREE.Vector3(1, 1, 1)));
    });
    mesh.name = 'airport/airliners';
    mesh.castShadow = true;
    mesh.computeBoundingSphere();
    b.add(mesh);
  });
  for (const p of list) {
    for (const d of [0, 8, 16, 24, 31]) {
      const [x, z] = [p.x - p.dx * d - origin[0], p.z - p.dz * d - origin[1]];
      b.collider(x - 2, x + 2, z - 2, z + 2, 0, 5.4, true);
    }
  }
}

const LOOP_S = 100;
/** One lands from the east on 26 and one leaves to the east from 08, over and over by the game's clock. */
export function flyAirliners(b: DistrictBuilder, runways: AirportData['runways'], origin: Pt): void {
  const east = runways.filter((r) => r.ends[0].startsWith('08'));
  if (east.length < 1) return;
  const m = skin(b);
  const planes = [airliner(LIVERIES[0]), airliner(LIVERIES[1])].map((g) => {
    const mesh = new THREE.Mesh(b.res.geometry(g), m);
    mesh.name = 'airport/flight';
    mesh.userData.dynamic = true;
    mesh.rotation.order = 'YXZ';
    b.add(mesh);
    return mesh;
  });
  b.every((_dt, t) => {
    planes.forEach((mesh, i) => {
      const r = east[i % east.length];
      const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
      const [dx, dz] = [(r.b[0] - r.a[0]) / len, (r.b[1] - r.a[1]) / len];
      const u = ((t + i * 47) % LOOP_S) / LOOP_S;
      let s: number; // metres east of the west end
      let y = 0;
      let pitch = 0;
      const landing = i === 0;
      if (landing) {
        // down the glide from 2.4 km out, then roll to a walk
        if (u < 0.55) {
          s = len + 2400 - (u / 0.55) * 2700;
          y = Math.max(0, (s - (len - 300)) * 0.063);
          pitch = -0.03;
        } else {
          const k = (u - 0.55) / 0.45;
          s = len - 300 - (len - 500) * (1 - (1 - k) * (1 - k));
        }
      } else {
        const k = Math.max(0, (u - 0.2) / 0.8);
        s = 60 + k * k * (len + 3200);
        y = Math.max(0, (s - len * 0.6) * 0.14);
        pitch = y > 0 ? -0.14 : 0;
      }
      mesh.position.set(r.a[0] + dx * s - origin[0], y, r.a[1] + dz * s - origin[1]);
      mesh.rotation.y = Math.atan2(landing ? -dx : dx, landing ? -dz : dz);
      mesh.rotation.x = pitch;
    });
  });
}
