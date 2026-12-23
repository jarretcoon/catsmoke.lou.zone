// The Peppermill on the Boulevard (`?district=heroPeppermill`): one storey of glass under a tall brown shingled roof that sweeps up like a tent to a flat
// top, blue bands round its eaves and its crown, and the name standing on the slope in fat letters, mint by day and green at night. The room inside, with
// the fire that burns in the water, is insidePeppermill.district.ts. The outline is OpenStreetMap's (© OpenStreetMap contributors, ODbL: way 160585815).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/realShopCatalogs';
import { DOOR, ORIGIN, SITE, corner } from './heroPeppermillPlan.ts';
import { lit, mesh, picture, std } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Sheet, fill, glass, type } from './placeKit.ts';
import type { V3 } from './placeKit.ts';
import { clearSolid, raiseDistrict } from './rowKit.ts';

const EAVE = 3.75;
const TOP = 10;
/** Out past the walls, and how far in the crown stands (shares of the length and the depth). */
const OVER = 1;
const CROWN = [0.38, 0.4] as const;

const V = (p: readonly [number, number], y: number) => new THREE.Vector3(p[0] - ORIGIN.x, y, p[1] - ORIGIN.z);
const T = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];

/** The roof's four corners at `k` of the way from the eaves to the crown: it starts out nearly flat and ends nearly upright. */
function ring(k: number): THREE.Vector3[] {
  const y = EAVE + (TOP - EAVE) * Math.pow(k, 2.1);
  const s = -OVER / 38 + (CROWN[0] + OVER / 38) * k;
  const t = -OVER / 26 + (CROWN[1] + OVER / 26) * k;
  return ([[s, t], [1 - s, t], [1 - s, 1 - t], [s, 1 - t]] as const).map(([u, v]) => V(corner(u, v), y));
}

