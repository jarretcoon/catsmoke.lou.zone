import type { WorldBuilder } from './builder';
import { Kit, vcMat } from './interiorKit';
import { neonSign } from './props';

/*
 * The Fashion Show's anchor stores (north-a). northStrip.ts still raises the three solid boxes behind
 * the mall (Neiman Marcus, Saks Fifth Avenue, Nordstrom, x −146…−104); this dresses them so they stop
 * reading as white blocks: stone piers and window bands, Neiman's louvered Spring Mountain face, parapets,
 * rooftop plant and a rooftop parking deck on Nordstrom with its light poles, all merged into two meshes,
 * plus the store names on the faces a person on the roads around the mall can actually see.
 */

const X_W = -146; // the anchors' west face (toward the x = −160 garage road)
const X_E = -104; // their east face (above the mall roof)
const HALF_PI = Math.PI / 2;

interface Anchor {
  name: string;
  z0: number;
  z1: number;
  h: number;
  stone: number;
  glass: number;
  pier: number;
  louver?: boolean;
  sign: { bg: string; fg: string };
}

const ANCHORS: Anchor[] = [
  { name: 'NEIMAN MARCUS', z0: -420.5, z1: -438.5, h: 17, stone: 0xcdbfa6, glass: 0x2a3138, pier: 0xe4d8c0, louver: true, sign: { bg: '#1c1916', fg: '#e8dcc0' } },
  { name: 'SAKS FIFTH AVENUE', z0: -439, z1: -456.5, h: 16, stone: 0xf0efe9, glass: 0x1c2229, pier: 0xffffff, sign: { bg: '#101010', fg: '#ffffff' } },
  { name: 'NORDSTROM', z0: -457, z1: -475, h: 18, stone: 0xb9bcc2, glass: 0x24323f, pier: 0xdadde2, sign: { bg: '#0e0e10', fg: '#ffffff' } },
];

/** A row-and-column window grid on a face. `fixed` is the plane (x for W/E faces, z for S faces). */
function windows(k: Kit, face: 'W' | 'E' | 'S', fixed: number, a0: number, a1: number, y0: number, y1: number, glass: number, pier: number, louver = false): void {
  const M = vcMat(0.25, 0.5);
  const P = vcMat(0.8);
  const step = louver ? 1.5 : 3.2;
  const alongZ = face !== 'S';
  const lo = Math.min(a0, a1);
  const hi = Math.max(a0, a1);
  const out = face === 'W' ? -1 : 1;
  const n = Math.floor((hi - lo - 1.0) / step);
  const start = lo + (hi - lo - n * step) / 2;
  for (let i = 0; i < n; i++) {
    const a = start + step * (i + 0.5);
    for (let y = y0; y + 2.6 <= y1; y += 4.0) {
      const yc = y + 1.5;
      if (louver) {
        // tall bronze louver blades with dark glass between
        if (alongZ) k.box(M, glass, fixed + out * 0.05, yc, a, 0.1, 3.0, step * 0.9);
        else k.box(M, glass, a, yc, fixed + 0.05, step * 0.9, 3.0, 0.1);
        for (const dy of [-1.2, -0.4, 0.4, 1.2]) {
          if (alongZ) k.box(P, pier, fixed + out * 0.16, yc + dy, a, 0.12, 0.1, step * 0.95);
          else k.box(P, pier, a, yc + dy, fixed + 0.16, step * 0.95, 0.1, 0.12);
        }
      } else if (alongZ) k.box(M, glass, fixed + out * 0.05, yc, a, 0.1, 2.4, 2.2);
      else k.box(M, glass, a, yc, fixed + 0.05, 2.2, 2.4, 0.1);
    }
    // piers between the windows
    if (alongZ) k.box(P, pier, fixed + out * 0.1, (y0 + y1) / 2, a + step / 2, 0.2, y1 - y0, 0.34);
    else k.box(P, pier, a + step / 2, (y0 + y1) / 2, fixed + 0.1, 0.34, y1 - y0, 0.2);
  }
}

