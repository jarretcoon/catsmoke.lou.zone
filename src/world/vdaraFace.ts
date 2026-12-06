import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { FrontCluster } from './frontKit';
import { paintSign } from './linqAtlas';
import { canvasTex } from './themedKit';

/*
 * Vdara's podium on Harmon Ave. The crescent's first segment (westSide.ts: curvedTower(-70, 189, r 46, a 0.9..1.2 pi, 4 segments,
 * h 53, crescent)) ends on Harmon with a 10.2 m x 4.2 m podium face, tilted 11 degrees off the street, that carried only the
 * downlit canopy, a flat cream band at night and the VDARA monolith in front of it. A real hotel's podium on its main street is
 * a glass lobby, lit from inside. This is one painted quad hung 4 cm off that face: a bronze-framed glass lobby with warm light,
 * pendants, a reception desk, a plant, sofas and a HOTEL & SPA fascia, under the canopy ledge and over the plinth; one draw
 * call and a 1024 px canvas, distance-culled like the other fronts. It is painted glass, not a door: nothing here invites a verb.
 */

// the segment, with curvedTower's own arithmetic, so the quad follows the face if the tower's numbers change
const CX = -70;
const CZ = 189;
const R = 46;
const DEPTH = 13;
const HEIGHT = 53;
const A0 = Math.PI * 0.9;
const A1 = Math.PI * 1.2;
const SEGS = 4;
const k = 0.5 / SEGS; // segment 0
const a = A0 + k * (A1 - A0);
const sk = Math.sin(k * Math.PI);
const stepH = HEIGHT * (0.66 + 0.34 * sk);
const dd = DEPTH * (0.55 + 0.45 * sk);
const r = R + (DEPTH - dd) / 2;
const segW = ((R * Math.abs(A1 - A0)) / SEGS) * 1.04;
const podH = Math.min(6, Math.max(3.4, stepH * 0.1));
const rotY = -a + Math.PI / 2;
// the segment's local +x is the way it points along the arc: its south end is the Harmon face
const nx = Math.cos(rotY);
const nz = -Math.sin(rotY);
const half = segW / 2 + 0.4 + 0.04; // the podium plinth is w + 0.8 wide; hang the quad 4 cm proud of it
const FX = CX + Math.cos(a) * r + nx * half;
const FZ = CZ + Math.sin(a) * r + nz * half;
const FACE_W = dd + 0.8 - 0.1;
const Y0 = 0.12;
const Y1 = podH - 0.1; // under the canopy ledge
const FACE_H = Y1 - Y0;
const CW = 1024;
const CH = Math.round((CW * FACE_H) / FACE_W);

