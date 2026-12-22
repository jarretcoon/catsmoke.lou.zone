import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { buildDriver } from '../npcs';
import type { CarKind } from './props';
import { rainOnPaint } from './carRain';
import { cabinSeats, HEAD_FLOOR } from './cabinSeats';
import { carPaintMaterial } from './carPaint';
import { buildFarCarGeos } from './farCars';
import { buildKitBody, wheelParts, archFlare, wellLiner, trapPrism, ridge } from './carKit';
import { limoKit, suvKit, sedanKit, pickupKit, sportKit, truckKit, taxiKit, ipaceKit, ojaiKit } from './carKitSpecs';
import { cabWriting, patch, skinZ } from './cabTrim';
import { strokes } from './strokeFont';

/*
 * Shaped traffic: sculpted car bodies, the Deuce double-decker and the chase vehicles.
 *
 * Every vehicle is a handful of meshes, one per material (paint, glass, bright trim, dark trim,
 * lamps), each a merged geometry that is cached per body type. Callers bake the plain-coloured
 * ones further (bakeGroup / bakeStatic), so a traffic car ends up as three draw calls:
 * shiny parts, matte parts and one lamp/plate mesh that samples a shared atlas.
 * Every geometry keeps exactly position / normal / uv so the static batcher can fold parked cars.
 */

// ---------------------------------------------------------------- materials
const matCache = new Map<string, THREE.Material>();
function std(color: number, roughness: number, metalness = 0): THREE.MeshStandardMaterial {
  const key = `v|${color}|${roughness}|${metalness}`;
  let m = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    matCache.set(key, m);
  }
  return m;
}
const paintCache = new Map<number, THREE.MeshPhysicalMaterial>();
/** A car's paint: its colour under a clear coat (carPaint.ts), wet in the rain (carRain.ts). One material per colour. */
const paintMat = (color: number) => {
  let m = paintCache.get(color);
  if (!m) {
    m = carPaintMaterial({ color, roughness: 0.32, metalness: 0 });
    // a dark paint is a deeper, glossier lacquer: it is the one that shows the sky sliding along its hood and roof, so it gets the sharper coat
    // (the same shader, so no new program and no extra draw)
    if (Math.max((color >> 16) & 255, (color >> 8) & 255, color & 255) < 0x3c) {
      m.roughness = 0.22;
      m.clearcoat = 1;
      m.clearcoatRoughness = 0.04;
    }
    paintCache.set(color, m);
  }
  return rainOnPaint(m);
};
const GLASS = () => std(0x1a2330, 0.1, 0.8);
const BRIGHT = () => std(0xc9cdd4, 0.25, 0.85);
const TRIM = () => std(0x17181c, 0.85, 0);

// ---------------------------------------------------------------- lamp / sign atlas
type Rect = readonly [number, number, number, number]; // canvas px x0, y0, x1, y1
const ATLAS = 512;
const R = {
  head: [0, 0, 64, 32],
  tail: [64, 0, 128, 32],
  amber: [128, 0, 160, 32],
  brake: [160, 0, 224, 32],
  white: [224, 0, 256, 32],
  plate: [256, 0, 384, 64],
  taxi: [384, 0, 512, 64],
  dest: [0, 64, 512, 128],
  deuce: [0, 128, 512, 224],
  police: [0, 224, 512, 288],
  animal: [0, 288, 512, 352],
  rtc: [0, 352, 256, 416],
  // rideshare: windscreen trade-dress stickers, the Waymo dome's rider-initials LED, rider screens, door wordmark
  uber: [256, 352, 352, 400],
  lyft: [352, 352, 448, 400],
  lou: [448, 352, 512, 384],
  domeIdle: [448, 384, 512, 416],
  waymo: [0, 416, 256, 464],
  screen: [256, 416, 384, 480],
  screenMap: [384, 416, 512, 480],
  zoox: [0, 464, 256, 512],
  route: [256, 480, 512, 512], // the RTC route bus's LED sign
} as const satisfies Record<string, Rect>;

/** A rounded "W" in Waymo's teal-to-blue (drawn, not copied): three strokes meeting in two valleys. */
function waymoMark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const g = ctx.createLinearGradient(x, y, x + s, y + s);
  g.addColorStop(0, '#1fd6c4');
  g.addColorStop(1, '#2f6dff');
  ctx.strokeStyle = g;
  ctx.lineWidth = s * 0.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.08, y + s * 0.18);
  ctx.lineTo(x + s * 0.3, y + s * 0.82);
  ctx.lineTo(x + s * 0.5, y + s * 0.4);
  ctx.lineTo(x + s * 0.7, y + s * 0.82);
  ctx.lineTo(x + s * 0.92, y + s * 0.18);
  ctx.stroke();
}

/** The flat colour of the atlas cell at (u, v): for a copy of a lamp or plate quad that carries vertex colours (nearModels.ts). */
export function atlasHex(u: number, v: number): number {
  const x = u * ATLAS, y = (1 - v) * ATLAS;
  const flat = { head: 0xfff6dc, tail: 0xc8141c, amber: 0xe8941c, brake: 0xc00c1c, white: 0xf4f6ff, plate: 0xe9eef2, taxi: 0xffd21f } as const;
  for (const [name, hex] of Object.entries(flat)) {
    const [x0, y0, x1, y1] = R[name as keyof typeof flat];
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return hex;
  }
  return 0x1a1c20;
}

/** Rideshare cells of the vehicle atlas. */
function paintRideshare(ctx: CanvasRenderingContext2D, fill: (r: Rect, col: string) => void, text: (r: Rect, s: string, col: string, font: string, dy?: number) => void): void {
  // Uber trade dress: white wordmark on a black square sticker
  fill(R.uber, '#000000');
  text(R.uber, 'Uber', '#ffffff', '500 34px "Segoe UI", Arial, sans-serif', 1);
  // Lyft: white lowercase on pink
  fill(R.lyft, '#ff00bf');
  text(R.lyft, 'lyft', '#ffffff', 'bold 36px "Segoe UI", Arial, sans-serif', -2);
  // Waymo dome LED: the rider's initials in teal dots, and an idle glyph
  fill(R.lou, '#05080a');
  text(R.lou, 'LOU', '#3dffe0', 'bold 24px "Courier New", monospace', 1);
  fill(R.domeIdle, '#05080a');
  waymoMark(ctx, R.domeIdle[0] + 18, R.domeIdle[1] + 2, 28);
  // Door wordmark: the W and "waymo" in slate on white paint
  fill(R.waymo, '#f2f3f1');
  waymoMark(ctx, R.waymo[0] + 10, R.waymo[1] + 6, 36);
  ctx.fillStyle = '#3c4650';
  ctx.font = '600 34px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('waymo', R.waymo[0] + 56, R.waymo[1] + 25, 190);
  // Rider screen (seat backs): deep blue map, a teal route line and a greeting
  const sc = R.screen;
  const g = ctx.createLinearGradient(0, sc[1], 0, sc[3]);
  g.addColorStop(0, '#0b2140');
  g.addColorStop(1, '#06101f');
  ctx.fillStyle = g;
  ctx.fillRect(sc[0], sc[1], sc[2] - sc[0], sc[3] - sc[1]);
  ctx.fillStyle = '#e8f6ff';
  ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Hi, Lou', sc[0] + 10, sc[1] + 16);
  ctx.fillStyle = '#7fe8ff';
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Buckle up • 4 min', sc[0] + 10, sc[1] + 34);
  ctx.strokeStyle = '#2fe0c8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sc[0] + 14, sc[1] + 56);
  ctx.lineTo(sc[0] + 60, sc[1] + 48);
  ctx.lineTo(sc[0] + 110, sc[1] + 52);
  ctx.stroke();
  // Zoox side wordmark: lowercase on the light body panel
  fill(R.zoox, '#e9ecee');
  text(R.zoox, 'zoox', '#20262c', '600 34px "Segoe UI", Arial, sans-serif', 1);
  // Map tile (dash screen): grid streets with the route
  const mp = R.screenMap;
  ctx.fillStyle = '#0c1a2c';
  ctx.fillRect(mp[0], mp[1], mp[2] - mp[0], mp[3] - mp[1]);
  ctx.strokeStyle = '#2a3e58';
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(mp[0] + i * 21, mp[1]);
    ctx.lineTo(mp[0] + i * 21, mp[3]);
    ctx.moveTo(mp[0], mp[1] + i * 11);
    ctx.lineTo(mp[2], mp[1] + i * 11);
    ctx.stroke();
  }
  ctx.strokeStyle = '#33f0d0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mp[0] + 20, mp[3] - 8);
  ctx.lineTo(mp[0] + 64, mp[3] - 8);
  ctx.lineTo(mp[0] + 64, mp[1] + 10);
  ctx.stroke();
}

let atlasTex: THREE.CanvasTexture | null = null;
function atlas(): THREE.CanvasTexture {
  if (atlasTex) return atlasTex;
  const c = document.createElement('canvas');
  c.width = ATLAS;
  c.height = ATLAS;
  const ctx = c.getContext('2d')!;
  const fill = (r: Rect, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
  };
  const glow = (r: Rect, inner: string, outer: string) => {
    const cx = (r[0] + r[2]) / 2;
    const cy = (r[1] + r[3]) / 2;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(r[2] - r[0], r[3] - r[1]) * 0.6);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
  };
  const text = (r: Rect, s: string, col: string, font: string, dy = 0) => {
    ctx.fillStyle = col;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2 + dy, r[2] - r[0] - 8);
  };
  glow(R.head, '#ffffff', '#fff1c8');
  glow(R.tail, '#ff5a5a', '#c8101c');
  glow(R.amber, '#ffd27a', '#ff9418');
  glow(R.brake, '#ff4040', '#b00818');
  fill(R.white, '#f4f6ff');
  // Nevada plate: pale blue-grey sky, dark letters
  fill(R.plate, '#e9eef2');
  ctx.fillStyle = '#5b8ac2';
  ctx.fillRect(R.plate[0], R.plate[1] + 48, 128, 16);
  ctx.strokeStyle = '#33415a';
  ctx.lineWidth = 3;
  ctx.strokeRect(R.plate[0] + 2, R.plate[1] + 2, 124, 60);
  text(R.plate, 'LOU 777', '#1b2a52', 'bold 28px system-ui, sans-serif', -4);
  // Taxi roof topper
  fill(R.taxi, '#ffd21f');
  ctx.fillStyle = '#121212';
  ctx.fillRect(R.taxi[0], R.taxi[1] + 46, 128, 18);
  text(R.taxi, 'TAXI', '#121212', 'bold 40px system-ui, sans-serif', -8);
  // LED destination sign: amber dot-matrix on black
  fill(R.dest, '#07080a');
  text(R.dest, 'THE DEUCE  ⟶  ON THE STRIP', '#ffb21c', 'bold 40px "Courier New", monospace');
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  for (let x = R.dest[0]; x < R.dest[2]; x += 4) ctx.fillRect(x, R.dest[1], 1, 64);
  for (let y = R.dest[1]; y < R.dest[3]; y += 4) ctx.fillRect(R.dest[0], y, 512, 1);
  // Side branding (lit): gold script on black
  fill(R.deuce, '#101114');
  const gg = ctx.createLinearGradient(0, R.deuce[1], 0, R.deuce[3]);
  gg.addColorStop(0, '#fff0b0');
  gg.addColorStop(0.5, '#e5b54a');
  gg.addColorStop(1, '#9c6a1c');
  ctx.fillStyle = gg;
  ctx.font = 'italic bold 64px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('The Deuce', 22, R.deuce[1] + 44, 330);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#f4f0e6';
  ctx.fillText('ON THE STRIP  •  24/7', 26, R.deuce[1] + 82, 320);
  ctx.fillStyle = '#c8202c';
  ctx.fillRect(380, R.deuce[1] + 14, 112, 68);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RTC', 436, R.deuce[1] + 50, 100);
  // Door decals
  fill(R.police, '#f4f4f2');
  ctx.fillStyle = '#c9a23a';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? 11 : 26;
    ctx.lineTo(48 + Math.cos(a) * rr, R.police[1] + 32 + Math.sin(a) * rr);
  }
  ctx.fill();
  text([96, R.police[1], 512, R.police[3]] as Rect, 'METRO POLICE', '#14213d', 'bold 46px system-ui, sans-serif', 2);
  fill(R.animal, '#f2f2ee');
  ctx.fillStyle = '#2d5a2d';
  ctx.fillRect(0, R.animal[1] + 52, 512, 12);
  text(R.animal, 'ANIMAL CONTROL', '#2d5a2d', 'bold 44px system-ui, sans-serif', -4);
  fill(R.rtc, '#101114');
  text(R.rtc, 'DEUCE', '#e5b54a', 'italic bold 44px Georgia, serif');
  fill(R.route, '#07080a');
  text(R.route, 'RTC  •  DOWNTOWN', '#ffb21c', 'bold 22px "Courier New", monospace');
  paintRideshare(ctx, fill, text);
  atlasTex = new THREE.CanvasTexture(c);
  atlasTex.colorSpace = THREE.SRGBColorSpace;
  atlasTex.anisotropy = 4;
  return atlasTex;
}
let lampMatShared: THREE.MeshBasicMaterial | null = null;
/** Unlit atlas material: head/tail lamps, plates, the taxi topper, the Deuce's LED sign. */
function lampMat(): THREE.MeshBasicMaterial {
  return (lampMatShared ??= new THREE.MeshBasicMaterial({ map: atlas() }));
}

/** One lamp quad of a car, in the car's own space (+z is the nose): its centre and half sizes. */
export interface LampSpot {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
}

/** The lamp mesh of a car (the one that samples the lamp atlas), or null for a body that draws its lamps another way. */
export function lampMeshOf(root: THREE.Object3D): THREE.Mesh | null {
  for (const c of root.children) if ((c as THREE.Mesh).isMesh && (c as THREE.Mesh).material === lampMatShared && lampMatShared) return c as THREE.Mesh;
  return null;
}

const inRect = (r: Rect, u: number, v: number): boolean => {
  const px = u * ATLAS;
  const py = (1 - v) * ATLAS;
  return px >= r[0] && px <= r[2] && py >= r[1] && py <= r[3];
};

/**
 * Where a body's headlamps, tail lamps and high brake lamp are, read back from the quads it baked into its lamp mesh (6 vertices
 * a quad, the atlas rectangle tells which lamp it is, the normal says front or back). src/driveLights.ts lights them while Lou drives.
 */
export function lampSpots(mesh: THREE.Mesh): { head: LampSpot[]; tail: LampSpot[]; brake: LampSpot[] } {
  const out = { head: [] as LampSpot[], tail: [] as LampSpot[], brake: [] as LampSpot[] };
  const g = mesh.geometry;
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  const nor = g.getAttribute('normal');
  if (!pos || !uv || !nor || g.index) return out;
  for (let i = 0; i + 5 < pos.count; i += 6) {
    const u = (uv.getX(i) + uv.getX(i + 2)) / 2;
    const v = (uv.getY(i) + uv.getY(i + 4)) / 2;
    const nz = nor.getZ(i);
    if (Math.abs(nz) < 0.9) continue;
    const list = inRect(R.head, u, v) ? (nz > 0 ? out.head : null) : inRect(R.tail, u, v) ? (nz < 0 ? out.tail : null) : inRect(R.brake, u, v) ? (nz < 0 ? out.brake : null) : null;
    if (!list) continue;
    // the quad is bl, br, tr, bl, tr, tl: its box is the lamp
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, zs = 0;
    for (let k = 0; k < 6; k++) {
      x0 = Math.min(x0, pos.getX(i + k));
      x1 = Math.max(x1, pos.getX(i + k));
      y0 = Math.min(y0, pos.getY(i + k));
      y1 = Math.max(y1, pos.getY(i + k));
      zs += pos.getZ(i + k) / 6;
    }
    list.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: zs, w: (x1 - x0) / 2, h: (y1 - y0) / 2 });
  }
  return out;
}
let decalMatShared: THREE.MeshStandardMaterial | null = null;
/** Lit atlas material: painted-on livery (door decals, the Deuce side logo). */
function decalMat(): THREE.MeshStandardMaterial {
  return (decalMatShared ??= new THREE.MeshStandardMaterial({ map: atlas(), roughness: 0.4 }));
}

// ---------------------------------------------------------------- geometry helpers
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();

