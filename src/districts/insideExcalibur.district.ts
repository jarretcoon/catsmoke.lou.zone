// The inside of Excalibur on the true-size map: the castle gate stands open, a stone hall behind it, and the old map's casino floor in the podium
// (src/gameplay/insides.ts says where, and cuts the gate's shut doors out). Loaded only near it. All numbers are the old map's.
import * as THREE from 'three';
import { EXCALIBUR } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { usableDoor } from '../world/interiorKit';
import { basic, mat, mesh, neonSign } from '../world/props';
import { buildExcaliburCasino } from '../world/southStrip';
import { makeCarpetTexture, makePaverTexture } from '../world/textures';

const DOOR_X = -58;
/** The middle of the gate, and the way out through it (north-east). */
const GATE = { x: -37.5, z: 447.1 } as const;
const D = Math.SQRT1_2;
const TOP = 7;
/** The hall's walls, clockwise from the gate's south jamb; the gate is the piece from the last corner to the first. */
const HALL: ReadonlyArray<readonly [number, number]> = [[-34.7, 449.9], [-34.7, 462.6], [-40, 462.6], [-40, 471.4], [-63, 471.4], [-63, 452.6], [-46, 452.6], [-46, 444.3], [-40.3, 444.3]];

/** Castle wall: rows of cut blocks, each row half a block along, no two quite the same grey. */
function stoneBlocks(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#6e675b';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++)
    for (let x = -1; x < 3; x++) {
      const k = (y * 3 + ((x + 3) % 3) * 5) % 7;
      g.fillStyle = `hsl(38, 13%, ${60 + k * 2.4}%)`;
      g.fillRect(x * 85.33 + (y % 2) * 42.67 + 2, y * 64 + 2, 81, 60);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(x * 85.33 + (y % 2) * 42.67 + 2, y * 64 + 2, 81, 4);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function casino(b: WorldBuilder): void {
  buildExcaliburCasino(b, { indoors: true, entrance: { side: 'north', at: DOOR_X, width: 8 }, bare: ['east', 'west', 'south', 'north'], guard: { kick: [-32, 441.6] } });
}

/** The hotel's covered drive runs through the hall (way 567108267, one lane from the north-west to the south-east): z = x + this along its middle. */
const DRIVE = 509.4;
const DRIVE_TOP = 4.5;

function hall(b: WorldBuilder): void {
  const stoneMap = stoneBlocks();
  const stone = new THREE.MeshStandardMaterial({ map: stoneMap, roughness: 0.92 });
  const pale = mat(0xe2dccd, 0.85);
  const oak = mat(0x4a2f18, 0.8);
  const iron = mat(0x20201f, 0.5, 0.8);
  const gilt = mat(0xd4a640, 0.3, 0.85);
  const flame = basic(0xffb45a);
  const shape = new THREE.Shape(HALL.map(([x, z]) => new THREE.Vector2(x, -z)));
  const uvScale = (g: THREE.BufferGeometry, s: number): THREE.BufferGeometry => {
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * s, uv.getY(i) * s);
    return g;
  };
  // floor and ceiling in the hall's own outline (its corner at the gate is cut off)
  const flags = new THREE.MeshStandardMaterial({ map: makePaverTexture('#a79f90', '#6f685c'), roughness: 0.85 });
  const ground = new THREE.Mesh(uvScale(new THREE.ShapeGeometry(shape), 1 / 4), flags);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.03;
  ground.receiveShadow = true;
  b.add(ground);
  const lid = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(0x3a2a1c, 0.9, 0, { emissive: 0x3a2412, emissiveIntensity: 0.35, side: THREE.DoubleSide }));
  lid.rotation.x = Math.PI / 2;
  lid.scale.y = -1;
  lid.position.y = TOP;
  b.add(lid);
  // walls: each stands outside the outline, so the hall keeps its size; the last one has the casino's doorway in it
  const wall = (x0: number, x1: number, z0: number, z1: number, y = 0): void => {
    const g = new THREE.BoxGeometry(x1 - x0, TOP - y, z1 - z0);
    const p = g.attributes.position as THREE.BufferAttribute;
    const n = g.attributes.normal as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 3, p.getY(i) / 3);
    const m = new THREE.Mesh(g, stone);
    m.position.set((x0 + x1) / 2, (TOP + y) / 2, (z0 + z1) / 2);
    m.castShadow = m.receiveShadow = true;
    b.add(m);
    b.collider(x0, x1, z0, z1, y, TOP, true);
  };
  const T = 0.3;
  wall(-34.7, -34.7 + T, 449.9, 462.6 + T);
  wall(-40, -34.7, 462.6, 462.6 + T);
  wall(-40, -40 + T, 462.6 + T, 466.4);
  wall(-40, -40 + T, 466.4, 471.4, DRIVE_TOP); // over the drive's way out, which takes the corner with it
  wall(-49.6, -41.4, 471.1, 471.4); // beside the casino's own wall, which ends at x -49.4
  wall(-41.4, -40 + T, 471.1, 471.4, DRIVE_TOP);
  wall(-63 - T, -63, 452.6 - T, 471.4);
  wall(-63, -59.8, 452.6 - T, 452.6);
  wall(-59.8, -53.6, 452.6 - T, 452.6, DRIVE_TOP); // over the drive's way in
  wall(-53.6, -46 - T, 452.6 - T, 452.6);
  wall(-46 - T, -46, 444.3 - T, 452.6);
  wall(-46, -40.3, 444.3 - T, 444.3);
  // timber beams, iron candle wheels, banners between torches, shields over the inner door
  for (let z = 454.6; z < 471; z += 3.6) b.add(mesh(new THREE.BoxGeometry(23, 0.45, 0.4), oak, -51.5, TOP - 0.25, z));
  for (const [x, z] of [[-41.5, 451.5], [-47, 459.5], [-57, 463]] as const) {
    const ring = mesh(new THREE.TorusGeometry(1.15, 0.07, 6, 20), iron, x, 5.1, z);
    ring.rotation.x = Math.PI / 2;
    b.add(ring);
    b.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, TOP - 5.1, 5), iron, x, (TOP + 5.1) / 2, z));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 6), pale, x + Math.cos(a) * 1.15, 5.28, z + Math.sin(a) * 1.15));
      b.add(mesh(new THREE.SphereGeometry(0.09, 6, 5), flame, x + Math.cos(a) * 1.15, 5.5, z + Math.sin(a) * 1.15));
    }
    b.light(0xffc07a, 14, 17, x, 4.6, z, 0.9);
  }
  const cloth = [0x8a0a14, 0x1c3f94, 0x1f6a3a, 0xd9a01e];
  const hang = (x: number, z: number, yaw: number, i: number): void => {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.1, 2.6, 0.05), mat(cloth[i % 4], 0.9), 0, 3.9, 0.12));
    g.add(mesh(new THREE.BoxGeometry(0.62, 0.62, 0.03), gilt, 0, 4.2, 0.16));
    g.add(mesh(new THREE.BoxGeometry(0.34, 0.34, 0.03), mat(cloth[(i + 1) % 4], 0.9), 0, 4.2, 0.18));
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6).rotateZ(Math.PI / 2), gilt, 0, 5.22, 0.13));
    g.rotation.y = yaw;
    b.add(g, x, 0, z);
  };
  const torch = (x: number, z: number, nx: number, nz: number): void => {
    b.add(mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.7, 6), iron, x + nx * 0.22, 2.5, z + nz * 0.22));
    b.add(mesh(new THREE.ConeGeometry(0.14, 0.42, 7), flame, x + nx * 0.22, 3.05, z + nz * 0.22));
  };
  [454.8, 459.2, 463.6, 468].forEach((z, i) => hang(-63, z, Math.PI / 2, i));
  [457, 461.4, 465.8].forEach((z) => torch(-63, z, 1, 0));
  hang(-49.6, 452.6, 0, 3);
  [-61, -52.2].forEach((x) => torch(x, 452.6, 0, 1));
  [452.6, 457.2].forEach((z, i) => hang(-34.7, z, -Math.PI / 2, i));
  torch(-34.7, 455, -1, 0);
  hang(-40, 464.6, -Math.PI / 2, 2);
  // two suits of armour at the casino's door
  for (const x of [DOOR_X - 5.2, DOOR_X + 5.2]) {
    b.box(x, 0, 470.1, 1.1, 0.35, 1.1, pale, true);
    const steel = mat(0xaab2ba, 0.3, 0.9);
    b.add(mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.95, 8), steel, x - 0.15, 0.82, 470.1));
    b.add(mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.95, 8), steel, x + 0.15, 0.82, 470.1));
    b.add(mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.75, 10), steel, x, 1.65, 470.1));
    b.add(mesh(new THREE.SphereGeometry(0.19, 10, 8), steel, x, 2.2, 470.1));
    b.add(mesh(new THREE.ConeGeometry(0.06, 0.3, 6), mat(0xb0202a, 0.8), x, 2.5, 470.1));
    b.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.9, 5), oak, x + 0.5, 1.8, 469.8));
    b.add(mesh(new THREE.ConeGeometry(0.08, 0.35, 5), steel, x + 0.5, 3.4, 469.8));
  }
  b.add(neonSign('EXCALIBUR', '#2a0a10', '#ffd27a', 7, 1.15, 'CASINO', 0.1), DOOR_X, 5.9, 471.1, Math.PI);

  // the gate: the leaves stand open against the hall's walls, the portcullis is drawn up into the arch, brass posts either side
  const across = (u: number, out: number): [number, number] => [GATE.x + D * u + D * out, GATE.z + D * u - D * out];
  const turn = (3 * Math.PI) / 4;
  for (const s of [-1, 1]) {
    const [x, z] = across(s * 3.75, 0.9);
    const post = mesh(new THREE.BoxGeometry(0.55, 5.5, 1.5), pale, x, 2.75, z);
    post.rotation.y = turn;
    b.add(post);
    const [cx, cz] = across(s * 4.3, 0.6);
    b.collider(cx - 0.6, cx + 0.6, cz - 0.6, cz + 0.6, 0, 6, true);
  }
  b.add(mesh(new THREE.BoxGeometry(0.16, 5.2, 3.8), oak, -34.9, 2.65, 451.9));
  b.add(mesh(new THREE.BoxGeometry(3.8, 5.2, 0.16), oak, -42.3, 2.65, 444.5));
  for (const y of [1.2, 2.7, 4.2]) {
    b.add(mesh(new THREE.BoxGeometry(0.05, 0.16, 3.7), iron, -35.0, y, 451.9));
    b.add(mesh(new THREE.BoxGeometry(3.7, 0.16, 0.05), iron, -42.3, y, 444.6));
  }
  for (let i = -3; i <= 3; i++) {
    const [x, z] = across(i * 1.0, 1.3);
    b.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 5), iron, x, 5.15, z));
    b.add(mesh(new THREE.ConeGeometry(0.08, 0.25, 5).rotateX(Math.PI), iron, x, 4.65, z));
  }
  // the drawbridge lies 0.4 m higher than the hall's floor: a stone slope over the gate's sill, two low steps under it for Lou
  const sill = new THREE.BufferGeometry();
  const corner = (u: number, out: number, y: number): number[] => { const [x, z] = across(u, out); return [x, y, z]; };
  sill.setAttribute('position', new THREE.Float32BufferAttribute([...corner(-4.05, 2.6, 0.415), ...corner(4.05, 2.6, 0.415), ...corner(4.05, 1.5, 0.415), ...corner(-4.05, 1.5, 0.415), ...corner(4.05, 0, 0.034), ...corner(-4.05, 0, 0.034)], 3));
  sill.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 2, 0.3, 0, 0.3, 2, 0.7, 0, 0.7], 2));
  sill.setIndex([0, 2, 1, 0, 3, 2, 3, 4, 2, 3, 5, 4]);
  sill.computeVertexNormals();
  const slope = new THREE.Mesh(sill, new THREE.MeshStandardMaterial({ map: stoneMap, roughness: 0.95, side: THREE.DoubleSide }));
  slope.receiveShadow = true;
  b.add(slope);
  for (const [out, h] of [[0.55, 0.13], [1.05, 0.27]] as const) for (let u = -3.2; u <= 3.2; u += 0.8) {
    const [x, z] = across(u, out);
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, h, false);
  }
  // the causeway: the drawbridge's planks end in the middle of the moat, under the covered walkway. Planks on, over the moat's edge and down to the pavement
  const END = 38;
  const planks = mesh(new THREE.BoxGeometry(8.4, 0.3, END - 18.5), oak, 0, 0.25, 0);
  const [mx, mz] = across(0, (END + 18.5) / 2);
  planks.position.set(mx, 0.25, mz);
  planks.rotation.y = turn;
  b.add(planks);
  for (const s of [-1, 1]) {
    const [x, z] = across(s * 4.2, (END + 18.5) / 2);
    const beam = mesh(new THREE.BoxGeometry(0.4, 1, END - 18.5), oak, x, 0.7, z);
    beam.rotation.y = turn;
    b.add(beam);
    for (let out = 19; out < END; out += 1.6) {
      const [bx, bz] = across(s * 4.2, out);
      b.collider(bx - 0.6, bx + 0.6, bz - 0.6, bz + 0.6, 0, 1.2, true);
    }
  }
  for (let out = 19; out < END; out += 1.55) for (let u = -3.1; u <= 3.2; u += 1.55) {
    const [x, z] = across(u, out);
    b.collider(x - 0.85, x + 0.85, z - 0.85, z + 0.85, 0, 0.4, false);
  }
  const ramp = new THREE.BufferGeometry();
  ramp.setAttribute('position', new THREE.Float32BufferAttribute([...corner(-4.2, END, 0.4), ...corner(4.2, END, 0.4), ...corner(4.2, END + 1.6, 0.03), ...corner(-4.2, END + 1.6, 0.03)], 3));
  ramp.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 2, 0.5, 0, 0.5], 2));
  ramp.setIndex([0, 1, 2, 0, 2, 3]);
  ramp.computeVertexNormals();
  const down = new THREE.Mesh(ramp, slope.material);
  down.receiveShadow = true;
  b.add(down);
  for (const [out, h] of [[END + 0.5, 0.27], [END + 1.1, 0.13]] as const) for (let u = -3.4; u <= 3.4; u += 0.85) {
    const [x, z] = across(u, out);
    b.collider(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0, h, false);
  }
  const [rx, rz] = across(0, 1.3);
  const rail = mesh(new THREE.BoxGeometry(7, 0.1, 0.1), iron, rx, 5.0, rz);
  rail.rotation.y = turn;
  b.add(rail);
  usableDoor(GATE.x + D * 1.0, GATE.z - D * 1.0, D, -D, 0, 1.2, 3);
  // a red carpet from the gate to the casino's door
  const red = new THREE.MeshStandardMaterial({ map: makeCarpetTexture('#6a0a12', '#e8b84a', '#2a1a5a'), roughness: 0.9 });
  red.map!.repeat.set(1, 3);
  const [ax, az] = across(0, -1);
  const long = Math.hypot(DOOR_X - ax, 469 - az);
  const [ux, uz] = [(DOOR_X - ax) / long, (469 - az) / long];
  const heading = Math.atan2(ux, uz);
  const flat = (w: number, l: number, m: THREE.Material, x: number, z: number, y: number, yaw: number): void => {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), m);
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    g.receiveShadow = true;
    b.add(g);
  };
  // it stops either side of the drive (HALF each way), where a crossing of white bars takes over
  const HALF = 2.7;
  const at = (ax + DRIVE - az) / (uz - ux); // how far along the carpet the drive's middle is
  const reach = (HALF + 1.6 * Math.abs(D * (ux + uz))) / (D * (uz - ux));
  for (const [from, to] of [[0, at - reach], [at + reach, long]]) {
    flat(3.2, to - from, red, ax + (ux * (from + to)) / 2, az + (uz * (from + to)) / 2, 0.036, heading);
  }
  // the drive: dark setts between two pale kerb lines, across the hall and through both arches
  const [d0, d1] = [-59, -37.4];
  const setts = new THREE.MeshStandardMaterial({ map: makePaverTexture('#4b4844', '#2c2a28'), roughness: 0.9 });
  setts.map!.repeat.set(2, 10);
  const mid = (d0 + d1) / 2;
  const run = (d1 - d0) / D;
  flat(HALF * 2, run, setts, mid, mid + DRIVE, 0.034, Math.PI / 4);
  const white = mat(0xe9e4d6, 0.8);
  for (const s of [-1, 1]) flat(0.16, run, white, mid + s * D * HALF, mid + DRIVE - s * D * HALF, 0.04, Math.PI / 4);
  const [kx, kz] = [ax + ux * at, az + uz * at];
  for (let i = -2; i <= 2; i++) flat(0.5, 3.2, white, kx + i * D, kz - i * D, 0.042, Math.PI / 4);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, EXCALIBUR, [hall, casino], { vertices: 80000, geometryMB: 4, canvasMB: 60 });
}
