import * as THREE from 'three';
import { BX, part } from './backOfHouse';
import type { WorldBuilder } from './builder';
import { mat, mesh } from './props';
import { driveLed, fitFont, letters, placed } from './signKit';
import { LedBoard } from './textures';
import { CX, CZ, EXPO_SIGN, KOVAL_CTRL, SANDS_HALF, SANDS_Z, TOTEM, TOTEMS, TOTEM_Y, type Totem } from './sphereSiteLayout';

/**
 * The Sphere's real signs (Clark County UC-23-0501, the Sphere's sign package; numbers and the reasoning for the spots are in
 * sphereSiteLayout.ts): three freestanding totems on the site's walkways and one animated wall sign wrapping the Venetian Expo's corner.
 * They replace the made-up 14.4 m LED pylon (which stood in Koval Ln's jog) and the "SPHERE / AT THE VENETIAN RESORT" monument.
 *
 * Every page of the old pylon survives, with its promise (the usable check, src/world/usable.ts): the Wizard of Oz at Sphere and the
 * Sphere box office are both real places with a counter on the site (sphere.ts).
 */

const PAGES = ['THE WIZARD OF OZ AT SPHERE', 'NOW SHOWING DAILY', 'TICKETS AT THE BOX OFFICE', 'SMOKING CAT TAKEOVER AFTER DARK'];
const PALETTE = ['#b07dff', '#ff9a3c', '#2fd1ff', '#ffcf3a'];
const PROMISES = [['WIZARD OF OZ', 'SPHERE'], ['SPHERE BOX OFFICE']];

// Landmarks on the totems' directions panel: the places on the site that exist (name, x, z).
const PLACES: Array<[string, number, number]> = [
  ['VIP ENTRY', 191, -388],
  ['PLAZA ENTRY', 224, -355],
  ['BOX OFFICE', 164, -337],
  ['LOT A', 266, -357],
  ['RIDESHARE', 250, -304],
];
const MAP = { x0: 140, x1: 296, z0: -398, z1: -284 };