/** Strip to position/normal/uv (adding a dummy uv if missing) and drop the index. */
function norm(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  for (const name of Object.keys(out.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') out.deleteAttribute(name);
  if (!out.attributes.normal) out.computeVertexNormals();
  if (!out.attributes.uv) out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  out.clearGroups();
  return out;
}

/** Collects transformed part geometries per material, then merges each list into one mesh. */
class Parts {
  readonly lists = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(m: THREE.Material, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): void {
    const g = norm(geo.clone());
    tmpM.compose(V(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), V(sx, sy, sz));
    g.applyMatrix4(tmpM);
    this.raw(m, g);
  }
  raw(m: THREE.Material, g: THREE.BufferGeometry): void {
    let l = this.lists.get(m);
    if (!l) this.lists.set(m, (l = []));
    l.push(norm(g));
  }
  merged(): Array<[THREE.Material, THREE.BufferGeometry]> {
    const out: Array<[THREE.Material, THREE.BufferGeometry]> = [];
    for (const [m, l] of this.lists) {
      const g = l.length === 1 ? l[0] : mergeGeometries(l, false);
      if (!g) continue;
      g.computeBoundingSphere();
      out.push([m, g]);
    }
    return out;
  }
}

function addMeshes(group: THREE.Group, list: Array<[THREE.Material, THREE.BufferGeometry]>, cast = true): void {
  for (const [m, g] of list) {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = cast && !(m as THREE.MeshBasicMaterial).isMeshBasicMaterial && !m.transparent;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}

/** Flat polygon (any winding) facing `n`; uv = planar coords. */
function planar(pts: THREE.Vector3[], n: THREE.Vector3): THREE.BufferGeometry {
  const nn = n.clone().normalize();
  const t = Math.abs(nn.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(t, nn).normalize();
  const v = new THREE.Vector3().crossVectors(nn, u);
  const c2 = pts.map((p) => new THREE.Vector2(p.dot(u), p.dot(v)));
  const faces = THREE.ShapeUtils.triangulateShape(c2, []);
  const pos: number[] = [];
  const nor: number[] = [];
  const uvs: number[] = [];
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  for (const f of faces) {
    let [a, b, c] = f;
    e1.subVectors(pts[b], pts[a]);
    e2.subVectors(pts[c], pts[a]);
    if (e1.cross(e2).dot(nn) < 0) [b, c] = [c, b];
    for (const i of [a, b, c]) {
      pos.push(pts[i].x, pts[i].y, pts[i].z);
      nor.push(nn.x, nn.y, nn.z);
      uvs.push(c2[i].x, c2[i].y);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

/** Atlas quad: centre, half-extent "right" and "up" vectors as seen by the viewer (normal = right × up). */
function aquad(c: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3, r: Rect, inset = 1): THREE.BufferGeometry {
  const u0 = (r[0] + inset) / ATLAS;
  const u1 = (r[2] - inset) / ATLAS;
  const v1 = 1 - (r[1] + inset) / ATLAS;
  const v0 = 1 - (r[3] - inset) / ATLAS;
  const bl = c.clone().sub(right).sub(up);
  const br = c.clone().add(right).sub(up);
  const tr = c.clone().add(right).add(up);
  const tl = c.clone().sub(right).add(up);
  const n = new THREE.Vector3().crossVectors(right, up).normalize();
  const pos = [bl, br, tr, bl, tr, tl].flatMap((p) => [p.x, p.y, p.z]);
  const uv = [u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// Facing helpers for aquad (half sizes w, h)
const FRONT = (w: number, h: number): [THREE.Vector3, THREE.Vector3] => [V(w, 0, 0), V(0, h, 0)];
const BACK = (w: number, h: number): [THREE.Vector3, THREE.Vector3] => [V(-w, 0, 0), V(0, h, 0)];
const SIDE = (s: number, w: number, h: number): [THREE.Vector3, THREE.Vector3] => [V(0, 0, -s * w), V(0, h, 0)];

/** Side-profile extrusion: shape x = car z, shape y = height; extruded across the car's width. */
function extrudeSide(shape: THREE.Shape, width: number, bevel: number, segs = 1, curveSegs = 3): THREE.BufferGeometry {
  const depth = Math.max(0.01, width - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segs, curveSegments: curveSegs, steps: 1 });
  g.rotateY(-Math.PI / 2);
  g.translate(depth / 2, 0, 0);
  return g;
}
const smooth = (g: THREE.BufferGeometry) => toCreasedNormals(g, 0.72);

/** Tyre (rounded section) + rim disc, axle along x, centred at the origin. */
function tyreGeo(r: number, w: number, seg = 12): THREE.BufferGeometry {
  const hw = w / 2;
  const pts = [V(r * 0.6, -hw, 0), V(r - 0.02, -hw, 0), V(r, -hw + 0.05, 0), V(r, hw - 0.05, 0), V(r - 0.02, hw, 0), V(r * 0.6, hw, 0)].map((p) => new THREE.Vector2(p.x, p.y));
  const g = new THREE.LatheGeometry(pts, seg);
  g.rotateZ(Math.PI / 2);
  return g;
}
function rimGeo(r: number, w: number, seg = 12): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r, r * 0.92, w, seg);
  g.rotateZ(Math.PI / 2);
  return g;
}

// ---------------------------------------------------------------- car bodies
/** Every body the builder knows: traffic kinds, the chase vehicles and the two Waymo models. */
type BodyKind = CarKind | 'van' | 'cop' | 'ipace' | 'ojai';
interface Spec {
  L: number;
  W: number;
  clear: number; // underside height
  nose: number; // top of the front face
  belt: number; // beltline (hood at the windshield, door tops)
  deck: number; // trunk lid height at the rear
  roof: number;
  ws0: number; // windshield base z
  ws1: number; // windshield top z
  rw1: number; // rear window top z
  rw0: number; // rear window base z
  wr: number; // wheel radius
  wf: number; // front axle z
  wb: number; // rear axle z
  tumble: number; // cabin inset per side
  posts: number[]; // window split positions (B / C / limo pillars)
  taper: number; // cabin narrows toward the roof
  seatR?: number; // where the rear bench sits when the cabin is open (default: just ahead of the rear window; a wagon's falls short of that)
  seatMore?: number[]; // more benches behind the front seats in the open cabin (a stretch's third row)
  bed?: number; // a pickup: the height of the bed rails; a box truck: the top of the box (`deck` is then the bed floor / chassis top)
  seat?: [number, number, number]; // where Lou sits at the wheel when the body is not a car's (a bus's driver seat)
  kit?: boolean; // built from the lofted body kit (carKit.ts, carKitSpecs.ts) with its own front, rear, wheels and arches
  wheel?: 'dark' | 'disc'; // a kit body's wheels: black five-spoke (the I-PACE's), or black covered discs (the Ojai's)
}

const SPECS: Record<BodyKind, Spec> = {
  sedan: { L: 4.7, W: 1.85, clear: 0.3, nose: 0.76, belt: 0.95, deck: 1.02, roof: 1.45, ws0: 0.85, ws1: 0.12, rw1: -0.46, rw0: -1.4, wr: 0.34, wf: 1.42, wb: -1.32, tumble: 0.045, posts: [-0.2], taper: 0.1, kit: true },
  cop: { L: 4.9, W: 1.9, clear: 0.3, nose: 0.82, belt: 1.0, deck: 1.02, roof: 1.48, ws0: 1.0, ws1: 0.22, rw1: -0.88, rw0: -1.45, wr: 0.35, wf: 1.5, wb: -1.5, tumble: 0.07, posts: [-0.3], taper: 0.13, kit: true },
  // Las Vegas Yellow Cab: a Toyota Prius v wagon (rounded nose, long raked screen, the roof carried back to a near-upright hatch)
  taxi: { L: 4.75, W: 1.85, clear: 0.28, nose: 0.78, belt: 0.97, deck: 1.1, roof: 1.56, ws0: 1.12, ws1: 0.2, rw1: -1.4, rw0: -2.28, wr: 0.34, wf: 1.42, wb: -1.4, tumble: 0.07, posts: [-0.12, -1.0], taper: 0.16, seatR: -0.95, kit: true },
  // Ford F-150 SuperCrew: a long hood, a four-door cab with an upright back, a 5.5 ft bed (deck = bed floor, bed = rail top)
  pickup: { L: 5.85, W: 2.03, clear: 0.3, nose: 1.2, belt: 1.38, deck: 1.0, bed: 1.45, roof: 1.95, ws0: 1.4, ws1: 0.62, rw1: -1.28, rw0: -1.34, wr: 0.43, wf: 1.95, wb: -1.74, tumble: 0.07, posts: [0.3], taper: 0.1, kit: true },
  // Isuzu NPR-style cab-over delivery truck: a tall flat cab, a box on the chassis behind it (deck = chassis top, bed = top of the box)
  truck: { L: 6.9, W: 2.1, clear: 0.38, nose: 1.25, belt: 1.3, deck: 0.95, bed: 3.15, roof: 2.25, ws0: 3.3, ws1: 3.05, rw1: 1.55, rw0: 1.5, wr: 0.42, wf: 2.5, wb: -2.3, tumble: 0.05, posts: [], taper: 0.04, seat: [0.45, 1.42, 2.55], seatR: 1.65, kit: true },
  // a cruiser motorcycle (Harley Sportster size): the width is the handlebar, the seat is where Lou sits
  moto: { L: 2.35, W: 0.84, clear: 0.15, nose: 1.0, belt: 0.95, deck: 0.8, roof: 1.1, ws0: 0.6, ws1: 0.5, rw1: -0.9, rw0: -0.95, wr: 0.34, wf: 0.82, wb: -0.78, tumble: 0, posts: [0.1], taper: 0, seat: [0, 0.74, -0.36] },
  // Cadillac Escalade ESV stretch (the Strip's SUV limo): tall slab sides, a short upright screen, a long run of glass, big grille
  limo: { L: 7.6, W: 2.04, clear: 0.36, nose: 1.2, belt: 1.4, deck: 1.4, roof: 1.95, ws0: 2.45, ws1: 1.55, rw1: -3.55, rw0: -3.62, wr: 0.42, wf: 2.55, wb: -2.7, tumble: 0.05, posts: [-2.4, -1.3, -0.2, 0.85], taper: 0.06, seat: [0.42, 1.0, 1.7], seatR: -0.45, seatMore: [-2.6], kit: true },
  // Chevrolet Tahoe: a tall hood, a raked screen, a squared-off tail with an upright liftgate
  suv: { L: 5.0, W: 2.0, clear: 0.4, nose: 1.06, belt: 1.18, deck: 1.18, roof: 1.88, ws0: 1.4, ws1: 0.62, rw1: -2.3, rw0: -2.38, wr: 0.4, wf: 1.62, wb: -1.58, tumble: 0.06, posts: [-0.25, -1.2], taper: 0.08, kit: true },
  sport: { L: 4.45, W: 1.92, clear: 0.24, nose: 0.6, belt: 0.84, deck: 0.86, roof: 1.27, ws0: 0.55, ws1: -0.3, rw1: -0.72, rw0: -1.72, wr: 0.34, wf: 1.42, wb: -1.36, tumble: 0.1, posts: [-0.62], taper: 0.16, kit: true },
  van: { L: 5.6, W: 2.05, clear: 0.42, nose: 1.08, belt: 1.2, deck: 1.2, roof: 2.0, ws0: 1.75, ws1: 1.25, rw1: 0.6, rw0: 0.6, wr: 0.4, wf: 1.95, wb: -1.85, tumble: 0.06, posts: [], taper: 0.06 },
  // Waymo's Jaguar I-PACE: short nose, raked screen, coupé roof falling to a cut-off tail, big 22" wheels
  ipace: { L: 4.68, W: 1.9, clear: 0.32, nose: 0.88, belt: 1.03, deck: 1.12, roof: 1.58, ws0: 1.12, ws1: 0.1, rw1: -0.25, rw0: -2.06, wr: 0.37, wf: 1.5, wb: -1.49, tumble: 0.08, posts: [-0.3], taper: 0.14, kit: true, wheel: 'dark' },
  // Waymo Ojai (the Zeekr-built minivan on the Strip since 2026): tall glass box, stubby nose, upright tail
  ojai: { L: 4.75, W: 1.95, clear: 0.3, nose: 0.98, belt: 1.02, deck: 1.06, roof: 1.98, ws0: 1.62, ws1: 0.98, rw1: -2.2, rw0: -2.3, wr: 0.36, wf: 1.62, wb: -1.55, tumble: 0.05, posts: [0.32, -1.32], taper: 0.05, kit: true, wheel: 'disc' },
  // RTC route bus (a rigid 40-footer): flat nose, window band to the roof header, rear engine; the driver sits front left
  bus: { L: 12.2, W: 2.6, clear: 0.3, nose: 1.0, belt: 1.22, deck: 1.22, roof: 3.3, ws0: 5.9, ws1: 5.9, rw1: -5.9, rw0: -5.9, wr: 0.56, wf: 3.9, wb: -3.34, tumble: 0.04, posts: [4.6], taper: 0, seat: [0.74, 1.22, 4.85] },
};

const lerp = THREE.MathUtils.lerp;

function bodyShape(s: Spec): THREE.Shape {
  const fz = s.L / 2;
  const rz = -s.L / 2;
  const sh = new THREE.Shape();
  sh.moveTo(fz - 0.2, s.clear);
  sh.quadraticCurveTo(fz + 0.02, s.clear, fz + 0.02, s.clear + 0.18);
  sh.lineTo(fz, s.nose - 0.12);
  sh.quadraticCurveTo(fz - 0.02, s.nose, fz - 0.24, s.nose + 0.01);
  sh.quadraticCurveTo(lerp(fz, s.ws0, 0.55), s.belt + 0.02, s.ws0, s.belt);
  sh.lineTo(s.rw0, s.belt);
  if (s.bed !== undefined) sh.lineTo(s.rw0, s.deck); // a pickup's cab ends in a wall and the bed is a floor behind it
  if (s.rw0 > rz + 0.32) sh.lineTo(rz + 0.26, s.deck);
  sh.quadraticCurveTo(rz, s.deck, rz - 0.01, s.deck - 0.18);
  sh.lineTo(rz - 0.02, s.clear + 0.16);
  sh.quadraticCurveTo(rz - 0.02, s.clear, rz + 0.2, s.clear);
  const arch = (cz: number) => {
    const ra = s.wr + 0.07;
    sh.lineTo(cz - ra, s.clear);
    sh.lineTo(cz - ra, Math.max(s.clear, s.wr));
    for (let i = 1; i <= 7; i++) {
      const a = Math.PI - (i / 7) * Math.PI;
      sh.lineTo(cz + Math.cos(a) * ra, s.wr + Math.sin(a) * ra);
    }
    sh.lineTo(cz + ra, s.clear);
  };
  arch(s.wb);
  arch(s.wf);
  sh.closePath();
  return sh;
}

function cabinShape(s: Spec): THREE.Shape {
  const sh = new THREE.Shape();
  const b = s.belt - 0.04;
  sh.moveTo(s.ws0 + 0.04, b);
  sh.lineTo(lerp(s.ws0, s.ws1, 0.82), lerp(s.belt, s.roof, 0.82));
  sh.quadraticCurveTo(s.ws1, s.roof, s.ws1 - 0.2, s.roof);
  sh.lineTo(s.rw1 + 0.16, s.roof);
  if (s.rw1 - s.rw0 > 0.2) {
    sh.quadraticCurveTo(s.rw1, s.roof, lerp(s.rw1, s.rw0, 0.18), lerp(s.roof, s.belt, 0.18));
  } else {
    sh.quadraticCurveTo(s.rw1 - 0.02, s.roof, s.rw1 - 0.04, s.roof - 0.16);
  }
  sh.lineTo(s.rw0 - 0.04, b);
  sh.closePath();
  return sh;
}

/** x half-width of the tapered cabin side at height y. */
function cabinHalf(s: Spec, y: number): number {
  const k = THREE.MathUtils.clamp((y - s.belt) / (s.roof - s.belt), 0, 1);
  return (s.W / 2 - s.tumble) * (1 - s.taper * k);
}

interface CarGeo {
  paint: THREE.BufferGeometry;
  glass: THREE.BufferGeometry;
  bright: THREE.BufferGeometry;
  trim: THREE.BufferGeometry;
  lamps: THREE.BufferGeometry;
  /** Optional extra panels in a second paint colour (cop doors). */
  paint2?: THREE.BufferGeometry;
  decal?: THREE.BufferGeometry;
  /** Open-cabin cars: the interior's own materials (seats, dash, wheel). */
  others: Array<[THREE.Material, THREE.BufferGeometry]>;
}

/**
 * Shared body for every car type: body shell, cabin, glass, wheels, lamps, bumpers, mirrors.
 * `open` (rideshare cars) leaves the cabin hollow: roof, pillars and see-through glass over an interior,
 * so the empty driver's seat of a Waymo, an Uber driver and Lou in the back all show through the windows.
 */
function buildBody(s: Spec, kind: BodyKind, open = false, apart = false): Parts {
  const p = new Parts();
  const paint = paintMat(0xffffff); // placeholder key, swapped per car
  const glass = open ? clearGlass() : GLASS();
  // the open limo is glazed like a real stretch Escalade: a clear windshield, lightly smoked front door glass, dark privacy glass over the passenger area
  const limoOpen = open && kind === 'limo';
  const smoke = limoOpen ? smokedGlass() : glass;
  const privacy = limoOpen ? privacyGlass() : glass;
  const bright = BRIGHT();
  const trim = TRIM();
  const lamps = lampMat();
  const fz = s.L / 2;
  const rz = -s.L / 2;
  const hw = s.W / 2;

  // the kinds built from the lofted body kit (src/world/carKit.ts) take the skin from there; the rest keep the slab body
  const kit = s.kit === true;
  if (kit) {
    const k = buildKitBody(kind === 'suv' ? suvKit(s) : kind === 'sedan' || kind === 'cop' ? sedanKit(s) : kind === 'taxi' ? taxiKit(s) : kind === 'pickup' ? pickupKit(s) : kind === 'truck' ? truckKit(s) : kind === 'sport' ? sportKit(s) : kind === 'ipace' ? ipaceKit(s) : kind === 'ojai' ? ojaiKit(s) : limoKit(s), open);
    for (const g of k.paint) p.raw(paint, g);
    for (const g of k.glass) p.raw(glass, g);
    for (const g of k.trim) p.raw(trim, g);
    for (const g of k.bright) p.raw(bright, g);
    for (const g of k.dark) p.raw(std(0x1d1e22, 0.92), g);
    if (kind === 'taxi') {
      for (const g of cabWriting(k.paint, s.L)) p.raw(trim, g);
      cabEnds(p, s, k.paint, bright, trim, lamps);
    }
  }
  // Body shell (with real wheel arches) and the cabin (tapered for tumblehome)
  if (kit) {
    // built above
  } else {
  p.raw(paint, smooth(extrudeSide(bodyShape(s), s.W, 0.07)));
  if (open) {
    openCabin(p, s, paint, trim, kind === 'ojai');
  } else if (kind !== 'van') {
    const cab = extrudeSide(cabinShape(s), s.W - 2 * s.tumble, 0.07);
    const pos = cab.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const k = THREE.MathUtils.clamp((y - s.belt) / (s.roof - s.belt), 0, 1);
      pos.setX(i, pos.getX(i) * (1 - s.taper * k));
    }
    p.raw(paint, smooth(cab));
  } else {
    // Van: short cab greenhouse, upright back wall (the box hides it)
    const cab = extrudeSide(cabinShape(s), s.W - 2 * s.tumble, 0.08);
    p.raw(paint, smooth(cab));
  }
  }

  // ---- glass: windshield, rear window, side windows split at the pillars
  const yb = s.belt + 0.05;
  const yt = s.roof - 0.09;
  const wsZ = (y: number) => lerp(s.ws0, s.ws1, (y - s.belt) / (s.roof - s.belt));
  const rwZ = (y: number) => lerp(s.rw0, s.rw1, (y - s.belt) / (s.roof - s.belt));
  if (!kit) {
    const n = V(0, s.ws0 - s.ws1, s.roof - s.belt).normalize();
    const off = n.clone().multiplyScalar(0.012);
    const y0 = s.belt + 0.03;
    const y1 = s.roof - 0.1;
    const pts = [V(-(cabinHalf(s, y0) - 0.05), y0, wsZ(y0)), V(cabinHalf(s, y0) - 0.05, y0, wsZ(y0)), V(cabinHalf(s, y1) - 0.1, y1, wsZ(y1)), V(-(cabinHalf(s, y1) - 0.1), y1, wsZ(y1))].map((q) => q.add(off));
    p.raw(glass, planar(pts, n));
    if (s.rw1 - s.rw0 > 0.05 || kind === 'suv') {
      const nr = V(0, s.rw1 - s.rw0, -(s.roof - s.belt)).normalize();
      const offr = nr.clone().multiplyScalar(0.012);
      const ry0 = kind === 'suv' ? s.belt + 0.1 : s.belt + 0.04;
      const ptsR = [V(-(cabinHalf(s, ry0) - 0.08), ry0, rwZ(ry0)), V(cabinHalf(s, ry0) - 0.08, ry0, rwZ(ry0)), V(cabinHalf(s, y1) - 0.12, y1, rwZ(y1)), V(-(cabinHalf(s, y1) - 0.12), y1, rwZ(y1))].map((q) => q.add(offr));
      p.raw(privacy, planar(ptsR, nr));
    }
  }
  const frontEdge = (y: number) => wsZ(y) - 0.11;
  const rearEdge = (y: number) => (kind === 'van' ? s.rw0 + 0.12 : rwZ(y) + 0.11);
  const cuts = [-Infinity, ...s.posts, Infinity];
  for (const side of kit ? [] : [-1, 1]) {
    const nx = V(side, 0, 0);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i] + (i === 0 ? 0 : 0.07);
      const b = cuts[i + 1] - (i === cuts.length - 2 ? 0 : 0.07);
      const zb0 = Math.max(a, rearEdge(yb));
      const zt0 = Math.max(a, rearEdge(yt));
      const zb1 = Math.min(b, frontEdge(yb));
      const zt1 = Math.min(b, frontEdge(yt));
      if (zb1 - zb0 < 0.15 || zt1 - zt0 < 0.1) continue;
      const x = (y: number) => side * (cabinHalf(s, y) + 0.006);
      const pts = [V(x(yb), yb, zb0), V(x(yb), yb, zb1), V(x(yt), yt, zt1), V(x(yt), yt, zt0)];
      const n = V(side, (cabinHalf(s, yb) - cabinHalf(s, yt)) / (yt - yb), 0).normalize();
      void nx;
      p.raw(i === cuts.length - 2 ? smoke : privacy, planar(pts, n));
    }
  }

  // ---- wheels: baked into the body (traffic never spins them), or left out for the car Lou drives, which fits turning ones (fitWheels)
  if (!apart && kit) {
    for (const wz of [s.wf, s.wb]) {
      for (const side of [-1, 1] as const) {
        const wp = kitWheelParts(s, side, true); // baked into the body: the light wheel (the car Lou drives turns the full one, fitWheels)
        const wx = side * (hw - 0.15);
        for (const g of wp.trim) p.add(trim, g, wx, s.wr, wz);
        for (const g of wp.bright) p.add(s.wheel ? trim : bright, g, wx, s.wr, wz);
      }
    }
  }
  if (!apart && !kit) {
    const tyre = tyreGeo(s.wr, 0.24, 10);
    const rimR = new THREE.CircleGeometry(s.wr * 0.62, 10).rotateY(Math.PI / 2);
    const rimL = new THREE.CircleGeometry(s.wr * 0.62, 10).rotateY(-Math.PI / 2);
    const hubR = new THREE.CircleGeometry(s.wr * 0.2, 6).rotateY(Math.PI / 2);
    const hubL = new THREE.CircleGeometry(s.wr * 0.2, 6).rotateY(-Math.PI / 2);
    for (const wz of [s.wf, s.wb]) {
      for (const side of [-1, 1]) {
        const wx = side * (hw - 0.14);
        p.add(trim, tyre, wx, s.wr, wz);
        p.add(bright, side > 0 ? rimR : rimL, wx + side * 0.09, s.wr, wz);
        p.add(trim, side > 0 ? hubR : hubL, wx + side * 0.1, s.wr, wz);
      }
    }
  }

  // ---- bumpers, grille, sills, mirrors, handles
  if (kit) {
    kitDetails(p, s, paint, bright, trim, lamps, kind);
    return p;
  }
  const bumperH = 0.2;
  const bump = new RoundedBoxGeometry(s.W - 0.04, bumperH, 0.24, 1, 0.08);
  const sportish = kind === 'sport';
  p.add(kind === 'suv' || kind === 'van' || kind === 'pickup' ? trim : paint, bump, 0, s.clear + 0.1, fz - 0.06);
  p.add(kind === 'suv' || kind === 'van' || kind === 'pickup' ? trim : paint, bump, 0, s.clear + 0.1, rz + 0.06);
  // lower intake / diffuser
  p.add(trim, new THREE.BoxGeometry(s.W * 0.62, 0.08, 0.1), 0, s.clear + 0.05, fz + 0.04);
  p.add(trim, new THREE.BoxGeometry(s.W * 0.7, 0.07, 0.1), 0, s.clear + 0.04, rz - 0.04);
  // grille between the headlights
  const gy = s.nose - (sportish ? 0.2 : 0.24);
  const grilleW = sportish ? s.W * 0.42 : kind === 'suv' || kind === 'van' ? s.W * 0.5 : s.W * 0.4;
  p.add(trim, new THREE.BoxGeometry(grilleW, sportish ? 0.08 : 0.16, 0.06), 0, gy, fz + 0.012);
  if (!sportish) p.add(bright, new THREE.BoxGeometry(grilleW + 0.04, 0.025, 0.07), 0, gy + (kind === 'suv' || kind === 'van' ? 0.09 : 0.08), fz + 0.012);
  // dark sills between the arches
  p.add(trim, new THREE.BoxGeometry(0.05, 0.06, s.wf - s.wb - 2 * (s.wr + 0.08)), -hw + 0.02, s.clear + 0.03, (s.wf + s.wb) / 2);
  p.add(trim, new THREE.BoxGeometry(0.05, 0.06, s.wf - s.wb - 2 * (s.wr + 0.08)), hw - 0.02, s.clear + 0.03, (s.wf + s.wb) / 2);
  // mirrors at the A-pillar base
  const mir = new THREE.BoxGeometry(0.08, 0.11, 0.17);
  for (const side of [-1, 1]) {
    p.add(paint, mir, side * (hw + 0.07), s.belt + 0.08, s.ws0 - 0.12);
    p.add(trim, new THREE.BoxGeometry(0.1, 0.03, 0.05), side * (hw + 0.01), s.belt + 0.05, s.ws0 - 0.12);
  }
  // door shut lines + handles
  const doorLines = kind === 'van' ? [s.rw0 + 0.05, s.ws0 - 0.1] : kind === 'truck' ? [s.ws0 - 0.12, s.rw0 + 0.05] : kind === 'limo' ? [s.ws0 - 0.12, s.posts[3], s.posts[2] - 0.55, s.rw0 + 0.3] : kind === 'sport' ? [s.ws0 - 0.1, s.posts[0] - 0.05] : [s.ws0 - 0.12, s.posts[0] ?? 0, s.rw0 + 0.3];
  for (const side of [-1, 1]) {
    for (const z of doorLines) p.add(trim, new THREE.BoxGeometry(0.012, s.belt - s.clear - 0.2, 0.018), side * (hw + 0.002), (s.belt + s.clear) / 2 + 0.04, z);
  }

  // ---- lamps + plates (one atlas mesh)
  const stretch = kind === 'limo' || kind === 'pickup' || kind === 'truck'; // the Escalade's headlamps are tall and narrow, at the grille's corners
  const hlY = stretch ? s.nose - 0.3 : s.nose - 0.15;
  const hlW = stretch ? 0.1 : sportish ? 0.2 : 0.17;
  const hlH = stretch ? 0.14 : sportish ? 0.045 : 0.06;
  for (const side of [-1, 1]) {
    const hx = side * (stretch ? hw - 0.2 : hw - 0.3);
    p.raw(lamps, aquad(V(hx, hlY, fz + 0.018), ...FRONT(hlW, hlH), R.head));
    p.raw(lamps, aquad(V(side * (hw + 0.004), hlY - 0.02, fz - 0.24), ...SIDE(side, 0.07, 0.035), R.amber));
    const tlY = kind === 'truck' ? s.deck + 0.4 : s.bed !== undefined ? s.bed - 0.3 : s.deck - 0.16;
    const tall = kind === 'limo' || kind === 'pickup' || kind === 'truck'; // tall tail lamps up the corner pillars (the pickup's sit at the tailgate corners)
    const tlX = tall ? hw - 0.1 : hw - 0.27;
    const tlW = tall ? 0.06 : sportish ? 0.24 : 0.2;
    const tlH = kind === 'pickup' ? 0.17 : kind === 'truck' ? 0.14 : tall ? 0.3 : 0.06;
    const tlC = kind === 'pickup' || kind === 'truck' ? tlY : tall ? s.deck - 0.1 : tlY;
    p.raw(lamps, aquad(V(side * tlX, tlC, rz - 0.032), ...BACK(tlW, tlH), R.tail));
    p.raw(lamps, aquad(V(side * (hw + 0.004), tlY, rz + 0.24), ...SIDE(side, 0.07, 0.045), R.tail));
    // lamp housings (dark lens rims), remain when parked cars drop their lamps
    p.add(trim, new THREE.BoxGeometry(hlW * 2 + 0.05, hlH * 2 + 0.04, 0.03), hx, hlY, fz - 0.005);
    p.add(trim, new THREE.BoxGeometry(tlW * 2 + 0.04, tlH * 2 + 0.04, 0.03), side * tlX, tlC, rz - 0.003);
  }
  p.raw(lamps, aquad(V(0, s.clear + 0.34, rz - 0.035), ...BACK(0.15, 0.075), R.plate));
  p.raw(lamps, aquad(V(0, s.clear + 0.1, fz + 0.075), ...FRONT(0.15, 0.075), R.plate));
  if (kind !== 'suv' && kind !== 'van') p.raw(lamps, aquad(V(0, s.roof - 0.06, rwZ(s.roof - 0.06) - 0.02), ...BACK(0.18, 0.018), R.brake));
  return p;
}

/** Where a kit body's side furniture goes (everything below is z along the car; none of it is drawn when left out). */
interface KitSideOpts {
  strip?: { y: number; z0: number; z1: number }; // a chrome strip along the doors
  board?: boolean; // a black running board
  rail?: { z0: number; z1: number }; // roof rails
  handles: number[];
  shuts: number[]; // door shut lines
  mirrorZ: number;
  ridges?: Array<{ y: number; z0: number; z1: number; h: number; d: number }>; // character lines along the flanks
  mirror?: { w: number; h: number; d: number }; // the mirror shell (default 0.13 x 0.19 x 0.3)
  noMirror?: boolean; // the body brings its own (a box truck's tall arm mirrors)
  flare?: { r: number; w: number }; // the arch's trim ring: the tub's arch radius beyond the wheel, and how wide the ring is (default 0.085, 0.075)
}

/** The side furniture every kit body shares: arch flares and the well behind each wheel, mirrors, the strip, running boards, rails, handles, shut lines. */
function kitSides(p: Parts, s: Spec, paint: THREE.Material, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material, o: KitSideOpts): void {
  const hw = s.W / 2;
  for (const side of [-1, 1] as const) {
    // arches: a black flare on the body and a dark well behind the wheel
    for (const wz of [s.wf, s.wb]) {
      const fr = o.flare ?? { r: 0.085, w: 0.075 };
      p.add(trim, archFlare(s.wr + fr.r, fr.w, side), side * (hw + 0.008), s.wr, wz);
      p.add(trim, wellLiner(s.wr + fr.r - 0.015, 0.3), side * (hw - 0.17), s.wr, wz);
    }
    // mirror: a body-colour shell on a black arm, a turn lamp on its edge
    const mr = o.mirror ?? { w: 0.13, h: 0.19, d: 0.3 };
    const mx = hw + 0.03 + mr.w * 0.77;
    if (!o.noMirror) {
      p.add(paint, new RoundedBoxGeometry(mr.w, mr.h, mr.d, 2, Math.min(0.05, mr.w * 0.4)), side * mx, s.belt + 0.1 + mr.h * 0.5, o.mirrorZ);
      p.add(trim, new THREE.BoxGeometry(0.1, 0.035, 0.08), side * (hw + 0.03), s.belt + 0.1, o.mirrorZ + 0.04);
      p.raw(lamps, aquad(V(side * (mx + mr.w / 2 + 0.002), s.belt + 0.1 + mr.h * 0.5, o.mirrorZ), ...SIDE(side, 0.07, 0.02), R.amber));
    }
    for (const r of o.ridges ?? []) p.add(paint, ridge(r.z1 - r.z0, r.h, r.d), side * (hw + 0.004), r.y, (r.z0 + r.z1) / 2, 0, side < 0 ? Math.PI : 0, 0);
    if (o.strip) p.add(bright, new THREE.BoxGeometry(0.015, 0.03, o.strip.z1 - o.strip.z0), side * (hw + 0.016), o.strip.y, (o.strip.z0 + o.strip.z1) / 2);
    if (o.board) p.add(trim, new RoundedBoxGeometry(0.17, 0.05, s.wf - s.wb - 2 * (s.wr + 0.12), 1, 0.02), side * (hw - 0.01), s.clear + 0.02, (s.wf + s.wb) / 2);
    if (o.rail) p.add(bright, new THREE.BoxGeometry(0.03, 0.04, o.rail.z1 - o.rail.z0), side * (cabinHalf(s, s.roof) - 0.1), s.roof + 0.03, (o.rail.z0 + o.rail.z1) / 2);
    for (const z of o.handles) p.add(bright, new RoundedBoxGeometry(0.03, 0.035, 0.15, 1, 0.012), side * (hw + 0.024), s.belt - 0.2, z);
    for (const z of o.shuts) p.add(trim, new THREE.BoxGeometry(0.012, s.belt - s.clear - 0.13, 0.008), side * (hw + 0.012), (s.belt - 0.03 + s.clear + 0.1) / 2, z);
  }
}

/** The Escalade's face: a tall trapezoid grille of chrome bars with the crest, swept headlamps with a vertical LED strip, tall fog pods, a body-colour bumper. */
function limoFace(p: Parts, s: Spec, paint: THREE.Material, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  const fz = s.L / 2;
  const hw = s.W / 2;
  const gy = 0.88;
  const gw = 1.2;
  const gwb = 0.98;
  const gh = 0.52;
  p.add(bright, trapPrism(gw + 0.07, gwb + 0.07, gh + 0.07, 0.07), 0, gy, fz - 0.005);
  p.add(trim, trapPrism(gw, gwb, gh, 0.08), 0, gy, fz);
  for (let i = 0; i < 4; i++) {
    const t = (i + 1) / 5; // from the bottom
    const w = gwb + (gw - gwb) * t - 0.02;
    p.add(bright, new THREE.BoxGeometry(w, 0.034, 0.05), 0, gy - gh / 2 + gh * t, fz + 0.034);
  }
  p.add(bright, new RoundedBoxGeometry(0.16, 0.12, 0.05, 1, 0.025), 0, gy, fz + 0.05);
  // headlamps: a swept unit, tall at the inner edge and low at the outer, the vertical LED strip lit beside the grille and a lens under it
  for (const side of [-1, 1]) {
    const hx = side * 0.71;
    const lamp = trapPrism(0.3, 0.2, 0.4, 0.06, 0);
    p.add(trim, lamp, hx, 0.96, fz - 0.004);
    // the LED stack the real lamp is known by: two tall slim blades, the inner one longer, a chrome bar between them and a lens low under the pair
    p.raw(lamps, aquad(V(side * 0.625, 1.0, fz + 0.03), ...FRONT(0.03, 0.2), R.white));
    p.raw(lamps, aquad(V(side * 0.7, 0.98, fz + 0.03), ...FRONT(0.026, 0.17), R.white));
    p.add(bright, new THREE.BoxGeometry(0.012, 0.36, 0.045), side * 0.662, 0.99, fz + 0.02);
    p.raw(lamps, aquad(V(side * 0.8, 0.84, fz + 0.03), ...FRONT(0.055, 0.04), R.head));
    p.add(bright, new THREE.BoxGeometry(0.3, 0.02, 0.05), hx, 1.17, fz + 0.012);
    // fog lamp: a tall dark pod low in the bumper with a white lens
    p.add(trim, new RoundedBoxGeometry(0.1, 0.2, 0.05, 1, 0.02), side * 0.74, 0.55, fz - 0.002);
    p.raw(lamps, aquad(V(side * 0.74, 0.55, fz + 0.026), ...FRONT(0.03, 0.08), R.white));
    p.raw(lamps, aquad(V(side * (hw + 0.004), 0.9, fz - 0.3), ...SIDE(side, 0.07, 0.035), R.amber));
  }
  // the bumper: a body-colour cover, a black skid below it and the plate between
  p.add(paint, new RoundedBoxGeometry(s.W - 0.1, 0.22, 0.14, 1, 0.07), 0, 0.64, fz - 0.03);
  p.add(trim, new RoundedBoxGeometry(s.W - 0.5, 0.15, 0.12, 1, 0.04), 0, 0.46, fz - 0.045);
  p.add(bright, new THREE.BoxGeometry(0.9, 0.03, 0.06), 0, 0.55, fz + 0.012);
  p.raw(lamps, aquad(V(0, 0.52, fz + 0.03), ...FRONT(0.15, 0.075), R.plate));
  // the chrome bar across the top of the grille, wide enough to run into both lamps
  p.add(bright, new RoundedBoxGeometry(1.46, 0.035, 0.07, 1, 0.012), 0, gy + gh / 2 + 0.06, fz - 0.002);
  // the lower intake: a dark mesh opening in the bumper cover between the fog pods, three fine chrome slats across it
  p.add(trim, new RoundedBoxGeometry(0.86, 0.12, 0.06, 1, 0.02), 0, 0.655, fz + 0.03);
  for (let i = 0; i < 3; i++) p.add(bright, new THREE.BoxGeometry(0.8, 0.008, 0.02), 0, 0.62 + i * 0.035, fz + 0.062);
}

/** The Escalade's tail: tall lamps in the corner pillars, the chrome step, dual exhaust, the plate and the high brake lamp. */
function limoRear(p: Parts, s: Spec, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  const rz = -s.L / 2;
  for (const side of [-1, 1]) {
    p.add(trim, new THREE.BoxGeometry(0.17, 0.7, 0.04), side * 0.79, 1.02, rz + 0.005);
    p.raw(lamps, aquad(V(side * 0.79, 1.02, rz - 0.022), ...BACK(0.06, 0.32), R.tail));
    p.add(bright, new THREE.CylinderGeometry(0.048, 0.048, 0.14, 12), side * 0.5, 0.43, rz - 0.02, Math.PI / 2);
  }
  p.add(trim, new RoundedBoxGeometry(s.W - 0.14, 0.26, 0.13, 1, 0.05), 0, 0.52, rz + 0.02);
  p.add(bright, new RoundedBoxGeometry(1.5, 0.05, 0.2, 1, 0.02), 0, 0.68, rz - 0.01);
  p.raw(lamps, aquad(V(0, 0.95, rz - 0.022), ...BACK(0.15, 0.075), R.plate));
  p.raw(lamps, aquad(V(0, s.roof - 0.06, s.rw1 - 0.03), ...BACK(0.18, 0.018), R.brake));
}

/** A lamp lens tilted by `a` radians about the car's length axis (a raked headlamp, a boomerang tail lamp); the outer end rises for a > 0 on the right side. */
function tiltFront(w: number, h: number, a: number): [THREE.Vector3, THREE.Vector3] {
  return [V(w * Math.cos(a), w * Math.sin(a), 0), V(-h * Math.sin(a), h * Math.cos(a), 0)];
}
function tiltBack(w: number, h: number, a: number): [THREE.Vector3, THREE.Vector3] {
  return [V(-w * Math.cos(a), -w * Math.sin(a), 0), V(-h * Math.sin(a), h * Math.cos(a), 0)];
}

/** The Camry's face: slim raked headlamps swept up into the fenders, a thin dark band between them, a wide lower intake with body-colour slats, corner vents. */
function sedanFace(p: Parts, s: Spec, paint: THREE.Material, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  const fz = s.L / 2;
  for (const side of [-1, 1]) {
    const a = side * 0.2;
    p.add(trim, new THREE.BoxGeometry(0.4, 0.07, 0.06), side * 0.44, 0.7, fz - 0.015, 0, 0, a);
    p.raw(lamps, aquad(V(side * 0.44, 0.704, fz + 0.019), ...tiltFront(0.19, 0.027, a), R.head));
    p.raw(lamps, aquad(V(side * 0.42, 0.672, fz + 0.019), ...tiltFront(0.14, 0.006, a), R.white));
    p.add(trim, trapPrism(0.16, 0.1, 0.12, 0.05), side * 0.62, 0.43, fz - 0.012);
    p.raw(lamps, aquad(V(side * (s.W / 2 + 0.004), 0.7, fz - 0.28), ...SIDE(side, 0.05, 0.02), R.amber));
  }
  p.add(trim, new THREE.BoxGeometry(0.62, 0.045, 0.05), 0, 0.665, fz - 0.005);
  p.add(bright, new RoundedBoxGeometry(0.09, 0.06, 0.04, 1, 0.02), 0, 0.665, fz + 0.022);
  p.add(trim, trapPrism(1.0, 0.8, 0.2, 0.07), 0, 0.46, fz - 0.005);
  for (let i = 0; i < 3; i++) p.add(paint, new THREE.BoxGeometry(0.86 - i * 0.03, 0.016, 0.03), 0, 0.4 + i * 0.065, fz + 0.03);
  p.add(trim, new RoundedBoxGeometry(s.W - 0.6, 0.05, 0.08, 1, 0.02), 0, 0.31, fz - 0.045);
  p.raw(lamps, aquad(V(0, 0.355, fz + 0.03), ...FRONT(0.15, 0.075), R.plate));
}

/** The Camry's tail: boomerang lamps on both corners, a lip spoiler on the trunk with the brake lamp, the plate, a black diffuser with twin tips. */
function sedanRear(p: Parts, s: Spec, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  const rz = -s.L / 2;
  for (const side of [-1, 1]) {
    const a = side * 0.14;
    p.add(trim, new THREE.BoxGeometry(0.4, 0.1, 0.05), side * 0.5, 0.9, rz + 0.012, 0, 0, a);
    p.raw(lamps, aquad(V(side * 0.5, 0.9, rz - 0.016), ...tiltBack(0.18, 0.036, a), R.tail));
    p.add(bright, new THREE.CylinderGeometry(0.04, 0.04, 0.12, 12), side * 0.55, 0.36, rz - 0.02, Math.PI / 2);
  }
  p.add(trim, new RoundedBoxGeometry(s.W - 0.4, 0.14, 0.1, 1, 0.04), 0, 0.46, rz + 0.01);
  p.raw(lamps, aquad(V(0, 0.8, rz - 0.016), ...BACK(0.15, 0.075), R.plate));
  p.add(trim, new RoundedBoxGeometry(s.W - 0.7, 0.03, 0.12, 1, 0.012), 0, s.deck + 0.02, rz + 0.17);
  p.raw(lamps, aquad(V(0, s.deck + 0.02, rz + 0.105), ...BACK(0.28, 0.012), R.brake));
}

/** The Prius v's tail: tall corner lamps swept up the hatch, the plate, a black bumper with a diffuser, a roof spoiler with the high brake lamp. */
/**
 * The cab's face and tail (a Prius v): long headlamps swept up the corners, a slot grille under the badge, a wide lower intake, tall lamps up
 * the hatch corners. Everything lies on the kit's skin (`paint`), so nothing stands off the car.
 */
function cabEnds(p: Parts, s: Spec, paint: THREE.BufferGeometry[], bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  const at = skinZ(paint, s.L);
  const cell = (r: Rect): [number, number] => [(r[0] + r[2]) / 2 / ATLAS, 1 - (r[1] + r[3]) / 2 / ATLAS];
  type Cols = Array<[number, number, number]>;
  const both = (cols: Cols, k: number): Cols => cols.map(([x, y0, y1]) => [x * k, y0, y1]);
  for (const k of [-1, 1]) {
    p.raw(trim, patch(at, 1, both([[0.25, 0.62, 0.7], [0.42, 0.615, 0.745], [0.58, 0.63, 0.775], [0.7, 0.66, 0.79], [0.77, 0.7, 0.79]], k), 0.008));
    p.raw(lamps, patch(at, 1, both([[0.29, 0.645, 0.685], [0.42, 0.645, 0.72], [0.56, 0.66, 0.75], [0.68, 0.69, 0.765], [0.74, 0.725, 0.765]], k), 0.016, cell(R.head)));
    p.raw(lamps, patch(at, 1, both([[0.66, 0.55, 0.585], [0.74, 0.565, 0.6]], k), 0.012, cell(R.amber)));
    p.raw(trim, patch(at, 1, both([[0.6, 0.34, 0.45], [0.67, 0.36, 0.52], [0.73, 0.4, 0.53]], k), 0.01)); // the corner intakes
    p.raw(trim, patch(at, -1, both([[0.6, 0.7, 1.0], [0.7, 0.68, 1.03], [0.8, 0.74, 1.0]], k), 0.01));
    p.raw(lamps, patch(at, -1, both([[0.63, 0.73, 0.98], [0.7, 0.72, 1.0], [0.77, 0.77, 0.97]], k), 0.018, cell(R.tail)));
  }
  p.raw(trim, patch(at, 1, [[-0.25, 0.625, 0.66], [0, 0.625, 0.665], [0.25, 0.625, 0.66]], 0.008));
  p.raw(trim, patch(at, 1, [[-0.56, 0.31, 0.34], [-0.4, 0.3, 0.535], [-0.2, 0.3, 0.55], [0, 0.3, 0.55], [0.2, 0.3, 0.55], [0.4, 0.3, 0.535], [0.56, 0.31, 0.34]], 0.008));
  for (const y of [0.36, 0.495]) p.raw(bright, patch(at, 1, [[-0.38, y, y + 0.012], [0, y, y + 0.012], [0.38, y, y + 0.012]], 0.016));
  p.add(bright, new THREE.CylinderGeometry(0.05, 0.05, 0.012, 14), 0, 0.705, at(0, 0.705, 1) + 0.006, Math.PI / 2);
  p.raw(lamps, aquad(V(0, 0.43, at(0, 0.43, 1) + 0.03), ...FRONT(0.15, 0.06), R.plate));
  p.raw(trim, patch(at, -1, [[-0.84, 0.36, 0.52], [-0.5, 0.33, 0.56], [0, 0.33, 0.56], [0.5, 0.33, 0.56], [0.84, 0.36, 0.52]], 0.012));
  p.raw(lamps, aquad(V(0, 0.84, at(0, 0.84, -1) - 0.016), ...BACK(0.15, 0.075), R.plate));
  p.add(trim, new RoundedBoxGeometry(s.W - 0.6, 0.04, 0.16, 1, 0.015), 0, s.roof - 0.03, s.rw1 - 0.03);
  p.raw(lamps, aquad(V(0, s.roof - 0.07, s.rw1 - 0.112), ...BACK(0.2, 0.014), R.brake));
}

/** The I-PACE's face: slim swept headlamps with a hooked light signature, a wide black mesh grille low in the nose, corner intakes, a splitter. */
function ipaceFace(p: Parts, s: Spec, paint: THREE.Material, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  void paint;
  const fz = s.L / 2;
  const hw = s.W / 2;
  for (const side of [-1, 1]) {
    const a = side * 0.12;
    p.add(trim, new THREE.BoxGeometry(0.46, 0.065, 0.06), side * 0.6, 0.77, fz - 0.02, 0, 0, a);
    p.raw(lamps, aquad(V(side * 0.6, 0.772, fz + 0.012), ...tiltFront(0.2, 0.022, a), R.head));
    p.raw(lamps, aquad(V(side * 0.58, 0.74, fz + 0.012), ...tiltFront(0.17, 0.006, a), R.white));
    p.add(trim, trapPrism(0.2, 0.14, 0.14, 0.05), side * 0.8, 0.44, fz - 0.02);
    p.raw(lamps, aquad(V(side * (hw + 0.004), 0.76, fz - 0.3), ...SIDE(side, 0.05, 0.02), R.amber));
  }
  p.add(trim, trapPrism(0.98, 0.86, 0.26, 0.07), 0, 0.6, fz - 0.012);
  for (let i = 0; i < 2; i++) p.add(bright, new THREE.BoxGeometry(0.88 - i * 0.02, 0.01, 0.03), 0, 0.57 + i * 0.07, fz + 0.026);
  p.add(bright, new RoundedBoxGeometry(0.08, 0.055, 0.04, 1, 0.02), 0, 0.7, fz + 0.03);
  p.add(trim, new RoundedBoxGeometry(s.W - 0.5, 0.07, 0.1, 1, 0.025), 0, 0.34, fz - 0.045);
  p.raw(lamps, aquad(V(0, 0.4, fz + 0.026), ...FRONT(0.15, 0.075), R.plate));
}

/** The I-PACE's tail: slim lamps wrapped round the corners of the hatch, the roof lip with the high brake lamp, the plate, a black diffuser. */
function ipaceRear(p: Parts, s: Spec, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  void bright;
  const rz = -s.L / 2;
  for (const side of [-1, 1]) {
    const a = side * 0.05;
    p.add(trim, new THREE.BoxGeometry(0.52, 0.085, 0.05), side * 0.6, s.deck - 0.1, rz + 0.012, 0, 0, a);
    p.raw(lamps, aquad(V(side * 0.6, s.deck - 0.1, rz - 0.016), ...tiltBack(0.24, 0.026, a), R.tail));
  }
  p.add(trim, new RoundedBoxGeometry(s.W - 0.4, 0.16, 0.1, 1, 0.04), 0, 0.48, rz + 0.01);
  p.raw(lamps, aquad(V(0, 0.84, rz - 0.016), ...BACK(0.15, 0.075), R.plate));
  p.add(trim, new RoundedBoxGeometry(s.W - 0.7, 0.03, 0.12, 1, 0.012), 0, s.deck + 0.02, rz + 0.17);
  p.raw(lamps, aquad(V(0, s.deck + 0.02, rz + 0.105), ...BACK(0.28, 0.012), R.brake));
}

/** The Ojai's face: a blunt rounded-square nose, wide-set lamp units with a white LED block, a dark centre panel, a black lower fascia with a vertical sensor capsule, a sensor pod on each lower corner. */
function ojaiFace(p: Parts, s: Spec, paint: THREE.Material, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  void paint;
  const fz = s.L / 2;
  const hw = s.W / 2;
  p.add(trim, new RoundedBoxGeometry(0.9, 0.12, 0.05, 1, 0.03), 0, s.nose - 0.1, fz - 0.016);
  for (const side of [-1, 1]) {
    p.add(trim, new RoundedBoxGeometry(0.44, 0.15, 0.07, 1, 0.045), side * 0.68, 0.8, fz - 0.025);
    p.raw(lamps, aquad(V(side * 0.68, 0.805, fz + 0.012), ...FRONT(0.17, 0.045), R.head));
    p.raw(lamps, aquad(V(side * 0.68, 0.75, fz + 0.012), ...FRONT(0.12, 0.007), R.white));
    // the sensor pod on the lower corner: a black block with a round lens
    p.add(trim, new RoundedBoxGeometry(0.2, 0.22, 0.2, 1, 0.07), side * (hw - 0.11), 0.74, fz - 0.1);
    p.add(bright, new THREE.CylinderGeometry(0.05, 0.05, 0.02, 14), side * (hw - 0.17), 0.74, fz - 0.005, Math.PI / 2);
    p.raw(lamps, aquad(V(side * (hw + 0.004), 0.76, fz - 0.28), ...SIDE(side, 0.05, 0.02), R.amber));
  }
  p.add(trim, new RoundedBoxGeometry(s.W - 0.22, 0.3, 0.11, 1, 0.07), 0, 0.46, fz - 0.05);
  p.add(trim, new RoundedBoxGeometry(0.08, 0.3, 0.08, 1, 0.035), 0, 0.68, fz - 0.005);
  p.raw(lamps, aquad(V(0, 0.44, fz + 0.01), ...FRONT(0.15, 0.075), R.plate));
}

/** The Ojai's tail: a wide thin lamp bar with a tall lamp at each corner, the plate on a black lower fascia, a camera pod on each lower corner. */
function ojaiRear(p: Parts, s: Spec, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  void bright;
  const rz = -s.L / 2;
  const hw = s.W / 2;
  p.add(trim, new RoundedBoxGeometry(s.W - 0.5, 0.06, 0.05, 1, 0.02), 0, s.deck - 0.14, rz + 0.01);
  p.raw(lamps, aquad(V(0, s.deck - 0.14, rz - 0.016), ...BACK(s.W / 2 - 0.3, 0.014), R.tail));
  for (const side of [-1, 1]) {
    p.add(trim, new RoundedBoxGeometry(0.12, 0.44, 0.05, 1, 0.03), side * (hw - 0.14), s.deck - 0.36, rz + 0.012);
    p.raw(lamps, aquad(V(side * (hw - 0.14), s.deck - 0.36, rz - 0.017), ...BACK(0.03, 0.2), R.tail));
    p.add(trim, new RoundedBoxGeometry(0.18, 0.2, 0.16, 1, 0.06), side * (hw - 0.1), 0.62, rz + 0.08);
  }
  p.add(trim, new RoundedBoxGeometry(s.W - 0.22, 0.28, 0.11, 1, 0.07), 0, 0.46, rz + 0.05);
  p.raw(lamps, aquad(V(0, 0.5, rz - 0.012), ...BACK(0.15, 0.075), R.plate));
}

/** The Tahoe's face: slim LED headlamps on the hood edge, a wide chrome-barred grille below, a black lower intake, fog pods, the plate. */
function suvFace(p: Parts, s: Spec, paint: THREE.Material, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  void paint;
  const fz = s.L / 2;
  const hw = s.W / 2;
  for (const side of [-1, 1]) {
    p.add(trim, trapPrism(0.4, 0.3, 0.12, 0.06), side * 0.55, 0.98, fz - 0.004);
    p.raw(lamps, aquad(V(side * 0.52, 0.99, fz + 0.03), ...FRONT(0.14, 0.022), R.white));
    p.raw(lamps, aquad(V(side * 0.66, 0.955, fz + 0.03), ...FRONT(0.05, 0.03), R.head));
    p.add(bright, new THREE.BoxGeometry(0.4, 0.016, 0.05), side * 0.55, 1.045, fz + 0.012);
    p.add(trim, new RoundedBoxGeometry(0.11, 0.12, 0.05, 1, 0.02), side * 0.68, 0.55, fz - 0.002);
    p.raw(lamps, aquad(V(side * 0.68, 0.55, fz + 0.026), ...FRONT(0.035, 0.04), R.white));
    p.raw(lamps, aquad(V(side * (hw + 0.004), 0.92, fz - 0.3), ...SIDE(side, 0.07, 0.03), R.amber));
  }
  // grille: a wide trapezoid, chrome frame and three bars
  const gy = 0.77;
  p.add(bright, trapPrism(1.2, 1.0, 0.3, 0.07), 0, gy, fz - 0.006);
  p.add(trim, trapPrism(1.14, 0.94, 0.24, 0.08), 0, gy, fz);
  for (let i = 0; i < 3; i++) {
    const t = (i + 1) / 4;
    p.add(bright, new THREE.BoxGeometry(0.94 + 0.2 * t, 0.026, 0.05), 0, gy - 0.12 + 0.24 * t, fz + 0.032);
  }
  p.add(bright, new RoundedBoxGeometry(0.14, 0.1, 0.05, 1, 0.022), 0, gy, fz + 0.05);
  // the lower intake, a black skid and the plate
  p.add(trim, new RoundedBoxGeometry(1.3, 0.14, 0.1, 1, 0.04), 0, 0.57, fz - 0.03);
  p.add(trim, new RoundedBoxGeometry(s.W - 0.5, 0.12, 0.1, 1, 0.04), 0, 0.45, fz - 0.045);
  p.add(bright, new THREE.BoxGeometry(0.9, 0.025, 0.05), 0, 0.5, fz + 0.002);
  p.raw(lamps, aquad(V(0, 0.55, fz + 0.025), ...FRONT(0.15, 0.075), R.plate));
}

/** The F-150's face: a tall black grille in a chrome frame with bars, slim lamps with a bright DRL, a black bumper with a skid and fog lamps. */
function pickupFace(p: Parts, s: Spec, paint: THREE.Material, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  void paint;
  const fz = s.L / 2;
  const gy = s.nose - 0.4;
  for (const side of [-1, 1]) {
    p.add(trim, trapPrism(0.46, 0.4, 0.15, 0.06), side * 0.78, s.nose - 0.18, fz - 0.004);
    p.raw(lamps, aquad(V(side * 0.76, s.nose - 0.15, fz + 0.03), ...FRONT(0.19, 0.022), R.white));
    p.raw(lamps, aquad(V(side * 0.86, s.nose - 0.205, fz + 0.03), ...FRONT(0.07, 0.025), R.head));
    p.add(trim, new RoundedBoxGeometry(0.12, 0.12, 0.05, 1, 0.02), side * 0.72, 0.5, fz - 0.002);
    p.raw(lamps, aquad(V(side * 0.72, 0.5, fz + 0.026), ...FRONT(0.035, 0.04), R.white));
    p.raw(lamps, aquad(V(side * (s.W / 2 + 0.004), s.nose - 0.25, fz - 0.3), ...SIDE(side, 0.07, 0.03), R.amber));
  }
  p.add(bright, trapPrism(1.08, 1.04, 0.5, 0.07), 0, gy, fz - 0.006);
  p.add(trim, trapPrism(1.0, 0.96, 0.42, 0.08), 0, gy, fz);
  for (let i = 0; i < 4; i++) p.add(bright, new THREE.BoxGeometry(1.0, 0.03, 0.05), 0, gy - 0.15 + i * 0.1, fz + 0.032);
  p.add(bright, new RoundedBoxGeometry(0.16, 0.1, 0.05, 1, 0.022), 0, gy, fz + 0.05);
  p.add(trim, new RoundedBoxGeometry(s.W - 0.3, 0.26, 0.12, 1, 0.05), 0, 0.5, fz - 0.04);
  p.add(bright, new THREE.BoxGeometry(1.1, 0.025, 0.05), 0, 0.66, fz + 0.002);
  p.raw(lamps, aquad(V(0, 0.5, fz + 0.03), ...FRONT(0.15, 0.075), R.plate));
}

/** The sports coupé's face: slim swept lamps with a bright DRL, a wide black intake with a bar, side vents, a splitter. */
function sportFace(p: Parts, s: Spec, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  const fz = s.L / 2;
  const hw = s.W / 2;
  for (const side of [-1, 1]) {
    const a = side * 0.2;
    p.add(trim, new THREE.BoxGeometry(0.5, 0.06, 0.06), side * 0.62, 0.5, fz - 0.03, 0, 0, a);
    p.raw(lamps, aquad(V(side * 0.62, 0.502, fz + 0.002), ...tiltFront(0.22, 0.02, a), R.head));
    p.raw(lamps, aquad(V(side * 0.6, 0.47, fz + 0.002), ...tiltFront(0.18, 0.005, a), R.white));
    p.add(trim, trapPrism(0.22, 0.16, 0.12, 0.05), side * 0.78, 0.33, fz - 0.03);
    p.raw(lamps, aquad(V(side * (hw + 0.004), 0.5, fz - 0.3), ...SIDE(side, 0.05, 0.02), R.amber));
  }
  p.add(trim, trapPrism(0.86, 0.74, 0.14, 0.07), 0, 0.36, fz - 0.016);
  p.add(bright, new THREE.BoxGeometry(0.74, 0.01, 0.03), 0, 0.37, fz + 0.026);
  p.add(trim, new RoundedBoxGeometry(s.W - 0.34, 0.045, 0.2, 1, 0.02), 0, 0.27, fz - 0.07);
  p.raw(lamps, aquad(V(0, 0.4, fz + 0.026), ...FRONT(0.15, 0.06), R.plate));
}

/** The coupé's tail: one thin lamp bar across the deck, a black diffuser with the plate, the exhaust tips are in the extras. */
function sportRear(p: Parts, s: Spec, trim: THREE.Material, lamps: THREE.Material): void {
  const rz = -s.L / 2;
  p.add(trim, new RoundedBoxGeometry(s.W - 0.34, 0.09, 0.06, 1, 0.025), 0, s.deck - 0.1, rz + 0.01);
  p.raw(lamps, aquad(V(0, s.deck - 0.1, rz - 0.024), ...BACK((s.W - 0.4) / 2, 0.03), R.tail));
  p.add(trim, new RoundedBoxGeometry(s.W - 0.45, 0.16, 0.12, 1, 0.04), 0, 0.42, rz + 0.01);
  p.raw(lamps, aquad(V(0, 0.6, rz - 0.01), ...BACK(0.15, 0.075), R.plate));
}

/** The box truck's flat cab-over face: square lamps at the corners, the barred grille between them, a black bumper with the plate. */
function truckFace(p: Parts, s: Spec, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  const fz = s.L / 2;
  const hw = s.W / 2;
  for (const side of [-1, 1]) {
    p.add(trim, new RoundedBoxGeometry(0.34, 0.2, 0.06, 1, 0.03), side * (hw - 0.3), s.nose - 0.28, fz - 0.004);
    p.raw(lamps, aquad(V(side * (hw - 0.3), s.nose - 0.28, fz + 0.03), ...FRONT(0.14, 0.07), R.head));
    p.raw(lamps, aquad(V(side * (hw - 0.07), s.nose - 0.28, fz + 0.03), ...FRONT(0.035, 0.07), R.amber));
    p.raw(lamps, aquad(V(side * (hw + 0.004), s.nose - 0.28, fz - 0.2), ...SIDE(side, 0.07, 0.04), R.amber));
  }
  bigGrille(p, s, trim, bright);
  p.add(trim, new RoundedBoxGeometry(s.W - 0.2, 0.22, 0.16, 1, 0.05), 0, 0.58, fz - 0.03);
  p.raw(lamps, aquad(V(0, 0.58, fz + 0.056), ...FRONT(0.15, 0.075), R.plate));
}

/** The pickup's tail: tall lamps at the bedside corners, a step bumper with the plate, a tow hitch. */
function pickupRear(p: Parts, s: Spec, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  const rz = -s.L / 2;
  const hw = s.W / 2;
  for (const side of [-1, 1]) {
    p.add(trim, new THREE.BoxGeometry(0.14, 0.36, 0.04), side * (hw - 0.1), s.deck + 0.22, rz + 0.004);
    p.raw(lamps, aquad(V(side * (hw - 0.1), s.deck + 0.22, rz - 0.022), ...BACK(0.04, 0.16), R.tail));
  }
  p.add(trim, new RoundedBoxGeometry(s.W - 0.14, 0.24, 0.16, 1, 0.05), 0, 0.64, rz + 0.01);
  p.add(bright, new THREE.BoxGeometry(s.W - 0.5, 0.03, 0.06), 0, 0.78, rz - 0.04);
  p.raw(lamps, aquad(V(0, 0.64, rz - 0.074), ...BACK(0.15, 0.075), R.plate));
}

/** The Tahoe's tail: tall corner lamps, the plate on the liftgate, a black bumper with dual exhaust tips, a roof spoiler lip with the high brake lamp. */
function suvRear(p: Parts, s: Spec, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material): void {
  const rz = -s.L / 2;
  for (const side of [-1, 1]) {
    p.add(trim, new THREE.BoxGeometry(0.16, 0.66, 0.04), side * 0.76, 1.0, rz + 0.004);
    p.raw(lamps, aquad(V(side * 0.76, 1.0, rz - 0.022), ...BACK(0.05, 0.3), R.tail));
  }
  for (const x of [0.5, 0.64]) p.add(bright, new THREE.CylinderGeometry(0.045, 0.045, 0.14, 12), x, 0.42, rz - 0.02, Math.PI / 2);
  p.add(trim, new RoundedBoxGeometry(s.W - 0.14, 0.28, 0.13, 1, 0.05), 0, 0.55, rz + 0.02);
  p.add(bright, new THREE.BoxGeometry(1.0, 0.03, 0.06), 0, 0.72, rz - 0.03);
  p.raw(lamps, aquad(V(0, 0.9, rz - 0.022), ...BACK(0.15, 0.075), R.plate));
  p.add(trim, new RoundedBoxGeometry(s.W - 0.6, 0.04, 0.16, 1, 0.015), 0, s.roof - 0.025, s.rw1 - 0.04);
  p.raw(lamps, aquad(V(0, s.roof - 0.065, s.rw1 - 0.125), ...BACK(0.16, 0.014), R.brake));
}

/**
 * What goes on a kit body besides the skin. Lamp lenses stay flat atlas quads on the flat end faces (the night lamp glow reads them).
 */
function kitDetails(p: Parts, s: Spec, paint: THREE.Material, bright: THREE.Material, trim: THREE.Material, lamps: THREE.Material, kind: BodyKind): void {
  if (kind === 'sedan' || kind === 'cop') {
    sedanFace(p, s, paint, bright, trim, lamps);
    sedanRear(p, s, bright, trim, lamps);
    kitSides(p, s, paint, bright, trim, lamps, { handles: [s.posts[0] + 0.15, s.rw0 + 0.3], shuts: [s.ws0 - 0.06, s.posts[0], s.rw0 + 0.18], mirrorZ: s.ws0 - 0.1, mirror: { w: 0.1, h: 0.12, d: 0.22 }, flare: { r: 0.05, w: 0.03 }, ridges: [{ y: 0.8, z0: s.wb - 0.55, z1: s.wf + 0.2, h: 0.07, d: 0.03 }, { y: 0.55, z0: s.wb + 0.5, z1: s.wf - 0.5, h: 0.06, d: 0.02 }] });
    return;
  }
  if (kind === 'taxi') {
    kitSides(p, s, paint, bright, trim, lamps, { handles: [s.posts[0] + 0.15, s.posts[1] + 0.2], shuts: [s.ws0 - 0.06, s.posts[0], s.posts[1] + 0.05], mirrorZ: s.ws0 - 0.1, mirror: { w: 0.1, h: 0.12, d: 0.22 }, flare: { r: 0.05, w: 0.03 }, ridges: [{ y: 0.78, z0: s.wb - 0.5, z1: s.wf + 0.2, h: 0.06, d: 0.03 }] });
    return;
  }
  if (kind === 'truck') {
    truckFace(p, s, bright, trim, lamps);
    kitSides(p, s, paint, bright, trim, lamps, { handles: [s.ws0 - 0.55], shuts: [s.ws0 - 0.1, s.rw0 + 0.1], mirrorZ: s.ws0, noMirror: true, flare: { r: 0.07, w: 0.06 } });
    return;
  }
  if (kind === 'sport') {
    sportFace(p, s, bright, trim, lamps);
    sportRear(p, s, trim, lamps);
    kitSides(p, s, paint, bright, trim, lamps, { handles: [-0.5], shuts: [s.ws0 - 0.08, -0.9], mirrorZ: s.ws0 - 0.05, mirror: { w: 0.11, h: 0.1, d: 0.2 }, flare: { r: 0.04, w: 0.03 } });
    return;
  }
  if (kind === 'pickup') {
    pickupFace(p, s, paint, bright, trim, lamps);
    pickupRear(p, s, bright, trim, lamps);
    kitSides(p, s, paint, bright, trim, lamps, { handles: [s.posts[0] + 0.15, -0.75], shuts: [s.ws0 - 0.1, s.posts[0], -0.95], mirrorZ: s.ws0 - 0.08, mirror: { w: 0.12, h: 0.22, d: 0.26 }, flare: { r: 0.06, w: 0.06 } });
    return;
  }
  if (kind === 'ipace') {
    ipaceFace(p, s, paint, bright, trim, lamps);
    ipaceRear(p, s, bright, trim, lamps);
    kitSides(p, s, paint, bright, trim, lamps, { handles: [s.posts[0] + 0.15, s.rw0 + 0.55], shuts: [s.ws0 - 0.08, s.posts[0], s.rw0 + 0.35], mirrorZ: s.ws0 - 0.1, mirror: { w: 0.1, h: 0.12, d: 0.22 }, flare: { r: 0.04, w: 0.03 }, ridges: [{ y: 0.78, z0: s.wb - 0.5, z1: s.wf + 0.3, h: 0.07, d: 0.03 }] });
    return;
  }
  if (kind === 'ojai') {
    ojaiFace(p, s, paint, bright, trim, lamps);
    ojaiRear(p, s, bright, trim, lamps);
    kitSides(p, s, paint, bright, trim, lamps, { handles: [0.55, -0.75], shuts: [s.ws0 - 0.08, s.posts[0], -0.95], mirrorZ: s.ws0 - 0.12, mirror: { w: 0.1, h: 0.14, d: 0.2 }, flare: { r: 0.05, w: 0.04 } });
    return;
  }
  if (kind === 'suv') {
    suvFace(p, s, paint, bright, trim, lamps);
    suvRear(p, s, bright, trim, lamps);
    kitSides(p, s, paint, bright, trim, lamps, { rail: { z0: s.ws1 + 0.1, z1: s.rw1 + 0.1 }, handles: [s.posts[0] + 0.12, s.posts[1] + 0.2], shuts: [s.ws0 - 0.1, s.posts[0], s.posts[1] - 0.05], mirrorZ: s.ws0 - 0.1 });
    return;
  }
  limoFace(p, s, paint, bright, trim, lamps);
  limoRear(p, s, bright, trim, lamps);
  kitSides(p, s, paint, bright, trim, lamps, { strip: { y: 1.05, z0: -3.0, z1: 2.3 }, board: true, rail: { z0: -3.4, z1: 1.3 }, handles: [1.05, -0.55], shuts: [s.ws0 - 0.12, s.posts[3], s.posts[2] - 0.55, s.rw0 + 0.3], mirrorZ: s.ws0 - 0.18 });
}

// ---------------------------------------------------------------- rideshare cars (Waymo, Uber, Lyft)
let clearGlassMat: THREE.MeshStandardMaterial | null = null;
let smokedGlassMat: THREE.MeshStandardMaterial | null = null;
let privacyGlassMat: THREE.MeshStandardMaterial | null = null;
/** Lightly smoked glass (the front doors of a stretch limo): you still see the driver. */
function smokedGlass(): THREE.MeshStandardMaterial {
  return (smokedGlassMat ??= new THREE.MeshStandardMaterial({ color: 0x2b3a4a, roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.68, depthWrite: false }));
}
/** Dark privacy glass over a limo's passenger area. */
function privacyGlass(): THREE.MeshStandardMaterial {
  return (privacyGlassMat ??= new THREE.MeshStandardMaterial({ color: 0x090c11, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.95, depthWrite: false }));
}
/** See-through tinted glass for the open-cabin rideshare cars (one shared transparent material). */
function clearGlass(): THREE.MeshStandardMaterial {
  return (clearGlassMat ??= new THREE.MeshStandardMaterial({ color: 0x4a6078, roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.5, depthWrite: false }));
}

/** A box w (x) × d (y) stretched from a to b (its long axis), e.g. a window pillar. */
function strut(p: Parts, m: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, w: number, d: number): void {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const g = norm(new THREE.BoxGeometry(w, d, len));
  tmpQ.setFromUnitVectors(V(0, 0, 1), dir.normalize());
  tmpM.compose(a.clone().add(b).multiplyScalar(0.5), tmpQ, V(1, 1, 1));
  g.applyMatrix4(tmpM);
  p.raw(m, g);
}

const wsAt = (s: Spec, y: number) => lerp(s.ws0, s.ws1, (y - s.belt) / (s.roof - s.belt));
const rwAt = (s: Spec, y: number) => lerp(s.rw0, s.rw1, (y - s.belt) / (s.roof - s.belt));

/** Hollow greenhouse: roof panel, body-colour A/C pillars, black B pillars, a dark cabin floor. */
function openCabin(p: Parts, s: Spec, paint: THREE.Material, trim: THREE.Material, blackPillars = false): void {
  const zf = wsAt(s, s.roof);
  const zr = rwAt(s, s.roof);
  // the roof runs forward to the top edge of the screen (the glass stops 0.1 under the roof line, which on a raked screen is well ahead of the roof's own edge: the old panel left a hand's width of open sky there)
  const zHeader = Math.max(zf + 0.04, wsAt(s, s.roof - 0.1) + 0.02);
  p.add(paint, new RoundedBoxGeometry(cabinHalf(s, s.roof) * 2 + 0.03, 0.11, zHeader - (zr - 0.04), 2, 0.04), 0, s.roof - 0.05, (zHeader + zr - 0.04) / 2);
  const yTop = s.roof - 0.07;
  const blk = std(0x101114, 0.4, 0.1);
  for (const side of [-1, 1]) {
    // window surrounds: black header rail under the roof edge and a bright belt strip along the sill
    strut(p, blk, V(side * (cabinHalf(s, yTop) + 0.004), yTop - 0.02, wsAt(s, yTop) - 0.1), V(side * (cabinHalf(s, yTop) + 0.004), yTop - 0.02, rwAt(s, yTop) + 0.1), 0.03, 0.05);
    strut(p, BRIGHT(), V(side * (cabinHalf(s, s.belt) + 0.012), s.belt + 0.02, wsAt(s, s.belt) - 0.08), V(side * (cabinHalf(s, s.belt) + 0.012), s.belt + 0.02, rwAt(s, s.belt) + 0.08), 0.02, 0.025);
    strut(p, blackPillars ? blk : paint, V(side * (cabinHalf(s, s.belt) - 0.02), s.belt, wsAt(s, s.belt) - 0.03), V(side * (cabinHalf(s, yTop) - 0.02), yTop, wsAt(s, yTop) - 0.03), 0.07, 0.11);
    for (const z of s.posts) strut(p, trim, V(side * (cabinHalf(s, s.belt) - 0.01), s.belt, z), V(side * (cabinHalf(s, yTop) - 0.01), yTop, z), 0.06, 0.1);
    strut(p, paint, V(side * (cabinHalf(s, s.belt) - 0.02), s.belt, rwAt(s, s.belt) + 0.05), V(side * (cabinHalf(s, yTop) - 0.02), yTop, rwAt(s, yTop) + 0.05), 0.07, 0.18);
  }
  const zb = wsAt(s, s.belt);
  const zbr = rwAt(s, s.belt);
  p.add(std(0x1d1e22, 0.92), new THREE.BoxGeometry(2 * (cabinHalf(s, s.belt) - 0.04), 0.02, zb - zbr - 0.1), 0, s.belt + 0.006, (zb + zbr) / 2);
}

/** The height of the glass line at car z: the roof between the screen and the rear glass, the slope of either one outside that (the belt where the glass ends). */
function roofAtZ(s: Spec, z: number): number {
  if (z >= s.ws0 || z <= s.rw0) return s.belt;
  if (z > s.ws1) return lerp(s.belt, s.roof, (s.ws0 - z) / (s.ws0 - s.ws1));
  if (z < s.rw1) return lerp(s.belt, s.roof, (z - s.rw0) / (s.rw1 - s.rw0));
  return s.roof;
}

/**
 * Lou at the wheel (his Drive clip measured in car space, from the seat point he is placed at): the TOP of his skinned mesh (ear tips and
 * head) is 1.03 above it (the ear BONES are 0.89 up, which is what the first version of this measured: the mesh goes 0.14 past them, so
 * the ears and head top stood out of every roof), the head centre 0.70 up and 0.21 ahead, the front paws 0.46 up and 0.33 ahead. He sits as
 * far forward as the old seat did, then as far back as it takes for the top of his head to be under the roof with a clearance to spare
 * (a raked screen starts well behind the old seat, and his head went through it), and no lower than keeps his eyes above the door sill.
 * The Game check ray-casts the real mesh against every kind's roof (scripts/check.mjs, "Lou inside").
 */
export const LOU_TOP = 1.03;
export const LOU_CLEAR = 0.04;
const LOU_HEAD_Y = 0.7;
const LOU_HEAD_FRONT = 0.34;
/** Where the top of a rider's head is along the car from the seat point the cabin computes (his Ride pose sits 0.135 behind it, the head a little ahead of him): measured on the live game. */
const RIDER_HEAD_Z = 0.03;
/** What a rider's head sways beyond LOU_CLEAR as the car drives (his Ride pose is not still: the measured gap to the glass of one seat varied from 3 mm to 30 mm between runs). */
const RIDER_SWAY = 0.06;
function louSeatAt(s: Spec, y0: number, z0: number): THREE.Vector3 {
  const yMax = s.roof - LOU_CLEAR - LOU_TOP; // the top of his head just under the roof
  const yWant = Math.min(y0, yMax);
  let best: THREE.Vector3 | null = null;
  for (let z = z0; z > z0 - 1.4; z -= 0.02) {
    const y = Math.min(y0, roofAtZ(s, z + LOU_HEAD_FRONT) - LOU_CLEAR - LOU_TOP);
    if (y + LOU_HEAD_Y < s.belt + 0.05) continue; // the eyes have to clear the sill
    if (y >= yWant - 0.05) return V(0.42, y, z);
    best ??= V(0.42, y, z);
  }
  return best ?? V(0.42, yWant, z0); // the roof wins over the sill: he sits lower, behind the door, rather than out through the roof
}
/** Where a kind's driver sits before the roof is taken into account: the old seat. */
function louBase(s: Spec, kind: BodyKind): [number, number] {
  if (s.seat) return [s.seat[1], s.seat[2]];
  if (kind === 'van') return [s.belt - 0.3, s.ws0 - 0.83];
  return [s.belt - 0.3, (s.posts[0] ?? 0) + 0.45];
}

/** Seats, dash, wheel (and a Waymo's rider screens); returns where a back-seat rider sits (rear right). */
function cabinInterior(p: Parts, s: Spec, brand: RideBrand, kind: BodyKind, rider = false): THREE.Vector3 {
  const seat = std(brand === 'waymo' ? 0x34363c : 0x26272c, 0.86);
  const dark = std(0x141518, 0.75);
  const lamps = lampMat();
  const lou = louSeatAt(s, ...louBase(s, kind));
  // The rear bench, and the rider on it. A low or fastback roof falls away behind its crown, so the bench moves forward until the top of his head
  // (LOU_TOP over his seat point, and a little ahead of it) is under the glass: the first version left it by the rear window, and a Camry's, a Model 3's
  // and an I-PACE's riders had their heads out through the roof (found by hailing every fleet car, 12-10). He sits no lower than keeps his eyes above the sill.
  const lead = (zr: number) => (Math.max(lou.z - 0.45, zr + 0.55) + zr) / 2 - 0.04;
  const riderMax = (sz: number) => roofAtZ(s, sz + RIDER_HEAD_Z) - LOU_CLEAR - RIDER_SWAY - LOU_TOP;
  const riderMin = Math.max(s.clear + 0.02, s.belt + 0.05 - LOU_HEAD_Y);
  let zR = s.seatR ?? rwAt(s, s.belt) + 0.42;
  for (let n = 0; n < 30 && riderMax(lead(zR)) < riderMin; n++) zR += 0.02;
  const seats = cabinSeats(lou.z, zR, rider); // the front row: the driver's seat stays behind Lou, the passenger's ducks under a rider's head
  // the rider's seat point; on a low or sloping roof he sits lower so the top of his head (LOU_TOP over the seat point) stays under the glass
  const riderY = Math.max(s.clear + 0.02, Math.min(s.belt - 0.14, riderMax(seats.riderZ)));
  const halfIn = cabinHalf(s, s.belt) - 0.06;
  // nothing of the interior may come through the roof or the rear glass of a low or sloped body
  const headY = (y: number, h: number, z: number) => Math.min(y, roofAtZ(s, z - 0.1) - 0.1 - h / 2); // measured at the rear edge of the headrest, where a fastback's roof is lowest
  for (const [x, z, low] of [[-0.42, seats.passengerZ, seats.passengerLow], [0.42, seats.driverZ, false]] as const) {
    // the backrest's top stays under the roof (a coupé's cabin is only 0.36 m above the belt); a low one stops under the rider's head
    const topY = Math.min(s.belt + 0.39, roofAtZ(s, z - 0.16) - 0.1, low ? riderY + HEAD_FLOOR - 0.01 : Infinity);
    const bh = Math.max(low ? 0.06 : 0.3, topY - (s.belt - 0.23));
    p.add(seat, new THREE.BoxGeometry(0.5, bh, 0.12), x, s.belt - 0.23 + bh / 2, z - 0.06, -0.16);
    if (low) continue; // no headrest and no screen where his head is
    p.add(seat, new THREE.BoxGeometry(0.27, 0.18, 0.1), x, headY(s.belt + 0.48, 0.18, z - 0.14), z - 0.14);
    if (brand === 'waymo') p.raw(lamps, aquad(V(x, s.belt + 0.26, z - 0.135), ...BACK(0.13, 0.075), R.screen));
  }
  for (const z of [zR, ...(s.seatMore ?? [])]) {
    const ks = THREE.MathUtils.clamp((roofAtZ(s, z - 0.1) - 0.06 - s.belt) / 0.33, 0.3, 1); // a fastback's rear bench is low
    p.add(seat, new THREE.BoxGeometry(halfIn * 2 - 0.12, 0.56 * ks, 0.13), 0, s.belt + 0.33 * ks - 0.28 * ks, z, -0.2);
    for (const x of [-0.45, 0.45]) p.add(seat, new THREE.BoxGeometry(0.26, 0.17, 0.1), x, headY(s.belt + 0.42, 0.17, z - 0.08), z - 0.08);
  }
  // the wheel is where his paws land (0.46 up, 0.33 ahead of the seat point); its rim, tilted back, may not touch the glass above it
  const zw = lou.z + 0.36;
  const yw = Math.min(lou.y + 0.41, roofAtZ(s, zw + 0.1) - 0.03 - 0.17);
  // the dash sits ahead of the wheel and stays under the glass: its front edge goes where the raked screen is 0.14 above the belt
  const zStar = s.ws0 - (0.14 / Math.max(0.1, s.roof - s.belt)) * (s.ws0 - s.ws1);
  const zd = Math.max(Math.min(wsAt(s, s.belt) - 0.2, zStar - 0.2), zw + 0.13);
  p.add(dark, new THREE.BoxGeometry(halfIn * 2, 0.14, 0.4), 0, s.belt + 0.05, zd);
  p.raw(lamps, aquad(V(0, s.belt + 0.17, zd - 0.205), ...BACK(0.15, 0.075), R.screenMap));
  if (kind !== 'ojai') {
    p.add(dark, new THREE.TorusGeometry(0.17, 0.026, 6, 14), 0.4, yw, zw, 0.38);
    strut(p, dark, V(0.4, s.belt + 0.08, zd - 0.2), V(0.4, yw - 0.02, zw + 0.02), 0.045, 0.045);
  }
  return V(-0.42, riderY, seats.riderZ);
}

/** Waymo Driver hardware: roof hat + camera ring (the lidar on top spins separately), corner pods, nose and tail units, door wordmarks. */
function waymoKit(p: Parts, s: Spec, paint: THREE.Material, model: RideModel): { lidar: THREE.BufferGeometry; led: THREE.BufferGeometry; lidarAt: THREE.Vector3 } {
  const trim = std(0x0d0f12, 0.22, 0.2); // glossy black sensor glass
  const lamps = lampMat();
  const fz = s.L / 2;
  const rz = -s.L / 2;
  const hw = s.W / 2;
  const ojai = model === 'ojai';
  // the I-PACE carries a tray over the middle of the roof with the dome on it; the Ojai a wide visor over the screen header with the dome at its centre
  const zc = ojai ? s.ws1 - 0.02 : lerp(rwAt(s, s.roof), wsAt(s, s.roof), 0.62);
  const y0 = s.roof;
  if (ojai) {
    p.add(paint, new RoundedBoxGeometry(1.34, 0.1, 0.74, 2, 0.05), 0, y0 + 0.05, zc - 0.05);
    p.add(trim, new RoundedBoxGeometry(1.3, 0.07, 0.05, 1, 0.02), 0, y0 + 0.07, zc + 0.33);
    for (const sx of [-1, 1]) p.add(trim, new RoundedBoxGeometry(0.14, 0.11, 0.14, 1, 0.04), sx * 0.58, y0 + 0.11, zc + 0.25);
    p.add(trim, new THREE.CylinderGeometry(0.31, 0.34, 0.14, 20), 0, y0 + 0.17, zc);
    p.add(paint, new THREE.CylinderGeometry(0.3, 0.31, 0.04, 20), 0, y0 + 0.26, zc);
  } else {
    p.add(paint, new RoundedBoxGeometry(0.8, 0.1, 0.92, 2, 0.04), 0, y0 + 0.05, zc);
    p.add(trim, new THREE.CylinderGeometry(0.31, 0.34, 0.18, 20), 0, y0 + 0.19, zc);
    p.add(paint, new THREE.CylinderGeometry(0.3, 0.31, 0.04, 20), 0, y0 + 0.3, zc);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add(trim, new RoundedBoxGeometry(0.1, 0.07, 0.1, 1, 0.02), sx * 0.36, y0 + 0.1, zc + sz * 0.4);
  }
  // the dome's LED panel when idle (a dim W); the rider's initials sit just outside it on their own mesh
  for (const f of [1, -1]) p.raw(lamps, aquad(V(0, y0 + 0.19, zc + f * 0.338), ...(f > 0 ? FRONT(0.13, 0.05) : BACK(0.13, 0.05)), R.domeIdle));
  const ledParts: THREE.BufferGeometry[] = [];
  for (const f of [1, -1]) ledParts.push(aquad(V(0, y0 + 0.19, zc + f * 0.343), ...(f > 0 ? FRONT(0.13, 0.05) : BACK(0.13, 0.05)), R.lou));
  // perimeter pods on the front fenders and rear quarters, the nose unit, the tail unit
  for (const side of [-1, 1]) {
    if (!ojai) {
      p.add(trim, new RoundedBoxGeometry(0.14, 0.18, 0.26, 1, 0.055), side * (hw + 0.03), s.belt + 0.04, Math.min(s.ws0 + 0.3, fz - 0.45));
      p.add(trim, new RoundedBoxGeometry(0.1, 0.12, 0.14, 1, 0.04), side * (hw + 0.01), s.deck - 0.04, rz + 0.45);
    }
    p.raw(decalMat(), aquad(V(side * (hw + 0.009), s.belt - 0.27, (s.ws0 - 0.12 + s.posts[0]) / 2 - (ojai ? 0.3 : 0)), ...SIDE(side, 0.3, 0.06), R.waymo));
  }
  if (!ojai) {
    p.add(trim, new RoundedBoxGeometry(0.28, 0.1, 0.07, 1, 0.02), 0, s.clear + 0.32, fz + 0.05);
    p.add(trim, new RoundedBoxGeometry(0.26, 0.09, 0.06, 1, 0.02), 0, s.deck - 0.07, rz - 0.04);
  }
  // spinning lidar: dark drum, three bright window strips (so the spin reads), white cap
  const parts: THREE.BufferGeometry[] = [colored(new THREE.CylinderGeometry(0.2, 0.21, 0.2, 18), 0x1a1d22)];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const st = new THREE.BoxGeometry(0.06, 0.15, 0.02);
    st.rotateY(a);
    st.translate(Math.sin(a) * 0.205, 0, Math.cos(a) * 0.205);
    parts.push(colored(st, i === 0 ? 0x7ff3e0 : 0xd4dde6));
  }
  const cap = new THREE.SphereGeometry(0.2, 18, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.scale(1, 0.42, 1);
  cap.translate(0, 0.1, 0);
  parts.push(colored(cap, 0xeef0f2));
  return { lidar: mergeGeometries(parts, false)!, led: mergeGeometries(ledParts.map(norm), false)!, lidarAt: V(0, y0 + (ojai ? 0.36 : 0.42), zc) };
}

/** Rideshare trade dress in the windscreen and rear window, lower passenger side (as Nevada asks). */
function tradeDress(p: Parts, s: Spec, brand: 'uber' | 'lyft'): void {
  const lamps = lampMat();
  const r = brand === 'uber' ? R.uber : R.lyft;
  const y = s.belt + 0.14;
  const upF = V(0, s.roof - s.belt, s.ws1 - s.ws0).normalize();
  const nF = new THREE.Vector3().crossVectors(V(1, 0, 0), upF).normalize();
  p.raw(lamps, aquad(V(-(cabinHalf(s, y) - 0.24), y, wsAt(s, y)).addScaledVector(nF, 0.016), V(0.075, 0, 0), upF.clone().multiplyScalar(0.05), r));
  const upR = V(0, s.roof - s.belt, s.rw1 - s.rw0).normalize();
  const nR = new THREE.Vector3().crossVectors(V(-1, 0, 0), upR).normalize();
  p.raw(lamps, aquad(V(-(cabinHalf(s, y) - 0.26), y, rwAt(s, y)).addScaledVector(nR, 0.016), V(-0.075, 0, 0), upR.clone().multiplyScalar(0.05), r));
}

/** Amber flashers at the four corners (their own mesh: shown only while the car waits with hazards on). */
function hazardGeo(s: Spec): THREE.BufferGeometry {
  const fz = s.L / 2;
  const rz = -s.L / 2;
  const hw = s.W / 2;
  const q: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    q.push(aquad(V(side * (hw - 0.3), s.nose - 0.15, fz + 0.026), ...FRONT(0.18, 0.062), R.amber));
    q.push(aquad(V(side * (hw + 0.008), s.nose - 0.17, fz - 0.24), ...SIDE(side, 0.08, 0.04), R.amber));
    q.push(aquad(V(side * (hw - 0.27), s.deck - 0.16, rz - 0.04), ...BACK(0.21, 0.066), R.amber));
    q.push(aquad(V(side * (hw + 0.008), s.deck - 0.16, rz + 0.24), ...SIDE(side, 0.08, 0.05), R.amber));
  }
  return mergeGeometries(q, false)!;
}

export type RideModel = 'ipace' | 'ojai' | 'sedan' | 'suv';
export type RideBrand = 'waymo' | 'uber' | 'lyft';
interface RideGeo {
  lists: Array<[THREE.Material, THREE.BufferGeometry]>;
  lidar: THREE.BufferGeometry | null;
  led: THREE.BufferGeometry | null;
  lidarAt: THREE.Vector3;
  hazard: THREE.BufferGeometry;
  seat: THREE.Vector3;
}
const rideGeoCache = new Map<string, RideGeo>();
function rideGeo(model: RideModel, brand: RideBrand): RideGeo {
  const key = `${model}|${brand}`;
  const hit = rideGeoCache.get(key);
  if (hit) return hit;
  const s = SPECS[model];
  const p = buildBody(s, model, true);
  const seat = cabinInterior(p, s, brand, model, true);
  let kit: ReturnType<typeof waymoKit> | null = null;
  if (brand === 'waymo') kit = waymoKit(p, s, paintMat(0xffffff), model);
  else tradeDress(p, s, brand);
  if (model === 'suv' && !s.kit) {
    // roof rails like the traffic SUV (a kit SUV has its own)
    for (const side of [-1, 1]) p.add(TRIM(), new RoundedBoxGeometry(0.06, 0.06, 2.6, 1, 0.025), side * (cabinHalf(s, s.roof) - 0.12), s.roof + 0.05, -0.85);
  }
  const geo: RideGeo = { lists: p.merged(), lidar: kit?.lidar ?? null, led: kit?.led ?? null, lidarAt: kit?.lidarAt ?? V(0, 0, 0), hazard: hazardGeo(s), seat };
  rideGeoCache.set(key, geo);
  return geo;
}

let lidarMat: THREE.MeshStandardMaterial | null = null;

export interface RideshareCarBuild {
  group: THREE.Group;
  length: number;
  /** Spinning roof lidar (Waymo only); rotate it about y. */
  lidar: THREE.Mesh | null;
  /** Corner flashers, hidden until the car pulls over. */
  hazard: THREE.Mesh;
  /** The dome LED showing the rider's initials (Waymo only), hidden until it's Lou's car. */
  led: THREE.Mesh | null;
  /** Where a back-seat rider sits (car space, rear right). */
  seat: THREE.Vector3;
}

/**
 * A Waymo (I-PACE or Ojai, sensors and all, nobody at the wheel) or an Uber / Lyft (ordinary sedan or SUV,
 * trade dress in the glass, a driver at the wheel), with an open cabin you can see into. Faces +z.
 */
/**
 * Zoox, the robotaxi already carrying riders on the Strip: a bidirectional glass carriage with no driver's
 * seat or front end, a sensor tower on each roof corner and short overhangs. Faces +z (it drives either way).
 */
export function buildZoox(): { group: THREE.Group; length: number; seat: THREE.Vector3 } {
  const L = 3.63;
  const W = 1.94;
  const p = new Parts();
  const body = std(0xe9ecee, 0.35, 0.05);
  const lower = std(0x2b3036, 0.6, 0.1);
  const glass = GLASS(); // deep-tinted, like the real one
  const trim = std(0x0d0f12, 0.22, 0.2);
  const lamps = lampMat();
  const hw = W / 2;
  // lower tub with dark cladding, light upper body, a glass box between the four corner posts, the roof
  p.add(lower, new RoundedBoxGeometry(W, 0.5, L, 2, 0.16), 0, 0.5, 0);
  p.add(body, new RoundedBoxGeometry(W, 0.34, L - 0.06, 2, 0.14), 0, 0.88, 0);
  const g0 = 1.05;
  const g1 = 1.78;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) p.add(body, new RoundedBoxGeometry(0.16, g1 - g0 + 0.02, 0.3, 1, 0.05), sx * (hw - 0.08), (g0 + g1) / 2, sz * (L / 2 - 0.15));
    p.raw(glass, planar([V(sx * (hw - 0.03), g0, -L / 2 + 0.3), V(sx * (hw - 0.03), g0, L / 2 - 0.3), V(sx * (hw - 0.03), g1, L / 2 - 0.3), V(sx * (hw - 0.03), g1, -L / 2 + 0.3)], V(sx, 0, 0)));
    // sliding door seam in the middle of each side
    p.add(trim, new THREE.BoxGeometry(0.02, g1 - g0, 0.03), sx * (hw - 0.02), (g0 + g1) / 2, 0);
    p.raw(decalMat(), aquad(V(sx * (hw + 0.005), 0.86, -0.95 * sx), ...SIDE(sx, 0.28, 0.06), R.zoox));
  }
  for (const sz of [-1, 1]) {
    const z = sz * (L / 2 - 0.02);
    p.raw(glass, planar([V(-hw + 0.17, g0, z), V(hw - 0.17, g0, z), V(hw - 0.17, g1, z), V(-hw + 0.17, g1, z)], V(0, 0, sz)));
    // full-width light strips at both ends: white ahead, red behind
    p.raw(lamps, aquad(V(0, 0.98, sz * (L / 2 + 0.01)), ...(sz > 0 ? FRONT(hw - 0.2, 0.025) : BACK(hw - 0.2, 0.025)), sz > 0 ? R.head : R.tail));
    p.raw(lamps, aquad(V(0, 0.42, sz * (L / 2 + 0.01)), ...(sz > 0 ? FRONT(0.15, 0.075) : BACK(0.15, 0.075)), R.plate));
  }
  p.add(body, new RoundedBoxGeometry(W, 0.12, L, 2, 0.05), 0, g1 + 0.06, 0);
  // corner sensor towers (lidar, radar, cameras), each with a white cap
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      p.add(trim, new RoundedBoxGeometry(0.3, 0.34, 0.3, 2, 0.1), sx * (hw - 0.05), g1 + 0.24, sz * (L / 2 - 0.08));
      p.add(body, new THREE.CylinderGeometry(0.11, 0.13, 0.08, 12), sx * (hw - 0.05), g1 + 0.45, sz * (L / 2 - 0.08));
    }
  }
  // wheels right at the corners
  const tyre = tyreGeo(0.36, 0.26, 12);
  const rimR = new THREE.CircleGeometry(0.22, 10).rotateY(Math.PI / 2);
  const rimL = new THREE.CircleGeometry(0.22, 10).rotateY(-Math.PI / 2);
  for (const wz of [1.25, -1.25]) {
    for (const sx of [-1, 1]) {
      p.add(TRIM(), tyre, sx * (hw - 0.15), 0.36, wz);
      p.add(BRIGHT(), sx > 0 ? rimR : rimL, sx * (hw - 0.03), 0.36, wz);
    }
  }
  const group = new THREE.Group();
  addMeshes(group, p.merged());
  return { group, length: L, seat: V(-0.45, 0.62, 0.95) };
}

