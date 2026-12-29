import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { coach, evening, loco, range } from './boulderStationArt.ts';
import { BRASS, CHERRY, IRON, MAROON, NAME, SLAB, TOWNS, WALNUT, framed, inlay, poster } from './boulderStationInterior.ts';
import { Kit, glowMat, vcMat } from './interiorKit';
import { booth, idlers, patioTable, roomShell, stage } from './loungeKit';
import { Fitout, carpet } from './newFloorKit';
import { canvasTex, lazyInterior, mapGlow, uvTo } from './themedKit';
import { mat } from './props';
import { log, pick } from './timberRooms';
import { gateOf } from './walkinKit';
import { CASINO_TO_RAILHEAD, RAILHEAD } from '../realMap/boulderStationFacts.ts';

/*
 * The Railhead, where the bands play: an engine shed with a stage at its far end between two signals that change their minds, a floor to dance on with rails let into it, a bar under a
 * shelf of bottles, and along the south wall a dining car that has stood here for thirty years while the desert goes by outside its windows.
 */
type Ctx = CanvasRenderingContext2D;
const { x0, x1, z0, z1, h } = RAILHEAD;
const STAGE = { x: 7938.2, z: CASINO_TO_RAILHEAD.z, w: 13, d: 5 };
const TAP = { x: 7925.6, z: -2035.7, w: 11, d: 2.6 };
const CAR = { x0: 7918.3, x1: 7934.3, z: -2013.24, n: 5 };
const booths = Array.from({ length: CAR.n }, (_, i) => CAR.x0 + 1.7 + i * 3.15);

