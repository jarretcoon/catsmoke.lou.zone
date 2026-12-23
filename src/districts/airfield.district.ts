// The airport beside the Welcome sign: what a driver sees east of the Boulevard. The ramp's concrete and asphalt, taxiways and runways with
// their paint, the helicopter pads, parked business jets and helicopters (scenery: nothing opens, moves or offers a prompt), a chain-link
// fence with barbed wire that Lou cannot pass, and lights after dark. Shapes from data/osm/airfield.json (scripts/airfield-data.mjs),
// everything else from airfieldPlan.ts. The terminals are not part of it.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Merger } from '../world/southKit.ts';
import { CAR_PARK, DARK_APRON, FENCE, FENCE_STOP, FENCE_TOP, JETS, LOTS, fenceBoxes, fenceRuns, inside } from './airfieldPlan.ts';
import type { Pt } from './airfieldPlan.ts';
import { fencePaint, helicopter, jet, signPaint, speckle } from './airfieldKit.ts';
import type { Craft } from './airfieldKit.ts';

interface Shape {
  id: number;
  k: string;
  ref: string;
  width?: number;
  pts: Array<[number, number]>;
}

const DATA = import.meta.glob('../../data/osm/airfield.json', { import: 'default' }) as Record<string, () => Promise<{ shapes: Shape[] }>>;

export const AIRFIELD_ID = 'airfield';
/** Heights of the flat layers, all a little under the roads' surface (the roads are 0 and down to -0.012). */
const Y = { earth: -0.05, lot: -0.017, concrete: -0.019, asphalt: -0.016, paint: -0.0095 };
const SCHEMES = [0x1f3a68, 0xa3272b, 0x8b8f94];
const HELI_SCHEMES = [0xb01f24, 0x23262b, 0xd9a514];

const bounds = FENCE.reduce((q, [x, z]) => ({ minX: Math.min(q.minX, x), maxX: Math.max(q.maxX, x), minZ: Math.min(q.minZ, z), maxZ: Math.max(q.maxZ, z) }), { minX: 1e9, maxX: -1e9, minZ: 1e9, maxZ: -1e9 });

/** Flat triangles in one growing list, tinted per piece; u and v are world metres over `tile`. */
class Flat {
  readonly pos: number[] = [];
  readonly uv: number[] = [];
  readonly col: number[] = [];
  private readonly ox: number;
  private readonly oz: number;
  private readonly tile: number;
  constructor(ox: number, oz: number, tile: number) {
    this.ox = ox;
    this.oz = oz;
    this.tile = tile;
  }
  private put(x: number, y: number, z: number, c: THREE.Color): void {
    this.pos.push(x - this.ox, y, z - this.oz);
    this.uv.push(x / this.tile, z / this.tile);
    this.col.push(c.r, c.g, c.b);
  }
  /** A triangle that faces up, whichever way its corners were given. */
  tri(a: Pt, b: Pt, d: Pt, y: number, c: THREE.Color): void {
    const up = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]);
    for (const p of up > 0 ? [a, b, d] : [a, d, b]) this.put(p[0], y, p[1], c);
  }
  quad(a: Pt, b: Pt, d: Pt, e: Pt, y: number, c: THREE.Color): void {
    this.tri(a, b, d, y, c);
    this.tri(a, d, e, y, c);
  }
  polygon(pts: readonly Pt[], y: number, colour: number): void {
    const c = new THREE.Color(colour);
    const ring = pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1] ? pts.slice(0, -1) : pts;
    const faces = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [i, j, k] of faces) this.tri(ring[i], ring[j], ring[k], y, c);
  }
  /** A band `width` wide along a line, mitred at its bends. */
  ribbon(pts: readonly Pt[], width: number, y: number, colour: number): void {
    if (pts.length < 2) return;
    const c = new THREE.Color(colour);
    const side = pts.map((p, i): Pt => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(-(b[1] - a[1]) / l) * (width / 2), ((b[0] - a[0]) / l) * (width / 2)];
    });
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]];
      this.quad([p[0] + side[i - 1][0], p[1] + side[i - 1][1]], [q[0] + side[i][0], q[1] + side[i][1]], [q[0] - side[i][0], q[1] - side[i][1]], [p[0] - side[i - 1][0], p[1] - side[i - 1][1]], y, c);
    }
  }
  mesh(b: DistrictBuilder, material: THREE.Material): void {
    if (!this.pos.length) return;
    const g = b.res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const normals = new Float32Array(this.pos.length);
    for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    mesh.receiveShadow = true;
    b.add(mesh);
  }
}