/**
 * Put a driver (npcs.ts buildDriver) at the wheel of `kind`. The figure is 1.77 tall from its seat point: on a low roof it is a little
 * smaller rather than through it (a Camry's roof is 1.42).
 */
export function seatDriver(d: THREE.Object3D, kind: BodyKind): THREE.Object3D {
  const s = SPECS[kind];
  const oy = s.belt + 0.55 - 1.64;
  const oz = s.posts[0] + 0.06;
  d.position.set(0.42, oy, oz);
  d.scale.setScalar(Math.min(1, (roofAtZ(s, oz + 0.06) - 0.03 - oy) / 1.77));
  return d;
}

export function buildRideshareCar(model: RideModel, brand: RideBrand, color: number, driver?: { skin: number; shirt: number; hair: number }): RideshareCarBuild {
  const s = SPECS[model];
  const geo = rideGeo(model, brand);
  const group = new THREE.Group();
  const placeholder = paintMat(0xffffff);
  addMeshes(group, geo.lists.map(([m, g]) => [m === placeholder ? paintMat(color) : m, g]));
  if (driver) {
    // a seated person (npcs.ts), hands on the wheel, head where the old bust's was
    const d = buildDriver(Math.round(driver.skin / 7 + driver.shirt / 13) & 1023, driver);
    group.add(seatDriver(d, model));
  }
  let lidar: THREE.Mesh | null = null;
  let led: THREE.Mesh | null = null;
  if (geo.lidar) {
    lidarMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35 });
    lidar = new THREE.Mesh(geo.lidar, lidarMat);
    lidar.position.copy(geo.lidarAt);
    lidar.castShadow = true;
    lidar.userData.keep = true;
    group.add(lidar);
  }
  if (geo.led) {
    led = new THREE.Mesh(geo.led, lampMat());
    led.userData.keep = true;
    led.visible = false;
    group.add(led);
  }
  const hazard = new THREE.Mesh(geo.hazard, lampMat());
  hazard.userData.keep = true;
  hazard.visible = false;
  group.add(hazard);
  return { group, length: s.L, lidar, hazard, led, seat: geo.seat.clone() };
}

