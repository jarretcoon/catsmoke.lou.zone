// The airport's west side behind the Welcome sign, at true position (airport.district.ts): Signature Aviation, the private terminal, with its porch,
// its ramp of business jets, the hangars along the field's edge, and Maverick Helicopters with its pads. Outlines and positions are OpenStreetMap's;
// the look of the terminal is from the company's own photographs of it (ribbed pale metal, a dark band over ribbon windows, two ribbed piers).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { addFlat, footprintBoxes, lin } from '../world/buildingGen.ts';
import type { Area, Part } from '../world/buildingGen.ts';
import { signMeshes } from '../world/buildingKit.ts';
import type { Sign } from '../world/namedPlaces.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import { HANGAR_IDS, MAVERICK_ID, SIGNATURE_ID, chance, inRing, rampJets } from './airportPlan.ts';
import type { AirportData, Pt } from './airportPlan.ts';
import { bizJetGeometry, helicopterGeometry } from './airportAircraft.ts';
import './airportCatalog.ts';

/** The terminal's front: along its south-west wall from the north corner, `s` metres, then `out` metres away from it. */
const CORNER: Pt = [116.73, 3824.24];
const ALONG: Pt = [0.655, 0.756];
const OUT: Pt = [-0.756, 0.655];
const face = (s: number, out: number): Pt => [CORNER[0] + ALONG[0] * s + OUT[0] * out, CORNER[1] + ALONG[1] * s + OUT[1] * out];
/** The porch roof over the drop-off (the map's own outline of it), and where its two piers stand. */
const PORCH: Pt[] = [[133, 3843], [132, 3846], [130, 3851], [128, 3857], [124, 3852], [121, 3849], [124, 3842], [126, 3835]];
const PIERS: Pt[] = [[121.9, 3848.6], [127.9, 3855.9]];
const DOOR_S = 19.6;
const HANGAR_HEIGHT: Record<string, number> = { 'way/172577644': 15, 'way/172577645': 9, 'way/172577647': 8, 'way/172577648': 15, 'way/457939133': 11 };
const PAINTS = [0x1f2f52, 0x8c1f24, 0xb0883a, 0x2f3338];

export interface Kit {
  b: DistrictBuilder;
  o: Pt;
  mg: Merger;
  mat: (color: number, roughness?: number, metalness?: number) => THREE.MeshStandardMaterial;
}

export function kit(b: DistrictBuilder, o: Pt): Kit {
  const made = new Map<string, THREE.MeshStandardMaterial>();
  return {
    b,
    o,
    mg: new Merger(),
    mat: (color, roughness = 0.8, metalness = 0) => {
      const key = `${color},${roughness},${metalness}`;
      let m = made.get(key);
      if (!m) made.set(key, (m = b.res.material(new THREE.MeshStandardMaterial({ color, roughness, metalness }))));
      return m;
    },
  };
}

/** An upright rectangle from a to c (world), y0 to y1, facing (c - a) turned to the left seen from above when `left`; uv in metres / `tile`. */
export function panel(k: Kit, m: THREE.Material, a: Pt, c: Pt, y0: number, y1: number, facing: Pt, tile = 3.2, off = 0): void {
  const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  if (len < 0.05) return;
  const g = new THREE.PlaneGeometry(len, y1 - y0);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * len) / tile, (y0 + uv.getY(i) * (y1 - y0)) / tile);
  g.rotateY(Math.atan2(facing[0], facing[1]));
  g.translate((a[0] + c[0]) / 2 - k.o[0] + facing[0] * off, (y0 + y1) / 2, (a[1] + c[1]) / 2 - k.o[1] + facing[1] * off);
  k.mg.add(g, m);
}

/** A ring's edges with the unit normal pointing out of it. */
export function edges(ring: readonly Pt[]): { a: Pt; c: Pt; n: Pt; len: number }[] {
  return ring.flatMap((a, i) => {
    const c = ring[(i + 1) % ring.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len < 0.3) return [];
    let n: Pt = [(c[1] - a[1]) / len, -(c[0] - a[0]) / len];
    if (inRing((a[0] + c[0]) / 2 + n[0] * 0.2, (a[1] + c[1]) / 2 + n[1] * 0.2, ring)) n = [-n[0], -n[1]];
    return [{ a, c, n, len }];
  });
}

