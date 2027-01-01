import * as THREE from 'three';
import { Kit, glowMat, vcMat } from './interiorKit';
import { carpet } from './newFloorKit';
import { canvasTex, mapLit, uvScale } from './themedKit';

/* What the rooms of Santa Fe Station are made of, after photographs of them, drawn anew: the carpet of cream rings over stripes of wine and brown, clay tiles laid on their points, the
 * terrazzo of the 4949 Lounge with its tongues of blue and orange, stucco like embers, ledgestone, scrolls of iron; and the things that hang: the ring of candles, lanterns, bowls of
 * alabaster, the arches of the long walk, the great dark ring over the bar. */

type G = CanvasRenderingContext2D;
/** The same row of chances every time. */
const chances = (seed: number): (() => number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const pick = <T>(list: readonly T[], r: number): T => list[Math.floor(r * list.length) % list.length];
export const [EMBER, TIMBER, IRON, WARM] = [0xd99a5c, 0x54301c, 0x231c18, 0xffd08a] as const;

// ---------------------------------------------------------------- floors and walls

/** Stripes of wine, brown and black, over them rings of cream that run through one another. */
export const rings = (): THREE.MeshStandardMaterial =>
  carpet('santafe-rings', '#2b1a1c', (g, S, wrap) => {
    const r = chances(23);
    for (let x = 0; x < S; x += 8) { g.fillStyle = pick(['#4a1824', '#2a1719', '#5e1c2c', '#3a241c', '#6a4024', '#1e1416', '#511a28'], r()); g.fillRect(x, 0, 8, S); }
    for (let x = 4; x < S; x += 64) { g.fillStyle = 'rgba(206,150,84,0.5)'; g.fillRect(x, 0, 3, S); }
    const ring = (x: number, y: number, a: number, b: number, turn: number, c: string, w: number): void => wrap(x, y, a + 12, (px, py) => { g.save(); g.translate(px, py); g.rotate(turn); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, 7); g.stroke(); g.restore(); });
    for (const [x, y, a, b, t] of [[130, 120, 118, 96, 0.2], [330, 130, 124, 100, -0.3], [120, 370, 122, 104, 0.9], [350, 390, 116, 98, 0.5], [240, 250, 128, 92, -0.8]] as const) { ring(x, y, a, b, t, 'rgba(20,10,10,0.55)', 13); ring(x, y, a, b, t, '#d9c6a2', 7); ring(x + 9, y - 6, a * 0.9, b * 0.94, t + 0.16, 'rgba(198,158,108,0.9)', 3.4); ring(x - 7, y + 8, a * 1.04, b * 0.84, t - 0.2, 'rgba(226,208,176,0.75)', 2.6); }
  });