const boards = (): THREE.MeshStandardMaterial => carpet('bou-shed', '#3a2418', (g, S) => {
  for (let i = 0; i < 12; i++) { const y = (i * S) / 12; const v = pick(i, 3, 7) * 26; g.fillStyle = `rgb(${86 + v},${54 + v * 0.7},${34 + v * 0.5})`; g.fillRect(0, y + 1, S, S / 12 - 2); for (let q = 0; q < 9; q++) { g.fillStyle = q % 2 ? 'rgba(30,14,6,0.2)' : 'rgba(210,160,110,0.1)'; g.fillRect(pick(q, i, 1) * S, y + 3 + pick(q, i, 2) * (S / 12 - 7), 30 + pick(q, i, 3) * 90, 1.4); } g.fillStyle = '#1c100a'; g.fillRect(((i * 7) % 12) * (S / 12), y, 2, S / 12); }
}, 0.35);
/** What goes by outside: hills, a fence, poles with their wires, cactus; its two ends meet. */
const desert = (g: Ctx, w: number, hh: number): void => {
  const s = g.createLinearGradient(0, 0, 0, hh); for (const [t, c] of [[0, '#4a5a9a'], [0.35, '#c87a8a'], [0.6, '#f6b070'], [1, '#f8d090']] as const) s.addColorStop(t, c); g.fillStyle = s; g.fillRect(0, 0, w, hh);
  const wave = (y: number, a: number, c: string, k: readonly number[]): void => { g.fillStyle = c; g.beginPath(); g.moveTo(0, hh); for (let x = 0; x <= w; x += 4) { const t = (x / w) * Math.PI * 2; g.lineTo(x, y - a * (Math.abs(Math.sin(t * k[0] + 0.7)) * 0.6 + Math.abs(Math.sin(t * k[1])) * 0.3 + Math.sin(t * k[2]) * 0.1)); } g.lineTo(w, hh); g.fill(); };
  wave(hh * 0.62, hh * 0.34, '#7a4a78', [2, 3.5, 9]); wave(hh * 0.66, hh * 0.2, '#a85a58', [3, 5.5, 13]); wave(hh * 0.7, hh * 0.08, '#c8784a', [4, 7, 17]);
  g.fillStyle = '#d89a5a'; g.fillRect(0, hh * 0.68, w, hh);
  for (let i = 0; i < 70; i++) { const x = pick(i, 1, 21) * w; const y = hh * (0.72 + pick(i, 2, 21) * 0.24); g.fillStyle = i % 3 ? '#8a7a3e' : '#a8623a'; g.beginPath(); g.ellipse(x, y, 5 + pick(i, 3, 21) * 6, 3 + pick(i, 4, 21) * 3, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 7; i++) { const x = (i + 0.3 + pick(i, 5, 2) * 0.5) * (w / 7.6); const q = hh * (0.2 + pick(i, 6, 2) * 0.14); const y = hh * 0.86; g.fillStyle = '#3f5a34'; g.fillRect(x, y - q, 8, q); g.fillRect(x - 13, y - q * 0.74, 5, q * 0.4); g.fillRect(x - 13, y - q * 0.38, 15, 5); g.fillRect(x + 15, y - q * 0.88, 5, q * 0.36); g.fillRect(x + 6, y - q * 0.56, 14, 5); }
  g.strokeStyle = 'rgba(40,20,16,0.7)'; g.lineWidth = 1.2; for (const y of [0.17, 0.21]) { g.beginPath(); for (let x = 0; x <= w; x += 8) { const t = ((x / w) * 8) % 1; g[x ? 'lineTo' : 'moveTo'](x, hh * (y + 0.05 * (1 - (2 * t - 1) ** 2))); } g.stroke(); }
  for (let i = 0; i < 8; i++) { const x = (i * w) / 8; g.fillStyle = '#4a2c20'; g.fillRect(x ? x - 3 : 0, hh * 0.12, x ? 6 : 3, hh); if (!i) g.fillRect(w - 3, hh * 0.12, 3, hh); g.fillRect(x - 15, hh * 0.165, 30, 4); g.fillRect(x + w - 15, hh * 0.165, 30, 4); }
};

export function buildBoulderRailhead(b: WorldBuilder): void {
  roomShell(b, { name: 'The Railhead (Boulder Station Casino)', ...RAILHEAD, openings: [{ side: 'west', at: CASINO_TO_RAILHEAD.z, width: CASINO_TO_RAILHEAD.half * 2, h: 4.2 }], floor: boards(), tile: 3, wall: 0x54281e, base: 0x2a1610, baseH: 1.3, trim: 0x8a5a30, ceiling: null, cans: 0, lamp: 0xffb070, power: 13 });
  b.box((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0, 0.25, z1 - z0, mat(0x1c1512, 0.9));
  const f = new Fitout(b, NAME, [1024, 1024]);
  const show = f.sheet.add(560, 280, (g, w, hh) => { evening(g, w, hh, 3, 0.8); range(g, 0, w, hh * 0.74, hh * 0.36, ['#4a2c5a', '#36204a', '#5e3458'], 5); g.fillStyle = '#7a4430'; g.fillRect(0, hh * 0.74, w, hh); g.fillStyle = '#2a1410'; g.fillRect(0, hh * 0.795, w, 5); for (const i of [1, 0]) coach(g, w * 0.44 - i * 170, hh * 0.795, 1.06, '#c8542a', '#ffd070', '#fff0b0', i ? -1 : 2); loco(g, w * 0.62, hh * 0.795, 1.2, '#1c4a8a', '#ffd070'); g.fillStyle = 'rgba(255,240,170,0.4)'; g.beginPath(); g.moveTo(w * 0.72, hh * 0.52); g.lineTo(w, hh * 0.34); g.lineTo(w, hh * 0.72); g.fill(); });
  const name = f.sheet.add(760, 118, (g, w, hh) => { g.fillStyle = '#140c0c'; g.fillRect(0, 0, w, hh); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 74px ${SLAB}`; g.lineWidth = 9; g.strokeStyle = '#7a1c10'; g.strokeText('THE RAILHEAD', w / 2, hh / 2 + 4, w - 40); g.lineWidth = 3; g.strokeStyle = '#ff9a4a'; g.strokeText('THE RAILHEAD', w / 2, hh / 2 + 4, w - 40); g.fillStyle = '#ffe2b0'; g.fillText('THE RAILHEAD', w / 2, hh / 2 + 4, w - 40); });
  const mail = f.sheet.text(560, 40, 'THE SLOW MAIL  •  DINING CAR  •  STANDING SINCE 1994', '#ffe0a0', '#5e1a18', SLAB);
  const cross = ['RAILROAD', 'CROSSING'].map((t) => f.sheet.text(300, 52, t, '#1a1414', '#f0e8d8', 'Arial Black, Arial, sans-serif'));
  const tonight = f.sheet.add(260, 340, (g, w, hh) => { g.fillStyle = '#e8d4a4'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#7a2018'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, hh - 20); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, y, q, c] of [['TONIGHT', 46, 34, '#7a2018'], ['THE LATE', 104, 38, '#2a1a14'], ['DEPARTURES', 146, 38, '#2a1a14'], ['WITH', 186, 18, '#7a2018'], ['NINE FINGER LIL', 216, 26, '#2a1a14'], ['ON THE BRAKE', 246, 22, '#2a1a14'], ['NO DANCING ON', 286, 20, '#7a2018'], ['THE RAILS. OR DO.', 310, 20, '#7a2018']] as const) { g.fillStyle = c; g.font = `bold ${q}px ${SLAB}`; g.fillText(t, w / 2, y, w - 44); } });
  const bills = [2, 3].map((i) => f.sheet.add(170, 238, poster(TOWNS[i][0], TOWNS[i][1], i + 5)));
  const end = f.sheet.add(130, 130, (g, w) => { g.fillStyle = '#5e1a18'; g.fillRect(0, 0, w, w); g.strokeStyle = '#ffd070'; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, w / 2, w * 0.43, 0, 7); g.stroke(); loco(g, w * 0.5, w * 0.62, 0.62, '#1c4a8a', '#ffd070'); g.fillStyle = '#ffe6a4'; g.textAlign = 'center'; g.font = `bold 17px ${SLAB}`; g.fillText('BOULDER', w / 2, 36, 84); g.fillText('STATION', w / 2, 106, 84); });

  // ---- the stage between its signals
  stage(f, { x: STAGE.x, z: STAGE.z, rot: -Math.PI / 2, w: STAGE.w, d: STAGE.d, truss: 4.6, curtain: 0x4a1416, stars: false, screen: { px: show, w: 5.6, y: 2.95 }, lamps: [0xff7a30, 0xffc860, 0xe83a4a, 0x5a8aff], band: true, shirts: [0x7a2018, 0x2a3a5a, 0xc89a44] });
  f.draw((k, _p, sheet) => k.at(STAGE.x - 0.5, 5.7, STAGE.z, -Math.PI / 2, () => {
    k.box(vcMat(0.5), 0x140c0c, 0, 0, -0.08, 7.6, 1.36, 0.16); sheet.quad(k, name, 0, 0, 0.01, 7.3, 1.13);
    for (const y of [-0.64, 0.64]) k.cyl(glowMat(), 0xff8a40, 0, y, 0.05, 0.025, 0.025, 7.4, 6, 0, 0, Math.PI / 2); for (const u of [-3.72, 3.72]) k.cyl(glowMat(), 0xff8a40, u, 0, 0.05, 0.025, 0.025, 1.28, 6);
    for (const u of [-3, 3]) k.cyl(vcMat(0.4, 0.5), IRON, u, 0.98, -0.1, 0.03, 0.03, 0.66, 6);
  }));
  const MASTS = [STAGE.z - STAGE.w / 2 - 1.1, STAGE.z + STAGE.w / 2 + 1.1];
  for (const z of MASTS) f.solid(STAGE.x - 0.5, STAGE.x - 0.06, z - 0.22, z + 0.22, 5, (k) => { k.box(vcMat(0.8), 0x8a8276, STAGE.x - 0.28, 0.16, z, 0.62, 0.32, 0.62); k.cyl(vcMat(0.5, 0.3), 0xe8e0d0, STAGE.x - 0.28, 2.6, z, 0.06, 0.09, 4.9, 10); k.add(new THREE.SphereGeometry(0.1, 8, 6), vcMat(0.4, 0.6), BRASS, STAGE.x - 0.28, 5.12, z); for (let i = 0; i < 13; i++) k.box(vcMat(0.5, 0.4), IRON, STAGE.x - 0.4, 0.5 + i * 0.33, z, 0.02, 0.025, 0.34); for (const s of [-0.17, 0.17]) k.box(vcMat(0.5, 0.4), IRON, STAGE.x - 0.4, 2.4, z + s, 0.02, 4.3, 0.025); });

  // ---- the bar under its shelf of bottles
  f.bar(TAP.x, TAP.z, TAP.w, TAP.d, { top: WALNUT, front: 0x3a1c12, trim: BRASS, stool: 0x7a2018, glow: 0xff9040, bartender: [0x1a1414, 0x7a2018] }, 'bou-rail', 'The Railhead Bar (Boulder Station)', 'a brakeman’s beer, a shot of diesel, cream for the driver', 97);
  f.draw((k, _p, sheet) => k.at(TAP.x, 0, z0 + 0.42, 0, () => {
    const m = vcMat(0.5);
    k.box(m, CHERRY, 0, 2.4, 0.06, 9.4, 2.4, 0.1);
    for (const y of [1.5, 2.1, 2.7]) { k.box(m, WALNUT, 0, y, 0.2, 9, 0.05, 0.28); k.box(glowMat(), 0xffa850, 0, y - 0.04, 0.12, 8.8, 0.02, 0.03); for (let i = 0; i < 52; i++) { const u = -4.3 + i * 0.168; if (Math.abs(u) < 0.8 && y > 2.5) continue; const [a, c] = [pick(i, y * 10, 3), pick(i, y * 10, 4)]; const q = 0.2 + a * 0.12; k.cyl(vcMat(0.15, 0.1), [0xb85a1c, 0x3a5a2c, 0xd8a050, 0x7a1c1c, 0xd8d8c8, 0x2a4a6a][Math.floor(c * 6)], u, y + 0.03 + q / 2, 0.2, 0.034, 0.04, q, 7); k.cyl(vcMat(0.15, 0.1), 0x2a1a14, u, y + 0.03 + q + 0.045, 0.2, 0.012, 0.018, 0.09, 5); } }
    // the round sign of the last coach over the till
    k.cyl(vcMat(0.3, 0.7), BRASS, 0, 3.5, 0.38, 0.72, 0.72, 0.12, 28, 0, Math.PI / 2); const g = new THREE.CircleGeometry(0.66, 28); uvTo(g, end, sheet.size); k.add(g, sheet.glow(), 0xe8dcc8, 0, 3.5, 0.45);
    k.box(m, CHERRY, 0, 3.7, 0.16, 9.8, 0.3, 0.36); for (const u of [-4.8, 4.8]) k.box(m, CHERRY, u, 1.9, 0.14, 0.26, 3.6, 0.3);
    for (const u of [-3.6, -1.8, 1.8, 3.6]) { k.cyl(vcMat(0.4, 0.5), IRON, u, 4.1, 0.9, 0.012, 0.012, 1, 5); k.cyl(vcMat(0.4, 0.3), MAROON, u, 3.56, 0.9, 0.05, 0.22, 0.16, 12); k.add(new THREE.SphereGeometry(0.09, 8, 6), glowMat(), 0xffd898, u, 3.46, 0.9); }
  }));

  // ---- the dining car along the south wall: a table at every window
  for (const [i, x] of booths.entries()) booth(f, x, CAR.z, Math.PI, 0x7a2018, 0xe8dcc0, i === 1 || i === 4, CHERRY);
  f.draw((k, _p, sheet) => k.at((CAR.x0 + CAR.x1) / 2, 0, z1 - 0.42, Math.PI, () => {
    const w = CAR.x1 - CAR.x0 + 0.5; const m = vcMat(0.4, 0.1);
    // the side of the car: wood under the windows and between them, brass lines, the board with the name, half a roof
    k.box(m, CHERRY, 0, 0.55, 0.05, w, 1.1, 0.1); k.box(m, 0x7e3622, 0, 0.55, 0.11, w - 0.3, 0.7, 0.02); k.box(m, MAROON, 0, 2.86, 0.05, w, 0.62, 0.1);
    for (let i = 0; i <= CAR.n; i++) { const u = (CAR.x0 + CAR.x1) / 2 - (booths[0] - 1.575 + i * 3.15); k.box(m, CHERRY, u, 1.85, 0.07, 0.62, 1.6, 0.14); k.box(vcMat(0.3, 0.7), BRASS, u, 2.02, 0.2, 0.05, 0.3, 0.1); k.cyl(glowMat(), 0xffd898, u, 2.24, 0.24, 0.1, 0.06, 0.18, 10); }
    for (const x of booths) {
      const u = (CAR.x0 + CAR.x1) / 2 - x;
      for (const s of [-1, 1]) { k.box(vcMat(0.35, 0.6), BRASS, u + s * 1.27, 1.84, 0.1, 0.05, 1.46, 0.06); for (let q = 0; q < 4; q++) k.cyl(vcMat(0.9), q % 2 ? 0x9a2a2a : 0x7a1c20, u + s * (1.2 - q * 0.075), 1.92, 0.13, 0.03, 0.045, 1.24, 6); }
      for (const y of [1.12, 2.55]) k.box(vcMat(0.35, 0.6), BRASS, u, y, 0.1, 2.6, 0.05, 0.08); k.cyl(vcMat(0.3, 0.7), BRASS, u, 2.52, 0.15, 0.015, 0.015, 2.6, 6, 0, 0, Math.PI / 2);
      k.cyl(vcMat(0.35, 0.7), BRASS, u + 0.1, 0.8, 0.72, 0.05, 0.07, 0.02, 10); k.cyl(vcMat(0.35, 0.7), BRASS, u + 0.1, 0.88, 0.72, 0.012, 0.012, 0.16, 6); k.cyl(vcMat(0.8), 0xd84a3a, u + 0.1, 1, 0.72, 0.1, 0.13, 0.12, 12); k.add(new THREE.SphereGeometry(0.04, 7, 5), glowMat(), 0xffe0a0, u + 0.1, 0.96, 0.72);
    }
    for (const y of [2.58, 3.15]) k.box(vcMat(0.35, 0.6), BRASS, 0, y, 0.11, w, 0.035, 0.04); 
    const n = 8; for (let i = 0; i < n; i++) { const [a, c] = [(i * Math.PI) / 2 / n, ((i + 1) * Math.PI) / 2 / n]; const [p, q] = [[2.1 * Math.sin(a), 2.72 + 0.62 * Math.cos(a)], [2.1 * Math.sin(c), 2.72 + 0.62 * Math.cos(c)]]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); k.box(vcMat(0.6), 0xd8c49a, 0, (p[1] + q[1]) / 2, (p[0] + q[0]) / 2, w, 0.05, l + 0.03, 0, Math.atan2(p[1] - q[1], q[0] - p[0])); k.box(m, 0x2a2226, 0, (p[1] + q[1]) / 2 + 0.06, (p[0] + q[0]) / 2, w + 0.2, 0.05, l + 0.05, 0, Math.atan2(p[1] - q[1], q[0] - p[0])); }
    k.box(vcMat(0.35, 0.6), BRASS, 0, 2.72, 2.12, w + 0.2, 0.08, 0.06);
    // (the name on the edge of the roof, where it reads from the floor)
    k.box(m, MAROON, 0, 2.98, 2.14, w + 0.2, 0.46, 0.06); k.box(vcMat(0.35, 0.6), BRASS, 0, 3.23, 2.14, w + 0.2, 0.05, 0.1); for (const u of [-4.2, 4.2]) sheet.quad(k, mail, u, 2.98, 2.175, 5.6, 0.4);
    for (const u of booths.map((x) => (CAR.x0 + CAR.x1) / 2 - x)) { k.cyl(vcMat(0.3, 0.7), BRASS, u, 3.2, 0.9, 0.1, 0.13, 0.06, 12); k.add(new THREE.SphereGeometry(0.12, 10, 6), glowMat(), 0xffdca8, u, 3.12, 0.9); }
    for (const u of [-w / 2 - 0.02, w / 2 + 0.02]) { k.cyl(m, MAROON, u, 1.36, 2.06, 0.06, 0.06, 2.72, 10); k.cyl(vcMat(0.35, 0.6), BRASS, u, 0.1, 2.06, 0.1, 0.12, 0.2, 10); }
  }));
  for (const x of [CAR.x0 - 0.27, CAR.x1 + 0.27]) b.collider(x - 0.1, x + 0.1, z1 - 2.6, z1 - 2.36, 0, 2.7, true);

  // ---- tables, dancers, the rails that end at the stage
  for (const [i, x] of [7920.6, 7924.8, 7929].entries()) { patioTable(f, x, -2019.2, WALNUT, 0x7a4c28, IRON, [2, 0, 3][i]); patioTable(f, x, -2030.4, WALNUT, 0x7a4c28, IRON, [1, 2, 0][i]); }
  f.draw((k) => inlay(k, true, CASINO_TO_RAILHEAD.z, x0 + 0.4, STAGE.x - 0.4));
  idlers(f, [[7935.4, -2022.4, Math.PI / 2, 0xe8a02a], [7934.6, -2023.4, 1.3, 0x2a9a5a], [7935.8, -2027.2, Math.PI / 2, 0xf2f2f2], [7934.4, -2028.4, 1.9, 0x8a3ad8], [7935.2, -2029.8, 1.7, 0xd83a3a], [7933.6, -2020.6, 1.8, 0x2a5ad8]]);

  // ---- the shed: trusses of iron, lamps of a yard, a crossing at the way in, tonight's bill
  f.draw((k, _p, sheet) => {
    const m = vcMat(0.5, 0.4);
    for (const x of [7920.4, 7926.2, 7932]) { log(k, [x, 5.4, z0 + 0.4], [x, 5.4, z1 - 0.4], 0.06, 0x2a2420, 6); const n = 10; for (let i = 0; i < n; i++) { const at = (q: number): [number, number, number] => [x, 5.4 + (1 - Math.abs((2 * q) / n - 1)) * 1.3, z0 + 0.4 + (q * (z1 - z0 - 0.8)) / n]; log(k, at(i), at(i + 1), 0.055, 0x2a2420, 6); const [p, q] = [at(i), at(i + 1)]; log(k, [x, 5.4, i % 2 ? p[2] : q[2]], i % 2 ? q : p, 0.03, 0x3a302a, 5); }
      for (const z of [-2033, -2028.6, -2021.4, -2016.8]) { k.cyl(m, IRON, x, 4.95, z, 0.012, 0.012, 0.9, 5); k.cyl(m, 0x1f4a3c, x, 4.46, z, 0.06, 0.34, 0.18, 14); k.add(new THREE.SphereGeometry(0.1, 8, 6), glowMat(), 0xffcc88, x, 4.36, z); } }
    for (let i = 0; i < 9; i++) k.box(vcMat(0.8), i % 2 ? 0x1c1614 : 0x241c18, (x0 + x1) / 2, h - 0.12, z0 + 1.6 + i * 2.85, x1 - x0 - 0.9, 0.08, 1.4);
    for (const z of [z0 + 0.55, z1 - 0.55]) k.box(vcMat(0.6), 0x2a1610, (x0 + x1) / 2, h - 0.2, z, x1 - x0 - 0.8, 0.3, 0.3); for (const x of [x0 + 0.55, x1 - 0.55]) k.box(vcMat(0.6), 0x2a1610, x, h - 0.2, (z0 + z1) / 2, 0.3, 0.3, z1 - z0 - 0.8);
    // the crossing: two boards nailed to a cross beside the way in, its lamps blink (below)
    for (const s of [-1, 1]) k.at(x0 + 0.5, 0, CASINO_TO_RAILHEAD.z + s * 4.5, Math.PI / 2, () => {
      k.cyl(m, 0xe8e0d0, 0, 1.7, 0.02, 0.05, 0.05, 3.4, 8);
      for (const [i, t] of [0.72, -0.72].entries()) { const g = new THREE.BoxGeometry(1.9, 0.33, 0.03).rotateZ(t); k.add(g, vcMat(0.5), 0xf0e8d8, 0, 3.05, 0.08 + i * 0.05); const q = new THREE.PlaneGeometry(1.8, 0.3); uvTo(q, cross[i], sheet.size); q.rotateZ(t); k.add(q, sheet.lit(), 0xffffff, 0, 3.05, 0.1 + i * 0.05); }
      k.box(vcMat(0.6), 0x141212, 0, 2.05, 0.08, 1.1, 0.1, 0.08); for (const u of [-0.42, 0.42]) k.cyl(vcMat(0.6), 0x141212, u, 2.05, 0.1, 0.23, 0.23, 0.05, 20, 0, Math.PI / 2);
    });
    framed(k, sheet, tonight, x0 + 0.46, 2.3, -2032.2, Math.PI / 2, 1.5, 1.96);
    framed(k, sheet, bills[0], x0 + 0.46, 2.3, -2017.6, Math.PI / 2, 1.3, 1.82); framed(k, sheet, bills[1], 7936, 2.5, z1 - 0.46, Math.PI, 1.3, 1.82); framed(k, sheet, bills[0], 7934.4, 2.5, z0 + 0.46, 0, 1.3, 1.82);
    // a pair of wheels against the wall
    for (const s of [-1, 1]) { k.add(new THREE.TorusGeometry(0.62, 0.07, 7, 28), m, 0x6a2a20, 7939.8 + s * 0.9, 0.7, z1 - 0.66, 0, -0.14); k.cyl(m, IRON, 7939.8 + s * 0.9, 0.7, z1 - 0.66, 0.1, 0.1, 0.16, 10, 0, Math.PI / 2 - 0.14); for (let i = 0; i < 5; i++) k.box(m, 0x6a2a20, 7939.8 + s * 0.9, 0.7, z1 - 0.66, 1.2, 0.05, 0.04, 0, -0.14, (i * Math.PI) / 5); }
  });
  b.collider(7938.2, 7941.4, z1 - 0.86, z1 - 0.4, 0, 1.3, true);
  b.light(0xffa860, 7, 11, TAP.x, 2.8, TAP.z + 2.6, 0.9); b.light(0xffc890, 7, 12, 7926, 2.6, z1 - 1.6, 0.9); b.light(0xff8a50, 9, 12, STAGE.x - 1.4, 3.4, STAGE.z, 0.9);
  const gate = gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: CASINO_TO_RAILHEAD.z, width: CASINO_TO_RAILHEAD.half * 2 }]);
  f.finish('bou-railhead', gate);

  // ---- what moves: the land outside the car, the arms of the signals, the lamps of the crossing
  lazyInterior(b, 'interior:bou-railhead', gate, (group) => {
    const land = canvasTex(1024, 128, desert, true);
    const k = new Kit();
    // (seen from inside, facing the wall: one long picture behind all five windows)
    for (const [i, x] of booths.entries()) { const g = new THREE.PlaneGeometry(2.56, 1.44); const uv = g.attributes.uv as THREE.BufferAttribute; for (let q = 0; q < uv.count; q++) uv.setX(q, ((4 - i) * 3.15 + uv.getX(q) * 2.56) / 15.75); g.rotateY(Math.PI); k.add(g, mapGlow(land), 0xd8ccc0, x, 1.84, z1 - 0.45); }
    k.flush(group);
    const arms = MASTS.map((z, i) => { const a = new THREE.Group(); const q = new Kit(); const s = i ? -1 : 1; q.box(vcMat(0.5), i ? 0xc8342a : 0xe8b020, 0, 0, s * 0.62, 0.05, 0.26, 1.24); q.box(vcMat(0.5), 0xf0e8d8, -0.004, 0, s, 0.056, 0.262, 0.14); q.box(vcMat(0.5), IRON, 0, 0, s * -0.16, 0.06, 0.34, 0.3); for (const [y, c] of [[0.08, 0xff3020], [-0.08, 0x30ff70]] as const) q.cyl(glowMat(), c, -0.03, y, s * -0.2, 0.055, 0.055, 0.04, 10, 0, 0, Math.PI / 2); q.flush(a); a.position.set(STAGE.x - 0.42, 4.5, z); group.add(a); return a; });
    const lamps = [0, 1].map((side) => { const m = new THREE.MeshBasicMaterial({ color: 0xff2818 }); const o = new THREE.InstancedMesh(new THREE.CircleGeometry(0.15, 16).rotateY(Math.PI / 2), m, 2); for (const [i, s] of [-1, 1].entries()) o.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x0 + 0.64, 2.05, CASINO_TO_RAILHEAD.z + s * 4.5 + (side ? 0.42 : -0.42))); o.frustumCulled = false; group.add(o); return m; });
    return [(t) => {
      land.offset.x = (t * 0.045) % 1;
      for (const [i, a] of arms.entries()) { const c = (t * 0.11 + i * 0.5) % 1; const up = Math.min(1, Math.max(0, c < 0.5 ? (c - 0.42) * 14 : 1 - (c - 0.92) * 14)); a.rotation.x = (i ? 1 : -1) * 0.75 * up; }
      for (const [i, m] of lamps.entries()) m.color.setHex(Math.floor(t * 1.4) % 2 === i ? 0xff3020 : 0x3a0c08);
    }];
  });
}
