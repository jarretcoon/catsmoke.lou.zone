import * as THREE from 'three';
import { cowboyHatShapes } from '../cosmeticKit';
import { mannequin } from '../districts/shopWindows';
import { CATEGORY10_DOOR as DOOR, CORNER, INNER, WALK } from '../districts/heroCategory10Facts.ts';
import type { WorldBuilder } from './builder';
import { GUEST_SHIRTS, glowMat, usableDoor, vcMat, type GateBox, type Kit } from './interiorKit';
import { Fitout, type BarLook } from './newFloorKit';
import { canvasTex, mapLit } from './themedKit';
import { cable, pile } from './walkinKit';

/*
 * Hurricane Hall, the ground floor of Luke Combs' Category 10, made for the true-size map: the stage in the south wall with the dance floor in front of it,
 * the long bar, tables, sofas under the windows, and the shop behind the to-go window. The floors above it stay closed, so no stair is drawn.
 * World metres. The street door is in the slanted corner wall, so that corner of the room is slanted too.
 */
export const HALL = { x0: 1.5, x1: 33, z0: -276.9, z1: -228.4, mid: -261.4, xn: 9.7, h: 5.3 } as const;

const OAK = 0x7a4a26;
const DARK = 0x2a1a12;
const NAVY = 0x14305c;
const GOLD = 0xc99a3c;
const BAR: BarLook = { top: 0x8a5a30, front: 0x1b3a6a, trim: 0x3a2416, stool: 0x6a2a1c, glow: 0xffb45a, bartender: [0x1b2f55, 0x3a2416] };

const len = Math.hypot(INNER[0] - CORNER[0], INNER[1] - CORNER[1]);
const U = [(INNER[0] - CORNER[0]) / len, (INNER[1] - CORNER[1]) / len] as const;
const IN = [-DOOR.out[0], -DOOR.out[1]] as const;
const TURN = Math.atan2(-U[1], U[0]);
const HATS = [[0xd9bd8c, 0x5b3d26], [0x2a201a, 0xc99a3c], [0xf2e9d2, 0x5b3d26]] as const;
/** A cowboy hat, its band's line at y (the shape he wears: cosmeticKit.ts). */
function hat(k: Kit, x: number, y: number, z: number, turn: number, [felt, band]: readonly [number, number]): void {
  const s = cowboyHatShapes();
  s.felt.computeVertexNormals();
  k.add(s.felt, vcMat(0.8), felt, x, y, z, turn);
  k.add(s.band, vcMat(0.6), band, x, y, z, turn);
}

/** The store's windows: mannequins in a shirt, jeans and the hat. */
function dressed(k: Kit, x: number, z: number, i: number): void {
  const turn = [0.25, -0.2, 0.1, -0.3][i % 4];
  k.add(mannequin.figure(), vcMat(0.6), 0xe9e4da, x, 0.34, z, turn);
  k.add(mannequin.top(), vcMat(0.85), [NAVY, 0x8a2a20, 0xf2ece0, 0x2f4a38][i % 4], x, 0.34, z, turn);
  k.add(mannequin.trousers(), vcMat(0.85), [0x2f4a74, 0x2a2a30, 0x3a567e, 0x4a3324][i % 4], x, 0.34, z, turn);
  hat(k, x, 0.34 + 1.735, z + 0.01, turn, HATS[i % HATS.length]);
}

/** A point by the slanted wall: metres along it from the middle of the door, and into the room. */
const slant = (s: number, inn: number): [number, number] => [DOOR.x + U[0] * s + IN[0] * inn, DOOR.z + U[1] * s + IN[1] * inn];

