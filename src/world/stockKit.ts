import * as THREE from 'three';
import { Kit } from './interiorKit';

/*
 * Small things that stand somewhere a hundred times over (goods on shelves, clothes on a rail, laths, leaves): each shape is in memory once, and a thing is only
 * where it is and its colour. A kit makes every one of them again corner by corner, which is right for a counter and dear for four thousand scarves.
 */
interface Pile {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  at: THREE.Matrix4[];
  colors: number[];
}

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1);

export class Stock {
  private readonly shapes = new Map<string, THREE.BufferGeometry>();
  private readonly piles = new Map<string, Pile>();

  /** `cell`: how many metres of x go into one mesh, so what is out of the picture is not drawn. */
  constructor(private readonly cell = 45) {}

  private shape(name: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
    let g = this.shapes.get(name);
    if (!g) {
      g = make();
      const n = g.getAttribute('position').count;
      if (!g.getAttribute('color')) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      this.shapes.set(name, g);
    }
    return g;
  }
  private put(name: string, make: () => THREE.BufferGeometry, mat: THREE.Material, color: number, m: THREE.Matrix4): void {
    const key = `${name}|${mat.uuid}|${Math.floor(m.elements[12] / this.cell)}`;
    let p = this.piles.get(key);
    if (!p) this.piles.set(key, (p = { geo: this.shape(name, make), mat, at: [], colors: [] }));
    p.at.push(m);
    p.colors.push(color);
  }
  /** One more of the shape `name`, at (x, y, z) of the frame `k` is in; `make` is asked for it once. */
  add(k: Kit, name: string, make: () => THREE.BufferGeometry, mat: THREE.Material, color: number, x: number, y: number, z: number, scale: readonly [number, number, number] | number = 1, ry = 0, rx = 0, rz = 0): void {
    _q.setFromEuler(_e.set(rx, k.worldRot(ry), rz, 'YXZ'));
    if (typeof scale === 'number') _s.setScalar(scale);
    else _s.set(...scale);
    this.put(name, make, mat, color, new THREE.Matrix4().compose(k.world(x, y, z, _p), _q, _s));
  }
  /** The kit's own box, in the same words. */
  box(k: Kit, mat: THREE.Material, color: number, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, rx = 0, rz = 0): void {
    this.add(k, 'box', () => new THREE.BoxGeometry(1, 1, 1), mat, color, x, y, z, [w, h, d], ry, rx, rz);
  }
  /** A square beam from `a` to `b` (both in the world's own metres): `w` wide, `h` high. */
  beam(mat: THREE.Material, color: number, a: readonly [number, number, number], b: readonly [number, number, number], w: number, h: number): void {
    _z.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const long = _z.length();
    if (long < 0.01) return;
    _z.divideScalar(long);
    _x.set(0, 1, 0).cross(_z);
    if (_x.lengthSq() < 1e-4) _x.set(1, 0, 0);
    _x.normalize();
    _y.copy(_z).cross(_x);
    const m = new THREE.Matrix4().makeBasis(_x.multiplyScalar(w), _y.multiplyScalar(h), _z.multiplyScalar(long)).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    this.put('box', () => new THREE.BoxGeometry(1, 1, 1), mat, color, m);
  }
  /** Everything `draw` puts into a kit, as one shape per material, at each of `places`: a plant in its pot, forty times. */
  copies(name: string, places: ReadonlyArray<readonly [x: number, y: number, z: number, ry?: number, size?: number]>, draw: (k: Kit) => void): void {
    const g = new THREE.Group();
    const k = new Kit();
    draw(k);
    k.flush(g);
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || Array.isArray(m.material)) return;
      const mat = m.material;
      for (const [x, y, z, ry = 0, size = 1] of places) this.put(`${name}|${mat.uuid}`, () => m.geometry, mat, 0xffffff, new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), size === 1 ? ONE : _s.setScalar(size)));
    });
  }
  flush(group: THREE.Group): void {
    const c = new THREE.Color();
    for (const p of this.piles.values()) {
      const mesh = new THREE.InstancedMesh(p.geo, p.mat, p.at.length);
      p.at.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c.setHex(p.colors[i]));
      });
      mesh.name = 'stock';
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
  }
}