function parapet(k: Kit, x0: number, x1: number, z0: number, z1: number, h: number, color: number): void {
  const P = vcMat(0.8);
  const w = x1 - x0;
  const d = Math.abs(z1 - z0);
  const zc = (z0 + z1) / 2;
  k.box(P, color, (x0 + x1) / 2, h + 0.45, Math.min(z0, z1) + 0.2, w, 0.9, 0.4);
  k.box(P, color, (x0 + x1) / 2, h + 0.45, Math.max(z0, z1) - 0.2, w, 0.9, 0.4);
  k.box(P, color, x0 + 0.2, h + 0.45, zc, 0.4, 0.9, d);
  k.box(P, color, x1 - 0.2, h + 0.45, zc, 0.4, 0.9, d);
}

export function buildFashionAnchors(b: WorldBuilder): void {
  const k = new Kit();
  const metal = vcMat(0.5, 0.5);
  const road = vcMat(0.95);
  for (const a of ANCHORS) {
    const zc = (a.z0 + a.z1) / 2;
    // west face (full height) and east face above the mall roof (y 13+)
    windows(k, 'W', X_W, a.z1, a.z0, 3.0, a.h - 1.2, a.glass, a.pier, a.louver);
    windows(k, 'E', X_E, a.z1, a.z0, 13.6, a.h - 0.6, a.glass, a.pier, a.louver);
    parapet(k, X_W, X_E, a.z1, a.z0, a.h, a.pier);
    // rooftop plant
    if (a !== ANCHORS[2]) for (let i = 0; i < 3; i++) k.box(metal, 0x8e939b, X_W + 8 + i * 11, a.h + 1.2, zc + (i % 2 ? 3 : -3), 5, 2.4, 3.2);
  }
  // Neiman Marcus's south face (Spring Mountain Rd side): the louvered front with a black-and-gold name
  const nm = ANCHORS[0];
  windows(k, 'S', nm.z0 + 0.04, X_W, X_E, 2.0, nm.h - 1.2, nm.glass, nm.pier, true);
  // Nordstrom's rooftop parking deck: a deck, ramp, painted bays, cars and light poles
  const nd = ANCHORS[2];
  const deckY = nd.h;
  const dz0 = nd.z1 + 1.2;
  const dz1 = nd.z0 - 1.2;
  k.box(road, 0x3a3a3e, (X_W + X_E) / 2, deckY + 0.05, (dz0 + dz1) / 2, X_E - X_W - 1.2, 0.1, Math.abs(dz1 - dz0));
  for (let x = X_W + 4; x < X_E - 3; x += 3.0) k.box(road, 0xe8e8e8, x, deckY + 0.11, (dz0 + dz1) / 2 - 3, 0.1, 0.02, 5.2);
  const carColors = [0xb02a2a, 0x2a4a9a, 0xd8d8dc, 0x2a2a2e, 0x8a8f94, 0x1c6a3a, 0xd8a62a];
  for (let i = 0; i < 12; i++) {
    const x = X_W + 5.5 + i * 3.0;
    k.box(vcMat(0.4, 0.3), carColors[i % carColors.length], x, deckY + 0.7, (dz0 + dz1) / 2 - 3, 1.7, 1.2, 4.0);
    k.box(vcMat(0.2, 0.6), 0x182028, x, deckY + 1.35, (dz0 + dz1) / 2 - 3, 1.5, 0.5, 2.0);
  }
  for (let x = X_W + 6; x < X_E - 2; x += 9) {
    k.box(metal, 0x2a2c30, x, deckY + 3.3, dz1 - 0.6, 0.18, 6.4, 0.18);
    k.box(metal, 0xfff2cc, x, deckY + 6.5, dz1 - 0.6, 1.2, 0.14, 0.5);
  }
  const meshes = k.flush(b.root);
  for (const m of meshes) {
    m.castShadow = false;
    m.receiveShadow = true;
  }

  // The names, on the faces people see: the Spring Mountain Rd face, the west face and the east roofline
  b.add(neonSign('NEIMAN MARCUS', nm.sign.bg, nm.sign.fg, 22, 2.2, 'LAS VEGAS', 0.3), -125, 13.6, nm.z0 + 0.4, 0);
  for (const a of ANCHORS) {
    const zc = (a.z0 + a.z1) / 2;
    b.add(neonSign(a.name, a.sign.bg, a.sign.fg, Math.min(16, Math.abs(a.z1 - a.z0) - 2), 1.8, undefined, 0.3), X_W - 0.3, a.h - 3.2, zc, -HALF_PI);
  }
}