/** Clay tiles on their points, every one a shade of its own, worn in the middle. */
export const clay = (): THREE.MeshStandardMaterial =>
  carpet('santafe-clay', '#4a2a1c', (g, S) => {
    const r = chances(41);
    const n = 6; const q = S / n;
    for (let j = -1; j <= n * 2; j++) for (let i = -1; i <= n; i++) { const [x, y] = [(i + (j % 2 ? 0.5 : 0)) * q, (j * q) / 2]; const c = pick(['#a2583a', '#935030', '#b06644', '#8a4a30', '#a86040'], ((((i + n) % n) * 7 + (((j + n * 2) % (n * 2)) * 5)) % 11) / 11); g.fillStyle = c; g.beginPath(); g.moveTo(x, y - q / 2 + 3); g.lineTo(x + q / 2 - 3, y); g.lineTo(x, y + q / 2 - 3); g.lineTo(x - q / 2 + 3, y); g.closePath(); g.fill(); g.fillStyle = 'rgba(232,170,120,0.13)'; g.beginPath(); g.arc(x, y, q * 0.24, 0, 7); g.fill(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(40,16,8,${0.05 + r() * 0.1})`; g.fillRect(r() * S, r() * S, 2, 2); }
  }, 0.72);
/** Boards of pine, stained like honey: what lies between the beams overhead. */
export const pine = (): THREE.MeshStandardMaterial =>
  lit(carpet('santafe-pine', '#a8642c', (g, S) => {
    const r = chances(9);
    for (let i = 0; i < 8; i++) { const x = (i * S) / 8; g.fillStyle = pick(['#a9662e', '#b87434', '#9a5a26', '#c08040', '#a46028'], r()); g.fillRect(x + 2, 0, S / 8 - 4, S); for (let j = 0; j < 9; j++) { g.fillStyle = `rgba(70,32,8,${0.08 + r() * 0.14})`; g.fillRect(x + 4 + r() * (S / 8 - 10), 0, 1.5 + r() * 2, S); } g.fillStyle = 'rgba(60,26,6,0.5)'; g.fillRect(x + 2, (i * 211) % S, S / 8 - 4, 3); }
  }, 0.5), 0.34);
/** Stucco rubbed in two coats. White here: the corners' colour is its colour. */
export const stucco = (): THREE.MeshStandardMaterial =>
  lit(carpet('santafe-stucco', '#f2e8dc', (g, S, wrap) => {
    const r = chances(77);
    for (let i = 0; i < 150; i++) { const [x, y, w] = [r() * S, r() * S, 20 + r() * 70]; const c = pick(['rgba(206,170,130,0.16)', 'rgba(255,250,240,0.2)', 'rgba(180,130,86,0.12)'], r()); wrap(x, y, w, (px, py) => { g.fillStyle = c; g.beginPath(); g.ellipse(px, py, w, w * 0.5, r() * 3, 0, 7); g.fill(); }); }
  }, 0.12), 0.2);
/** Ledgestone: thin courses, dry laid. */
export const ledge = (): THREE.MeshStandardMaterial =>
  carpet('santafe-ledge', '#2c211a', (g, S) => {
    const r = chances(5);
    for (let j = 0, y = 0; y < S - 4; j++) { const h = Math.min(S - y, 14 + Math.floor(r() * 4) * 7); for (let x = 0; x < S; ) { const w = Math.min(S - x, 40 + r() * 90); g.fillStyle = pick(['#8c6c50', '#a5845f', '#74583f', '#b89a78', '#937660', '#6a5140', '#ab8f74'], r()); g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3); g.fillStyle = 'rgba(255,236,206,0.18)'; g.fillRect(x + 1.5, y + 1.5, w - 3, 3); g.fillStyle = 'rgba(20,10,4,0.28)'; g.fillRect(x + 1.5, y + h - 5, w - 3, 3.4); x += w; } y += h; }
  }, 0.14);
/** Cream plates pressed with a square in a square: the ceiling over the machines. */
export const pressed = (): THREE.MeshStandardMaterial =>
  lit(carpet('santafe-pressed', '#c9a676', (g, S) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const [x, y, q] = [(i * S) / 4, (j * S) / 4, S / 4]; g.fillStyle = (i + j) % 2 ? '#d2b080' : '#cba87a'; g.fillRect(x + 2, y + 2, q - 4, q - 4); for (const [m, c] of [[12, '#a9865a'], [16, '#dcbc8e'], [34, '#b08c5e'], [37, '#d8b688']] as const) { g.fillStyle = c; g.fillRect(x + m, y + m, q - m * 2, q - m * 2); } g.fillStyle = '#c8a272'; g.beginPath(); g.arc(x + q / 2, y + q / 2, 13, 0, 7); g.fill(); }
  }, 0.2), 0.26);
/** (light from the lamps lies on ceilings and walls: they are warm in the photographs, not brown) */
function lit(m: THREE.MeshStandardMaterial, k: number): THREE.MeshStandardMaterial { m.emissive.set(0xffe2bc); m.emissiveMap = m.map; m.emissiveIntensity = k; return m; }

const kept = new Map<string, THREE.Material>();
const once = (id: string, make: () => THREE.Material): THREE.Material => { let m = kept.get(id); if (!m) kept.set(id, (m = make())); return m; };

/** The floor of the lounge, one picture of it all: white terrazzo, tongues of blue, orange, brown and teal that turn about the bar. */
export const terrazzo = (): THREE.Material => once('terrazzo', () => mapLit(canvasTex(1024, 1024, (g, S) => {
  const r = chances(61);
  const m = S / 2;
  g.fillStyle = '#e6ded0'; g.fillRect(0, 0, S, S);
  for (const [a, r0, r1, w, c] of [[0.1, 0.16, 0.5, 0.5, '#24579a'], [0.9, 0.2, 0.46, 0.34, '#d5702c'], [1.7, 0.14, 0.5, 0.44, '#8a4a2a'], [2.5, 0.22, 0.5, 0.5, '#2f7fa8'], [3.3, 0.16, 0.42, 0.3, '#e08a3a'], [4, 0.18, 0.5, 0.46, '#1d3f78'], [4.8, 0.2, 0.47, 0.36, '#c8622a'], [5.5, 0.16, 0.5, 0.42, '#5a9ab8']] as const) {
    g.fillStyle = c; g.beginPath();
    for (let i = 0; i <= 20; i++) { const t = i / 20; const q = a + t * 1.5; const d = (r0 + (r1 - r0) * t) * S; g.lineTo(m + Math.cos(q) * d, m + Math.sin(q) * d); }
    for (let i = 20; i >= 0; i--) { const t = i / 20; const q = a + t * 1.5 + w * Math.sin(t * Math.PI); const d = (r0 + (r1 - r0) * t) * S; g.lineTo(m + Math.cos(q) * d, m + Math.sin(q) * d); }
    g.closePath(); g.fill(); g.strokeStyle = '#c9a25a'; g.lineWidth = 2.4; g.stroke();
  }
  for (let i = 0; i < 9000; i++) { g.fillStyle = pick(['rgba(255,255,255,0.5)', 'rgba(40,30,24,0.35)', 'rgba(150,120,90,0.4)'], r()); g.fillRect(r() * S, r() * S, 2, 2); }
}), 0.22));

/** Scrolls of iron before amber glass in the head of an arch; the lower half of the picture is not used. */
const scrolls = (): THREE.Material => once('scrolls', () => {
  const m = mapLit(canvasTex(256, 256, (g, S) => {
    const s = g.createRadialGradient(S / 2, S / 2, 8, S / 2, S / 2, S / 2); s.addColorStop(0, '#f0a852'); s.addColorStop(1, '#7a4420'); g.fillStyle = s; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#17110d'; g.lineCap = 'round';
    const curl = (x: number, y: number, r: number, a: number, way: number): void => { g.beginPath(); for (let i = 0; i <= 26; i++) { const t = i / 26; const q = a + way * t * 7.4; const d = r * (1 - t * 0.82); g.lineTo(x + Math.cos(q) * d, y - Math.sin(q) * d); } g.stroke(); };
    g.lineWidth = 5; for (const [x, y, r, a, w] of [[88, 62, 30, 0, 1], [168, 62, 30, 3.14, -1], [48, 98, 24, 0, 1], [208, 98, 24, 3.14, -1], [128, 96, 26, 1.57, 1], [112, 30, 16, 0, 1], [144, 30, 16, 3.14, -1]] as const) curl(x, y, r, a, w);
    g.lineWidth = 8; g.beginPath(); g.moveTo(4, 126); g.lineTo(252, 126); g.stroke(); g.beginPath(); g.arc(128, 128, 123, Math.PI, 0); g.stroke();
  }), 0.6);
  m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.7;
  return m;
});
/** The grille itself, `w` wide, its foot at y, in the frame of a wall. */
export const grille = (k: Kit, u: number, y: number, v: number, w: number, rise: number): void => k.add(new THREE.CircleGeometry(1, 22, 0, Math.PI).scale(w / 2, rise, 1), scrolls(), 0xffffff, u, y, v);

// ---------------------------------------------------------------- in the frame of a wall (u along it, y up, v out of it)

/** A bent band: an arch `w` wide from its springing at y, `t` wide, `d` deep. */
export function band(k: Kit, u: number, y: number, v: number, w: number, rise: number, t: number, d: number, c: number, m: THREE.Material = vcMat(0.7), n = 12): void {
  for (let i = 0; i < n; i++) { const [a, b] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI]; const [x0, y0, x1, y1] = [Math.cos(a) * (w / 2 + t / 2), Math.sin(a) * (rise + t / 2), Math.cos(b) * (w / 2 + t / 2), Math.sin(b) * (rise + t / 2)]; k.box(m, c, u + (x0 + x1) / 2, y + (y0 + y1) / 2, v + d / 2, Math.hypot(x1 - x0, y1 - y0) + 0.03, t, d, 0, 0, Math.atan2(y1 - y0, x1 - x0)); }
}
/** A blind arch with its grille over a dark door or a lit picture. */
export function arch(k: Kit, u: number, v: number, w: number, spring: number, rise: number, inside: (k: Kit) => void): void {
  k.box(vcMat(0.5), 0x1d1613, u, spring / 2, v + 0.02, w, spring, 0.04);
  inside(k);
  grille(k, u, spring, v + 0.05, w, rise);
  k.box(vcMat(0.5), TIMBER, u, spring, v + 0.08, w, 0.14, 0.14);
  band(k, u, spring, v, w, rise, 0.34, 0.2, 0xe9bd84, stucco());
  for (const s of [-1, 1]) { k.box(stucco(), 0xe9bd84, u + s * (w / 2 + 0.17), spring / 2, v + 0.1, 0.34, spring, 0.2); k.box(vcMat(0.6), TIMBER, u + s * (w / 2 + 0.17), 0.3, v + 0.11, 0.38, 0.6, 0.24); }
}
/** A pier before a wall: tiles at its foot, a cap that swells in four steps. */
export function pier(k: Kit, u: number, v: number, w: number, d: number, h: number, c = EMBER, stone = false): void {
  if (stone) { const g = new THREE.BoxGeometry(w + 0.16, 1.9, d + 0.16); uvScale(g, 0.7, 1); k.add(g, ledge(), 0xffffff, u, 0.95, v + d / 2); k.box(vcMat(0.6), 0xd8b088, u, 1.96, v + d / 2, w + 0.26, 0.12, d + 0.26); } else k.box(vcMat(0.45), TIMBER, u, 0.5, v + d / 2, w + 0.1, 1, d + 0.1);
  k.box(stucco(), c, u, h / 2 + 0.4, v + d / 2, w, h - 0.8, d);
  for (const [i, o] of [0.06, 0.16, 0.3, 0.42].entries()) k.box(stucco(), i % 2 ? 0xe3b078 : 0xc88a50, u, h - 0.62 + i * 0.18, v + d / 2, w + o * 2, 0.18, d + o * 2);
}

// ---------------------------------------------------------------- what hangs

const V3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
/** A rod between two points. */
export function rod(k: Kit, a: THREE.Vector3, b: THREE.Vector3, r: number, c: number, n = 5): void {
  const l = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r, r, l, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()));
  k.add(g, vcMat(0.45, 0.5), c, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}
/** Two rings of iron with candles on them, hung on chains. */
export function candles(k: Kit, x: number, y: number, z: number, r: number, cy: number): void {
  for (const [q, h, n] of [[r, 0, 16], [r * 0.62, 0.62, 10]] as const) {
    for (const t of [0, 0.16]) k.add(new THREE.TorusGeometry(q, 0.035, 5, 28).rotateX(Math.PI / 2), vcMat(0.45, 0.5), IRON, x, y + h + t, z);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const [u, v] = [x + Math.cos(a) * q, z + Math.sin(a) * q]; k.cyl(vcMat(0.45, 0.5), IRON, u, y + h + 0.19, v, 0.07, 0.03, 0.06, 7); k.cyl(vcMat(0.7), 0xf2e4c4, u, y + h + 0.32, v, 0.032, 0.032, 0.2, 6); k.cyl(glowMat(), 0xffdf9a, u, y + h + 0.5, v, 0.004, 0.036, 0.16, 6); }
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.2; const p = (q: number, h: number) => V3(x + Math.cos(a) * q, y + h, z + Math.sin(a) * q); rod(k, p(r, 0.16), p(r * 0.62, 0.62), 0.018, IRON); rod(k, p(r * 0.62, 0.78), p(0.06, 1.7), 0.018, IRON); }
  k.cyl(vcMat(0.45, 0.5), IRON, x, (y + 1.7 + cy) / 2, z, 0.03, 0.03, cy - y - 1.7, 6); k.cyl(vcMat(0.45, 0.5), IRON, x, y + 1.7, z, 0.13, 0.06, 0.2, 8); k.cyl(vcMat(0.45, 0.5), IRON, x, cy - 0.06, z, 0.22, 0.14, 0.12, 10);
}
/** A lantern of iron and amber glass on an arm from the wall, or from a chain when there is no wall (`arm` 0). In the frame of a wall. */
export function lantern(k: Kit, u: number, y: number, v: number, arm = 0.55, s = 1): void {
  const q = v + arm;
  if (arm) { k.box(vcMat(0.45, 0.5), IRON, u, y + 0.62 * s, v + arm / 2, 0.05, 0.05, arm); k.add(new THREE.TorusGeometry(0.2 * s, 0.024, 3, 8, Math.PI * 1.5).rotateY(Math.PI / 2), vcMat(0.45, 0.5), IRON, u, y + 0.42 * s, v + 0.24 * s); k.box(vcMat(0.45, 0.5), IRON, u, y + 0.5 * s, v + 0.02, 0.16, 0.5, 0.04); }
  k.cyl(vcMat(0.45, 0.5), IRON, u, y + 0.5 * s, q, 0.02, 0.02, 0.26 * s, 5);
  k.cyl(vcMat(0.45, 0.5), IRON, u, y + 0.3 * s, q, 0.05 * s, 0.24 * s, 0.16 * s, 6);
  k.cyl(glowMat(), 0xffc46a, u, y, q, 0.2 * s, 0.11 * s, 0.44 * s, 6);
  k.cyl(vcMat(0.45, 0.5), IRON, u, y - 0.25 * s, q, 0.13 * s, 0.04 * s, 0.1 * s, 6);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; rod(k, V3(u + Math.sin(a) * 0.21 * s, y + 0.22 * s, q + Math.cos(a) * 0.21 * s), V3(u + Math.sin(a) * 0.12 * s, y - 0.22 * s, q + Math.cos(a) * 0.12 * s), 0.013, IRON, 3); }
}
/** A bowl of alabaster on three chains. */
export function bowl(k: Kit, x: number, y: number, z: number, r: number, cy: number): void {
  k.add(new THREE.SphereGeometry(r, 18, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.55, 1), glowMat(), 0xf0c27c, x, y, z);
  k.add(new THREE.CircleGeometry(r * 0.96, 18).rotateX(-Math.PI / 2), glowMat(), 0xffe8bc, x, y + 0.005, z);
  k.add(new THREE.TorusGeometry(r, 0.045, 5, 22).rotateX(Math.PI / 2), vcMat(0.4, 0.5), 0x6a4a26, x, y, z);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; rod(k, V3(x + Math.cos(a) * r, y, z + Math.sin(a) * r), V3(x, cy, z), 0.014, IRON, 4); }
  k.cyl(vcMat(0.4, 0.5), 0x6a4a26, x, y - r * 0.56, z, 0.03, 0.06, 0.1, 8);
}
/** The great ring over the round bar: dark wood outside, a white drum of light in it, a skirt of beads, white lamps hung round it. */
export function bigRing(k: Kit, x: number, z: number, r: number, y: number, cy: number): void {
  const hoop = (r0: number, r1: number, y0: number, h: number, c: number, m: THREE.Material): void => { const p: [number, number][] = [[r0, 0], [r1, 0], [r1, h], [r0, h], [r0, 0]]; for (let i = 0; i < 4; i++) k.add(new THREE.LatheGeometry([p[i], p[i + 1]].map(([a, b]) => new THREE.Vector2(a, b)), 40), m, c, x, y0, z); };
  hoop(r - 1.7, r, y, 0.5, 0x2a1a14, vcMat(0.25, 0.2));
  hoop(r - 1.62, r - 0.1, y - 0.03, 0.02, 0x3a261c, vcMat(0.3, 0.2));
  hoop(r - 0.16, r - 0.06, y - 0.05, 0.05, 0xffdca8, glowMat());
  hoop(2.5, 2.9, y + 0.1, 0.9, 0xfff0d6, glowMat());
  hoop(2.42, 2.98, y + 0.02, 0.1, 0x8a5a34, vcMat(0.3, 0.5)); hoop(2.42, 2.98, y + 0.98, 0.1, 0x8a5a34, vcMat(0.3, 0.5));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const [u, v] = [x + Math.cos(a) * (r - 0.85), z + Math.sin(a) * (r - 0.85)]; k.cyl(glowMat(), 0xfff2dc, u, y - 0.44, v, 0.3, 0.3, 0.56, 12); for (const t of [-0.16, -0.72]) k.cyl(vcMat(0.3, 0.6), 0x2a1a14, u, y + t, v, 0.32, 0.32, 0.05, 12); k.cyl(vcMat(0.3, 0.6), 0x2a1a14, u, y - 0.07, v, 0.03, 0.03, 0.16, 6); rod(k, V3(x + Math.cos(a) * (r - 0.3), y + 0.5, z + Math.sin(a) * (r - 0.3)), V3(x + Math.cos(a) * (r - 0.3), cy, z + Math.sin(a) * (r - 0.3)), 0.02, 0x2a1a14); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; const q = 2.2 - j * 1.3; if (j && i % 2) continue; k.add(new THREE.CylinderGeometry(0.022, 0.022, 1.1 + j * 0.5, 3, 1, true), glowMat(), i % 3 ? 0xffc98a : 0xffe8c8, x + Math.cos(a) * q, y - 0.1 - j * 0.3, z + Math.sin(a) * q); }
}
/** A lamp of coral beads in four tiers. */
export function beads(k: Kit, x: number, y: number, z: number, cy: number): void {
  for (let j = 0; j < 4; j++) { const r = 0.5 - (j % 2) * 0.1; k.cyl(glowMat(), j % 2 ? 0xf08a62 : 0xffb890, x, y + j * 0.34, z, r, r - 0.06, 0.28, 12); k.cyl(vcMat(0.35, 0.6), 0x6a2a1c, x, y + j * 0.34 + 0.16, z, r + 0.03, r + 0.03, 0.04, 12); }
  k.cyl(vcMat(0.35, 0.6), 0x2a1a14, x, (y + 1.2 + cy) / 2, z, 0.03, 0.03, cy - y - 1.2, 6);
}
/** One pair of the iron arches over the long walk: each climbs from the edge of the ceiling to the crown, a row of rings on its back, a curl at its foot. The walk runs along x. */
export function ironArch(k: Kit, x: number, z: number, half: number, y: number, rise: number): void {
  for (const s of [-1, 1]) {
    const at = (t: number): THREE.Vector3 => V3(x, y + Math.sin(t * 1.45) * rise * 0.94, z + s * (half - (1 - Math.cos(t * 1.45)) * (half - 0.3)));
    for (let i = 0; i < 8; i++) rod(k, at(i / 8), at((i + 1) / 8), 0.055, 0x5a2c22, 5);
    for (let i = 1; i < 8; i++) { const p = at(i / 8); const r = 0.1 + Math.sin((i / 8) * Math.PI) * 0.13; k.add(new THREE.TorusGeometry(r, 0.024, 3, 10).rotateY(Math.PI / 2), vcMat(0.45, 0.5), 0x6a3628, p.x, p.y - r - 0.05, p.z - s * r * 0.5); }
    k.add(new THREE.TorusGeometry(0.34, 0.035, 4, 12, Math.PI * 1.6).rotateY(Math.PI / 2), vcMat(0.45, 0.5), 0x5a2c22, x, y - 0.36, z + s * (half - 0.36));
    k.cyl(vcMat(0.45, 0.5), 0x5a2c22, x, y - 0.4, z + s * (half + 0.02), 0.05, 0.05, 0.9, 6); k.cyl(vcMat(0.45, 0.5), 0x5a2c22, x, y - 0.9, z + s * (half + 0.02), 0.02, 0.09, 0.14, 8);
  }
  k.cyl(vcMat(0.45, 0.5), 0x5a2c22, x, y + rise * 0.92, z, 0.09, 0.09, 0.18, 8);
}
/** A round vault along x, seen from below. */
export function barrel(k: Kit, m: THREE.Material, c: number, x0: number, x1: number, z: number, half: number, y: number, rise: number, each = 3): void {
  const n = 14;
  const g = new THREE.PlaneGeometry(x1 - x0, 1, 1, n);
  const [p, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < p.count; i++) { const a = (p.getY(i) + 0.5) * Math.PI; uv.setXY(i, p.getX(i) / each, (a * half) / each); p.setXYZ(i, p.getX(i), Math.sin(a) * rise, Math.cos(a) * half); }
  g.computeVertexNormals();
  if (g.attributes.normal.getY(Math.floor(p.count / 2)) > 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } g.computeVertexNormals(); }
  k.add(g, m, c, (x0 + x1) / 2, y, z);
  for (const s of [0, 1]) { const e = new THREE.CircleGeometry(1, 16, 0, Math.PI).scale(half, rise, 1); k.add(e, m, c, s ? x1 : x0, y, z, s ? -Math.PI / 2 : Math.PI / 2); }
}
/** A flat ceiling with holes in it, its plates `each` metres wide. */
export function lid(k: Kit, m: THREE.Material, c: number, x0: number, x1: number, z0: number, z1: number, y: number, each: number, holes: readonly (readonly [x: number, z: number, a: number, b?: number])[] = []): void {
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const box = (a: number, b: number, q: number, w: number): THREE.Vector2[] => [[a - q, b - w], [a + q, b - w], [a + q, b + w], [a - q, b + w]].map(([u, v]) => new THREE.Vector2(u, v));
  const s = new THREE.Shape(box(0, 0, (x1 - x0) / 2, (z1 - z0) / 2));
  for (const [x, z, a, b] of holes) s.holes.push(b === undefined ? new THREE.Path().absarc(x - cx, z - cz, a, 0, Math.PI * 2, false) : new THREE.Path(box(x - cx, z - cz, a, b)));
  const g = new THREE.ShapeGeometry(s, 28).rotateX(Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / each, uv.getY(i) / each);
  k.add(g, m, c, cx, y, cz);
}

// ---------------------------------------------------------------- what stands

/** Three arms of a saguaro in a pot. */
export function saguaro(k: Kit, x: number, z: number, h: number, pot = 0xa8583a): void {
  k.cyl(vcMat(0.7), pot, x, 0.28, z, 0.34, 0.24, 0.56, 14); k.cyl(vcMat(0.7), pot, x, 0.56, z, 0.39, 0.39, 0.08, 14); k.cyl(vcMat(0.9), 0x7a6248, x, 0.59, z, 0.31, 0.31, 0.03, 12);
  const limb = (u: number, y0: number, y1: number, r: number): void => { const g = new THREE.CylinderGeometry(1, 1, y1 - y0, 18, 1, true); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = r * ((i % 19) % 2 ? 0.8 : 1.1); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } const f = g.toNonIndexed(); f.computeVertexNormals(); k.add(f, vcMat(0.85), 0x4c7a44, x + u, (y0 + y1) / 2, z); k.add(new THREE.SphereGeometry(r, 9, 3, 0, Math.PI * 2, 0, Math.PI / 2), vcMat(0.85), 0x5a8a50, x + u, y1, z); };
  limb(0, 0.58, h, 0.16);
  for (const [s, y, t] of [[-1, 0.46, 0.8], [1, 0.58, 0.92]] as const) { k.cyl(vcMat(0.85), 0x4c7a44, x + s * 0.24, h * y, z, 0.09, 0.09, 0.3, 8, 0, 0, Math.PI / 2); limb(s * 0.38, h * y - 0.06, h * t, 0.095); }
}
/** A chair like half an egg on one foot. */
export function egg(k: Kit, x: number, z: number, rot: number, c: number): void {
  k.at(x, 0, z, rot, () => {
    k.cyl(vcMat(0.3, 0.8), 0xc8ccd0, 0, 0.02, 0, 0.3, 0.34, 0.04, 18); k.cyl(vcMat(0.3, 0.8), 0xc8ccd0, 0, 0.2, 0, 0.04, 0.04, 0.34, 8);
    k.cyl(vcMat(0.7), c, 0, 0.4, 0.04, 0.36, 0.3, 0.14, 18);
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8 - 0.5) * 3.5; const d = Math.abs(i - 4) / 4; const h = 0.78 - d * d * 0.44; k.box(vcMat(0.7), c, Math.sin(a) * 0.42, 0.36 + h / 2, Math.cos(a) * 0.4, 0.2, h, 0.09, a, -0.12); }
  });
}
/** A pin, true in size at `s` 1: white, a red ring round its neck. */
const PROFILE = [[0.026, 0], [0.06, 0.1], [0.047, 0.21], [0.024, 0.28], [0.031, 0.345], [0, 0.381]] as const;
export function pin(k: Kit, x: number, y: number, z: number, s = 1): void {
  k.add(new THREE.LatheGeometry(PROFILE.map(([r, q]) => new THREE.Vector2(r * s, q * s)), 7), vcMat(0.3), 0xf6f2e8, x, y, z);
  k.cyl(vcMat(0.4), 0xc02a24, x, y + 0.262 * s, z, 0.0285 * s, 0.0295 * s, 0.014 * s, 7);
}
/** One lane from the foul line to the pins, in one picture: boards, seven arrows, the dots, oil that shines. The pins are at the picture's left. */
export const lane = (): THREE.Material => once('lane', () => mapLit(canvasTex(1024, 64, (g, W, H) => {
  const r = chances(19);
  for (let i = 0; i < 13; i++) { g.fillStyle = pick(['#d8a868', '#e2b474', '#cf9c5c', '#dcae6e'], r()); g.fillRect(0, (i * H) / 13, W, H / 13 + 1); g.fillStyle = 'rgba(90,50,20,0.4)'; g.fillRect(0, (i * H) / 13, W, 1); }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(90,50,20,0.16)'; g.fillRect(r() * W, r() * H, 30 + r() * 60, 1.2); }
  g.fillStyle = '#4a2410';
  for (let i = -3; i <= 3; i++) { const [x, y] = [W * (0.748 + Math.abs(i) * 0.009 - 0.02), H / 2 + i * 9]; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 5, y - 3.4); g.lineTo(x + 5, y + 3.4); g.fill(); }
  for (let i = -4; i <= 4; i++) if (i) g.fillRect(W * 0.885, H / 2 + i * 6.6 - 1.2, 4, 2.4);
}), 0.16));
/** Pale boards before the line. */
export const maple = (): THREE.MeshStandardMaterial =>
  carpet('santafe-maple', '#c89a60', (g, S) => { const r = chances(31); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = pick(['#d2a468', '#c4945a', '#dcb076', '#ca9c62'], r()); g.fillRect(j * S / 2 + ((i % 2) * S) / 4, (i * S) / 16 + 1, S / 2 - 2, S / 16 - 2); } }, 0.8);
