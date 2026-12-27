// Draws the names on the ordinary buildings (nameSigns.ts): every sign of a tile on one picture, in one mesh, lit at night.
import * as THREE from 'three';
import type { ResourceScope } from '../streaming/resources.ts';
import { packSigns } from './nameSigns.ts';
import type { Cell, NameSign } from './nameSigns.ts';

type Ctx = CanvasRenderingContext2D;

const FACES = ['900 {}px "Arial Black", Arial, sans-serif', 'bold {}px Georgia, "Times New Roman", serif', 'bold {}px "Trebuchet MS", Verdana, sans-serif', 'italic 900 {}px "Arial Black", Arial, sans-serif', '{}px Impact, "Arial Black", sans-serif'];
const SCRIPT = 'bold {}px "Segoe Script", "Brush Script MT", cursive';

function text(g: Ctx, s: string, face: string, x: number, y: number, maxW: number, maxH: number): number {
  g.font = face.replace('{}', '100');
  const px = Math.min(maxH, (100 * maxW) / (g.measureText(s).width || 1));
  g.font = face.replace('{}', px.toFixed(1));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  return px;
}

/** Glass tube letters: a coloured halo, the tube, and its hot middle. */
function neon(g: Ctx, s: string, face: string, x: number, y: number, maxW: number, maxH: number, color: string): void {
  const px = text(g, s, face, x, y, maxW, maxH);
  g.lineJoin = 'round';
  g.save();
  g.shadowColor = color;
  g.shadowBlur = px * 0.35;
  g.fillStyle = color;
  g.fillText(s, x, y);
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = Math.max(0.8, px * 0.022);
  g.strokeText(s, x, y);
}

function pole(g: Ctx, s: NameSign, x: number, y: number, w: number, h: number): void {
  const word = s.lines[s.lines.length - 1].slice(1);
  const names = s.lines.slice(0, -1);
  // the column with the word on it, a letter to a box
  const cw = w * 0.44, cx = x + w * 0.62;
  g.fillStyle = '#efe9da';
  g.beginPath();
  g.roundRect(cx - cw / 2, y + h * 0.28, cw, h * 0.6, 5);
  g.fill();
  const step = (h * 0.58) / word.length;
  [...word].forEach((c, i) => {
    const cy = y + h * 0.29 + step * (i + 0.5);
    g.fillStyle = `#${s.bg}`;
    g.beginPath();
    g.roundRect(cx - cw * 0.42, cy - step * 0.44, cw * 0.84, step * 0.88, 4);
    g.fill();
    g.fillStyle = '#fff6dc';
    text(g, c, FACES[0], cx, cy, cw * 0.7, step * 0.8);
    g.fillText(c, cx, cy + step * 0.04);
  });
  // the name on a boomerang across the top
  g.fillStyle = `#${s.bg}`;
  g.beginPath();
  g.moveTo(x + w * 0.02, y + h * 0.1);
  g.quadraticCurveTo(x + w * 0.45, y - h * 0.02, x + w * 0.98, y + h * 0.02);
  g.lineTo(x + w * 0.9, y + h * 0.27);
  g.quadraticCurveTo(x + w * 0.45, y + h * 0.25, x + w * 0.08, y + h * 0.33);
  g.closePath();
  g.fill();
  g.strokeStyle = '#ffe9a8';
  g.lineWidth = 3;
  g.setLineDash([2.5, 6]); // the bulbs round its edge
  g.lineCap = 'round';
  g.stroke();
  g.setLineDash([]);
  names.forEach((n, i) => {
    const lh = (h * 0.19) / names.length;
    neon(g, n, s.font % 2 ? SCRIPT : FACES[2], x + w * 0.5, y + h * 0.07 + lh * (i + 0.5), w * 0.8, lh * 0.95, '#fff2c8');
  });
  // vacancy, always
  g.fillStyle = '#17131f';
  g.beginPath();
  g.roundRect(x + w * 0.24, y + h * 0.9, w * 0.74, h * 0.09, 4);
  g.fill();
  neon(g, word === 'CHAPEL' ? 'OPEN LATE' : 'VACANCY', FACES[2], x + w * 0.61, y + h * 0.947, w * 0.64, h * 0.065, `#${s.fg}`);
}