/** The directions and map panel: the site seen from the sign, "you are here" in red, the way up pointing where the viewer looks. */
function paintMap(t: Totem): (ctx: CanvasRenderingContext2D, w: number, h: number) => void {
  const north = t.yaw !== 0; // the face points north, so the viewer looks south: up on the panel is south
  return (ctx, w, h) => {
    const pad = h * 0.1;
    const top = h * 0.2;
    const mw = w - pad * 2;
    const mh = h - top - pad;
    const at = (x: number, z: number): [number, number] => {
      let u = (x - MAP.x0) / (MAP.x1 - MAP.x0);
      let v = (z - MAP.z0) / (MAP.z1 - MAP.z0);
      if (north) {
        u = 1 - u;
        v = 1 - v;
      }
      return [pad + u * mw, top + v * mh];
    };
    const sx = mw / (MAP.x1 - MAP.x0);
    ctx.fillStyle = '#0a0c13';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f2f3f5';
    ctx.lineWidth = Math.max(2, h * 0.02);
    ctx.strokeRect(h * 0.03, h * 0.03, w - h * 0.06, h - h * 0.06);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    fitFont(ctx, 'DIRECTIONS', 'sans', w * 0.5, h * 0.11, 0.2);
    ctx.fillText('DIRECTIONS', pad, h * 0.11);
    // the roads: Sands Ave, Koval Ln and Manhattan St as dark bands
    ctx.fillStyle = '#272a35';
    const [sa0, sa1] = [at(MAP.x0, SANDS_Z - SANDS_HALF), at(MAP.x1, SANDS_Z + SANDS_HALF)];
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, top, mw, mh);
    ctx.clip();
    ctx.fillRect(Math.min(sa0[0], sa1[0]), Math.min(sa0[1], sa1[1]), Math.abs(sa1[0] - sa0[0]), Math.abs(sa1[1] - sa0[1]));
    const [m0, m1] = [at(285, MAP.z0), at(297, MAP.z1)];
    ctx.fillRect(Math.min(m0[0], m1[0]), Math.min(m0[1], m1[1]), Math.abs(m1[0] - m0[0]), Math.abs(m1[1] - m0[1]));
    ctx.strokeStyle = '#272a35';
    ctx.lineWidth = 12 * sx;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    KOVAL_CTRL.forEach(([x, z], i) => {
      const [px, py] = at(x, z);
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    });
    ctx.stroke();
    // the Sphere: a disc with its name in the middle
    const [cx, cy] = at(CX, CZ);
    ctx.fillStyle = '#6b4fc0';
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * sx, 0, Math.PI * 2);
    ctx.fill();
    // the places and where you stand, as marks under the lettering
    const [hx, hy] = at(t.x, t.z);
    const dot = Math.max(5, h * 0.03);
    ctx.fillStyle = '#ffd27a';
    for (const [, x, z] of PLACES) {
      const [px, py] = at(x, z);
      ctx.fillRect(px - 4, py - 4, 8, 8);
    }
    ctx.fillStyle = '#ff3b3b';
    ctx.beginPath();
    ctx.arc(hx, hy, dot, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    // lettering never sits on a mark or on other lettering: each label tries below, above, right and left of its mark, and the first free spot wins
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const spherePx = fitFont(ctx, 'SPHERE', 'sans', 36 * sx, h * 0.075, 0.15);
    const sw = ctx.measureText('SPHERE').width;
    ctx.strokeStyle = '#2b1a63';
    ctx.lineWidth = Math.max(3, spherePx * 0.2);
    ctx.lineJoin = 'round';
    ctx.strokeText('SPHERE', cx, cy);
    ctx.fillText('SPHERE', cx, cy);
    const taken: Array<[number, number, number, number]> = [[cx - sw / 2, cy - spherePx / 2, cx + sw / 2, cy + spherePx / 2]];
    const free = (r: [number, number, number, number]) => taken.every((o) => r[2] < o[0] || r[0] > o[2] || r[3] < o[1] || r[1] > o[3]);
    const label = (text: string, px: number, py: number, fill: string, size: number, maxW: number): void => {
      ctx.lineJoin = 'round';
      const fpx = fitFont(ctx, text, 'sans', maxW, size, 0.04);
      const tw = ctx.measureText(text).width;
      const gap = Math.max(6, h * 0.035);
      const spots: Array<[number, number, CanvasTextAlign]> = [
        [px, py + gap + fpx / 2, 'center'],
        [px, py - gap - fpx / 2, 'center'],
        [px + gap + tw / 2, py, 'center'],
        [px - gap - tw / 2, py, 'center'],
      ];
      for (const [lx, ly, al] of spots) {
        const r: [number, number, number, number] = [lx - tw / 2, ly - fpx / 2, lx + tw / 2, ly + fpx / 2];
        if (r[0] < pad || r[2] > pad + mw || r[1] < top || r[3] > top + mh || !free(r)) continue;
        taken.push(r);
        ctx.textAlign = al;
        ctx.strokeStyle = '#0a0c13';
        ctx.lineWidth = Math.max(3, fpx * 0.22);
        ctx.strokeText(text, lx, ly);
        ctx.fillStyle = fill;
        ctx.fillText(text, lx, ly);
        return;
      }
    };
    // you are here first (it must always show), then the places
    taken.push([hx - dot, hy - dot, hx + dot, hy + dot]);
    for (const [, x, z] of PLACES) {
      const [px, py] = at(x, z);
      taken.push([px - 4, py - 4, px + 4, py + 4]);
    }
    label('YOU ARE HERE', hx, hy, '#ff9a9a', h * 0.06, 90 * sx);
    for (const [name, x, z] of PLACES) {
      const [px, py] = at(x, z);
      label(name, px, py, '#ffffff', h * 0.058, 48 * sx);
    }
    ctx.restore();
    ctx.letterSpacing = '0px';
  };
}

/** The map panel: its own 512 px canvas (the sign atlas is 96 px per metre, far too coarse for place names), lit from inside like the board. */
function mapPanel(t: Totem, y: number, z: number): THREE.Mesh {
  const pw = 512;
  const ph = Math.round((pw * TOTEM.mapH) / TOTEM.mapW);
  const c = document.createElement('canvas');
  c.width = pw;
  c.height = ph;
  paintMap(t)(c.getContext('2d')!, pw, ph);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TOTEM.mapW, TOTEM.mapH), new THREE.MeshBasicMaterial({ map: tex }));
  m.position.set(0, y, z);
  return m;
}