// ---------------------------------------------------------------- RTC route bus (a rigid 40-footer: New Flyer / Gillig style)
/** A wavy band along one side: flat underneath, a sine crest on top (the blue wave of the RTC livery). */
function waveBand(side: number, z0: number, z1: number, yBase: number, yTop: number, amp: number, waves: number): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [V(side, yBase, z0), V(side, yBase, z1)];
  const n = 24;
  for (let i = n; i >= 0; i--) {
    const z = lerp(z0, z1, i / n);
    pts.push(V(side, yTop + Math.sin((i / n) * waves * Math.PI * 2) * amp, z));
  }
  return planar(pts, V(Math.sign(side), 0, 0));
}

/**
 * The bus: white body, black window band, blue wave and a red band under the roof, doors on the curb (right) side,
 * rear engine grille and the radiator box on the roof. `open` hollows the window band (pillars, clear glass, seats and a
 * driver's cab) for the bus Lou drives; `apart` leaves the wheels out (fitBusWheels).
 */
function buildBusBody(s: Spec, open: boolean, apart: boolean): Parts {
  const p = new Parts();
  const paint = paintMat(0xffffff); // swapped per bus
  const blue = paintMat(0x1d5aa8);
  const red = paintMat(0xc72733);
  const glass = open ? clearGlass() : GLASS();
  const panes = open ? glass : std(0x6f89a6, 0.1, 0.5); // the side windows: a lighter tint than the windscreen, so the band reads as glass
  const trim = TRIM();
  const bright = BRIGHT();
  const lamps = lampMat();
  const hl = s.L / 2;
  const hw = s.W / 2;
  const belt = s.belt;
  const top = 2.78; // the window band ends here; the header (white, with the livery) takes it to the roof
  const sx = hw - 0.04; // the window band's outer face

  // ---- lower body with the wheel arches
  const sh = new THREE.Shape();
  sh.moveTo(hl - 0.3, s.clear);
  sh.quadraticCurveTo(hl + 0.02, s.clear, hl + 0.02, s.clear + 0.3);
  sh.lineTo(hl + 0.02, belt - 0.15);
  sh.quadraticCurveTo(hl + 0.02, belt, hl - 0.15, belt);
  sh.lineTo(-hl + 0.15, belt);
  sh.quadraticCurveTo(-hl - 0.02, belt, -hl - 0.02, belt - 0.15);
  sh.lineTo(-hl - 0.02, s.clear + 0.3);
  sh.quadraticCurveTo(-hl - 0.02, s.clear, -hl + 0.3, s.clear);
  const arch = (cz: number) => {
    const ra = s.wr + 0.1;
    sh.lineTo(cz - ra, s.clear);
    sh.lineTo(cz - ra, s.wr);
    for (let i = 1; i <= 8; i++) {
      const a = Math.PI - (i / 8) * Math.PI;
      sh.lineTo(cz + Math.cos(a) * ra, s.wr + Math.sin(a) * ra);
    }
    sh.lineTo(cz + ra, s.clear);
  };
  arch(s.wb);
  arch(s.wf);
  sh.closePath();
  p.raw(paint, smooth(extrudeSide(sh, s.W, 0.08, 2, 4)));
  // black rocker panel and bumpers
  for (const side of [-1, 1]) p.add(trim, new THREE.BoxGeometry(0.03, 0.1, s.wf - s.wb - 2 * (s.wr + 0.2)), side * (hw + 0.002), s.clear + 0.1, (s.wf + s.wb) / 2);
  p.add(trim, new RoundedBoxGeometry(s.W + 0.02, 0.3, 0.2, 1, 0.08), 0, s.clear + 0.18, hl - 0.03);
  p.add(trim, new RoundedBoxGeometry(s.W + 0.02, 0.3, 0.2, 1, 0.08), 0, s.clear + 0.18, -hl + 0.03);

  // ---- header: the white band under the roof that carries the livery
  p.add(paint, new RoundedBoxGeometry(s.W - 0.02, s.roof - top, s.L - 0.24, 2, 0.12), 0, (top + s.roof) / 2, 0);
  for (const side of [-1, 1]) {
    const x = side * (hw - 0.01 + 0.006);
    p.raw(blue, waveBand(x, -5.5, 5.5, s.roof - 0.27, s.roof - 0.12, 0.05, 5));
    p.raw(red, planar([V(x, top + 0.13, -5.7), V(x, top + 0.13, 5.7), V(x, top + 0.25, 5.7), V(x, top + 0.25, -5.7)], V(side, 0, 0)));
  }
  // front header: the same blue wave across the nose, the route sign under it
  p.raw(blue, planar([V(-hw + 0.3, s.roof - 0.22, hl - 0.11), V(hw - 0.3, s.roof - 0.22, hl - 0.11), V(hw - 0.3, s.roof - 0.1, hl - 0.11), V(-hw + 0.3, s.roof - 0.1, hl - 0.11)], V(0, 0, 1)));
  p.raw(lamps, aquad(V(0, top + 0.17, hl - 0.108), ...FRONT(0.85, 0.11), R.route));

  // ---- window band: solid black with dark glass over it, or hollow with pillars and clear glass
  const doors: Array<[number, number]> = [[4.3, 5.4], [-1.0, 0.1]]; // front door (ahead of the front axle) and the middle door, on the curb side (-x)
  const zs = [-5.75, -4.55, -3.35, -2.15, -1.0, 0.1, 1.1, 2.3, 3.5, 4.3, 5.4, 5.75]; // pillars; the panes run between them
  const pillar = new THREE.BoxGeometry(0.07, top - belt - 0.02, 0.12);
  if (!open) {
    p.add(trim, new THREE.BoxGeometry(2 * sx, top - belt, s.L - 0.5), 0, (belt + top) / 2, 0);
  } else {
    // hollow: pillars carry the roof, the rear wall is solid
    p.add(trim, new THREE.BoxGeometry(2 * sx, top - belt, 0.12), 0, (belt + top) / 2, -hl + 0.12);
  }
  for (const side of [-1, 1]) {
    const x = side * (sx + (open ? 0.015 : 0.006));
    for (const z of zs) p.add(paint, pillar, side * (sx - 0.02), (belt + top) / 2, z);
    // panes between the pillars (the curb side skips the doors)
    for (let i = 0; i < zs.length - 1; i++) {
      const a = zs[i] + 0.04;
      const b = zs[i + 1] - 0.04;
      if (side < 0 && doors.some(([d0, d1]) => Math.abs(zs[i] - d0) < 1e-6 && Math.abs(zs[i + 1] - d1) < 1e-6)) continue;
      p.raw(panes, planar([V(x, belt + 0.1, a), V(x, belt + 0.1, b), V(x, top - 0.08, b), V(x, top - 0.08, a)], V(side, 0, 0)));
    }
  }
  // curb-side doors: two glass leaves, black frame, a bright centre post
  for (const [z0, z1] of doors) {
    const x = -(hw + 0.008);
    const zm = (z0 + z1) / 2;
    // frame: header and sill bars and a post at each edge (the closed build's black band shows between them, the open one is see-through)
    p.add(trim, new THREE.BoxGeometry(0.04, 0.1, z1 - z0 + 0.1), x, top - 0.05, zm);
    p.add(trim, new THREE.BoxGeometry(0.04, 0.12, z1 - z0 + 0.1), x, 0.58, zm);
    for (const z of [z0, z1]) p.add(trim, new THREE.BoxGeometry(0.04, top - 0.55, 0.07), x, (top + 0.55) / 2, z);
    for (const [a, b] of [[z0 + 0.04, zm - 0.02], [zm + 0.02, z1 - 0.04]] as const) {
      p.raw(panes, planar([V(x, 0.62, a), V(x, 0.62, b), V(x, top - 0.1, b), V(x, top - 0.1, a)], V(-1, 0, 0)));
    }
    p.add(bright, new THREE.BoxGeometry(0.025, top - 0.7, 0.025), x - 0.02, (top + 0.62) / 2, zm);
  }
  // windscreen (one big pane across the nose) and the rear wall
  p.raw(glass, planar([V(-sx + 0.1, belt + 0.1, hl - 0.2), V(sx - 0.1, belt + 0.1, hl - 0.2), V(sx - 0.1, top - 0.06, hl - 0.2), V(-sx + 0.1, top - 0.06, hl - 0.2)], V(0, 0, 1)));
  p.add(trim, new THREE.BoxGeometry(0.06, top - belt, 0.06), 0, (belt + top) / 2, hl - 0.2);
  p.add(paint, new THREE.BoxGeometry(2 * sx, top - belt, 0.16), 0, (belt + top) / 2, -hl + 0.04);
  // rear engine grille, high on the tail
  p.add(trim, new RoundedBoxGeometry(1.7, 1.0, 0.05, 1, 0.03), -0.1, 1.95, -hl - 0.02);
  for (let i = 0; i < 6; i++) p.add(bright, new THREE.BoxGeometry(1.56, 0.03, 0.04), -0.1, 1.55 + i * 0.16, -hl - 0.045);
  p.add(trim, new RoundedBoxGeometry(1.5, 0.42, 0.05, 1, 0.03), -0.1, 0.9, -hl - 0.02);

  // ---- roof: the radiator box over the engine, two fans
  p.add(paint, new RoundedBoxGeometry(2.0, 0.34, 2.1, 1, 0.08), 0, s.roof + 0.15, -4.3);
  for (const fz of [-3.85, -4.75]) p.add(trim, new THREE.CylinderGeometry(0.4, 0.4, 0.06, 14), 0, s.roof + 0.35, fz);
  p.add(paint, new RoundedBoxGeometry(0.9, 0.12, 0.7, 1, 0.04), 0, s.roof + 0.06, 1.2);

  // ---- front: lamps, a small lower grille, two tall arm mirrors
  for (const side of [-1, 1]) {
    p.raw(lamps, aquad(V(side * 0.98, 0.88, hl + 0.026), ...FRONT(0.2, 0.09), R.head));
    p.raw(lamps, aquad(V(side * 1.17, 0.88, hl + 0.022), ...FRONT(0.07, 0.07), R.amber));
    p.add(trim, new THREE.BoxGeometry(0.5, 0.26, 0.03), side * 1.0, 0.88, hl + 0.005);
    p.add(trim, new THREE.BoxGeometry(0.03, 0.62, 0.05), side * (hw + 0.14), 2.3, hl - 0.25);
    p.add(trim, new RoundedBoxGeometry(0.1, 0.46, 0.1, 1, 0.03), side * (hw + 0.2), 2.3, hl - 0.3);
    p.add(trim, new THREE.BoxGeometry(0.17, 0.03, 0.04), side * (hw + 0.07), 2.52, hl - 0.28);
  }
  p.add(trim, new THREE.BoxGeometry(0.9, 0.14, 0.03), 0, 0.5, hl + 0.01);
  p.raw(lamps, aquad(V(0, 0.64, hl + 0.025), ...FRONT(0.2, 0.1), R.plate));

  // ---- rear lamps, stacked on each corner, a high brake lamp and the sign
  for (const side of [-1, 1]) {
    p.raw(lamps, aquad(V(side * 1.14, 1.34, -hl - 0.032), ...BACK(0.07, 0.12), R.tail));
    p.raw(lamps, aquad(V(side * 1.14, 1.04, -hl - 0.032), ...BACK(0.07, 0.1), R.tail));
    p.raw(lamps, aquad(V(side * 1.14, 1.64, -hl - 0.032), ...BACK(0.07, 0.07), R.amber));
    p.raw(lamps, aquad(V(side * (hw + 0.004), 1.0, -hl + 0.25), ...SIDE(side, 0.07, 0.08), R.tail));
    p.add(trim, new THREE.BoxGeometry(0.2, 0.95, 0.03), side * 1.14, 1.34, -hl - 0.008);
  }
  p.raw(lamps, aquad(V(0, 2.95, -hl - 0.012), ...BACK(0.3, 0.025), R.brake));
  p.raw(lamps, aquad(V(0.2, 2.62, -hl - 0.034), ...BACK(0.3, 0.07), R.route));
  p.raw(lamps, aquad(V(0, 0.62, -hl - 0.06), ...BACK(0.18, 0.09), R.plate));

  // ---- wheels: baked into the body, or left out for the bus Lou drives (fitBusWheels); the rear ones are doubled (a wide tyre)
  if (!apart) {
    for (const wz of [s.wf, s.wb]) {
      const w = wz === s.wf ? 0.3 : 0.5;
      const tyre = tyreGeo(s.wr, w, 12);
      for (const side of [-1, 1]) {
        const wx = side * (hw - 0.1 - w / 2);
        p.add(trim, tyre, wx, s.wr, wz);
        const rim = new THREE.CircleGeometry(s.wr * 0.62, 10).rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2);
        p.add(bright, rim, wx + side * (w / 2 + 0.005), s.wr, wz);
        const hub = new THREE.CircleGeometry(s.wr * 0.2, 6).rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2);
        p.add(trim, hub, wx + side * (w / 2 + 0.01), s.wr, wz);
      }
    }
  }

  // ---- inside (the open build): floor, seats, poles, the driver's cab (Lou sits at s.seat)
  if (open) {
    const floorMat = std(0x3a3d44, 0.85, 0);
    const seatMat = std(0x1c458c, 0.8, 0);
    const cushion = new THREE.BoxGeometry(0.62, 0.12, 0.42);
    const back = new THREE.BoxGeometry(0.62, 0.46, 0.08);
    const pedestal = new THREE.BoxGeometry(0.5, 0.3, 0.34);
    p.add(floorMat, new THREE.BoxGeometry(2 * sx - 0.06, 0.06, s.L - 0.6), 0, 0.64, 0);
    for (let z = -5.1; z <= 3.5; z += 0.92) {
      if (z > -1.35 && z < 0.55) continue; // the middle door well
      for (const x of [-0.8, 0.8]) {
        p.add(floorMat, pedestal, x, 0.86, z);
        p.add(seatMat, cushion, x, 1.02, z);
        p.add(seatMat, back, x, 1.3, z - 0.2);
      }
    }
    for (const z of [-0.7, 3.3]) p.add(bright, new THREE.CylinderGeometry(0.025, 0.025, top - 0.7, 6), -0.9, (top + 0.7) / 2, z);
    for (const z of [4.4, 5.2]) p.add(bright, new THREE.CylinderGeometry(0.025, 0.025, 1.8, 6), -0.9, 1.5, z);
    const [dx, dy, dz] = s.seat ?? [0.74, 1.2, 4.85];
    p.add(seatMat, new THREE.BoxGeometry(0.5, 0.14, 0.5), dx, dy - 0.2, dz);
    p.add(seatMat, new THREE.BoxGeometry(0.5, 0.62, 0.1), dx, dy + 0.14, dz - 0.27);
    p.add(floorMat, new RoundedBoxGeometry(1.5, 0.36, 0.4, 1, 0.05), dx - 0.2, 1.08, hl - 0.45);
    p.add(trim, new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14), dx, dy + 0.06, dz + 0.62, -0.95);
    p.add(trim, new THREE.BoxGeometry(0.05, 0.4, 0.05), dx, dy - 0.15, dz + 0.74, -0.4);
    p.add(trim, new THREE.BoxGeometry(0.03, 0.5, 1.0), dx - 0.46, 1.0, dz); // the driver's barrier (low, so the cat shows from the curb side)
  }
  return p;
}