let _boards: THREE.MeshStandardMaterial | null = null;
const boards = (): THREE.MeshStandardMaterial =>
  (_boards ??= mapLit(
    canvasTex(512, 512, (ctx, w, h) => {
      for (let i = 0; i < 8; i++) {
        const y = (i * h) / 8;
        ctx.fillStyle = `hsl(${24 + (i % 3) * 3}, 42%, ${23 + ((i * 5) % 4) * 3}%)`;
        ctx.fillRect(0, y, w, h / 8);
        ctx.strokeStyle = 'rgba(20, 10, 4, 0.35)';
        for (let n = 0; n < 7; n++) {
          ctx.beginPath();
          ctx.moveTo(0, y + 6 + n * 8);
          ctx.bezierCurveTo(w * 0.3, y + 6 + n * 8 + ((i + n) % 3) * 3, w * 0.6, y + 2 + n * 8, w, y + 6 + n * 8);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(8, 4, 2, 0.85)';
        ctx.fillRect(0, y, w, 2.5);
        ctx.fillRect((i * 197) % w, y, 3, h / 8);
      }
      pile(ctx, w, h, 5, 3000);
    }, true),
    0.55,
  ));

/** The room's outline laid flat at height `y`, its picture repeated every `tile` metres. */
function outline(k: Kit, m: THREE.Material, y: number, tile: number, up: boolean, tint = 0xffffff): void {
  const { x0, x1, z0, z1, xn } = HALL;
  const a = slant(-DOOR.x, 0);
  const pts: Array<[number, number]> = [[x0, z1], [x1, z1], [x1, z0], [xn, z0], [xn, slant(4.4, 0)[1]], slant(2.2, -0.1), slant(-2.2, -0.1), [x0, a[1]]];
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))));
  g.rotateX(-Math.PI / 2);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  if (!up) {
    const ix = g.getIndex()!;
    for (let i = 0; i < ix.count; i += 3) {
      const t = ix.getX(i);
      ix.setX(i, ix.getX(i + 2));
      ix.setX(i + 2, t);
    }
    const n = g.getAttribute('normal') as THREE.BufferAttribute;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, -1, 0);
  }
  k.add(g, m, tint, 0, y, 0);
}

/** An acoustic guitar hung on a wall. */
function guitar(k: Kit, x: number, y: number, z: number, ry: number, body: number): void {
  k.at(x, y, z, ry, () => {
    k.cyl(vcMat(0.4), body, 0, -0.18, 0.05, 0.21, 0.21, 0.09, 16, 0, Math.PI / 2);
    k.cyl(vcMat(0.4), body, 0, 0.09, 0.05, 0.155, 0.155, 0.09, 16, 0, Math.PI / 2);
    k.cyl(vcMat(0.6), 0x140c08, 0, -0.06, 0.1, 0.06, 0.06, 0.01, 12, 0, Math.PI / 2);
    k.box(vcMat(0.5), 0x3a2212, 0, 0.5, 0.08, 0.055, 0.72, 0.03);
    k.box(vcMat(0.5), 0x1c100a, 0, 0.92, 0.07, 0.09, 0.17, 0.03);
  });
}

/** A wagon wheel with lamps, on three cables. */
function wheel(k: Kit, x: number, y: number, z: number, r: number): void {
  const rim = new THREE.TorusGeometry(r, 0.07, 6, 28);
  rim.rotateX(Math.PI / 2);
  k.add(rim, vcMat(0.7), OAK, x, y, z);
  for (let i = 0; i < 4; i++) k.box(vcMat(0.7), OAK, x, y, z, r * 2, 0.06, 0.07, (i * Math.PI) / 4);
  k.cyl(vcMat(0.5, 0.6), 0x2a2420, x, y, z, 0.16, 0.16, 0.18, 10);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    k.cyl(vcMat(0.4, 0.6), 0x2a2420, x + Math.cos(a) * r, y + 0.08, z + Math.sin(a) * r, 0.05, 0.05, 0.1, 6);
    k.add(new THREE.SphereGeometry(0.075, 8, 6), glowMat(), 0xffd69a, x + Math.cos(a) * r, y + 0.2, z + Math.sin(a) * r);
  }
  for (const a of [0, 2.1, 4.2]) cable(k, x + Math.cos(a) * r * 0.5, y, z + Math.sin(a) * r * 0.5, HALL.h, 0x1c1612);
}

