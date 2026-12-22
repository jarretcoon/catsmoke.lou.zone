import * as THREE from 'three';
import { looksUsable } from './usable';
import type { WorldBuilder } from './builder';
import { Kit, glowMat, vcMat } from './interiorKit';
import { canvasTex } from './southKit';
import './walkinCatalogsResidual';

/*
 * The LINQ Promenade In-N-Out, dressed from the photos (Commons: "In-N-Out 2026-05-13", the High Roller
 * night shot from the fountain): a two-storey cream limestone front with pilasters, a string course and a
 * heavy cornice; a tall arched window and a tall square one on the upper floor; the green-neon
 * "IN-N-OUT HAMBURGERS / NO DELAY" marquee in a chrome-and-bulb frame over the doors with the yellow
 * arrow on top, a blade copy of the sign, the green neon palm in its red bulb frame, the red-and-white
 * "Company Store" kiosk in front of the wall, and the dining bay's red-and-white striped awnings under
 * a white frieze of palm trees. The restaurant itself (counter, tables, queue) is food.ts's.
 *
 * Everything here is world-space on the promenade's south frontage (z = -97); the stone, awnings and
 * trims go through the promenade's Kit (one mesh per material), the four signs are small canvas quads.
 */

const S = -97;
export const INO_X0 = 93;
export const INO_X1 = 107;
export const INO_H = 11.4;
const STONE = 0xe9dfc6;
const STONE_LIGHT = 0xf4eddc;
const STONE_SHADE = 0xd3c8ac;
const RED = 0xc8141f;
const GREEN = '#37ff8e';

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r = 6): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function neonText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, maxW: number, color: string): void {
  ctx.font = `bold ${size}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
  let s = size;
  while (ctx.measureText(text).width > maxW && s > 20) {
    s -= 4;
    ctx.font = `bold ${s}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = color;
  ctx.shadowBlur = 26;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#d9ffe9';
  ctx.strokeText(text, x, y);
}

function marqueeTexture(): THREE.CanvasTexture {
  return canvasTex(1024, 400, (ctx, w, h) => {
    ctx.fillStyle = '#d9dde3';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7c0b14'; // the red frame
    ctx.fillRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#fff3c4'; // bulbs
    for (let x = 34; x < w - 20; x += 38) {
      dot(ctx, x, 32);
      dot(ctx, x, h - 32);
    }
    for (let y = 70; y < h - 40; y += 38) {
      dot(ctx, 32, y);
      dot(ctx, w - 32, y);
    }
    ctx.fillStyle = '#1a0507'; // the dark field
    ctx.fillRect(58, 58, w - 116, h - 116);
    neonText(ctx, 'IN-N-OUT', w / 2, 168, 118, w - 180, GREEN);
    neonText(ctx, 'HAMBURGERS', w / 2, 288, 118, w - 180, GREEN);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NO DELAY', w / 2, 346);
  });
}

function palmSignTexture(): THREE.CanvasTexture {
  return canvasTex(256, 400, (ctx, w, h) => {
    ctx.fillStyle = '#c51a24';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff3c4';
    for (let y = 18; y < h; y += 30) {
      dot(ctx, 10, y, 4);
      dot(ctx, w - 10, y, 4);
    }
    for (let x = 18; x < w; x += 30) {
      dot(ctx, x, 10, 4);
      dot(ctx, x, h - 10, 4);
    }
    ctx.fillStyle = '#071a10';
    ctx.fillRect(24, 24, w - 48, h - 48);
    ctx.lineCap = 'round';
    ctx.shadowColor = GREEN;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 12;
    ctx.beginPath(); // the trunk, a lazy curve
    ctx.moveTo(150, h - 56);
    ctx.quadraticCurveTo(110, 250, 130, 150);
    ctx.stroke();
    ctx.lineWidth = 9;
    const crown: Array<[number, number]> = [
      [58, 118],
      [74, 70],
      [128, 56],
      [190, 78],
      [206, 130],
    ];
    for (const [cx, cy] of crown) {
      ctx.beginPath();
      ctx.moveTo(130, 148);
      ctx.quadraticCurveTo((130 + cx) / 2, Math.min(130, cy) - 20, cx, cy + 20);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#d9ffe9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(150, h - 56);
    ctx.quadraticCurveTo(110, 250, 130, 150);
    ctx.stroke();
  });
}

function friezeTexture(): THREE.CanvasTexture {
  return canvasTex(1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#f7f2e6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c8141f';
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = '#2a1a12';
    ctx.fillRect(0, h - 22, w, 8);
    for (let i = 0; i < 8; i++) {
      const cx = 64 + i * 128;
      const red = i % 2 === 1;
      ctx.strokeStyle = '#2a1a12';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath(); // trunk
      ctx.moveTo(cx - 6, h - 30);
      ctx.quadraticCurveTo(cx + 8, 84, cx, 56);
      ctx.stroke();
      ctx.strokeStyle = red ? '#c8141f' : '#2a1a12';
      ctx.lineWidth = 9;
      for (const [dx, dy] of [
        [-58, 26],
        [-40, -4],
        [0, -14],
        [40, -4],
        [58, 26],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(cx, 58);
        ctx.quadraticCurveTo(cx + dx * 0.6, 58 - 28 + Math.abs(dx) * 0.2, cx + dx, 58 + dy);
        ctx.stroke();
      }
    }
  });
}

function storeSignTexture(): THREE.CanvasTexture {
  return canvasTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#d9dde3';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#6b0a12';
    ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#fff3c4';
    for (let x = 22; x < w - 10; x += 26) {
      dot(ctx, x, 20, 4);
      dot(ctx, x, h - 20, 4);
    }
    ctx.fillStyle = '#12080a';
    ctx.fillRect(34, 34, w - 68, h - 68);
    ctx.font = 'italic bold 66px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff2a2a';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ff3a3a';
    ctx.fillText('Company Store', w / 2, 104);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd6d6';
    ctx.fillText('Company Store', w / 2, 104);
  });
}

