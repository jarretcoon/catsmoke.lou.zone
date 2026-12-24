// The airfield's flat ground, fence, the parking lots and grass round the terminals, and the Airport Connector's two shut tunnel mouths
// (airport.district.ts). Flat things are laid in painter's order in one mesh each that writes no depth, so nothing flickers against anything.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { addFlat, addGround, groundLook, lin, part, polyArea } from '../world/buildingGen.ts';
import type { Area, Part, Parts } from '../world/buildingGen.ts';
import { createFrontageMaterials, frontageMeshes, signMeshes } from '../world/buildingKit.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import { chance, clipRing, inBox, midOf, pieces, runwayPaint, PAVED } from './airportPlan.ts';
import type { AirportData, Pt, Seg, Tile } from './airportPlan.ts';

type Rgb = [number, number, number];

/** A four-cornered piece facing up, whichever way round it was given. */
function quad(p: Part, c: readonly Pt[], y: number, col: Rgb): void {
  const [a, b, d] = c;
  const up = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) > 0;
  const base = p.pos.length / 3;
  for (const q of up ? c : [...c].reverse()) {
    p.pos.push(q[0], y, q[1]);
    p.nrm.push(0, 1, 0);
    p.uv.push(0, 0);
    p.col.push(col[0], col[1], col[2]);
  }
  p.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/** A straight piece `w` wide from a to b, each end run on by `over`, in district metres. */
function strip(p: Part, a: Pt, b: Pt, w: number, y: number, col: Rgb, o: Pt, over = 0): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 0.01) return;
  const ux = (b[0] - a[0]) / len;
  const uz = (b[1] - a[1]) / len;
  const [ax, az, bx, bz] = [a[0] - ux * over - o[0], a[1] - uz * over - o[1], b[0] + ux * over - o[0], b[1] + uz * over - o[1]];
  const [sx, sz] = [(-uz * w) / 2, (ux * w) / 2];
  quad(p, [[ax - sx, az - sz], [bx - sx, bz - sz], [bx + sx, bz + sz], [ax + sx, az + sz]], y, col);
}

function meshOf(b: DistrictBuilder, p: Part, material: THREE.Material, name: string, order: number): void {
  if (!p.idx.length) return;
  const g = b.res.geometry(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.nrm), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.col), 3));
  g.setIndex(new THREE.BufferAttribute(p.pos.length / 3 > 65535 ? new Uint32Array(p.idx) : new Uint16Array(p.idx), 1));
  const m = new THREE.Mesh(g, material);
  m.name = name;
  m.renderOrder = order;
  m.receiveShadow = true;
  b.add(m);
}

const flatMaterial = (b: DistrictBuilder): THREE.Material => b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));

