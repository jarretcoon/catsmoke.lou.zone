import * as THREE from 'three';
import { askewPassageWest, doorLineX } from './askewPassage';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { ball } from './figureKit';
import { Kit, glowMat, vcMat } from './interiorKit';
import { idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { Fitout, carpet } from './newFloorKit';
import { mat } from './props';
import { uvTo, type Px } from './themedKit';
import { log, pick } from './timberRooms';
import { ringLamps, wayBoard, windows } from './valleyRooms';
import { sportsbookCatalog } from './walkinFixtures';
import { floorRect, gateOf, type SignSheet } from './walkinKit';
import { CASINO, CASINO_TO_PARK, DOOR, HALL, HALL_TO_CASINO, HALL_TO_PARK, PARK, PASSAGE } from '../realMap/samsTownFacts.ts';
import './samsTownCatalogs';

/*
 * Sam's Town: behind the doors the hall of the hotel, red-brown wood under a ceiling of cream coffers, a desk with a wall of keys behind it, a covered wagon behind ropes, a shop for
 * boots; then the floor, low and dark, bulbs in strips overhead, bowls of crystal in gold squares, a red coach on the roof of its bar, a carpet of black and red scrolls; from both
 * of them the way into the park under the glass (samsTownPark.ts).
 */
const NAME = 'Sam’s Town';
const RUSTIC = "'Rockwell Extra Bold', Rockwell, Georgia, serif";
const [CHERRY, OAK, DARK, GOLD, CREAM, WINE] = [0x6a2c1c, 0x7a4a2e, 0x2a1812, 0xc09040, 0xe4d6b4, 0x7a1f22];
const IRON = 0x211c18;

// ---- floors

/** Black ground, scrolls of red and gold, a teal flower where four of them meet. */
const scrolls = (): THREE.MeshStandardMaterial => carpet('sam-scroll', '#17100f', (g, S, wrap) => {
  for (let i = 0; i < 260; i++) { g.fillStyle = ['rgba(120,24,26,0.5)', 'rgba(60,18,20,0.6)'][i % 2]; g.beginPath(); g.arc((i * 131) % S, (i * 211) % S, 2 + (i % 3), 0, 7); g.fill(); }
  const curl = (x: number, y: number, r: number, a: number, c: string, w: number): void => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let t = 0; t <= 26; t++) { const q = a + t * 0.27; const e = r * (1 - t / 31); g[t ? 'lineTo' : 'moveTo'](x + Math.cos(q) * e, y + Math.sin(q) * e); } g.stroke(); };
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
    const [cx, cy] = [S * (0.25 + i * 0.5), S * (0.25 + j * 0.5)];
    wrap(cx, cy, S * 0.3, (x, y) => { for (let q = 0; q < 4; q++) { const a = q * 1.571 + ((i + j) % 2) * 0.785; const [px, py] = [x + Math.cos(a) * S * 0.12, y + Math.sin(a) * S * 0.12]; curl(px, py, S * 0.085, a + 2.4, '#b02c28', 11); curl(px, py, S * 0.085, a + 2.4, '#e0a040', 3); g.fillStyle = '#8a2422'; g.beginPath(); g.ellipse(x + Math.cos(a + 0.785) * S * 0.17, y + Math.sin(a + 0.785) * S * 0.17, 20, 8, a + 0.785, 0, 7); g.fill(); } });
    wrap(cx, cy, 46, (x, y) => { for (let q = 0; q < 8; q++) { const a = (q / 8) * 6.283; g.fillStyle = q % 2 ? '#1f6a6a' : '#2f8a86'; g.beginPath(); g.ellipse(x + Math.cos(a) * 21, y + Math.sin(a) * 21, 18, 8, a, 0, 7); g.fill(); } g.fillStyle = '#e8b050'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); });
  }
});
/** Pale stone in big squares with a small red one at every corner. */
const tiles = (): THREE.MeshStandardMaterial => carpet('sam-tiles', '#5c4434', (g, S) => {
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = pick(i, j, 3) * 22; g.fillStyle = `rgb(${186 + v},${164 + v},${134 + v})`; g.fillRect((i * S) / 4 + 2, (j * S) / 4 + 2, S / 4 - 4, S / 4 - 4); for (let q = 0; q < 20; q++) { g.fillStyle = 'rgba(120,92,66,0.16)'; g.fillRect((i * S) / 4 + 6 + pick(q, i, j) * 106, (j * S) / 4 + 6 + pick(i, q, j) * 112, 14, 3); } }
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) { g.save(); g.translate((i * S) / 4, (j * S) / 4); g.rotate(Math.PI / 4); g.fillStyle = '#5c4434'; g.fillRect(-19, -19, 38, 38); g.fillStyle = '#8a2c22'; g.fillRect(-16, -16, 32, 32); g.restore(); }
}, 0.72);

// ---- pieces