function glowPlane(tex: THREE.Texture, w: number, h: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
}

/** The yellow marquee arrow (a flat extruded shape pointing +x). */
function arrowMesh(b: WorldBuilder, len: number, thick: number): THREE.Mesh {
  const hh = thick / 2;
  const sh = new THREE.Shape();
  sh.moveTo(0, -hh * 0.42);
  sh.lineTo(len * 0.64, -hh * 0.42);
  sh.lineTo(len * 0.64, -hh);
  sh.lineTo(len, 0);
  sh.lineTo(len * 0.64, hh);
  sh.lineTo(len * 0.64, hh * 0.42);
  sh.lineTo(0, hh * 0.42);
  sh.closePath();
  const m = new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffb000, emissiveIntensity: 0.3, roughness: 0.4 });
  b.nightGlow(m, 0.3, 1.5);
  return new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: false }), m);
}

/**
 * The real arrow: a long bar from a sharp elbow to the head, and a short leg that runs down behind the name and comes out under it. Orange-yellow metal with
 * three rows of bulbs. Lies in the z = 0 plane, `len` metres from elbow to tip, head toward +x; (0, 0) is where the leg meets the top of the name, which is `name` tall.
 */
function bentArrow(b: WorldBuilder, len: number, name: number): THREE.Group {
  const s = len / 0.91;
  const at = (x: number, y: number): THREE.Vector2 => new THREE.Vector2((x - 0.26) * s, (0.28 - y) * s);
  const bar = [at(0.022, 0.0), at(0.9, 0.163), at(0.905, 0.095), at(0.972, 0.203), at(0.868, 0.292), at(0.886, 0.223), at(0.262, 0.14), at(0.333, 0.28), at(0.19, 0.28)];
  const low = [at(0.352, 0.28), at(0.455, 0.28), at(0.5, 0.36), at(0.41, 0.36)].map((p) => p.add(new THREE.Vector2(0, -name)));
  const g = new THREE.Group();
  const face = new THREE.MeshStandardMaterial({ color: 0xf09a1a, emissive: 0xe07800, emissiveIntensity: 0.05, roughness: 0.5 });
  b.nightGlow(face, 0.05, 0.4);
  for (const pts of [bar, low]) g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.16, bevelEnabled: false }), face));
  // bulbs in rows along the bar, the leg and the head
  const spots: THREE.Vector2[] = [];
  const row = (p: THREE.Vector2, q: THREE.Vector2): void => {
    const n = Math.max(1, Math.round(p.distanceTo(q) / 0.13));
    for (let i = 0; i <= n; i++) spots.push(p.clone().lerp(q, i / n));
  };
  const between = (p: THREE.Vector2, q: THREE.Vector2, k: number): THREE.Vector2 => p.clone().lerp(q, k);
  for (const k of [0.2, 0.5, 0.8]) {
    row(between(at(0.055, 0.02), at(0.262, 0.14), k), between(bar[1], bar[5], k));
    row(between(at(0.05, 0.045), at(0.262, 0.14), k), between(bar[8], bar[7], k));
    row(between(low[0], low[1], k), between(low[3], low[2], k));
  }
  for (const k of [0.25, 0.5, 0.75]) row(between(bar[2], bar[4], k), between(between(bar[2], bar[4], k), bar[3], 0.72));
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd98a }), spots.length);
  const m = new THREE.Matrix4();
  spots.forEach((p, i) => bulbs.setMatrixAt(i, m.makeTranslation(p.x, p.y, 0.17)));
  bulbs.computeBoundingSphere();
  g.add(bulbs);
  return g;
}

