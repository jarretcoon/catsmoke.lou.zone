// The close-up bodies made from the cars Lou drives (vehicles.ts), so that a car in traffic is the car it turns into when he takes it.
// Each is flattened into one vertex-coloured geometry for the close bodies' single draw (nearBodies.ts): `carPart` says what a vertex
// is (PART), and only the paint takes the colour of the car. The first of them is the cab, Las Vegas's Yellow Cab, a Toyota Prius v.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildDriver } from '../npcs';
import { GLASS_HIGH, GLASS_LOW, PART } from './nearBodies.ts';
import { atlasHex, buildCar, seatDriver } from './vehicles';

/** Length, width and height of a Toyota Prius v, metres; the drivable one is within 10 cm and the copy here is fitted to these. */
export const PRIUS_V = [4.645, 1.775, 1.575] as const;
/** One vertex-coloured, unindexed piece: `colour` by vertex. */
function piece(source: THREE.BufferGeometry, part: number, colour: (i: number, g: THREE.BufferGeometry) => THREE.Color): THREE.BufferGeometry {
  const g = source.index ? source.toNonIndexed() : source.clone();
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colour(i, g).toArray(c, i * 3);
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', g.attributes.position.clone());
  out.setAttribute('normal', g.attributes.normal.clone());
  out.setAttribute('color', new THREE.BufferAttribute(c, 3));
  out.setAttribute('carPart', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1));
  g.dispose();
  return out;
}

const flat = (hex: number): (() => THREE.Color) => {
  const c = new THREE.Color(hex);
  return () => c;
};

/** Every mesh of `group` as pieces; `part` sorts them by their material. */
function pieces(group: THREE.Object3D, part: (m: THREE.Material) => number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const low = new THREE.Color(GLASS_LOW), high = new THREE.Color(GLASS_HIGH), tint = new THREE.Color(), white = new THREE.Color(1, 1, 1);
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const m = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
    const kind = part(m), g = mesh.geometry.clone();
    const skinned = mesh as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) {
      const pos = g.attributes.position, v = new THREE.Vector3();
      skinned.skeleton.update();
      for (let i = 0; i < pos.count; i++) {
        skinned.applyBoneTransform(i, v.fromBufferAttribute(mesh.geometry.attributes.position, i));
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals();
    }
    g.applyMatrix4(mesh.matrixWorld);
    if (kind === PART.paint) out.push(piece(g, kind, () => white));
    else if (kind === PART.glass) {
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      out.push(piece(g, kind, (i, at) => tint.lerpColors(low, high, (at.attributes.position.getY(i) - min.y) / (max.y - min.y || 1))));
    } else if (m.vertexColors && g.attributes.color) {
      out.push(piece(g, kind, (i, at) => tint.fromBufferAttribute(at.attributes.color as THREE.BufferAttribute, i)));
    } else if (m.map && g.attributes.uv) {
      // a lamp or a plate: the flat colour of its cell on the lamp atlas
      out.push(piece(g, kind, (i, at) => tint.setHex(atlasHex(at.attributes.uv.getX(i), at.attributes.uv.getY(i)))));
    } else out.push(piece(g, kind, () => tint.copy(m.color)));
    g.dispose();
  });
  return out;
}

/** The dark under a car, so that it stands on the road: between the wheels, mostly hidden by the body. */
function underShadow(width: number, length: number): THREE.BufferGeometry {
  const x = width / 2 - 0.06, z = length / 2 - 0.12, c = 0.3;
  const ring = [[-x + c, -z], [x - c, -z], [x, -z + c], [x, z - c], [x - c, z], [-x + c, z], [-x, z - c], [-x, -z + c]];
  const pos: number[] = [];
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
    pos.push(0, 0.02, 0, bx, 0.02, bz, ax, 0.02, az);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const done = piece(g, PART.trim, flat(0x07080a));
  g.dispose();
  return done;
}

/** The cab: the drivable Yellow Cab with its cabin open behind see-through glass, a driver, its company and number, and its roof box. */
export function cabBody(): THREE.BufferGeometry {
  const car = buildCar('taxi', 0xffffff, true).group; // white paint: each instance brings its own colour
  const roleOf = (m: THREE.Material): number => {
    const s = m as THREE.MeshStandardMaterial;
    if ((m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) return PART.paint;
    if (s.map) return PART.lit; // lamps, plates and the roof box
    if (s.transparent) return PART.glass;
    if (!s.map && s.metalness > 0.5) return PART.bright;
    return PART.trim;
  };
  const parts = pieces(car, roleOf);
  const box = new THREE.Box3();
  for (const g of parts) if (g.attributes.carPart.getX(0) === PART.paint) box.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute));
  const [len, width, roof] = [box.max.z - box.min.z, box.max.x - box.min.x, box.max.y];
  parts.push(underShadow(width, len));
  // a driver, in a moving car: nearBodies.ts leaves them out of a parked one
  const driver = buildDriver(214, { skin: 0xb98561, shirt: 0x2b3a55, hair: 0x1c1410 });
  seatDriver(driver, 'taxi');
  parts.push(...pieces(driver, () => PART.driver));
  driver.traverse((o) => (o as THREE.Mesh).geometry?.dispose?.());
  const whole = mergeGeometries(parts, false)!;
  for (const g of parts) g.dispose();
  // fitted to the real car (the roof box stands above it)
  whole.scale(PRIUS_V[1] / width, PRIUS_V[2] / roof, PRIUS_V[0] / len);
  return whole;
}
