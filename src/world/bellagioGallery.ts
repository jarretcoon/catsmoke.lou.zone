import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, vcMat, type PeopleLists } from './interiorKit';
import { mat } from './props';
import { canvasTex, lazyInterior, mapLit, prng, type Px } from './themedKit';
import { SignSheet, floorRect, hallShell, paintMarble } from './walkinKit';

/*
 * BELLAGIO GALLERY OF FINE ART, walk-in (build 6). The gallery used to be a shop front on the Via Bellagio's plaza
 * wall (x -89..-68, z 122.5, a lit window and a dark door). It is a hall now: a stone pavilion on the plaza, up
 * against that wall, with a columned portico on the plaza side and the name over the door.
 * Inside it is a proper picture gallery: a herringbone floor, deep green and burgundy walls under a picture rail,
 * gilt-framed paintings with brass picture lights (a meadow, water lilies, a starry night, a colour field, four
 * pop-art Lous, two portraits, a still life, a cubist), two free-standing hanging walls, a bronze cat and a knot
 * on marble plinths, leather benches, a gift shop and a small café on the east wall, a guard and visitors.
 * The paintings are painted into one canvas (no images, no files). Everything inside is lazy and door-gated.
 */

export const GALLERY = { X0: -88.4, X1: -68.6, Z0: 123.1, Z1: 135.4, H: 7 };
const { X0, X1, Z0, Z1, H } = GALLERY;
const T = 1.2; // wall thickness (hallShell default)
const ix0 = X0 + T / 2;
const ix1 = X1 - T / 2;
const iz0 = Z0 + T / 2;
const iz1 = Z1 - T / 2;
const DOOR_X = -78.5;
const DOOR_W = 6.2;
const FACE_Z = Z1 + T / 2; // the outer face of the south wall, on the plaza

const GOLD = 0xc9a24a;
const STONE = 0xe6d8bb;

// ---------------------------------------------------------------- textures
function parquet(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    const tones = ['#8a6238', '#7a5430', '#94683c', '#6c4a2a'];
    const rnd = prng(41);
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(0, 0, w, h);
    // basket weave: 4 cells a side, each cell four planks, alternating direction
    for (let cy = 0; cy < 4; cy++)
      for (let cx = 0; cx < 4; cx++) {
        const horiz = (cx + cy) % 2 === 0;
        for (let p = 0; p < 4; p++) {
          ctx.fillStyle = tones[Math.floor(rnd() * tones.length)];
          if (horiz) ctx.fillRect(cx * 64 + 1, cy * 64 + p * 16 + 1, 62, 14);
          else ctx.fillRect(cx * 64 + p * 16 + 1, cy * 64 + 1, 14, 62);
        }
      }
  }, true);
}

function marbleTile(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    paintMarble(ctx, w, h, '#ece8e0', '#8a8a90', 77, 12);
  }, true);
}

// ---------------------------------------------------------------- the paintings
const SIZES: Array<[number, number]> = [[320, 240], [320, 240], [320, 240], [280, 280], [280, 280], [240, 320], [240, 320], [240, 320]];

