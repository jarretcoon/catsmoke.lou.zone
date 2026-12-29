// The lake on its mapped outline: dark water, the stone balustrade and lamps round it, and the fountains - a long line of jets, an inner line and
// two rings, which run a repeating show (rolling wave, swinging jets, tall bursts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { GROUND_FLOOR_OFFSET, GROUND_FLOOR_UNITS } from '../world/buildingKit.ts';
import { Beams, lid, lit, local, mesh, picture, std } from './heroBellagioKit.ts';
import type { Glow } from './heroBellagioKit.ts';
import { LAKE, ORIGIN } from './heroBellagioPlan.ts';

/** The ground the district paves, world metres. */
export const SITE = { x0: -660, x1: -40, z0: 40, z1: 540 } as const;

export interface Jet {
  x: number;
  z: number;
  /** How far along its own row the jet is, 0 to 1, which times its part in the show. */
  at: number;
  row: 'front' | 'back' | 'ring' | 'burst' | 'mist';
}

/** Where the nozzles are (world metres). */
export function jets(): Jet[] {
  const out: Jet[] = [];
  const row = (n: number, row_: Jet['row'], x: (t: number) => number, z: (t: number) => number) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      out.push({ x: x(t), z: z(t), at: t, row: row_ });
    }
  };
  row(78, 'front', (t) => -84 + 14 * Math.sin(t * Math.PI), (t) => 128 + 232 * t);
  row(46, 'back', (t) => -128 + 16 * Math.sin(t * Math.PI), (t) => 140 + 186 * t);
  for (const [cx, cz] of [[-103, 195], [-106, 290]]) {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      out.push({ x: cx + Math.cos(a) * 17, z: cz + Math.sin(a) * 17, at: i / 32, row: 'ring' });
    }
  }
  row(8, 'burst', (t) => -102 + 8 * Math.sin(t * Math.PI), (t) => 150 + 190 * t);
  // the spray that lies on the water under the front line
  row(30, 'mist', (t) => -84 + 14 * Math.sin(t * Math.PI), (t) => 128 + 232 * t);
  return out;
}

/** How high a jet stands (m), how far it leans along z (radians), `t` seconds into the show. */
export function show(j: Jet, t: number): { height: number; lean: number } {
  const s = ((t % 48) + 48) % 48;
  if (j.row === 'mist') return { height: 3.2, lean: 0 };
  if (s < 18) {
    // a wave running down the lines
    const w = Math.max(0, Math.sin(j.at * 14 - s * 2.2));
    return { height: j.row === 'burst' ? 3 : 6 + 24 * w * w, lean: 0 };
  }
  if (s < 33) {
    // the jets swinging in time
    const lean = 0.42 * Math.sin(s * 2.1 + (j.row === 'back' ? Math.PI : 0) + j.at * 3);
    return { height: j.row === 'burst' ? 3 : j.row === 'ring' ? 14 : 19, lean };
  }
  // the tall bursts over a low curtain
  if (j.row === 'burst') return { height: 8 + 62 * Math.max(0, Math.sin((s - 33) * 0.85 + j.at * 5)), lean: 0 };
  return { height: j.row === 'ring' ? 20 : 9, lean: 0 };
}

/** How far under road level the paving lies, so that the roads on the site are drawn over it (and it over the Strip's bare ground). */
const PAVING_Y = -0.012;