/** A post of black iron with a cluster of globes. */
function globes(k: Kit, x: number, z: number, h: number): void {
  k.cyl(vcMat(0.4, 0.5), IRON, x, 0.2, z, 0.12, 0.24, 0.4, 10); k.cyl(vcMat(0.4, 0.5), IRON, x, h / 2, z, 0.045, 0.06, h, 8);
  for (const [dx, dz] of [[0.36, 0], [-0.36, 0], [0, 0.36], [0, -0.36]]) { log(k, [x, h - 0.34, z], [x + dx, h - 0.2, z + dz], 0.025, IRON, 5); k.add(new THREE.SphereGeometry(0.15, 10, 8), glowMat(), 0xffe2b4, x + dx, h, z + dz); }
  k.add(new THREE.SphereGeometry(0.19, 10, 8), glowMat(), 0xffecc8, x, h + 0.3, z);
}
function wheel(k: Kit, x: number, y: number, z: number, r: number, c: number, rim = IRON): void {
  k.add(new THREE.TorusGeometry(r - 0.035, 0.04, 6, 24), vcMat(0.6, 0.2), rim, x, y, z); k.add(new THREE.TorusGeometry(r - 0.1, 0.045, 6, 24), vcMat(0.6), c, x, y, z);
  for (let i = 0; i < 6; i++) k.box(vcMat(0.6), c, x, y, z, (r - 0.08) * 2, 0.045, 0.045, 0, 0, (i / 6) * Math.PI);
  k.cyl(vcMat(0.5), c, x, y, z, 0.09, 0.09, 0.22, 10, 0, Math.PI / 2);
}
/** A covered wagon that went as far as this hall: along x, its pole to +x. */
function wagon(k: Kit, x: number, z: number, ry: number): void {
  k.at(x, 0, z, ry, () => {
    for (const s of [-1, 1]) { wheel(k, -1.25, 0.72, s * 0.86, 0.72, 0x8a3a22); wheel(k, 1.25, 0.56, s * 0.86, 0.56, 0x8a3a22); }
    for (const u of [-1.25, 1.25]) log(k, [u, u < 0 ? 0.72 : 0.56, -0.86], [u, u < 0 ? 0.72 : 0.56, 0.86], 0.05, OAK, 7);
    k.box(vcMat(0.75), OAK, 0, 0.92, 0, 3.7, 0.12, 1.24);
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) k.box(vcMat(0.75), [0x3f6a72, 0x38606a, 0x466f76][i], 0, 1.08 + i * 0.2, s * (0.62 + i * 0.04), 3.7 + i * 0.12, 0.19, 0.05, 0, s * 0.2); for (let i = 0; i <= 4; i++) k.box(vcMat(0.7), OAK, -1.8 + i * 0.9, 1.28, s * 0.72, 0.09, 0.66, 0.06, 0, s * 0.2); }
    for (const u of [-1.86, 1.86]) k.box(vcMat(0.75), 0x3f6a72, u, 1.28, 0, 0.06, 0.6, 1.3);
    const cloth = new THREE.CylinderGeometry(0.86, 0.86, 3.5, 18, 6, true, 0, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2);
    const p = cloth.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i); p.setY(i, p.getY(i) * (1.12 + 0.12 * (u / 1.75) ** 2 - 0.03 * Math.cos((u / 1.75) * 9))); }
    cloth.computeVertexNormals();
    const dbl = cloth.clone(); const ix = dbl.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } dbl.computeVertexNormals();
    for (const g of [cloth, dbl]) k.add(g, vcMat(0.95), 0xe6dcc4, 0, 1.56, 0);
    for (const u of [-1.7, -0.85, 0, 0.85, 1.7]) k.add(new THREE.TorusGeometry(0.88, 0.025, 5, 18, Math.PI).rotateY(Math.PI / 2).scale(1, 1.14, 1), vcMat(0.7), OAK, u, 1.56, 0);
    log(k, [1.7, 0.6, 0], [3.5, 0.42, 0], 0.05, OAK, 7); k.box(vcMat(0.7), OAK, 2.5, 0.52, 0, 0.09, 0.08, 1.3);
    k.cyl(vcMat(0.7), 0x7a5230, -0.4, 1.02, 0.98, 0.24, 0.24, 0.62, 12); for (const y of [0.82, 1.22]) k.cyl(vcMat(0.5, 0.4), IRON, -0.4, y, 0.98, 0.25, 0.25, 0.05, 12);
    for (const [u, w, c] of [[-1.1, 0.7, 0x9a7444], [-0.2, 0.6, 0x7a4a28], [0.7, 0.8, 0xa88050]] as const) k.box(vcMat(0.8), c, u, 1.24, 0, w, 0.5, 0.8);
  });
}
/** A red coach with gold lines, as it stands on the roof of the bar: along x. */
function coach(k: Kit, x: number, y: number, z: number, ry: number, name: Px, sheet: SignSheet): void {
  k.at(x, y, z, ry, () => {
    for (const s of [-1, 1]) { wheel(k, -1.15, 0.68, s * 0.84, 0.68, 0xe0b040); wheel(k, 1.2, 0.52, s * 0.84, 0.52, 0xe0b040); }
    for (const s of [-1, 1]) log(k, [-1.6, 0.86, s * 0.42], [1.7, 0.78, s * 0.42], 0.07, 0xd8a838, 7);
    const m = vcMat(0.35, 0.1);
    const body = new THREE.CylinderGeometry(1, 1, 1.34, 22, 1).rotateX(Math.PI / 2).scale(1.12, 0.52, 1);
    k.add(body, m, 0xa81e1c, 0, 1.4, 0);
    k.box(m, 0xa81e1c, 0, 1.78, 0, 2.1, 0.86, 1.34); k.box(m, 0x1c1412, 0, 2.24, 0, 2.3, 0.09, 1.5);
    for (const s of [-1, 1]) {
      for (const u of [-0.7, 0, 0.7]) { k.box(m, 0x140e0c, u, 1.92, s * 0.675, 0.44, 0.42, 0.02); k.box(m, GOLD, u, 1.68, s * 0.685, 0.5, 0.03, 0.02); }
      k.box(m, GOLD, 0, 1.5, s * 0.685, 2, 0.03, 0.02);
      k.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => sheet.quad(k, name, 0, 2.38, 0.77, 1.9, 0.24));
      k.box(glowMat(), 0xffd890, s * 1.12, 1.96, 0.72, 0.13, 0.22, 0.13); k.box(glowMat(), 0xffd890, s * 1.12, 1.96, -0.72, 0.13, 0.22, 0.13);
    }
    k.box(m, 0x5a3018, 1.24, 1.72, 0, 0.5, 0.1, 1.2); k.box(m, 0x5a3018, 1.02, 1.96, 0, 0.08, 0.5, 1.2);
    for (const [u, w, c] of [[-0.6, 0.6, 0x8a5a30], [0.1, 0.5, 0x4a2c1c], [0.62, 0.4, 0xa07038]] as const) k.box(vcMat(0.8), c, u, 2.44, 0, w, 0.32, 0.8);
    k.box(m, 0x5a3018, -1.4, 1.34, 0, 0.5, 0.6, 1.1);
    log(k, [1.6, 0.6, 0], [3.1, 0.5, 0], 0.045, 0xd8a838, 6);
  });
}
/** A shallow bowl of crystal drops under a gold square of the ceiling. */
function bowl(k: Kit, x: number, z: number, r: number, cy: number): void {
  k.box(vcMat(0.4, 0.5), GOLD, x, cy - 0.03, z, r * 2.9, 0.1, r * 2.9); k.box(vcMat(0.6), 0xe8d8a8, x, cy - 0.07, z, r * 2.5, 0.06, r * 2.5);
  k.add(new THREE.SphereGeometry(r, 18, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.55, 1), glowMat(), 0xffdca0, x, cy - 0.1, z);
  for (let q = 0; q < 3; q++) for (let i = 0; i < 18 - q * 4; i++) { const a = (i / (18 - q * 4)) * 6.283 + q; const e = r * (1.02 - q * 0.26); k.add(new THREE.OctahedronGeometry(0.055).scale(0.8, 1.7, 0.8), glowMat(), i % 2 ? 0xfff6e0 : 0xe8c890, x + Math.cos(a) * e, cy - 0.16 - q * r * 0.2, z + Math.sin(a) * e); }
  k.add(new THREE.TorusGeometry(r * 1.02, 0.05, 6, 24).rotateX(Math.PI / 2), vcMat(0.3, 0.7), GOLD, x, cy - 0.12, z);
}
const wanted = (name: string, sum: string, why: string, hue: string) => (g: CanvasRenderingContext2D, w: number, h: number): void => {
  g.fillStyle = '#d8c094'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(120,80,40,0.12)'; g.fillRect(pick(i, 1, 1) * w, pick(i, 2, 1) * h, 14, 3); }
  g.textAlign = 'center'; g.fillStyle = '#2c1a10'; g.font = `bold ${h * 0.15}px ${RUSTIC}`; g.fillText('WANTED', w / 2, h * 0.17, w * 0.86);
  g.fillStyle = '#b89a66'; g.fillRect(w * 0.18, h * 0.22, w * 0.64, h * 0.4);
  // a cat's head under a hat
  const [x, y, r] = [w / 2, h * 0.47, w * 0.17];
  g.fillStyle = hue; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * r * 0.95, y - r * 0.2); g.lineTo(x + s * r * 0.8, y - r * 1.25); g.lineTo(x + s * r * 0.2, y - r * 0.9); g.fill(); }
  g.fillStyle = '#f0e0a0'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * 0.4, y - r * 0.05, r * 0.2, r * 0.14, 0, 0, 7); g.fill(); } g.fillStyle = '#1a100a'; for (const s of [-1, 1]) g.fillRect(x + s * r * 0.4 - 1, y - r * 0.17, 2.5, r * 0.26);
  g.beginPath(); g.ellipse(x, y - r * 0.8, r * 1.5, r * 0.2, 0, 0, 7); g.fill(); g.fillRect(x - r * 0.7, y - r * 1.55, r * 1.4, r * 0.8);
  g.strokeStyle = '#1a100a'; g.lineWidth = 1.5; for (const s of [-1, 1]) for (const q of [0, 1]) { g.beginPath(); g.moveTo(x + s * r * 0.3, y + r * 0.42); g.lineTo(x + s * r * 1.3, y + r * (0.3 + q * 0.3)); g.stroke(); }
  g.font = `bold ${h * 0.1}px ${RUSTIC}`; g.fillText(name, w / 2, h * 0.73, w * 0.86); g.font = `bold ${h * 0.055}px Georgia, serif`; g.fillText(why, w / 2, h * 0.81, w * 0.86); g.font = `bold ${h * 0.11}px ${RUSTIC}`; g.fillText(sum, w / 2, h * 0.94, w * 0.86);
};
/** A rope of wine-red velvet between brass posts. */
function ropes(b: WorldBuilder, k: Kit, line: readonly (readonly [number, number])[]): void {
  for (const [i, [x, z]] of line.entries()) {
    k.cyl(vcMat(0.3, 0.7), GOLD, x, 0.48, z, 0.028, 0.034, 0.96, 8); k.cyl(vcMat(0.3, 0.7), GOLD, x, 0.025, z, 0.16, 0.18, 0.05, 12); ball(k, vcMat(0.3, 0.7), GOLD, [x, 1, z], [0.06, 0.06, 0.06], 8);
    if (!i) continue;
    const [px, pz] = line[i - 1];
    for (let q = 0; q < 6; q++) { const at = (t: number): [number, number, number] => [px + (x - px) * t, 0.9 - 0.26 * Math.sin(t * Math.PI), pz + (z - pz) * t]; log(k, at(q / 6), at((q + 1) / 6), 0.03, WINE, 6, 0.03, 0.9); }
    const n = Math.max(1, Math.round(Math.hypot(x - px, z - pz) / 0.8));
    for (let q = 0; q <= n; q++) b.collider(px + ((x - px) * q) / n - 0.08, px + ((x - px) * q) / n + 0.08, pz + ((z - pz) * q) / n - 0.08, pz + ((z - pz) * q) / n + 0.08, 0, 1, true);
  }
}