/** A flat lid (a roof, a porch's underside, a paved strip) in one colour. */
export function lid(k: Kit, m: THREE.Material, ring: readonly Pt[], y: number, down = false): void {
  const p: Part = { pos: [], nrm: [], uv: [], col: [], idx: [] };
  addFlat(p, ring.map((q): Pt => [q[0] - k.o[0], q[1] - k.o[1]]), [], y, [1, 1, 1], () => [0, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(down ? p.nrm.map((v) => -v) : p.nrm, 3));
  g.setIndex(down ? p.idx.slice().reverse() : p.idx);
  k.mg.add(g, m);
}

function solid(b: DistrictBuilder, ring: readonly Pt[], o: Pt, top: number): void {
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring.map((q): Pt => [q[0] - o[0], q[1] - o[1]]), h: [] }, 1.5, 0.5)) b.collider(x0, x1, z0, z1, 0, top, true);
}

/** Horizontal ribs, the metal the terminal is clad in: one repeat is 3.2 m. */
export function ribbed(b: DistrictBuilder, base: string, dark: string, light: string): THREE.MeshStandardMaterial {
  const canvas = b.res.canvas(64, 256);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = base;
  g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 16) {
    g.fillStyle = dark;
    g.fillRect(0, y, 64, 2);
    g.fillStyle = light;
    g.fillRect(0, y + 2, 64, 3);
  }
  const map = b.res.texture(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return b.res.material(new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }));
}

export function signs(k: Kit, list: readonly Sign[]): void {
  const made = signMeshes(list.map((s) => ({ ...s, x: s.x - k.o[0], z: s.z - k.o[1] })), k.b.res);
  for (const m of made.meshes) k.b.add(m);
  for (const { material, glow } of made.glowing) k.b.nightGlow(material, 0, glow);
}
export const lettering = (text: string, at: Pt, n: Pt, y: number, w: number, h: number): Sign => ({ art: `text:none:ffffff:${text}`, x: at[0], y, z: at[1], nx: n[0], nz: n[1], w, h, sides: 1, glow: 0.7 });

/** The two slanted bars beside the name. */
function logo(k: Kit, at: Pt, n: Pt, y: number, h: number): void {
  const canvas = k.b.res.canvas(128, 128);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#ffffff';
  for (const [x0, y0] of [[34, 10], [4, 70]]) {
    g.beginPath();
    g.moveTo(x0 + 34, y0);
    g.lineTo(x0 + 90, y0);
    g.lineTo(x0 + 56, y0 + 48);
    g.lineTo(x0, y0 + 48);
    g.fill();
  }
  const map = k.b.res.texture(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  const m = k.b.res.material(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, alphaTest: 0.5, roughness: 0.6 }));
  const mesh = new THREE.Mesh(k.b.res.geometry(new THREE.PlaneGeometry(h, h)), m);
  mesh.position.set(at[0] - k.o[0], y + h / 2, at[1] - k.o[1]);
  mesh.rotation.y = Math.atan2(n[0], n[1]);
  k.b.add(mesh);
  k.b.nightGlow(m, 0, 0.7);
}

/** A glass door of two leaves in a frame, its counter behind it: F opens the desk. */
function door(k: Kit, at: Pt, n: Pt, catalog: string, label: string, hint: string): void {
  const t: Pt = [-n[1], n[0]];
  const frame = k.mat(0xc9ccd0, 0.35, 0.7);
  const glass = k.mat(0x2b3f4c, 0.1, 0.6);
  const yaw = Math.atan2(n[0], n[1]);
  const box = (m: THREE.Material, side: number, y: number, w: number, h: number, d: number, out: number): void => k.mg.box(m, at[0] + t[0] * side + n[0] * out - k.o[0], y, at[1] + t[1] * side + n[1] * out - k.o[1], w, h, d, yaw);
  box(glass, 0, 1.4, 2.9, 2.7, 0.08, 0.08);
  for (const side of [-1.5, 0, 1.5]) box(frame, side, 1.4, 0.09, 2.85, 0.14, 0.1);
  box(frame, 0, 2.82, 3.1, 0.12, 0.14, 0.1);
  for (const side of [-0.22, 0.22]) box(frame, side, 1.15, 0.05, 0.7, 0.06, 0.18);
  k.b.shopSpots.push({ kind: 'store', position: k.b.toWorld(at[0] + n[0] * 1.2 - k.o[0], 0, at[1] + n[1] * 1.2 - k.o[1]), radius: 2.4, label, hint, catalog });
}

