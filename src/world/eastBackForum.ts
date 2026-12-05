import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { lightPool, loadingDock, lotLight } from './backOfHouse';
import { paintMedallion } from './caesarsFront';
import { flushKit } from './frontKit';
import { glowMat, Kit, usableDoor, vcMat } from './interiorKit';
import { mat, palmTree } from './props';
import { letterFace, letters, placed } from './signKit';
import './walkinCatalogsResidual';

/*
 * Caesars Forum (north-b, slice 6): the convention hall that really stands between the LINQ garage and Koval Ln
 * (map-audit row 6: "Caesars Forum, 567 m east"), on what was a bare paver plain beside the Sphere skybridge.
 *
 * An exterior shell: a 19 m box clad in alternating metal panels with a dark glass ribbon, a gold-trimmed
 * lobby wall on its west face (the side the Strip and the garage see) under a deep canopy, a smaller south
 * entrance toward Linq Ln, five loading docks on the east face and a roof of air handlers. Palms, pylon and
 * lamp posts dress the entry plaza. The Forum Shops and the Conservatory interiors belong to the walk-in work.
 */

const X0 = 114;
const X1 = 172;
const Z0 = -222;
const Z1 = -178;
const H = 19;
const ZC = (Z0 + Z1) / 2;

const GOLD = 0xd9a93e;
const PANEL = () => vcMat(0.5, 0.3);
const GLASS = () => vcMat(0.08, 0.7);
const METAL = () => vcMat(0.4, 0.6);
const DARK = () => vcMat(0.8);

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** The lit lobby seen through the glass: a gradient ceiling, rows of lamps, white columns with gold capitals, a polished floor. */
function paintLobby(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1a2230');
  sky.addColorStop(0.16, '#3a3128');
  sky.addColorStop(0.62, '#e9d9b0');
  sky.addColorStop(0.82, '#f6e8c4');
  sky.addColorStop(1, '#8a7650');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // coffered ceiling with rows of lamps
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = 'rgba(255, 240, 200, 0.95)';
      ctx.beginPath();
      ctx.arc(w * (0.05 + (i * 0.9) / 11), h * (0.05 + r * 0.045), h * 0.012, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // columns
  const cols = 7;
  for (let i = 0; i < cols; i++) {
    const cx = w * (0.07 + (i * 0.86) / (cols - 1));
    const cw = w * 0.032;
    const g = ctx.createLinearGradient(cx - cw, 0, cx + cw, 0);
    g.addColorStop(0, '#d8d2c2');
    g.addColorStop(0.5, '#fffaf0');
    g.addColorStop(1, '#b8b2a2');
    ctx.fillStyle = g;
    ctx.fillRect(cx - cw, h * 0.17, cw * 2, h * 0.58);
    ctx.fillStyle = '#d9a93e';
    ctx.fillRect(cx - cw * 1.4, h * 0.15, cw * 2.8, h * 0.035);
    ctx.fillRect(cx - cw * 1.3, h * 0.73, cw * 2.6, h * 0.03);
  }
  // registration desk and a floor reflection
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(w * 0.36, h * 0.66, w * 0.28, h * 0.09);
  ctx.fillStyle = '#d9a93e';
  ctx.fillRect(w * 0.36, h * 0.66, w * 0.28, h * 0.012);
  const floor = ctx.createLinearGradient(0, h * 0.75, 0, h);
  floor.addColorStop(0, 'rgba(255, 244, 214, 0.55)');
  floor.addColorStop(1, 'rgba(60, 46, 24, 0.9)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, h * 0.75, w, h * 0.25);
  // a few people (silhouettes) for scale
  ctx.fillStyle = 'rgba(40, 32, 26, 0.85)';
  for (const [px, ph] of [[0.2, 0.12], [0.27, 0.11], [0.52, 0.13], [0.72, 0.12], [0.8, 0.105]] as const) {
    ctx.fillRect(w * px, h * (0.86 - ph), w * 0.012, h * ph);
    ctx.beginPath();
    ctx.arc(w * (px + 0.006), h * (0.86 - ph - 0.012), h * 0.012, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A hanging banner: navy, a gold medallion, the word FORUM. */
function paintBanner(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#0b1830';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d9a93e';
  ctx.lineWidth = Math.max(3, w * 0.03);
  ctx.strokeRect(w * 0.06, w * 0.06, w * 0.88, h - w * 0.12);
  ctx.save();
  ctx.translate(0, h * 0.14);
  paintMedallion(ctx, w, w);
  ctx.restore();
  ctx.fillStyle = '#e8d8a8';
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(w * 0.19)}px "Times New Roman", serif`;
  ctx.fillText('FORUM', w / 2, h * 0.72);
  ctx.font = `600 ${Math.round(w * 0.09)}px "Times New Roman", serif`;
  ctx.fillText('CAESARS', w / 2, h * 0.8);
}

/** Cladding on one wall: panels of alternating tone with a dark joint, between a0 and a1 along the wall, y0..y1. */
function panels(k: Kit, face: 'W' | 'E' | 'N' | 'S', a0: number, a1: number, y0: number, y1: number): void {
  const fixed = face === 'W' ? X0 : face === 'E' ? X1 : face === 'N' ? Z0 : Z1;
  const sgn = face === 'W' || face === 'N' ? -1 : 1;
  const alongZ = face === 'W' || face === 'E';
  const n = Math.max(1, Math.round((a1 - a0) / 3.1));
  const w = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const a = a0 + w * (i + 0.5);
    const col = i % 2 ? 0xcdd2d7 : 0xe3e5e8;
    const h = y1 - y0;
    const out = fixed + sgn * 0.09;
    if (alongZ) k.box(PANEL(), col, out, y0 + h / 2, a, 0.18, h, w - 0.14);
    else k.box(PANEL(), col, a, y0 + h / 2, out, w - 0.14, h, 0.18);
  }
  // the dark kick band at the foot and a gold line under the parapet
  const out2 = fixed + sgn * 0.14;
  if (alongZ) {
    k.box(DARK(), 0x5a6068, out2, y0 + 0.45, (a0 + a1) / 2, 0.12, 0.9, a1 - a0);
    k.box(METAL(), GOLD, out2, y1 - 0.45, (a0 + a1) / 2, 0.12, 0.16, a1 - a0);
  } else {
    k.box(DARK(), 0x5a6068, (a0 + a1) / 2, y0 + 0.45, out2, a1 - a0, 0.9, 0.12);
    k.box(METAL(), GOLD, (a0 + a1) / 2, y1 - 0.45, out2, a1 - a0, 0.16, 0.12);
  }
}

/** A dark glass ribbon along a wall with mullions every 3 m. */
function ribbon(k: Kit, face: 'W' | 'E' | 'N' | 'S', a0: number, a1: number, y0: number, y1: number): void {
  const fixed = face === 'W' ? X0 : face === 'E' ? X1 : face === 'N' ? Z0 : Z1;
  const sgn = face === 'W' || face === 'N' ? -1 : 1;
  const alongZ = face === 'W' || face === 'E';
  const h = y1 - y0;
  const out = fixed + sgn * 0.2;
  if (alongZ) k.box(GLASS(), 0x1c3044, out, y0 + h / 2, (a0 + a1) / 2, 0.1, h, a1 - a0);
  else k.box(GLASS(), 0x1c3044, (a0 + a1) / 2, y0 + h / 2, out, a1 - a0, h, 0.1);
  const n = Math.round((a1 - a0) / 3);
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    if (alongZ) k.box(METAL(), 0xb8bec4, out + sgn * 0.06, y0 + h / 2, a, 0.1, h, 0.14);
    else k.box(METAL(), 0xb8bec4, a, y0 + h / 2, out + sgn * 0.06, 0.14, h, 0.1);
  }
}

function lobbyWest(b: WorldBuilder, k: Kit): void {
  const a0 = -209;
  const a1 = -191;
  const top = 11.6;
  const zc = (a0 + a1) / 2;
  // the lit lobby behind the glass
  b.add(placed(letterFace(b, a1 - a0, top, paintLobby), X0 - 0.16, top / 2 + 0.3, zc, -Math.PI / 2));
  // mullions and transoms
  const n = 8;
  for (let i = 0; i <= n; i++) k.box(METAL(), 0xc8ccd0, X0 - 0.26, top / 2 + 0.3, a0 + ((a1 - a0) * i) / n, 0.14, top, 0.16);
  for (const y of [4.2, 8.6, top + 0.3]) k.box(METAL(), 0xc8ccd0, X0 - 0.26, y, zc, 0.16, 0.16, a1 - a0 + 0.2);
  // the four door pairs are one registration front, like the Convention Center's: F along the glass opens the badge-pickup menu (the hall itself is not modeled)
  b.shopSpots.push({
    kind: 'store',
    catalog: 'forum-registration',
    position: new THREE.Vector3(X0 - 1.5, 0, a0 + 2),
    end: new THREE.Vector3(X0 - 1.5, 0, a1 - 2),
    radius: 2.6,
    label: 'Caesars Forum Registration',
    hint: 'badge pickup, show guides, a lanyard',
  });
  // four door pairs
  for (let i = 0; i < 4; i++) {
    const z = a0 + ((a1 - a0) * (i + 0.5)) / 4;
    usableDoor(X0 - 0.35, z, -1, 0, 0, 1.5, 2);
    k.box(METAL(), GOLD, X0 - 0.3, 1.45, z, 0.1, 2.9, 1.9);
    k.box(DARK(), 0x15110a, X0 - 0.31, 1.4, z, 0.08, 2.7, 1.62);
    k.box(METAL(), 0xe8e0cc, X0 - 0.4, 1.35, z - 0.45, 0.06, 0.9, 0.05);
    k.box(METAL(), 0xe8e0cc, X0 - 0.4, 1.35, z + 0.45, 0.06, 0.9, 0.05);
  }
  // the canopy over the doors on four columns, lamps in its soffit
  const cw = 5.4;
  k.box(PANEL(), 0xeceef0, X0 - cw / 2, 5.5, zc, cw, 0.4, a1 - a0 + 4);
  k.box(METAL(), GOLD, X0 - cw, 5.5, zc, 0.16, 0.5, a1 - a0 + 4.2);
  for (let i = 0; i < 4; i++) {
    const z = a0 - 1.5 + ((a1 - a0 + 3) * i) / 3;
    k.add(new THREE.CylinderGeometry(0.28, 0.32, 5.3, 14), METAL(), 0xf2efe6, X0 - cw + 0.4, 2.65, z);
    k.box(METAL(), GOLD, X0 - cw + 0.4, 5.15, z, 0.8, 0.2, 0.8);
    b.collider(X0 - cw + 0.1, X0 - cw + 0.7, z - 0.3, z + 0.3, 0, 5.3, true);
  }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) k.add(new THREE.BoxGeometry(0.5, 0.05, 0.5), glowMat(), 0xfff0cc, X0 - 1.6 - j * 2.2, 5.28, a0 + 1.5 + i * 3);
}

function entranceSouth(b: WorldBuilder, k: Kit): void {
  const a0 = 148;
  const a1 = 160;
  const top = 8.4;
  b.add(placed(letterFace(b, a1 - a0, top, paintLobby), (a0 + a1) / 2, top / 2 + 0.3, Z1 + 0.16, 0));
  const n = 4;
  for (let i = 0; i <= n; i++) k.box(METAL(), 0xc8ccd0, a0 + ((a1 - a0) * i) / n, top / 2 + 0.3, Z1 + 0.26, 0.16, top, 0.14);
  for (const y of [3.8, top + 0.3]) k.box(METAL(), 0xc8ccd0, (a0 + a1) / 2, y, Z1 + 0.26, a1 - a0 + 0.2, 0.16, 0.16);
  // the two doors share one registration desk along the glass, as at the west lobby
  b.shopSpots.push({
    kind: 'store',
    catalog: 'forum-registration',
    position: new THREE.Vector3(a0 + 3, 0, Z1 + 1.5),
    end: new THREE.Vector3(a1 - 3, 0, Z1 + 1.5),
    radius: 2.6,
    label: 'Caesars Forum Registration (south entrance)',
    hint: 'badge pickup, show guides, a lanyard',
  });
  for (let i = 0; i < 2; i++) {
    const x = a0 + ((a1 - a0) * (i + 0.5)) / 2;
    usableDoor(x, Z1 + 0.35, 0, 1, 0, 1.5, 2);
    k.box(METAL(), GOLD, x, 1.45, Z1 + 0.3, 1.9, 2.9, 0.1);
    k.box(DARK(), 0x15110a, x, 1.4, Z1 + 0.31, 1.62, 2.7, 0.08);
  }
  k.box(PANEL(), 0xeceef0, (a0 + a1) / 2, 4.9, Z1 + 1.9, a1 - a0 + 2, 0.32, 3.8);
  k.box(METAL(), GOLD, (a0 + a1) / 2, 4.9, Z1 + 3.8, a1 - a0 + 2.2, 0.4, 0.14);
  for (const x of [a0 - 0.8, a1 + 0.8]) {
    k.add(new THREE.CylinderGeometry(0.22, 0.26, 4.8, 12), METAL(), 0xf2efe6, x, 2.4, Z1 + 3.4);
    b.collider(x - 0.25, x + 0.25, Z1 + 3.15, Z1 + 3.65, 0, 4.8, true);
  }
  b.add(placed(letters(b, 'SOUTH ENTRANCE', 5.4, 0.7, { style: 'roman', fill: 'gold', bg: '#0b1424', rule: '#d9a93e' }), (a0 + a1) / 2, 10.2, Z1 + 0.22, 0));
}

function roof(b: WorldBuilder, k: Kit): void {
  const R = seeded(1706);
  const cx = (X0 + X1) / 2;
  // the parapet
  k.box(PANEL(), 0xd4d8dc, cx, H + 0.4, Z0, X1 - X0 + 0.4, 0.8, 0.4);
  k.box(PANEL(), 0xd4d8dc, cx, H + 0.4, Z1, X1 - X0 + 0.4, 0.8, 0.4);
  k.box(PANEL(), 0xd4d8dc, X0, H + 0.4, ZC, 0.4, 0.8, Z1 - Z0 + 0.4);
  k.box(PANEL(), 0xd4d8dc, X1, H + 0.4, ZC, 0.4, 0.8, Z1 - Z0 + 0.4);
  // a dark membrane roof with seams, so the top is not a white slab
  k.box(DARK(), 0x5c6066, cx, H + 0.04, ZC, X1 - X0 - 0.4, 0.12, Z1 - Z0 - 0.4);
  for (let x = X0 + 6; x < X1 - 2; x += 6) k.box(DARK(), 0x73777c, x, H + 0.11, ZC, 0.14, 0.04, Z1 - Z0 - 0.6);
  for (let z = Z0 + 6; z < Z1 - 2; z += 6) k.box(DARK(), 0x73777c, cx, H + 0.11, z, X1 - X0 - 0.6, 0.04, 0.14);
  // air handlers and fan stacks
  for (let i = 0; i < 9; i++) {
    const x = X0 + 8 + (i % 3) * 18 + R() * 3;
    const z = Z0 + 8 + Math.floor(i / 3) * 13 + R() * 2;
    k.box(METAL(), 0xb3b9bf, x, H + 1.4, z, 6, 2.2, 3.4);
    k.box(DARK(), 0x4a5058, x, H + 2.6, z, 6.2, 0.2, 3.6);
    for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 14), DARK(), 0x2a2e34, x + s * 1.6, H + 2.85, z);
  }
  // a long skylight over the hall
  k.box(GLASS(), 0x3a5a78, cx, H + 0.3, ZC, 28, 0.4, 6);
  for (let i = 0; i <= 7; i++) k.box(METAL(), 0xc8ccd0, cx - 14 + i * 4, H + 0.55, ZC, 0.12, 0.2, 6.2);
  // the sign on the roof edge toward the Boulevard (a plain gold name, lit)
  b.add(placed(letters(b, 'CAESARS FORUM', 26, 2.6, { style: 'roman', fill: 'gold', edge: '#2a1c08' }), X0 - 0.5, H + 3.1, ZC, -Math.PI / 2));
  k.box(METAL(), 0x8a9096, X0 - 0.2, H + 1.4, ZC - 11, 0.2, 2.0, 0.2);
  k.box(METAL(), 0x8a9096, X0 - 0.2, H + 1.4, ZC + 11, 0.2, 2.0, 0.2);
}

function plaza(b: WorldBuilder, k: Kit): void {
  // palms in planters along the entry plaza
  for (let i = 0; i < 8; i++) {
    const z = Z0 + 3 + i * 5.6;
    if (z > -213 && z < -186) continue; // keep the lobby approach clear
    k.box(DARK(), 0xa89a80, X0 - 9.5, 0.4, z, 1.8, 0.8, 1.8);
    b.add(palmTree(7 + (i % 3) * 0.8, false, 6100 + i), X0 - 9.5, 0.8, z);
    b.collider(X0 - 10.5, X0 - 8.5, z - 0.9, z + 0.9, 0, 0.8, true);
  }
  // bollards across the plaza edge
  for (let z = Z0 + 1; z <= Z1 - 1; z += 4) k.add(new THREE.CylinderGeometry(0.15, 0.15, 0.9, 10), METAL(), 0x5a6068, X0 - 14, 0.45, z);
  // lamp posts and their night pools
  for (const [x, z] of [[X0 - 11, Z0 + 1], [X0 - 11, ZC - 15], [X0 - 11, ZC + 15], [X0 - 11, Z1 - 1], [X1 - 22, Z1 + 3]] as const) {
    b.add(lotLight(b), x, 0, z);
    lightPool(b, x, z, 11);
  }
  // the entry pylon: a gold-topped navy tower with the name on both faces
  const px = X0 - 16;
  const pz = Z1 + 4;
  k.box(PANEL(), 0x14233e, px, 3.0, pz, 0.9, 6, 3.4);
  k.box(METAL(), GOLD, px, 6.1, pz, 1.1, 0.3, 3.6);
  b.collider(px - 0.5, px + 0.5, pz - 1.8, pz + 1.8, 0, 6.2, true);
  for (const s of [-1, 1]) b.add(placed(letters(b, 'CAESARS FORUM', 3.0, 3.2, { style: 'roman', fill: 'gold', bg: '#0b1424', rule: '#d9a93e', sub: 'CONFERENCE CENTER', subStyle: 'roman', scale: 0.5 }), px + s * 0.46, 3.0, pz, s > 0 ? Math.PI / 2 : -Math.PI / 2));
}

export function buildEastBackForum(b: WorldBuilder): void {
  const k = new Kit();
  // the solid mass, the whole of the hall
  b.box((X0 + X1) / 2, 0, ZC, X1 - X0, H, Z1 - Z0, mat(0xcfd3d7, 0.7), true);
  b.building((X0 + X1) / 2, ZC, X1 - X0, Z1 - Z0, '#cfd4d8', 'CAESARS FORUM');
  b.zone('Caesars Forum', X0 - 18, X1 + 14, Z0 - 6, Z1 + 8);
  const mark = b.root.children.length; // what is added to the scene from here to the flush is the hall's own dressing

  // west face: panels either side of the lobby bay, a glass ribbon above the bay
  panels(k, 'W', Z0, -209, 0.3, H);
  panels(k, 'W', -191, Z1, 0.3, H);
  panels(k, 'W', -209, -191, 11.9, H);
  ribbon(k, 'W', Z0 + 1, -210, 6.5, 8.6);
  ribbon(k, 'W', -190, Z1 - 1, 6.5, 8.6);
  lobbyWest(b, k);
  // name above the lobby, and a banner either side
  b.add(placed(letters(b, 'CAESARS FORUM', 18, 2.2, { style: 'roman', fill: 'gold', edge: '#2a1c08', bg: '#0b1424', rule: '#d9a93e', sub: 'CONFERENCE CENTER', subStyle: 'roman', scale: 0.62 }), X0 - 0.2, 15.2, ZC, -Math.PI / 2));
  for (const z of [-213.2, -186.8]) b.add(placed(letterFace(b, 2.0, 7.2, paintBanner), X0 - 0.5, 4.2 + 3.6, z, -Math.PI / 2));

  // south face
  panels(k, 'S', X0, 148, 0.3, H);
  panels(k, 'S', 160, X1, 0.3, H);
  panels(k, 'S', 148, 160, 8.9, H);
  ribbon(k, 'S', X0 + 1, 147, 6.5, 8.6);
  ribbon(k, 'S', 161, X1 - 1, 6.5, 8.6);
  entranceSouth(b, k);

  // north face
  panels(k, 'N', X0, X1, 0.3, H);
  ribbon(k, 'N', X0 + 2, X1 - 2, 11.5, 13.6);

  // east face above the dock enclosure
  panels(k, 'E', Z0, Z1, 5.8, H);
  panels(k, 'E', Z0, -214, 0.3, 5.8);
  panels(k, 'E', -188, Z1, 0.3, 5.8);
  ribbon(k, 'E', Z0 + 1, Z1 - 1, 9, 11);
  loadingDock(b, X1, X1 + 4, -214, -188, '+x', 5, [1, 3], seeded(2207));

  roof(b, k);
  plaza(b, k);

  // The signs and banners each have a canvas of their own, so each is a draw call that cannot merge with anything, and every
  // view that looks this way draws them through the walls (the check counts all of it). Give them one cull sphere the size
  // of the hall: the world drops them once the camera is beyond ~100 m, the shell and the roof stay up.
  for (const o of b.root.children.slice(mark)) {
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh || !(m.material as THREE.MeshStandardMaterial).map) return;
      m.userData.dynamic = true; // stays its own mesh (the bake would merge it and lose the sphere)
      m.userData.cull = { x: (X0 + X1) / 2, z: ZC, r: 30, limit: 70 };
    });
  }
  // the shell's panels, glass ribbons and roof go a little later (the grey mass stays up as the silhouette)
  for (const m of flushKit(b, k)) m.userData.cull = { x: (X0 + X1) / 2, z: ZC, r: 30, limit: 90 };
}
