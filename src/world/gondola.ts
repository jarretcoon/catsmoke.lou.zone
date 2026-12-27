// A Venetian gondola and the man who sings on it: the black hull, higher at both ends, with its steel comb at the bow; the velvet seat for two between
// gilded sea horses, the walnut lock and the long oar; and the gondolier on the stern in stripes and straw. One boat model for the canal inside the Grand
// Canal Shoppes and the one on the Boulevard. The bow looks to +z; the water is at y 0.
import * as THREE from 'three';
import { CrowdBatch, OPT, POSE, PRINT, bit, crowdLook } from '../humanKit.ts';
import { closePeople } from './closePeople.ts';
import { makeRng, hashString } from '../streaming/rng.ts';
import { Kit, vcMat } from './interiorKit.ts';

/** Half its length, half its beam, metres. */
const HALF = 5.2;
const BEAM = 0.74;
const LACQUER = 0x0d0d11;
const GOLD = 0xc9a044;

/** At `u`, -1 at the stern to 1 at the bow: half the beam, the gunwale, the keel, and the floor inside (over the water line; level with the gunwale on the two decks). */
function section(u: number): { w: number; top: number; keel: number; floor: number } {
  const a = Math.abs(u);
  const w = BEAM * Math.pow(Math.max(0, 1 - Math.pow(a, 2.3)), 0.72) + 0.025;
  const top = 0.42 + (u > 0 ? 0.78 : 0.62) * Math.pow(a, 3.4);
  const keel = -0.22 + 0.95 * Math.pow(a, 4.2);
  const deck = THREE.MathUtils.smoothstep(a, 0.4, 0.46);
  return { w, top, keel: Math.min(keel, top - 0.08), floor: THREE.MathUtils.lerp(0.05, top - 0.015, deck) };
}