/** The bus's four wheels on pivots (steering ones in front, the rear ones doubled by a wide tyre); the rig is on `group.userData.wheelRig`. */
function fitBusWheels(group: THREE.Group, s: Spec): void {
  wheelMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const rig: WheelRig = { radius: s.wr, front: [], rear: [] };
  for (const wz of [s.wf, s.wb]) {
    const w = wz === s.wf ? 0.3 : 0.5;
    for (const side of [-1, 1] as const) {
      const pivot = new THREE.Group();
      pivot.position.set(side * (s.W / 2 - 0.1 - w / 2), s.wr, wz);
      const spin = new THREE.Group();
      const m = new THREE.Mesh(carWheelGeo(s.wr, side), wheelMat);
      m.scale.x = w / 0.24;
      spin.add(m);
      pivot.add(spin);
      group.add(pivot);
      (wz === s.wf ? rig.front : rig.rear).push(pivot);
    }
  }
  group.userData.wheelRig = rig;
}

// ---------------------------------------------------------------- the cruiser motorcycle
/** The steering head: the front fork turns about a vertical axis through here (z), so the handlebars swing the right way. */
const MOTO_HEAD_Z = 0.6;

/** A sector of a ring in the side view (shape x is world z, y is world y): a mudguard over a wheel. */
function arcShape(cz: number, cy: number, r0: number, r1: number, a0: number, a1: number): THREE.Shape {
  const sh = new THREE.Shape();
  sh.moveTo(cz + r1 * Math.cos(a0), cy + r1 * Math.sin(a0));
  sh.absarc(cz, cy, r1, a0, a1, false);
  sh.lineTo(cz + r0 * Math.cos(a1), cy + r0 * Math.sin(a1));
  sh.absarc(cz, cy, r0, a1, a0, true);
  sh.closePath();
  return sh;
}

