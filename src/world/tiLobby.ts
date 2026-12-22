import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { Kit, chandelier, glowMat, ropeLine, vcMat, type DressLook } from './interiorKit';
import { Fitout, carpet } from './newFloorKit';
import { canvasTex, mapLit } from './themedKit';
import { looksUsable } from './usable';
import { deskCatalog, fixtureSpot } from './walkinFixtures';
import { floorRect, gateOf, paintMarble, pottedPalm } from './walkinKit';
import './walkinCatalogsNew';

/*
 * Treasure Island's front lobby, behind the casino's north door (insideTreasureIsland.district.ts, true-size map only): the long desk of carved white plaster
 * that bends round the room, tall windows on the garden behind it, an amber ceiling in deep squares with light in every one, crystal lamps, and the orange
 * carpet with the big crest. From pictures of the present lobby. The casino's numbers.
 */

/** The room and its way in from the casino (south). */
export const TL = { x0: -112, x1: -76, z0: -417, z1: -391.5, h: 8.4 } as const;
export const TL_DOOR = { x0: -89, x1: -83 } as const;
const DOOR_H = 5;
const CREAM = 0xecd2a4;
const WOOD = 0xe0bd88;
const GILT = 0xc8984a;
/** The line of the desk's guest side: down the east wall, round the corner, along the windows. */
const DESK: ReadonlyArray<readonly [number, number]> = (() => {
  const p: [number, number][] = [];
  for (let z = -396.4; z > -404; z -= 0.76) p.push([-80.4, z]);
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * (Math.PI / 2);
    p.push([-88.4 + Math.cos(a) * 8, -404 - Math.sin(a) * 8]);
  }
  for (let x = -89.2; x >= -107.7; x -= 0.8) p.push([x, -412]);
  return p;
})();

const lobbyCarpet = () =>
  carpet('ti-lobby', '#b5702f', (ctx, S, wrap) => {
    // fine curls, tone on tone, and pale lines that cross the room
    for (let i = 0; i < 60; i++) {
      const [x, y] = [((i * 197) % 512) * (S / 512), ((i * 331) % 512) * (S / 512)];
      wrap(x, y, 30, (px, py) => {
        ctx.strokeStyle = i % 3 ? 'rgba(120,62,20,0.55)' : 'rgba(226,170,98,0.6)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, py, 8 + (i % 4) * 4, i, i + 4.1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px + 14, py + 6, 5 + (i % 3) * 3, i + 2, i + 5.6);
        ctx.stroke();
      });
    }
  });

let crestTex: THREE.CanvasTexture | null = null;
/** The crest in the middle of the carpet: a lily with curled leaves over a row of red and blue points. */
const crest = (): THREE.Material =>
  mapLit((crestTex ??= canvasTex(1024, 768, (ctx, w, h) => {
    ctx.fillStyle = '#b5702f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#efd9ae';
    ctx.lineWidth = 9;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    const points = ['#b32a24', '#2f5f96', '#b32a24', '#2a1c16', '#b32a24', '#2f5f96', '#b32a24'];
    points.forEach((c, i) => {
      const x = 40 + i * 135;
      for (const s of [0, 1]) {
        ctx.fillStyle = s ? '#5a1c16' : c;
        ctx.beginPath();
        ctx.moveTo(x + 67, h - 210 + (i % 2) * 50);
        ctx.lineTo(x + (s ? 134 : 0), h - 24);
        ctx.lineTo(x + 67, h - 24);
        ctx.fill();
      }
    });
    ctx.lineCap = 'round';
    for (const [c, l] of [['#2a1c16', 40], ['#d8a35a', 20]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = l;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + s * 30, 470);
        ctx.bezierCurveTo(w / 2 + s * 190, 330, w / 2 + s * 360, 380, w / 2 + s * 380, 470);
        ctx.bezierCurveTo(w / 2 + s * 390, 540, w / 2 + s * 290, 540, w / 2 + s * 300, 470);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(w / 2 + s * 20, 440);
        ctx.bezierCurveTo(w / 2 + s * 40, 300, w / 2 + s * 170, 300, w / 2 + s * 150, 190);
        ctx.stroke();
      }
    }
    for (const [c, f] of [['#2a1c16', 1], ['#c9b24a', 0.74]] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(w / 2, 280 - 220 * f);
      ctx.bezierCurveTo(w / 2 + 130 * f, 250, w / 2 + 70 * f, 380, w / 2, 280 + 190 * f);
      ctx.bezierCurveTo(w / 2 - 70 * f, 380, w / 2 - 130 * f, 250, w / 2, 280 - 220 * f);
      ctx.fill();
    }
    ctx.fillStyle = '#b32a24';
    ctx.fillRect(w / 2 - 120, 478, 240, 34);
  })), 0.94);

