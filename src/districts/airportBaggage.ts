import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BAGGAGE_DOOR as DOOR, BAGGAGE_HALL as HALL, FLIGHT_GATE, baggageWall } from '../realMap/airportHallFacts.ts';
import { viewer, type WorldBuilder } from '../world/builder';
import { GUEST_SHIRTS, Kit, buildSlots, glassMat, glowMat, peopleInGroups, ropeLine, slotBankSpots, usableDoor, vcMat, type GateBox, type PeopleLists, type SlotPlacement } from '../world/interiorKit';
import { Fitout } from '../world/newFloorKit';
import { canvasTex, fitText, lazyInterior, mapGlow, mapLit, type Px } from '../world/themedKit';
import { looksUsable } from '../world/usable';
import { lightPool, pottedPalm } from '../world/walkinKit';
import '../world/airportCatalogs';
import { flatBarCatalog } from '../flatBars';

/*
 * Terminal 1's baggage claim, made for the true-size map: the double-height hall between the curb and the garage, with six carousels, the slot machines
 * that are the first thing anybody sees of Las Vegas, the round concrete columns with their advertising, and the mezzanine with the security checkpoint
 * up two escalators. Over the middle hangs the Hacienda's Cessna 172, which stayed in the air for 64 days from this field in 1958 and 1959.
 * Its own numbers are metres from the middle of the hall: x east, z south. The curb is to the west.
 */
const { x0, x1, z0, z1, h } = HALL;
const T = 0.4;
/** The mezzanine: its edge, its floor, how thick it is. */
const MEZ = { x: 9, y: 4.6, t: 0.5 } as const;
/** The two flights: from the hall floor at `x0` up to the mezzanine's edge. */
const FLIGHT = { x0: -0.4, x1: MEZ.x, up: -3.1, down: -1.3, half: 0.6, steps: 23 } as const;
/** The carousels: their middles, half the straight part, and the inner and outer edge of the belt. */
const BELTS: ReadonlyArray<readonly [number, number]> = [[-2, -33.5], [-2, -24], [-2, -14.5], [-2, 11.5], [-2, 21], [-2, 30.5]];
const BELT = { l: 5.6, r0: 1.05, r1: 2.4, y0: 0.62, y1: 0.42, speed: 0.55 } as const;
const MID = (BELT.r0 + BELT.r1) / 2;
const LOOP = 4 * BELT.l + 2 * Math.PI * MID;
const COLUMNS: ReadonlyArray<readonly [number, number]> = [-38, -28.8, -19.2, -9.8, 6.7, 16.3, 25.8, 35.4].flatMap((z) => [[-15.2, z], [10.4, z]] as const);

const BURGUNDY = 0x6e2a2e;
const STEEL = 0xb4b9be;
const DARK = 0x1c1f25;
const WHITE = 0xe4e2dd;
const SANS = '"Segoe UI", system-ui, Arial, sans-serif';

/** Where the middle of a belt is `s` metres along its loop, and which way it runs there. */
function loopAt(s: number): { x: number; z: number; dx: number; dz: number } {
  const { l } = BELT;
  const arc = Math.PI * MID;
  let d = ((s % LOOP) + LOOP) % LOOP;
  if (d < 2 * l) return { x: l - d, z: MID, dx: -1, dz: 0 };
  d -= 2 * l;
  if (d < arc) {
    const a = Math.PI / 2 + d / MID;
    return { x: -l + Math.cos(a) * MID, z: Math.sin(a) * MID, dx: -Math.sin(a), dz: Math.cos(a) };
  }
  d -= arc;
  if (d < 2 * l) return { x: -l + d, z: -MID, dx: 1, dz: 0 };
  d -= 2 * l;
  const a = -Math.PI / 2 + d / MID;
  return { x: l + Math.cos(a) * MID, z: Math.sin(a) * MID, dx: -Math.sin(a), dz: Math.cos(a) };
}

/** A strip round the whole loop, from (r0, y0) out or down to (r1, y1); its picture runs with the belt, one length of it every `tile` metres. */
function ring(ra: number, ya: number, rb: number, yb: number, tile = 1.4): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const at: Array<[cx: number, a: number, s: number]> = [];
  const n = 14;
  // the same way round as loopAt: the south side to the west, round the west end, back along the north side
  for (let i = 0; i <= n; i++) at.push([-BELT.l, Math.PI / 2 + (Math.PI * i) / n, 2 * BELT.l + (Math.PI * MID * i) / n]);
  for (let i = 0; i <= n; i++) at.push([BELT.l, -Math.PI / 2 + (Math.PI * i) / n, 4 * BELT.l + Math.PI * MID + (Math.PI * MID * i) / n]);
  at.push([-BELT.l, Math.PI / 2 + Math.PI * 2, LOOP + 2 * BELT.l]);
  for (const [cx, a, s] of at) {
    pos.push(cx + Math.cos(a) * ra, ya, Math.sin(a) * ra, cx + Math.cos(a) * rb, yb, Math.sin(a) * rb);
    uv.push(s / tile, 1, s / tile, 0);
  }
  for (let i = 0; i + 1 < at.length; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 2, 2 * i + 3, 2 * i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

let _terrazzo: THREE.MeshStandardMaterial | null = null;
/** Polished chips in a pale ground; the colour comes from what is laid with it. */
export const terrazzo = (): THREE.MeshStandardMaterial =>
  (_terrazzo ??= mapLit(
    canvasTex(512, 512, (ctx, w, hh) => {
      ctx.fillStyle = '#cfcfcf';
      ctx.fillRect(0, 0, w, hh);
      let s = 7;
      const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 5200; i++) {
        ctx.fillStyle = ['#ececec', '#a6a8ac', '#bcbcba', '#8f9297', '#e8e0d2', '#b4aa9e'][i % 6];
        const q = 0.8 + r() * 2.2;
        ctx.beginPath();
        ctx.ellipse(r() * w, r() * hh, q, q * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }, true),
    0.2,
    0.05,
  ));

let _tiles: THREE.MeshBasicMaterial | null = null;
/** The ceiling: perforated metal panels, 1.2 m square. It has its own light: the lamps under it would burn white spots into it. */
const tiles = (): THREE.MeshBasicMaterial =>
  (_tiles ??= mapGlow(
    canvasTex(128, 128, (ctx, w, hh) => {
      ctx.fillStyle = '#d3d6da';
      ctx.fillRect(0, 0, w, hh);
      ctx.fillStyle = '#b3b7bc';
      for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) ctx.fillRect(8 + i * 8, 8 + j * 8, 2, 2);
      ctx.fillStyle = '#7d8187';
      ctx.fillRect(0, 0, w, 3);
      ctx.fillRect(0, 0, 3, hh);
    }, true),
  ));

let _slats: THREE.MeshStandardMaterial | null = null;
/** The belt: steel plates that slide over each other. */
const slats = (): THREE.MeshStandardMaterial =>
  (_slats ??= mapLit(
    canvasTex(256, 64, (ctx, w, hh) => {
      for (let i = 0; i < 4; i++) {
        const g = ctx.createLinearGradient(i * 64, 0, i * 64 + 64, 0);
        g.addColorStop(0, '#3c4046');
        g.addColorStop(0.1, '#9aa0a8');
        g.addColorStop(0.75, '#777d85');
        g.addColorStop(1, '#2a2d32');
        ctx.fillStyle = g;
        ctx.fillRect(i * 64, 0, 64, hh);
      }
    }, true),
    0.34,
    0.65,
  ));

/** A flat shape on the floor (or the ceiling) with a picture every `tile` metres. */
export function flat(k: Kit, m: THREE.Material, pts: ReadonlyArray<readonly [number, number]>, y: number, tile: number, tint: number): void {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))));
  g.rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  k.add(g, m, tint, 0, y, 0);
}
/** The outline of a carousel `r` metres round its middle line. */
const oval = (x: number, z: number, r: number, l: number = BELT.l): Array<[number, number]> =>
  Array.from({ length: 34 }, (_, i) => {
    const a = (i % 17) * (Math.PI / 16) + (i < 17 ? -Math.PI / 2 : Math.PI / 2);
    return [x + (i < 17 ? l : -l) + Math.cos(a) * r, z + Math.sin(a) * r];
  });

/** A suitcase standing on its wheels, its handle up. */
export function suitcase(k: Kit, x: number, z: number, ry: number, color: number, tall = 0.66, y = 0): void {
  k.at(x, y, z, ry, () => {
    k.box(vcMat(0.4, 0.1), color, 0, 0.08 + tall / 2, 0, 0.44, tall, 0.2);
    k.box(vcMat(0.4, 0.1), color, 0, 0.08 + tall / 2, 0, 0.38, tall - 0.08, 0.26);
    k.box(vcMat(0.6), DARK, 0, 0.08 + tall / 2, 0, 0.45, 0.03, 0.21);
    for (const s of [-1, 1]) {
      k.box(vcMat(0.6), DARK, s * 0.17, 0.04, 0, 0.05, 0.08, 0.18);
      k.box(vcMat(0.3, 0.8), STEEL, s * 0.12, 0.08 + tall + 0.17, -0.06, 0.02, 0.36, 0.02);
    }
    k.box(vcMat(0.6), DARK, 0, 0.08 + tall + 0.35, -0.06, 0.28, 0.035, 0.04);
  });
}
export const BAGS = [0x1d2533, 0xa8202c, 0x2d5fb8, 0x15161a, 0x6a2a8a, 0xd8902a, 0x3a3e46, 0x2a7a6a, 0xc8b8a0, 0xd86aa8];

/** A case lying on the belt: one shape, white where its colour goes. */
function lyingCase(): THREE.BufferGeometry {
  const part = (w: number, hh: number, d: number, y: number, x: number, z: number, c: number): THREE.BufferGeometry => {
    const g = new THREE.BoxGeometry(w, hh, d).translate(x, y, z);
    const col = new THREE.Color(c);
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.getAttribute('position').count }, () => [col.r, col.g, col.b]).flat(), 3));
    return g;
  };
  return mergeGeometries([
    part(0.64, 0.22, 0.42, 0.14, 0, 0, 0xffffff), part(0.58, 0.27, 0.37, 0.14, 0, 0, 0xf4f4f4), part(0.65, 0.03, 0.43, 0.14, 0, 0, 0x222428),
    part(0.03, 0.05, 0.2, 0.15, 0.335, 0, 0x222428), part(0.06, 0.1, 0.06, 0.08, -0.34, 0.15, 0x222428), part(0.06, 0.1, 0.06, 0.08, -0.34, -0.15, 0x222428),
    part(0.08, 0.005, 0.16, 0.279, 0.2, 0.02, 0xfffbe8),
  ])!;
}

