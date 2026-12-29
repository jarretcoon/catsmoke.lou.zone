// Guardian Angel Cathedral behind the Encore (`?district=heroCathedral`), Paul R. Williams, 1963: a steep tent of dark metal whose sides are folded like
// paper, with a pointed window under each fold; the west front a blue mosaic between two pale rafters; four low white pavilions at the corners, and in front
// a needle of pale concrete on four legs. The outline is OpenStreetMap's (© OpenStreetMap contributors, ODbL: way 564120640).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { palmInto, Merger } from '../world/southKit.ts';
import '../world/realShopCatalogs';
import type { Glow } from './heroParisKit.ts';
import { lit, mesh, picture, std } from './heroParisKit.ts';
import { Sheet, fill, shop } from './placeKit.ts';
import type { V3 } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';

const ORIGIN = { x: 830, z: -1733.5 } as const;
/** The tent in the district's own numbers: from its west front to its east end, half its width at the ground, its ridge. */
const [W, E, HALF, RIDGE] = [-26, 24, 11.6, 23];
const BAYS = 7;
const WIN = 8.6;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function tris(b: DistrictBuilder, m: THREE.Material, list: readonly THREE.Vector3[], tile = 3): void {
  const pos = list.flatMap((p) => [p.x, p.y, p.z]);
  // the metal's seams run up the slope: across by x, up by y
  const uv = list.flatMap((p) => [p.x / tile, p.y / tile]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  mesh(b, g, m);
}

function* tent(b: DistrictBuilder): Generator<string> {
  const metal = std(b, { map: picture(b, 64, 64, (g) => {
    fill(g, '#5d6169', 0, 0, 64, 64);
    for (let i = 0; i < 8; i++) fill(g, i % 2 ? '#6d727b' : '#4b4f57', i * 8, 0, 1.6, 64);
  }), roughness: 0.55, metalness: 0.45, side: THREE.DoubleSide });
  const cream = std(b, { color: 0xe6dfcb, roughness: 0.85, side: THREE.DoubleSide });
  const rafter = std(b, { color: 0xb09a86, roughness: 0.8 });
  const sheet = new Sheet(b, 1024, true);
  const window_ = sheet.cell(150, 260, (g, w, h, dark) => {
    fill(g, '#8a7a6c', 0, 0, w, h);
    const tones = dark ? ['#ffb43a', '#4a8aff', '#ff5a4a', '#5ad89a', '#c87aff'] : ['#2f5a8a', '#3a7aa8', '#274a72', '#6a92b0', '#2a6a78'];
    for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) fill(g, tones[(i * 3 + j * 7) % 5], i * (w / 4) + 3, j * (h / 9) + 3, w / 4 - 6, h / 9 - 6);
  });
  const folds: THREE.Vector3[] = [];
  const step = (E - W) / BAYS;
  for (const s of [1, -1]) {
    for (let i = 0; i < BAYS; i++) {
      const x0 = W + i * step;
      const xm = x0 + step / 2;
      const x1 = x0 + step;
      const [f0, f1] = [v(x0, 0, s * HALF), v(x1, 0, s * HALF)];
      const peak = v(xm, WIN, s * (HALF + 0.9));
      const [r0, rm, r1] = [v(x0, RIDGE, 0), v(xm, RIDGE, 0), v(x1, RIDGE, 0)];
      // each fold: from its feet up to the ridge, with the hood's edge from the window's point to the ridge
      folds.push(...(s > 0 ? [f0, peak, r0, peak, rm, r0, peak, f1, r1, peak, r1, rm] : [peak, f0, r0, rm, peak, r0, f1, peak, r1, r1, peak, rm]));
      const z = s * (HALF - 0.1);
      const wide = step * 0.5 - 0.55;
      // the pointed window, two panes of one picture folded to a point
      for (const k of [-1, 1]) {
        const c = { ...window_, u0: k < 0 ? 0 : 0.5, u1: k < 0 ? 0.5 : 1 };
        const [a, q]: [V3, V3] = k * s < 0 ? [[xm + k * wide, 1.3, z], [xm, 1.3, z]] : [[xm, 1.3, z], [xm + k * wide, 1.3, z]];
        const tip: V3 = [xm, WIN - 0.7, z];
        sheet.quad(c, tip, tip, q, a);
      }
      const base = mesh(b, new THREE.BoxGeometry(step - 0.6, 1.3, 0.3), cream, xm, 0.65, z);
      base.castShadow = false;
      // the pale edge of the hood
      for (const [p, q] of [[f0, peak], [f1, peak]] as const) {
        const len = p.distanceTo(q);
        const o = mesh(b, new THREE.BoxGeometry(0.28, len, 0.28), rafter, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
        o.quaternion.setFromUnitVectors(v(0, 1, 0), q.clone().sub(p).normalize());
      }
    }
  }
  tris(b, metal, folds);
  yield 'cathedral folds';

  // the west front: the mosaic set back between the rafters, a band of pale diamonds and the doors under it
  const front = W + 0.7;
  const mosaic = sheet.cell(720, 720, (g, w, h, dark) => {
    fill(g, dark ? '#1f7f92' : '#2f9fb4', 0, 0, w, h);
    for (let j = 0; j < 60; j++) for (let i = 0; i < 60; i++) if ((i * 7 + j * 13) % 5 < 2) fill(g, (i + j) % 3 ? 'rgba(255,255,255,0.10)' : 'rgba(0,40,70,0.16)', i * 12, j * 12, 11, 11);
    const poly = (c: string, p: readonly (readonly [number, number])[]) => {
      g.fillStyle = c;
      g.beginPath();
      p.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
      g.fill();
    };
    poly('#e8c04a', [[0.2, 0.86], [0.5, 0.97], [0.82, 0.85], [0.5, 0.9]]);
    poly('#f0d060', [[0.29, 0.64], [0.42, 0.78], [0.22, 0.8]]);
    poly('#f0d060', [[0.7, 0.6], [0.8, 0.79], [0.6, 0.76]]);
    // a tall pale guardian with wings, two small figures at the feet
    poly('#d9b04a', [[0.5, 0.2], [0.36, 0.62], [0.45, 0.56]]);
    poly('#d9b04a', [[0.5, 0.2], [0.64, 0.62], [0.55, 0.56]]);
    poly('#f2ead8', [[0.47, 0.32], [0.53, 0.32], [0.57, 0.72], [0.43, 0.72]]);
    g.fillStyle = '#e8c8a8';
    for (const [x, y, r] of [[0.5, 0.29, 0.022], [0.35, 0.6, 0.018], [0.66, 0.58, 0.018], [0.52, 0.77, 0.018]]) {
      g.beginPath();
      g.arc(x * w, y * h, r * w, 0, Math.PI * 2);
      g.fill();
    }
    poly('#c86a4a', [[0.33, 0.62], [0.37, 0.62], [0.39, 0.78], [0.3, 0.78]]);
    poly('#b8405a', [[0.64, 0.6], [0.68, 0.6], [0.71, 0.77], [0.62, 0.77]]);
    poly('#8a6ab0', [[0.5, 0.79], [0.54, 0.79], [0.57, 0.92], [0.47, 0.92]]);
  });
  const LOW = 3.6;
  // cut to the gable: strips from the foot to the point
  const N = 14;
  const wide = (y: number) => (HALF - 0.9) * (1 - y / (RIDGE - 0.8));
  for (let i = 0; i < N; i++) {
    const [y0, y1] = [LOW + ((RIDGE - 0.9 - LOW) * i) / N, LOW + ((RIDGE - 0.9 - LOW) * (i + 1)) / N];
    // seen from the west the south side is on the right
    const u = (y: number, s: number) => 0.5 + (s * wide(y)) / (2 * wide(LOW));
    const c = { ...mosaic, v0: i / N, v1: (i + 1) / N };
    for (const s of [-1, 1]) {
      const half = { ...c, u0: s < 0 ? u(y0, -1) : 0.5, u1: s < 0 ? 0.5 : u(y0, 1) };
      const [l0, l1, r0, r1] = s < 0 ? [-wide(y0), -wide(y1), 0, 0] : [0, 0, wide(y0), wide(y1)];
      sheet.quad(half, [front, y1, l1], [front, y1, r1], [front, y0, r0], [front, y0, l0]);
    }
  }
  const foot = sheet.cell(860, 150, (g, w, h) => {
    fill(g, '#e8dfc4', 0, 0, w, h);
    g.fillStyle = '#cdbf94';
    for (let i = 0; i < 16; i++) {
      const x = (i + 0.5) * (w / 16);
      g.beginPath();
      g.moveTo(x, h * 0.06);
      g.lineTo(x + w / 32, h * 0.5);
      g.lineTo(x, h * 0.94);
      g.lineTo(x - w / 32, h * 0.5);
      g.fill();
    }
    // two pairs of closed bronze doors
    fill(g, '#2f261e', w * 0.41, h * 0.12, w * 0.18, h * 0.88);
    for (let i = 0; i < 4; i++) fill(g, '#5a4632', w * (0.413 + i * 0.0445), h * 0.16, w * 0.04, h * 0.84);
    for (const x of [0.452, 0.4975, 0.5415]) fill(g, '#c8a85a', w * x, h * 0.55, 3, h * 0.12);
  });
  sheet.quad(foot, [front, LOW, -wide(0)], [front, LOW, wide(0)], [front, 0, wide(0)], [front, 0, -wide(0)]);
  for (const s of [-1, 1]) {
    const [p, q] = [v(W - 0.2, 0, s * HALF), v(W - 0.2, RIDGE, 0)];
    const o = mesh(b, new THREE.BoxGeometry(1.6, p.distanceTo(q) + 0.4, 0.55), rafter, W + 0.2, RIDGE / 2, (s * HALF) / 2);
    o.quaternion.setFromUnitVectors(v(0, 1, 0), q.sub(p).normalize());
  }
  // the east end, plain
  tris(b, metal, [v(E, 0, HALF), v(E, 0, -HALF), v(E, RIDGE, 0)]);
  yield* sheet.build(0.06, 0.34, { roughness: 0.4 });
  // solid in steps, as the tent leans in
  for (let y = 0; y < RIDGE - 2; y += 4) b.collider(W, E, -HALF * (1 - y / RIDGE), HALF * (1 - y / RIDGE), y, y + 4, true);
  yield 'cathedral front';

  // the four pavilions, eight-sided, with a dark slit of glass on each side
  const glass = lit(b, { color: 0x2a3038, emissive: 0xffc070, roughness: 0.2 }, 0.02, 0.5);
  for (const [wx, wz] of [[813.1, -1718.6], [839.9, -1718.4], [810.6, -1749.2], [840.5, -1749.4]] as const) {
    const [x, z] = [wx - ORIGIN.x, wz - ORIGIN.z];
    mesh(b, new THREE.CylinderGeometry(4, 4.15, 4.2, 8).rotateY(Math.PI / 8), cream, x, 2.1, z);
    mesh(b, new THREE.CylinderGeometry(4.3, 4.3, 0.3, 8).rotateY(Math.PI / 8), cream, x, 4.3, z);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const o = mesh(b, new THREE.BoxGeometry(0.7, 2.6, 0.08), glass, x + Math.sin(a) * 3.84, 2.2, z + Math.cos(a) * 3.84);
      o.rotation.y = a;
    }
    b.collider(x - 3.8, x + 3.8, z - 3.8, z + 3.8, 0, 4.4, true);
  }
  yield 'cathedral pavilions';
}