/** One totem: a slim black satin cabinet with white trim; from the top the Sphere logo, the animated LED board, and (at eye height) the map. */
function buildTotem(b: WorldBuilder, t: Totem, ledMat: THREE.Material): void {
  const { w, h, d } = TOTEM;
  const black = mat(0x0b0c10, 0.34, 0.45);
  const white = mat(0xeeeff2, 0.4, 0.15);
  const g = new THREE.Group();
  part(g, BX(w, h, d), black, 0, h / 2, 0, 0, 0, 0, true);
  // white trim: a skirt at the foot, a cap, and a line up each front corner
  part(g, BX(w + 0.05, 0.12, d + 0.05), white, 0, 0.06, 0);
  part(g, BX(w + 0.05, 0.1, d + 0.05), white, 0, h - 0.05, 0);
  for (const s of [-1, 1]) part(g, BX(0.03, h - 0.3, 0.03), white, (s * (w + 0.02)) / 2, h / 2, d / 2 + 0.005);
  const z = d / 2 + 0.012;
  const frame = (cx: number, cy: number, fw: number, fh: number) => {
    const e = 0.025;
    for (const s of [-1, 1]) {
      part(g, BX(fw + e * 2, e, 0.02), white, cx, cy + (s * (fh + e)) / 2, z - 0.004);
      part(g, BX(e, fh, 0.02), white, cx + (s * (fw + e)) / 2, cy, z - 0.004);
    }
  };
  // the logo at the top
  const logoY = TOTEM_Y.logoY0 + TOTEM.logoH / 2;
  g.add(placed(letters(b, 'SPHERE', 0.74, TOTEM.logoH, { style: 'thin', fill: '#ffffff', bg: '#0b0c10', spacing: 0.3 }), 0, logoY, z));
  // the animated board (one material for all three: a single canvas)
  const boardY = TOTEM_Y.boardY0 + TOTEM.boardH / 2;
  frame(0, boardY, TOTEM.boardW, TOTEM.boardH);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(TOTEM.boardW, TOTEM.boardH), ledMat);
  board.position.set(0, boardY, z);
  g.add(board);
  // directions and the map, at reading height
  const mapY = TOTEM_Y.mapY0 + TOTEM.mapH / 2;
  frame(0, mapY, TOTEM.mapW, TOTEM.mapH);
  g.add(mapPanel(t, mapY, z));
  b.add(g, t.x, 0, t.z, t.yaw);
  b.collider(t.x - w / 2, t.x + w / 2, t.z - d / 2, t.z + d / 2, 0, h, true);
}

/** The three freestanding signs the county lists, each on a walkway of the site (sphereSiteLayout.ts TOTEMS). */
export function buildSphereTotems(b: WorldBuilder): void {
  const led = new LedBoard('SPHERE', PAGES, PALETTE, 168, 408);
  const ledMat = new THREE.MeshBasicMaterial({ map: led.tex });
  for (const t of TOTEMS) {
    buildTotem(b, t, ledMat);
    // where Lou stands to read it: a few steps out from its face
    const front = t.yaw === 0 ? 1 : -1;
    led.promises(t.x, t.z + front * 2.5, PROMISES);
    driveLed(b, led, t.x, TOTEM_Y.boardY0 + TOTEM.boardH / 2, t.z, 110);
  }
}

/** The animated wall sign on the Venetian Expo's corner where the bridge lands: wraps it, 36 ft along the north wall and 32 ft along the west. */
export function buildExpoCornerSign(b: WorldBuilder): void {
  const [cx, cz] = EXPO_SIGN.corner;
  const { bottom, h, northLen, westLen } = EXPO_SIGN;
  const led = new LedBoard('SPHERE', PAGES, PALETTE, 512, 280);
  const ledMat = new THREE.MeshBasicMaterial({ map: led.tex });
  const black = mat(0x0b0c10, 0.38, 0.4);
  const depth = 0.3;
  const y = bottom + h / 2;
  // the cabinets: one along each wall, meeting in the corner
  b.add(mesh(BX(northLen + depth + 0.2, h + 0.2, depth), black), cx + (northLen - depth) / 2, y, cz - depth / 2);
  b.add(mesh(BX(depth, h + 0.2, westLen + 0.2), black), cx - depth / 2, y, cz + westLen / 2);
  // the LED faces: the same canvas on both, each turned out from its wall
  const north = new THREE.Mesh(new THREE.PlaneGeometry(northLen, h), ledMat);
  north.position.set(cx + northLen / 2, y, cz - depth - 0.012);
  north.rotation.y = Math.PI;
  b.add(north);
  const west = new THREE.Mesh(new THREE.PlaneGeometry(westLen, h), ledMat);
  west.position.set(cx - depth - 0.012, y, cz + westLen / 2);
  west.rotation.y = -Math.PI / 2;
  b.add(west);
  // where Lou stands to read it: out in front of the longer face
  led.promises(cx + 4, cz - 8, PROMISES);
  driveLed(b, led, cx + northLen / 2, y, cz - depth, 260);
}