function terminal(k: Kit, ring: readonly Pt[]): void {
  const { b, mg, o } = k;
  const siding = ribbed(b, '#b7babd', '#83878c', '#d3d6d8');
  const band = ribbed(b, '#5a6068', '#3c4148', '#737a82');
  const glass = b.res.material(new THREE.MeshStandardMaterial({ color: 0x1f2e3a, roughness: 0.08, metalness: 0.7, emissive: 0xffd7a0, emissiveIntensity: 0, side: THREE.DoubleSide }));
  b.nightGlow(glass, 0.02, 0.55);
  const trim = k.mat(0x3a3e44, 0.5, 0.4);
  const H = 9;
  for (const e of edges(ring)) {
    panel(k, siding, e.a, e.c, 0, H, e.n);
    panel(k, trim, e.a, e.c, H, H + 0.35, e.n, 3.2, 0.12);
    if (e.len < 6) continue;
    panel(k, glass, e.a, e.c, 5.2, 6.5, e.n, 3.2, 0.06);
    panel(k, band, e.a, e.c, 6.5, 8.6, e.n, 3.2, 0.05);
    // the ramp side (north and north-east) is glass at the ground floor, mullions every 3 m
    if (e.n[1] < -0.3) {
      panel(k, glass, e.a, e.c, 0.15, 3.4, e.n, 3.2, 0.07);
      for (let s = 1.5; s < e.len; s += 3) mg.box(trim, e.a[0] + ((e.c[0] - e.a[0]) * s) / e.len + e.n[0] * 0.1 - o[0], 1.75, e.a[1] + ((e.c[1] - e.a[1]) * s) / e.len + e.n[1] * 0.1 - o[1], 0.1, 3.4, 0.1);
    }
  }
  lid(k, k.mat(0xa9a59c, 0.95), ring, H);
  // plant on the roof
  for (const [s, deep, w, h] of [[22, -9, 6, 1.4], [34, -14, 3, 1.1], [45, -10, 4, 1.6]]) {
    const p = face(s, deep);
    mg.box(k.mat(0x8f9296, 0.7, 0.3), p[0] - o[0], H + h / 2, p[1] - o[1], w, h, 3, Math.atan2(OUT[0], OUT[1]));
  }
  solid(b, ring, o, H);

  // the front: glass beside the door, the door itself, the name
  panel(k, glass, face(13, 0), face(DOOR_S - 1.6, 0), 0.15, 3.6, OUT, 3.2, 0.07);
  panel(k, glass, face(DOOR_S + 1.6, 0), face(27, 0), 0.15, 3.6, OUT, 3.2, 0.07);
  door(k, face(DOOR_S, 0.05), OUT, 'ap-signature-desk', 'Signature Aviation front desk', 'coffee and a cookie for the flying public');
  signs(k, [
    lettering('SIGNATURE AVIATION', face(41, 0.14), OUT, 6.85, 16, 1.35),
    lettering('6005', face(55.5, 0.14), OUT, 7.0, 3, 1),
    lettering('6005', face(DOOR_S, 0.12), OUT, 3.25, 1.8, 0.6),
    lettering('SIGNATURE', [162.6, 3847.4], [0.67, -0.74], 6.85, 10, 1.35),
  ]);
  logo(k, face(31, 0.15), OUT, 6.75, 1.6);

  // the porch: a deep ribbed fascia on two square piers, lit from under
  for (const e of edges(PORCH)) panel(k, band, e.a, e.c, 4.9, 6.3, e.n);
  lid(k, k.mat(0x8b8e92, 0.8), PORCH, 6.3);
  lid(k, k.mat(0xd9d8d2, 0.9), PORCH, 4.9, true);
  lid(k, k.mat(0xc2beb4, 0.95), PORCH, -0.012);
  for (const [x, z] of PIERS) {
    const yaw = Math.atan2(OUT[0], OUT[1]);
    mg.box(siding, x - o[0], 2.45, z - o[1], 1.1, 4.9, 1.1, yaw);
    mg.box(trim, x - o[0], 0.25, z - o[1], 1.25, 0.5, 1.25, yaw);
    b.collider(x - o[0] - 0.65, x - o[0] + 0.65, z - o[1] - 0.65, z - o[1] + 0.65, 0, 4.9, true);
  }
  const lampGlass = b.res.material(new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffe2ae, emissiveIntensity: 0.2 }));
  b.nightGlow(lampGlass, 0.2, 2.2);
  for (const [s, out] of [[16, 3], [20, 3], [24, 3], [17, 8], [22, 8]]) {
    const p = face(s, out);
    mg.box(lampGlass, p[0] - o[0], 4.87, p[1] - o[1], 0.5, 0.06, 0.5);
  }
  b.light(0xffe0b0, 9, 20, face(19.6, 4)[0] - o[0], 4.5, face(19.6, 4)[1] - o[1], 0);
  b.building((133 + 156) / 2 - o[0], (3824 + 3869) / 2 - o[1], 34, 34, '#c9ccce', 'Private jets');
  b.zone('Signature Aviation', 100 - o[0], 175 - o[0], 3815 - o[1], 3875 - o[1]);
}