// ---------------------------------------------------------------- the hall

export function buildSamsTownHall(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = HALL;
  const midZ = (PASSAGE.z0 + PASSAGE.z1) / 2;
  const WAY = 4.2;
  roomShell(b, { name: 'Sam’s Town Casino Lobby', ...HALL, openings: [{ side: 'west', at: midZ, width: PASSAGE.z1 - PASSAGE.z0, h: PASSAGE.h }, { side: 'north', at: HALL_TO_CASINO.x, width: HALL_TO_CASINO.half * 2, h: WAY }, { side: 'north', at: HALL_TO_PARK.x, width: HALL_TO_PARK.half * 2, h: WAY }], floor: tiles(), tile: 4.8, wall: 0x6e2a26, base: CHERRY, baseH: 1.3, trim: OAK, ceiling: 0x4a2a1c, cans: 60, can: 0xffe2b0, lamp: 0xffd8a4, power: 19 });
  askewPassageWest(b, DOOR, PASSAGE, { wall: mat(0x6a2c1c, 0.7), floor: mat(0x6a4a36, 0.5), ceiling: mat(0x3a2016, 0.8) });
  // the ways on, through the thick of the wall between the rooms
  for (const w of [HALL_TO_CASINO, HALL_TO_PARK]) {
    const [a, c] = [PARK.z1, z0];
    for (const s of [-1, 1]) b.box(w.x + s * (w.half + 0.15), 0, (a + c) / 2, 0.3, WAY + 0.2, c - a, mat(CHERRY, 0.7), true);
    b.box(w.x, WAY, (a + c) / 2, w.half * 2, 0.2, c - a, mat(0x3a2016, 0.8));
    b.floor(w.x, (a + c) / 2, w.half * 2, c - a, mat(0x5c3424, 0.6), 0.027);
    b.zone('Sam’s Town Casino Lobby', w.x - w.half, w.x + w.half, a, c);
  }
  const f = new Fitout(b, NAME, [1024, 1024]);
  const keys = f.sheet.add(420, 200, (g, w, hh) => { g.fillStyle = '#3a1c10'; g.fillRect(0, 0, w, hh); for (let j = 0; j < 7; j++) for (let i = 0; i < 20; i++) { const [x, y] = [6 + i * 20.5, 6 + j * 27.5]; g.fillStyle = '#1a0d08'; g.fillRect(x, y, 17, 23); if ((i * 7 + j * 5) % 6) { g.fillStyle = '#e0b050'; g.beginPath(); g.arc(x + 8.5, y + 6, 2.6, 0, 7); g.fill(); g.fillStyle = (i + j) % 3 ? '#a8302a' : '#e8dcc0'; g.fillRect(x + 6, y + 9, 5, 10); } if ((i * 3 + j) % 9 === 0) { g.fillStyle = '#f0ead8'; g.fillRect(x + 2, y + 12, 12, 9); } } });
  const word = [f.sheet.text(420, 72, 'GAMBLING HALL', '#ffe0a0', '#5a1814', RUSTIC), f.sheet.text(420, 72, 'MYSTIC FALLS PARK', '#ffe0a0', '#5a1814', RUSTIC)];
  const bills = [f.sheet.add(130, 190, wanted('LOU', '$5,000', 'FOR LOITERING ON FELT', '#c8742c')), f.sheet.add(130, 190, wanted('ONE-EYED TOM', '$200', 'FOR THE TUNA JOB', '#6a665e')), f.sheet.add(130, 190, wanted('MISS KITTY', '$1,000', 'SHE KNOWS WHAT SHE DID', '#e0d0b0'))];
  const seal = f.sheet.add(180, 180, (g, w) => { g.fillStyle = '#5a1814'; g.fillRect(0, 0, w, w); g.strokeStyle = '#e8b850'; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, w / 2, 78, 0, 7); g.stroke(); g.textAlign = 'center'; g.fillStyle = '#ffe6b0'; g.font = `bold 46px ${RUSTIC}`; g.fillText('SAM’S', w / 2, 88, 130); g.fillText('TOWN', w / 2, 130, 130); g.font = 'bold 15px Georgia, serif'; g.fillText('SINCE 1979', w / 2, 152); });

  // ---- overhead: coffers of cream with a rose of bulbs, beams of dark wood
  f.draw((k) => {
    const [nx, nz] = [6, 4];
    const [w, d] = [(x1 - x0 - 0.8) / nx, (z1 - z0 - 0.8) / nz];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const [x, z] = [x0 + 0.4 + (i + 0.5) * w, z0 + 0.4 + (j + 0.5) * d];
      k.box(vcMat(0.8), CREAM, x, h - 0.06, z, w - 0.6, 0.08, d - 0.6); k.box(vcMat(0.4, 0.5), GOLD, x, h - 0.12, z, w - 1.1, 0.04, d - 1.1); k.box(vcMat(0.8), 0xd8c494, x, h - 0.15, z, w - 1.3, 0.04, d - 1.3);
      for (let q = 0; q < 10; q++) k.add(new THREE.SphereGeometry(0.06, 7, 5), glowMat(), 0xffe6b0, x + Math.cos(q * 0.628) * 0.62, h - 0.2, z + Math.sin(q * 0.628) * 0.62);
      k.add(new THREE.SphereGeometry(0.16, 9, 6), glowMat(), 0xffeec8, x, h - 0.22, z);
    }
    for (let i = 0; i <= nx; i++) k.box(vcMat(0.6), CHERRY, x0 + 0.4 + i * w, h - 0.2, (z0 + z1) / 2, 0.44, 0.4, z1 - z0 - 0.8);
    for (let j = 0; j <= nz; j++) k.box(vcMat(0.6), CHERRY, (x0 + x1) / 2, h - 0.2, z0 + 0.4 + j * d, x1 - x0 - 0.8, 0.4, 0.44);
  });

  // ---- the desk: carved red-brown wood, a mirror and a wall of keys behind it, lamps with globes, ropes
  const D = { x: x1 - 2.3, z: 259.6, w: 11 };
  f.desk(D.x, D.z, -Math.PI / 2, D.w, { body: CHERRY, top: DARK, line: 0xffc070, back: 0x4a2014, shirt: 0xf4f0e4, vest: 0x6a1a18 }, { text: 'REGISTRATION', sub: 'KEYS  •  MAPS  •  HITCH YOUR HORSE OUTSIDE', fg: '#ffe6b4', bg: '#3a1610', family: RUSTIC });
  f.draw((k, _p, sheet) => k.at(D.x, 0, D.z, -Math.PI / 2, () => {
    for (let i = 0; i < 7; i++) { const u = -D.w / 2 + (i + 0.5) * (D.w / 7); k.box(vcMat(0.5), 0x7e3622, u, 0.6, 0.42, D.w / 7 - 0.24, 0.74, 0.04); k.box(vcMat(0.5), 0x4a1c10, u, 0.6, 0.445, D.w / 7 - 0.5, 0.48, 0.02); k.box(vcMat(0.4, 0.5), GOLD, u, 1.08, 0.42, D.w / 7 - 0.1, 0.04, 0.06); }
    for (const s of [-1, 1]) sheet.quad(k, keys, s * 3.3, 1.9, -1.29, 3.6, 1.72, 0, 0xffffff, true);
    k.box(vcMat(0.08, 0.7), 0x9aa8ac, 0, 1.7, -1.3, 2.4, 1.5, 0.03);
    for (const u of [-5.5, -1.45, 1.45, 5.5]) { k.box(vcMat(0.5), CHERRY, u, 2.1, -1.2, 0.34, 4.2, 0.3); k.box(vcMat(0.5), 0x7e3622, u, 4.1, -1.12, 0.52, 0.22, 0.46); k.box(vcMat(0.5), 0x7e3622, u, 0.3, -1.14, 0.46, 0.6, 0.4); }
    k.box(vcMat(0.5), CHERRY, 0, 4.4, -1.1, D.w + 0.5, 0.44, 0.56); k.box(vcMat(0.4, 0.5), GOLD, 0, 4.64, -1, D.w + 0.7, 0.07, 0.7);
    for (const u of [-3.4, 3.4]) globes(k, u, 0.1, 2.3);
  }));
  f.draw((k) => { ropes(b, k, [[x1 - 5.6, 255.8], [x1 - 5.6, 258.2], [x1 - 7.6, 258.2]]); ropes(b, k, [[x1 - 5.6, 263.4], [x1 - 5.6, 261], [x1 - 7.6, 261]]); });

  // ---- the wagon behind its ropes, a board that tells about it
  const W = { x: 9914.4, z: 258.6 };
  f.solid(W.x - 2.1, W.x + 3.6, W.z - 1.05, W.z + 1.25, 2.4, (k) => wagon(k, W.x, W.z, 0));
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.95), 0xa88458, W.x + 0.6, 0.05, W.z, 6.6, 0.05, 3.2);
    ropes(b, k, [[W.x - 2.8, W.z - 1.7], [W.x + 0.7, W.z - 1.7], [W.x + 4.2, W.z - 1.7], [W.x + 4.2, W.z + 1.7], [W.x + 0.7, W.z + 1.7], [W.x - 2.8, W.z + 1.7], [W.x - 2.8, W.z - 1.7]]);
    for (const [gx, gz] of [[W.x - 3.4, W.z - 2.4], [W.x + 4.8, W.z - 2.4], [W.x + 4.8, W.z + 2.4], [W.x - 3.4, W.z + 2.4]] as const) { globes(k, gx, gz, 2.9); b.collider(gx - 0.2, gx + 0.2, gz - 0.2, gz + 0.2, 0, 2.9, true); }
    // the wanted, on the wall by the doors; the seal over the way in
    k.at(x0 + 0.44, 0, 256, Math.PI / 2, () => { k.box(vcMat(0.7), OAK, 0, 2.6, 0.02, 7.4, 2.5, 0.06); for (const [i, px] of bills.entries()) { sheet.quad(k, px, -2.3 + i * 2.3, 2.6, 0.07, 1.44, 2.1, 0, 0xffffff, true); for (const s of [-1, 1]) k.cyl(vcMat(0.4, 0.6), IRON, -2.3 + i * 2.3 + s * 0.6, 3.56, 0.08, 0.03, 0.03, 0.03, 6, 0, Math.PI / 2); } });
    k.at(x0 + 0.46, 4.8, midZ, Math.PI / 2, () => { k.add(new THREE.CylinderGeometry(0.86, 0.86, 0.1, 26).rotateX(Math.PI / 2), vcMat(0.4, 0.5), GOLD, 0, 0, 0.02); const g = new THREE.CircleGeometry(0.8, 26); uvTo(g, seal, sheet.size); k.add(g, sheet.lit(0.6), 0xffffff, 0, 0, 0.09); });
    // the ways on: posts, a brow, a board
    for (const [i, w] of [HALL_TO_CASINO, HALL_TO_PARK].entries()) k.at(w.x, 0, z0 + 0.5, 0, () => {
      for (const s of [-1, 1]) { k.box(vcMat(0.5), CHERRY, s * (w.half + 0.24), 2.2, 0, 0.46, 4.4, 0.34); k.box(vcMat(0.5), 0x7e3622, s * (w.half + 0.24), 0.36, 0.05, 0.6, 0.72, 0.46); k.box(vcMat(0.5), 0x7e3622, s * (w.half + 0.24), 4.1, 0.05, 0.6, 0.2, 0.46); }
      k.box(vcMat(0.5), CHERRY, 0, 4.78, 0.02, w.half * 2 + 1.3, 0.94, 0.4); k.box(vcMat(0.4, 0.5), GOLD, 0, 5.28, 0.08, w.half * 2 + 1.5, 0.08, 0.56);
      sheet.quad(k, word[i], 0, 4.8, 0.24, 4.6, 0.78);
      for (let q = 0; q < 18; q++) k.box(glowMat(), 0xffd890, -w.half - 0.3 + (q * (w.half * 2 + 0.6)) / 17, 4.36, 0.24, 0.07, 0.07, 0.07);
    });
    // a mat, the runner to the floor
    floorRect(k, vcMat(0.95), doorLineX(DOOR, PASSAGE.z1) + 1.2, PASSAGE.x1 + 2.4, PASSAGE.z0 + 0.3, PASSAGE.z1 - 0.3, 0.034, 3, 0x5a1c18);
  });

  // ---- the shop for boots
  f.shop(9916.6, z1 - 0.5, Math.PI, 9.4, 3.8, CHERRY, { text: 'WESTERN EMPORIUM', fg: '#ffe6a4', bg: '#1f4a4a', family: RUSTIC }, 'sam-emporium', 'Western Emporium (Sam’s Town)', 'two pairs of boots, a hat, a deputy’s star');
  f.draw((k) => k.at(9916.6, 0, z1 - 0.44, Math.PI, () => {
    // a boot as tall as a man on its brow, spurs and all
    k.at(0, 4.3, 0.5, Math.PI / 2, () => { k.cyl(vcMat(0.5), 0x8a4a24, 0, 0.78, -0.06, 0.25, 0.2, 0.9, 12); k.box(vcMat(0.5), 0x8a4a24, 0, 0.2, 0.16, 0.34, 0.26, 0.82); ball(k, vcMat(0.5), 0x8a4a24, [0, 0.18, 0.56], [0.17, 0.14, 0.24], 10); k.box(vcMat(0.6), DARK, 0, 0.05, -0.18, 0.3, 0.14, 0.24); k.box(vcMat(0.6), DARK, 0, 0.05, 0.36, 0.36, 0.05, 0.74); k.cyl(vcMat(0.4), CREAM, 0, 1.2, -0.06, 0.262, 0.262, 0.08, 12); k.add(new THREE.TorusGeometry(0.1, 0.025, 5, 10).rotateY(Math.PI / 2), vcMat(0.3, 0.7), GOLD, 0, 0.3, -0.42); });
  }));
  // ---- seats, people
  for (const [x, z, r] of [[9903.4, 251.4, Math.PI / 2], [9903.4, 253.6, Math.PI / 2]] as const) f.chair(x, z, r, 0x5a2a20, DARK, z > 252);
  f.lowTable(9905, 252.5, CHERRY, IRON);
  f.sofa(9925.6, 268.2, Math.PI, 3.4, 0x6a2420, DARK, [1]);
  idlers(f, [[9909.4, 262.8, 2.8, 0x2a5ad8], [9910.4, 263.6, -1.9, 0xd83a3a], [9921.8, 259.2, Math.PI / 2, 0x2a9a5a], [9920.8, 260.3, Math.PI / 2, 0xe8a02a], [9907.4, 257.4, 1.4, 0xf2f2f2], [9914.6, 266.4, 0.1, 0x8a3ad8]]);
  b.light(0xffc488, 9, 12, D.x - 3, 3.4, D.z, 0.9);
  const gate = gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: midZ, width: PASSAGE.z1 - PASSAGE.z0 }, { side: 'north', at: HALL_TO_CASINO.x, width: HALL_TO_CASINO.half * 2 }, { side: 'north', at: HALL_TO_PARK.x, width: HALL_TO_PARK.half * 2 }]);
  // (whoever stands in the way in looks in too)
  gate.minX = DOOR.x - 1;
  f.finish('samstown-hall', gate);
}