function paintLobby(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // bronze frame and plinth
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(0, 0, w, h);
  const plinth = h * 0.09;
  const fascia = h * 0.15;
  const gx = 10;
  const gy = fascia;
  const gw = w - 20;
  const gh = h - fascia - plinth;
  // the warm lobby behind the glass
  const g = ctx.createLinearGradient(0, gy, 0, gy + gh);
  g.addColorStop(0, '#ffe2ac');
  g.addColorStop(0.55, '#f4c37c');
  g.addColorStop(1, '#8a5e36');
  ctx.fillStyle = g;
  ctx.fillRect(gx, gy, gw, gh);
  // a back wall of stone with a long reception desk lit from under
  ctx.fillStyle = 'rgba(70,48,30,0.5)';
  ctx.fillRect(gx, gy + gh * 0.5, gw, gh * 0.5);
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(gx + gw * 0.28, gy + gh * 0.58, gw * 0.34, gh * 0.18);
  ctx.fillStyle = '#ffe9bf';
  ctx.fillRect(gx + gw * 0.28, gy + gh * 0.58, gw * 0.34, 4);
  // sofas, left and right
  ctx.fillStyle = '#5a3d2a';
  ctx.fillRect(gx + gw * 0.04, gy + gh * 0.66, gw * 0.14, gh * 0.12);
  ctx.fillRect(gx + gw * 0.78, gy + gh * 0.66, gw * 0.15, gh * 0.12);
  ctx.fillStyle = '#7a5640';
  ctx.fillRect(gx + gw * 0.04, gy + gh * 0.6, gw * 0.14, gh * 0.07);
  ctx.fillRect(gx + gw * 0.78, gy + gh * 0.6, gw * 0.15, gh * 0.07);
  // a tall plant in a stone pot
  ctx.fillStyle = '#3a6a3a';
  ctx.beginPath();
  ctx.ellipse(gx + gw * 0.7, gy + gh * 0.45, gw * 0.035, gh * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6a5a4a';
  ctx.fillRect(gx + gw * 0.675, gy + gh * 0.62, gw * 0.05, gh * 0.14);
  // a row of pendants
  for (let i = 0; i < 9; i++) {
    const px = gx + gw * (0.07 + i * 0.108);
    const rr = h * 0.032;
    const rad = ctx.createRadialGradient(px, gy + gh * 0.14, 1, px, gy + gh * 0.14, rr * 2.4);
    rad.addColorStop(0, 'rgba(255,248,224,1)');
    rad.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(px - rr * 2.4, gy + gh * 0.14 - rr * 2.4, rr * 4.8, rr * 4.8);
    ctx.fillStyle = '#fffbea';
    ctx.beginPath();
    ctx.arc(px, gy + gh * 0.14, rr * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // mullions: six bays, a transom, bronze; the glass takes a faint reflection
  ctx.fillStyle = '#2b2118';
  const bays = 6;
  for (let i = 0; i <= bays; i++) ctx.fillRect(gx + (gw * i) / bays - 6, gy, 12, gh);
  ctx.fillRect(gx, gy + gh * 0.34 - 4, gw, 8);
  const refl = ctx.createLinearGradient(0, gy, gw, gy + gh);
  refl.addColorStop(0, 'rgba(180,210,255,0.22)');
  refl.addColorStop(0.4, 'rgba(180,210,255,0)');
  refl.addColorStop(1, 'rgba(180,210,255,0.1)');
  ctx.fillStyle = refl;
  ctx.fillRect(gx, gy, gw, gh);
  // the fascia: a brass rule and HOTEL & SPA in thin letters
  ctx.fillStyle = '#b8935a';
  ctx.fillRect(0, fascia - 6, w, 6);
  ctx.save();
  ctx.translate(w * 0.22, fascia * 0.14);
  ctx.beginPath();
  ctx.rect(0, 0, w * 0.56, fascia * 0.72);
  ctx.clip();
  paintSign({ text: 'HOTEL & SPA', style: 'thin', fg: '#f4e4c4', bg: 'rgba(0,0,0,0)', look: 'channel' })(ctx, w * 0.56, fascia * 0.72);
  ctx.restore();
  // the plinth's uplights wash the glass from below
  const wash = ctx.createLinearGradient(0, h - plinth - h * 0.2, 0, h - plinth);
  wash.addColorStop(0, 'rgba(255,200,130,0)');
  wash.addColorStop(1, 'rgba(255,200,130,0.28)');
  ctx.fillStyle = wash;
  ctx.fillRect(gx, h - plinth - h * 0.2, gw, h * 0.2);
}

export function buildVdaraFace(b: WorldBuilder): void {
  const map = canvasTex(CW, CH, paintLobby);
  const sm = b.nightGlow(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.5 }), 0.3, 0.95);
  const c = new FrontCluster(FX, FZ, 90);
  const kit = c.k;
  // local +z of the quad is the face's normal (nx, nz): ry = atan2(nx, nz)
  kit.at(FX, 0, FZ, Math.atan2(nx, nz), () => {
    kit.add(new THREE.PlaneGeometry(FACE_W, FACE_H), sm, 0xffffff, 0, (Y0 + Y1) / 2, 0);
  });
  c.flush(b);
}
