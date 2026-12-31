// The valley's warehouse districts outdoors (yardPlan.ts has where): loading docks down the walls with trailers backed up to them, rows of trailers waiting, containers in stacks,
// and between them a semi and a box truck that Lou can drive away. Trailers and containers are two instanced shapes tinted one by one, and only those near the camera are drawn.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { footprintBoxes, hash32 } from '../world/buildingGen.ts';
import type { Area } from '../world/buildingGen.ts';
import { viewer } from '../world/builder';
import { yawMatrix } from '../world/lifeMath.ts';
import { boxTruckModel, parkVehicles, semiModel } from '../world/parkedRigs.ts';
import type { RigSpot } from '../world/parkedRigs.ts';
import { plantLotLamps } from '../districts/s1LotLights.ts';
import { BOX, DOCK_M, TRAILER, containerStacks, docksOf, trailerRows, yardLamps } from './yardPlan.ts';
import type { Placed, Ring } from './yardPlan.ts';

const SEEN_M = 380;
const SHADOW_M = 90;
const STEP_M = 12;

/** Boxes and wheels in one shape, each with its own colour. */
class Shape {
  private readonly parts: THREE.BufferGeometry[] = [];
  private put(g: THREE.BufferGeometry, color: number): void {
    const c = new THREE.Color(color);
    const n = g.getAttribute('position').count;
    const rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) rgb.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    g.deleteAttribute('uv');
    this.parts.push(g.index ? g.toNonIndexed() : g);
  }
  box(color: number, w: number, h: number, d: number, x: number, y: number, z: number): void {
    this.put(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
  }
  /** A flat piece looking to +x or -x. */
  side(color: number, s: number, x: number, y: number, z: number, h: number, d: number): void {
    this.put(new THREE.PlaneGeometry(d, h).rotateY((s * Math.PI) / 2).translate(x, y, z), color);
  }
  wheel(x: number, z: number, r: number, wide: number): void {
    this.put(new THREE.CylinderGeometry(r, r, wide, 12).rotateZ(Math.PI / 2).translate(x, r, z), 0x15161a);
    this.put(new THREE.CircleGeometry(r * 0.5, 8).rotateY((Math.sign(x) * Math.PI) / 2).translate(x + (Math.sign(x) * wide) / 2 + Math.sign(x) * 0.006, r, z), 0xa9adb2);
  }
  done(): THREE.BufferGeometry {
    const g = mergeGeometries(this.parts);
    for (const p of this.parts) p.dispose();
    return g;
  }
}