function* build(b: DistrictBuilder, glow: Glow): Generator<string> {
  const quads = (m: THREE.Material, list: readonly (readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3])[], tile = 0) => {
    const pos: number[] = [];
    const uv: number[] = [];
    for (const [p, q, r, s] of list) {
      const w = tile ? p.distanceTo(q) / tile : 1;
      const h = tile ? p.distanceTo(s) / tile : 1;
      for (const [v, u, k] of [[p, 0, 0], [q, w, 0], [r, w, h], [p, 0, 0], [r, w, h], [s, 0, h]] as const) {
        pos.push(v.x, v.y, v.z);
        uv.push(u, k);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return mesh(b, g, m);
  };
  const shingle = std(b, { map: picture(b, 128, 128, (g) => {
    fill(g, '#6d5647', 0, 0, 128, 128);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) {
      const tone = ['#7d6554', '#6a5344', '#8a715f', '#5f4a3d'][(i * 3 + j * 5) % 4];
      fill(g, tone, i * 16 - (j % 2) * 8, j * 16, 15, 13);
      fill(g, '#3f3028', i * 16 - (j % 2) * 8, j * 16 + 13, 16, 3);
    }
  }), roughness: 0.95 });
  const slopes: (readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3])[] = [];
  const N = 9;
  for (let i = 0; i < N; i++) {
    const [lo, hi] = [ring(i / N), ring((i + 1) / N)];
    for (let e = 0; e < 4; e++) slopes.push([lo[(e + 1) % 4], lo[e], hi[e], hi[(e + 1) % 4]]);
  }
  quads(shingle, slopes, 2.4);
  const top = ring(1);
  quads(std(b, { color: 0x3a3532, roughness: 0.95 }), [[top[3], top[2], top[1], top[0]]]);
  // the blue bands: enamel by day, neon after dark
  const blue = lit(b, { color: 0x1b2fa8, emissive: 0x2a48ff, roughness: 0.35 }, 0.05, 1.6);
  const belt = (r: THREE.Vector3[], y0: number, y1: number, out: number) => {
    const mid = r.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(0.25);
    const wide = r.map((p) => p.clone().addScaledVector(p.clone().sub(mid).setY(0).normalize(), out));
    quads(blue, wide.map((p, e) => {
      const q = wide[(e + 1) % 4];
      return [q.clone().setY(y0), p.clone().setY(y0), p.clone().setY(y1), q.clone().setY(y1)] as const;
    }));
  };
  belt(ring(0), 3.15, 3.8, 0.02);
  belt(top, TOP - 0.1, TOP + 0.45, 0.12);
  const eave = ring(0);
  quads(std(b, { color: 0xd8d2c6, roughness: 0.9 }), [[eave[0], eave[1], eave[2], eave[3]].map((p) => p.clone().setY(3.18)) as unknown as readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]]);
  for (const [u, v, r] of [[0.46, 0.45, 0.55], [0.52, 0.55, 0.8], [0.58, 0.46, 0.5]] as const) {
    const p = V(corner(u, v), TOP + 0.7);
    mesh(b, new THREE.CylinderGeometry(r, r, 1.4, 14), std(b, { color: 0xa8a59e, roughness: 0.5, metalness: 0.5 }), p.x, p.y, p.z);
  }
  yield 'peppermill roof';

  // the glass all round, blue posts between the panes, and a back wall that has none
  const sheet = new Sheet(b, 2048, true);
  const wall = (a: readonly [number, number], c: readonly [number, number], door?: number) => {
    const [p, q] = [V(corner(...a), 0), V(corner(...c), 0)];
    const len = p.distanceTo(q);
    const cell = sheet.cell(len * 40, 3.2 * 40, (g, w, h, dark) => {
      glass({ goods: 'tables', metres: len, tall: 3.2, door, room: '#c06aff', paint: ['#7a1e8a', '#ff5ad8', '#3a8bff'] })(g, w, h, dark);
      for (let i = 0; i <= Math.round(len / 4.2); i++) fill(g, dark ? '#1a2a70' : '#24409c', (i * w) / Math.round(len / 4.2) - 5, 0, 10, h);
    });
    sheet.quad(cell, T(p.clone().setY(3.2)), T(q.clone().setY(3.2)), T(q), T(p));
  };
  wall([0, 1], [1, 1]); // the south side, along the drive
  wall([0, 0], [0, 1], 0.5); // the west side: the door
  wall([1, 0], [0, 0]);
  const [p, q] = [V(corner(1, 1), 0), V(corner(1, 0), 0)];
  quads(std(b, { color: 0xa39486, roughness: 0.9 }), [[p, q, q.clone().setY(3.2), p.clone().setY(3.2)]]);

  // the name, on its legs, on the slope over the drive
  const legs = std(b, { color: 0x2a2a30, roughness: 0.6, metalness: 0.5 });
  const [a, c] = [V(corner(0.37, 0.9), 4.9), V(corner(0.79, 0.9), 4.9)];
  const name = sheet.cell(1200, 250, (g, w, h, dark) => {
    g.clearRect(0, 0, w, h);
    type(g, 'Peppermill', w / 2, h / 2, w * 0.98, h * 0.94, { font: "900 100px 'Elephant', 'Bodoni MT Black', 'Rockwell Extra Bold', Georgia, serif", color: dark ? '#4dff86' : '#d6fff0', edge: dark ? '#1fae4e' : '#3c8f86', edgeW: 0.03 });
  });
  const tall = 3.3;
  sheet.quad(name, T(a.clone().setY(4.9 + tall)), T(c.clone().setY(4.9 + tall)), T(c), T(a));
  for (let i = 0; i <= 8; i++) {
    const f = a.clone().lerp(c, (i + 0.4) / 8.8);
    mesh(b, new THREE.BoxGeometry(0.09, 1.1, 0.09), legs, f.x, 4.7, f.z - 0.1);
  }
  yield* sheet.build(0.12, 1.05, { alphaTest: 0.5, roughness: 0.35 });

  // the clipped hedge along the drive
  const hedge = std(b, { color: 0x3f5a2a, roughness: 1 });
  for (let i = 0; i < 12; i++) {
    const h = V(corner((i + 0.5) / 12, 1.045), 0.45);
    const o = mesh(b, new THREE.BoxGeometry(3.25, 0.9 + (i % 3) * 0.05, 0.9), hedge, h.x, h.y, h.z);
    o.rotation.y = -0.0224;
    b.collider(h.x - 1.6, h.x + 1.6, h.z - 0.45, h.z + 0.45, 0, 0.9, true);
  }
  clearSolid(b, SITE, ORIGIN, 0, TOP * 0.55, [], 2);
  const [dx, dz] = DOOR;
  b.shopSpots.push({ kind: 'store', position: b.toWorld(dx - 1.4 - ORIGIN.x, 0, dz - ORIGIN.z), radius: 2.2, label: 'Peppermill', hint: 'the fruit plate for four, eaten by one', catalog: 'street-peppermill' });
  b.building(0, 0, 38, 26, '#5a3a8a', 'Peppermill');
  for (const e of [0, 3]) {
    const [m, n] = [eave[e], eave[(e + 1) % 4]];
    glow.line(m.clone().setY(3.1), n.clone().setY(3.1), new THREE.Color(0x4a6aff));
  }
  b.light(0x6a7aff, 40, 26, 0, 3, 16, 0);
  yield 'peppermill';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(registry, {
    id: 'hero-peppermill',
    zone: 'Peppermill Restaurant & Fireside Lounge',
    origin: ORIGIN,
    site: { x0: 842.6, x1: 885, z0: -2096, z1: -2065.4 },
    seenFrom: 330,
    paving: 0x8d8880,
    estimate: { vertices: 4000, geometryMB: 0.3, canvasMB: 8 },
    pieces: [build],
  });
}