/** Small lamps seen from far off: points that only show at night. */
function nightPoints(b: DistrictBuilder, pos: number[], col: number[], name: string): void {
  if (!pos.length) return;
  const g = b.res.geometry(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = b.res.material(new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  const points = new THREE.Points(g, m);
  points.name = name;
  b.add(points);
  b.every((_dt, _t, night) => {
    m.opacity = 0.9 * night;
    m.visible = night > 0.02;
  });
}

function numberPlate(b: DistrictBuilder, text: string, x: number, z: number, dx: number, dz: number): void {
  const canvas = b.res.canvas(256, 384);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.clearRect(0, 0, 256, 384);
  g.fillStyle = '#e9e9e2';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 170px Arial, Helvetica, sans-serif';
  const num = text.replace(/[LRC]$/, '');
  const side = text.slice(num.length);
  g.fillText(num, 128, side ? 100 : 192, 240);
  if (side) g.fillText(side, 128, 290);
  const map = b.res.texture(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = b.res.material(new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const geo = b.res.geometry(new THREE.PlaneGeometry(20, 30));
  geo.rotateX(-Math.PI / 2);
  geo.rotateY(Math.atan2(-dx, -dz));
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, 0, z);
  mesh.renderOrder = 2;
  mesh.name = `airport/number/${text}`;
  b.add(mesh);
}

const PAVED_Y = { apron: -0.028, walk: -0.026, gravel: -0.023 } as const;
const PAVED_COLOR = { apron: 0x9b978e, walk: 0xb4ada0, gravel: 0x9a8064 } as const;

/** One tile of the airfield: aprons, taxiways, runways, their paint, helipads and lamps. */
export function* buildField(b: DistrictBuilder, tile: Tile, data: AirportData, origin: Pt): Generator<string, void, void> {
  const p: Part = { pos: [], nrm: [], uv: [], col: [], idx: [] };
  const mine = (s: Seg): boolean => inBox(tile, ...midOf(s));
  const lampPos: number[] = [];
  const lampCol: number[] = [];
  const lamp = (x: number, z: number, col: Rgb, y = 0.45): void => {
    lampPos.push(x - origin[0], y, z - origin[1]);
    lampCol.push(...col);
  };

  // concrete and gravel up to the walls, under the airfield's own surfaces and under every road
  const ground: Part = { pos: [], nrm: [], uv: [], col: [], idx: [] };
  for (const { kind, ring } of PAVED) {
    const cut = clipRing(ring, tile);
    if (cut.length >= 3) addFlat(ground, cut.map((q): Pt => [q[0] - origin[0], q[1] - origin[1]]), [], PAVED_Y[kind], lin(PAVED_COLOR[kind]), () => [0, 0]);
  }
  // (buildingKit's SITE_PAVING: below the roads, and offset so that they stay on top from far off)
  meshOf(b, ground, b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 1.5 })), 'airport/paving', 0);
  for (const ring of data.aprons) {
    const cut = clipRing(ring, tile);
    if (cut.length >= 3) addFlat(p, cut.map((q): Pt => [q[0] - origin[0], q[1] - origin[1]]), [], -0.015, lin(0x9b978e), () => [0, 0]);
  }
  yield 'aprons';
  for (const s of data.stopways) for (const seg of pieces(s.pts, 40).filter(mine)) strip(p, seg.a, seg.b, s.w, -0.012, lin(0x57585c), origin, 1);
  for (const t of data.taxiways) for (const seg of pieces(t.pts, 40).filter(mine)) strip(p, seg.a, seg.b, t.w, -0.01, lin(t.lane ? 0x6c6b69 : 0x5d5e61), origin, t.w * 0.3);
  yield 'taxiways';
  for (const t of data.taxiways) {
    let run = 0;
    for (const seg of pieces(t.pts, 8).filter(mine)) {
      strip(p, seg.a, seg.b, 0.35, -0.008, lin(0xd9ab1f), origin, 0.1);
      run += Math.hypot(seg.b[0] - seg.a[0], seg.b[1] - seg.a[1]);
      if (t.lane || run < 40) continue;
      run = 0;
      const len = Math.hypot(seg.b[0] - seg.a[0], seg.b[1] - seg.a[1]) || 1;
      const [sx, sz] = [(-(seg.b[1] - seg.a[1]) / len) * (t.w / 2 + 0.8), ((seg.b[0] - seg.a[0]) / len) * (t.w / 2 + 0.8)];
      lamp(seg.a[0] + sx, seg.a[1] + sz, [0.12, 0.3, 1]);
      lamp(seg.a[0] - sx, seg.a[1] - sz, [0.12, 0.3, 1]);
    }
  }
  yield 'taxi lines';
  for (const r of data.runways) {
    for (const seg of pieces([r.a, r.b], 60).filter(mine)) strip(p, seg.a, seg.b, r.width, -0.006, lin(0x45464a), origin, 0.2);
    const paint = runwayPaint(r);
    for (const s of paint.stripes) {
      if (!inBox(tile, s.x, s.z)) continue;
      strip(p, [s.x - (s.dx * s.len) / 2, s.z - (s.dz * s.len) / 2], [s.x + (s.dx * s.len) / 2, s.z + (s.dz * s.len) / 2], s.w, -0.004, lin(0xdcdcd4), origin);
    }
    for (const n of paint.numbers) if (inBox(tile, n.x, n.z)) numberPlate(b, n.text, n.x - origin[0], n.z - origin[1], n.dx, n.dz);
    // edge lamps every 60 m; green across the near end, red across the far one
    const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
    const [ux, uz] = [(r.b[0] - r.a[0]) / len, (r.b[1] - r.a[1]) / len];
    for (let s = 0; s <= len; s += 60) for (const side of [-1, 1]) {
      const [x, z] = [r.a[0] + ux * s - uz * side * (r.width / 2 + 1), r.a[1] + uz * s + ux * side * (r.width / 2 + 1)];
      if (inBox(tile, x, z)) lamp(x, z, [1, 0.93, 0.75]);
    }
    for (const [end, col] of [[r.a, [0.1, 1, 0.3]], [r.b, [1, 0.1, 0.05]]] as const) {
      for (let off = -r.width / 2; off <= r.width / 2; off += 3.5) {
        const [x, z] = [end[0] - uz * off, end[1] + ux * off];
        if (inBox(tile, x, z)) lamp(x, z, [...col] as Rgb, 0.35);
      }
    }
    yield 'runway';
  }
  for (const [hx, hz] of data.helipads) {
    if (!inBox(tile, hx, hz)) continue;
    const ringOf = (radius: number): Pt[] => Array.from({ length: 14 }, (_, i): Pt => [hx - origin[0] + Math.cos((i / 14) * Math.PI * 2) * radius, hz - origin[1] + Math.sin((i / 14) * Math.PI * 2) * radius]);
    addFlat(p, ringOf(7.5), [], -0.003, lin(0xd8d8d0), () => [0, 0]);
    addFlat(p, ringOf(6.6), [], -0.002, lin(0x66676a), () => [0, 0]);
    for (const [a, c] of [[[hx - 1.8, hz - 2.8], [hx - 1.8, hz + 2.8]], [[hx + 1.8, hz - 2.8], [hx + 1.8, hz + 2.8]], [[hx - 1.8, hz], [hx + 1.8, hz]]] as [Pt, Pt][]) strip(p, a, c, 0.8, -0.001, lin(0xe4e4dc), origin);
  }
  meshOf(b, p, flatMaterial(b), 'airport/field', 1.6);
  nightPoints(b, lampPos, lampCol, 'airport/lamps');
  yield 'airfield';
}