let shapes: { trailer: THREE.BufferGeometry; box: THREE.BufferGeometry; dock: THREE.BufferGeometry; lamp: THREE.BufferGeometry; line: THREE.BufferGeometry } | null = null;
function shapesOf(): NonNullable<typeof shapes> {
  if (shapes) return shapes;
  // a 53 ft van on its landing gear, nose to +z
  const t = new Shape();
  const [tail, nose] = [-TRAILER.long / 2, TRAILER.long / 2];
  t.box(0xffffff, 2.56, 2.78, TRAILER.long, 0, 2.67, 0);
  t.box(0x2b2d31, 2.4, 0.18, TRAILER.long - 0.5, 0, 1.18, 0);
  for (const s of [-1, 1]) {
    t.side(0x9a9ea3, s, s * 1.286, 1.36, 0, 0.14, TRAILER.long - 0.1);
    t.side(0x9a9ea3, s, s * 1.286, 4.0, 0, 0.09, TRAILER.long - 0.1);
    for (let i = 1; i < 13; i++) t.side(0xc9ccd0, s, s * 1.285, 2.68, tail + (i * TRAILER.long) / 13, 2.5, 0.05);
    for (const z of [tail + 2.2, tail + 3.5]) t.wheel(s * 0.98, z, 0.5, 0.56);
    t.box(0x2b2d31, 0.12, 1.05, 0.12, s * 0.85, 0.62, nose - 2.7);
    t.box(0x2b2d31, 0.34, 0.05, 0.3, s * 0.85, 0.05, nose - 2.7);
    t.box(0xb01818, 0.2, 0.34, 0.04, s * 1.08, 1.7, tail - 0.01);
    t.box(0x55585d, 0.05, 2.5, 0.04, s * 0.35, 2.7, tail - 0.02);
    t.box(0x55585d, 0.05, 2.5, 0.04, s * 0.95, 2.7, tail - 0.02);
  }
  t.box(0x1c1d20, 0.03, 2.6, 0.03, 0, 2.7, tail - 0.01);
  t.box(0x2b2d31, 2.4, 0.14, 0.14, 0, 0.62, tail + 0.1);
  t.box(0x2b2d31, 1.8, 0.1, 0.1, 0, 0.95, nose - 2.7);
  // a 40 ft container: ribbed sides, doors at -z
  const c = new Shape();
  c.box(0xffffff, BOX.wide - 0.06, BOX.high - 0.03, BOX.long - 0.06, 0, BOX.high / 2, 0);
  for (const s of [-1, 1]) {
    c.box(0xe2e2e2, 0.09, 0.14, BOX.long, s * (BOX.wide / 2 - 0.045), 0.08, 0);
    c.box(0xe2e2e2, 0.09, 0.1, BOX.long, s * (BOX.wide / 2 - 0.045), BOX.high - 0.06, 0);
    for (let i = 1; i < 26; i++) c.side(0xb2b2b2, s, s * (BOX.wide / 2 - 0.024), BOX.high / 2, -BOX.long / 2 + (i * BOX.long) / 26, BOX.high - 0.36, 0.17);
    for (const z of [-1, 1]) c.box(0xe2e2e2, 0.14, BOX.high, 0.14, s * (BOX.wide / 2 - 0.07), BOX.high / 2, z * (BOX.long / 2 - 0.07));
    for (const x of [0.3, 0.85]) c.box(0xc8c8c8, 0.05, BOX.high - 0.3, 0.05, s * x, BOX.high / 2, -BOX.long / 2 - 0.02);
  }
  // a dock: the roll-up door above its concrete face, cushions round it, bumpers, a yellow post. The wall is at z 0
  const d = new Shape();
  d.box(0xa7a49d, DOCK_M - 0.5, 1.2, 0.1, 0, 0.6, 0.06);
  d.box(0xd6d8d8, 2.6, 2.8, 0.06, 0, 2.62, 0.07);
  for (let i = 1; i < 6; i++) d.box(0x8b8f93, 2.6, 0.035, 0.02, 0, 1.22 + i * 0.47, 0.105);
  for (const s of [-1, 1]) {
    d.box(0x1a1b1e, 0.34, 3.0, 0.42, s * 1.45, 2.7, 0.22);
    d.box(0x111214, 0.26, 0.5, 0.16, s * 0.85, 0.92, 0.17);
  }
  d.box(0x1a1b1e, 3.24, 0.44, 0.42, 0, 4.2, 0.22);
  d.box(0xd8a51c, 2.0, 0.08, 0.3, 0, 1.17, 0.16);
  d.box(0xe0ac1e, 0.17, 1.15, 0.17, DOCK_M / 2, 0.57, 0.7);
  d.box(0x3a3d42, 0.36, 0.16, 0.26, 0, 4.86, 0.14);
  shapes = {
    trailer: t.done(), box: c.done(), dock: d.done(),
    lamp: new THREE.BoxGeometry(0.3, 0.07, 0.2).translate(0, 4.75, 0.17),
    line: new THREE.PlaneGeometry(0.12, 15.4).rotateX(-Math.PI / 2),
  };
  return shapes;
}

/** Most vans are white; containers are the colours of the lines that own them. */
const VANS = [0xf2f2ef, 0xf2f2ef, 0xe9eaea, 0xf5f4ee, 0xdcdfe1, 0xc3c8cc, 0xf0efe8, 0xe4e6e6, 0xf2f2ef, 0xd2d5d8, 0xf5f4ee, 0xebebe6, 0xc9cdd0, 0xf2f2ef, 0xe9eaea, 0x3d5f94, 0x9c4238, 0xc4a24e, 0x4b7058] as const;
const LINES = [0x83443a, 0x9a5440, 0x3a5c86, 0x3f7563, 0xb97a42, 0x8a8f94, 0xc4c1b8, 0x703440, 0x4a7197] as const;