/** The Hacienda's Cessna 172, nose along +z: a round-shouldered cabin under a high wing, on its three wheels. */
function cessna(k: Kit, side: (u: number) => void): void {
  const paint = vcMat(0.3, 0.1);
  const red = 0xb3202a;
  const cream = 0xf3efe4;
  // the hull: rings of eight along its length, half width, bottom and top
  const rings: ReadonlyArray<readonly [z: number, w: number, y0: number, y1: number]> = [
    [2.55, 0.32, -0.32, 0.24], [2.3, 0.46, -0.48, 0.34], [1.3, 0.53, -0.56, 0.42], [1.0, 0.54, -0.58, 0.95], [-0.5, 0.54, -0.56, 0.98], [-1.3, 0.42, -0.4, 0.55], [-4.6, 0.12, 0.02, 0.32],
  ];
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (const [z, w, a, c] of rings)
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * Math.PI * 2;
      const [cx, cy] = [Math.cos(t), Math.sin(t)];
      // a squared-off oval
      const q = 1 / Math.pow(Math.pow(Math.abs(cx), 3.2) + Math.pow(Math.abs(cy), 3.2), 1 / 3.2);
      pos.push(cx * q * w, (a + c) / 2 + (cy * q * (c - a)) / 2, z);
      uv.push(0, 0);
    }
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < 12; i++) {
    const p = r * 13 + i;
    idx.push(p, p + 13, p + 1, p + 1, p + 13, p + 14);
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hull.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  hull.setIndex(idx);
  hull.computeVertexNormals();
  k.add(hull, paint, cream);
  k.cyl(paint, red, 0, -0.04, 2.6, 0.26, 0.3, 0.14, 16, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    k.box(paint, red, s * 0.545, -0.12, 0.2, 0.02, 0.12, 2.9);
    k.box(vcMat(0.15, 0.4), 0x26323e, s * 0.545, 0.6, 0.25, 0.02, 0.44, 1.35);
    k.box(paint, cream, s * 0.55, 0.6, 0.25, 0.03, 0.46, 0.07);
    side(s);
    // the struts, the wheels
    k.cyl(paint, cream, s * 1.45, 0.28, 0.42, 0.035, 0.035, 2.32, 6, 0, 0, s * -0.96);
    k.cyl(paint, cream, s * 0.72, -0.82, 0.05, 0.03, 0.045, 0.85, 6, 0, 0, s * 0.62);
    k.cyl(vcMat(0.8), 0x16171a, s * 1.0, -1.12, 0.05, 0.2, 0.2, 0.14, 14, 0, 0, Math.PI / 2);
    k.box(paint, red, s * 5.42, 1.03, 0.35, 0.18, 0.1, 1.2);
    k.box(paint, cream, s * 0.9, 0.24, -4.35, 1.5, 0.05, 0.75);
  }
  k.box(vcMat(0.15, 0.4), 0x26323e, 0, 0.7, 1.13, 0.9, 0.42, 0.03, 0, -0.62);
  k.cyl(paint, cream, 0, -0.75, 1.95, 0.03, 0.04, 0.6, 6);
  k.cyl(vcMat(0.8), 0x16171a, 0, -1.12, 1.95, 0.17, 0.17, 0.12, 14, 0, 0, Math.PI / 2);
  k.box(paint, cream, 0, 1.03, 0.35, 10.7, 0.13, 1.42);
  k.box(paint, cream, 0, 1.06, 0.62, 10.7, 0.11, 0.75);
  k.box(paint, cream, 0, 0.72, -4.4, 0.07, 1.0, 0.85, 0, -0.3);
  k.box(paint, red, 0, 0.98, -4.55, 0.08, 0.4, 0.8, 0, -0.3);
  // the propeller, standing still
  k.cyl(vcMat(0.3, 0.7), STEEL, 0, -0.04, 2.76, 0.03, 0.13, 0.22, 12, 0, Math.PI / 2);
  k.box(vcMat(0.4, 0.5), 0x2a2c30, 0, -0.04, 2.72, 0.13, 1.85, 0.03, 0, 0, 0.5);
}

