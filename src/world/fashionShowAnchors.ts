import type { WorldBuilder } from './builder';
import { Kit, vcMat } from './interiorKit';
import { neonSign } from './props';
import { rng } from './textures';
import { decor } from './usable';

/*
 * The Fashion Show's five anchor stores (north-a). northStrip.ts raises the solid boxes behind the mall
 * (x −146…−104) in the five slices listed in ANCHORS below, south to north: Neiman Marcus, Saks Fifth Avenue,
 * Nordstrom, Macy's, Dillard's; this dresses them so they stop reading as white blocks: stone piers and window
 * bands, Neiman's louvered Spring Mountain face, parapets, rooftop plant on Neiman and Saks, and a rooftop
 * parking garage on each of the other three (deck, bays, parked cars, light poles, a stair tower with a P sign,
 * and Dillard's shade structure), all merged into two meshes, plus the store names on the faces a person on the
 * roads around the mall can actually see.
 */

const X_W = -146; // the anchors' west face (toward the x = −160 garage road)
const X_E = -104; // their east face (above the mall roof)
const HALF_PI = Math.PI / 2;

interface Anchor {
  name: string;
  z0: number; // south face
  z1: number; // north face
  h: number;
  stone: number;
  glass: number;
  pier: number;
  louver?: boolean;
  /** a rooftop parking garage instead of plant */
  deck?: { tower: number; shade?: boolean };
  /** an accent band under the parapet on the west face */
  band?: number;
  sign: { bg: string; fg: string };
}

