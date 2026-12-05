import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { lightPool } from './backOfHouse';
import { FrontCluster } from './frontKit';
import { glowMat, vcMat } from './interiorKit';
import { paintSign, type SignSpec } from './linqAtlas';
import { canvasTex } from './themedKit';
import { decor } from './usable';

/*
 * The Bellagio's service side on Frank Sinatra Dr. The hotel is a six-segment arc (westSide.ts curvedTower at
 * (-65, 70), r 86); its three even segments carry a dark plinth with a cream "storefront" band all the way round,
 * which on the road side read as 90 m of blank wall with a glowing stripe. A real hotel's back is a receiving
 * dock: roll-up doors with numbers, an employee entrance with its canopy and exit light, meters and louvres,
 * a fire-department connection, a camera, wall packs that light the kerb at night. Each face is dressed in the
 * segment's own frame (its plinth face is the plane 8.4 m out from the segment centre), a hand's breadth deep so
 * Lou can still walk the sidewalk in front of it.
 */

const CX = -65;
const CZ = 70;
const R = 86;
const A0 = 0.84 * Math.PI;
const A1 = 1.16 * Math.PI;
const N = 6;
const FACE = 8.4; // plinth face, local z (tower depth 16 / 2 + 0.4)
const HALF = 7.9; // plinth half-width along the face

// ---------------------------------------------------------------- the lettering: one small canvas of plates
const sg = (text: string, fg: string, bg: string, w: number, h: number, o: Partial<SignSpec> = {}): SignSpec => ({ text, fg, bg, style: 'sans', look: 'panel', w, h, ...o });
const PLATES: Array<[string, SignSpec]> = [];
for (let i = 1; i <= 6; i++) PLATES.push([`dock${i}`, sg(`DOCK ${i}`, '#ffffff', '#1d4a8a', 160, 80, { border: '#ffffff' })]);
PLATES.push(['receiving', sg('BELLAGIO RECEIVING', '#f6e7c0', '#241a12', 960, 96, { border: '#c9a24a' })]);
PLATES.push(['deliveries', sg('DELIVERIES', '#f6e7c0', '#241a12', 480, 80, { border: '#c9a24a' })]);
PLATES.push(['employees', sg('EMPLOYEE ENTRANCE', '#ffffff', '#1c5a3a', 384, 80, { border: '#ffffff' })]);
PLATES.push(['staff', sg('STAFF ONLY', '#ffffff', '#8a1a1a', 256, 64, { border: '#ffffff' })]);
PLATES.push(['fdc', sg('FIRE DEPT CONNECTION', '#ffffff', '#b01c1c', 256, 64, { border: '#ffffff' })]);
const AW = 1024;
const AH = 336;
const RECTS = new Map<string, [number, number, number, number]>();
{
  let x = 0;
  let y = 0;
  let row = 0;
  for (const [name, s] of PLATES) {
    const w = s.w ?? 256;
    const h = s.h ?? 64;
    if (x + w > AW) {
      x = 0;
      y += row + 4;
      row = 0;
    }
    RECTS.set(name, [x, y, w, h]);
    x += w + 4;
    row = Math.max(row, h);
  }
}

interface Piece {
  /** Local x along the face (centre) and what stands there. */
  at: number;
  kind: 'dock' | 'dockOpen' | 'employee' | 'utility' | 'fire' | 'plate' | 'camera';
  /** dock number, or the plate's atlas name and width. */
  n?: number;
  name?: string;
  w?: number;
}

/** Segment index (curvedTower i) → the pieces on its face. Docks are 3.8 apart; the face is 15.8 wide. */
const FACES: Array<{ seg: number; pieces: Piece[] }> = [
  {
    seg: 2,
    pieces: [
      { at: -5.6, kind: 'dock', n: 1 },
      { at: -1.8, kind: 'dockOpen', n: 2 },
      { at: 2.0, kind: 'dock', n: 3 },
      { at: -1.8, kind: 'plate', name: 'receiving', w: 7.4 },
      { at: 5.9, kind: 'employee' },
      { at: 7.2, kind: 'camera' },
    ],
  },
  {
    seg: 0,
    pieces: [
      { at: -5.8, kind: 'employee' },
      { at: -2.5, kind: 'utility' },
      { at: 1.9, kind: 'dockOpen', n: 4 },
      { at: 5.7, kind: 'dock', n: 5 },
      { at: 3.8, kind: 'plate', name: 'deliveries', w: 3.0 },
      { at: -7.2, kind: 'camera' },
    ],
  },
  {
    seg: 4,
    pieces: [
      { at: -5.6, kind: 'dock', n: 6 },
      { at: -5.6, kind: 'plate', name: 'deliveries', w: 3.0 },
      { at: -1.9, kind: 'utility' },
      { at: 1.4, kind: 'employee' },
      { at: 4.9, kind: 'fire' },
      { at: 7.2, kind: 'camera' },
    ],
  },
];