/** The needle on its four legs, each face with a pointed way through. */
function* spire(b: DistrictBuilder, glow: Glow): Generator<string> {
  const pale = std(b, { color: 0xddd5c0, roughness: 0.9, side: THREE.DoubleSide });
  const [px, pz] = [-37, -16];
  const outer: readonly (readonly [number, number])[] = [[3, 0], [2.1, 4], [1.45, 9], [0.8, 17], [0.12, 27]];
  const hw = (y: number) => {
    const i = Math.max(1, outer.findIndex(([, h]) => h >= y));
    const [[a, y0], [c, y1]] = [outer[i - 1], outer[i]];
    return a + ((c - a) * (y - y0)) / (y1 - y0);
  };
  const face = new THREE.Shape([...outer.map(([x, y]) => new THREE.Vector2(x, y)), ...[...outer].reverse().map(([x, y]) => new THREE.Vector2(-x, y))]);
  face.holes.push(new THREE.Path([new THREE.Vector2(-2.1, 0.02), new THREE.Vector2(0, 8.6), new THREE.Vector2(2.1, 0.02)]));
  const flat = new THREE.ShapeGeometry(face);
  const p = flat.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, hw(p.getY(i)));
  for (let k = 0; k < 4; k++) mesh(b, flat.clone().rotateY((k * Math.PI) / 2), pale, px, 0, pz);
  flat.computeVertexNormals();
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.collider(px + x * 2.6 - 0.6, px + x * 2.6 + 0.6, pz + z * 2.6 - 0.6, pz + z * 2.6 + 0.6, 0, 6, true);
  const gold = std(b, { color: 0xc8a85a, roughness: 0.35, metalness: 0.7 });
  mesh(b, new THREE.BoxGeometry(0.12, 2, 0.12), gold, px, 28, pz);
  mesh(b, new THREE.BoxGeometry(0.12, 0.12, 1.1), gold, px, 28.4, pz);
  glow.point(px, 29.1, pz, new THREE.Color(0xfff0c0));
  shop(b, ORIGIN, ORIGIN.x + W - 1.6, ORIGIN.z, 'Guardian Angel Cathedral', 'a candle at the door, and the plate that takes casino chips', 'street-cathedral');
  b.building((W + E) / 2, 0, E - W, HALF * 2, '#6a6f78', 'Guardian Angel Cathedral');
  // the palms of the forecourt and along both sides
  const m = new Merger();
  for (const [i, [x, z]] of ([[-31, 9], [-31, -8], [-34, 14], [-15, 17], [-6, 17.5], [3, 17], [16, 16.5], [-6, -17], [4, -17.5]] as const).entries()) {
    palmInto(m, x, z, 7 + (i % 3) * 1.6, i * 7 + 3, 0);
    b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 5, true);
  }
  m.flush(b as unknown as Parameters<Merger['flush']>[0]);
  b.light(0xffe0b0, 24, 40, W - 8, 5, 0, 0);
  yield 'cathedral spire';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(registry, {
    id: 'hero-cathedral',
    zone: 'Guardian Angel Cathedral',
    origin: ORIGIN,
    site: { x0: 787, x1: 862, z0: -1757, z1: -1711 },
    seenFrom: 350, near: LOW_NEAR,
    paving: 0xc9bda4,
    estimate: { vertices: 12000, geometryMB: 0.5, canvasMB: 8 },
    pieces: [tent, spire],
  });
}