/** The desert bed along the front: red rock, agaves, shrubs, two small palms and knee-high lamps. */
function garden(k: Kit, open: (x: number, z: number, r: number) => boolean): void {
  const { b, mg, o } = k;
  lid(k, k.mat(0x9a5f45, 1), [face(28, 0.1), face(57, 0.1), face(57, 4.6), face(28, 4.6)], -0.012);
  const sage = k.mat(0x6f8354, 0.95);
  const agave = k.mat(0x7f9c86, 0.85);
  for (let s = 30; s < 56; s += 2.4) {
    const [x, z] = face(s, 1.4 + chance(s, 1) * 2.4);
    if (!open(x, z, 0.8)) continue;
    if (chance(s, 2) < 0.55) {
      const g = new THREE.IcosahedronGeometry(0.45 + chance(s, 3) * 0.35, 1);
      g.scale(1, 0.75, 1);
      mg.at(sage, g, x - o[0], 0.32, z - o[1]);
    } else {
      for (let i = 0; i < 9; i++) {
        const leaf = new THREE.ConeGeometry(0.11, 0.95, 4);
        leaf.translate(0, 0.45, 0);
        leaf.rotateZ(i ? 0.35 + (i % 3) * 0.28 : 0);
        leaf.rotateY((i * Math.PI * 2) / 8);
        mg.at(agave, leaf, x - o[0], 0, z - o[1]);
      }
    }
  }
  for (const s of [33, 51]) {
    const [x, z] = face(s, 3.2);
    if (!open(x, z, 0.4)) continue;
    palmInto(mg, x - o[0], z - o[1], 6.5 + chance(s, 4) * 2, Math.floor(chance(s, 5) * 1000));
    b.collider(x - o[0] - 0.3, x - o[0] + 0.3, z - o[1] - 0.3, z - o[1] + 0.3, 0, 7, true);
  }
  const post = k.mat(0x3b3d40, 0.6, 0.5);
  const glow = b.res.material(new THREE.MeshStandardMaterial({ color: 0xffe9c4, emissive: 0xffd596, emissiveIntensity: 0.1 }));
  b.nightGlow(glow, 0.1, 2);
  for (let s = 29; s < 58; s += 5.5) {
    const [x, z] = face(s, 5);
    if (!open(x, z, 0.25)) continue;
    mg.box(post, x - o[0], 0.35, z - o[1], 0.18, 0.7, 0.18);
    mg.box(glow, x - o[0], 0.78, z - o[1], 0.22, 0.16, 0.22);
    b.collider(x - o[0] - 0.12, x - o[0] + 0.12, z - o[1] - 0.12, z - o[1] + 0.12, 0, 0.86, true);
  }
}