/** One thin tube between two points (a box whose long axis runs a to b). */
function tubeGeo(a: THREE.Vector3, b: THREE.Vector3, w: number, d = w): THREE.BufferGeometry {
  const dir = b.clone().sub(a);
  const g = norm(new THREE.BoxGeometry(w, d, dir.length()));
  tmpQ.setFromUnitVectors(V(0, 0, 1), dir.normalize());
  tmpM.compose(a.clone().add(b).multiplyScalar(0.5), tmpQ, V(1, 1, 1));
  g.applyMatrix4(tmpM);
  return g;
}

/** A cylinder lying along z (exhaust, muffler) or x (grips, bars): radius, length, centre. */
function pipeGeo(r: number, len: number, cx: number, cy: number, cz: number, axis: 'z' | 'x', seg = 8): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.rotateZ(axis === 'x' ? Math.PI / 2 : 0);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  g.translate(cx, cy, cz);
  return norm(g);
}

/** The front end that steers: fork tubes, the yoke, the chrome mudguard, the handlebar with its risers and grips. Each piece comes with the part it is made of. */
function motoFront(s: Spec): Array<['bright' | 'trim', THREE.BufferGeometry]> {
  const out: Array<['bright' | 'trim', THREE.BufferGeometry]> = [];
  const top = V(0, 1.0, MOTO_HEAD_Z - 0.16);
  for (const x of [-0.09, 0.09]) out.push(['bright', tubeGeo(V(x, s.wr, s.wf), V(x, 1.0, top.z), 0.042)]);
  for (const x of [-0.09, 0.09]) out.push(['trim', tubeGeo(V(x, 0.42, s.wf - 0.1), V(x, 0.8, top.z + 0.1), 0.06)]); // the dark sliders
  out.push(['trim', norm(new RoundedBoxGeometry(0.3, 0.06, 0.11, 1, 0.02).translate(0, 1.0, top.z))]);
  for (const x of [-1, 1]) {
    out.push(['bright', tubeGeo(V(x * 0.06, 1.02, top.z), V(x * 0.17, 1.14, top.z - 0.07), 0.03)]);
    out.push(['bright', tubeGeo(V(x * 0.17, 1.14, top.z - 0.07), V(x * 0.36, 1.1, top.z + 0.02), 0.028)]);
    out.push(['trim', pipeGeo(0.022, 0.14, x * 0.4, 1.1, top.z + 0.04, 'x', 6)]);
    out.push(['bright', tubeGeo(V(x * 0.36, 1.12, top.z), V(x * 0.4, 1.2, top.z - 0.06), 0.012)]); // the mirror stem
    out.push(['trim', norm(new THREE.BoxGeometry(0.1, 0.06, 0.012).translate(x * 0.43, 1.22, top.z - 0.07))]);
  }
  const fender = extrudeSide(arcShape(s.wf, s.wr, s.wr + 0.03, s.wr + 0.07, (30 * Math.PI) / 180, (150 * Math.PI) / 180), 0.15, 0.012, 1, 8);
  out.push(['bright', fender]);
  return out;
}

/** The two wheel tyres and rims when baked into the body (traffic): a tyre and a bright disc each side. */
function motoBakedWheels(p: Parts, s: Spec, trim: THREE.Material, bright: THREE.Material): void {
  for (const [wz, w] of [[s.wf, 0.13], [s.wb, 0.18]] as const) {
    p.add(trim, tyreGeo(s.wr, w, 14), 0, s.wr, wz);
    p.add(bright, rimGeo(s.wr * 0.62, w + 0.012, 12), 0, s.wr, wz);
    p.add(trim, rimGeo(s.wr * 0.16, w + 0.03, 8), 0, s.wr, wz);
  }
}

/** A bike wheel: the tyre, a bright rim and dark spokes on both faces, one vertex-coloured mesh. Axle along x, centred on the origin. */
const bikeWheelCache = new Map<string, THREE.BufferGeometry>();
function bikeWheelGeo(r: number, w: number): THREE.BufferGeometry {
  const key = `${r}|${w}`;
  const hit = bikeWheelCache.get(key);
  if (hit) return hit;
  const parts: THREE.BufferGeometry[] = [colored(tyreGeo(r, w, 16), 0x141518)];
  for (const side of [-1, 1]) {
    parts.push(colored(rimGeo(r * 0.62, 0.02, 14).translate(side * (w / 2 - 0.004), 0, 0), 0xc9ccd2));
    for (let i = 0; i < 6; i++) {
      const spoke = new THREE.BoxGeometry(0.012, r * 0.46, r * 0.1);
      spoke.translate(0, r * 0.3, 0);
      spoke.rotateX((i / 6) * Math.PI * 2);
      spoke.translate(side * (w / 2 + 0.008), 0, 0);
      parts.push(colored(spoke, 0x2a2c31));
    }
    parts.push(colored(rimGeo(r * 0.14, 0.04, 8).translate(side * (w / 2 + 0.01), 0, 0), 0x55585e));
  }
  const geo = mergeGeometries(parts, false)!;
  for (const g of parts) g.dispose();
  bikeWheelCache.set(key, geo);
  return geo;
}

/** The rider of a traffic bike (the open build, the bike Lou drives, has none): boots, jeans, jacket, gloves, a helmet with a visor. */
function motoRider(p: Parts, glass: THREE.Material): void {
  const jeans = std(0x2a3550, 0.85, 0);
  const jacket = std(0x1c1d22, 0.8, 0);
  const boots = std(0x121316, 0.8, 0);
  const helmet = std(0x1a1b20, 0.28, 0.25);
  for (const x of [-1, 1]) {
    p.raw(jeans, tubeGeo(V(x * 0.13, 0.86, -0.3), V(x * 0.19, 0.8, 0.1), 0.16, 0.18));
    p.raw(jeans, tubeGeo(V(x * 0.19, 0.8, 0.1), V(x * 0.21, 0.36, 0.26), 0.13, 0.13));
    p.add(boots, new RoundedBoxGeometry(0.11, 0.1, 0.27, 1, 0.03), x * 0.21, 0.3, 0.33);
    p.raw(jacket, tubeGeo(V(x * 0.2, 1.38, -0.15), V(x * 0.36, 1.12, 0.34), 0.1, 0.1));
    p.add(boots, new RoundedBoxGeometry(0.09, 0.09, 0.12, 1, 0.03), x * 0.38, 1.1, 0.4);
  }
  p.raw(jacket, tubeGeo(V(0, 0.9, -0.34), V(0, 1.43, -0.12), 0.34, 0.2));
  p.add(jacket, new RoundedBoxGeometry(0.4, 0.14, 0.2, 1, 0.05), 0, 1.4, -0.12, 0.3); // the shoulders
  p.add(helmet, new THREE.SphereGeometry(0.14, 12, 9), 0, 1.57, -0.04, 0, 0, 0, 1, 1.05, 1.1);
  p.add(glass, new THREE.BoxGeometry(0.19, 0.07, 0.1), 0, 1.57, 0.07);
}