/** `real`: with the bent arrow of the real sign (the real-size map); the old map keeps its straight one. */
export function inNOutFront(b: WorldBuilder, k: Kit, real = false): void {
  const stone = vcMat(0.88);
  const metal = vcMat(0.4, 0.5);
  const glass = vcMat(0.12, 0.35);
  const cloth = vcMat(0.9);
  const glow = glowMat();
  const H = INO_H;
  const cx = (INO_X0 + INO_X1) / 2;

  // ---- the stone upper storeys (the wall mass: z -97 .. -87.5)
  k.box(stone, STONE, cx, 5.75 + (H - 5.75) / 2, S + 4.75, INO_X1 - INO_X0, H - 5.75, 9.5);
  // pilasters from the pavement up, one each side of the doors and at the corners
  for (const px of [93.4, 97.6, 102.4, 106.6]) {
    k.box(stone, STONE_LIGHT, px, (H - 0.9) / 2 + 0.05, S - 0.12, 0.8, H - 0.9, 0.34);
    k.box(stone, STONE_SHADE, px, 0.35, S - 0.2, 1.0, 0.7, 0.5); // plinth
    k.box(stone, STONE_LIGHT, px, 5.95, S - 0.24, 1.0, 0.3, 0.46); // capital
  }
  // string course over the shopfront, heavy cornice and parapet
  k.box(stone, STONE_LIGHT, cx, 5.6, S - 0.2, INO_X1 - INO_X0 + 0.5, 0.42, 0.6);
  k.box(stone, STONE_SHADE, cx, 5.28, S - 0.1, INO_X1 - INO_X0 + 0.3, 0.26, 0.38);
  k.box(stone, STONE_LIGHT, cx, H - 0.45, S - 0.38, INO_X1 - INO_X0 + 0.7, 0.5, 1.0);
  k.box(stone, STONE_SHADE, cx, H - 0.88, S - 0.2, INO_X1 - INO_X0 + 0.4, 0.34, 0.6);
  k.box(stone, STONE, cx, H + 0.2, S + 0.1, INO_X1 - INO_X0 + 0.2, 0.5, 0.6);

  // ---- upper windows: a tall arched one over the Company Store, a tall square one over the dining bay
  const frame = 0xf1ead6;
  const dark = 0x1c2638;
  const mull = 0xf1ead6;
  const arch = (ax: number): void => {
    const w = 2.5;
    const r = w / 2;
    k.box(stone, frame, ax, 8.35, S - 0.05, w + 0.55, 2.7, 0.14); // the frame
    k.add(new THREE.CircleGeometry(r + 0.28, 24, 0, Math.PI), stone, frame, ax, 9.7, S - 0.05, Math.PI);
    k.box(glass, dark, ax, 8.35, S - 0.13, w, 2.7, 0.05);
    k.add(new THREE.CircleGeometry(r, 24, 0, Math.PI), glass, dark, ax, 9.7, S - 0.13, Math.PI);
    for (const dx of [-0.62, 0, 0.62]) k.box(metal, mull, ax + dx, 8.9, S - 0.17, 0.06, 4.0, 0.05);
    for (const y of [7.4, 8.3, 9.2, 10.0]) k.box(metal, mull, ax, y, S - 0.17, w, 0.06, 0.05);
  };
  arch(95.6);
  const sq = (sx: number): void => {
    k.box(stone, frame, sx, 8.7, S - 0.05, 2.3, 4.0, 0.14);
    k.box(glass, dark, sx, 8.7, S - 0.13, 1.8, 3.5, 0.05);
    for (const dx of [-0.45, 0.45]) k.box(metal, mull, sx + dx, 8.7, S - 0.17, 0.06, 3.5, 0.05);
    for (const y of [7.5, 8.3, 9.1, 9.9]) k.box(metal, mull, sx, y, S - 0.17, 1.8, 0.06, 0.05);
  };
  sq(104.5);

  // ---- the dining bay: striped awnings over the windows, the palm frieze above
  const awnX0 = 102.4;
  const awnX1 = 106.6;
  const stripes = 9;
  const sw = (awnX1 - awnX0) / stripes;
  for (let i = 0; i < stripes; i++) {
    const ax = awnX0 + sw * (i + 0.5);
    const col = i % 2 ? 0xf6f1e6 : RED;
    k.box(cloth, col, ax, 3.5, S - 0.85, sw, 0.05, 1.8, 0, -0.5); // slopes down to the street
    k.box(cloth, col, ax, 2.85, S - 1.6, sw, 0.36, 0.04); // the valance
  }
  k.box(metal, 0x2a1d17, cx + 4.5, 3.9, S - 0.18, awnX1 - awnX0 + 0.1, 0.07, 0.1);
  const frieze = new THREE.Mesh(new THREE.PlaneGeometry(awnX1 - awnX0, 1.1), new THREE.MeshStandardMaterial({ map: friezeTexture(), roughness: 0.7 }));
  b.add(frieze, (awnX0 + awnX1) / 2, 4.85, S - 0.3, Math.PI);

  // ---- mullions and the green LED strips on the shopfront glass (the glass is food.ts's, at z -96.5)
  for (const [x0, x1] of [
    [93.2, 97.8],
    [102.2, 106.8],
  ] as const) {
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 4) k.box(metal, 0xf4f2ee, x, 2.2, -96.42, 0.08, 3.4, 0.08);
    k.box(metal, 0xf4f2ee, (x0 + x1) / 2, 3.2, -96.42, x1 - x0, 0.08, 0.08);
    k.box(glow, 0x6bff9e, (x0 + x1) / 2, 4.12, -96.3, x1 - x0, 0.07, 0.06);
  }

  // ---- the marquee over the doors, the arrow on top, the blade sign
  const marqueeTex = marqueeTexture();
  const mw = 5.2;
  const mh = 2.0;
  const mq = glowPlane(marqueeTex, mw, mh);
  b.add(mq, 100, 4.95, S - 0.62, Math.PI);
  k.box(metal, 0xd9dde3, 100, 4.95, S - 0.36, mw + 0.1, mh + 0.1, 0.5);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) k.box(metal, 0xf4f4f6, 100 + sx * (mw / 2 + 0.18), 4.45 + i * 0.5, S - 0.5, 0.32, 0.1, 0.5); // the chrome fins at the ends
  if (real) {
    const arrow = bentArrow(b, 5.6, mh + 0.12);
    arrow.rotation.y = Math.PI; // the head toward the Strip
    arrow.position.set(101.2, 4.95 + mh / 2 + 0.06, S - 0.36);
    b.add(arrow);
  } else {
    const arrow = arrowMesh(b, 4.2, 1.5);
    arrow.rotation.set(0, Math.PI, 0.1); // pointing west, toward the Strip, slightly raised
    arrow.position.set(101.6, 6.75, S - 0.5);
    b.add(arrow);
    const arrow2 = arrowMesh(b, 1.3, 0.8); // the little one under it, pointing down at the doors
    arrow2.rotation.set(0, Math.PI, -Math.PI / 2 + 0.2);
    arrow2.position.set(103.7, 3.9, S - 0.55);
    b.add(arrow2);
  }
  for (const sx of [-1, 1]) {
    const blade = glowPlane(marqueeTex, 2.5, 0.96);
    blade.rotation.y = sx * Math.PI / 2;
    b.add(blade, 102.9 + sx * 0.03, 4.55, S - 1.55);
  }
  k.box(metal, 0x2a2a2e, 102.9, 4.55, S - 0.9, 0.06, 0.06, 1.3);

  // ---- the neon palm in its red bulb frame, west of the marquee
  const palm = glowPlane(palmSignTexture(), 1.5, 2.35);
  b.add(palm, 95.8, 4.9, S - 0.4, Math.PI);
  k.box(metal, 0x2a1d17, 95.8, 4.9, S - 0.32, 1.58, 2.43, 0.1);

  // ---- the Company Store kiosk, in front of the wall: cream box, red-and-white awning, red neon script
  const kx = 94.9;
  const kz = S - 0.85;
  k.box(stone, 0xf0e6cf, kx, 1.45, kz, 2.2, 2.9, 1.1);
  k.box(glass, 0x1b1d22, kx, 1.75, kz - 0.56, 1.5, 1.1, 0.04);
  k.box(metal, 0x3a2a20, kx, 2.35, kz - 0.57, 1.7, 0.08, 0.08);
  for (let i = 0; i < 8; i++) {
    const ax = kx - 1.2 + 0.3 + i * 0.3;
    const col = i % 2 ? 0xf6f1e6 : RED;
    k.box(cloth, col, ax, 3.08, kz - 0.35, 0.3, 0.05, 1.2, 0, -0.45);
    k.box(cloth, col, ax, 2.78, kz - 0.82, 0.3, 0.3, 0.04);
  }
  const store = glowPlane(storeSignTexture(), 1.9, 0.6);
  b.add(store, kx, 3.55, kz - 0.5, Math.PI);
  b.collider(kx - 1.15, kx + 1.15, kz - 0.6, kz + 0.6, 0, 3.3, true);
  looksUsable('kiosk', kx, kz - 1.6); // the Company Store kiosk, window on its promenade (-z) face
  // its window answers F with the Company Store merch (the Dean Martin store's shelf): shirts, hats, mugs, keychains
  b.shopSpots.push({ kind: 'store', catalog: 'in-n-out-linq', position: new THREE.Vector3(kx, 0, kz - 1.6), radius: 2.2, label: 'In-N-Out Company Store (LINQ Promenade)', hint: 'shirts, hats, mugs, keychains' });
}