function maverick(k: Kit, ring: readonly Pt[]): void {
  const { b } = k;
  const white = ribbed(b, '#e4e2dc', '#c4c2bc', '#f2f0ea');
  const red = k.mat(0x9e2027, 0.6, 0.2);
  const glass = b.res.material(new THREE.MeshStandardMaterial({ color: 0x223442, roughness: 0.1, metalness: 0.65, emissive: 0xffd7a0, emissiveIntensity: 0, side: THREE.DoubleSide }));
  b.nightGlow(glass, 0.02, 0.5);
  let front: { a: Pt; c: Pt; n: Pt; len: number } | null = null;
  for (const e of edges(ring)) {
    panel(k, white, e.a, e.c, 0, 6, e.n);
    panel(k, red, e.a, e.c, 4.3, 5.4, e.n, 3.2, 0.05);
    if (e.n[0] < -0.7 && e.len > 20 && (!front || e.len > front.len)) front = e;
  }
  lid(k, k.mat(0xb4b1a8, 0.95), ring, 6);
  solid(b, ring, k.o, 6);
  if (front) {
    const { a, c, n, len } = front;
    const at = (s: number): Pt => [a[0] + ((c[0] - a[0]) * s) / len, a[1] + ((c[1] - a[1]) * s) / len];
    const mid = len / 2;
    panel(k, glass, at(2), at(mid - 2), 0.5, 3.2, n, 3.2, 0.06);
    panel(k, glass, at(mid + 2), at(len - 2), 0.5, 3.2, n, 3.2, 0.06);
    door(k, [at(mid)[0] + n[0] * 0.05, at(mid)[1] + n[1] * 0.05], n, 'ap-maverick-desk', 'Maverick Helicopters front desk', 'caps and little helicopters');
    signs(k, [lettering('MAVERICK HELICOPTERS', [at(mid)[0] + n[0] * 0.16, at(mid)[1] + n[1] * 0.16], n, 4.35, Math.min(18, len - 4), 1)]);
  }
  b.building(93 - k.o[0], 4006 - k.o[1], 20, 80, '#e4e2dc', 'Helicopters');
}

/** A hangar: tall ribbed walls, a shallow roof, and on the ramp side its doors, shut. */
function hangar(k: Kit, ring: readonly Pt[], height: number, data: AirportData): void {
  const { b, o } = k;
  const wall = ribbed(b, '#c3bcae', '#a39c8f', '#d6d0c3');
  const leaf = [k.mat(0x8f969d, 0.6, 0.35), k.mat(0x7d848b, 0.6, 0.35)];
  const list = edges(ring);
  const onRamp = (e: { a: Pt; c: Pt; n: Pt }): boolean => data.aprons.some((ap) => inRing((e.a[0] + e.c[0]) / 2 + e.n[0] * 8, (e.a[1] + e.c[1]) / 2 + e.n[1] * 8, ap));
  const doors = [...list].sort((p, q) => Number(onRamp(q)) - Number(onRamp(p)) || q.len - p.len)[0];
  for (const e of list) {
    panel(k, wall, e.a, e.c, 0, height, e.n);
    panel(k, k.mat(0x6c665c, 0.7), e.a, e.c, height, height + 0.5, e.n, 3.2, 0.1);
  }
  if (doors && doors.len > 8) {
    const { a, c, n, len } = doors;
    const count = Math.floor((len - 3) / 4.5);
    for (let i = 0; i < count; i++) {
      const s0 = (len - count * 4.5) / 2 + i * 4.5;
      const at = (s: number): Pt => [a[0] + ((c[0] - a[0]) * s) / len, a[1] + ((c[1] - a[1]) * s) / len];
      panel(k, leaf[i % 2], at(s0 + 0.06), at(s0 + 4.44), 0, height - 2.2, n, 3.2, i % 2 ? 0.16 : 0.08);
    }
  }
  lid(k, k.mat(0xd2d0ca, 0.6, 0.2), ring, height);
  solid(b, ring, o, height);
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  b.building(cx - o[0], cz - o[1], 40, 36, '#b9b2a4', 'Hangar');
}

/** Turns a box of an aircraft's own frame into world-aligned bounds round (x, z). */
function around(b: DistrictBuilder, o: Pt, x: number, z: number, yaw: number, x0: number, x1: number, z0: number, z1: number, minY: number, topY: number): void {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const xs: number[] = [];
  const zs: number[] = [];
  for (const [px, pz] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) {
    xs.push(x - o[0] + px * c + pz * s);
    zs.push(z - o[1] - px * s + pz * c);
  }
  b.collider(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), minY, topY, true);
}