/** The cruiser motorcycle: a V-twin on a cradle frame, tank and chrome pipes, a rear mudguard with its lamp and plate. A rider in the closed build; the open build is empty for Lou. */
function buildMotoBody(s: Spec, open: boolean, apart: boolean): Parts {
  const p = new Parts();
  const paint = paintMat(0xffffff); // swapped per bike
  const glass = open ? clearGlass() : GLASS();
  const bright = BRIGHT();
  const trim = TRIM();
  const lamps = lampMat();
  const rz = s.wb - (s.wr + 0.04);
  // wheels and the front end are parts when the bike is driven (they steer and turn: fitMotoWheels), baked into the body in traffic
  if (!apart) {
    motoBakedWheels(p, s, trim, bright);
    for (const [part, g] of motoFront(s)) p.raw(part === 'bright' ? bright : trim, g);
  }
  // frame, engine, pipes
  p.add(trim, new RoundedBoxGeometry(0.3, 0.38, 0.46, 1, 0.05), 0, 0.46, 0.06);
  for (const [z, rx] of [[0.27, -0.5], [-0.17, 0.5]] as const) p.add(trim, new RoundedBoxGeometry(0.24, 0.27, 0.15, 1, 0.03), 0, 0.72, z, rx);
  p.add(bright, new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12).rotateZ(Math.PI / 2), 0.2, 0.6, -0.06);
  p.raw(trim, tubeGeo(V(0, 0.96, MOTO_HEAD_Z - 0.2), V(0, 0.34, 0.3), 0.06));
  p.add(trim, new RoundedBoxGeometry(0.18, 0.08, 0.95, 1, 0.03), 0, 0.28, 0.02);
  for (const x of [-1, 1]) {
    p.raw(trim, tubeGeo(V(x * 0.11, 0.64, -0.05), V(x * 0.11, s.wr + 0.1, s.wb), 0.04));
    p.raw(trim, tubeGeo(V(x * 0.13, 0.38, -0.2), V(x * 0.13, s.wr, s.wb), 0.05, 0.08)); // the swing arm
    p.raw(bright, tubeGeo(V(x * 0.16, 0.74, -0.56), V(x * 0.15, 0.38, s.wb + 0.05), 0.035)); // the shock
    p.raw(bright, pipeGeo(0.04, 1.0, x * 0.2, 0.3, -0.12, 'z'));
    p.raw(bright, pipeGeo(0.062, 0.62, x * 0.22, 0.34, -0.62, 'z', 10));
    p.add(trim, new THREE.BoxGeometry(0.11, 0.03, 0.05), x * 0.29, 0.3, 0.27); // the foot pegs
    p.add(paint, new RoundedBoxGeometry(0.1, 0.22, 0.38, 1, 0.04), x * 0.18, 0.62, -0.4); // side covers
  }
  // tank, seat, mudguard
  p.add(paint, new THREE.SphereGeometry(1, 14, 10), 0, 0.9, 0.2, 0, 0, 0, 0.17, 0.125, 0.31);
  p.add(trim, new RoundedBoxGeometry(0.3, 0.09, 0.64, 1, 0.04), 0, 0.72, -0.4);
  p.add(trim, new THREE.BoxGeometry(0.18, 0.18, 0.5), 0, 0.6, -0.4);
  p.add(paint, extrudeSide(arcShape(s.wb, s.wr, s.wr + 0.03, s.wr + 0.075, (20 * Math.PI) / 180, (165 * Math.PI) / 180), 0.2, 0.014, 1, 8));
  // sissy bar and a pad for a passenger
  p.add(bright, new THREE.CylinderGeometry(0.014, 0.014, 0.5, 6), -0.14, 1.02, -0.72);
  p.add(bright, new THREE.CylinderGeometry(0.014, 0.014, 0.5, 6), 0.14, 1.02, -0.72);
  p.add(trim, new RoundedBoxGeometry(0.26, 0.12, 0.05, 1, 0.02), 0, 1.0, -0.74);
  // lights: the headlamp in its bucket, the tail lamp and plate on the mudguard
  p.add(paint, new THREE.SphereGeometry(1, 12, 9), 0, 0.98, MOTO_HEAD_Z + 0.04, 0, 0, 0, 0.13, 0.13, 0.1);
  p.raw(lamps, aquad(V(0, 0.98, MOTO_HEAD_Z + 0.14), ...FRONT(0.075, 0.075), R.head));
  p.raw(lamps, aquad(V(0, 0.62, rz - 0.005), ...BACK(0.07, 0.035), R.tail));
  p.raw(lamps, aquad(V(0, 0.55, rz - 0.01), ...BACK(0.07, 0.025), R.brake));
  p.raw(lamps, aquad(V(0, 0.45, rz - 0.01), ...BACK(0.13, 0.065), R.plate));
  // a small flyscreen over the bars
  p.add(glass, new THREE.BoxGeometry(0.34, 0.2, 0.012), 0, 1.16, MOTO_HEAD_Z + 0.14, -0.35);
  if (!open) motoRider(p, glass);
  return p;
}

/** The bike's wheels and front end on pivots: the front pivot steers (fork, bars, mudguard and wheel together, the wheel inside it spinning), the rear one only turns. */
function fitMotoWheels(group: THREE.Group, s: Spec): void {
  wheelMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 });
  const rig: WheelRig = { radius: s.wr, front: [], rear: [] };
  const front = new THREE.Group();
  front.position.set(0, 0, MOTO_HEAD_Z);
  const spinF = new THREE.Group();
  spinF.position.set(0, s.wr, s.wf - MOTO_HEAD_Z);
  spinF.add(new THREE.Mesh(bikeWheelGeo(s.wr, 0.13), wheelMat));
  front.add(spinF);
  const parts: THREE.BufferGeometry[] = [];
  for (const [part, g] of motoFront(s)) {
    g.translate(0, 0, -MOTO_HEAD_Z);
    parts.push(colored(g, part === 'bright' ? 0xc9ccd2 : 0x1b1c20));
  }
  const fork = new THREE.Mesh(mergeGeometries(parts, false)!, wheelMat);
  fork.castShadow = true;
  front.add(fork);
  group.add(front);
  rig.front.push(front);
  const rear = new THREE.Group();
  rear.position.set(0, s.wr, s.wb);
  const spinR = new THREE.Group();
  spinR.add(new THREE.Mesh(bikeWheelGeo(s.wr, 0.18), wheelMat));
  rear.add(spinR);
  group.add(rear);
  rig.rear.push(rear);
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.castShadow = true;
  });
  group.userData.wheelRig = rig;
}

/** The Escalade's and the F-150's big front: a black block in a chrome frame, with bars across it. */
function bigGrille(p: Parts, s: Spec, trim: THREE.Material, bright: THREE.Material): void {
  const fz = s.L / 2;
  p.add(trim, new RoundedBoxGeometry(0.98, 0.5, 0.06, 1, 0.03), 0, s.nose - 0.33, fz + 0.01);
  for (let i = 0; i < 5; i++) p.add(bright, new THREE.BoxGeometry(0.98, 0.025, 0.07), 0, s.nose - 0.56 + i * 0.115, fz + 0.016);
  for (const x of [-0.49, 0.49]) p.add(bright, new THREE.BoxGeometry(0.025, 0.5, 0.07), x, s.nose - 0.33, fz + 0.016);
}

const carGeoCache = new Map<string, CarGeo>();

function geoFor(kind: BodyKind, open = false, apart = false): CarGeo {
  const key = `${kind}${open ? '|open' : ''}${apart ? '|apart' : ''}`;
  const cached = carGeoCache.get(key);
  if (cached) return cached;
  const s = SPECS[kind];
  const p = kind === 'bus' ? buildBusBody(s, open, apart) : kind === 'moto' ? buildMotoBody(s, open, apart) : buildBody(s, kind, open, apart);
  if (open && kind !== 'bus' && kind !== 'moto') cabinInterior(p, s, 'uber', kind);
  const extra = new Parts();
  const paint = paintMat(0xffffff);
  const trim = TRIM();
  const bright = BRIGHT();
  const lamps = lampMat();
  const fz = s.L / 2;
  const hw = s.W / 2;
  if (kind === 'taxi') {
    // the box on a Vegas cab's roof: long along the car, a lit advertisement (an invented show) down each side, TAXI on its ends
    const y = s.roof + 0.21, z = -0.45;
    p.add(trim, new THREE.BoxGeometry(0.52, 0.05, 0.7), 0, s.roof + 0.03, z); // the rack it is clamped on by
    p.add(trim, new THREE.BoxGeometry(0.32, 0.28, 1.04), 0, y, z);
    p.raw(lamps, aquad(V(0, y + 0.15, z), V(0.17, 0, 0), V(0, 0, -0.53), R.white));
    for (const k of [-1, 1]) {
      p.raw(lamps, aquad(V(k * 0.171, y, z), ...SIDE(k, 0.53, 0.15), R.white));
      p.raw(lamps, aquad(V(k * 0.174, y, z), ...SIDE(k, 0.49, 0.12), R.tail));
      p.raw(lamps, aquad(V(0, y, z + k * 0.531), ...(k > 0 ? FRONT(0.17, 0.15) : BACK(0.17, 0.15)), R.white));
      for (const [ax, ay, bx, by] of strokes('TAXI', 0.052, 0.1)) {
        const g = new THREE.PlaneGeometry(Math.hypot(bx - ax, by - ay) + 0.018, 0.018).rotateZ(Math.atan2(by - ay, bx - ax));
        p.add(trim, k > 0 ? g.translate((ax + bx) / 2, (ay + by) / 2, 0) : g.translate((ax + bx) / 2, (ay + by) / 2, 0).rotateY(Math.PI), 0, y, z + k * 0.534);
      }
      for (const [ax, ay, bx, by] of strokes('LOU LIVE', 0.074, 0.12)) {
        const at = V(k * 0.178, y + (ay + by) / 2, z - k * ((ax + bx) / 2));
        const along = V(0, by - ay, -k * (bx - ax)), len = along.length() + 0.022;
        along.normalize();
        const across = V(0, along.z, -along.y).multiplyScalar(k > 0 ? -0.011 : 0.011);
        p.raw(lamps, aquad(at, along.multiplyScalar(len / 2), across, R.white));
      }
    }
  } else if (kind === 'limo') {
    // Escalade details: the chrome strip through the doors, running boards, chrome roof rails, and the big barred grille
    for (const side of s.kit ? [] : [-1, 1]) {
      p.add(bright, new THREE.BoxGeometry(0.015, 0.03, s.L * 0.7), side * (hw + 0.004), s.belt - 0.34, -0.2);
      p.add(trim, new RoundedBoxGeometry(0.16, 0.05, s.wf - s.wb - 2 * (s.wr + 0.12), 1, 0.02), side * (hw - 0.02), s.clear + 0.02, (s.wf + s.wb) / 2);
      p.add(bright, new THREE.BoxGeometry(0.03, 0.04, 5.4), side * (cabinHalf(s, s.roof) - 0.1), s.roof + 0.03, -0.7);
    }
    if (!s.kit) bigGrille(p, s, trim, bright);
  } else if (kind === 'truck') {
    // the box on the chassis: rounded white box wider than the cab, corner rails, ribs, rear doors, marker lights, tall arm mirrors
    const bw = 2.4;
    const bz0 = s.rw0 - 0.16;
    const bz1 = -fz;
    const bl = bz0 - bz1;
    const by0 = s.deck + 0.03;
    const bh = s.bed! - by0;
    p.add(paint, new RoundedBoxGeometry(bw, bh, bl, 1, 0.1), 0, by0 + bh / 2, (bz0 + bz1) / 2);
    p.add(trim, new THREE.BoxGeometry(bw - 0.3, 0.1, bl - 0.2), 0, by0 - 0.02, (bz0 + bz1) / 2);
    for (const side of [-1, 1]) {
      const x = side * (bw / 2 + 0.018);
      p.add(bright, new THREE.BoxGeometry(0.03, 0.05, bl - 0.1), x, by0 + 0.12, (bz0 + bz1) / 2);
      p.add(bright, new THREE.BoxGeometry(0.02, 0.03, bl - 0.1), x, by0 + bh * 0.62, (bz0 + bz1) / 2);
      for (let i = 1; i <= 4; i++) p.add(bright, new THREE.BoxGeometry(0.03, bh - 0.3, 0.03), x, by0 + bh / 2, bz1 + (bl * i) / 5);
      p.add(bright, new THREE.BoxGeometry(0.07, bh - 0.1, 0.07), side * (bw / 2 - 0.03), by0 + bh / 2, bz1 + 0.04);
      for (let i = 0; i < 3; i++) p.raw(lamps, aquad(V(x + side * 0.003, by0 + 0.12, bz1 + 0.5 + i * (bl - 1) / 2), ...SIDE(side, 0.1, 0.03), R.amber));
      p.add(trim, new THREE.BoxGeometry(0.03, 0.34, 0.3), side * (hw - 0.05), s.clear + 0.1, s.wb - 0.55); // mud flap
      p.add(trim, new THREE.BoxGeometry(0.03, 0.8, 0.05), side * (hw + 0.1), 1.95, fz - 0.35); // tall arm mirror
      p.add(trim, new RoundedBoxGeometry(0.1, 0.42, 0.14, 1, 0.03), side * (hw + 0.16), 1.9, fz - 0.4);
    }
    // rear doors: a centre line, handles, a bright sill rail
    p.add(trim, new THREE.BoxGeometry(0.025, bh - 0.3, 0.03), 0, by0 + bh / 2, bz1 - 0.02);
    for (const x of [-0.1, 0.1]) p.add(bright, new THREE.BoxGeometry(0.03, 0.5, 0.04), x, by0 + bh * 0.4, bz1 - 0.02);
    p.add(bright, new THREE.BoxGeometry(bw - 0.1, 0.07, 0.05), 0, by0 + 0.06, bz1 - 0.02);
    for (const x of [-1.1, 1.1]) p.raw(lamps, aquad(V(x, by0 + 0.15, bz1 - 0.03), ...BACK(0.06, 0.05), R.tail));
    // amber marker lights on the cab roof
    for (const x of [-0.35, 0, 0.35]) p.raw(lamps, aquad(V(x, s.roof - 0.06, wsAt(s, s.roof - 0.06) + 0.03), ...FRONT(0.07, 0.035), R.amber));
    if (!s.kit) bigGrille(p, s, trim, bright);
  } else if (kind === 'pickup') {
    // the bed: rails and a tailgate in body colour, a dark liner on the floor, the wheel wells; a big grille, running boards, tow hitch
    const bz0 = s.rw0 - 0.03;
    const bz1 = -fz + 0.04;
    const bl = bz0 - bz1;
    const rail = s.bed! - s.deck;
    for (const side of [-1, 1]) {
      p.add(paint, new RoundedBoxGeometry(0.11, rail, bl, 1, 0.04), side * (hw - 0.055), (s.deck + s.bed!) / 2, (bz0 + bz1) / 2);
      p.add(trim, new RoundedBoxGeometry(0.3, 0.22, 0.95, 1, 0.07), side * (hw - 0.3), s.deck + 0.1, s.wb);
      p.add(trim, new RoundedBoxGeometry(0.16, 0.05, s.wf - s.wb - 2 * (s.wr + 0.12), 1, 0.02), side * (hw - 0.02), s.clear + 0.02, (s.wf + s.wb) / 2);
    }
    p.add(trim, new THREE.BoxGeometry(s.W - 0.24, 0.03, bl - 0.1), 0, s.deck + 0.016, (bz0 + bz1) / 2);
    p.add(paint, new RoundedBoxGeometry(s.W - (s.kit ? 0.34 : 0.12), rail + 0.06, 0.08, 1, 0.03), 0, (s.deck + s.bed!) / 2 + 0.01, bz1 + 0.02);
    p.add(trim, new THREE.BoxGeometry(s.W - 0.4, 0.025, 0.04), 0, s.bed! - 0.05, bz1 - 0.025);
    p.add(trim, new THREE.BoxGeometry(0.1, 0.1, 0.18), 0, s.clear + 0.06, -fz - 0.04);
    if (!s.kit) bigGrille(p, s, trim, bright);
  } else if (kind === 'suv' && !s.kit) {
    // roof rails, black arch flares, a rear spoiler lip
    for (const side of [-1, 1]) {
      p.add(trim, new RoundedBoxGeometry(0.06, 0.06, 2.6, 1, 0.025), side * (cabinHalf(s, s.roof) - 0.12), s.roof + 0.05, -0.85);
      for (const wz of [s.wf, s.wb]) {
        const ring = new THREE.RingGeometry(s.wr + 0.06, s.wr + 0.15, 12, 1, 0, Math.PI);
        ring.rotateY((side * Math.PI) / 2);
        p.add(trim, ring, side * (hw + 0.004), s.wr, wz);
      }
    }
    p.add(trim, new RoundedBoxGeometry(s.W - 0.4, 0.05, 0.2, 1, 0.02), 0, s.roof - 0.02, s.rw1 - 0.08);
  } else if (kind === 'sport') {
    // rear wing, side intakes, quad exhaust
    for (const side of [-1, 1]) {
      p.add(trim, new THREE.BoxGeometry(0.06, 0.16, 0.06), side * 0.6, s.deck + 0.08, -s.L / 2 + 0.25);
      p.add(trim, new THREE.BoxGeometry(0.02, 0.12, 0.5), side * (hw + 0.003), s.clear + 0.3, -0.75);
      p.add(bright, new THREE.CylinderGeometry(0.04, 0.04, 0.08, 10), side * 0.42, s.clear + 0.06, -s.L / 2 - 0.02, Math.PI / 2);
    }
    p.add(paint, new RoundedBoxGeometry(1.5, 0.05, 0.3, 1, 0.02), 0, s.deck + 0.17, -s.L / 2 + 0.26);
  } else if (kind === 'cop') {
    // push bar, light-bar base, spotlight; white door panels (paint2) and METRO POLICE decals
    p.add(trim, new THREE.BoxGeometry(1.0, 0.07, 0.07), 0, s.clear + 0.42, fz + 0.2);
    for (const side of [-1, 1]) p.add(trim, new THREE.BoxGeometry(0.07, 0.45, 0.07), side * 0.38, s.clear + 0.22, fz + 0.2);
    p.add(trim, new RoundedBoxGeometry(1.4, 0.08, 0.34, 1, 0.03), 0, s.roof + 0.04, -0.2);
    p.add(bright, new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10), -(cabinHalf(s, s.belt + 0.1) + 0.06), s.belt + 0.14, s.ws0 - 0.18, 0, 0, Math.PI / 2);
    const ra = s.wr + 0.085;
    const z0 = s.kit ? s.wb + ra + 0.03 : s.rw0 + 0.3;
    const z1 = s.kit ? s.wf - ra - 0.03 : s.ws0 - 0.12;
    const y0 = s.clear + 0.18;
    const y1 = s.belt - 0.06;
    for (const side of [-1, 1]) {
      // on the kit body the white door panel is a thin slab standing off the skin (the sides bulge a little); on the slab body a flat quad
      const x = side * (hw + (s.kit ? 0.02 : 0.004));
      if (s.kit) extra.add(paint, new THREE.BoxGeometry(0.014, y1 - y0, z1 - z0), x, (y0 + y1) / 2, (z0 + z1) / 2);
      else extra.raw(paint, planar([V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0)], V(side, 0, 0)));
      p.raw(decalMat(), aquad(V(side * (hw + (s.kit ? 0.03 : 0.009)), lerp(y0, y1, 0.55), (z0 + z1) / 2), ...SIDE(side, (z1 - z0) / 2 - 0.12, 0.13), R.police));
    }
    // white roof
    extra.add(paint, new RoundedBoxGeometry(cabinHalf(s, s.roof) * 2 - 0.1, 0.02, s.ws1 - s.rw1 - 0.1, 1, 0.01), 0, s.roof + (s.kit ? 0.03 : 0.003), (s.ws1 + s.rw1) / 2);
  } else if (kind === 'van') {
    // Box body behind the cab, compartment doors with vents, ANIMAL CONTROL decals, light-bar base
    const bz0 = -s.L / 2 + 0.02;
    const bz1 = s.rw0 - 0.02;
    const bl = bz1 - bz0;
    p.add(paint, new RoundedBoxGeometry(s.W + 0.06, 1.62, bl, 2, 0.06), 0, 1.62, (bz0 + bz1) / 2);
    p.add(trim, new RoundedBoxGeometry(s.W + 0.1, 0.06, bl + 0.04, 1, 0.025), 0, 0.82, (bz0 + bz1) / 2);
    for (const side of [-1, 1]) {
      const x = side * (hw + 0.035);
      for (let i = 0; i < 3; i++) {
        const cz = bz0 + 0.55 + i * ((bl - 1.1) / 2);
        for (const [dz, dy, w, h] of [[0, 1.98, 0.92, 0.012], [0, 1.0, 0.92, 0.012], [-0.46, 1.49, 0.012, 1.0], [0.46, 1.49, 0.012, 1.0]] as const) {
          p.add(trim, new THREE.BoxGeometry(0.012, h, w || 0.012), x, dy, cz + dz);
        }
        for (let v = 0; v < 4; v++) p.add(trim, new THREE.BoxGeometry(0.014, 0.025, 0.36), x, 1.82 - v * 0.06, cz);
        p.add(bright, new THREE.BoxGeometry(0.025, 0.04, 0.12), x + side * 0.01, 1.3, cz + 0.32);
      }
      p.raw(decalMat(), aquad(V(side * (hw + 0.045), 1.45, (bz0 + bz1) / 2), ...SIDE(side, bl / 2 - 0.25, 0.16), R.animal));
    }
    p.add(trim, new RoundedBoxGeometry(1.4, 0.08, 0.34, 1, 0.03), 0, s.roof + 0.04, (s.ws1 + s.rw1) / 2);
    p.raw(lamps, aquad(V(0, 2.25, bz0 - 0.03), ...BACK(0.5, 0.08), R.animal));
  }
  const merged = p.merged();
  const parts = new Map(merged);
  const ex = new Map(extra.merged());
  const glassMat = open ? clearGlass() : GLASS();
  const known = new Set<THREE.Material>([paint, glassMat, bright, trim, lamps, decalMat()]);
  const geo: CarGeo = {
    others: open || kind === 'bus' || kind === 'moto' ? merged.filter(([m]) => !known.has(m)) : [],
    paint: parts.get(paint)!,
    glass: parts.get(glassMat)!,
    bright: parts.get(bright)!,
    trim: parts.get(trim)!,
    lamps: parts.get(lamps)!,
    paint2: ex.get(paint),
    decal: parts.get(decalMat()),
  };
  carGeoCache.set(key, geo);
  return geo;
}

function assemble(kind: BodyKind, color: number, color2?: number, open = false, apart = false): THREE.Group {
  const g = geoFor(kind, open, apart);
  const group = new THREE.Group();
  const list: Array<[THREE.Material, THREE.BufferGeometry]> = [
    [paintMat(color), g.paint],
    [open ? clearGlass() : GLASS(), g.glass],
    [BRIGHT(), g.bright],
    [TRIM(), g.trim],
    [lampMat(), g.lamps],
  ];
  if (g.paint2 && color2 !== undefined) list.push([paintMat(color2), g.paint2]);
  if (g.decal) list.push([decalMat(), g.decal]);
  for (const o of g.others) list.push(o);
  addMeshes(group, list);
  if (apart) (kind === 'bus' ? fitBusWheels : kind === 'moto' ? fitMotoWheels : fitWheels)(group, SPECS[kind]);
  return group;
}

/** One wheel: tyre, rim, hub and five dark spokes, so a turning wheel shows it turns. Axle along x, centred on the origin, the outer face toward `side`. One vertex-coloured mesh. */
const wheelGeoCache = new Map<string, THREE.BufferGeometry>();
function carWheelGeo(r: number, side: 1 | -1): THREE.BufferGeometry {
  const key = `${r}|${side}`;
  const hit = wheelGeoCache.get(key);
  if (hit) return hit;
  const parts: THREE.BufferGeometry[] = [];
  parts.push(colored(tyreGeo(r, 0.24, 16), 0x141518));
  const rim = rimGeo(r * 0.62, 0.05, 14);
  rim.translate(0.095, 0, 0);
  parts.push(colored(rim, 0xc9ccd2));
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.BoxGeometry(0.02, r * 0.46, r * 0.17);
    spoke.translate(0, r * 0.3, 0);
    spoke.rotateX((i / 5) * Math.PI * 2);
    spoke.translate(0.12, 0, 0);
    parts.push(colored(spoke, 0x2a2c31));
  }
  const hub = rimGeo(r * 0.16, 0.07, 8);
  hub.translate(0.115, 0, 0);
  parts.push(colored(hub, 0x55585e));
  const geo = mergeGeometries(parts, false)!;
  for (const g of parts) g.dispose();
  if (side < 0) geo.rotateY(Math.PI);
  wheelGeoCache.set(key, geo);
  return geo;
}