/** The parts of a line inside the fence (with `keep` m to spare from the fence box), cut every few metres. */
function runsInside(pts: ReadonlyArray<[number, number]>, keep: number): Pt[][] {
  const ok = ([x, z]: Pt) => x > bounds.minX + keep && x < bounds.maxX - keep && z > bounds.minZ + keep && z < bounds.maxZ - keep && inside(FENCE, x, z);
  const runs: Pt[][] = [];
  let run: Pt[] = [];
  const end = () => {
    if (run.length > 1) runs.push(run);
    run = [];
  };
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const [bx, bz] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 6));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const p: Pt = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      if (ok(p)) run.push(p);
      else end();
    }
  }
  end();
  return runs;
}

/** Points every `every` m along a run: [x, z, unit dx, unit dz]. */
function along(run: readonly Pt[], every: number, start = every / 2): Array<[number, number, number, number]> {
  const out: Array<[number, number, number, number]> = [];
  let walked = 0;
  let next = start;
  for (let i = 1; i < run.length; i++) {
    const [ax, az] = run[i - 1];
    const [bx, bz] = run[i];
    const len = Math.hypot(bx - ax, bz - az);
    while (len > 0 && next <= walked + len) {
      const f = (next - walked) / len;
      out.push([ax + (bx - ax) * f, az + (bz - az) * f, (bx - ax) / len, (bz - az) / len]);
      next += every;
    }
    walked += len;
  }
  return out;
}

/** The pads' centres, and which of them has a helicopter standing on it. */
export function padsOf(shapes: readonly Shape[]): Array<{ x: number; z: number; full: boolean }> {
  return shapes
    .filter((s) => s.k === 'helipad')
    .map((s) => {
      const ring = s.pts.slice(0, -1);
      return { x: ring.reduce((q, p) => q + p[0], 0) / ring.length, z: ring.reduce((q, p) => q + p[1], 0) / ring.length };
    })
    .filter((p) => p.x < 260 && inside(FENCE, p.x, p.z))
    .map((p, i) => ({ ...p, full: i % 4 !== 2 }));
}

