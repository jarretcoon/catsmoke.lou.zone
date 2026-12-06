import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { FrontCluster } from './frontKit';
import { paintSign, type SignSpec } from './linqAtlas';
import { canvasTex } from './themedKit';

/*
 * Planet Hollywood's north flank on Paris Dr. The podium box is 14 m tall (eastSide.ts, z 116..144, x 21..62);
 * the Paris Dr fronts (midStripPH.ts) take its lowest 5.8 m and everything above them was a plain black wall, a
 * 41 x 8 m void over the lane. A hotel's side wall facing a back lane carries what the street can't: big lit
 * vinyl banners between pilasters announcing the resort's shows and shops, washed from below, with a violet LED
 * cornice like the Strip front's. One painted quad hung 0.15 m off the wall (a single draw call and one 2048 px
 * canvas); distance-culled like the other mid-Strip fronts.
 */

const X0 = 21.4; // wall spans x 21..62; keep a hand's breadth clear of both corners
const X1 = 61.6;
const Y0 = 6.0; // the fronts top out at 5.8
const Y1 = 13.9; // the wall top is 14
const Z = 115.85; // wall face z 116, the fronts stand at 115.7
const W = X1 - X0;
const H = Y1 - Y0;
const CW = 2048;
const CH = Math.round((CW * H) / W);

interface Poster {
  lines: string[];
  sub: string;
  c0: string;
  c1: string;
  fg: string;
  accent: string;
  style: SignSpec['style'];
}

const POSTERS: Poster[] = [
  { lines: ['MIRACLE', 'MILE'], sub: '170 SHOPS & RESTAURANTS', c0: '#093238', c1: '#14b3a0', fg: '#ffffff', accent: '#ffe27a', style: 'block' },
  { lines: ['planet', 'hollywood'], sub: 'RESORT & CASINO', c0: '#4a0a24', c1: '#ff2c6a', fg: '#ffffff', accent: '#ffd0e0', style: 'sans' },
  { lines: ['V', 'THEATER'], sub: 'MAGIC • COMEDY • MUSIC', c0: '#160c33', c1: '#7a3ad8', fg: '#ffd56a', accent: '#ffffff', style: 'deco' },
  { lines: ['BACKSTREET', 'BOYS'], sub: 'PH LIVE AT ZAPPOS', c0: '#08163f', c1: '#2a6aff', fg: '#ffffff', accent: '#9ad0ff', style: 'block' },
  { lines: ['PARIS DR', 'EATS'], sub: "PINK'S • CHIPOTLE • CHICK-FIL-A", c0: '#3a0c0c', c1: '#e8452a', fg: '#fff2d0', accent: '#ffd24d', style: 'block' },
];

function paintPoster(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, p: Poster): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, p.c0);
  g.addColorStop(1, p.c1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // a starburst behind a medallion
  ctx.save();
  ctx.translate(w / 2, h * 0.27);
  ctx.fillStyle = 'rgba(255,255,255,0.11)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, -w * 0.085);
    ctx.lineTo(w, w * 0.085);
    ctx.closePath();
    ctx.fill();
  }
  const r = w * 0.22;
  const d = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  d.addColorStop(0, p.accent);
  d.addColorStop(1, p.c0);
  ctx.fillStyle = d;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = p.fg;
  ctx.beginPath(); // a five-point star in the medallion
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r * 0.62 : r * 0.26;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // the name, then the line under it
  const top = h * 0.54;
  const lineH = h * 0.17;
  p.lines.forEach((t, i) => {
    ctx.save();
    ctx.translate(8, top + i * lineH);
    ctx.beginPath();
    ctx.rect(0, 0, w - 16, lineH);
    ctx.clip();
    paintSign({ text: t, style: p.style, fg: p.fg, bg: 'rgba(0,0,0,0)', look: 'channel' })(ctx, w - 16, lineH);
    ctx.restore();
  });
  ctx.save();
  ctx.translate(8, h * 0.88);
  ctx.beginPath();
  ctx.rect(0, 0, w - 16, h * 0.1);
  ctx.clip();
  paintSign({ text: p.sub, style: 'sans', fg: p.accent, bg: 'rgba(0,0,0,0)', look: 'channel' })(ctx, w - 16, h * 0.1);
  ctx.restore();
  ctx.strokeStyle = p.accent;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);
  ctx.restore();
}

export function buildMidStripPHFlank(b: WorldBuilder): void {
  const map = canvasTex(CW, CH, (ctx, w, h) => {
    ctx.fillStyle = '#2c2430';
    ctx.fillRect(0, 0, w, h);
    const pil = (1.2 * w) / W;
    const bay = (w - pil * (POSTERS.length + 1)) / POSTERS.length;
    // pilasters, lighter than the wall, with a dark edge
    for (let i = 0; i <= POSTERS.length; i++) {
      const px = i * (pil + bay);
      const pg = ctx.createLinearGradient(px, 0, px + pil, 0);
      pg.addColorStop(0, '#2a2230');
      pg.addColorStop(0.5, '#4a3d52');
      pg.addColorStop(1, '#2a2230');
      ctx.fillStyle = pg;
      ctx.fillRect(px, 0, pil, h);
    }
    const py = h * 0.07;
    const ph = h * 0.78;
    POSTERS.forEach((p, i) => paintPoster(ctx, pil + i * (pil + bay) + 14, py, bay - 28, ph, p));
    // the uplights at the foot of the wall wash the banners from below
    const wash = ctx.createLinearGradient(0, h * 0.62, 0, h);
    wash.addColorStop(0, 'rgba(255,190,120,0)');
    wash.addColorStop(1, 'rgba(255,190,120,0.34)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = '#2a2230';
    ctx.fillRect(0, h - 10, w, 10);
    // the violet LED cornice, like the Strip front's
    ctx.fillStyle = '#8a6cff';
    ctx.fillRect(0, 0, w, h * 0.028);
    const cg = ctx.createLinearGradient(0, h * 0.028, 0, h * 0.08);
    cg.addColorStop(0, 'rgba(138,108,255,0.45)');
    cg.addColorStop(1, 'rgba(138,108,255,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, h * 0.028, w, h * 0.052);
  });
  const sm = b.nightGlow(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.24, roughness: 0.6 }), 0.24, 0.95);
  const c = new FrontCluster((X0 + X1) / 2, 116, 85);
  const k = c.k;
  // facing north (world −z): local +z → (sin π, cos π) = (0, −1); local +x runs west, so the banners read left to right from Paris Dr
  k.at((X0 + X1) / 2, 0, Z, Math.PI, () => {
    k.add(new THREE.PlaneGeometry(W, H), sm, 0xffffff, 0, (Y0 + Y1) / 2, 0);
  });
  // the 2 m of wall at the north-west corner (z 116..118), between the corner and the Strip LED board: a pilaster in the banners'
  // own paint (the left pilaster of the canvas: the violet cornice, the warm uplight), in the same mesh, so no extra draw call
  const SW = 1.9;
  const stub = new THREE.PlaneGeometry(SW, H);
  const uv = stub.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * ((1.2 * 0.9) / W)); // inside the first pilaster
  k.at(20.88, 0, 117, -Math.PI / 2, () => {
    k.add(stub, sm, 0xffffff, 0, (Y0 + Y1) / 2, 0);
  });
  c.flush(b);
}