/** The chain-link fence: posts, a top rail, barbed wire and the mesh, solid to people and cars. */
export function* buildFence(b: DistrictBuilder, runs: readonly Seg[], origin: Pt): Generator<string, void, void> {
  const steel = b.res.material(new THREE.MeshStandardMaterial({ color: 0x8c9196, roughness: 0.45, metalness: 0.7 }));
  const wire = b.res.material(new THREE.MeshStandardMaterial({ color: 0x45474a, roughness: 0.6, metalness: 0.6 }));
  const link = b.res.material(new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.5, metalness: 0.7, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
  const mg = new Merger();
  let n = 0;
  for (const s of runs) {
    const [ax, az, bx, bz] = [s.a[0] - origin[0], s.a[1] - origin[1], s.b[0] - origin[0], s.b[1] - origin[1]];
    const len = Math.hypot(bx - ax, bz - az);
    const yaw = Math.atan2(-(bz - az), bx - ax);
    const [mx, mz] = [(ax + bx) / 2, (az + bz) / 2];
    mg.box(steel, ax, 1.45, az, 0.09, 2.9, 0.09);
    mg.box(steel, mx, 2.4, mz, len, 0.06, 0.06, yaw);
    mg.box(wire, mx, 2.72, mz, len, 0.025, 0.025, yaw);
    mg.box(wire, mx, 2.9, mz, len, 0.025, 0.025, yaw);
    const panel = new THREE.PlaneGeometry(len, 2.3);
    mg.at(link, panel, mx, 1.2, mz, yaw);
    // a slanting run is solid as short boxes, so he stops at the wire and not a yard short of it
    const k = Math.max(1, Math.ceil(Math.min(Math.abs(bx - ax), Math.abs(bz - az)) / 0.5));
    for (let i = 0; i < k; i++) {
      const [x0, x1, z0, z1] = [ax + ((bx - ax) * i) / k, ax + ((bx - ax) * (i + 1)) / k, az + ((bz - az) * i) / k, az + ((bz - az) * (i + 1)) / k];
      b.collider(Math.min(x0, x1) - 0.12, Math.max(x0, x1) + 0.12, Math.min(z0, z1) - 0.12, Math.max(z0, z1) + 0.12, 0, 3.1, true);
    }
    if (++n % 60 === 0) yield 'fence';
  }
  adopt(b, mg.flush(b));
  yield 'fence';
}

const COVER = new Set(['parking', 'grass', 'golf', 'water', 'pitch', 'sand']);
export const isCover = (a: Area): boolean => COVER.has(a.k) && !!groundLook(a);

/** Mapped parking lots, lawns and water between the roads. */
export function* buildCover(b: DistrictBuilder, areas: readonly Area[], origin: Pt): Generator<string, void, void> {
  const parts: Parts = new Map();
  const sized = areas.map((a) => ({ a, size: a.polys.reduce((s, q) => s + polyArea(q), 0) }));
  sized.sort((p, q) => groundLook(p.a)!.layer - groundLook(q.a)!.layer || q.size - p.size || (p.a.id < q.a.id ? -1 : 1));
  let n = 0;
  for (const { a } of sized) {
    addGround(parts, a, origin, groundLook(a)!, -0.02);
    if (++n % 30 === 0) yield 'lots';
  }
  part(parts, 'ground/1'); // (never empty of keys: an all-asphalt square still sorts its layers)
  for (const m of frontageMeshes(parts, createFrontageMaterials(b.res), b.res)) b.add(m);
  yield 'lots';
}

/** A tunnel mouth, shut: a concrete headwall past the end of the road, barriers before it, and a sign that says so. */
export function buildPortal(b: DistrictBuilder, portal: AirportData['portals'][number], origin: Pt): void {
  const [x, z] = [portal.at[0] - origin[0], portal.at[1] - origin[1]];
  const len = Math.hypot(portal.out[0] - portal.at[0], portal.out[1] - portal.at[1]) || 1;
  const [nx, nz] = [(portal.out[0] - portal.at[0]) / len, (portal.out[1] - portal.at[1]) / len]; // the way back out
  const yaw = Math.atan2(nx, nz);
  const width = portal.lanes * 3.7 + 3;
  const concrete = b.res.material(new THREE.MeshStandardMaterial({ color: 0xb9b2a3, roughness: 0.95 }));
  const dark = b.res.material(new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 1 }));
  const red = b.res.material(new THREE.MeshStandardMaterial({ color: 0xc4432c, roughness: 0.7 }));
  const white = b.res.material(new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 }));
  const mg = new Merger();
  /** A point `side` metres across the road and `deep` metres into the tunnel. */
  const at = (side: number, deep: number): [number, number] => [x + nz * side - nx * deep, z - nx * side - nz * deep];
  const box = (m: THREE.Material, side: number, deep: number, y: number, w: number, h: number, d: number): void => {
    const [px, pz] = at(side, deep);
    mg.box(m, px, y, pz, w, h, d, yaw);
  };
  box(concrete, 0, 3.6, 3, width + 2, 6, 0.8);
  box(dark, 0, 3.15, 2.3, width - 1.5, 4.6, 0.12);
  for (const side of [-1, 1]) box(concrete, side * (width / 2 + 0.7), 2.2, 2.2, 0.6, 4.4, 3.6);
  for (let s = -width / 2 + 1; s <= width / 2 - 1; s += 2.1) box(Math.round((s + width / 2) / 2.1) % 2 ? white : red, s, 1.2, 0.45, 1.9, 0.9, 0.6);
  adopt(b, mg.flush(b));
  for (let s = -width / 2; s <= width / 2; s += 1) {
    for (const [deep, top] of [[1.2, 0.9], [3.6, 6]] as const) {
      const [px, pz] = at(s, deep);
      b.collider(px - 0.6, px + 0.6, pz - 0.6, pz + 0.6, 0, top, true);
    }
  }
  const [sx, sz] = at(0, 3.1);
  const signs = signMeshes([{ art: 'text:7a2119:ffffff:AIRPORT TUNNEL CLOSED', x: sx, y: 4.7, z: sz, nx, nz, w: Math.min(9, width - 1), h: 1, sides: 1, glow: 0.5 }], b.res);
  for (const m of signs.meshes) b.add(m);
  for (const { material, glow } of signs.glowing) b.nightGlow(material, 0, glow);
  // (the lamp over the barriers, so it is seen at night)
  const [lx, lz] = at(chance(x, z) - 0.5, 1.5);
  b.light(0xffb468, 6, 18, lx, 5.4, lz, 0);
}
