import * as THREE from 'three';
import { askewPassage, doorLine } from './askewPassage';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { fishParts, placed, ray, school, shark } from './fishKit';
import { Kit, additiveMat, glassMat, glowMat, vcMat } from './interiorKit';
import { idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { Fitout, carpet } from './newFloorKit';
import { mat } from './props';
import { lazyInterior, uvTo, type Px } from './themedKit';
import { amberBowl, bareTree, lamp, ledgeWall, log, pick, riverStones, roomTruss } from './timberRooms';
import { deskRow, wayBoard, windows } from './valleyRooms';
import { fixtureSpot, sportsbookCatalog } from './walkinFixtures';
import { floorRect, gateOf, type SignSheet } from './walkinKit';
import { CASINO, DOOR, GROVE, HALL, PASSAGE, TANK, TO_CASINO, TO_GROVE } from '../realMap/silvertonFacts.ts';
import './silvertonCatalogs';

/*
 * The Silverton: past the doors a hall of copper and terracotta, dark overhead, and in it a round tank as high as two floors. Sharks, rays, four schools of fish and a mermaid go
 * round a reef; green shell lamps hang over the bar across from it, painted mermaids look on from the wall, a blue motorcycle waits behind a rope for whoever wins it. Then the
 * floor, dark too, under trusses of old timber with bowls of amber glass, on a carpet like cut agate; a bar below purple and blue discs; a wall of screens; the Sundance Grill.
 * West of it the Shady Grove: a silver trailer that sells chili dogs, pool tables on log legs, bare trees on pillars of river stones, strings of bulbs.
 */
const NAME = 'Silverton';
const [COPPER, BRIGHT, RIVET] = [0xa4552a, 0xd08244, 0xe0a060];
const [TIMBER, LOG, HONEY, DARK] = [0x4e3220, 0x8a5a34, 0xa8743e, 0x2a1c14];
const [TERRA, IRON] = [0x9a4a28, 0x2a2420];
const STONES = [0x8e5e4c, 0x7a5046, 0xa87c62, 0x6c4a42, 0xa08468, 0x86695a];
const RIVER = [0xb0a898, 0x8e8a86, 0xc8bca4, 0x9a8c7c, 0x76726e, 0xbcae9c];
const SERIF = "'Rockwell Extra Bold', Rockwell, Georgia, serif";
const SCRIPT = "'Brush Script MT', 'Segoe Script', cursive";
type Draw2 = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const back = (g: CanvasRenderingContext2D, w: number, h: number, c: string): void => { g.fillStyle = c; g.fillRect(0, 0, w, h); };

// ---- floors

/** Polished concrete, stained brown and rust. */
const stained = (): THREE.MeshStandardMaterial => carpet('silverton-stone', '#4a2f22', (g, S, wrap) => {
  for (let i = 0; i < 70; i++) wrap((i * 197) % S, (i * 331) % S, 60, (x, y) => { const r = 26 + (i % 5) * 9; const q = g.createRadialGradient(x, y, 2, x, y, r); const c = ['120,62,34', '34,24,24', '92,66,40', '70,34,22'][i % 4]; q.addColorStop(0, `rgba(${c},0.42)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); });
  g.strokeStyle = 'rgba(20,12,8,0.5)'; g.lineWidth = 2;
  for (const t of [0.25, 0.75]) { g.beginPath(); g.moveTo(S * t, 0); g.lineTo(S * t, S); g.moveTo(0, S * t); g.lineTo(S, S * t); g.stroke(); }
}, 0.85);

/** Agate cut open: bands of gold, rust, violet and teal round one another. */
const agate = (): THREE.MeshStandardMaterial => carpet('silverton-agate', '#5c2a1a', (g, S, wrap) => {
  const cols = ['#c98a2c', '#7a2c1a', '#e0ae4a', '#3a2036', '#b4541e', '#21545a', '#d49a36', '#59264a', '#2a1712', '#c46a24'];
  for (let i = 0; i < 26; i++) {
    const [cx, cy, R] = [(i * 0.618 * S * 3) % S, (i * 0.381 * S * 5) % S, S * (0.13 + pick(i, 1, 2) * 0.12)];
    for (let q = 0; q < 8; q++) wrap(cx, cy, R * 1.6, (x, y) => {
      const r = R * (1 - q / 8.4);
      g.fillStyle = cols[(i * 3 + q) % cols.length];
      g.beginPath();
      for (let t = 0; t <= 40; t++) { const a = (t / 40) * Math.PI * 2; const w = r * (1 + 0.24 * Math.sin(a * 3 + i) + 0.12 * Math.sin(a * 5 + i * 2.1) + 0.05 * Math.sin(a * 9 + q)); g[t ? 'lineTo' : 'moveTo'](x + Math.cos(a) * w * 1.35, y + Math.sin(a) * w * 0.8); }
      g.closePath(); g.fill();
    });
  }
});

/** Planks, worn. */
const planks = (): THREE.MeshStandardMaterial => carpet('silverton-planks', '#8a5a34', (g, S) => {
  for (let r = 0; r < 10; r++) for (let i = -1; i < 3; i++) { g.fillStyle = ['#94623a', '#845430', '#9e6c42', '#78492a'][(r * 5 + i * 3 + 9) % 4]; g.fillRect((i * S) / 2 + ((r * 91) % (S / 2)) + 1, (r * S) / 10 + 1, S / 2 - 2, S / 10 - 2); }
  for (let i = 0; i < 150; i++) { g.fillStyle = 'rgba(46,24,10,0.24)'; g.fillRect((i * 83) % S, (i * 47) % S, 30 + (i % 5) * 16, 1.5); }
}, 0.7);

// ---- paint

const firs = (g: CanvasRenderingContext2D, x: number, y: number, s: number, c: string): void => {
  g.fillStyle = c;
  for (const [dx, h, w] of [[-0.4, 0.78, 0.5], [0, 1.1, 0.62], [0.4, 0.78, 0.5]] as const) for (let i = 0; i < 4; i++) { const t = y - s * h + (i * s * h) / 4.6; const q = (s * w * (i + 1.3)) / 9; g.beginPath(); g.moveTo(x + dx * s, t); g.lineTo(x + dx * s + q, t + (s * h) / 3); g.lineTo(x + dx * s - q, t + (s * h) / 3); g.fill(); }
};
/** A mermaid among bubbles, no two pictures the same: her sea, her tail, her hair, the way she lies. */
const mermaid = (n: number): Draw2 => (g, w, h) => {
  const sea = ([['#0c3a66', '#2a9ab0'], ['#7a2a5a', '#f0a060'], ['#123a3a', '#5ac08a'], ['#1a1a4a', '#7a6ad0'], ['#8a3a1a', '#f0c060'], ['#0a4a5a', '#8ad8d0']] as const)[n % 6];
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, sea[n % 2]); s.addColorStop(1, sea[1 - (n % 2)]); g.fillStyle = s; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.arc((i * 61 + n * 17) % w, (i * 37 + n * 29) % h, 1 + (i % 4), 0, 7); g.fill(); }
  g.save(); g.translate(w * 0.5, h * 0.52); g.scale((n % 2 ? -1 : 1) * Math.min(w, h * 1.1) * 0.0042, Math.min(w, h * 1.1) * 0.0042); g.rotate((n % 3) * 0.35 - 0.3);
  g.lineCap = 'round';
  g.strokeStyle = ['#2ac0a0', '#c84aa0', '#3a8ad8', '#e0a030', '#30b060', '#a05ad8'][n % 6]; 
  for (const [l, d] of [[34, 0], [26, 34], [16, 62]] as const) { g.lineWidth = l; g.beginPath(); g.moveTo(-6 - d * 0.5, 14 + d * 0.5); g.quadraticCurveTo(-20 - d, 50, -56 - d * 0.2, 56 - d * 0.2); g.stroke(); }
  g.fillStyle = g.strokeStyle; for (const q of [-0.7, 0.3]) { g.save(); g.translate(-74, 48); g.rotate(q); g.beginPath(); g.ellipse(-20, 0, 26, 10, 0, 0, 7); g.fill(); g.restore(); }
  g.fillStyle = '#e8b890'; g.strokeStyle = '#e8b890'; g.beginPath(); g.ellipse(4, -10, 14, 26, 0.2, 0, 7); g.fill();
  g.lineWidth = 8; g.beginPath(); g.moveTo(10, -26); g.lineTo(38, -44); g.lineTo(58, -30); g.moveTo(2, -24); g.lineTo(-22, -10); g.stroke();
  g.fillStyle = ['#c8401c', '#2a1a14', '#e8c04a', '#7a2a1a', '#1a2a3a', '#d86a2a'][(n * 5) % 6]; g.beginPath(); g.ellipse(6, -52, 18, 19, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-10, -58); g.quadraticCurveTo(-46, -50, -52, -8); g.quadraticCurveTo(-24, -26, 0, -34); g.fill();
  g.fillStyle = '#e8b890'; g.beginPath(); g.ellipse(12, -48, 10, 13, 0.1, 0, 7); g.fill();
  g.restore();
  g.strokeStyle = '#e8d8b0'; g.lineWidth = 5; g.strokeRect(2, 2, w - 4, h - 4);
};
/** Quilted leather with a button at every crossing. */
const tuft: Draw2 = (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#fff6e2'); s.addColorStop(1, '#a89a82'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  const [a, c] = [w / 6, h / 3];
  for (let j = -1; j < 4; j++) for (let i = -1; i < 7; i++) { const [x, y] = [(i + (j % 2 ? 0.5 : 0)) * a, j * c]; g.strokeStyle = 'rgba(70,56,40,0.55)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + a / 2, y + c); g.moveTo(x, y); g.lineTo(x - a / 2, y + c); g.stroke(); g.strokeStyle = 'rgba(255,255,250,0.6)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + a / 2 + 2, y + c + 2); g.stroke(); g.fillStyle = '#6a5a44'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
};
/** The board by the tank: when she swims. */
const hours: Draw2 = (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0a2a5a'); s.addColorStop(1, '#0a7a8a'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = `bold ${h * 0.12}px Georgia, serif`; g.fillText('MERMAIDS', w / 2, h * 0.18, w * 0.86);
  g.font = `bold ${h * 0.075}px Arial`; g.fillStyle = '#ffe27a';
  for (const [i, t] of ['THURSDAY TO SUNDAY', '117,000 GALLONS', '4,000 FISH, COUNTED', 'BY A CAT, TWICE'].entries()) g.fillText(t, w / 2, h * (0.38 + i * 0.14), w * 0.88);
};
const glowWord = (t: string, fg: string, edge: string, bg: string, font: string, size: number, tilt = 0): Draw2 => (g, w, h) => {
  back(g, w, h, bg); g.translate(w / 2, h * 0.54); g.rotate(tilt); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `bold ${size}px ${font}`;
  for (const [l, c, a] of [[16, edge, 0.4], [8, edge, 0.75], [3, '#ffffff', 0.35]] as const) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = l; g.strokeText(t, 0, 0, w * 0.88); }
  g.globalAlpha = 1; g.fillStyle = fg; g.fillText(t, 0, 0, w * 0.88); g.setTransform(1, 0, 0, 1, 0, 0);
};

// ---- pieces

/** A framed picture on a wall. */
function framed(k: Kit, sheet: SignSheet, px: Px, x: number, y: number, z: number, rot: number, w: number, h: number, wood = 0x6a4a24): void {
  k.at(x, y, z, rot, () => {
    for (const s of [-1, 1]) { k.box(vcMat(0.4, 0.3), wood, s * (w / 2 + 0.04), 0, 0.03, 0.11, h + 0.19, 0.07); k.box(vcMat(0.4, 0.3), wood, 0, s * (h / 2 + 0.04), 0.03, w + 0.19, 0.11, 0.07); }
    sheet.quad(k, px, 0, 0, 0.03, w, h, 0, 0xe0d8cc);
  });
}
/** A lampshade like a scallop, open at the top, green and lit. */
function shell(k: Kit, x: number, y: number, z: number, s: number, cy: number, green: number): void {
  const n = 14;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const m = (a + b) / 2;
    const at = (t: number, q: number, r: number): number[] => [Math.cos(t) * r, q, Math.sin(t) * r];
    const g = new THREE.BufferGeometry();
    const [foot, waist, lip] = [[0.12, -0.5], [0.62, -0.2], [1, 0.24]] as const;
    const p = [at(a, foot[1], foot[0]), at(b, foot[1], foot[0]), at(b, waist[1], waist[0]), at(a, waist[1], waist[0]), at(b, lip[1] - 0.12, lip[0]), at(a, lip[1] - 0.12, lip[0]), at(m, lip[1], lip[0] * 1.05)];
    const f = [0, 2, 1, 0, 3, 2, 3, 4, 2, 3, 5, 4, 5, 6, 4];
    g.setAttribute('position', new THREE.Float32BufferAttribute([...f, ...f.map((_, t) => f[t - (t % 3) + [0, 2, 1][t % 3]])].flatMap((q) => p[q]).map((v) => v * s), 3));
    g.computeVertexNormals();
    k.add(g, glowMat(), i % 2 ? green : new THREE.Color(green).multiplyScalar(0.62).getHex(), x, y, z);
  }
  k.cyl(glowMat(), 0xe8ffd8, x, y - 0.1 * s, z, 0.4 * s, 0.2 * s, 0.1, 10);
  k.cyl(vcMat(0.5, 0.6), 0x3a2a20, x, (y + cy) / 2 + 0.1 * s, z, 0.014, 0.014, cy - y - 0.2 * s, 5);
}
/** A chopper, low and long, all blue: a prize, on its stand. */
function chopper(k: Kit, x: number, z: number, ry: number, c: number): void {
  const [paint, chrome, tyre] = [vcMat(0.2, 0.4), vcMat(0.15, 0.9), vcMat(0.8)];
  k.at(x, 0, z, ry, () => {
    for (const [u, r, w] of [[-0.78, 0.34, 0.13], [0.95, 0.36, 0.07]] as const) {
      k.add(new THREE.TorusGeometry(r - w / 2, w, 8, 20), tyre, 0x18181a, u, r + w / 2, 0);
      k.cyl(chrome, 0xd8dce0, u, r + w / 2, 0, 0.09, 0.09, 0.16, 10, 0, Math.PI / 2);
      for (let i = 0; i < 8; i++) k.box(chrome, 0xd8dce0, u, r + w / 2, 0, (r - w) * 2, 0.018, 0.018, 0, 0, (i / 8) * Math.PI);
    }
    for (const s of [-0.1, 0.1]) log(k, [0.95, 0.4, s], [0.42, 1.12, s * 0.8], 0.025, 0xe0e4e8, 6);
    log(k, [0.44, 1.14, -0.36], [0.44, 1.14, 0.36], 0.02, 0xe0e4e8, 6);
    for (const s of [-1, 1]) { log(k, [0.44, 1.14, s * 0.36], [0.2, 1.16, s * 0.4], 0.028, 0x18181a, 6); k.box(chrome, 0xd8dce0, 0.36, 1.3, s * 0.34, 0.03, 0.09, 0.15); }
    k.add(new THREE.SphereGeometry(0.1, 10, 8), chrome, 0xf0f4f8, 0.6, 0.98, 0);
    k.add(new THREE.SphereGeometry(1, 12, 8).scale(0.3, 0.15, 0.15), paint, c, 0.14, 0.88, 0, 0, 0, 0.16);
    k.add(new THREE.SphereGeometry(1, 12, 8).scale(0.26, 0.07, 0.17), vcMat(0.7), 0x1c1a1a, -0.36, 0.72, 0);
    k.add(new THREE.TorusGeometry(0.46, 0.1, 6, 12, Math.PI * 0.72).scale(1, 1, 1.3), paint, c, -0.78, 0.44, 0, 0, 0, 0.3);
    k.add(new THREE.TorusGeometry(0.43, 0.05, 6, 10, Math.PI * 0.45).scale(1, 1, 1.4), paint, c, 0.95, 0.42, 0, 0, 0, 1);
    log(k, [0.42, 1.05, 0], [-0.2, 0.42, 0], 0.035, c, 6);
    log(k, [0.42, 0.98, 0], [0.24, 0.3, 0], 0.035, c, 6);
    log(k, [0.24, 0.3, 0], [-0.78, 0.42, 0], 0.035, c, 6);
    k.box(chrome, 0xa8acb2, 0, 0.4, 0, 0.36, 0.24, 0.24);
    for (const t of [-0.35, 0.35]) { const g = new THREE.CylinderGeometry(0.075, 0.075, 0.32, 10); g.rotateZ(t); k.add(g, chrome, 0xd8dce0, 0.02 - t * 0.35, 0.62, 0); }
    for (const s of [0.13, 0.19]) log(k, [0.06, 0.4, s], [-1.12, 0.3 + s * 0.4, s], 0.035, 0xe4e8ec, 7);
  });
}

/** What the tank stands on and behind: copper sheets with rivets, a collar over the glass; colliders for all of it. */
function tankHouse(b: WorldBuilder, f: Fitout, logo: Px, board: Px): void {
  const { x, z, r } = TANK;
  const [hx0, hx1, hz1] = [x - r - 0.7, x + r + 0.7, z - 1.4];
  const n = 9;
  for (let i = 0; i < n; i++) { const [a, c] = [-r + (i * 2 * r) / n, -r + ((i + 1) * 2 * r) / n]; const q = Math.sqrt(Math.max(0, (r + 0.3) ** 2 - Math.min(Math.abs(a), Math.abs(c)) ** 2)); b.collider(x + a, x + c, hz1, z + q, 0, HALL.h, true); }
  f.solid(hx0, hx1, HALL.z0, hz1, HALL.h, (k, _p, sheet) => {
    const [cx, cz, w, d] = [x, (HALL.z0 + hz1) / 2, hx1 - hx0, hz1 - HALL.z0];
    // (two piers, the water between them)
    const pier = w / 2 - Math.sqrt(r * r - (hz1 - z) ** 2) + 0.06;
    for (const s of [-1, 1]) k.box(vcMat(0.45, 0.35), COPPER, cx + s * (w / 2 - pier / 2), HALL.h / 2, cz, pier, HALL.h, d);
    // sheets of it, a rivet at every corner
    for (const s of [-1, 1]) k.at(cx + (s * w) / 2, 0, cz, (s * Math.PI) / 2, () => {
      const cols = Math.round(d / 1.1);
      for (let i = 0; i < cols; i++) for (let j = 0; j < 7; j++) { const u = -d / 2 + (i + 0.5) * (d / cols); const y = 0.55 + j * 1.05; k.box(vcMat(0.4, 0.35), [0xb0602e, 0x9c5028, 0xbc6c36, 0xa65a2c][(i * 3 + j * 5 + (s > 0 ? 1 : 0)) % 4], u, y, 0.01, d / cols - 0.03, 1.02, 0.03); for (const q of [-1, 1]) k.cyl(vcMat(0.3, 0.6), RIVET, u + q * (d / cols / 2 - 0.09), y + 0.43, 0.03, 0.022, 0.022, 0.02, 6, 0, Math.PI / 2); }
      k.box(vcMat(0.4), DARK, 0, 0.12, 0.03, d, 0.24, 0.06);
    });
    k.at(hx0 - 0.03, 0, cz, -Math.PI / 2, () => {
      sheet.quad(k, logo, 0.2, 3.9, 0.03, 3.9, 1.7);
      // a porthole with the sea in it, a rock with the hours
      k.add(new THREE.CircleGeometry(0.62, 26), glowMat(), 0x1a7aa0, 1.5, 1.55, 0.02);
      k.add(new THREE.TorusGeometry(0.68, 0.1, 8, 26), vcMat(0.3, 0.6), BRIGHT, 1.5, 1.55, 0.05);
      for (let i = 0; i < 8; i++) k.add(new THREE.SphereGeometry(0.035, 6, 4), vcMat(0.3, 0.7), RIVET, 1.5 + Math.cos(i * 0.785) * 0.68, 1.55 + Math.sin(i * 0.785) * 0.68, 0.15);
      for (let i = 0; i < 5; i++) for (const g of fishParts(0.24)) k.add(g, vcMat(0.5), [0xf0c030, 0xe87a3a, 0xd8e4f0][i % 3], 1.2 + (i % 3) * 0.28, 1.3 + ((i * 7) % 5) * 0.12, 0.07);
      for (const [u, y, s] of [[-1.2, 0.45, 0.7], [-1.6, 0.35, 0.5], [-0.7, 0.3, 0.46], [-1.3, 1, 0.56]] as const) k.add(new THREE.IcosahedronGeometry(s, 1).scale(1.05, 0.9, 0.5), vcMat(0.95), [0xa8603c, 0x94543a, 0xb87048][Math.round(s * 10) % 3], u, y, 0.05, u, 0, y);
      k.box(vcMat(0.4, 0.4), 0x6a3a20, -1.2, 1.95, 0.24, 1.06, 1.36, 0.12);
      sheet.quad(k, board, -1.2, 1.95, 0.31, 0.92, 1.22);
    });
  });
  f.draw((k) => {
    // the foot and the collar over the glass, both round
    const ring = (r0: number, y0: number, r1: number, y1: number, m: THREE.Material, c: number): void => k.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, 56, 1, true, -Math.PI * 0.6, Math.PI * 1.2), m, c, x, (y0 + y1) / 2, z);
    ring(r + 0.3, 0, r + 0.3, 0.42, vcMat(0.4), 0x3a241a);
    ring(r + 0.34, 0.42, r + 0.34, 0.5, vcMat(0.3, 0.6), BRIGHT);
    k.add(new THREE.RingGeometry(r - 0.1, r + 0.34, 56, 1, 0, Math.PI * 2).rotateX(-Math.PI / 2), vcMat(0.3, 0.5), BRIGHT, x, 0.5, z);
    ring(r + 0.5, 5.36, r + 0.62, HALL.h, vcMat(0.45, 0.35), COPPER);
    k.add(new THREE.RingGeometry(r - 0.2, r + 0.5, 56).rotateX(Math.PI / 2), vcMat(0.4, 0.4), 0x8a4622, x, 5.36, z);
    ring(r + 0.54, 5.36, r + 0.54, 5.5, vcMat(0.3, 0.6), BRIGHT);
    ring(r + 0.6, 7.3, r + 0.64, 7.42, vcMat(0.3, 0.6), BRIGHT);
    for (let i = 0; i <= 36; i++) { const a = -Math.PI * 0.6 + (i / 36) * Math.PI * 1.2; k.add(new THREE.SphereGeometry(0.035, 6, 4), vcMat(0.3, 0.7), RIVET, x + Math.sin(a) * (r + 0.55), 5.62, z + Math.cos(a) * (r + 0.55)); if (i % 6 === 3) k.at(x + Math.sin(a) * (r + 0.6), 6.4, z + Math.cos(a) * (r + 0.6), a, () => { k.box(vcMat(0.5, 0.4), 0x5a2e18, 0, 0, 0, 0.9, 0.5, 0.06); for (let j = 0; j < 5; j++) k.box(vcMat(0.4, 0.5), BRIGHT, 0, -0.18 + j * 0.09, 0.035, 0.8, 0.03, 0.02); }); if (i % 4 === 2) k.can(x + Math.sin(a) * (r + 0.12), 5.35, z + Math.cos(a) * (r + 0.12), 0.09, 0xc8f0ff); }
    // light on the floor before the glass
    k.add(new THREE.RingGeometry(r + 0.35, r + 3.4, 48, 1, Math.PI * 0.9, Math.PI * 1.2).rotateX(-Math.PI / 2), additiveMat(), 0x06242e, x, 0.05, z);
    k.add(new THREE.RingGeometry(r + 0.35, r + 1.7, 48, 1, Math.PI * 0.9, Math.PI * 1.2).rotateX(-Math.PI / 2), additiveMat(), 0x0a3440, x, 0.054, z);
  });
}

/** The sea in it, and what swims there. */
function tankSea(b: WorldBuilder, gate: Parameters<typeof lazyInterior>[2]): void {
  const { x, z, r } = TANK;
  lazyInterior(b, 'interior:silverton-tank', gate, (group) => {
    const k = new Kit();
    const [lo, hi] = [0.5, 5.4];
    // the far side of the water: deep blue below, pale where the lamps come in
    const N = 48;
    const [pos, col, ix]: number[][] = [[], [], []];
    const deep = [[lo, 0x0a4a72], [1.4, 0x0b5f92], [3.2, 0x1684b4], [4.6, 0x2c9cc0], [hi, 0x6cd0e0]] as const;
    for (let i = 0; i <= N; i++) for (const [y, c] of deep) { const a = (i / N) * Math.PI * 2; const q = new THREE.Color(c).multiplyScalar(0.86 + 0.14 * Math.sin(a * 7) * Math.sin(a * 3 + y)); pos.push(x + Math.sin(a) * (r - 0.12), y, z + Math.cos(a) * (r - 0.12)); col.push(q.r, q.g, q.b); }
    for (let i = 0; i < N; i++) for (let j = 0; j < deep.length - 1; j++) { const q = i * deep.length + j; const w = q + deep.length; ix.push(q, q + 1, w, q + 1, w + 1, w); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals();
    k.painted(g, glowMat(), 0, 0, 0);
    k.add(new THREE.CircleGeometry(r - 0.12, 40).rotateX(-Math.PI / 2), glowMat(), 0x5e8f88, x, lo + 0.06, z);
    k.add(new THREE.CircleGeometry(r - 0.12, 40).rotateX(Math.PI / 2), glowMat(), 0x4aa4bc, x, hi - 0.02, z);
    for (let i = 0; i < 60; i++) { const [a, q] = [i * 2.4, (r - 0.7) * Math.sqrt(i / 60)]; k.box(glowMat(), 0xb8f0f4, x + Math.cos(a) * q, hi - 0.05, z + Math.sin(a) * q, 0.5 + (i % 4) * 0.25, 0.01, 0.07, i * 1.3); }
    // sand in drifts, a reef in the middle and along the back, corals of every shape on it, a drowned gate
    for (let i = 0; i < 46; i++) {
      const back0 = i > 24;
      const [a, q] = back0 ? [Math.PI * (1.06 + ((i - 25) / 20) * 0.88), r - 1.1 - pick(i, 1, 1) * 0.5] : [i * 2.4, 2.1 * Math.sqrt(i / 24)];
      const s = 0.45 + pick(i, 2, 1) * 0.5;
      k.add(new THREE.IcosahedronGeometry(s, 0).scale(1, 0.8, 1), vcMat(0.95), [0x5a6a5e, 0x6a5a4e, 0x4a5e5c, 0x7a6a56][i % 4], x + Math.cos(a) * q, 0.55 + (back0 ? pick(i, 3, 1) * 2.3 : (1 - q / 2.4) * 1.5) + s * 0.1, z + Math.sin(a) * q, i, i * 0.4, 0);
    }
    const reef = [0xe86a4a, 0xf0b03a, 0x8ad04a, 0xc85ac0, 0xf08aa0, 0x4ac0b0, 0xe8e0a0, 0x7a6ae0];
    for (let i = 0; i < 96; i++) {
      const back0 = i > 58;
      const [a, q] = back0 ? [Math.PI * (1.05 + ((i - 59) / 36) * 0.9), r - 1.4 - pick(i, 4, 2) * 0.6] : [i * 2.4, 2.5 * Math.sqrt(i / 58)];
      const [px, pz] = [x + Math.cos(a) * q, z + Math.sin(a) * q];
      const y = 0.6 + (back0 ? pick(i, 5, 2) * 2.6 : (1 - q / 2.7) * 1.9) + 0.2;
      const c = reef[(i * 5) % reef.length];
      if (i % 5 === 0) k.add(new THREE.SphereGeometry(0.26 + pick(i, 6, 2) * 0.22, 9, 7).scale(1, 0.72, 1), vcMat(0.9), c, px, y, pz);
      else if (i % 5 === 1) for (let j = 0; j < 7; j++) k.cyl(vcMat(0.9), c, px + Math.cos(j * 0.9) * 0.16, y + 0.12 + (j % 3) * 0.07, pz + Math.sin(j * 0.9) * 0.16, 0.05, 0.04, 0.44 + (j % 3) * 0.16, 6);
      else if (i % 5 === 2) k.add(new THREE.CylinderGeometry(0.46, 0.1, 0.16, 9), vcMat(0.9), c, px, y + 0.16, pz, 0, 0.12);
      else if (i % 5 === 3) k.add(new THREE.CircleGeometry(0.46, 9, 0.2, Math.PI - 0.4), vcMat(0.9), c, px, y - 0.1, pz, a);
      else for (let j = 0; j < 6; j++) k.add(new THREE.ConeGeometry(0.03, 0.75 + (j % 3) * 0.35, 4), vcMat(0.9), [0x3a9a5a, 0x5ab05a, 0x2a8a6a][j % 3], px + Math.cos(j) * 0.14, y + 0.4, pz + Math.sin(j) * 0.14, 0, Math.sin(j * 3) * 0.24, Math.cos(j * 2) * 0.24);
    }
    for (const s of [-1, 1]) { log(k, [x + s * 0.95, 1.6, z + 0.5], [x + s * 0.95, 3.4, z + 0.5], 0.17, 0xb8b09a, 9); k.box(vcMat(0.9), 0xc4bca6, x + s * 0.95, 3.46, z + 0.5, 0.5, 0.14, 0.5); }
    k.box(vcMat(0.9), 0xbab29c, x + 0.1, 3.64, z + 0.5, 2.5, 0.26, 0.46, 0, 0, 0.03);
    k.add(new THREE.ConeGeometry(0.9, 0.5, 4).rotateY(Math.PI / 4).scale(1.35, 1, 0.3), vcMat(0.9), 0xc0b8a2, x + 0.1, 4, z + 0.5, 0, 0, 0.03);
    // shafts of light
    for (let i = 0; i < 7; i++) { const a = i * 1.7; k.add(new THREE.CylinderGeometry(0.2, 0.7, hi - 0.8, 9, 1, true), additiveMat(), 0x0c2a30, x + Math.cos(a) * 2.6, (hi + 0.9) / 2, z + Math.sin(a) * 2.6); }
    k.add(new THREE.CylinderGeometry(r, r, hi - lo, 56, 1, true, -Math.PI * 0.6, Math.PI * 1.2), glassMat(), 0x406878, x, (hi + lo) / 2, z);
    k.flush(group);
    // the swimmers
    const rounds: { g: THREE.Group; r0: number; y: number; dy: number; w: number; ph: number; wag: number }[] = [];
    const swim = (a: THREE.Group, r0: number, y: number, dy: number, w: number, ph: number, wag = 0.08): void => { group.add(a); rounds.push({ g: a, r0, y, dy, w, ph, wag }); };
    swim(shark(2.1, 0x8a96a2, 0xe6eaee), 4.4, 3.3, 0.5, 0.2, 0);
    swim(shark(1.7, 0x7e8a96, 0xe6eaee), 4.7, 1.9, 0.4, 0.24, 2.4);
    swim(shark(1.5, 0x6a5a48, 0xc8b898, 'nurse'), 4, 1.2, 0.1, -0.12, 4);
    swim(ray(0.8, 0x4a4238, 0xe8e0d0), 4.2, 2.6, 0.7, -0.22, 1);
    swim(ray(0.6, 0x5a6a72, 0xf0ece4), 4.8, 4.2, 0.3, 0.3, 3.6);
    // she comes round too: her arms before her, her tail behind
    const m = new Kit();
    const [skin, tail, fin, hair] = [0xd89a74, 0x4a2aa0, 0xc03aa0, 0xe0b03a];
    m.add(new THREE.SphereGeometry(1, 12, 8).scale(0.34, 0.15, 0.19), vcMat(0.7), skin, 0.1, 0, 0);
    m.add(new THREE.SphereGeometry(1, 10, 7).scale(0.17, 0.13, 0.2), vcMat(0.6), fin, 0.24, -0.04, 0);
    m.add(new THREE.SphereGeometry(0.12, 10, 8), vcMat(0.7), skin, 0.58, 0.07, 0);
    for (let i = 0; i < 9; i++) log(m, [0.6, 0.14, (i - 4) * 0.025], [0.05 - (i % 3) * 0.12, 0.3 + (i % 4) * 0.04, (i - 4) * 0.08], 0.05, hair, 5, 0.015);
    for (const s of [-1, 1]) { log(m, [0.34, 0.03, s * 0.17], [0.74, -0.08, s * 0.24], 0.045, skin, 6); log(m, [0.74, -0.08, s * 0.24], [1.12, 0.02, s * 0.08], 0.04, skin, 6, 0.03); }
    const spine: [number, number, number][] = [[-0.12, 0, 0.18], [-0.5, -0.04, 0.17], [-0.9, -0.02, 0.13], [-1.25, 0.06, 0.09], [-1.5, 0.14, 0.05]];
    for (let i = 1; i < spine.length; i++) log(m, [spine[i - 1][0], spine[i - 1][1], 0], [spine[i][0], spine[i][1], 0], spine[i - 1][2], i % 2 ? tail : 0x2a6ac0, 10, spine[i][2], 0.3);
    for (const s of [-1, 1]) m.add(new THREE.SphereGeometry(1, 8, 5).scale(0.36, 0.03, 0.15), vcMat(0.4), fin, -1.76, 0.2, s * 0.19, s * 0.55);
    const her = new THREE.Group();
    m.flush(her);
    swim(her, 4.5, 2.9, 1.5, 0.17, 5.4, 0.16);
    const schools = [school(group, x, z, 16, 0.4, 0xf6d01d, 0xffe14a, 2.9, 3.9, 1.8, 4.6, 1, 0.3), school(group, x, z, 13, 0.44, 0x2a6fd8, 0xffe14a, 3.4, 4.6, 1.3, 3.6, -1, 1.4), school(group, x, z, 18, 0.36, 0xd6dde4, 0x8a96a2, 3.6, 5, 2.4, 4.9, 1, 2.2), school(group, x, z, 12, 0.5, 0xf07a2a, 0xffffff, 2.7, 4.2, 1, 2.6, -1, 3.1)];
    return [(t) => {
      schools.forEach((p, i) => { p.rotation.y = [0.16, -0.2, 0.24, -0.13][i] * t; p.position.y = Math.sin(t * 0.6 + i * 1.7) * 0.14; });
      for (const s of rounds) {
        const a = s.w * t + s.ph;
        s.g.position.set(x + Math.cos(a) * s.r0, s.y + Math.sin(a * 1.7) * s.dy * 0.5, z + Math.sin(a) * s.r0);
        s.g.rotation.y = -a - (Math.sign(s.w) * Math.PI) / 2 + Math.sin(t * 2.2 + s.ph) * s.wag;
        s.g.rotation.z = Math.cos(a * 1.7) * 0.12 * Math.sign(s.dy);
      }
    }];
  });
}

// ---------------------------------------------------------------- the hall

const BAR = { x: -952.4, z: 8183.7, w: 9, d: 2.8 };

export function buildSilvertonHall(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = HALL;
  const mid = (PASSAGE.x0 + PASSAGE.x1) / 2;
  roomShell(b, { name: 'Silverton Casino Lobby', ...HALL, open: ['north'], openings: [{ side: 'south', at: mid, width: PASSAGE.x1 - PASSAGE.x0, h: PASSAGE.h }], floor: stained(), tile: 5, wall: TERRA, base: TIMBER, baseH: 0.9, trim: COPPER, ceiling: 0x1c130f, cans: 60, can: 0xffd8a0, lamp: 0xffc48a, power: 17 });
  askewPassage(b, DOOR, { ...PASSAGE, z0: z1 }, { wall: mat(0x7a4a2c, 0.75), floor: mat(0x4a2f22, 0.35), ceiling: mat(0x3a2418, 0.8) });
  // (the hall ends in the north where the floor begins, but for a stretch of wall behind the pictures and the tank)
  const f = new Fitout(b, NAME, [1024, 1280]);
  const logo = f.sheet.add(420, 184, (g, w, hh) => { back(g, w, hh, '#a65a2c'); g.shadowColor = '#5ad0ff'; g.shadowBlur = 16; firs(g, w / 2, hh * 0.42, hh * 0.32, '#8fe0ff'); g.textAlign = 'center'; g.fillStyle = '#a8e8ff'; g.font = `bold ${hh * 0.3}px Georgia, serif`; g.fillText('SILVERTON', w / 2, hh * 0.7, w * 0.92); g.font = `italic bold ${hh * 0.15}px ${SCRIPT}`; g.fillText('Casino • Hotel • Lodge', w / 2, hh * 0.9, w * 0.66); g.shadowBlur = 0; });
  const board = f.sheet.add(150, 200, hours);
  const leather = f.sheet.add(200, 110, tuft);
  const cove = f.sheet.add(420, 124, (g, w, hh) => { back(g, w, hh, '#e8e030'); g.fillStyle = '#189a4a'; g.fillRect(8, 8, w - 16, hh - 16); g.textAlign = 'center'; g.fillStyle = '#8af0ff'; g.font = `bold ${hh * 0.42}px 'Arial Black', Impact, sans-serif`; g.fillText('MERMAID COVE', w / 2, hh * 0.5, w * 0.88); g.fillStyle = '#ffe84a'; g.font = `bold ${hh * 0.19}px Arial`; g.fillText('A R T   G A L L E R Y', w / 2, hh * 0.78, w * 0.7); });
  const art = [0, 1, 2, 3, 4, 5].map((n) => f.sheet.add(n % 3 === 1 ? 200 : 120, 150, mermaid(n)));
  const lounge = f.sheet.add(420, 230, (g, w, hh) => { const s = g.createRadialGradient(w * 0.4, hh * 0.4, 10, w / 2, hh / 2, w * 0.6); s.addColorStop(0, '#2a7aa8'); s.addColorStop(1, '#0c2a4a'); g.fillStyle = s; g.fillRect(0, 0, w, hh); g.textAlign = 'center'; g.fillStyle = '#fff0c4'; g.font = `italic bold ${hh * 0.36}px ${SCRIPT}`; g.fillText('Mermaid', w * 0.5, hh * 0.5, w * 0.76); g.font = `bold ${hh * 0.1}px Arial`; g.fillText('L  O  U  N  G  E', w * 0.5, hh * 0.7, w * 0.6); });
  const word = f.sheet.text(420, 72, 'CASINO', '#ffd890', '#3a2014', SERIF);
  const wall = screens(f, 3, 180, 100);

  tankHouse(b, f, logo, board);
  const gate = gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: mid, width: PASSAGE.x1 - PASSAGE.x0 }, { side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2 }]);
  // (whoever stands in the way in, or before the doors, looks in too)
  gate.maxZ = DOOR.z + 1.2;
  tankSea(b, gate);
  // the wall behind the pictures and the tank
  const edge = TO_CASINO.x + TO_CASINO.half;
  b.box((edge + x1) / 2, 0, z0 + 0.2, x1 - edge, h, 0.4, mat(TERRA, 0.75), true);
  b.box((x0 + TO_CASINO.x - TO_CASINO.half) / 2, 0, z0 + 0.2, TO_CASINO.x - TO_CASINO.half - x0, h, 0.4, mat(TERRA, 0.75), true);
  b.box(TO_CASINO.x, CASINO.h - 0.1, z0 + 0.2, TO_CASINO.half * 2, h - CASINO.h + 0.1, 0.4, mat(TERRA, 0.75));
  f.draw((k, _p, sheet) => {
    const [w0, w1] = [edge, TANK.x - TANK.r - 0.7];
    k.at((w0 + w1) / 2, 0, z0 + 0.42, 0, () => {
      const w = w1 - w0;
      k.box(vcMat(0.6), TIMBER, 0, 0.45, 0.03, w, 0.9, 0.06);
      k.box(vcMat(0.4, 0.4), 0x6a5020, 0, 4.62, 0.1, 4.5, 1.4, 0.2);
      sheet.quad(k, cove, 0, 4.62, 0.21, 4.2, 1.24);
      for (const [i, [u, y, pw, ph]] of ([[-2.7, 3, 0.96, 1.2], [-0.9, 3.05, 1.7, 1.27], [1, 3, 0.96, 1.2], [2.6, 3, 0.96, 1.2], [0.2, 1.62, 1.7, 1.27], [-2.2, 1.6, 0.96, 1.2]] as const).entries()) framed(k, sheet, art[[0, 1, 2, 3, 4, 5][i]], u, y, 0.02, 0, pw, ph, i % 2 ? 0x8a6a30 : 0x4a2c18);
      framed(k, sheet, art[3], 2.3, 1.6, 0.02, 0, 0.96, 1.2, 0x8a6a30);
      for (const u of [-2.4, 0, 2.4]) k.can(u, 5.7, 0.5, 0.09, 0xffe8c0);
    });
  });
  // the prize behind its rope
  const [mx, mz] = [-965.4, 8169.4];
  f.solid(mx - 1.5, mx + 1.3, mz - 0.7, mz + 0.7, 0.9, (k) => {
    k.box(vcMat(0.5), 0x3a241a, mx - 0.1, 0.06, mz, 2.9, 0.12, 1.5);
    k.at(0, 0.12, 0, 0, () => chopper(k, mx - 0.1, mz, 0.12, 0x1a5ae0));
  });
  f.draw((k) => { for (const [px, pz] of [[mx - 1.9, mz + 1.1], [mx + 1.7, mz + 1.1], [mx - 1.9, mz - 1.1]] as const) { k.cyl(vcMat(0.3, 0.7), RIVET, px, 0.48, pz, 0.025, 0.03, 0.96, 8); k.cyl(vcMat(0.3, 0.7), RIVET, px, 0.02, pz, 0.16, 0.18, 0.04, 12); k.add(new THREE.SphereGeometry(0.05, 8, 6), vcMat(0.3, 0.7), RIVET, px, 0.99, pz); } for (const [a, c] of [[[mx - 1.9, mz + 1.1], [mx + 1.7, mz + 1.1]], [[mx - 1.9, mz - 1.1], [mx - 1.9, mz + 1.1]]] as const) for (let i = 0; i < 8; i++) { const at = (t: number): V => [a[0] + (c[0] - a[0]) * t, 0.9 - 1.1 * t * (1 - t), a[1] + (c[1] - a[1]) * t]; log(k, at(i / 8), at((i + 1) / 8), 0.022, 0x7a1a1a, 5); } });

  // ---- the lounge: a bar of dark wood, waves of copper over it, lamps like green shells
  const HINT = 'a blue tide, a rusty anchor, cold cream';
  f.bar(BAR.x, BAR.z, BAR.w, BAR.d, { top: 0x2a1a14, front: 0x5a3420, trim: BRIGHT, stool: 0x3a4a34, glow: 0x2a5aff, bartender: [0x17181c, 0x14586a] }, 'sil-mermaid', 'Mermaid Lounge (Silverton)', HINT, 31);
  b.shopSpots.push({ kind: 'bar', catalog: 'sil-mermaid', position: new THREE.Vector3(BAR.x - BAR.w / 2 + 0.8, 0, BAR.z - BAR.d / 2 - 1.3), end: new THREE.Vector3(BAR.x + BAR.w / 2 - 0.8, 0, BAR.z - BAR.d / 2 - 1.3), radius: 2, label: 'Mermaid Lounge (Silverton)', hint: HINT });
  f.draw((k) => {
    // the ceiling over it comes down in three waves
    for (let q = 0; q < 3; q++) {
      const y = 5.3 + q * 0.62;
      const pts = Array.from({ length: 25 }, (_, i): [number, number] => [-960.4 + i * ((x1 - 0.4 + 960.4) / 24), 8180.7 + q * 0.75 + Math.sin(i * 0.62 + q * 0.9) * (0.8 - q * 0.12)]);
      for (let i = 1; i < pts.length; i++) {
        const [a, c] = [pts[i - 1], pts[i]];
        const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
        const ry = -Math.atan2(c[1] - a[1], c[0] - a[0]);
        k.box(vcMat(0.4, 0.4), [0xb8642e, 0xc87a3c, 0xa8562a][(i + q) % 3], (a[0] + c[0]) / 2, y + 0.3, (a[1] + c[1]) / 2, l + 0.05, 0.62, 0.1, ry);
        k.box(glowMat(), 0xffa050, (a[0] + c[0]) / 2, y + 0.02, (a[1] + c[1]) / 2 + 0.12, l, 0.03, 0.08, ry);
        const g = new THREE.BufferGeometry();
        const w = z1 - 0.4;
        const p = [[a[0], y, a[1]], [c[0], y, c[1]], [c[0], y, w], [a[0], y, w]];
        g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((j) => p[j]), 3)); g.computeVertexNormals();
        if (!q) k.add(g, vcMat(0.6, 0.2), 0x6a3820);
      }
    }
    for (const [i, [lx, ly, lz, s]] of ([[-957.4, 4.2, 8182.4, 0.62], [-954.2, 4.5, 8183.4, 0.74], [-951.4, 4.1, 8182.2, 0.6], [-948.6, 4.4, 8183.6, 0.7], [-946.6, 3.9, 8179.6, 0.56], [-945.8, 4.3, 8175.4, 0.6], [-946.4, 4, 8171, 0.56], [-956.2, 3.8, 8186, 0.5], [-949.6, 3.9, 8186.2, 0.5]] as const).entries()) shell(k, lx, ly, lz, s, i > 3 && i < 7 ? h : 5.3, [0x3ad08a, 0x2ab070, 0x5ae0a0][i % 3]);
  });
  // blue light up the south and the east wall, portholes and a pair of tails between them
  f.draw((k, _p, sheet) => {
    k.at(-952.4, 0, z1 - 0.42, Math.PI, () => {
      ledgeWall(k, -7.8, 7.8, 0.9, 4.6, 0.16, [0x3a3a5c, 0x30406a, 0x4a3a50, 0x2c3458], 5);
      for (const y of [0.98, 4.62]) k.box(glowMat(), 0x3a6aff, 0, y, 0.12, 15.4, 0.05, 0.1);
      for (const u of [-5.6, 5.6]) { k.add(new THREE.CircleGeometry(0.7, 26), glowMat(), 0x1a8ab0, u, 2.7, 0.18); k.add(new THREE.TorusGeometry(0.76, 0.1, 8, 26), vcMat(0.3, 0.6), BRIGHT, u, 2.7, 0.2); for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(1, 10, 6).scale(0.17, 0.42, 0.05), vcMat(0.4, 0.3), 0x2ac0a0, u + s * 0.22, 2.9, 0.24, 0, 0, -s * 0.7); log(k, [u, 2.72, 0.26], [u, 2.1, 0.26], 0.1, 0x2ac0a0, 7, 0.16); }
      for (const [i, u] of [-2.6, 0, 2.6].entries()) tv(k, sheet, wall[i], u, 2.75, 0.24, 1.9, 0);
    });
    // the kidney of blue glass with the name, on two chains
    const s = new THREE.Shape();
    s.moveTo(-1.9, 0.2); s.bezierCurveTo(-1.9, 1, -0.9, 1.05, -0.2, 0.72); s.bezierCurveTo(0.6, 0.4, 0.9, 0.5, 1.4, 0.42); s.bezierCurveTo(2.2, 0.3, 2.2, -0.9, 1.3, -0.96); s.bezierCurveTo(0.6, -1, 0.5, -0.5, -0.3, -0.62); s.bezierCurveTo(-1.2, -0.76, -1.9, -0.6, -1.9, 0.2);
    for (const rot of [0, Math.PI]) {
      const g = new THREE.ShapeGeometry(s, 14);
      const [p, uv] = [g.attributes.position, g.attributes.uv];
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 2.1) / 4.2, (p.getY(i) + 1.05) / 2.1);
      uvTo(g, lounge, sheet.size);
      k.at(-958.6, 3.9, 8180.6, -0.7 + rot, () => k.add(g, sheet.glow(), 0xffffff, 0, 0, 0.06));
    }
    for (const q of [-0.9, 0.9]) log(k, [-958.6 + q * 0.77, 4.5, 8180.6 + q * 0.64], [-958.6 + q * 0.77, h, 8180.6 + q * 0.64], 0.015, IRON, 5);
  });
  for (const [z, taken] of [[8168.8, true], [8173.4, false], [8178, false]] as const) { f.chair(x1 - 1.25, z - 0.95, -Math.PI / 2, 0x4a6a4a, TIMBER, taken); f.chair(x1 - 1.25, z + 0.95, -Math.PI / 2, 0x4a6a4a, TIMBER); f.lowTable(x1 - 1.35, z, 0x5a3420, IRON); }

  f.draw((k, _p, sheet) => k.at(x1 - 0.42, 0, 8173.4, -Math.PI / 2, () => {
    for (const [i, u] of [-4.6, 0, 4.6].entries()) framed(k, sheet, art[[1, 5, 4][i]], u, 2.9, 0.02, 0, i ? (i > 1 ? 2.9 : 1.75) : 2.9, 2.18, 0x8a6a30);
    for (const u of [-2.3, 2.3]) { k.add(new THREE.CircleGeometry(0.5, 24), glowMat(), 0x1a8ab0, u, 3.1, 0.02); k.add(new THREE.TorusGeometry(0.55, 0.08, 8, 24), vcMat(0.3, 0.6), BRIGHT, u, 3.1, 0.05); for (const g of fishParts(0.36)) k.add(g, vcMat(0.5), u > 0 ? 0xf0c030 : 0xe87a3a, u, 3.1, 0.08); }
    k.box(glowMat(), 0x3a6aff, 0, 4.7, 0.08, 14, 0.05, 0.08);
  }));

  // ---- the front desk: tufted leather lit from above, stone piers and two screens behind
  const D = { x: -970.2, z: z1 - 2.1, w: 10 };
  f.desk(D.x, D.z, Math.PI, D.w, { body: DARK, top: 0x17120f, line: 0xffe8c4, back: 0x4a3526, shirt: 0xf4f0e4, vest: 0x2a2a30 }, { text: 'FRONT DESK', sub: 'KEYS  •  MAPS  •  FISH FOOD IS NOT FOR SALE', fg: '#ffe6b4', bg: '#2a1a12', family: SERIF });
  f.draw((k, _p, sheet) => k.at(D.x, 0, D.z, Math.PI, () => {
    for (let i = 0; i < 6; i++) { const u = -D.w / 2 + (i + 0.5) * (D.w / 6); sheet.quad(k, leather, u, 0.62, 0.412, D.w / 6 - 0.05, 0.9, 0, 0xffffff); k.box(vcMat(0.5), DARK, u + D.w / 12, 0.6, 0.41, 0.04, 1, 0.03); }
    k.box(glowMat(), 0xfff2d8, 0, 1.11, 0.45, D.w, 0.03, 0.05);
    for (const u of [-5.2, -2.7, 2.7, 5.2]) k.at(u, 0, -1.34, 0, () => { ledgeWall(k, -0.42, 0.42, 0, 4.6, 0.42, RIVER, Math.round(u + 9)); k.box(glowMat(), 0xffc060, 0, 2.3, 0.5, 0.14, 0.6, 0.1); k.box(vcMat(0.4, 0.5), IRON, 0, 2.3, 0.46, 0.2, 0.72, 0.06); });
    log(k, [-5.8, 4.75, -1.1], [5.8, 4.75, -1.1], 0.24, LOG, 9);
    for (const [i, u] of [-3.9, 3.9].entries()) tv(k, sheet, wall[i], u, 2.6, -1.26, 1.5, 0);
  }));

  // ---- the shop's corner, a canoe over it; the fire beside
  f.shop(x0 + 0.5, 8176.4, Math.PI / 2, 7.6, 3.4, LOG, { text: 'THE OUTPOST', fg: '#ffe6a4', bg: '#1d5c3c', family: SERIF }, 'sil-outpost', 'The Outpost (Silverton)', 'a feather lure, a cap nobody sees, a tin cup');
  f.draw((k) => {
    k.at(x0 + 1.25, 4.6, 8176.4, Math.PI / 2, () => {
      k.add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(2.7, 0.62, 0.52), vcMat(0.4), 0x2a6a48);
      k.add(new THREE.TorusGeometry(1, 0.035, 5, 28).rotateX(Math.PI / 2).scale(2.7, 1, 0.52), vcMat(0.5), HONEY);
      for (const u of [-1.3, 0, 1.3]) k.box(vcMat(0.5), HONEY, u, -0.02, 0, 0.18, 0.04, 0.9);
      for (const u of [-1.7, 1.7]) log(k, [u, 0.02, 0], [u, 3.1, 0], 0.014, IRON, 4);
    });
    for (const z of [8172.2, 8180.6]) { log(k, [x0 + 0.85, 0, z], [x0 + 0.85, h, z], 0.27, HONEY, 10); k.box(vcMat(0.5, 0.5), IRON, x0 + 0.85, 0.12, z, 0.7, 0.24, 0.7); }
    log(k, [x0 + 0.85, 3.8, 8172.2], [x0 + 0.85, 3.8, 8180.6], 0.24, HONEY, 9);
  });
  f.solid(x0 + 0.4, x0 + 1.5, 8167, 8171, 3, (k) => k.at(x0 + 0.42, 0, 8169, Math.PI / 2, () => {
    ledgeWall(k, -2, -0.85, 0, 7.6, 1, STONES, 3); ledgeWall(k, 0.85, 2, 0, 7.6, 1, STONES, 4); ledgeWall(k, -0.85, 0.85, 1.7, 7.6, 1, STONES, 6);
    k.box(vcMat(0.95), 0x120c08, 0, 0.85, 0.2, 1.7, 1.7, 0.4);
    k.box(vcMat(0.9), 0x5a4a40, 0, 0.14, 0.6, 4.2, 0.28, 1.1);
    log(k, [-2.2, 1.9, 1.05], [2.2, 1.9, 1.05], 0.16, HONEY, 9);
    for (let i = 0; i < 3; i++) log(k, [-0.55, 0.4 + (i > 1 ? 0.2 : 0), 0.55 + (i % 2) * 0.24], [0.55, 0.4 + (i > 1 ? 0.2 : 0), 0.6 + (i % 2) * 0.2], 0.09, 0x3a2416, 7);
    for (let i = 0; i < 12; i++) k.add(new THREE.ConeGeometry(0.09 + (i % 3) * 0.03, 0.4 + pick(i, 1, 3) * 0.55, 5), glowMat(), [0xff7a1a, 0xffc04a, 0xff5a10][i % 3], -0.5 + i * 0.09, 0.68 + pick(i, 1, 3) * 0.2, 0.55 + (i % 3) * 0.08);
  }));
  b.light(0xff8a3a, 6, 9, x0 + 2.4, 1.4, 8169, 0.9);
  b.light(0x4ac8f0, 15, 20, TANK.x - 4.6, 3, TANK.z + TANK.r + 2.6, 0.9);

  // ---- the way in: stone piers, a truss of logs, lanterns; the way on
  f.draw((k, _p, sheet) => {
    for (const x of [PASSAGE.x0 - 0.75, PASSAGE.x1 + 0.75]) k.at(x, 0, z1 - 0.42, Math.PI, () => { ledgeWall(k, -0.5, 0.5, 0, 2.1, 0.5, STONES, Math.round(x)); log(k, [0, 2.1, 0.3], [0, 4.2, 0.3], 0.24, HONEY, 9); lamp(k, 0, 2.6, 0.66, 1.2); });
    log(k, [PASSAGE.x0 - 1.7, 4.3, z1 - 0.72], [PASSAGE.x1 + 1.7, 4.3, z1 - 0.72], 0.27, HONEY, 9);
    for (const s of [-1, 1]) log(k, [mid + s * 2.9, 4.4, z1 - 0.72], [mid, 5.9, z1 - 0.72], 0.2, HONEY, 8);
    log(k, [mid, 4.4, z1 - 0.72], [mid, 5.8, z1 - 0.72], 0.14, HONEY, 7);
    // (a mat of wool where it is wet in January)
    floorRect(k, vcMat(0.95), PASSAGE.x0 + 0.1, PASSAGE.x1 - 0.1, z1 - 1.8, doorLine(DOOR, PASSAGE.x0) - 0.6, 0.034, 3, 0x5a1c16);
    k.at(TO_CASINO.x, 0, z0 + 0.5, 0, () => {
      log(k, [-6.2, 5.2, 0], [6.2, 5.2, 0], 0.3, LOG, 9);
      for (const s of [-1, 1]) { log(k, [s * 5.7, 0, 0.1], [s * 5.7, 5.1, 0.1], 0.3, LOG, 9); log(k, [s * 5.7, 3.9, 0.1], [s * 4.3, 5.1, 0.1], 0.15, LOG, 7); log(k, [s * 6, 5.3, 0], [0, 7.3, 0], 0.22, LOG, 8); k.box(vcMat(0.5, 0.5), IRON, s * 5.7, 0.14, 0.1, 0.76, 0.28, 0.76); }
      k.box(vcMat(0.5), 0x3a2014, 0, 5.98, 0.02, 4.1, 0.86, 0.14);
      for (const r of [0, Math.PI]) k.at(0, 0, 0.02, r, () => sheet.quad(k, word, 0, 5.98, 0.08, 3.9, 0.68));
      log(k, [0, 6.4, 0], [0, 7.2, 0], 0.14, LOG, 7);
    });
    for (const s of [-1, 1]) b.collider(TO_CASINO.x + s * 5.7 - 0.36, TO_CASINO.x + s * 5.7 + 0.36, z0 + 0.24, z0 + 0.96, 0, 5, true);
    for (const [lx, lz] of [[-981, 8181], [-974, 8177], [-974, 8182.4], [-967, 8180.6], [-981, 8172]] as const) amberBowl(k, lx, 5.1, lz, 0.95, h);
    for (let i = 0; i < 24; i++) { const [px, pz] = [x0 + 1.6 + (i % 6) * 3.3, z0 + 2 + Math.floor(i / 6) * 5.6]; k.can(px, h - 0.02, pz, 0.09, i % 3 ? 0xffe0b0 : 0xd8e8ff); }
  });
  idlers(f, [[-963.9, 8177.4, 1.2, 0x2a5ad8], [-963.2, 8178.3, 1.1, 0xd83a3a], [-958.4, 8180, 2.8, 0xf2f2f2], [-965.2, 8174.6, 1.5, 0x2a9a5a], [-954.2, 8180.3, 3.1, 0xe8a02a], [-968, 8184.2, 0.1, 0x8a3ad8]]);
  f.finish('silverton-hall', gate);
}
type V = [number, number, number];

// ---------------------------------------------------------------- the floor

const [PIT0, PIT1] = [-981.8, -988.2];
const ROWS = [8150.4, 8143.8, 8130.6];
const FLARE = { x: -985, z: 8117.4, w: 11, d: 4.4 };
const BOOK = { z0: 8105, z1: 8123 };
const GRILL = { z: 8111.4 };

export function buildSilvertonCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, NAME, [1024, 1280]);
  const px = screens(f, 5);
  const grove = f.sheet.add(470, 150, glowWord('Shady Grove', '#eaffc0', '#6ae03a', '#3a1c22', SCRIPT, 96, -0.06));
  const grill = f.sheet.add(440, 92, glowWord('SUNDANCE GRILL', '#ffe8b0', '#ff9a2a', '#2c1a12', SERIF, 46));
  const flare = f.sheet.add(300, 92, glowWord('Flare', '#ffffff', '#b04aff', '#16101e', SCRIPT, 66));
  const book = f.sheet.text(440, 70, 'RACE & SPORTS', '#ffe6a4', '#1c1612', SERIF);

  const HINT = 'a purple flare, bourbon on one rock, coffee';
  f.bar(FLARE.x, FLARE.z, FLARE.w, FLARE.d, { top: 0x5a5650, front: 0x3a2a24, trim: 0xc8ccd0, stool: 0xd0c8b8, glow: 0x8a5aff, bartender: [0x17181c, 0x4a2a6a] }, 'sil-flare', 'Flare Bar (Silverton)', HINT, 41);
  b.shopSpots.push({ kind: 'bar', catalog: 'sil-flare', position: new THREE.Vector3(FLARE.x - FLARE.w / 2 + 1, 0, FLARE.z - FLARE.d / 2 - 1.3), end: new THREE.Vector3(FLARE.x + FLARE.w / 2 - 1, 0, FLARE.z - FLARE.d / 2 - 1.3), radius: 2, label: 'Flare Bar (Silverton)', hint: HINT });
  f.food(x1 - 1.06, GRILL.z, -Math.PI / 2, 9.4, 3.7, 0x4a2a18, { text: 'SUNDANCE GRILL', fg: '#ffe8b0', bg: '#2c1a12', family: SERIF, sub: 'STEAK AND EGGS  •  PANCAKES  •  CHOWDER' }, 'sil-sundance', 'Sundance Grill (Silverton)', 'steak and eggs, lumberjack pancakes, chowder', 0xffb860, [0xe0b070, 0x8a4a2a], { shirt: 0xf4f0e4, vest: 0x8c3a1c });
  windows(f, x0 + 0.46, 8128.2, Math.PI / 2, 7.6, { wood: TIMBER, top: 0x2a1e18, trim: BRIGHT, glow: 0xffc070, shirt: 0xf4f0e4, vest: 0x2a2a30 }, { text: 'RACE & SPORTS', sub: 'BETS AND TICKETS', fg: '#ffe6a4', bg: '#1c1612' }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.4);

  buildCasinoFloor(b, {
    id: 'silverton',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'west', at: TO_GROVE.z, width: TO_GROVE.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.2, trim: LOG, cove: 0xffb870, wainscot: TIMBER, upperWall: 0x74351e, seat: 0x7a5030, slotThemes: [3, 0, 6, 1, 4, 2],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.6,
      wallFixtures: [{ kind: 'cage', side: 'north', u: -984, w: 10 }, { kind: 'atm', side: 'north', u: -974.8 }],
      paths: [[TO_CASINO.x - 2.6, TO_CASINO.x + 2.6, z0 + 5, z1 - 0.6], [x0 + 0.6, TO_CASINO.x + 2, TO_GROVE.z - 3, TO_GROVE.z + 3], [x0 + 12, x1 - 5.6, z0 + 2, z0 + 6.6], [x1 - 6, x1 - 2.4, GRILL.z - 5, GRILL.z + 6]],
      keepOut: [[PIT1 - 4, PIT0 + 3.4, 8127, 8153.8], [FLARE.x - 7, FLARE.x + 7, FLARE.z - 5, FLARE.z + 5], [x1 - 6.4, x1, GRILL.z - 5.4, GRILL.z + 5.4], [x0, x0 + 14.4, z0, BOOK.z1 + 1], [x0, x0 + 4.8, 8123.4, TO_GROVE.z + 4.6]],
    },
    carpet: ['#7a2c1a', '#c98a2c', '#2a1712'],
    carpetMap: { map: agate().map!.clone(), metres: 5 },
    wall: 0x74351e,
    ceiling: 0x17100c,
    light: 0xffb878,
    lamp: 32,
    slots: { accent: '#ff9a3a', topper: 0xd08040, rows: [] },
    slotLabel: 'Silverton Slots',
    tables: ROWS.flatMap((z, i) => [
      { game: i === 1 ? 'craps' : 'blackjack', x: PIT0, z, rot: Math.PI / 2, label: i === 1 ? 'Silverton Craps' : 'Silverton Blackjack' },
      { game: i === 1 ? 'blackjack' : i === 2 ? 'roulette' : 'blackjack', x: PIT1, z, rot: -Math.PI / 2, label: i === 2 ? 'Silverton Roulette' : 'Silverton Blackjack' },
    ] as const),
    felt: 0x4a3a78,
    guard: { kick: [DOOR.x + DOOR.out[0] * 2.2, DOOR.z + DOOR.out[1] * 2.2] },
    pickups: [{ x: x1 - 5, y: 0.35, z: GRILL.z + 6.4, amount: 5, label: 'Sundance Pack' }],
    tourists: [
      { pts: [[TO_CASINO.x, z1 - 2], [TO_CASINO.x, 8126], [TO_CASINO.x, 8110], [TO_CASINO.x - 2, 8108.4], [TO_CASINO.x, 8126]], prop: 'yard-drink' },
      { pts: [[TO_CASINO.x, 8137], [x0 + 3, 8137], [TO_CASINO.x, 8137], [TO_CASINO.x, 8158]], prop: 'bag' },
    ],
  });

  // ---- overhead: timber across the dark, bowls of amber glass, small lamps
  const cx = (x0 + x1) / 2;
  const half = (x1 - x0) / 2 - 0.7;
  const N = 8;
  for (let i = 0; i < N; i++) f.draw((k) => {
    const z = z0 + 3.6 + (i * (z1 - z0 - 7.2)) / (N - 1);
    k.at(cx, 0, z, 0, () => roomTruss(k, half, 5.25, 6.5, 0.17, i % 2 ? TIMBER : 0x583a26, 10));
    if (i < N - 1) for (const u of [-14.4, -4.8, 4.8, 14.4]) { log(k, [cx + u, 6.5, z], [cx + u, 6.5, z + (z1 - z0 - 7.2) / (N - 1)], 0.11, TIMBER, 6); for (const q of [0.25, 0.75]) k.can(cx + u + 2.4, h - 0.26, z + (q * (z1 - z0 - 7.2)) / (N - 1), 0.1, (i + (q > 0.5 ? 1 : 0)) % 3 ? 0xffe2b4 : 0xb8f0c0); }
  });
  f.draw((k) => { for (const [lx, lz, s] of [...ROWS.map((z) => [(PIT0 + PIT1) / 2, z, 1.25] as const), [(PIT0 + PIT1) / 2, 8137.2, 1.25], [TO_CASINO.x, 8160, 1.1], [TO_CASINO.x, 8126.6, 1.1], [-998, 8158, 1], [-998, 8146.6, 1], [-969.6, 8152, 1], [-969.6, 8140, 1], [-969.6, 8128, 1], [-1000, 8137, 1.1], [-970.6, 8118.6, 1]] as const) amberBowl(k, lx, 4.7, lz, s, h - 0.2); });

  // ---- the bar's own sky: rows of discs, violet, blue and rose, between fins of pale cloth
  f.draw((k, _p, sheet) => {
    const [nx, nz] = [13, 6];
    for (let j = 0; j < nz; j++) {
      const z = FLARE.z - 3 + (j * 6) / (nz - 1);
      const y = 3.75 + 0.75 * Math.cos(((j - (nz - 1) / 2) / nz) * 2.6);
      for (let i = 0; i < nx; i++) {
        const x = FLARE.x - 6.2 + (i * 12.4) / (nx - 1) + (j % 2 ? 0.24 : -0.24);
        const c = [0x7a4aff, 0x2a7aff, 0xe04ac0, 0x2ab0ff, 0x9a3ae0][(i * 3 + j * 2) % 5];
        k.add(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 18), glowMat(), c, x, y + 0.04 * Math.sin(i), z, 0, 0.5 - j * 0.2);
        k.add(new THREE.TorusGeometry(0.34, 0.03, 5, 18).rotateX(Math.PI / 2), vcMat(0.3, 0.6), 0x2a2830, x, y + 0.04 * Math.sin(i), z, 0, 0.5 - j * 0.2);
        k.box(vcMat(0.8), 0xe8e0d0, x + 0.5, y + 0.32, z, 0.03, 0.66, 0.95);
      }
    }
    for (const s of [-1, 1]) { k.at(FLARE.x, 4.5, FLARE.z + s * 3.9, s > 0 ? 0 : Math.PI, () => { k.box(vcMat(0.5), 0x17121e, 0, 0, 0, 3.3, 1, 0.14); sheet.quad(k, flare, 0, 0, 0.08, 3.1, 0.86); for (const u of [-1.4, 1.4]) log(k, [u, 0.5, 0], [u, 2.2, 0], 0.014, IRON, 4); }); }
    floorRect(k, stained(), FLARE.x - 7, FLARE.x + 7, FLARE.z - 4.7, FLARE.z + 4.7, 0.036, 5, 0xc8c0c4);
  });
  b.light(0x8a5aff, 9, 13, FLARE.x, 3.2, FLARE.z, 0.9);

  // ---- the sports book: one long picture over rows of desks
  const mz = (BOOK.z0 + BOOK.z1) / 2;
  f.draw((k, _p, sheet) => k.at(x0 + 0.7, 0, mz, Math.PI / 2, () => {
    k.box(vcMat(0.5), 0x120e0c, 0, 2.95, 0.04, 17.4, 3.1, 0.1);
    for (let i = 0; i < 4; i++) sheet.quad(k, px[i], -6.3 + i * 4.2, 3.1, 0.1, 4.16, 2.34);
    for (let i = 0; i < 8; i++) tv(k, sheet, px[(i * 2 + 1) % 5], -7.4 + i * 2.1, 1.62, 0.1, 0.98, 0);
    k.box(glowMat(), 0xffa850, 0, 1.16, 0.09, 17.4, 0.03, 0.05);
    sheet.quad(k, book, 0, 4.76, 0.12, 4.4, 0.7);
    k.box(vcMat(0.6), TIMBER, 0, 0.56, 0.05, 17.4, 1.1, 0.1);
  }));
  for (const [i, x] of [x0 + 5, x0 + 8.6].entries()) for (const [j, z] of [8107.4, 8111.6, 8115.8, 8120].entries()) patioTable(f, x + (j % 2) * 0.5, z, 0x7a3a20, 0x4a3020, IRON, (i * 2 + j) % 3);
  void deskRow;

  // ---- the walls: logs up to the ceiling, stone at their feet, the way to the grove
  f.draw((k, _p, sheet) => {
    for (const z of [8108, 8118, 8128, 8138, 8148, 8158]) { log(k, [x1 - 0.86, 0, z], [x1 - 0.86, h - 0.3, z], 0.24, LOG, 9); k.at(x1 - 0.64, 0, z, -Math.PI / 2, () => ledgeWall(k, -0.55, 0.55, 0, 1.3, 0.56, STONES, z)); }
    for (const z of [8146, 8155]) { log(k, [x0 + 0.86, 0, z], [x0 + 0.86, h - 0.3, z], 0.24, LOG, 9); k.at(x0 + 0.64, 0, z, Math.PI / 2, () => ledgeWall(k, -0.55, 0.55, 0, 1.3, 0.56, STONES, z)); }
    k.at(x0 + 0.8, 0, TO_GROVE.z, Math.PI / 2, () => {
      for (const s of [-1, 1]) { log(k, [s * 4.35, 0, 0.1], [s * 4.35, 4.1, 0.1], 0.28, HONEY, 9); }
      log(k, [-5, 4.2, 0.1], [5, 4.2, 0.1], 0.28, HONEY, 9);
      k.box(vcMat(0.6), 0x3a1c22, 0, 5.1, 0.1, 5.2, 1.66, 0.12, 0, 0, 0.03);
      sheet.quad(k, grove, 0, 5.1, 0.18, 4.9, 1.54);
    });
    for (const s of [-1, 1]) b.collider(x0 + 0.6, x0 + 1.24, TO_GROVE.z + s * 4.35 - 0.32, TO_GROVE.z + s * 4.35 + 0.32, 0, 4, true);
    k.at(x1 - 3, 4.5, GRILL.z, -Math.PI / 2, () => { k.box(vcMat(0.5), 0x2c1a12, 0, 0, 0, 4.9, 1.06, 0.14); sheet.quad(k, grill, 0, 0, 0.08, 4.7, 0.96); for (const u of [-2, 2]) log(k, [u, 0.5, 0], [u, 2.2, 0], 0.014, IRON, 4); });
  });
  for (const z of [8108, 8118, 8128, 8138, 8148, 8158]) b.collider(x1 - 1.2, x1 - 0.6, z - 0.55, z + 0.55, 0, 3, true);
  for (const z of [8146, 8155]) b.collider(x0 + 0.6, x0 + 1.2, z - 0.55, z + 0.55, 0, 3, true);
  wayBoard(f, TO_CASINO.x, 4.1, 8139.4, 0, 4.2, ['←  SHADY GROVE', 'FLARE BAR   SUNDANCE GRILL  ↑'], 5.2, { wood: TIMBER, fg: '#ffe6a4', bg: '#3a2014' });
  idlers(f, [[-978, 8146.8, -1.4, 0xe8a02a], [-977.6, 8134.6, 2.8, 0x8a3ad8], [-992.4, 8147, 1.5, 0x2a9a5a], [-990.6, 8122.6, 2.9, 0x2a5ad8]]);
  f.finish('silverton', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2 }, { side: 'west', at: TO_GROVE.z, width: TO_GROVE.half * 2 }]));
}

// ---------------------------------------------------------------- the Shady Grove

const TRAILER = { x: -1024.5, z: 8126.2, l: 9.4 };
const GBAR = { x: -1024, z: 8145.2, w: 11, d: 2.6 };
const POOL = [[-1018.4, 8138.4], [-1028.6, 8138.4]] as const;

export function buildSilvertonGrove(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = GROVE;
  roomShell(b, { name: 'Shady Grove Lounge', ...GROVE, open: ['east'], floor: planks(), tile: 4.4, wall: 0x8e5a30, base: 0x5a3420, baseH: 1, trim: HONEY, ceiling: 0x2a1c14, cans: 60, can: 0xffd8a0, lamp: 0xffcf94, power: 19 });
  const f = new Fitout(b, NAME, [1024, 768]);
  const px = screens(f, 4);
  const name = f.sheet.add(470, 150, glowWord('Shady Grove', '#eaffc0', '#6ae03a', '#3a1c22', SCRIPT, 96, -0.06));
  const menu = f.sheet.add(250, 120, (g, w, hh) => { const s = g.createLinearGradient(0, 0, 0, hh); s.addColorStop(0, '#ffd070'); s.addColorStop(1, '#e08a2a'); g.fillStyle = s; g.fillRect(0, 0, w, hh); g.fillStyle = '#6a3414'; for (let i = 0; i < 9; i++) { g.fillRect(14 + i * 26, hh * 0.5 - (i % 3) * 7, 12, hh * 0.32 + (i % 3) * 7); g.beginPath(); g.arc(20 + i * 26, hh * 0.5 - (i % 3) * 7, 6, 0, 7); g.fill(); } g.fillRect(0, hh * 0.82, w, 5); });
  const slate = f.sheet.add(180, 130, (g, w, hh) => { back(g, w, hh, '#20241f'); g.strokeStyle = '#8a5a34'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, hh - 8); g.fillStyle = '#f4f0dc'; g.textAlign = 'center'; g.font = `bold 21px ${SCRIPT}`; for (const [i, t] of ['Chili Dog', 'Trout Tacos', 'S’more in a Skillet', 'Lemonade, strong'].entries()) g.fillText(t, w / 2, 36 + i * 25, w * 0.84); });
  const plate = f.sheet.text(260, 44, 'GET YOUR GROVE ON', '#2a2a2a', '#e8f0d8', "'Arial Black', Impact, sans-serif");

  // ---- the trailer: silver, round at both ends, an awning over its counter
  const T = TRAILER;
  b.collider(T.x - T.l / 2, T.x + T.l / 2, T.z - 1.3, T.z + 1.3, 0, 3, true);
  f.solid(T.x - 3.4, T.x + 1.2, T.z + 1.9, T.z + 2.5, 1.1, (k) => {
    k.box(vcMat(0.6), HONEY, T.x - 1.1, 1.04, T.z + 2.2, 4.8, 0.08, 0.74);
    for (let i = 0; i < 18; i++) log(k, [T.x - 3.3 + i * 0.26, 0, T.z + 2.36], [T.x - 3.3 + i * 0.26, 1, T.z + 2.36], 0.12, [0x7a4e2c, 0x8a5a34, 0x6e4426][i % 3], 7);
    for (let i = 0; i < 4; i++) { k.cyl(vcMat(0.4), 0xd83a2a, T.x - 3 + i * 0.13, 1.18, T.z + 2.1, 0.035, 0.035, 0.2, 8); }
    k.cyl(vcMat(0.4), 0x9ad8f0, T.x + 0.7, 1.24, T.z + 2.2, 0.12, 0.1, 0.32, 10); k.cyl(vcMat(0.5), 0xf0d060, T.x + 0.7, 1.2, T.z + 2.2, 0.1, 0.09, 0.22, 10);
  });
  // (the counter's ends close the gap behind it: nobody walks through the cook)
  for (const x of [T.x - 3.3, T.x + 1.1]) b.collider(x - 0.1, x + 0.1, T.z + 1.3, T.z + 1.9, 0, 1.1, true);
  b.shopSpots.push({ kind: 'store', catalog: 'sil-shady', position: new THREE.Vector3(T.x - 2.6, 0, T.z + 3.6), end: new THREE.Vector3(T.x + 0.4, 0, T.z + 3.6), radius: 1.9, label: 'The Trailer at the Shady Grove', hint: 'a campfire chili dog, trout tacos, a s’more in a skillet' });
  f.draw((k, ppl, sheet) => {
    const steel = vcMat(0.22, 0.75);
    const r = 1.22;
    k.at(T.x, 0, T.z, 0, () => {
      const hull = new THREE.CapsuleGeometry(r, T.l - 2 * r, 8, 22).rotateZ(Math.PI / 2);
      k.add(hull, steel, 0xc4c8cc, 0, 1.66, 0);
      k.box(steel, 0xb0b4b8, 0, 0.9, 0, T.l - 2 * r, 0.9, r * 1.94);
      for (let i = 0; i <= 8; i++) k.add(new THREE.TorusGeometry(r + 0.006, 0.014, 4, 30).rotateY(Math.PI / 2), vcMat(0.3, 0.7), 0x8a8e94, -T.l / 2 + r + (i * (T.l - 2 * r)) / 8, 1.66, 0);
      for (const y of [1.1, 2.2]) k.box(vcMat(0.3, 0.7), 0x9a9ea4, 0, y, r * (y > 2 ? 0.9 : 0.98), T.l - 2 * r, 0.03, 0.03);
      for (const u of [-0.4, 0.5]) for (const s of [-1, 1]) { k.cyl(vcMat(0.8), 0x18181a, u + 1.6, 0.34, s * 1.02, 0.34, 0.34, 0.2, 16, 0, Math.PI / 2); k.cyl(steel, 0xd8dce0, u + 1.6, 0.34, s * 1.13, 0.17, 0.17, 0.02, 12, 0, Math.PI / 2); }
      // the window, its awning, the boards beside it
      k.box(vcMat(0.4, 0.5), 0x6a6e74, -1.1, 1.72, r + 0.01, 4.3, 1.16, 0.06);
      for (const u of [-2.05, -0.1]) sheet.quad(k, menu, u, 1.72, r + 0.05, 1.86, 0.98);
      for (let i = 0; i < 12; i++) k.box(vcMat(0.8), i % 2 ? 0xf4ecd8 : 0xc8402c, -3.2 + (i + 0.5) * 0.37, 2.46, r + 0.62, 0.37, 0.03, 1.36, 0, 0.26);
      for (const u of [-3.2, 1.2]) log(k, [u, 2.28, r + 1.22], [u, 1.24, r + 0.06], 0.018, 0x8a8e94, 5);
      sheet.quad(k, slate, 2.35, 1.86, r + 0.03, 1.1, 0.8);
      // a round lamp at each end, a sign on its roof
      for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.09, 8, 6), glowMat(), s > 0 ? 0xff4a3a : 0xffe8b0, s * (T.l / 2 - 0.12), 1.3, 0.7);
      k.box(vcMat(0.5), 0xe8f0d8, -1.1, 3.16, 0.5, 3.1, 0.6, 0.1);
      sheet.quad(k, plate, -1.1, 3.16, 0.56, 3, 0.5);
    });
    ppl.standing.push({ x: T.x - 1.6, z: T.z + 1.58, rot: 0, shirt: 0xf4f0e4, vest: 0x3a6a3a });
    // turf and a pair of plastic birds before its shut door
    k.box(vcMat(0.95), 0x4a8a3a, T.x + 3.2, 0.045, T.z + 1.9, 2.3, 0.03, 1);
    for (const s of [0, 0.7]) { log(k, [T.x + 2.8 + s, 0, T.z + 2 + s * 0.3], [T.x + 2.8 + s, 0.62, T.z + 2 + s * 0.3], 0.012, 0x2a2a2a, 4); k.add(new THREE.SphereGeometry(1, 8, 6).scale(0.2, 0.12, 0.1), vcMat(0.6), 0xf07aa0, T.x + 2.8 + s, 0.72, T.z + 2 + s * 0.3); log(k, [T.x + 2.94 + s, 0.76, T.z + 2 + s * 0.3], [T.x + 3.02 + s, 1.06, T.z + 2 + s * 0.3], 0.02, 0xf07aa0, 5); k.add(new THREE.SphereGeometry(0.045, 6, 5), vcMat(0.6), 0xf07aa0, T.x + 3.04 + s, 1.08, T.z + 2 + s * 0.3); }
  });
  b.zone('Shady Grove Trailer (Lounge)', T.x - 4.6, T.x + 4.6, T.z + 1.3, T.z + 4.6);

  // ---- the bar of split logs, two tables of whole ones
  const HINT = 'moonshine lemonade, a root beer float, a chili dog';
  f.bar(GBAR.x, GBAR.z, GBAR.w, GBAR.d, { top: 0x8a5a34, front: 0x5e3a22, trim: HONEY, stool: 0x9a6a3c, glow: 0xffb050, bartender: [0x3a6a3a, 0x2a1c14] }, 'sil-shady', 'Shady Grove Bar (Silverton)', HINT, 51);
  b.shopSpots.push({ kind: 'bar', catalog: 'sil-shady', position: new THREE.Vector3(GBAR.x - GBAR.w / 2 + 0.8, 0, GBAR.z - GBAR.d / 2 - 1.3), end: new THREE.Vector3(GBAR.x + GBAR.w / 2 - 0.8, 0, GBAR.z - GBAR.d / 2 - 1.3), radius: 1.9, label: 'Shady Grove Bar (Silverton)', hint: HINT });
  for (const [i, [x, z]] of POOL.entries()) {
    f.solid(x - 1.42, x + 1.42, z - 0.82, z + 0.82, 0.86, (k) => {
      k.box(vcMat(0.9), i ? 0x8a2a1c : 0x9a5a2a, x, 0.8, z, 2.36, 0.06, 1.16);
      for (const s of [-1, 1]) { log(k, [x - 1.45, 0.8, z + s * 0.72], [x + 1.45, 0.8, z + s * 0.72], 0.13, HONEY, 9); log(k, [x + s * 1.3, 0.8, z - 0.84], [x + s * 1.3, 0.8, z + 0.84], 0.13, HONEY, 9); for (const t of [-1, 1]) { log(k, [x + s * 1.02, 0, z + t * 0.5], [x + s * 1.02, 0.74, z + t * 0.5], 0.17, LOG, 9); k.cyl(vcMat(0.8), 0x16120e, x + s * 1.14, 0.838, z + t * 0.56, 0.07, 0.07, 0.012, 10); } }
      log(k, [x - 1, 0.36, z], [x + 1, 0.36, z], 0.1, LOG, 7);
      for (let q = 0; q < 9; q++) k.add(new THREE.SphereGeometry(0.036, 8, 6), vcMat(0.2), [0xf4f0e4, 0xffc02a, 0x2a5ae0, 0xd8342a, 0x7a3aa0, 0xff7a2a, 0x1c8a4a, 0x16161a, 0xb0502a][q], x - 0.8 + ((q * 13 + i * 5) % 11) * 0.16, 0.866, z - 0.4 + ((q * 7 + i * 3) % 8) * 0.11);
      log(k, [x - 0.2, 0.9, z + 0.3], [x + 1.2, 0.94, z - 0.2], 0.014, 0xd8b070, 6);
      // the lamp over it: a wagon's yoke with three shades
      log(k, [x - 0.95, 2.5, z], [x + 0.95, 2.5, z], 0.07, LOG, 8);
      for (const u of [-0.7, 0, 0.7]) { k.add(new THREE.ConeGeometry(0.24, 0.24, 12, 1, true), vcMat(0.4), 0x2a6a4a, x + u, 2.28, z); k.cyl(glowMat(), 0xffeec0, x + u, 2.2, z, 0.12, 0.12, 0.02, 10); }
      for (const u of [-0.9, 0.9]) log(k, [x + u, 2.55, z], [x + u, h, z], 0.012, IRON, 4);
    });
    fixtureSpot(b, { catalog: 'sil-games', label: `Log Pool Table ${i + 1}`, hint: 'five dollars on the rail', x: x - 0.8, z: z - 1.5, ex: x + 0.8, ez: z - 1.5, radius: 1.5 });
  }

  // ---- trees on pillars of river stones by the way in, two more in the corners, bulbs between them, logs under the ceiling
  const TREES = [[x1 - 1.6, TO_GROVE.z - 5.4, 1.5], [x1 - 1.6, TO_GROVE.z + 5.4, 1.5], [x0 + 2.4, 8131.4, 1.1], [x0 + 2.4, 8141.4, 1.1]] as const;
  for (const [i, [x, z, y]] of TREES.entries()) f.solid(x - 0.72, x + 0.72, z - 0.72, z + 0.72, y + 1, (k) => { riverStones(k, x, z, 0.66, y, RIVER, i + 2); bareTree(k, x, y, z, h - 0.15, 0.24, [0xa89a88, 0x9c8e7c][i % 2], i + 1.3); });
  f.draw((k) => {
    for (const x of [-1012, -1018.4, -1024.8, -1031.2]) log(k, [x, h - 0.34, z0 + 0.4], [x, h - 0.34, z1 - 0.4], 0.16, LOG, 7);
    const line = (a: V, c: V, n: number, sag: number, seed: number): void => { const at = (t: number): V => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; for (let i = 0; i < n; i++) { log(k, at(i / n), at((i + 1) / n), 0.008, 0x1a1a14, 3); const p = at((i + 0.5) / n); k.add(new THREE.SphereGeometry(0.05, 7, 5), glowMat(), (i + seed) % 5 ? 0xffe0a0 : 0xffb050, p[0], p[1] - 0.07, p[2]); } };
    const Y = 4.5;
    for (const [i, [a, c]] of ([[0, 1], [0, 2], [1, 3], [2, 3], [0, 3], [1, 2]] as const).entries()) line([TREES[a][0], Y, TREES[a][1]], [TREES[c][0], Y, TREES[c][1]], a + c === 1 || a + c === 5 ? 12 : 28, 0.7, i);
  });
  // screens that lean off the back wall in frames of bark, a wall of stone under them
  f.draw((k, _p, sheet) => k.at(x0 + 0.42, 0, 8137, Math.PI / 2, () => {
    ledgeWall(k, -3.4, 3.4, 0, 4.9, 0.34, RIVER, 12);
    for (let i = 0; i < 6; i++) { const [u, y] = [-2.2 + (i % 3) * 2.2, i < 3 ? 2.2 : 3.6]; k.at(u, y, 0.62, (i % 3 - 1) * -0.18, () => { k.box(vcMat(0.7), 0x5e3a22, 0, 0, -0.06, 2, 1.26, 0.1, 0, 0.14); tv(k, sheet, px[i % 4], 0, 0, 0.02, 1.7, 0); }); }
    k.box(vcMat(0.6), HONEY, 0, 0.52, 0.5, 5.6, 0.1, 0.5);
    for (const u of [-2.4, 0, 2.4]) log(k, [u, 0, 0.5], [u, 0.5, 0.5], 0.13, LOG, 7);
  }));
  f.solid(x0 + 0.4, x0 + 1.25, 8133.6, 8140.4, 0.57);
  for (const u of [-1.8, 0, 1.8]) b.seat({ kind: 'bench', x: x0 + 0.95, y: 0, z: 8137 + u, h: 0.57, yaw: Math.PI / 2, furniture: true, reach: 1.6 });
  // the name over the way in, seen from inside too
  f.draw((k, _p, sheet) => k.at(x1 - 0.4, 4.7, TO_GROVE.z, -Math.PI / 2, () => { k.box(vcMat(0.6), 0x3a1c22, 0, 0, 0, 4.6, 1.5, 0.12); sheet.quad(k, name, 0, 0, 0.08, 4.4, 1.4); }));
  for (const [i, [x, z]] of ([[-1011.2, 8128.4], [-1034.2, 8147.2], [-1014.6, 8133.4], [-1033.6, 8127.4], [-1030.6, 8132.8]] as const).entries()) patioTable(f, x, z, 0x8a5a34, 0x6e4426, 0x3a241a, (i * 3) % 4);
  idlers(f, [[-1016.2, 8137.4, -1.9, 0x2a5ad8], [-1020, 8140, 2.6, 0xe8a02a], [-1022.6, 8131, 3, 0xd83a3a]]);
  f.finish('silverton-grove', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: TO_GROVE.z, width: TO_GROVE.half * 2 }]));
}