function hull(): THREE.BufferGeometry {
  const N = 56;
  const pos: number[] = [];
  const idx: number[] = [];
  const row = 11;
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * 2 - 1;
    const { w, top, keel, floor } = section(u);
    const rim = Math.max(0.01, w - 0.06);
    const z = u * HALF;
    const lift = 0.03 * Math.min(1, w / 0.3); // the decks are a little round
    pos.push(0, keel, z, w * 0.62, keel + 0.05, z, w * 0.94, (keel + top) / 2, z, w, top, z, rim, top, z, rim * 0.96, floor, z, 0, floor + (floor > top - 0.05 ? lift : 0), z);
    pos.push(-rim * 0.96, floor, z, -rim, top, z, -w, top, z, -w * 0.94, (keel + top) / 2, z);
    if (i === N) break;
    for (let k = 0; k < row; k++) {
      const [a, b] = [i * row + k, i * row + ((k + 1) % row)];
      idx.push(a, a + row, b, b, a + row, b + row);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  // (an edge at every gunwale: each face its own normals)
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/** Drawn into a kit, bow to +z. `velvet` is the colour of the seat. */
function build(k: Kit, velvet: number): void {
  const wood = vcMat(0.55);
  const brass = vcMat(0.28, 0.85);
  k.add(hull(), vcMat(0.18, 0.25), LACQUER);
  // a gold line along each side, following the sheer
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) {
    const [u0, u1] = [-0.92 + (i / 22) * 1.84, -0.92 + ((i + 1) / 22) * 1.84];
    const [p, q] = [section(u0), section(u1)];
    const a = new THREE.Vector3(s * (p.w + 0.004), p.top - 0.07, u0 * HALF);
    const c = new THREE.Vector3(s * (q.w + 0.004), q.top - 0.07, u1 * HALF);
    const d = c.clone().sub(a);
    k.box(brass, GOLD, (a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2, 0.014, 0.022, d.length() + 0.01, Math.atan2(d.x, d.z), -Math.atan2(d.y, Math.hypot(d.x, d.z)));
  }
  // the ferro: the doge's cap on top, six teeth forward for the six districts of Venice, one back
  const iron = vcMat(0.22, 0.9);
  const bow = section(1).top;
  const blade = new THREE.Shape([[-0.1, -0.62], [0.05, -0.6], [0.09, 0.2], [0.24, 0.42], [0.22, 0.6], [0.02, 0.66], [-0.12, 0.5], [-0.07, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)));
  k.add(new THREE.ExtrudeGeometry(blade, { depth: 0.024, bevelEnabled: false }).translate(0, 0, -0.012).rotateY(-Math.PI / 2), iron, 0xd6dade, 0, bow + 0.12, HALF + 0.02);
  for (let i = 0; i < 6; i++) k.box(iron, 0xd6dade, 0, bow + 0.26 - i * 0.1, HALF + 0.17, 0.02, 0.045, 0.2);
  k.box(iron, 0xd6dade, 0, bow + 0.12, HALF - 0.15, 0.02, 0.05, 0.18);
  // the curl at the stern
  const stern = section(-1).top;
  k.add(new THREE.TorusGeometry(0.13, 0.024, 6, 14, Math.PI * 1.4), iron, 0xd6dade, 0, stern + 0.12, -HALF - 0.02, Math.PI / 2);
  // the well: planks, a red runner, the seat for two with its high carved back, a stool on each side
  k.box(wood, 0x5a3a20, 0, 0.062, 0, 1.18, 0.02, 3.7);
  k.box(vcMat(0.95), 0x8e1420, 0, 0.08, 0.3, 0.62, 0.016, 2.9);
  const cloth = vcMat(0.92);
  k.box(wood, LACQUER, 0, 0.12, -0.62, 1.06, 0.28, 0.6);
  k.box(cloth, velvet, 0, 0.32, -0.6, 1, 0.14, 0.58);
  for (const s of [-1, 1]) k.box(cloth, velvet, s * 0.25, 0.63, -0.93, 0.46, 0.5, 0.12, 0, -0.16);
  const back = new THREE.Shape();
  back.moveTo(-0.56, 0);
  back.lineTo(-0.56, 0.5);
  back.quadraticCurveTo(-0.3, 0.62, -0.18, 0.78);
  back.quadraticCurveTo(0, 0.95, 0.18, 0.78);
  back.quadraticCurveTo(0.3, 0.62, 0.56, 0.5);
  back.lineTo(0.56, 0);
  k.add(new THREE.ExtrudeGeometry(back, { depth: 0.05, bevelEnabled: false }), vcMat(0.25, 0.3), LACQUER, 0, 0.36, -1.08, 0, -0.16);
  k.add(new THREE.TorusGeometry(0.1, 0.022, 6, 18), brass, GOLD, 0, 0.99, -1.1, 0, -0.16);
  k.add(new THREE.SphereGeometry(0.06, 10, 8), brass, GOLD, 0, 0.99, -1.09);
  for (const s of [-1, 1]) {
    // a sea horse on each arm rest
    k.box(wood, LACQUER, s * 0.55, 0.42, -0.6, 0.07, 0.1, 0.62);
    for (let i = 0; i < 9; i++) {
      const v = i / 8;
      k.add(new THREE.SphereGeometry(0.026 + 0.022 * Math.sin(v * Math.PI), 7, 5), brass, GOLD, s * 0.55, 0.49 + v * 0.27, -0.42 + Math.sin(v * 5) * 0.06);
    }
    k.box(brass, GOLD, s * 0.55, 0.755, -0.33, 0.03, 0.035, 0.1);
    k.cyl(wood, LACQUER, s * 0.36, 0.15, 0.72, 0.15, 0.13, 0.16, 12);
    k.cyl(cloth, velvet, s * 0.36, 0.26, 0.72, 0.17, 0.16, 0.08, 12);
    // a little brass lamp on the foredeck
    k.cyl(brass, GOLD, s * 0.3, section(0.52).top + 0.1, 0.52 * HALF, 0.012, 0.03, 0.2, 7);
    k.add(new THREE.SphereGeometry(0.05, 8, 6), vcMat(0.3), 0xffe2a4, s * 0.3, section(0.52).top + 0.24, 0.52 * HALF);
  }
  // the forcola, the carved lock the oar turns in, on the right of whoever rows
  const lock = section(-0.55);
  k.box(wood, 0x5b3417, -lock.w + 0.02, lock.top + 0.2, -0.5 * HALF, 0.07, 0.42, 0.13, 0, 0.12);
  k.box(wood, 0x5b3417, -lock.w + 0.02, lock.top + 0.4, -0.48 * HALF, 0.07, 0.07, 0.2, 0, -0.3);
}

/** The oar about the lock it turns in: 12 feet long, most of it out over the side, a flat blade in the water. */
function oarParts(k: Kit): void {
  k.cyl(vcMat(0.5), 0xb98a52, 0, -0.45, 0, 0.022, 0.028, 2.6, 8);
  k.box(vcMat(0.5), 0xb98a52, 0, -2.3, 0, 0.026, 1.2, 0.15);
}

/** Straw, flat on top, a red ribbon round it. */
function strawHat(k: Kit): void {
  k.cyl(vcMat(0.9), 0xe3cf94, 0, 0, 0, 0.21, 0.215, 0.016, 22);
  k.cyl(vcMat(0.9), 0xe3cf94, 0, 0.05, 0, 0.105, 0.112, 0.09, 20);
  k.cyl(vcMat(0.7), 0xb3121c, 0, 0.026, 0, 0.114, 0.116, 0.034, 20);
}

export interface Gondola {
  group: THREE.Group;
  meshes: THREE.Mesh[];
  /** Rock it and row it: `t` the clock, `going` 0 to 1. */
  row(t: number, going: number, duck?: number): void;
}

/** `name` picks the man; `velvet` the seat. */
export function gondolaBoat(name: string, velvet: number): Gondola {
  const group = new THREE.Group();
  group.name = `gondola ${name}`;
  const boat = new THREE.Group();
  group.add(boat);
  const k = new Kit();
  build(k, velvet);
  k.flush(boat);

  // the gondolier: the crowd's own body in a striped shirt and dark trousers, on the stern deck
  const R = makeRng(hashString(`gondolier ${name}`));
  const look = crowdLook(R, { top: 0xf4f2ec });
  const at = -2.95;
  const deck = section(at / HALF).top;
  look[2] = 0x16171b; // trousers
  look[4] = 0xb3121c; // the stripes
  look[6] = 1;
  look[7] = PRINT.stripes;
  look[8] = bit(OPT.torsoM) | bit(OPT.legPants) | bit(OPT.armLong) | bit(OPT.hBuzz);
  look[9] = 0;
  const man = new CrowdBatch(1, 1);
  man.setLook(0, look);
  man.setAnim(0, 0, 0, POSE.push, 0.37);
  man.mesh.setMatrixAt(0, new THREE.Matrix4());
  man.mesh.count = 1;
  man.touch(1);
  man.mesh.frustumCulled = false;
  closePeople.add(man, 1, true);
  const stand = new THREE.Group();
  stand.position.set(-0.04, deck, at);
  stand.add(man.mesh);
  const hat = new Kit();
  strawHat(hat);
  const cap = new THREE.Group();
  hat.flush(cap);
  cap.position.set(0, 1.735, 0.015);
  stand.add(cap);
  boat.add(stand);

  const oar = new THREE.Group();
  const o = new Kit();
  oarParts(o);
  o.flush(oar);
  oar.position.set(-section(-0.55).w + 0.02, section(-0.55).top + 0.42, -0.5 * HALF);
  boat.add(oar);

  const row = (t: number, going: number, duck = 0): void => {
    const s = Math.sin(t * 1.7);
    oar.rotation.set(0.22 + s * 0.2 * going, 0, -0.5 - Math.cos(t * 1.7) * 0.08 * going, 'YXZ');
    stand.rotation.x = 0.05 + s * 0.045 * going * (1 - duck) + duck * 0.62;
    boat.position.y = Math.sin(t * 1.15) * 0.022;
    boat.rotation.z = Math.sin(t * 0.9) * 0.014;
    boat.rotation.x = Math.sin(t * 0.7 + 1) * 0.006;
  };
  row(0, 0);
  const meshes: THREE.Mesh[] = [];
  group.traverse((o) => {
    o.userData.dynamic = true;
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  return { group, meshes, row };
}