function instanced(k: Kit, g: THREE.BufferGeometry, m: THREE.Material, at: readonly { x: number; z: number; yaw: number; scale: number }[], tints?: readonly number[]): void {
  if (!at.length) return;
  const mesh = new THREE.InstancedMesh(k.b.res.geometry(g), m, at.length);
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  at.forEach((p, i) => {
    matrix.compose(new THREE.Vector3(p.x - k.o[0], 0, p.z - k.o[1]), turn.setFromAxisAngle(up, p.yaw), new THREE.Vector3(p.scale, p.scale, p.scale));
    mesh.setMatrixAt(i, matrix);
    if (tints) mesh.setColorAt(i, new THREE.Color(tints[i]));
  });
  mesh.computeBoundingSphere();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  k.b.add(mesh);
}

/** The private terminal's corner of the field. `rings` are every building outline nearby (the jets keep a wing's length off them). */
export function* buildSignature(b: DistrictBuilder, data: AirportData, areas: readonly Area[], origin: Pt, open: (x: number, z: number, r: number) => boolean): Generator<string, void, void> {
  const k = kit(b, origin);
  const ringOf = (id: string): Pt[] | null => (areas.find((a) => a.id === id)?.polys[0].o as Pt[] | undefined) ?? null;
  const main = ringOf(SIGNATURE_ID);
  if (main) terminal(k, main);
  yield 'terminal';
  garden(k, open);
  const mav = ringOf(MAVERICK_ID);
  if (mav) maverick(k, mav);
  yield 'helicopter base';
  for (const id of HANGAR_IDS) {
    const ring = ringOf(id);
    if (ring) hangar(k, ring, HANGAR_HEIGHT[id], data);
    yield 'hangars';
  }
  adopt(b, k.mg.flush(b));

  const walls = areas.filter((a) => a.k === 'building').map((a) => a.polys[0].o as Pt[]);
  const jets = rampJets(data.aprons, walls);
  const jet = bizJetGeometry();
  const paint = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.3 }));
  const trim = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 }));
  instanced(k, jet.body, paint, jets);
  instanced(k, jet.fixed, paint, jets);
  instanced(k, jet.accent, trim, jets, jets.map((j) => PAINTS[j.paint]));
  for (const j of jets) {
    const s = j.scale;
    around(b, origin, j.x, j.z, j.yaw, -1.2 * s, 1.2 * s, -10.2 * s, 8.6 * s, 0, 3.3 * s);
    around(b, origin, j.x, j.z, j.yaw, -8.3 * s, 8.3 * s, -3.4 * s, 0.4 * s, 1, 1.7 * s);
  }
  yield 'jets';
  const helis = data.helipads
    .filter(([x, z]) => x > 25 && x < 200 && z > 3860 && z < 4150 && chance(x, z, 7) < 0.6)
    .map(([x, z]) => ({ x, z, yaw: -Math.PI / 2 + (chance(x, z, 8) - 0.5) * 0.5, scale: 1 }));
  instanced(k, helicopterGeometry(), paint, helis);
  for (const h of helis) around(b, origin, h.x, h.z, h.yaw, -1.3, 1.3, -7.4, 3, 0, 3.7);
  // two floods over the ramp
  const mast = new Merger();
  const steel = k.mat(0x8a9096, 0.5, 0.5);
  const head = b.res.material(new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffc070, emissiveIntensity: 0.2 }));
  b.nightGlow(head, 0.2, 3);
  for (const [x, z] of [[150, 3812], [300, 3560], [96, 3712]]) {
    mast.box(steel, x - origin[0], 9, z - origin[1], 0.35, 18, 0.35);
    mast.box(head, x - origin[0], 18.2, z - origin[1], 2.2, 0.5, 0.7);
    b.collider(x - origin[0] - 0.25, x - origin[0] + 0.25, z - origin[1] - 0.25, z - origin[1] + 0.25, 0, 18, true);
    b.light(0xffc98a, 30, 70, x - origin[0], 17, z - origin[1], 0);
  }
  adopt(b, mast.flush(b));
  yield 'ramp';
}