let gardenTex: THREE.CanvasTexture | null = null;
/** What the windows look on: palms in front of the last light. */
const garden = (): THREE.CanvasTexture =>
  (gardenTex ??= canvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#24527e');
    g.addColorStop(0.7, '#5f93b4');
    g.addColorStop(1, '#8a9a80');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const x = 28 + i * 57;
      const top = 60 + ((i * 53) % 70);
      ctx.strokeStyle = i % 2 ? '#1c3226' : '#29452e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(x + 6, (h + top) / 2, x, top);
      ctx.stroke();
      ctx.lineWidth = 5;
      for (let q = 0; q < 9; q++) {
        const a = -Math.PI * (0.02 + q * 0.12);
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.quadraticCurveTo(x + Math.cos(a) * 26, top + Math.sin(a) * 26 - 8, x + Math.cos(a) * 44, top + Math.sin(a) * 30 + 14);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#1e3a26';
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.arc(i * 21, h - 4 - ((i * 7) % 12), 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }, true));

let plasterTex: THREE.CanvasTexture | null = null;
/** The desk's front: white plaster carved in waves and shells. */
const plaster = (): THREE.Material =>
  mapLit((plasterTex ??= canvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#efe6d6';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x = i * 128;
      for (const [d, c] of [[4, '#b9a98c'], [0, '#fffaf0']] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(x + d, 190 + d);
        ctx.bezierCurveTo(x + 40 + d, 40 + d, x + 120 + d, 60 + d, x + 96 + d, 130 + d);
        ctx.bezierCurveTo(x + 84 + d, 165 + d, x + 50 + d, 150 + d, x + 64 + d, 118 + d);
        ctx.stroke();
        for (let q = 0; q < 5; q++) {
          ctx.beginPath();
          ctx.moveTo(x + 118 + d, 216 + d);
          ctx.lineTo(x + 92 + q * 13 + d, 172 + Math.abs(q - 2) * 7 + d);
          ctx.stroke();
        }
      }
    }
  }, true)), 0.7);

const LOOK: DressLook = { trim: GILT, wood: 0x8a5a30, dark: 0x3a2414, accent: 0xb32a24, seat: 0x9a2a1e, cove: 0xffc070 };

