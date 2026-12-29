// A box with rounded edges, point for point the one three.js makes (RoundedBoxGeometry), a good deal faster: which way every corner point looks and where on
// its arc it lies depend on the number of segments alone, so they are worked out once for each and every box after that is a few multiplications. The cars,
// trucks and carts are made of hundreds of these. Pure: checks/unit/roundedbox.test.mjs holds it against three's own.
import * as THREE from 'three';

interface Corners {
  /** Of each corner of each triangle: its side of the middle and the way it looks, x y z. */
  readonly side: Int8Array;
  readonly normal: Float64Array;
  /** The same as a geometry keeps it. */
  normals: Float32Array;
  /** Of its u and its v: how far along the arc it is, and whether that is the arc the face begins with. */
  readonly arc: Float64Array;
  readonly first: Uint8Array;
}

/** Each face of the box in three's order: the way it looks; then for u and for v the axis it runs along, the one left out, and whether it runs backwards. */
const FACES = [
  [[1, 0, 0], [2, 1, 0], [1, 2, 1]],
  [[-1, 0, 0], [2, 1, 1], [1, 2, 1]],
  [[0, 1, 0], [0, 2, 1], [2, 0, 0]],
  [[0, -1, 0], [0, 2, 1], [2, 0, 1]],
  [[0, 0, 1], [0, 1, 1], [1, 0, 1]],
  [[0, 0, -1], [0, 1, 0], [1, 0, 1]],
] as const;

const known = new Map<number, Corners>();
function cornersOf(segments: number): Corners {
  let c = known.get(segments);
  if (c) return c;
  const n = segments * 2 + 1;
  const unit = new THREE.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed().attributes.position.array;
  const points = unit.length / 3;
  c = { side: new Int8Array(unit.length), normal: new Float64Array(unit.length), normals: new Float32Array(0), arc: new Float64Array(points * 2), first: new Uint8Array(points * 2) };
  const [normal, flat, face] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < points; i++) {
    normal.fromArray(unit, i * 3);
    for (let a = 0; a < 3; a++) c.side[i * 3 + a] = Math.sign(unit[i * 3 + a]);
    normal.set(normal.x - (Math.sign(normal.x) * 0.5) / n, normal.y - (Math.sign(normal.y) * 0.5) / n, normal.z - (Math.sign(normal.z) * 0.5) / n).normalize();
    normal.toArray(c.normal, i * 3);
    const [way, ...uv] = FACES[Math.floor((i * 6) / points)];
    face.fromArray(way);
    uv.forEach(([axis, out], k) => {
      flat.copy(normal).setComponent(out, 0).normalize();
      c!.arc[i * 2 + k] = 1 - flat.angleTo(face) / (Math.PI / 4);
      c!.first[i * 2 + k] = Math.sign(flat.getComponent(axis)) === 1 ? 1 : 0;
    });
  }
  c.normals = new Float32Array(c.normal);
  known.set(segments, c);
  return c;
}

export function roundedBox(width: number, height: number, depth: number, segments = 2, radius = 0.1): THREE.BufferGeometry {
  if (segments < 1) return new THREE.BoxGeometry(width, height, depth);
  const c = cornersOf(segments);
  const size = [width, height, depth];
  const r = Math.min(width / 2, height / 2, depth / 2, radius);
  const [hx, hy, hz] = [width / 2 - r, height / 2 - r, depth / 2 - r];
  const { side, normal: way, arc: along, first } = c;
  const [position, uv] = [new Float32Array(side.length), new Float32Array(along.length)];
  for (let i = 0; i < position.length; i += 3) {
    position[i] = hx * side[i] + way[i] * r;
    position[i + 1] = hy * side[i + 1] + way[i + 1] * r;
    position[i + 2] = hz * side[i + 2] + way[i + 2] * r;
  }
  const quarter = (2 * Math.PI * r) / 4;
  const perFace = uv.length / 6;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 2; k++) {
    const [axis, , back] = FACES[f][k + 1] as readonly [number, number, number];
    const between = Math.max(size[axis] - 2 * r, 0);
    const [arc, flat] = [(0.5 * quarter) / (quarter + between), between / (quarter + between)];
    for (let j = f * perFace + k; j < (f + 1) * perFace; j += 2) {
      const at = first[j] ? along[j] * arc : flat + arc + arc * (1 - along[j]);
      uv[j] = back ? 1 - at : at;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(c.normals.slice(), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