export function buildCategory10(b: WorldBuilder): void {
  const { x0, x1, z0, z1, mid, xn, h } = HALL;
  const f = new Fitout(b, 'Category 10');
  const T = 0.3;
  const wall = (ax: number, bx: number, az: number, bz: number): void => f.solid(ax, bx, az, bz, h, (k) => {
    k.box(vcMat(0.85), 0x35506f, (ax + bx) / 2, h / 2 + 0.6, (az + bz) / 2, bx - ax, h - 1.2, bz - az);
    k.box(vcMat(0.6), DARK, (ax + bx) / 2, 0.6, (az + bz) / 2, bx - ax + 0.06, 1.2, bz - az + 0.06);
    k.box(vcMat(0.5), OAK, (ax + bx) / 2, 1.23, (az + bz) / 2, bx - ax + 0.12, 0.07, bz - az + 0.12);
  });
  const corner = slant(-DOOR.x, 0.6);
  wall(x0 - T, x0, corner[1] - 0.4, z1);
  wall(x0 - T, x1 + T, z1, z1 + T);
  wall(x1, x1 + T, z0, z1);
  wall(xn - T, x1 + T, z0 - T, z0);
  wall(xn - T, xn, z0, WALK[1] + 9.4);

  // ---- the slanted wall with the door in it: drawn along its line, solid as a stair of small boxes
  const half = DOOR.width / 2;
  const runs = [[-DOOR.x / U[0] + 1.2, -half - 0.05], [half + 0.05, 5.6]] as const;
  for (const [s0, s1] of runs) for (let s = s0 + 0.2; s < s1 + 0.1; s += 0.4) {
    const [x, z] = slant(Math.min(s, s1 - 0.2), 0.48);
    b.collider(x - 0.22, x + 0.22, z - 0.22, z + 0.22, 0, h, true);
  }
  f.draw((k) => {
    const at = (s0: number, s1: number, y0: number, y1: number, inn: number, t: number, c: number, m: THREE.Material = vcMat(0.8)): void => {
      const [x, z] = slant((s0 + s1) / 2, inn);
      k.box(m, c, x, (y0 + y1) / 2, z, s1 - s0, y1 - y0, t, TURN);
    };
    for (const [s0, s1] of runs) {
      at(s0 - 0.2, s1 + (s1 > 0 ? 0.15 : 0), 1.2, h, 0.6, 0.24, 0x35506f);
      at(s0 - 0.2, s1 + (s1 > 0 ? 0.15 : 0), 0, 1.2, 0.6, 0.3, DARK);
    }
    at(-half - 0.1, half + 0.1, DOOR.height, h, 0.6, 0.24, 0x35506f);
    // the frame: as deep as the wall, so the cut in the front does not show
    for (const s of [-1, 1]) at(s * (half + 0.12) - 0.2, s * (half + 0.12) + 0.2, 0, DOOR.height, 0.32, 0.86, OAK);
    at(-half - 0.3, half + 0.3, DOOR.height - 0.02, DOOR.height + 0.24, 0.32, 0.86, OAK);
    at(-half, half, DOOR.height - 0.06, DOOR.height - 0.03, 0.32, 0.3, 0xffe2b0, glowMat());
    at(-half, half, 0, 0.05, 0.72, 1.2, 0x241a14, vcMat(0.6)); // the sill, over the jagged edge where the pavement was cut
  });
  usableDoor(DOOR.x, DOOR.z, DOOR.out[0], DOOR.out[1], 0, 1.5, 2.6);

  // ---- floor, ceiling, beams
  const swirl = f.sheet.add(640, 320, (ctx, w, hh) => {
    const sky = ctx.createRadialGradient(w / 2, hh / 2, 10, w / 2, hh / 2, w * 0.6);
    sky.addColorStop(0, '#2f8fd0');
    sky.addColorStop(1, '#061a3c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hh);
    ctx.lineCap = 'round';
    for (let arm = 0; arm < 5; arm++) for (let i = 0; i < 46; i++) {
      const a = (arm * Math.PI * 2) / 5 + i * 0.13;
      const r = 34 + i * 6.4;
      ctx.strokeStyle = `rgba(${170 + i}, ${215}, 255, ${0.62 - i * 0.012})`;
      ctx.lineWidth = 5 + i * 0.32;
      ctx.beginPath();
      ctx.ellipse(w / 2, hh / 2, r, r * 0.55, 0, a, a + 0.16);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#04112a';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffd76a';
    ctx.font = "900 88px 'Arial Narrow', Impact, sans-serif";
    ctx.fillText('HURRICANE HALL', w / 2, hh / 2 - 14, w * 0.9);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px Arial, sans-serif';
    ctx.fillText('LIVE COUNTRY MUSIC TONIGHT', w / 2, hh / 2 + 58, w * 0.8);
  });
  const boot = f.sheet.text(300, 90, 'LINE DANCE HERE', '#ffb45a', '#1a0f0a', "'Arial Narrow', Impact, sans-serif", 'free lessons, all sizes, tails too', '#ffb45a');
  const beer = f.sheet.text(260, 90, 'COLD BEER', '#6fe6ff', '#071426', "'Arial Narrow', Impact, sans-serif", undefined, '#6fe6ff');
  const ten = f.sheet.text(180, 90, '10', '#ffd76a', '#0f2c5c', "Impact, 'Arial Black', sans-serif", undefined, '#ffd76a');
  const stage = { x0: 7, x1: 23, z0: -232.6, z1, h: 0.75 };
  const dance = { x0: 7.5, x1: 22.5, z0: -243.4, z1: -233.4 };
  f.draw((k, ppl, sheet) => {
    outline(k, boards(), 0.034, 3.2, true, 0xb89a86);
    outline(k, vcMat(0.9), h, 4, false, 0x1c1512);
    for (let z = z1 - 3; z > z0; z -= 4) k.box(vcMat(0.8), DARK, ((z > mid ? x0 : xn) + x1) / 2, h - 0.16, z, x1 - (z > mid ? x0 : xn), 0.32, 0.36);
    // the dance floor: lighter boards in a brass edge
    const g = new THREE.PlaneGeometry(dance.x1 - dance.x0, dance.z1 - dance.z0);
    g.rotateX(-Math.PI / 2);
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 5, uv.getX(i) * 6);
    k.add(g, boards(), 0xffd9a8, (dance.x0 + dance.x1) / 2, 0.042, (dance.z0 + dance.z1) / 2);
    for (const z of [dance.z0, dance.z1]) k.box(vcMat(0.35, 0.8), GOLD, (dance.x0 + dance.x1) / 2, 0.045, z, dance.x1 - dance.x0, 0.02, 0.07);
    for (const x of [dance.x0, dance.x1]) k.box(vcMat(0.35, 0.8), GOLD, x, 0.045, (dance.z0 + dance.z1) / 2, 0.07, 0.02, dance.z1 - dance.z0);
    // the windows on the Boulevard, from inside: tall panes with the street's glow in them
    for (let z = -258; z < z1 - 3; z += 4.4) {
      k.box(vcMat(0.4), DARK, x0 + 0.05, 2.95, z, 0.1, 3.3, 3.5);
      for (const u of [-0.84, 0.84]) {
        k.quad(glowMat(), 0x24406a, x0 + 0.11, 2.95, z + u, 1.55, 3.05, Math.PI / 2);
        k.quad(glowMat(), 0x6a5a5e, x0 + 0.115, 1.95, z + u, 1.55, 0.9, Math.PI / 2);
      }
    }
    // the stage: screen, trusses with cans, monitors, amps, the drum riser
    const mx = (stage.x0 + stage.x1) / 2;
    k.box(vcMat(0.5), 0x0b0c10, mx, 3.05, z1 - 0.14, 8.8, 3.7, 0.16);
    sheet.quad(k, swirl, mx, 3.05, z1 - 0.24, 8.4, 3.4, Math.PI);
    for (const z of [stage.z0 + 0.3, stage.z0 + 0.8]) k.box(vcMat(0.4, 0.7), 0x3a3d44, mx, h - 0.5, z, stage.x1 - stage.x0, 0.06, 0.06);
    const beams = [0xff5a4a, 0x4aa8ff, 0xffc24a, 0x7a6aff];
    for (let i = 0; i < 9; i++) {
      const x = stage.x0 + 1 + i * 1.75;
      k.cyl(vcMat(0.4, 0.5), 0x14151a, x, h - 0.75, stage.z0 + 0.55, 0.11, 0.15, 0.36, 10, 0, 0.5);
      k.add(new THREE.CircleGeometry(0.13, 10), glowMat(), beams[i % 4], x, h - 0.92, stage.z0 + 0.65, 0, Math.PI / 2 - 0.5);
    }
    for (const s of [-1, 1]) {
      for (const y of [1.35, 2.35]) {
        k.box(vcMat(0.7), 0x101114, mx + s * 6.8, y, z1 - 0.9, 1.1, 0.95, 0.9);
        k.cyl(vcMat(0.6), 0x26282e, mx + s * 6.8, y, z1 - 1.36, 0.36, 0.36, 0.03, 16, 0, Math.PI / 2);
      }
      k.box(vcMat(0.7), 0x14151a, mx + s * 2.6, stage.h + 0.16, stage.z0 + 0.45, 0.8, 0.32, 0.45, 0, 0.35);
    }
    k.box(vcMat(0.7), 0x1a1c22, mx, stage.h + 0.15, z1 - 1.35, 2.7, 0.3, 2.1);
    const dy = stage.h + 0.3;
    k.cyl(vcMat(0.35), 0x9a2a20, mx, dy + 0.33, z1 - 1.75, 0.33, 0.33, 0.42, 18, 0, Math.PI / 2);
    k.cyl(vcMat(0.3), 0xf2ece0, mx, dy + 0.33, z1 - 1.97, 0.3, 0.3, 0.02, 18, 0, Math.PI / 2);
    for (const [x, y, z, r, t] of [[-0.34, 0.75, -1.72, 0.15, 0.2], [0.34, 0.75, -1.72, 0.15, 0.2], [-0.72, 0.5, -1.35, 0.17, 0.16], [0.72, 0.42, -1.25, 0.21, 0.36]]) k.cyl(vcMat(0.35), 0x9a2a20, mx + x, dy + y, z1 + z, r, r, t, 14);
    for (const [x, y] of [[-1.05, 1.02], [1.02, 1.15]]) {
      k.cyl(vcMat(0.25, 0.9), 0xd8b050, mx + x, dy + y, z1 - 1.55, 0.25, 0.25, 0.012, 16, 0, 0.2);
      k.cyl(vcMat(0.3, 0.9), 0xa8a8b0, mx + x, dy + y / 2, z1 - 1.55, 0.015, 0.015, y, 5);
    }
    ppl.standing.push({ x: mx, y: dy - 0.12, z: z1 - 0.75, rot: Math.PI, shirt: 0x1a1a1a, vest: 0x3a2416 });
    // the singer and two players, hats on, each behind a microphone
    for (const [i, [u, d]] of ([[0, 1.0], [-3.3, 1.5], [3.3, 1.5]] as const).entries()) {
      const [x, z] = [mx + u, stage.z0 + d];
      ppl.standing.push({ x, y: stage.h, z, rot: Math.PI, shirt: [0x2a4a7a, 0x8a2a20, 0x3a3a3a][i], vest: i ? undefined : 0x4a2f1a });
      k.cyl(vcMat(0.3, 0.8), 0x1a1a1e, x + 0.14, stage.h + 0.72, z - 0.44, 0.014, 0.014, 1.44, 5);
      k.cyl(vcMat(0.3, 0.8), 0x1a1a1e, x + 0.14, stage.h + 0.02, z - 0.44, 0.17, 0.17, 0.03, 12);
      k.add(new THREE.SphereGeometry(0.045, 8, 6), vcMat(0.4, 0.7), 0x4a4a50, x + 0.14, stage.h + 1.47, z - 0.42);
      k.at(x, stage.h + 1.12, z - 0.2, Math.PI, () => {
        k.box(vcMat(0.4), [0xb8783a, 0x7a2a1a, 0x1c2c4c][i], 0.05, -0.02, 0.05, 0.42, 0.32, 0.08, 0, 0, 0.25);
        k.box(vcMat(0.5), 0x3a2212, 0.46, 0.13, 0.05, 0.6, 0.05, 0.03, 0, 0, 0.25);
      });
    }
    sheet.quad(k, boot, x1 - 0.06, 3.2, -238, 3.4, 1.02, -Math.PI / 2);
    sheet.quad(k, beer, x1 - 0.06, 3.3, -250.5, 2.6, 0.9, -Math.PI / 2);
    sheet.quad(k, ten, 15.3, 3.4, z0 + 0.06, 3.6, 1.8, 0);
    // guitars and hats on the east wall
    for (let i = 0; i < 4; i++) guitar(k, x1 - 0.03, 2.9, -243.4 - i * 1.25, -Math.PI / 2, [0xb8783a, 0x7a2a1a, 0xd8a860, 0x2a1a12][i]);
    for (const [x, z] of [[15, -238.4], [7.5, -250], [25.5, -250.6], [15, -267]]) wheel(k, x, h - 1.05, z, 1.25);
  });
  b.collider(stage.x0, stage.x1, stage.z0, stage.z1, 0, stage.h);
  f.draw((k) => {
    k.box(vcMat(0.7), 0x15161b, (stage.x0 + stage.x1) / 2, stage.h / 2 - 0.02, (stage.z0 + stage.z1) / 2, stage.x1 - stage.x0, stage.h - 0.04, stage.z1 - stage.z0);
    k.box(vcMat(0.55), 0x5a3820, (stage.x0 + stage.x1) / 2, stage.h - 0.02, (stage.z0 + stage.z1) / 2, stage.x1 - stage.x0 + 0.1, 0.05, stage.z1 - stage.z0 + 0.1);
    k.box(glowMat(), 0x3f9ad8, (stage.x0 + stage.x1) / 2, stage.h - 0.12, stage.z0 - 0.02, stage.x1 - stage.x0, 0.04, 0.02);
  });

  // ---- the bar, the tables, the sofas under the windows
  f.bar(24.4, -252, 11, 4.2, BAR, 'category10', 'Category 10 Bar', 'frozen hurricanes, whiskey, a good hat', 1010);
  for (const [i, [x, z]] of ([[8.6, -247.6], [13.4, -247.6], [8.6, -252.6], [13.4, -252.6], [8.6, -257.4], [13.4, -257.4]] as Array<[number, number]>).entries()) {
    f.lowTable(x, z, OAK, 0x2a2420);
    f.chair(x - 1.25, z, Math.PI / 2, [0x6a2a1c, 0x23406e][i % 2], 0x2a1a12, i % 3 === 1);
    f.chair(x + 1.25, z, -Math.PI / 2, [0x6a2a1c, 0x23406e][i % 2], 0x2a1a12, i % 3 === 2);
  }
  for (const [i, z] of [-232.4, -238.6, -244.8].entries()) {
    f.sofa(x0 + 0.62, z, Math.PI / 2, 3.2, [0x6a2a1c, 0x23406e, 0x6a2a1c][i], 0x2a1a12, i === 1 ? [0.8] : []);
    f.lowTable(x0 + 2, z, OAK, 0x2a2420);
  }
  for (const x of [12.9, 17.7]) f.sofa(x, z0 + 0.6, 0, 3, NAVY, 0x2a1a12, x > 15 ? [-0.8] : []);
  for (const [x, z] of [[27.6, -236], [30.6, -240.4], [27.6, -244.6]] as Array<[number, number]>) {
    // barrels to stand at
    f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 1.08, (k, ppl) => {
      k.cyl(vcMat(0.7), OAK, x, 0.5, z, 0.36, 0.33, 1, 14);
      for (const y of [0.2, 0.8]) k.cyl(vcMat(0.4, 0.7), 0x3a3a40, x, y, z, 0.375, 0.375, 0.05, 14);
      k.cyl(vcMat(0.5), 0x8a5a30, x, 1.04, z, 0.46, 0.46, 0.06, 18);
      k.cyl(glowMat(), 0xf2b23a, x + 0.15, 1.16, z, 0.04, 0.035, 0.16, 8);
      ppl.standing.push({ x: x + 0.85, z, rot: -Math.PI / 2, shirt: GUEST_SHIRTS[Math.abs(Math.round(x * 3 + z)) % GUEST_SHIRTS.length] });
    });
  }

  // ---- the shop on the Promenade's side, to the east of the to-go window
  f.shop(26.6, z0 + 0.1, 0, 8, 3.4, 0x3a2416, { text: 'CATEGORY 10 STORE', fg: '#ffd76a', bg: '#0f2c5c', family: "Impact, 'Arial Black', sans-serif" }, 'category10-store', 'Category 10 Store', 'the hat, a tee, a lucky pick', 0xffe0b0, undefined, dressed);
  f.draw((k) => {
    // two racks of shirts and a pyramid of hats on the floor in front of it
    for (const x of [22.4, 30.8]) for (let i = 0; i < 12; i++) k.box(vcMat(0.9), [NAVY, 0xf2ece0, 0x8a2a20, 0x2a2a2e][i % 4], x + (i - 5.5) * 0.13, 1.1, -272.4, 0.07, 0.72, 0.46);
    for (const x of [22.4, 30.8]) {
      k.box(vcMat(0.4, 0.7), 0x2a2420, x, 1.52, -272.4, 1.8, 0.04, 0.04);
      for (const s of [-1, 1]) k.box(vcMat(0.4, 0.7), 0x2a2420, x + s * 0.88, 0.76, -272.4, 0.04, 1.52, 0.5);
    }
    // each on a low stand, turned a little: the real thing, as he wears it
    for (const [i, [x, z]] of ([[26, -272.7], [26.6, -272.75], [27.2, -272.7], [26.3, -272.2], [26.9, -272.2]] as const).entries()) {
      k.cyl(vcMat(0.5), 0x3a2416, x, 0.96, z, 0.06, 0.075, 0.12, 12);
      hat(k, x, 1.015, z, [0.5, -0.3, 0.2, -0.6, 0.35][i], HATS[i % HATS.length]);
    }
    k.box(vcMat(0.6), OAK, 26.6, 0.45, -272.45, 1.6, 0.9, 1);
  });
  for (const x of [22.4, 30.8]) b.collider(x - 0.95, x + 0.95, -272.7, -272.1, 0, 1.55, true);
  b.collider(25.8, 27.4, -272.95, -271.95, 0, 0.9, true);

  // ---- people who dance: three short lines on the dance floor
  for (const [i, z] of [-241.6, -239, -236.4].entries()) for (const x of [10, 15, 19.6]) {
    if ((i + Math.round(x)) % 3 === 0) continue;
    b.crowd.tourists.push({ pts: [[x - 1, z], [x + 1, z]], prop: 'none' });
  }
  b.crowd.tourists.push({ pts: [slant(0, 3), [16, -260.2], [18.5, -268.5], [16, -260.2]], prop: 'yard-drink' });
  b.pickup(30.6, 1.14, -240.55, 3, 'Barrel Top Pack', true);
  b.pickup(x0 + 2, 0.56, -232.4, 3, 'Sofa Table Pack', true);
  b.light(0xffc48a, 28, 26, 15, 4.9, -239, 0.9);
  b.light(0xffc48a, 30, 24, 23, 4.9, -249, 0.9);
  b.light(0xffd2a0, 26, 24, 20, 4.9, -268, 0.9);
  b.light(0xffc48a, 18, 20, 8, 4.9, -256, 0.9);
  b.zone('Category 10 • Hurricane Hall', x0, x1, mid, z1);
  b.zone('Category 10 • Hurricane Hall', xn, x1, z0, mid);

  const gate: GateBox = { minX: x0, maxX: x1, minZ: z0, maxZ: z1, height: h, doors: [{ x: DOOR.x, z: DOOR.z, nx: DOOR.out[0], nz: DOOR.out[1], half }] };
  f.finish('category10', gate);
}