interface Kept { x: number; y: number; z: number; yaw: number; color: number }
/** The near ones of a list, each with its shadow while it is close. */
function* near(b: DistrictBuilder, all: readonly Kept[], shape: THREE.BufferGeometry): Generator<string, void, void> {
  if (!all.length) return;
  const material = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.12 }));
  b.res.shared(shape);
  const mesh = (shadow: boolean): THREE.InstancedMesh => {
    const m = new THREE.InstancedMesh(shape, material, all.length);
    m.setColorAt(0, new THREE.Color(1, 1, 1));
    m.frustumCulled = false;
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.count = 0;
    m.userData.dynamic = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    b.add(m);
    return m;
  };
  const [close, far] = [mesh(true), mesh(false)];
  yield 'yard shapes';
  const c = new THREE.Color();
  const rgb = all.map((k) => { c.setHex(k.color); return [c.r, c.g, c.b] as const; });
  const last = new THREE.Vector3(Infinity, 0, 0);
  b.every(() => {
    const [cx, cy, cz] = [viewer.cam.x - b.frame.x, Math.max(0, viewer.cam.y - b.frame.y), viewer.cam.z - b.frame.z];
    if (Math.hypot(cx - last.x, cz - last.z) < STEP_M && Math.abs(cy - last.y) < STEP_M) return;
    last.set(cx, cy, cz);
    const reach = (SEEN_M + cy) ** 2;
    let [n, m] = [0, 0];
    for (const [i, k] of all.entries()) {
      const d = (k.x - cx) ** 2 + (k.z - cz) ** 2;
      if (d > reach) continue;
      const to = d < SHADOW_M * SHADOW_M ? close : far;
      const j = to === close ? n++ : m++;
      yawMatrix(to.instanceMatrix.array as Float32Array, j, k.x, k.y, k.z, k.yaw, 1);
      to.instanceColor!.array.set(rgb[i], j * 3);
    }
    for (const [q, count] of [[close, n], [far, m]] as const) {
      q.count = count;
      q.visible = count > 0;
      if (!count) continue;
      q.instanceMatrix.needsUpdate = true;
      q.instanceColor!.needsUpdate = true;
    }
  });
}

export interface Warehouse { a: Area; size: number; height: number }

/**
 * `mine`: the square's areas; `works`: its warehouses. In world metres: `free`: nothing is built, driven or kept there; `apart`: asphalt nobody has painted stalls on. `origin`: the
 * square's middle, where its own metres begin.
 */