function frame(i: number): { x: number; z: number; rot: number; top: number } {
  const k = (i + 0.5) / N;
  const a = A0 + k * (A1 - A0);
  // curvedTower gives each segment h = 47 * (0.86 + 0.14 sin(k pi)); tower() makes its podium a tenth of that, 3.4 to 6 m
  const top = Math.min(6, Math.max(3.4, 47 * (0.86 + 0.14 * Math.sin(k * Math.PI)) * 0.1));
  return { x: CX + Math.cos(a) * R, z: CZ + Math.sin(a) * R, rot: -a + Math.PI / 2, top };
}

export function buildMidStripService(b: WorldBuilder): void {
  const galv = vcMat(0.45, 0.45);
  const paint = vcMat(0.85);
  const dark = vcMat(0.7);
  const lamp = glowMat();
  const map = canvasTex(AW, AH, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, AW, AH);
    for (const [name, s] of PLATES) {
      const [x, y, w, h] = RECTS.get(name)!;
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      paintSign(s)(ctx, w, h);
      ctx.restore();
    }
  });
  const sm = b.nightGlow(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.5 }), 0.22, 1.0);
  const c = new FrontCluster(-152, 78, 95);
  const k = c.k;
  const Z = FACE + 0.06; // relief starts a hair off the plinth
  let T = 4.7; // the podium height of the face being dressed (the plinth top; the canopy ledge sits on it)
  let DH = 3.0; // roll-up door height

  /** A lettered plate facing out (local +z), its atlas rect mapped onto a quad. */
  const plate = (name: string, x: number, y: number, w: number, h: number): void => {
    const [rx, ry, rw, rh] = RECTS.get(name)!;
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (rx + uv.getX(i) * rw) / AW, 1 - (ry + (1 - uv.getY(i)) * rh) / AH);
    k.add(g, sm, 0xffffff, x, y, Z + 0.1);
  };

  const dock = (x: number, n: number, open: boolean): void => {
    for (const s of [-1, 1]) k.box(paint, 0xe8b923, x + s * 1.62, (DH + 0.3) / 2, Z + 0.07, 0.14, DH + 0.3, 0.14); // yellow frame
    k.box(paint, 0xe8b923, x, DH + 0.2, Z + 0.07, 3.38, 0.2, 0.14);
    if (open) {
      k.box(dark, 0x07070a, x, 1.2, Z + 0.04, 3.0, 2.2, 0.04); // the open bay
      k.box(lamp, 0xd2a96a, x, 1.25, Z + 0.07, 2.5, 1.7, 0.02); // lit dock inside
      k.box(paint, 0xa5794a, x - 0.75, 0.45, Z + 0.09, 0.8, 0.7, 0.03); // cartons and a wrapped pallet on the dock floor
      k.box(paint, 0xb98f5c, x - 0.7, 1.0, Z + 0.09, 0.6, 0.4, 0.03);
      k.box(paint, 0xe4e2dc, x + 0.7, 0.8, Z + 0.09, 0.9, 1.3, 0.03);
      k.box(dark, 0x5a4026, x + 0.7, 0.12, Z + 0.09, 1.0, 0.16, 0.03);
      k.box(galv, 0xb9bec4, x, (2.4 + DH + 0.1) / 2, Z + 0.1, 3.0, DH - 2.3, 0.1); // the door rolled up
      for (let y = 2.45; y < DH + 0.05; y += 0.26) k.box(galv, 0x7f858c, x, y, Z + 0.16, 3.0, 0.025, 0.03);
      k.box(paint, 0xe8b923, x, 0.14, Z + 0.3, 2.6, 0.08, 0.5); // dock plate
    } else {
      k.box(galv, 0xb9bec4, x, DH / 2 + 0.1, Z + 0.1, 3.0, DH, 0.1);
      for (let y = 0.35; y < DH + 0.05; y += 0.26) k.box(galv, 0x7f858c, x, y, Z + 0.16, 3.0, 0.025, 0.03);
    }
    for (const s of [-1, 1]) k.box(dark, 0x161618, x + s * 1.3, 0.95, Z + 0.17, 0.3, 0.5, 0.18); // bumpers
    plate(`dock${n}`, x, DH + 0.65, 0.9, 0.45);
    const dp = k.world(x, 0, Z + 1.5);
    decor('door', dp.x, dp.z, 'service-dock bay: back of house, the deliveries come in here and nobody walks in');
  };

  const employee = (x: number): void => {
    k.box(paint, 0x2d3036, x, 1.25, Z + 0.07, 1.35, 2.5, 0.12); // frame and door
    k.box(dark, 0x40454c, x - 0.3, 1.2, Z + 0.15, 0.5, 2.3, 0.05);
    k.box(dark, 0x40454c, x + 0.3, 1.2, Z + 0.15, 0.5, 2.3, 0.05);
    k.box(lamp, 0xfff0c8, x, 1.9, Z + 0.19, 0.9, 0.3, 0.02); // the wire-glass strip
    k.box(galv, 0xb9bec4, x, 2.78, Z + 0.55, 1.9, 0.1, 1.0); // canopy
    k.box(lamp, 0xfff2d6, x, 2.7, Z + 0.7, 0.5, 0.06, 0.2); // under-canopy light
    k.box(lamp, 0x3dd16a, x - 0.7, 3.05, Z + 0.1, 0.34, 0.14, 0.04); // exit light
    k.box(dark, 0x1a1c20, x + 0.95, 1.3, Z + 0.12, 0.16, 0.26, 0.06); // card reader
    k.box(lamp, 0x30ff60, x + 0.95, 1.38, Z + 0.16, 0.06, 0.06, 0.02);
    plate('employees', x, 3.5, 2.6, 0.54);
    const p = k.world(x, 0, Z + 2.0);
    decor('door', p.x, p.z, 'employee entrance: back of house, staff only');
    lightPool(b, p.x, p.z, 7);
  };

  const utility = (x: number): void => {
    k.box(galv, 0x8f959c, x - 0.6, 1.5, Z + 0.1, 1.2, 1.0, 0.18); // panel
    k.box(dark, 0x2a2d32, x - 0.6, 1.5, Z + 0.2, 0.5, 0.4, 0.04);
    for (let i = 0; i < 3; i++) k.box(paint, 0xd9d4c8, x + 0.25 + i * 0.28, 1.4, Z + 0.1, 0.2, 0.3, 0.14); // meters
    k.box(dark, 0x2f3338, x, 3.4, Z + 0.09, 1.7, 0.95, 0.1); // louvre
    for (let i = 0; i < 6; i++) k.box(galv, 0x8a9096, x, 3.0 + i * 0.15, Z + 0.15, 1.6, 0.04, 0.06);
    for (const dx of [-0.9, 0.95]) k.box(paint, 0x3a6aa8, x + dx, 0.15 + (T - 0.3) / 2, Z + 0.1, 0.1, T - 0.3, 0.1); // conduit
    k.box(paint, 0xe8b923, x + 0.55, 0.9, Z + 0.1, 0.08, 1.7, 0.08); // gas riser
    k.box(lamp, 0xffe6b0, x - 1.2, T - 0.35, Z + 0.1, 0.4, 0.2, 0.2); // wall pack
  };

  const fire = (x: number): void => {
    k.box(paint, 0xc8a24a, x, 0.95, Z + 0.1, 0.7, 0.45, 0.2); // brass siamese connection
    for (const s of [-1, 1]) k.cyl(galv, 0xd8b45a, x + s * 0.17, 0.95, Z + 0.3, 0.07, 0.07, 0.2, 8, 0, Math.PI / 2);
    plate('fdc', x, 1.7, 1.2, 0.3);
    plate('staff', x - 1.5, 2.1, 0.8, 0.2);
  };

  const camera = (x: number): void => {
    k.box(dark, 0x2a2d32, x, T - 0.4, Z + 0.2, 0.1, 0.1, 0.4);
    k.cyl(dark, 0x14161a, x, T - 0.5, Z + 0.4, 0.13, 0.17, 0.2, 10);
  };

  for (const f of FACES) {
    const fr = frame(f.seg);
    T = fr.top;
    DH = Math.min(3.0, T - 1.45);
    k.at(fr.x, 0, fr.z, fr.rot, () => {
      // a painted service wall over the plinth and its glowing storefront band: this is the back of the house, not a shop window row
      k.box(paint, 0x70655a, 0, 0.08 + (T - 0.12) / 2, FACE + 0.04, 2 * HALF, T - 0.12, 0.06);
      for (const p of f.pieces) {
        if (p.kind === 'dock') dock(p.at, p.n ?? 1, false);
        else if (p.kind === 'dockOpen') dock(p.at, p.n ?? 1, true);
        else if (p.kind === 'employee') employee(p.at);
        else if (p.kind === 'utility') utility(p.at);
        else if (p.kind === 'fire') fire(p.at);
        else if (p.kind === 'camera') camera(p.at);
        else if (p.kind === 'plate') plate(p.name!, p.at, T - (p.name === 'receiving' ? 0.45 : 0.4), p.w!, p.name === 'receiving' ? 0.74 : 0.46);
      }
    });
  }
  c.flush(b);
}