function paintArt(ctx: CanvasRenderingContext2D, w: number, h: number, kind: number): void {
  const rnd = prng(900 + kind * 13);
  const stroke = (x: number, y: number, len: number, col: string, wd = 3, ang = 0.3) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = wd;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  };
  if (kind === 0) {
    // an impressionist meadow: a pale sky of short strokes, green and gold grass, poppies and a stand of trees
    ctx.fillStyle = '#bcd8ea';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) stroke(rnd() * w, rnd() * h * 0.5, 10 + rnd() * 14, ['#ffffff', '#d8e8f4', '#f4d8dc', '#a8c8e0'][i % 4], 3 + rnd() * 3, 0.1);
    ctx.fillStyle = '#6a9a4a';
    ctx.fillRect(0, h * 0.5, w, h * 0.5);
    for (let i = 0; i < 520; i++) stroke(rnd() * w, h * 0.5 + rnd() * h * 0.5, 8 + rnd() * 10, ['#5a8a3a', '#8aba52', '#d8c85a', '#3e6a2c', '#a8d068'][i % 5], 2.5 + rnd() * 2, -1.2 + rnd() * 0.5);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 5 ? '#d8281c' : '#f6f0d8';
      ctx.beginPath();
      ctx.arc(rnd() * w, h * 0.6 + rnd() * h * 0.38, 2 + rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const tx of [0.14, 0.24, 0.8]) {
      for (let i = 0; i < 40; i++) stroke(w * tx + (rnd() - 0.5) * 50, h * 0.28 + rnd() * 44, 9, ['#2a5a2a', '#3e7a38', '#5a9a44'][i % 3], 5, rnd() * 3);
      ctx.fillStyle = '#4a3624';
      ctx.fillRect(w * tx - 2, h * 0.42, 4, h * 0.12);
    }
    ctx.fillStyle = '#e8d8b8';
    ctx.fillRect(w * 0.55, h * 0.45, 34, 22);
    ctx.fillStyle = '#b8442e';
    ctx.beginPath();
    ctx.moveTo(w * 0.55 - 4, h * 0.45);
    ctx.lineTo(w * 0.55 + 17, h * 0.45 - 14);
    ctx.lineTo(w * 0.55 + 38, h * 0.45);
    ctx.fill();
  } else if (kind === 1) {
    // water lilies
    ctx.fillStyle = '#3a6a7a';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 640; i++) stroke(rnd() * w, rnd() * h, 10 + rnd() * 18, ['#2a5a6a', '#4a8a9a', '#5a7ab0', '#3a9a7a', '#7a6ab8', '#a8d0c0'][i % 6], 3 + rnd() * 3, rnd() * 0.5 - 0.25);
    for (let i = 0; i < 16; i++) {
      const px = rnd() * w;
      const py = h * 0.3 + rnd() * h * 0.65;
      ctx.fillStyle = i % 3 ? '#3a8a4a' : '#5aa05a';
      ctx.beginPath();
      ctx.ellipse(px, py, 18 + rnd() * 18, 7 + rnd() * 5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (i % 2 === 0) {
        ctx.fillStyle = i % 4 ? '#f4a8c8' : '#fff0f4';
        ctx.beginPath();
        ctx.arc(px + 4, py - 3, 5 + rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (kind === 2) {
    // a starry night over a village, with a dark cypress
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#0a1440');
    gr.addColorStop(1, '#2a58a0');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
    for (const [sx, sy, r] of [[0.25, 0.25, 26], [0.55, 0.2, 20], [0.8, 0.32, 30]]) {
      for (let a = 0; a < 3; a++) {
        ctx.strokeStyle = ['#f4e46a', '#c8d8f4', '#ffffff'][a];
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let t = 0; t < 14; t += 0.2) ctx.lineTo(w * sx + Math.cos(t + a) * (3 + t * r * 0.1 + a * 5), h * sy + Math.sin(t + a) * (3 + t * r * 0.1 + a * 5));
        ctx.stroke();
      }
      ctx.fillStyle = '#fff6a8';
      ctx.beginPath();
      ctx.arc(w * sx, h * sy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#10182c';
    ctx.fillRect(0, h * 0.74, w, h * 0.26);
    for (let i = 0; i < 9; i++) {
      const hx = 10 + i * 34;
      ctx.fillStyle = '#1a2440';
      ctx.fillRect(hx, h * 0.66 + (i % 3) * 5, 22, 28);
      ctx.fillStyle = '#ffd25a';
      ctx.fillRect(hx + 5, h * 0.7 + (i % 3) * 5, 6, 7);
    }
    ctx.fillStyle = '#0a1a14';
    ctx.beginPath();
    ctx.moveTo(w * 0.12, h);
    ctx.bezierCurveTo(w * 0.02, h * 0.6, w * 0.2, h * 0.3, w * 0.1, h * 0.05);
    ctx.bezierCurveTo(w * 0.3, h * 0.35, w * 0.28, h * 0.7, w * 0.22, h);
    ctx.fill();
  } else if (kind === 3) {
    // a colour field: two soft rectangles on a deep red
    ctx.fillStyle = '#7a1418';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#d8501a';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#d8601c';
    ctx.fillRect(w * 0.12, h * 0.1, w * 0.76, h * 0.36);
    ctx.shadowColor = '#2a0608';
    ctx.fillStyle = '#3a0a0e';
    ctx.fillRect(w * 0.12, h * 0.54, w * 0.76, h * 0.34);
    ctx.shadowBlur = 0;
  } else if (kind === 4) {
    // four Lous, pop-art style (the gallery's cat in a grid of loud colours)
    const pairs: Array<[string, string]> = [['#f4e04a', '#d8281c'], ['#2ab8c8', '#f06aa8'], ['#f08a2a', '#2a3a98'], ['#7ad84a', '#8a2ab8']];
    for (let i = 0; i < 4; i++) {
      const ox = (i % 2) * (w / 2);
      const oy = Math.floor(i / 2) * (h / 2);
      const [bg, fg] = pairs[i];
      ctx.fillStyle = bg;
      ctx.fillRect(ox, oy, w / 2, h / 2);
      ctx.fillStyle = fg;
      const cx = ox + w / 4;
      const cy = oy + h / 4 + 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 36, 0, Math.PI * 2);
      ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 12, cy - 30);
        ctx.lineTo(cx + s * 38, cy - 54);
        ctx.lineTo(cx + s * 40, cy - 14);
        ctx.fill();
      }
      ctx.fillStyle = bg;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + s * 14, cy - 5, 7, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = bg;
      ctx.lineWidth = 2;
      for (const s of [-1, 1])
        for (let wv = -1; wv <= 1; wv++) {
          ctx.beginPath();
          ctx.moveTo(cx + s * 8, cy + 12 + wv * 5);
          ctx.lineTo(cx + s * 44, cy + 8 + wv * 11);
          ctx.stroke();
        }
      ctx.fillStyle = '#101010';
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#101010';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
  } else if (kind === 5) {
    // a portrait: a pale oval face and a dark bonnet against a brown ground
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#4a3624');
    gr.addColorStop(1, '#1a120c');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2a4a6a';
    ctx.beginPath();
    ctx.ellipse(w / 2, h + 10, 100, 110, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e8d8c0';
    ctx.fillRect(w / 2 - 36, h * 0.6, 72, 30);
    ctx.fillStyle = '#e8c8a8';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.38, 40, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1210';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.24, 48, 30, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#7a1a22';
    ctx.fillRect(w / 2 - 44, h * 0.26, 88, 9);
    ctx.fillStyle = '#2a1a14';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(w / 2 + s * 15, h * 0.37, 5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#a8584a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.47, 11, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (kind === 6) {
    // a still life: a blue vase of flowers and a lemon on a dark table
    ctx.fillStyle = '#2a2a22';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = '#2a5ab0';
    ctx.beginPath();
    ctx.moveTo(w * 0.36, h * 0.72);
    ctx.bezierCurveTo(w * 0.22, h * 0.56, w * 0.4, h * 0.48, w * 0.42, h * 0.4);
    ctx.lineTo(w * 0.58, h * 0.4);
    ctx.bezierCurveTo(w * 0.6, h * 0.48, w * 0.78, h * 0.56, w * 0.64, h * 0.72);
    ctx.fill();
    for (let i = 0; i < 26; i++) {
      const fx = w * 0.5 + (rnd() - 0.5) * 120;
      const fy = h * 0.3 - rnd() * 70;
      ctx.strokeStyle = '#2a6a32';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.42);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      ctx.fillStyle = ['#f4d84a', '#d8281c', '#f6f0e8', '#f08a2a'][i % 4];
      ctx.beginPath();
      ctx.arc(fx, fy, 9 + rnd() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f0d44a';
    ctx.beginPath();
    ctx.ellipse(w * 0.76, h * 0.76, 20, 13, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // a cubist: faceted browns, blues and ochre round one eye
    ctx.fillStyle = '#c8b48a';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#4a3a2a', '#2a4a7a', '#c88a3a', '#8a6a4a', '#e8dcc0', '#6a7a8a', '#3a2a22'];
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      const cx = rnd() * w;
      const cy = rnd() * h;
      ctx.moveTo(cx, cy);
      for (let v = 0; v < 3; v++) ctx.lineTo(cx + (rnd() - 0.5) * 120, cy + (rnd() - 0.5) * 120);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#141010';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = '#f6f2e8';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.42, 26, 16, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141010';
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.42, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // a little gloss
  const gl = ctx.createLinearGradient(0, 0, w, h);
  gl.addColorStop(0, 'rgba(255,255,255,0.1)');
  gl.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl;
  ctx.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------- pieces
function bench(k: Kit, x: number, z: number, rot: number, len = 1.9): void {
  k.at(x, 0, z, rot, () => {
    k.box(vcMat(0.5), 0x1a1a1c, 0, 0.42, 0, len, 0.12, 0.55);
    for (const sx of [-1, 1]) k.box(vcMat(0.3, 0.8), GOLD, sx * (len / 2 - 0.2), 0.2, 0, 0.05, 0.4, 0.45);
  });
}

function plinth(k: Kit, x: number, z: number, h: number): void {
  k.box(vcMat(0.35), 0xf0ece4, x, h / 2, z, 0.95, h, 0.95);
  k.box(vcMat(0.3, 0.7), GOLD, x, h + 0.02, z, 1.0, 0.04, 1.0);
}

function bronzeCat(k: Kit, x: number, y: number, z: number, ry: number): void {
  const m = vcMat(0.3, 0.85);
  const c = 0x7a5a2a;
  k.at(x, y, z, ry, () => {
    k.add(new THREE.SphereGeometry(0.32, 12, 10).scale(0.8, 1.0, 0.95), m, c, 0, 0.36, 0);
    k.add(new THREE.SphereGeometry(0.2, 12, 10), m, c, 0, 0.78, 0.06);
    for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.07, 0.15, 4), m, c, s * 0.11, 0.97, 0.05);
    k.add(new THREE.TorusGeometry(0.28, 0.05, 6, 14, Math.PI * 1.4), m, c, 0.22, 0.12, -0.18, 0, Math.PI / 2, 0);
  });
}

function easel(k: Kit, x: number, z: number): void {
  k.cyl(vcMat(0.3, 0.8), GOLD, x, 0.5, z, 0.03, 0.03, 1.0, 6);
  k.box(vcMat(0.3, 0.8), GOLD, x, 1.0, z, 0.4, 0.03, 0.4);
}

// ---------------------------------------------------------------- the build
export function buildGalleryWalkIn(b: WorldBuilder): void {
  const stone = mat(STONE, 0.8);
  const gate = hallShell(b, { x0: X0, x1: X1, z0: Z0, z1: Z1, h: H, wall: stone, doors: [{ side: 'south', at: DOOR_X, width: DOOR_W, h: 5.4 }] });
  b.zone('Bellagio Gallery of Fine Art', ix0, ix1, iz0, iz1);
  b.zone('Gallery Shop & Café', -73.6, ix1, 129.6, iz1);

  // sheet: the paintings, the name over the door, the café and the shop signs, a wall title
  const serif = 'Georgia, "Times New Roman", serif';
  const sheet = new SignSheet([2048, 1536]);
  const art: Px[] = SIZES.map(([w, h], i) => sheet.add(w, h, (ctx, pw, ph) => paintArt(ctx, pw, ph, i)));
  const sName = sheet.text(768, 128, 'BELLAGIO GALLERY OF FINE ART', '#e8d8a8', '#1a1a1e', serif, undefined, '#c9a24a');
  const sSub = sheet.text(640, 80, 'PAINTINGS & SCULPTURE', '#e8d8a8', '#1a1a1e', serif, 'a rotating exhibition', '#c9a24a');
  const sTitle = sheet.text(900, 150, 'THE COLLECTION', '#f2e4b8', '#4a1822', serif, 'Meadow • Water • Night • Colour • Lou', '#c9a24a');
  const sCafe = sheet.text(512, 120, 'GIFT SHOP & CAFÉ', '#f2e4b8', '#14281e', serif, 'espresso • prints • postcards', '#c9a24a');
  const sCard = sheet.add(180, 110, (ctx, w, h) => {
    ctx.fillStyle = '#f6f2e6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2a2a2a';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Four Lous', 10, 30);
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText('oil on canvas, 2026', 10, 52);
    ctx.fillText('on loan from a very', 10, 74);
    ctx.fillText('serious cat', 10, 92);
  });

  // ---- exterior (always visible): the portico, the name, two lit windows with a painting each
  {
    const k = new Kit();
    const cx = (X0 + X1) / 2;
    const stoneM = vcMat(0.8);
    const brass = vcMat(0.4, 0.5);
    k.box(stoneM, 0xd8c8a4, cx, 7.2, FACE_Z + 0.1, X1 - X0 + 1.4, 0.55, 0.5);
    k.box(brass, GOLD, cx, 6.88, FACE_Z + 0.34, X1 - X0 + 1.2, 0.06, 0.06);
    for (const px of [X0 - 0.2, X1 + 0.2, -85.4, -71.6, -81.7, -75.3]) k.box(stoneM, 0xdccca8, px, 3.4, FACE_Z + 0.12, 0.7, 6.8, 0.3);
    // the portico: two columns and an entablature, as before, now on the pavilion's face
    for (const px of [-81.9, -75.1]) {
      k.box(stoneM, 0xcdbb98, px, 0.15, FACE_Z + 1.5, 1.0, 0.3, 1.0);
      k.cyl(stoneM, 0xeae0c6, px, 2.15, FACE_Z + 1.5, 0.34, 0.38, 3.7, 14);
      k.box(stoneM, 0xcdbb98, px, 4.05, FACE_Z + 1.5, 0.95, 0.2, 0.95);
    }
    k.box(stoneM, 0xe6d8bb, DOOR_X, 4.3, FACE_Z + 0.9, 8.4, 0.4, 2.2);
    k.box(brass, GOLD, DOOR_X, 4.54, FACE_Z + 1.95, 8.5, 0.08, 0.14);
    // the name on a dark band above the portico
    k.box(vcMat(0.5, 0.3), 0x1a1a1e, DOOR_X, 6.1, FACE_Z + 0.34, 7.2, 1.25, 0.12);
    sheet.quad(k, sName, DOOR_X, 6.1, FACE_Z + 0.42, 6.9, 1.15, 0);
    // two lit display windows: warm glass, brass mullions and a framed painting each
    for (const [wx, i] of [[-85.1, 1], [-71.9, 2]] as Array<[number, number]>) {
      k.box(brass, GOLD, wx, 2.8, FACE_Z + 0.06, 4.3, 3.7, 0.06);
      k.box(glowMat(), 0xffe6b8, wx, 2.8, FACE_Z + 0.1, 4.1, 3.5, 0.03);
      k.box(brass, GOLD, wx, 2.8, FACE_Z + 0.13, 0.06, 3.5, 0.03);
      k.box(brass, GOLD, wx, 2.8, FACE_Z + 0.13, 4.1, 0.06, 0.03);
      k.box(brass, GOLD, wx, 2.8, FACE_Z + 0.16, 2.5, 1.9, 0.05);
      sheet.quad(k, art[i], wx, 2.8, FACE_Z + 0.2, 2.3, 1.725, 0);
    }
    // lanterns on the columns, so it reads at night
    for (const px of [-81.9, -75.1]) {
      k.add(new THREE.SphereGeometry(0.16, 8, 6), glowMat(), 0xffe6b0, px + (px < DOOR_X ? -0.5 : 0.5), 3.0, FACE_Z + 1.5);
    }
    const g = new THREE.Group();
    k.flush(g);
    b.add(g);
    for (const px of [-81.9, -75.1]) b.collider(px - 0.4, px + 0.4, FACE_Z + 1.1, FACE_Z + 1.9, 0, 4.2, true);
  }

  // colliders: the two hanging walls, the plinths, the café counter, the benches
  b.collider(-84.4, -80, 128.85, 129.15, 0, 3.8, true);
  b.collider(-77, -72.6, 128.85, 129.15, 0, 3.8, true);
  for (const [x, z] of [[-73.6, 126.6], [-84.5, 126.4]]) b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 1.15, true);
  b.collider(-71.1, -70.1, 130, 134.5, 0, 1.15, true);
  b.collider(-79.5, -77.5, 126.5, 127.1, 0, 0.5, true);
  b.collider(-86.6, -86.0, 128.2, 130.2, 0, 0.5, true);
  b.shopSpots.push({ kind: 'store', catalog: 'bellagio-gallery', position: new THREE.Vector3(-73.0, 0, 132.2), radius: 2.4, label: 'Gallery Shop & Café', hint: 'prints, postcards, an espresso' });
  b.crowd.tourists.push({ pts: [[-78.5, 140], [-78.5, 133], [-82, 126], [-74, 126], [-78.5, 133]], prop: 'camera' });

  lazyInterior(b, 'interior:gallery-look', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const cx = (ix0 + ix1) / 2;
    const zc = (iz0 + iz1) / 2;
    const brass = vcMat(0.3, 0.85);
    const wood = vcMat(0.6, 0.1);

    // ---- floor: herringbone parquet, a marble medallion on the middle axis
    floorRect(k, mapLit(parquet(), 0.5), ix0, ix1, iz0, iz1, 0.036, 3.2);
    k.cyl(brass, GOLD, DOOR_X, 0.035, 126.4, 2.28, 2.28, 0.015, 36);
    k.cyl(vcMat(0.3, 0.1), 0xece8e0, DOOR_X, 0.04, 126.4, 2.2, 2.2, 0.02, 36);
    k.cyl(vcMat(0.4), 0x2a2a30, DOOR_X, 0.05, 126.4, 1.2, 1.2, 0.02, 36);
    floorRect(k, mapLit(marbleTile(), 0.3), DOOR_X - 1.6, DOOR_X + 1.6, 132.2, iz1, 0.04, 2.4);

    // ---- walls: burgundy feature wall on the north, deep green east and west, grey-teal south; a dark dado and a gold picture rail
    const panel = (x: number, z: number, w: number, d: number, col: number) => {
      k.box(vcMat(0.9), col, x, 3.5, z, w, 7, d);
      k.box(vcMat(0.6), 0x2a1a10, x, 0.55, z, w + (d > w ? 0.04 : 0), 1.1, d + (d > w ? 0 : 0.04));
      k.box(brass, GOLD, x, 1.14, z, w + (d > w ? 0.06 : 0), 0.06, d + (d > w ? 0 : 0.06));
      k.box(brass, GOLD, x, 4.9, z, w + (d > w ? 0.06 : 0), 0.05, d + (d > w ? 0 : 0.06));
    };
    panel(cx, iz0 + 0.04, ix1 - ix0, 0.08, 0x5a2630);
    panel(ix0 + 0.04, (iz0 + iz1) / 2, 0.08, iz1 - iz0, 0x2e4a3c);
    panel(ix1 - 0.04, (iz0 + iz1) / 2, 0.08, iz1 - iz0, 0x2e4a3c);
    panel((ix0 + (DOOR_X - DOOR_W / 2)) / 2, iz1 - 0.04, DOOR_X - DOOR_W / 2 - ix0, 0.08, 0x3a4e52);
    panel((ix1 + (DOOR_X + DOOR_W / 2)) / 2, iz1 - 0.04, ix1 - DOOR_X - DOOR_W / 2, 0.08, 0x3a4e52);
    k.box(vcMat(0.9), 0x3a4e52, DOOR_X, 6.2, iz1 - 0.04, DOOR_W, 1.6, 0.08); // over the door
    // ---- a coffered ceiling: cream beams with long light strips between them
    for (let x = ix0 + 2.2; x < ix1; x += 3.4) k.box(vcMat(0.8), 0xf2eadc, x, 6.82, zc, 0.3, 0.3, iz1 - iz0);
    for (const z of [125.6, 129.3, 133]) {
      k.box(glowMat(), 0xfff2d8, cx, 6.94, z, ix1 - ix0 - 1.2, 0.04, 0.45);
      k.box(vcMat(0.7), 0xf2eadc, cx, 6.92, z, ix1 - ix0 - 1.0, 0.04, 0.8);
    }

    // ---- the paintings, each in a gilt frame under a brass picture light
    const hang = (i: number, x: number, y: number, z: number, ry: number, hgt: number) => {
      const [pw, ph] = SIZES[i];
      const w = (hgt * pw) / ph;
      k.at(x, y, z, ry, () => {
        k.box(brass, GOLD, 0, 0, 0.04, w + 0.34, hgt + 0.34, 0.1);
        k.box(vcMat(0.7), 0x1a1410, 0, 0, 0.1, w + 0.1, hgt + 0.1, 0.04);
        sheet.quad(k, art[i], 0, 0, 0.125, w, hgt, 0);
        k.box(brass, GOLD, 0, hgt / 2 + 0.28, 0.2, Math.min(1.2, w * 0.5), 0.05, 0.05);
        k.box(glowMat(), 0xffe6b8, 0, hgt / 2 + 0.22, 0.2, Math.min(1.0, w * 0.45), 0.03, 0.2);
        k.box(brass, GOLD, 0, hgt / 2 + 0.2, 0.12, 0.04, 0.2, 0.1);
      });
    };
    hang(0, DOOR_X, 3.0, iz0 + 0.1, 0, 3.0); // the meadow on the north wall
    hang(5, -84.2, 2.8, iz0 + 0.1, 0, 2.5);
    hang(6, -72.8, 2.8, iz0 + 0.1, 0, 2.5);
    hang(3, ix0 + 0.1, 2.6, 126, Math.PI / 2, 2.2);
    hang(1, ix0 + 0.1, 2.6, 129.4, Math.PI / 2, 2.0);
    hang(7, ix0 + 0.1, 2.6, 132.4, Math.PI / 2, 2.4);
    hang(2, ix1 - 0.1, 2.6, 125.2, -Math.PI / 2, 2.0);
    hang(4, ix1 - 0.1, 2.6, 128.2, -Math.PI / 2, 2.2);
    hang(1, -84.7, 2.7, iz1 - 0.1, Math.PI, 2.0);
    hang(7, -72.3, 2.7, iz1 - 0.1, Math.PI, 2.4);
    // the hanging walls, a painting on each face
    for (const [px0, px1, a, c, d, e] of [[-84.4, -80, 2, 1, 2, 2], [-77, -72.6, 6, 4, 2.4, 2.2]] as Array<[number, number, number, number, number, number]>) {
      const mx = (px0 + px1) / 2;
      k.box(vcMat(0.9), 0xece6da, mx, 1.9, 129, px1 - px0, 3.8, 0.3);
      k.box(brass, GOLD, mx, 3.84, 129, px1 - px0 + 0.04, 0.08, 0.34);
      hang(a, mx, 2.1, 128.82, Math.PI, d);
      hang(c, mx, 2.1, 129.18, 0, e);
    }
    // a wall title over the meadow, and the card for the pop-art cat
    k.box(vcMat(0.5), 0x2a0e14, DOOR_X, 5.7, iz0 + 0.1, 5.4, 0.9, 0.08);
    sheet.quad(k, sTitle, DOOR_X, 5.7, iz0 + 0.16, 5.2, 0.82, 0);
    k.box(vcMat(0.6), 0xf6f2e6, ix1 - 0.1, 1.6, 129.9, 0.04, 0.4, 0.66);
    sheet.quad(k, sCard, ix1 - 0.13, 1.6, 129.9, 0.64, 0.39, -Math.PI / 2);
    // the name, small, above the door inside
    k.box(vcMat(0.5), 0x1a1a1e, DOOR_X, 6.0, iz1 - 0.12, 4.2, 0.7, 0.06);
    sheet.quad(k, sSub, DOOR_X, 6.0, iz1 - 0.17, 4.0, 0.5, Math.PI);

    // ---- sculpture: a bronze cat on a plinth, a bronze knot on another
    plinth(k, -84.5, 126.4, 1.1);
    bronzeCat(k, -84.5, 1.12, 126.4, 0.5);
    plinth(k, -73.6, 126.6, 1.1);
    k.add(new THREE.TorusKnotGeometry(0.34, 0.1, 64, 8), vcMat(0.25, 0.85), 0x8a6a30, -73.6, 1.62, 126.6);
    for (const [px, pz] of [[-85.4, 125.4], [-83.6, 125.4], [-85.4, 127.4], [-83.6, 127.4]]) easel(k, px, pz);
    for (const [px, pz] of [[-74.5, 125.6], [-72.7, 125.6], [-74.5, 127.6], [-72.7, 127.6]]) easel(k, px, pz);

    // ---- benches and visitors
    bench(k, DOOR_X, 126.8, Math.PI);
    bench(k, -86.3, 129.2, -Math.PI / 2, 2.0);
    // each bench has one visitor on it (the seated people just below): Lou takes the free end
    b.seat({ kind: 'bench', x: DOOR_X + 0.55, y: 0, z: 126.8, h: 0.48, yaw: Math.PI });
    b.seat({ kind: 'bench', x: -86.3, y: 0, z: 129.2 - 0.55, h: 0.48, yaw: -Math.PI / 2 });
    ppl.seated.push({ x: -79.1, y: 0.3, z: 126.8, rot: Math.PI, shirt: GUEST_SHIRTS[3] }, { x: -86.3, y: 0.3, z: 129.6, rot: -Math.PI / 2, shirt: GUEST_SHIRTS[7] });
    const looks: Array<[number, number, number]> = [
      [-80.2, 125.2, Math.PI], [-76.8, 125.4, Math.PI], [-82.4, 125, Math.PI], [-86.5, 126.6, -Math.PI / 2], [-86.5, 131, -Math.PI / 2],
      [-70.5, 125.6, Math.PI / 2], [-70.6, 127.8, Math.PI / 2], [-82.2, 127.6, 0], [-74.8, 127.7, 0], [-84.6, 133.2, 0], [-72.4, 133.4, 0], [-78.3, 130.6, Math.PI],
    ];
    looks.forEach(([x, z, r], i) => ppl.standing.push({ x, z, rot: r, shirt: GUEST_SHIRTS[(i * 3 + 2) % GUEST_SHIRTS.length] }));
    ppl.standing.push({ x: -81.2, z: 133.6, rot: Math.PI, shirt: 0x14141a, vest: 0x14141a });

    // ---- the shop and café on the east wall
    k.box(wood, 0x3a2418, -70.6, 0.55, 132.2, 0.9, 1.1, 4.5);
    k.box(brass, GOLD, -70.6, 1.13, 132.2, 1.0, 0.05, 4.6);
    k.box(vcMat(0.4, 0.8), 0xc8c8cc, -70.2, 1.38, 133.4, 0.5, 0.45, 0.6); // espresso machine
    for (const cz2 of [131.6, 132.4, 130.8]) k.cyl(vcMat(0.5), 0xf6f2e6, -70.6, 1.2, cz2, 0.06, 0.05, 0.1, 8);
    k.box(vcMat(0.5), 0xf4ead0, -70.6, 1.27, 131.0, 0.5, 0.04, 0.34); // postcard rack tray
    k.box(vcMat(0.5), 0x14281e, ix1 - 0.12, 4.9, 132.1, 0.08, 1.1, 3.6);
    sheet.quad(k, sCafe, ix1 - 0.17, 4.9, 132.1, 3.5, 0.82, -Math.PI / 2);
    ppl.standing.push({ x: -69.9, z: 132.2, rot: -Math.PI / 2, shirt: 0xf4f4f0, vest: 0x14281e }, { x: -72.4, z: 131.4, rot: Math.PI / 2, shirt: GUEST_SHIRTS[5] });
    k.flush(group);
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return [];
  });
}