/** Two glass doors with the light on behind them, and the word over them. */
function door(g: Ctx, x: number, y: number, w: number, h: number): void {
  g.fillStyle = '#4a4e55';
  g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = '#17131f';
  g.fillRect(x + w * 0.05, y + h * 0.03, w * 0.9, h * 0.15);
  neon(g, 'OPEN', FACES[0], x + w / 2, y + h * 0.11, w * 0.6, h * 0.12, '#ff3b5c');
  for (const s of [0, 1]) {
    const dx = x + w * (0.05 + s * 0.46), dw = w * 0.44, dy = y + h * 0.21, dh = h * 0.77;
    const room = g.createLinearGradient(0, dy, 0, dy + dh);
    room.addColorStop(0, '#f2d59a');
    room.addColorStop(0.12, '#b48d55');
    room.addColorStop(1, '#3a2a1a');
    g.fillStyle = room;
    g.fillRect(dx, dy, dw, dh);
    // shelves, far back, and the glass across them
    for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) {
      g.fillStyle = ['#8f3d2b', '#41697f', '#a37c33', '#5a743f', '#745077', '#b5a27c'][(i * 5 + row * 3 + s) % 6];
      const tall = dh * (0.035 + ((i * 7 + row * 5 + s) % 4) * 0.012);
      g.fillRect(dx + dw * (0.14 + i * 0.122), dy + dh * (0.24 + row * 0.12) - tall, dw * 0.09, tall);
    }
    g.fillStyle = '#241910';
    g.fillRect(dx, dy + dh * 0.72, dw, dh * 0.28);
    g.fillStyle = 'rgba(255,255,255,0.1)';
    g.beginPath();
    g.moveTo(dx + dw * 0.1, dy + dh);
    g.lineTo(dx + dw * 0.55, dy);
    g.lineTo(dx + dw * 0.8, dy);
    g.lineTo(dx + dw * 0.35, dy + dh);
    g.fill();
    g.fillStyle = '#d6d9dd';
    g.fillRect(dx + (s ? dw * 0.08 : dw * 0.86), dy + dh * 0.42, dw * 0.06, dh * 0.22);
  }
}

function paint(g: Ctx, c: Cell): void {
  const { sign: s, x, y, w, h } = c;
  g.save();
  g.beginPath();
  g.rect(x - 1, y - 1, w + 2, h + 2);
  g.clip();
  if (s.kind === 'pole') pole(g, s, x, y, w, h);
  else if (s.kind === 'door') door(g, x, y, w, h);
  else {
    const face = s.kind === 'script' ? SCRIPT : FACES[s.font];
    if (s.bg) {
      g.fillStyle = `#${s.bg}`;
      g.fillRect(x - 1, y - 1, w + 2, h + 2);
      if (s.kind !== 'letters') {
        g.strokeStyle = `#${s.fg}`;
        g.lineWidth = s.kind === 'neon' ? 2 : 3;
        g.globalAlpha = s.kind === 'neon' ? 1 : 0.55;
        g.strokeRect(x + 3, y + 3, w - 6, h - 6);
        g.globalAlpha = 1;
      }
    }
    const lh = h / s.lines.length;
    s.lines.forEach((l, i) => {
      const cy = y + lh * (i + 0.53);
      if (s.kind === 'neon') neon(g, l, face, x + w / 2, cy, w * 0.9, lh * 0.74, `#${s.fg}`);
      else {
        text(g, l, face, x + w / 2, cy, w * (s.bg ? 0.92 : 0.99), lh * (s.bg ? 0.76 : 0.94));
        g.fillStyle = `#${s.fg}`;
        g.fillText(l, x + w / 2, cy);
      }
    });
  }
  g.restore();
}

/** One mesh with every sign, or null when the tile has no names. Register `material` with `b.nightGlow`. */
export function nameSignMesh(signs: readonly NameSign[], res: ResourceScope): { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial } | null {
  if (!signs.length) return null;
  const W = 1024;
  const { cells, H } = packSigns(signs, W);
  const canvas = res.canvas(W, H);
  const g = canvas.getContext('2d') as Ctx;
  for (const c of new Set(cells.values())) paint(g, c);
  const map = res.texture(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = res.material(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, alphaTest: 0.45, roughness: 0.55 }));
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const s of signs) {
    const c = cells.get(s)!;
    const [u0, u1, v0, v1] = [c.x / W, (c.x + c.w) / W, 1 - (c.y + c.h) / H, 1 - c.y / H];
    for (const back of s.kind === 'pole' ? [false, true] : [false]) {
      const k = back ? -1 : 1;
      const off = s.kind === 'pole' ? 0.02 : 0;
      const [nx, nz] = [s.nx * k, s.nz * k];
      const base = pos.length / 3;
      for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]] as const) {
        pos.push(s.x + nx * off + nz * u * s.w, s.y + v * s.h, s.z + nz * off - nx * u * s.w);
        nrm.push(nx, 0, nz);
        uv.push(u0 + (u + 0.5) * (u1 - u0), v0 + v * (v1 - v0));
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const geo = res.geometry(new THREE.BufferGeometry());
  for (const [name, list, size] of [['position', pos, 3], ['normal', nrm, 3], ['uv', uv, 2]] as const) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'sign/names';
  mesh.userData.names = signs;
  return { mesh, material };
}