/** Every picture of the hall on one sheet. */
function pictures(f: Fitout) {
  const { sheet } = f;
  const back = (ctx: CanvasRenderingContext2D, w: number, hh: number, a: string, c: string): void => {
    const g = ctx.createLinearGradient(0, 0, w, hh);
    g.addColorStop(0, a);
    g.addColorStop(1, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, hh);
  };
  const skyline = (ctx: CanvasRenderingContext2D, w: number, y: number, tall: number, c: string): void => {
    ctx.fillStyle = c;
    for (let i = 0, x = 0; x < w; i++) {
      const bw = 10 + ((i * 37) % 23);
      const bh = tall * (0.3 + ((i * 53) % 70) / 100);
      ctx.fillRect(x, y - bh, bw, bh);
      x += bw + 1;
    }
  };
  const welcome = sheet.add(510, 140, (ctx, w, hh) => {
    back(ctx, w, hh, '#35107a', '#1a0a52');
    skyline(ctx, w, hh, 52, '#ff3fa8');
    skyline(ctx, w + 30, hh, 26, '#7a1f9a');
    ctx.fillStyle = '#59e4e0';
    for (const [a, c] of [[0, 1], [w, -1]]) {
      ctx.beginPath();
      ctx.moveTo(a, 0);
      ctx.lineTo(a + c * 46, 0);
      ctx.lineTo(a, 64);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    fitText(ctx, 'WELCOME TO', 140, 34, 24, 150, SANS, 'italic 700');
    fitText(ctx, 'FABULOUS', 132, 60, 24, 150, SANS, 'italic 700');
    fitText(ctx, 'LAS VEGAS', 340, 48, 60, 270, SANS, 'italic 900');
  });
  const shows = sheet.add(510, 140, (ctx, w, hh) => {
    back(ctx, w, hh, '#0b1a3c', '#0a4a7a');
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.arc(76, 76, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1206';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(76 + s * 17, 66, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(76, 78, 22, 0.3, Math.PI - 0.3);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    fitText(ctx, 'THE SPHERE SAYS HI', 318, 54, 40, 350, SANS, '900');
    ctx.fillStyle = '#ffd88a';
    fitText(ctx, '2.7 miles north. You cannot miss it.', 318, 96, 24, 350, SANS, '600');
  });
  const cards = ([
    ['#0a2a7a', '#2a7af0', 'SHOWS', 'TONIGHT', 'on the Strip', '#ffffff'],
    ['#3a0a10', '#c0202c', 'PRIME', 'STEAK', 'open until 2', '#ffe2b0'],
    ['#04322e', '#0f9a86', 'POOL', 'SEASON', 'all year', '#eafff8'],
    ['#1a1030', '#7a2ad0', 'BIG', 'WHEEL', '550 feet up', '#ffd0f4'],
  ] as const).map(([a, c, t1, t2, t3, ink]) => sheet.add(168, 400, (ctx, w, hh) => {
    back(ctx, w, hh, a, c);
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc((i % 2 ? 0.95 : 0.05) * w, 150 + i * 46, 62 - i * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink;
    fitText(ctx, t1, w / 2, 70, 50, w - 20, SANS, '900');
    fitText(ctx, t2, w / 2, 124, 50, w - 20, SANS, '900');
    fitText(ctx, t3, w / 2, 360, 24, w - 24, SANS, '600');
  }));
  const from = ['LOS ANGELES', 'DENVER', 'CHICAGO', 'SEATTLE', 'DALLAS', 'HONOLULU'];
  const pylons = from.map((city, i) => sheet.add(120, 300, (ctx, w, hh) => {
    ctx.fillStyle = '#8f8a98';
    ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = '#f4f2ec';
    fitText(ctx, `${i + 1}`, w / 2, 58, 96, w - 20, SANS, '600');
    ctx.fillStyle = '#1230b8';
    ctx.fillRect(10, 122, w - 20, 92);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, city, w / 2, 146, 20, w - 28, SANS, '700');
    fitText(ctx, `FLIGHT ${1412 + i * 387}`, w / 2, 172, 17, w - 28, SANS, '600');
    ctx.fillStyle = '#9cf7a8';
    fitText(ctx, i % 3 === 1 ? 'LAST BAGS' : 'BAGS ON BELT', w / 2, 197, 16, w - 28, SANS, '700');
    ctx.fillStyle = '#dcd8e2';
    fitText(ctx, 'BAGGAGE CLAIM', w / 2, 246, 15, w - 20, SANS, '700');
  }));
  /** The airport's own signs: white letters on near black. */
  const way = (w: number, hh: number, text: string, sub?: string): Px => sheet.add(w, hh, (ctx) => {
    ctx.fillStyle = '#1b1d22';
    ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, text, w / 2, sub ? hh * 0.36 : hh / 2, sub ? hh * 0.44 : hh * 0.56, w - 30, SANS, '600');
    if (sub) {
      ctx.fillStyle = '#ffd23c';
      fitText(ctx, sub, w / 2, hh * 0.76, hh * 0.26, w - 30, SANS, '600');
    }
  });
  const gates = way(700, 96, '↑  A  B  C  D  Gates', 'Security checkpoint upstairs  •  Strip flights: Gate A20');
  const a20 = way(300, 84, 'A20', 'Lou Air 711  •  Over the Strip');
  const bridge = sheet.add(256, 304, (ctx, w, hh) => {
    // down the jet bridge to where it turns: ribbed walls, a strip of lamps, blue carpet
    const [l, r, t, bt] = [w * 0.33, w * 0.7, hh * 0.3, hh * 0.66];
    const side = (pts: readonly (readonly [number, number])[], c: string): void => {
      ctx.fillStyle = c;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.fill();
    };
    side([[0, 0], [w, 0], [r, t], [l, t]], '#d9d5c9');
    side([[0, hh], [w, hh], [r, bt], [l, bt]], '#34406a');
    side([[0, 0], [l, t], [l, bt], [0, hh]], '#c2bdaf');
    side([[w, 0], [r, t], [r, bt], [w, hh]], '#aea99c');
    ctx.fillStyle = '#e9e2cd';
    ctx.fillRect(l, t, r - l, bt - t);
    ctx.fillStyle = '#8d8a82';
    ctx.fillRect(l + (r - l) * 0.62, t + 4, (r - l) * 0.38, bt - t - 4); // it goes on round to the right
    ctx.strokeStyle = 'rgba(60,58,52,0.35)';
    for (let i = 1; i < 9; i++) {
      const k = 1 - (1 - i / 9) ** 1.8;
      ctx.lineWidth = 2.4 - k * 1.6;
      ctx.beginPath();
      ctx.moveTo(l * k, t * k);
      ctx.lineTo(l * k, hh - (hh - bt) * k);
      ctx.moveTo(w - (w - r) * k, t * k);
      ctx.lineTo(w - (w - r) * k, hh - (hh - bt) * k);
      ctx.stroke();
    }
    side([[w * 0.42, 0], [w * 0.6, 0], [w * 0.535, t], [w * 0.495, t]], '#fffbe8');
    side([[0, hh * 0.58], [l, hh * 0.505], [l, hh * 0.525], [0, hh * 0.625]], '#e8357e');
    side([[w, hh * 0.58], [r, hh * 0.505], [r, hh * 0.525], [w, hh * 0.625]], '#d02c70');
  });
  const flight = sheet.add(220, 150, (ctx, w, hh) => {
    back(ctx, w, hh, '#3a1650', '#e8357e');
    ctx.fillStyle = '#ffc53c';
    fitText(ctx, 'LOU AIR', w / 2, 36, 38, w - 24, "Georgia, 'Times New Roman', serif", '900 italic');
    ctx.fillStyle = '#ffffff';
    fitText(ctx, 'FLIGHT 711', w / 2, 74, 24, w - 24, SANS, '700');
    fitText(ctx, 'NOW BOARDING ALL CATS', w / 2, 104, 17, w - 24, SANS, '700');
    fitText(ctx, 'No smoking. Lou excepted.', w / 2, 130, 13, w - 24, SANS, '600');
  });
  const curb = way(320, 96, '←  Taxis   Rideshare', 'Hotel shuttles');
  const down = way(700, 96, '↓  Baggage Claim', 'Taxis, rideshare, hotel shuttles');
  const claim = way(320, 60, 'Baggage Claim');
  const check = way(510, 84, 'Security Checkpoint', 'All gates');
  const lotto = sheet.add(510, 84, (ctx, w, hh) => {
    back(ctx, w, hh, '#07102e', '#0c2f7a');
    ctx.strokeStyle = '#6fd0ff';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, w - 8, hh - 8);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, '$2,163,513.24', w / 2, hh / 2 + 2, 62, w - 40, SANS, '900');
  });
  const board = (title: string, bg: string, rows: ReadonlyArray<readonly [string, string, string, string]>): Px => sheet.add(510, 296, (ctx, w, hh) => {
    ctx.fillStyle = '#0a0e1a';
    ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, 42);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 27px ${SANS}`;
    ctx.fillText(title, 14, 22);
    ctx.font = '600 19px Consolas, monospace';
    rows.forEach((r, i) => {
      const y = 60 + i * 25;
      if (i % 2) {
        ctx.fillStyle = '#131a2c';
        ctx.fillRect(0, y - 12, w, 25);
      }
      r.forEach((s, c) => {
        ctx.fillStyle = c === 0 ? '#ffd34a' : c < 3 ? '#e8ecf4' : /DELAY/.test(s) ? '#ff7a66' : '#74f09a';
        ctx.fillText(s, [12, 92, 300, 366][c], y);
      });
    });
  });
  const arrivals = board('Arrivals', '#1d5a38', [
    ['WN 1412', 'Los Angeles', '1', 'BAGS'], ['WN 1799', 'Denver', '2', 'BAGS'], ['AA 2186', 'Chicago', '3', 'BAGS'], ['WN 2573', 'Seattle', '4', 'BAGS'], ['AA 2960', 'Dallas', '5', 'BAGS'],
    ['WN 3347', 'Honolulu', '6', 'BAGS'], ['G4 0512', 'Bellingham', '2', 'LANDED'], ['WN 0688', 'Oakland', '1', '8 MIN'], ['AA 0417', 'Phoenix', '5', 'DELAY 25']],
  );
  const departures = board('Departures', '#14305e', [
    ['WN 0231', 'San Diego', 'C8', 'BOARDING'], ['WN 1120', 'Chicago', 'C14', 'BOARDING'], ['AA 1604', 'Miami', 'D1', 'ON TIME'], ['G4 0770', 'Des Moines', 'A9', 'ON TIME'], ['WN 2045', 'Reno', 'B6', 'ON TIME'],
    ['WN 0912', 'Austin', 'C21', 'DELAY 40'], ['AA 2238', 'New York', 'D7', 'ON TIME'], ['WN 3310', 'Portland', 'C3', 'ON TIME'], ['G4 0144', 'Fargo', 'A15', 'ON TIME']],
  );
  const story = sheet.add(510, 200, (ctx, w, hh) => {
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = '#7a1c22';
    fitText(ctx, '64 DAYS WITHOUT LANDING', w / 2, 34, 34, w - 40, SANS, '800');
    ctx.fillStyle = '#26221c';
    ['This Cessna 172 took off from this field on December 4, 1958', 'and came down on February 7, 1959: 64 days, 22 hours, 19 minutes.', 'Robert Timm and John Cook flew it for the Hacienda Hotel,', 'and took on fuel from a truck driving along under them.'].forEach((s, i) => fitText(ctx, s, w / 2, 78 + i * 28, 19, w - 40, SANS, '500'));
  });
  const hacienda = sheet.add(320, 60, (ctx, w, hh) => {
    ctx.fillStyle = '#f3efe4';
    ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = '#b3202a';
    fitText(ctx, 'HACIENDA', w / 2, 22, 34, w - 20, 'Georgia, serif', 'italic 800');
    fitText(ctx, 'HOTEL • LAS VEGAS', w / 2, 47, 18, w - 20, SANS, '700');
  });
  const flag = sheet.add(300, 180, (ctx, w, hh) => {
    for (let i = 0; i < 13; i++) {
      ctx.fillStyle = i % 2 ? '#f6f4ef' : '#b22234';
      ctx.fillRect(0, (i * hh) / 13, w, hh / 13 + 1);
    }
    ctx.fillStyle = '#3c3b6e';
    ctx.fillRect(0, 0, w * 0.4, (hh * 7) / 13);
    ctx.fillStyle = '#ffffff';
    for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) {
      ctx.beginPath();
      ctx.arc(10 + c * 20 + (r % 2 ? 10 : 0), 9 + r * 10, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const doors = ['1A', '1B'].map((s) => sheet.text(90, 90, s, '#1b1d22', '#ffd23c', SANS));
  return { welcome, shows, cards, pylons, gates, a20, bridge, flight, down, claim, curb, check, lotto, arrivals, departures, story, hacienda, flag, doors };
}

/** `n` black seats on a steel beam along z, looking to +x or to -x (`yaw`); somebody sits on those in `taken`. */
export function seatRow(b: WorldBuilder, f: Fitout, x: number, z: number, n: number, yaw: number, y = 0, taken: readonly number[] = []): void {
  const s = Math.sign(Math.sin(yaw));
  b.collider(x - 0.32, x + 0.32, z - (n * 0.62) / 2, z + (n * 0.62) / 2, y, y + 0.45, true);
  for (let i = 0; i < n; i++) if (!taken.includes(i)) b.seat({ kind: 'chair', x, y, z: z + (i - (n - 1) / 2) * 0.62, h: 0.47, yaw, furniture: true, reach: 1.5 });
  f.draw((k, ppl) => {
    k.at(x, y, z, yaw, () => {
      k.box(vcMat(0.3, 0.8), 0x7c8188, 0, 0.3, -0.02, n * 0.62, 0.07, 0.09);
      for (const u of [-1, 1]) k.box(vcMat(0.3, 0.8), 0x7c8188, u * (n * 0.31 - 0.45), 0.15, -0.02, 0.08, 0.3, 0.55);
      for (let i = 0; i <= n; i++) {
        const u = (i - n / 2) * 0.62;
        k.box(vcMat(0.3, 0.8), STEEL, u, 0.62, 0.05, 0.035, 0.04, 0.42);
        k.box(vcMat(0.3, 0.8), STEEL, u, 0.47, -0.12, 0.035, 0.3, 0.035);
        if (i === n) break;
        k.box(vcMat(0.55), 0x17181c, u + 0.31, 0.42, 0.04, 0.54, 0.09, 0.5);
        k.box(vcMat(0.55), 0x17181c, u + 0.31, 0.74, -0.24, 0.54, 0.6, 0.08, 0, -0.16);
      }
    });
    for (const i of taken) ppl.seated.push({ x: x + s * 0.05, y: y + 0.02, z: z + (i - (n - 1) / 2) * 0.62, rot: yaw, shirt: GUEST_SHIRTS[(i * 3 + Math.abs(Math.round(z))) % GUEST_SHIRTS.length] });
  });
}

export function buildBaggageClaim(b: WorldBuilder): void {
  const f = new Fitout(b, 'Terminal 1', [1024, 2560]);
  const pic = pictures(f);
  const mid = (DOOR.z0 + DOOR.z1) / 2;

  // ---- the walls: burgundy tile to the height of a door, white panels over it, panes in burgundy frames under the ceiling
  const wall = (ax: number, bx: number, az: number, bz: number, y0 = 0): void => {
    b.collider(ax, bx, az, bz, y0, h, true);
    f.draw((k) => {
      const [cx, cz, w, d] = [(ax + bx) / 2, (az + bz) / 2, bx - ax, bz - az];
      if (!y0) k.box(vcMat(0.35), 0x7b4a4b, cx, 1.3, cz, w, 2.6, d);
      const low = y0 || 2.6;
      k.box(vcMat(0.75), WHITE, cx, (low + h) / 2, cz, w, h - low, d);
      if (!y0) k.box(vcMat(0.3, 0.7), STEEL, cx, 2.62, cz, w + 0.05, 0.08, d + 0.05);
    });
  };
  wall(x0 - T, x0, z0 - T, DOOR.z0);
  wall(x0 - T, x0, DOOR.z1, z1 + T);
  wall(x0 - T, x0, DOOR.z0, DOOR.z1, DOOR.h);
  wall(x1, x1 + T, z0 - T, z1 + T);
  wall(x0, x1, z0 - T, z0);
  wall(x0, x1, z1, z1 + T);
  b.collider(x0 - T, x1 + T, z0 - T, z1 + T, h, h + 0.4);
  f.draw((k) => {
    /** A run of high panes along a wall. */
    const panes = (n: number, at: (i: number) => [number, number, number]): void => {
      for (let i = 0; i < n; i++) {
        const [x, z, ry] = at(i);
        k.at(x, 0, z, ry, () => {
          k.box(vcMat(0.5), BURGUNDY, 0, 7.75, 0.04, 3.5, 1.7, 0.08);
          for (const u of [-0.83, 0.83]) k.quad(glowMat(), 0xb9d3e6, u, 7.75, 0.09, 1.52, 1.42);
        });
      }
    };
    panes(21, (i) => [x0, z0 + 2 + i * 3.8, Math.PI / 2]);
    panes(21, (i) => [x1, z0 + 2 + i * 3.8, -Math.PI / 2]);
    panes(12, (i) => [x0 + 2 + i * 3.8, z0, 0]);
    panes(12, (i) => [x0 + 2 + i * 3.8, z1, Math.PI]);
  });

  // ---- floor and ceiling
  f.draw((k) => {
    const box = (ax2: number, bx2: number, az: number, bz: number): Array<[number, number]> => [[ax2, bz], [bx2, bz], [bx2, az], [ax2, az]];
    flat(k, terrazzo(), box(x0, x1, z0, z1), 0.034, 1.8, 0x7f9db4);
    for (const [x, z] of BELTS) {
      flat(k, terrazzo(), oval(x, z, 4.05).reverse(), 0.039, 1.8, 0x8e4c50);
      flat(k, terrazzo(), oval(x, z, 3.5).reverse(), 0.043, 1.8, 0x9a8f90);
    }
    // a broad band from the doors to the escalators, thin brass lines on both sides
    flat(k, terrazzo(), box(x0, FLIGHT.x0 - 1, DOOR.z0, DOOR.z1), 0.039, 1.8, 0xb4b9bb);
    for (const z of [DOOR.z0, DOOR.z1]) k.box(vcMat(0.3, 0.8), 0xb08a48, (x0 + FLIGHT.x0 - 1) / 2, 0.04, z, FLIGHT.x0 - 1 - x0, 0.012, 0.06);
    // (laid the other way up: seen from below)
    const lid = (y: number, ax2: number, bx2: number, az: number, bz: number): void => {
      const g = new THREE.PlaneGeometry(bx2 - ax2, bz - az).rotateX(Math.PI / 2);
      const uv = g.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (bx2 - ax2)) / 1.2, (uv.getY(i) * (bz - az)) / 1.2);
      k.add(g, tiles(), y > 5 ? 0xa9adb3 : 0x92969c, (ax2 + bx2) / 2, y, (az + bz) / 2);
    };
    lid(h, x0, x1, z0, z1);
    lid(MEZ.y - MEZ.t - 0.01, MEZ.x, x1, z0, z1);
    for (let z = z0 + 3.4; z < z1; z += 5.54) {
      for (const x of [-19, -11.5, -4, 3.5]) k.box(glowMat(), 0xfffaf0, x, h - 0.02, z, 1.2, 0.03, 0.6);
      for (const x of [13.5, 19]) {
        k.box(glowMat(), 0xfffaf0, x, h - 0.02, z, 1.2, 0.03, 0.6);
        k.box(glowMat(), 0xfff4e0, x, MEZ.y - MEZ.t - 0.03, z, 1.2, 0.03, 0.6);
      }
    }
    // the brass louvres that run the length of the hall
    for (const x of [-15.2, 5.6]) for (let i = 0; i < 6; i++) k.box(vcMat(0.28, 0.85), 0xc79a4a, x + (i - 2.5) * 0.26, h - 0.36 - (i % 2) * 0.05, 0, 0.09, 0.3, z1 - z0);
  });

  // ---- the round columns: concrete, a blue light under the ceiling, a screen on two sides
  COLUMNS.forEach(([x, z], i) => {
    b.collider(x - 0.62, x + 0.62, z - 0.62, z + 0.62, 0, h, true);
    f.draw((k, _p, sheet) => {
      k.cyl(vcMat(0.9), 0xb0a594, x, h / 2, z, 0.62, 0.62, h, 20);
      k.cyl(vcMat(0.3, 0.8), STEEL, x, 0.55, z, 0.66, 0.68, 1.1, 20);
      k.cyl(vcMat(0.5), 0xd8d4ca, x, h - 0.6, z, 0.95, 0.66, 0.5, 20);
      k.cyl(glowMat(), 0x3f7dff, x, h - 0.3, z, 0.9, 0.9, 0.08, 20);
      if (x > MEZ.x) k.cyl(glowMat(), 0x3f7dff, x, MEZ.y - MEZ.t - 0.1, z, 0.72, 0.72, 0.06, 20);
      const top = x > MEZ.x ? 3.4 : 5.2;
      const tall = x > MEZ.x ? 2 : 3.4;
      for (const s of [-1, 1]) {
        k.box(vcMat(0.4, 0.5), DARK, x + s * 0.68, top - tall / 2, z, 0.14, tall + 0.12, tall * 0.42 + 0.12);
        sheet.quad(k, pic.cards[(i + (s > 0 ? 2 : 0)) % 4], x + s * 0.756, top - tall / 2, z, tall * 0.42, tall, (s * Math.PI) / 2);
      }
    });
  });

  // ---- the carousels
  BELTS.forEach(([x, z], i) => {
    // (he can step up on the belt and ride it)
    const slab = (r: number, y: number, isWall: boolean): void => {
      b.collider(x - BELT.l, x + BELT.l, z - r, z + r, 0, y, isWall);
      const n = 4;
      for (let j = 0; j < n; j++) {
        const [a, c] = [(r * j) / n, (r * (j + 1)) / n];
        const d = Math.sqrt(r * r - ((a + c) / 2) ** 2);
        b.collider(x + BELT.l + a, x + BELT.l + c, z - d, z + d, 0, y, isWall);
        b.collider(x - BELT.l - c, x - BELT.l - a, z - d, z + d, 0, y, isWall);
      }
    };
    slab(BELT.r1, 0.5, false);
    slab(BELT.r0, 1.15, true);
    b.collider(x - 2.9, x + 2.9, z - 0.2, z + 0.2, 1.1, 2.75, true);
    const px = x - BELT.l - BELT.r1 - 1.5;
    b.collider(px - 0.28, px + 0.28, z - 0.5, z + 0.5, 0, 2.5, true);
    f.draw((k, ppl, sheet) => {
      k.at(x, 0, z, 0, () => {
        k.add(ring(BELT.r1 + 0.02, BELT.y1, BELT.r1 + 0.02, 0), vcMat(0.3, 0.75), 0x9ba1a8);
        k.add(ring(BELT.r1 + 0.05, BELT.y1 + 0.03, BELT.r1 + 0.05, BELT.y1 - 0.09), vcMat(0.7), 0x16181c);
        k.add(ring(BELT.r1 - 0.03, BELT.y1 + 0.03, BELT.r1 + 0.05, BELT.y1 + 0.03), vcMat(0.7), 0x16181c);
        k.add(ring(BELT.r0, 1.15, BELT.r0, BELT.y0 - 0.04), vcMat(0.45, 0.2), 0x5b2a2d);
        k.add(ring(0.01, 1.15, BELT.r0 + 0.03, 1.15), vcMat(0.4, 0.4), 0x8f949b);
        // the sign on the island, and the hatch the bags come out of
        k.box(vcMat(0.4, 0.5), DARK, 0, 1.98, 0, 5.7, 1.62, 0.32);
        for (const s of [-1, 1]) {
          sheet.quad(k, (i + (s > 0 ? 0 : 1)) % 3 === 2 ? pic.shows : pic.welcome, 0, 1.98, s * 0.17, 5.5, 1.5, s > 0 ? 0 : Math.PI);
          k.box(vcMat(0.4, 0.5), 0x3a3e44, s * 4.6, 1.5, 0, 1.6, 0.72, 1.7);
          k.box(vcMat(0.9), 0x0c0d10, s * 4.6, 1.42, 0, 1.3, 0.5, 1.74);
          for (let j = 0; j < 6; j++) for (const q of [-1, 1]) k.box(vcMat(0.8), 0x2a2c30, s * 4.6 - 0.54 + j * 0.216, 1.42, q * 0.88, 0.19, 0.5, 0.015);
          k.cyl(glowMat(), 0xffa62a, s * 3.4, 1.27, 0.5, 0.07, 0.07, 0.2, 10);
        }
      });
      // its number, to the doors and to the hall
      k.box(vcMat(0.5, 0.2), 0x8f8a98, px, 1.25, z, 0.5, 2.5, 1);
      for (const s of [-1, 1]) sheet.quad(k, pic.pylons[i], px + s * 0.256, 1.25, z, 0.98, 2.45, (s * Math.PI) / 2);
      // who waits for it
      for (let j = 0; j < 12; j++) {
        const side = j < 6 ? -1 : 1;
        if ((i * 5 + j * 7) % 11 > 6) continue;
        const u = x - 5.6 + (j % 6) * 2.2 + (((i * 3 + j * 5) % 7) - 3) * 0.14;
        const w = z + side * (3.15 + ((i + j * 3) % 4) * 0.22);
        ppl.standing.push({ x: u, z: w, rot: (side > 0 ? Math.PI : 0) + (((j * 5 + i) % 5) - 2) * 0.16, shirt: GUEST_SHIRTS[(i * 5 + j * 3) % GUEST_SHIRTS.length] });
        if (j % 3) suitcase(k, u + 0.62, w + side * 0.1, j * 0.7, BAGS[(i * 3 + j) % BAGS.length], j % 2 ? 0.66 : 0.5);
      }
    });
  });

  // ---- the slot machines, under their jackpot
  const slots: SlotPlacement[] = [];
  const accents = [0xd52b31, 0x2d6fe2, 0xf3cf12, 0xff4fd8, 0x35d0c8];
  for (const [n, [cx, cz]] of ([[-9.2, -8.2], [-0.6, -8.2], [-9.2, 3.9], [-0.6, 3.9]] as const).entries()) {
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
      const wheel = (i === 2 || i === 3) && n % 3 === 0;
      slots.push({ x: cx + (i - 2.5) * 1.1, z: cz + s * 0.75, rot: s > 0 ? 0 : Math.PI, theme: n * 12 + i * 2 + (s > 0 ? 1 : 0), style: wheel ? 'wheel' : 'video', accent: accents[(n + i) % 5], played: (n * 7 + i * 3 + (s > 0 ? 1 : 0)) % 4 === 0 });
    }
    b.collider(cx - 3.3, cx + 3.3, cz - 1.05, cz + 1.05, 0, 1.75, true);
    f.draw((k, ppl, sheet) => {
      for (const s of [-1, 1]) k.box(vcMat(0.4, 0.6), DARK, cx + s * 2.6, 1.9, cz, 0.12, 3.8, 0.12);
      k.box(vcMat(0.4, 0.5), DARK, cx, 3.35, cz, 5.4, 0.95, 0.3);
      for (const s of [-1, 1]) sheet.quad(k, pic.lotto, cx, 3.35, cz + s * 0.16, 5.2, 0.86, s > 0 ? 0 : Math.PI);
      // the fan of a wheel on top
      for (let i = 0; i < 9; i++) {
        const petal = new THREE.Shape();
        const [a, c] = [((i + 0.08) / 9) * Math.PI, ((i + 0.92) / 9) * Math.PI];
        petal.moveTo(Math.cos(a) * 0.62, Math.sin(a) * 0.62);
        petal.lineTo(Math.cos(a) * 1.42, Math.sin(a) * 1.42);
        petal.absarc(0, 0, 1.5, a, c, false);
        petal.lineTo(Math.cos(c) * 0.62, Math.sin(c) * 0.62);
        const g = new THREE.ExtrudeGeometry(petal, { depth: 0.2, bevelEnabled: false, curveSegments: 3 });
        k.add(g, glowMat(), [0xe02a3a, 0xf0801a, 0xf2cc2a, 0x36b85a, 0x1fa8cc, 0x2a55e0, 0x7f36dc, 0xdc36b0, 0xe85040][i], cx, 3.86, cz - 0.1);
      }
      k.cyl(glowMat(), 0xfff2c8, cx, 3.9, cz, 0.5, 0.5, 0.26, 24, 0, Math.PI / 2);
      for (const s of [-1, 1]) for (const u of [-1.7, 0, 1.7]) lightPool(k, cx + u, cz + s * 1.7, 1.5, [0x1a2a5a, 0x4a1a3a, 0x123a4a, 0x3a2a10][n], 0.05);
      for (const m of slots.slice(n * 12, n * 12 + 12)) if (m.played) ppl.seated.push({ x: m.x + Math.sin(m.rot) * 0.86, y: 0.15, z: m.z + Math.cos(m.rot) * 0.86, rot: m.rot + Math.PI, shirt: GUEST_SHIRTS[(m.theme * 3) % GUEST_SHIRTS.length] });
    });
  }
  const bank = slots.length;
  for (let i = 0; i < 12; i++) slots.push({ x: x1 - 0.75, z: -8.4 + i * 1.1, rot: -Math.PI / 2, theme: 50 + i * 3, style: i % 4 === 1 ? 'wheel' : 'video', accent: accents[i % 5], played: i % 5 === 2 });
  b.collider(x1 - 1.1, x1, -9, 4.3, 0, 1.75, true);
  f.draw((k, ppl) => {
    for (const m of slots.slice(bank)) if (m.played) ppl.seated.push({ x: m.x - 0.86, y: 0.15, z: m.z, rot: Math.PI / 2, shirt: GUEST_SHIRTS[m.theme % GUEST_SHIRTS.length] });
    k.box(glowMat(), 0xff4a9a, x1 - 0.1, 3.3, -2.35, 0.06, 0.08, 13.4);
  });
  slotBankSpots(b.gamblingSpots, 'Harry Reid Airport', 'Airport slots (the first ones off the plane)', 'las-t1-slots', slots);

  // ---- the mezzanine and its rail
  b.collider(MEZ.x, x1, z0, z1, MEZ.y - MEZ.t, MEZ.y);
  const gap = [FLIGHT.up - 0.78, FLIGHT.down + 0.78] as const;
  for (const [a, c] of [[z0, gap[0]], [gap[1], z1]] as const) b.collider(MEZ.x - 0.02, MEZ.x + 0.08, a, c, MEZ.y, MEZ.y + 1.1, true);
  f.draw((k, _p, sheet) => {
    flat(k, terrazzo(), [[MEZ.x, z1], [x1, z1], [x1, z0], [MEZ.x, z0]], MEZ.y + 0.015, 1.8, 0x9fb0ba);
    k.box(vcMat(0.6), 0xb9a48e, MEZ.x - 0.06, MEZ.y - 0.42, 0, 0.12, 0.98, z1 - z0);
    k.box(glowMat(), 0x3f7dff, MEZ.x - 0.13, MEZ.y - 0.92, 0, 0.03, 0.05, z1 - z0);
    for (const [a, c] of [[z0, gap[0]], [gap[1], z1]] as const) {
      k.box(glassMat(), 0xffffff, MEZ.x + 0.03, MEZ.y + 0.55, (a + c) / 2, 0.03, 0.9, c - a);
      k.cyl(vcMat(0.25, 0.8), STEEL, MEZ.x + 0.03, MEZ.y + 1.08, (a + c) / 2, 0.045, 0.045, c - a, 8, 0, Math.PI / 2);
      for (let z = a + 0.05; z < c; z += 1.9) k.box(vcMat(0.3, 0.7), 0x7c8188, MEZ.x + 0.03, MEZ.y + 0.54, z, 0.05, 1.08, 0.05);
    }
    // where to go
    sheet.quad(k, pic.gates, MEZ.x - 0.4, 6.75, (FLIGHT.up + FLIGHT.down) / 2, 7, 0.96, -Math.PI / 2);
    k.box(vcMat(0.5), 0x1b1d22, MEZ.x - 0.31, 6.75, (FLIGHT.up + FLIGHT.down) / 2, 0.16, 1.02, 7.1);
    sheet.quad(k, pic.down, MEZ.x - 0.22, 6.75, (FLIGHT.up + FLIGHT.down) / 2, 7, 0.96, Math.PI / 2);
    for (const s of [-1, 1]) k.cyl(vcMat(0.4, 0.7), STEEL, MEZ.x - 0.31, (7.2 + h) / 2, (FLIGHT.up + FLIGHT.down) / 2 + s * 3, 0.02, 0.02, h - 7.2, 5);
    sheet.quad(k, pic.curb, x0 + 0.06, 4.75, mid, 4.8, 1.44, Math.PI / 2);
    // the flag over the edge, the boards
    for (const s of [-1, 1]) sheet.quad(k, pic.flag, MEZ.x - 0.5 + s * 0.02, 7.1, 12, 3.6, 2.16, (s * Math.PI) / 2, 0xe8e8e8);
    for (const [q, z] of [[pic.arrivals, -6], [pic.departures, 1.6]] as const) {
      k.box(vcMat(0.4, 0.5), DARK, x0 + 0.1, 4.3, z < mid ? z - 5.2 : z + 5.2, 0.2, 3.1, 5.3);
      sheet.quad(k, q, x0 + 0.21, 4.3, z < mid ? z - 5.2 : z + 5.2, 5.1, 2.96, Math.PI / 2);
    }
    for (const z of [-20, 8.9 + 2.6]) {
      k.box(vcMat(0.4, 0.5), DARK, x1 - 0.1, MEZ.y + 2.6, z, 0.2, 3.1, 5.3);
      sheet.quad(k, pic.departures, x1 - 0.21, MEZ.y + 2.6, z, 5.1, 2.96, -Math.PI / 2);
    }
    // big screens on the west wall
    for (const [i, z] of [-33.5, -24, 21, 30.5].entries()) {
      k.box(vcMat(0.4, 0.5), DARK, x0 + 0.09, 4.4, z, 0.18, 2.35, 8);
      sheet.quad(k, i % 2 ? pic.shows : pic.welcome, x0 + 0.19, 4.4, z, 7.8, 2.14, Math.PI / 2);
    }
  });

  // ---- the escalators: he walks up them, or stands and is carried
  const rise = MEZ.y / FLIGHT.steps;
  const go = (FLIGHT.x1 - FLIGHT.x0) / FLIGHT.steps;
  for (const z of [FLIGHT.up, FLIGHT.down]) {
    looksUsable('escalator', FLIGHT.x0 - 0.8, z, { to: [FLIGHT.x1 + 0.9, z], y: 0, toY: MEZ.y });
    for (let i = 0; i < FLIGHT.steps; i++) b.collider(FLIGHT.x0 + go * i, FLIGHT.x0 + go * (i + 1), z - FLIGHT.half, z + FLIGHT.half, 0, rise * (i + 1));
    for (let i = 0; i < FLIGHT.steps; i += 3)
      for (const s of [-1, 1]) b.collider(FLIGHT.x0 + go * i, FLIGHT.x0 + go * Math.min(FLIGHT.steps, i + 3), z + s * 0.72 - 0.1, z + s * 0.72 + 0.1, 0, Math.min(MEZ.y, rise * (i + 3)) + 0.95, true);
  }
  f.draw((k) => {
    const [dx, dy] = [FLIGHT.x1 - FLIGHT.x0, MEZ.y];
    const len = Math.hypot(dx, dy);
    const tilt = Math.atan2(dy, dx);
    const [cx, cy] = [(FLIGHT.x0 + FLIGHT.x1) / 2, MEZ.y / 2];
    for (const z of [FLIGHT.up, FLIGHT.down]) {
      // the closed truss under it, down to the floor
      const s = new THREE.Shape([[FLIGHT.x0 - 0.7, 0], [FLIGHT.x1, 0], [FLIGHT.x1, dy - 0.42], [FLIGHT.x0 + 0.7, 0.04], [FLIGHT.x0 - 0.7, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)));
      k.add(new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false }), vcMat(0.4, 0.2), BURGUNDY, 0, 0, z - 0.75);
      for (const q of [-1, 1]) {
        k.box(vcMat(0.3, 0.75), STEEL, cx, cy + 0.02, z + q * 0.7, len, 0.22, 0.2, 0, 0, tilt);
        k.box(glassMat(), 0xffffff, cx, cy + 0.55, z + q * 0.7, len, 0.85, 0.03, 0, 0, tilt);
        k.box(vcMat(0.55), 0x15171b, cx, cy + 0.98, z + q * 0.7, len + 0.1, 0.07, 0.1, 0, 0, tilt);
        for (const [ex, ey] of [[FLIGHT.x0 - 0.35, 0.95], [FLIGHT.x1 + 0.3, MEZ.y + 0.95]]) {
          k.box(vcMat(0.55), 0x15171b, ex, ey, z + q * 0.7, 0.9, 0.07, 0.1);
          k.box(glassMat(), 0xffffff, ex, ey - 0.45, z + q * 0.7, 0.8, 0.85, 0.03);
          k.cyl(vcMat(0.55), 0x15171b, ex + (ex < cx ? -0.45 : 0.45), ey - 0.2, z + q * 0.7, 0.23, 0.23, 0.1, 14, 0, Math.PI / 2);
        }
      }
      k.box(vcMat(0.4, 0.7), 0x6a6f76, FLIGHT.x0 - 0.6, 0.05, z, 1.2, 0.03, 1.2);
      k.box(vcMat(0.4, 0.7), 0x6a6f76, FLIGHT.x1 + 0.5, MEZ.y + 0.03, z, 1, 0.03, 1.2);
    }
  });

  // ---- upstairs: the security checkpoint
  const up = MEZ.y;
  b.shopSpots.push({ kind: 'store', catalog: 'ap-tsa', position: new THREE.Vector3(12.6, up, -4.6), end: new THREE.Vector3(12.6, up, 0.4), radius: 2, label: 'TSA Checkpoint', hint: 'PreCheck, a grey bin, a clear bag' });
  looksUsable('desk', 12.6, -2.2);
  b.collider(x1 - 0.7, x1, FLIGHT_GATE.z - 2.6, FLIGHT_GATE.z - 1.6, up, up + 1.15, true);
  looksUsable('desk', x1 - 1.1, FLIGHT_GATE.z - 2.1);
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(x1 - 1.1, up, FLIGHT_GATE.z - 2.1), radius: 1.1, label: 'Lou Air gate agent', hint: 'the flight over the Strip', say: () => 'Flight 711: up the Strip, once around downtown, back down past the Sphere. Seven minutes. Walk through the doors, honey, you do not need a ticket.' });
  for (const z of [-4.6, 0.4]) b.collider(13.2, 14, z - 0.7, z + 0.7, up, up + 1.15, true);
  const lanes = [-9.6, -4.6, 0.4, 5.4];
  for (const z of lanes) b.collider(15, 21, z + 1.2, z + 2.1, up, up + 1.4, true);
  for (const z of [-12.2, 7.9]) b.collider(13, x1, z - 0.06, z + 0.06, up, up + 1.6, true);
  f.draw((k, ppl, sheet) => {
    k.at(0, up, 0, 0, () => {
      k.box(vcMat(0.5), 0x1b1d22, 13, 3, -2.2, 0.16, 1, 6.2);
      for (const s of [-1, 1]) {
        sheet.quad(k, pic.check, 13 + s * 0.09, 3, -2.2, 6, 0.94, (s * Math.PI) / 2);
        k.cyl(vcMat(0.4, 0.7), STEEL, 13, (3.5 + h - up) / 2, -2.2 + s * 2.6, 0.02, 0.02, h - up - 3.5, 5);
      }
      for (const z of [-4.6, 0.4]) {
        k.box(vcMat(0.5), 0x23417a, 13.6, 0.55, z, 0.8, 1.1, 1.4);
        k.box(vcMat(0.3, 0.4), 0xd4d7db, 13.6, 1.12, z, 0.9, 0.05, 1.5);
        k.box(glowMat(), 0x8fc4ff, 13.75, 1.4, z + 0.35, 0.03, 0.3, 0.42);
      }
      for (const z of [-7.2, -2.2, 2.8]) ropeLine(k, 10.8, z, 13.2, z, STEEL, 0x23417a);
      for (const z of [-12.2, 7.9]) {
        k.box(glassMat(), 0xffffff, (13 + x1) / 2, 0.85, z, x1 - 13, 1.5, 0.04);
        k.cyl(vcMat(0.25, 0.8), STEEL, (13 + x1) / 2, 1.6, z, 0.03, 0.03, x1 - 13, 6, 0, 0, Math.PI / 2);
      }
      lanes.forEach((z, i) => {
        // rollers, the tunnel, the grey bins; the ring he walks through beside it
        const q = z + 1.65;
        k.box(vcMat(0.35, 0.7), 0x8b9096, 18, 0.72, q, 6, 0.08, 0.8);
        for (let x = 15.2; x < 21; x += 0.3) k.cyl(vcMat(0.3, 0.8), 0xd0d4d8, x, 0.78, q, 0.05, 0.05, 0.7, 6, 0, Math.PI / 2);
        for (const x of [15.3, 20.7]) for (const s of [-1, 1]) k.box(vcMat(0.4, 0.6), 0x5a5f66, x, 0.36, q + s * 0.34, 0.08, 0.72, 0.08);
        k.box(vcMat(0.45, 0.2), 0xe2e5e8, 17.9, 1.02, q, 2.2, 0.9, 1);
        k.box(vcMat(0.5), 0x23417a, 17.9, 1.3, q, 2.22, 0.12, 1.02);
        for (const x of [16.79, 19.01]) k.box(vcMat(0.9), 0x101216, x, 0.98, q, 0.02, 0.44, 0.66);
        for (const [j, x] of [15.7, 16.3, 19.7, 20.3].entries()) {
          if ((i + j) % 4 === 3) continue;
          k.box(vcMat(0.7), 0x9a9ea4, x, 0.88, q, 0.52, 0.1, 0.38);
          k.box(vcMat(0.7), BAGS[(i * 4 + j) % BAGS.length], x, 0.95, q, 0.32, 0.12, 0.26);
        }
        const g = z - 0.1;
        for (const s of [-1, 1]) {
          k.box(vcMat(0.35, 0.4), 0xdfe3e7, 18, 1.15, g + s * 0.72, 0.9, 2.3, 0.1);
          k.box(vcMat(0.35, 0.4), 0x9aa6b4, 18, 0.03, g, 1.2, 0.04, 1.4);
        }
        k.box(vcMat(0.35, 0.4), 0xdfe3e7, 18, 2.36, g, 0.9, 0.14, 1.54);
        k.box(glowMat(), i % 2 ? 0x58f088 : 0x58c8f0, 17.54, 2.36, g, 0.02, 0.06, 1.2);
      });
      // benches to put the shoes back on, and the mountains behind them
      const sky = new THREE.PlaneGeometry(14.6, 2.8);
      k.add(sky, glowMat(), 0x2d5a8e, x1 - 0.05, 2.2, -4.4, -Math.PI / 2);
      for (let i = 0; i < 20; i++) {
        const tall = 0.55 + ((i * 47) % 13) * 0.07;
        k.quad(glowMat(), i % 2 ? 0x8a3f2c : 0xa8543a, x1 - 0.07 - (i % 2) * 0.01, 0.8 + tall / 2, -11.3 + i * 0.73, 1.1, tall, -Math.PI / 2);
      }
      k.box(vcMat(0.4, 0.5), DARK, x1 - 0.03, 2.2, -4.4, 0.06, 2.96, 14.8);
      // Gate A20: the open doors, the jet bridge behind them going down and round, the sign, the desk
      const g = FLIGHT_GATE.z;
      sheet.quad(k, pic.bridge, x1 - 0.03, 1.28, g, 2.15, 2.55, -Math.PI / 2, 0xd8d8d8);
      for (const s of [-1, 1]) {
        k.box(vcMat(0.35, 0.5), 0x5a5f66, x1 - 0.06, 1.3, g + s * 1.12, 0.14, 2.6, 0.14);
        k.box(vcMat(0.35, 0.3), 0xd8dbde, x1 - 0.52, 1.24, g + s * 1.08, 0.96, 2.44, 0.05); // the leaves, held open
        k.box(vcMat(0.4), 0x2d5a8e, x1 - 0.52, 1.5, g + s * 1.045, 0.5, 0.7, 0.02);
      }
      k.box(vcMat(0.35, 0.5), 0x5a5f66, x1 - 0.06, 2.62, g, 0.14, 0.14, 2.38);
      k.box(vcMat(0.5), 0x1b1d22, x1 - 0.12, 3.14, g, 0.16, 0.84, 2.7);
      sheet.quad(k, pic.a20, x1 - 0.21, 3.14, g, 2.6, 0.73, -Math.PI / 2);
      k.box(vcMat(0.45), 0x3a1650, x1 - 0.42, 0.55, g - 2.1, 0.5, 1.1, 0.9);
      k.box(vcMat(0.3, 0.3), 0xe7e4dd, x1 - 0.45, 1.12, g - 2.1, 0.62, 0.05, 1);
      k.box(vcMat(0.5), 0xe8357e, x1 - 0.68, 0.55, g - 2.1, 0.03, 0.12, 0.9);
      sheet.quad(k, pic.flight, x1 - 0.7, 0.72, g - 2.1, 0.8, 0.55, -Math.PI / 2);
    });
    for (const [x, z, r] of [[14.5, -4.6, -1], [14.5, 0.4, -1], [16.4, -7, 0], [19.6, 2, 0], [19.4, -3.7, 2]] as const) ppl.standing.push({ x, y: up, z, rot: r === -1 ? -Math.PI / 2 : r, shirt: 0x2b4a8c, vest: 0x1b2f5c });
    ppl.standing.push({ x: x1 - 0.5, y: up, z: FLIGHT_GATE.z - 3, rot: -Math.PI / 2 - 0.5, shirt: 0xf0ece4, vest: 0x3a1650 }); // the gate's agent, beside the desk
    for (const [i, [x, z]] of ([[11.7, -6.2], [11, -5.4], [11.9, -3.6], [11.2, -0.6], [12, 1.7], [17.2, -9.8], [16.4, 5.3], [21.7, -6.4]] as const).entries()) ppl.standing.push({ x, y: up, z, rot: Math.PI / 2 + (i % 3) * 0.2 - 0.2, shirt: GUEST_SHIRTS[(i * 4 + 2) % GUEST_SHIRTS.length] });
  });

  // ---- upstairs to the south: check-in, a counter each for three airlines, with their kiosks in front
  const airlines = [
    { z: 17.6, id: 'ap-checkin-wn', name: 'SOUTHWEST', label: 'Southwest check-in', hint: 'bags, boarding pass, pet in cabin', bg: '#1f3f9e', ink: '#ffc53c', body: 0x1f3f9e, line: 0xffc53c },
    { z: 25.4, id: 'ap-checkin-nk', name: 'SPIRIT', label: 'Spirit check-in', hint: 'bags, seats, boarding pass', bg: '#f7e017', ink: '#111111', body: 0xe8d21a, line: 0x1b1b1b },
    { z: 33.2, id: 'ap-checkin-g4', name: 'ALLEGIANT', label: 'Allegiant check-in', hint: 'bundles, legroom, boarding pass', bg: '#123a6e', ink: '#ff9a2a', body: 0x123a6e, line: 0xff9a2a },
  ];
  airlines.forEach((a, n) => {
    const px = f.sheet.text(330, 70, a.name, a.ink, a.bg, SANS);
    b.collider(19.4, 20.3, a.z - 3.1, a.z + 3.1, up, up + 1.15, true);
    b.shopSpots.push({ kind: 'store', catalog: a.id, position: new THREE.Vector3(18.3, up, a.z - 2.2), end: new THREE.Vector3(18.3, up, a.z + 2.2), radius: 1.8, label: a.label, hint: a.hint });
    looksUsable('desk', 18.3, a.z);
    for (const u of [-1.4, 1.4]) b.collider(15.5, 16, a.z + u - 0.3, a.z + u + 0.3, up, up + 1.4, true);
    f.draw((k, ppl, sheet) => {
      k.at(0, up, a.z, 0, () => {
        k.box(vcMat(0.5), a.body, x1 - 0.08, 2.1, 0, 0.16, 4.2, 6.9);
        k.box(vcMat(0.5), DARK, x1 - 0.2, 3, 0, 0.12, 1.3, 5.9);
        sheet.quad(k, px, x1 - 0.27, 3, 0, 5.7, 1.21, -Math.PI / 2);
        k.box(glowMat(), a.line, x1 - 0.18, 2.1, 0, 0.05, 0.06, 6.8);
        k.box(vcMat(0.4), 0xe7e4dd, 19.85, 0.54, 0, 0.8, 1.08, 6.1);
        k.box(vcMat(0.25, 0.3), 0x3a3e44, 19.85, 1.11, 0, 0.95, 0.06, 6.2);
        k.box(vcMat(0.4), a.body, 19.43, 0.55, 0, 0.03, 0.5, 6.1);
        // the belt behind it that takes the cases away
        k.box(vcMat(0.8), 0x23262b, 21.7, 0.25, 0, 0.9, 0.5, 6.8);
        for (const [i, u] of [-2.4, 0.3, 2.1].entries()) {
          k.box(vcMat(0.4, 0.1), BAGS[(n * 3 + i) % BAGS.length], 21.7, 0.72, u, 0.3, 0.44, 0.62);
          k.box(vcMat(0.6), DARK, 21.7, 0.96, u, 0.05, 0.05, 0.24);
        }
        for (const u of [-2, 0, 2]) {
          k.box(vcMat(0.4), DARK, 20, 1.36, u + 0.3, 0.05, 0.34, 0.5);
          k.box(glowMat(), 0x9ad0ff, 20.03, 1.36, u + 0.3, 0.02, 0.28, 0.44);
          k.box(vcMat(0.35, 0.7), STEEL, 19.05, 0.12, u - 0.55, 0.6, 0.24, 0.8);
        }
        for (const u of [-1.4, 1.4]) {
          k.box(vcMat(0.4, 0.2), 0xe7e4dd, 15.75, 0.55, u, 0.34, 1.1, 0.5);
          k.box(vcMat(0.4), DARK, 15.68, 1.25, u, 0.08, 0.44, 0.5, 0, 0, 0.35);
          k.box(glowMat(), a.line, 15.63, 1.26, u, 0.03, 0.36, 0.42, 0, 0, 0.35);
        }
      });
      for (const u of [-2, 0, 2]) ppl.standing.push({ x: 20.75, y: up, z: a.z + u, rot: -Math.PI / 2, shirt: a.body, vest: 0x1b1d22 });
      ppl.standing.push({ x: 18.5, y: up, z: a.z + 1.2 - n * 0.9, rot: Math.PI / 2, shirt: GUEST_SHIRTS[(n * 3 + 1) % GUEST_SHIRTS.length] });
      suitcase(k, 18.3, a.z + 1.9 - n * 0.9, 0.4, BAGS[n + 4], 0.66, up);
      if (n !== 1) ppl.standing.push({ x: 15.1, y: up, z: a.z + 1.4, rot: Math.PI / 2, shirt: GUEST_SHIRTS[(n * 5 + 4) % GUEST_SHIRTS.length] });
    });
  });

  // ---- seats: rows of black ones on a steel beam, down here by the wall and upstairs along the rail
  const row = (x: number, z: number, n: number, yaw: number, y: number, taken: readonly number[] = []): void => seatRow(b, f, x, z, n, yaw, y, taken);
  for (const [i, z] of [-34, -28.5, -23, -17.5, 12, 17.5, 23, 28.5].entries()) row(x0 + 1.1, z, 6, Math.PI / 2, 0, i % 2 ? [1, 4] : [2]);
  for (const [i, z] of [-35, -29, -23, 13, 19, 25, 31].entries()) {
    row(11.9, z, 5, -Math.PI / 2, up, i % 3 === 1 ? [3] : []);
    row(12.7, z, 5, Math.PI / 2, up, i % 3 === 0 ? [1] : []);
  }

  // ---- under the mezzanine: gifts, coffee, a bar
  f.shop(x1 - 0.1, -25, -Math.PI / 2, 12, 3.5, BURGUNDY, { text: 'LAS VEGAS GIFTS', fg: '#ffffff', bg: '#6e2a2e', family: SANS }, 't1-gifts', 'Las Vegas Gifts, Terminal 1', 'a snow globe without snow, a neck pillow');
  f.food(x1 - 0.1, 32, -Math.PI / 2, 8, 3.5, 0x2a5a48, { text: 'RUNWAY COFFEE', fg: '#ffffff', bg: '#1d4a3a', family: SANS }, 't1-coffee', 'Runway Coffee', 'red eye, cold brew, a warm cookie', 0xffe0a8, [0x8a5a30, 0x2a5a48], { shirt: 0x2a5a48, vest: 0x17120e });
  f.bar(16.2, 19.5, 9, 4.2, { top: 0x3a3036, front: BURGUNDY, trim: STEEL, stool: 0x1b1d22, glow: 0x7ab8ff, bartender: [0x1b1d22, 0x6e2a2e] }, 't1-bar', 'Baggage Claim Bar', 'one while you wait for the bags', 171);

  // ---- upstairs to the north, by the A gates: the gate bar, and the ramp at night behind it
  f.bar(17.9, -29.4, 6.2, 3.8, { top: 0x2c2f36, front: 0x23417a, trim: STEEL, stool: 0x1b1d22, glow: 0xffb35a, bartender: [0x1b1d22, 0x23417a] }, flatBarCatalog('Gate Bar'), 'Terminal 1 Gate Bar', 'one more before the flight', 711, up);
  {
    const px = f.sheet.text(420, 72, 'GATE BAR', '#ffd9a0', '#1b1d22', SANS);
    for (const [tx, tz] of [[15.6, -35.4], [18.8, -36.2]]) b.collider(tx - 0.35, tx + 0.35, tz - 0.35, tz + 0.35, up, up + 1.1, true);
    f.draw((k, ppl, sheet) => k.at(0, up, 0, 0, () => {
      k.box(vcMat(0.5), 0x1b1d22, 17.9, 3.2, -26.9, 4.4, 0.86, 0.16);
      for (const s of [-1, 1]) {
        sheet.quad(k, px, 17.9, 3.2, -26.9 + s * 0.09, 4.2, 0.72, s > 0 ? 0 : Math.PI);
        k.cyl(vcMat(0.4, 0.7), STEEL, 17.9 + s * 1.9, (3.63 + h - up) / 2, -26.9, 0.02, 0.02, h - up - 3.63, 5);
      }
      // the window: dusk over the ramp, the tails of the planes at their gates
      k.quad(glowMat(), 0x23365e, x1 - 0.05, 2.15, -30.6, 13.4, 2.9, -Math.PI / 2);
      k.quad(glowMat(), 0x8a5a4a, x1 - 0.055, 1.2, -30.6, 13.4, 0.5, -Math.PI / 2);
      k.quad(glowMat(), 0x3a3c44, x1 - 0.06, 0.85, -30.6, 13.4, 0.35, -Math.PI / 2);
      for (const [i, z] of [-35.6, -32.2, -28.9, -25.6].entries()) {
        const tail = new THREE.ShapeGeometry(new THREE.Shape([[-0.95, 0], [0.75, 0], [1, 1.25], [0.55, 1.25]].map(([u, v]) => new THREE.Vector2(u, v))));
        k.add(tail, glowMat(), [0x2d4aa2, 0xe8d21a, 0x9a2030, 0x123a6e][i], x1 - 0.07, 1.25, z, -Math.PI / 2);
        k.quad(glowMat(), 0xc9ced6, x1 - 0.068, 1.12, z + 0.5, 2.6, 0.34, -Math.PI / 2);
        for (let q = 0; q < 6; q++) k.quad(glowMat(), 0xffe2a0, x1 - 0.075, 1.16, z + 1.5 - q * 0.32, 0.12, 0.09, -Math.PI / 2);
      }
      for (let q = 0; q < 16; q++) k.quad(glowMat(), q % 3 ? 0x5f9aff : 0xffe9b0, x1 - 0.072, 0.78, -36.9 + q * 0.84, 0.06, 0.05, -Math.PI / 2);
      for (let q = 0; q < 6; q++) k.box(vcMat(0.4, 0.5), DARK, x1 - 0.04, 2.15, -37.3 + q * 2.68, 0.08, 3.02, 0.1);
      for (const y of [0.66, 3.64]) k.box(vcMat(0.4, 0.5), DARK, x1 - 0.04, y, -30.6, 0.08, 0.1, 13.5);
      // two high tables for those with a suitcase
      for (const [i, [tx, tz]] of ([[15.6, -35.4], [18.8, -36.2]] as const).entries()) {
        k.cyl(vcMat(0.3, 0.8), STEEL, tx, 0.53, tz, 0.04, 0.04, 1.06, 8);
        k.cyl(vcMat(0.3, 0.8), STEEL, tx, 0.02, tz, 0.3, 0.32, 0.04, 14);
        k.cyl(vcMat(0.25, 0.2), 0x2c2f36, tx, 1.08, tz, 0.4, 0.4, 0.05, 18);
        for (const [u, v, c] of [[0.14, 0.05, 0xe8a63a], [-0.12, -0.1, 0xd8e6ea]] as const) k.cyl(vcMat(0.2), c, tx + u, 1.18, tz + v, 0.04, 0.032, 0.15, 10);
        ppl.standing.push({ x: tx + 0.75, y: up, z: tz + 0.1, rot: -Math.PI / 2, shirt: GUEST_SHIRTS[(i * 4 + 2) % GUEST_SHIRTS.length] }, { x: tx - 0.7, y: up, z: tz - 0.25, rot: Math.PI / 2 - 0.3, shirt: GUEST_SHIRTS[(i * 4 + 5) % GUEST_SHIRTS.length] });
      }
      suitcase(k, 16.4, -34.6, 0.5, BAGS[3], 0.66);
    }));
  }

  f.draw((k) => {
    // on the floor in front of it: two rails of shirts, a table of snow globes, a pair of dice as tall as he is
    for (const [n, z] of [-28.6, -21.4].entries()) {
      for (let i = 0; i < 16; i++) k.box(vcMat(0.9), [0xd8282e, 0x15161a, 0xf2ece0, 0x2a55c8, 0xf0b81a][(i + n * 2) % 5], 19.2, 1.08, z + (i - 7.5) * 0.13, 0.46, 0.74, 0.07);
      k.box(vcMat(0.35, 0.8), STEEL, 19.2, 1.5, z, 0.04, 0.04, 2.3);
      for (const s of [-1, 1]) k.box(vcMat(0.35, 0.8), STEEL, 19.2, 0.76, z + s * 1.14, 0.5, 1.52, 0.04);
    }
    k.box(vcMat(0.6), BURGUNDY, 19.2, 0.4, -25, 0.9, 0.8, 1.7);
    k.box(vcMat(0.4), 0xf4efe6, 19.2, 0.82, -25, 1, 0.05, 1.8);
    for (let i = 0; i < 12; i++) {
      const [gx, gz] = [19.2 + ((i % 3) - 1) * 0.3, -25.6 + Math.floor(i / 3) * 0.4];
      k.cyl(vcMat(0.4), i % 2 ? 0x2a55c8 : 0x7a1c22, gx, 0.875, gz, 0.07, 0.085, 0.07, 12);
      k.add(new THREE.SphereGeometry(0.085, 10, 8), glowMat(), i % 2 ? 0xa8d8f4 : 0xf4c8dc, gx, 0.975, gz);
    }
    for (const [dx, dz, ry] of [[16.9, -31.4, 0.4], [17.9, -32.1, -0.3]]) k.at(dx, 0.45, dz, ry, () => {
      k.box(vcMat(0.3), 0xc4182a, 0, 0, 0, 0.9, 0.9, 0.9);
      const dot = (x: number, y: number, z: number, side: 'x' | 'y' | 'z'): void => k.box(vcMat(0.5), 0xffffff, x, y, z, side === 'x' ? 0.012 : 0.15, side === 'y' ? 0.012 : 0.15, side === 'z' ? 0.012 : 0.15);
      for (const s of [-1, 1]) {
        for (const [u, v] of [[-0.24, -0.24], [0.24, 0.24], [0, 0], [0.24, -0.24], [-0.24, 0.24]]) dot(s * 0.452, u, v, 'x');
        for (const [u, v] of [[-0.24, -0.24], [0.24, 0.24]]) dot(u, v, s * 0.452, 'z');
        dot(0, 0.452, s * 0.24, 'y');
      }
    });
    // luggage carts in their racks, palms in pots
    for (const [cx, cz] of [[6.9, -29.2], [6.9, 16.3]]) for (let i = 0; i < 7; i++) {
      k.box(vcMat(0.3, 0.8), STEEL, cx, 0.16, cz + (i - 3) * 0.28, 0.62, 0.04, 0.8);
      for (const s of [-1, 1]) k.box(vcMat(0.3, 0.8), STEEL, cx + s * 0.29, 0.58, cz + (i - 3) * 0.28 - 0.36, 0.035, 0.86, 0.035);
      k.box(vcMat(0.5), 0xd86a1a, cx, 1.02, cz + (i - 3) * 0.28 - 0.38, 0.66, 0.06, 0.06);
    }
    for (const [cx, cz] of [[x0 + 1.4, -7.9], [x0 + 1.4, 3.5], [21.6, 8.2], [21.6, -13.6], [21.6, -38.6], [x0 + 1.4, 38.4], [x0 + 1.4, -38.6]]) pottedPalm(k, cx, cz, 3.1, 0x8a8278);
  });
  for (const [ax2, bx2, az, bz, y] of [[18.9, 19.5, -29.8, -27.4, 1.5], [18.9, 19.5, -22.6, -20.2, 1.5], [18.7, 19.7, -25.9, -24.1, 1], [16.4, 18.5, -32.7, -30.9, 0.9], [6.5, 7.3, -30.4, -28, 1], [6.5, 7.3, 15.1, 17.5, 1]]) b.collider(ax2, bx2, az, bz, 0, y, true);
  for (const [cx, cz] of [[x0 + 1.4, -7.9], [x0 + 1.4, 3.5], [21.6, 8.2], [21.6, -13.6], [21.6, -38.6], [x0 + 1.4, 38.4], [x0 + 1.4, -38.6]]) b.collider(cx - 0.35, cx + 0.35, cz - 0.35, cz + 0.35, 0, 0.7, true);

  // ---- the Hacienda's plane over the middle, on its cables; its story by the rail upstairs
  f.draw((k, _p, sheet) => {
    const [px, py, pz] = [-9.4, 6.75, -2.2];
    k.at(px, py, pz, -Math.PI / 2 + 0.55, () => cessna(k, (s) => sheet.quad(k, pic.hacienda, s * 0.5, 0.08, -2.15, 1.5, 0.28, (s * Math.PI) / 2 - s * 0.08)));
    for (const [u, w] of [[-1.6, 0.4], [1.6, 0.4], [0, -3.4]]) {
      const [c, s] = [Math.cos(-Math.PI / 2 + 0.55), Math.sin(-Math.PI / 2 + 0.55)];
      k.cyl(vcMat(0.4, 0.8), 0x55595f, px + u * c + w * s, (py + 0.3 + h) / 2, pz - u * s + w * c, 0.012, 0.012, h - py - 0.3, 4);
    }
    k.box(vcMat(0.4, 0.6), STEEL, MEZ.x + 0.5, up + 0.55, 3.2, 0.08, 1.1, 0.08);
    k.box(vcMat(0.4, 0.6), DARK, MEZ.x + 0.5, up + 1.3, 3.2, 0.06, 0.74, 1.8, 0, 0, 0.3);
    k.at(MEZ.x + 0.54, up + 1.31, 3.2, Math.PI / 2, () => k.at(0, 0, 0, 0, () => sheet.quad(k, pic.story, 0, 0.01, 0.01, 1.7, 0.667)));
  });
  b.collider(MEZ.x + 0.3, MEZ.x + 0.7, 2.3, 4.1, up, up + 1.3, true);

  // ---- people with their bags on the way out, and up
  b.crowd.tourists.push(
    { pts: [[-17.5, -36], [-17.8, -10], [-18, -3], [-25, -3]], prop: 'bag' },
    { pts: [[-18.6, 34], [-18.4, 6], [-18, -1], [-25, -1]], prop: 'bag' },
    { pts: [[-13, -4.8], [-3, -4.8], [-13, -4.9]], prop: 'bag' },
    { pts: [[-12.5, 0.6], [-2.4, 0.6]], prop: 'none' },
    { pts: [[7.4, -36], [7.6, -7]], prop: 'bag' },
    { pts: [[7.4, 34], [7.5, 4]], prop: 'bag' },
    { pts: [[13, -34], [13.2, -14], [18, -12]], prop: 'none' },
    { pts: [[13, 8], [13.2, 13], [19.8, 13]], prop: 'none' },
    { pts: [[-9, -19.2], [6, -19.2]], prop: 'bag' },
    { pts: [[-9, 16.2], [6, 16.2]], prop: 'bag' },
    { pts: [[-9, 25.7], [6, 25.7]], prop: 'none' },
  );
  b.pickup(x0 + 1.1, 0.5, -31, 3, 'Left on a seat at baggage claim', true);
  b.pickup(20, 0.2, 9.5, 2, 'Under the mezzanine', true);
  b.pickup(20.5, up + 0.2, 36.5, 5, 'Quiet end of the mezzanine', true);
  for (const [x, z] of [[-9, -29], [-9, 26], [-18.6, -2.2], [3, -4]]) b.light(0xf4f6ff, 30, 30, x, h - 1.4, z, 0.95);
  b.light(0xffe2bc, 22, 20, 16, 3.6, 26, 0.95);
  b.light(0xffe2bc, 22, 20, 16, 3.6, -25, 0.95);
  b.zone('Terminal 1 • Baggage Claim', x0, x1, z0, z1);

  // ---- the way in: two pairs of glass doors in the slanted front, and the lobby behind them
  // (last of all: the first picture taken from the sheet paints it, with what has been added by then)
  const [ax, bx] = [baggageWall(DOOR.z0), baggageWall(DOOR.z1)];
  const porch = new Kit();
  flat(porch, terrazzo(), [[ax - 0.12, DOOR.z0], [x0 + 0.1, DOOR.z0], [x0 + 0.1, DOOR.z1], [bx - 0.12, DOOR.z1]], 0.032, 1.8, 0x8fa3b2);
  for (const [z, x, s] of [[DOOR.z0, ax, -1], [DOOR.z1, bx, 1]] as const) {
    const len = x0 - x;
    b.collider(x + 0.1, x0, Math.min(z, z + s * 0.3), Math.max(z, z + s * 0.3), 0, DOOR.h, true);
    porch.box(vcMat(0.5), WHITE, x + len / 2 + 0.1, DOOR.h / 2, z + s * 0.1, len - 0.2, DOOR.h, 0.2);
    porch.box(vcMat(0.35), 0x7b4a4b, x + len / 2 + 0.1, 0.5, z + s * 0.08, len - 0.2, 1, 0.2);
    f.sheet.quad(porch, s < 0 ? pic.welcome : pic.shows, x + len / 2 + 0.3, 2.35, z - s * 0.03, 5.4, 1.48, s < 0 ? 0 : Math.PI);
    porch.box(vcMat(0.4, 0.5), DARK, x + len / 2 + 0.3, 2.35, z, 5.56, 1.64, 0.04);
  }
  flat(porch, vcMat(0.8), [[ax + 0.1, DOOR.z0], [bx + 0.1, DOOR.z1], [x0, DOOR.z1], [x0, DOOR.z0]].reverse() as Array<[number, number]>, DOOR.h + 0.02, 1, 0x9a9a98);
  porch.box(vcMat(0.6), 0xcfd2d5, (Math.max(ax, bx) + x0) / 2, DOOR.h + 0.06, mid, x0 - Math.max(ax, bx), 0.1, DOOR.z1 - DOOR.z0);
  b.collider(ax, x0, DOOR.z0, DOOR.z1, DOOR.h, DOOR.h + 0.2);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) porch.box(glowMat(), 0xfff6e2, x0 - 1.6 - i * 2.4, DOOR.h - 0.01, mid + s * 2.2, 1.2, 0.03, 0.6);
  const run = Math.hypot(bx - ax, DOOR.z1 - DOOR.z0);
  const turn = Math.atan2(-(DOOR.z1 - DOOR.z0) / run, (bx - ax) / run);
  const front = [(ax + bx) / 2, mid] as const;
  porch.at(front[0], 0, front[1], turn, () => {
    // its own x runs along the front to the south, its own +z looks into the building or out of it: every part is as deep as the wall, both sides alike
    const half = run / 2;
    const post = (u: number, w: number): void => porch.box(vcMat(0.35, 0.6), 0x5a5f66, u, DOOR.h / 2, 0, w, DOOR.h, 0.5);
    for (const s of [-1, 1]) {
      post(s * (half - 0.12), 0.3);
      post(s * 1.0, 0.16);
      porch.box(glassMat(), 0xffffff, s * 0.52, 1.55, 0.12 * s, 0.9, 2.9, 0.04);
      porch.box(glassMat(), 0xffffff, s * (half - 0.75), 1.55, 0.12 * s, 0.95, 2.9, 0.04);
      for (const u of [s * 0.1, s * 0.96, s * (half - 0.3), s * (half - 1.2)]) porch.box(vcMat(0.35, 0.6), 0x3a3e44, u, 1.55, 0.12 * s, 0.06, 2.9, 0.07);
    }
    porch.box(vcMat(0.35, 0.6), 0x5a5f66, 0, 3.12, 0, run, 0.18, 0.5);
    porch.box(vcMat(0.5), DARK, 0, (3.2 + DOOR.h) / 2, 0, run, DOOR.h - 3.2, 0.46);
    porch.box(vcMat(0.3, 0.6), 0x9a9fa6, 0, 0.025, 0, run, 0.03, 1.5);
    for (const ry of [0, Math.PI]) porch.at(0, 0, 0, ry, () => {
      f.sheet.quad(porch, pic.doors[0], -2.7, (3.2 + DOOR.h) / 2, 0.25, 0.7, 0.7);
      f.sheet.quad(porch, pic.doors[1], 2.7, (3.2 + DOOR.h) / 2, 0.25, 0.7, 0.7);
      f.sheet.quad(porch, pic.claim, 0, (3.2 + DOOR.h) / 2, 0.25, 3.4, 0.64);
    });
  });
  const along = (u: number): [number, number] => [front[0] + ((bx - ax) / run) * u, front[1] + ((DOOR.z1 - DOOR.z0) / run) * u];
  for (const u of [-0.8, -0.4, 0, 0.4, 0.8, -(run / 2 - 0.15), run / 2 - 0.15]) {
    const [x, z] = along(u);
    b.collider(x - 0.2, x + 0.2, z - 0.22, z + 0.22, 0, DOOR.h, true);
  }
  for (const u of [-2.4, 2.4]) {
    const [x, z] = along(u);
    usableDoor(x, z, -1, 0, 0, 1.4, 2.4);
  }
  const lobby = new THREE.Group();
  lobby.name = 'airport/baggage-lobby';
  porch.flush(lobby);
  b.add(lobby);
  usableDoor(x0, mid, -1, 0, 0, 1.6, 2.4);

  // ---- drawn when he is near, seen from inside or through the doors
  const gate: GateBox = { minX: x0, maxX: x1, minZ: z0, maxZ: z1, height: h, doors: [{ x: x0, z: mid, nx: -1, nz: 0, half: (DOOR.z1 - DOOR.z0) / 2 }] };
  lazyInterior(b, 'interior:t1-baggage-look', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    f.each(k, ppl);
    k.flush(group);
    buildSlots(group, slots, 0x1b1d22);
    const crowd = peopleInGroups(group, ppl, 14, 20);

    const belt = new THREE.Mesh(mergeGeometries(BELTS.map(([x, z]) => {
      const g = ring(BELT.r0, BELT.y0, BELT.r1, BELT.y1).translate(x, 0, z);
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(1), 3));
      return g;
    }))!, slats());
    group.add(belt);

    // the bags on the belts, the steps of the escalators
    const EACH = 11;
    const bags = new THREE.InstancedMesh(lyingCase(), vcMat(0.45, 0.1), BELTS.length * EACH);
    const col = new THREE.Color();
    for (let i = 0; i < bags.count; i++) bags.setColorAt(i, col.setHex(BAGS[(i * 7 + (i >> 3)) % BAGS.length]));
    const N = 24;
    const steps = new THREE.InstancedMesh(new THREE.BoxGeometry((go * FLIGHT.steps) / N, 0.24, 1.16).translate(0, -0.12, 0), vcMat(0.45, 0.5), N * 2);
    for (let i = 0; i < steps.count; i++) steps.setColorAt(i, col.setHex(i % 2 ? 0x777c83 : 0x5f646b));
    for (const m of [bags, steps]) {
      m.frustumCulled = false;
      m.userData.dynamic = true;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const n = m.geometry.getAttribute('position').count;
      if (!m.geometry.getAttribute('color')) m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      group.add(m);
    }
    const M = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const lean = new THREE.Quaternion();
    const Y = new THREE.Vector3(0, 1, 0);
    const X = new THREE.Vector3(1, 0, 0);
    const one = new THREE.Vector3(1, 1, 1);
    const p = new THREE.Vector3();
    const tilt = Math.atan2(BELT.y0 - BELT.y1, BELT.r1 - BELT.r0);
    return [crowd, (t) => {
      const map = slats().map!;
      map.offset.x = -((t * BELT.speed) / 1.4) % 1;
      BELTS.forEach(([x, z], c) => {
        for (let i = 0; i < EACH; i++) {
          // (not evenly: some come in twos)
          const s = t * BELT.speed + ((i + ((i * 5 + c * 3) % 7) * 0.09) * LOOP) / EACH;
          const at = loopAt(s);
          q.setFromAxisAngle(Y, Math.atan2(-at.dz, at.dx) + (((i * 3 + c) % 5) - 2) * 0.12).multiply(lean.setFromAxisAngle(X, tilt));
          M.compose(p.set(x + at.x, (BELT.y0 + BELT.y1) / 2 + 0.01, z + at.z), q, one);
          bags.setMatrixAt(c * EACH + i, M);
        }
      });
      bags.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < N; i++) for (const [j, z] of [FLIGHT.up, FLIGHT.down].entries()) {
        const u = ((i + (j ? -1 : 1) * t * 1.3) % N + N) % N / N;
        M.makeTranslation(FLIGHT.x0 + u * (FLIGHT.x1 - FLIGHT.x0), Math.max(0.05, u * MEZ.y + 0.02), z);
        steps.setMatrixAt(j * N + i, M);
      }
      steps.instanceMatrix.needsUpdate = true;
    }];
  });

  // ---- what carries him: a belt he stands on, a moving stair
  let carried = false;
  b.every(() => {
    const { x, y, z } = viewer.cat;
    let [vx, vz] = [0, 0];
    if (!viewer.riding && x > x0 && x < x1 && z > z0 && z < z1) {
      if (y > 0.4 && y < 0.7) {
        const c = BELTS.find(([, cz]) => Math.abs(z - cz) < BELT.r1);
        if (c) {
          const dx = x - c[0];
          const dz = z - c[1];
          const over = Math.max(0, Math.abs(dx) - BELT.l);
          const r = Math.hypot(over, dz);
          if (r > BELT.r0 && r < BELT.r1) [vx, vz] = over ? [(-dz / r) * BELT.speed, ((Math.sign(dx) * over) / r) * BELT.speed] : [-Math.sign(dz) * BELT.speed, 0];
        }
      }
      if (x > FLIGHT.x0 && x < FLIGHT.x1 && y > 0.1 && y < MEZ.y) for (const [fz, d] of [[FLIGHT.up, 1], [FLIGHT.down, -1]]) if (Math.abs(z - fz) < FLIGHT.half) [vx, vz] = [d * 0.7, 0];
    }
    if (vx || vz) viewer.belt.set(vx, 0, vz);
    else if (carried) viewer.belt.set(0, 0, 0);
    carried = !!(vx || vz);
  });
}
