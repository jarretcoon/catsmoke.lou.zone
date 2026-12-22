// The Statue of Liberty on the corner of the Boulevard and Tropicana: 150 ft (46 m) with its pedestal, standing where the map
// draws it, facing south-east across the crossing. The figure is modelled: a face, the seven rays, a robe in folds, the raised
// torch and the tablet.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, glowing, solid, canvasTexture } from './heroNynyKit.ts';

const X = -78.5;
const Z = 1509.5;
const PLINTH = 17;
/** Turns the figure (built facing +z) to look out to the south-east. */
const YAW = Math.atan2(1, 0.75);

/** The robe: a tube of changing oval sections, pleated by a ripple that twists as it climbs. */
function robe(): THREE.BufferGeometry {
  // height above the feet, half width, half depth, how deep the folds are
  const rows: ReadonlyArray<readonly [number, number, number, number]> = [
    [0, 4, 3.6, 0.13],
    [1.6, 3.5, 3.2, 0.14],
    [5, 2.95, 2.6, 0.13],
    [8.5, 2.7, 2.3, 0.11],
    [11.5, 2.75, 2.2, 0.1],
    [13.6, 2.7, 2.05, 0.08],
    [15.6, 2.45, 1.85, 0.06],
    [17.6, 2.85, 1.95, 0.08],
    [19.4, 3, 1.8, 0.07],
    [20.5, 2.3, 1.5, 0.04],
    [21.2, 1.1, 1.05, 0],
    [22.2, 0.8, 0.8, 0],
  ];
  const AROUND = 64;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let r = 0; r < rows.length; r++) {
    const [y, rx, rz, fold] = rows[r];
    for (let i = 0; i <= AROUND; i++) {
      const a = (i / AROUND) * Math.PI * 2;
      const ripple = 1 + fold * (Math.sin(a * 13 + y * 0.34) * 0.6 + Math.sin(a * 7 - y * 0.55) * 0.4);
      pos.push(Math.sin(a) * rx * ripple, y, Math.cos(a) * rz * ripple);
      uv.push(i / AROUND, y / 22.2);
    }
  }
  for (let r = 0; r + 1 < rows.length; r++) {
    for (let i = 0; i < AROUND; i++) {
      const p = r * (AROUND + 1) + i;
      const q = p + AROUND + 1;
      idx.push(p, p + 1, q + 1, p, q + 1, q);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The head: one smooth surface pushed into a brow, eye sockets, a straight nose, lips and a chin. */
function head(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1.2, 72, 56);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const bump = (u: number, v: number, cu: number, cv: number, su: number, sv: number) => Math.exp(-(((u - cu) / su) ** 2) - ((v - cv) / sv) ** 2);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) * 0.93;
    const y = p.getY(i) * 1.18;
    let z = p.getZ(i) * 0.98;
    x *= 1 - 0.22 * Math.max(0, -y / 1.42) ** 1.6; // the jaw narrows
    if (z > 0) {
      const u = x;
      const v = y;
      const ramp = THREE.MathUtils.clamp((0.28 - v) / 0.6, 0, 1); // the nose rises from the brow to its tip
      let d = 0.3 * ramp * Math.exp(-((u / 0.13) ** 2)) * Math.exp(-((Math.min(0, v + 0.32) / 0.07) ** 2));
      d += 0.07 * (bump(u, v, 0.15, -0.3, 0.09, 0.08) + bump(u, v, -0.15, -0.3, 0.09, 0.08)); // nostrils
      d += 0.11 * Math.exp(-(((v - 0.3) / 0.1) ** 2)) * THREE.MathUtils.clamp((0.85 - Math.abs(u)) / 0.3, 0, 1); // brow
      d -= 0.15 * (bump(u, v, 0.4, 0.05, 0.23, 0.14) + bump(u, v, -0.4, 0.05, 0.23, 0.14)); // sockets
      d += 0.07 * (bump(u, v, 0.4, 0.04, 0.13, 0.08) + bump(u, v, -0.4, 0.04, 0.13, 0.08)); // eyeballs
      d += 0.06 * (bump(u, v, 0.55, -0.25, 0.28, 0.25) + bump(u, v, -0.55, -0.25, 0.28, 0.25)); // cheekbones
      d += 0.12 * bump(u, v, 0, -0.57, 0.27, 0.06) + 0.1 * bump(u, v, 0, -0.75, 0.22, 0.065) - 0.05 * bump(u, v, 0, -0.66, 0.3, 0.03); // lips
      d += 0.13 * bump(u, v, 0, -1.05, 0.3, 0.17); // chin
      z += d;
    }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

/** The mantle: an open sheet wrapped round the body from the left shoulder to the right knee, rippled along the slant. */
function mantle(): THREE.BufferGeometry {
  const ALONG = 40;
  const DOWN = 30;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  // the body's half width and depth by height, to lie just outside the robe
  const rows = [
    [5, 2.95, 2.6],
    [8.5, 2.7, 2.3],
    [11.5, 2.75, 2.2],
    [13.6, 2.7, 2.05],
    [15.6, 2.45, 1.85],
    [17.6, 2.85, 1.95],
    [19.4, 3, 1.8],
    [20.6, 2.3, 1.5],
  ];
  const at = (y: number, k: 1 | 2) => {
    let i = 0;
    while (i + 2 < rows.length && rows[i + 1][0] < y) i++;
    const t = THREE.MathUtils.clamp((y - rows[i][0]) / (rows[i + 1][0] - rows[i][0]), 0, 1);
    return THREE.MathUtils.lerp(rows[i][k], rows[i + 1][k], t);
  };
  for (let j = 0; j <= DOWN; j++) {
    const t = j / DOWN;
    for (let i = 0; i <= ALONG; i++) {
      const s = i / ALONG;
      const a = THREE.MathUtils.lerp(-1.9, 2.5, s); // from behind the right hip round the front to behind the left shoulder
      const high = THREE.MathUtils.lerp(13.2, 20.6, s ** 0.8);
      const low = THREE.MathUtils.lerp(5.4, 14.6, s);
      const y = THREE.MathUtils.lerp(high, low, t);
      const fold = 1.17 + 0.022 * Math.sin(t * 17 + s * 5) + 0.012 * Math.sin(t * 7 - s * 13);
      pos.push(Math.sin(a) * at(y, 1) * fold, y, Math.cos(a) * at(y, 2) * fold);
      uv.push(s, t);
    }
  }
  for (let j = 0; j < DOWN; j++) {
    for (let i = 0; i < ALONG; i++) {
      const p = j * (ALONG + 1) + i;
      const q = p + ALONG + 1;
      idx.push(p, q, q + 1, p, q + 1, p + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildLiberty(b: DistrictBuilder, y0: number): void {
  const granite = glowing(b, 0x8f8a80, 0xd8c8a8, 0.22);
  const graniteDark = solid(b, 0x6f6a62, 0.9);
  // the copy on the Strip is a pale sea green, floodlit white after dark
  const copper = glowing(b, 0xaecbbd, 0xcfe8da, 0.42, 0);
  const copperShade = glowing(b, 0x7d9e90, 0x9fc4b2, 0.3, 0);
  const gilt = glowing(b, 0xd8b044, 0xffc23a, 1.2, 0.05);
  const dark = solid(b, 0x33423c, 0.8);

  // ---- the pedestal -------------------------------------------------------------------------------------------------------------
  const block = (m: THREE.Material, w: number, y: number, h: number, d = w) => {
    b.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), X, y0 + y + h / 2, Z);
  };
  block(graniteDark, 12, 0, 1.2);
  block(granite, 11, 1.2, 2.4);
  block(graniteDark, 10, 3.6, 0.6);
  block(granite, 8.6, 4.2, 8);
  block(graniteDark, 9.8, 12.2, 0.9);
  block(granite, 8, 13.1, 2.4);
  block(graniteDark, 9, 15.5, 0.6);
  block(granite, 7.4, 16.1, PLINTH - 16.1);
  for (let f = 0; f < 4; f++) {
    const a = (f * Math.PI) / 2;
    for (let i = -2; i <= 2; i++) {
      // the pilasters round the shaft
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.75, 7.6, 0.45), granite);
      m.position.set(X + Math.sin(a) * 4.45 + Math.cos(a) * i * 1.7, y0 + 8.2, Z + Math.cos(a) * 4.45 - Math.sin(a) * i * 1.7);
      m.rotation.y = a;
      b.add(m);
    }
  }
  b.collider(X - 6, X + 6, Z - 6, Z + 6, y0, y0 + PLINTH, true);

  // ---- the figure, in its own frame (faces +z; its right hand is at -x) -----------------------------------------------------------
  const figure = new THREE.Group();
  figure.position.set(X, y0 + PLINTH, Z);
  figure.rotation.y = YAW;
  b.add(figure);
  const put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): THREE.Mesh => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    figure.add(mesh);
    return mesh;
  };
  const limb = (m: THREE.Material, from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number) => {
    const d = to.clone().sub(from);
    const mesh = put(new THREE.CylinderGeometry(r1, r0, d.length(), 14), m, (from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    put(new THREE.SphereGeometry(r1, 12, 8), m, to.x, to.y, to.z);
  };
  put(robe(), copper, 0, 0, 0);
  // the mantle: a second layer of cloth over the left shoulder, falling in slanting folds to the right knee
  put(mantle(), copperShade, 0, 0, 0);

  // head and face
  const hy = 23.5;
  put(new THREE.CylinderGeometry(0.62, 0.72, 1.3, 14), copper, 0, 22.3, 0.05);
  put(head(), copper, 0, hy, 0.12);
  for (const s of [-1, 1]) {
    put(new THREE.SphereGeometry(0.11, 10, 8), dark, s * 0.4, hy + 0.05, 1.2).scale.set(1.5, 0.55, 0.45); // the pupils in their sockets
    put(new THREE.TorusGeometry(0.22, 0.045, 6, 12, Math.PI), copper, s * 0.4, hy + 0.05, 1.2).scale.set(1, 0.62, 1); // upper lids
  }
  put(new THREE.BoxGeometry(0.5, 0.045, 0.1), dark, 0, hy - 0.66, 1.21); // between the lips

  // hair: waves down both sides and a knot behind
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) put(new THREE.TorusGeometry(0.34, 0.2, 8, 12), copperShade, s * (1.02 + i * 0.05), hy + 0.42 - i * 0.42, 0.38 - i * 0.16, 0, s * 1.2, 0);
  }
  put(new THREE.SphereGeometry(0.85, 12, 10), copperShade, 0, hy - 0.1, -0.86);
  put(new THREE.SphereGeometry(1.24, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), copperShade, 0, hy + 0.34, 0.02);
  // the crown: a windowed band and seven rays
  put(new THREE.CylinderGeometry(1.22, 1.28, 0.55, 24, 1, true), copper, 0, hy + 0.98, 0.08);
  for (let i = -5; i <= 5; i++) put(new THREE.BoxGeometry(0.16, 0.26, 0.1), gilt, Math.sin(i * 0.26) * 1.27, hy + 0.98, Math.cos(i * 0.26) * 1.27 + 0.08, 0, i * 0.26, 0);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.45;
    const dir = new THREE.Vector3(Math.sin(a), 0.72 - Math.abs(i) * 0.06, Math.cos(a) * 0.55).normalize();
    const ray = put(new THREE.ConeGeometry(0.2, 2.2, 6), copper, 0, 0, 0);
    ray.position.set(0, hy + 1.1, 0.1).addScaledVector(dir, 2.05);
    ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }

  // the raised right arm and the torch
  const shoulder = new THREE.Vector3(-2.1, 19.8, 0.1);
  const elbow = new THREE.Vector3(-3, 23.3, 0.35);
  const hand = new THREE.Vector3(-2.75, 26.6, 0.55);
  limb(copper, shoulder, elbow, 1.05, 0.66);
  limb(copper, elbow, hand, 0.66, 0.38);
  put(new THREE.TorusGeometry(0.66, 0.26, 8, 16), copperShade, -2.62, 22, 0.25, Math.PI / 2 - 0.2); // the sleeve's hem
  put(new THREE.SphereGeometry(0.55, 10, 8), copper, hand.x, hand.y + 0.2, hand.z);
  put(new THREE.CylinderGeometry(0.34, 0.22, 2.2, 10), copperShade, hand.x, hand.y + 0.8, hand.z);
  put(new THREE.CylinderGeometry(1.05, 0.45, 0.7, 14), copper, hand.x, hand.y + 2.05, hand.z);
  put(new THREE.TorusGeometry(1.02, 0.12, 6, 20), copperShade, hand.x, hand.y + 2.45, hand.z, Math.PI / 2);
  put(new THREE.SphereGeometry(0.55, 12, 10), gilt, hand.x, hand.y + 2.8, hand.z).scale.set(1, 1.3, 1);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047;
    put(new THREE.ConeGeometry(0.24, 1.1, 5), gilt, hand.x + Math.sin(a) * 0.34, hand.y + 3.3 + (i % 2) * 0.25, hand.z + Math.cos(a) * 0.34, Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3);
  }

  // the left arm and the tablet
  limb(copper, new THREE.Vector3(2.3, 19.4, 0), new THREE.Vector3(3, 15.6, 0.3), 0.85, 0.6);
  limb(copper, new THREE.Vector3(3, 15.6, 0.3), new THREE.Vector3(2.5, 14.9, 1.75), 0.6, 0.36);
  const stone = canvasTexture(b, 128, 200, (c) => {
    c.fillStyle = '#a9c6b8';
    c.fillRect(0, 0, 128, 200);
    c.strokeStyle = '#6f8f82';
    c.lineWidth = 6;
    c.strokeRect(6, 6, 116, 188);
    c.fillStyle = '#3f5a50';
    c.font = 'bold 26px "Times New Roman", serif';
    c.textAlign = 'center';
    for (const [i, line] of ['JULY', 'IV', 'MDCC', 'LXXVI'].entries()) c.fillText(line, 64, 60 + i * 36);
  });
  const face = b.res.material(new THREE.MeshStandardMaterial({ map: stone, emissive: 0xffffff, emissiveMap: stone, emissiveIntensity: 0, roughness: 0.7 }));
  b.nightGlow(face, 0, 0.3);
  const tablet = new THREE.Group();
  tablet.position.set(2.6, 16.9, 2.15);
  tablet.rotation.set(-0.12, 0.32, -0.3);
  figure.add(tablet);
  tablet.add(new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.9, 0.45), copper));
  const words = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.7), face);
  words.position.z = 0.24;
  tablet.add(words);
  // toes under the hem
  for (const s of [-1, 1]) put(new THREE.SphereGeometry(0.6, 10, 8), copperShade, s * 1.3, 0.25, 3.4).scale.set(1, 0.5, 1.4);

  // the floodlights at its foot
  const lamps = new Pile();
  const lens = glowing(b, 0x404448, 0xeef6ff, 2.4);
  for (const [dx, dz] of [
    [8, 2],
    [6, 7],
    [1, 8.5],
  ] as const) {
    lamps.add(new THREE.BoxGeometry(0.9, 0.4, 0.9), X + dx, y0 + 0.25, Z + dz);
    b.light(0xe8f4ff, 26, 36, X + dx * 0.9, y0 + PLINTH + 5, Z + dz * 0.9, 0);
  }
  lamps.mesh(b, lens);
}