/** The kit's wheel as one vertex-coloured geometry (tyre, brake disc, chrome rim, spokes, hub). */
const kitWheelCache = new Map<string, THREE.BufferGeometry>();
/** A kit body's wheel parts: chrome spokes by default; the I-PACE's are five black spokes, the Ojai's black covered discs. */
function kitWheelParts(s: Spec, side: 1 | -1, lite = false): ReturnType<typeof wheelParts> {
  const wp = wheelParts(s.wr, 0.27, side, s.wheel === 'dark' ? 5 : 10, lite);
  if (s.wheel === 'disc') {
    // a flat cover over the rim: a turbine-ish disc with a hub cap
    const cover = new THREE.CircleGeometry(s.wr * 0.66, 24);
    cover.rotateY(Math.PI / 2);
    cover.translate(0.27 / 2 * 0.84, 0, 0);
    const cap = new THREE.CylinderGeometry(s.wr * 0.16, s.wr * 0.16, 0.03, 14);
    cap.rotateZ(-Math.PI / 2);
    cap.translate(0.27 / 2 * 0.86, 0, 0);
    if (side < 0) for (const g of [cover, cap]) g.rotateY(Math.PI);
    wp.bright.push(cover, cap);
  }
  return wp;
}
function kitWheelGeo(s: Spec, side: 1 | -1): THREE.BufferGeometry {
  const key = `${s.wr}|${side}|${s.wheel ?? ''}`;
  const hit = kitWheelCache.get(key);
  if (hit) return hit;
  const wp = kitWheelParts(s, side);
  const parts = [...wp.trim.map((g) => colored(g, 0x141518)), ...wp.bright.map((g) => colored(g, s.wheel ? 0x2a2c31 : 0xc4c8ce))];
  const geo = mergeGeometries(parts, false)!;
  for (const g of parts) g.dispose();
  kitWheelCache.set(key, geo);
  return geo;
}

/** The wheels of the car Lou drives, as parts that move (src/driveWheels.ts): each is a steering pivot holding a spinning mesh. */
export interface WheelRig {
  radius: number;
  front: THREE.Object3D[];
  rear: THREE.Object3D[];
}

/** Four wheels on pivots where the baked ones would have been; the rig is on `group.userData.wheelRig`. */
function fitWheels(group: THREE.Group, s: Spec): void {
  wheelMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const rig: WheelRig = { radius: s.wr, front: [], rear: [] };
  for (const wz of [s.wf, s.wb]) {
    for (const side of [-1, 1] as const) {
      const pivot = new THREE.Group();
      pivot.position.set(side * (s.W / 2 - 0.14), s.wr, wz);
      const spin = new THREE.Group();
      spin.add(new THREE.Mesh(s.kit ? kitWheelGeo(s, side) : carWheelGeo(s.wr, side), wheelMat));
      pivot.add(spin);
      group.add(pivot);
      (wz === s.wf ? rig.front : rig.rear).push(pivot);
    }
  }
  group.userData.wheelRig = rig;
}

/** The kinds built from the shared body (src/world/vehicles.ts assemble) can take turning wheels; the cargo van is another build. */
export function hasTurningWheels(kind: CarKind): boolean {
  return kind !== 'van';
}

/** A traffic / parked car. Faces +z; wheels sit on y = 0. `open` leaves the cabin see-through, with seats, dash and wheel (Lou at the wheel shows). `apart` fits wheels that steer and turn (the car Lou drives). */
/** Yellow Cab's real paint is a warm orange-yellow (about #e08d23 in daylight photos, saved in the notes); the street's plain taxi yellows (0xf4c430 and kin) are built in it. */
const CAB_YELLOWS = new Set([0xf4c430, 0xf2c230, 0xf2c400]);
const CAB_PAINT = 0xeb9a1c;

export function buildCar(kind: CarKind, color: number, open = false, apart = false): { group: THREE.Group; length: number } {
  if (kind === 'taxi' && CAB_YELLOWS.has(color)) color = CAB_PAINT;
  if (kind === 'van') return buildCargoVan(color);
  return { group: assemble(kind, color, undefined, open, apart && hasTurningWheels(kind)), length: SPECS[kind].L };
}

let cargoVanGeo: { paint: THREE.BufferGeometry; trim: THREE.BufferGeometry; lamps: THREE.BufferGeometry } | null = null;
const CARGO_VAN_LENGTH = 5.3;

/**
 * The cargo van of the lots and the far roads (farCars.ts model 2), as a full car Lou can take: the very body that stood there, so a van
 * he steals is still a van (it used to turn into an SUV). Closed cabin, like the limo and the sports car. Faces +z, wheels on y = 0.
 * (The Animal Control truck is the 'van' SPECS body, built by buildChaseVehicle: a different vehicle.)
 */
export function buildCargoVan(color: number): { group: THREE.Group; length: number } {
  if (!cargoVanGeo) {
    const far = buildFarCarGeos();
    // headlamps white, tail lamps red, in one vertex-coloured geometry (one draw call)
    const parts: THREE.BufferGeometry[] = [];
    const lamp = (x: number, y: number, z: number, w: number, h: number, c: number) => {
      const geo = new THREE.BoxGeometry(w, h, 0.07).toNonIndexed();
      geo.deleteAttribute('uv');
      geo.translate(x, y, z);
      const col = new THREE.Color(c);
      const n = geo.attributes.position.count;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col.toArray(arr, i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      parts.push(geo);
    };
    for (const s of [-1, 1]) {
      lamp(s * 0.74, 0.92, 2.665, 0.34, 0.16, 0xfff1c4);
      lamp(s * 0.8, 0.95, -2.665, 0.3, 0.2, 0xff2a20);
    }
    const lamps = mergeGeometries(parts, false)!;
    for (const p of parts) p.dispose();
    cargoVanGeo = { paint: far.paint[2], trim: far.trim[2], lamps };
  }
  const group = new THREE.Group();
  group.add(new THREE.Mesh(cargoVanGeo.paint, paintMat(color)));
  group.add(new THREE.Mesh(cargoVanGeo.trim, TRIM()));
  group.add(new THREE.Mesh(cargoVanGeo.lamps, new THREE.MeshBasicMaterial({ vertexColors: true })));
  return { group, length: CARGO_VAN_LENGTH };
}

/** Where Lou stands at the wheel of an open-cabin car (car space): the driver's side, sunk into the seat well so the head and shoulders show, between the seat back and the wheel. */
export function driverSeat(kind: CarKind): THREE.Vector3 {
  const s = SPECS[kind];
  if (kind === 'moto' || kind === 'bus') return V(...s.seat!); // no roof over a rider; the bus has its own cab
  return louSeatAt(s, ...louBase(s, kind));
}

/** The kinds with an open-cabin build (the rest keep their closed body). */
export function canOpenCar(kind: CarKind): boolean {
  return kind === 'sedan' || kind === 'taxi' || kind === 'suv' || kind === 'bus' || kind === 'pickup' || kind === 'truck' || kind === 'moto' || kind === 'limo' || kind === 'sport';
}

/** Where Lou sits at the wheel of the open-cabin cruiser or Animal Control truck (the body's own frame). */
export function chaseSeat(kind: 'van' | 'cop'): THREE.Vector3 {
  const s = SPECS[kind];
  return louSeatAt(s, ...louBase(s, kind));
}

/** Metro cruiser (black & white, light bar) or the Animal Control truck; `lights` flash red / blue. `open` leaves the cabin see-through, for when Lou takes it. */
export function buildChaseVehicle(kind: 'van' | 'cop', open = false): { group: THREE.Group; lights: THREE.MeshBasicMaterial[] } {
  const s = SPECS[kind];
  const g = kind === 'cop' ? assemble('cop', 0x111318, 0xf4f4f2, open) : assemble('van', 0xf2f2f0, undefined, open);
  const lightA = new THREE.MeshBasicMaterial({ color: 0xff2020 });
  const lightB = new THREE.MeshBasicMaterial({ color: 0x2050ff });
  const z = kind === 'cop' ? -0.2 : (s.ws1 + s.rw1) / 2;
  const bar = new RoundedBoxGeometry(0.62, 0.13, 0.28, 1, 0.04);
  for (const [m, x] of [[lightA, -0.34], [lightB, 0.34]] as const) {
    const mesh = new THREE.Mesh(bar, m);
    mesh.position.set(x, s.roof + 0.14, z);
    g.add(mesh);
  }
  return { group: g, lights: [lightA, lightB] };
}

// ---------------------------------------------------------------- the Deuce
let deuceCache: { lists: Array<[THREE.Material, THREE.BufferGeometry]>; axle: THREE.BufferGeometry; key: string } | null = null;
let wheelMat: THREE.MeshStandardMaterial | null = null;

function colored(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const out = norm(g);
  const c = new THREE.Color(hex);
  const n = out.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  out.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return out;
}

/** One axle (both wheels) as a single vertex-coloured mesh so a spinning axle is one draw call. */
function axleGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const x = side * 1.08;
    const t = tyreGeo(0.5, 0.3, 14);
    t.translate(x, 0, 0);
    parts.push(colored(t, 0x141518));
    const rim = rimGeo(0.3, 0.26, 12);
    rim.translate(x + side * 0.03, 0, 0);
    parts.push(colored(rim, 0xc9ccd2));
    const hub = rimGeo(0.11, 0.3, 8);
    hub.translate(x + side * 0.04, 0, 0);
    parts.push(colored(hub, 0x2a2c31));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const nut = new THREE.BoxGeometry(0.04, 0.05, 0.05);
      nut.translate(x + side * 0.165, Math.cos(a) * 0.19, Math.sin(a) * 0.19);
      parts.push(colored(nut, 0x55585e));
    }
  }
  return mergeGeometries(parts, false)!;
}

export function buildDeuceBus(livery: { body: number; band: number; accent: number }): { group: THREE.Group; wheels: THREE.Mesh[]; deckOffset: THREE.Vector3 } {
  const key = `${livery.body}|${livery.band}|${livery.accent}`;
  if (!deuceCache || deuceCache.key !== key) deuceCache = { key, ...buildDeuceGeo(livery) };
  const g = new THREE.Group();
  addMeshes(g, deuceCache.lists);
  const wheels: THREE.Mesh[] = [];
  wheelMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  for (const wz of [4.2, -3.1, -4.6]) {
    const w = new THREE.Mesh(deuceCache.axle, wheelMat);
    w.position.set(0, 0.5, wz);
    w.castShadow = true;
    w.userData.keep = true;
    g.add(w);
    wheels.push(w);
  }
  // Lou rides at the front of the upper deck, the best seat on the Strip.
  return { group: g, wheels, deckOffset: new THREE.Vector3(0, 2.56, 5.6) };
}

function buildDeuceGeo(livery: { body: number; band: number; accent: number }): { lists: Array<[THREE.Material, THREE.BufferGeometry]>; axle: THREE.BufferGeometry } {
  const p = new Parts();
  const body = std(livery.body, 0.3, 0);
  const band = std(livery.band, 0.45, 0);
  const accent = std(livery.accent, 0.4, 0);
  const trim = TRIM();
  const bright = BRIGHT();
  const seatMat = std(0x1c458c, 0.8, 0);
  const floorMat = std(0x3a3d44, 0.85, 0);
  const lamps = lampMat();
  const decal = decalMat();
  const glass = new THREE.MeshStandardMaterial({ color: 0x24384c, roughness: 0.06, metalness: 0.5, transparent: true, opacity: 0.42, depthWrite: false });
  const W = 2.55;
  const hw = W / 2;
  const F = 6.3;
  const lowY0 = 1.3;
  const lowY1 = 2.1;
  const upY0 = 2.5;
  const upY1 = 3.74;

  // ---- lower skirt with the wheel arches (front axle 4.2, tandem rear -3.1 / -4.6)
  const sk = new THREE.Shape();
  sk.moveTo(F - 0.25, 0.3);
  sk.quadraticCurveTo(F + 0.02, 0.3, F + 0.02, 0.55);
  sk.lineTo(F, lowY0);
  sk.lineTo(-F, lowY0);
  sk.lineTo(-F - 0.02, 0.5);
  sk.quadraticCurveTo(-F - 0.02, 0.3, -F + 0.25, 0.3);
  const arc = (cz: number, a0: number, a1: number, r = 0.6) => {
    for (let i = 0; i <= 8; i++) {
      const a = lerp(a0, a1, i / 8);
      sk.lineTo(cz + Math.cos(a) * r, 0.5 + Math.sin(a) * r);
    }
  };
  sk.lineTo(-5.2, 0.3);
  arc(-4.6, Math.PI, Math.PI / 2);
  arc(-3.1, Math.PI / 2, 0);
  sk.lineTo(-2.5, 0.3);
  sk.lineTo(3.6, 0.3);
  arc(4.2, Math.PI, 0);
  sk.lineTo(4.8, 0.3);
  sk.closePath();
  p.raw(body, smooth(extrudeSide(sk, W, 0.08, 2, 4)));
  // accent stripe + black skirt foot
  for (const side of [-1, 1]) {
    p.add(accent, new THREE.BoxGeometry(0.02, 0.07, 1.1), side * (hw + 0.003), 0.45, 5.45);
    p.add(accent, new THREE.BoxGeometry(0.02, 0.07, 6.0), side * (hw + 0.003), 0.45, 0.65);
    p.add(accent, new THREE.BoxGeometry(0.02, 0.07, 0.6), side * (hw + 0.003), 0.45, -5.75);
  }

  // ---- window bands: black pillars, glass, interior
  const pillar = (x: number, y0: number, y1: number, z: number, w = 0.12) => p.add(band, new THREE.BoxGeometry(0.07, y1 - y0, w), x, (y0 + y1) / 2, z);
  for (const side of [-1, 1]) {
    const x = side * (hw - 0.045);
    // lower deck: glass from behind the front door to the engine bay
    for (let z = -5.15; z <= 4.75; z += 1.65) pillar(x, lowY0, lowY1, z);
    // upper deck
    for (let z = -5.55; z <= 5.7; z += 1.4) pillar(x, upY0, upY1, z);
    // rear engine-bay panel (no lower window there)
    p.add(body, new THREE.BoxGeometry(0.09, lowY1 - lowY0, 1.1), x, (lowY0 + lowY1) / 2, -5.75);
    // glass sheets (one long pane per band and side)
    p.raw(glass, planar([V(x - side * 0.01, lowY0 + 0.03, -5.2), V(x - side * 0.01, lowY0 + 0.03, 4.8), V(x - side * 0.01, lowY1 - 0.03, 4.8), V(x - side * 0.01, lowY1 - 0.03, -5.2)], V(side, 0, 0)));
    p.raw(glass, planar([V(x - side * 0.01, upY0 + 0.03, -6.0), V(x - side * 0.01, upY0 + 0.03, 6.1), V(x - side * 0.01, upY1 - 0.03, 6.1), V(x - side * 0.01, upY1 - 0.03, -6.0)], V(side, 0, 0)));
  }
  // front door (curb side = -x) and the middle door: framed glass leaves
  for (const [z0, z1] of [[4.85, 5.95], [-0.2, 0.95]] as const) {
    const x = -(hw + 0.01);
    p.add(band, new THREE.BoxGeometry(0.03, 1.72, z1 - z0), x, 0.36 + 0.86, (z0 + z1) / 2);
    p.raw(glass, planar([V(x - 0.02, 0.5, z0 + 0.07), V(x - 0.02, 0.5, z1 - 0.07), V(x - 0.02, 2.0, z1 - 0.07), V(x - 0.02, 2.0, z0 + 0.07)], V(-1, 0, 0)));
    p.add(bright, new THREE.BoxGeometry(0.035, 1.5, 0.025), x - 0.012, 1.25, (z0 + z1) / 2);
  }
  // corner posts (rounded) front and rear, both decks
  const post = new RoundedBoxGeometry(0.2, upY1 - lowY0, 0.2, 1, 0.08);
  for (const side of [-1, 1]) {
    p.add(band, post, side * (hw - 0.1), (lowY0 + upY1) / 2, F - 0.1);
    p.add(body, post, side * (hw - 0.1), (lowY0 + upY1) / 2, -F + 0.1);
  }
  // between-deck band (gold) with the black destination panel up front
  p.add(body, new RoundedBoxGeometry(W, upY0 - lowY1, 2 * F, 1, 0.1), 0, (lowY1 + upY0) / 2, 0);
  p.add(band, new THREE.BoxGeometry(W - 0.3, upY0 - lowY1 - 0.04, 0.05), 0, (lowY1 + upY0) / 2, F + 0.005);
  p.raw(lamps, aquad(V(0, (lowY1 + upY0) / 2, F + 0.035), ...FRONT(1.02, 0.15), R.dest));
  p.raw(lamps, aquad(V(0, (lowY1 + upY0) / 2, -F - 0.012), ...BACK(0.98, 0.13), R.dest));
  for (const side of [-1, 1]) {
    p.add(accent, new THREE.BoxGeometry(0.02, 0.05, 2 * F - 0.5), side * (hw + 0.004), lowY1 + 0.05, 0);
    p.raw(decal, aquad(V(side * (hw + 0.006), (lowY1 + upY0) / 2 + 0.02, -0.6), ...SIDE(side, 0.95, 0.17), R.deuce));
  }
  // roof: rounded gold lid
  p.add(body, new RoundedBoxGeometry(W, 0.42, 2 * F, 2, 0.18), 0, upY1 + 0.17, 0);
  p.add(trim, new RoundedBoxGeometry(1.1, 0.12, 1.6, 1, 0.05), 0, upY1 + 0.42, -3.6);

  // ---- front: windscreens, LED sign, bumper, lamps, rabbit-ear mirrors
  p.raw(glass, planar([V(-hw + 0.18, lowY0 - 0.15, F + 0.02), V(hw - 0.18, lowY0 - 0.15, F + 0.02), V(hw - 0.18, lowY1 - 0.02, F + 0.02), V(-hw + 0.18, lowY1 - 0.02, F + 0.02)], V(0, 0, 1)));
  p.raw(glass, planar([V(-hw + 0.18, upY0 + 0.02, F + 0.02), V(hw - 0.18, upY0 + 0.02, F + 0.02), V(hw - 0.18, upY1 - 0.05, F + 0.02), V(-hw + 0.18, upY1 - 0.05, F + 0.02)], V(0, 0, 1)));
  p.add(band, new THREE.BoxGeometry(W - 0.3, 0.06, 0.06), 0, upY0, F);
  p.add(trim, new RoundedBoxGeometry(W + 0.04, 0.26, 0.24, 1, 0.08), 0, 0.42, F + 0.02);
  p.add(trim, new RoundedBoxGeometry(1.1, 0.22, 0.05, 1, 0.03), 0, 0.82, F + 0.02);
  p.raw(lamps, aquad(V(0, 0.62, F + 0.05), ...FRONT(0.17, 0.085), R.plate));
  for (const side of [-1, 1]) {
    p.add(trim, new RoundedBoxGeometry(0.5, 0.22, 0.05, 1, 0.04), side * 0.88, 0.78, F + 0.015);
    p.raw(lamps, aquad(V(side * 0.95, 0.78, F + 0.045), ...FRONT(0.11, 0.075), R.head));
    p.raw(lamps, aquad(V(side * 0.74, 0.78, F + 0.045), ...FRONT(0.08, 0.06), R.head));
    p.raw(lamps, aquad(V(side * 1.15, 0.6, F + 0.045), ...FRONT(0.06, 0.04), R.amber));
    // mirror arm sweeps forward from the roofline, head hangs by the windscreen
    p.add(trim, new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6), side * (hw - 0.05), 2.32, F + 0.22, Math.PI / 2 - 0.35);
    p.add(trim, new RoundedBoxGeometry(0.1, 0.36, 0.16, 1, 0.04), side * (hw - 0.02), 2.05, F + 0.47);
    p.add(trim, new THREE.CylinderGeometry(0.02, 0.02, 0.24, 6), side * (hw - 0.02), 2.3, F + 0.47);
  }

  // ---- rear: engine louvres, tail lamps, rear window, plate, logo
  p.add(trim, new RoundedBoxGeometry(1.5, 0.55, 0.05, 1, 0.03), 0, 0.85, -F - 0.01);
  for (let i = 0; i < 6; i++) p.add(band, new THREE.BoxGeometry(1.4, 0.03, 0.04), 0, 0.64 + i * 0.08, -F - 0.03);
  p.add(trim, new RoundedBoxGeometry(W + 0.04, 0.24, 0.22, 1, 0.08), 0, 0.42, -F - 0.02);
  p.add(body, new THREE.BoxGeometry(W - 0.3, lowY1 - lowY0, 0.05), 0, (lowY0 + lowY1) / 2, -F + 0.01);
  p.raw(decal, aquad(V(0, (lowY0 + lowY1) / 2 + 0.05, -F - 0.02), ...BACK(0.72, 0.18), R.rtc));
  p.raw(lamps, aquad(V(0, 0.4, -F - 0.135), ...BACK(0.17, 0.085), R.plate));
  p.raw(glass, planar([V(-0.95, upY0 + 0.15, -F - 0.02), V(0.95, upY0 + 0.15, -F - 0.02), V(0.95, upY1 - 0.12, -F - 0.02), V(-0.95, upY1 - 0.12, -F - 0.02)], V(0, 0, -1)));
  p.add(body, new THREE.BoxGeometry(W - 0.3, upY1 - upY0, 0.05), 0, (upY0 + upY1) / 2, -F + 0.02);
  for (const side of [-1, 1]) {
    p.raw(lamps, aquad(V(side * 1.08, 1.0, -F - 0.03), ...BACK(0.08, 0.3), R.tail));
    p.raw(lamps, aquad(V(side * 1.08, 0.62, -F - 0.03), ...BACK(0.08, 0.05), R.amber));
  }

  // ---- interior seen through the glass: floors, seats, stair rail
  p.add(floorMat, new THREE.BoxGeometry(W - 0.2, 0.06, 2 * F - 0.3), 0, upY0 - 0.025, 0);
  p.add(floorMat, new THREE.BoxGeometry(W - 0.2, 0.06, 2 * F - 0.6), 0, lowY0 - 0.025, -0.1);
  const cushion = new THREE.BoxGeometry(0.78, 0.16, 0.46);
  const back = new THREE.BoxGeometry(0.78, 0.5, 0.1);
  for (let z = -5.4; z <= 5.4; z += 0.95) {
    for (const sx of [-0.66, 0.66]) {
      p.add(seatMat, cushion, sx, upY0 + 0.38, z);
      p.add(seatMat, back, sx, upY0 + 0.62, z - 0.2);
    }
  }
  for (let z = -5.0; z <= 3.8; z += 0.95) {
    if (z > -0.5 && z < 1.3) continue; // middle door well
    for (const sx of [-0.66, 0.66]) p.add(seatMat, back, sx, lowY0 + 0.22, z - 0.2);
  }
  // the front grab rail: below Lou's chin and against the screen (at head height it ran through him as he rode up front)
  p.add(bright, new THREE.BoxGeometry(2.2, 0.04, 0.04), 0, upY0 + 0.4, F - 0.12);
  // the driver's seat, dash and wheel (front left of the lower deck): Lou sits here when he takes the wheel (deuceDrive.ts seatAt 0.75, 1.5, 5.0)
  p.add(seatMat, new THREE.BoxGeometry(0.5, 0.2, 0.5), 0.75, 1.4, 5.0);
  p.add(seatMat, new THREE.BoxGeometry(0.5, 0.62, 0.1), 0.75, 1.76, 4.72);
  p.add(floorMat, new RoundedBoxGeometry(1.3, 0.32, 0.4, 1, 0.05), 0.55, 1.46, 5.98);
  p.add(trim, new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14), 0.75, 1.72, 5.55, -1.0);
  p.add(trim, new THREE.BoxGeometry(0.05, 0.4, 0.05), 0.75, 1.56, 5.72, -0.45);
  return { lists: p.merged(), axle: axleGeo() };
}
