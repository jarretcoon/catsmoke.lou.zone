// The two ends of the closed Boulevard on New Year's Eve (realMap/streetParty.ts): orange and white water barriers across every lane, with a ROAD CLOSED board and a blinking lamp on each second one.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Gate } from '../realMap/streetParty.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { signMeshes } from '../world/buildingKit.ts';

type Sign = Parameters<typeof signMeshes>[0][number];
const LONG = 1.55, TALL = 1.02;

/** One barrier across its own x, its foot at 0: wide below, narrow above, two feet, a lifting slot. */
export function barrier(color: number): THREE.BufferGeometry {
  const c = new THREE.Color(color), parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, x: number, y: number, z: number, k = 1): void => {
    g.translate(x, y, z);
    const n = g.attributes.position.count, rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) rgb.set([c.r * k, c.g * k, c.b * k], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    parts.push(g);
  };
  const body = new THREE.BoxGeometry(LONG, TALL - 0.08, 0.46), p = body.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setZ(i, p.getZ(i) * 0.42);
  body.computeVertexNormals();
  add(body, 0, (TALL - 0.08) / 2 + 0.08, 0);
  for (const x of [-0.5, 0.5]) add(new THREE.BoxGeometry(0.34, 0.08, 0.52), x, 0.04, 0, 0.7);
  add(new THREE.BoxGeometry(LONG * 0.62, 0.1, 0.36), 0, 0.42, 0, 0.55);
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 8), 0.45, TALL + 0.02, 0, 0.5);
  return mergeGeometries(parts, false)!;
}

/** Puts them up (`cx`, `cz`: the middle of the district). */
export function plantGates(b: DistrictBuilder, gates: readonly Gate[], cx: number, cz: number): void {
  if (!gates.length) return;
  const geo: THREE.BufferGeometry[] = [], signs: Sign[] = [], lamps: THREE.BufferGeometry[] = [];
  gates.forEach((g, i) => {
    const yaw = Math.atan2(g.dx, g.dz), ax = Math.cos(yaw), az = -Math.sin(yaw), n = Math.max(2, Math.round((g.width + 0.3) / (LONG + 0.05)));
    for (let k = 0; k < n; k++) {
      const u = (k - (n - 1) / 2) * (LONG + 0.05), x = g.x - cx + ax * u - g.dx * 1.2, z = g.z - cz + az * u - g.dz * 1.2;
      geo.push(barrier((k + i) % 2 ? 0xf2f2ee : 0xff6a1a).rotateY(yaw).translate(x, g.y, z));
      if ((k + i) % 2) lamps.push(new THREE.SphereGeometry(0.085, 8, 6).translate(x - ax * 0.45, g.y + TALL + 0.09, z - az * 0.45));
      const hx = (Math.abs(ax) * LONG + Math.abs(g.dx) * 0.46) / 2, hz = (Math.abs(az) * LONG + Math.abs(g.dz) * 0.46) / 2;
      b.collider(x - hx, x + hx, z - hz, z + hz, g.y, g.y + TALL, true).inLane = true;
    }
    if (i % 2 === 0) signs.push({ art: 'text:ff7a1e:14100a:ROAD/CLOSED', x: g.x - cx - g.dx * 0.86, y: g.y + 0.62, z: g.z - cz - g.dz * 0.86, nx: g.dx, nz: g.dz, w: 1.1, h: 0.62, sides: 1, glow: 0.3 } as Sign);
  });
  const mesh = new THREE.Mesh(b.res.geometry(mergeGeometries(geo, false)!), b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })));
  mesh.name = 'party barriers';
  mesh.userData.road = true; // (they stand in the lanes on purpose: laneOpenings.ts)
  mesh.castShadow = true;
  b.add(mesh);
  if (lamps.length) {
    const amber = b.res.material(new THREE.MeshBasicMaterial({ color: 0xffa21f }));
    const l = new THREE.Mesh(b.res.geometry(mergeGeometries(lamps, false)!), amber);
    l.name = 'party barrier lamps';
    l.userData.road = true;
    b.add(l);
    b.every((_dt, t) => (l.visible = t % 1.2 < 0.7));
  }
  const boards = signMeshes(signs, b.res);
  for (const m of boards.meshes) b.add(m);
  for (const { material, glow } of boards.glowing) b.nightGlow(material, 0, glow);
}