export function buildTiLobby(b: WorldBuilder): void {
  const f = new Fitout(b, 'Treasure Island', [1024, 512]);
  const { x0, x1, z0, z1, h } = TL;
  const T = 0.4;
  b.collider(x0, x0 + T, z0, z1, 0, h, true);
  b.collider(x1 - T, x1, z0, z1, 0, h, true);
  b.collider(x0, x1, z0, z0 + T, 0, h, true);
  b.collider(x0, TL_DOOR.x0, z1 - T, z1, 0, h, true);
  b.collider(TL_DOOR.x1, x1, z1 - T, z1, 0, h, true);
  const DM = (TL_DOOR.x0 + TL_DOOR.x1) / 2;

  f.draw((k) => {
    const wall = vcMat(0.75);
    k.box(wall, CREAM, x0 + T / 2, h / 2, (z0 + z1) / 2, T, h, z1 - z0);
    k.box(wall, CREAM, x1 - T / 2, h / 2, (z0 + z1) / 2, T, h, z1 - z0);
    k.box(wall, CREAM, (x0 + x1) / 2, h / 2, z0 + T / 2, x1 - x0, h, T);
    for (const [a, c, y] of [[x0, TL_DOOR.x0, 0], [TL_DOOR.x1, x1, 0], [TL_DOOR.x0, TL_DOOR.x1, DOOR_H]]) k.box(wall, CREAM, (a + c) / 2, (y + h) / 2, z1 - T / 2, c - a, h - y, T);
    // carved wood panels over the wainscot, on the walls that have no windows
    const panel = (len: number, x: number, z: number, ry: number): void =>
      k.at(x, 0, z, ry, () => {
        k.box(vcMat(0.6), WOOD, 0, 1.1, 0.03, len, 0.14, 0.08);
        k.box(vcMat(0.6), WOOD, 0, 6.5, 0.05, len, 0.3, 0.16);
        const n = Math.max(1, Math.round(len / 1.9));
        for (let i = 0; i < n; i++) {
          const u = -len / 2 + ((i + 0.5) * len) / n;
          for (const [y, t] of [[0.55, 0.8], [2.35, 2], [4.85, 2.5]]) {
            k.box(vcMat(0.6), WOOD, u, y, 0.03, len / n - 0.3, t, 0.05);
            k.box(vcMat(0.7), 0xf1dcb4, u, y, 0.05, len / n - 0.56, t - 0.26, 0.05);
          }
        }
      });
    const Q = Math.PI / 2;
    panel(z1 - z0 - 1, x1 - T, (z0 + z1) / 2, -Q);
    panel(z1 - z0 - 1, x0 + T, (z0 + z1) / 2, Q);
    panel(TL_DOOR.x0 - x0 - 0.8, (x0 + TL_DOOR.x0) / 2, z1 - T, Math.PI);
    panel(x1 - TL_DOOR.x1 - 0.8, (x1 + TL_DOOR.x1) / 2, z1 - T, Math.PI);
    for (const x of [TL_DOOR.x0, TL_DOOR.x1]) k.box(vcMat(0.5), 0x8a5a30, x, DOOR_H / 2, z1 - T / 2, 0.3, DOOR_H, T + 0.24);
    k.box(vcMat(0.5), 0x8a5a30, DM, DOOR_H, z1 - T / 2, TL_DOOR.x1 - TL_DOOR.x0 + 0.3, 0.34, T + 0.24);

    // ---- the windows behind the desk, between columns
    const n = 6;
    const [wx0, wx1] = [-109.6, -80.2];
    const w = (wx1 - wx0) / n;
    for (let i = 0; i < n; i++) {
      const cx = wx0 + (i + 0.5) * w;
      const g = new THREE.PlaneGeometry(w - 0.7, 3.9);
      const uv = g.getAttribute('uv');
      for (let q = 0; q < uv.count; q++) uv.setX(q, uv.getX(q) * 0.55 + i * 0.37);
      k.add(g, windowMat(), 0xffffff, cx, 3.35, z0 + T + 0.03);
      for (const u of [-0.25, 0, 0.25]) k.box(vcMat(0.5), 0x4a3424, cx + u * (w - 0.7), 3.35, z0 + T + 0.06, 0.07, 3.9, 0.06);
      k.box(vcMat(0.5), 0x4a3424, cx, 4.5, z0 + T + 0.06, w - 0.7, 0.08, 0.06);
    }
    for (let i = 0; i <= n; i++) {
      const cx = wx0 + i * w;
      k.cyl(vcMat(0.55), 0xf3dfb8, cx, 2.9, z0 + T + 0.32, 0.27, 0.31, 5.8, 16);
      k.box(vcMat(0.55), GILT, cx, 5.85, z0 + T + 0.32, 0.84, 0.2, 0.84);
      k.box(vcMat(0.6), 0xd8b684, cx, 0.5, z0 + T + 0.32, 0.86, 1, 0.8);
    }

    // ---- the ceiling: deep squares, a band of light in every one
    const [nx, nz] = [5, 3];
    const [sx, sz] = [(x1 - x0) / nx, (z1 - z0) / nz];
    k.box(vcMat(0.85), 0xe2a862, (x0 + x1) / 2, h + 0.1, (z0 + z1) / 2, x1 - x0, 0.2, z1 - z0);
    for (let i = 0; i <= nx; i++) k.box(vcMat(0.7), CREAM, x0 + i * sx, h - 0.55, (z0 + z1) / 2, 1.5, 1.1, z1 - z0);
    for (let j = 0; j <= nz; j++) k.box(vcMat(0.7), CREAM, (x0 + x1) / 2, h - 0.54, z0 + j * sz, x1 - x0, 1.08, 1.5);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const [cx, cz] = [x0 + (i + 0.5) * sx, z0 + (j + 0.5) * sz];
      const [hx, hz] = [sx / 2 - 0.75, sz / 2 - 0.75];
      for (const s of [-1, 1]) {
        k.box(glowMat(), 0xffc478, cx + s * (hx - 0.1), h - 0.5, cz, 0.1, 0.1, hz * 2);
        k.box(glowMat(), 0xffc478, cx, h - 0.5, cz + s * (hz - 0.1), hx * 2, 0.1, 0.1);
        k.box(vcMat(0.7), 0xf0d6a8, cx + s * (hx - 0.55), h - 0.16, cz, 0.7, 0.32, hz * 2);
        k.box(vcMat(0.7), 0xf0d6a8, cx, h - 0.16, cz + s * (hz - 0.55), hx * 2, 0.32, 0.7);
      }
    }
    for (const x of [-101.2, -94, -86.8]) chandelier(k, x, h - 0.1, -404.25, 1.25, LOOK, 0xffe2a6);

    // ---- the floor: pale marble round the desk, the carpet with its crest
    floorRect(k, marble(), x0, x1, z0, z1, 0.026, 4);
    floorRect(k, lobbyCarpet(), -110.4, -83.6, -409.4, -392.4, 0.034, 3);
    floorRect(k, marble(), TL_DOOR.x0, TL_DOOR.x1, z1 - 0.9, z1 + 0.6, 0.036, 4);
    const c = new THREE.PlaneGeometry(9.2, 6.9);
    c.rotateX(-Math.PI / 2);
    k.add(c, crest(), 0xffffff, -94, 0.04, -402.4);
  });

  // ---- the desk
  DESK.forEach(([x, z], i) => {
    if (i < 10) b.collider(x - 0.1, x + 0.85, z - 0.42, z + 0.42, 0, 1.2, true);
    else if (i < 25) b.collider(x - 0.3, x + 0.6, z - 0.6, z + 0.3, 0, 1.2, true);
    else b.collider(x - 0.42, x + 0.42, z - 0.85, z + 0.1, 0, 1.2, true);
  });
  fixtureSpot(b, { catalog: deskCatalog('Treasure Island'), label: 'Treasure Island Front Desk', hint: 'a map, mints, a Do Not Disturb sign', x: -105, z: -410.9, ex: -90, ez: -410.9, radius: 1.8 });
  looksUsable('desk', -98, -410.9);
  const sign = f.sheet.text(512, 84, 'REGISTRATION', '#5a2c14', '#f0d8a8', 'Georgia, "Times New Roman", serif');
  const vip = f.sheet.text(384, 128, 'WELCOME ABOARD', '#ffe2a6', '#7a1f18', 'Georgia, serif', 'TREASURE ISLAND  •  LAS VEGAS');
  f.draw((k, ppl, sheet) => {
    const curve = (off: number, y0: number, y1: number, m: THREE.Material, color: number, lift = 0): void => {
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      let run = 0;
      DESK.forEach(([x, z], i) => {
        const a = DESK[Math.max(0, i - 1)];
        const c = DESK[Math.min(DESK.length - 1, i + 1)];
        const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
        // out to the guests
        const [nx, nz] = [(c[1] - a[1]) / l, -(c[0] - a[0]) / l];
        if (i) run += Math.hypot(x - DESK[i - 1][0], z - DESK[i - 1][1]);
        pos.push(x + nx * off, y0, z + nz * off, x + nx * (off - lift), y1, z + nz * (off - lift));
        uv.push(run / 2.2, 0, run / 2.2, 1);
        if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      k.add(g, m, color);
    };
    curve(0.06, 0.12, 1.02, plaster(), 0xffffff);
    curve(0.16, 1.02, 1.1, glowMat(), 0xffc67c, 0.1);
    curve(0.14, 0, 0.12, vcMat(0.4, 0.3), 0x6a4428, 0.06);
    curve(0.2, 1.1, 1.17, vcMat(0.3, 0.1), 0xf0e2c4);
    curve(0.2, 1.17, 1.1701, vcMat(0.25, 0.1), 0xf6ecd6, 0.95);
    curve(-0.75, 0.0, 1.17, vcMat(0.6), 0x8a5a30);
    // screens, lamps and clerks behind it
    DESK.forEach(([x, z], i) => {
      if (i % 5 !== 3 || i > DESK.length - 3) return;
      const c = DESK[i + 1];
      const a = DESK[i - 1];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const [nx, nz] = [(c[1] - a[1]) / l, -(c[0] - a[0]) / l];
      const ry = Math.atan2(nx, nz);
      k.at(x - nx * 0.3, 0, z - nz * 0.3, ry, () => {
        k.box(vcMat(0.4), 0x1a1a1e, 0, 1.38, 0, 0.5, 0.34, 0.05);
        k.box(vcMat(0.4), 0x1a1a1e, 0, 1.2, 0, 0.1, 0.12, 0.1);
        k.box(glowMat(), 0x9ad0e8, 0, 1.38, -0.03, 0.44, 0.28, 0.01);
      });
      ppl.standing.push({ x: x - nx * 1.25, z: z - nz * 1.25, rot: ry, shirt: 0xf4efe2, vest: 0x5a1c16 });
    });
    // its name over the windows
    k.box(vcMat(0.5), 0x8a5a30, -95, 6.35, z0 + T + 0.12, 6.6, 1.2, 0.16);
    sheet.quad(k, sign, -95, 6.35, z0 + T + 0.21, 6.2, 1.017);
    k.box(vcMat(0.5), 0x8a5a30, DM, DOOR_H + 0.86, z1 - T - 0.07, 4.2, 1.3, 0.14);
    sheet.quad(k, vip, DM, DOOR_H + 0.86, z1 - T - 0.15, 3.6, 1.2, Math.PI);
    for (const x of [-108.6, -81]) pottedPalm(k, x, z0 + 1.5, 2.6, 0x7a4a28);
  });

  // ---- the line for the desk, in brass and red rope
  for (const [ax, az, cx, cz] of [[-104, -409.2, -92, -409.2], [-104, -407.6, -92, -407.6]]) {
    b.collider(ax, cx, az - 0.06, az + 0.06, 0, 0.9, true);
    f.draw((k) => ropeLine(k, ax, az, cx, cz, 0xd8a84a));
  }
  f.draw((_k, ppl) => {
    for (const [i, x] of [-102.6, -100.9, -99.6, -96.8, -94.2].entries()) ppl.standing.push({ x, z: -408.4 + (i % 2) * 0.1, rot: -Math.PI / 2 + (i % 2) * 0.4, shirt: [0x2a5ad8, 0xe8a02a, 0xf2f2f2, 0x2a9a5a, 0xd83a3a][i] });
  });

  // ---- a counter in the west wall, a sofa and chairs beside it
  f.food(x0 + T + 0.02, -396.6, Math.PI / 2, 6.4, 3.6, 0x6a2a18, { text: 'PIZZA BY THE SLICE', fg: '#ffe9c0', bg: '#8a1f18', family: 'Georgia, serif' }, 'ti-pizza', 'The Slice Window (Treasure Island)', 'a slice as big as Lou', 0xffc070, [0xd8903a, 0xe8c070], { shirt: 0xf4efe2, vest: 0x8a1f18 });
  f.sofa(-110.6, -404.4, Math.PI / 2, 4.4, 0x9a2a1e, 0x5a3a1e, [1.1]);
  f.lowTable(-108.7, -404.4, 0x8a5a30, 0x5a3a1e);
  f.chair(-106.8, -403.2, -Math.PI / 2, 0xb5702f, 0x5a3a1e);
  f.chair(-106.8, -405.6, -Math.PI / 2, 0xb5702f, 0x5a3a1e, true);
  for (const [x, z] of [[-90.6, -392.9], [-81.4, -392.9], [-110.8, -409.8]]) f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0.8, (k: Kit) => pottedPalm(k, x, z, 2.4, 0x7a4a28));

  b.crowd.tourists.push({ pts: [[-86, -388], [-86, -395], [-97, -396], [-104.8, -398]], prop: 'bag' }, { pts: [[-86, -394], [-87, -404], [-90, -405.8]], prop: 'none' });
  f.finish('ti-lobby', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: DM, width: TL_DOOR.x1 - TL_DOOR.x0 }]));
  b.zone('Treasure Island Lobby • The front desk', x0, x1, z0, z1);
  b.light(0xffcf8c, 24, 24, -94, 6.4, -404, 0.8);
  b.light(0xffcf8c, 14, 18, -83, 6, -396.5, 0.6);
}

let marbleMat: THREE.Material | null = null;
const marble = (): THREE.Material => (marbleMat ??= mapLit(canvasTex(512, 512, (ctx, w, h) => paintMarble(ctx, w, h, '#ecdcc0', '#c8ae84', 41, 12), true), 0.25));
let windowGlow: THREE.MeshBasicMaterial | null = null;
const windowMat = (): THREE.Material => {
  if (windowGlow) return windowGlow;
  windowGlow = glowMat().clone();
  windowGlow.map = garden();
  return windowGlow;
};
