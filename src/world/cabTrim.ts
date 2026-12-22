// What makes a cab a cab, on the car Lou drives (vehicles.ts) and so on its close-up copy in traffic (nearModels.ts): the company and the
// number painted on it. The company and the number are invented, and there is no telephone number.
import * as THREE from 'three';
import { strokes } from './strokeFont.ts';

export const CAB_NAME = ['SAGE', 'CAB'] as const, CAB_NUMBER = '214';

/** The triangles of `paint` that lie behind the rectangle [u] x [v] about `mid`: the only ones a stroke of the writing can land on. */
function under(paint: THREE.BufferGeometry[], mid: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3, u: [number, number], v: [number, number]): THREE.BufferGeometry {
  const kept: number[] = [];
  const corner = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], rel = new THREE.Vector3();
  for (const g of paint) {
    const pos = g.attributes.position, index = g.index, n = index ? index.count : pos.count;
    for (let i = 0; i + 2 < n; i += 3) {
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (let k = 0; k < 3; k++) {
        rel.subVectors(corner[k].fromBufferAttribute(pos, index ? index.getX(i + k) : i + k), mid);
        const a = rel.dot(right), b = rel.dot(up);
        u0 = Math.min(u0, a); u1 = Math.max(u1, a); v0 = Math.min(v0, b); v1 = Math.max(v1, b);
      }
      if (u1 < u[0] || u0 > u[1] || v1 < v[0] || v0 > v[1]) continue;
      for (const c of corner) kept.push(c.x, c.y, c.z);
    }
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(kept, 3));
}

/**
 * The writing for a body whose painted skin is `paint` and which is `length` long, facing +z: the company over two lines on each front
 * door, the number on each back door and front fender, across the hood and on the tailgate. Each stroke is a narrow ribbon laid on the skin, a hair proud.
 */
export function cabWriting(paint: THREE.BufferGeometry[], length: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const ray = new THREE.Raycaster(), material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
  /** `text` centred on `mid`, running along `right`, its top toward `up`; letters w wide and h tall. */
  const write = (text: string, mid: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3, w: number, h: number): void => {
    const face = new THREE.Vector3().crossVectors(right, up).normalize(), thick = h * 0.17;
    const lines = strokes(text, w, h);
    const us = lines.flatMap(([ax, , bx]) => [ax, bx]), vs = lines.flatMap(([, ay, , by]) => [ay, by]);
    const skin = new THREE.Mesh(under(paint, mid, right, up, [Math.min(...us) - thick, Math.max(...us) + thick], [Math.min(...vs) - thick, Math.max(...vs) + thick]), material);
    const on = (u: number, v: number): THREE.Vector3 => {
      const p = mid.clone().addScaledVector(right, u).addScaledVector(up, v);
      ray.set(p.clone().addScaledVector(face, 1.5), face.clone().negate());
      const hit = ray.intersectObject(skin, false)[0];
      return (hit ? hit.point : p).clone().addScaledVector(face, 0.008);
    };
    for (const [ax, ay, bx, by] of lines) {
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const du = (bx - ax) / len, dv = (by - ay) / len, t = thick / 2;
      const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
      for (let i = 0; i <= 4; i++) {
        const s = -t + ((len + thick) * i) / 4;
        for (const side of [1, -1]) {
          const p = on(ax + du * s - dv * t * side, ay + dv * s + du * t * side);
          pos.push(p.x, p.y, p.z);
          nor.push(face.x, face.y, face.z);
          uv.push(0, 0);
        }
      }
      for (let i = 0; i < 4; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      out.push(g);
    }
    skin.geometry.dispose();
  };
  for (const k of [1, -1]) {
    const right = V(0, 0, -k), up = V(0, 1, 0); // read from outside, on both sides
    CAB_NAME.forEach((word, i) => write(word, V(k * 1.1, 0.74 - i * 0.19, 0.42), right, up, 0.105, 0.15));
    write(CAB_NUMBER, V(k * 1.1, 0.66, -0.66), right, up, 0.11, 0.17);
  }
  write(CAB_NUMBER, V(0, 1.2, 1.66), V(1, 0, 0), V(0, 0, -1), 0.2, 0.3); // across the hood
  write(CAB_NUMBER, V(0, 0.675, -length / 2 - 0.1), V(-1, 0, 0), V(0, 1, 0), 0.1, 0.14); // on the hatch, under the plate
  for (const k of [1, -1]) write(CAB_NUMBER, V(k * 1.1, 0.83, 1.8), V(0, 0, -k), V(0, 1, 0), 0.055, 0.085); // and on each front fender
  material.dispose();
  return out;
}

/** How far out the skin is at (x, y), seen from in front (face 1) or from behind (face -1). */
export function skinZ(paint: THREE.BufferGeometry[], length: number): (x: number, y: number, face: 1 | -1) => number {
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const skin = paint.map((g) => new THREE.Mesh(g, material));
  const ray = new THREE.Raycaster(), from = new THREE.Vector3(), along = new THREE.Vector3();
  return (x, y, face) => {
    ray.set(from.set(x, y, face * (length / 2 + 1)), along.set(0, 0, -face));
    const hit = ray.intersectObjects(skin, false)[0];
    return hit ? hit.point.z : face * (length / 2 - 0.06);
  };
}

/**
 * A panel lying on the nose or the tail (a lamp, a grille, a bumper): `columns` of [x, bottom, top] from left to right in x, each drawn
 * onto the skin and `proud` of it. `uv` is the one point of the lamp atlas it takes its colour from.
 */
export function patch(at: ReturnType<typeof skinZ>, face: 1 | -1, columns: Array<[number, number, number]>, proud: number, uv: [number, number] = [0, 0]): THREE.BufferGeometry {
  const ROWS = 3, cols = [...columns].sort((a, b) => a[0] - b[0]);
  const pos: number[] = [], uvs: number[] = [], idx: number[] = [];
  for (const [x, y0, y1] of cols) {
    for (let r = 0; r <= ROWS; r++) {
      const y = y0 + ((y1 - y0) * r) / ROWS;
      pos.push(x, y, at(x, y, face) + face * proud);
      uvs.push(uv[0], uv[1]);
    }
  }
  for (let c = 0; c + 1 < cols.length; c++) {
    for (let r = 0; r < ROWS; r++) {
      const a = c * (ROWS + 1) + r, b = a + ROWS + 1;
      if (face > 0) idx.push(a, b, a + 1, b, b + 1, a + 1);
      else idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
