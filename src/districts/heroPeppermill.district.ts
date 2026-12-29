// The Peppermill on the Boulevard (`?district=heroPeppermill`): one storey of glass under a tall brown shingled roof that sweeps up like a tent to a flat
// top, a fat blue tube round its eaves and a blue line round its crown, and the name standing on the slope in slanted letters filled with stripes of neon,
// as in photographs of 2025: blinds behind dark glass, and white stone feet under the roof by the door. The room inside, with
// the fire that burns in the water, is insidePeppermill.district.ts. The outline is OpenStreetMap's (© OpenStreetMap contributors, ODbL: way 160585815).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/realShopCatalogs';
import { DOOR, ORIGIN, SITE, corner } from './heroPeppermillPlan.ts';
import { lit, mesh, picture, std } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Sheet, fill } from './placeKit.ts';
import type { V3 } from './placeKit.ts';
import { clearSolid, raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';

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
    fill(g, '#5b4a44', 0, 0, 128, 128);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) {
      const tone = ['#6a5850', '#594842', '#756259', '#4f403a'][(i * 3 + j * 5) % 4];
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
  const blue = lit(b, { color: 0x0b1a96, emissive: 0x1428ff, roughness: 0.75 }, 0.03, 1.1);
  const belt = (r: THREE.Vector3[], y0: number, y1: number, out: number) => {
    const mid = r.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(0.25);
    const wide = r.map((p) => p.clone().addScaledVector(p.clone().sub(mid).setY(0).normalize(), out));
    quads(blue, wide.map((p, e) => {
      const q = wide[(e + 1) % 4];
      return [q.clone().setY(y0), p.clone().setY(y0), p.clone().setY(y1), q.clone().setY(y1)] as const;
    }));
  };
  // the tube round the eaves, half a circle deep, in lengths joined by collars of metal
  const collar = std(b, { color: 0xb8bcc8, roughness: 0.3, metalness: 0.8 });
  const low = ring(0);
  const core = low.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(0.25);
  const round = Array.from({ length: 7 }, (_, j) => {
    const a = (j / 6) * Math.PI - Math.PI / 2;
    return low.map((p) => p.clone().addScaledVector(p.clone().sub(core).setY(0).normalize(), Math.cos(a) * 0.42).setY(3.47 + Math.sin(a) * 0.32));
  });
  const skin: (readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3])[] = [];
  for (let j = 0; j < 6; j++) for (let e = 0; e < 4; e++) skin.push([round[j][(e + 1) % 4], round[j][e], round[j + 1][e], round[j + 1][(e + 1) % 4]]);
  quads(blue, skin);
  for (const e of [0, 3]) {
    const [p, q] = [low[e], low[(e + 1) % 4]];
    const n = Math.round(p.distanceTo(q) / 2.9);
    for (let i = 1; i < n; i++) {
      const c = p.clone().lerp(q, i / n);
      const o = mesh(b, new THREE.CylinderGeometry(0.35, 0.35, 0.07, 14), collar, c.x, 3.47, c.z);
      o.rotation.set(0, -Math.atan2(q.z - p.z, q.x - p.x), Math.PI / 2, 'YXZ');
    }
  }
  belt(top, TOP - 0.1, TOP + 0.45, 0.12);
  const eave = ring(0);
  quads(std(b, { color: 0xd8d2c6, roughness: 0.9 }), [[eave[0], eave[1], eave[2], eave[3]].map((p) => p.clone().setY(3.18)) as unknown as readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]]);
  for (const [u, v, r] of [[0.46, 0.45, 0.55], [0.52, 0.55, 0.8], [0.58, 0.46, 0.5]] as const) {
    const p = V(corner(u, v), TOP + 0.7);
    mesh(b, new THREE.CylinderGeometry(r, r, 1.4, 14), std(b, { color: 0xa8a59e, roughness: 0.5, metalness: 0.5 }), p.x, p.y, p.z);
  }
  yield 'peppermill roof';

  // dark glass on two sides, blue posts between the panes
  const sheet = new Sheet(b, 2048, true);
  const wall = (a: readonly [number, number], c: readonly [number, number], door?: number) => {
    const [p, q] = [V(corner(...a), 0), V(corner(...c), 0)];
    const len = p.distanceTo(q);
    const cell = sheet.cell(len * 40, 3.2 * 40, (g, w, h, dark) => {
      // dark glass, and through it the ceiling's tubes, the lamps over the tables, and white slats
      const back = g.createLinearGradient(0, 0, 0, h);
      back.addColorStop(0, dark ? '#3a1c6a' : '#23212c');
      back.addColorStop(0.5, dark ? '#241046' : '#1a1922');
      back.addColorStop(1, dark ? '#120a26' : '#131218');
      g.fillStyle = back;
      g.fillRect(0, 0, w, h);
      fill(g, dark ? '#ff4ac8' : '#6a3a68', 0, 14, w, 3);
      fill(g, dark ? '#4a5aff' : '#343a70', 0, 20, w, 3);
      for (let x = 60; x < w; x += 144) {
        g.fillStyle = dark ? '#eafcff' : '#8fb8c4';
        g.beginPath();
        g.ellipse(x, 66, 17, 7, 0, 0, 7);
        g.fill();
        g.fillStyle = dark ? '#2a6af0' : '#2a4a7a';
        g.beginPath();
        g.ellipse(x, 62, 17, 14, 0, Math.PI, 0);
        g.fill();
      }
      g.globalAlpha = dark ? 0.3 : 0.42;
      for (let y = 0; y < h * 0.74; y += 6) fill(g, '#e6e8f0', 0, y, w, 2);
      g.globalAlpha = 1;
      fill(g, dark ? '#141c4a' : '#1f3080', 0, h - 26, w, 26);
      for (let i = 0; i <= Math.round(len / 3.6); i++) fill(g, dark ? '#2030a0' : '#24389c', (i * w) / Math.round(len / 3.6) - 6, 0, 12, h);
      if (door) {
        fill(g, dark ? '#3a2050' : '#2a2830', w * door - 62, 10, 124, h - 10);
        for (const s of [-60, 2]) {
          g.strokeStyle = '#c8b070';
          g.lineWidth = 5;
          g.strokeRect(w * door + s, 16, 56, h - 18);
        }
      }
    });
    sheet.quad(cell, T(p.clone().setY(3.2)), T(q.clone().setY(3.2)), T(q), T(p));
  };
  wall([0, 0], [0, 1]); // the west side, towards the Boulevard
  wall([1, 0], [0, 0], 0.66); // the north side: the door
  // plain walls where the neighbor stands close, and at the back
  const plain = ([[[0, 1], [1, 1]], [[1, 1], [1, 0]]] as const).map(([a, c]) => {
    const [p, q] = [V(corner(a[0], a[1]), 0), V(corner(c[0], c[1]), 0)];
    return [p, q, q.clone().setY(3.2), p.clone().setY(3.2)] as const;
  });
  quads(std(b, { color: 0xa39486, roughness: 0.9 }), plain);

  // the name, on its legs, on the slope towards the Boulevard
  const legs = std(b, { color: 0x2a2a30, roughness: 0.6, metalness: 0.5 });
  const [a, c] = [V(corner(0.066, 0.35), 4.7), V(corner(0.066, 0.9), 4.7)];
  const name = sheet.cell(1200, 250, (g, w, h, dark) => {
    g.clearRect(0, 0, w, h);
    const say = (paint: (s: string, x: number, y: number) => void) => {
      g.save();
      g.font = "900 200px 'Elephant', 'Bodoni MT Black', 'Rockwell Extra Bold', Georgia, serif";
      const wide = g.measureText('Peppermill').width;
      g.transform((w * 0.92) / wide, 0, -0.24, 1, w / 2 + h * 0.03, h * 0.7);
      g.textAlign = 'center';
      g.lineJoin = 'round';
      paint('Peppermill', 0, 0);
      g.restore();
    };
    const line = (wide: number, color: string) => {
      g.lineWidth = wide;
      g.strokeStyle = color;
      say((s, x, y) => g.strokeText(s, x, y));
    };
    // the letters' fat bodies, tubes in rows across them, and round all that a white tube and a blue one
    line(17, '#160a2c');
    g.fillStyle = '#160a2c';
    say((s, x, y) => g.fillText(s, x, y));
    g.globalCompositeOperation = 'source-atop';
    const hues = ['#ff2ac8', '#c030ff', '#ff8a1a', '#ff2a3a', '#3a5aff', '#c030ff', '#2ad85a', '#ff2ac8'];
    for (let y = 4, n = 0; y < h; y += 14, n++) {
      g.globalAlpha = dark ? 1 : 0.8;
      fill(g, hues[n % hues.length], 0, y, w, 8);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-over';
    line(23, dark ? '#b8c4ff' : '#c4c8dc');
    line(32, dark ? '#1a30ff' : '#26348c');
    g.globalCompositeOperation = 'source-over';
  });
  const tall = 3.1;
  sheet.quad(name, T(a.clone().setY(4.7 + tall)), T(c.clone().setY(4.7 + tall)), T(c), T(a));
  for (let i = 0; i <= 8; i++) {
    const f = a.clone().lerp(c, (i + 0.4) / 8.8);
    mesh(b, new THREE.BoxGeometry(0.09, 1.3, 0.09), legs, f.x + 0.12, 4.6, f.z);
  }
  yield* sheet.build(0.12, 1.05, { alphaTest: 0.5, roughness: 0.35 });

  // white rough stone, wide at the foot, under the eaves on the door's side
  const stone = std(b, { color: 0xe6e0d6, roughness: 1, flatShading: true });
  for (const u of [0.004, 0.22, 0.46, 0.72]) {
    const p = V(corner(u, -0.022), 0);
    mesh(b, new THREE.LatheGeometry([[1.15, 0], [0.86, 0.4], [0.56, 1.1], [0.42, 2], [0.5, 2.7], [0.72, 3.3]].map(([r, y]) => new THREE.Vector2(r, y)), 9), stone, p.x, 0, p.z);
    b.collider(p.x - 0.6, p.x + 0.6, p.z - 0.6, p.z + 0.6, 0, 3.2, true);
  }

  // the clipped hedge under the long windows, and its curb
  const hedge = std(b, { color: 0x3f5a2a, roughness: 1 });
  const curb = std(b, { color: 0xd8d4ca, roughness: 0.9 });
  for (let i = 0; i < 12; i++) {
    const h = V(corner(-0.026, 0.1 + ((i + 0.5) / 12) * 0.9), 0.45);
    const o = mesh(b, new THREE.BoxGeometry(0.9, 0.9 + (i % 3) * 0.05, 2), hedge, h.x, h.y, h.z);
    const c = mesh(b, new THREE.BoxGeometry(0.16, 0.3, 2), curb, h.x - 0.62, 0.02, h.z);
    o.rotation.y = c.rotation.y = -0.0224;
    b.collider(h.x - 0.7, h.x + 0.45, h.z - 1, h.z + 1, 0, 0.9, true);
  }
  clearSolid(b, SITE, ORIGIN, 0, TOP * 0.55, [], 2);
  const [dx, dz] = DOOR;
  b.shopSpots.push({ kind: 'store', position: b.toWorld(dx - ORIGIN.x, 0, dz - 1.4 - ORIGIN.z), radius: 2.2, label: 'Peppermill', hint: 'the fruit plate for four, eaten by one', catalog: 'street-peppermill' });
  b.building(0, 0, 38, 26, '#5a3a8a', 'Peppermill');
  for (const e of [0, 3]) {
    const [m, n] = [eave[e], eave[(e + 1) % 4]];
    glow.line(m.clone().setY(3.1), n.clone().setY(3.1), new THREE.Color(0x4a6aff));
  }
  b.light(0x6a7aff, 9, 20, -25, 2.4, 0, 0);
  yield 'peppermill';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(registry, {
    id: 'hero-peppermill',
    zone: 'Peppermill Restaurant & Fireside Lounge',
    origin: ORIGIN,
    site: { x0: 841.8, x1: 885, z0: -2097, z1: -2065.4 },
    seenFrom: 330, near: LOW_NEAR,
    paving: 0x8d8880,
    estimate: { vertices: 4000, geometryMB: 0.3, canvasMB: 8 },
    pieces: [build],
  });
}