/** The paving of the site with the lake cut out of it, so that water and ground never lie on each other. */
function paving(b: DistrictBuilder, m: THREE.Material, hole: THREE.Vector2[]): void {
  const x = (wx: number) => wx - ORIGIN.x;
  const z = (wz: number) => wz - ORIGIN.z;
  const rect = [new THREE.Vector2(x(SITE.x0), z(SITE.z0)), new THREE.Vector2(x(SITE.x1), z(SITE.z0)), new THREE.Vector2(x(SITE.x1), z(SITE.z1)), new THREE.Vector2(x(SITE.x0), z(SITE.z1))];
  const inner = [...hole];
  const faces = THREE.ShapeUtils.triangulateShape(rect, [inner]);
  const all = [...rect, ...inner];
  const pos: number[] = [];
  const uv: number[] = [];
  for (const f of faces) {
    const [a, c, d] = f.map((i) => all[i]);
    const up = (c.y - a.y) * (d.x - a.x) - (c.x - a.x) * (d.y - a.y) > 0;
    for (const p of up ? [a, c, d] : [a, d, c]) {
      pos.push(p.x, PAVING_Y, p.y);
      uv.push(p.x / 8, p.y / 8);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  mesh(b, g, m).castShadow = false;
}

export function* buildLake(b: DistrictBuilder, glow: Glow): Generator<string> {
  const ground = std(b, { color: 0xb3a58c, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: GROUND_FLOOR_OFFSET, polygonOffsetUnits: GROUND_FLOOR_UNITS });
  const water = lit(b, { color: 0x2b5a66, emissive: 0x14222e, roughness: 0.34, metalness: 0.08, polygonOffset: true, polygonOffsetFactor: GROUND_FLOOR_OFFSET, polygonOffsetUnits: GROUND_FLOOR_UNITS }, 0, 1);
  const stone = std(b, { color: 0xe3d8bc, roughness: 0.85 });
  const iron = std(b, { color: 0x2c2c2e, roughness: 0.6, metalness: 0.5 });
  const globe = lit(b, { color: 0xfff2d0, emissive: 0xffd48a, roughness: 0.5 }, 0.05, 1.5);

  const shore = local(LAKE);
  paving(b, ground, shore);
  lid(b, shore, 0.02, water);
  yield 'water';

  // the balustrade: a rail and a curb on posts, and boxes the cat cannot pass through
  const rail = new Beams();
  for (let i = 0; i < shore.length; i++) {
    const a = shore[i];
    const c = shore[(i + 1) % shore.length];
    const len = a.distanceTo(c);
    if (len < 0.05) continue;
    for (const [y, w] of [[1.0, 0.3], [0.2, 0.5]]) rail.add(new THREE.Vector3(a.x, y, a.y), new THREE.Vector3(c.x, y, c.y), w);
    const posts = Math.max(1, Math.round(len / 1.6));
    for (let k = 0; k < posts; k++) {
      const px = a.x + ((c.x - a.x) * k) / posts;
      const pz = a.y + ((c.y - a.y) * k) / posts;
      rail.add(new THREE.Vector3(px, 0.2, pz), new THREE.Vector3(px, 1.0, pz), 0.22);
    }
    // one box for a face that runs along an axis, a chain of small ones for a slanting face
    const dx = Math.abs(c.x - a.x);
    const dz = Math.abs(c.y - a.y);
    const n = Math.min(dx, dz) < 0.6 ? 1 : Math.ceil(len / 1.2);
    for (let k = 0; k < n; k++) {
      const x0 = a.x + ((c.x - a.x) * k) / n;
      const x1 = a.x + ((c.x - a.x) * (k + 1)) / n;
      const z0 = a.y + ((c.y - a.y) * k) / n;
      const z1 = a.y + ((c.y - a.y) * (k + 1)) / n;
      b.collider(Math.min(x0, x1) - 0.2, Math.max(x0, x1) + 0.2, Math.min(z0, z1) - 0.2, Math.max(z0, z1) + 0.2, 0, 1.1, true);
    }
  }
  rail.build(b, stone);
  yield 'balustrade';

  // lamp posts along the Strip side
  for (let wz = 88; wz <= 372; wz += 14) {
    const px = -44 - ORIGIN.x;
    const pz = wz - ORIGIN.z;
    mesh(b, new THREE.CylinderGeometry(0.09, 0.14, 4.2, 6), iron, px, 2.1, pz);
    mesh(b, new THREE.SphereGeometry(0.34, 8, 6), globe, px, 4.4, pz);
    b.collider(px - 0.15, px + 0.15, pz - 0.15, pz + 0.15, 0, 4.2, true);
    glow.point(px, 4.4, pz, new THREE.Color(0xffd48a));
  }
  yield 'lamps';
}

/** Two crossed upright cards to a jet, moved every frame. Returns the mesh to add after the bake. */
export function buildFountains(b: DistrictBuilder, glow: Glow): THREE.Mesh {
  const list = jets();
  const lx = (j: Jet) => j.x - ORIGIN.x;
  const lz = (j: Jet) => j.z - ORIGIN.z;
  const spray = picture(
    b,
    64,
    256,
    (g) => {
      g.clearRect(0, 0, 64, 256);
      // soft-edged white water, solid low down and breaking into drops toward the top
      for (let y = 0; y < 256; y++) {
        const up = 1 - y / 256;
        const a = 0.75 * Math.min(1, (1 - up) * 2.6 + 0.12);
        const across = g.createLinearGradient(0, 0, 64, 0);
        across.addColorStop(0, 'rgba(255,255,255,0)');
        across.addColorStop(0.5, `rgba(255,255,255,${a.toFixed(3)})`);
        across.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = across;
        g.fillRect(0, y, 64, 1);
      }
      for (let i = 0; i < 420; i++) {
        const y = b.rand() * 190;
        g.fillStyle = `rgba(255,255,255,${(0.25 + 0.6 * b.rand()).toFixed(2)})`;
        g.fillRect(6 + b.rand() * 50, y, 2, 3 + b.rand() * 4);
      }
    },
    false,
  );
  const water = b.res.material(new THREE.MeshBasicMaterial({ map: spray, color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
  const pos = new Float32Array(list.length * 36);
  const uv = new Float32Array(list.length * 24);
  const corners = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
  for (let i = 0; i < uv.length; i += 12) uv.set(corners, i);
  const g = b.res.geometry(new THREE.BufferGeometry());
  const attr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', attr);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  // the whole lake and the tallest burst, so it never needs working out again
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(-105 - ORIGIN.x, 35, 244 - ORIGIN.z), 170);
  const place = (t: number) => {
    let n = 0;
    for (const j of list) {
      const { height, lean } = show(j, t);
      // thin at the nozzle and fanning out as it climbs; the mist is the other way about
      const [low, high] = j.row === 'burst' ? [1.1, 3.4] : j.row === 'mist' ? [5.5, 4] : [0.35, 1.2];
      const tx = lx(j);
      const tz = lz(j) + Math.sin(lean) * height;
      const y = Math.cos(lean) * height;
      // the mist is one sheet along its line; the second card folds away, or it would show as a spike from the side
      for (const [dx, dz] of [[j.row === 'mist' ? 0 : 1, 0], [0, 1]]) {
        const ax = dx * low;
        const az = dz * low;
        const bx = dx * high;
        const bz = dz * high;
        const quad = [
          lx(j) - ax, 0, lz(j) - az, lx(j) + ax, 0, lz(j) + az, tx + bx, y, tz + bz,
          lx(j) - ax, 0, lz(j) - az, tx + bx, y, tz + bz, tx - bx, y, tz - bz,
        ];
        pos.set(quad, n);
        n += quad.length;
      }
    }
    attr.needsUpdate = true;
  };
  place(0);
  const jetsMesh = new THREE.Mesh(g, water);
  const warm = new THREE.Color(0xffd9a0);
  const white = new THREE.Color(0xffffff);
  b.every((_dt, t, night) => {
    water.color.copy(white).lerp(warm, night);
    place(t);
  });
  for (const j of list) if (j.row !== 'mist') glow.point(lx(j), 0.3, lz(j), warm);
  return jetsMesh;
}