// ---------------------------------------------------------------- the floor

const [PIT0, PIT1] = [9898.8, 9892.4];
const ROWS = [238.8, 232.2, 225.6];
const COACH = { x: 9896, z: 205.4, w: 11, d: 4 };
const BOOK = { z0: 219, z1: 234 };
const CHUCK = { z: 229.6 };
/** Machines back to back: the middle of each bank, which way it runs, how many a side. */
const BANKS: readonly (readonly [x: number, z: number, along: 'x' | 'z', count: number])[] = [
  [9890.6, 218.6, 'x', 4], [9896.4, 218.6, 'x', 4], [9902.1, 218.6, 'x', 4], [9884.5, 238.4, 'x', 5], [9884.5, 242.7, 'x', 5], [9884.6, 205.2, 'z', 5],
  [9903.7, 227.2, 'z', 4], [9903.7, 236.4, 'z', 5], [9912.9, 219.6, 'z', 4], [9912.9, 240, 'z', 5], [9912.6, 208.2, 'x', 3],
];

export function buildSamsTownCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 5);
  const stage = f.sheet.text(420, 62, 'STAGECOACH BAR', '#ffe0a0', '#7a1614', RUSTIC);
  const plate = f.sheet.text(260, 34, 'BOULDER HWY LINE', '#ffe0a0', '#5a1210', RUSTIC);
  const book = f.sheet.text(440, 66, 'RACE & SPORTS BOOK', '#ffe6a4', '#1c1210', RUSTIC);
  const park = f.sheet.text(440, 66, 'MYSTIC FALLS PARK', '#ffe6a4', '#5a1814', RUSTIC);
  const glass = f.sheet.add(300, 300, (g, w) => {
    // stained glass: a horseshoe of roses round a star
    g.fillStyle = '#ffd98a'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 16; i++) { g.fillStyle = ['#d8602a', '#f0b040', '#2a8a86', '#b82a28'][i % 4]; g.beginPath(); g.moveTo(w / 2, w / 2); g.arc(w / 2, w / 2, w / 2, (i / 16) * 6.283, ((i + 1) / 16) * 6.283); g.closePath(); g.fill(); }
    g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(w / 2, w / 2, w * 0.36, 0, 7); g.fill();
    for (let i = 0; i < 10; i++) { const a = 0.6 + (i / 9) * 5.1 + 1.57; const [x, y] = [w / 2 + Math.cos(a) * w * 0.27, w / 2 + Math.sin(a) * w * 0.27]; for (let q = 0; q < 5; q++) { g.fillStyle = q % 2 ? '#d83a3a' : '#a81e2a'; g.beginPath(); g.arc(x + Math.cos(q * 1.257) * 9, y + Math.sin(q * 1.257) * 9, 9, 0, 7); g.fill(); } g.fillStyle = '#3a8a4a'; g.beginPath(); g.ellipse(x + 18 * Math.cos(a + 1), y + 18 * Math.sin(a + 1), 9, 4, a, 0, 7); g.fill(); }
    g.fillStyle = '#e09a20'; g.beginPath(); for (let i = 0; i < 10; i++) { const [a, r] = [(i / 10) * 6.283 - 1.57, i % 2 ? 22 : 50]; g[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } g.fill();
    g.strokeStyle = '#2a1a12'; g.lineWidth = 4; for (const r of [0.36, 0.49, 0.18]) { g.beginPath(); g.arc(w / 2, w / 2, w * r, 0, 7); g.stroke(); } for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(w / 2 + Math.cos((i / 16) * 6.283) * w * 0.36, w / 2 + Math.sin((i / 16) * 6.283) * w * 0.36); g.lineTo(w / 2 + Math.cos((i / 16) * 6.283) * w * 0.5, w / 2 + Math.sin((i / 16) * 6.283) * w * 0.5); g.stroke(); }
  });

  const HINT = 'two fingers of rye, a mug of draft, a sarsaparilla';
  f.bar(COACH.x, COACH.z, COACH.w, COACH.d, { top: 0x2a1812, front: 0x7a1c18, trim: GOLD, stool: 0x5a3a2a, glow: 0xff8a40, bartender: [0xf4f0e4, 0x3a1a14] }, 'sam-stage', 'Stagecoach Bar (Sam’s Town)', HINT, 71);
  b.shopSpots.push({ kind: 'bar', catalog: 'sam-stage', position: new THREE.Vector3(COACH.x - COACH.w / 2 + 1, 0, COACH.z - COACH.d / 2 - 1.2), end: new THREE.Vector3(COACH.x + COACH.w / 2 - 1, 0, COACH.z - COACH.d / 2 - 1.2), radius: 2, label: 'Stagecoach Bar (Sam’s Town)', hint: HINT });
  f.food(x1 - 1.06, CHUCK.z, -Math.PI / 2, 9, 3.7, 0x5a2a18, { text: 'THE CHUCK WAGON', fg: '#ffe6b0', bg: '#3a1610', family: RUSTIC, sub: 'CHILI  •  BISCUITS  •  FLAPJACKS ALL DAY' }, 'sam-chuck', 'The Chuck Wagon (Sam’s Town)', 'a bowl of red, biscuits and gravy, a stack of flapjacks', 0xffb050, [0xa8401c, 0xe0b878], { shirt: 0xf4f0e4, vest: 0x7a1c18 });
  windows(f, x0 + 0.46, CASINO_TO_PARK.z, Math.PI / 2, 7.2, { wood: CHERRY, top: 0x1c120e, trim: GOLD, glow: 0xffc070, shirt: 0xf4f0e4, vest: 0x3a1a14 }, { text: 'RACE & SPORTS', sub: 'BETS AND TICKETS', fg: '#ffe6a4', bg: '#1c1210' }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.4);

  buildCasinoFloor(b, {
    id: 'samstown',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'south', at: HALL_TO_CASINO.x, width: HALL_TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'east', at: CASINO_TO_PARK.z, width: CASINO_TO_PARK.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.2, trim: GOLD, cove: 0xffc070, wainscot: CHERRY, upperWall: 0x5e2420, seat: 0x6a4028, slotThemes: [1, 5, 0, 3, 6, 2],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.6,
      wallFixtures: [{ kind: 'cage', side: 'north', u: 9909.8, w: 9 }, { kind: 'atm', side: 'south', u: 9899.6 }],
      paths: [[HALL_TO_CASINO.x - 2.4, HALL_TO_CASINO.x + 2.4, z0 + 5, z1 - 0.6], [x0 + 3, x1 - 0.6, CASINO_TO_PARK.z - 2.7, CASINO_TO_PARK.z + 2.7], [9903, x1 - 1, z0 + 2, z0 + 6.4], [x1 - 6, x1 - 2.4, CHUCK.z - 5, CHUCK.z + 5]],
      keepOut: [[PIT1 - 4, PIT0 + 3.4, 221.8, 242.6], [COACH.x - 7, COACH.x + 6.9, z0, COACH.z + 4.6], [x1 - 6.2, x1, CHUCK.z - 5.4, CHUCK.z + 5.4], [x0, x0 + 8.2, BOOK.z0 - 1, BOOK.z1 + 1], [x0, x0 + 4.6, CASINO_TO_PARK.z - 4.4, CASINO_TO_PARK.z + 4.4]],
    },
    carpet: ['#17100f', '#b02c28', '#2f8a86'],
    carpetMap: { map: scrolls().map!.clone(), metres: 4.6 },
    wall: 0x5e2420,
    ceiling: 0x17100d,
    light: 0xffbe84,
    lamp: 32,
    slots: { accent: '#ff6a3a', topper: 0xc09040, rows: BANKS.flatMap(([x, z, along, count]) => [-1, 1].map((s) => (along === 'x' ? { x, z: z + s * 0.38, count, along, facing: s > 0 ? 0 : Math.PI } : { x: x + s * 0.38, z, count, along, facing: (s * Math.PI) / 2 }))) },
    slotLabel: 'Sam’s Town Slots',
    tables: ROWS.flatMap((z, i) => [
      { game: i === 1 ? 'craps' : 'blackjack', x: PIT0, z, rot: Math.PI / 2, label: i === 1 ? 'Sam’s Town Craps' : 'Sam’s Town Blackjack' },
      { game: i === 2 ? 'roulette' : 'blackjack', x: PIT1, z, rot: -Math.PI / 2, label: i === 2 ? 'Sam’s Town Roulette' : 'Sam’s Town Blackjack' },
    ] as const),
    felt: 0x1f6a42,
    guard: { kick: [DOOR.x + DOOR.out[0] * 2.2, DOOR.z + DOOR.out[1] * 2.2] },
    pickups: [{ x: x1 - 5, y: 0.35, z: CHUCK.z + 6.2, amount: 5, label: 'Chuck Wagon Pack' }],
    tourists: [
      { pts: [[HALL_TO_CASINO.x, z1 - 2], [HALL_TO_CASINO.x, 224], [HALL_TO_CASINO.x, 208], [HALL_TO_CASINO.x - 1.6, 206.6], [HALL_TO_CASINO.x, 224]], prop: 'yard-drink' },
      { pts: [[HALL_TO_CASINO.x, 213], [x0 + 5, 213], [HALL_TO_CASINO.x, 213], [x1 - 1, 213]], prop: 'bag' },
    ],
  });

  // ---- overhead: strips of bulbs between beams, crystal in gold squares, stained glass over the tables
  const cy = h - 0.2;
  f.draw((k) => {
    for (let i = 0; i < 9; i++) {
      const z = z0 + 3 + (i * (z1 - z0 - 6)) / 8;
      k.box(vcMat(0.6), 0x3a1a12, (x0 + x1) / 2, cy - 0.12, z, x1 - x0 - 1.2, 0.24, 0.36);
      for (let q = 0; q < 44; q++) k.add(new THREE.SphereGeometry(0.045, 6, 4), glowMat(), 0xffd48a, x0 + 1.2 + (q * (x1 - x0 - 2.4)) / 43, cy - 0.26, z);
    }
  });
  f.draw((k) => { for (const [x, z, r] of [[HALL_TO_CASINO.x, 240.5, 0.75], [HALL_TO_CASINO.x, 230.4, 0.75], [HALL_TO_CASINO.x, 220.2, 0.75], [HALL_TO_CASINO.x, 208, 0.75], [9886, 240.5, 0.7], [9885.4, 215.2, 0.7], [9896, 215.2, 0.7]] as const) bowl(k, x, z, r, cy - 0.02); });
  f.draw((k, _p, sheet) => {
    const [cx, cz] = [(PIT0 + PIT1) / 2, ROWS[1]];
    const g = new THREE.CircleGeometry(1, 40).scale(2.5, 5.4, 1).rotateX(Math.PI / 2);
    uvTo(g, glass, sheet.size);
    k.add(g, sheet.glow(), 0xd8c8b0, cx, cy - 0.3, cz);
    k.add(new THREE.TorusGeometry(1, 0.05, 6, 44).rotateX(Math.PI / 2).scale(2.56, 3, 5.46), vcMat(0.35, 0.6), GOLD, cx, cy - 0.24, cz);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; k.add(new THREE.SphereGeometry(0.06, 6, 4), glowMat(), 0xffe0a0, cx + Math.cos(a) * 2.76, cy - 0.22, cz + Math.sin(a) * 5.68); }
    ringLamps(k, cx, 3.9, 221.4, 0.7, 6, cy, IRON, 0xffd690);
  });

  // ---- the bar: a roof on four posts with the red coach on it
  f.draw((k, _p, sheet) => {
    const [w, d] = [COACH.w - 1.6, COACH.d - 1];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.box(vcMat(0.5), 0x7a1c18, COACH.x + (sx * w) / 2, 1.85, COACH.z + (sz * d) / 2, 0.2, 1.5, 0.2); k.box(vcMat(0.4, 0.5), GOLD, COACH.x + (sx * w) / 2, 2.5, COACH.z + (sz * d) / 2, 0.3, 0.08, 0.3); }
    k.box(vcMat(0.5), 0x5a1512, COACH.x, 2.76, COACH.z, w + 0.6, 0.42, d + 0.6); k.box(vcMat(0.4, 0.5), GOLD, COACH.x, 3, COACH.z, w + 0.8, 0.07, d + 0.8);
    for (const s of [-1, 1]) k.at(COACH.x, 2.77, COACH.z + s * (d / 2 + 0.31), s > 0 ? 0 : Math.PI, () => { sheet.quad(k, stage, 0, 0, 0.01, 4.4, 0.42); for (const q of [-1, 1]) for (let i = 0; i < 7; i++) k.box(glowMat(), 0xffd890, q * (2.6 + i * 0.36), 0, 0.02, 0.09, 0.09, 0.05); });
    coach(k, COACH.x - 0.6, 3.02, COACH.z, 0.18, plate, sheet);
    for (const u of [-3.2, 3.2]) for (const s of [-1, 1]) tv(k, sheet, px[u > 0 ? 1 : 3], COACH.x + u, 2.1, COACH.z + s * 0.08, 0.9, s > 0 ? 0 : Math.PI);
  });
  b.light(0xff8a50, 8, 12, COACH.x, 2.6, COACH.z + 3.4, 0.9);

  // ---- the race and sports book: dark wood, a wall of pictures, tables to sit and lose at
  const mz = (BOOK.z0 + BOOK.z1) / 2;
  f.draw((k, _p, sheet) => k.at(x0 + 0.7, 0, mz, Math.PI / 2, () => {
    k.box(vcMat(0.5), 0x140d0b, 0, 2.9, 0.04, 14.4, 3, 0.1);
    for (let i = 0; i < 3; i++) sheet.quad(k, px[i], -4.7 + i * 4.7, 3.05, 0.1, 4.5, 2.52);
    for (let i = 0; i < 6; i++) tv(k, sheet, px[(i * 2 + 1) % 5], -5.9 + i * 2.36, 1.5, 0.1, 0.96, 0);
    sheet.quad(k, book, 0, 4.7, 0.12, 4.8, 0.72);
    k.box(vcMat(0.5), CHERRY, 0, 0.5, 0.06, 14.4, 1, 0.12); k.box(glowMat(), 0xffb050, 0, 1.04, 0.1, 14.4, 0.03, 0.05);
  }));
  for (const [i, x] of [x0 + 3.4, x0 + 6.4].entries()) for (const [j, z] of [221.2, 225, 228.8, 232.6].entries()) patioTable(f, x, z, CHERRY, 0x5a2a1c, IRON, (i + j * 2) % 3);

  // ---- the walls: panels between posts, the way to the park, old iron
  f.draw((k, _p, sheet) => {
    for (const [x, list, rot] of [[x1 - 0.64, [221.6, 238.6, 243], -Math.PI / 2], [x0 + 0.64, [205, 237.4, 243], Math.PI / 2]] as const) for (const z of list) k.at(x, 0, z, rot, () => { k.box(vcMat(0.5), CHERRY, 0, h / 2, 0.08, 0.42, h, 0.16); k.box(vcMat(0.5), 0x7e3622, 0, 0.3, 0.12, 0.56, 0.6, 0.26); k.box(vcMat(0.5), 0x7e3622, 0, h - 0.7, 0.12, 0.6, 0.24, 0.3); k.box(glowMat(), 0xffc470, 0, 3, 0.26, 0.12, 0.3, 0.12); k.box(vcMat(0.4, 0.5), IRON, 0, 2.8, 0.2, 0.2, 0.05, 0.24); });
    k.at(x1 - 0.72, 0, CASINO_TO_PARK.z, -Math.PI / 2, () => {
      const w = CASINO_TO_PARK.half;
      for (const s of [-1, 1]) { k.box(vcMat(0.5), CHERRY, s * (w + 0.24), 2.1, 0, 0.46, 4.2, 0.34); k.box(vcMat(0.5), 0x7e3622, s * (w + 0.24), 0.36, 0.05, 0.6, 0.72, 0.46); }
      k.box(vcMat(0.5), CHERRY, 0, 4.68, 0.02, w * 2 + 1.3, 0.9, 0.4); k.box(vcMat(0.4, 0.5), GOLD, 0, 4.24, 0.1, w * 2 + 1.3, 0.06, 0.5);
      sheet.quad(k, park, 0, 4.68, 0.24, 4.8, 0.72);
      for (let q = 0; q < 18; q++) k.box(glowMat(), 0xffd890, -w - 0.3 + (q * (w * 2 + 0.6)) / 17, 4.18, 0.3, 0.07, 0.07, 0.07);
    });
    // a pair of horns over the cage
    k.at(9909.8, 4.7, z0 + 0.74, 0, () => { ball(k, vcMat(0.9), 0x5a3420, [0, 0, 0.18], [0.22, 0.34, 0.24], 10, 0, 0.3); ball(k, vcMat(0.9), 0xc8b494, [0, -0.26, 0.34], [0.13, 0.12, 0.11], 8); for (const s of [-1, 1]) { log(k, [s * 0.14, 0.2, 0.14], [s * 0.7, 0.24, 0.18], 0.06, 0xe8e0cc, 7, 0.04); log(k, [s * 0.7, 0.24, 0.18], [s * 1.15, 0.56, 0.24], 0.04, 0xe8e0cc, 7, 0.012); } });
  });
  // the thick of the wall between the floor and the park
  {
    const [a, c, y] = [x1, PARK.x0, 4.2];
    for (const s of [-1, 1]) b.box((a + c) / 2, 0, CASINO_TO_PARK.z + s * (CASINO_TO_PARK.half + 0.15), c - a, y + 0.2, 0.3, mat(CHERRY, 0.7), true);
    b.box((a + c) / 2, y, CASINO_TO_PARK.z, c - a, 0.2, CASINO_TO_PARK.half * 2, mat(0x3a2016, 0.8));
    b.floor((a + c) / 2, CASINO_TO_PARK.z, c - a, CASINO_TO_PARK.half * 2, mat(0x5c3424, 0.6), 0.027);
    b.zone('Sam’s Town Casino', a, c, CASINO_TO_PARK.z - CASINO_TO_PARK.half, CASINO_TO_PARK.z + CASINO_TO_PARK.half);
  }
  wayBoard(f, HALL_TO_CASINO.x, 4.1, 235.4, 0, 4.4, ['↑ PARK   ↑ CASHIER', 'STAGECOACH BAR  ↖'], cy, { wood: CHERRY, fg: '#ffe6a4', bg: '#3a1610' });
  idlers(f, [[9901.6, 235.4, -1.4, 0xe8a02a], [9901.9, 229, -1.5, 0x8a3ad8], [9889, 235.6, 1.5, 0x2a9a5a], [9890, 210.6, 2.9, 0x2a5ad8]]);
  f.finish('samstown', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: HALL_TO_CASINO.x, width: HALL_TO_CASINO.half * 2 }, { side: 'east', at: CASINO_TO_PARK.z, width: CASINO_TO_PARK.half * 2 }]));
}