// the slices are shared with northStrip.ts (the solid boxes) and the portals on the mall's west wall (fashionShowMall.ts)
export const ANCHORS: Anchor[] = [
  { name: 'NEIMAN MARCUS', z0: -420.5, z1: -431.2, h: 17, stone: 0xcdbfa6, glass: 0x2a3138, pier: 0xe4d8c0, louver: true, sign: { bg: '#1c1916', fg: '#e8dcc0' } },
  { name: 'SAKS FIFTH AVENUE', z0: -431.6, z1: -442.1, h: 16, stone: 0xf0efe9, glass: 0x1c2229, pier: 0xffffff, sign: { bg: '#101010', fg: '#ffffff' } },
  { name: 'NORDSTROM', z0: -442.5, z1: -453.3, h: 18, stone: 0xb9bcc2, glass: 0x24323f, pier: 0xdadde2, deck: { tower: 0xb9bcc2 }, sign: { bg: '#0e0e10', fg: '#ffffff' } },
  { name: "MACY'S", z0: -453.7, z1: -464.3, h: 17, stone: 0xd1b896, glass: 0x2a2a2e, pier: 0xe8dcc4, band: 0xc8102e, deck: { tower: 0xc8102e }, sign: { bg: '#c8102e', fg: '#ffffff' } },
  { name: "DILLARD'S", z0: -464.7, z1: -475, h: 16, stone: 0xe6dccb, glass: 0x1f2a2a, pier: 0xf4eee0, band: 0x16382e, deck: { tower: 0x16382e, shade: true }, sign: { bg: '#16382e', fg: '#f0e4c4' } },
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

/**
 * A rooftop parking garage: the deck, a painted row of bays along the north parapet with cars in most of them,
 * an aisle along the south side, light poles, a stair tower at the west end with a lit P, and optionally a shade
 * structure over the middle bays. `seed` varies the fill from one deck to the next.
 */
function rooftopDeck(k: Kit, a: Anchor, seed: number): void {
  const road = vcMat(0.95);
  const metal = vcMat(0.5, 0.5);
  const P = vcMat(0.8);
  const r = rng(seed);
  const deckY = a.h;
  const north = Math.min(a.z0, a.z1) + 1.2;
  const south = Math.max(a.z0, a.z1) - 1.2;
  const zc = (north + south) / 2;
  const rowZ = north + 2.5; // car centres
  const xc = (X_W + X_E) / 2;
  k.box(road, 0x3a3a3e, xc, deckY + 0.05, zc, X_E - X_W - 1.2, 0.1, south - north);
  // bay lines (one per car) and the aisle's centre dashes
  for (let x = X_W + 8; x < X_E - 2; x += 3.0) k.box(road, 0xe8e8e8, x, deckY + 0.11, rowZ, 0.1, 0.02, 5.2);
  for (let x = X_W + 12; x < X_E - 6; x += 4.5) k.box(road, 0xe8d060, x, deckY + 0.11, north + 6.2, 1.8, 0.02, 0.1);
  const carColors = [0xb02a2a, 0x2a4a9a, 0xd8d8dc, 0x2a2a2e, 0x8a8f94, 0x1c6a3a, 0xd8a62a, 0x6a2a7a, 0xe8e4dc];
  for (let i = 0; i < 10; i++) {
    if (r() < 0.22) continue;
    const x = X_W + 9.5 + i * 3.0;
    const col = carColors[Math.floor(r() * carColors.length)];
    const long = r() < 0.3; // an SUV
    k.box(vcMat(0.4, 0.3), col, x, deckY + 0.7, rowZ, 1.7, long ? 1.4 : 1.2, 4.0);
    k.box(vcMat(0.2, 0.6), 0x182028, x, deckY + (long ? 1.5 : 1.35), rowZ, 1.5, 0.5, long ? 2.6 : 2.0);
  }
  // light poles along the south parapet
  for (let x = X_W + 6; x < X_E - 2; x += 9) {
    k.box(metal, 0x2a2c30, x, deckY + 3.3, south + 0.6, 0.18, 6.4, 0.18);
    k.box(metal, 0xfff2cc, x, deckY + 6.5, south + 0.6, 1.2, 0.14, 0.5);
  }
  // the stair tower at the west end, a door onto the deck, and a lit P over it
  const tx = X_W + 3.4;
  k.box(P, a.deck!.tower, tx, deckY + 1.8, north + 1.7, 5.0, 3.6, 3.0);
  k.box(P, 0xe8e4dc, tx, deckY + 3.7, north + 1.7, 5.4, 0.25, 3.4);
  k.box(vcMat(0.3, 0.4), 0x182028, tx, deckY + 1.1, north + 3.22, 1.4, 2.2, 0.06);
  const deckDoor = k.world(tx, 0, north + 4.7);
  decor('door', deckDoor.x, deckDoor.z, 'stair-tower door on a rooftop parking deck 16 to 18 m up: no way onto the roof, a skyline detail');
  k.box(vcMat(0.4), 0x1d4a9a, tx + 1.5, deckY + 2.5, north + 3.23, 1.0, 1.0, 0.05);
  {
    const cx = tx + 1.5;
    const cy = deckY + 2.5;
    const zf = north + 3.27;
    const W = vcMat(0.4);
    k.box(W, 0xffffff, cx - 0.17, cy, zf, 0.16, 0.7, 0.03);
    k.box(W, 0xffffff, cx, cy + 0.27, zf, 0.45, 0.15, 0.03);
    k.box(W, 0xffffff, cx, cy + 0.03, zf, 0.45, 0.15, 0.03);
    k.box(W, 0xffffff, cx + 0.17, cy + 0.15, zf, 0.14, 0.4, 0.03);
  }
  if (a.deck!.shade) {
    // a steel-and-fabric shade structure over the middle bays
    const s0 = X_W + 14;
    const s1 = X_E - 12;
    for (let x = s0; x <= s1 + 0.1; x += 6) {
      k.box(metal, 0x4a4e56, x, deckY + 1.6, rowZ - 2.6, 0.22, 3.2, 0.22);
      k.box(metal, 0x4a4e56, x, deckY + 1.6, rowZ + 2.6, 0.22, 3.2, 0.22);
    }
    k.box(vcMat(0.9), 0xe8dfc8, (s0 + s1) / 2, deckY + 3.35, rowZ, s1 - s0 + 0.8, 0.12, 6.2);
    k.box(metal, 0x4a4e56, (s0 + s1) / 2, deckY + 3.22, rowZ - 3.1, s1 - s0 + 0.8, 0.14, 0.14);
    k.box(metal, 0x4a4e56, (s0 + s1) / 2, deckY + 3.22, rowZ + 3.1, s1 - s0 + 0.8, 0.14, 0.14);
  }
}

export function buildFashionAnchors(b: WorldBuilder): void {
  const k = new Kit();
  const metal = vcMat(0.5, 0.5);
  const P = vcMat(0.8);
  for (let i = 0; i < ANCHORS.length; i++) {
    const a = ANCHORS[i];
    const zc = (a.z0 + a.z1) / 2;
    const depth = Math.abs(a.z0 - a.z1);
    // west face (full height) and east face above the mall roof (y 13+)
    windows(k, 'W', X_W, a.z1, a.z0, 3.0, a.h - 1.2, a.glass, a.pier, a.louver);
    windows(k, 'E', X_E, a.z1, a.z0, 13.6, a.h - 0.6, a.glass, a.pier, a.louver);
    parapet(k, X_W, X_E, a.z1, a.z0, a.h, a.pier);
    if (a.band) {
      // Macy's red and Dillard's green: a band under the parapet and a base course along the west face
      k.box(P, a.band, X_W - 0.12, a.h - 0.9, zc, 0.3, 0.9, depth - 0.3);
      k.box(P, a.band, X_W - 0.12, 0.45, zc, 0.3, 0.9, depth - 0.3);
    }
    if (a.deck) rooftopDeck(k, a, 9100 + i * 17);
    else for (let j = 0; j < 3; j++) k.box(metal, 0x8e939b, X_W + 8 + j * 11, a.h + 1.2, zc + (j % 2 ? 2 : -2), 5, 2.4, 3.2); // rooftop plant
  }
  // Neiman Marcus's south face (Spring Mountain Rd side): the louvered front with a black-and-gold name
  const nm = ANCHORS[0];
  windows(k, 'S', nm.z0 + 0.04, X_W, X_E, 2.0, nm.h - 1.2, nm.glass, nm.pier, true);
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
  // Dillard's is the last store before Fashion Show Dr: its north face carries its name for the road (northCrossRoads.ts has the others)
  const di = ANCHORS[4];
  b.add(neonSign(di.name, di.sign.bg, di.sign.fg, 12, 1.8, undefined, 0.3), -125, di.h - 3.2, di.z1 - 0.2, Math.PI);
}