function canvas(b: DistrictBuilder, w: number, h: number, paint: (c: HTMLCanvasElement) => void): THREE.CanvasTexture {
  const c = b.res.canvas(w, h);
  paint(c);
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function* build(b: DistrictBuilder, shapes: readonly Shape[]): Generator<string> {
  const { x: ox, z: oz } = b.frame;
  const std = (o: THREE.MeshStandardMaterialParameters) => b.res.material(new THREE.MeshStandardMaterial(o));
  const tiled = (t: THREE.CanvasTexture) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const stones = tiled(canvas(b, 256, 256, (c) => speckle(c, ['#e9e9e9', '#ffffff', '#c9c9c9', '#d8d8d8', '#b4b4b4'], 3, 11)));
  const slabs = tiled(
    canvas(b, 256, 256, (c) => {
      speckle(c, ['#f2f2f2', '#ffffff', '#e4e4e4', '#ececec'], 2, 29);
      const g = c.getContext('2d') as CanvasRenderingContext2D;
      g.fillStyle = '#bdbdbd';
      for (const at of [0, 128]) {
        g.fillRect(at, 0, 2, 256);
        g.fillRect(0, at, 256, 2);
      }
    }),
  );
  const layer = (units: number, o: THREE.MeshStandardMaterialParameters) => std({ vertexColors: true, roughness: 0.96, polygonOffset: units !== 0, polygonOffsetFactor: units / 2, polygonOffsetUnits: units, ...o });

  const earth = new Flat(ox, oz, 8);
  earth.polygon(FENCE, Y.earth, 0x8f8473);
  for (const lot of LOTS) earth.polygon(lot, Y.lot, 0xa99c86);
  const concrete = new Flat(ox, oz, 12);
  const asphalt = new Flat(ox, oz, 6);
  const paint = new Flat(ox, oz, 4);
  for (const s of shapes) if (s.k === 'apron') concrete.polygon(s.pts, Y.concrete, 0xaaa8a2);
  asphalt.polygon(DARK_APRON, Y.asphalt, 0x4a4c50);
  asphalt.polygon(CAR_PARK, Y.asphalt, 0x55565a);
  const white = new THREE.Color(0xe9e9e4);
  // stall lines: rows of 2.7 m bays down the car park
  const [cx0, cz0] = CAR_PARK[0];
  const [cx1, cz1] = CAR_PARK[2];
  for (let x = cx0 + 6; x < cx1 - 8; x += 17) for (let z = cz0 + 4; z < cz1 - 4; z += 2.7) paint.quad([x, z], [x + 5, z], [x + 5, z + 0.12], [x, z + 0.12], Y.paint, white);
  yield 'ramp';

  const lights: number[] = [];
  const tints: number[] = [];
  const lamp = (x: number, y: number, z: number, colour: number) => {
    const c = new THREE.Color(colour);
    lights.push(x - ox, y, z - oz);
    tints.push(c.r, c.g, c.b);
  };
  for (const s of shapes) {
    if (s.k === 'taxiway' || s.k === 'taxilane') {
      const width = s.k === 'taxilane' ? 12 : 23;
      for (const run of runsInside(s.pts, 14)) {
        concrete.ribbon(run, width, Y.concrete, 0xaaa8a2);
        paint.ribbon(run, 0.3, Y.paint, 0xe2b32a);
        if (s.k === 'taxiway') for (const [x, z, dx, dz] of along(run, 30)) for (const side of [-12, 12]) lamp(x - dz * side, 0.35, z + dx * side, 0x2f6bff);
      }
    } else if (s.k === 'runway' || s.k === 'stopway') {
      const width = s.width ?? 46;
      for (const run of runsInside(s.pts, 24)) {
        concrete.ribbon(run, width, Y.concrete, s.k === 'runway' ? 0x9c9a95 : 0x8c8a84);
        if (s.k !== 'runway') continue;
        for (const [x, z, dx, dz] of along(run, 50)) paint.ribbon([[x - dx * 15, z - dz * 15], [x + dx * 15, z + dz * 15]], 0.9, Y.paint, 0xe9e9e4);
        for (const side of [-width / 2 + 1.5, width / 2 - 1.5]) paint.ribbon(run.map(([x, z], i): Pt => {
          const [ax, az] = run[Math.max(0, i - 1)];
          const [bx, bz] = run[Math.min(run.length - 1, i + 1)];
          const l = Math.hypot(bx - ax, bz - az) || 1;
          return [x - ((bz - az) / l) * side, z + ((bx - ax) / l) * side];
        }), 0.9, Y.paint, 0xe9e9e4);
        for (const [x, z, dx, dz] of along(run, 60)) for (const side of [-width / 2, width / 2]) lamp(x - dz * side, 0.4, z + dx * side, 0xfff1d0);
      }
      // the threshold's bars at each end of the runway that lies inside the fence
      if (s.k === 'runway') {
        for (const [end, from] of [[s.pts[0], s.pts[1]], [s.pts[s.pts.length - 1], s.pts[s.pts.length - 2]]]) {
          if (!inside(FENCE, end[0], end[1])) continue;
          const l = Math.hypot(from[0] - end[0], from[1] - end[1]);
          const [dx, dz] = [(from[0] - end[0]) / l, (from[1] - end[1]) / l];
          for (let k = -6; k <= 6; k++) {
            if (!k) continue;
            const side = k * 3 - Math.sign(k) * 0.9;
            const [x, z] = [end[0] - dz * side, end[1] + dx * side];
            paint.ribbon([[x + dx * 6, z + dz * 6], [x + dx * 36, z + dz * 36]], 1.8, Y.paint, 0xe9e9e4);
            lamp(x, 0.4, z, 0x3dff6a);
          }
        }
      }
    }
  }
  const pads = padsOf(shapes);
  for (const { x, z } of pads) {
    const ring = (r: number, n = 16): Pt[] => Array.from({ length: n }, (_, i): Pt => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r]);
    asphalt.polygon(ring(5), Y.asphalt, 0x6b6d70);
    paint.ribbon([...ring(4.4), ring(4.4)[0]], 0.3, Y.paint, 0xe2b32a);
    for (const dx of [-1.2, 1.2]) paint.ribbon([[x + dx, z - 2], [x + dx, z + 2]], 0.45, Y.paint, 0xe9e9e4);
    paint.ribbon([[x - 1.2, z], [x + 1.2, z]], 0.45, Y.paint, 0xe9e9e4);
  }
  earth.mesh(b, layer(0, { map: stones }));
  concrete.mesh(b, layer(-2, { map: slabs }));
  asphalt.mesh(b, layer(-4, { map: stones }));
  paint.mesh(b, layer(-6, { roughness: 0.8 }));
  yield 'ground';

  // ---- the fence -------------------------------------------------------------------------------------------------------------
  const linkMap = canvas(b, 64, 230, fencePaint);
  linkMap.wrapS = THREE.RepeatWrapping;
  const link = std({ map: linkMap, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 });
  const pos: number[] = [];
  const uv: number[] = [];
  let arc = 0;
  for (const [[ax, az], [bx, bz]] of fenceRuns()) {
    const len = Math.hypot(bx - ax, bz - az);
    const [u0, u1] = [arc, arc + len];
    arc = u1;
    const corner = (x: number, y: number, z: number, u: number) => {
      pos.push(x - ox, y, z - oz);
      uv.push(u, y / FENCE_TOP);
    };
    corner(ax, 0, az, u0);
    corner(bx, 0, bz, u1);
    corner(bx, FENCE_TOP, bz, u1);
    corner(ax, 0, az, u0);
    corner(bx, FENCE_TOP, bz, u1);
    corner(ax, FENCE_TOP, az, u0);
  }
  const net = b.res.geometry(new THREE.BufferGeometry());
  net.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  net.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  net.computeVertexNormals();
  net.computeBoundingSphere();
  b.add(new THREE.Mesh(net, link));

  const steel = std({ color: 0x9aa1a7, roughness: 0.5, metalness: 0.6 });
  const signMap = canvas(b, 256, 160, signPaint);
  const sign = std({ map: signMap, roughness: 0.7, emissive: 0xffffff, emissiveMap: signMap, emissiveIntensity: 0.02 });
  const mg = new Merger();
  for (const [[ax, az], [bx, bz]] of fenceRuns()) {
    const len = Math.hypot(bx - ax, bz - az);
    const [dx, dz] = [(bx - ax) / len, (bz - az) / len];
    // the sides a driver passes have their posts closer
    const near = (ax + bx) / 2 < 60 || (az + bz) / 2 > 4750;
    const n = Math.max(1, Math.round(len / (near ? 3 : 6)));
    for (let k = 0; k < n; k++) mg.at(steel, new THREE.CylinderGeometry(0.045, 0.045, FENCE_TOP - 0.3, 4, 1, true), ax + ((bx - ax) * k) / n - ox, (FENCE_TOP - 0.3) / 2, az + ((bz - az) * k) / n - oz);
    // the outward side of this stretch
    const out = inside(FENCE, (ax + bx) / 2 - dz * 0.5, (az + bz) / 2 + dx * 0.5) ? -1 : 1;
    const [nx, nz] = [-dz * out, dx * out];
    const signs = len < 7 ? 0 : Math.max(1, Math.round(len / 45));
    for (let k = 0; k < signs; k++) {
      const f = (k + 0.5) / signs;
      mg.at(sign, new THREE.PlaneGeometry(1.5, 0.94), ax + (bx - ax) * f + nx * 0.07 - ox, 1.55, az + (bz - az) * f + nz * 0.07 - oz, Math.atan2(nx, nz));
    }
  }
  for (const mesh of mg.flush(b)) {
    b.res.geometry(mesh.geometry);
    mesh.castShadow = false;
  }
  b.nightGlow(sign, 0.02, 0.35);
  for (const q of fenceBoxes()) b.collider(q.minX - ox, q.maxX - ox, q.minZ - oz, q.maxZ - oz, -1, FENCE_STOP, true).line = q.line;
  yield 'fence';

  // ---- aircraft --------------------------------------------------------------------------------------------------------------
  const skin = std({ vertexColors: true, roughness: 0.42, metalness: 0.25 });
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const park = (craft: Craft, spots: ReadonlyArray<readonly [number, number, number]>, schemes: readonly number[]) => {
    const body = new THREE.InstancedMesh(b.res.geometry(craft.body), skin, spots.length);
    const trim = new THREE.InstancedMesh(b.res.geometry(craft.trim), skin, spots.length);
    spots.forEach(([x, z, yaw], i) => {
      m.compose(new THREE.Vector3(x - ox, 0, z - oz), q.setFromAxisAngle(up, yaw), new THREE.Vector3(1, 1, 1));
      body.setMatrixAt(i, m);
      trim.setMatrixAt(i, m);
      body.setColorAt(i, new THREE.Color(0xffffff));
      trim.setColorAt(i, new THREE.Color(schemes[(i * 7 + 2) % schemes.length]));
      for (const [lx, ly, lz, colour] of craft.lights) lamp(x + lx * Math.cos(yaw) + lz * Math.sin(yaw), ly, z - lx * Math.sin(yaw) + lz * Math.cos(yaw), colour);
    });
    for (const mesh of [body, trim]) {
      mesh.computeBoundingSphere();
      b.add(mesh);
    }
  };
  park(jet(), JETS, SCHEMES);
  park(helicopter(), pads.filter((p) => p.full).map((p, i): [number, number, number] => [p.x, p.z, -Math.PI / 2 + ((i % 3) - 1) * 0.12]), HELI_SCHEMES);
  yield 'aircraft';

  // ---- lights, one draw, after dark ------------------------------------------------------------------------------------------
  const dot = canvas(b, 32, 32, (c) => {
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const fade = g.createRadialGradient(16, 16, 2, 16, 16, 16);
    fade.addColorStop(0, 'rgba(255,255,255,1)');
    fade.addColorStop(0.45, 'rgba(255,255,255,0.85)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 32, 32);
  });
  const glow = b.res.material(new THREE.PointsMaterial({ size: 0.9, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  const lampsAt = b.res.geometry(new THREE.BufferGeometry());
  lampsAt.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
  lampsAt.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  lampsAt.computeBoundingSphere();
  const points = new THREE.Points(lampsAt, glow);
  points.visible = false;
  b.add(points);
  b.every((_dt, _t, night) => {
    points.visible = night > 0.3;
    glow.opacity = night;
  });
  yield 'lights';
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (!registry.has(AIRFIELD_ID)) {
    const { shapes } = await Object.values(DATA)[0]();
    const origin = { x: Math.round((bounds.minX + bounds.maxX) / 2), z: Math.round((bounds.minZ + bounds.maxZ) / 2) };
    registry.add({ id: AIRFIELD_ID, bounds, origin, estimate: { vertices: 90000, geometryMB: 5, canvasMB: 1 }, build: (b) => build(b, shapes) });
  }
  return [AIRFIELD_ID];
}