export function* truckYards(b: DistrictBuilder, mine: readonly Area[], works: readonly Warehouse[], origin: readonly [number, number], walls: (x: number, z: number) => boolean, free: (x: number, z: number) => boolean, apart: (x: number, z: number) => boolean): Generator<string, void, void> {
  const [ox, oz] = origin;
  const docks: Placed[] = [];
  const vans: Placed[] = [];
  const lines: Placed[] = [];
  const semis: RigSpot[] = [];
  const trucks: RigSpot[] = [];
  const out = (d: Placed, m: number): RigSpot => ({ x: d.x + Math.sin(d.yaw) * m - ox, z: d.z + Math.cos(d.yaw) * m - oz, yaw: d.yaw });
  for (const { a, size, height } of works) {
    if (size < 1300 || height < 5.4) continue;
    const own = docksOf(a.polys[0].o, size, walls, (x, z) => apart(x, z) && free(x, z));
    yield 'docks';
    if (!own.length) continue;
    docks.push(...own);
    const h = hash32(a.id);
    const [semi, truck] = [own.length > 7 && semis.length < 2 ? h % own.length : -1, own.length > 4 && trucks.length < 2 ? (h >>> 7) % own.length : -1];
    for (const [i, d] of own.entries()) {
      lines.push({ x: d.x + Math.cos(d.yaw) * (DOCK_M / 2) + Math.sin(d.yaw) * 9, z: d.z - Math.sin(d.yaw) * (DOCK_M / 2) + Math.cos(d.yaw) * 9, yaw: d.yaw, seed: 0 });
      if (i === semi) semis.push(out(d, 15.9));
      else if (i === truck) trucks.push(out(d, 4.75));
      else if (d.seed % 100 < (hash32(`${a.id}/${Math.floor(i / 5)}`) % 3 ? 58 : 15)) vans.push({ ...d, x: d.x + Math.sin(d.yaw) * (0.5 + TRAILER.long / 2), z: d.z + Math.cos(d.yaw) * (0.5 + TRAILER.long / 2) });
    }
  }
  const boxes: Kept[] = [];
  const stand = (p: Placed, long: number, wide: number, high: number): boolean => {
    const [sn, cs] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    const corner = (s: number, t: number): [number, number] => [p.x + sn * s * (long / 2) + cs * t * (wide / 2), p.z + cs * s * (long / 2) - sn * t * (wide / 2)];
    const o = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    if (![...o, [p.x, p.z] as [number, number]].every(([x, z]) => free(x, z))) return false;
    const square = Math.min(Math.abs(sn), Math.abs(cs)) < 0.04;
    const [hx, hz] = [Math.abs(sn) * long / 2 + Math.abs(cs) * wide / 2, Math.abs(cs) * long / 2 + Math.abs(sn) * wide / 2];
    for (const [x0, x1, z0, z1] of square ? [[p.x - hx, p.x + hx, p.z - hz, p.z + hz]] : footprintBoxes({ o, h: [] })) b.collider(x0 - ox, x1 - ox, z0 - oz, z1 - oz, 0, high, true);
    return true;
  };
  const standing: Kept[] = [];
  const poles: Placed[] = [];
  for (const v of vans) if (stand(v, TRAILER.long, TRAILER.wide, TRAILER.high)) standing.push({ x: v.x - ox, y: 0, z: v.z - oz, yaw: v.yaw, color: VANS[(v.seed >>> 5) % VANS.length] });
  yield 'trailers at the docks';
  for (const a of mine) {
    if (a.k !== 'yard' || (a.cls !== 'trailers' && a.cls !== 'containers')) continue;
    const o = a.polys[0].o as Ring;
    poles.push(...yardLamps(o).filter((l) => free(l.x, l.z) && !poles.some((q) => Math.hypot(q.x - l.x, q.z - l.z) < 24)));
    if (a.cls === 'trailers') {
      const rows = trailerRows(o);
      lines.push(...rows.lines);
      for (const [i, v] of rows.trailers.entries()) {
        if (i % 40 === 39) yield 'trailers in rows';
        if (stand(v, TRAILER.long, TRAILER.wide, TRAILER.high)) standing.push({ x: v.x - ox, y: 0, z: v.z - oz, yaw: v.yaw, color: VANS[(v.seed >>> 5) % VANS.length] });
      }
    } else for (const [i, s] of containerStacks(o).entries()) {
      if (i % 40 === 39) yield 'containers';
      if (stand(s, BOX.long, BOX.wide, BOX.high * s.high)) for (let k = 0; k < s.high; k++) boxes.push({ x: s.x - ox, y: k * BOX.high, z: s.z - oz, yaw: s.yaw, color: LINES[(s.seed >>> (4 + k * 3)) % LINES.length] });
    }
    yield 'yards';
  }
  if (!docks.length && !standing.length && !boxes.length) return;
  const kit = shapesOf();
  yield* near(b, standing, kit.trailer);
  yield* near(b, boxes, kit.box);
  // the docks, their lamps and the painted lines stay as they are
  const fixed = (all: readonly Placed[], shape: THREE.BufferGeometry, material: THREE.Material, y: number, shadow: boolean): THREE.InstancedMesh | null => {
    if (!all.length) return null;
    b.res.shared(shape);
    const m = new THREE.InstancedMesh(shape, b.res.material(material), all.length);
    all.forEach((p, i) => yawMatrix(m.instanceMatrix.array as Float32Array, i, p.x - ox, y, p.z - oz, p.yaw, 1));
    m.computeBoundingSphere();
    m.castShadow = shadow;
    m.receiveShadow = !shadow;
    b.add(m);
    return m;
  };
  const glow = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffe2b0, roughness: 0.5 });
  const set = [
    fixed(docks, kit.dock, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), 0, true),
    fixed(docks, kit.lamp, glow, 0, false),
    fixed(lines, kit.line, new THREE.MeshStandardMaterial({ color: 0xd9d9d4, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 0.004, false),
  ].filter((m) => m !== null);
  if (docks.length) b.nightGlow(glow, 0, 2.4);
  b.every(() => {
    const far = Math.hypot(viewer.cam.x - ox, viewer.cam.z - oz) > 1000 + viewer.cam.y;
    for (const m of set) m.visible = !far;
  });
  yield 'docks';
  plantLotLamps(b, poles.map((l) => ({ x: l.x - ox, z: l.z - oz, yaw: l.yaw })));
  yield 'yard lights';
  const pick = hash32(`rigs@${ox},${oz}`);
  parkVehicles(b, semiModel({ cab: [0xb3261e, 0x1f4f9a, 0xf0efe9, 0x23262b][pick % 4], trailer: 0xf3f3f0, livery: (pick >>> 3) % 3 }), semis);
  yield 'semis';
  parkVehicles(b, boxTruckModel((pick >>> 6) % 6), trucks);
  yield 'box trucks';
}
